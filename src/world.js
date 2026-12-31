// Puts the workshop's models into the city: landmarks one by one, street things in crowds, near and far versions of both.
import * as THREE from 'three';
import { levelOf, footings } from './footing.js';
import { CAT } from './models/index.js';
import { compile, single, Crowd, materials, LAZY, scans } from './kit.js';
import { U, project } from './data.js';
import { Grid } from './streets.js';
import { HIDDEN as WITHOUT } from './hidden.js'; import { CITY, BCN } from './city.js';
import { terminalPolygons } from './harbour/terminals/footprints.js';
import { shedAll } from './lean.js';
import { screen, whole } from './land.js';
import * as masons from './mason.js';
import { TIER } from './tier.js';
import { slim, pack } from './slim.js'; export { pack };
import { above, reachFrom } from './sticky.js';

const cache = new Map();
/** A finished model, near (0) or far (1). `small` merges it for crowds. */
export function model(id, detail = 0, small = true) { const k = id + detail + small; if (!cache.has(k)) cache.set(k, !CAT[id] ? Promise.resolve(null) : (!small && !detail && CAT[id].meta?.kind === 'landmark' ? masons.near(id, CAT[id].meta, materials()).then(c => c || compile(CAT[id], detail, rest)) : compile(CAT[id], detail, !small && !detail ? rest : null)).then(async c => { if (detail === 1 && !small) masons.far(id, c); if (small) return pack(c); for (const p of c.list) { if (p.slot !== 'extra') slim(p.geo); else p.geo.boundingSphere ?? p.geo.computeBoundingSphere(); if (!detail && p.geo.attributes.position.count > 20000) await rest(); } return c; }).catch(e => { if (e.message === 'later') { cache.delete(k); return 'later'; } console.error('model ' + id + ': ' + e.message); return null; })); return cache.get(k); }
/** Starts on the skyline before the map has arrived; World.build then finds the shapes ready made. */
export async function early() {
  LAZY.on = true;
  const L = landmarks(); let i = 0;
  const one = async () => { while (LAZY.on && i < L.length) { await model(L[i++].meta.id, 1, false); await rest(); } };
  await Promise.all([one(), one(), one(), one()]);
}
/** After loading: the crowds have what they need, and what is asked for later is built afresh. */
export const forget = () => cache.clear();
/** One detailed model that shares nothing with the city, for the album's own little stage. */
export async function fresh(id) { if (!CAT[id]) return null; const c = await compile(CAT[id], 0, rest); for (const p of c.list) if (p.slot !== 'extra') slim(p.geo); return c; }
export const has = id => !!CAT[id];
/** The city's own skyline: their far version stands from anywhere in the city until the near one takes over. The others go when they are too small to tell. */
const ALWAYS = new Set(['colom', 'sagrada_familia', 'torre_glories', 'hotel_w', 'hotel_arts', 'torre_mapfre', 'tibidabo_temple', 'torre_collserola', 'palau_nacional', 'castell_montjuic', 'norrsken_house', 'basilica_vilafranca']);
/** meta.city: the city whose landmark it is, Barcelona if it does not say. */
export const landmarks = () => Object.values(CAT).filter(m => m.meta?.kind === 'landmark' && m.meta.at && (m.meta.city || 'barcelona') === CITY);
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[i], [bx, bz] = P[j]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
/** The outlines of [x, z] in game metres that landmarks cover, wherever they stand: { P, x0, x1, z0, z1 }. */
export function footprints(marks) {
  const rings = (marks ?? landmarks()).flatMap(m => {
    const [x, z] = project(...m.meta.at);
    return (m.meta.covers || []).map(L => L.map(q => [q[0] + x, q[1] + z]));
  });
  if (BCN && !marks && !/[?&]film/.test(globalThis.location?.search)) rings.push(...terminalPolygons);
  return rings.map(P => {
    const X = P.map(q => q[0]), Z = P.map(q => q[1]);
    return { P, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) };
  });
}
/** Ids of the map buildings whose middle (mean of the outer ring) lies in a landmark's `covers`: outlines of [x, z] in metres from its meta.at. */
export function covered(pack, marks) {
  const areas = footprints(marks), out = [];
  if (!areas.length) return out; const ring = pack.lines('ring'), rings = pack.get('rings'), n = pack.get('h').length;
  for (let i = 0; i < n; i++) { const p = ring.of(rings[i]), k = p.length / 2; let x = 0, z = 0; for (let j = 0; j < k; j++) { x += p[j * 2]; z += p[j * 2 + 1]; } x /= k; z /= k; if (areas.some(a => x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1 && inside(a.P, x, z))) out.push(i); }
  return out;
}
/** Map buildings that a model stands in for: their walls still stop the bike, but they are not drawn. Without the buildings' pack only the listed ids count, not the outlines. */
export function replaced(pack) {
  const openYards = !BCN || /[?&]film/.test(globalThis.location?.search) ? [] : [95813, 95921], HIDDEN = BCN ? WITHOUT : []; // numbers of Barcelona's map
  const hidden = new Set([...HIDDEN, ...openYards, ...landmarks().flatMap(m => m.meta.replaces || []), ...(pack ? covered(pack) : [])]);
  hidden.open = new Set([...HIDDEN, ...openYards, ...landmarks().flatMap(m => m.meta.open || [])]);
  return hidden;
}

