import * as THREE from 'three';

/** Everything of a way down follows the slope of the pavement while upright things stay upright. slope: metres up for each metre along x. */
export const leaning = slope => (...shapes) =>
  shapes
    .flat(9)
    .filter(Boolean)
    .map(g => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + slope * p.getX(i));
      return g;
    });

/** A flat card over an opening: half its width, z from z0 to z1. slope: metres up for each metre along z. */
export function lid(half, z0, z1, slope) {
  const g = new THREE.PlaneGeometry(half * 2, z1 - z0).rotateX(-Math.PI / 2).translate(0, 0, (z0 + z1) / 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, slope * p.getZ(i));
  return g;
}

const made = new Map(),
  f = v => v.toFixed(4),
  rgb = c => `vec3(${c.map(f)})`;

/** Balustrades, hand rails and the steel decks of an escalator, met by the same line of sight as its steps. */
const ESCALATOR = `
  for (float i = 0.; i < 2.; i++) {
    float s = i * 2. - 1.;
    a = (s * HS - P.x) / D.x;
    float y = D.y * a, b = level(P.z + D.z * a);
    if (a > 0. && a < t && y > b - .35 && y < b + .9) { t = a; kind = 7.; }
    vec3 ax = normalize(vec3(0., -R, G)), o = P - vec3(s * (HS + .02), .93 - DROP, ZS), d = D - ax * dot(D, ax), m = o - ax * dot(o, ax);
    float A = dot(d, d), B = dot(d, m), C = dot(m, m) - .0014, q = B * B - A * C;
    if (q > 0.) { a = (-B - sqrt(q)) / A; if (a > 0. && a < t && P.z + D.z * a > ZS) { t = a; kind = 6.; rn = normalize(m + d * a); } }
  }
  a = (.15 - DROP - R / G * (P.z - ZS)) / (D.y + R / G * D.z);
  { float z = P.z + D.z * a; if (a > 0. && a < t && abs(P.x + D.x * a) > HS && z > ZS && z < ZS + G * N) { t = a; kind = 8.; } }`;

