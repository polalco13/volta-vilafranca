import * as THREE from 'three';
import { angleTo, clamp } from '../data.js';
import { Roof } from '../jump/roof.js';
import { H } from '../land.js';
import { Ladders, topRung } from './ladders.js';
import { Look, Top, warm } from './look.js';
import { LADDER, Ride, climbAt, ease, ladderGrab, ladderLocal, ladderPoint, letGo, planClimb } from './rules.js';
import { mix, over, rungs, up } from './poses.js';

const NEAR = 3, EVERY = .4, MS = .8, LOW = 2.5, SIDE = 1.35;

export class Climber {
  constructor(below) {
    const G = below.G; Object.assign(this, { below, G, foot: G.foot, solid: G.pigeon.solid, state: '', t: 0, tick: 0, p: { x: 0, y: 0, z: 0 } });
    const turned = (dx, dz) => { const a = this.foot.carYaw(this.foot.car), c = Math.cos(a), s = Math.sin(a); return [dx * c - dz * s, dz * c + dx * s]; }, floor = room => ({ height: () => 0, piece: () => ({ top: 60 }), resolve() {}, room, sound: () => 'stone', at: 0 });
    this.air = floor((x, y, z, dx, dz) => G.bike.feel.room(this.foot.pos.x, y + this.car.matrix.elements[13], this.foot.pos.z, ...turned(dx, dz), 3));
    this.shaft = floor((x, y, z, dx, dz) => { const p = this.foot.pos, [X, Z] = turned(dx, dz), h = this.solid.ray({ x: p.x, y: y + this.high.matrix.elements[13] - H(p.x, p.z), z: p.z }, { x: X, y: 0, z: Z }, 3.2, false); return h ? Math.max(.3, h.t - .25) : 3; });
    const carrier = (flat, floor) => ({ matrix: new THREE.Matrix4(), flat, floor, outside: true, seen: true, doors: [], recover: () => this.street() });
    this.car = carrier(true, this.air); this.high = Object.assign(carrier(false, this.shaft), { leave: ['Not from up here', 'Climb down first, or press R.'] }); this.ladders = new Ladders(G, below.street);
    const go = G.walk.go.bind(G.walk); G.walk.go = way => { if (this.state === 'wall') return; if (this.state === 'top') this.street(); return go(way); };
    const key = this.foot.key.bind(this.foot); this.foot.key = k => this.state === 'ladder' && k === 'hop' ? (this.off(), true) : key(k);
  }
  key(k) { return k === 'hop' && (this.hang(true) || this.climb()); }
  hint() {
    const l = this.ladders.here, F = this.foot; if (!l?.ok || l.ok.none || F.busy) return ''; if (this.state === 'roof') return this.byRim(l) ? 'Walk to the ladder to climb down' : '<kbd class="tap">R</kbd> Down to the street';
    if (F.away) return ''; const q = ladderLocal(l, F.pos.x, F.pos.z); return q.out > 0 && q.out < 2.2 && Math.abs(q.side) < 1.1 ? this.cap('go') + ' Climb the ladder' : '';
  }
  cap(k) { return this.G.play.keys.cap(k); }
  byRim(l) { const q = ladderLocal(l, this.foot.pos.x, this.foot.pos.z); return q.out > -4 && Math.abs(q.side) < 3; }

  /** Up or over whatever is before her; false if there is nothing to climb. */
  climb() {
    const F = this.foot; if (this.state && this.state !== 'top' || F.away && !this.state || !F.on || F.air || F.dip || F.sat || F.shot) return false;
    const { x, z } = F.pos, dx = Math.sin(F.yaw), dz = -Math.cos(F.yaw), c = planClimb(new Look(this.G, x + dx * .8, z + dz * .8), { x, y: F.y, z }, dx, dz, F.v); if (!c) return false;
    this.plan = c; this.state = 'wall'; this.t = 0; this.v = F.v; this.yaw0 = F.yaw; this.yaw = Math.atan2(c.dx, -c.dz); this.car.floor = this.air; this.place(c.from, F.yaw); if (F.car !== this.car) F.board(this.car); this.place(c.from, F.yaw);
    F.start('climb', Infinity, { pose: () => this.pose() }); this.G.sound.one('step1', .16); return true;
  }
  /** The carrier goes where she is, and she stands at its origin. */
  place(p, yaw) { this.car.matrix.makeRotationY(-yaw).setPosition(p.x, p.y, p.z); if (this.foot.car === this.car) Object.assign(this.foot.at, { x: 0, y: 0, z: 0, yaw: 0 }); }
  pose() {
    if (this.state === 'ladder') return this.onRungs(); const F = this.foot, c = this.plan, k = Math.min(1, this.t / c.time), p = F.pos, o = { k, top: c.from.y + c.height - F.y, wall: (c.lip.x - p.x) * c.dx + (c.lip.z - p.z) * c.dz, cut: F.cut }; return c.kind === 'up' ? up(F.t, o) : over(F.t, { ...o, v: Math.max(3, this.v), cycle: F.far });
  }

