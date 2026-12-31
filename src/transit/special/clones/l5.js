import { usual, close, LETTERS } from './usual.js'; import { dice, finish } from './stage.js'; import { free, Hall } from './hall.js'; import { corridor } from './corridor.js'; import { hall, passage } from '../../kit/halls.js'; import { Way, breath } from '../../kit/shape.js'; import { STEEL } from '../../kit/surface.js'; import { signs, hang } from '../../kit/signs.js';

/** The points of a flat round vault from its right foot over the crown to its left foot, and its height over any x. */
function vaulted(x0, x1, spring, crown, n = 24) {
  const m = (x0 + x1) / 2, w = (x1 - x0) / 2, rise = crown - spring, R = (w * w + rise * rise) / (2 * rise), y0 = crown - R, g = Math.asin(Math.min(1, w / R));
  return { line: Array.from({ length: n + 1 }, (_, i) => { const t = g - 2 * g * i / n; return [m + Math.sin(t) * R, y0 + Math.cos(t) * R]; }), top: x => y0 + Math.sqrt(Math.max(0, R * R - (x - m) ** 2)) };
}

/** For `roof` of usual(): plaster from wall to wall with a pale seam every few metres. The vault is kept in st.vault. */
export const plaster = ({ spring = 3.05, crown = 5.5, color = '#a39d90', seam = '#c9c4b8', every = 5.2, wide = .05 } = {}) => (s, st, sides, x0, x1) => {
  const { half } = st, V = st.vault = vaulted(x0 - .02, x1 + .02, spring, crown), skin = st.mat('concrete', color, { size: [0, 0] }), pale = st.mat('concrete', seam, { size: [0, 0] });
  st.skin(s, null, V.line, -half, half, skin); for (let z = -half + every / 2; z < half; z += every) st.skin(s, null, V.line.map(([x, y]) => [x, y - .012]), z - wide, z + wide, pale);
};

/** For `roof` of usual() with `low`: high over the tracks, lower where the hall crosses them; its two fronts show, with lit windows w metres to each side of the middle (0: none). */
export const crossed = ({ w = 3.3, y0 = .35, y1 = 1.95, glow = 1.1, pane = '#e9edf6', color = '#161617' } = {}) => (s, st, sides, x0, x1) => {
  const { half, H } = st, [a, b, h] = st.low, f = st.mat('concrete', color, { size: [0, 0] }), g = st.mat('glow', pane, { glow }), k = st.mat('paint', '#1b1c1e', { gloss: .4 }); s.ceil(x0, -half, x1, a, H, f); s.ceil(x0, a, x1, b, h, f); s.ceil(x0, b, x1, half, H, f); s.wall([x1, a], [x0, a], h, H, f); s.wall([x0, b], [x1, b], h, H, f);
  if (w) { const m = (st.P.tracks[0] + st.P.tracks.at(-1)) / 2; s.wall([m + w, a - .02], [m - w, a - .02], h + y0, h + y1, g); s.wall([m - w, b + .02], [m + w, b + .02], h + y0, h + y1, g); for (const z of [a - .05, b + .05]) { for (let x = -w; x <= w + .01; x += w / 3) s.box(m + x - .03, h + y0 - .05, z - .03, m + x + .03, h + y1 + .05, z + .03, k, 'yY'); for (const y of [h + y0, h + (y0 + y1) / 2, h + y1]) s.box(m - w, y - .025, z - .03, m + w, y + .025, z + .03, k); } }
};

/** Steel bars from the wall to the lamps over the rim, on rods from the roof, with the grey plates and white boxes of the signals on some of them. */
export function frames(s, st, a, { y = 3.24, every = 4.4, u0 = .5, u1 = a.W - .05, color = '#747a7e', seed = 3, boxes = .45, off = 0, top = st.vault?.top || st.top } = {}) {
  const f = st.mat('paint', color, { gloss: .35 }), plate = st.mat('paint', '#5d6367', { gloss: .3 }), white = st.mat('paint', '#d9d8d2', { gloss: .4 }), r = dice(seed + a.d);
  for (let z = -st.half + every * .6 + off; z < st.half; z += every) { st.box(s, a, u0, u1, y, y + .09, z - .045, z + .045, f); for (const u of [u0 + .35, u1 - .7]) s.rod([st.X(a, u), y + .09, z], [st.X(a, u), top(st.X(a, u), z) + .02, z], .016, st.dark, 5);
    const u = u0 + .9 + r() * Math.max(.1, u1 - u0 - 2.2); if (r() < boxes) { st.box(s, a, u - .24, u + .24, y + .08, y + .5, z - .02, z + .02, plate); for (const e of [-.11, .11]) st.box(s, a, u + e - .085, u + e + .085, y + .2, y + .38, z + .02, z + .1, white); } else if (r() < .6) st.box(s, a, u - .3, u + .3, y - .07, y - .01, z - .06, z + .06, white); }
}

