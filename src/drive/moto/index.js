import { angleTo, clamp } from '../../data.js';
import { SIDE } from '../../city.js';
import { emit } from '../../play/bus.js';
import { strideOf } from '../../play/gait.js';
import { LooseBody } from '../body.js';
import { Damage } from '../damage.js';
import { MOTOS, MotoBody } from './body.js';

/** The three machines of a parked row (src/models/moto_parked.js): which kind, where it stands [right, back, turned], and its paint; the first wears that of the row. */
const ROW = [['scooter', [-.82, .04, .07]], ['maxi', [0, -.05, -.03], 0x46525c], ['naked', [.84, .02, .05], 0x9c1a1c]];
const REACH = 1.15, WARM = 16, AWAY = 150, IDLE = 90, ON = .95, OFF = .8, HARD = 9.5, HL = .95, HW = .34;
/** Where she stands beside it: metres to its left, and behind its middle. */
const LEFT = .62, BACK = .12;
const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

/** Motorbikes and scooters one can ride: the parked rows, those that stand in the traffic, and those one has left somewhere. Theft (src/drive/steal.js) asks here; shapes and poses load when she comes near one on foot. */
export class Motos {
  constructor(theft) { this.theft = theft; this.D = theft.drive; /** Vehicles that are drawn here. */ this.list = []; /** Rows from which one was taken. */ this.rows = []; this.idle = 0; }
  /** What Theft.kind() is for a vehicle on two wheels. */
  kind(v) { return MOTOS[v.moto || 'scooter']; }
  is(v) { return !!v.moto || this.D.traffic.types[v.t].id === 'moto_scooter'; }
  body(v) { return new MotoBody(v.moto || 'scooter'); }
  load() { this.idle = 0; return this.parts ??= Promise.all([import('./machines.js'), import('./look.js'), import('./pose.js')]).then(([m, l, p]) => ({ ...m, ...l, ...p })).catch(e => { this.parts = null; throw e; }); }

  /** The nearest parked one within an arm's length: { row, i, d, ... } or null. far(o): how far she stands from an outline. */
  near(p, far) {
    const S = this.D.streets, fleet = this.fleet ??= S.parking?.fleets?.find(f => f?.id === 'moto_parked'); let best = null, bd = 9; if (!fleet?.grid) return null; const seen = fleet.grid.near(p.x, p.z, WARM); if (seen.some(q => Math.hypot(q.x - p.x, q.z - p.z) < WARM)) { this.idle = 0; if (!this.parts) this.load().catch(() => {}); }
    for (const { item } of this.rows) if (!seen.includes(item)) seen.push(item);
    for (const item of seen) { if (Math.hypot(item.x - p.x, item.z - p.z) > 4) continue; const row = this.rows.find(r => r.item === item); if (item.gone && !row) continue; ROW.forEach((_, i) => { if (row?.taken.includes(i)) return; const m = this.stands(item, i), away = far(m), yaw = this.D.foot.yaw, dx = m.x - p.x, dz = m.z - p.z, d = away + .35 * (1 - (dx * Math.sin(yaw) - dz * Math.cos(yaw)) / (Math.hypot(dx, dz) || 1)); /* the one she looks at */ if (away < REACH && d < bd) { bd = d; best = { item, row, i, kind: ROW[i][0], d: away, ...m }; } }); }
    return best;
  }
  stands(item, i) { const [, [x, z, a]] = ROW[i], c = Math.cos(item.yaw), s = Math.sin(item.yaw), yaw = item.yaw - a; return { x: item.x + c * x - s * z, z: item.z + s * x + c * z, yaw, fx: Math.sin(yaw), fz: -Math.cos(yaw), hl: HL, hw: HW }; }

