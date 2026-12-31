import * as M from '../monument.js';
import { hash } from '../data.js';
import { along, slabs, through } from '../passeig/cladding.js';
import { BENDS, DOOR, HALF, HEAD, LENGTH, OTHERS, PATH, SILL, SITE, STRIP, WINDOWS } from '../passeig/diesel_corner.js';
import { house } from '../passeig/house.js';
import { letters } from '../passeig/letters.js';
import { box, stone, wire } from '../passeig/parts.js';
import { roofs as roofscape } from '../passeig/roof_things.js';
import { ROOFS } from '../passeig/roofs.js';

const X = v => v - HALF,
  LOW = 7.84,
  /** Upper edges of the rows of panes, from below: a low row and a row with an opening window by turns. */
  ROWS = [9.24, 10.74, 12.43, 13.94, 15.67, 17.1, 18.75, 20.24, 21.9, 23.1, 24.67, 25.87],
  TOP = 27.3,
  SHORT = 24.1;
/** The panels of the glass front, each from its left end to its right end. Each stands a little behind the right end of the one before. */
const PANELS = (() => {
  const list = [[0.02, -0.23, 3.5, -0.25], [3.42, -0.7, 6.6, -2.05], [6.35, -2.48, 9.1, -4.9], [8.75, -5.42, 10.6, -8.72], [10, -9.4, 10.28, -13.2]];
  for (let i = 1; i <= 12; i++) {
    const [, , v, z] = list.at(-1);
    list.push([v - 0.45, z - 0.08, 10.28 - 0.238 * i, -13.2 - 4.33 * i]);
  }
  return list.map((p, i) => ({ from: [X(p[0]), p[1]], to: [X(p[2]), p[3]], top: i < 12 ? TOP : SHORT }));
})();
const PLOT = [...PATH, [X(-1.2), -65.2], [X(-0.3), -30], [X(-0.02), -4.6]];

export const meta = {
  id: 'passeig_gracia_19b',
  name: 'Passeig de Gràcia 19 bis',
  about: 'An office house that turns the corner in panels of smoked glass above a round shop front of black marble.',
  kind: 'landmark',
  album: false,
  footing: false,
  reach: 60,
  at: SITE.at,
  covers: [PLOT.map(([x, z]) => SITE.plan(x, z))],
  solid: [PLOT.map(([x, z]) => SITE.plan(x, z))],
};

const STONES = {
    marble: ['marble', { color: 0x3b342e, color2: 0x292420, rough: 0.85, dirt: 0.15, wash: 0.1, far: { color: 0x2a2623 } }],
    green: ['marble', { color: 0x3b3c32, color2: 0x282a22, rough: 0.8, dirt: 0.2, wash: 0.1, far: { color: 0x2b2c25 } }],
    slats: ['wood', { color: 0x7d5a42, color2: 0x65462f, dirt: 0.1, far: { color: 0x6b4b36 } }],
    back: ['render', { color: 0xbfae93, color2: 0xa6957b, dirt: 0.5, far: { color: 0xb2a187 } }],
  },
  WHITE = 0xc9ced2;

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, STONES);
  base(k, through(h, along(PATH, h.near ? 0.45 : 1.6)));
  premises(k, through(h, along(PATH, 1.2)));
  PANELS.forEach((p, i) => panel(h, p, i));
  soffit(h);
  signs(k, h);
  body(h);
  return h.done();
}

