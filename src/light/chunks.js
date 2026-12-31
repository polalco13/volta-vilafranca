// The shared light rules. three.js builds every lit shader from the same few text blocks, so changing the blocks here changes how light falls on everything,
// and no material or model has to know. Read docs/LIGHT.md first.
import * as THREE from 'three';
import { R, RHYTHM } from './rhythm.js'; import '../land.js'; // the lie of the land goes into the same text blocks. lW is the place on the flat town, vLand what the ground lifts it

const open = new THREE.DataArrayTexture(new Uint8Array([255, 255, 128, 128, 255, 255, 128, 128, 0, 0, 0, 0, 0, 0, 0, 0, 90, 90, 90, 0]), 1, 1, 5); open.minFilter = open.magFilter = THREE.LinearFilter; open.needsUpdate = true;
export const L = {
  lTown: { value: open }, lMap: { value: new THREE.Vector4(-1e4, -1e4, 5e-5, 5e-5) }, lSun: { value: new THREE.Vector4(0, 1, 0, 0) }, lSunC: { value: new THREE.Vector3() }, lSky: { value: new THREE.Vector3(.4, .45, .5) }, lGlow: { value: new THREE.Vector4() }, lFar: { value: new THREE.Vector4() }, lAir: { value: new THREE.Vector4(60, 0, 0, 0) },
  lKept: { value: new THREE.Texture() }, lWas: { value: new THREE.Matrix4() }, lTick: { value: 0 }, /* moves every scatter from picture to picture while pictures are laid over one another (steady.js); nought keeps it still */ lSh: { value: new THREE.Vector4(1, 1, 8, 0) }, lQ: { value: new THREE.Vector4(1, 1, 1, 1) }, ...R,
};
export const WALL_H = 200; // the tallest height the map can hold; stored as a square root, so low walls stay exact

const C = THREE.ShaderChunk, swap = (k, a, b) => { if (!C[k].includes(a)) throw new Error('light: three.js changed ' + k); C[k] = C[k].replaceAll(a, b); };
// uniforms are copied when a material is first compiled: hand every copy the same shared objects
const clone = THREE.UniformsUtils.clone; THREE.UniformsUtils.clone = s => { const d = clone(s); if (s.fogColor) for (const k in L) if (!d[k]) d[k] = L[k]; return d; };

