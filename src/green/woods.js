// The woods and parks on the hills. public/data/woods.json (tools/woods.py) knows one tree for every square of 5 m, measured from the air: where, how high, which kind. The same bytes are read here and by the shaders, so
//   within 60 m   the trees stand as trees, with scrub under them;
//   to 170 m      their pictures stand on
//   beyond        the canopy: one closed skin over the crowns, cut out of the land in squares that grow with distance. It is the same skin inside the cells and on the horizon, so there is no seam.
import * as THREE from 'three';
import { hash, clamp, U } from '../data.js';
import { KERB } from '../ground.js';
import { H, owns, under } from '../land.js'; import { layMist } from '../light/mist.js';
import { G, LIGHT, MOONLIT, NOISE, TINT, WOOD } from './mat.js';
import { above, reachFrom, riseOf } from '../sticky.js';
import { L } from '../light/chunks.js';
import { garden } from '../villa/plan.js';
import { garden as courtyard } from '../tarongers/plan.js';

export const KIND = { pine: 1, oak: 2, broadleaf: 3, cypress: 4, olive: 5, arbutus: 6 }, GROUND = { litter: 1, scrub: 2, meadow: 3, lawn: 4, bare: 5, rim: 6, vine: 7, field: 8 }; // rim: grass of the map within 15 m of scrub or bare earth. It is painted and grown over as wild ground, but the trees on it are the city's
/** Metres from one row of vines to the next. */
export const ROW = 2.8;
/** Radius of a crown: a + b * height, at most c. The shader below reads the same table. */
const CROWN = [[0, 0, 0], [1.6, .17, 4.1], [1.7, .2, 4.2], [1.7, .2, 4.4], [.75, .03, 1.2], [1.6, .14, 2.8], [1.7, .16, 3]];
/** How far the grass, shrubs and stones of wild.js stand round the rider. */
export const WILD_REACH = 46;
/** Trees below this height are drawn with the third shape of their kind, the young one. */
export const YOUNG = 6.2;
/** Which of the n shapes of its kind a tree is. forest.js asks the same in the shader. */
export const shapeOf = (n, h, c) => (h < YOUNG ? 2 : Math.floor(c * 7.31 % 1 * 2)) % n;
export const crownOf = (k, h) => Math.min(CROWN[k][2], CROWN[k][0] + CROWN[k][1] * h);
const blank = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAIntegerFormat, THREE.UnsignedByteType); t.internalFormat = 'RGBA8UI'; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
/** The square of trees that are drawn as pictures: its first tree east and south, how many a side. forest.js moves it. */
export const uGrid = { value: new THREE.Vector4(0, 0, 1, 0) };
export const woodUniforms = { tWoods: { value: blank() }, uWoods: { value: new THREE.Vector4(1e7, 1e7, .2, 5) } };

