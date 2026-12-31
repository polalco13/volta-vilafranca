import * as THREE from 'three';
import { clamp } from '../data.js';

const HARD = /metro_entrada|terrassa|bike|patinet|boat|bus_|tram/, GLOW = /glow/, BALLS = [.27, .65, 1.05, 1.42], LOW = [.24, .6, .92], EYES = [.55, .75, .95, 1.2, 1.5, 1.8, 2.12], KNEE = [.42];
const tallOf = q => Array.isArray(q.scale) ? q.scale[1] : q.scale ?? 1;
const glazed = new Map(), CAR = /^(car_|white_van|van_|taxi)/;
/** A car's shape with its panes, which the pigeon's leaves out: nobody steps through a windscreen. */
function shapeOf(solid, f, s) {
  if (!CAR.test(f.id)) return s; const key = f.a.c || f.a, had = glazed.get(key); if (had) return had.shape || null;
  const root = f.a.root, inv = new THREE.Matrix4(); if (root) { root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert(); }
  solid.make(glazed, key, () => f.a.meshes.filter(m => !GLOW.test(m.material.name) && !m.material.userData.noShadow || /clear/.test(m.material.name)).map(m => [m.geometry, m.joint ? inv.clone().multiply(m.joint.matrixWorld) : null]), {}); return null;
}
/** Asks for the shapes round a place, so that they are there when a key is pressed. */
export function warm(solid, x, z, r) { for (const c of solid.copies(x, z, r)) shapeOf(solid, c.f, c.s); }

export class Look {
  /** G: window.LDN. Everything within r metres of x, z. */
  constructor(G, x, z, r = 4) {
    const S = this.S = G.streets, solid = this.solid = G.pigeon.solid, L = this.things = []; this.x = x; this.z = z;
    for (const c of solid.copies(x, z, r)) {
      const hard = c.traffic || HARD.test(c.what), shape = hard ? c.s : shapeOf(solid, c.f, c.s); if (!shape) continue;
      const tall = tallOf(c.q); L.push({ q: c.q, id: c.what, shape, hard, x: c.q.x, z: c.q.z, y: c.y, k: c.k, tall, c: Math.cos(c.q.yaw), s: Math.sin(c.q.yaw), top: c.y + shape.y1 * tall });
    }
    const own = (px, pz, m) => L.find(t => !t.hard && this.within(t, px, pz, m)); this.walls = []; this.posts = []; this.boxes = [];
    for (const i of S.solid.near(x, z, r)) { const w = S.side(i), t = own((w[0] + w[2]) / 2, (w[1] + w[3]) / 2, .35); if (!t || !this.within(t, w[0], w[1], .35) || !this.within(t, w[2], w[3], .35)) this.walls.push(w); }
    for (const q of S.posts.near(x, z, r)) if (!own(q[0], q[1], .25)) this.posts.push(q);
    this.folk = G.traffic.people.p.filter(q => !q.gone && Math.hypot(q.x - x, q.z - z) < r);
    for (const q of S.parking?.boxes.near(x, z, r) || []) if (!L.some(t => CAR.test(t.id) && Math.hypot(t.x - q[0], t.z - q[1]) < .6 || /moto/.test(t.id) && Math.hypot(t.x - q[0], t.z - q[1]) < q[4] + .6)) this.boxes.push(q);
  }
  local(t, x, z) { const dx = (x - t.x) / t.k, dz = (z - t.z) / t.k; return [dx * t.c + dz * t.s, -dx * t.s + dz * t.c]; }
  within(t, x, z, m) { const [u, v] = this.local(t, x, z), s = t.shape, k = m / t.k; return u > s.x0 - k && u < s.x1 + k && v > s.z0 - k && v < s.z1 + k; }
  /** How deep a circle is in what has no height: 0 outside. Pushes p out when asked to. */
  shut(p, r, push) {
    let deep = 0; const out = (nx, nz, d) => { deep = Math.max(deep, d); if (push) { p.x += nx * d; p.z += nz * d; } };
    for (const w of this.walls) { const dx = w[2] - w[0], dz = w[3] - w[1], l = dx * dx + dz * dz; if (l < 1e-6) continue; const u = clamp(((p.x - w[0]) * dx + (p.z - w[1]) * dz) / l, 0, 1), qx = p.x - w[0] - dx * u, qz = p.z - w[1] - dz * u, d = Math.hypot(qx, qz); if (d < r) out(qx / (d || 1), qz / (d || 1), r - d); }
    for (const q of this.posts) { const dx = p.x - q[0], dz = p.z - q[1], d = Math.hypot(dx, dz), m = r + q[2]; if (d < m) out(dx / (d || 1), dz / (d || 1), m - d); }
    for (const q of this.boxes) { const dx = p.x - q[0], dz = p.z - q[1], u = dx * q[2] + dz * q[3], v = dz * q[2] - dx * q[3], a = q[4] + r - Math.abs(u), b = q[5] + r - Math.abs(v); if (a > 0 && b > 0) { if (a < b) out(q[2] * Math.sign(u), q[3] * Math.sign(u), a); else out(-q[3] * Math.sign(v), q[2] * Math.sign(v), b); } }
    return deep;
  }
  /** Does a straight way cross a wall that has no height? */
  crosses(a, b) { const s = (p, q, r, t, x, z) => (r - p) * (z - q) - (t - q) * (x - p); return this.walls.some(w => s(a.x, a.z, b.x, b.z, w[0], w[1]) * s(a.x, a.z, b.x, b.z, w[2], w[3]) < 0 && s(...w, a.x, a.z) * s(...w, b.x, b.z) < 0); }
  /** The highest thing not above y: { y, s: 1 level .. 0 upright }. Slats and gaps narrower than a foot do not count. */
  down(x, y, z, foot = .05) {
    const o = { y: this.S.height(x, z), s: 1, ground: true }; if (this.shut({ x, z }, .03)) return { y: 99, s: 0 };
    for (const t of this.things) { if (!this.within(t, x, z, foot)) continue; if (t.hard) return { y: 99, s: 0 }; for (const [a, b] of foot ? [[0, 0], [foot, foot], [-foot, foot], [foot, -foot], [-foot, -foot]] : [[0, 0]]) { const [u, v] = this.local(t, x + a, z + b), l = { y: (o.y - t.y) / t.tall, s: 1 }; if (t.shape.floor(u, v, (y - t.y) / t.tall, l)) { o.y = t.y + l.y * t.tall; o.s = l.s; o.ground = false; } } }
    return o;
  }
  /** What she runs into first, between her knees and her raised hand: { d, nx, nz, hard }. */
  front(p, dx, dz, far, low) {
    let o = null, d = far; const e = { x: p.x + dx * far, z: p.z + dz * far };
    for (const t of this.things) for (const h of low ? KNEE : EYES) for (const a of [0, .1, -.1]) {
      const x = p.x - dz * a, z = p.z + dx * a, [u, v] = this.local(t, x, z), ex = (dx * t.c + dz * t.s) / t.k, ez = (-dx * t.s + dz * t.c) / t.k, l = Math.hypot(ex, ez), m = { t: d * l }; if (!t.shape.ray(u, (p.y + h - t.y) / t.tall, v, ex / l, 0, ez / l, m) || Math.abs(m.y) > .65) continue;
      const nx = m.x * t.c - m.z * t.s, nz = m.x * t.s + m.z * t.c, n = Math.hypot(nx, nz); d = m.t / l; o = { d, nx: nx / n, nz: nz / n, hard: t.hard };
    }
    const to = { x: p.x + dx * d, z: p.z + dz * d }; if (o && this.crosses(p, to)) o.hard = true; return o || (this.crosses(p, e) ? { d, nx: -dx, nz: -dz, hard: true } : null);
  }
  /** Does a ball touch a thing? */
  touch(x, y, z, r) {
    for (const t of this.things) { if (!this.within(t, x, z, r) || y - r > t.top) continue; const [u, v] = this.local(t, x, z), o = { d: 0 }; if (t.shape.push({ x: u, y: (y - t.y) / t.tall, z: v }, r / t.k, o) && o.d * t.k > .03) return true; } return false;
  }
  /** Is what lies under a place as wide as she stands? Not the bar of a bicycle rack. */
  broad(p, dx, dz) { return [.11, -.11].every(a => this.down(p.x - dz * a, p.y + .1, p.z + dx * a, 0).y > p.y - .15); }
  someone(x, z, r) { return this.folk.some(q => Math.hypot(q.x - x, q.z - z) < r); }
  /** Is there room for her to stand with her feet there? */
  fits(x, y, z) { return !this.someone(x, z, .5) && !this.shut({ x, z }, .28) && !this.solid.water(x, z) && !BALLS.some(h => this.touch(x, y + h, z, .24)); }
  /** The same along a curve, at(0..1), with her legs drawn up. */
  along(at) { let a = at(0); for (let i = 1; i <= 14; i++) { const p = at(i / 14); if (this.crosses(a, p) || this.shut(p, .2) || this.someone(p.x, p.z, .85) || [.45, .8].some(h => this.touch(p.x, p.y + h, p.z, .18))) return false; a = p; } return true; }
  /** Does she get through from one place to another, drawn up small? */
  clear(a, b) {
    if (this.crosses(a, b)) return false; const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / .12));
    for (let i = 0; i <= n; i++) { const k = i / n, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k; if (this.shut({ x, z }, .2) || this.someone(x, z, .36) || LOW.some(h => this.touch(x, y + h, z, .2))) return false; } return true;
  }
}

