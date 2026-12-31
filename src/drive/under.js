import { KERB } from '../ground.js';
import { ramp } from '../road/ride.js';
import { RADIUS } from './body.js';
import { rough } from './rough.js';

const NEAR = .45, REACH = Math.sqrt(2 * RADIUS * KERB - KERB * KERB), CELL = 4, FRESH = 1.5, NONE = [], cut = new WeakMap();
/** The kerbstones of a tile in squares of 4 m, because every wheel asks 240 times a second. */
function squares(tile) {
  let m = cut.get(tile); if (m) return m; cut.set(tile, m = new Map());
  for (const l of tile.kerbs) for (let k = 2; k < l.length; k += 2) {
    const s = [l[k - 2], l[k - 1], l[k], l[k + 1]]; if (s[0] === s[2] && s[1] === s[3]) continue;
    for (let i = Math.floor((Math.min(s[0], s[2]) - NEAR) / CELL); i <= Math.floor((Math.max(s[0], s[2]) + NEAR) / CELL); i++) for (let j = Math.floor((Math.min(s[1], s[3]) - NEAR) / CELL); j <= Math.floor((Math.max(s[1], s[3]) + NEAR) / CELL); j++) { const c = i * 65536 + j; m.has(c) ? m.get(c).push(s) : m.set(c, [s]); }
  }
  return m;
}

/** What lies under the wheels of one car: the kind of ground and its height, along the drawn kerbs and not the half-metre squares of streets.surface(). */
export class Under {
  constructor(streets) { this.streets = streets; this.x = this.z = Infinity; this.laid = ''; }
  /** Looks what the street here is made of. Once a step is enough. */
  look(x, z) { if (Math.abs(x - this.x) + Math.abs(z - this.z) < FRESH) return this; this.x = x; this.z = z; this.laid = this.streets.wear?.(x, z)?.kind || ''; return this; }
  kind(x, z) { return this.deep && this.streets.tunnels?.on ? 0 : this.streets.surface(x, z); }
  /** How high the lowest point of a wheel stands with its hub over x, z: a tyre meets a kerb a hand before the hub is above it. kind: what kind() said. */
  height(x, z, kind = this.kind(x, z)) {
    if (this.deep) { const y = this.streets.tunnels?.height(x, z); if (y != null) return y; }
    const T = this.streets.g.tile, tile = this.streets.g.tiles.get(Math.floor(x / T) + ',' + Math.floor(z / T)); let y = this.streets.height(x, z); if (!tile || y !== 0 && y !== KERB) return kind < 0 ? 0 : y;
    if (tile.ramps?.length) { const d = ramp(tile, x, z); if (d !== null) return d; }
    let best = NEAR * NEAR, side = 0; for (const s of squares(tile).get(Math.floor(x / CELL) * 65536 + Math.floor(z / CELL)) || NONE) {
      const dx = s[2] - s[0], dz = s[3] - s[1], px = x - s[0], pz = z - s[1], t = Math.min(1, Math.max(0, (px * dx + pz * dz) / (dx * dx + dz * dz))), ex = px - dx * t, ez = pz - dz * t, d = ex * ex + ez * ez;
      if (d < best) { best = d; side = pz * dx - px * dz; }
    }
    if (side > 0) y = KERB; else if (side < 0) y = best < REACH * REACH ? KERB + Math.sqrt(RADIUS * RADIUS - best) - RADIUS : 0;
    return y;
  }
  rough(x, z, kind) { return rough(x, z, kind, this.laid); }
}
