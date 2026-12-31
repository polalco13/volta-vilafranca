// Where one can walk in Casa dels Tarongers and what stands in the way, for src/play/foot.js. The furniture says itself how much room it takes: SOLIDS in ground.js, first.js and porch.js.
import { Floors } from '../transit/floor.js';
import { CEILING, FLOOR, FOOT, HEADBOARD, ORIGIN, PLOT, POOL as P, STEPS as S, TREES, TURN, WELL } from './plan.js';
import { SOLIDS as DOWN } from './ground.js';
import { SOLIDS as UP } from './first.js';
import { SOLIDS as PORCH } from './porch.js';


/** y: how high the terrace lies above the sea. */
export function floorsOf(y) {
  const F = new Floors({ x: ORIGIN[0], z: ORIGIN[1], yaw: -TURN, y }), { half, deep } = PLOT;
  F.outside = true; // the street stays in the picture: src/transit/below.js
  F.rooms = true; // the camera keeps out of the ends of walls: src/play/foot.js
  const flat = (u0, u1, w0, w1, h, o) => F.flat(u0, -w1, u1, -w0, h, o), along = (u0, u1, w, y0, y1) => F.wall([u0, -w], [u1, -w], y0, y1), across = (w0, w1, u, y0, y1) => F.wall([u, -w0], [u, -w1], y0, y1), block = (u0, u1, y0, y1, w0, w1) => F.block(u0, -w1, u1, -w0, y0, y1);
  // the gate and its steps
  flat(-S.half, S.half, -3, 0.05, FOOT); F.stair([0, 0], [0, -S.land], 2 * S.half, FOOT, 0, { steps: 9 });
  for (const s of [-1, 1]) { across(-0.03, S.land - 0.3, s * S.half, FOOT - 1, -0.3); const q = [s * S.half, s * 2.45].sort((a, b) => a - b); block(...q, FOOT - 1, 1.1, -0.03, 0.62); }
  // the terrace, the pool, which one leaves by the steps at its left end or as one came in: over the rim
  const T = { top: 9 }; flat(-half, -S.half, 0, S.land, 0, T); flat(S.half, half, 0, S.land, 0, T); flat(-half, half, S.land, P.front, 0, T); flat(-half, P.left, P.front, P.back, 0, T); flat(P.right, half, P.front, P.back, 0, T); flat(-half, half, P.back, 15.05, 0, T);
  const end = P.left + 3.2, mid = -(P.front + P.back) / 2;
  F.run([P.left, mid], [end, mid], P.back - P.front, -0.2, P.bed, { steps: 6, sound: 'rubber' }); flat(end, P.right, P.front, P.back, P.bed, { sound: 'rubber' });
  for (const w of [P.front, P.back]) along(P.left, P.right, w, P.bed, -0.05); across(P.front, P.back, P.right, P.bed, -0.05);
  for (const s of [-1, 1]) { across(0, deep, s * 14.95, 0, 2.4); block(...[s * 2.4, s * 16.5].sort((a, b) => a - b), 0, 1.16, 0, 1.33); } along(-half, half, 32.2, 0, 2.6);
  for (const [id, , u, w] of TREES) if (id === 'orange_tree') block(u - 0.46, u + 0.46, 0, 1.8, w - 0.46, w + 0.46);
  block(-13.4, -12.8, 0, 1.8, 10.4, 11); for (const u of [-14, -7]) for (const w of [6.6, 11.6]) block(u - 0.12, u + 0.12, 0, 3, w - 0.12, w + 0.12); block(-5.35, -2.9, 0, 0.7, 7.88, 10.32);
  block(-11.8, -9.2, 0, 0.8, 10.3, 11.25); block(-13.05, -12.25, 0, 0.8, 8.45, 9.25); block(-8.75, -7.95, 0, 0.8, 8.45, 9.25); block(-11.1, -9.9, 0, 0.42, 8.7, 9.34); for (const u of [6.25, 8.03, 10.24, 12.02]) block(u - 0.36, u + 0.36, 0, 0.4, 3.35, 5.25); block(8.95, 9.25, 0, 2, 3.63, 3.93);
  // ground floor and porch
  const low = { top: 3.6 }, wood = { top: 3.25, sound: 'rubber' }; flat(-half, half, 15.05, 30.2, 0, low); flat(-half, half, 30.2, deep, 0, T);
  for (const [a, b, h, t, w0, w1] of [...DOWN, ...PORCH]) block(a, b, h, t, w0, w1);
  for (const u of [-5.7, -1.9, 1.9, 5.7]) block(u - 0.25, u + 0.25, 0, 3.9, 14.8, 15.3);
  // the stairs, closed off from below; first floor and balcony
  F.stair([-WELL.u, -28.6], [WELL.u, -28.6], WELL.to - WELL.from, 0, FLOOR, { steps: 24, top: 6 });
  along(-WELL.u, WELL.u, WELL.from + 0.06, 0, FLOOR + 1.04); across(WELL.from, WELL.to, WELL.u, 0, FLOOR - 0.4); across(WELL.from, WELL.to, -WELL.u - 0.03, FLOOR, FLOOR + 1);
  flat(-11.2, 11.2, 18, WELL.from, FLOOR, wood); for (const s of [-1, 1]) { const [a, b] = [s * WELL.u, s * 11.2].sort((p, q) => p - q); flat(a, b, WELL.from, 30, FLOOR, wood); flat(...[s * 5.7, s * 11.2].sort((p, q) => p - q), 15.05, 18, FLOOR, wood); }
  flat(-5.7, 5.7, 14.7, 18, FLOOR, { top: 9 }); along(-5.7, 5.7, 14.9, FLOOR, FLOOR + 1.1);
  for (const [a, b, h, t, w0, w1] of UP) block(a, b, FLOOR + h, FLOOR + t, w0, w1);
  // walls: both floors alike but for the front. The panes stop her as well.
  for (const [y0, y1, gap] of [[0, 3.9, 1.26], [FLOOR, CEILING, 0.8]]) {
    for (const s of [-1, 1]) {
      const span = (a, b) => [s * a, s * b].sort((p, q) => p - q);
      block(...span(gap, 5.86), y0, y1, 17.82, 18.2); block(...span(5.54, 5.88), y0, y1, 15.05, 18.2); block(...span(5.7, 11.4), y0, y1, 14.87, 15.25);
      block(...span(11.04, 11.4), y0, y1, 14.87, 30.2);
    }
    block(-11.4, 11.4, y0, y1, 29.85, 30.2);
  }
  for (const s of [-1, 1]) {
    const span = (a, b) => [s * a, s * b].sort((p, q) => p - q); block(...span(1.185, 1.295), 0, 2.39, 18, 19.32); // leaves of the front door
    block(...span(4.5, 4.7), FLOOR, CEILING, 18, 22.6); block(...span(4.5, 4.7), FLOOR, CEILING, 24.35, HEADBOARD); block(...span(4.5, 11.06), FLOOR, CEILING, HEADBOARD, HEADBOARD + 0.2);
  }
  block(-11.06, -7.14, FLOOR, CEILING, 19.19, 19.37);
  return F;
}

