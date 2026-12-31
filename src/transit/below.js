// The world under the street: a second scene in true height, the stations that stand in it, and who draws which of the two worlds. Read docs/TRANSIT.md.
//   street   the eye is above the ground. Where stairs lead down near by, the pavement is cut open with a stencil and the real steps show through it
//   mouth    the eye is under the ground but may look up through the opening: first the street, then this world over it, which covers everything but the opening
//   below    only this world is drawn
import { BCN } from '../city.js'; import { MetroPlan } from './map.js';
import * as THREE from 'three'; import { U, clamp, lerp } from '../data.js'; import { L } from '../light/chunks.js'; import { LOOK } from '../light/finish.js'; import { H } from '../land.js'; import { sunMap } from '../lean.js';
import { emit } from '../play/bus.js'; import { COMMON } from './kit/surface.js'; import { Mirror } from './kit/mirror.js'; import { breath, hurry } from './kit/breath.js'; import { Entrances, seen } from './entrance.js'; import { Above } from './above.js'; import { WELL } from './kit/halls.js'; import { aside, beyond } from './gate.js';

/** How a picture is developed under the ground. */
export const EXPOSURE = 1.3, INSIDE = { con: 1.5, sat: .98, cool: .3, warm: .1, bloom: .05, key: .43, open: 1 };
const soft = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function platformLevels(floors) {
  const heights = new Map(), levels = new Map();
  for (const q of floors.pieces) if (/^p\d+$/.test(q.zone) && q.y0 === q.y1) heights.set(q.zone, q.y0);
  let last = Infinity, level = 1;
  for (const [zone, y] of [...heights].sort((a, b) => b[1] - a[1])) {
    if (last - y > 2) { last = y; level++; }
    levels.set(zone, level);
  }
  return levels;
}

/** Moves the near plane of a projection out to this distance, never closer: through a door on the level nothing shows that stands on this side of it, such as the back of its own small house. */
function nearer(P, d) { const e = P.elements, n = e[14] / (e[10] - 1), f = e[14] / (e[10] + 1); if (!(d > n) || !(f > n)) return; e[10] = -(f + d) / (f - d); e[14] = -2 * f * d / (f - d); }
export class Below {
  /** G: window.LDN, everything the game is made of. */
  constructor(G) {
    this.G = G; this.foot = G.foot; this.hero = G.bike.hero.root; this.street = G.scene; this.scene = new THREE.Scene(); this.scene.background = null; this.scene.fog = new THREE.FogExp2(0x050505, .0008); this.mode = 'street'; this.depth = 0; this.stations = new Map(); this.parts = []; this.mouths = []; this.above = new Above(G, this.scene); this.light();
    if (G.gps) G.gps.metro = this;
    this.here = new Set(); this.foot.before.add(dt => { for (const p of this.parts) p.update?.(dt); for (const S of this.here) for (const f of S.ticks) f(dt); }); this.cars = this.foot.cars; this.doors = this.use(new Entrances(this)); for (const [q, S] of [[this.doors.lid, this.street], [this.doors.pit, this.street], [this.back.children[0], this.back]]) this.above.shaders(q, S);
  }
  /** True while only this world is drawn: the street may rest. */
  get on() { return this.mode === 'below'; }
  /** Is the living city in the picture while she stands in a building? */
  get overlook() { return this.norrsken?.open || this.penthouse?.on; }
  get plan2d() {
    if (this.penthouse?.on) return this.penthouse.plan2d;
    if (this.poblenou?.on) return this.poblenou.plan2d;
    if (this.nightclub?.on) return this.nightclub.plan2d;
    if (this.shops?.on) return this.shops.plan2d;
    if (this.bank?.on) return this.bank.plan2d;
    const { floor, car } = this.foot;
    if (!floor || car) { this.plan = null; return null; }
    if (this.plan?.floor === floor && this.plan.zone === floor.now) return this.plan;
    const station = [...this.here].find(s => s.floors === floor);
    if (!station && this.tunnelWalk?.walk?.floor !== floor) return null;
    this.plan = new MetroPlan(floor, station, this.tunnelWalk);
    return this.plan;
  }
  /** Where she is, for the plate that names the street above ground: the station and its lines, or the train and its next stop. Null in the street. */
  get place() {
    if (this.G.vila?.place) return this.G.vila.place; // a room of Vilafranca
    if (this.norrsken?.on) return this.norrsken.place;
    if (this.poblenou?.on) return this.poblenou.place;
    if (this.penthouse?.on) return this.penthouse.place;
    if (this.pharmacies?.on) return this.pharmacies.place;
    if (this.nightclub?.on) return this.nightclub.place;
    if (this.studio?.on) return this.studio.place;
    if (this.shops?.on) return this.shops.place;
    if (this.bank?.on) return this.bank.place;
    if (this.temple?.on) return this.temple.place;
    if (this.cablecar?.aboard) return this.cablecar.place;
    if (this.tunnelWalk?.place) return this.tunnelWalk.place;
    const F = this.foot, r = F.car?.train?.run; if (r) { const n = r.next?.[0]?.stop; return { street: `${r.line.id} ${r.headsign || ''}`.trim(), hood: n?.name ? 'Next: ' + n.name : BCN ? 'Metro' : 'Last stop', cross: '', two: true }; }
    const S = F.floor && [...this.here].find(q => q.floors === F.floor);
    if (!S) return null;
    const lines = new Set((S.facts.parts || []).flatMap(q => q.line.split('/')));
    const level = S.aloft ? /^p/.test(F.floor.now) ? '+1' : '0' : '-' + (S.platformLevels.get(F.floor.now) ?? 1);
    return { street: S.facts.name, hood: [S.facts.halls?.length || BCN ? `Floor ${level}` : 'Platform', ...lines].join(' · '), cross: '', two: true };
  }
  /** TRAINS, BUSES and others: { update(dt) before she moves, frame(dt, camera) before a picture }. */
  use(part) { this.parts.push(part); return part; }
  add(o) { this.scene.add(o); return o; }

