import { Floors } from '../transit/floor.js';
import { GATE, ORIGIN, PATIO, PAVED, RISE, TURN, UPPER as UP } from './site.js';

const around = (x, z, r, top) => [x - r, x + r, z - r, z + r, top];
const PATIO_THINGS = {
  pottingBench: [-3.03, -1.38, -8, -7.34, 1.1], reedScreen: [-3.62, -3.52, -1.72, -0.14, 1.5], table: [-2.68, -1.32, -4.2, -3.4, 0.76],
  chairRight: [-2.4, -1.6, -3.3, -2.6, 0.9], chairLeft: [-2.4, -1.6, -4.95, -4.3, 0.9], chairFront: [-3.35, -2.6, -4.2, -3.4, 0.9], chairBack: [-1.4, -0.65, -4.2, -3.45, 0.9],
  yucca: around(-0.9, -7.18, 0.3, 1.6), palm: around(-4.4, -6.85, 0.25, 1.6), citrus: around(-3.35, -1.65, 0.2, 1.6), citrusByScreen: around(-4.3, -1.1, 0.27, 1.6), birdOfParadise: around(-3.15, -6.9, 0.36, 1.6), fern: around(-0.8, -6.1, 0.2, 1.6),
};
const HALL_THINGS = {
  armchair: [0.55, 1.6, -2.6, -1.52, 0.95], armchairByDoor: [1.25, 2.4, -4.45, -3.3, 0.95], console: [0.79, 2.11, -0.7, 0.6, 1.8], column: [0.44, 0.7, -0.76, -0.5, 2.1], plant: [0.75, 1.25, -6.85, -6.35, 1.6], plantByConsole: [2.6, 3, -0.8, -0.4, 1.5],
  table: [3.85, 4.75, -5.5, -3.7, 0.72], benchFront: [3.42, 3.72, -5.5, -3.7, 0.45], benchBack: [4.88, 5.18, -5.5, -3.7, 0.45],
  island: [5.94, 9.04, -2.85, -1.75, 0.91], stool: [6.24, 6.54, -3.22, -2.92, 0.66], secondStool: [7.01, 7.31, -3.22, -2.92, 0.66], sinkRun: [5.1, 11.95, -0.72, 0.5, 1.2],
  scaffold: [4.75, 6.05, -10.17, -7.63, 5.4], whiteboard: [5.7, 7.2, -8.15, -7.85, 1.8], shelves: [11.2, 11.75, -12.9, -6.3, 1.25], surfboard: [10.9, 11.5, -12.5, -11.7, 3.2], curtain: [0, 0.2, -11, -7.2, 4.5],
  workbench: [1.85, 4.35, -10.9, -10.06, 0.9], secondWorkbench: [6.2, 9.5, -16, -15.2, 0.9],
};
const UPPER_THINGS = {
  cupboards: [11.2, 16.05, -6.07, -5.62, 0.86], roundTable: [10.45, 11.45, -4.15, -3.15, 0.75], chair: [10.15, 10.5, -3.68, -3.32, 0.86], secondChair: [11.22, 11.58, -4.36, -4, 0.86], sofa: [13.14, 16.06, -5.05, -4.1, 0.95], chaise: [15.09, 15.95, -4.1, -3.29, 0.5], coffeeTable: [13.98, 14.73, -3.55, -3.05, 0.44],
  printer: [11.83, 12.78, -3.17, -2.52, 1.3], trays: [12.78, 13.26, -4.1, -3.96, 0.5], television: [14.72, 16.17, -2.49, -2.11, 1.2], bookshelves: [11.4, 14, -0.4, 0, 1.8], desk: [11.88, 13.73, -1.65, -0.85, 0.98], powerAndNetwork: [11.55, 12.5, -0.85, -0.36, 0.3], underLowRoof: [16.2, 17, -6, -2, 2],
};
const SHEDS = [
  { x: [1.72, 4.47], z: [-10.95, -8.18], doorway: [3.12, 4.02], doorEnd: [3.62, -7.4] },
  { x: [6.05, 9.65], z: [-16, -13.63], doorway: [7.92, 9], doorEnd: [8.43, -12.85] },
];

/**
 * Where one can walk in the studio and what stands in the way, for src/play/foot.js.
 * Rows are [x0, x1, z0, z1, top] in the numbers of the model: x into the plot from the front of the hall, z to the right.
 * @param {number} y height of the floor above the sea
 */
