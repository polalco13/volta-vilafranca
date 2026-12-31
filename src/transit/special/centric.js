// Cèntric (b720): white floors and white slats, and reddish brown: thick columns of red terrazzo in rows between the platforms and the stairs, two climbs on either side, and a long granite passage from the hall to Plaça Catalunya.
import { white, whiteHalls, tour } from './clones/l9-b720.js';
const TINT = '#7a3a26', X = 12.8, climb = (d, foot, dir) => ({ d, foot, dir, stairs: d > 0 ? [8.95, 11.05] : [-11.05, -8.95], up: d * 11.95, against: d * X }), WAYS = [climb(1, 9, -1), climb(-1, 9, -1), climb(1, -33, 1), climb(-1, -33, 1)], PLAN = { deck: 5.7, under: 4.85, high: 4.1, ways: WAYS }, BAYS = [[-37, 13]];
export function facts(f) { Object.assign(f.parts[0], { doors: false, high: PLAN.under, bare: true, columns: null, look: white({ plan: PLAN, tint: TINT, bays: BAYS, benches: d => [22, 33, 44, ...(d > 0 ? [-44] : [])], signs: () => [[-34.3, .8], [-12.7, .8], [8.9, .8], [30, .06], [-42, .06]], maps: () => [16.5], monitors: [-40, -8, 30] }) }); }
export async function halls(K, S) {
  await whiteHalls(K, S, { plan: PLAN, X, tint: TINT, bays: BAYS, halls: [{ zone: 'h0', z: [-24, 38], ways: WAYS, lifts: [{ x: 11.2, z: 12.4, turn: -Math.PI / 2 }, { x: -11.2, z: 12.4, turn: Math.PI / 2 }], clear: [[-24, -20], [-5, 16]], gates: { z: 18.4, out: 1 }, street: 'Pl. Catalunya', exits: [{ x: 12.8, z: 29.9, turn: Math.PI / 2, w: 1.9, deep: 26 }, { x: -12.8, z: 29.9, turn: -Math.PI / 2, w: 1.9, dark: true }], machines: [3, 37.9, 0, 3], guide: [[0, 0], [0, 29.9], [12.4, 29.9]] }] });
  tour(S, S.parts[0], 0, [[0, -5], [.46, 16], [.46, 20.8], [0, 29.9], [11.4, 29.9]]);
}
