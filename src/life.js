// Birds, dogs, cats, buskers, dancers and boats: everyone in Barcelona who is not in a hurry.
import * as town from './cities/vilafranca-places.js'; import { BCN } from './city.js';
import { hash, project, damp, angleTo, clamp } from './data.js';
import { cellOf } from './pack.js';
import { KERB } from './ground.js';
import { WATER } from './road/water.js';
import { Fleet, has } from './world.js';
import { Air } from './air.js';
import { collarOf } from './models/_dog.js';
import * as THREE from 'three';
const R = Math.PI / 180, P = (lat, lon, deg = 0, o = {}) => { const [x, z] = project(lat, lon); return { x, y: KERB, z, yaw: deg * R, state: {}, phase: hash(x * 10 | 0, z * 10 | 0) * 9, ...o }; };

// flocks of pigeons: where, how many. The square in front of El Corte Inglés has had them for a hundred years
const FLOCKS = !BCN ? town.FLOCKS : [[41.38705, 2.17005, 34], [41.38690, 2.16985, 26], [41.38725, 2.17025, 22], [41.38672, 2.17012, 16], [41.38425, 2.17590, 20], [41.38007, 2.17511, 14], [41.38262, 2.17700, 10], [41.38405, 2.18235, 10], [41.38516, 2.17018, 10], [41.38160, 2.17265, 10], [41.37595, 2.17760, 16], [41.40310, 2.17330, 16], [41.40395, 2.17555, 14], [41.39160, 2.18030, 14], [41.38990, 2.18600, 14], [41.40020, 2.15765, 14], [41.40130, 2.15672, 10], [41.38640, 2.16420, 12], [41.37530, 2.14960, 12], [41.37910, 2.16890, 10], [41.38320, 2.16740, 10], [41.38030, 2.18900, 12], [41.41140, 2.17430, 12], [41.40060, 2.20210, 10], [41.38560, 2.18330, 12], [41.37890, 2.16150, 12]];
// monk parakeets: where there are palms and lawns (palms from OpenStreetMap)
const PARROTS = !BCN ? [] : [[41.38700, 2.17035, 6], [41.38960, 2.18560, 7], [41.38780, 2.18480, 6], [41.37760, 2.18760, 6], [41.37990, 2.18770, 6], [41.38010, 2.18380, 6], [41.37760, 2.18040, 5], [41.40330, 2.17290, 6], [41.40420, 2.17570, 6], [41.40760, 2.14900, 6], [41.41330, 2.15300, 6], [41.38010, 2.17512, 4], [41.38700, 2.16350, 4], [41.41180, 2.17440, 5]];
/** What keeps its place in the street: model -> [lat, lon, compass bearing it faces]. */
export const POSTS = {
  street_guitarist: [[41.38419, 2.17684, 225], [41.38207, 2.17425, 150], [41.38352, 2.18165, 60], [41.41345, 2.15300, 180], [41.38985, 2.18610, 200]],
  human_statue: [[41.37810, 2.17616, 237], [41.37762, 2.17648, 57], [41.37722, 2.17676, 237]],
  sardana_ring: [[41.38447, 2.17582, 0]],
};
const CATS = !BCN ? town.CATS : [[41.38290, 2.17880], [41.38170, 2.17790], [41.38080, 2.17700], [41.38390, 2.17990], [41.38560, 2.17940], [41.38430, 2.18080], [41.38000, 2.17220], [41.37930, 2.17120], [41.37840, 2.18910], [41.37930, 2.19010], [41.40190, 2.15560], [41.38330, 2.17450], [41.37660, 2.18860], [41.38480, 2.17860]];
/** The edge of the sea at the beaches, from OpenStreetMap, south to north. The ears hear waves along it. */
export const SHORE = [[41.36956, 2.19018], [41.37029, 2.18959], [41.37113, 2.18943], [41.37211, 2.18962], [41.37321, 2.18995], [41.37499, 2.19073], [41.37585, 2.19127], [41.37675, 2.19220], [41.37737, 2.19285], [41.37824, 2.19277], [41.37942, 2.19325], [41.38025, 2.19398], [41.38087, 2.19470], [41.38879, 2.20130], [41.38941, 2.20162], [41.39020, 2.20232], [41.39074, 2.20315], [41.39099, 2.20375]].map(q => project(...q));
// the harbour boats go from the foot of Columbus down to the new mouth and back, on the line of the harbour bus in OpenStreetMap
const ROUTE = [[41.37415, 2.18030], [41.37281, 2.18313], [41.37249, 2.18370], [41.37215, 2.18405], [41.37175, 2.18419], [41.36853, 2.18402], [41.36815, 2.18424], [41.36789, 2.18469], [41.36776, 2.18556]].map(q => project(...q));
// where the sailing boats go to and fro: from, to
const SAILS = !BCN ? [] : [[[41.37050, 2.19900], [41.38000, 2.20500]], [[41.37600, 2.19950], [41.38350, 2.20900]], [[41.38700, 2.21000], [41.37400, 2.20600]]].map(L => L.map(q => project(...q)));
const GULLS = !BCN ? [] : [[41.37520, 2.17900], [41.37440, 2.18060], [41.37330, 2.18230], [41.37560, 2.18300], [41.37250, 2.18480], [41.37480, 2.18640], [41.37650, 2.18650], [41.37820, 2.18600], [41.37300, 2.18800], [41.37090, 2.18980], [41.37620, 2.19230], [41.37880, 2.19330], [41.38050, 2.19500], [41.38560, 2.20100], [41.38980, 2.20260], [41.37700, 2.17850]];
const along = (L, s) => { for (let i = 0; i < L.length - 1; i++) { const dx = L[i + 1][0] - L[i][0], dz = L[i + 1][1] - L[i][1], d = Math.hypot(dx, dz); if (s <= d || i === L.length - 2) { const t = clamp(s / d, 0, 1); return [L[i][0] + dx * t, L[i][1] + dz * t, dx / d, dz / d]; } s -= d; } }, total = L => L.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - L[i][0], q[1] - L[i][1]), 0);
const TURN = 16; // metres either side of the line: out on the right, about, and home on the other side
/** Where a boat is after u metres of its round along line L, and which way it points. */
function round(L, u) {
  const len = total(L), T = Math.PI * TURN, lap = 2 * (len + T); u %= lap; let s, off, f = 1, r = 0; if (u < len) { s = u; off = TURN; } else if (u < len + T) { const k = (u - len) / TURN; s = len + Math.sin(k) * TURN; off = Math.cos(k) * TURN; f = Math.cos(k); r = -Math.sin(k); } else if (u < 2 * len + T) { s = len - (u - len - T); off = -TURN; f = -1; } else { const k = (u - 2 * len - T) / TURN; s = -Math.sin(k) * TURN; off = -Math.cos(k) * TURN; f = -Math.cos(k); r = Math.sin(k); }
  const g = along(L, clamp(s - 22, 0, len)), h = along(L, clamp(s + 22, 0, len)), p = along(L, clamp(s, 0, len)), l = Math.hypot(h[0] - g[0], h[1] - g[1]) || 1, dx = (h[0] - g[0]) / l, dz = (h[1] - g[1]) / l, over = s - clamp(s, 0, len); return { x: p[0] + dx * over - dz * off, z: p[1] + dz * over + dx * off, yaw: Math.atan2(dx * f - dz * r, -(dz * f + dx * r)), about: r !== 0, lap };
}
/** How a flock of each kind goes up: how near a bike may come, how long it stays up, how high and how wide it circles, and how often it goes up of its own accord (seconds, 0 never). */
const MANNERS = { pigeon: { near: 4.2, stay: 5, more: 3.5, high: 4.5, wide: 13, restless: 0 }, monk_parakeet: { near: 7, stay: 7, more: 1.2, high: 9, wide: 30, restless: 26 } };
const DOGS = { dog_podenco: collarOf({ h: .5, neck: .13, l: .5 }), dog_terrier: collarOf({ h: .27, neck: .05, l: .3 }) }, LEASH = 1.5;

