// Selva de Mar, L4 (1977): wet bricks in dark red and leaf green, patched like a hedge in autumn, floors of dark brown between bands of cream; the old hall, towards El Maresme, is a gallery of cream marble, the new one at Provençals is white and grey.
import { crossing, pujades, redwall, creamsteps } from './clones/l4.js'; import { turnstiles } from './clones/l5-halls.js';

const hedge = S => S.finishes.add({ kind: 'glaze', color: '#4c2014', joint: '#3b3f1a', size: [20, 10], gap: .16, gloss: 1, bond: true }), marble = S => S.finishes.add({ kind: 'stone', color: '#b7a581', joint: '#8a7a5b', size: [60, 60], gap: .2, gloss: .6 });
export async function halls(K, S, below) {
  S.skip = new Set(['E.41701']);
  await crossing(K, S, S.parts[0], { e: -1, gates: 4, gate: { old: turnstiles(S, { kind: 'clef' }) }, steps: creamsteps(S), wall: marble(S), plain: hedge(S), string: marble(S), marble: marble(S), floor: S.finishes.add({ kind: 'terrazzo', color: '#5e463a', size: [60, 60], joint: '#4a372d', gap: .2, gloss: 1 }), ways: { 'E.41701': { on: 'out', at: -56.5, via: [[20, -56.5]] } }, more: (hall, { up, other, BACK }) => hall.solid(s => s.box(-other.far + 1.1, up, BACK, other.rim, up + 2.7, BACK + .03, hedge(S), 'yYz')) });
  await K.halls(S, below);
}
export const dress = redwall();
export const stage = (K, S, P, cut) => pujades(K, S, P, cut, { e: -1, tile: hedge(S), marble: marble(S), field: S.finishes.add({ kind: 'terrazzo', color: '#3d302b', size: [40, 40], joint: '#312722', gap: .2, gloss: .95 }) });
