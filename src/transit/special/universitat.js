// Universitat: L1 in signal red over a floor like black glass, one direction above the other; L2 two tubes of dented metal between pale stone and flaking plaster; one very large hall of grey terrazzo.
import { clone } from './clones/platform.js'; import { shell } from './clones/panels.js'; import { DIM } from './clones/halls.js'; import { foyer, garden, paint } from './clones/foyer.js'; import { plan, pierce } from './clones/x.js';
const RED = { kind: 'panel', color: '#a31522', joint: '#5e0c14', gloss: .75, size: [120, 195], gap: .3 }, WHITE = { kind: 'paint', color: '#dcdbd6', gloss: .55 }, BLOCK = { kind: 'stone', color: '#a7a6a1', joint: '#4b4a47', gloss: .6, size: [120, 45], gap: .3, bond: true }, EDGE = { kind: 'stone', color: '#d2cbba', joint: '#8b867a', gloss: 1, size: [60, 75], gap: .2 }, GUIDE = { kind: 'stone', color: '#cfc7b4', joint: '#4a463d', gloss: .6, size: [7.4, 40], gap: 1 };
const HALL = { floor: { kind: 'terrazzo', color: '#6c6c69', joint: '#565653', gloss: 1.7, size: [120, 120], gap: .1 }, wall: [{ from: 0, to: 3, kind: 'stone', color: '#bdb8aa', joint: '#6b675d', gloss: .4, size: [90, 45], bond: true }], roof: { kind: 'paint', color: '#1b1b1b', gloss: .35 }, step: '#6f6e69' };
/** Track 2 of L1 lies on the level of the hall and next to it, track 1 a storey lower on the same side; the platforms of L2 stand back to back between its two tubes. Two rows of gates lead into the one great hall, thirteen towards Pelai, six towards the square and Ronda de Sant Antoni (2020). The lift of the square comes down to its hall without a step, as TMB says; the map has it a few metres off, over the trains. */
export function facts(f) {
  Object.assign(f.parts[0], { high: 3.95, sides: [1, -1] }); Object.assign(f.parts[1], { high: 3.95, layout: 'inner', platform: [2.4, 2.4] }); const gran = f.halls[0];
  f.halls = [['pelai', ['E.12501', 'E.12502'], 13, { wide: 17, long: 22, gateAt: .7, things: ['screen', 'info', 'plan', 'bin'] }], ['placa', ['E.21201', 'E.1021201', 'E.21211'], 6, { apart: true, wide: 11, long: 12.5, gateAt: .3, machines: 3 }]].map(([id, entrances, gates, o]) => ({ ...gran, things: ['screen', 'advert', 'info', 'plan', 'advert', 'bin'], ...o, id, entrances, gates, clear: true, light: DIM, ceiling: HALL.roof, floor: HALL.floor, wall: HALL.wall }));
}
async function red(b) {
  const q = b.sides[0], H = b.half, rim = b.at(q, { r: .95 }), w = b.at(q, { w: 0 }), s = q.wall; b.light([[rim, 2.98, -2.3, .05], [b.at(q, { w: .4 }), 2.86, -1.15, .05], [rim, 2.98, .16, .05], [b.at(q, { w: .9 }), 2.4, .22, .05]], { amb: [.028, .027, .027], room: [.012, .13, .02], high: 3.9 });
  await b.floor({ main: { kind: 'stone', color: '#121417', joint: '#040405', gloss: 1.95, size: [40, 40], gap: .14 }, edge: .78, grooves: [.30, .40, .66], guide: [2.1, 2.55], edgeFin: EDGE, guideFin: GUIDE, lip: .3 }); await b.track({ mids: false, pit: { kind: 'bed', color: '#26221e' } }); await b.ceiling(3.9, 'black');
  const plate = (n, f, off) => b.room(k => { const id = b.fin(f), a = b.at(q, { r: .15 }), c = b.at(q, { w: 0 }); for (let z = -H + .6 + off; z < H; z += n) k.box(Math.min(a, c), 3.28, z - .03, Math.max(a, c), 3.62, z + .03, id); }); await plate(1.5, { kind: 'paint', color: '#1f1f20', gloss: .3 }, 0);
  await b.room(k => { const id = b.fin({ kind: 'paint', color: '#c21f2e', gloss: .5 }), a = b.at(q, { r: .15 }), c = b.at(q, { w: 0 }); for (const [z0, z1] of [[-H + 1, -H + 24], [H - 24, H - 1]]) for (let z = z0; z < z1; z += 1.5) k.box(Math.min(a, c), 3.12, z - .16, Math.max(a, c), 3.34, z + .16, id); });
  const far = b.P.tracks[0] - s * 2.35; await b.wall(far, [[-1.4, 3.9, { kind: 'soot', color: '#3a3a3a', gloss: .3, size: [250, 0] }]], s);
  const door = (e, i) => { const m = e.w / 2, d = -.8; e.face(0, m - 1.3, 0, 2.42, RED).face(m + 1.3, e.w, 0, 2.42, RED).face(m - 1.3, m + 1.3, 2.2, 2.42, RED).face(m - 1.3, m + 1.3, 0, 2.2, { kind: 'slats', color: '#a9abab', gloss: .6, size: [9, 14] }, d).cheek(m - 1.3, [[d, 0], [d, 2.2]], 0, RED, 1).cheek(m + 1.3, [[d, 0], [d, 2.2]], 0, RED, -1).box(m - 1.3, m + 1.3, -.02, .001, d, 0, EDGE, 'y').box(m - 1.3, m + 1.3, 2.16, 2.2, d, 0, RED, 'Y'); }, white = (e, i) => { e.face(0, e.w, 0, .12, 'dull').face(0, e.w, .12, 2.42, WHITE).box(.4, e.w - .6, .42, .48, 0, .46, { kind: 'paint', color: '#b3202b', gloss: .65 }).sits(.5, e.w - .7, .25, .48); if (i % 2) e.fire(e.w - .45, 1.5); }, info = (e, i) => { e.face(0, e.w, 0, 2.42, WHITE).plan(.5, .75, 1.8, 1.3).help(e.w - .6); }, redp = e => e.face(0, e.w, 0, 2.42, RED);
  await b.bays(q, [[5.4, door], [2.4, redp], [8, white], [8, white], [3.6, info], [2.4, redp], [5.4, door], [2.4, redp], [8, white], [3.6, info], [8, white], [2.4, redp]]);
  await b.wall(w, [[2.42, 3.95, 'black']], -s, { k: .3 }); await b.band(q, { y: 2.42, h: .3, d: .1, tilt: .12, top: .2, color: '#d0222b', lit: .3 }); await b.lamps([[rim, 3.0, .28]], { tray: 'white', piece: 2.4, gap: .012, deep: .04, posts: 3.4 }); await b.lamps([[b.at(q, { w: .4 }), 2.9, .05]], { tray: 'black', rod: false });
  await b.wire({ y: 3.6, arm: .35, r: .05, every: 8 }); await b.ends({ f: RED, top: 4, mouth: 3.6 }); await b.signs({ y: 2.5, x: 2.4 });
}
async function l2(b) {
  b.light(b.sides.flatMap(q => [[b.at(q, { w: .16 }), 2.72, 1.05, .05], [b.at(q, { r: -.02 }), 2.74, 1.1, .05]]), { amb: [.04, .04, .039], room: [.22, .15, .05], high: 3.9 });
  await b.floor({ main: { kind: 'terrazzo', color: '#3a3c3f', joint: '#242628', gloss: 1.75, size: [60, 60], gap: .15 }, edge: .72, grooves: [.24, .36, .6], guide: [1.2, 1.62], edgeFin: EDGE, guideFin: GUIDE }); await b.track({ mids: false, pit: { kind: 'bed', color: '#4a4038' } }); await shell(b, { metal: { kind: 'metal', color: '#c7c5bd', gloss: .7 }, dark: { kind: 'soot', color: '#66645f', gloss: .1, size: [0, 0] } });
  const slab = (e, i) => { const G = { kind: 'terrazzo', color: '#a5a39e', joint: '#a5a39e', gloss: 1, size: [400, 400] }; e.layers([[0, 2.25, BLOCK]]); e.box(.7, 3.9, .4, .5, 0, .62, G).box(1.2, 3.4, .1, .4, 0, .2, 'dull', 'y').sits(.8, 3.8, .35, .5); if (i % 3 === 1) e.poster(5.2, .3, 1.25, 1.75, i); if (i % 3 === 2) e.help(5.6).fire(6.3); };
  for (const q of b.sides) { await b.bays(q, [[7.2, slab]]); await b.wall(b.at(q, { w: 0 }), [[2.25, 2.85, 'black']], -q.wall); await b.band(q, { y: 2.22, h: .34, d: .04, tilt: .1, top: .22, color: '#6d2a72', lit: .2 }); }
  await b.ends({ f: BLOCK, top: 4, mouth: 3.3 }); await b.signs({ y: 2.42, x: 1.5 });
}
export const platform = clone((b, part) => (part.line === 'L1' ? red : l2)(b));
/** The orange dish in the ceiling of the great hall, and its long rows of lamps on their way to the trains. */
const dish = (k, d, fin) => k.ceil(-3.4, -d.l * .46, 3.4, -d.l * .22, d.y + d.high - .13, fin({ kind: 'glow', color: '#d9701c', glow: .34 }));
const SHOP = { back: '#fbeee6', head: '#e8641e', goods: ['#e8641e', '#d9308a', '#f1efe9', '#8a4a20', '#e7a21a'], counter: '#caa27a' }, VIOLET = paint('#7f6fa8', .25), CLAD = { kind: 'metal', color: '#a7aaab', gloss: .7 };
/** The glass front of the customer centre: desks, screens and white letters across the pane. */
const punt = (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#eef4f2'); k.addColorStop(1, '#a9bdb8'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = '#c8d3d0'; for (let x = 0; x < w; x += w / 7) g.fillRect(x, 0, 3, h); g.fillStyle = '#e9e4d8'; g.fillRect(w * .08, h * .6, w * .6, h * .28); for (let i = 0; i < 4; i++) { g.fillStyle = '#d2432e'; g.fillRect(w * (.12 + i * .15), h * .62, w * .035, h * .28); g.fillStyle = '#23282c'; g.fillRect(w * (.18 + i * .15), h * .46, w * .05, h * .14); } g.fillStyle = '#4aa7cf'; g.fillRect(w * .86, 0, w * .14, h); g.fillStyle = 'rgba(255,255,255,.93)'; g.font = `700 ${h * .34}px "Helvetica Neue", Helvetica, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Punt TMB', w * .5, h * .54, w * .74); };
/** Shops and machines along the great hall and before the gates of Pelai, the painted column, the violet walls of the level below: photographs of 2005, October and November 2020 and June 2026. */
export const dress = foyer({
  gran: { stands: [['shop', 'left', 10.4, { name: 'Cafè', wide: 6, back: '#fdf6e8', head: '#d9d4c8', ink: '#2b2d2f' }], ['shop', 'right', 9.4, { name: 'Texans', wide: 6, head: '#2b4f86', goods: ['#2b4f86', '#4a77b4', '#1b2f52', '#e9e6de'] }], ['guide', 'left', 15.4], ['advert', 'left', 18.4], ['guide', 'right', 15], ['advert', 'right', 18.6], ['advert', 'right', 24]] },
  inter: { bands: [[2.6, 5.08, VIOLET, .02]], blocks: [{ at: [4.6, 4.2], size: [2.2, 2.2], h: 2.7, f: { kind: 'panel', color: '#b9b7b0', joint: '#5a5955', gloss: .5, size: [110, 230] }, roof: paint('#6e2229', .4) }], stands: [['guide', 'left', 2], ['advert', 'left', 5.4]] },
  pelai: { piers: { f: RED, w: .5, d: .24 }, drums: [{ at: [11.6, 13.6], r: 1.5, name: 'garden', px: [960, 340], draw: garden(12) }], stands: [['lockers', 'right', 7.2], ['snacks', 'right', 9], ['snacks', 'right', 10.05], ['snacks', 'right', 11.1], ['photo', 'right', 13], ['shop', 'right', 18, { name: 'Donuts & Cafè', wide: 6.4, ...SHOP }], ['pic', 'left', 13.4, { name: 'punt', px: [840, 316], draw: punt, size: [5.6, 2.1], y: .06, glow: .7, frame: 'steel' }]] }, placa: { piers: { f: RED, w: .5, d: .24 }, blocks: [{ at: [6.4, 1.2], size: [.9, .5], f: CLAD }] },
});
/** e metres along L1 towards Catalunya from the middle of its platforms, s metres to the side of the hall. */
const at = (e, s) => [-494.5 + e * .909 + s * .416, 146.1 - e * .416 + s * .909], UP = 5.25;
const ways = plan({
  look: HALL,
  rooms: {
    gran: { at: at(.1, 16.6), dir: 65.4, size: [15, 31], y: ['L1', UP], high: 3.4, light: DIM, more: dish, dress }, inter: { at: [-504.4, 194.4], dir: 5.2, size: [17, 8], y: ['L1', 0], high: 5.1, light: DIM, dress },
    pelai: { hall: true, port: 4.6, at: at(18, 19), dir: 65.4, y: ['L1', UP] }, placa: { hall: true, port: 2.4, at: at(-18, 17.6), dir: 245.4, y: ['L1', UP] },
  },
  ways: [
    { from: { part: 'L2', at: [-507.2, 213], end: true }, to: 'inter:back:-2.8', w: 1.05, lead: .3 }, { from: { part: 'L2', at: [-504, 213], end: true }, to: 'inter:back:2.8', w: 1.05, lead: .3 },
    { from: 'inter:far:-6', to: { part: 0, at: at(-24, 6.1), side: 1 }, w: 1.7 }, { from: 'inter:far:4.4', to: 'gran:right:-12.4', w: 2.6, esc: 2, lead: .4 },
    ...[-11.4, 9].map(e => ({ from: { part: 1, at: at(e, 6.1), side: -1 }, to: `gran:left:${e - .1}`, w: 1.9, look: { ...HALL, wall: [{ from: 0, to: 3, ...RED }] } })),
    { from: 'gran:far', to: 'pelai', w: 4.6, h: 2.7 }, { from: 'gran:back', to: 'placa', w: 2.4, h: 2.7 },
  ],
});
export async function halls(K, S, below) { await ways(K, S, below); await pierce(S, S.parts[2], [-26, -6, 14, 32], { wall: { ...BLOCK }, floor: { kind: 'terrazzo', color: '#3a3c3f', joint: '#242628', gloss: 1.75, size: [60, 60], gap: .15 } }); }
export const sheet = 4128; // height of the drawn sheet: what the lettering needs, for it goes to the graphics card in one piece
