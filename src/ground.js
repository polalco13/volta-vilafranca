// Streets, pavements, parks, beaches, kerbs, the sea with its quays, and bridges. How they look close up is in src/road/.
import * as THREE from 'three';
import { U } from './data.js';
import { roadMat, paveMat, kerbMat } from './road/shade.js';
import { waterMat, surfMat, wallMat, WATER } from './road/water.js'; import { sheetOfWater } from './road/reflection.js'; import { surf, seabed } from './beach/surf.js';
import { cutRamps, Kerbs } from './road/kerb.js';
import { beach, sandMat } from './road/beach.js';
import { CELL } from './pack.js';
import { GROUND, ON_GROUND } from './cells.js';
import { square } from './far-ground.js';
import { H, lies, aloof, coarse, tile, untile, cutBeside, cutGeometry, lyingDepth } from './land.js';

import { openChannel } from './harbour/channel.js';
import { carve } from './tunnel/cut.js';
import { LANE_RAMPS } from './passeig/pavement.js';

export const KERB = .12; export { WATER };
const LAYER = [2, 6, 10, 14, 22]; // where road, paving, grass, gravel and sand begin in the row of a tile; 18 to 21 are kerbs and yellow lines

// Offsets a polyline sideways with mitred joins, writing a flat strip.
export class Strips {
  constructor() { this.p = []; this.uv = []; this.i = []; this.n = []; }
  side(pts, closed) { // unit normals per point
    const n = pts.length / 2, out = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) {
      let a = k - 1, b = k + 1; if (closed) { if (a < 0) a = n - 2; if (b > n - 1) b = 1; } else { a = Math.max(0, a); b = Math.min(n - 1, b); }
      let x1 = pts[k * 2] - pts[a * 2], z1 = pts[k * 2 + 1] - pts[a * 2 + 1], x2 = pts[b * 2] - pts[k * 2], z2 = pts[b * 2 + 1] - pts[k * 2 + 1];
      const l1 = Math.hypot(x1, z1) || 1, l2 = Math.hypot(x2, z2) || 1; x1 /= l1; z1 /= l1; x2 /= l2; z2 /= l2; if (a === k) { x1 = x2; z1 = z2; } if (b === k) { x2 = x1; z2 = z1; }
      let nx = -(z1 + z2), nz = x1 + x2; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const c = Math.max(.45, nx * -z1 + nz * x1); out[k * 2] = nx / c; out[k * 2 + 1] = nz / c;
    } return out;
  }
  // a strip from (offset o1, height y1) to (o2, y2)
  add(pts, o1, y1, o2, y2, u0 = 0) {
    const n = pts.length / 2; if (n < 2) return; const closed = Math.hypot(pts[0] - pts[n * 2 - 2], pts[1] - pts[n * 2 - 1]) < .01, N = this.side(pts, closed); let s = u0, b = this.p.length / 3;
    for (let k = 0; k < n; k++) {
      if (k) s += Math.hypot(pts[k * 2] - pts[k * 2 - 2], pts[k * 2 + 1] - pts[k * 2 - 1]);
      const x = pts[k * 2], z = pts[k * 2 + 1], nx = N[k * 2], nz = N[k * 2 + 1], w = Math.hypot(o2 - o1, y2 - y1) || 1, ny = Math.abs(o2 - o1) / w, h = (y1 - y2) / w * Math.sign(o2 - o1 || (o1 || 1)) ;
      this.p.push(x + nx * o1, y1, z + nz * o1, x + nx * o2, y2, z + nz * o2); this.uv.push(s, 0, s, 1);
      const sx = ny > .5 ? 0 : nx * Math.sign(o1 || 1), sz = ny > .5 ? 0 : nz * Math.sign(o1 || 1); this.n.push(sx, ny > .5 ? 1 : 0, sz, sx, ny > .5 ? 1 : 0, sz);
      if (k) { const q = b + k * 2; this.i.push(q - 2, q - 1, q, q, q - 1, q + 1); }
    }
  }
  quad(x, z, yaw, l, w, y = .014) { // painted rectangle centred on x, z; l along yaw
    const c = Math.cos(yaw), s = Math.sin(yaw), b = this.p.length / 3; for (const [a, d] of [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]]) { this.p.push(x + c * a - s * d, y, z + s * a + c * d); this.uv.push(a, d); this.n.push(0, 1, 0); }
    this.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.i); return cutGeometry(g); }
}

