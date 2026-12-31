import { clamp } from '../data.js';

export const CLIMB = {
  min: .5, max: 2.2,
  reach: 1, ahead: .08,
  vault: 1.15, thick: .9,
  fast: .45, slow: .9,
  off: .34, drop: 1.3,
};
const FALL = 16;
export const ease = (t, a, b) => { const k = clamp((t - a) / (b - a || 1e-6), 0, 1); return k * k * (3 - 2 * k); };
export const climbTime = height => CLIMB.fast + (CLIMB.slow - CLIMB.fast) * clamp((height - CLIMB.min) / (CLIMB.max - CLIMB.min), 0, 1);

/** Is there something to climb towards dx, dz? null: no, so she jumps. w: Look. Whatever it returns has been gone through with her body first: no wall is crossed, and there is room where it ends.
 *  { kind: 'up' (she stays on it) | 'over', from, start, to, dx, dz, height, time, k1, k2, near, lag, speed } */
export function planClimb(w, feet, dx, dz, speed = 0) {
  const far = CLIMB.reach + Math.max(0, speed) * CLIMB.ahead; return plan(w, feet, dx, dz, speed, w.front(feet, dx, dz, far)) || plan(w, feet, dx, dz, speed, w.front(feet, dx, dz, far, true));
}
function plan(w, feet, dx, dz, speed, f) {
  if (!f || f.hard) return null;
  const facing = -(f.nx * dx + f.nz * dz);
  if (facing < .45) return null;
  const hx = feet.x + dx * f.d, hz = feet.z + dz * f.d;
  if (facing < .92) { dx = -f.nx; dz = -f.nz; }
  const h = [], level = [];
  for (let i = 0; i < 15; i++) {
    const s = .04 + i * .1, d = w.down(hx + dx * s, feet.y + CLIMB.max + .12, hz + dz * s);
    h.push(d.y - feet.y); level.push(d.s);
    if (h[i] > CLIMB.max) break;
  }
  const at = (s, y) => ({ x: hx + dx * s, y, z: hz + dz * s });
  const start = at(-Math.min(f.d * facing, CLIMB.off), feet.y);
  const free = (y, s) => w.clear({ ...start, y: feet.y + .35 }, { ...start, y }) && w.clear({ ...start, y }, at(s, y));
  const made = (kind, height, to) => ({ kind, from: { ...feet }, start, to, lip: at(0, feet.y + height), dx, dz, height, time: 0, k1: 0, k2: 1, near: 0, lag: 1, speed: 0 });

  const lip = Math.max(...h.slice(0, 3));
  if (lip >= CLIMB.min && lip <= CLIMB.vault) {
    let peak = lip, near = f.d; for (let u = .1; u < f.d; u += .1) if (w.down(feet.x + (hx - feet.x) * u / f.d, feet.y + 1.2, feet.z + (hz - feet.z) * u / f.d).y - feet.y > .2) { near = u; break; }
    for (let i = 1; i < h.length && .04 + i * .1 <= CLIMB.thick + .1 && peak <= CLIMB.vault; i++) {
      if (h[i] >= peak - .35) { peak = Math.max(peak, h[i]); continue; }
      const far = .04 + i * .1, s = far + .42, p = at(s, 0), g = w.down(p.x, feet.y + peak + .1, p.z), y = g.y - feet.y; if (!g.ground || y > peak - .3 || y < -CLIMB.drop || !w.fits(p.x, g.y + .04, p.z)) continue;
      const o = made('over', peak, at(s, feet.y + Math.max(peak - .35, y + .04))), D = Math.hypot(o.to.x - feet.x, o.to.z - feet.z), across = o.near = Math.min(D - s, near);
      o.lag = 1 + clamp((.9 - across) / .5, 0, 1); o.k1 = clamp((across + .05) / D, .25 + .1 * (o.lag - 1), .6);
      o.time = Math.max(.36, D / clamp(speed, 3.4, 9), peak * (speed > 6 ? .08 : .14) / o.k1); o.k2 = clamp((D - s + far) / D, o.k1 + .05, .85); o.speed = Math.max(speed, 2.6);
      o.to.y = Math.max(g.y + .04, feet.y + peak + .02 - .5 * FALL * ((1 - o.k2) * o.time) ** 2);
      if (w.along(t => climbAt(o, t * o.time, {}))) return o;
    }
  }
  for (const s of [.34, .44, .54, .64, .74, .84, .94, .24, .14]) {
    const i = Math.round((s - .04) / .1); if (i >= h.length) continue;
    const y = Math.max(...h.slice(Math.max(0, i - 2), i + 3)); if (y < CLIMB.min || y > CLIMB.max || h[i] < y - .12 || level[i] < .75) continue;
    const p = at(s, feet.y + y + .03), peak = Math.max(y, ...h.slice(0, i + 1)); if (peak > CLIMB.max || !w.broad(p, dx, dz) || !w.fits(p.x, p.y, p.z) || !free(feet.y + peak + .06, s)) continue;
    const o = made('up', Math.max(CLIMB.min, ...h.slice(0, Math.max(1, i))), p); o.time = climbTime(o.height) + Math.max(0, f.d - CLIMB.reach) / Math.max(3, speed); return o;
  }
  return null;
}
/** Her feet t seconds after the start. */
export function climbAt(c, t, out) {
  const k = clamp(t / c.time, 0, 1), A = c.from, B = c.to;
  if (c.kind === 'over') {
    const top = A.y + c.height + .02, D = Math.hypot(B.x - A.x, B.z - A.z) || 1, q = c.lag > 1 ? (k < c.k1 ? c.near * (k / c.k1) ** c.lag : c.near + (D - c.near) * (k - c.k1) / (1 - c.k1)) / D : k;
    out.x = A.x + (B.x - A.x) * q; out.z = A.z + (B.z - A.z) * q; out.y = k < c.k2 ? A.y + (top - A.y) * ease(k, 0, c.k1) : top + (B.y - top) * ((k - c.k2) / (1 - c.k2)) ** 2; return out;
  }
  const near = ease(k, 0, .25), up = ease(k, .05, .72), on = ease(k, .56, 1), S = c.start;
  out.x = A.x + (S.x - A.x) * near + (B.x - S.x) * on; out.z = A.z + (S.z - A.z) * near + (B.z - S.z) * on; out.y = A.y + (B.y - A.y) * up; return out;
}
/** Metres a second downwards when she lets go on the other side. */
export const letGo = c => 2 * (c.from.y + c.height + .02 - c.to.y) / (1 - c.k2) / c.time;

