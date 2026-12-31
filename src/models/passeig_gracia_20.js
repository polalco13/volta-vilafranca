import * as M from '../monument.js';
import { house } from '../passeig/house.js';
import { FRONTS } from '../passeig/houses.js';
import { bay, gallery, parapet, pier } from '../passeig/p20_bays.js';
import { capital20, console20, frieze20, ironDoor } from '../passeig/p20_carving.js';
import { cup, leafConsole, numberPlate, portal } from '../passeig/p20_door.js';
import { box, casement, plate, shutter, stone, wire } from '../passeig/parts.js';
import { roofs as roofscape } from '../passeig/roof_things.js';
import { ROOFS } from '../passeig/roofs.js';

const SITE = FRONTS[20],
  W = SITE.width,
  H = W / 2,
  X = v => v - H,
  /** Middles of the five bays, from the left end of the front. */
  AXES = [1.76, 4.65, 8.23, 11.8, 14.84],
  FLOOR = [0, 4.8, 9.3, 13.16, 16.65, 20.13],
  ROOF = 26.2;

const PLOT = [[-8.33, 0], [8.33, 0], [8.23, -12.07], [6.53, -12.17], [6.49, -18.82], [8.21, -18.84], [8.16, -31.14], [-8.3, -31.06], [-8.34, -21.01], [-6.77, -21.02], [-6.72, -8.34], [-8.35, -8.36]];

export const meta = {
  id: 'passeig_gracia_20',
  name: 'Passeig de Gràcia 20',
  about: 'A house of five bays with a stone bay window at each end of the first floor, a stone parapet with carved sundials between them and an iron door under the owner’s initials.',
  kind: 'landmark',
  album: false,
  footing: false,
  fronts: 17,
  reach: 60,
  at: SITE.at,
  covers: [PLOT.map(([x, z]) => SITE.plan(x, z))],
  solid: [PLOT.map(([x, z]) => SITE.plan(x, z))],
};

const STONES = {
    wall: ['limestone', { color: 0xbbae97, color2: 0x9d8f76, course: 0.305, length: 0.95, joint: 0.014, depth: 0.8, relief: 0.6, vary: 0.16, dirt: 0.85, far: { color: 0xa9a08f } }],
    upper: ['limestone', { color: 0xc9bea8, color2: 0xaea28a, course: 0.305, length: 0.95, joint: 0.011, depth: 0.7, relief: 0.5, vary: 0.14, dirt: 0.7, far: { color: 0xbeb6a6 } }],
    cut: ['limestone', { color: 0xbfb4a0, color2: 0xa0937b, relief: 0.5, vary: 0.08, dirt: 0.8, far: { color: 0xaea595 } }],
    base: ['marble', { color: 0xb0a89c, color2: 0x8d8377, relief: 0.4, vary: 0.1, dirt: 0.6, far: { color: 0xa59883 } }],
    back: ['render', { color: 0xbcab90, color2: 0xa3927a, dirt: 0.55, far: { color: 0xaf9e84 } }],
  },
  IRON = 0x7c7871,
  RUST = 0x5a5148,
  FRAME = 0x938f86,
  LOUVRE = [0x4f4842, 0x4f4842, 0x7b776f, 0x756c60, 0x8c8980, 0x959289],
  SHADE = 0xb3a797,
  shaded = hex => [16, 8, 0].reduce((sum, b) => sum | (Math.round(((hex >> b) & 255) * 0.68) << b), 0);

const EDGE = [[0, 0], [0.03, 0], [0.04, 0.04], [0.07, 0.06], [0.1, 0.13], [0.12, 0.15], [0.12, 0.22], [0, 0.22]],
  STRING = [[0, 0], [0.02, 0], [0.035, 0.03], [0.05, 0.035], [0.05, 0.075], [0, 0.085]],
  CORNICE = [[0, 0], [0.03, 0.01], [0.04, 0.06], [0.08, 0.09], [0.1, 0.15], [0.13, 0.17], [0.13, 0.23], [0, 0.25]];