// World-space mapped material with large-scale variation, damp patches and a wet look.
export function groundMat(tex, size, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, roughness: o.rough ?? .93, metalness: 0, color: o.color ?? 0xffffff, normalScale: new THREE.Vector2(o.bump ?? 1, o.bump ?? 1), side: o.side ?? THREE.FrontSide, polygonOffset: !!o.lift, polygonOffsetFactor: -2, polygonOffsetUnits: -(o.lift || 0) }); lies(m);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uWet: U.uWet, tNoise: { value: o.noise } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <uv_vertex>', `vec4 wp0 = modelMatrix * vec4(position, 1.); vW = wp0.xz; vMapUv = vW / ${size.toFixed(1)}; vNormalMapUv = vMapUv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform float uWet; uniform sampler2D tNoise; float gPud;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec4 n1 = texture2D(tNoise, vW / 61.), n2 = texture2D(tNoise, vW / 13.);
        diffuseColor.rgb *= ${o.vary ?? '.72 + .56 * n1.r * (.6 + .8 * n2.r)'};
        ${o.frag ?? ''}
        gPud = uWet * smoothstep(.5, .62, n1.g * .6 + n2.r * .4) * ${o.puddle ?? '1.'};
        diffuseColor.rgb *= mix(1., .55, uWet) * mix(1., .72, gPud);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .42, uWet), .04, gPud);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, normalize(vNormal), gPud * .97));');
  };
  m.customProgramCacheKey = () => 'g' + size + (o.key || '') + (o.frag || '').length + (o.vary || '').length;
  return m;
}

/** The crossings of a cell with the kerbs on both sides (road/kerb.js findKerbs, worked out by tools/cells.mjs). The first head.cross of them are its own; the rest lie close beyond its rim. */
function crossOf(pack) { const X = pack.get('cross'), S = pack.get('side'), out = []; for (let i = 0; i < X.length / 5; i++) { const [x, z, a, w, kind] = X.subarray(i * 5, i * 5 + 5), side = [0, 1].map(k => { const q = S.subarray(i * 18 + k * 9, i * 18 + k * 9 + 9); return q[0] === q[0] ? { x: q[0], z: q[1], tx: q[2], tz: q[3], nx: q[4], nz: q[5], t: q[6], room: q[7], ramp: q[8] > 0 } : null; }); out.push({ x, z, a, w, kind, c: Math.cos(a), s: Math.sin(a), side, far: i >= pack.head.cross }); } return out; }

