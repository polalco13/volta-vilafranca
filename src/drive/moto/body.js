import { CarBody, GROUND } from '../body.js';

/**
 * How a motorbike moves. A car's body stands on four springs and rolls out of a bend; this one falls into it. So it has the same outside as CarBody (the same
 * fields, the same drive(), hit() and wheels) and its own inside: the rider asks for a turn, the bike leans until it balances, and it turns as fast as it leans.
 * No three.js, no page.
 */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const G = 9.81, AIR = 1.225, HIGH = .62, WALK = 1.1;
/** How quickly it falls into a lean and how well that is damped: some four tenths of a second from upright to the knee. */
const FALL = 62, CALM = 13.5;
/** Seconds of a hand on the keys: out, home. */
const OUT = 4.2, HOME = 6.5;

/** Petrol, as src/drive/gearbox.js wants it. belt: no gears but a belt that keeps the engine where it pulls best. */
export const MOTOS = {
  scooter: { name: 'scooter', mass: 196, push: 4.9, power: 60, top: 29, grip: 1.02, bank: .63, cd: .62, petrol: { belt: true, cylinders: 1, idle: 1650, red: 9200, bite: 3300, pull: 7000 }, front: .62, back: .6, radius: .27 },
  maxi: { name: 'big scooter', mass: 262, push: 5.5, power: 84, top: 38, grip: 1.04, bank: .6, cd: .6, petrol: { belt: true, cylinders: 1, idle: 1500, red: 8600, bite: 2900, pull: 6400 }, front: .68, back: .66, radius: .29 },
  naked: { name: 'motorbike', mass: 262, push: 8, power: 178, top: 56, grip: 1.12, bank: .76, cd: .6, petrol: { cylinders: 2, idle: 1300, red: 10200, torque: 66, peak: 7200, shiftTime: .13, final: 6.43, ratios: [2.44, 1.71, 1.33, 1.11, .97, .85] }, front: .7, back: .7, radius: .3 },
};
const COMMON = { frontalArea: .62, brake: 9.2, lock: .6, reverse: WALK, rearShare: 1, track: 0, hl: .95, hw: .34 };

/** The belt of a scooter: the engine speeds up first, then the road catches up with it. The same outside as Gearbox. */
export class Belt {
  constructor(engine) { this.engine = engine; this.reset(); }
  reset() { this.gear = 1; this.rpm = this.engine.idle; this.shift = this.load = this.boost = 0; this.down = false; }
  step(dt, car, forward, sideways, brake, hand) {
    const { idle, red, bite, pull } = this.engine, gas = hand ? 0 : car.gas, v = Math.max(0, forward), part = v / car.spec.top;
    const free = gas > .03 || v > 2.5 ? lerp(bite * .82, lerp(bite, pull, gas), Math.min(1, gas * 1.2)) : idle, target = Math.max(free, part > .72 ? lerp(pull, red, (part - .72) / .28) * (.7 + .3 * gas) : 0);
    this.rpm += (target - this.rpm) * Math.min(1, dt * (target > this.rpm ? 5 : 2.6)); this.load = gas;
    return gas * ease(idle, bite, this.rpm) * Math.min(car.push, car.power / Math.max(v, 1));
  }
}