/** A material that asks look(place on the card, line of sight, distance) of the given shader text for the colour below the pavement; the text sets lampLit to what lamps add. */
function painted(k, name, text) {
  if (made.has(name)) return made.get(name);
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  mat.name = name;
  mat.userData.noShadow = true;
  mat.onBeforeCompile = s => {
    s.uniforms.uNight = k.U.uNight;
    s.uniforms.uTime = k.U.uTime;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vQ, vEye;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nmat4 mm = modelMatrix;\n#ifdef USE_INSTANCING\nmm = mm * instanceMatrix;\n#endif\nvQ = position;\nvEye = (inverse(mm) * vec4(cameraPosition - vec3(0., landAt(mm[3].xz), 0.), 1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${COMMON}${text}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = look(vec3(vQ.x, 0., vQ.z), normalize(vQ - vEye), distance(vQ, vEye));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = lampLit;')
      .replace('#include <opaque_fragment>', 'outgoingLight = reflectedLight.indirectDiffuse * 1.5 + totalEmissiveRadiance;\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => name;
  made.set(name, mat);
  return mat;
}

const COMMON = `varying vec3 vQ, vEye;
uniform float uNight, uTime;
vec3 lampLit;
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void aim(inout vec3 D) { D.y = min(D.y, -1e-4); if (abs(D.x) < 1e-5) D.x = 1e-5; if (abs(D.z) < 1e-5) D.z = 1e-5; }
vec3 lamps(vec3 H, vec3 nn, vec3 at, vec3 on) {
  vec3 l = vec3(0.);
  for (float i = 0.; i < 3.; i++) {
    vec3 q = at + on * i - H;
    float d = dot(q, q);
    l += max(dot(nn, q) / sqrt(d), .12) / (d + .35);
  }
  return l;
}
`;

/**
 * Steps painted on a flat card by following each line of sight below the pavement, as wellMaterial() of the metro entrances does, for ways down that nobody walks.
 * z0, z1: ends of the opening, half: half its width, drop: how deep the first landing lies, flat: its length, then n steps of going by riser.
 * closed: a wall at z1 down to the ground, else a passage leads on. wall, floor: colours in linear light. lamps: [z, y and distance of three lamps, strength by day, by night]. escalator: grooved steel steps that run upwards between dark balustrades.
 */
export function pitMaterial(k, name, { half, z0, z1, drop = 0.01, flat = 0, n, going, riser, closed, wall, floor, escalator, lamps }) {
  return painted(
    k,
    name,
    `const float HW = ${f(half)}, HS = ${f(escalator ? 0.58 : half)}, Z0 = ${f(z0)}, Z1 = ${f(z1)}, ZS = ${f(z0 + flat)}, G = ${f(going)}, R = ${f(riser)}, N = ${f(n)}, DROP = ${f(drop)}, DEEP = ${f(drop + n * riser)}, LINT = .36;
float level(float z) { return -DROP - clamp(z - ZS, 0., N * G) * R / G; }
vec3 look(vec3 P, vec3 D, float away) {
  aim(D);
  float t = ((D.x > 0. ? HW : -HW) - P.x) / D.x, kind = 1., id = 0., a = -DEEP / D.y, run = ${escalator ? 'fract(uTime * .5 / G)' : '0.'};
  vec3 rn = vec3(0.);
  if (a < t) { t = a; kind = 2.; id = 99.; }
  if (D.z > 0.) {
    a = (Z1 - P.z) / D.z;
    ${closed ? 'if (a < t) { t = a; kind = 4.; }' : `if (P.y + D.y * a > -LINT) { if (a < t) { t = a; kind = 4.; } }
    else { a = (Z1 + 4. - P.z) / D.z; if (a < t) { t = a; kind = 4.; } }`}
  } else {
    a = (Z0 - P.z) / D.z;
    if (a < t) { t = a; kind = 4.; }
  }
  a = -DROP / D.y;
  { float z = P.z + D.z * a; if (a < t && z < ZS && abs(P.x + D.x * a) < HS) { t = a; kind = 2.; id = 98.; } }
  for (float i = 0.; i < N + 1.; i++) {
    float e = ZS + (i - run) * G, top = -DROP - (i - run) * R;
    if (i - run + 1. > N + .01) break;
    a = (top - R) / D.y;
    float z = P.z + D.z * a;
    if (a < t && z >= max(e, ZS) && z <= e + G && abs(P.x + D.x * a) < HS) { t = a; kind = 2.; id = i; }
    if (D.z < 0.) {
      a = (e - P.z) / D.z;
      float y = D.y * a;
      if (a > 0. && a < t && y <= top && y >= top - R && abs(P.x + D.x * a) < HS) { t = a; kind = 3.; id = i; }
    }
  }
  ${escalator ? ESCALATOR : ''}
  vec3 H = P + D * t, c, nn;
  float v = 1. - smoothstep(6., 16., away + t), glow = 0.;
  if (kind == 1.) {
    nn = vec3(-sign(D.x), 0., 0.);
    c = ${rgb(wall)} * (.94 + .12 * h2(floor(H.zy * vec2(1.6, 40.))) * v);
    ${escalator ? 'glow = D.x > 0. ? smoothstep(.022, .012, abs(H.y - level(H.z) - .8)) * step(.12, fract(H.z / 1.1)) : 0.;' : ''}
  } else if (kind == 2.) {
    nn = vec3(0., 1., 0.);
    c = ${rgb(floor)} * (.85 + .3 * h2(floor(H.xz * 50.)) * v);
    if (id < ${escalator ? '98.5' : '90.'}) {
      float e = fract((H.z - ZS) / G + run) * G;
      ${escalator
        ? `c *= mix(.72, .35 + .75 * smoothstep(.2, .45, abs(fract(H.x / .018) - .5)), v);
      c = mix(c, vec3(.5, .36, .03), max(smoothstep(.05, .04, G - e), smoothstep(HS - .06, HS - .05, abs(H.x))));`
        : 'c = mix(c, vec3(.03), smoothstep(.055, .045, G - e) * .8); c *= .6 + .4 * smoothstep(0., .1, e);'}
    }
  } else if (kind == 3.) {
    nn = vec3(0., 0., 1.);
    c = ${rgb(floor.map(q => q * (escalator ? 0.45 : 0.6)))};
    ${escalator ? 'c *= mix(.7, .4 + .6 * step(.4, fract(H.x / .018)), v);' : ''}
  } else if (kind == 6.) { nn = rn; c = vec3(.012); }
  else if (kind == 7.) { nn = vec3(-sign(D.x), 0., 0.); c = vec3(.018, .019, .02); }
  else if (kind == 8.) { nn = vec3(0., 1., 0.); c = vec3(.3, .31, .31); }
  else { nn = vec3(0., 0., -sign(D.z)); c = ${rgb(wall)}; }
  float inside = smoothstep(Z1 - .3, Z1 + .5, H.z), open = exp(H.y * .62) * (1. - inside) * (kind == 2. || kind == 8. ? 1. : .72);
  open *= .72 + .28 * smoothstep(0., .5, HW + .12 - abs(H.x));
  vec3 l = lamps(H, nn, vec3(0., ${f(lamps[1])}, ${f(lamps[0])}), vec3(0., 0., ${f(lamps[2])}));
  lampLit = c * l * vec3(1., .93, .8) * mix(${f(lamps[3])}, ${f(lamps[4])}, uNight) + c * vec3(1., .92, .78) * .16 * uNight * exp(H.y * .2) + vec3(1.5, .72, .16) * glow;
  return c * open;
}`,
  );
}

/**
 * Stairs with a turn, painted likewise: the first flight goes down along +z on the side of +x, the second comes back beside it. Between them stands a wall to the end of the first flight.
 * half: half the width of both, mid: x of the wall between, z0, z1: ends of the opening, n steps of going by riser in each flight, back: z where the second begins, disc: [z, y, radius, radius of its hole] on the wall between, a painted disc with a hole through which the other flight shows.
 */
export function turningMaterial(k, name, { half, mid, z0, z1, n, going, riser, back, disc, wall, floor }) {
  return painted(
    k,
    name,
    `const float HW = ${f(half)}, XM = ${f(mid)}, Z0 = ${f(z0)}, Z1 = ${f(z1)}, G = ${f(going)}, R = ${f(riser)}, N = ${f(n)}, ZB = ${f(back)}, LAND = ${f(n * riser)};
vec3 look(vec3 P, vec3 D, float away) {
  aim(D);
  float t = ((D.x > 0. ? HW : -HW) - P.x) / D.x, kind = 1., a = -2. * LAND / D.y, e = 1.;
  if (a < t) { t = a; kind = 2.; }
  a = ((D.z > 0. ? Z1 : Z0) - P.z) / D.z;
  if (a < t) { t = a; kind = 4.; }
  a = (XM - sign(D.x) * .05 - P.x) / D.x;
  if (a > 0. && a < t && P.z + D.z * a < N * G && distance((P + D * a).zy, vec2(${f(disc[0])}, ${f(disc[1])})) > ${f(disc[3])}) { t = a; kind = 5.; }
  a = -LAND / D.y;
  { vec3 q = P + D * a; if (a < t && q.z > (q.x > XM ? N * G : ZB)) { t = a; kind = 2.; } }
  for (float i = 0.; i < N; i++) {
    a = -(i + 1.) * R / D.y;
    vec3 q = P + D * a;
    if (a < t && q.x > XM && q.z >= i * G && q.z <= (i + 1.) * G) { t = a; kind = 2.; e = q.z - i * G; }
    a = (-LAND - (i + 1.) * R) / D.y;
    q = P + D * a;
    if (a < t && q.x < XM && q.z <= ZB - i * G && q.z >= ZB - (i + 1.) * G) { t = a; kind = 2.; e = ZB - i * G - q.z; }
    a = ((D.z < 0. ? i * G : ZB - i * G) - P.z) / D.z;
    q = P + D * a;
    float top = -i * R - (D.z < 0. ? 0. : LAND);
    if (a > 0. && a < t && (q.x > XM) == (D.z < 0.) && q.y <= top && q.y >= top - R) { t = a; kind = 3.; }
  }
  vec3 H = P + D * t, c = ${rgb(wall)}, nn = vec3(-sign(D.x), 0., 0.);
  float v = 1. - smoothstep(6., 16., away + t);
  if (kind == 2.) {
    nn = vec3(0., 1., 0.);
    c = ${rgb(floor)} * (.85 + .3 * h2(floor(H.xz * 50.)) * v);
    if (e < 1.) c = mix(c, vec3(.03), smoothstep(.055, .045, G - e) * .8) * (.6 + .4 * smoothstep(0., .1, e));
  } else if (kind == 3.) { nn = vec3(0., 0., -sign(D.z)); c = ${rgb(floor.map(q => q * 0.55))}; }
  else if (kind == 4.) nn = vec3(0., 0., -sign(D.z));
  else {
    c *= .96 + .08 * step(.012, abs(fract(H.z / 1.2) - .5));
    if (kind == 5. && D.x > 0.) { float r = distance(H.zy, vec2(${f(disc[0])}, ${f(disc[1])})); c = mix(c, vec3(.17, .25, .23), smoothstep(${f(disc[2])}, ${f(disc[2] - 0.012)}, r)); c *= mix(.45, 1., smoothstep(${f(disc[3])}, ${f(disc[3] + 0.05)}, r)); }
  }
  float open = exp(H.y * .5) * (kind == 2. ? 1. : .8);
  lampLit = c * lamps(H, nn, vec3(HW - .5, -.35, Z1 - .4), vec3(-HW + .5, -.5, -.9)) * vec3(.93, 1., .96) * mix(.7, .5, uNight) + c * vec3(.9, 1., .95) * .14 * uNight;
  return c * open;
}`,
  );
}
