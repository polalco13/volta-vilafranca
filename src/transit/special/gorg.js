// Gorg: L10 lies on top, white and mirroring, an island 11 m wide between two walls of glass doors; two wells with glass rails open in its middle, and each leads straight down to one platform of the L2, dark above and cream mosaic below.
import { clone } from './clones/platform.js'; import { DIM } from './clones/halls.js'; import { foyer } from './clones/foyer.js'; import { plan, across } from './clones/x.js'; import { screen } from '../kit/screen.js';

const WHITE = { kind: 'granite', color: '#d9d8d1', joint: '#b4b3ac', gloss: 1.7, size: [90, 60], gap: .14 }, METAL = { kind: 'panel', color: '#9fa3a3', joint: '#6b6f6f', gloss: .55, size: [90, 300], gap: .35 }, PALE = { kind: 'panel', color: '#aeb1b0', joint: '#5f6262', gloss: .45, size: [240, 120], gap: .35 }, NIGHT = { kind: 'concrete', color: '#1f1e1d', size: [0, 0] };
const MOSAIC = { kind: 'mosaic', color: '#d2bc8f', joint: '#a8946a', gloss: .5, size: [5, 5], gap: .5 }, SLAB = { kind: 'stone', color: '#d8cba6', joint: '#d8cba6', gloss: .5, size: [400, 400] }, BROWN = { kind: 'stone', color: '#8f887c', joint: '#6d675d', gloss: 1.35, size: [60, 40], gap: .18 }, EDGE = { kind: 'stone', color: '#cbc2ae', joint: '#8f8775', gloss: .7, size: [60, 80], gap: .2 };
export function facts(f) {
  const [ten, two] = f.parts; Object.assign(ten, { shape: 'box', high: 3.6 }); Object.assign(two, { shape: 'box', high: 4.8 }); const [l10, l2] = f.halls;
  Object.assign(l10, { gates: 6, light: DIM, lamps: false, wall: [{ from: 0, to: 3.6, ...METAL, color: '#8b8a85' }], floor: { ...WHITE, color: '#a8a498', joint: '#8d897d' }, ceiling: { ...PALE, color: '#7a7770', gloss: .6 } }); Object.assign(l2, { wide: 13, light: DIM, wall: [{ from: 0, to: 3, ...MOSAIC }], floor: { ...BROWN, color: '#74757a', joint: '#5a5b5f' }, ceiling: { kind: 'paint', color: '#4a4946', gloss: .2 } });
}

