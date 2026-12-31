import * as M from '../monument.js';
import { house } from '../passeig/house.js';
import { FRONTS } from '../passeig/houses.js';
import { ashlar, bow, box, casement, closed, plate, stone, wire } from '../passeig/parts.js';
import { roofs as roofscape } from '../passeig/roof_things.js';
import { ROOFS } from '../passeig/roofs.js';

const SITE = FRONTS[22],
  W = SITE.width,
  H = W / 2,
  /** Middles of the three bays, read from the square front. */
  BAYS = [1.525, 4.12, 6.72].map(v => v - H),
  FLOOR = [0, 5.44, 9.96, 13.88, 17.68],
  TOP = 21.99,
  DEEP = 30.2;
const PLOT = [
  [-H, 0],
  [H, 0],
  [H, -30.08],
  [-H + 0.17, -DEEP],
];

export const meta = {
  id: 'passeig_gracia_22',
  name: 'Passeig de Gràcia 22',
  about: 'A narrow house of 1884 with three round-headed windows over a rusticated ground floor and long iron balconies.',
  kind: 'landmark',
  album: false,
  footing: false,
  reach: 60,
  at: SITE.at,
  covers: [PLOT.map(([x, z]) => SITE.plan(x, z))],
  solid: [PLOT.map(([x, z]) => SITE.plan(x, z))],
};

const STONES = {
    cut: ['limestone', { color: 0xc3b8a3, color2: 0xac9f89, relief: 0.55, vary: 0.08, dirt: 0.6, far: { color: 0xb8ad98 } }],
    wall: ['limestone', { color: 0xc0b5a0, color2: 0xa89c87, relief: 0.6, vary: 0.12, dirt: 0.55, far: { color: 0xb3a893 } }],
    base: ['montjuic', { color: 0xa89c87, color2: 0x8f8370, relief: 0.8, vary: 0.1, dirt: 0.55, far: { color: 0x9b8f7b } }],
    back: ['render', { color: 0xbcab90, color2: 0xa3927a, dirt: 0.55, far: { color: 0xaf9e84 } }],
  },
  IRON = 0x33302c,
  IRON_PALE = 0x7c7a74,
  FRAME = 0x2c2a28,
  SHADE = 0xb3a797;

const level = (profile, path, y, o = {}) => M.moulding(profile, path, { y, blocks: 0, ...o });
const put3 = (g, x, y, z) => M.put(g, { at: [x, y, z] });
const EDGE = [[0, 0], [0.02, 0], [0.03, 0.03], [0.05, 0.05], [0.1, 0.12], [0.11, 0.15], [0.11, 0.2], [0, 0.2]],
  ARCHIVOLT = [[0, 0], [0, 0.055], [0.1, 0.06], [0.11, 0.045], [0.12, 0.07], [0.24, 0.08], [0.25, 0.06], [0.27, 0.1], [0.32, 0.11], [0.33, 0]],
  IMPOST = [[0, 0], [0.02, 0], [0.03, 0.03], [0.06, 0.05], [0.06, 0.1], [0.1, 0.15], [0.1, 0.2], [0.15, 0.27], [0.17, 0.28], [0.17, 0.33], [0, 0.34]];

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, STONES);
  ground(h);
  noble(h);
  upper(h);
  cornice(h);
  body(h);
  return h.done();
}

/** A bracket: a scroll above a fluted shaft. The sizes are those of its face and depth. */
function bracket(h, x, top, { w = 0.24, tall = 0.42, out = 0.5, drop = 0 } = {}) {
  const side = [[0, -tall], [out * 0.2, -tall], [out * 0.3, -tall * 0.72], [out * 0.46, -tall * 0.4], [out * 0.82, -tall * 0.26], [out, -tall * 0.2], [out, 0], [0, 0]];
  h.add('cut', M.put(M.slab(side, w, { blocks: 0, back: true, tint: SHADE }), { rot: [0, -M.PI / 2, 0], at: [x - w / 2, top, 0] }));
  if (h.far) return;
  h.add('cut', stone(x - w / 2 - 0.03, x + w / 2 + 0.03, top - 0.06, top, 0, out + 0.03, { bevel: 0.01 }));
  for (const s of [-1, 1]) h.add('cut', put3(M.volute(0.045, 0.03, { turns: 1.2, n: 12, side: s }), x + s * (w / 2 - 0.05), top - tall * 0.2, out));
  h.add('cut', [-0.3, 0, 0.3].map(q => M.put(M.rod([[0, -tall * 0.92, out * 0.24], [0, -tall * 0.62, out * 0.4], [0, -tall * 0.34, out * 0.72]], 0.014, { n: 4 }), { at: [x + q * w, top, 0.012] })));
  if (drop) h.add('cut', M.put(M.turned([[0, -0.2], [0.05, -0.17], [0.08, -0.1], [0.115, -0.03], [0.12, 0]], { n: 10, a0: -M.PI / 2, a1: M.PI / 2 }), { at: [x, top - tall, 0], scale: [1, 1, 0.7] }), stone(x - w / 2 - 0.02, x + w / 2 + 0.02, top - tall - 0.02, top - tall + 0.03, 0, 0.13, { bevel: 0.008 }));
}

