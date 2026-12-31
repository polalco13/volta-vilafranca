import * as M from '../monument.js';
import { front } from '../passeig/frame.js';
import { house } from '../passeig/house.js';
import { letters } from '../passeig/letters.js';
import { leaning, lid, turningMaterial } from '../passeig/pit.js';
import { bar } from '../passeig/terrace.js';

/** Metres up the street (S) and across it (T): the stairwell and the lift on the city's 1:500 map, depths and the roof of the lift from the LiDAR survey. */
const MID = 68.55,
  AXIS = 10.5,
  SITE = front('even', 63.6, 73.5, AXIS),
  SLOPE = -0.0165,
  WELL = { s0: 63.78, s1: 68.1, t0: 8.95, t1: 12 },
  FLIGHT = { from: 67.6, n: 10, going: 0.27, riser: 0.173, wall: 10.3 },
  LIFT = { s0: 70.1, s1: 73.3, t0: 9.65, t1: 12, high: 4.3 },
  GLASS = 1,
  BRONZE = 0x77705f,
  DARK = 0x2f3130,
  STEEL = 0xa9adad,
  PANE = 0x8fb5a8;

const area = (s0, s1, t0, t1) =>
  [
    [s0, t0],
    [s1, t0],
    [s1, t1],
    [s0, t1],
  ].map(([s, t]) => SITE.plan(MID - s, AXIS - t));

export const meta = {
  id: 'aparcament_saba_gracia',
  name: 'Saba car park, Passeig de Gràcia',
  about: 'The way down on foot to the car park under Passeig de Gràcia: stairs behind glass and a lift in a glass box.',
  kind: 'landmark',
  album: false,
  footing: false,
  reach: 60,
  at: SITE.at,
  solid: [area(WELL.s0 - 0.05, WELL.s1 + 0.05, WELL.t0 - 0.05, WELL.t1 + 0.05), area(LIFT.s0, LIFT.s1, LIFT.t0, LIFT.t1)],
};

const lean = leaning(SLOPE),
  at = (s, y, t) => [MID - s, y, AXIS - t],
  block = (s0, s1, y0, y1, t0, t1) => lean(bar(MID - s1, MID - s0, y0, y1, AXIS - t1, AXIS - t0)),
  tube = (path, r, n) => lean(M.rod(path.map(p => at(...p)), r, { n }));

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, {});
  parapet(h);
  rail(h);
  lift(h);
  hoop(h);
  if (h.far) {
    h.put('matte', 0x2a3130, block(WELL.s0, FLIGHT.from, -0.05, 0.03, WELL.t0, WELL.t1), block(FLIGHT.from, WELL.s1, -0.05, 0.03, WELL.t0, FLIGHT.wall));
    return h.done();
  }
  names(h, k);
  const model = await h.done(),
    t = (WELL.t0 + WELL.t1) / 2,
    half = (WELL.t1 - WELL.t0) / 2,
    mid = FLIGHT.wall - t,
    z1 = FLIGHT.from - WELL.s0,
    z0 = FLIGHT.from - WELL.s1 + 0.05,
    [x, , z] = at(FLIGHT.from, 0, t),
    whole = lid(half, 0, z1, SLOPE),
    rest = lid((mid + half) / 2, z0, 0, SLOPE).translate((mid - half) / 2, 0, 0);
  model.joints.steps = {
    at: [x, 0.03 + SLOPE * x, z],
    rot: [0, M.PI / 2, 0],
    parent: 'site',
    extra: [
      {
        geo: k.merge([whole, rest]),
        mat: turningMaterial(k, 'saba-stairs', {
          half,
          mid,
          z0,
          z1,
          n: FLIGHT.n,
          going: FLIGHT.going,
          riser: FLIGHT.riser,
          back: 2.45,
          disc: [1.2, -1.12, 1.06, 0.46],
          wall: [0.42, 0.55, 0.51],
          floor: [0.27, 0.27, 0.25],
        }),
      },
    ],
  };
  return model;
}

