import * as M from '../monument.js';
import { hash } from '../data.js';
import { borsa } from '../passeig/borsa_letters.js';
import { portico } from '../passeig/borsa_portico.js';
import { cloud, slabs, through } from '../passeig/cladding.js';
import { house } from '../passeig/house.js';
import { FRONTS } from '../passeig/houses.js';
import { box, casement, plate, stone, wire } from '../passeig/parts.js';
import { roofs as roofscape } from '../passeig/roof_things.js';
import { ROOFS } from '../passeig/roofs.js';

const SITE = FRONTS[19],
  W = SITE.width,
  H = W / 2,
  X = v => v - H,
  /** The stone front stands this far behind the building line, the glass between its wings this far behind the stone. */
  FRONT = -0.21,
  GLASS = FRONT - 1.27,
  SOFFIT = 7.13,
  FASCIA = 9.41,
  WING = 29.93,
  TOWER = 35.6,
  /** Upper edges of the stone beams between the windows of the wings. */
  BEAMS = [12.2, 15.4, 18.53, 21.63, 24.83, 28.0],
  /** Between these the seven columns of windows stand; what lies between two pairs is a mullion. */
  COLUMNS = [[8.36, 9.82], [10.17, 11.68], [12.22, 13.74], [14.04, 15.56], [15.9, 17.42], [17.93, 19.44], [19.76, 21.27]],
  HEADS = Array.from({ length: 8 }, (_, i) => 11.65 + i * 3.17);
const PLOT = [[0, FRONT], [W, FRONT], [W - 0.4, -29.5], [-0.4, -29.5]].map(([v, z]) => [X(v), z]),
  CLOSED = [[4.1, FRONT], [W, FRONT], [W - 0.4, -29.5], [-0.4, -29.5], [0, -5.6], [4.1, -5.6]].map(([v, z]) => [X(v), z]),
  PIER = [[0, FRONT], [0.62, FRONT], [0.62, -5.6], [0, -5.6]].map(([v, z]) => [X(v), z]);

export const meta = {
  id: 'borsa_barcelona',
  name: 'Borsa de Barcelona',
  about: 'The Barcelona stock exchange: two wings of pale stone, a wall of glass between them and a deep portico with steel letters and four flags.',
  kind: 'landmark',
  album: false,
  footing: false,
  reach: 60,
  at: SITE.at,
  covers: [PLOT.map(([x, z]) => SITE.plan(x, z))],
  solid: [CLOSED, PIER].map(P => P.map(([x, z]) => SITE.plan(x, z))),
};

const STONES = {
    wall: ['limestone', { color: 0xf0e0c8, color2: 0xdccaae, relief: 0.3, vary: 0.04, dirt: 0.25, far: { color: 0xddcbb8 } }],
    board: ['limestone', { color: 0xe6d3bd, color2: 0xcdb89e, relief: 0.5, vary: 0.05, dirt: 0.3, far: { color: 0xcfbca5 } }],
    step: ['granite', { color: 0x94796b, color2: 0x7c6458, relief: 0.3, dirt: 0.3, far: { color: 0x87705f } }],
    floor: ['marble', { color: 0xe0d8ca, color2: 0xcbc1b0, dirt: 0.2, far: { color: 0xcdc4b4 } }],
    back: ['render', { color: 0xc2b7a4, color2: 0xa99e8b, dirt: 0.5, far: { color: 0xb5aa97 } }],
  },
  ALU = 0xabaca6,
  FRAME = 0xc0c3c2;

/** The stone near the roof has browned in clouds and in runs from the parapets; further down it is pale. r: what tells one slab from the next. */
const tone = (x, y, r) => {
  const high = Math.min(1, Math.max(0, (y - 15) / 14)),
    runs = cloud(x * 2.3, y * 0.16, 1) - 0.5,
    spots = cloud(x * 1.9, y * 1.5, 2) - 0.5,
    brown = Math.min(1, Math.max(0, high * (0.5 + 0.8 * runs + 0.95 * spots + 0.22 * (r - 0.5)))),
    mix = (a, b) => Math.round(a + (b - a) * brown - 5 * r);
  return (mix(255, 219) << 16) | (mix(252, 196) << 8) | mix(248, 170);
};

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, STONES);
  for (const [a, b, middle] of [[0, 7.69, 3.84], [22.24, W, 26.08]]) wing(h, a, b, middle);
  fascia(h);
  tower(h);
  portico(k, h, { X, W, FRONT, SOFFIT });
  flags(h);
  body(h);
  return h.done();
}

