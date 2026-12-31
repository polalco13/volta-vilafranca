import * as THREE from 'three';
import { U } from '../data.js';
import { noiseTexture } from '../textures.js';
import { TIER, ULTRA } from '../tier.js';
import { BLOCKS, FLOOD, FRAME, HASH } from './glsl.js';

/**
 * Scanned surfaces, one layer each of two texture arrays, made by tools/skins.py. size: metres that a tile covers. steep: slope that stands for the end of the scale.
 * The colours are ratios to the scan's own mean, so a wall takes its colour from photographs of the house and only its liveliness from the scan. runs and dirt hold three masks.
 */
export const SKINS = {
  dressed: { size: 1, steep: 0.055 },
  hammered: { size: 1.2, steep: 1.282 },
  patina: { size: 1.3, steep: 0.164 },
  ochre: { size: 2, steep: 0.177 },
  granite: { size: 0.5, steep: 0.589 },
  crust: { size: 1.8 },
  runs: { size: 1.6 },
  dirt: { size: 2.4 },
};
/**
 * Sheets of carved ornament, made by tools/ornament/pack.mjs: further layers of the same arrays, 2.048 m square.
 * A shape says in its attribute aS on which sheet it lies, by its place in this list, so new ones go to the end.
 */
export const SHEETS = ['rocamora-0'];
const SHEET = 2.048,
  TALL = 0.128,
  NAMES = [...Object.keys(SKINS), ...SHEETS],
  layer = name => {
    const i = NAMES.indexOf(name);
    if (i < 0) throw new Error(`no skin "${name}". There are: ${NAMES.join(', ')}`);
    return i;
  };

const HUE = { value: new THREE.DataArrayTexture() },
  DIP = { value: new THREE.DataArrayTexture() },
  NOISE = { value: null };
let size = 0,
  asked = new Set();

/** Room for all layers on the graphics card, filled with an even grey until the pictures come. */
function room(renderer, n) {
  const gl = renderer.getContext(),
    any = renderer.extensions.get('EXT_texture_filter_anisotropic');
  for (const [uniform, format, grey] of [[HUE, gl.RGBA8, [181, 181, 181, 255]], [DIP, gl.RG8, [128, 128]]]) {
    const own = renderer.properties.get(uniform.value),
      width = format === gl.RG8 ? 2 : 4,
      flat = new Uint8Array(n * n * width).map((_, i) => grey[i % width]);
    if (own.__webglTexture) gl.deleteTexture(own.__webglTexture);
    own.__webglTexture = gl.createTexture();
    renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, own.__webglTexture);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(n) + 1, format, n, n, NAMES.length);
    for (const [name, value] of [['WRAP_S', gl.REPEAT], ['WRAP_T', gl.REPEAT], ['MAG_FILTER', gl.LINEAR], ['MIN_FILTER', gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl['TEXTURE_' + name], value);
    if (any) gl.texParameterf(gl.TEXTURE_2D_ARRAY, any.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    for (let i = 0; i < NAMES.length; i++) gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, n, n, 1, width === 2 ? gl.RG : gl.RGBA, gl.UNSIGNED_BYTE, flat);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  }
}

const picture = async (name, options) => {
  const file = SHEETS.includes(name) ? `ornaments/${name}` : `skins/${name}`,
    r = await fetch(`./data/${file}.webp`);
  if (!r.ok) throw new Error(`${file}.webp: ${r.status}`);
  return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...options });
};

/** Dots of one picture that holds several grey ones, each below the other. picks: which of them make up a dot, null for a full one. */
function woven(bitmap, n, ...picks) {
  const many = Math.round(bitmap.height / bitmap.width),
    canvas = new OffscreenCanvas(n, n * many),
    c = canvas.getContext('2d', { willReadFrequently: true });
  c.imageSmoothingQuality = 'high';
  c.drawImage(bitmap, 0, 0, n, n * many);
  const { data } = c.getImageData(0, 0, n, n * many);
  return picks.map(pick => {
    const out = new Uint8Array(n * n * pick.length).fill(255);
    pick.forEach((at, k) => {
      if (at === null) return;
      for (let i = at * n * n * 4, o = k, end = out.length; o < end; i += 4, o += pick.length) out[o] = data[i];
    });
    return out;
  });
}

