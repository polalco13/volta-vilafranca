// How a train looks: one shader for the body (outside and inside), one for its panes, one for lettering and one for screens.
// Outside it takes the street's light in the street, and under the ground the light of the station or the tunnel round it (uAir). Inside it has its own: two bands of lamps along the ceiling, mirrored in floor, bars and panes.
import * as THREE from 'three';
import { aloof } from '../../land.js';

/** What a train is told: air = [light at the front, light at the rear, below ground 0 | 1, darkness outside its panes] */
export const uniforms = (size, line = 0xffffff) => ({ uAir: { value: new THREE.Vector4(0, 0, 1, 1) }, uRoom: { value: new THREE.Vector4(...size) }, uSeat: { value: new THREE.Color(0x2d4f8f) }, uFloor: { value: new THREE.Color(0x5b656b) }, uWall: { value: new THREE.Color(0xe4e4e0) }, uLine: { value: new THREE.Color(line) }, uStrip: { value: new THREE.Vector4(.74, 3.1, .13, 1) }, uBeat: { value: 0 } });

const VERT = `attribute vec4 aC, aS, aK, iA, iB, iC; varying vec4 vPaint, vSort; varying vec3 vRoom, vTurn, vEye; varying vec4 vFlag;
vec3 slid(vec3 p) { float l = floor(aK.y * 6.375 + .5); if (l > .5) { float o = l < 2.5 ? iA.x : iA.y, s = l < 2.5 ? -1. : 1., d = mod(l, 2.) > .5 ? -1. : 1.; p.x += s * .058 * smoothstep(0., .12, o); p.z += d * DOOR * smoothstep(.06, 1., o); } return p; }
vec3 bent(vec3 p) { float b = aK.z * 2.00787 - 1.; if (abs(b) > .02) { float e = sign(b), h = HALF * e, w = abs(b); vec2 a = (e < 0. ? iB.xy : iB.zw) * w; float dz = p.z - h; p.x += sin(a.x) * dz; p.y += a.y * dz; p.z = h + dz * cos(a.x); } return p; }`;
const FRAG = `varying vec4 vPaint, vSort; varying vec3 vRoom, vTurn, vEye; varying vec4 vFlag; uniform vec4 uAir, uRoom, uStrip; uniform vec3 uSeat, uFloor, uWall, uLine; uniform float uBeat; float tH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
// the room seen in a mirror: box of half width x, floor y, ceiling z; ro softens
vec3 roomSee(vec3 p, vec3 r, float ro) {
  float tx = ((r.x > 0. ? uRoom.x : -uRoom.x) - p.x) / (abs(r.x) < 1e-3 ? 1e-3 : r.x), ty = ((r.y > 0. ? uRoom.z : uRoom.y) - p.y) / (abs(r.y) < 1e-3 ? 1e-3 : r.y), t = max(0., min(tx, ty)); vec3 q = p + r * t; float f = .02 + ro * .55 * (1. + t * .35);
  float h = q.y - uRoom.y; vec3 wall = mix(mix(uSeat, vec3(.2), .7) * .5, uWall * .55, smoothstep(.75 - f, .8 + f, h)); wall = mix(wall, vec3(.02, .022, .025), .75 * smoothstep(.85 - f, .95 + f, h) * smoothstep(1.85 + f, 1.75 - f, h) * smoothstep(-.35, .35, sin(q.z * 2.2)));
  vec3 up = uWall * .42 + uStrip.w * 5.5 * (.13 / (.13 + f)) * (1. - smoothstep(uStrip.z * .5, uStrip.z * .5 + f, abs(abs(q.x) - uStrip.x))) * vec3(1., .985, .95), dn = uFloor * .5;
  return ty < tx ? (r.y > 0. ? up : dn) : wall; }
// light on a surface in the room: two long lamps, and what walls and floor send back
vec3 roomLight(vec3 p, vec3 n) { float e = 0.; for (int i = 0; i < 2; i++) { vec2 d = vec2(i == 0 ? -uStrip.x : uStrip.x, uStrip.y) - p.xy; float l = max(length(d), .16); e += max(0., (dot(n.xy, d / l) + .12) / 1.12) / l; } return uStrip.w * (vec3(1., .985, .95) * e * .5 + mix(uFloor * .5 + .1, uWall * .42, n.y * .5 + .5)); }
// the platform seen in the paint outside: lamps over both edges, pale walls with the line's band, a dim vault; in a tunnel only its small lamps
vec3 hallSee(vec3 p, vec3 r, float ro, float lit) { float s = abs(r.x) < 1e-3 ? 1e-3 : abs(r.x), t = 2.6 / s, y = p.y + r.y * t, f = .05 + ro * 1.6, z = p.z + r.z * t; vec3 w = mix(vec3(.05), vec3(.42, .42, .4), smoothstep(.9 - f, 1.1 + f, y)); w = mix(w, uLine * .35, smoothstep(2.95 - f, 3. + f, y) * smoothstep(3.45 + f, 3.4 - f, y)); w = mix(w, vec3(.16, .155, .145), smoothstep(3.6 - f, 3.8 + f, y)); w += vec3(1., .98, .93) * 4.2 * (.16 / (.16 + f)) * exp(-pow((y - 3.62) / (.07 + f * .7), 2.)); float lamp = exp(-pow((y - 2.4) / (.12 + f), 2.)) * pow(max(0., cos(z * .42)), 60.); return w * lit * smoothstep(60., 20., t) + (vec3(.012, .013, .015) + vec3(1., .9, .72) * lamp * .5) * (1. - lit); }
vec3 hallLight(vec3 n, float lit) { return mix(vec3(.02, .021, .024), vec3(.62, .61, .58) * (.42 + .4 * n.y + .32 * abs(n.x)), lit); }`;

