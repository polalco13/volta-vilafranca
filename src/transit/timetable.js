// Who is where: every train and bus of the city at any second of its clock, from public/data/transit (made by tools/transit.py).
// No drawing and no three.js here: it runs in tests and in workers too. Yaw is a compass bearing, pitch is up.
import { midnight, dayAfter, weekday } from './clock.js';

const G = { metro: 1, rail: .9, funicular: .5, bus: 1.1 }; // m/s2, setting off and braking
const LEAD = { metro: 40, rail: 60, funicular: 60, bus: 30 }, TAIL = { metro: 25, rail: 40, funicular: 40, bus: 20 }; // seconds a vehicle stands at its first stop before it leaves and at its last after it came
const WINDOW = 40, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sum = d => { let a = 0; return d.map(v => a += v); };
const breath = () => new Promise(r => setTimeout(r));

/** Stations where OpenStreetMap marks the place of the trains' fronts at both ends of the platform, and not that of their middles: so many metres too far on. `station > end of the track`: where it marks the wrong place for the trains of one direction only (Gorg, L2: under the island of L10, 71 m short of their platform). */
const FRONTS = { 'mercat-nou': 45, 'gorg > paral-lel': -70.8 }, ahead = (stop, end) => FRONTS[`${stop.station} > ${end.station}`] ?? FRONTS[stop.station] ?? 0;
export const T = { ready: false, pieces: [], kinds: [], lines: [], stops: [], stations: new Map(), entrances: [], feeds: [], tracks: [], patterns: [], profiles: [], /** The height of the street, for buses; nought until the game gives it. */ ground: null };
let loading = null;

/** Loads the whole net, once, in small steps beside the game. `read(name)` gives the parsed file. */
export function net(read = async n => { const r = await fetch(`./data/transit/${n}.json`); if (!r.ok) throw new Error(`transit ${n}: ${r.status}`); return r.json(); }) { return loading ??= load(read).catch(e => { loading = null; throw e; }); }

async function load(read) {
  const N = await read('net'); T.lines = N.lines; T.lines.forEach((l, i) => { l.i = i; l.patterns = []; l.limit /= 3.6; }); T.entrances = N.entrances; T.feeds = N.feeds;
  T.stops = N.stops.map(([id, name, x, z, y, heading, station], i) => ({ i, id, name, x, z, y, heading, station: station || null, at: [] })); T.byId = new Map(T.stops.map(s => [s.id, s]));
  for (const s of N.stations) T.stations.set(s.id, { ...s, stops: [] });
  for (const s of T.stops) if (s.station) T.stations.get(s.station).stops.push(s);
  await breath(); const K = await read('track'); await breath(); T.pieces = K.pieces; T.kinds = K.kinds; T.tracks = K.tracks.map((t, i) => ({ ...t, id: i, stops: t.stops.map(([q, m]) => ({ stop: T.stops[q], m: m - ahead(T.stops[q], T.stops[t.stops.at(-1)[0]]) })) }));
  for (const [line, x, z, up, flat, , stops] of LIFTED) if (stops) for (const s of new Set(T.tracks.filter(t => t.lines.includes(line)).flatMap(t => t.stops.map(q => q.stop)))) if (s.y !== undefined && Math.hypot(s.x - x, s.z - z) < flat) s.y += up;
  T.days = {}; T.groups = {}; // op > service > [profile, starts]
  await take(await read('rail'), 0); await breath();
  const [B, W] = [await read('bus'), await read('buspath')]; await breath(); T.ways = W; await take(B, 1); T.ready = true; return T;
}
async function take(D, bus) {
  const p0 = T.patterns.length, r0 = T.profiles.length;
  for (const op in D.days) { if (T.days[op]) continue; T.days[op] = D.days[op]; T.groups[op] = new Map(); }
  D.patterns.forEach(([line, dir, way, head, stops, at]) => {
    const L = T.lines[line], P = { id: T.patterns.length, line: L, dir, headsign: D.heads[head], way, bus: !!bus, stops: sum(stops).map(i => T.stops[i]), at: Float32Array.from(sum(at), v => bus ? v : v / 10), profiles: [], path: null }; if (!bus) P.at = P.at.map((m, i) => m - ahead(P.stops[i], T.tracks[way].stops.at(-1).stop)); T.patterns.push(P); L.patterns.push(P);
    P.to = P.stops[P.stops.length - 1].station && T.stations.get(P.stops[P.stops.length - 1].station).name || P.stops[P.stops.length - 1].name; P.stops.forEach((s, i) => { if (i < P.stops.length - 1) s.at.push(P, i); });
  });
  if (bus) await breath();
  let k = 0;
  for (const [p, q] of D.profiles) { let e = 0; for (let i = 0; i < q.length - 1; i++) if (q[i] > 0) e += q[i]; const P = T.patterns[p0 + p], R = { id: T.profiles.length, P, q, end: e, printed: e, arr: null, groups: [] }; T.profiles.push(R); P.profiles.push(R); if (bus && ++k % 2500 === 0) await breath(); }
  for (const [r, sv, starts] of D.trips) {
    const R = T.profiles[r0 + r], op = R.P.line.op, M = T.groups[op], g = { R, sv, starts: Int32Array.from(sum(starts)) }; R.groups.push(g); if (!M.has(sv)) M.set(sv, []); M.get(sv).push(g); if (bus && ++k % 2500 === 0) await breath();
  }
}

