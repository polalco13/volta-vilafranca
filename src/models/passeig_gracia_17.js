import * as M from '../monument.js';
import { house } from '../passeig/house.js';
import { FRONTS } from '../passeig/houses.js';
import { ashlar, box, casement, plate, stone, wire } from '../passeig/parts.js';
import { roofs as roofscape } from '../passeig/roof_things.js';
import { ROOFS } from '../passeig/roofs.js';

const SITE = FRONTS[17],
  W = SITE.width,
  H = W / 2,
  X = v => v - H,
  /** Left edges of the nine columns of windows, metres from the left end of the front. */
  COLS = Array.from({ length: 9 }, (_, i) => 2.88 + i * 1.9875),
  WIDE = 1.17,
  /** Sill and head of the six office floors, from the top. */
  ROWS = [
    [24.33, 27.05],
    [21.11, 23.87],
    [17.97, 20.6],
    [14.77, 17.43],
    [11.55, 14.25],
    [8.42, 11.05],
  ],
  /** First and last column of each wide window of the first floor. */
  GROUPS = [
    [0, 0],
    [1, 2],
    [3, 5],
    [6, 7],
    [8, 8],
  ],
  FIRST = [5.22, 7.85],
  SHOP = 4.7,
  /** The stone grid stands this far before the wall, its inner bands a little less. */
  GRID = 0.42,
  INNER = 0.27,
  GLASS = 0.03,
  FRAME = [2.12, 20.71, 27.55],
  SLOTS = [
    [1.22, 2.06],
    [20.77, 21.61],
  ],
  OPEN = [1.05, 21.78],
  /** Middles of the four piers of the ground floor. */
  PIERS = [4.46, 8.43, 14.4, 18.37],
  HALF = 0.28,
  COPING = 28.45,
  TERRACE = 27.72,
  /** Lowered part of the roller blinds, row by row, as in the photograph of the finished house. */
  BLINDS = [
    [],
    [0.36, 0.36, 0.38, 0.66, 0.73, 0.38, 0.3, 0.36, 0.38],
    [0.1, 0.06, 0.16, 0.05],
    [],
    [],
    [0, 0, 0, 0, 1, 0.75, 1, 1, 0],
  ];
const PLOT = [
  [-H, 0],
  [H, 0],
  [H, -29.45],
  [-H, -29.45],
];

export const meta = {
  id: 'passeig_gracia_17',
  name: 'Passeig de Gràcia 17',
  about: 'An office house refaced around 2019 with a pale stone grid of nine by six windows, a dark metal attic behind a roof terrace and shops below.',
  kind: 'landmark',
  album: false,
  footing: false,
  reach: 60,
  at: SITE.at,
  covers: [PLOT.map(([x, z]) => SITE.plan(x, z))],
  solid: [PLOT.map(([x, z]) => SITE.plan(x, z))],
};

const STONES = {
    cut: ['limestone', { color: 0xd7cbb8, color2: 0xcbbfab, relief: 0.05, vary: 0.05, dirt: 0.12, wash: 0.1, far: { color: 0xc6bbaa } }],
    back: ['render', { color: 0xd8d3c8, color2: 0xc9c3b7, dirt: 0.3, far: { color: 0xcdc7bb } }],
  },
  JOINT = 0xb0a595,
  STEEL = 0x24272b,
  PANEL = 0x3a414c,
  FIN = 0x23282f;

const block = (x0, x1, y0, y1, z0, z1) => stone(X(x0), X(x1), y0, y1, z0, z1, { bevel: 0 });

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, STONES);
  wall(h);
  grid(h);
  offices(h);
  first(h);
  ground(h);
  attic(h);
  body(h);
  return h.done();
}

