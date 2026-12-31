// What every pixel of road and pavement knows about where it is. Two pictures, seen from straight above, follow the rider:
//   tStreet  one texel per 50 cm: how far along which street, how far from its middle, which way it runs, how wide it is and what it is made of
//   tWear    one texel per 25 cm: how close the kerb is (r), a tree (g), a crossing or bus stop (b), a drain (a)
// They are drawn again every 24 m or so, which costs well under a millisecond, and the shaders in shade.js read them.
import * as THREE from 'three';
import { hash, U } from '../data.js';
import { district } from './where.js'; import { BCN } from '../city.js';
import { carve } from './panot-gaudi.js';

export const SN = 1024, SM = .5, WN = 1024, WM = .25, REACH = 9, REACH_GRACIA = 14, KR = 2.5, FIELD = 4.5; // sizes; how far a street's own paving reaches; how far a kerb is felt
/** Uniforms shared by the road, the pavements, the kerbs, the paint, the decals and the water. */
export const R = { tStreet: { value: null }, tWear: { value: null }, uAt: { value: new THREE.Vector2(1e6, 1e6) }, tStone: { value: null }, tStoneN: { value: null }, tN: { value: null }, uFine: { value: 1 }, tPrev: { value: null }, tPrevD: { value: null }, uPV: { value: new THREE.Matrix4() }, uLens: { value: new THREE.Vector3(0, .1, 9000) }, uTime: U.uTime, uWet: U.uWet, uPavingWet: U.uPavingWet, uNight: U.uNight };
/** What lies underfoot. stone: big slabs of a square; panot: the 20 cm cement tile; hex: Gaudi's tile of Passeig de Gracia; plank: granite in courses, as in the old town; wave: the Rambla; slab: pressed concrete. At most 8 kinds of paving and 4 of road fit into the packed number below. */
export const PAVE = { stone: 0, panot: 1, hex: 2, tar: 3, plank: 4, sett: 5, wave: 6, slab: 7 }, ROAD = { tar: 0, sett: 1, slab: 2, brick: 3 };

const OLD = new Set(['gotic', 'raval', 'born']), GRID = new Set(['eixample_dreta', 'eixample_esquerra', 'passeig', 'santantoni', 'sagrada', 'fortpienc']), NEW = new Set(['portvell', 'vilaolimpica', 'glories']);
const RAMBLA = /^(La )?Rambla( de Canaletes| dels? Estudis| de Sant Josep| de les Flors| dels Caputxins| de Santa M[oò]nica)?$|^Les Rambles$/i, GRACIA = /^Passeig de Gr[aà]cia(?: \(lateral .+\))?$/i, DIAGONAL = /^Avinguda Diagonal(?: \(lateral .+\))?$/i, FLAGGED = /Portal de l'[AÀ]ngel|Carrer (de |del |dels |d')?(Ferran|Bisbe|Portaferrissa|Montcada|Argenteria|Pi|Petritxol|Princesa|Jaume I|Avinyó|Boqueria|Llibreteria|Canuda|Santa Anna|Cucurulla)$|Passeig del Born/i;
export const PANOT_TONE = { flower: 0, four: 14, rings: 24, nine: 28, diagonal: 31 };

function panotTone(name, x, grid, choice, g) {
  if (DIAGONAL.test(name) && x > -2110 && x < -865) return PANOT_TONE.diagonal;
  if (name === 'Carrer de Fontanella') return PANOT_TONE.flower;
  const { four, rings, nine, diagonal } = PANOT_TONE;
  if (choice < (grid ? .68 : .29)) return Math.floor(g * four);
  if (choice < .91) return four + Math.floor(g * (rings - four));
  if (choice < .98) return rings + Math.floor(g * (nine - rings));
  return nine + Math.floor(g * (diagonal - nine));
}

