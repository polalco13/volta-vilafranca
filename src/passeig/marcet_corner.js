import { hash } from '../data.js';
import * as M from '../monument.js';
import { BAND, BASE, FILLET, PATCH, antefix, belt, console as bracket, courses, eye, initial, loop, mask, parapet, pilaster, scrollwork, side, slab } from './marcet.js';
import { acanthus, bow, box, closed, plate, ring, stone, wire } from './parts.js';

/** Middle of the pavilion on the cut corner, half its width and how far its wall stands before the line of the plot. */
export const MID = 6.33,
  HALF = 6.7,
  FACE = 0.2;
const SIDE = 4.32,
  SMALL = [-5.46, -4.31, -3.17, -1.83, -0.61, 0.61, 1.83, 3.17, 4.31, 5.46],
  DARK = 0x1d1a19;

/** The corner drawn with x = 0 in its middle and z = 0 on its wall. */
export function corner(house) {
  const q = side(house, 'corner'),
    shift = g => M.put([g].flat(9).filter(Boolean), { at: [MID, 0, FACE] }),
    h = {
      near: q.near,
      far: q.far,
      add: (n, ...g) => (q.add(n, shift(g)), h),
      put: (s, c, ...g) => (q.put(s, c, shift(g)), h),
      glass: (c, ...g) => (q.glass(c, shift(g)), h),
    };
  marble(h);
  entrance(h);
  noble(h);
  frieze(h);
  pediment(h);
}

/** The marble front of the ground floor of 1960: four piers, two niches with torches, a wide arch. */
function marble(h) {
  const { near } = h,
    doors = [box(-5.11, -3.41, BASE, 2.5), box(-1.68, 1.68, BASE, 3.02), box(3.41, 5.11, BASE, 2.5)],
    niches = [-SIDE, SIDE].map(x => closed([[x - 0.58, 3.45], ...bow({ x, y: 5.66, r: 0.58, n: 16 }), [x + 0.58, 3.45]])),
    arch = closed([[-2.02, 3.45], ...bow({ x: 0, y: 4.8, r: 2.02, n: 40 }), [2.02, 3.45]]),
    joints = [];
  h.add('marble', M.fine(M.face([[-HALF, BASE], ...doors.flatMap(o => [o[0], o[3], o[2], o[1]]), [HALF, BASE], [HALF, 8.36], [-HALF, 8.36]], { z: 0, holes: [...niches, arch], blocks: 0 }), PATCH));
  h.add('marble', ...doors.map(o => M.sides(o, 0, -0.55, { inside: true, blocks: 0 })), M.sides(arch, 0, -0.3, { inside: true, blocks: 0 }));
  for (const s of [-1, 1]) h.add('marble', M.surface([[[s * HALF, BASE, s > 0 ? 0 : -0.6], [s * HALF, BASE, s > 0 ? -0.6 : 0]], [[s * HALF, 8.36, s > 0 ? 0 : -0.6], [s * HALF, 8.36, s > 0 ? -0.6 : 0]]]));
  for (const s of [-1, 1]) {
    const x = s * SIDE,
      [up, round] = near ? [14, 12] : [4, 4],
      rows = Array.from({ length: up + 1 }, (_, i) => {
        const y = i > up / 2 ? 5.66 + 0.6 * Math.sin(((i - up / 2) / (up / 2)) * (M.PI / 2)) : 3.45 + (i / (up / 2)) * 2.21,
          r = y < 5.66 ? 0.6 : Math.sqrt(Math.max(0, 0.6 ** 2 - (y - 5.66) ** 2));
        return Array.from({ length: round + 1 }, (_, j) => {
          const a0 = (j / round) * M.PI;
          return [x - Math.cos(a0) * r, y, -Math.sin(a0) * r * 0.72];
        });
      });
    h.add('marble', M.surface(rows, { crease: 60 }));
    h.add('marble', stone(x - 0.58, x + 0.58, 3.3, 3.45, -0.45, 0, { bevel: 0 }));
    h.put('metal', 0x2f2c2a, M.put(M.turned([[0.05, 0], [0.07, 0.03], [0.05, 0.08], [0.09, 0.14], [0.05, 0.2], [0.1, 0.9], [0.13, 1.16], [0.11, 1.2], [0.2, 1.36], [0.23, 1.44], [0.15, 1.5], [0.2, 1.62], [0.17, 1.7], [0, 1.7]], { n: 14 }), { at: [x, 3.5, -0.16] }));
    if (!near) continue;
    h.add('marble', theatre(x, 6.36, s > 0));
  }
  for (const [a, b] of [[-HALF, -5.75], [-3.17, -2.32], [2.32, 3.17], [5.75, HALF]]) {
    h.add('marble', stone(a, b, 3.05, 8.36, -0.02, 0.14, { bevel: 0.01 }), stone(a - (a > -HALF ? 0.1 : 0), b + (b < HALF ? 0.1 : 0), 3.05, 8.36, -0.02, 0.07, { bevel: 0.01 }));
    h.add('marble', belt(FILLET, a, b, 7.37, { z: 0.14 }));
  }
  h.add('marble', belt(FILLET, -5.75, 5.75, 7.37, { z: 0, turn: false }), belt([[0, 0], [0.06, 0.02], [0.09, 0.1], [0, 0.11]], -HALF, HALF, 8.25, { z: 0.14 }));
  for (const [a, b] of [[-6.98, -5.42], [-3.38, -1.94], [1.94, 3.38], [5.42, 6.98]]) {
    h.add('marble', stone(a, b, BASE, 0.82, -0.3, 0.52, { bevel: 0.03 }), stone(a + 0.05, b - 0.05, 0.82, 1.08, -0.3, 0.47, { bevel: 0.05 }), stone(a + 0.12, b - 0.12, 1.08, 2.55, -0.3, 0.4, { bevel: 0.01 }));
    h.add('marble', stone(a + 0.05, b - 0.05, 2.55, 2.66, -0.3, 0.47, { bevel: 0.03 }), stone(a - 0.06, b + 0.06, 2.66, 2.96, -0.3, 0.58, { bevel: 0.03 }), stone(a + 0.03, b - 0.03, 2.96, 3.08, -0.3, 0.49, { bevel: 0.05 }));
    if (near) h.add('marble', M.put(M.slab(box(a + 0.32, b - 0.32, 1.24, 2.4), 0.025, { bevel: 0.02, blocks: 0 }), { at: [0, 0, 0.425] }));
  }
  if (!near) return;
  for (const y of [4.42, 5.2, 6.05, 6.75]) for (const [a, b] of [[-5.65, -4.95], [-3.68, -3.3], [3.3, 3.68], [4.95, 5.65], [-HALF, -5.75], [-3.17, -2.32], [2.32, 3.17], [5.75, HALF]]) joints.push([[a, y], [b, y]]);
  slabs(h);
  for (const [i, l] of joints.entries()) h.put('plain', 0xb3b7b1, wire([l], { w: 0.007, d: 0, z: i % 8 > 3 ? 0.142 : 0.003 }));
}

