import * as M from '../monument.js';
import { house } from '../passeig/house.js';
import { FRONTS } from '../passeig/houses.js';
import { ashlar, box, plate, stone } from '../passeig/parts.js';
import { console_, level, opening, rails, row, sunk, surround, toned } from '../passeig/fifteen.js';
import { ground } from '../passeig/fifteen_ground.js';
import { crown } from '../passeig/fifteen_crown.js';

const SITE = FRONTS[15],
  W = SITE.width,
  H = W / 2,
  /** Middles of the five bays, read from the square front. */
  BAYS = [-6.34, -3.16, 0.02, 3.2, 6.38],
  FLOOR = [0, 5.66, 10.11, 14.2, 17.75, 21.17],
  QUOIN = 0.6;
const PLOT = [
  [-8.68, 0.04],
  [8.38, -0.11],
  [8.25, -29.71],
  [-8.92, -29.38],
];

export const meta = {
  id: 'passeig_gracia_15',
  name: 'Passeig de Gràcia 15',
  about: 'A house of 1890 with five window bays, long white marble balconies and two set-back storeys under roof terraces.',
  kind: 'landmark',
  album: false,
  reach: 60,
  footing: false,
  fronts: 17,
  at: SITE.at,
  covers: [PLOT.map(([x, z]) => SITE.plan(x, z))],
  solid: [PLOT.map(([x, z]) => SITE.plan(x, z))],
};

const STONES = {
    base: ['limestone', { color: 0xb9ac90, color2: 0xa3967b, relief: 0.6, vary: 0.1, dirt: 0.55, far: { color: 0xada085 } }],
    trim: ['limestone', { color: 0xd6cdbb, color2: 0xc2b8a5, relief: 0.45, vary: 0.05, dirt: 0.45, far: { color: 0xcdc4b2 } }],
    marble: ['marble', { color: 0xe3e4e3, color2: 0xcfd2d3, dirt: 0.4, far: { color: 0xdcdddb } }],
    wall: ['render', { color: 0xcfc4b6, color2: 0xc0b4a5, dirt: 0.45, far: { color: 0xc8bdae } }],
    granite: ['granite', { color: 0x857f78, color2: 0x6a655f, dirt: 0.5, far: { color: 0x77726b } }],
  },
  /** Tint that turns the pale render of the attic into the brown one of the four floors below. */
  BROWN = 0xcbbaa0;

const FASCIA = [[0, 0], [0.02, 0], [0.03, 0.02], [0.03, 0.09], [0.06, 0.11], [0.07, 0.17], [0.1, 0.2], [0, 0.2]],
  SILL = [[0, 0], [0.05, 0.01], [0.06, 0.05], [0.12, 0.09], [0.14, 0.14], [0.14, 0.18], [0, 0.18]];

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, STONES);
  ground(h, k, W);
  h.rise(0.6);
  walls(h);
  windows(h);
  for (const floor of [1, 2]) gallery(h, FLOOR[floor]);
  for (const x of [BAYS[1], BAYS[3]]) box3(h, x);
  for (const x of BAYS) box4(h, x);
  crown(h, W, BAYS);
  return h.done();
}

/** The brown walls of four floors with drawn joints, the quoins at both ends and the level strings. */
function walls(h) {
  const holes = [];
  for (const [floor, top] of [[1, 8.62], [2, 13.3], [3, 16.93], [4, 20.28]]) for (const x of BAYS) holes.push(box(x - 0.67, x + 0.67, FLOOR[floor], top));
  ashlar(toned(h, BROWN), 'wall', -H + QUOIN, H - QUOIN, 5.3, 20.8, holes, { c: 0.36, l: 0.66, d: 0.011, joint: 0x81715b });
  for (const s of [-1, 1]) {
    const x = s < 0 ? -H : H - QUOIN;
    h.add('trim', M.fine(M.face(box(x, x + QUOIN, 5.3, 21.17), { z: 0, blocks: 0 }), 1.6));
    const n = 40,
      c = (20.78 - 5.68) / n;
    for (let i = 0; i < n; i++) h.add('trim', stone(x, x + QUOIN, 5.68 + i * c + 0.014, 5.68 + (i + 1) * c - 0.014, h.far ? 0 : -0.01, 0.05, { bevel: 0.012, open: h.far }));
    for (const y of [5.4, 9.9, 17.42]) h.add('trim', level(SILL.map(([a, b]) => [a * 0.8, b]), [[x, 0], [x + QUOIN, 0]], y, { ends: true }));
  }
  const gaps = [-H + QUOIN, ...BAYS.flatMap(x => [x - 1.22, x + 1.22]), H - QUOIN];
  for (let i = 0; i < gaps.length; i += 2) h.add('trim', level([[0, 0], [0.04, 0.01], [0.05, 0.07], [0.09, 0.12], [0.1, 0.2], [0, 0.22]], [[gaps[i], 0], [gaps[i + 1], 0]], 17.4));
  if (h.near) h.add('trim', M.put(M.corbels(W - 2 * QUOIN, { w: 0.045, h: 0.08, d: 0.05, gap: 0.03 }), { at: [0, 20.56, 0.44] }));
  h.add('trim', stone(-H + QUOIN, H - QUOIN, 20.56, 20.68, 0.38, 0.44, { bevel: 0 }), level([[0, 0], [0.06, 0.02], [0.1, 0.08], [0, 0.1]], [[-H + QUOIN, 0], [H - QUOIN, 0]], 20.58, { ends: false }));
}