/** A long balcony with cast balusters between stouter posts. x0, x1: ends of its slab. */
function balcony(h, y, { x0 = -H + 0.26, x1 = H - 0.4, out = 0.75, tall = 1.02, hex = IRON, brackets }) {
  const { near } = h,
    d = out - 0.11,
    a = x0 + 0.11,
    b = x1 - 0.11,
    z = out - 0.06,
    l = x0 + 0.06,
    r = x1 - 0.06;
  h.add('cut', level(EDGE, [[a, 0], [a, d], [b, d], [b, 0]], y - 0.2, { tint: 0xd0c6b7 }), M.prism([[a, d], [b, d], [b, 0], [a, 0]], y - 0.2, y, { blocks: 0, bottom: true, tint: SHADE }));
  for (const [x, o] of brackets) bracket(h, x, y - 0.2, o);
  const bar = post => (post ? [[0.03, 0], [0.034, 0.03], [0.03, 0.06], [0.026, 0.12], [0.026, tall - 0.12], [0.034, tall - 0.08], [0.03, tall]] : [[0.016, 0], [0.016, 0.2], [0.009, 0.215], [0.022, 0.24], [0.01, 0.262], [0.022, 0.285], [0.01, 0.305], [0.019, 0.34], [0.021, 0.4], [0.012, 0.62], [0.009, tall - 0.12], [0.016, tall - 0.09], [0.009, tall - 0.07], [0.014, tall]]);
  const spindle = (x, zz, post) => h.put('paint', hex, M.put(M.turned(bar(post), { n: post ? 8 : 5 }), { at: [x, y + 0.03, zz] }));
  const posts = [l, l + 2.51, r - 2.51, r],
    n = Math.round((r - l) / 0.139);
  if (near) {
    for (const x of posts) spindle(x, z, true);
    for (let i = 1; i < n; i++) {
      const x = l + ((r - l) * i) / n;
      if (posts.every(p => Math.abs(p - x) > 0.06)) spindle(x, z);
    }
    for (const x of [l, r]) for (const q of [0.14, 0.28, 0.42, 0.55]) spindle(x, q);
  } else h.put('paint', hex, wire(Array.from({ length: Math.round((r - l) / 0.28) + 1 }, (_, i, m = Math.round((r - l) / 0.28)) => [[l + ((r - l) * i) / m, y], [l + ((r - l) * i) / m, y + tall]]), { w: 0.045, d: 0, z }));
  const rail = v => M.rod([[l, y + v, 0], [l, y + v, z], [r, y + v, z], [r, y + v, 0]], 1, { flat: [0.022, 0.045] });
  h.put('paint', hex, rail(0.035), rail(tall + 0.03));
}

