const HORIZON = 3.5;

function* positions(o, fx, fz) {
  yield { x: o.x, z: o.z, fx, fz, t: 0 };
  if (!(o.v > .4)) return;
  if (o.c && o.P) {
    const P = o.P;
    let t = 0;
    for (let i = 4; i < o.c * 4; i += 4) {
      t += Math.hypot(P[i] - P[i - 4], P[i + 1] - P[i - 3]) / o.v;
      if (t > HORIZON) break;
      yield { x: P[i], z: P[i + 1], fx: P[i + 2], fz: P[i + 3], t };
    }
  } else {
    for (let t = .2; t <= HORIZON; t += .2) yield { x: o.x + fx * o.v * t, z: o.z + fz * o.v * t, fx, fz, t };
  }
}

/** At centre distance m, return the nearest conflict or null. Gap starts at the front bumper (m); speed is along the lane (m/s), zero for a crossing. */
export function yieldToTraffic(drive, path, m) {
  const { body, traffic } = drive, pace = Math.max(3, body.v);
  const reach = Math.min(path.len - m, 55), lane = [];
  if (reach <= 0) return null;
  for (let d = 0; d < reach; d += 1.5) lane.push({ ...path.at(m + d), d });
  lane.push({ ...path.at(m + reach), d: reach });
  const start = lane[0], us = { e: start.e, B: [start.x, start.z, start.dx, start.dz] };
  let best = null;

  function watch(o, dx, dz, hl, hw, walking = false) {
    if (o.gone || o.hidden || (o.x - start.x) ** 2 + (o.z - start.z) ** 2 > (reach + body.hl + hl + o.v * HORIZON) ** 2) return;
    if (walking) {
      const x = o.x - body.x, z = o.z - body.z;
      const beside = Math.abs(z * body.fx - x * body.fz) >= body.hw + .4;
      const ahead = x * body.fx + z * body.fz - body.hl;
      if (beside && ahead < .3 && (dx * body.fx + dz * body.fz) * o.v <= body.speed + .25) return;
    }
    const margin = hw < .5 ? .5 : .08;
    for (const { x, z, fx, fz, t } of positions(o, dx, dz)) {
      let p, nearest = Infinity;
      for (const q of lane) {
        const dist = (q.x - x) ** 2 + (q.z - z) ** 2;
        if (dist < nearest) { nearest = dist; p = q; }
      }
      const rx = x - p.x, rz = z - p.z, along = p.d + rx * p.dx + rz * p.dz;
      const c = fx * p.dx + fz * p.dz, s = Math.abs(fz * p.dx - fx * p.dz);
      if (along <= 0 || Math.abs(rz * p.dx - rx * p.dz) >= body.hw + hw * Math.abs(c) + hl * s + margin) continue;
      if (Math.abs(rz * fx - rx * fz) >= hw + body.hw * Math.abs(c) + body.hl * s + margin) continue;
      const half = hl * Math.abs(c) + hw * s, gap = Math.max(0, along - body.hl - half);
      if (gap > reach || best && gap >= best.gap) continue;
      if (!walking && c > .6) {
        if (!t) best = { gap, speed: Math.max(0, o.v * c), reason: 'Traffic' };
        return;
      }
      if (o.v > .4 && gap > pace * (t + .65)) continue;
      const priority = hw < .5 || o.B && us.e >= 0 && (traffic.yields(us, o) || traffic.s.rank[us.e] > traffic.s.rank[o.e]);
      if (t > (along + body.hl + half) / pace + (priority ? 1 : .35)) continue;
      best = { gap, speed: 0, reason: 'Crossing' };
      return;
    }
  }

  for (const v of traffic.v) {
    if (v.below || v === drive.car || v.loose === body) continue;
    const kind = traffic.types[v.t];
    watch(v, Math.sin(v.yaw), -Math.cos(v.yaw), kind.L / 2, kind.w);
  }
  for (const r of traffic.riders) {
    if (!r.below && r !== drive.outline && r !== traffic.bike && r.body !== body) watch(r, r.fx, r.fz, r.hl, r.hw, r.hl < .5);
  }
  const crossing = new Set(traffic.people.walkingOver);
  for (const p of traffic.people.p) if (p.road || p.over || p.lead?.over) crossing.add(p);
  for (const p of crossing) watch(p, Math.sin(p.yaw), -Math.cos(p.yaw), .3, .3, true);
  return best;
}
