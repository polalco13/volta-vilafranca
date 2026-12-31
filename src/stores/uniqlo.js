import * as M from '../monument.js';
import { ARCHES, SIDES, arch, fall, mitre, onto, spot, stand } from '../passeig/corner18.js';
import { closed } from '../passeig/parts.js';
import { dimmed } from '../passeig/room.js';
import { shop } from './_shop.js';

/** The shop is drawn square to the right pavilion, whose arch is its main door. */
const HOME = stand('R', 1.9),
  ORIGIN = spot('R', 1.9),
  TURN = SIDES.R.ang,
  GLASS = -0.36,
  CEILING = 5.2,
  BACK = -11;

export const meta = {
  id: 'uniqlo',
  name: 'Uniqlo',
  names: [/^uniqlo/i],
  on: 'landmark',
  at: [[...HOME.at, HOME.face]],
  width: [16, 16],
  height: CEILING,
  floors: 1,
  source: 'The front: Mapillary 758343548799799, 10 September 2022, and 10054446104622405 and 10089828384443299, 27 May 2025 (red squares in the arches of the cut corner, the pavilion and the last bay on Gran Via; two bright show windows between them; the shop goes on behind the first-floor windows). Presence: OpenStreetMap node 11021974621, checked 28 October 2023 and 23 October 2026. The room: no photograph found, inferred.',
};

const RED = 0xe5140f,
  DARK = 0x1d1f21,
  WHITE = 0xf1f0ec,
  OAK = 0xc7a57a,
  KNIT = [0xc9282d, 0xe07a2c, 0xe8c23a, 0x6a9a4a, 0x2f7a8a, 0x2a4a8a, 0x5a3a7a, 0xb84a7a, 0xe8e8e4, 0x8a8a8a, 0x1c1c1e, 0xb39a78];

/** Shapes drawn flat on a side of the house, moved into the frame of the shop. */
const seen = (side, list) => M.put(M.put(onto(side, list), { at: [-ORIGIN[0], 0, -ORIGIN[1]] }), { rot: [0, -TURN, 0] });

const local = ([x, z]) => {
  const a = x - ORIGIN[0],
    b = z - ORIGIN[1],
    c = Math.cos(TURN),
    q = Math.sin(TURN);
  return [a * c - b * q, a * q + b * c];
};

