// What the stations of L1 share: vaults over the tracks, fat air ducts, wall fields between piers, and halls for the stations beyond the edge of the street map.
import * as THREE from 'three'; import { aloof } from '../../../land.js'; import { COMMON } from '../../kit/surface.js'; import { hall, passage, flights } from '../../kit/halls.js'; import { breath, Way } from '../../kit/shape.js'; import { Hall, doors, finish } from './hall.js'; import { usual, close, dice, LETTERS } from './usual.js'; import { dressing } from './halls.js'; import { drinks } from './signs.js';

/** The orange red of the bands of L1. */
export const RED = '#d42a1a';
/** usual() for a station of L1: its band is orange red (`red` for another shade, where lamps hang close to it); `mouth` says how the tunnel opens at both ends ([{ x, r, ys, ry }], see Stage.mouth); `lamps(a)` gives each side its own rows of tubes [[u or -(metres from the wall), y, power, warm, { w, color, bare, z: [from, to] }], ...] in place of `rows`, at most ten in all. */
export function nave(K, S, P, cut, o) {
  const made = usual(K, S, { ...P, V: { ...P.V, line: { ...P.V.line, color: o.red ?? RED } } }, cut, o.lamps ? { ...o, tray: null } : o), { st, R } = made;
  if (o.mouth) { const draw = st.mouth.bind(st); st.mouth = (s, e, x0, x1, y1, f) => draw(s, e, x0, x1, y1, f, o.mouth.map(h => ({ ...h }))); }
  if (o.lamps) {
    const { half } = st, rows = st.sides.flatMap(a => o.lamps(a).map(([u, ...rest]) => [st.X(a, u < 0 ? a.W + u : u), ...rest]));
    const reach = look => look?.z ?? [-half + .3, half - .3];
    R.light.tubes = rows.map(([x, y, p, warm = .06, look]) => { const [z0, z1] = reach(look); return [x, st.y + y, z1, x, st.y + y, z0, p, warm]; });
    R.solid(s => { for (const [x, y, , , look = {}] of rows) if (!look.bare) st.tray(s, x, y, ...reach(look), { w: .1, color: '#4b4d4d', hang: x => st.vault?.(x) ?? st.H, ...look }); });
  }
  return made;
}

/** Glass with nothing but the sky behind it, as bright as the hour (k: how much of it comes in). panes: [[a, b, c, d, colour?], ...], corners [x, y, z] along the way, counter-clockwise as one sees them from inside; y from the floor of the station. */
export function daylight(S, zone, way, panes, k = 1) {
  const position = [], tint = []; for (const [a, b, c, d, hue = [1, 1, 1]] of panes) for (const [x, y, z] of [a, b, c, a, c, d]) { const [X, Z] = way.out(x, z); position.push(X, y, Z); tint.push(...hue); }
  const shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); shape.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  const look = aloof(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false })), mesh = new THREE.Mesh(shape, look); mesh.matrixAutoUpdate = false; mesh.userData.zone = zone; S.group.add(mesh); if (!S.zones.has(zone)) S.zones.set(zone, []); S.zones.get(zone).push(mesh);
  S.ticks.push(() => { const { x, y, z } = COMMON.uSky.value; look.color.setRGB(x * k, y * k, z * k); });
}

/** The side of an island seen from its middle: what is set on it at [-u, y] stands u metres in from the rim and faces the people on the island. */
export const inward = a => ({ ...a, d: -a.d });
/** Nobody walks through what stands on an island between x0 and x1, z0 and z1, h metres high. */
export function solid(st, x0, z0, x1, z1, h = 1) { const F = st.S.floors, c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; F.in(st.zone); for (let i = 0; i < 4; i++) F.fence(st.way, c[i], c[(i + 1) % 4], st.y, st.y + h); }
/** A machine that sells drinks, in the middle of an island, its front towards +z or -z (e). */
export function vendor(R, st, x, z, e = 1) {
  const body = st.mat('paint', '#85888a', { gloss: .6 }), r = drinks(st.S.sheet), w = .46, d = .4, u = e > 0 ? [r[0], r[2]] : [r[2], r[0]];
  R.solid(s => s.box(x - w, .03, z - d, x + w, 1.95, z + d, body, 'y')); R.pic(s => { const Z = z + e * (d + .004), q = [[x - w, .06, Z], [x + w, .06, Z], [x + w, 1.93, Z], [x - w, 1.93, Z]], uv = [[u[0], r[1]], [u[1], r[1]], [u[1], r[3]], [u[0], r[3]]]; s.quad(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), 0, { k: .6, uv: e > 0 ? uv : [uv[1], uv[0], uv[3], uv[2]] }); });
  solid(st, x - w, z - d, x + w, z + d, 2);
}

