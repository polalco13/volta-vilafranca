import { project } from '../city.js';

export const NAME = 'Studio OAK', STREET = 'Passatge d’Iglèsias', PLACE = [41.397928, 2.194881];
const TO_THE_RIGHT = [0.88192, 0.4714], [RX, RZ] = TO_THE_RIGHT, [X, Z] = project(...PLACE), PATIO_MIDDLE = 1.57, STREET_LINE = -1.85;
export const ORIGIN = [X + RX * PATIO_MIDDLE + RZ * STREET_LINE, Z + RZ * PATIO_MIDDLE - RX * STREET_LINE];
export const TURN = Math.atan2(-RZ, RX);
export const RISE = 0.16, PAVED = 0.12;
/** From the plot to the world: u metres to the right along the passage, w metres from the pavement into the plot. */
export const toWorld = (u, w) => [ORIGIN[0] + RX * u + RZ * w, ORIGIN[1] + RZ * u - RX * w];
/** From the world to the plot, as [u, w]. */
export const toPlot = (x, z) => { const a = x - ORIGIN[0], b = z - ORIGIN[1]; return [a * RX + b * RZ, a * RZ - b * RX]; };
export const GATE = { left: -3.95, right: -0.05 };
export const DOOR = { left: -1.68, right: -0.76 };
export const PATIO = 22.2, UPPER = 2.42, ROOMS = [-13.4, 5, 21.9, 39.6];
export const GONE = [57641, 57648, 57649];
