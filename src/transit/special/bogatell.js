// Bogatell, L4 (1977): glazed bricks in amber and rust that darken upwards like embers, dull red floors, cream marble; the hall at the Pere IV end is a gallery open to the trains.
import { crossing, pujades, redwall } from './clones/l4.js'; import { turnstiles } from './clones/l5-halls.js';

const brick = (S, o) => S.finishes.add({ kind: 'glaze', color: '#874b1a', joint: '#4a2010', size: [20, 10], gap: .16, gloss: .95, ...o }), marble = S => S.finishes.add({ kind: 'stone', color: '#b9a680', joint: '#8a7a5b', size: [60, 60], gap: .2, gloss: .6 });
export async function halls(K, S, below) {
  S.skip = new Set(['E.42001']);
  await crossing(K, S, S.parts[0], { e: 1, wall: brick(S, { bond: true }), plain: brick(S, { bond: true }), marble: marble(S), floor: S.finishes.add({ kind: 'terrazzo', color: '#7c452b', size: [60, 60], joint: '#643722', gap: .2, gloss: .95 }), gates: 3, gate: { old: turnstiles(S, { kind: 'bar' }) }, out: 4.7, beyond: 4.6, machines: { n: 3, x: 11.9, z: -56, yaw: -Math.PI / 2 }, ways: { 'E.42001': { on: 'out', at: -62, via: [[15.4, -62]] } } });
  await K.halls(S, below);
}
export const dress = redwall();
export const stage = (K, S, P, cut) => pujades(K, S, P, cut, { e: 1, tile: brick(S, { mix: true }), marble: marble(S), field: S.finishes.add({ kind: 'terrazzo', color: '#5f342b', size: [40, 40], joint: '#4c2a23', gap: .2, gloss: .9 }) });
