import { front } from '../passeig/frame.js';
import { letters } from '../passeig/letters.js';
import { dimmed, foliage } from '../passeig/room.js';
import { shop } from './_shop.js';

/** The first opening of number 17, from 1.05 to 4.18 m of its front. */
const SITE = front('odd', 77.7, 80.83),
  W = SITE.width,
  H = 4.7,
  GLASS = -0.36,
  BACK = -11;

export const meta = {
  id: 'wework_gracia',
  name: 'WeWork Passeig de Gràcia',
  names: [/^wework/i],
  on: 'landmark',
  at: [[...SITE.at, SITE.face]],
  width: [W, W],
  height: H,
  floors: 1,
  source: 'The lobby: project photograph by Civity (stone walls, hexagonal tiles, turnstiles, walnut wall, yellow stair, planted wall). The sign bar: Mapillary, 23 August 2025. On OpenStreetMap checked on 28 October 2023 and still there in 2026.',
};

const STEEL = 0x1f2225,
  SANDSTONE = [0xcdaa78, 0xc7a472, 0xd3b283, 0xd8c09a],
  WALNUT = 0x6b3a26,
  YELLOW = 0xc9932b;

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W, H }, 'wework_gracia'),
    { far, add } = s,
    { box, cyl, rod, put, hash } = k,
    l = -W / 2,
    r = W / 2,
    room = (...list) => s.room(dimmed(list, { light: 0.9, deep: 0.62, from: 0, to: BACK }));

  const post = (x, y0, y1, w = 0.06) => add('matte', box(w, y1 - y0, 0.1, STEEL, x, (y0 + y1) / 2, GLASS)),
    beam = (y, x0 = l, x1 = r, t = 0.07) => add('matte', box(x1 - x0, t, 0.1, STEEL, (x0 + x1) / 2, y, GLASS)),
    pane = (x0, x1, y0, y1) => add('clear', k.paint(new k.THREE.PlaneGeometry(x1 - x0, y1 - y0), 0xb9c4c4, (x0 + x1) / 2, (y0 + y1) / 2, GLASS - 0.01));
  for (const x of [l + 0.03, -0.92, 0.92, r - 0.03]) post(x, 0, H);
  for (const y of [0.04, 2.55, H - 0.04]) beam(y);
  pane(l, -0.92, 0.04, 2.55);
  pane(0.92, r, 0.04, 2.55);
  pane(l, r, 2.55, H - 0.04);
  for (const q of [-1, 1]) {
    pane(q < 0 ? -0.92 : 0.02, q < 0 ? -0.02 : 0.92, 0.04, 2.55);
    post(q * 0.03, 0, 2.55, 0.045);
    if (!far) add('chrome', rod([q * 0.1, 0.75, GLASS + 0.09], [q * 0.1, 1.55, GLASS + 0.09], 0.015, 0xc0c2c1, 0.015, 7));
  }
  add('paint', box(1.75, 0.3, 0.08, 0x26292c, 0, 3.52, GLASS + 0.1));
  if (far) s.text('wework', { x: 0, y: 3.5, z: GLASS + 0.16, h: 0.18, hex: '#f3f1ea', weight: 700 });
  else add('plain', put(letters(k, 'wework', { h: 0.25, d: 0.03, hex: 0xf3f1ea, font: "'Rockwell', 'Roboto Slab', Georgia, serif", weight: 700 }).shapes, { at: [0, 3.42, GLASS + 0.14] }));

  const deep = GLASS - 0.06 - BACK,
    zm = (GLASS - 0.06 + BACK) / 2;
  room(box(W, 0.03, -BACK, 0xaaa9a6, 0, 0.005, BACK / 2), box(W, 0.04, deep, 0xdedcd6, 0, H - 0.03, zm));
  for (const [x, side] of [[l + 0.03, 0], [r - 0.03, 1]]) {
    if (far) {
      room(box(0.05, H, deep, SANDSTONE[0], x, H / 2, zm));
      continue;
    }
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 3; j++) {
        const z = GLASS - 0.12 - (i + 0.5) * 1.18;
        room(box(0.05, H / 3 - 0.012, 1.168, SANDSTONE[Math.floor(hash(i + side * 9, j) * 4)], x, (j + 0.5) * (H / 3), z));
      }
    for (const [y, z] of [[2.7, -2.3], [3.3, -4.6], [1.9, -6.2]]) add('signal', box(0.02, 0.75, 0.03, 0xffdf9e, x + (side ? -0.04 : 0.04), y, z));
  }
  if (!far) {
    const lines = [];
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 7; j++) {
        const x = l + 0.22 + j * 0.44 + (i % 2) * 0.22,
          z = GLASS - 0.5 - i * 0.38;
        if (x < r - 0.2) lines.push(put(k.torus(0.232, 0.006, 0x77767a, 6, 4), { rot: [Math.PI / 2, 0, Math.PI / 6], at: [x, 0.022, z] }));
      }
    room(lines);
    add('rubber', box(1.7, 0.02, 1.0, 0x1d1e20, 0, 0.028, GLASS - 0.65));
  }

  const gate = (x, z) => {
    room(box(0.17, 0.98, 1.25, 0x9da0a2, x, 0.5, z), box(0.19, 0.04, 1.29, 0x2a2c2e, x, 1.01, z));
    if (!far) add('clear', k.paint(new k.THREE.PlaneGeometry(0.42, 0.8), 0xc9d6d6, x + 0.32, 0.55, z));
  };
  for (const x of [l + 0.35, -0.42, 0.4, r - 0.3]) gate(x, -3.6);

  room(box(0.12, H, 5.2, WALNUT, -0.32, H / 2, -8), box(W / 2 - 0.4, H, 0.1, WALNUT, l + 0.62, H / 2, -5.6));
  for (let i = 0; i < 14; i++) room(box(1.15, 0.17, 0.3, 0xd2d1cc, 0.34, 0.085 + i * 0.17, -5.5 - i * 0.28));
  if (!far)
    for (const x of [-0.22, 0.93]) {
      room(put(box(0.03, 0.4, 5.0, YELLOW, 0, 0, 0), { rot: [Math.atan2(0.17, 0.28), 0, 0], at: [x, 1.22, -7.4] }));
      for (let i = 0; i < 28; i++) room(box(0.02, 0.82, 0.02, YELLOW, x, 0.72 + i * 0.085, -5.5 - i * 0.14));
    }
  room(box(W, H, 0.05, 0x27401f, 0, H / 2, BACK));
  if (!far) room(foliage(k, 700, [0.9, r - 0.05, 0.1, 4.4, BACK + 0.05, BACK + 0.35], { size: 0.17 }));
  for (const x of [-0.9, 0.9]) for (const z of far ? [-3] : [-1.4, -3, -4.6]) add('signal', cyl(0.055, 0.055, 0.012, 0xfff2dc, 10, x, H - 0.06, z));
  add('glow', box(W - 0.2, 0.02, 4.8, 0x6b6458, 0, H - 0.055, -3.1));
  if (!far) {
    s.person(0.75, -2.3, { coat: 0x33404d, legs: 0x23252b, turn: 3.0, arms: 'down' });
    s.person(-0.75, -4.7, { coat: 0xb9ab92, legs: 0x3a4350, turn: 0.4 });
  }
  return s.done();
}