/** Brings the pictures of these skins, each once. Without them, or without a line, a wall keeps its even colour. */
async function bring(renderer, names) {
  const gl = renderer.getContext(),
    n = size;
  for (const name of names) {
    if (asked.has(name)) continue;
    asked.add(name);
    try {
      const carved = SHEETS.includes(name),
        all = { resizeWidth: n, resizeHeight: n, resizeQuality: 'high' },
        [hue, dip] = await Promise.all([picture(name, carved ? {} : all), SKINS[name]?.steep ? picture(name + '-s') : null]);
      if (n !== size) return;
      const at = layer(name),
        put = (uniform, format, dots) => {
          renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(uniform.value).__webglTexture);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
          gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, at, n, n, 1, format, gl.UNSIGNED_BYTE, dots);
          gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
          gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
        };
      if (carved) {
        const [lean, form] = woven(hue, n, [0, 1], [2, 4, 3, null]);
        put(DIP, gl.RG, lean);
        put(HUE, gl.RGBA, form);
      } else put(HUE, gl.RGBA, hue);
      hue.close();
      if (dip) {
        put(DIP, gl.RG, woven(dip, n, [0, 1])[0]);
        dip.close();
      }
    } catch (e) {
      asked.delete(name);
      console.warn('A wall keeps its even colour:', e.message);
    }
  }
}

/** The two arrays as uniforms, with these skins on their way. Ultra has them at 1024 dots a tile, High at 512. */
export function skinsFor(renderer, names) {
  const want = TIER.level >= ULTRA ? 1024 : 512;
  if (size < want) {
    size = want;
    asked = new Set();
    room(renderer, want);
  }
  bring(renderer, ['runs', 'dirt', 'crust', ...names]);
  return { tHue: HUE, tDip: DIP };
}

const linear = hex => {
    const c = new THREE.Color(hex);
    return new THREE.Vector3(c.r, c.g, c.b);
  },
  F = v => Number(v).toFixed(5);

const HEAD = `varying vec3 kP, kN; varying vec4 kC, kS; varying vec2 kU; uniform sampler2D tNz; uniform highp sampler2DArray tHue, tDip; uniform float uNight, uWet;
uniform vec3 mA, mM, mS, fC; uniform vec4 mJ, hG, hQ, hW, hD, fL[8]; uniform vec2 mY, fN;
${HASH}
vec2 kG; float kRo, kMe, kAo; vec3 kGlow;
#ifdef CARVED
vec3 kH = vec3(-1., 0., 0.); vec2 kHu, kHx, kHy; float kSun = 1.;
#endif
${FRAME}
${BLOCKS}
vec3 hue(float at, vec2 u) { vec3 e = texture(tHue, vec3(u, at)).rgb; return 2. * e * e; }
vec3 mask(float at, vec2 u) { return texture(tHue, vec3(u, at)).rgb; }
vec2 dip(float at, vec2 u, float steep) { return (texture(tDip, vec3(u, at)).rg - .5) * 2. * steep; }`;

