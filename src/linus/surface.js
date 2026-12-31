/**
 * How a surface is drawn.
 * @param {number} scan number of its picture in tools/linus/scans.py
 * @param {number} metres how wide one picture lies on the surface
 * @param {number} colours how much of the colours of the scan shows, 0 to 1
 * @param {number} relief how strong its slopes are, 1 as scanned
 * @param {number} polish how much its roughness varies, 1 as scanned
 */
const how = (scan, metres, colours, relief, polish) => ({ scan, metres, colours, relief, polish });
const RECIPES = {
  anodised: how(2, 0.35, 0.05, 0.2, 0.3), foam: how(2, 0.4, 0, 0, 0.1), led: how(2, 1, 0, 0, 0),
  paint: how(2, 0.9, 0.12, 0.25, 0.3), brick: how(0, 1.8, 0.16, 1.15, 0.35), wall: how(2, 1.6, 0.22, 0.5, 0.35), render: how(3, 1.7, 0.5, 0.9, 0.3), stone: how(1, 1.5, 0.85, 0.5, 0.75), paving: how(10, 1.3, 0.8, 0.9, 0.4),
  walnut: how(4, 1.3, 1, 0.5, 0.6), oak: how(5, 1.2, 0.85, 0.45, 0.6), pine: how(6, 0.8, 0.62, 0.4, 0.6), board: how(7, 0.7, 0.75, 0.35, 0.4), steel: how(8, 1.1, 0.35, 0.45, 0.7), crane: how(8, 1.3, 0.6, 0.6, 0.8),
  rust: how(9, 0.8, 0.9, 0.8, 0.6), bare: how(14, 1.2, 0.3, 0.25, 0.7), corrugated: how(14, 2.2, 0.55, 0.35, 0.5), skylight: how(14, 1.6, 0.9, 0.4, 0.3), velvet: how(11, 0.3, 0.5, 0.9, 0.3), linen: how(12, 0.28, 0.6, 1, 0.3),
  wool: how(15, 0.42, 1, 1.5, 0.3), pile: how(13, 0.24, 0.8, 1.3, 0.2), carpet: how(15, 0.55, 0.7, 0.5, 0.1), shag: how(13, 0.22, 1, 1.6, 0.1), turf: how(13, 0.3, 0.4, 0, 0), leaf: how(11, 0.22, 0.25, 0.25, 0.4),
  glow: how(2, 1, 0, 0, 0), screen: how(2, 1, 0, 0, 0), worktop: how(1, 1.1, 0.6, 0.3, 0.7), clay: how(3, 0.7, 0.45, 0.35, 0.4), glass: how(2, 1, 0, 0.01, 0), polycarbonate: how(2, 1, 0.1, 0.1, 0.4),
  glaze: how(2, 1.2, 0.08, 0.1, 0.35), sign: how(8, 1.4, 0.9, 0.5, 0.7), lampshade: how(12, 0.3, 0.3, 0.6, 0.2), soil: how(10, 0.4, 1, 1.6, 0.3), roof: how(3, 1.5, 0.9, 0.9, 0.3),
};
export const KINDS = Object.keys(RECIPES);
export const PICTURES = 16;
const ROOMS = { hall: { lo: [-7, 0, -34.1], hi: [4.2, 6, -22.2], eye: [-1.2, 1.7, -27.2] }, office: { lo: [-2.05, 2.42, -39.2], hi: [3.99, 5.1, -32.1], eye: [1.1, 3.85, -35.2] } };

const float = v => Number.isInteger(v) ? v + '.' : String(v), vec = v => `vec${v.length}(${v.map(float).join(', ')})`;
const is = k => `(abs(sK.x - ${KINDS.indexOf(k)}.) < .5)`;

