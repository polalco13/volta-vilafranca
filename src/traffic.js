// Black cabs, red buses, cars and vans keeping to their side of the road (SIDE in city.js). People on the pavements live in people.js; Traffic starts them, moves them on and stops for them.
import { apart } from './tunnel/level.js';
import * as THREE from 'three';
import { H, under } from './land.js';
import { sizeOf as crowdSize } from './seen.js';
import { hash, clamp, damp, angleTo } from './data.js';
import { SIDE, BCN } from './city.js';
import { Fleet } from './world.js';
import { riseOf } from './sticky.js';
import { Tuners } from './drive/race/tuners.js';
import { lightState } from './streets.js';
import { city } from './light/rhythm.js';
import { yieldToRiders, closesOnRider, riderBox } from './together/give-way.js';
import { People } from './people.js';
import { bustle } from './people/tourists.js';

const CARS = [0x17191b, 0x9da2a6, 0xd9dbda, 0x2a3f5f, 0x4c5155, 0x6e1519, 0x2d4438, 0x77848d], OLD = [0x7a1f1c, 0xd8cfb4, 0x2f5a46, 0x9fb7c4, 0xc99a2e, 0x27476b], COAT = [0x23262b, 0x2d3a52, 0x5b4a3a, 0x8a7a5e, 0x6e2c2f, 0x39473c, 0x7b8086, 0xb89b6e, 0x4a5f78, 0xc9c2b2, 0x9b3b2d, 0xd2a63c];
// buses have no share: they come by the timetable (src/transit/buses.js). late: loaded by call(), when it is first needed. share of traffic, length, half width, colours; top: biggest road class it keeps to; slow: metres a second
const ALL = [
  { id: 'taxi_bcn', p: 20, L: 4.65, w: .92, c: [0xffffff] }, { id: 'moto_scooter', p: 16, L: 1.9, w: .42, c: [0xe9eae8, 0x17191b, 0x8a1418, 0x20365c, 0x9da2a6], slow: 9, wheel: .27 }, { id: 'cargo_bike', p: 4, L: 1.9, w: .4, c: COAT, slow: 5, wheel: .31 }, { id: 'van_white_bcn', p: 6, L: 4.4, w: .95, c: [0xf1f1ee, 0xe4e6e6], grime: .6 },
  { id: 'car_hatch', p: 9, L: 4.15, w: .9, c: CARS }, { id: 'car_saloon', p: 5, L: 4.7, w: .93, c: CARS }, { id: 'car_suv', p: 7, L: 4.5, w: .94, c: CARS }, { id: 'car_small', p: 8, L: 3.85, w: .88, c: CARS }, { id: 'car_electric', p: 4, L: 4.7, w: .94, c: CARS },
  { id: 'white_van', p: 6, L: 5.5, w: 1, c: [0xf1f1ee, 0xe4e6e6], grime: .72 }, { id: 'guardia_urbana', p: 2, L: 4.5, w: .94, c: [0xffffff], siren: .3 }, { id: 'ambulance_bcn', p: 1.5, L: 5.95, w: 1.02, c: [0xffffff], siren: .7, top: 4 }, { id: 'bin_lorry', p: 1.5, L: 8.3, w: 1.18, c: [0xffffff], top: 4, wheel: .47 },
  { id: 'tmb_bus', p: 0, L: 12, w: 1.28, c: [0xffffff], top: 3, wheel: .48 }, { id: 'tmb_bus_long', p: 0, L: 18, w: 1.28, c: [0xffffff], top: 3, wheel: .48 }, { id: 'amb_bus', p: 0, L: 12, w: 1.28, c: [0xffffff], top: 3, wheel: .48 }, { id: 'aerobus', p: 0, L: 12, w: 1.28, c: [0xffffff], top: 3, wheel: .48 }, { id: 'bus_turistic', p: 0, L: 12, w: 1.28, c: [0xffffff], top: 3, wheel: .48 },
  { id: 'moto_guardia', p: 0, L: 1.9, w: .42, c: [0xffffff], wheel: .27, late: true },
];
/** Vilafranca has one bus of its own in place of four of Barcelona's; src/vila/bus.js drives it. */
export const KINDS = BCN ? ALL : [...ALL.filter(k => !/^(tmb_bus_long|amb_bus|aerobus|bus_turistic)$/.test(k.id)), { id: 'vila_bus', p: 0, L: 10.4, w: 1.28, c: [0xffffff], top: 3, wheel: .48, doors: [[-4.62, -3.32], [-.98, .32]] }];
const TOTAL = KINDS.reduce((a, k) => a + k.p, 0);
// how far ahead a driver looks, step by step (metres); boxes are [x, z, forward x, forward z, half length, half width]
const LOOK = [0, .7, 1.5, 2.4, 3.5, 4.8, 6.3, 8, 10, 12.3, 15, 18, 21.5, 25.5, 30, 35.5, 42], Q0 = {}, Q1 = {}, M0 = [0, 0, 0, 0, 0, 0], M1 = [0, 0, 0, 0, 0, 0], M2 = [0, 0, 0, 0, 0, 0], FAR = { x: 1e6, z: 1e6 };
/** How deep two boxes are in one another, 0 when they are apart; the first is made wider and longer by a margin. */
const meet = (a, b, wide, long) => { const dx = b[0] - a[0], dz = b[1] - a[1], la = a[4] + long, wa = a[5] + wide, c = Math.abs(a[2] * b[2] + a[3] * b[3]), s = Math.abs(a[2] * b[3] - a[3] * b[2]); let m = la + b[4] * c + b[5] * s - Math.abs(dx * a[2] + dz * a[3]); if (m <= 0) return 0; let g = wa + b[4] * s + b[5] * c - Math.abs(dz * a[2] - dx * a[3]); if (g <= 0) return 0; if (g < m) m = g; g = b[4] + la * c + wa * s - Math.abs(dx * b[2] + dz * b[3]); if (g <= 0) return 0; if (g < m) m = g; g = b[5] + la * s + wa * c - Math.abs(dz * b[2] - dx * b[3]); return g <= 0 ? 0 : g < m ? g : m; };
const wait = (v, o, d) => { if (!v.nt || d < v.nd) { v.nt = o; v.nd = d; } };

const view = new THREE.Frustum(), shade = new THREE.Frustum(), projection = new THREE.Matrix4(), bounds = new THREE.Sphere();
const otherViews = [];

function beforeView(renderer, scene, camera) {
  if (camera === this.crowd.eye) this.count = this.crowd.inView;
}
function afterView(renderer, scene, camera) {
  if (camera === this.crowd.eye) this.count = this.crowd.drawn.length;
}

function poseTraffic(c, t, camera, height, reflected) {
  if (!c.items.length && !c.drawn?.length) return;
  if (!c.drawn) for (const mesh of c.meshes) {
    mesh.onBeforeRender = beforeView;
    mesh.onAfterRender = afterView;
  }
  c.eye = camera;
  const size = c.size ??= crowdSize(c), drawn = c.drawn = [];
  otherViews.length = 0;
  for (const p of c.items) {
    bounds.center.set(p.x, (p.y ?? 0) + H(p.x, p.z) - height, p.z);
    bounds.radius = size * (p.scale ?? 1) + 2;
    if (view.intersectsSphere(bounds)) drawn.push(p);
    else {
      bounds.center.y += height;
      if (reflected || shade.intersectsSphere(bounds)) otherViews.push(p);
    }
  }
  c.inView = drawn.length;
  drawn.push(...otherViews);
  c.pose(t, true, drawn);
}

