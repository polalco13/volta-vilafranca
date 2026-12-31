import { bridgeHeight, bridgePath } from './terminals/bridge.js';
import { laneHeight } from '../passeig/pavement.js';

const gate = { id: 'europa', x: 949.1, z: 2452.4, width: 14, bearing: 115.75, offset: 85 };

function stopLines({ x, z, width, bearing, offset = 6 }) {
  const a = bearing * Math.PI / 180;
  const dx = Math.sin(a), dz = -Math.cos(a);
  return [-1, 1].map(s => ({ x: x + s * dx * offset, z: z + s * dz * offset, dx: -dx * s, dz: -dz * s, r: width / 2 + 2.4 }));
}

export function crossings(streets) {
  const active = new Map(), sides = [];
  const wall = (...line) => streets.wall(...line);
  const remove = id => streets.removeWall(id);
  for (const sign of [-1, 1]) {
    let last;
    for (let i = 2; i < bridgePath.length - 1; i++) {
      const [x, z] = bridgePath[i - 1], [u, v] = bridgePath[i];
      const scale = sign * 6.3 / Math.hypot(u - x, v - z);
      const a = (v - z) * scale, b = (x - u) * scale;
      const end = [u + a, v + b];
      sides.push(wall(...(last ?? [x + a, z + b]), ...end));
      last = end;
    }
  }
  function update(closed, gates = []) {
    gate.active = closed;
    for (const q of [gate, ...gates]) {
      const old = active.get(q.id);
      if (!!old === !!q.active) continue;
      if (old) {
        old.forEach(l => remove(l.wall));
        active.delete(q.id);
      } else {
        const lines = stopLines(q);
        for (const l of lines) {
          const { x, z, dx, dz, r } = l;
          l.wall = wall(x - dz * r, z + dx * r, x + dz * r, z - dx * r);
        }
        active.set(q.id, lines);
      }
    }
    streets.stopLine = active.size ? stopLine : null;
  }
  function stopLine(v, half) {
    for (const lines of active.values()) for (const l of lines) {
      const x = l.x - v.x, z = l.z - v.z;
      if (Math.abs(x) > 65 || Math.abs(z) > 65) continue;
      const dot = v.B[2] * l.dx + v.B[3] * l.dz;
      if (dot < .42) continue;
      const d = (x * l.dx + z * l.dz) / dot;
      if (d < 0 || Math.abs(x * v.B[3] - z * v.B[2]) > l.r * dot) continue;
      const room = Math.max(0, d - half - .45);
      v.bar = Math.min(v.bar, room);
      if (room + 1.5 < v.gap) {
        v.gap = room + 1.5;
        v.held = 1;
        v.gv = 0;
      }
    }
  }
  streets.atCrossing = (x, z, margin = 0) => {
    for (const [a, b] of active.values()) {
      const dx = x - a.x, dz = z - a.z;
      if (Math.abs(dx * a.dz - dz * a.dx) > a.r + margin) continue;
      if (dx * a.dx + dz * a.dz >= -margin && (x - b.x) * b.dx + (z - b.z) * b.dz >= -margin) return true;
    }
    return false;
  };
  streets.deck = (x, z) => bridgeHeight(x, z) ?? laneHeight(x, z);
  function dispose() {
    delete streets.deck;
    streets.stopLine = streets.atCrossing = null;
    sides.forEach(remove);
    for (const lines of active.values()) lines.forEach(l => remove(l.wall));
    active.clear();
  }
  return { update, dispose };
}