/** A mask of the stage 0.9 m high, laughing or weeping, with curls about the brow and a beard of scrolls. */
function theatre(x, y, laughs) {
  const face = M.relief((u, v) => {
      const a = (u - 0.5) * 2,
        b = (v - 0.5) * 2,
        hill = Math.sqrt(Math.max(0, 1 - a * a * 1.25 - b * b * 0.95)),
        dent = (p, q, r, t) => Math.exp(-(((Math.abs(a) - p) / r) ** 2) - ((b - q) / t) ** 2),
        brow = 0.3 + (laughs ? -0.35 : 0.3) * (0.4 - Math.abs(a)),
        mouth = Math.exp(-((a / 0.4) ** 4) - ((b + 0.5 + (laughs ? -0.7 : 0.6) * a * a) / 0.11) ** 2),
        nose = Math.exp(-((a / 0.13) ** 2) - ((b + 0.02) / 0.3) ** 4);
      return hill * 0.72 + nose * 0.26 + 0.2 * dent(0.36, brow, 0.26, 0.08) + 0.1 * dent(0.46, -0.22, 0.18, 0.16) - 0.42 * dent(0.35, 0.1, 0.17, 0.085) - 0.5 * mouth;
    }, { w: 0.56, h: 0.72, d: 0.24, back: 0, nx: 34, ny: 42 }),
    g = [M.put(face, { at: [x, y + 0.12, 0] })];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) g.push(M.put(M.volute(0.075, 0.06, { turns: 1.4, n: 12, side: i % 2 ? s : -s }), { at: [x + s * (0.06 + i * 0.075), y + 0.86 - i * i * 0.022, 0.09] }));
    g.push(M.put(M.volute(0.09, 0.07, { turns: 1.5, n: 14, side: s }), { at: [x + s * 0.27, y + 0.5, 0.07] }), M.put(M.volute(0.1, 0.07, { turns: 1.5, n: 14, side: -s }), { at: [x + s * 0.2, y + 0.12, 0.08] }), M.put(acanthus(0.13, 0.3), { rot: [0, 0, s * 2.7], at: [x + s * 0.27, y + 0.42, 0.01] }));
  }
  return [...g, M.put(M.volute(0.07, 0.06, { turns: 1.3, n: 12 }), { at: [x, y + 0.05, 0.08] })];
}

/** Grey-green veins that run aslant through one slab, each a broad pale stain with a thin dark core. */
function veins(x0, x1, y0, y1, z) {
  const g = new M.Mesh({ blocks: 0 }),
    seed = Math.round(x0 * 131 + y0 * 977 + z * 50),
    lean = (hash(seed, 1) < 0.85 ? 1 : -1) * (0.6 + hash(seed, 2) * 0.6),
    span = x1 - x0 + (y1 - y0) / Math.abs(lean),
    n = Math.max(2, Math.round(span / 0.5)),
    ribbon = (line, w, tint, dz) => {
      g.tint = tint;
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]],
          [p, q] = [i - 1, i].map(k => (w / 2) * (0.35 + 0.65 * Math.sin((k / (line.length - 1)) * Math.PI)));
        g.poly([[a[0], a[1] - p, dz], [b[0], b[1] - q, dz], [b[0], b[1] + q, dz], [a[0], a[1] + p, dz]]);
      }
    };
  for (let i = 0; i < n; i++) {
    const from = (lean > 0 ? x0 - (y1 - y0) / lean : x0) + (span * (i + hash(seed, i + 5))) / n,
      line = [];
    for (let j = 0; j <= 7; j++) {
      const y = y0 + ((y1 - y0) * j) / 7,
        x = from + (y - y0) / lean + (hash(seed + i, j + 20) - 0.5) * 0.09;
      if (x > x0 && x < x1) line.push([x, y]);
    }
    if (lean < 0) line.reverse();
    if (line.length < 3) continue;
    const w = 0.05 + 0.1 * hash(seed, i + 40);
    ribbon(line, w * 2, 0xe9edea, z);
    ribbon(line, w * 0.3, hash(seed, i + 60) < 0.5 ? 0xc3ccc7 : 0xd3dad6, z + 0.001);
  }
  return g.done();
}

