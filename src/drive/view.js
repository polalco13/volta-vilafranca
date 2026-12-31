import * as THREE from 'three';
import { angleTo, clamp, damp, lerp } from '../data.js';
import { H } from '../land.js';
import { LOOK } from '../light/finish.js';
import { Spring } from './spring.js';
import { Room } from './room.js';
import { Tunnels } from '../tunnel/index.js';
import { Jolts } from './jolts.js';

/** The views in the order in which V goes through them. */
export const VIEWS = ['behind', 'seat', 'bonnet', 'wheel'];
/** at: where the eye is in the car, metres to the right, up and back; tip: how far it looks down; lens at rest and at full speed, degrees; into: how much it looks into a corner; steady: how much of the car's rocking the neck takes out; felt: how much of a jolt arrives, as a place and as a nod. */
const ABOARD = {
  bonnet: { at: [0, 1.14, -1.08], tip: .085, lens: [56, 72], into: .5, steady: .25, felt: [.5, .7] },
  seat: { at: [-.332, 1.147, .235], tip: .075, lens: [64, 75], into: 1, steady: .5, felt: [.55, .8] },
  wheel: { at: [-1.56, .6, .62], tip: .02, lens: [50, 60], into: .12, turn: .17, steady: .1, felt: [.8, .5] },
};
const BEHIND = { far: [7.25, 6.65], high: [3.55, 3.8], lens: [55, 69], tip: .2, aside: .42, felt: [1, 1] }, CLOSE = { ...BEHIND, far: [4.5, 4.7], high: [2.15, 2.25], lens: [56, 72], tip: .17, aside: .3, felt: [.5, .6] } /* behind a motorbike */, FAST = [4, 44], LAUNCH = 1.3, SLIDES = .62, NARROW = 1.15, NECK = .24, RAISED = .35;
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, tall = (lens, aspect) => aspect >= NARROW ? lens : Math.min(92, Math.atan(Math.tan(lens * Math.PI / 360) * NARROW / aspect) * 360 / Math.PI);

/** The eye of whoever drives: from behind on springs, over the bonnet, from the seat with a head that has weight, and beside the front wheel. */
export class CarView {
  /** feel: of the bike; it knows the ground, the streets and the traffic. */
  constructor(feel, settings = {}) {
    this.feel = feel; this.settings = settings; this.kind = 'behind'; this.raised = false; this.raise = 0; this.jolts = new Jolts(); this.fov = BEHIND.lens[0];
    for (const k of ['way', 'bend', 'far', 'side', 'lift', 'step', 'high', 'lean', 'push', 'headX', 'headZ']) this[k] = new Spring(); this.reset(0);
  }
  get still() { return calm.matches || this.settings.calm || this.settings.blur === 0; }
  get inside() { return this.kind === 'seat'; }
  get room() { return this.den?.room ?? (this.space ??= new Room(this.feel.B.s, this.feel.B.traffic)); }
  /** kind: one of VIEWS; anything else is the one from behind. */
  choose(kind) { this.kind = VIEWS.includes(kind) ? kind : 'behind'; this.changed = true; return this.kind; }
  next(list = VIEWS) { return this.choose(list[(list.indexOf(this.kind) + 1) % list.length]); }
  reset(yaw) { for (const k of ['bend', 'side', 'lift', 'step', 'high', 'lean', 'push', 'headX', 'headZ']) this[k].set(0); this.way.set(yaw); this.far.set(BEHIND.far[0]); this.free = Infinity; this.look = this.tip = this.sway = this.off = 0; this.jolts.reset(); this.fresh = this.cut = true; }
  /** A blow of so many metres a second. */
  shake(blow) { this.jolts.knock(blow); }
  /** From behind, the eye sits higher, so that the car does not hide the road before it. */
  overlook(on) { this.raised = on; }
  /** The light is green: for a moment the camera is down behind the back wheels. */
  launch() { this.off = this.still ? 0 : 1; }