export class Traffic {
  constructor(scene, streets) {
    this.bike = { x: 0, z: 0, fx: 0, fz: -1, hl: .9, hw: .35, v: 0 };
    this.riders = [this.bike];
    this.loose = [];
    this.racers = [];
    this.meet = [];
    this.tuners = new Tuners(scene);
    /** Police cars in a chase, and the stolen car the player drives. */
    this.police = [];
    /** Motorbikes and patrol cars after a thief on the bike (src/play/patrol.js). They have no bodies. */
    this.patrol = [];
    this.hot = [];
    this.guests = [];
    this.s = streets; this.scene = scene; this.v = []; this.density = 1;
    this.types = KINDS.map(k => ({ ...k, n: 0, items: [] })); this.sig = 0; this.k = 1; this.at = {}; this.outs = new Map(); this.halve = new Map(); this.rings = new Map(); this.halts = new Map(); this.people = new People(scene, streets);
    this.people.riders = [];
  }
  get p() { return this.people.p; } get np() { return this.people.np; } get walkers() { return this.people.walkers; } get touch() { return this.people.touch; }
  /** Loads a kind that did not come with the others. */
  async call(id) { const t = this.types.find(q => q.id === id); return t.fleet ??= await new Fleet(this.scene, id, [], { live: true, near: 45, far: 220, maxNear: 4, maxFar: 4 }).load(); }
  async load(say, crowdSize) { const f = (id, o) => new Fleet(this.scene, id, [], { live: true, ...o }).load().then(r => { say?.(); return r; }), P = this.people.load(say, crowdSize); for (const t of this.types) { if (t.late) continue; const big = t.L > 6; t.fleet = await f(t.id, { near: big ? 42 : 30, far: 300, maxNear: big ? 6 : 8, maxFar: 26 }); } await P; this.lines = await fetch('./data/buslines.json').then(r => r.json()).then(o => o.n === this.s.n ? new Set(o.ways) : null).catch(() => null); }
  /** Bus stops, all at once or as the cells come and go (gone: these are taken away): every stop belongs to the lane that comes past it. */
  stops(L, gone) { const S = this.s; for (const o of L) { if (o.gone) continue; const g = S.nearest(o.x, o.z, 30, 6); if (!g) continue; const right = (o.z - g.z) * g.dx - (o.x - g.x) * g.dz > 0, d = S.one[g.e] || right === SIDE > 0 ? 1 : -1, A = (this.halts.get(g.e) || []).filter(q => q.o !== o); if (!gone) A.push({ o, s: g.s, d }); this.halts.set(g.e, A); } }
  rnd() { return hash(this.k++, 991); }
  clear() { this.v.length = 0; this.people.clear(); for (const t of this.types) t.n = 0; }
  /** eye: the car of the player, if there is one. It is fast enough to see where vehicles come from: they start round a corner, behind it, or where they are too far off to be drawn. */
  spawnCar(x, z, near, eye = null) {
    const a = this.rnd() * 6.283, r = near + this.rnd() * ((eye ? 330 : 230) - near), q = this.s.bores && this.rnd() < .35 && this.s.tunnels.place(this.v, this.rnd(), this.rnd(), eye, x, z) || this.s.nearest(x + Math.cos(a) * r, z + Math.sin(a) * r, 40, 5); if (!q) return; const S = this.s, e = q.e, deep = S.bores?.has(e), rk = S.rank[e]; let R = this.rnd() * TOTAL, ti = 0; while (ti < KINDS.length - 1 && (R -= KINDS[ti].p) > 0) ti++; let t = this.types[ti]; if ((t.top && rk > t.top) || !t.fleet) { ti = 4 + Math.floor(this.rnd() * 3); t = this.types[ti]; } if (t.n >= 24 || (!t.slow && S.parking?.tight(e)) || S.len[e] < t.L + 2 || Math.hypot(q.x - x, q.z - z) < near || Math.hypot(q.x - x, q.z - z) > 340 || (deep ? t.slow || t.L >= 6.5 : eye && this.shows(q, eye))) return; const bus = t.top === 3 && this.lines;
    const only = t.slow ? 0 : S.parking?.only(e), dir = only || (S.one[e] || this.rnd() < .5 ? 1 : -1); if (bus && !this.lines.has(e * 2 + (dir > 0 ? 1 : 0))) return; if (!this.open(e * 2 + (dir > 0 ? 1 : 0))) return; for (const k of S.sig.get(e) || []) { const m = (k.s - q.s) * dir - t.L / 2; if (m > -1 && m < 4) return; } /* not on top of a stop line */ const v = this.fresh(ti, e, dir > 0 ? q.s : S.len[e] - q.s, dir, q); v.color = t.c[Math.floor(v.hue * t.c.length)]; if (t.grime) v.dirt = t.grime + v.lane * (1 - t.grime); else if (t.id === 'taxi_bcn') v.dirt = v.lane * .5; /* cabs are washed most nights */ if (t.siren && this.rnd() < t.siren) v.state.siren = 1; this.plan(v, t); this.pose(v, 1); if (deep) S.tunnels.sink(v, t.L * .3); if (S.atCrossing?.(v.x, v.z, t.L / 2)) return; const me = this.box(v); for (const o of this.v) { if (apart(v, o)) continue; if (Math.hypot(o.x - v.x, o.z - v.z) < 8 + (t.L + this.types[o.t].L) / 3 || meet(me, this.box(o), .4, 2) > 0) return; } t.n++; this.v.push(v);
  }
  /** A vehicle of kind ti on street e, s metres along it in its own direction; q: that point and the direction of the street. */
  fresh(ti, e, s, dir, q) { return { t: ti, e, s, dir, v: 4, x: q.x, z: q.z, yaw: Math.atan2(q.dx * dir, -q.dz * dir), hue: this.rnd(), lane: this.rnd(), y: 0, color: 0, state: { roll: 0, crank: 0, speed: 0, siren: 0, brake: 0 }, phase: this.rnd() * 9, wait: 0, max: .8 + this.rnd() * .3, brake: 0, from: -1, way: [], turns: [null], side: 0, pull: 0, cut: .25, k: 1, P: new Float64Array(LOOK.length * 4), n: 0, gap: 60, gv: 0, body: 60, bv: 0, bd: 60, bs: 0, to: null, td: 0 }; }
  // ---- the way ahead: v.way lists the next streets (street * 2 + direction), v.turns the curve that leads into each of them
  /** The street a driver will take after street n (street * 2 + direction), or -1 at a dead end. */
  choose(n, T, f = .5) { const S = this.s, ln = S.sec?.[n >> 1]?.lanes || 1, li = Math.min(ln - 1, Math.floor(f * ln)), e0 = n >> 1, d0 = n & 1 ? 1 : -1, node = d0 > 0 ? S.b[e0] : S.a[e0], h = S.at(e0, d0 > 0 ? S.len[e0] - .5 : .5), fx = h.dx * d0, fz = h.dz * d0; let best = -1, bs = -99; for (const top of T.top ? [4, 6] : [6]) { const under = S.bores && T.L < 6.5 && !T.slow; for (const e of under && S.through.has(node) ? [...S.adj[node], S.through.get(node)] : S.adj[node]) { if (e === e0 || S.rank[e] > top || !under && S.shut?.has(e)) continue; const d = S.a[e] === node ? 1 : -1; if (S.one[e] && d < 0) continue; const o = S.at(e, d > 0 ? .5 : S.len[e] - .5), c = (o.dx * d) * fx + (o.dz * d) * fz; if (c < -.65) continue; const sc = c * .7 + this.rnd() * 1.1 - (ln > 1 && Math.abs(c) < .8 && li !== (fx * o.dz * d - fz * o.dx * d > 0 ? ln - 1 : 0) ? 3 : 0) /* nobody turns across the lanes beside them */ - S.rank[e] * .09 - (!T.slow && S.parking?.tight(e) ? 3 : 0) - (!T.slow && S.parking?.only(e) === -d ? 5 : 0) - (this.open(e * 2 + (d > 0 ? 1 : 0)) ? 0 : 6) - (T.top === 3 && this.lines && !this.lines.has(e * 2 + (d > 0 ? 1 : 0)) ? 4 : 0); if (sc > bs) { bs = sc; best = e * 2 + (d > 0 ? 1 : 0); } } if (best >= 0) break; } if (best < 0 && !S.one[e0] && T.L < 6 && S.len[e0] > 12) best = e0 * 2 + (d0 > 0 ? 0 : 1); /* the end of the road: turn round */ return best; }
  /** Can a driver get out again at the far end of street n? */
  open(n) { let k = this.outs.get(n); if (k === undefined) { const S = this.s, e = n >> 1, d = n & 1, node = d ? S.b[e] : S.a[e], h = S.at(e, d ? S.len[e] - .5 : .5), u = d ? 1 : -1; k = S.through?.has(node) || S.adj[node].some(q => { if (q === e || S.rank[q] > 6) return false; const g = S.a[q] === node ? 1 : -1; if (S.one[q] && g < 0) return false; const o = S.at(q, g > 0 ? .5 : S.len[q] - .5); return (o.dx * h.dx + o.dz * h.dz) * g * u >= -.65; }); this.outs.set(n, k); } return k; }
  plan(v, T) { const S = this.s; let n = v.way.length ? v.way[v.way.length - 1] : v.e * 2 + (v.dir > 0 ? 1 : 0), m = S.len[v.e] - v.s; for (const q of v.way) m += S.len[q >> 1]; if (v.route) { while (m < 36 && v.way.length < 8 && !v.end) { const q = v.route.seq[v.ri + v.way.length + 1]; if (!q || q.P) { v.end = 1; break; } v.turns.push(this.turn(v, n, q.n)); v.way.push(q.n); m += q.L; n = q.n; } return; } while (m < 36 && v.way.length < 8 && !v.end) { const q = this.choose(n, T, v.lane); if (q < 0) { v.end = 1; break; } v.turns.push(this.turn(v, n, q)); v.way.push(q); m += S.len[q >> 1]; n = q; } }
  /** Where two one-way halves of a road run into one point, how far from each end of street e they are too close to pass: [from its start, to its end]. */
  halves(e) { let r = this.halve.get(e); if (r) return r; const S = this.s; r = [0, 0]; for (const k of [0, 1]) { const node = k ? S.b[e] : S.a[e], h = S.at(e, k ? S.len[e] - .5 : .5), p = {}, q = {}; for (const f of S.adj[node]) { if (f === e || !S.one[f] || (k ? S.a[f] : S.b[f]) !== node) continue; const g = S.at(f, k ? .5 : S.len[f] - .5, p); if (g.dx * h.dx + g.dz * h.dz > -.5) continue; let m = 0; for (; m < 60 && m < S.len[e]; m += 3) { S.at(e, k ? S.len[e] - m : m, p); S.at(f, clamp(k ? m : S.len[f] - m, 0, S.len[f]), q); if (Math.hypot(p.x - q.x, p.z - q.z) > 5.8) break; } r[k] = Math.max(r[k], m); } } this.halve.set(e, r); return r; }
  /** Metres right of the middle where v drives on street n: the lane that src/road/paint.js draws there. v.lane runs from 0 (left) to 1 (right). Null where the lane is too narrow for that, between parked cars. */
  marked(v, n) {
    const S = this.s, e = n >> 1, c = S.sec?.[e], T = this.types[v.t], d = n & 1 ? 1 : -1, half = S.w[e] / 2; if (S.bores?.has(e)) return v.lane < .5 ? -1.6 : 1.6; if (!c) return null; if (c.ways) { const w = c.ways[d > 0 ? 0 : 1]; return T.slow || T.top === 3 || T.id === 'taxi_bcn' ? w.bus : w.cars[Math.min(w.cars.length - 1, Math.floor(v.lane * w.cars.length))]; } if (T.slow < 6) { const b = c.bikes.find(q => q.two || q.way === d); if (b) return b.at * d + (b.two ? SIDE * b.w / 4 : 0); } if (T.top === 3 && S.one[e] && d < 0) return SIDE * (half - 1.6); /* a lane for buses against the others */ if (c.bus && (T.top === 3 || T.id === 'taxi_bcn') && (S.one[e] || d === 1)) return SIDE * (half - 1.6);
    let a = d > 0 ? c.from : -c.to, b = d > 0 ? c.to : -c.from; if (!S.one[e]) SIDE > 0 ? a = (a + b) / 2 : b = (a + b) / 2; if (this.against?.has(e)) a += 3.3; const w = (b - a) / c.lanes; return w < 2.6 ? null : a + w * (Math.min(c.lanes - 1, Math.floor(v.lane * c.lanes)) + .5);
  }
  /** Where a driver keeps on street n at s: a point and a direction; off is how far left of the middle that is. */
  lane(v, n, s, o) { const S = this.s, e = n >> 1, d = n & 1 ? 1 : -1, L = S.len[e], a = d > 0 ? s : L - s, w = S.w[e], T = this.types[v.t]; S.at(e, a, o); o.dx *= d; o.dz *= d; const own = this.marked(v, n); let k = own !== null ? -own : S.parking?.drive(e, a, d, T.w, T.slow) ?? (S.one[e] ? (w > 6 ? (v.lane < .5 ? 1 : -1) * Math.min(1.6, w / 4) : 0) : -SIDE * (T.slow && w > 5 ? Math.min(w / 2 - .8, w / 4 + 1.1) : clamp(w / 4, 1.3, 2.7))); if (S.one[e]) { const [f, g] = this.halves(e), m = Math.max(f && clamp((f + 10 - a) / 10, 0, 1), g && clamp((g + 10 - L + a) / 10, 0, 1)); if (m && -SIDE * k < 1.7) k -= (SIDE * 1.7 + k) * m * m * (3 - 2 * m); } o.off = k; o.x += o.dz * k; o.z -= o.dx * k; return o; }
  /** The curve from one street into the next: half its length r on either side of the corner, and k, how much longer it is than the centre lines. */
  turn(v, n, q) { const S = this.s, La = S.len[n >> 1], p = S.at(n >> 1, n & 1 ? La - .5 : .5, {}), u = S.at(q >> 1, q & 1 ? .5 : S.len[q >> 1] - .5, {}), on = (p.dx * u.dx + p.dz * u.dz) * ((n ^ q) & 1 ? -1 : 1) > .9, r = Math.min(on ? 13 : 3.5 + this.types[v.t].L * .45, La / 2, S.len[q >> 1] / 2) /* straight on, a change of lane takes its time */, a = this.lane(v, n, La - r, {}), b = this.lane(v, q, r, {}), D = Math.hypot(b.x - a.x, b.z - a.z), h = D * .38; return { r, a: [a.x, a.z, a.x + a.dx * h, a.z + a.dz * h, b.x - b.dx * h, b.z - b.dz * h, b.x, b.z], k: clamp(D * 1.06 / (2 * r || 1), .5, 1.7), dx: b.x - a.x, dz: b.z - a.z }; }
  /** The place d metres further on along the way (behind, if d is negative). */
  spot(v, d, o) {
    const S = this.s; let s = v.s + d, i = 0, n = v.e * 2 + (v.dir > 0 ? 1 : 0), L = S.len[v.e]; if (s < 0 && v.from >= 0) { n = v.from; i = -1; L = S.len[n >> 1]; s = Math.max(0, s + L); } while (s > L && i < v.way.length) { s -= L; n = v.way[i++]; L = S.len[n >> 1]; }
    const a = i >= 0 ? v.turns[i] : null, b = v.turns[i + 1], j = a && s < a.r ? a : b && s > L - b.r ? b : null;
    if (j) { const u = j === a ? .5 + s / (2 * j.r) : (s - L + j.r) / (2 * j.r), w = 1 - u, p = j.a, A = w * w * w, B = 3 * w * w * u, C = 3 * w * u * u, D = u * u * u; o.x = A * p[0] + B * p[2] + C * p[4] + D * p[6]; o.z = A * p[1] + B * p[3] + C * p[5] + D * p[7]; const E = w * w, F = 2 * w * u, G = u * u; let dx = E * (p[2] - p[0]) + F * (p[4] - p[2]) + G * (p[6] - p[4]), dz = E * (p[3] - p[1]) + F * (p[5] - p[3]) + G * (p[7] - p[5]); let l = Math.hypot(dx, dz); if (l < 1e-4) { dx = j.dx; dz = j.dz; l = Math.hypot(dx, dz) || 1; } o.dx = dx / l; o.dz = dz / l; } else this.lane(v, n, s, o);
    const k = d > 0 ? v.side + clamp(v.pull - v.side, -v.cut * d, v.cut * d) : v.side; o.x -= o.dz * k; o.z += o.dx * k; return o;
  }
  /** The front axle follows the way and the back one is drawn along behind it, so that long buses cut a corner as they should. */
  pose(v, snap, m = 0) {
    const T = this.types[v.t], h = T.L * .3, o = this.spot(v, h, Q0); let fx, fz, rx, rz; if (snap) { fx = o.x; fz = o.z; const p = this.spot(v, -h, Q1); rx = p.x; rz = p.z; } else { const k = 1 - Math.exp(-m / .9); fx = v.fx + (o.x - v.fx) * k; fz = v.fz + (o.z - v.fz) * k; rx = v.rx; rz = v.rz; }
    let dx = fx - rx, dz = fz - rz, l = Math.hypot(dx, dz); if (l < .01) { dx = o.dx; dz = o.dz; l = 1; } dx /= l; dz /= l; rx = fx - dx * h * 2; rz = fz - dz * h * 2; const p = this.at; p.fx = fx; p.fz = fz; p.rx = rx; p.rz = rz; p.x = (fx + rx) / 2; p.z = (fz + rz) / 2; p.yaw = Math.atan2(dx, -dz); p.dx = dx; p.dz = dz; if (snap) this.sit(v); return p;
  }
  sit(v) { const p = this.at; v.fx = p.fx; v.fz = p.fz; v.rx = p.rx; v.rz = p.rz; v.x = p.x; v.z = p.z; v.yaw = p.yaw; }
  box(v) { const T = this.types[v.t]; return [v.x, v.z, Math.sin(v.yaw), -Math.cos(v.yaw), T.L / 2, T.w]; }
  /** Could whoever drives see a vehicle at q? Fleets are drawn up to 300 m. */
  shows(q, eye) { const dx = q.x - eye.x, dz = q.z - eye.z, d = Math.hypot(dx, dz); return d < 296 && dx * eye.fx + dz * eye.fz > d * .5 && this.s.clear(eye.x, eye.z, q.x, q.z); }
  unseen(v, B) { const x = v.x - B.x, z = v.z - B.z, d = Math.hypot(x, z); return d > 95 || (d > 12 && this.bf && x * this.bf[0] + z * this.bf[1] < -.35 * d); }
  /** Is v in a ring of drivers who all wait for one another? */
  ring(v) { let o = v; for (let i = 0; i < 12; i++) { o = o.stay; if (!o || o.gone || o.v > .3) return false; if (o === v) return true; } return false; }
  /** Shift v by (dx, dz) unless something is there. */
  nudge(v, dx, dz) { const A = this.box(v), N = [...A]; N[0] += dx; N[1] += dz; for (const o of v.near) if (o !== v && !o.gone) { const b = this.box(o), d = meet(N, b, 0, 0); if (d > 0 && d > meet(A, b, 0, 0)) return false; } if (closesOnRider(this.ridersFor(v), A, N, meet)) return false; for (const q of ['x', 'fx', 'rx']) v[q] += dx; for (const q of ['z', 'fz', 'rz']) v[q] += dz; return true; }
  /** Is there room to roll m metres backwards? */
  back(v, m) { const A = this.box(v), T = this.types[v.t]; if (v.s < m + .1) return false; A[0] -= A[2] * m; A[1] -= A[3] * m; const f = b => { const x = b[0] - v.x, z = b[1] - v.z; return x * A[2] + z * A[3] < 0 && meet(A, b, .1, .5) > 0; }; for (const o of v.near) if (o !== v && !o.gone && f(this.box(o))) return false; for (const r of this.ridersFor(v)) if (f(riderBox(r))) return false; return T.L < 13; }
  ridersFor(v) { return v.bore ? this.riders.filter(r => !apart(v, r)) : this.surfaceRiders; }
  drop(i) { const v = this.v[i]; v.gone = 1; this.types[v.t].n--; this.v.splice(i, 1); }
  /** How far v can go along its way before it would touch box b, looked up in steps and then narrowed down; 99 if it never does. A box already within the margin only counts if it gets nearer. */
  reach(v, b, wide, long) {
    const P = v.P, T = this.types[v.t], me = M0; me[4] = T.L / 2; me[5] = T.w; const far = me[4] + b[4] + 2 + wide, put = (i, u) => { const p = i * 4, w = 1 - u; me[0] = P[p] * w + P[p + 4] * u; me[1] = P[p + 1] * w + P[p + 5] * u; const x = P[p + 2] * w + P[p + 6] * u, z = P[p + 3] * w + P[p + 7] * u, l = Math.hypot(x, z) || 1; me[2] = x / l; me[3] = z / l; }; let d0 = 0;
    for (let i = 0; i < v.n; i++) { const x = P[i * 4], z = P[i * 4 + 1]; if (Math.abs(x - b[0]) > far || Math.abs(z - b[1]) > far) continue; me[0] = x; me[1] = z; me[2] = P[i * 4 + 2]; me[3] = P[i * 4 + 3]; const d = meet(me, b, wide, long); if (!i) { d0 = d; continue; } if (d <= d0 + (d0 ? .02 : 0)) continue; if (i === 1 && d0) return 0; let a = 0, c = 1; for (let k = 0; k < 3; k++) { const m = (a + c) / 2; put(i - 1, m); if (meet(me, b, wide, long) > d0) c = m; else a = m; } return LOOK[i - 1] + a * (LOOK[i] - LOOK[i - 1]); } return 99;
  }
  /** Two drivers whose ways touch: the one behind follows, and at a crossing or a merge one of them waits. */
  settle(a, b) {
    if (a.squeeze > 0 || b.squeeze > 0) return; const S = this.s, Ta = this.types[a.t], Tb = this.types[b.t], dx = b.x - a.x, dz = b.z - a.z, R = LOOK[a.n - 1] + LOOK[b.n - 1] + (Ta.L + Tb.L) / 2 + 2; if (dx * dx + dz * dz > R * R) return; const A = a.B, B = b.B, da = this.reach(a, B, .08, .2), db = this.reach(b, A, .08, .2), c = A[2] * B[2] + A[3] * B[3];
    const follow = (v, o, d) => { if (d < v.bd) { v.bd = d; v.bo = o; v.bs = Math.max(0, o.v * c); } if (d < v.gap) { v.gap = d; v.gv = Math.max(0, o.v * c); v.by = o; } }, front = (dx * A[2] + dz * A[3]) - (-dx * B[2] - dz * B[3]) > 0; // front: b is further along than a
    if (da < 90 && db < 90) { if (c > .3) return front ? follow(a, b, da) : follow(b, a, db); /* nose to nose or corner to corner */ const w = this.first(a, b, da, db); if (!w) follow(a, b, da); else follow(b, a, db); if (da > 1.5 && db > 1.5) { follow(a, b, da); follow(b, a, db); } return; }
    if (da < 90) return follow(a, b, da); if (db < 90) return follow(b, a, db);
    // neither stands in the other's way yet: will they meet?
    const P = a.P, Q = b.P, ra = Ta.L / 2, rb = Tb.L / 2, M = M0, N = M1; M[4] = ra; M[5] = Ta.w; N[4] = rb; N[5] = Tb.w; let ia = 99, ib = 99; const na = Math.min(a.c, a.n), nb = Math.min(b.c, b.n), far = (ra + rb + 1) ** 2; for (let i = 0; i < na && i < 99; i++) { M[0] = P[i * 4]; M[1] = P[i * 4 + 1]; M[2] = P[i * 4 + 2]; M[3] = P[i * 4 + 3]; for (let j = 0; j < Math.min(nb, ib === 99 ? 99 : ib); j++) { const x = Q[j * 4] - M[0], z = Q[j * 4 + 1] - M[1]; if (x * x + z * z > far) continue; N[0] = Q[j * 4]; N[1] = Q[j * 4 + 1]; N[2] = Q[j * 4 + 2]; N[3] = Q[j * 4 + 3]; if (meet(M, N, .15, .4)) { ia = Math.min(ia, i); ib = j; break; } } }
    if (ia === 99 || !ia || !ib) return; const ea = LOOK[ia - 1], eb = LOOK[ib - 1]; if (this.first(a, b, ea, eb)) wait(b, a, eb); else wait(a, b, ea);
  }
  /** Is street e part of a roundabout: a small one-way ring? */
  round(e) { let k = this.rings.get(e); if (k !== undefined) return k; const S = this.s; k = false; if (S.one[e]) { let q = e, len = 0, turn = 0; for (let i = 0; i < 40 && len < 450; i++) { len += S.len[q]; const v = S.b[q], a = S.at(q, S.len[q] - .5, {}); let best = -1, bs = -9, bt = 0; for (const f of S.adj[v]) { if (f === q || !S.one[f] || S.a[f] !== v) continue; const b = S.at(f, .5, {}), t = Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz), s = -SIDE * t; if (s > bs && s < 1.1) { bs = s; best = f; bt = t; } } if (best < 0) break; const m = S.at(q, .5, {}); turn += bt + Math.atan2(m.dx * a.dz - m.dz * a.dx, m.dx * a.dx + m.dz * a.dz); q = best; if (q === e) { k = Math.abs(turn) > 5 && len < 450 && len > 25; break; } } } this.rings.set(e, k); return k; }
  /** What it costs v that o comes: whoever is in a roundabout goes first, and where there are no lights whoever comes from the kerb side (from the right in Barcelona). */
  yields(v, o) { const S = this.s, a = this.round(v.e), b = this.round(o.e); if (a !== b) return a ? 0 : 3; if (S.sig.has(v.e) || S.sig.has(o.e) || S.rank[v.e] !== S.rank[o.e]) return 0; return SIDE * (v.B[2] * o.B[3] - v.B[3] * o.B[2]) < -.5 ? 1 : 0; }
  /** Does a go before b? ea, eb: metres each still has to the place where they would meet. */
  first(a, b, ea, eb) { const S = this.s, stuckA = a.to && a.to !== b && !a.to.gone && a.td < ea + .5, stuckB = b.to && b.to !== a && !b.to.gone && b.td < eb + .5; if (stuckA !== stuckB) return !stuckA; if (a.v < .4 && b.v < .4 && a.wait > 1.5 && b.wait > 1.5) return a.hue > b.hue; const cost = (v, e, o) => e / Math.max(v.v, 2.5) + (-SIDE * v.bend > .5 ? 1.4 : 0) /* a turn across the oncoming lane waits */ + (S.rank[v.e] > S.rank[o.e] ? 1 : 0) + this.yields(v, o) + (v.to === o ? 1.2 : 0) + (v.bv < 1 && v.body < e + this.types[v.t].L + 4 ? 3 : 0) - Math.min(v.wait, 8) * .25; const p = cost(a, ea, b), q = cost(b, eb, a); return p === q ? a.hue > b.hue : p < q; }
  /** Room to give a bicycle: how far to pull out (right is positive), and whether there is space to do it. */
  pass(v, T, near) { if (v.halt < 24) return this.kerb(v, T); if (v.sulk) { v.pull = 0; return; } // blocked, and has not had their say yet (src/play/honk.js)
    const S = this.s, A = v.B, P = v.P, still = this.rest > 4; let right = 0, left = 0, give = 0, at = -1;
    // measured where the way comes past the bicycle, not from where the car is now
    const ask = (x, z, fx, fz, hl, w, sp, room) => { if (sp > v.v + 3.5) return; const g = (x - v.x) * A[2] + (z - v.z) * A[3]; if (g < -(T.L / 2 + hl + 2.2) || g > T.L / 2 + hl + 8 + v.v * 2.4) return; let k = 0, bd = 1e9; if (g > 1) for (let i = 0; i < v.n; i++) { const d = (P[i * 4] - x) ** 2 + (P[i * 4 + 1] - z) ** 2; if (d < bd) { bd = d; k = i; } } const p = k * 4, ax = P[p + 2], az = P[p + 3], s = (z - P[p + 1]) * ax - (x - P[p]) * az; if ((fx * ax + fz * az < .6 && sp > .5) || Math.abs(s) > 5) return; const c = s + v.side + clamp(v.pull - v.side, -v.cut * LOOK[k], v.cut * LOOK[k]), n = w + T.w + room; if (Math.abs(c) >= n) return; if (LOOK[k] > at) at = LOOK[k]; give = Math.max(give, room); right = Math.max(right, c + n); left = Math.min(left, c - n); };
    for (const q of this.ridersFor(v)) ask(q.x, q.z, q.fx, q.fz, q.hl, q.hw, q.v, 1.5);
    for (const q of near) { const t = this.types[q.t]; if (q !== v && t.slow && t.slow < 6 && !(T.slow <= t.slow)) ask(q.x, q.z, q.B[2], q.B[3], t.L / 2, t.w, q.v, 1.1); }
    v.free = 1; if (at < 0) { v.pull = 0; return; } let n = v.e * 2 + (v.dir > 0 ? 1 : 0), sn = v.s + at; for (const q of v.way) { if (sn <= S.len[n >> 1]) break; sn -= S.len[n >> 1]; n = q; } const e = n >> 1, L = S.len[e], fwd = n & 1, one = S.one[e]; sn = clamp(sn, 0, L); const off = this.lane(v, n, sn, Q0).off, hw = S.w[e] / 2, R = S.parking ? S.parking.room(e, fwd ? sn : L - sn) : [hw, hw]; let lr = off + R[fwd ? 1 : 0] - T.w - .35, ll = off - R[fwd ? 0 : 1] + T.w + .25;
    for (const q of near) { if (q === v) continue; const dx = q.x - v.x, dz = q.z - v.z, f = dx * A[2] + dz * A[3], s = dz * A[2] - dx * A[3] + v.side, c = q.B[2] * A[2] + q.B[3] * A[3], t = this.types[q.t], a = Math.abs(s); if (a < .6 || a > 7) continue; if (c < -.5 ? f > -T.L / 2 - 2 && f < 16 + (v.v + q.v) * 2.6 : c > .5 && Math.abs(f) < (T.L + t.L) / 2 + 3 + Math.max(0, q.v - v.v) * 3) { if (s > 0) lr = Math.min(lr, s - t.w - T.w - .35); else ll = Math.max(ll, s + t.w + T.w + .35); } }
    if (!one && L - sn < 14 && S.adj[fwd ? S.b[e] : S.a[e]].length > 2) SIDE > 0 ? ll = Math.max(ll, off + T.w - .5) : lr = Math.min(lr, off - T.w + .5); lr = Math.max(0, lr); ll = Math.min(0, ll);
    const min = still ? .45 : give > 1.3 ? .85 : .55, cr = give - Math.max(0, right - lr), cl = give - Math.max(0, ll - left), okR = cr > min, okL = cl > min; v.free = okR || okL ? 1 : 0; if (okR && (!okL || Math.abs(right - v.side) <= Math.abs(left - v.side) - SIDE * .3)) v.pull = Math.min(right, lr); else if (okL) v.pull = Math.max(left, ll); else v.pull = clamp(v.side, ll, lr);
  }
  /** A bus comes to its stop: over to the kerb, as far as parked cars leave room. */
  kerb(v, T) { const S = this.s, L = S.len[v.e], fwd = v.dir > 0, s = Math.min(L, v.s + T.L * .3), off = this.lane(v, v.e * 2 + (fwd ? 1 : 0), s, Q0).off, hw = S.w[v.e] / 2, R = S.parking ? S.parking.room(v.e, fwd ? s : L - s) : [hw, hw]; v.free = 1; v.pull = clamp(off + R[fwd ? 1 : 0] - T.w - .28, 0, 4.5); }
  drive(dt, B, t, C = B) { // C: where one looks from, if the bike stands somewhere else
    this.surfaceRiders = this.riders.some(r => r.below) ? this.riders.filter(r => !r.below) : this.riders;
    const bike = this.bike;
    bike.x = B.x; bike.z = B.z; bike.fx = this.bf?.[0] ?? 0; bike.fz = this.bf?.[1] ?? -1; bike.v = this.bv || 0;
    this.rest = Math.abs(this.riders[0].v) < .6 ? (this.rest || 0) + dt : 0;
    const S = this.s, cells = new Map(), ck = (x, z) => Math.floor(x / 24) * 9973 + Math.floor(z / 24), V = this.v, walk = this.people.walkingOver;
    for (let i = V.length - 1; i >= 0; i--) if (Math.hypot(V[i].x - C.x, V[i].z - C.z) > (this.eye ? 350 : 290)) this.drop(i); for (const v of V) { const k = ck(v.x, v.z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(v); v.B = this.box(v); }
    // what each driver sees: lights, then the way as far as it takes to stop
    for (const v of V) {
      const T = this.types[v.t], L = S.len[v.e], H = T.L / 2; this.plan(v, T); v.held = v.kept = 0; v.bo = v.bd < 60 ? v.bo : null; v.bar = 99; v.body = v.bd; v.bv = v.bs; v.bd = 60; v.bs = 0; v.gap = 60; v.gv = 0; v.by = null; if (v.halt < 58) { v.gap = Math.max(0, v.halt) + 1.5; v.held = 1; } v.cut = v.v < 3 ? .45 : .22; let at0 = 0, n = v.e * 2 + (v.dir > 0 ? 1 : 0); for (let i = -1; i < v.way.length; i++) { if (i >= 0) { at0 += S.len[n >> 1]; n = v.way[i]; } if (at0 - v.s > 48) break; if (T.top === 3 && !v.run) for (const q of this.halts.get(n >> 1) || []) { const raw = at0 + (n & 1 ? q.s : S.len[n >> 1] - q.s) - v.s - H; if (q === v.called || (q.d > 0) !== !!(n & 1) || raw < -1.5 || raw > 48) continue; if (raw < 1 && v.v < .3 && (v.dwell = (v.dwell || 0) + dt) > 7 + v.hue * 6) { v.called = q; v.dwell = 0; continue; } if (Math.max(0, raw) < v.gap - 1.5) { v.gap = Math.max(0, raw) + 1.5; v.held = 1; } } for (const q of S.sig.get(n >> 1) || []) { const raw = at0 + (n & 1 ? q.s : S.len[n >> 1] - q.s) - v.s - H, ds = raw * v.k; if (raw < -.1 || raw > 48) continue; const st = lightState(q.g, t); let stop = st !== 2, full = 0; if (st === 1) { const left = 16 - (t + q.g * 17) % 34; if (ds < v.v * left * .7 && ds < v.v * v.v / 7) stop = false; } else if (st === 2 && v.bv < 1 && v.body - ds < T.L + 3 && v.body > ds && ds < 20 && !(v.idle > 40)) stop = full = 1; /* no room on the far side: keep the crossing clear */ if (stop && ds - 2.4 < v.gap - 1.5) { v.gap = Math.max(0, ds - 2.4) + 1.5; if (full) v.kept = 1; else if (ds < 42) v.held = 1; } if (stop && st !== 1 && v.v < 3.5) v.bar = Math.min(v.bar, Math.max(0, raw - .03)); /* the line itself, whatever happens */ } }
      S.stopLine?.(v, H);
      if (v.end && !v.way.length) v.gap = Math.min(v.gap, L - v.s - H + 1); let far = Math.min(LOOK[LOOK.length - 1], v.v * v.v / 3.4 + 7), n0 = 1; while (n0 < LOOK.length && LOOK[n0 - 1] < far) n0++; v.n = n0; const P = v.P; P[0] = v.x; P[1] = v.z; P[2] = v.B[2]; P[3] = v.B[3]; let last = 0, rx = v.rx, rz = v.rz; const h = T.L * .3; v.bend = 0; for (let i = 1; i < n0; i++) { const o = this.spot(v, LOOK[i] + h, Q0); let dx = o.x - rx, dz = o.z - rz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; rx = o.x - dx * h * 2; rz = o.z - dz * h * 2; P[i * 4] = (o.x + rx) / 2; P[i * 4 + 1] = (o.z + rz) / 2; P[i * 4 + 2] = dx; P[i * 4 + 3] = dz; const y = dx * P[2] + dz * P[3], z = dz * P[2] - dx * P[3], a = Math.atan2(z, y); if (LOOK[i] < 13) { last = Math.max(last, Math.abs(a)); v.bend = Math.abs(a) > Math.abs(v.bend) ? a : v.bend; } } v.curve = last; const claim = Math.min(v.v * v.v / 4 + 5, v.held ? v.gap - 1.5 : 99, v.body); v.c = 1; while (v.c < n0 && LOOK[v.c] < claim) v.c++;
    }
    const by = v => { const L = []; const i = Math.floor(v.x / 24), j = Math.floor(v.z / 24); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = cells.get((i + a) * 9973 + j + b); if (c) for (const o of c) if (!apart(v, o)) L.push(o); } return L; };
    for (const v of V) { v.near = by(v); v.i = this.k0 = (this.k0 || 0) + 1; v.nt = null; v.nd = 0; v.lit = v.gap; } for (const v of V) { for (const o of v.near) if (o.i > v.i) this.settle(v, o); }
    for (let i = V.length - 1; i >= 0; i--) {
      const v = V[i], T = this.types[v.t], H = T.L / 2, L = S.len[v.e], A = v.B; let gap = v.gap, gv = v.gv, soft = 0; if (v.nt && v.nd < gap) { gap = v.nd; gv = 0; } v.to = v.nt; v.td = v.nd;
      // people on foot, then the rider: keep behind until there is room to pass, and never turn across the bike
      if (!v.below) for (const p of walk) { const x = p.x - v.x, z = p.z - v.z; if (x * x + z * z > 900) continue; M2[0] = p.x; M2[1] = p.z; M2[2] = 1; M2[3] = 0; M2[4] = M2[5] = .3; const d = this.reach(v, M2, .5, .5); if (d < gap) { gap = d; gv = 0; soft = 1; } }
      const riders = this.ridersFor(v), d = yieldToRiders(this, v, gap, riders);
      if (d < gap) { gap = d; gv = v.riderSpeed; soft = 1; }
      if (v.nearRider || v.near.length > 1) this.pass(v, T, v.near);
      else v.pull = 0;
      // speed
      let want = clamp(Math.min(S.speed[v.e], S.rank[v.e] > 3 ? 30 : 50) / 3.6 * v.max, 3, 14) * (T.L > 7 ? .82 : 1) * (v.hurry ?? 1); if (T.slow) want = Math.min(want, T.slow); if (v.curve > .3) want = Math.min(want, Math.max(T.L > 7 ? 2.8 : 3.6, 7.6 - v.curve * 3.2)); else if (L - v.s < 12 && S.adj[v.dir > 0 ? S.b[v.e] : S.a[v.e]].length > 2) want = Math.min(want, 7.5); const tv = gap < 1.5 ? Math.min(gv * .8, want) : Math.min(want, Math.sqrt(gv * gv + (gap - 1.5) * 3.6)), dv = clamp(tv - v.v, -7 * dt, (T.L > 7 ? 1.2 : 1.7) * dt); v.brake = damp(v.brake, tv < v.v - .3 || v.v < .3 ? 1 : 0, 8, dt); v.v = Math.max(0, v.v + dv); if (v.v < .02 && tv < .05) v.v = 0;
      let hit = null; v.shy = Math.max(0, (v.shy || 0) - dt); if (v.shy > 0) { v.v = 0; if (v.shy > 2.5) { const k = Math.min(.9, (v.shy - 2.5) * 1.5) * dt; if (this.back(v, k) && this.nudge(v, -A[2] * k, -A[3] * k)) v.s -= k; } } if (v.duck > 0) { v.duck -= dt; const k = .3 * dt * v.edge; if (this.nudge(v, -A[3] * k, A[2] * k) && soft) v.side += k; } const m = v.v * dt; if (m > 0) {
        let j = null; if (v.turns[0] && v.s < v.turns[0].r) j = v.turns[0]; else if (v.turns[1] && v.s > L - v.turns[1].r) j = v.turns[1]; const s0 = v.s, side = v.side; v.k = j ? j.k : 1; v.s += m / v.k; if (v.s - s0 > v.bar) { v.s = s0 + v.bar; v.v = 0; } v.side += clamp(v.pull - v.side, -v.cut * m, v.cut * m); const p = this.pose(v, 0, m), me = M0; let stop = null; const near = v.near; me[4] = H; me[5] = T.w; const old = this.box(v); for (const o of near) { if (o === v || o.gone || v.squeeze > 0 || o.squeeze > 0) continue; const x = o.x - v.x, z = o.z - v.z, r = H + this.types[o.t].L / 2 + 3; if (x * x + z * z > r * r) continue; me[0] = p.x; me[1] = p.z; me[2] = p.dx; me[3] = p.dz; const b = this.box(o), d = meet(me, b, 0, 0); if (d > .05 && d > meet(old, b, 0, 0) + 1e-4) { if (d < .09 && x * p.dx + z * p.dz < 0 && (o.x - p.x) ** 2 + (o.z - p.z) ** 2 > x * x + z * z) continue; /* already touching: whoever is in front drives out */ stop = o; break; } }
        if (!stop) {
          me[0] = p.x; me[1] = p.z; me[2] = p.dx; me[3] = p.dz;
          if (closesOnRider(riders, old, me, meet)) { stop = v; soft = 1; }
        }
        if (stop) { hit = stop === v ? null : stop; v.s = s0; v.side = side; v.v = 0; } else this.sit(v);
      }
      // stuck: try another street, then leave if nobody is looking, and only in the end squeeze through
      const red = v.held && v.lit <= gap + .01 && !hit; v.stay = hit || red || soft ? hit : v.kept && v.lit <= gap ? v.bo : (v.nt && v.nd <= v.gap ? v.nt : v.by); v.idle = v.v < .2 ? (v.idle || 0) + dt : 0; if (v.idle > 45 && v !== this.aboard && this.unseen(v, C)) { this.drop(i); continue; } v.wait = v.v < .2 ? v.wait + dt : 0; if (soft && v.idle > 8 && !v.shy && Math.abs(v.pull - v.side) > .4 && this.back(v, 1.6)) { v.shy = 5; v.duck = 2.5; v.edge = Math.sign(v.pull - v.side); v.idle = 0; } else if (soft && v.idle > 6 && !v.shy && -SIDE * v.side > .12 && v.near.some(o => o !== v && o.v < .3 && (o.stay === v || o.by === v) && o.x * A[2] + o.z * A[3] > v.x * A[2] + v.z * A[3] - 6 && o.B[2] * A[2] + o.B[3] * A[3] < -.5) && this.back(v, 1.6)) { v.shy = 5; v.duck = 2.5; v.edge = SIDE; v.idle = 0; } /* half out behind the bike with someone coming: roll back and tuck in again */ if (red || soft) v.wait = Math.min(v.wait, soft ? 12 : 4); else if (v.wait > 5 && v !== this.aboard && this.unseen(v, C)) { this.drop(i); continue; } else if (v.wait > 3 && !v.shy && this.ring(v)) { if (!v.tried && v.way.length && L - v.s > H + (v.turns[1]?.r || 0)) { v.tried = 1; v.way.length = 0; v.turns.length = 1; v.end = 0; } else if ((v.shied || 0) < 2 && !v.stay.shy && this.back(v, 1.6)) { v.shy = 5; v.shied = (v.shied || 0) + 1; v.wait = 0; } else if (v.wait > 5 && !(v.duck > 0) && (v.ducked || 0) < 2) { const o = v.stay; v.duck = 2.5; v.ducked = (v.ducked || 0) + 1; v.edge = (o.x - v.x) * -A[3] + (o.z - v.z) * A[2] > 0 ? -1 : 1; } else if (v.wait > 14 && v !== this.aboard && Math.hypot(v.x - C.x, v.z - C.z) > 60) { this.drop(i); continue; } } if (v.v > 2) v.tried = v.shied = v.ducked = 0;
      if (v.end && !v.way.length && L - v.s < H + 3 && this.unseen(v, C)) { this.drop(i); continue; }
      if (v.s >= L) { if (!v.way.length) { v.s = L; v.v = 0; if (this.unseen(v, C)) this.drop(i); continue; } v.s -= L; v.from = v.e * 2 + (v.dir > 0 ? 1 : 0); const n = v.way.shift(); v.ri++; v.turns.shift(); v.e = n >> 1; v.dir = n & 1 ? 1 : -1; }
    }
  }
  trimCars(B, want) {
    const away = this.people.outOfSight(B, 45, 6);
    let left = Math.min(3, this.v.length - want);
    for (let i = this.v.length - 1; i >= 0 && left; i--) {
      const v = this.v[i], kind = this.types[v.t];
      if (!kind.p || kind.siren || v.run || v.route || v.keep || v === this.aboard || !away(v)) continue;
      this.drop(i);
      left--;
    }
    this.trimIn = left ? .5 : .1;
  }
  update(dt, B, t, on) {
    const wantV = on ? Math.round(74 * this.density * (BCN ? city.traffic : Math.sqrt(bustle(B.x, B.z)))) : 0; const cold = this.v.length < 10; for (let i = 0; i < (cold ? 160 : 3) && this.v.length < wantV; i++) this.spawnCar(B.x, B.z, cold ? 22 : 120, !cold && this.eye); const P = this.people;
    P.riders.length = 0;
    for (const r of this.riders) if (r !== this.bike && !r.below) P.riders.push(r);
    if (this.density < P.density) this.trimIn = P.trimIn = 0; else if (this.v.length > wantV + 4) this.trimIn ??= 1; // the roads empty in the evening
    if (on && this.trimIn != null) {
      if (this.v.length <= wantV) this.trimIn = null;
      else if (P.cam?.isPerspectiveCamera && (this.trimIn -= dt) <= 0) this.trimCars(B, wantV);
    }
    P.density = this.density; P.bf = this.bf; P.bv = this.bv; if (!P.lent) P.update(dt, B, t, on, this.v); this.buses?.before(dt, B, on, cold); this.drive(dt, this.left || (this.buses?.ride?.v ? FAR : B) /* aboard a bus she stands in nobody's way */, t, B); this.buses?.after(dt);
    this.tuners.clear();
    if (this.s.bores) for (const v of this.v) this.s.tunnels.sink(v, this.types[v.t].L * .3);
    this.near = 99; this.siren = 0; for (const T of this.types) T.items.length = 0; for (const v of [...this.v, ...this.loose, ...this.racers, ...this.meet, ...this.police, ...this.patrol, ...this.hot, ...this.guests, ...this.buses?.rails || []]) { if (v.hidden) continue; const T = this.types[v.t], d = Math.hypot(v.x - B.x, v.z - B.z), q = v.state; this.near = Math.min(this.near, d); if (q.siren) this.siren = Math.max(this.siren, 1 - d / 130); q.speed = v.v; q.brake = v.brake; q.roll += v.v * dt / (T.wheel || .32); q.crank += v.v * dt / 1.05; if (!v.real) { if (this.s.deck || v.onDeck) { const height = this.s.deck?.(v.x, v.z); if (height !== undefined || v.onDeck) v.y = height ?? 0; v.onDeck = height !== undefined; } if (v.kit) this.tuners.add(T, v, d); else T.items.push(v); } }
    this.tuners.draw(t);
    const rise = riseOf(P.cam?.position.y ?? 0);
    for (const T of this.types) if (T.fleet) {
      if (on) this.battered?.draw(T, B.x, B.z, t);
      T.fleet.list = T.items;
      T.fleet.place(B.x, B.z, rise, this.detail);
    }
    if (on && !P.hush) P.draw(dt, B, t, rise, this.detail);
  }
  draw(t, camera, sun, mirror) {
    if (!camera) { for (const { fleet } of this.types) fleet?.draw(t); return; }
    let reflected = mirror.k > 0;
    if (!reflected && mirror.on && mirror.finish.ao) for (const water of mirror.waters) if (mirror.open(water)) { reflected = true; break; }
    const height = under(camera), light = sun.shadow.camera;
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    projection.identity().lookAt(sun.position, sun.target.position, light.up).setPosition(sun.position).invert();
    shade.setFromProjectionMatrix(projection.premultiply(light.projectionMatrix));
    for (const { fleet } of this.types) if (fleet) {
      poseTraffic(fleet.a, t, camera, height, reflected);
      poseTraffic(fleet.b, t, camera, height, reflected);
    }
  }
  hit(B, v) { for (const o of this.patrol.length ? [...this.v, ...this.patrol.filter(q => q.solid)] : this.v) { if (o === this.aboard || o.below) continue; const T = this.types[o.t], fx = Math.sin(o.yaw), fz = -Math.cos(o.yaw), rx = B.x - o.x, rz = B.z - o.z, f = rx * fx + rz * fz, s = rx * -fz + rz * fx, hl = T.L / 2 + .55, hw = T.w + .38; if (Math.abs(f) < hl && Math.abs(s) < hw) { const df = hl - Math.abs(f), ds = hw - Math.abs(s); if (ds < df) { B.x += -fz * Math.sign(s) * ds; B.z += fx * Math.sign(s) * ds; } else { B.x += fx * Math.sign(f) * df; B.z += fz * Math.sign(f) * df; } this.last = o; return true; } } return false; }
}
