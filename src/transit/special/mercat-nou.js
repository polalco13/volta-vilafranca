// Mercat Nou, L1, as it stands since 2009 (photographs to June 2026): one climbs up to this metro. The hall lies at street level under the trains; above it one wide island in a long box of concrete triangles with glass between them, scrawled over, through which the daylight falls.
import { Stage } from './clones/stage.js'; import { solid, help, inward, dice, daylight, RED, LETTERS } from './clones/l1.js'; import { Hall, Way, doors, finish, flights, way, route, rail, stairs } from './clones/hall.js'; import { ART } from './clones/l1-halls.js'; import { PIC } from '../kit/things.js'; import { escalator } from '../kit/halls.js'; import { STEEL } from '../kit/surface.js';

const END = 50, REACH = 74, FALL = 5.35, TOP = 49.2, WELL = 8.2, SIDE = 2.5, ROOF = 5.2, WALL = 8.35, BAY = 7.2;
const RUN = flights(FALL, 99)[0][0], FOOT = TOP + RUN;
const FLOOR = { kind: 'terrazzo', color: '#a5a49e', joint: '#7f7e79', size: [120, 120], gap: .1, gloss: 1.3 }, GRANITE = { kind: 'granite', color: '#8d8f90', joint: '#5f6162', size: [120, 90], gap: .15, gloss: .7 };

export function facts(f) { f.parts[0].length = 2 * REACH; f.parts[0].high = ROOF; }

/** The hall lies on the level of the square: from there one looks through two wide bays between dark posts at the silver columns, the gates and, on a red wall, the machines; the glass of the staff closes the other end (November 2020, June 2026). */
export async function halls(K, S) {
  const P = S.parts[0], mat = o => finish(S, o.kind, o.color, o), F = S.floors, D = doors(S), d = Object.values(D)[0], y = d ? d.top - .02 : -FALL, z0 = TOP + WELL, z1 = 78.6, left = -7.4, right = 8.2, H = 3.2, slab = mat({ kind: 'concrete', color: '#8b8a84', size: [240, 240] }), silver = mat({ ...STEEL, size: [300, 300], gap: 0 }), dark = mat({ kind: 'paint', color: '#1b1c1d', gloss: .4 }), red = mat({ kind: 'panel', color: '#b3171c', joint: '#6d0c12', size: [120, 320], gloss: .55 }), granite = mat(GRANITE), out = LETTERS.out(S.sheet, 'Riera de Tena', 0), at = d ? P.way.plan ? inHall(P.way, d) : 74.4 : 74.4, bays = [[59.6, 65.6], [66.4, at - 1.75]];
  S.street = Object.values(D); S.links ||= []; S.plans = [];
  const hall = new Hall(K, S, { way: P.way, zone: 'h0', y, h: H, rects: [[left, z0, right, z1]], ring: [[left, z0], [right, z0], [right, z1], [left, z1]], gaps: [{ x: 0, z: z0, w: SIDE, h: H }, { x: right, z: at, w: 1.3, h: 2.5 }], wall: [[0, 9, granite]], floor: mat(FLOOR), roof: slab, tubes: [[-5.4, 2.95, z0 + .4, -5.4, 2.95, z1 - .4, 1.2], [-1, 2.95, z0 + .4, -1, 2.95, z1 - .4, 1.2], [3.6, 2.95, z0 + .4, 3.6, 2.95, z1 - .4, 1.2], [6.8, 2.95, z0 + .4, 6.8, 2.95, z1 - .4, 1.2]], amb: [.085, .086, .088], room: [[.14, .14, .14], [.22, .23, .24], [.07, .07, .07]] });
  const n = 6, gate = 2.9, first = 64.2, columns = [[5.3, 62.2], [5.3, 72.6], [gate, 61.4], [-4.9, 72.6]]; hall.gates(gate, first, Math.PI / 2, n, { lo: first - z0, hi: z1 - first - n * .92, line: 'L1' });
  hall.solid(s => { for (const [x, z] of columns) s.rod([x, y, z], [x, y + H, z], .42, silver, 26); s.box(gate + .5, y, z0, right, y + H, z0 + .06, red, 'zxyY');
    for (const [a, b] of bays) { for (let k = 0; k < 4; k++) { const z = a + (b - a) * k / 3; s.box(right - .14, y, z - .06, right - .03, y + 2.8, z + .06, dark, 'yX'); } s.box(right - .2, y + 2.72, a, right - .03, y + 3, b, dark, 'X'); } for (const z of [z0 + .9, 66, at - 1.55, at + 1.55]) s.box(right - .32, y, z - .3, right, y + H, z + .3, dark, 'yYX'); });
  (hall.stand ??= []).push(() => { for (const [x, z] of columns) { const r = .38, c = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]].map(p => P.way.out(...p)); for (let i = 0; i < 4; i++) F.wall(c[i], c[(i + 1) % 4], y, y + 3); } });
  hall.machines(7.3, z0 + .06, Math.PI, 4).guide([[0, FOOT + .4], [0, 66.96], [1.6, 66.96]]).guide([[4.4, 66.96], [6.6, 66.96], [6.6, at], [right, at]]).put(ART.staff(S.sheet), 5.4, .45, z1, 4.2, 2.23, Math.PI, .7, '#c9ccca').put(LETTERS.plan(S.sheet, 1), left, .8, 66, 1.2, 1.3, Math.PI / 2, .3, '#a9acab').put(LETTERS.line(S.sheet, P.V.line, 'Fondo', K.T.tracks[P.V.A.i].stops.map(q => q.stop.name), S.facts.name), left, .4, z0 + 2.4, 1, 2, Math.PI / 2, .35, '#101113').put(PIC.tickets(S.sheet), 5.77, 2.2, z0 + .06, 2, .29, 0, .6, '#0d0f10').put(ART.rules(S.sheet), gate, 2.3, first + 1.5, 1.95, .22, Math.PI / 2, .75, '#0b0c0d').put(ART.rules(S.sheet), gate, 2.3, first + 4.1, 1.95, .22, Math.PI / 2, .75, '#0b0c0d').board(out, 1.4, 66.96, -Math.PI / 2, 2.3, .32, 2.45);
  await hall.end(); daylight(S, 'h0', P.way, bays.map(([a, b]) => [[right - .05, y + .02, a], [right - .05, y + .02, b], [right - .05, y + 2.75, b], [right - .05, y + 2.75, a]]), 1.2);
  F.link('h0', 'h0s0'); F.link('h0s0', P.zone); if (!d) return;
  const path = new Way([[d.lx, d.lz], P.way.out(right, at)]), mid = hall.gate.mid(3), side = P.strips[0].wall || 1; way(S, d, path, [[1.2, 0]], 'e0', { y, wall: [[0, 9, granite]], floor: mat(FLOOR), roof: slab, h: 2.6 }); F.link('h0', 'e0');
  route(S, d, [P.zone, 'h0s0', 'h0', 'e0'], P.zone, side, [P.way.out(0, 40), P.way.out(0, TOP - .4), P.way.out(0, FOOT + .6), P.way.out(0, 66), P.way.out(gate - 1.75, first + 3.22), P.way.out(gate + 1.75, first + 3.22), P.way.out(6.4, 70.4), P.way.out(right - 1.3, at)], path);
}
/** How far along the platforms a door lies. */
const inHall = (way, d) => { let best = 74, near = 1e9; for (let z = 60; z < 78; z += .1) { const [x, q] = way.out(0, z), r = Math.hypot(x - d.lx, q - d.lz); if (r < near) { near = r; best = z; } } return best; };