/** Plans of the two ribbed piers and of the strips at the ends of the front: how far each part stands before the wall. */
const PIERS = [
    [[5.85, 0], [5.85, 0.05], [6.1, 0.05], [6.1, 0.09], [6.2, 0.09], [6.2, 0.13], [6.75, 0.13], [6.75, 0.07], [6.87, 0.07], [6.87, 0]],
    [[9.65, 0], [9.65, 0.07], [9.77, 0.07], [9.77, 0.13], [10.3, 0.13], [10.3, 0.09], [10.4, 0.09], [10.4, 0.05], [10.62, 0.05], [10.62, 0]],
  ].map(p => p.map(([a, b]) => [X(a), b])),
  LEFT = [[0, 0], [0, 0.05], [0.6, 0.05], [0.6, 0]].map(([a, b]) => [X(a), b]),
  RIGHT = [[16.02, 0], [16.02, 0.04], [16.34, 0.04], [16.34, 0.08], [W, 0.08], [W, 0]].map(([a, b]) => [X(a), b]),
  LINE = [...LEFT.slice(1), ...PIERS[0], ...PIERS[1], ...RIGHT.slice(0, -1)];

const level = (profile, path, y, o = {}) => M.moulding(profile, path, { y, blocks: 0, ...o });
const along = (profile, y) => level(profile, LINE, y, { ends: false });

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, STONES);
  ground(h, k);
  h.rise(0.52);
  walls(h);
  noble(h);
  second(h);
  upper(h);
  coolers(h);
  attic(h);
  body(h);
  return h.done();
}

/** A strip built of cushioned blocks with open joints between them. */
function courses(h, name, path, y0, y1, seed) {
  if (h.far) return h.add(name, M.prism(path, y0, y1, { blocks: 0 }));
  const n = Math.round((y1 - y0) / 0.305),
    c = (y1 - y0) / n,
    t = c - 0.03,
    cushion = [[-0.04, 0], [-0.014, 0.003], [0, 0.022], [0, t - 0.022], [-0.014, t - 0.003], [-0.04, t]];
  for (let i = 0; i < n; i++) h.add(name, M.piece(level(cushion, path, y0 + i * c, { ends: false }), seed * 40 + i, 0));
  h.add(name, level([[-0.036, 0], [-0.036, y1 - y0]], path, y0, { ends: false, tint: 0x6f6659 }));
}

const WIDE = [0, 0.67, 0.575, 0.575, 0.56, 0.56],
  HEAD = [0, 8.18, 12.08, 15.64, 19.22, 22.42],
  WINDOWS = [1, 2, 3, 4, 5].map(f => AXES.map((a, i) => ((f === 1 && (i === 0 || i === 4)) || (f === 2 && i === 4) ? null : box(X(a) - WIDE[f], X(a) + WIDE[f], FLOOR[f] - 0.02, HEAD[f]))));

/** The wall of all storeys with its openings, the ribbed piers, the strips at the ends and the mouldings that run across. */
function walls(h) {
  const holes = WINDOWS.flat().filter(Boolean),
    parts = [
      ['wall', 4.4, 13.0],
      ['upper', 13.0, 23.0],
    ];
  for (const [name, y0, y1] of parts) {
    const mine = holes.filter(o => o[0][1] > y0 && o[0][1] < y1);
    h.add(name, M.fine(M.face(box(-H, H, y0, y1), { z: 0, holes: mine, blocks: 1 }), 1.6), ...mine.map(o => M.sides(o, 0, -0.32, { inside: true, blocks: 0 })));
  }
  for (const [name, y0, y1] of [['wall', 4.8, 8.42], ['wall', 8.52, 9.02], ['wall', 9.3, 12.24], ['wall', 12.34, 12.9], ['upper', 13.16, 15.78], ['upper', 15.88, 16.4], ['upper', 16.65, 19.6], ['upper', 20.13, 22.68]])
    [...PIERS, LEFT, RIGHT].forEach((p, i) => {
      if (y1 - y0 > 1) courses(h, name, p, y0, y1, i + y0);
      else h.add(name, M.prism(p, y0, y1, { blocks: 0 }));
    });
  for (const y of [8.43, 12.25, 15.79]) h.add('cut', along(STRING, y));
  for (const y of [9.04, 12.9, 16.4]) h.add('cut', along(CORNICE, y));
  h.add('cut', along(STRING, 19.6), along(CORNICE.map(([a, b]) => [a * 1.5, b * 1.15]), 19.84), along(STRING, 22.69), along(CORNICE.map(([a, b]) => [a * 1.3, b * 1.3]), 22.92));
  for (const [y0, y1] of [[8.5, 9.05], [12.33, 12.92], [15.87, 16.42]]) for (const p of [...PIERS, LEFT, RIGHT]) h.add('cut', M.prism(p, y0, y1, { blocks: 0 }));
}

