// Provençana: a wide hall of round concrete columns under rings of light, three pairs of escalators side by side in the well, arches of light along the platforms. The gates stand between two columns, beyond them the hall runs across before an orange wall.
import { freixes } from './clones/l10.js'; import { cage, crossing, out } from './clones/l10-front.js';
const G = -12.5, F = -23, X = 18.6;
const front = crossing({ lobby: [-9.5, 9.5], reach: [-15, 23], gate: G, far: F, at: 0, n: 7, wall: 15.4, names: ['Aprestadora', 'Rosell'],
  items: [['post', .7], ['white', 3], ['post', .6], ['door', 2], ['post', .6], ['white', 3], ['hose', 1], ['window', 2.6], ['post', .7], ['tickets', 3.6, 3], ['post', .7], ['white', 3], ['post', .6], ['white', 3], ['post', .6]],
  columns: [[-4.4, G + .1], [4.4, G + .1], [-4.4, -5.2], [4.4, -5.2], [11.5, -17], [-10.5, -17]], rings: [[0, -5.4, 1.9, 3.5], [-6.8, -8, 1.4, 3.6], [6.8, -3.4, 1.3, 3.4], [7, -9.6, 1.2, 3.7], [0, -17.4, 1.8, 3.6], [-7.4, -16.4, 1.5, 3.4], [7.2, -18.2, 1.6, 3.5], [15.6, -16.6, 1.5, 3.6], [-12.4, -19.6, 1.1, 3.7]],
  openings: [{ x: X, z: G, w: 3.1, h: 2.9 }], walk: [[0, -17.6], [X, -17.6], [X, G - 1]], more: H => cage(H, -7.6, -3.4), ways: async (H, look) => { await out(H.S, H, X, G, Math.PI, look, 'e0'); } });
export const { facts, halls } = freixes({ ring: 1624, sides: [1, -1], at: -6, flights: 3, r: 13.25, plaster: true, exit: 4, front });
