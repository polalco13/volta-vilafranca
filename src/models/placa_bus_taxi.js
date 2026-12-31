import { letters } from '../passeig/letters.js';

export const meta = {
  id: 'placa_bus_taxi',
  name: 'Sign of the bus and taxi lane',
  about: 'A blue plate on a lamp post keeps the lane by the kerb for buses and taxis.',
  kind: 'street',
  place: { order: 63, at: 'kerb', every: 90, named: /^$/, size: [0.2, 0.2], tall: 0.1, solid: 0.1, near: 34, far: 200, maxNear: 3, maxFar: 8 },
};

const BLUE = 0x1f63a8,
  WHITE = 0xeceeed,
  LOW = 3.3,
  HIGH = 4.3,
  HALF = 0.45,
  Z = -0.13;

/** A plate with a bus and the word taxi, looking to -z, held 13 cm before the middle of its post. */
export function build(k, detail) {
  const { box, put } = k,
    paint = [box(HALF * 2, HIGH - LOW, 0.02, BLUE, 0, (LOW + HIGH) / 2, Z)];
  if (detail) return { parts: { paint } };
  const metal = [LOW + 0.2, HIGH - 0.2].map(y => box(0.24, 0.05, 0.1, 0x8f9496, 0, y, Z + 0.06)),
    f = Z - 0.012,
    line = (w, h, x, y, hex = WHITE, z = f) => paint.push(box(w, h, 0.004, hex, x, y, z)),
    mid = (LOW + HIGH) / 2;
  for (const y of [LOW + 0.025, HIGH - 0.025]) line(HALF * 2 - 0.03, 0.014, 0, y);
  for (const x of [-HALF + 0.022, HALF - 0.022]) line(0.014, HIGH - LOW - 0.05, x, mid);
  line(0.6, 0.24, 0, 3.98);
  for (let i = 0; i < 6; i++) line(0.075, 0.085, -0.235 + i * 0.094, 4.03, BLUE, f - 0.003);
  for (const x of [-0.18, 0.18]) paint.push(put(k.cyl(0.05, 0.05, 0.005, WHITE, 18), { rot: [Math.PI / 2, 0, 0], at: [x, 3.86, f - 0.001] }), put(k.cyl(0.026, 0.026, 0.005, BLUE, 14), { rot: [Math.PI / 2, 0, 0], at: [x, 3.86, f - 0.005] }));
  paint.push(...letters(k, 'taxi', { h: 0.19, d: 0.004, hex: WHITE, weight: 600 }).shapes.map(g => put(put(g, { rot: [0, Math.PI, 0] }), { at: [0, 3.47, f + 0.002] })));
  return { parts: { paint, metal } };
}
