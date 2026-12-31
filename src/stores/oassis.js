import { FRONTS } from '../passeig/houses.js';
import { letters } from '../passeig/letters.js';
import { dimmed, foliage } from '../passeig/room.js';
import { shop } from './_shop.js';

const SITE = FRONTS[24],
  W = SITE.width,
  /** The three openings of the house, from the left end of its front, and how far back the glass stands in them. */
  OPEN = [
    [0.77, 2.83],
    [3.29, 7.13],
    [7.61, 9.65],
  ].map(([a, b]) => [a - W / 2, b - W / 2]),
  TOP = 4.65,
  SILL = 2.92,
  GLASS = -0.6;

export const meta = {
  id: 'oassis',
  name: 'Oassis Natural Cooking',
  names: [/^oassis/i],
  on: 'landmark',
  at: [[...SITE.at, SITE.face]],
  width: [W, W],
  height: TOP,
  floors: 1,
  source: 'The front: Albert Esteves, Pobles de Catalunya, 2021 and 2022, and the Cadastre’s photograph of the house. The room: NAN Arquitectura, 14 March 2019 (tiled bar, oak table, wicker lamps, ivy, blue ring).',
};

const STEEL = 0x3a3c3d,
  OAK = 0xb58452,
  YELLOW = 0xd9a62a,
  BLUE = 0x1f3f8f,
  GOLD = 0xc99a52;

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W, H: TOP }, 'oassis'),
    { far, add } = s,
    { box, cyl, rod, lathe, put, hash } = k,
    DEEP = 7.2,
    /** Everything that stands in the dining room. */
    room = (...list) => s.room(dimmed(list, { from: GLASS, to: GLASS - DEEP }));

  // ---------- the steel frames: a grid of small panes over a transom, tall panes below, two glazed doors in the middle
  for (const [n, [x0, x1]] of OPEN.entries()) {
    const w = x1 - x0,
      x = (x0 + x1) / 2,
      cols = Math.round(w / 0.35),
      rows = 5,
      z = GLASS;
    add('paint', box(w, 0.14, 0.12, STEEL, x, SILL + 0.02, z + 0.03), box(w, 0.06, 0.08, STEEL, x, TOP - 0.03, z), box(0.05, TOP, 0.08, STEEL, x0 + 0.025, TOP / 2, z), box(0.05, TOP, 0.08, STEEL, x1 - 0.025, TOP / 2, z), box(w, 0.08, 0.1, STEEL, x, 0.04, z));
    if (!far) {
      for (let i = 1; i < cols; i++) add('paint', box(0.022, TOP - SILL, 0.04, STEEL, x0 + (w * i) / cols, (TOP + SILL) / 2, z));
      for (let j = 1; j < rows; j++) add('paint', box(w, 0.022, 0.04, STEEL, x, SILL + ((TOP - SILL) * j) / rows, z));
    }
    const posts = n === 1 ? [0.26, 0.5, 0.74] : [0.5];
    for (const u of posts) add('paint', box(0.05, SILL, 0.07, STEEL, x0 + w * u, SILL / 2, z));
    add('clear', k.paint(new k.THREE.PlaneGeometry(w, TOP - SILL), 0xb4c0be, x, (TOP + SILL) / 2, z - 0.01));
    for (let i = 0; i <= posts.length; i++) {
      const a = i ? posts[i - 1] : 0,
        b = posts[i] ?? 1,
        door = n === 1 && (i === 1 || i === 2);
      if (door && !far) {
        const dx = x0 + w * (i === 1 ? a : b),
          dw = w * (b - a),
          turn = i === 1 ? 1.15 : -1.15,
          leaf = [box(0.05, SILL - 0.1, 0.05, STEEL, 0.025, SILL / 2, 0), box(0.05, SILL - 0.1, 0.05, STEEL, dw - 0.03, SILL / 2, 0), box(dw, 0.07, 0.05, STEEL, dw / 2, 0.12, 0), box(dw, 0.05, 0.05, STEEL, dw / 2, SILL - 0.08, 0), rod([dw - 0.12, 0.85, 0.05], [dw - 0.12, 1.35, 0.05], 0.014, 0xb0b2b1, 0.014, 6)],
          pane = [k.paint(new k.THREE.PlaneGeometry(dw - 0.08, SILL - 0.2), 0xb4c0be, dw / 2, SILL / 2, 0)],
          set = { at: [dx, 0, z - 0.02], rot: [0, i === 1 ? turn : Math.PI + turn, 0] };
        add('paint', put(leaf, set));
        add('clear', put(pane, set));
      } else if (!door) add('clear', k.paint(new k.THREE.PlaneGeometry(w * (b - a), SILL), 0xb4c0be, x0 + (w * (a + b)) / 2, SILL / 2, z - 0.01));
    }
    room(box(w, 0.03, 0.62, 0x6f6a64, x, 0.005, z / 2));
  }

  // ---------- the name: golden channel letters with bulbs before the small panes, the line below on the transom, a red tube under it
  const mid = (OPEN[1][0] + OPEN[1][1]) / 2 - 0.35;
  if (far) s.text('OASSIS', { x: mid, y: 3.6, z: GLASS + 0.14, h: 0.4, hex: '#d8ab62', weight: 500, glow: 0.8, gap: 0.12 });
  else {
    const name = letters(k, 'OASSIS', { h: 0.42, d: 0.07, hex: GOLD, weight: 500, track: 0.14 });
    add('gold', put(name.shapes, { at: [mid, 3.38, GLASS + 0.12] }));
    const glowing = letters(k, 'OASSIS', { h: 0.4, d: 0.012, hex: 0xe0b878, weight: 300, track: 0.17 });
    add('signal', put(glowing.shapes, { at: [mid, 3.39, GLASS + 0.185] }));
    add('gold', put(letters(k, 'NATURAL COOKING', { h: 0.105, d: 0.025, hex: GOLD, weight: 700, track: 0.12 }).shapes, { at: [mid, 2.9, GLASS + 0.1] }));
    add('paint', box(1.7, 0.03, 0.03, STEEL, mid, 3.36, GLASS + 0.1));
  }
  s.text('LOVELY PIZZA', { x: mid + 0.15, y: 2.6, z: GLASS - 0.12, h: 0.2, hex: '#ff3b34', weight: 300, glow: 1, room: 1 });
  const left = (OPEN[0][0] + OPEN[0][1]) / 2;
  s.text('OASSIS', { x: left - 0.4, y: 1.62, z: GLASS + 0.004, h: 0.13, hex: '#f4f2ec', weight: 500, gap: 0.1 });
  if (!far) {
    const disc = (c, w, h, f) => {
      c.strokeStyle = c.fillStyle = '#f4f2ec';
      c.lineWidth = w * 0.03;
      c.beginPath();
      c.arc(w / 2, h / 2, w * 0.44, 0, 7);
      c.stroke();
      f(c, w, h);
    };
    s.picture(0.36, 0.36, left - 0.62, 1.2, GLASS + 0.005, (c, w, h) => disc(c, w, h, () => { for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(w / 2, h * 0.86); c.quadraticCurveTo(w * (0.5 + (i - 4) * 0.05), h * 0.5, w * (0.5 + (i - 4) * 0.085), h * (0.2 + Math.abs(i - 4) * 0.05)); c.stroke(); } }), { clear: 1, px: 300 });
    s.picture(0.36, 0.36, left - 0.16, 1.2, GLASS + 0.005, (c, w, h) => disc(c, w, h, () => { c.font = `700 ${h * 0.12}px Cabin, sans-serif`; c.textAlign = 'center'; for (const [i, t] of ['HEALTHY', 'NATURAL', 'COOKING'].entries()) c.fillText(t, w / 2, h * (0.4 + i * 0.15)); }), { clear: 1, px: 300 });
    add('gold', put(letters(k, '24', { h: 0.16, d: 0.02, hex: 0x8a6a42, font: "'Times New Roman', Times, serif", weight: 700 }).shapes, { at: [W / 2 - 0.21, 4.95, 0.002] }));
  }

  // ---------- the room, seven metres deep: oak floor, white bricks, raw concrete, ivy under the ceiling
  const back = GLASS - DEEP,
    zm = GLASS - DEEP / 2;
  room(box(W - 0.75, 0.03, DEEP, 0x7d5f42, 0.225, 0, zm), box(W - 0.75, 0.03, DEEP, 0x57544e, 0.225, TOP - 0.05, zm), box(0.05, TOP, DEEP, 0xb3ada2, -W / 2 + 0.62, TOP / 2, zm), box(0.05, TOP, DEEP, 0xd3cec2, W / 2 - 0.17, TOP / 2, zm));
  add('glow', box(W - 0.3, TOP, 0.05, 0x5a4a36, 0, TOP / 2, back));
  if (!far) {
    for (let i = 0; i < 25; i++) room(box(0.012, 0.004, DEEP, 0x5d452e, -W / 2 + 0.78 + i * 0.36, 0.018, zm));
    for (let j = 0; j < 30; j++) room(box(W * 0.5, 0.008, 0.01, 0xbdb7aa, W * 0.23, 0.3 + j * 0.15, back + 0.03));
  }
  for (const x of [OPEN[0][1] + 0.23, OPEN[1][1] + 0.24]) room(box(0.42, TOP, 0.42, 0x8f8a82, x, TOP / 2, GLASS - 3.1), box(0.44, 1.1, 0.44, 0x2c2d2f, x, 0.55, GLASS - 3.1));

  const ringAt = [2.4, 3.15, back + 0.06];
  room(put(k.torus(0.62, 0.13, BLUE), { at: ringAt, scale: [1, 1, 0.12] }));
  s.picture(2.4, 0.5, 2.3, 1.98, back + 0.05, (c, w, h) => { c.fillStyle = '#1a2f6a'; c.font = `900 ${h * 0.5}px Cabin, sans-serif`; c.textAlign = 'center'; c.fillText('YOU ARE HERE', w / 2, h * 0.46); c.font = `700 ${h * 0.3}px Cabin, sans-serif`; c.fillText('(FINALLY)', w / 2, h * 0.88); }, { clear: 1, room: 0.3 });

  const barZ = GLASS - 5.3;
  room(box(4.2, 1.02, 0.6, YELLOW, 2.3, 0.51, barZ), box(4.4, 0.07, 0.78, OAK, 2.3, 1.06, barZ + 0.04), box(4.0, 0.04, 0.3, 0xd0ccc2, 2.3, 1.62, back + 0.22), box(4.0, 0.04, 0.3, 0xd0ccc2, 2.3, 1.98, back + 0.22));
  if (!far) {
    for (let i = 0; i <= 28; i++) room(box(0.006, 1.0, 0.004, 0xb98a1e, 0.2 + i * 0.15, 0.51, barZ + 0.302));
    for (let j = 1; j < 7; j++) room(box(4.2, 0.006, 0.004, 0xb98a1e, 2.3, j * 0.15, barZ + 0.302));
    for (const y of [1.64, 2.0]) for (let i = 0; i < 22; i++) room(cyl(0.035, 0.035, 0.2 + 0.08 * hash(i, 4), [0x2f4a2c, 0x6a3a22, 0xc9c4b2, 0x20242a][i % 4], 7, 0.5 + i * 0.17, y + 0.12, back + 0.22));
    for (let i = 0; i < 6; i++) {
      const x = 0.65 + i * 0.66,
        z = barZ + 0.72;
      room(box(0.4, 0.05, 0.38, 0x4a2c1c, x, 0.74, z), box(0.4, 0.26, 0.04, 0x4a2c1c, x, 0.92, z + 0.18));
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) room(rod([x + a * 0.15, 0.72, z + b * 0.14], [x + a * 0.21, 0, z + b * 0.2], 0.01, 0x18191a, 0.01, 5));
    }
    s.person(1.3, barZ - 0.55, { coat: 0x3f6a86, arms: 'fwd', turn: 0.1, long: true });
    s.person(2.9, barZ - 0.5, { coat: 0x3f6a86, arms: 'fwd', turn: -0.3, long: true });
  }

  const table = (x, z, w, d) => {
    room(box(w, 0.06, d, OAK, x, 0.75, z));
    for (const a of [-1, 1]) for (const b of [-1, 1]) room(box(0.08, 0.72, 0.08, 0x2a2a2a, x + a * (w / 2 - 0.12), 0.36, z + b * (d / 2 - 0.12)));
  };
  const chair = (x, z, turn, hex) => {
    if (far) return room(box(0.42, 0.85, 0.42, hex, x, 0.42, z));
    const g = [box(0.42, 0.06, 0.42, hex, 0, 0.46, 0), box(0.42, 0.24, 0.045, hex, 0, 0.78, -0.2)];
    for (const a of [-1, 1]) g.push(rod([a * 0.19, 0, 0.18], [a * 0.19, 0.44, 0.18], 0.012, 0x1c1c1d, 0.012, 5), rod([a * 0.19, 0, -0.2], [a * 0.19, 0.9, -0.21], 0.012, 0x1c1c1d, 0.012, 5));
    room(put(g, { at: [x, 0, z], rot: [0, turn, 0] }));
  };
  const plant = (x, y, z, r, seed) => {
    const g = [cyl(r * 0.7, r * 0.55, r * 1.1, 0xcfc8ba, 10, x, y + r * 0.55, z)];
    for (let i = 0; i < 9; i++) {
      const a = hash(i, seed) * 6.28,
        e = 0.35 + hash(i, seed + 2) * 0.6;
      g.push(put(k.body([{ at: [0, 0, 0], r: [r * 0.05, r * 0.03] }, { at: [0, r * 1.3, r * 0.2], r: [r * 0.24, r * 0.03] }, { at: [0, r * 2.4, r * 0.8], r: [r * 0.02, r * 0.01] }], [0x3f6b34, 0x56813f, 0x2f5a30][i % 3], 5), { at: [x, y + r, z], rot: [e * 0.7, a, 0] }));
    }
    room(g);
  };
  table(-0.6, GLASS - 2.0, 3.1, 0.95);
  for (let i = 0; i < 5; i++) for (const q of [-1, 1]) chair(-1.8 + i * 0.6, GLASS - 2.0 + q * 0.72, q > 0 ? Math.PI : 0, YELLOW);
  if (!far) {
    plant(-1.2, 0.78, GLASS - 2.0, 0.1, 3);
    plant(0.2, 0.78, GLASS - 1.95, 0.1, 8);
    for (const [x, c] of [[-0.75, 0xd8582a], [-0.2, 0xd8d2c2]]) room(cyl(0.05, 0.045, 0.13, c, 10, x, 0.845, GLASS - 2.05));
    s.person(-1.85, GLASS - 2.75, { sit: 0.46, turn: 0, coat: 0xb0492f });
    s.person(0.55, GLASS - 1.3, { sit: 0.46, turn: Math.PI, coat: 0x31465c });
  }
  for (const [x, z] of [[-3.5, -1.5], [-3.5, -3.2], [3.55, -1.5], [3.55, -3.0]]) {
    room(cyl(0.38, 0.38, 0.04, OAK, 18, x, 0.74, GLASS + z), cyl(0.03, 0.03, 0.72, 0x1c1c1d, 8, x, 0.37, GLASS + z), cyl(0.22, 0.24, 0.02, 0x1c1c1d, 12, x, 0.012, GLASS + z));
    chair(x - 0.55, GLASS + z, Math.PI / 2, 0xa8562a);
    chair(x + 0.55, GLASS + z, -Math.PI / 2, 0xa8562a);
    if (!far) plant(x, 0.76, GLASS + z, 0.07, Math.round(x * 7 + z * 3));
  }

  // ---------- lamps: wicker shades dipped in blue over the long table, black bells over the bar
  const wicker = (x, z, y, r, tall) => {
    const rim = [[r * 0.5, 0], [r * 0.86, tall * 0.18], [r, tall * 0.45], [r * 0.84, tall * 0.78], [r * 0.42, tall]],
      tone = t => (t < 0.4 ? 0x3f6fc4 : t < 0.62 ? 0x8fb0dc : 0xe6dcc8);
    for (let i = 0; i < rim.length - 1; i++) room(put(lathe([rim[i], rim[i + 1]], tone(rim[i][1] / tall), far ? 7 : 16), { at: [x, y, z] }));
    room(box(0.012, TOP - y - tall, 0.012, 0x222222, x, (TOP + y + tall) / 2, z));
    add('signal', cyl(r * 0.44, r * 0.44, 0.02, 0xd8b070, 10, x, y + 0.02, z));
  };
  for (const [x, z, y, r, t] of [[-1.7, -1.7, 2.5, 0.2, 0.62], [-1.1, -2.3, 2.2, 0.24, 0.8], [-0.5, -1.8, 2.6, 0.26, 0.5], [0.15, -2.2, 2.3, 0.22, 0.9], [0.75, -1.7, 2.55, 0.28, 0.58]]) wicker(x, GLASS + z, y, r, t);
  for (let i = 0; i < 4; i++) s.hang(0.8 + i * 1.0, barZ + 0.1, 2.35, { top: TOP - 0.1, r: 0.17, hex: 0xc99a5c });
  for (const x of [-3.75, 3.55]) for (const z of [-1.5, -3.1]) s.hang(x, GLASS + z, 2.2, { top: TOP - 0.1, r: 0.19, hex: 0xc99a5c, shade: 0x9a9da0 });
  if (far) room(box(W - 0.6, 0.3, 4.4, 0x2c4d26, 0, TOP - 0.25, GLASS - 2.9));
  else room(foliage(k, 2600, [-W / 2 + 0.75, W / 2 - 0.4, TOP - 0.95, TOP - 0.06, GLASS - 5, GLASS - 0.4], { size: 0.11, seed: 5 }));
  s.spots(TOP - 0.12, { nx: 6, zs: [GLASS - 0.7, GLASS - 3.4], r: 0.04, hex: 0xbfa888 });
  return s.done();
}
