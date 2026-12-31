import * as THREE from 'three';
import { KERB } from '../ground.js';
import { H, follow, lies } from '../land.js';
import { finished } from '../kit.js';
import { mat as green } from '../green/mat.js';
import { hash } from '../data.js';
import { RAILING, HEDGE, GATE } from './rules.js';

const RENDER = ['#efe2cc', '#e8b998', '#e9c3a2', '#e2c08c', '#d9cbb3', '#e9cdb4', '#c9a27e', '#f0d9b5', '#f2ece2'].map(c => new THREE.Color(c).toArray());
const TOP = [.9, 2, .55, 1.2], PILLAR = [2, 2.15, 0, 1.4, 2.15];
const HALF = .12, LIP = .04, DEEP = -.35, STEP = 2.6, IRON = 1;
const up = KERB, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

class Masonry {
  constructor(x, z) { this.x = x; this.z = z; this.p = []; this.n = []; this.c = []; this.i = []; }
  quad(a, b, c, d, n, k) { const o = this.p.length / 3; for (const v of [a, b, c, d]) { this.p.push(v[0] - this.x, v[1], v[2] - this.z); this.n.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.c.push(k[0] * 255, k[1] * 255, k[2] * 255, 255); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setIndex(this.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1)); return g; }
}
const shade = (c, k) => c.map(v => Math.min(1, v * k));

/** One stretch of wall between two points. m0, m1: which way, and how far, the wall's own side points at each end, so that corners close. */
function wall(M, a, b, m0, m1, h, c) {
  const l = len(a, b), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, P = (e, o, y) => { const p = e ? b : a, m = e ? m1 : m0; return [p[0] + m[0] * o, up + y, p[1] + m[1] * o]; }, w = HALF, W = HALF + LIP, k = shade(c, 1.06);
  for (const s of [1, -1]) { const N = [nx * s, 0, nz * s], q = (o0, y0, o1, y1, n, c) => s > 0 ? M.quad(P(0, o0 * s, y0), P(1, o0 * s, y0), P(1, o1 * s, y1), P(0, o1 * s, y1), n, c) : M.quad(P(1, o0 * s, y0), P(0, o0 * s, y0), P(0, o1 * s, y1), P(1, o1 * s, y1), n, c); q(w, DEEP, w, h - .07, N, c); q(w, h - .07, W, h - .07, [0, -1, 0], shade(c, .7)); q(W, h - .07, W, h, N, k); }
  M.quad(P(0, W, h), P(1, W, h), P(1, -W, h), P(0, -W, h), [0, 1, 0], k);
}
/** A pillar with its cap. d: along the wall. */
function pillar(M, x, z, d, h, c) {
  const base = H(x, z), P = (q, y) => [q[0], up + y + (y > 0 ? base - H(q[0], q[1]) : 0), q[1]];
  const box = (r, y0, y1, k, lid) => {
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + (d[0] * u - d[1] * v) * r, z + (d[1] * u + d[0] * v) * r]), tip = [x, up + y1 + .07, z];
    for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4], n = [(b[1] - a[1]) / (2 * r), 0, -(b[0] - a[0]) / (2 * r)]; M.quad(P(b, y0), P(a, y0), P(a, y1), P(b, y1), n, k); if (lid) M.quad(P(b, y1), P(a, y1), tip, tip, [n[0] * .3, .954, n[2] * .3], k); }
    if (lid) M.quad(P(C[0], y0), P(C[1], y0), P(C[2], y0), P(C[3], y0), [0, -1, 0], shade(c, .7));
  };
  box(.21, DEEP, h - .15, shade(c, .94)); box(.245, h - .16, h - .09, shade(c, 1.04), true);
}

