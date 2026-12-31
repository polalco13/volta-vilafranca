// Torrassa: L1 is a wide low hall, red floor under black beams; L9 lies 30 m down a round well with white pleated walls, behind bright orange locks.
import { STEEL } from '../kit/surface.js'; import { look, shell, waves } from './l9.js'; import { plan } from './clones/x.js';
export function facts(f) { f.lit = true;
  const [a, b] = f.parts;
  Object.assign(a, { high: 4.7, bare: true, edge: { color: '#d8d3c6' }, light: .9 }); a.wall = [{ from: 0, to: .14, kind: 'concrete', color: '#3b3936', size: [0, 0], gloss: .2 }, { from: .14, to: 2.4, kind: 'panel', color: '#efede8', size: [60, 226], joint: '#7f7d79', gloss: .4, gap: .4, mix: 1 }]; a.ceiling = { kind: 'concrete', color: '#8f887c', size: [0, 0], gloss: .05, beams: { every: 1.2, wide: .42, deep: .5, color: '#141210' } }; a.floor = { kind: 'paint', color: '#94382b', gloss: .62 }; a.band = { ...a.band, color: '#cf2519' };
  b.sides = [-1, 1]; b.look = look({ wall: [['shell', 21], ['wave', 15]], kinds: { shell: shell('#f1f0ec'), wave: waves('#d2d6d7') }, ceiling: { f: { kind: 'panel', color: '#474b4e', joint: '#0b0c0d', gloss: .55, size: [11, 400], gap: 1.8 } } });
  f.halls = [{ id: 'vestibul', gates: 12, wide: 15.5, gateAt: .2, depth: 6, wall: [{ from: 0, to: 2.8, kind: 'panel', color: '#d9d7d2', size: [60, 280], joint: '#8f8d89', gloss: .4 }], floor: { kind: 'granite', color: '#3f4246', joint: '#26272a', size: [60, 60], gloss: 1.3 }, ceiling: { kind: 'concrete', color: '#1b1a19', size: [0, 0] } }];
}
/** One hall over the western end of L1 for both lines; from its paid side a dark way and one flight of stairs lead down to the head of the round well of the L9. */
export const halls = plan({
  look: { wall: [{ from: 0, to: 2.35, kind: 'panel', color: '#2b2d30', joint: '#0b0c0c', gloss: .9, size: [120, 235], gap: .5 }, { from: 2.35, to: 3, kind: 'panel', color: '#d6d5d1', joint: '#8f8d89', gloss: .4, size: [120, 120] }], floor: { kind: 'granite', color: '#3a3c40', joint: '#1b1c1e', gloss: .92, size: [60, 60], gap: .25 }, roof: { kind: 'concrete', color: '#1b1a19', size: [0, 0] }, step: '#4a4c50' },
  rooms: { vestibul: { hall: true, ends: 'L1', at: [-4522, 2066] }, pou: { well: { P: [1, 2], at: -10, r: 13, top: .6, flights: 3, bands: k => k < 2 ? [[2.5, { ...STEEL, color: '#a9a9a3', size: [150, 250] }], [99, null]] : null, columns: [[7.5, -8.8, .6], [7.5, 6, .6]], bells: [[-5, -8], [5, -10], [9, 0]] } } },
  ways: [{ from: 'vestibul:left', to: 'pou', w: 2, esc: 2, up: -1 }],
});