/** The plain wall round the grid with its two upright strips of glass. */
function wall(h) {
  const slots = SLOTS.map(([a, b]) => box(X(a), X(b), FIRST[0], 26.9));
  ashlar(h, 'cut', -H, X(FRAME[0]), SHOP, COPING - 0.08, [slots[0]], { c: 0.594, l: 0, d: 0.007, joint: JOINT });
  ashlar(h, 'cut', X(FRAME[1]), H, SHOP, COPING - 0.08, [slots[1]], { c: 0.594, l: 0, d: 0.007, joint: JOINT });
  h.add('cut', M.face(box(X(FRAME[0]), X(FRAME[1]), FRAME[2] - 0.1, COPING - 0.08), { z: 0, blocks: 0 }));
  h.put('metal', 0x8f9294, stone(-H, H, COPING - 0.08, COPING, -0.42, 0.03, { bevel: 0 }));
  slots.forEach((o, side) => {
    const [x0, x1] = [o[0][0], o[1][0]],
      floors = [FIRST[0], ...ROWS.map(r => r[0]).reverse()],
      bars = floors.flatMap((y, i) => (i ? [y - 0.55, y + 0.62] : []));
    h.add('cut', M.sides(o, 0, -0.14, { inside: true, blocks: 0 }));
    if (h.far) {
      h.glass(0x9fb0b8, M.face(o, { z: -0.1, blocks: 0 }));
      return;
    }
    casement(h, o, { z: -0.07, frame: { slot: 'matte', hex: STEEL, w: 0.05, d: 0.05 }, rails: bars, room: 1.6, glass: 0x9fb0b8 });
    floors.slice(1).forEach((y, i) => {
      h.put('matte', 0x2b333d, plate(box(x0 + 0.03, x1 - 0.03, y - 0.55, y + 0.62), -0.17, 0.02));
      const row = ROWS.length - 1 - i,
        part = row === 1 ? (side ? 0.9 : 0.38) : row === 2 ? 0.3 : 0;
      if (part) blind(h, x0, x1, y + 0.62, Math.min(26.85, y + 2.6), part, -0.2);
    });
  });
}

/** A roller blind let down over `part` of a window. */
function blind(h, x0, x1, y0, y1, part, z) {
  h.put('cloth', 0xdfe5e6, M.face(box(x0 + 0.05, x1 - 0.05, y1 - (y1 - y0) * part, y1 - 0.04), { z, blocks: 0 }));
}

/** A pier between two windows, cut as a wedge: one edge stands at the front of the grid and the face runs back to the glass on the other side. */
function wedge(h, a, b, y0, y1, left) {
  const front = left ? a : b,
    deep = left ? b : a,
    nose = left ? a + 0.07 : b - 0.07;
  h.add('cut', M.prism([[X(front), GRID], [X(nose), GRID], [X(deep), 0.08], [X(deep), 0], [X(front), 0]], y0, y1, { blocks: 0 }));
}

/** The frame of the grid, the bands that run through and those that stay behind the piers. */
function grid(h) {
  const [l, r, top] = FRAME,
    x0 = COLS[0],
    x1 = COLS[8] + WIDE;
  h.add('cut', block(l, x0, FIRST[0], top, 0, GRID), block(x1, r, FIRST[0], top, 0, GRID), block(x0, x1, ROWS[0][1], top, 0, GRID));
  for (const [y0, y1] of [
    [ROWS[1][1], ROWS[0][0]],
    [ROWS[3][1], ROWS[2][0]],
    [FIRST[1], ROWS[5][0]],
  ])
    h.add('cut', block(x0, x1, y0, y1, 0, GRID));
  for (const [y0, y1] of [
    [ROWS[2][1], ROWS[1][0]],
    [ROWS[4][1], ROWS[3][0]],
    [ROWS[5][1], ROWS[4][0]],
  ])
    h.add('cut', block(x0, x1, y0, y1, 0, INNER));
  h.add('cut', block(OPEN[0], OPEN[1], SHOP, FIRST[0], -0.4, GRID));
  for (let i = 0; i < 8; i++) {
    const a = COLS[i] + WIDE,
      b = COLS[i + 1];
    wedge(h, a, b, ROWS[0][0], ROWS[0][1], true);
    wedge(h, a, b, ROWS[2][0], ROWS[1][1], false);
    wedge(h, a, b, ROWS[5][0], ROWS[3][1], true);
  }
  for (const [, last] of GROUPS.slice(0, -1)) wedge(h, COLS[last] + WIDE, COLS[last + 1], FIRST[0], FIRST[1], false);
  if (h.far) return;
  const lines = [];
  for (let y = FIRST[0] + 0.594; y < top; y += 0.594) lines.push([[X(l), y], [X(x0), y]], [[X(x1), y], [X(r), y]]);
  for (const [y0, y1] of [[ROWS[0][1], top], [ROWS[1][1], ROWS[0][0]], [ROWS[3][1], ROWS[2][0]], [FIRST[1], ROWS[5][0]], [SHOP, FIRST[0]]])
    for (let i = 0; i < 8; i++) lines.push([[X(COLS[i] + WIDE + 0.41), y0], [X(COLS[i] + WIDE + 0.41), y1]]);
  h.put('plain', JOINT, wire(lines, { w: 0.007, d: 0.002, z: GRID + 0.004 }));
}

