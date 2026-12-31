import { front } from '../passeig/frame.js';
import { cutout } from '../passeig/letters.js';
import { dimmed } from '../passeig/room.js';
import { shop } from './_shop.js';

/** The second to fifth opening of number 17, from 4.74 to 21.78 m of its front. */
const FROM = 4.74,
  TO = 21.78,
  SITE = front('odd', 76.65 + FROM, 76.65 + TO),
  W = SITE.width,
  X = v => v - (FROM + TO) / 2,
  /** The openings between the stone piers. */
  OPEN = [
    [4.74, 8.15],
    [8.71, 14.12],
    [14.68, 18.09],
    [18.65, 21.78],
  ].map(q => q.map(X)),
  H = 4.7,
  GLASS = -0.36,
  BACK = -11.5;

export const meta = {
  id: 'nike_gracia',
  name: 'Nike Passeig de Gràcia',
  names: [/^nike/i],
  on: 'landmark',
  at: [[...SITE.at, SITE.face]],
  width: [W, W],
  height: H,
  floors: 1,
  source: 'The front: Mapillary, 27 May and 23 August 2025 (red portal with the swoosh, red band over the third window). On OpenStreetMap since 27 June 2021, checked on 28 October 2023 and 9 July 2025. No photograph of September 2024 and none of the room was found: the room is an invention in the manner of the brand.',
};

