import { usual, close, LETTERS, plaster, frames, duct, cables, piers, green, beam, crest } from './clones/l5.js'; import { vaultHall, helpPost } from './clones/l5-halls.js';

const LILAC = { kind: 'tile', color: '#a9aab0', joint: '#75767c', size: [20, 20], gap: .35, gloss: .95 }, GRID = { kind: 'tile', color: '#6f6350', joint: '#3d362c', size: [10, 10], gap: .6, gloss: .8 };
/** The same hall at both ends, its office on the wall away from the doors; behind it a passage to the stairs of the street. */
export async function halls(K, S) {
  const P = S.parts[0], o = { tile: S.finishes.add({ ...LILAC, color: '#b3acbd' }), grid: S.finishes.add({ ...GRID, color: '#5f574c' }), room: [-5.6, 5.6], kind: 'clef' }, steel = hall => hall.mat('metal', '#b5b09f', { gloss: .75 });
  await vaultHall(K, S, P, { ...o, e: -1, side: 1, boards: 1.6, dress: (hall, q) => helpPost(hall, -1.2, q.row - 1.4), ways: { 'E.52711': { on: 'back', at: 2.8, via: [[2.8, -69.3]] } } });
  await vaultHall(K, S, P, { ...o, e: 1, side: -1, moving: [-1], outer: true, boards: .8, dress(hall, q) { helpPost(hall, 1.2, q.row - 1.4); hall.guide([[4.9, q.row - 1.9], [1.1, q.row - 1.9], [1.1, q.BACK + 1.5], [-1.4, q.BACK + 1.5]]).solid(s => { const f = steel(hall), k = hall.mat('plain', '#4e4b43', { gloss: .4 }); s.box(-2.95, q.up, q.HEAD - .42, -1.6, q.up + 2.12, q.HEAD - .02, f, 'yZ'); s.box(-2.285, q.up + .05, q.HEAD - .425, -2.265, q.up + 2.1, q.HEAD - .42, k); for (const x of [-2.6, -1.95]) for (const y of [.25, 1.75]) s.box(x - .14, q.up + y, q.HEAD - .425, x + .14, q.up + y + .16, q.HEAD - .42, k); }); }, ways: { 'E.52701': { on: 'out', at: -57.7 }, 'E.1052701': { on: 'back', at: 1.4, via: [[10.9, -55], [10.9, -67.2], [1.4, -67.2]] } } });
}

export async function stage(K, S, P, cut) {
  const sheet = S.sheet, { half } = P, mat = (kind, color, o) => S.finishes.add({ kind, color, ...o }), tile = S.finishes.add(LILAC), grid = S.finishes.add(GRID), edge = mat('stone', '#d9d5c9', { joint: '#a9a497', size: [100, 60], gap: .2, gloss: .35 }), slab = mat('stone', '#b8894f', { size: [240, 90], joint: '#7d5a30', gap: .2, gloss: .8 }), guide = mat('tile', '#cfc5a6', { joint: '#6d6450', size: [40, 10], gap: .9, gloss: .4 }), out = [LETTERS.out(sheet, 'Matanzas', 0), LETTERS.out(sheet, 'Francesc Tàrrega', 0)];
  const { st } = usual(K, S, P, cut, { h: 5.6, open: [-1, 1], wire: 3.7, at: 2.24, up: .95, trayWide: .2, tray: '#9a9fa1', beams: 0, amb: [.026, .026, .025], mirror: [[.05, .048, .044], [.2, .2, .2], [.03, .03, .03]], bed: 'slab', bedColor: '#5b5853', deck: { field: grid, edge, strip: guide, w: .42, lines: [], guide: [1.75, 2.15] }, roof: plaster(),
    wall: (s, a, L, st) => { for (const [p, q] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.26]], p, q, tile); }, ends: tile, band: { h: .36, strip: .2, lean: .06, out: .26 },
    info: a => ({ z: a.d * 9, l: 4.4, deep: .5, top: 2.7, color: '#d8d6cd' }), hoses: a => [a.d * -27], bins: a => [a.d * 13.6, a.d * -20], signs: () => [[-28, ...out], [27, ...out]], screens: () => [-12, 17] });
  for (const a of st.sides) { piers(a.R, st, a, [-38, -26.5, -15, -4, 16, 27.5, 38].map(z => [z * a.d, 1.1]), { tile, bench: { finish: slab, h: .47, deep: .56, thick: .08 }, skip: [a.d * 13.6, a.d * -20].map(z => [z - .5, z + .5]) }); green(a.R, st, a, a.d * 12.2); crest(a.R, st, a);
    a.R.solid(s => { beam(s, st, a); duct(s, st, a, { u: 2.3, y: 4.2, r: .46 }); cables(s, st, a, { u: a.W - .7, y: 3.5 }); cables(s, st, a, { u: 1.35, y: 3.75, w: .42, h: .2, color: '#3a3d40' }); }); a.R.solid(s => frames(s, st, a)); }
  await close(st, { inset: .06 });
}