/** A round duct of coiled sheet along a platform, held by hoops. */
export function duct(s, st, a, { u = 2.3, y = 4.1, r = .36, z0 = -st.half + 1.5, z1 = st.half - 1.5, color = '#8a8f91', hoops = 4.4 } = {}) {
  const f = st.mat('wave', color, { gloss: .5, size: [16, .35] }), x = st.X(a, u); s.rod([x, y, z0], [x, y, z1], r, f, 20, r, true); for (let z = z0 + 1; z < z1; z += hoops) { s.rod([x, y, z - .03], [x, y, z + .03], r + .02, st.dark, 20, r + .02, true); s.rod([x, y + r, z], [x, st.vault ? st.vault.top(x) + .02 : st.H, z], .014, st.dark, 5); }
}

/** A flat tray for cables along a platform. */
export function cables(s, st, a, { u = 3.1, y = 3.9, w = .34, h = .1, color = '#8f9495', every = 4.4 } = {}) { const f = st.mat('paint', color, { gloss: .35 }), top = st.vault ? st.vault.top : st.top; st.box(s, a, u - w / 2, u + w / 2, y, y + h, -st.half, st.half, f); for (let z = -st.half + 1.2; z < st.half; z += every) for (const e of [-w / 2 + .02, w / 2 - .02]) s.rod([st.X(a, u + e), y + h, z], [st.X(a, u + e), top(st.X(a, u + e), z) + .02, z], .01, st.dark, 4); }

/** Upright fields along the wall of a platform, one after the other and again from the first: L [[metres, finish, how far it stands out], ...]. */
export function fields(s, st, a, L, { y0 = 0, y1 = 2.28, from = -st.half, off = 0 } = {}) { let z = from; for (let i = off; z < st.half - .01; i++) { const [w, f, out = 0] = L[i % L.length], e = Math.min(st.half, z + w); for (const [p, q] of st.left(a, z, e, a.mod)) { if (out) st.box(s, a, a.W - out, a.W + .01, y0, y1, p, q, f, 'y'); else st.skin(s, a, [[a.W, y0], [a.W, y1]], p, q, f); } z = e; } }

/** A lift of steel and glass that stands on the platform against its wall. */
export function cage(R, st, a, z, { l = 1.9, deep = 1.75, h = 2.75, steel = '#8f9497' } = {}) {
  const f = st.S.finishes.add({ ...STEEL, sheet: 2, size: [400, 400], gap: 0, color: steel }), g = st.mat('plain', '#1d2427', { gloss: 1 }), u0 = a.W - deep, F = st.S.floors, P = st.P;
  R.solid(s => { for (const [p, q] of [[z - l / 2, z - l / 2 + .22], [z + l / 2 - .22, z + l / 2]]) st.box(s, a, u0, u0 + .2, 0, h, p, q, f, 'y'); st.box(s, a, u0 + .02, a.W, h - .5, h, z - l / 2, z + l / 2, f); st.box(s, a, u0 + .05, a.W, .12, h - .5, z - l / 2 + .04, z + l / 2 - .04, g, 'yY'); st.box(s, a, u0, a.W, 0, .12, z - l / 2, z + l / 2, f, 'y'); for (const e of [-.02, .02]) st.box(s, a, u0 + .03, u0 + .05, .12, 2.15, z + e - .012, z + e + .012, f); });
  R.pic(s => st.pic(s, a, LETTERS.out(st.S.sheet, '', 0), z - .7, z + .7, [u0 - .012, h - .42], [u0 - .012, h - .2], .45)); F.in(P.zone); for (const [p, q] of [[[a.W, z - l / 2], [u0, z - l / 2]], [[u0, z - l / 2], [u0, z + l / 2]], [[u0, z + l / 2], [a.W, z + l / 2]]]) F.fence(P.way, [st.X(a, p[0]), p[1]], [st.X(a, q[0]), q[1]], P.y, P.y + 3);
}

/** Puts halls at the end of the platforms where they really are: { <id of the hall>: -1 or 1 }, for stations whose doors all lie nearer to one end. To be called while the platforms are made. */
export const atEnds = (S, P, E) => { for (const h of S.facts.halls || []) if (E[h.id]) Object.assign(h, { P, e: E[h.id] }); return P; };

