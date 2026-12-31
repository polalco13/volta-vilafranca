// People on their way through a station: from the street through the gates to the trains and back, along the passages between two lines, up the moving stairs, at the readers. They walk the routes the halls have laid (S.routes, S.routes2).
// Nobody comes or goes where she can see it: a place must lie behind her, beyond a wall, or in a room that is not drawn.
import { H } from '../land.js';
const rnd = Math.random, STEP = 1.2, NEAR = 14, MAX = 46; // how many are under way near her at the fullest hour

export class Flow {
  constructor(riders) { this.r = riders; this.t = 0; }
  get S() { return this.r.S; }
  /** Would she see somebody at x, z whose feet are at true height y? */
  seen(x, y, z) {
    const { b, F } = this.r, c = b.G.camera, ex = c.position.x, ez = c.position.z, ey = c.position.y + (F.deep ? F.lift : H(ex, ez)), dx = x - ex, dy = y + 1 - ey, dz = z - ez, d = Math.hypot(dx, dz); if (d > 85) return false; if (d < 1.5) return true;
    const e = c.matrixWorld.elements, X = dx * e[0] + dy * e[1] + dz * e[2], Y = dx * e[4] + dy * e[5] + dz * e[6], Z = -(dx * e[8] + dy * e[9] + dz * e[10]), t = Math.tan(c.fov * Math.PI / 360); if (Z < -.6 || Math.abs(X) > Z * t * c.aspect * 1.12 + .8 || Math.abs(Y) > Z * t * 1.12 + 1.6) return false;
    const Fl = this.S?.floors; if (!Fl) return true; const show = Fl.now && Fl.round(Fl.now, 3), had = new Set(); // walls of rooms that are drawn, higher than a gate
    for (let s = 0; s <= d; s += 4) for (const w of Fl.W.near(ex + dx * s / d, ez + dz * s / d, 4.2)) { if (had.has(w)) continue; had.add(w); if (w.edge || w.gate || w.y1 - w.y0 < 2.4 || show && w.zone && !show.has(w.zone)) continue; const wx = w.bx - w.ax, wz = w.bz - w.az, D = dx * wz - dz * wx; if (Math.abs(D) < 1e-6) continue; const p = ((w.ax - ex) * wz - (w.az - ez) * wx) / D, q = ((w.ax - ex) * dz - (w.az - ez) * dx) / D; if (p < .02 || p > .985 || q < 0 || q > 1) continue; const h = ey + dy * p; if (h > w.y0 && h < w.y1) return false; }
    return true;
  }
  /** A route in short steps with its true heights, the rows of gates it crosses and the moving stairs beside it. */
  lay(R) {
    if (R.flow) return R.flow; const S = this.S, Fl = S.floors, Z = new Set(R.zones), part = S.parts?.find(q => q.zone === R.part), P = []; let y = R.pts[0].y; if (part) y = part.y + S.frame.y;
    const floor = (x, z) => { let b = null, bd = .95; for (const q of Fl.P.near(x, z, .05)) { if (q.zone && !Z.has(q.zone)) continue; const h = Fl.on(q, x, z, .06); if (h !== null && Math.abs(h - y) < bd) { bd = Math.abs(h - y); b = h; } } return b ?? y; };
    for (let i = 1; i < R.pts.length; i++) { const a = R.pts[i - 1], b = R.pts[i], l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / STEP)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n; y = floor(x, z); P.push({ x, z, y }); } }
    P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.u = (b.x - a.x) / l; p.w = (b.z - a.z) / l; });
    const gates = [], all = Fl.gates.filter(g => g.at); for (let i = 1; i < P.length; i++) { let best = null, bd = .8; for (const g of all) { if (Math.abs(g.at.y - P[i].y) > 1) continue; const s = Math.sin(g.way), c = -Math.cos(g.way), f = p => (p.x - g.at.x) * s + (p.z - g.at.z) * c, a = f(P[i - 1]), b = f(P[i]); if (a * b > 0 || a === b) continue; const t = a / (a - b), lat = Math.abs((P[i - 1].x + (P[i].x - P[i - 1].x) * t - g.at.x) * c - (P[i - 1].z + (P[i].z - P[i - 1].z) * t - g.at.z) * s); if (lat < bd) { bd = lat; best = g; } } if (best) gates.push({ i, row: all.filter(g => g.zone === best.zone && Math.abs(g.at.y - best.at.y) < .2 && Math.abs((g.at.x - best.at.x) * Math.sin(best.way) - (g.at.z - best.at.z) * Math.cos(best.way)) < .3) }); }
    const stairs = []; for (const q of Fl.pieces) { if (!q.carry || !Z.has(q.zone)) continue; const B = { x: q.ax + q.ux * q.l, z: q.az + q.uz * q.l, y: q.y1 }, A = { x: q.ax, z: q.az, y: q.y0 }, find = o => { let b = -1, bd = 2.9; P.forEach((p, i) => { const d = Math.hypot(p.x - o.x, p.z - o.z); if (Math.abs(p.y - o.y) < 1.2 && d < bd) { bd = d; b = i; } }); return b; }, a = find(A), b = find(B); if (a < 0 || b < 0 || Math.abs(a - b) < 2) continue; const m = P[(a + b) >> 1]; stairs.push({ lo: Math.min(a, b), hi: Math.max(a, b), A, B, up: b > a === q.carry > 0 ? 1 : -1, first: b > a ? A : B, last: b > a ? B : A, side: Math.sign((m.u * ((A.z + B.z) / 2 - m.z)) - m.w * ((A.x + B.x) / 2 - m.x)) || 1, v: Math.abs(q.carry) }); }
    return R.flow = { P, gates, stairs };
  }
  /** What somebody walks who goes along R from its step i, dir 1 towards the street (or the far hall), -1 back. */
  trail(R, dir, i) {
    const { P, gates, stairs } = this.lay(R), out = [], lane = .16 + rnd() * .46, ride = stairs.filter(q => q.up === dir && rnd() < .8), n = P.length;
    for (let k = i; k >= 0 && k < n; k += dir) { const p = P[k], e = ride.find(q => k >= q.lo && k <= q.hi); if (e) { const [a, b, end] = dir > 0 ? [e.first, e.last, e.hi] : [e.last, e.first, e.lo], l = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, done = Math.max(0, (p.x - a.x) * ux + (p.z - a.z) * uz); if (k === i && done > .5) out.push({ x: a.x + ux * done, z: a.z + uz * done, tight: 1 }); else out.push({ x: a.x - ux * .5, z: a.z - uz * .5, tight: 1 }, { x: a.x + ux * .3, z: a.z + uz * .3, tight: 1 }); out.push({ x: b.x, z: b.z, ride: e.v, tight: 1 }, { x: b.x + ux * .7, z: b.z + uz * .7, tight: 1 }); k = end; continue; }
      const g = gates.find(g => dir > 0 ? Math.abs(k - g.i) < 3 && k >= g.i - 2 && k <= g.i + 1 : k <= g.i + 1 && k >= g.i - 2); if (g) { if (k === i) { out.push({ x: p.x, z: p.z }); continue; } if (out.gate !== g) { out.gate = g; const L = g.row.slice().sort((a, b) => (a.last || 0) - (b.last || 0) + (rnd() - .5) * 3), q = L[0]; q.last = this.t; const s = Math.sin(q.way) * dir, c = -Math.cos(q.way) * dir, at = (u, o) => ({ x: q.at.x + s * u, z: q.at.z + c * u, tight: 1, ...o }); const card = dir < 0 || q.fgc; out.push(at(-1.75, card ? {} : { opens: q }), at(-1.05, card ? { tap: q } : {}), at(1.75)); } continue; }
      const not = stairs.find(q => k >= q.lo - 1 && k <= q.hi + 1), o = k === i || !k || k === n - 1 ? 0 : not ? -not.side * .34 : lane * dir; out.push({ x: p.x - p.w * o, z: p.z + p.u * o }); }
    return out;
  }
  /** Somebody set out on R at step i; what happens at the end depends on where it leads. */
  send(R, dir, i) {
    const S = this.S, r = this.r, L = this.lay(R), p0 = L.P[i], pts = this.trail(R, dir, i); if (pts.length < 2) return null; let spot = -1, end = q => { q.gone = 1; };
    if (R.y0 !== undefined) { const z = dir > 0 ? R.zones[2] : R.zones[0], on = S.routes.filter(q => q.zones.includes(z)), next = on[Math.floor(rnd() * on.length)], last = pts.at(-1); if (next) { const M = this.lay(next), g = M.gates[0]?.i ?? M.P.length; let k = 0, bd = 1e9; M.P.forEach((q, j) => { const d = Math.hypot(q.x - last.x, q.z - last.z) + (j >= g ? 50 : 0); if (d < bd) { bd = d; k = j; } }); const back = rnd() < .5 ? 1 : -1; pts.push(...this.trail(next, back, k)); if (back > 0) this.beyond(pts); else ({ spot, end } = this.wait(next, pts)); } }
    else if (dir > 0) this.beyond(pts); else ({ spot, end } = this.wait(R, pts));
    const a = pts.shift(), p = r.make({ id: r.P.who(a.x, a.z), x: a.x, z: a.z, y: p0.y, yaw: Math.atan2(pts[0].x - a.x, a.z - pts[0].z), mode: 'stand', how: 'metro' }); if (!p) return null; if (spot >= 0) r.used.add('p' + spot); p.go2 = { pts, i: 0, sp: 1.1 + rnd() * .45, flow: 1, then: end }; return p;
  }
  /** The last steps are up on the pavement, out of the light of the stairs. */
  beyond(pts) { const a = pts.at(-2), b = pts.at(-1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; pts.push({ x: b.x + (b.x - a.x) / l * 6, z: b.z + (b.z - a.z) / l * 6 }); }
  /** A free place on the platform that a route comes from. */
  wait(R, pts) { const S = this.S, r = this.r, L = S.spots.map((s, i) => [s, i]).filter(([s, i]) => !s.hall && !r.used.has('p' + i) && (s.zone ? s.zone === R.zones[0] : true) && s.side === R.side), t = L[Math.floor(rnd() * L.length)]; if (!t) return { spot: -1, end: q => { q.go2 = null; q.what = 'wait'; q.since = r.t; } }; pts.push({ x: t[0].x, z: t[0].z }); return { spot: t[1], end: q => { q.go2 = null; q.what = 'wait'; q.since = r.t; q.turn = r.track(t[0]); } }; }
  /** The way out for one who has left a train at o. */
  from(o) { const S = this.S; let b = null, bd = 1e9; for (const R of S.routes) { const d = Math.hypot(R.pts[0].x - o.x, R.pts[0].z - o.z) + rnd() * 12; if (d < bd) { bd = d; b = R; } } if (!b) return [{ x: o.x, z: o.z }]; const pts = this.trail(b, 1, 0); this.beyond(pts); return pts; }
  /** Tries once to put somebody under way near her. all: she has just been set down here, nothing has been seen yet. */
  one(all) {
    const S = this.S, Fl = S.floors, me = this.r.F.pos, now = Fl.now, near = now && Fl.round(now, 2), L = [...S.routes, ...(S.routes2 || [])].filter(R => !near || R.zones.some(z => near.has(z))), here = L.filter(R => R.zones.includes(now)), from = here.length && rnd() < .8 ? here : L, R = from[Math.floor(rnd() * from.length)]; if (!R) return null;
    const { P } = this.lay(R), i = 1 + Math.floor(rnd() * (P.length - 2)), p = P[i], d = Math.hypot(p.x - me.x, p.z - me.z); if (!p || d < 3 || d > 48 || Math.abs(p.y - this.r.F.y) > 9 || !all && (d < 7 || this.seen(p.x, p.y, p.z))) return null; if (this.r.mine.some(q => Math.hypot(q.x - p.x, q.z - p.z) < .9 && Math.abs(q.true - p.y) < 1.5)) return null;
    const to = P[Math.min(P.length - 1, i + 3)], back = P[Math.max(0, i - 3)], closer = Math.hypot(to.x - me.x, to.z - me.z) < Math.hypot(back.x - me.x, back.z - me.z) ? 1 : -1; return this.send(R, R.leave ? 1 : rnd() < .72 ? closer : -closer, i);
  }
  /** Somebody at a ticket machine, if one is free and out of her sight. */
  buyer(all) { const r = this.r, S = this.S, now = S.floors.now, near = now && S.floors.round(now, 3), L = S.spots.map((s, i) => [s, i]).filter(([s, i]) => s.buy && !r.used.has('p' + i) && (!near || near.has(s.zone))), n = r.mine.filter(p => p.what === 'buy').length; if (!L.length || n >= Math.max(1, Math.round(2.6 * r.full)) || r.mine.length >= MAX) return; const [s, i] = L[Math.floor(rnd() * L.length)]; if (!all && this.seen(s.x, s.y, s.z)) return; const p = r.stand(s, false); if (p) { r.used.add('p' + i); p.stay = 14 + rnd() * 40; p.at2 = i; } }
  /** The ticket is bought: on through the gates. */
  on(p) { const S = this.S; let b = null, bd = 9; for (const R of S.routes) { if (R.leave) continue; const { P, gates } = this.lay(R), g = gates[0]?.i; if (g === undefined) continue; for (let k = g + 1; k < P.length; k++) { const d = Math.hypot(P[k].x - p.x, P[k].z - p.z); if (Math.abs(P[k].y - p.true) < 1 && d < bd) { bd = d; b = [R, k]; } } } if (!b) { p.stay = 30; return; } const pts = this.trail(b[0], -1, Math.max(b[1], this.lay(b[0]).gates[0].i + 2)), { spot, end } = this.wait(b[0], pts); this.r.used.delete('p' + p.at2); if (spot >= 0) this.r.used.add('p' + spot); p.what = ''; p.R = p.s0.R = null; p.go2 = { pts, i: 0, sp: 1.2, flow: 1, then: end }; }
  get many() { let n = 0; for (const p of this.r.mine) if (p.go2?.flow) n++; return n; }
  start(all) { if (!this.S?.routes?.length) return; this.buyer(all); this.buyer(all); const n = Math.round(NEAR * this.r.full); for (let i = 0, k = this.many; i < 60 && k < n; i++) if (this.one(all)) k++; }
  step(dt) {
    this.t += dt; const r = this.r, S = this.S; if (!S?.routes?.length || !r.F.floor) return; const me = r.F.pos;
    for (const p of r.mine) { if (!p.go2?.flow) continue; const d = Math.hypot(p.x - me.x, p.z - me.z); if ((p.look2 = (p.look2 ?? rnd()) - dt) > 0) continue; p.look2 = .5; const comes = d < (p.was2 ?? 99) - .1; p.was2 = d; if (comes && d < 40 || d < 6 || this.seen(p.x, p.true, p.z)) p.off = 0; else if ((p.off = (p.off || 0) + .5) > (d > 50 ? .4 : 3.5)) p.gone = 1; }
    for (const p of r.mine) if (p.what === 'buy' && !p.go2 && (p.stay -= dt) < 0) this.on(p); if ((this.shop = (this.shop || 0) - dt) < 0) { this.shop = 1.5; this.buyer(false); }
    if ((this.next = (this.next || 0) - dt) > 0) return; this.next = .3; if (r.mine.length < r.most && this.many < Math.round(NEAR * r.full)) this.one(false);
  }
}