/** Copies of one model, standing at fixed places (list) or moved every frame (live). Items: {x, y, z, yaw (compass, radians), scale, color, state, phase, gone}. */
export class Fleet {
  constructor(scene, id, list, o = {}) { this.id = id; this.o = { near: 40, far: 320, maxNear: 40, maxFar: 600, ...o }; this.scene = scene; this.list = list; if (!this.o.live) this.regrid(); }
  /** Copies that stand still come and go with their cell. */
  join(L) { for (const q of L) this.grid.add(q, q.x, q.z, q.x, q.z); this.dirty = true; }
  leave(L) { for (const q of L) this.grid.take(q, q.x, q.z, q.x, q.z); this.dirty = true; }
  regrid() { this.grid = new Grid(48); for (const q of this.list) this.grid.add(q, q.x, q.z, q.x, q.z); }
  async load() { const [a, b] = await Promise.all([model(this.id, 0), model(this.id, 1)]); if (!a || a === 'later') return null; this.a = new Crowd(this.scene, a, this.o.maxNear); this.b = this.o.maxFar ? new Crowd(this.scene, b && b !== 'later' ? b : a, this.o.maxFar) : null; if (this.o.shadow === false) for (const m of this.a.meshes) m.castShadow = false; if (this.b && this.o.farShadow === false) for (const m of this.b.meshes) m.castShadow = false; this.moving = !!a.animate; this.moves = !!b?.animate; return this; }
  place(x, z, rise = 0, detail = 1) {
    const { near, far, maxNear, maxFar, live } = this.o, n = [], f = [];
    const close = reachFrom(near * detail, rise);
    for (const q of live ? this.list : this.grid.near(x, z, far)) { if (q.gone) continue; const d = q.d = Math.hypot(q.x - x, q.z - z); if (d < close) n.push(q); else if (d < far) f.push(q); }
    if (n.length > maxNear) { n.sort((p, q) => p.d - q.d); f.push(...n.splice(maxNear)); } if (f.length > maxFar) { f.sort((p, q) => p.d - q.d); f.length = maxFar; } this.a.items = n; this.b && (this.b.items = f);
    if (!live && screen.ask && this.a.c.meta.kind === 'street' && !this.a.c.meta.place?.moves) { this.a.placed = n; if (this.b) this.b.placed = f; }
  }
  draw(t) { this.a.pose(t, true); this.b?.pose(t, true); }
  tick(t) { if (this.moving && this.a.items.length) this.a.pose(t, true); }
}

