// The street network: where you are, what it is called, what is solid, and what surface is under the wheel.
import { hash } from './data.js';
import { KERB } from './ground.js';
import { Grid } from './grid.js';
import { laneHeight } from './passeig/pavement.js';
export { Grid };

const SPARE = 8;

export class Streets {
  constructor(pack, ground) {
    this.names = pack.head.names; this.hoods = pack.head.hoods; this.nodes = pack.get('nodes'); this.pts = pack.lines('edge'); const E = pack.get('edges'), n = this.n = E.length / 8;
    this.a = new Int32Array(n + SPARE); this.b = new Int32Array(n + SPARE); this.name = new Int32Array(n + SPARE); this.rank = new Uint8Array(n + SPARE); this.one = new Uint8Array(n + SPARE); this.w = new Float32Array(n + SPARE); this.nobike = pack.get('nobike'); this.len = new Float32Array(n + SPARE); this.speed = new Uint8Array(n + SPARE); this.adj = Array.from({ length: this.nodes.length / 2 }, () => []); this.grid = new Grid(); this.segs = [];
    for (let e = 0; e < n; e++) { [this.a[e], this.b[e], this.name[e], this.rank[e], this.one[e]] = E.subarray(e * 8, e * 8 + 5); this.w[e] = E[e * 8 + 5] / 10; this.speed[e] = E[e * 8 + 7]; const p = this.pts.of(e); let s = 0; for (let k = 0; k < p.length / 2 - 1; k++) { const x1 = p[k * 2], z1 = p[k * 2 + 1], x2 = p[k * 2 + 2], z2 = p[k * 2 + 3], L = Math.hypot(x2 - x1, z2 - z1); if (L > 1e-3) { this.grid.add(this.segs.length, x1, z1, x2, z2); this.segs.push([e, x1, z1, x2, z2, L, s]); } s += L; } this.len[e] = s; this.adj[this.a[e]].push(e); this.adj[this.b[e]].push(e); }
    const W = pack.lines('walk'), wn = pack.get('walkname'); this.wgrid = new Grid(); this.wsegs = []; for (let i = 0; i < W.n; i++) { const p = W.of(i); for (let k = 0; k < p.length / 2 - 1; k++) { this.wgrid.add(this.wsegs.length, p[k * 2], p[k * 2 + 1], p[k * 2 + 2], p[k * 2 + 3]); this.wsegs.push([wn[i], p[k * 2], p[k * 2 + 1], p[k * 2 + 2], p[k * 2 + 3]]); } }
    this.solid = new Grid(12); this.sw = new Float64Array(400000); this.ns = 0; this.spare = []; this.own = null; /* the cell that is being built: walls and posts put up meanwhile go with it */ this.posts = new Grid(12); this.loose = new Set(); /* walls that belong to no house: a kiosk, the steps of the metro */ this.low = new Set(); this.wallProps = new Map();
    this.wall = (a, b, c, d, loose = false, prop) => {
      const n = this.spare.length ? this.spare.pop() : this.ns++;
      if (prop) { this.wallProps.set(n, prop); (prop.walls ??= []).push(n); }
      loose ? this.loose.add(n) : this.loose.delete(n); loose === 'low' ? this.low.add(n) : this.low.delete(n); this.own?.walls.push(n); this.solid.add(n, a, b, c, d); if (n * 4 + 4 > this.sw.length) { const o = this.sw; this.sw = new Float64Array(Math.ceil(o.length * 1.25) >> 2 << 2); this.sw.set(o); } const w = this.sw, q = n * 4; w[q] = a; w[q + 1] = b; w[q + 2] = c; w[q + 3] = d; return n; };
    this.g = ground; this.rasters = new Map(); const s = pack.get('signals'); this.sig = new Map(); for (let i = 0; i < s.length; i += 4) { const e = s[i + 3]; if (!this.sig.has(e)) this.sig.set(e, []); this.sig.get(e).push([s[i], s[i + 1], s[i + 2]]); } for (const [e, L] of this.sig) this.sig.set(e, L.map(([x, z, y]) => ({ s: this.along(e, x, z), g: greenGroup(y) })));
  }
  along(e, x, z) { const p = this.pts.of(e); let s = 0, best = 0, bd = 1e9; for (let k = 0; k < p.length / 2 - 1; k++) { const ax = p[k * 2], az = p[k * 2 + 1], dx = p[k * 2 + 2] - ax, dz = p[k * 2 + 3] - az, L = Math.hypot(dx, dz) || 1e-6, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L))), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < bd) { bd = d; best = s + t * L; } s += L; } return best; }
  at(e, s, o = {}) { const p = this.pts.of(e), n = p.length / 2; for (let k = 0; k < n - 1; k++) { const dx = p[k * 2 + 2] - p[k * 2], dz = p[k * 2 + 3] - p[k * 2 + 1], L = Math.hypot(dx, dz); if (s <= L || k === n - 2) { const t = L ? Math.min(1.2, s / L) : 0; o.x = p[k * 2] + dx * t; o.z = p[k * 2 + 1] + dz * t; o.dx = L ? dx / L : 1; o.dz = L ? dz / L : 0; return o; } s -= L; } return o; }
  /** The nearest street, those that only lead into a tunnel left out: nobody is put down there (src/tunnel/index.js). */
  nearest(x, z, r = 30, max = 7, yaw) { return this.mapped(x, z, r, max, yaw, this.shut); }
  /** The nearest street on the map, whatever becomes of it. */
  mapped(x, z, r = 30, max = 7, yaw, shut) { let b = null, bd = r; for (const i of this.grid.near(x, z, r)) { const g = this.segs[i]; if (this.rank[g[0]] > max || shut?.has(g[0]) || (yaw !== undefined && this.one[g[0]] && Math.sin(yaw) * (g[3] - g[1]) - Math.cos(yaw) * (g[4] - g[2]) < 0)) continue; const dx = g[3] - g[1], dz = g[4] - g[2], t = Math.max(0, Math.min(1, ((x - g[1]) * dx + (z - g[2]) * dz) / (g[5] * g[5]))), px = g[1] + dx * t, pz = g[2] + dz * t, d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; b = { e: g[0], s: g[6] + t * g[5], x: px, z: pz, dx: dx / g[5], dz: dz / g[5], d }; } } return b; }
  where(x, z, fx, fz) {
    let nm = 0, bd = 26; for (const i of this.grid.near(x, z, 26)) { const g = this.segs[i], q = this.name[g[0]]; if (!q) continue; const d = Math.max(0, seg(x, z, g[1], g[2], g[3], g[4]) - this.w[g[0]] / 2 + .5); if (d < bd) { bd = d; nm = q; } } for (const i of this.wgrid.near(x, z, 14)) { const g = this.wsegs[i], d = seg(x, z, g[1], g[2], g[3], g[4]) - .5; if (d < bd - .3 && d < 10) { bd = d; nm = g[0]; } }
    let cross = 0, cd = 170; for (const i of this.grid.near(x, z, 170)) { const g = this.segs[i], q = this.name[g[0]]; if (!q || q === nm || this.rank[g[0]] > 6) continue; const mx = (g[1] + g[3]) / 2 - x, mz = (g[2] + g[4]) / 2 - z, d = Math.hypot(mx, mz), f = (mx * fx + mz * fz) / (d || 1), c = d * (1.35 - f * .5); if (c < cd && this.touches(g[0], nm)) { cd = c; cross = q; } }
    let h = '', hd = 1e9; for (const q of this.hoods) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < hd) { hd = d; h = q[2]; } } return { street: nm ? this.names[nm - 1] : '', cross: cross ? this.names[cross - 1] : '', hood: h };
  }
  touches(e, nm) { for (const v of [this.a[e], this.b[e]]) for (const q of this.adj[v]) if (this.name[q] === nm) return true; return false; }
  /** Posts and walls of one breakable object share a prop: { item, fleet, onBreak? }. Unmarked shapes stay solid. */
  post(x, z, r, prop) {
    const q = [x, z, r];
    if (prop) { q.prop = prop; (prop.posts ??= []).push(q); }
    this.own?.posts.push(q); this.posts.add(q, x - r, z - r, x + r, z + r); return q;
  }
  removePost(q) { const [x, z, r] = q; this.posts.take(q, x - r, z - r, x + r, z + r); }
  /** Removes the whole object once, even when several of its shapes touch the car. Wall indices stay reserved until the cell leaves. */
  smash(prop) {
    const { item, fleet } = prop;
    if (item.gone) return false;
    item.gone = true;
    for (const q of prop.posts || []) this.removePost(q);
    for (const i of prop.walls || []) this.solid.take(i, ...this.side(i));
    if (fleet) fleet.dirty = true;
    prop.onBreak?.();
    return true;
  }
  /** A cell of the window: the water's edges are walls, and its ground tells what lies underfoot. */
  *add(c) { for (const k of ['bank', 'parapet', 'pondedge']) { const L = c.pack.lines(k); for (let i = 0; i < L.n; i++) { const p = L.of(i); for (let q = 0; q < p.length / 2 - 1; q++) this.wall(p[q * 2], p[q * 2 + 1], p[q * 2 + 2], p[q * 2 + 3]); } } for (const [k, r] of c.rasters) this.rasters.set(k, r); }
  *remove(c) { let n = 0; for (const i of c.walls) { this.removeWall(i); if (++n % 300 === 0) yield; } for (const q of c.posts) { this.removePost(q); if (++n % 300 === 0) yield; } c.walls = []; c.posts = []; for (const [k] of c.rasters) this.rasters.delete(k); }
  removeWall(i) { this.wallProps.delete(i); this.solid.take(i, ...this.side(i)); this.spare.push(i); }
  /** One wall, as [x, z, x, z]. */
  side(i) { const w = this.sw, o = i * 4; return [w[o], w[o + 1], w[o + 2], w[o + 3]]; }
  /** Everything is in place: the lists give back the room they kept for growing. */
  tight() { for (const g of [this.grid, this.wgrid]) g.tight(); }
  /** Slim round things (posts, trees, stalls): pushes p out and says where it touched. */
  bumpPosts(p, r) { for (const q of this.posts.near(p.x, p.z, r)) { const dx = p.x - q[0], dz = p.z - q[1], d = Math.hypot(dx, dz), m = r + q[2]; if (d < m && d > 1e-4) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); return { hit: m - d, nx: dx / d, nz: dz / d }; } } return null; }
  resolve(p, r) { let hit = 0, nx = 0, nz = 0, at = -1; for (let k = 0; k < 2; k++) for (const i of this.solid.near(p.x, p.z, r)) { const w = this.sw, o = i * 4, g0 = w[o], g1 = w[o + 1], dx = w[o + 2] - g0, dz = w[o + 3] - g1, L = dx * dx + dz * dz; if (L < 1e-6) continue; const t = Math.max(0, Math.min(1, ((p.x - g0) * dx + (p.z - g1) * dz) / L)), qx = p.x - g0 - dx * t, qz = p.z - g1 - dz * t, d = Math.hypot(qx, qz); if (d < r && d > 1e-5) { p.x += qx / d * (r - d); p.z += qz / d * (r - d); hit = Math.max(hit, r - d); nx = qx / d; nz = qz / d; at = i; } } return hit ? { hit, nx, nz, loose: this.loose.has(at) } : null; }
  clear(x1, z1, x2, z2) { const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 8), seen = new Set(), c = (a, b, p, q, x, z) => (p - a) * (z - b) - (q - b) * (x - a); for (let k = 0; k <= n; k++) for (const i of this.solid.near(x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n, 5)) { if (seen.has(i) || this.low.has(i)) continue; seen.add(i); const w = this.side(i); if (c(x1, z1, x2, z2, w[0], w[1]) * c(x1, z1, x2, z2, w[2], w[3]) < 0 && c(w[0], w[1], w[2], w[3], x1, z1) * c(w[0], w[1], w[2], w[3], x2, z2) < 0) return false; } return true; }
  surface(x, z) { // 0 road, 1 pavement, 2 grass, 3 gravel, 4 sand, -1 nothing
    const T = this.g.tile, tx = Math.floor(x / T), tz = Math.floor(z / T), r = this.rasters.get(tx + ',' + tz); // drawn by cells-worker.js
    return r ? r[Math.min(511, (z - tz * T) * 2 | 0) * 512 + Math.min(511, (x - tx * T) * 2 | 0)] : -1;
  }
  /** Height of what is driven on where that is neither road nor pavement: side lanes laid level with the pavement. The harbour puts its bridges in front. Undefined elsewhere. */
  deck(x, z) { return laneHeight(x, z); }
  height(x, z) {
    const deck = this.deck(x, z);
    if (deck != null) return deck;
    const surface = this.surface(x, z);
    if (surface === 4) return this.beaches?.underfoot(x, z) ?? KERB;
    return surface === 0 ? 0 : KERB;
  }
}
const seg = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, L = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / L)); return Math.hypot(a + dx * t - x, b + dz * t - z); };
// two traffic phases, split by compass direction, so every light and every driver agrees; the grid of the Eixample stands at 45 degrees to north
export const greenGroup = yaw => Math.abs(Math.sin(yaw + Math.PI / 4)) > .7071 ? 1 : 0;
export const lightState = (g, t) => { const p = (t + g * 17) % 34; return p < 13 ? 2 : p < 16 ? 1 : p > 32.5 ? 3 : 0; }; // 0 red 1 amber 2 green 3 red+amber