  /** Takes machine i out of its row; the others stay, with posts of their own. */
  async take(q, P) {
    const { D } = this, S = D.streets, T = D.traffic, ti = T.types.findIndex(t => t.id === 'moto_scooter'), hex = ROW[q.i][2] ?? q.item.color, v = { ...T.fresh(ti, 0, 0, 1, { x: q.x, z: q.z, dx: 0, dz: -1 }), yaw: q.yaw, color: hex, v: 0, parked: true, moto: q.kind, real: true, keep: 1, rest: 0 }; v.state.empty = 1; v.look = await this.draw(P, v); T.types[ti].n++;
    let row = q.row; const taken = [...(row?.taken || []), q.i], left = taken.length < 3 ? await P.rest(taken, q.item.color, D.prepare) : null;
    if (!row) { this.rows.push(row = { item: q.item, taken: [] }); const post = S.posts.near(q.item.x, q.item.z, 1.2).find(o => o[3] === undefined && o.prop?.item === q.item); row.prop = post?.prop; if (row.prop) S.smash(row.prop); else q.item.gone = true; }
    row.taken = taken; this.fill(row, left); const b = v.loose = new LooseBody(MOTOS[v.moto].mass - 66, HL, HW); b.place(q.x, q.z, q.yaw); b.damage = new Damage(); b.vehicle = v; b.light = true; T.loose.push(v); this.list.push(v); v.look.rest(v, 1); return v;
  }
  /** The machines that are left in a row, and their posts. */
  fill(row, group) {
    const S = this.D.streets; if (row.group) row.group.dispose(); for (const q of row.own?.posts || []) S.removePost(q); row.own = null; row.group = group; if (!group) return; const { item } = row; group.position.set(item.x, 0, item.z); group.rotation.y = -item.yaw; row.root ??= this.root(); row.root.add(group);
    row.own = { item: {}, fleet: null, onBreak: () => { row.taken = [0, 1, 2]; this.fill(row, null); } }; for (let i = 0; i < 3; i++) if (!row.taken.includes(i)) { const m = this.stands(item, i); for (const a of [-.5, .5]) S.post(m.x + m.fx * a, m.z + m.fz * a, .4, row.own); }
  }
  root() { return this.D.scene; }
  /** Far from it the row is full again. */
  restore(row) { this.fill(row, null); row.item.gone = false; const { prop } = row, S = this.D.streets; if (prop) { for (const [x, z, r] of prop.posts.splice(0)) S.post(x, z, r, prop); if (prop.fleet) prop.fleet.dirty = true; } }
  async draw(P, v) { const m = await P.machine(v.moto, v.color, this.D.prepare); return new P.MotoLook(this.D.scene, this.D.streets, this.D.bike, v.moto, m); }

