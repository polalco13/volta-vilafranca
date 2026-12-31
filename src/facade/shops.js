// Shops at street level: what stands behind the glass, the glass itself with its bills and stickers, doors, shutters and worn paint.
// The rooms, goods and bills are pictures on one sheet (public/data/shops.webp, made by work/bake; see docs/FACADES.md):
// a room is one picture of a box 6 x 3 x 5 m as seen from 8 m in front of the glass, laid back on the walls of the box, with cut-out furniture and a cut-out display standing in it.
import * as THREE from 'three';
import { artwork } from '../lean.js';
import { hash } from '../data.js';

// places on the sheet. Rooms: 4 to a row. Middles: furniture and people 2 m behind the glass. Displays: what stands in the window
const ROOM = Object.fromEntries('cafe pub pub2 bar rest study books gallery wool lobby lounge salon wine bakery store clothes'.split(' ').map((k, i) => [k, i])), MID = { shop: 0, goods: 1, cafe: 2, rest: 3, cloth: 4, office: 5, bar: 6, empty: 7 }, SHOW = { cloth: 0, dress: 1, books: 2, wine: 3, bake: 6, antiques: 7, veg: 8, tools: 9, flowers: 10, media: 11, frames: 12, bags: 13, table: 14, none: 15, cards: 5, fish: 16, meat: 17, cheese: 18, shoes: 19, vacant: 20 };
/** Where the name does not say what is sold (names.js), anything of the right kind will do. */
const ANY = { shelves: ['books shop books', 'store goods veg', 'wine goods wine', 'gallery empty antiques', 'study shop media', 'wool shop dress', 'gallery empty flowers', 'store shop tools', 'study shop antiques', 'bakery shop cheese', 'clothes shop shoes'], cafe: ['cafe cafe table', 'bakery cafe bake', 'rest rest table', 'bar bar table', 'bar bar none', 'cafe cafe bake'], clothes: ['clothes cloth cloth', 'clothes shop dress', 'clothes cloth dress', 'clothes shop bags', 'clothes shop shoes'], office: ['lobby office none', 'salon office none', 'lounge office none'] };
/** The room behind opening i of front f, in one number for the record: room + 16 middle + 128 display. rooms: what its trade calls for. */
export function look({ rooms, sells }, f, i) { const L = rooms ? rooms.split('|') : ANY[sells] || ANY.shelves, [a, b, c] = L[Math.floor(hash(f.seed + i * 53, 901) * L.length)].split(' '); return ROOM[a] + 16 * MID[b] + 128 * SHOW[c]; }

let sheet;
/** The sheet of pictures. Black until it has arrived; weak machines get it at half size. */
export function rooms() {
  if (sheet) return sheet; const t = sheet = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; let low = false; try { low = /"quality":"(low|medium)"/.test(Object.values(localStorage).join()); } catch {}
  fetch(`./data/shops${low ? '-s' : ''}.webp`).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => artwork(b)).then(b => { t.dispose(); t.isDataTexture = false; t.image = b; t.userData.size = [b.width, b.height]; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.onUpdate = () => { b.close(); t.onUpdate = null; }; t.needsUpdate = true; }).catch(e => console.warn('Shops stay dark:', e.message)); return t;
}