  // ---- stations
  /** Loads and builds a station beside the game; resolves with { id, floors, group, mouths } when it can be walked. */
  need(id) { let s = this.stations.get(id); if (!s) { this.stations.set(id, s = this.build(id)); s.catch(e => { console.error('station ' + id, e); this.stations.delete(id); }); } return s; }
  /** A station somebody waits for: it comes before all that is being made for the street. covered: nothing of the world is in sight meanwhile. */
  async hasten(id, covered = false) { const { firsts } = this.G; this.waits = (this.waits || 0) + 1; firsts.haste(this.scene); hurry(covered || 'waited'); try { return await this.need(id); } finally { if (!--this.waits) { firsts.haste(null); hurry(false); } } }
  async build(id) { const kit = await import('./kit/index.js'), S = await kit.build(id, this); S.group.updateMatrixWorld(true); await this.ship(S); await this.ready(S.group); this.scene.add(S.group); S.platformLevels = platformLevels(S.floors); this.mouths.push(...S.mouths || []); S.live = true; S.cars = this.cars; this.here.add(S); if (S.lifts?.length) this.lifts?.add(S); S.enter?.(); emit('station', { id, on: true }); return S; }
  drop(id) { const s = this.stations.get(id); if (!s) return; this.stations.delete(id); s.then(S => { S.live = false; this.here.delete(S); this.lifts?.drop(S); S.exit?.(); this.scene.remove(S.group); this.mouths = this.mouths.filter(m => !S.mouths?.includes(m)); S.dispose(); emit('station', { id, on: false }); }); }
  /** Before anything is seen it is drawn once in secret: src/transit/above.js. */
  ready(o) { return this.above.ready(this.scene, o, breath); }
  /** The lettering of a station, strip by strip. */
  async ship(S) { await S.sheet?.seal(this.G.renderer); await breath(); }

  // ---- in and out
  /** Straight to a place under the ground, without the way down: spawning, tests. entrance: { station } or { floors, x, z, y, yaw }. */
  async enter(e) { const S = e.floors ? e : await this.hasten(e.station, true), at = e.x !== undefined ? e : S.start; if (!this.foot.active) this.foot.leave('drop'); this.foot.land(S.floors, at.x, at.z, at.y, at.yaw); emit('below', { on: true, station: S.id }); return S; }
  /** Back on the pavement, before an entrance { x, z, yaw }. */
  leave(e) { const p = e || this.foot.pos; this.foot.land(null, p.x, p.z, undefined, p.yaw); emit('below', { on: false }); }