/** The panes of one opening and its four folding leaves. left, right: whether that pair is folded back on the wall or drawn across. */
function window20(h, o, f, i, { left = true, right = true, blind = false } = {}) {
  const [x0, x1] = [o[0][0], o[1][0]],
    [y0, y1] = [o[0][1], o[2][1]],
    m = (x0 + x1) / 2,
    seed = (M.PI * (i * 5 + f * 3 + 2)) % 1,
    hex = LOUVRE[f],
    w = (x1 - x0) / 4 - 0.004,
    z = -0.22;
  casement(h, o, { z, frame: { slot: 'paint', hex: FRAME, w: 0.075, d: 0.05 }, posts: [m], rails: f === 2 && i === 1 ? [y1 - 0.95, y1 - 0.42] : [y0 + 0.62], glass: 0xa7b6bb, curtain: seed > 0.35 && !blind ? [{ hex: 0xdcd8cc, from: 0.04, to: 0.36 }, { hex: 0xdcd8cc, from: 0.66, to: 0.96 }] : [] });
  const leaf = (x, zz, turn, tall = y1 - y0 - 0.05) => {
    if (h.far) return h.put('matte', hex, M.put(M.face(box(0, w, 0, tall), { blocks: 0 }), { rot: [0, turn, 0], at: [x, y0 + 0.03, zz + 0.03] }));
    const { frame, slats } = shutter(w, () => tall, { rails: f === 1 ? [0.36, 0.67] : [0.08, 0.5], d: 0.032, stile: 0.034, pitch: 0.062 });
    h.put('matte', hex, M.put(frame, { rot: [0, turn, 0], at: [x, y0 + 0.03, zz] }));
    h.put('matte', shaded(hex), M.put(slats, { rot: [0, turn, 0], at: [x, y0 + 0.03, zz] }));
  };
  const across = (from, s) => {
    const a = (s * (0.12 + seed * 0.3)) * (blind ? 0.25 : 1);
    leaf(s > 0 ? from : from - w * Math.cos(a), -0.1 + (s > 0 ? 0 : -w * Math.sin(a) * -1), s > 0 ? -a : -a);
    leaf(s > 0 ? from + w * Math.cos(a) : from - 2 * w * Math.cos(a), -0.1 + w * Math.sin(Math.abs(a)), s > 0 ? a * 0.6 : a * 0.6);
  };
  if (left) for (const d of [0.05, 0.09]) leaf(x0 - w - 0.02, d, 0);
  else across(x0, 1);
  if (right) for (const d of [0.05, 0.09]) leaf(x1 + 0.02, d, 0);
  else across(x1, -1);
}

/** The surround of a window that carries a balcony: two flat pilasters with leafy capitals, a moulded frame, a carved band and two consoles. */
function surround(h, x, f, { half, gap, kind, panel = false, w = 0.25 }) {
  const y0 = FLOOR[f],
    top = HEAD[f],
    string = [0, 8.43, 12.25, 15.79][f],
    slab = FLOOR[f + 1] - 0.23,
    name = f < 3 ? 'wall' : 'upper',
    tall = f === 1 ? 0.36 : 0.24;
  for (const s of [-1, 1]) {
    const c = x + s * gap;
    h.add(name, stone(c - w / 2, c + w / 2, f === 1 ? y0 + 0.96 : y0, string - tall - 0.04, 0, 0.055, { bevel: 0 }));
    capital20(h, c, string - tall, w, tall, 0.055);
    if (f === 1) h.add('cut', stone(c - w / 2 - 0.03, c + w / 2 + 0.03, y0, y0 + 0.95, 0, 0.09, { bevel: 0.01 }));
    if (panel && h.near) h.add('cut', wire([[[c - 0.07, y0 + 1.15], [c + 0.07, y0 + 1.15], [c + 0.07, string - tall - 0.12], [c - 0.07, string - tall - 0.12], [c - 0.07, y0 + 1.15]]], { w: 0.022, d: 0.012, z: 0.067 }));
    console20(h, c, slab, { w: w + 0.02, tall: slab - string - 0.1, out: f === 1 ? 0.42 : 0.36 });
  }
  const inner = [[x - half, y0], [x - half, top], [x + half, top], [x + half, y0]];
  h.add('cut', M.moulding([[0, 0], [0, 0.03], [0.03, 0.045], [0.05, 0.03], [0.09, 0.05], [0.11, 0.05], [0.12, 0]], inner, { on: 'wall', z: 0, blocks: 0, ends: false }));
  h.add('cut', level(STRING.map(([a, b]) => [a * 1.3, b]), [[x - gap - w / 2, 0.06], [x + gap + w / 2, 0.06]], string, { ends: false }));
  frieze20(h, x - gap + w / 2 + 0.13, x + gap - w / 2 - 0.13, string + 0.16, slab - 0.17, 0.01, kind);
}

