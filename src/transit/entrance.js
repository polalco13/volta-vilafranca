// The way down. Far off an entrance is the model of src/models/metro_entrada.js with its painted well. When the station below it stands, the card is taken away, the pavement is cut open with a stencil, and the real steps show through the hole: the same mesh that is walked on, and that is seen from below a moment later.
import { BCN } from '../city.js';
import * as THREE from 'three'; import { H } from '../land.js'; import { BUILT, doors, stand } from './doors.js'; import { WELL } from './kit/halls.js'; import { GONE } from '../models/metro_entrada.js'; import { GATE, beyond, level } from './gate.js';
import { T } from './timetable.js';
const NEAR = 75, FAR = 240, HOLE = 45; // metres: a station is built, is let go, shows its steps
const RAIL = BCN ? 'Metro' : 'Station';

function stairs(m) {
  if (m.tall) return [-.06, m.step ?? 2.6].map(d => ({ x: m.x + Math.sin(m.yaw) * d + Math.cos(m.yaw) * (m.lane || 0), z: m.z - Math.cos(m.yaw) * d + Math.sin(m.yaw) * (m.lane || 0), y: m.top })); // lane: gates stand close behind the door, and one of them lies so far to the right of its middle
  const flights = m.S.floors.pieces.filter(q => q.zone === m.zone && q.steps).map(q => {
    const a = { x: q.ax, z: q.az, y: q.y0 }, b = { x: q.ax + q.ux * q.l, z: q.az + q.uz * q.l, y: q.y1 };
    return a.y > b.y ? [a, b] : [b, a];
  }).sort(([a], [b]) => b.y - a.y);
  const path = [];
  for (const [top, base] of flights) {
    const last = path.at(-1);
    if (!last) {
      if (Math.abs(m.top - top.y) > .4 || Math.hypot(m.x - top.x, m.z - top.z) > (m.open || WELL.open) / 2 + .5) continue;
      path.push(top);
    } else if (Math.hypot(last.x - top.x, last.z - top.z) > 2 || Math.abs(last.y - top.y) > .3) break;
    path.push(base);
    if (m.top - base.y >= 4.5) break;
  }
  return path;
}

