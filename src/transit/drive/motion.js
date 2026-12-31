const G = 9.81, KMH = 3.6;
export const TOP = 4, LOW = -4, EMERGENCY = -5;
const TRACTION = [0, .3, .55, .8, 1.05], BRAKE = [0, .3, .55, .8, 1.1], URGENT = 1.35, FULL_POWER_TO = 10;
const JERK = 1.1, URGENT_JERK = 3, WATCH = .8, WARN = .8, CUT = 1.7, ASSIST = .75;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/** Speed from which a train braking at `b` still stands after `d` metres. */
const curve = (d, b = WATCH) => Math.sqrt(2 * b * Math.max(0, d));

/**
 * One train under a driver's hand, along one track. Metres and m/s; `m` is the front of the train.
 *
 * The train protection always holds: it warns above the permitted speed, then brakes until the speed is right again.
 * With `assist` on, the train brakes by itself in time, whatever the handle says, and its front stands exactly at the mark.
 */
export class Motion {
  /** `limit(m)` is the speed allowed for the whole train with its front at `m`; `slope(m)` rises forwards. */
  constructor({ m, v = 0, limit, slope = () => 0, next = null }) {
    this.m = m; this.v = v; this.a = 0; this.notch = 0; this.assist = true;
    this.limit = limit; this.slope = slope; this.next = next;
    this.permitted = limit(m); this.over = 0; this.cutting = false; this.assisting = false; this.ahead = Infinity; this.last = false;
  }

  /** Moves the handle by one step; out of the emergency position only once the train stands. */
  shift(by) {
    if (this.notch === EMERGENCY && this.v > 0) return;
    this.notch = this.notch === EMERGENCY ? 0 : clamp(this.notch + by, LOW, TOP);
  }
  urgent() { this.notch = EMERGENCY; }

  /** The speed the protection allows here: the line's own limits, the train ahead and, if guarded, the next stop. */
  allowed() {
    const { m, limit } = this;
    let v = limit(m);
    for (let d = 10; d < 420; d += 10) {
      const there = limit(m + d);
      if (there < v) v = Math.min(v, Math.sqrt(there * there + 2 * WATCH * d));
    }
    v = Math.min(v, curve(this.ahead - m));
    if (this.next !== null && (this.assist || this.last)) v = Math.min(v, curve(this.next - m, .9) + .4);
    return v;
  }

  /** One step of time. `free` false means the doors are open and no traction is given. */
  step(dt, free = true) {
    if (!(dt > 0)) return;
    this.permitted = this.allowed();
    this.over = this.v - this.permitted;
    this.cutting = this.v > .05 && (this.cutting ? this.over > -.2 : this.over > CUT);
    const gap = this.next === null ? Infinity : this.next - this.m, hold = this.brakeToMark(gap);
    this.assisting = hold > 0;
    const want = this.wish(free, hold), most = (this.notch === EMERGENCY ? URGENT_JERK : JERK) * dt;
    this.a = this.assisting ? want : clamp(want, this.a - most, this.a + most);
    const drag = this.v > .01 ? .012 + .00011 * this.v * this.v : 0, pull = this.v > .01 || this.a > 0 ? G * this.slope(this.m) : 0;
    const v = Math.max(0, this.v + (this.a - (this.assisting ? 0 : drag + pull)) * dt);
    this.m += (this.v + v) / 2 * dt;
    this.v = v;
    if (this.v === 0 && this.a < 0) this.a = 0;
    if (this.assist && this.next !== null && this.v < .35 && Math.abs(this.next - this.m) < .06) { this.m = this.next; this.v = this.a = 0; }
  }

  /** The braking that brings the front to the mark, once it is worth beginning; 0 while it is not. */
  brakeToMark(gap) {
    if (!this.assist || this.notch === EMERGENCY || gap <= 0 || this.v < .05) return 0;
    const need = this.v * this.v / (2 * gap);
    if (need < (this.assisting ? .05 : ASSIST)) return 0;
    this.notch = Math.min(0, this.notch);
    return Math.min(need, 1.25);
  }

  wish(free, hold) {
    if (this.notch === EMERGENCY) return -URGENT;
    if (this.cutting) return -Math.max(hold, 1);
    if (hold) return -hold;
    if (this.notch < 0) return -BRAKE[-this.notch];
    if (!free || this.notch === 0 || this.over > 0) return 0;
    return TRACTION[this.notch] * Math.min(1, FULL_POWER_TO / Math.max(this.v, 1));
  }

  get warning() { return this.over > WARN && this.v > .5; }
}

/**
 * Speed limits along one track, one value for every ten metres: what the line allows, less in its bends.
 * No stretch is slower than the timetable needs, because the drawn bends are rougher than the real ones.
 * Answers `at(m)`, the limit for a train of `length` metres with its front at `m`.
 */
export function limits({ path, top, length, need }) {
  const STEP = 10, REACH = 30, n = Math.ceil(path.length / STEP) + 1, raw = new Float32Array(n), whole = new Float32Array(n), W = path.m;
  let a = 0, b = 0;
  for (let i = 0; i < n; i++) {
    const m = i * STEP;
    while (a < W.length - 1 && W[a] < m - REACH) a++;
    while (b < W.length - 1 && W[b] < m + REACH) b++;
    const turn = Math.abs(Math.atan2(path.tx[a] * path.tz[b] - path.tz[a] * path.tx[b], path.tx[a] * path.tx[b] + path.tz[a] * path.tz[b]));
    const bend = turn > .01 ? Math.sqrt(1.05 * (W[b] - W[a]) / turn) : Infinity;
    raw[i] = Math.min(top, Math.max(Math.min(top, bend), need(m) * 1.12 + 1, 25 / KMH));
  }
  const back = Math.ceil(length / STEP);
  for (let i = 0; i < n; i++) {
    let v = Infinity;
    for (let k = Math.max(0, i - back); k <= i; k++) v = Math.min(v, raw[k]);
    whole[i] = Math.max(25, Math.floor(v * KMH / 5 + 1e-3) * 5) / KMH;
  }
  return m => whole[clamp(Math.floor(m / STEP), 0, n - 1)];
}
