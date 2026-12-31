import * as M from '../monument.js';
import { bow, box, casement, closed, plate, stone, wire } from './parts.js';

const AXES = [-1.61, 0, 1.61],
  COLUMNS = [-2.415, -0.805, 0.805, 2.415],
  HALF = 0.63,
  R = 0.6,
  /** Outer edge of the middle part and inner edge of its pilasters, the plane it stands in. */
  EDGE = 3.56,
  PILASTER = 3.16,
  Z = 0.06,
  BACK = -0.44,
  FRAME = 0x302a29,
  IRON = 0x2b2826,
  /** The ground of the carved panels: the stone of the pattern, a little dusty. */
  GROUND = 0xe4dccd;

const level = (profile, path, y, o = {}) => M.moulding(profile, path, { y, blocks: 0, ...o });
const put3 = (g, x, y, z) => M.put(g, { at: [x, y, z] });
const both = f => [-1, 1].flatMap(s => f(s));

/** The edge of a balcony slab: a fascia, a hollow and a roll under a thin upper edge. In a box .24 high. */
export const SLAB = [[0, 0], [0.02, 0], [0.024, 0.075], [0.04, 0.08], [0.044, 0.105], [0.06, 0.12], [0.085, 0.16], [0.09, 0.2], [0.11, 0.21], [0.11, 0.24], [0, 0.24]];

/** A balcony slab whose top lies at y, between x0 and x1, `out` before the plane z. */
export function slab(h, y, x0, x1, out, z = 0, tall = 0.2) {
  const d = z + out - 0.11,
    a = x0 + 0.11,
    b = x1 - 0.11,
    k = tall / 0.24;
  h.add('cut', level(SLAB.map(([o, u]) => [o, u * k]), [[a, z - 0.02], [a, d], [b, d], [b, z - 0.02]], y - tall), M.prism([[a, d], [b, d], [b, z - 0.02], [a, z - 0.02]], y - tall, y, { blocks: 0, bottom: true, tint: 0xd8cebf }));
}

/** A row of long iron loops between a lower and an upper rail with a handrail above, round a balcony slab. posts: places of the stouter bars. */
export function loops(h, y, x0, x1, out, posts, z = 0) {
  const front = z + out - 0.07,
    l = x0 + 0.06,
    r = x1 - 0.06,
    pitch = 0.1425,
    run = (a, b) => {
      const n = Math.max(1, Math.round((b - a) / pitch)),
        p = (b - a) / n,
        w = 0.056,
        lines = [],
        steps = 5;
      for (let i = 0; i < n; i++) {
        const c = a + (i + 0.5) * p,
          line = [];
        for (let j = 0; j <= steps; j++) line.push([c + Math.cos((j / steps) * M.PI) * w, y + 0.735 + Math.sin((j / steps) * M.PI) * w]);
        for (let j = 0; j <= steps; j++) line.push([c + Math.cos(M.PI + (j / steps) * M.PI) * w, y + 0.1 + Math.sin(M.PI + (j / steps) * M.PI) * w]);
        line.push(line[0]);
        lines.push(line);
      }
      const ties = [];
      for (let i = 1; i < n; i++) for (const q of [0.205, 0.655]) ties.push([[a + i * p - 0.02, y + q], [a + i * p + 0.02, y + q]]);
      return [wire(lines, { w: 0.011, d: 0.011 }), wire(ties, { w: 0.016, d: 0.014, z: 0.002 })];
    };
  if (h.near) {
    h.put('paint', IRON, M.put(run(l, r), { at: [0, 0, front] }));
    for (const [x, s] of [[l, -1], [r, 1]]) h.put('paint', IRON, M.put(run(-(front - z) / 2, (front - z) / 2), { rot: [0, (s * M.PI) / 2, 0], at: [x, 0, (front + z) / 2] }));
    for (const x of posts) h.put('paint', IRON, stone(x - 0.012, x + 0.012, y - 0.02, y + 0.93, front - 0.02, front + 0.006, { bevel: 0 }));
    for (const x of [l, r]) h.put('paint', IRON, stone(x - 0.02, x + 0.02, y, y + 0.95, front - 0.02, front + 0.02, { bevel: 0 }));
  } else {
    const n = Math.round((r - l) / 0.285);
    h.put('paint', IRON, wire(Array.from({ length: n + 1 }, (_, i) => [[l + ((r - l) * i) / n, y], [l + ((r - l) * i) / n, y + 0.9]]), { w: 0.036, d: 0, z: front }));
  }
  const rail = (v, w, t) => M.rod([[l, y + v, z], [l, y + v, front], [r, y + v, front], [r, y + v, z]], 1, { flat: [t, w] });
  h.put('paint', IRON, rail(0.035, 0.03, 0.02), rail(0.805, 0.03, 0.02), rail(0.935, 0.05, 0.024));
}

