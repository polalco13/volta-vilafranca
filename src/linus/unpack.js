import * as THREE from 'three';

const BYTES_PER_CORNER = 36;

/**
 * The shapes of a file by tools/linus/bake.py, by their names, and its header. Throws when it cannot be fetched. kinds: names of surfaces in the order the game counts them.
 * Attributes: aK kind, clearness and metal; aC root of the colour, roughness; aT place on the surface in metres and in the light maps, both as shares; aD, aL, aS root of the light of sky, lamps and suns.
 */
export async function unpack(url, kinds) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), shapes = {};
  const kind = head.kinds.map(k => { const i = kinds.indexOf(k); if (i < 0) throw new Error(`${url}: no surface called ${k}`); return i; });
  for (const [name, { corners: c, triangles, at, lo, size }] of Object.entries(head.meshes)) {
    const B = new Uint8Array(b, 4 + n + at), T = B.subarray(c * BYTES_PER_CORNER), t = triangles * 3, P = new Float32Array(c * 3), N = new Int8Array(c * 4), K = new Uint8Array(c * 4), I = new Uint32Array(t);
    const words = (first, count) => { const A = new Uint16Array(c * count); for (let k = 0; k < count; k++) for (let i = 0, lo = (first + 2 * k) * c, hi = lo + c; i < c; i++) A[i * count + k] = B[lo + i] | B[hi + i] << 8; return A; };
    const bytes = first => { const A = new Uint8Array(c * 4); for (let k = 0; k < 4; k++) for (let i = 0, o = (first + k) * c; i < c; i++) A[i * 4 + k] = B[o + i]; return A; };
    const Q = words(0, 3); for (let i = 0; i < c * 3; i++) P[i] = lo[i % 3] + Q[i] / 65535 * size[i % 3];
    for (let i = 0; i < c; i++) { for (let k = 0; k < 3; k++) N[i * 4 + k] = B[(8 + k) * c + i]; K[i * 4] = kind[B[6 * c + i]]; K[i * 4 + 1] = B[7 * c + i]; K[i * 4 + 2] = B[11 * c + i]; }
    for (let i = 0, v = 0; i < t; i++) I[i] = v += T[i] | T[t + i] << 8 | T[2 * t + i] << 16 | T[3 * t + i] << 24;
    const g = shapes[name] = new THREE.BufferGeometry(), set = (key, A, items, whole) => g.setAttribute(key, new THREE.BufferAttribute(A, items, whole));
    set('position', P, 3); set('normal', N, 4, true); set('aK', K, 4, false); set('aC', bytes(12), 4, true); set('aT', words(16, 4), 4, true); set('aD', bytes(24), 4, true); set('aL', bytes(28), 4, true); set('aS', bytes(32), 4, true);
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingBox(); g.computeBoundingSphere();
  }
  return { shapes, head };
}
