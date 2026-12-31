import * as M from '../monument.js';
import { front } from '../passeig/frame.js';
import { house } from '../passeig/house.js';
import { letters } from '../passeig/letters.js';
import { bar, footprint } from '../passeig/terrace.js';

/** The newspaper kiosk before the Borsa: x up the street, z = 0 its long wall on the side road, z = -DEEP its open front towards the houses. */
const SITE = front('odd', 115.6, 121.7, -21.3),
  HALF = 3.05,
  DEEP = 3.0,
  WALL = 2.58,
  ROOF = 3.0,
  POSTER = [0.78, 2.47],
  PANEL = 0x46534f,
  FRAME = 0x2b302f,
  LID = 0x35393a,
  RED = 0xb3202b,
  WHITE = 0xe9e7e1,
  GOODS = [0x8a4a3c, 0x44607a, 0xa88a52, 0xb9b3a4, 0x58705c, 0x6a3f50, 0x2a3040, 0x94684a],
  /** Posters of the long wall: from, to in x. */
  LONG = [[-2.4, -1.13], [-1.02, 0.1], [0.3, 1.44]],
  /** Turning racks of cards before the counter: x, z, height, colour of the frame. */
  RACKS = [[2.0, -4.07, 1.92, 0x7c1f2b], [1.1, -4.2, 1.85, 0x22262a], [0.25, -4.1, 1.88, 0x24507a], [-1.7, -4.0, 1.8, 0x22262a]];

export const meta = {
  id: 'quiosc_gracia',
  name: 'Newspaper kiosk before the Borsa',
  about: 'A kiosk of dark green metal under a flat roof on short posts, with racks of postcards under its red awnings.',
  kind: 'landmark',
  album: false,
  footing: false,
  reach: 60,
  at: SITE.at,
  covers: [footprint(0, -DEEP / 2, HALF * 2 + 0.6, DEEP + 0.6).map(([x, z]) => SITE.plan(x, z))],
  solid: [footprint(0, -DEEP / 2, HALF * 2, DEEP), ...RACKS.map(([x, z]) => footprint(x, z, 0.5, 0.5)), footprint(3.85, -2.2, 0.5, 0.65)].map(P => P.map(([x, z]) => SITE.plan(x, z))),
};

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, {});
  body(h);
  roof(h);
  for (const [a, b] of LONG) poster(h, k, a, b, 0);
  onEnd(h, k, -1, p => {
    poster(p, k, -0.33, 0.98, 0);
    shopwindow(p, k, -1.5, -0.4);
  });
  onEnd(h, k, 1, p => {
    poster(p, k, -1.37, -0.18, 0);
    shopwindow(p, k, -0.12, 1.25);
    p.put('matte', FRAME, bar(1.25, 1.5, 0.1, WALL, 0, 0.03));
    p.put('paint', 0xb03a2a, bar(1.45, 1.5, 1.35, WALL - 0.1, 0.03, 0.04));
  });
  counter(h, k);
  awnings(h, k);
  RACKS.forEach((r, i) => rack(h, k, ...r, i));
  if (h.near) board(h);
  return h.done();
}

/** Runs draw with an end wall as its own front: x along the wall, 0 in its middle, z outwards. side: -1 the end down the street, 1 the end up the street. */
function onEnd(h, k, side, draw) {
  const turn = list => list.flat(9).filter(Boolean).map(g => k.put(k.put(g, { rot: [0, (side * Math.PI) / 2, 0] }), { at: [side * HALF, 0, -DEEP / 2] }));
  draw({
    near: h.near,
    far: h.far,
    put: (slot, hex, ...list) => h.put(slot, hex, ...turn(list)),
    set: (slot, ...list) => h.set(slot, ...turn(list)),
    glass: (hex, ...list) => h.glass(hex, ...turn(list)),
  });
}

