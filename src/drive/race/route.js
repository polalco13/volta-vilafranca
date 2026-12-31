import { project } from '../../city.js';
import { at as spotOn } from '../../play/ways.js';
import { clamp } from '../../data.js';

const STEP = 4, SIDE_ROOM = 1.6, NARROWING = 3, GRIP = 8.6, BRAKES = 6.6;
/** Metres a second on a straight road: the most a line asks for. */
export const TOP = 47;
/** Metres round the middle of a gate that count as through it: any way there is allowed. */
const WIDE = 17;
/** Metres of road behind the finish on which the cars come to a stop. */
export const RUN_OUT = 95;

/** Asks for the way from point to point and joins it to one: a way as ways.js gives it, with `gates`. ask(what): the worker of the maps. heading: where the cars look already. A race has `at` ([lat, lon]) or `points` ([x, z]). */
export async function layRoute(race, ask, heading) {
  const points = race.points || race.at.map(p => project(...p)), way = { mode: 'car', pts: [], len: 0, seconds: 0, climb: 0, lane: 0, steps: [], hills: [] }, gates = [];
  const legs = [], laps = race.laps ?? (race.elimination ? race.rivals : 0), sectors = laps ? points.length : points.length - 1, total = sectors * (laps || 1);
  for (let i = 0; i < total; i++) {
    const j = i % sectors, w = legs[j] ??= await ask('way', { from: points[j], to: points[j + 1] ?? points[0], mode: 'car', heading }); if (!w) throw new Error(`no way to gate ${i + 1} of the race ${race.id}`);
    const n = w.pts.length / 4, last = i + 1 === total, e = (n - 2) * 4; heading = Math.atan2(w.pts[e + 4] - w.pts[e], w.pts[e + 1] - w.pts[e + 5]);
    for (let k = i ? 1 : 0; k < n; k++) way.pts.push(w.pts[k * 4], w.pts[k * 4 + 1], w.pts[k * 4 + 2], w.pts[k * 4 + 3] + way.len);
    way.steps.push(...w.steps.filter(s => !s.there || last).map(s => ({ ...s, m: s.m + way.len }))); way.hills.push(...w.hills.map(h => ({ ...h, m: h.m + way.len })));
    way.len += w.len; way.seconds += w.seconds; way.climb += w.climb; gates.push({ m: way.len });
  }
  if (laps) {
    const end = spotOn(way, RUN_OUT), pts = way.pts;
    for (let k = 4; k <= end.i * 4; k += 4) pts.push(pts[k], pts[k + 1], pts[k + 2], way.len + pts[k + 3]);
    way.len += RUN_OUT; pts.push(end.x, end.z, end.o, way.len);
  } else gates.at(-1).m -= RUN_OUT;
  way.pts = Float32Array.from(way.pts); const o = {};
  for (const g of gates) { spotOn(way, Math.max(0, g.m - .5), o); Object.assign(g, { x: o.x, z: o.z, dx: o.dx, dz: o.dz, r: WIDE }); }
  return { way, gates };
}