  update(dt) {
    const F = this.foot; if (this.state && F.car !== (this.state === 'ladder' || this.state === 'roof' ? this.high : this.car)) { this.state = ''; if (F.act?.name === 'climb') F.act = null; if (this.eyes) F.view = 0; this.eyes = false; }
    this.ready(dt); if (this.held && !F.I.go && !F.I.brake) this.held = 0;
    if (this.state === 'wall') this.move(dt); else if (this.state === 'top') this.stand(dt); else if (this.state === 'ladder') this.rungsUp(dt); else this.grab();
  }
  /** The shapes near her are made before she asks for them, a little in each picture. */
  ready(dt) {
    const F = this.foot, W = this.solid; if (!F.on || F.away && !this.state || this.G.pigeon.on) return; if ((this.tick -= dt) < 0) { this.tick = EVERY; warm(W, F.pos.x, F.pos.z, NEAR); this.ladders.look(F.pos.x, F.pos.z); }
    const Q = W.queue; if (!Q.length) return; const end = performance.now() + MS; while (Q.length && performance.now() < end) if (Q[0].next().done) Q.shift();
  }
  move(dt) {
    const F = this.foot, c = this.plan; this.t += dt; climbAt(c, this.t, this.p); this.place(this.p, this.yaw0 + angleTo(this.yaw0, this.yaw) * ease(this.t / c.time, 0, .3)); if (this.t < c.time) return;
    F.carry(); F.act = null;
    if (c.kind === 'over') { F.alight(null); this.state = ''; F.v = c.speed; F.vy = -letGo(c); F.air = .01; F.leaps = false; F.fell = true; F.dip = 0; return; }
    this.state = 'top'; this.top(this.p); F.landed = .1; F.hit = 1;
  }
  /** On her feet on top of something. */
  top(p) { const F = this.foot, yaw = F.yaw, o = { ...p }; this.car.floor = new Top(this.G, o, this.air.room); this.car.matrix.makeTranslation(o.x, o.y, o.z); Object.assign(F.at, { x: 0, y: 0, z: 0, yaw }); }
  stand(dt) {
    const F = this.foot, p = F.pos, S = this.G.streets, L = this.car.floor.see(p.x, p.z, dt); if (F.air || F.y > S.height(p.x, p.z) + .06 || L.shut(p, .2)) return;
    F.alight(null); this.state = '';
  }

