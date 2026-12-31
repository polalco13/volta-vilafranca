import * as M from '../monument.js';
import { box, casement, plate, stone, wire } from './parts.js';

const END = 7.73,
  EDGE = 3.56,
  Z = 0.06,
  STRING = 21.12,
  SOFFIT = 21.9,
  TOP = 22.17,
  APEX = 24.05,
  ROOF = 21.3;

const level = (profile, path, y, o = {}) => M.moulding(profile, path, { y, blocks: 0, ...o });
const put3 = (g, x, y, z) => M.put(g, { at: [x, y, z] });
const both = f => [-1, 1].flatMap(s => f(s));

/** A leafy console under the main cornice. drop: the long ones at the pilasters hang down below the string course and end in a tassel. */
function console28(h, x, z, drop) {
  const w = drop ? 0.3 : 0.24,
    out = drop ? 0.56 : 0.5,
    tall = drop ? 1.0 : 0.72,
    side = [[0, -tall], [0.05, -tall], [0.09, -tall * 0.8], [0.12, -tall * 0.55], [out * 0.42, -tall * 0.42], [out * 0.72, -tall * 0.36], [out * 0.92, -tall * 0.24], [out, -tall * 0.12], [out, 0], [0, 0]];
  h.add('cut', M.put(M.slab(side, w, { blocks: 0, back: true }), { rot: [0, -M.PI / 2, 0], at: [x - w / 2, SOFFIT, z] }));
  if (h.far) return;
  h.add('cut', stone(x - w / 2 - 0.02, x + w / 2 + 0.02, SOFFIT - 0.07, SOFFIT, z, z + out + 0.03, { bevel: 0.008 }));
  h.add('cut', M.put(M.leaf(w * 0.86, tall * 0.5, { curl: 0.75, lobes: 3 }), { rot: [0.5, 0, 0], at: [x, SOFFIT - tall * 0.92, z + 0.08] }));
  for (const s of [-1, 1]) h.add('cut', M.put(M.volute(0.075, 0.02, { turns: 1.4, n: 14, side: s }), { rot: [0, (s * M.PI) / 2, 0], at: [x + s * (w / 2 + 0.012), SOFFIT - 0.2, z + out - 0.12] }));
  if (drop) h.add('cut', stone(x - w / 2 - 0.03, x + w / 2 + 0.03, SOFFIT - tall * 0.74, SOFFIT - tall * 0.68, z, z + 0.17, { bevel: 0.006 }), M.put(M.turned([[0, -0.26], [0.03, -0.22], [0.075, -0.12], [0.1, -0.03], [0.105, 0]], { n: 12, a0: -M.PI / 2, a1: M.PI / 2 }), { at: [x, SOFFIT - tall + 0.02, z], scale: [1.1, 1, 0.9] }));
}

/** A half-round shell between two consoles. */
function shell(h, x, z) {
  const r = 0.44,
    y = 21.25,
    arc = (q, n = 18) => Array.from({ length: n + 1 }, (_, i) => [x - Math.cos((i / n) * M.PI) * q, y + Math.sin((i / n) * M.PI) * q]);
  h.add('cut', M.moulding([[0, 0], [0, 0.03], [0.03, 0.045], [0.06, 0.03], [0.07, 0]], arc(r), { on: 'wall', z, blocks: 0 }), level([[0, 0], [0.03, 0], [0.03, 0.03], [0, 0.04]], [[x - r - 0.07, z], [x + r + 0.07, z]], y - 0.04));
  if (h.far) return;
  const rays = [];
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * M.PI,
      c = Math.cos(a),
      s = Math.sin(a);
    rays.push(M.put(M.turned([[0.012, 0], [0.036, 0.16], [0.044, 0.24], [0, 0.3]], { n: 6, a0: -M.PI / 2, a1: M.PI / 2 }), { rot: [0, 0, a - M.PI / 2], at: [x + c * 0.1, y + s * 0.1, z], scale: [1, 1, 0.8] }));
  }
  h.add('cut', rays, M.put(M.turned([[0.09, 0], [0.09, 0.03], [0.05, 0.045], [0, 0.045]], { n: 12 }), { rot: [M.PI / 2, 0, 0], at: [x, y + 0.03, z] }));
}