// ---- haze: thicker near the ground, brighter towards the sun, the same colour as the bottom of the sky
swap('fog_pars_vertex', 'varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vHz; varying highp vec3 vGo; attribute vec4 lGoA, lGoB;');
swap('fog_vertex', 'vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vHz = mvPosition.xyz;\n#ifndef GO_SET\nvGo = vec3(0.);\n#endif');
swap('fog_pars_fragment', 'varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vHz; varying highp vec3 vGo;');
C.project_vertex += /* glsl */`
#ifdef USE_FOG
#define GO_SET
#ifdef MOVE_OWN
vGo = moveOwn;
#else
{ vec3 goArm = transformed;
  #ifdef USE_INSTANCING
  goArm = mat3(instanceMatrix) * goArm;
  #endif
  vGo = lGoA.xyz + cross(lGoB.xyz, mat3(modelMatrix) * goArm);
  #ifdef USE_SKINNING
  if (lGoA.w > 1.5) { mat4 goBones = getBoneMatrix(skinIndex.x + lGoA.w) * skinWeight.x + getBoneMatrix(skinIndex.y + lGoA.w) * skinWeight.y + getBoneMatrix(skinIndex.z + lGoA.w) * skinWeight.z + getBoneMatrix(skinIndex.w + lGoA.w) * skinWeight.w; vGo += mat3(modelMatrix) * ((bindMatrixInverse * skinned).xyz - (goBones * skinVertex).xyz); }
  #endif
}
#endif
#endif`;
/** octa, unocta: a direction as two numbers from 0 to 1 and back. envShare: the share of its surroundings that a surface with this mirror strength at right angles (f0) and roughness sends to the eye (after Lazarov and Karis). */
export const FACE = /* glsl */`
vec2 octa(vec3 n) { n /= abs(n.x) + abs(n.y) + abs(n.z); vec2 p = n.z >= 0. ? n.xy : (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.); return p * .5 + .5; }
vec3 unocta(vec2 e) { e = e * 2. - 1.; vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); float t = max(-n.z, 0.); n.x += n.x >= 0. ? -t : t; n.y += n.y >= 0. ? -t : t; return normalize(n); }
float envShare(float f0, float rough, float nv) { vec4 r = rough * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; vec2 ab = vec2(-1.04, 1.04) * a + r.zw; return clamp(f0 * ab.x + ab.y, 0., 1.); }`;
export const HAZE = /* glsl */`
vec3 hazeAt(vec3 d, vec3 base, vec3 sun, vec4 glow) { float s = max(dot(d, sun), 0.); return base + glow.rgb * (pow(s, 5.) * .3 + pow(s, 40.) * .5) * smoothstep(-.35, .1, d.y); }
float hazeDepth(vec3 v, float eye, float k, float h) { float l = length(v), a = max(eye, 0.) / h, b = v.y / h; return k * (l + 900. * (1. - exp(-l / 600.))) * exp(-min(a, 20.)) * (abs(b) < .01 ? 1. - b * .5 : (1. - exp(-clamp(b, -20., 20.))) / clamp(b, -20., 20.)); }`;
/** Light of a distant surface before the haze is laid over it. metres: hazeDepth with a density of one. shine: glow of the sun in the haze, hazeAt over black. far: colour of the air between (rgb) and strength (a, 0 leaves the surface as it is). */
const DISTANCE = /* glsl */`
vec3 distant(vec3 c, float metres, vec3 shine, vec4 far) { float away = far.a * (1. - exp(-max(metres - 300., 0.) / 3200.)); return mix(mix(c, vec3(dot(c, vec3(.3, .59, .11))), away * .65), far.rgb + shine, away * .42); }`;
C.fog_pars_fragment = `
#ifndef LIGHT_PARS
#define LIGHT_PARS
uniform highp sampler2DArray lTown; uniform vec4 lMap, lSun, lGlow, lFar, lAir, lSh, lQ; uniform vec3 lSunC, lSky; uniform highp mat4 lWas; uniform float lTick;
#define lDot (gl_FragCoord.xy + lTick)
${RHYTHM}
float lGrain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
${HAZE}
${DISTANCE}
${FACE}
vec3 lUv(vec2 p, float k) { return vec3((p - lMap.xy) * lMap.zw, k); }
// how much of the sky a surface sees over the roofs around it: 1 in an open square, about .3 at the foot of a narrow street
float skySeen(vec3 p, vec3 n) { vec3 q = lUv(p.xz + n.xz * 3.2, 0.); vec4 a = texture(lTown, q), b = texture(lTown, vec3(q.xy, 1.)); float t = (p.y + n.y - 1.5) / 12.5; a = mix(a, b, clamp(t, 0., 1.)); float side = clamp(a.g + dot(n.xz, a.ba * 2. - 1.) * 1.15, 0., 1.), v = mix(side, a.r, clamp(n.y * n.y + .12, 0., 1.)); return 1. - (1. - v) * exp(-max(t - 1., 0.) * 1.15); }
// what a shiny surface mirrors: the sky, unless a building stands in the way (found by walking over the town map)
vec3 mirrored(vec3 sky, vec3 p, vec3 n, vec3 r, float rough, float v) {
  float seen = clamp(v * 1.15 + max(r.y, 0.) * .5, 0., 1.); vec3 wall = lSky * (.1 + .16 * v); float wide = length(fwidth(r)) + rough * .5; // wide: how much of the street one pixel mirrors
  if (rough < .45 && lQ.z > .5) { float l = max(length(r.xz), .05), d = 2.6, hit = 0., k = r.y / l; vec2 g = r.xz / l; vec3 o = p + n * .6; vec4 e = vec4(0.);
    for (int i = 0; i < 11; i++) { e = texture(lTown, lUv(o.xz + g * d, 4.)); float h = e.a * e.a * ${WALL_H.toFixed(1)}, y = o.y + k * d; if (h > max(y, 1.5)) { hit = smoothstep(0., 1.5 + wide * d, h - y); break; } d *= 1.42; }
    if (hit > 0.) { float s = texture(lTown, lUv(o.xz + g * (d - 2.5), 2.)).a * 80., y = o.y + k * d, face = max(dot(-g, lSun.xz), 0.), fa = abs(fract(y / 3.4) - .5) * 3.4, fb = abs(fract((abs(g.x) > abs(g.y) ? o.z + g.y * d : o.x + g.x * d) / 2.7) - .5) * 2.7, sp = wide * d, w = mix(smoothstep(.95 + .12, .95 - .12, fa) * smoothstep(.62 + .12, .62 - .12, fb), .26, smoothstep(.25, 1.1, sp)); wall = e.rgb * e.rgb * (1. - w * .6) * (lSky * .3 + lSunC * face * smoothstep(-1., 1., y - s) * .3) + vec3(1., .75, .42) * w * lAir.y * .9 * uWake.w; }
    else if (r.y < 0.) { wall = lSky * .05; hit = smoothstep(0., -.12, r.y); } seen = mix(1. - hit, seen, smoothstep(.12, .45, rough)); }
  return mix(wall, sky, seen); }
#endif
` + C.fog_pars_fragment;
C.fog_fragment = `#ifdef USE_FOG
  { vec3 hv = vHz * mat3(viewMatrix), hs = hazeAt(normalize(hv), vec3(0.), lSun.xyz, lGlow); float hm = hazeDepth(hv, cameraPosition.y, 1., max(lAir.x, 1.)), hd = fogDensity * hm; gl_FragColor.rgb = mix(fogColor + hs, distant(gl_FragColor.rgb, hm, hs, lFar), exp(-hd)); }
#endif`;