/** Plinth, closed walls, corner posts and the dark floor and ceiling of the room behind the counter. */
function body(h) {
  const z = -DEEP;
  h.put('matte', 0x1f2322, bar(-HALF + 0.05, HALF - 0.05, -0.1, 0.1, z + 0.05, -0.05));
  h.put('matte', PANEL, bar(-HALF, HALF, 0.1, WALL, -0.08, 0));
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-HALF, -HALF + 0.06] : [HALF - 0.06, HALF];
    h.put('matte', PANEL, bar(a, b, 0.1, WALL, s < 0 ? -1.8 : -1.36, -0.08));
    h.put('matte', FRAME, bar(a, b, 0.1, 0.32, z, s < 0 ? -1.8 : -1.36), bar(a, b, 2.4, WALL, z, s < 0 ? -1.8 : -1.36), bar(a, b, 0.32, 2.4, z, z + 0.12));
  }
  h.put('matte', FRAME, bar(-HALF, HALF, WALL - 0.03, WALL, z, 0), bar(-HALF, HALF, 0.1, 0.14, z, -0.08), bar(-HALF, HALF, 2.38, WALL, z, z + 0.1));
  for (const x of [-2.55, 1.92]) h.put('matte', FRAME, bar(x - 0.07, x + 0.07, 0.02, ROOF, 0, 0.12));
  for (const x of [-HALF + 0.06, HALF - 0.06]) for (const d of [-0.1, -1.4, z + 0.1]) h.put('matte', FRAME, bar(x - 0.04, x + 0.04, WALL, ROOF, d - 0.04, d + 0.04));
  if (h.near) for (const x of [-1.075, 0.2, 1.52]) h.put('matte', FRAME, bar(x - 0.012, x + 0.012, 0.1, WALL, 0, 0.006));
}

/** The flat roof that hovers over the box, with a thin edge and a lower middle on top. */
function roof(h) {
  h.put('matte', LID, bar(-HALF - 0.25, HALF + 0.25, ROOF, ROOF + 0.05, -DEEP - 0.35, 0.4), bar(-HALF - 0.3, HALF + 0.3, ROOF + 0.05, ROOF + 0.17, -DEEP - 0.4, 0.45));
  h.put('matte', 0x55595a, bar(-HALF + 0.4, HALF - 0.4, ROOF + 0.17, ROOF + 0.25, -DEEP + 0.4, -0.4));
  if (h.near) h.put('matte', 0x202423, bar(-HALF + 0.3, HALF - 0.3, WALL, ROOF, -DEEP + 0.5, -0.5));
}

/** A lit case with a neutral picture: a sky, a hill and a sun, and no words. */
function poster(h, k, a, b, z) {
  const [lo, hi] = POSTER,
    w = b - a;
  h.put('metal', 0x59605e, bar(a - 0.035, b + 0.035, lo - 0.035, hi + 0.035, z, z + 0.035));
  h.put('window', 0x9fb8bd, bar(a, b, lo, hi, z + 0.035, z + 0.04));
  if (h.far) return;
  const hill = (y0, y1, bow) => {
    const top = Array.from({ length: 9 }, (_, i) => [a + (w * (8 - i)) / 8, lo + y1 + Math.sin((i / 8) * 3 + bow) * 0.09]);
    return M.put(M.slab([[a, lo + y0], [b, lo + y0], ...top], 0.002, { blocks: 0 }), { at: [0, 0, z + 0.044] });
  };
  h.put('window', 0x4f7f86, hill(0.0, 0.62, 0.4));
  h.put('window', 0x2f5a5e, M.put(hill(0.0, 0.38, 2.2), { at: [0, 0, 0.003] }));
  h.put('window', 0xe6cf9a, k.put(k.cyl(0.15, 0.15, 0.003, 0xffffff, 24), { rot: [Math.PI / 2, 0, 0], at: [a + w * 0.68, hi - 0.42, z + 0.045] }));
}

/** A glazed bay with a dark frame, a few flags and prints behind the pane. */
function shopwindow(h, k, a, b) {
  h.put('matte', FRAME, bar(a, a + 0.05, 0.1, WALL, 0, 0.03), bar(b - 0.05, b, 0.1, WALL, 0, 0.03), bar(a, b, 0.1, 0.32, 0, 0.03), bar(a, b, 2.38, WALL, 0, 0.03));
  h.put('window', 0x1a2020, bar(a + 0.05, b - 0.05, 0.32, 2.38, -0.05, -0.045));
  if (h.far) return;
  const w = b - a - 0.1;
  for (let i = 0; i < 5; i++) h.put('cloth', [0x8d2230, 0x23356e][i % 2], bar(a + 0.07 + (w * i) / 5, a + 0.05 + (w * (i + 1)) / 5, 1.55, 2.3, -0.04, -0.03));
  h.put('cloth', WHITE, bar(a + w * 0.66, a + w * 0.95, 0.9, 1.4, -0.04, -0.032), bar(a + w * 0.12, a + w * 0.4, 0.42, 0.78, -0.04, -0.032));
  h.put('cloth', 0x3b7fa0, bar(a + w * 0.45, a + w * 0.62, 0.7, 1.35, -0.04, -0.031));
  h.glass(0xaebdbd, bar(a + 0.05, b - 0.05, 0.32, 2.38, 0.004, 0.01));
}