/** From the string course to the top of the main cornice, with the curved gable over the middle and a parapet behind. */
export function crown(h) {
  const { near } = h,
    corona = [[0, 0], [0.5, 0], [0.5, 0.1], [0.53, 0.105], [0.56, 0.15], [0.62, 0.19], [0.69, 0.215], [0.7, 0.225], [0.7, 0.27], [0, 0.33]],
    bed = [[0, 0], [0.03, 0.01], [0.035, 0.05], [0.06, 0.055], [0.06, 0.13], [0.1, 0.135], [0.12, 0.17], [0.16, 0.2], [0.16, 0.215], [0, 0.22]],
    parts = [[-END, -EDGE, 0], [-EDGE, EDGE, Z], [EDGE, END, 0]];
  for (const [a, b, z] of parts) {
    if (!z) h.add('wall', M.face(box(a, b, STRING, SOFFIT), { z, blocks: 0 }));
    h.add('cut', level(bed, [[a, z], [b, z]], SOFFIT - 0.22, { ends: false }));
    if (near) {
      const n = Math.round((b - a) / 0.105);
      h.add('cut', Array.from({ length: n }, (_, i) => stone(a + ((i + 0.2) * (b - a)) / n, a + ((i + 0.8) * (b - a)) / n, SOFFIT - 0.165, SOFFIT - 0.092, z + 0.05, z + 0.088, { bevel: 0 })));
    }
  }
  h.add('cut', level(corona, [[-END, 0], [-EDGE - 0.32, 0], [-EDGE - 0.32, Z + 0.02], [EDGE + 0.32, Z + 0.02], [EDGE + 0.32, 0], [END, 0]], SOFFIT, { tint: 0xf4eee2 }));
  const thin = [[0, 0], [0.03, 0.008], [0.045, 0.05], [0.055, 0.055], [0.055, 0.08], [0, 0.09]];
  h.add('cut', level(thin, [[-EDGE, 0], [-EDGE, Z], [EDGE, Z], [EDGE, 0]], STRING + 0.04));
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-END, -EDGE] : [EDGE, END],
      c = s * 5.58;
    h.add('cut', level(thin, [[a, 0], [b, 0]], STRING - 0.1, { ends: false }), level(thin, [[c - 0.86, 0.03], [c + 0.86, 0.03]], STRING + 0.03), M.face(box(c - 0.86, c + 0.86, STRING - 0.02, SOFFIT - 0.2), { z: 0.03, blocks: 0 }));
    for (const x of [c - 0.7, c + 0.7]) console28(h, x, 0.03, false);
    for (const x of [s * 3.79, s * 7.5]) console28(h, x, 0, true);
    shell(h, c, 0.03);
  }
  for (const x of [-2.415, -0.805, 0.805, 2.415]) console28(h, x, Z, false);
  for (const x of [-3.36, 3.36]) console28(h, x, Z, true);
  for (const x of [-1.61, 0, 1.61]) shell(h, x, Z);

  parapet(h, TOP - 0.05, TOP + 1.0, -0.72, -0.18, [-5.58, 5.58].flatMap(x => slotsRound(x)));
  gable(h);
}

/** Middles of the slots of one bay: groups of three, five and three. */
export const slotsRound = x => [-1.42, 0, 1.42].flatMap((g, i) => Array.from({ length: i === 1 ? 5 : 3 }, (_, j) => x + g + (j - (i === 1 ? 2 : 1)) * 0.165));

/** A parapet from y0 to y1 between the planes z0 and z1 with narrow slots at the places `at` and a coping. */
export function parapet(h, y0, y1, z0, z1, at) {
  const holes = h.near ? at.map(x => box(x - 0.045, x + 0.045, y1 - 0.72, y1 - 0.24)) : [],
    wall = box(-END, END, y0, y1 - 0.08);
  h.add('wall', M.face(wall, { z: z1, holes, blocks: 0 }), M.put(M.face(wall, { holes: holes.map(o => o.map(([x, y]) => [-x, y]).reverse()), blocks: 0 }), { rot: [0, M.PI, 0], at: [0, 0, z0] }), ...holes.map(o => M.sides(o, z1, z0, { inside: true, blocks: 0 })));
  h.add('cut', stone(-END, END, y1 - 0.08, y1, z0 - 0.04, z1 + 0.04, { bevel: 0.02 }), stone(-END, END, y0, y0 + 0.14, z1 - 0.02, z1 + 0.03, { bevel: 0.01 }));
}

