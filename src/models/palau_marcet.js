import * as M from '../monument.js';
import { house } from '../passeig/house.js';
import { FRONTS } from '../passeig/houses.js';
import { BAND, BASE, FILLET, PATCH, SIDES, belt, console as bracket, courses, parapet, plainBand, side, slab, spot, tall, window1 } from '../passeig/marcet.js';
import { FACE, HALF, MID, comedia, corner } from '../passeig/marcet_corner.js';
import { dormer, gableWall, hip, scales } from '../passeig/marcet_roof.js';
import { EAVE, cheek, flank, quoins, storey } from '../passeig/marcet_storey.js';
import { acanthus, box, plate, stone, wire } from '../passeig/parts.js';
import { roofs as roofscape } from '../passeig/roof_things.js';
import { ROOFS } from '../passeig/roofs.js';

const SITE = FRONTS[13],
  /** Heights above the pavement before the middle of FRONTS[13]. */
  PLINTH = 2.62,
  FLOOR = 8.72,
  LOW = 8.72,
  /** Length of the side of the wing on Passeig de Gràcia over the low wing. */
  FLANK = 10.3,
  /** Middles of the windows along each side. */
  PASSEIG = [3.56, 7.52],
  GRANVIA = [3.55, 8.82, 12.62, 18.46, 22.33],
  /** Middle of the window in each bow. */
  BOW = { left: 3.08, right: 2.88 };

const PLOT = [
  [-7.79, 0.04],
  [-10.91, -0.33],
  [-13.68, -2.6],
  [-23.32, -11.56],
  [-25.62, -13.95],
  [-26.44, -16.04],
  [-26.64, -18.36],
  [-27.88, -43.65],
  [-0.41, -44.66],
  [-0.22, -37.6],
  [3.4, -29.22],
  [10.41, -29.38],
  [10.65, 0.04],
];

export const meta = {
  id: 'palau_marcet',
  name: 'Palau Marcet',
  about: 'A palace of 1887 to 1890 with a gabled front on the corner of Gran Via, from 1941 the Comèdia theatre and from 1960 a cinema, which closed in January 2024.',
  kind: 'landmark',
  album: false,
  reach: 60,
  footing: false,
  fronts: 70,
  at: SITE.at,
  covers: [PLOT.map(([x, z]) => SITE.plan(x, z))],
  solid: [PLOT.map(([x, z]) => SITE.plan(x, z))],
};

const STONES = {
    wall: ['limestone', { color: 0xc49c69, color2: 0xb48c5b, relief: 0.35, vary: 0.05, dirt: 0.35, far: { color: 0xbb9565 } }],
    trim: ['limestone', { color: 0xc9a372, color2: 0xb69062, relief: 0.35, vary: 0.05, dirt: 0.45, far: { color: 0xbf9a6a } }],
    marble: ['marble', { color: 0xeaece7, color2: 0xa3b0a9, relief: 0.15, vary: 0.12, dirt: 0.35, far: { color: 0xc9cdc6 } }],
    rail: ['limestone', { color: 0xe2ddd3, color2: 0xc6c0b4, relief: 0.4, vary: 0.08, dirt: 0.55, far: { color: 0xcac4b8 } }],
    roof: ['tile', { color: 0xf4efec, color2: 0xd2cac6, relief: 0.4, vary: 0.2, dirt: 0.35, far: { color: 0xe6e0dc } }],
  };

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, STONES, { fine: 0.55 });
  corner(h);
  wing(side(h, 'passeig'), {
    ends: [0.06, 10.94],
    strips: [[0.14, 1.14], [9.94, 10.92]],
    windows: PASSEIG,
    glazing: 'blind',
    shops: [{ trim: [1.36, 9.92], open: [2.6, 8.94], top: 6.42 }],
    balconies: [{ posts: [[1.87, 2.8], [4.62, 5.33], [6.0, 6.7], [8.5, 9.36]], runs: [8, 3, 8] }],
    eaves: [8, FLANK],
  });
  wing(side(h, 'granvia'), {
    ends: [0.5, 25.6],
    strips: [[0.62, 1.62], [5.38, 6.38], [15.02, 16.02], [24.56, 25.56]],
    windows: GRANVIA,
    glazing: 'doors',
    shops: [
      { trim: [7.6, 14.26], open: [8.48, 13.72], top: 6.66 },
      { trim: [17.08, 23.86], open: [17.86, 23.3], top: 6.66 },
    ],
    balconies: [
      { posts: [[2.0, 2.75], [4.35, 5.1]], runs: [6] },
      { posts: [[7.05, 7.95], [9.65, 10.35], [11.05, 11.75], [13.5, 14.4]], runs: [8, 3, 8] },
      { posts: [[16.62, 17.5], [19.32, 20.02], [20.72, 21.42], [23.3, 24.16]], runs: [8, 3, 8] },
    ],
    door: [2.3, 4.8],
    eaves: [8, 8],
  });
  flank(side(h, 'flank'), FLANK);
  cheek(side(h, 'overRight'), -1, 8.5);
  cheek(side(h, 'overLeft'), 1, 8.5);
  bowed(side(h, 'left'), BOW.left, { from: -0.95, to: 6.62, glazing: 'doors' });
  bowed(side(h, 'right'), BOW.right, { from: -0.9, to: 6.6, glazing: 'blind' });
  lower(side(h, 'passeig'));
  roofs(h);
  body(h);
  return h.done();
}