/** Dark runs that the rain has left on the edge of a slab, from x0 to x1 on the plane z between two heights. */
function runs(h, x0, x1, y0, y1, z) {
  if (h.far) return;
  const chance = n => Math.abs(Math.sin(n * 12.9898 + x0 * 78.233 + y1) * 43758.5453) % 1;
  for (let x = x0 + 0.04, i = 0; x < x1 - 0.36; i++) {
    const w = 0.04 + 0.3 * chance(i) ** 2,
      low = y0 + (y1 - y0) * 0.35 * chance(i + 40);
    h.add('cut', M.face([[x + 0.012, low], [x + w - 0.01, low], [x + w, y1], [x, y1]], { z, blocks: 0, tint: [0xb3a894, 0xa09582, 0xc0b5a3][i % 3] }));
    x += w + 0.02 + 0.2 * chance(i + 80) ** 2;
  }
}

/** A balcony with cast balusters: square blocks above and below, a thin shaft that widens to a vase. x0, x1: ends of its slab. */
function balcony(h, x0, x1, y, out, n) {
  const l = x0 + 0.13,
    r = x1 - 0.13,
    z = out - 0.13,
    tall = 0.95,
    d = out - 0.12;
  h.add('cut', level(EDGE, [[x0 + 0.12, 0], [x0 + 0.12, d], [x1 - 0.12, d], [x1 - 0.12, 0]], y - 0.22, { tint: 0xd0c6b7 }), M.prism([[x0 + 0.12, 0], [x0 + 0.12, d], [x1 - 0.12, d], [x1 - 0.12, 0]], y - 0.22, y, { blocks: 0, bottom: true, tint: SHADE }));
  runs(h, x0, x1, y - 0.075, y - 0.002, out + 0.002);
  if (h.far) {
    const m = Math.round(n / 2);
    h.put('matte', IRON, wire(Array.from({ length: m + 1 }, (_, i) => [[l + ((r - l) * i) / m, y], [l + ((r - l) * i) / m, y + tall]]), { w: 0.05, d: 0, z }), wire([[[l, y + tall], [r, y + tall]]], { w: 0.05, d: 0, z: z + 0.002 }));
    return;
  }
  const thin = [[0.03, 0], [0.03, 0.1], [0.013, 0.13], [0.03, 0.2], [0.031, 0.26], [0.014, 0.42], [0.012, tall - 0.12]],
    stout = [[0.042, 0], [0.042, 0.1], [0.026, 0.13], [0.042, 0.2], [0.028, 0.32], [0.028, tall - 0.18], [0.042, tall - 0.12], [0.03, tall - 0.08], [0.042, tall]];
  const one = (x, zz) => h.put('matte', IRON, M.put(M.turned(thin, { n: 5 }), { at: [x, y + 0.02, zz] }), stone(x - 0.026, x + 0.026, y + tall - 0.12, y + tall, zz - 0.026, zz + 0.026, { bevel: 0 }));
  for (const x of [l, r]) h.put('matte', IRON, M.put(M.turned(stout, { n: 8 }), { at: [x, y + 0.02, z] }));
  for (let i = 1; i <= n; i++) one(l + ((r - l) * i) / (n + 1), z);
  const deep = Math.max(1, Math.round(z / 0.16) - 1);
  for (const x of [l, r]) for (let i = 1; i <= deep; i++) one(x, (z * i) / (deep + 1));
  for (const [v, hex] of [[0.02, RUST], [tall, IRON]]) h.put('matte', hex, M.rod([[l, y + v, 0], [l, y + v, z], [r, y + v, z], [r, y + v, 0]], 1, { flat: [0.026, 0.05] }));
}