/** groundOf(p): how much of the ground at p is litter, scrub or meadow, lawn, bare; all nought where the woods are not. crown(p): the top of the canopy at p. */
export const WOODS_GROUND = /* glsl */`
#ifndef WOODS_PARS
#define WOODS_PARS
uniform highp usampler2D tWoods; uniform highp vec4 uWoods;
uvec4 woodAt(ivec2 c) { ivec2 s = textureSize(tWoods, 0); return c.x < 0 || c.y < 0 || c.x >= s.x || c.y >= s.y ? uvec4(0u) : texelFetch(tWoods, c, 0); }
vec4 groundKind(uint g) { return g == 1u ? vec4(1., 0., 0., 0.) : g == 2u ? vec4(.35, .65, 0., 0.) : g == 3u ? vec4(0., 1., 0., 0.) : g == 4u ? vec4(0., 0., 1., 0.) : g == 5u ? vec4(0., 0., 0., 1.) : g == 6u ? vec4(0., .6, 0., .4) : g == 7u || g == 8u ? vec4(0., 0., 0., 1.) : vec4(0.); }
vec4 groundOf(highp vec2 p) { highp vec2 q = (p - uWoods.xy) * uWoods.z - .5; ivec2 c = ivec2(floor(q)); vec2 f = q - vec2(c); f = f * f * (3. - 2. * f); return mix(mix(groundKind(woodAt(c).b), groundKind(woodAt(c + ivec2(1, 0)).b), f.x), mix(groundKind(woodAt(c + ivec2(0, 1)).b), groundKind(woodAt(c + 1).b), f.x), f.y); }
/* x: 1 in a vineyard; y: how much of the ground here is row. The byte of the undergrowth holds the way the rows run (tools/town_rest.py). Where a row is thinner than a dot, it is the middle of row and earth */
vec2 vineOf(highp vec2 p, float px) { uvec4 v = woodAt(ivec2(floor((p - uWoods.xy) * uWoods.z))); if (v.b == 8u) return vec2(1., -1.); /* an open field */ if (v.b != 7u) return vec2(0.); float a = float(v.a) / 256. * 3.14159265, k = px / ${ROW.toFixed(1)}; highp float d = dot(p, vec2(-sin(a), cos(a))) / ${ROW.toFixed(1)}; float e = abs(fract(d + .5) - .5); return vec2(1., mix(1. - smoothstep(.15 - k * .5, .21 + k * .5, e), .38, smoothstep(.3, .8, k))); }
#endif
`;
/** woodTree(square, place, height, radius, chance): the tree of one square, exactly as treesNear() below reads it. Returns its kind, 0 for none. */
export const WOOD_TREE = /* glsl */`
#ifndef WOOD_TREE
#define WOOD_TREE
float woodHash(ivec2 e) { uint h = uint(e.x) * 374761393u + uint(e.y) * 668265263u; h = (h ^ (h >> 13u)) * 1274126177u; return float((h ^ (h >> 16u)) >> 8u) / 16777216.; }
float crownOf(uint k, float h) { vec3 t = ${CROWN.slice(1).map((c, i) => (i < CROWN.length - 2 ? `k == ${i + 1}u ? ` : '') + `vec3(${c.map(v => v.toFixed(2))})`).join(' : ')}; return min(t.z, t.x + t.y * h); }
uint woodTree(ivec2 e, out highp vec2 at, out float h, out float r, out float c) { uvec4 v = woodAt(e); uint k = v.g & 7u; h = float(v.r) * .125; if (v.r == 0u) k = 0u; r = crownOf(k, h); c = woodHash(e); if (k == 0u && v.b > 0u && v.b < 3u && (v.a >> 4u) > 2u && (v.a & 15u) > 1u) { float s = fract(c * 37.); h = float(v.a & 15u) * .25 + .5; r = 2.3 + 1.2 * fract(c * 91.); at = uWoods.xy + (vec2(e) + .3 + .4 * vec2(s, fract(s * 53.))) * uWoods.w; return 7u; }
  at = uWoods.xy + (vec2(e) + (vec2(float((v.g >> 3u) & 3u), float((v.g >> 5u) & 3u)) + .5) * .25) * uWoods.w; return k; }
#endif
`;
const CANOPY = /* glsl */`${WOODS_GROUND} ${WOOD_TREE}
struct Crown { float y; vec2 d; float r; float h; float kind; float seed; };
float wh(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(wh(i), wh(i + vec2(1., 0.)), f.x), mix(wh(i + vec2(0., 1.)), wh(i + 1.), f.x), f.y); }
float w3(vec3 p) { float i = floor(p.y), f = p.y - i; return mix(wn(p.xz + i * 17.3), wn(p.xz + (i + 1.) * 17.3), f * f * (3. - 2. * f)); } // the same on a steep side as on top
Crown crown(highp vec2 p, float lim) { // the highest crown over p. Its outline is ragged: the place is shaken a little first
  p += (vec2(wn(p * .42), wn(p.yx * .42 + 19.)) - .5) * 1.7; Crown b; b.y = 0.; b.d = vec2(0.); b.r = 1.; b.h = 1.; b.kind = 0.; b.seed = 0.; highp vec2 q = (p - uWoods.xy) * uWoods.z; ivec2 c = ivec2(floor(q)); vec2 f = (q - vec2(c)) * uWoods.w;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 e = c + ivec2(i, j); uvec4 v = woodAt(e); if (v.b == 0u) continue; uint k = v.g & 7u; vec2 o = f - vec2(i, j) * uWoods.w;
    if (k > 0u) { float h = float(v.r) * .125, r = crownOf(k, h); vec2 d = o - (vec2(float((v.g >> 3u) & 3u), float((v.g >> 5u) & 3u)) + .5) * 1.25; float g = dot(d, d) / (r * r), y = h * (1. - .5 * g); if (g < lim && y > b.y) { b.y = y; b.d = d; b.r = r; b.h = h; b.kind = float(k); b.seed = woodHash(e); } }
    uint thick = v.a >> 4u; float u = float(v.a & 15u) * .25; if (v.b < 3u && thick > 2u && u > .4) { float s = woodHash(e), t = fract(s * 37.); vec2 d = o - (.3 + .4 * vec2(t, fract(t * 53.))) * uWoods.w; float r = 2.7 + 1.2 * fract(s * 91.), g = dot(d, d) / (r * r), y = (u + .5) * (1. - .5 * g); if (g < lim && y > b.y) { b.y = y; b.d = d; b.r = r; b.h = u + .5; b.kind = 7.; b.seed = s; } } }
  return b; }`;