  /** drag: { look, tip, held } from the mouse; behind: looking back. */
  put(cam, dt, car, root, drag, behind) {
    if (this.changed) { this.reset(car.yaw); this.changed = false; }
    dt = clamp(dt, 0, .1); const r = cam.userData.rider ??= {}, still = this.still, v = car.speed, back = car.v < -.4 ? -1 : 1; r.x = car.x; r.z = car.z; r.h = H(car.x, car.z);
    const kind = ABOARD[this.kind] || (car.light ? CLOSE : BEHIND), shook = this.jolts.step(dt, car, this.feel.ground(car.x, car.z) === 'setts'), fast = still ? 0 : ease(FAST[0], FAST[1], v);
    const turning = clamp(car.v * Math.tan(car.steer) / car.length, -1.1, 1.1), bend = Math.tanh((car.spin * back * .65 + turning * .35) * 1.05) * ease(1.5, 9, v); this.bend.to(back > 0 ? bend : bend * .3, 3.4, dt);
    this.lean.to(clamp(car.side2, -12, 12), 7, dt, .75); this.push.to(clamp(car.push2, -12, 9), 5.5, dt, .7); if (dt > 0) this.off = Math.max(0, this.off - dt / LAUNCH);
    LOOK.shutter = still ? -1 : lerp(8, 13, fast); if (this.cut || this.behind !== behind) { cam.userData.cut = true; this.cut = false; this.behind = behind; }
    if (this.kind === 'behind') this.chase(cam, dt, car, root, drag, behind, fast, back); else this.aboard(cam, dt, car, root, drag, behind, fast, kind);
    if (!still) { const [place, nod] = kind.felt; cam.position.add(P.set(shook.x * place, shook.y * place, shook.z * place).applyQuaternion(cam.quaternion)); cam.quaternion.multiply(Q.setFromEuler(E.set(shook.nod * nod, 0, shook.tilt * nod))); cam.rotation.setFromQuaternion(cam.quaternion, 'YXZ'); }
    this.fresh = false; cam.updateProjectionMatrix();
  }
  /** The eye is drawn back and opens while the boost burns, and trembles with it. */
  rush(cam, { on, kick }) { if (this.still) return; this.wide = damp(this.wide || 0, on ? 1 : 0, 5, 1 / 60); cam.fov = Math.min(100, cam.fov + 11 * this.wide + 5 * kick); if (this.wide > .05) { const k = .0022 * this.wide; cam.rotation.x += (Math.random() - .5) * k; cam.rotation.z += (Math.random() - .5) * k; } cam.updateProjectionMatrix(); }
  lens(cam, to, dt) { const want = tall(to, cam.aspect); cam.fov = this.fov = this.fresh || this.still || !(dt > 0) ? want : damp(this.fov, want, 5, dt); }

  chase(cam, dt, car, root, drag, behind, fast, back) {
    const v = car.speed, still = this.still, G = car.light ? CLOSE : BEHIND, b = this.bend.at, push = this.push.at, start = still ? 0 : ease(0, .8, this.off) * ease(1, .8, this.off), M = this.den?.inside ?? this.feel.B.s;
    const slides = back > 0 && v > 1.5 ? clamp(angleTo(car.yaw, Math.atan2(car.vx, -car.vz)), -.85, .85) * SLIDES * ease(2, 8, v) : 0;
    this.way.to(this.way.at + angleTo(this.way.at, car.yaw + slides), back > 0 ? lerp(4.6, 6.6, ease(3, 25, v)) : 3.2, dt, 1, back > 0 ? lerp(1.2, 1.9, ease(4, 11, v)) : 1.2);
    const lift = car.light ? 0 : (root.userData.eye?.[1] ?? 1.147) - 1.147;
    const goal = Math.max(0, car.hl - 2.36) + lerp(G.far[0], G.far[1], fast) - 1.35 * start + clamp(push, -10, 9) * (still ? .02 : .085); this.far.to(goal, 6, dt, .85);
    this.raise = damp(this.raise, this.raised ? RAISED : 0, 2.5, dt); const high = lift + lerp(G.high[0], G.high[1], fast) + this.raise - .72 * start + Math.min(0, push) * .009, climb = root.userData.climb * Math.cos(angleTo(car.yaw, this.way.at + drag.look));
    const about = this.way.at + drag.look + (behind ? Math.PI : 0), far = this.far.at, mine = { mine: car }, open = a => this.room.open(car.x, car.z, -Math.sin(a), Math.cos(a), far, mine); let to = 0, best = open(about + this.sway);
    if (best < far - .25 || Math.abs(this.sway) > .02) { let most = Math.min(best, far) - Math.abs(this.sway) * .5; for (const q of [0, .3, -.3, .6, -.6]) { const f = open(about + q) - Math.abs(q) * 1.5 - Math.abs(q - this.sway) * .5; if (f > most + .2) { most = f; to = q; } } if (!to && open(about) < far - .25) to = this.sway; }
    const rate = lerp(.34, .68, ease(4, 12, car.v)); this.sway += clamp(damp(this.sway, to, 3, dt) - this.sway, -rate * dt, rate * dt); const a = about + this.sway, fx = Math.sin(a), fz = -Math.cos(a), free = this.room.open(car.x, car.z, -fx, -fz, far, mine);
    const blocked = 1 - clamp(free / far, 0, 1);
    this.near = this.fresh ? blocked : Math.max(blocked, damp(this.near, blocked, 1.8, dt));
    const near = this.near, d = far * (1 - near), short = this.room.before(car.x, car.z, -fx, -fz, d);
    this.side.to(-b * G.aside * (1 - near), 2.6, dt); this.step.to(this.room.aside(car.x - fx * d, car.z - fz * d, fx, fz), 11, dt, 1, 1.6 + v * .4); const s = this.side.at + this.step.at, w = { x: car.x - fx * (d - short) - fz * s, z: car.z - fz * (d - short) + fx * s }; M.bumpPosts(w, .28); M.resolve(w, .3);
    if (Math.abs(s) > .05) {
      const x = w.x - car.x, z = w.z - car.z, l = Math.hypot(x, z) || 1, reach = this.room.open(car.x, car.z, x / l, z / l, l, mine);
      if (reach < l) { w.x = car.x + x * reach / l; w.z = car.z + z * reach / l; }
    }
    if (this.fresh) this.high.set(root.position.y); this.high.to(root.position.y, 9, dt); const top = this.high.at + high + near * .75 - climb * d * .85 - drag.tip * 2, soon = { x: w.x + car.vx * .3, z: w.z + car.vz * .3 };
    const floor = this.room.over(w.x, w.z, car), rise = this.high.at + Math.max(floor, this.room.over(soon.x, soon.z, car)) - top;
    this.lift.to(Math.max(0, rise), 8, dt); cam.position.set(w.x, Math.max(top + this.lift.at, root.position.y + Math.max(.45, floor)), w.z);
    if (this.den) cam.position.y = Math.min(cam.position.y, Tunnels.under(this.den, w.x, w.z, H(car.x, car.z)));
    this.lens(cam, lerp(G.lens[0], G.lens[1], fast) + (still ? 0 : 5 * start + clamp(push, 0, 8) * .3), dt); const half = Math.tan(cam.fov * Math.PI / 360), ax = car.x + fx * 1.6 - w.x, az = car.z + fz * 1.6 - w.z;
    const dip = Math.atan2(cam.position.y - root.position.y - .7, Math.hypot(w.x - car.x, w.z - car.z)) - Math.atan(.16 * half);
    cam.rotation.order = 'YXZ'; cam.rotation.set(lerp(Math.atan(climb) * .85 - G.tip - (this.lift.at + this.raise) * .09 + Math.min(0, push) * (still ? 0 : .0016) + drag.tip * .5, -dip, ease(0, .32, near)), -Math.atan2(ax, -az) - Math.atan(b * .2 * half * Math.min(cam.aspect, 1.8)) * (behind ? -1 : 1), still ? 0 : -this.lean.at * .0011);
  }