/** The unpainted grey-brown stone of the low wing and the plain walls behind. */
const grey = (q, ...shapes) => q.add('rail', M.tint(shapes.flat(9).filter(Boolean), 0xcdbda6));

/** The mouldings between ground floor and first floor. */
function belts(q, a, b, z = 0, turn = false) {
  q.add('trim', belt(FILLET, a, b, 7.38, { z, turn }), belt([[0, 0], [0.04, 0.02], [0.07, 0.08], [0.07, 0.14], [0, 0.16]], a, b, 7.68, { z, turn }), belt([[0, 0], [0.04, 0], [0.05, 0.1], [0.14, 0.16], [0.18, 0.28], [0.18, 0.34], [0, 0.38]], a, b, 8.34, { z, turn }), belt([[0, 0], [0.05, 0.02], [0.05, 0.1], [0, 0.13]], a, b, 9.34, { z, turn }));
}

/** Stone foot of the wall between two places with sunk blocks and a moulded cap. */
function foot(q, a, b) {
  const d = 0.09;
  q.add('rail', stone(a, b, BASE, 0.62, -0.3, d + 0.07, { bevel: 0.02 }), stone(a, b, 0.62, PLINTH - 0.28, -0.3, d, { bevel: 0.01 }), belt([[0, 0], [0.04, 0.02], [0.1, 0.1], [0.14, 0.14], [0.14, 0.24], [0, 0.28]], a, b, PLINTH - 0.28, { z: d }));
  if (!q.near || b - a < 0.3) return;
  const w = b - a;
  for (const [y0, y1, cut] of [[0.78, 1.16, 0], [1.22, 1.72, 1], [1.78, 2.24, 0]]) {
    const cells = cut && w > 0.7 ? [[a + 0.05, a + w * 0.38], [a + w * 0.38 + 0.05, b - w * 0.38 - 0.05], [b - w * 0.38, b - 0.05]] : [[a + 0.05, b - 0.05]];
    for (const [l, r] of cells) if (r - l > 0.06) q.add('rail', stone(l, r, y0, y1, d - 0.02, d + 0.035, { bevel: 0.015 }));
  }
}

/** Pale stone round the opening of a shop. */
function surround(q, { trim: [a, b], open: [l, r], top }, y = 7.08) {
  q.add('rail', plate([[a, BASE], [l, BASE], [l, top], [r, top], [r, BASE], [b, BASE], [b, y], [a, y]], -0.02, 0.07));
  q.add('rail', M.sides(box(l, r, BASE, top), 0.05, -0.55, { inside: true, blocks: 0 }), stone(l, r, BASE, 0.03, -0.62, -0.04, { bevel: 0.01 }));
  q.put('matte', 0x1b1a19, M.face(box(l, r, q.near ? top - 0.3 : BASE, top + 0.02), { z: -0.6, blocks: 0 }));
  if (q.near) q.put('plain', 0xa39d92, wire([0.7, 1.5, 2.3, 3.1, 3.9, 4.7, 5.5, 6.2].flatMap(v => [[[a, v], [l - 0.05, v]], [[r + 0.05, v], [b, v]]]), { w: 0.014, d: 0, z: 0.054 }));
}

