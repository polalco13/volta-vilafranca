// Parc Nou (b720): white floors and white slats, and grey: columns of speckled grey terrazzo; two halls that know nothing of each other, one at each end, with their own gates and stairs.
import { white, whiteHalls, tour } from './clones/l9-b720.js';
const TINT = '#8a867d', X = 12.8, climb = (d, foot, dir) => ({ d, foot, dir, stairs: d > 0 ? [8.95, 11.05] : [-11.05, -8.95], up: d * 11.95, against: d * X }), WEST = [climb(1, -34, 1), climb(-1, -34, 1)], EAST = [climb(1, 14, 1), climb(-1, 14, 1)], PLAN = { deck: 5.7, under: 4.85, high: 4.1, ways: [...WEST, ...EAST] }, BAYS = [[-38, -14.6], [10, 30]];
export function facts(f) { Object.assign(f.parts[0], { doors: false, high: PLAN.under, bare: true, columns: null, look: white({ plan: PLAN, tint: TINT, bays: BAYS, benches: () => [-10, 0, 40], signs: () => [[-35.3, .8], [-11.6, .06], [2, .06], [12.7, .8], [36, .06]], maps: () => [6.6], monitors: [-42, -6, 34] }) }); }
export async function halls(K, S) {
  await whiteHalls(K, S, { plan: PLAN, X, tint: TINT, bays: BAYS, halls: [
    { zone: 'h0', z: [-44, 6], ways: WEST, lifts: [{ x: 11.2, z: -17, turn: -Math.PI / 2 }, { x: -11.2, z: -17, turn: Math.PI / 2 }], clear: [[-38, -13]], gates: { z: -9.4, out: 1 }, street: 'Riu Xúquer', exits: [{ x: 12.8, z: -.9, turn: Math.PI / 2, w: 1.9, dark: true }], machines: [-3, 5.9, 0, 3], guide: [[0, -20], [0, -.9], [12.4, -.9]] },
    { zone: 'h1', z: [10, 48], ways: EAST, clear: [[10, 27]], gates: { z: 36, out: 1, n: 5 }, street: 'Riu Ebre', exits: [{ x: 0, z: 48, turn: Math.PI, w: 2.2, deep: 18 }], machines: [9.6, 47.9, 0, 2], guide: [[0, 28], [0, 47.6]] }] });
  tour(S, S.parts[0], 0, [[0, -20.4], [.46, -11.8], [.46, -7], [0, -.9], [11.4, -.9]]);
}