// ---- the days

/** The services that run on a day. Beyond the end of a feed, and before its beginning, the same weekday of its last whole week. */
export function services(op, day) {
  const D = T.days[op]; let i = Math.round((midnight(day) - midnight(D.first)) / 864e5); const n = D.day.length;
  if (i < 0 || i >= n) { D.sunday ??= (() => { for (let j = n - 1; j >= 0; j--) if (weekday(dayAfter(D.first, j)) === 0) return j; })(); i = D.sunday - (7 - weekday(day)) % 7; }
  return D.sets[D.day[i]] || [];
}

// ---- how a vehicle moves

/** Works out when a run stands and how it moves between: arrival and departure in seconds from its start, greatest speed and acceleration of each piece. */
export function ready(R) {
  const P = R.P, n = P.stops.length, arr = new Float32Array(n), dep = new Float32Array(n), v = new Float32Array(n), a = new Float32Array(n), kind = P.line.kind; let t = 0;
  for (let i = 0; i < n; i++) { const g = R.q[2 * i]; if (g < 0) arr[i] = -1; else { t += g; arr[i] = t; t += R.q[2 * i + 1]; dep[i] = t; } }
  if (P.bus) {
    for (let i = 1; i < n; i++) if (arr[i] < 0) { let j = i; while (arr[j] < 0) j++; const t0 = dep[i - 1], m0 = P.at[i - 1], q = (arr[j] - t0) / (P.at[j] - m0 || 1); for (; i < j; i++) arr[i] = dep[i] = t0 + (P.at[i] - m0) * q; }
  }
  R.late = 0; const V = P.bus ? 28 : P.line.limit, hard = P.bus ? 1.9 : G[kind];
  for (let i = 0; i < n - 1; i++) {
    const D = Math.max(0, P.at[i + 1] - P.at[i]), least = D < V * V / hard ? 2 * Math.sqrt(D / hard) : D / V + V / hard;
    if (P.bus && i < n - 2) arr[i + 1] = Math.min(arr[i + 1], Math.max(dep[i] + least, arr[i + 1] - Math.min(14, (arr[i + 1] - dep[i]) * .3))); // the timetable of a bus names only the moment it leaves
    if (arr[i + 1] >= dep[i] + least - .01) continue; // else it asks for more than the vehicle can do, which then comes later and stands for less time
    R.late++; arr[i + 1] = dep[i] + least; if (i < n - 2) dep[i + 1] = Math.max(dep[i + 1], arr[i + 1] + (P.bus ? 0 : 8));
  }
  R.end = Math.max(R.end, arr[n - 1]);
  for (let i = 0; i < n - 1; i++) {
    const D = P.at[i + 1] - P.at[i], S = arr[i + 1] - dep[i]; let A = G[kind]; if (S <= 0 || D <= 0) { v[i] = a[i] = 0; continue; }
    if (S * S * A < 4 * D * 1.0001) A = 4 * D / (S * S) * 1.0001;
    a[i] = A; v[i] = (S - Math.sqrt(S * S - 4 * D / A)) * A / 2;
  }
  R.arr = arr; R.dep = dep; R.v = v; R.a = a; return R;
}
/** Metres gone and speed, u seconds after leaving stop i. */
function gone(R, i, u) {
  const D = R.P.at[i + 1] - R.P.at[i], S = R.arr[i + 1] - R.dep[i], V = R.v[i], A = R.a[i]; if (!A) { out.d = u >= S ? D : 0; out.v = 0; return; }
  const w = V / A; if (u < w) { out.d = A * u * u / 2; out.v = A * u; } else if (u > S - w) { const r = Math.max(0, S - u); out.d = D - A * r * r / 2; out.v = A * r; } else { out.d = V * (u - w / 2); out.v = V; }
}
const out = { d: 0, v: 0 };