/** The line a fast driver takes along a way: every four metres a place `x, z`, the direction `dx, dz`, the metres along the way `way` and along the line itself `m`, how far left and right of it there is road (`left`, `right`), and the speed the bends allow (`v`). */
export function racingLine(way, streets) {
  const n = Math.max(3, Math.floor(way.len / STEP)), L = [], o = {}; let hint = 0;
  for (let i = 0; i <= n; i++) {
    spotOn(way, Math.min(way.len, i * STEP), o, hint); hint = o.i; const q = streets.nearest(o.x, o.z, 3, 8); let left = 2.2, right = 2.2;
    if (q) { const e = q.e, along = q.dx * o.dx + q.dz * o.dz >= 0, half = streets.w[e] / 2, room = streets.parking ? streets.parking.room(e, q.s) : [half, half]; right = room[along ? 1 : 0]; left = room[along ? 0 : 1]; }
    L.push({ way: Math.min(way.len, i * STEP), cx: o.x, cz: o.z, dx: o.dx, dz: o.dz, lo: -Math.max(0, left - SIDE_ROOM), hi: Math.max(0, right - SIDE_ROOM), o: 0, x: 0, z: 0, left: 0, right: 0, v: TOP });
  }
  for (let i = 0; i <= n; i++) { const q = L[i], a = L[Math.max(0, i - 1)], b = L[Math.min(n, i + 1)], dx = a.dx + b.dx, dz = a.dz + b.dz, l = Math.hypot(dx, dz) || 1; q.tx = dx / l; q.tz = dz / l; q.lo2 = q.lo; q.hi2 = q.hi; for (let k = Math.max(0, i - NARROWING); k <= Math.min(n, i + NARROWING); k++) { q.lo2 = Math.max(q.lo2, L[k].lo); q.hi2 = Math.min(q.hi2, L[k].hi); } if (q.lo2 > q.hi2) q.lo2 = q.hi2 = (q.lo + q.hi) / 2; q.o = clamp((q.lo2 + q.hi2) / 2, q.lo2, q.hi2); }
  const set = q => { q.x = q.cx - q.tz * q.o; q.z = q.cz + q.tx * q.o; }; L.forEach(set);
  for (let k = 0; k < 160; k++) for (let i = 1; i < n; i++) { const q = L[i], a = L[i - 1], b = L[i + 1], mx = (a.x + b.x) / 2 - q.cx, mz = (a.z + b.z) / 2 - q.cz; q.o += (clamp(mz * q.tx - mx * q.tz, q.lo2, q.hi2) - q.o) * .7; set(q); }
  let m = 0; for (let i = 0; i <= n; i++) { const q = L[i], a = L[Math.max(0, i - 1)], b = L[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.dx = (b.x - a.x) / l; q.dz = (b.z - a.z) / l; q.left = q.o - q.lo; q.right = q.hi - q.o; if (i) m += Math.hypot(q.x - a.x, q.z - a.z); q.m = m; }
  for (let i = 0; i <= n; i++) { const a = L[Math.max(0, i - 2)], b = L[Math.min(n, i + 2)], turn = Math.abs(Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz)), bend = turn / Math.max(1, b.m - a.m); L[i].v = clamp(Math.sqrt(GRIP / Math.max(bend, 1e-4)), 6, TOP); }
  for (let i = n - 1; i >= 0; i--) L[i].v = Math.min(L[i].v, Math.sqrt(L[i + 1].v ** 2 + 2 * BRAKES * (L[i + 1].m - L[i].m)));
  return L;
}

/** Places for the cars at the start, the first one in front: rows of two, or one behind the other where the street is narrow. free(outline): is there room? first: where on the line the front row stands. */
export function grid(line, count, free, body, first = 14) {
  const out = []; for (let i = first; out.length < count && i > 0 || out.length < count && i > -20; i -= 1) {
    const q = line[Math.max(0, i)], back = i < 0 ? -i * STEP : 0, wide = q.left + q.right > 2.9, mid = (q.right - q.left) / 2, spread = Math.min(1.75, (q.left + q.right) / 2);
    for (const k of wide ? [-spread, spread] : [0]) {
      if (out.length >= count) break; const s = mid + k, p = { x: q.x - q.dz * s - q.dx * back, z: q.z + q.dx * s - q.dz * back, fx: q.dx, fz: q.dz, hl: body.hl + .35, hw: body.hw + .12 };
      if (out.some(o => Math.hypot(o.x - p.x, o.z - p.z) < (Math.abs((p.x - o.x) * q.dx + (p.z - o.z) * q.dz) > 3 ? 6.6 : 2.2)) || !free(p)) continue; out.push({ x: p.x, z: p.z, yaw: Math.atan2(q.dx, -q.dz), at: Math.max(0, i) });
    }
  }
  return out;
}
