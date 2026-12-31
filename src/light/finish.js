// The finishing pass: soft shade in corners, contact shadows, mirrors, sun in the air, a picture that remembers, streaks of motion, glow, exposure, film curve. See docs/LIGHT.md.
import * as THREE from 'three';
import { U } from '../data.js';
import { L } from './chunks.js'; import { lift, lower } from '../land.js';
import { Painter, pass, v, v2, v4 } from './pass.js';
import { Motion, manyOutputs } from './motion.js';
import { openness, calm } from './shade.js'; import { follow, spread } from './gloss.js'; import { shafts, soften } from './shafts.js'; import { misty } from './mist.js';
import { steady, shake, NOTE } from './steady.js'; import { ways, longest, reach, smear, TILE } from './smear.js'; import { focus, lens } from './lens.js'; import { write } from './writing.js';

/** Metres across the opening of the photo camera's lens. */
const APERTURE = .045;
/** How much of the light a metre of the thickest mist takes away. */
const MIST = .012;
/** The light of a race or a chase, laid over the colours of the hour; src/drive/boost.js sets it. x: how much of the yellow, hard light of a street race; y: slow motion; z: boost, which pulls the edges of the picture outwards; w: the kick at its start. All 0 the rest of the time. */
export const MOOD = new THREE.Vector4(0, 0, 0, 0);
const GLOW_HEIGHTS = [675, 337, 168, 84, 42, 21];
const HF = THREE.HalfFloatType, NEAREST = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };

/** The look of the hour; the sky sets it. open: how far deep shade is opened, 0 not at all. level: 0 low, 1 medium, 2 high. near: her own hands and bars lie closer than the eye is looking, so they are a little soft; asked for anew each frame (src/feel.js). air: how thickly sunshine hangs in the air. mist: how much mist lies under the trees of the woods (mist.js). shutter: ms it stays open, 0 for the standard exposure, negative to disable motion blur; asked for anew each frame (src/drive/view.js). gain: how much longer the picture is exposed than the hour asks for, for rooms that are open to the street (src/linus/index.js). */
export const LOOK = { con: 1.2, sat: 1.15, cool: 0, warm: 0, bloom: .05, key: .3, near: 0, open: 1, level: 2, air: 1, mist: 0, shutter: 0, gain: 1 };

/** Lays corner shade, contact shadows, mirrors and lit air over the scene. A material's alpha says how much of its light comes from all round (the only light that corner shade takes away); below nought it brings a shade of its own. Smoke pulls the mirror below nought: no contact shadow lies on it. Writes light, and in a what the next step asks for: a note() for the memory (kept), else whether it is sky. */
const compose = () => pass({ tC: v(null), tF: v(null), tA: v(null), tM: v(null), tS: v(null), tD: v(null), res: v2(), nf: v2(), ao: v(1), gloss: v(0), air: v(0), wet: v(0), night: U.uNight, kept: v(0) }, `uniform float kept; ${NOTE}
  uniform sampler2D tC, tF, tA, tM, tS; uniform highp sampler2D tD; uniform vec2 res, nf; uniform float ao, gloss, air, wet, night;
  void main() {
    vec4 px = texture2D(tC, u); vec3 c = px.rgb; float a = clamp(abs(px.a), 0., 1.), own = clamp(-px.a, 0., 1.), deep = texture2D(tD, u).r; vec4 hung = vec4(0., 0., 0., 1.);
    if (ao > .5) {
      float d = deep * 2. - 1., z = 2. * nf.x * nf.y / (nf.y + nf.x - d * (nf.y - nf.x)), w = 0.; vec2 e = 1. / res, f = u * res - .5, b = floor(f), s = vec2(0.); f -= b; hung = vec4(0.);
      for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1); vec2 at = (b + o + .5) * e; vec3 q = texture2D(tA, at).rgb; float k = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y) + .02; k *= max(0., 1. - abs(q.b - z) / (z * .05 + .04)) + 1e-3; s += q.rg * k; if (air > .5) hung += texture2D(tS, at) * k; w += k; } s /= w; hung /= w;
      float open = pow(s.x, 2.1 + night * .7), share = wet > .3 ? 1. : a; vec3 tint = vec3(open) * (1. - vec3(.10, .07, .05) * (1. - open)); c *= mix(vec3(1.), tint, clamp(share * 1.05 + .1, 0., 1.) * (1. - .8 * own)) * (wet > .3 ? 1. : mix(1., s.y, (1. - a) * .9 * clamp(1. + texture2D(tF, u).a * 6., 0., 1.)));
    } else c *= mix(1., .82, clamp(a * 1.05 + .1, 0., 1.) * (1. - .8 * own));
    if (gloss > .5) { vec4 f = texture2D(tF, u), m = texture2D(tM, u); if (m.a > .01 && f.b > 0.) { float soaked = wet > .3 && px.a < .999 ? (1. - a) * 1.25 : 0.; c = mix(c, m.rgb / m.a * (1. + night * .8 * step(.3, wet)), clamp(max(f.a, soaked), 0., .92) * min(m.a * 1.15, 1.)); } }
    if (air > .5) c = c * hung.a + hung.rgb;
    gl_FragColor = vec4(c, kept > .5 ? note(tF, tD, ivec2(gl_FragCoord.xy)) : step(.99999, deep));
  }`);

