// Rambla Just Oliveras, L1 (platforms of October 2023, hall and ways in of November 2020): pilasters of white mosaic step out between fields of small white tiles over a floor of black granite; three ways in meet in one wide dark hall above the platforms.
import { tiled, midway, close, LETTERS } from './clones/l1.js'; import { finish, tidy } from './clones/hall.js'; import { housed, ART } from './clones/l1-halls.js'; import { STEEL } from '../kit/surface.js'; import { hang, SANS } from '../kit/signs.js';

const BRICK = { kind: 'tile', color: '#e4e1d9', joint: '#b1ada3', size: [15, 7.5], gap: .35, gloss: .7, bond: true }, MOSAIC = { kind: 'tile', color: '#e6e3dc', joint: '#6b685f', size: [7, 7], gap: .6, gloss: .65 }, SAND = { kind: 'terrazzo', color: '#a8987a', joint: '#7d7059', size: [120, 120], gap: .1, gloss: 1.1 };

export function facts(f) { f.parts[0].high = 4.5; tidy(f, { ceiling: { kind: 'paint', color: '#121212' }, floor: { ...SAND, color: '#cdc2ac', joint: '#97897a', size: [40, 40] } }); Object.assign(f.halls[0], { gates: 7, beam: false, office: 'no', machines: 2, things: ['info', 'plan', 'bin', 'advert'], open: true, gateAt: .3, wide: 15, long: 13, light: { amb: [.05, .048, .044], room: [[.02, .02, .02], [.22, .21, .18], [.05, .045, .04]] }, wall: [{ from: 0, to: 3, kind: 'tile', color: '#e6e3db', joint: '#a5a197', size: [15, 15], gap: .3, gloss: .6 }] }); }
/** A field of slate in the pale floor, a pier in steel sheets, and the bar with its shutter down. */
export const dress = housed({ '*': { beam: true, more: (k, { x0, x1, Lh, y, hh, gz }, fin) => { const slate = fin({ kind: 'stone', color: '#34363b', joint: '#1d1e21', size: [40, 40], gap: .5, gloss: .8 }), steel = fin({ ...STEEL, size: [80, 280] }), roll = fin({ kind: 'ribs', color: '#26272a', size: [8, 8], gloss: .4 }), front = fin({ kind: 'paint', color: '#cbc4b3', gloss: .4 }), m = (x0 + x1) / 2; k.floor(m - 1.2, -Lh + .9, x1 - 2.2, gz - 2.4, y + .003, slate); k.box(m - .4, y, -Lh + 2.6, m + .4, y + hh, -Lh + 3.4, steel, 'yY'); k.box(x1 - .5, y, -Lh + .3, x1, y + 2.2, -Lh + 5.3, roll, 'yX'); k.box(x1 - .6, y + 2.2, -Lh + .3, x1, y + 2.62, -Lh + 5.3, front, 'X'); },
  pics: (k, { x1, y, Lh }, sheet) => hang(k, sheet.put('just-bar', 620, 60, (g, W, H) => { g.fillStyle = '#cbc4b3'; g.fillRect(0, 0, W, H); g.fillStyle = '#1b1a18'; g.font = `800 42px ${SANS}`; g.textBaseline = 'middle'; g.fillText('BAR JUST·METRO', 24, H / 2 + 2); }), x1 - .606, y + 2.24, -Lh + 2.8, 3.4, .33, -Math.PI / 2, .1), block: ({ x0, x1, Lh }) => { const m = (x0 + x1) / 2; return [[m - .4, -Lh + 2.6, m + .4, -Lh + 3.4], [x1 - .5, -Lh + .3, x1, -Lh + 5.3]]; } } });

export async function halls(K, S, below) {
  const mat = o => finish(S, o.kind, o.color, o);
  await midway(K, S, below, { z: -10, dir: 1, out: -1, look: { wall: [[0, 9, mat(MOSAIC)]], floor: mat(SAND), roof: mat({ kind: 'paint', color: '#141413', gloss: .15 }), step: '#9a8b6e' } });
}

export async function stage(K, S, P, cut) {
  const mat = o => finish(S, o.kind, o.color, o), rambla = LETTERS.out(S.sheet, 'Rambla Just Oliveras', 0), serra = LETTERS.out(S.sheet, 'Av. Can Serra', 0), white = mat({ kind: 'tile', color: '#e6e3dd', joint: '#aaa69c', size: [20, 10], gap: .25, gloss: .6 });
  const { st } = tiled(K, S, P, cut, { h: 4.5, tile: mat(BRICK), pier: { f: mat(MOSAIC), every: 5.9, w: .7, deep: .5 }, shelf: { f: white, y: .46, deep: .4, thick: .06, along: true, solid: true }, ends: mat(BRICK), boxes: '#6c6f70', bedColor: '#4b423a',
    deck: { field: mat({ kind: 'granite', color: '#24262a', joint: '#4a4d52', size: [60, 60], gap: .18, gloss: 1.35 }), edge: mat({ kind: 'stone', color: '#d3c9ae', joint: '#9c9276', size: [60, 90], gap: .25, gloss: .7 }), w: .92, lines: [[.32, .035], [.44, .035], [.88, .03]], guide: [1.62, 2.16], strip: mat({ kind: 'tile', color: '#c9c0a9', joint: '#5a5447', size: [40, 11], gap: .9, gloss: .6 }) },
    band: { h: .38, strip: .2, lean: .06, out: .52 }, ads: [4, 11], hoses: a => [a.d * -15.3], bins: () => [-20.5, 27], signs: () => [[-28, rambla, serra], [31, rambla, serra]], screens: () => [-18, 21], signAt: 2.4 });
  await close(st, { inset: .02 });
}
