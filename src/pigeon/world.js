// What the pigeon meets: the ground, houses, landmarks, street things, cars and people. The only file here that knows how the town is stored.
// Everything is asked for afresh at each call: cells, cars and people come and go, and no list may be kept.
//   ground(x, z)          height of the road, pavement or water at a place
//   floor(x, y, z, o?)    the highest thing to stand on that is not above y: { y, what, ref, s (1 level .. 0 upright), soft }
//   hit(p, r)             pushes a ball out of what it touches; null or { d, x, y, z, what, ref }: how deep, and which way it was pushed
//   ray(p, d, far)        the first solid thing along a direction of length 1; null or { t, x, y, z, what, ref }
//   people(x, z, r)       [{ ref, x, y, z (the feet), yaw, v, head: { x, y, z, r }, tall, sit, look }], the nearest first
//   cars(x, z, r)         [{ ref, id, x, z, y, yaw, v, L (length), w (half width), h (height), parked }]
//   things(x, z, r, id?)  street things: [{ id, ref, x, y, z, yaw }]; id is a name or a list of names
//   marks(x, z, r)        landmarks: [{ id, x, z, r, h, d }]
//   leaves(p)             0..1, how deep a place is inside the crown of a tree
//   water(x, z)           true over the harbour, the sea and ponds
import * as THREE from 'three';
import { KERB } from '../ground.js';
import { WATER } from '../road/water.js';
import { Grid } from '../streets.js';
import { shapeOf } from './solid.js';
import { keep, triangles } from './keep.js';
import { H } from '../land.js';
import { treesNear, crownOf } from '../green/woods.js';

const SEE = 150, FORGET = 330, MARKS = 260, MS = 1.6; // metres within which houses are made solid, and beyond which they are forgotten; milliseconds a frame for that work
const FLAT = /drift|tree_pit|puddle|decal|notice|manhole|gully|plaque|bicing_dock|leaf|grating|vent|waste$/, HEAD = 5 * 12;
const Y = new THREE.Vector3(0, 1, 0);

/** The bird flies in the flat town, as everybody moves in it, and is lifted when it is drawn. So whatever stands level on a hill (a house, a landmark) is seen from there: its true height less the ground under each of its points. T: nine numbers a triangle; base: the height its own y = 0 has. */
const flatten = (T, base) => { for (let i = 0; i < T.length; i += 3) T[i + 1] += base - H(T[i], T[i + 2]); return T; };
export class PigeonWorld {
  /** o: what main.js has: { renderer, streets, ground, city, world (landmarks and fleets), props, traffic, life } */
  constructor(o) { Object.assign(this, o, { ground: undefined }); delete this.ground; this.tiles = new Map(); this.solidMarks = new Map(); this.trim = new Map(); this.shapes = new Map(); this.queue = []; this.out = {}; this.ms = 0; this.bounds = o.ground.bounds; }

