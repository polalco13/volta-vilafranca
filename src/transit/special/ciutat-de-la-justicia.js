// Ciutat de la Justícia: the deepest of the southern stations; six big lifts climb between orange posts in a bare well. A long hall lies on either side of its head: gates right across it, then the orange wall of niches on one hand, bare concrete on the other, and at the far end stairs between two escalators.
import { freixes } from './clones/l10.js'; import { axial } from './clones/l10-front.js';
const RINGS = [[-1.4, -3.4, 1.5, 3.6], [2.6, -6.4, 1.1, 3.8], [1.2, -13, 2, 3.5], [-1.8, -18, 1.3, 3.7], [1.8, -21, 1.2, 3.4], [-.4, -27, 1.8, 3.6], [2.2, -32, 1.1, 3.8], [-1.6, -34, 1.2, 3.5]];
const side = name => axial({ long: 37, wide: 10.6, gate: -9.4, n: 7, name, rings: RINGS, items: [['post', .7], ['white', 3], ['post', .6], ['white', 3], ['hose', 1], ['door', 2], ['post', .6], ['window', 2.6], ['post', .7], ['tickets', 3.6, 3], ['post', .7], ['white', 3], ['post', .6], ['white', 3], ['post', .6]] });
const near = side('Ciutat de la Justícia'), far = side('Gran Via / Alhambra'), front = (K, S, w, halo, i = 0) => (i ? far : near)(K, S, w, halo, i);
export const { facts, halls } = freixes({ ring: 1258, sides: [-1, 1], at: 6, r: 14.8, lifts: true, exits: 2, exit: 4.2, front });