/** Glass on three sides of the well and beside the second flight, between dark posts, with a bronze-coloured bar above and below. */
function parapet(h) {
  const { s0, s1, t0, t1 } = WELL,
    runs = [
      [[s0, t0], [s1, t0], 1],
      [[s0, t0], [s0, t1], 2],
      [[s0, t1], [s1, t1], 2],
      [[s1, t0], [s1, FLIGHT.wall], 1],
    ],
    strip = (a, b, y0, y1, w) => block(Math.min(a[0], b[0]) - w, Math.max(a[0], b[0]) + w, y0, y1, Math.min(a[1], b[1]) - w, Math.max(a[1], b[1]) + w);
  for (const [a, b, n] of runs) {
    h.put('metal', BRONZE, strip(a, b, GLASS - 0.045, GLASS, 0.028), strip(a, b, -0.05, 0.07, 0.035));
    for (let i = 0; i < n; i++) {
      const p = [0, 1].map(j => a.map((v, c) => v + ((b[c] - v) * (i + j)) / n)),
        long = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]),
        inn = (q, r) => q.map((v, c) => v + ((r[c] - v) * 0.05) / long);
      h.glass(PANE, strip(inn(p[0], p[1]), inn(p[1], p[0]), 0.07, GLASS - 0.045, 0.006));
      if (i) h.put('matte', DARK, block(p[0][0] - 0.02, p[0][0] + 0.02, 0.05, GLASS - 0.02, p[0][1] - 0.02, p[0][1] + 0.02));
    }
  }
  for (const [s, t] of [[s0, t0], [s0, t1], [s1, t0], [s1, t1]]) h.put('matte', DARK, block(s - 0.055, s + 0.055, -0.05, GLASS + 0.005, t - 0.055, t + 0.055));
}

/** The dark iron rail on the wall between the flights and the steel hand rail on the pavement side, as far as they stand above the ground. */
function rail(h) {
  const { from, going, riser, wall } = FLIGHT,
    fall = riser / going,
    top = 0.96,
    y = s => top - Math.max(0, from - s) * fall,
    foot = from - top / fall;
  h.put('matte', 0x262423, tube([[WELL.s1, top, wall], [from, top, wall], [foot, 0.02, wall]], 0.024, h.far ? 4 : 6));
  h.put('plain', 0x8e9a95, block(WELL.s0 + 1.12, WELL.s1, -0.05, 0.05, wall - 0.05, wall + 0.05), block(WELL.s1 - 0.05, WELL.s1 + 0.05, -0.05, 0.045, WELL.t0, wall));
  if (h.far) return;
  h.put('metal', STEEL, tube([[WELL.s1 - 0.1, 0.93, WELL.t1 - 0.1], [from + 0.1, 0.93, WELL.t1 - 0.1], [from + 0.1 - 0.9 / fall, 0.03, WELL.t1 - 0.1]], 0.021, 8));
  h.put('matte', 0x262423, tube([[WELL.s1, 0.14, wall], [from, 0.14, wall], [from - 0.1 / fall, 0.04, wall]], 0.012, 4));
  for (let s = WELL.s1 - 0.12; s > foot + 0.1; s -= 0.115) h.put('matte', 0x262423, block(s - 0.009, s + 0.009, Math.max(0.03, y(s) - 0.82), y(s), wall - 0.009, wall + 0.009));
}

