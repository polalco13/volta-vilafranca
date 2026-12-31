// Clot: L1 has a platform on either hand of each track, three in all, under one white vault of 1951 with black girders in it, and white stairs that rise from all of them to a gallery over the tunnel mouths. L2 crosses below in two tubes: slats of dark metal over grey granite, and beyond the track one long field of purple.
import { clone } from './clones/platform.js'; import { DIM } from './clones/halls.js'; import { foyer, paint } from './clones/foyer.js'; import { plan } from './clones/x.js';
const PALE = { kind: 'panel', color: '#aab0b6', joint: '#6f757b', gloss: .45, size: [230, 115], gap: .4 }, BLOCK = { kind: 'tile', color: '#8f8b83', joint: '#5b5851', gloss: .45, size: [10, 20], gap: .5 }, WHITE = { kind: 'paint', color: '#dcdad4', gloss: .4 }, GIRDER = { kind: 'paint', color: '#1b1c1e', gloss: .3 }, EDGE = { kind: 'stone', color: '#d0c6b0', joint: '#94897a', gloss: .8, size: [60, 60], gap: .2 };

async function l1(b) {
  const S = b.sides, H = b.half, T = b.P.tracks, V = { x0: b.P.X0 - .3, x1: b.P.X1 + .3, spring: 3.1, top: 6.4, pow: 2.05 };
  b.light([...S.map(q => [b.at(q, { r: .7 }), 3.0, 1.0, .05]), ...S.map(q => [b.at(q, { w: .3 }), 2.92, 1.0, .05]), [0, 2.96, 1.5, .05], ...T.map(x => [x, 5.0, .22, .05])], { amb: [.055, .055, .056], room: [.22, .24, .07], high: 6.4 });
  await b.floor({ main: BLOCK, edge: .34, grooves: [], guide: null, edgeFin: { kind: 'paint', color: '#d9d8d2', gloss: .4 }, lip: .24 }); await b.track({ bed: 'stones', mids: false });
  await b.vault({ ...V, f: { kind: 'concrete', color: '#c6c1b6', size: [260, 0], gloss: .1 }, n: 28 }); await b.arches({ ...V, every: 4.6, w: .14, deep: .08, f: { kind: 'concrete', color: '#b3ada1', size: [0, 0] } });
  const plain = (e, i) => { e.layers([[0, 2.35, PALE]]); if (i % 4 === 0) e.poster(1, .3, 1.25, 1.75, i, { d: .12 }).poster(3, .3, 1.25, 1.75, i + 2, { d: .12 }); else if (i % 4 === 1) e.plan(.6, .75).help(3.2); else if (i % 4 === 2) e.vend(.6).vend(1.7).fire(3.6); else e.poster(1.8, .3, 1.25, 1.75, i, { d: .12 }); }, seat = e => { e.layers([[0, 2.35, PALE]]).box(.4, e.w - .4, .42, .47, .08, .5, 'zinc').sits(.5, e.w - .5, .3, .47); for (const u of [.8, e.w - .8]) e.box(u - .04, u + .04, 0, .42, .14, .44, 'black', 'yY'); };
  for (const q of S) { await b.bays(q, [[5.4, plain], [5, seat]]); await b.wall(b.at(q, { w: 0 }), [[2.35, 3.3, 'black']], -q.wall, { k: .4 }); await b.band(q, { y: 2.38, h: .4, d: .08, tilt: .12, top: .24, color: '#cf2018', lit: .3 }); }
  for (const q of [{ wall: 1, x0: -2, x1: -.16 }, { wall: -1, x0: .16, x1: 2 }]) await b.band(q, { y: 2.78, h: .38, d: .02, tilt: .06, top: .22, color: '#cf2018', lit: .3 });
  await b.room(s => { const g = b.fin(GIRDER), t = b.fin('tray'); for (const x of [-.02, ...T.map(x => x * 1.92)]) { s.box(x - .16, 3.42, -H, x + .16, 4.0, H, g, 'zZ'); for (let z = -H + 2.3; z < H; z += 4.6) { s.box(x - .2, 3.4, z - .12, x + .2, 4.02, z + .12, g); s.rod([x, 4.0, z], [x, b.crown(x), z], .03, t, 5); } } for (let z = -H + 4.6; z < H; z += 9.2) s.rod([T[0] * 1.92, 3.95, z], [T[1] * 1.92, 3.95, z], .035, g, 6); });
  await b.lamps([[0, 2.94, .1], ...S.map(q => [b.at(q, { r: .7 }), 3.0, .09])], { tray: 'tray', posts: 4.6 }); await b.lamps(S.map(q => [b.at(q, { w: .3 }), 3.02, .07]), { tray: 'black', rod: false }); await b.wire({ y: 4.2, every: 9.2, arm: .7, r: .05 }); await b.ends({ f: PALE, top: 6.5, mouth: 3.6, over: { kind: 'concrete', color: '#2a2b2d', size: [0, 0] } }); await b.signs({ y: 2.5, x: 2 });
}

