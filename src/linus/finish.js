import * as THREE from 'three';
import '../light/chunks.js';
import { U } from '../data.js';
import { TURN } from './site.js';
import { KINDS, SURFACE } from './surface.js';

/** A pile of pictures of one colour, which stands in for the scans and the light maps until the rooms are loaded. */
const blank = (side, layers, dot) => { const t = new THREE.DataArrayTexture(new Uint8Array(side * side * layers * 4).map((_, i) => dot[i % 4]), side, side, layers); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
export const PLAIN = { stuff: blank(1, 16, [128, 128, 128, 255]), shape: blank(1, 16, [128, 128, 158, 128]), light: blank(1, 5, [0, 0, 0, 255]) };
export const SHARED = {
  tStuff: { value: PLAIN.stuff }, tShape: { value: PLAIN.shape }, tLight: { value: PLAIN.light }, tHall: { value: null }, tOffice: { value: null }, uScale: { value: new THREE.Vector3(1, 1, 1) }, uHour: { value: new THREE.Vector3(0, 1, 0) }, uSheet: { value: new THREE.Color() }, uLamps: { value: new THREE.Vector3(1, 1, 1) }, uMean: { value: new THREE.Vector2(1, 1) }, uIn: { value: 0 }, uSky: { value: new THREE.Color(1, 1, 1) }, uWhite: { value: new THREE.Vector3(1, 1, 1) },
  uTurn: { value: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationY(-TURN)) }, uNight: U.uNight, uTime: U.uTime,
};

const PARS = `
varying vec3 sP, sN, sD, sL, sS; varying vec4 sC, sT; varying vec4 sK;
uniform highp sampler2DArray tStuff, tShape, tLight; uniform samplerCube tHall, tOffice; uniform vec3 uSky, uWhite, uScale, uHour, uSheet, uLamps; uniform vec2 uMean; uniform float uIn, uNight, uTime; uniform mat3 uTurn;
${SURFACE}
const vec3 WARM = vec3(1., .67, .38); const float SCATTER = 2.4;
vec3 inPlot(vec3 v) { return uTurn * (v * mat3(viewMatrix)); }
/** The light that reaches this place without coming straight from the sun. bent: the surface with its relief, in the frame of the plot. */
vec3 arriving(vec3 face, vec3 bent) {
  bool room = sP.z < -22.15; vec3 day = sD, lamps = sL, suns = sS; float a = 1., b = 1.;
  if (sK.w > .5) { vec2 u = vec2(sT.z, 1. - sT.w); day = texture(tLight, vec3(u, 0.)).rgb; lamps = texture(tLight, vec3(u, 2.)).rgb; suns = texture(tLight, vec3(u, 4.)).rgb; a = leaning(face, bent, texture(tLight, vec3(u, 1.)).rgb); b = leaning(face, bent, texture(tLight, vec3(u, 3.)).rgb); }
  else { a = 1. + .55 * (bent.y - face.y); b = 1. + .35 * (bent.y - face.y); }
  day *= day / (room ? uScale.x : 1.); lamps *= lamps / uScale.y; suns *= suns / (room ? uScale.z : 2.);
  if (abs(sK.x - ${KINDS.indexOf('corrugated')}.) < .5 && room) { day *= SCATTER; suns *= SCATTER; lamps *= 1.5; }
  vec3 tint = day / max(dot(day, vec3(.3, .59, .11)), 1e-5);
  return (day * uSky + mix(vec3(1.), tint, .6) * dot(suns, uHour) * lSunC) * a + lamps * WARM * uLamps.x * b;
}`;
const LIGHT = `{
  vec3 face = normalize(sN) * (gl_FrontFacing ? 1. : -1.), bent = normalize(inPlot(normal)), e = arriving(face, bent); float hold = here.cavity;
  reflectedLight.indirectDiffuse = material.diffuseContribution * e * .31831 * hold; vec3 away = inPlot(reflect(-geometryViewDir, geometryNormal)); bool room = sP.z < -22.25 || sP.z < -22.0 && uIn > .5;
  if (room) { float fair = sP.y > 2.38 && sP.z < -32.05 ? uMean.y : uMean.x, near = clamp(dot(e, vec3(.3, .59, .11)) / max(fair, 1e-4), .12, 1.6); vec3 view = roomView(sP, normalize(away), material.roughness) * mix(1., near, .35 + .65 * smoothstep(.15, .6, material.roughness)) * hold; reflectedLight.indirectSpecular = vec3(0.); RE_IndirectSpecular_Physical(view, vec3(0.), geometryPosition, geometryNormal, geometryViewDir, vec3(0.), material, reflectedLight); }
  if (abs(sK.x - ${KINDS.indexOf('velvet')}.) < .5) { float rim = pow(1. - abs(dot(geometryNormal, geometryViewDir)), 3.); reflectedLight.indirectDiffuse *= 1. + 1.5 * rim; }
}`;