/** The veined slabs of the marble facing, each a little lighter or darker than the next. */
function slabs(h) {
  const TONES = [0xffffff, 0xe0e6e4, 0xf6f5ef, 0xd2dad8, 0xedf1ef, 0xe6e6de],
    rows = [3.46, 4.42, 5.2, 6.05, 6.75, 7.36],
    put = (a, b, y0, y1, z, i) => h.add('marble', M.put(M.face(box(a + 0.006, b - 0.006, y0 + 0.006, y1 - 0.006), { blocks: 0, tint: TONES[i % 6] }), { at: [0, 0, z] }), veins(a + 0.01, b - 0.01, y0 + 0.01, y1 - 0.01, z + 0.002));
  rows.slice(1).forEach((y1, j) => {
    const y0 = rows[j];
    [[-5.65, -4.92], [-3.72, -3.28], [3.28, 3.72], [4.92, 5.65]].forEach(([a, b], i) => put(a, b, y0, y1, 0.004, i * 5 + j * 2));
    [[-HALF, -5.76], [-3.16, -2.33], [2.33, 3.16], [5.76, HALF]].forEach(([a, b], i) => put(a, b, y0, y1, 0.144, i * 3 + j * 5 + 1));
  });
  [-2.2, -1.1, 0, 1.1].forEach((a, i) => put(a, a + 1.1, 6.86, 7.36, 0.004, i * 5 + 3));
  [[-5.64, -4.46], [-4.46, -3.28], [-2.2, -1.1], [-1.1, 0], [0, 1.1], [1.1, 2.2], [3.28, 4.46], [4.46, 5.64]].forEach(([a, b], i) => put(a, b, 7.52, 8.22, 0.004, i * 7 + 2));
  [[-HALF, -5.76], [-3.16, -2.33], [2.33, 3.16], [5.76, HALF]].forEach(([a, b], i) => put(a, b, 7.5, 8.23, 0.144, i * 5 + 4));
}

/** The closed cinema in September 2024: latticed arch, letters, glass canopy, roller shutters and dead posters. */
function entrance(h) {
  const { near } = h,
    arch = bow({ x: 0, y: 4.8, r: 1.93, n: 40 }),
    z = -0.2;
  h.put('glass', 0x33393d, M.face(closed([[-2.02, 3.45], ...bow({ x: 0, y: 4.8, r: 2.02, n: 40 }), [2.02, 3.45]]), { z: z - 0.05, blocks: 0 }));
  h.put('matte', 0x2f2926, wire([[[-1.93, 3.45], ...arch, [1.93, 3.45]]], { w: 0.17, d: 0.12, z: z + 0.1 }));
  if (near) {
    const lines = [],
      inside = (x, y) => y > 3.45 && Math.abs(x) < 1.86 && (y < 4.8 || Math.hypot(x, y - 4.8) < 1.86);
    for (const s of [-1, 1]) for (let i = -9; i <= 9; i++) {
      let from = null,
        last = null;
      for (let t = -2; t <= 2.001; t += 0.02) {
        const p = [t, 4.55 + s * 1.5 * (t - i * 0.62)];
        if (inside(...p)) {
          from ??= p;
          last = p;
        } else if (from) break;
      }
      if (from && Math.hypot(last[0] - from[0], last[1] - from[1]) > 0.2) lines.push([from, last]);
    }
    h.put('matte', 0x1f1d1c, wire(lines, { w: 0.03, d: 0.03, z }));
    h.put('matte', 0x1f1d1c, [-1.24, 0, 1.24].flatMap(x => [3.62, 5.48].filter(y => inside(x, y)).map(y => M.put(M.rosette(0.07, { petals: 6 }), { at: [x, y, z] }))));
  }
  comedia(h, 0, 4.42, 0.8, 0.36, 4.72);
  const out = 1.25,
    y = 3.36;
  h.put('metal', 0x4c4a47, stone(-6.2, 6.2, y - 0.2, y - 0.02, 0, 0.1, { bevel: 0 }), stone(-6.2, 6.2, y - 0.05, y, out - 0.05, out, { bevel: 0 }));
  if (near) h.put('metal', 0x4c4a47, Array.from({ length: 11 }, (_, i) => stone(-6.2 + i * 1.236, -6.16 + i * 1.236, y - 0.14, y, 0, out + 0.06, { bevel: 0 })));
  h.glass(0x8f9c98, M.put(M.face([[-6.2, 0], [6.2, 0], [6.2, out], [-6.2, out]], { blocks: 0 }), { rot: [-M.PI / 2, 0, 0], at: [0, y + 0.02, out] }));
  if (near) for (const [x, w] of [[-5.05, 0.44], [-0.62, 0.26], [3.62, 0.44]]) h.put('matte', 0x1b1a1a, M.put(M.block(w, w * 0.62, 0.2, { bevel: 0.02 }), { rot: [-0.5, 0, 0], at: [x, y + 0.12, 0.62] }), stone(x - 0.03, x + 0.03, y, y + 0.16, 0.5, 0.6, { bevel: 0 }));

  const back = -0.52;
  for (const s of [-1, 1]) {
    const x = s * 4.26;
    h.put('matte', DARK, M.face(box(x - 0.85, x + 0.85, BASE, 2.5), { z: back, blocks: 0 }));
    if (!near) continue;
    slats(h, x - 0.8, x + 0.8, -0.4, 1.98, back + 0.03, 0x24211f);
    h.put('matte', 0x121111, stone(x - 0.85, x + 0.85, 1.98, 2.5, back, back + 0.1, { bevel: 0 }));
    yelmo(h, x - 0.71, 2.15, 0.2, back + 0.105);
    h.put('matte', 0x3f5a50, stone(x - 0.88, x - 0.82, 1.15, 2.4, -0.42, -0.08, { bevel: 0 }));
  }
  h.put('matte', 0x453026, M.face(box(-1.68, 1.68, BASE, 2.2), { z: back, blocks: 0 }));
  h.put('matte', DARK, M.face(box(-1.68, 1.68, 2.2, 3.02), { z: back, blocks: 0 }));
  if (!near) return;
  slats(h, -1.6, 1.6, -0.4, 2.2, back + 0.03, 0x4c3529);
  const TONES = [0x57433f, 0x4b5057, 0x57525c, 0x5e463d, 0x4a4541];
  for (let i = 0; i < 5; i++) {
    const x = -1.3 + i * 0.65;
    h.put('matte', 0x0f0f10, stone(x - 0.3, x + 0.3, 2.24, 2.72, back, back + 0.08, { bevel: 0 }));
    for (let j = 0; j < 4; j++) h.put('plain', TONES[(i * 2 + j) % 5], M.face(box(x - 0.25 + j * 0.13, x - 0.14 + j * 0.13, 2.36 + 0.03 * ((i + j) % 2), 2.66), { z: back + 0.084, blocks: 0 }), M.face(box(x - 0.25, x + 0.24, 2.28, 2.31), { z: back + 0.084, blocks: 0 }));
  }
  for (const s of [-1, 1]) h.put('matte', 0x17181a, stone(s * 1.66 - 0.03, s * 1.66 + 0.03, 1.2, 2.3, -0.42, -0.06, { bevel: 0 }));
  h.put('plain', 0x1d2026, stone(-2.75, -2.52, 1.66, 2.0, 0.42, 0.438, { bevel: 0 }));
  h.put('plain', 0x2c4470, stone(6.16, 6.4, 1.62, 1.98, 0.42, 0.438, { bevel: 0 }));
}