const NEAR = [WOOD.b - 2, WOOD.b + 18]; // the canopy rises between these distances from the rider
const VPARS = `attribute vec4 aW; uniform highp vec4 uGrid; uniform vec4 uEye; varying float vTop; varying vec2 vSlope; ${CANOPY}`, VPOS = shade => /* glsl */`
  highp vec2 wp = aW.xy + position.xz * aW.z; float landOwn = landAt(wp); Crown wc = crown(wp, 1.95); /* wider than the crowns: the ragged edge is cut out dot by dot */ vSlope = landSlope(wp); float rise = ${shade ? 'smoothstep(12., 24., length(vec3(uEye.xy - wp, uEye.z))) * mix(.8, 1., uEye.w);' : `smoothstep(${NEAR[0].toFixed(1)}, ${NEAR[1].toFixed(1)}, length(vec3(uEye.xy - wp, uEye.z)));`} float wy = wc.y * rise;
  vec3 transformed = vec3(wp.x, wy < .3 ? -2.5 : wy, wp.y); float rim = distance(wp, (uGrid.xy + uGrid.z * .5) * uWoods.w + uWoods.xy) / (uGrid.z * .5 * uWoods.w); if (wy >= .3) transformed.y *= mix(1., wc.kind > 6.5 ? .3 : .62, smoothstep(1., .86, rim)); ${shade ? '' : 'transformed.y = mix(transformed.y, -2.5, smoothstep(4., 14., cameraPosition.y - landAt(cameraPosition.xz)) * smoothstep(.97, .8, rim));'} transformed.y -= position.y * (3. + aW.z * .25); vTop = wy; /* under the pictures the skin lies lower: for a rider it is the dark between the trunks. Whoever flies has the ground there instead: from the side the skin stood between the crowns as black, jagged sheets */`;

