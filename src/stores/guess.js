import { stand, step } from '../passeig/marcet.js';
import { opening } from '../passeig/marcet_shop.js';
import { letters } from '../passeig/letters.js';
import { shop } from './_shop.js';

/** The shop is drawn on the front of Passeig de Gràcia with x = 0 in the middle of its wide opening; the second opening lies in the bow. */
const HERE = ['passeig', 5.77],
  { at, face } = stand(...HERE),
  WIDE = { x: 3.17, top: 6.42 },
  BOW = { x: 1.98, top: 6.52, to: step(HERE, ['right', 2.86]) },
  BLACK = 0x121213,
  RACK = [0x1c1c1e, 0xe9e4da, 0x5a7ea6, 0xb3202c, 0x27354a, 0xc9b08a, 0x8a8c90, 0xf4f1ea];

export const meta = {
  id: 'guess',
  name: 'Guess',
  names: [/^guess/i],
  on: 'landmark',
  at: [[...at, face]],
  width: [16, 16],
  height: 6.6,
  floors: 1,
  source: 'Front in the bow: Mapillary 1014278570295902, 4 July 2024, and Commons, 169 Monument al Llibre i antic Teatre Comèdia, 24 December 2024 (woven pattern with the red triangle over a black board). Wide opening: Commons 2015 and 2016, Mapillary March 2017 and 27 May 2025 (both openings with the board, the upper window lit). The room behind is inferred.',
};

const SERIF = "'Bodoni 72', 'Didot', 'Times New Roman', serif";

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W: 16, H: 6.6 }, 'guess'),
    { box, put } = k,
    { far } = s,
    sign = (q, x, y, h, z) => {
      if (far) return s.text('GUESS', { x: q.place(x, z).x, y: y + h / 2, z: q.place(x, z).z, h, turn: q.place(0, 0).turn, hex: '#f2f0ea', font: SERIF });
      q.add('glow', put(letters(k, 'GUESS', { h, d: 0.05, hex: 0xd8d5cc, font: SERIF, weight: 700, track: 0.03 }).shapes, { at: [x, y, z] }));
    };

  const w = opening(s, k, { at: [0, 0, 0], rot: [0, 0, 0] }),
    a = -WIDE.x,
    b = WIDE.x;
  w.shell(a - 0.6, b + 0.6, 0.02, 3.3, -0.6, -10.5, { wall: 0xd9d2c6, floor: 0x9b9388, ceil: 0x2b2a29, lit: 0x39332a });
  w.shell(a, b, 4.24, WIDE.top, -0.5, -2.6, { wall: 0xe5ddcb, floor: 0xcfc6b4, ceil: 0xf0e9da, lit: 0x7d6a42 });
  w.add('paint', box(b - a, 0.78, 0.16, BLACK, 0, 3.84, -0.3), box(b - a, 0.34, 0.14, BLACK, 0, 3.24, -0.42));
  sign(w, 0, 3.6, 0.46, -0.21);
  w.bars('paint', BLACK, -0.46, 0.07, 0.1, [[a + 0.035, 0, WIDE.top], [b - 0.035, 0, WIDE.top], [-1.15, 0, 3.1], [1.15, 0, 3.1]], [[4.26, a, b], [WIDE.top - 0.035, a, b], [0.06, a, -1.15], [0.06, 1.15, b]]);
  w.glass(a, b, 4.28, WIDE.top - 0.05, -0.47);
  w.glass(a, -1.15, 0.08, 3.08, -0.47);
  w.glass(1.15, b, 0.08, 3.08, -0.47);
  w.lamps(a, b, 7, 3.25, [-1.4, -3.2, -5.2, -7.4]);
  w.lamps(a, b, 6, WIDE.top - 0.06, [-1.2]);
  if (!far) {
    w.dummy(-2.3, -1.4, 4.26, 0x1c1c1e, 0x5a7ea6, { skirt: 0 });
    w.dummy(-1.2, -1.6, 4.26, 0xb3202c, 0x1c1c1e, { skirt: 1 });
    w.dummy(1.3, -1.5, 4.26, 0xe9e4da, 0x27354a, { skirt: 0 });
    w.dummy(2.3, -1.4, 4.26, 0xc9b08a, 0xc9b08a, { skirt: 1 });
    w.dummy(-2.4, -1.15, 0.05, 0x27354a, 0x8a8c90, { skirt: 0 });
    w.dummy(-1.7, -1.3, 0.05, 0xf4f1ea, 0x5a7ea6, { skirt: 0 });
    w.dummy(2.2, -1.2, 0.05, 0x1c1c1e, 0x1c1c1e, { skirt: 1 });
    w.person(0.5, -4.4, { turn: 2.6 });
    w.person(-0.6, -6.6, { turn: 0.4 });
    for (let i = 0; i < 3; i++) w.room([0, 1, 2].map(j => box(0.3, 0.24, 0.16, RACK[(i * 3 + j) % 8], 2.75 - i * 0.5, 5.35 - j * 0.52, -2.3)));
  }
  for (const x of [a - 0.35, b + 0.35]) for (const y of [1.45, 2.65]) w.rail(x, -1.8, -9.6, y, RACK);
  w.table(-0.2, -3.0, 1.5, 0.9, RACK);
  w.table(0.6, -5.6, 1.6, 0.9, RACK);

  const c = opening(s, k, BOW.to),
    l = -BOW.x,
    r = BOW.x,
    z = -0.52;
  c.add('paint', box(r - l, 1.16, 0.14, BLACK, 0, 3.72, z + 0.04), box(r - l, 0.14, 0.2, 0x4a4c50, 0, 3.08, z + 0.05));
  sign(c, 0.46, 3.44, 0.54, z + 0.12);
  c.picture(0, (4.3 + BOW.top) / 2, z, r - l - 0.12, BOW.top - 4.3, woven, { px: 150 });
  c.bars('paint', 0x2a2b2d, z + 0.03, 0.06, 0.1, [[l + 0.03, 0, BOW.top], [r - 0.03, 0, BOW.top], [-0.82, 0, 3.02]], [[4.32, l, r], [BOW.top - 0.03, l, r], [0.06, l, r]]);
  c.glass(l, r, 0.08, 3.02, z);
  c.shell(l - 0.1, r + 0.1, 0.02, 3.02, z - 0.1, -5.2, { wall: 0xd2cabd, floor: 0x9b9388, ceil: 0x3a3836, lit: 0x34302a });
  c.lamps(l, r, 5, 2.96, [-1.4, -3.2]);
  if (!far) {
    const lattice = [];
    for (let i = 0; i < 8; i++) lattice.push([l + 0.08 + i * 0.16, 0.3]);
    c.room(lattice.flatMap(([x]) => Array.from({ length: 17 }, (_, j) => box(0.1, 0.1, 0.03, 0xaebfae, x, 0.3 + j * 0.16, -0.72))), -2);
    c.dummy(0.1, -1.2, 0.05, 0x5fb0a8, 0xe9e4da, { skirt: 0 });
    c.dummy(1.0, -1.3, 0.05, 0x1c1c1e, 0x5a7ea6, { skirt: 0 });
    c.person(0.6, -3.4, { turn: 2.2 });
  }
  c.rail(r - 0.25, -1.9, -4.8, 1.5, RACK);
  return s.done();
}