class Ironwork {
  constructor(x, z) { this.x = x; this.z = z; this.p = []; this.n = []; this.b = []; this.h = []; this.i = []; }
  /** From a to b (either may be anywhere on the ground), y0 .. y1; u0, u1 metres along; wide: of a gate's leaf, 0 for a railing; hinge: [x, z, way it turns, x, z of the gate]. */
  sheet(a, b, y0, y1, u0, u1, wide, hinge) { const l = len(a, b), o = this.p.length / 3, n = [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l]; for (const [q, y, u, v] of [[a, y0, u0, 0], [b, y0, u1, 0], [b, y1, u1, y1 - y0], [a, y1, u0, y1 - y0]]) { this.p.push(q[0] - this.x, up + y, q[1] - this.z); this.n.push(...n); this.b.push(u, v, wide, y1 - y0); this.h.push(...(hinge ? [hinge[0] - this.x, hinge[1] - this.z, hinge[2]] : [0, 0, 0])); this.g ??= []; this.g.push(...(hinge ? [hinge[3], hinge[4]] : [0, 0])); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  geometry() { const g = new THREE.BufferGeometry(), F = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); F('position', this.p, 3); F('normal', this.n, 3); F('aBar', this.b, 4); F('aHinge', this.h, 3); F('aGate', this.g, 2); g.setIndex(this.i); return g; }
}
const GATES = 4, uTurn = { value: Array.from({ length: GATES }, () => new THREE.Vector4(1e9, 0, 0, 0)) }, uDots = { value: 1 };
/** The gates that stand open or move now: [{ x, z, turn 0..1 }]. */
export function swing(L) { for (let i = 0; i < GATES; i++) { const g = L[i]; if (g) uTurn.value[i].set(g.x, g.z, g.turn * g.turn * (3 - 2 * g.turn) * 1.45, 0); else uTurn.value[i].x = 1e9; } }
const TURN = `if (aHinge.z != 0.) for (int i = 0; i < ${GATES}; i++) { if (distance(aGate, uTurn[i].xy) > .2) continue; float a = uTurn[i].z * aHinge.z, c = cos(a), s = sin(a); mat2 r = mat2(c, s, -s, c); transformed.xz = aHinge.xy + r * (transformed.xz - aHinge.xy); TURNED }`;
const TURN_HEAD = `attribute vec4 aBar; attribute vec3 aHinge; attribute vec2 aGate; uniform vec4 uTurn[${GATES}]; varying vec4 vBar;`;
const IRONWORK = `
  float rods(float x, float w, float pitch, float r) { float a = (x - w * .5) / pitch + .5, b = (x + w * .5) / pitch + .5, k = min(2. * r / pitch, 1.), l = .5 - k * .5; return clamp((floor(b) * k + clamp(fract(b) - l, 0., k) - floor(a) * k - clamp(fract(a) - l, 0., k)) * pitch / w, 0., 1.); }
  float strip(float y, float w, float mid, float r) { return clamp((min(y + w * .5, mid + r) - max(y - w * .5, mid - r)) / w, 0., 1.); }
  float iron(vec4 bar, vec2 w, vec2 slant, out float round_) {
    float u = bar.x, v = bar.y, wide = bar.z, H = bar.w, a = 0.; vec2 r = .008 / slant; round_ = 0.;
    if (wide <= 0.) {
      float x = mod(u + .06, .12) - .06, tip = v > .9 ? smoothstep(1., .93, v) * 1.9 : 1.; a = v < 1. ? rods(u, w.x, .12, r.x * tip) : 0.; round_ = clamp(x / max(r.x, 1e-4), -1., 1.);
      float rail = max(strip(v, w.y, .07, r.y * 1.3), max(strip(v, w.y, .72, r.y * 1.2), strip(v, w.y, .86, r.y * 1.3))); if (rail > a) { a = rail; round_ = 0.; }
      vec2 c = vec2(mod(u, .12) - .06, v - .79); float e = max(length(w), .0015), ring = clamp((.007 - abs(length(c) - .046)) / e + .5, 0., 1.) * min(1., .014 / e + .2); if (ring > a) { a = ring; round_ = 0.; }
    } else {
      float pitch = (wide - .08) / max(1., floor((wide - .08) / .12 + .5)), x = u - .04; a = v < H - .03 ? rods(x, w.x, pitch, r.x) : 0.; round_ = clamp((mod(x + pitch * .5, pitch) - pitch * .5) / max(r.x, 1e-4), -1., 1.);
      float edge = max(max(strip(u, w.x, .02, .022), strip(u, w.x, wide - .02, .022)), max(max(strip(v, w.y, .025, .028), strip(v, w.y, H - .16, r.y * 1.8)), strip(v, w.y, H * .46, .028))); if (edge > a) { a = edge; round_ = 0.; }
      if (v < H * .46) { a = 1.; vec2 k = min(vec2(u, v), vec2(wide - u, H * .46 - v)) - .11; round_ = min(k.x, k.y) > 0. && min(k.x, k.y) < .012 ? .55 : 0.; }
    } return a; }`;
const SLANT = 'vec3 iN = normalize(vNormal), iV = normalize(vViewPosition), iU = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), iT = cross(iU, iN); vec3 iS = vec3(abs(dot(iV, iN)), dot(iV, iT), dot(iV, iU)); vec2 slant = max(iS.xx / sqrt(iS.xx * iS.xx + iS.yz * iS.yz + 1e-6), vec2(.09));';
let made = null;
function materials() {
  if (made) return made; const D = THREE.DoubleSide, render = lies(finished('plain', { vertexColors: true, roughness: .9 })); render.name = 'garden walls';
  const iron = lies(new THREE.MeshStandardMaterial({ color: 0x2b2a28, roughness: .55, metalness: .35, side: D, alphaToCoverage: true })); iron.name = 'garden iron';
  const head = s => { Object.assign(s.uniforms, { uTurn, uDots }); };
  iron.onBeforeCompile = s => { head(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TURN_HEAD).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${TURN.replace('transformed.xz = aHinge.xy + r * (transformed.xz - aHinge.xy); TURNED', 'objectNormal.xz = r * objectNormal.xz;')}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvBar = aBar; ${TURN.replace('TURNED', '')}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vBar; uniform float uDots; float ironRound; ${IRONWORK}`).replace('#include <color_fragment>', `#include <color_fragment>\n{ ${SLANT} vec2 w = max(fwidth(vBar.xy), vec2(1e-4)); diffuseColor.a = iron(vBar, w, slant, ironRound); if (diffuseColor.a < .02 || uDots < 1.5 && diffuseColor.a < lGrain(lDot)) discard; if (uDots < 1.5) diffuseColor.a = 1.; }`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 t = normalize(cross((viewMatrix * vec4(0., 1., 0., 0.)).xyz, normal)); normal = normalize(normal * sqrt(max(0., 1. - ironRound * ironRound)) + t * ironRound); }'); }; iron.customProgramCacheKey = () => 'garden-iron';
  const dark = lies(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: D })); dark.onBeforeCompile = s => { head(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TURN_HEAD).replace('#include <begin_vertex>', `#include <begin_vertex>\nvBar = aBar; ${TURN.replace('TURNED', '')}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vBar; ${IRONWORK}`).replace('#include <map_fragment>', '{ float q; vec2 w = max(fwidth(vBar.xy), vec2(1e-4)); if (iron(vBar, w, vec2(1.), q) < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard; }'); }; dark.customProgramCacheKey = () => 'garden-iron-depth';
  const solid = lies(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  const hedge = lies(new THREE.MeshStandardMaterial({ roughness: .8, side: D, alphaToCoverage: true, map: green.map })); hedge.name = 'garden hedges'; hedge.onBeforeCompile = green.onBeforeCompile; hedge.customProgramCacheKey = green.customProgramCacheKey;
  return made = { render, iron, dark, solid, hedge };
}
/** How many looks a dot of the picture gets: with one, thin iron is drawn in a grain. */
export const dots = n => { uDots.value = n; };

/** Everything of one cell. held(x, z): does a house stand there, so that a wall that ends needs no pillar? */
export function* draw(c, walls, held) {
  const M = new Masonry(c.x, c.z), I = new Ironwork(c.x, c.z), G = { p: [], n: [], a: [], i: [], kids: [] }, posts = [], same = (a, b) => a && b && a[2] === b[0] && a[3] === b[1], dir = w => { const l = Math.hypot(w[2] - w[0], w[3] - w[1]); return [(w[2] - w[0]) / l, (w[3] - w[1]) / l]; };
  const post = (x, z, d, h, k) => { for (const q of posts) if (Math.hypot(q[0] - x, q[1] - z) < (h === PILLAR[GATE] && q[3] === h ? .45 : .8)) { if (h > q[3]) { q[3] = h; q[4] = k; } return; } posts.push([x, z, d, h, k]); };
  for (let s = 0, n = 0; s < walls.length;) {
    const [, , , , t, k] = walls[s]; let e = s; if (t !== GATE) while (e + 1 < walls.length && walls[e + 1][4] === t && walls[e + 1][5] === k && same(walls[e], walls[e + 1])) e++; const L = walls.slice(s, e + 1), before = s && same(walls[s - 1], walls[s]) ? walls[s - 1] : null, after = same(walls[e], walls[e + 1]) ? walls[e + 1] : null, c0 = RENDER[k] || RENDER[0], tone = .93 + .12 * hash(s + c.cx * 31 + c.cz * 97, 5), col = shade(c0, tone); s = e + 1;
    if (t === GATE) {
      const w = L[0], d = dir(w), l = Math.hypot(w[2] - w[0], w[3] - w[1]), v = [-d[1] * .06, d[0] * .06], at = q => [w[0] + d[0] * q + v[0], w[1] + d[1] * q + v[1]], mid = [(w[0] + w[2]) / 2, (w[1] + w[3]) / 2], in0 = l > .9 ? .2 : .06, a = at(in0), b = at(l - in0), wide = l - in0 * 2;
      if (wide > 1.7) { const m = at(l / 2); I.sheet(a, m, .06, 1.95, 0, wide / 2, wide / 2, [...a, 1, ...mid]); I.sheet(m, b, .06, 1.95, wide / 2, 0, wide / 2, [...b, -1, ...mid]); } else I.sheet(a, b, .06, 1.95, 0, wide, wide, [...a, 1, ...mid]);
      for (const q of [0, l]) { const p = [w[0] + d[0] * q, w[1] + d[1] * q]; if (!held(...p)) post(...p, d, PILLAR[GATE], col); } continue;
    }
    const D = L.map(dir), P = [[L[0][0], L[0][1]], ...L.map(w => [w[2], w[3]])], m = P.map((_, i) => { const a = D[i - 1] || (before && before[4] !== GATE ? dir(before) : D[0]), b = D[i] || (after && after[4] !== GATE ? dir(after) : D[D.length - 1]), x = -(a[1] + b[1]), z = a[0] + b[0], l = Math.hypot(x, z) || 1, k = Math.min(2.2, 1 / Math.max(.3, (-x * a[1] + z * a[0]) / l)); return [x / l * k, z / l * k]; });
    let along = 0; for (let i = 0; i < L.length; i++) {
      const f = follow([...P[i], ...P[i + 1]]), whole = len(P[i], P[i + 1]), mix = q => { const u = len(P[i], q) / whole; return [0, 1].map(j => u < 1e-4 ? m[i][j] : u > .9999 ? m[i + 1][j] : -D[i][1] * (1 - j) + D[i][0] * j); };
      for (let j = 2; j < f.length; j += 2) { const a = [f[j - 2], f[j - 1]], b = [f[j], f[j + 1]], l = len(a, b); if (l < 1e-3) continue; wall(M, a, b, mix(a), mix(b), TOP[t], col); if (t === RAILING) I.sheet(a, b, TOP[0] - .01, TOP[0] + IRON, along, along + l, 0); along += l; }
    }
    if (t === HEDGE) { hedgeRow(G, c, P, m); for (const [e, s] of [[0, -1], [P.length - 1, 1]]) { const d = D[e ? e - 1 : 0], o = (q, y) => [P[e][0] + m[e][0] * q * s, up + y, P[e][1] + m[e][1] * q * s]; M.quad(o(-HALF - LIP, DEEP), o(HALF + LIP, DEEP), o(HALF + LIP, TOP[t]), o(-HALF - LIP, TOP[t]), [d[0] * s, 0, d[1] * s], col); } } else {
      let from = 0; for (let i = 1; i <= L.length; i++) { const last = i === L.length, bend = !last && D[i - 1][0] * D[i][0] + D[i - 1][1] * D[i][1] < .9; if (!last && !bend) continue; let l = 0; for (let j = from; j < i; j++) l += len(P[j], P[j + 1]); const N = Math.max(1, Math.round(l / STEP)); for (let q = 0; q <= N; q++) { let r = l * q / N, j = from; while (j < i - 1 && r > len(P[j], P[j + 1])) r -= len(P[j], P[j + 1]), j++; const x = P[j][0] + D[j][0] * r, z = P[j][1] + D[j][1] * r; if ((q === 0 && from === 0 || q === N && last) && held(x, z)) continue; post(x, z, D[j], PILLAR[t], col); } from = i; }
    }
    if (++n % 40 === 0) yield;
  }
  let n = 0; for (const q of posts) { pillar(M, ...q); if (++n % 300 === 0) yield; }
  const K = materials(), put = (g, mat, depth, name) => { const o = new THREE.Mesh(g, mat); o.position.set(c.x, 0, c.z); o.castShadow = o.receiveShadow = true; o.customDepthMaterial = depth; o.name = name; c.put(o); };
  yield; if (M.i.length) put(M.geometry(), K.render, K.solid, 'garden walls'); yield; if (I.i.length) put(I.geometry(), K.iron, K.dark, 'garden iron'); yield;
  if (G.i.length) { const g = new THREE.BufferGeometry(), F = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); F('position', G.p, 3); F('normal', G.n, 3); F('aC', G.p, 3); F('aT', G.a, 4); const v = G.p.length / 3, q = new Float32Array(v * 4); for (let i = 0; i < v; i++) q[i * 4] = 8; g.setAttribute('aG', new THREE.BufferAttribute(q, 4)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(v * 2), 2)); g.setIndex(G.i); put(g, K.hedge, K.solid, 'garden hedges'); }
  c.hedges = G.kids;
}