/** Ribs of a roller shutter. */
function slats(h, x0, x1, y0, y1, z, hex) {
  const n = Math.round((y1 - y0) / 0.09),
    g = new M.Mesh({ blocks: 0 });
  for (let i = 0; i < n; i++) {
    const y = y0 + ((y1 - y0) * i) / n,
      t = (y1 - y0) / n;
    g.quad([x0, y, z + 0.022], [x1, y, z + 0.022], [x1, y + t * 0.8, z], [x0, y + t * 0.8, z]);
    g.quad([x0, y + t * 0.8, z], [x1, y + t * 0.8, z], [x1, y + t, z + 0.022], [x0, y + t, z + 0.022]);
  }
  h.put('matte', hex, g.done());
}

const SERIF = {
  C: { w: 0.86, lines: [[[0.8, 0.72], [0.7, 0.92], [0.5, 1], [0.24, 0.9], [0.08, 0.66], [0.08, 0.34], [0.24, 0.1], [0.5, 0], [0.7, 0.07], [0.82, 0.24]], [[0.8, 1], [0.8, 0.68]]] },
  O: { w: 0.96, lines: [[[0.48, 0], [0.2, 0.1], [0.06, 0.36], [0.06, 0.64], [0.2, 0.9], [0.48, 1], [0.76, 0.9], [0.9, 0.64], [0.9, 0.36], [0.76, 0.1], [0.48, 0]]] },
  M: { w: 1.12, lines: [[[0.14, 0], [0.18, 1], [0.56, 0.12], [0.94, 1], [0.98, 0]], [[0, 0], [0.28, 0]], [[0.84, 0], [1.12, 0]], [[0.02, 1], [0.2, 1]], [[0.92, 1], [1.1, 1]]] },
  E: { w: 0.78, lines: [[[0.72, 0.8], [0.72, 1], [0.02, 1]], [[0.16, 1], [0.16, 0]], [[0.02, 0], [0.74, 0], [0.74, 0.22]], [[0.16, 0.52], [0.52, 0.52]], [[0.52, 0.4], [0.52, 0.64]]] },
  D: { w: 0.94, lines: [[[0.02, 0], [0.5, 0], [0.76, 0.12], [0.88, 0.36], [0.88, 0.64], [0.76, 0.88], [0.5, 1], [0.02, 1]], [[0.18, 0], [0.18, 1]]] },
  I: { w: 0.42, lines: [[[0.21, 0], [0.21, 1]], [[0.04, 0], [0.38, 0]], [[0.04, 1], [0.38, 1]]] },
  A: { w: 0.98, lines: [[[0.12, 0], [0.48, 1], [0.86, 0]], [[0.24, 0.34], [0.74, 0.34]], [[0, 0], [0.26, 0]], [[0.7, 0], [0.98, 0]]] },
};

/** The letters COMEDIA: hollow steel letters with a tube along each edge, x in the middle, tall high, `wide` in all. */
export function comedia(h, x, y, tall, z, wide) {
  const text = [...'COMEDIA'],
    total = text.reduce((t, c) => t + SERIF[c].w + 0.06, -0.06),
    k = wide / total;
  let at = x - wide / 2;
  for (const c of text) {
    const lines = SERIF[c].lines.map(l => (h.near && l.length > 7 ? smooth(l) : l).map(([a, b]) => [at + a * k, y + b * tall]));
    h.put('matte', 0x7f8183, wire(lines, { w: tall * 0.15, d: 0.13, z }));
    if (h.near) h.put('matte', 0x46484b, wire(lines, { w: tall * 0.06, d: 0.02, z: z + 0.012 }));
    at += (SERIF[c].w + 0.06) * k;
  }
  if (h.near) h.put('matte', 0x3a3a3b, stone(x - wide / 2, x + wide / 2, y + tall * 0.02, y + tall * 0.07, z - 0.2, z - 0.15, { bevel: 0 }), stone(x - wide / 2, x + wide / 2, y + tall * 0.9, y + tall * 0.95, z - 0.2, z - 0.15, { bevel: 0 }));
}