/** Twenty window doors with their stone frames, shutters as on the photographs of April 2017. */
function windows(h) {
  const rows = [
    { floor: 1, top: 8.62, crown: 9.18, side: 1.06, state: ['in', 'closed', 'closed', 'closed', 'closed'] },
    { floor: 2, top: 13.3, crown: 13.68, side: 1.0, state: ['out', 'out', 'out', 'closed', 'in'] },
    { floor: 3, top: 16.93, crown: 17.4, side: 0.95, state: ['closed', 'out', 'closed', 'closed', 'in'] },
    { floor: 4, top: 20.28, crown: 20.6, side: 0.94, state: ['out', 'out', 'out', 'out', 'out'] },
  ];
  for (const { floor, top, crown: head, side, state } of rows)
    BAYS.forEach((x, i) => {
      const y0 = FLOOR[floor];
      surround(h, 'trim', { x, half: 0.67, y0, y1: top, side, top: head });
      opening(h, { x, half: 0.67, y0, y1: top, state: state[i], seed: floor * 5 + i, transom: floor === 4 ? 0 : 0.6 });
      if (floor === 1 && i % 2 === 0) {
        h.add('trim', level([[0, 0], [0.03, 0.01], [0.04, 0.04], [0.08, 0.06], [0.08, 0.1], [0, 0.1]], [[x - side - 0.02, 0.05], [x + side + 0.02, 0.05]], head));
        h.add('trim', M.fine(stone(x - 0.8, x + 0.8, head + 0.1, 9.74, -0.02, 0.02, { bevel: 0 }), 0.22));
        for (const s of [-1, 1]) console_(h, 'trim', x + s * 0.93, 9.76, { w: 0.23, tall: 0.42, out: 0.6 });
      }
      if (floor === 3 && i % 2 === 0) guard(h, x, y0);
    });
}

/** The window guard of the third floor: marble balusters between the frame, on a sill whose ends flare out. */
function guard(h, x, y) {
  const flare = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    flare.push([1.16 - 0.21 * Math.sin((t * M.PI) / 2), y - 0.2 + 0.34 * (1 - Math.cos((t * M.PI) / 2))]);
  }
  h.add('trim', plate([[x - 0.95, y + 0.14], ...flare.map(([a, b]) => [x - a, b]).reverse(), ...flare.map(([a, b]) => [x + a, b]), [x + 0.95, y + 0.14]], 0, 0.08));
  h.add('trim', level(SILL, [[x - 1.12, 0.03], [x + 1.12, 0.03]], y - 0.38), stone(x - 0.67, x + 0.67, y - 0.02, y + 0.12, -0.3, 0.07, { bevel: 0.01 }));
  row(h, 'marble', [[x - 0.67, -0.02], [x + 0.67, -0.02]], y + 0.12, 0.7, { n: 10, r: 0.048, kind: 'tall', sides: 6 });
  h.add('marble', stone(x - 0.67, x + 0.67, y + 0.82, y + 0.92, -0.09, 0.05, { bevel: 0.015 }));
}

