// Concrete slabs, Barcelona's cement tiles, sawn granite, setts, kerb granite and street dirt, drawn by the graphics card once while loading (a few milliseconds).
// Slab, plank and stone are bare stone without joints: shade.js cuts them into slabs one by one, so that no two are alike.
// Two stacks of pictures: tStone is colour with the joint depth in alpha, tStoneN is slope (r, g), roughness (b) and a number per stone (a).
import * as THREE from 'three';
import { R } from './map.js';
export const LAYER = { slab: 0, hex: 1, plank: 2, sett: 3, granite: 4, dirt: 5, stone: 6, mastic: 7, smooth: 8, panot: 9 }, TILE = [2.4, 2.25, 2.4, 3.2, 1.6, 4, 2.4, 1.6, 1.6, 1.6];
export const PANOT = { flower: 0, rings: 2, four: 3, nine: 4, circles: 5, calavera: 6, diagonal: 7 };

/** Small helpers for every shader here: a steady hash and value noise that repeats every `per` cells. */
export const HASH = `float hs(vec2 p) { uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334677u, 3812015801u); uint n = (q.x ^ q.y) * 1597334677u; n ^= n >> 15u; n *= 2246822519u; n ^= n >> 13u; return float(n & 0xffffffu) / 16777216.; }
  float hs1(float a, float b) { return hs(vec2(a, b)); }`;