const SOIL = 8, M = CELL / SOIL, DEEP = .3; // metres a square: the grid of the land, so that the sheet lies exactly under it
/** Earth under the ground of a cell. Grass lies a finger higher than paving, and through that slit one would see the sky from a hill. Left out wherever there is water or sand. */
function* soil(c, mat) {
  const p = c.pack, off = new Uint8Array(M * M), X = c.cx * CELL, Z = c.cz * CELL, T = p.head.tile, V = p.get('v'), J = p.get('i'), low = v => Math.max(0, Math.floor(v / SOIL)), top = v => Math.min(M - 1, Math.floor(v / SOIL));
  const wet = (...t) => { const [ax, az, bx, bz, cx, cz] = t, L = [[ax, az, bx, bz], [bx, bz, cx, cz], [cx, cz, ax, az]], w = Math.sign((bx - ax) * (cz - az) - (bz - az) * (cx - ax)); for (let j = low(Math.min(az, bz, cz)); j <= top(Math.max(az, bz, cz)); j++) for (let i = low(Math.min(ax, bx, cx)); i <= top(Math.max(ax, bx, cx)); i++) if (L.every(([x, z, u, v]) => { const dx = (u - x) * w, dz = (v - z) * w; return dx * ((dx > 0 ? j + 1 : j) * SOIL - z) - dz * ((dz > 0 ? i : i + 1) * SOIL - x) >= 0; })) off[j * M + i] = 1; };
  let n = 0; for (const k of ['river', 'pond']) { const v = p.get(k + '.v'), ix = p.get(k + '.i'); for (let i = 0; i < ix.length; i += 3) { wet(...[0, 1, 2].flatMap(q => [v[ix[i + q] * 2] - X, v[ix[i + q] * 2 + 1] - Z])); if (++n % 200 === 0) yield; } }
  for (const t of p.head.tiles) { const [vo, , io, ii] = t.slice(22, 26); for (let i = io; i < io + (ii || 0); i += 3) { wet(...[0, 1, 2].flatMap(q => [(V[(vo + J[i + q]) * 2] - 2000) / 100 + t[0] * T - X, (V[(vo + J[i + q]) * 2 + 1] - 2000) / 100 + t[1] * T - Z])); if (++n % 200 === 0) yield; } }
  const pos = new Float32Array((M + 1) ** 2 * 3), nor = new Float32Array(pos.length), I = []; for (let j = 0, k = 0; j <= M; j++) for (let i = 0; i <= M; i++, k += 3) { pos[k] = i * SOIL; pos[k + 1] = -DEEP; pos[k + 2] = j * SOIL; nor[k + 1] = 1; }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) if (!off[j * M + i]) { const a = j * (M + 1) + i, e = a + M + 2; I.push(a, e, a + 1, a, e - 1, e); } if (!I.length) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); const m = new THREE.Mesh(g, mat); m.position.set(X, 0, Z); m.renderOrder = 2; m.name = 'soil'; c.earth = c.put(m);
}
/** One layer of one tile. The workers cut it: coarse now, fine when the rider comes near. -> { x, z, g: its geometry as soon as it is there, make(): its mesh, shape(tol) } */
function piece(p, n, ix, mat, x, z, size, channel) {
  const geo = c => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(c.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(c.N, 3)); if (mat.map) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c.P.length / 3 * 2), 2)); g.setIndex(new THREE.BufferAttribute(c.P.length / 3 > 65535 ? new Uint32Array(c.I) : new Uint16Array(c.I), 1)); return carve(channel ? openChannel(g, x, z) : g, x, z); };
  const q = { x, z, g: null, mesh: null, shape: tol => cutBeside(p, n, ix, x, z, tol, size, false, true).then(geo), make() { const m = new THREE.Mesh(q.g, mat); q.g = null; m.position.set(x, 0, z); m.receiveShadow = true; return m; } };
  cutBeside(p, n, Uint32Array.from(ix), x, z, coarse, size, true).then(c => { ix = c.T; q.g = geo(c); }); return q;
}

