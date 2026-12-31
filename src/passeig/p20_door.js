import * as M from '../monument.js';
import { letters } from './letters.js';
import { arc, clad, curl, swell } from './p20_carving.js';
import { box, fan, plate, ring, stone, wire } from './parts.js';

const { PI } = M;

/** A console of two hanging acanthus leaves with a fluted strip between them, under a double slab whose top is at `top`. */
export function leafConsole(h, x, top, { w, tall, out, z }) {
  const line = swell(top - 0.12, { tall: tall - 0.12, out, z: 0 }),
    side = [[0, top - tall], ...line, [out * 0.9, top - 0.12], [out * 0.9, top], [0, top]],
    leaf = w * 0.36;
  h.add('cut', M.put(M.slab(side, w - 0.03, { blocks: 0, back: true, tint: 0xcabfae }), { rot: [0, -PI / 2, 0], at: [x - w / 2 + 0.015, 0, z] }));
  h.add('cut', stone(x - w / 2 - 0.06, x + w / 2 + 0.06, top - 0.06, top, 0, z + out + 0.08, { bevel: 0.012 }), stone(x - w / 2 - 0.02, x + w / 2 + 0.02, top - 0.12, top - 0.06, 0, z + out + 0.03, { bevel: 0.01 }), stone(x - w / 2 - 0.03, x + w / 2 + 0.03, top - tall - 0.03, top - tall + 0.025, 0, z + out * 0.34, { bevel: 0.01 }));
  if (h.far) return;
  const face = line.map(([a, b]) => [a + z + 0.012, b]);
  for (const s of [-1, 1]) {
    const c = x + s * (w / 2 - leaf / 2);
    h.add('cut', clad(face, c, leaf, { deep: 0.05, lobes: 6, steps: 4 }));
    h.add('cut', M.put(fan(leaf * 0.55, 0.11, [-28, 28], { teeth: 2 }), { rot: [0, 0, PI], at: [c, top - 0.12, z + out * 0.9] }));
    h.add('cut', M.put(M.volute(tall * 0.13, 0.03, { turns: 1.4, n: 14, side: s }), { rot: [0, (s * PI) / 2, 0], at: [x + s * (w / 2 - 0.01), top - tall * 0.42, z + out * 0.72] }));
  }
  h.add('cut', [-0.03, 0, 0.03].map(d => clad(face.map(([a, b]) => [a - 0.012, b]), x + d, 0.026, { deep: 0.014, lobes: 3, steps: 3 })));
}

/** One of the two small cups of leaves on which the consoles by the door stand. */
export function cup(h, x, y, w, tall, z) {
  h.add('cut', stone(x - w * 0.36, x + w * 0.36, y, y + tall * 0.24, 0, z + 0.05, { bevel: 0.008 }), stone(x - w / 2, x + w / 2, y + tall * 0.86, y + tall, 0, z + 0.09, { bevel: 0.008 }), stone(x - w * 0.3, x + w * 0.3, y + tall * 0.2, y + tall * 0.9, 0, z + 0.015, { bevel: 0 }));
  if (h.far) return;
  for (const s of [-1, 1]) h.add('cut', M.put(fan(w * 0.34, tall * 0.62, [s * 20, s * 58], { teeth: 3, sizes: [0.95, 0.9] }), { at: [x + s * w * 0.06, y + tall * 0.24, z + 0.02] }));
  h.add('cut', M.put(M.rosette(w * 0.12, { petals: 5 }), { at: [x, y + tall * 0.62, z + 0.04] }));
}

/** The swelling foot of the keystone: two fluted halves that narrow to a pair of small rolls. */
function boss(x, top) {
  const n = 9,
    m = 20,
    shell = s =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = 1 - i / n,
          wide = 0.08 + 0.26 * Math.sqrt(1 - t ** 2.2),
          out = 0.12 + 0.17 * Math.sqrt(1 - t * t);
        return Array.from({ length: m + 1 }, (_, j) => {
          const v = s > 0 ? j / m : 1 - j / m;
          return [x + s * wide * v, top - 0.3 * t - 0.05 * v * (1 - t), out * Math.sqrt(1 - (v * 0.94) ** 2.6) + 0.016 * Math.cos(v * 5 * 2 * PI) * Math.sqrt(t * (1.2 - t)) - 0.03 * Math.exp(-((v / 0.09) ** 2))];
        });
      });
  return [shell(-1), shell(1)].map(rows => M.surface(rows, { crease: 50, blocks: 0 }));
}

