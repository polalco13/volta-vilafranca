import * as THREE from 'three';
import { U } from '../data.js';
import { aloof } from '../land.js';
import { SIZE } from './bore.js';

const ROAD = 0, WALL = 1, CEILING = 2, LAMP = 3, STONE = 4, PITCH = 8, TUBE = 1.5, HANG = .14, OUT = 2.35, DAY = 9, BOUNCE = .3;
const { half: HALF, wall: W, clear: CLEAR, rail: RAIL } = SIZE, FULL = HALF + W;

class Sheet {
  constructor() { this.P = []; this.N = []; this.T = []; this.L = []; this.I = []; }
  /** rows: lines of corners [x, y, z, u, v, lamps, day], one behind the other; n(i): the normal of row i. */
  skin(rows, kind, n) { const b = this.P.length / 3, w = rows[0].length; rows.forEach((r, i) => { const N = n(i); for (const [x, y, z, u, v, l = 0, d = 1] of r) { this.P.push(x, y, z); this.N.push(...N); this.T.push(u, v, kind); this.L.push(l, d); } }); for (let i = 1; i < rows.length; i++) for (let j = 1; j < w; j++) { const q = b + i * w + j, t = [q - w - 1, q - w, q - 1, q - w, q, q - 1]; this.I.push(...(this.faces(t, b) ? t : [t[0], t[2], t[1], t[3], t[5], t[4]])); } }
  /** Do the corners of t turn the way their normal looks? */
  faces([a, b, c]) { const p = i => this.P.slice(i * 3, i * 3 + 3), [A, B, C] = [a, b, c].map(p), u = B.map((v, i) => v - A[i]), w = C.map((v, i) => v - A[i]), n = this.N.slice(a * 3, a * 3 + 3); return (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] > 0; }
  mesh(mat) { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.P, 3], ['normal', this.N, 3], ['aT', this.T, 3], ['aL', this.L, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.I); return new THREE.Mesh(g, mat); }
}

const MADE = `
varying vec3 vT; varying vec2 vL; uniform sampler2D tNoise; uniform float uWet;
float line(float d, float w) { float a = fwidth(d) + 1e-4; return 1. - smoothstep(w - a, w + a, abs(d)); }
vec3 made() {
  float k = floor(vT.z + .5); vec3 n1 = texture2D(tNoise, vT.xy / 3.1).rgb, n2 = texture2D(tNoise, vT.xy / vec2(23., 11.)).rgb;
  if (k == 0.) { vec3 c = vec3(.062, .062, .065) * (.7 + .6 * n2.r) * (.85 + .3 * n1.g); float u = mod(vT.x, 9.) - 4.5, worn = .55 + .45 * smoothstep(.25, .6, n1.r); c *= 1. - .18 * exp(-pow((abs(abs(vT.y) - 1.65) - .8) / .3, 2.));
    c = mix(c, vec3(.56), worn * max(line(vT.y, .06) * step(abs(u), 1.75), line(abs(vT.y) - ${(HALF - .38).toFixed(2)}, .07))); return c; }
  if (k == 1.) { float joint = line(mod(vT.x, 4.) - 2., .012), up = vT.y; vec3 c = mix(vec3(.36, .35, .33), vec3(.52, .51, .47), smoothstep(.55, .57, up) * (1. - smoothstep(2.6, 2.62, up))); c = mix(c, vec3(.16), 1. - smoothstep(.5, .52, up)); c *= .78 + .44 * n2.g; c *= 1. - .35 * smoothstep(.45, .75, texture2D(tNoise, vec2(vT.x / 2.7, up / 31.)).r) * smoothstep(.2, 2.6, up); return c * (1. - .6 * joint); }
  if (k == 2.) return vec3(.2, .195, .185) * (.75 + .5 * n2.r) * (1. - .5 * line(mod(vT.x, 4.) - 2., .02));
  if (k == 4.) return vec3(.42, .41, .385) * (.75 + .5 * n2.r) * (1. - .4 * line(mod(vT.x, 4.) - 2., .012));
  return vec3(1.);
}`;
const BEAM = `
varying vec3 vAt, vUp; uniform vec3 uBeam, uBeamAt, uBeamTo; uniform vec4 uBeamIs;
vec3 beam() { vec3 l = uBeamAt - vAt; float d = length(l); l /= d; float far = clamp(1. - pow(d / uBeamIs.w, 4.), 0., 1.); return uBeam * max(dot(l, normalize(vUp)), 0.) * smoothstep(uBeamIs.x, uBeamIs.y, dot(-l, uBeamTo)) * far * far / max(pow(d, uBeamIs.z), .01); }
`;
const share = (m, noise, more, key) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, { tNoise: { value: noise }, uWet: U.uWet, ...more }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aT; attribute vec2 aL; varying vec3 vT; varying vec2 vL;' + (key === 'in' ? ' varying vec3 vAt, vUp;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = aT; vL = aL;' + (key === 'in' ? ' vAt = position; vUp = normal;' : '')); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLamp, uSky;' + (key === 'in' ? BEAM : '') + MADE).replace('#include <map_fragment>', key === 'in' ? 'diffuseColor.rgb = vT.z > 2.5 && vT.z < 3.5 ? uLamp * 2.2 : made() * (uLamp * vL.x + uSky * vL.y + beam());' : 'diffuseColor.rgb = made() * mix(1., vT.z < .5 ? .6 : .8, uWet) * vL.y;'); if (key === 'out') s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .45, uWet);'); }; m.customProgramCacheKey = () => 'tunnel ' + key; return aloof(m); };