/** A straight wing: shop openings, a row of tall windows over balconies, carved frieze, the storey of small windows under the wide eaves. */
function wing(q, { ends: [a, b], strips, windows, glazing, shops, balconies, door, eaves }) {
  const open = [...shops.map(s => box(s.open[0], s.open[1], BASE, s.top)), ...(door ? [box(door[0], door[1], BASE, 6.5)] : [])];
  const between = blocked => {
    const edge = [a, ...[...strips, ...blocked].sort((p, r) => p[0] - r[0]).flat(), b];
    return Array.from({ length: edge.length / 2 }, (_, i) => [edge[i * 2], edge[i * 2 + 1]]);
  };
  courses(q, a, b, PLINTH, 7.4, open, between([...shops.map(s => s.trim), ...(door ? [[door[0] - 0.2, door[1] + 0.2]] : [])]));
  plainBand(q, a, b, windows.map(x => box(x - 0.68, x + 0.68, FLOOR, 9.399)));
  courses(q, a, b, 9.4, 15.0, windows.map(x => tall(x)), between(windows.map(x => [x - 1.49, x + 1.49])));
  const gaps = [a, ...[...(door ? [door] : []), ...shops.map(s => s.trim)].flat(), b];
  for (let i = 0; i < gaps.length; i += 2) foot(q, gaps[i], gaps[i + 1]);
  shops.forEach(s => surround(q, s, door ? 7.08 : 7.32));
  if (door) exit(q, door);

  for (const [l, r] of strips) {
    quoins(q, l, r, PLINTH, 7.4);
    quoins(q, l, r, 9.5, 15.0);
    q.add('wall', stone(l, r, 7.4, 9.5, -0.05, 0.1, { bevel: 0.01 }));
    belts(q, l - 0.02, r + 0.02, 0.1, true);
  }
  belts(q, a, b);
  storey(q, { ends: [a, b], strips, windows });
  const edge = [[0, 0], [0.76, 0], [0.76, 0.1], [0.82, 0.14], [0.86, 0.24], [0.86, 0.28], [0, 0.3]];
  q.add('trim', M.moulding(edge, [[a, -eaves[0]], [a, 0], [b, 0], [b, -eaves[1]]], { y: EAVE, blocks: 0, ends: false }));

  for (const { posts, runs } of balconies) {
    slab(q, posts[0][0] - 0.06, posts.at(-1)[1] + 0.06, FLOOR, 0.84);
    parapet(q, posts, runs, { y: FLOOR, z: 0.78, top: 9.58 });
  }
  windows.forEach((x, i) => window1(q, x, { glazing, worn: i === 1, tree: i % 2 ? -1 : 1 }));
}

/** The second entrance of the cinema on Gran Via: board with letters, a narrow canopy, a lit band over dark doors. */
function exit(q, [a, b]) {
  const m = (a + b) / 2,
    back = -0.5;
  grey(q, M.sides(box(a, b, BASE, 6.5), 0, back, { inside: true, blocks: 0 }), plate([[a - 0.2, BASE], [a, BASE], [a, 6.5], [b, 6.5], [b, BASE], [b + 0.2, BASE], [b + 0.2, 6.7], [a - 0.2, 6.7]], -0.02, 0.08));
  q.put('glass', 0x3b4240, M.face(box(a, b, 4.6, 6.5), { z: -0.3, blocks: 0 }));
  q.put('matte', 0x2f3030, stone(a, b, 3.72, 4.6, back, 0.04, { bevel: 0 }));
  grey(q, stone(a, b, 3.1, 3.4, back, 0.02, { bevel: 0.01 }));
  q.put('metal', 0x35302d, stone(a - 0.25, b + 0.25, 3.42, 3.68, 0, 0.6, { bevel: 0 }));
  q.put('matte', 0x141313, M.face(box(a, b, BASE, 3.1), { z: back, blocks: 0 }));
  comedia(q, m, 3.8, 0.68, 0.16, b - a - 0.1);
  for (let i = 0; i < 5; i++) {
    const w = (b - a - 0.3) / 5,
      x = a + 0.15 + i * w;
    q.put('glow', 0xc99a4a, M.face(box(x + 0.03, x + w - 0.03, 2.2, 3.02), { z: back + 0.05, blocks: 0 }));
  }
  if (q.near) q.put('metal', 0x2b2827, wire([[[m, 0], [m, 2.1]], [[a + 0.06, 0], [a + 0.06, 2.1]], [[b - 0.06, 0], [b - 0.06, 2.1]], [[a, 2.12], [b, 2.12]]], { w: 0.07, d: 0.05, z: back + 0.06 }));
}