const TURN = 'o = vec2(o.x * -.7374 - o.y * .6755, o.x * .6755 + o.y * -.7374);', look = (name, map, c, z, n, more = '', swing = '') => { const at = p => `texture(m, ${c === 'vec3' ? `vec3(${p}, ${z})` : `vec4(${p}, c.z, ${z})`})`, d = c === 'vec3' ? 'c.z' : 'c.w'; return `
float ${name}(${map} m, ${c} c, vec4 k, bool fine, bool all, float phi${more}) {
  float r = fine ? ${swing ? '(at > 0 ? .26 : .17)' : '.17'} : k.z, s = 0.; vec2 o = vec2(cos(phi), sin(phi)); if (!all) { s = ${at('c.xy').replace(z, 'Z0')}; for (int i = 0; i < 4; i++) { s += ${at('c.xy + o * r * k.x').replace(z, 'Z1')}; o = vec2(-o.y, o.x); } if (!fine || s < .01 || s > 4.99) return s * .2; }
  if (fine) { float way = 0.; for (int i = 0; i < ${n - 1 & ~1}; i++) { float far = float(i & 1); way += (1. - ${at(`c.xy + o * (.2 * k.x * sqrt((float(i / 2) + .5) / ${(n - 1) >> 1}.))`).replace(z, 'Z2')}) * (${(15 / (n - 1 >> 1)).toFixed(4)} + ${(39 / (n - 1 >> 1)).toFixed(4)} * far); if (far > 0.) ${TURN} } r = max(k.z, .014 + way * .0024); ${swing} }
  s = 0.; for (int i = 0; i < ${n}; i++) { s += ${at(`c.xy + o * (r * k.x * sqrt((float(i) + .5) / ${n}.))`).replace(z, 'Z1')}; ${TURN} } return s / ${n}.; }`.replaceAll('Z0', d).replaceAll('Z1', d + ' - r * k.w * k.y').replaceAll('Z2', d + ' - (1.5 + 7.5 * far) * k.y'); };
