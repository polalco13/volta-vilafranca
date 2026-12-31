// The tubes between stations: walls, bed, rails, cables, lamps. One mesh for each piece of track of the timetable (from stop to stop), one draw each. Two tracks side by side share a tube.
// The light is worked out in the shader: small lamps at even steps, the head of a train, and the lit windows of a train that glide over the wall beside it.
import * as THREE from 'three';
import { T, track, point } from './timetable.js'; import { breath } from './kit/breath.js';
export const BED = -.27, WIRE = 4.4, CLEARANCE = 2.85; // metres from the rail: the concrete the track lies on, and the bar the current comes from
/** The valley lines run on a metre between the rails. */
export const METRE = /^(L8|S3|S4|S8|S9|R5|R6|R50|R53|R60|R63)$/;
const REACH = 330, STEP = 5, KIND = { wall: 0, bed: 1, rail: 2, iron: 3, cable: 4, lamp: 5, niche: 6, red: 7, green: 8 };

const VERT = `attribute vec4 q; varying vec3 vP, vN, vE; varying vec4 vQ; varying vec2 vU; void main() { vP = position; vN = normal; vQ = q; vU = uv; vE = cameraPosition - (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// q: x across from the middle, y above the rail, half width of the tube, kind; uv: metres along the track, metres round the section; uTr: front, rear, x of a train here, and which way it goes; uWin: how its windows repeat
const FRAG = `precision highp float; varying vec3 vP, vN, vE; varying vec4 vQ; varying vec2 vU; uniform vec4 uTr[3]; uniform vec3 uStone; uniform vec2 uEnds; uniform float uWalk, uSig;
float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); } float fb(vec2 p) { return ns(p) * .5 + ns(p * 2.1 + 7.) * .3 + ns(p * 4.3 + 3.) * .2; }
void main() { int k = int(vQ.w + .5); vec3 n = normalize(vN), v = normalize(vE); float s = vU.x, x = vQ.x, y = vQ.y, W = vQ.z, far = length(vE); vec3 c = uStone, E = vec3(.0035, .0038, .0045), S = vec3(0.); float gl = .04, occ = 1.;
  if (k == 5) { gl_FragColor = vec4(vec3(1., .95, .86) * 5., 0.); return; } if (k == 7 || k == 8) { bool on = (k == 7) == (uSig > .5); gl_FragColor = vec4(k == 7 ? vec3(1., .04, .02) : vec3(.05, 1., .45), 0.) * (on ? vec4(5., 5., 5., 1.) : vec4(.03)); return; }
  float fw = fwidth(s) + fwidth(vU.y);
  if (k == 0) { float ring = abs(fract(s / 1.5 + .5) - .5) * 1.5, soot = fb(vec2(s * .11, vU.y * .5)), run = fb(vec2(s * 1.6, vU.y * .16)); c *= .42 + .8 * fb(vec2(s, vU.y) * .9); c *= mix(1., .4, (1. - smoothstep(.012, .04 + fw, ring)) * (1. - smoothstep(.1, .6, fw))); c *= mix(1., .32, smoothstep(.4, .72, soot)); c *= .8 + .4 * step(.5, h1(vec2(floor(s / 1.5 + .5), floor(vU.y / .9)))) * (1. - smoothstep(.2, .8, fw)); c = mix(c, vec3(.5, .47, .42), smoothstep(.62, .8, run) * .5);
    { float pl = h1(vec2(floor(s / 25.), 7.)), at = (fract(s / 25.) - .3 - pl * .4) * 25., up = y - 1.62; if (x * (pl - .5) > 0.) { float in1 = step(abs(at), .19) * step(abs(up), .12); c = mix(c, vec3(.62, .62, .58), in1); c = mix(c, vec3(.05), in1 * step(abs(up), .055) * step(.45, fract(at * 9.)) * step(abs(at), .13)); } }  c *= mix(.6, 1., smoothstep(-.3, .9, y)); gl = .12 * smoothstep(.6, .8, run); }
  else if (k == 1) { float t = abs(fract(s / .72) - .5) * .72, slab = smoothstep(.13, .15 + fw, .36 - t); c = mix(vec3(.105, .1, .092), vec3(.06, .055, .05), fb(vec2(s, x) * 3.)); float g = min(abs(abs(x - uTr[2].w) - 0.), 9.); c *= .8 + .4 * ns(vec2(s * 14., x * 14.)); c = mix(c, c * 1.35, (1. - slab) * .5);
    if (uWalk != 0.) {
      float edge = W - x * uWalk, line = 1. - smoothstep(.045, .055 + fw, abs(edge - 1.12));
      c = mix(c, vec3(.32, .3, .26), .72 * (1. - smoothstep(1.11, 1.15, edge)));
      c = mix(c, vec3(.93, .64, .11), line * (1. - smoothstep(.12, .5, fw)));
    } }
  else if (k == 2) { c = vec3(.3); gl = .7; } else if (k == 3) { c = vec3(.05, .048, .045); } else if (k == 4) { c = mix(vec3(.03), vec3(.07, .065, .06), step(.55, h1(vec2(floor(y * 5.), 3.)))); gl = .35; } else if (k == 6) { c = vec3(.012); }
  // small lamps: one side, then the other
  for (int i = 0; i < 4; i++) { float sd = i < 2 ? -1. : 1., o = sd < 0. ? 0. : 5., L = 10., b = floor((s - o) / L + (i % 2 == 0 ? 0. : 1.)) * L + o; if (b < uEnds.x || b > uEnds.y) continue; vec3 d = vec3(sd * (W - .16) - x, 2.25 - y, b - s); float l2 = dot(d, d) + .03, l = sqrt(l2); vec3 tng = vec3(0.); float nx = dot(n.xz, vec2(1., 0.)); float side = k == 0 ? max(0., dot(normalize(vec2(-x, 2.6 - y) + 1e-4), d.xy / l)) + .12 * step(l, 1.2) : max(0., k == 1 || k == 2 ? d.y / l : .5); E += vec3(1., .9, .74) * side * .42 / l2; if (gl > .3) S += vec3(1., .9, .74) * .02 / (abs(d.z) * .3 + .2); }
  // trains
  for (int i = 0; i < 3; i++) { vec4 t = uTr[i]; if (t.x == t.y) continue; float g = sign(t.x - t.y), a = (s - t.x) * g, dx = abs(x - t.z), len = abs(t.x - t.y);
    if (a > 0. && a < 90.) { float r = length(vec3(a, x - t.z, y - 1.4)), beam = exp(-pow(length(vec2(x - t.z, y - 1.1)) / (.35 + a * .2), 2.)); E += vec3(.95, .98, 1.) * beam * min(2.2, 26. / (r * r + 4.)) * (k == 0 ? .5 + 1.2 / (1. + a * .3) : .55); if (gl > .3) S += vec3(1.) * 2.4 * beam * exp(-a * .03); }
    if (a > -len - 14. && a < 0. && a < -len) { float b = -len - a; E += vec3(1., .04, .02) * .1 * exp(-b * .35); }
    if (a < 0. && a > -len) { float w = smoothstep(.2, .32, abs(fract(-a / 4.24 + .02) - .5)) , hi = smoothstep(.9, 1.7, y) * smoothstep(4.3, 2.6, y), gap = max(dx - 1.36, .12); float q = mix(.55, w, clamp(1.4 / (gap + .4), 0., 1.)); E += vec3(1., .97, .9) * q * (hi * .95 + .05) / (gap * .75 + .5) * step(.8, abs(x - t.z)); if (dx < 1.5 && y < .4) occ = .25; } }
  // the platform's light falls into the mouth
  float m = min(s - uEnds.x, uEnds.y - s); E += vec3(.9, .88, .82) * .3 * exp(-max(m, 0.) * .22);
  if (k == 2) { float r = pow(1. - abs(dot(n, v)), 3.); c = mix(vec3(.05, .04, .035), vec3(.4), step(.5, n.y)); S *= step(.5, n.y); }
  vec3 o = (c * E * 1.2 + S * c * .8 + E * gl * .1) * occ; gl_FragColor = vec4(o, 1.); }`;

/** Where platforms lie: middle of the platform and half its length, for every stop of the rails. half(station id) may answer later. */
const halves = new Map();
export function half(id) { const h = halves.get(id); if (h !== undefined) return h; halves.set(id, null); fetch(`./data/transit/stations/${id}.json`).then(r => r.ok ? r.json() : null).catch(() => null).then(j => halves.set(id, j?.parts ? Object.fromEntries(j.parts.map(p => [p.line, p.reach || (p.length || 90) / 2])) : Object.fromEntries((T.stations.get(id)?.lines || []).map(l => [l, /^L\d/.test(l) && !/^L([678]|12)$/.test(l) ? 45 : 42]))) /* as bare() of the kit */); return null; }
export const halfOf = (stop, lines) => { const h = halves.get(stop.station); if (!h) return null; for (const l of lines) for (const k in h) if (k.split(/[\/:, ]+/).some(q => q === l || q === l.replace(/[NS]$/, ''))) return h[k]; return Object.values(h)[0] ?? 0; };

/** Piece p as the trains of track t run on it: a station may have laid its rails anew (settle of Urquinaona). */
function laid(W, t, p) {
  if (!t.settled) return null; const n = T.pieces[p].done.x.length, L = [t.tail, ...t.pieces, t.head]; let a = 0; for (const q of L) { if (q === p) break; a += T.pieces[q].done.x.length - 1; }
  const cut = v => { const o = v.slice(a, a + n); return p === t.tail ? o.reverse() : o; }; return { x: cut(W.x), y: cut(W.y), z: cut(W.z), about: T.pieces[p].done.about };
}

export class Tunnels {
  constructor(below) { this.below = below; this.on = new Map(); this.home = new THREE.Group(); this.home.name = 'tunnels'; below.scene.add(this.home); this.t = 9; this.queue = []; }
  /** Every piece of rail as a way with metres of its own, and a coarse grid to find it by. */
  survey() { return this.found ??= this.count(); }
  async count() { // beside the game, a track at a time
    const all = T.pieces.map(() => null), grid = new Map(), stops = [], seen = new Set();
    for (const [i, t] of T.tracks.entries()) { await breath(); const L = t.lines.map(q => typeof q === 'number' ? T.lines[q].id : q.id || q); if (T.lines.find(l => l.id === L[0])?.kind === 'bus') continue; const W = track(i); let m = T.pieces[t.tail]?.done ? this.len(t.tail) : 0; for (const p of [t.tail, ...t.pieces, t.head]) { const q = T.pieces[p]?.done; if (!q) continue; const o = all[p] ||= { i: p, q: laid(W, t, p) || q, lines: new Set(), stops: [], tail: p === t.tail }; L.forEach(l => o.lines.add(l)); if (!seen.has(p)) { seen.add(p); const q = o.q, n = q.x.length; o.m = new Float32Array(n); for (let k = 1; k < n; k++) o.m[k] = o.m[k - 1] + Math.hypot(q.x[k] - q.x[k - 1], q.z[k] - q.z[k - 1]); for (let k = 0; k < n; k += 3) { const key = Math.floor(q.x[k] / 64) + '_' + Math.floor(q.z[k] / 64); if (!grid.has(key)) grid.set(key, new Set()); grid.get(key).add(p); } } }
      for (const s of t.stops) { const c = this.point(W, s.m - (t.length || 86) / 2); stops.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 2 && Math.abs(q.y - c.y) < 2) || stops.push({ ...c, stop: s.stop, lines: L, ends: t.stub?.station === s.stop.station ? t.stub.ends : null }); } }
    Object.assign(this, { P: all, grid, stops });
  }
  len(p) { const q = T.pieces[p].done; let m = 0; for (let k = 1; k < q.x.length; k++) m += Math.hypot(q.x[k] - q.x[k - 1], q.z[k] - q.z[k - 1]); return m; }
  point(W, m) { const M = W.m; let k = 0, h = M.length - 1; while (h - k > 1) { const q = k + h >> 1; M[q] <= m ? k = q : h = q; } const t = Math.max(0, Math.min(1, (m - M[k]) / (M[h] - M[k] || 1))), l = Math.hypot(W.x[h] - W.x[k], W.z[h] - W.z[k]) || 1; return { x: W.x[k] + (W.x[h] - W.x[k]) * t, z: W.z[k] + (W.z[h] - W.z[k]) * t, y: W.y[k] + (W.y[h] - W.y[k]) * t, tx: (W.x[h] - W.x[k]) / l, tz: (W.z[h] - W.z[k]) / l }; }
  near(x, z, r) { const S = new Set(), n = Math.ceil(r / 64), a = Math.floor(x / 64), b = Math.floor(z / 64); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const p of this.grid.get((a + i) + '_' + (b + j)) || []) S.add(p); return S; }
  /** Nearest point of piece o to x, z: { m, d (to the right), y } */
  locate(o, x, z, from = 0, to = o.m.length - 1) { const q = o.q; let b = null, bd = 1e9; for (let k = from; k < to; k++) { const ax = q.x[k], az = q.z[k], dx = q.x[k + 1] - ax, dz = q.z[k + 1] - az, l2 = dx * dx + dz * dz || 1e-6, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez; if (d < bd) { bd = d; const l = Math.sqrt(l2); b = { m: o.m[k] + l * t, d: (ez * dx - ex * dz) / l, r: Math.sqrt(d), y: q.y[k] + (q.y[k + 1] - q.y[k]) * t, tx: dx / l, tz: dz / l, k }; } } return b; }
  /** Beside the game: what is wanted round x, z is built, what is far goes. */
  follow(x, z, y) {
    if (!this.grid) { this.survey(); return; } const want = new Set(); for (const p of this.near(x, z, REACH)) { const o = this.P[p], b = this.locate(o, x, z); if (b && b.r < REACH && Math.abs(b.y - y) < 40) want.add(p); }
    for (const [p, c] of this.on) if (!want.has(p) && c.mesh) { const b = this.locate(this.P[p], x, z); if (b.r > REACH + 60) { this.home.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh.material.dispose(); this.on.delete(p); } }
    for (const p of want) if (!this.on.has(p)) { const o = this.P[p]; let wait = false; for (const s of this.stops) if (Math.hypot(s.x - x, s.z - z) < REACH + 500 && s.stop.station && halves.get(s.stop.station) == null) { half(s.stop.station); if (halves.get(s.stop.station) === null) wait = true; } if (wait) continue; const c = { mesh: null }; this.on.set(p, c); this.build(o, c); }
  }
  async build(o, c) { /* a piece ends at stations far from her: their platforms must be known before it is cut */
    await breath();
    for (const s of this.stops) { if (!s.stop.station) continue; const b = this.locate(o, s.x, s.z); if (!b || b.r > 90) continue; half(s.stop.station); for (let i = 0; i < 150 && halves.get(s.stop.station) === null; i++) await new Promise(q => setTimeout(q, 20)); }
    const m = await this.mesh(o); if (!m) { c.mesh = new THREE.Mesh(); return; } this.home.add(m); c.mesh = m; c.o = o; }
  async mesh(o) {
    const it = this.make(o);
    await breath();
    let r;
    while (!(r = it.next()).done) await breath();
    if (r.value) await this.below.ready(r.value);
    return r.value;
  }
  async passage(W, a, b, side) {
    await this.survey();
    const start = Math.min(a, b), end = Math.max(a, b), n = Math.ceil((end - start) / STEP);
    const m = [], q = { x: [], y: [], z: [], about: [] };
    for (let i = 0; i <= n; i++) {
      const s = (end - start) * i / n, p = point(W, start + s);
      m.push(s); q.x.push(p.x); q.y.push(p.y); q.z.push(p.z);
    }
    for (const [at, kind] of W.about) {
      if (at >= end) break;
      if (at <= start) q.about.length = 0;
      q.about.push(Math.max(0, at - start), T.kinds.indexOf(kind));
    }
    const o = { i: -1, q, m, walk: side };
    return { o, mesh: await this.mesh(o) };
  }
  /** Shapes of one piece: samples along it, each knowing its neighbour track, cut where platforms stand. */
  *make(o) {
    const { q } = o, apart = [...o.lines || []].some(l => METRE.test(l)) ? .536 : .7517, L = o.m[o.m.length - 1], S = [], others = new Set(), O = [q.x[0], q.y[0], q.z[0]]; for (let k = 0; k < q.x.length; k += 4) for (const p of this.near(q.x[k], q.z[k], 20)) if (p !== o.i) others.add(p); yield; const pieces = [...others].map(p => this.P[p]).filter(Boolean), cuts = [0, L]; for (let i = 0; i < (q.about || []).length; i += 2) cuts.push(q.about[i]);
    const past = s => { /* a piece may begin or end inside a station whose middle lies on its neighbour: the metre of that middle, counted on beyond the end */ const b = this.locate(o, s.x, s.z); if (!b || Math.abs(b.y - s.y) > 2.5) return null; if (b.r < 3) return b.m; const end = b.m < .5 ? 0 : b.m > L - .5 ? q.x.length - 1 : -1; if (end < 0 || b.r > 160) return null; const k = end ? end - 1 : 1, l = Math.hypot(q.x[end] - q.x[k], q.z[end] - q.z[k]) || 1, ux = (q.x[end] - q.x[k]) / l, uz = (q.z[end] - q.z[k]) / l, dx = s.x - q.x[end], dz = s.z - q.z[end], on = dx * ux + dz * uz; return on > 0 && Math.abs(dx * uz - dz * ux) < 3 + on * .06 ? end ? L + on : -on : null; }, stops = o.walk ? [] : this.stops.map(s => { const m = past(s), h = halfOf(s.stop, s.lines) || 0, e = s.ends?.map(past); /* some stations build the first metres of their tunnels themselves */ return e && e[0] !== null && e[1] !== null ? { m: (e[0] + e[1]) / 2, h: Math.abs(e[1] - e[0]) / 2 } : { m, h }; }).filter(s => s.m !== null && s.h); for (const s of stops) cuts.push(s.m - s.h, s.m + s.h); const inStop = m => stops.some(s => Math.abs(m - s.m) < s.h - .01), ms = [...new Set([...Array.from({ length: Math.ceil(L / STEP) }, (_, i) => i * STEP), ...cuts].filter(m => m >= 0 && m <= L).map(m => +m.toFixed(2)))].sort((a, b) => a - b); yield;
    const W = { m: o.m, x: q.x, y: q.y, z: q.z }; let hint = new Map(); for (const m of ms) { const p = this.point(W, m); let twin = null, mine = true; for (const w of pieces) { const h = hint.get(w.i), b = h !== undefined ? this.locate(w, p.x, p.z, Math.max(0, h - 5), Math.min(w.m.length - 1, h + 6)) : this.locate(w, p.x, p.z); if (!b) continue; hint.set(w.i, b.k); if (b.r > 12) { hint.delete(w.i); continue; } if (Math.abs(b.y - p.y) > 1.6) continue; if (b.r < .7) { if (w.i < o.i) mine = false; } else if (b.r < 8.6 && (!twin || b.r < Math.abs(twin.d))) { const nx = b.tx * p.tx + b.tz * p.tz, side = nx < 0 ? b.d : -b.d; if (!o.walk || side * o.walk < 0) twin = { d: side, i: w.i }; } } if (twin && twin.i < o.i) mine = false; S.push({ ...p, m, mine, D: twin?.d || 0 }); if (S.length % 24 === 0) yield; }
    const ab = q.about || [0, 0], kindAt = m => { let k = 0; for (let i = 0; i < ab.length; i += 2) if (m >= ab[i]) k = ab[i + 1]; return T.kinds[k]; };
    const P = [], N = [], Q = [], UV = [], I = []; let any = false; const v = (s, x, y, nx, ny, w, k, u) => { P.push(s.x - s.tz * x - O[0], s.y + y - O[1], s.z + s.tx * x - O[2]); N.push(-s.tz * nx, ny, s.tx * nx); Q.push(x, y, w, k); UV.push(s.m, u); return P.length / 3 - 1; };
    const runs = []; let cur = null; for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1], mid = (a.m + b.m) / 2, ok = a.mine && b.mine && !inStop(mid) && /tube|box/.test(kindAt(mid)); if (ok) { if (!cur) runs.push(cur = [a]); cur.push(b); } else cur = null; } // right of the track is +x: normal (-tz, tx)
    for (const R of runs) {
      any = true; const box = kindAt((R[0].m + R.at(-1).m) / 2) === 'box', sec = s => { const c = s.D / 2, w = Math.abs(s.D) / 2 + (o.walk ? CLEARANCE : 2.05), L = [], top = box ? 4.75 : 4.3 + Math.min(1.1, w * .24); if (box) L.push([w, BED, -1, 0], [w, top, -1, 0], [w, top, 0, -1], [-w, top, 0, -1], [-w, top, 1, 0], [-w, BED, 1, 0]); else { L.push([w, BED, -1, 0], [w, 1.9, -1, 0]); for (let i = 1; i < 12; i++) { const a = i / 12 * Math.PI, C = Math.cos(a), Z = Math.sin(a); L.push([w * Math.sign(C) * Math.abs(C) ** .72, 1.9 + (top - 1.9) * Z ** .8, -C, -Z]); } L.push([-w, 1.9, 1, 0], [-w, BED, 1, 0]); } return { c, w, L, top }; };
      let prev = null, bedP = null; const cab = [[1.15, 0], [1.4, .04], [1.62, 0], [3.0, .05], [3.18, .02]]; let cp = null, rp = null; for (const s of R) {
        const { c, w, L } = sec(s); let u = 0; const row = L.map((p, i) => { if (i) u += Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]); return v(s, p[0], p[1], p[2], p[3], w, KIND.wall, u); }); for (let i = row.length - L.length; i < row.length; i++) { const j = row[i]; const x = Q[j * 4]; P[j * 3] += -s.tz * c; P[j * 3 + 2] += s.tx * c; } if (prev) for (let i = 0; i < row.length - 1; i++) { const a = prev[i], b = prev[i + 1], d = row[i], e = row[i + 1]; I.push(a, b, e, a, e, d); } prev = row;
        const bed = [w, -w].map(x => { const j = v(s, x, BED, 0, 1, w, KIND.bed, x); P[j * 3] += -s.tz * c; P[j * 3 + 2] += s.tx * c; return j; }); if (bedP) I.push(bedP[0], bed[0], bed[1], bedP[0], bed[1], bedP[1]); bedP = bed;
        const line = []; for (const t of s.D ? [-c, c] : [0]) { for (const g of [-apart, apart]) for (const [a, b, k] of [[.036, 0, KIND.rail], [.075, -.08, KIND.iron]]) line.push([[t + g - a, BED, -1, 0], [t + g - a, b, -1, 0], [t + g - a, b, 0, 1], [t + g + a, b, 0, 1], [t + g + a, b, 1, 0], [t + g + a, BED, 1, 0]].map(z => [...z, k])); line.push([[t - .05, WIRE + .09, -1, 0], [t - .05, WIRE, -1, 0], [t - .05, WIRE, 0, -1], [t + .05, WIRE, 0, -1], [t + .05, WIRE, 1, 0], [t + .05, WIRE + .09, 1, 0]].map(z => [...z, KIND.iron])); }
        const rows = line.map(l => l.map(z => { const j = v(s, z[0], z[1], z[2], z[3], w, z[4], 0); P[j * 3] += -s.tz * c; P[j * 3 + 2] += s.tx * c; return j; })); if (rp && rp.length === rows.length) rows.forEach((r, k) => { const p = rp[k]; for (let i = 0; i < r.length - 1; i += 1) { if (i === 1 || i === 3) continue; const wire = k % 5 === 4; wire ? I.push(p[i], p[i + 1], r[i + 1], p[i], r[i + 1], r[i]) : I.push(p[i], r[i + 1], p[i + 1], p[i], r[i], r[i + 1]); } }); rp = rows;
        const cs = []; for (const sd of [-1, 1]) for (const [y, o2] of cab) { const sag = Math.round(s.m / STEP) % 2 ? .06 + o2 * .6 : 0, X = sd * (w - .1 - o2 * .5 - (y > 2.5 ? .16 + (y - 2.5) * .3 : 0)), ring = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI * 2, C = Math.cos(a), Z = Math.sin(a); const j = v(s, X + C * .032, y - sag + Z * .032, C, Z, w, KIND.cable, i); P[j * 3] += -s.tz * c; P[j * 3 + 2] += s.tx * c; ring.push(j); } cs.push(ring); } if (cp) cs.forEach((r, k) => { const p = cp[k]; for (let i = 0; i < 5; i++) I.push(p[i], r[i], r[i + 1], p[i], r[i + 1], p[i + 1]); }); cp = cs; if (P.length % 9 === 0) yield;
      }
      // lamps, brackets, niches, signals: small boxes set along it
      const at = m => { let i = 0; while (i < R.length - 2 && R[i + 1].m < m) i++; const a = R[i], b = R[i + 1], t = (m - a.m) / (b.m - a.m || 1), g = (p, r) => p + (r - p) * t; return { x: g(a.x, b.x), y: g(a.y, b.y), z: g(a.z, b.z), tx: a.tx, tz: a.tz, m, D: g(a.D, b.D) }; }, boxAt = (m, X, y, hx, hy, hz, k) => { const s = at(m), { c, w } = sec(s), cx = X * w + c - Math.sign(X) * hx, F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; for (const f of F) { const a = f[0] ? [0, 1, 0] : [1, 0, 0], b = [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]], j = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, r]) => { const d = [0, 1, 2].map(i => f[i] + a[i] * p + b[i] * r), dx = cx + d[0] * hx, dy = y + d[1] * hy, dz = d[2] * hz; P.push(s.x - s.tz * dx + s.tx * dz - O[0], s.y + dy - O[1], s.z + s.tx * dx + s.tz * dz - O[2]); N.push(-s.tz * f[0] + s.tx * f[2], f[1], s.tx * f[0] + s.tz * f[2]); Q.push(dx - c, y + dy - y, w, k); UV.push(m + dz, 0); return P.length / 3 - 1; }); I.push(j[0], j[1], j[2], j[0], j[2], j[3]); } };
      const m0 = R[0].m, m1 = R.at(-1).m; for (let m = Math.ceil(m0 / 10) * 10; m < m1; m += 5) { const sd = m % 10 === 0 ? -1 : 1; boxAt(m, sd, 2.25, .05, .05, .32, KIND.lamp); boxAt(m, sd, 2.33, .06, .03, .36, KIND.iron); } yield; for (let m = m0 + 2.5; m < m1; m += STEP) for (const sd of [-1, 1]) boxAt(m, sd, 1.4, .04, .4, .03, KIND.iron); for (let m = m0 + 37; m < m1 - 20; m += 75) for (const sd of [-1, 1]) boxAt(m, sd, 1.0, .012, 1.05, .45, KIND.niche); for (const [m, sd] of [[m0 + 6, 1], [m1 - 6, 1]]) if (m1 - m0 > 30) { boxAt(m, sd, 2.62, .12, .34, .1, KIND.iron); boxAt(m + .001, sd * .985, 2.8, .07, .07, .115, KIND.red); boxAt(m + .001, sd * .985, 2.55, .07, .07, .115, KIND.green); } yield;
      o.ends = [runs[0][0].m, m1]; }
    if (!any) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1)); yield; g.computeBoundingSphere();
    const u = { uTr: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uStone: { value: new THREE.Color(0x6d675d) }, uEnds: { value: new THREE.Vector2(...o.ends) }, uWalk: { value: o.walk || 0 }, uSig: { value: 0 } }, mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }); mat.landKind = 3; mat.name = 'tunnel'; const mesh = new THREE.Mesh(g, mat); mesh.position.set(...O); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.updateMatrixWorld(true); mesh.name = 'tunnel ' + o.i; return mesh;
  }
  /** Tells each tube which trains are in it. L: [{ x, z, y, bx, bz, by }] fronts and rears. */
  light(L) { const passage = this.below.tunnelWalk?.walk?.passage; for (const c of passage ? [passage] : this.on.values()) { if (!c.o || !c.mesh) continue; const U = c.mesh.material.uniforms.uTr.value, o = c.o, R = c.mesh.geometry.boundingSphere, m = c.mesh.position; let n = 0; for (const t of L) { if (n > 2) break; if (Math.hypot(t.x - m.x - R.center.x, t.z - m.z - R.center.z) > R.radius + 130) continue; const a = this.along(o, t.x, t.z), b = this.along(o, t.bx, t.bz); if (!a || !b || Math.abs(a.y - t.y) > 3 || Math.min(a.r, b.r) > 9) continue; const tw = o.twin; U[n++].set(a.m + a.over, b.m + b.over, (a.r < 9 ? a.d : b.d) - this.mid(o, a.m), 0); } for (; n < 3; n++) U[n].set(0, 0, 0, 0); } }
  /** As locate, but runs on past both ends. */
  along(o, x, z) { const b = this.locate(o, x, z), q = o.q, n = o.m.length - 1; if (!b) return null; b.over = 0; if (b.m <= .01 || b.m >= o.m[n] - .01) { const e = b.m <= .01 ? 0 : n, t = (x - q.x[e]) * b.tx + (z - q.z[e]) * b.tz; b.over = t; b.r = Math.abs(b.d = (z - q.z[e]) * b.tx - (x - q.x[e]) * b.tz); if (Math.abs(t) > 140) return null; } return b; }
  mid(o) { return o.half ??= (() => { let s = 0, n = 0; const k = o.m.length >> 1, p = { x: o.q.x[k], z: o.q.z[k] }; for (const w of this.near(p.x, p.z, 20)) { if (w === o.i) continue; const b = this.locate(this.P[w], p.x, p.z), a = b && this.locate(o, p.x + 0, p.z + 0); if (b && b.r > .7 && b.r < 8.6 && Math.abs(b.y - o.q.y[k]) < 1.6) { const nx = b.tx * a.tx + b.tz * a.tz; s = nx < 0 ? b.d : -b.d; n = 1; break; } } return n ? s / 2 : 0; })(); }
}
