// What the rooms of Casa dels Tarongers are made of, and the light in them.
// The light of the game knows streets, not rooms: under a roof everything would be as dark as a cave. So each spot in here asks its own twelve lights: five rows of windows that hand on the light of the sky, and the lamps of its floor.
import * as THREE from 'three';
import { U } from '../data.js';
import '../light/chunks.js';
import * as paint from './paint.js';
import { BRIGHT } from './pile.js';
import { FLOOR } from './plan.js';

const WARM = [1, 0.7, 0.42], RED = [1, 0.42, 0.14];
/** From [u, y, w] to [u, y, w], how far it reaches, how strong. Lamps burn a little by day too. */
const windows = (y, k) => [
  [[-4.6, y, 18.5], [4.6, y, 18.5], 7, 1 * k], [[-9.6, y, 15.6], [-7.4, y, 15.6], 5.5, 0.9 * k], [[7.4, y, 15.6], [9.6, y, 15.6], 5.5, 0.9 * k], [[-10.7, y, 17.4], [-10.7, y, 27.6], 5, 0.62 * k], [[10.7, y, 17.4], [10.7, y, 27.6], 5, 0.62 * k],
];
const DOWN = [
  ...windows(1.8, 1), [[-6.6, 2.75, 22.1], [-6.6, 2.75, 22.1], 4.4, 1], [[0, 2.8, 20.6], [0, 2.8, 20.6], 4.2, 0.85], [[6, 2, 20.78], [7.8, 2, 20.78], 3.6, 0.85],
  [[6.5, 2.2, 25.82], [9.5, 2.2, 25.82], 3.4, 0.8], [[5.6, 1.86, 29.3], [10.9, 1.86, 29.3], 1.8, 0.7], [[-6.63, 0.55, 25.2], [-6.63, 0.55, 25.2], 2.3, 1.3, RED], [[-10.1, 1.55, 24.6], [-9.8, 1.2, 27.4], 2.2, 0.8],
];
const UP = [
  ...windows(1.6, 1.05), [[0, 2.4, 21.2], [0, 2.4, 21.2], 4.4, 0.9], [[-7.87, 2.5, 21.6], [-7.87, 2.5, 21.6], 4, 0.85], [[7.87, 2.5, 21.6], [7.87, 2.5, 21.6], 4, 0.85],
  [[-9.75, 1, 24.7], [-6, 1, 24.7], 2.2, 0.75], [[6, 1, 24.7], [9.75, 1, 24.7], 2.2, 0.75], [[-9.8, 2.3, 18.85], [-8.3, 2.3, 17.4], 2.6, 0.8], [[-7.5, 2.9, 27.7], [7.5, 2.9, 27.7], 3, 0.5],
].map(([a, b, ...q]) => [[a[0], a[1] + FLOOR, a[2]], [b[0], b[1] + FLOOR, b[2]], ...q]);
const ALL = [...DOWN, ...UP], N = DOWN.length, W = 5;

const vec = (v, n) => `vec${v.length}(${v.map(q => q.toFixed(n ?? 3)).join(', ')})`;
/** hP and hN: place and normal in the frame of the house. */
const HEAD = `
varying vec3 hP, hN; varying vec4 vK; uniform sampler2D tGrain, tWeave; uniform float uNight, uFire;
const vec4 hA[${2 * N}] = vec4[](${ALL.map(([a, , r]) => vec([a[0], a[1], -a[2], r])).join(', ')});
const vec4 hB[${2 * N}] = vec4[](${ALL.map(([, b, , k]) => vec([b[0], b[1], -b[2], k])).join(', ')});
vec3 roomLight(vec3 p, vec3 n, float soft) {
  int o = p.y > ${(FLOOR - 0.15).toFixed(2)} ? ${N} : 0; vec3 sky = vec3(0.), lamp = vec3(0.);
  for (int i = 0; i < ${N}; i++) { vec4 a = hA[i + o], b = hB[i + o]; vec3 e = b.xyz - a.xyz; vec3 d = a.xyz + e * clamp(dot(p - a.xyz, e) / max(dot(e, e), .001), 0., 1.) - p; float l = length(d) + .001, q = l / a.w, f = b.w * mix(clamp(.5 + .5 * dot(n, d) / l, 0., 1.), .75, soft) / (1. + 2.2 * q * q);
    if (i < ${W}) sky += f; else lamp += f * (i == 10 && o == 0 ? ${vec(RED)} * uFire : ${vec(WARM)}); }
  float back = .5 - .5 * n.y; // what the floor throws back reaches the ceiling
  vec3 day = mix(vec3(dot(lSky, vec3(.21, .72, .07))), lSky, .2) * vec3(1.07, 1., .91); // the walls and the floor warm what comes in
  return day * (sky * 2.4 + .7 + .5 * back) * uDayIn + (lamp * 1.15 + ${vec(WARM)} * (.1 + .16 * back)) * (.22 + .78 * uNight) * uLampIn;
}`;
const LIGHT = `{ vec3 e = roomLight(hP, normalize(hN) * (gl_FrontFacing ? 1. : -1.), vK.w > 1.5 ? .5 : 0.); float under = smoothstep(.2, -.3, hN.y); // no sun on ceilings: the shadow of the roof begins only below it
  if (abs(hP.x) > 10.97 || hP.z < -29.7 || hP.y > 7.45) under = 1.; // nor in the outermost hand's breadth, nor on the cornice, where it leaks in past the walls
  reflectedLight.directDiffuse *= (1. - under) * .8; reflectedLight.directSpecular *= .3;
  reflectedLight.indirectDiffuse = diffuseColor.rgb * e * .318; reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular * .22, tone * e * .4, metalnessFactor); }`;