/** Where one can sit: u, w, which way one looks in quarter turns from the house towards the right, height of the seat, name, and whether it is upstairs. */
export const SEATS = [
  ...[21.25, 22.1, 22.95].map(w => [-9.05, w, 1, 0.47, 'on the sofa']), [-4.35, 21.2, 3, 0.43, 'in the armchair'], [-4.35, 23.05, 3, 0.43, 'in the armchair'], [-9.55, 16.65, 1, 0.43, 'in the armchair'], [-9.75, 27.4, 3, 0.48, 'at the desk'],
  ...[-1.2, -0.4, 0.4, 1.2].flatMap(d => [[6.87 + d, 19.98, 0, 0.48, 'at the table'], [6.87 + d, 21.58, 2, 0.48, 'at the table']]), ...[-1.57, -0.52, 0.52, 1.57].map(d => [8.02 + d, 24.74, 0, 0.7, 'at the island']),
  [9.85, 17.15, 3, 0.43, 'at the chess board'], [7.75, 16.65, 1, 0.43, 'at the chess board'], [3.3, 17.3, 2, 0.45, 'on the bench'], [4.2, 17.3, 2, 0.45, 'on the bench'],
  ...[6.25, 8.03, 10.24, 12.02].map(u => [u, 4.5, 0, 0.36, 'in the sun']), [-11, 10.6, 2, 0.43, 'under the pergola'], [-10, 10.6, 2, 0.43, 'under the pergola'], [-12.55, 8.86, 1, 0.43, 'under the pergola'], [-8.45, 8.86, 3, 0.43, 'under the pergola'],
  ...[20.2, 21.4].flatMap(w => [[-2.3, w, 1, 0.47, 'on the sofa', true], [2.3, w, 3, 0.47, 'on the sofa', true]]), ...[-7.87, 7.87].map(u => [u, 22.82, 2, 0.48, 'on the bench', true]), [-10.1, 21.2, 1, 0.43, 'in the armchair', true], [7.05, 16.55, 1, 0.43, 'in the armchair', true], [9.3, 16.6, 3, 0.43, 'in the armchair', true], [9.9, 17.65, 1, 0.48, 'at the desk', true],
  ...[-10.6, 10.6].flatMap(u => [26.95, 27.85].map(w => [u, w, u < 0 ? 1 : 3, 0.5, 'by the window', true])), [-3.01, 16.3, 2, 0.43, 'on the balcony', true], [3.01, 16.3, 2, 0.43, 'on the balcony', true],
];
export const PIANO = { u: -7.05, w: 16.6, look: 1, high: 0.5 };
