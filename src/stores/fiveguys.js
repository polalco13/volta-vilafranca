import { basket } from '../passeig/parts.js';
import { FRONTS } from '../passeig/houses.js';
import { letters } from '../passeig/letters.js';
import { ARCADE, PORTAL } from '../passeig/portals28.js';
import { dimmed } from '../passeig/room.js';
import { shop } from './_shop.js';

const SITE = FRONTS[28],
  W = SITE.width,
  /** Middles of the broad portal and of the narrow door beside it, from the middle of the front. */
  X = PORTAL.x,
  DOOR = ARCADE.axes[2],
  LEFT = 0.86,
  RIGHT = 7.25,
  TOP = 3.75,
  BACK = -12,
  GLASS = PORTAL.back - 0.12;

export const meta = {
  id: 'fiveguys',
  name: 'Five Guys',
  names: [/^five guys/i],
  on: 'landmark',
  at: [[...SITE.at, SITE.face]],
  width: [W, W],
  height: 4.3,
  floors: 1,
  source: 'Open here since 6 April 2022 (Metrópoli Abierta, 1 April 2022). Front, awnings, banner and rooms: visitors’ photographs on restaurantguru.com, 2022 to 2024; front and terrace also in a video still of 17 August 2025 (Alamy 3D94B88). The red awning is on Commons photographs of 29 September 2024.',
};

const RED = 0xc3171d,
  BLACK = 0x17181a,
  WOOD = 0x5c2415,
  OAK = 0xc08a4e,
  WHITE = 0xf2efe8,
  /** The stone under the arches in the light of the amber lamps that shine up at it, by day too. */
  SOFFIT = 0xb98338,
  /** The cloths come out of the openings below the sign: where they are fixed, how far they reach and fall. */
  AWNING = { y: 2.87, z: -0.3, out: 1.05, fall: 0.36, edge: 0.27 },
  HEAVY = "'Arial Black', 'Helvetica Neue', Helvetica, sans-serif";

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W, H: TOP }, 'fiveguys');
  portal(s);
  sideDoor(s);
  banner(s);
  room(s);
  goods(s);
  return s.done();
}

const inside = (s, ...list) => s.room(dimmed(list, { light: 0.95, deep: 0.62, from: 0, to: BACK }));

