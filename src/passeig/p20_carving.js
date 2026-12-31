import * as M from '../monument.js';
import { box, fan, plate, ring, stone, wire } from './parts.js';

const IRON = 0x3a3937,
  { PI } = M;

/** A line that rolls up: from its outer end round a middle at x, y. from: angle of that end, turns: below 0 it runs clockwise. */
export const curl = (x, y, r, from, turns, n = 22) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      a = from + turns * 2 * PI * t,
      q = r * (1 - 0.8 * t);
    return [x + Math.cos(a) * q, y + Math.sin(a) * q];
  });

const mirrored = (lines, x) => [...lines, ...lines.map(l => l.map(([a, b]) => [2 * x - a, b]))];
export const arc = (x, y, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(a0 + ((a1 - a0) * i) / n) * r, y + Math.sin(a0 + ((a1 - a0) * i) / n) * r]);

/** Side of a console from its foot up to its slab: [part of its depth, part of its height]. It swells into a roll near the top. */
const SWELL = [[0.22, -1], [0.27, -0.86], [0.36, -0.7], [0.5, -0.56], [0.7, -0.5], [0.87, -0.43], [0.96, -0.32], [0.95, -0.21], [0.88, -0.13]];

/** The front of a console as places [z, y]. */
export const swell = (top, { tall, out, z }) => SWELL.map(([a, b]) => [z + a * out, top + b * tall]);

/** Place and slope at t (0 to 1) of a soft line through points [z, y]. */
function along(line, t) {
  const q = t * (line.length - 1),
    i = Math.min(line.length - 2, Math.floor(q)),
    f = q - i,
    [a, b, c, d] = [line[Math.max(0, i - 1)], line[i], line[i + 1], line[Math.min(line.length - 1, i + 2)]],
    at = k => b[k] + 0.5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + f * (3 * (b[k] - c[k]) + d[k] - a[k]))),
    to = k => 0.5 * (c[k] - a[k]) + f * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) + 1.5 * f * f * (3 * (b[k] - c[k]) + d[k] - a[k]);
  return { p: [at(0), at(1)], d: [to(0), to(1)] };
}

/** A carved leaf that hangs down the front line [[z, y], ...] of a console, given from its foot up: a hollow rib, two ridges and lobed edges, the tip rolled forward. */
export function clad(line, x, w, { deep = 0.03, lobes = 4, steps = 3 } = {}) {
  const n = lobes * steps,
    rows = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        { p, d } = along(line, t),
        l = Math.hypot(...d),
        [nz, ny] = [d[1] / l, -d[0] / l],
        f = (i % steps) / steps,
        half = (w / 2) * (0.66 + 0.34 * Math.sin((1 - f) * PI * 0.8)) * Math.min(1, 0.6 + t * 3),
        tip = 0.03 * Math.max(0, 1 - t * 6),
        ridge = deep * (0.8 + 0.3 * f);
      return [[-1, 0.004], [-0.62, ridge * 0.8], [-0.34, ridge], [0, deep * 0.45], [0.34, ridge], [0.62, ridge * 0.8], [1, 0.004]].map(([s, o]) => [x + s * half, p[1] + ny * (o + tip) + (Math.abs(s) > 0.9 ? 0.02 * w : 0), p[0] + nz * (o + tip)]);
    });
  return M.surface(rows, { crease: 55, blocks: 0 });
}

/** A row of pearls down the front line of a console. */
export const pearls = (line, x, r = 0.014) => line.slice(1).flatMap(([z, y], i) => [0, 0.5].map(t => M.put(M.turned([[r, 0], [0, r]], { n: 4, flat: true }), { at: [x, y + (line[i][1] - y) * t, z + (line[i][0] - z) * t + 0.002] })));

