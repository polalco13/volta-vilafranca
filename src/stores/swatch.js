import { SITE } from '../passeig/corner18.js';
import { cutout } from '../passeig/letters.js';
import { CASE, CASES, DOOR, STEEL, at, set } from '../passeig/roca18.js';
import { dimmed } from '../passeig/room.js';
import { shop } from './_shop.js';

const W = SITE.width,
  TOP = 5.45,
  /** Middle and foot of the lit name on the black granite of the cut corner, metres along the front and up. */
  NAME = [17.13, 4.95],
  /** Size of the name against GLYPHS. */
  SCALE = 0.82,
  BACK = -7.6;

export const meta = {
  id: 'swatch',
  name: 'Swatch',
  names: [/^swatch/i],
  on: 'landmark',
  at: [[...SITE.at, SITE.face]],
  width: [W, W],
  height: TOP,
  floors: 1,
  source: 'Presence: OpenStreetMap node 6970913485, Rolex until 2019, Swatch from 27 October 2023, edited 30 May 2024, checked on site 23 October 2026. The lit name on the cut corner: Mapillary 10054446104622405, 27 May 2025. No photograph shows the show cases or the room of Swatch; what lies in them is inferred.',
};

const WHITE = 0xf2f1ed,
  WATCHES = [0xe23b32, 0x1f6fc2, 0xf3c62f, 0x2f9e58, 0xee7d2b, 0x7b4fa0, 0x1c1d20, 0xf0efe9, 0xe6789f, 0x39b3c4];