/** Halls that still have the white gates of the eighties: `dress` of the station's file. columns: where round grey pillars stand, [[u, v], ...]. */
export const oldHall = ({ columns = [], r = .42, pillar = '#3c3d3f' } = {}) => dressing({ '*': {
  beams: { f: { kind: 'paint', color: '#151515', gloss: .2 }, every: 2.1, h: .1, w: .3 }, ...(columns.length && { columns: { f: { kind: 'paint', color: pillar, gloss: .35 }, r, at: columns } }),
  more: (k, { row: [g0, n, pitch], gz, y }, fin) => { const white = fin({ kind: 'paint', color: '#d9d9d3', gloss: .5 }), foot = fin({ kind: 'paint', color: '#59646b', gloss: .4 }); for (let j = 0; j <= n; j++) { const x = g0 + j * pitch; k.box(x - .15, y + .16, gz - .86, x + .15, y + 1.105, gz + .86, white, 'y'); k.box(x - .152, y, gz - .862, x + .152, y + .16, gz + .862, foot, 'y'); } } } });
/** Small ribbed tiles, the floor of those halls. */
export const RIBBED = { kind: 'tile', color: '#4e4c49', joint: '#2a2927', size: [7, 7], gap: .7, gloss: .55 };
/** Light of a hall under a black ceiling. */
export const DUSK = { amb: [.05, .05, .048], room: [[.02, .02, .02], [.2, .2, .19], [.04, .04, .04]] };

/** Height of a vault from x0 to x1: `from` at its feet, `top` at its crown; pow 2 is an ellipse, more is flatter. */
export const crown = (x0, x1, from, top, pow = 2) => x => from + (top - from) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs((x - (x0 + x1) / 2) / ((x1 - x0) / 2))), pow)), 1 / pow);
const across = (x0, x1, y, n, down = 0) => Array.from({ length: n + 1 }, (_, i) => { const x = (x0 + x1) / 2 + ((x1 - x0) / 2 - down) * Math.cos(Math.PI * i / n); return [x, y(x) - down]; });

/** A roof for usual(): one vault from wall to wall. arches: { every, w, deep, f }, thin ribs under it; more(s, st, y) adds what hangs there, y(x) is the height of the vault. */
export const vault = ({ f, from = 2.7, pow = 2, n = 28, arches = null, more = null }) => (s, st, sides, x0, x1) => {
  const { half } = st, y = st.vault = crown(x0, x1, from, st.H, pow);
  st.skin(s, null, across(x0, x1, y, n), -half, half, f);
  if (arches) for (let z = -half + arches.every / 2; z < half; z += arches.every) rib(s, st, across(x0, x1, y, n, arches.deep), across(x0, x1, y, n), z, arches.w / 2, arches.f);
  more?.(s, st, y);
};
function rib(s, st, inner, outer, z, w, f) {
  st.skin(s, null, inner, z - w, z + w, f);
  for (let i = 1; i < inner.length; i++) for (const e of [-1, 1]) { const q = [[...inner[i - 1], z + e * w], [...inner[i], z + e * w], [...outer[i], z + e * w], [...outer[i - 1], z + e * w]]; s.quad(...(e < 0 ? q : q.reverse()), f); }
}

/** A round air duct along the platforms, in pieces with a seam at every joint and a grille under each other one. */
export function duct(s, st, x, y, r, { f, seam, grille = null, piece = 2.6, z0 = -st.half, z1 = st.half, hang = null }) {
  s.rod([x, y, z0], [x, y, z1], r, f, 20);
  for (let z = z0 + piece, i = 0; z < z1; z += piece, i++) {
    s.rod([x, y, z - .04], [x, y, z + .04], r + .014, seam, 20, r + .014, true);
    if (grille && i % 2) s.box(x - .24, y - r - .1, z + .7, x + .24, y - r + .03, z + 1.7, grille);
    if (hang) s.rod([x, y + r, z], [x, hang(x), z], .012, seam, 5);
  }
}

