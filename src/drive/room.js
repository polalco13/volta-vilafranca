const TALL = 5.2, ROOF = 1.52, OVER = .34, NEAR = 1.5, LEAN = 3.4;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/** Where a ray from x, z along dx, dz comes within r of the wall from ax, az to bx, bz; Infinity if never. */
function toWall(x, z, dx, dz, r, ax, az, bx, bz) {
  const len = Math.hypot(bx - ax, bz - az) || 1e-6, ux = (bx - ax) / len, uz = (bz - az) / len, px = x - ax, pz = z - az, off = pz * ux - px * uz, go = dz * ux - dx * uz; let best = Infinity;
  if (go * off < 0) { const s = Math.max(0, (Math.abs(off) - r) / Math.abs(go)), k = (px + dx * s) * ux + (pz + dz * s) * uz; if (k >= 0 && k <= len) best = s; }
  for (const [cx, cz] of [[ax, az], [bx, bz]]) { const ex = cx - x, ez = cz - z, along = ex * dx + ez * dz, d2 = ex * ex + ez * ez - along * along; if (along > 0 && d2 < r * r) best = Math.min(best, Math.max(0, along - Math.sqrt(r * r - d2))); }
  return best;
}
/** The same for a box [x, z, forward x, forward z, half length, half width]. */
function toBox(x, z, dx, dz, r, [bx, bz, fx, fz, hl, hw]) {
  let from = 0, to = Infinity;
  for (const [ax, az, half] of [[fx, fz, hl + r], [-fz, fx, hw + r]]) { const p = (x - bx) * ax + (z - bz) * az, v = dx * ax + dz * az; if (Math.abs(v) < 1e-6) { if (Math.abs(p) > half) return Infinity; continue; } const a = (-half - p) / v, b = (half - p) / v; from = Math.max(from, Math.min(a, b)); to = Math.min(to, Math.max(a, b)); }
  return to > from ? from : Infinity;
}

/** Where a camera beside a car has room. */
export class Room {
  constructor(streets, traffic) { this.streets = streets; this.traffic = traffic; }

  /** Everything on wheels round x, z, as boxes; `mine` is left out. */
  *cars(x, z, reach, mine) {
    const T = this.traffic, near = (o, l) => Math.abs(o.x - x) < reach + l && Math.abs(o.z - z) < reach + l;
    for (const v of T.v) { const k = T.types[v.t]; if (!v.gone && near(v, k.L / 2)) yield [v.x, v.z, Math.sin(v.yaw), -Math.cos(v.yaw), k.L / 2, k.w]; }
    for (const L of [T.loose, T.racers, T.police || []]) for (const { loose: b } of L) if (b && b !== mine && near(b, b.hl)) yield [b.x, b.z, b.fx, b.fz, b.hl, b.hw];
    for (const q of this.streets.parking?.boxes.near(x, z, reach) || []) yield q;
  }

  /** How many metres one can go from x, z along dx, dz without coming within r of a house or something one cannot see over. low: cars are in the way too. */
  open(x, z, dx, dz, far, { r = .34, low = false, mine = null } = {}) {
    const S = this.streets, mx = x + dx * far / 2, mz = z + dz * far / 2; let best = far;
    for (const i of S.solid.near(mx, mz, far / 2 + r)) { if (S.mouths?.has(i)) continue; const w = S.side(i); best = Math.min(best, toWall(x, z, dx, dz, r, w[0], w[1], w[2], w[3])); }
    if (low) for (const [px, pz, radius] of S.posts.near(mx, mz, far / 2 + r)) best = Math.min(best, toWall(x, z, dx, dz, r + radius, px, pz, px, pz));
    for (const b of this.cars(mx, mz, far / 2 + r, mine)) if (low || b[4] * 2 > TALL) best = Math.min(best, toBox(x, z, dx, dz, r, b));
    return best;
  }

  /** How high an eye at x, z has to be to pass over the cars there; it begins to rise before it reaches them. */
  over(x, z, mine) {
    let most = 0;
    for (const [bx, bz, fx, fz, hl, hw] of this.cars(x, z, NEAR, mine)) { if (hl * 2 > TALL) continue; const rx = x - bx, rz = z - bz, gap = Math.hypot(Math.max(0, Math.abs(rx * fx + rz * fz) - hl), Math.max(0, Math.abs(rx * -fz + rz * fx) - hw)), k = 1 - clamp(gap / NEAR, 0, 1); most = Math.max(most, (ROOF + OVER) * k * k * (3 - 2 * k)); }
    return most;
  }

  /** How much nearer an eye d metres from x, z along dx, dz has to come to stay before a trunk or post and not in it. */
  before(x, z, dx, dz, d) {
    let most = 0;
    for (const [px, pz, r] of this.streets.posts.near(x + dx * d, z + dz * d, 1.4)) { const rx = px - x, rz = pz - z, along = rx * dx + rz * dz, off = Math.abs(rz * dx - rx * dz), room = along - Math.min(r, .6) - .32; if (room > d || along < d - .9 || room < 1.5) continue; const k = 1 - clamp((off - r - .14) / .34, 0, 1); most = Math.max(most, (d - room) * k * k * (3 - 2 * k)); }
    return most;
  }

  /** Is there room for an eye at x, z: no wall, post or car within r? high: it stands above cars. */
  free(x, z, r = .35, { high = false, mine = null } = {}) {
    for (const i of this.streets.solid.near(x, z, r)) { const [ax, az, bx, bz] = this.streets.side(i), ex = bx - ax, ez = bz - az, k = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1), 0, 1); if (Math.hypot(x - ax - ex * k, z - az - ez * k) < r) return false; }
    for (const [px, pz, q] of this.streets.posts.near(x, z, r)) if (Math.hypot(x - px, z - pz) < r + q) return false;
    for (const [bx, bz, fx, fz, hl, hw] of this.cars(x, z, r, mine)) if ((!high || hl * 2 > TALL) && Math.abs((x - bx) * fx + (z - bz) * fz) < hl + r && Math.abs((z - bz) * fx - (x - bx) * fz) < hw + r) return false;
    return true;
  }

  /** How far to step to the right, seen along dx, dz, to pass the trunks and posts near x, z. It begins well before they are reached. */
  aside(x, z, dx, dz) {
    let push = 0;
    for (const [px, pz, r] of this.streets.posts.near(x, z, LEAN)) { const rx = px - x, rz = pz - z, along = rx * dx + rz * dz, side = rz * dx - rx * dz, need = Math.min(1.2, r + .38) - Math.abs(side); if (need <= 0 || Math.abs(along) > LEAN) continue; const u = 1 - (along / LEAN) ** 2, q = -(Math.sign(side) || 1) * need * Math.min(1, u * 1.6); if (Math.abs(q) > Math.abs(push)) push = q; }
    return push;
  }
}
