// Where one can walk at Àngels & Vilars and what stands in the way, for src/play/foot.js. No three.js here.
import { Floors } from '../transit/floor.js';
import { ORIGIN, PLINTH, RISE, ROOM, SOLIDS, STEPS, TURN } from './site.js';

/** y: how high the floor lies above the sea. */
export function floorsOf(y) {
  const F = new Floors({ x: ORIGIN[0], z: ORIGIN[1], yaw: -TURN, y }), { half: S, deep } = STEPS, { half: P, front } = PLINTH, { half: R, front: G, back: B } = ROOM;
  F.outside = true; // the street stays in the picture: src/transit/below.js
  F.rooms = true; // the camera keeps out of the ends of walls: src/play/foot.js
  const flat = (u0, u1, w0, w1, h, o) => F.flat(u0, -w1, u1, -w0, h, o), along = (u0, u1, w, y0, y1) => F.wall([u0, -w], [u1, -w], y0, y1), across = (w0, w1, u, y0, y1) => F.wall([u, -w0], [u, -w1], y0, y1), sorted = (a, b) => a < b ? [a, b] : [b, a];
  // the pavement, the steps, and the terrace on both sides of them, which one leaves only by the steps
  flat(-S, S, -3, 0.05, -RISE); F.stair([0, 0], [0, -deep], 2 * S, -RISE, 0, { steps: STEPS.n }); flat(-S, S, deep, G, 0);
  for (const s of [-1, 1]) { const [a, b] = sorted(s * S, s * P); flat(a, b, front, G, 0); along(a, b, front, -1, 0.9); across(front, G, s * P, -1, 0.9); across(-0.03, front, s * S, -1, 0.5); across(front, 1.35, s * S, -1, 0.5); }
  // the room: glass in front with the open door in its middle, walls on the other sides
  flat(-R, R, G, B, 0, { top: 3.8 });
  for (const s of [-1, 1]) { F.block(...(([a, b]) => [a, -G - 0.12, b, -G])(sorted(s * 1.37, s * P)), 0, 4); across(G, B, s * R, 0, 4); } along(-R, R, B, 0, 4);
  for (const [u0, u1, high, w0, w1] of SOLIDS) F.block(u0, -w1, u1, -w0, 0, high);
  return F;
}