/** Tiled piers that stand out of the wall, and between them the long bench on its tiled foot. L: [[z of the pier, its width], ...]; bench: { color, h, deep, thick, foot }, skip: stretches without a bench. */
export function piers(R, st, a, L, { tile, out = .24, top = 2.3, bench = null, skip = [] } = {}) {
  const S = st.S, F = S.floors, P = st.P, taken = [...L.map(([z, w]) => [z - w / 2, z + w / 2]), ...a.mod]; R.solid(s => { for (const [z, w] of L) if (!st.gone(a, z - w / 2, z + w / 2)) st.box(s, a, a.W - out, a.W + .02, 0, top, z - w / 2, z + w / 2, tile, 'y'); });
  if (!bench) return; const { h = .46, deep = .52, thick = .09, foot = tile, inset = .08 } = bench, top2 = bench.finish; for (const [p, q] of st.left(a, -st.half + 1.2, st.half - 1.2, [...taken, ...skip])) { if (q - p < 1.4) continue; const z0 = p + .06, z1 = q - .06;
    R.solid(s => { st.box(s, a, a.W - deep, a.W, h - thick, h, z0, z1, top2, 'X'); st.box(s, a, a.W - deep + inset, a.W, 0, h - thick, z0 + inset, z1 - inset, foot, 'yY'); }); st.sits(a, z0, z1, a.W - deep * .5, h, .9); F.in(P.zone); F.fence(P.way, [st.X(a, a.W - deep), z0], [st.X(a, a.W - deep), z1], P.y, P.y + h); for (const z of [z0, z1]) F.fence(P.way, [st.X(a, a.W - deep), z], [st.X(a, a.W), z], P.y, P.y + h); }
}

/** The tall grey beam that carries the lamps over the rim, seen from the platform above the line of light. */
export function beam(s, st, a, { u = .62, w = .2, y0 = 3.07, y1 = 3.34, color = '#8c9194', u2 = null } = {}) { st.box(s, a, u - w / 2, (u2 ?? u) + w / 2, y0, y1, -st.half + .3, st.half - .3, st.mat('paint', color, { gloss: .4 })); }

/** The lamp behind the upper edge of the cabinet with the plans. */
export function crest(R, st, a, { u = a.W - .5, y = 2.6, color = '#fff0cf' } = {}) { const g = st.mat('glow', color, { glow: 3.4 }), k = st.dark; if (a.mod[0]) R.solid(s => { const [z0, z1] = a.mod[0]; st.box(s, a, u - .07, u - .02, y, y + .04, z0 + .12, z1 - .12, g); st.box(s, a, u - .1, u, y + .04, y + .11, z0, z1, k); }); }

/** The band with the name where there is no wall behind it: a box over the rim, hung from the frames, that faces the platform. */
export function overRim(R, st, a, { u = .24, y = 2.42, h = .36, strip = .22 } = {}) {
  const b = { rim: st.X(a, u), d: -a.d, W: 0, to: a.to, stops: a.stops }, back = st.mat('paint', '#8c9194', { gloss: .4 }), top = y + h + strip + .12;
  R.solid(s => { beam(s, st, a, { u: u + .18, w: .3, y0: top, y1: top + .12 }); st.skin(s, a, [[u - .06, y], [u - .06, top]], -st.half, st.half, back); st.skin(s, a, [[u + .12, y], [u - .06, y]], -st.half, st.half, st.dark); }); st.band(R, b, { at: [0, y], h, strip, lean: 0, thick: .06 });
}

/** What stands on a platform is shut to her: middle, half width, half length. */
export function shut(st, x, z, w, d, h = 2) { const { S, P } = st, F = S.floors, c = [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]]; F.in(P.zone); for (let i = 0; i < 4; i++) F.fence(P.way, c[i], c[(i + 1) % 4], P.y, P.y + h); }

/** Steel pillars that grow thinner towards the top, as obelisks. */
export function obelisks(R, st, x, Z, { foot = .2, head = .085, h = 3.26 } = {}) { const f = st.S.finishes.add({ ...STEEL, sheet: 2, size: [400, 400], gap: 0, color: '#c2c2bd' }); for (const z of Z) { R.solid(s => { const p = (w, y) => [[x - w, y, z + w], [x + w, y, z + w], [x + w, y, z - w], [x - w, y, z - w]], A = p(foot, 0), B = p(head, h); for (let i = 0; i < 4; i++) s.quad(A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i], f); }); shut(st, x, z, foot, foot); } }

/** Benches in the middle of a platform: a wooden board on two steel feet, with arm rests. */
export function islandBenches(R, st, x, Z, { l = 1.15, color = '#b98a4c' } = {}) {
  const { S, P } = st, wood = st.mat('wood', color, { gloss: .6 }), steel = st.mat('metal', '#a9adad', { gloss: .8 });
  for (const m of Z) { R.solid(s => { s.box(x - .26, .4, m - l, x + .26, .47, m + l, wood); for (const e of [-.5, .5]) { s.box(x - .05, .02, m + e - .05, x + .05, .4, m + e + .05, steel); s.box(x - .2, 0, m + e - .1, x + .2, .03, m + e + .1, steel, 'y'); s.pipe([[x - .24, .47, m + e], [x - .24, .66, m + e], [x + .24, .66, m + e], [x + .24, .47, m + e]], .014, steel, 6); } }); shut(st, x, m, .26, l, .47);
    for (const e of [-1, 1]) { const [px, pz] = P.way.out(x + e * .12, m); S.seats.push({ ...S.world(px, P.y, pz, e * Math.PI / 2 + P.way.at(-m).yaw), high: .47, zone: P.zone }); } }
}

