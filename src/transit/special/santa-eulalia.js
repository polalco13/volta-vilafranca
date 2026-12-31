// Santa Eulàlia, L1, as rebuilt in 2006 (photographs of 2009 and 2013, halls of November 2020): trains on the middle one of three levels, half in the ground. Pale blue pillars stand before a grey wall with a dark ledge between them, lamps run across the platform, and at the end towards Mercat Nou the daylight comes in. One hall lies above the tracks, one beneath.
import { nave, midway, close, daylight, halls as beyond, LETTERS } from './clones/l1.js'; import { finish, tidy } from './clones/hall.js'; import { dressing } from './clones/halls.js'; import { housed, ART } from './clones/l1-halls.js';

const PALE = { kind: 'stone', color: '#c4c1b3', joint: '#96938a', size: [60, 60], gap: .15, gloss: 1.25 }, WALL = { kind: 'panel', color: '#b7b4a8', joint: '#7a786f', size: [300, 230], gap: .35, gloss: .4 }, BLUE = { kind: 'paint', color: '#6f909e', gloss: .45 }, CREAM = { kind: 'panel', color: '#ddd7c2', joint: '#b9b29b', size: [260, 90], gap: .25, gloss: .55 }, BAY = 4.6;

export function facts(f) {
  f.parts[0].high = 5; tidy(f, {}); const [up, down] = f.halls;
  Object.assign(up, { gates: 10, beam: false, high: 3.5, open: true, gateAt: .3, wide: 15, floor: PALE, ceiling: { kind: 'panel', color: '#6b675f', joint: '#2f2d29', gloss: .5, size: [30, 600] }, light: { amb: [.12, .125, .13], room: [[.3, .3, .3], [.24, .25, .25], [.08, .08, .08]] }, wall: [{ from: 0, to: 4, ...WALL }] });
  Object.assign(down, { gates: 7, wide: 10.5, beam: false, open: true, gateAt: .35, floor: PALE, ceiling: { kind: 'panel', color: '#55524c', joint: '#3b3935', gloss: .5, size: [120, 600] }, light: { amb: [.075, .073, .068], room: [[.2, .2, .19], [.28, .27, .24], [.07, .07, .065]] }, wall: [{ from: 0, to: 3, ...CREAM }] });
}
const brick = { kind: 'brick', color: '#7d3a2c', joint: '#4d3a30', size: [24, 7], gap: 1, bond: true };
/** Above: blue pillars and an open front full of daylight. Beneath: piers of red brick along the cream walls. */
const furnished = dressing({
  torrassa: { columns: { f: BLUE, r: .24, at: [[.2, .72], [.55, .72], [.88, .72]] }, more: (k, { x0, x1, Lh, y, hh }, fin) => { const frame = fin(BLUE); for (let x = x0 + .5; x <= x1 - .4; x += (x1 - x0 - 1) / 6) k.box(x - .09, y, -Lh, x + .09, y + hh, -Lh + .12, frame, 'yYz'); k.box(x0 + .5, y + .84, -Lh, x1 - .5, y + .94, -Lh + .1, frame, 'z'); } },
  'riera-blanca': { more: (k, { x0, x1, Lh, y, hh }, fin) => { const f = fin(brick); for (const x of [x0, x1]) for (const z of [-Lh + .5, -.5]) k.box(x === x0 ? x : x - .3, y, z - .3, x === x0 ? x + .3 : x, y + hh, z + .3, f, 'yY'); } } });
const ruled = housed({ torrassa: { beam: true }, 'riera-blanca': { beam: true, post: 1.12 } });
export async function dress(S, h, d) { await furnished(S, h, d); await ruled(S, h, d); const { way, x0, x1, Lh, y, hh, light } = d, z = -Lh + .02; if (h.id === 'torrassa') daylight(S, light.zone, way, [[[x0 + .5, y + .9, z], [x1 - .5, y + .9, z], [x1 - .5, y + hh - .3, z], [x0 + .5, y + hh - .3, z]]], 1.5); }

export async function halls(K, S, below) {
  const mat = o => finish(S, o.kind, o.color, o), [up, down] = S.facts.halls;
  await beyond(K, S, below, [up]);
  await midway(K, S, below, { fact: down, rise: -4.9, z: -S.parts[0].half + 19, dir: -1, out: -1, high: 2.9, look: { wall: [[0, 9, mat(CREAM)]], floor: mat(PALE), roof: mat({ kind: 'paint', color: '#b9b7ae', gloss: .15 }), step: '#a8a597', room: [[.2, .2, .19], [.28, .27, .24], [.07, .07, .065]] }, more: g => g.solid(s => { const f = mat(brick), z = -S.parts[0].half + 19; for (const x of [-5.2, 4.9]) for (const e of [-4.5, 4.1]) s.box(x, g.y, z + e, x + .3, g.y + 2.9, z + e + .4, f, 'yY'); }) });
}