/** The ground floor: channelled stone, the dark house door on the left and the two wide openings of the shop. */
function ground(h) {
  const { near } = h,
    X = v => v - H,
    door = box(X(0.45), X(2.19), -0.6, 3.84),
    shop = [box(X(2.93), X(5.06), -0.6, 3.84), box(X(5.76), X(7.72), -0.6, 3.84)],
    holes = [door, ...shop];
  const piers = [[0, 0.45], [2.19, 2.93], [5.06, 5.76], [7.72, W]];
  for (const [a, b] of piers) ashlar(h, 'base', X(a), X(b), -0.6, 3.86, [], { c: 0.3186, l: 0, d: 0.016 });
  h.add('base', ...holes.map(o => M.face(box(o[0][0], o[1][0], 3.84, 3.86), { z: 0, blocks: 0 })));
  ashlar(h, 'base', -H, H, 3.86, 4.68, [], { c: 0.41, l: 1.35, d: 0.012 });
  h.add('base', ...holes.map(o => M.sides(o, 0, -0.62, { inside: true, blocks: 0 })));
  for (const [a, b] of piers) h.add('base', stone(X(a) - (a ? 0.02 : 0), X(b) + (b < W ? 0.02 : 0), -0.6, 0.26, -0.05, 0.05, { bevel: 0.015 }));
  if (near) for (const v of [2.74, 7.97]) h.add('base', plate(box(X(v) - 0.13, X(v) + 0.13, 2.56, 2.86), 0, 0.012));
  if (near) for (const v of [2.74, 7.97]) h.put('plain', 0x5d5346, digits(X(v), 2.6));

  h.add('cut', M.face(box(-H, H, 4.68, FLOOR[1]), { z: 0, blocks: 0 }));
  h.add('cut', level([[0, 0], [0.03, 0.01], [0.035, 0.05], [0, 0.06]], [[-H, 0], [H, 0]], 4.64, { ends: false }));
  const front = [0.66, 2.36, 3.31, 4.12 + 0.81, 5.88, 7.5].map(X),
    flat = [0.2, 1.06, 1.98, 2.85, 3.74, 4.5, 5.41, 6.32, 7.08, 7.9].map(X);
  for (const x of flat) h.add('cut', stone(x - 0.1, x + 0.1, 4.68, 5.02, 0, 0.055, { bevel: 0 }), stone(x - 0.13, x + 0.13, 5.02, 5.2, 0, 0.09, { bevel: 0.02 }));
  if (near) for (const x of BAYS) h.add('cut', put3(M.rosette(0.085, { petals: 8 }), x, 4.93, 0.012), M.put(M.turned([[0.1, 0], [0.1, 0.02], [0.085, 0.025], [0.085, 0]], { n: 16 }), { rot: [M.PI / 2, 0, 0], at: [x, 4.93, 0] }));
  h.add('cut', level([[0, 0], [0.06, 0.02], [0.08, 0.06], [0.13, 0.1], [0.14, 0.18], [0, 0.18]], [[-H, 0], [H, 0]], 5.22, { ends: false }));
  balcony(h, FLOOR[1], { brackets: front.map(x => [x, { w: 0.25, tall: 0.56, out: 0.42 }]) });

  const back = -0.62;
  h.put('matte', 0x17130f, M.face(door, { z: back, blocks: 0 }));
  if (!near) return;
  const dx = X(1.32),
    grille = [];
  for (let i = 0; i <= 14; i++) grille.push([[X(0.55) + i * 0.11, 0.15], [X(0.55) + i * 0.11, 2.85]]);
  for (const y of [0.14, 0.9, 2.05, 2.86, 3.72]) grille.push([[X(0.5), y], [X(2.14), y]]);
  h.put('metal', 0x2a2725, put3(wire(grille, { w: 0.022, d: 0.02 }), 0, 0, back + 0.09));
  for (const s of [-1, 1]) h.put('metal', 0x2a2725, put3(M.volute(0.27, 0.03, { turns: 1.7, n: 26, side: s }), dx + s * 0.4, 3.3, back + 0.09), put3(M.volute(0.13, 0.03, { turns: 1.5, n: 18, side: -s }), dx + s * 0.16, 3.52, back + 0.09));
  h.put('timber', 0x251b14, stone(dx - 0.03, dx + 0.03, 0, 2.86, back, back + 0.06, { bevel: 0 }), stone(X(0.45), X(2.19), 2.84, 2.96, back, back + 0.08, { bevel: 0 }));
}

/** The number 22 as cut into the stone. */
function digits(x, y) {
  const two = dx => [[0, 0.17], [0.012, 0.2], [0.045, 0.215], [0.08, 0.2], [0.088, 0.165], [0.07, 0.12], [0, 0], [0.09, 0]].map(([a, b]) => [x + dx + a, y + b]);
  return wire([two(-0.105), two(0.015)], { w: 0.016, d: 0.002, z: 0.014 });
}

