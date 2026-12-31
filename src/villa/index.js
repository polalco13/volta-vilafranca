// Vil·la Lorda: an invented house on an empty plot above Pedralbes, open to anybody who walks up its steps. docs/VILLA.md
// The outside is an ordinary landmark (src/models/vila_lorda.js); how one gets in is the same as in any open house: house.js.
import { hash } from '../data.js';
import { CORNER, LEVEL, PIANO, RISE, SEATS, STEPS, TURN, floorsOf, plotLeft, plotRight, toHouse, toWorld } from './plan.js';
import { OpenHouse } from './house.js';

const PLAN = {
  id: 'villa-lorda', name: 'Vil·la Lorda', line: 'An invented house on a real, empty plot.', text: 'Nobody is at home and the doors are open. The steps lead up to the pool.',
  TURN, toWorld, toHouse, mid: [24, 25], corner: CORNER, rise: RISE, seats: SEATS, piano: PIANO, ground: LEVEL.main, upper: LEVEL.beds, floors: floorsOf, load: () => import('./rooms.js'),
  gate: (u, w) => u > STEPS.u0 && u < STEPS.u1 && w > 0.1 && w < 1.2, away: (u, w) => w < -0.15,
  /** Cypresses along the walls, palms at the corners, olives in pots. */
  trees(add) {
    for (let w = 4; w < 48; w += 2.7) add('cypress', 0, plotLeft(w) + 0.9 - (w < 8 ? 0.8 : 0), w, 7.5 + 2.5 * hash(w * 10, 3));
    for (let u = -7; u < 52; u += 3.2) add('cypress', 0, u, 48.7, 8 + 3 * hash(u * 10, 4)); for (let w = 13; w < 46; w += 3.5) add('cypress', 0, plotRight(w) - 0.9, w, 7 + 2.5 * hash(w * 10, 5));
    for (const u of [12, 20, 28, 36]) add('olive_tree', 0, u, 4.2, 2.9, LEVEL.garden + 0.55);
    for (const [u, w, h, y] of [[46.6, 29.2, 8.4, LEVEL.main], [47, 35, 9.6, LEVEL.main], [1.5, 36.6, 9, LEVEL.main]]) add('palm', 2, u, w, h, y);
  },
};

export class Villa extends OpenHouse { constructor(below) { super(below, PLAN); } }