/** First floor: the bay windows, three tall windows and the stone parapet between the bays, which steps forward over the door. */
function noble(h) {
  const y = FLOOR[1],
    side = 0.62,
    mid = 0.78,
    a = X(6.02),
    b = X(10.45),
    turn = x => [[x - 1.12, side], [x - 0.72, 1.07], [x + 0.72, 1.07], [x + 1.12, side]],
    path = [[X(0.06), 0], [X(0.06), side], ...turn(X(AXES[0])), [a, side], [a, mid], [b, mid], [b, side], ...turn(X(AXES[4])), [X(16.6), side], [X(16.6), 0]];
  h.add('cut', M.prism(path, y - 0.36, y, { blocks: 0, bottom: true, tint: SHADE }), level([[0, 0], [0.03, 0.01], [0.05, 0.06], [0.09, 0.1], [0.11, 0.18], [0.14, 0.2], [0.14, 0.28], [0.03, 0.3], [0, 0.36]], path, y - 0.36, { tint: 0xd8cebd }));
  runs(h, a - 0.12, b + 0.12, y - 0.158, y - 0.082, mid + 0.142);
  runs(h, X(2.95), a - 0.16, y - 0.158, y - 0.082, side + 0.142);
  runs(h, b + 0.16, X(13.6), y - 0.158, y - 0.082, side + 0.142);
  bay(h, X(AXES[0]), y, FLOOR[2] - 0.02);
  bay(h, X(AXES[4]), y, FLOOR[2] - 0.02);

  pier(h, X(0.08), X(0.52), y, side, {});
  pier(h, X(16.12), X(16.58), y, side, {});
  pier(h, X(2.92), X(3.38), y, side, {});
  parapet(h, X(3.38), X(5.62), y, side, { n: 13 });
  pier(h, X(5.62), X(6.04), y, side, { carved: false });
  pier(h, X(6.06), X(6.58), y, mid, {});
  parapet(h, X(6.58), X(9.88), y, mid, { n: 19 });
  pier(h, X(9.88), X(10.4), y, mid, {});
  pier(h, X(10.42), X(10.8), y, side, { carved: false });
  parapet(h, X(10.8), X(13.1), y, side, { n: 13 });
  pier(h, X(13.1), X(13.6), y, side, {});

  for (const i of [1, 2, 3]) {
    window20(h, WINDOWS[0][i], 1, i, { left: false, right: false, blind: i !== 1 });
    surround(h, X(AXES[i]), 1, { half: WIDE[1], gap: i === 2 ? 0.98 : 0.89, kind: 'palmette', panel: i === 2 });
  }
  for (const v of [6.47, 10.04]) console20(h, X(v), FLOOR[2] - 0.23, { w: 0.44, tall: 0.42, out: 0.44, ribs: 5, z: 0.1 });
  if (h.far) return;
  h.put('plain', 0xd98a1f, stone(X(3.43), X(3.63), 7.12, 7.42, 0, 0.07, { bevel: 0.02 }));
  h.put('plain', 0x7a3b14, plate(box(X(3.47), X(3.59), 7.27, 7.35), 0.07, 0.002));
  for (const v of [3.02, 13.5]) {
    h.put('metal', 0xd8d8d4, M.put(stone(-0.14, 0.14, -0.03, 0.03, -0.08, 0.08, { bevel: 0.01 }), { rot: [-0.35, 0, 0], at: [X(v), 4.27, 0.66] }));
    h.put('matte', 0x33322f, M.rod([[X(v), 4.24, 0.6], [X(v) + 0.12, 4.16, 0.3], [X(v) + 0.2, 4.16, 0]], 0.014, { n: 5 }), stone(X(v) + 0.15, X(v) + 0.25, 4.1, 4.22, 0, 0.05, { bevel: 0 }));
  }
}

/** Second floor: iron balconies beside the stone one in the middle, a parapet on each bay and the timber gallery on the right. */
function second(h) {
  const y = FLOOR[2],
    out = 0.62,
    a = X(6.08),
    b = X(10.4);
  const how = [{ right: false }, {}, { right: false }, {}];
  for (let i = 0; i < 4; i++) {
    window20(h, WINDOWS[1][i], 2, i, how[i]);
    surround(h, X(AXES[i]), 2, { half: WIDE[2], gap: i === 2 ? 0.96 : 0.82, kind: 'discs', panel: i === 2 });
  }
  gallery(h, X(AXES[4]), y - 0.02, 12.9);
  balcony(h, X(3.42), X(5.8), y, 0.55, 14);
  balcony(h, X(10.66), X(13.04), y, 0.55, 14);
  h.add('cut', level(EDGE, [[a, 0], [a, out], [b, out], [b, 0]], y - 0.22, { tint: 0xd0c6b7 }), M.prism([[a, 0], [a, out], [b, out], [b, 0]], y - 0.22, y, { blocks: 0, bottom: true, tint: SHADE }));
  runs(h, a - 0.1, b + 0.1, y - 0.072, y - 0.002, out + 0.122);
  pier(h, a + 0.02, a + 0.58, y, out, { tall: 0.95 });
  parapet(h, a + 0.58, b - 0.58, y, out, { n: 18, tall: 0.95 });
  pier(h, b - 0.58, b - 0.02, y, out, { tall: 0.95 });
}