/** The lozenge lattice with one three-lobed leaf in each field, raised on a sunk ground. inside(x, y) tells where it shows. cx: a column of whole lozenges stands on it. */
function lattice(x0, x1, y0, y1, z, inside, cx) {
  const a = 0.148,
    b = 0.174,
    bars = [],
    leaves = [],
    ok = (x, y) => x > x0 && x < x1 && y > y0 && y < y1 && inside(x, y),
    leaf = (x, y) => {
      for (const [dx, dy, r, s] of [[0, 0.028, 0.026, 1.5], [-0.034, -0.012, 0.022, 1], [0.034, -0.012, 0.022, 1]]) {
        if (!ok(x + dx - r, y + dy) || !ok(x + dx + r, y + dy)) continue;
        leaves.push(Array.from({ length: 9 }, (_, i) => [x + dx + Math.cos((i / 8) * 2 * M.PI) * r, y + dy + Math.sin((i / 8) * 2 * M.PI) * r * s]));
      }
      for (const q of [-0.02, 0, 0.02]) if (ok(x + q * 1.6, y - 0.066)) bars.push([[x + q * 0.4, y - 0.036], [x + q * 1.5, y - 0.062]]);
    };
  for (let i = -8; i <= 8; i++)
    for (let j = -30; j <= 30; j++) {
      if ((i + j) % 2) continue;
      const x = cx + (i * a) / 2,
        y = y1 - 0.09 + (j * b) / 2;
      if (x < x0 - a || x > x1 + a || y < y0 - b || y > y1 + b) continue;
      if (ok(x, y)) leaf(x, y);
      for (const s of [-1, 1]) {
        const p = [x, y + b / 2],
          q = [x + (s * a) / 2, y],
          mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
          c = t => [mid[0] + (q[0] - p[0]) * t, mid[1] + (q[1] - p[1]) * t];
        if (ok(...c(-0.4)) && ok(...c(0.4))) bars.push([c(-0.42), c(0.42)]);
      }
    }
  return [wire(bars, { w: 0.014, d: 0.012, z: z + 0.012 }), wire(leaves, { w: 0.01, d: 0.012, z: z + 0.012 })];
}

/** A tendril of scrolls in a little framed panel. */
function tendril(x0, x1, y0, y1, z) {
  const n = 4,
    w = (x1 - x0 - 0.05) / n,
    lines = [];
  for (let i = 0; i < n; i++) {
    const c = x0 + 0.025 + (i + 0.5) * w,
      m = (y0 + y1) / 2,
      s = i % 2 ? 1 : -1;
    lines.push(Array.from({ length: 12 }, (_, j) => {
      const t = j / 11,
        r = w * 0.44 * (1 - t * 0.75),
        a = M.PI * (0.9 - 2.6 * t);
      return [c + Math.cos(a) * r, m + s * Math.sin(a) * r * 0.85];
    }));
  }
  return [plate(box(x0, x1, y0, y1), z, 0.022, { bevel: 0.006, holes: [box(x0 + 0.03, x1 - 0.03, y0 + 0.022, y1 - 0.022)] }), wire(lines, { w: 0.013, d: 0.014, z: z + 0.016 })];
}

