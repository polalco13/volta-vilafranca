// Road markings as Barcelona paints them: lane lines that turn solid before a junction, broad zebras with a stop line, bus and taxi lanes, bike lanes with
// rubber separators, blue, green, yellow and white bays, yellow zigzags at bus stops, box grids. All paint is one material and one mesh per block.
import * as THREE from 'three';
import { hash } from '../data.js';
import { Grid } from '../streets.js';
import { SIDE } from '../city.js';
import { FLAT, grid } from '../land.js';
import { cutInSteps } from '../land-grid.js';
import { isLaid } from '../passeig/pavement.js';
import { isOwnStreet, lanesOf, paintBlock } from '../passeig/markings.js';
export const WHITE = [152, 150, 143], YELLOW = [158, 104, 10], BLUE = [18, 58, 114], GREEN = [24, 84, 48]; // out of 255, as light reflected (not screen values)
const BL = 512, Y = .010;

class Buf { constructor() { this.n = 0; this.c = 4096; this.P = new Float32Array(this.c * 3); this.U = new Float32Array(this.c * 3); this.C = new Uint8Array(this.c * 4); this.I = []; }
  v(x, z, u, v, c, w, h = .05) { if (this.n === this.c) { this.c *= 2; for (const k of 'PUC') { const a = new this[k].constructor(this[k].length * 2); a.set(this[k]); this[k] = a; } } const n = this.n++; this.P[n * 3] = x; this.P[n * 3 + 1] = Y; this.P[n * 3 + 2] = z; this.U[n * 3] = u; this.U[n * 3 + 1] = v * h; this.U[n * 3 + 2] = h; this.C[n * 4] = c[0]; this.C[n * 4 + 1] = c[1]; this.C[n * 4 + 2] = c[2]; this.C[n * 4 + 3] = w * 255; return n; } }
