// The game: hire, ride, dock, pay; carry errands; photograph Barcelona; see the modernista houses; find the golden bells.
import { BCN, CITY } from './city.js';
import { H, LAND, landUniforms, under } from './land.js';
import * as THREE from 'three';
import { project, clamp, damp, angleTo, hash } from './data.js';
import { KERB } from './ground.js';
import { JOBS } from './jobs.js';
import { SIGHTS } from './places.js';
import { model, has, Fleet } from './world.js';
import { CAT } from './models/index.js';
import { single } from './kit.js';
import { Modernista, STOPS, RIDE } from './modernista.js';
import { fare, bill, hours, metered } from './play/fare.js'; import { DAY } from './play/day.js'; import { hire, mine } from './hire/brands.js';
export const BELLS = 30;
const DULL = new Set(['tree_pit', 'gutter_litter', 'steam_vent', 'fallen_leaves', 'shrub', 'hire_cyclist', 'moto_guardia']), pictured = m => m && m.album !== false && !['treasure', 'food'].includes(m.kind) && !DULL.has(m.id); // nobody photographs a drain, or stops for the police to do it
export const ALBUM = () => Object.values(CAT).map(m => m.meta).filter(m => m.kind !== 'landmark' || (m.city || 'barcelona') === CITY).filter(pictured);
const medal = (t, par) => t <= par ? 3 : t <= par * 1.3 ? 2 : t <= par * 1.7 ? 1 : 0;
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, km = m => (Math.max(0, m) / 1000).toFixed(1);
const PICTURE = 4 / 3, ROOFS = 25; // the shape of a photograph; metres: what is higher shows over the houses