/** A console with a rolled front under a balcony, its top at `top`: a leaf between two rows of pearls, or rows of pearls between fillets on a broad one (ribs of them). */
export function console20(h, x, top, { w = 0.26, tall = 0.44, out = 0.4, ribs = 0, z = 0 } = {}) {
  const line = swell(top, { tall, out, z: 0 }),
    side = [[0, top - tall], ...line, [out, top - tall * 0.12], [out, top], [0, top]];
  h.add('cut', M.put(M.slab(side, w, { blocks: 0, back: true, tint: 0xcabfae }), { rot: [0, -PI / 2, 0], at: [x - w / 2, 0, z] }));
  if (h.far) return;
  h.add('cut', stone(x - w / 2 - 0.045, x + w / 2 + 0.045, top - 0.06, top, z, z + out + 0.05, { bevel: 0.012 }), stone(x - w / 2 - 0.02, x + w / 2 + 0.02, top - 0.09, top - 0.055, z, z + out + 0.02, { bevel: 0.008 }));
  for (const s of [-1, 1]) h.add('cut', M.put(M.turned([[tall * 0.17, 0], [tall * 0.15, 0.018], [tall * 0.09, 0.006], [tall * 0.06, 0.022], [0, 0.026]], { n: 9 }), { rot: [PI / 2, 0, -s * PI / 2], at: [x + s * (w / 2 + 0.004), top - tall * 0.3, z + out * 0.74] }));
  const face = line.map(([a, b]) => [a + z, b]);
  if (ribs) {
    for (let i = 0; i < ribs; i++) h.add('cut', pearls(face, x + (i / (ribs - 1) - 0.5) * (w - 0.05), 0.016));
    for (let i = 0; i < ribs - 1; i++) h.add('cut', clad(face, x + ((i + 0.5) / (ribs - 1) - 0.5) * (w - 0.05), ((w - 0.05) / (ribs - 1)) * 0.5, { deep: 0.012, lobes: 3, steps: 2 }));
  } else {
    h.add('cut', clad(face, x, w * 0.56, { deep: 0.024, steps: 2 }));
    for (const s of [-1, 1]) h.add('cut', pearls(face, x + s * (w / 2 - 0.025)));
  }
  h.add('cut', stone(x - w / 2 - 0.02, x + w / 2 + 0.02, top - tall - 0.03, top - tall + 0.02, z, z + out * 0.3, { bevel: 0.008 }));
}

/** The leafy capital of a flat pilaster, w wide and tall high, standing on y. */
export function capital20(h, x, y, w, tall, z) {
  h.add('cut', stone(x - w / 2, x + w / 2, y, y + tall, 0, z + 0.03, { bevel: 0, tint: 0xcfc4b3 }), stone(x - w / 2 - 0.03, x + w / 2 + 0.03, y + tall - 0.05, y + tall, 0, z + 0.075, { bevel: 0.008 }), stone(x - w / 2 - 0.02, x + w / 2 + 0.02, y - 0.03, y + 0.01, 0, z + 0.045, { bevel: 0.006 }));
  if (h.far) return;
  h.add('cut', M.put(fan(w * 0.36, tall * 0.62, [-48, 0, 48], { teeth: 2, sizes: [0.95, 1, 0.95] }), { at: [x, y + tall * 0.1, z + 0.03] }));
  h.add('cut', M.put(M.rosette(w * 0.17, { petals: 6 }), { at: [x, y + tall * 0.66, z + 0.045] }));
  for (const s of [-1, 1]) h.add('cut', M.put(M.volute(w * 0.17, 0.025, { turns: 1.2, n: 12, side: s }), { at: [x + s * w * 0.36, y + tall * 0.72, z + 0.06] }));
}