/** A band of upright flutes that leans out from y0 to y1, as it carries the slab above. */
function cove(h, y0, y1, from, to) {
  const x0 = -EDGE + 0.02,
    x1 = EDGE - 0.02,
    n = h.near ? Math.round((x1 - x0) / 0.088) : 1,
    m = h.near ? 5 : 1,
    rows = [];
  for (let i = 0; i <= 5; i++) {
    const t = i / 5,
      lean = from + (to - from) * t ** 2.2,
      ends = Math.sin(Math.min(1, Math.min(t, 1 - t) * 6) * (M.PI / 2));
    rows.push(Array.from({ length: n * m + 1 }, (_, j) => [x0 + ((x1 - x0) * j) / (n * m), y0 + (y1 - y0) * t, Z + lean - (h.near ? Math.sin(((j % m) / m) * M.PI) * 0.03 * ends : 0)]));
  }
  h.add('cut', M.surface(rows, { crease: 50, blocks: 0 }), level([[0, 0], [0.03, 0.01], [0.04, 0.05], [0, 0.06]], [[x0, Z], [x1, Z]], y0 - 0.05), both(s => stone(Math.min(s * (EDGE - 0.02), s * (EDGE - 0.06)), Math.max(s * (EDGE - 0.02), s * (EDGE - 0.06)), y0, y1, 0, Z + from, { bevel: 0 })));
}

/** A bracket under a slab: a ribbed block over a hollow stem. x: its middle, top: underside of the slab. */
export function bracket(h, x, top, { w, tall, out, z = Z }) {
  const side = [[0, -tall], [out * 0.22, -tall], [out * 0.3, -tall * 0.82], [out * 0.36, -tall * 0.6], [out * 0.55, -tall * 0.42], [out * 0.62, -tall * 0.36], [out * 0.9, -tall * 0.24], [out, -tall * 0.12], [out, 0], [0, 0]];
  h.add('cut', M.put(M.slab(side, w, { blocks: 0, back: true, tint: 0xe2dfd8 }), { rot: [0, -M.PI / 2, 0], at: [x - w / 2, top, z] }));
  if (h.far) return;
  h.add('cut', stone(x - w / 2 - 0.02, x + w / 2 + 0.02, top - tall * 0.12, top, z, z + out + 0.02, { bevel: 0.006 }));
  for (const [v, o] of [[0.38, 0.62], [0.46, 0.53], [0.8, 0.33]]) h.add('cut', M.rod([[x - w / 2 - 0.008, top - tall * v, z + out * o], [x + w / 2 + 0.008, top - tall * v, z + out * o]], 0.013, { n: 6 }));
}

/** One opening of an arcade as an outline from its floor. */
const opening = (x, y, s) => [[x - HALF, y], [x + HALF, y], [x + HALF, s], ...bow({ x, y: s, r: R, n: 26 }).reverse(), [x - HALF, s]];

/** The window behind such an opening. */
const pane = (x, y, s) => [[x - HALF, y + 0.05], [x + HALF, y + 0.05], ...bow({ x, y: s - 0.06, r: HALF, n: 22 }).reverse()];

/** What lies beside the arches: a panel cut by the outer one, a small one and a tall one below. Returned for the right side. */
function fields(y, s, ped) {
  const c = 1.042,
    a0 = Math.asin(0.08 / c),
    a1 = Math.asin(0.79 / c),
    arc = Array.from({ length: 9 }, (_, i) => {
      const a = a1 + ((a0 - a1) * i) / 8;
      return [1.61 + Math.cos(a) * c, s + Math.sin(a) * c];
    });
  return { upper: [[2.99, s + 0.08], [2.99, s + 0.79], ...arc], small: [2.62, 3.1, s - 0.27, s - 0.13], tall: box(2.55, 3.13, y + 0.02, s - 0.35), strip: box(2.71, 3.0, y + ped + 0.12, s - 0.5) };
}

