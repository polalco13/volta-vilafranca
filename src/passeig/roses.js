import * as M from '../monument.js';

/** An open rose of radius r lying on z = 0: a ring of five round petals, a second one turned between them, and a bud. n: steps for each petal. */
export function bloom(r, { n = 3 } = {}) {
  const petals = 5,
    steps = petals * n,
    ring = (q, z, notch, turn) =>
      Array.from({ length: steps }, (_, i) => {
        const a = (i / steps) * M.TAU,
          lobe = Math.abs(Math.cos(((a + turn) * petals) / 2)) ** 0.6,
          k = 1 - notch * (1 - lobe);
        return [Math.cos(a) * r * q * k, Math.sin(a) * r * q * k, r * (z + 0.12 * lobe * (notch > 0 ? 1 : 0))];
      });
  return M.surface([ring(1, 0, 0.36, 0), ring(0.97, 0.26, 0.36, 0), ring(0.56, 0.14, 0, 0), ring(0.64, 0.48, 0.3, M.PI / 5), ring(0.34, 0.3, 0, 0), ring(0.3, 0.58, 0.15, 0), ring(0.02, 0.5, 0, 0)], { closeU: true, crease: 30, blocks: 0 });
}

/** One finger of a carved leaf along a bent line from p over q to e, w wide, with a groove down its middle and notches in its edges. deep: how far it stands out, curl: how far its tip comes forward. */
function finger(p, q, e, w, { deep, curl, z = 0 }) {
  const near = M.near(),
    R = near ? 7 : 2,
    rows = [];
  for (let i = 0; i <= R; i++) {
    const t = i / R,
      at = k => (1 - t) ** 2 * p[k] + 2 * t * (1 - t) * q[k] + t * t * e[k],
      dx = (1 - t) * (q[0] - p[0]) + t * (e[0] - q[0]),
      dy = (1 - t) * (q[1] - p[1]) + t * (e[1] - q[1]),
      l = Math.hypot(dx, dy) || 1,
      half = (w / 2) * (0.5 + 0.5 * Math.sin(M.PI * Math.min(0.86, 0.12 + t * 0.74))) * (i === R ? 0.5 : near && i > 1 && i % 2 ? 0.74 : 1),
      out = z + curl * t ** 2.5,
      body = deep * (1 - 0.45 * t);
    rows.push([[-1, 0.05], [-0.5, 1], [0, 0.45], [0.5, 1], [1, 0.05]].map(([c, k]) => [at(0) + (c * half * dy) / l, at(1) - (c * half * dx) / l, out + body * k]));
  }
  return M.surface(rows, { crease: 48, blocks: 0 });
}

/**
 * A broad carved leaf that opens from a narrow foot at 0, 0 into bent fingers which overlap, its back on z = 0.
 * foot, top: its widths below and above, h: its height, lobes: number of fingers, deep: how far they stand out, curl: how far their tips come forward, droop: how much lower the outer ones end.
 */
export function palmette({ foot, top, h, lobes = 5, deep = top * 0.09, curl = top * 0.18, droop = 0.35 }) {
  const w = (top / lobes) * 2.3;
  return M.join(
    Array.from({ length: lobes }, (_, i) => {
      const c = lobes > 1 ? (i / (lobes - 1)) * 2 - 1 : 0,
        high = h * (1 - droop * c * c),
        end = top / 2 - w * 0.2;
      return finger([(c * foot) / 2, 0], [c * (foot * 0.5 + end * 0.12), high * 0.72], [c * end, high], w, { deep, curl: curl * (0.7 + 0.3 * Math.abs(c)), z: i % 2 ? 0 : deep * 0.45 });
    }),
  );
}
