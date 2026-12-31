import { FRONTS } from '../passeig/houses.js';
import { cutout, letters } from '../passeig/letters.js';
import { dimmed } from '../passeig/room.js';
import { shop } from './_shop.js';

const SITE = FRONTS[22],
  W = SITE.width,
  /** The two wide openings, from the left end of the front. */
  OPEN = [
    [2.93, 5.06],
    [5.76, 7.72],
  ].map(([a, b]) => [a - W / 2, b - W / 2]),
  TOP = 3.84,
  BACK = -11.5;

export const meta = {
  id: 'mangokids',
  name: 'Mango Kids',
  names: [/^mango kids/i, /^mango$/i],
  on: 'landmark',
  at: [[...SITE.at, SITE.face]],
  width: [W, W],
  height: TOP,
  floors: 1,
  source: 'The front and the letters: Commons, Passeig de Gràcia 22, 3 November 2016. The room as refitted in March 2023: press photograph of Mango Fashion Group, 22 March 2023 (white shelves, oak play wall with round holes, stair with a blue rail). No photograph of the front after the refit was found.',
};

const WHITE = 0xf1efe9,
  OAK = 0xc99a63,
  KIDS = [0xd8432f, 0x1f4fa8, 0x243450, 0xf0ede4, 0x5b7f6a, 0xe7b8b6, 0x9fb9d4, 0xd9c9a8, 0x3a3f4a, 0xb9cfa6];

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W, H: TOP }, 'mangokids'),
    { far, add } = s,
    { box, cyl, rod, put, hash } = k,
    x0 = OPEN[0][0] - 0.1,
    x1 = OPEN[1][1] + 0.1,
    mid = (x0 + x1) / 2,
    w = x1 - x0,
    room = (...list) => s.room(dimmed(list, { light: 0.72, deep: 0.5, from: 0, to: BACK })),
    colour = (i, j) => KIDS[Math.floor(hash(i, j) * KIDS.length)];

  for (const [a, b] of OPEN) {
    const x = (a + b) / 2,
      wide = b - a;
    add('paint', box(0.05, TOP, 0.12, 0x2b2826, a + 0.025, TOP / 2, -0.5), box(0.05, TOP, 0.12, 0x2b2826, b - 0.025, TOP / 2, -0.5), box(wide, 0.1, 0.14, 0x2b2826, x, TOP - 0.05, -0.5));
    add('clear', k.paint(new k.THREE.PlaneGeometry(0.42, TOP - 0.12), 0xc3cccb, a + 0.27, TOP / 2, -0.52), k.paint(new k.THREE.PlaneGeometry(0.42, TOP - 0.12), 0xc3cccb, b - 0.27, TOP / 2, -0.52));
    add('chrome', rod([a + 0.5, 0.35, -0.52], [a + 0.5, 1.75, -0.52], 0.016, 0xb9bbba, 0.016, 7), rod([b - 0.5, 0.35, -0.52], [b - 0.5, 1.75, -0.52], 0.016, 0xb9bbba, 0.016, 7));
    add('paint', box(0.13, 1.35, 0.06, 0x8d8f90, a + 0.22, 0.78, -0.62), box(0.13, 1.35, 0.06, 0x8d8f90, b - 0.22, 0.78, -0.62));
    room(box(wide, 0.03, 0.62, 0x4a4844, x, 0.005, -0.3));
  }
  if (far) s.text('MANGO KIDS', { x: 1.2, y: 4.2, z: 0.08, h: 0.36, hex: '#eceae4', weight: 600, gap: 0.12 });
  else {
    add('plain', put(letters(k, 'MANGO', { h: 0.38, d: 0.05, hex: 0xe9e8e3, font: "'Futura', 'Century Gothic', 'Avenir Next', sans-serif", weight: 500, track: 0.1 }).shapes, { at: [4.57 - W / 2, 4.03, 0.06] }));
    const strokes = [[[0.05, 0.02], [0.05, 0.6]], [[0.34, 0.08], [0.07, 0.33], [0.36, 0.55]], [[0.46, 0.28], [0.46, 0.55]], [[0.46, 0.14], [0.46, 0.145]], [[0.6, 0.18], [0.6, 0.55], [0.72, 0.54], [0.83, 0.45], [0.83, 0.3], [0.74, 0.2], [0.6, 0.18]], [[1.16, 0.22], [1.07, 0.16], [0.97, 0.22], [0.98, 0.32], [1.13, 0.39], [1.15, 0.49], [1.05, 0.55], [0.94, 0.49]]];
    add('plain', put(cutout(k, c => {
      c.lineCap = c.lineJoin = 'round';
      c.lineWidth = 0.052;
      c.strokeStyle = '#fff';
      for (const l of strokes) {
        c.beginPath();
        l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.stroke();
      }
    }, { w: 1.25, h: 0.65, d: 0.05, hex: 0xe9e8e3, px: 180 }), { at: [6.42 - W / 2, 3.96, 0.06] }));
  }

  const deep = -BACK - 0.64,
    zm = (BACK - 0.64) / 2;
  room(box(w, 0.03, deep, 0xded6c8, mid, 0, zm), box(w, 0.03, deep, 0xeeebe4, mid, TOP + 0.02, zm), box(0.05, TOP, deep, WHITE, x0, TOP / 2, zm), box(0.05, TOP, deep, 0xe6dfd0, x1, TOP / 2, zm));
  add('glow', box(w, TOP, 0.05, 0x857d6e, mid, TOP / 2, BACK), box(w - 0.1, 0.02, deep - 0.2, 0x5f5a50, mid, TOP + 0.0, zm));
  const wall = side => {
    const x = side < 0 ? x0 + 0.24 : x1 - 0.24;
    for (let b = 0; b < (far ? 1 : 6); b++) {
      const z = -1.4 - b * 1.45,
        deep = far ? 8.2 : 1.36,
        zz = far ? -5.2 : z;
      for (const y of [0.32, 1.42, 1.72, 2.62]) room(box(0.4, 0.025, deep, WHITE, x, y, zz));
      if (far) {
        room(box(0.3, 0.8, deep, 0x6f86a8, x, 0.95, zz), box(0.3, 0.7, deep, 0xc9beb0, x, 2.2, zz));
        break;
      }
      for (const q of [-0.68, 0.68]) room(box(0.035, 2.75, 0.035, WHITE, x - side * 0.16, 1.38, z + q));
      for (const [y, n] of [[1.36, 13], [2.56, 13]]) {
        room(rod([x, y, z - 0.66], [x, y, z + 0.66], 0.011, 0xe4e2dc, 0.011, 5));
        for (let i = 0; i < n; i++) {
          const tall = 0.42 + 0.18 * hash(i + b * 7, y * 10);
          room(box(0.3, tall, 0.05, KIDS[Math.floor(((i / n) * 4 + b * 2.7 + (side > 0 ? 3 : 0) + y) % 10)], x, y - 0.03 - tall / 2, z - 0.6 + (i * 1.2) / (n - 1)));
        }
      }
      for (const y of [1.75, 2.65]) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) room(box(0.26, 0.04, 0.24, colour(i + b * 5 + y, j + side), x, y + j * 0.045, z - 0.5 + i * 0.33));
    }
  };
  wall(-1);
  wall(1);

  const table = (x, z, wide, deep, seed) => {
    room(box(wide, 0.05, deep, seed % 2 ? 0xe9e2d4 : OAK, x, 0.86, z), box(wide - 0.1, 0.03, deep - 0.06, OAK, x, 0.36, z));
    for (const a of [-1, 1]) for (const b of [-1, 1]) room(box(0.03, 0.85, 0.03, WHITE, x + a * (wide / 2 - 0.04), 0.42, z + b * (deep / 2 - 0.04)));
    if (far) return room(box(wide * 0.8, 0.16, deep * 0.8, 0xd06a55, x, 0.95, z));
    for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) room(box(0.24, 0.035, 0.3, colour(i + seed, 5), x - wide / 2 + 0.2 + (i % 5) * ((wide - 0.4) / 4), 0.9 + j * 0.037, z + (i < 5 ? 0.2 : -0.2) * (deep / 0.9)));
  };
  table(-0.3, -3.1, 1.5, 0.95, 1);
  table(1.95, -2.7, 1.3, 0.95, 4);
  table(1.6, -5.2, 1.5, 0.95, 7);

  if (!far) {
    const ring = (x, z, r) => {
      const n = 26;
      room(put(k.torus(r, 0.014, 0xc8c9c7), { rot: [Math.PI / 2, 0, 0], at: [x, 1.24, z] }));
      for (const a of [0.5, 2.6, 4.7]) room(rod([x + Math.cos(a) * r, 0, z + Math.sin(a) * r], [x + Math.cos(a) * r, 1.24, z + Math.sin(a) * r], 0.014, 0xd9d9d6, 0.014, 6));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        room(put(box(0.34, 0.44, 0.06, i < 11 ? 0xd8432f : i < 18 ? 0x1c54b8 : 0xf3f1ec, 0, 0, 0), { rot: [0, -a, 0], at: [x + Math.cos(a) * r, 0.98, z + Math.sin(a) * r] }));
      }
    };
    ring(-0.35, -1.55, 0.42);
    s.rail(2.2, -1.35, 0.9, { y: 1.28, colors: [0x26406a, 0xe9c4c4, 0x26406a, 0xd9d2c6], long: 0.55 });
  }

  const zb = BACK + 1.1;
  room(box(2.0, TOP, 0.06, OAK, 0.55, TOP / 2, zb), box(1.6, TOP, 0.05, 0xece5d6, -1.2, TOP / 2, zb - 0.4));
  if (!far) {
    const hole = (x, y, r, hex) => room(put(cyl(r, r, 0.02, hex, 22, 0, 0, 0), { rot: [Math.PI / 2, 0, 0], at: [x, y, zb + 0.04] }));
    hole(0.1, 0.72, 0.42, 0xf6efdd);
    hole(0.1, 2.3, 0.42, 0xfaf4e6);
    hole(1.15, 0.72, 0.5, 0xc9593c);
    for (let i = 0; i < 7; i++) room(box(1.0, 0.17, 0.28, 0xb8c7d6, 2.35, 0.085 + i * 0.17, zb + 0.4 - i * 0.28));
    room(rod([1.86, 0.95, zb + 0.5], [1.86, 2.2, zb - 1.3], 0.025, 0x2f7ec2, 0.025, 6), rod([2.84, 0.95, zb + 0.5], [2.84, 2.2, zb - 1.3], 0.025, 0x2f7ec2, 0.025, 6));
  }
  for (const x of [-0.35, 1.9]) for (let i = 0; i < (far ? 2 : 6); i++) {
    if (!far) room(cyl(0.05, 0.05, 0.14, WHITE, 8, x, TOP - 0.12, -1 - i * 1.6));
    add('signal', cyl(0.042, 0.042, 0.012, 0xfff3de, 8, x, TOP - 0.2, -1 - i * (far ? 4 : 1.6)));
  }
  if (!far) {
    s.person(0.95, -2.2, { coat: 0x7d8f6b, legs: 0x32343c, turn: 2.8, long: true });
    s.person(1.25, -2.35, { coat: 0xe7b13a, legs: 0x3a5a86, turn: 2.4, tall: 1.12 });
    s.person(-0.9, -4.2, { coat: 0x26282d, legs: 0x26282d, turn: 0.6 });
  }
  return s.done();
}