export async function stage(K, S, P, cut) {
  const st = new Stage(K, S, { ...P, V: { ...P.V, line: { ...P.V.line, color: RED } } }, cut), mat = o => finish(S, o.kind, o.color, o), Z0 = -END, half = st.half, W = st.sides[0].W, floor = mat(FLOOR), rim = mat({ kind: 'stone', color: '#c9c4b5', joint: '#97917f', size: [60, 60], gap: .2, gloss: .8 }), groove = mat({ kind: 'plain', color: '#2c2a26' }), strip = mat({ kind: 'tile', color: '#aba99f', joint: '#4a4841', size: [40, 9], gap: .9, gloss: .6 }), concrete = mat({ kind: 'concrete', color: '#8f8a7d', size: [0, 0] }), soot = mat({ kind: 'concrete', color: '#2d2b28', size: [0, 0] }), tube = mat({ kind: 'paint', color: '#2a2b2d', gloss: .45 }), bar = mat({ kind: 'paint', color: '#17181a', gloss: .3 }), steel = mat({ ...STEEL, size: [150, 300] }), bright = mat({ kind: 'metal', color: '#b4b7b8', gloss: .8 }), granite = mat(GRANITE), grey = mat({ kind: 'paint', color: '#6f7270', gloss: .4 }), lintel = mat({ kind: 'paint', color: '#111213', gloss: .4 });
  const R = st.room({ x0: -WALL - .3, x1: WALL + .3, h: ROOF, tubes: [-1, 1].flatMap(e => [[e * (W - .3), 3.12, Z0 + .5, half - .5, -2.5, .06], [e * (W - .3), 3.12, Z0 + .5, half - .5, .3, .2]]), amb: [.045, .046, .047], room: [[.03, .03, .03], [.2, .21, .22], [.05, .05, .05]] }); R.light.day = { x: WALL - 1, y: P.y + 4.4, z: 0, w: 2, l: 96 };
  for (const a of st.sides) a.R = R;

  R.solid(s => {
    const lay = (a, u0, u1, z0, z1, f, y = 0) => st.skin(s, a, [[u0, y], [u1, y]], z0, z1, f, { v: u0 });
    for (const a of st.sides) { lay(a, 0, .62, Z0, half, rim); st.skin(s, a, [[0, -.17], [0, 0]], Z0, half, rim); for (const u of [.26, .37, .62]) lay(a, u, u + .03, Z0, END, groove, .0025); lay(a, .62, a.W, Z0, TOP, floor); lay(a, .62, a.W - SIDE, TOP, TOP + WELL, floor); lay(a, .62, a.W, TOP + WELL, half, floor); lay(a, 1.3, 1.72, Z0, TOP - 1.4, strip, .003); st.under(s, a, { z0: Z0, z1: half, color: '#1b1a18' }); }
    s.floor(-1.7, TOP - 1.5, 1.7, TOP - .3, .0032, strip); for (const [i, x0, x1] of [[0, -WALL, -W + .3], [1, W - .3, WALL]]) st.rails(s, { x0, x1, tracks: [st.P.tracks[i]], bed: 'ballast', color: '#3a342d' }); });
  R.solid(s => {
    s.ceil(-WALL - .3, -half, WALL + .3, half, ROOF, soot); for (let z = -half + .7; z < half; z += 1.3) s.rod([-W - .4, 3.62, z], [W + .4, 3.62, z], .11, tube, 10); for (let z = -half + 3.6; z < half; z += BAY) s.box(-WALL, ROOF - .55, z - .25, WALL, ROOF, z + .25, soot, 'Y'); for (const x of st.P.tracks) st.wire(s, x, () => ROOF, { y: 4.35 });
    for (const a of st.sides) { st.tray(s, st.X(a, .3), 3.12, Z0 + .5, half - .5, { w: .13, color: '#8f9190' }); } });
  for (const a of st.sides) st.band(R, inward(a), { at: [.12, 2.8], h: .42, strip: .2, thick: .05, lean: .06, z0: Z0 + 1, z1: END + 6 });
  R.solid(s => { for (const e of [-1, 1]) box(s, e, { concrete, soot, bar, half }); }); panes(S, st);

  R.solid(s => {
    const face = (e, z, f, x0 = -W, x1 = W, y0 = 0, y1 = 3.1) => e > 0 ? s.wall([x1, z], [x0, z], y0, y1, f) : s.wall([x0, z], [x1, z], y0, y1, f);
    face(1, half - .02, steel); face(-1, Z0, steel); for (const e of [-1, 1]) for (const [p, q] of [[-WALL, -W], [W, WALL]]) face(e, e * half, bar, p, q, 4.3, ROOF); face(1, half - .04, grey, -3.2, -1.7, .02, 2.1); face(1, half - .05, bar, 1.2, 2.5, .02, 2.25); face(1, half - .06, bright, 1.28, 1.83, .06, 2.1); face(1, half - .06, bright, 1.87, 2.42, .06, 2.1); face(-1, Z0 + .02, grey, 1.4, 2.4, .02, 2.1); });
  R.solid(s => {
    const post = (x, z) => s.rod([x, 0, z], [x, 1.28, z], .028, bright, 8); for (const e of [-1, 1]) { for (let z = END + .4; z < half - .3; z += 1.5) post(e * (W - .1), z); s.rod([e * (W - .1), 1.02, END + .4], [e * (W - .1), 1.02, half - .1], .026, bright, 8); for (let z = TOP; z <= TOP + WELL + .01; z += WELL / 5) post(e * SIDE, z); s.rod([e * SIDE, 1.02, TOP], [e * SIDE, 1.02, TOP + WELL], .026, bright, 8); } for (const x of [-1.25, 0, 1.25]) post(x, TOP + WELL); s.rod([-SIDE, 1.02, TOP + WELL], [SIDE, 1.02, TOP + WELL], .026, bright, 8);
    s.wall([-SIDE, TOP + WELL], [SIDE, TOP + WELL], -2.15, 0, lintel); });
  const glass = mat({ kind: 'plain', color: '#bcd2cf', gloss: 1 }); R.pane(s => { for (const e of [-1, 1]) { const x = e * (W - .1); s.box(x - .006, .1, END + .4, x + .006, 1.24, half - .1, glass, 'yYzZ'); s.box(e * SIDE - .006, .1, TOP, e * SIDE + .006, 1.0, TOP + WELL, glass, 'yYzZ'); } s.box(-SIDE, .1, TOP + WELL - .006, SIDE, 1.0, TOP + WELL + .006, glass, 'xXyY'); });

  const plans = [LETTERS.plan(S.sheet, 0), LETTERS.plan(S.sheet, 1)], seat = mat({ kind: 'paint', color: '#55585a', gloss: .4 }), benches = [-38, -24, 6, 22, 36];
  R.solid(s => { s.box(-.55, 0, -12.6, .55, 2.75, -9.4, steel, 'y'); for (const z of benches) { for (const e of [-1, 1]) s.box(Math.min(e * .06, e * .55), .42, z - 1.6, Math.max(e * .06, e * .55), .47, z + 1.6, seat); s.box(-.05, .47, z - 1.6, .05, .86, z + 1.6, seat); for (const u of [-1.2, 1.2]) s.box(-.4, 0, z + u - .04, .4, .42, z + u + .04, bright, 'yY'); } });
  R.pic(s => { for (const e of [-1, 1]) for (const i of [0, 1]) { const r = plans[i], m = -11 + (i ? .76 : -.76) * e, x = e * .556, q = [[x, 1.0, m + e * .7], [x, 1.0, m - e * .7], [x, 2.35, m - e * .7], [x, 2.35, m + e * .7]]; s.quad(...q, 0, { k: .12, uv: [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]] }); } });
  help(R, st, 0, -8.7); solid(st, -.55, -12.6, .55, -9.4, 2.7); for (const z of benches) { solid(st, -.55, z - 1.6, .55, z + 1.6, .47); for (const a of st.sides) st.sits(a, z - 1.5, z + 1.5, a.W - .32, .47, .8); }
  const top = () => 3.62, go = st.sides.map(a => LETTERS.out(S.sheet, 'Riera de Tena', a.d > 0 ? 1 : -1)); for (const [i, z] of [[0, -30], [1, 28], [0, 44]]) st.sign(R, 0, 2.62, z, go[i], go[i], 2.3, .3, top); for (const a of st.sides) st.screens(R, a, [-18, 14, 40].map(z => [st.X(a, 2.6), 2.62, z]), top);
  walk(st, W); await climb(K, S, st, { granite, bright }); await st.done();
}

