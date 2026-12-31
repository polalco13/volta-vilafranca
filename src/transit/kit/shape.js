// Puts the shapes of one room together, in the frame of its station: metres, y up, -z north before the station is turned. Everything ends up in one mesh.
import * as THREE from 'three';
export { breath } from './breath.js';
import { surface } from './surface.js';
const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3(), W = new THREE.Vector3();

export class Shape {
  constructor() { this.q = []; this.a = []; this.way = null; this.p = []; this.n = []; this.u = []; this.f = []; this.k = []; this.t = []; this.i = []; this.tint = [1, 1, 1]; this.m = null; }
  /** Everything put in while fn runs is moved to x, y, z and turned by yaw (like a compass). */
  at(x, y, z, yaw, fn) { const was = this.m, m = new THREE.Matrix4().makeRotationY(-yaw).setPosition(x, y, z); this.m = was ? was.clone().multiply(m) : m; fn(this); this.m = was; return this; }
  dye(c, fn) { const was = this.tint; this.tint = Array.isArray(c) ? c : [c, c, c]; fn(this); this.tint = was; return this; }
  /** Everything put in while fn runs lies along a way: -z is forwards on it, x to its right. */
  along(way, fn) { const was = this.way; this.way = way; fn(this); this.way = was; return this; }
  point(P, n, u, v, f, k) { const w = this.way; if (w) { let x, y, z, a, b, c; if (this.m) { A.set(...P).applyMatrix4(this.m); W.set(...n).transformDirection(this.m); x = A.x; y = A.y; z = A.z; a = W.x; b = W.y; c = W.z; } else { [x, y, z] = P; [a, b, c] = n; } const o = w.at(-z), C = Math.cos(o.yaw), D = Math.sin(o.yaw); const X = w.side(x, -z); this.p.push(o.x + C * X, y, o.z + D * X); this.n.push(C * a - D * c, b, D * a + C * c); this.q.push(x, y, z); this.a.push(o.yaw); this.u.push(u, v); this.f.push(f); this.k.push(k); this.t.push(...this.tint); return this.f.length - 1; }
    this.a.push(0); if (this.m) { A.set(...P).applyMatrix4(this.m); W.set(...n).transformDirection(this.m); this.p.push(A.x, A.y, A.z); this.q.push(A.x, A.y, A.z); this.n.push(W.x, W.y, W.z); } else { this.p.push(...P); this.q.push(...P); this.n.push(...n); } this.u.push(u, v); this.f.push(f); this.k.push(k); this.t.push(...this.tint); return this.f.length - 1; }
  /** Four corners, counter-clockwise from outside. o: k (openness, one number or four), uv: [[u, v] x 4]. */
  quad(a, b, c, d, f, o = {}) {
    A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); N.crossVectors(A, B); if (N.lengthSq() < 1e-12) { W.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); N.crossVectors(W, B); if (N.lengthSq() < 1e-12) N.crossVectors(A, W); } N.normalize(); const n = [N.x, N.y, N.z];
    let U; if (o.uv) U = o.uv; else if (Math.abs(N.y) > .9) U = [a, b, c, d].map(p => [p[0], p[2]]); else { T.set(0, 1, 0).cross(N).normalize(); W.crossVectors(N, T); const t = [T.x, T.y, T.z], w = [W.x, W.y, W.z]; U = [a, b, c, d].map(p => [p[0] * t[0] + p[1] * t[1] + p[2] * t[2], p[0] * w[0] + p[1] * w[1] + p[2] * w[2]]); }
    const w = this.way; if (w && !o.whole) { const Z = p => this.m ? A.set(...p).applyMatrix4(this.m).z : p[2], z = [a, b, c, d].map(Z), lo = Math.min(...z), hi = Math.max(...z); if (hi - lo > .9 && w.bends(-hi, -lo)) { // long pieces follow the bend
        const n = Math.ceil((hi - lo) / (w.piece?.(-hi, -lo) ?? 1.6)), L = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), side = Math.abs(z[1] - z[0]) > Math.abs(z[3] - z[0]), K = Array.isArray(o.k) ? o.k : [o.k ?? 1, o.k ?? 1, o.k ?? 1, o.k ?? 1]; for (let i = 0; i < n; i++) { const s = i / n, t = (i + 1) / n, l = (p, q, t) => p + (q - p) * t; if (side) this.quad(L(a, b, s), L(a, b, t), L(d, c, t), L(d, c, s), f, { whole: 1, uv: [L(U[0], U[1], s), L(U[0], U[1], t), L(U[3], U[2], t), L(U[3], U[2], s)], k: [l(K[0], K[1], s), l(K[0], K[1], t), l(K[3], K[2], t), l(K[3], K[2], s)] }); else this.quad(L(a, d, s), L(b, c, s), L(b, c, t), L(a, d, t), f, { whole: 1, uv: [L(U[0], U[3], s), L(U[1], U[2], s), L(U[1], U[2], t), L(U[0], U[3], t)], k: [l(K[0], K[3], s), l(K[1], K[2], s), l(K[1], K[2], t), l(K[0], K[3], t)] }); } return this; } }
    const k = o.k ?? 1, q = [a, b, c, d].map((p, i) => this.point(p, n, U[i][0], U[i][1], f, Array.isArray(k) ? k[i] : k)); this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); return this;
  }
  /** A box; skip: letters of the sides that nobody sees (x X y Y z Z, small for the low side). */
  box(x0, y0, z0, x1, y1, z1, f, skip = '', o) {
    const s = c => !skip.includes(c); if (s('X')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], f, o); if (s('x')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], f, o); if (s('Y')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], f, o); if (s('y')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], f, o); if (s('Z')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], f, o); if (s('z')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], f, o); return this;
  }
  /** A pane of glass: f its two faces, edge its narrow sides, which are green. */
  pane(x0, y0, z0, x1, y1, z1, f, edge) { const d = [x1 - x0, y1 - y0, z1 - z0], a = d.indexOf(Math.min(...d)), F = ['xX', 'yY', 'zZ'][a], E = 'xXyYzZ'.replace(F, ''); return this.box(x0, y0, z0, x1, y1, z1, f, E).box(x0, y0, z0, x1, y1, z1, edge, F); }
  /** Floor and ceiling and upright walls, each seen from inside. */
  floor(x0, z0, x1, z1, y, f, o) { return this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], f, o); }
  ceil(x0, z0, x1, z1, y, f, o) { return this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], f, o); }
  /** An upright wall from a to b ([x, z]); its face looks to the right hand of whoever walks from a to b. */
  wall(a, b, y0, y1, f, o) { return this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], f, o); }
  /** A round bar from a to b. */
  rod(a, b, r, f, n = 8, r2 = r, caps = false) {
    if (this.way && Math.abs(a[2] - b[2]) > 2 && this.way.bends(-Math.max(a[2], b[2]), -Math.min(a[2], b[2]))) { const m = Math.ceil(Math.abs(a[2] - b[2]) / Math.max(2.5, this.way.piece?.(-Math.max(a[2], b[2]), -Math.min(a[2], b[2])) ?? 0)), L = t => a.map((v, i) => v + (b[i] - v) * t), w = this.way; this.way = { at: s => w.at(s), side: (x, s) => w.side(x, s), bends: () => false }; for (let i = 0; i < m; i++) this.rod(L(i / m), L((i + 1) / m), r, f, n, r, caps && (!i || i === m - 1)); this.way = w; return this; }
    A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = A.length(); A.normalize(); T.set(0, 1, 0); if (Math.abs(A.y) > .9) T.set(1, 0, 0); const X = new THREE.Vector3().crossVectors(T, A).normalize(), Y = new THREE.Vector3().crossVectors(A, X), z = [], e = [];
    for (let i = 0; i <= n; i++) { const g = i / n * Math.PI * 2, c = Math.cos(g), s = Math.sin(g), m = [X.x * c + Y.x * s, X.y * c + Y.y * s, X.z * c + Y.z * s]; z.push(this.point([a[0] + m[0] * r, a[1] + m[1] * r, a[2] + m[2] * r], m, 0, g * r, f, 1)); e.push(this.point([b[0] + m[0] * r2, b[1] + m[1] * r2, b[2] + m[2] * r2], m, L, g * r, f, 1)); }
    for (let i = 0; i < n; i++) this.i.push(z[i], z[i + 1], e[i + 1], z[i], e[i + 1], e[i]); if (caps) for (const [c, s, q] of [[a, -1, r], [b, 1, r2]]) { const d = [A.x * s, A.y * s, A.z * s]; const o = []; for (let i = 0; i <= n; i++) { const g = i / n * Math.PI * 2 * s; o.push(this.point([c[0] + (X.x * Math.cos(g) + Y.x * Math.sin(g)) * q, c[1] + (X.y * Math.cos(g) + Y.y * Math.sin(g)) * q, c[2] + (X.z * Math.cos(g) + Y.z * Math.sin(g)) * q], d, 0, g * q, f, 1)); } for (let i = 1; i < n; i++) this.i.push(o[0], o[i], o[i + 1]); } return this;
  }
  /** A line of points as a bar with round corners. */
  pipe(P, r, f, n = 8) { for (let i = 1; i < P.length; i++) this.rod(P[i - 1], P[i], r, f, n, r, i === 1 || i === P.length - 1); return this; }
  /** A profile [[along the first axis, y], ...] drawn from z0 to z1 (or along x with axis 'x'); seen from the left of its line. */
  sweep(prof, z0, z1, f, o = {}) { const at = o.axis === 'x' ? (u, y, z) => [z, y, u] : (u, y, z) => [u, y, z]; let s = 0; for (let i = 1; i < prof.length; i++) { const [a, ya] = prof[i - 1], [b, yb] = prof[i], l = Math.hypot(b - a, yb - ya), F = Array.isArray(f) ? f[i - 1] : f, uv = [[z0, s], [z1, s], [z1, s + l], [z0, s + l]], q = [at(a, ya, z0), at(a, ya, z1), at(b, yb, z1), at(b, yb, z0)]; if (o.flip) this.quad(q[1], q[0], q[3], q[2], F, { uv: [uv[1], uv[0], uv[3], uv[2]], k: o.k }); else this.quad(...q, F, { uv, k: o.k }); s += l; } return this; }
  get size() { return this.f.length; }
  geometry() {
    const g = new THREE.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); F('position', this.p, 3); F('normal', this.n, 3); F('straight', this.q, 3); F('turn', this.a, 1); F('uv', this.u, 2); g.setAttribute('f', new THREE.BufferAttribute(new Uint8Array(this.f), 1)); g.setAttribute('k', new THREE.BufferAttribute(new Uint8Array(this.k.map(q => Math.max(0, Math.min(255, Math.round(q * 255))))), 1, true)); F('tint', this.t, 3);
    g.setIndex(new THREE.BufferAttribute(this.f.length > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); return g;
  }
  /** The finished mesh with the light of its room (surface.js). */
  mesh(finishes, light) { const m = new THREE.Mesh(this.geometry(), surface(finishes, light)); m.userData.land = null; return m; }
}