/** The two materials and what lights the inside: lamp, sky (colours). */
export function materials(noise) {
  const light = { uLamp: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uBeam: { value: new THREE.Color(0, 0, 0) }, uBeamAt: { value: new THREE.Vector3() }, uBeamTo: { value: new THREE.Vector3() }, uBeamIs: { value: new THREE.Vector4(1, 1, 1, 1) } };
  const own = { light, open: share(new THREE.MeshStandardMaterial({ roughness: .92 }), noise, light, 'out'), inside: share(new THREE.MeshBasicMaterial(), noise, light, 'in'), dark: aloof(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })), depth: aloof(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })) };
  for (const k of ['open', 'inside', 'dark']) own[k].userData.noStandIn = true; return own;
}

export function buildBore(b, M, ground) {
  const open = new Sheet(), inn = new Sheet(), side = s => { const [x, z] = b.at(s, 1), [u, w] = b.at(s); return [x - u, 0, z - w]; }, times = (v, k) => v.map(q => q * k), point = (s, off, y) => { const [x, z] = b.at(s, off); return [x, y, z]; }, land = (s, off) => ground(...b.at(s, off)), up = [0, 1, 0];
  const lamps = []; for (let s = b.a + 4; s < b.b - 3; s += PITCH) for (const k of [-1, 1]) lamps.push([s, k * OUT]);
  const lit = (s, off, y, [na, no, nu]) => { let sum = BOUNCE * Math.min(1, .35 + Math.min(s - b.a, b.b - s) / 10); for (const [ls, lo] of lamps) { const a = ls - s; if (Math.abs(a) > 22) continue; const o = lo - off, h = CLEAR - HANG - y, d2 = a * a + o * o + h * h + .05, d = Math.sqrt(d2), face = Math.max(0, (a * na + o * no + h * nu) / d), down = .25 + .75 * Math.max(0, h / d); sum += 5.2 * face * down / d2; } return sum; };
  const day = s => { const d = Math.min(s - b.a, b.b - s); return Math.exp(-d / DAY); };
  for (const [a, e] of [[0, b.a], [b.b, b.long]]) {
    const S = b.steps(a, e), shade = s => 1 - .35 * Math.min(1, (land(s, 0) - b.floor(s)) / 4.5);
    open.skin(S.map(s => [-1, -.5, 0, .5, 1].map(k => [...point(s, k * HALF, b.height(s, k * HALF)), s, k * HALF, 0, shade(s)])), ROAD, () => up);
    for (const k of [-1, 1]) {
      const top = s => Math.max(land(s, k * HALF), land(s, k * FULL)) + RAIL, low = s => b.height(s, k * HALF);
      open.skin(S.map(s => { const h = top(s) - low(s); return [0, .5, 1].map(t => [...point(s, k * HALF, low(s) + h * t), s, h * t, 0, shade(s) + (1 - shade(s)) * t]); }), WALL, i => times(side(S[i]), -k));
      open.skin(S.map(s => [HALF, FULL].map(o => [...point(s, k * o, top(s)), s, o])), STONE, () => up);
      open.skin(S.map(s => [[...point(s, k * FULL, land(s, k * FULL) - .4), s, 0], [...point(s, k * FULL, top(s)), s, RAIL + .4]]), STONE, i => times(side(S[i]), k));
      const end = a ? b.long : 0, dir = [Math.sin(b.yaw(end)), 0, -Math.cos(b.yaw(end))]; open.skin([HALF, FULL].map(o => [[...point(end, k * o, land(end, k * o) - .4), o, 0], [...point(end, k * o, top(end)), o, RAIL + .4]]), STONE, () => times(dir, a ? 1 : -1));
    }
    const m = a ? b.b : b.a, back = m + (a ? -W : W), out = [Math.sin(b.yaw(m)), 0, -Math.cos(b.yaw(m))], cols = [-1, -.5, 0, .5, 1].map(k => k * FULL), top = o => land(m, o) + RAIL;
    open.skin(cols.map(o => { const y0 = b.floor(m) + CLEAR; return [[...point(m, o, y0), o, 0], [...point(m, o, top(o)), o, top(o) - y0]]; }), STONE, () => times(out, a ? 1 : -1));
    open.skin(cols.map(o => [[...point(m, o, top(o)), o, 0], [...point(back, o, top(o)), o, W]]), STONE, () => up);
    open.skin(cols.map(o => [[...point(back, o, land(back, o) - .4), o, 0], [...point(back, o, top(o)), o, RAIL + .4]]), STONE, () => times(out, a ? -1 : 1));
    for (const k of [-1, 1]) open.skin([m, back].map(s => [[...point(s, k * FULL, land(s, k * FULL) - .4), s, 0], [...point(s, k * FULL, top(k * FULL)), s, RAIL + .4]]), STONE, () => times(side(m), k));
  }
  const S = b.steps(b.a, b.b).flatMap((s, i, L) => i ? [(s + L[i - 1]) / 2, s] : [s]), put = (s, off, y, n, u, v) => [...point(s, off, b.floor(s) + y), u, v, lit(s, off, y, n), day(s) * (n[2] < 0 ? .35 : .8)];
  inn.skin(S.map(s => [-1, -.7, -.4, 0, .4, .7, 1].map(k => put(s, k * HALF, 0, [0, 0, 1], s, k * HALF))), ROAD, () => up);
  inn.skin(S.map(s => [-1, -.71, -.4, 0, .4, .71, 1].map(k => put(s, k * HALF, CLEAR, [0, 0, -1], s, k * HALF))), CEILING, () => [0, -1, 0]);
  for (const k of [-1, 1]) inn.skin(S.map(s => [0, .14, .3, .5, .7, .86, 1].map(t => put(s, k * HALF, CLEAR * t, [0, -k, 0], s, CLEAR * t))), WALL, i => times(side(S[i]), -k));
  for (const [s, off] of lamps) { const y = CLEAR - HANG, q = [[-TUBE / 2, -.09], [TUBE / 2, .09]], c = (t, o, h) => [...point(s + t, off + o, b.floor(s + t) + h), 0, 0]; inn.skin(q.map(([t]) => [c(t, -.09, y), c(t, .09, y)]), LAMP, () => [0, -1, 0]); for (const k of [-1, 1]) inn.skin(q.map(([t]) => [c(t, k * .09, y), c(t, k * .09, CLEAR)]), LAMP, () => times(side(s), k)); }
  const lid = new Sheet(), T = b.steps(b.a, b.b); lid.skin(T.map(s => [-FULL, FULL].map(o => [...point(s, o, b.floor(s) + CLEAR + .12), 0, 0])), CEILING, () => up);
  const g = new THREE.Group(), a = open.mesh(M.open), i = inn.mesh(M.inside), d = lid.mesh(M.dark); g.name = b.id; a.receiveShadow = a.castShadow = d.castShadow = true; a.customDepthMaterial = d.customDepthMaterial = M.depth; g.add(a, i, d); for (const o of g.children) { o.matrixAutoUpdate = false; o.name = 'tunnel'; } return g;
}
