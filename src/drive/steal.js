import { clamp } from '../data.js';
import { emit } from '../play/bus.js';
import { gait, strideOf } from '../play/gait.js';
import { handling, knock } from '../play/moves.js';
import { CarBody, OWN } from './body.js';
import { Damage } from './damage.js';
import { FLAKE, SPARK } from './bits.js';
import { MOTOS } from './moto/body.js';
import { Motos } from './moto/index.js';

const city = { cylinders: 4, idle: 810, red: 6350, torque: 165, peak: 3650, shiftTime: .25, final: 4.1, ratios: [3.7, 2.13, 1.41, 1.03, .81, .67] };
const van = { ...city, idle: 750, red: 4650, torque: 295, peak: 1800, turbo: true, lag: .33, shiftTime: .34, final: 3.65 };
const saloon = { ...city, cylinders: 6, red: 6700, torque: 305, peak: 3200, shiftTime: .18, final: 3.45 };
export const CARS = {
  taxi_bcn: { name: 'taxi', mass: 1500, push: 4.4, power: 68, top: 50, grip: 1.02, cd: .28, petrol: { ...city, torque: 195, red: 5700 } }, car_hatch: { name: 'hatchback', mass: 1250, push: 5, power: 92, top: 56, grip: 1.08, cd: .3, petrol: city },
  car_saloon: { name: 'saloon', mass: 1600, push: 6, power: 128, top: 65, grip: 1.12, cd: .27, petrol: saloon }, car_suv: { name: 'SUV', mass: 1780, push: 5.2, power: 104, top: 58, grip: 1.02, cd: .34, petrol: { ...city, turbo: true, lag: .24, torque: 285, peak: 2200 } },
  car_small: { name: 'city car', mass: 1020, push: 4.4, power: 70, top: 49, grip: 1.04, cd: .32, petrol: { ...city, cylinders: 3, torque: 110 } }, car_electric: { name: 'electric car', mass: 1800, push: 6.6, power: 126, top: 51, grip: 1.1, cd: .24 },
  white_van: { name: 'van', mass: 2150, push: 3.6, power: 56, top: 45, grip: .94, cd: .38, petrol: van }, van_white_bcn: { name: 'van', mass: 1520, push: 4, power: 60, top: 46, grip: .97, cd: .36, petrol: { ...van, torque: 242 } },
  guardia_urbana: { name: 'police car', mass: 1820, push: 6.4, power: 132, top: 63, grip: 1.14, cd: .32, petrol: { ...saloon, torque: 345, turbo: true, lag: .18 } },
};
/** What a pickpocket takes. Whoever has lost a car does not shout about it. */
const POCKETS = /phone|mòbil|cartera|bolso|\bbag\b|passport/i;
const REACH = 1.35, SLOW = 3.4, RUN = 4.6, OUTSIDE = .42, SEAT = .12, ALARM = 11, WIRES = 2.8;
const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

/** Other people's cars. A driver who stands still or creeps is pulled out of the seat and calls the police. A parked car has nobody in it: the window goes in, two wires are joined, and only its alarm says anything. */
export class Theft {
  constructor(drive) { this.drive = drive; this.busy = false; this.alarms = []; this.left = 0; this.found = null; this.asked = 0; /** What has two wheels. */ this.motos = new Motos(this); }
  kind(v) { return this.motos.is(v) ? this.motos.kind(v) : CARS[this.drive.traffic.types[v.t].id]; }
  colour(v) { return v.color ?? 0xffffff; }

