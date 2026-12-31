import { path, ready, secondAt } from '../timetable.js';
import { Motion, limits } from './motion.js';

const OPENING = 1.6, CLOSING = 2.6, SHUTTING = 1.2, BACK = 12, EARLY = 6;
const kept = new Map();

function limitOf(run, length) {
  const R = run.R, key = R.id + ' ' + length; if (kept.has(key)) return kept.get(key);
  const at = R.P.at, need = m => { let i = 0; while (i < at.length - 2 && at[i + 1] <= m) i++; return R.v[i]; };
  const f = limits({ path: path(R.P), top: run.line.limit, length, need }); kept.set(key, f); return f;
}
function slopeOf(run) {
  const W = path(run.pattern); let k = 0;
  return m => { while (k < W.m.length - 1 && W.m[k + 1] < m) k++; while (k && W.m[k] > m) k--; return W.ty[k]; };
}

/**
 * A run of the timetable while the player drives it: the train, its doors and the stops it still owes.
 * `move(run, s)` is what the timetable asks instead of its own reckoning; it only writes the state down,
 * and `step(dt, s)` alone carries it on, so the run may be asked any number of times in one frame.
 * `tell(what, detail)` hears `arrive`, `depart`, `miss`, `wait`, `crowd` and `end`.
 */
export class Trip {
  constructor(run, s, { length, room = 2, tell = () => {} }) {
    if (!run.R.arr) ready(run.R);
    this.run = run; this.R = run.R; this.at = run.pattern.at; this.length = length; this.room = room; this.tell = tell;
    this.zero = run.off + run.start; this.i = run.i; this.here = run.stop ? run.i : null; this.open = run.open; this.doors = run.open > 0 ? 'open' : 'shut'; this.t = 0;
    this.opened = run.stop ? run.base + this.R.arr[run.i] : null; this.lag = run.late; this.leaves = null; this.asked = false; this.log = [];
    this.motion = new Motion({ m: run.m, v: run.v, limit: limitOf(run, length), slope: slopeOf(run) }); this.reckon(s);
  }
  get end() { return this.at.length - 1; }
  get standing() { return this.here !== null; }
  /** Metres from the front of the train to the mark of the stop it stands at or comes to. */
  get gap() { return this.at[this.standing ? this.i : Math.min(this.i + 1, this.end)] - this.motion.m; }
  get due() { return this.zero + this.R.dep[this.i]; }

  /** Tells the train which mark it has to stop at: the one ahead as soon as it is about to leave. */
  aim() { const M = this.motion, off = this.doors === 'shut' && M.notch > 0 && this.i < this.end, next = this.standing && !off ? this.i : this.i + 1; this.motion.next = next <= this.end ? this.at[next] : null; this.motion.last = next === this.end; }

  /** Seconds until the doors may shut, and why: not before the timetable allows it, nor while people get on. */
  hold(s) {
    const early = this.due - EARLY - s; if (early > 0) return { why: 'wait', seconds: early };
    const stay = this.i ? Math.min(12, (this.R.dep[this.i] - this.R.arr[this.i]) * .6) - (s - this.opened) : 0;
    return stay > 0 ? { why: 'crowd', seconds: stay } : null;
  }
  /** Opens the doors at a platform, or shuts them, at once or as soon as they may. True if they move or will. */
  door(s) {
    if (this.doors === 'opening' || this.doors === 'closing') return true;
    if (this.doors === 'open') {
      if (this.i === this.end) return false;
      const q = this.hold(s); this.asked = true; if (q) this.tell(q.why, q); else this.shut(); return true;
    }
    if (!this.standing || this.motion.v > 0) return false;
    this.doors = 'opening'; this.t = 0; this.opened = s; this.motion.notch = 0; return true;
  }

  shut() { this.asked = false; this.doors = 'closing'; this.t = 0; }

  step(dt, s) {
    const M = this.motion; this.t += dt; if (this.asked && !this.hold(s)) this.shut();
    if (this.doors === 'opening' && (this.open = Math.min(1, this.t / OPENING)) === 1) this.doors = 'open';
    if (this.doors === 'closing') { this.open = Math.max(0, Math.min(1, (CLOSING + SHUTTING - this.t) / SHUTTING)); if (!this.open) this.doors = 'shut'; }
    this.aim(); M.step(dt, this.doors === 'shut' && !(this.standing && this.i === this.end));
    if (this.standing) { if (M.m > this.at[this.i] + this.room || M.v > 1) this.depart(s); } else this.come(dt, s);
    this.reckon(s);
  }

  depart(s) { this.here = null; this.tell('depart', { i: this.i, late: Math.max(0, s - this.due) }); }

  come(dt, s) {
    const M = this.motion, next = this.i + 1; if (next > this.end) return;
    const past = M.m - this.at[next];
    if (M.v === 0 && past > this.room && past <= BACK && M.notch < 0) M.m = Math.max(this.at[next], M.m - .8 * dt);
    if (M.v === 0 && Math.abs(M.m - this.at[next]) <= this.room && M.notch <= 0) {
      this.i = this.here = next; this.opened = null; M.notch = 0;
      const stop = { i: next, error: M.m - this.at[next], late: s - this.zero - this.R.arr[next] }; this.log.push(stop); this.tell(next === this.end ? 'end' : 'arrive', stop);
    } else if (past > BACK && next < this.end) { this.i = next; this.log.push({ i: next, missed: true }); this.tell('miss', { i: next }); }
  }

  /** How far behind its times the train is, and when it leaves, as those who only read the run see it. */
  reckon(s) {
    this.lag = this.standing ? Math.max(0, s - this.due) : s - this.zero - secondAt(this.R, this.motion.m);
    this.leaves = !this.standing || this.i === this.end ? null : this.doors === 'closing' ? s + Math.max(0, CLOSING + SHUTTING - this.t) : Math.max(this.due, s + 9);
  }

  move(run, s) {
    const M = this.motion; run.i = this.i; run.m = M.m; run.v = M.v; run.open = this.open; run.stop = this.standing ? run.pattern.stops[this.i] : null;
    run.base = this.standing && this.i ? (this.opened ?? s) - this.R.arr[this.i] : this.zero + Math.max(0, this.lag); run.u = s - run.base;
  }

  /** After the clock was moved by hand: the train and all it has to do move with it. */
  shifted(seconds) { this.zero += seconds; if (this.opened !== null) this.opened += seconds; }
}
