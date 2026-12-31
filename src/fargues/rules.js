export const RAILING = 0, HIGH = 1, HEDGE = 2, LOW = 3, GATE = 4, GAP = 5;
export const BACK = .98;
export const away = ([a, b, c, d], x, z) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1e-9))); return Math.hypot(a + dx * t - x, b + dz * t - z); };
/** Must a plant, r metres from its middle to its rim, go from x, z because of this wall [x0, z0, x1, z1, type]? It may not grow through a wall, nor in the way behind a gate. The garden is on the right hand. */
export function ousts(w, x, z, r) {
  if (w[4] < GATE) return away(w, x, z) < (w[4] === HEDGE ? r + .3 : r); const l = Math.hypot(w[2] - w[0], w[3] - w[1]), ux = (w[2] - w[0]) / l, uz = (w[3] - w[1]) / l, t = (x - w[0]) * ux + (z - w[1]) * uz, v = -(x - w[0]) * uz + (z - w[1]) * ux; return t > -r && t < l + r && v > -r && v < 2.2 + r;
}