const PAR = 6.4; // metres a second for gold: an electric Bicing ridden well, lights and corners included
export class Game {
  constructor(o) { Object.assign(this, o); this.trip = { from: 'the street', t: 0, m: 0 }; this.job = null; this.docked = null; this.route = null; this.V = new THREE.Vector3(); this.beam = this.makeBeam(); this.tray = null; }
  async build() {
    const S = this.streets; this.bells = []; const lanes = [], re = /^(Passatge|Placeta|Plaça|Baixada|Travessia|Carreró|Arc|Volta|Pati|Rambleta|Jardins)\b/; for (let e = 0; e < S.n; e++) if (S.name[e] && S.rank[e] <= 6 && S.len[e] > 24 && re.test(S.names[S.name[e] - 1])) lanes.push(e); lanes.sort((a, b) => hash(a, 77) - hash(b, 77)); const [bx0, bz0, bx1, bz1] = this.bounds;
    for (const e of lanes) { if (this.bells.length >= BELLS) break; const o = S.at(e, S.len[e] / 2); if (o.x < bx0 + 60 || o.x > bx1 - 60 || o.z < bz0 + 60 || o.z > bz1 - 60 || S.adj[S.a[e]].length + S.adj[S.b[e]].length < 3 || this.bells.some(b => Math.hypot(b.x - o.x, b.z - o.z) < 420)) continue; this.bells.push({ x: o.x, y: .75, z: o.z, yaw: 0, scale: 1, state: {}, phase: e % 9, street: S.names[S.name[e] - 1], id: this.bells.length, gone: this.ui.saved.bells.includes(this.bells.length) }); }
    if (has('golden_bell')) { this.bellFleet = await new Fleet(this.scene, 'golden_bell', this.bells, { live: true, near: 45, far: 160, maxNear: 3, maxFar: 6 }).load(); }
    this.sights = SIGHTS.map(s => { const [x, z] = project(s[1], s[2]); return { name: s[0], x, z, r: s[3], text: s[4] }; });
    this.houses = new Modernista(this.scene, this.props, S); this.houses.saved = this.ui.saved.houses; this.life.people = this.traffic.people; /* dogs are led by the crowd */
  }
  makeBeam() { const g = new THREE.CylinderGeometry(1.1, 1.1, 60, 24, 1, true).translate(0, 30, 0), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, ...landUniforms }, vertexShader: LAND + 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0., landAt(modelMatrix[3].xz), 0.), 1.); }', fragmentShader: 'varying vec3 p; uniform float t; void main() { float a = exp(-p.y * .07) * (.55 + .2 * sin(p.y * 1.7 - t * 4.)); gl_FragColor = vec4(vec3(1., .72, .12) * 1.6, a * .6); }' }); const b = new THREE.Mesh(g, m); b.visible = false; b.frustumCulled = false; b.renderOrder = 8; this.scene.add(b); return b; }

  // ---- hiring and docking
  /** Where the bikes of her scheme may stand: Bicing's own docks, or for all others the bike stands of the city. */
  get stations() { return hire.brand === 'bicing' ? this.props.docks : this.props.racks.here; }
  /** Does a bike stand there that she may take? */
  takes(q) { return !q.b.gone && (q.rack ? q.b.brand === hire.brand : hire.brand === 'bicing'); }
  /** The station she is at. At the stands only one counts that has what she is after: room for her bike or, with bike set, a bike for her. */
  near(x, z, bike = false) { let b = null, bd = 13; for (const d of this.stations) { if (Math.hypot(d.x - x, d.z - z) > 34) continue; if (d.kind === 'rack' && bd > 8) bd = 8; for (const q of d.slots) { const r = Math.hypot(q.p.x - x, q.p.z - z); if (r < bd && (!q.rack || (bike ? this.takes(q) : q.b.gone))) { bd = r; b = d; } } } return b; }
  /** The dock lets go of her bike without a hire being paid: the map, an errand or another scheme took her away. */
  release() { const D = this.docked; if (!D) return; D.slot.p.state.light = 0; if (D.slot.rack) this.props.racks.leave(D.slot); this.bike.locked = false; this.docked = null; this.bike.rider(true); }
  /** She goes away without the bike that she locked at a stand: it stays there for the next one. */
  hand(L) { if (L?.slot?.rack) this.props.racks.hand(L.slot, hire.brand); this.bike.locked = false; }
  dock(d) {
    const p = this.bike.pos; let slot = null, bd = 1e9; for (const q of d.slots) if (q.b.gone) { const r = Math.hypot(q.b.x - p.x, q.b.z - p.z); if (r < bd) { bd = r; slot = q; } } if (!slot) return false; const S = this.ui.saved, T = this.trip, used = slot.rack ? S.racks ||= [] : S.docks, as = slot.rack ? d.id : d.name, first = !used.includes(as); if (first) used.push(as); S.trips = (S.trips || 0) + 1;
    this.docked = { d, slot, t: 0, from: { x: p.x, y: this.bike.y, z: p.z, yaw: this.bike.yaw } }; slot.p.state.light = 2; this.sound.thud(.25); const min = metered(T, DAY.speed); this.receipt = { rack: !!slot.rack, scheme: mine().name, dock: d.name, from: T.from, t: hours(min) + ' h', m: T.m, fare: fare(min, T.fines).toFixed(2), bill: bill(min, T.fines), first, docks: used.length, free: d.slots.filter(q => q.b.gone).length - 1, bikes: d.slots.filter(q => slot.rack ? this.takes(q) : !q.b.gone).length + 1 }; this.ui.save(); return true;
  }
  undock() { const { d, slot } = this.docked, q = this.streets.nearest(slot.b.x, slot.b.z, 60, 6) || d.road; slot.p.state.light = 0; if (slot.rack) this.props.racks.leave(slot); this.bike.locked = false; this.docked = null; this.trip = { from: d.name, t: 0, m: 0 }; this.sound.thud(.35); this.sound.ping(990, .25, .06); return { q, yaw: slot.b.yaw }; }
  dockTick(dt, cam) {
    const D = this.docked, B = this.bike, s = D.slot; D.t += dt; const k = clamp(D.t / 1.15, 0, 1), e = k * k * (3 - 2 * k), back = 1.5 * (s.out || 1) * (1 - clamp((D.t - .7) / .45, 0, 1)) * (k < 1 ? 1 : 0), fx = Math.sin(s.b.yaw), fz = -Math.cos(s.b.yaw), x = s.b.x - fx * back, z = s.b.z - fz * back; B.pos.set(D.from.x + (x - D.from.x) * e, 0, D.from.z + (z - D.from.z) * e); B.y = D.from.y + ((s.b.y ?? KERB) - D.from.y) * e; B.yaw = D.from.yaw + angleTo(D.from.yaw, s.b.yaw) * e; B.v = 0; B.steer = B.lean = B.pitch = 0; B.pose(dt);
    if (k >= 1 && !D.in) { D.in = true; s.p.state.light = 3; if (s.rack) { this.props.racks.hold(s); B.locked = true; this.sound.one('gear', .2, { rate: .6 }); } this.sound.thud(s.rack ? .2 : .5); this.sound.ping(784, .2, .08); this.sound.ping(1047, .5, .08, 'sine', .14); this.ui.receipt(this.receipt); if (this.props.dockPosts) this.props.dockPosts.dirty = true; }
    const a = s.b.yaw + 2.5 + Math.sin(D.t * .16) * .55, r = 3.6, cx = s.b.x + Math.sin(a) * r, cz = s.b.z - Math.cos(a) * r, p = { x: cx, z: cz }; this.streets.resolve(p, .35); this.V.set(p.x, 1.75, p.z); if (D.t < .02) D.cp = cam.position.clone(); cam.position.lerpVectors(D.cp || cam.position, this.V, clamp(D.t / 1.3, 0, 1) ** .6); cam.lookAt(s.b.x + fx * .2, .72, s.b.z + fz * .2); cam.fov = damp(cam.fov, 50, 3, dt); cam.updateProjectionMatrix();
  }

  // ---- finding the way
  path(ax, az, bx, bz) { // shortest ride along the streets
    const S = this.streets, A = S.nearest(ax, az, 200, RIDE), B = S.nearest(bx, bz, 200, RIDE); if (!A || !B) return null; const n = S.adj.length, D = new Float64Array(n).fill(1e18), from = new Int32Array(n).fill(-1), H = [], push = (d, v) => { let i = H.length; H.push([d, v]); while (i) { const p = i - 1 >> 1; if (H[p][0] <= d) break; H[i] = H[p]; i = p; } H[i] = [d, v]; }, pop = () => { const r = H[0], l = H.pop(); if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[i] = H[c]; i = c; } H[i] = l; } return r; };
    const start = (v, d) => { if (d < D[v]) { D[v] = d; push(d, v); } }; start(S.a[A.e], A.s); start(S.b[A.e], S.len[A.e] - A.s); while (H.length) { const [d, v] = pop(); if (d > D[v]) continue; if (d > D[S.a[B.e]] + B.s && d > D[S.b[B.e]] + S.len[B.e] - B.s) break; for (const e of S.adj[v]) { if (S.rank[e] > RIDE && S.rank[e] !== 11 || S.nobike?.[e]) continue; const w = S.a[e] === v ? S.b[e] : S.a[e], q = d + S.len[e] * (S.rank[e] > 5 && S.rank[e] < 9 ? 1.15 : 1); if (q < D[w]) { D[w] = q; from[w] = e; push(q, w); } } }
    const da = D[S.a[B.e]] + B.s, db = D[S.b[B.e]] + S.len[B.e] - B.s; let v = da < db ? S.a[B.e] : S.b[B.e]; if (Math.min(da, db) > 1e17) return null; const out = [[B.x, B.z]]; let guard = 0; const line = (e, end) => { const p = S.pts.of(e), L = []; for (let i = 0; i < p.length; i += 2) L.push([p[i], p[i + 1]]); return S.b[e] === end ? L.reverse() : L; }; while (from[v] >= 0 && guard++ < 5000) { const e = from[v]; out.push(...line(e, v)); v = S.a[e] === v ? S.b[e] : S.a[e]; } out.push([A.x, A.z]); out.reverse(); let L = 0; for (let i = 1; i < out.length; i++) L += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); return { pts: out, len: L };
  }

  // ---- errands
  /** The modernista tour: rides from house to house, always on to the first one not yet seen. Starts a street away from it. */
  tour(from) { const o = this.houses.next(); if (!o) return null; const r = from && this.path(from.x, from.z, o.stop.x, o.stop.z); this.job = { j: { id: 'houses', name: o.name, b: [o.name], go: `${o.address}. ${this.houses.list.length} ${STOPS}, one ride. Follow the arrow, and look up.` }, tour: o, t: 0, on: false, x: o.stop.x, z: o.stop.z, par: Infinity, len: r?.len || 0 }; this.route = r; this.beam.position.set(o.stop.x, 0, o.stop.z); this.beam.visible = true; return this.job; }
  start(id) {
    if (id === 'houses') { this.stop(); const o = this.houses.next(); if (!o) return null; const L = this.streets, s = o.i ? this.houses.list[o.i - 1].stop : L.nearest(o.stop.x + 170, o.stop.z + 60, 160, RIDE) || o.stop; this.tour(s); this.trip = { from: 'the modernista tour', t: 0, m: 0 }; return { x: s.x, z: s.z, to: this.route?.pts?.[1] }; }
    const j = JOBS.find(q => q.id === id); if (!j) return null; this.stop(); const [ax, az] = project(j.a[1], j.a[2]), [bx, bz] = project(j.b[1], j.b[2]), g = (!BCN && this.streets.nearest(bx, bz, 30, 12)) /* the squares of the old town are for walkers */ || this.streets.nearest(bx, bz, 120, 6) || { x: bx, z: bz }, r = this.path(ax, az, g.x, g.z), len = r?.len || Math.hypot(ax - bx, az - bz) * 1.3; this.job = { j, t: 0, on: false, x: g.x, z: g.z, par: Math.round(len / PAR + 12), len }; this.route = r; this.beam.position.set(g.x, 0, g.z); this.beam.visible = true; this.trip = { from: j.a[0], t: 0, m: 0 }; this.load(j); return { x: ax, z: az, to: r?.pts?.[1] };
  }
  random() { const S = [...this.stations], B = this.bike.pos, rack = hire.brand !== 'bicing' /* they are known only round about */, L = S.filter(d => { const r = Math.hypot(d.x - B.x, d.z - B.z); return rack ? r > 280 && d.slots.some(q => q.b.gone) : r > 500 && r < 1400; }), d = L[Math.floor(Math.random() * L.length)]; if (!d) return null; this.stop(); const s = (rack ? d.slots.find(q => q.b.gone) : d.slots[0])?.b || d /* beyond the window it has no bikes yet */, q = this.streets.nearest(s.x, s.z, 60, 6) || s, r = this.path(B.x, B.z, q.x, q.z); this.job = { j: { id: 'race', name: rack ? 'Race to the stands' : 'Race to the dock', b: [d.name], go: `${rack ? 'Lock it' : 'Dock'} there before the time runs out.`, end: rack ? 'Locked in time.' : 'Docked in time.' }, dock: d, t: 0, on: false, x: q.x, z: q.z, par: Math.round((r?.len || 800) / PAR + 14), len: r?.len || 800 }; this.route = r; this.beam.position.set(s.x, 0, s.z); this.beam.visible = true; return this.job; }
  async load(j) { const c = await model(j.item, 0, false); if (this.job?.j !== j || !c || c === 'later') return; const g = this.tray = single(c); g.scale.setScalar(j.scale); g.rotation.y = Math.PI; this.bike.carry(g); }
  stop() { this.job = null; this.route = null; this.beam.visible = false; if (this.tray) { this.tray.removeFromParent(); this.tray = null; } this.ui.goal(null); }
  finish() { const J = this.job, m = medal(J.t, J.par), S = this.ui.saved, id = J.j.id; if (id === 'race') S.races = (S.races || 0) + (m ? 1 : 0); else { S.medals[id] = Math.max(S.medals[id] || 0, m, 1); S.best[id] = Math.min(S.best[id] || 1e9, Math.round(J.t)); } this.ui.save(); this.sound.found(); const word = ['Delivered', 'Bronze', 'Silver', 'Gold'][Math.max(m, id === 'race' ? 0 : 1)]; this.stop(); return { title: id === 'race' && !m ? `Too late, but ${hire.brand === 'bicing' ? 'docked' : 'locked'}` : J.j.name, text: J.j.end, note: `${word} in ${clock(J.t)}. Gold is ${clock(J.par)}.`, medal: m }; }

  // ---- photographs
  /** The part of a landmark that is nearest the middle of the picture, when its own middle is outside: [x, y, z], or null if none of it is inside or houses stand in front. m: its mark, whose radius takes in cranes and steps, so only its inner part counts, less of it towards the top; d: metres to it; see: projects a point into this.V. */
  part(m, d, cam, see) {
    const C = cam.position, wide = Math.min(1, PICTURE / cam.aspect) * .95, high = Math.min(1, cam.aspect / PICTURE) * .95, ax = (m.cx - C.x) / d, az = (m.cz - C.z) / d; let best = null, least = Infinity;
    for (const across of [-.6, -.3, 0, .3, .6]) for (const up of [.1, .35, .6, .9]) {
      const side = across * (1 - up * .8), x = m.cx - az * m.r * side, y = m.h * up, z = m.cz + ax * m.r * side; if (!see(x, y, z) || Math.abs(this.V.x) > wide || Math.abs(this.V.y) > high) continue;
      const off = Math.hypot(this.V.x, this.V.y), far = Math.hypot(x - C.x, z - C.z), k = Math.max(0, far - m.r * Math.sqrt(1 - side * side) - 1) / far;
      if (off < least && (y > ROOFS || this.streets.clear(C.x, C.z, C.x + (x - C.x) * k, C.z + (z - C.z) * k))) { least = off; best = [x, y, z]; }
    }
    return best;
  }
  subjects(cam) {
    const out = [], V = this.V, C = cam.position, tan = Math.tan(cam.fov * Math.PI / 360), up = under(cam), see = (x, y, z) => { V.set(x, y + H(x, z) - up, z).project(cam); return V.z < 1 && Math.abs(V.x) < .92 && Math.abs(V.y) < .92; }, add = (id, size, x, y, z) => { const m = CAT[id]?.meta; if (!pictured(m)) return; const o = out.find(q => q.id === id); if (o) { if (size > o.size) Object.assign(o, { size, x, y, z }); } else out.push({ id, name: m.name, size, x, y, z }); };
    for (const m of this.world.marks) { const d = Math.hypot(m.cx - C.x, m.cz - C.z), size = Math.max(m.h, m.r) / (2 * d * tan); if (size < .16 || d > 1500) continue; if (m.h < 14 && !this.streets.clear(C.x, C.z, C.x + (m.cx - C.x) * Math.max(0, 1 - (m.r + 1) / d), C.z + (m.cz - C.z) * Math.max(0, 1 - (m.r + 1) / d))) continue; const middle = Math.min(m.h * .6, C.y + d * tan * .6), at = see(m.cx, middle, m.cz) || see(m.cx, m.h * .9, m.cz) ? [m.cx, middle, m.cz] : this.part(m, d, cam, see); if (at) add(m.id, Math.min(size, 1), ...at); }
    for (const f of [...this.world.fleets, ...this.life.live, ...this.traffic.types.map(t => t.fleet), ...(this.traffic.walkers || [])]) { if (!f?.a) continue; const h = f.size ??= crowdHeight(f.a.c); for (const L of [f.a.items, f.b?.items || []]) for (const o of L) { const s = h * (Array.isArray(o.scale) ? o.scale[1] : o.scale?.y ?? o.scale ?? 1), dx = o.x - C.x, dz = o.z - C.z, d = Math.hypot(dx, dz), size = s / (2 * d * tan); if (d > Math.max(90, s * 24) || size < .045) continue; const edge = f.id === 'scaffold' ? 2.5 : .8; const y = (o.y ?? 0) + s * .5; if (see(o.x, y, o.z) && this.streets.clear(C.x, C.z, o.x - dx / d * edge, o.z - dz / d * edge)) add(f.id, Math.min(size, 1), o.x, y, o.z); } }
    return out.sort((a, b) => b.size - a.size).slice(0, 6);
  }
  snap(cam, canvas) {
    const L = this.subjects(cam), S = this.ui.saved, fresh = []; const c = document.createElement('canvas'); c.width = 240; c.height = 180; const w = canvas.width, h = canvas.height, k = Math.min(w / 4, h / 3), sw = k * 4, sh = k * 3; c.getContext('2d').drawImage(canvas, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, 240, 180); const url = c.toDataURL('image/jpeg', .72);
    for (const s of L) if (!S.album[s.id]) { S.album[s.id] = 1; fresh.push(s); } if (L[0]) { this.ui.shots[L[0].id] = url; for (const s of fresh) this.ui.shots[s.id] ||= url; this.ui.saveShots(); } this.ui.save(); this.sound.shutter(); return { all: L, fresh, url };
  }

  update(dt, t, riding) {
    const p = this.bike.pos, J = this.job; this.beam.material.uniforms.t.value = t; this.beam.rotation.y = t; for (const b of this.bells || []) b.yaw = t * 1.6 + b.phase; if (this.bellFleet) { this.bellFleet.place(p.x, p.z); this.bellFleet.draw(t); } if (this.tray) this.tray.tick(t, {}); if (!riding) return null;
    this.trip.t += dt; this.trip.m += Math.abs(this.bike.v) * dt;
    for (const b of this.bells || []) if (!b.gone && Math.hypot(b.x - p.x, b.z - p.z) < 2.3) { b.gone = true; const S = this.ui.saved; S.bells.push(b.id); this.ui.save(); this.sound.bell(); setTimeout(() => this.sound.bell(), 260); return { title: 'A golden bell', text: b.street, note: `${S.bells.length} of ${this.bells.length} bells` }; }
    const O = this.houses.at(p.x, p.z); if (O) { const S = this.ui.saved; S.houses.push(O.name); this.ui.save(); this.ui.marks(); this.sound.found(); const n = S.houses.length, all = this.houses.list.length, on = J?.tour; if (on && J.tour === O && !this.tour(p)) this.stop(); return { title: O.name, text: `${O.address}. ${O.line}`, note: n === all ? `All ${all} ${STOPS}. The tour is done.` : `${n} of ${all} modernista ${STOPS}` }; }
    if (J) { if (!J.on && this.bike.v > .8) J.on = true; if (J.on) J.t += dt; const d = Math.hypot(J.x - p.x, J.z - p.z); this.ui.goal(J, d, Math.atan2(J.x - p.x, -(J.z - p.z)) - this.bike.camYaw, this.bike.camYaw, p); if (!J.dock && !J.tour && (d < 5 || d < 9 && this.bike.v < 5)) return this.finish(); if (J.far = (J.far || 0) + dt, J.far > 4) { J.far = 0; const off = this.offRoute(p); if (off > 45) this.route = this.path(p.x, p.z, J.x, J.z) || this.route; } } return null;
  }
  offRoute(p) { let b = 1e9; const L = this.route?.pts || []; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], dx = L[i][0] - ax, dz = L[i][1] - az, q = clamp(((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); b = Math.min(b, Math.hypot(ax + dx * q - p.x, az + dz * q - p.z)); } return b; }
}
function crowdHeight(c) { let y = 0; for (const p of c.list) { p.geo.boundingBox ?? p.geo.computeBoundingBox(); y = Math.max(y, p.geo.boundingBox.max.y + (p.joint === 'root' ? 0 : c.joints[p.joint].at[1])); } return y || 1; }