/** The post for help on an island: black below, yellow above. */
export function helpPosts(R, st, x, Z) { const r = signs.sos(st.S.sheet), y = st.mat('paint', '#f0c400', { gloss: .55 }); for (const z of Z) { R.solid(s => { s.box(x - .16, 0, z - .16, x + .16, .7, z + .16, st.dark, 'y'); s.box(x - .16, .7, z - .16, x + .16, 2.1, z + .16, y, 'y'); }); R.pic(s => { for (const e of [-1, 1]) hang(s, r, x, 1, z + e * .165, .2, 1, e > 0 ? 0 : Math.PI, .2); }); shut(st, x, z, .18, .18); } }

/** Green posts for old paper and light things of the network that stand at the wall. */
export function green(R, st, a, z, { u = a.W - .02, w = .52, h = 1.5, deep = .3 } = {}) { const f = st.mat('paint', '#1f7a3a', { gloss: .5 }), k = st.mat('paint', '#12381e', { gloss: .4 }); R.solid(s => { st.box(s, a, u - deep, u, 0, h, z - w / 2, z + w / 2, f, 'y'); st.box(s, a, u - deep - .004, u - deep, h * .62, h * .84, z - w * .36, z + w * .36, k); }); }

/** More shapes for a zone the kit has built, under the same light as its first room. */
export function onto(K, S, zone, fn) { const was = S.zones.get(zone)?.[0]; if (!was) return; const s = new K.Shape(); fn(s); if (!s.size) return; const m = new K.THREE.Mesh(s.geometry(), was.material); m.userData.land = null; m.userData.zone = zone; m.updateMatrix(); m.matrixAutoUpdate = false; S.zones.get(zone).push(m); S.group.add(m); }

/** The passages with stairs between the platforms and a hall of the kit: [{ zone, way, w: half width, y(s), len }, ...], s in metres from the platform. */
export function climbs(K, S, id) {
  const h = S.plans?.find(q => q.id === id), R = h && S.built?.[h.zone]; if (!R) return []; return h.ports.map((p, i) => { const [, a, b] = p.pts, len = Math.hypot(b[0] - a[0], b[1] - a[1]), y0 = h.P.y, dy = R.y - y0; return { zone: p.zone, way: new Way([a, b]), w: R.ports[i][1], len, y: s => y0 + dy * Math.max(0, Math.min(1, (s - 1.2) / Math.max(.01, len - 2))) }; });
}

/** A great window of frosted glass in the longest side wall of a hall, day behind it, in a grid of steel. */
export function daylight(K, S, id, { color = '#e6eef0', glow = .85, foot = .35, cell = [1.25, .8] } = {}) {
  const h = faces(S, id, .03), f = h?.faces.filter(f => f.wall === 'left' || f.wall === 'right').sort((a, b) => b.length - a.length)[0]; if (!f || f.length < 2) return; const top = h.R.hh - .12, pane = S.finishes.add({ kind: 'glow', color, glow }), bar = S.finishes.add({ kind: 'metal', color: '#8f9495', gloss: .7 }), near = faces(S, id, .045).faces.find(q => q.wall === f.wall && Math.abs(q.length - f.length) < .01).place;
  onto(K, S, h.zone, s => s.along(h.R.way, () => { const put = sheets(s, f.place), rim = sheets(s, near), a = .15, b = f.length - .15, n = Math.max(1, Math.round((b - a) / cell[0])), m = Math.max(1, Math.round((top - foot) / cell[1])); put([[a, foot], [b, foot], [b, top], [a, top]], pane); for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; rim([[u - .03, foot], [u + .03, foot], [u + .03, top], [u - .03, top]], bar); } for (let i = 0; i <= m; i++) { const y = foot + (top - foot) * i / m; rim([[a, y - .02], [b, y - .02], [b, y + .02], [a, y + .02]], bar); } }));
}

/** Sheets of one finish on both walls of the stairs between the platforms and a hall of the kit. */
export function lining(K, S, id, f, high = 2.36) { for (const c of climbs(K, S, id)) onto(K, S, c.zone, s => s.along(c.way, () => { const M = [0, 1.2, c.len - .8, c.len], w = c.w - .012; for (let i = 1; i < M.length; i++) { const [a, b] = [M[i - 1], M[i]], A = c.y(a), B = c.y(b); if (b - a < .05) continue; s.quad([-w, A, -a], [-w, B, -b], [-w, B + high, -b], [-w, A + high, -a], f, { uv: [[a, 0], [b, 0], [b, high], [a, high]] }); s.quad([w, B, -b], [w, A, -a], [w, A + high, -a], [w, B + high, -b], f, { uv: [[-b, 0], [-a, 0], [-a, high], [-b, high]] }); } })); }