/** The second of its profile at which a run is at metre `m`: the inverse of `gone`; at a stop, the second it arrives. */
export function secondAt(R, m) {
  const at = R.P.at, last = at.length - 1; if (!R.arr) ready(R);
  let i = 0; while (i < last - 1 && at[i + 1] <= m) i++;
  const D = at[i + 1] - at[i], d = clamp(m - at[i], 0, D), S = R.arr[i + 1] - R.dep[i], V = R.v[i], A = R.a[i];
  if (d === 0) return R.arr[i]; if (d === D || !A) return R.arr[i + 1];
  const w = V / A, up = V * w / 2;
  return R.dep[i] + (d < up ? Math.sqrt(2 * d / A) : d > D - up ? S - Math.sqrt(2 * (D - d) / A) : w / 2 + d / V);
}

const behind = new Set();
/** Lets a run go on `seconds` behind its printed times, or, while `hand` is given, by that driver's hand alone: `hand.move(run, s)` then sets its place. */
export function delay(r, seconds, hand = null) { r.late = seconds; r.hand = hand; if (hand || seconds) behind.add(r); else behind.delete(r); }
export const delayed = () => behind;

class Run {
  constructor(id, R, g, day, start) { this.late = 0; this.hand = null; this.id = id; this.R = R; this.line = R.P.line; this.pattern = R.P; this.dir = R.P.dir; this.headsign = R.P.headsign || R.P.to; this.to = R.P.to; this.day = day; this.start = start; this.i = 0; this.m = 0; this.v = 0; this.stop = null; this.open = 0; this.x = this.z = NaN; this.u = 0; this.key = null; }
  /** The stops still to come, with the second (of the clock's day) at which it arrives. */
  get next() { const L = []; for (let i = this.i + 1; i < this.pattern.stops.length; i++) L.push({ stop: this.pattern.stops[i], s: this.base + this.R.arr[i] }); return L; }
  /** The second at which it leaves the stop where it stands. */
  get leaves() { return this.hand ? this.hand.leaves : this.stop && this.i < this.pattern.stops.length - 1 ? this.base + this.R.dep[this.i] : null; }
  move(u) {
    const R = this.R, P = this.pattern, n = P.stops.length; this.u = u; let i = this.i; if (u < R.arr[i]) i = 0; while (i < n - 1 && u >= R.arr[i + 1]) i++; this.i = i;
    if (u < R.dep[i] || i === n - 1) {
      this.stop = P.stops[i]; this.m = P.at[i]; this.v = 0; const stay = i === n - 1 ? TAIL[this.line.kind] : R.dep[i] - R.arr[i], q = i ? u - R.arr[i] : 9, left = i === n - 1 ? stay - (u - R.arr[i]) : R.dep[i] - u, w = Math.min(1.6, (i ? stay : 9) * .2); this.open = clamp(Math.min((q - w * .4) / w, (left - w * .6) / w), 0, 1);
    } else { gone(R, i, u - R.dep[i]); this.stop = null; this.m = P.at[i] + out.d; this.v = out.v; this.open = 0; }
  }
}

