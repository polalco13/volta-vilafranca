// Dresses the bare streets: works out what each one is made of, bakes the stones, paints the lines, sets the ironwork, and gives wet roads their mirror.
import { isLaid } from '../passeig/pavement.js';
import * as THREE from 'three';
import { KERB } from '../ground.js';
import { Grid } from '../streets.js';
import { R, REACH, ROAD, PAVE, RoadMap, styles } from './map.js';
import { bakeStone } from './stone.js';
import { paintMat } from './shade.js';
import { markings, sections } from './paint.js';
import { Decals } from './decals.js';
import { DROP } from './kerb.js';
import { Banks, WATER } from './water.js';
import { Rubber } from './rubber.js';
import { cellOf } from '../pack.js';
import { openBays } from '../parking.js';

/** Everything painted, laid and set into the streets. What serves the whole city is made once; the rest comes and goes with the cells. */
export class Roads {
  constructor(ground, { renderer, camera, finish, streets: S, props, sp, T, scene }) {
    R.tN.value = T.noise; bakeStone(renderer); this.s = S; this.g = ground; const style = this.style = styles(S, sp.get('flush')), cross = this.cross = new Grid(32), sg = this.halts = new Grid(48), decals = this.decals = new Decals(scene, S, { cross, height: KERB }); decals.bake(); this.sections = S.sec = sections(S, sp); this.paintMat = paintMat(T); if (S.parking?.mPaint) S.parking.mPaint.visible = false; // rows of parked cars get their blue, green or white lines here
    S.wear = (x, z, surf = S.surface(x, z)) => {
      if (surf !== 0 && surf !== 1) return null;
      const g = S.mapped(x, z, 18); if (!g || g.d > S.w[g.e] / 2 + REACH) return null;
      if (surf === 1) { const p = style.pave[g.e]; return { kind: p === PAVE.sett ? 'setts' : p === PAVE.tar ? 'asphalt' : 'paving' }; }
      const r = style.road[g.e]; return r === ROAD.tar ? null : { kind: r === ROAD.sett ? 'setts' : 'paving' };
    };
    this.paint = new Set(); this.rubber = new Rubber(); this.edges = new Map(); this.nodes = new Map(); const o = {}, put = (m, x, z, v) => { const k = cellOf(x) + '_' + cellOf(z); if (!m.has(k)) m.set(k, []); m.get(k).push(v); }; for (let e = 0; e < S.n; e++) { S.at(e, S.len[e] / 2, o); put(this.edges, o.x, o.z, e); } for (let v = 0; v < S.nodes.length / 2; v++) put(this.nodes, S.nodes[v * 2], S.nodes[v * 2 + 1], v);
    { const g = new THREE.PlaneGeometry(.01, .01); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('aP', new THREE.BufferAttribute(new Uint8Array(16), 4, true)); const m = new THREE.Mesh(g, this.paintMat), q = new THREE.InstancedMesh(this.rubber.g, this.rubber.mat, 1); q.setColorAt(0, new THREE.Color()); for (const s of [m, q]) { s.visible = false; s.receiveShadow = true; s.name = 'seed'; scene.add(s); } } // their shaders are made while loading
    const drain = decals.kinds.get('gully').n, map = this.map = new RoadMap(renderer, S, style, (x, z, h, cap) => { // what else leaves its mark: trees, crossings and stops, drains
      for (const t of props.trees.near(x, z, h)) cap(t.x, t.z, t.x, t.z, 4.2 * (t.tall || 13) / 13, 1); for (const c of cross.near(x, z, h)) { const a = c.w / 2 + 1; cap(c.x + c.s * a, c.z - c.c * a, c.x - c.s * a, c.z + c.c * a, 3.6, 2); } for (const b of sg.near(x, z, h)) cap(b.x, b.z, b.x, b.z, 5, 2);
      for (const q of decals.squares.values()) { const L = q[2]; for (let i = 0; i < L.length; i += 12) if (Math.floor(L[i + 6]) === drain) cap(L[i], L[i + 2], L[i], L[i + 2], 1.1, 3); } });
    const banks = this.banks = new Banks(renderer, scene, WATER, map.km), move = this.move = first => { const { x, y, z } = camera.position; if (y > 90) return; decals.update(x, z, first); this.rubber.update(x, z); map.update(x, z); banks.update(x, z, first); };
    // Last frame's picture and depth are the mirror; the low setting goes without.
    let near = 0, far = 1; const was = scene.onAfterRender; scene.onAfterRender = function (r, s, cam) { was?.apply(this, arguments); if (cam === camera) { R.uPV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); near = cam.near; far = cam.far; } };
    this.update = () => { move(false); const { last } = finish; R.tPrev.value = last?.color ?? null; R.tPrevD.value = last?.depth ?? null; R.uLens.value.set(last && near ? last.metres ? 2 : 1 : 0, near, far); const c = camera.position, reach = c.y > 30 ? 1e9 : 420; R.uFine.value = finish.level > 1 ? 1 : 0; for (const m of this.paint) { const b = m.geometry.boundingSphere; m.visible = Math.hypot(b.center.x - c.x, b.center.z - c.z) < b.radius + reach; } }; ground.road = this;
  }
  *add(c) {
    const S = this.s, { decals } = this, own = c.cross.filter(q => !q.far), stops = (c.L.bus_stop || []).filter(q => !q.gone).map(q => ({ x: q.x, z: q.z })); c.stops = stops; for (const q of own) this.cross.add(q, q.x, q.z, q.x, q.z); for (const b of stops) this.halts.add(b, b.x, b.z, b.x, b.z); decals.enter(c); yield;
    const gp = yield* openBays(c, S), M = yield* markings({ S, gp, sec: this.sections, edges: this.edges.get(c.key) || [], nodes: this.nodes.get(c.key) || [], road: this.style.road, cross: c.cross, stops, say: (k, x, z, yaw, o) => decals.add(k, x, z, yaw, o) }); yield; c.paint = yield* M.paint.build(this.paintMat, c.put); for (const m of c.paint) this.paint.add(m); yield; this.rubber.add(c, M.seps); c.blue = M.blue; yield;
    // buttons behind the dropped kerbs, and on wide pavements a ribbed path that leads to them
    for (const q of own) for (const r of q.side) { if (!r || r.room < .95 || isLaid(r.x, r.z)) continue; const yaw = Math.atan2(r.nx, -r.nz), d = Math.min(.8, r.room - .34) > .6 ? .8 : .4, v = .175 + d / 2, k = (KERB - DROP.low) / (DROP.to - DROP.from); decals.add('tile_buttons', r.x + r.nx * v, r.z + r.nz * v, yaw, r.ramp ? { length: d, width: 2.4, y: DROP.low + (v - DROP.from) * k, tilt: k } : { length: d, width: 2.4, y: KERB });
      if (r.ramp && r.room > 3 && !S.resolve({ x: r.x + r.nx * 2.2, z: r.z + r.nz * 2.2 }, .5)) { const l = Math.floor((Math.min(4.4, r.room - 1.5)) / .8) * .8; if (l > 0) decals.add('tile_ribs', r.x + r.nx * (1.18 + l / 2), r.z + r.nz * (1.18 + l / 2), yaw, { length: l, width: .8, y: KERB }); } }
    yield; this.banks.add(c); this.stir(c);
  }
  *remove(c) { for (const q of c.cross || []) if (!q.far) this.cross.take(q, q.x, q.z, q.x, q.z); for (const b of c.stops || []) this.halts.take(b, b.x, b.z, b.x, b.z); for (const m of c.paint || []) this.paint.delete(m); this.rubber.remove(c); this.decals.leave(c); this.banks.remove(c); c.cross = c.stops = c.paint = null; }
  /** The pictures of the road round the rider are drawn again if this cell is in them. */
  stir(c) { const [x, z] = this.map.at; if (Math.abs(c.x - x) < 600 && Math.abs(c.z - z) < 600) { this.map.at = [1e9, 1e9]; this.decals.again(); } }
}