/** The flat end of a shape that is drawn along a platform: from its outline [[u, y], ...] back to u1, at z, seen from the side of e. */
export function cheek(s, st, a, pts, u1, z, e, f) { for (let i = 1; i < pts.length; i++) { const [u, y] = pts[i - 1], [v, t] = pts[i], q = [[st.X(a, u), y, z], [st.X(a, u1), y, z], [st.X(a, u1), t, z], [st.X(a, v), t, z]]; if (a.d * e < 0) q.reverse(); s.quad(...q, f, { k: .7 }); } }

/** Upright faces along a wall for which place(u, y) gives the corners: fn(u0, u1, put) says what stands there, put([[u, y] x 4], finish) lays one piece, its corners counter-clockwise. */
export const sheets = (s, place) => (P, f, o) => s.quad(...P.map(([u, y]) => place(u, y)), f, { uv: P, ...o });
/** All free pieces of upright wall in a hall of the kit, its row of gates included: { R, zone, faces: [{ wall, length, place }, ...] }; place(u, y) as sheets() wants it, e metres off the wall. */
export function faces(S, id, e = .012) {
  const h = S.plans?.find(q => q.id === id) || Object.values(S.built || {}).find(R => R.h.id === id)?.h, R = h && S.built?.[h.zone], G = S.rooms?.get(id); if (!R) return null; const L = [], put = (wall, a, b, place) => { if (b - a > .4) L.push({ wall, length: b - a, place }); };
  for (const [a, b] of free(R, 'left')) put('left', a, b, (u, y) => [R.x0 + e, R.y + y, b - u]); for (const [a, b] of free(R, 'right')) put('right', a, b, (u, y) => [R.x1 - e, R.y + y, a + u]); for (const [a, b] of free(R, 'in')) put('in', a, b, (u, y) => [b - u, R.y + y, -e]);
  let x = R.x0; for (const to of [...R.far.slice().sort((p, q) => p - q), null]) { const b = to === null ? R.x1 : to - 1.3, a = x; put('far', a, b, (u, y) => [a + u, R.y + y, -R.Lh + e]); x = to + 1.3; }
  if (G?.nG > 0) for (const [a, b] of [[R.x0, G.g0 - .13], [G.g0 + G.nG * G.pitch + .13, R.x1]]) if (b - a > 2.1 && !h.open) { put('row', a, b, (u, y) => [b - u, R.y + y, R.gz - .1 - e]); put('row', a, b, (u, y) => [a + u, R.y + y, R.gz + .1 + e]); }
  return { R, zone: h.zone, faces: L };
}

export { usual, close, LETTERS, dice, breath };

/** The level over one end of the platforms, from where a gallery sets out into the hill: stairs up from every platform into a room without gates. to: the place its opening looks at. Gives the hall; its opening is plugs[0]. */
export async function overlook(S, below, { id, P = S.parts[0], e, to, i, rise = 5.6, ...look }) { const h = { id, turn: true, gates: 2, D: [], P, e, x: to[0], z: to[1], top: P.y + rise + 9, depth: 9, rise, want: [{ to: id, at: to }], ...look }; (S.plans ??= []).push(h); const R = await hall(S, h, i, below); if (R) S.rooms.set(id, R); return h; }

/** What corridor() and shaft() want to know of an opening: p its middle, u the way out of it. */
export const mouthOf = h => { const q = h.plugs[0]; return { p: q.at, u: q.n, y: q.y, zone: q.zone, half: 1.3 }; };

/** A gallery between two openings (corridor() with its own look). */
export async function gallery(S, name, from, to, look) { const key = { from: name, to: name }; (S.doorways ??= new Map()).set(key, { from, to }); return corridor(S, key, look); }

/**
 * A shaft with three lifts between two lobbies of the same plan. at: the middle of the wall where the lifts stand, yaw: where they look; w: half the width of a lobby, d: how deep it is; look: { wall, floor, roof } for Hall.
 * Gives { low, head }: low as mouthOf(), head as gatehouse() of l9.js wants the head of a well.
 */
