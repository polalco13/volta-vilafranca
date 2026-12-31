// Takes the bumps out of the carriageways in public/data/land.json: node tools/land-even.mjs     last, after tools/land.py and tools/land-level.mjs
// The fit of land.py gives a street its height but does not ask that it runs smoothly: walls, cuttings and the grain of the 5 m model leave steps that throw a car about. Here every street that cars use may bend only gently along each lane; the ground beside it comes along. Landmarks, the sea, quays and beaches stay where they are.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { unpack, heightOf } from '../src/land-grid.js'; import { BCN, CITY, project } from '../src/city.js'; import { PLOT, toWorld } from '../src/villa/plan.js';
globalThis.self ??= globalThis; // some models ask for the window
const ROOT = path.resolve(import.meta.dirname, '..'), DATA = path.join(ROOT, BCN ? 'public/data' : `cities/${CITY}/data`), F = path.join(DATA, 'land.json'), J = JSON.parse(fs.readFileSync(F));
if (!J.levelled || J.evened) { console.log(J.evened ? 'done already: run tools/land.py and tools/land-level.mjs first' : 'run tools/land-level.mjs first'); process.exit(1); }
const CARS = 7, EVERY = 3, ARMS = [4, 8]; // the last rank of street that cars use; metres between two soundings, and how far before and behind each the slope is compared
const BEND = 3, LEVEL = 1.5, KEEP = .12, FOLLOW = .5, PIN = 30; // how much it matters that a lane does not bend, that a street is level from kerb to kerb, that the ground keeps its height, that the ground beside a street moves with it, and that a landmark stays
const G = await unpack(J), { nx, nz, step, h: was } = G, N = nx * nz;

// ---------- the streets
const raw = Buffer.concat(JSON.parse(fs.readFileSync(path.join(DATA, 'streets.json'))).map(s => Buffer.from(s, 'base64'))), hl = raw.readUInt32LE(4), head = JSON.parse(raw.subarray(8, 8 + hl)), T = { float32: Float32Array, int32: Int32Array, uint32: Uint32Array };
const get = k => { const [t, o, n] = head.sections[k], C = T[t]; return new C(raw.buffer.slice(raw.byteOffset + 8 + hl + o, raw.byteOffset + 8 + hl + o + n * C.BYTES_PER_ELEMENT)); }, E = get('edges'), at = get('edge.at'), xy = get('edge.xy');
/** Points along every street: x, z, direction, half width. */
const points = [];
for (let e = 0; e < E.length / 8; e++) {
  if (E[e * 8 + 3] > CARS) continue; const half = Math.max(1.5, E[e * 8 + 5] / 20); let left = 0;
  for (let i = at[e]; i < at[e + 1] - 1; i++) {
    const [a, b, c, d] = xy.subarray(i * 2, i * 2 + 4), L = Math.hypot(c - a, d - b); if (L < .01) continue; let s = left;
    for (; s < L; s += EVERY) points.push([a + (c - a) * s / L, b + (d - b) * s / L, (c - a) / L, (d - b) / L, half]); left = s - L;
  }
}

// ---------- what is asked for, as rows of a sparse matrix over the corners of the grid
let ix = new Int32Array(1 << 24), val = new Float32Array(1 << 24), n = 0; const rows = [0], goal = [];
const put = (k, v) => { if (n === ix.length) { const a = new Int32Array(n * 2), b = new Float32Array(n * 2); a.set(ix); b.set(val); ix = a; val = b; } ix[n] = k; val[n++] = v; };
/** The three corners that carry a point, as in heightOf(). */
const corner = (x, z, w) => { const u = Math.min(nx - 1.001, Math.max(0, (x - G.x0) / step)), v = Math.min(nz - 1.001, Math.max(0, (z - G.z0) / step)), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * nx + i, hi = Math.max(p, q), lo = Math.min(p, q); put(k, (1 - hi) * w); put(p > q ? k + 1 : k + nx, (hi - lo) * w); put(k + nx + 1, lo * w); };
/** Ends a row: the change of height asked for is what takes away `share` of what the row amounts to now. */
const row = share => { let s = 0; for (let i = rows.at(-1); i < n; i++) s += val[i] * was[ix[i]]; rows.push(n); goal.push(-s * share); };
for (const [x, z, dx, dz, half] of points) {
  for (const o of [-half * .75, 0, half * .75]) for (const r of ARMS) { const a = x - dz * o, b = z + dx * o, w = BEND * 4 / r; corner(a + dx * r, b + dz * r, w); corner(a, b, -2 * w); corner(a - dx * r, b - dz * r, w); row(1); }
  corner(x - dz * half, z + dx * half, LEVEL); corner(x + dz * half, z - dx * half, -LEVEL); row(1);
}