// ---- what is under way

const near = new Map(); let shelf = { day: '', from: 0, to: -1, runs: [] }, work = null;
/** Everything that is under way between two seconds of a day, in steps; a jump of the clock does it in one go. */
function* gather(day, from, to) {
  const L = [], m0 = midnight(day);
  for (const op in T.groups) for (let k = -1; k < 2; k++) {
    const d = dayAfter(day, k), off = (midnight(d) - m0) / 1000; if (from - off > 1.4 * 86400 || to - off < -120) continue;
    for (const sv of services(op, d)) {
      const M = T.groups[op].get(sv); if (!M) continue; let c = 0;
      for (const g of M) {
        const S = g.starts, kind = g.R.P.line.kind, a = from - off - g.R.end - TAIL[kind], b = to - off + LEAD[kind]; if (S[S.length - 1] < a || S[0] > b) { if ((++c & 511) === 0) yield; continue; }
        let lo = 0, hi = S.length; while (lo < hi) { const q = lo + hi >> 1; S[q] < a ? lo = q + 1 : hi = q; }
        for (; lo < S.length && S[lo] <= b; lo++) {
          let twin = 0; while (lo - twin > 0 && S[lo - twin - 1] === S[lo]) twin++;
          const id = `${op}.${g.R.P.line.id}.${d}.${S[lo]}.${g.R.id}${sv ? '.' + sv : ''}${twin ? '+' + twin : ''}`; let r = near.get(id); if (!r) { if (!g.R.arr) ready(g.R); r = new Run(id, g.R, g, d, S[lo]); near.set(id, r); } r.off = off; L.push(r);
        }
        if ((++c & 127) === 0) yield;
      }
      yield;
    }
  }
  return { day, from, to, runs: L };
}
function finish(s) { shelf = s; if (near.size > s.runs.length * 3 + 500) { near.clear(); for (const r of s.runs) near.set(r.id, r); } }
/** Every vehicle under way at this moment. The same objects come again each time, moved on: keep `id`, or the object, not a copy.
 *  filter: a function of a run, or { kind: ['metro', ...], op, line, near: { x, z, r } }. */
export function runs(clock, filter = null) {
  if (!T.ready) return []; const { day, s } = clock;
  if (day !== shelf.day || s < shelf.from || s > shelf.to) { work = null; const g = gather(day, s - 5, s + WINDOW); let q; do q = g.next(); while (!q.done); finish(q.value); } // the first time, and after a jump
  else if (s > shelf.to - WINDOW / 2) { // the next ones are looked for beside the game, a little in each frame
    work ??= { g: gather(day, shelf.to - 5, shelf.to + WINDOW), at: 0 }; if (!work.done) { const q = work.g.next(); if (q.done) work.done = q.value; }
    if (work.done && s >= work.done.from) { finish(work.done); work = null; }
  }
  const L = [], f = typeof filter === 'function' ? filter : null, F = f ? null : filter, C = F?.near;
  for (const r of behind) r.off = (midnight(r.day) - midnight(day)) / 1000;
  for (const r of behind.size ? new Set([...shelf.runs, ...behind]) : shelf.runs) {
    const k = r.line.kind, u = s - r.off - r.start - r.late; if (!r.hand && (u < -LEAD[k] || u > r.R.end + TAIL[k]) || F?.kind && !F.kind.includes(k) || F?.op && F.op !== r.line.op || F?.line && F.line !== r.line.id) continue;
    r.base = r.off + r.start + r.late; if (r.hand) r.hand.move(r, s); else r.move(u); if (C) { const p = place(r); if (Math.hypot(p.x - C.x, p.z - C.z) > C.r) continue; } if (f && !f(r)) continue; L.push(r);
  }
  return L;
}
export const run = (clock, id) => runs(clock).find(r => r.id === id) || null;

