// Onze de Setembre (Tomàs Morató): a well 30 m wide walled with glass bricks lit from behind, whose light turns green in slow patches (the moods of Àlex Ollé and Alfons Flores), lifts in a green frame, and a hall of ivory ceramic 5 m high.
import { look, well, gatehouse } from './l9.js'; import { morato, CORDUROY, GREY, NIGHT, towards, storeys, beside, through, fireDoors, bollards, glassRound } from './clones/l9.js';
const WELL = [1984.3, -4735.7], DOORS = ['E.93201', 'E.1093201'];
export function facts(f) { f.lit = true; towards(f, 'onze-de-setembre', WELL); f.parts[0].look = look(morato());
  Object.assign(f.halls[0], { gates: 7, machines: 4, long: 11, things: ['plan', 'info', 'screen', 'bin'], high: 5.2, hang: 3.7, wide: 14, light: NIGHT, wall: [{ from: 0, to: 2.6, ...GREY }, { from: 2.6, to: 5.2, ...CORDUROY }], floor: { kind: 'granite', color: '#26282c', joint: '#0f1012', gloss: .95, size: [60, 60] }, ceiling: { kind: 'paint', color: '#8d8a82', gloss: .15 } });
}
/** The machines stand before a wall of red panels. */
export async function dress(S, h, { way, x1, Lh, y, gz, light, zone }) { const red = S.finishes.add({ kind: 'panel', color: '#c3141b', joint: '#6d0a0f', size: [120, 260], gap: .4, gloss: .5 }); S.floors.in(zone); S.room(light, s => s.along(way, () => s.wall([x1 - .015, -Lh + .2], [x1 - .015, gz - .5], y + .02, y + 2.58, red))); S.floors.in(null); }
export const before = (K, S) => { S.skip = new Set(DOORS); };
export async function annex(k, S, below) {
  const [lo, up] = storeys(S), top = Math.min(...S.street.map(d => d.top)) - 7, green = { kind: 'paint', color: '#3f8a4a', gloss: .55 };
  const w = S.well = await well(S, { P: [lo, up], at: beside(S, lo, WELL), r: 15, top, flights: Math.max(1, Math.round((top - up.y) / 6)), full: true, ride: true, ...NIGHT, wall: CORDUROY, lockWall: GREY, bands: () => [[2.9, GREY], [99, null]], floor: { kind: 'granite', color: '#26282c', joint: '#0f1012', gloss: .95, size: [60, 60], gap: .25 }, beam: { kind: 'panel', color: '#8f9294', joint: '#55585a', gloss: .5, size: [120, 90], gap: .4 }, liftGlass: '#3d5a4a', liftFrame: green, plain: true, hood: 5, lid: { kind: 'panel', color: '#c9c6be', joint: '#9d9a91', gloss: .2, size: [60, 60], gap: .3 },
mouths: [3.4, 1.8],
    extra: q => { bollards(S, q); glassRound(S, q, { low: k => k ? -.85 : 2.9, g0: Math.PI * 1.02, g1: Math.PI * 1.98, green: .72, to: q.N - 1 }); glassRound(S, q, { low: () => 2.9, from: q.N }); } });
  S.hall = await gatehouse(S, below, w, lo.V.line, { ...S.facts.halls[0], entrances: DOORS }); through(S, w); fireDoors(S, w);
}