/** A window with a fixed pane below and an opening one above. blind: how far a white roller blind hangs down, in parts of its height. */
function office(h, x0, x1, y0, y1, z, { sill = 0, seed }) {
  const r = hash(seed, 19),
    upper = 1 - sill / (y1 - y0),
    blind = r < 0.3 ? 0 : r < 0.52 ? 0.97 : r < 0.82 ? upper : 0.2 + 0.4 * hash(seed, 23),
    o = box(x0, x1, y0, y1);
  casement(h, o, { z, frame: { slot: 'paint', hex: FRAME, w: 0.055, d: 0.05 }, rails: sill ? [y0 + sill] : [], room: 1.6, glass: 0xa9c0cc, lamp: 0x8a7a58 });
  if (h.far) return;
  h.put('paint', FRAME, wire([[[x0 + 0.09, y0 + sill + 0.08], [x1 - 0.09, y0 + sill + 0.08], [x1 - 0.09, y1 - 0.09], [x0 + 0.09, y1 - 0.09], [x0 + 0.09, y0 + sill + 0.08]]], { w: 0.035, d: 0.02, z: z + 0.015 }));
  h.put('plain', 0x666b6c, wire([[...o, o[0]]], { w: 0.022, d: 0.002, z: z + 0.052 }));
  h.put('matte', 0x4a5254, M.face(box(x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03), { z: z - 0.95, blocks: 0 }));
  if (blind) h.put('cloth', 0xbcc3bf, M.face(box(x0 + 0.03, x1 - 0.03, y1 - (y1 - y0) * blind, y1 - 0.02), { z: z - 0.1, blocks: 0 }));
}

/** One of the two stone wings: a deep frame of stone beams with two windows on each of six floors, a sill below, a parapet above. */
function wing(h, a, b, middle) {
  const half = 1.83,
    post = 0.16,
    foot = 9.57,
    deep = 0.46,
    z = FRONT,
    hole = box(X(middle - half), X(middle + half), foot, BEAMS[5]),
    [x0, x1] = [hole[0][0], hole[1][0]];
  slabs(h, 'wall', X(a), X(b), SOFFIT, WING, [hole], { c: 1.05, l: 0.64, z, tone, seed: a + 1 });
  h.add('wall', M.sides(hole, z, z - deep - 0.1, { inside: true, blocks: 0 }));
  for (const s of [-1, 1]) h.add('wall', stone(X(middle) + s * (half + 0.07) - 0.07, X(middle) + s * (half + 0.07) + 0.07, foot, BEAMS[5] + 0.14, z - 0.02, z + 0.035, { bevel: 0 }));
  h.add('wall', stone(x0, x1, BEAMS[5], BEAMS[5] + 0.14, z - 0.02, z + 0.035, { bevel: 0 }));
  h.add('wall', stone(X(middle) - post, X(middle) + post, foot, BEAMS[5], z - deep, z - 0.01, { bevel: 0 }));
  for (const y of BEAMS.slice(0, 5)) for (const s of [-1, 1]) h.add('wall', stone(s < 0 ? x0 : X(middle) + post, s < 0 ? X(middle) - post : x1, y - 0.21, y, z - deep, z, { bevel: 0 }));
  h.add('wall', stone(X(middle) - half - 0.2, X(middle) + half + 0.2, foot - 0.2, foot, z - deep, z + 0.29, { bevel: 0.012 }));
  BEAMS.forEach((top, i) => {
    const low = i ? BEAMS[i - 1] : foot;
    for (const s of [-1, 1]) office(h, s < 0 ? x0 : X(middle) + post, s < 0 ? X(middle) - post : x1, low, top - (i < 5 ? 0.21 : 0), z - deep + 0.02, { sill: i ? 0.95 : 0, seed: i * 7 + s * 3 + a * 11 + 40 });
  });
  const inner = a ? X(a) : X(b),
    depth = 1.1,
    side = through(h, list => M.put(list.flat(9).filter(Boolean), { rot: [0, a ? -M.PI / 2 : M.PI / 2, 0], at: [inner, 0, a ? z - depth : z] }));
  slabs(side, 'wall', 0, depth, SOFFIT, WING, [], { c: 1.05, l: 0.55, tone, seed: a + 3 });
}