export function styles(S, flush) {
  const n = S.n, out = { pave: new Uint8Array(n), road: new Uint8Array(n), tone: new Uint8Array(n), district: new Array(n) };
  for (let e = 0; e < n; e++) {
    const o = S.at(e, S.len[e] / 2), nm = S.names[S.name[e] - 1] || '', id = S.name[e] || 5000 + e, h = hash(id, 311), g = hash(id, 312), rank = S.rank[e], w = S.w[e], d = out.district[e] = district(o.x, o.z), lane = rank > 3 && w < 7.6;
    let pave = PAVE.panot, road = ROAD.tar;
    if (RAMBLA.test(nm)) pave = PAVE.wave; else if (GRACIA.test(nm)) pave = PAVE.hex;
    else if (nm === 'Carrer de Fontanella') pave = PAVE.panot;
    else if (FLAGGED.test(nm)) { pave = PAVE.plank; road = ROAD.slab; }
    else if (!BCN && nm === 'Carrer de la Cort') { pave = PAVE.plank; road = ROAD.brick; } // Vilafranca: red brick between granite, as on the Cadastre's photographs
    else if (OLD.has(d)) { if (lane) { pave = h < .12 ? PAVE.sett : PAVE.plank; road = h < .12 || h > .86 ? ROAD.sett : h < .72 ? ROAD.slab : ROAD.tar; } else pave = h < .45 ? PAVE.plank : PAVE.panot; }
    else if (d === 'gracia') { if (lane && h < .5) { pave = PAVE.plank; road = ROAD.slab; } }
    else if (d === 'barceloneta') { if (h < .4) pave = PAVE.slab; }
    else if (NEW.has(d)) pave = h < .6 ? PAVE.slab : PAVE.panot;
    else if (d === 'poblenou') { if (h < .22) pave = PAVE.slab; }
    else if (d === 'montjuic' || d === 'ciutadella') pave = h < .4 ? PAVE.tar : h < .7 ? PAVE.slab : PAVE.panot;
    out.pave[e] = pave; out.road[e] = rank === 6 && !flush[e] ? ROAD.tar : road;
    const grid = GRID.has(d), choice = hash(id, 314);
    out.tone[e] = pave === PAVE.panot ? panotTone(nm, o.x, grid, choice, g) : Math.floor(g * (grid && choice < .7 ? 22 : 32));
  } return out;
}