export const SURFACE = `
const vec4 sHow[${KINDS.length}] = vec4[](${KINDS.map(k => { const { scan, metres, colours, relief } = RECIPES[k]; return vec([scan, 1 / metres, colours, relief]); }).join(', ')});
const float sVary[${KINDS.length}] = float[](${KINDS.map(k => float(RECIPES[k].polish)).join(', ')});
float sHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 sHash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float sNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(sHash(i), sHash(i + vec2(1, 0)), f.x), mix(sHash(i + vec2(0, 1)), sHash(i + 1.), f.x), f.y); }
float sCloud(vec2 p) { return sNoise(p) * .5 + sNoise(p * 2.13 + 7.7) * .3 + sNoise(p * 4.41 + 3.1) * .2; }
/** Open-celled metal: thin bright walls round pores about a millimetre wide. at: place in metres. */
float foam(vec2 at) { vec2 p = mat2(.94, .34, -.34, .94) * at * 760.; p += (vec2(sNoise(p * .7 + 3.1), sNoise(p * .7 + 41.)) - .5) * 1.6; vec2 r = mat2(.62, -.78, .78, .62) * p * 1.7; float a = abs(sNoise(p) - .5) * 2., b = abs(sNoise(r) - .5) * 2.; return clamp(1. - (a * .62 + b * .38) * 1.35 + (sNoise(p * 3.7) - .5) * .25, 0., 1.); }
/** Rows of small signs as on the screen of somebody who programs, too small to read. id: which one, at: place in it. */
float glyph(vec2 id, vec2 at) { vec2 dot = floor(at * vec2(4., 8.)); float blur = max(fwidth(at.x), fwidth(at.y)), ink = dot.x < 3. && dot.y > 1. && dot.y < 7. ? step(.60, sHash(id * 7.13 + dot * 1.7)) : 0.; return mix(ink, .20, clamp(blur * 2.2 - .15, 0., 1.)); }
/** What the monitor shows: code on the left, how busy the four Sparks are and their log on the right. at: from the top left, 0 to 1. */
vec3 terminal(vec2 at) {
  vec3 c = vec3(.004, .005, .008); if (at.y < .035) return mix(vec3(.05, .055, .07), vec3(.35, .10, .08), step(length((at - vec2(.018, .0175)) * vec2(1.67, 1.)), .008)); vec2 grid = vec2(124., 34.), cell = at * grid, id = floor(cell), f = fract(cell);
  if (at.x < .60) { float row = id.y, deep = floor(sHash(vec2(row, 3.)) * 4.) * 3., len = 8. + 50. * sHash(vec2(row, 9.)), size = 4. + floor(6. * sHash(vec2(row, 7.))), column = id.x + floor(sHash(vec2(row, 5.)) * 6.), word = floor(column / size), hue = sHash(vec2(word, row)); if (id.x < 5.) return c + vec3(.05, .06, .08) * glyph(vec2(id.x, row), f) * step(1.5, id.x); bool ink = id.x > 6. + deep && id.x < 6. + deep + len && mod(column, size) > .5 && sHash(vec2(row, 1.)) > .2; vec3 tone = hue < .3 ? vec3(.32, .52, .85) : hue < .5 ? vec3(.75, .42, .30) : hue < .68 ? vec3(.35, .68, .40) : vec3(.62, .65, .70); return ink ? c + tone * glyph(id, f) : c; }
  if (at.x < .604) return vec3(.05, .055, .07); vec2 q = vec2((at.x - .62) / .36, (at.y - .07) / .40);
  if (q.y > 0. && q.y < 1. && q.x > 0. && q.x < 1.) { float node = floor(q.y * 4.), y = fract(q.y * 4.), busy = .80 + .16 * sin(uTime * (.31 + node * .07) + node * 2.1) * sNoise(vec2(uTime * .4, node * 9.)); if (y > .38 && y < .72) return q.x < busy ? mix(vec3(.05, .19, .01), vec3(.16, .46, .02), q.x) : vec3(.014, .018, .022); return y < .30 && id.x < 88. ? c + vec3(.6, .63, .68) * glyph(vec2(id.x, node), vec2(f.x, y / .30)) : c; }
  if (at.y > .52) { float row = id.y + floor(uTime * 1.3), len = 12. + 30. * sHash(vec2(row, 21.)); return id.x > 76. && id.x < 76. + len && mod(id.x + floor(sHash(vec2(row, 4.)) * 5.), 7.) > .5 && id.x != 81. ? c + mix(vec3(.45, .48, .52), vec3(.25, .62, .12), step(id.x, 81.)) * glyph(vec2(id.x, row), f) : c; }
  return c;
}
struct Spot { vec3 color; float rough; float metal; vec2 slope; vec3 glow; float cavity; };
vec2 sAcross() { vec3 a = abs(sN); return a.y > a.x && a.y > a.z ? sP.xz : a.x > a.z ? vec2(sP.z, sP.y) : sP.xy; }
/** A pattern of slabs: at, size and shift of every second row in metres. Gives the place on the slab in xy, 0 on a joint to 1 in z, and a number of its own in w. */
vec4 sSlabs(vec2 at, vec2 size, float shift, float joint) {
  float row = floor(at.y / size.y); at.x += shift * mod(row, 2.); vec2 id = vec2(floor(at.x / size.x), row), f = (at - id * size), e = min(f, size - f), w = max(fwidth(at), vec2(1e-5)); e += (sNoise(at * 90.) - .5) * joint * .7;
  vec2 k = clamp((e - joint) / w + .5, 0., 1.); float far = clamp(max(w.x, w.y) / (joint * 6.), 0., 1.); return vec4(f - size * .5, mix(k.x * k.y, 1. - joint * 2. * (1. / size.x + 1. / size.y), far), sHash(id + 3.7));
}
Spot spot() {
  int kind = int(sK.x + .5); vec4 how = sHow[kind]; vec3 base = sC.rgb * sC.rgb; vec2 q = sAcross(), at = sT.xy; float joint = 1., own = .5, turned = 0.; vec2 tilt = vec2(0.);
  if ${is('stone')} { vec4 s = sSlabs(vec2(4. - sP.x, -sP.z - 22.2), vec2(.335), 0., .0030); joint = s.z; own = s.w; vec2 h = sHash2(vec2(own * 91.7, own * 37.1)); at += h * 9.; if (h.x > .5) { at = at.yx; turned = 1.; } tilt = (h - .5) * .034 + sign(s.xy) * smoothstep(.150, .1675, abs(s.xy)) * .10; }
  else if ${is('paving')} { vec4 s = sSlabs(vec2(-sP.z - 22.2, 4. - sP.x), vec2(.4, .2), .2, .0036); joint = s.z; own = s.w; at += sHash2(vec2(own * 91.7, own * 37.1)) * 9.; tilt = (sHash2(vec2(own * 11.3, 2.)) - .5) * .03; }
  vec3 where = vec3(at.x * how.y, -at.y * how.y, how.x); vec4 shape = texture(tShape, where); vec3 seen = texture(tStuff, where).rgb; seen = seen * seen * 4.; vec2 slope = (shape.xy * 2. - 1.) * how.w; if (turned > .5) slope = slope.yx;
  float deep = shape.a, cloud = sCloud(q * .83), fine = sCloud(q * 6.7); Spot s; s.glow = vec3(0.); s.metal = sK.z; s.rough = clamp(sC.a + (shape.z - .62) * sVary[kind], .04, 1.); s.color = base * pow(max(seen, .02), vec3(how.z)); s.cavity = 1.;
  if ${is('brick')} { float low = smoothstep(.62, .12, deep), patchy = smoothstep(.52, .74, sCloud(q * .55 + 11.)), flake = smoothstep(.755, .80, fine * .66 + sNoise(q * 31.) * .34 + patchy * .055 + low * .03); s.color *= mix(vec3(1.), vec3(.86, .83, .775), low * (.55 + .45 * patchy)); s.color *= mix(vec3(1.), vec3(.95, .925, .86), smoothstep(.45, .75, cloud)); s.color = mix(s.color, vec3(.47, .41, .335) * (.7 + .6 * sNoise(q * 60.)), flake * .75); s.rough = mix(s.rough, .95, flake); s.cavity = mix(1., .62, low); s.color *= 1. - .22 * smoothstep(.5, 0., sP.y) * smoothstep(.3, .7, fine) * step(sP.y, 2.); }
  else if ${is('wall')} { s.color *= .965 + .07 * cloud; float scuff = smoothstep(.60, .80, sCloud(q * vec2(7., 4.))) * smoothstep(.55, .0, sP.y); s.color *= 1. - .14 * scuff; }
  else if ${is('render')} { float run = sCloud(vec2(q.x * 5.5, q.y * .5)), wet = smoothstep(.55, 0., sP.y + (fine - .5) * .4); s.color *= mix(vec3(1.), vec3(.78, .75, .68), smoothstep(.47, .78, run) * .55 + wet * .6); s.color *= .92 + .16 * cloud; }
  else if ${is('stone')} { float walked = smoothstep(.35, .7, cloud); s.color *= (.86 + .3 * own) * mix(vec3(1.), vec3(1.07, 1., .92), sHash(vec2(own, 5.))) * (.88 + .24 * cloud); s.rough = clamp(s.rough - .17 + (own - .5) * .12 - .12 * walked + .16 * smoothstep(.5, .8, fine), .14, 1.); s.color *= .66; vec3 grout = vec3(.36, .335, .29) * (.65 + .5 * fine); s.color = mix(grout, s.color, joint); s.rough = mix(.92, s.rough, joint); slope = slope * joint + tilt; s.cavity = mix(.8, 1., joint); }
  else if ${is('paving')} { s.color *= (.94 + .13 * own) * mix(vec3(1.), vec3(1.05, 1., .94), sHash(vec2(own, 5.))) * (.84 + .3 * cloud); s.color = mix(vec3(.080, .073, .060) * (.6 + .8 * fine), s.color, joint); slope = slope * joint + tilt; s.cavity = mix(.6, 1., joint); }
  else if ${is('crane')} { float edge = smoothstep(.5, .9, abs(sN.y)) * .07, chip = smoothstep(.735, .765, sCloud(q * vec2(6., 8.)) * .66 + sNoise(q * 43.) * .34 + edge); s.color *= .82 + .3 * cloud; s.color = mix(s.color, vec3(.045, .036, .028) * (.5 + sNoise(q * 80.)), chip); s.rough = mix(s.rough, .78, chip); }
  else if ${is('steel')} { float light = step(.3, base.r), chip = smoothstep(.735, .765, fine * .6 + sNoise(q * 43.) * .4) * light; s.color = mix(s.color * mix(1., .9 + .2 * cloud, light), vec3(.16, .115, .08), chip * .8); }
  else if ${is('corrugated')} { float run = sCloud(vec2(q.x * 3.7, q.y * .6)); s.color *= mix(vec3(1.), vec3(.70, .64, .54), smoothstep(.45, .8, run) * .7); }
  else if ${is('skylight')} { float run = sCloud(vec2(sP.z * .9, sP.x * 13.)), dirt = smoothstep(.42, .8, run * .6 + sCloud(sP.xz * 3.1) * .4); float rib = .82 + .18 * sin(sP.x * 82.); vec3 clear = vec3(.66, .58, .40) * mix(vec3(1.), vec3(.50, .36, .18), dirt) * mix(1., seen.g, .5) * rib; s.glow = clear * uSheet; s.color *= .5; }
  else if ${is('velvet')} { float lie = sCloud(sP.xz * 7. + sP.y * 5.); s.color *= .78 + .44 * lie; }
  else if ${is('pile')} { s.color *= mix(.55, 1.12, deep) * (.86 + .28 * cloud); float stain = smoothstep(.66, .8, sCloud(q * 1.9 + 4.)); s.color *= 1. - .16 * stain; s.cavity = mix(.6, 1., deep); }
  else if ${is('carpet')} { float stain = smoothstep(.56, .78, sCloud(q * 1.3 + 4.)), trod = sCloud(q * vec2(9., 7.)); s.color *= (.90 + .2 * trod) * mix(vec3(1.), vec3(.78, .74, .68), stain * .55); s.cavity = .92; }
  else if ${is('shag')} { float tuft = sNoise(q * 95.) * .6 + sNoise(q * 41.) * .4; s.color *= mix(.25, 3.6, smoothstep(.52, .70, tuft)) * mix(.5, 1.1, deep); s.cavity = mix(.5, 1., deep); }
  else if ${is('wool')} s.color *= .9 + .2 * sCloud(q * 14.);
  else if ${is('linen')} s.color *= .93 + .14 * cloud;
  else if ${is('leaf')} { s.color *= .72 + .56 * sNoise(sP.xz * 23. + sP.y * 11.); s.color *= mix(vec3(1.), vec3(1.25, 1.12, .7), smoothstep(.62, .9, sNoise(sP.xy * 9.)) * .5); }
  else if ${is('sign')} { float wear = smoothstep(.70, .78, fine * .55 + sNoise(q * 37.) * .45); s.color = mix(s.color * (.85 + .3 * cloud), vec3(.16, .20, .21), wear * .3); }
  else if ${is('worktop')} s.color *= .9 + .2 * cloud;
  else if ${is('clay')} s.color *= .82 + .36 * cloud;
  else if ${is('roof')} { s.color *= .7 + .6 * cloud; s.color = mix(s.color, vec3(.20, .19, .17), smoothstep(.55, .8, fine) * .5); }
  else if ${is('polycarbonate')} slope.x += sin(at.x * 628.) * .35 * clamp(1.4 - fwidth(at.x) * 200., 0., 1.);
  else if ${is('foam')} { float blur = max(length(dFdx(at)), length(dFdy(at))), near = clamp(1.6 - blur * 1000., 0., 1.), mid = clamp(1.7 - blur * 380., 0., 1.); vec3 h = vec3(foam(at), foam(at + vec2(.00035, 0.)), foam(at + vec2(0., .00035))); vec2 big = vec2(sNoise(at * 410.), sNoise(at * 410. + 31.7)) - .5; slope = (h.xx - h.yz) * 2.6 * near + big * .9 * mid; float pore = smoothstep(.12, .62, h.x); s.color *= mix(.86, mix(.40, 1.22, pore), near) * (1. + (big.x + big.y) * .55 * mid); s.rough = mix(.46, .27, near); s.cavity = mix(.86, mix(.55, 1., pore), near); }
  else if ${is('led')} { float beat = sHash(vec2(floor(sP.x * 330.) + floor(sP.y * 210.), floor(uTime * 9.))); s.glow = base * uLamps.z * (base.r > .5 ? 2.2 * step(.55, beat) : 2.2); }
  else if ${is('glow')} s.glow = vec3(1., .62, .27) * uLamps.y;
  else if ${is('screen')} { s.glow = terminal(vec2((sP.z + 35.3) / .6, (3.84 - sP.y) / .36)) * uLamps.z; s.color *= .05; s.rough = .22; }
  s.slope = slope; return s;
}
#ifdef BLADES
/** Leaves of a sheet of grass only what cuts through a blade there. Each sheet lies a little higher than the one before. */
bool blade(out float high, out float own) {
  bool rug = sP.z < -26.; high = clamp((sP.y - (rug ? .020 : .010)) / (rug ? .024 : .030), 0., 1.); vec2 p = sP.xz / .0052, id = floor(p); float blur = max(fwidth(p.x), fwidth(p.y)); own = sHash(id);
  if (blur > .9) return sHash(floor(gl_FragCoord.xy) + lTick) < 1. - high * .82;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = id + vec2(x, y), h = sHash2(c), way = sHash2(c + 71.3) - .5; float tall = .62 + .38 * sHash(c + 9.1); if (high > tall) continue; vec2 d = p - c - .15 - h * .7 - way * 2.6 * high * high; d = vec2(dot(d, normalize(way + 1e-3)), dot(d, normalize(vec2(-way.y, way.x) + 1e-3))); if (length(d * vec2(1., .55)) < .44 * (1. - high / tall * .75)) { own = h.x; return true; } }
  return false;
}
#endif
/** How much of the light that falls on a surface comes in from where it leans to. face: the surface, bent: the same with its relief, from: shares of three directions. */
float leaning(vec3 face, vec3 bent, vec3 from) {
  vec3 T = normalize(cross(abs(face.y) > .9 ? vec3(0., 0., -1.) : vec3(0., 1., 0.), face)), B = cross(face, T), l = vec3(dot(bent, T), dot(bent, B), dot(bent, face));
  vec3 w = max(vec3(dot(l, vec3(.8165, 0., .57735)), dot(l, vec3(-.40825, .70711, .57735)), dot(l, vec3(-.40825, -.70711, .57735))), 0.); w *= w; return dot(w, from) * 3. / max((w.x + w.y + w.z) * (from.x + from.y + from.z), 1e-3);
}
/** What a surface in a room mirrors: the picture taken from the middle of the room, bent to where this surface is. */
vec3 roomView(vec3 p, vec3 way, float rough) {
  bool up = p.y > 2.38 && (p.z < -32.25 || p.z < -32. && way.z < 0.); vec3 lo = up ? ${vec(ROOMS.office.lo)} : ${vec(ROOMS.hall.lo)}, hi = up ? ${vec(ROOMS.office.hi)} : ${vec(ROOMS.hall.hi)}, eye = up ? ${vec(ROOMS.office.eye)} : ${vec(ROOMS.hall.eye)};
  vec3 q = clamp(p, lo + .02, hi - .02), far = max((lo - q) / way, (hi - q) / way); float d = min(far.x, min(far.y, far.z)); vec3 to = mix(q + way * d - eye, way, rough * rough); float lod = 6. * rough * (2. - rough); return up ? textureLod(tOffice, to, lod).rgb : textureLod(tHall, to, lod).rgb;
}`;
