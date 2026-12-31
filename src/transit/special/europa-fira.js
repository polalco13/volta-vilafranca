// Europa | Fira: two stations on one wide public underpass. L9 is raw: grey concrete, black sheet steel, planks of stone, light from hard white lines. The FGC is cool: a band of black glass along grey walls, bell lamps in a row. Whoever changes goes out through one row of gates and in through the other.
import { clone } from './clones/platform.js'; import { fgcBoard, foyer } from './clones/foyer.js'; import { plan } from './clones/x.js'; import { screen } from '../kit/screen.js';

const RAW = { kind: 'concrete', color: '#5f5b53', size: [300, 240], gloss: .08 }, SOFFIT = { kind: 'concrete', color: '#3f3e3b', size: [0, 0] }, BLACK = { kind: 'panel', color: '#1c1d1e', joint: '#070707', gloss: .75, size: [125, 300], gap: .4 }, PLANK = { kind: 'stone', color: '#8d8c84', joint: '#6c6b64', gloss: .6, size: [20, 90], gap: .2, bond: true }, RIBS = { kind: 'ribs', color: '#c9c1ae', size: [5, 1], gloss: .3 };
const GLASS = { kind: 'panel', color: '#15171a', joint: '#050606', gloss: 1.5, size: [240, 160], gap: .3 }, GREY = { kind: 'panel', color: '#85888a', joint: '#4d5052', gloss: .45, size: [120, 100], gap: .35 }, FAIR = { kind: 'panel', color: '#a9a8a2', joint: '#5f5f5c', gloss: .2, size: [150, 115], gap: .3 }, TILE = { kind: 'tile', color: '#8d8b86', joint: '#5a5854', gloss: .8, size: [10, 10], gap: .5 }, POLISHED = { kind: 'terrazzo', color: '#7a6a5a', joint: '#6c5d4f', gloss: 1.55, size: [300, 300], gap: .1, chip: .7 }, LATHS = { kind: 'slats', color: '#4c5052', gloss: .4, size: [14, 10] };
export function facts(f) {
  const [nine, eight] = f.parts; Object.assign(nine, { sides: [1, -1], high: 3.9, columns: null }); Object.assign(eight, { shape: 'box', high: 4.5 }); f.halls = f.halls.filter(h => h.id !== 'mar');
  for (const h of f.halls) Object.assign(h, h.id === 'fgc' ? { office: 'no', beam: false, gates: 8, wall: [{ from: 0, to: 3, ...GREY }], floor: POLISHED, ceiling: LATHS } : { wall: [{ from: 0, to: 4, ...RAW }], floor: PLANK, ceiling: SOFFIT });
}

async function nine(b) {
  const H = b.half, q = b.sides[0], d = q.wall, rim = d > 0 ? q.x0 : q.x1, h = 3.9, far = b.P.tracks[0] - d * 2.3;
  b.light([[b.at(q, { r: .62 }), 3.1, 2.0, .02], [b.at(q, { w: .75 }), 2.95, 1.5, .03]], { amb: [.032, .032, .031], room: [.04, .15, .14], high: h });
  await b.floor({ main: PLANK, edge: .4, grooves: [], guide: [1.15, 1.72], guideFin: RIBS, edgeFin: { kind: 'stone', color: '#a5a49b', joint: '#77766f', gloss: .5, size: [120, 60] } }); await b.track({ bed: 'slab', mids: false, out: 1 });
  await b.ceiling(h, SOFFIT, { x0: Math.min(far, q.x0, q.x1), x1: Math.max(far, q.x0, q.x1), beams: { every: 4, h: .36, w: .5, f: SOFFIT } }); await b.wall(far, [[-1.4, h, 'soot']], d);
  const steel = (e, i) => { e.layers([[0, 2.9, BLACK]]); if (i % 3 === 0) e.poster(1.2, .4, 1.25, 1.75, i); else if (i % 3 === 1) e.fire(.7).help(2.2); else e.plan(.6, .8, 1.3, .95); }, seat = e => { e.layers([[0, 2.9, BLACK]]).box(.3, e.w - .3, .36, .46, .1, .66, { kind: 'stone', color: '#a9a9a3', joint: '#a9a9a3', gloss: .4, size: [400, 400] }).sits(.6, e.w - .6, .4, .46); for (const u of [.8, e.w - .8]) e.box(u - .04, u + .04, 0, .36, .2, .56, 'black', 'yY'); };
  await b.bays(q, [[5, steel], [4, seat], [3, e => e.layers([[0, 2.9, RAW]])]]); await b.wall(b.at(q, { w: 0 }), [[2.9, h, RAW]], -d); await b.band(q, { y: 2.42, h: .4, d: .14, tilt: .04, top: .05, color: '#17181a', lit: .3 });
  await screen(b.S, b.P, b.lamp, rim + d * .02, -d, '#b4b8b6'); await b.room(s => { const p = b.fin({ kind: 'panel', color: '#b9bcba', joint: '#868988', gloss: .4, size: [300, 60] }), r = b.fin({ kind: 'panel', color: '#4f3d34', joint: '#2a201b', gloss: .4, size: [125, 90] }), x = [rim, rim + d * .3]; s.box(Math.min(...x), 2.62, -H, Math.max(...x), 3.06, H, p, 'zZ'); s.box(Math.min(...x), 3.06, -H, Math.max(...x), h, H, r, 'yYzZ'); });
  const free = z => !b.cut.some(c => c.side === d && z > c.z0 - .6 && z < c.z1 + .6), Z = []; for (let z = -H + 4; z < H; z += 8) if (free(z)) Z.push(z); const X = b.at(q, { w: .42 }); await b.room(s => { const c = b.fin({ kind: 'concrete', color: '#8f8a7e', size: [0, 0], gloss: .1 }); for (const z of Z) s.rod([X, 0, z], [X, h, z], .3, c, 20); }); for (const z of Z) b.block(X - .28, z - .28, X + .28, z + .28);
  await b.lamps([[b.at(q, { r: .62 }), 3.1, .1], [b.at(q, { w: .75 }), 2.95, .1]], { piece: 2.4, tray: 'black', posts: 4 }); await b.pipes([[b.at(q, { r: 1.7 }), 3.4, .16, 'dull', 5], [b.at(q, { r: 2.2 }), 3.45, .06, 'iron']]); await b.ends({ f: RAW, top: h + .1, mouth: 3.4, over: 'soot' }); await b.signs({ y: 2.6 });
}

