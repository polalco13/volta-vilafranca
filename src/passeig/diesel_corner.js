import { front } from './frame.js';
import { way } from './parts.js';

/** Passeig de Gràcia 19 bis on the corner of Carrer de la Diputació. x counts from the middle of its front on the Passeig, 3.845 m from either end. */
export const SITE = front('odd', 129.24, 136.93);
export const HALF = 3.845;

/** Foot of the black marble wall seen from above: the front on the Passeig, the round corner and the side on Carrer de la Diputació. */
export const PATH = [
  [0, -0.25], [1, -0.27], [2, -0.4], [3, -0.85], [4, -1.5], [4.8, -2.25], [5.42, -3.1], [6.1, -4.05], [6.6, -4.9], [7, -5.9], [7.35, -7.2], [7.55, -8.6], [7.65, -10], [7.69, -12.4], [6.9, -30.4], [5.35, -65.2],
].map(([v, z]) => [v - HALF, z]);

/** Openings of the Diesel shop, in metres along that wall from its left end: five windows of the round corner, the door after the third. */
export const WINDOWS = [[2.02, 5.44], [6.48, 8.55], [8.85, 9.46], [11.12, 12.67], [12.8, 15.26]];
export const DOOR = [9.6, 10.98];
/** Light boxes and the blind panel with the name on the side street. */
export const BOXES = { red: [17.15, 18.15], posters: [[20.15, 22.65], [29.85, 32.15]], panel: [24.75, 27.75] };
/** Openings of the other premises on the side street. */
export const OTHERS = { corner: [34.4, 41.8], second: [42.3, 47.1], cream: [47.6, 52.7], fourth: [53.2, 57.8], dhl: [59, 63.4] };
export const SILL = 0.36,
  HEAD = 3.86,
  /** The long window of the upper floor of the shop: its height on the corner and on the side street. */
  STRIP = { corner: [0.98, 16.3, 5.98, 6.54], side: [16.9, 32.6, 6.14, 7.79] };

const line = way(PATH);
export const LENGTH = line.total;
/** Where the round corner ends and where the side street's wall bends once more. */
export const BENDS = [way(PATH.slice(0, 14)).total, way(PATH.slice(0, 15)).total];

/** Place and turn of a spot s metres along the wall and `out` metres before it. */
export function spot(s, out = 0) {
  const { x, z, u, v } = line.at(s);
  return { at: [x - v * out, 0, z + u * out], turn: Math.atan2(-v, u) };
}

/** Cuts a stretch of the wall into straight pieces no longer than `step`: [middle, length]. */
export function pieces([a, b], step = 0.55) {
  const n = Math.ceil((b - a) / step);
  return Array.from({ length: n }, (_, i) => [a + ((b - a) * (i + 0.5)) / n, (b - a) / n]);
}