/** Paint that has lived in a street: splashed and kicked at the foot, chipped to the undercoat, dulled in patches. y: height over the pavement, n: noise about a metre across */
export const WORN = /* glsl */`
vec3 shopRoom(); vec3 over();
vec3 worn(vec3 c, float y, vec4 n, float k) { float lo = smoothstep(.95, .05, y); c *= 1. - .3 * smoothstep(.4, .75, n.g) * (.4 + lo); c = mix(c, vec3(.075, .066, .055), (.55 * smoothstep(.42, .0, y + (n.r - .5) * .4) + .1 * lo) * (.6 + .6 * n.b)); float ch = smoothstep(.0, .035, n.a * .62 + n.b * .38 - .745 + .1 * lo + .03 * k); return mix(c, dot(c, vec3(.3, .6, .1)) > .2 ? vec3(.2, .16, .12) : mix(c * 2.2 + .02, vec3(.2, .185, .16), lo), ch * .7); }
/** How one pixel of a shop's name looks. v: where in the cell; e: slant of the view along the letters, for their thickness. Returns the cover of the face; side: of the edge of the letter; shade: its shadow on the board */
float letter(sampler2D t, float ix, vec2 v, vec2 e, float raised, out float side, out float shade) {
  vec2 c0 = vec2(mod(ix, 8.), floor(ix / 8.)) * vec2(512., 48.), q = vec2(v.x * 508. + 2., (1. - v.y) * 46. + 1.), lo = c0 + 1., hi = c0 + vec2(511., 47.); float face = texture2D(t, clamp(c0 + q + e, lo, hi) / 4096.).r; side = shade = 0.;
  if (uShopDetail) {
    vec2 footprint = fwidth(q);
    float close = 1. - smoothstep(.45, 1.4, max(footprint.x, footprint.y));
    float width = clamp(.7 * fwidth(face), .12, .5);
    face = mix(face, smoothstep(.5 - width, .5 + width, face), close);
  }
  if (raised > .5) { side = max(texture2D(t, clamp(c0 + q + e * .5, lo, hi) / 4096.).r, texture2D(t, clamp(c0 + q, lo, hi) / 4096.).r); shade = max(texture2D(t, clamp(c0 + q + vec2(-1.2, -2.6), lo, hi) / 4096., 1.).r, side); } return face; }`;

