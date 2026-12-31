// Where Àngels & Vilars stands: an invented estate agency on a real, empty plot of Avinguda de Pedralbes. docs/AGENCY.md
// Everything is counted in the frame of the office: u metres along the avenue, w metres from the pavement into the plot, heights above the floor. No three.js here.
import { project } from '../city.js';

const YAW = Math.atan2(0.717, -0.697), R = [Math.cos(YAW), -Math.sin(YAW)];
/** The edge of the pavement, in the middle of the steps. */
export const PLACE = { name: 'Àngels & Vilars', street: 'Avinguda de Pedralbes', lat: 41.3915752, lon: 2.116826 };
export const ORIGIN = project(PLACE.lat, PLACE.lon);
/** The turn of the frame as three.js counts it; Floors counts the other way round. */
export const TURN = YAW;
/** The floor lies five steps above the pavement, which lies this much above the land. */
export const PAVED = 0.12, RISE = 0.72;

export const toWorld = (u, w) => [ORIGIN[0] + R[0] * u + R[1] * w, ORIGIN[1] + R[1] * u - R[0] * w];
export const toOffice = (x, z) => {
  const a = x - ORIGIN[0], b = z - ORIGIN[1];
  return [a * R[0] + b * R[1], a * R[1] - b * R[0]];
};

/** Half the width and the depth of the plinth, half the width of the steps, half the width of the room and where it begins and ends. */
export const PLINTH = { half: 9.05, front: 0.45, back: 15 };
export const STEPS = { half: 2.56, deep: 2.5, n: 5 };
export const ROOM = { half: 8.4, front: 2.94, back: 14.38, low: 3.86, high: 4.2 };
/** The plot, for the trees that would grow through the roof. */
export const inPlot = (x, z) => { const [u, w] = toOffice(x, z); return Math.abs(u) < 11 && w > -0.4 && w < 17; };

/** Where Mercè stands, behind the counter and facing the door. */
export const AGENT = { u: -0.45, w: 12.15 };
/** The table with the three houses: middle, half its width and depth, height. */
export const TABLE = { u: 5.2, w: 8.6, hu: 1.5, hw: 0.95, top: 0.86 };

/** What stands in the way: u0, u1, height, w0, w1. */
export const SOLIDS = [
  [-2.3, 2.3, 1, 10.42, 11.55], [TABLE.u - TABLE.hu, TABLE.u + TABLE.hu, TABLE.top, TABLE.w - TABLE.hw, TABLE.w + TABLE.hw],
  // sofa, tables, armchairs and the standing lamp
  [-8.25, -7.25, 0.8, 7.08, 9.92], [-6.5, -5.3, 0.4, 7.85, 9.3], [-4.75, -3.95, 0.8, 7.12, 7.92], [-4.75, -3.95, 0.8, 9.08, 9.88], [-7.95, -7.55, 1.8, 6.25, 6.65],
  // the green wall, the shelves and the sideboard
  [-2.45, 2.45, 3.8, 14.16, 14.4], [-5.36, -2.42, 3.4, 14, 14.4], [2.42, 5.36, 3.4, 14, 14.4], [5.8, 7.7, 0.85, 13.78, 14.3],
  // plants and umbrellas
  [-7.65, -7.05, 2, 12.6, 13.2], [7.15, 7.75, 1.6, 4.65, 5.25], [-7.35, -6.85, 1.2, 4.55, 5.05], [7.85, 8.25, 1, 12.35, 12.75], [2.55, 3.05, 1.2, 12.9, 13.4], [-2.95, -2.65, 0.8, 4.45, 4.75],
  // the cards in the windows, the leaves of the door, hedges and pots before the house
  ...[-1, 1].flatMap(s => [[s * 5 - 2.62, s * 5 + 2.62, 2.6, 3.64, 3.76], [s * 1.37 - 0.04, s * 1.37 + 0.04, 3.4, 3, 4.36], [s * 5.75 - 1.6, s * 5.75 + 1.6, 0.62, 0.5, 0.86], [s * 3 - 0.28, s * 3 + 0.28, 1.1, 0.74, 1.3], [s * 8.32 - 0.31, s * 8.32 + 0.31, 1, 1.05, 1.67]]),
];
/** The sign on the frieze: its panel, and in it the emblem and the name side by side. cap: height of the capitals. */
export const PANEL = { half: 5.2, y0: 4.69, y1: 5.665, w: 1.81 };
export const TITLE = { cap: 0.5, mark: 1.08, base: 4.87, emblemU: -3.589, emblemY: 5.165, nameU: 0.636 };
/** The same on the wall behind the counter: [x, y, size or cap]. */
export const SIGNS = { emblem: [0, 3.09, 1.02], name: [0, 2.31, 0.283] };