/** The first floor: three round arches on pilasters with heavy capitals, keystones that carry the frieze, sunk joints between them. */
function noble(h) {
  const { near } = h,
    y0 = FLOOR[1],
    spring = 8.15,
    r = 0.63,
    line = x => [[x - r, y0 - 0.02], ...bow({ x, y: spring, r, n: 26 }), [x + r, y0 - 0.02]],
    holes = BAYS.map(x => closed(line(x)));
  ashlar(h, 'wall', -H, H, y0, 9.22, holes, { c: 0.2907, l: 0.79, d: 0.016 });
  h.add('cut', ...holes.map(o => M.sides(o, 0, -0.42, { inside: true, blocks: 0 })));
  for (const x of BAYS) {
    if (near) h.add('cut', M.moulding(ARCHIVOLT, bow({ x, y: spring, r, n: 26 }), { on: 'wall', z: 0, blocks: 0, ends: false }));
    else h.add('cut', plate([...bow({ x, y: spring, r: r + 0.32, n: 10 }), ...bow({ x, y: spring, r, n: 10 }).reverse()].reverse(), 0, 0.08));
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [x - r - 0.33, x - r + 0.0] : [x + r, x + r + 0.33];
      h.add('cut', stone(a, b, y0, 7.72, -0.02, 0.085, { bevel: 0.012 }), stone(a - 0.03, b + 0.03, y0, 5.62, -0.02, 0.12, { bevel: 0.012 }));
      if (near) h.add('cut', stone(a + 0.05, b - 0.05, 5.78, 7.56, 0.07, 0.1, { bevel: 0.012 }), M.put(M.rosette(0.05, { petals: 5 }), { at: [(a + b) / 2, 7.78, 0.09] }));
      h.add('cut', stone(a, b, 7.7, 7.86, -0.02, 0.09, { bevel: 0 }), level(IMPOST, [[a, -0.4], [a, 0.06], [b, 0.06], [b, -0.4]], 7.83));
      h.add('cut', stone(a, b, 7.83, 8.16, -0.4, 0.07, { bevel: 0 }));
    }
    h.add('cut', plate([[x - 0.12, 8.86], [x + 0.12, 8.86], [x + 0.185, 9.3], [x - 0.185, 9.3]], 0, 0.2, { bevel: near ? 0.012 : 0 }), stone(x - 0.22, x + 0.22, 9.27, 9.34, 0, 0.24, { bevel: 0.01 }), stone(x - 0.19, x + 0.19, 9.33, 9.76, 0, 0.16, { bevel: 0.01 }));
    if (near) h.add('cut', plate([[x - 0.075, 8.95], [x + 0.075, 8.95], [x + 0.125, 9.22], [x - 0.125, 9.22]], 0.2, 0.014));
    const glassZ = -0.34;
    casement(h, closed(line(x)), { z: glassZ, frame: { slot: 'paint', hex: FRAME, w: 0.05, d: 0.05 }, rails: [8.08], room: 2.4, glass: 0x9fb2ba });
    if (near) h.put('paint', FRAME, stone(x - r, x + r, 8.02, 8.13, glassZ - 0.04, glassZ + 0.02, { bevel: 0 }));
  }
  const edges = [-H, ...BAYS.flatMap(x => [x - r - 0.36, x + r + 0.36]), H];
  for (let i = 0; i < edges.length; i += 2) {
    const [a, b] = [edges[i], edges[i + 1]],
      inset = Math.min(0.24, (b - a) / 3);
    h.add('cut', level(IMPOST.map(([o, u]) => [o * 0.55, u * 0.8]), [a, a + inset, b - inset, b].map(x => [x, 0]), 7.88, { ends: false }));
  }

  h.add('cut', M.face(box(-H, H, 9.22, FLOOR[2]), { z: 0.01, blocks: 0 }));
  h.add('cut', level([[0, 0], [0.04, 0.01], [0.05, 0.05], [0, 0.06]], [[-H, 0.01], [H, 0.01]], 9.27, { ends: false }), level([[0, 0], [0.05, 0.02], [0.07, 0.07], [0.12, 0.1], [0.13, 0.16], [0, 0.16]], [[-H, 0.01], [H, 0.01]], 9.62, { ends: false }));
  const carriers = [0.62, 2.33, 3.21, 5.03, 5.87, 7.6].map(v => v - H);
  balcony(h, FLOOR[2], { x0: -H + 0.3, x1: H - 0.38, out: 0.62, hex: IRON_PALE, brackets: carriers.map(x => [x, { w: 0.24, tall: 0.46, out: 0.4, drop: 1 }]) });
  if (near) for (const [a, b] of [[0.05, 0.45], [0.82, 1.28], [1.76, 2.17], [2.49, 3.05], [3.4, 3.88], [4.36, 4.86], [5.2, 5.7], [6.05, 6.48], [6.95, 7.42], [7.78, 8.2]]) chain(h, a - H, b - H, 9.47);
}