/** The long balcony of the first and second floor: two pieces before the second and fourth window stand further out. */
function gallery(h, y) {
  const near = 1.03,
    out = 1.15,
    l = -H + 0.62,
    r = H - 0.6,
    mid = BAYS[2],
    A = [mid - 4.7, mid - 1.47],
    B = [mid + 1.47, mid + 4.7],
    inset = d => [[l + d, -0.03], [l + d, near - d], [A[0] + d, near - d], [A[0] + d, out - d], [A[1] - d, out - d], [A[1] - d, near - d], [B[0] + d, near - d], [B[0] + d, out - d], [B[1] - d, out - d], [B[1] - d, near - d], [r - d, near - d], [r - d, -0.03]],
    path = inset(0.1);
  h.add('trim', M.prism(path, y - 0.36, y - 0.02, { blocks: 0, bottom: true, tint: 0xe6dccb }), level(FASCIA, path, y - 0.36));
  for (const [a, b] of [A, B]) {
    h.add('trim', stone(a, b, y - 0.35, y - 0.15, out - 0.12, out + 0.02, { bevel: 0.008 }));
    if (h.near) for (const [c, s] of [[a + 0.12, 1], [b - 0.12, -1]]) for (let i = 0; i < 5; i++) h.add('trim', M.put(M.turned([[0.056, 0], [0.056, 0.022], [0.042, 0.032], [0, 0.032]], { n: 14 }), { rot: [M.PI / 2, 0, 0], at: [c + s * i * 0.205, y - 0.25, out + 0.02] }));
  }
  const line = inset(0.04),
    face = near - 0.04,
    far = out - 0.04;
  rails(h, 'marble', line, y - 0.13, { foot: 0.14, tall: 0.9, cap: 0.2 });
  const y0 = y + 0.01,
    y1 = y + 0.57,
    post = (a, b, z, panel = 0.07) => {
      h.add('marble', stone(a, b, y0, y1, z - 0.21, z - 0.021, { bevel: 0 }));
      sunk(h, 'marble', [a, b, y0, y1], z, [a + panel, b - panel, y0 + 0.07, y1 - 0.06]);
    },
    group = (a, b, z, n, sides = 9) => row(h, 'marble', [[a, z - 0.1], [b, z - 0.1]], y0, y1 - y0, { n, sides });
  for (const s of [-1, 1]) {
    const m = v => mid + s * v,
      span = (a, b) => [Math.min(m(a), m(b)), Math.max(m(a), m(b))],
      end = s < 0 ? l + 0.04 : r - 0.04,
      inner = m(7.08);
    post(Math.min(end, inner), Math.max(end, inner), face);
    post(...span(5.02, 4.68), face, 0.06);
    post(...span(1.5, 1.15), face, 0.06);
    post(...span(4.66, 3.66), far, 0.24);
    post(...span(2.5, 1.5), far, 0.24);
    group(...span(7.08, 5.02), face, 13);
    group(...span(3.66, 2.5), far, 7);
    const x = end - s * 0.1;
    row(h, 'marble', [[x, 0.12], [x, 0.78]], y0, y1 - y0, { n: 4, sides: 6 });
    h.add('marble', stone(Math.min(end, end - s * 0.21), Math.max(end, end - s * 0.21), y0, y1, 0, 0.1, { bevel: 0 }));
  }
  group(mid - 1.15, mid + 1.15, face, 14);
}

/** The deep balcony before the second and fourth window of the third floor, on a coved box. */
function box3(h, x) {
  const y = FLOOR[3],
    w = 1.42,
    out = 1.35,
    path = d => [[x - w + d, 0], [x - w + d, out - d], [x + w - d, out - d], [x + w - d, 0]],
    cove = [[-0.34, -0.42], [-0.22, -0.4], [-0.1, -0.31], [-0.03, -0.18], [0, -0.16], [0, -0.1], [0.05, -0.06], [0.06, 0], [-0.3, 0]];
  h.add('trim', level(cove, path(0.06), y - 0.02), M.prism(path(0.38), y - 0.44, y - 0.02, { blocks: 0, bottom: true }));
  parapet(h, x, y, w, out, 12, 0.35, 0.82);
}

/** The small balcony of every window of the fourth floor on five consoles. */
function box4(h, x) {
  const y = FLOOR[4],
    w = 1.2,
    out = 1.02,
    path = d => [[x - w + d, 0], [x - w + d, out - d], [x + w - d, out - d], [x + w - d, 0]];
  h.add('trim', M.prism(path(0.1), y - 0.34, y - 0.02, { blocks: 0, bottom: true, tint: 0xe6dccb }), level(FASCIA.map(([a, b]) => [a, b * 1.6]), path(0.1), y - 0.34));
  for (let i = -2; i <= 2; i++) console_(h, 'trim', x + i * 0.38, y - 0.34, { w: 0.17, tall: 0.34, out: 0.72 });
  parapet(h, x, y, w, out, 11, 0.34, 0.8);
}

/** White posts, slender balusters and a rail round three sides of a balcony. */
function parapet(h, x, y, w, out, n, post, tall) {
  const e = 0.04,
    z = out - e,
    line = [[x - w + e, 0], [x - w + e, z], [x + w - e, z], [x + w - e, 0]];
  h.add('marble', level([[-0.16, 0], [0, 0], [0.03, 0.03], [0.035, 0.09], [-0.18, 0.09], [-0.16, 0]], line, y + tall - 0.09), level([[0, 0], [0, 0.09], [-0.16, 0.09], [-0.16, 0]], line, y - 0.02));
  for (const s of [-1, 1]) {
    const a = x + s * (w - e),
      b = a - s * post;
    h.add('marble', stone(Math.min(a, b), Math.max(a, b), y + 0.07, y + tall - 0.09, z - 0.15, z, { bevel: 0.006 }));
    if (h.near) h.add('marble', plate(box(Math.min(a, b) + 0.06, Math.max(a, b) - 0.06, y + 0.14, y + tall - 0.16), z, 0.012));
    row(h, 'marble', [[a - s * 0.075, 0.03], [a - s * 0.075, z - 0.16]], y + 0.07, tall - 0.16, { n: Math.round((z - 0.2) / 0.145), r: 0.048, kind: 'tall', sides: 6 });
  }
  row(h, 'marble', [[x - w + e + post, z - 0.075], [x + w - e - post, z - 0.075]], y + 0.07, tall - 0.16, { n, r: 0.048, kind: 'tall', sides: 6 });
}
