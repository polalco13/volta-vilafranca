import { isReady } from '../../outline.js';
import { at } from '../../play/ways.js';
import { carTouch } from '../touch.js';
import { detour } from './detour.js';
import { indicator, radar } from './signals.js';

const PATROLS = { granvia: 780, meridiana: 740 }, LIMIT = 120 / 3.6;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const across = (p, side) => ({ x: p.x - p.dz * side, z: p.z + p.dx * side });

export class Course {
  constructor(drive) { this.drive = drive; this.runs = 0; }
  grid(races) {
    this.stop();
    this.races = races;
    this.van = races.race.rivals ? this.delivery() : null;
  }
  start() {
    const races = this.races;
    if (!races || races.state !== 'go' || !this.drive.on) return;
    const id = races.race.id;
    if (PATROLS[id]) this.check = races.line.find(q => q.way >= PATROLS[id]);
    if (id === 'granvia' && this.runs++ % 2 === 0) this.side = detour(races, this.drive.streets);
    this.time = 0;
  }
  place(id, p, yaw, signal) {
    const { traffic: T, obstacles, body } = this.drive, t = T.types.findIndex(k => k.id === id), kind = T.types[t];
    if (!kind?.fleet || !isReady(p.x, p.z)) return;
    const o = { x: p.x, z: p.z, fx: Math.sin(yaw), fz: -Math.cos(yaw), hl: kind.L / 2 + 1, hw: kind.w + .35 };
    if (carTouch(o, body) || !obstacles.free(o)) return;
    const v = T.fresh(t, 0, 0, 1, { x: p.x, z: p.z, dx: o.fx, dz: o.fz });
    Object.assign(v, { color: kind.c[0], v: 0, keep: 1, brake: 1 });
    kind.n++; obstacles.loosen(v); obstacles.ground(v, v.loose, 1);
    if (signal) { v.signal = signal(); this.drive.scene.add(v.signal.root); }
    return v;
  }
  delivery() {
    const { line } = this.races, { obstacles, body } = this.drive;
    for (const [i, q] of line.entries()) {
      if (q.way > 260) break;
      if (q.way < 150 || q.v < 32 || distance(q, body) < 100 || !line.slice(i - 4, i + 5).every(p => Math.min(p.left, p.right) >= 2.8)) continue;
      let end = q.m;
      for (let j = i + 1; j < line.length && end < q.m + 120; j++) {
        const p = line[j], offset = (p.x - q.x) * q.dz - (p.z - q.z) * q.dx;
        if (Math.abs(offset) > .85 || p.left + offset < 2.8 || p.right - offset < 2.8) break;
        end = p.m;
      }
      if (end < q.m + 32 || ![-3, 3].every(s => obstacles.free({ ...across(q, s), fx: q.dx, fz: q.dz, hl: 6, hw: 1.1 }))) continue;
      const van = this.place('white_van', q, Math.atan2(q.dx, -q.dz));
      if (van) { this.lane = q; this.stopAt = end - 6; return van; }
    }
  }
  deliver(dt) {
    const b = this.van.loose, q = this.lane;
    if (!b || !this.drive.traffic.loose.includes(this.van)) { this.split(false); this.van = null; return; }
    this.vanAt = q.m + (b.x - q.x) * q.dx + (b.z - q.z) * q.dz;
    const offset = (b.x - q.x) * q.dz - (b.z - q.z) * q.dx;
    this.split(Math.abs(offset) < 1.5);
    if (Math.abs(offset) > .9 || Math.abs(b.spin) > .1 || Math.abs(b.slide) > .4 || b.damage?.wear) this.stopAt = 0;
    if (this.vanAt + b.speed ** 2 / 6.8 >= this.stopAt) return;
    const speed = Math.min(8, b.v + 5.5 * dt);
    b.vx = q.dx * speed; b.vz = q.dz * speed;
  }
  split(on) {
    for (const r of this.races.rivals) {
      const gap = this.vanAt - r.pilot.m;
      if (on && gap > -8 && gap < 80) r.pilot.prefer = r.index % 2 ? 3 : -3;
      else if (Math.abs(r.pilot.prefer) === 3) r.pilot.prefer = null;
    }
  }
  station() {
    const { line } = this.races, start = line.indexOf(this.check);
    for (const q of line.slice(start, start + 14)) {
      if (q.right < 3.2 || q.v < 38) continue;
      const v = this.place('guardia_urbana', across(q, q.right), Math.atan2(q.dx, -q.dz), radar);
      if (v) { this.patrol = v; this.check = q; this.seen = this.along = undefined; return; }
    }
  }
  scan() {
    const v = this.patrol, q = this.check, { body: c, streets, traffic, chase } = this.drive;
    const x = c.x - v.x, z = c.z - v.z, along = x * q.dx + z * q.dz, side = z * q.dx - x * q.dz;
    const previous = this.along; this.along = along;
    const fleet = traffic.types[v.t].fleet;
    if (along < 0 && along > -110 && !v.hidden && [fleet.a, fleet.b].some(crowd => {
      const i = crowd?.drawn?.indexOf(v); return i >= 0 && i < crowd.inView;
    }) && streets.clear(c.x, c.z, v.x, v.z)) this.seen = this.time;
    if (along < 0) return;
    this.check = null;
    if (!(previous < 0 && along - previous < 10 && this.time - this.seen < 1.5) || side > 1.6 || side < -q.left - q.right - 1.6) return;
    if (c.speed <= LIMIT || chase.state || v.hidden || !streets.clear(c.x, c.z, v.x, v.z)) return;
    const at = { x: v.x, z: v.z, yaw: v.yaw };
    this.remove(v); this.patrol = null; chase.speeding(at);
  }
  block() {
    const { side, races } = this;
    for (const d of [16, 22, 28, 34]) {
      const p = at(races.way, side.fork + d);
      const v = this.place('tmb_bus', p, Math.atan2(p.dx, -p.dz) + .47, indicator);
      if (v) { this.bus = v; side.take(); this.side = null; return; }
    }
  }
  step(dt) {
    const R = this.races, D = this.drive;
    if (R?.state !== 'go' || !D.on || !(dt > 0)) return;
    this.time += dt;
    if (this.van) this.deliver(dt);
    if (this.check && !this.patrol) {
      const d = distance(D.body, this.check);
      if (d < 100) this.check = null;
      else if (d < 234) this.station();
    }
    if (this.side) {
      const d = distance(D.body, this.side);
      if (d < 120 || R.rivals.some(r => R.line[r.pilot.i].way > this.side.fork - 55)) this.side = null;
      else if (d < 245) this.block();
    }
    for (const key of ['patrol', 'bus']) {
      const v = this[key]; if (!v) continue;
      if (v.gone || !D.traffic.loose.includes(v)) { this.remove(v); this[key] = null; continue; }
      const { root, step } = v.signal;
      root.position.set(v.x, v.y, v.z); root.rotation.y = -v.yaw; step(this.time);
    }
    if (this.check && this.patrol) this.scan();
  }
  remove(v) {
    if (!v) return;
    const T = this.drive.traffic, i = T.loose.indexOf(v);
    if (i !== -1) { T.loose.splice(i, 1); T.types[v.t].n--; v.gone = 1; v.loose = null; }
    const root = v.signal?.root;
    if (root) { root.removeFromParent(); for (const m of root.children) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } }
  }
  stop() {
    if (!this.races) return;
    this.remove(this.van); this.remove(this.bus); this.remove(this.patrol);
    if (this.van) this.split(false);
    this.races = this.van = this.lane = this.bus = this.patrol = this.side = this.check = null;
  }
}