export async function stage(K, S, P, cut) {
  const mat = o => finish(S, o.kind, o.color, o), { half } = P, wall = mat(WALL), blue = mat(BLUE), ledge = mat({ kind: 'stone', color: '#4a4744', joint: '#33312f', size: [200, 45], gap: .2, gloss: .45 }), duct = mat({ kind: 'panel', color: '#5b564d', joint: '#12110f', size: [900, 12], gap: 3.4, gloss: .35 }), black = mat({ kind: 'paint', color: '#161514', gloss: .25 }), pale = mat({ kind: 'panel', color: '#c6c6c0', joint: '#7d7d78', size: [60, 300], gloss: .25 }), beam = mat({ kind: 'concrete', color: '#2a2724', size: [0, 0] }), lamp = mat({ kind: 'glow', color: '#fffdf4', glow: 6.5 }), torrassa = LETTERS.out(S.sheet, 'Pont de la Torrassa', -1), riera = LETTERS.out(S.sheet, 'Riera Blanca', 1);
  const n = Math.round(2 * half / BAY), step = 2 * half / n, at = i => -half + i * step, front = .62;
  const { st, R } = nave(K, S, P, cut, {
    h: 5, at: 2.34, wire: 4.2, beams: 0, bed: 'slab', bedColor: '#3b3d42', amb: [.045, .046, .046], mirror: [[.05, .05, .05], [.22, .22, .2], [.05, .05, .052]], lamps: a => [[-.8, 2.92, -1.6, .08, { color: '#77797a' }], [2.3, 3.3, -2.5, .5, { bare: true }], [1.9, 2.3, .4, .5, { bare: true }]],
    roof: (s, st, sides, x0, x1) => { s.ceil(x0, -half, x1, half, 5, beam); for (let z = -half + 2; z < half; z += 4) s.box(x0, 4.55, z - .2, x1, 5, z + .2, beam, 'Y'); for (const x of [-1.2, 1.2]) s.box(x - .15, 4.65, -half, x + .15, 5, half, beam, 'Y');
      for (const a of sides) { const [p, q] = [st.X(a, .9), st.X(a, a.W)].sort((m, n) => m - n); s.ceil(p, -half, q, half, 3.42, pale); st.skin(s, a, [[.1, 3.42], [.1, 4.45]], -half, half, duct); st.skin(s, a, [[.9, 3.42], [.1, 3.42]], -half, half, black); for (let i = 0; i < n; i++) { st.box(s, a, .06, .12, 3.42, 4.6, at(i) - .06, at(i) + .06, black); for (const o of [.7, .95]) st.box(s, a, .95, a.W - 1.1, 3.3, 3.35, at(i) + o, at(i) + o + .06, lamp, 'Y'); st.box(s, a, .92, a.W - 1.05, 3.35, 3.41, at(i) + .62, at(i) + 1.09, black); } } },
    deck: { field: mat(PALE), edge: mat({ kind: 'stone', color: '#c4c1b3', joint: '#96938a', size: [60, 60], gap: .15, gloss: 1.1 }), w: .9, lines: [[.36, .045], [.78, .045]], guide: null },
    wall: (s, a, L, st) => { for (const [p, q] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.36]], p, q, wall);
      for (let i = 0; i <= n; i++) { for (const [p, q] of st.left(a, at(i) - .24, at(i) + .24, a.mod)) st.box(s, a, a.W - front, a.W - front + .5, 0, 3.42, p, q, blue, 'yY'); if (i < n) for (const [p, q] of st.left(a, at(i) + .3, at(i + 1) - .3, a.mod)) st.box(s, a, a.W - .55, a.W, 0, .45, p, q, ledge, 'y'); } },
    band: null, ends: wall, info: a => ({ z: at(Math.round(n / 2)) + step / 2, l: 3.4, deep: .5, top: 2.6, color: '#dcdcd6' }), hoses: a => [at(3) + 1.2, at(n - 4) + 1.2], signs: () => [[-24, torrassa, riera], [25, torrassa, riera]], screens: () => [-13, 14], signAt: 2.6 });
  for (const a of st.sides) for (let i = 0; i < n; i++) for (const [p, q] of st.left(a, at(i) + .3, at(i + 1) - .3, a.mod)) { if (q - p < 2) continue; st.band(R, a, { z0: p + .1, z1: q - .1, at: [a.W - .16, 2.3], h: .36, strip: .2, lean: .04, thick: .16, stops: i % 4 === 1 }); st.sits(a, p, q, a.W - .3, .45, 1.1); }
  const draw = st.mouth.bind(st); st.mouth = (s, e, x0, x1, y1, f, holes) => e < 0 ? s.wall([x0, -half], [x1, -half], 4.5, y1, f) : draw(s, e, x0, x1, y1, f, holes); await close(st, { inset: .02 });
}
