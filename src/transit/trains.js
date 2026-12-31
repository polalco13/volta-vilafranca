// The trains of this minute, drawn where the timetable has them. src/transit/stock/ makes them, src/transit/ride.js lets her ride.
import { BCN } from '../city.js';
import * as THREE from 'three';
import { on } from '../play/bus.js';
import { H } from '../land.js'; import { now } from './clock.js'; import { net, T, runs, place, path } from './timetable.js';
import { ON } from './stock/facts.js'; import { shapes, Train, seriesOf } from './stock/index.js'; import { Floors } from './floor.js'; import { Tunnels, halfOf } from './tunnel.js'; import { Country } from './country.js';
import { survey } from './kit/platform.js'; import { breath } from './kit/breath.js'; import { Ride } from './ride.js'; import { Aboard } from './aboard.js'; import { Driver } from './drive/index.js';
const SIGHT = 420, CLOSE = 150, soft = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** What one walks on in a car, in its own frame: the floor, benches, both ends. */
export function carFloor(F, S, kind) {
  const f = new Floors(), K = S.kinds[kind], E = K.half, x = F.w - .1, z0 = kind === 'cab' ? -E + F.cab + .05 : -E + .3, g = F.gap / 2 + .06; f.flat(-x, z0, x, E - .3, 0, { sound: 'rubber', top: 2 }); f.flat(-.62, E - .3, .62, E + g, 0, { sound: 'metal', top: 2 }); if (kind === 'mid') f.flat(-.62, -E - g, .62, -E + .3, 0, { sound: 'metal', top: 2 });
  for (const e of kind === 'cab' ? [1] : [-1, 1]) for (const s of [-1, 1]) { f.wall([s * x, e * (E - .34)], [s * .64, e * (E - .34)], 0, 2.2); f.wall([s * .64, e * (E - .34)], [s * .64, e * (E + g)], 0, 2.2); } if (kind === 'cab') f.wall([-x, z0], [x, z0], 0, 2.2);
  for (const s of [-1, 1]) { let a = z0; for (const z of [...K.doors, null]) { const b = z === null ? E - .3 : z - F.door.wide / 2; f.wall([s * x, a], [s * x, b], 0, 2.2); a = z + F.door.wide / 2; } } for (const q of K.seats) { const s = Math.sign(q.x), d = s * (x - .5); f.wall([d, q.z - .23], [d, q.z + .23], 0, .5); for (const e of [-.23, .23]) f.wall([d, q.z + e], [s * x, q.z + e], 0, .5); } return f;
}