const canopyMat = owns(new THREE.MeshStandardMaterial({ roughness: 1 })); canopyMat.name = 'green-canopy';
canopyMat.onBeforeCompile = s => {
  Object.assign(s.uniforms, woodUniforms, { uGrid, uEye: G.uEye, uNight: U.uNight, uWet: U.uWet });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying highp vec3 vP;\n' + VPARS).replace('#include <begin_vertex>', VPOS(false) + ' vP = vec3(transformed.x, transformed.y, transformed.z);').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#define WILD\n#include <common>\nvarying highp vec3 vP; varying float vTop; varying vec2 vSlope; uniform float uNight, uWet; uniform vec4 uEye; uniform highp vec4 uGrid; ${CANOPY} ${NOISE} ${TINT} vec3 wN; float wSky; vec3 S3(float r, float g, float b) { return pow(vec3(r, g, b) / 255., vec3(2.2)); }`).replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + LIGHT)
    .replace('#include <map_fragment>', /* glsl */`
      float pa = length(dFdx(vP.xz)), pb = length(dFdy(vP.xz)), px = mix(max(pa, pb), sqrt(pa * pb), .7), near = smoothstep(5., 1.2, px), low_ = 0.; vec2 heave = vec2(0.); Crown c; if (px > 2.5) { highp vec2 q = (vP.xz - uWoods.xy) * uWoods.z; ivec2 e = ivec2(floor(q)); uvec4 v = woodAt(e); uint k = v.g & 7u; c.kind = k == 0u ? 7. : float(k); c.h = k == 0u ? max(vP.y, 1.) : float(v.r) * .125; c.r = 3.5; c.d = (q - vec2(e) - .5) * uWoods.w; c.y = vP.y; c.seed = woodHash(e); heave = vec2(float(woodAt(e + ivec2(1, 0)).r) - float(woodAt(e - ivec2(1, 0)).r), float(woodAt(e + ivec2(0, 1)).r) - float(woodAt(e - ivec2(0, 1)).r)) * .0125 * smoothstep(14., 5., px); low_ = clamp((max(float(woodAt(e + ivec2(1, 1)).r), float(woodAt(e - ivec2(1, 1)).r)) - float(v.r)) * .012, 0., .55) * smoothstep(14., 5., px); } /* a dot wider than half a crown: one square tells enough */ else { c = crown(vP.xz, 1.2); if (c.kind < .5) discard; }
      bool dim = uEye.w < .01 && distance(vP.xz, (uGrid.xy + uGrid.z * .5) * uWoods.w + uWoods.xy) < uGrid.z * .4 * uWoods.w; // the dark between the trunks needs no leaves
      float g = clamp(dot(c.d, c.d) / (c.r * c.r), 0., 1.), n1 = px < 1.6 && !dim ? w3(vP * 1.05) : .5, n2 = px < .8 && !dim ? w3(vP.zyx * 2.6) : .5, n3 = px < .3 && !dim ? w3(vP * 6.5) : .5, leaf = mix(.5, n1 * .45 + n2 * .3 + n3 * .25, smoothstep(1.6, .3, px)), hue = wn(vP.xz / 47.), seed = fract(c.seed * 61.7);
      vec3 a = c.kind < 1.5 ? mix(S3(82., 90., 58.), S3(98., 102., 68.), hue) : c.kind < 2.5 ? mix(S3(58., 68., 42.), S3(68., 78., 48.), hue) : c.kind < 3.5 ? S3(76., 94., 50.) : c.kind < 4.5 ? S3(46., 60., 40.) : c.kind < 5.5 ? S3(112., 116., 94.) : c.kind < 6.5 ? S3(76., 86., 48.) : mix(S3(66., 74., 46.), S3(88., 86., 56.), seed);
      float e = .5; vec3 lp = vP * .95; vec2 lump = px < 1.4 && !dim ? vec2(w3(lp + vec3(e, 0., 0.)) - n1, w3(lp + vec3(0., 0., e)) - n1) * smoothstep(1.4, .4, px) : vec2(0.);
      wN = normalize(vec3(c.d.x / c.r * 1.25 - lump.x * 1.5, .62 + .4 * (1. - g), c.d.y / c.r * 1.25 - lump.y * 1.5)); wN = normalize(mix(vec3(0., 1., 0.), wN, mix(.55, 1., near))); wN = normalize(wN - vec3(heave.x, 0., heave.y) * .9); wN = normalize(wN - vec3(vSlope.x, 0., vSlope.y) * wN.y); // crowns on a slope: the hill keeps its light and its shady side
      float deep = clamp(vP.y / max(c.h, .5), 0., 1.); wSky = mix(.62 * (1. - low_), smoothstep(.25, 1., deep) * (.45 + .75 * leaf) * (1. - .35 * g), mix(.35, 1., near)); wSky = max(wSky, .5 * (1. - uEye.w)); // light tops, dark gaps
      float trunk = uEye.w < 1. && deep < .95 && px < .5 ? smoothstep(.5, .66, w3(vec3(vP.x, vP.y * .05, vP.z) * 1.5)) : .35; float stand_ = wn(vP.xz / 17.) * .5 + wn(vP.zx / 61. + 7.) * .5; a *= (.74 + .52 * stand_) * mix(.82, 1.2, seed * smoothstep(9., 3., px) + .5 * smoothstep(3., 9., px)) * ${MOONLIT}; // stands of older and younger wood
      diffuseColor = vec4(a * mix(vec3(1.), treeTint(c.seed), .6 * smoothstep(9., 3., px)) * vec3(.7, .71, .6) * (.22 + .85 * leaf) * mix(mix(.3 + .75 * trunk, 1., smoothstep(.45, .95, deep)), 1., uEye.w) * /* from the saddle one looks under the crowns: there it is dark, with a trunk here and there */ mix(1., .82, uWet), 1.);`)
    .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix * vec4(wN, 0.)).xyz), nonPerturbedNormal = normal; float faceDirection = 1.;')
    .replace('#include <lights_physical_fragment>', '').replace('#include <lights_fragment_begin>', 'gWild = 1.; reflectedLight.directDiffuse = greenLight(diffuseColor.rgb, normal, normalize(vViewPosition), .3, clamp(wSky, 0., 1.), 0., -vViewPosition, normal); if (uHz.x > 0.) reflectedLight.directDiffuse *= mix(1., hzCloud(cameraPosition.xz + (vec4(-vViewPosition, 0.) * viewMatrix).xz), .8);').replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '').replace('#include <aomap_fragment>', '').replace('#include <opaque_fragment>', 'gl_FragColor = vec4(outgoingLight, .9);'); // alpha: a note to light/finish.js, no mirror here
}; canopyMat.customProgramCacheKey = () => 'green-canopy';
const canopyDepth = owns(new THREE.MeshDepthMaterial()); canopyDepth.onBeforeCompile = s => { Object.assign(s.uniforms, woodUniforms, { uGrid, uEye: G.uEye }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VPARS).replace('#include <begin_vertex>', VPOS(true) + ' transformed.y *= .8;'); }; canopyDepth.customProgramCacheKey = () => 'green-canopy-depth';

