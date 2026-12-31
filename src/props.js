// Everything that stands on the pavement: lamps, seats, stops, stairs to the metro, trees, and the hire docks.
import { isOpen } from './tunnel/cut.js';
import { doors, doorsReady, inCell, stand, BUILT } from './transit/doors.js';
import * as THREE from 'three';
import { U, hash, project } from './data.js';
import { Greenery } from './green/index.js'; import { treesOf } from './green/measured.js';
import { Grid, greenGroup, lightState } from './streets.js';
import { KERB } from './ground.js';
import { CAT } from './models/index.js';
import { Still, VIEW } from './still.js';
import { Parking } from './parking.js';
import { Clutter, KINDS, notices } from './clutter/index.js';
import { weather } from './clutter/age.js';
import { district } from './district.js';
import { squeeze, loosen } from './pack.js';
import { H } from './land.js';
import { above } from './sticky.js';
import { Racks } from './hire/racks.js'; import { Live } from './hire/live.js'; import { BRANDS, SHARED } from './hire/brands.js';
import { fillings, fill } from './bicing-live.js';
import { BCN } from './city.js';
import { CANDELABRUM, LANTERN } from './passeig/survey.js';
import { isLaid } from './passeig/pavement.js';
const Q = Math.PI / 2, face = o => o.yaw + Q; // the map's angles point at the road; models look along -z

// id: [how near the full model shows, how far the light one does, how many; width of the obstacle]
const STREET = {
  street_lamp: [{ near: 30, far: 330, maxNear: 60, maxFar: 1400, farShadow: false }, .12],
  park_bench: [{ near: 24, far: 190, maxFar: 260 }],
  bollard: [{ near: 20, far: 170, maxNear: 60, maxFar: 700, farShadow: false }, .1],
  litter_bin: [{ near: 20, far: 160 }, .24],
  traffic_light: [{ near: 34, far: 300 }, .1],
  bus_stop: [{ near: 36, far: 300 }],
  tube_entrance: [{ near: 40, far: 380 }],
  tube_door: [{ near: 40, far: 300 }],
  tube_house: [{ near: 40, far: 380 }],
  road_works: [{ near: 50, far: 260 }, 1.5],
  bicing_dock: [{ near: 26, far: 190, maxNear: 60, maxFar: 700, farShadow: false }],
  bicing_bike: [{ near: 13, far: 190, maxNear: 26, maxFar: 420 }],
  bicing_totem: [{ near: 40, far: 300 }, .3],
};

// The lists keep the names roads, people and trees know them by; this is what is drawn for each: [model, places].
const OLD_TOWN = new Set(['gotic', 'raval', 'born', 'barceloneta']), oldTown = o => OLD_TOWN.has(district(o.x, o.z)), split = (L, f, a, b) => [[a, L.filter(f)], [b, L.filter(o => !f(o))]];
const DRAWN = { traffic_light: 'semafor', bus_stop: 'parada_bus', tube_entrance: 'metro_entrada', tube_door: 'metro_porta', tube_house: 'metro_caseta', litter_bin: 'paperera', bollard: 'pilona' };
const EARS = ['tube_entrance', 'park_bench', 'terrassa', 'terrassa_petita'], modelsOf = id => id === 'street_lamp' ? ['fanal_antic', 'fanal_eixample', ...BCN ? ['fanal_gracia'] : []] : id === 'park_bench' ? ['cadira', 'banc_fusta', ...BCN ? ['banc_liviano'] : []] : id === 'litter_bin' ? ['paperera', ...BCN ? ['paperera_passeig'] : []] : [DRAWN[id] || id];
const drawn = (id, L) => id === 'street_lamp' ? [...split(L.filter(o => o.v !== LANTERN), o => o.v ? o.v === CANDELABRUM : oldTown(o) || CAT.placa_francesc_macia.onIsland(o.x, o.z), 'fanal_antic', 'fanal_eixample'), ['fanal_gracia', L.filter(o => o.v === LANTERN)]] : id === 'park_bench' ? [...split(L.filter(o => !isLaid(o.x, o.z)), o => hash(o.x * 10 | 0, o.z * 10 | 0) < .16, 'cadira', 'banc_fusta'), ['banc_liviano', L.filter(o => isLaid(o.x, o.z))]] : id === 'litter_bin' ? split(L, o => isLaid(o.x, o.z), 'paperera_passeig', 'paperera') : [[DRAWN[id] || id, L]];
// nothing that has stood in a pavement for twenty years is quite upright: radians, and how many are far worse
const LEAN = { street_lamp: [.009, .04], park_bench: [.008], bollard: [.03, .1], litter_bin: [.018, .06], traffic_light: [.01, .05], bus_stop: [.005] };
const lean = (id, L) => { const [a, bad = 0] = LEAN[id] || []; if (a) L.forEach((o, i) => { const g = k => hash(i, k) + hash(i, k + 1) - 1, w = a * (hash(i, 77) < bad ? 3.2 : 1); o.pitch = g(70) * w * 1.6; o.roll = g(73) * w * 1.6; }); };

