// Vall d'Hebron: L5 lies 40 m down, an island of polished black stone between two curved walls of dark ribs; one comes down to it by a shaft of steel and green stone in five flights that passes L3 on its way, or from the side of the sea by a long sloping gallery.
import { clone } from './clones/platform.js'; import { foyer } from './clones/foyer.js'; import { plan, across } from './clones/x.js';
const COAL = { kind: 'granite', color: '#2b2f30', joint: '#161919', gloss: 1.85, size: [60, 60], gap: .12 }, CREAM = { kind: 'stone', color: '#cdc6b5', joint: '#8f8978', gloss: .75, size: [60, 60], gap: .2 }, GUIDE = { kind: 'stone', color: '#cdc6b5', joint: '#45423a', gloss: .5, size: [8, 40], gap: 1.1 }, NIGHT = { kind: 'paint', color: '#121314', gloss: .25 }, GREEN = { kind: 'marble', color: '#454c42', joint: '#20241f', gloss: .3, size: [90, 45], gap: .4 }, STEEL = { kind: 'metal', color: '#8f9493', gloss: .7 };

async function l3(b) {
  const S = b.sides; b.light([...S.map(q => [b.at(q, { r: .45 }), 2.98, -1.8, .06]), ...S.map(q => [b.at(q, { w: .5 }), 2.9, -1.4, .06])], { amb: [.03, .03, .03], room: [.02, .15, .05], high: 4.2 });
  await b.floor({ main: COAL, edge: .6, grooves: [], guide: [1.45, 1.85], edgeFin: CREAM, guideFin: GUIDE }); await b.track({ bed: 'slab', mids: false }); await b.ceiling(4.2, { kind: 'panel', color: '#2a2826', joint: '#100f0e', gloss: .15, size: [120, 120] }, { beams: { every: 6, h: .35, w: .5, f: NIGHT } });
  const STONE = { kind: 'marble', color: '#7d7566', joint: '#4c473d', gloss: .55, size: [120, 60], gap: .25 }, WHITE = { kind: 'stone', color: '#d2ccbd', joint: '#d2ccbd', gloss: .55, size: [400, 400] }, plain = (e, i) => { e.layers([[0, 2.25, STONE]]); if (i % 3 === 0) e.poster(1.2, .32, 1.25, 1.7, i, { d: .1 }).fire(3.4); else if (i % 3 === 1) e.plan(.7, .75).help(3.4); else e.vend(.8).bag(2.4); }, bench = e => { e.layers([[0, 2.25, STONE]]).box(.6, e.w - .6, 0, .44, .16, .66, WHITE, 'y').sits(.8, e.w - .8, .42, .45); };
  for (const q of S) { await b.bays(q, [[5, plain], [5.4, bench]]); await b.wall(b.at(q, { w: 0 }), [[2.25, 4.2, NIGHT]], -q.wall, { k: .35 }); await b.band(q, { y: 2.26, h: .36, d: .14, tilt: .2, top: .24, color: '#3f9f38', lit: .32 }); }
  await b.lamps(S.map(q => [b.at(q, { r: .45 }), 2.98, .1]), { tray: 'tray', posts: 3 }); await b.lamps(S.map(q => [b.at(q, { w: .5 }), 2.94, .08]), { tray: 'black', rod: false }); await b.wire({ y: 3.7, every: 7, arm: .35, r: .045 }); await b.ends({ f: STONE, top: 4.3, mouth: 3.5 }); await b.signs({ y: 2.44, x: 1.7 });
}

