import { stand } from '../passeig/marcet.js';
import { opening } from '../passeig/marcet_shop.js';
import { letters } from '../passeig/letters.js';
import { shop } from './_shop.js';

const HERE = ['passeig', 14.83],
  { at, face } = stand(...HERE),
  HALF = 2.63,
  TOP = 6.62,
  WHITE = 0xe9e5de,
  SOFT = [0xe8d9cc, 0x3b3f46, 0xd9b7ae, 0xf1ede6, 0x8f9a8c, 0x1f2226, 0xc9c2b8, 0xb8a7c0];

export const meta = {
  id: 'oysho',
  name: 'Oysho',
  names: [/^oysho/i],
  on: 'landmark',
  at: [[...at, face]],
  width: [2 * HALF, 2 * HALF],
  height: TOP,
  floors: 1,
  source: 'White grid with the ring and the letters: Commons, 154 Cinema Comèdia, 4 January 2016; Mapillary 153549020075118, 18 November 2017; Mapillary 688673723800461 and 3987693978145991, 27 May 2025 (the same ring and letters). The room behind is inferred from the pale lit walls seen in 2017.',
};

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W: 2 * HALF, H: TOP }, 'oysho'),
    { box, put, torus } = k,
    { far } = s,
    q = opening(s, k, { at: [0, 0, 0], rot: [0, 0, 0] }),
    z = -0.58,
    y = 5.02,
    r = 1.3;
  q.shell(-HALF, HALF, 0.12, TOP, z - 0.1, -9.5, { wall: 0xeee3d2, floor: 0xd8c4b0, ceil: 0xf6f1e8, lit: 0x7a6b50 });
  q.add('plain', box(2 * HALF, 0.22, 0.5, 0xcdb8a8, 0, 0.0, -0.36));
  q.bars('paint', WHITE, z, 0.09, 0.12, [[-HALF + 0.045, 0.1, TOP], [HALF - 0.045, 0.1, TOP], [-1.62, 0.1, TOP], [1.62, 0.1, TOP], [-0.78, 2.72, 3.55], [0, 2.72, 3.55], [0.78, 2.72, 3.55]], [[TOP - 0.045, -HALF, HALF], [3.55, -HALF, HALF], [2.72, -HALF, HALF], [4.32, -HALF, -1.62], [5.08, -HALF, -1.62], [5.85, -HALF, HALF], [4.32, 1.62, HALF], [5.08, 1.62, HALF], [0.16, -HALF, -0.75], [0.16, 0.85, HALF]]);
  q.bars('paint', WHITE, z - 0.03, 0.12, 0.1, [[-0.75, 0.1, 2.72], [0.85, 0.1, 2.72]], []);
  q.glass(-HALF, HALF, 2.76, TOP - 0.08, z - 0.02);
  q.glass(-HALF, -0.75, 0.18, 2.7, z - 0.02);
  q.glass(0.85, HALF, 0.18, 2.7, z - 0.02);
  if (far) s.text('OYSHO', { x: 0, y, z: z + 0.2, h: 0.5, hex: '#6d6a66', font: "'Didot', 'Bodoni 72', serif", weight: 400 });
  else {
    q.add('metal', put(torus(r, 0.05, 0xd2cfc9), { at: [0, y, z + 0.14] }));
    q.add('metal', put(letters(k, 'OYSHO', { h: 0.56, d: 0.07, hex: 0xcfccc6, font: "'Didot', 'Bodoni 72', 'Times New Roman', serif", weight: 700, track: 0.05 }).shapes, { at: [0, y - 0.28, z + 0.17] }));
  }
  q.lamps(-HALF, HALF, 6, TOP - 0.05, [-1.5, -3.4, -5.6]);
  for (const x of [-HALF + 0.35, HALF - 0.35]) for (const h of [1.5, 2.7]) q.rail(x, -1.6, -8.8, h, SOFT, 0.7);
  q.table(-0.3, -3.2, 1.5, 0.9, SOFT, 0xf0ebe2);
  q.table(0.5, -5.6, 1.5, 0.9, SOFT, 0xf0ebe2);
  if (!far) {
    q.dummy(-1.9, -1.25, 0.14, 0xd9b7ae, 0x3b3f46, { skirt: 0 });
    q.dummy(-1.25, -1.45, 0.14, 0x8f9a8c, 0x1f2226, { skirt: 0 });
    q.dummy(1.7, -1.25, 0.14, 0xf1ede6, 0xc9c2b8, { skirt: 0 });
    q.person(0.3, -4.2, { turn: 2.4, y: 0.12 });
    q.person(-0.8, -6.2, { turn: 0.5, y: 0.12 });
  }
  return s.done();
}