/** One long wall of the box: concrete legs in a row of triangles, behind them the net of bars that holds the glass; e: 1 the side of the square. */
function box(s, e, { concrete, soot, bar, half }) {
  const x = e * WALL, inn = e * (WALL - .42), low = -1.36, high = ROOF - .5, wide = .34, strut = (z0, y0, z1, y1) => { const q = [[inn, y0, z0 - wide], [inn, y0, z0 + wide], [inn, y1, z1 + wide], [inn, y1, z1 - wide]]; s.quad(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), concrete); for (const d of [-1, 1]) { const p = [[inn, y0, z0 + d * wide], [x, y0, z0 + d * wide], [x, y1, z1 + d * wide], [inn, y1, z1 + d * wide]]; s.quad(...(d * e > 0 ? p : [p[1], p[0], p[3], p[2]]), concrete); } };
  s.box(Math.min(inn, x), high, -half, Math.max(inn, x), ROOF, half, concrete, 'Y'); s.box(Math.min(inn, x), low, -half, Math.max(inn, x), -.75, half, soot, 'y');
  for (let z = -half; z < half - 1; z += BAY) { strut(z, -.75, z + BAY / 2, high); strut(z + BAY, -.75, z + BAY / 2, high); for (let k = 1; k < 4; k++) { const y = -.75 + (high + .75) * k / 4; s.rod([x - e * .16, y, z], [x - e * .16, y, z + BAY], .03, bar, 4); } for (let k = -2; k < 4; k++) for (const d of [-1, 1]) { const a = z + k * BAY / 4, b = a + d * BAY / 2; s.rod([x - e * .16, -.75, a], [x - e * .16, high, b], .026, bar, 4); } }
}
/** The glass itself: bright towards the square, towards the other railway nearly dark; here and there the scrawls of others. */
function panes(S, st) {
  const { half } = st, r = dice(29); for (const [e, k] of [[1, 1.5], [-1, .035]]) { const L = [], put = (z0, z1, y0, y1, d, hue) => { const x = e * (WALL - .1 - d), [p, q] = e > 0 ? [z0, z1] : [z1, z0]; L.push([[x, st.y + y0, p], [x, st.y + y0, q], [x, st.y + y1, q], [x, st.y + y1, p], hue]); };
    for (let z = -half; z < half - .1; z += BAY / 2) { const m = (.75 + r() * .3) * (r() < .2 ? .12 : 1); put(z, Math.min(half, z + BAY / 2), -.75, ROOF - .5, 0, [m, m, m]); }
    for (let z = -half + 3; z < half - 5; z += 4 + r() * 6) { const w = 1.6 + r() * 2, hue = [[.5, .12, .55], [.1, .4, .5], [.75, .1, .12], [.08, .08, .1], [.85, .5, .1]][Math.floor(r() * 5)]; for (let i = 0; i < 6; i++) { const a = z + i * w / 6, h = .8 + r() * .9; put(a, a + w / 6 * .8, -.5 + r() * .3, h, .03, hue); put(a + .05, a + w / 6 * .8 - .05, -.3 + r() * .3, h - .12, .05, i % 2 ? [.85, .85, .88] : hue.map(v => v * 1.6)); } }
    daylight(S, st.zone, st.way, L, k); }
}
/** Where she walks up here: the island with its hole over the stairs. */
function walk(st, W) {
  const F = st.S.floors, { way, y, half } = st, flat = (x0, z0, x1, z1) => F.lay(way, x0, z1, x1, z0, y, y, { top: 3.2, sound: 'stone' }), wall = (a, b, o) => F.fence(way, a, b, y - .2, y + 2, o); F.in(st.zone);
  flat(-W, -END, W, TOP); flat(-W, TOP - .02, -SIDE, TOP + WELL + .02); flat(SIDE, TOP - .02, W, TOP + WELL + .02); flat(-W, TOP + WELL, W, half);
  for (const e of [-1, 1]) { wall([e * (W - .02), END], [e * (W - .02), -END], { edge: true }); wall([e * (W - .1), END], [e * (W - .1), half]); wall([e * SIDE, TOP], [e * SIDE, TOP + WELL]); } wall([-SIDE, TOP + WELL], [SIDE, TOP + WELL]); wall([-W, -END], [W, -END]); wall([-W, half], [W, half]);
  for (let i = 0; i < 12; i++) { const [px, pz] = way.out((i % 2 ? 1 : -1) * (1.7 + (i * 37 % 10) / 9), -44 + i * 7.6); st.S.spots.push({ ...st.S.world(px, y, pz, 0), side: 1, part: st.line.id, zone: st.zone }); }
}
/** The stairs and the two escalators between the hall and the island, with sides of glass. */
async function climb(K, S, st, { granite, bright }) {
  const { P } = st, F = S.floors, zone = 'h0s0', y = -FALL, mat = o => finish(S, o.kind, o.color, o); F.in(zone);
  const light = { box: [-SIDE, y, TOP, SIDE, 1, FOOT], tubes: [[-1.2, .9, TOP, -1.2, -1.9, TOP + WELL, 1.0, .06], [1.2, .9, TOP, 1.2, -1.9, TOP + WELL, 1.0, .06]], amb: [.07, .071, .073], room: [[.05, .05, .05], [.2, .2, .2], [.06, .06, .06]], zone, pane: true };
  S.room(light, s => s.along(P.way, () => { stairs(s, { riser: mat({ kind: 'plain', color: '#5f5e59' }), tread: mat({ kind: 'stone', color: '#a19f97', joint: '#7a7871', size: [110, 30], gloss: .3 }), nose: mat({ kind: 'ribs', color: '#d3cfc2', size: [1.2, 1] }) }, -1.12, 1.12, FOOT, y, TOP, 0);
    for (const e of [-1, 1]) { const x = e * SIDE, a = [x, TOP + WELL], b = [x, TOP]; s.wall(...(e > 0 ? [b, a] : [a, b]), y, 0, granite); rail(s, [[e * 1.1, y, FOOT + .3], [e * 1.1, 0, TOP - .2]], bright, { every: 1.4 }); } }));
  F.lay(P.way, -1.12, FOOT, 1.12, TOP, P.y + y, P.y, { steps: 32, top: 3 }); for (const e of [-1, 1]) F.fence(P.way, [e * SIDE, FOOT], [e * SIDE, TOP], y - .3, 1);
  const [ax, az] = P.way.out(0, FOOT + 2), [bx, bz] = P.way.out(0, TOP - 2), { Way } = await import('../kit/shape.js'), up = new Way([[ax, az], [bx, bz]]); for (const [x, run] of [[-1.8, 1], [1.8, -1]]) { F.in(zone); escalator(S, up, x, 1.0, RUN + 3.0, y, 0, run, light); }
}
