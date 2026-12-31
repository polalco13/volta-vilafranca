// Trinitat Nova: L3 at the bottom, a broad grey hall with a long white bench like folded cloth; three flights of escalators above one another lead up to L4 and the little driverless L11, which share one island: one stands on its left hand, the other on its right behind glass.
import { clone } from './clones/platform.js'; import { DIM } from './clones/halls.js'; import { foyer, paint } from './clones/foyer.js'; import { plan, across } from './clones/x.js'; import { screen } from '../kit/screen.js'; import { T } from '../timetable.js';
const GREY = { kind: 'terrazzo', color: '#7d7f80', joint: '#6a6c6d', gloss: 1.7, size: [90, 60], gap: .1 }, CREAM = { kind: 'stone', color: '#cfc8b8', joint: '#8d8778', gloss: .7, size: [60, 60], gap: .2 }, GUIDE = { kind: 'stone', color: '#cfc8b8', joint: '#47443c', gloss: .5, size: [8, 40], gap: 1.1 }, BLACK = { kind: 'granite', color: '#26282c', joint: '#15171a', gloss: 1.8, size: [60, 60], gap: .12 }, NIGHT = { kind: 'paint', color: '#141517', gloss: .25 };

async function l3(b) {
  const H = b.half, F = across(b), T = b.P.tracks; b.light([[0, 3.25, -2, .04], [-3.1, 3.25, -1.8, .04], [3.1, 3.25, -1.8, .04], ...F.map(q => [b.at(q, { w: .4 }), 3.05, .7, .04])], { amb: [.05, .05, .052], room: [.03, .2, .09], high: 5.4, box: [T[0] - 2.6, b.P.y, -H, T[1] + 2.6, b.P.y + 5.4, H] });
  await b.floor({ main: GREY, edge: .62, grooves: [.2, .34], guide: [1.35, 1.8], edgeFin: CREAM, guideFin: GUIDE }); await b.track({ bed: 'slab', mids: false, out: 1.1 }); await b.ceiling(5.4, NIGHT, { x0: T[0] - 2.6, x1: T[1] + 2.6, beams: { every: 4, h: .6, w: .3, f: NIGHT } });
  for (const q of F) { await b.bays(q, [[2 * H, e => e.layers([[-1.4, .1, 'soot'], [.1, 3.4, { kind: 'panel', color: '#5d5f60', joint: '#2b2c2d', gloss: .4, size: [600, 18], gap: .8 }], [3.4, 5.4, NIGHT]])]]); await b.band(q, { y: 2.35, h: .42, d: .3, tilt: .14, top: .3, color: '#3f9f38', lit: .34 }); await b.lamps([[b.at(q, { w: .42 }), 3.12, .07]], { tray: 'black', rod: false }); }
  const wave = Array.from({ length: 29 }, (_, i) => -12 + i), Z = [-H * .5, H * .5]; await b.room(s => { const w = b.fin({ kind: 'paint', color: '#e2e0da', gloss: .55 }); for (const m of Z) for (let i = 1; i < wave.length; i++) { const [a, c] = [wave[i - 1] * .75, wave[i] * .75], g = u => Math.sin(u * 2.1) * .09, x = (u, d) => d * (.42 + g(u)); s.quad([x(a, -1), .46 + g(a) * .5, m + c * 1.0], [x(a, 1), .46 + g(a) * .5, m + c], [x(a, 1), .46 + g(a) * .5, m + a], [x(a, -1), .46 + g(a) * .5, m + a], w); for (const d of [-1, 1]) { const p = [[x(a, d), 0, m + a], [x(c, d), 0, m + c], [x(c, d), .46 + g(a) * .5, m + c], [x(a, d), .46 + g(a) * .5, m + a]]; if (d > 0) p.reverse(); s.quad(...p, w); } } });
  for (const m of Z) { b.block(-.5, m - 9, .5, m + 12, .5); for (let u = -8; u < 11.5; u += .8) for (const d of [-1, 1]) b.seat(d * .24, m + u, d * Math.PI / 2, .47); }
  await b.lamps([[0, 3.28, .12], [-3.1, 3.28, .12], [3.1, 3.28, .12]], { tray: 'zinc', posts: 4 }); await b.pipes([[-1.5, 4.3, .18, 'dull', 2.4], [1.6, 4.4, .12, 'tray']]); await b.bars([[-3.3, 3.3, 3.45, .1, .08]], 4, 'zinc'); await b.wire({ y: 4.2, every: 8, arm: .4, r: .05 }); await b.ends({ f: { kind: 'panel', color: '#5d5f60', joint: '#2b2c2d', gloss: .4, size: [600, 18] }, top: 5.5, mouth: 3.8, over: NIGHT }); await b.signs({ y: 2.7 });
}

