// What the office is made of, and the light in its room.
// The light of the game knows streets, not rooms: under a roof everything would be as dark as a cave. So each spot in here asks its own ten lights: the glass front, which hands on the light of the sky, and nine lamps.
import * as THREE from 'three';
import { U } from '../data.js';
import '../light/chunks.js';
import { BRIGHT } from '../tarongers/pile.js';
import * as paint from './paint.js';
import { TABLE } from './site.js';

const WARM = [1, 0.72, 0.46], RED = [1, 0.62, 0.34];
/** From [u, y, w] to [u, y, w], how far it reaches, how strong, by day, the way it points and how sharply. The first is the glass front. */
const LAMPS = [
  [[-7, 1.9, 2.6], [7, 1.9, 2.6], 13, 1.5, 1],
  [[-4.6, 3.8, 13.1], [4.6, 3.8, 13.1], 5, 1.15, 0.6, [0, -0.62, 0.78], 2], [[-7.5, 3.8, 5.8], [-7.5, 3.8, 11.4], 5, 0.95, 0.6, [-0.67, -0.74, 0], 2], [[7.5, 3.8, 5.4], [7.5, 3.8, 11.8], 5, 1.25, 0.6, [0.67, -0.74, 0], 2],
  [[-1.7, 3.05, 10.8], [1.7, 3.05, 10.8], 6, 0.8, 0.55], [[-2.2, 0.95, 10.28], [2.2, 0.95, 10.28], 1.7, 0.5, 0.8, null, 0, RED],
  [[-5.7, 2.8, 8.5], [-5.7, 2.8, 8.5], 6.5, 1.15, 0.5], [[-7.75, 1.7, 6.45], [-7.75, 1.7, 6.45], 3.6, 0.7, 0.5],
  [[TABLE.u - 1.05, 2.6, TABLE.w], [TABLE.u + 1.05, 2.6, TABLE.w], 5, 1.1, 0.6, [0, -1, 0], 1.5], [[0, 3.8, 4.6], [0, 3.8, 9.4], 6, 0.9, 0.4, [0, -1, 0], 3],
];
const vec = v => `vec${v.length}(${v.map(q => q.toFixed(3)).join(', ')})`, list = (type, name, f) => `const ${type} ${name}[${LAMPS.length}] = ${type}[](${LAMPS.map(f).join(', ')});`;
const HEAD = `
varying vec3 oP, oN; varying vec4 vK; uniform sampler2D tWood, tWeave, tLime, tMarble; uniform float uNight;
${list('vec4', 'oA', ([a, , r]) => vec([a[0], a[1], -a[2], r]))}
${list('vec4', 'oB', ([, b, , k]) => vec([b[0], b[1], -b[2], k]))}
${list('vec4', 'oC', ([, , , , , d, s]) => vec(d ? [d[0], d[1], -d[2], s] : [0, 0, 0, 0]))}
${list('vec4', 'oD', ([, , , , day, , , c = WARM]) => vec([...c, day]))}
vec3 roomLight(vec3 p, vec3 n, float soft) {
  vec3 sky = vec3(0.), lamp = vec3(0.);
  for (int i = 0; i < ${LAMPS.length}; i++) {
    vec4 a = oA[i], b = oB[i], c = oC[i]; vec3 e = b.xyz - a.xyz, d = a.xyz + e * clamp(dot(p - a.xyz, e) / max(dot(e, e), .001), 0., 1.) - p; float l = length(d) + .001, q = l / a.w;
    float f = b.w * mix(clamp(.5 + .5 * dot(n, d) / l, 0., 1.), .75, soft) / (1. + 2.2 * q * q); if (c.w > 0.) f *= .12 + .88 * pow(clamp(-dot(d, c.xyz) / l, 0., 1.), c.w);
    if (i == 0) sky += f; else lamp += f * oD[i].rgb * mix(oD[i].a, 1., uNight);
  }
  float back = .5 - .5 * n.y; // what the floor throws back reaches the ceiling
  vec3 day = mix(vec3(dot(lSky, vec3(.21, .72, .07))), lSky, .2) * vec3(1.05, 1., .94);
  return day * (sky * 2.2 + .55 + .5 * back) + lamp * 1.25 + ${vec(WARM)} * (.2 + .3 * back);
}`;
const LIGHT = `{ vec3 e = roomLight(oP, normalize(oN) * (gl_FrontFacing ? 1. : -1.), vK.w > .75 && vK.w < 1.25 ? .45 : 0.); float under = max(smoothstep(.2, -.3, oN.y), step(3.8, oP.y)); // no sun on the ceiling, where the shadow of the roof begins only below it
  reflectedLight.directDiffuse *= (1. - under) * .8; reflectedLight.directSpecular *= .3;
  reflectedLight.indirectDiffuse = diffuseColor.rgb * e * .318; reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular * .3, tone * e * .42, metalnessFactor); }`;

/** The light of the room on a standard material whose corners carry aK (melt() of src/tarongers/pile.js). */
function room(m, grains, kind) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uNight: U.uNight, tWood: grains.walnut, tWeave: grains.weave, tLime: grains.lime, tMarble: grains.marble });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; varying vec4 vK; varying vec3 oP, oN; varying vec2 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK * vec4(1., 1., 1., 2.55); oP = position; oN = normal; vT = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vT;').replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + HEAD)
      .replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb; ${kind === 'solid' ? 'vec3 g1 = texture2D(tWood, vT).rgb, g2 = texture2D(tWeave, vT).rgb, g3 = texture2D(tLime, vT).rgb, g4 = texture2D(tMarble, vT).rgb; diffuseColor.rgb *= vK.w > 1.75 ? g4 : vK.w > 1.25 ? g3 : vK.w > .75 ? g2 : vK.w > .25 ? g1 : vec3(1.);' : ''} vec3 tone = diffuseColor.rgb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vK.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vK.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += 3. * tone * vK.z * mix(.5, 1.3, uNight);').replace('#include <aomap_fragment>', LIGHT);
  };
  m.customProgramCacheKey = () => 'agency-' + kind; return m;
}

export const picture = (canvas, repeat) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export class Finishes {
  /** Paints one picture at a time; rest() lets a picture of the game pass between them. */
  static async make(rest) {
    const f = new Finishes(), P = f.pictures = {}, photos = f.photos = await paint.photos();
    for (const k of ['walnut', 'weave', 'limewash', 'calacatta', 'parquet', 'marfil']) { P[k] = picture(paint[k](), true); await rest(); }
    P.sheet = picture(await paint.sheet(photos, rest)); P.shadow = picture(paint.shadow());
    const grains = { walnut: { value: P.walnut }, weave: { value: P.weave }, lime: { value: P.limewash }, marble: { value: P.calacatta } };
    const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(BRIGHT, BRIGHT, BRIGHT), side: THREE.DoubleSide, ...o });
    f.solid = room(std(), grains, 'solid'); f.sheet = room(std({ map: P.sheet, alphaTest: 0.4 }), grains, 'map'); f.parquet = room(std({ map: P.parquet }), grains, 'map'); f.stone = room(std({ map: P.marfil }), grains, 'map');
    f.fresh = () => room(std(), grains, 'solid'); // for what has its own brightness: maquette.js
    f.shadow = new THREE.MeshBasicMaterial({ map: P.shadow, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); f.shadow.userData.noShadow = true;
    for (const k of ['solid', 'sheet', 'parquet', 'stone', 'shadow']) f[k].name = 'agency ' + k; return f;
  }
  dispose() { for (const v of Object.values(this)) if (v?.isMaterial) v.dispose(); for (const t of Object.values(this.pictures)) t.dispose(); }
}