/** A line through the given points without corners; its ends stay. */
function smooth(line) {
  const n = line.length,
    shut = Math.hypot(line[0][0] - line[n - 1][0], line[0][1] - line[n - 1][1]) < 1e-6,
    at = i => (shut ? line[(i + n - 1) % (n - 1)] : line[Math.min(n - 1, Math.max(0, i))]),
    out = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < 4; j++) {
    const t = j / 4,
      [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  return [...out, line[n - 1]];
}

const THIN = {
  c: { w: 0.5, lines: [[[0.46, 0.55], [0.26, 0.64], [0.06, 0.5], [0.04, 0.2], [0.22, 0.02], [0.46, 0.1]]] },
  i: { w: 0.16, lines: [[[0.08, 0], [0.08, 0.62]], [[0.08, 0.78], [0.08, 0.86]]] },
  n: { w: 0.54, lines: [[[0.06, 0], [0.06, 0.62]], [[0.06, 0.46], [0.24, 0.63], [0.44, 0.5], [0.44, 0]]] },
  e: { w: 0.54, lines: [[[0.05, 0.34], [0.48, 0.34], [0.42, 0.56], [0.26, 0.64], [0.08, 0.54], [0.05, 0.2], [0.24, 0.01], [0.46, 0.1]]] },
  y: { w: 0.52, lines: [[[0.04, 0.62], [0.26, 0.04]], [[0.48, 0.62], [0.2, -0.22], [0.04, -0.22]]] },
  l: { w: 0.16, lines: [[[0.08, 0], [0.08, 0.92]]] },
  m: { w: 0.82, lines: [[[0.06, 0], [0.06, 0.62]], [[0.06, 0.48], [0.22, 0.63], [0.4, 0.5], [0.4, 0]], [[0.4, 0.48], [0.56, 0.63], [0.74, 0.5], [0.74, 0]]] },
  o: { w: 0.56, lines: [[[0.27, 0.01], [0.07, 0.14], [0.05, 0.46], [0.27, 0.64], [0.48, 0.48], [0.48, 0.16], [0.27, 0.01]]] },
};

/** "cine yelmo", the name of the last operator on the boards over the side doors. */
function yelmo(h, x, y, tall, z) {
  let at = x;
  for (const c of 'cine yelmo') {
    const g = THIN[c];
    if (g) h.put('plain', 0xb9b9b5, wire(g.lines.map(l => l.map(([a, b]) => [at + a * tall * 1.3, y + b * tall])), { w: 0.026, d: 0, z }));
    at += (g ? g.w + 0.08 : 0.3) * tall * 1.3;
  }
}

/** First floor: four carved pilasters, two windows under shells with a bust, the round-headed window between them, the long balcony. */
function noble(h) {
  const { near } = h,
    middle = closed([[-0.78, 8.72], ...bow({ x: 0, y: 12.74, r: 0.78, n: 24 }), [0.78, 8.72]]),
    sides = [-SIDE, SIDE].map(x => box(x - 0.68, x + 0.68, 8.72, 12.66));
  h.add('wall', M.fine(M.face(box(-HALF, HALF, 8.36, 9.4), { z: 0, holes: [-SIDE, 0, SIDE].map(x => box(x - (x ? 0.68 : 0.78), x + (x ? 0.68 : 0.78), 8.72, 9.399)), blocks: 0 }), PATCH));
  courses(h, -HALF, HALF, 9.4, 15.0, [middle, ...sides], [[-HALF, -6.39], [-5.77, -5.56], [-3.08, -2.91], [-2.29, -1.7], [1.7, 2.29], [2.91, 3.08], [5.56, 5.77], [6.39, HALF]]);
  for (const s of [-1, 1]) h.add('wall', M.surface([[[s * HALF, 8.36, s > 0 ? 0 : -0.9], [s * HALF, 8.36, s > 0 ? -0.9 : 0]], [[s * HALF, 19.4, s > 0 ? 0 : -0.9], [s * HALF, 19.4, s > 0 ? -0.9 : 0]]]));
  h.add('trim', M.sides(middle, 0, -0.34, { inside: true, blocks: 0 }), ...sides.map(o => M.sides(o, 0, -0.34, { inside: true, blocks: 0 })));
  for (const x of [-6.08, -2.6, 2.6, 6.08]) pilaster(h, x, { w: 0.62, foot: 8.72, knee: 10.76, neck: 14.42, top: 15.0, d: 0.16 });

  const wide = bow({ x: 0, y: 12.74, r: 1.44, n: 30 });
  if (near) {
    h.add('trim', M.moulding([[0, 0], [0, 0.05], [0.05, 0.08], [0.1, 0.05], [0.14, 0.09], [0.18, 0]], [[-0.8, 8.72], ...bow({ x: 0, y: 12.74, r: 0.8, n: 30 }), [0.8, 8.72]], { on: 'wall', z: 0, blocks: 0 }), M.moulding([[0, 0], [0, 0.07], [0.06, 0.1], [0.1, 0.06], [0.14, 0]], [[-1.44, 8.72], ...wide, [1.44, 8.72]], { on: 'wall', z: 0, blocks: 0 }));
    for (let i = 0; i <= 10; i++) h.add('trim', roundel(Math.cos((i / 10) * M.PI) * 1.2, 12.74 + Math.sin((i / 10) * M.PI) * 1.2));
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) h.add('trim', roundel(s * 1.2, 9.1 + i * 0.56));
  } else h.add('trim', plate(closed([[-1.44, 8.72], ...wide, [1.44, 8.72]]), 0, 0.05, { holes: [middle] }));
  for (const s of [-1, 1]) {
    h.add('trim', stone(s * 1.02 - 0.24, s * 1.02 + 0.24, 12.22, 12.62, -0.02, 0.12, { bevel: 0.02 }));
    if (near) h.add('trim', M.put(acanthus(0.36, 0.36), { at: [s * 1.02, 12.24, 0.12] }), M.put(acanthus(0.3, 0.5), { rot: [0, 0, s * -0.75], at: [s * 1.12, 13.86, 0.01] }), M.put(M.volute(0.13, 0.03, { turns: 1.3, n: 12, side: s }), { at: [s * 1.36, 14.18, 0.04] }));
  }
  h.add('trim', wire([[[-1.66, 8.72], [-1.66, 14.46], [1.66, 14.46], [1.66, 8.72]]], { w: 0.07, d: 0.05, z: 0.05 }));

  for (const s of [-1, 1]) {
    const x = s * SIDE,
      outer = bow({ x, y: 13.36, r: 0.98, n: 24 });
    if (near) {
      h.add('trim', M.moulding([[0, 0], [0, 0.05], [0.04, 0.08], [0.1, 0.05], [0.15, 0.09], [0.19, 0]], [[x - 0.98, 8.72], ...outer, [x + 0.98, 8.72]], { on: 'wall', z: 0, blocks: 0 }), wire([[[x - 1.24, 8.72], [x - 1.24, 14.62], [x + 1.24, 14.62], [x + 1.24, 8.72]]], { w: 0.05, d: 0.04, z: 0.04 }));
      shell(h, x);
    } else h.add('trim', plate(closed([[x - 1.17, 8.72], ...bow({ x, y: 13.36, r: 1.17, n: 12 }), [x + 1.17, 8.72]]), 0, 0.05, { holes: [box(x - 0.68, x + 0.68, 8.721, 12.66)] }));
    h.add('trim', belt(FILLET, x - 0.9, x + 0.9, 12.62, { z: 0.02 }), belt(FILLET, x - 0.8, x + 0.8, 13.12, { z: 0.02 }));
    for (const t of [-1, 1]) h.add('trim', stone(x + t * 0.82 - 0.14, x + t * 0.82 + 0.14, 8.72, 12.28, -0.02, 0.05, { bevel: 0.01 }), stone(x + t * 0.82 - 0.16, x + t * 0.82 + 0.16, 12.28, 12.62, -0.02, 0.1, { bevel: 0.02 }));
    h.put('glass', 0x4f6163, M.face(box(x - 0.68, x + 0.68, 8.72, 12.66), { z: -0.3, blocks: 0 }));
    h.put('paint', 0x47282a, wire([[[x - 0.645, 8.74], [x - 0.645, 12.62], [x + 0.645, 12.62], [x + 0.645, 8.74]]], { w: 0.07, d: 0.06, z: -0.26 }));
    if (near) initial(h, x, 11.42, -0.29, s < 0);
  }
  h.put('glass', 0x566769, M.face(middle, { z: -0.3, blocks: 0 }));
  h.put('paint', 0x47282a, wire([[[-0.74, 8.72], ...bow({ x: 0, y: 12.74, r: 0.74, n: 24 }), [0.74, 8.72]], [[-0.74, 12.62], [0.74, 12.62]], [[-0.74, 10.76], [0.74, 10.76]]], { w: 0.075, d: 0.06, z: -0.26 }));

  slab(h, -HALF - 0.12, HALF + 0.12, 8.72, 0.92, 0);
  parapet(h, [[-6.78, -5.76], [-2.98, -2.16], [2.16, 2.98], [5.76, 6.78]], [11, 18, 11], { y: 8.72, z: 0.84, top: 9.58, back: 0, returns: 2 });
}

