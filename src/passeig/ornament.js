import * as THREE from 'three';
import * as M from '../monument.js';
import { SHEETS } from '../monument/skin.js';
import { TIER } from '../tier.js';

const asked = new Map(),
  ready = new Map();

async function load(name) {
  const r = await fetch(`./data/ornaments/${name}.bin`);
  if (!r.ok) throw new Error(`ornaments/${name}.bin: ${r.status}. Run node tools/ornament/pack.mjs ${name}`);
  const buffer = await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(),
    n = new Uint32Array(buffer, 0, 1)[0];
  ready.set(name, { buffer, from: 4 + n, ...JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))) });
}

/** Brings files of carved pieces, drawn in tools/ornament/<name>.py and packed by pack.mjs beside it. Await it before the first relief(). */
export const carvings = (...names) =>
  Promise.all(
    names.map(name => {
      if (!asked.has(name))
        asked.set(
          name,
          load(name).catch(e => {
            asked.delete(name);
            throw e;
          })
        );
      return asked.get(name);
    })
  );

/** Whether walls wear the sheets that carved pieces need: on High and Ultra, near by. Elsewhere plainer shapes do. */
export const carved = () => M.near() && TIER.level > 1;

/**
 * A carved piece as a shape of the masons' kit, its back on z = 0 and its origin where the drawing has it: relief('rocamora/keystone').
 * w, h: its width and height in metres; one of them alone keeps its proportions, without both it is as large as drawn. deep: how far its highest place stands out, by default in proportion.
 * curl: how far its upper end comes forward. coarser: levels to go down, for pieces high up. The stone it is given to has to name the file in `carving`, see house().
 * On High and Ultra its corners all face forward and the sheet says where the surface leans; on Medium, and far off, the few corners it has carry that themselves.
 */
export function relief(name, { w, h, deep, curl = 0, tint, coarser = 0, id = 0.5 } = {}) {
  const [file, piece] = name.split('/'),
    { buffer, from, unit, pieces } = ready.get(file) ?? {},
    p = pieces?.[piece];
  if (!p) throw new Error(pieces ? `ornaments/${file}.bin has no "${piece}". There are: ${Object.keys(pieces).join(', ')}` : `relief('${name}') before carvings('${file}')`);
  const [x0, x1, y0, y1] = p.box,
    sx = w ? w / (x1 - x0) : h ? h / (y1 - y0) : 1,
    sy = h ? h / (y1 - y0) : sx,
    flat = Math.sqrt(sx * sy),
    sz = deep ? deep / p.deep : flat,
    fine = carved(),
    level = p.levels[Math.min(2, (fine ? 3 - TIER.level + (flat < 0.45 ? 1 : 0) : 2) + coarser)],
    place = new Int16Array(buffer, from + level.at, level.v * 4),
    index = new Uint16Array(buffer, from + level.index, level.t * 3),
    sheet = SHEETS.indexOf(`${file}-${p.page}`) + 1,
    tall = (y1 - y0) * sy,
    P = new Float32Array(level.v * 3),
    N = new Float32Array(level.v * 3),
    U = new Float32Array(level.v * 2),
    C = new Uint8Array(level.v * 4).fill(255),
    A = new Uint8Array(level.v * 4);
  if (!sheet) throw new Error(`"${file}-${p.page}" is missing in SHEETS of src/monument/skin.js`);
  for (let i = 0; i < level.v; i++) {
    const x = place[i * 4] * unit,
      y = place[i * 4 + 1] * unit,
      t = curl ? Math.max(0, (y - y0) / (y1 - y0)) : 0,
      bend = (-curl * 2.2 * t ** 1.2) / tall,
      l = Math.hypot(1, bend);
    P[i * 3] = x * sx;
    P[i * 3 + 1] = y * sy;
    P[i * 3 + 2] = place[i * 4 + 2] * unit * sz + curl * t ** 2.2;
    N[i * 3 + 1] = bend / l;
    N[i * 3 + 2] = 1 / l;
    U[i * 2] = fine ? x + p.on[0] : P[i * 3];
    U[i * 2 + 1] = fine ? y + p.on[1] : P[i * 3 + 1];
    C[i * 4 + 3] = Math.min(255, (sz / flat) * 63.75);
    A[i * 4] = place[i * 4 + 3];
    A[i * 4 + 1] = 200;
    A[i * 4 + 2] = fine ? sheet : 0;
    A[i * 4 + 3] = id * 255;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true));
  g.setAttribute('aS', new THREE.BufferAttribute(A, 4, true));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
  if (!fine) g.computeVertexNormals();
  return tint ? M.tint(g, tint) : g;
}