const BREAKABLE = new Set(['aparcabicis', 'patinet', 'parquimetre', 'carregador', 'armari', 'bustia', 'font_ferro', 'banc_fanal', 'escultura_columna', 'tanca_obra', 'terrassa', 'terrassa_petita']);

/** Without what would hang over the ramp of a tunnel. */
const clear = list => list.some(o => isOpen(o.x, o.z)) ? list.filter(o => !isOpen(o.x, o.z)) : list;
export class Props {
  /** sp: streets.json. The docks are known for the whole city from the start, their bikes only where the window is. */
  constructor(sp, scene, T, streets, world) {
    this.shared = new Live(); this.kinds = sp.head.kinds; this.names = sp.head.names; this.scene = scene; this.s = streets; this.w = world; this.last = null; this.docks = []; const D = sp.get('docks'), id = sp.get('dockid'); this.dockBy = new Map(); for (let i = 0; i < id.length; i++) { const d = { ...this.point(D, i, id[i]), slots: [] }; this.docks.push(d); this.dockBy.set(d.id, d); }
    // a dock deep inside a plaza is moved to the kerb of the nearest street
    for (const d of this.docks) { const g = streets.nearest(d.x, d.z, 140, 6); if (g && Math.hypot(g.x - d.x, g.z - d.z) > 34) { const l = Math.hypot(g.x - d.x, g.z - d.z), k = streets.w[g.e] / 2 + 2.2, dx = (d.x - g.x) / l, dz = (d.z - g.z) / l; d.x = g.x + dx * k; d.z = g.z + dz * k; d.raw = Math.atan2(g.dz, g.dx); } d.road = streets.nearest(d.x, d.z, 40); }
    this.T = T; this.jobs = []; this.crowds = new Map(); this.trees = new Grid(24); this.vents = new Grid(48); this.L = { things: {} }; // L: the few lists that the ears and the thieves go through
    // lamps at the heads of traffic lights, one shared phase per compass direction
    const m = this.lights = new THREE.InstancedMesh(new THREE.SphereGeometry(.088, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), 1800); m.count = 0; m.frustumCulled = false; scene.add(m); this.sigGrid = new Grid(48);
    this.pools = Array.from({ length: 6 }, () => { const l = new THREE.PointLight(0xffc67e, 0, 17, 1.6); scene.add(l); return l; }); this.lampGrid = new Grid(48); this.phase = ''; m.onBeforeRender = (r, s, cam) => cam.getWorldDirection(VIEW.d);
  }
  /** Asks how full the stations are now. The answer counts for the cells that come after it, so that no bike appears or goes while one looks. */
  async live() { this.full = await fillings(this.docks); return this.full.size; }
  point(P, i, id) { const [, x, z, yaw, name, v] = P.subarray(i * 6, i * 6 + 6); return { x, y: KERB, z, raw: yaw, yaw: yaw + Q, name: name ? this.names[name - 1] : '', v, id, state: {} }; }
  /** Works out where everything stands in a cell. Slow, so tools/bake.mjs runs it once and the game loads the answer. X: the lists of extras.json, edges: the streets of the cell. */
  layout({ K }, X, edges) {
    const out = {}, { s: S } = this;
    const at = (x, z, yaw, o = {}) => ({ x, y: KERB, z, yaw, state: {}, ...o }), once = r => { const g = new Grid(20); return o => { for (const q of g.near(o.x, o.z, r)) if (Math.hypot(q.x - o.x, q.z - o.z) < r) return false; g.add(o, o.x, o.z, o.x, o.z); return true; }; }, free = once(2.2), paved = (x, z) => S.surface(x, z) >= 1 && !S.resolve({ x, z }, .5);
    out.street_lamp = K.lamp; out.park_bench = K.bench.filter(o => S.surface(o.x, o.z) !== 0); out.bollard = K.bollard; out.litter_bin = K.bin; out.traffic_light = K.signal;
    const stops = [...K.busstop, ...X.parada.map(q => at(...project(q[0], q[1]), 0))].filter(once(9)); for (const o of stops) { const r = S.nearest(o.x, o.z, 30, 6); if (r) { const d = Math.max(r.d, S.w[r.e] / 2 + 1.9), nx = (o.x - r.x) / (r.d || 1), nz = (o.z - r.z) / (r.d || 1); o.x = r.x + nx * d; o.z = r.z + nz * d; o.yaw = Math.atan2(-nx, nz); } o.gone = !!S.resolve({ x: o.x, z: o.z }, .9); free(o); } out.bus_stop = stops.filter(o => !o.gone); out.tube_entrance = K.tube.filter(once(7)).filter(o => S.surface(o.x, o.z) !== 0 && !S.resolve({ x: o.x, z: o.z }, 1));
    const rw = []; for (const e of edges) { if (hash(e, 211) > 1 / 211 || S.rank[e] > 5 || S.len[e] < 40) continue; const o = S.at(e, S.len[e] / 2), d = S.w[e] / 2 + 2, x = o.x - o.dz * d, z = o.z + o.dx * d; if ([[0, 0], [2, 0], [-2, 0], [0, 1.2], [0, -1.2]].every(([a, b]) => paved(x + o.dx * a - o.dz * b, z + o.dz * a + o.dx * b)) && free({ x, z })) rw.push(at(x, z, Math.atan2(o.dz, o.dx))); } out.road_works = rw;
    out.docks = K.dock.map(d => this.stand(d));
    return out;
  }
  /** A hire dock: a row of docking points, most of them holding a bike. */
  stand(d) { const S = this.s; const n = Math.min(30, Math.max(8, d.v || 18)), c = Math.cos(d.raw), s = Math.sin(d.raw), near = S.nearest(d.x, d.z, 40), sd = near ? Math.sign((d.x - near.x) * -s + (d.z - near.z) * c) || 1 : 1, nose = d.raw + sd * Q, L = []; for (let i = 0; i < n; i++) { const a = (i - n / 2) * .78, x = d.x + c * a, z = d.z + s * a; if (S.surface(x, z) >= 1 && !S.resolve({ x, z }, .5)) L.push([x, z]); } if (!L.length) L.push([d.x, d.z]); const tx = d.x + c * (n / 2 + .8) * .78, tz = d.z + s * (n / 2 + .8) * .78; return { yaw: nose + Q, slots: L, sign: S.resolve({ x: tx, z: tz }, .3) ? null : [tx, tz] }; }
  static pack(L, cx, cz) { const c = v => Math.round(v * 100) / 100, o = { docks: L.docks.map(d => [c(d.yaw), d.sign ? d.sign.map(c) : 0, d.slots.flat().map(c)]), rows: (L.rows || []).map(r => r.map(v => typeof v === 'number' ? Math.round(v * 10) / 10 : v)), things: {} }; for (const k in L) if (!['docks', 'rows', 'things'].includes(k) && L[k].length) o[k] = squeeze(L[k], cx, cz); for (const k in L.things) if (L.things[k].length) o.things[k] = squeeze(L.things[k], cx, cz); return o; }
  static unpack(o, cx, cz) { const L = { docks: o.docks.map(([yaw, sign, s]) => ({ yaw, sign: sign || null, slots: Array.from({ length: s.length / 2 }, (_, i) => [s[i * 2], s[i * 2 + 1]]) })) }; for (const k in o) if (!['docks', 'rows', 'things'].includes(k)) L[k] = loosen(o[k], cx, cz); L.rows = o.rows || []; L.things = {}; for (const k in o.things) L.things[k] = loosen(o.things[k], cx, cz); return L; }
  /** Makes every crowd once, empty: used says which models the city has at all. The cells then put their things in. */
  async build(say, used, renderer) {
    await doorsReady;
    const { w, s: S } = this, make = async (id, o, r) => { const f = await w.add(id, [], o); say?.(); if (f) { weather(f); this.crowds.set(id, { f, r }); } };
    for (const [id, [o, r]] of Object.entries(STREET)) if (used[id] || BCN && id.startsWith('tube_') || id === 'tube_entrance' && doors().length) for (const m of modelsOf(id)) await make(m, o, r);
    if (!BCN) await (this.squares = new (await import('./vila/squares.js')).Squares(this)).load(say, weather); // the squares of Vilafranca, thing by thing as they are
    await make('bicing_dock', { near: 26, far: 190, maxNear: 60, maxFar: 700, farShadow: false }); this.dockPosts = this.crowds.get('bicing_dock')?.f; await make('bicing_bike', { near: 13, far: 190, maxNear: 26, maxFar: 420 }); this.dockBikes = this.crowds.get('bicing_bike')?.f; await make('bicing_totem', { near: 40, far: 300 }, .3);
    for (const b of SHARED) { const id = BRANDS[b].bike, f = await this.still(new Still(this.scene, id, [], { near: 15, far: 130, maxNear: 8, maxFar: 44, farShadow: false })); if (f) { weather(f); this.crowds.set(id, { f }); } say?.(); }
    this.racks = await new Racks(this).load(); await this.shared.first(this.racks);
    this.clutter = new Clutter(this.scene); this.green = await new Greenery(this).build(say); this.green.bake(renderer); this.parking = new Parking(S, this.scene, this.T, this.parked || [], this.zones); await this.parking.build(f => this.still(f)); say?.();
    for (const id of Object.keys(used.things || {})) { const P = CAT[id]?.meta.place; if (!P || KINDS[id]) continue; const o = { near: 18, far: 90, maxNear: 14, maxFar: 90, farShadow: false, ...Object.fromEntries(['near', 'far', 'maxNear', 'maxFar', 'shadow', 'farShadow', 'dull'].filter(n => P[n] !== undefined).map(n => [n, P[n]])) }, f = P.moves ? await w.add(id, [], o) : await this.still(new Still(this.scene, id, [], o)); if (f) { weather(f); this.crowds.set(id, { f }); } say?.(); }
    await this.clutter.load(() => { say?.(); return new Promise(r => setTimeout(r)); });
  }
  /** What a cell gets while its street is not worked out yet: what the map knows, and nothing else. */
  plain(c) { const K = c.K; return { street_lamp: K.lamp, park_bench: K.bench, bollard: K.bollard, litter_bin: K.bin, traffic_light: K.signal, docks: K.dock.map(d => this.stand(d)), rows: [], things: {} }; }
  /** The ways down to the trains stand where the network says (src/transit/doors.js); what stood in their place makes room, and their sides are walls. */
  wells(c, L) {
    const D = inCell(c.cx, c.cz); L.tube_entrance = D.filter(d => d.kind < 2).map(d => ({ ...stand(d), y: KERB, state: {}, id: d.id })); for (const [k, kind] of [['tube_door', 3], ['tube_house', 4]]) L[k] = D.filter(d => d.kind === kind).map(d => ({ x: d.x, z: d.z, yaw: d.yaw + Math.PI, y: KERB, state: {}, id: d.id })); for (const k of ['park_bench', 'bollard', 'litter_bin', 'street_lamp']) if (L[k]?.length) L[k] = L[k].filter(o => !D.some(d => Math.hypot(d.x - o.x, d.z - o.z) < 5 && Math.abs((o.x - d.x) * Math.cos(d.yaw) + (o.z - d.z) * Math.sin(d.yaw)) < (BUILT[d.id]?.[0] ?? 1.06) + .64 && Math.abs((o.x - d.x) * Math.sin(d.yaw) - (o.z - d.z) * Math.cos(d.yaw)) < (BUILT[d.id]?.[1] ?? 2.5) + 1.1));
    for (const d of D) { if (d.kind === 2 || d.kind === 3) continue; const s = Math.sin(d.yaw), q = Math.cos(d.yaw), at = (u, v) => [d.x + q * u + s * v, d.z + s * u - q * v], house = d.kind === 4, [h, l] = house ? [1.6, 1.5] : BUILT[d.id] || [1.06, 2.5], to = house ? 1.5 : 0, A = at(-h, .1 - l + to), B = at(-h, l + to), C = at(h, l + to), E = at(h, .1 - l + to); this.s.wall(...A, ...B, true); this.s.wall(...B, ...C, true); this.s.wall(...C, ...E, true); }
  }
  *add(c) {
    const P = c.pack.get('pts'), id = c.pack.get('pid'), K = c.K = Object.fromEntries(this.kinds.map(k => [k, []])), S = this.s, at = (x, z, yaw, o = {}) => ({ x, y: KERB, z, yaw, state: {}, ...o }); c.crowds = []; for (let i = 0; i < id.length; i++) { const k = this.kinds[P[i * 6]]; K[k].push(k === 'dock' ? this.dockBy.get(id[i]) : this.point(P, i, id[i])); if (i % 400 === 399) yield; }
    K.tree = treesOf(c.cx, c.cz) ?? K.tree; for (const o of K.signal) o.yaw = o.raw - Q; const L = c.L = c.street ? Props.unpack(c.street.layout, c.cx, c.cz) : this.plain(c); L.traffic_light = K.signal; L.street_lamp = K.lamp; if (doors().length) this.wells(c, L); this.squares?.clear(c, L, K); yield; for (const [g, list] of [[this.sigGrid, K.signal], [this.lampGrid, K.lamp], [this.trees, K.tree], [this.vents, L.things.steam_vent || []]]) for (const o of list) g.add(o, o.x, o.z, o.x, o.z); yield;
    for (const k of EARS) for (const o of L[k] || L.things[k] || []) (k in L ? this.L[k] ??= [] : this.L.things[k] ??= []).push(o);
    const give = (m, list) => {
      if (m === 'metro_entrada' || m === 'metro_porta') list = list.filter(o => !BUILT[o.id]);
      list = clear(list); const q = this.crowds.get(m); if (!q || !list.length) return;
      if (q.r) for (const item of list) {
        const prop = { item, fleet: q.f };
        if (m === 'semafor') prop.onBreak = () => { this.sigGrid.take(item, item.x, item.z, item.x, item.z); this.last = null; };
        if (m === 'fanal_antic' || m === 'fanal_eixample' || m === 'fanal_gracia') prop.onBreak = () => this.extinguish(c, item);
        S.post(item.x, item.z, q.r, prop);
      }
      q.f.join(list); c.crowds.push([q.f, list]);
    }; c.give = give;
    for (const k in STREET) if (L[k]?.length) { lean(k, L[k]); for (const [m, list] of drawn(k, L[k])) { give(m, list); yield; } }
    const posts = [], bikes = [], kio = []; K.dock.forEach((d, k) => { const q = L.docks[k]; if (!q) return; const fx = Math.sin(q.yaw), fz = -Math.cos(q.yaw); d.slots = q.slots.map(([x, z], i) => { const p = at(x, z, q.yaw, { state: { light: 0 } }), b = at(x - fx * .82, z - fz * .82, q.yaw, { gone: hash(d.id, i) > .7 }); posts.push(p); bikes.push(b); return { p, b }; }); const n = d.slots.length; if (!d.slots.some(q => q.b.gone)) d.slots[n >> 1].b.gone = true; if (n > 1 && d.slots.every(q => q.b.gone)) d.slots[0].b.gone = false; const now = this.full?.get(d.id); if (now) fill(d, now.share, hash); if (q.sign) kio.push(at(...q.sign, q.yaw + Math.PI)); });
    give('bicing_dock', posts); give('bicing_bike', bikes); give('bicing_totem', kio); yield;
    yield* this.green.add(c); yield* this.parking.add(c, L.rows); for (const [k, list] of Object.entries(L.things)) { this.thing(k, clear(list), c); yield; } this.racks.add(c); yield;
    this.squares?.furnish(c, L, K); if (L.street_lamp) this.clutter.add('notice', notices(L.street_lamp.filter(oldTown)), c); this.stir(c);
  }
  *remove(c) {
    this.racks.remove(c);
    for (const [f, list] of c.crowds || []) { f.leave(list); yield; } yield* this.clutter.remove(c); if (c.K) { yield* this.parking.remove(c); yield* this.green.remove(c); for (const [g, list] of [[this.sigGrid, c.K.signal], [this.lampGrid, c.K.lamp], [this.trees, c.K.tree], [this.vents, c.L?.things.steam_vent || []]]) { for (const o of list) g.take(o, o.x, o.z, o.x, o.z); yield; } for (const d of c.K.dock) d.slots = []; }
    if (c.L) for (const k of EARS) { const list = c.L[k] || c.L.things[k], from = k in c.L ? this.L : this.L.things; if (list && from[k]) { const S = new Set(list); from[k] = from[k].filter(o => !S.has(o)); } } this.stir(c); c.crowds = c.K = c.L = c.give = null;
  }
  extinguish(c, item) {
    this.lampGrid.take(item, item.x, item.z, item.x, item.z);
    this.last = null;
    if (item.notice) { item.notice.gone = true; this.clutter.dirty = true; }
    if (item.sign) { item.sign.item.gone = true; item.sign.fleet.dirty = true; }
    c.extinguish?.(item);
  }
  /** Things have come or gone close by: look again what is in sight. */
  stir(c) { if (this.last && Math.hypot(c.x - this.last[0], c.z - this.last[1]) > 1000) return; this.last = null; if (this.clutter) this.clutter.dirty = true; if (this.green) this.green.forest.last = null; for (const f of this.w.fleets) f.dirty = true; }
  async still(f) { f = await f.load(); if (f) { this.w.fleets.push(f); (this.stills ??= []).push(f); } return f; }
  /** Puts up all the copies of one placed model in a cell. */
  thing(id, list, c) {
    const P = CAT[id]?.meta.place || KINDS[id]?.place, S = this.s; if (!P || !list.length) return null;
    const [w, d] = P.size || [.6, .6], big = Math.max(w, d), low = Math.min(w, d), r = P.solid === true || P.solid === undefined ? low / 2 : P.solid;
    const fleet = KINDS[id] ? this.clutter : BREAKABLE.has(id) && this.crowds.get(id)?.f;
    let k = 0; for (const c of id) k = k * 31 + c.charCodeAt(0) & 65535;
    for (const [i, q] of list.entries()) { q.id = i; if (P.fit) { q.top = q.y; q.scale = [1, q.y / P.fit, 1]; q.y = KERB; } // the layout keeps how tall it must be
      if (P.colors) q.color = P.colors[Math.floor(hash(i, k) * P.colors.length)]; if (P.scale) q.scale = P.scale[0] + (P.scale[1] - P.scale[0]) * hash(i, k + 1); q.phase = hash(i, k + 2) * 9; if (!KINDS[id] && !P.flat && !P.up && !P.fit && P.at !== 'bay') { q.lx = (hash(i, k + 3) - .5) * .022; q.lz = (hash(i, k + 4) - .5) * .022; }
      if (!r || P.flat || P.up || P.at === 'bay') continue;
      const prop = fleet ? { item: q, fleet } : null;
      if (id === 'aparcabicis' && prop) prop.onBreak = () => this.racks.smash(q);
      const cs = Math.cos(q.yaw), sn = Math.sin(q.yaw);
      if (P.posts) { for (const a of P.posts) S.post(q.x + cs * a, q.z + sn * a, r, prop); continue; }
      const wide = (w >= d) === (P.face !== 'along'), n = Math.max(1, Math.round((big - r * 2) / r) + 1);
      for (let j = 0; j < n; j++) {
        const a = n === 1 ? 0 : (j / (n - 1) - .5) * (big - r * 2);
        S.post(q.x + (wide ? cs : -sn) * a, q.z + (wide ? sn : cs) * a, r, prop);
      }
      if (P.at !== 'front' && low > .9) {
        const [hw, hd] = P.face === 'along' ? [d / 2, w / 2] : [w / 2, d / 2];
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [q.x + cs * a * hw - sn * b * hd, q.z + sn * a * hw + cs * b * hd]);
        for (let j = 0; j < 4; j++) S.wall(...corners[j], ...corners[(j + 1) % 4], true, prop);
      }
    }
    if (KINDS[id]) this.clutter.add(id, list, c); else c.give(id, list);
  }
  /** rise: how far the eye is above the street (riseOf). */
  update(x, z, t, rise = 0) {
    const all = above('signals', rise, 130); this.green?.update(x, z, t, rise); this.clutter?.update(x, z, rise);
    const night = U.uNight.value, ph = lightState(0, t) + '' + lightState(1, t), moved = !this.last || Math.hypot(this.last[0] - x, this.last[1] - z) > 7 || this.all !== all; if (moved || ph !== this.phase) { this.phase = ph; this.signals(x, z, t, all); }
    { const d = VIEW.d, l = Math.hypot(d.x, d.z); if (l > .2 && (d.x * VIEW.x + d.z * VIEW.z) / l < .94) { VIEW.x = d.x / l; VIEW.z = d.z / l; for (const f of this.stills || []) f.dirty = true; if (this.clutter) this.clutter.dirty = true; } } // turned round: other things are in sight
    const lamp = night > .3 ? 26 * night * Math.min(1, (night - .3) / .15) : 0; for (const p of this.pools) p.intensity = p.userData.on ? lamp : 0; if (!moved) return; this.last = [x, z]; this.all = all;
    const L = [...this.lampGrid.near(x, z, 40)].filter(o => !o.lamp).map(o => [o, (o.x - x) ** 2 + (o.z - z) ** 2]).sort((a, b) => a[1] - b[1]); this.pools.forEach((p, i) => { const o = L[i]?.[0]; p.userData.on = !!o; p.intensity = o ? lamp : 0; if (o) p.position.set(o.x, 3.9 + H(o.x, o.z), o.z); });
  }
  signals(x, z, t, all) { const D = this.D ??= new THREE.Object3D(), C = this.C ??= new THREE.Color(), m = this.lights; let n = 0; D.rotation.set(0, 0, 0); D.scale.setScalar(1); if (!all) for (const o of this.sigGrid.near(x, z, 340)) { if (Math.hypot(o.x - x, o.z - z) > 340 || n > 1790) continue; const st = lightState(greenGroup(o.raw), t); D.rotation.set(o.pitch || 0, -o.yaw, o.roll || 0); for (let i = 0; i < 3; i++) { const on = i === 0 ? st === 0 || st === 3 : i === 1 ? st === 1 || st === 3 : st === 2, k = on ? 2.6 : .045, c = [[1, .05, .03], [1, .5, .03], [.05, 1, .35]][i]; D.position.set(0, 3.14 - i * .28, -.25).applyQuaternion(D.quaternion); D.position.x += o.x; D.position.y += o.y; D.position.z += o.z; D.updateMatrix(); m.setMatrixAt(n, D.matrix); m.setColorAt(n++, C.setRGB(c[0] * k, c[1] * k, c[2] * k)); } } m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