/** The yellow column for help that stands free on an island. */
export function help(R, st, x, z) {
  const yellow = st.mat('paint', '#f0c400', { gloss: .55 }), black = st.mat('paint', '#131313', { gloss: .55 }), r = LETTERS.sos(st.S.sheet);
  R.solid(s => { s.rod([x, 0, z], [x, .5, z], .13, black, 16); s.rod([x, .5, z], [x, 2.2, z], .13, yellow, 16); s.box(x - .07, 1, z + .1, x + .07, 1.55, z + .16, black); s.box(x - .3, 2.2, z - .13, x + .3, 2.52, z + .13, yellow); });
  R.pic(s => { for (const e of [-1, 1]) { const Z = z + e * .134, q = [[x - .27, 2.23, Z], [x + .27, 2.23, Z], [x + .27, 2.49, Z], [x - .27, 2.49, Z]], uv = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]; s.quad(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), 0, { k: .7, uv }); } });
  solid(st, x - .15, z - .15, x + .15, z + .15, 2.2);
}

/** Splits the free pieces of a wall into fields of about `wide` metres with piers `pier` wide between them: put(z0, z1) draws a field, post(z0, z1) a pier. */
export function fields(st, a, { wide, pier, off = 0, also = [], put, post }) {
  const step = wide + pier;
  for (const [p, q] of st.left(a, -st.half, st.half, [...(a.mod || []), ...also])) {
    for (let z = -st.half + off - step; z < q; z += step) {
      const cut = (m, n, draw) => { const lo = Math.max(p, m), hi = Math.min(q, n); if (hi - lo > .02) draw?.(lo, hi); };
      cut(z, z + wide, put); cut(z + wide, z + step, post);
    }
  }
}

/** The name band in boards with gaps between them, as the stations of the eighties have it: at [u, y] of its lower edge, [[z0, z1, 'name' | 'map'], ...]. */
export function boards(R, st, a, list, { at, h = .34, strip = .2, lean = 0, thick = .06 }) {
  const stops = LETTERS.stops(st.S.sheet, st.line, a.stops, st.name), back = st.mat('paint', '#101112', { gloss: .4 }), [u, y] = at, top = [u - lean, y + h + strip];
  for (const [z0, z1, kind] of list) {
    if (kind === 'name') { st.band(R, a, { z0, z1, at, h, strip, lean, thick, stops: false }); continue; }
    R.solid(s => st.box(s, a, u - lean, u + thick, y, y + h + strip, z0, z1, back)); R.pic(s => st.pic(s, a, stops, z0 + .05, z1 - .05, [u - lean - .006, y + .02], [top[0] - .006, top[1] - .02], .3));
  }
}

/** A floor of cubes seen from the corner: three diamonds each, side metres long, between u0 and u1 of one side; k(colour 0..2) gives the finish. */
export function cubes(s, st, a, u0, u1, side, k) {
  const c = side * Math.sqrt(3) / 2, dx = 2 * c, dz = 1.5 * side, x = u => st.X(a, u), rows = Math.ceil(2 * st.half / dz) + 1;
  const put = (pts, f) => { let P = pts; for (const [v, sign] of [[u0, 1], [u1, -1]]) { const Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], d = (p[0] - v) * sign, e = (q[0] - v) * sign; if (d >= 0) Q.push(p); if (d * e < 0) Q.push([p[0] + (q[0] - p[0]) * d / (d - e), p[1] + (q[1] - p[1]) * d / (d - e)]); }); P = Q; if (P.length < 3) return; }
    P = P.map(([u, z]) => [x(u), .0015, Math.max(-st.half, Math.min(st.half, z))]); if (a.d < 0) P.reverse(); for (let i = 2; i < P.length; i += 2) s.quad(P[0], P[i - 1], P[i], P[i + 1] || P[i], f); };
  for (let j = 0; j <= rows; j++) for (let i = 0, u = u0 - dx + (j % 2) * c; u < u1 + dx; u += dx, i++) { const z = -st.half + j * dz, p = [[0, -side], [c, -side / 2], [c, side / 2], [0, side], [-c, side / 2], [-c, -side / 2]].map(([m, n]) => [u + m, z + n]), o = [u, z]; put([o, p[1], p[0], p[5]], k(0)); put([o, p[3], p[2], p[1]], k(1)); put([o, p[5], p[4], p[3]], k(2)); }
}