/**
 * Three arches on columns between two pilasters, from the floor y to the underside of the next slab.
 * s: height where the arches spring, ped: height of the pedestals, cap: heights of neck, foot and top of the pilasters' capitals, round: turned columns or square posts, carved: lattice in the panels.
 */
function triple(h, { y, top, s, ped, cap, round, carved, rail, glass = 0x59605f, blinds = false }) {
  const { near } = h,
    low = y - 0.26,
    F = fields(y, s, ped),
    flip = P => P.map(([a, b]) => [-a, b]).reverse(),
    holes = AXES.map(x => opening(x, y + 0.002, s)),
    sunk = near ? [F.upper, F.tall, flip(F.upper), flip(F.tall)] : [],
    notch = near ? [-0.805, 0.805].map(x => [[x, s + 0.63], [x + 0.21, s + 0.8], [x - 0.21, s + 0.8]]) : [];
  h.add('mid', M.fine(M.face(box(-EDGE, EDGE, low, top), { z: Z, holes: [...holes, ...sunk, ...notch], blocks: 0 }), 1.5), ...holes.map((o, i) => M.face(box(AXES[i] - 0.74, AXES[i] + 0.74, y, s + 0.76), { z: BACK, holes: [pane(AXES[i], y, s)], blocks: 0 })));
  for (const e of [-1, 1]) h.add('mid', M.surface([[[e * EDGE, low, e < 0 ? -0.02 : Z], [e * EDGE, low, e < 0 ? Z : -0.02]], [[e * EDGE, top, e < 0 ? -0.02 : Z], [e * EDGE, top, e < 0 ? Z : -0.02]]]));
  h.add('cut', ...holes.map(o => M.sides(o, Z, BACK, { inside: true, blocks: 0 })));
  if (near) {
    h.add('mid', ...sunk.map(o => M.sides(o, Z, Z - 0.022, { inside: true, blocks: 0 })), ...[F.upper, flip(F.upper)].map(o => M.face(o, { z: Z - 0.022, blocks: 0, tint: carved === 2 ? GROUND : 0xf2ebde })), ...[F.tall, flip(F.tall)].map(o => M.face(o, { z: Z - 0.022, blocks: 0 })));
    h.add('cut', ...notch.flatMap(o => [M.sides(o, Z, Z - 0.02, { inside: true, blocks: 0 }), M.face(o, { z: Z - 0.02, blocks: 0, tint: GROUND })]));
    const [a, b, c, d] = F.small;
    for (const e of [-1, 1]) {
      const [l, r] = e < 0 ? [-b, -a] : [a, b];
      h.add('cut', carved ? tendril(l, r, c, d, Z) : plate(box(l, r, c, d), Z, 0.018, { bevel: 0.006 }));
      const strip = e < 0 ? flip(F.strip) : F.strip,
        X = strip.map(p => p[0]),
        [p, q] = [Math.min(...X), Math.max(...X)],
        ys = strip.map(v => v[1]);
      if (!carved) {
        h.add('cut', wire([[...strip, strip[0]]], { w: 0.014, d: 0.012, z: Z - 0.01 }));
        continue;
      }
      h.add('mid', M.face(strip, { z: Z - 0.0212, blocks: 0, tint: GROUND }));
      h.add('cut', wire([[...strip, strip[0]]], { w: 0.012, d: 0.012, z: Z - 0.008 }), lattice(p, q, Math.min(...ys), Math.max(...ys), Z - 0.022, () => true, (p + q) / 2));
      h.add('cut', lattice(e < 0 ? -2.99 : 2.2, e < 0 ? -2.2 : 2.99, s + 0.08, s + 0.79, Z - 0.022, (u, v) => Math.hypot(Math.abs(u) - 1.61, v - s) > 1.05, e * 2.99));
    }
  }

  const f = Z + 0.13;
  for (const x of COLUMNS) {
    h.add('cut', stone(x - 0.15, x + 0.15, low, y + ped, BACK + 0.06, f, { bevel: 0.02 }));
    if (round) {
      const a = y + ped,
        shaft = [[0.145, a], [0.145, a + 0.035], [0.12, a + 0.05], [0.108, a + 0.075], [0.102, a + 0.1], [0.1, s - 0.9], [0.092, s - 0.32], [0.112, s - 0.305], [0.112, s - 0.28], [0.093, s - 0.265], [0.095, s - 0.19], [0.132, s - 0.155]];
      h.add('cut', put3(M.turned(shaft, { n: near ? 18 : 6 }), x, 0, Z + 0.02));
    } else {
      h.add('cut', stone(x - 0.12, x + 0.12, y + ped, s - 0.15, BACK + 0.06, Z + 0.07, { bevel: 0.01 }));
      if (near) h.add('cut', plate(box(x - 0.07, x + 0.07, y + ped + 0.12, s - 0.3), Z + 0.07, 0.01, { bevel: 0.004 }));
    }
    h.add('cut', stone(x - 0.145, x + 0.145, s - 0.16, s - 0.02, BACK + 0.06, f - 0.01, { bevel: 0 }), level([[0, 0], [0.004, 0], [0.004, 0.05], [0.014, 0.058], [0.03, 0.085], [0.036, 0.11], [0.045, 0.115], [0.045, 0.15], [0, 0.155]], [[x - 0.145, BACK + 0.06], [x - 0.145, f - 0.01], [x + 0.145, f - 0.01], [x + 0.145, BACK + 0.06]], s - 0.155));
  }
  for (const x of AXES) {
    h.add('cut', M.moulding([[0, 0], [0, 0.05], [0.055, 0.055], [0.065, 0.075], [0.1, 0.09], [0.13, 0.075], [0.14, 0.05], [0.185, 0.05], [0.195, 0.062], [0.225, 0.062], [0.245, 0.095], [0.285, 0.1], [0.29, 0]], bow({ x, y: s, r: R, n: 28 }), { on: 'wall', z: Z, blocks: 0, ends: false }));
    if (near && carved === 2) {
      const n = 30,
        bead = M.put(M.turned([[0, -0.028], [0.013, -0.018], [0.017, 0], [0.013, 0.018], [0, 0.028]], { n: 6 }), { rot: [0, 0, M.PI / 2] });
      h.add('cut', Array.from({ length: n }, (_, i) => {
        const a = ((i + 0.5) / n) * M.PI;
        return M.put(M.copy(bead), { rot: [0, 0, a - M.PI / 2], at: [x + Math.cos(a) * (R + 0.1), s + Math.sin(a) * (R + 0.1), Z + 0.088] });
      }));
    }
    casement(h, pane(x, y, s), { z: BACK + 0.09, frame: { slot: 'matte', hex: FRAME, w: 0.09, d: 0.06 }, rails: [s - 0.21], room: 1.8, glass, curtain: blinds ? [{ hex: 0xe0ded7, from: 0.02, to: 0.98 }] : [] });
    if (near) h.put('matte', FRAME, stone(x - HALF, x + HALF, s - 0.26, s - 0.17, BACK + 0.04, BACK + 0.105, { bevel: 0 }), wire([[...box(x - HALF + 0.13, x + HALF - 0.13, y + 0.17, s - 0.31), [x - HALF + 0.13, y + 0.17]]], { w: 0.05, d: 0.04, z: BACK + 0.105 }));
  }

  for (const e of [-1, 1]) {
    const [a, b] = e < 0 ? [-EDGE, -PILASTER] : [PILASTER, EDGE],
      p = Z + 0.05;
    h.add('cut', plate(box(a, b, low, cap[1]), Z - 0.01, 0.06, { bevel: near ? 0.008 : 0, holes: near ? [box(a + 0.1, b - 0.1, y + 0.35, cap[0] - 0.12)] : [] }));
    h.add('cut', level([[0, 0], [0.012, 0], [0.018, 0.02], [0, 0.03]], [[a, 0], [a, p], [b, p], [b, 0]], cap[0]), level([[0, 0], [0.01, 0], [0.016, 0.03], [0.05, 0.08], [0.06, 0.1], [0.075, 0.105], [0.075, 0.16], [0, 0.18]], [[a, 0], [a, p], [b, p], [b, 0]], cap[1]));
    if (near && carved === 2) h.add('cut', put3(M.rosette(0.055, { petals: 8 }), (a + b) / 2, (cap[0] + cap[1]) / 2 + 0.01, p));
  }
  loops(h, y, -EDGE - 0.02, EDGE + 0.02, 0.8, rail, 0);
}