async function l2(b) {
  const S = b.sides, H = b.half, PURPLE = { kind: 'paint', color: '#6e1a55', gloss: .35 }, RAW = { kind: 'concrete', color: '#5b5955', size: [240, 120], gloss: .06 };
  b.light([...S.map(q => [b.at(q, { r: .5 }), 2.95, -1.85, .04]), ...S.map(q => [b.at(q, { w: .4 }), 2.9, -1.3, .04])], { amb: [.036, .036, .037], room: [.07, .2, .07], high: 4 });
  await b.floor({ main: { kind: 'granite', color: '#55595e', joint: '#393c40', gloss: 1.45, size: [60, 60], gap: .15 }, edge: .74, grooves: [.22, .34, .56], guide: [1.45, 1.92], edgeFin: EDGE, guideFin: { kind: 'stone', color: '#d0c6b0', joint: '#4a463d', gloss: .5, size: [8, 40], gap: 1.1 } }); await b.track({ bed: 'slab', mids: false });
  for (const s of [-1, 1]) { const q = S.find(q => q.wall === s), w = b.at(q, { w: 0 }), c = b.at(q, { r: .1 }), far = s * .24, L = [[w, 3.02], [b.at(q, { w: .5 }), 3.4], [b.at(q, { w: 1.3 }), 3.72], [c, 3.86]], up = [[far, -1.4], [far, 2.2]]; const run = (P, f) => b.skin(s > 0 ? P.slice().reverse() : P, f); await run(L, { kind: 'slats', color: '#4b4b4a', gloss: .4, size: [6, 18] }); const D = P => s > 0 ? P : P.slice().reverse(); await b.skin(D([[far + s * .1, 2.5], [c - s * 2.3, 3.35], [c - s * 1.2, 3.8], [c, 3.86]]), RAW); await b.skin(D(up), PURPLE); await b.skin(D([[far, 2.2], [far + s * .1, 2.5]]), RAW); }
  b.crown = b.P.crown = x => { const a = Math.abs(x), w = Math.abs(b.at(S[0], { w: 0 })); return a > w - 1.3 ? 3.02 + .7 * (w - a) / 1.3 : 3.8; };
  const GRAN = { kind: 'stone', color: '#a3a19b', joint: '#6f6d68', gloss: .75, size: [90, 45], gap: .25 }, plain = (e, i) => { e.layers([[0, 2.25, GRAN]]); if (i % 3 === 0) e.poster(.8, .3, 1.25, 1.75, i, { d: .1 }).fire(3.2); else if (i % 3 === 1) e.plan(.6, .75).help(3.3); else e.vend(.8).bag(2.6); }, bench = e => { e.layers([[0, 2.25, GRAN]]).box(.2, e.w - .2, .36, .48, 0, .55, { kind: 'granite', color: '#8d8b86', joint: '#8d8b86', gloss: .7, size: [400, 400] }).sits(.3, e.w - .3, .3, .48); };
  for (const q of S) { await b.bays(q, [[4.6, plain], [5.8, bench]]); await b.wall(b.at(q, { w: 0 }), [[2.25, 3.05, 'black']], -q.wall, { k: .4 }); await b.band(q, { y: 2.28, h: .36, d: .08, tilt: .12, top: .22, color: '#77307f', lit: .3 }); }
  await b.lamps(S.map(q => [b.at(q, { r: .5 }), 2.96, .1]), { tray: 'zinc', posts: 3 }); await b.lamps(S.map(q => [b.at(q, { w: .4 }), 2.92, .07]), { tray: 'white', rod: false }); await b.wire({ y: 3.55, every: 7, arm: .3, r: .045 }); await b.ends({ f: GRAN, top: 4, mouth: 3.4 }); await b.signs({ y: 2.44, x: 1.7 });
}
export const platform = clone((b, part) => (part.line === 'L1' ? l1 : l2)(b));

