// Baró de Viver, L1 (platforms of 2010, hall of November 2020): the last station before the river, white glazed bricks and round-edged cream seats under a black ceiling, and over the tracks a hall of white tiles with the gates of the eighties; its ochre tiles of 2005 are gone.
import { tiled, midway, close, LETTERS } from './clones/l1.js'; import { finish, tidy } from './clones/hall.js'; import { housed, ART } from './clones/l1-halls.js';

const TILE = { kind: 'tile', color: '#e8e4d8', joint: '#5f5b52', size: [20, 10], gap: .4, gloss: .8, bond: true }, SMALL = { kind: 'tile', color: '#e4ded0', joint: '#8d887b', size: [7, 7], gap: .5, gloss: .7 }, WHITE = { kind: 'tile', color: '#dcd9d0', joint: '#9a968c', size: [10, 10], gap: .35, gloss: .65 }, FLOOR = { kind: 'terrazzo', color: '#857f72', joint: '#4f4b42', size: [40, 40], gap: .5, gloss: 1.15 }, LIGHT = { amb: [.055, .052, .046], room: [[.02, .02, .02], [.22, .215, .2], [.05, .05, .045]] };

export function facts(f) { f.parts[0].high = 4.4; tidy(f, { ceiling: { kind: 'paint', color: '#141414' } }); Object.assign(f.halls[0], { gates: 6, ownGates: true, beam: false, office: 'no', bare: ['right'], long: 10, open: true, gateAt: .5, light: LIGHT, floor: { kind: 'granite', color: '#6f6a61', joint: '#4a463f', size: [60, 60], gap: .2, gloss: 1.1 }, wall: [{ from: 0, to: 3, ...WHITE }] }); }
/** Doors of tubes and turnstiles, the yellow column between them, the pale booth of the staff, a cream strip to follow. */
export const dress = housed({ '*': { gates: 'tttddd', beam: true, booth: { wall: 'right', at: -7.2, long: 3.8 }, post: .78, more: (k, { x0, x1, y, gz }, fin) => k.floor(x0 + .3, gz - 2.3, x1 - .3, gz - 1.9, y + .003, fin({ kind: 'tile', color: '#cdc7b8', joint: '#3b3833', size: [40, 10], gap: 1.1, gloss: .45 })) } });

export async function halls(K, S, below) {
  const mat = o => finish(S, o.kind, o.color, o);
  await midway(K, S, below, { z: -6, dir: 1, out: 1, look: { wall: [[0, 9, mat(SMALL)]], floor: mat({ ...FLOOR, joint: '#6b665a', gap: .15 }), roof: mat({ kind: 'paint', color: '#141414', gloss: .15 }), step: '#7f7a6d' } });
}

export async function stage(K, S, P, cut) {
  const mat = o => finish(S, o.kind, o.color, o), way = LETTERS.out(S.sheet, 'Riu Besòs', 0);
  const { st } = tiled(K, S, P, cut, { tile: mat(TILE), shelf: { f: mat({ kind: 'stone', color: '#dfd6bf', joint: '#b3a98f', size: [300, 90], gap: .15, gloss: .7 }), y: .47, deep: .48, thick: .1 }, ends: mat(TILE), deck: { field: mat(FLOOR), edge: mat({ kind: 'stone', color: '#cdc5b0', joint: '#968d76', size: [60, 60], gap: .2, gloss: .8 }), w: .6, lines: [], guide: [1.42, 1.84], strip: mat({ kind: 'tile', color: '#8b8577', joint: '#4e4a41', size: [40, 9], gap: .8, gloss: .6 }) }, band: { h: .38, strip: .22, lean: .12, out: .16 }, ads: [4, 10], hoses: a => [a.d * -18], bins: () => [-26, 29], signs: () => [[-28, way, way], [30, way, way]], screens: () => [-12, 22], signAt: 1.7 });
  await close(st);
}