/** Where the kept shadows lie (Kept.lay in kept.js writes it). sunward(at, v): v along the axes of the pictures. stir(w): how far leaves at w swing in the wind. */
export const KEEP = /* glsl */`
layout(std140) uniform Keep { highp vec4 lKeep[23]; };
vec3 sunward(int at, vec3 v) { return vec3(dot(lKeep[at].xyz, v), dot(lKeep[at + 1].xyz, v), dot(lKeep[at + 2].xyz, v)); }
vec3 stir(vec3 w) { float t = lKeep[0].y, g = .3 + .95 * smoothstep(-.7, 1.5, sin(dot(w.xz, vec2(.043, .027)) - t * .62) + .6 * sin(dot(w.xz, vec2(-.037, .081)) - t * .97 + 1.7)), a = dot(w.xz, vec2(.31, .23)), q = dot(w.xz, vec2(1.7, 2.3));
  vec2 v = vec2(sin(t * .7 + a), cos(t * .53 + a * 1.7)) * .075 + vec2(sin(t * 1.3 + q), cos(t * 1.1 + q * 1.3)) * .03 + vec2(sin(t * 4.7 + q * 3.), cos(t * 5.3 + q * 2.7)) * .012; return vec3(v.x, 0., v.y) * lKeep[0].z * g; }`;