const BRICK = { kind: 'tile', color: '#767573', joint: '#4b4a49', gloss: .12, size: [40, 20], gap: .6, bond: true };
async function l4(b) {
  const H = b.half, T = b.P.tracks, F = across(b), i = b.P.strips[0];
  b.light([[i.x0 + .9, 3.1, -1.8, .04], [i.x1 - .9, 3.1, -1.8, .04], ...F.map(q => [b.at(q, { w: .4 }), 3.0, .6, .06])], { amb: [.036, .036, .038], room: [.03, .13, .05], high: 4.4, box: [T[0] - 2.6, b.P.y, -H, T[1] + 2.6, b.P.y + 4.4, H] });
  await b.floor({ main: BLACK, edge: .58, grooves: [.2, .32], guide: [1.2, 1.6], edgeFin: CREAM, guideFin: GUIDE }); await b.track({ bed: 'slab', mids: false, out: 1.1 }); await b.ceiling(4.4, NIGHT, { x0: T[0] - 2.6, x1: T[1] + 2.6, beams: { every: 4, h: .5, w: .3, f: NIGHT } });
  for (const q of F) { await b.bays(q, [[2 * H, e => e.layers([[-1.4, 0, 'soot'], [0, 4.4, BRICK]])]]); await b.band(q, { y: 2.35, h: .36, d: .24, tilt: .12, top: .26, color: '#eda50c', ink: '#15130c', lit: .34 }); await b.lamps([[b.at(q, { w: .36 }), 3.02, .06]], { tray: 'black', rod: false }); }
  const m = (i.x0 + i.x1) / 2, Z = []; for (let z = -H + 6; z < H - 3; z += 8) if (Math.abs(z) > 21) Z.push(z); await b.room(s => { const c = b.fin({ kind: 'metal', color: '#7f7f7b', gloss: .5 }), w = b.fin({ kind: 'stone', color: '#d3cdbf', joint: '#d3cdbf', gloss: .5, size: [400, 400] }); for (const z of Z) { s.rod([m, 0, z], [m, 4.4, z], .175, c, 18); s.box(m - .45, .3, z + .6, m + .45, .44, z + 5.2, w); s.box(m - .3, 0, z + .8, m + .3, .3, z + 5, b.fin('black'), 'yY'); } }); for (const z of Z) { b.block(m - .5, z - .2, m + .5, z + 5.2, .5); for (let u = 1; u < 5; u += .8) for (const d of [-1, 1]) b.seat(m + d * .24, z + u, d * Math.PI / 2, .45); }
  await b.lamps([[i.x0 + .9, 3.12, .1], [i.x1 - .9, 3.12, .1]], { tray: 'zinc', posts: 4 }); await b.pipes([[m - .9, 3.8, .16, 'dull', 2.4], [m + .8, 3.9, .1, 'tray']]); await b.wire({ y: 3.75, every: 8, arm: .35, r: .045 }); await b.ends({ f: BRICK, top: 4.5, mouth: 3.6, over: NIGHT }); await b.signs({ y: 2.55, way: [-.72, .7], screen: [-.55, .55] });
  // two cars long, behind glass: the end of L11
  const eleven = b.P.V.A.stop.id.includes('1136') === (b.xA > 0) ? 1 : -1, line = LINE('L11'), P = { ...b.P, half: 20, V: { ...b.P.V, line } }; await screen(b.S, P, b.lamp, eleven > 0 ? i.x1 - .02 : i.x0 + .02, eleven, '#b9bbb8');
  await b.room(s => { const st = b.fin('steel'), w = b.fin({ kind: 'paint', color: '#cfd0cc', gloss: .4 }), x = eleven > 0 ? i.x1 : i.x0; for (const z of [-20, 20]) s.box(Math.min(x, x - eleven * .3), 0, z - .06, Math.max(x, x - eleven * .3), 2.9, z + .06, st); s.box(Math.min(x, x - eleven * .5), 2.62, -20, Math.max(x, x - eleven * .5), 3.0, 20, w); const g = b.fin({ kind: 'paint', color: '#78be20', gloss: .5 }); s.box(Math.min(x - eleven * .5, x - eleven * .52), 2.66, -19.5, Math.max(x - eleven * .5, x - eleven * .52), 2.96, 19.5, g); });
}
const LINE = id => T.lines.find(l => l.id === id);
const drawn = clone((b, part) => (part.line === 'L3' ? l3 : l4)(b));
/** Two lines share the island of L4: its name bands and signs are those of L4. */
export const platform = (S, part, V, sheet, zone) => drawn(S, part, part.line === 'L4' ? { ...V, line: LINE('L4') } : V, sheet, zone);
export function facts(f) {
  const [a, b] = f.parts; f.parts = [a, { ...b, lines: ['L11'], columns: null, platform: [5.8], high: 4.4 }]; a.high = 5.4;
  for (const h of f.halls) Object.assign(h, { light: DIM, ceiling: { kind: 'slats', color: '#9a9c9d', gloss: .5, size: [10, 14] }, floor: h.id === 'aiguablava' ? BLACK : GREY, wall: [{ from: 0, to: 3, kind: 'panel', color: '#5d6061', joint: '#2b2c2d', gloss: .55, size: [240, 90], gap: .4 }] }, {
    pedrosa: { gates: 5, gateAt: .5, office: 'no', floor: BLACK, ceiling: { kind: 'slats', color: '#4b4c4d', gloss: .35, size: [14, 14] }, wall: [{ from: 0, to: 3, kind: 'panel', color: '#bdbdb8', joint: '#77777a', gloss: .4, size: [120, 280], gap: .3 }] },
    aiguablava: { rise: 19.45, gates: 4, gateAt: .4, ceiling: { kind: 'paint', color: '#1d1e1f', gloss: .3 }, wall: [{ from: 0, to: 3, kind: 'tile', color: '#c0bbad', joint: '#847f72', gloss: .55, size: [20, 10], gap: .3, bond: true }] },
    palamos: { gates: 6, ceiling: { kind: 'slats', color: '#6d6b63', gloss: .5, size: [5, 5] }, wall: [{ from: 0, to: 3, kind: 'concrete', color: '#8d8f8c', size: [0, 0] }] } }[h.id]);
}
/** By Pedrosa a bright green frame and lamps across the hall, by Palamós glass from the park between posts of black steel (2020). */
export const dress = foyer({ pedrosa: { more: (k, d, fin) => { const f = fin(paint('#55a51e', .5)), z = d.gz - 1.1, x = d.x1; k.box(x - .16, d.y, z - 2.6, x, d.y + 2.5, z - 2.2, f, 'yX').box(x - .16, d.y, z - .4, x, d.y + 2.5, z, f, 'yX').box(x - .16, d.y + 2.15, z - 2.2, x, d.y + 2.5, z - .4, f, 'X'); } }, palamos: { bands: [[2.72, 2.84, paint('#17181a', .5), .06]], more: (k, d, fin) => { const g = fin({ kind: 'glow', color: '#dfeaf2', glow: 1.6 }); for (const x of [d.x0 + .03, d.x1 - .03]) for (let z = -5.6; z > 1 - d.Lh; z -= 1.5) { const p = [[x, d.y + .9, z], [x, d.y + .9, z - 1.4], [x, d.y + 2.7, z - 1.4], [x, d.y + 2.7, z]]; if (x < 0) p.reverse(); k.quad(...p, g); } } } });