export class Paint {
  constructor() { this.b = new Map(); }
  at(x, z) { const k = Math.floor(x / BL) + ',' + Math.floor(z / BL); let b = this.b.get(k); if (!b) this.b.set(k, b = new Buf()); return b; }
  /** A straight mark centred on x, z: `len` metres along (dx, dz) and `wid` across. wear: .15 fresh to .5 nearly gone. */
  mark(x, z, dx, dz, len, wid, c = WHITE, wear = .3) { const b = this.at(x, z), l = len / 2, h = wid / 2, o = b.v(x - dx * l + dz * h, z - dz * l - dx * h, 0, -1, c, wear, h); b.v(x + dx * l + dz * h, z + dz * l - dx * h, len, -1, c, wear, h); b.v(x + dx * l - dz * h, z + dz * l + dx * h, len, 1, c, wear, h); b.v(x - dx * l - dz * h, z - dz * l + dx * h, 0, 1, c, wear, h); b.I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  bar(x1, z1, x2, z2, wid, c, wear) { const L = Math.hypot(x2 - x1, z2 - z1); if (L > .02) this.mark((x1 + x2) / 2, (z1 + z2) / 2, (x2 - x1) / L, (z2 - z1) / L, L, wid, c, wear); }
  /** A line that follows flat points [x, z, ...], shifted sideways by off (plus is right). */
  line(p, off, wid, c = WHITE, wear = .3, from = 0, to = p.length / 2 - 1) { if (to <= from) return; const b = this.at(p[from * 2], p[from * 2 + 1]); let s = 0, o = 0; for (let k = from; k <= to; k++) { const a = Math.max(from, k - 1), q = Math.min(to, k + 1); let x1 = p[k * 2] - p[a * 2], z1 = p[k * 2 + 1] - p[a * 2 + 1], x2 = p[q * 2] - p[k * 2], z2 = p[q * 2 + 1] - p[k * 2 + 1]; const l1 = Math.hypot(x1, z1), l2 = Math.hypot(x2, z2); if (l1 < 1e-5) { x1 = x2; z1 = z2; } if (l2 < 1e-5) { x2 = x1; z2 = z1; } const m1 = Math.hypot(x1, z1) || 1, m2 = Math.hypot(x2, z2) || 1; let nx = -(z1 / m1 + z2 / m2), nz = x1 / m1 + x2 / m2; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const cs = 1 / Math.max(.5, nx * -z1 / m1 + nz * x1 / m1); s += l1; const A = (off - wid / 2) * cs, B = (off + wid / 2) * cs; o = b.v(p[k * 2] + nx * A, p[k * 2 + 1] + nz * A, s, -1, c, wear, wid / 2); b.v(p[k * 2] + nx * B, p[k * 2 + 1] + nz * B, s, 1, c, wear, wid / 2); if (k > from) b.I.push(o - 2, o - 1, o, o, o - 1, o + 1); } }
  *build(mat, put) {
    const out = [];
    for (const b of this.b.values()) {
      let P = b.P.slice(0, b.n * 3), U = b.U.slice(0, b.n * 3), C = b.C.slice(0, b.n * 4), I = b.I;
      if (!FLAT) {
        const r = yield* cutInSteps(grid(), P, I, { aU: [U, 3], aP: [C, 4] });
        P = r.P; I = r.I; U = r.more.aU[0];
        const paint = r.more.aP[0]; C = new Uint8Array(paint.length);
        for (let i = 0; i < C.length; i++) C[i] = Math.round(paint[i]);
      }
      const g = new THREE.BufferGeometry(), n = P.length / 3, N = new Int8Array(n * 4);
      for (let i = 1; i < N.length; i += 4) N[i] = 127;
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
      g.setAttribute('aU', new THREE.BufferAttribute(U, 3)); g.setAttribute('aP', new THREE.BufferAttribute(C, 4, true));
      g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 1; put(m); out.push(m); yield;
    }
    this.b = null; return out;
  }
}

/** Goes `d` metres along from s on street e (way: 1 or -1), on through plain joints between two pieces. Null at a junction or the end. */
export function follow(S, e, s, way, d, o = {}) { s += way * d; for (let k = 0; k < 9; k++) { const L = S.len[e], past = s < 0 ? -s : s > L ? s - L : 0; if (!past) { S.at(e, s, o); if (way < 0) { o.dx = -o.dx; o.dz = -o.dz; } o.e = e; o.s = s; o.way = way; return o; } const v = s < 0 ? S.a[e] : S.b[e], n = S.adj[v]; if (n.length !== 2) return null; const f = n[0] === e ? n[1] : n[0]; if (f === e) return null; if (S.a[f] === v) { way = 1; s = past; } else { way = -1; s = S.len[f] - past; } e = f; } return null; }
const jn = (S, e, s, way) => { let t = way > 0 ? S.len[e] - s : s; for (let k = 0; k < 8 && t < 60; k++) { const v = way > 0 ? S.b[e] : S.a[e], n = S.adj[v]; if (n.length !== 2) return n.length < 2 ? 99 : t; const f = n[0] === e ? n[1] : n[0]; if (S.a[f] === v) way = 1; else way = -1; e = f; t += S.len[e]; } return t; }; // metres to the next junction that way

/** How a street is shared out, in metres right of its middle: {bus, bikes, park, from, to, lanes, ways}. `ways`: lanes surveyed one by one, see src/passeig/markings.js. `bikes` lists {at, w, two, way}; `park` is [left, right]; cars have what lies between `from` and `to`.
 *  streets.json says where: `bikeinfo`, five numbers a lane (street, side: 1 right or -1 left, 1 one way or 2 both ways, width in decimetres, 0 on the carriageway or 1 on the pavement), and column 6 of `edges` for the bus (1 right, 2 left, 3 both). */
export function sections(S, sp) {
  const E = sp.get('edges'), B = new Map(), rows = S.parking?.by, out = new Array(S.n); { const Q = sp.get('bikeinfo'); for (let i = 0; i < Q.length; i += 5) if (!Q[i + 4]) { const L = B.get(Q[i]) || []; if (!L.some(q => q[0] === Q[i + 1])) L.push([Q[i + 1], Q[i + 2], Q[i + 3] / 10]); B.set(Q[i], L); } }
  for (let e = 0; e < S.n; e++) {
    const w = S.w[e], r = S.rank[e], one = S.one[e], id = S.name[e] || 90000 + e, half = w / 2, full = [!!rows?.has(e * 2), !!rows?.has(e * 2 + 1)], bikes = []; let bus = !!E[e * 8 + 6] && w > 6.4, from = -half, to = half; const own = SIDE > 0 ? 1 : 0;
    if (full[own]) bus = false; if (bus) SIDE > 0 ? to -= 3.2 : from += 3.2;
    const lay = (right, two, wide) => { bikes.push({ at: right ? half - .25 - wide / 2 : -half + .25 + wide / 2, w: wide, two, way: right === own > 0 ? 1 : -1 }); if (right) to = half - .25 - wide - .45; else from = -half + .25 + wide + .45; };
    for (const [side, ways, wide] of B.get(e) || []) lay(side > 0, ways > 1, Math.max(1.3, wide || 2.4));
    const park = full.map((q, i) => { if (q) return true; const taken = bikes.some(b => b.at > 0 === (i === 1)) || bus && i === own; return !taken && r > 1 && r < 7 && to - from > (one ? 5.2 : 8) && hash(id + i, 73) < .62; }); if (park[0] && park[1] && !full[0] && !full[1] && to - from < (one ? 7.4 : 10)) park[hash(id, 76) < .5 ? 0 : 1] = false;
    if (park[0]) from += 2.05; if (park[1]) to -= 2.05; out[e] = { bus, bikes, park, full, from, to, lanes: one ? Math.max(1, Math.min(5, Math.floor((to - from) / 2.8))) : Math.max(1, Math.floor((to - from) / 2 / 2.8)), ways: lanesOf(S, e) };
  } return out;
}

/** Everything painted in one cell that follows from the map: its own streets, junctions and crossings. The crossings close beyond its rim (far) are known, so that lines stop for them, but not painted.
 *  sec: sections() of the whole city; edges, nodes: the numbers of what lies in this cell. Words and symbols go out through say(kind, x, z, yaw, options), rubber separators through seps. */
export function* markings({ S, gp, sec, edges, nodes, road, cross, stops, say }) {
  const byHand = new Set(edges.filter(e => isOwnStreet(S, e))); /* painted as surveyed, at the end */ edges = edges.filter(e => !byHand.has(e)); nodes = nodes.filter(v => !isLaid(S.nodes[v * 2], S.nodes[v * 2 + 1])); stops = stops.filter(b => !isLaid(b.x, b.z));
  const P = new Paint(), cg = new Grid(32), sg = new Grid(32), halts = new Grid(32), o = {}, seps = [], bare = e => road[e] > 0 /* nobody paints lanes on setts or slabs */, right = (q, l) => [q.x - q.dz * l, q.z + q.dx * l], head = (q, way = 1) => Math.atan2(q.dx * way, -q.dz * way);
  const rows = cross.map(c => { const q = S.mapped(c.x, c.z, 6, 6); return q && { ...c, e: q.e, sAt: q.s, one: S.one[q.e], tl: c.side[0]?.t ?? c.w / 2, tr: c.side[1]?.t ?? c.w / 2, deep: S.w[q.e] > 7 && S.rank[q.e] < 5 ? 4 : 3 }; }).filter(Boolean), age = (e, k = 0) => .19 + .15 * hash(S.name[e] || e, 61 + k), bays = [], blue = [];
  for (const c of rows) { c.ja = jn(S, c.e, c.sAt, 1); c.jb = jn(S, c.e, c.sAt, -1); cg.add(c, c.x, c.z, c.x, c.z); } for (const b of stops) sg.add(b, b.x, b.z, b.x, b.z);
  const clearOf = (x, z, r) => { for (const c of cg.near(x, z, r + 1)) if (Math.hypot(c.x - x, c.z - z) < r) return false; return true; };
  // between a stop line and its crossing, and in the box for motorbikes, no lane is drawn
  const held = (x, z) => { for (const q of halts.near(x, z, 12)) { const t = (x - q.x) * q.dx + (z - q.z) * q.dz, u = (z - q.z) * q.dx - (x - q.x) * q.dz; if (t > -4 && t < q.box && Math.abs(u) < 9) return true; } return false; };
  const byStop = (x, z, r = 15) => { for (const b of sg.near(x, z, r)) if (Math.hypot(b.x - x, b.z - z) < r) return true; return false; };
  const dash = (p, on, gap, w, off, col, wear, skip) => { let next = .4, s = 0; for (let k = 2; k < p.length; k += 2) { const ax = p[k - 2], az = p[k - 1], dx = p[k] - ax, dz = p[k + 1] - az, L = Math.hypot(dx, dz); if (L < 1e-4) continue; while (next + on <= s + L + .01) { const t = Math.max(0, (next + on / 2 - s)) / L, x = ax + dx * t, z = az + dz * t; if (clearOf(x, z, 4.4 + on / 2) && !held(x + dx / L * on / 2, z + dz / L * on / 2) && !held(x - dx / L * on / 2, z - dz / L * on / 2) && !skip?.(x, z)) P.mark(x - dz / L * off, z + dx / L * off, dx / L, dz / L, on, w, col, wear); next += on + gap; } s += L; if (next < s) next = s + .3; } };
  // a solid line, open where a crossing or a stop lies in its way
  const solid = (p, off, w, col, wear, skip) => { let run = []; const end = () => { if (run.length > 3) P.line(run, off, w, col, wear); run = []; }, put = (x, z) => { if (clearOf(x, z, 4.1) && !held(x, z) && !skip?.(x, z)) run.push(x, z); else end(); }; if (!p) return; for (let k = 2; k < p.length; k += 2) { const dx = p[k] - p[k - 2], dz = p[k + 1] - p[k - 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 1.2)); for (let i = k > 2 ? 1 : 0; i <= n; i++) put(p[k - 2] + dx * i / n, p[k - 1] + dz * i / n); } end(); };
  // ---- crossings: bars half a metre wide and half a metre apart, and a stop line for who comes towards them
  let nth = 0; for (const c of rows) {
    if (++nth % 12 === 0) yield; if (isLaid(c.x, c.z)) continue; const { c: cx, s: cz } = c, nx = -cz, nz = cx, W = c.tl + c.tr, mid = (c.tr - c.tl) / 2, X = c.x + nx * mid, Z = c.z + nz * mid, wear = .17 + .14 * hash(Math.round(c.x), 64); if (bare(c.e) && S.rank[c.e] > 3) continue;
    const n = Math.max(2, Math.round((W + .3) / 1.0)), st = 1.0, w0 = (n - 1) * st / 2; if (!c.far) for (let k = 0; k < n; k++) { const d = k * st - w0; if (Math.abs(d) + .25 > W / 2 - .02) continue; P.mark(X + nx * d, Z + nz * d, cx, cz, c.deep, .5, WHITE, wear + .05 * hash(k, Math.round(c.z))); }
    for (const y of c.one ? [1] : [1, -1]) { const ahead = y > 0 ? c.ja : c.jb, back = y > 0 ? c.jb : c.ja; if (c.kind === 2 && Math.min(ahead, back) < 26 && ahead > back) continue; stopLine(c.e, c.sAt, y, c.deep / 2 + 1, wear, back, c.kind === 2, c.far); }
  }
  function stopLine(e, s, y, at, wear, back, lit, far) { const q = follow(S, e, s, -y, at, {}); if (!q) return; { const f = follow(S, e, s, -y, Math.max(0, at - 3), {}), g = follow(S, e, s, -y, at + 3, {}); if (f && g) { const l = Math.hypot(g.x - f.x, g.z - f.z); if (l > 1) { q.dx = (g.x - f.x) / l; q.dz = (g.z - f.z) / l; } } } q.box = .2; halts.add(q, q.x, q.z, q.x, q.z); const dx = -q.dx, dz = -q.dz, own = (dx * S.at(q.e, q.s, o).dx + dz * o.dz) > 0 ? 1 : -1, c = sec[q.e], [lo, hi] = lane(q.e, own), put = (p, l0, l1, wide) => { if (far) return; const m = (l0 + l1) / 2; P.mark(p.x - dz * m, p.z + dx * m, -dz, dx, l1 - l0, wide, WHITE, wear); }; if (hi - lo < 1.2 || bare(q.e)) return; put(q, lo, hi, .4);
    // on the wide streets motorbikes wait in front of the cars, between two lines
    if (!lit || S.rank[q.e] > 3 || back < 24 || hash(e, 66) > .5) return; const p = follow(S, e, s, -y, at + 4.4, {}); if (!p || p.e !== q.e) return; put(p, lo, hi, .3); q.box = 4.6; const n = c.lanes; for (let k = 0; k < n; k++) { const l = lo + (hi - lo) * (k + .5) / n; if (!far) say('moto', q.x - dx * 2.2 - dz * l, q.z - dz * 2.2 + dx * l, Math.atan2(dx, -dz), { wear }); } }
  /** From where to where cars going `way` along e may be, in metres right of the middle as they see it. */
  function lane(e, way) { const c = sec[e], a = way > 0 ? c.from : -c.to, b = way > 0 ? c.to : -c.from, m = (a + b) / 2; const h = S.w[e] / 2 - .35, free = right => !c.bikes.some(k => k.at > 0 === right) /* no bay reaches as far as a stop line */; if (S.one[e]) return [free(false) ? -h : c.from + .15, free(true) ? h : c.to - .15]; return SIDE > 0 ? [m + .12, free(way > 0) ? h : b - .15] : [free(way < 0) ? -h : a + .15, m - .12]; }
  // ---- traffic lights that have no crossing of their own
  yield; for (const e of edges) for (const { s } of S.sig.get(e) || []) { S.at(e, s, o); if (S.rank[e] > 5 || !clearOf(o.x, o.z, 9) || halts.near(o.x, o.z, 18).some(q => Math.hypot(q.x - o.x, q.z - o.z) < 18)) continue; const ja = jn(S, e, s, 1), jb = jn(S, e, s, -1); for (const y of S.one[e] ? [1] : [1, -1]) { const ahead = y > 0 ? ja : jb, back = y > 0 ? jb : ja; if (!S.one[e] && Math.min(ja, jb) < 26 && ahead > back) continue; stopLine(e, s, y, 2.3, age(e, 5), back, true); } }
  // ---- lanes: broken lines that turn solid for the last 18 m before a junction, the bus lane, the bike lane
  for (const e of edges) {
    if (++nth % 5 === 0) yield; const w = S.w[e], L = S.len[e], r = S.rank[e]; if (r > 5 || L < 14 || bare(e)) continue; const p = S.pts.of(e), jA = S.adj[S.a[e]].length > 2, jB = S.adj[S.b[e]].length > 2, a = jA ? 7 : 0, b = L - (jB ? 7 : 0), c = sec[e], wear = age(e, 2), one = S.one[e], line = (off, wide, big) => { const s1 = jB ? Math.max(a, b - 18) : b, s0 = jA && !one ? Math.min(s1, a + 18) : a; const m = cutLine(p, s0, s1); if (m) big ? dash(m, 3.5, 5.5, wide, off, WHITE, wear) : dash(m, 2, 3.5, wide, off, WHITE, wear); if (s1 < b) solid(cutLine(p, s1, b), off, wide, WHITE, wear); if (s0 > a) solid(cutLine(p, a, s0), off, wide, WHITE, wear); };
    if (one) { for (let k = 1; k < c.lanes; k++) line(c.from + (c.to - c.from) * k / c.lanes, .1, r < 2); }
    else if (w >= 5.8 && c.to - c.from > 5.2) { const m = (c.from + c.to) / 2, h = (c.to - c.from) / 2; if (c.lanes > 1 && r < 3) { for (const y of [-.12, .12]) solid(cutLine(p, a, b), m + y, .1, WHITE, wear); } else line(m, .1, r < 3); for (let k = 1; k < c.lanes; k++) for (const y of [1, -1]) line(m + y * h * k / c.lanes, .1, r < 3); }
    const whole = cutLine(p, a, b); if (!whole) continue;
    if (c.bus && L > 24) { const l = SIDE * (w / 2 - 3.2); solid(whole, l, .2, WHITE, age(e, 3)); for (let s = a + 9; s < b - 8; s += 52) { S.at(e, s, o); if (!clearOf(o.x, o.z, 8)) continue; const q = right(o, SIDE * (w / 2 - 1.6)); say('bus_taxi', q[0], q[1], head(o), { wear: age(e, 3) }); } }
    for (const k of c.bikes) { const inner = k.at > 0 ? -1 : 1, edge = k.at + inner * k.w / 2, wb = age(e, 12); solid(whole, edge, .1, WHITE, wb); solid(whole, k.at - inner * k.w / 2, .1, WHITE, wb); if (k.two) dash(whole, 1, 1.4, .1, k.at, WHITE, wb);
      for (let s = a + 6, i = 0; s < b - 4; s += 31, i++) { S.at(e, s, o); if (!clearOf(o.x, o.z, 6.5)) continue; for (const y of k.two ? [1, -1] : [k.way]) { const q = right(o, k.at + (k.two ? SIDE * y * k.w / 4 : 0)), t = i % 3 === 1; say(t ? 'bike_arrow' : 'cycle', q[0], q[1], head(o, y), t ? { wear: wb, length: 1.9, width: .55 } : { wear: wb, length: 1.6, width: .95 }); } }
      if (L > 26) for (let s = a + 3; s < b - 2.5; s += 2.5) { S.at(e, s, o); if (!clearOf(o.x, o.z, 5.5) || byStop(o.x, o.z, 9)) continue; const q = right(o, edge + inner * .24); seps.push(q[0], q[1], head(o) + inner * .32); } }
  }
  // ---- junctions: who gives way, and yellow boxes
  yield; for (const v of nodes) {
    if (++nth % 20 === 0) yield; const A = S.adj[v]; if (A.length < 3) continue; const arms = []; let lit = false; for (const e of A) { const L = S.len[e], end = S.b[e] === v && !(S.a[e] === v && arms.some(q => q.e === e && q.end)); S.at(e, end ? Math.max(0, L - Math.min(8, L * .7)) : Math.min(8, L * .7), o); const ox = o.x - S.nodes[v * 2], oz = o.z - S.nodes[v * 2 + 1], l = Math.hypot(ox, oz) || 1; arms.push({ e, end, x: ox / l, z: oz / l, L, r: S.rank[e], hw: S.w[e] / 2, one: S.one[e] }); for (const q of S.sig.get(e) || []) if ((end ? L - q.s : q.s) < 26) lit = true; }
    let best = null, bs = 1e9; for (let i = 0; i < arms.length; i++) for (let j = i + 1; j < arms.length; j++) { const p = arms[i], q = arms[j], d = p.x * q.x + p.z * q.z; if (d > -.72) continue; const k = p.r + q.r + (1 + d) * 2; if (k < bs) { bs = k; best = [p, q]; } } if (!best) continue; const [p, q] = best, tx = p.x - q.x, tz = p.z - q.z, tl = Math.hypot(tx, tz), ax = tx / tl, az = tz / tl, hw = Math.max(p.hw, q.hw), nx = S.nodes[v * 2], nz = S.nodes[v * 2 + 1];
    if (lit) { const side = arms.filter(a => a !== p && a !== q && Math.abs(a.x * ax + a.z * az) < .3); if (side.length > 1 && p.r <= 2 && side[0].r <= 4 && hash(v, 67) < .5) { const h = Math.max(...side.map(a => a.hw)) - .3, b = hw - .3, bx = -az, bz = ax, Q = (u, w) => [nx + ax * u + bx * w, nz + az * u + bz * w], wear = .2 + .14 * hash(v, 68), seg = (u1, w1, u2, w2, t) => { const a = Q(u1, w1), c = Q(u2, w2); P.bar(a[0], a[1], c[0], c[1], t, YELLOW, wear); }; seg(-h, -b, h, -b, .2); seg(-h, b, h, b, .2); seg(-h, -b, -h, b, .2); seg(h, -b, h, b, .2); for (const sg of [1, -1]) for (let k = -h - b + 1; k < h + b; k += 2) { const lo = Math.max(-h, sg > 0 ? k - b : -k - b), hi = Math.min(h, sg > 0 ? k + b : -k + b); if (hi - lo > .3) seg(lo, sg > 0 ? k - lo : lo + k, hi, sg > 0 ? k - hi : hi + k, .12); } } continue; }
    for (const a of arms) { if (a === p || a === q || a.r > 6 || (a.one && !a.end) || bare(a.e)) continue; const sn = Math.max(.55, Math.abs(a.x * az - a.z * ax)), d = hw / sn + .5; if (a.L < d + 7) continue; S.at(a.e, a.end ? a.L - d : d, o); let dx = o.dx, dz = o.dz; if (!a.end) { dx = -dx; dz = -dz; } if (!clearOf(o.x, o.z, 5)) continue; const wear = age(a.e, 7), [lo, hi] = lane(a.e, a.end ? 1 : -1); for (let l = lo + .4; l < hi - .3; l += 1.2) P.mark(o.x - dz * l, o.z + dx * l, -dz, dx, .8, .4, WHITE, wear);
      const m = (lo + hi) / 2; if (hash(a.e, 69) < .5 && a.L > 20) say('triangle', o.x - dx * 4 - dz * m, o.z - dz * 4 + dx * m, Math.atan2(dx, -dz), { wear }); }
  }
  // ---- 30 in a ring where you turn into a quiet street, arrows on wide one-way streets
  yield; for (const e of edges) { const r = S.rank[e], L = S.len[e], h = hash(e, 71), c = sec[e]; if (r > 5 || L < 40 || bare(e)) continue;
    if (r > 2 && !c.bus && c.lanes < 2 && h < .34) { S.at(e, 16, o); const [lo, hi] = lane(e, 1), q = right(o, (lo + hi) / 2); if (clearOf(o.x, o.z, 9)) say('thirty', q[0], q[1], head(o), { wear: age(e, 8) }); }
    else if (S.one[e] && L > 50 && r < 5 && S.adj[S.b[e]].length > 2 && h > .4) for (const d of L > 90 ? [21, 46] : [21]) { S.at(e, L - d, o); if (!clearOf(o.x, o.z, 9) || halts.near(o.x, o.z, 9).some(q => Math.hypot(q.x - o.x, q.z - o.z) < 8)) continue; for (let k = 0; k < c.lanes; k++) { const q = right(o, c.from + (c.to - c.from) * (k + .5) / c.lanes); say(c.lanes > 1 && !k && h < .8 ? 'arrow_left' : c.lanes > 1 && k === c.lanes - 1 && h > .6 ? 'arrow_right' : 'arrow', q[0], q[1], head(o), { wear: age(e, 9) }); } } }
  // ---- bus stops: a yellow zigzag as long as a bus
  for (const b of stops) { const q = S.mapped(b.x, b.z, 30, 5); if (!q || bare(q.e)) continue; const onRight = (b.x - q.x) * -q.dz + (b.z - q.z) * q.dx > 0, y = S.one[q.e] ? 1 : onRight ? SIDE : -SIDE, g = onRight === y > 0 ? 1 : -1, hw = S.w[q.e] / 2; if (Math.min(jn(S, q.e, q.s, 1), jn(S, q.e, q.s, -1)) < 9) continue; const len = 20, pts = []; for (let k = 0; k <= 10; k++) { const d = -len * .72 + len * k / 10, w = follow(S, q.e, q.s, d < 0 ? -y : y, Math.abs(d), {}); if (!w || jn(S, w.e, w.s, w.way) < 3) { if (pts.length > 4) break; pts.length = 0; continue; } const s = d < 0 ? -1 : 1; pts.push({ x: w.x, z: w.z, dx: w.dx * s, dz: w.dz * s }); } if (pts.length < 7) continue; b.cage = q.e; const wear = age(q.e, 10), o1 = g * Math.max(.4, hw - 2.5), o2 = g * (hw - .3);
    for (let k = 0; k < pts.length - 1; k++) { const a = right(pts[k], k & 1 ? o1 : o2), c = right(pts[k + 1], k & 1 ? o2 : o1); if (clearOf(a[0], a[1], 4.5) && clearOf(c[0], c[1], 4.5)) P.bar(a[0], a[1], c[0], c[1], .13, YELLOW, wear); } }
  // ---- along the kerb: bays where nobody parks yet, and now and then one yellow line
  const Q = gp.lines('yellow'); for (let i = 0; i < Q.n; i++) {
    if (++nth % 6 === 0) yield;
    const l = Q.of(i), n = l.length / 2, m = (n >> 1) * 2, q = S.mapped(l[m], l[m + 1], 14, 7); if (!q || bare(q.e)) continue; const e = q.e, sd = (l[m] - q.x) * -q.dz + (l[m + 1] - q.z) * q.dx > 0 ? 1 : 0, id = (S.name[e] || e) * 2, wear = age(e, 11), kind = sec[e].park[sd] && !sec[e].full[sd] ? 2 : hash(id + sd, 77) < .12 && S.rank[e] < 6 && !sec[e].bikes.some(b => b.at > 0 === sd > 0) ? 1 : 0; let len = 0; for (let k = 2; k < l.length; k += 2) len += Math.hypot(l[k] - l[k - 2], l[k + 1] - l[k - 1]); if (!kind) continue;
    const side = (() => { const k = Math.max(2, m), dx = l[k] - l[k - 2], dz = l[k + 1] - l[k - 1]; return Math.sign((q.x - l[m]) * -dz + (q.z - l[m + 1]) * dx) || 1; })(); // which side of the line the road is on
    let run = []; const flush = () => { let L = 0; for (let k = 2; k < run.length; k += 2) L += Math.hypot(run[k] - run[k - 2], run[k + 1] - run[k - 1]); if (run.length > 3 && L > 1.5) { if (kind === 1) P.line(run, 0, .1, YELLOW, wear); else if (L > 9 && roomy(run)) for (let s = 0; s < L - 6; s += 42) { const part = cutLine(run, s + .5, Math.min(L, s + 42) - .5); if (part) bay(part, Math.min(L, s + 42) - s - 1, side, e, wear); } } run = []; };
    const busy = []; for (const c of cg.near(l[m], l[m + 1], len / 2 + 34)) busy.push([c.x, c.z, c.w / 2 + 3.4]); for (const b of sg.near(l[m], l[m + 1], len / 2 + 30)) if (b.cage !== undefined) busy.push([b.x, b.z, 13.5]); const hit = (x, z) => { if (busy.some(b => (x - b[0]) ** 2 + (z - b[1]) ** 2 < b[2] * b[2])) return true; if (kind < 2) return false; const t = S.mapped(x, z, 14, 7); return !t || t.e !== e && (!sec[t.e].park[(x - t.x) * -t.dz + (z - t.z) * t.dx > 0 ? 1 : 0] || bare(t.e)); };
    for (let k = 0; k < l.length - 2; k += 2) { const dx = l[k + 2] - l[k], dz = l[k + 3] - l[k + 1], L = Math.hypot(dx, dz), c = Math.max(1, Math.ceil(L / 1.5)); for (let j = 0; j < c; j++) { const x = l[k] + dx * j / c, z = l[k + 1] + dz * j / c; if (hit(x, z)) flush(); else if (!j || !run.length || hit(x + dx / c, z + dz / c)) run.push(x, z); } } const x = l[l.length - 2], z = l[l.length - 1]; if (!hit(x, z)) run.push(x, z); flush();
  }
  // rows that already have cars in them (src/parking.js): the same paint, in the colour of the row
  yield; if (S.parking) for (const k of edges.flatMap(e => [e * 2, e * 2 + 1])) for (const [a, b, kind] of S.parking.by.get(k) || []) { const e = k >> 1, sd = k & 1 ? 1 : -1; if (b - a < 7 || kind === 'v' || kind === 'y' || kind === 'h' || bare(e)) continue; const n = Math.max(1, Math.ceil((b - a) / 5)), l = []; for (let i = 0; i <= n; i++) { S.at(e, a + (b - a) * i / n, o); l.push(...right(o, sd * (S.w[e] / 2 - .3))); } bay(l, b - a, -sd, e, age(e, 11), kind === 'm' ? 'moto' : kind === 't' ? 'taxi' : pay(e, sd > 0), true); }
  /** The city's own colour for this side of the street; white where parking is free. right: the side to the right of the street's line. */
  function pay(e, right) { const Z = S.parking?.zones; return Z?.size ? Z.get(e * 2 + right) ?? Z.get(e * 2 + !right) ?? 'free' : 'green'; }
  function beside(e, a) { const m = a.length >> 2 << 1, q = S.mapped(a[m], a[m + 1], 14, 7); return !!q && q.e === e && (a[m] - q.x) * -q.dz + (a[m + 1] - q.z) * q.dx > 0; }
  function roomy(run) { let w = 99; const n = run.length / 2; for (const k of [0, n >> 1, n - 1]) { const q = S.mapped(run[k * 2], run[k * 2 + 1], 14, 7); if (!q) return false; w = Math.min(w, S.w[q.e], 2 * Math.hypot(q.x - run[k * 2], q.z - run[k * 2 + 1]) + .6); } return w > 6.4; }
  /** A row of places 2 m deep. line runs along the kerb, side says where the road is. blue: pay; green: people of the quarter first; free: white; dum: loading, yellow; moto: white, across; taxi: yellow. */
  function bay(a, L, side, e, wear, type, cars) {
    const n = a.length / 2, id = Math.round(a[0]) * 7 + Math.round(a[1]), h = hash(id, 75); type ??= h < .20 ? 'dum' : h < .44 ? 'moto' : pay(e, beside(e, a)); if (type === 'dum' && L > 17) a = cutLine(a, 0, L = 16) ?? a; if (type === 'moto' && !cars && L > 15) a = cutLine(a, 0, L = 14) ?? a;
    const col = { blue: BLUE, green: GREEN, dum: YELLOW, moto: WHITE, taxi: YELLOW, free: WHITE }[type], out = 1.75 * side, at = s => { let t = 0; for (let k = 2; k < a.length; k += 2) { const dx = a[k] - a[k - 2], dz = a[k + 1] - a[k - 1], g = Math.hypot(dx, dz) || 1e-6; if (t + g >= s || k === a.length - 2) return { x: a[k - 2] + dx / g * (s - t), z: a[k - 1] + dz / g * (s - t), dx: dx / g, dz: dz / g }; t += g; } }, tick = (s, w = .1) => { const q = at(s), c = right(q, out / 2); P.mark(c[0], c[1], -q.dz, q.dx, 1.75, w, col, wear); };
    P.line(a, out, .1, col, wear); tick(.05); tick(L - .05); if (type === 'moto') { const k = Math.max(1, Math.round(L / 1.05)); for (let i = 1; i < k; i++) tick(L * i / k, .08); }
    const word = (kind, s, across, o2) => { const q = at(s), c = right(q, across), f = side > 0 === SIDE > 0 ? -1 : 1; say(kind, c[0], c[1], Math.atan2(q.dx * f, -q.dz * f), { wear, ...o2 }); };
    if (type === 'moto') { const k = Math.max(1, Math.round(L / 1.05)); for (let i = 0; i < k; i += 4) { const q = at(L * (i + .5) / k), c = right(q, out * .55); say('moto', c[0], c[1], Math.atan2(q.dz * side, q.dx * side), { wear, length: .68, width: .8 }); } } // read from the road if (type === 'dum') { for (let s = 0; s + 2 <= L; s += 2) { const p = at(s), q = at(s + 2), k = Math.round(s / 2) & 1, u = right(p, k ? out : 0), v = right(q, k ? 0 : out); P.bar(u[0], u[1], v[0], v[1], .1, YELLOW, wear); } } if (type === 'taxi') for (let s = 3; s < L; s += 9) word('taxi', s, out / 2, { length: 1.1, width: 1.4 });
    if (type === 'blue') blue.push([a, side]);
    if (!cars) bays.push({ e, line: a, side, width: 1.9, length: L, loading: type === 'dum', type });
  }
  if (byHand.size) paintBlock(P, say);
  return { paint: P, rows, bays, blue, seps };
}
/** The piece of a flat polyline between two distances. */
export function cutLine(p, a, b) { if (b - a < 1) return null; const out = []; let s = 0; for (let k = 2; k < p.length; k += 2) { const x = p[k - 2], z = p[k - 1], dx = p[k] - x, dz = p[k + 1] - z, L = Math.hypot(dx, dz); if (L < 1e-6) continue; const e = s + L; if (e > a && s < b) { const t0 = Math.max(0, (a - s) / L), t1 = Math.min(1, (b - s) / L); if (!out.length) out.push(x + dx * t0, z + dz * t0); out.push(x + dx * t1, z + dz * t1); } s = e; } return out.length > 3 ? out : null; }