/** The keystone over the house door: a block with the owner's initials in a lozenge of four rings and four palmettes, above two broad leaves that roll outwards. */
function keystone(h, x) {
  h.add('cut', stone(x - 0.24, x + 0.24, 3.9, 4.31, 0, 0.2, { bevel: 0.012 }), stone(x - 0.27, x + 0.27, 4.28, 4.33, 0, 0.23, { bevel: 0.01 }), stone(x - 0.31, x + 0.31, 4.33, 4.41, 0, 0.29, { bevel: 0.02 }), stone(x - 0.35, x + 0.35, 3.87, 3.91, 0, 0.27, { bevel: 0.01 }));
  if (h.far) return h.add('cut', stone(x - 0.24, x + 0.24, 3.6, 3.88, 0, 0.2, { bevel: 0 }));
  h.add('cut', boss(x, 3.88), M.put(fan(0.09, 0.2, [-24, 0, 24], { teeth: 2 }), { at: [x, 3.7, 0.24] }));
  for (const s of [-1, 1]) {
    h.add('cut', M.put(M.rosette(0.055, { petals: 8 }), { rot: [0, s * 0.35, 0], at: [x + s * 0.23, 3.81, 0.25] }), M.put(M.volute(0.045, 0.03, { turns: 1.3, n: 14, side: s }), { at: [x + s * 0.12, 3.85, 0.3] }));
    h.add('cut', M.put(M.turned([[0.045, 0], [0.04, 0.03], [0, 0.05]], { n: 9 }), { rot: [PI / 2, 0, 0], at: [x + s * 0.055, 3.57, 0.12] }));
    h.add('cut', stone(x + s * 0.205 - 0.008, x + s * 0.205 + 0.008, 3.98, 4.22, 0.19, 0.212, { bevel: 0 }));
  }
  const y = 4.12,
    q = 0.125,
    lines = [[[x - 0.09, y], [x, y - 0.09], [x + 0.09, y], [x, y + 0.09], [x - 0.09, y]], arc(x - 0.025, y - 0.01, 0.035, 0.4 * PI, 1.9 * PI, 8), [[x + 0.01, y - 0.045], [x + 0.01, y + 0.045]], arc(x + 0.012, y + 0.022, 0.026, -0.5 * PI, 0.5 * PI, 6), arc(x + 0.012, y - 0.022, 0.026, -0.5 * PI, 0.5 * PI, 6)];
  h.add('cut', wire(lines, { w: 0.016, d: 0.022, z: 0.222 }));
  for (const [a, b] of [[0, q], [0, -q], [q, 0], [-q, 0]]) h.add('cut', wire([ring(x + a, y + b, 0.034, 12)], { w: 0.018, d: 0.034, z: 0.234 }));
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) h.add('cut', M.put(fan(0.045, 0.1, [-30, 0, 30], { teeth: 1 }), { rot: [0, 0, Math.atan2(-a, b)], at: [x + a * 0.03, y + b * 0.03, 0.2] }));
}

