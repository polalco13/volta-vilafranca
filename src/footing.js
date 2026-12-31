// Landmarks are level, the hills are not. How high each one stands, and the stone under it where the ground falls away.
import * as THREE from 'three';
import { project } from './data.js';
import { H, owns, FLAT } from './land.js';

/** Metres over the ground at meta.at, where the rule below would be wrong. The rows of the Olympic stadium go down into the hill; the squares follow the ground themselves; the church in Gràcia stands at the height of its door on the square, with its back in the slope. */
const LEVEL = { estadi_olimpic: 2.7, placa_catalunya: 0, park_guell: 0, castell_montjuic: 0, sant_joan_gracia: 0 };
/** These are gardens, water or bridges, or have walls that go down by themselves: nothing to build a footing under. */
const OPEN = /^(pont_|rambla_de_mar|park_guell|laberint|placa_catalunya|parc_|font_|cascada|castell_montjuic)/;
const DEEPEST = 16, STEP = 3;

const along = (ring, f) => ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / STEP)); for (let k = 0; k < n; k++) f(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n, p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n); });

/** How far above the ground at its own middle a landmark stands. Mostly 0; but where all its outline lies on one height and only the middle differs (the pitch of a stadium, the basin of a fountain), the outline counts. */
export function levelOf(meta) {
  if (FLAT) return 0; if (meta.id in LEVEL) return LEVEL[meta.id]; const [x, z] = project(...meta.at), b = H(x, z), v = []; for (const r of meta.covers || []) along(r, (a, c) => v.push(H(x + a, z + c) - b)); if (!v.length) return 0;
  v.sort((p, q) => p - q); const at = f => v[Math.floor(v.length * f)], m = at(.5), wide = at(.75) - at(.25); return Math.abs(m) > .5 && wide < Math.max(1.2, Math.abs(m) / 2) ? m : 0;
}
/** Walls from the foot of every landmark down into the soil, one mesh for the city. marks: [{ meta, x, z, y }]. meta.footing false: its own walls and doorsteps go down far enough. */
export function footings(marks) {
  const P = [], N = [], C = [], B = [], c = new THREE.Color(0x9c8a6d), dark = c.clone().multiplyScalar(.72);
  for (const { meta, x, z, y } of marks) {
    if (FLAT || meta.footing === false || OPEN.test(meta.id)) continue; const base = H(x, z), top = base + y + .12;
    for (const ring of meta.solid?.length ? meta.solid : meta.covers || []) { const way = Math.sign(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) || 1;
      along(ring, (a, b, u, v) => { const X = x + a, Z = z + b, U = x + u, W = z + v, h0 = H(X, Z) - .4, h1 = H(U, W) - .4; if (Math.min(h0, h1) > top - .5 || top - Math.min(h0, h1) > DEEPEST) return; const L = Math.hypot(U - X, W - Z) || 1, nx = (W - Z) / L * way, nz = -(U - X) / L * way, y0 = Math.min(h0, top), y1 = Math.min(h1, top); const Q = [[X, top, Z], [X, y0, Z], [U, top, W], [U, y1, W]]; for (const i of way > 0 ? [0, 2, 1, 2, 3, 1] : [0, 1, 2, 2, 1, 3]) { P.push(Q[i][0], Q[i][1] - base, Q[i][2]); B.push(base); N.push(nx, 0, nz); const k = i & 1 ? dark : c; C.push(k.r, k.g, k.b); } }); }
  }
  if (!P.length) return null; const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(B, 1));
  const mat = owns(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide })), m = new THREE.Mesh(g, mat); mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBase;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat landOwn = aBase;'); }; mat.customProgramCacheKey = () => 'footing'; m.frustumCulled = false; m.name = 'footings'; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
}