/** From light to a print: glow, the eye's opening, the camera's answer to light, the colours of the hour. `film`: colours are first drawn a little together, as in AgX (Troy Sobotka), so that bright ones fade to white and not to a primary; then the S of a real sensor and its print: grey .25 lands in the middle, sunlit stone near the top, and only the last two stops bend over. The sky is held back as a whole and deep shade is opened, the way a camera joins two exposures. */
const develop = () => pass({ tC: v(null), tB: v(null), tE: v(null), tL: v(null), ex: v(1), look: v4(), night: U.uNight, bl: v(.05), fade: v(0), open: v(1), mood: v(MOOD) }, `uniform sampler2D tC, tB, tE, tL; uniform vec4 look, mood; uniform float ex, night, bl, fade, open;
  vec3 film(vec3 c) { c = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104) * c; float p = look.x * .84; c = pow(max(c, 1e-7), vec3(p)); c = pow(min(1.05 * c / (c + pow(.25, p) * 5.774), 1.), vec3(1. / 2.2)); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, look.y); return clamp(mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116) * c, 0., 1.); }
  void main() {
    vec4 px = texture2D(tC, u); vec3 c = px.rgb, g = texture2D(tB, u).rgb; if (mood.z + mood.w > .01) { vec2 out_ = u - vec2(.5, .46); float far = smoothstep(.12, .62, length(out_)) * (mood.z * .035 + mood.w * .06); vec3 s = c; for (int i = 1; i < 7; i++) s += texture2D(tC, u - out_ * far * float(i) / 6.).rgb; c = s / 7.; } float opened = texture2D(tE, vec2(.5)).r; c = mix(c, g, bl) + g * bl * night * .9; c *= ex * opened; vec2 q = (u - .5) * vec2(1., .8); c *= 1. - dot(q, q) * .5;
    float around = dot(texture2D(tL, u).rgb, vec3(.3, .59, .11)) * ex * opened, held = pow(clamp(around, .5, 1.7) * 2., -.4), lifted = mix(clamp(pow(.22 / max(around, .01), .62), 1., 3.2), 1., 1. - (1. - night * .8) * open); c *= mix(lifted, held, clamp(px.a, 0., 1.));
    c = film(c); float l = dot(c, vec3(.3, .59, .11)); c += look.z * vec3(-.012, .003, .015) * (1. - l) * smoothstep(0., .25, l) + look.w * vec3(.018, .005, -.02) * l * (1. - l * l * l * .9); if (mood.x + mood.y > .003) { float m = dot(c, vec3(.3, .59, .11)); vec3 street = mix(vec3(m), c, .74); street = street * vec3(1.075, 1.005, .80) + vec3(.012, .009, -.004); street = mix(street, street * street * (3. - 2. * street), .42); street += max(g * ex * opened - .55, 0.) * vec3(.16, .13, .07); vec2 e = (u - .5) * vec2(1.05, .95); street *= 1. - smoothstep(.14, .58, dot(e, e)) * .62; c = mix(c, street, mood.x); vec3 slow = mix(vec3(m), c, .45) * vec3(1.12, 1., .78); slow *= 1. - smoothstep(.06, .42, dot(e, e)) * .8; c = mix(c, slow, mood.y * .8); } gl_FragColor = vec4(clamp(c, 0., 1.) * (1. - fade), 1.);
  }`);