async function l5(b) {
  const H = b.half, F = across(b, 1.4, 1.3), T = b.P.tracks, w = T[1] + 2.7; b.light([[-1.9, 3.5, -1.9, .04], [1.9, 3.5, -1.9, .04], ...F.map(q => [b.at(q, { w: .75 }), 3.1, .5, .04])], { amb: [.03, .03, .032], room: [.02, .12, .06], high: 6.4, box: [-w, b.P.y, -H, w, b.P.y + 6.4, H] });
  await b.floor({ main: COAL, edge: .62, grooves: [.2, .34], guide: [1.2, 1.6], edgeFin: CREAM, guideFin: GUIDE }); await b.track({ bed: 'slab', mids: false, out: 1.2 });
  const RIB = { kind: 'slats', color: '#2c2d2d', gloss: .45, size: [22, 30] }; await b.vault({ x0: -w - .3, x1: w + .3, spring: 1.4, top: 6.4, pow: 2.1, f: RIB, n: 30 }); await b.arches({ x0: -w - .3, x1: w + .3, spring: 1.4, top: 6.4, pow: 2.1, every: 5, w: .22, deep: .16, f: { kind: 'paint', color: '#1b1c1c', gloss: .4 } });
  for (const q of F) { await b.wall(b.at(q, { w: -.1 }), [[-1.4, 1.5, RIB]], -q.wall); await b.band(q, { y: 2.4, h: .4, d: .72, tilt: .14, top: .26, color: '#1f63b8', lit: .34 }); }
  const Z = [-30, -12, 8, 26]; await b.room(s => { const st = b.fin(STEEL), g = b.fin('steel'), k = b.fin('black'), y = b.fin('yellow'), l = b.fin({ kind: 'glow', color: '#eaf3ff', glow: 1.4 }); for (const z of Z) { for (const d of [-.42, .42]) s.box(d - .24, .42, z - 3, d + .24, .47, z + 3, st); s.rod([0, .95, z - 3], [0, .95, z + 3], .045, g, 10); for (const u of [-2.6, 0, 2.6]) { s.box(-.5, .34, z + u - .05, .5, .42, z + u + .05, k); s.rod([0, 0, z + u], [0, .95, z + u], .04, g, 8); } s.box(-.42, 0, z + 5.4, .42, 2.3, z + 6.3, st, 'y'); for (const [a, c] of [[z + 5.38, -1], [z + 6.32, 1]]) s.box(-.32, .7, Math.min(a, a + c * .01), .32, 2.0, Math.max(a, a + c * .01), l); s.box(-.13, 0, z + 6.6, .13, 2.3, z + 6.86, y, 'y'); } });
  for (const z of Z) { b.block(-.68, z - 3, .68, z + 3, .6); b.block(-.45, z + 5.4, .45, z + 6.9); for (let u = -2.6; u < 2.8; u += .75) for (const d of [-1, 1]) b.seat(d * .42, z + u, d * Math.PI / 2, .47); }
  await b.lamps([[-1.9, 3.5, .1], [1.9, 3.5, .1]], { tray: 'zinc', posts: 5 }); await b.bars([[-w + .4, w - .4, 4.3, .08, .06]], 5, NIGHT); await b.wire({ y: 4.15, every: 10, arm: .4, r: .05 }); await b.ends({ f: STEEL, top: 6.5, mouth: 3.9, over: NIGHT }); await b.signs({ y: 2.7 });
}
export const platform = clone((b, part) => (part.line === 'L3' ? l3 : l5)(b));

const PLATE = { kind: 'panel', color: '#4c5051', joint: '#26292a', gloss: .3, size: [120, 60], gap: .4 }, DEEP = { amb: [.05, .051, .052], room: [[.05, .05, .05], [.18, .19, .18], [.06, .06, .06]] };
export function facts(f) { const [a, b] = f.parts; a.high = 4.2; b.high = 6.4; for (const h of f.halls) Object.assign(h, { light: DEEP, ceiling: PLATE, floor: COAL, wide: 14, wall: [{ from: 0, to: 3, ...PEBBLE }], passage: { wall: [{ from: 0, to: 3, kind: 'panel', color: '#6d6f6e', joint: '#3b3d3c', gloss: .25, size: [240, 60], gap: .3 }] }, ...(h.id === 'muntanya' && { machines: 3 }) }); }
/** Slabs of a coarse conglomerate, grey and olive, polished flat (2020). */
const PEBBLE = { kind: 'terrazzo', color: '#6d7066', joint: '#41453d', gloss: .45, size: [90, 45], gap: .3, chip: 6 };
/** The red wall of the ticket machines, and thin lines of light that lie at random in the ceiling. */
const lines = (k, d, fin) => { const l = fin({ kind: 'glow', color: '#f4f8ff', glow: 7 }); let a = 5; const r = () => (a = (a * 16807 + 3) % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) { const x = d.x0 + 1.5 + r() * (d.x1 - d.x0 - 3), z = -1.5 - r() * (d.Lh - 3), g = r() * 3.1, c = Math.cos(g) * 1.1, s = Math.sin(g) * 1.1, n = [-Math.sin(g) * .035, Math.cos(g) * .035]; const q = [[x - c - n[0], z - s - n[1]], [x + c - n[0], z + s - n[1]], [x + c + n[0], z + s + n[1]], [x - c + n[0], z - s + n[1]]].map(p => [Math.max(d.x0 + .1, Math.min(d.x1 - .1, p[0])), d.y + d.hh - .012, Math.max(.1 - d.Lh, Math.min(-.1, p[1]))]); k.quad(...q, l); } };
export const dress = foyer({ '*': { more: lines, blocks: [{ at: [11.6, 6.1], size: [1.7, 1.2], f: { ...STEEL, color: '#a3a6a4', joint: '#4a4d4c', size: [170, 90] } }] }, muntanya: { more: lines, stands: [['guide', 'free', [11.6, 6.71, Math.PI]]] } });