/** The stone band over the portico with the name of the house in weathered steel letters. */
function fascia(h) {
  const a = X(7.69),
    b = X(22.24);
  slabs(h, 'wall', a, b, SOFFIT, FASCIA, [], { c: 1.14, l: 0.63, z: FRONT, tone, seed: 9 });
  h.add('wall', M.prism([[a, FRONT], [b, FRONT], [b, FRONT - 1.6], [a, FRONT - 1.6]], FASCIA - 0.1, FASCIA, { blocks: 0 }));
  if (h.near) {
    h.put('matte', 0x82786f, M.put(borsa(13.62, 1.13, 0.13), { at: [X(7.93), 7.75, FRONT + 0.07] }));
    h.put('matte', 0x55524c, [8.4, 10.2, 13.4, 14.9, 16.6, 18.8, 20.9].map(v => stone(X(v), X(v) + 0.03, 8.1, 8.13, FRONT, FRONT + 0.08, { bevel: 0 })));
  } else h.put('matte', 0x786f67, M.put(borsa(13.62, 1.13, 0.02), { at: [X(7.93), 7.75, FRONT + 0.1] }));
}

/** The tall middle: a stone frame round eight floors of windows between aluminium mullions. */
function tower(h) {
  const z = GLASS,
    face = FRONT - 1.05,
    low = FASCIA - 0.3,
    [a, b] = [X(6.42), X(23.12)],
    glass = box(X(7.9), X(21.85), low, 34.15);
  slabs(h, 'wall', a, b, low, TOWER, [glass], { c: 1.05, l: 0.64, z: face, tone, seed: 5 });
  h.add('wall', M.sides(glass, face, z - 0.1, { inside: true, blocks: 0 }));
  const post = (v0, v1, front, top) => h.put('matte', ALU, stone(X(v0), X(v1), low, top, z - 0.05, front, { bevel: 0 }));
  post(7.9, 8.33, face + 0.16, 34.75);
  post(21.3, 21.85, face + 0.16, 34.75);
  for (let i = 0; i < 6; i++) post(COLUMNS[i][1], COLUMNS[i + 1][0], z + 0.14, 34.15);
  COLUMNS.forEach(([v0, v1], i) =>
    HEADS.forEach((top, j) => {
      const foot = j ? top - 2.31 : low;
      office(h, X(v0), X(v1), foot, top, z, { sill: j ? 0.83 : 0, seed: i * 13 + j * 31 });
      h.put('matte', 0xb2b4ad, M.face(box(X(v0), X(v1), top, j < 7 ? HEADS[j + 1] - 2.31 : 34.15), { z: z + 0.02, blocks: 0 }));
    })
  );
  if (h.far) return;
  const seams = [];
  for (const top of HEADS.slice(1)) for (let i = 0; i < 6; i++) seams.push([[X(COLUMNS[i][1]), top - 2.72], [X(COLUMNS[i + 1][0]), top - 2.72]]);
  h.put('plain', 0x5b6065, wire(seams, { w: 0.02, d: 0.002, z: z + 0.143 }));
  h.put('plain', 0x5b6065, wire([[7.9, 8.33], [21.3, 21.85]].flatMap(([p, q]) => HEADS.map(y => [[X(p), y - 2.15], [X(q), y - 2.15]])), { w: 0.02, d: 0.002, z: face + 0.163 }));
  rail(h, [[a + 0.15, face - 3.5], [a + 0.15, face - 0.15], [b - 0.15, face - 0.15], [b - 0.15, face - 3.5]], TOWER, 0.78);
}

/** A light railing of three bars round the edge of a roof. */
function rail(h, path, y, tall) {
  const bars = [0.24, 0.51, tall].map(t => M.rod(path.map(([x, z]) => [x, y + t, z]), 0.018, { n: 4 })),
    posts = [];
  for (let i = 1; i < path.length; i++) {
    const [p, q] = [path[i - 1], path[i]],
      n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.37));
    for (let j = 0; j <= n; j++) posts.push(M.rod([[p[0] + ((q[0] - p[0]) * j) / n, y, p[1] + ((q[1] - p[1]) * j) / n], [p[0] + ((q[0] - p[0]) * j) / n, y + tall, p[1] + ((q[1] - p[1]) * j) / n]], 0.018, { n: 4 }));
  }
  h.put('paint', 0xc3c5c4, bars, posts);
}