/** The open front: papers on a slope, shelves of souvenirs behind it and a lamp under the ceiling. */
function counter(h, k) {
  const z = -DEEP;
  h.put('matte', FRAME, bar(-HALF + 0.06, HALF - 0.06, 0.1, 0.55, z, z + 0.08), bar(-HALF + 0.06, HALF - 0.06, 0.86, 0.9, z + 0.02, z + 0.7));
  h.put('matte', 0x2a2521, bar(-HALF + 0.06, HALF - 0.06, 0.9, WALL, z + 1.5, z + 1.55));
  h.put('glow', 0xffe9b8, bar(-2.6, 2.6, 2.36, 2.39, z + 0.5, z + 0.58));
  if (h.far) {
    h.put('cloth', 0x7a5a48, bar(-2.9, 2.9, 0.55, 0.9, z - 0.12, z), bar(-2.8, 2.8, 1.0, 2.1, z + 1.3, z + 1.49));
    return;
  }
  const papers = [],
    n = 17;
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < n; i++) {
      const x = -2.72 + (i * 5.44) / (n - 1),
        hex = k.hash(i, row + 3) > 0.45 ? WHITE : GOODS[(i * 3 + row) % GOODS.length],
        y = 0.22 + row * 0.24,
        d = -0.34 + row * 0.13;
      papers.push([hex, k.put(k.box(0.27, 0.32, 0.018, 0xffffff), { rot: [0.42, 0, 0], at: [x, y + 0.16, z + d] })], [k.hash(i, row) > 0.5 ? 0x8a2a2a : 0x30455f, k.put(k.box(0.23, 0.07, 0.004, 0xffffff), { rot: [0.42, 0, 0], at: [x, y + 0.262, z + d - 0.054] })]);
    }
  for (const [hex, g] of papers) h.put('cloth', hex, g);
  for (let row = 0; row < 3; row++) h.put('matte', 0x23282a, bar(-2.85, 2.85, 0.19 + row * 0.24, 0.205 + row * 0.24, z - 0.42 + row * 0.13, z - 0.24 + row * 0.13));
  for (let row = 0; row < 4; row++) {
    const y = 1.0 + row * 0.34;
    h.put('timber', 0x6a5340, bar(-2.9, 2.9, y - 0.025, y, z + 1.2, z + 1.5));
    for (let i = 0; i < 26; i++) h.put('cloth', GOODS[Math.floor(k.hash(i, row + 21) * GOODS.length)], bar(-2.82 + i * 0.218, -2.65 + i * 0.218, y, y + 0.12 + k.hash(i, row + 31) * 0.15, z + 1.24, z + 1.42));
  }
  for (let i = 0; i < 18; i++) h.put('cloth', GOODS[Math.floor(k.hash(i, 51) * GOODS.length)], bar(-2.7 + i * 0.31, -2.52 + i * 0.31, 2.02 - k.hash(i, 52) * 0.15, 2.3, z + 0.3, z + 0.36));
}

/** Red canvas over the counter and a red band on an arm at each end, all with the name of the paper. */
function awnings(h, k) {
  const z = -DEEP - 0.4,
    out = z - 0.62,
    high = 2.98,
    low = 2.66,
    m = new M.Mesh({ blocks: 0 }),
    A = [-HALF, high, z],
    B = [HALF, high, z],
    C = [HALF, low, out],
    D = [-HALF, low, out];
  m.quad(A, B, C, D);
  m.quad(D, C, B, A);
  h.put('cloth', RED, m.done(), bar(-HALF, HALF, low - 0.2, low, out - 0.012, out));
  h.put('metal', 0xb9bcbb, bar(-HALF, HALF, low - 0.01, low + 0.03, out - 0.03, out + 0.02), bar(-HALF, HALF, high - 0.04, high + 0.04, z - 0.02, z + 0.06));
  for (const s of [-1, 1]) {
    const x = s * (HALF + 0.36);
    h.put('cloth', RED, bar(x - 0.03, x + 0.03, 2.75, 3.1, -4.9, -1.9));
    h.put('metal', 0xc4c6c4, bar(x - 0.035, x + 0.035, 3.1, 3.13, -4.92, -1.88), bar(x - 0.03, x + 0.03, 2.72, 2.75, -4.7, -2.4));
    h.put('matte', FRAME, bar(Math.min(x, s * HALF), Math.max(x, s * HALF), 2.8, 2.85, -2.3, -2.25), bar(Math.min(x, s * HALF), Math.max(x, s * HALF), 2.8, 2.85, -2.75, -2.7));
  }
  if (h.far) return;
  const name = (high, x) => letters(k, 'el Periódico', { h: high, d: 0.004, hex: WHITE, weight: 500, track: -0.02, align: 0 }).shapes,
    mark = high => Array.from({ length: 6 }, (_, i) => bar(-high * 1.35, -high * 0.35, i * high * 0.18, i * high * 0.18 + high * 0.1, 0, 0.004)),
    word = high => [...name(high), ...mark(high)];
  for (const s of [-1, 1])
    for (const f of [-1, 1]) {
      const x = s * (HALF + 0.36) + f * 0.031;
      h.put('cloth', WHITE, word(0.19).map(g => k.put(g, { rot: [0, (f * Math.PI) / 2, 0], at: [x, 2.83, f > 0 ? -2.75 : -3.95] })));
    }
  for (const x of [2.5, 0.35, -1.75]) h.put('cloth', WHITE, word(0.1).map(g => k.put(g, { rot: [0, Math.PI, 0], at: [x, low - 0.15, out - 0.013] })));
}

