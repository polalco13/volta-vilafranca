import { front } from '../passeig/frame.js';
import { letters } from '../passeig/letters.js';
import { dimmed } from '../passeig/room.js';
import { shop } from './_shop.js';

/** The right opening of number 15, between its stone jambs. */
const SITE = front('odd', 71.05, 74.84),
  W = SITE.width,
  TOP = 4.12,
  FASCIA = 3.36,
  FACE = -0.42,
  DOORS = -1.7,
  FLOOR = 0.17,
  BACK = -11;

export const meta = {
  id: 'tommy',
  name: 'Tommy Hilfiger',
  names: [/^tommy hilfiger/i],
  on: 'landmark',
  at: [[...SITE.at, SITE.face]],
  width: [W, W],
  height: TOP,
  floors: 1,
  source: 'The shop in September 2024: OpenStreetMap, checked on the spot on 28 October 2023 and again on 24 May 2026. The front, the letters, the window and the way in: Commons, Passeig de Gràcia 15 portal, 6 April 2017, and Mapillary, 18 November 2017. No photograph of the front of 2024 was found; the goods and the back of the room are inferred.',
};

const BLACK = 0x18191b,
  NAVY = 0x1b2a4e,
  RED = 0xc81f35,
  WHITE = 0xf2f1ec,
  WOOD = 0xb98a58,
  WEAR = [NAVY, WHITE, RED, 0x7f9cc4, 0x2e3b57, 0xc9b58e, 0x5c6b86, 0xd9d6cd];

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W, H: TOP }, 'tommy'),
    { far, add } = s,
    { box, cyl, rod, put, hash, THREE } = k,
    half = W / 2,
    X = v => v - 13.345,
    room = (...list) => s.room(dimmed(list, { light: 0.74, deep: 0.42, from: FACE, to: BACK })),
    seam = X(13.55),
    inner = X(13.12),
    pane = (a, b, y0, y1) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        g = k.paint(new THREE.PlaneGeometry(l, y1 - y0), 0xb6c4c3);
      add('clear', put(g, { rot: [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0], at: [(a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2] }));
    },
    bar = (a, b, y, t, d = 0.06) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      add('paint', put(box(l, t, d, BLACK, 0, 0, 0), { rot: [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0], at: [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2] }));
    };

  add('gel', box(W, TOP - FASCIA, 0.08, BLACK, 0, (TOP + FASCIA) / 2, FACE));
  add('paint', box(0.05, FASCIA, 0.1, BLACK, half - 0.025, FASCIA / 2, FACE), box(0.05, FASCIA, 0.1, BLACK, -half + 0.025, FASCIA / 2, FACE), box(W, 0.12, 0.34, BLACK, 0, 0.09, FACE + 0.02));
  if (far) s.text('TOMMY  HILFIGER', { x: X(13.42), y: 3.76, z: FACE + 0.05, h: 0.2, hex: '#f3f2ee', weight: 500, gap: 0.16, glow: 1, fit: 3.35 });
  else
    for (const [text, from, wide] of [['TOMMY', 11.75, 1.42], ['HILFIGER', 13.74, 1.37]]) {
      const plain = { h: 0.2, d: 0.03, hex: 0xeeede8, weight: 400, align: 0, font: "'Gill Sans', 'Gill Sans MT', 'Avenir Next', 'Helvetica Neue', Arial, sans-serif" },
        bare = letters(k, text, plain).width,
        track = (wide - bare) / (text.length - 1) / 0.294;
      add('gel', put(letters(k, text, { ...plain, track }).shapes, { at: [X(from), 3.66, FACE + 0.085] }));
    }
  const flag = X(13.46);
  add('gel', box(0.33, 0.215, 0.05, NAVY, flag, 3.765, FACE + 0.09), box(0.165, 0.13, 0.012, WHITE, flag - 0.0825, 3.765, FACE + 0.12), box(0.165, 0.13, 0.012, RED, flag + 0.0825, 3.765, FACE + 0.12));

  pane([seam, FACE], [half - 0.05, FACE], 0.42, FASCIA);
  pane([inner, DOORS], [seam, FACE], 0.17, FASCIA);
  pane([-half + 0.05, DOORS], [-half + 0.07, FACE], 0.17, FASCIA);
  bar([inner, DOORS], [seam, FACE], FASCIA - 0.03, 0.07);
  bar([inner, DOORS], [seam, FACE], 0.2, 0.1);
  add('paint', box(half - seam - 0.05, 0.28, 0.07, BLACK, (half + seam) / 2, 0.29, FACE), box(0.06, FASCIA, 0.06, BLACK, inner, FASCIA / 2, DOORS), box(inner + half, 0.1, 0.1, BLACK, (inner - half) / 2, 3.12, DOORS), box(0.06, 3.1, 0.08, BLACK, -half + 0.35, 1.6, DOORS));
  const hinge = -half + 0.4;
  for (const [x, turn, side] of [[hinge, 1.25, 1], [inner - 0.05, -0.35, -1]]) {
    const w = 0.62,
      at = { rot: [0, turn, 0], at: [x, FLOOR, DOORS] };
    add('paint', put([box(0.05, 2.9, 0.045, BLACK, side * 0.025, 1.45, 0), box(0.05, 2.9, 0.045, BLACK, side * (w - 0.025), 1.45, 0), box(w, 0.07, 0.045, BLACK, (side * w) / 2, 2.87, 0), box(w, 0.1, 0.045, BLACK, (side * w) / 2, 0.05, 0)], at));
    add('clear', put(k.paint(new THREE.PlaneGeometry(w - 0.1, 2.74), 0xb6c4c3, (side * w) / 2, 1.46, 0), at));
    add('chrome', put(rod([side * (w - 0.1), 0.8, 0.05], [side * (w - 0.1), 1.7, 0.05], 0.014, 0xb9bbba, 0.014, 6), at));
  }
  add('timber', box(inner + half, 0.03, -DOORS + FACE, 0x9c7650, (inner - half) / 2, FLOOR - 0.01, (DOORS + FACE) / 2));

  const deep = -BACK + FACE,
    zm = (BACK + FACE) / 2,
    lid = 3.5;
  room(box(W, 0.03, deep, 0x8b6b49, 0, FLOOR - 0.03, zm), box(W, 0.04, deep, 0xdedad0, 0, lid, zm), box(0.05, lid, deep, 0xcfcabd, -half, lid / 2, zm), box(0.05, lid, deep, 0xd9d4c8, half, lid / 2, zm));
  add('glow', box(W, lid, 0.05, 0x7b6c55, 0, lid / 2, BACK), box(W - 0.2, 0.02, deep - 2.5, 0x55503f, 0, lid - 0.04, zm - 1));

  const mid = (seam + half) / 2 + 0.08,
    wide = half - seam - 0.2;
  room(box(half - seam - 0.06, 0.06, 1.15, 0x2c2a29, (half + seam) / 2, 0.44, FACE - 0.62), box(wide, 2.0, 0.04, 0x1f2126, mid, 1.45, -1.72), box(wide + 0.1, 0.95, 0.04, 0xe2c493, mid, 2.92, -1.76));
  s.picture(wide + 0.08, 0.93, mid, 2.92, -1.73, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#d9b26c');
    g.addColorStop(1, '#f0dcae');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (const [x, hex, skin] of [[0.35, '#1b2a4e', '#c08a66'], [0.6, '#f1efe8', '#8a5a40']]) {
      c.fillStyle = hex;
      c.beginPath();
      c.ellipse(w * x, h * 1.02, w * 0.15, h * 0.55, 0, 0, 7);
      c.fill();
      c.fillStyle = skin;
      c.beginPath();
      c.ellipse(w * x, h * 0.36, w * 0.052, h * 0.17, 0, 0, 7);
      c.fill();
    }
    c.fillStyle = '#c81f35';
    c.fillRect(w * 0.51, h * 0.74, w * 0.18, h * 0.08);
  }, { room: 0.3, px: 190 });
  for (let i = 0; i < 7; i++) {
    const y = 0.72 + i * 0.27;
    room(box(wide, 0.035, 0.34, RED, mid, y, -1.55));
    if (far) continue;
    for (let j = 0; j < 7; j++) for (let q = 0; q < 3; q++) if (i < 6) room(box(wide / 7.8, 0.045, 0.28, WEAR[Math.floor(hash(i * 7 + j, q + 3) * 5) % 5], mid - wide / 2 + ((j + 0.5) * wide) / 7, y + 0.045 + q * 0.05, -1.55));
  }
  s.dummy(X(13.92), -0.85, { y: 0.47, coat: 0x86a3cc, legs: NAVY, turn: 0.15, skirt: 0 });
  s.dummy(X(14.5), -0.9, { y: 0.47, coat: WHITE, legs: RED, turn: -0.2, skirt: 1 });
  if (!far) for (let i = 0; i < 4; i++) {
    const x = X(13.8) + i * 0.38;
    add('metal', cyl(0.045, 0.045, 0.13, 0xe9e8e3, 8, x, 3.2, FACE - 0.28));
    add('signal', cyl(0.036, 0.036, 0.01, 0xfff2da, 8, x, 3.13, FACE - 0.28));
  }

  for (const side of [-1, 1])
    for (let b = 0; b < (far ? 1 : 5); b++) {
      const z = far ? -6 : -2.7 - b * 1.55,
        long = far ? 7 : 1.42,
        x = side * (half - 0.22);
      room(box(0.4, 0.04, long, WOOD, x, 0.5, z), box(0.4, 0.04, long, WOOD, x, 1.72, z), box(0.4, 0.04, long, WOOD, x, 2.5, z));
      if (far) {
        room(box(0.28, 0.9, long, side < 0 ? NAVY : 0x7f9cc4, x, 1.1, z), box(0.3, 0.5, long, side < 0 ? RED : WHITE, x, 2.0, z));
        continue;
      }
      room(rod([x, 1.62, z - 0.68], [x, 1.62, z + 0.68], 0.012, 0x8b8b88, 0.012, 5));
      for (let i = 0; i < 14; i++) room(box(0.34, 0.75 + 0.15 * hash(i, b), 0.05, WEAR[Math.floor(hash(b * 3 + side, Math.floor(i / 3) + 9) * WEAR.length)], x, 1.18, z - 0.62 + i * 0.095));
      for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) room(box(0.3, 0.05, 0.22, WEAR[Math.floor(hash(i + b * 5, j + side + 20) * WEAR.length)], x, 1.77 + j * 0.055, z - 0.56 + i * 0.28));
    }
  if (!far) {
    for (const [x, z] of [[-0.45, -3.6], [0.35, -5.9]]) {
      room(box(1.25, 0.06, 0.8, WOOD, x, 0.98, z), box(1.05, 0.8, 0.6, 0xe7e2d6, x, 0.56, z));
      for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) room(box(0.25, 0.035, 0.3, WEAR[Math.floor(hash(i, j + z) * WEAR.length)], x - 0.45 + (i % 4) * 0.3, 1.03 + j * 0.037, z + (i < 4 ? 0.19 : -0.19)));
    }
    s.person(-1.0, -2.7, { y: FLOOR, coat: NAVY, legs: 0x2b2c31, turn: 0.4 });
    s.person(0.5, -4.4, { y: FLOOR, coat: 0xb9ab92, legs: 0x3a4a66, turn: 2.5, long: true });
    for (const x of [-1.25, -0.55]) add('signal', cyl(0.085, 0.085, 0.012, 0xffe7bd, 12, x, FASCIA + 0.1, -0.95));
    for (let i = 0; i < 10; i++) add('signal', cyl(0.06, 0.06, 0.012, 0xffeccb, 8, i % 2 ? 0.95 : -0.95, lid - 0.055, -2.2 - i * 0.85));
    add('signal', box(0.3, 0.12, 0.03, 0x1d9c5a, X(12.95), 2.93, DOORS - 0.4));
  }
  return s.done();
}