  // ---------- making things solid
  /** Once a frame: what lies about pos is made ready, a little at a time. */
  update(pos, vel) {
    const t0 = performance.now(); this.here = pos.y < 60; if ((this.tick = (this.tick || 0) + 1) % 12 === 1) this.look(pos.x + vel.x * 1.5, pos.z + vel.z * 1.5); const end = t0 + MS; while (this.queue.length && performance.now() < end) { const q = this.queue[0]; if (q.next().done) this.queue.shift(); } this.ms = performance.now() - t0;
  }
  look(x, z) {
    const far = (b, r) => Math.max(b.min.x - x, x - b.max.x, 0) ** 2 + Math.max(b.min.z - z, z - b.max.z, 0) ** 2 > r * r;
    for (const m of this.city.meshes) { if (!m.parent?.visible || m.userData.near || !/^-?\d+,-?\d+$/.test(m.name) || this.tiles.has(m) || !m.geometry.boundingBox || far(m.geometry.boundingBox, SEE)) continue; this.make(this.tiles, m, () => [[m.geometry]], { box: m.geometry.boundingBox, what: 'house' }); }
    for (const [m, s] of this.tiles) if (far(s.box, FORGET) || !m.parent) this.tiles.delete(m);
    // balconies, awnings and cornices, only of the nearest fronts
    const R = this.city.relief, near = new Set(); for (const c of this.here ? R?.near || [] : []) { const m = c.m[0]; if (!m?.geometry || !m.visible) continue; const d = Math.hypot(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1)); if (d < 55) near.add(m); if (d < 24 && !this.trim.has(m)) this.make(this.trim, m, () => [[m.userData.solid, m.matrix, null, 0]], { what: 'front' }); } for (const m of this.trim.keys()) if (!near.has(m)) this.trim.delete(m);
    for (const q of this.world.marks) { const d = Math.hypot(q.cx - x, q.cz - z) - q.r, kind = q.near ? 'near' : 'far', s = this.solidMarks.get(q); if (d > FORGET) { if (s) this.solidMarks.delete(q); continue; } if (d > MARKS || s?.kind === kind || s?.busy) continue; this.mark(q, kind, s); }
  }
  /** Sorts one thing bit by bit, and only then lets it count. parts() gives [shape or kept points, matrix, range]. */
  make(into, key, parts, s, old) {
    s.busy = true; s.shape = old?.shape || null; into.set(key, s); this.queue.push(function* () { const L = []; for (const [g, m, r, base] of parts()) { const p = g?.isBufferGeometry ? (g.userData.solid ??= keep(g)) : g; if (p) { const T = yield* triangles(p, m, r); L.push(base === undefined ? T : flatten(T, base)); yield; } if (into.get(key) !== s) return; } if (L.length) s.shape = yield* shapeOf(L); s.busy = false; }()); return s;
  }
  mark(q, kind, old) {
    const parts = [], base = H(q.x, q.z); if (kind === 'near') { q.near.updateMatrixWorld(true); for (const m of q.near.meshes) if (!m.material.transparent || m.material.alphaTest) parts.push([m.geometry, m.matrixWorld.clone(), null, base]); }
    else { const M = new THREE.Matrix4(); for (const [b, id] of q.ids) { if (/clear|water|glow/.test(b.name)) continue; const r = b.getGeometryRangeAt(b.getGeometryIdAt(id)); b.getMatrixAt(id, M); parts.push([b.geometry, M.clone(), { v0: r.vertexStart ?? r.start, vn: r.vertexCount ?? r.count }, base]); } if (q.far) { q.far.updateMatrixWorld(true); for (const m of q.far.meshes) parts.push([m.geometry, m.matrixWorld.clone(), null, base]); } }
    this.make(this.solidMarks, q, () => parts, { kind, what: q.id, ref: q }, old);
  }
  /** The shape of one kind of street thing or vehicle, in its own axes; null while it is being fetched. */
  shape(f) {
    const key = f.a?.c || f.a; if (!key?.list && !f.a?.meshes) return null; let s = this.shapes.get(key); if (!s) { const inv = new THREE.Matrix4(), root = f.a.root; root?.updateMatrixWorld(true); if (root) inv.copy(root.matrixWorld).invert(); const parts = f.a.meshes.filter(m => !m.material.userData.noShadow && !/clear|glow/.test(m.material.name)).map(m => [m.geometry, m.joint ? inv.clone().multiply(m.joint.matrixWorld) : null]); s = this.make(this.shapes, key, () => parts, {}); } return s.shape;
  }

  // ---------- what is about
  *solids() { for (const s of this.tiles.values()) if (s.shape) yield s; for (const s of this.solidMarks.values()) if (s.shape) yield s; for (const s of this.trim.values()) if (s.shape) yield s; }
  /** Every movable or repeated thing within r of x, z, as { f: fleet, q: copy, shape }. */
  *copies(x, z, r) {
    for (const f of this.world.fleets) { if (!f.grid || f.green || FLAT.test(f.id) || !f.a) continue; for (const q of f.grid.near(x, z, r + 1)) { if (q.gone) continue; const s = this.shape(f); if (!s) break; const k = size(q), R = r + reach(s) * k; if ((q.x - x) ** 2 + (q.z - z) ** 2 < R * R) yield { f, q, s, k, what: f.id, y: q.y ?? 0 }; } }
    for (const v of this.traffic.v) { const dx = v.x - x, dz = v.z - z; if (dx * dx + dz * dz > (r + 11) ** 2) continue; const f = this.traffic.types[v.t].fleet, s = f && this.shape(f); if (s) yield { f, q: v, s, k: 1, what: f.id, y: v.y || 0, traffic: true }; }
    for (const f of this.life?.live || []) if (/boat/.test(f.id)) for (const q of f.list) { const s = (q.x - x) ** 2 + (q.z - z) ** 2 < (r + 30) ** 2 && this.shape(f); if (s) yield { f, q, s, k: 1, what: f.id, y: q.y }; }
  }
  ground(x, z) { return this.water(x, z) ? WATER : this.streets.height(x, z); }
  water(x, z) { const b = this.bounds; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return false; return this.wet(x, z); }
  /** Triangles of the harbour and the ponds, sorted once. */
  wet(x, z) { if (!this.wetGrid) { this.wetGrid = new Grid(48); for (const k of ['river', 'pond']) { try { const v = this.gp.get(k + '.v'), ix = this.gp.get(k + '.i'); for (let i = 0; i < ix.length; i += 3) { const T = [0, 1, 2].flatMap(j => [v[ix[i + j] * 2], v[ix[i + j] * 2 + 1]]); if (Math.max(T[0], T[2], T[4]) - Math.min(T[0], T[2], T[4]) > 6000) continue; this.wetGrid.add(T, Math.min(T[0], T[2], T[4]), Math.min(T[1], T[3], T[5]), Math.max(T[0], T[2], T[4]), Math.max(T[1], T[3], T[5])); } } catch { /* a map without water */ } } }
    for (const T of this.wetGrid.cell(x, z) || []) { const a = (T[2] - T[0]) * (z - T[1]) - (T[3] - T[1]) * (x - T[0]), b = (T[4] - T[2]) * (z - T[3]) - (T[5] - T[3]) * (x - T[2]), c = (T[0] - T[4]) * (z - T[5]) - (T[1] - T[5]) * (x - T[4]); if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) return true; } return false; }

  floor(x, y, z, { people = false, trees = false, skip = null } = {}) {
    const g = this.ground(x, z), o = { y: g > y ? -1e3 : g, s: 1 }, best = { y: g, s: 1, what: this.water(x, z) ? 'water' : 'ground', ref: null, soft: false };
    for (const s of this.solids()) if (s.shape.floor(x, z, y, o)) { best.what = s.what; best.ref = s.ref || null; }
    for (const c of this.copies(x, z, .1)) { if (c.q === skip) continue; const [lx, lz] = local(c.q, x, z, c.k), l = { y: (o.y - c.y) / tall(c.q), s: 1 }; if (c.s.floor(lx, lz, (y - c.y) / tall(c.q), l)) { o.y = c.y + l.y * tall(c.q); o.s = l.s; best.what = c.what; best.ref = c.q; } }
    if (trees) for (const t of this.crowns(x, z, 0)) { const u = Math.hypot(x - t.x, z - t.z) / t.r; if (u > .75) continue; const h = t.y + t.h * Math.sqrt(1 - u * u) * .92; if (h <= y && h > o.y) { o.y = h; o.s = .9; best.what = 'tree'; best.ref = t.o; best.soft = true; } }
    if (people) for (const p of this.people(x, z, .5)) { if (p.ref === skip) continue; const d = Math.hypot(p.head.x - x, p.head.z - z), h = d < .12 ? p.head.y + p.head.r : d < .3 ? p.head.y - .2 : -9; if (h <= y && h > o.y) { o.y = h; o.s = 1; best.what = d < .12 ? 'head' : 'shoulder'; best.ref = p.ref; } }
    best.y = o.y < -999 ? g : o.y; best.s = o.s; return best;
  }
  hit(p, r, skip) {
    const o = { d: 0, x: 0, y: 1, z: 0, what: '', ref: null }; let d = 0; const note = (what, ref) => { if (o.d > d) { d = o.d; o.what = what; o.ref = ref; } };
    for (const s of this.solids()) if (s.shape.push(p, r, o)) note(s.what, s.ref || null); if (!this.ready(p.x, p.z) && p.y < 22) { const w = this.streets.resolve(p, r); if (w && w.hit > o.d) { o.d = w.hit; o.x = w.nx; o.y = 0; o.z = w.nz; note('house', null); } } // until the houses have been fetched their walls are endlessly high
    for (const c of this.copies(p.x, p.z, r)) { if (c.q === skip) continue; const [lx, lz] = local(c.q, p.x, p.z, c.k), h = tall(c.q), l = { x: lx, y: (p.y - c.y) / h, z: lz }, m = { d: 0 }; if (c.s.push(l, r / c.k, m)) { const co = Math.cos(c.q.yaw), si = Math.sin(c.q.yaw); p.x = c.q.x + (l.x * co - l.z * si) * c.k; p.z = c.q.z + (l.x * si + l.z * co) * c.k; p.y = c.y + l.y * h; if (m.d * c.k > o.d) { o.d = m.d * c.k; o.x = m.x * co - m.z * si; o.y = m.y; o.z = m.x * si + m.z * co; note(c.what, c.q); } } }
    const g = this.ground(p.x, p.z) + r; if (p.y < g) { if (g - p.y > o.d) { o.d = g - p.y; o.x = 0; o.y = 1; o.z = 0; o.what = g < 0 ? 'water' : 'ground'; o.ref = null; } p.y = g; } return o.d > 0 ? o : null;
  }
  /** Are the houses about this place solid yet? */
  ready(x, z) { for (const s of this.tiles.values()) if (!s.shape && x > s.box.min.x - 2 && x < s.box.max.x + 2 && z > s.box.min.z - 2 && z < s.box.max.z + 2) return false; return this.tiles.size > 0; }
  ray(p, d, far, things = true) {
    const o = { t: far, x: 0, y: 0, z: 0, what: '', ref: null }; let hit = false; for (const s of this.solids()) if (s.shape.ray(p.x, p.y, p.z, d.x, d.y, d.z, o)) { hit = true; o.what = s.what; o.ref = s.ref || null; }
    if (things) for (const c of this.copies(p.x + d.x * far / 2, p.z + d.z * far / 2, far / 2)) { if (Math.min(p.y, p.y + d.y * far) > c.y + c.s.y1 * tall(c.q) + .1) continue; const [lx, lz] = local(c.q, p.x, p.z, c.k), co = Math.cos(c.q.yaw), si = Math.sin(c.q.yaw), h = tall(c.q), v = { x: (d.x * co + d.z * si) / c.k, y: d.y / h, z: (-d.x * si + d.z * co) / c.k }, l = Math.hypot(v.x, v.y, v.z), m = { t: o.t * l }; if (c.s.ray(lx, (p.y - c.y) / h, lz, v.x / l, v.y / l, v.z / l, m)) { o.t = m.t / l; o.x = m.x * co - m.z * si; o.y = m.y; o.z = m.x * si + m.z * co; o.what = c.what; o.ref = c.q; hit = true; } }
    if (d.y < -1e-3) { const t = (p.y - KERB) / -d.y; if (t > 0 && t < o.t) { o.t = t; o.x = o.z = 0; o.y = 1; o.what = 'ground'; o.ref = null; hit = true; } } return hit ? o : null;
  }
  /** Tree crowns within r of x, z as half balls: middle, radius, foot of the crown and height. */
  *crowns(x, z, r) { { const L = []; treesNear(x, z, r + 4.5, (X, Z, h, k) => { const R = crownOf(k, h); if ((X - x) ** 2 + (Z - z) ** 2 < (R + r) ** 2) L.push({ o: { x: X, z: Z, y: KERB, yaw: 0, wood: true }, x: X, z: Z, r: R, y: KERB + h * .42, h: h * .56 }); }); yield* L; } /* the woods on the hills */ const F = this.props.green?.forest; if (!F?.grid) return; for (const o of F.grid.near(x, z, r + 9)) { if (!o.tall || !o.kind) continue; const c = o.kind.geo.userData.crown, R = (c?.r || 3.5) * o.sx; if ((o.x - x) ** 2 + (o.z - z) ** 2 > (R + r) ** 2) continue; yield { o, x: o.x, z: o.z, r: R, y: o.y + o.tall * .42, h: o.tall * .56 }; } }
  leaves(p) { let k = 0; for (const t of this.crowns(p.x, p.z, 0)) { const v = p.y - t.y, h = v < 0 ? t.h * .35 : t.h, q = 1 - ((p.x - t.x) ** 2 + (p.z - t.z) ** 2) / (t.r * t.r) - (v / h) ** 2; if (q > k) k = q; } return k; }
  people(x, z, r) {
    const P = this.traffic.people, L = []; for (const p of P.p) { if (p.gone) continue; const d = Math.hypot(p.x - x, p.z - z); if (d > r + .6) continue; L.push({ ref: p, d, x: p.x, y: p.y, z: p.z, yaw: p.yaw, v: p.v || 0, tall: p.body.H * p.scale, sit: !!p.sit, look: p.id, head: this.head(p) }); } return L.sort((a, b) => a.d - b.d);
  }
  /** The middle of somebody's head, where the pose of this moment has it. */
  head(p, out = {}) {
    const b = this.traffic.people.crowd.bonesOf(p.row), J = p.body.J[5], y0 = J[1] + .1, x0 = J[0], z0 = J[2] + .02, w = p.scale * p.wide; let x = b[HEAD] * x0 + b[HEAD + 1] * y0 + b[HEAD + 2] * z0 + b[HEAD + 3], y = b[HEAD + 4] * x0 + b[HEAD + 5] * y0 + b[HEAD + 6] * z0 + b[HEAD + 7], z = b[HEAD + 8] * x0 + b[HEAD + 9] * y0 + b[HEAD + 10] * z0 + b[HEAD + 11]; if (!(y > .2)) { x = 0; z = 0; y = p.sit ? 1.2 : p.body.H * .93; } /* not posed yet */ const c = Math.cos(p.yaw), s = Math.sin(p.yaw); out.x = p.x + (c * x - s * z) * w; out.y = p.y + y * p.scale; out.z = p.z + (s * x + c * z) * w; out.r = .115 * p.scale; return out;
  }
  cars(x, z, r) {
    const L = []; for (const v of this.traffic.v) { const d = Math.hypot(v.x - x, v.z - z), T = this.traffic.types[v.t]; if (d < r + T.L / 2) L.push({ ref: v, id: T.id, d, x: v.x, y: v.y || 0, z: v.z, yaw: v.yaw, v: v.v, L: T.L, w: T.w, h: (T.fleet && this.shape(T.fleet)?.y1) || (T.L > 7 ? 3.1 : 1.5), parked: false }); }
    for (const f of this.world.fleets) if (f.grid && /^(car_|van_|white_van|moto_|taxi)/.test(f.id)) for (const q of f.grid.near(x, z, r)) { const d = Math.hypot(q.x - x, q.z - z); if (!q.gone && d < r) { const s = this.shape(f); L.push({ ref: q, id: f.id, d, x: q.x, y: q.y ?? 0, z: q.z, yaw: q.yaw, v: 0, L: s ? s.z1 - s.z0 : 4.4, w: s ? s.x1 : .9, h: s?.y1 || 1.5, parked: true }); } } return L.sort((a, b) => a.d - b.d);
  }
  things(x, z, r, id) { const want = id && new Set([].concat(id)), L = []; for (const f of this.world.fleets) { if (!f.grid || (want ? !want.has(f.id) : f.green)) continue; for (const q of f.grid.near(x, z, r)) { const d = Math.hypot(q.x - x, q.z - z); if (!q.gone && d <= r) L.push({ id: f.id, ref: q, d, x: q.x, y: q.y ?? 0, z: q.z, yaw: q.yaw }); } } return L.sort((a, b) => a.d - b.d); }
  marks(x, z, r) { return this.world.marks.map(q => ({ id: q.id, ref: q, x: q.cx, z: q.cz, r: q.r, h: Math.max(q.h, this.solidMarks.get(q)?.shape?.y1 || 0), d: Math.max(0, Math.hypot(q.cx - x, q.cz - z) - q.r) })).filter(q => q.d < r).sort((a, b) => a.d - b.d); }
  /** Something else at the same place that moves: where a point standing on ref has gone. at: { x, y, z, yaw } in ref's own axes, from grip(). */
  grip(ref, p) { const c = Math.cos(ref.yaw), s = Math.sin(ref.yaw), dx = p.x - ref.x, dz = p.z - ref.z; return { x: dx * c + dz * s, y: p.y - (ref.y || 0), z: -dx * s + dz * c, yaw: ref.yaw }; }
  carry(ref, at, p) { const c = Math.cos(ref.yaw), s = Math.sin(ref.yaw); p.x = ref.x + at.x * c - at.z * s; p.y = (ref.y || 0) + at.y; p.z = ref.z + at.x * s + at.z * c; const turn = ref.yaw - at.yaw; at.yaw = ref.yaw; return turn; }
}
const size = q => Array.isArray(q.scale) ? q.scale[0] : q.scale ?? 1, tall = q => Array.isArray(q.scale) ? q.scale[1] : q.scale ?? 1, reach = s => s.reach ??= Math.hypot(Math.max(-s.x0, s.x1), Math.max(-s.z0, s.z1));
const L2 = [0, 0], local = (q, x, z, k) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw), dx = (x - q.x) / k, dz = (z - q.z) / k; L2[0] = dx * c + dz * s; L2[1] = -dx * s + dz * c; return L2; };