/** The first floor: columns, carved arches and lattices, the year 1861 between two arches. */
export function noble(h) {
  const y = 5.53,
    s = 8.31;
  slab(h, y, -EDGE - 0.02, EDGE + 0.02, 0.8, 0);
  for (const x of COLUMNS) bracket(h, x, y - 0.2, { w: 0.28, tall: 0.44, out: 0.55, z: 0.05 });
  for (const x of [-3.32, 3.32]) bracket(h, x, y - 0.2, { w: 0.42, tall: 0.44, out: 0.55, z: 0.05 });
  triple(h, { y, top: 10.0, s, ped: 0.78, cap: [8.97, 9.19, 9.37], round: true, carved: 2, rail: [-1.95, 0, 1.95] });
  for (const [v, p] of [[9.37, [[0, 0], [0.03, 0], [0.034, 0.028], [0, 0.03]]], [9.44, [[0, 0], [0.02, 0], [0.03, 0.03], [0.06, 0.04], [0.065, 0.06], [0, 0.07]]]]) h.add('cut', level(p, [[-EDGE, 0], [-EDGE, Z], [EDGE, Z], [EDGE, 0]], v));
  if (h.near) {
    const v = s + 0.735,
      d = [[[-0.058, 0.022], [-0.05, 0.03], [-0.05, -0.03]], eight(-0.018, 0), [[0.026, 0.028], [0.008, 0.008], [0.004, -0.016], [0.016, -0.03], [0.03, -0.022], [0.03, -0.006], [0.014, 0.0], [0.006, -0.01]], [[0.046, 0.022], [0.054, 0.03], [0.054, -0.03]]].map(l => l.map(([a, b]) => [0.805 + a, v + b]));
    h.add('cut', wire(d, { w: 0.01, d: 0.012, z: Z - 0.008 }));
    h.add('cut', wire([-0.1, -0.05, 0, 0.05, 0.1].map(q => [[-0.805 + q * 0.35, v - 0.06], [-0.805 + q, v + 0.035]]), { w: 0.014, d: 0.012, z: Z - 0.008 }));
  }
}