/** The shop front, drawn flat: plinth, piers with pairs of Ionic pilasters, entablature, a plain band for the name, a long window and the band above it. */
function base(k, h) {
  const { near } = h,
    windows = WINDOWS.map(([a, b]) => box(a, b, SILL, HEAD)),
    door = box(DOOR[0], DOOR[1], -0.6, HEAD),
    others = Object.values(OTHERS).map(([a, b]) => box(a, b, -0.6, 4.7)),
    [c, d] = [STRIP.corner, STRIP.side],
    strips = [box(0.3, c[1], c[2], c[3]), ...[[16.9, 19.2], [19.9, 24.7], [25.4, 28.9], [29.6, 32.6]].map(([a, b]) => box(a, b, d[2], d[3]))],
    holes = [...windows, ...strips],
    tone = (x, y, r) => 0x10101 * Math.round(205 + 50 * r);
  for (const [y0, y1, c, l] of [[-0.6, 4.5, 1.7, 0.78], [4.5, 6.26, 1.76, 0.96], [6.26, LOW + 0.05, 1.63, 0.96]]) slabs(h, 'marble', 0, LENGTH, y0, y1, [door, ...others, ...holes], { c, l, d: 0.009, joint: 0x0e0d0d, tone, seed: y0 + 2 });
  for (const [a, b, z, y] of [[BENDS[0], OTHERS.corner[0], -0.45, 4.6], [OTHERS.corner[0], OTHERS.second[1], -0.75, 4.6], [OTHERS.fourth[0], OTHERS.fourth[1], -0.75, 4.6]]) h.put('matte', 0x2a2826, M.face(box(a, b, -0.6, y), { z, blocks: 0 }));
  for (const o of [...holes, door, ...others]) h.add('marble', M.sides(o, 0, -0.32, { inside: true, blocks: 0 }));
  for (const [a, b] of [[0, DOOR[0]], [DOOR[1], BENDS[0]], [BENDS[0], OTHERS.corner[0]]]) h.add('marble', stone(a, b, -0.6, SILL - 0.06, -0.01, 0.07, { bevel: 0 }));
  const end = OTHERS.corner[0] - 0.4,
    level = (y0, y1, out) => h.add('marble', [[0, BENDS[0]], [BENDS[0], end]].map(([a, b]) => stone(a, b, y0, y1, -0.01, out, { bevel: 0 })));
  level(4.06, 4.12, 0.035);
  level(4.2, 4.28, 0.05);
  level(4.72, 4.78, 0.06);
  level(4.78, 4.86, 0.11);
  level(4.86, 4.92, 0.16);
  for (const s of [1.0, 1.52, 5.5, 5.98, 15.42, 15.94, 18.7, 19.3, 23.3, 23.9, 28.2, 28.8]) pilaster(h, s, 0.4);
  if (!near) return;
  for (const s of [1.46, 5.95]) h.add('marble', M.put(M.rosette(0.075, { petals: 8 }), { at: [s, 4.5, 0.01] }));
  h.put('plain', 0x8f8d89, veins(end));
  h.put('matte', 0x232527, M.face(box(0.3, 0.98, c[2], c[3]), { z: -0.115, blocks: 0 }));
  h.put('metal', 0xbfc3c4, stone(0.3, 0.98, c[2], c[2] + 0.03, -0.1, -0.02, { bevel: 0 }), wire([[[0.32, c[2]], [0.32, c[3]], [0.96, c[3]], [0.96, c[2]], [0.32, c[2]]]], { w: 0.05, d: 0.04, z: -0.05 }));
  for (let i = 0; i < 11; i++) h.put('metal', 0xaeb2b3, M.put(M.face(box(0.34, 0.94, 0, 0.05), { blocks: 0 }), { rot: [-0.5, 0, 0], at: [0, c[2] + 0.02 + i * 0.048, -0.08] }));
}

/** A fluted pilaster of green marble with an Ionic capital, w wide. */
function pilaster(h, x, w) {
  h.add('marble', stone(x - 0.03, x + w + 0.03, SILL - 0.06, 0.72, -0.01, 0.085, { bevel: 0 }));
  h.add('green', stone(x, x + w, 0.72, 3.84, -0.01, 0.05, { bevel: 0 }));
  if (h.far) return;
  h.add('green', stone(x - 0.03, x + w + 0.03, 0.72, 0.79, 0, 0.085, { bevel: 0.008 }), stone(x - 0.015, x + w + 0.015, 0.79, 0.85, 0, 0.07, { bevel: 0.008 }));
  h.put('plain', 0x23281f, wire([0.14, 0.32, 0.5, 0.68, 0.86].map(q => [[x + q * w, 0.92], [x + q * w, 3.72]]), { w: 0.018, d: 0, z: 0.052 }));
  h.add('green', stone(x - 0.03, x + w + 0.03, 3.98, 4.04, 0, 0.09, { bevel: 0.006 }), stone(x, x + w, 3.84, 3.98, 0, 0.07, { bevel: 0 }));
  for (const s of [-1, 1]) h.add('green', M.put(M.volute(0.075, 0.03, { turns: 1.6, n: 18, side: s }), { at: [x + w / 2 + s * (w / 2 - 0.03), 3.9, 0.075] }));
}