  aboard(cam, dt, car, root, drag, behind, fast, G) {
    const seat = this.kind === 'seat', still = this.still, m = still ? 0 : 1; this.look = damp(this.look, (behind ? 2.7 : this.bend.at * .24 * G.into) + drag.look, behind ? 12 : 6, dt); this.tip = damp(this.tip, drag.tip, 9, dt);
    if (seat) { this.headX.to(-.034 * Math.tanh(car.side2 / 10) * m, 10, dt, .55); this.headZ.to(.045 * Math.tanh(car.push2 / 11) * m, 9, dt, .5); }
    const hx = this.headX.at, hz = this.headZ.at;
    if (this.kind === 'wheel') {
      const [x, , z] = G.at, f = this.room.open(car.x - car.fx * z, car.z - car.fz * z, car.fz, -car.fx, -x + .25, { r: .2, low: true, mine: car });
      this.free = this.fresh ? f : Math.min(f, damp(this.free, f, 2.5, dt));
      const tight = this.free < car.hw + (this.tight ? .44 : .15);
      if (tight !== this.tight) { this.tight = tight; cam.userData.cut = true; }
      if (tight) G = ABOARD.bonnet;
    }
    const eye = root.userData.eye, wheel = G === ABOARD.wheel;
    const [x, y, z] = seat && eye ? eye : G.at, out = wheel ? Math.max(-this.free, x - Math.max(0, car.hw - .925)) : x;
    const lift = eye && G === ABOARD.bonnet ? eye[1] - 1.147 : 0;
    const pitch = clamp(car.pitch, -.09, .09), roll = clamp(-car.lean, -.1, .1);
    P.set(out + (seat ? hx : 0), y + lift + clamp(car.heave, -.11, .11) - (seat ? (hx * hx + hz * hz) / 2 / NECK : 0), z + (seat ? hz : 0)); if (!wheel) P.applyQuaternion(R.setFromEuler(E.set(pitch, 0, roll))); cam.position.copy(P.applyQuaternion(root.quaternion).add(root.position));
    const tip = seat ? root.userData.seatTip ?? G.tip : G.tip;
    const k = wheel || still ? 0 : 1 - G.steady; R.setFromEuler(E.set(pitch * k, 0, roll * k)); cam.quaternion.copy(root.quaternion).multiply(R).multiply(Q.setFromEuler(E.set(-tip + this.tip + (seat ? hz * .06 / NECK : 0), -this.look - (G.turn || 0) * (behind ? 0 : 1), 0)));
    cam.rotation.setFromQuaternion(cam.quaternion, 'YXZ'); cam.rotation.z = cam.rotation.z * .6 - (seat && !still ? this.bend.at * .012 - hx * .1 / NECK : 0); this.lens(cam, lerp(G.lens[0], G.lens[1], fast), dt);
  }
}