async function ten(b) {
  const H = b.half, T = b.P.tracks, i = b.P.strips[0], m = (i.x0 + i.x1) / 2, F = across(b), doors = [-1, 1].map(d => ({ wall: d, x0: i.x0 + .32, x1: i.x1 - .32 }));
  b.light([[m, 3.46, -2.2, .02], [i.x0 + .85, 3.46, -1.6, .02], [i.x1 - .85, 3.46, -1.6, .02]], { amb: [.085, .087, .088], room: [.3, .34, .42], high: 3.6, box: [i.x0, b.P.y, -H, i.x1, b.P.y + 3.6, H] });
  await b.floor({ main: WHITE, edge: .5, grooves: [.72, .8, .88], guide: null, edgeFin: { ...WHITE, color: '#e2e1da', size: [120, 50] } }); await b.track({ bed: 'slab', mids: false, out: 1.1 });
  await b.ceiling(3.6, PALE, { x0: i.x0, x1: i.x1 }); for (const [x0, x1] of [[T[0] - 2.6, i.x0], [i.x1, T[1] + 2.6]]) await b.ceiling(4.3, NIGHT, { x0, x1, keep: false });
  for (const q of F) await b.bays(q, [[2 * H, e => e.layers([[-1.4, 4.3, 'soot']])]]);
  for (const d of [-1, 1]) await screen(b.S, b.P, b.lamp, d > 0 ? i.x1 - .02 : i.x0 + .02, d, '#b9c3c2');
  await b.room(s => { const p = b.fin({ kind: 'panel', color: '#c3c6c5', joint: '#7f8282', gloss: .45, size: [300, 100] }); for (const d of [-1, 1]) { const x = d > 0 ? i.x1 : i.x0; s.box(Math.min(x, x - d * .3), 2.62, -H, Math.max(x, x - d * .3), 3.6, H, p, 'YzZ'); } });
  for (const q of doors) await b.band(q, { y: 2.74, h: .34, d: .04, tilt: .02, top: .2, color: '#15171a', lit: .3 });
  await b.lamps([[m, 3.46, .26], [i.x0 + .85, 3.46, .16], [i.x1 - .85, 3.46, .16]], { piece: 2.4, rod: false, tray: 'zinc' });
  const seats = [-44, -36, -4, 3, 31, 39]; await b.room(s => { const a = b.fin({ kind: 'metal', color: '#a9abac', gloss: .6 }), k = b.fin('dull'); for (const z of seats) { for (let j = 0; j < 6; j++) s.box(m - .3 + j * .1, .42, z - 2.5, m - .3 + j * .1 + .08, .46, z + 2.5, a); for (const e of [-1.9, 0, 1.9]) s.box(m - .22, 0, z + e - .05, m + .22, .42, z + e + .05, k, 'yY'); s.rod([m, .72, z - 1.9], [m, .72, z + 1.9], .02, b.fin('steel'), 8); for (const e of [-1.9, 1.9]) s.rod([m, .46, z + e], [m, .72, z + e], .02, b.fin('steel'), 8); } });
  for (const z of seats) { b.block(m - .3, z - 2.5, m + .3, z + 2.5, .5); for (const [d, x] of [[-1.7, .14], [0, -.14], [1.7, .14]]) b.seat(m + x, z + d, x > 0 ? Math.PI / 2 : -Math.PI / 2, .46); }
  // the two lifts beside the wells, cased in steel
  await b.room(s => { const st = b.fin({ kind: 'metal', color: '#9b9e9e', gloss: .8 }), g = b.fin('black'); for (const z of [-13.6, 11.6]) { s.box(m - 1.1, 0, z - 1.2, m + 1.1, 3.6, z + 1.2, st, 'yY'); for (const e of [-1, 1]) s.box(m - .5, 0, z + e * 1.2 - .02, m + .5, 2.1, z + e * 1.2 + .02, g, 'y'); } }); for (const z of [-13.6, 11.6]) b.block(m - 1.1, z - 1.2, m + 1.1, z + 1.2, 3.6);
  await b.ends({ f: METAL, top: 4.4, mouth: 3.6, over: 'soot' }); await b.signs({ y: 2.7, way: [-.68, .62], screen: [-.16, .2] });
}