/** The carved band over a window. kind: palmettes under small arches, or discs strung on a cord. */
export function frieze20(h, x0, x1, y0, y1, z, kind) {
  h.add('cut', plate(box(x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05), 0, z + 0.012, { tint: 0xe2d9cb }));
  if (h.far) return;
  const tall = y1 - y0,
    n = Math.max(3, Math.round((x1 - x0) / (tall * (kind === 'palmette' ? 0.82 : 0.98)))),
    step = (x1 - x0) / n,
    m = (y0 + y1) / 2;
  const lines = [[[x0 - 0.03, y0 - 0.025], [x1 + 0.03, y0 - 0.025], [x1 + 0.03, y1 + 0.025], [x0 - 0.03, y1 + 0.025], [x0 - 0.03, y0 - 0.025]]];
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * step;
    if (kind === 'palmette') {
      lines.push(arc(x, m - tall * 0.05, step * 0.4, -0.35 * PI, 1.35 * PI, 10));
      h.add('cut', M.put(fan(step * 0.26, tall * 0.62, [-36, 0, 36], { teeth: 1 }), { at: [x, y0 + tall * 0.06, z + 0.012] }));
      if (i) h.add('cut', M.put(M.turned([[0.022, 0], [0.018, 0.014], [0, 0.02]], { n: 6 }), { rot: [PI / 2, 0, 0], at: [x - step / 2, m + tall * 0.3, z + 0.012] }));
    } else {
      lines.push(ring(x, m, tall * 0.34, 10));
      h.add('cut', M.put(M.turned([[tall * 0.17, 0], [tall * 0.12, 0.02], [0, 0.03]], { n: 7 }), { rot: [PI / 2, 0, 0], at: [x, m, z + 0.012] }));
      if (i) lines.push([[x - step + tall * 0.34, m + 0.02], [x - tall * 0.34, m - 0.02]], [[x - step / 2, y0 + 0.01], [x - step / 2, y1 - 0.01]]);
    }
  }
  h.add('cut', wire(lines, { w: 0.02, d: 0.018, z: z + 0.03 }));
}

/** The sundial of rays, bow and garland on the piers of the stone parapets. Returns shapes on the plane z. */
export function dial(x, y, w, tall, z) {
  const r = Math.min(w * 0.36, tall * 0.4),
    lines = [arc(x, y + tall * 0.34, r * 0.42, 1.12 * PI, 1.88 * PI, 8), ring(x, y + tall * 0.17, r * 0.13, 10), [[x - r, y + tall * 0.15], [x + r, y + tall * 0.15]], arc(x, y + tall * 0.17, r * 0.62, 1.05 * PI, 1.95 * PI, 10), [[x - r * 0.86, y - tall * 0.12], [x - r * 0.45, y - tall * 0.3], [x, y - tall * 0.35], [x + r * 0.45, y - tall * 0.3], [x + r * 0.86, y - tall * 0.12]]];
  for (let i = 1; i < 8; i++) {
    const a = PI * (1 + i / 8),
      l = r * (1.05 + 0.4 * Math.sin((i / 8) * PI));
    lines.push([[x + Math.cos(a) * r * 0.16, y + tall * 0.17 + Math.sin(a) * r * 0.16], [x + Math.cos(a) * l, y + tall * 0.17 + Math.sin(a) * l]]);
  }
  for (const s of [-1, 1]) lines.push([[x + s * r, y + tall * 0.09], [x + s * r, y + tall * 0.21]], [[x + s * r * 0.5, y - tall * 0.25], [x + s * r * 0.55, y - tall * 0.42]]);
  return [wire(lines, { w: 0.015, d: 0.01, z: z + 0.01 }), M.put(M.turned([[r * 0.11, 0], [0, 0.02]], { n: 7 }), { rot: [PI / 2, 0, 0], at: [x, y + tall * 0.38, z] })];
}

