import { letters } from '../passeig/letters.js';

export const meta = {
  id: 'senyal_direccio',
  name: 'Direction sign',
  about: 'White boards on two posts tell drivers the way to the squares of the centre.',
  kind: 'street',
  place: { order: 62, at: 'kerb', every: 90, named: /^$/, size: [0.7, 0.12], tall: 4.3, solid: 0.1, near: 36, far: 220, maxNear: 2, maxFar: 8, farShadow: true },
};

const POST = 0x8f9496,
  BOARD = 0xe8eae8,
  INK = 0x23282c,
  RED = 0xb3242e,
  WIDE = 1.7,
  /** Text, underside of the board, way of the arrow (0 straight on, 1 to the left), arrow in a red disc. */
  LINES = [
    ['Pl. Catalunya', 3.82, 0, true],
    ['Pl. Glòries', 3.5, 1, true],
    ['Via Laietana', 3.18, 1, false],
  ];

/** The written side looks to -z; seen from there x runs from right to left. */
export function build(k, detail) {
  const far = !!detail,
    { box, put } = k,
    metal = [-0.3, 0.3].map(x => k.cyl(0.05, 0.05, 4.2, POST, far ? 6 : 14, x, 2.1, 0)),
    paint = LINES.map(([, y]) => box(WIDE, 0.29, 0.03, BOARD, 0, y + 0.145, -0.07)),
    face = g => put(put(g, { rot: [0, Math.PI, 0] }), { at: [0, 0, -0.087] });
  paint.push(box(0.95, 0.2, 0.03, 0x252c33, 0.35, 4.25, -0.07));
  if (far) return { parts: { metal, paint } };
  const write = (text, hex, h, x, y) => paint.push(...letters(k, text, { h, d: 0.003, hex, weight: 500, align: 0 }).shapes.map(g => face(put(g, { at: [x, y, 0] })))),
    arrow = (x, y, way, hex, z) => {
      const g = k.plate([[-0.018, -0.07], [0.018, -0.07], [0.018, 0.01], [0.055, 0.01], [0, 0.075], [-0.055, 0.01], [-0.018, 0.01]], 0.003, hex, [], 0);
      paint.push(face(put(put(g, { rot: [0, 0, way ? Math.PI / 2 : 0] }), { at: [x, y, z] })));
    };
  for (const [text, y, way, disc] of LINES) {
    if (disc) paint.push(face(put(k.cyl(0.105, 0.105, 0.004, RED, 28), { rot: [Math.PI / 2, 0, 0], at: [-0.71, y + 0.145, 0.001] })));
    arrow(-0.71, y + 0.145, way, disc ? 0xf0f0ec : INK, 0.005);
    write(text, INK, 0.135, -0.55, y + 0.08);
    for (const x of [-0.3, 0.3]) metal.push(box(0.13, 0.04, 0.05, 0x9da2a4, x, y + 0.145, -0.035));
  }
  write('Pg. de Gràcia', 0xf0f0ec, 0.095, -0.76, 4.2);
  for (const x of [-0.3, 0.3]) metal.push(k.cyl(0.056, 0.056, 0.02, 0x7d8284, 14, x, 4.21, 0), box(0.2, 0.012, 0.2, 0x7d8284, x, 0.006, 0));
  return { parts: { metal, paint } };
}