/** The ground of the whole city, cell by cell. head: of streets.json. */
export function buildGround(head, T, scene) {
  const group = new THREE.Group(); scene.add(group);
  const mats = [
    roadMat(T), paveMat(T),
    groundMat(T.grass, 2, { noise: T.noise, key: 'grass', rough: 1, puddle: '0.', vary: '.6 + .9 * n1.r' }),
    groundMat(T.gravel, 2, { noise: T.noise, key: 'gravel', rough: 1 }),
  ];
  const Y = [0, KERB, KERB + .015, KERB + .005, KERB + .005], tiles = new Map(), waters = new Set(), stones = kerbMat(), water = waterMat(T, true), breakers = surfMat(T), sea = aloof(waterMat(T, true)), pond = aloof(waterMat(T, false)), wall = wallMat(T), sand = sandMat(T), under = new THREE.MeshStandardMaterial({ color: 0x6d675c, roughness: 1, side: THREE.DoubleSide }), iron = lies(girder()), arch = lies(vault()), ballast = groundMat(T.gravel, 2, { noise: T.noise, key: 'ballast', color: 0x8b8378 }); under.down = true; lies(under); const earth = lies(new THREE.MeshLambertMaterial({ color: 0x4a4636, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 200 })); /* where the horizon's ground stands in for this one, no earth is wanted either */ earth.onBeforeCompile = s => { s.uniforms.tGround = GROUND; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = (modelMatrix * vec4(position, 1.)).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vE;' + ON_GROUND).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (!onGround(vE)) discard;'); }; earth.customProgramCacheKey = () => 'earth';
  // one speck of every material stays, hidden, so that its shader is made while loading, whatever the first cells hold
  for (const m of [...mats, stones, water, breakers, sea, pond, wall, under, sand, iron, arch, ballast, earth]) { const g = new THREE.PlaneGeometry(.01, .01), n = 4; for (const [k, s] of [['aK', 2], ['aD', 1], ['aAt', 3]]) if (k === 'aK' ? m === stones : k === 'aAt' ? m === breakers : m === sand) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s)); const o = new THREE.Mesh(g, m); o.visible = false; o.receiveShadow = true; o.name = 'seed'; group.add(o); }
  // land beyond the edge of the data, under everything
  const far = new THREE.Mesh(new THREE.PlaneGeometry(26000, 26000).rotateX(-Math.PI / 2), aloof(new THREE.MeshStandardMaterial({ color: 0x6f716c, roughness: 1 }))); far.position.y = WATER - 9; group.add(far);
  function* add(c) {
  const channel = (c.key === '1_4' || c.key === '2_4') && !/[?&]film/.test(location.search);
  const pack = c.pack, { head } = pack, V = pack.get('v'), I = pack.get('i'), cross = c.cross = crossOf(pack), ramps = new Map(), laid = [], K = pack.lines('kerb'), squares = new Map(), into = (x, z, m) => { const k = x + ',' + z; if (!squares.has(k)) squares.set(k, square(x, z, head.tile)); squares.get(k).meshes.push(m); }; // dropped kerbs, listed under every tile they touch
  for (const r of [...cross.flatMap(c => c.side), ...LANE_RAMPS]) if (r?.ramp) for (const k of new Set([[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => Math.floor((r.x + a) / head.tile) + ',' + Math.floor((r.z + b) / head.tile)))) { if (!ramps.has(k)) ramps.set(k, []); ramps.get(k).push(r); }
  for (const t of head.tiles) {
    yield; const [tx, tz] = t, rec = { tx, tz, V, I, layers: [], kerbs: [], ramps: ramps.get(tx + ',' + tz) }; for (let i = t[18]; i < t[18] + t[19]; i++) rec.kerbs.push(K.of(i));
    for (let k = 0; k < 5; k++) {
      const [vo, vn, io, ii] = t.slice(LAYER[k], LAYER[k] + 4); rec.layers.push([vo, vn, io, ii]); if (!ii || k === 4) continue; /* src/road/beach.js builds the sand */
      let p, n, ix = I.subarray(io, io + ii), y = Y[k]; const drop = k === 1 && rec.ramps;
      if (drop) { const f = new Float32Array(vn * 2); for (let i = 0; i < vn * 2; i++) f[i] = (V[vo * 2 + i] - 2000) / 100; const c = cutRamps(f, ix, drop, tx * head.tile, tz * head.tile, y); p = c.pos; n = c.nor; ix = c.idx; }
      else { p = new Float32Array(vn * 3); n = new Float32Array(vn * 3); for (let i = 0; i < vn; i++) { p[i * 3] = (V[(vo + i) * 2] - 2000) / 100; p[i * 3 + 1] = y; p[i * 3 + 2] = (V[(vo + i) * 2 + 1] - 2000) / 100; n[i * 3 + 1] = 1; } }
      const m = piece(p, n, ix, mats[k], tx * head.tile, tz * head.tile, head.tile, channel && tz === 9 && (tx === 3 || tx === 4)); laid.push(m);
    }
    tiles.set(tx + ',' + tz, rec);
  }
  // kerbstones, one shape a tile. Paint, ironwork and the rest come later, from src/road/index.js
  for (const t of head.tiles) { if (!t[19]) continue; const k = new Kerbs(), r = ramps.get(t[0] + ',' + t[1]) || []; for (let i = t[18]; i < t[18] + t[19]; i++) k.add(K.of(i), r); yield; const edge = k.mesh(stones, KERB); if (channel) openChannel(edge.geometry); into(t[0] * head.tile, t[1] * head.tile, c.put(edge)); yield; }
  const put = (S, mat, order = 1) => { if (!S.i.length) return; const m = new THREE.Mesh(S.geo(), mat); m.receiveShadow = true; m.renderOrder = order; return c.put(m); };
  // water, bridges, embankment
  const raw = (k, y, mat, shadow) => { const v = pack.get(k + '.v'), n = v.length / 2; if (!n) return; const p = new Float32Array(n * 3), nn = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = v[i * 2]; p[i * 3 + 1] = y; p[i * 3 + 2] = v[i * 2 + 1]; nn[i * 3 + 1] = mat.down ? -1 : 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(pack.get(k + '.i')), 1)); if (channel && k === 'bridge') openChannel(g); const flat = k === 'pond' ? level(g) : cutGeometry(g), m = new THREE.Mesh(g, mat); m.receiveShadow = !!shadow; if (k === 'pond' || k === 'river') { m.renderOrder = 1; /* after the quays and hulls that hide it */ m.userData.sheets = k === 'pond' ? flat : [sheetOfWater(WATER, trianglesOf(pack.get('river.i'), v))]; waters.add(m); (c.waters ??= []).push(m); } return c.put(m); };
  raw('river', WATER, water, true); yield; raw('pond', -.45, pond, true); yield;
  // the water lies on the right of every bank line. A quay is a stone edge one can look over; a beach (bankkind 1) has none
  const E = new Strips(), B = pack.lines('bank'), sandy = pack.get('bankkind'); for (let i = 0; i < B.n; i++) { const l = B.of(i); if (sandy[i]) continue; E.add(l, 0, KERB + .03, 0, WATER - 1); E.add(l, -.5, KERB + .03, 0, KERB + .03); }
  const P = pack.lines('parapet'); for (let i = 0; i < P.n; i++) { const l = P.of(i); if (channel && l[0] > 860 && l[0] < 1040 && l[1] > 2400 && l[1] < 2500) continue; for (const o of [.16, -.16]) E.add(l, o, 1.08, o, -1.5); E.add(l, -.22, 1.08, .22, 1.08); E.add(l, .22, 1.08, .22, .96); E.add(l, -.22, 1.08, -.22, .96); }
  const PE = pack.lines('pondedge'); for (let i = 0; i < PE.n; i++) { const l = PE.of(i); E.add(l, 0, KERB, 0, -3); }
  yield; const casts = m => { if (m) { m.castShadow = true; m.customDepthMaterial = lyingDepth(); } };
  casts(put(E, wall, 0)); yield; raw('bridge', -1.5, under); yield;
  // railway viaducts
  const RS = new Strips(), R = pack.lines('railedge'); for (let i = 0; i < R.n; i++) { const l = R.of(i); RS.add(l, 0, 7.9, 0, 5.4); RS.add(l, -.12, 7.9, .12, 7.9); }
  casts(put(RS, iron, 0)); yield; raw('rail', 5.45, arch); yield; casts(raw('rail', 6.9, ballast, true)); yield;
  if (c.sand) { beach(c.sand, sand, c.put); c.sand = null; } yield; if (c.surf) { surf(c.surf, breakers, m => { if (m.userData.sheets) { waters.add(m); (c.waters ??= []).push(m); } return c.put(m); }); c.surf = null; } yield; yield* soil(c, earth);
  while (laid.some(q => !q.mesh)) { for (const q of laid) if (q.g && !q.mesh) { q.mesh = c.put(q.make()); into(q.x, q.z, q.mesh); yield; } if (laid.some(q => !q.mesh)) yield 'wait'; } c.laid = laid; c.squares = [...squares.values()];
  }
  return { group, stones, tiles, mats, waters, flat: [...mats, stones, ballast, earth, seabed], tile: head.tile, bounds: head.bounds, water, sea, pond, level: WATER, keepIn: keeper(head), add, shown(c) { for (const q of c.laid) tile(q.mesh, q.x, q.z, head.tile, q.shape); }, *remove(c) { for (const m of c.waters || []) waters.delete(m); c.waters = null; for (const [tx, tz] of c.pack.head.tiles) tiles.delete(tx + ',' + tz); for (const q of c.laid || []) untile(q.mesh); c.laid = c.squares = c.earth = null; }, update(dt) { this.road?.update(dt); } };
}

