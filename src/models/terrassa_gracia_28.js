import * as M from '../monument.js';
import { house } from '../passeig/house.js';
import { FRONTS } from '../passeig/houses.js';
import { letters } from '../passeig/letters.js';
import { foliage } from '../passeig/room.js';
import { leaning } from '../passeig/pit.js';
import { bar, footprint, setting } from '../passeig/terrace.js';

const SITE = FRONTS[28],
  /** The strip that the red cloth covers on the orthophotograph of 2024: along the front of no. 28 and away from it. */
  FROM = -1.04,
  TO = 8.96,
  NEAR = 4.3,
  FAR = 8.56,
  UNITS = 3,
  LONG = (TO - FROM) / UNITS,
  RIDGE = 2.74,
  EAVES = 2.2,
  BLACK = 0x1c1d1f,
  RED = 0xc3171d,
  OAK = 0xa67a4d,
  /** The pavement falls towards Gran Via. */
  SLOPE = -0.0165,
  HEAVY = "'Arial Black', 'Helvetica Neue', Helvetica, sans-serif";

const middles = Array.from({ length: UNITS }, (_, i) => FROM + (i + 0.5) * LONG),
  tables = middles.flatMap(c => [[c - 0.84, 5.45], [c + 0.84, 5.45], [c - 0.84, 7.3], [c + 0.84, 7.3]]),
  planters = Array.from({ length: 4 }, (_, i) => FROM + (i + 0.5) * ((TO - FROM) / 4));

export const meta = {
  id: 'terrassa_gracia_28',
  name: 'Terrace before Passeig de Gràcia 28',
  about: 'Tables and wooden armchairs under three red cloth roofs on black posts, with planters towards the side road.',
  kind: 'landmark',
  album: false,
  footing: false,
  reach: 45,
  at: SITE.at,
  solid: [footprint((FROM + TO) / 2, 8.86, TO - FROM, 0.44), footprint(-1.5, 6.75, 0.6, 1.5), footprint(-1.5, 8.45, 0.65, 0.7), ...tables.map(([x, z]) => footprint(x, z, 0.9, 1.5))].map(P => P.map(([x, z]) => SITE.plan(x, z))),
};

export async function build(k, detail) {
  const model = house(k, detail, meta.id, SITE, {}),
    lean = leaning(SLOPE),
    h = { near: model.near, far: model.far, put: (slot, hex, ...shapes) => model.put(slot, hex, ...lean(...shapes)), set: (slot, ...shapes) => model.set(slot, ...lean(...shapes)) };
  middles.forEach(x => roof(h, x));
  if (h.near) for (const [x, turn] of [[FROM - 0.012, -M.PI / 2], [TO + 0.012, M.PI / 2]]) h.put('cloth', 0xf4f0ea, k.put(letters(k, 'FIVE GUYS', { h: 0.15, d: 0.004, hex: 0xf4f0ea, weight: 900, font: HEAVY }).shapes, { rot: [0, turn, 0], at: [x, EAVES - 0.27, (NEAR + FAR) / 2] }));
  tables.forEach(([x, z], i) => setting(h, x, z, i, { top: { slot: 'paint', hex: BLACK }, legs: BLACK, wood: OAK, arms: true }));
  planters.forEach((x, i) => planter(h, k, x, i));
  if (h.near) things(h, k);
  return model.done();
}

/** One cloth roof: a beam on two posts, two slopes held by folding arms, a bar and a hanging edge at each end. */
function roof(h, c) {
  const { near } = h,
    half = LONG / 2,
    cloth = new M.Mesh({ blocks: 0 });
  for (const z of [NEAR + 0.22, FAR - 0.25]) h.put('paint', BLACK, bar(c - 0.045, c + 0.045, 0, RIDGE, z - 0.045, z + 0.045), bar(c - 0.12, c + 0.12, 0, 0.012, z - 0.12, z + 0.12));
  h.put('paint', BLACK, bar(c - 0.09, c + 0.09, RIDGE, RIDGE + 0.13, NEAR, FAR));
  for (const s of [-1, 1]) {
    const e = c + s * half,
      a = [c + s * 0.09, RIDGE + 0.09, NEAR + 0.04],
      b = [c + s * 0.09, RIDGE + 0.09, FAR - 0.04],
      p = [e - s * 0.05, EAVES + 0.06, FAR - 0.04],
      q = [e - s * 0.05, EAVES + 0.06, NEAR + 0.04];
    if (s < 0) {
      cloth.quad(b, a, q, p);
      cloth.quad(a, b, p, q);
    } else {
      cloth.quad(a, b, p, q);
      cloth.quad(b, a, q, p);
    }
    h.put('paint', BLACK, bar(e - 0.05, e + 0.05, EAVES, EAVES + 0.09, NEAR, FAR));
    h.put('cloth', RED, bar(e - 0.006 + s * 0.004, e + 0.006 + s * 0.004, EAVES - 0.32, EAVES, NEAR + 0.05, FAR - 0.05));
    if (near)
      for (const z of [NEAR + 0.3, FAR - 0.3]) {
        const w = z < 6 ? 0.55 : -0.55;
        h.put('paint', BLACK, M.rod([[c + s * 0.09, RIDGE + 0.02, z], [c + s * 0.85, RIDGE - 0.24, z + w]], 0.02, { n: 5 }), M.rod([[c + s * 0.85, RIDGE - 0.24, z + w], [e - s * 0.05, EAVES + 0.04, z + 0.05 * Math.sign(w)]], 0.018, { n: 5 }));
      }
  }
  h.put('cloth', RED, cloth.done());
}