const mean = (L, f) => L.reduce((n, q) => n + f(q), 0) / (L.length || 1);
/**
 * The hall over the middle of the platforms: from an opening in the wall of each of them stairs and an escalator climb beside it to a gallery above the tracks; from there one comes to the gates and, where the street map has them, to the doors.
 * With `rise` below nought the gallery lies under the tracks and the stairs lead down to it.
 * o: { z: middle of the gallery along the platform, dir: 1 or -1, the way along z in which the stairs go down, out: 1 or -1, the side of the tracks on which the gates lie, look: { wall: [[from, to, finish], ...], floor, roof, step }, high: height of the gallery, more(gallery), rise: metres over the platforms if not from the facts, fact: which hall of the facts }
 */
export async function midway(K, S, below, { z, dir = 1, out = 1, look, high = 2.9, more = null, rise: given, fact = S.facts.halls[0] }) {
  const P = S.parts[0], F = S.floors, D = Object.values(doors(S)), ground = D.length ? mean(D, d => d.top) : P.y + (P.part.depth || 8), rise = given ?? Math.max(4.75, ground - (fact.depth || 4) - P.y), y = P.y + rise, half = 5.2, lane = 2.1, zs = z + dir * 2.4, zp = z - dir * 2.5, [[run]] = flights(rise, 99), foot = zs + dir * (run + 3.4), place = (x, z) => P.way.out(x, z);
  S.street = D; S.plans ||= []; S.links ||= []; S.rooms ??= new Map(); const n = S.plans.length, above = `h${n + 1}`;
  const gallery = new Hall(K, S, { way: P.way, zone: above, y, h: high, rects: [[-half, z - 4.5, half, z + 4.5]], ring: [[-half, z - 4.5], [half, z - 4.5], [half, z + 4.5], [-half, z + 4.5]], gaps: [{ x: -half, z: zs, w: 1.7, h: 2.5 }, { x: half, z: zs, w: 1.7, h: 2.5 }, { x: out * half, z: zp, w: 1.5, h: 2.4 }], tubes: [[-3, high - .22, z - 4, -3, high - .22, z + 4, 1.2], [0, high - .22, z - 4, 0, high - .22, z + 4, 1.2], [3, high - .22, z - 4, 3, high - .22, z + 4, 1.2]], amb: [.06, .06, .058], ...look });
  more?.(gallery); await gallery.end(); const stairs = [];
  for (const q of P.strips) { const d = q.wall, wall = d > 0 ? q.x1 : q.x0, way = Way.round([[wall, foot], [wall + d * lane, foot], [wall + d * lane, zs], [d * half, zs]].map(p => place(...p)), 1.5), zone = `${above}s${stairs.length}`; P.holes.push({ side: d, z0: foot - 1.7, z1: foot + 1.7 });
    passage(S, way, { ...look, y: P.y, segs: [[3, 0], [run, rise]], w: 1.7, zone, h: 2.5, esc: true }); await breath(); F.link(P.zone, zone); F.link(zone, above); const pts = [place(wall - d * 1.4, foot)]; for (let s = 0; s <= way.s1; s += 1.5) { const o = way.at(s); pts.push([o.x, o.z]); } stairs.push({ d, zone, pts: [...pts, place(d * (half - 1.4), zs)] }); }
  const sideways = -dir * out, door = place(out * half, zp), before = place(out * (half - 1), zp), to = new Way([[door[0] + (before[0] - door[0]) * 10, door[1] + (before[1] - door[1]) * 10], door]), over = { ...P, part: { ...P.part, shape: 'box' }, way: to, half: 10, y, zone: above, strips: [{ x0: -1.65, x1: 1.65, wall: 1, rims: [] }], holes: [], tracks: [sideways > 0 ? -99 : 99] }, [x0, z0] = place(out * 20, z), plan = { ...fact, D, P: over, e: -1, x: D.length ? mean(D, d => d.lx) : x0, z: D.length ? mean(D, d => d.lz) : z0, top: given === undefined ? ground : y + 4.5, depth: 1.5 };
  S.plans.push(plan); const R = await hall(S, plan, n, below); if (R) S.rooms.set(fact.id, R);
  const ways = S.routes.filter(r => r.part === above); S.routes = S.routes.filter(r => r.part !== above); for (const r of ways) for (const q of stairs) S.routes.push({ ...r, part: P.zone, side: q.d, zones: [P.zone, q.zone, r.zones[2], r.zones[3]], pts: [...q.pts.map(([x, z]) => S.world(x, 0, z)), ...r.pts] });
}