/** Third to fifth floor: five windows each with a balcony of its own. */
function upper(h) {
  const states = {
    3: [{ right: false }, { right: false }, { left: false, right: false }, {}, {}],
    4: [{}, {}, {}, {}, { right: false }],
    5: [{}, { right: false }, {}, { right: false }, {}],
  };
  const spans = {
    3: [[0.58, 2.86], [3.46, 5.78], [6.97, 9.5], [10.68, 13.01], [13.39, 15.86]],
    4: [[0.62, 2.85], [3.48, 5.73], [7.0, 9.47], [10.73, 12.99], [13.63, 15.92]],
    5: [[0.68, 2.84], [3.6, 5.76], [7.02, 9.5], [10.75, 12.95], [13.7, 15.88]],
  };
  for (const f of [3, 4, 5]) {
    AXES.forEach((a, i) => {
      window20(h, WINDOWS[f - 1][i], f, i, states[f][i]);
      const [l, r] = spans[f][i].map(X);
      balcony(h, l, r, FLOOR[f], f === 5 ? 0.42 : 0.5, i === 2 ? 15 : 14);
      if (f === 3) return surround(h, X(a), 3, { half: WIDE[3], gap: i === 2 ? 0.96 : 0.82, kind: 'discs' });
      const x = X(a),
        w = WIDE[f],
        top = f === 4 ? 19.6 : 22.69;
      h.add('upper', plate([[x - w - 0.33, FLOOR[f]], [x + w + 0.33, FLOOR[f]], [x + w + 0.33, top], [x - w - 0.33, top]], 0, 0.03, { holes: [box(x - w, x + w, FLOOR[f] + 0.001, HEAD[f])] }));
      h.add('cut', M.moulding([[0, 0], [0, 0.03], [0.05, 0.03], [0.06, 0]], [[x - w, FLOOR[f]], [x - w, HEAD[f]], [x + w, HEAD[f]], [x + w, FLOOR[f]]], { on: 'wall', z: 0.03, blocks: 0, ends: false }));
      if (f === 4) h.add('cut', level(STRING.map(([p, q]) => [p * 1.5, q * 1.6]), [[x - w - 0.4, 0], [x - w - 0.4, 0.05], [x + w + 0.4, 0.05], [x + w + 0.4, 0]], 19.56));
    });
  }
}

/** The two cooling units that stand on the middle balcony of the third floor. */
function coolers(h) {
  if (h.far) return;
  for (const v of [7.42, 9.02]) {
    const x = X(v),
      y = FLOOR[3];
    h.put('paint', 0xc9c6bc, stone(x - 0.37, x + 0.37, y + 0.22, y + 0.82, 0.04, 0.32, { bevel: 0.015 }));
    h.put('matte', 0x2b2b2a, M.put(M.turned([[0.23, 0], [0.23, 0.006]], { n: 20 }), { rot: [M.PI / 2, 0, 0], at: [x - 0.08, y + 0.52, 0.32] }), plate(Array.from({ length: 20 }, (_, i) => [x - 0.08 + Math.cos((i / 10) * M.PI) * 0.23, y + 0.52 + Math.sin((i / 10) * M.PI) * 0.23]), 0.318, 0.004));
    h.put('paint', 0x8d8b84, wire([0.07, 0.13, 0.19].map(q => Array.from({ length: 17 }, (_, i) => [x - 0.08 + Math.cos((i / 8) * M.PI) * q, y + 0.52 + Math.sin((i / 8) * M.PI) * q])), { w: 0.012, d: 0, z: 0.328 }));
    h.put('matte', 0x4a4844, stone(x - 0.3, x - 0.24, y, y + 0.22, 0.06, 0.3, { bevel: 0 }), stone(x + 0.24, x + 0.3, y, y + 0.22, 0.06, 0.3, { bevel: 0 }));
  }
}