const near = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d; };
/** A line on the ground that rooms follow: a platform along its track, a corridor round its corners. at(s) gives { x, z, yaw } s metres from its start. */
export class Way {
  /** P: [[x, z], ...]; s0: the metre of the first point. */
  constructor(P, s0 = 0) { this.P = P; const S = this.S = [s0], Y = []; for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1]; S.push(S[i - 1] + Math.hypot(dx, dz)); const y = Math.atan2(dx, -dz); Y.push(i > 1 ? near(Y[i - 2], y) : y); } this.leg = Y; this.Y = P.map((_, i) => i === 0 ? Y[0] : i === P.length - 1 ? Y[i - 1] : (Y[i - 1] + Y[i]) / 2); this.s0 = s0; this.s1 = S[S.length - 1]; this.swell = null; }
  /** Lets what lies to one side stray from the line, as a platform does whose two tracks are not parallel: nothing moves at x = from, all moves at x = to and beyond by what `by` says: metres to the right at each point of the line. */
  stray(from, to, by) { this.swell = { from, to, by }; return this; }
  drift(s) { const { by } = this.swell, [i, t] = this.find(s), u = Math.max(0, Math.min(1, t)); return by[i] + (by[i + 1] - by[i]) * u; }
  /** How far to the right of the line a thing really lies that is x to its right on the plan. */
  side(x, s) { const q = this.swell; if (!q) return x; const u = Math.max(0, Math.min(1, (x - q.from) / (q.to - q.from))); return u ? x + u * this.drift(s) : x; }
  /** The other way round: its x on the plan, for a thing that really lies X to the right of the line. */
  plan(X, s) { const q = this.swell; if (!q) return X; const by = this.drift(s), u = (X - q.from) / (q.to - q.from + by); return u <= 0 ? X : u >= 1 ? X - by : q.from + u * (q.to - q.from); }
  /** Through the corners given, each rounded off with radius r. */
  static round(C, r = 2) { const P = [C[0]]; for (let i = 1; i < C.length - 1; i++) { const [a, b, c] = [C[i - 1], C[i], C[i + 1]], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v); if (lu < .01 || lv < .01) continue; const g = Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / lu / lv))); if (g > 3.1) { P.push(b); continue; } const t = Math.min(r / Math.tan(g / 2), lu * .48, lv * .48), n = Math.max(3, Math.ceil((Math.PI - g) / .16)), p = [b[0] + u[0] / lu * t, b[1] + u[1] / lu * t], q = [b[0] + v[0] / lv * t, b[1] + v[1] / lv * t]; for (let k = 0; k <= n; k++) { const h = k / n, A = (1 - h) * (1 - h), B = 2 * h * (1 - h), D = h * h; P.push([p[0] * A + b[0] * B + q[0] * D, p[1] * A + b[1] * B + q[1] * D]); } } P.push(C[C.length - 1]); return new Way(P); }
  /** On which piece of the line metre s lies, and how far along it (0..1; less or more beyond the ends of the line). */
  find(s) { const S = this.S, n = S.length - 1; let i = 0; while (i < n - 1 && S[i + 1] < s) i++; return [i, (s - S[i]) / (S[i + 1] - S[i] || 1)]; }
  at(s) { const [i, t] = this.find(s), a = this.P[i], b = this.P[i + 1], u = Math.max(0, Math.min(1, t)); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: this.Y[i] + (this.Y[i + 1] - this.Y[i]) * u }; }
  /** How long the straight pieces between a and b may be so that none strays more than 3 mm from the bend: 1.6 m round a corner, up to 6 m along a platform. */
  piece(a, b) { const key = `${a.toFixed(1)} ${b.toFixed(1)}`, kept = (this.pieces ||= new Map()).get(key); if (kept) return kept; let bend = 1e-6; const n = Math.max(1, Math.ceil(b - a)), d = (b - a) / n; for (let i = 0, y = this.at(a).yaw; i < n; i++) { const q = this.at(a + (i + 1) * d).yaw; bend = Math.max(bend, Math.abs(q - y) / d); y = q; } if (this.swell) for (let s = a; s <= b; s += 2) bend = Math.max(bend, Math.abs(this.drift(s + 4) - 2 * this.drift(s) + this.drift(s - 4)) / 16); const L = Math.max(1.6, Math.min(6, Math.sqrt(.024 / bend))); this.pieces.set(key, L); return L; }
  bends(a, b) { if (this.swell && [.25, .5, .75, 1].some(t => Math.abs(this.drift(a + (b - a) * t) - this.drift(a)) > .01)) return true; const p = this.at(a), q = this.at(b), m = this.at((a + b) / 2); if (Math.abs(p.yaw - q.yaw) > .004 || Math.hypot((p.x + q.x) / 2 - m.x, (p.z + q.z) / 2 - m.z) > .01) return true; /* it may swing out and come back in between */ const S = this.S, L = this.leg; let k = 1; while (k < S.length - 1 && S[k] <= a) k++; for (const y = L[k - 1]; k < L.length && S[k] < b; k++) if (Math.abs(L[k] - y) > .004) return true; return false; }
  /** x to the right of the line, z = -s: the place in the frame of the station. */
  out(x, z) { const o = this.at(-z), X = this.side(x, -z); return [o.x + Math.cos(o.yaw) * X, o.z + Math.sin(o.yaw) * X]; }
}