/** A small rose in a ring. */
const roundel = (x, y) => [wire([ring(x, y, 0.105, 14)], { w: 0.03, d: 0.025, z: 0.03 }), M.put(M.rosette(0.06, { petals: 6, simple: 2 }), { at: [x, y, 0.005] })];

/** The shell with a bust above a side window and the carved strip under it. */
function shell(h, x) {
  const y = 13.22,
    n = 9,
    rows = [0, 0.35, 0.7, 1].map(t => Array.from({ length: n * 4 + 1 }, (_, j) => {
      const a = (j / (n * 4)) * M.PI,
        lobe = Math.abs(Math.sin((j / 4) * M.PI)),
        r = (0.16 + 0.58 * t) * (t === 1 ? 0.93 + 0.09 * lobe : 1);
      return [x - Math.cos(a) * r, y + Math.sin(a) * r, 0.02 + 0.1 * t + 0.05 * lobe * t];
    }));
  h.add('trim', M.surface(rows, { crease: 50, flip: true }), M.surface(rows, { crease: 50 }));
  h.add('trim', M.put(M.turned([[0.06, 0], [0.09, 0.05], [0.2, 0.14], [0.21, 0.22], [0.08, 0.32], [0.07, 0.37], [0.11, 0.44], [0.12, 0.54], [0.08, 0.63], [0, 0.66]], { n: 12 }), { scale: [1, 1, 0.75], at: [x, y - 0.02, 0.16] }));
  h.add('trim', mask(x, 12.76, 0.42, 0.04), [-1, 1].flatMap(s => [M.put(M.volute(0.1, 0.03, { turns: 1.3, n: 12, side: s }), { at: [x + s * 0.32, 12.94, 0.05] }), M.put(acanthus(0.14, 0.26, { teeth: 2 }), { rot: [0, 0, s * -1.4], at: [x + s * 0.42, 12.92, 0.01] })]), [-1, 1].map(s => M.put(acanthus(0.3, 0.42), { rot: [0, 0, s * -0.7], at: [x + s * 0.96, 14.12, 0.01] })));
}

