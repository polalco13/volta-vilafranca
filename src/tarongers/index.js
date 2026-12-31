// Casa dels Tarongers: an invented Mediterranean villa on an empty plot of Avinguda de Pearson, with a courtyard of orange trees and a pool. Open to anybody who walks up from the gate. docs/TARONGERS.md
// The outside is an ordinary landmark (src/models/casa_tarongers.js), the way in that of any open house (src/villa/house.js).
import { OpenHouse } from '../villa/house.js';
import { CORNER, FLOOR, RISE, STEPS, TREES, TURN, toHouse, toWorld } from './plan.js';

/** Everything that is looked up at the seats and the piano lies with the floors, which come with the rooms. */
const PLAN = {
  id: 'tarongers', name: 'Casa dels Tarongers', line: 'An invented house on a real, empty plot.', text: 'It is open to visitors. The door stands open behind the three arches.',
  TURN, toWorld, toHouse, mid: [0, 17], corner: CORNER, rise: RISE, seats: [], piano: { u: 1e3, w: 1e3 }, ground: 0, upper: FLOOR, roof: [-11.6, 11.6, 14.7, 30.3],
  async load() {
    const [{ furnish }, { floorsOf, SEATS, PIANO }] = await Promise.all([import('./rooms.js'), import('./floors.js')]);
    PLAN.seats = SEATS; PLAN.piano = PIANO; return { furnish, floors: floorsOf };
  },
  gate: (u, w) => Math.abs(u) < STEPS.half && w > 0.1 && w < 1.2, away: (u, w) => w < -0.15,
  trees(add) { for (const t of TREES) add(...t); },
};

export class Tarongers extends OpenHouse { constructor(below) { super(below, PLAN); } }