  /** The nearest car within an arm's length: { v } out of the traffic, or { parked }, a record of src/parking.js. Looked for a few times a second. */
  near() {
    const now = performance.now(); if (now - this.asked < 160) return this.found; this.asked = now; this.found = null; const D = this.drive, T = D.traffic, p = D.bike.pos; let best = REACH;
    const far = o => { const x = p.x - o.x, z = p.z - o.z, u = Math.abs(x * o.fx + z * o.fz) - o.hl, w = Math.abs(z * o.fx - x * o.fz) - o.hw; return Math.hypot(Math.max(0, u), Math.max(0, w)); };
    for (const v of T.v) { if (v.gone || v.below || v.v > SLOW || !this.kind(v) || Math.abs(v.x - p.x) > 5 || Math.abs(v.z - p.z) > 5) continue; const d = far(D.obstacles.outline(v)); if (d < best) { best = d; this.found = { v }; } }
    for (const v of T.loose) { if (!this.kind(v) || v.loose.speed > SLOW || v.loose.damage?.dead) continue; const d = far(v.loose); if (d < best) { best = d; this.found = { v }; } }
    for (const q of D.streets.parking?.stood?.near(p.x, p.z, 4) || []) { if (!CARS[q.id]) continue; const d = far(q); if (d < best) { best = d; this.found = { parked: q }; } }
    const moto = this.motos.near(p, far); if (moto && moto.d < best) this.found = { moto };
    return this.found;
  }
  /** What E would do here; '' if nothing. */
  hint() {
    const q = !this.busy && this.near(); if (!q) return ''; if (q.moto) return `<kbd class="tap">E</kbd> Take the ${MOTOS[q.moto.kind].name}`; if (q.v && this.motos.is(q.v)) return `<kbd class="tap">E</kbd> ${q.v.state.empty ? 'Get on' : 'Take'} the ${this.kind(q.v).name}`; const name = q.parked ? CARS[q.parked.id].name : this.kind(q.v).name;
    return `<kbd class="tap">E</kbd> ${q.parked || q.v.state.empty && !q.v.wired ? `Break into the ${name}` : q.v.state.empty ? `Get into the ${name}` : `Steal the ${name}`}`;
  }
  /** Does it. False if there is no car here. */
  start() {
    const q = !this.busy && this.near(); if (!q) return false; const D = this.drive; if (D.foot.left?.away) return D.foot.loss.remind(), true;
    this.busy = true; this.found = null; (q.moto || q.v && this.motos.is(q.v) ? this.motos.run(q) : this.run(q)).catch(e => console.error(e)).finally(() => { this.busy = false; }); return true;
  }
  async run({ v, parked }) {
    const D = this.drive, F = D.foot; if (!D.walk.free) D.walk.begin(true); if (!D.walk.free) return; const ready = Promise.all(D.extras.map(q => q.ready?.()));
    if (parked) { v = D.obstacles.unpark(parked); if (!v) return; v.loose.damage = new Damage(); } else if (!v.loose) D.obstacles.loosen(v);
    v.keep = 1; v.loose.vx = v.loose.vz = v.loose.spin = 0; const crewed = !v.state.empty, door = this.door(v.loose); if (!door) { v.keep = 0; return D.ui.toast('No way to the door', 'Something stands in front of it.', '', 2000); }
    await this.walk(v.loose, door); if (D.mode() !== 'ride' || !F.active) { v.keep = 0; return; }
    if (crewed) await this.pull(v, door); else if (!v.wired) await this.smash(v, door);
    await ready; if (D.mode() !== 'ride' || !F.active) { v.keep = 0; return; } this.take(v, !crewed && !v.wired);
    if (crewed) emit('carjacked', { x: v.x, z: v.z, id: D.traffic.types[v.t].id, name: this.kind(v).name, color: this.colour(v) });
  }

