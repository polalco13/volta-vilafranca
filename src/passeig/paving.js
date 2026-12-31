import { FRAME } from './frame.js';
import { LAID, SIDE_LANES } from './pavement.js';

/**
 * How the pavements of the block look, written for the paving shader of src/road/shade.js: Gaudí's tile laid straight along the street, side lanes of asphalt level with it,
 * ribbed bands for the blind, granite at kerbs and ramps. Places [s, t] from the orthophotograph of 2020 (10 cm, ICGC, CC BY 4.0) and street photographs of November 2017; grades in docs/passeig/street.json.
 */

/** Ribbed bands: from s, to s, from t, to t. The ribs run across the street. */
const BANDS = [
  [31.9, 32.55, -17, -10.5], [87.6, 88.85, -31.2, -19.95], [87.6, 88.85, -16.95, -12.1], [133.3, 133.95, -17, -10.6],
  [31.4, 32.05, 10.1, 16.35], [81.9, 82.5, 11.6, 16.35], [133.7, 134.35, 9.9, 16.35],
];
/** Ribbed tiles behind the dropped kerbs of the crossings. */
const LANDINGS = [
  [30.95, 35.75, -10.5, -9.3], [30.9, 35.6, 9.05, 10.1], [131.2, 136.1, -10.6, -9.62], [131.2, 136.1, 8.7, 9.9],
  [141.05, 142.4, -30.6, -25.9], [143.45, 144.7, 25.6, 30.4], [22.5, 23.8, 34.5, 39.5], [18.45, 19.75, -36.5, -32.4],
];
/** White granite where the side lanes climb over the kerb. */
const RAMPS = [
  [19.2, 20.95, -21, -16.95], [21.5, 22.95, 16.35, 21.6], [141.7, 143.1, -20.4, -16.6], [143.2, 144.6, 16.1, 20.4],
];
/** A strip of granite slabs between the old tiles near the houses and the new ones, on the odd side: from s, to s, its middle, half its width. */
const STRIP = [38, 140.5, -23.72, 0.17];
const OLD = 23.9;

const n = v => v.toFixed(3),
  v2 = ([a, b]) => `vec2(${n(a)}, ${n(b)})`,
  within = ([a, b, c, d]) => `inside(g, vec4(${[a, b, c, d].map(n).join(', ')}))`,
  deepest = list => list.map(within).reduce((a, b) => `max(${a}, ${b})`);

/** Functions of the shader. */
export const BLOCK_HEAD = `
  /** How deep a place lies inside a rectangle; below 0 outside. */
  float inside(vec2 g, vec4 r) { return min(min(g.x - r.x, r.y - g.x), min(g.y - r.z, r.w - g.y)); }
  float edge(float d, float px) { return smoothstep(-px * .5, px * .5 + .002, d); }
  vec2 blockAt(vec2 w) { vec2 d = w - ${v2(FRAME.origin)}; return vec2(dot(d, ${v2(FRAME.up)}), dot(d, ${v2(FRAME.across)})); }`;

/** Sets the lattice of the tiles. Needs w, gx, gy; sets side, field, st, k, q, ax, ay, qx, qy. */
export const BLOCK_LATTICE = `
  vec2 g = blockAt(w);
  bool laid = g.x > ${n(LAID.s[0])} && g.x < ${n(LAID.s[1])} && g.y > ${n(LAID.t[0])} && g.y < ${n(LAID.t[1])};
  if (laid) {
    side = g.y < 0. ? -1. : 1.; field = false; st.on = 1.; st.seam = 9.; k = 2.;
    ax = side * ${v2(FRAME.across)}; ay = ${v2(FRAME.up)}; q = vec2(abs(g.y) - 9., g.x);
    qx = vec2(dot(gx, ax), dot(gx, ay)); qy = vec2(dot(gy, ax), dot(gy, ay));
  }`;

const [ODD, EVEN] = SIDE_LANES.map(({ t, s }) => [s[0] + 1, s[1] - 1, ...t]);
/** Lays lanes, bands and granite over the tiles. Changes c, nn, gRough, tilt, dip, joint. */
export const BLOCK_DETAIL = `
  if (laid) {
    c *= mix(vec3(1.05, 1., .93), vec3(.95, .985, .96), step(${n(OLD)}, abs(g.y)));
    float ribs = max(${deepest(BANDS)}, ${deepest(LANDINGS)}), ramps = ${deepest(RAMPS)}, lanes = max(${within(ODD)}, ${within(EVEN)}),
      strip = min(${n(STRIP[3])} - abs(g.y - ${n(STRIP[2])}), min(g.x - ${n(STRIP[0])}, ${n(STRIP[1])} - g.x)),
      kerbs = max(.32 - abs(g.y + 9.16 + .0033 * (g.x - 27.9)), .32 - abs(g.y - 8.94 + .0037 * (g.x - 30.95)));
    if (g.x > 141.2 || g.x < 21. && abs(g.y) > 17.4) kerbs = -1.;
    else if (g.x < 29. && abs(g.y) < 18.) kerbs = g.y < 0. ? .32 - abs(distance(g, vec2(28.2, -17.4)) - 8.25) : .32 - abs(distance(g, vec2(30.9, 18.)) - 9.02);
    float slab = max(max(strip, ramps), max(kerbs, .07 - abs(lanes)));
    float grain = n4.r * .6 + n3.g * .4;
    if (lanes > 0.) {
      vec3 tar = texture2D(tAsp, w / 2.6).rgb;
      float a = edge(lanes, px);
      c = mix(c, vec3(dot(tar, vec3(.333))) * vec3(.86, .85, .835) * (.9 + .4 * (n1.r - .5) + .4 * (n2.r - .5)), a);
      nn = mix(nn, (texture2D(tAspN, w / 2.6).xy * 2. - 1.) * .55, a);
      gRough = mix(gRough, .92, a); joint = mix(joint, 1., a); tilt *= 1. - a; dip *= 1. - a;
    }
    if (ribs > 0.) {
      float a = edge(ribs, px), near = 1. - smoothstep(.012, .035, px), rib = sin(g.x * 125.66), tile = min(abs(fract(g.x / .2) - .5), abs(fract(g.y / .2) - .5));
      c = mix(c, vec3(.150, .154, .158) * (.86 + .3 * grain) * (1. + .22 * rib * near) * mix(1., .72, step(.482, max(abs(fract(g.x / .2) - .5), abs(fract(g.y / .2) - .5))) * near), a);
      nn = mix(nn, vec2(0., cos(g.x * 125.66) * .5 * near), a);
      gRough = mix(gRough, .88, a); joint = mix(joint, 1., a);
    }
    if (slab > 0.) {
      float a = edge(slab, px), run = ramps > 0. ? g.y : g.x, gap = abs(fract(run) - .5), line = smoothstep(.494 - px * .5, .498, gap) * min(1., .012 / max(px, .001));
      c = mix(c, (ramps > 0. ? vec3(.40, .392, .368) : vec3(.315, .305, .280)) * (.80 + .42 * grain) * (1. - .55 * line), a);
      nn = mix(nn, vec2(n4.g - .5, n4.b - .5) * .3, a);
      gRough = mix(gRough, .8, a); joint = mix(joint, 1., a);
    }
  }`;