/** The recipe. drafted: blocks have a smooth margin round a picked face. */
const code = drafted => `
{ vec2 q = kU, g = vec2(0.), way = vec2(0.); float ao = kS.x, rain = kS.y, id = kS.w, px = max(length(dFdx(q)), length(dFdy(q))), up = kN.y, gy = kP.y - mY.x, line = 0., near = 1. - smoothstep(.004, .02, px), ro = 0., face = 1., rim = 9.;
  vec2 v = vec2(q.x, -q.y); vec3 c = mA; float crest = 0.;
  #ifdef CARVED
  { float sheet = floor(kS.z * 255. + .5); vec2 at = vec2(q.x, ${F(SHEET)} - q.y) * ${F(1 / SHEET)}, ax = dFdx(at), ay = dFdy(at);
    if (sheet > .5 && sheet < 120.) { kH = vec3(sheet + ${F(Object.keys(SKINS).length - 1)}, 0., kC.w * 4.); kHu = at; kHx = ax; kHy = ay;
      vec2 n = textureGrad(tDip, vec3(at, kH.x), ax, ay).rg * 2. - 1.; vec4 f = textureGrad(tHue, vec3(at, kH.x), ax, ay);
      g -= n / sqrt(max(1. - dot(n, n), .06)) * kH.z; kH.y = f.b; ao *= mix(1., f.r, min(1., kH.z * .5 + .5)); crest = (f.g - .5) * 2.; } }
  #endif
  if (kS.z > .5 && mJ.x > 0.) { vec3 e = blocks(q, mJ.x, mJ.y, way); float seen = 1. - smoothstep(.4, 1.3, px / mJ.x); id = mix(.5, e.z, seen); rim = min(e.x, e.y); way = e.x < e.y ? vec2(way.x, 0.) : vec2(0., way.y);
    float n = texture2D(tNz, q * 3.1).a, w = mJ.z * (.55 + .9 * n), soft = max(px * .7, .0012); line = (1. - smoothstep(w * .5 - soft * .5, w * .5 + soft, rim)) * min(1., w / soft * .8);
    g -= way * smoothstep(w * .2, w * .5, rim) * (1. - smoothstep(w * .5, w * .5 + .004, rim)) * -mJ.w * near;
    c *= 1. - .22 * mJ.w * exp(-max(rim - w * .5, 0.) / .007) * near;
    ${drafted ? 'face = smoothstep(hD.x - .003, hD.x + .004, rim + (n - .5) * .008); g += way * (smoothstep(hD.x - .004, hD.x, rim) - smoothstep(hD.x + .001, hD.x + .007, rim)) * -hD.y * near;' : ''} }
  vec2 turn = fract(vec2(id * 37.13, id * 91.71)), u = v * hG.y + turn, w = v * hQ.y + turn * .31;
  vec3 a = hue(hG.x, u), b = hue(hQ.x, w); c *= pow(mix(vec3(1.), a, face), vec3(hG.z)) * pow(b, vec3(hQ.z)); g += dip(hG.x, u, hG.w) * face + dip(hQ.x, w, hQ.w);
  float close = 1. - smoothstep(.0004, .0012, px); if (close > 0.) { vec3 m = hue(hG.x, u * 4.7 + .3); c *= mix(vec3(1.), m, close * .45 * hG.z); g += dip(hG.x, u * 4.7 + .3, hG.w) * close * .5; }
  float tone = (id - .5) * hW.z; c *= 1. + tone; c *= mix(vec3(1.), fract(id * 17.7) > .5 ? vec3(1.07, 1., .9) : vec3(.95, 1., 1.05), hW.z * fract(id * 5.3) * 1.6);
  vec4 far = texture2D(tNz, q * .053); c *= 1. + (far.g - .5) * .22;
  c *= kC.rgb; c *= 1. + crest * (crest > 0. ? .16 : .3);
  c = mix(c, mM * (.75 + .5 * a.g), line * .7);
  float light = dot(a * b, vec3(.3, .59, .11)), wall = 1. - smoothstep(.45, .85, abs(up)), hollow = 1. - ao; vec3 d = mask(${F(layer('dirt'))}, v * ${F(1 / SKINS.dirt.size)}), r = mask(${F(layer('runs'))}, vec2(q.x * ${F(1 / SKINS.runs.size)} + far.r * .1, .06 - fract(gy * .17 + far.b * .4) * .9));
  float soot = smoothstep(.3, .92, hollow * 1.05 + (1. - rain) * .22 + (d.g - .5) * .34 + (1. - light) * .5) * hW.x; vec3 dark = mS * (.55 + .9 * hue(${F(layer('crust'))}, v * .55).g); c = mix(c, dark, soot * .82); ro += soot * .04;
  float run = max(r.r, r.g * .8) * wall * smoothstep(.05, .4, rain) * smoothstep(.44, .7, far.a + (d.r - .5) * .5); c = mix(c, c * mix(vec3(.5, .47, .43), vec3(1.16, 1.15, 1.12), step(.55, far.b)), run * .55 * hW.y);
  float top = smoothstep(.3, .8, up) * smoothstep(.05, .5, rain), moss = smoothstep(.35, .8, d.g * .6 + (1. - light) * .5 + .1); c = mix(c, vec3(.085, .08, .066) * (.6 + .8 * light), top * moss * hW.w);
  float foot = exp(-max(gy, 0.) * 1.7) * (.3 + .9 * d.b) + .35 * exp(-max(gy, 0.) * .5) * d.r; c *= mix(vec3(1.), vec3(.56, .52, .47), clamp(foot, 0., 1.) * min(1., hW.x * 1.2));
  { float wet = uWet * (.3 + .7 * rain) * (.4 + .6 * max(up, 0.)); c *= 1. - .38 * wet; ro -= .38 * wet; }
  ro += (1. - light) * .12; diffuseColor.rgb = max(c, vec3(.0015)); kG = g; kRo = ro; kMe = 1.; kAo = ao; kGlow = vec3(0.); }`;