/** The corners of a shape's triangles on the map, one after the other. */
const trianglesOf = (index, v) => Float32Array.from({ length: index.length * 2 }, (_, i) => v[index[i >> 1] * 2 + (i & 1)]);
/** Water is level: each pond lies at the height of its lowest bank. Answers with the ponds as sheets of water for the mirror. */
function level(g) {
  const P = g.attributes.position, I = g.index.array, up = Int32Array.from({ length: P.count }, (_, i) => i), at = new Map(), of = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, low = new Map(); for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 50) + ',' + Math.round(P.getZ(i) * 50); if (at.has(k)) up[i] = at.get(k); else at.set(k, i); }
  for (let i = 0; i < I.length; i += 3) { const a = of(I[i]); up[of(I[i + 1])] = a; up[of(I[i + 2])] = of(a); } for (let i = 0; i < P.count; i++) { const r = of(i); low.set(r, Math.min(low.get(r) ?? 1e9, H(P.getX(i), P.getZ(i)))); } for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + low.get(of(i)));
  const ponds = new Map(); for (const i of I) { const r = of(i); if (!ponds.has(r)) ponds.set(r, []); ponds.get(r).push(P.getX(i), P.getZ(i)); } return [...ponds].map(([r, tris]) => sheetOfWater(P.getY(r), Float32Array.from(tris)));
}
/** Plate girders of a railway bridge: stiffeners, flanges and rivets, streaked with rust. uv.x runs along in metres. */
function girder() {
  const m = new THREE.MeshStandardMaterial({ color: 0x4d5a57, roughness: .62, metalness: .25, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <project_vertex>', '#include <project_vertex>\nvG = vec3(uv.x, position.y, position.x + position.z);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; float gh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }').replace('#include <color_fragment>', `#include <color_fragment>
    float gp = fwidth(vG.x) + 1e-4, u = abs(fract(vG.x / 1.6) - .5) * 1.6, rib = smoothstep(.72 - gp, .74 + gp, u), y = vG.y, fl = max(step(7.72, y), step(y, 5.58)); float shade = smoothstep(.5, .72, u) * (1. - rib);
    vec2 rv = vec2(fract(vG.x / .16) - .5, fract(y / .16) - .5) * .16; float near = smoothstep(.02, .006, gp), riv = smoothstep(.026, .016, length(rv)) * max(rib, fl) * near; float n = gh(floor(vec2(vG.x * 3., 0.))), run = smoothstep(.72, 1., n) * smoothstep(5.4, 7.7, y);
    diffuseColor.rgb *= 1. - .3 * shade + .16 * rib + .2 * fl + .3 * riv; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .075, .035), run * .5 + .14 * gh(floor(vG.xy * 2.)));`); };
  m.customProgramCacheKey = () => 'girder'; return m;
}
/** The underside: soot-dark brick jack arches between steel cross girders. */
function vault() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, side: THREE.DoubleSide }); m.down = true;
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vV;').replace('#include <project_vertex>', '#include <project_vertex>\nvV = vec2(position.x * .82 + position.z * .57, position.z * .82 - position.x * .57);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vV; float vh(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }').replace('#include <color_fragment>', `#include <color_fragment>
    float w = 2.4, a = fract(vV.x / w) - .5, g = smoothstep(.43, .44, abs(a)), px = fwidth(vV.x) + fwidth(vV.y), fade = smoothstep(.09, .02, px); vec2 b = vec2(vV.y / .225, vV.x / .075); b.x += .5 * mod(floor(b.y), 2.); vec2 f = fract(b), id = floor(b); float mort = max(step(f.x, .06), step(f.y, .16)) * fade; vec3 brick = mix(vec3(.17, .115, .075), vec3(.105, .07, .05), vh(id) * fade + .5 * (1. - fade)); brick = mix(brick, vec3(.19, .17, .145), mort * .7);
    brick *= .3 + .42 * cos(a * 3.1416); vec3 steel = vec3(.075, .09, .088) * (1. + .25 * step(.47, abs(a))); diffuseColor.rgb = mix(brick, steel, g);`); };
  m.customProgramCacheKey = () => 'vault'; return m;
}
/** Holds the rider 6 m inside the outline of the ride area, which need not be a rectangle. */
function keeper(head) {
  const A = head.area; if (!A) return () => {}; const n = A.length;
  return p => {
    let c = false, b = 1e9, bx = 0, bz = 0, nx = 0, nz = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) { const [x0, z0] = A[j], [x1, z1] = A[i], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((p.x - x0) * dx + (p.z - z0) * dz) / L / L)), x = x0 + dx * t, z = z0 + dz * t, d = Math.hypot(p.x - x, p.z - z); if (d < b) { b = d; bx = x; bz = z; nx = -dz / L; nz = dx / L; } if (z1 > p.z !== z0 > p.z && p.x < (x0 - x1) * (p.z - z1) / (z0 - z1) + x1) c = !c; }
    if (c && b >= 6) return; const s = keeper.side ??= Math.sign(A.reduce((q, [x, z], i) => { const [u, w] = A[(i + 1) % n]; return q + x * w - u * z; }, 0)) || 1; p.x = bx + nx * s * 6; p.z = bz + nz * s * 6;
  };
}