const HEDGE_AT = .62, HEDGE_HALF = .34, HEDGE_TOP = 1.68, LEAF = [.024, .042, .015].map(v => Math.sqrt(v / 2));
/** The solid inside of a clipped hedge, seen from as far as the walls; the leaves themselves are copies of src/models/hedge.js, near by. */
function hedgeRow(G, c, P, m) {
  const off = (i, o) => [P[i][0] + m[i][0] * o, P[i][1] + m[i][1] * o], quad = (a, b, y0, y1, a1, b1, n) => { const o = G.p.length / 3; for (const [q, y] of [[a, y0], [b, y0], [b1, y1], [a1, y1]]) { G.p.push(q[0] - c.x, up + y, q[1] - c.z); G.n.push(...n); G.a.push(...LEAF, y < .5 ? .45 : 1); } G.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (let i = 0; i < P.length - 1; i++) {
    const l = len(P[i], P[i + 1]), d = [(P[i + 1][0] - P[i][0]) / l, (P[i + 1][1] - P[i][1]) / l], v = [-d[1], d[0]], A = HEDGE_AT - HEDGE_HALF, B = HEDGE_AT + HEDGE_HALF, a0 = off(i, A), a1 = off(i, B), b0 = off(i + 1, A), b1 = off(i + 1, B);
    quad(b0, a0, 0, HEDGE_TOP, a0, b0, [-v[0], 0, -v[1]].slice()); quad(a1, b1, 0, HEDGE_TOP, b1, a1, [v[0], 0, v[1]]); quad(a0, b0, HEDGE_TOP, HEDGE_TOP, b1, a1, [0, 1, 0]); if (!i) quad(a0, a1, 0, HEDGE_TOP, a1, a0, [-d[0], 0, -d[1]]); if (i === P.length - 2) quad(b1, b0, 0, HEDGE_TOP, b0, b1, [d[0], 0, d[1]]);
      }
  let l = 0; for (let i = 1; i < P.length; i++) l += len(P[i - 1], P[i]); const n = Math.max(1, Math.round(l / 1.96)), at = r => { let i = 0; while (i < P.length - 2 && r > len(P[i], P[i + 1])) r -= len(P[i], P[i + 1]), i++; const q = r / len(P[i], P[i + 1]), a = off(i, HEDGE_AT), b = off(i + 1, HEDGE_AT); return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; };
  for (let q = 0; q < n; q++) { const a = at(l * q / n), b = at(l * (q + 1) / n), w = len(a, b); if (w > .5) G.kids.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), w / 1.98]); }
}