/** One half of the frieze over the door, s: to which side: a flower, a ball, a trefoil and a leaf in round scrolls, then a spear. */
function scrolls(x, y, s) {
  const bar = (line, r) => M.rod(line.map(([a, b]) => [a, b, 0.035]), t => r * (1 - 0.45 * t), { n: 5, caps: false }),
    turns = [[0.43, 0.105, 1], [0.625, 0.1, -1], [0.81, 0.088, 1], [0.965, 0.066, -1]],
    out = turns.map(([d, r, t]) => bar(curl(x + s * d, y, r, s > 0 ? PI : 0, s * t * 1.15, 14), 0.019));
  out.push(M.put(M.rosette(0.1, { petals: 8 }), { at: [x + s * 0.43, y + 0.015, 0.035] }), M.put(M.turned([[0.045, 0], [0.04, 0.03], [0.02, 0.045]], { n: 8 }), { rot: [PI / 2, 0, 0], at: [x + s * 0.43, y + 0.015, 0.06] }));
  out.push(M.put(M.turned([[0.05, 0], [0.048, 0.03], [0.03, 0.055], [0, 0.065]], { n: 10 }), { rot: [PI / 2, 0, 0], at: [x + s * 0.625, y, 0.012] }));
  out.push(M.put(M.rosette(0.06, { petals: 3 }), { at: [x + s * 0.81, y, 0.03] }), M.put(M.rosette(0.04, { petals: 4 }), { at: [x + s * 0.965, y, 0.025] }));
  for (const [d, up, turn] of [[0.33, -0.05, 0.5], [0.33, 0.06, 2.5], [0.53, 0.08, -0.4], [0.53, -0.09, 2.7], [0.72, 0.075, 0.5], [0.72, -0.08, 2.5], [0.89, 0.06, -0.4], [0.89, -0.065, 2.7], [1.04, 0.03, -0.9], [1.04, -0.03, -2.2]]) out.push(M.put(fan(0.045, 0.075, [0], { teeth: 2 }), { rot: [0, 0, s * turn], at: [x + s * d, y + up, 0.015] }));
  out.push(M.put(fan(0.05, 0.3, [s * 82, s * 98], { teeth: 4, sizes: [1, 1] }), { at: [x + s * 1.04, y, 0.012] }));
  return out;
}

/** The stone round the house door between x0 and x1: two round mouldings with a row of pointed studs between them, a carved frieze and the keystone. */
export function portal(h, x0, x1, top) {
  const x = (x0 + x1) / 2,
    way = d => [[x0 - d, 0.9], [x0 - d, top + d], [x1 + d, top + d], [x1 + d, 0.9]];
  const roll = [[0, 0], [0.005, 0.045], [0.03, 0.075], [0.06, 0.08], [0.09, 0.06], [0.1, 0]];
  h.add('cut', M.moulding(roll, way(0), { on: 'wall', z: -0.12, blocks: 0 }), M.moulding(roll, way(0.22), { on: 'wall', z: -0.01, blocks: 0 }));
  keystone(h, x);
  if (h.far) return;
  const stud = (a, b) => h.add('cut', M.put(M.turned([[0.06, 0], [0.022, 0.045], [0.012, 0.07], [0, 0.075]], { n: 4, flat: true }), { rot: [PI / 2, 0, 0], at: [a, b, -0.12] }));
  for (let y = 1.0; y < top + 0.1; y += 0.125) for (const a of [x0 - 0.155, x1 + 0.155]) stud(a, y);
  for (let a = x0; a < x1; a += 0.125) if (Math.abs(a - x) > 0.38) stud(a, top + 0.155);
  h.add('cut', plate(box(x - 1.43, x + 1.43, 3.95, 4.31), 0, 0.008, { tint: 0xe2d9cb }));
  for (const s of [-1, 1]) {
    h.add('cut', scrolls(x, 4.13, s));
    h.add('cut', wire([[[x + s * 0.3, 4.0], [x + s * 1.38, 4.0], [x + s * 1.38, 4.26], [x + s * 0.3, 4.26]]], { w: 0.024, d: 0.03, z: 0.036 }));
  }
}

/** The dark enamel plate with the number, its corners bitten out and its sides swelling. x, y: its middle. */
export function numberPlate(h, k, x, y, z) {
  const half = [[0, 0.088], [0.045, 0.088], [0.058, 0.076], [0.085, 0.076], [0.1, 0.066], [0.1, 0.046], [0.128, 0.04], [0.118, 0.018], [0.13, 0]],
    right = [...half, ...half.slice(0, -1).reverse().map(([a, b]) => [a, -b])],
    outline = [...right, ...right.slice(1, -1).reverse().map(([a, b]) => [-a, b])].reverse(),
    at = f => outline.map(([a, b]) => [x + a * f, y + b * f]);
  h.put('paint', 0xe4e2da, plate(at(1), z, 0.012));
  h.put('paint', 0x15171c, plate(at(0.93), z + 0.012, 0.003));
  h.put('plain', 0xf1f0ea, M.put(letters(k, '20', { h: 0.095, d: 0.004, hex: 0xf1f0ea, font: "Georgia, 'Times New Roman', serif", weight: 700, px: 700 }).shapes, { at: [x, y - 0.047, z + 0.015] }));
}
