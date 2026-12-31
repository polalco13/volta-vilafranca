import { clamp } from '../../data.js';
import { isReady } from '../../outline.js';
import { CLIENTS, KITCHENS } from './clients.js';

/** Metres: from the player to the kitchen, and between any two places of a round. */
const FETCH = [60, 700], APART = [250, 900];
/** The ring of a stop next to that of a taxi, and how near to its middle one stops. */
const SIZE = .62;
const EATS = new Set(['bar', 'restaurant', 'cafe']);
const between = (d, [a, b]) => d >= a && d <= b, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const mix = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };

/** Nothing parked between a place in the road and one on the pavement. */
function open(S, x, z, u, v) {
  const n = Math.ceil(Math.hypot(u - x, v - z) / .4);
  for (let i = 1; i <= n; i++) {
    const p = { x: x + (u - x) * i / n, z: z + (v - z) * i / n };
    if (S.bumpPosts({ ...p }, .3)) return false;
    for (const c of S.parking.stood.near(p.x, p.z, 6)) {
      const dx = p.x - c.x, dz = p.z - c.z;
      if (Math.abs(dx * c.fx + dz * c.fz) < c.hl + .3 && Math.abs(dx * c.fz - dz * c.fx) < c.hw + .3) return false;
    }
  }
  return true;
}

/** A place to stop on street e near s, on the side of the houses it is for, where somebody on the pavement can walk up between the parked cars. side: 1 right, -1 left. */
function kerbside(drive, e, s, side) {
  const S = drive.streets, half = S.w[e] / 2;
  if (!S.name[e] || !S.rank[e] || S.rank[e] > 5 || S.len[e] < 32 || half < 2) return null;
  for (let i = 0; i < 29; i++) {
    const at = s + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .8;
    if (at < 14 || at > S.len[e] - 14) continue;
    const c = S.at(e, at, {}), nx = -c.dz * side, nz = c.dx * side, room = S.parking.room(e, at)[side > 0 ? 1 : 0], off = Math.max(0, room - 1.7);
    const x = c.x + nx * off, z = c.z + nz * off, u = c.x + nx * (half + .9), v = c.z + nz * (half + .9);
    if (S.surface(x, z) !== 0 || S.surface(u, v) !== 1 || S.resolve({ x, z }, 1.8) || S.resolve({ x: u, z: v }, .35) || !open(S, x, z, u, v)) continue;
    // the side lanes of the wide avenues say so in brackets
    const plain = n => n.replace(/ \(.*/, ''), name = plain(S.names[S.name[e] - 1]), cross = plain(S.where(u, v, c.dx, c.dz).cross);
    return { x, z, dx: c.dx, dz: c.dz, nx, nz, side, half: half - off, size: SIZE, name, by: cross === name ? '' : cross };
  }
  return null;
}

/** An address about so far from a place: a door in a wall of houses, not a park or a building site. */
function address(drive, from, angle, distance) {
  const S = drive.streets, x = from.x + Math.sin(angle) * distance, z = from.z - Math.cos(angle) * distance;
  if (!isReady(x, z)) return null;
  const road = S.nearest(x, z, 70, 5);
  if (!road) return null;
  for (const side of mix([1, -1])) {
    const p = kerbside(drive, road.e, clamp(road.s, 14, S.len[road.e] - 14), side);
    if (p && !S.clear(p.x, p.z, p.x + p.nx * (p.half + 14), p.z + p.nz * (p.half + 14)) && drive.gps().within(p.x, p.z)) return p;
  }
  return null;
}

/** The kitchens near by that have a door on the street, as the fronts themselves say (src/facade/chains.js), nearest first but not always the same. */
function kitchens(drive) {
  const L = [], b = drive.body;
  for (const c of drive.cells.live.values()) for (const u of c.shops || []) {
    const f = EATS.has(u.kind) && u.real && u.front;
    if (!f || f.shut) continue;
    const d = far(f, b);
    if (between(d, FETCH)) L.push({ u, f, key: d + Math.random() * 260 });
  }
  return L.sort((a, b) => a.key - b.key);
}
/** Where to stop for a shop front: on its own side of the street, in sight of its door. */
function counter(drive, f) {
  const S = drive.streets, x = f.x + f.nx, z = f.z + f.nz, road = S.nearest(x, z, 24, 5);
  if (!road) return null;
  const p = kerbside(drive, road.e, road.s, (x - road.x) * -road.dz + (z - road.z) * road.dx > 0 ? 1 : -1);
  return p && far(p, f) < 30 && S.clear(x, z, p.x, p.z) && drive.gps().within(p.x, p.z) ? p : null;
}

/** Up to three rounds to choose from: { place, pickup, way: metres to it, drops: [{ ...stop, client, fee }], legs, fee }. legs[i][j]: metres by road from stop i to drop j, the kitchen being the last i. */
export async function rounds(drive) {
  const gps = drive.gps(), L = [], { x, z, yaw } = drive.body;
  await gps.tiles.ready;
  // metres by road; a way that ends short of the place (a quay behind a barrier) is none
  const route = async (a, b, heading) => {
    const way = await gps.tiles.ask('way', { from: [a.x, a.z], to: [b.x, b.z], mode: 'car', heading });
    return way && Math.hypot(way.pts.at(-4) - b.x, way.pts.at(-3) - b.z) < b.half + 12 ? way.len : Infinity;
  };
  const seen = new Set();
  const plan = async (place, pickup) => {
    if (!pickup || seen.has(place) || L.some(r => far(r.pickup, pickup) < 60)) return;
    const way = await route({ x, z }, pickup, yaw);
    if (way > 1500) return;
    const drops = [];
    let angle = Math.random() * 7;
    for (let i = 0; i < 90 && drops.length < 3; i++, angle += 2.4) {
      const p = address(drive, pickup, angle, 280 + Math.random() * 420);
      if (p && drops.every(q => q.name !== p.name) && [pickup, ...drops].every(q => between(far(p, q), APART))) drops.push(p);
    }
    if (drops.length < 3) return;
    // every order of the three has to be possible
    const legs = await Promise.all([...drops, pickup].map(a => Promise.all(drops.map(b => a === b ? 0 : route(a, b)))));
    if (legs.flat().some(m => m > 2200)) return;
    seen.add(place);
    const clients = mix([...CLIENTS]);
    drops.forEach((p, i) => Object.assign(p, { client: clients[i], fee: Math.round(3 + legs[3][i] / 220) }));
    L.push({ place, pickup: { ...pickup, name: place, street: pickup.name }, way, drops, legs, fee: drops.reduce((n, p) => n + p.fee, 0) });
  };
  for (const { u, f } of kitchens(drive).slice(0, 40)) if (L.length < 3) await plan(u.name, counter(drive, f));
  if (!L.length) for (const [i, name] of mix([...KITCHENS]).entries()) if (!L.length) await plan(name, address(drive, { x, z }, yaw + i * 2.4, 80 + Math.random() * 170));
  return L;
}
