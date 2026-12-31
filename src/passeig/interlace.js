import * as M from '../monument.js';

/** One tile of the esgrafiat of Casa Pere Llibre in parts of its width and height: a cross of two bands in the middle, a square round each corner, and bands that cross half-way between the corners. */
const A = 0.104,
  B = 0.25,
  C = 0.11,
  D = 0.245,
  loop = (a, b, x = 0, y = 0) => [
    [[x - a, y - b], [x + a, y - b]],
    [[x + a, y - b], [x + a, y + b]],
    [[x + a, y + b], [x - a, y + b]],
    [[x - a, y + b], [x - a, y - b]],
  ],
  turn = [
    [0.5, 0],
    [0.43, C],
    [A, C],
    [A, 0.39],
    [0, 0.5],
  ],
  TILE = [
    ...loop(B, C),
    ...loop(A, D),
    ...loop(B, D, 0.5, 0.5),
    ...[-1, 1].flatMap(p => [-1, 1].flatMap(q => turn.slice(1).map((e, i) => [turn[i], e].map(([x, y]) => [0.5 + p * x, 0.5 + q * y])))),
  ];

/** The part of a line from p to q that lies in a rectangle, or null. */
function clipped([p, q], x0, x1, y0, y1) {
  let a = 0,
    b = 1;
  const dx = q[0] - p[0],
    dy = q[1] - p[1];
  for (const [d, low, high] of [
    [dx, x0 - p[0], x1 - p[0]],
    [dy, y0 - p[1], y1 - p[1]],
  ]) {
    if (Math.abs(d) < 1e-9) {
      if (low > 0 || high < 0) return null;
      continue;
    }
    a = Math.max(a, Math.min(low / d, high / d));
    b = Math.min(b, Math.max(low / d, high / d));
  }
  return b - a > 1e-3 ? [a, b].map(t => [p[0] + dx * t, p[1] + dy * t]) : null;
}

/**
 * The raised bands of that pattern over a field from x0 to x1 and y0 to y1, a cross in its middle axis. z: the ground, d: how far the bands stand out, w: their width, u, v: size of a tile.
 * low: only the flanks seen from straight below are drawn. Those that look up are always left out.
 */
export function interlace(x0, x1, y0, y1, { z, d, w = 0.024, u = 0.34, v = 0.27, low = false }) {
  const g = new M.Mesh({ blocks: 0 }),
    mid = (x0 + x1) / 2,
    half = Math.ceil((x1 - x0) / 2 / u) + 1,
    rows = Math.ceil((y1 - y0) / v) + 1,
    r = w / 2,
    top = z + d;
  for (let i = -half; i <= half; i++)
    for (let j = -1; j <= rows; j++)
      for (const line of TILE) {
        const [p, q] = line.map(([a, b]) => [mid + (i + a) * u, y0 + (j + b) * v]),
          l = Math.hypot(q[0] - p[0], q[1] - p[1]),
          e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
          more = Math.abs(e[0] * e[1]) > 1e-6 ? 0 : r,
          part = clipped(
            [
              [p[0] - e[0] * more, p[1] - e[1] * more],
              [q[0] + e[0] * more, q[1] + e[1] * more],
            ],
            x0 + r,
            x1 - r,
            y0 + r,
            y1 - r,
          );
        if (!part) continue;
        const [a, b] = part,
          n = [-e[1] * r, e[0] * r],
          at = (s, k, h) => [s[0] + k * n[0], s[1] + k * n[1], h];
        g.quad(at(a, -1, top), at(b, -1, top), at(b, 1, top), at(a, 1, top));
        const most = r * (low ? -0.5 : 0.5);
        if (n[1] < most) g.quad(at(a, 1, top), at(b, 1, top), at(b, 1, z), at(a, 1, z));
        if (-n[1] < most) g.quad(at(b, -1, top), at(a, -1, top), at(a, -1, z), at(b, -1, z));
      }
  return g.done();
}