export class World {
  constructor(scene, streets) { this.scene = scene; this.s = streets; this.marks = []; this.fleets = []; this.last = null; this.busy = false; materials(); }
  /** The skyline: the far version of every landmark, one batch per material. Scanned buildings wait until you ride near. */
  async build(say) {
    const L = landmarks(), slots = new Map(); let i = 0; LAZY.on = true;
    for (const m of L) {
      const [x, z] = project(...m.meta.at), c = await model(m.meta.id, 1, false); i++; const y = levelOf(m.meta), q = { id: m.meta.id, meta: m.meta, x, y, z, near: null, far: null, ids: [], r: 12, h: 12 };
      if (c && c !== 'later') { const M = new THREE.Matrix4().makeTranslation(x, y, z), box = new THREE.Box3(), rest = { ...c, list: [] }; for (const p of c.list) { p.geo.boundingBox ?? p.geo.computeBoundingBox(); if (p.joint === 'root') box.union(p.geo.boundingBox); if (p.joint === 'root' && p.slot !== 'extra') { if (!slots.has(p.slot)) slots.set(p.slot, []); slots.get(p.slot).push([p, M, q]); } else rest.list.push(p); } if (rest.list.length) { q.far = whole(single(rest)); q.far.position.set(x, y, z); fix(q.far, c); this.scene.add(q.far); { const J = new THREE.Vector3(x, y, z), B = new THREE.Box3(); q.far.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; let e = o, M = new THREE.Matrix4(); while (e && e !== q.far.parent) { e.updateMatrix(); M.premultiply(e.matrix); e = e.parent; } o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); B.copy(o.geometry.boundingBox).applyMatrix4(M).translate(J.clone().negate()); if (Number.isFinite(B.min.x)) box.union(B); }); } /* what hangs on a joint counts too: how far it is seen goes by its size */ } if (!box.isEmpty()) { const s = box.getSize(new THREE.Vector3()), e = box.getCenter(new THREE.Vector3()); q.cx = x + e.x; q.cz = z + e.z; q.r = Math.hypot(s.x, s.z) / 2; q.h = box.max.y; } }
      else q.lazy = true; q.cx ??= x; q.cz ??= z; q.reach = q.lazy ? 330 : m.meta.reach ?? Math.max(200, Math.min(620, q.r * 1.4 + q.h * 1.4)); q.sight = ALWAYS.has(q.id) ? Infinity : 420 + q.h * 28 + q.r * 5; this.marks.push(q);
      for (const ring of m.meta.solid || []) for (let j = 0; j < ring.length; j++) { const a = ring[j], b = ring[(j + 1) % ring.length]; this.s.wall(a[0] + x, a[1] + z, b[0] + x, b[1] + z); } if (i % 3 === 0) { say?.(i / L.length); await new Promise(r => setTimeout(r)); }
    } LAZY.on = false; const M = materials();
    for (const [slot, list] of slots) { let n = 0; for (const [p] of list) n += p.geo.attributes.position.count; const b = new THREE.BatchedMesh(list.length, n, 0, M[slot]); b.castShadow = !M[slot].userData.noShadow; b.receiveShadow = true; b.sortObjects = slot === 'clear' || slot === 'water'; b.userData.fixed = true; b.name = 'far:' + slot; for (const [p, at, q] of list) { const id = b.addInstance(b.addGeometry(p.geo)); b.setMatrixAt(id, at); q.ids.push([b, id]); p.geo.dispose(); } this.scene.add(b); }
    const f = footings(this.marks); if (f) this.scene.add(f);
    for (const q of this.marks) cache.delete(q.id + 1 + false); return this;
  }
  async add(id, list, o) { if (!CAT[id]) return null; const f = await new Fleet(this.scene, id, list, o).load(); if (f) this.fleets.push(f); return f; }
  show(q, on) { if (q.on === on) return; q.on = on; for (const [b, id] of q.ids) b.setVisibleAt(id, on); if (q.far) q.far.visible = on; }
  update(x, z, t, rise = 0, S = {}) {
    const high = above('landmarks', rise, 88), moved = !this.last || Math.hypot(this.last[0] - x, this.last[1] - z) > 5 || Math.abs(this.last[2] - rise) > 5; if (moved) this.last = [x, z, rise];
    for (const f of this.fleets) { if (f.o.live) continue; if (moved || f.dirty) { f.dirty = false; f.place(x, z, rise); f.draw(t); } else f.tick(t); }
    let want = null, wd = 1e9; for (const m of this.marks) {
      const d = m.d = Math.max(0, Math.hypot(m.cx - x, m.cz - z) - m.r), near = d < m.reach && (!high || m.near || m.lazy); if (near && !m.near && d < wd) { wd = d; want = m; } const use = !!m.near && near, s = S[m.id] ?? m.state?.(); if (m.near) m.near.visible = use; this.show(m, !use && d < m.sight * (1 + rise / 8));
      if (use) m.near.tick(t, s); else if (m.on && m.far) m.far.tick(t, s);
      if (m.near && d > m.reach * 2 + 120) { this.scene.remove(m.near); for (const q of m.near.meshes) { q.geometry.dispose(); } cache.delete(m.id + 0 + false); if (this.lean) scans.clear(); m.near = null; }
    }
    if (want && !this.busy) { this.busy = true; this.bring(want).then(() => setTimeout(() => this.busy = false, 90)); }
  }
  /** After a change of the level of graphics: lets the near versions of the measured houses go that were built for another tier. The far ones stand in until update() has brought the new ones. */
  retier() {
    for (const m of this.marks) {
      if (!m.near || !m.meta.tiers || m.tier === TIER.level) continue;
      this.scene.remove(m.near); for (const q of m.near.meshes) q.geometry.dispose();
      cache.delete(m.id + 0 + false); m.near = null; m.reach = m.meta.reach;
    }
  }
  /** Builds the detailed landmark, lets the graphics card prepare it in the background, and only then shows it. */
  async bring(want, curtain = false) {
    want.tier = TIER.level; const c = await model(want.id, 0, false); if (c && c !== 'later') { await rest(); const o = whole(single(c)); o.position.set(want.x, want.y, want.z); fix(o, c); if (c.animate?.length > 1) o.userData.movers = o.children.filter(q => !q.isMesh); if (this.lean) shedAll(o); await this.prepare?.(o); if (!curtain) await this.ship(o); want.near = o; o.visible = false; this.scene.add(o); if (want.lazy && want.r === 12) { const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); want.r = Math.hypot(s.x, s.z) / 2; want.h = b.max.y; } } else want.reach = -1;
  }
  /** Hands the shapes of a landmark to the graphics card a few each frame, each in the picture once with nothing in it. All at once cost up to 200 ms on the way past. */
  async ship(o) {
    const frame = () => new Promise(r => requestAnimationFrame(r)), L = o.meshes.map(m => [m, m.visible, m.frustumCulled, m.geometry.drawRange.count]); for (const m of o.meshes) m.visible = false; o.visible = true; this.scene.add(o); let n = 0, now = [];
    const done = async () => { await frame(); await frame(); for (const [m, , cull, count] of now) { m.visible = false; m.frustumCulled = cull; m.geometry.drawRange.count = count; } now = []; n = 0; };
    for (const q of L) { const m = q[0]; if (now.some(p => p[0].geometry === m.geometry)) continue; now.push(q); m.visible = true; m.frustumCulled = false; m.geometry.drawRange.count = 0; for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) n += a?.array?.byteLength || 0; if (n > 1.2e6) await done(); } await done(); for (const [m, seen] of L) m.visible = seen;
  }
  /** Everything close to a starting point, loaded before the curtain goes up. */
  async preload(x, z, n = 8, ms = 1500) { const L = this.marks.map(m => [Math.hypot(m.cx - x, m.cz - z) - m.r - m.reach, m]).filter(q => q[0] < 0 && !q[1].near).sort((a, b) => a[0] - b[0]).slice(0, n); let i = 0; const t = performance.now(), one = async () => { while (i < L.length && (i < 2 || performance.now() - t < ms)) await this.bring(L[i++][1], true); }; await Promise.all([one(), one(), one(), one()]); } // a slow computer builds the rest of them on the way
}
const rest = () => new Promise(r => setTimeout(r));
/** Works out where a landmark's pieces are; for good, if none of them ever moves. */
function fix(o, c) { o.updateMatrixWorld(true); if (c.animate) return; o.updateMatrixWorld = () => {}; o.traverse(q => { q.userData.fixed = true; }); }