/** The low top storey: three segment-headed windows over each pair of bays, two plain ones in the middle; the eaves and the brick parapet. */
function attic(h) {
  const arched = [1.78, 3.26, 4.73, 11.95, 13.43, 14.9].map(v => M.arch('segment', 1.2, 1.48, { rise: 0.34 }).map(([a, b]) => [a + X(v), b + 23.87])),
    flat = [[7.25, 8.22], [8.42, 9.4]].map(([a, b]) => box(X(a), X(b), 23.87, 25.35)),
    holes = [...arched, ...flat],
    eaves = 25.74;
  h.add('upper', M.fine(M.face(box(-H, H, 23.0, eaves + 0.3), { z: 0, holes, blocks: 0 }), 1.6), ...holes.map(o => M.sides(o, 0, -0.3, { inside: true, blocks: 0 })));
  holes.forEach((o, i) => {
    const xs = o.map(p => p[0]),
      m = (Math.min(...xs) + Math.max(...xs)) / 2;
    casement(h, o, { z: -0.22, frame: { slot: 'paint', hex: i < 6 ? 0xb9bcbc : 0x4d4a46, w: 0.06, d: 0.04 }, posts: [m], glass: 0x9fb2bd });
  });
  for (const p of [...PIERS, LEFT, RIGHT]) h.add('upper', M.prism(p.map(([x, z]) => [x, z * 0.6]), 23.2, eaves, { blocks: 0 }));
  for (const [a, b] of [[1.08, 5.45], [7.15, 9.5], [11.25, 15.6]]) h.add('cut', level([[0, 0], [0.04, 0.01], [0.06, 0.05], [0.09, 0.07], [0.09, 0.12], [0, 0.14]], [[X(a), 0], [X(b), 0]], 23.73));
  const out = 0.42;
  h.add('cut', level([[0, 0], [out - 0.04, 0.01], [out - 0.04, 0.04], [out, 0.06], [out, 0.24], [out - 0.06, 0.28], [0, 0.46]], [[-H, 0], [H, 0]], eaves, { tint: 0xe2dccd }));
  h.add('back', stone(-H, H, ROOF, 26.62, -0.28, -0.02, { bevel: 0, tint: 0xd0c2ac }), stone(-H, H, 26.62, 26.88, -0.26, 0.0, { bevel: 0, tint: 0x7d6050 }));
  h.add('upper', stone(-H, H, 26.88, 26.98, -0.32, 0.06, { bevel: 0.01 }));
  if (h.near) for (let x = -H + 0.1; x < H - 0.05; x += 0.21) h.add('back', stone(x, x + 0.1, 26.66, 26.78, 0, 0.045, { bevel: 0, tint: 0x5c443a }));
  for (const [a, b] of [[0, 0.62], [6.0, 6.88], [9.85, 10.7], [16.04, W]]) h.add('upper', stone(X(a), X(b), ROOF, 27.12, -0.36, 0.08, { bevel: 0.015 }), stone(X(a) - (a ? 0.03 : 0), X(b) + (b < W ? 0.03 : 0), 27.12, 27.22, -0.39, 0.12, { bevel: 0.015 }));
}

