import { FRONTS } from '../passeig/houses.js';
import { letters } from '../passeig/letters.js';
import { dimmed, foliage } from '../passeig/room.js';
import { shop } from './_shop.js';

const SITE = FRONTS[26],
  W = SITE.width,
  /** The three arches of the house: middle and half width of the glass, 0.42 m behind the front. */
  BAYS = [
    [-2.722, 1.122],
    [0, 1.12],
    [2.722, 1.122],
  ],
  SPRING = 3.46,
  RISE = 0.54,
  TOP = SPRING + RISE,
  FLOOR = 0.2,
  GLASS = -0.42,
  DEEP = 8.4,
  BACK = GLASS - DEEP;

export const meta = {
  id: 'arket',
  name: 'Arket',
  names: [/^arket/i],
  on: 'landmark',
  at: [[...SITE.at, SITE.face]],
  width: [W, W],
  height: TOP,
  floors: 1,
  source: 'The front: Pere López Brosa, Commons, 29 September 2024 (letters, light boxes, hanging list, round sticker, figures in the window). The open door, the stair and the room: phone photographs of the opening in July 2024 at mur-arq.com. Pictures of that page tagged as made by Google’s image model were not used.',
};

const STEEL = 0x25282b,
  WHITE = 0xf3f2ec,
  PALE = 0xd8d4ca,
  GREY = 0x9a978f,
  OAK = 0xc08a4e,
  CLOTH = [0x2b3140, 0x6f7f92, 0xd9d2c3, 0x8a7358, 0x3c3a38, 0xb8c4cc, 0x5b6b52, 0xe9e5da];

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W, H: TOP }, 'arket'),
    { far, add } = s,
    { box, cyl, rod, put, hash } = k,
    room = (...list) => s.room(dimmed(list, { light: 0.52, deep: 0.24, from: GLASS, to: BACK })),
    arch = (x, half, grow = 0, n = far ? 6 : 20) => {
      const haunch = RISE * 0.78,
        R = (half * half + RISE * RISE - 2 * half * haunch) / (2 * (RISE - haunch)),
        turn = Math.atan2(half - haunch, R - RISE);
      return Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n,
          side = t < 0.5 ? -1 : 1,
          q = Math.min(t, 1 - t) * 2,
          p = q < 0.6 ? [-(half - haunch) + Math.cos(Math.PI - (Math.PI / 2 - turn) * (q / 0.6)) * (haunch + grow), Math.sin((Math.PI / 2 - turn) * (q / 0.6)) * (haunch + grow)] : [Math.cos(Math.PI / 2 + turn * (1 - (q - 0.6) / 0.4)) * (R + grow), RISE - R + Math.sin(Math.PI / 2 + turn * (1 - (q - 0.6) / 0.4)) * (R + grow)];
        return [x - side * p[0], SPRING + p[1]];
      });
    };

  for (const [n, [x, half]] of BAYS.entries()) {
    const inner = arch(x, half, -0.085),
      outer = arch(x, half, 0.02),
      frame = [[outer[0][0], FLOOR], ...outer, [outer.at(-1)[0], FLOOR], [inner.at(-1)[0], FLOOR], ...inner.slice().reverse(), [inner[0][0], FLOOR]],
      pane = [[inner[0][0], FLOOR], [inner.at(-1)[0], FLOOR], ...inner.slice().reverse()];
    add('paint', put(k.plate(frame, 0.09, STEEL), { at: [0, 0, GLASS] }));
    if (n !== 1) {
      add('paint', box(half * 2, 0.17, 0.1, STEEL, x, FLOOR + 0.085, GLASS));
      add('clear', put(k.plate(pane, 0.004, 0xb9c6c6), { at: [0, 0, GLASS] }));
      continue;
    }
    const lintel = 2.83;
    add('paint', box(half * 2, 0.27, 0.16, STEEL, x, lintel, GLASS + 0.01), box(half * 2, 0.05, 0.2, STEEL, x, lintel - 0.13, GLASS + 0.02));
    const over = [[-half + 0.05, lintel + 0.13], [half - 0.05, lintel + 0.13], ...inner.slice().reverse()];
    add('clear', put(k.plate(over, 0.004, 0xb9c6c6), { at: [0, 0, GLASS] }));
    for (const q of [-1, 1]) {
      add('paint', box(0.055, 2.5, 0.07, STEEL, q * 0.72, FLOOR + 1.25, GLASS), box(0.4, 0.09, 0.06, STEEL, q * 0.9, FLOOR + 0.05, GLASS));
      add('clear', k.paint(new k.THREE.PlaneGeometry(0.34, 2.4), 0xb9c6c6, q * 0.9, FLOOR + 1.25, GLASS));
      add('paint', box(0.04, 2.42, 0.045, STEEL, q * 0.66, FLOOR + 1.22, GLASS - 0.08), box(0.04, 2.42, 0.045, STEEL, q * 1.03, FLOOR + 1.22, GLASS - 0.08));
      add('gold', rod([q * 0.64, 0.55, GLASS - 0.02], [q * 0.64, 1.78, GLASS - 0.02], 0.014, 0xb79a62, 0.014, 7));
    }
  }
  if (!far) for (let i = 0; i < 9; i++) add('metal', put(box(1.7, 0.012, 0.016, 0x3a3d40, 0, 0, 0), { at: [0, 3.62 - i * 0.022, GLASS - 0.16 - (i % 2) * 0.03] }));

  if (far) s.text('ARKET', { x: 0, y: 3.24, z: GLASS + 0.12, h: 0.3, hex: '#ffffff', weight: 500, glow: 1 });
  else add('glow', put(letters(k, 'ARKET', { h: 0.3, d: 0.035, hex: 0xf7f6f1, weight: 500, track: 0.01 }).shapes, { at: [0, 3.09, GLASS + 0.1] }));
  add('gel', box(1.48, 0.2, 0.05, 0xaeb4b4, 0.03, 3.1, GLASS + 0.055));
  for (const x of [-0.42, 0.42]) add('metal', box(0.012, 0.75, 0.012, 0xb9bbba, x, 3.58, GLASS + 0.05));
  add('signal', box(0.24, 0.07, 0.02, 0x1d9c5a, 0.12, 3.45, GLASS - 0.5));

  for (const [x, y] of [[-3.68, 1.28], [3.62, 1.36]]) {
    s.picture(0.21, 1.4, x, y + 0.7, GLASS - 0.1, (c, w, h) => {
      c.fillStyle = '#f2f4dc';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#16181a';
      c.font = `500 ${h * 0.155}px 'Helvetica Neue', Helvetica, Arial, sans-serif`;
      c.textAlign = 'center';
      for (const [i, t] of [...'ARKET'].entries()) {
        c.fillText(t, w / 2, h * (0.155 + i * 0.2));
        if (i) c.fillRect(0, h * i * 0.2 - 1, w, 2);
      }
    }, { glow: 1, px: 220 });
    if (!far) add('paint', box(0.23, 1.42, 0.07, 0xe9ebdc, x, y + 0.7, GLASS - 0.14));
  }
  s.picture(0.56, 0.33, -1.93, 2.69, GLASS - 0.14, (c, w, h) => {
    c.fillStyle = '#f4f4ef';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#33363a';
    c.font = `400 ${h * 0.2}px 'Helvetica Neue', Helvetica, Arial, sans-serif`;
    for (const [i, t] of ['DONA', 'HOME', 'NENS', 'LLAR'].entries()) {
      c.fillText(t, w * 0.05, h * (0.2 + i * 0.25));
      if (i) c.fillRect(0, h * i * 0.25, w, 1);
    }
  }, { px: 360, glow: 0.35 });
  for (const x of [-2.15, -1.71]) add('metal', box(0.008, 0.95, 0.008, 0xb9bbba, x, 3.33, GLASS - 0.15));
  if (!far) {
    s.picture(0.58, 0.58, -2.62, 1.34, GLASS + 0.008, (c, w, h) => {
      c.fillStyle = 'rgba(226,235,238,.93)';
      c.beginPath();
      c.arc(w / 2, h / 2, w * 0.49, 0, 7);
      c.fill();
      c.fillStyle = '#2c3034';
      c.font = `500 ${h * 0.062}px 'Helvetica Neue', Helvetica, Arial, sans-serif`;
      c.textAlign = 'center';
      const ring = 'ARKET DOG COLLECTION   ARKET DOG COLLECTION   ';
      for (let i = 0; i < ring.length; i++) {
        const a = (i / ring.length) * Math.PI * 2 - Math.PI / 2;
        c.save();
        c.translate(w / 2 + Math.cos(a) * w * 0.415, h / 2 + Math.sin(a) * h * 0.415);
        c.rotate(a + Math.PI / 2);
        c.fillText(ring[i], 0, 0);
        c.restore();
      }
      c.beginPath();
      c.ellipse(w * 0.5, h * 0.68, w * 0.15, h * 0.22, 0, 0, 7);
      c.fill();
      c.fillStyle = '#c9ad86';
      c.beginPath();
      c.ellipse(w * 0.47, h * 0.42, w * 0.1, h * 0.13, 0.2, 0, 7);
      c.ellipse(w * 0.4, h * 0.45, w * 0.045, h * 0.1, 0.5, 0, 7);
      c.fill();
    }, { clear: 1, px: 420 });
    for (const x of [-2.6, 2.5]) s.text('ARKET', { x, y: 0.86, z: GLASS + 0.008, h: 0.085, hex: '#f4f5f2', weight: 500 });
    s.text('PROMOCIÓ', { x: 2.72, y: 1.14, z: GLASS + 0.008, h: 0.12, hex: '#eef2f3', weight: 400 });
    s.text('En una selecció d’articles', { x: 2.72, y: 1.0, z: GLASS + 0.008, h: 0.042, hex: '#eef2f3', weight: 400 });
  }

  const zm = (GLASS + BACK) / 2;
  room(box(W - 0.5, 0.04, DEEP, 0xc3beb3, 0, FLOOR - 0.02, zm), box(W - 0.5, 0.04, DEEP, 0xa9a69f, 0, TOP + 0.42, zm), box(0.05, 4.3, DEEP, GREY, -W / 2 + 0.27, 2.3, zm), box(0.05, 4.3, DEEP, 0xb3afa6, W / 2 - 0.27, 2.3, zm));
  add('glow', box(W - 0.5, 4.3, 0.05, 0x6d6658, 0, 2.3, BACK), box(W - 0.6, 0.02, DEEP - 0.6, 0x4c473d, 0, TOP + 0.39, zm));
  if (!far) {
    room(put(cyl(0.17, 0.17, DEEP - 1, 0xb4b1aa, 10, 0, 0, 0), { rot: [Math.PI / 2, 0, 0], at: [-1.2, TOP + 0.16, zm] }));
    for (let i = 0; i < 90; i++) room(box(0.05 + 0.05 * hash(i, 3), 0.004, 0.04 + 0.04 * hash(i, 4), [0x9d988d, 0xdeddd6, 0x8c8478][i % 3], (hash(i, 1) - 0.5) * (W - 0.9), FLOOR + 0.004, GLASS - 0.3 - hash(i, 2) * 4));
  }
  const shelf = (z, w, seed) => {
    const x = -W / 2 + 0.5;
    room(box(0.4, 2.7, 0.03, PALE, x, 1.6, z - w / 2), box(0.4, 2.7, 0.03, PALE, x, 1.6, z + w / 2), box(0.03, 2.7, w, 0x8b8880, x - 0.2, 1.6, z));
    for (const y of [2.05, 2.4, 2.75, 2.95]) room(box(0.4, 0.025, w, PALE, x, y, z));
    if (far) return room(box(0.3, 0.8, w * 0.9, CLOTH[seed % 8], x + 0.02, 1.4, z), box(0.3, 0.5, w * 0.9, CLOTH[(seed + 3) % 8], x + 0.02, 2.4, z));
    for (const y of [2.07, 2.42]) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) room(box(0.27, 0.05, w / 6.4, CLOTH[Math.floor(hash(i + seed, j + y * 10) * 8)], x + 0.03, y + 0.03 + j * 0.055, z - w / 2 + (w * (i + 0.5)) / 5));
    room(rod([x + 0.05, 1.93, z - w / 2], [x + 0.05, 1.93, z + w / 2], 0.012, 0x7f7f7c, 0.012, 6));
    for (let i = 0, n = Math.round(w / 0.075); i < n; i++) room(box(0.36, 0.72 + 0.25 * hash(i, seed), 0.045, CLOTH[Math.floor(((i / n) * 5 + seed) % 8)], x + 0.06, 1.55 - 0.12 * hash(i, seed), z - w / 2 + (w * (i + 0.5)) / n));
  };
  for (let i = 0; i < 5; i++) shelf(GLASS - 1.1 - i * 1.5, 1.42, i * 2 + 1);

  const stall = [-2.55, -2.35];
  {
    const [x, z] = stall,
      y = FLOOR;
    for (const a of [-1, 1]) for (const b of [-1, 1]) room(box(0.05, 2.15, 0.05, PALE, x + a * 0.82, y + 1.07, z + b * 0.34));
    room(box(1.9, 0.04, 0.95, PALE, x, y + 0.86, z), box(1.9, 0.04, 0.95, PALE, x, y + 0.42, z));
    room(put(box(2.15, 0.025, 0.72, 0xe6e2d8, 0, 0, 0), { rot: [0.42, 0, 0], at: [x, y + 2.23, z + 0.33] }), put(box(2.15, 0.025, 0.72, 0xe6e2d8, 0, 0, 0), { rot: [-0.42, 0, 0], at: [x, y + 2.23, z - 0.33] }));
    if (!far) {
      for (let i = 0; i < 14; i++) for (let j = 0; j < 1 + Math.floor(hash(i, 40) * 4); j++) room(box(0.2, 0.03, 0.26, [0xd8743a, 0x2f5f93, 0xefeee8, 0x4c7a5a, 0xe2c23a, 0xcf5a4a][Math.floor(hash(i, j + 41) * 6)], x - 0.84 + (i % 7) * 0.28, y + 0.9 + j * 0.032, z + (i < 7 ? 0.24 : -0.16)));
      room(box(0.34, 0.4, 0.03, 0xe7d22e, x + 0.62, y + 1.4, z + 0.36), rod([x + 0.5, y + 1.6, z + 0.36], [x + 0.74, y + 1.6, z + 0.36], 0.008, 0x8b8b88, 0.008, 5));
    }
  }

  const stair = { x0: 0.9, x1: 4.3, z: -4.6 };
  for (let i = 0, n = far ? 4 : 15; i < n; i++) {
    const t = (i + 0.5) / n;
    room(box((stair.x1 - stair.x0) / n + 0.02, 0.05, 1.05, 0xd9d6ce, stair.x0 + (stair.x1 - stair.x0) * t, 0.55 + 3.3 * t, stair.z));
  }
  if (!far) {
    for (let i = 0; i < 26; i++) room(box(0.022, 3.5, 0.022, 0xe2dfd7, stair.x0 + i * 0.135, 2.45, stair.z + 0.56));
    room(rod([stair.x0, 1.45, stair.z + 0.5], [stair.x1, 4.75, stair.z + 0.5], 0.026, OAK, 0.026, 6), put(box(4.8, 0.22, 0.03, 0xcfccc3, 0, 0, 0), { rot: [0, 0, 0.77], at: [2.6, 2.1, stair.z + 0.53] }));
  }
  room(cyl(0.15, 0.16, 4.2, 0xdedbd2, 14, 0.62, 2.2, -3.9), cyl(0.22, 0.24, 0.7, 0xc9c5bb, 14, 0.62, 0.55, -3.9));

  const fig = (x, z, tall, seed) => {
    room(cyl(0.24, 0.2, 0.42, 0xa8a59c, 14, x, FLOOR + 0.21, z), rod([x, FLOOR + 0.4, z], [x + 0.06, FLOOR + tall * 0.66, z], 0.025, 0x5d4a38, 0.018, 6));
    if (far) return room(box(0.7, tall * 0.5, 0.6, 0x3d6a33, x, FLOOR + tall * 0.72, z));
    room(foliage(k, 80, [x - 0.42, x + 0.45, FLOOR + tall * 0.42, FLOOR + tall, z - 0.36, z + 0.36], { size: 0.2, colors: [0x4d8a3a, 0x67a04a, 0x3a6f30, 0x7db35c], seed }));
  };
  fig(-0.98, -1.35, 2.3, 7);
  fig(1.02, -1.5, 2.05, 19);
  fig(-1.55, -3.4, 2.4, 31);

  room(box(2.1, 0.2, 1.3, 0xe2ddd2, 2.72, FLOOR + 0.1, GLASS - 0.75), box(1.24, 2.1, 0.03, 0xe4e4e0, 2.5, FLOOR + 1.25, GLASS - 1.15), box(1.0, 1.4, 0.4, 0xece8de, 3.2, FLOOR + 0.9, GLASS - 1.05), box(0.42, 0.24, 0.36, 0xf1efe8, 3.28, FLOOR + 0.32, GLASS - 0.42), box(0.27, 0.36, 0.02, 0xdcc7ad, 3.14, FLOOR + 0.62, GLASS - 0.4));
  s.dummy(2.42, GLASS - 0.5, { y: FLOOR + 0.18, skin: 0xe6d6bd, coat: 0x3a2a24, legs: 0x2a2523, turn: 0.1, skirt: 0 });
  if (!far) {
    room(put(k.lathe([[0.02, 0], [0.15, 0.02], [0.2, 0.14], [0.14, 0.4], [0.2, 0.62], [0.16, 0.76], [0.05, 0.8], [0.05, 0.88]], 0x5c6064, 14), { at: [1.86, FLOOR + 1.12, GLASS - 0.55], scale: [1, 1, 0.66] }), cyl(0.2, 0.25, 0.6, 0x6a5138, 12, 1.86, FLOOR + 0.92, GLASS - 0.55), cyl(0.012, 0.012, 0.6, 0x9a9a96, 6, 1.86, FLOOR + 0.4, GLASS - 0.55));
    room(cyl(0.105, 0.11, 0.09, 0x4a3127, 12, 2.42, FLOOR + 1.86, GLASS - 0.5));
  }

  for (const x of [-3.0, -0.35, 2.7]) {
    add('signal', box(0.045, 0.03, far ? 5 : 1.7, 0xfff4e2, x, 3.92, GLASS - (far ? 3.4 : 1.7)));
    if (far) continue;
    add('signal', box(0.045, 0.03, 1.7, 0xfff4e2, x, 3.92, GLASS - 4.6));
    for (let i = 0; i < 4; i++) room(cyl(0.045, 0.045, 0.16, WHITE, 8, x + 0.12, 3.74, GLASS - 0.9 - i * 1.5));
    for (let i = 0; i < 4; i++) add('signal', cyl(0.036, 0.036, 0.01, 0xfff0d6, 8, x + 0.12, 3.655, GLASS - 0.9 - i * 1.5));
  }
  if (!far) {
    s.person(-0.4, -2.6, { y: FLOOR, coat: 0x3a4a5e, legs: 0x2a2c33, turn: 2.6 });
    s.person(0.25, -3.6, { y: FLOOR, coat: 0xc9b79a, legs: 0x4a4a52, turn: 0.4, long: true });
    s.person(-1.9, -3.2, { y: FLOOR, coat: 0x8b3a34, legs: 0x2b2b30, turn: 2.0, arms: 'fwd' });
  }
  return s.done();
}