  /** Where one stands to reach the driver's door, or the other one if that is blocked: { x, z, yaw, side }. */
  door(b) {
    const S = this.drive.streets; for (const side of [-1, 1]) { const w = side * (b.hw + OUTSIDE), q = { x: b.x + b.fx * SEAT - b.fz * w, z: b.z + b.fz * SEAT + b.fx * w }, a = { ...q }; if (S.resolve(a, .22) && Math.hypot(a.x - q.x, a.z - q.z) > .12) continue; return { ...q, side, yaw: b.yaw - side * Math.PI / 2 }; } return null;
  }
  /** At a run to the door, round the nose or the tail if it is on the far side. */
  async walk(b, door) {
    const F = this.drive.foot, p = F.pos, x = p.x - b.x, z = p.z - b.z, u = x * b.fx + z * b.fz, w = z * b.fx - x * b.fz, L = []; if (w * door.side < 0) { const end = (u > 0 ? 1 : -1) * (b.hl + .5); for (const s of [Math.sign(w), door.side]) L.push([b.x + b.fx * end - b.fz * s * (b.hw + .3), b.z + b.fz * end + b.fx * s * (b.hw + .3)]); } L.push([door.x, door.z]);
    for (const [X, Z] of L) { const x0 = p.x, z0 = p.z, d = Math.hypot(X - x0, Z - z0), to = Math.atan2(X - x0, z0 - Z), len = d / RUN; if (d < .12) continue; await F.start('reach', len, { move: (t, dt) => { const k = clamp(t / len, 0, 1); p.set(x0 + (X - x0) * k, 0, z0 + (Z - z0) * k); F.yaw = to; F.far += RUN * dt / strideOf(RUN); }, pose: () => gait({ t: F.t, cycle: F.far, v: RUN, cut: F.cut }) }); if (!F.active) return; }
    F.yaw = door.yaw;
  }
  /** Out with the driver: one tug, and they sit in the road. */
  async pull(v, door) {
    const D = this.drive, F = D.foot, len = 1.15; let out = false; D.sound.one('gear', .2, { rate: .6 }); v.v = 0;
    await F.start('jack', len, { move: t => { if (!out && t > .5) { out = true; this.throwOut(v, door); } }, pose: t => { const k = ease(t / .3), tug = ease((t - .42) / .3); return handling(F.t, k * (1 - .5 * tug), [-.17, 1.12, -.56 + .5 * tug], [.17, 1.2, -.56 + .46 * tug], k * (1 - ease((t - .95) / .2))); } }); if (!out) this.throwOut(v, door);
  }
  throwOut(v, door) {
    const D = this.drive, b = v.loose, P = D.traffic.people, police = D.traffic.types[v.t].id === 'guardia_urbana'; v.state.empty = 1; v.state.siren = 0; D.sound.thud(.35);
    for (const side of police ? [door.side, -door.side] : [door.side]) {
      const dx = -b.fz * side, dz = b.fx * side, far = b.hw + (side === door.side ? 1.05 : .6), x = b.x + b.fx * -.35 + dx * far, z = b.z + b.fz * -.35 + dz * far, p = P.make({ id: police ? 'guardia' : P.who(x, z), x, z, yaw: Math.atan2(-dx, dz), mode: 'walk', sp: 1.4, lead: { gone: 1 } }); if (!p) continue;
      p.has = []; p.L = p.R = p.s0.L = p.s0.R = null; D.street.bodies.knock(p, dx * .9 - b.fx * .4, dz * .9 - b.fz * .4, 5, { lie: .8, sit: 1.1, then: q => { D.street.bodies.face(q, 4); D.street.bodies.gest(q, 'fist', 3.6); } }); if (side !== door.side) continue; const V = D.street.voices; p.fits = l => !POCKETS.test(l.text); V.say('robbed', [p]) || V.say('near', [p]);
    }
  }
  /** An elbow through the window of a parked car. */
  async smash(v, door) {
    const D = this.drive, F = D.foot; let done = false; const crash = () => { done = true; this.shatter(v, door); };
    await F.start('smash', 1, { move: t => { if (!done && t > .48) crash(); }, pose: t => knock(clamp(t * 1.05, 0, 1.6)) }); if (!done) crash();
  }
  shatter(v, door) {
    const D = this.drive, b = v.loose, { bits } = D.extras[0].air || {}, x = b.x + b.fx * SEAT - b.fz * door.side * b.hw, z = b.z + b.fz * SEAT + b.fx * door.side * b.hw; (b.damage ??= new Damage()).mark(b, door.side < 0 ? 7 : 3, .34); v.smashed = door.side;
    D.sound.one('clink0', .5, { rate: .7, send: .3 }); D.sound.one('cutlery1', .4, { rate: 1.3 }); D.sound.one('crash', .3, { rate: 1.6, send: .2 }); if (bits) for (let i = 0; i < 60; i++) bits.add(FLAKE, x, .95 + Math.random() * .35, z, (Math.random() - .5) * 2.4 - b.fz * door.side * Math.random() * 1.6, Math.random() * 1.8, (Math.random() - .5) * 2.4 + b.fx * door.side * Math.random() * 1.6, .003 + Math.random() * .007, 1.6 + Math.random(), .75, .85, .84);
    this.alarms.push({ v, t: 0, beat: 0 }); for (const p of D.traffic.people.p) if (!p.ctl && Math.hypot(p.x - b.x, p.z - b.z) < 16) D.street.bodies.look(p, 3);
  }

