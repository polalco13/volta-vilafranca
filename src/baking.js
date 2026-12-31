// Works out the street of one cell in the real game: parked cars, everything with meta.place, trees and plants. tools/bake.mjs calls it; the ride never loads it.
import { CELL, packTrees, packPlants } from './pack.js';
import { CAT } from './models/index.js';
import { KINDS } from './clutter/index.js';
import { Placer } from './placing.js';
import { Props } from './props.js';
import { project } from './data.js';
import { cellOf } from './pack.js';
import { benchLamps, surveyedThings } from './passeig/survey.js';
const WIDE = new Set(['rank', 'contenidors', 'aparcabicis', 'motos']); // what takes room from parked cars: a street that crosses the rim must be worked out alike on both sides
let extras = null; const sizes = id => CAT[id]?.meta.place || KINDS[id]?.place, LIST = [...Object.values(CAT).map(m => m.meta), ...Object.values(KINDS)].filter(m => m?.place?.size).sort((a, b) => (a.place.order ?? 50) - (b.place.order ?? 50) || (a.id < b.id ? -1 : 1));
/** done: the cells whose street counts as worked out; the cell itself is not among them. Returns the text of its file. */
export async function bake(G, cx, cz, done) {
  const mine = (x, z) => cellOf(x) === cx && cellOf(z) === cz, { cells: C, props, streets: S } = G, x = (cx + .5) * CELL, z = (cz + .5) * CELL, t0 = performance.now(); extras ??= await fetch('./data/extras.json').then(r => r.json()); C.reach = 1; C.steady = true; C.clear(); C.baked = new Set(done); await C.whole(x, z, 1); const t1 = performance.now(), c = C.live.get(cx + '_' + cz), around = [...C.live.values()].filter(q => q.state === 'ready').sort((a, b) => a.cx - b.cx || a.cz - b.cz);
  const X = Object.fromEntries(Object.entries(extras).map(([k, L]) => [k, L.filter(q => { const [a, b] = project(q[0], q[1]); const rim = WIDE.has(k) ? 1 : 0; return Math.abs(cellOf(a) - cx) <= rim && Math.abs(cellOf(b) - cz) <= rim; })])), P = new Placer(props, c, around); props.X = X; P.bays = LIST.filter(m => m.place.at === 'real' && m.place.spots.includes('bay')); const L = props.layout(c, X, G.ground.road.edges.get(c.key) || []); P.ready(L, around.flatMap(q => G.ground.road.nodes.get(q.key) || []), sizes); L.things = {}; for (const o of benchLamps(mine)) P.block(o.x, o.z, 1.9); L.rows = P.rows(); P.containers(); const t2 = performance.now();
  for (const m of LIST) L.things[m.id] = P.place(m.id, m.place); surveyedThings(L.things, mine); const t3 = performance.now(), all = {}; for (const q of around) { const M = q === c ? L : q.L; for (const k in M) if (Array.isArray(M[k])) (all[k] ??= []).push(...M[k]); }
  c.around = around; const g = props.green.layout(c, around.flatMap(q => q.K.tree), all), art = LIST.filter(m => m.place.alone).flatMap(m => around.flatMap(q => ((q === c ? L : q.L).things[m.id] || []).map(o => [o.x, o.z, m.place.size[0] / 2 + .7]))), plants = g.plants.filter(q => cellOf(q[1]) === cx && cellOf(q[2]) === cz && !art.some(o => Math.hypot(o[0] - q[1], o[1] - q[2]) < o[2])); c.around = null;
  return { text: JSON.stringify({ layout: Props.pack(L, cx, cz), green: { trees: packTrees(g.trees), plants: packPlants(plants, cx, cz) } }), ms: [t1 - t0, t2 - t1, t3 - t2, performance.now() - t3].map(Math.round), n: [L.rows.length, Object.values(L.things).reduce((a, l) => a + l.length, 0), g.trees.length, plants.length] };
}