export class Entrances {
  constructor(below) {
    this.b = below; this.t = 9; this.held = new Set(); this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; below.street.add(this.group); const all = new THREE.BufferGeometry(); all.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const flat = new THREE.PlaneGeometry(WELL.half * 2, WELL.open).rotateX(-Math.PI / 2), mark = (o, vs, fs) => { const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, colorWrite: false, stencilWrite: true, ...o }); m.landKind = 3; return m; };
    this.lid = new THREE.Mesh(flat, mark({ depthWrite: false, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }, 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', 'void main() { gl_FragColor = vec4(0.); }')); this.lid.renderOrder = 50;
    this.pit = new THREE.Mesh(all, mark({ depthFunc: THREE.AlwaysDepth, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc }, 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', 'void main() { gl_FragDepth = 1.; gl_FragColor = vec4(0.); }')); this.pit.renderOrder = 51; this.pit.frustumCulled = false; this.leaf = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.lid.material); this.leaf.renderOrder = 50; for (const m of [this.lid, this.leaf, this.pit]) { m.visible = false; below.street.add(m); }
    this.shown = this.waiting = null;
    below.foot.more.push(this);
  }
  /** Before she moves: stations come and go, and she passes from the pavement to the steps and back. */
  update(dt) {
    const { b } = this, F = b.foot, p = F.pos; if ((this.t += dt) > .4) { this.t = 0; const near = new Map(); if (F.on && !b.temple?.hushed) for (const d of doors()) { const r = Math.hypot(d.x - p.x, d.z - p.z); if (r < FAR && r < (near.get(d.station) ?? 1e9)) near.set(d.station, r); } for (const [id, r] of [...near].sort((a, b) => a[1] - b[1]).slice(0, 2)) if (r < NEAR && !F.car && !b.stations.has(id)) { this.held.add(id); b.need(id).catch(() => {}); } for (const id of this.held) if (!near.has(id) && !b.tunnelWalk?.keeps(id) && ![...b.here].some(S => S.id === id && (S.floors === F.floor || S.floors === F.from || F.car?.lift?.S === S))) { this.held.delete(id); b.drop(id); } }
    const door = this.approach(true);
    if (this.waiting && this.waiting !== door) this.waiting = null;
    if (!F.on || !F.floor || F.car || F.act) return;
    for (const m of b.mouths) {
      if (F.floor !== m.S.floors || F.floor.now !== m.zone || F.y < m.top - 1.5) continue;
      const dx = p.x - m.x, dz = p.z - m.z, s = Math.sin(m.yaw), c = Math.cos(m.yaw);
      if (dx * s - dz * c + (m.tall ? 0 : (m.open || WELL.open) / 2) >= -.42 || Math.abs(dx * c + dz * s) > (m.half || WELL.half)) continue;
      F.land(null); b.told(m, false);
      F.ui.toast('↑ Floor 0', 'Street', '', 1800);
      break;
    }
  }
  landing(p) {
    const door = this.nearestStairs(p);
    return door && `${RAIL} · ${T.stations.get(door.station)?.name || 'Stairs'}`;
  }
  approach(block = false) {
    const F = this.b.foot;
    if (!F.on || F.away || F.act || F.shot || F.loss.indoors) return null;
    const door = this.nearestStairs(F.pos, block);
    return F.air || F.dip || F.ask.open ? null : door;
  }
  nearestStairs(p, block = false) {
    const b = this.b;
    let best = null, distance = 3.5;
    for (const d of doors()) {
      if (d.kind === 2 || Math.abs(d.x - p.x) > 9 || Math.abs(d.z - p.z) > 9) continue;
      const m = b.mouths.find(q => q.id === d.id && q.station === d.station);
      if (!m && [...b.here].some(S => S.id === d.station)) continue;
      const { x, z, yaw } = m || d, half = m?.half ?? BUILT[d.id]?.[0] ?? (level(d) ? GATE.half : WELL.half), length = level(d) ? 0 : m?.open ?? (BUILT[d.id] ? BUILT[d.id][1] * 2 : WELL.open);
      const dx = p.x - x, dz = p.z - z, s = Math.sin(yaw), c = Math.cos(yaw), side = Math.abs(dx * c + dz * s);
      let along = dx * s - dz * c + length / 2;
      if (block && side < half && along > -.3 && along < length) {
        p.x -= s * (along + .3); p.z += c * (along + .3); along = -.3;
      }
      if (along > .3 || side > half + .8) continue;
      const r = Math.hypot(along, side);
      if (r < distance) { best = d; distance = r; }
    }
    return best;
  }
  hint() {
    const d = this.approach();
    if (!d) return '';
    if (this.waiting === d) return '<span class="metro-stairs">Opening the station…</span>';
    const name = T.stations.get(d.station)?.name?.replace(/[<&]/g, '');
    return `<kbd class="tap">E</kbd> <b class="metro-stairs">${level(d) ? 'Into the metro' : `↓ ${RAIL} stairs`}</b>${name ? ' · ' + name : ''}`;
  }
  key(k) {
    if (k !== 'use') return false;
    const d = this.approach();
    if (!d) return false;
    if (this.waiting === d) return true;
    const b = this.b, m = b.mouths.find(q => q.id === d.id && q.station === d.station);
    if (m) return this.descend(m);
    this.waiting = d;
    if (!b.stations.has(d.station)) this.held.add(d.station);
    b.hasten(d.station).then(S => {
      if (this.waiting !== d) return;
      this.waiting = null;
      const mouth = S.mouths.find(q => q.id === d.id);
      if (mouth && S.live && b.G.mode === 'ride' && this.approach() === d) this.descend(mouth);
    }, () => {
      if (this.waiting !== d) return;
      this.waiting = null;
      b.foot.ui.toast('Station unavailable', 'Press E to try again.', '', 2600);
    });
    return true;
  }
  descend(m) {
    const path = stairs(m), F = this.b.foot, p = F.pos, walk = this.b.G.walk, speed = 2.2;
    if (!path.length) return false;
    const length = path.reduce((total, point, i) => {
      const from = path[i - 1] || p;
      return total + Math.hypot(point.x - from.x, point.z - from.z);
    }, 0);
    F.bike.look = 0;
    F.start('stairs', length / speed, {
      move: (t, dt) => {
        let left = speed * dt;
        while (path.length) {
          const to = path[0], dx = to.x - p.x, dz = to.z - p.z, distance = Math.hypot(dx, dz);
          const step = Math.min(distance, left);
          if (distance > .001) {
            walk.head = F.yaw = Math.atan2(dx, -dz);
            F.v = speed;
            F.stride(F.push(step), dt);
          }
          if (left < distance) break;
          if (!F.floor) {
            F.land(m.S.floors);
            F.y = to.y; walk.head = F.yaw = m.yaw;
            m.S.floors.now = m.zone; this.b.told(m, true);
          }
          left -= step; path.shift();
        }
        F.bike.camPitch = -.42 * Math.min(1, t * 3, Math.max(0, length / speed - t) * 2);
      },
      end: () => {
        F.v = 0;
        if (F.floor === m.S.floors) F.ui.hint(`<b class="metro-stairs">↓ Floor -1</b> · ${m.S.facts.name.replace(/[<&]/g, '')}`, 2400);
      }
    });
    return true;
  }
  /** Shows the hole of one mouth in the street, or none. */
  open(m) {
    if (m && m.S.live === false) m = null; if (this.shown !== m) { if (this.shown) this.close(); this.shown = m; if (m) { const q = stand(m.door); GONE.value.set(q.x, q.z, 1.5, m.tall ? 0 : 1); if (m.tall) { this.leaf.position.set(m.x, m.top + m.tall / 2, m.z); this.leaf.rotation.y = -m.yaw; this.leaf.scale.set(2 * m.half, m.tall, 1); } this.lid.position.set(m.x, m.top + .02, m.z); this.lid.rotation.y = -m.yaw; this.lid.scale.set((m.half || WELL.half) / WELL.half, 1, (m.open || WELL.open) / WELL.open); this.group.matrix.copy(m.S.group.matrixWorld); this.group.matrixWorldNeedsUpdate = true; m.meshes = []; const Z = m.S.floors.round(m.zone, 1); for (const z of Z) for (const o of m.S.zones.get(z) || []) if (z === m.zone || /^h/.test(z)) { m.meshes.push([o, o.parent, o.material, o.renderOrder]); this.group.add(o); o.visible = true; o.renderOrder = 52; for (const q of [o.material]) { q.stencilWrite = true; q.stencilRef = 1; q.stencilFunc = THREE.EqualStencilFunc; } } } else GONE.value.w = 0; }
    this.lid.visible = !!m && !m.tall; this.leaf.visible = !!m?.tall; this.pit.visible = !!m; this.b.hero.renderOrder = m && Math.hypot(m.x - this.b.foot.pos.x, m.z - this.b.foot.pos.z) < 12 ? 53 : 0;
  }
  close() { const m = this.shown; if (!m) return; for (const [o, parent, q, n] of m.meshes) { parent.add(o); o.renderOrder = n; q.stencilWrite = false; q.stencilFunc = THREE.AlwaysStencilFunc; } m.meshes = null; this.shown = null; }
  /** The mouth whose hole should be open for this eye. */
  pick(x, z) { let b = null, bd = HOLE; for (const m of this.b.mouths) { const d = Math.hypot(m.x - x, m.z - z); if (d < bd) { bd = d; b = m; } } return b; }
}
/** May the opening of a mouth be in the picture? eye: its true height. */
export function seen(m, camera, eye) { { const dx = camera.position.x - m.x, dz = camera.position.z - m.z; if (Math.abs(dx * Math.cos(m.yaw) + dz * Math.sin(m.yaw)) > (m.half || WELL.half) + 1.4) return false; } /* a corridor that runs back beside its own stairs does not look up through them */ const q = camera.matrixWorld.elements, f = [-q[8], -q[9], -q[10]]; let hit = false; if (m.tall) { for (const u of [-1, 0, 1]) for (const h of [0, m.tall]) { const x = m.x + Math.cos(m.yaw) * u * m.half - camera.position.x, z = m.z + Math.sin(m.yaw) * u * m.half - camera.position.z, y = m.top + h - eye, l = Math.hypot(x, y, z) || 1; if (l < 1.2 || (x * f[0] + y * f[1] + z * f[2]) / l > .5) hit = true; } return hit; } for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const x = m.x + Math.cos(m.yaw) * u * (m.half || WELL.half) + Math.sin(m.yaw) * v * (m.open || WELL.open) / 2 - camera.position.x, z = m.z + Math.sin(m.yaw) * u * (m.half || WELL.half) - Math.cos(m.yaw) * v * (m.open || WELL.open) / 2 - camera.position.z, y = m.top - eye, l = Math.hypot(x, y, z) || 1; if (l < 1.2 || (x * f[0] + y * f[1] + z * f[2]) / l > .5) hit = true; } return hit; }
export { H };
