import * as THREE from 'three';

const holes = [];
const bounds = new THREE.Box2();
export const RAMPS = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(1e6, 1e6, 1e6, 1e6)) };
export function open(pieces) { for (const q of pieces) { const turn = q.reduce((s, [x, z], i) => { const [u, w] = q[(i + 1) % 4]; return s + x * w - u * z; }, 0), c = turn < 0 ? [...q].reverse() : q, X = c.map(p => p[0]), Z = c.map(p => p[1]); for (const [x, z] of c) bounds.expandByPoint(new THREE.Vector2(x, z)); holes.push({ c, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }); } }
/** Does x, z lie in one of them, or less than `rim` metres beside it? */
export const isOpen = (x, z, rim = 0) => x > bounds.min.x - rim && x < bounds.max.x + rim && z > bounds.min.y - rim && z < bounds.max.y + rim && holes.some(h => x > h.x0 - rim && x < h.x1 + rim && z > h.z0 - rim && z < h.z1 + rim && h.c.every(([a, b], i) => { const [u, w] = h.c[(i + 1) % 4], l = Math.hypot(u - a, w - b) || 1; return ((u - a) * (z - b) - (w - b) * (x - a)) / l > -rim; }));

/** Takes the open cuttings out of a shape that lies on the ground, with everything it knows of its corners. ox, oz: where its own nought lies. Shapes that are nowhere near stay untouched. */
export function carve(g, ox = 0, oz = 0) {
  const P = g.attributes.position; if (!P || !holes.length) return g; const n = P.count, I = g.index?.array, count = I ? I.length : n, A = Object.entries(g.attributes); if (A.some(([, a]) => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute)) return g;
  if (!g.boundingBox) g.computeBoundingBox(); const B = g.boundingBox;
  if (B.max.x + ox <= bounds.min.x || B.min.x + ox >= bounds.max.x || B.max.z + oz <= bounds.min.y || B.min.z + oz >= bounds.max.y) return g;
  const near = holes.filter(h => h.x1 > B.min.x + ox && h.x0 < B.max.x + ox && h.z1 > B.min.z + oz && h.z0 < B.max.z + oz); if (!near.length) return g;
  const X = i => P.getX(i) + ox, Z = i => P.getZ(i) + oz, sizes = A.map(([, a]) => a.itemSize), corner = i => { const v = [X(i), Z(i)]; for (const [, a] of A) for (let k = 0; k < a.itemSize; k++) v.push(a.array[i * a.itemSize + k]); return v; }, between = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), keep = [], more = []; let cut = false;
  for (let i = 0; i < count; i += 3) {
    const t = I ? [I[i], I[i + 1], I[i + 2]] : [i, i + 1, i + 2], xs = t.map(X), zs = t.map(Z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), hit = near.filter(h => h.x1 > x0 && h.x0 < x1 && h.z1 > z0 && h.z0 < z1); if (!hit.length) { keep.push(...t); continue; }
    let left = [t.map(corner)], touched = false; const thin = flat(left[0]);
    for (const h of hit) { const next = []; for (const whole of left) {
      let rest = whole; const out = []; for (let k = 0; k < 4 && rest.length > 2; k++) { const [a, b] = h.c[k], [u, w] = h.c[(k + 1) % 4], d = rest.map(p => (u - a) * (p[1] - b) - (w - b) * (p[0] - a)), inn = [], off = []; for (let q = 0; q < rest.length; q++) { const r = (q + 1) % rest.length, p = rest[q]; (d[q] >= 0 ? inn : off).push(p); if (d[q] * d[r] < 0) { const m = between(p, rest[r], d[q] / (d[q] - d[r])); inn.push(m); off.push(m); } } if (off.length > 2) out.push(off); rest = inn; }
      if (rest.length > 2 && (thin ? span(rest) > .002 : size(rest) > 1e-5)) { touched = true; next.push(...out); } else next.push(whole); } left = next; }
    if (!touched) { keep.push(...t); continue; } cut = true; for (const p of left) for (let q = 2; q < p.length; q++) if (thin || size([p[0], p[q - 1], p[q]]) > 1e-6) more.push(p[0], p[q - 1], p[q]);
  }
  if (!cut) return g; const total = n + more.length; let o = 2;
  A.forEach(([k, a], j) => { const T = a.array.constructor, s = sizes[j], v = new T(total * s), whole = T !== Float32Array && T !== Float64Array; v.set(a.array.subarray(0, n * s)); more.forEach((m, i) => { for (let q = 0; q < s; q++) v[(n + i) * s + q] = whole ? Math.round(m[o + q]) : m[o + q]; }); o += s; g.setAttribute(k, new THREE.BufferAttribute(v, s, a.normalized)); });
  const ix = keep; for (let i = 0; i < more.length; i++) ix.push(n + i); g.setIndex(new THREE.BufferAttribute(total > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); return g;
}
/** Twice the area on the map. */
const size = p => { let s = 0; for (let i = 0; i < p.length; i++) { const [x, z] = p[i], [u, w] = p[(i + 1) % p.length]; s += x * w - u * z; } return Math.abs(s); };
/** The upright side of a kerbstone has no area on the map. */
const flat = p => size(p) < 1e-5;
/** How far such a side reaches. */
const span = p => { const X = p.map(q => q[0]), Z = p.map(q => q[1]); return Math.hypot(Math.max(...X) - Math.min(...X), Math.max(...Z) - Math.min(...Z)); };