/** The lift: a box of dark glass in a steel frame, plates below, a flat roof of greenish glass, the shaft and the car within. */
function lift(h) {
  const { s0, s1, t0, t1, high } = LIFT,
    p = 0.06,
    frame = (y0, y1, w) => [block(s0, s1, y0, y1, t0, t0 + w), block(s0, s1, y0, y1, t1 - w, t1), block(s0, s0 + w, y0, y1, t0, t1), block(s1 - w, s1, y0, y1, t0, t1)];
  for (const s of [s0, s1 - 2 * p]) for (const t of [t0, t1 - 2 * p]) h.put('metal', BRONZE, block(s, s + 2 * p, -0.1, high - 0.05, t, t + 2 * p));
  h.put('metal', BRONZE, frame(-0.1, 0.2, 0.07), frame(high - 0.14, high - 0.05, 0.08));
  h.put('metal', 0x8a8d88, block(s0 - 0.06, s1 + 0.06, high - 0.05, high - 0.02, t0 - 0.06, t1 + 0.06));
  h.put('paint', 0x7f9f97, block(s0 - 0.02, s1 + 0.02, high - 0.02, high, t0 - 0.02, t1 + 0.02));
  h.put('matte', 0x3a3d3a, block(s0 + 0.1, s1 - 0.1, -0.05, 0.05, t0 + 0.1, t1 - 0.1));
  const wall = [
    [s0 + 2 * p, s1 - 2 * p, t0 + 0.02, t0 + 0.035],
    [s0 + 2 * p, s1 - 2 * p, t1 - 0.035, t1 - 0.02],
    [s0 + 0.02, s0 + 0.035, t0 + 2 * p, t1 - 2 * p],
    [s1 - 0.035, s1 - 0.02, t0 + 2 * p, t1 - 2 * p],
  ];
  for (const [a, b, c, d] of wall) h.glass(0x1a2521, block(a, b, 0.2, high - 0.14, c, d));
  h.put('matte', 0x5f6159, block(s0 + 0.036, s0 + 0.06, 0.2, 0.95, t0 + 2 * p, t1 - 2 * p));
  const a = s0 + 1.05,
    b = s1 - 0.35,
    c = t0 + 0.4,
    d = t1 - 0.3;
  h.put('matte', 0x222521, block(a, b, 2.35, 2.55, c, d), block(b - 0.03, b, 0.06, 2.35, c, d), block(a, b, 0.05, 0.09, c, d));
  if (h.far) return;
  for (const s of [a, b - 0.05]) for (const t of [c, d - 0.05]) h.put('metal', 0x3c3f3b, block(s, s + 0.05, 0.05, high - 0.15, t, t + 0.05));
  h.put('metal', 0x3c3f3b, block(a, b, high - 0.55, high - 0.45, c, c + 0.08), block(a, b, high - 0.55, high - 0.45, d - 0.08, d), block(a + 0.8, a + 1.1, high - 0.45, high - 0.2, c + 0.3, d - 0.4));
  h.put('matte', 0x494d49, block(a - 0.02, a + 0.01, 0.09, 2.2, c + 0.1, (c + d) / 2 - 0.006), block(a - 0.02, a + 0.01, 0.09, 2.2, (c + d) / 2 + 0.006, d - 0.1));
  h.put('glow', 0xdfeee6, block(a + 0.3, b - 0.3, 2.33, 2.348, c + 0.3, d - 0.3));
  const doors = [s0 + 0.7, s0 + 1.55];
  h.put('metal', BRONZE, block(s0 + 0.12, s1 - 0.12, 2.24, 2.32, t1 - 0.06, t1 + 0.012));
  for (const s of [doors[0] - 0.6, ...doors, doors[1] + 0.6]) h.put('metal', BRONZE, block(s - 0.02, s + 0.02, 0.2, 2.24, t1 - 0.05, t1 + 0.01));
}

/** The low steel rail between the lift and the kerb. */
function hoop(h) {
  const t = 9.2;
  if (h.far) return;
  h.put('metal', STEEL, tube([[70.15, 0.02, t], [70.15, 0.42, t], [70.22, 0.47, t], [73.4, 0.47, t], [73.47, 0.42, t], [73.47, 0.02, t]], 0.026, 8));
  for (const s of [71.25, 72.35]) h.put('metal', STEEL, block(s - 0.02, s + 0.02, 0, 0.46, t - 0.02, t + 0.02));
}

/** The names on the glass: white on the lift, pale green on the parapet, with the blue sign of the toll tag below that of the lift. */
function names(h, k) {
  const text = (words, height, hex, weight = 500) => letters(k, words, { h: height, d: 0.003, hex, weight, font: "'Avenir Next', 'Futura', sans-serif", align: 0.5 }).shapes,
    face = { road: 0, down: M.PI / 2, up: -M.PI / 2, pavement: M.PI },
    set = (shapes, side, s, y, t) => lean(k.put(shapes, { rot: [0, face[side], 0], at: at(s, y, t) })),
    { s0, s1, t0, t1 } = LIFT,
    ms = (s0 + s1) / 2,
    mt = (t0 + t1) / 2;
  for (const [side, s, t] of [['road', ms, t0 - 0.004], ['down', s0 - 0.004, mt], ['up', s1 + 0.004, mt]]) {
    const out = { road: [0, -0.003], down: [-0.003, 0], up: [0.003, 0] }[side];
    h.put('plain', 0xe9ece8, set(text('saba°', 0.29, 0xe9ece8), side, s, 2.72, t));
    h.put('plain', 0x1c2f8a, set([k.put(k.card(0.66, 0.32), {})], side, s, 2.34, t));
    h.put('plain', 0xffffff, set(text('VIA T', 0.16, 0xffffff, 700), side, s + out[0], 2.26, t + out[1]));
  }
  const pale = 0xa9cdc2,
    w = WELL;
  h.put('plain', pale, set(text('saba°', 0.17, pale), 'road', w.s1 - 0.95, 0.52, w.t0 - 0.01), set(text('saba°', 0.17, pale), 'down', w.s0 - 0.01, 0.52, w.t0 + 0.75), set(text('saba°', 0.17, pale), 'pavement', w.s1 - 1.1, 0.52, w.t1 + 0.01), set(text('aparcaments', 0.05, pale), 'pavement', w.s1 - 1.1, 0.4, w.t1 + 0.01));
}