/** Reads the file. */
let D = null; export const ready = () => !!D;
export async function loadWoods(url = './data/woods.json') {
  if (D) return D; const f = await fetch(url).then(r => { if (!r.ok) throw new Error('woods ' + r.status); return r.json(); }), s = atob(f.data), z = new Uint8Array(s.length); for (let i = 0; i < z.length; i++) z[i] = s.charCodeAt(i); f.data = null;
  const q = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), n = f.nx * f.nz, a = new Uint8Array(n * 4); if (q.length !== n * 4) throw new Error('woods: not the file this game knows'); for (let k = 0; k < 4; k++) for (let i = 0, o = k * n; i < n; i++) a[i * 4 + k] = q[o + i];
  for (let ring = 0; ring < 3; ring++) { const add = []; for (let j = 1, i = f.nx * 4 + 2; j < f.nz - 1; j++) for (let k = 0; k < f.nx; k++, i += 4) if (!a[i] && k && k < f.nx - 1) for (const o of [4, -4, f.nx * 4, -f.nx * 4]) { const g = a[i + o]; if (g === GROUND.scrub || g > 4) { add.push(i); break; } } for (const i of add) a[i] = GROUND.rim; }
  garden(f, a, GROUND.lawn); courtyard(f, a, GROUND.lawn); // of Vil·la Lorda and Casa dels Tarongers
  const t = new THREE.DataTexture(a, f.nx, f.nz, THREE.RGBAIntegerFormat, THREE.UnsignedByteType); t.internalFormat = 'RGBA8UI'; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; woodUniforms.tWoods.value.dispose(); woodUniforms.tWoods.value = t; woodUniforms.uWoods.value.set(f.x0, f.z0, 1 / f.step, f.step); D = { ...f, a }; layMist(D); return D;
}
const at = (i, j) => i < 0 || j < 0 || i >= D.nx || j >= D.nz ? -1 : (j * D.nx + i) * 4;
/** Which ground lies at x, z (GROUND); 0: these are not our woods. */
export const groundAt = (x, z) => { const g = wildAt(x, z); return g === GROUND.rim ? 0 : g; };
/** The same, with the rim. */
export const wildAt = (x, z) => { if (!D) return 0; const k = at(Math.floor((x - D.x0) / D.step), Math.floor((z - D.z0) / D.step)); return k < 0 ? 0 : D.a[k + 2]; };
/** Every tree within r metres: f(x, z, height, kind, chance 0..1). */
export function treesNear(x, z, r, f) {
  if (!D) return; const { a, x0, z0, step } = D; for (let j = Math.floor((z - r - z0) / step); j <= (z + r - z0) / step; j++) for (let i = Math.floor((x - r - x0) / step); i <= (x + r - x0) / step; i++) { const k = at(i, j); if (k < 0 || !a[k]) continue; const b = a[k + 1], X = x0 + i * step + ((b >> 3 & 3) + .5) * step / 4, Z = z0 + j * step + ((b >> 5 & 3) + .5) * step / 4; if ((X - x) ** 2 + (Z - z) ** 2 < r * r) f(X, Z, a[k] / 8, b & 7, hash(i, j)); }
}