/** The green woven pattern with the triangle of the house. */
function woven(c, w, h) {
  c.fillStyle = '#7d8f7c';
  c.fillRect(0, 0, w, h);
  const n = 11,
    u = w / n;
  c.lineWidth = u * 0.1;
  for (let i = -1; i <= n; i++) for (let j = -1; j < h / u + 1; j++) {
    const x = (i + (j % 2 ? 0.5 : 0)) * u,
      y = j * u * 0.72;
    c.strokeStyle = '#a9b7a2';
    c.beginPath();
    c.moveTo(x + u * 0.5, y);
    c.lineTo(x + u, y + u * 0.36);
    c.lineTo(x + u * 0.5, y + u * 0.72);
    c.lineTo(x, y + u * 0.36);
    c.closePath();
    c.stroke();
    c.fillStyle = '#5f705f';
    c.font = `700 ${u * 0.36}px Georgia, serif`;
    c.textAlign = 'center';
    c.fillText('G', x + u * 0.5, y + u * 0.48);
  }
  const m = w * 0.62,
    t = h * 0.12,
    a = w * 0.19,
    tri = q => {
      c.beginPath();
      c.moveTo(m - a * q, t + h * 0.05 * (1 - q));
      c.lineTo(m + a * q, t + h * 0.05 * (1 - q));
      c.lineTo(m, t + h * 0.72 * q);
      c.closePath();
    };
  tri(1);
  c.fillStyle = '#c03038';
  c.fill();
  tri(0.88);
  c.fillStyle = '#dfe9e6';
  c.fill();
  c.fillStyle = '#2f7f7c';
  c.font = `700 ${h * 0.12}px Georgia, serif`;
  c.fillText('GUESS', m, t + h * 0.17);
  c.fillStyle = '#c03038';
  c.font = `700 ${h * 0.24}px Georgia, serif`;
  c.fillText('?', m, t + h * 0.4);
}
