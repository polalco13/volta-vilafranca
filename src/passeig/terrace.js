import * as M from '../monument.js';

/** A straight piece from corner to corner. */
export const bar = (x0, x1, y0, y1, z0, z1) => M.put(M.block(x1 - x0, y1 - y0, z1 - z0, {}), { at: [(x0 + x1) / 2, y0, (z0 + z1) / 2] });

/** The corners of a w by d footprint round a place, for `solid`. */
export const footprint = (x, z, w, d) => [
  [x - w / 2, z - d / 2],
  [x + w / 2, z - d / 2],
  [x + w / 2, z + d / 2],
  [x - w / 2, z + d / 2],
];

/** A slatted wooden chair that looks towards +z, its seat over 0, 0. arms: with arm rests. */
export function slatted({ arms = true } = {}) {
  const g = [];
  for (const s of [-1, 1]) {
    g.push(bar(s * 0.27 - 0.02, s * 0.27 + 0.02, 0, arms ? 0.64 : 0.43, 0.2, 0.245), bar(s * 0.27 - 0.02, s * 0.27 + 0.02, 0, 0.8, -0.27, -0.225), bar(s * 0.27 - 0.015, s * 0.27 + 0.015, 0.38, 0.43, -0.25, 0.22));
    if (arms) g.push(bar(s * 0.27 - 0.03, s * 0.27 + 0.03, 0.62, 0.65, -0.27, 0.27));
  }
  for (let i = 0; i < 6; i++) g.push(bar(-0.255, 0.255, 0.425, 0.443, -0.24 + i * 0.08, -0.175 + i * 0.08));
  for (let i = 0; i < 4; i++) g.push(bar(-0.255, 0.255, 0.52 + i * 0.075, 0.58 + i * 0.075, -0.265 - i * 0.006, -0.245 - i * 0.006));
  return g;
}

/** A table of 0.7 by 0.7 m at x, z with two chairs that face each other across it. i: any number, turns the chairs a little. */
export function setting(h, x, z, i, { top, legs, wood, arms }) {
  h.put(top.slot, top.hex, bar(x - 0.35, x + 0.35, 0.72, 0.745, z - 0.35, z + 0.35));
  if (h.far) {
    h.put('timber', wood, bar(x - 0.35, x + 0.35, 0.4, 0.46, z - 0.85, z + 0.85));
    return;
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) h.put('paint', legs, bar(x + a * 0.31 - 0.025, x + a * 0.31 + 0.025, 0, 0.72, z + b * 0.31 - 0.025, z + b * 0.31 + 0.025));
  for (const s of [-1, 1]) h.put('timber', wood, M.put(slatted({ arms }), { rot: [0, (s > 0 ? M.PI : 0) + 0.12 * Math.sin(i * 1.9 + s * 2), 0], at: [x + 0.04 * Math.sin(i * 3.1 + s), 0, z + s * (0.62 + 0.09 * Math.sin(i * 2.7 + s))] }));
}