/** One of the two rounded corners between the pavilion and a wing. c: middle of its window */
function bowed(q, c, { from, to, glazing }) {
  const { near } = q,
    shop = { trim: [c - 2.4, c + 2.36], open: [c - 2.0, c + 1.96], top: 6.52 },
    top = 16.84;
  courses(q, from, to, PLINTH, 7.4, [box(shop.open[0], shop.open[1], BASE, shop.top)], [[from, shop.trim[0]], [shop.trim[1], to]]);
  plainBand(q, from, to, [box(c - 0.68, c + 0.68, FLOOR, 9.399)]);
  courses(q, from, to, 9.4, 15.1, [tall(c)], [[from, c - 1.49], [c + 1.49, to]]);
  foot(q, from, shop.trim[0]);
  foot(q, shop.trim[1], to);
  surround(q, shop, 6.92);
  belts(q, from, to);
  q.add('wall', M.fine(gableWall(from, to, c, 15.1, top), PATCH));
  q.add('trim', belt(BAND.map(([a, b]) => [a, b * 0.8]), from, to, 15.06, { turn: false }));
  const eaves = [[0, 0], [0.34, 0], [0.34, 0.14], [0.42, 0.2], [0.46, 0.34], [0, 0.4]];
  for (const [a, b] of [[from, c - 1.2], [c + 1.2, to]]) {
    q.add('trim', belt(eaves, a, b, top - 0.4, { turn: false }));
    q.put('matte', 0x8a959c, stone(a, b, top, top + 0.03, 0.1, 0.44, { bevel: 0 }));
  }
  for (const s of [-1, 1]) for (const d of [1.4, 2.58]) {
    const x = c + s * d;
    bracket(q, x, top - 0.4, { w: 0.36, tall: 0.98, out: 0.3 });
    if (near) q.add('trim', M.put(acanthus(0.3, 0.55, { curl: 0.05 }), { at: [x, 15.72, 0.14] }), [-0.1, 0, 0.1].map(a => stone(x + a - 0.025, x + a + 0.025, 16.18, 16.36, 0.28, 0.33, { bevel: 0 })));
    const m = c + s * (d + 0.59);
    if (m > from + 0.3 && m < to - 0.3) {
      q.add('trim', wire([[...box(m - 0.26, m + 0.26, 15.5, 16.0), [m - 0.26, 15.5]]], { w: 0.05, d: 0.04, z: 0.04 }));
      if (near) q.add('trim', M.put(M.rosette(0.16, { petals: 6 }), { at: [m, 15.75, 0.01] }), [0, 1, 2, 3].map(i => M.put(acanthus(0.1, 0.2, { teeth: 2 }), { rot: [0, 0, 0.785 + i * 1.571], at: [m, 15.75, 0.01] })));
    }
  }
  scales(q, from, to, c, c === BOW.left ? from : to);
  dormer(q, c);
  slab(q, c - 2.12, c + 2.12, FLOOR, 0.84);
  parapet(q, [[c - 2.06, c - 1.1], [c + 1.1, c + 2.06]], [8], { y: FLOOR, z: 0.78, top: 9.58 });
  window1(q, c, { glazing, tree: -1 });
  floodlight(q, c === BOW.left ? c + 2.75 : c - 2.7);
}

/** One of the two black lamps on an arm that light the pavilion. */
function floodlight(q, x) {
  q.put('matte', 0x23282b, M.put(M.turned([[0.3, 0], [0.31, 0.05], [0.22, 0.2], [0.17, 0.42], [0.08, 0.5], [0.05, 0.64], [0, 0.66]], { n: 14 }), { rot: [0.5, 0, 0], at: [x, 14.84, 0.62] }));
  q.put('matte', 0x23282b, M.rod([[x, 14.4, 0], [x, 14.5, 0.2], [x, 15.0, 0.46], [x, 15.35, 0.4]], 0.035, { n: 6 }));
}

