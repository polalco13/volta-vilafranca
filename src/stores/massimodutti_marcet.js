import { stand, step } from '../passeig/marcet.js';
import { opening } from '../passeig/marcet_shop.js';
import { shop } from './_shop.js';

/** Drawn on the front of Gran Via with x = 0 between its two wide openings; the entrance with the stair lies in the bow. */
const HERE = ['granvia', 15.84],
  { at, face } = stand(...HERE),
  WIDE = [
    [8.48, 13.72],
    [17.86, 23.3],
  ].map(([a, b]) => [a - HERE[1], b - HERE[1]]),
  TOP = 6.66,
  BLACK = 0x171615,
  /** Tint of the panes: next to black in every photograph by day. */
  PANE = 0x2b302f,
  GOODS = [0xb08a5c, 0x232b3a, 0xe6ddcc, 0x4a3a2c, 0x6a6f74, 0x1b1b1d];

export const meta = {
  id: 'massimodutti_marcet',
  name: 'Massimo Dutti',
  names: [],
  on: 'landmark',
  at: [[...at, face]],
  width: [30, 30],
  height: TOP,
  floors: 1,
  source: 'Commons: 173 Cinema Comèdia, 4 January 2016; Passeig de Gràcia 13, 3 August 2016; 152 Monument al Llibre, 13 September 2017; 169 Monument al Llibre, 24 December 2024 (lit letters on the black board, pale curtains and white stands behind the glass). The room behind is inferred.',
};

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W: 30, H: TOP }, 'massimodutti_marcet'),
    { box, rod, plate, put } = k,
    { far } = s,
    q = opening(s, k, { at: [0, 0, 0], rot: [0, 0, 0] });
  WIDE.forEach(([a, b], i) => {
    const m = (a + b) / 2,
      z = -0.42;
    q.shell(a - 0.5, b + 0.5, 0.02, 3.5, z - 0.1, -6.9, { wall: 0x5d5549, floor: 0x5a4d3f, ceil: 0x24211e, lit: 0x2a241c });
    q.shell(a, b, 4.66, TOP, z - 0.06, -1.9, { wall: 0x24211d, floor: 0x1f1c19, ceil: 0x181614, back: 0x2b2722 });
    q.add('paint', box(b - a, 1.0, 0.14, BLACK, m, 4.16, z + 0.02), box(b - a, 0.16, 0.18, 0x24211f, m, 3.6, z + 0.02));
    s.logo('massimodutti', { x: m + 0.2, y: 4.18, z: z + 0.12, h: 0.36, hex: '#f3dcae', glow: 1 });
    q.bars('paint', BLACK, z, 0.09, 0.12, [[a + 0.045, 0, TOP], [b - 0.045, 0, TOP], [m - 1.05, 0, 3.55], [m + 1.05, 0, 3.55]], [[TOP - 0.045, a, b], [4.68, a, b], [0.09, a, b]]);
    q.glass(a, b, 0.14, 3.52, z - 0.02, PANE);
    q.glass(a, b, 4.72, TOP - 0.08, z - 0.02, PANE);
    q.room([box(b - a - 0.3, 0.28, 0.95, 0xe9e6df, m, 0.16, -1.05), Array.from({ length: far ? 1 : 9 }, (_, j) => box(far ? 2.0 : 0.21, 3.0, 0.03, 0xcfc8ba, far ? m : m - 0.9 + j * 0.225, 1.95, -1.72 - (j % 2) * 0.04))], -4);
    q.lamps(a, b, 6, 3.44, [-1.2, -3.2, -5.6], 0xffe2b0);
    for (const x of [a - 0.25, b + 0.25]) q.rail(x, -2.2, -6.6, 1.6, GOODS);
    q.table(m, -4.4, 1.7, 0.9, GOODS, 0x6b5138);
    if (far) return;
    q.dummy(m - 1.9, -1.05, 0.3, GOODS[i], GOODS[1], { skirt: 0 });
    q.dummy(m - 0.5, -1.1, 0.3, GOODS[2], GOODS[3], { skirt: 1 });
    q.dummy(m + 0.6, -1.1, 0.3, GOODS[1], GOODS[4], { skirt: 0 });
    q.dummy(m + 1.9, -1.05, 0.3, GOODS[3], GOODS[5], { skirt: 0 });
    q.person(m + 0.8, -5.4, { turn: 2.7 });
  });

  const c = opening(s, k, step(HERE, ['left', 3.06])),
    l = -1.98,
    r = 1.98,
    z = -0.54,
    top = 6.52;
  c.shell(l - 0.3, r + 0.3, 0.02, top, z - 0.1, -5.6, { wall: 0x3d372f, floor: 0x4a4035, ceil: 0x1f1c19, lit: 0x1c1813 });
  c.bars('paint', BLACK, z, 0.09, 0.12, [[l + 0.045, 0, top], [r - 0.045, 0, top], [-0.62, 0, 2.98], [0.62, 0, 2.98]], [[top - 0.045, l, r], [0.05, l, -0.62], [0.05, 0.62, r]]);
  c.add('paint', box(r - l, 0.26, 0.2, BLACK, 0, 3.12, z + 0.04));
  c.glass(l, r, 3.26, top - 0.05, z - 0.02, PANE);
  c.glass(l, -0.62, 0.1, 2.98, z - 0.02, PANE);
  c.glass(0.62, r, 0.1, 2.98, z - 0.02, PANE);
  const at0 = c.place(0, z + 0.02);
  s.logo('massimodutti', { x: at0.x, y: 4.95, z: at0.z, h: 0.42, hex: '#ffffff', glow: 1, turn: at0.turn });
  c.lamps(l, r, 4, top - 0.06, [-1.6, -3.6], 0xffe2b0);
  const n = far ? 6 : 24;
  /** A flight of the winding stair from [x, y] to [x, y]: pale underside and treads, light bars, a dark rail. */
  const flight = ([x0, y0], [x1, y1], deep, bars) => c.room(Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1),
      w = Math.abs(x1 - x0) / (n - 1),
      x = x0 + (x1 - x0) * t,
      y = y0 + (y1 - y0) * t,
      zz = deep - Math.sin(t * 2.2) * 0.7;
    return [box(w * 1.04, 0.2, 1.1, 0xd2ccbe, x, y - 0.12, zz - 0.5), far ? [] : [-0.25, 0.25].map(d => rod([x + d * w, y, zz], [x + d * w, y + 0.9, zz], 0.013, bars, 0.013, 5)), box(w * 1.06, 0.05, 0.06, 0x2a2622, x, y + 0.92, zz)];
  }), -5, 1.5, 0.9);
  flight([-1.9, 4.75], [1.9, 3.35], -1.5, 0xf0ece2);
  flight([1.6, 2.9], [-1.5, 0.3], -2.6, 0x8d877c);
  if (!far) {
    c.add('chrome', rod([-0.12, 0.7, z + 0.08], [-0.12, 1.7, z + 0.08], 0.018, 0xb8b4aa, 0.018, 7), rod([0.12, 0.7, z + 0.08], [0.12, 1.7, z + 0.08], 0.018, 0xb8b4aa, 0.018, 7));
    c.person(0.9, -4.2, { turn: 2.9 });
    s.add('plain', put(plate([[-0.18, -0.2], [0.18, -0.2], [0.18, 0.2], [-0.18, 0.2]], 0.01, 0xe9e7e0), { at: [24.9 - HERE[1], 4.05, 0.07] }));
  }
  return s.done();
}