/**
 * Platforms of the eighties: small tiles between piers, a shelf to sit on, lamps in two rows under a black ceiling with bars and boxes. Gives { st, R } as nave() does.
 * o besides that of nave(): { tile, foot, pier: { f, every, w, deep } or null, shelf: { f, y, deep, thick, along: from end to end }, ads: [bay, ...] with a lit case before the pier, boxes: colour of what hangs over the platform }
 */
export function tiled(K, S, P, cut, o) {
  const { half } = P, mat = (kind, color, m) => finish(S, kind, color, m), { pier, shelf, ads = [] } = o, bay = pier?.every ?? 6.2, n = Math.max(1, Math.round(2 * half / bay)), step = 2 * half / n, at = i => -half + i * step, dark = mat('paint', '#1a1a1b', { gloss: .25 }), box = mat('paint', o.boxes ?? '#55585a', { gloss: .35 }), info = o.info ?? (a => ({ z: a.d * 5, l: 3.4, deep: .36, top: 2.6, color: '#dcdbd5' }));
  const made = nave(K, S, P, cut, { h: 4.4, at: 2.34, wire: 3.55, beams: 3.9, bed: 'slab', bedColor: '#34302c', amb: [.032, .031, .03], mirror: [[.02, .02, .02], [.22, .215, .2], [.02, .02, .02]], lamps: () => [[-.5, 2.96, -1.9, .06, { color: '#2f3031' }], [.62, 3.12, -2.3, .06, { w: .13, color: '#4b4d4e' }]], info,
    wall: (s, a, L, st) => {
      for (const [p, q] of L) { st.skin(s, a, [[a.W, o.foot ? .16 : 0], [a.W, 2.36]], p, q, o.tile); if (o.foot) st.skin(s, a, [[a.W - .015, 0], [a.W - .015, .16]], p, q, o.foot); }
      if (pier) for (let i = 1; i < n; i++) for (const [p, q] of st.left(a, at(i) - pier.w / 2, at(i) + pier.w / 2, a.mod)) st.box(s, a, a.W - pier.deep, a.W, 0, 2.36, p, q, pier.f, 'yY');
      if (shelf) for (let i = 0; i < n; i++) if (shelf.along || i % 2 === (a.d > 0 ? 0 : 1)) for (const [p, q] of st.left(a, at(i) + (pier ? pier.w / 2 : .5), at(i + 1) - (pier ? pier.w / 2 : .5), a.mod)) { st.box(s, a, a.W - shelf.deep, a.W, shelf.y - shelf.thick, shelf.y, p, q, shelf.f); if (shelf.solid) st.box(s, a, a.W - shelf.deep + .08, a.W, 0, shelf.y - shelf.thick, p, q, shelf.f, 'yY'); else for (let z = p + .4; z < q; z += 1.6) st.box(s, a, a.W - shelf.deep + .1, a.W, .1, shelf.y - shelf.thick, z - .025, z + .025, dark, 'Y'); }
    }, ...o }), { st, R } = made;
  for (const a of st.sides) {
    if (shelf) for (let i = 0; i < n; i++) if (shelf.along || i % 2 === (a.d > 0 ? 0 : 1)) for (const [p, q] of st.left(a, at(i) + .5, at(i + 1) - .5, a.mod)) if (q - p > .8) st.sits(a, p, q, a.W - shelf.deep * .55, shelf.y, 1.1);
    for (const i of ads) { const z = at(a.d > 0 ? i : n - i); if (st.left(a, z - .8, z + .8, a.mod).length === 1 && !st.gone(a, z - .8, z + .8)) st.poster(R, a, z, (i + (a.d > 0 ? 0 : 2)) % 6, { w: 1.15, h: 1.75, y: .32, u: a.W - (pier?.deep ?? 0), glow: .8 }); }
    R.solid(s => { for (let z = -half + 1.9; z < half; z += 3.9) { const [p, q] = [st.X(a, .2), st.X(a, a.W - .3)].sort((m, n) => m - n); s.box(p, 3.5, z - .045, q, 3.58, z + .045, box); const b = st.X(a, a.W * .55); if (Math.round(z * 2) % 3) s.box(b - .2, 3.2, z + .4, b + .2, 3.5, z + .85, box); } const m = st.X(a, a.W * .72); s.box(m - .12, 3.42, -half, m + .12, 3.48, half, box); });
  }
  return { ...made, at, n };
}