export const LADDER = {
  rung: .3, out: .17, half: .21, rail: .33,
  gap: .42, inside: .9, speed: 3,
  mount: .28, over: .75,
  below: .85, swing: .42,
};
/** A place before the ladder: out metres from the wall, side metres to the right of somebody who faces it. */
export const ladderPoint = (l, out, side = 0) => ({ x: l.x - l.dx * out - l.dz * side, z: l.z - l.dz * out + l.dx * side });
export const ladderLocal = (l, x, z) => { const u = x - l.x, v = z - l.z; return { out: -(u * l.dx + v * l.dz), side: -u * l.dz + v * l.dx }; };
/** Does she take hold? dx, dz: where she walks, or looks when she stands. far: Space was pressed, so it may be a little further off. 'low' from the ground, 'high' from the roof, or null. */
export function ladderGrab(l, p, dx, dz, far) {
  const q = ladderLocal(l, p.x, p.z), into = dx * l.dx + dz * l.dz, side = Math.abs(q.side);
  if (Math.abs(p.y - l.y0) < .8 && q.out > -.1 && q.out < (far ? 1.25 : .72) && side < (far ? .75 : .6) && into > (far ? .35 : .7)) return 'low';
  if (p.y > l.y1 - .5 && p.y < l.y1 + 1.3 && q.out > (far ? -1.7 : -1.25) && q.out < .35 && side < (far ? .8 : .7) && into < (far ? -.35 : -.6)) return 'high'; return null;
}
export class Ride {
  constructor(l, from, exit, high) { this.l = l; this.from = { ...from }; this.pos = { ...from }; this.exit = exit; this.high = high; this.state = 'grab'; this.t = 0; this.end = exit.lip - LADDER.below; this.y = high ? this.end : l.y0; this.k = high ? 1 : 0; }
  get height() { return this.pos.y - this.l.y0; }
  step(dt, want) {
    const { l, pos } = this; this.t += dt;
    if (this.state === 'grab' && this.high) { this.k = 1 - clamp(this.t / LADDER.over, 0, 1); this.over(this.from); if (!this.k) this.state = 'on'; return this.state; }
    if (this.state === 'exit') { this.k = clamp(this.k + dt / LADDER.over, 0, 1); this.over(this.exit); if (this.k >= 1) this.state = 'top'; return this.state; }
    const go = want ? want * LADDER.speed : clamp((restHeight(this.y - l.y0) + l.y0 - this.y) / Math.max(dt, 1e-4), -.5, .5); this.y = Math.min(this.end, this.y + go * dt);
    const k = ease(this.t, 0, LADDER.mount), a = ladderPoint(l, LADDER.gap); if (k >= 1 && this.state === 'grab') this.state = 'on'; pos.x = this.from.x + (a.x - this.from.x) * k; pos.z = this.from.z + (a.z - this.from.z) * k; pos.y = this.y;
    if (want < 0 && this.y <= l.y0 + .02) { pos.y = this.y = l.y0; this.state = 'ground'; } else if (want > 0 && this.y >= this.end - 1e-4) { this.state = 'exit'; this.k = 0; } this.y = Math.max(l.y0, this.y); return this.state;
  }
  /** Over the edge: k 0 on the ladder, 1 on the roof. */
  over(roof) { const { k, pos, end } = this, lip = Math.max(this.exit.lip, roof.y) + .03, a = ladderPoint(this.l, LADDER.gap), on = ease(k, .3, .92); pos.x = a.x + (roof.x - a.x) * on; pos.z = a.z + (roof.z - a.z) * on; pos.y = end + (lip - end) * ease(k, 0, .55) + (roof.y - lip) * ease(k, .72, 1); }
}
/** The rung of a hand or a foot, metres over her feet, when those are y over the ladder's own; lift 0..1: off it, on the way to the next. The left hand goes with the right foot, two rungs at a time. */
export function limbRung(y, limb) {
  const round = LADDER.rung * 2, half = limb === 'handL' || limb === 'footR' ? 0 : .5, u = y / round + half, n = Math.floor(u), f = u - n, a = 1 - LADDER.swing;
  return { y: (n - half + ease(f, a, 1)) * round + (limb[0] === 'h' ? LADDER.rung * 6 : LADDER.rung) - y, lift: f > a ? Math.sin((f - a) / LADDER.swing * Math.PI) : 0 };
}
/** The nearest height at which no hand or foot is in the air. */
export function restHeight(y) { const half = LADDER.rung, slack = half * (1 - 2 * LADDER.swing), from = Math.floor(y / half) * half; return y - from <= slack ? y : y - from < half / 2 ? from + slack / 2 : from + half; }