/** A shop's name on its board, near by (relief.js). rK.z: which name + 1024 times the kind of lettering: 0 painted, 1 cut letters standing off the board, 2 letters without a board, in the colour given, 3 painted under lamps, 4 gilded, 5 lit from behind, 6 a lit box, 7 a glass tube */
export const BOARD = /* glsl */`
void board(vec3 base, vec4 nB, vec3 tg, vec3 n) {
  float ix = mod(rK.z, 1024.), lampOn = uNight * step(rNum(ix, 2.6), max(uTrade.w, uWake.z)), sty = floor(rK.z / 1024.), side, shade, lum = dot(base, vec3(.3, .6, .1)); vec3 v = normalize(landEye - rW); float hu = mod(ix, 7.); bool free = sty == 2.; vec3 ic = free ? base : lum > .22 ? (hu < 3. ? vec3(.02) : hu < 4. ? vec3(.42, .02, .02) : hu < 5. ? vec3(.02, .08, .32) : hu < 6. ? vec3(.02, .16, .06) : vec3(.03)) : hu < 5. ? vec3(.86, .86, .83) : vec3(.9, .66, .06); float up = max(.12, dot(v, n)), ppm = 46. * (abs(dFdx(rU.y)) + abs(dFdy(rU.y))) / max(1e-6, abs(dFdx(rW.y)) + abs(dFdy(rW.y))); ppm = clamp(ppm, 40., 260.);
  bool cut = sty > .5 && sty < 1.5 || sty > 4.5 && sty != 6.; float dU = 508. * (abs(dFdx(rU.x)) + abs(dFdy(rU.x))) / max(1e-6, abs(dot(dFdx(rW), tg)) + abs(dot(dFdy(rW), tg))); vec2 e = cut ? clamp(vec2(dot(v, tg) / up * clamp(dU, 40., 260.), -v.y / up * ppm) * (sty > 6.5 ? .05 : .035), vec2(-9.), vec2(9.)) : vec2(0.); float face = letter(tSign, ix, rU, e, cut || sty == 4. ? 1. : 0., side, shade);
  fCol = worn(base * .9 * (.86 + .22 * nB.r), rW.y, texture2D(tNoise, vec2(dot(rW, tg), rW.y) / 1.3), .5); fRough = .36; vec2 ed = smoothstep(vec2(0.), vec2(.09, .3), min(rU, 1. - rU)); float glow = 0.;
  if (free) { fCol = ic; fA = face; fRough = .5; fEmis = vec3(0.); return; }
  if (sty == 6.) { panel(base, nB, 1., lampOn); fCol = mix(fCol, ic, face); fEmis = fCol * (.05 * uDay + 1.05 * lampOn); return; }
  if (sty == 4.) { fCol *= 1. - .6 * shade * (1. - face); ic = vec3(.86, .6, .22); fCol = mix(fCol, ic * (.8 + .4 * nB.a), face); fMetal = face * .9; fRough = mix(fRough, .3, face); }
  else if (cut) { fCol *= 1. - .62 * shade; fCol = mix(fCol, ic * (sty > 5.5 ? .7 : .33), side); fCol = mix(fCol, sty == 1. && ix * .5 == floor(ix * .5) && lum < .22 ? vec3(.5, .49, .46) : ic, face); }
  else fCol = mix(fCol, ic, face * (.86 + .14 * smoothstep(.2, .45, nB.a)));
  if (sty == 5.) fCol *= 1. - .75 * lampOn * max(face, side);
  if (sty == 3.) { float l = fract(rU.x * 4.) - .5; fEmis = fCol * vec3(1., .72, .42) * lampOn * 1.9 * (.22 + exp(-l * l * 14.)) * (.35 + .8 * rU.y) * ed.x * ed.y; }
  else if (sty > 4.5) { vec2 c0 = vec2(mod(ix, 8.), floor(ix / 8.)) * vec2(512., 48.); float hz = texture2D(tSign, (c0 + clamp(vec2(rU.x * 508. + 2., (1. - rU.y) * 46. + 1.), vec2(9.), vec2(503., 39.))) / 4096., 3.2).r * ed.x * ed.y; vec3 lc = sty > 6.5 ? (mod(ix, 3.) < .5 ? vec3(1., .16, .2) : mod(ix, 3.) < 1.5 ? vec3(1., .5, .16) : vec3(.25, .65, 1.)) : vec3(1., .86, .66); if (sty > 6.5) fCol = mix(fCol, mix(lc, vec3(1.), .4) * .8, face); fEmis = lc * (sty < 5.5 ? hz * (1. - face) * (1. - .7 * side) : face * (sty > 6.5 ? 2.6 : 1.5) + hz * (sty > 6.5 ? .55 : .12)) * (lampOn + (sty > 6.5 ? .18 : 0.)); }
  else fEmis = ic * face * lampOn * .06;
}
void lived() { if (abs(rK.x - 11.) < .5 && rW.y < 4.5) { vec3 n = normalize(rN); vec2 p = abs(n.y) > .75 ? rW.xz : vec2(dot(rW, normalize(vec3(n.z, 0., -n.x))), rW.y); vec4 nC = texture2D(tNoise, p / 1.3); fCol = worn(fCol, rW.y, nC, .5); fRough += .25 * nC.g; } }`;