async function eight(b) {
  const H = b.half, S = b.sides, bells = S.map(q => b.at(q, { r: 1.9 })); b.light([...bells.map(x => [x, 3.75, -2.9, .1]), ...S.map(q => [b.at(q, { w: .4 }), 2.5, .5, .02])], { amb: [.1, .102, .104], room: [.2, .22, .2], high: 4.5 });
  await b.floor({ main: TILE, edge: .62, grooves: [.3, .4], guide: [1.45, 1.86], guideFin: RIBS, edgeFin: { kind: 'stone', color: '#b3b1aa', joint: '#7e7c76', gloss: .6, size: [60, 90], gap: .25 } }); await b.track({ bed: 'slab', out: 1 }); await b.ceiling(4.5, { kind: 'concrete', color: '#6b6d6e', size: [240, 120], gloss: .1 }, { beams: { every: 5, h: .3, w: .35, f: { kind: 'concrete', color: '#5b5d5e', size: [0, 0] } } });
  const wall = e => e.layers([[0, .85, GREY], [.85, 2.35, GLASS], [2.35, 4.5, FAIR]]), seat = e => { wall(e); e.box(.4, e.w - .4, .42, .46, .12, .56, 'dull').box(.4, e.w - .4, .5, .86, .08, .11, 'dull').sits(.7, e.w - .7, .36, .46); for (const u of [.8, e.w - .8]) e.box(u - .03, u + .03, 0, .42, .2, .48, 'iron', 'yY'); }, ad = (e, i) => { wall(e); if (i % 2) e.poster(1, .5, 1.25, 1.75, i); else e.plan(.6, .95, 1.2, .9).fire(3); };
  for (const q of S) { await b.bays(q, [[6, wall], [4.6, seat], [4.4, ad], [4.6, seat]]); await b.band(q, { y: 1.42, h: .34, d: .012, tilt: 0, top: 0, color: '#15171a', len: 6, lit: .25, logo: '' }); }
  const Z = []; for (let z = -H + 3; z < H; z += 5) Z.push(z); await b.room(s => { const k = b.fin('dull'), g = b.fin({ kind: 'glow', color: '#fff4e0', glow: 9 }); for (const x of bells) for (const z of Z) { s.rod([x, 4.5, z], [x, 4.06, z], .02, k, 5); s.rod([x, 4.06, z], [x, 3.78, z], .09, k, 12, .24); s.rod([x, 3.8, z], [x, 3.785, z], .2, g, 12, .2, true); } });
  await b.pipes(S.flatMap(q => [[b.at(q, { r: .7 }), 4.0, .05, 'zinc'], [b.at(q, { w: 1.1 }), 4.05, .16, 'dull', 6]])); await b.wire({ y: 4.05, arm: .5, r: .05 }); await b.ends({ f: FAIR, top: 4.7, mouth: 4, over: 'soot' }); await b.signs({ y: 2.75 });
}
export const platform = clone((b, part) => (/^L8/.test(part.line) ? eight : nine)(b));