/** The broad portal: a wooden arch, the lit name on black in its head, a red awning, black glazing with the door in the middle. */
function portal(s) {
  const { far, add, k } = s,
    { box, put, plate, rod } = k,
    arch = basket({ x: X, y: PORTAL.spring, half: PORTAL.half + 0.03, rise: PORTAL.rise, haunch: PORTAL.haunch, foot: 0.02, n: 26 }),
    head = basket({ x: X, y: PORTAL.spring, half: PORTAL.half - 0.16, rise: PORTAL.rise - 0.15, haunch: PORTAL.haunch * 0.8, foot: 2.8, n: 22 }),
    hole = [[X - 1.36, 0.02], [X + 1.36, 0.02], [X + 1.36, 2.8], [X - 1.36, 2.8]],
    crown = x => Math.max(...head.slice(1).map(([a, b], i) => ((head[i][0] - x) * (a - x) <= 0 ? Math.min(b, head[i][1]) : 0)));
  add('timber', put(plate(arch.slice().reverse(), 0.09, WOOD, [hole]), { at: [0, 0, PORTAL.back + 0.02] }));
  add('paint', put(plate(head.slice().reverse(), 0.03, BLACK), { at: [0, 0, PORTAL.back + 0.09] }));
  if (!far) for (let i = 1; i < 24; i++) {
    const x = X - PORTAL.half + 0.16 + (i * (2 * PORTAL.half - 0.32)) / 24,
      top = crown(x) - 0.02;
    if (top > 2.9) add('paint', box(0.018, top - 2.82, 0.02, 0x26282b, x, (top + 2.82) / 2, PORTAL.back + 0.13));
  }
  if (far) s.text('FIVE GUYS', { x: X, y: 3.14, z: PORTAL.back + 0.24, h: 0.4, hex: '#ffffff', weight: 900, font: HEAVY, glow: 1, fit: 2.75 });
  else add('glow', put(letters(k, 'FIVE GUYS', { h: 0.4, d: 0.07, hex: 0xfbfaf6, weight: 900, font: HEAVY, track: 0.0 }).shapes, { at: [X, 2.95, PORTAL.back + 0.15], scale: [0.88, 0.95, 1] }));
  add('matte', box(3.04, 0.6, 0.92, 0x2a2a2b, X, -0.25, -0.46));

  const bar = (x, y, w, h) => add('paint', box(w, h, 0.07, BLACK, x, y, GLASS));
  for (const x of [-1.34, -0.55, 0.55, 1.34]) bar(X + x, 1.32, 0.06, 2.6);
  bar(X, 2.62, 2.72, 0.09);
  bar(X, 2.78, 2.72, 0.06);
  for (const x of [-0.945, 0.945]) bar(X + x, 0.09, 0.76, 0.12);
  for (const [x, w] of [[-0.945, 0.73], [0.945, 0.73]]) add('clear', k.paint(new k.THREE.PlaneGeometry(w, 2.45), 0xc6cfce, X + x, 1.38, GLASS));
  add('clear', k.paint(new k.THREE.PlaneGeometry(2.66, 0.1), 0x8d9594, X, 2.71, GLASS));
  for (const [x, w, z, name] of [[X, 2.74, AWNING.z, 0.125], [DOOR, 1.22, AWNING.z - 0.1, 0.125]]) {
    const { y, out, fall, edge } = AWNING,
      front = z + out;
    s.awning({ x, y, w, out, fall, edge, hex: RED, z, sides: false, text: 'FIVE GUYS', o: { h: name, hex: '#f6f2ec', weight: 900, font: HEAVY } });
    add('paint', box(w, 0.08, 0.08, 0x1d1d1f, x, y - 0.03, z));
    if (far) continue;
    for (const q of [-1, 1]) {
      const wall = [x + q * (w / 2 - 0.08), y - 0.07, z + 0.02],
        elbow = [x + q * (w / 2 - 0.42 * Math.min(1, w / 2)), y - 0.2, z + out * 0.5],
        tip = [x + q * (w / 2 - 0.08), y - fall - 0.02, front - 0.02];
      add('paint', rod(wall, elbow, 0.018, 0x1d1d1f, 0.018, 6), rod(elbow, tip, 0.016, 0x1d1d1f, 0.016, 6));
    }
  }
  for (const [x, half, spring, rise, back] of [[X, PORTAL.half, PORTAL.spring, PORTAL.rise, PORTAL.back + 0.06], [DOOR, ARCADE.r, ARCADE.spring, ARCADE.r, ARCADE.back + 0.06]]) {
    const arch = basket({ x, y: spring, half: half - 0.006, rise: rise - 0.006, haunch: x === X ? PORTAL.haunch : rise * 0.72, foot: spring, n: far ? 8 : 26 });
    add('glow', k.skin([back, -0.03].map(z => arch.map(([a, b]) => [a, b, z])), SOFFIT));
  }
  s.picture(0.62, 0.24, X + 0.92, 2.4, GLASS - 0.06, (c, w, h) => {
    c.lineWidth = h * 0.09;
    c.strokeStyle = '#ff3d2e';
    c.strokeRect(h * 0.1, h * 0.1, w - h * 0.2, h * 0.8);
    c.fillStyle = '#ffe9e2';
    c.font = `900 ${h * 0.56}px Arial`;
    c.textAlign = 'center';
    c.fillText('OPEN', w / 2, h * 0.7);
  }, { glow: 1, clear: 1, px: 200 });
}

/** The clear glass in the third arch of the house, whose wood and iron belong to the house. */
function sideDoor(s) {
  const { k, add } = s;
  add('clear', k.paint(new k.THREE.PlaneGeometry(0.9, 2.44), 0xb9c2c0, DOOR, 1.67, ARCADE.back - 0.05));
}

/** The red cloth with the name that hangs from a black bar across the pavement. */
function banner(s) {
  const { far, add, k } = s,
    { box, rod } = k,
    x = 3.12;
  add('cloth', box(0.012, 1.5, 0.62, RED, x, 3.6, 0.52));
  add('paint', rod([x, 4.36, 0.05], [x, 4.36, 0.92], 0.018, 0x1a1a1c, 0.018, 8), box(0.05, 0.12, 0.05, 0x1a1a1c, x, 4.36, 0.07));
  if (far) return;
  add('paint', k.ball(0.028, 0x1a1a1c, x, 4.36, 0.93), box(0.03, 0.03, 0.03, 0x1a1a1c, x, 2.9, 0.23));
  for (const q of [-1, 1]) for (const [t, y] of [['FIVE', 3.85], ['GUYS', 3.68]]) s.text(t, { x: x + q * 0.009, y, z: 0.52, h: 0.125, hex: '#f6f2ec', weight: 900, font: HEAVY, turn: (q * Math.PI) / 2 });
}