/** clear: panes that mirror the room or the sky. blades: sheets of grass. */
function material({ clear = false, blades = false }) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, transparent: clear, depthWrite: !clear }); m.name = 'studio ' + (clear ? 'glass' : blades ? 'grass' : 'solid'); if (blades) m.defines = { ...m.defines, BLADES: '' };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, SHARED);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK, aC, aT, aD, aL, aS; varying vec3 sP, sN, sD, sL, sS; varying vec4 sC, sT; varying vec4 sK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nsP = position; sN = normal; sC = aC; sK = vec4(aK.x, aK.y / 255., aK.z / 255., step(1e-5, aT.z + aT.w)); sT = vec4(aT.xy * 64., aT.zw); sD = aD.rgb; sL = aL.rgb; sS = aS.rgb;');
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + PARS)
      .replace('#include <color_fragment>', `${blades ? 'float high, own; if (!blade(high, own)) discard;' : ''} Spot here = spot(); diffuseColor.rgb = here.color; ${blades ? 'diffuseColor.rgb = sC.rgb * sC.rgb * mix(vec3(.8, .85, .8), vec3(1.7, 1.2, 1.1), own) * mix(.22, 1.3, high); here.cavity = mix(.35, 1., high);' : ''} ${clear ? 'diffuseColor.a = sK.y;' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = here.rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = here.metal;')
      .replace('#include <normal_fragment_maps>', `{ vec2 u = sT.xy; vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), q1 = cross(py, normal), q0 = cross(normal, px); vec2 ux = dFdx(u), uy = dFdy(u); vec3 T = q1 * ux.x + q0 * uy.x, B = q1 * ux.y + q0 * uy.y; float big = max(dot(T, T), dot(B, B)); if (big > 0.) { float k = inversesqrt(big); vec2 tilt = here.slope * clamp(1.5 - length(fwidth(u)) * 6., .15, 1.); normal = normalize(normal + (T * tilt.x + B * tilt.y) * k); } }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += here.glow;').replace('#include <aomap_fragment>', LIGHT);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= uWhite;\n#include <opaque_fragment>');
    if (!clear) s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>\nif (abs(sK.x - ${KINDS.indexOf('paint')}.) < .5 && sK.w > .5 && sN.y > .9) gl_FragColor.a = -1.;`);
    if (clear) s.fragmentShader = s.fragmentShader.replace('outgoingLight *= uWhite;\n#include <opaque_fragment>', '{ float back = .05 + .95 * pow(1. - abs(dot(geometryNormal, geometryViewDir)), 5.), a = clamp(sK.y + back, 0., 1.); outgoingLight = (totalDiffuse * sK.y + totalSpecular * 1.15 + totalEmissiveRadiance) * uWhite / a; diffuseColor.a = a; }\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'studio' + (clear ? 1 : blades ? 2 : 0); return m;
}
let made;
/** The materials, made once for the page. Never dispose of them: the outside and the rooms share them. */
export const finishes = () => made ??= { solid: material({}), glass: material({ clear: true }), grass: material({ blades: true }) };