/** A turning rack: four sides of wire pockets with cards on a wheeled foot. */
function rack(h, k, x, z, tall, hex, seed) {
  const w = 0.2;
  if (h.far) {
    h.put('cloth', 0x8a7a70, bar(x - w, x + w, 0.2, tall, z - w, z + w));
    return;
  }
  h.put('matte', hex, bar(x - 0.02, x + 0.02, 0.06, tall, z - 0.02, z + 0.02), bar(x - 0.27, x + 0.27, 0.05, 0.08, z - 0.02, z + 0.02), bar(x - 0.02, x + 0.02, 0.05, 0.08, z - 0.27, z + 0.27), bar(x - w - 0.01, x + w + 0.01, tall - 0.12, tall, z - w - 0.01, z + w + 0.01), bar(x - w, x + w, 0.2, 0.225, z - w, z + w));
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) h.put('matte', hex, bar(x + a * w - 0.008, x + a * w + 0.008, 0.2, tall, z + b * w - 0.008, z + b * w + 0.008));
  const rows = 8,
    pitch = (tall - 0.4) / rows;
  for (let side = 0; side < 4; side++)
    for (let r = 0; r < rows; r++)
      for (const c of [-1, 1]) {
        const tone = GOODS[Math.floor(k.hash(side * 8 + r, seed * 7 + c) * GOODS.length)],
          at = g => k.put(k.put(g, { rot: [0, (side * Math.PI) / 2, 0] }), { at: [x, 0.27 + r * pitch, z] });
        h.put('cloth', WHITE, at(bar(c * 0.095 - 0.08, c * 0.095 + 0.08, 0, 0.13, w, w + 0.006)));
        h.put('cloth', tone, at(bar(c * 0.095 - 0.07, c * 0.095 + 0.07, 0.035, 0.12, w + 0.006, w + 0.009)));
        h.put('matte', hex, at(bar(c * 0.095 - 0.085, c * 0.095 + 0.085, 0.0, 0.012, w, w + 0.025)));
      }
}

/** The folding board beside the end up the street. */
function board(h) {
  const x = HALF + 0.8,
    z = -2.2;
  for (const s of [-1, 1]) {
    const lean = g => M.put(g, { rot: [0, 0, s * 0.2], at: [x + s * 0.11, 0, z] });
    h.put('metal', 0xb4b7b5, lean(bar(-0.012, 0.012, 0, 1.03, -0.31, -0.28)), lean(bar(-0.012, 0.012, 0, 1.03, 0.28, 0.31)), lean(bar(-0.012, 0.012, 1.0, 1.03, -0.31, 0.31)), lean(bar(-0.012, 0.012, 0.14, 0.17, -0.31, 0.31)));
    h.put('matte', 0x20262a, lean(bar(-0.006, 0.006, 0.17, 1.0, -0.28, 0.28)));
    for (let i = 0; i < 4; i++) h.put('matte', 0xcfcfc8, lean(bar(s > 0 ? 0.006 : -0.009, s > 0 ? 0.009 : -0.006, 0.86 - i * 0.14, 0.92 - i * 0.14, -0.2 + (i % 2) * 0.04, 0.2 - (i % 3) * 0.03)));
  }
}