async function two(b) {
  const H = b.half, S = b.sides; b.light([...S.map(q => [b.at(q, { r: .8 }), 2.9, -1.9, .05]), ...S.map(q => [b.at(q, { w: .5 }), 2.86, -.9, .06])], { amb: [.034, .034, .033], room: [.03, .26, .14], high: 4.8 });
  await b.floor({ main: BROWN, edge: .5, grooves: [.22, .32], guide: [1.5, 1.9], edgeFin: EDGE, guideFin: { kind: 'ribs', color: '#cdbf9d', size: [6, 1], gloss: .4 } }); await b.track({ bed: 'slab', out: 1 }); await b.ceiling(4.8, NIGHT, { beams: { every: 6, h: .4, w: .4, f: NIGHT } });
  const wall = e => e.layers([[0, 2.3, MOSAIC]]), plain = (e, i) => { wall(e); e.face(e.w / 2 - .6, e.w / 2 + .6, 1.78, 2.12, { kind: 'ribs', color: '#7d7a72', size: [3, 1], gloss: .5 }, .02); if (i % 3 === 0) e.poster(.5, .35, 1.25, 1.75, i, { d: .1 }); else if (i % 3 === 1) e.fire(.6).bag(e.w - 1); }, seat = e => { wall(e); e.box(.3, e.w - .3, .38, .47, .04, .5, SLAB).sits(.5, e.w - .5, .28, .47); }, map = e => { wall(e); e.plan(.5, .8).help(2.8); };
  for (const q of S) { await b.bays(q, [[4.6, plain], [5.6, seat], [4.2, map], [5.6, seat], [4.6, plain], [5, wall]]); await b.wall(b.at(q, { w: 0 }), [[2.3, 4.8, 'soot']], -q.wall, { k: .6 }); await b.band(q, { y: 2.32, h: .34, d: .1, tilt: .12, top: .24, color: '#93328f', lit: .34 }); }
  await b.lamps([...S.map(q => [b.at(q, { r: .8 }), 2.9, .1]), ...S.map(q => [b.at(q, { w: .5 }), 2.86, .07])], { tray: 'zinc', posts: 4 }); await b.pipes(S.flatMap(q => [[b.at(q, { r: 2.2 }), 4.1, .24, 'dull', 5], [b.at(q, { r: 3 }), 3.7, .05, 'iron']])); await b.wire({ y: 3.95, arm: .6, r: .05 }); await b.ends({ f: MOSAIC, top: 4.9, mouth: 3.8, over: NIGHT }); await b.signs({ y: 2.55 });
}
export const platform = clone((b, part) => ({ L10N: ten, L2: two })[part.line](b));
/** Bars of white stone lie scattered in the grey floor over the L2, as steps of somebody who crosses the hall (November 2020). */
const steps = (k, d, fin) => { const w = fin({ kind: 'stone', color: '#d3d0c6', joint: '#d3d0c6', gloss: 1.2, size: [400, 400] }); for (let i = 0; i < 9; i++) for (const [a, b] of [[.12, 1.05], [.52, 1.45]]) { const x = d.x0 + (d.x1 - d.x0) * a + i * .62, z = -i * b - .5; if (x + .8 < d.x1 && z > -d.Lh + .5) k.floor(x, z - .16, x + .78, z + .16, d.y + .003, w); } };
export const dress = foyer({ l10: { downs: [5, 5] }, l2: { more: steps } });

/** Metres along the island of L10 from its middle, away from its hall, and across it, away from L2; metres along L2 towards the island from the middle of its platforms, and to the right. */
const upper = (a, r) => [5331.9 - a * .788 + r * .616, -5937.7 - a * .616 - r * .788], lower = (a, r) => [5285.3 + a * .652 + r * .758, -5883.7 - a * .758 + r * .652];
const CREAM = { wall: [{ from: 0, to: 3, ...MOSAIC }], floor: BROWN, roof: { kind: 'paint', color: '#4a4946', gloss: .2 }, step: '#8f887c' };
/** Each well of the island leads down and round to one platform of the L2. The hall of L10 lies level with its trains; that of L2 lies over its tracks, with stairs down to either side. */
export const halls = plan({
  look: { wall: [{ from: 0, to: 3, ...METAL }], floor: WHITE, roof: PALE, step: '#b9b7ac' },
  rooms: { l10: { hall: true, at: [5375.2, -5900.2], dir: 128, y: ['L10N', 0] }, mig: { at: lower(23, 0), dir: 40.7, size: [25, 5], y: ['L2', 7], high: 2.8, look: CREAM, ads: true }, l2: { hall: true, at: lower(28.6, 4.6), dir: 40.7, y: ['L2', 7] } },
  ways: [
    { from: { part: 'L10N', at: upper(-54, 0), end: true }, to: 'l10', w: 1.5 }, { from: 'mig:far', to: 'l2', w: 1.5, look: CREAM },
    { from: { part: 'L10N', at: upper(24, 0), pit: -1 }, to: { part: 'L2', at: lower(47, -5.95), end: true }, w: 1.5, esc: true, via: [upper(7.1, 0)] }, { from: { part: 'L10N', at: upper(-22, 0), pit: 1 }, to: { part: 'L2', at: lower(47, 5.95), end: true }, w: 1.5, esc: true, via: [upper(-5.6, 0)] },
    ...[1, -1].map(d => ({ from: { part: 'L2', at: lower(3, 8.2 * d), side: d }, to: `mig:back:${10.9 * d}`, w: 1.5, esc: true, look: CREAM, via: [lower(3, 10.9 * d)] })),
  ],
});