/** For the film: no trees of the woods within these circles [[x, z, radius], ...]. Returns what brings them back. */
export function fell(at) {
  if (!D) return () => {}; const { a, x0, z0, step } = D, was = []; for (const [x, z, r] of at) for (let j = Math.floor((z - r - z0) / step); j <= (z + r - z0) / step; j++) for (let i = Math.floor((x - r - x0) / step); i <= (x + r - x0) / step; i++) { if (i < 0 || j < 0 || i >= D.nx || j >= D.nz || Math.hypot(x0 + (i + .5) * step - x, z0 + (j + .5) * step - z) > r) continue; const k = (j * D.nx + i) * 4; was.push([k, a[k], a[k + 1], a[k + 3]]); a[k] = a[k + 1] = a[k + 3] = 0; }
  const T = woodUniforms.tWoods.value; if (was.length) T.needsUpdate = true; return () => { for (const [k, h, b, u] of was.reverse()) { a[k] = h; a[k + 1] = b; a[k + 3] = u; } if (was.length) T.needsUpdate = true; };
}

const SIZES = [64, 128, 256, 512, 1024], MAX = 900;
/** The skin over the crowns. */
export class Canopy {
  constructor(scene) {
    const p = [], ix = [];
    const grid = N => {
      const base = p.length / 3, start = ix.length, id = (i, j) => base + j * (N + 1) + i;
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) p.push(i / N, 0, j / N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = id(i, j), b = a + 1, c = a + N + 1, d = c + 1;
        if ((i + j) & 1) ix.push(a, c, b, b, c, d); else ix.push(a, c, d, a, d, b);
      }
      // Skirts hide the cracks between large and small squares.
      const rim = q => {
        const s = p.length / 3;
        q.forEach(k => p.push(p[k * 3], 1, p[k * 3 + 2]));
        for (let i = 0; i < N; i++) ix.push(q[i], q[i + 1], s + i, q[i + 1], s + i + 1, s + i);
      };
      const R = Array.from({ length: N + 1 }, (_, i) => i);
      rim(R.map(i => id(N - i, 0))); rim(R.map(i => id(i, N))); rim(R.map(i => id(0, i))); rim(R.map(i => id(N, N - i)));
      return [start, ix.length - start];
    };
    this.full = grid(32); this.distant = grid(16);
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); g.setDrawRange(...this.full); this.I = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); this.I.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aW', this.I); g.instanceCount = 1; this.I.array.set([0, -9000, 1, 0]);
    const m = this.m = new THREE.Mesh(g, canopyMat); m.name = 'green:canopy'; m.customDepthMaterial = canopyDepth; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.renderOrder = 3; scene.add(m); /* after the trees: what they hide is not worked out */ this.n = 0; this.shade = 0; m.onBeforeShadow = () => { g.instanceCount = this.shade; }; m.onBeforeRender = () => { g.instanceCount = this.n; }; this.fr = new THREE.Frustum(); this.mx = new THREE.Matrix4(); this.sp = new THREE.Sphere();
  }
  /** Which squares hold anything at all, from 64 m up. */
  index() { const { a, nx, nz, x0, z0, step } = D; this.has = SIZES.map(s => ({ s, w: Math.ceil(nx * step / s), h: Math.ceil(nz * step / s) })); for (const l of this.has) l.a = new Uint8Array(l.w * l.h); const L = this.has[0]; for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k += 4) if (a[k] || a[k + 2] && a[k + 2] < 3 && a[k + 3] > 79) L.a[Math.floor((j + .5) * step / L.s) * L.w + Math.floor((i + .5) * step / L.s)] = 1; for (let q = 1; q < SIZES.length; q++) { const u = this.has[q - 1], v = this.has[q]; for (let j = 0; j < u.h; j++) for (let i = 0; i < u.w; i++) if (u.a[j * u.w + i]) v.a[(j >> 1) * v.w + (i >> 1)] = 1; } }
  /** Is there anything of the woods within r metres of x, z, to the nearest 128 m? */
  any(x, z, r) { if (!D) return false; if (!this.has) this.index(); const l = this.has[1]; for (let j = Math.max(0, Math.floor((z - r - D.z0) / l.s)); j <= Math.min(l.h - 1, (z + r - D.z0) / l.s); j++) for (let i = Math.max(0, Math.floor((x - r - D.x0) / l.s)); i <= Math.min(l.w - 1, (x + r - D.x0) / l.s); i++) if (l.a[j * l.w + i]) return true; return false; }
  update(cam) {
    if (!D) return; this.forest?.spread(cam); const up = clamp((cam.position.y - 25) / 60, 0, 1), rise = riseOf(cam.position.y), hole = reachFrom(NEAR[0], rise); if (!this.has) this.index(); const near = [], far = [], y = cam.position.y + under(cam), X = cam.position.x, Z = cam.position.z, reach = clamp(cam.position.y * 1.6, 75, 2600), fine = .42 + .73 * up, y0 = cam.position.y; cam.position.y = y; cam.updateMatrixWorld(); this.mx.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.mx); cam.position.y = y0; cam.updateMatrixWorld();
    const go = (q, i, j) => { const l = this.has[q]; if (i >= l.w || j >= l.h || !l.a[j * l.w + i]) return; const s = l.s, x = D.x0 + (i + .5) * s, z = D.z0 + (j + .5) * s, dx = Math.max(0, Math.abs(X - x) - s / 2), dz = Math.max(0, Math.abs(Z - z) - s / 2), g = H(x, z), dy = Math.max(0, y - g - 15), d = Math.hypot(dx, dz, dy); this.sp.center.set(x, g + 8, z); this.sp.radius = s * .78 + 16; const close = Math.hypot(dx, dz) < reach, seen = this.fr.intersectsSphere(this.sp); if (!seen && !close) return; if (!q && Math.hypot(Math.abs(X - x) + s / 2, Math.abs(Z - z) + s / 2) < hole) return; if (q && d < s * fine) { for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) go(q - 1, i * 2 + a, j * 2 + b); return; } (close ? near : far).push([x - s / 2, z - s / 2, s, d]); };
    // Only thin the distant skyline. Keep full crowns near the woods and in aerial views.
    const distant = L.lQ.value.z < .5 && y0 < 25 && !this.any(X, Z, 512);
    this.g.setDrawRange(...(distant ? this.distant : this.full));
    const T = this.has.at(-1); for (let j = 0; j < T.h; j++) for (let i = 0; i < T.w; i++) go(SIZES.length - 1, i, j); near.sort((a, b) => a[3] - b[3]); far.sort((a, b) => a[3] - b[3]); const A = this.I.array; let n = 0; for (const L of [near, far]) for (const q of L) if (n < MAX) A.set(q, n++ * 4); this.shade = above('canopy shade', cam.position.y, 60) ? Math.min(near.length, MAX) : 0; /* on the road the trees throw their own shade */ this.n = n; this.I.clearUpdateRanges(); this.I.addUpdateRange(0, n * 4); this.I.needsUpdate = true; this.g.instanceCount = n; this.m.visible = n > 0;
  }
}