export class Trains {
  constructor(below) { this.below = below; this.G = below.G; this.views = new Map(); this.pool = []; this.tunnels = new Tunnels(below); this.country = new Country(below, this.tunnels); this.t = 9; this.sides = new Map(); this.list = []; this.rail = { kind: ['metro', 'rail', 'funicular'], near: { x: 0, z: 0, r: SIGHT } }; this.wait = null; }
  async start() {
    await net(); if (BCN) (await import('./special/urquinaona/rails.js')).settle(); T.ground = T.ground || H; this.tunnels.survey();
    const [first, line] = BCN ? ['9000', 'L4'] : ['465', 'R4']; await shapes(first); await new Promise(r => setTimeout(r, 60));
    this.pool.push(await this.make(first, T.lines.find(l => l.id === line)));
    new Ride(this);
    this.driver = new Driver(this);
    on('ridealong', run => {
      if (run.pattern.bus) return;
      const series = seriesOf(run.line.id, run.id);
      if (series) shapes(series).catch(e => console.error('train', e));
    });
    this.ready = true; this.people = new Aboard(this); this.people.start().catch(e => console.error('aboard', e)); return this;
  }
  /** A new train of a series, its shaders made before it is seen. */
  async make(series, line) { const S = await shapes(series); const t = new Train(S, line); t.series = series; t.lineId = line.id; await this.below.ready(t.group); t.carriers = t.cars.map((c, i) => { const K = S.kinds[c.kind], F = S.F; S.floors ||= {}; S.floors[c.kind] ||= carFloor(F, S, c.kind); return { train: t, i, matrix: new THREE.Matrix4(), floor: S.floors[c.kind], seats: K.seats.map(s => ({ x: s.x, y: s.y - F.floor, z: s.z, yaw: s.yaw })), doors: K.doors.flatMap(z => [-1, 1].map(side => ({ x: side * (F.w - .1), z, w: F.door.wide, side, open: 0 }))), half: K.half + F.gap / 2 }; }); return t; }
  get(run) { // the drawn train of a run: a used one of the same series and line, or a new one, one at a time
    const s = seriesOf(run.line.id, run.id), k = this.pool.findIndex(t => t.series === s && t.lineId === run.line.id); if (k >= 0) return this.pool.splice(k, 1)[0]; if (!this.wait) this.wait = this.make(s, run.line).then(t => { this.recycle(t); this.wait = null; }, e => { console.error('train', e); this.wait = null; }); return null; }
  /** Which side of the train the platform is on: away from the other track, but between the two at an island. */
  side(run, stop = run.stop) { return stop ? this.sideOf(run.pattern.way, stop) : 1; }
  sideOf(way, stop) { const key = way + ' ' + stop.id; let s = this.sides.get(key); if (s !== undefined) return s; s = 1; const st = stop.station; for (const S of this.below.here) if (S.id === st) { for (const p of S.facts.parts || []) { const V = survey(st, p), q = V?.all.find(q => q.i === way); if (!q || p.pair && Math.min(Math.abs(q.side), Math.abs(q.side - (V.B?.side ?? 0))) > 1) continue; /* another island's track */ const o = Math.abs(q.side) < 1 ? V.B : V.A, right = o ? Math.sign((o.x - q.x) * Math.cos(q.yaw) + (o.z - q.z) * Math.sin(q.yaw)) : -1; s = /^(island|inner)$/.test(p.layout) ? right || 1 : -right || 1; if (p.layout === 'both') s = 2; /* out on one side, in on the other */ if (p.sides && p.layout !== 'stacked') s = p.sides[Math.abs(q.side) < 1 ? 0 : 1]; /* where the platforms do not lie as usual */ if (p.layout === 'single' && !V.B && p.side) s = q.back ? -p.side : p.side; /* one track, one platform: the facts say on which hand */ if (p.layout === 'stacked') s = p.sides?.[Math.abs(q.rail - V.A.rail) < 1.5 ? 0 : 1] ?? 1; /* one floor over the other, both beside the same well */ if (p.layout === 'single' && p.side && Math.abs(q.side) < 1) s = q.back ? -p.side : p.side; } this.sides.set(key, s); } return s; }
  /** Before she moves: every train to its place, so that she stands still in hers. */
  update(dt) {
    if (!this.ready) return;
    const F = this.G.foot, W = this.below;
    if (!this.keep && (!F.deep || W.temple?.on || W.norrsken?.on || W.poblenou?.on || W.penthouse?.on || W.pharmacies?.on || W.nightclub?.on || W.shops?.on || F.car?.outside || F.floor?.outside || W.bank?.on)) {
      if (this.clock) this.clear();
      return;
    }
    this.driver.step(dt); const p = F.pos, c = this.clock = now();
    this.rail.near.x = p.x; this.rail.near.z = p.z; const L = this.list = runs(c, this.rail).filter(r => ON[r.line.id]), mine = this.ride?.run;
    if (mine && !L.includes(mine)) { const r = runs(c, q => q.id === mine.id)[0]; if (r) L.push(r); } // after a jump of the clock hers is far off, and she with it
    if ((this.t += dt) > .4) { this.t = 0; this.tunnels.follow(p.x, p.z, F.deep ? F.y : H(p.x, p.z)); this.country.follow(p.x, p.z, F.deep ? F.y : H(p.x, p.z), mine); }
    const seen = new Set(), lights = []; for (const r of L) { const o = place(r, 0, r.nose ||= {}), d = Math.hypot(o.x - p.x, o.z - p.z); let v = this.views.get(r.id); if (!v) { v = this.get(r); if (!v) continue; v.run = r; this.views.set(r.id, v); W.scene.add(v.group); v.told = null; } seen.add(r.id); v.run = r; v.d = d; this.lay(v, r, c); const b = place(r, v.length, v.tail ||= {}); lights.push({ d, x: o.x, z: o.z, y: o.y, bx: b.x, bz: b.z }); }
    for (const [id, v] of this.views) if (!seen.has(id)) this.remove(id, v);
    lights.sort((a, b) => a.d - b.d); this.tunnels.light(lights); this.pass(); this.driver.place(dt); this.ride?.update(dt); this.people?.update(dt);
  }
  frame(dt, camera) { this.country.frame(); }
  /** A platform and a train that comes in at a chosen second, for the film. */
  stage(o) { return import('./stage.js').then(m => m.stage(this.G, o)); }
  lay(v, r, c) {
    const F = this.G.foot, at = r.pattern.at, L = v.length, stop = r.stop, left = r.leaves ? r.leaves - c.s : 99, closing = stop && r.open > 0 && left < 3.2, side = v.side = stop ? this.side(r) : v.side || 1, lamp = closing && (c.s * 3 % 1) < .55 ? 1 : 0;
    const hs = v.hs !== r.pattern.id ? (v.hs = r.pattern.id, v.half = null) : 0; if (!v.half || v.half.some(q => q === null)) v.half = r.pattern.stops.map(s => s.station ? halfOf(s, [r.line.id]) : 45); const air = b => { const m = r.m - b; let k = 0; for (let i = Math.max(0, r.i - 1); i < Math.min(at.length, r.i + 3); i++) { const h = v.half[i] ?? 45; if (h) k = Math.max(k, 1 - soft(h - 3, h + 5, Math.abs(m - (at[i] - L / 2)))); } return k; };
    v.set((b, o) => place(r, b, o), { open: r.open, side, lamp, below: 1 - this.country.open(path(r.pattern), r.m - L / 2), air, sway: r.v > .05 ? r : null, beat: r.open > .9 ? 1 : 0, manned: this.driver.is(r) ? 1 : 0 }); const near = v.d < CLOSE + L; v.detail(near);
    if (near) { const i = stop ? r.i : Math.min(r.i + 1, at.length - 1), beat = !stop && c.s % 1 < .5, m = Math.floor(c.s / 60); v.tell({ stops: r.pattern.stops.map(s => T.stations.get(s.station)?.name || s.name), i, at: !!stop, beat, to: r.to, number: String(400 + (r.start / 7 | 0) % 60 + (r.dir ? 1 : 0)), clock: `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, side: this.side(r, r.pattern.stops[i]) }); }
    v.cars.forEach((q, i) => { const k = v.carriers[i], e = k.matrix; e.copy(q.M); const f = v.F.floor; e.elements[12] += q.y.x * f; e.elements[13] += q.y.y * f; e.elements[14] += q.y.z * f; const s = q.turned ? -side : side; for (const d of k.doors) d.open = side === 2 || d.side === s ? r.open : 0; if (v.d < 200) F.cars.add(k); else if (F.car !== k) F.cars.delete(k); });
  }
  /** Through the gangway: she belongs to the next car from its middle on. */
  pass() { const F = this.G.foot, c = F.car, a = F.at; if (!c?.train || !a || Math.abs(a.z) < c.half) return; const v = c.train, n = v.carriers.find(k => { if (Math.abs(k.i - c.i) !== 1) return false; const M = PM.copy(k.matrix).invert().multiply(c.matrix), p = PV.set(a.x, a.y, a.z).applyMatrix4(M); return Math.abs(p.z) <= k.half + .05; }); if (!n) return; a.yaw += F.carYaw(c) - F.carYaw(n); a.x = PV.x; a.y = PV.y; a.z = PV.z; F.car = n; }
  remove(id, v) {
    const F = this.G.foot;
    this.views.delete(id); v.group.removeFromParent();
    for (const q of v.carriers) F.cars.delete(q);
    if (F.car && v.carriers.includes(F.car)) this.lost?.(v);
    this.recycle(v);
  }
  async recycle(v) {
    this.pool.push(v);
    if (this.pool.length > 5) {
      const old = this.pool.shift();
      await breath();
      old.dispose();
    }
  }
  clear() {
    for (const [id, v] of this.views) this.remove(id, v);
    this.list = []; this.clock = null; this.t = 9;
    this.country.pause();
    this.ride.update(0); this.people.update(0);
  }
}
const PM = new THREE.Matrix4(), PV = new THREE.Vector3();
