import { FRONTS } from '../passeig/houses.js';
import { dimmed } from '../passeig/room.js';
import { shop } from './_shop.js';

const SITE = FRONTS[20],
  W = SITE.width,
  X = v => v - W / 2,
  TOP = 3.83,
  /** The stone opening left of the house door and the white front right of it. */
  LEFT = [X(0.65), X(5.85)],
  RIGHT = [X(10.36), X(16.34)],
  BACK = -12.5;

export const meta = {
  id: 'bel',
  name: 'Bel y Cía',
  names: [/^bel$/i, /^bel y c/i],
  on: 'landmark',
  at: [[...SITE.at, SITE.face]],
  width: [W, W],
  height: TOP,
  floors: 1,
  source: 'Both fronts, awnings and windows: Commons, Passeig de Gràcia 20, 19 March 2015, 1 January 2016 and 9 March 2017, and the cadastre’s front photograph. The room: the shop’s own photograph on belycia.com (file of 3 April 2025). No photograph of the front of 2024 was found; the shop was mapped here on 18 November 2023 and gives this address still.',
};

const NAVY = 0x111830,
  WHITE = 0xe9e4d6,
  CREAM = 0xd9d2c2,
  WOOD = 0x6b3418,
  DARK = 0x2a1d15,
  GOLD = '#c8a452',
  SERIF = "'Bodoni 72', 'Didot', 'Century Schoolbook', 'Times New Roman', serif",
  FOLDED = [0x2c3a5a, 0xe7e2d6, 0xaebfd2, 0x7d8f6b, 0xc9b48c, 0xd8b7b2, 0x8a4038, 0x9fb4a0, 0x4b5a78, 0xf0ede6],
  COATS = [0x1b2136, 0x23262e, 0x5a6048, 0x7c2430, 0xc9bda3, 0x33415c, 0x3b3a36];

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W, H: TOP }, 'bel'),
    { far, add } = s,
    { box, cyl, rod, ball, plate, put, hash } = k,
    room = (...list) => s.room(dimmed(list, { light: 0.44, deep: 0.42, from: -0.3, to: BACK })),
    clear = (x0, x1, y0, y1, z) => add('clear', k.paint(new k.THREE.PlaneGeometry(x1 - x0, y1 - y0), 0xc3cccb, (x0 + x1) / 2, (y0 + y1) / 2, z)),
    pick = (list, i, j) => list[Math.floor(hash(i, j) * list.length)];

  /** A pane or low wall that stands along a slanting line on the ground. */
  const slant = (slot, x0, z0, x1, z1, y0, y1, t, hex) => {
    if (x1 < x0) [x0, z0, x1, z1] = [x1, z1, x0, z0];
    const g = box(Math.hypot(x1 - x0, z1 - z0), y1 - y0, t, hex, 0, 0, 0),
      at = { rot: [0, Math.atan2(z0 - z1, x1 - x0), 0], at: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] };
    if (slot === 'room') room(put(g, at));
    else add(slot, put(slot === 'clear' ? k.paint(new k.THREE.PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), y1 - y0), hex, 0, 0, 0) : g, at));
  };

  const awning = ([a, b], y, text) => {
    s.awning({ x: (a + b) / 2, y, w: b - a, out: 1.45, fall: y - 2.29, edge: 0.27, hex: NAVY, z: 0.05, sides: false });
    const fall = y - 2.29,
      t = Math.atan2(fall, 1.45);
    s.text('BEL', { x: text, y: y - fall * 0.64 + 0.01, z: 0.05 + 1.45 * 0.64 + 0.014, h: 0.27, hex: GOLD, font: SERIF, weight: 500, gap: 0.36, stretch: 1.75, tilt: -(Math.PI / 2 - t) });
    s.text('BEL', { x: text, y: 2.155, z: 1.525, h: 0.18, hex: GOLD, font: SERIF, weight: 600, gap: 0.42, stretch: 1.25 });
    if (far) return;
    add('metal', box(b - a, 0.09, 0.12, 0x3b3d42, (a + b) / 2, y + 0.03, 0.06), box(b - a, 0.03, 0.05, 0x141b34, (a + b) / 2, 2.29, 1.5));
    for (const x of [a + 0.25, b - 0.25]) add('metal', rod([x, y - 0.25, 0.05], [x, y - fall * 0.5 - 0.2, 0.72], 0.018, 0x8d9094, 0.018, 6), rod([x, y - fall * 0.5 - 0.2, 0.72], [x, 2.25, 1.43], 0.016, 0x8d9094, 0.016, 6));
  };
  awning([X(0.55), X(5.8)], 3.4, X(3.08));
  awning([X(10.42), X(16.4)], 3.79, X(13.5));

  /** A tailor's bust on its pole, dressed. */
  const bust = (x, z, { y = 0, coat, shirt = 0xe9ecef, tie, scarf, turn = 0 }) => {
    if (far) return room(box(0.42, 0.75, 0.22, coat, x, y + 1.15, z));
    const g = [k.body([{ at: [0, 0.78, 0], r: [0.19, 0.13] }, { at: [0, 1.0, 0], r: [0.175, 0.12] }, { at: [0, 1.28, 0], r: [0.215, 0.13] }, { at: [0, 1.42, 0], r: [0.2, 0.1] }, { at: [0, 1.5, 0], r: [0.075, 0.065] }], coat, 10), cyl(0.06, 0.065, 0.1, 0xe6dfcf, 10, 0, 1.54, 0), box(0.09, 0.2, 0.02, shirt, 0, 1.36, 0.118)];
    for (const q of [-1, 1]) g.push(rod([q * 0.2, 1.4, 0], [q * 0.255, 1.08, 0.01], 0.055, coat, 0.045, 7), rod([q * 0.255, 1.08, 0.01], [q * 0.24, 0.8, 0.04], 0.045, coat, 0.038, 7));
    if (tie) g.push(box(0.035, 0.3, 0.02, tie, 0, 1.3, 0.13));
    if (scarf) g.push(put(k.torus(0.1, 0.045, scarf), { rot: [Math.PI / 2, 0, 0], at: [0, 1.48, 0.01] }), box(0.08, 0.5, 0.03, scarf, 0.05, 1.2, 0.14), box(0.07, 0.42, 0.03, scarf, -0.04, 1.24, 0.14));
    g.push(rod([0, 0, 0], [0, 0.8, 0], 0.014, 0x9a8250, 0.014, 6), cyl(0.15, 0.17, 0.02, 0x8a7446, 14, 0, 0.01, 0));
    room(put(g, { at: [x, y, z], rot: [0, turn, 0] }));
  };
  const small = (x0, x1, y, z, n, seed) => {
    if (far) return;
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / n,
        c = pick([0x5a2f1c, 0x1f2430, 0x8d2a2c, 0xd9d2c2, 0x3f4a36, 0xb98a4a], i, seed);
      if (i % 3 === 0) for (const q of [-0.05, 0.05]) room(box(0.075, 0.05, 0.23, c, x + q, y + 0.025, z), box(0.07, 0.07, 0.1, c, x + q, y + 0.06, z - 0.07));
      else if (i % 3 === 1) room(box(0.24, 0.04, 0.18, c, x, y + 0.02, z), box(0.22, 0.035, 0.17, pick(FOLDED, i, seed + 2), x, y + 0.057, z));
      else room(cyl(0.05, 0.06, 0.1, c, 10, x, y + 0.05, z), cyl(0.03, 0.03, 0.02, 0xc8a452, 8, x, y + 0.11, z));
    }
  };

  /** Shelves of dark wood along a side wall, filled with folded shirts, with drawers below. side: -1 the left wall, 1 the right. */
  const wardrobe = (x, side, z0, z1, seed) => {
    const deep = z0 - z1,
      m = (z0 + z1) / 2,
      c = x - side * 0.2;
    room(box(0.4, 0.75, deep, WOOD, c, 0.375, m), box(0.42, 0.04, deep + 0.04, 0x7d4122, c, 0.77, m), box(0.46, 0.1, deep + 0.08, 0x5a2a13, c, 2.45, m), box(0.03, 1.65, deep, 0x4d2611, x - side * 0.02, 1.6, m));
    const bays = far ? 1 : Math.max(1, Math.round(deep / 0.75)),
      step = deep / bays;
    for (let i = 0; i <= bays; i++) room(box(0.4, 1.65, 0.04, WOOD, c, 1.6, z0 - i * step));
    for (const y of [1.12, 1.46, 1.8, 2.14]) {
      room(box(0.38, 0.025, deep, 0x7d4122, c, y, m));
      if (far) room(box(0.26, 0.2, deep * 0.9, 0x9aa3b0, c, y + 0.13, m));
    }
    if (far) return;
    for (let i = 0; i < bays; i++) {
      const z = z0 - (i + 0.5) * step;
      for (const [j, y] of [0.79, 1.13, 1.47, 1.81, 2.15].entries()) for (const q of [-0.17, 0.17]) for (let l = 0; l < 4; l++) room(box(0.28, 0.042, step * 0.38, l % 2 ? pick(FOLDED, i * 7 + j + seed, q > 0 ? 3 : 4) : pick(FOLDED, i * 7 + j + seed, q > 0 ? 5 : 6), c - side * 0.03, y + 0.025 + l * 0.046, z + q * step));
      for (const y of [0.2, 0.42, 0.63]) room(box(0.012, 0.16, step * 0.86, 0x7a3e20, c - side * 0.206, y, z), box(0.02, 0.02, 0.02, 0xb99656, c - side * 0.217, y, z));
      add('signal', box(0.02, 0.012, step * 0.8, 0xffdfae, c - side * 0.17, 2.385, z));
    }
  };
  const shell = (x0, x1, front, floor) => {
    const deep = front - BACK,
      zm = (front + BACK) / 2,
      m = (x0 + x1) / 2,
      w = x1 - x0;
    room(box(w, 0.03, deep, 0xcfc6b4, m, floor, zm), box(w, 0.03, deep, 0xefeadd, m, TOP, zm), box(0.05, TOP, deep, CREAM, x0, TOP / 2, zm), box(0.05, TOP, deep, CREAM, x1, TOP / 2, zm));
    add('glow', box(w, TOP, 0.05, 0x3b3022, m, TOP / 2, BACK), box(w - 0.3, 0.02, deep - 0.4, 0x4a4236, m, TOP - 0.03, zm));
    if (far) return;
    for (const [x, q] of [[x0 + 0.04, 1], [x1 - 0.04, -1]]) for (let z = front - 0.8; z > BACK + 0.8; z -= 1.5) for (const [y, h, d, dz] of [[3.55, 0.02, 1.1, 0], [2.72, 0.02, 1.1, 0], [3.135, 0.84, 0.02, 0.55], [3.135, 0.84, 0.02, -0.55]]) room(box(0.02, h, d, 0xb9b09c, x + q * 0.01, y, z + dz));
    room(box(w * 0.42, 2.3, 0.06, WOOD, m, 1.15, BACK + 0.1), box(w * 0.36, 1.9, 0.05, 0x2b2622, m, 1.25, BACK + 0.14));
    for (let i = 0; i < 18; i++) room(box(0.06, 0.85, 0.36, pick(COATS, i, 9), m - w * 0.16 + (i * w * 0.32) / 17, 1.5, BACK + 0.35));
    for (let i = 0; i < 4; i++) for (const q of [-0.28, 0.28]) add('signal', cyl(0.05, 0.05, 0.012, 0xfff0d6, 10, m + q * w, TOP - 0.05, front - 1 - i * 2.3));
  };
  const table = (x, z, w, d, seed) => {
    room(box(w, 0.06, d, 0x5e2b16, x, 0.88, z), box(w - 0.1, 0.09, d - 0.1, 0x4e2412, x, 0.81, z));
    for (const a of [-1, 1]) for (const b of [-1, 1]) room(box(0.055, 0.8, 0.055, 0x4e2412, x + a * (w / 2 - 0.06), 0.4, z + b * (d / 2 - 0.06)));
    if (!far) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) room(box(0.28, 0.035, 0.24, pick(FOLDED, i + seed, j), x - w / 2 + 0.22 + (i % 3) * ((w - 0.44) / 2), 0.93 + j * 0.038, z + (i < 3 ? 0.16 : -0.16)));
  };
  const chandelier = (x, y, z) => {
    if (far) return;
    room(rod([x, TOP, z], [x, y, z], 0.012, 0xa9873f, 0.012, 6), ball(0.1, 0xc19a45, x, y - 0.05, z), ball(0.045, 0xc19a45, x, y + 0.13, z), cyl(0.02, 0.05, 0.09, 0xc19a45, 8, x, y - 0.18, z));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2,
        at = (r, h) => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r];
      room(rod(at(0.05, 0.02), at(0.2, -0.1), 0.01, 0xc19a45, 0.01, 5), rod(at(0.2, -0.1), at(0.36, 0.02), 0.01, 0xc19a45, 0.01, 5), cyl(0.04, 0.02, 0.025, 0xc19a45, 8, ...at(0.36, 0.03)), cyl(0.012, 0.012, 0.09, 0xf0e6cc, 6, ...at(0.36, 0.09)));
      add('signal', ball(0.016, 0xffe2a8, ...at(0.36, 0.155)));
    }
  };

  const [a, b] = LEFT,
    top = 3.42,
    door = -2.55,
    da = X(2.55),
    db = X(4.65);
  for (const [x0, x1, xi] of [[a, X(1.9), da], [b, X(4.98), db]]) {
    const l = Math.min(x0, x1),
      r = Math.max(x0, x1),
      m = (l + r) / 2;
    add('paint', box(r - l, 0.5, 0.05, WHITE, m, 0.33, -0.33), box(r - l + 0.06, 0.06, 0.1, 0x7a4a26, m, 0.61, -0.32), box(r - l, 0.08, 0.05, 0x8c8472, m, 0.05, -0.33));
    slant('paint', x1, -0.33, xi, door, 0.08, 0.58, 0.05, WHITE);
    slant('paint', x1, -0.33, xi, door, 0.58, 0.64, 0.09, 0x7a4a26);
    clear(l, r, 0.64, top - 0.08, -0.33);
    slant('clear', x1, -0.33, xi, door, 0.64, top - 0.08, 0, 0xc3cccb);
    add('paint', box(0.05, top - 0.6, 0.06, DARK, x1, (top + 0.6) / 2, -0.33), box(r - l, 0.08, 0.06, DARK, m, top - 0.04, -0.33));
    room(put(plate([[x0, 0.33], [x1, 0.33], [xi, -door], [x0, -door]], 0.03, 0xb98f5e), { rot: [-Math.PI / 2, 0, 0], at: [0, 0.6, 0] }));
    room(box(Math.abs(xi - x0) + 0.1, top, 0.04, 0x4a3320, (xi + x0) / 2, top / 2, door + 0.04), box(0.04, top, -door - 0.3, 0x4a3320, x0, top / 2, (door - 0.3) / 2));
    const inward = Math.sign(x1 - x0);
    bust(x0 + inward * 0.42, -0.85, { y: 0.05, coat: 0x23262e, tie: 0x7c2430, turn: inward * 0.3 });
    bust(x0 + inward * 0.95, -1.05, { y: 0.05, coat: 0x5a6048, scarf: 0xe4dfd2, turn: inward * 0.5 });
    bust(x0 + inward * 0.5, -1.7, { y: 0.05, coat: 0xc9bda3, turn: inward * 0.9 });
    small(l + 0.15, r - 0.1, 0.64, -0.52, 5, 3 + x0);
    add('signal', cyl(0.05, 0.05, 0.012, 0xffe7bd, 10, x0 + inward * 0.45, top - 0.1, -0.7), cyl(0.05, 0.05, 0.012, 0xffe7bd, 10, x0 + inward * 0.75, top - 0.1, -1.4));
  }
  add('plain', box(b - a, 0.05, 2.9, 0xa49c8c, (a + b) / 2, 0.13, -1.35), box(b - a, 0.3, 0.32, 0xe2dccd, (a + b) / 2, 0.01, -0.14));
  room(box(b - a, 0.04, 2.6, 0xe9e2d2, (a + b) / 2, top + 0.02, -1.4));
  const mid = (da + db) / 2;
  for (const x of [da, mid, db]) add('timber', box(0.09, top, 0.09, DARK, x, top / 2, door));
  add('timber', box(db - da, 0.12, 0.09, DARK, mid, 2.45, door), box(db - da, 0.1, 0.09, DARK, mid, top - 0.05, door), box(db - da, 0.3, 0.06, DARK, mid, 0.2, door));
  clear(da, db, 0.35, top - 0.1, door + 0.01);
  if (!far) for (const q of [-1, 1]) add('gold', rod([mid + q * 0.09, 0.95, door + 0.09], [mid + q * 0.09, 1.35, door + 0.09], 0.014, 0xb08d45, 0.014, 6));
  shell(a - 0.3, b + 0.3, door, 0.13);
  wardrobe(a - 0.28, -1, -3.1, -7.6, 1);
  wardrobe(b + 0.28, 1, -3.1, -9.2, 5);
  table(mid - 0.75, -6.4, 1.15, 0.8, 2);
  table(mid + 0.6, -6.4, 1.15, 0.8, 6);
  bust(mid - 0.7, -6.4, { y: 0.88 - 0.72, coat: 0x23262e, scarf: 0xb4343c });
  s.rail(mid - 1.35, -8.6, 1.1, { y: 1.4, colors: COATS, long: 0.8 });
  s.rail(mid + 1.2, -9.4, 1.1, { y: 1.4, colors: COATS, long: 0.8 });
  chandelier(mid, 3.05, -4.9);
  chandelier(mid, 3.05, -8.4);
  if (!far) {
    room(cyl(0.12, 0.2, 0.42, 0x565340, 12, mid, 0.62, -4.4), cyl(0.62, 0.66, 0.24, 0x4c4a38, 20, mid, 0.36, -4.4), ball(0.05, 0x8a4a22, mid, 0.88, -4.4));
    for (let i = 0; i < 3; i++) {
      const q = 0.5 + (i / 3) * Math.PI * 2;
      room(rod([mid + Math.cos(q) * 0.12, 0.8, -4.4 + Math.sin(q) * 0.12], [mid + Math.cos(q) * 0.62, 0.62, -4.4 + Math.sin(q) * 0.62], 0.028, 0x7a4020, 0.022, 6), rod([mid + Math.cos(q) * 0.62, 0.62, -4.4 + Math.sin(q) * 0.62], [mid + Math.cos(q) * 0.62, 0.05, -4.4 + Math.sin(q) * 0.62], 0.02, 0x7a4020, 0.016, 6));
    }
    s.person(mid + 1.35, -4.9, { coat: 0x20242f, legs: 0x20242f, turn: 5.2, long: false });
    s.person(mid - 1.3, -5.2, { coat: 0x39506e, legs: 0x2a2c33, turn: 1.6 });
  }

  const [c, d] = RIGHT,
    w1 = [X(10.72), X(12.85)],
    w2 = [X(13.62), X(15.98)],
    back = -1.35,
    ga = X(12.98),
    gb = X(13.5);
  const face = -0.06;
  add('paint', box(d - c, 0.24, 0.1, WHITE, (c + d) / 2, 2.48, face), box(d - c + 0.06, 0.05, 0.17, WHITE, (c + d) / 2, 2.38, face), box(d - c, TOP - 3.44, 0.1, WHITE, (c + d) / 2, (TOP + 3.44) / 2, face));
  for (const [p, q] of [[c, w1[0]], [w2[1], d]]) {
    const m = (p + q) / 2;
    add('paint', box(q - p, TOP - 0.2, 0.12, WHITE, m, (TOP + 0.2) / 2, face));
    if (far) continue;
    add('paint', box(q - p + 0.02, 0.05, 0.16, WHITE, m, 3.5, face), box(q - p + 0.02, 0.05, 0.16, WHITE, m, 2.3, face));
    const lozenge = [[0, -0.42], [0.11, 0], [0, 0.42], [-0.11, 0]];
    lozenge.forEach((u, i) => {
      const v = lozenge[(i + 1) % 4];
      add('paint', rod([m + u[0], 2.93 + u[1], 0.008], [m + v[0], 2.93 + v[1], 0.008], 0.008, 0xb3ab98, 0.008, 4));
    });
    s.text('1842', { x: m, y: 2.93, z: 0.006, h: 0.075, hex: '#3b382f', font: SERIF, weight: 500 });
  }
  add('glass', box(w2[1] - w1[0] - 0.1, 0.72, 0.03, 0x8d9791, (w1[0] + w2[1]) / 2, 3.03, face));
  s.text('Bel y Cía', { x: (c + d) / 2, y: 3.03, z: face + 0.022, h: 0.3, hex: '#2f3a36', font: "'Snell Roundhand', 'Apple Chancery', 'Brush Script MT', cursive", weight: 700 });
  for (const [[p, q], xi] of [[w1, ga], [w2, gb]]) {
    const m = (p + q) / 2,
      edge = xi === ga ? q : p,
      wall = xi === ga ? p : q;
    add('stone', box(q - p + 0.36, 0.54, 0.16, 0x5a5148, xi === ga ? m - 0.18 : m + 0.18, -0.03, face + 0.01));
    add('paint', box(q - p, 0.5, 0.1, WHITE, m, 0.49, face), box(q - p, 0.05, 0.13, 0x9a6a38, m, 0.755, face));
    if (!far) for (const [bw, bh, bx, by] of [[q - p - 0.34, 0.012, m, 0.3], [q - p - 0.34, 0.012, m, 0.67], [0.012, 0.3, p + 0.12, 0.485], [0.012, 0.3, q - 0.12, 0.485]]) add('paint', box(bw, bh, 0.012, 0xb9b19e, bx, by, face + 0.054));
    slant('paint', edge, face, xi, back, 0.24, 0.74, 0.05, WHITE);
    slant('plain', edge, face, xi, back, 0, 0.24, 0.07, 0x5a5148);
    clear(p, q, 0.78, 2.36, face);
    slant('clear', edge, face, xi, back, 0.76, 2.36, 0, 0xc3cccb);
    add('paint', box(0.045, 1.6, 0.05, DARK, edge, 1.57, face));
    room(put(plate([[wall, 0.06], [edge, 0.06], [xi, -back], [wall, -back]], 0.03, 0xb98f5e), { rot: [-Math.PI / 2, 0, 0], at: [0, 0.74, 0] }));
    room(box(Math.abs(xi - wall), 1.66, 0.04, 0x4d2611, (wall + xi) / 2, 1.57, back + 0.04), box(0.04, 1.66, -back - 0.1, 0x4d2611, wall, 1.57, back / 2), box(0.5, 1.62, 0.04, 0xdcb76c, wall + Math.sign(xi - wall) * 0.25, 1.57, back + 0.08));
    const n = xi === ga ? [[0.72, 0x3d3a2c, 0, 0xe4d9a8], [1.45, 0x1f2230, 0x8d2a2c, 0]] : [[0.6, 0x23262e, 0x33415c, 0], [1.3, 0x7c2430, 0, 0xe9e4d6], [1.9, 0x5a6048, 0x8a4b2e, 0]];
    for (const [u, coat, tie, scarf] of n) bust(p + u, -0.75, { y: 0.04, coat, tie, scarf });
    small(p + 0.12, q - 0.15, 0.77, -0.3, 8, xi === ga ? 11 : 17);
    add('signal', ...[0.3, 0.7].map(u => cyl(0.05, 0.05, 0.012, 0xffe7bd, 10, p + (q - p) * u, 2.34, -0.55)));
    room(box(q - p, 0.03, 1.3, 0xe9e2d2, m, 2.37, back / 2));
  }
  add('plain', box(gb - ga + 0.75, 0.05, 1.4, 0xb58a55, (ga + gb) / 2, 0.03, back / 2 - 0.02), box(0.8, 0.3, 0.16, 0x5a5148, (ga + gb) / 2, -0.16, face + 0.01));
  add('timber', box(0.07, 2.4, 0.08, DARK, ga, 1.2, back), box(0.07, 2.4, 0.08, DARK, gb, 1.2, back), box(gb - ga, 0.3, 0.05, DARK, (ga + gb) / 2, 0.18, back), box(gb - ga, 0.12, 0.08, DARK, (ga + gb) / 2, 2.36, back));
  clear(ga, gb, 0.3, 2.3, back + 0.01);
  if (!far) add('gold', rod([gb - 0.09, 0.95, back + 0.08], [gb - 0.09, 1.35, back + 0.08], 0.014, 0xb08d45, 0.014, 6));
  shell(c - 0.1, d + 0.2, back, 0.045);
  wardrobe(c - 0.08, -1, -1.9, -7, 11);
  wardrobe(d + 0.18, 1, -1.9, -7, 15);
  const m2 = (c + d) / 2;
  table(m2, -4.4, 1.5, 0.9, 12);
  bust(m2 + 0.4, -4.4, { y: 0.16, coat: 0x33415c, tie: 0x8d2a2c });
  s.rail(m2 - 0.6, -7.4, 1.3, { y: 1.4, colors: COATS, long: 0.8 });
  chandelier(m2, 3.05, -3.6);
  return s.done();
}
