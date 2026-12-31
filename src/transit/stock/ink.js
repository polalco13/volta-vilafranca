// Builds the shapes of a train. One vertex is 28 bytes: place, normal, colour, finish, and what moves it (door, gangway, lamp), so that a whole car is one draw.
import * as THREE from 'three';
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, B = v => Math.max(0, Math.min(255, Math.round(v * 255)));
/** Lamps: what a vertex with this number shines with. src/transit/stock/paint.js reads them. */
export const LAMP = { none: 0, strip: 1, head: 2, tail: 3, door: 4, desk: 5, button: 6, both: 7 };
const PLAIN = { c: 0xffffff, ro: .5, me: 0, ao: 1, inside: 0, lamp: 0, leaf: 0, bend: 0, cab: 0 };

export class Ink {
  constructor(uv = false) { this.p = []; this.n = []; this.c = []; this.s = []; this.k = []; this.i = []; this.uv = uv ? [] : null; this.m = 0; this.set(PLAIN); }
  /** The pen: c colour, ro roughness, me metal, ao light that reaches it (inside), inside 0 | 1, lamp, leaf 1..4 (door: left -z, left +z, right -z, right +z), bend -1..1 (front or rear gangway), cab 1: gone while the player sits at the desk */
  set(o) { this.q = { ...(this.q || PLAIN), ...o }; const q = this.q, h = q.c; this.C = [B(Math.sqrt(lin(h >> 16))), B(Math.sqrt(lin(h >> 8 & 255))), B(Math.sqrt(lin(h & 255))), B(q.ao)]; this.S = [B(q.ro), B(q.me), q.inside * 255, 0]; this.K = [q.lamp * 20, q.leaf * 40, 0, q.cab * 255]; return this; }
  fresh(o = {}) { this.q = null; return this.set({ ...PLAIN, ...o }); }
  /** All that fn draws is turned by yaw and pitch and set down at `at`. */
  placed(at, yaw, pitch, fn) { const was = this.M; this.M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).setPosition(...at); fn(); this.M = was; return this; }
  v(x, y, z, nx, ny, nz, u, w) { if (this.M) { const e = this.M.elements, a = x, b = y, c = z, p = nx, q = ny, r = nz; x = e[0] * a + e[4] * b + e[8] * c + e[12]; y = e[1] * a + e[5] * b + e[9] * c + e[13]; z = e[2] * a + e[6] * b + e[10] * c + e[14]; nx = e[0] * p + e[4] * q + e[8] * r; ny = e[1] * p + e[5] * q + e[9] * r; nz = e[2] * p + e[6] * q + e[10] * r; } this.p.push(x, y, z); const l = 127 / (Math.hypot(nx, ny, nz) || 1); this.n.push(nx * l, ny * l, nz * l, 0); this.c.push(...this.C); this.s.push(...this.S); this.k.push(this.K[0], this.K[1], Math.round(127.5 + this.q.bend * 127), this.K[3]); if (this.uv) this.uv.push(u || 0, w || 0); return this.m++; }
  tri(a, b, c) { this.i.push(a, b, c); }
  /** Four corners, anticlockwise from outside; n: one normal, or four, or none (flat); t: [u0, v0, u1, v1] */
  quad(a, b, c, d, n, t) {
    if (!n) { const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; if (!(n[0] || n[1] || n[2])) { const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; n = [e[1] * y[2] - e[2] * y[1], e[2] * y[0] - e[0] * y[2], e[0] * y[1] - e[1] * y[0]]; } }
    const N = Array.isArray(n[0]) ? n : [n, n, n, n], T = t ? [[t[0], t[1]], [t[2], t[1]], [t[2], t[3]], [t[0], t[3]]] : [[], [], [], []], i = [a, b, c, d].map((p, j) => this.v(...p, ...N[j], ...T[j])); this.i.push(i[0], i[1], i[2], i[0], i[2], i[3]); return this;
  }
  /** Box by its corners; skip: faces nobody sees, out of 'x X y Y z Z' (capital: the far side) */
  box(x0, y0, z0, x1, y1, z1, skip = '') {
    const s = f => !skip.includes(f);
    if (s('X')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]); if (s('x')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    if (s('Y')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]); if (s('y')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
    if (s('Z')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); if (s('z')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]); return this;
  }
  /** Surface through f(i / nu, j / nv) = [x, y, z], seen from the side where u goes right and v goes up. */
  grid(f, nu, nv, flip = false, t = null) {
    const P = [], e = 1e-3, at = (u, v) => f(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v), a = at(u - e, v), b = at(u + e, v), c = at(u, v - e), d = at(u, v + e), x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], s = flip ? -1 : 1; P.push(this.v(...p, (x[1] * y[2] - x[2] * y[1]) * s, (x[2] * y[0] - x[0] * y[2]) * s, (x[0] * y[1] - x[1] * y[0]) * s, ...(t ? [t[0] + (t[2] - t[0]) * u, t[1] + (t[3] - t[1]) * v] : []))); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = P[j * (nu + 1) + i], b = a + 1, c = a + nu + 1, d = c + 1; flip ? this.i.push(a, d, b, a, c, d) : this.i.push(a, b, d, a, d, c); } return this;
  }
  /** Round bar along points, with its corners rounded off by r2. */
  bar(pts, r, seg = 8, r2 = 0, caps = false) {
    let L = pts; if (r2 && pts.length > 2) { L = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), m = (p, q, l) => { const k = Math.min(.48, l / d(p, q)); return p.map((v, j) => v + (q[j] - v) * k); }, A = m(b, a, r2), C = m(b, c, r2); for (let k = 0; k <= 5; k++) { const t = k / 5; L.push(b.map((v, j) => A[j] * (1 - t) ** 2 + 2 * v * t * (1 - t) + C[j] * t * t)); } } L.push(pts.at(-1)); }
    let U = null; const R = [], T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(); for (let i = 0; i < L.length; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (!U) { U = new THREE.Vector3(Math.abs(T.y) > .9 ? 1 : 0, Math.abs(T.y) > .9 ? 0 : 1, 0); } X.crossVectors(U, T).normalize(); Y.crossVectors(T, X); U.copy(Y); const w = []; for (let k = 0; k <= seg; k++) { const h = k / seg * Math.PI * 2, c = Math.cos(h), s = Math.sin(h), n = [X.x * c + Y.x * s, X.y * c + Y.y * s, X.z * c + Y.z * s]; w.push(this.v(L[i][0] + n[0] * r, L[i][1] + n[1] * r, L[i][2] + n[2] * r, ...n)); } R.push(w); }
    for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < seg; k++) { const a = R[i][k], b = R[i][k + 1], c = R[i + 1][k], d = R[i + 1][k + 1]; this.i.push(a, b, d, a, d, c); }
    if (caps) for (const e of [0, L.length - 1]) { const o = L[e], q = L[e ? e - 1 : 1], n = [o[0] - q[0], o[1] - q[1], o[2] - q[2]], c = this.v(...o, ...n), w = R[e].slice(0, seg).map(j => this.v(this.p[j * 3], this.p[j * 3 + 1], this.p[j * 3 + 2], ...n)); for (let k = 0; k < seg; k++) e ? this.i.push(c, w[k], w[(k + 1) % seg]) : this.i.push(c, w[(k + 1) % seg], w[k]); } return this;
  }
  /** Solid of revolution about an axis through c: pts [radius, along]; axis 'x' | 'y' | 'z' */
  turn(pts, c, axis = 'y', seg = 16) {
    { let s = 0; for (let i = 0; i < pts.length - 1; i++) s += (pts[i][0] + pts[i + 1][0]) * (pts[i + 1][1] - pts[i][1]); if (s < 0) pts = pts.slice().reverse(); } // whichever way it was written, its outside is outside
    const at = (r, h, a) => { const s = Math.sin(a) * r, k = Math.cos(a) * r; return axis === 'y' ? [c[0] + s, c[1] + h, c[2] + k] : axis === 'x' ? [c[0] + h, c[1] + k, c[2] + s] : [c[0] + k, c[1] + s, c[2] + h]; };
    for (let j = 0; j < pts.length - 1; j++) { const [r0, h0] = pts[j], [r1, h1] = pts[j + 1], nr = h1 - h0, nh = r0 - r1, o = at(0, 0, 0), row = []; if (!nr && !nh) continue; for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, n = at(nr, nh, a).map((v, i) => v - o[i]); row.push([this.v(...at(r0, h0, a), ...n), this.v(...at(r1, h1, a), ...n)]); } for (let k = 0; k < seg; k++) { const [a, d] = row[k], [b, e] = row[k + 1]; this.i.push(a, b, e, a, e, d); } } return this;
  }
  /** The same again on the other side of x = 0 (doors change sides with it). from: first vertex and index to copy */
  mark() { return [this.m, this.i.length]; }
  mirror([m0, i0]) { const n = this.m - m0, d = this.m - m0; for (let i = m0; i < m0 + n; i++) { this.p.push(-this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]); this.n.push(-this.n[i * 4], this.n[i * 4 + 1], this.n[i * 4 + 2], 0); this.c.push(...this.c.slice(i * 4, i * 4 + 4)); this.s.push(...this.s.slice(i * 4, i * 4 + 4)); const l = this.k[i * 4 + 1]; this.k.push(this.k[i * 4], l ? l > 80 ? l - 80 : l + 80 : 0, this.k[i * 4 + 2], this.k[i * 4 + 3]); if (this.uv) this.uv.push(this.uv[i * 2], this.uv[i * 2 + 1]); this.m++; } for (let i = i0, e = this.i.length; i < e; i += 3) this.i.push(this.i[i] + d, this.i[i + 2] + d, this.i[i + 1] + d); return this; }
  geometry() {
    const g = new THREE.BufferGeometry(), A = (n, a, T, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(new T(a), s, norm)); A('position', this.p, Float32Array, 3); A('normal', this.n, Int8Array, 4, true); A('aC', this.c, Uint8Array, 4, true); A('aS', this.s, Uint8Array, 4, true); A('aK', this.k, Uint8Array, 4, true); if (this.uv) A('uv', this.uv, Float32Array, 2);
    g.setIndex(new THREE.BufferAttribute(this.m > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingSphere(); return g;
  }
}
