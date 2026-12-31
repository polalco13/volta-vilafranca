// The look of road, pavement, kerb, paint and street ironwork, dry and in the rain. Everything here is one set of GLSL helpers that patch
// three.js's standard material, so sun, shadow, sky and fog work as on every other thing in town.
import * as THREE from 'three';
import { R, SN, SM, WN, WM, REACH, REACH_GRACIA, KR, FIELD, PANOT_TONE } from './map.js';
import { STONE } from './kerb.js';
import { HASH, LAYER, PANOT, TILE } from './stone.js';
import { lies } from '../land.js';
import { GAUDI, GAUDI_RELIEF } from './panot-gaudi.js';
import { BLOCK_DETAIL, BLOCK_HEAD, BLOCK_LATTICE } from '../passeig/paving.js';

/** On film the mirror goes on past the edge of the picture: there it takes what lies at the edge, instead of turning dark. */
const FILM = typeof location !== 'undefined' && /[?&]film/.test(location.search);
const f = (v, n = 3) => (+v).toFixed(n);
/** Where am I? street(w) reads the four nearest texels and picks the street that owns this exact spot, so borders are sharp. */
const WHERE = `varying vec3 vP; uniform sampler2D tStreet, tWear, tN; uniform vec2 uAt; uniform float uWet, uPavingWet, uNight, uTime, uFine; ${HASH}
  struct Street { vec2 q; vec2 dir; float hw, rank, pave, road, one, tone, on, seam; };
  // the packed numbers are whole and below 2^24: adding a half before int() would round odd ones up. Where bit 12 is set this is not a street but a field of an open square (no width) or the round end of a street. Then v.b holds the direction and, below it, the half size of the field or where the street ends, see map.js
  Street street(vec2 w) { Street s; s.on = 0.; s.seam = 9.; s.q = w; s.dir = vec2(1., 0.); s.hw = 4.; s.rank = 5.; s.pave = 0.; s.road = 0.; s.one = 0.; s.tone = .5; vec2 g = (w - uAt) * ${f(1 / SM)} + ${f(SN / 2, 1)}, b = floor(g - .5); if (min(b.x, b.y) < 0. || max(b.x, b.y) > ${f(SN - 2, 1)}) return s;
    float best = 1e8, pk = 0., ks[4], as[4]; vec2 ds[4]; for (int i = 0; i < 4; i++) { ks[i] = 1e8; as[i] = 0.; ds[i] = vec2(0.); } for (int i = 0; i < 4; i++) { ivec2 t = ivec2(b) + ivec2(i & 1, i >> 1); vec4 v = texelFetch(tStreet, t, 0); if (v.a < .5) continue; int p = int(v.a); bool cp = (p >> 12 & 1) == 1, fd = cp && (p & 255) == 0; int eb = int(v.b); float ea = float(eb >> 14) * .00613592315; vec2 d = cp ? vec2(cos(ea), sin(ea)) : vec2(v.b, sqrt(max(0., 1. - v.b * v.b)) * ((p >> 11 & 1) == 1 ? -1. : 1.)), o = w - ((vec2(t) + ${f(.5 - SN / 2, 1)}) * ${f(SM)} + uAt); float hw = float(p & 255) / 20., rank = float(p >> 8 & 7), lat = v.g + dot(o, vec2(-d.y, d.x)), al = abs(lat), over = cp ? abs(v.r + dot(o, d) - float(eb & 16383) * .1) : 0., key = cp ? 1. + max(al - hw, 0.) + 1.2 * over : al < hw ? rank * 2. - 20. + al / hw : al - hw;
      if (cp && !fd) { float out2 = over - ${f(REACH - .9)}; s.seam = min(s.seam, abs(out2)); if (out2 > 0.) continue; } // cut straight, like the sides
      if (fd) { vec2 ex = vec2(float(eb >> 7 & 127), float(eb & 127)) * 2.; float out1 = max(abs(v.r + dot(o, d)) - ex.x, al - ex.y); s.seam = min(s.seam, abs(out1)); if (out1 > 0.) continue; key = ${f(FIELD)} + min(.4, ex.x * ex.y * 2e-5); }
      ks[i] = key; as[i] = v.a; ds[i] = d; if (key < best) { best = key; pk = v.a; s.q = vec2(v.r + dot(o, d), lat); s.dir = d; s.hw = hw; s.rank = rank; } }
    if (pk < .5) return s; for (int i = 0; i < 4; i++) if (s.hw < .05 && ks[i] < 1e7 && (int(as[i]) & 255) == 0) continue; else if (dot(ds[i], s.dir) < .985 && ks[i] < 1e7 || abs(as[i] - pk) > .5 && ks[i] - best > .06) s.seam = min(s.seam, (ks[i] - best) * .7); // metres to where another street's paving begins. Two lengths of one street lie on the same line and tie: that is no seam
    int p = int(pk); s.pave = float(p >> 13 & 7); s.road = float(p >> 16 & 3); s.one = float(p >> 18 & 1); s.tone = float(p >> 19 & 31) / 32.; vec2 e = abs(w - uAt) / ${f(SN * SM / 2, 1)}; s.on = smoothstep(.99, .9, max(e.x, e.y)); return s; }
  // x: metres to the kerb, y: under a tree, z: a crossing or a bus stop, w: a drain
  vec4 wear(vec2 w) { vec2 u = (w - uAt) * ${f(1 / (WN * WM), 7)}; vec2 e = abs(u) * 2.; float k = smoothstep(1., .9, max(e.x, e.y)); vec4 t = textureLod(tWear, u + .5, 0.) * k; t.x = (1. - t.x) * ${f(KR)}; return t; }
  vec2 turn(vec2 v, vec2 d) { return vec2(dot(v, d), dot(v, vec2(-d.y, d.x))); } // into the street's own directions`;

/** Rain: how deep the water stands, rings from drops, and reflections of what was on screen a moment ago. */
const RAIN = `uniform sampler2D tPrev, tPrevD; uniform mat4 uPV; uniform vec3 uLens;
  float pool(vec2 w, float kerb, float low, vec2 dx, vec2 dy) { float a = textureGrad(tN, w / 47., dx / 47., dy / 47.).g, b = textureGrad(tN, w / 11. + .37, dx / 11., dy / 11.).r, c = textureGrad(tN, w / 2.7, dx / 2.7, dy / 2.7).r; float d = a * .5 + b * .4 + c * .1 + .2 * smoothstep(.9, .0, kerb) + low; return smoothstep(.500, .548, d); }
  vec2 rings(vec2 w, float far) { vec2 n = vec2(0.); if (far > 26.) return n; for (int k = 0; k < 3; k++) { vec2 p = w * (k == 0 ? 3.1 : k == 1 ? 4.3 : 5.9) + float(k) * 7.7, c = floor(p); float r = hs(c + float(k) * 19.), t = uTime * (1.1 + r * .5) + r * 9., a = fract(t); float n0 = floor(t); vec2 o = .3 + .4 * vec2(hs(c + n0 * 3.), hs(c + n0 * 3. + 50.)), d = fract(p) - o; float l = length(d); n += d / (l + .02) * sin((l - a * .34) * 62.) * smoothstep(.07, .0, abs(l - a * .34)) * (1. - a) * smoothstep(.36, .2, l); } return n * smoothstep(26., 10., far); }
  float lens(float d) { return uLens.x > 1.5 ? d : uLens.y * uLens.z / (uLens.z - d * (uLens.z - uLens.y)); } // stored depth to metres
  vec4 mirror(vec3 p, vec3 r, float jit, float first) { if (uLens.x < .5 || r.y < .004) return vec4(0.); float t = first * (1. + jit), t0 = 0., zl = 0.; vec2 ul = vec2(.5); for (int i = 0; i < 13; i++) { vec4 c = uPV * vec4(p + r * t, 1.); if (c.w < .1) return vec4(0.); vec2 u = c.xy / c.w * .5 + .5; ${FILM ? 'if (u.y < 0.) return vec4(0.); if (u.x < 0. || u.x > 1. || u.y > 1.) { ul = clamp(u, vec2(.004), vec2(.996)); zl = 1e9; break; }' : 'if (u.x < 0. || u.x > 1. || u.y > 1. || u.y < 0.) return vec4(0.);'} float z = lens(textureLod(tPrevD, u, 0.).r), dz = c.w - z; zl = z; ul = u;
      if (dz > .0 && dz < max(.7, (t - t0) * 1.6 + t * .1)) { float a = t0, b = t; for (int k = 0; k < 4; k++) { float m = (a + b) * .5; vec4 q = uPV * vec4(p + r * m, 1.); vec2 v = q.xy / q.w * .5 + .5; if (q.w > lens(textureLod(tPrevD, v, 0.).r)) b = m; else a = m; } c = uPV * vec4(p + r * b, 1.); u = c.xy / c.w * .5 + .5; vec2 e = min(u, 1. - u); return vec4(min(textureLod(tPrev, u, 0.).rgb, vec3(7.)), ${FILM ? '1.' : 'smoothstep(0., .07, e.x) * smoothstep(0., .1, e.y)'}); } t0 = t; t *= 1.6; } if (zl > uLens.z * .4) { vec2 e = min(ul, 1. - ul); return vec4(min(textureLod(tPrev, ul, 0.).rgb, vec3(7.)), ${FILM ? '1.' : 'smoothstep(0., .07, e.x) * smoothstep(0., .1, e.y)'}); } return vec4(0.); }`; // a ray that meets nothing and ends on the sky mirrors that sky
