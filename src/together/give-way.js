const crossing = [0, .5, 1, 1.5], straight = [0];
const box = [0, 0, 0, 0, 0, 0];

export function riderBox(r, t = 0) {
  box[0] = r.x + r.fx * r.v * t;
  box[1] = r.z + r.fz * r.v * t;
  box[2] = r.fx; box[3] = r.fz;
  box[4] = r.hl; box[5] = r.hw;
  return box;
}

/** Leave room for a rider ahead and look both ways before crossing another's path. */
export function yieldToRiders(traffic, car, gap, riders = traffic.riders) {
  const b = car.B;
  car.nearRider = false;
  for (const r of riders) {
    const x = r.x - car.x, z = r.z - car.z;
    if (x * x + z * z > 45 * 45) continue;
    car.nearRider = true;
    const same = b[2] * r.fx + b[3] * r.fz;
    const ahead = x * b[2] + z * b[3] > b[4] && same > .5;
    const width = r === traffic.bike && traffic.rest > 4 ? .32 : ahead ? .8 : .5;
    for (const t of r.v > 1 && same < .8 ? crossing : straight) {
      let d = traffic.reach(car, riderBox(r, t), width, .6);
      if (!t && ahead && d < 90) d = Math.max(0, d - 2.5);
      if (d < gap) {
        gap = d;
        car.riderSpeed = t ? 0 : Math.max(0, same * r.v);
      }
    }
  }
  return gap;
}

export function closesOnRider(list, old, next, meet) {
  for (const r of list) {
    const reach = old[4] + old[5] + r.hl + r.hw + 1;
    if (Math.abs(old[0] - r.x) > reach || Math.abs(old[1] - r.z) > reach) continue;
    const b = riderBox(r), depth = meet(next, b, .12, .15);
    if (depth > 0 && depth > meet(old, b, .12, .15) + 1e-4) return true;
  }
  return false;
}

/** The first road user that will cross the pedestrian's path. */
export function approaching(list, x, z, crossing = false) {
  let first = null, soonest = Infinity;
  for (const r of list) {
    const dx = x - r.x, dz = z - r.z;
    if (r.v < .4 || dx * dx + dz * dz > 25 * 25) continue;
    const ahead = dx * r.fx + dz * r.fz;
    const extra = Math.max(0, r.hl - .92);
    if (ahead < -.3 - extra || ahead > extra + (crossing ? 4 + r.v * 1.6 : 2.5 + r.v * 1.3)) continue;
    const side = dz * r.fx - dx * r.fz;
    if (Math.abs(side) >= r.hw + (crossing ? 2.65 : .95) || ahead / r.v >= soonest) continue;
    first = r; soonest = ahead / r.v;
  }
  return first;
}

/** A car stopped on this screen may have a clear road on the sender's. Steer the picture around it without feeding that offset into the track. */
export function detour(r, cars, dt) {
  let target = 0;
  const fx = r.fx, fz = r.fz;
  for (const car of cars) {
    if (car.gone || car.hidden || !car.B) continue;
    const dx = car.x - r.x, dz = car.z - r.z;
    if (Math.abs(dx) > 16 || Math.abs(dz) > 16) continue;
    const [, , ax, az, length, width] = car.B;
    const cos = Math.abs(ax * fx + az * fz), sin = Math.abs(ax * fz - az * fx);
    const along = dx * fx + dz * fz, across = dz * fx - dx * fz;
    const gap = Math.abs(along) - (cos * length + sin * width) - (r.hl + .08);
    const clear = sin * length + cos * width + r.hw + .13;
    if (gap > 3 || Math.abs(across) >= clear || (gap > 0 && car.v > 1 && sin > .45)) continue;
    const side = Math.abs(across) < .24 && r.offset ? Math.sign(r.offset) : (across > 0 ? -1 : 1);
    const need = (across + side * clear) * (1 - Math.max(gap, 0) / 3);
    if (Math.abs(need) > Math.abs(target)) target = need;
  }
  let offset = r.offset || 0;
  offset += (target - offset) * (1 - Math.exp(-dt * (target ? 14 : 6)));
  if (Math.abs(offset) < .005) offset = 0;
  r.offset = offset;
  r.x -= offset * fz;
  r.z += offset * fx;
}