/** A dark metal trough with shrubs that shuts the terrace off from the side road. */
function planter(h, k, x, i) {
  const w = (TO - FROM) / 4 - 0.06;
  h.put('matte', 0x25272a, bar(x - w / 2, x + w / 2, -0.03, 0.78, 8.66, 9.06));
  if (h.near) for (const q of [-0.5, 0.5]) h.put('cloth', 0xe9e5dd, k.put(letters(k, 'FIVE GUYS', { h: 0.085, d: 0.004, hex: 0xe9e5dd, weight: 900, font: HEAVY }).shapes, { at: [x + q * w * 0.52, 0.52, 9.062] }));
  h.put('matte', 0x3a3026, bar(x - w / 2 + 0.03, x + w / 2 - 0.03, 0.74, 0.785, 8.69, 9.03));
  if (h.far) h.put('cloth', 0x3a5a30, bar(x - w / 2 + 0.05, x + w / 2 - 0.05, 0.78, 1.12, 8.7, 9.02));
  else {
    h.put('matte', 0x0b110a, bar(x - w / 2 + 0.09, x + w / 2 - 0.09, 0.76, 1.04, 8.77, 8.95));
    for (const [n, y0, y1, z0, z1] of [[340, 0.74, 1.08, 8.95, 9.04], [240, 0.74, 1.08, 8.68, 8.77], [280, 0.98, 1.16, 8.72, 9]]) h.set('leaf', foliage(k, n, [x - w / 2 + 0.05, x + w / 2 - 0.05, y0, y1, z0, z1], { size: 0.055, rise: true, sides: 1, colors: [0x3f5230, 0x55683c, 0x34452a, 0x6d7a48], seed: 11 + i + n }));
  }
}

/** What stands at the upper end: the serving trolley with its red top, the folding board, the bin on wheels. */
function things(h, k) {
  const x = -1.5,
    z = 6.75,
    wheel = (a, b) => M.put(M.turned([[0, -0.016], [0.045, -0.016], [0.055, -0.008], [0.055, 0.008], [0.045, 0.016], [0, 0.016]], { n: 12 }), { rot: [M.PI / 2, 0, 0], at: [a, 0.055, b] });
  h.put('paint', 0x222325, bar(x - 0.27, x + 0.27, 0.12, 0.9, z - 0.72, z + 0.72));
  h.put('paint', RED, bar(x - 0.3, x + 0.3, 0.9, 0.945, z - 0.76, z + 0.76));
  h.put('metal', 0xa8abad, [-1, 1].flatMap(a => [-1, 1].map(b => wheel(x + a * 0.22, z + b * 0.64))));
  h.put('cloth', 0xf4f0ea, k.put(letters(k, 'FIVE GUYS', { h: 0.15, d: 0.004, hex: 0xf4f0ea, weight: 900, font: HEAVY }).shapes, { rot: [0, -M.PI / 2, 0], at: [x - 0.273, 0.42, z] }));

  const board = s => M.put([bar(-0.31, 0.31, 0, 1.12, -0.012, 0.012)], { rot: [0, -M.PI / 2, 0] }).map(g => M.put(g, { rot: [0, 0, -s * 0.2], at: [-1.62 - s * 0.2225, 0, 4.95] }));
  h.put('paint', 0xb0161b, board(1), board(-1));
  h.put('paint', 0xf0ece4, M.put(M.put(bar(-0.25, 0.25, 0.14, 0.88, 0.013, 0.016), { rot: [0, -M.PI / 2, 0] }), { rot: [0, 0, -0.2], at: [-1.62 - 0.2225, 0, 4.95] }));
  const onBoard = (...shapes) => M.put(shapes.flat(9).map(g => M.put(g, { rot: [0, -M.PI / 2, 0] })), { rot: [0, 0, -0.2], at: [-1.62 - 0.2225, 0, 4.95] });
  h.put('cloth', 0xf4f0ea, onBoard(k.put(letters(k, 'FIVE GUYS', { h: 0.062, d: 0.003, hex: 0xf4f0ea, weight: 900, font: HEAVY }).shapes, { at: [0, 0.96, 0.013] })));
  h.put('matte', 0xb79a6c, onBoard(bar(-0.22, 0.22, 0.17, 0.85, 0.016, 0.018)));
  h.put('matte', 0xb0161b, onBoard(bar(-0.14, 0.14, 0.47, 0.56, 0.018, 0.02)));
  h.put('matte', 0x202123, bar(x - 0.27, x + 0.27, 0.1, 0.95, 8.12, 8.68), M.put(bar(-0.3, 0.3, 0, 0.09, -0.31, 0.31), { rot: [0, 0, 0.05], at: [x, 0.95, 8.4] }));
  h.put('metal', 0xa8abad, wheel(x - 0.2, 8.62), wheel(x + 0.2, 8.62));
}