/** Pale veins in the black marble. */
function veins(end) {
  const lines = [];
  for (let i = 0; i < 700; i++) {
    let [x, y] = [hash(i, 3) * end, [0.5, 4.4, 4.98, 6.6][i % 4] + hash(i, 5) * [3.2, 0.25, 0.9, 1.0][i % 4]];
    const way = -0.5 + hash(i, 7) * 1.9,
      line = [[x, y]],
      parts = 3 + Math.floor(hash(i, 9) ** 2 * 9);
    for (let j = 0; j < parts; j++) {
      const turn = way + (hash(i, 11 + j) - 0.5) * 1.5,
        step = 0.06 + 0.1 * hash(i, 31 + j);
      x += Math.cos(turn) * step;
      y += Math.sin(turn) * step;
      line.push([x, y]);
    }
    const clear = ([a, b]) => a < end && b < LOW && ![...WINDOWS, DOOR].some(([p, q]) => a > p - 0.02 && a < q + 0.02 && b < HEAD + 0.02) && !(b > 5.96 && b < 6.56 && a < 16.4) && !(b > 6.1 && a > 16.8);
    if (line.every(clear)) lines.push(line);
  }
  return [0.005, 0.009].map((w, i) => wire(lines.filter((_, j) => j % 3 === 0 === (i === 1)), { w, d: 0, z: 0.003 }));
}

/** The other premises on Carrer de la Diputació: DHL at the far end, an ice-cream shop in the middle and three shutters. */
function premises(k, h) {
  const shutter = ([a, b]) => {
      const rows = [],
        n = h.near ? 22 : 1;
      rows.push([[a, -0.6, -0.25], [b, -0.6, -0.25]]);
      for (let i = 0; i < n; i++) rows.push([[a, 0.1 + (4.2 * i) / n, -0.25], [b, 0.1 + (4.2 * i) / n, -0.25]], [[a, 0.1 + (4.2 * (i + 0.5)) / n, -0.22], [b, 0.1 + (4.2 * (i + 0.5)) / n, -0.22]]);
      rows.push([[a, 4.3, -0.25], [b, 4.3, -0.25]]);
      h.put('matte', 0xa9abaa, M.surface(rows, { crease: 12 }));
      h.put('matte', 0x55585a, stone(a, b, 4.3, 4.7, -0.3, -0.12, { bevel: 0 }));
    },
    shopfront = ([a, b], frame, bars) => {
      h.glass(0x9aa7a6, M.face(box(a, b, 0.05, 3.9), { z: -0.2, blocks: 0 }));
      h.put('paint', frame, wire([[[a + 0.04, 0.1], [a + 0.04, 3.86], [b - 0.04, 3.86], [b - 0.04, 0.1], [a + 0.04, 0.1]], ...bars.map(x => [[x, 0.1], [x, 3.86]])], { w: 0.08, d: 0.06, z: -0.17 }));
      h.put('matte', 0x3d3b38, stone(a, b, -0.6, 0.08, -0.4, -0.13, { bevel: 0 }));
      h.put('matte', 0x5c5850, M.face(box(a, b, 0.02, 3.9), { z: -2.4, blocks: 0 }));
      h.put('glow', 0x8f846c, stone(a + 0.3, b - 0.3, 3.7, 3.76, -2.2, -0.6, { bevel: 0 }));
    },
    word = (text, x, y, size, hex, o) => h.put('plain', hex, k.put(letters(k, text, { h: size, d: 0.02, hex, ...o }).shapes, { at: [x, y, 0.02] }));
  for (const o of [OTHERS.corner, OTHERS.second, OTHERS.fourth]) shutter(o);
  const [a, b] = OTHERS.dhl,
    [c, d] = OTHERS.cream;
  shopfront(OTHERS.dhl, 0x3a3d3f, [a + 1.1, a + 2.6]);
  h.put('paint', 0xf2bd0c, stone(a, b, 3.9, 4.7, -0.2, 0, { bevel: 0 }), stone(a, a + 1.05, 0.1, 3.9, -0.16, -0.1, { bevel: 0 }));
  shopfront(OTHERS.cream, 0xe8e4da, [c + 1.7, c + 3.4]);
  h.put('paint', 0xe9e6de, stone(c, d, 3.9, 4.7, -0.2, 0, { bevel: 0 }));
  if (h.far) return;
  word('DHL', (a + b) / 2, 4.08, 0.42, 0xc4161c, { weight: 900 });
  word('Hi Cream', (c + d) / 2, 4.12, 0.32, 0x3b3a3d, { weight: 600 });
}