  grab() {
    const F = this.foot; if (this.state === 'roof') { this.solid.update({ x: F.pos.x, y: F.y - F.lift, z: F.pos.z }, { x: 0, y: 0, z: 0 }); this.roof.stand(F.at.x, F.at.z, F.at.y); }
    if (Math.abs(F.v) > .2 && (this.state || !this.held && F.v > 0)) this.hang(false);
  }
  /** pressed: with Space, from a little further away and standing as well. True if she has it. */
  hang(pressed) {
    const F = this.foot, l = this.ladders.here, up = this.state === 'roof'; if (this.state && !up || !l?.ok || l.ok.none || F.act || F.air || F.dip || F.sat || F.shot || !up && F.away) return false;
    const p = { x: F.pos.x, y: F.y - F.lift + H(F.pos.x, F.pos.z), z: F.pos.z }, w = Math.sign(F.v) || 1, how = ladderGrab(l, p, Math.sin(F.yaw) * w, -Math.cos(F.yaw) * w, pressed); if (how !== (up ? 'high' : 'low')) return false;
    this.eyes = !F.view; F.view = 1; this.l = l; this.ride = new Ride(l, p, l.ok, up); this.state = 'ladder'; this.held = up && F.v ? -1 : 0; this.yaw0 = F.yaw; this.yaw = l.yaw; this.t = 0; this.half = 0; this.high.floor = this.shaft; F.glide(); this.placeHigh(p, F.yaw); if (F.car !== this.high) F.board(this.high); this.placeHigh(p, F.yaw);
    F.start('climb', Infinity, { pose: () => this.pose() }); this.say(); return true;
  }
  say() { const F = this.foot; F.h = ''; this.G.ui.hint(`${this.cap('go')} Up ${this.cap('brake')} Down`); }
  placeHigh(p, yaw) { this.high.matrix.makeRotationY(-yaw).setPosition(p.x, p.y, p.z); if (this.foot.car === this.high) Object.assign(this.foot.at, { x: 0, y: 0, z: 0, yaw: 0 }); }
  rungsUp(dt) {
    const F = this.foot, I = F.I, R = this.ride, B = this.G.bike, want = this.held && (I.go || I.brake) ? this.held : (I.go ? 1 : 0) - (I.brake ? 1 : 0);
    this.t += dt; const how = R.step(dt, want), half = Math.floor(R.height / LADDER.rung), W = this.G.walk; if (half !== this.half && R.state === 'on') { this.half = half; this.G.sound.m?.shot('step' + Math.abs(half % 3), { gain: .07, bus: this.G.sound.m.bike, send: .15, rate: 1.4 }); }
    this.placeHigh(R.pos, this.yaw0 + angleTo(this.yaw0, this.yaw) * ease(this.t, 0, R.high ? .45 : LADDER.mount)); if (W.locked) W.head = this.yaw + clamp(angleTo(this.yaw, W.head), -SIDE, SIDE); else B.look = clamp(B.look, -SIDE, SIDE);
    if (how === 'ground') { F.carry(); this.hold(); this.land(R.pos); } else if (how === 'top') { F.carry(); F.act = null; this.state = 'roof'; this.hold(); this.onRoof(R.pos); }
  }
  hold() { this.held = 1; if (this.eyes) this.foot.view = 0; this.eyes = false; this.G.ui.hint(this.foot.h = ''); }
  onRungs() {
    const F = this.foot, R = this.ride, l = this.l, on = rungs(F.t, { height: R.height, last: topRung(l.high - l.ground) * LADDER.rung, wall: LADDER.gap, cut: F.cut }); if (!R.k) return R.state === 'grab' ? mix(up(F.t, { k: 0, top: 2, wall: LADDER.gap, cut: F.cut }), on, ease(this.t, 0, LADDER.mount)) : on;
    const q = ladderLocal(l, R.pos.x, R.pos.z), k = R.k; return mix(on, up(F.t, { k: .3 + .7 * k, top: l.ok.lip - R.pos.y, wall: q.out, cut: F.cut }), ease(k, 0, .22));
  }
  onRoof(p) { const F = this.foot, yaw = F.yaw, o = { x: p.x, y: p.y, z: p.z }; this.roof = this.high.floor = new Roof(this.solid, o); this.high.matrix.makeTranslation(o.x, o.y, o.z); Object.assign(F.at, { x: 0, y: 0, z: 0, yaw }); this.roof.stand(0, 0, 0); if (!this.told) { this.told = true; this.G.ui.toast('On the roof', 'The ladder leads down again.', 'R puts you back in the street', 3600); } }
  /** Off the rungs, on the pavement. */
  land(p) { const F = this.foot; F.act = null; this.state = ''; F.land(null, p.x, p.z, undefined, F.yaw); }
  /** Space: low down she jumps off backwards; higher up she holds on. */
  off() {
    const F = this.foot, R = this.ride; if (R.state !== 'on' || R.height > LOW) return; F.carry(); F.act = null; this.state = ''; this.hold(); F.alight(null); F.v = -1.6; F.vy = .8; F.air = .01; F.leaps = false; F.fell = true;
  }
  /** Down in the street at once, beside whatever she stands on, or at the foot of her ladder. */
  street() {
    if (this.state === 'ladder' || this.state === 'roof') { const q = ladderPoint(this.l, 1.1); this.hold(); return this.land(q); }
    const F = this.foot, p = F.pos, L = new Look(this.G, p.x, p.z, 6), S = this.G.streets; let b = null; this.state = '';
    for (let r = .6; r < 4 && !b; r += .4) for (let i = 0; i < 12; i++) { const a = F.yaw + i * Math.PI / 6, q = { x: p.x + Math.sin(a) * r, z: p.z - Math.cos(a) * r }, y = S.height(q.x, q.z); if (S.surface(q.x, q.z) > 0 && L.fits(q.x, y + .03, q.z)) { b = q; break; } }
    b ||= S.nearest(p.x, p.z, 400, 7) || p; F.land(null, b.x, b.z, undefined, F.yaw);
  }
}