  /** Behind the wheel of v. wires: it still has to be started without a key. */
  take(v, wires) {
    const D = this.drive, T = D.traffic, K = T.types[v.t], was = v.loose, i = T.loose.indexOf(v); if (i >= 0) T.loose.splice(i, 1);
    const b = this.motos.is(v) ? this.motos.body(v) : new CarBody({ ...OWN, frontalArea: K.w * 2.6, ...CARS[K.id], hl: K.L / 2, hw: K.w, track: K.w * 1.72, front: K.L * .3, back: K.L * .31 }); b.place(was.x, was.z, was.yaw); b.player = true;
    if (was.damage) { b.damage = was.damage; b.damage.nextImpact = 0; b.damage.feel(b); }
    b.vehicle = v; Object.assign(v, { loose: b, racer: true, keep: 0, wired: true, v: 0 }); v.state.empty = 0; v.state.siren = 0; T.hot = [v]; D.board(v, b); if (wires) { this.left = WIRES; D.held = true; }
  }
  /** Out of a stolen car again: it stays in the street, and whoever wants can get in. */
  drop(v) {
    const T = this.drive.traffic, c = v.loose, b = this.drive.obstacles.asLoose(c, v); Object.assign(v, { loose: b, racer: false, rest: 0, keep: 1, v: 0, x: c.x, z: c.z, yaw: c.yaw }); v.state.empty = 1; v.state.siren = 0; T.hot = []; T.loose.push(v);
  }

  /** Once a step: wires that are being joined, and alarms. */
  step(dt) {
    this.motos.step(dt);
    const D = this.drive; if (this.left > 0 && D.on && D.car) {
      const was = this.left; this.left -= dt; D.hud.wiring(1 - Math.max(0, this.left) / WIRES); if (Math.floor(was * 3) !== Math.floor(this.left * 3)) { const c = D.body, { bits } = D.extras[0].air || {}; D.sound.one('gear', .1, { rate: 1.8 }); if (bits) for (let i = 0; i < 6; i++) bits.add(SPARK, c.x + c.fx * .5 + c.fz * .35, .75, c.z + c.fz * .5 - c.fx * .35, (Math.random() - .5) * 2, Math.random() * 1.5, (Math.random() - .5) * 2, .003, .2 + Math.random() * .2, 10, 9, 14); }
      if (this.left <= 0) { D.held = false; D.hud.wiring(null); D.motor.ignite(); emit('hotwired', { id: D.traffic.types[D.car.t].id }); }
    } else if (this.left > 0) { this.left = 0; D.held = false; D.hud.wiring(null); }
    for (const a of this.alarms) { a.t += dt; if ((a.beat -= dt) < 0) { a.beat = .62; D.sound.ears?.once('toot-small', a.v.x, a.v.z, { gain: .3, ref: 7, far: 120, rate: 1.12, send: .4 }); D.street.honk?.flash(a.v); } } if (this.alarms.length) this.alarms = this.alarms.filter(a => a.t < ALARM && !(a.v === D.car && this.left <= 0));
  }
}
