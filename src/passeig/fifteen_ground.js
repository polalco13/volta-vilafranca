import * as M from '../monument.js';
import { letters } from './letters.js';
import { box, plate, ring, stone, wire } from './parts.js';
import { console_, level } from './fifteen.js';

const DOOR = { x: 0.06, half: 1.06, spring: 4.33, rise: 0.28, back: -0.4 },
  /** The openings of the two shops: left, right, and their stone frames. The left ends are counted from the corner of the house. */
  SHOPS = [
    { open: [1.9, 5.74], frame: [1.58, 6.0] },
    { open: [11.45, 15.24], frame: [11.2, 15.54] },
  ],
  HEAD = 4.12,
  LINTEL = 4.42,
  /** Heights between which the raised stones of a course stand. The band at 2.28 m is a dark moulding. */
  COURSES = [[0.97, 1.36], [1.4, 1.77], [1.81, 2.24], [2.49, 2.83], [2.87, 3.24], [3.28, 3.67], [3.71, 4.08], [4.12, 4.52]],
  ABOVE = [[4.56, 4.93], [4.97, 5.3]],
  CROWN = 5.31;

const IRON = 0x414341,
  /** The steel of the door leaf. */
  LEAF = 0x535654,
  STEEL = 0x9c9e97;

/** The arch of the house door as an open line, d outside its opening, from foot to foot. */
function arch(d = 0, foot = -0.6) {
  const { x, half, spring, rise } = DOOR,
    R = (half * half + rise * rise) / (2 * rise),
    a = Math.asin(half / R),
    n = M.seg(18, 6),
    line = [];
  for (let i = 0; i <= n; i++) {
    const t = -a + (2 * a * i) / n;
    line.push([x + Math.sin(t) * R, spring + rise - R + Math.cos(t) * R]);
  }
  const all = [[x - half, foot], ...line, [x + half, foot]];
  return d ? M.offset(all, -d, false) : all;
}

const closed = line => [line[0], line.at(-1), ...line.slice(1, -1).reverse()];

