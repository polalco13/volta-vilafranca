// Trinitat Vella, L1 (hall as rebuilt in 1992, photographs of 2005 and November 2020; platforms of 2010): plain cream tiles below, and over the tracks a high bright hall where huge red lattice girders carry the roof and let the daylight in.
import { tiled, midway, close, daylight, LETTERS } from './clones/l1.js'; import { finish, tidy } from './clones/hall.js'; import { housed, ART } from './clones/l1-halls.js';

const TILE = { kind: 'tile', color: '#e4decd', joint: '#6e695d', size: [20, 10], gap: .4, gloss: .75, bond: true }, WHITE = { kind: 'tile', color: '#e3dfd6', joint: '#a29d92', size: [30, 20], gap: .3, gloss: .6 }, FLOOR = { kind: 'terrazzo', color: '#8b8577', joint: '#6b665a', size: [40, 40], gap: .15, gloss: 1.2 }, RED = { kind: 'paint', color: '#a21c36', gloss: .45 }, SKY = { amb: [.12, .122, .125], room: [[.3, .31, .33], [.3, .3, .29], [.06, .06, .06]] }, HIGH = 5.6;

export function facts(f) { f.parts[0].high = 4.4; tidy(f, {}); const h = f.halls[0]; Object.assign(h, { gates: 7, ownGates: true, beam: false, office: 'no', bare: ['left'], long: 10.5, high: HIGH, open: true, gateAt: .5, light: SKY, floor: { kind: 'granite', color: '#a39c90', joint: '#6f695f', size: [60, 60], gap: .25, gloss: .85 }, ceiling: { kind: 'panel', color: '#cfcdc6', joint: '#8b8983', gloss: .2, size: [60, 400] }, wall: [{ from: 0, to: 6, ...WHITE }] }); }

/** A lattice girder from (x0, z0) to (x1, z1), y its lower edge, high: two booms, posts and crossed bars, all of them red. */
function girder(k, f, [x0, z0], [x1, z1], y, high, bays) {
  const at = (t, h) => [x0 + (x1 - x0) * t, y + h, z0 + (z1 - z0) * t]; for (const h of [0, high]) k.rod(at(0, h), at(1, h), .11, f, 4);
  for (let i = 0; i <= bays; i++) k.rod(at(i / bays, 0), at(i / bays, high), .07, f, 4); for (let i = 0; i < bays; i++) { k.rod(at(i / bays, 0), at((i + 1) / bays, high), .055, f, 4); k.rod(at(i / bays, high), at((i + 1) / bays, 0), .055, f, 4); }
}
/** A strip of glass in a roof at height y, from x0 to x1 and z0 to z1. */
const strip = (x0, x1, y, z0, z1) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];

/** Girders across the hall and along its walls, strips of daylight between them. */
const gates = housed({ '*': { gates: 'tttdddd', beam: false, booth: { wall: 'left', at: -7.6 }, post: .36 } });
export async function dress(S, h, d) {
  await gates(S, h, d); const { way, x0, x1, Lh, y, hh, light } = d;
  const fin = o => S.finishes.add(o), red = fin(RED), beams = [-3.6, -7.4, -11].filter(z => z > -Lh + .6);
  await S.room(light, k => k.along(way, () => { girder(k, red, [x0, -.3], [x1, -.3], y + 2.95, 2.3, 7); girder(k, red, [x0, -.75], [x1, -.75], y + 2.95, 2.3, 9); for (const z of beams) girder(k, red, [x0, z], [x1, z], y + 3.6, 1.6, 9); girder(k, red, [x0 + .25, -.4], [x0 + .25, -Lh + .4], y + 3.6, 1.6, 6); girder(k, red, [x1 - .25, -.4], [x1 - .25, -Lh + .4], y + 3.6, 1.6, 6); })); daylight(S, light.zone, way, beams.map(z => strip(x0, x1, y + hh - .015, z - 1.6, z - .9)), 1.3);
}

export async function halls(K, S, below) {
  const mat = o => finish(S, o.kind, o.color, o), white = mat(WHITE), red = mat(RED), beams = [-28.1, -24, -19.9]; let gallery;
  await midway(K, S, below, { z: -24, dir: 1, out: 1, high: HIGH, look: { wall: [[0, 9, white]], floor: mat(FLOOR), roof: mat({ kind: 'panel', color: '#cfcdc6', joint: '#8b8983', gloss: .2, size: [60, 400] }), step: '#8f8a7e', room: SKY.room }, more: g => { gallery = g; g.solid(s => { for (const z of beams) girder(s, red, [-5.2, z], [5.2, z], g.y + 2.95, 2.3, 6); }); } });
  daylight(S, gallery.zone, gallery.way, beams.slice(0, 2).map(z => strip(-5.2, 5.2, gallery.y + HIGH - .015, z + 1.2, z + 1.9)), 1.3);
}

export async function stage(K, S, P, cut) {
  const mat = o => finish(S, o.kind, o.color, o), way = LETTERS.out(S.sheet, 'Via Bàrcino', 0), cream = mat({ kind: 'stone', color: '#ddd3ba', joint: '#b3a98f', size: [300, 90], gap: .15, gloss: .7 });
  const { st } = tiled(K, S, P, cut, { tile: mat(TILE), foot: mat({ kind: 'stone', color: '#a69c85', joint: '#7d7461', size: [60, 16], gloss: .4 }), shelf: { f: cream, y: .46, deep: .46, thick: .09 }, ends: mat(TILE), deck: { field: mat(FLOOR), edge: mat({ kind: 'stone', color: '#c9c0a8', joint: '#968d76', size: [60, 60], gap: .2, gloss: .8 }), w: .6, lines: [], guide: [1.5, 1.92], strip: mat({ kind: 'tile', color: '#7d776a', joint: '#4e4a41', size: [40, 9], gap: .8, gloss: .6 }) }, band: { h: .38, strip: .22, lean: .12, out: .16 }, hoses: a => [a.d * -14], bins: () => [-22, 31], signs: () => [[-30, way, way], [26, way, way]], screens: () => [-14, 20], signAt: 2 });
  await close(st);
}
