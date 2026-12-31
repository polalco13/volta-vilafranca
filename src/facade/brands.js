// Which chain a shop belongs to and how the chain looks (public/data/brands.json, written by tools/brands.mjs from tools/brands.txt).
import * as THREE from 'three';
import { artwork } from '../lean.js';

/** Small letters without accents, single spaces; apostrophes and full stops inside words vanish. */
export const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/l·l/g, 'll').replace(/['’`´.]/g, '').replace(/[^a-z0-9&+]+/g, ' ').trim();
/** A finder over a list of chains: name, kind -> chain or undefined. "=x" is the whole name, "~x" stands anywhere, "!x" forbids, all else are whole words at the start; the longest wins. */
export function matcher(list) {
  const whole = new Map(), first = new Map(), any = [], no = new Map(); for (const b of list) for (const m of b.match) { const s = plain(m.replace(/^[=~!]/, '')); if (m[0] === '=') whole.set(s, b); else if (m[0] === '~') any.push([s, b]); else if (m[0] === '!') no.set(b, [...no.get(b) || [], s]); else { const k = s.split(' ')[0]; if (!first.has(k)) first.set(k, []); first.get(k).push([s, b]); } } for (const L of first.values()) L.sort((a, b) => b[0].length - a[0].length);
  const ok = (b, s) => !no.get(b)?.some(w => ` ${s} `.includes(` ${w} `)); return name => { const s = plain(name), w = whole.get(s); if (w) return w; for (const [m, b] of first.get(s.split(' ')[0]) || []) if ((s === m || s.startsWith(m + ' ')) && ok(b, s)) return b; for (const [m, b] of any) if (` ${s} `.includes(` ${m} `) && ok(b, s)) return b; };
}

// ---------- the list and the sheet of logos
export const CHAIN = 4096; // a shop's place on the sheet of names from here on means: chain number so-and-so
const NONE = { ready: false, brands: [], cells: [], signs: {}, find: () => undefined }; export const BOOK = { ...NONE };
/** The look of the chain behind a shop's number, or undefined. */
export const chain = slot => slot >= CHAIN ? BOOK.brands[slot - CHAIN] : undefined;
/** The number of the chain a shop of this name belongs to, or -1. A trade may have several looks (farmacia~2, ...): seed picks one. */
export function chainOf(name, seed = 0) { const b = name && BOOK.find(name); if (!b) return -1; const n = 1 + (b.more?.length || 0); return CHAIN + (n > 1 ? [b, ...b.more][Math.floor(seed * n) % n] : b).i; }
/** The cells of the sheet a chain shows on its board: its logo and, if that is only an emblem, its name as well. [{ cell, a: width to height }] */
export function wording(b) { const a = c => BOOK.cells[c][2] / BOOK.cells[c][3], P = []; if (b.mark !== undefined) P.push({ cell: b.mark, a: a(b.mark) }); if (b.mark === undefined || P[0].a < 1.6) P.push({ cell: b.word, a: a(b.word) }); return P; }
const grey = c => { const v = [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v) < 36; }, hex = c => parseInt(c, 16), bright = c => { const l = i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2; return l(0) * .3 + l(2) * .6 + l(4) * .1; };
export function useBrands(d) {
  const B = d.brands.map((b, i) => ({ ...b, i, board: hex(b.board), frame: hex(b.frame), ink: b.ink ? hex(b.ink) : bright(b.board) > .25 ? 0x1a1a1a : 0xffffff, own: !b.ink, x: Object.fromEntries(Object.entries(b.x || {}).map(([k, v]) => [k, k === 's' ? +v : hex(v)])) })), by = new Map(B.map(b => [b.id, b])); for (const b of B) { const [id, n] = b.id.split('~'); if (n) (by.get(id).more ??= []).push(b); }
  Object.assign(BOOK, { ready: true, brands: B, cells: d.cells, signs: d.signs, size: d.size, spread: d.spread, find: matcher(B.filter(b => !b.id.includes('~'))) });
  // cells as numbers for the shader: place on the sheet, then up to three colours
  const n = 512, a = new Float32Array(n * 4 * 4), ink = new Map(); for (const b of B) { ink.set(b.word, b.ink); if (b.mark !== undefined && !b.own && d.cells[b.mark].slice(4).every((c, i, L) => L.length < 2 || grey(c))) ink.set(b.mark, b.ink); }
  d.cells.forEach((c, i) => { a.set(c.slice(0, 4), i * 4); for (let k = 0; k < 3; k++) { const v = ink.get(i) ?? hex(c[4 + k] || c[4]); a.set([(v >> 16) / 255, (v >> 8 & 255) / 255, (v & 255) / 255, c.length - 4], (n * (k + 1) + i) * 4); } });
  cells.image = { data: a, width: n, height: 4 }; cells.needsUpdate = true; LOGO.lSize.value.set(d.size[0], d.size[1], d.spread);
}
const blank = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; }, cells = new THREE.DataTexture(new Float32Array(16), 1, 4, THREE.RGBAFormat, THREE.FloatType); cells.needsUpdate = true;
/** Uniforms of the shader that draws logos (relief.js). */
export const LOGO = { tLogo: { value: blank() }, tCell: { value: cells }, lSize: { value: new THREE.Vector3(1, 1, 6) } };
/** Fetches the list; the sheet of logos follows by itself. Wait for it before the first house is laid out. */
export const loadBrands = (() => { let p; return (url = './data/') => p ??= (async () => { try {
  fetch(url + 'brands.webp', { priority: 'low' }).then(r => r.blob()).then(b => artwork(b)).then(b => { const t = LOGO.tLogo.value; t.dispose(); t.isDataTexture = false; t.image = b; t.userData.size = [b.width, b.height]; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.onUpdate = () => { b.close(); t.onUpdate = null; }; t.needsUpdate = true; }).catch(e => console.warn('No logos:', e.message));
  const r = await fetch(url + 'brands.json'); if (!r.ok) throw new Error(r.status); useBrands(await r.json()); } catch (e) { console.warn('Chains look like other shops:', e.message); } })(); })();

/** Drawing in the shader of the mouldings. rK.z: cell + 512 times the way it is lit: 0 lit box, 1 letters lit from behind, 2 painted letters, 3 a poster. */
export const LOGOS = /* glsl */`
uniform sampler2D tLogo; uniform highp sampler2D tCell; uniform vec3 lSize; uniform float uTime;
void panel(vec3 base, vec4 nB, float lit, float lampOn) { fCol = base * (.9 + .12 * nB.r) * (1. - .16 * smoothstep(.5, .8, nB.g)); fRough = .3; fEmis = lit > .5 ? fCol * (.05 * uDay + 1.05 * lampOn) : fCol * .05 * lampOn; }
void logo(vec3 base, vec4 nB, vec3 tg, vec3 n) {
  float id = mod(rK.z, 512.), lampOn = uNight * step(rNum(id + floor(rK.y), 2.6), max(uTrade.w, uWake.z)), st = floor(rK.z / 512.); int i = int(id + .5); vec4 rc = texelFetch(tCell, ivec2(i, 0), 0); vec2 v = vec2(rU.x, 1. - rU.y); vec3 poster = base;
  if (st > 2.5) { v = (v - vec2(.5, .74)) / vec2(.8, .8 * rc.w / rc.z * .7) + .5; float d = rU.x * .55 + rU.y; poster = mix(base * .8, base, rU.y); poster = mix(poster, mix(base, vec3(1.), .5), smoothstep(1.02, 1.03, d) * .8); poster = mix(poster, mix(base, vec3(1.), .8), smoothstep(1.2, 1.21, d) * .8); if (rU.y < .1 && rU.y > .06 && rU.x > .14 && rU.x < .74) poster = mix(base, vec3(.9), .7); }
  vec2 uv = rc.xy + v * rc.zw, dx = dFdx(uv), dy = dFdy(uv); float fw = max(sqrt(length(dx) * length(dy)), .5), in1 = st > 2.5 ? step(abs(v.x - .5), .53) * step(abs(v.y - .5), .56) : 1.; vec2 e = vec2(0.);
  if (st > .5 && st < 2.5) { vec3 w = normalize(cameraPosition - rW); float up = max(.2, dot(w, n)); vec2 ppm = vec2(rc.z * (abs(dFdx(rU.x)) + abs(dFdy(rU.x))) / max(1e-6, abs(dot(dFdx(rW), tg)) + abs(dot(dFdy(rW), tg))), rc.w * (abs(dFdx(rU.y)) + abs(dFdy(rU.y))) / max(1e-6, abs(dFdx(rW.y)) + abs(dFdy(rW.y)))); e = clamp(vec2(dot(w, tg), -w.y) / up * ppm * .035, vec2(-9.), vec2(9.)); }
  vec3 s = textureGrad(tLogo, (uv + e) / lSize.xy, dx / lSize.xy, dy / lSize.xy).rgb, cov = clamp((s - .5) * 2. * lSize.z / fw + .5, 0., 1.) * in1; float side = 0., halo = 0.;
  if (st > .5 && st < 2.5) { side = clamp((max(textureGrad(tLogo, (uv + e * .5) / lSize.xy, dx / lSize.xy, dy / lSize.xy).r, textureGrad(tLogo, uv / lSize.xy, dx / lSize.xy, dy / lSize.xy).r) - .5) * 2. * lSize.z / fw + .5, 0., 1.); halo = smoothstep(.0, .62, textureGrad(tLogo, (uv + e * .3 + vec2(-1., -2.)) / lSize.xy, dx / lSize.xy, dy / lSize.xy).r); }
  panel(poster, nB, st < .5 ? 1. : 0., lampOn); vec3 c1 = srgb(texelFetch(tCell, ivec2(i, 1), 0).rgb), c2 = srgb(texelFetch(tCell, ivec2(i, 2), 0).rgb), c3 = srgb(texelFetch(tCell, ivec2(i, 3), 0).rgb), ink = mix(mix(c1, c2, cov.g), c3, cov.b); float lum = dot(ink, vec3(.3, .6, .1));
  if (st > .5 && st < 2.5) { fCol *= 1. - .4 * halo * uDay * (1. - cov.r); fCol = mix(fCol, ink * .5, side); } fCol = mix(fCol, ink, cov.r); fRough = mix(fRough, .25, cov.r);
  if (st < .5) fEmis = fCol * (.05 * uDay + 1.05 * lampOn); else if (st < 1.5) fEmis = lampOn * (ink * cov.r * 1.5 + mix(vec3(1., .9, .75), ink, step(.1, lum)) * halo * (1. - cov.r) * .3); else fEmis = fCol * lampOn * (st < 2.5 ? .3 : .22); }
void chemist() { vec2 q = rU * 2. - 1., a = abs(q); float r = max(min(a.x, a.y) - .34, max(a.x, a.y) - 1.); if (r > 0.) discard; vec2 g = (floor(q * 11.) + .5) / 11., h = fract(q * 11.) - .5; float led = smoothstep(.42, .3, length(h)), t = uTime, ph = mod(t, 9.), d = max(min(abs(g.x), abs(g.y)) - .34, max(abs(g.x), abs(g.y)) - 1.), on;
  if (ph < 3.) on = step(.5, fract(d * 1.4 + t * .9)); else if (ph < 6.) { float s = cos(t * 2.6); on = step(max(min(abs(g.x) / max(.06, abs(s)), abs(g.y)) - .34, max(abs(g.x) / max(.06, abs(s)), abs(g.y)) - 1.), 0.); } else on = step(-.13, d) + step(.5, fract(t * 1.5)) * step(d, -.2); // rings that run outwards, a cross that turns, a cross that blinks
  float fine = smoothstep(.12, .03, fwidth(q.x)); fCol = vec3(.012, .03, .018); fRough = .4; fEmis = vec3(.03, 1., .22) * mix(.32, led, fine) * (.06 + min(on, 1.)) * mix(1.7, 1.5, uNight); }`;