/** The next departures from a stop, a station or a list of stops: [{ run, line, dir, headsign, to, stop, s, wait }], s in seconds of the clock's day. */
export function departures(where, clock, n = 6, filter = null) {
  if (!T.ready) return []; const S = Array.isArray(where) ? where : typeof where === 'string' ? T.stations.get(where)?.stops || [T.byId.get(where)].filter(Boolean) : where.stops || [where], m0 = midnight(clock.day), L = [], live = {}, held = new Map([...behind].map(r => [r.id, r.base - r.off - r.start])), most = Math.max(0, ...held.values());
  for (let k = -1; k < 5; k++) {
    const d = dayAfter(clock.day, k), off = (midnight(d) - m0) / 1000; if (L.length >= n && off > L[n - 1].s) break;
    for (const stop of S) for (let j = 0; j < stop.at.length; j += 2) {
      const P = stop.at[j], i = stop.at[j + 1]; if (filter && !filter(P)) continue; const on = live[P.line.op + k] ??= new Set(services(P.line.op, d));
      for (const R of P.profiles) for (const g of R.groups) {
        if (!on.has(g.sv)) continue; if (!R.arr) ready(R); const a = clock.s - off - R.dep[i] - most, Q = g.starts; let lo = 0, hi = Q.length; while (lo < hi) { const q = lo + hi >> 1; Q[q] < a ? lo = q + 1 : hi = q; }
        for (let c = 0; lo < Q.length && c < n; lo++, c++) { let twin = 0; while (lo - twin > 0 && Q[lo - twin - 1] === Q[lo]) twin++; const run = `${P.line.op}.${P.line.id}.${d}.${Q[lo]}.${R.id}${g.sv ? '.' + g.sv : ''}${twin ? '+' + twin : ''}`, s = off + Q[lo] + R.dep[i] + (held.get(run) || 0); if (s < clock.s) continue; if (L.length >= n * 3 && s > L[n - 1].s) break; L.push({ run, line: P.line, dir: P.dir, headsign: P.headsign || P.to, to: P.to, stop, s, wait: s - clock.s }); }
        if (L.length > 400) { L.sort((a, b) => a.s - b.s); L.length = Math.max(n, 1); }
      }
    }
    L.sort((a, b) => a.s - b.s);
  }
  return L.slice(0, n);
}

// ---- where that is