/** The ground floor: the house door between two banded piers with consoles, the wide opening of the shop on the left and the white shopfront on the right. */
function ground(h, k) {
  const { near } = h,
    top = 3.62,
    door = box(X(7.17), X(9.36), -0.6, top),
    recess = box(X(6.95), X(9.58), -0.6, top + 0.22),
    left = box(X(0.65), X(5.85), -0.6, 3.42),
    right = box(X(10.36), X(16.34), -0.6, 3.83),
    way = [left, recess, right];
  h.add('wall', M.fine(M.face([[-H, -0.6], ...way.flatMap(o => [o[0], o[3], o[2], o[1]]), [H, -0.6], [H, 4.44], [-H, 4.44]], { z: 0, blocks: 0 }), 1.6), ...way.map(o => M.sides(o, 0, o === recess ? -0.12 : -0.35, { inside: true, blocks: 0 })), M.sides(door, -0.12, -0.52, { inside: true, blocks: 0 }));
  h.add('cut', M.face([recess[0], door[0], door[3], door[2], door[1], recess[1], recess[2], recess[3]], { z: -0.12, blocks: 0, tint: 0xb9ae9d }));
  h.put('matte', 0xe6e1d2, plate([[X(10.34), 3.83], [X(16.4), 3.83], [X(16.4), 4.43], [X(10.34), 4.43]], 0.0, 0.02), plate(box(X(16.34), X(16.62), -0.6, 3.83), 0, 0.02));
  if (near) h.add('cut', wire([[[X(0.5), 0.1], [X(0.5), 3.62], [X(5.98), 3.62], [X(5.98), 0.1]], [[X(0.42), 3.7], [X(6.06), 3.7]]], { w: 0.03, d: 0.02, z: 0.022 }));

  for (const [a, b] of [[6.2, 6.8], [9.74, 10.32]]) {
    const [l, r] = [X(a), X(b)],
      m = (l + r) / 2,
      w = r - l;
    h.add('base', stone(l - 0.04, r + 0.04, -0.6, 0.12, 0, 0.22, { bevel: 0.015 }), stone(l - 0.01, r + 0.01, 0.12, 0.8, 0, 0.18, { bevel: 0.01 }));
    h.add('cut', level([[0, 0], [0.02, 0.01], [0.05, 0.05], [0.06, 0.09], [0, 0.11]], [[l, 0], [l, 0.17], [r, 0.17], [r, 0]], 0.78));
    const bands = [0.88, 1.63, 2.38, 3.02];
    if (near) bands.slice(0, 3).forEach((y, i) => h.add('wall', stone(l + 0.01, r - 0.01, y, bands[i + 1] - 0.03, 0, 0.14, { bevel: 0.008 })));
    h.add('wall', stone(l + 0.03, r - 0.03, 0.88, 3.05, 0, 0.115, { bevel: 0 }));
    h.add('cut', stone(l, r, 3.02, 3.4, 0, 0.145, { bevel: 0.006 }), level(CORNICE.map(([p, q]) => [p, q * 0.5]), [[l, 0], [l, 0.14], [r, 0.14], [r, 0]], 3.4), stone(l + 0.04, r - 0.04, 3.52, 3.85, 0, 0.13, { bevel: 0 }));
    leafConsole(h, m, 4.44, { w: w - 0.1, tall: 0.6, out: 0.42, z: 0.12 });
    if (!near) continue;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const x = l + 0.05 + ((w - 0.1) * (i + 0.5)) / n;
      h.add('cut', stone(x - 0.022, x + 0.022, 3.09, 3.27, 0.14, 0.16, { bevel: 0 }), M.put(M.leaf(0.075, 0.1, { curl: 0.3, blocks: 0 }), { at: [x, 3.28, 0.145] }), M.put(M.leaf(0.05, 0.08, { curl: 0.1, blocks: 0 }), { rot: [0, 0, M.PI], at: [x, 3.09, 0.14] }));
    }
    for (const s of [-1, 1]) cup(h, m + s * w * 0.21, 3.55, w * 0.36, 0.25, 0.13);
  }
  portal(h, X(7.17), X(9.36), top);
  h.add('base', stone(X(6.85), X(7.2), -0.6, 0.8, -0.3, 0.1, { bevel: 0.01 }), stone(X(9.33), X(9.7), -0.6, 0.8, -0.3, 0.1, { bevel: 0.01 }));
  h.add('base', stone(X(7.0), X(9.5), -0.6, 0.07, -0.6, 0.12, { bevel: 0.01, tint: 0xfff6e6 }));
  h.add('back', M.face(door, { z: -0.52, blocks: 0, tint: 0x3a352f }));
  ironDoor(h, X(7.17), X(9.36), 0.07, top, -0.34);
  if (!near) return;
  numberPlate(h, k, X(10.03), 2.77, 0.14);
  h.put('metal', 0xc9ccca, stone(X(7.17) + 0.005, X(7.17) + 0.03, 1.38, 1.78, -0.2, -0.08, { bevel: 0 }));
  h.put('plain', 0xd98a1f, stone(X(0.42), X(0.72), 3.76, 3.98, 0, 0.09, { bevel: 0.015 }), stone(X(15.9), X(16.2), 4.08, 4.28, 0, 0.09, { bevel: 0.015 }));
}

/** Party walls, back, and the roofs that step back behind the parapet. */
function body(h) {
  const at = ([x, z], y) => [x, y, z],
    ring = [[H, 0], [8.23, -12.9], [7, -13], [7, -16.4], [-6.4, -16.42], [-6.4, -9], [-8.35, -9], [-H, 0]];
  for (let i = 1; i < ring.length; i++) h.add('back', M.surface([[at(ring[i - 1], -0.6), at(ring[i], -0.6)], [at(ring[i - 1], ROOF), at(ring[i], ROOF)]]));
  roofscape(h, ROOFS[20]);
  if (h.far) return;
  const z = -2.79;
  for (const v of [-5.6, -2.2, 2.2, 5.6]) h.put('plain', 0x2d3236, plate(box(v - 0.9, v + 0.9, 26.35, 28.5), z, 0.02));
}
