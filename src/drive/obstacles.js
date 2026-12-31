import { apart } from '../tunnel/level.js';
import { LooseBody } from './body.js';
import { wallTouch, postTouch, carTouch } from './touch.js';
import { hurt } from './damage.js';

const AROUND = 2.7, SHOVED = 1.6, BUDGED = .9, MOST = 14, CORNER = .45, POLE = .55, SLIP = .13, ASIDE = 1.1, DEEP = .05, PATIENCE = 4;
const BREAK_LOSS = .04;
const massOf = T => T.L > 7 ? 1e7 : T.L > 5.2 ? 2600 : T.L > 4.6 ? 1650 : 1350;

/** The player's car can break street furniture. Hard hits can knock vehicles loose. Riders on two wheels move aside. */
export class Obstacles {
  constructor({ streets, traffic, dockBikes }) { this.streets = streets; this.traffic = traffic; this.dockBikes = dockBikes; this.fixed = new LooseBody(1e7, 1, 1); /** Outlines of what lies in the road for a while: barriers, rubble. */ this.heap = []; /** The player's own car while it stands somewhere. */ this.mine = null; }

  outline(v) { const T = this.traffic.types[v.t]; return { x: v.x, z: v.z, fx: Math.sin(v.yaw), fz: -Math.cos(v.yaw), hl: T.L / 2, hw: T.w }; }

  /** Yields contacts without moving or breaking anything. Walls come last so nothing ends up inside a house. */
  *still(o) {
    const S = this.streets, reach = Math.max(AROUND, o.hl + .3), M = o.bore?.inside;
    if (M) for (const i of M.near(o.x, o.z, reach)) { const t = wallTouch(o, ...M.side(i)); if (t) yield t; }
    if (o.below) return;
    for (const [bx, bz, dx, dz, hl, hw, , car] of S.parking?.boxes.near(o.x, o.z, reach) || []) { if (car) continue; const t = carTouch(o, { x: bx, z: bz, fx: dx, fz: dz, hl, hw }); if (t) yield t; }
    for (const q of S.parking?.stood?.near(o.x, o.z, reach) || []) { const t = carTouch(o, q); if (t) { t.parked = q; yield t; } }
    for (const q of this.heap) { const t = carTouch(o, q); if (t) yield t; }
    if (this.mine && this.mine !== o) { const t = carTouch(o, this.mine); if (t) yield t; }
    for (const q of S.posts.near(o.x, o.z, reach)) { const t = postTouch(o, ...q); if (t) { t.prop = q.prop; yield t; } }
    for (const i of S.solid.near(o.x, o.z, reach)) { if ((o.player || o.bore) && S.mouths?.has(i)) continue; const w = S.sw, k = i * 4, t = wallTouch(o, w[k], w[k + 1], w[k + 2], w[k + 3]); if (t) { t.prop = S.wallProps?.get(i); yield t; } }
  }

  /** Is there room for outline o, with nobody standing or driving there? */
  free(o) {
    if (!this.still(o).next().done) return false;
    for (const v of this.traffic.v) if (!v.gone && !apart(o, v) && carTouch(o, this.outline(v))) return false;
    return ![...this.traffic.loose, ...this.traffic.racers, ...this.traffic.police || []].some(v => !apart(o, v.loose) && carTouch(o, v.loose)) && !this.traffic.people.p.some(p => !p.gone && postTouch(o, p.x, p.z, .35));
  }

  /** Takes a vehicle out of the traffic; from now on it is a body with nobody at the wheel. */
  loosen(v) {
    const T = this.traffic.types[v.t], b = v.loose = new LooseBody(massOf(T), T.L / 2, T.w), i = this.traffic.v.indexOf(v);
    b.place(v.x, v.z, v.yaw); b.vx = b.fx * v.v; b.vz = b.fz * v.v; v.gone = 0; v.rest = 0; v.state.siren = 0;
    if (i >= 0) this.traffic.v.splice(i, 1);
    b.vehicle = v; b.bore = v.bore; b.below = v.below; this.traffic.loose.push(v); return b;
  }
  /** A parked car becomes a vehicle that stands in the road with nobody in it. q: a record of src/parking.js. */
  unpark(q) {
    const T = this.traffic, ti = T.types.findIndex(t => t.id === q.id); if (ti < 0) return null; this.streets.parking.take(q);
    const v = { ...T.fresh(ti, 0, 0, 1, { x: q.x, z: q.z, dx: 0, dz: -1 }), yaw: q.item.yaw, color: q.item.color, dirt: q.item.dirt, hue: 0, id: q.item.id, v: 0, parked: true }; v.state.empty = 1; T.types[ti].n++; this.loosen(v); return v;
  }
  /** A car with a driver becomes one without: it rolls on as it was going and keeps its damage. */
  asLoose(c, v) { const b = new LooseBody(c.mass, c.hl, c.hw); b.place(c.x, c.z, c.yaw); b.vx = c.vx; b.vz = c.vz; b.spin = c.spin; b.damage = c.damage; b.vehicle = v; b.police = c.police; return b; }
  asFixed(v) { const f = this.fixed, o = this.outline(v); f.place(o.x, o.z, v.yaw); f.vx = o.fx * v.v; f.vz = o.fz * v.v; f.hl = o.hl; f.hw = o.hw; return f; }
  /** How fast the two come together at touch t, metres a second. */
  approach(body, t, v) { const [ax, az] = body.at(t.x, t.z); return -((ax - Math.sin(v.yaw) * v.v) * t.nx + (az + Math.cos(v.yaw) * v.v) * t.nz); }