export async function shaft(K, S, { zone, at, yaw, y0, y1, w = 5.4, d = 6.6, h = 3, wall, floor, roof, steel, spots = '#f4f6f4', street = '' }) {
  const u = [Math.sin(yaw), -Math.cos(yaw)], way = new Way([at, [at[0] + u[0] * d, at[1] + u[1] * d]]), X = [-3, 0, 3], put = f => S.finishes.add(f), F = S.floors, lamp = put({ kind: 'glow', color: spots, glow: 7 }), pier = put(steel), red = put({ kind: 'paint', color: '#b9121e', gloss: .7 }), half = 1.5, both = []; let light = null;
  for (const y of [y0, y1]) { const H = new Hall(K, S, { way, zone, y, h, rects: [[-w, -d, w, 0]], ring: [[-w, 0], [-w, -d], [w, -d], [w, 0]], gaps: [...X.map(x => ({ x, z: 0, w: 1.29, h: 2.6 })), { x: 0, z: -d, w: half, h: 2.45 }], wall: wall.map(([a, b, f]) => [a, b, put(f)]), floor: put(floor), roof: put(roof), tubes: [[-w + .8, h - .06, -d + 1.2, w - .8, h - .06, -d + 1.2, 1.1, .05], [-w + .8, h - .06, -1.5, w - .8, h - .06, -1.5, 1.2, .05]], amb: [.11, .11, .11], room: [[.1, .1, .1], [.32, .32, .31], [.06, .06, .06]] });
    H.solid(s => { for (const x of [-1.5, 1.5]) s.box(x - .2, y, -.34, x + .2, y + h, 0, pier, 'yYZ'); for (const x of [-4.6, 4.6]) s.box(x - .2, y, -.34, x + .2, y + h, 0, pier, 'yYZ'); s.box(-w, y + 2.6, -.34, w, y + h, 0, pier, 'xXYZ'); s.box(-w, y, -d + 1.4, -w + .05, y + 2.2, -d + 3.2, red, 'x'); for (let i = 0; i < 4; i++) { const x = -w + 1.4 + i * (2 * w - 2.8) / 3; s.rod([x, y + h - .012, -d * .52], [x, y + h - .01, -d * .52], .1, lamp, 14, .1, true); } });
    H.board(LETTERS.out(S.sheet, y === y0 ? street : '', 0), 0, y === y0 ? -2.6 : -d + 1.6, y === y0 ? Math.PI : 0, 2.3, .33, 2.5); await H.end(); light ??= H.light; both.push(...H.light.tubes); F.in(zone); for (const x of X) for (const e of [-1.29, 1.29]) F.fence(way, [x + e, 0], [x + e, .4], y - .2, y + 3); }
  const pit = put({ kind: 'concrete', color: '#3f4346', size: [0, 0] }); F.in(zone); S.room({ ...light, box: [-w, y0, 0, w, y1 + h, 2.4], tubes: [], amb: [.12, .12, .12] }, s => s.along(way, () => { for (const x of X) for (const y of [y0, y1]) { s.wall([x - 1.29, 2.3], [x + 1.29, 2.3], y - 1, y + h, pit); s.wall([x - 1.29, 0], [x - 1.29, 2.3], y - 1, y + h, pit); s.wall([x + 1.29, 2.3], [x + 1.29, 0], y - 1, y + h, pit); } }));
  X.forEach((x, i) => S.lifts.push({ up: i % 2 > 0, inner: ['Down to the trains', 'Up to the hall'], d: { street }, y0, y1, zone, way: new Way([way.out(x, 0), way.out(x, -2)]), light: { ...light, box: [-w, y0, -d, w, y1 + h, 0], tubes: both } })); F.in(null);
  const p = way.out(0, -d); return { zone, way, low: { p, u, y: y0, zone, half }, head: { door: p, dir: u, y: y1, zone, pts: [] } };
}

/** A hall with gates and stairs to the street at the end of a gallery, higher than it by h.rise: door the end of the gallery, dir the way on, half the width of the stairs. */
export async function gate(S, below, { door: [x, z], dir: [ux, uz], y, zone }, line, h, i, half = 1.95) {
  const D = S.street.filter(d => h.entrances?.includes(d.id)), P = { way: new Way([[x - ux * 10, z - uz * 10], [x + ux * 10, z + uz * 10]], -10), half: 0, y, zone, strips: [{ x0: -half, x1: half, wall: 1, rims: [] }], tracks: [-99], holes: [], V: { line }, part: { shape: 'box', line: line.id } };
  const o = { ...h, P, e: -1, D, x: 0, z: 0, top: D.reduce((a, d) => a + d.top, 0) / Math.max(1, D.length) }, R = await hall(S, o, i, below); if (R) { S.rooms.set(h.id, R); h.base = o.base; } return R;
}

/** Shut ways out in the side walls of a hall that the kit has built with `gaps` at these places: [{ wall, at, street, rise }]. */
export async function shutters(S, R, h, i, exits) { for (const [j, q] of exits.entries()) { const G = R.way.at(-q.at), d = q.wall === 'right' ? 1 : -1; await closed(S, { p: R.way.out(d > 0 ? R.x1 : R.x0, q.at), u: [Math.cos(G.yaw) * d, Math.sin(G.yaw) * d], y: R.y, zone: `e${i}.${j}`, from: R.zone, look: { ...h.base, step: q.step }, street: q.street, rise: q.rise }); const yaw = d > 0 ? -Math.PI / 2 : Math.PI / 2; S.floors.in(R.zone); S.room({ ...R.light, map: S.sheet.map }, s => s.along(R.way, () => hang(s, LETTERS.out(S.sheet, q.street, 0), d > 0 ? R.x1 - .03 : R.x0 + .03, R.y + 2.44, q.at, 2.1, .3, yaw, .5))); S.floors.in(null); await breath(); } }

