// The rooms behind the windows of homes, and the lamps in them. See docs/LIGHT.md, "Lamps in homes".
// A room is baked once (tools/blender/rooms.py) as its paint and as the light of three lamps, one in each of red, green and blue. Light adds up, so any lamp can be switched, dimmed and coloured here for the price of one more look at a picture.
import * as THREE from 'three';
import { U } from '../data.js';
import { ROOMS, NAMES, KIND, PURPOSE, MAKEUP, run, SIZE, TALL, DEEP, EYE, RANGE, FLAT, PAIR, NEAR } from './rooms.js';

const N = NAMES.length, [W, H] = SIZE, blank = () => { const t = new THREE.DataArrayTexture(new Uint8Array(N * 8), 1, 1, N * 2); t.needsUpdate = true; return t; };
/** tHomes: layer i the paint of room i, with how deep each dot lies in alpha; layer N + i its three lamps, with where the walls are painted in alpha. uRooms: 1 when they may be shown. */
const uniforms = { tHomes: { value: null }, uRooms: { value: 0 }, uClock: U.uTime };
export const homeUniforms = () => { uniforms.tHomes.value ??= blank(); return uniforms; };

let asked = false, here = false, allowed = true, part = 1;
/** Level of graphics: 0 shows no furnished rooms at all, 1 fetches them at half the size, a quarter of the memory. */
export function furnish(level) { const on = +level > 0; const want = +level === 1 ? 2 : 1; if (!asked) part = want; else if (here && on && want < part) { part = want; asked = false; } /* sharper graphics were chosen: once more, at full size */ allowed = on; uniforms.uRooms.value = here && on ? 1 : 0; }
/** Fetches the rooms, at the first dark hour and only once; by day they are too dim to be worth it. Until they are here, and if they never come, windows show the plain room. */
export function lightUp() {
  if (asked || !allowed || U.uNight.value < .3) return; asked = true;
  const done = d => { const t = new THREE.DataArrayTexture(d, W / part, H / part, N * 2); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.name = 'homes'; t.onUpdate = () => { t.source.data.data = null; t.onUpdate = null; }; uniforms.tHomes.value?.dispose(); uniforms.tHomes.value = t; here = true; furnish(allowed); }, fail = e => console.warn('Homes keep their plain rooms:', e?.message || e);
  const args = `${JSON.stringify(new URL('./data/', document.baseURI).href)}, ${W / part}, ${H / part}, ${N}`;
  if (typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function') return void unpack(new URL('./data/', document.baseURI).href, W / part, H / part, N).then(done, fail);
  const url = URL.createObjectURL(new Blob([`(${unpack})(${args}).then(d => postMessage(d, [d.buffer]), e => postMessage(String(e?.message || e)))`], { type: 'text/javascript' })), w = new Worker(url), end = () => { w.terminate(); URL.revokeObjectURL(url); };
  w.onmessage = e => { end(); typeof e.data === 'string' ? fail(e.data) : done(e.data); }; w.onerror = e => { end(); fail(e); };
}
/** Runs in a worker of its own: three sheets with one room under the other become the layers of the texture. */
async function unpack(base, W, H, N) {
  const out = new Uint8Array(W * H * 4 * N * 2), [paint, lamps, depth] = await Promise.all(['paint', 'lamps', 'depth'].map(async k => {
    const r = await fetch(`${base}homes-${k}.webp`); if (!r.ok) throw new Error(`homes-${k}: ${r.status}`); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(W, H * N) : Object.assign(document.createElement('canvas'), { width: W, height: H * N }), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = k !== 'depth'; g.drawImage(b, 0, 0, W, H * N); b.close(); return g.getImageData(0, 0, W, H * N).data;
  })), half = W * H * N * 4;
  for (let i = 0; i < half; i += 4) { out[i] = paint[i]; out[i + 1] = paint[i + 1]; out[i + 2] = paint[i + 2]; out[i + 3] = depth[i]; out[half + i] = lamps[i]; out[half + i + 1] = lamps[i + 1]; out[half + i + 2] = lamps[i + 2]; out[half + i + 3] = depth[i + 1]; }
  return out;
}

const f = v => v.toFixed(3);
/** GLSL. lampsOf() says which lamps burn in a room and what light they give; gLamp, gSide and gScreen are then the mean light of each on a white wall, so their sum is all that a far window, a curtain or a window frame needs to know. */
export const BULBS = /* glsl */`
uniform float uClock;
int mixed(int house, int which, int storey) { uint h = uint(house) * 374761393u + uint(which) * 668265263u + uint(storey) * 2246822519u; h = (h ^ (h >> 13)) * 1274126177u; return int((h ^ (h >> 16)) & 255u); }
float roomKey(int house, int i, int storey) { return (float(mixed(house, i, storey)) + .5) / 256.; }
/** spanOf() and shapeOf() of rooms.js. */
ivec2 spanOf(int i, int n, int house, int storey, float bay) { int flats = max(1, (2 * n + 3) / 6), flat_ = i * flats / n, from = (flat_ * n + flats - 1) / flats, to = ((flat_ + 1) * n + flats - 1) / flats, a = from + (i - from) / 2 * 2; return a + 1 < to && bay <= ${NEAR.toFixed(2)} && mixed(house, ${PAIR} + a, storey) < 140 ? ivec2(a, 2) : ivec2(i, 1); }
int shapeOf(float half_, float high, float sill, bool shared_) { return shared_ ? 3 : half_ < .4 || high < .9 || sill > 1.45 ? 0 : half_ >= 1.1 ? 5 : high > 1.9 && sill < .6 ? 2 : 1; }
float homeKey(int house, int i, int n, int storey) { return (float(mixed(house, ${FLAT} + i * max(1, (2 * n + 3) / 6) / n, storey)) + .5) / 256.; }
vec3 gLamp = vec3(0.), gSide = vec3(0.), gScreen = vec3(0.);
/** What people screw in: filament and candle bulbs, warm, soft and neutral white LEDs, daylight LEDs, old greenish tubes. */
vec3 bulb(float h) { return h < .1 ? vec3(1., .52, .2) : h < .52 ? vec3(1., .64, .34) : h < .74 ? vec3(1., .73, .47) : h < .9 ? vec3(1., .88, .71) : h < .96 ? vec3(.88, .95, 1.) : vec3(.86, 1., .74); }
/** A film or the news: the picture changes every few seconds, and its light with it. */
vec3 flicker(float id) { float t = uClock * .43 + id * 71., a = floor(t), k = smoothstep(.0, .06, fract(t)), u = mix(rNum(a - 1., id), rNum(a, id), k), v = mix(rNum(a - 1., id + 3.), rNum(a, id + 3.), k); return mix(vec3(.3, .52, 1.), vec3(1., .82, .66), v * v) * (.45 + .8 * u + .06 * sin(uClock * 9. + id * 40.)); }
void lampsOf(float home, float use, float id) {
  float a = rNum(id, 21.3), b = rNum(id, 22.1), c = rNum(id, 23.9), own = step(.6, rNum(id, 24.1)), wet = step(.5, use) * step(use, 1.5) + step(2.5, use) * step(use, 3.5), late = rTurn * step(1.5, use) * step(use, 2.5);
  float tv = use < .5 || use > 3.5 ? step(c, uIndoors.z) : step(c, .4), lamp = step(a, mix(mix(uIndoors.x, .9, wet), .2, late)), side = max(step(b, .4), 1. - lamp) * (1. - tv * (1. - lamp) * step(.72, b) * (1. - late));
  vec3 A = bulb(mix(rNum(home, 25.7), a, own)), B = bulb(mix(rNum(home, 25.7), b, own) * .8); A = mix(A, bulb(.6 + .4 * a), wet * .8);
  vec3 S = use < .5 ? flicker(id) : use > 3.5 ? vec3(.72, .86, 1.) : use > 1.5 && use < 2.5 && b > .7 ? (b > .9 ? vec3(1., .16, .42) : b > .8 ? vec3(.42, .22, 1.) : vec3(.12, .55, 1.)) : bulb(.3 + .7 * b);
  gLamp = A * lamp * (.6 + .5 * b); gSide = B * side * (.45 + .3 * a); gScreen = S * tv * (use < .5 ? .5 : .3);
}
/** Light on what stands in or round a window, from all lamps of the room. */
vec3 lampLight() { return gLamp + gSide + gScreen; }
/** Lamps where people work, learn or are nursed: neutral and cold light from the ceiling, nearly always all of it; hotel rooms are lit like bedrooms. */
void lampsAt(int purpose, float id) {
  if (purpose == ${PURPOSE.hotel}) { lampsOf(id, 2., id); return; } float a = rNum(id, 21.3), b = rNum(id, 22.1), c = rNum(id, 23.9);
  gLamp = bulb(purpose == ${PURPOSE.works} ? .7 + .3 * a : .6 + .36 * a) * step(a, .93) * (.75 + .4 * b); gSide = bulb(.3 + .5 * b) * max(step(b, .35), step(.93, a)) * .4; gScreen = vec3(.74, .87, 1.) * step(c, .55) * .3;
}
/** Lamplight that a window gives to what is right beside it: the thickness of the wall, the floor and the rail of its balcony. */
vec3 windowLight(float home, float id, int shape) { float use = roomOf(id, shape), lit = atHome(home, use, id) * darkEnough(id, uNight); if (lit < .01) return vec3(0.); lampsOf(home, use, id); return lampLight() * lit * (.25 + .75 * rNum(id, 6.1)) * uNight * .3; }`;
/** GLSL. The furnished room behind a window; goes after BULBS. */
export const LAMPS = /* glsl */`
uniform highp sampler2DArray tHomes; uniform float uRooms;
vec3 wallPaint(float h) { return h < .5 ? vec3(1.) : h < .6 ? vec3(1.02, .9, .66) : h < .69 ? vec3(.72, .84, .7) : h < .77 ? vec3(.62, .78, .88) : h < .85 ? vec3(1., .66, .5) : h < .92 ? vec3(.98, .78, .76) : vec3(.34, .46, .5); }
/** Which pictures serve a kind of room (KIND in rooms.js) in a building of this age, and how wide each room is. */
const ivec2 RUNS[${KIND.workshop * 3 + 3}] = ivec2[](${Object.values(KIND).flatMap(k => [0, 1, 2].map(e => run(k, e))).map(([a, n]) => `ivec2(${a}, ${n})`).join(', ')}); const float HALF[${N}] = float[](${ROOMS.map(q => f(q[2])).join(', ')});
int layerOf(int kind, int era, float id) { ivec2 k = RUNS[kind * 3 + clamp(era, 0, 2)]; return k.x + min(int(rNum(id, 25.1) * float(k.y)), k.y - 1); }
int kindAt(int purpose, float id) { float r = rNum(id, 24.6); ${Object.entries(MAKEUP).map(([p, L]) => { let t = 0; return `if (purpose == ${PURPOSE[p]}) return ${L.map(([k, share], i) => i < L.length - 1 ? `r < ${f(t += share)} ? ${KIND[k]} : ` : KIND[k]).join('')};`; }).join(' ')} return ${KIND.office}; }
/** A furnished room. at: on the glass, metres from the middle of the room, above its floor and behind its foremost glass; wide: half the width that the room has here, high: its height; rd: the view, z out of the wall; px: metres to a dot of the picture. Gives its paint under a dim sky, and in glow its lamplight.
 *  The picture knows how deep each dot lies, so the view is followed into it step by step, and furniture shifts as it should when one moves past. */
vec3 homeRoom(vec3 at, float wide, float high, vec3 rd, int layer, float id, float px, float blur, out vec3 glow) {
  float n = float(layer), turn = rNum(id, 26.3) < .5 ? -1. : 1., kx = HALF[layer] / wide, ky = ${f(TALL)} / high; vec3 box = vec3(HALF[layer], ${f(TALL / 2)}, ${f(DEEP)}), o = vec3(at.x * turn * kx, at.y * ky - box.y, at.z), d = vec3(rd.x * turn * kx, rd.y * ky, max(-rd.z, .04));
  o.xy = clamp(o.xy, .01 - box.xy, box.xy - .01); vec3 e = (mix(vec3(-box.xy, 0.), box, step(0., d)) - o) / (d + vec3(equal(d, vec3(0.))) * 1e-5); float T = min(min(e.x, e.y), e.z), t = T, was = 0., eye = length(vWp - landEye), size = float(textureSize(tHomes, 0).x) * .5 / box.x;
#define ROOM_UV(p) (vec2(p.x / box.x, -p.y / box.y) * ${f(EYE / 2)} / (${f(EYE)} + p.z) + .5)
#define ROOM_Z(p) (texelFetch(tHomes, ivec3(clamp(ivec2(ROOM_UV(p) * vec2(dots)), ivec2(0), dots - 1), int(n)), m0).a * box.z) /* never blended: between a sofa and the wall behind it there is nothing */
  float lod = clamp(log2(px * size * .8), 0., 3.); int m0 = int(lod + .5); ivec2 dots = textureSize(tHomes, m0).xy;
  bool behind = false, hit = false;
  for (int i = 1; i <= 16; i++) { float q = T * float(i) / 16.; vec3 p = o + d * q; if (p.z <= ROOM_Z(p) + .035) { behind = false; was = q; continue; } if (behind) continue;
    float a = was, b = q; for (int j = 0; j < 5; j++) { float m = (a + b) * .5; vec3 s = o + d * m; if (s.z > ROOM_Z(s) + .02) b = m; else a = m; } vec3 s = o + d * b;
    if (s.z - ROOM_Z(s) < .14) { t = b; hit = true; break; } was = a; behind = true; } // far behind what stands there: the view goes on at its back
  if (!hit && behind) t = was; // the picture does not show what is there: the last thing seen beside it goes on
  vec3 p = o + d * t; vec2 uv = ROOM_UV(p); lod = clamp(log2(px * size * (1. + t / eye) * ${f(EYE)} / (${f(EYE)} + p.z)), 0., 6.) + blur; vec4 c = textureLod(tHomes, vec3(uv, n), lod), l = textureLod(tHomes, vec3(uv, n + ${N}.), lod); l.rgb *= l.rgb * ${f(RANGE)}; c.rgb *= c.rgb * mix(vec3(1.), wallPaint(rNum(id, 28.9)), l.a);
  glow = c.rgb * (gLamp * l.r + gSide * l.g + gScreen * l.b); return c.rgb * exp(-.35 * p.z);
}
/** The same room from so far away that only its mean colour is left: the smallest copy of its picture. */
vec3 homeMean(int layer, float id) { vec3 c = textureLod(tHomes, vec3(.5, .5, float(layer)), 8.).rgb; return c * c * mix(vec3(1.), wallPaint(rNum(id, 28.9)), .45); }`;