const FRAG = `precision highp float; varying vec2 u; uniform float mode, part; ${HASH}
  float size() { const float S[10] = float[10](${TILE.map(t => t.toFixed(3)).join(', ')}); return S[int(mode + .5)]; }
  float vn(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 a = mod(i, per), b = mod(i + 1., per); return mix(mix(hs(a), hs(vec2(b.x, a.y)), f.x), mix(hs(vec2(a.x, b.y)), hs(b), f.x), f.y); }
  float fb(vec2 p, float per) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vn(p + float(i) * 17., per); p *= 2.; per *= 2.; a *= .5; } return s / .97; }
  // nearest joint in metres, and a number per stone
  vec2 bond(vec2 p, out vec2 c) { float rh, bl, off, row; const float T = 3.2; // setts, the only stones drawn with their joints
    { rh = 3.2 / 28.; bl = .2; float w = (vn(vec2(p.x * 5., p.y * 1.25), 16.) - .5) * .022; p.y = mod(p.y + w, T); row = floor(p.y / rh); off = mod(row, 2.) * .1 + hs1(row, 9.) * .05; }
    float y = mod(p.y, rh), x = mod(p.x + off, T), i = floor(x / bl), nx = T / bl, a = x - i * bl; if (mode > 2.5) { float j0 = (hs1(i, row + 40.) - .5) * .05, j1 = (hs1(mod(i + 1., nx), row + 40.) - .5) * .05; if (a < j0) { i = mod(i - 1. + nx, nx); a = j0 - a; a = min(a, bl); } else if (a > bl + j1) { a = a - bl - j1; i = mod(i + 1., nx); } else a = min(a - j0, bl + j1 - a); } else a = min(a, bl - a);
    c = vec2(i, row); return vec2(min(a, min(y, rh - y)), hs(c + 7. + mode * 31.)); }
  float segment(vec2 p, vec2 a, vec2 b) {
    vec2 v = b - a;
    return length(p - a - v * clamp(dot(p - a, v) / dot(v, v), 0., 1.));
  }
  float leaf(vec2 p) {
    const vec2 outline[25] = vec2[25](
      vec2(23,0), vec2(21,5), vec2(44,12), vec2(16,25), vec2(10,21), vec2(0,24),
      vec2(0,77), vec2(5,91), vec2(18,76), vec2(37,61), vec2(25,100),
      vec2(42,100), vec2(35,93), vec2(58,93), vec2(68,100), vec2(77,100),
      vec2(73,77), vec2(77,45), vec2(100,67), vec2(100,25), vec2(92,26), vec2(83,40), vec2(52,42), vec2(65,22), vec2(45,0));
    float d = 100.; bool inside = false;
    vec2 a = outline[24];
    for (int i = 0; i < 25; i++) {
      vec2 b = outline[i];
      if ((a.y > p.y) != (b.y > p.y) && p.x < a.x + (b.x - a.x) * (p.y - a.y) / (b.y - a.y)) inside = !inside;
      d = min(d, segment(p, a, b)); a = b;
    }
    return smoothstep(-1., 1., inside ? -d : d);
  }
  float poblenou(vec2 o, float turn) {
    float a = floor(turn * 6.) * 1.047198;
    vec2 p = mat2(cos(a), sin(a), -sin(a), cos(a)) * o * 1000.;
    const vec2 inner[6] = vec2[6](vec2(0,63), vec2(-45,46), vec2(-61,-35), vec2(9,-78), vec2(80,-45), vec2(94,38));
    float d = 150.;
    for (int i = 0; i < 6; i++) {
      float angle = float(i) * 1.047198;
      vec2 v = inner[i], corner = vec2(-sin(angle), cos(angle)) * 144.338;
      d = min(d, min(segment(p, v, corner), segment(p, v, inner[(i + 1) % 6])));
    }
    return 1. - smoothstep(0., 6., d);
  }
  float H; vec3 A; float Ro, Id;
  void surf(vec2 p) { vec2 c; float T = size(); vec2 t = p / T; float big = fb(t * 6., 6.), mid = fb(t * 28. + 3., 28.), fine = vn(t * 420., 420.), grit = hs(floor(t * 1024.)), g2 = hs(floor(t * 512.) + 91.);
    if (mode > 8.5) { // panot, after the Escofet drawing: V grooves 16.6 mm wide and 3.6 deep. The surface stands 12 mm over the bottom of the joint, so that alpha tells joint from groove
      vec2 g = t * 8., ti = mod(floor(g), 8.), o = (fract(g) - .5) * 200., q = abs(o); float w = hs(ti + 200.), w2 = hs(ti + 231.), r = length(o), d, half_ = 8.3; w = mix(w, w2, .4);
      if (ti.y < ${PANOT.rings}.) { float c = abs(r - 32.4), f = abs(length(q - 32.5) - 29.3); d = r > 32.4 ? min(c, f) : c; }
      else if (ti.y == ${PANOT.rings}.) { d = min(min(q.x, q.y), abs(length(q - 50.) - 32.)); half_ = 6.5; }
      else if (ti.y == ${PANOT.four}.) d = min(q.x, q.y);
      else if (ti.y == ${PANOT.nine}.) d = min(abs(q.x - 33.3), abs(q.y - 33.3));
      else if (ti.y == ${PANOT.circles}.) d = min(min(abs(r - 24.), abs(r - 46.)), abs(r - 68.));
      else if (ti.y == ${PANOT.calavera}.) {
        float k = length(q - 44.);
        d = abs(k - 21.);
        if (max(q.x, q.y) <= 44.) d = min(d, max(45. - k, 18. - r));
        half_ = 5.;
      } else d = half_ * (1. - leaf(50. + o * .5));
      float gr = clamp(1. - d / half_, 0., 1.), e = 100. - max(q.x, q.y), jag = (mid - .5) * 5. + (fb(t * 90. + 7., 90.) - .5) * 5., bev = clamp(1. - (e + jag * .5) / (3. + 3. * w), 0., 1.), jo = smoothstep(2.4, 1.2, e + jag * .35), chip = 0.;
      for (int k = 0; k < 2; k++) { float a = (hs(ti + 260. + float(k) * 9.) - .5) * 180., b = hs(ti + 280. + float(k) * 9.), rr = 4. + 13. * hs(ti + 300. + float(k) * 9.); vec2 cc = b < .25 ? vec2(a, 100.) : b < .5 ? vec2(a, -100.) : b < .75 ? vec2(100., a) : vec2(-100., a); if (hs(ti + 320. + float(k) * 9.) < .5) chip = max(chip, clamp(1.1 - length(o - cc) / rr + jag * .05, 0., 1.)); }
      H = .012 - .0036 * (1. - .55 * w) * (.72 * gr + .28 * gr * gr) - .0026 * pow(bev, 1.6) - .0028 * chip + mid * .0004 + (fine - .5) * .00022 + (grit - .5) * .00012; H = mix(H, .0045, jo);
      float v = .262 + (big - .5) * .03 + (mid - .5) * .045 + (fine - .5) * .035 + (grit - .5) * .05; A = vec3(v) * vec3(1.025, 1., .945); if (g2 > .975) A *= .62; A *= 1. - gr * gr * .34 * (.5 + mid); A *= 1. + .10 * smoothstep(12., 9., d) * (1. - gr) * w; A = mix(A, A * vec3(1.12, 1.08, 1.0), chip * .8); A = mix(A, vec3(.055, .050, .042), jo * .86);
      Ro = mix(.86 - .07 * w, .95, max(jo, gr * .6)); Id = 0.; return; }
    if (mode > .5 && mode < 1.5) {
      const float W = .25, h = .216506, RR = .144338; vec2 q = vec2(p.x, (mod(t.y * 14., 7.) - .5) * h); float bd = 9.; vec2 C = vec2(0.), ax = vec2(0.); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { float rw = floor(q.y / h) + float(j), cl = floor(q.x / W - .5 * rw) + float(i); vec2 c = vec2((cl + .5 * rw) * W, rw * h); float d = distance(q, c); if (d < bd) { bd = d; C = c; ax = vec2(cl, rw); } }
      vec2 o = q - C; float e = W * .5 - max(abs(o.x), max(abs(dot(o, vec2(.5, .866025))), abs(dot(o, vec2(-.5, .866025))))), jag = (fb(t * 90. + 7., 90.) - .5) * .004, jo = smoothstep(.0020, .0010, e + jag * .3), bev = clamp(1. - (e + jag) / .004, 0., 1.); vec2 id = vec2(mod(C.x / W * 2. + .5, 18.), mod(ax.y, 6.));
      if (t.y >= .5) {
        float cut = poblenou(o, hs(id + 19.));
        H = mix(.012 - .003 * cut - .002 * bev + mid * .0004 + fine * .0002, .0045, jo);
        A = vec3(.24, .235, .22) * (.8 + .2 * mid + .2 * grit - .32 * cut - .65 * jo);
        Ro = .8 + .13 * cut; Id = hs(id); return;
      }
      jo = smoothstep(.0046, .0030, e + jag * .4); bev = clamp(1. - (e + jag) / .0085, 0., 1.);
      H = .0100 + mid * .0004 + (fine - .5) * .0002 - .0024 * bev * bev; H = mix(H, .0045, jo); float id1 = hs(id + 400.), v = .238 + (id1 - .5) * .05 + (big - .5) * .03 + (mid - .5) * .04 + (fine - .5) * .03 + (grit - .5) * .035; A = vec3(v) * mix(vec3(1.01, 1.0, .965), vec3(.955, 1.0, .985), hs(id + 431.)); A *= 1. - .16 * bev; A = mix(A, vec3(.074, .067, .056), jo * .85);
      Ro = mix(.74, .95, jo); Id = id1; return; }
    if (mode > 6.5) { // two mixes of asphalt. Mastic: broken stone packed tight in tar. Smooth: fine dark grit, closed and even, the usual one
      bool ro = mode > 7.5; float n = ro ? 190. : 150.; vec2 g = t * n, i0 = floor(g); float d1 = 9., d2 = 9.; vec2 c1 = vec2(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = i0 + vec2(x, y), m = mod(c, n); vec2 v = g - c - .12 - .76 * vec2(hs(m), hs(m + 31.)); float an = hs(m + 71.) * 6.28; v = mat2(cos(an), sin(an), -sin(an), cos(an)) * v; v.x *= 1. + .5 * hs(m + 91.); float d = max(length(v), .86 * (abs(v.x) + abs(v.y)) * .82); if (d < d1) { d2 = d1; d1 = d; c1 = m; } else d2 = min(d2, d); }
      float a = hs(c1 + 111.), b = hs(c1 + 137.), sand = hs(floor(t * 1024.)), sa2 = vn(t * 400., 400.), rad = ro ? .30 + .16 * b : .42 + .2 * b, st = smoothstep(rad + .07, rad - .05, d1 + (sa2 - .5) * .12) * (ro ? step(.42, hs(c1 + 151.)) : smoothstep(.02, .10, d2 - d1)); float tar = (ro ? .058 : .046) + .035 * (sand - .5) + .03 * (sa2 - .5) + .02 * (big - .5), stone = (ro ? .098 : .108) + (a - .5) * (ro ? .055 : .075) + (sand - .5) * .025; if (b > .93) stone *= 1.5;
      A = mix(vec3(tar) * vec3(1.02, 1., .97), vec3(stone) * mix(vec3(1.06, 1., .93), vec3(.95, 1., 1.05), hs(c1 + 163.)), st); A *= .9 + .2 * mid; H = st * (ro ? .0005 : .0009) * (.5 + .7 * a) + sa2 * .0004 + sand * .0002; Ro = mix(.93, .74, st); Id = st; return; }
    if (mode > 5.5) { // slabs of the squares: hard grey-beige sandstone, sawn and then worn, with faint bands
      float bed = fb(t * 5. + (vec2(mid, fb(t * 20. + 9., 20.)) - .5) * .12, 5.), st = bed * 9., f = fract(st), lip = smoothstep(.0, .5, f) * smoothstep(1., .8, f), rust = smoothstep(.50, .72, fb(t * 3. + 31. + vec2(big, mid) * .2, 3.)), wave = sin((bed * 26. + mid * 3.) * 3.1416) * .5 + .5, silt = fb(t * 70. + 13., 70.);
      float v = .285 + (big - .5) * .13 + (mid - .5) * .12 + (silt - .5) * .10 + (fine - .5) * .05 + (grit - .5) * .035 + (lip - .5) * .012; A = vec3(v) * mix(vec3(1.02, 1., .955), vec3(1.07, .99, .88), rust * (.25 + .35 * wave)); A *= 1. - .22 * smoothstep(.62, .75, fb(t * 11. + 57., 11.)); H = lip * .0005 + bed * .006 + mid * .0022 + silt * .0010 + fine * .0004; Ro = .86; Id = 0.; return; }
    if (mode < .5) { // pressed concrete flag, its skin worn off so that the grit shows
      float worn = smoothstep(.40, .62, mid * .6 + big * .4), a = vn(t * 480., 480.), b = hs(floor(t * 480.)), st = smoothstep(.60, .85, a) * worn; float v = .275 + (big - .5) * .10 + (mid - .5) * .09 + (fine - .5) * .04 + (grit - .5) * .05; A = vec3(v) * mix(vec3(1.02, 1., .96), vec3(.98, 1., 1.01), big); A = mix(A, vec3(.24, .225, .20) * (.6 + 1. * b), st * .55); H = mid * .0016 + st * .0009 + fine * .0005; Ro = .90 - .06 * st; Id = 0.; return; }
    if (mode > 1.5 && mode < 2.5) { // sawn granite: even grey crystals, flamed
      float a = g2, b = vn(t * 340., 340.); float v = .315 + (big - .5) * .06 + (mid - .5) * .05 + (b - .5) * .08; A = vec3(v) * vec3(1.03, 1., .95); A *= a > .86 ? .66 : a < .12 ? 1.22 : .95 + (grit - .5) * .2; H = a * .0006 + b * .0006 + mid * .0006; Ro = .74; Id = 0.; return; }
    if (mode > 3.5) { // kerb granite: grey crystals, black mica, a little pink
      float a = hs(floor(t * 512. + (vn(t * 300., 300.) - .5) * 3.)), b = vn(t * 230., 230.); A = mix(vec3(.36, .355, .345), vec3(.49, .482, .465), b); if (a > .88) A *= .66; else if (a < .14) A = mix(A, vec3(.50, .47, .44), .5); A *= .88 + .24 * big; A *= 1. - .16 * smoothstep(.55, .75, mid); H = b * .0004 + a * .0003 + mid * .0012; Ro = .74; Id = 0.; return; }
    vec2 e = bond(p, c); float h = e.y, h2 = hs(c + 51.), h3 = hs(c + 77.), d = e.x + (mid - .5) * (mode > 2.5 ? .02 : .006); Id = h;
    { float m = smoothstep(.003, .014, d), dome = smoothstep(.0, .030, d); float v = .165 + (h - .5) * .10 + (mid - .5) * .07 + (g2 - .5) * .05; A = vec3(v) * mix(vec3(1.05, 1., .94), vec3(.95, .99, 1.04), h2); if (h3 > .9) A *= vec3(1.22, 1.14, 1.05); A *= .80 + .30 * dome; A = mix(vec3(.052, .047, .036) * (.6 + mid), A, m); H = m * .005 + dome * .0075 + mid * .005 + fine * .001 + h * .007; Ro = mix(.97, .62, m * dome); }
  }
  // crazed cracks (r), chewing gum: old black spots above .5 and fresh pale ones below (g), drips (b), grit and scraps (a)
  vec4 dirt(vec2 p) { vec2 q = p / 4.; vec2 w = q * 17. + (vec2(fb(q * 9., 9.), fb(q * 9. + 5., 9.)) - .5) * .9; float a = 9., b = 9.; vec2 i = floor(w); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = i + vec2(x, y); vec2 m = mod(c, 17.); float d = distance(w, c + .1 + .8 * vec2(hs(m), hs(m + 31.))); if (d < a) { b = a; a = d; } else b = min(b, d); } float cr = 1. - smoothstep(.008, .05, (b - a) * .5);
    float gum = 0., drip = 0., gr = 0.; for (int k = 0; k < 2; k++) { float n = k == 0 ? 14. : 23.; vec2 g = q * n + float(k) * 3.3; vec2 c = mod(floor(g), n), o = .2 + .6 * vec2(hs(c + 11.), hs(c + 12.)); float r = (.009 + .013 * hs(c + 13.)) / (4. / n), d = length((fract(g) - o) * vec2(1., .8 + .4 * hs(c + 15.))) + (vn(q * 380., 380.) - .5) * .02; float s = smoothstep(r, r * .8, d) * step(.45, hs(c + 14.)); gum = max(gum, s * (.45 + .55 * hs(c + 16.))); }
    { vec2 g = q * 31.; vec2 c = mod(floor(g), 31.), o = .25 + .5 * vec2(hs(c + 21.), hs(c + 22.)); float r = .06 + .24 * pow(hs(c + 23.), 3.); drip = smoothstep(r, r * .35, length(fract(g) - o)) * step(.4, hs(c + 24.)); }
    { vec2 g = q * 90.; vec2 c = mod(floor(g), 90.), o = .3 + .4 * vec2(hs(c + 41.), hs(c + 42.)); vec2 d = fract(g) - o; float an = hs(c + 43.) * 6.28; d = mat2(cos(an), sin(an), -sin(an), cos(an)) * d; gr = smoothstep(.2, .1, length(d * vec2(1., 1. + 2. * hs(c + 44.)))) * step(.8, hs(c + 45.)) * (.4 + .6 * hs(c + 46.)); }
    return vec4(cr, gum, drip, gr); }
  float firstDrop(vec2 uv) {
    vec2 p = uv * 96.;
    float first = 1.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 offset = vec2(i, j), id = mod(floor(p) + offset, 96.);
      vec2 hit = offset + vec2(hs(id), hs(id + 117.));
      float start = hs(id + 231.);
      first = min(first, start + distance(fract(p), hit) * (1. + hs(id + 359.)));
    }
    return first;
  }
  void main() { float T = size(); vec2 p = u * T;
    if (mode == ${LAYER.dirt}.) {
      gl_FragColor = part < .5 ? dirt(p) : vec4(.5, .5, 1., firstDrop(u));
      return;
    }
    if (part < .5) { surf(p); gl_FragColor = vec4(A, clamp(H * 40., 0., 1.)); } else { float e = T / 1024.; surf(p + vec2(e, 0.)); float x1 = H; surf(p - vec2(e, 0.)); float x0 = H; surf(p + vec2(0., e)); float y1 = H; surf(p - vec2(0., e)); float y0 = H; surf(p); vec3 n = normalize(vec3(x0 - x1, y0 - y1, 2. * e)); gl_FragColor = vec4(n.xy * .5 + .5, Ro, Id); } }`;

export function bakeStone(renderer) {
  const N = TILE.length, mk = srgb => { const t = new THREE.WebGLArrayRenderTarget(1024, 1024, N, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace }); t.texture.wrapS = t.texture.wrapT = THREE.RepeatWrapping; t.texture.anisotropy = 8; return t; }, a = mk(true), b = mk(false);
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { mode: { value: 0 }, part: { value: 0 } }, vertexShader: 'varying vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAG }), q = new THREE.Mesh(tri, m), s = new THREE.Scene(), c = new THREE.Camera(); q.frustumCulled = false; s.add(q);
  const old = renderer.getRenderTarget(); for (const [k, t] of [a, b].entries()) for (let i = 0; i < N; i++) { t.texture.mipmapsAutoUpdate = i === N - 1; m.uniforms.mode.value = i; m.uniforms.part.value = k; renderer.setRenderTarget(t, i); renderer.render(s, c); } renderer.setRenderTarget(old); tri.dispose(); m.dispose(); R.tStone.value = a.texture; R.tStoneN.value = b.texture;
}