/** The low wing towards no. 15: one wide opening between strips of blocks, a balustrade on top. */
function lower(q) {
  const a = 10.86,
    b = 18.42,
    z = -0.16,
    { near } = q,
    open = box(12.2, 17.46, BASE, 6.62);
  grey(q, M.fine(M.face([[a - 0.6, BASE], [open[0][0], BASE], [open[0][0], 6.62], [open[1][0], 6.62], [open[1][0], BASE], [b, BASE], [b, LOW], [a - 0.6, LOW]], { z, blocks: 0 }), PATCH), M.sides(open, z, z - 0.55, { inside: true, blocks: 0 }), stone(open[0][0], open[1][0], BASE, 0.1, z - 0.6, z - 0.03, { bevel: 0.01 }));
  q.put('matte', 0x1b1a19, M.face(box(open[0][0], open[1][0], q.near ? 6.3 : BASE, 6.64), { z: z - 0.62, blocks: 0 }));
  for (const [l, r] of [[a + 0.02, 11.26], [11.32, 11.94], [17.72, b - 0.02]]) {
    grey(q, stone(l, r, PLINTH, 6.86, z - 0.05, z + 0.04, { bevel: 0 }));
    if (near) for (let i = 0; i < 9; i++) grey(q, stone(l, r, PLINTH + 0.05 + i * 0.468, PLINTH + 0.42 + i * 0.468, z, z + 0.1, { bevel: 0.03 }));
  }
  for (const [l, r] of [[a + 0.02, 11.98], [17.66, b]]) grey(q, stone(l, r, BASE, 0.62, z - 0.2, z + 0.16, { bevel: 0.02 }), stone(l, r, 0.62, 2.36, z - 0.2, z + 0.09, { bevel: 0.01 }), belt([[0, 0], [0.04, 0.02], [0.12, 0.12], [0.12, 0.22], [0, 0.26]], l, r, 2.36, { z: z + 0.09 }));
  grey(q, belt(FILLET, a, b, 6.86, { z, turn: false }), belt(BAND, a, b, 7.2, { z, turn: false }), belt([[0, 0], [0.1, 0.02], [0.14, 0.1], [0.3, 0.16], [0.36, 0.28], [0.4, 0.4], [0, 0.44]], a, b, LOW - 0.44, { z, turn: false }));
  q.add('rail', M.put(M.face([[a, 0], [b, 0], [b, 0.6], [a, 0.6]], { blocks: 0 }), { rot: [-M.PI / 2, 0, 0], at: [0, LOW, z + 0.4] }));
  parapet(q, [[a + 0.02, 11.5], [17.86, b]], [34], { y: LOW, z: z + 0.2, top: 9.54 });
}

/** Tiled roofs as the LiDAR of the ICGC shows them, and the hall behind. */
function roofs(h) {
  hip(h, 'passeig', -0.55, 11.8, 0.72, -9.2, EAVE + 0.3, 23.35, [3.85, 3.3]);
  hip(h, 'granvia', -0.3, 26.9, 0.72, -8.2, EAVE + 0.3, 23.52, [0.05, 4.1]);
  const Q = (u, y, z) => {
      const [x, d] = spot('corner', MID + u, FACE + z);
      return [x, y, d];
    },
    deep = -11.5;
  for (const s of [-1, 1]) {
    const low = z => Q(s * 7.24, 21.12, z),
      ridge = z => Q(0, 23.62, z);
    if (s < 0) h.put('plain', 0xe0d9c6, M.surface([[low(deep), low(0.86)], [ridge(deep), ridge(0.86)]]));
    else h.add('roof', M.fine(M.tint(M.surface([[low(0.86), low(deep)], [ridge(0.86), ridge(deep)]]), 0x8d5546), 1.6));
    const wall = (u, y0, y1, name) => h.add(name, M.fine(s < 0 ? M.surface([[Q(u, y0, deep), Q(u, y0, 0)], [Q(u, y1, deep), Q(u, y1, 0)]]) : M.surface([[Q(u, y0, 0), Q(u, y0, deep)], [Q(u, y1, 0), Q(u, y1, deep)]]), 2));
    wall(s * (HALF - 0.01), 16.6, 20.7, 'wall');
    wall(s * 7.24, 20.7, 21.12, 'trim');
    h.add('trim', M.surface(s < 0 ? [[Q(-HALF, 20.7, deep), Q(-HALF, 20.7, 0.8)], [Q(-7.24, 20.7, deep), Q(-7.24, 20.7, 0.8)]].reverse() : [[Q(7.24, 20.7, deep), Q(7.24, 20.7, 0.8)], [Q(HALF, 20.7, deep), Q(HALF, 20.7, 0.8)]]));
    if (h.near) for (let i = 0; i < 7; i++) {
      const g = M.slab([[0, -0.62], [0.13, -0.6], [0.18, -0.36], [0.38, -0.16], [0.41, 0], [0, 0]], 0.34, { blocks: 0, back: true }),
        a = -Math.atan2(SIDES.corner.way[1], SIDES.corner.way[0]) + (s > 0 ? 0 : M.PI),
        [x, , z] = Q(s * HALF, 0, -0.5 - i * 1.15);
      h.add('trim', M.put(g, { rot: [0, a, 0], at: [x, 20.7, z] }));
    }
  }
  h.add('wall', M.surface([[Q(7.24, 19, deep), Q(-7.24, 19, deep)], [Q(7.24, 21.12, deep), Q(-7.24, 21.12, deep)]]), M.surface([[Q(7.24, 21.12, deep), Q(-7.24, 21.12, deep)], [Q(0, 23.62, deep), Q(0, 23.62, deep)]]));
}