  // ---------- getting on
  /** q: what near() of steal.js found. */
  async run({ moto, v }) {
    const D = this.D, F = D.foot, T = this.theft, stay = () => D.mode() === 'ride' && F.active; if (!D.walk.free) D.walk.begin(true); if (!D.walk.free) return; const ready = Promise.all(D.extras.map(q => q.ready?.())), P = await this.load(); if (!stay()) return;
    if (moto) { const way = this.way(moto); if (!way) return D.ui.toast('It is boxed in', 'Something stands in the way.', '', 2200); v = await this.take(moto, P); if (!stay()) return; await this.pull(v, way, P); }
    else {
      const crewed = !v.state.empty; if (!v.loose) { v.moto = 'scooter'; v.v = 0; v.look = await this.draw(P, v); if (v.gone || !stay()) { v.look.dispose(); return; } const { x, z, yaw } = v; D.obstacles.loosen(v); const b = v.loose = new LooseBody(130, HL, HW); b.place(x, z, yaw); b.vehicle = v; b.light = true; v.real = true; this.list.push(v); }
      v.keep = 1; v.loose.vx = v.loose.vz = v.loose.spin = 0; v.rest = v.fallen = 0; if (crewed) this.asked(v); const at = this.beside(v.loose); await T.walk(v.loose, { ...at, side: -1, yaw: v.yaw }); if (!stay()) return; v.crewed = crewed;
    }
    if (!F.active || !stay()) return; const b = v.loose, S = v.look; b.vx = b.vz = b.spin = 0;
    await F.start('mount', ON, { pose: t => P.mount(F.t, t / ON, this.sat(P, v)) }); await ready; if (!stay()) return;
    const crewed = v.crewed; v.crewed = false; v.pushed = null; S.foot = 1; T.take(v, !crewed && !v.wired); this.wear(); if (crewed) emit('carjacked', { x: v.x, z: v.z, id: D.traffic.types[v.t].id, name: this.kind(v).name, color: v.color });
  }
  beside(b) { return { x: b.x + b.fz * LEFT - b.fx * BACK, z: b.z - b.fx * LEFT - b.fz * BACK }; }
  /** How she sits on v, seen from where she stands. */
  sat(P, v) { const F = this.D.foot, L = v.look, R = L.root; return P.seenFrom(P.astride(L.fit, { t: F.t, foot: 1, tip: L.tip, steer: L.steer }), { x: v.x, z: v.z, yaw: v.yaw, lean: L.tip }, { x: F.pos.x, z: F.pos.z, yaw: F.yaw }, R.position.y - F.y); }
  /** Out of the row towards the street, and round into the lane: { x, z, yaw, dir: 1 forwards }, or null where there is no room. */
  way(q) {
    const D = this.D, S = D.streets, g = S.nearest(q.x, q.z, 30, 7); if (!g) return null; const dir = (g.x - q.x) * q.fx + (g.z - q.z) * q.fz < 0 ? -1 : 1, right = (q.z - g.z) * g.dx - (q.x - g.x) * g.dz > 0, way = S.one[g.e] || right === SIDE > 0 ? 1 : -1, lane = Math.atan2(g.dx * way, -g.dz * way), turn = angleTo(q.yaw, lane), most = dir > 0 ? 1.45 : 1.75;
    for (const far of [2.5, 2.8, 2.2]) for (const k of [1, .5, 0]) { const a = q.yaw + clamp(turn, -most, most) * k, o = { x: q.x + q.fx * dir * far, z: q.z + q.fz * dir * far, yaw: a, fx: Math.sin(a), fz: -Math.cos(a), hl: HL, hw: HW }; if (D.obstacles.free(o)) return { ...o, dir, far }; } return null;
  }
  /** She goes to the end of it that looks at the street and wheels it out. */
  async pull(v, way, P) {
    const D = this.D, F = D.foot, b = v.loose, p = F.pos, x0 = b.x, z0 = b.z, y0 = b.yaw, turn = angleTo(y0, way.yaw), fx = b.fx * way.dir, fz = b.fz * way.dir, side = -way.dir; // its left, seen along the way out
    const to = [x0 + fx * (HL + .3), z0 + fz * (HL + .3)], len = Math.max(.25, Math.hypot(to[0] - p.x, to[1] - p.z) / 2.4), sx = p.x, sz = p.z, face = Math.atan2(-fx, fz); await F.start('reach', len, { move: (t, dt) => { const k = clamp(t / len, 0, 1); p.set(sx + (to[0] - sx) * k, 0, sz + (to[1] - sz) * k); F.yaw += angleTo(F.yaw, face) * (1 - Math.exp(-dt * 9)); F.far += 2.4 * dt / strideOf(2.4); }, pose: () => P.wheeling(F.t, F.far, 2.4, null, null, 0, 0, 0) }); if (!F.active) return;
    const T = 2.1, hold = v.look.fit.grip, from = { x: p.x, z: p.z, yaw: F.yaw }, h0 = p.clone(); v.pushed = { v: 0, steer: 0 }; D.sound.one('gear', .15, { rate: .7 });
    await F.start('pull', T, {
      move: (t, dt) => {
        const u = ease(t / T), was = [b.x, b.z], a = y0 + turn * ease((t / T - .3) / .7); b.place(x0 + fx * way.far * u, z0 + fz * way.far * u, a); v.x = b.x; v.z = b.z; v.yaw = a; v.pushed.v = way.dir * Math.hypot(b.x - was[0], b.z - was[1]) / Math.max(dt, .004); v.pushed.steer = clamp(turn * way.dir * .5, -.4, .4) * Math.sin(Math.PI * clamp(t / T, 0, 1));
        // she backs away before it until there is room at its side
        const s = this.beside(b), k = ease((t / T - .3) / .55), ahead = [b.x + fx * (HL + .3), b.z + fz * (HL + .3)]; h0.copy(p); p.set(ahead[0] + (s.x - ahead[0]) * k, 0, ahead[1] + (s.z - ahead[1]) * k); F.yaw = from.yaw + angleTo(from.yaw, a) * k; F.far += Math.hypot(p.x - h0.x, p.z - h0.z) * .9;
      },
      pose: t => { const at = (x, y, z) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), X = b.x + c * x - s * z - p.x, Z = b.z + s * x + c * z - p.z, C = Math.cos(F.yaw), N = Math.sin(F.yaw); return [X * C + Z * N, y, -X * N + Z * C]; }, [gx, gy, gz] = hold[1], y = gy + .02, k = clamp((t / T - .3) / .55, 0, 1), on = ease(t / .3), grip = (m, u = 0) => at(m * gx, y, gz + u);
        // while she goes round to its left one hand lets go and takes hold again
        const ahead = way.dir > 0, off = on * (1 - ease(k / .25)) || ease((k - .7) / .3), first = k < .4, c = ease((k - .6) / .4), a = ahead ? grip(-1) : at(.12, .84, .82), z = ahead ? grip(1) : at(0, .86, .4);
        return P.wheeling(F.t, F.far, .9, first ? ahead ? grip(1) : at(-.12, .84, .82) : grip(-1), a.map((q, i) => q + (z[i] - q) * c), .3, off, on);
      },
    }); v.pushed = { v: 0, steer: .1 };
  }
  /** The one who rode it steps off, unhurt and not amused. */
  asked(v) {
    const D = this.D, b = v.loose, P = D.traffic.people, x = b.x - b.fz * .95 - b.fx * .3, z = b.z + b.fx * .95 - b.fz * .3, p = P.make({ id: P.who(x, z), x, z, yaw: b.yaw - Math.PI / 2, mode: 'walk', sp: 1.4, lead: { gone: 1 } }); v.state.empty = 1; if (!p) return; p.has = []; p.L = p.R = p.s0.L = p.s0.R = null; const B = D.street.bodies; B.face(p, 5); B.gest(p, 'fist', 3.6); const V = D.street.voices; p.fits = l => !/phone|mòbil|cartera|bolso|\bbag\b|passport/i.test(l.text); V.say('robbed', [p]) || V.say('near', [p]);
  }
  /** Her helmet, for as long as she rides. */
  wear() { const H = this.D.bike.hero; if (H.look.helmet == null && H.won == null) H.hat.material.color.set(0xe9e7e0); H.helmet(true); }

  // ---------- getting off
  /** After Drive.leave(): she steps down, or something else follows at once (quick). */
  left(v, quick) { const { D } = this, F = D.foot, H = D.bike.hero; v.look.inside = false; H.eyes(false); H.dye(); if (quick) return; this.load().then(P => { if (F.active && !F.busy && Math.hypot(F.pos.x - v.x, F.pos.z - v.z) < 1.6) F.start('off', OFF, { pose: t => P.mount(F.t, 1 - t / OFF, this.sat(P, v)) }); }); }
  /** Too hard a blow to stay on. She rolls over the road and gets up again; nobody is hurt. */
  thrown(blow) {
    const D = this.D, v = D.car, b = D.body; if (blow < HARD || D.races.on || D.held || !v) return false; const { vx, vz } = b; b.vx *= .2; b.vz *= .2; const side = b.bank > 0 ? -1 : 1; D.leave(true); D.glide(.5); v.fallen = side; const F = D.foot; F.v = clamp(Math.hypot(vx, vz) * .5, 2, 6); D.sound.thud(.5); F.play('tackle'); D.ui.toast('That was close', 'Nobody is hurt. E beside it picks it up again.', '', 3200); return true;
  }

  /** Once a step of the world. */
  step(dt) {
    const D = this.D, p = D.bike.pos, T = D.traffic;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const v = this.list[i]; if (v === D.car) continue;
      if (!T.loose.includes(v)) { v.look.dispose(); this.list.splice(i, 1); continue; }
      v.look.root.visible = Math.hypot(v.x - p.x, v.z - p.z) <= AWAY;
      if (v.pushed || v.rest < 2) v.look.rest(v, dt);
    }
    for (let i = this.rows.length - 1; i >= 0; i--) { const r = this.rows[i]; if (Math.hypot(r.item.x - p.x, r.item.z - p.z) > AWAY) { this.restore(r); this.rows.splice(i, 1); } }
    if (this.parts && !this.list.length && !this.rows.length && (this.idle += dt) > IDLE) { this.idle = 0; this.parts.then(P => P.forget()); this.parts = null; }
  }
}
