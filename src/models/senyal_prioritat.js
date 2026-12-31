import { letters } from '../passeig/letters.js';

export const meta = {
  id: 'senyal_prioritat',
  name: 'Sign of a zone where people on foot go first',
  about: 'Where the side road begins, one plate tells drivers to keep to ten and to leave the road to those on foot.',
  kind: 'street',
  place: { order: 64, at: 'kerb', every: 90, named: /^$/, size: [0.2, 0.2], tall: 5.1, solid: 0.06, near: 34, far: 200, maxNear: 2, maxFar: 8, farShadow: true },
};

const INK = 0x24282b,
  WHITE = 0xe6e7e4,
  BLUE = 0x27458f,
  RED = 0xb8262f;

/** One plate of 0.83 by 1.41 m on a steel post, looking to -z. */
export function build(k, detail) {
  const far = !!detail,
    { box, put } = k,
    metal = [k.cyl(0.038, 0.038, 5.05, 0x8f9496, far ? 6 : 12, 0, 2.525, 0)],
    paint = [box(0.83, 1.41, 0.02, WHITE, 0, 4.385, -0.055)];
  if (far) return { parts: { metal, paint: [...paint, box(0.7, 0.38, 0.004, BLUE, 0, 4.55, -0.068)] } };
  const face = (g, x, y, z = 0) => put(put(g, { rot: [0, Math.PI, 0] }), { at: [-x, y, -0.067 - z] }),
    write = (text, h, x, y, hex = INK, z = 0) => paint.push(...letters(k, text, { h, d: 0.003, hex, weight: 600 }).shapes.map(g => face(g, x, y, z))),
    disc = (r, hex, x, y, z) => paint.push(face(put(k.cyl(r, r, 0.004, hex, 30), { rot: [Math.PI / 2, 0, 0] }), x, y, z));
  write('Zona de prioritat', 0.062, 0, 4.96);
  write('per a vianants', 0.062, 0, 4.86);
  paint.push(face(box(0.7, 0.38, 0.004, BLUE, 0, 0, 0), 0, 4.6));
  disc(0.028, WHITE, -0.2, 4.72, 0.004);
  for (const [a, b] of [[[0, 0.09], [0.005, -0.02]], [[0.005, -0.02], [-0.055, -0.12]], [[0.005, -0.02], [0.05, -0.12]], [[0, 0.06], [-0.05, 0]], [[0, 0.06], [0.05, 0.01]]]) paint.push(face(k.rod([a[0], a[1], 0], [b[0], b[1], 0], 0.012, WHITE, 0.01, 5), -0.2, 4.59, 0.004));
  for (const x of [0.08, 0.26]) paint.push(face(k.paint(new k.THREE.TorusGeometry(0.065, 0.008, 5, 22), WHITE), x, 4.53, 0.004));
  for (const [a, b] of [[[0.08, 0], [0.14, 0.1]], [[0.14, 0.1], [0.23, 0.1]], [[0.23, 0.1], [0.16, 0]], [[0.16, 0], [0.08, 0]], [[0.26, 0], [0.22, 0.14]], [[0.14, 0.1], [0.16, 0]]]) paint.push(face(k.rod([a[0], a[1], 0], [b[0], b[1], 0], 0.008, WHITE, 0.008, 5), 0, 4.53, 0.004));
  disc(0.155, RED, -0.2, 4.18, 0);
  disc(0.12, WHITE, -0.2, 4.18, 0.003);
  write('10', 0.11, -0.2, 4.125, INK, 0.006);
  disc(0.155, RED, 0.2, 4.18, 0);
  disc(0.12, BLUE, 0.2, 4.18, 0.003);
  paint.push(face(put(box(0.26, 0.032, 0.004, RED), { rot: [0, 0, -Math.PI / 4] }), 0.2, 4.18, 0.006));
  paint.push(face(box(0.3, 0.17, 0.003, INK), 0.2, 3.86), face(box(0.28, 0.15, 0.003, WHITE), 0.2, 3.86, 0.003));
  write('Excepte en zones', 0.022, 0.2, 3.885, INK, 0.006);
  write('senyalitzades', 0.022, 0.2, 3.835, INK, 0.006);
  metal.push(box(0.12, 0.04, 0.05, 0x9da2a4, 0, 4.9, -0.025), box(0.12, 0.04, 0.05, 0x9da2a4, 0, 3.9, -0.025), k.cyl(0.07, 0.07, 0.012, 0x7d8284, 14, 0, 0.006, 0));
  return { parts: { metal, paint } };
}