/** Along and across the well between L3 and the hall of Pedrosa, in metres from its middle. */
const O = [1130, -6961], U = [.9241, .3822], at = (u, v) => [O[0] + u * U[0] - v * U[1], O[1] + u * U[1] + v * U[0]], DIR = 112.5, E3 = [1227.2, -6915.2], east = (u, v) => [E3[0] + u * .9245 - v * .3811, E3[1] + u * .3811 + v * .9245];
const LIT = { wall: [{ from: 0, to: 1, kind: 'panel', color: '#3a3c3e', joint: '#1a1b1c', gloss: .7, size: [240, 100] }, { from: 1, to: 3, kind: 'panel', color: '#e3e8ea', joint: '#5a5d5f', gloss: .8, size: [240, 100], gap: .5 }], floor: BLACK, roof: { kind: 'panel', color: '#3b3c3d', joint: '#1d1e1f', gloss: .35, size: [120, 120] }, step: '#8d8f90' };
/** All three doors stand level with the street, two of them in a slope: no step between door and gates (photographs of November 2020). */
export const halls = plan({
  look: LIT,
  rooms: {
    aiguablava: { hall: true, ends: 'L4', at: [1000, -6855] }, pedrosa: { hall: true, at: [1098.6, -6933.2], dir: 151.5, y: { sea: 73.37 } }, palamos: { hall: true, at: east(-26.4, 6), dir: 292.4, y: { sea: 68.87 } },
    r1: { at: at(-16.6, -2.8), dir: DIR, size: [11.6, 4.2], y: ['L3', 8.5], high: 3.2 }, r2: { at: at(14.6, -.1), dir: DIR, size: [17, 4.6], y: ['L3', 17], high: 3.2 }, ped: { at: [1094.6, -6941], dir: 151.5, size: [9, 7], y: { sea: 73.37 }, high: 3 },
    p1: { at: east(16.2, 3), dir: DIR, size: [11.6, 4.4], y: ['L3', 7.5], high: 3.2 }, p2: { at: east(-3, 6), dir: DIR, size: [6, 3.6], y: ['L3', 15], high: 3 },
  },
  ways: [
    { from: { part: 'L3', at: [1134.8, -6953.3], end: true }, to: 'r1:far:2.7', w: 2.4, esc: 2, lead: .5 }, { from: 'r1:far:-2.7', to: 'r2:back:-5.4', w: 2.4, esc: 2, lead: .3 }, { from: 'r2:back:5.5', to: 'ped:left:0', w: 2.4, esc: 2, lead: .3, via: [[...at(-13, 5.5), 8.5], [1108.6, -6957.4, 8.5]] },
    { from: 'ped:far', to: 'pedrosa', w: 1.5 }, { from: { part: 'L4', at: [1071.2, -6941.7], end: true }, to: 'ped:back:0', w: 1.9, esc: true, via: [[1080.8, -6952.4, 4], [1086.5, -6948.2, 4]] },
    { from: { part: 'L3', at: E3, end: true }, to: 'p1:back:-3', w: 2.4, esc: 2, lead: .3 }, { from: 'p1:back:3', to: 'p2:far:0', w: 2.4, esc: 2, lead: .3 }, { from: 'p2:back', to: 'palamos', w: 1.9, esc: true, lead: .3 },
  ],
});