/** Both sides and the ceiling of the dark space behind a panel, w wide, up to `top`. */
function room(w, top) {
  const m = new M.Mesh({ blocks: 0 }),
    [front, back, high] = [-0.05, -1, top - 0.06];
  m.quad([0.01, LOW, front], [0.01, LOW, back], [0.01, high, back], [0.01, high, front]);
  m.quad([w - 0.01, LOW, back], [w - 0.01, LOW, front], [w - 0.01, high, front], [w - 0.01, high, back]);
  m.quad([0, high, back], [w, high, back], [w, high, front], [0, high, front]);
  return m.done();
}

/** One panel of the glass front: white aluminium posts, four panes in the low rows, an opening window between two narrow panes in the others. */
function panel(house, { from, to, top }, index) {
  const w = Math.hypot(to[0] - from[0], to[1] - from[1]),
    h = through(house, list => M.put(list.flat(9).filter(Boolean), { rot: [0, Math.atan2(from[1] - to[1], to[0] - from[0]), 0], at: [from[0], 0, from[1]] })),
    { near } = h,
    rows = [LOW, ...ROWS.filter(y => y < top - 0.4), top],
    edge = 0.14,
    q = i => edge + ((w - 2 * edge) * i) / 4,
    bar = [],
    thick = [];
  h.glass(0xa59d9c, M.face(box(0, w, LOW, top), { z: -0.03, blocks: 0 }));
  if (near) h.put('matte', 0x37333a, room(w, top));
  h.put('paint', WHITE, stone(0, edge * (index ? 0.5 : 1.7), LOW, top, -0.12, 0.03, { bevel: 0 }), stone(w - edge * 0.45, w, LOW, top, -0.1, 0.05, { bevel: 0 }), stone(0, w, LOW - 0.03, LOW + 0.06, -0.1, 0.03, { bevel: 0 }), stone(0, w, top - 0.05, top + 0.03, -0.14, 0.04, { bevel: 0 }));
  for (let j = 0; j < rows.length - 1; j++) {
    const [y0, y1] = [rows[j], rows[j + 1]],
      cap = j === rows.length - 2,
      window = j % 2 === 1 && !cap;
    if (j) bar.push([[0, y0], [w, y0]]);
    if (window) {
      bar.push([[q(1) - 0.03, y0], [q(1) - 0.03, y1]], [[q(3) + 0.03, y0], [q(3) + 0.03, y1]]);
      thick.push([[q(1) + 0.04, y0 + 0.07], [q(3) - 0.04, y0 + 0.07], [q(3) - 0.04, y1 - 0.1], [q(1) + 0.04, y1 - 0.1], [q(1) + 0.04, y0 + 0.07]]);
    } else bar.push(...[1, 2, 3].map(i => [[q(i), y0], [q(i), y1]]));
    if (!window) {
      const up = cap ? y1 : y0 + (y1 - y0) * 0.52;
      h.put('matte', cap ? 0x716b6b : 0xb3aaa7, M.face(box(0.05, w - 0.05, y0, up), { z: -0.12, blocks: 0 }));
    } else {
      if (near) h.put('occupied', 0x5d5140, M.face(box(0.05, w - 0.05, y0 - 0.6, y1), { z: -0.9, blocks: 0 }));
      if (near && hash(index, j) > 0.45) h.put('cloth', 0x857b80, M.face(box(q(1), q(3), y1 - (y1 - y0) * (0.3 + 0.7 * hash(index, j + 40)), y1), { z: -0.14, blocks: 0 }));
    }
  }
  h.put('matte', 0x312d32, M.face(box(0, w, LOW, top), { z: -1, blocks: 0 }));
  h.put('paint', WHITE, wire(bar, { w: 0.05, d: near ? 0.07 : 0, z: 0.012 }));
  if (near) h.put('paint', 0xd6dade, wire(thick, { w: 0.075, d: 0.05, z: 0.03 }));
}