/** The two-leaved iron house door between x0 and x1 with its fixed light above. */
export function ironDoor(h, x0, x1, y0, top, z) {
  const w = x1 - x0,
    x = (x0 + x1) / 2,
    bar = top - 0.86,
    put = (...g) => h.put('matte', IRON, ...g);
  if (h.far) return put(M.face(box(x0, x1, y0, top), { z, blocks: 0 }));
  h.put('matte', 0x121110, M.face(box(x0, x1, y0 + 0.3, top), { z: z - 0.07, blocks: 0 }));
  const frame = (a, b, c, d, t, deep = 0.05) => put(stone(a, a + t, c, d, z - deep, z, { bevel: 0 }), stone(b - t, b, c, d, z - deep, z, { bevel: 0 }), stone(a, b, c, c + t, z - deep, z, { bevel: 0 }), stone(a, b, d - t, d, z - deep, z, { bevel: 0 }));
  const flat = (lines, t = 0.022) => put(wire(lines, { w: t, d: 0.02, z: z - 0.008 }));
  const chain = (cx, a, b, r) => {
    const n = Math.max(2, Math.round((b - a) / (r * 2.15))),
      step = (b - a) / n,
      out = [];
    for (let i = 0; i < n; i++) {
      const y = a + (i + 0.5) * step,
        s = i % 2 ? 1 : -1;
      out.push(curl(cx, y, r, (s * PI) / 2, s * 1.35, 13), [[cx, y + s * r], [cx + s * r * 0.95, y + s * r * 1.12]]);
    }
    return out;
  };
  frame(x0, x1, bar, top, 0.05);
  frame(x0 + 0.17, x1 - 0.17, bar, top - 0.18, 0.05);
  put(stone(x - 0.03, x + 0.03, y0, bar, z - 0.06, z + 0.012, { bevel: 0.006 }));
  put(stone(x0, x1, bar - 0.045, bar + 0.02, z - 0.06, z + 0.035, { bevel: 0.008 }));
  for (const c of [x0 + 0.11, x1 - 0.11]) flat(chain(c, bar + 0.05, top - 0.18, 0.052), 0.016);
  const across = chain(0, 0, w - 0.16, 0.055).map(l => l.map(([a, b]) => [x0 + 0.08 + b, top - 0.115 + a]));
  flat(across, 0.016);
  const y = bar + 0.05,
    big = [
      [...arc(x, y - 0.06, 0.55, 0.08 * PI, 0.36 * PI, 8), ...curl(x + 0.16, y + 0.47, 0.085, 0.2 * PI, 1.2, 14)],
      [[x + 0.2, y + 0.05], [x + 0.42, y + 0.22], [x + 0.62, y + 0.42], [x + 0.75, y + 0.5], ...curl(x + 0.77, y + 0.42, 0.08, 0.6 * PI, -1.2, 14)],
      [[x + 0.42, y + 0.22], [x + 0.36, y + 0.36], ...curl(x + 0.4, y + 0.46, 0.08, 1.2 * PI, -1.2, 14)],
      [[x + 0.42, y + 0.22], [x + 0.55, y + 0.12], [x + 0.72, y + 0.03], ...curl(x + 0.77, y + 0.11, 0.08, 1.4 * PI, 1.2, 14)],
      curl(x + 0.4, y + 0.09, 0.075, 0.5 * PI, -1.3, 14),
      curl(x + 0.58, y + 0.27, 0.07, 1.1 * PI, 1.3, 14),
      curl(x + 0.08, y + 0.38, 0.065, 0, 1.3, 14),
      curl(x + 0.09, y + 0.09, 0.045, 0.5 * PI, 1.2, 10),
    ];
  flat(mirrored(big, x), 0.03);
  flat([arc(x, y, 0.2, 0, PI), arc(x, y, 0.15, 0, PI)], 0.035);
  for (const s of [-1, 1]) {
    const a = s < 0 ? x0 : x + 0.01,
      b = s < 0 ? x - 0.01 : x1,
      l = a + 0.2,
      r = b - 0.2,
      m = (l + r) / 2,
      half = (r - l) / 2;
    frame(a, b, y0, bar - 0.05, 0.045);
    for (const v of [l - 0.05, r]) put(stone(v, v + 0.05, y0, bar - 0.05, z - 0.05, z, { bevel: 0 }));
    for (const c of [a + 0.097, b - 0.097]) flat(chain(c, y0 + 0.32, bar - 0.25, 0.05), 0.016);
    for (const v of [y0 + 0.28, bar - 0.21, bar - 0.66]) put(stone(a, b, v, v + 0.05, z - 0.05, z + 0.004, { bevel: 0 }));
    put(plate(box(a, b, y0, y0 + 0.3), z - 0.05, 0.03), plate(box(l + 0.05, r - 0.05, y0 + 0.08, y0 + 0.23), z - 0.02, 0.018, { bevel: 0.008 }));
    const holes = [];
    for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) holes.push(box(l + 0.02 + (i * (r - l - 0.02)) / 11, l + 0.02 + (i * (r - l - 0.02)) / 11 + 0.034, bar - 0.145 + j * 0.05, bar - 0.115 + j * 0.05));
    put(plate(box(a, b, bar - 0.17, bar - 0.05), z - 0.04, 0.03, { holes }));
    const c = bar - 0.41,
      oval = Array.from({ length: 21 }, (_, i) => [m + Math.cos((i / 20) * 2 * PI) * 0.075, c + Math.sin((i / 20) * 2 * PI) * 0.1]);
    flat([oval], 0.02);
    flat(mirrored([curl(m + 0.09, c + 0.12, 0.05, 1.2 * PI, 1.2, 12), curl(m + 0.09, c - 0.12, 0.05, 0.8 * PI, -1.2, 12), curl(m + 0.17, c + 0.055, 0.045, 0.5 * PI, -1.2, 12), curl(m + 0.17, c - 0.055, 0.045, 1.5 * PI, 1.2, 12), ring(r - 0.055, c, 0.028, 10), arc(r, c + 0.2, 0.09, PI, 1.5 * PI, 6), arc(r, c - 0.2, 0.09, 0.5 * PI, PI, 6)], m), 0.02);
    const lo = y0 + 0.33,
      hi = bar - 0.68;
    flat(mirrored([[[m + 0.085, lo + 0.25], [m + 0.085, hi - 0.06]], [[m + half * 0.68, lo + 0.3], [m + half * 0.68, hi - 0.12]], curl(m + half * 0.72, hi - 0.1, 0.07, PI, -1.3, 14), arc(m, hi - 0.17, 0.085, 0, 0.5 * PI, 6), curl(m + 0.05, hi - 0.06, 0.04, 0, 1.2, 10), curl(m + half * 0.6, lo + 0.13, 0.11, 0.5 * PI, -1.4, 16), curl(m + 0.055, lo + 0.17, 0.06, 0.3 * PI, 1.2, 12), [[m, lo + 0.28], [m + 0.09, lo + 0.4], [m + 0.05, lo + 0.45], [m, lo + 0.41]], ring(m + half * 0.62, lo + 0.36, 0.03, 10)], m), 0.02);
    flat([[[m, lo + 0.45], [m, hi - 0.17]]], 0.02);
  }
  const card = (hex, cx, cy, cw, ch) => h.put('plain', hex, plate(box(cx - cw / 2, cx + cw / 2, cy - ch / 2, cy + ch / 2), z, 0.012));
  const left = x - 0.55,
    right = x + 0.55;
  card(0xf1f1ee, left, 1.72, 0.29, 0.19);
  card(0xece8de, left, 1.55, 0.29, 0.135);
  card(0xc2b562, left, 1.405, 0.29, 0.145);
  card(0xf1f1ee, left, 1.26, 0.29, 0.14);
  card(0xf1f1ee, left, 1.115, 0.29, 0.14);
  card(0xf1f1ee, right, 1.55, 0.36, 0.17);
  card(0xb79a3a, right + 0.01, 1.405, 0.23, 0.11);
  h.put('plain', 0xc8283a, plate(box(left + 0.005, left + 0.03, 1.785, 1.8), z + 0.012, 0.002));
  h.put('plain', 0x3757a6, plate(box(left - 0.022, left + 0.003, 1.768, 1.783), z + 0.012, 0.002));
  h.put('plain', 0x3a5ab0, wire([1.735, 1.705, 1.675].map((v, i) => [[left - [0.11, 0.075, 0.11][i], v], [left + [0.11, 0.075, 0.11][i], v]]), { w: 0.014, d: 0, z: z + 0.014 }));
  h.put('plain', 0x4a4a44, wire([[[left - 0.12, 1.42], [left + 0.12, 1.42]], [[left - 0.07, 1.375], [left + 0.07, 1.375]], [[right - 0.1, 1.53], [right + 0.1, 1.53]], [[right - 0.08, 1.5], [right + 0.08, 1.5]], ring(right, 1.59, 0.03, 12)], { w: 0.012, d: 0, z: z + 0.014 }));
  h.put('metal', 0x9b9a95, stone(x + 0.24, x + 0.36, 1.16, 1.18, z, z + 0.05, { bevel: 0 }), stone(x + 0.225, x + 0.262, 1.07, 1.23, z, z + 0.02, { bevel: 0 }));
}