/** The band of linked squares and beads in the frieze. */
function chain(h, a, b, y) {
  const n = Math.max(1, Math.round((b - a) / 0.32)),
    step = (b - a) / n,
    lines = [];
  for (let i = 0; i < n; i++) {
    const x = a + (i + 0.5) * step;
    lines.push([[x - 0.075, y - 0.075], [x + 0.075, y - 0.075], [x + 0.075, y + 0.075], [x - 0.075, y + 0.075], [x - 0.075, y - 0.075]]);
    if (i) lines.push([[x - step + 0.075, y + 0.03], [x - 0.075, y + 0.03]], [[x - step + 0.075, y - 0.03], [x - 0.075, y - 0.03]]);
    h.add('cut', M.put(M.turned([[0.045, 0], [0.03, 0.03], [0, 0.036]], { n: 8 }), { rot: [M.PI / 2, 0, 0], at: [x, y, 0.012] }));
  }
  h.add('cut', wire(lines, { w: 0.022, d: 0.012, z: 0.024 }));
}

/** Second to fourth floor: tall square windows in flat surrounds behind long balconies, sunk joints at the piers. */
function upper(h) {
  const { near } = h,
    rows = [
      { y: FLOOR[2], top: 12.42, crown: 12.82 },
      { y: FLOOR[3], top: 16.2, crown: 16.58 },
      { y: FLOOR[4], top: 19.75, crown: 20.05 },
    ],
    half = 0.6,
    holes = rows.flatMap(q => BAYS.map(x => box(x - half, x + half, q.y - 0.02, q.top)));
  ashlar(h, 'wall', -H, H, FLOOR[2], 20.75, holes, { c: 0.2998, l: 0.86, d: 0.016 });
  h.add('cut', ...holes.map(o => M.sides(o, 0, -0.3, { inside: true, blocks: 0 })));
  rows.forEach((q, i) => {
    for (const x of BAYS) {
      const outer = [[x - half - 0.24, q.y], [x + half + 0.24, q.y], [x + half + 0.24, q.crown - 0.12], [x - half - 0.24, q.crown - 0.12]];
      h.add('cut', plate(outer, 0, 0.05, { holes: [box(x - half, x + half, q.y + 0.001, q.top)] }));
      if (near) h.add('cut', M.moulding([[0, 0], [0, 0.03], [0.03, 0.04], [0.05, 0.02], [0.09, 0.03], [0.1, 0]], [[x - half, q.y], [x - half, q.top], [x + half, q.top], [x + half, q.y]], { on: 'wall', z: 0.05, blocks: 0, ends: false }));
      h.add('cut', level([[0, 0], [0.04, 0.01], [0.06, 0.06], [0.13, 0.1], [0.15, 0.16], [0, 0.17]], [[x - half - 0.26, 0.05], [x + half + 0.26, 0.05]], q.crown - 0.14));
      casement(h, box(x - half, x + half, q.y - 0.02, q.top), { z: -0.2, frame: { slot: 'paint', hex: 0xd8d5cc, w: 0.06, d: 0.05 }, posts: [x], rails: [q.y + 0.55], curtain: (M.PI * (i * 3 + x + 9)) % 1 > 0.4 ? [{ hex: 0xe6e2d8, from: 0.02, to: 0.32 }, { hex: 0xe6e2d8, from: 0.7, to: 0.98 }] : [] });
    }
  });
  const carriers = [0.62, 2.33, 3.21, 5.03, 5.87, 7.6].map(v => v - H);
  for (const [i, out] of [[3, 0.62], [4, 0.6]]) {
    h.add('cut', M.face(box(-H, H, FLOOR[i] - 0.62, FLOOR[i]), { z: 0.012, blocks: 0 }), level([[0, 0], [0.05, 0.02], [0.07, 0.07], [0.12, 0.1], [0.13, 0.16], [0, 0.16]], [[-H, 0.012], [H, 0.012]], FLOOR[i] - 0.36, { ends: false }));
    balcony(h, FLOOR[i], { x0: -H + 0.3, x1: H - 0.38, out, hex: IRON_PALE, brackets: carriers.map(x => [x, { w: 0.22, tall: 0.42, out: 0.4 }]) });
  }
}