/** What each flag shows at u along its length from the pole and v down its side, both from 0 to 1. */
const FLAGS = [
  (u, v) => {
    const quarter = u < 0.5 === v < 0.5,
      a = (u % 0.5) * 2,
      b = (v % 0.5) * 2;
    if (quarter) return Math.abs(a - 0.5) < 0.12 || Math.abs(b - 0.5) < 0.12 ? 0xb01a2c : 0xf2f0ea;
    return Math.floor(a * 9) % 2 ? 0xb01a2c : 0xf0bc1c;
  },
  (u, v) => (v < 0.25 || v > 0.75 ? 0xb0182a : 0xf2b81a),
  (u, v) => (Math.floor(v * 9) % 2 ? 0xc01f2a : 0xf3bd1d),
  (u, v) => {
    const pillar = v > 0.34 && v < 0.6 && [0.28, 0.4, 0.52, 0.64].some(p => Math.abs(u - p) < 0.027),
      roof = v > 0.2 && v < 0.31 && Math.abs(u - 0.46) < (v - 0.18) * 2.1,
      base = v > 0.64 && v < 0.7 && Math.abs(u - 0.46) < 0.3,
      text = v > 0.77 && v < 0.83 && u > 0.14 && u < 0.8 && Math.floor(u * 38) % 4 !== 0;
    return pillar || roof || base || text ? 0xe8ecf2 : 0x1d3f86;
  },
];

/** Four poles that lean out over the letters, their flags hanging slack. */
function flags(h) {
  [12.66, 14.15, 15.62, 17.1].forEach((v, f) => {
    const x = X(v),
      foot = [x, 9.2, FRONT],
      tip = [x, 10.92, FRONT + 2.46],
      on = t => foot.map((p, i) => p + (tip[i] - p) * t),
      N = h.near ? (f === 3 ? 42 : 27) : 9,
      K = h.near ? (f === 3 ? 34 : 24) : 6,
      at = (i, j) => {
        const u = i / K,
          q = j / N,
          [, y, z] = on(0.97 - q * 0.5),
          slack = Math.sin(q * 9 + f * 1.7 + u * 2.4) * 0.13 * Math.min(1, u * 3) + Math.sin(u * 5 + f) * 0.06;
        return [x + slack + u * 0.16, y - u * 1.95 + q * u * 0.25, z - u * 0.22 + Math.cos(q * 7 + f) * 0.05 * u];
      },
      cloth = new Map();
    for (let i = 0; i < K; i++)
      for (let j = 0; j < N; j++) {
        const hex = FLAGS[f]((i + 0.5) / K, (j + 0.5) / N);
        if (!cloth.has(hex)) cloth.set(hex, new M.Mesh({ blocks: 0 }));
        const g = cloth.get(hex),
          [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        g.poly([a, b, c]);
        g.poly([a, c, d]);
        g.poly([c, b, a]);
        g.poly([d, c, a]);
      }
    for (const [hex, g] of cloth) h.put('cloth', hex, g.done());
    h.put('paint', 0x6d7072, M.rod([foot, tip], 0.028, { n: 8 }), h.near ? M.put(M.turned([[0, 0], [0.045, 0.03], [0.045, 0.07], [0, 0.1]], { n: 8 }), { rot: [0.95, 0, 0], at: tip }) : []);
  });
}

/** Parapets of the wings and the tower, the walls towards the neighbours, and the roofs that step back behind them. */
function body(h) {
  const slab = (v0, v1, z0, z1, y, tint = 0xd9cfbf) => h.add('back', M.put(M.face([[X(v0), -z0], [X(v1), -z0], [X(v1), -z1], [X(v0), -z1]], { blocks: 0, tint }), { rot: [-M.PI / 2, 0, 0], at: [0, y, 0] })),
    wall = (name, v0, z0, v1, z1, y0, y1) => h.add(name, M.surface([[[X(v0), y0, z0], [X(v1), y0, z1]], [[X(v0), y1, z0], [X(v1), y1, z1]]]));
  for (const [a, b] of [[0, 7.69], [22.24, W]]) {
    slab(a, b, FRONT, FRONT - 0.36, WING, 0xffffff);
    wall('wall', b, FRONT - 0.36, a, FRONT - 0.36, 28.6, WING);
  }
  wall('back', 0, -29.5, 0, FRONT, -0.6, WING);
  wall('back', W, FRONT, W, -29.5, -0.6, WING);
  wall('back', 6.42, -1.26, 23.12, -1.26, 35, TOWER);
  roofscape(h, ROOFS[19]);
}