/** The way of people between a platform and a gallery, for halls that no stairs of the street reach: from each platform through the overlook h, some metres into the gallery g. */
export function strolls(S, h, g, door, far = 14) { for (const p of h.ports) { const pts = [...p.pts, h.plugs[0].in, h.plugs[0].at], N = Math.min(far, g.len * .4), flip = Math.hypot(g.way.at(0).x - h.plugs[0].at[0], g.way.at(0).z - h.plugs[0].at[1]) > 2; for (let s = 1.5; s < N; s += 1.5) { const o = g.way.at(flip ? g.len - s : s); pts.push([o.x, o.z]); } S.routes.push({ door, zones: [h.P.zone, p.zone, h.zone, g.zone], part: h.P.zone, side: p.side, pts: pts.map(([x, z]) => S.world(x, 0, z)) }); } }
/** The routes of a hall over a shaft begin on its own floor. */
export const lift = (S, w) => { for (const r of S.routes) if (r.zones[0] === w.zone) r.pts[0].y = w.head.y + S.frame.y; S.well = { y: Math.max(S.well?.y ?? -1e9, w.head.y) }; };

/** Some steps up from an opening of a hall to a shutter that is down: the way to a street the map does not have. p: the opening, u: the way out of it. */
export async function closed(S, { p, u, y, zone, from, look, street, w = 1.3, rise = 2.5 }) {
  const run = rise / .55, len = 1.2 + run + 1, way = new Way([p, [p[0] + u[0] * len, p[1] + u[1] * len]]), roller = finish(S, 'ribs', '#8d9294', { size: [100, 7], gloss: .5 }), F = S.floors; F.link(from, zone); const q = passage(S, way, { h: 2.4, ...look, y, segs: [[1.2, 0], [run, rise], [1, 0]], w, zone }); F.in(zone); S.room(q.light, s => s.along(way, () => s.wall([-w, -len + .02], [w, -len + .02], y + rise, y + rise + 2.5, roller))); F.wall(way.out(-w, -len + .05), way.out(w, -len + .05), y + rise - .2, y + rise + 3); F.in(null); return { way, street };
}

/**
 * A hall over the tracks in the middle of the platforms: stairs behind the wall of each platform lead up to its paid end, gates across it, machines and shut ways out beyond them.
 * z: its middle along the platforms, y: its floor over them, l: its length, dir: the end (1 or -1 along z) where the stairs arrive; look { wall, floor, roof, step } finishes; esc: the sides with a moving stair; exits [{ wall: 'left' | 'right' | 'end', at, street, rise, open }] at metres from the middle, open ones are given back as mouths for a gallery; gates 0: a room without them; gate: more for Hall.gates(); more(hall, { X0, X1, z0, z1, zg }).
 */