/** The trees and the scrub round the rider, out of the same bytes. */
export class Woods {
  constructor(forest, streets, scene) { this.f = forest; this.s = streets; this.canopy = new Canopy(scene); this.scene = scene; }
  /** by: kind -> list of {kind, tall, wide}: what a tree of that kind looks like. */
  dress(by, scrub) { this.canopy.forest = this.f; this.by = by; this.scrub = scrub; }
  /** One tree as the forest draws it. */
  tree(x, z, h, k, c) { const L = this.by[k], K = L[shapeOf(L.length, h, c)], u = K.geo.userData, sy = h / u.h, sx = crownOf(k, h) / (u.crown?.r ?? 3) * .97; return { x, z, y: KERB - .05, yaw: c * 57 % 6.283, sx, sy, tint: c, phase: c * 13 % 1, kind: K }; }
  /** How far a trunk stands from the edge of the nearest road, up to 6 m. Asked once for each tree. */
  room(x, z) { const m = this.rooms ??= new Map(), k = Math.round(x * 2) * 65536 + Math.round(z * 2); let v = m.get(k); if (v === undefined) { const q = this.s.nearest(x, z, 16, 7); v = q ? clamp(q.d - this.s.w[q.e] / 2, 0, 6) : 6; if (m.size > 6000) m.clear(); m.set(k, v); } return v; }
  near(x, z, r) { const L = []; treesNear(x, z, r, (X, Z, h, k, c) => { const o = this.tree(X, Z, h, k, c); o.d = Math.hypot(X - x, Z - z); if (o.d < 45) { const w = this.room(X, Z) + .8, u = crownOf(k, h); if (u > w) o.sx *= Math.max(.5, w / u); } L.push(o); /* the city cuts back what hangs into the road */ }); return L.sort((a, b) => a.d - b.d); }
  /** Bushes on squares of 2.4 m, thickest where light comes in from a road or a clearing. */
  bushes(x, z, r) {
    const S = 2.4, L = []; if (!D) return L; for (let j = Math.floor((z - r) / S); j <= (z + r) / S; j++) for (let i = Math.floor((x - r) / S); i <= (x + r) / S; i++) { const a = hash(i, j + 5e4), b = hash(j, i + 3e4), X = (i + a) * S, Z = (j + b) * S, d = Math.hypot(X - x, Z - z); if (d > r) continue; const k = at(Math.floor((X - D.x0) / D.step), Math.floor((Z - D.z0) / D.step)); if (k < 0) continue; const g = D.a[k + 2], thick = (D.a[k + 3] >> 4) / 15, u = (D.a[k + 3] & 15) / 4; if (g !== 1 && g !== 2) continue; const e = hash(i + 7e4, j), on = this.s.surface(X, Z); if (on < 2 || on > 3 || e > (g === 2 ? .24 : .3) + thick * .5) continue; if (this.path(X, Z, 1.5)) continue;
      const v = g === 2 && a < .55 ? 1 : b < .72 ? 0 : 2, K = this.scrub[v], h = clamp(u * (.65 + .7 * a), .7, 3.2) / (K.geo.userData.h || 2); L.push({ x: X, z: Z, y: KERB - .05, yaw: e * 40 % 6.283, sx: clamp(h, .7, 1.25), sy: h, tint: b, phase: a, kind: K, d }); } return L.sort((a, b) => a.d - b.d);
  }
  path(x, z, r) { const S = this.s; for (const i of S.wgrid.near(x, z, r + 2)) { const q = S.wsegs[i], dx = q[3] - q[1], dz = q[4] - q[2], t = clamp(((x - q[1]) * dx + (z - q[2]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(q[1] + dx * t - x, q[2] + dz * t - z) < r) return true; } return false; }
}
