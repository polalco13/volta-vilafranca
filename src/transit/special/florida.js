// Florida, L1 (platforms of 2018, hall of November 2020 with its new gates): a floor painted red like asphalt of a schoolyard, small white tiles, white mosaic pilasters with dark joints, all under a black vault of concrete blocks.
import { redFloor, midway, close, BRICK, SAND, SLATE, LETTERS } from './clones/l1.js'; import { finish, tidy } from './clones/hall.js'; import { housed, ART } from './clones/l1-halls.js';

export function facts(f) { f.parts[0].high = 5.5; tidy(f, { ceiling: { kind: 'paint', color: '#121212' }, floor: { ...SAND, color: '#cfc4ac', joint: '#8d8069' } }); Object.assign(f.halls[0], { gates: 6, beam: false, office: 'no', things: ['plan', 'plan', 'info', 'bin', 'advert'], open: true, gateAt: .6, light: { amb: [.05, .048, .043], room: [[.02, .02, .02], [.22, .2, .16], [.04, .04, .035]] }, wall: [{ from: 0, to: 3, kind: 'tile', color: '#e0d9c6', joint: '#a79f8c', size: [15, 15], gap: .3, gloss: .55 }] }); }
/** Dark ribbed strips in the pale floor. */
export const dress = housed({ '*': { beam: true, more: (k, { x0, x1, Lh, y, gz, row: [g0, n, pitch] }, fin) => { const f = fin({ kind: 'tile', color: '#77787a', joint: '#2a2a2b', size: [9, 40], gap: 1, gloss: .5 }), g = fin({ kind: 'tile', color: '#77787a', joint: '#2a2a2b', size: [40, 9], gap: 1, gloss: .5 }), m = g0 + pitch * (Math.floor(n / 2) + .5); k.floor(m - .35, -Lh + .4, m + .35, gz - 1.1, y + .003, f); k.floor(x0 + .3, gz + 1.2, x1 - .3, gz + 1.9, y + .003, g); } } });
export async function halls(K, S, below) {
  const mat = o => finish(S, o.kind, o.color, o); await midway(K, S, below, { z: -16, dir: 1, out: -1, look: { wall: [[0, 9, mat(BRICK)]], floor: mat(SAND), roof: mat({ kind: 'paint', color: '#141413', gloss: .15 }), step: '#9a8b6e' } });
}
export async function stage(K, S, P, cut) {
  const mat = o => finish(S, o.kind, o.color, o), masnou = LETTERS.out(S.sheet, 'Av. Masnou', 0), blocs = LETTERS.out(S.sheet, 'Blocs Florida', 0);
  const { st } = redFloor(K, S, P, cut, { shelf: { f: mat({ kind: 'tile', color: '#d9d5ca', joint: '#a39f94', size: [30, 10], gap: .25, gloss: .5 }), y: .46, deep: .42, thick: .07, along: true, solid: true }, ads: [5, 10], hoses: a => [a.d * -16], bins: () => [-24, 26], signs: () => [[-30, masnou, blocs], [30, masnou, blocs]], screens: () => [-13, 17] });
  await close(st, { inset: .02 });
}