/** The ground floor: raised courses, two shop openings in flat frames, the arched house door with its dated keystone. */
export function ground(h, k, W) {
  const { near } = h,
    H = W / 2,
    X = v => v - H,
    doorway = arch(0.24),
    shops = SHOPS.map(({ open: [a, b] }) => box(X(a), X(b), -0.6, HEAD)),
    bites = [shops[0], closed(doorway), shops[1]].flatMap(o => [o[0], ...o.slice(1).reverse()]);
  h.add('base', M.fine(M.face([[-H, -0.6], ...bites, [H, -0.6], [H, CROWN + 0.1], [-H, CROWN + 0.1]], { z: -0.035, blocks: 0, tint: 0xd8cfbf }), 0.6));

  for (const [i, { open, frame }] of SHOPS.entries()) {
    const [a, b, c, d] = [X(frame[0]), X(open[0]), X(open[1]), X(frame[1])],
      hoop = [[a, -0.6], [b, -0.6], [b, HEAD], [c, HEAD], [c, -0.6], [d, -0.6], [d, LINTEL], [a, LINTEL]];
    h.add('base', plate(hoop, -0.035, 0.065, { tint: 0xeee9df }), M.sides(shops[i], 0.03, -0.62, { inside: true, blocks: 0, tint: 0xeee9df }));
    h.add('granite', stone(b, c, -0.6, i ? 0.04 : -0.045, -0.62, 0.02, { bevel: 0, tint: 0xd6d2cc }));
    if (near) for (const v of [0.95, 2.36, 3.72]) for (const [p, q] of [[a, b], [c, d]]) h.put('plain', 0x8b8069, wire([[[p, v], [q, v]]], { w: 0.007, d: 0, z: 0.032 }));
    h.add('base', M.fine(stone(a - 0.03, d + 0.03, LINTEL + 0.04, 4.95, -0.03, 0, { bevel: 0 }), 0.4));
  }
  h.add('base', level([[0, 0], [0.03, 0.01], [0.04, 0.05], [0, 0.06]], [[-H, 0], [X(7.0), 0]], 4.95, { ends: false }), level([[0, 0], [0.03, 0.01], [0.04, 0.05], [0, 0.06]], [[X(10.2), 0], [H, 0]], 4.95, { ends: false }));

  const strips = [
      [0, 0.6, 0.045, 1],
      [0.62, 1.53, 0.015, 1],
      [6.08, 7.0, 0.045, 0],
      [10.2, 11.12, 0.045, 0],
      [15.58, 16.43, 0.015, 1],
      [16.45, W, 0.045, 1],
    ],
    outer = [[0, 1.55], [6.08, 7.04], [10.17, 11.14], [15.56, W]];
  for (const [a, b, out, high] of strips)
    for (const [y0, y1] of high ? [...COURSES, ...ABOVE] : [...COURSES, [4.56, 4.92]]) h.add('base', stone(X(a), X(b), y0 - 0.007, y1 + 0.007, -0.04, out, { bevel: 0.014, open: h.far }));
  for (const [a, b] of outer) {
    h.add('granite', stone(X(a), X(b) + (b === W ? 0 : 0.02), 2.3, 2.45, -0.03, 0.1, { bevel: 0.02, tint: 0xe9e6e0 }), stone(X(a), X(b), -0.6, 0.86, -0.03, 0.11, { bevel: 0.01 }));
    h.add('granite', level([[0.11, 0], [0.12, 0.02], [0.115, 0.05], [0.06, 0.1], [0, 0.11]], [[X(a), 0], [X(b), 0]], 0.86, { tint: 0xf2f0ec }));
  }
  for (const v of [1.44, 6.11, 6.83, 10.31, 11.03, 15.66]) console_(h, 'base', X(v), CROWN, { drop: 0.32 });
  for (const v of [2.94, 3.87, 4.59, 12.53, 13.25, 14.17]) console_(h, 'base', X(v), CROWN);

  portal(h, k);
  if (near) {
    h.put('matte', 0x4c4538, M.put(letters(k, '15', { h: 0.2, d: 0.012, hex: 0x4c4538, weight: 700 }).shapes, { at: [X(6.56), 3.8, 0.045] }));
    h.put('matte', 0x5b5a56, stone(X(10.52), X(10.83), 3.86, 4.05, 0.04, 0.06, { bevel: 0 }));
    h.put('plain', 0xd9d8d2, stone(X(1.68), X(1.86), 4.66, 4.92, 0, 0.12, { bevel: 0.02 }));
    h.put('plain', 0xb5532f, stone(X(1.66), X(1.88), 4.6, 4.67, 0, 0.13, { bevel: 0.01 }));
    h.put('plain', 0xc4bda6, stone(X(11.56), X(11.86), 4.86, 5.03, 0, 0.08, { bevel: 0.01 }));
  }
}