/** kind: 'body' | 'glass' | 'sign' | 'live' */
export function material(kind, U, F, map) {
  const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0, side: kind === 'glass' ? THREE.DoubleSide : THREE.FrontSide, transparent: kind === 'glass' || kind === 'sign', depthWrite: kind !== 'glass' && kind !== 'sign' }); aloof(m); m.name = 'train-' + kind;
  if (kind === 'glass') { m.forceSinglePass = true; /* in two passes three.js turns gl_FrontFacing round, and a pane could not tell the room from the platform */ m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.userData.noShadow = true; } if (map) { m.userData.map = { value: map }; m.polygonOffset = true; m.polygonOffsetFactor = -1.5; m.polygonOffsetUnits = -1.5; m.userData.noShadow = true; }
  const D = `#define DOOR ${(F.door.wide / 2 - .02).toFixed(3)}\n#define HALF ${(F.body / 2).toFixed(3)}\n`, was = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { was?.call(m, s, r); Object.assign(s.uniforms, U); if (map) s.uniforms.tSign = m.userData.map;
    s.vertexShader = D + (map ? 'varying vec2 vPic;\n' : '') + s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', `vec3 transformed = bent(slid(position)); if (aK.w * iC.z > .5) transformed = vec3(0.); vPaint = vec4(aC.rgb * aC.rgb, aC.a); vSort = vec4(aS.rgb, floor(aK.x * 12.75 + .5)); vRoom = transformed; vTurn = normal; vFlag = vec4(iA.zw, mix(iC.x, iC.y, clamp(position.z / (2. * HALF) + .5, 0., 1.)), iC.z); { mat3 tm = mat3(modelMatrix) * mat3(instanceMatrix); vEye = transpose(tm) * (cameraPosition - (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz); } ${map ? 'vPic = uv;' : ''}`);
    s.fragmentShader = (map ? 'varying vec2 vPic; uniform sampler2D tSign;\n' : '') + s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG)
      .replace('#include <color_fragment>', map ? 'vec4 pic = texture2D(tSign, vPic); diffuseColor = pic; float tIn = step(.5, vSort.z);' : 'diffuseColor.rgb = vPaint.rgb; float tIn = step(.5, vSort.z);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(.04, vSort.x);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSort.y;')
      .replace('#include <opaque_fragment>', `{ vec3 n = normalize(vTurn) * (gl_FrontFacing ? 1. : -1.), v = normalize(vEye), r = reflect(-v, n); float nv = clamp(dot(n, v), 0., 1.), ro = max(.04, vSort.x), me = vSort.y, lit = vFlag.z; vec3 base = diffuseColor.rgb, f0 = mix(vec3(.04), base, me), fr = f0 + (max(vec3(1. - ro), f0) - f0) * pow(1. - nv, 5.);
        vec3 inl = base * (1. - me) * roomLight(vRoom, n) * vPaint.a + roomSee(vRoom, r, ro) * fr * mix(.35, 1., vPaint.a), out2 = base * (1. - me) * hallLight(n, lit) + hallSee(vRoom, r, ro, lit) * fr; out2 *= mix(.55, 1., smoothstep(.55, 1.5, vRoom.y));
        vec3 c = tIn > .5 ? inl : mix(outgoingLight, out2, uAir.z); float a = 1.;
        ${kind === 'glass' ? `{ // a pane: from inside the room stands in it, all the more the darker it is outside
          bool from = dot(n, vec3(sign(vRoom.x) * step(.9, abs(vRoom.x)), 0., 0.)) < 0. || tIn > .5; float F0 = .045 + .955 * pow(1. - nv, 5.), F = from ? F0 * 1.15 : F0; vec3 see = from ? roomSee(vRoom, r, .02) : uAir.z > .5 ? hallSee(vRoom, r, .05, lit) : outgoingLight / max(F0, .06) * .35; c = see * F + base * .02; a = clamp(vPaint.a + F * .5, 0., .97); }` : ''}
        ${kind === 'sign' ? 'a = pic.a; if (a < .02) discard;' : ''} ${kind === 'live' ? 'c = pic.rgb * (tIn > .5 ? 1.25 : 1.6) + c * .06;' : ''}
        float L = vSort.w; if (L > .5) { if (L < 1.5) c = vec3(1., .985, .95) * 2.6 * uStrip.w; else if (L < 2.5) c = mix(base * .35 + c * .3, vec3(.95, .98, 1.) * 9., max(0., vFlag.x)); else if (L < 3.5) c = mix(base * .3 + c * .3, vec3(1., .03, .015) * 5., max(0., -vFlag.x)); else if (L < 4.5) c = base * .25 + vec3(1., .04, .02) * 4. * vFlag.y; else if (L < 5.5) c += base * .9; else if (L < 6.5) c += base * (.4 + .5 * uBeat); else c = base * .3 + c * .3 + mix(vec3(1., .03, .015) * 5., vec3(.95, .98, 1.) * 7., step(0., vFlag.x)) * abs(vFlag.x); }
        outgoingLight = c; diffuseColor.a = a; }
      #include <opaque_fragment>`); };
  const key = kind + D; m.customProgramCacheKey = () => 'train' + key; if (kind === 'sign') { m.blending = THREE.NormalBlending; } return m;
}
/** Every train carries these for each of its cars: doors left and right, lamps (1 white, -1 red, 0 none), red door lamp; the bend of both gangways; light outside at front and rear. */
export function instanced(geo, n) { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.boundingSphere = geo.boundingSphere; return g; }