export function floorsOf(y) {
  const F = new Floors({ x: ORIGIN[0], z: ORIGIN[1], yaw: -TURN, y }); F.outside = F.rooms = true;
  const at = (x, z) => [z + 4, -x - PATIO], flat = (x0, x1, z0, z1, h, o) => F.flat(z0 + 4, -x1 - PATIO, z1 + 4, -x0 - PATIO, h, o), line = (xa, za, xb, zb, h, t) => F.wall(at(xa, za), at(xb, zb), h, t), block = (x0, x1, z0, z1, h, t) => F.block(z0 + 4, -x1 - PATIO, z1 + 4, -x0 - PATIO, h, t);
  F.flat(GATE.left, -0.05, GATE.right, 3, PAVED - RISE); F.flat(-3.96, -PATIO, 3.98, 0, 0, { top: 9 });
  for (const u of [GATE.left, GATE.right]) F.wall([u, 0.12], [u, -0.3], -1, 2.6);
  block(-22.2, -21.85, -4.05, 0, 0, 2.6); line(-22.2, 0, -0.3, 0, 0, 3); line(-22.2, -8, -0.3, -8, 0, 3); for (const [x0, x1, z0, z1, t] of Object.values(PATIO_THINGS)) block(x0, x1, z0, z1, 0, t);
  const high = { top: 4.4 }, low = { top: 2.15 }; flat(-0.3, 9.95, -11, 0.7, 0, high); flat(5, 11.75, -17, -6.05, 0, high); flat(9.95, 17, -6.05, 0.5, 0, low);
  block(-0.3, 0, -11.2, -5.68, 0, 4.7); block(-0.3, 0, -4.76, 0.7, 0, 4.7); line(0, -5.68, 0.93, -5.68, 0, 2.2);
  line(0, 0.55, 5.1, 0.3, 0, 4.7); line(0, -10.95, 5, -10.95, 0, 4.7); line(5, -10.95, 5, -17, 0, 4.7); line(5, -17, 11.75, -17, 0, 4.7); line(11.75, -17, 11.75, -6, 0, 4.7);
  for (const [x0, x1, z0, z1, t] of Object.values(HALL_THINGS)) block(x0, x1, z0, z1, 0, t);
  for (const { x: [x0, x1], z: [z0, z1], doorway: [a, b], doorEnd } of SHEDS) { flat(x0, x1, z0, z1, 0.24, { top: 2.2, sound: 'rubber' }); for (const x of [x0, x1]) line(x, z0, x, z1, 0, 2.6); line(x0, z0, x1, z0, 0, 2.6); line(x0, z1, a, z1, 0, 2.6); line(b, z1, x1, z1, 0, 2.6); line(a, z1, ...doorEnd, 0, 2.6); }
  block(9.89, 10.01, -3.85, -1.45, 0, 2.2); block(9.89, 10.01, -6.05, -4.95, 0, 2.2); line(9.89, -6.02, 17, -6.02, 0, 2.2); line(17, -6, 17, -2, 0, 2.2); line(17, -1.95, 15.45, -1.95, 0, 2.2); line(15.4, -2, 15.4, 0, 0, 2.2); line(15.4, 0, 11.7, 0, 0, 2.2); block(11.95, 12.05, -2, -1.7, 0, 2.2); block(11.95, 12.05, -0.8, 0, 0, 2.2);
  F.stair(at(10.64, -9.05), at(10.64, -6.02), 0.94, 0, UP, { steps: 13, sound: 'rubber', top: 2.4 }); for (const x of [10.14, 11.14]) line(x, -8.85, x, -6, 0, UP + 1);
  const soft = { top: 1.7, sound: 'rubber' }; flat(9.92, 17, -6.04, -2, UP, soft); flat(9.92, 15.4, -2.02, 0, UP, soft); flat(11.1, 14.5, -2.47, -0.13, UP + 0.18, soft);
  line(9.95, -6, 9.95, 0, UP, 5); line(9.9, -6.02, 10.02, -6.02, UP, 5); line(10.92, -6.02, 17, -6.02, UP, 5); line(17, -6, 17, -2, UP, 5); line(17, -1.98, 15.4, -1.98, UP, 5); line(15.4, -2, 15.4, 0, UP, 5); line(9.95, -0.02, 15.4, -0.02, UP, 5);
  for (const [x0, x1, z0, z1, t] of Object.values(UPPER_THINGS)) block(x0, x1, z0, z1, UP, UP + t);
  return F;
}

export const SEATS = [
  ...[-5.1, -4.6, -4.1].flatMap(z => [[3.57, z, 0, 0.45, 'at the table'], [5.03, z, 2, 0.45, 'at the table']]), [6.39, -3.07, 1, 0.66, 'at the island'], [7.16, -3.07, 1, 0.66, 'at the island'],
  [1.06, -1.95, 1.2, 0.46, 'in the armchair'], [1.9, -3.8, 0.46, 0.46, 'in the armchair'],
  [-2.01, -2.95, 3, 0.43, 'on the patio'], [-1.98, -4.62, 1, 0.43, 'on the patio'], [-3, -3.78, 0, 0.43, 'on the patio'], [-1, -3.81, 2, 0.43, 'on the patio'],
  [13.8, -4.4, 1, 0.5, 'on the sofa', true], [14.6, -4.4, 1, 0.5, 'on the sofa', true], [12.8, -1.95, 1, 0.52, 'at the desk', true],
].map(([x, z, look, high, name, up]) => [z + 4, x + PATIO, look, high, name, up]);