const STONE = { kind: 'stone', color: '#b5b0a3', joint: '#837e72', gloss: .4, size: [90, 45], gap: .25 }, SPECK = { kind: 'terrazzo', color: '#77797a', joint: '#626465', gloss: 1.3, size: [60, 60], gap: .1 }, BEAM = { kind: 'paint', color: '#15171b', gloss: .3 };
/** Three platforms: the timetable lays the tracks of L1 closer than they are, so the one between them is narrow here; it is about 4 m wide. */
export function facts(f) { const [a, b] = f.parts; Object.assign(a, { high: 6.4, slim: true, platform: [3.5, 4, 3.5] }); b.high = 4; for (const h of f.halls) Object.assign(h, { light: DIM, ceiling: BEAM, floor: SPECK, wall: [{ from: 0, to: 3, ...STONE }] }); f.halls.find(h => h.id === 'valencia').note = 'L1';
  for (const h of f.halls) if (h.id === 'arago') Object.assign(h, { gates: 7, wide: 12, gateAt: .7, floor: { ...SPECK, color: '#4b4f54', joint: '#3a3d41', gloss: 1.5 }, ceiling: { kind: 'concrete', color: '#5f5d58', size: [0, 0] }, wall: [{ from: 0, to: 3, kind: 'panel', color: '#b39b78', joint: '#5f4d35', gloss: .4, size: [90, 280], gap: .4 }] }); else Object.assign(h, { gates: 6, wide: 10.5, gateAt: .3, lamps: false, floor: { ...SPECK, color: '#696661', joint: '#53504b', chip: .8 }, wall: [{ from: 0, to: 3, kind: 'tile', color: '#d5d1c6', joint: '#8d897d', gloss: .85, size: [60, 30], gap: .3, bond: true }] }); }
/** Short lamps set aslant between dark beams, and doors painted dark blue. */
const slant = (k, d, fin) => { const l = fin({ kind: 'glow', color: '#fffaf2', glow: 6 }), c = Math.cos(.45) * .6, s = Math.sin(.45) * .6; for (let x = d.x0 + 1.2; x < d.x1 - .8; x += 2.1) for (let z = -1.1; z > .8 - d.Lh; z -= 1.8) k.quad([x - c - .05, d.y + d.hh - .1, z - s], [x + c - .05, d.y + d.hh - .1, z + s], [x + c + .05, d.y + d.hh - .1, z + s + .1], [x - c + .05, d.y + d.hh - .1, z - s + .1], l); };
/** Towards València and Sibelius short tubes in broken rows under a black ceiling, between white glazed tiles; towards Aragó long ones under bare concrete and a duct (2020). */
export const dress = foyer({ '*': { beams: { f: BEAM, every: 1.8, h: .2, w: .3 }, more: slant }, arago: { beams: null, pipes: [[2.4, 2.62, .13, paint('#77756f', .4)], [9.2, 2.66, .1, paint('#77756f', .4)]], more: null } });

/** Two ways straight between the middles of the platforms, and at the far end of L2 a landing from which both its platforms and the one of L1 for Fondo are reached. */
const DUCT = { wall: [{ from: 0, to: 3, ...STONE }], floor: SPECK, roof: { kind: 'slats', color: '#8f9092', gloss: .4, size: [8, 10] } };
export const halls = plan({
  look: DUCT,
  rooms: { arago: { hall: true, ends: 'L1', at: [1418, -2510] }, valencia: { hall: true, ends: 'L1', at: [1418, -2645] }, sibelius: { hall: true, ends: 'L2', at: [1360, -2545] }, bac: { at: [1446.7, -2629.4], dir: 46, size: [15.6, 4.6], y: ['L1', 0], high: 3 } },
  ways: [
    { from: { part: 'L2', at: [1388.3, -2562.1], side: 1 }, to: { part: 'L1', at: [1409.8, -2555], side: -1 }, w: 1.5, esc: true },
    { from: { part: 'L2', at: [1393.7, -2588.2], side: -1 }, to: 'valencia:left', w: 1.5, esc: true, via: [[1399.4, -2627]] },
    { from: { part: 'L2', at: [1428.6, -2619.4], end: true }, to: 'bac:back:-5.7', w: 1.5, esc: true, lead: .3 }, { from: { part: 'L2', at: [1436.9, -2611.4], end: true }, to: 'bac:back:5.7', w: 1.5, esc: true, lead: .3 },
    { from: 'bac:left:0', to: { part: 'L1', at: [1426.3, -2606], side: 1 }, w: 1.5, via: [[1434, -2627], [1431, -2612]] },
  ],
});