const RAINLIGHT = `#include <lights_fragment_maps>
  if (gGloss > .02) { vec3 vi = normalize(vP - landEye), nw = normalize((vec4(normal, 0.) * viewMatrix).xyz), rr = reflect(vi, nw); rr.y = max(rr.y, .015); float jt = lGrain(lDot); vec4 mr = mirror(vP + vec3(0., .02 + vLand, 0.), normalize(rr), jt * .3, .35);
    radiance *= mix(1., mix(.42, 1., smoothstep(.08, .6, rr.y)), gShut); radiance = mix(radiance, mr.rgb, mr.a * gGloss); }`; // houses hide the low sky, so what the ray misses is darker than open sky

/** Patches a standard material. head: declarations; colour: sets diffuseColor, gRough, gN (the surface normal, world space); */
export function patch(m, key, { head = '', vary = '', vhead = '', vert = '', colour, uniforms = {}, rough = 'gRough', light = RAINLIGHT, level = false }) { // level: the colour code has worked in the slope of the ground by itself
  lies(m);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, R, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; ${vary} ${vhead}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert}\nvP = (modelMatrix * vec4(transformed, 1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray tStone, tStoneN; float gRough, gGloss = 0., gShut = 1.; vec3 gN = vec3(0., 1., 0.); ${vary}\n${WHERE}\n${RAIN}\n${head}`)
      .replace('#include <map_fragment>', '').replace('#include <color_fragment>', `{ ${colour} }`).replace('#include <roughnessmap_fragment>', `float roughnessFactor = ${rough};`).replace('#include <normal_fragment_maps>', `${level ? '' : '{ vec3 gU = (vec4(normalize(vNormal), 0.) * viewMatrix).xyz; if (gU.y > .5) gN = normalize(vec3(gN.xz + gU.xz / gU.y * gN.y, gN.y).xzy); }'} normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);`).replace('#include <lights_fragment_maps>', light); };
  m.customProgramCacheKey = () => 'road:' + key; return m;
}
/** Rain on a flat surface: colour goes dark, the relief drowns, and pools appear. `soak` is how much a dry stone darkens. */
export const WETTEN = (soak, film, low, wet = 'uWet') => `{
  vec2 poolDx = dFdx(vP.xz), poolDy = dFdy(vP.xz);
  if (${wet} > .01) {
    float water = ${wet}, pl = water * pool(vP.xz, kd, ${low}, poolDx, poolDy);
    diffuseColor.rgb *= mix(1., mix(${soak}, ${soak} * .78, pl), water);
    gRough = mix(gRough, mix(${film}, .045, pl), water);
    gN = normalize(mix(gN, vec3(0., 1., 0.), .55 * water + .44 * pl));
    if (uWet > .01) {
      vec2 rg = rings(vP.xz, length(vP - landEye)) * (.10 * water + .24 * pl) * min(1., uWet / water);
      gN = normalize(gN + vec3(rg.x, 0., rg.y));
    }
    gGloss = water * mix(.8, 1., pl);
  }
}`;

const ROAD = `
  vec2 w = vP.xz, gx = dFdx(w), gy = dFdy(w); Street st = street(w); if (st.hw < .05) { st.on = 0.; st.hw = 4.; st.q = w; st.road = 0.; st.dir = vec2(1., 0.); } vec4 wr = wear(w); float kd = wr.x, far = length(vP - landEye); vec2 q = st.q, qx = turn(gx, st.dir), qy = turn(gy, st.dir); float ps = abs(qx.x) + abs(qy.x) + 1e-4, pl = abs(qx.y) + abs(qy.y) + 1e-4;
  vec4 n1 = texture2D(tN, w / 61.), n2 = texture2D(tN, w / 13.), n3 = texture2D(tN, w / 2.3); float s = q.x, lat = q.y, hw = st.hw, id = floor(st.tone * 32.), on = st.on;
  // one street is laid in stretches of different years
  float run = 55. + 70. * hs1(id, 2.), sec = floor((s + id * 7.3) / run), age = mix(st.tone, hs1(sec, id + 5.), .6), es = abs(fract((s + id * 7.3) / run + .5) - .5) * run;
  float lw = st.one > .5 ? 2. * hw / max(1., floor(hw / 1.65)) : hw / max(1., floor(hw / 3.3)), lx = (fract((lat + (st.one > .5 ? hw : 0.)) / lw) - .5) * lw, trk = smoothstep(.42, .08, abs(abs(lx) - .76 - (n2.r - .5) * .3)) * smoothstep(.5, 1.2, kd) * on, mid = smoothstep(.62, .05, abs(lx + (n2.b - .5) * .1)) * smoothstep(.6, 1.4, kd) * on;
  vec4 dt = textureGrad(tStone, vec3(w / ${f(TILE[LAYER.dirt])}, ${LAYER.dirt}.), gx / ${f(TILE[LAYER.dirt])}, gy / ${f(TILE[LAYER.dirt])}); float bump = .95, sealed = 0.; vec3 c; vec2 nn;
  if (st.road > 1.5 && on > .5) { // old town: granite from wall to wall, courses across the street, and a line of long stones down the middle that takes the water
    float ch = .21 - abs(lat), gr = abs(fract(s / 14.3 + st.tone * 7.) - .5) * 14.3; bool mid0 = ch > 0.; Flag f; vec2 ux, uy, tx, ty; vec2 cr = vec2(-st.dir.y, st.dir.x);
    if (mid0) { float x = s / .82, i = floor(x); f.id = vec2(i, 907. + id); f.o = vec2((x - i) * .82, lat + .21); f.len = .82; f.e = min(min(f.o.x, .82 - f.o.x), ch); ux = qx; uy = qy; tx = st.dir; ty = cr; } else { f = flag(vec2(lat, s), 4.); f.e = min(f.e, -ch); ux = qx.yx; uy = qy.yx; tx = cr; ty = st.dir; }
    float h = hs(f.id + 91.), h2 = hs(f.id + 177.), h3 = hs(f.id + 263.), px = max(ps, pl); vec2 fl = vec2(h < .5 ? 1. : -1., h2 < .5 ? 1. : -1.), u = (f.o * fl + vec2(h3, h) * 7.) / 2.4; vec4 a = textureGrad(tStone, vec3(u, ${LAYER.plank}.), ux * fl / 2.4, uy * fl / 2.4), b = textureGrad(tStoneN, vec3(u, ${LAYER.plank}.), ux * fl / 2.4, uy * fl / 2.4);
    vec3 tone = mix(shade1(f.id, 4.), vec3(1.), smoothstep(.10, .5, px) * .85); c = a.rgb * tone * (mid0 ? .66 : .74 + .20 * hs1(id, 3.)) * (1. + .45 * (n1.r - .5) + .5 * (n2.r - .5)); vec2 t2 = (b.xy * 2. - 1.) * fl * .8 + (vec2(h, h2) - .5) * .014; if (!mid0) t2 += vec2(0., f.o.y < .02 ? -.3 : 0.) * smoothstep(.016, .004, f.e) * smoothstep(.02, .005, px);
    float chip = smoothstep(.60, .74, n3.g * .5 + n3.a * .5) * .012, vis = min(1., .0075 / px), jt = smoothstep(.0034 + px * .55, .0034 - px * .35, f.e - chip) * vis; c *= 1. - .22 * smoothstep(.05, .0, f.e) * n3.g; c = mix(c, vec3(.052, .046, .038) * (.6 + .8 * n3.b), jt);
    float worn = smoothstep(hw * 1.05, hw * .35, abs(lat)) * smoothstep(.25, .6, n2.g + .2); gRough = mix(b.z, .40, worn * .75) + .3 * jt; nn = tx * t2.x + ty * t2.y; nn *= 1. - .45 * worn; if (mid0) nn -= cr * (lat / .21) * .10; bump = 1.;
    if (mid0 && gr < .30) { vec2 g = vec2(abs(gr - .15), abs(lat)); float bar = smoothstep(.25, .6, abs(fract(s / .045) - .5) * 2.), rim = step(.17, abs(lat)) + step(.275, gr); c = mix(vec3(.004), vec3(.050, .047, .043), max(bar, min(1., rim))); gRough = .55; nn = vec2(0.); } // an iron grating
    if (st.road > 2.5) bricks(lat, s, max(ps, pl), n1, n2, c, nn);
    c *= 1. - .25 * smoothstep(hw - .5, hw, abs(lat)) * n3.r; }
  else if (st.road > .5 && on > .5) { vec2 u = q.yx / ${f(TILE[LAYER.sett])}; vec2 ux = qx.yx / ${f(TILE[LAYER.sett])}, uy = qy.yx / ${f(TILE[LAYER.sett])}; vec4 a = textureGrad(tStone, vec3(u, ${LAYER.sett}.), ux, uy), b = textureGrad(tStoneN, vec3(u, ${LAYER.sett}.), ux, uy); c = mix(a.rgb, vec3(dot(a.rgb, vec3(.33))) * vec3(1.03, 1., .95), .55) * (1.12 + .6 * (n1.r - .5) + .45 * (n2.r - .5)); nn = b.xy * 2. - 1.; nn = st.dir * nn.y + vec2(-st.dir.y, st.dir.x) * nn.x; gRough = b.z * .5 + .42 - .08 * trk; c *= 1. - .12 * mid; bump = 1.; }
  else {
    // two mixes, a stretch of each: a coarse one, and more often a smooth dark one. Two copies at an angle hide the repeat
    float L = hs1(sec, id + 5.7) < .22 ? ${LAYER.mastic}. : ${LAYER.smooth}.; const float T = ${f(TILE[LAYER.mastic])}; const mat2 M = mat2(.819, .574, -.574, .819); float mx = uFine > .5 ? smoothstep(.45, .55, n2.r) : step(.5, n2.r); vec4 a = vec4(0.), a2 = a, b1 = vec4(.5, .5, .9, 1.), b2 = b1; if (mx < .99) { a = textureGrad(tStone, vec3(w / T, L), gx / T, gy / T); b1 = textureGrad(tStoneN, vec3(w / T, L), gx / T, gy / T); } if (mx > .01) { a2 = textureGrad(tStone, vec3(M * w / T / 1.13, L), M * gx / T / 1.13, M * gy / T / 1.13); b2 = textureGrad(tStoneN, vec3(M * w / T / 1.13, L), M * gx / T / 1.13, M * gy / T / 1.13); } c = mix(a.rgb, a2.rgb, mx); vec2 m2 = b2.xy * 2. - 1.; nn = mix(b1.xy * 2. - 1., vec2(M[0][0] * m2.x + M[0][1] * m2.y, M[1][0] * m2.x + M[1][1] * m2.y), mx); gRough = mix(b1.z, b2.z, mx);
    vec3 tone = mix(vec3(.70, .705, .715), vec3(1.16, 1.135, 1.085), smoothstep(.1, .95, age)); c = (L > 7.5 ? mix(vec3(.066), c, .55) : mix(vec3(.060), max(vec3(.012), c), .60)) * tone * mix(.94, 1.24, smoothstep(.32, .68, n1.r)) * mix(.92, 1.13, smoothstep(.32, .68, n2.r)); c = mix(c, vec3(dot(c, vec3(.3, .59, .11))) * vec3(1.02, 1., .96), .35); gRough += .06 * (age - .5) - .05; bump = mix(.6, .95, age);
    // trenches dug for pipes and cables, filled again and sealed round the edge
    for (int k = 0; k < 3; k++) { float cl = k == 0 ? 19. : k == 1 ? 43. : 71., fk = float(k), ci = floor(s / cl + fk * .37), r = hs1(ci, id + fk * 31.); if (r > (k == 0 ? .46 : k == 1 ? .55 : .6)) continue; float r2 = hs1(ci + 90., id + fk), r3 = hs1(ci + 190., id + fk), r4 = hs1(ci + 290., id + fk), r5 = hs1(ci + 390., id + fk); vec2 h = vec2(mix(1., cl * .42, r3 * r3), mix(.28, .72, r4)), o = vec2((ci + .5 - fk * .37) * cl + (r2 - .5) * (cl - 2. * h.x), mix(-hw + .75, hw - .75, r5)); if (r4 > .8) { h = vec2(mix(.3, .55, r3), hw + .2); o.y = 0.; } else if (r4 < .14) { h = vec2(mix(.4, .7, r3), mix(.4, .8, r2)); } if (k == 2) { h = vec2(mix(3., 13., r3), lw * .5); o.y = (floor(r5 * floor(2. * hw / lw + .5)) + .5) * lw - hw; } // now and then a whole lane is relaid
      vec2 e = abs(q - o) - h; float d = max(e.x, e.y) + (n3.r - .5) * .05, px = e.x > e.y ? ps : pl, in1 = smoothstep(px, -px, d) * on; if (in1 > 0.) { float v = mix(.60, 1.42, hs1(ci + 490., id)); c = mix(c, vec3(dot(c, vec3(.33))) * mix(vec3(.97, .99, 1.01), vec3(1.05, 1., .94), hs1(ci + 590., id)) * v * (.92 + .2 * n2.b), in1 * .9); bump = mix(bump, .55, in1); }
      float bw = texture2D(tN, w / 1.1).r, band = r3 > .55 ? .018 + .035 * bw : .010, sl = smoothstep(band + px * .7, band - px * .7, abs(d - band * .3 + (bw - .5) * .05)) * min(1., band * 2.4 / px) * on * smoothstep(.30, .46, n3.g * .6 + n2.b * .1 + bw * .4); sealed = max(sealed, sl * (r3 > .45 ? 1. : .8)); }
    // joints between two laid widths, and cracks filled with tar
    float jl = abs(lat + (n2.r - .5) * .16 - (hs1(id, 41.) - .5) * hw * .9), cs = floor(s / 17.), ct = fract(s / 17.), wv = (texture2D(tN, vec2(s / 37., id * .13)).r - .5) * 2.6 + (texture2D(tN, vec2(s / 6.1, id * .31)).r - .5) * .5 + (hs1(cs, id + 8.) - .5) * hw * 1.5, seg = step(.80, hs1(cs, id + 77.)) * smoothstep(0., .12, ct) * smoothstep(1., .80, ct), cw = .005 + .016 * smoothstep(.35, .65, n3.b * .5 + n2.g * .5); // each crack is one 17 m stretch, thin at both ends
    sealed = max(sealed, smoothstep(.016 + pl * .7, .016 - pl * .7, jl) * min(1., .04 / pl) * .45 * on * step(.5, hs1(sec, id + 43.)) * smoothstep(.40, .55, n2.b * .5 + n1.g * .5)); sealed = max(sealed, smoothstep(cw + pl * .7, cw - pl * .7, abs(lat - wv)) * min(1., cw * 2.4 / pl) * seg * on * step(.3, age) * .85);
    sealed = max(sealed, smoothstep(.02 + ps * .7, .02 - ps * .7, es) * min(1., .05 / ps) * .8 * on); float old = smoothstep(.55, .8, age) * smoothstep(.50, .62, n1.b * .3 + n2.r * .7); c *= 1. - .55 * dt.r * old * smoothstep(30., 8., far);
    c = mix(c, vec3(.018, .018, .019), sealed * .92); gRough = mix(gRough, .80, sealed); bump *= 1. - .7 * sealed;
    float drag = texture2D(tN, vec2(s / 29., lat / 1.7)).r; c *= (1. + .30 * (drag - .5)) * (1. + trk * .34 * smoothstep(.34, .70, drag * .55 + n2.r * .45)); c = mix(c, vec3(dot(c, vec3(.33))), .3 * trk); gRough -= .10 * trk; bump *= 1. - .30 * trk; // tyres scrub the tar off the stones: paler, and polished
    { float rub = trk * wr.z; c *= 1. - .30 * rub * smoothstep(.3, .6, n2.g); gRough -= .16 * rub; bump *= 1. - .35 * rub; } // where everybody brakes, at lights and bus stops, rubber fills the grain and shines
  }
  float oil = mid * (.30 + .9 * smoothstep(.42, .7, n2.r)) + .5 * wr.z * mid; c *= 1. - .46 * min(1.2, oil) - .45 * dt.b * mid * smoothstep(40., 10., far); gRough -= .1 * min(1., oil) + .25 * dt.b * mid; c = mix(c, c * 1.28 + .012, wr.z * .55 * (1. - mid) * n3.r * 1.6);
  // the gutter: a dark damp line, then a pale drift of dust and grit
  float gd = kd + (n3.r - .5) * .30, gut = smoothstep(.36, .04, gd), dust = smoothstep(1.5, .4, gd) * (1. - gut); c = mix(c, vec3(.105, .095, .078) * (.6 + .9 * n3.r), dust * .30); c = mix(c, vec3(.036, .031, .023) * (.7 + n3.r), gut * (.55 + .35 * wr.y)); c = mix(c, vec3(.16, .125, .075) * (.5 + n2.b), dt.a * smoothstep(.9, .1, gd) * .75 * smoothstep(26., 8., far)); gRough = mix(gRough, .95, gut * .6);
  float damp = wr.w * smoothstep(.35, .7, wr.w + n3.r * .5) * (1. - uWet); c *= 1. - .42 * damp; gRough = mix(gRough, .55, damp * .8); c *= 1. - .25 * wr.y * smoothstep(.45, .7, n2.r);
  diffuseColor.rgb = c; float camber = on * lat / hw * (st.road > 1.5 ? -.024 : .028); vec2 cv = vec2(-st.dir.y, st.dir.x) * camber; gN = normalize(vec3(nn.x * bump + cv.x, 1., nn.y * bump + cv.y)); gShut = .35 + .65 * on;
  ${WETTEN('.50', '.25', '.035 * trk - .05 * (1. - abs(lat) / hw) * on * (st.road > 1.5 ? -1. : 1.) + .10 * wr.w')}`;

/** Slabs, laid one by one: courses run away from the kerb, each cut into stones of its own lengths. No picture repeats, because every stone takes its own piece of the bare rock and its own shade. */
const FLAGS = `
  /** The walk of Carrer de la Cort: bricks laid across a band down the middle, a course of granite on either side of it. lat, s: metres from the middle and along; px: metres a dot covers. */
  void bricks(float lat, float s, float px, vec4 n1, vec4 n2, inout vec3 c, inout vec2 nn) {
    float e = 1.95 - abs(lat); if (e < -.3) return; if (e < 0.) { float j = min(abs(fract(s / .6) - .5) * -1.2 + .6, min(-e, e + .3)); c = vec3(.33, .32, .30) * (.8 + .4 * n2.r) * (.9 + .2 * hs(vec2(floor(s / .6), 31. + sign(lat)))) * mix(1., .4, smoothstep(.008 + px * .4, .004, j) * min(1., .012 / px)); return; }
    float row = floor(s / .105), x = lat / .21 + mod(row, 2.) * .5, i = floor(x); vec2 o = vec2((x - i) * .21, s - row * .105); float d = min(min(o.x, .21 - o.x), min(o.y, .105 - o.y)), far = smoothstep(.03, .16, px), h = mix(hs(vec2(i + 60., row)), .5, far), g = mix(hs(vec2(row, i + 90.)), .5, far);
    vec3 b = mix(vec3(.165, .078, .058), vec3(.255, .132, .095), h); b = mix(b, vec3(.15, .10, .09), step(.86, g) * .7); b *= .92 + .5 * (n1.r - .5) + .5 * (n2.r - .5); float jt = smoothstep(.0045 + px * .5, .002, d) * min(1., .008 / px); c = mix(b, vec3(.075, .062, .05), jt); nn = nn * .35 + (vec2(h, g) - .5) * .05 * (1. - far); }struct Flag { float e, len; vec2 id, o; }; // metres to the nearest joint, length, which stone, place inside it
  Flag flag(vec2 p, float k) { float per = k < .5 ? 3.75 : k < 1.5 ? .6 : 2.25, n = floor(p.y / per), y = p.y - n * per, r = 0., y0 = 0., h = per, bl = .9, jag = 0., off = 0.;
    if (k < .5) { if (hs1(n, 61.) < .5) y = per - y; if (y < .6) { h = .6; } else if (y < 1.05) { r = 1.; y0 = .6; h = .45; } else if (y < 1.8) { r = 2.; y0 = 1.05; h = .75; } else if (y < 2.4) { r = 3.; y0 = 1.8; h = .6; } else if (y < 3.3) { r = 4.; y0 = 2.4; h = .9; } else { r = 5.; y0 = 3.3; h = .45; } r += n * 6.; bl = .68 + .42 * hs1(r, 5.); jag = .62; off = hs1(r, 7.); }
    else if (k < 1.5) { r = n; off = mod(n, 2.) * .5; } else { if (y < .3) { h = .3; } else if (y < .75) { r = 1.; y0 = .3; h = .45; } else if (y < 1.35) { r = 2.; y0 = .75; h = .6; } else if (y < 1.65) { r = 3.; y0 = 1.35; h = .3; } else { r = 4.; y0 = 1.65; h = .6; } r += n * 5.; off = floor(hs1(r, 3.) * 6.) / 6.; }
    float x = p.x / bl + off, i = floor(x), a = x - i, j0 = (hs1(i, r + 40.) - .5) * jag, j1 = (hs1(i + 1., r + 40.) - .5) * jag; if (a < j0) { i -= 1.; a += 1.; j1 = j0; j0 = (hs1(i, r + 40.) - .5) * jag; } else if (a > 1. + j1) { i += 1.; a -= 1.; j0 = j1; j1 = (hs1(i + 1., r + 40.) - .5) * jag; }
    Flag f; f.id = vec2(i, r); f.o = vec2((a - j0) * bl, y - y0); f.len = (1. + j1 - j0) * bl; f.e = min(min(f.o.x, f.len - f.o.x), min(f.o.y, h - f.o.y)); return f; }
  // the shade of one stone: most are near the average, a few were bought in another year
  vec3 shade1(vec2 id, float k) { float a = hs(id + 300.), b = hs(id + 411.), c = hs(id + 523.); float v = k < .5 ? .80 + .40 * a : .89 + .22 * a; if (c > .94) v *= 1.24; else if (c < .07) v *= .70; vec3 t = k < .5 ? mix(mix(vec3(1.06, 1., .92), vec3(1.02, 1., .96), smoothstep(.1, .5, b)), vec3(.98, 1., 1.), smoothstep(.6, .97, b)) : mix(vec3(1.07, 1., .92), vec3(1.01, 1., .98), b); return t * v; }
  float panotRow(float tone, vec2 centre, float variant) {
    vec2 aribau = centre - vec2(-702., 49.);
    if (max(abs(aribau.x), abs(aribau.y)) < 1.6) {
      if (aribau.x < 0.) return aribau.y < 0. ? ${PANOT.circles}. : ${PANOT.four}.;
      return aribau.y < 0. ? ${PANOT.rings}. : ${PANOT.flower}.;
    }
    const vec2 dosDeMaig = vec2(568., -2657.), independencia = vec2(764., -2679.);
    if (distance(centre, dosDeMaig) < .75) return ${PANOT.calavera}.;
    if (distance(centre, independencia) < 1.4) return ${PANOT.circles}.;
    if (tone < ${PANOT_TONE.four}.) return floor(variant * 2.);
    if (tone < ${PANOT_TONE.rings}.) return ${PANOT.four}.;
    if (tone < ${PANOT_TONE.nine}.) return ${PANOT.rings}.;
    return tone < ${PANOT_TONE.diagonal}. ? ${PANOT.nine}. : ${PANOT.diagonal}.;
  }
  float tone20(vec2 id) { float a = hs(id + 300.), b = hs(id + 411.); return (.94 + .13 * a) * (b > .965 ? 1.24 : b < .03 ? .76 : 1.); }`;

const PAVING = `
  vec2 w = vP.xz, gx = dFdx(w), gy = dFdy(w); Street st = street(w); vec4 wr = wear(w); bool field = st.on > .5 && st.hw < .05; float kd = wr.x, far = length(vP - landEye), side = st.q.y < 0. ? -1. : 1.;
  if (!field) { float o = abs(st.q.y) - st.hw - (st.pave > 1.5 && st.pave < 2.5 ? ${f(REACH_GRACIA - .9)} : ${f(REACH - .9)}); if (st.on > .5) st.seam = min(st.seam, abs(o)); if (o > 0.) st.on = 0.; } // a street's own paving stops at a straight line; past it the square has one pattern
  vec2 q = vec2((abs(st.q.y) - st.hw - .17), st.q.x), ax = side * vec2(-st.dir.y, st.dir.x), ay = st.dir; if (field) { q = st.q.yx; ax = vec2(-st.dir.y, st.dir.x); } if (st.on < .5) { ax = vec2(.70711, .70711); ay = vec2(-.70711, .70711); q = vec2(dot(w, ax), dot(w, ay)); }
  vec2 qx = vec2(dot(gx, ax), dot(gx, ay)), qy = vec2(dot(gy, ax), dot(gy, ay)); vec4 n1 = texture2D(tN, w / 61.), n2 = texture2D(tN, w / 13.), n3 = texture2D(tN, w / 2.3), n4 = texture2D(tN, w / .71); float k = st.on < .5 || field && st.pave > 1.5 && st.pave < 2.5 ? 7. : st.pave, joint = 1., px = length(gx) + length(gy), area = 0.; vec3 c; vec2 nn = vec2(0.);
  // open squares are laid in fields: bands of another stone cut them into bays
  if (field && st.rank > .5) { float M = st.rank < 1.5 ? 5.4 : st.rank < 2.5 ? 7.2 : st.rank < 3.5 ? 10.8 : 3.6, B = st.rank > 3.5 ? 0. : st.rank < 1.5 ? .6 : .45; vec2 m = abs(fract(q / M) - .5) * M, id = floor(q / M); float b = M * .5 - (st.rank < 1.5 ? m.y : max(m.x, m.y)); float alt = st.road; if (st.rank > 3.5 ? mod(id.x + id.y, 2.) > .5 : b < B * .5) { k = alt < .5 ? 5. : alt < 1.5 ? 7. : alt < 2.5 ? 4. : 1.; area = 1.; } st.seam = min(st.seam, abs(st.rank > 3.5 ? b : b - B * .5)); }
  vec2 glories = turn(w - vec2(1765., -2022.), vec2(.707107, -.707107));
  bool poblenou = abs(glories.x) < 55. && abs(glories.y) < 26.;
  if (poblenou) {
    k = 2.; q = glories; ax = vec2(.707107, -.707107); ay = vec2(.707107);
    qx = turn(gx, ax); qy = turn(gy, ax);
  }${BLOCK_LATTICE}
  bool tar = k > 2.5 && k < 3.5, flags = k < .5 || k > 3.5 && k < 4.5 || k > 6.5, panot = k > .5 && k < 1.5, renewed = false; float fk = k < .5 ? 0. : k > 6.5 ? 1. : 4., tn = floor(st.tone * 32.); vec2 tilt = vec2(0.); float dip = 0., relief = 0.;
  // where a pipe was dug up: panot comes back new and pale, often in another pattern; between slabs there is sometimes a strip of plain cement
  if ((flags || panot) && st.on > .5) { float ci = floor(q.y / 19.), idn = tn + side * 90.; for (int i = 0; i < 2; i++) { float fi = float(i), r = hs1(ci + fi * 300., idn), r2 = hs1(ci + 90., idn + fi), r3 = hs1(ci + 190., idn + fi); if (r < (panot ? .42 : .10)) { vec2 h = r2 < .5 ? vec2(.2 + .2 * floor(r3 * 3.), .6 + 5.4 * r3 * r3) : vec2(.4 + 1.8 * r3, .3 + .2 * r2), m = vec2(field ? (r3 - .5) * 16. : .5 + 2.6 * r2, (ci + .2 + .6 * r3) * 19.); if (panot) { h = floor(h / .2 + .5) * .2; m = floor(m / .2 + .5) * .2; } vec2 d = abs(q - m) - h; float e = max(d.x, d.y) + (panot ? 0. : (n3.r - .5) * .03); if (e < 0.) { if (panot) { renewed = true; if (r3 > .6 && tn != ${PANOT_TONE.diagonal}.) tn = mod(tn + 11. + floor(r * 40.), ${PANOT_TONE.nine}.); } else { tar = true; k = 3.; } } if (!panot) st.seam = min(st.seam, abs(e) + .001); } } }
  if (tar) { c = texture2D(tAsp, w / 2.6).rgb; c = vec3(dot(c, vec3(.33))) * vec3(1.02, 1., .97) * (.95 + .5 * (n1.r - .5) + .5 * (n2.r - .5)); nn = (texture2D(tAspN, w / 2.6).xy * 2. - 1.) * .55; gRough = .9; if (st.pave < 2.5 || st.pave > 3.5) { c = mix(c, vec3(.215, .208, .192), .7); nn *= .6; } else if (st.on > .5) { float ci = floor(q.y / 11.), r = hs1(ci, tn); vec2 e = abs(q - vec2(.9 + r, (ci + .5) * 11.)) - vec2(.35, .7 + 3. * r); float d = max(e.x, e.y); if (r < .5) { c *= mix(1., .62 + r, smoothstep(px, -px, d)); c *= 1. - .5 * smoothstep(.03 + px, .02, abs(d)); } } }
  else if (panot) {
    vec2 p = q / .2, id = floor(p), o = p - id;
    vec2 centre = w + .2 * (ax * (.5 - o.x) + ay * (.5 - o.y));
    bool kerbRow = !field && id.x < .5;
    id += vec2(side * 40., tn * 7.);
    float h = hs(id + 91.), h2 = hs(id + 177.), h3 = hs(id + 263.);
    float row = kerbRow ? ${PANOT.four}. : panotRow(field ? min(tn, ${PANOT_TONE.nine}.) : tn, centre, h3);
    vec2 fl = row == ${PANOT.diagonal}. ? vec2(1.) : vec2(h < .5 ? 1. : -1., h2 < .5 ? 1. : -1.);
    vec2 u = (vec2(floor(fract(h * 17.) * 8.), row) + .5 + (o - .5) * fl) / 8.;
    vec4 a = textureGrad(tStone, vec3(u, ${LAYER.panot}.), qx * fl / 1.6, qy * fl / 1.6), b = textureGrad(tStoneN, vec3(u, ${LAYER.panot}.), qx * fl / 1.6, qy * fl / 1.6); float fade = smoothstep(.05, .22, px), v = mix(tone20(id), 1., fade); if (px > .05 && px < 1.2 && uFine > .5) { vec2 g = dot(gx, gx) > dot(gy, gy) ? qx : qy; float t = 0.; for (int i = 0; i < 3; i++) t += tone20(floor((q + g * (float(i) / 3. - .3333)) / .2) + vec2(side * 40., floor(tn) * 7.)); v = mix(v, mix(t / 3., 1., smoothstep(.15, .9, px)), fade); }
    relief = (1. - smoothstep(.36, .48, a.a)) * (1. - fade);
    float dark = field ? 0. : smoothstep(.42, .10, q.x + (n3.r - .5) * .16); joint = mix(1., smoothstep(.27, .34, a.a), smoothstep(.03, .008, px)); c = a.rgb * v * (renewed ? 1.17 : 1.) * (1. - .20 * dark); nn = (b.xy * 2. - 1.) * fl * (renewed ? 1.1 : .95); gRough = b.z;
    if (h3 > .972 && !renewed) { vec2 dv = normalize(vec2(h - .5, h2 - .5) + .01); float cr = abs(dot(o - .5, vec2(-dv.y, dv.x)) * .2 + (n4.r - .5) * .05 + (n3.r - .5) * .03), k1 = smoothstep(.0022 + px * .5, .0022 - px * .3, cr) * min(1., .004 / px); c = mix(c, vec3(.05, .045, .038), k1 * .9); }
    tilt = (vec2(h, h2) - .5) * .026; dip = (h3 - .5) * .05; c *= 1. + .30 * (n1.r - .5) + .24 * (n2.r - .5); c = mix(c, c * vec3(1.05, 1., .93), smoothstep(.4, .65, n1.g)); }
  else if (k > 1.5 && k < 2.5) {
    const vec2 span = vec2(2.25, 14. * .216506);
    vec2 u = q / span, ux = qx / span, uy = qy / span;
    u.y = (mod(q.y / .216506, 6.) + (poblenou ? 7.5 : .5)) / 14.;
    vec4 a = textureGrad(tStone, vec3(u, ${LAYER.hex}.), ux, uy), b = textureGrad(tStoneN, vec3(u, ${LAYER.hex}.), ux, uy); joint = mix(1., smoothstep(.20, .32, a.a), smoothstep(.03, .008, px)); float yr = floor(q.y / .216506 + .5); vec2 id = vec2(floor(q.x / .25 - .5 * yr + .5), yr); c = a.rgb * mix(.93 + .14 * hs(id + 71.), 1., smoothstep(.06, .3, px)) * (1. + .3 * (n1.r - .5) + .22 * (n2.r - .5)); nn = b.xy * 2. - 1.; gRough = b.z;
    if (!poblenou && px < .05) {
      float row = floor(q.y / .216506), best = 9.;
      vec2 o = vec2(0.), tile = vec2(0.);
      for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
        float r = row + float(j), cl = floor(q.x / .25 - .5 * r) + float(i);
        vec2 d = q - vec2((cl + .5 * r) * .25, r * .216506);
        if (dot(d, d) < best) { best = dot(d, d); o = d; tile = vec2(cl, r); }
      }
      float third = mod(tile.x - tile.y, 3.), turned = third < .5 ? 2.0943951 : third < 1.5 ? 0. : -2.0943951, ct = cos(turned), sn = sin(turned);
      mat2 back = mat2(ct, -sn, sn, ct);
      vec2 flip = vec2(side, 1.) / ${GAUDI.metres.toFixed(3)};
      vec4 cut = textureGrad(tGaudi, back * o * flip + .5, back * qx * flip, back * qy * flip);
      vec2 slope = (cut.xy * 2. - 1.) * vec2(side, 1.);
      float left = (.34 + .66 * hs(tile + 131.)) * mix(.45, 1., smoothstep(.38, .62, n2.g)), close = smoothstep(.05, .012, px);
      nn = nn * .8 + vec2(ct * slope.x - sn * slope.y, sn * slope.x + ct * slope.y) * left * smoothstep(.02, .003, px) * joint;
      c *= 1. + (cut.b - .32) * .5 * left * close;
      c *= mix(1., .86 + .28 * hs(tile + 17.), close);
      gRough -= .10 * (1. - left) * close;
      tilt = (vec2(hs(tile + 11.), hs(tile + 12.)) - .5) * .034; dip = (hs(tile + 13.) - .5) * .05;
    } }
  else if (k > 5.5 && k < 6.5) { // the Rambla: terrazzo in two greys, in waves. Laid out over the whole walk, so both halves meet without a step
    vec2 wv = vec2(dot(w, vec2(.8630, -.5052)), dot(w, vec2(.5052, .8630))); float ph = (wv.y + .30 * sin(wv.x * 2.4166)) / 1.0, bd = abs(fract(ph) - .5) - .25, lt = smoothstep(-.012 - px * .5, .012 + px * .5, bd); const float T = ${f(TILE[LAYER.slab])}; vec4 a = textureGrad(tStone, vec3(w / T, ${LAYER.slab}.), gx / T, gy / T), b = textureGrad(tStoneN, vec3(w / T, ${LAYER.slab}.), gx / T, gy / T); ax = vec2(1., 0.); ay = vec2(0., 1.); vec2 e = abs(fract(wv / .4) - .5) * .4; float ed = .2 - max(e.x, e.y); joint = 1. - smoothstep(.0022 + px * .5, .0022 - px * .3, ed) * min(1., .005 / px);
    c = a.rgb * mix(vec3(.62, .60, .58), vec3(1.12, 1.07, .98), lt) * (.95 + .10 * mix(hs(floor(wv / .4)), .5, smoothstep(.1, .5, px))); c = mix(vec3(.08, .073, .062), c, joint); nn = (b.xy * 2. - 1.) * .45; gRough = .58 + .2 * n2.r; c *= 1. + .34 * (n1.r - .5) + .3 * (n2.r - .5); }
  else if (flags) { Flag f = flag(q, fk); float h = hs(f.id + 91.), h2 = hs(f.id + 177.), h3 = hs(f.id + 263.), h4 = hs(f.id + 349.); vec3 tone = shade1(f.id, fk);
    if (px > .10) { vec2 g = dot(gx, gx) > dot(gy, gy) ? qx : qy; vec3 t = vec3(0.); if (px < 3. && uFine > .5) { for (int i = 0; i < 3; i++) t += shade1(flag(q + g * (float(i) / 3. - .3333), fk).id, fk); tone = mix(tone, t / 3., smoothstep(.10, .2, px)); } else tone = mix(tone, vec3(1.), smoothstep(.10, .45, px) * .85); tone = mix(tone, vec3(1.), smoothstep(1.2, 3.5, px) * .8); } // far off, the shade of all the stones one pixel covers
    float L = fk < .5 ? ${LAYER.stone}. : fk < 1.5 ? ${LAYER.slab}. : ${LAYER.plank}.; const float T = ${f(TILE[LAYER.stone])}; vec2 fl = vec2(h < .5 ? 1. : -1., h2 < .5 ? 1. : -1.), u = (f.o * fl + vec2(h3, h4) * 7.) / T, ux = qx * fl / T, uy = qy * fl / T; if (fract(h * 8.) < .4) { u = u.yx; ux = ux.yx; uy = uy.yx; }
    vec4 a = textureGrad(tStone, vec3(u, L), ux, uy), b = textureGrad(tStoneN, vec3(u, L), ux, uy); c = a.rgb * tone; nn = (b.xy * 2. - 1.); if (fract(h * 8.) < .4) nn = nn.yx; nn *= fl * (fk < .5 ? 1.25 : .9); gRough = b.z;
    // edges are rubbed round and knocked off at the corners; now and then a stone has cracked right through
    float wob = (n4.r - .5) * .010, chip = smoothstep(.60, .74, n4.g * .55 + n4.a * .45) * (fk < .5 ? .035 : .016), jw = (fk < .5 ? .0048 + .0050 * hs(f.id.yy + 5.) : fk < 1.5 ? .0035 : .0028), e = f.e + (fk < .5 ? wob : wob * .4) - chip; if (h2 > .955) { vec2 dv = normalize(vec2(h3 - .5, h4 - .5) + .01); float cr = abs(dot(f.o - vec2(f.len * .5, .3), vec2(-dv.y, dv.x)) + (n3.r - .5) * .22 + (n4.r - .5) * .03); e = min(e, cr + .0015); }
    float vis = min(1., jw * 2.2 / max(px, 1e-4)); joint = 1. - smoothstep(jw + px * .55, jw - px * .35, e) * vis; float edge = smoothstep(.045, .0, f.e) * (.4 + .9 * n3.g); c *= 1. - .20 * edge * smoothstep(.12, .02, px); vec2 dir = f.o.x < .02 ? vec2(-1., 0.) : f.len - f.o.x < .02 ? vec2(1., 0.) : f.o.y < .02 ? vec2(0., -1.) : vec2(0., 1.); nn += dir * smoothstep(.016, .004, f.e) * .35 * smoothstep(.02, .005, px);
    float old = smoothstep(.40, .60, n1.g * .7 + n2.b * .3); vec3 mortar = mix(vec3(.052, .046, .036), vec3(.185, .168, .14), old * (fk < .5 ? .75 : .45)) * (.6 + .8 * n4.b); c = mix(mortar, c, joint); gRough = mix(.95, gRough, joint); nn *= .3 + .7 * joint;
    tilt = (vec2(h, h2) - .5) * (fk < .5 ? .022 : .012); dip = (h3 - .5) * .05; c *= 1. + .42 * (n1.r - .5) + .34 * (n2.r - .5); if (fk < .5) c *= 1.06; }
  else { float L = ${LAYER.sett}., T = ${f(TILE[LAYER.sett])}; vec2 u = q.yx, ux = qx.yx, uy = qy.yx; if (area > .5) { u = q; ux = qx; uy = qy; } vec4 a = textureGrad(tStone, vec3(u / T, L), ux / T, uy / T), b = textureGrad(tStoneN, vec3(u / T, L), ux / T, uy / T); c = a.rgb; nn = b.xy * 2. - 1.; if (area < .5) nn = nn.yx; gRough = b.z; joint = smoothstep(.02, .2, a.a); if (area > .5) c = vec3(dot(c, vec3(.33))) * vec3(1.02, 1., .97) * 1.25;
    c *= 1. + .5 * (n1.r - .5) + .34 * (n2.r - .5); }