/** The shadows that the parts of a carved piece throw on one another in the sun, looked up along its heights. */
const CAST = `#if defined(CARVED) && NUM_DIR_LIGHTS > 0
if (kH.x > 0.) { vec3 l = directionalLights[0].direction; vec2 way = vec2(dot(l, kf[0]), dot(l, kf[1])); float up = dot(l, normal * faceDirection), flat_ = length(way);
  if (up > .02 && flat_ > .02) { way *= vec2(1., -1.) / flat_; float rise = up / flat_, dots = length(vec2(textureSize(tHue, 0).xy)) * .7071, lod = max(0., log2(max(length(kHx), length(kHy)) * dots)), far = 0., own = kH.y * ${F(TALL)} * kH.z;
    for (int i = 1; i <= 7; i++) { float d = .0022 * pow(1.62, float(i)); float h = textureLod(tHue, vec3(kHu + way * d * ${F(1 / SHEET)}, kH.x), lod).b * ${F(TALL)} * kH.z; far = max(far, (h - own - d * rise) / (.0012 + d * .16)); }
    kSun = 1. - smoothstep(.0, 1., far); } }
#endif`;

/**
 * Stone, stucco or concrete that wears a scan. k: the kind from KINDS in stone.js with what the house says; o: only what the house says, which finds the material again.
 * skin, patina: names from SKINS for the grain and for the broad blotches. grain, slope: strength of its colours and its relief, blotch: of the patina, 1 as scanned. draft: width of a smooth margin round each block.
 * soot: colour of the crust where rain never comes. dirt, wash, vary as in stone.js, tops: lichen on what lies open to the sky.
 * carving: names of files of tools/ornament whose pieces are made of it.
 */
export function skinned(kind, k, o) {
  NOISE.value ??= noiseTexture();
  const grain = SKINS[k.skin],
    patina = SKINS[k.patina ?? 'patina'],
    flood = o.flood === false ? { power: 0 } : o.flood || {},
    lamps = (flood.lamps || []).slice(0, 8),
    drafted = !!k.draft,
    vec = (...v) => ({ value: new THREE.Vector4(...v) }),
    m = new THREE.MeshStandardMaterial({ roughness: k.rough, metalness: k.metal || 0, side: o.double ? THREE.DoubleSide : THREE.FrontSide }),
    names = [k.skin, k.patina ?? 'patina', ...SHEETS.filter(s => k.carving?.includes(s.replace(/-\d+$/, '')))];
  layer(k.skin);
  layer(names[1]);
  const uniforms = {
    tNz: NOISE,
    uNight: U.uNight,
    uWet: U.uWet,
    mA: { value: linear(k.color ?? k.a) },
    mM: { value: linear(k.mortar ?? 0x8f8676) },
    mS: { value: linear(k.soot ?? 0x3a332c) },
    mJ: vec(k.course, k.length, k.joint, k.depth),
    hG: vec(layer(k.skin), 1 / grain.size, k.grain ?? 1, grain.steep * (k.slope ?? 1)),
    hQ: vec(layer(names[1]), 0.43 / patina.size, k.blotch ?? 1, patina.steep * 0.5 * (k.slope ?? 1)),
    hW: vec(k.dirt, k.wash, k.vary, k.tops ?? 0.8),
    hD: vec(k.draft ?? 0, k.proud ?? 0.5, 0, 0),
    mY: { value: new THREE.Vector2(k.base || 0, 0) },
    fC: { value: linear(flood.color ?? 0xffd9a0) },
    fN: { value: new THREE.Vector2(lamps.length, flood.power ?? 1) },
    fL: { value: Array.from({ length: 8 }, (_, i) => new THREE.Vector4(...(lamps[i] || [0, 0, 0]).slice(0, 3), lamps[i]?.[3] || 9)) },
  };
  m.onBeforeCompile = (s, renderer) => {
    Object.assign(s.uniforms, uniforms, skinsFor(renderer, names));
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aC, aS; varying vec3 kP, kN; varying vec4 kC, kS; varying vec2 kU;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nkP = position; kN = normal; kC = vec4(pow(aC.rgb, vec3(2.2)), aC.a); kS = aS; kU = uv;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + HEAD)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + code(drafted))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + kRo, .04, 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (dot(kG, kG) > 0.) { mat2x3 kf = kFrame(normal);\n' + CAST + '\nnormal = normalize(normal - (kf[0] * kG.x + kf[1] * kG.y) * faceDirection); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + FLOOD)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n#ifdef CARVED\nreflectedLight.directDiffuse *= kSun; reflectedLight.directSpecular *= kSun;\n#endif\n{ float o = mix(1., kAo, .93); o *= mix(1., o, .35); reflectedLight.indirectDiffuse *= o; reflectedLight.indirectSpecular *= o * o; }');
  };
  if (k.carving) m.defines = { ...m.defines, CARVED: '' };
  m.customProgramCacheKey = () => 'skin' + (drafted ? ' drafted' : '');
  m.name = 'mason:' + kind;
  m.userData.mason = true;
  m.userData.recipe = [kind, o];
  return m;
}