  /** Moves a scooter or a cargo bike d metres to its right without its rider falling. */
  shift(v, d) { const c = Math.cos(v.yaw) * d, s = Math.sin(v.yaw) * d; for (const k of ['x', 'fx', 'rx']) v[k] += c; for (const k of ['z', 'fz', 'rz']) v[k] += s; v.side += d; v.pull = v.side; }
  /** Riders on two wheels see the car coming and are out of its way in time; whoever is not is lifted clear. */
  dodge(car, dt) {
    const speed = car.speed; if (speed < 1) return;
    const dx = car.vx / speed, dz = car.vz / speed;
    for (const v of this.traffic.v) {
      const T = this.traffic.types[v.t]; if (!T.slow || v.gone || apart(car, v)) continue;
      const x = v.x - car.x, z = v.z - car.z, ahead = x * dx + z * dz - car.hl - T.L / 2, across = z * dx - x * dz, need = car.hw + T.L * .25 + .7 - Math.abs(across), eta = ahead / speed;
      if (ahead < -car.hl * 2 || eta > 1.3 || need <= 0) continue;
      const away = (across < 0 ? -1 : 1) * (Math.cos(v.yaw) * -dz + Math.sin(v.yaw) * dx < 0 ? -1 : 1);
      this.shift(v, away * Math.min(need, Math.max(3.2, need / Math.max(eta, .12)) * dt));
      v.v = Math.min(v.v, 4);
    }
  }

  /** A corner that catches by less than a forearm slips past and scrapes, instead of stopping the car dead: the touch turned sideways. A thin post has to be met with the middle of the bonnet to stop it. */
  glance(body, t) {
    const wide = Math.abs(t.side); if (!wide || wide > (t.thin ? POLE : CORNER) * (body.light ? .4 : 1) || Math.abs(t.nx * body.fx + t.nz * body.fz) < .75 || body.speed < .1) return t;
    const s = Math.sign(t.side), k = 1 - .25 * wide; body.vx *= k; body.vz *= k; return { ...t, nx: -body.fz * s, nz: body.fx * s, depth: t.radius ? wide : Math.min(wide, SLIP) };
  }

  /** Steers a car pushing against a narrow solid post towards the nearer side. */
  round(body, t) {
    if (!t.radius || t.radius > .5 || body.speed > 2.5 || !(body.gas > .1 || body.pedal > .1) || Math.abs(t.nx * body.fx + t.nz * body.fz) < .75) return;
    const s = Math.sign(t.side) || 1, d = s * ASIDE * body.lasted; body.x -= body.fz * d; body.z += body.fx * d; body.yaw += (t.nx * body.fx + t.nz * body.fz < 0 ? s : -s) * .35 * body.lasted; body.turn();
  }

  /** Yields hard contacts as [touch, vehicle or null]. Only the main collision pass collects breakables. */
  *touches(body, breakables) {
    const T = this.traffic;
    for (const v of T.v) {
      if (v.gone || apart(body, v) || v === T.aboard || T.types[v.t].slow || Math.abs(v.x - body.x) > 14 || Math.abs(v.z - body.z) > 14) continue;
      const t = carTouch(body, this.outline(v)); if (t) yield [t, v];
    }
    for (const L of [T.loose, T.racers, T.police || []]) for (const v of L) { if (v.loose === body || apart(body, v.loose)) continue; const t = carTouch(body, v.loose); if (t) yield [t, v]; }
    for (const t of this.still(body)) {
      if (body.player && t.prop && !body.light) breakables?.push(t);
      else yield [t, null];
    }
  }

