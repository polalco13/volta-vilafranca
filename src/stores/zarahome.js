import { AXES, GROUND, OPENINGS, PAVILION, SIDES, STEP, outline } from '../passeig/corner_plan.js';
import { FRONTS } from '../passeig/houses.js';
import { letters } from '../passeig/letters.js';
import { dimmed } from '../passeig/room.js';
import { shop } from './_shop.js';

const SITE = FRONTS[30],
  W = SITE.width,
  TOP = 4.45,
  /** Upper edge of the glass, under the sign band and the awning. */
  HEAD = 3.76,
  FRAME = 0x2b2725,
  BAND = 0x1f1c1a,
  AWNING = 0x33353d,
  OAK = 0xc7a273,
  LINEN = 0xe4dccb,
  CLAY = [0xe9e3d6, 0xc9b79c, 0x9c7a5b, 0x6e7466, 0xd8cdb9, 0x4c4a46, 0xb88d6a, 0xf3efe6];

export const meta = {
  id: 'zarahome',
  name: 'Zara Home',
  names: [/^zara home/i],
  on: 'landmark',
  at: [[...SITE.at, SITE.face]],
  width: [W, W],
  height: TOP,
  floors: 1,
  source: 'Ground-floor census of Barcelona 2024 (one shop in this plot, Zara Home, visited 16 February 2023) and OpenStreetMap (seen again 22 December 2026). Openings, bands and letters: Commons, 1 January 2016. Charcoal awnings, plain bands over the windows, lit sign over the entrance and the dark door on Carrer de la Diputació: Mapillary, 23 August 2025. No photograph of the front in September 2024 was found. The goods are typical of the brand, not observed.',
};

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W, H: TOP }, 'zarahome'),
    { far, add } = s,
    { box, cyl, rod, put, hash } = k,
    { diputacio, west, corner, east, gracia } = SIDES;
  /** Puts what is drawn on one front in its place. up: height of the floor it stands on. */
  const front = (side, out, up = 0) => {
    const [x, z] = side.to(0, out),
      place = { at: [x, up, z], rot: [0, side.turn, 0] };
    return {
      add: (slot, ...list) => add(slot, put(list.flat(9).filter(Boolean), place)),
      room: (...list) => s.room(put(dimmed(list, { light: 0.7, deep: 0.42, from: -0.5, to: -7 }), place)),
      sign: (x, y, z, h) => {
        if (far) return s.text('ZARA HOME', { x: side.to(x, out + z)[0], y, z: side.to(x, out + z)[1], h, hex: '#ffffff', weight: 500, gap: 0.28, glow: 1, turn: side.turn });
        add('glow', put(put(letters(k, 'ZARA HOME', { h, d: 0.025, hex: 0xf5f3ee, weight: 500, track: 0.36, px: 620, font: "'Avenir Next', Futura, 'Helvetica Neue', sans-serif" }).shapes, { at: [x, y - h / 2, z], scale: [1.14, 1, 1] }), place));
      },
    };
  };

  /** A shop window: dark band above, one pane in a thin frame, the display behind. */
  const pane = (side, out, [a, b, foot, top], shade) => {
    const f = front(side, out),
      x = (a + b) / 2,
      w = b - a,
      z = -0.42;
    f.add('matte', box(w, top - HEAD, 0.06, BAND, x, (top + HEAD) / 2, z + 0.05));
    f.add('paint', box(w, 0.06, 0.16, FRAME, x, HEAD, z + 0.06), box(w, 0.07, 0.12, FRAME, x, foot + 0.035, z), box(0.06, HEAD - foot, 0.12, FRAME, a + 0.03, (foot + HEAD) / 2, z), box(0.06, HEAD - foot, 0.12, FRAME, b - 0.03, (foot + HEAD) / 2, z));
    f.add('clear', k.paint(new k.THREE.PlaneGeometry(w - 0.1, HEAD - foot - 0.1), 0xb9c4c2, x, (foot + HEAD) / 2, z));
    f.room(box(w, 0.06, 1.15, 0xd9d2c4, x, foot - 0.03, z - 0.62));
    if (shade) awning(f, x, w - 0.06);
    return { f, x, w, foot, z };
  };
  const awning = (f, x, w) => {
    const rise = 0.92,
      out = 1.32,
      long = Math.hypot(rise, out),
      y = HEAD + 0.06,
      z = -0.3;
    f.add('cloth', box(w, 0.012, long, AWNING, x, y - rise / 2, z + out / 2, Math.atan2(rise, out)));
    f.add('paint', box(w, 0.045, 0.035, 0x232428, x, y - rise, z + out));
    if (!far) for (const q of [-1, 1]) f.add('paint', rod([x + q * (w / 2 - 0.02), 2.75, -0.34], [x + q * (w / 2 - 0.02), y - rise, z + out], 0.013, 0x232428, 0.013, 5));
  };

  const vase = (x, y, z, h, hex) => put(k.lathe([[0.01, 0], [h * 0.2, 0], [h * 0.34, h * 0.34], [h * 0.26, h * 0.66], [h * 0.12, h * 0.82], [h * 0.16, h], [h * 0.13, h]], hex, far ? 6 : 12), { at: [x, y, z] }),
    frame = (x, y, z, w, h, hex) => [box(w, h, 0.02, hex, x, y + h / 2, z), box(w - 0.06, h - 0.06, 0.022, 0xf2efe8, x, y + h / 2, z + 0.002)],
    pile = (x, y, z, n, seed, w = 0.36, d = 0.3) => Array.from({ length: far ? 1 : n }, (_, i) => box(w, far ? n * 0.045 : 0.04, d, CLAY[Math.floor(hash(i, seed) * 8)], x, y + (far ? n * 0.0225 : 0.022 + i * 0.045), z)),
    table = (x, z, w, d, h = 0.78, hex = OAK, y = 0) => [box(w, 0.05, d, hex, x, y + h - 0.025, z), ...[-1, 1].flatMap(a => [-1, 1].map(b => box(0.06, h - 0.05, 0.06, hex, x + a * (w / 2 - 0.05), y + (h - 0.05) / 2, z + b * (d / 2 - 0.05))))];
  /** An oak grid full of vases, frames and folded linen, as the corner window had it. */
  const grid = (x, y, z, w, h, seed) => {
    const cols = Math.max(2, Math.round(w / 0.6)),
      rows = Math.round(h / 0.46),
      p = w / cols,
      q = h / rows,
      list = [];
    for (let i = 0; i <= cols; i++) list.push(box(0.028, h, 0.3, OAK, x - w / 2 + i * p, y + h / 2, z));
    for (let j = 0; j <= rows; j++) list.push(box(w, 0.028, 0.3, OAK, x, y + j * q, z));
    if (!far) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const cx = x - w / 2 + (i + 0.5) * p,
        cy = y + j * q + 0.015,
        kind = Math.floor(hash(i + seed, j) * 4),
        hex = CLAY[Math.floor(hash(i, j + seed) * 8)];
      if (kind === 0) list.push(frame(cx, cy, z, p * 0.5, q * 0.72, 0xb9b2a4));
      else if (kind === 1) list.push(vase(cx - p * 0.18, cy, z, q * 0.66, hex), vase(cx + p * 0.16, cy, z, q * 0.42, CLAY[(j + 3) % 8]));
      else if (kind === 2) list.push(pile(cx, cy, z, 5, i * 7 + j, p * 0.6, 0.24));
      else list.push(...[-1, 0, 1].map(v => cyl(0.055, 0.045, 0.1, hex, 10, cx + v * p * 0.26, cy + 0.05, z)));
    }
    return list;
  };

  OPENINGS.corner.forEach((hole, i) => {
    const { f, x, w, foot, z } = pane(corner, GROUND.corner, hole, false);
    if (i) f.room(grid(x, foot, z - 0.5, w - 0.2, HEAD - foot - 0.25, 5));
    else f.room(box(w - 0.1, HEAD - foot, 0.04, LINEN, x, (foot + HEAD) / 2, z - 1.15), table(x, z - 0.62, 1.7, 0.6, 0.62, OAK, foot), pile(x - 0.55, foot + 0.62, z - 0.62, 6, 11), vase(x + 0.1, foot + 0.62, z - 0.55, 0.55, 0xe9e3d6), vase(x + 0.42, foot + 0.62, z - 0.7, 0.34, 0x9c7a5b));
    if (!far) s.text('ZARA HOME', { x: corner.to(x, GROUND.corner + z + 0.01)[0], y: 2.28, z: corner.to(x, GROUND.corner + z + 0.01)[1], h: 0.1, hex: '#f4f2ec', weight: 500, gap: 0.16, turn: corner.turn });
  });
  OPENINGS.diputacio.forEach((hole, i) => {
    const { f, x, w, foot, z } = pane(diputacio, GROUND.diputacio, hole, true);
    f.room(box(w - 0.1, 2.5, 0.03, i ? LINEN : 0xcdbfa6, x, foot + 1.25, z - 1.15), table(x, z - 0.6, 1.4, 0.55, 0.5, OAK, foot), vase(x - 0.35, foot + 0.5, z - 0.6, 0.5, CLAY[i + 1]), pile(x + 0.3, foot + 0.5, z - 0.6, 5, i + 21), cyl(0.012, 0.012, 1.5, 0x4a4640, 6, x + 0.72, foot + 0.75, z - 0.85), cyl(0.13, 0.2, 0.26, 0xf1e9d8, 12, x + 0.72, foot + 1.6, z - 0.85));
    f.add('signal', cyl(0.12, 0.12, 0.01, 0xffe6bf, 10, x + 0.72, foot + 1.48, z - 0.85));
  });
  OPENINGS.gracia.forEach((hole, i) => {
    const { f, x, w, foot, z } = pane(gracia, GROUND.gracia, hole, true);
    f.room(box(w - 0.2, 0.42, 0.9, 0xe9e3d6, x, foot + 0.21, z - 0.65), box(w - 0.3, 0.12, 0.8, i ? 0xc9b79c : 0xb7bda9, x, foot + 0.48, z - 0.65), ...[-1, 1].map(q => put(box(0.6, 0.4, 0.16, i ? 0xf3efe6 : 0xd8cdb9, 0, 0, 0), { rot: [-0.35, 0, 0], at: [x + q * 0.45, foot + 0.72, z - 0.92] })), box(w - 0.1, 1.5, 0.03, LINEN, x, foot + 0.75, z - 1.16));
  });

  /** The entrances under the two narrow fronts: a deep dark band with the name, glass at the sides, the leaves slid open. */
  const door = (side, out, [a, b, , top]) => {
    const f = front(side, out),
      x = (a + b) / 2,
      w = b - a,
      z = -0.52,
      low = top - 0.58;
    f.add('matte', box(w, top - low, 0.42, BAND, x, (top + low) / 2, -0.24));
    f.add('paint', box(w, 0.12, 0.14, FRAME, x, 2.86, z), box(0.07, low, 0.14, FRAME, a + 0.035, low / 2, z), box(0.07, low, 0.14, FRAME, b - 0.035, low / 2, z));
    f.sign(x, (top + low) / 2 + 0.02, -0.02, 0.145);
    f.add('clear', k.paint(new k.THREE.PlaneGeometry(w - 0.1, low - 2.92), 0xb9c4c2, x, (low + 2.92) / 2, z));
    for (const q of [-1, 1]) {
      f.add('clear', k.paint(new k.THREE.PlaneGeometry(0.72, 2.44), 0xb9c4c2, x + q * (w / 2 - 0.44), 1.58, z));
      f.add('paint', box(0.05, 2.5, 0.06, FRAME, x + q * (w / 2 - 0.82), 1.59, z), box(0.72, 0.09, 0.06, FRAME, x + q * (w / 2 - 0.44), STEP + 0.045, z));
    }
    const r = front(side, out, STEP);
    r.room(box(w - 1.7, 0.02, 1.2, 0x3b3833, x, 0.03, -1.3));
    r.room(table(x, -3.3, 1.9, 0.95), table(x, -5.2, 1.7, 0.9));
    for (let i = 0; i < (far ? 2 : 9); i++) r.room(i % 3 ? pile(x - 0.75 + (i % 5) * 0.37, 0.78, -3.3 + (i < 5 ? 0.24 : -0.24), 2 + (i % 4), i + 40, 0.28, 0.24) : vase(x - 0.7 + (i % 5) * 0.36, 0.78, -3.3 - 0.1, 0.3 + 0.03 * i, CLAY[i % 8]));
    if (!far) for (let i = 0; i < 6; i++) r.room(vase(x - 0.65 + i * 0.26, 0.78, -5.2, 0.26 + 0.05 * (i % 3), CLAY[(i * 3) % 8]));
    f.add('signal', ...[-1.9, -3.4, -4.9].flatMap(d => [-0.8, 0.8].map(q => cyl(0.05, 0.05, 0.012, 0xfff0d8, 8, x + q, 3.6, d))));
  };
  door(west, GROUND.west, OPENINGS.west);
  door(east, GROUND.east, OPENINGS.east);

  {
    const [a, b, , top] = OPENINGS.pavilion,
      f = front(diputacio, GROUND.pavilion),
      x = (a + b) / 2,
      w = b - a;
    f.add('paint', box(w, top - 2.95, 0.08, 0x34363b, x, (top + 2.95) / 2, -0.2), box(0.07, 2.95, 0.1, FRAME, a + 0.035, 1.47, -0.2), box(0.07, 2.95, 0.1, FRAME, b - 0.035, 1.47, -0.2), box(0.06, 2.95, 0.1, FRAME, x, 1.47, -0.2), box(w, 0.1, 0.1, FRAME, x, 0.05, -0.2));
    f.add('matte', box(w, 2.9, 0.02, 0x55625f, x, 1.5, -0.25));
  }

  hall(s, k, { front, grid, table, pile, vase });
  return s.done();
}