/** Upright walls along a line [[x, z], ...] that runs with the outside on its left-hand side. */
const fence = (line, y0, y1) => line.slice(1).map((b, i) => M.fine(M.surface([[[line[i][0], y0, line[i][1]], [b[0], y0, b[1]]], [[line[i][0], y1, line[i][1]], [b[0], y1, b[1]]]]), 2.4));

/** A level roof over an outline [[x, z], ...]. */
const lid = (ring, y, o = {}) => M.put(M.face(ring.map(([x, z]) => [x, -z]), { blocks: 0, ...o }), { rot: [-M.PI / 2, 0, 0], at: [0, y, 0] });

/** Hall, back parts and terraces with their heights from the LiDAR; the flat roofs between the tiled ones. */
function body(h) {
  grey(h, fence([[3.2, -FLANK + 0.32], [3.35, -FLANK + 0.32], [3.35, -29.3], [-0.4, -35.4], [-19.4, -35.2]], BASE, 20));
  grey(h, lid([[-26.2, -17], [-7, -0.6], [3.1, -0.6], [3.1, -9], [-19, -20]].reverse(), 19.0, { tint: 0xd8cfc0 }));
  grey(h, lid([[-20.3, -35.3], [-0.3, -35.4], [-0.41, -44.66], [-20.6, -44]], 16, { tint: 0xe4dccd }), fence([[-0.3, -35.4], [-0.41, -44.66], [-20.6, -44]], BASE, 17.4));
  h.add('wall', fence([[3.05, -8.4], [-7.8, -8.4]], 18.9, EAVE + 0.3));
  h.add('wall', fence([[-27.78, -43.2], [-19.2, -43.7]].reverse(), BASE, EAVE + 0.3), fence([[-17.6, -18.6], [-19.2, -43.7]], 18.0, EAVE + 0.3));
  const yard = (x0, x1, z0, z1, y, below) => grey(h, lid([[x0, z0], [x0, z1], [x1, z1], [x1, z0]].reverse(), y, { tint: 0xe0c8b4 }), fence([[x0, z0], [x1, z0]], below, y));
  yard(3.1, 10.62, -0.1, -8.5, LOW + 0.25, LOW);
  yard(3.1, 10.58, -8.5, -16, 12.0, LOW + 0.25);
  yard(3.2, 10.5, -16, -25.2, 15.0, 12.0);
  yard(3.3, 10.42, -25.2, -29.38, 11.8, 11.7);
  grey(h, fence([[10.42, -25.2], [3.3, -25.2]], 11.8, 15.0), fence([[10.65, 0], [10.6, -8.5], [10.58, -16], [10.5, -25.2]], BASE, LOW + 0.25), fence([[10.6, -8.5], [10.58, -16]], LOW, 12.0), fence([[10.5, -25.2], [10.42, -29.38], [3.3, -29.38]], BASE, 11.8), fence([[10.58, -16], [10.5, -25.2]], 12, 15));
  roofscape(h, ROOFS[13]);
}