/** White tiles with bands of red chequers, a poster here and there. */
const tiled = (posters, seed, hash) => (c, w, h) => {
  const m = h / TOP,
    q = 0.105 * m;
  c.fillStyle = '#ece9e2';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#c3171d';
  for (const y0 of [0.32, 0.95]) for (let r = 0; r < 3; r++) for (let i = 0; i < w / q; i++) if ((i + r) % 2) c.fillRect(i * q, h - (y0 * m + (r + 1) * q), q + 0.5, q + 0.5);
  for (let i = 0; i < posters; i++) {
    const x = ((i + 0.3 + hash(i, seed) * 0.4) / posters) * w,
      pw = (0.35 + hash(i, seed + 1) * 0.35) * m,
      y = h - 2.15 * m;
    c.fillStyle = i % 3 ? '#2b2a2a' : '#c3171d';
    c.fillRect(x, y, pw, 0.42 * m);
    c.fillStyle = i % 3 ? '#e8e2d2' : '#f4efe8';
    c.fillRect(x + 0.04 * m, y + 0.05 * m, pw - 0.08 * m, 0.32 * m);
    c.fillStyle = i % 2 ? '#b9563c' : '#7a7466';
    for (let j = 0; j < 4; j++) c.fillRect(x + 0.07 * m, y + (0.09 + j * 0.065) * m, (pw - 0.14 * m) * (0.5 + 0.5 * hash(j, i + seed)), 0.025 * m);
  }
};

/** Grey floor, black ceiling with square lights, tiled walls, the name in red light on the back wall. */
function room(s) {
  const { far, add, k } = s,
    { box, hash } = k,
    w = RIGHT - LEFT,
    mid = (LEFT + RIGHT) / 2,
    front = -0.75,
    deep = front - BACK,
    zm = (front + BACK) / 2;
  inside(s, box(w, 0.03, deep, 0x7b7a76, mid, 0, zm), box(w, 0.03, deep, 0x1c1c1e, mid, TOP, zm), box(0.9, TOP, 0.05, WHITE, 3.35, TOP / 2, front - 0.02));
  const o = { room: 0.55, px: 44 };
  s.picture(deep, TOP, LEFT, TOP / 2, zm, tiled(9, 3, hash), { ...o, turn: Math.PI / 2 });
  s.picture(deep, TOP, RIGHT, TOP / 2, zm, tiled(8, 7, hash), { ...o, turn: -Math.PI / 2 });
  s.picture(w, TOP, mid, TOP / 2, BACK, tiled(5, 12, hash), o);
  for (let i = 0; i < (far ? 2 : 5); i++) for (const x of [2.2, 4.4, 6.4]) add('signal', box(0.58, 0.012, 0.58, 0xf6f4ee, x, TOP - 0.03, -1.9 - i * (far ? 4.5 : 2.1)));
  if (far) return;
  s.text('FIVE GUYS', { x: 2.7, y: 2.75, z: BACK + 0.06, h: 0.34, hex: '#ff2f24', weight: 900, font: HEAVY, glow: 1 });
  inside(s, k.rod([6.75, 3.35, -0.9], [6.75, 3.35, BACK], 0.2, RED, 0.2, 14));
  for (const [x, z, hex] of [[1.7, -2.4, RED], [2.9, -3.6, 0xf1e9d6], [1.7, -4.9, 0xf1e9d6], [2.9, -6.4, RED], [5.2, -2.3, 0xf1e9d6], [4.2, -3.4, RED], [6.1, -3.6, RED]]) s.hang(x, z, 2.72, { top: TOP - 0.04, r: 0.17, hex: 0xffe3b8, shade: hex });
}