/** In the underpass: the orange square with the white band of the railway, three metres high on the concrete, and its three letters. */
const railway = (k, { w, y }, fin) => {
  const o = fin({ kind: 'paint', color: '#e2761b', gloss: .3 }), s = fin({ kind: 'paint', color: '#f1f0ec', gloss: .3 }), g = fin({ kind: 'paint', color: '#4a4c4e', gloss: .3 }), x = -w / 2, at = (u0, h0, u1, h1, f, d) => k.box(x, y + h0, -9 - u1, x + d, y + h1, -9 - u0, f, 'x'); at(0, .1, 3, 3.1, o, .012);
  const ribbon = P => { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * .11, (b[0] - a[0]) / L * .11], e = [(b[0] - a[0]) / L * .05, (b[1] - a[1]) / L * .05], q = (p, m, t) => [x + .02, y + p[1] + n[1] * m + e[1] * t, -9 - p[0] - n[0] * m - e[0] * t]; k.quad(q(a, -1, -1), q(b, -1, 1), q(b, 1, 1), q(a, 1, -1), s); } };
  ribbon([[2.14, 1.86], [1.66, 1.42], [1.66, .8], [2.06, .62], [2.6, 1.44], [2.98, 1.44]]); ribbon([[2.6, 1.86], [2.08, 1.3], [2.08, 1.08]]); ribbon([[2.36, .62], [2.92, 1.12]]);
  for (const [u, L] of [[3.6, [[0, 0, .16, 1.1], [0, .94, .7, 1.1], [0, .5, .55, .66]]], [4.6, [[0, 0, .16, 1.1], [0, .94, .75, 1.1], [0, 0, .75, .16], [.59, 0, .75, .55], [.4, .42, .75, .56]]], [5.65, [[0, 0, .16, 1.1], [0, .94, .7, 1.1], [0, 0, .7, .16]]]]) for (const [a, h0, c, h1] of L) at(u + a, .7 + h0, u + c, .7 + h1, g, .015);
};
/** Brown bands cross the polished floor of the public passage and of the hall of the FGC beside it (November 2020). */
const belts = (k, d, fin) => { const f = fin({ kind: 'terrazzo', color: '#4b362b', joint: '#4b362b', gloss: 1.5, size: [300, 300], chip: .7 }), [x0, x1, l] = d.w ? [-d.w / 2, d.w / 2, d.l] : [d.x0, d.x1, d.Lh]; for (let z = -4; z > 1 - l; z -= 9) k.floor(x0, z - 1.1, x1, z, d.y + .003, f); };
export const dress = foyer({ fgc: { more: belts, over: fgcBoard([['L8', '#d2609c'], ['S3', '#3b8fc0'], ['S4', '#9a8a3a'], ['S8', '#5fb4c8'], ['S9', '#d0407a']]) }, muntanya: { beams: { f: SOFFIT, every: 2.4, h: .35, w: .3 } } });

/** Metres along the platforms of L9 towards the sea from their middle, and across them towards the FGC. */
const nineAt = (a, r) => [-3678.2 + a * .682 - r * .731, 3274.9 + a * .731 + r * .682];
const STAIRS = { wall: [{ from: 0, to: 3, ...RAW }], floor: PLANK, roof: SOFFIT, step: '#8f8e86' };
/** The underpass lies over the tracks of L9: the gates of the FGC open at its end, those of the metro in its side. Behind these two broad flights go down, one back under the other, to a hall along the upper platform; from either end of that hall one more flight leads on to the lower. */
export const halls = plan(S => { const [lower, upper] = [0, 1].sort((a, b) => S.parts[a].y - S.parts[b].y), towards = i => i ? -1 : 1; /* both platforms lie on the side of the FGC, right of the one track and left of the other */ return {
  look: STAIRS,
  rooms: {
    pas: { at: nineAt(2, -3), dir: 137, size: [10, 40], y: ['L8', 4.7], high: 3.3, door: 2.6, look: { wall: [{ from: 0, to: 4, ...FAIR }], floor: POLISHED, roof: LATHS }, more: (k, c, fin) => { railway(k, c, fin); belts(k, c, fin); }, light: { amb: [.05, .052, .054], room: [[.06, .06, .06], [.22, .22, .22], [.12, .12, .12]] } },
    fgc: { hall: true, ends: 'L8', at: [-3705, 3255] }, muntanya: { hall: true, at: nineAt(15.9, 16.4), dir: 47, y: ['L8', 4.7], port: 2.3 },
    repla: { at: nineAt(17.5, 35), dir: 227, size: [13, 5], y: [upper, 5.95], high: 3.2 }, fons: { at: nineAt(17, 9.6), dir: 227, size: [26, 7], y: [upper, 0], high: 3.7, look: { ...STAIRS, wall: [{ from: 0, to: 2.9, ...BLACK }, { from: 2.9, to: 4, ...RAW }] }, ads: true },
  },
  ways: [
    { from: 'fgc:right:-8', to: 'pas:back:0', w: 2, look: { wall: [{ from: 0, to: 3, ...GREY }], floor: TILE, roof: LATHS } }, { from: 'muntanya:far', to: 'pas:right:12', w: 1.3 },
    { from: 'muntanya', to: 'repla:back:3.5', w: 2.3, esc: 2, lead: .5 }, { from: 'repla:back:-3', to: 'fons:far:-3.5', w: 2.3, esc: 2, lead: .6 }, ...[8, 17, 26].map(a => ({ from: { part: upper, at: nineAt(a, 5.4), side: towards(upper) }, to: `fons:back:${17 - a}`, w: 1.9 })),
    ...[[-11, 'right'], [45, 'left']].map(([a, side]) => ({ from: `fons:${side}:0`, to: { part: lower, at: nineAt(a, 5.4), side: towards(lower) }, w: 1.6, esc: true, via: [nineAt(a, 9.6)] })),
  ],
}; });