/** The house door: the splayed stone round it, the keystone of 1890, scales of iron, the steel frame with its glazed leaf and the hall behind. */
function portal(h, k) {
  const { near } = h,
    { x, half, spring, back } = DOOR,
    jamb = [[0, back], [0.03, back + 0.02], [0.035, -0.2], [0.06, -0.17], [0.09, -0.17], [0.11, -0.07], [0.17, -0.01], [0.21, 0], [0.23, 0.035], [0.38, 0.035], [0.4, -0.035]];
  h.add('base', M.moulding(jamb, arch(0, 0.9), { on: 'wall', z: 0, blocks: 0, ends: false, tint: 0xeee8dc }));
  const foot = [[0, back], [0.0, back + 0.02], [0.02, -0.12], [0.1, 0.0], [0.16, 0.07], [0.4, 0.07], [0.41, -0.035]];
  h.add('granite', M.moulding(foot, [[x - half, -0.6], [x - half, 0.92]], { on: 'wall', z: 0, blocks: 0 }), M.moulding(foot, [[x + half, 0.92], [x + half, -0.6]], { on: 'wall', z: 0, blocks: 0 }));
  h.add('granite', stone(x - half - 0.02, x + half + 0.02, -0.6, 0.13, back - 0.5, 0.02, { bevel: 0.01 }));

  const keyY = 4.58,
    side = [[-0.03, keyY], [0.09, keyY], [0.13, 4.75], [0.2, 4.77], [0.22, 4.83], [0.36, 5.12], [0.44, 5.2], [0.46, 5.31], [-0.03, 5.31]];
  h.add('base', M.put(M.slab(side, 0.38, { blocks: 0, back: true }), { rot: [0, -M.PI / 2, 0], at: [x - 0.19, 0, 0] }), stone(x - 0.25, x + 0.25, 5.22, 5.32, 0, 0.52, { bevel: 0.015 }));
  if (near) {
    const lean = -Math.atan2(0.14, 0.29),
      cut = (text, y, z, tall) => h.put('plain', 0x8c8067, M.put(letters(k, text, { h: tall, d: 0.012, hex: 0x8c8067, weight: 600, track: 0.12 }).shapes, { rot: [-lean, 0, 0], at: [x, y, z] }));
    cut('JMD', 4.99, 0.302, 0.1);
    cut('JYE', 4.86, 0.236, 0.09);
    h.put('plain', 0x8c8067, M.put(letters(k, '1890', { h: 0.09, d: 0.01, hex: 0x8c8067, weight: 600, track: 0.1 }).shapes, { rot: [0.24, 0, 0], at: [x, 4.655, 0.108] }));
  }

  const z = back + 0.04,
    glass = closed(arch(0.0, 0.1));
  h.glass(0x1d2321, M.face(glass, { z: z - 0.05, blocks: 0 }));
  if (h.far) return;
  const top = v => {
      const R = (half * half + DOOR.rise ** 2) / (2 * DOOR.rise);
      return spring + DOOR.rise - R + Math.sqrt(R * R - (v - x) ** 2);
    },
    lines = [],
    r = 0.173,
    step = 0.194;
  let odd = 0;
  for (let y = 4.42; y > 0.3; y -= step, odd = 1 - odd)
    for (let i = -4; i <= 4; i++) {
      const c = x + (i + odd / 2) * r * 2,
        curve = [];
      for (let j = 0; j <= 12; j++) {
        const t = (j / 12) * M.PI,
          p = [c - Math.cos(t) * r, y + Math.sin(t) * r];
        const inDoor = Math.abs(p[0] - x) < 0.72 && p[1] < 2.7,
          inCrest = Math.abs(p[0] - x) < 0.2 - (4.6 - p[1]) * 0.12 && p[1] > 3.72;
        if (Math.abs(p[0] - x) > half - 0.03 || p[1] > top(p[0]) - 0.03 || inDoor || inCrest) {
          if (curve.length > 1) lines.push(curve.splice(0));
          curve.length = 0;
        } else curve.push(p);
      }
      if (curve.length > 1) lines.push(curve);
    }
  h.put('matte', IRON, wire(lines, { w: 0.018, d: 0.03, z }));
  const hoop = arch(-0.03, 0.13);
  h.put('matte', IRON, wire([hoop], { w: 0.06, d: 0.05, z: z + 0.01 }), wire([[[x - half, 3.13], [x + half, 3.13]], [[x - half, 2.57], [x + half, 2.57]]], { w: 0.045, d: 0.05, z: z + 0.012 }));
  const crest = [];
  for (const s of [-1, 1]) {
    crest.push([[0.02, 3.72], [0.06, 3.8], [0.07, 4.0], [0.1, 4.2], [0.17, 4.36], [0.2, 4.4]].map(([a, b]) => [x + s * a, b]), [[0.05, 3.76], [0.1, 3.9], [0.11, 4.1], [0.15, 4.26], [0.24, 4.36]].map(([a, b]) => [x + s * a, b]), ring(x + s * 0.23, 4.41, 0.045, 12), [[0.0, 4.5], [0.07, 4.4]].map(([a, b]) => [x + s * a, b]), [[-0.07, 4.52], [0.05, 4.36]].map(([a, b]) => [x + s * a, b]));
  }
  crest.push(ring(x, 3.66, 0.07, 14));
  h.put('matte', IRON, wire(crest, { w: 0.016, d: 0.025, z: z + 0.004 }));

  const dx = 0.7,
    y0 = 0.13;
  h.put('matte', STEEL, stone(x - dx, x - dx + 0.1, y0, 2.72, z, z + 0.13, { bevel: 0 }), stone(x + dx - 0.1, x + dx, y0, 2.72, z, z + 0.13, { bevel: 0 }), stone(x - dx, x + dx, 2.62, 2.74, z, z + 0.14, { bevel: 0 }));
  h.put('matte', 0x6b6e6c, letters(k, 'PG. DE GRÀCIA, 15', { h: 0.065, d: 0.008, hex: 0x6b6e6c, weight: 600, track: 0.12 }).shapes.map(g => M.put(g, { at: [x - 0.04, 2.648, z + 0.14] })));
  const L = x - 0.52,
    R = x + 0.52;
  h.put('matte', LEAF, stone(L, L + 0.07, y0, 2.56, z, z + 0.06, { bevel: 0 }), stone(R - 0.07, R, y0, 2.56, z, z + 0.06, { bevel: 0 }), stone(L, R, 2.49, 2.56, z, z + 0.06, { bevel: 0 }), stone(L, R, y0, 0.44, z, z + 0.05, { bevel: 0 }));
  for (const c of [-0.3, -0.1, 0.1, 0.3]) for (const d of [-0.028, 0, 0.028]) h.put('matte', LEAF, stone(x + c + d - 0.007, x + c + d + 0.007, 0.44, 2.49, z + 0.01, z + 0.035, { bevel: 0 }));
  h.put('chrome', 0xc9cbca, stone(L + 0.012, L + 0.055, 1.0, 1.3, z + 0.06, z + 0.075, { bevel: 0 }), stone(L + 0.02, L + 0.16, 1.18, 1.2, z + 0.09, z + 0.11, { bevel: 0 }));
  hall(h, x, half, back);
}