/** The curved gable: a segment of a circle with its own cornice, a toothed inner arch and a round medallion. */
function gable(h) {
  const w = EDGE + 0.34,
    y = TOP + 0.03,
    r = 5.8,
    turn = Math.asin(w / r),
    n = h.near ? 40 : 12,
    arc = (q, k = 1, m = n) => Array.from({ length: m + 1 }, (_, i) => {
      const t = -turn * k + (2 * turn * k * i) / m;
      return [Math.sin(t) * (r - q), APEX - r + Math.cos(t) * (r - q)];
    }),
    outer = arc(0),
    body = [[-w, y], [w, y], ...outer.slice().reverse()];
  h.add('cut', plate(body, -1.0, 1.0, { back: true }));
  const edge = arc(0.3);
  h.add('cut', M.moulding([[0, 0], [0, 0.42], [0.08, 0.43], [0.1, 0.46], [0.16, 0.5], [0.22, 0.58], [0.24, 0.62], [0.3, 0.62], [0.3, 0]], edge, { on: 'wall', z: 0, blocks: 0 }));
  if (h.far) return;
  const inner = arc(0.62, 0.8);
  h.add('cut', M.moulding([[0, 0], [0, 0.04], [0.03, 0.05], [0.05, 0.02], [0.15, 0.02], [0.17, 0.06], [0.2, 0.06], [0.2, 0]], inner.filter(p => p[1] > y + 0.02), { on: 'wall', z: 0, blocks: 0, ends: false }));
  const N = 58,
    teeth = arc(0.52, 0.78, N).filter(p => p[1] > y + 0.12);
  h.add('cut', teeth.map(([a, b]) => M.put(plate(box(-0.032, 0.032, -0.045, 0.045), 0.02, 0.03), { rot: [0, 0, -Math.asin(a / (r - 0.52))], at: [a, b, 0] })));
  const m = y + 0.56,
    ring = (q, x = 0, v = m) => Array.from({ length: 25 }, (_, i) => [x + Math.cos((i / 24) * 2 * M.PI) * q, v + Math.sin((i / 24) * 2 * M.PI) * q]),
    loop = a => ring(0.105, Math.cos(a) * 0.125, m + Math.sin(a) * 0.125);
  h.add('cut', wire([ring(0.37), ring(0.3), ...[0.25, 0.75, 1.25, 1.75].map(a => loop(a * M.PI))], { w: 0.032, d: 0.03, z: 0.032 }));
  h.add('cut', wire([[[0.5, m - 0.34], [0.46, m], [0.5, m + 0.36]], [[-0.5, m - 0.34], [-0.46, m], [-0.5, m + 0.36]], [[0.62, y + 0.1], [0.7, y + 0.72], [1.75, y + 0.52], [2.6, y + 0.1], [0.62, y + 0.1]], [[-0.62, y + 0.1], [-0.7, y + 0.72], [-1.75, y + 0.52], [-2.6, y + 0.1], [-0.62, y + 0.1]]], { w: 0.025, d: 0.02, z: 0.02 }));
  palmette(h, 0, APEX - 0.04, 1.0, 9, 1);
  for (const s of [-1, 1]) palmette(h, s * (w - 0.1), y + 0.32, 0.58, 5, s);
  for (const s of [-1, 1]) for (const q of [0.34, 0.5]) h.add('cut', M.put(M.volute(0.11, 0.1, { turns: 1.2, n: 14, side: s }), { at: [s * w * q, APEX - r + Math.sqrt(r * r - (w * q) ** 2) + 0.07, 0.36] }));
}

/** A fan of leaves standing on the gable. lean: 1 or -1 turns the outer ones to that side when there are only a few. */
function palmette(h, x, y, tall, n, lean) {
  const open = n > 5 ? 1.25 : 0.95,
    tilt = n > 5 ? 0 : lean * 0.42;
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1,
      a = -t * open - tilt,
      long = tall * (1 - 0.34 * t * t);
    h.add('cut', M.put(M.slab([[-0.035, 0], [0.035, 0], [0.1, long * 0.62], [0.085, long * 0.86], [0, long], [-0.085, long * 0.86], [-0.1, long * 0.62]].map(([u, v]) => [u * tall, v]), 0.1, { back: true, bevel: 0.02, blocks: 0 }), { rot: [0, 0, a], at: [x + Math.sin(-a) * 0.1 * tall, y + 0.1 * tall, 0.42 + 0.03 * Math.cos(i * 2.2)] }));
  }
  for (const s of [-1, 1]) h.add('cut', M.put(M.volute(0.15 * tall, 0.12, { turns: 1.4, n: 16, side: s }), { at: [x + s * 0.2 * tall, y + 0.12 * tall, 0.44] }));
}