/** Architrave, carved frieze, the main cornice on small blocks, and the storey with ten small windows. */
function frieze(h) {
  const { near } = h,
    top = 16.68;
  h.add('wall', M.fine(M.face(box(-HALF, HALF, 15.0, top), { z: 0.02, blocks: 0 }), PATCH));
  h.add('trim', belt(BAND, -HALF, HALF, 15.0, { z: 0.04 }));
  scrollwork(h, -6.4, 6.4, 15.5, 15.98, 0.03, 5);
  cornice(h, -HALF, HALF, top);
  const holes = SMALL.map(x => loop(x, 17.5, 18.86));
  h.add('wall', M.fine(M.face(box(-HALF, HALF, top, 19.45), { z: -0.12, holes, blocks: 0 }), PATCH));
  h.add('trim', belt([[0, 0], [0.09, 0], [0.09, 0.28], [0, 0.34]], -HALF, HALF, top, { z: -0.12 }));
  for (const x of SMALL) eye(h, x, 17.5, 18.86, 0.23, -0.12);
  for (const [a, b] of [[-HALF, -5.86], [-2.79, -2.23], [2.23, 2.79], [5.86, HALF]]) {
    h.add('wall', stone(a, b, 17.36, 18.98, -0.14, 0, { bevel: 0.01 }));
    if (near) h.put('plain', 0x7d5a34, wire([17.72, 18.08, 18.44, 18.76].map(y => [[a, y], [b, y]]), { w: 0.025, d: 0, z: 0.003 }));
  }
  for (const x of [-4.88, -3.74, -1.22, 0, 1.22, 3.74, 4.88]) slender(h, x, 17.5, 19.0, -0.12);
  h.add('trim', belt(FILLET, -HALF, HALF, 18.98, { z: 0 }));
}

/** A small carved pilaster of the frieze storey. */
export function slender(h, x, y0, y1, z) {
  h.add('trim', stone(x - 0.15, x + 0.15, y0 - 0.1, y1 - 0.24, z - 0.02, z + 0.07, { bevel: 0.01 }), stone(x - 0.19, x + 0.19, y1 - 0.24, y1, z - 0.02, z + 0.12, { bevel: 0.02 }));
  if (!h.near) return;
  for (let i = 0; i < 6; i++) h.add('trim', M.put(acanthus(0.13, 0.2, { teeth: 2 }), { at: [x, y0 + 0.04 + i * 0.17, z + 0.07] }));
  h.add('trim', [-0.09, 0, 0.09].map(a => M.put(acanthus(0.09, 0.2, { teeth: 0 }), { at: [x + a, y1 - 0.23, z + 0.12] })));
}

/** The main cornice from x0 to x1 with its upper edge at top, on small blocks. */
export function cornice(h, x0, x1, top, { pitch = 0.44, turn = true } = {}) {
  h.add('trim', belt(FILLET, x0, x1, top - 0.62, { z: 0.03, turn }), belt([[0, 0], [0.36, 0.0], [0.36, 0.12], [0.42, 0.16], [0.44, 0.26], [0.44, 0.3], [0, 0.32]], x0, x1, top - 0.32, { z: 0.02, turn }));
  const n = Math.round((x1 - x0) / pitch);
  if (h.near) for (let i = 0; i <= n; i++) {
    const x = x0 + 0.1 + (i * (x1 - x0 - 0.2)) / n;
    h.add('trim', stone(x - 0.09, x + 0.09, top - 0.44, top - 0.31, 0, 0.32, { bevel: 0 }), stone(x - 0.08, x + 0.08, top - 0.56, top - 0.44, 0, 0.2, { bevel: 0 }));
  }
}