const eight = (x, y) => Array.from({ length: 17 }, (_, i) => [x + Math.sin((i / 16) * 4 * M.PI) * 0.014, y + Math.cos((i / 16) * 2 * M.PI) * 0.03]);

/** The second floor: the same order, lower, under a fluted band. */
export function second(h) {
  const y = 10.08;
  slab(h, y, -EDGE - 0.02, EDGE + 0.02, 0.8, 0);
  for (const x of COLUMNS) bracket(h, x, y - 0.2, { w: 0.26, tall: 0.36, out: 0.5 });
  for (const x of [-3.32, 3.32]) bracket(h, x, y - 0.2, { w: 0.42, tall: 0.36, out: 0.5 });
  triple(h, { y, top: 13.8, s: 12.39, ped: 0.42, cap: [12.8, 12.97, 13.13], round: true, carved: 1, rail: [-1.95, 0, 1.95], glass: 0xa9b6ba, blinds: true });
  cove(h, 13.34, 13.8, 0.06, 0.2);
}

/** The third floor: square posts and plain panels. */
export function third(h) {
  const y = 14.04;
  slab(h, y, -EDGE - 0.02, EDGE + 0.02, 0.78, 0);
  triple(h, { y, top: 17.6, s: 16.33, ped: 0.4, cap: [16.72, 16.88, 17.05], round: false, carved: 0, rail: [-1.95, 0, 1.95] });
  cove(h, 17.27, 17.6, 0.06, 0.16);
}