export function build(k, detail, o) {
  /** The shop stands on the pavement at the crossing, lower than the house: what belongs to the arches is raised by this. */
  const lift = -fall('R', 1.9, 0),
    roofline = CEILING + lift;
  const s = shop(k, detail, { ...o, W: 16, H: roofline }, 'uniqlo'),
    { far, add } = s,
    { box, rod, put, hash } = k,
    light = { light: 0.92, deep: 0.62, from: 0, to: BACK },
    room = (...list) => s.room(dimmed(list, light));

  const sign = (side, x, y, size) => {
    const [a, b] = local(spot(side, x, -0.24)),
      turn = SIDES[side].ang - TURN;
    add('paint', seen(side, box(size, size, 0.09, RED, x, y, -0.29)));
    if (!far) for (const q of [-0.3, 0.3]) add('metal', seen(side, rod([x + q * size, y + size / 2, -0.29], [x + q * size, y + size / 2 + 0.35, -0.29], 0.008, 0x9a9c9c, 0.008, 5)));
    s.picture(size, size, a, y, b, (c, w, h) => {
      c.fillStyle = '#e5140f';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.font = `700 ${h * 0.45}px 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif`;
      for (const [i, word] of ['UNI', 'QLO'].entries()) {
        const wide = c.measureText(word).width;
        c.save();
        c.translate(w / 2, h * (0.47 + i * 0.4));
        c.scale((w * 0.8) / wide, 1);
        c.fillText(word, 0, 0);
        c.restore();
      }
    }, { px: 220, glow: 1, turn });
  };

  ARCHES.forEach(([side, x, half, foothold, head], n) => {
    const spring = foothold + lift,
      top = head + lift,
      door = n < 2,
      last = n === 4,
      foot = door ? 0 : 0.28,
      low = door || last ? 2.62 + lift : 0,
      steps = far ? 5 : 14,
      outer = closed(arch(x, half, spring, top, foot, steps)),
      inner = closed(arch(x, half - 0.07, spring - 0.04, top - 0.07, foot + (door ? 0 : 0.08), steps));
    add('paint', seen(side, put(k.plate(outer, 0.1, DARK, [inner.map(([a, b]) => [a, Math.max(b, foot + 0.01)])]), { at: [0, 0, GLASS] })));
    add('clear', seen(side, put(k.plate(inner, 0.004, 0xb9c8c9), { at: [0, 0, GLASS] })));
    const sill = door ? 0.01 : 0.28;
    add('plain', seen(side, box(half * 2, sill + 0.6, 0.44, 0xa9a69f, x, (sill - 0.6) / 2, -0.2)));
    if (low) add('paint', seen(side, box(half * 2, 0.11, 0.12, DARK, x, low, GLASS)));
    if (door && !far) {
      add('paint', seen(side, [-1, 1].flatMap(q => [box(0.05, low, 0.06, DARK, x + q * (half - 0.42), low / 2, GLASS), box(0.05, low, 0.06, DARK, x + q * 0.03, low / 2, GLASS)])));
      add('chrome', seen(side, [-1, 1].map(q => rod([x + q * 0.1, 0.75, GLASS + 0.09], [x + q * 0.1, 1.55, GLASS + 0.09], 0.014, 0xc3c5c4, 0.014, 6))));
    }
    if (n === 0) sign(side, x, 4.05 + lift, 1.08);
    if (n === 1) sign(side, x, 4.12 + lift, 1.08);
    if (last) {
      const [a, b] = local(spot(side, x, -0.24));
      s.logo('uniqlo_jp', { x: a, y: 4.0 + lift, z: b, h: 0.7, turn: SIDES[side].ang - TURN, glow: 1 });
    }
    if (door || last) return;
    s.room(seen(side, [box(half * 2 + 0.3, 2.2 + lift, 0.06, OAK, x, 3.95 + lift / 2, -1.75), box(half * 2 + 0.3, 2.6, 0.06, WHITE, x, 1.55, -1.72), box(half * 2 + 0.3, 0.06, 1.35, 0xe4e1da, x, 0.27, -1.08)]));
    add('glow', seen(side, box(half * 2 - 0.1, 0.05, 0.9, 0xf6ead2, x, 4.98 + lift, -1.1)));
    const look = [[0x2a4a8a, 0xd9cfbd], [0xc9282d, 0x2c3140], [0xe8e8e4, 0x5b6b52]];
    look.forEach(([coat, legs], i) => {
      const [a, b] = local(spot(side, x + (i - 1) * 0.68, -1.05 - (i % 2) * 0.2));
      s.dummy(a, b, { y: 0.3, coat, legs, turn: SIDES[side].ang - TURN + (i - 1) * 0.25, skirt: 0 });
    });
  });

  const ring = [spot('C', 10.0, GLASS - 0.1), mitre(3, GLASS - 0.1), mitre(4, GLASS - 0.1), spot('G', 15.9, GLASS - 0.1), spot('G', 15.9, -9), spot('C', 10.0, -9)].map(local),
    roof = [spot('C', 9.9, 0), mitre(3, 0), mitre(4, 0), spot('G', 16, 0), spot('G', 16, -9), spot('C', 9.9, -9)].map(local),
    sheet = (y, hex) => put(k.plate(ring.map(([x, z]) => [x, -z]), 0.03, hex), { rot: [-Math.PI / 2, 0, 0], at: [0, y, 0] }),
    wall = ([a, b], [c, d], hex) => put(box(Math.hypot(c - a, d - b), roofline, 0.05, hex, 0, roofline / 2, 0), { rot: [0, Math.atan2(-(d - b), c - a), 0], at: [(a + c) / 2, 0, (b + d) / 2] });
  room(sheet(0, 0xc9b692), wall(ring[5], ring[0], WHITE), wall(ring[3], ring[4], WHITE));
  add('glow', wall(ring[4], ring[5], 0x4c4943));
  room(put(k.plate(roof.map(([x, z]) => [x, -z]), 0.03, 0x34332f), { rot: [-Math.PI / 2, 0, 0], at: [0, roofline, 0] }));

  if (far) {
    for (const x of [-3, 0, 3]) room(box(2, 1.6, 0.4, 0xb06a4a, x, 0.9, -5));
    return s.done();
  }
  const stand2 = (x, z, seed) => {
    room(box(1.9, 2.3, 0.04, WHITE, x, 1.15, z));
    for (let r = 0; r < 6; r++) {
      room(box(1.9, 0.025, 0.4, WHITE, x, 0.12 + r * 0.37, z + 0.2));
      for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) room(box(0.27, 0.07, 0.3, KNIT[(i + seed + (r > 2 ? 1 : 0)) % KNIT.length], x - 0.78 + i * 0.31, 0.18 + r * 0.37 + j * 0.078, z + 0.2));
    }
  };
  [[-3.6, -5.2, 0], [-1.3, -5.2, 5], [1.3, -5.2, 8], [3.7, -5.4, 2], [-2.4, -7.9, 3], [0, -8.2, 9], [2.4, -8.0, 6]].forEach(q => stand2(...q));
  for (const [x, z, seed] of [[-1.5, -2.7, 1], [1.5, -2.9, 4]]) {
    s.table(x, z, 1.5, 0.9, { h: 0.82, hex: OAK });
    for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) room(box(0.25, 0.035, 0.32, KNIT[Math.floor(hash(i, seed) * KNIT.length)], x - 0.58 + (i % 5) * 0.29, 0.85 + j * 0.037, z + (i < 5 ? 0.21 : -0.21)));
  }
  s.rail(-3.6, -3.3, 1.5, { y: 1.35, colors: [0x26406a, 0xd9d2c6, 0x5b6b52, 0x1c1c1e] });
  s.rail(3.8, -3.6, 1.5, { y: 1.35, colors: [0xe8e8e4, 0xb39a78, 0x8a8a8a, 0x2a4a8a] });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) add('signal', box(1.1, 0.03, 0.09, 0xfff7ea, -3.3 + i * 2.2, roofline - 0.12, -1.6 - j * 2.1));
  s.person(-0.4, -1.7, { turn: 2.9 });
  s.person(0.6, -3.9, { turn: 0.4 });
  s.person(2.7, -2.2, { turn: 4.2 });
  return s.done();
}