export async function midHall(K, S, { P = S.parts[0], z = 0, y = 4.9, l = 17, dir: e = 1, high = 2.9, look, wall, esc = [], gates = 5, machines = 2, exits = [], amb = [.08, .08, .078], room, tubes, zone = 'h0', more, lampPower = 1.3, gate }) {
  const F = S.floors, W = P.way, X0 = Math.min(...P.strips.map(q => q.x0)) - .2, X1 = Math.max(...P.strips.map(q => q.x1)) + .2, z0 = z - l / 2, z1 = z + l / 2, cx = (X0 + X1) / 2, zs = z + e * (l / 2 - 2.4), zg = z + e * (l / 2 - 6.2), run = y / .55, gaps = [], D = wall || look.wall, ends = e > 0 ? z0 : z1;
  const sides = [[1, X1], [-1, X0]].map(([d, X]) => ({ d, X, w: esc.includes(d) ? 1.75 : 1.3 })); for (const { X, w } of sides) gaps.push({ x: X, z: zs, w, h: 2.4 }); for (const q of exits) gaps.push(q.wall === 'end' ? { x: cx + q.at, z: ends, w: 1.3, h: 2.4 } : { x: q.wall === 'left' ? X0 : X1, z: z + q.at, w: 1.3, h: 2.4 });
  const n = 3, T = tubes || Array.from({ length: n }, (_, i) => { const x = X0 + (X1 - X0) * (i + .5) / n; return [x, high - .14, z0 + .5, x, high - .14, z1 - .5, lampPower, .08]; }), hall = new Hall(K, S, { way: W, zone, y, h: high, rects: [[X0, z0, X1, z1]], ring: [[X0, z1], [X0, z0], [X1, z0], [X1, z1]], gaps, wall: D, floor: look.floor, roof: look.roof, tubes: T, amb, room });
  const gw = gates * .92, gx = e > 0 ? cx - gw / 2 : cx + gw / 2; if (gates) hall.gates(gx, zg, e > 0 ? 0 : Math.PI, gates, { ...e > 0 ? { lo: gx - X0, hi: X1 - gx - gw } : { lo: X1 - gx, hi: gx - gw - X0 }, ...gate }); if (machines) hall.machines(X0, zg - e * 3.2 - (e > 0 ? machines * 1.02 : 0), Math.PI / 2, machines);
  for (const { d, X } of sides) hall.guide([[cx, zg + e * 1.4], [cx, zs], [X, zs]]); hall.guide([[cx, zg - e * 1.4], [cx, ends + e * 1.2]]); for (const q of exits) { const r = LETTERS.out(S.sheet, q.street, 0); if (q.wall === 'end') hall.put(r, cx + q.at, 2.44, ends, 2.1, .3, e > 0 ? 0 : Math.PI, .5, '#101112'); else hall.put(r, q.wall === 'left' ? X0 : X1, 2.44, z + q.at, 2.1, .3, q.wall === 'left' ? Math.PI / 2 : -Math.PI / 2, .5, '#101112'); }
  { const yaw = e > 0 ? 0 : Math.PI, taken = exits.filter(q => q.wall === 'end').map(q => q.at), far = [[-4.6, () => LETTERS.plan(S.sheet, 0), 1.5, 1.6], [-2.6, () => signs.art(S.sheet, 1), 1.2, 1.75], [2.6, () => signs.art(S.sheet, 4), 1.2, 1.75], [4.6, () => signs.art(S.sheet, 2), 1.2, 1.75]]; for (const [u, r, w, h] of far) if (cx + u - w / 2 > X0 + .3 && cx + u + w / 2 < X1 - .3 && !taken.some(t => Math.abs(t - u) < 1.6 + w / 2)) hall.put(r(), cx + u, .55, ends, w, h, yaw, .45, '#141516'); }
  more?.(hall, { X0, X1, z0, z1, zg, zs, cx, e }); await hall.end();
  for (const [i, { d, X, w }] of sides.entries()) { const Xw = X - d * .2, off = w + .4, zo = zs + e * (run + off * 2 + 1.6), C = [[Xw, zo], [Xw + d * off, zo], [Xw + d * off, zs], [X, zs]].map(([x, q]) => W.out(x, q)), way = Way.round(C, 1.3), zn = `${zone}s${i}`; P.holes.push({ side: d, z0: zo - w, z1: zo + w }); F.link(P.zone, zn); F.link(zn, zone); const first = off + 1.1; passage(S, way, { h: 2.36, ...look, wall: D, y: P.y, segs: [[first, 0], [run, y], [Math.max(.3, way.s1 - first - run), 0]], w, zone: zn, esc: esc.includes(d) }); await breath(); (S.climb ??= []).push({ way, zones: [P.zone, zn, zone] }); }
  const mouths = []; for (const [i, q] of exits.entries()) { const [x, zz, ux, uz] = q.wall === 'end' ? [cx + q.at, ends, 0, -e] : [q.wall === 'left' ? X0 : X1, z + q.at, q.wall === 'left' ? -1 : 1, 0], a = W.out(x, zz), b = W.out(x + ux, zz + uz), u = [b[0] - a[0], b[1] - a[1]]; if (q.open) mouths.push({ p: a, u, y, zone, half: 1.3 }); else await closed(S, { p: a, u, y, zone: `e${zone.slice(1)}.${i}`, from: zone, look: { ...look, wall: D }, street: q.street, rise: q.rise }); await breath(); }
  return { hall, X0, X1, z0, z1, zg, zs, mouths };
}

/** The halls of a station beyond the map: built by the kit at the ends of the platforms, each with its shut way to the street. L: [{ id, e, rise or share, exits: [{ wall: 'left' | 'right', at, street }] }]. */
export async function farHalls(K, S, below, L, P = S.parts[0]) {
  S.street = []; S.links ||= []; S.plans ??= []; const all = []; for (const [i, o] of L.entries()) { const f = S.facts.halls.find(h => h.id === o.id), c = P.way.out(0, o.e * P.half), h = { ...f, ...o.look, D: [], P, e: o.e, x: c[0], z: c[1], top: P.y + (o.rise ?? 0) + 6, depth: o.rise ? 6 : 1, ...(o.rise && { rise: o.rise }), ...(o.share && { share: o.share }), gaps: [...(o.gaps || []), ...(o.exits || []).map(q => ({ wall: q.wall, at: q.at, half: 1.3 }))] }; S.plans.push(h); const R = await hall(S, h, i, below); if (!R) continue; S.rooms.set(o.id, R); all.push(R);
    await shutters(S, R, h, i, o.exits || []); }
  return all;
}