/** The fourth floor: three straight openings between square posts under one lintel. */
export function fourth(h) {
  const { near } = h,
    y = 17.84,
    head = 20.52,
    top = 21.95,
    w = 0.535,
    holes = AXES.map(x => box(x - w, x + w, y + 0.002, head));
  slab(h, y, -EDGE - 0.02, EDGE + 0.02, 0.75, 0);
  h.add('mid', M.fine(M.face(box(-EDGE, EDGE, y - 0.24, top), { z: Z, holes, blocks: 0 }), 1.5));
  for (const e of [-1, 1]) h.add('mid', M.surface([[[e * EDGE, y - 0.24, e < 0 ? -0.02 : Z], [e * EDGE, y - 0.24, e < 0 ? Z : -0.02]], [[e * EDGE, top, e < 0 ? -0.02 : Z], [e * EDGE, top, e < 0 ? Z : -0.02]]]));
  h.add('cut', ...holes.map(o => M.sides(o, Z, BACK, { inside: true, blocks: 0 })));
  for (const x of COLUMNS) {
    h.add('cut', stone(x - 0.19, x + 0.19, y - 0.2, head - 0.3, 0, Z + 0.05, { bevel: 0.01 }), stone(x - 0.21, x + 0.21, y - 0.2, y + 0.38, 0, Z + 0.075, { bevel: 0.015 }));
    h.add('cut', level([[0, 0], [0.02, 0.005], [0.025, 0.035], [0.004, 0.04], [0.004, 0.13], [0.03, 0.16], [0.06, 0.2], [0.075, 0.21], [0.075, 0.27], [0, 0.29]], [[x - 0.19, 0], [x - 0.19, Z + 0.05], [x + 0.19, Z + 0.05], [x + 0.19, 0]], head - 0.3), stone(x - 0.19, x + 0.19, head - 0.3, head, 0, Z + 0.05, { bevel: 0 }));
    if (near) h.add('cut', plate(box(x - 0.1, x + 0.1, y + 0.5, head - 0.42), Z + 0.05, 0.012, { bevel: 0.005 }));
  }
  h.add('cut', level([[0, 0], [0.03, 0], [0.034, 0.05], [0.055, 0.07], [0.07, 0.11], [0, 0.13]], [[-2.66, 0], [-2.66, Z], [2.66, Z], [2.66, 0]], head));
  for (const x of AXES) {
    casement(h, box(x - w, x + w, y + 0.05, head), { z: BACK + 0.09, frame: { slot: 'matte', hex: FRAME, w: 0.08, d: 0.06 }, posts: [x], rails: [head - 0.5], room: 1.6, glass: 0x93a6ae, curtain: [{ hex: 0xd6d2c8, from: 0.02, to: 0.4 }, { hex: 0xd6d2c8, from: 0.62, to: 0.98 }] });
  }
  for (const e of [-1, 1]) {
    const [a, b] = e < 0 ? [-EDGE, -PILASTER] : [PILASTER, EDGE],
      [p, q] = e < 0 ? [-3.1, -2.72] : [2.72, 3.1];
    h.add('cut', plate(box(a, b, y - 0.24, 21.0), Z - 0.01, 0.06, { bevel: near ? 0.008 : 0, holes: near ? [box(a + 0.1, b - 0.1, y + 0.35, 20.6)] : [] }));
    if (near) h.add('cut', wire([[...box(p, q, y + 0.4, 20.62), [p, y + 0.4]]], { w: 0.02, d: 0.014, z: Z + 0.012 }));
  }
  loops(h, y, -EDGE - 0.02, EDGE + 0.02, 0.75, [-1.95, 0, 1.95], 0);
}
