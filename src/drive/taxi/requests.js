import { clamp } from '../../data.js';
import { PASSENGERS } from './passengers.js';

function stop(gps, from, angle, distance, used) {
  const s = gps.streets;
  for (let i = 0; i < 20; i++, angle += 2.4) {
    const road = s.nearest(from.x + Math.sin(angle) * distance, from.z - Math.cos(angle) * distance, 100, 5);
    if (!road) continue;
    const { e } = road, name = s.names[s.name[e] - 1];
    if (!name || used.has(name) || s.rank[e] === 0 || s.len[e] < 32 || s.w[e] < 5) continue;
    const point = s.at(e, clamp(road.s, 14, s.len[e] - 14));
    if (gps.within(point.x, point.z)) return { ...point, name, half: s.w[e] / 2 };
  }
}

/** Quote both legs on the car network. Re-routing during the trip never moves its deadline. */
export async function requests(drive, batch) {
  const gps = drive.gps(), { x, z, yaw } = drive.body;
  await gps.tiles.ready;
  const route = (a, b, heading) => gps.tiles.ask('way', { from: [a.x, a.z], to: [b.x, b.z], mode: 'car', heading });
  const offers = [], used = new Set();
  for (let i = 0; offers.length < 3 && i < 6; i++) {
    const angle = yaw + i * 2.4 + (Math.random() - .5) * .8;
    const pickup = stop(gps, { x, z }, angle, 170 + i * 80, used);
    if (!pickup) continue;
    used.add(pickup.name);
    const drop = stop(gps, pickup, angle + Math.random() * 2 - 1, 650 + Math.random() * 750, used);
    if (!drop) continue;
    const first = await route({ x, z }, pickup, yaw);
    if (!first || first.len < 70 || first.len > 1800) continue;
    const p = first.pts, heading = Math.atan2(p.at(-4) - p.at(-8), p.at(-7) - p.at(-3));
    const ride = await route(pickup, drop, heading);
    if (!ride || ride.len < 400 || ride.len > 3500) continue;
    const passenger = PASSENGERS[(batch * 3 + offers.length) % PASSENGERS.length];
    const target = Math.ceil(25 + first.seconds + ride.seconds * (passenger.hurry ? .78 : 1));
    offers.push({ passenger, pickup, drop, distance: first.len, target, fare: Math.round(4 + ride.len / 190) });
  }
  return offers;
}

/** Somebody on the pavement beside a stop; side: 1 for its right, -1 for its left, neither for whichever has room. */
export function waitingPassenger(drive, { x, z, dx, dz, half, side: only }, model) {
  const people = drive.traffic.people;
  if (!people.crowd || !people.B[model]) return;
  for (const side of only ? [only] : [1, -1]) for (const along of [0, 3, -3, 6, -6]) {
    const u = x + dx * along - dz * side * (half + .9), v = z + dz * along + dx * side * (half + .9);
    if (drive.streets.surface(u, v) !== 1 || drive.streets.bumpPosts({ x: u, z: v }, .35)) continue;
    const yaw = Math.atan2(x - u, v - z);
    return people.make({ id: model, x: u, z: v, yaw, mode: 'stand', home: [u, v, yaw] });
  }
}