/** The counter with its red top and chequered front, staff, menu boards; sacks of potatoes behind the glass; wooden tables. */
function goods(s) {
  const { far, k } = s,
    { box, hash, rod } = k,
    z = -5.6,
    x0 = 3.7,
    x1 = RIGHT - 0.1,
    c = (x0 + x1) / 2,
    w = x1 - x0;
  inside(s, box(w, 1.0, 0.6, WHITE, c, 0.5, z), box(w + 0.08, 0.05, 0.72, RED, c, 1.03, z));
  s.picture(w, 0.98, c, 0.5, z + 0.305, (g, W2, H2) => {
    const q = H2 / 8;
    g.fillStyle = '#f0ede6';
    g.fillRect(0, 0, W2, H2);
    g.fillStyle = '#c3171d';
    for (let r = 2; r < 6; r++) for (let i = 0; i < W2 / q; i++) if ((i + r) % 2) g.fillRect(i * q, r * q, q + 0.5, q + 0.5);
  }, { room: 0.6, px: 60 });
  s.picture(w, 0.62, c, 2.72, z - 0.35, (g, W2, H2) => {
    const n = 5;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i === 2 ? '#c3171d' : '#f4f1ea';
      g.fillRect((i * W2) / n + 2, 2, W2 / n - 4, H2 - 4);
      g.fillStyle = i === 2 ? '#f4f1ea' : '#c3171d';
      g.fillRect((i * W2) / n + 8, 7, W2 / n - 16, H2 * 0.16);
      g.fillStyle = i === 2 ? '#f4d9d2' : '#6b6460';
      for (let j = 0; j < 7; j++) g.fillRect((i * W2) / n + 10, H2 * (0.32 + j * 0.085), (W2 / n - 24) * (0.5 + 0.45 * hash(i, j)), H2 * 0.035);
    }
  }, { room: 0.9, px: 110 });
  inside(s, box(w, 0.9, 0.7, 0xb4b7b8, c, 2.75, z - 2.4), box(w, 1.0, 0.7, 0x9da0a2, c, 0.5, z - 2.4), box(w, 1.2, 0.04, 0xc9cbcb, c, 1.65, z - 2.75));
  for (const [x, dz, turn] of [[4.3, -0.55, 0.1], [5.4, -0.6, -0.2], [6.3, -1.7, 3.0]]) s.person(x, z + dz, { coat: RED, legs: 0x1f1f22, turn, long: false, bare: 1, apron: RED });

  const sack = (x, y, dz, i) => {
    const turn = (hash(i, 5) - 0.5) * 0.25;
    inside(s, k.put(k.body([{ at: [-0.36, 0, 0], r: [0.02, 0.1] }, { at: [-0.3, 0, 0], r: [0.085, 0.22] }, { at: [0, 0, 0], r: [0.1, 0.25] }, { at: [0.3, 0, 0], r: [0.085, 0.22] }, { at: [0.36, 0, 0], r: [0.02, 0.1] }], i % 3 ? 0xe9e4d8 : 0xdcd3c2, 8), { rot: [0, turn, 0], at: [x, y, dz] }), k.put(box(0.34, 0.012, 0.3, i % 2 ? RED : 0xb23a33, 0, 0.098, 0), { rot: [0, turn, 0], at: [x, y, dz] }), k.put(box(0.36, 0.1, 0.012, i % 2 ? 0xb23a33 : RED, 0, 0.0, 0.246), { rot: [0, turn, 0], at: [x, y, dz] }));
  };
  if (far) inside(s, box(0.95, 1.0, 0.6, 0xdcd3c2, X + 0.95, 0.55, -1.2));
  else {
    inside(s, box(1.0, 0.12, 0.7, 0x8a6a45, X + 0.94, 0.08, -1.2));
    for (let l = 0; l < 5; l++) for (let j = 0; j < 2; j++) sack(X + 0.72 + j * 0.46 + (l % 2) * 0.04, 0.25 + l * 0.185, -1.2 + (hash(l, j) - 0.5) * 0.06, l * 2 + j);
  }

  const table = (x, dz, high) => {
    const y = high ? 1.06 : 0.75;
    inside(s, box(0.75, 0.045, 0.75, OAK, x, y, dz), box(0.07, y, 0.07, 0x202022, x, y / 2, dz), box(0.42, 0.02, 0.42, 0x202022, x, 0.02, dz));
    if (far) return;
    for (const [dx, q] of high ? [[-0.55, 1], [0.55, -1]] : [[-0.62, 1], [0.62, -1]]) {
      const seat = high ? 0.74 : 0.45;
      inside(s, box(0.4, 0.035, 0.4, OAK, x + dx, seat, dz), box(0.03, high ? 0.3 : 0.4, 0.38, OAK, x + dx - q * 0.19, seat + (high ? 0.2 : 0.28), dz));
      for (const a of [-1, 1]) for (const b of [-1, 1]) inside(s, box(0.035, seat, 0.035, 0xa9753f, x + dx + a * 0.17, seat / 2, dz + b * 0.17));
    }
  };
  table(1.65, -1.6, true);
  for (const [x, dz] of [[1.7, -3.3], [1.7, -4.9], [1.7, -6.5], [1.7, -8.2], [2.95, -7.4], [2.95, -9.2]]) table(x, dz, false);
  if (far) return;
  inside(s, box(0.34, 0.5, 0.05, 0x8c1a1c, 2.05, 1.25, -2.6), rod([4.35, 0, -2.2], [4.35, 1.0, -2.2], 0.022, 0x2a2a2c, 0.022, 7), rod([4.35, 0, -3.4], [4.35, 1.0, -3.4], 0.022, 0x2a2a2c, 0.022, 7), box(0.02, 0.05, 1.2, RED, 4.35, 0.94, -2.8));
  s.person(4.95, -2.5, { coat: 0x26282d, legs: 0x2a2d35, turn: 2.9, long: true });
  s.person(5.5, -3.3, { coat: 0x4a5a78, legs: 0x32343c, turn: 3.2 });
  s.person(5.0, -4.4, { coat: 0xd8d2c4, legs: 0x3a4a66, turn: 3.0 });
  s.person(1.1, -3.3, { coat: 0x7a8c6a, legs: 0x26282d, turn: 1.6, sit: 0.47 });
  s.person(2.32, -4.9, { coat: 0xb9aa8e, legs: 0x26282d, turn: -1.6, sit: 0.47 });
}