const spread = v => { let d = 0, a = 0; return Float32Array.from(v, (q, i) => i ? a += d += q : (a = q, a)); };
/** One piece of track, its places put right. A tail is kept from the first stop outwards, against the way of its trains: what moves to their right moves to its left. */
const piece = i => { const p = T.pieces[i]; return p.done ??= level(i, apart({ x: second(p[0], 100), z: second(p[1], 100), y: second(p[2], 100), about: p[3] }, T.tracks.some(t => t.tail === i) ? -1 : 1)); };
/** Where the depths guessed for two lines contradict what one sees: line, place, how far up its rail comes, how far round it holds, how far to ease back, whether the platforms move with it. At Sarria the shuttle L12 shares an island with the trains to town; at Gorg L10 lies a storey above L2, not under it; at Virrei Amat a hall with 2.6 m of room lies between the roof of the trains and the street; at Mercat Nou they run over a hall on the level of the square. */
const LIFTED = [['L5', 411.3, -4743.1, -1.7, 90, 330, true], ['L12', -3752, -1312, 1.4, 90, 420], ['L10N', 5331.9, -5937.7, 5, 75, 380, true], ['L2', 5285.3, -5883.7, -2.55, 75, 330, true], ['L1', -3035.5, 1543, 5.52, 80, 300, true]];
const serves = (line, i) => T.tracks.some(t => t.lines.includes(line) && (t.pieces.includes(i) || t.tail === i || t.head === i));
const level = (i, q) => { for (const [line, x, z, up, flat, ease] of LIFTED) if (serves(line, i)) for (let k = 0; k < q.x.length; k++) q.y[k] += up * Math.max(0, Math.min(1, 1 - (Math.hypot(q.x[k] - x, q.z[k] - z) - flat) / ease)); for (const [x, z, rail, flat, ease, line] of FLAT) if (!line || serves(line, i)) for (let k = 0; k < q.x.length; k++) { const d = Math.hypot(q.x[k] - x, q.z[k] - z); if (d < flat + ease && (line || Math.abs(q.y[k] - rail) < 6)) { const t = Math.max(0, (d - flat) / ease); q.y[k] = rail + (q.y[k] - rail) * t * t * (3 - 2 * t); } } return q; };
/** Stations whose tracks climb and part along platforms that lie level (Gorg: the two of L2, one of which passed close under the floor of L10), and whose two tracks were given different heights, so that the trains of one stood up to .9 m beside the edge (Catalunya, Espanya, Mercat Nou and the ones after it): middle, height of the rail, how far level, how far to ease back, of which line alone. */
const FLAT = [[-7673, -9013, 131.04, 84, 150], [-5189.7, -2808.6, 286.04, 7.5, 24], [5285.3, -5883.7, -9.71, 85, 200, 'L2'],
  [-67.6, -50.6, 12.24, 72, 200, 'L1'], [-1540.9, 1333.5, 9.66, 61, 200, 'L3'], [-3037.5, 1542.8, 26.77, 88, 200, 'L1'], [-3464.5, 2024.4, 17.36, 62, 200, 'L1'], [-182.7, -337.5, 12.6, 61, 200, 'L4'], [-2411.7, 618.6, 19.05, 61, 80, 'L3'], [-2480.1, 787.1, 20.08, 61, 80, 'L5'], [832, -8018.4, 46.69, 62, 200, 'L11'], [1043.1, -6903.9, 65.87, 74, 200, 'L11'], [-5900.2, 1746.7, 52.59, 84, 200, 'L5'], [-6563.5, 2270, 45.44, 63, 200, 'L5'], [3175.2, -7113.5, 17.51, 64, 200, 'L1'], [-5632.2, 3159.7, 3.06, 62, 200, 'L1']];
/** Where OpenStreetMap draws both tracks side by side through a station whose platform really lies between them (la Sagrera, L1 and L5: 9 m wide; Gorg, L10: 11 m; Can Zam: 9 m; Tetuan with its hall between two galleries; Badalona Pompeu Fabra; the middle ones of Glòries, Navas, Fabra i Puig and Sant Andreu), so close that two trains could not pass (Hostafrancs), or far apart where they lie close together under one roof (Encants, Bac de Roda, Sant Martí, Verneda, Artigues, Av. Carrilet of FGC: less than nought), or not quite level with each other beside a straight island (ZAL, Ecoparc, Magòria): middle, way of the tracks, half the platform, how long they take to part, how far each moves to its right: a number, or a list of them from the back of the platform to its front where that changes along it (Foc: two storeys of one tube, drawn 15 m apart). */
const APART = [[2384.5, -7850, -.026, 60, 80, [2.29, 2.1, 1.92, 2.08, 2.28]], [-3084.4, 7025.1, .434, 65, 50, [-.09, -.21, -.34, -.15, -.02]], [-2753, 6310, .431, 65, 60, [-.43, -.05]], [-2601.3, 2164.4, -2.348, 66, 60, [.47, .17, .08, .14, .23]],
  [1423.4, -3956.4, -.032, 47, 62, 4.2], [1386.2, -3809.2, .002, 49, 55, 2.25],
  [-5555.9, 3195.2, -2.089, 10, 65, -.72], [464.7, -872.5, .78, 48, 60, -3.8], [1063.7, -2246.1, .804, 48, 60, -1.9], [2132.8, -3127.3, .789, 51, 60, -2.2], [2570.7, -3560.3, .796, 51, 70, -2.95], [3326.7, -4763.6, .584, 48, 70, -2.25], [3978.4, -5190.3, .973, 48, 70, -1.85], [6208.1, -6881.2, .757, 50, 60, 2.9], [6175.8, -6847, .757, 10, 40, .15], [6240.4, -6915.4, .757, 14, 38, .55],
  [1465, -1689.4, .111, 47, 55, 1.05], [1416.9, -3225.7, .005, 47, 60, 1.93], [1141.2, -4752.4, -.24, 47, 60, 2.2], [1767.9, -5511.1, -.03, 49, 55, .95],
  [-2222.3, 1305.3, 1.602, 50, 110, .5], [5331.9, -5937.7, -.907, 56, 60, 4.07],
  [-2325.9, 3459.5, -.447, 130, 160, [-.01, 0, .05, .08, .01, -.31, -.95, -1.82, -2.81, -3.84, -4.87, -5.86, -6.74, -7.38, -7.71, -7.79, -7.76, -7.71, -7.69, -7.69, -7.69, -7.71, -7.72, -7.73, -7.71, -7.61, -7.42]]];