  /** Resolves contacts. tell(speed, touch, what) gets the impact speed in m/s and 'wall' or a vehicle, or the approach speed and 'prop' for a break. */
  settle(body, tell) {
    const T = this.traffic, slid = [];
    for (const v of T.v) {
      if (v.gone || apart(body, v) || !T.types[v.t].slow || Math.abs(v.x - body.x) > 6 || Math.abs(v.z - body.z) > 6) continue;
      const t = carTouch(body, this.outline(v)); if (!t) continue;
      const right = t.nx * Math.cos(v.yaw) + t.nz * Math.sin(v.yaw); this.shift(v, -(Math.sign(right) || 1) * (t.depth + .25));
    }
    const breakables = body.player && body.speed > 0 ? [] : null, met = [...this.touches(body, breakables)];
    if (breakables && !body.below && this.dockBikes && !body.light) {
      for (const item of this.dockBikes.grid.near(body.x, body.z, body.hl + 1)) {
        if (item.gone) continue;
        const t = postTouch(body, item.x, item.z, .5);
        if (t) { t.prop = { item, fleet: this.dockBikes }; breakables.push(t); }
      }
    }
    if (breakables?.length) {
      const speed = body.speed;
      body.vx *= 1 - BREAK_LOSS; body.vz *= 1 - BREAK_LOSS;
      for (const t of breakables) if (this.streets.smash(t.prop)) tell(speed, t, 'prop');
    }
    if (!met.length) { this.stood(body); return; }
    for (const [t, v0] of met) {
      const g = this.glance(body, t); let v = v0; if (t.parked && !t.parked.gone && T.loose.length < MOST && this.approach(body, g, { yaw: 0, v: 0 }) > BUDGED) v = this.unpark(t.parked);
      const hard = v && !v.loose && this.approach(body, g, v) > SHOVED && T.types[v.t].L < 7 && T.loose.length < MOST;
      const other = v && (v.loose || (hard ? this.loosen(v) : this.asFixed(v))), blow = body.hit(g, other); hurt(body, blow, t.x, t.z, other); if (other) hurt(other, blow * body.mass / other.mass, t.x, t.z, body); tell(blow, t, v || 'wall'); if (g !== t) slid.push(g); else if (!v) this.round(body, t);
    }
    if (slid.length && [...this.touches(body)].some(([q]) => slid.some(g => q.nx * g.nx + q.nz * g.nz < -.4))) this.wedged(body);
    if ([...this.touches(body)].every(([t]) => Math.min(t.depth, Math.abs(t.side) || 9) < DEEP)) this.stood(body); else if (++body.stuckFor > PATIENCE && body.clear) this.restore(body);
  }
  /** Remembers the last place where body was in nothing. */
  stood(body) { const c = body.clear ??= [0, 0, 0]; c[0] = body.x; c[1] = body.z; c[2] = body.yaw; body.stuckFor = 0; }
  /** A gap narrower than the car, with no way out by itself: back to where there was room, and standing. */
  restore(body) { const [x, z, yaw] = body.clear; if (Math.hypot(x - body.x, z - body.z) > 4) return; body.x = x; body.z = z; body.yaw = yaw; body.vx = body.vz = body.spin = 0; body.turn(); body.stuckFor = 0; }
  /** Something stands where a corner would slip to: the body is stopped after all, and a vehicle that still overlaps gives way. */
  wedged(body) {
    for (let i = 0; i < 4; i++) for (const [t, v] of [...this.touches(body)]) body.hit(t, v && (v.loose || (i > 1 && t.depth > .08 && this.traffic.types[v.t].L < 7 && this.traffic.loose.length < MOST ? this.loosen(v) : this.asFixed(v))), 0);
  }

  /** One step for everything that was knocked loose. Whoever has come to rest is towed away as soon as nobody looks. */
  coast(dt, eye) {
    const T = this.traffic;
    for (let i = T.loose.length - 1; i >= 0; i--) {
      const v = T.loose[i], b = v.loose, moving = b.speed > .05 || Math.abs(b.spin) > .02;
      if (moving) { const n = Math.max(1, Math.ceil(b.speed * dt / .4)); for (let k = 0; k < n; k++) { b.coast(dt / n); this.settle(b, () => {}); } this.streets.tunnels?.follow(b); v.bore = b.bore; v.below = b.below; }
      v.rest = moving ? 0 : v.rest + dt; v.x = b.x; v.z = b.z; v.yaw = b.yaw; v.v = b.v; v.brake = v.state.empty ? 0 : 1; if (moving || v.rest < 1) this.ground(v, b, dt);
      const far = Math.hypot(v.x - eye.x, v.z - eye.z);
      if (far > 290 || !v.keep && v.rest > 4 && T.unseen(v, eye)) { T.types[v.t].n--; T.loose.splice(i, 1); v.loose = null; v.gone = 1; }
    }
  }
  /** Stands a vehicle on whatever is under its four wheels: half on the pavement, it leans. */
  ground(v, b, dt) {
    const S = this.streets, a = b.hl * .6, w = b.hw * .85, at = (x, z) => b.bore ? S.tunnels.depth(b.bore, x, z) : S.height(x, z), h = (i, j) => at(b.x + b.fx * a * i - b.fz * w * j, b.z + b.fz * a * i + b.fx * w * j), [p, q, r, s] = [h(1, -1), h(1, 1), h(-1, -1), h(-1, 1)], k = 1 - Math.exp(-dt * 14);
    v.y = (v.y || 0) + ((p + q + r + s) / 4 - (v.y || 0)) * k; v.pitch = (v.pitch || 0) + ((p + q - r - s) / 4 / a - (v.pitch || 0)) * k; v.roll = (v.roll || 0) + ((q + s - p - r) / 4 / w - (v.roll || 0)) * k;
  }
  clear() { for (const v of this.traffic.loose) this.traffic.types[v.t].n--; this.traffic.loose.length = 0; }
}