C.shadowmap_pars_fragment += /* glsl */`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && defined(SHADOWMAP_TYPE_PCF) && defined(LIGHT_PARS)
uniform highp sampler2DArrayShadow lKept;
${KEEP}
${look('ring', 'sampler2DShadow', 'vec3', 'Z', 7)}
${look('kept', 'highp sampler2DArrayShadow', 'vec4', 'Z', 14, ', int at, vec3 w', 'if (at > 0) c.xy -= sunward(at, stir(w)).xy * k.x * min(way * .06, 1.);')}
vec4 keptAt(vec3 c, vec4 b, vec4 s, float bias) { return vec4((c.xy - b.xy) * s.x + .5, b.w, (b.z - c.z - bias) * s.y); }
float keptRim(vec3 c, vec4 b, vec4 s) { vec3 o = c - vec3(b.xy, b.z - s.z); vec2 q = abs(o.xy); return max(max(q.x, q.y), length(o) * .75) * 2. * s.x; }
float kept4(vec4 c, float r, float phi) { float s = 0.; vec2 o = vec2(cos(phi), sin(phi)); for (int i = 0; i < 4; i++) { s += texture(lKept, vec4(c.xy + o * (r * sqrt((float(i) + .5) / 4.)), c.zw)); ${TURN} } return s * .25; }
float farIn(vec3 c, vec4 b, vec4 s, vec3 w, vec3 n, float phi) { vec4 q = keptAt(c, b, s, 0.); vec2 e = abs(q.xy - .5); if (max(e.x, e.y) > .495) {
#ifdef WATER_SURFACE
  return 1.;
#else
  return smoothstep(-1.5, 1.5, w.y - 1.2 + n.y - texture(lTown, lUv(w.xz + n.xz * 2.5, 2.)).a * 80.);
#endif
  } return kept4(q, 1.3 * s.w * s.x, phi); }
float keptOne(int at, vec3 w, vec3 n, float phi, bool all) {
  vec3 c = sunward(at, w + vec3(0., vLand, 0.)), d = sunward(at, n); float nl = max(d.z, .2), steep = sqrt(max(0., 1. - nl * nl)) / nl, s = 1., a = 1., f = 1.; if (all && d.z < -.1 && dot(vViewPosition, vViewPosition) > 150.) return 0.;
  if (all) { a = smoothstep(.86, .97, max(keptRim(c, lKeep[at + 3], lKeep[at + 4]), keptRim(c, lKeep[at + 9], lKeep[at + 10]))); f = a > 0. ? smoothstep(.86, .98, keptRim(c, lKeep[at + 5], lKeep[at + 6])) : 0.;
    for (int i = 0; i < 3; i++) { if (i < 2 ? a >= 1. || s <= 0. : a <= 0. || f >= 1.) continue; int j = at + (i == 0 ? 3 : i == 1 ? 9 : 5); vec4 b = lKeep[j], e = lKeep[j + 1]; vec3 p = c + d * e.w * 1.3; float t = kept(lKept, keptAt(p, b, e, .03 + .5 * e.w), vec4(e.x, e.y, lQ.x > 1.5 ? .7 * e.w : 1.2 * e.w, steep), lQ.x > 1.5, false, phi, i == 1 ? at : 0, w); if (i < 2) s = min(s, t); else s = mix(s, mix(t, 1., f), a); } }
  if (f > 0. && lQ.y > .5) s += (all ? a : 1.) * f * (farIn(c + d * .9, lKeep[at + 7], lKeep[at + 8], w, n, phi) - 1.); return s; }
float keptShade(vec3 w, vec3 n, float phi, bool all) { float k = lKeep[0].x, s = 1.; for (int i = 0; i < 2; i++) { float t = keptOne(i == 1 || phi < -k * PI2 ? 12 : 1, w, n, phi, all); if (i == 0) s = t; else s = mix(s, t, k); if (k <= 0.) break; } return s; }
float sunShade(sampler2DShadow m, vec4 sc, float bias, vec2 size, vec3 w, vec3 n) {
  vec3 c = sc.xyz / sc.w; c.z += bias; vec2 q = abs(c.xy - .5); float e = max(q.x, q.y) * 2., phi = interleavedGradientNoise(lDot) * PI2, s = 1., t = 1., on = lKeep[0].w, k = smoothstep(.86, .98, e); bool kept_ = on > 0.;
  if (kept_ || k > 0. && lQ.y > .5) t = keptShade(w, n, phi, kept_);
  if (e < 1. && c.z <= 1.) { if (on < 1.) s = ring(m, c, vec4(lSh.x, lSh.y, lQ.x > 1.5 ? .028 : 2.2 / (size.x * lSh.x), 0.), lQ.x > 1.5, true, phi); else if (t > 0.) { vec3 o = vec3(cos(phi), sin(phi), 0.) * max(.03 * lSh.x, 1. / size.x); s = (texture(m, c) + texture(m, c + o) + texture(m, c - o)) / 3.; } }
  s = mix(s, kept_ ? min(s, t) : t, max(on, k));
  vec2 o = 1. - 2. * floor(fract(gl_FragCoord.xy * .5) * 2.); float sx = s + dFdx(s) * o.x * .5; return clamp(sx + dFdy(sx) * o.y * .5, 0., 1.); } // each block of four pixels shares its findings, so that the scatter does not show as a weave
#ifdef WILD
#define FAR_TOO 0.
#else
#define FAR_TOO 1.
#endif
float leafOne(int at, vec3 w, float phi, bool all) {
  vec3 c = sunward(at, w + vec3(0., vLand, 0.)); float a = all ? max(keptRim(c, lKeep[at + 3], lKeep[at + 4]), keptRim(c, lKeep[at + 9], lKeep[at + 10])) + phi * .012 : 1.; int j = at + 5; if (a >= 1. && (!all || keptRim(c, lKeep[j], lKeep[j + 1]) + phi * .015 >= 1.)) { vec3 up = vec3(0., 1., 0.); return lQ.y * FAR_TOO > .5 ? farIn(c + sunward(at, up) * .9, lKeep[at + 7], lKeep[at + 8], w, up, phi) : 1.; }
  if (a < 1.) { if (texture(lKept, keptAt(c, lKeep[at + 3], lKeep[at + 4], .16)) <= 0.) return 0.; j = at + 9; } vec4 e = lKeep[j + 1]; return kept4(keptAt(c, lKeep[j], e, .16), max(.08, 1.1 * e.w) * e.x, phi); }
float leafShade(sampler2DShadow m, vec4 sc, float bias, vec2 size, vec3 w) {
  vec3 c = sc.xyz / sc.w; c.z += bias; vec2 q = abs(c.xy - .5); float e = max(q.x, q.y) * 2., phi = interleavedGradientNoise(lDot) * PI2, s = 1., t = 1., on = lKeep[0].w, k = smoothstep(.86, .98, e) * step(.5, lQ.y * FAR_TOO);
  if (on > 0. || k > 0.) { float f = lKeep[0].x; for (int i = 0; i < 2; i++) { float u = leafOne(i == 1 || phi < -f * PI2 ? 12 : 1, w, phi, on > 0.); if (i == 0) t = u; else t = mix(t, u, f); if (f <= 0.) break; } }
  if (e < 1. && c.z <= 1. && (on < 1. || t > 0.)) { if (on < 1.) s = ring(m, c, vec4(1., 1., 2.2 / size.x, 0.), false, false, phi); else s = texture(m, c); }
  return mix(s, on > 0. ? min(s, t) : t, max(on, k)); }
#endif`;
{ const at = C.lights_fragment_begin, a = at.indexOf('getShadow( directionalShadowMap'), b = at.indexOf(': 1.0;', a); if (a < 0) throw new Error('light: three.js changed the sun'); C.lights_fragment_begin = at.slice(0, a) + 'sunShade( directionalShadowMap[ i ], vDirectionalShadowCoord[ i ], directionalLightShadow.shadowBias, directionalLightShadow.shadowMapSize, lW, lN ) ' + at.slice(b); }
C.lights_fragment_begin = `vec3 lW = cameraPosition - vViewPosition * mat3( viewMatrix ) - vec3( 0., vLand, 0. ), lN = normal * mat3( viewMatrix ); float lV = 1.;\n` + C.lights_fragment_begin;
// the few real lamp lights share the work with the lamps in the town map
// (a true loop instead of six written-out copies: every shader builds faster, and by day no lamp is worked out at all; lamps never cast shadows here)
{ const s = C.lights_fragment_begin, a = s.indexOf('#pragma unroll_loop_start'), e = '#pragma unroll_loop_end', b = s.indexOf(e, a) + e.length; if (a < 0 || !s.slice(a, b).includes('getPointLightInfo')) throw new Error('light: three.js changed the lamps'); C.lights_fragment_begin = s.slice(0, a) + `if ( lSh.z > .5 ) for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) { pointLight = pointLights[ i ]; getPointLightInfo( pointLight, geometryPosition, directLight ); directLight.color *= .55; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }` + s.slice(b); }

