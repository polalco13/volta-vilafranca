// Singuerlín (Sánchez i Piulachs): 60 m down by six lifts between ribs that turn from dark red to yellow; a dark disc of round lamps over the hall, orange walls, columns of midnight blue.
import { towards, storeys, beside } from './clones/l9.js'; import { liftWell, shells } from './clones/l9-lifts.js'; import { H as ground } from '../../land.js';
const WELL = [2991.4, -8052.5];
export function facts(f) { f.lit = true; towards(f, 'singuerlin', WELL); f.parts[0].look = shells(); }
export async function annex(K, S) {
  const [lo, up] = storeys(S), street = ground(...WELL) - S.frame.y; await liftWell(K, S, lo, up, { along: beside(S, lo, WELL), lifts: 6, top: street - 7.5, hall: { u: 26, columns: [[-6.6, 14.5], [8, 14.5], [-6.6, 21], [8, 21]], exits: [{ x: 1, u: 26, w: 2.1 }], set: (H, c) => { H.machines(9.9, c.Z(16), -Math.PI / 2, 3); } } });
}
