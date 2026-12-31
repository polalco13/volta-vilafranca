import * as M from '../monument.js';
import { ring, way, wire } from './parts.js';

const IRON = 0x3a3431,
  { PI } = M;

/** Outlines of the turned and beaten bars, [radius, part of the height]. */
const BARS = {
  spade: [[0.012, 0.03], [0.012, 0.44], [0.026, 0.49], [0.012, 0.55], [0.012, 0.74], [0.04, 0.785], [0.046, 0.835], [0.032, 0.885], [0.006, 0.93]],
  tulip: [[0.032, 0.05], [0.011, 0.12], [0.011, 0.36], [0.027, 0.42], [0.011, 0.47], [0.011, 0.56], [0.028, 0.64], [0.01, 0.67], [0.01, 0.97]],
  plain: [[0.012, 0.03], [0.012, 0.2], [0.022, 0.25], [0.012, 0.3], [0.012, 0.68], [0.027, 0.78], [0.011, 0.86], [0.011, 0.97]],
  post: [[0.02, 0], [0.02, 0.16], [0.034, 0.2], [0.018, 0.24], [0.018, 0.5], [0.032, 0.54], [0.018, 0.58], [0.018, 0.82], [0.032, 0.87], [0.018, 0.92], [0.018, 1.02], [0.036, 1.07], [0.02, 1.11], [0.003, 1.17]],
};

/** The cast flower between two posts of the first floor, standing in the plane z = 0: a ring with a lily above and below and a bud on either side. */
function flower(tall) {
  const m = tall * 0.5,
    lines = [ring(0, m, 0.085, 12), ring(0, m, 0.035, 8)],
    lily = (up, k) => [
      [[0, 0.085], [-0.035 * k, 0.2], [0, 0.4 * k], [0.035 * k, 0.2], [0, 0.085]],
      ...[-1, 1].map(s => [[s * 0.01, 0.13], [s * 0.04, 0.2], [s * 0.085, 0.24], [s * 0.115, 0.215], [s * 0.1, 0.18]]),
      [[-0.05, 0.14], [0.05, 0.14]],
    ].map(l => l.map(([x, y]) => [x, m + up * y]));
  lines.push(...lily(1, 1), ...lily(-1, 1));
  for (const s of [-1, 1]) lines.push([[s * 0.085, m], [s * 0.11, m + 0.035], [s * 0.15, m], [s * 0.11, m - 0.035], [s * 0.085, m]]);
  return wire(lines, { w: 0.017, d: 0.014 });
}

/**
 * A railing along a line [[x, z], ...] in plan, its foot at y. kind: 'spade' (first to fourth floor) or 'plain' (fifth floor).
 * posts: distances along the line of the stout posts, besides those at its corners. flowers: distances of the cast flowers.
 */
export function railing(h, path, y, { tall = 0.98, kind = 'spade', posts = [], flowers = [], step = 0.145 } = {}) {
  const line = way(path),
    hex = IRON,
    corners = [];
  let run = 0;
  path.forEach((p, i) => {
    if (i) run += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]);
    corners.push(run);
  });
  const rail = (v, w, d) => M.rod(path.map(([x, z]) => [x, y + v, z]), 1, { flat: [w, d] });
  if (h.far) {
    h.put('matte', hex, rail(tall, 0.05, 0.05), rail(tall * 0.12, 0.03, 0.03));
    const n = Math.max(2, Math.round(line.total / 0.42));
    for (let i = 0; i <= n; i++) {
      const { x, z, u, v } = line.at((line.total * i) / n);
      h.put('matte', hex, M.put(M.face([[-0.03, 0], [0.03, 0], [0.03, tall], [-0.03, tall]], { blocks: 0 }), { at: [x, y, z], rot: [0, Math.atan2(-v, u), 0] }));
    }
    return;
  }
  h.put('matte', hex, rail(tall, 0.042, 0.016), rail(tall * 0.78, 0.022, 0.012), rail(tall * 0.13, 0.022, 0.012));
  const stand = (s, name, n = 5) => {
    const { x, z, u, v } = line.at(s);
    h.put('matte', hex, M.put(M.turned(BARS[name].map(([r, q]) => [r, q * tall]), { n }), { at: [x, y, z], rot: [0, Math.atan2(-v, u), 0], scale: [1, 1, name === 'post' ? 1 : 0.7] }));
  };
  const stout = [...corners.filter((_, i) => kind === 'spade' && i > 0 && i < path.length - 1), ...posts];
  for (const s of stout) stand(s, 'post', 6);
  for (const s of flowers) {
    const { x, z, u, v } = line.at(s);
    h.put('matte', hex, M.put(flower(tall), { at: [x, y, z], rot: [0, Math.atan2(-v, u), 0] }));
  }
  for (let i = 1; i < corners.length; i++) {
    const long = corners[i] - corners[i - 1],
      n = Math.max(1, Math.round(long / step));
    for (let j = i > 1 ? 0 : 1; j < n; j++) {
      const s = corners[i - 1] + (long * j) / n;
      if (stout.some(p => Math.abs(p - s) < 0.07) || flowers.some(p => Math.abs(p - s) < 0.17)) continue;
      stand(s, kind === 'spade' ? (j % 2 ? 'spade' : 'tulip') : 'plain', 4);
    }
  }
}

/** The low window guard of the fifth floor and the attic: a row of rings between two rails, from x0 to x1 on y. */
export function guard(s, x0, x1, y, tall, z) {
  if (s.far) return;
  const n = Math.round((x1 - x0) / 0.15),
    p = (x1 - x0) / n,
    lines = [
      [[x0, y + 0.02], [x1, y + 0.02]],
      [[x0, y + tall], [x1, y + tall]],
      [[x0, y + tall * 0.82], [x1, y + tall * 0.82]],
    ];
  for (let i = 0; i < n; i++) lines.push(ring(x0 + (i + 0.5) * p, y + tall * 0.42, p * 0.52, 10), [[x0 + i * p, y], [x0 + i * p, y + tall]]);
  s.put('matte', IRON, M.put(wire(lines, { w: 0.016, d: 0.012 }), { at: [0, 0, z] }));
}

/** The railing of the roof terrace along a line in plan: panels of rings between double posts. */
export function terrace(h, path, y, tall = 0.46) {
  const line = way(path),
    rail = (v, w) => M.rod(path.map(([x, z]) => [x, y + v, z]), 1, { flat: [w, 0.02] });
  h.put('paint', 0x5d6470, rail(tall, 0.035), rail(0.04, 0.025));
  if (h.far) return;
  h.put('paint', 0x5d6470, rail(tall * 0.86, 0.02));
  const n = Math.round(line.total / 1.45),
    p = line.total / n;
  for (let i = 0; i < n; i++) {
    const { x, z, u, v } = line.at((i + 0.5) * p),
      half = p / 2,
      m = 6,
      r = (p - 0.16) / m,
      lines = [-half + 0.02, -half + 0.13].map(a => [[a, 0], [a, tall]]);
    for (let j = 0; j < m; j++) lines.push(ring(-half + 0.15 + (j + 0.5) * r, tall * 0.46, r * 0.48, 10));
    h.put('paint', 0x5d6470, M.put(wire(lines, { w: 0.016, d: 0.012 }), { at: [x, y, z], rot: [0, Math.atan2(-v, u), 0] }));
  }
}