${BLOCK_DETAIL}
  if (!field && st.road > 2.5 && st.on > .5) bricks(st.q.y, st.q.x, px, n1, n2, c, nn);
  if (k > 5.5 && k < 6.5) st.seam = 9.; // the waves run on across the middle
  { float sj = smoothstep(.008 + px * .6, .006 - px * .3, st.seam) * min(1., .024 / px); c = mix(c, vec3(.05, .046, .038), sj * .9); joint *= 1. - sj; } // slabs of two streets are cut to a clean line with a joint between them
  vec4 dt = textureGrad(tStone, vec3(w / ${f(TILE[LAYER.dirt])}, ${LAYER.dirt}.), gx / ${f(TILE[LAYER.dirt])}, gy / ${f(TILE[LAYER.dirt])}); float nearby = smoothstep(34., 8., far), busy = clamp(.24 + wr.z * .6 + .5 * (n2.r - .4) - st.rank * .02 * float(!field), 0., .9);
  { float g0 = hs(floor(w * 1.9)), on = smoothstep(1. - busy, 1.04 - busy, g0) * nearby * dt.g; c = mix(c, hs(floor(w * 1.9) + 9.) > .72 ? vec3(.40, .385, .35) : c * .36, on * .8); } // chewing gum: old and black, or this week's
  // tread: the middle of a footway is rubbed pale, the foot of the wall and the kerb keep the dirt; spills, drips and the ring under a bin bag
  float grime = smoothstep(.42, .75, n2.r * .6 + n3.r * .4) * .26 + smoothstep(1.1, .15, kd + (n3.r - .5) * .5) * .20 + .22 * wr.z * n3.r; c *= 1. - grime; if (uFine > .5) { vec4 n5 = texture2D(tN, w / 5.3 + .31); float sq = n5.g * .72 + n3.a * .20 + n4.r * .08, sp = smoothstep(.565, .64, sq), rim = sp * smoothstep(.70, .62, sq); c *= 1. - (.20 * sp + .14 * rim) * smoothstep(60., 20., far); }
  c = mix(c, vec3(.060, .072, .030) * (.6 + n3.r), (1. - joint) * smoothstep(.42, .62, n2.b * .25 + n1.g * .5 + n2.g * .25 + wr.y * .25) * .7); // moss keeps to the joints
  c *= 1. - .26 * wr.y * smoothstep(.38, .66, n2.r * .5 + n3.r * .5); c = mix(c, vec3(.17, .12, .06) * (.5 + n2.b), dt.a * wr.y * .8 * nearby); c *= 1. - .30 * dt.b * smoothstep(.55, .7, n2.r) * nearby;
  diffuseColor.rgb = c; nn = nn + tilt; nn = ax * nn.x + ay * nn.y; gN = normalize(vec3(nn.x, 1., nn.y)); gShut = .5 + .5 * st.on;
  float damp = uPavingWet;
  if (damp > 0.) {
    float shower = .65 * (n1.g - .5) + 1.05 * (n2.g - .5);
    float hollow = max(relief, 1. - joint);
    float exposure = clamp(.98 + .42 * shower + 3. * dip + .15 * hollow - .55 * wr.y, .38, 1.);
    if (damp < 1.) {
      float grain = .72 * (n3.r - .5) + .42 * (n4.g - .5);
      float onset = .51 - shower - grain - 4. * dip - .13 * hollow + .34 * wr.y;
      if (far < 12.) {
        vec2 uv = w / 2.8 + .08 * n2.rg;
        float first = textureGrad(tStoneN, vec3(uv, ${LAYER.dirt}.), gx / 2.8, gy / 2.8).a;
        onset += .58 * (first - .85) * (1. - smoothstep(5., 12., far));
      }
      onset = clamp(onset, .105, .895);
      damp = smoothstep(onset - .105, onset + .105, damp);
    }
    damp *= exposure;
  }
  ${WETTEN('.46', '.27', '-.045 - .03 * joint + dip', 'damp')}`;

/** Kerbstones: aK is metres along the line and metres across the profile, from the paving over the top and down the face. */
const KERBS = `
  float ks = vK.x, kp = vK.y, px = fwidth(ks) + 1e-4, py = fwidth(kp) + 1e-4; vec2 w = vP.xz; vec4 n1 = texture2D(tN, w / 61.), n2 = texture2D(tN, w / 13.), n3 = texture2D(tN, w / 2.3), n4 = texture2D(tN, vec2(ks, kp * 1.6) / .61);
  float cell = ks / ${f(STONE)}, i = floor(cell), fr = fract(cell), j0 = (hs1(i, 31.) - .5) * .5, j1 = (hs1(i + 1., 31.) - .5) * .5; if (fr < j0) { i -= 1.; fr += 1.; j1 = j0; j0 = (hs1(i, 31.) - .5) * .5; } else if (fr > 1. + j1) { i += 1.; fr -= 1.; j0 = j1; j1 = (hs1(i + 1., 31.) - .5) * .5; } // stones of 70 to 160 cm
  float al = (fr - j0) * ${f(STONE)}, bl = (1. + j1 - j0) * ${f(STONE)}, h = hs1(i, 3.), h2 = hs1(i, 9.), h3 = hs1(i, 12.), arris = smoothstep(.030, .0, abs(kp - .298)), wob = (n4.r - .5) * .006, chip = smoothstep(.60, .80, n4.g * .6 + n3.b * .4) * (.006 + .030 * arris), j = min(al, bl - al) + wob - chip, vis = min(1., .012 / px), jt = smoothstep(.0045 + px * .55, .0045 - px * .35, j) * vis, kd = max(0., .3 - kp);
  float sm = vK.x * 0. + (h - .5) * 9.; vec2 u = vec2(ks + sm, kp + h2 * 5.) / ${f(TILE[LAYER.granite])}; vec4 g = textureGrad(tStone, vec3(u, ${LAYER.granite}.), dFdx(vK) / ${f(TILE[LAYER.granite])}, dFdy(vK) / ${f(TILE[LAYER.granite])}), gn = textureGrad(tStoneN, vec3(u, ${LAYER.granite}.), dFdx(vK) / ${f(TILE[LAYER.granite])}, dFdy(vK) / ${f(TILE[LAYER.granite])});
  vec3 c = g.rgb * (.80 + .28 * h) * mix(vec3(1.02, 1., .965), vec3(.975, .995, 1.02), h2) * (.86 + .28 * n1.r); if (h3 > .95) c *= vec3(1.03, .99, .95); else if (h3 < .10) c *= .72;
  float face = smoothstep(.295, .312, kp), low = smoothstep(.32, .43, kp + (n3.r - .5) * .05); c *= 1. + .10 * arris * (.4 + n4.r); c *= 1. - .22 * face - .42 * low; float scuff = smoothstep(.52, .70, texture2D(tN, vec2(ks / 3.1, kp * 1.3)).r + .16 * (hs1(floor(ks / 2.3), 4.) - .3)); c = mix(c, vec3(.022), (face * .55 + arris * .25) * scuff * .75); // tyre rubber
  vec3 mortar = mix(vec3(.045, .041, .032), vec3(.20, .185, .16), smoothstep(.42, .6, n2.b)); c = mix(c, mortar * (.7 + .6 * n4.b), jt * .9); float ge = smoothstep(.030, .0, min(al, bl - al)); c *= 1. - .22 * ge * n3.g * smoothstep(.02, .004, px);
  c *= 1. - .26 * smoothstep(.42, .68, n2.r * .6 + n3.r * .4) - .22 * smoothstep(.06, .0, kp) * n3.r; c = mix(c, vec3(.055, .066, .03), face * smoothstep(.55, .72, n2.g) * .4); { float bs = smoothstep(.030 + py, .018, kp) * min(1., .03 / py); c = mix(c, mortar, bs * smoothstep(.012 + py * .5, .004, kp) * .8); } // the joint behind it, against the paving
  diffuseColor.rgb = c; gRough = mix(gn.z, .60, arris * .7); vec3 nw = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz); vec2 gb = (gn.xy * 2. - 1.) * .22; float jn = (al < bl - al ? -1. : 1.) * smoothstep(.014, .003, min(al, bl - al)) * smoothstep(.02, .004, px) * .35; vec2 kt = normalize(vec2(-nw.z, nw.x) + 1e-4) * face; gN = normalize(nw + vec3(gb.x + kt.x * jn, 0., gb.y + kt.y * jn) + vec3(hs1(i, 21.) - .5, 0., hs1(i, 22.) - .5) * .045); if (uWet > .01) { diffuseColor.rgb *= mix(1., .6, uWet); gRough = mix(gRough, .3, uWet); gGloss = .5 * uWet * smoothstep(.5, .9, nw.y); }`;

export function roadMat(T) { return patch(new THREE.MeshStandardMaterial(), 'road', { head: 'uniform sampler2D tAsp, tAspN;\n' + FLAGS, colour: ROAD, uniforms: { tAsp: { value: T.asphalt.map }, tAspN: { value: T.asphalt.normal } } }); }
export function paveMat(T) { return patch(new THREE.MeshStandardMaterial(), 'pave', { head: 'uniform sampler2D tAsp, tAspN, tGaudi;\n' + FLAGS + BLOCK_HEAD, colour: PAVING, uniforms: { tAsp: { value: T.asphalt.map }, tAspN: { value: T.asphalt.normal }, tGaudi: { value: GAUDI_RELIEF.texture } } }); }
export function kerbMat() { return patch(new THREE.MeshStandardMaterial(), 'kerb', { vary: 'varying vec2 vK;', vhead: 'attribute vec2 aK;', vert: 'vK = aK;', colour: KERBS, level: true }); }

/** Thermoplastic paint: worn thin where tyres run, frayed at the edges, grubby. aU: metres along, metres across, half width; aP: colour and age. */
const PAINT = `
  vec2 w = vP.xz; vec4 wr = wear(w); float kd = wr.x; vec4 n1 = texture2D(tN, w / 9.), n2 = texture2D(tN, w / 2.1), n3 = texture2D(tN, w / .37); float e = vU.z - abs(vU.y) + (n3.r - .5) * .022 - .004, px = fwidth(vU.y), rub = n1.r * .45 + n2.r * .33 + n3.b * .10 + n3.r * .12, age = vPc.a; float a = smoothstep(-px * .6, px * .6 + .003, e) * smoothstep(age - .07, age + .05, rub);
  vec3 c = vPc.rgb * (.74 + .36 * n1.g + .2 * (n3.r - .5)); c = mix(c, c * vec3(.62, .60, .56), smoothstep(.45, .7, n2.g) * .55); diffuseColor = vec4(c, a * (.88 + .12 * n3.g)); gRough = .62; vec2 nn = (texture2D(tAspN, w / 4.).xy * 2. - 1.) * .5; gN = normalize(vec3(nn.x, 1., nn.y));
  ${WETTEN('.74', '.26', '0.')} if (a < .01) discard;`;
/** Decals: aA place (x, y, z, compass direction), aB (length, width, picture, seed), aC (repeats along, repeats across, slope, wear). */
const DECAL = `
  vec3 uv = vec3(vD.xy, vD.z); vec4 a = texture(tDeco, uv), b = texture(tDecoN, uv); vec2 w = vP.xz; vec4 wr = wear(w), n2 = texture2D(tN, w / 2.1), n3 = texture2D(tN, w / .41); float kd = wr.x, al = a.a, k = vK.y; vec3 c = a.rgb / max(a.a, .02);
  if (k > .5) { float fw = max(fwidth(al), .02); al = clamp((al - .5) / fw + .5, 0., 1.); float rub = n2.r * .55 + n3.b * .12 + n3.r * .33; al *= smoothstep(vK.x - .08, vK.x + .05, rub); c *= .76 + .34 * n2.g + .2 * (n3.r - .5); c = mix(c, c * vec3(.62, .60, .56), smoothstep(.45, .7, n2.b * .3 + n3.g * .7) * .5); } else c *= .8 + .4 * n2.r;
  vec2 nn = b.xy * 2. - 1.; nn = vF * nn.y + vec2(-vF.y, vF.x) * nn.x; gN = normalize(vec3(nn.x - vF.x * vK.z, 1., nn.y - vF.y * vK.z)); gRough = b.z; gMetal = b.w; diffuseColor = vec4(c, al); if (al < .01) discard;
  ${WETTEN('.72', '.24', '.03')}`;
export function paintMat(T) { const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); return patch(m, 'paint', { head: 'uniform sampler2D tAspN;', vary: 'varying vec3 vU; varying vec4 vPc;', vhead: 'attribute vec3 aU; attribute vec4 aP;', vert: 'vU = aU; vPc = aP;', colour: PAINT, uniforms: { tAspN: { value: T.asphalt.normal } } }); }
export function decalMat(tex, nor) {
  const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -9 }); patch(m, 'decal', { head: 'uniform sampler2DArray tDeco, tDecoN; float gMetal = 0.;', vary: 'varying vec3 vD; flat varying vec3 vK; flat varying vec2 vF;', vhead: 'attribute vec4 aA, aB, aC;', uniforms: { tDeco: { value: tex }, tDecoN: { value: nor } }, colour: DECAL,
    vert: 'vF = vec2(sin(aA.w), -cos(aA.w)); vec2 lo = position.xy * aB.yx; transformed = vec3(aA.x + vF.x * lo.y - vF.y * lo.x, aA.y + lo.y * aC.z, aA.z + vF.y * lo.y + vF.x * lo.x); vD = vec3((position.xy + .5) * aC.yx, floor(aB.z + .01)); vK = vec3(aC.w, fract(aB.z) > .25 ? 1. : 0., aC.z);' });
  const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;'); }; return m;
}