/** The main cornice on paired consoles, a parapet behind it. */
function cornice(h) {
  h.add('cut', M.face(box(-H, H, 20.75, TOP), { z: 0, blocks: 0 }), level([[0, 0], [0.04, 0.02], [0.06, 0.08], [0, 0.1]], [[-H, 0], [H, 0]], 20.78, { ends: false }), level([[0, 0], [0.05, 0.03], [0.08, 0.1], [0, 0.12]], [[-H, 0], [H, 0]], 21.05, { ends: false }));
  const out = 0.72;
  h.add('cut', level([[0, 0], [out - 0.16, 0.01], [out - 0.16, 0.09], [out - 0.1, 0.12], [out - 0.05, 0.2], [out, 0.25], [out, 0.31], [0, 0.34]], [[-H, 0], [H, 0]], TOP - 0.32, { tint: 0xd8cebf }));
  for (const v of [0.2, 0.62, 2.03, 2.33, 3.21, 3.52, 4.75, 5.03, 5.87, 6.17, 7.6, 8.0]) bracket(h, v - H, TOP - 0.32, { w: 0.18, tall: 0.46, out: 0.5 });
  const posts = [0, 2.42, 5.42, W].map(v => v - H),
    z = -0.16;
  h.add('cut', stone(-H, H, TOP, TOP + 0.2, -0.36, -0.08, { bevel: 0 }), stone(-H, H, TOP + 0.88, TOP + 1.0, -0.4, -0.04, { bevel: 0.02 }));
  posts.forEach((x, i) => h.add('cut', stone(x - (i ? 0.36 : 0), x + (i < 3 ? 0.36 : 0), TOP + 0.2, TOP + 0.88, -0.36, -0.07, { bevel: 0 })));
  for (let i = 0; i < 3; i++) {
    const a = posts[i] + 0.36,
      b = posts[i + 1] - 0.36,
      n = Math.round((b - a) / 0.85),
      w = (b - a) / n;
    if (h.far) h.add('cut', stone(a, b, TOP + 0.2, TOP + 0.88, -0.26, -0.16, { bevel: 0 }));
    else for (let j = 0; j < n; j++) h.add('cut', wire([[[a + j * w, TOP + 0.2], [a + (j + 1) * w, TOP + 0.88]], [[a + j * w, TOP + 0.88], [a + (j + 1) * w, TOP + 0.2]], [[a + j * w, TOP + 0.2], [a + j * w, TOP + 0.88]]], { w: 0.09, d: 0.1, z }));
  }
  attic(h);
}

/** The storey added on the roof, set back behind the parapet: grooved pale panels and three tall windows. */
function attic(h) {
  const z = -2.45,
    top = 28.9,
    half = 0.58,
    holes = BAYS.map(x => box(x - half, x + half, 24.4, 27.55));
  h.add('wall', M.face(box(-H, H, TOP, top), { z, holes, blocks: 0 }));
  for (const o of holes) {
    const [x0, x1] = [o[0][0], o[1][0]];
    h.add('wall', M.sides(o, z, z - 0.25, { inside: true, blocks: 0 }), M.face(box(x0, x1, 26.35, 27.55), { z: z - 0.12, blocks: 0, tint: 0xd9cfbf }));
    casement(h, box(x0, x1, 24.4, 26.35), { z: z - 0.16, frame: { slot: 'paint', hex: 0x4b4d50, w: 0.05, d: 0.04 }, posts: [(x0 + x1) / 2], curtain: [{ hex: 0xe6e2d8, from: 0.02, to: 0.3 }] });
  }
  if (h.far) return;
  const lines = [];
  for (let y = 23.2; y < 27.8; y += 0.3) {
    let from = -H;
    for (const o of holes) {
      if (y < 24.4) break;
      if (y > 27.55) break;
      lines.push([[from, y], [o[0][0], y]]);
      from = o[1][0];
    }
    lines.push([[from, y], [H, y]]);
  }
  h.put('plain', 0x8d8474, wire(lines, { w: 0.018, d: 0.004, z: z + 0.006 }));
  h.put('metal', IRON_PALE, wire(holes.flatMap(o => [[[o[0][0], 25.25], [o[1][0], 25.25]], ...Array.from({ length: 10 }, (_, i) => [[o[0][0] + (i + 0.5) * 0.116, 24.4], [o[0][0] + (i + 0.5) * 0.116, 25.25]])]), { w: 0.016, d: 0.012, z: z - 0.02 }));
}

/** Party walls, back, and the roofs behind the added storey. */
function body(h) {
  const at = ([x, z], y) => [x, y, z];
  for (const [a, b] of [[PLOT[1], PLOT[2]], [PLOT[2], PLOT[3]], [PLOT[3], PLOT[0]]]) h.add('back', M.surface([[at(a, -0.6), at(b, -0.6)], [at(a, TOP), at(b, TOP)]]));
  roofscape(h, ROOFS[22]);
}
