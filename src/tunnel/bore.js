
export const SIZE = { half: 3.3, wall: .3, clear: 4.1, lid: .45, spare: .2, level: 4, round: 6, rail: .95, step: 2 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/** Points [x, z] a step apart along a line whose corners are cut twice. */
function even(line, step) {
  let p = line.filter((q, i) => !i || Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]) > .5);
  for (let n = 0; n < 3; n++) p = [p[0], ...p.slice(1).flatMap((b, i) => { const a = p[i], m = k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; return [m(.25), m(.75)]; }), p.at(-1)];
  const far = [0]; for (let i = 1; i < p.length; i++) far.push(far[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const long = far.at(-1), n = Math.round(long / step), out = []; for (let i = 0, k = 0; i <= n; i++) { const s = long * i / n; while (k < p.length - 2 && far[k + 1] < s) k++; const t = (s - far[k]) / (far[k + 1] - far[k] || 1); out.push([p[k][0] + (p[k + 1][0] - p[k][0]) * t, p[k][1] + (p[k + 1][1] - p[k][1]) * t]); }
  return { p: out, step: long / n, long };
}
const lengthOf = l => l.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - l[i][0], q[1] - l[i][1]), 0);
/** The line without its first a and last b metres. */
function trim(line, a, b) {
  const cut = (l, m) => { l = l.map(q => [...q]); while (m > 0 && l.length > 2) { const d = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]); if (d > m) break; m -= d; l.shift(); } const d = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) || 1, k = Math.min(1, Math.max(0, m) / d); l[0] = [l[0][0] + (l[1][0] - l[0][0]) * k, l[0][1] + (l[1][1] - l[0][1]) * k]; return l; };
  return cut(cut(line, a).reverse(), b).reverse();
}
export class Bore {
  /** o: an entry of BORES; down, way, up: lines [[x, z], ...] of the street before it, of itself and of the street behind it, in the direction of traffic; ground(x, z): the height of the land. */
  constructor(o, down, way, up, ground) {
    this.id = o.id; this.name = o.name; this.ground = ground; const all = [...down, ...way, ...up], long = lengthOf(all); this.before = trim(all, 0, long - o.start); this.after = trim(all, long - o.stop, 0); const E = even(trim(all, o.start, o.stop), SIZE.step); this.p = E.p; this.step = E.step; this.long = E.long; const n = this.p.length;
    this.a = lengthOf(down) - o.start + o.early; this.b = this.long - (lengthOf(up) - o.stop) - o.late;
    this.d = this.p.map((q, i) => { const a = this.p[Math.max(0, i - 1)], b = this.p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    this.road = this.#lay();
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of this.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } this.box = [x0 - 6, z0 - 6, x1 + 6, z1 + 6];
  }
  #lay() {
    const n = this.p.length, out = 8, land = Array.from({ length: n + 2 * out }, (_, i) => this.ground(...this.along((i - out) * this.step))), first = out + Math.round(SIZE.level / this.step), last = n - 1 + out - Math.round(SIZE.level / this.step), top = land.map((_, i) => { const s = (i - out) * this.step; if (s < this.a - this.step || s > this.b + this.step) return Infinity; return Math.min(...[-1, -.5, 0, .5, 1].map(k => this.ground(...this.at(s, k * (SIZE.half + SIZE.wall))))) - SIZE.clear - SIZE.lid - SIZE.spare; });
    let h = land.slice();
    const supports = [first];
    for (let i = first + 1; i <= last; i++) {
      if (i !== last && !Number.isFinite(top[i])) continue;
      if (i !== last) h[i] = top[i];
      while (supports.length > 1) {
        const a = supports.at(-2), b = supports.at(-1);
        if ((h[b] - h[a]) * (i - b) < (h[i] - h[b]) * (b - a)) break;
        supports.pop();
      }
      supports.push(i);
    }
    for (let k = 1; k < supports.length; k++) {
      const a = supports[k - 1], b = supports[k], slope = (h[b] - h[a]) / (b - a);
      for (let i = a + 1; i < b; i++) h[i] = h[a] + slope * (i - a);
    }
    for (let r = 0; r < SIZE.round; r++) h = h.map((v, i, a) => i && i < a.length - 1 ? (a[i - 1] + 2 * v + a[i + 1]) / 4 : v);
    return h.slice(out, out + n);
  }
  /** As at(), but straight on beyond both ends. */
  along(s) { const e = s < 0 ? 0 : s > this.long ? this.long : s, [x, z] = this.at(e), [dx, dz] = this.d[e === this.long ? this.d.length - 1 : 0]; return [x + dx * (s - e), z + dz * (s - e)]; }
  /** The place s metres along and off metres to the right. */
  at(s, off = 0) { const u = clamp(s / this.step, 0, this.p.length - 1), i = Math.min(this.p.length - 2, Math.floor(u)), t = u - i, m = k => this.p[i][k] + (this.p[i + 1][k] - this.p[i][k]) * t, dx = this.d[i][0] + (this.d[i + 1][0] - this.d[i][0]) * t, dz = this.d[i][1] + (this.d[i + 1][1] - this.d[i][1]) * t; return [m(0) - dz * off, m(1) + dx * off]; }
  /** Its bearing there, as a yaw. */
  yaw(s) { const [dx, dz] = this.d[clamp(Math.round(s / this.step), 0, this.d.length - 1)]; return Math.atan2(dx, -dz); }
  /** Where x, z lies: { s, off }, or null if that is not on or near the line. s runs on before 0 and past the end. */
  find(x, z, reach = SIZE.half + 2) {
    const [x0, z0, x1, z1] = this.box; if (x < x0 - 12 || z < z0 - 12 || x > x1 + 12 || z > z1 + 12) return null; let s = 0, cross = 0, len2 = 1, bd = Infinity; const P = this.p, n = P.length;
    for (let i = 0; i < n - 1; i++) { const [ax, az] = P[i], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, L = dx * dx + dz * dz; let t = ((x - ax) * dx + (z - az) * dz) / L; if (i) t = Math.max(0, t); if (i < n - 2) t = Math.min(1, t); const ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez; if (d < bd) { bd = d; s = (i + t) * this.step; cross = dx * ez - dz * ex; len2 = L; } }
    const off = cross / Math.sqrt(len2); return Math.abs(off) <= reach ? { s, off } : null;
  }
  /** Height of the road s metres along. */
  floor(s) { const u = clamp(s / this.step, 0, this.road.length - 1), i = Math.min(this.road.length - 2, Math.floor(u)); return this.road[i] + (this.road[i + 1] - this.road[i]) * (u - i); }
  /** The same off metres to the right: level, but at both ends as the street lies there. */
  height(s, off) { const e = Math.min(s, this.long - s) / 6; if (e >= 1) return this.floor(s); const k = 1 - Math.max(0, e), u = clamp(s, 0, this.long); return this.floor(s) + (this.ground(...this.at(u, off)) - this.floor(s)) * k * k * (3 - 2 * k); }
  slope(s, r = 1.4) { return (this.floor(s + r) - this.floor(s - r)) / (2 * r); }
  roofed(s) { return s > this.a && s < this.b; }
  /** All s where something is built: the steps of the line from a to b, with a and b themselves. */
  steps(a, b) { const L = [a]; for (let i = Math.ceil(a / this.step + .01); i * this.step < b - .01; i++) L.push(i * this.step); L.push(b); return L; }
  /** The open cuttings as four-cornered pieces of the map, edge to edge: [[x, z] x 4]. */
  holes(off = SIZE.half + SIZE.wall) { return [[0, this.a], [this.b, this.long]].flatMap(([a, b]) => { const L = this.steps(a, b); return L.slice(1).map((s, i) => [this.at(L[i], -off), this.at(L[i], off), this.at(s, off), this.at(s, -off)]); }); }
  /** Both side walls as [x, z, x, z], from a to b, off metres from the middle. */
  sides(off, a = 0, b = this.long) { const L = this.steps(a, b); return [-off, off].flatMap(k => L.slice(1).map((s, i) => [...this.at(L[i], k), ...this.at(s, k)])); }
}