/** A target of the same make as the one the world is drawn into: light, faces (which way, how rough, how strong a mirror), own motion, depth. A driver builds its pipelines for one make, so whatever draws the world elsewhere asks for its target here, or the game stands still while all are built anew. */
export function alike(w, h, samples) {
  const t = new THREE.WebGLRenderTarget(w, h, { count: 3, type: HF, samples, depthBuffer: true, stencilBuffer: true }); t.textures[2].format = THREE.RGFormat; for (const q of [t.textures[1], t.textures[2]]) q.minFilter = q.magFilter = THREE.NearestFilter;
  t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type); t.depthTexture.format = THREE.DepthStencilFormat; /* the stencil cuts the pavement open over the stairs of the metro */ return t;
}

export class Finish {
  constructor(renderer) {
    manyOutputs(renderer.getContext()); this.r = renderer; this.motion = new Motion(renderer); this.painter = new Painter(renderer); this.size = new THREE.Vector2(); this.inner = new THREE.Vector4(); this.outer = new THREE.Vector4(); this.jit = new THREE.Vector2();
    this.ao = true; this.level = 2; this.look = LOOK; this.warm = true; /** Pictures are laid over one another (steady.js). Without it, as in the film and on every stage of its own, each picture stands alone and its edges are smoothed by samples. */ this.remembers = false; this.sliver = 0; /** Whether fast things leave a streak. */ this.streaks = true; /** The photo camera is up: only what it is focused on is sharp. */ this.camera = false;
    this.mZ = pass({ tD: v(null), nf: v2() }, 'uniform highp sampler2D tD; uniform vec2 nf; void main() { float d = texelFetch(tD, ivec2(gl_FragCoord.xy) * 2, 0).r * 2. - 1.; gl_FragColor = vec4(2. * nf.x * nf.y / (nf.y + nf.x - d * (nf.y - nf.x)), 0., 0., 1.); }');
    this.mirrored = 110; this.mAO = openness(); this.mBlur = calm(); this.mMir = follow(); this.mStreak = spread(); this.mAir = shafts(); this.mSoft = soften(); this.mJoin = compose(); this.mSteady = steady(); this.mWays = ways(); this.mLong = longest(); this.mReach = reach(); this.mSmear = smear(); this.mFocus = focus(); this.mLens = lens(); this.mOut = develop();
    // glow: the light scattered inside a lens and an eye. Shrink six times, then grow back, adding as it goes
    // one pixel far below nought, or no number at all, would become a black square here, so it is left out; asked by its bits, because isnan() may be optimised away
    this.mDown = pass({ t: v(null), e: v2(), first: v(0) }, `uniform sampler2D t; uniform vec2 e; uniform float first; vec3 s(vec2 o) { vec3 c = texture2D(t, u + o * e).rgb; if (any(equal(floatBitsToUint(c) & uvec3(0x7f800000u), uvec3(0x7f800000u)))) c = vec3(0.); c = clamp(c, 0., 40.); return first > .5 ? c / (1. + max(c.r, max(c.g, c.b)) * .25) : c; } void main() { gl_FragColor = vec4(s(vec2(0.)) * .25 + (s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.))) * .1875, 1.); }`);
    this.mUp = pass({ t: v(null), b: v(null), e: v2(), k: v(.6) }, 'uniform sampler2D t, b; uniform vec2 e; uniform float k; vec3 s(vec2 o) { return texture2D(t, u + o * e).rgb; } void main() { vec3 c = (s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.)) + 2. * (s(vec2(-1., 0.)) + s(vec2(1., 0.)) + s(vec2(0., 1.)) + s(vec2(0., -1.))) + 4. * s(vec2(0.))) / 16.; gl_FragColor = vec4(mix(texture2D(b, u).rgb, c, k), 1.); }');
    // the eye: one pixel that remembers how bright the view has been
    this.mEye = pass({ t: v(null), old: v(null), k: v(1), key: v(.2) }, 'uniform sampler2D t, old; uniform float k, key; void main() { float s = 0., w = 0.; for (int y = 0; y < 7; y++) for (int x = 0; x < 9; x++) { vec2 q = (vec2(x, y) + .5) / vec2(9., 7.); float g = 1.3 - length(q - vec2(.5, .48)); s += log(clamp(dot(texture2D(t, q).rgb, vec3(.3, .59, .11)), .01, 6.)) * g; w += g; } float want = clamp(pow(key / exp(s / w), .56), .6, 2.3), o = texture2D(old, vec2(.5)).r; gl_FragColor = vec4(o > .01 ? mix(o, want, k) : want, 0., 0., 1.); }');
    // last: smooth the stair-steps that survive (in the manner of Timothy Lottes' FXAA), a little sharpness that fades to a slight softness and a hair of colour fringe at the edges of the lens, and grain where it is dark
    this.mEnd = pass({ t: v(null), e: v2(), time: U.uTime, sharp: v(.1), steps: v(.045), tZ: v(null), soft: v(0) }, `uniform sampler2D t; uniform highp sampler2D tZ; uniform float soft; uniform vec2 e; uniform float time, sharp, steps; float lu(vec3 c) { return dot(c, vec3(.3, .59, .11)); } vec3 g(vec2 o) { return texture2D(t, u + o * e).rgb; }
      void main() { vec3 m = g(vec2(0.)), n = g(vec2(0., 1.)), s = g(vec2(0., -1.)), w = g(vec2(-1., 0.)), a = g(vec2(1., 0.)); float lm = lu(m), ln = lu(n), ls = lu(s), lw = lu(w), le = lu(a), lo = min(lm, min(min(ln, ls), min(lw, le))), hi = max(lm, max(max(ln, ls), max(lw, le))), r = hi - lo; vec3 c = m; vec2 at = u - .5; float edge = smoothstep(.16, .52, dot(at, at));
        if (r > max(steps, hi * .11)) { float nw = lu(g(vec2(-1., 1.))), ne = lu(g(vec2(1., 1.))), sw = lu(g(vec2(-1., -1.))), se = lu(g(vec2(1., -1.))); float eh = abs(nw + sw - 2. * lw) + 2. * abs(ln + ls - 2. * lm) + abs(ne + se - 2. * le), ev = abs(nw + ne - 2. * ln) + 2. * abs(lw + le - 2. * lm) + abs(sw + se - 2. * ls); bool h = eh >= ev; float l1 = h ? ls : lw, l2 = h ? ln : le, g1 = abs(l1 - lm), g2 = abs(l2 - lm), sg = g1 >= g2 ? -1. : 1., av = .5 * ((g1 >= g2 ? l1 : l2) + lm), gs = .25 * max(g1, g2);
          vec2 dir = h ? vec2(1., 0.) : vec2(0., 1.), nr = h ? vec2(0., sg) : vec2(sg, 0.), b = nr * .5, p1 = b, p2 = b; float d1 = 0., d2 = 0.; bool q1 = false, q2 = false; for (int i = 0; i < 7; i++) { float k = i < 3 ? 1. : i < 5 ? 2. : 4.; if (!q1) { p1 -= dir * k; d1 = lu(g(p1)) - av; q1 = abs(d1) >= gs; } if (!q2) { p2 += dir * k; d2 = lu(g(p2)) - av; q2 = abs(d2) >= gs; } if (q1 && q2) break; }
          float s1 = h ? -p1.x : -p1.y, s2 = h ? p2.x : p2.y; bool near1 = s1 < s2; float off = ((near1 ? d1 : d2) < 0.) != (lm - av < 0.) ? .5 - min(s1, s2) / (s1 + s2) : 0.; float sub = clamp(abs((2. * (ln + ls + lw + le) + nw + ne + sw + se) / 12. - lm) / r, 0., 1.); sub = smoothstep(0., 1., sub); off = max(off, sub * sub * .6); c = g(nr * off); }
        else c = clamp(m + (4. * m - n - s - w - a) * mix(sharp, -.17, edge), min(m, min(min(n, s), min(w, a))) - .02, max(m, max(max(n, s), max(w, a))) + .02);
        if (soft > 0.) { float z = texture2D(tZ, u).r, k = clamp(1. / z - .8, 0., 1.6) * soft; if (k > .12) { vec3 a3 = c; float w = 1.; for (int i = 0; i < 8; i++) { float a = float(i) * 2.399963, q = sqrt(float(i) + .8) * .36; vec2 o = vec2(cos(a), sin(a)) * q * k * 2.; float n = step(texture2D(tZ, u + o * e).r, 1.5) + .001; a3 += g(o) * n; w += n; } c = a3 / w; } }
        if (edge > .02) { vec2 o = at * edge * 2.6; c.r += (g(-o).r - m.r) * .8; c.b += (g(o).b - m.b) * .8; }
        float l = clamp(lu(c), 0., 1.), gr = fract(sin(dot(gl_FragCoord.xy + fract(time) * 61., vec2(12.9898, 78.233))) * 43758.5) + fract(sin(dot(gl_FragCoord.xy + fract(time) * 37., vec2(39.346, 11.135))) * 24634.6) - 1.; c += gr * (.0035 + .019 * pow(1. - l, 3.) * smoothstep(-.02, .06, l)); gl_FragColor = vec4(c, 1.); }`);
  }
  /** A target of the same make as this one's own. */
  alike(w, h, samples = this.rt?.samples ?? 0) { return alike(w, h, samples); }
  /** w, h: the size the world is drawn in. W, H: the size of the finished picture; larger only while it remembers. Then the glow has the same heights whatever H is, so that it is as wide on every screen, and U.uTall is h; the film goes by its finished picture. */
  resize(w, h, samples, W = w, H = h) {
    U.uTall.value = this.remembers ? h : this.r.domElement.height;
    for (const t of this.all || []) t.dispose(); const a = this.all = [], T = (w, h, o) => { const t = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { depthBuffer: false, type: HF, ...o }); a.push(t); return t; }, x = w >> 1, y = h >> 1;
    a.push(this.rt = this.alike(w, h, this.remembers ? 0 : samples)); this.z = T(x, y, { ...NEAREST, type: THREE.FloatType, format: THREE.RedFormat }); this.a = T(x, y, NEAREST); this.a2 = T(x, y, NEAREST); this.mir = T(x, y); this.str = T(x, y); this.air = T(x, y); this.air2 = T(x, y); this.join = T(w, h);
    this.old = this.remembers ? [T(W, H), T(W, H)] : null; this.far = T(Math.ceil(x / TILE), Math.ceil(y / TILE), NEAREST); this.far2 = T(this.far.width, this.far.height, NEAREST); this.glass = this.remembers ? T(W, H) : null; this.out = T(W, H, { type: THREE.UnsignedByteType });
    if (!this.eye) { this.eye = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, type: HF, ...NEAREST })); this.fresh = true; this.dial = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, type: THREE.FloatType, format: THREE.RedFormat, ...NEAREST })); } /* what the eye is used to outlives a change of size */
    const glow = this.remembers ? GLOW_HEIGHTS.filter((n, i) => i > 1 || n <= H * .75).map(n => [Math.round(W * n / H), n]) : [1, 2, 3, 4, 5, 6].map(i => [W >> i, H >> i]); this.dn = glow.map(s => T(...s)); this.up = glow.slice(1).map((s, i) => T(...glow[i]));
    this.size.set(W, H); this.inner.set(w, h, 1 / w, 1 / h); this.outer.set(W, H, 1 / W, 1 / H); this.half = new THREE.Vector2(x, y); this.blank = true;
  }
  /** The last picture and its depth, for ground that mirrors it while the next one is drawn; null when there is none that may be read then. metres: the depth is in metres. */
  get last() { return this.old ? this.level > 0 && !this.blank ? { color: this.old[0].texture, depth: this.z.texture, metres: true } : null : this.rt?.samples > 0 ? { color: this.rt.texture, depth: this.rt.depthTexture, metres: false } : null; }
  draw(mat, to, set) { this.painter.draw(mat, to, set); }
  render(scene, camera, ex) { const h = lift(camera); try { this.picture(scene, camera, ex, camera.position.y - h); } finally { lower(camera, h); } }
  /** Draws the world with the eye shaken by part of a dot, and notes how everything has moved. */
  world(scene, camera) {
    const r = this.r, P = camera.projectionMatrix, e = P.elements, x = e[8], y = e[9]; this.motion.begin(camera, scene);
    if (this.remembers) { shake(this.motion.frame, this.jit); e[8] = x - 2 * this.jit.x * this.inner.z; e[9] = y - 2 * this.jit.y * this.inner.w; camera.projectionMatrixInverse.copy(P).invert(); L.lTick.value = 5.588238 * (1 + this.motion.frame % 32); } else this.jit.set(0, 0);
    r.setRenderTarget(this.rt); r.clear(); try { if (this.paint) this.paint(r, scene, camera); else r.render(scene, camera); /* src/transit/below.js draws two worlds into one picture */ } finally { e[8] = x; e[9] = y; camera.projectionMatrixInverse.copy(P).invert(); L.lTick.value = 0; this.motion.end(); }
  }
  /** high: how far the eye is above the street. */
  picture(scene, camera, ex, high) {
    LOOK.level = this.level; ex *= this.look.gain; const nice = this.ao, wet = U.uWet.value > .3, all = this.warm; this.world(scene, camera); const { rt, half, inner, outer, motion } = this, [color, face, go] = rt.textures, depth = rt.depthTexture, t = Math.tan(camera.fov * Math.PI / 360), P = (this.P ??= new THREE.Vector4()).set(t * camera.aspect, t, 0, 0), full = this.level > 1 || all, tick = this.remembers ? motion.frame % 32 : this.sliver;
    const gloss = nice && (full || wet), sun = L.lSun.value, mist = this.look.mist * Math.min(1, Math.max(0, (45 - high) / 30)), clouded = mist > 0 && misty(camera.position.x, camera.position.z), air = nice && full && !this.paint && high < 150 && (sun.w > .1 || clouded) || all, nf = (this.nf ??= new THREE.Vector2()).set(camera.near, camera.far), up = (this.above ??= new THREE.Vector3()).set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    if (nice || all) {
      this.draw(this.mZ, this.z, { tD: depth, nf }); const d = (this.d ??= new THREE.Vector3()).set(sun.x, sun.y, sun.z).transformDirection(camera.matrixWorldInverse);
      this.draw(this.mAO, this.a, { tZ: this.z.texture, tF: face, P, res: half, sun: (this.lit ??= new THREE.Vector4()).set(d.x, d.y, d.z, full ? sun.w : 0), tick }); this.draw(this.mBlur, this.a2, { tA: this.a.texture });
      if (gloss || all) { this.draw(this.mMir, this.mir, { tC: color, tZ: this.z.texture, tF: face, P, up, res: half, tick, wet: U.uWet.value, far: this.mirrored }); this.draw(this.mStreak, this.str, { t: this.mir.texture, tZ: this.z.texture, tF: face, up, res: half, wet: U.uWet.value, tick, far: this.mirrored }); }
      if (air) { this.mAir.uniforms.back.value.setFromMatrix4(camera.matrixWorld); this.mAir.uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld); this.draw(this.mAir, this.air, { tZ: this.z.texture, P, sun: (this.ray ??= new THREE.Vector3()).set(sun.x, sun.y, sun.z), light: L.lSunC.value, thick: sun.w > .1 ? (scene.fog?.density ?? 0) * this.look.air : 0, mist: clouded ? mist * MIST : 0, tick }); this.draw(this.mSoft, this.air2, { t: this.air.texture, tZ: this.z.texture, res: half, P, to: d }); }
    }
    this.draw(this.mJoin, this.join, { tC: color, tF: face, tA: this.a2.texture, tM: this.str.texture, tS: this.air2.texture, tD: depth, res: half, nf, ao: nice ? 1 : 0, gloss: gloss ? 1 : 0, air: air ? 1 : 0, wet: U.uWet.value, kept: this.old ? 1 : 0 }); let light = this.under?.(this.join, depth, camera) ?? this.join; // under: the eye is in the sea (src/beach/swim/view.js)
    if (this.old) {
      this.draw(this.mSteady, this.old[1], { tC: light.texture, tF: face, tH: this.old[0].texture, tGo: go, tD: depth, was: motion.was, inner, outer, jit: this.jit, fresh: this.blank || motion.jump ? 1 : 0 }); this.old.reverse(); this.blank = false; light = this.old[0];
      if (nice && this.camera || all) { this.draw(this.mFocus, this.dial[1], { tZ: this.z.texture, old: this.dial[0].texture, k: this.focused ? .09 : 1 }); this.dial.reverse(); const wide = outer.y / 4 / Math.tan(camera.fov * Math.PI / 360) * APERTURE; this.draw(this.mLens, this.glass, { tC: light.texture, tZ: this.z.texture, tK: this.dial[0].texture, outer, wide, most: outer.y * .02, tick }); light = this.glass; } this.focused = this.camera;
      if (nice && this.streaks && this.look.shutter >= 0 && this.level > 0 && !motion.jump || all) {
        const way = this.a, run = this.old[1];
        this.draw(this.mWays, way, { tGo: go, tD: depth, tZ: this.z.texture, was: motion.was, inner, outer, jit: this.jit, open: this.shutter(), most: outer.y * (.022 + Math.max(0, this.look.shutter - 8) * .0036) }); this.draw(this.mLong, this.far, { t: way.texture }); this.draw(this.mReach, this.far2, { t: this.far.texture });
        this.draw(this.mSmear, run, { tC: light.texture, tW: way.texture, tR: this.far2.texture, outer, tick }); light = run;
      }
    }
    this.glow(light); const now = performance.now(), dt = Math.min(.1, (now - (this.then || 0)) / 1000); this.then = now; this.draw(this.mEye, this.eye[1], { t: this.dn.at(-2).texture, old: this.eye[0].texture, k: this.fresh ? 1 : 1 - Math.exp(-dt * 1.6), key: this.look.key / ex }); this.eye.reverse(); this.fresh = false;
    this.mOut.uniforms.look.value.set(this.look.con, this.look.sat, this.look.cool, this.look.warm || 0); this.draw(this.mOut, this.out, { tC: light.texture, tB: this.up[0].texture, tE: this.eye[0].texture, tL: this.up.at(-2).texture, ex, bl: this.look.bloom + MOOD.x * .045 + MOOD.y * .06, open: this.look.open });
    write(this.r, scene, camera, this.out, { tD: depth, inner, outer, jit: this.jit, nf: this.nf });
    this.mEnd.uniforms.e.value.set(outer.z, outer.w); this.draw(this.mEnd, null, { t: this.out.texture, tZ: this.z.texture, soft: nice && full ? this.look.near * outer.y / 1350 : 0, steps: this.old ? .13 : .045, sharp: this.old ? .22 : .1 }); this.look.near = this.look.shutter = 0; this.warm = false;
  }
  /** The share of a frame during which the shutter is open: that of a film camera at 50 frames a second, whatever the speed at which this computer draws. */
  shutter() { const now = performance.now(), gap = now - (this.shot || now - 16); this.shot = now; this.gap = this.gap ? this.gap + (Math.min(100, gap) - this.gap) * .1 : 16; return Math.min(this.look.shutter > 8 ? .85 : .6, (Math.max(0, this.look.shutter) || 8) / Math.max(4, this.gap)); }
  glow(from) {
    const { dn, up } = this, n = dn.length; let src = from; for (let i = 0; i < n; i++) { this.mDown.uniforms.e.value.set(...i ? [1 / src.width, 1 / src.height] : [.5 / dn[0].width, .5 / dn[0].height]); this.draw(this.mDown, dn[i], { t: src.texture, first: i ? 0 : 1 }); src = dn[i]; }
    for (let i = n - 2; i >= 0; i--) { this.mUp.uniforms.e.value.set(1 / src.width, 1 / src.height); this.draw(this.mUp, up[i], { t: src.texture, b: dn[i].texture, k: .62 }); src = up[i]; }
  }
}