/** u metres along L5 from its mountain end towards the sea, v to the right of that. */
const O = [-2338.7, -4232.7], at = (u, v) => [O[0] + u * .9416 - v * .337, O[1] + u * .337 + v * .9416], DIR = 109.7, level = h => ['L5', h], LAND = { size: [10.8, 4], dir: DIR, high: 3.2 }, FLIGHT = { w: 2.5, esc: 2, lead: .3 };
export const halls = plan({
  look: { wall: [{ from: 0, to: 3, ...GREEN }], floor: COAL, roof: PLATE, step: '#3a3e3f' },
  rooms: {
    p0: { ...LAND, at: at(-20, 0), y: level(5.2) }, e1: { ...LAND, at: at(-3, 0), y: level(12) }, w2: { ...LAND, at: at(-20, 0), y: level(18.75) }, e3: { ...LAND, at: at(-3, 0), y: ['L3', 0] }, w4: { ...LAND, at: at(-20, 0), y: level(31.5) }, e5: { ...LAND, at: at(-3, 0), y: level(37.4) },
    muntanya: { hall: true, at: at(1.6, 0), dir: DIR, y: level(37.4), port: 1.5 },
    q0: { at: at(103.4, 5), dir: DIR, size: [18, 4.4], y: level(5.2), high: 3.2 }, m1: { at: at(53.4, 14.4), dir: DIR, size: [9.6, 5], y: ['L3', 0], high: 3 }, mar: { hall: true, at: at(84.8, 17), dir: DIR, y: { sea: 160.07 }, hand: 'right' } /* level with the pavement under the ring road */,
  },
  ways: [
    { from: { part: 'L5', at: O, end: true }, to: 'p0:far:2.7', w: 1.9, esc: true, lead: .4, via: [[...at(-10.4, .4), 5.2], [...at(-14.5, 2.7), 5.2]] },
    { from: 'p0:far:-2.7', to: 'e1:back:-2.7', ...FLIGHT }, { from: 'e1:back:2.7', to: 'w2:far:2.7', ...FLIGHT }, { from: 'w2:far:-2.7', to: 'e3:back:-2.7', ...FLIGHT }, { from: 'e3:back:2.7', to: 'w4:far:2.7', ...FLIGHT }, { from: 'w4:far:-2.7', to: 'e5:back:-2.7', ...FLIGHT }, { from: 'e5:far', to: 'muntanya', w: 1.5 },
    { from: 'e3:far:0', to: { part: 'L3', at: [-2307.2, -4230.1], side: -1 }, w: 1.7 },
    { from: { part: 'L5', at: at(91, 0), end: true }, to: 'q0:back:-5', w: 1.9, esc: true, lead: .3 }, { from: 'q0:back:6', to: 'm1:far:-2.6', w: 2.4, esc: 2, lead: .4 }, { from: 'm1:back:0', to: { part: 'L3', at: [-2302.4, -4204], side: 1 }, w: 1.6 }, { from: 'm1:far', to: 'mar', w: 1.5, esc: true, lead: .4 },
  ],
});