/** The name as strokes of even width with round corners: lines [[x, y], ...] for each letter, y down from the top of the small letters. */
const GLYPHS = [
  [0.36, [[[0.36, 0], [0, 0], [0, 0.17], [0.36, 0.17], [0.36, 0.34], [0, 0.34]]]],
  [0.54, [[[0, 0], [0, 0.34], [0.27, 0.34], [0.27, 0]], [[0.27, 0.2], [0.27, 0.34], [0.54, 0.34], [0.54, 0]]]],
  [0.36, [[[0, 0], [0.36, 0], [0.36, 0.34], [0, 0.34], [0, 0.17], [0.36, 0.17]]]],
  [0.24, [[[0, -0.12], [0, 0.34], [0.24, 0.34]], [[0, 0], [0.24, 0]]]],
  [0.33, [[[0.33, 0], [0, 0], [0, 0.34], [0.33, 0.34]]]],
  [0.36, [[[0, -0.14], [0, 0.34]], [[0, 0], [0.36, 0], [0.36, 0.34]]]],
];

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W, H: TOP }, 'swatch'),
    { far, add } = s,
    { box, cyl, put, hash } = k,
    room = (list, light = 0.8) => s.room(dimmed(list, { light, deep: light * 0.75, from: 0, to: BACK })),
    colour = (...n) => WATCHES[Math.floor(hash(...n) * WATCHES.length)];

  /** One line of a letter as square bars, for the distant version. */
  const strokes = l => l.slice(1).map(([x1, y1], i) => box(Math.abs(x1 - l[i][0]) + 0.085, Math.abs(y1 - l[i][1]) + 0.085, 0.05, 0xf6f6f2, (x1 + l[i][0]) / 2, 0.34 - (y1 + l[i][1]) / 2, 0));

  const track = 0.13,
    wide = GLYPHS.reduce((t, [w]) => t + w + track, -track);
  let from = (-wide * SCALE) / 2;
  for (const [w, lines] of GLYPHS) {
    const pen = c => {
        c.lineWidth = 0.075;
        c.strokeStyle = '#fff';
        c.lineCap = 'butt';
        c.lineJoin = 'round';
        for (const l of lines) {
          c.beginPath();
          c.moveTo(l[0][0] + 0.05, l[0][1] + 0.2);
          for (let i = 1; i < l.length - 1; i++) c.arcTo(l[i][0] + 0.05, l[i][1] + 0.2, l[i + 1][0] + 0.05, l[i + 1][1] + 0.2, 0.09);
          c.lineTo(l.at(-1)[0] + 0.05, l.at(-1)[1] + 0.2);
          c.stroke();
        }
      },
      letter = far ? lines.flatMap(strokes) : cutout(k, pen, { w: w + 0.1, h: 0.6, d: 0.05, hex: 0xf6f6f2, px: 190 });
    add('glow', set(NAME[0] + from, put(letter, { at: far ? [0, NAME[1], 0.05] : [-0.05 * SCALE, NAME[1] - 0.06 * SCALE, 0.05], scale: [SCALE, SCALE, 1] })));
    from += (w + track) * SCALE;
  }

  for (const [n, [a, b]] of CASES.entries()) {
    const parts = Math.max(1, Math.round((b - a) / (far ? 1.2 : 0.38))),
      step = (b - a) / parts,
      tall = CASE[1] - CASE[0];
    for (let i = 0; i < parts; i++) {
      const u = a + (i + 0.5) * step,
        w = step + 0.03,
        lid = y => box(w, 0.03, 0.66, 0x222528, 0, y, -0.32),
        put3 = list => set(u, list);
      add('clear', put3(k.paint(new k.THREE.PlaneGeometry(step + 0.002, tall - 0.1), 0xc4d0d2, 0, CASE[0] + tall / 2, -0.03)));
      s.room(dimmed(put3([box(w, tall, 0.03, n % 2 ? 0xe6e5e1 : colour(n, 4), 0, CASE[0] + tall / 2, -0.62), box(w, 0.03, 0.62, WHITE, 0, CASE[0] + 0.17, -0.32), box(w, 0.2, 0.62, 0x2a2d30, 0, CASE[0] + 0.06, -0.33), lid(CASE[1] + 0.012), lid(CASE[0] - 0.012)]), { light: 0.95, deep: 0.95 }));
      add('glow', put3(box(w, 0.03, 0.3, 0xf4efe2, 0, CASE[1] - 0.07, -0.3)));
      if (far) continue;
      const hex = colour(i, n),
        y = CASE[0] + 0.185 + (i % 2) * 0.1;
      s.room(dimmed(put3([box(0.12, 0.1 + (i % 2) * 0.1, 0.12, WHITE, 0, CASE[0] + 0.18 + (i % 2) * 0.05, -0.27), box(0.035, 0.26, 0.02, hex, 0, y + 0.18, -0.25), put(cyl(0.036, 0.036, 0.02, hex, 16, 0, 0, 0), { rot: [Math.PI / 2, 0, 0], at: [0, y + 0.18, -0.235] }), put(cyl(0.029, 0.029, 0.006, 0xf4f3ee, 16, 0, 0, 0), { rot: [Math.PI / 2, 0, 0], at: [0, y + 0.18, -0.222] })]), { light: 1, deep: 1 }));
    }
    for (const u of [a + 0.02, b - 0.02]) s.room(set(u, box(0.03, tall, 0.62, 0xd8d6d0, 0, CASE[0] + tall / 2, -0.32)));
  }

  const [d0, d1] = DOOR,
    x0 = at(d0).p[0],
    x1 = at(d1).p[0],
    x = (x0 + x1) / 2,
    w = x1 - x0,
    front = -1.2,
    deep = front - BACK;
  add('matte', box(0.07, 2.84, 0.08, STEEL, x0 + 0.04, 1.42, front), box(0.07, 2.84, 0.08, STEEL, x1 - 0.04, 1.42, front), box(w, 0.1, 0.1, STEEL, x, 2.8, front), box(0.05, 2.3, 0.05, STEEL, x, 1.15, front), box(w, 0.06, 0.06, STEEL, x, 2.33, front));
  add('clear', k.paint(new k.THREE.PlaneGeometry(w, 2.8), 0xc4d0d2, x, 1.4, front));
  room([box(w, 0.03, -front, 0x55585a, x, 0.0, front / 2)]);
  const wideIn = 5.2,
    mid = x0 + wideIn / 2 - 0.05,
    zm = (front + BACK) / 2;
  room([box(wideIn, 0.03, deep, 0xd9d6cf, mid, 0.01, zm), box(0.05, 2.85, deep, WHITE, mid - wideIn / 2, 1.42, zm), box(0.05, 2.85, deep, WHITE, mid + wideIn / 2, 1.42, zm)]);
  add('glow', box(wideIn, 2.85, 0.05, 0xb4b1a8, mid, 1.42, BACK), box(wideIn, 0.03, deep, 0x9c9a92, mid, 2.86, zm));
  if (!far) {
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 4; j++) room([box(0.16, 0.3, 0.03, colour(i, j, 7), mid - 2.2 + i * 0.34, 0.95 + j * 0.42, BACK + 0.06)]);
    room([box(1.5, 0.95, 0.6, WHITE, x + 0.1, 0.48, -4.2), box(0.5, 0.9, 1.9, 0xe3e1db, mid + 1.5, 0.45, -3.6)]);
    s.person(x + 0.2, -4.8, { coat: 0x1c1d20, legs: 0x1c1d20, turn: 0.2 });
    s.person(x - 0.4, -3.1, { turn: 2.9 });
  }
  return s.done();
}