const STEEL = 0x17191b,
  RED = 0xf0200f,
  DEEP_RED = 0x9c130c,
  SHOES = [0xf2f1ec, 0x17181a, 0xe5301c, 0x9aa3a8, 0x2c4f8f, 0xd8ff3e, 0xe9d9c3, 0x4c5157, 0xf08a2c, 0x86b3a2],
  SWOOSH = 'M24 7.8L6.442 15.276c-1.456.616-2.679.925-3.668.925-1.12 0-1.933-.392-2.437-1.177-.317-.504-.41-1.143-.28-1.918.13-.775.476-1.6 1.036-2.478.467-.71 1.232-1.643 2.297-2.8a6.122 6.122 0 00-.784 1.848c-.28 1.195-.028 2.072.756 2.632.373.261.886.392 1.54.392.522 0 1.11-.084 1.764-.252L24 7.8z';

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W, H }, 'nike_gracia'),
    { far, add } = s,
    { box, cyl, rod, put, hash } = k,
    room = (...list) => s.room(dimmed(list, { light: 0.7, deep: 0.42, from: 0, to: BACK })),
    post = (x, y0, y1, w = 0.06, z = GLASS) => add('matte', box(w, y1 - y0, 0.1, STEEL, x, (y0 + y1) / 2, z)),
    beam = (x0, x1, y, t = 0.07) => add('matte', box(x1 - x0, t, 0.1, STEEL, (x0 + x1) / 2, y, GLASS)),
    pane = (x0, x1, y0, y1, hex = 0xaab4b6) => add('clear', k.paint(new k.THREE.PlaneGeometry(x1 - x0, y1 - y0), hex, (x0 + x1) / 2, (y0 + y1) / 2, GLASS - 0.01)),
    lit = (x0, x1, y0, y1, z0, z1, hex = RED) => add('glow', box(x1 - x0, y1 - y0, z1 - z0, hex, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)),
    shoe = (x, y, z, hex, turn = 0) => room(put([box(0.1, 0.035, 0.29, 0xf4f3ef, 0, 0.018, 0), box(0.09, 0.055, 0.27, hex, 0, 0.06, 0), box(0.085, 0.06, 0.13, hex, 0, 0.11, -0.065)], { rot: [0, turn, 0], at: [x, y, z] }));

  OPEN.forEach(([a, b], i) => {
    if (i === 1) return;
    for (const x of [a + 0.03, b - 0.03, (a + b) / 2]) post(x, 0, H);
    beam(a, b, 0.05, 0.1);
    beam(a, b, H - 0.04);
    pane(a, b, 0.1, H - 0.07, i === 3 ? 0x7c8588 : 0xaab4b6);
  });

  const [a, b] = OPEN[1],
    red = X(11.65),
    door = [X(8.98), X(11.32)],
    inner = GLASS - 1.7;
  lit(a, door[0], 0, 3.15, GLASS - 0.1, GLASS + 0.06);
  lit(door[1], red, 0, 3.15, GLASS - 0.1, GLASS + 0.06);
  lit(a, b, 3.3, 4.2, GLASS - 0.1, GLASS + 0.06);
  add('matte', box(red - a, 0.15, 0.2, STEEL, (a + red) / 2, 3.225, GLASS));
  add('matte', box(b - a, H - 4.2, 0.12, 0x2b2526, (a + b) / 2, (H + 4.2) / 2, GLASS - 0.04));
  post(red + 0.04, 0, 3.3, 0.08);
  post(b - 0.03, 0, 3.3);
  beam(red, b, 0.05, 0.1);
  pane(red, b, 0.1, 3.3);
  lit(door[0] - 0.08, door[0], 0, 3.15, inner, GLASS - 0.1, DEEP_RED);
  lit(door[1], door[1] + 0.08, 0, 3.15, inner, GLASS - 0.1, DEEP_RED);
  lit(door[0], door[1], 3.1, 3.16, inner, GLASS - 0.1);
  for (const q of [-1, 1]) {
    const m = (door[0] + door[1]) / 2 + q * 0.92;
    pane(m - 0.28, m + 0.28, 0.05, 3.1);
    post(m - q * 0.28, 0, 3.12, 0.05, GLASS - 0.04);
  }
  const wide = 2.05,
    tall = (wide * 8.402) / 24,
    mark = [X(12.55) - wide / 2, 3.54];
  if (far) s.picture(wide, tall, X(12.55), mark[1] + tall / 2, GLASS + 0.14, swoosh, { clear: 1 });
  else add('plain', put(cutout(k, (c, w) => swoosh(c, w), { w: wide, h: tall, d: 0.06, hex: 0xe4dfd8, px: 240 }), { at: [...mark, GLASS + 0.16] }));

  const [c, d] = OPEN[2];
  lit(c + 0.06, d - 0.06, 3.65, 4.2, GLASS - 0.2, GLASS - 0.08);
  add('matte', box(d - c, 0.42, 0.06, 0x2b2526, (c + d) / 2, 4.43, GLASS - 0.12));

  const [e, f] = OPEN[3];
  const shut = (w, h, d, x, y, z) => room(box(w, h, d, 0x34383c, x, y, z)),
    half = GLASS - 0.6;
  shut(f - e + 0.12, H, 0.06, (e + f) / 2, H / 2, GLASS - 1.1);
  for (const x of [e - 0.03, f + 0.03]) shut(0.06, H, 1.04, x, H / 2, half);
  shut(f - e, 0.04, 1.04, (e + f) / 2, H - 0.02, half);
  shut(f - e, 0.04, 1.04, (e + f) / 2, 0.02, half);

  const x0 = -W / 2 - 0.1,
    x1 = e - 0.3,
    w = x1 - x0,
    mid = (x0 + x1) / 2,
    zm = (GLASS - 0.1 + BACK) / 2,
    deep = GLASS - 0.1 - BACK;
  room(box(W + 0.2, 0.03, -BACK, 0x77757a, 0, 0.004, BACK / 2), box(W + 0.2, 0.05, deep, 0x35373a, 0, H + 0.01, zm), box(0.05, H, deep, 0x4d4f52, x0, H / 2, zm), box(0.05, H, deep, 0x4d4f52, x1, H / 2, zm));
  add('glow', box(w, H, 0.05, 0x3a3634, mid, H / 2, BACK));
  for (const v of [6.35, 12.9, 17]) for (const z of far ? [-4] : [-3.4, -8.2]) room(cyl(0.24, 0.24, H, 0x8f8d89, far ? 6 : 16, X(v), H / 2, z));

  const wall = (x, side) => {
    for (let q = 0; q < (far ? 1 : 5); q++) {
      const z = -1.8 - q * 1.75;
      room(box(0.06, 2.6, far ? 8 : 1.6, 0x8b8c8d, x + side * 0.06, 1.55, far ? -5.3 : z));
      if (far) return;
      for (let y = 0; y < 5; y++) {
        room(box(0.26, 0.02, 1.56, 0xf1f0ec, x + side * 0.2, 0.62 + y * 0.46, z));
        for (let i = 0; i < 6; i++) shoe(x + side * 0.2, 0.63 + y * 0.46, z - 0.64 + i * 0.256, SHOES[Math.floor(hash(i + y * 7, q + side * 3) * SHOES.length)], side * 1.2);
      }
    }
  };
  wall(x0 + 0.03, 1);
  wall(x1 - 0.03, -1);

  const table = (x, z, seed) => {
    room(box(1.6, 0.06, 0.85, 0xf0efeb, x, 0.8, z), box(1.4, 0.77, 0.65, 0xc9c6bf, x, 0.39, z));
    if (!far) for (let i = 0; i < 10; i++) shoe(x - 0.62 + (i % 5) * 0.31, 0.83, z + (i < 5 ? 0.2 : -0.2), SHOES[Math.floor(hash(i, seed) * SHOES.length)], 0.3);
  };
  for (const [v, z, seed] of [[7.2, -4.4, 1], [10.6, -5.4, 2], [15.2, -4.6, 3], [10.4, -8.4, 4]]) table(X(v), z, seed);

  const stage = (x, z, long, hex) => room(box(long, 0.32, 0.8, hex, x, 0.16, z));
  stage((OPEN[0][0] + OPEN[0][1]) / 2, -1.15, 2.7, 0x3a2224);
  stage((c + d) / 2, -1.15, 2.7, DEEP_RED);
  for (const [x, coat, legs] of [[X(5.7), 0x1b1c1f, 0x1b1c1f], [X(7.1), 0xe9e6df, 0x2b2d31], [X(15.6), 0x25272b, 0xbf2015], [X(16.9), 0xc22618, 0x1c1d20]]) s.dummy(x, -1.15, { y: 0.32, skin: 0x2b2b2d, coat, legs, skirt: false, turn: 0.2 });
  if (!far) {
    s.rail(X(17.6), -2.9, 1.5, { colors: [0x1b1c1f, 0xd9d6cf, 0xc22618, 0x55595e], long: 0.7 });
    s.rail(X(12.9), -2.7, 1.4, { colors: [0xe9e6df, 0x1b1c1f, 0x3b5f8f, 0x8b8f92], long: 0.7 });
    s.rail(X(7.3), -7.4, 1.6, { colors: [0x1b1c1f, 0x7d8487, 0xe9e6df, 0x2c4f8f], long: 0.75 });
    for (const [v, z, turn] of [[9.9, -3.2, 2.9], [10.9, -3.4, 0.2], [14.3, -6, 1.4], [6.4, -5.6, 2.2]]) s.person(X(v), z, { turn });
  }
  for (let i = 0; i < (far ? 3 : 7); i++) {
    const x = x0 + ((i + 0.5) * w) / (far ? 3 : 7);
    add('signal', box(0.05, 0.02, far ? 7 : 8.6, 0xe9eef2, x, H - 0.09, -6));
  }
  return s.done();
}

/** The mark of the brand, filled into a drawing w wide. */
function swoosh(c, w) {
  c.save();
  c.scale(w / 24, w / 24);
  c.translate(0, -7.8);
  c.fillStyle = '#e4dfd8';
  c.fill(new Path2D(SWOOSH));
  c.restore();
}