export class Life {
  constructor(scene, streets, world, props) { this.s = streets; this.w = world; this.scene = scene; this.props = props; this.live = []; this.birds = []; this.parrots = []; this.k = 1; this.posts = {}; this.route = ROUTE; this.along = along; this.squawk = null; }
  async fleet(id, list, o) { if (!has(id)) return null; const f = await new Fleet(this.scene, id, list, { live: true, maxFar: 0, ...o }).load(); if (f) this.live.push(f); return f; }
  /** Puts n birds of flock number f on the pavement round x, z, wide metres across or a little more where there is not much of it. */
  settle(list, x, z, n, f, wide) { const hop = { x, z }; for (let i = 0, left = n; i < n * 5 && left; i++) { const a = hash(f, i) * 6.283, r = Math.sqrt(hash(i, f + 50)) * wide * (1 + i / n * .3), q = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }; const c = this.s.own; if (c && (cellOf(q.x) !== c.cx || cellOf(q.z) !== c.cz) || this.s.surface(q.x, q.z) < 1 || this.s.resolve({ ...q }, .3)) continue; /* not on the road, not in a wall */ left--; list.push({ hop, x: q.x, y: KERB, z: q.z, yaw: hash(i, f) * 6.283, phase: hash(i, 9) * 8, state: { fly: 0 }, f: 0, i, fl: f, home: [q.x, q.z] }); } }
  /** Two to six pigeons beside a thing that promises food. */
  scavenge(q, i, seed, n) { for (let j = 0; j < n; j++) { const a = q.yaw + 1.4 + hash(i, j + seed) * 3.4, r = 1 + hash(j, i + seed) * 1.2, x = q.x + Math.sin(a) * r, z = q.z - Math.cos(a) * r, k = this.s.nearest(x, z, 16, 6); if (k && k.d < this.s.w[k.e] / 2 + .15) continue; this.birds.push({ hop: q, x, y: KERB, z, yaw: hash(i, j) * 6.283, phase: hash(j, i) * 8, state: { fly: 0 }, f: 0, i: i * 5 + j, fl: seed + i, home: [x, z] }); } }
  async build(say) {
    for (const id in POSTS) { const f = await this.w.add(id, [], { near: 60, far: 170, maxNear: id === 'sardana_ring' ? 1 : 3, maxFar: 3 }); if (f) this.posts[id] = f; say?.(); }
    const S = this.s;
    await this.fleet('pigeon', this.birds, { near: 34, far: 110, maxNear: 60, maxFar: 110, farShadow: false }); await this.fleet('monk_parakeet', this.parrots, { near: 40, far: 120, maxNear: 14, maxFar: 28, farShadow: false }); say?.();
    this.gulls = GULLS.map((q, i) => { const [x, z] = project(...q); return { cx: x, cz: z, x, y: 9, z, yaw: 0, phase: i * 1.7, state: { fly: 1 }, r: 16 + hash(i, 1) * 24, h: 6 + hash(i, 2) * 12, w: (.16 + hash(i, 3) * .1) * (i & 1 ? 1 : -1) }; }); await this.fleet('yellow_legged_gull', this.gulls, { near: 110, far: 110, maxNear: 8 }); say?.();
    this.boats = [0, 1].map(i => ({ s: i * total(ROUTE) * 1.05, v: 3.4, x: 0, y: WATER, z: 0, yaw: 0, state: { speed: 1 }, phase: i * 3 })); await this.fleet('harbour_boat', this.boats, { near: 240, far: 1500, maxNear: 2, maxFar: 2 });
    this.yachts = SAILS.flatMap((L, k) => [0, 1].map(i => ({ L, s: i * total(L) * .9 + k * 70, v: 2.3 + hash(k, i) * .7, x: 0, y: WATER, z: 0, yaw: 0, state: {}, phase: k * 2 + i }))); await this.fleet('sailing_boat', this.yachts, { near: 260, far: 1900, maxNear: 2, maxFar: 6 }); say?.();
    this.cats = CATS.map((q, i) => { const o = P(...q, hash(i, 3) * 360), g = S.nearest(o.x, o.z, 40, 6); if (!g) return null; const side = i & 1 ? 1 : -1, w = S.w[g.e] / 2 + .35; return { e: g.e, s: g.s, dir: 1, sd: side, w, sp: 1.1, x: g.x - g.dz * w * side, y: KERB, z: g.z + g.dx * w * side, yaw: Math.atan2(-g.dz * -side, g.dx * -side) + Math.PI, phase: i * 1.9, state: { speed: 0 } }; }).filter(Boolean); await this.fleet('old_town_cat', this.cats, { near: 45, far: 46, maxNear: 4 });
    this.dogs = { dog_podenco: [], dog_terrier: [] }; for (const id in this.dogs) await this.fleet(id, this.dogs[id], { near: 60, far: 61, maxNear: 4 }); this.leads = this.scene.add && this.leash(); this.air = new Air(this.scene, this.props); return this;
  }
  /** What lives in a cell: buskers and the like at their pitch, flocks, and pigeons beside what promises food. */
  *add(c) {
    const S = this.s, here = q => cellOf(q.x) === c.cx && cellOf(q.z) === c.cz, spot = ([lat, lon]) => { const [x, z] = project(lat, lon); return { x, z }; }; c.life = []; yield; for (const [id, L] of Object.entries(POSTS)) { const list = L.map(q => P(...q)).filter(here); if (list.length && this.posts[id]) { c.life.push([this.posts[id], list]); for (const o of list) { if (id === 'sardana_ring') { for (let i = 0; i < 10; i++) S.post(o.x + Math.sin(i * .628) * 1.8, o.z + Math.cos(i * .628) * 1.8, .4); } else { S.resolve(o, .75); /* clear of a kiosk or a wall */ S.post(o.x, o.z, .45); } } this.posts[id].join(list); } }
    const n0 = this.birds.length, m0 = this.parrots.length; FLOCKS.forEach((q, f) => { const o = spot(q); if (here(o)) this.settle(this.birds, o.x, o.z, q[2], f, 3 + Math.sqrt(q[2]) * .75); }); PARROTS.forEach((q, f) => { const o = spot(q); if (here(o)) this.settle(this.parrots, o.x, o.z, q[2], f + 300, 4); });
    for (const [id, share, seed] of [['terrassa', .026, 500], ['terrassa_petita', .03, 700]]) for (const [i, q] of (c.L.things[id] || []).entries()) if (hash(i, seed) < share) this.scavenge(q, i, seed, 2 + Math.floor(hash(i, seed + 1) * 4));
    c.birds = this.birds.slice(n0); c.parrots = this.parrots.slice(m0);
  }
  *remove(c) { for (const [f, list] of c.life || []) f.leave(list); for (const k of ['birds', 'parrots']) if (c[k]?.length) { const S = new Set(c[k]), L = this[k]; let n = 0; for (const b of L) if (!S.has(b)) L[n++] = b; L.length = n; } /* the fleets hold these very lists */ c.life = c.birds = c.parrots = null; }
  /** One thin cord for each dog, drawn together. */
  leash() { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0045, .0045, 1, 5).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x24252a, roughness: .7 }), 8); m.name = 'dog-leads'; m.frustumCulled = false; m.castShadow = true; m.count = 0; m.visible = false; this.scene.add(m); return m; }
  /** Dogs belong to people of the crowd (this.people, set by the game): one lone walker in five who has the left hand free holds a lead, and the dog trots a step ahead at that side. */
  walkies(dt) {
    const T = this.people, M = this.leads; if (!M) return; for (const id in this.dogs) this.dogs[id].length = 0; let n = 0;
    if (T?.crowd && T.crowd.visible !== false) for (const p of T.p) {
      if (n >= 7 || p.gone || p.sit || p.L || p.team || p.nodog || hash(p.n, 88) > .2 || p.C?.tags?.some(t => t === 'run' || t === 'noumb') || p.d > 58) continue; const id = hash(p.n, 89) < .45 ? 'dog_podenco' : 'dog_terrier', D = p.dog ||= { x: p.x, z: p.z, y: KERB, yaw: p.yaw, phase: p.n % 7, state: { speed: 0 } }, c = Math.cos(p.yaw), s = Math.sin(p.yaw), go = p.v > .15 ? 1 : 0, tx = p.x - c * .62 + s * (.55 * go + .15), tz = p.z - s * .62 - c * (.55 * go + .15), q = { x: tx, z: tz }; if (Math.hypot(D.x - p.x, D.z - p.z) > 4) { D.x = tx; D.z = tz; }
      this.s.resolve(q, .22); const ox = D.x, oz = D.z; D.x = damp(D.x, q.x, 3.4, dt); D.z = damp(D.z, q.z, 3.4, dt); const g = Math.hypot(D.x - p.x, D.z - p.z); if (g > LEASH) { D.x = p.x + (D.x - p.x) * LEASH / g; D.z = p.z + (D.z - p.z) * LEASH / g; } const v = dt ? Math.hypot(D.x - ox, D.z - oz) / dt : 0; D.state.speed = damp(D.state.speed, v < .12 ? 0 : Math.min(v, 3), 7, dt); D.y = damp(D.y, p.y, 12, dt); if (v > .2) D.yaw += angleTo(D.yaw, Math.atan2(D.x - ox, -(D.z - oz))) * Math.min(1, dt * 6); this.dogs[id].push(D);
      // from the left hand (bone 23 of the crowd) to the collar
      const b = T.crowd.bonesOf(p.row), o = 23 * 12, k = p.scale, hx = b[o + 3] * k * p.wide, hy = b[o + 7] * k, hz = b[o + 11] * k * p.wide, [up, ahead] = DOGS[id], a = this.a ||= new THREE.Vector3(), e = this.e ||= new THREE.Vector3(), X = this.X ||= new THREE.Object3D(); a.set(p.x + c * hx - s * hz, p.y + hy, p.z + s * hx + c * hz); e.set(D.x + Math.sin(D.yaw) * ahead, D.y + up, D.z - Math.cos(D.yaw) * ahead); X.position.copy(a).add(e).multiplyScalar(.5); X.scale.set(1, 1, a.distanceTo(e)); X.lookAt(e); X.updateMatrix(); M.setMatrixAt(n++, X.matrix);
    }
    M.count = n; M.visible = n > 0; M.instanceMatrix.needsUpdate = true;
  }
  /** Cats sit by the wall and watch; when a bike comes close they run along it. */
  prowl(o, dt, d, speed) { const scared = d < 5 && speed > 1.5, S = this.s; if (scared) o.run = 2.6; o.run = Math.max(0, (o.run || 0) - dt); const stroll = Math.sin(this.t * .11 + o.phase * 3) > .82 ? .55 : 0, want = o.run ? 4.6 : stroll; o.state.speed = damp(o.state.speed, want, 6, dt); if (o.state.speed < .06) { o.state.speed = 0; return; } const L = S.len[o.e]; o.s += o.dir * o.state.speed * dt; if (o.s < .6 || o.s > L - .6) { o.s = clamp(o.s, .6, L - .6); o.dir *= -1; } const q = S.at(o.e, o.s), T = { x: q.x - q.dz * o.w * o.sd, z: q.z + q.dx * o.w * o.sd }; S.resolve(T, .16); S.bumpPosts(T, .2); o.x = damp(o.x, T.x, 7, dt); o.z = damp(o.z, T.z, 7, dt); o.yaw += angleTo(o.yaw, Math.atan2(q.dx * o.dir, -q.dz * o.dir)) * Math.min(1, dt * 8); }
  /** A flock lifts off when a bike comes at it, circles, and settles again. Returns how loud its wings are at x, z (0..1). */
  flock(list, M, dt, x, z, t, high, speed) {
    let flap = 0; for (const b of list) { const d = Math.hypot(b.x - x, b.z - z); if (d > 150) { if (b.f) { b.f = 0; b.x = b.home[0]; b.z = b.home[1]; } b.y = KERB; continue; } const bored = M.restless && dt && Math.floor((t + b.fl * 7.3) / M.restless) !== Math.floor((t - dt + b.fl * 7.3) / M.restless); if (!b.f && !high && (d < M.near && speed > 1.2 || bored || b.up && b.up <= t)) { b.f = M.stay + hash(b.i, 4) * M.more; b.T = b.f; b.away = Math.atan2(b.hop.z - z, b.hop.x - x) + (hash(b.i, 8) - .5) * (bored ? .5 : 1.2); b.fx = b.x; b.fz = b.z; if (M.restless) this.squawk = b; }
      if (b.f) { b.f = Math.max(0, b.f - dt); const u = 1 - b.f / b.T, up = Math.sin(Math.PI * Math.min(1, u)), r = Math.sin(Math.PI * u) * M.wide, a = b.away + u * 2.2, px = b.x, pz = b.z, k = u > .6 ? (u - .6) / .4 : 0, tx = b.fx + Math.cos(a) * r, tz = b.fz + Math.sin(a) * r; b.x = tx + (b.home[0] - tx) * k * k; b.z = tz + (b.home[1] - tz) * k * k; b.y = KERB + up * (M.high + b.i % 5 * .7); if (dt && Math.hypot(b.x - px, b.z - pz) > .003) b.yaw = Math.atan2(b.x - px, -(b.z - pz)); b.state.fly = damp(b.state.fly, b.f > .25 ? 1 : 0, 9, dt); if (d < 30) flap = Math.max(flap, b.state.fly * (1 - d / 30)); if (!b.f) b.y = KERB; }
      else { b.state.fly = damp(b.state.fly, 0, 8, dt); const w = Math.sin(t * .4 + b.phase * 5); if (w > .3) { b.x += Math.sin(b.yaw) * .22 * dt; b.z -= Math.cos(b.yaw) * .22 * dt; } if (Math.hypot(b.x - b.home[0], b.z - b.home[1]) > 1.4) b.yaw = Math.atan2(b.home[0] - b.x, -(b.home[1] - b.z)); else b.yaw += Math.sin(t * .7 + b.phase) * dt * .5; } } return flap;
  }
  update(dt, x, z, t, high, speed) {
    this.t = t; this.air?.update(dt, x, z, high); this.flap = this.flock(this.birds, MANNERS.pigeon, dt, x, z, t, high, speed); this.flock(this.parrots, MANNERS.monk_parakeet, dt, x, z, t, high, speed); if (!high) { for (const o of this.cats) { const d = Math.hypot(o.x - x, o.z - z); if (d < 70) this.prowl(o, dt, d, speed); } this.walkies(dt); }
    for (const g of this.gulls) { const a = t * g.w + g.phase * 4; g.x = g.cx + Math.cos(a) * g.r; g.z = g.cz + Math.sin(a) * g.r; g.y = g.h + Math.sin(t * .5 + g.phase) * 1.5; g.yaw = Math.atan2(-Math.sin(a) * g.w, -Math.cos(a) * g.w); g.roll = g.w > 0 ? -.3 : .3; }
    for (const [list, line, heel, slow] of [[this.boats, () => ROUTE, 0, 1.6], [this.yachts, b => b.L, .13, 1.4]]) for (const b of list) { const q = round(line(b), b.s), v0 = b.v0 ??= b.v; b.v = damp(b.v, q.about ? slow : v0, .5, dt); b.s = (b.s + b.v * dt) % q.lap; b.x = q.x; b.z = q.z; b.yaw = b.first ? b.yaw + angleTo(b.yaw, q.yaw) * Math.min(1, dt * 1.2) : q.yaw; b.first = 1; b.y = WATER + Math.sin(t * .8 + b.phase) * .07; b.roll = heel + Math.sin(t * .6 + b.phase) * .02; }
    for (const f of this.live) { f.place(x, z, high); f.draw(t); }
  }
}
