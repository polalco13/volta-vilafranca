/**
 * Turns the carved pieces of files in this folder into what src/passeig/ornament.js reads: public/data/ornaments/<file>.bin with light meshes and <file>-<n>.webp with their surface.
 *   node tools/ornament/pack.mjs rocamora [more files]      PYTHON=path of a python with numpy and OpenCV
 * Each piece is meshed dot by dot and then thinned to three levels whose shape stays within `levels` metres of it, for Ultra, High and Medium. What is finer than that stands in the sheets.
 * A new sheet has to be entered in SHEETS of src/monument/skin.js.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { MeshoptSimplifier as S } from 'meshoptimizer';

const HERE = import.meta.dirname,
  ROOT = path.resolve(HERE, '../..'),
  OUT = path.join(ROOT, 'public/data/ornaments'),
  PYTHON = process.env.PYTHON || (process.env.SURVEY && path.join(process.env.SURVEY, '.venv/bin/python')) || 'python3',
  UNIT = 5e-5,
  FOOT = -0.006;

/** The surface over all dots that hold something, with sides down into the wall. Returns { P, A, I }: places, openness, triangles. */
function skin({ nx, ny, mm, ox, oy, h }, H, open) {
  const d = mm / 1000,
    id = new Int32Array(nx * ny).fill(-1),
    P = [],
    A = [],
    I = [];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const o = j * nx + i;
      if (H[o] < -0.5) continue;
      id[o] = P.length / 3;
      P.push((i + 0.5) * d - ox, h - oy - (j + 0.5) * d, H[o]);
      A.push(open[o]);
    }
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const q = [id[j * nx + i], id[(j + 1) * nx + i], id[(j + 1) * nx + i + 1], id[j * nx + i + 1]],
        there = q.filter(v => v >= 0);
      if (there.length === 4) {
        const flat = Math.abs(P[q[0] * 3 + 2] - P[q[2] * 3 + 2]) < Math.abs(P[q[1] * 3 + 2] - P[q[3] * 3 + 2]);
        I.push(...(flat ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[1], q[2], q[3], q[1], q[3], q[0]]));
      } else if (there.length === 3) I.push(...there);
    }
  const n = P.length / 3,
    edges = new Map(),
    low = new Map(),
    foot = v => {
      if (!low.has(v)) {
        low.set(v, P.length / 3);
        P.push(P[v * 3], P[v * 3 + 1], FOOT);
        A.push(90);
      }
      return low.get(v);
    };
  for (let k = 0; k < I.length; k += 3)
    for (let e = 0; e < 3; e++) {
      const a = I[k + e],
        b = I[k + ((e + 1) % 3)];
      if (!edges.delete(b * n + a)) edges.set(a * n + b, [a, b]);
    }
  for (const [a, b] of edges.values()) I.push(a, foot(a), foot(b), a, foot(b), b);
  return { P: new Float32Array(P), A: Uint8Array.from(A), I: new Uint32Array(I) };
}

/** Fewer triangles for the same shape, nowhere further than `error` metres from it. */
function thin({ P, I }, error) {
  const [T] = S.simplify(I, P, 3, 0, error, ['ErrorAbsolute', 'Prune']),
    used = new Map(),
    J = T.map(v => {
      if (!used.has(v)) used.set(v, used.size);
      return used.get(v);
    });
  return { from: [...used.keys()], J };
}

await S.ready;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ornament-')),
  files = process.argv.slice(2).map(f => path.basename(f, '.py'));
if (!files.length) throw new Error('node tools/ornament/pack.mjs <file> ...');
fs.mkdirSync(OUT, { recursive: true });
execFileSync(PYTHON, [path.join(HERE, 'export.py'), tmp, OUT, ...files], { stdio: 'inherit' });
for (const f of files) {
  const raw = fs.readFileSync(`${tmp}/${f}.raw`),
    head = {},
    parts = [];
  let o = 0,
    size = 0;
  const put = array => {
    const pad = (4 - (size % 4)) % 4,
      at = size + pad;
    parts.push(Buffer.alloc(pad), Buffer.from(array.buffer, array.byteOffset, array.byteLength));
    size = at + array.byteLength;
    return at;
  };
  for (const p of JSON.parse(fs.readFileSync(`${tmp}/${f}.json`))) {
    const n = p.nx * p.ny,
      whole = skin(p, new Float32Array(raw.buffer.slice(raw.byteOffset + o, raw.byteOffset + o + n * 4)), raw.subarray(o + n * 4, o + n * 5)),
      levels = p.levels.map(error => {
        const { from, J } = thin(whole, error),
          place = new Int16Array(from.length * 4);
        from.forEach((v, i) => {
          for (let k = 0; k < 3; k++) place[i * 4 + k] = Math.round(whole.P[v * 3 + k] / UNIT);
          place[i * 4 + 3] = whole.A[v];
        });
        return { v: from.length, t: J.length / 3, at: put(place), index: put(new Uint16Array(J)) };
      });
    o += n * 5;
    head[p.name] = { box: [-p.ox, p.nx * p.mm / 1000 - p.ox, -p.oy, p.ny * p.mm / 1000 - p.oy], deep: p.deep, page: p.page, on: p.at, levels };
    console.log(p.name.padEnd(16), levels.map(l => l.t).join(' / '), 'triangles');
  }
  const json = Buffer.from(JSON.stringify({ unit: UNIT, pieces: head })),
    text = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]),
    length = Buffer.alloc(4);
  length.writeUInt32LE(text.length);
  const packed = zlib.deflateRawSync(Buffer.concat([length, text, ...parts]), { level: 9 });
  fs.writeFileSync(path.join(OUT, f + '.bin'), packed);
  for (const e of fs.readdirSync(OUT).filter(e => e.startsWith(f + '-') || e === f + '.bin')) console.log(e, Math.round(fs.statSync(path.join(OUT, e)).size / 1024), 'KB');
}
fs.rmSync(tmp, { recursive: true });