const topDown = 'gl_Position = vec4((w - uAt) / uHalf, z, 1.);';
export class RoadMap {
  constructor(renderer, streets, style, extra) {
    this.r = renderer; this.s = streets; this.style = style; this.extra = extra; this.T = streets.g.tile; this.at = [1e9, 1e9];
    const S = streets, n = S.segs.length, e0 = this.e0 = new Float32Array(n), e1 = this.e1 = new Float32Array(n), kind = this.kind = new Uint8Array(n); // at a bend both halves run on until they meet
    for (let i = 0; i < n; i++) { const a = S.segs[i], b = S.segs[i + 1]; if (!i || S.segs[i - 1][0] !== a[0]) kind[i] |= 1; if (!b || b[0] !== a[0]) { kind[i] |= 2; continue; } const ax = (a[3] - a[1]) / a[5], az = (a[4] - a[2]) / a[5], bx = (b[3] - b[1]) / b[5], bz = (b[4] - b[2]) / b[5], t = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) / 2, k = Math.min(5, Math.tan(Math.min(1.2, t)) * (S.w[a[0]] / 2 + REACH)) + .02; e1[i] = k; e0[i + 1] = k; }
    this.seen = new Uint32Array(n); this.tick = 0; this.cam = new THREE.Camera();
    const rt = (N, type, filter, depthBuffer) => new THREE.WebGLRenderTarget(N, N, { type, minFilter: filter, magFilter: filter, generateMipmaps: false, depthBuffer }); this.a = rt(SN, THREE.FloatType, THREE.NearestFilter, true); this.b = rt(WN, THREE.UnsignedByteType, THREE.LinearFilter, false);
    const ig = (verts, size, idx, max, names) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute(size === 4 ? 'aQ' : 'position', new THREE.BufferAttribute(new Float32Array(verts), size)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); for (const k of names) { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0; return g; };
    // streets: two halves of road, and the paving on either side. Where two streets overlap the nearer kerb wins, through the depth buffer
    const v = [], ix = []; for (const [a0, b0, a1, b1] of [[-1, -1, -1, 0], [-1, 0, 0, 0], [0, 0, 1, 0], [1, 0, 1, 1]]) { const o = v.length / 4, f = b0 || b1 ? 0 : 1; v.push(a0, b0, 0, f, a1, b1, 0, f, a1, b1, 1, f, a0, b0, 1, f); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    this.max = 6000; this.g = ig(v, 4, ix, this.max, ['aA', 'aB', 'aC']); this.g.setAttribute('aD', new THREE.InstancedBufferAttribute(new Float32Array(this.max), 1).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.ShaderMaterial({ depthTest: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.NoBlending, uniforms: { uAt: R.uAt, uHalf: { value: SN * SM / 2 } }, vertexShader: `attribute vec4 aQ, aA, aB, aC; attribute float aD; uniform vec2 uAt; uniform float uHalf; varying vec2 vS; flat varying vec2 vI;
      void main() { float pave = mod(floor(aC.z / 8192.), 8.), lat = aQ.x * aB.z + aQ.y * (pave > 1.5 && pave < 2.5 ? ${REACH_GRACIA.toFixed(1)} : ${REACH.toFixed(1)}) * step(aC.w, 1.5), al = mix(-aC.x, aB.x + aC.y, aQ.z); vec2 w = aA.xy + aA.zw * al + vec2(-aA.w, aA.z) * lat; float over = max(-al, al - aB.x), key = aC.w > .5 ? 1. + max(abs(lat) - aB.z, 0.) + 1.2 * max(over, 0.) : aQ.w > .5 ? aB.w + abs(lat) / aB.z : abs(lat) - aB.z;
        vS = vec2(aB.y + al, lat); vI = vec2(aD, aC.z); if (aC.w > 1.5) key = aB.w; float z = (key + 22.) / 22. - 1.; ${topDown} }`,
      fragmentShader: 'varying vec2 vS; flat varying vec2 vI; void main() { gl_FragColor = vec4(vS, vI); }' });
    // kerbs, trees, crossings and drains: all of them capsules, the nearest one wins
    this.kmax = 30000; this.k = ig([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3, [0, 1, 2, 0, 2, 3], this.kmax, ['aA', 'aB']);
    this.km = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uAt: R.uAt, uHalf: { value: WN * WM / 2 } },
      vertexShader: `attribute vec4 aA, aB; uniform vec2 uAt; uniform float uHalf; varying vec2 vW; flat varying vec4 vA, vB; void main() { vec2 d = aA.zw - aA.xy; float L = length(d), z = 0.; d = L > 1e-4 ? d / L : vec2(1., 0.); vec2 w = (aA.xy + aA.zw) * .5 + d * position.x * (L * .5 + aB.x) + vec2(-d.y, d.x) * position.y * aB.x; vW = w; vA = aA; vB = aB; ${topDown} }`,
      fragmentShader: 'varying vec2 vW; flat varying vec4 vA, vB; void main() { vec2 d = vA.zw - vA.xy, p = vW - vA.xy; float t = clamp(dot(p, d) / max(dot(d, d), 1e-6), 0., 1.), k = clamp(1. - length(p - d * t) / vB.x, 0., 1.) * vB.z; gl_FragColor = vec4(equal(vec4(vB.y), vec4(0., 1., 2., 3.))) * k; }' });
    this.sa = new THREE.Scene(); this.sb = new THREE.Scene(); for (const [s, g, m] of [[this.sa, this.g, this.m], [this.sb, this.k, this.km]]) { const q = new THREE.Mesh(g, m); q.frustumCulled = false; s.add(q); } R.tStreet.value = this.a.texture; R.tWear.value = this.b.texture;
  }
  update(x, z) { if (Math.hypot(x - this.at[0], z - this.at[1]) < 24) return false; this.at = [x, z]; this.draw(Math.round(x / 8) * 8, Math.round(z / 8) * 8); return true; }
  draw(x, z) {
    const S = this.s, { pave, road, tone } = this.style, A = this.g.attributes.aA.array, B = this.g.attributes.aB.array, C = this.g.attributes.aC.array, D = this.g.attributes.aD.array, H = SN * SM / 2, seen = this.seen, tk = ++this.tick, max = this.max; let n = 0;
    for (const i of S.grid.near(x, z, H + 12)) { if (seen[i] === tk || n > max - 4) continue; seen[i] = tk; const [e, x1, z1, x2, z2, L, s] = S.segs[i], dx = (x2 - x1) / L, dz = (z2 - z1) / L, hw = S.w[e] / 2, rank = BCN ? S.rank[e] : Math.min(7, S.rank[e]); // three bits: an 8, a street for walkers only, spills into its direction. Barcelona keeps the look it has
      if (pave[e] === PAVE.hex) carve();
      // everything about the street packed into one whole number below 2^24, which a float holds exactly
      const turn = Math.round(Math.atan2(dz, dx) / 6.283185307 * 1024) & 1023, put = (a, b, cap, end = 0) => { const o = n++ * 4; A[o] = x1; A[o + 1] = z1; A[o + 2] = dx; A[o + 3] = dz; D[o / 4] = cap ? turn * 16384 + Math.min(16383, Math.round(end * 10)) : dx; B[o] = L; B[o + 1] = s; B[o + 2] = hw; B[o + 3] = -20 + rank * 2; C[o] = a; C[o + 1] = b; C[o + 2] = Math.min(255, Math.round(hw * 20)) + 256 * (rank + 8 * ((dz < 0 ? 1 : 0) + 2 * (cap + 2 * (pave[e] + 8 * (road[e] + (S.one[e] ? 4 : 0) + 8 * tone[e]))))); C[o + 3] = cap; };
      put(this.e0[i], this.e1[i], 0); if (this.kind[i] & 1) put(REACH, -L, 1, s); if (this.kind[i] & 2) put(-L, REACH, 1, s + L); }
    const send = (g, names, n) => { g.instanceCount = n; for (const k of names) { const a = g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }; send(this.g, ['aA', 'aB', 'aC', 'aD'], n);
    const P = this.k.attributes.aA.array, Q = this.k.attributes.aB.array, h = WN * WM / 2 + KR, T = this.T; let m = 0; const cap = (a, b, c, d, r, ch, k = 1) => { if (m >= this.kmax || Math.min(a, c) - r > x + h || Math.max(a, c) + r < x - h || Math.min(b, d) - r > z + h || Math.max(b, d) + r < z - h) return; const o = m++ * 4; P[o] = a; P[o + 1] = b; P[o + 2] = c; P[o + 3] = d; Q[o] = r; Q[o + 1] = ch; Q[o + 2] = k; };
    for (let i = Math.floor((x - h) / T); i <= Math.floor((x + h) / T); i++) for (let j = Math.floor((z - h) / T); j <= Math.floor((z + h) / T); j++) { for (const l of this.s.g.tiles.get(i + ',' + j)?.kerbs || []) { for (let k = 2; k < l.length; k += 2) cap(l[k - 2], l[k - 1], l[k], l[k + 1], KR, 0); } }
    this.extra?.(x, z, h, cap); send(this.k, ['aA', 'aB'], m); this.count = [n, m];
    R.uAt.value.set(x, z); const r = this.r, old = r.getRenderTarget(), c = r.getClearColor(this.cc ??= new THREE.Color()).clone(), al = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setClearColor(0, 0); for (const [t, s] of [[this.a, this.sa], [this.b, this.sb]]) { r.setRenderTarget(t); r.clear(); r.render(s, this.cam); } r.setClearColor(c, al); r.setRenderTarget(old); r.shadowMap.autoUpdate = sh;
  }
}