const GLOW = 'totalEmissiveRadiance += 3. * vColor.rgb * vK.z * mix(.55, 1.9, uNight);';

/** The light of the rooms on any standard material whose corners carry aK (src/tarongers/pile.js). */
function room(m, grained) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uNight: U.uNight, uFire: Finishes.fire, tGrain: Finishes.grain, tWeave: Finishes.weave, uDayIn: Finishes.day, uLampIn: Finishes.lamp });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; varying vec4 vK; varying vec3 hP, hN; varying vec2 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK * vec4(1., 1., 1., 2.55); hP = position; hN = normal; vT = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vT; uniform float uDayIn, uLampIn;`).replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + HEAD)
      .replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb; ${grained ? 'vec3 g1 = texture2D(tGrain, vT).rgb * vec3(1.3, 1.28, 1.24), g2 = texture2D(tWeave, vT).rgb * 1.5; diffuseColor.rgb *= vK.w > 1.5 ? g2 : vK.w > .5 ? g1 : vec3(1.);' : ''} vec3 tone = diffuseColor.rgb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vK.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vK.y;').replace('#include <emissivemap_fragment>', GLOW).replace('#include <aomap_fragment>', LIGHT);
  };
  m.customProgramCacheKey = () => 'tarongers' + (grained ? 1 : 0); return m;
}

const picture = (canvas, repeat) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export class Finishes {
  static grain = { value: null }; static weave = { value: null }; static fire = { value: 1 }; static day = { value: 1 }; static lamp = { value: 1 };
  /** Paints one sheet at a time; rest() lets a picture of the game pass between them. */
  static async make(rest) {
    const f = new Finishes(), P = f.pictures = {}; for (const [k, repeat] of [['grain', 1], ['weave', 1], ['terracotta', 1], ['oak', 1], ['sheet', 0], ['flame', 0]]) { P[k] = picture(paint[k](), repeat); await rest(); }
    Finishes.grain.value = P.grain; Finishes.weave.value = P.weave;
    const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(BRIGHT, BRIGHT, BRIGHT), side: THREE.DoubleSide, ...o });
    Object.assign(f, {
      solid: room(std(), true), sheet: room(std({ map: P.sheet })), low: room(std({ map: P.terracotta })), high: room(std({ map: P.oak })),
      glass: room(std({ transparent: true, opacity: 0.28, depthWrite: false })),
      outside: std({ map: P.sheet, roughness: 1 }), // rugs and cushions in the open take the light of the garden
      fire: new THREE.MeshBasicMaterial({ map: P.flame, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    });
    for (const k of ['solid', 'sheet', 'low', 'high', 'glass', 'outside', 'fire']) f[k].name = 'tarongers ' + k; return f;
  }
  update(t) { const k = 0.85 + 0.1 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 12.7 + 1); Finishes.fire.value = k; this.fire.color.setScalar(k * 1.3); }
  dispose() {
    for (const k of ['grain', 'weave']) if (Finishes[k].value === this.pictures[k]) Finishes[k].value = null;
    for (const v of Object.values(this)) if (v.isMaterial) v.dispose(); for (const t of Object.values(this.pictures)) t.dispose();
  }
}