/** A long lamp under the ceiling of an office, seen slanting through the glass. room: the middle of the wall behind, with which it goes on and off. */
function lamps(h, x, y, room) {
  const lamp = stone(x - 0.03, x + 0.03, y, y + 0.03, -1.9, -0.5, { bevel: 0 });
  lamp.userData.room = room;
  h.put('occupied', 0xe9eef0, lamp);
}

function offices(h) {
  ROWS.forEach(([y0, y1], row) =>
    COLS.forEach((c, i) => {
      const [a, b] = [X(c), X(c + WIDE)];
      const room = casement(h, box(a, b, y0, y1), { z: GLASS, frame: { slot: 'matte', hex: STEEL, w: 0.05, d: 0.05 }, room: 2.6, glass: 0x9fb0b8, lamp: 0x55524a });
      if (h.far) return;
      const part = BLINDS[row][i];
      if (part) blind(h, a, b, y0, y1, part, GLASS - 0.1);
      lamps(h, a + 0.42, y1 - 0.12, room);
    }),
  );
}

/** The first floor: one, two, three, two and one column wide windows. */
function first(h) {
  const [y0, y1] = FIRST;
  GROUPS.forEach(([p, q], i) => {
    const [a, b] = [X(COLS[p]), X(COLS[q] + WIDE)],
      n = q - p + 1,
      posts = Array.from({ length: n - 1 }, (_, j) => a + ((b - a) * (j + 1)) / n);
    const room = casement(h, box(a, b, y0, y1), { z: GLASS, frame: { slot: 'matte', hex: STEEL, w: 0.06, d: 0.06 }, posts, room: 4.5, glass: 0x8fa09f, lamp: 0x4b463c });
    if (!h.far) for (let j = 0; j < n; j++) lamps(h, a + ((b - a) * (j + 0.5)) / n, y1 - 0.14, room);
  });
}

/** Piers and ends of the ground floor. The five openings between them belong to the shops. */
function ground(h) {
  for (const x of PIERS) h.add('cut', block(x - HALF, x + HALF, -0.6, SHOP, -0.4, GRID));
  for (const [a, b] of [[0, OPEN[0]], [OPEN[1], W]]) h.add('cut', block(a, b, -0.6, SHOP, -0.4, 0));
  if (h.far) return;
  const lines = [];
  for (const y of [1.18, 2.36, 3.54]) for (const x of PIERS) lines.push([[X(x - HALF), y], [X(x + HALF), y]]);
  h.put('plain', JOINT, wire(lines, { w: 0.007, d: 0.002, z: GRID + 0.004 }));
}