const atMetre = (by, half, a) => { if (!Array.isArray(by)) return by; const u = clamp((a / half + 1) / 2, 0, 1) * (by.length - 1), i = Math.min(by.length - 2, Math.floor(u)); return by[i] + (by[i + 1] - by[i]) * (u - i); };
function apart(q, turn) { for (const [x0, z0, yaw, half, ease, by] of APART) { const C = Math.cos(yaw), S = Math.sin(yaw), n = q.x.length, X = [], Z = []; let any = false; for (let k = 0; k < n; k++) { X[k] = q.x[k]; Z[k] = q.z[k]; const dx = X[k] - x0, dz = Z[k] - z0, u = dx * C + dz * S, v = Math.abs(dz * C - dx * S); if (v > half + ease || Math.abs(u) > 9 + v * .1) continue; const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), dz2 = q.z[b] - q.z[a], dx2 = q.x[b] - q.x[a], s = Math.sign(-(dz2 * C - dx2 * S)), t = Math.min(1, (half + ease - v) / ease), w = turn * s * atMetre(by, half, dx * S - dz * C) * t * t * (3 - 2 * t); if (Math.abs(dz2 * C - dx2 * S) < .85 * Math.hypot(dx2, dz2)) continue; /* another line, crossing */ X[k] += C * w; Z[k] += S * w; any = true; } if (any) { q.was ??= [Float32Array.from(q.x), Float32Array.from(q.z)]; /* its metres stay those the timetable counts by */ for (let k = 0; k < n; k++) { q.x[k] = X[k]; q.z[k] = Z[k]; } } } return q; }
/** Undoes the differences of differences of tools/transit.py. */
function second(v, by) { const o = new Float32Array(v.length); let a = 0, d = 0; for (let i = 0; i < v.length; i++) { a += v[i]; d += a; o[i] = d / by; } return o; }
/** The way of a pattern: x, z, y and metres of each point, tx and tz the direction there. For rails `about` lists [metre, kind] from which one kind of surroundings holds. */
export function path(P) {
  if (P.path) return P.path; if (!P.bus) return P.path = track(P.way);
  const [a, b] = T.ways[P.way]; return P.path = lay(second(a, 2), second(b, 2), null, []);
}
/** The centre line of one track; `T.tracks[i]` says which lines use it and where they stop. */
export function track(i) {
  const t = T.tracks[i]; if (t.path) return t.path; const X = [], Z = [], Y = [], M = [[], []], about = []; let m = 0;
  const add = (q, back) => { const n = q.x.length, len = []; for (let k = 0; k < n; k++) { const j = back ? n - 1 - k : k; if (k) { const [x, z] = q.was || [q.x, q.z], o = back ? j + 1 : j - 1; m += Math.hypot(x[j] - x[o], z[j] - z[o]); } if (!k) { len.push(m); if (X.length) continue; } X.push(q.x[j]); Z.push(q.z[j]); Y.push(q.y[j]); M[0].push((q.was?.[0] || q.x)[j]); M[1].push((q.was?.[1] || q.z)[j]); } if (back) { const A = q.about; for (let k = A.length - 2; k >= 0; k -= 2) note(len[0] + (m - len[0]) - (k + 2 < A.length ? A[k + 2] : m - len[0]), A[k + 1]); } else for (let k = 0; k < q.about.length; k += 2) note(len[0] + q.about[k], q.about[k + 1]); };
  const note = (at, c) => { const k = T.kinds[c]; if (!about.length || about[about.length - 1][1] !== k) about.push([at, k]); };
  add(piece(t.tail), true); for (const p of t.pieces) add(piece(p)); add(piece(t.head)); return t.path = lay(X, Z, Y, about, M);
}
function lay(x, z, y, about, [mx, mz] = [x, z]) {
  const n = x.length, m = new Float32Array(n), tx = new Float32Array(n), tz = new Float32Array(n), ty = new Float32Array(n); for (let i = 1; i < n; i++) m[i] = m[i - 1] + Math.hypot(mx[i] - mx[i - 1], mz[i] - mz[i - 1]);
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = x[b] - x[a], dz = z[b] - z[a], l = Math.hypot(dx, dz) || 1; tx[i] = dx / l; tz[i] = dz / l; ty[i] = y ? (y[b] - y[a]) / (m[b] - m[a] || 1) : 0; }
  return { x: Float32Array.from(x), z: Float32Array.from(z), y: y && Float32Array.from(y), m, tx, tz, ty, about, length: m[n - 1] };
}
/** The point at metre m of a way, into o: { x, z, y, yaw, pitch }. */
export function point(W, m, o = {}) {
  const M = W.m, n = M.length; m = clamp(m, 0, M[n - 1]); let lo = 0, hi = n - 1; while (hi - lo > 1) { const q = lo + hi >> 1; M[q] <= m ? lo = q : hi = q; }
  const L = M[hi] - M[lo] || 1, t = (m - M[lo]) / L;
  if (W.y) { // on rails: a smooth curve
    const a = t * t, b = a * t, h0 = 2 * b - 3 * a + 1, h1 = (b - 2 * a + t) * L, h2 = 3 * a - 2 * b, h3 = (b - a) * L; o.x = h0 * W.x[lo] + h1 * W.tx[lo] + h2 * W.x[hi] + h3 * W.tx[hi]; o.z = h0 * W.z[lo] + h1 * W.tz[lo] + h2 * W.z[hi] + h3 * W.tz[hi]; o.y = W.y[lo] + (W.y[hi] - W.y[lo]) * t;
    o.yaw = Math.atan2(W.tx[lo] + (W.tx[hi] - W.tx[lo]) * t, -(W.tz[lo] + (W.tz[hi] - W.tz[lo]) * t)); o.pitch = Math.atan(W.ty[lo] + (W.ty[hi] - W.ty[lo]) * t);
  } else { o.x = W.x[lo] + (W.x[hi] - W.x[lo]) * t; o.z = W.z[lo] + (W.z[hi] - W.z[lo]) * t; o.y = T.ground ? T.ground(o.x, o.z) : 0; o.yaw = Math.atan2(W.x[hi] - W.x[lo], W.z[lo] - W.z[hi]); o.pitch = 0; }
  return o;
}
const A = {}, B = {};
/** Where a point `back` metres behind the front of a run is. A bus follows its axles round a corner. */
export function place(r, back = 0, o = {}) {
  const W = path(r.pattern); point(W, r.m - back, o);
  if (!W.y) { point(W, r.m - back + 2.5, A); point(W, r.m - back - 3.5, B); const dx = A.x - B.x, dz = A.z - B.z, l = Math.hypot(dx, dz); if (l > .5) { o.yaw = Math.atan2(dx, -dz); o.pitch = Math.atan((A.y - B.y) / l); } }
  return o;
}
