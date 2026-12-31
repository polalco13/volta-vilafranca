import { foliage } from '../passeig/room.js';

export const meta = {
  id: 'jardinera_rodona',
  name: 'Round planter',
  about: 'A round grey tub that keeps cars off the middle of the pavement, planted anew with the seasons.',
  kind: 'street',
  place: { order: 60, at: 'kerb', every: 90, named: /^$/, size: [1.36, 1.36], tall: 1.3, solid: 0.68, near: 30, far: 190, maxNear: 8, maxFar: 24, farShadow: true },
};

const TUB = 0x8d8f90,
  R = 0.67,
  H = 0.72;

/** A tub of grey sheet with grasses, low shrubs, red flowers and one tuft of sword-shaped leaves. */
export function build(k, detail) {
  const far = !!detail,
    { THREE, hash } = k,
    n = far ? 14 : 48,
    tub = new THREE.LatheGeometry([[R - 0.03, 0], [R - 0.03, 0.03], [R, 0.03], [R, H], [R - 0.035, H], [R - 0.035, H - 0.1]].map(p => new THREE.Vector2(...p)), n),
    soil = k.cyl(R - 0.03, R - 0.03, 0.02, 0x3a2e24, n, 0, H - 0.09, 0),
    parts = { matte: [k.paint(tub, TUB), soil], cloth: [], leaf: [] };
  if (far) {
    parts.cloth.push(k.put(k.ball(0.6, 0x4c6a35), { scale: [1, 0.42, 1], at: [0, H, 0] }), k.put(k.ball(0.26, 0x3f5a35), { scale: [1, 1.7, 1], at: [0.05, H + 0.32, 0] }));
    return { parts };
  }
  const heap = (count, x, z, w, y0, y1, size, colors, seed) => parts.leaf.push(foliage(k, count * 2, [x - w, x + w, y0 - 0.04, y1 - 0.04, z - w, z + w], { size: size * 0.72, rise: true, sides: 1, colors, seed }));
  heap(260, 0.02, 0.05, 0.4, H - 0.06, H + 0.28, 0.1, [0x4c6a35, 0x5b7c3c, 0x3f5a30], 5);
  heap(150, -0.36, 0.1, 0.22, H - 0.08, H + 0.22, 0.1, [0x9aa04e, 0x87944a, 0xb0ad62], 11);
  heap(150, 0.38, -0.12, 0.2, H - 0.08, H + 0.25, 0.09, [0x55783a, 0x6b8a42], 17);
  heap(70, -0.08, 0.4, 0.17, H - 0.02, H + 0.2, 0.075, [0xa81d2c, 0xc02a35, 0x8c1626], 23);
  heap(60, 0.16, -0.42, 0.15, H - 0.02, H + 0.2, 0.075, [0xa81d2c, 0xc02a35], 29);
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4,
      lean = 0.15 + hash(i, 3) * 0.75,
      l = 0.5 + hash(i, 4) * 0.35,
      at = u => [0.05 + Math.sin(a) * lean * l * u, H - 0.05 + l * u * Math.cos(lean * u * 0.9), Math.cos(a) * lean * l * u],
      side = [Math.cos(a) * 0.017, 0, -Math.sin(a) * 0.017],
      rows = [0, 0.35, 0.7, 1].map((u, j) => [-1, 1].map(s => at(u).map((v, q) => v + side[q] * s * [1, 1.1, 0.7, 0.08][j]))),
      hex = [0x3f5a35, 0x54703f, 0x35492e][i % 3];
    parts.cloth.push(k.skin(rows, hex), k.skin(rows.map(r => r.slice().reverse()), hex));
  }
  return { parts };
}