const BY = [['lime_tree/0', 'nettle_tree/0', 'pagoda_tree/0'], ['holm_oak/0', 'stone_pine/0', 'holm_oak/0'], ['jacaranda/0', 'nettle_tree/0', 'jacaranda/0'], , ['palm/0', 'palm/1', 'palm/0']], SMALL = 'orange_tree/0';
/** One garden tree as src/green/index.js wants it. kinds: grown trees by the order of names; sizes: metres of each. */
export function tree([x, z, h, k], kinds, sizes) {
  const id = Math.round(x * 10) * 7 + Math.round(z * 10), names = Object.keys(sizes), pick = k !== 4 && h < 5 ? SMALL : k === 4 && h < 9 ? 'palm/2' : k === 4 && h > 14 ? 'palm/1' : k === 1 && h < 8 ? 'holm_oak/0' : BY[k][Math.floor(hash(id, 3) * 3)], kind = kinds[names.indexOf(pick)]; if (!kind) return null;
  const sy = Math.min(1.7, Math.max(.45, h / sizes[pick][0])); return { x, z, kind, sx: Math.min(1.35, k === 4 ? .9 + .1 * sy : sy ** .85), sy, scale: sy, tint: hash(id, 5), phase: hash(id, 12), yaw: hash(id, 7) * 6.283, tall: sizes[pick][0] * sy };
}
/** A length of wall one metre high for who looks what can be perched on or climbed over: src/pigeon/world.js. */
export const solid = l => new THREE.Mesh(new THREE.BoxGeometry(l, 1.3, .32).translate(0, .35, 0));