/** The hall that joins all windows, as deep as the plot allows, with the lobby of the house in its middle. */
function hall(s, k, { front, grid, table, pile, vase }) {
  const { far, add } = s,
    { box, cyl, put, plate, hash } = k,
    { diputacio, west, corner, east, gracia } = SIDES,
    inset = Object.fromEntries(Object.entries(GROUND).map(([n, v]) => [n, v - 0.62])),
    line = outline({ ...inset, west: GROUND.west - 0.6, east: GROUND.east - 0.6 }, 0),
    edge = [diputacio.to(PAVILION + 0.4, inset.diputacio), ...line.slice(3)],
    back = [gracia.to(gracia.width - 0.15, -6.8), [-4.2, -7.4], [-11.6, -13.6], [-15.2, -18.5], diputacio.to(PAVILION + 0.4, -6)],
    floor = [...edge.slice(0, -1), gracia.to(gracia.width - 0.15, inset.gracia), ...back].map(([x, z]) => [x, -z]),
    level = (y, hex) => put(plate(floor, 0.04, hex), { rot: [-Math.PI / 2, 0, 0], at: [0, y, 0] });
  s.room(level(STEP, 0xa89a85), level(4.5, 0x8f887b));
  const sheet = (p, q, slot, hex, y = 4.5) => add(slot, put(box(Math.hypot(q[0] - p[0], q[1] - p[1]), y, 0.05, hex, 0, y / 2, 0), { at: [(p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2], rot: [0, -Math.atan2(q[1] - p[1], q[0] - p[0]), 0] }));
  for (let i = 1; i < back.length; i++) sheet(back[i], back[i - 1], 'glow', 0x5f5647);
  sheet(back.at(-1), edge[0], 'glow', 0x6a604f);
  sheet(back[0], gracia.to(gracia.width - 0.15, inset.gracia), 'glow', 0x6a604f);
  const mid = AXES.corner[1];
  for (const x of [mid - 1.45, mid + 1.45]) sheet(corner.to(x, -0.55), corner.to(x, -5.6), 'glow', 0x6a604f);

  const places = [
    [corner, 3.0, -3.2, 1],
    [corner, 12.2, -3.4, 2],
    [diputacio, 6.4, -2.9, 3],
    [diputacio, 10.0, -3.2, 4],
    [diputacio, 13.4, -3.0, 5],
    [gracia, 2.4, -3.4, 6],
    [gracia, 5.6, -3.2, 7],
  ];
  for (const [side, x, z, seed] of places) {
    const f = front(side, 0, STEP);
    f.room(table(x, z, 1.8, 0.9, 0.74, seed % 2 ? OAK : LINEN));
    for (let i = 0; i < (far ? 1 : 6); i++) f.room(hash(i, seed) < 0.5 ? pile(x - 0.65 + i * 0.26, 0.74, z + (i % 2 ? 0.2 : -0.2), 4, seed * 9 + i, 0.24, 0.26) : vase(x - 0.65 + i * 0.26, 0.74, z + (i % 2 ? 0.18 : -0.18), 0.22 + 0.3 * hash(seed, i), CLAY[(i + seed) % 8]));
    if (seed !== 3) f.room(grid(x, 0.1, z - 2.3, 2.4, 2.3, seed * 3));
    f.add('signal', ...(far ? [0] : [-0.6, 0.6]).flatMap(q => [-1.6, -3.2].map(d => cyl(0.05, 0.05, 0.012, 0xfff0d8, 8, x + q, 4.4 - STEP, d))));
  }
  if (far) return;
  for (const [side, x, z, coat, turn] of [[west, 1.7, -1.9, 0x3a4a5e, 2.8], [east, 2.7, -2.4, 0xc9b79a, 0.4], [corner, 4.3, -3.9, 0x26282d, 1.2], [diputacio, 11.4, -2.4, 0x7d5a48, 2.2], [gracia, 4.1, -2.6, 0x5c6b5a, 0.2]]) {
    const [X, Z] = side.to(x, z);
    s.person(X, Z, { y: STEP, coat, legs: 0x2d2f36, turn: turn + side.turn });
  }
}