// a real bicycle lamp has no hard rim
swap('lights_pars_begin', 'return smoothstep( coneCosine, penumbraCosine, angleCosine );', 'float s = smoothstep( coneCosine, penumbraCosine, angleCosine ); return s * s * s;');

// ---- light from the sky, from sunlit walls and paving, and from lamps
C.sky_fragment_maps = C.lights_fragment_maps;
swap('lights_fragment_maps', 'irradiance += getIBLIrradiance( geometryNormal );', /* glsl */`
  { lV = skySeen(lW, lN); vec4 lB = texture(lTown, lUv(lW.xz + lN.xz * 3.2, 2.)); float hi = exp(-max(lW.y - 5., 0.) * .035);
    irradiance = irradiance * mix(.3, 1., lV) + getIBLIrradiance(geometryNormal) * lV + lSky * (1. - lV) * lQ.w * vec3(1., .95, .87) + mix(vec3(dot(lB.rgb * lB.rgb, vec3(.3, .59, .11))), lB.rgb * lB.rgb, .55) * lSunC * hi * (1. - .45 * max(lN.y, 0.));
    bool lamps = lAir.y > .05;
    #ifdef HZ_OWN
      lamps = lamps && inTown(lW.xz);
    #endif
    if (lamps) { float on = sqrt(min(1., 6. - .3 / lAir.y)); vec3 g = texture(lTown, lUv(lW.xz + lN.xz * 2.4, 3.)).rgb * on, o = texture(lTown, lUv(lW.xz - lN.xz * 2.4, 3.)).rgb * on; float y = max(lW.y - 4., 0.) / 4.5, f = dot(g, g), side = f / (f + dot(o, o) + .002); irradiance += g * g * 5. * lAir.y * (.62 + .38 * lN.y) * (.24 + 1.52 * side * side * (3. - 2. * side)) / (1. + y * y); } }`); // side: which way the light lies, so that faces, coats and cars have a bright and a dark side at night