// ---------- what stays
const keep = new Float32Array(N).fill(KEEP * KEEP); for (let k = 0; k < N; k++) if (was[k] <= .02) keep[k] = PIN * PIN;
const fixed = BCN ? [PLOT.map(([u, w]) => toWorld(u + (u < 20 ? -8 : 8), w + (w < 20 ? -8 : 8)))] : []; // the villa's plan holds the heights of its plot
for (const f of fs.readdirSync(path.join(ROOT, 'src/models')).sort()) {
  const meta = (await import('../src/models/' + f)).meta; if (meta?.kind !== 'landmark' || (meta.city || 'barcelona') !== CITY || !meta.at || !meta.covers?.length || /^(pont_|rambla_de_mar|park_guell|laberint|placa_catalunya|parc_|font_|cascada)/.test(meta.id)) continue; // the open ones follow the ground, as in land-level.mjs
  const [x0, z0] = project(...meta.at); for (const r of meta.covers) fixed.push(r.map(([a, b]) => [a + x0, b + z0]));
}
for (const r of fixed) {
  const X = r.map(p => p[0]), Z = r.map(p => p[1]), i0 = Math.max(0, Math.floor((Math.min(...X) - G.x0) / step)), i1 = Math.min(nx - 1, Math.ceil((Math.max(...X) - G.x0) / step)), j0 = Math.max(0, Math.floor((Math.min(...Z) - G.z0) / step)), j1 = Math.min(nz - 1, Math.ceil((Math.max(...Z) - G.z0) / step));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = G.x0 + i * step, z = G.z0 + j * step; let inside = false; for (let a = 0, b = r.length - 1; a < r.length; b = a++) if ((r[a][1] > z) !== (r[b][1] > z) && x < (r[b][0] - r[a][0]) * (z - r[a][1]) / (r[b][1] - r[a][1]) + r[a][0]) inside = !inside; if (inside) keep[j * nx + i] = PIN * PIN;
  }
}

// ---------- the change of height d that meets all this best (conjugate gradients)
const M = goal.length, FF = FOLLOW * FOLLOW;
function apply(d, out) {
  for (let k = 0; k < N; k++) out[k] = keep[k] * d[k];
  for (let i = 0; i < M; i++) { let s = 0; for (let q = rows[i]; q < rows[i + 1]; q++) s += val[q] * d[ix[q]]; for (let q = rows[i]; q < rows[i + 1]; q++) out[ix[q]] += val[q] * s; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (i < nx - 1) { const s = FF * (d[k] - d[k + 1]); out[k] += s; out[k + 1] -= s; } if (j < nz - 1) { const s = FF * (d[k] - d[k + nx]); out[k] += s; out[k + nx] -= s; } }
}
const d = new Float64Array(N), r = new Float64Array(N), p = new Float64Array(N), Ap = new Float64Array(N), diag = Float64Array.from(keep, v => v + 4 * FF);
for (let i = 0; i < M; i++) for (let q = rows[i]; q < rows[i + 1]; q++) { r[ix[q]] += val[q] * goal[i]; diag[ix[q]] += val[q] * val[q]; }
let rz = 0; for (let k = 0; k < N; k++) { p[k] = r[k] / diag[k]; rz += r[k] * p[k]; } const first = rz; let turns = 0;
while (rz > first * 1e-7 && turns++ < 1500) { apply(p, Ap); let s = 0; for (let k = 0; k < N; k++) s += p[k] * Ap[k]; const a = rz / s; let next = 0; for (let k = 0; k < N; k++) { d[k] += a * p[k]; r[k] -= a * Ap[k]; next += r[k] * r[k] / diag[k]; } const b = next / rz; rz = next; for (let k = 0; k < N; k++) p[k] = r[k] / diag[k] + b * p[k]; }

// ---------- written and told
const q = new Uint16Array(N), now = new Float32Array(N); for (let k = 0; k < N; k++) { q[k] = Math.round((Math.max(0, was[k] + d[k]) + 20) * 64); now[k] = q[k] / 64 - 20; }
const pack = Uint16Array.from(q, (v, k) => k ? v - q[k % nx ? k - 1 : k - nx] : v); fs.writeFileSync(F, JSON.stringify({ ...J, evened: true, h: zlib.deflateSync(Buffer.from(pack.buffer), { level: 9 }).toString('base64') }));
const rank = (a, s) => a[Math.min(a.length - 1, Math.floor(a.length * s))], told = (what, h) => { const g = { ...G, h }, a = points.map(([x, z, dx, dz]) => Math.abs(heightOf(g, x + dx * 4, z + dz * 4) - 2 * heightOf(g, x, z) + heightOf(g, x - dx * 4, z - dz * 4)) / 4 * 100).sort((a, b) => a - b); console.log(what.padEnd(7), 'slope changes within 4 m by', [.5, .9, .95, .99, .999].map(s => `${s * 100}%: ${rank(a, s).toFixed(2)}`).join('  '), 'points'); };
told('before', was); told('after', now); const moved = points.map(([x, z]) => Math.abs(heightOf({ ...G, h: now }, x, z) - heightOf(G, x, z))).sort((a, b) => a - b);
console.log(turns, 'turns; streets moved by', [.5, .9, .99, 1].map(s => `${s * 100}%: ${rank(moved, s).toFixed(2)}`).join('  '), 'm');
