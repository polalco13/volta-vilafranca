// Bon Pastor (Tomàs Morató): a lantern of glass bricks over the gates, walls of ivory ceramic in level ribs, escalators cased in steel with slanting lines of light, and white dots shining behind the trains.
import { look, well, gatehouse } from './l9.js'; import { morato, CORDUROY, GREY, NIGHT, towards, storeys, beside, lantern, through, fireDoors, bollards } from './clones/l9.js';
const WELL = [2948, -5439], DOORS = ['E.93301', 'E.1093301'];
export function facts(f) { f.lit = true; towards(f, 'bon-pastor', WELL); f.parts[0].look = look(morato({ dots: true }));
  Object.assign(f.halls[0], { things: ['plan', 'info', 'screen', 'bin'], high: 5, hang: 2.86, wide: 15, light: NIGHT, wall: [{ from: 0, to: 2.5, ...GREY }, { from: 2.5, to: 5, ...CORDUROY }], floor: { kind: 'granite', color: '#26282c', joint: '#0f1012', gloss: .95, size: [60, 60] }, ceiling: { kind: 'panel', color: '#d9d6cc', joint: '#a9a69c', gloss: .2, size: [60, 60] } });
}
export const dress = (S, h, q) => lantern(S, h, q, { x0: q.row[0] - 1.2, x1: q.row[0] + q.row[1] * q.row[2] + 1.2, z0: q.gz - 4, z1: q.gz + 3.4 }, 2.9, { kind: 'panel', color: '#4a4d4f', joint: '#141516', gloss: .45, size: [15, 400], gap: 1 });
export const before = (K, S) => { S.skip = new Set(DOORS); };
export async function annex(k, S, below) {
  const [lo, up] = storeys(S), street = Math.min(...S.street.map(d => d.top)), top = street - 6;
  const w = S.well = await well(S, { P: [lo, up], at: beside(S, lo, WELL), r: 12.5, top, flights: Math.max(1, Math.round((top - up.y) / 5)), turn: true, full: true, ride: true, mouths: [2.4, 1.6], extra: q => bollards(S, q), ...NIGHT, wall: CORDUROY, lockWall: { ...GREY }, bands: j => j < 2 ? [[2.4, GREY], [99, null]] : null, floor: { kind: 'granite', color: '#26282c', joint: '#0f1012', gloss: .95, size: [60, 60], gap: .25 }, beam: { kind: 'panel', color: '#8f9294', joint: '#55585a', gloss: .5, size: [120, 90], gap: .4 }, liftGlass: '#456159', plain: true, hood: 4.6, lid: { kind: 'panel', color: '#d2cfc6', joint: '#9d9a91', gloss: .2, size: [60, 60], gap: .3 } });
  S.hall = await gatehouse(S, below, w, lo.V.line, { ...S.facts.halls[0], gates: 7, entrances: DOORS }); through(S, w); fireDoors(S, w);
}