swap('lights_fragment_maps', 'radiance += iblRadiance;', /* glsl */`
  #ifdef STANDARD
  #ifdef USE_CLEARCOAT
  iblRadiance *= lV;
  #else
  iblRadiance = mirrored(iblRadiance, lW, lN, reflect(-geometryViewDir, geometryNormal) * mat3(viewMatrix), material.roughness, lV);
  #endif
  #endif
  radiance += iblRadiance;`);
// a camera set for a lit street at night finds shop windows much brighter than the walls round them. Dark corners of a lit room stay dark, or the window turns into flat paper; pure colours (coloured floodlight, tail lamps) have their full strength already
C.lights_fragment_end += `\n#ifdef LIGHT_PARS\n{ float eM = max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b)), eS = 1. - min(totalEmissiveRadiance.r, min(totalEmissiveRadiance.g, totalEmissiveRadiance.b)) / max(eM, 1e-4); totalEmissiveRadiance *= 1. + smoothstep(.3, 1., lAir.y) * 2.8 * smoothstep(.03, .5, eM) / (1. + eM * 1.4) * (1. - .9 * smoothstep(.72, .95, eS)); }\n#endif`;
swap('lights_fragment_maps', 'clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );', 'clearcoatRadiance += mirrored(getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness ), lW, lN, reflect(-geometryViewDir, geometryClearcoatNormal) * mat3(viewMatrix), material.clearcoatRoughness, lV);');
C.water_fragment_maps = `if (SKY_WATER) {
  #include <sky_fragment_maps>
} else {
  #include <lights_fragment_maps>
}`;

// ---- alpha of solid things carries a note to the finishing pass. Dry: 1 = lit by the sky only, 0 = by sun or lamp only (soft shade must not dirty sunshine). Wet: 1 - how strongly the ground mirrors.
C.opaque_fragment += /* glsl */`
#if defined(OPAQUE) && defined(STANDARD) && defined(LIGHT_PARS)
  { const vec3 lum = vec3(.3, .59, .11); float all = dot(outgoingLight, lum) + 1e-4; gl_FragColor.a = clamp(dot(reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular, lum) / all, 0., 1.);
    if (lAir.z > .3) { float f = clamp(dot(material.specularColor, vec3(.333)) * material.dfg.x + material.dfg.y, 0., 1.); gl_FragColor.a = 1. - (lN.y > .85 && lW.y < .6 ? f * (1. - smoothstep(.1, .62, material.roughness) * .55) : 0.); } }
#endif`;
C.opaque_fragment += /* glsl */`
#ifdef LIGHT_PARS
#ifdef ALPHA_TO_COVERAGE
  float covered = gl_FragColor.a; if (lTick > 0.) { if (gl_FragColor.a < lGrain(lDot + 17.)) discard; gl_FragColor.a = 1.; }
#endif
#if defined(MANY_OUT) && defined(USE_FOG) && (defined(OPAQUE) || defined(ALPHA_TO_COVERAGE))
  #ifdef STANDARD
  { vec3 faceN = normal; float faceR = roughnessFactor, face0 = mix(.04, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), metalnessFactor), faceK = envShare(face0, faceR, abs(dot(faceN, normalize(vViewPosition))));
  #ifdef USE_CLEARCOAT
    float coatK = material.clearcoat * envShare(.04, material.clearcoatRoughness, abs(dot(clearcoatNormal, normalize(vViewPosition)))); if (coatK > faceK * .5) { faceN = clearcoatNormal; faceR = material.clearcoatRoughness; faceK = coatK; }
  #endif
    pc_face = vec4(octa(normalize(faceN)), max(faceR, .01), faceK);
  #if defined(THIN) && defined(ALPHA_TO_COVERAGE)
    if (lTick > 0. && covered < .95) pc_face.b = 2.;
  #endif
  }
  #endif
  if (dot(vGo, vGo) > 1e-11) { vec3 goAt = vHz * mat3(viewMatrix); vec4 goA = lWas * vec4(goAt, 1.), goB = lWas * vec4(goAt - vGo, 1.); if (min(goA.w, goB.w) > .01) pc_go.xy = (goA.xy / goA.w - goB.xy / goB.w) * .5; }
#endif
#endif`;