export class Top {
  constructor(G, at, room) { this.G = G; this.o = at; this.room = room; this.at = 0; this.q = { top: 60 }; this.look = null; }
  /** Looks again when she has moved on, and now and then in case a car has gone. */
  see(x, z, dt = 0) { const L = this.look; this.t = (this.t || 0) + dt; if (!L || this.t > .5 || Math.hypot(L.x - x, L.z - z) > .8) { this.t = 0; this.look = new Look(this.G, x, z, 3); } return this.look; }
  height(x, z, y) { const o = this.o, X = o.x + x, Z = o.z + z, h = this.see(X, Z).down(X, o.y + y + .4, Z, .08).y; return h > 90 ? null : h - o.y; }
  piece() { return this.q; }
  sound(x, z, y) { return this.o.y + y > this.G.streets.height(this.o.x + x, this.o.z + z) + .2 ? 'metal' : 'stone'; }
  resolve(l, r, y) {
    const o = this.o, p = { x: o.x + l.x, z: o.z + l.z }, L = this.see(p.x, p.z), Y = o.y + y; let hit = L.shut(p, .26, true) > 0;
    for (const t of L.things) for (const h of [.62, 1, 1.4]) { if (Y + h - .2 > t.top || !L.within(t, p.x, p.z, .24)) continue; const [u, v] = L.local(t, p.x, p.z), q = { x: u, y: (Y + h - t.y) / t.tall, z: v }, m = { d: 0 }; if (!t.shape.push(q, .22 / t.k, m) || Math.abs(m.y) > .7) continue; p.x = t.x + (q.x * t.c - q.z * t.s) * t.k; p.z = t.z + (q.x * t.s + q.z * t.c) * t.k; hit = true; }
    l.x = p.x - o.x; l.z = p.z - o.z; return hit;
  }
}