  // ---- light
  light() {
    const S = this.scene, sun = this.sun = new THREE.DirectionalLight(0xfff4e4, 2.1), sh = sun.shadow; sun.castShadow = true; sh.mapSize.set(1024, 1024); sh.map = sunMap(1024); sh.camera.left = sh.camera.bottom = -4; sh.camera.right = sh.camera.top = 4; sh.camera.near = 1; sh.camera.far = 20; sh.bias = -.0006; sh.normalBias = .03; sh.camera.updateProjectionMatrix(); S.add(sun, sun.target); S.add(new THREE.HemisphereLight(0xfff6ea, 0x77736a, .5));
    // the programs of her clothes know how many lamps there are: as many here as in the street, or all would be built again on the stairs
    this.street.traverse(o => { if (o.isPointLight) S.add(new THREE.PointLight(0, 0, .1)); else if (o.isSpotLight) { const q = new THREE.SpotLight(0, 0, .1); S.add(q, q.target); } });
    const room = new THREE.Scene(), wall = (x, y, z, w, h, d, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: THREE.DoubleSide })); m.material.landKind = 3; (m.material.defines ??= {}).LAND_NONE = ''; m.position.set(x, y, z); room.add(m); }; wall(0, 0, 0, 14, 3.4, 40, [.42, .41, .38]); wall(0, -1.65, 0, 14, .05, 40, [.16, .155, .15]); for (const x of [-3, 0, 3]) wall(x, 1.5, 0, .3, .05, 36, [9, 8.7, 8]);
    const pm = new THREE.PMREMGenerator(this.G.renderer); S.environment = pm.fromScene(room, .03, .1, 60).texture; pm.dispose(); S.environmentIntensity = .9;
    const flat = new Uint8Array([140, 140, 128, 128, 140, 140, 128, 128, 40, 40, 38, 0, 0, 0, 0, 0, 90, 90, 90, 0]), t = new THREE.DataArrayTexture(flat, 1, 1, 5); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.town = t;
    // what the shared light rules of the town read, as it is down here
    this.inside = [[L.lTown, t], [L.lSun, new THREE.Vector4(0, 1, 0, 2)], [L.lSunC, new THREE.Vector3(2, 1.95, 1.85)], [L.lSky, new THREE.Vector3(.95, .93, .88)], [L.lGlow, new THREE.Vector4()], [L.lFar, new THREE.Vector4()], [L.lAir, new THREE.Vector4(1000, 0, 0, 0)], [L.lSh, new THREE.Vector4(.125, .05, 0, 0)], [L.lQ, new THREE.Vector4(1, 0, 1, 1)], [U.uNight, 0], [U.uDay, 1], [U.uWet, 0]];
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.back = new THREE.Scene(); const m = new THREE.Mesh(tri, new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'void main() { gl_FragDepth = .99998; gl_FragColor = vec4(0.); }', depthFunc: THREE.AlwaysDepth, colorWrite: false })); m.frustumCulled = false; this.back.add(m); this.flatCam = new THREE.Camera();
  }
  swap() { for (const q of this.inside) { const v = q[0].value; q[0].value = q[1]; q[1] = v; } }

  // ---- drawing
  /** Takes the place of finish.render in src/main.js. */
  render(finish, scene, camera, ex, dt = .016) {
    if (this.temple?.on) return this.temple.render(finish, camera, dt); this.temple?.outside();
    if (this.norrsken?.on) return this.norrsken.render(finish, camera, dt);
    if (this.poblenou?.on) return this.poblenou.render(finish, camera, dt);
    if (this.penthouse?.on) return this.penthouse.render(finish, camera, ex, dt);
    if (this.pharmacies?.on) return this.pharmacies.render(finish, camera, dt);
    if (this.nightclub?.on) return this.nightclub.render(finish, camera, dt);
    if (this.shops?.on) return this.shops.render(finish, camera, dt);
    if (this.bank?.on) return this.bank.render(finish, camera, dt);
    const F = this.foot, eye = camera.position.y + (F.deep ? F.lift : H(camera.position.x, camera.position.z)), near = this.near = this.mouth(camera), deep = F.deep, glass = near?.S.seesOut?.has(near.S.floors.now), on = deep && near && F.floor === near.S.floors && (near.S.floors.now === near.zone || glass); let mode = 'street';
    if (deep) mode = on ? (near.tall ? beyond(near, camera.position.x, camera.position.z) < 0 && (!glass || near.S.floors.now === near.zone && aside(near, camera.position.x, camera.position.z) < near.half) : eye > near.top + .16) ? 'street' : glass || seen(near, camera, eye) ? 'mouth' : 'below' : F.car?.outside || F.floor?.outside ? 'street' : 'below';
    if (mode !== 'mouth') this.third = 0; this.mode = mode; const top = near ? near.top : H(camera.position.x, camera.position.z); this.depth = mode === 'street' ? 0 : on ? near.tall ? soft(beyond(near, camera.position.x, camera.position.z), 0, 4) : soft(top - eye, 0, 3.2) : 1; this.rooms(mode); const home = mode === 'street' ? this.street : this.scene; if (this.hero.parent !== home) home.add(this.hero); if (camera.parent && camera.parent !== home) home.add(camera);
    for (const p of this.parts) p.frame?.(dt, camera); this.tubes(); COMMON.uTime.value = U.uTime.value; COMMON.uSky.value.copy(L.lSky.value).multiplyScalar(.75).addScaledVector(L.lSunC.value, .035); this.blobs(); if (this.quick) this.quick(mode);
    if (mode === 'street') { this.open(F.on ? near : null); finish.render(scene, camera, ex); for (const p of this.parts) p.after?.(dt, camera); return; } this.open(null); if (mode === 'below') this.above.tick();
    const p = F.pos; this.sun.target.position.set(p.x, F.y, p.z); this.sun.position.set(p.x + 1.2, F.y + 9, p.z + .8); this.sun.shadow.autoUpdate = true;
    const k = this.depth, keep = {}, night = U.uNight.value, wet = U.uWet.value; for (const q in INSIDE) { keep[q] = LOOK[q]; LOOK[q] = lerp(LOOK[q], INSIDE[q], k); }
    finish.paint = (r, s, c) => { if (mode === 'mouth') { this.through(near, c, eye); r.render(this.back, this.flatCam); } this.swap(); try { if (mode === 'below' && finish.level > 0) this.glass(dt).draw(r, this.scene, c); r.render(this.scene, c); } finally { this.mirror?.rest(); this.swap(); } if (mode === 'below') { U.uNight.value = U.uWet.value = 0; } };
    try { finish.render(this.scene, camera, lerp(ex, EXPOSURE, k)); } finally { finish.paint = null; Object.assign(LOOK, keep); U.uNight.value = night; U.uWet.value = wet; }
  }
  /** The street as it shows through one opening: only that part of the picture is drawn, and only what lies in it. */
  through(m, c, eye) {
    const { renderer: r, finish, sky } = this.G, rt = finish.rt, B = [1, 1, -1, -1], q = this.corner ||= new THREE.Vector4(), sh = sky.sun.shadow, auto = sh.autoUpdate; let all = !!m.S.glass, near = 1e9;
    for (const u of [-1, 1]) for (const v of [-1, 1]) { const w = (m.half || WELL.half) + .15, l = m.tall ? 0 : (m.open || WELL.open) / 2 + .3; q.set(m.x + Math.cos(m.yaw) * u * w + Math.sin(m.yaw) * v * l, c.position.y + m.top - eye + (m.tall ? v > 0 ? m.tall + .1 : -.7 : 0), m.z + Math.sin(m.yaw) * u * w - Math.cos(m.yaw) * v * l, 1).applyMatrix4(c.matrixWorldInverse).applyMatrix4(c.projectionMatrix); if (q.w < .15) { all = true; break; } near = Math.min(near, q.w); const x = q.x / q.w, y = q.y / q.w; B[0] = Math.min(B[0], x); B[1] = Math.min(B[1], y); B[2] = Math.max(B[2], x); B[3] = Math.max(B[3], y); }
    /* its shadows change little: every third picture is enough, and they are drawn for the whole city round her */ this.third = (this.third || 0) + 1; sh.autoUpdate = false; if (this.third % 3 === 1) sh.needsUpdate = true;
    try { if (all) { r.render(this.street, c); return; } const W = rt.width, H = rt.height, x0 = Math.max(0, Math.floor((B[0] + 1) / 2 * W)), x1 = Math.min(W, Math.ceil((B[2] + 1) / 2 * W)), y0 = Math.max(0, Math.floor((B[1] + 1) / 2 * H)), y1 = Math.min(H, Math.ceil((B[3] + 1) / 2 * H)); if (x1 - x0 < 2 || y1 - y0 < 2) return;
      const P = (this.whole ||= new THREE.Matrix4()).copy(c.projectionMatrix), I = (this.wholeI ||= new THREE.Matrix4()).copy(c.projectionMatrixInverse), sx = W / (x1 - x0), sy = H / (y1 - y0), ox = sx - 2 * x0 / (x1 - x0) - 1, oy = sy - 2 * y0 / (y1 - y0) - 1, cut = (this.cut ||= new THREE.Matrix4()).set(sx, 0, 0, ox, 0, sy, 0, oy, 0, 0, 1, 0, 0, 0, 0, 1); if (m.tall) nearer(c.projectionMatrix, near - .3); c.projectionMatrix.premultiply(cut); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); rt.viewport.set(x0, y0, x1 - x0, y1 - y0); r.setRenderTarget(rt);
      try { r.render(this.street, c); } finally { c.projectionMatrix.copy(P); c.projectionMatrixInverse.copy(I); rt.viewport.set(0, 0, W, H); r.setRenderTarget(rt); } } finally { sh.autoUpdate = auto; }
  }
  /** The mirror in the floor she walks on; none on stairs and in trains. */
  glass(dt) { const F = this.foot, p = F.pos, q = F.floor && !F.car && F.floor.piece(p.x, p.z, F.y), M = this.mirror ??= new Mirror(); M.follow(q && q.y0 === q.y1 && !q.lift ? q.y0 : null, dt); return M; }
  /** The entrance whose opening may be in the picture, or null; in a hall with several doors the nearest, and from every room of S.glass, whose walls show the street. */
  mouth(camera) { const F = this.foot, c = camera.position, far = m => Math.hypot(m.x - c.x, m.z - c.z), S = F.floor && this.mouths.reduce((b, m) => m.S.floors === F.floor && (m.zone === F.floor.now || m.S.seesOut?.has(F.floor.now)) && (!b || far(m) < far(b)) ? m : b, null); return S || this.doors.pick(camera.position.x, camera.position.z); }
  open(m) { this.doors.open(m); }
  /** Corridors to other lines lead under and over the rest of a station: from inside one its two halls, and where it had to cross something not their ways to the street; from elsewhere only those that open into her own room. */
  seenFrom(F, z = F.now) { const k = z[0] === 'k', N = F.round(z, k ? 2 : 3), mine = F.links.get(z); for (const q of N) if (q !== z && (k ? q[0] === 'k' || F.crossed?.has(z) && q[0] === 'e' : F.crossed?.has(q) && !mine?.has(q))) N.delete(q); return N; }
  /** Only the rooms a few doors away are drawn: old stations cross themselves on the plan. */
  rooms(mode) { for (const S of this.here) { if (!S.zones?.size) continue; const lift = this.foot.car?.lift, mine = this.foot.floor === S.floors && S.floors.now || lift?.S === S && lift.zone /* a lift looks out into the room it opens on */, near = mine ? this.seenFrom(S.floors, mine) : null, key = mine || (this.foot.car ? 'car' : ''); if (S.shownFor === key) continue; S.shownFor = key; for (const [z, L] of S.zones) for (const o of L) o.visible = near ? near.has(z) : /^p|s\d+$/.test(z); } }
  /** The tubes of the lines pass beside and under the halls, where nobody can see them. */
  tubes() { const z = this.foot.floor?.now ?? this.foot.car?.lift?.zone, on = !z || !/^[hek]/.test(z) || /s\d+$/.test(z); for (const c of this.trains?.tunnels?.on?.values() || []) if (c.mesh) c.mesh.visible = on; }
  told(m, down) { emit('below', { on: down, station: m.station, entrance: m.id }); }
  /** Soft shade under her and those round her. */
  blobs() { const L = COMMON.uBlob.value, F = this.foot; for (const q of L) q.w = 0; if (F.deep && !F.car) this.blob = { x: F.pos.x, y: F.y, z: F.pos.z }; else this.blob = null; }
}