export class MotoBody extends CarBody {
  constructor(kind) {
    const spec = { ...COMMON, ...MOTOS[kind] }; super(spec); this.kind = kind; /** Two wheels: it breaks nothing it runs into, and slips past where a car would stop. */ this.light = true; if (spec.petrol.belt) this.gearbox = new Belt(spec.petrol);
    this.bank = this.fall = this.tuck = this.dive = 0;
  }
  place(x, z, yaw) { super.place(x, z, yaw); this.bank = this.fall = this.dive = this.nose = 0; }
  assist() {}
  /** Stands on the ground there is, upright. */
  rest(under) { this.ground(under, 1); this.y = this.ride.y; this.vy = 0; this.pitch = this.dive = this.heave = 0; for (const w of this.wheels) { w.rate = this.v / w.radius; w.vy = w.side = w.along = w.across = w.far = w.slip = w.steer = 0; w.load = w === this.wheels[0] || w === this.wheels[2] ? 1 : 0; } this.fresh = false; }
  /** Where its two wheels stand. There are four in the list, as everywhere; the second of each pair carries nothing. */
  ground(under, k) {
    const W = this.wheels, R = this.ride; for (let i = 0; i < 4; i += 2) { const w = W[i], x = this.x + this.fx * w.a, z = this.z + this.fz * w.a; w.ground = under ? under.kind(x, z) : 0; const was = w.y; w.y = under ? under.height(x, z, w.ground) + under.rough(x, z, w.ground) * .6 : 0; w.up = w.y - was; W[i + 1].ground = w.ground; W[i + 1].y = w.y; }
    const pitch = (W[0].y - W[2].y) / this.length, y = (W[0].y + W[2].y) / 2 - (this.front - this.back) / 2 * pitch; R.y += (y - R.y) * k; R.pitch += (pitch - R.pitch) * k; R.lean = 0; for (let i = 0; i < 2; i++) W[i * 2].up = W[i * 2].y - R.y - W[i * 2].a * R.pitch;
  }
  settle(dt, { under } = {}) {
    const W = this.wheels; this.ground(under, 1 - Math.exp(-dt * 20));
    // the body on its springs: it dives under the brake and squats under the gas
    this.pitch = this.dive; this.heave = clamp(this.y - this.ride.y, -.05, .05); this.slip = this.scrub = 0; const h = dt; this.vy += ((this.ride.y - this.y) * 260 - this.vy * 19) * h; this.y += this.vy * h;
    const shift = clamp(this.push2 * HIGH / G / this.length * 1.6, -.9, .9), slide = Math.abs(this.slide);
    for (let i = 0; i < 4; i++) { const w = W[i], rear = i > 1; if (i & 1) { w.load = w.slip = w.n = 0; w.rate = W[i - 1].rate; continue; } w.turn += w.rate * dt; w.load = Math.max(0, 1 + (rear ? shift : -shift)); w.along = w.rate * w.radius - this.v; w.across = this.slide; w.n = w.load * w.rest; w.slip = Math.hypot(rear || Math.abs(w.along) > 1 ? w.along : 0, slide > .5 ? slide : 0); if (w.slip < .7) w.slip = 0; w.far = w.slip ? 1.2 : 0; }
    this.slip = slide > .6 ? Math.min(.6, slide / Math.max(this.speed, 4)) : 0;
  }
  tick(h, { go = 0, brake = 0, steer = 0, hold = false, stick = false }, { ground = GROUND[0], under = null, wet = 0, climb = 0, limit = this.top }) {
    const W = this.wheels, { fx, fz, mass } = this, u = this.v, s = this.slide, fast = Math.abs(u), [hard, drag] = under ? GROUND[W[2].ground] || GROUND[0] : ground, most = this.grip * lerp(1, .8, wet) * hard * G;
    this.held = hold && fast > 1 ? 1 : Math.max(0, this.held - h / .3); this.gas += clamp(go - this.gas, -h * 12, h * 7); this.pedal += clamp(brake - this.pedal, -h * 12, h * 7);
    // the hands
    const rate = h * (stick ? 9 : steer === 0 || steer * this.hand < 0 ? HOME : lerp(OUT, 3, ease(12, 36, fast))); this.hand += clamp(steer - this.hand, -rate, rate); const hand = Math.sign(this.hand) * Math.abs(this.hand) ** (stick ? 1 : 1.15), low = Math.max(fast, .1);
    const side = Math.min(Math.tan(this.spec.bank) * G, most * .92) * lerp(1, .72, ease(18, 45, fast)) * (this.damage?.flat ? .6 : 1), turn = hand * Math.min(low * Math.tan(this.lock) / this.length, side / low) + this.pull * ease(2, 9, fast) * 2;
    // it balances where the lean and the turn agree; the fall into it is damped, as by a rider's knees and hips
    const bank = Math.atan(turn * u / G) * ease(1, 4, fast); this.fall += (FALL * (bank - this.bank) - CALM * this.fall) * h; this.bank += this.fall * h;
    const rolls = ease(3, 7.5, u), wants = lerp(turn * Math.sign(u || 1), G * Math.tan(this.bank) / Math.max(u, 3), rolls) * ease(0, .5, fast) + this.held * hand * 1.15 * ease(3, 9, fast); this.spin += (wants - this.spin) * Math.min(1, h * 13);
    // the front wheel points where it goes, and for a moment the other way while the bike falls in
    this.steer = clamp(fast < 1 ? hand * this.lock * .8 + (this.steer - hand * this.lock * .8) * (1 - Math.min(1, h * 6)) : Math.atan(this.length * this.spin / Math.max(fast, 1) * Math.sign(u || 1)) - this.fall * .03 * rolls - (this.held ? Math.atan2(s, Math.max(u, 4)) * .8 : 0), -this.lock, this.lock);
    const backwards = brake > 0 && !go && u < .4, onward = go > 0 && u > -.4, thrust = this.gearbox.step(h, this, u, s, brake, hold);
    let ask = 0, slow = 0; if (onward) ask = Math.min(thrust, most * .96) * (1 - ease(limit - .05, limit, u)); else if (go > 0) slow = 6;
    if (backwards) ask = -1.5 * brake * (1 - ease(WALK - .4, WALK, -u)); else if (brake > 0) slow = this.pedal * this.brake;
    if (!go && !brake) ask = -Math.sign(u) * (.3 + 1.3 * this.gearbox.rpm / this.petrol.red) * ease(.3, 4, fast); if (u > limit) slow = Math.max(slow, clamp((u - limit) * 2.5, 0, this.brake * .8)); if (hold) { ask = Math.min(ask, 0); slow = Math.max(slow, fast > 1 ? 4.4 : 8); }
    // what the tyres have left for the brakes beside what the bend takes
    const held = most * (1 - .5 * this.held), across = clamp(-s / h, -held, held), left = Math.sqrt(Math.max(.1, 1 - (this.spin * u / most) ** 2 * .7)); slow = Math.min(slow, most * .98 * left) + drag * Math.min(1, fast) * .5; const wind = .5 * AIR * this.cd * this.frontalArea * u * fast / mass;
    let along = ask - Math.sign(u) * Math.min(fast / h, slow) - wind - G * climb * (fast < .5 && !go && !backwards ? 0 : 1);
    this.vx += (fx * along - fz * across) * h; this.vz += (fz * along + fx * across) * h; const v = this.v;
    if (!go && !backwards && this.speed < .15 && (brake || hold || Math.abs(climb) < .3)) this.vx = this.vz = 0;
    for (let i = 0; i < 4; i += 2) { const w = W[i], rear = i > 0, want = (hold && rear && fast > 2 ? 0 : v + (rear && onward && ask > most * .8 && u < 6 ? this.petrol.belt ? .3 : .9 : 0)) / w.radius; w.rate += (want - w.rate) * Math.min(1, h * 30); w.steer = rear ? 0 : this.steer; w.side = rear ? Math.atan2(s, Math.max(fast, 3)) : 0; }
    this.push2 += (along - this.push2) * Math.min(1, h * 9); this.side2 += (this.spin * u - this.side2) * Math.min(1, h * 9);
    const nod = clamp(this.push2, -10, 8) * (this.push2 < 0 ? .0078 : .0052); this.vnose += (150 * (nod - this.dive) - 17 * this.vnose) * h; this.dive += this.vnose * h;
    this.roll(h);
  }
}