/** The hall behind the house door as far as the lit lantern lets it be seen: floor, walls and a stair. */
function hall(h, x, half, back) {
  const e = -6,
    y1 = 4.7,
    g = new M.Mesh({ blocks: 0 }),
    b = back - 0.02,
    [l, r] = [x - half - 0.1, x + half + 0.1];
  g.quad([l, 0.13, b], [l, 0.13, e], [l, y1, e], [l, y1, b]);
  g.quad([r, 0.13, e], [r, 0.13, b], [r, y1, b], [r, y1, e]);
  g.quad([l, y1, e], [r, y1, e], [r, y1, b], [l, y1, b]);
  g.quad([l, 0.13, e], [r, 0.13, e], [r, y1, e], [l, y1, e]);
  h.put('matte', 0x14120f, g.done());
  h.put('matte', 0x2c2822, M.put(M.face(box(l, r, 0, -e + b), { blocks: 0 }), { rot: [-M.PI / 2, 0, 0], at: [0, 0.14, b] }));
  for (let i = 0; i < 5; i++) h.put('matte', 0x1d1a16, stone(l, r, 0.13, 0.13 + (i + 1) * 0.17, -4 - i * 0.3, -3.7 - i * 0.3, { bevel: 0 }));
  h.put('glow', 0xffc98a, M.put(M.turned([[0, 0], [0.09, 0.03], [0.12, 0.12], [0.08, 0.22], [0, 0.24]], { n: 10 }), { at: [x - 0.2, 3.1, -2.4] }));
  h.put('metal', 0x8a7440, stone(x - 0.206, x - 0.194, 3.34, y1, -2.406, -2.394, { bevel: 0 }));
}