/** The boarded underside of the overhang between the marble wall and the lower edge of the glass. */
function soffit(h) {
  const outer = PANELS.flatMap(p => [p.from, p.to]),
    ring = [...outer, [PATH.at(-1)[0], -65.2], ...PATH.slice(0, -1).reverse()].map(([x, z]) => [x, z]),
    lay = (P, y, down) => M.put(M.face(P.map(([x, z]) => [x, down ? z : -z]), { blocks: 0 }), { rot: [down ? M.PI / 2 : -M.PI / 2, 0, 0], at: [0, y, 0] });
  h.add('slats', lay(ring, LOW - 0.03, true));
  for (let i = 1; i < PANELS.length; i++) {
    const [a, b] = [PANELS[i - 1].to, PANELS[i].from],
      top = Math.min(PANELS[i - 1].top, PANELS[i].top);
    h.put('window', 0x4d474a, M.surface([[[a[0], LOW, a[1]], [b[0], LOW, b[1]]], [[a[0], top, a[1]], [b[0], top, b[1]]]]));
  }
}

/** The name of the shop in white letters round the corner, the office sign, and what hangs on the glass. */
function signs(k, h) {
  const bend = through(h, along(PATH, 0.3)),
    text = letters(k, 'DIESEL', { h: 0.43, d: 0.07, hex: 0xf4f1e8, font: "'Eurostile Extended', 'Microgramma', 'Helvetica Neue', Arial, sans-serif", weight: 800, track: 0.05, align: 0 }),
    q = 3.42 / text.width,
    put = (slot, hex, z) => bend.put(slot, hex, k.put(letters(k, 'DIESEL', { h: 0.43, d: 0.07, hex, font: "'Eurostile Extended', 'Microgramma', 'Helvetica Neue', Arial, sans-serif", weight: 800, track: 0.05, align: 0 }).shapes, { at: [4.93, 4.9, z], scale: [q, 1, 1] }));
  put('glow', 0xf4f1e8, 0.06);
  if (h.far) return;
  put('matte', 0x17181b, 0.005);
}

/** The terrace, the storeys that stand back behind it, the lower part along the side street, and the walls towards the yard. */
function body(h) {
  const lay = (P, y, tint = 0xcfc4b2) => h.add('back', M.put(M.face(P.map(([x, z]) => [x, -z]), { blocks: 0, tint }), { rot: [-M.PI / 2, 0, 0], at: [0, y, 0] })),
    fence = (P, y0, y1, name = 'back') => {
      for (let i = 1; i < P.length; i++) h.add(name, M.surface([[[P[i - 1][0], y0, P[i - 1][1]], [P[i][0], y0, P[i][1]]], [[P[i - 1][0], y1, P[i - 1][1]], [P[i][0], y1, P[i][1]]]]));
    },
    tall = PANELS.filter(p => p.top === TOP),
    rim = tall.flatMap(p => [p.from, p.to]),
    last = rim.at(-1),
    low = PANELS.filter(p => p.top === SHORT).flatMap(p => [p.from, p.to]),
    left = [[X(-0.9), last[1]], [X(-0.02), -0.25]];
  lay([...rim, ...left], TOP - 0.7, 0x8f8a86);
  lay([...low, [X(-1.2), -65.2], [X(-0.9), last[1]]], SHORT - 0.1);
  fence([[X(5.35), -65.2], [X(-1.2), -65.2], left[0], left[1]], -0.6, SHORT);
  fence([low.at(-1), [X(5.35), -65.2]], LOW, SHORT);
  fence([left[0], left[1]], SHORT, TOP + 0.2);
  fence([last, left[0]], SHORT - 0.1, TOP);
  roofscape(h, ROOFS['19b']);
  if (h.far) return;
  const inset = tall.flatMap(p => [p.from, p.to].map(([x, z]) => [x * 0.985 - 0.1, z - 0.12]));
  h.put('paint', 0x5e6663, M.rod(inset.map(([x, z]) => [x, TOP + 0.62, z]), 0.018, { n: 4 }), inset.map(([x, z]) => M.rod([[x, TOP - 0.2, z], [x, TOP + 0.62, z]], 0.02, { n: 4 })));
  for (let i = 1; i < inset.length; i++) h.glass(0x9fc4b8, M.surface([[[inset[i - 1][0], TOP, inset[i - 1][1]], [inset[i][0], TOP, inset[i][1]]], [[inset[i - 1][0], TOP + 0.58, inset[i - 1][1]], [inset[i][0], TOP + 0.58, inset[i][1]]]]));
}