/** The gable: thirteen consoles, the raking cornice, a wreath in the field, scallops and leaves on the ridge. */
function pediment(h) {
  const { near } = h,
    eave = 20.56,
    peak = 23.2,
    half = 7.2,
    out = 0.86,
    rise = (peak - 20.7) / half,
    rake = x => 20.7 + (half - Math.abs(x)) * rise;
  h.add('wall', M.fine(M.face(box(-HALF, HALF, 19.45, eave), { z: -0.1, blocks: 0 }), PATCH));
  h.add('trim', belt(FILLET, -HALF, HALF, 19.42, { z: -0.08 }));
  for (const x of [-6.5, -5.98, -4.88, -3.74, -2.53, -1.22, 0, 1.22, 2.53, 3.74, 4.88, 5.98, 6.5]) {
    bracket(h, x, eave, { w: 0.34, tall: 0.66, out: 0.72, z: -0.1 });
    if (near) h.add('trim', M.put(M.turned([[0, -0.17], [0.09, -0.14], [0.15, -0.05], [0.16, 0]], { n: 10, a0: -M.PI / 2, a1: M.PI / 2 }), { at: [x, 19.44, -0.09], scale: [1, 1, 0.7] }), stone(x - 0.17, x + 0.17, 19.44, 19.9, -0.1, 0.02, { bevel: 0.01 }));
  }
  if (near) for (let x = -6.3; x < 6.35; x += 0.13) h.add('trim', stone(x - 0.035, x + 0.035, 20.36, 20.46, -0.1, -0.03, { bevel: 0 }));
  h.add('trim', belt([[0, 0], [0.86, 0], [0.86, 0.12], [0.94, 0.16], [0.96, 0.24], [0, 0.3]], -HALF, HALF, eave, { z: -0.1 }));
  h.add('wall', M.fine(M.face([[-half + 0.4, eave + 0.26], [half - 0.4, eave + 0.26], [0, peak - 0.1]], { z: 0.02, blocks: 0 }), PATCH));
  const line = (dy, k = 1) => [[-half * k, rake(half * k) + dy], [0, peak + dy], [half * k, rake(half * k) + dy]],
    edge = [[-0.5, -0.3], [-0.44, -0.3], [-0.42, -0.1], [-0.3, 0.62], [-0.16, 0.66], [-0.12, 0.8], [0, out], [0.03, out], [0.03, -1.0], [-0.5, -1.0]].map(([a, b]) => [a, b]);
  h.add('trim', M.moulding(edge, line(0.27), { on: 'wall', z: 0.02, blocks: 0 }));
  if (near) {
    const slope = Math.atan(rise);
    for (const s of [-1, 1]) for (let i = 1; i < 40; i++) {
      const x = s * i * 0.155;
      h.add('trim', M.put(M.block(0.08, 0.12, 0.08), { rot: [0, 0, -s * slope], at: [x, rake(x) - 0.42, 0.06] }));
    }
    h.add('trim', wire([[[-4.0, 21.12], [-1.1, 21.12]], [[1.1, 21.12], [4.0, 21.12]], [[-4.0, 21.12], [-0.7, 22.24]], [[4.0, 21.12], [0.7, 22.24]]], { w: 0.12, d: 0.05, z: 0.07 }));
    h.add('trim', wire([ring(0, 21.62, 0.74, 36)], { w: 0.2, d: 0.12, z: 0.15 }), M.put(M.turned([[0.62, 0], [0.62, 0.02], [0.3, 0.1], [0, 0.13]], { n: 8 }), { rot: [M.PI / 2, 0, 0], at: [0, 21.62, 0.02] }));
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * 2 * M.PI;
      h.add('trim', M.put(acanthus(0.13, 0.17, { teeth: 0 }), { rot: [0, 0, a], at: [Math.cos(a) * 0.74, 21.62 + Math.sin(a) * 0.74, 0.15] }));
    }
  } else h.add('trim', M.put(M.turned([[0.84, 0], [0.84, 0.12], [0, 0.12]], { n: 16 }), { rot: [M.PI / 2, 0, 0], at: [0, 21.62, 0.02] }));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = s * (2.02 + i * 0.84);
      antefix(h, x, rake(x) + 0.26, out, 0.3);
    }
    acroterion(h, s * 7.05, rake(7.05) + 0.24, out - 0.14, s);
  }
  crest(h, peak + 0.2, out - 0.2);
}

/** The scroll with a palmette that stands on each end of the gable. */
function acroterion(h, x, y, z, s) {
  h.add('trim', stone(x - 0.28, x + 0.28, y - 0.1, y + 0.02, z - 0.3, z + 0.1, { bevel: 0.01 }), M.put(M.volute(0.3, 0.22, { turns: 1.6, n: 20, side: s }), { at: [x, y + 0.3, z + 0.08] }));
  if (h.near) h.add('trim', M.put(acanthus(0.2, 0.26, { curl: 0.08 }), { rot: [0, 0, s * -0.2], at: [x - s * 0.12, y + 0.5, z] }), M.put(M.rosette(0.12, { petals: 6 }), { at: [x, y + 0.3, z + 0.1] }));
}

/** The carved crest on the peak: a palmette between scrolls that run down both slopes. */
function crest(h, y, z) {
  h.add('trim', M.put(M.slab([[-0.5, 0.05], [0.5, 0.05], [0.42, 0.62], [0.2, 1.05], [0, 1.4], [-0.2, 1.05], [-0.42, 0.62]], 0.2, { blocks: 0, back: true }), { at: [0, y - 0.05, z + 0.05] }));
  if (h.far) return;
  for (const [a, l] of [[0, 0.98], [0.2, 0.86], [-0.2, 0.86], [0.42, 0.62], [-0.42, 0.62]]) h.add('trim', M.put(acanthus(0.24, l, { curl: 0.12 }), { rot: [0, 0, a], at: [0, y + 0.3, z + 0.06] }));
  for (const s of [-1, 1]) {
    h.add('trim', M.put(M.volute(0.24, 0.16, { turns: 1.7, n: 20, side: s }), { at: [s * 0.4, y + 0.2, z + 0.12] }), M.put(M.volute(0.17, 0.14, { turns: 1.6, n: 18, side: -s }), { at: [s * 0.82, y + 0.02, z + 0.1] }));
    h.add('trim', M.put(acanthus(0.2, 0.62, { curl: 0.1 }), { rot: [0, 0, -s * 1.15], at: [s * 0.6, y + 0.12, z + 0.04] }), M.put(acanthus(0.16, 0.36, { curl: 0.1 }), { rot: [0, 0, -s * 0.4], at: [s * 0.56, y + 0.28, z + 0.02] }), M.put(M.rosette(0.09, { petals: 6 }), { at: [s * 0.4, y + 0.2, z + 0.14] }));
  }
}