/** Finishes of the stations opened in 1987 between Torrassa and Av. Carrilet: small white bricks, white mosaic, sand-coloured terrazzo, slate-grey hall tiles. */
export const BRICK = { kind: 'tile', color: '#e6e3db', joint: '#b3afa5', size: [15, 7.5], gap: .35, gloss: .7, bond: true }, MOSAIC = { kind: 'tile', color: '#dedbd3', joint: '#4f4c45', size: [7, 7], gap: .6, gloss: .6 }, SAND = { kind: 'terrazzo', color: '#a8987a', joint: '#7d7059', size: [40, 40], gap: .12, gloss: 1.1 }, SLATE = { kind: 'tile', color: '#4c4b49', joint: '#2b2a28', size: [30, 30], gap: .4, gloss: .7 };
/** The platforms that Florida and Can Serra have in common, tiled() with a red floor under a black vault of blocks; o changes what differs. */
export function redFloor(K, S, P, cut, o) {
  const mat = q => finish(S, q.kind, q.color, q), block = mat({ kind: 'concrete', color: '#57504a', size: [48, 120], gloss: .05 });
  return tiled(K, S, P, cut, { h: 5.5, wire: 4.35, beams: 0, roof: vault({ f: block, from: 2.7, pow: 2.2 }), tile: mat(BRICK), pier: { f: mat(MOSAIC), every: 6.4, w: .72, deep: .5 }, ends: mat(BRICK), boxes: '#3b3735', bedColor: '#3b342e',
    lamps: () => [[-.5, 2.96, -1.9, .06, { color: '#2f3031' }], [.62, 3.12, -2.3, .06, { w: .13, color: '#4b4d4e' }], [1.5, 3.9, .22, .4, { bare: true }]],
    deck: { field: mat({ kind: 'concrete', color: '#8c2f27', size: [0, 0], gloss: 1.3 }), edge: mat({ kind: 'stone', color: '#d6d1c4', joint: '#a8a294', size: [60, 60], gap: .2, gloss: .5 }), w: .42, lines: [], guide: [1.72, 2.2], strip: mat({ kind: 'tile', color: '#d8d3c5', joint: '#6b665b', size: [40, 10], gap: .9, gloss: .5 }) },
    band: { h: .38, strip: .2, lean: .06, out: .52 }, signAt: 2.3, ...o });
}

/** Halls of a station beyond the street map, from the facts alone: at which end they lie (`end` 1 or -1 along z), beside which platform if they lie level with it (`beside` 1 or -1), how high over the platforms (`rise`, else from their depth under the ground); no door to the street. */
export async function halls(K, S, below, list = S.facts.halls || []) {
  const P = S.parts[0], ground = P.y + (P.part.depth || 8); S.plans ||= []; S.links ||= []; S.street ||= []; S.rooms ??= new Map();
  for (const h of list) {
    const e = h.end ?? 1, [x, z] = P.way.out((h.beside || 0) * 9, e * (P.half + 20)), plan = { ...h, P, e, x, z, D: [], ...(h.rise === undefined ? { top: ground } : { top: P.y + h.rise + 4.5, depth: h.rise ? 4.5 : 1 }) };
    const i = S.plans.length; S.plans.push(plan); const R = await hall(S, plan, i, below); if (R) S.rooms.set(h.id, R); await breath();
  }
}

export { close, dice, breath, LETTERS };