/** The storey behind the terrace: a wall of glass under a band of dark metal with upright fins, and a second band further back. */
function attic(h) {
  const z = -2.6,
    [a, b] = [-H + 0.1, X(21.6)],
    back = X(1.3),
    foot = 29.85,
    top = 31.9,
    fins = [];
  h.put('matte', PANEL, plate(box(a, b, foot, top), z - 0.1, 0.1), M.face(box(back, H - 0.05, 30.9, 35.2), { z: -6.1, blocks: 0 }));
  h.put('matte', FIN, stone(a, b, top, top + 0.06, z - 0.3, z + 0.05, { bevel: 0 }), stone(back, H - 0.05, 35.2, 35.26, -6.3, -6.05, { bevel: 0 }), stone(a, b, foot - 0.12, foot, z - 0.14, z + 0.04, { bevel: 0 }));
  for (let x = a + 0.05, i = 0; x < b; x += [1.25, 0.72, 1.12, 1.36, 0.78, 1.2][i++ % 6]) fins.push(stone(x, x + 0.06, foot, top, z, z + 0.14, { bevel: 0 }));
  for (let x = back; x < H - 0.1; x += 1.2) fins.push(stone(x, x + 0.05, 30.95, 35.2, -6.1, -5.98, { bevel: 0 }));
  h.put('matte', FIN, fins);
  const slope = [[-0.42, TERRACE], [-0.42, COPING], [z, 29.1], [z, TERRACE]].map(([u, v]) => [-u, v]);
  h.add('cut', M.put(M.slab(slope, 0.2, { blocks: 0, back: true }), { rot: [0, M.PI / 2, 0], at: [-H + 0.22, 0, 0] }));
  const panes = 6,
    w = (b - a) / panes;
  for (let i = 0; i < panes; i++) {
    const [p, q] = [a + i * w, a + (i + 1) * w - 0.5];
    h.put('matte', FIN, stone(q, a + (i + 1) * w, TERRACE, foot - 0.12, z - 0.25, z - 0.02, { bevel: 0 }));
    casement(h, box(p, q, TERRACE, foot - 0.12), { z: z - 0.08, frame: { slot: 'matte', hex: STEEL, w: 0.06, d: 0.06 }, posts: [p + (q - p) * 0.55], room: 2.4, glass: 0x9fb0b8 });
  }
  h.add('cut', stone(X(21.6), H, TERRACE, 30.25, -2.6, -0.42, { bevel: 0 }));
  h.put('timber', 0xb89a72, M.put(M.face([[-H, 0.36], [X(21.6), 0.36], [X(21.6), 2.68], [-H, 2.68]], { blocks: 0 }), { rot: [-M.PI / 2, 0, 0], at: [0, TERRACE, 0] }));
  h.add('cut', M.put(M.face(box(-H, H, TERRACE, COPING - 0.08), { z: 0, blocks: 0 }), { rot: [0, M.PI, 0], at: [0, 0, -0.38] }));
  if (h.near) for (const x of [4.6, 7.2, 9.8, 12.4, 15]) h.put('matte', 0xe8e9e6, stone(X(x), X(x) + 0.7, TERRACE + 0.72, TERRACE + 0.75, -1.1, -0.5, { bevel: 0 }), stone(X(x) + 0.32, X(x) + 0.38, TERRACE, TERRACE + 0.72, -0.83, -0.77, { bevel: 0 }));
}

/** Party walls beside the front terraces; behind them the stepped roofs. */
function body(h) {
  const side = (x, z0, z1, y0, y1) => h.add('back', x < 0 ? M.surface([[[x, y0, z1], [x, y0, z0]], [[x, y1, z1], [x, y1, z0]]]) : M.surface([[[x, y0, z0], [x, y0, z1]], [[x, y1, z0], [x, y1, z1]]]));
  for (const x of [-H, H]) {
    side(x, 0, -2.6, -0.6, COPING - 0.08);
    side(x, -2.6, -6.15, -0.6, 31.9);
  }
  roofscape(h, ROOFS[17]);
}