/** The room behind the glass. Everything is measured from the middle of the wall opening; z goes into the building. */
export const ROOMS = /* glsl */`
uniform sampler2D tRooms; const vec2 SHEET = vec2(4096., 4608.); float aLook, aOff, aShut; vec2 aDoor, gX, gY; // aOff: how far the glass stands back; aDoor: x of the door, height of the window board
vec4 pic(vec2 at, vec2 size, vec2 uv, vec2 m) { vec2 a = gX * m, b = gY * m; uv = clamp(uv, min(vec2(.12), .5 * (abs(a) + abs(b)) + .5 / size), 1. - min(vec2(.12), .5 * (abs(a) + abs(b)) + .5 / size)); vec4 t = textureGrad(tRooms, (at + uv * size) / SHEET, a * size / SHEET, b * size / SHEET); t.rgb /= 1. - .75 * min(t.rgb, vec3(1.)); return t; }
vec3 dyed(vec3 c, float slot, float v, float id) { // the same six dummies wear other colours in every shop
  float a = h1(slot, id), b = h1(slot + 3., id); if (slot > 8. || a < .16 || v < .16 || v > .88) return c; vec3 t = a < .3 ? vec3(.035, .05, .11) : a < .42 ? vec3(.34, .22, .11) : a < .54 ? vec3(.46, .42, .34) : a < .64 ? vec3(.2, .035, .045) : a < .74 ? vec3(.11, .12, .06) : a < .86 ? vec3(.15, .15, .16) : vec3(.2, .075, .04); return mix(c, dot(c, vec3(.3, .5, .2)) * t * (1.9 + .9 * b), .92); }
vec3 shopRoom() {
  float ri = mod(aLook, 16.), mi = mod(floor(aLook / 16.), 8.), di = mod(floor(aLook / 128.), 32.), id = aId, D = aDeep, fl = h1(id, 3.) < .5 ? 1. : -1., eye = length(vWp - landEye); vec3 o = vec3(aQ, -aOff), d = gD; d.z = min(d.z, -.05); vec3 lo = vec3(-aH, -D), hi = vec3(aH, 0.), t = (mix(lo, hi, step(0., d)) - o) / d; float k = min(min(t.x, t.y), t.z), s; vec3 p = o + d * k; s = 8. / (8. - 5. * p.z / D);
  if (k == t.x) { s = .615; p.x -= sign(p.x) * (p.z + D); } // a side wall carries on with the back wall, folded round the corner: seen from the side its own strip of the picture would be a smear
  vec3 c = pic(vec2(mod(ri, 4.), floor(ri / 4.)) * vec2(1024., 512.), vec2(1024., 512.), vec2(fl * p.x, -p.y) / (2. * aH) * s + .5, s * (1. + k / eye) / (2. * aH)).rgb; if (k == t.x) c *= .8; c *= mix((.3 + .9 * exp(p.z * .55)) / (1. + .9 * uDay * dot(c, vec3(.4, .4, .2))), 1., uNight); c = mix(c, vec3(dot(c, vec3(.4, .45, .15))), .3 * uDay); { float dk = mix(.62 + .5 * h1(id, 33.), .07, aShut); c = mix(c, min(c, .5), aShut * uNight); c *= mix(1., dk * (.55 + .9 * min(1., dot(c, vec3(.5)))), uNight); } float w = 2. * aH.x, z = -1.9 - .5 * h1(id, 31.); vec3 g = mix(vec3(1.08, 1., .88), vec3(.94, 1., 1.05), h1(id, 4.)); c *= g;
  float kz = (z - o.z) / d.z; if (kz < k && di < 19.5) { vec3 e = o + d * kz; float f2 = h1(id, 5.) < .5 ? 1. : -1.; vec2 uv = vec2(f2 * (e.x / 6. + (h1(id, 6.) - .5) * max(0., 6. - w) / 6.) + .5, 1. - (e.y + aH.y) / 2.25); if (uv.x > 0. && uv.x < 1. && uv.y > 0.) { vec4 q = pic(vec2(mod(mi, 4.) * 1024., 2048. + floor(mi / 4.) * 384.), vec2(1024., 384.), uv, (1. + kz / eye) / vec2(6., 2.25)); c = c * (1. - q.a) + q.rgb * mix(.3 + .9 * exp(z * .55), mix(.6, .02, aShut), uNight) * g; } }
  if (abs(di - 5.) < .5 || di > 19.5) di = 15.; bool low = di > 13.5 && di < 15.5; vec2 at = di > 15.5 ? vec2(2048. + 1024. * mod(di, 2.), 4096. + 256. * floor((di - 16.) * .5)) : vec2(mod(di, 4.) * 1024., 2816. + floor(di / 4.) * 256.);
  if (di != 15. || aDoor.y > .3) { // the window board, and what is set out on it
    float yb = low ? -aH.y : aDoor.y - aH.y; if (!low && d.y < -.001) { float kd = (yb + .01 - o.y) / d.y; vec3 e = o + d * kd; if (kd > 0. && e.z > -.95 && abs(e.x - aDoor.x) > .62) c = mix(vec3(.3, .2, .12), vec3(.34, .33, .31), step(.5, h1(id, 23.))) * (.4 + .5 * texture2D(tNoise, e.xz * vec2(.4, 2.)).g) * mix(.6 + .5 * smoothstep(-.9, 0., e.z), mix(.45, .2, aShut), uNight); }
    float zd = low ? -.95 : -.45, k0 = (zd - o.z) / d.z; if (k0 > 0. && di != 15.) { vec3 e = o + d * k0; float tall = di < 1.5 ? 2. : low ? 1.25 : 1., cx = e.x / 4. + h1(id, 21.), i = floor(cx), v = (e.y - yb) / tall; if (v > 0. && v < 1. && abs(e.x - aDoor.x) > .62) { float x = fract(cx); if (h1(i, id + 7.) < .5) x = 1. - x; vec4 q = pic(at, vec2(1024., di < 1.5 ? 512. : 256.), vec2(x, 1. - v), (1. + k0 / eye) / vec2(4., tall)); if (di < 1.5) q.rgb = dyed(q.rgb, di < .5 ? floor(x * 6.1) : x < .37 ? 0. : x < .505 ? 1. : x < .65 ? 2. : x < .86 ? 9. : 4., v, id + i * 3.1); c = c * (1. - q.a) + q.rgb * mix(1.7, (.6 + .4 * v) * mix(1., .55 * step(.4, h1(id, 34.)) + .04, aShut), uNight); } } }
  return c + over() / max(aT, vec3(.002)); // the caller multiplies by aT
}
void begin() { aOff = 0.; aShut = 0.; aLook = 2009.; aDoor = vec2(99., 0.); gX = dFdx(vP); gY = dFdy(vP); } // before anything is asked for; 2009: an office lobby, for glazed street doors
/** What a shop window mirrors: a real row of the game's own shops, 42 x 10 m, taken square on (work/strip.mjs) and laid 13 m off across the road; the pavement below it, and at night whatever is lit over there. Above that the plain houses of mirror() go on. */
vec3 over() {
  fGlass *= 1.5; float eye = length(vWp - landEye); vec2 wv = (texture2D(tNoise, vP * .21 + vId.y * .13).rg - .5) * .03; // plate glass is never quite flat
  vec3 r = vec3(gD.xy + 2. * fN.xy + wv, -gD.z); float rz = max(.06, r.z), d = 13. / rz, hy = vP.y + r.y * d, hx = vP.x + r.x * d, k = smoothstep(9.7, 8.4, hy), px = .055 + .0012 * (eye + d) / rz, big = float(textureSize(tRooms, 0).x) / 4096., lod = clamp(log2(48. * big * px), 0., 7.), pad = 2. * exp2(lod) / big;
  float u = abs(fract((hx / 42.4 + vId.y * .37) * .5) * 2. - 1.); vec4 t = textureLod(tRooms, vec2(mix(pad, 2048. - pad, u), clamp(4096. + (10. - hy) * 48.3, 4096. + pad, 4608. - .5 * pad)) / SHEET, lod); vec3 h = t.rgb / (1. - .75 * min(t.rgb, vec3(1.)));
  if (hy < 0.) { float s = vP.y / max(.001, -r.y) * rz; h = mix(h, s > 10.4 ? vec3(.3, .29, .27) : s > 3. ? vec3(.12) : vec3(.27, .26, .24), smoothstep(0., -.4, hy)); }
  fHouse = mix(fHouse, h * 1.5, k); float F = .12 + .88 * pow(1. - clamp(-gD.z, 0., 1.), 5.); return gK * F * t.a * t.a * k * uNight * (vec3(.12, .08, .05) + h * .7);
}`;
