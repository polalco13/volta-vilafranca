// Stations where lines meet, laid out as they were surveyed: halls, landings and passages stand where maps and plans show them, and the ways from line to line follow from that. A station's own file gives the places in metres of the game and passes the result on as `halls` (docs/TRANSIT.md, "A special station").
import { H } from '../../../land.js'; import { doorsOf } from '../../doors.js'; import { T } from '../../timetable.js';
import { Way, breath } from '../../kit/shape.js'; import { flights, hall, passage } from '../../kit/halls.js'; import { arrow, chip, hang, signs, plainStreet } from '../../kit/signs.js';
import { corridor } from './corridor.js'; import { well } from '../l9.js';

const RAD = Math.PI / 180, PORT = 2 /* metres of passage the kit puts before a hall */, GAP = -2.35 /* the middle of the paid part of a hall */, OUT = -5.2 /* beyond its gates */, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), add = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d], dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const LOOK = { wall: [{ from: 0, to: 3, kind: 'tile', color: '#d9d7ce', joint: '#96938a', size: [30, 15], gloss: .7 }], floor: { kind: 'stone', color: '#6b6966', joint: '#464442', gloss: .5, size: [60, 40], gap: .2 }, roof: { kind: 'paint', color: '#d5d2c8', gloss: .15 } };

/** Where a point lies along a way: x to its right, z = -s as everywhere along ways. */
function along(way, p) { let best = 0, near = 1e9; for (let s = way.s0; s <= way.s1; s += .25) { const o = way.at(s), d = Math.hypot(o.x - p[0], o.z - p[1]); if (d < near) { near = d; best = s; } } const o = way.at(best); return { x: way.plan((p[0] - o.x) * Math.cos(o.yaw) + (p[1] - o.z) * Math.sin(o.yaw), best), z: -best }; }

/** The straight stretches between the corners C of Way.round(C, r), as [from, to] in metres of that way; null where nothing straight is left. */
function legs(C, r, way) {
  const cut = C.map((b, i) => { if (!i || i === C.length - 1) return 0; const a = C[i - 1], c = C[i + 1], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), g = Math.acos(clamp((u[0] * v[0] + u[1] * v[1]) / (lu * lv || 1), -1, 1)); return g > 3.1 ? 0 : Math.min(r / Math.tan(g / 2), lu * .48, lv * .48); });
  return C.slice(1).map((q, i) => { const p = C[i], l = dist(p, q), n = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], a = -along(way, add(p, n, cut[i])).z, b = -along(way, add(q, n, -cut[i + 1])).z; return b - a > .3 ? [a, b] : null; });
}

/** The change of floor between two stations that build the same place. From three doors before `zone` on the other one, `next`, is asked for; once it stands, whoever stands in `zone` where gone([x, z]) is true (in the frame of S) goes on upon its floor. A station beyond the street map has no doors to be held by and stays until she boards a train. Gives a function that tells whether it stands. */
export function handOver(S, below, { next, zone, gone }) {
  const F = S.floors, { x, z, yaw } = S.frame, c = Math.cos(yaw), s = Math.sin(yaw), other = () => [...below.here || []].find(q => q.id === next && q.live); let asked = false, close = null;
  S.ticks.push(() => { const foot = below.foot; if (!below.need || foot?.floor !== F) return; close ??= F.round(zone, 3); if (close.has(F.now) && !asked) { asked = true; if (T.stations.get(next)?.inside !== false) below.doors?.held?.add(next); below.need(next).catch(() => {}).finally(() => { asked = false; }); } if (F.now !== zone) return; const dx = foot.pos.x - x, dz = foot.pos.z - z; if (gone([dx * c + dz * s, dz * c - dx * s])) { const o = other(); if (o) foot.land(o.floors); } });
  return other;
}

class Layout {
  constructor(S, below, o) {
    const f = S.frame, c = Math.cos(f.yaw), s = Math.sin(f.yaw); Object.assign(this, { S, below, o, places: new Map(), ways: [], F: S.floors, look: { ...LOOK, ...o.look } });
    this.local = ([x, z]) => [(x - f.x) * c + (z - f.z) * s, (z - f.z) * c - (x - f.x) * s];
    S.street = doorsOf(S.id).map(d => { const [lx, lz] = this.local([d.x, d.z]); return { ...d, lx, lz, a: d.yaw - f.yaw, top: this.ground([d.x - Math.sin(d.yaw) * .74, d.z + Math.cos(d.yaw) * .74]), w: d }; }).filter(d => !S.skip?.has(d.id));
  }
  ground([x, z]) { return H(x, z) + .12 - this.S.frame.y; }
  part(id) { return typeof id === 'number' ? this.S.parts[id] : this.S.parts.find(P => P.part.line.split('/').includes(id)); }
  /** A height as a plan gives it: ['L1', 4.2] is 4.2 m over the platforms of L1, -6 is 6 m under the street, { sea: 36 } a true height. */
  level(y, at) { return y?.sea !== undefined ? y.sea - this.S.frame.y : Array.isArray(y) ? this.part(y[0]).y + y[1] : this.ground(at) + y; }
  finish(look) { const f = q => this.S.finishes.add(q), L = { ...this.look, ...look }, wall = L.wall.map(w => [w.from, w.to, f({ kind: w.kind, color: w.color, joint: w.joint, gloss: w.gloss ?? .45, size: w.size, gap: w.gap, bond: w.bond, sheet: w.sheet })]); wall[0][0] = 0; wall.at(-1)[1] = 9; return { wall, floor: f(L.floor), roof: f(L.roof), step: L.step }; }

  /** Takes the halls and landings in; nothing is built yet. */
  async settle() {
    for (const [id, r] of Object.entries(this.o.rooms || {})) {
      if (r.well) { this.places.set(id, await this.shaft(id, r)); continue; }
      const at = this.local(r.at), yaw = (r.dir || 0) * RAD - this.S.frame.yaw, out = [Math.sin(yaw), -Math.cos(yaw)], right = [Math.cos(yaw), Math.sin(yaw)], y = r.y === undefined ? null : this.level(r.y, r.at), zone = r.hall ? 'h' + this.places.size : 'hl' + this.places.size;
      const p = { id, r, at, yaw, out, right, y, zone, holes: [] }; if (r.hall) this.gated(p); this.places.set(id, p);
    }
  }
  /** The well of a deep line, with its moving stairs, as a room whose only door is at its head. */
  async shaft(id, r) {
    const { S } = this, o = r.well, w = S.well = await well(S, { ...o, P: o.P.map(i => S.parts[i]).sort((a, b) => a.y - b.y), top: Array.isArray(o.top) || o.top?.sea !== undefined ? this.level(o.top) : o.top }); S.floors.in(null); const [lo, up] = w.doors, head = { node: id, zone: w.zone, y: w.y, in: null, out: false }, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], from = q => [[...q.P.way.out((q.P.strips[0].x0 + q.P.strips[0].x1) / 2, q.z), q.y], [...mid(...q.J), q.y], [...w.way.out(q.v - 1.2, -(q.u + w.r)), q.y]];
    for (const [q, pts] of [[lo, w.pts], ...(up ? [[up, [...from(up), ...w.pts.slice(7)]]] : [])]) this.ways.push({ i: -1, kit: true, half: 1.3, zone: w.zone, pts, way: { s1: pts.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0) }, A: { node: q.P.zone + ':0', zone: q.P.zone, y: q.y, P: q.P, strip: q.P.strips[0] }, B: head });
    return { id, r, zone: w.zone, y: w.y, well: w, holes: [], at: w.door, out: w.dir };
  }
  /** What a hall with gates needs to know before the kit builds it: its doors, how wide it will be, and where its own door towards the trains lies. */
  gated(p) {
    const { r, id } = p, h = p.h = { ...this.S.facts.halls?.find(h => h.id === id), ...r, id }, D = p.D = this.S.street.filter(d => h.entrances?.includes(d.id)); if (r.ends !== undefined) { p.P = this.part(r.ends); const q = along(p.P.way, p.at); p.e = Math.sign(q.z) || 1; return; }
    p.half = r.port || 1.5; const wide = p.wide = Math.max(8.5, D.length * 3.5, (h.gates || 4) * .95 + 2.5, h.wide || 0, 2 * p.half + .8); p.mouth = add(add(p.at, p.right, (wide / 2 - p.half - .4) * (r.hand === 'right' ? 1 : -1)), p.out, -PORT);
  }

  /** One end of a passage: its middle on the threshold, the way out n, and what it opens. target: where the passage goes from there. */
  end(ref, target, half) {
    if (ref.point) return this.beyond(ref, target, half); if (typeof ref !== 'string') return this.platform(ref, half); const [id, door] = ref.split(':'), p = this.places.get(id); if (!p) throw new Error(`${this.S.id}: no room called ${id}`); if (p.well) return { node: id, zone: p.zone, y: p.y, at: p.at, n: p.out, half, in: add(p.at, p.out, -1.4) };
    if (p.h && door === 'far') { const x = (r => (r.hand === 'right' ? -1 : 1) * (p.wide / 2 - p.half - .4))(p.r) + (+ref.split(':')[2] || 0); p.holes.push({ wall: 'far', at: x, half: 1.3 }); return { node: id, zone: p.zone, y: p.y, half: 1.3, n: p.out, hall: p, out: !p.r.turn, get at() { return p.R.way.out(x, -p.R.Lh); }, get in() { return p.R.way.out(x, 1.2 - p.R.Lh); } }; }
    if (p.h && !/^(left|right)$/.test(door)) return { node: id, zone: p.zone + 's0', y: p.y, at: p.mouth, n: [-p.out[0], -p.out[1]], half: p.half, port: true, hall: p, out: false, get in() { return p.R.way.out(0, -1); } };
    if (p.h) { const s = door === 'left' ? -1 : 1, z = +ref.split(':')[2] || GAP, x = q => (s < 0 ? p.R.x0 : p.R.x1) - s * q; p.holes.push({ wall: door, at: z, half }); return { node: id, zone: p.zone, half, hall: p, out: !p.r.turn && z < OUT, get y() { return p.R.y; }, get at() { return p.R.way.out(x(0), z); }, get n() { const a = p.R.way.out(x(0), z), b = p.R.way.out(x(1), z); return [a[0] - b[0], a[1] - b[1]]; }, get in() { return p.R.way.out(x(1.2), z); } }; }
    const [w, l] = p.r.size, d = [target[0] - p.at[0], target[1] - p.at[1]], u = d[0] * p.right[0] + d[1] * p.right[1], v = d[0] * p.out[0] + d[1] * p.out[1], across = door ? /left|right/.test(door) : Math.abs(u) / w > Math.abs(v) / l, s = door ? (/right|far/.test(door) ? 1 : -1) : Math.sign(across ? u : v) || 1, span = (across ? l : w) / 2 - half - .12, fixed = ref.split(':')[2]; let pos = fixed !== undefined ? +fixed : clamp(across ? v : u, -span, span);
    if (span < -.01) console.warn(`${this.S.id}: ${id} is too small for a passage ${2 * half} m wide`); const same = p.holes.filter(q => q.across === across && q.s === s); for (const q of same) if (Math.abs(q.pos - pos) < q.half + half + .1) { const e = pos >= q.pos ? 1 : -1, there = q.pos + e * (q.half + half + .12); pos = Math.abs(there) <= span ? there : q.pos - e * (q.half + half + .12); }
    const axis = across ? p.right : p.out, side = across ? p.out : p.right, at = add(add(p.at, axis, s * (across ? w : l) / 2), side, pos), n = [axis[0] * s, axis[1] * s], hole = { across, s, pos, half, at, n }; p.holes.push(hole); return { node: id, zone: p.zone, y: p.y, at, n, half, in: add(at, n, -.9), hole };
  }
  /** An end fixed in the world, for a passage that two stations share: o.point, o.dir the way out of it, o.sea its height, o.room the wall of a landing of this station that lies there; without it the other station begins behind it. */
  beyond(o, target, half) { const at = this.local(o.point), yaw = o.dir * RAD - this.S.frame.yaw, n = [Math.sin(yaw), -Math.cos(yaw)], y = o.sea - this.S.frame.y, here = o.room && this.end(o.room, target, half); if (here && (dist(here.at, at) > .06 || Math.abs(here.y - y) > .03)) console.warn(`${this.S.id}: ${o.room} lies ${dist(here.at, at).toFixed(2)} m beside the shared passage, ${(here.y - y).toFixed(2)} m higher`); return { ...(here || { node: 'away', zone: 'away', in: null }), at, n, y, half }; }
  /** An opening in a platform. o: { part, at: [x, z] of the game, side: 1 | -1 which platform, end: at its end instead of in its wall, pit: 1 | -1 stairs down through the middle of an island, forwards along it or back, y: metres over the platform }. */
  platform(o, half) {
    const P = this.part(o.part), p = along(P.way, this.local(o.at)), q = P.strips.find(q => o.side !== undefined && q.wall === o.side) || P.strips.slice().sort((a, b) => Math.abs((a.x0 + a.x1) / 2 - p.x) - Math.abs((b.x0 + b.x1) / 2 - p.x))[0], node = P.zone + ':' + P.strips.indexOf(q), base = { node, zone: P.zone, y: P.y, half, P, strip: q };
    if (o.pit) { const s = Math.sign(o.pit), long = 5.2, x = (q.x0 + q.x1) / 2 + (o.x || 0), yaw = P.way.at(-p.z).yaw + (s > 0 ? 0 : Math.PI), n = [Math.sin(yaw), -Math.cos(yaw)], at = P.way.out(x, p.z); P.holes.push({ pit: s, x0: x - half, x1: x + half, z0: Math.min(p.z, p.z - s * long), z1: Math.max(p.z, p.z - s * long) }); return { ...base, at, n, pit: long, in: add(at, n, -1.4) }; }
    if (o.end) { const e = Math.sign(p.z) || 1, span = (q.x1 - q.x0) / 2 - half - .1, x = (q.x0 + q.x1) / 2 + clamp(o.x ?? p.x - (q.x0 + q.x1) / 2, -Math.max(0, span), Math.max(0, span)), yaw = P.way.at(-e * P.half).yaw + (e > 0 ? Math.PI : 0), n = [Math.sin(yaw), -Math.cos(yaw)], at = P.way.out(x, e * P.half); P.holes.push({ end: e, x0: x - half, x1: x + half }); return { ...base, at, n, in: add(at, n, -2.5) }; }
    const z = clamp(p.z, -P.half + half + .6, P.half - half - .6), s = q.wall || (p.x > (q.x0 + q.x1) / 2 ? 1 : -1), x = s > 0 ? q.x1 : q.x0, at = P.way.out(x, z), i = P.way.out(x - s, z); P.holes.push({ side: s, z0: z - half, z1: z + half }); return { ...base, at, n: [at[0] - i[0], at[1] - i[1]], in: add(at, [at[0] - i[0], at[1] - i[1]], -Math.min(1.5, (q.x1 - q.x0) / 2)) };
  }
  centre(ref) { if (ref.point) return this.local(ref.point); if (typeof ref !== 'string') return this.local(ref.at); const [id, door] = ref.split(':'), p = this.places.get(id); return !door && p.mouth || p.at; /* a landing opens just where the door of the hall stands */ }

  /** Finds both ends of every passage, so that rooms know their openings before they are built. */
  join() {
    this.o.ways.forEach((w, i) => { const half = w.w || 1.4, via = (w.via || []).map(q => this.local(q)), A = this.end(w.from, via[0] || this.centre(w.to), half), B = this.end(w.to, via.at(-1) || this.centre(w.from), half); this.ways.push({ i, o: w, half, via, A, B, zone: `hk${i}` + (A.P || B.P ? 's0' : '') }); });
  }
  async halls() {
    const { S, F } = this; S.plans = []; S.rooms ??= new Map(); this.tails = new Map();
    for (const p of this.places.values()) { if (!p.h) continue;
      const h = { ...(p.r.turn && { gateAt: .5 }), ...p.h, e: -1, D: p.D, x: 0, z: 0, top: p.D.length ? p.D.reduce((a, d) => a + d.top, 0) / p.D.length : (p.y ?? p.P.y + 4.7) + (p.h.depth || 4.5), gaps: p.holes, ...(p.holes.length && { want: [] }) };
      if (p.P) { const c = p.P.way.out(0, p.e * (p.P.half + 8)); Object.assign(h, { P: p.P, e: p.e, x: p.D.length ? p.D.reduce((a, d) => a + d.lx, 0) / p.D.length : c[0], z: p.D.length ? p.D.reduce((a, d) => a + d.lz, 0) / p.D.length : c[1] }); } else { const line = this.lineOf(p); h.P = { way: new Way([add(p.mouth, p.out, -10), add(p.mouth, p.out, 10)], -10), half: 0, y: p.y, zone: p.zone + 'f', strips: [{ x0: -p.half - .15, x1: p.half + .15, wall: 1, rims: [] }], tracks: [p.r.hand === 'right' ? 99 : -99], holes: [], V: { line }, part: { shape: 'open', line: line.id } }; }
      const had = S.routes.length, R = p.R = await hall(S, h, +p.zone.slice(1), this.below); F.in(null); if (!R) { console.warn(`${S.id}: the hall ${p.id} could not be built`); continue; } S.plans.push(h); S.rooms.set(p.id, R); const routes = S.routes.slice(had); if (!p.P) S.routes.splice(had); this.tails.set(p.id, routes.filter((r, i) => routes.findIndex(q => q.door === r.door) === i)); if (p.P) this.stairs(p, h); await breath(); }
  }
  /** The stairs the kit has built between a hall and the platforms before it, as passages like the others. */
  stairs(p, h) { for (const g of h.ports) { const i = p.P.strips.findIndex(q => (q.wall || 1) === g.side), way = new Way(g.pts.slice(0, 4)), foot = way.S[1], head = way.S[2]; this.ways.push({ i: this.ways.length, kit: true, half: 1.3, zone: g.zone, way, y: s => p.P.y + (p.R.y - p.P.y) * clamp((s - foot) / (head - foot), 0, 1), A: { node: p.P.zone + ':' + i, zone: p.P.zone, y: p.P.y, P: p.P, strip: p.P.strips[i] }, B: { node: p.id, zone: p.zone, y: p.R.y, port: true, hall: p, out: false } }); } }
  /** Which line's signs hang in a hall: the one its facts name, else the first of the station. */
  lineOf(p) { const said = String(p.r.line || p.h.note || '').match(/\b[LS]\d+[NS]?\b/)?.[0], P = said && this.part(said) || this.S.parts[0]; return P.V.line; }

  async passages() { for (const w of this.ways) { if (w.kit) continue; await breath(); await (w.o.long ? this.long(w) : this.short(w)); this.F.link(w.A.zone, w.zone); this.F.link(w.zone, w.B.zone); this.F.in(null); } }
  /** A plain way with its stairs. via: [x, z, height over its start] sets a height at a corner; what is not said is climbed on the longest straight between two known heights. */
  async short(w) {
    const { S } = this, { A, B, o, half } = w, lead = o.lead ?? half + .5, r = half + .6, near = dist(A.at, B.at) < 2 * lead + .5 && !w.via.length, C = near ? [A.at, B.at] : [A.at, add(A.at, A.n, lead), ...w.via, add(B.at, B.n, o.leadTo ?? lead), B.at], known = near ? [0, B.y - A.y] : [0, null, ...(o.via || []).map(q => q[2] ?? null), null, B.y - A.y];
    const way = Way.round(C, r), L = legs(C, r, way), segs = [], P = [[0, A.y]]; let s = 0, y = A.y, from = 0;
    for (let k = 1; k < known.length; k++) { if (known[k] === null) continue; const rise = known[k] - known[from]; if (Math.abs(rise) > .04) { let best = null; for (let i = from; i < k; i++) if (L[i] && (!best || L[i][1] - L[i][0] > best[1] - best[0])) best = L[i]; if (A.pit && !from && L[1]) best = [0, L[1][1]]; /* a well begins with its steps */ if (!best) { console.warn(`${S.id}: no straight for the stairs of passage ${w.i}`); from = k; continue; }
        const R = flights(rise, o.esc ? 99 : 3), run = R.reduce((a, q) => a + q[0], 0), room = best[1] - best[0] - .3, fit = Math.min(1, room / run), start = clamp(o.first || A.pit ? best[0] + .15 : (best[0] + best[1] - run * fit) / 2, best[0] + .1, 1e9); if (fit < .86) console.warn(`${S.id}: the stairs of passage ${w.i} need ${run.toFixed(1)} m and have ${room.toFixed(1)}`); segs.push([start - s, 0], ...R.map(([l, q]) => [l * fit, q])); P.push([start, y]); s = start; for (const [l, q] of R) { s += l * fit; y += q; P.push([s, y]); } } from = k; }
    if (o.esc === true && P.length > 1) { const [a, b] = [P[1][0] - .6, P.at(-1)[0] + .6]; w.beside = s => s > a && s < b ? -.72 : 0; } P.push([way.s1 + .01, y]); w.way = way; w.y = q => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < q) i++; const [a, u] = P[i], [b, v] = P[i + 1]; return u + (v - u) * clamp((q - a) / (b - a || 1), 0, 1); };
    passage(S, way, { y: A.y, segs, w: half, h: o.h || 2.4, zone: w.zone, esc: o.esc, up: o.up ?? Math.sign(B.y - A.y), ...(A.pit && { open: A.y, pit: { half, open: A.pit } }), ...this.finish(o.look) });
  }
  /** A long way with a look of its own (corridor.js), sloping gently. */
  async long(w) {
    const { S } = this, end = e => ({ p: e.at, u: e.n, y: e.y, zone: e.zone, half: e.half }); (S.doorways ??= new Map()).set(w, { from: end(w.A), to: end(w.B) }); const had = S.routes2?.length || 0, c = await corridor(S, w, { ...w.o.long, w: w.o.long.w || w.half, via: () => w.via }); S.routes2.splice(had); w.way = c.way; w.zone = c.zone; w.y = c.y; if (w.o.next) this.share(w);
  }

  /** A passage whose other half belongs to the next station, which builds the same one: past the middle she stands on that one's floor, and nothing of it can be seen. Until the other is ready a door of steel and glass shuts its end. */
  share(w) {
    const { S, F, below } = this, len = w.way.s1, away = w.A.node === 'away' ? 0 : len, gone = away ? s => s > len / 2 + 1 : s => s < len / 2 - 1, fin = q => S.finishes.add(q), wide = w.o.long.w || w.half, y = w.y(away); F.in(w.zone); F.wall(w.way.out(-wide, -Math.abs(away - .3)), w.way.out(wide, -Math.abs(away - .3)), y - .2, y + 3);
    S.room({ box: [-wide, y, -len, wide, y + 3, 0], tubes: [[-wide, y + 2.6, -Math.abs(away - 1.6), wide, y + 2.6, -Math.abs(away - 1.6), 1, .04]], amb: [.08, .08, .08], room: [[.1, .1, .1], [.3, .3, .3], [.1, .1, .1]] }, k => k.along(w.way, () => { const z = -Math.abs(away - .25), steel = fin({ kind: 'metal', color: '#9a9fa0', gloss: .7 }), pane = fin({ kind: 'glow', color: '#aebcc0', glow: .5 }); const top = (w.o.long.high || 2.7) - .02; k.box(-w.half, y, z - .04, w.half, y + top, z + .04, pane, 'xXyY'); for (const x of [-w.half, 0, w.half]) k.box(x - .05, y, z - .07, x + .05, y + top, z + .07, steel, 'yY'); for (const h of [.02, 1.0, 2.36]) k.box(-w.half, y + h, z - .07, w.half, y + h + .06, z + .07, steel, 'xX'); })); F.in(null);
    handOver(S, below, { next: w.o.next, zone: w.zone, gone: p => gone(-along(w.way, p).z) });
  }

  /** A room without gates where passages meet. */
  async landings() {
    const { S, F } = this; for (const p of this.places.values()) { if (p.h || p.well) continue; await breath(); const [w, l] = p.r.size, high = p.r.high || 2.85, door = p.r.door || 2.4, y = p.y, way = new Way([add(p.at, p.out, -l / 2), add(p.at, p.out, l / 2)]), f = this.finish(p.r.look), fin = q => S.finishes.add(q), lamp = fin({ kind: 'glow', color: '#fffaf0', glow: 6 }), tray = fin({ kind: 'plain', color: '#2a2c2e', gloss: .4 }), rows = clamp(Math.round(w / 2.8), 1, 4), X = Array.from({ length: rows }, (_, i) => w * ((i + .5) / rows - .5)), light = { box: [-w / 2, y, -l, w / 2, y + high, 0], tubes: X.map(x => [x, y + high - .1, -.5, x, y + high - .1, .5 - l, 1.05, .1]), amb: [.08, .08, .077], room: [[.2, .2, .19], [.3, .3, .28], [.12, .12, .11]], ...(typeof p.r.light === 'function' ? p.r.light({ w, l, y, high }) : p.r.light), zone: p.zone };
      const walls = [['left', false, -1], ['right', true, 1]].map(([, , s]) => ({ across: true, s, from: l / 2, to: -l / 2, at: v => [s * w / 2, -l / 2 - v] })).concat([-1, 1].map(s => ({ across: false, s, from: -w / 2, to: w / 2, at: v => [v, s > 0 ? -l : 0] }))); F.in(p.zone); F.lay(way, -w / 2, 0, w / 2, -l, y, y, { top: high });
      S.room(light, k => k.along(way, () => { k.floor(-w / 2, -l, w / 2, 0, y, f.floor).ceil(-w / 2, -l, w / 2, 0, y + high, f.roof);
        for (const q of walls) { const holes = p.holes.filter(h => h.across === q.across && h.s === q.s).sort((a, b) => a.pos - b.pos), lo = Math.min(q.from, q.to), hi = -lo, turned = q.across === q.s > 0, put = (a, b, y0, y1) => { if (b - a < .01) return; for (const [u, v, m] of f.wall) { const c = Math.max(u, y0), d = Math.min(v, y1); if (d > c) turned ? k.wall(q.at(b), q.at(a), y + c, y + d, m) : k.wall(q.at(a), q.at(b), y + c, y + d, m); } }; let v = lo; for (const h of [...holes, null]) { const to = h ? h.pos - h.half : hi; put(v, to, 0, high); F.fence(way, q.at(v), q.at(to), y - .2, y + 3); if (h) { put(h.pos - h.half, h.pos + h.half, door, high); v = h.pos + h.half; } } }
        if (p.r.lamps !== false) for (const x of X) for (let z = -.6; z > 1 - l; z -= 1.62) { k.box(x - .03, y + high - .11, Math.max(z - 1.45, .4 - l), x + .03, y + high - .06, z, lamp, 'Y'); k.box(x - .09, y + high - .06, Math.max(z - 1.5, .35 - l), x + .09, y + high, z + .05, tray, 'Y'); } p.r.more?.(k, { w, l, y, high, holes: p.holes, way, floors: F }, fin); }));
      p.way = way; p.light = light; if (p.r.dress) { const G = (across, s) => p.holes.filter(h => h.across === across && h.s === s), side = s => G(true, s).map(h => [-l / 2 - h.pos, h.half]), near = G(false, -1); await p.r.dress(S, { id: p.id }, { way, x0: -w / 2, x1: w / 2, Lh: l, y, hh: high, light, zone: p.zone, dw: 1.3, X: near.map(h => h.pos), ports: near.map(h => ({ w: h.half })), far: G(false, 1).map(h => h.pos), sides: { left: side(-1), right: side(1) } }); } F.in(null); }
  }

  // ---- who gets where
  /** The shortest ways from a platform to every other place: Map of node to { d, steps: [[passage, forwards], ...] }. */
  reach(from, without) { const D = new Map([[from, { d: 0, steps: [] }]]), todo = new Set([from]); while (todo.size) { const n = [...todo].sort((a, b) => D.get(a).d - D.get(b).d)[0]; todo.delete(n); const { d, steps } = D.get(n); if (steps.length && /^p\d+:/.test(n)) continue; /* nobody changes by way of a third platform */ for (const w of this.ways) { if (w === without) continue; for (const on of [true, false]) { const [a, b] = on ? [w.A, w.B] : [w.B, w.A]; if (a.node !== n) continue; const e = d + w.way.s1 + 4; if (!D.has(b.node) || e < D.get(b.node).d) { D.set(b.node, { d: e, steps: [...steps, [w, on]] }); todo.add(b.node); } } } } return D; }
  /** The points of a way walked, [x, z, y] in the frame. */
  points(steps) { const L = []; let was = null; for (const [w, on] of steps) { const [a, b] = on ? [w.A, w.B] : [w.B, w.A], M = []; if (was?.hall && was.out !== a.out) L.push(...this.gates(was.hall, was.out)); was = b; if (w.pts) { L.push(...(on ? w.pts : w.pts.slice().reverse())); continue; } for (let s = 0; s < w.way.s1; s += 1.5) M.push([...w.way.out(w.beside?.(s) || 0, -s), w.y(s)]); /* on the steps, not into the rail of the moving stairs */ const o = w.way.at(w.way.s1); M.push([o.x, o.z, w.y(w.way.s1)]); if (!on) M.reverse(); if (a.in) L.push([...a.in, a.y]); L.push(...M); if (b.in) L.push([...b.in, b.y]); } return L; }
  /** Through the gates of a hall, on the way in or out. */
  gates({ R }, inwards) { const x = R.g0 + R.pitch * (Math.floor(R.nG / 2) + .5), L = [R.gz - 1.7, R.gz + 1.7].map(z => [...R.way.out(x, z), R.y]); return inwards ? L : L.reverse(); }
  /** Does a way from line to line lead out through one row of gates and in through another? */
  paid(steps) { let was = null; for (const [w, on] of steps) { const [a, b] = on ? [w.A, w.B] : [w.B, w.A]; if (was?.hall && was.out !== a.out) return false; was = b; } return true; }
  lay() {
    const { S } = this, W = L => L.map(([x, z, y]) => S.world(x, y, z)), strips = S.parts.flatMap(P => P.strips.map((q, i) => ({ P, q, node: P.zone + ':' + i }))); S.links ||= [];
    for (const [i, a] of strips.entries()) { const D = this.reach(a.node);
      for (const [id, tails] of this.tails) { const to = D.get(id); if (!to) continue; const last = to.steps.at(-1), [w, on] = last, e = on ? w.B : w.A, pts = this.points(to.steps), hall = this.places.get(id).zone, rest = [...new Set(to.steps.flatMap(([w]) => [w.A.zone, w.zone, w.B.zone]))]; for (const t of tails) { if (S.routes.some(r => r.part === a.P.zone && r.side === (a.q.wall || 1) && r.door === t.door)) continue; const mouth = t.zones[3]; S.routes.push({ door: t.door, part: a.P.zone, side: a.q.wall || 1, zones: [a.P.zone, e.port ? hall + 's0' : w.zone, hall, mouth, ...rest.filter(z => z !== a.P.zone && z !== hall)], pts: [...W(pts), ...t.pts.slice(e.out ? 6 : 4)] }); } }
      for (const b of strips.slice(i + 1)) { const to = D.get(b.node); if (!to || b.P === a.P || a.P.V.line === b.P.V.line && S.well?.doors.some(q => q.P === a.P)) continue; S.links.push({ from: a.P.zone, to: b.P.zone, side: a.q.wall || 1, sideTo: b.q.wall || 1, halls: [], length: Math.round(to.d), paid: this.paid(to.steps), zones: [a.P.zone, ...new Set(to.steps.flatMap(([w]) => [w.A.zone, w.zone, w.B.zone]).filter(z => z !== a.P.zone && z !== b.P.zone)), b.P.zone], pts: W(this.points(to.steps)) }); } }
    for (const w of this.ways) if (!w.kit) (S.routes2 ||= []).push({ kit: 1, zones: [w.A.zone, w.zone, w.B.zone], y0: w.A.y, pts: W(this.points([[w, true]])) });
    for (const a of strips) { const to = this.reach(a.node).get('away'); if (to) (S.beyond ||= []).push({ from: a.P.zone, to: to.steps.at(-1)[0].o.next, paid: this.paid(to.steps), pts: W(this.points(to.steps)) }); }
    const tour = S.links.slice().sort((a, b) => b.length - a.length)[0]; if (tour) S.tour = tour.pts; else { const [a, b] = strips, to = b && this.reach(a.node).get(b.node); if (to) S.tour = W(this.points(to.steps)); /* from one platform of the only line round to its other */ }
  }
  /** Lit posters on what the openings leave of the walls of a landing. */
  async posters(p) {
    const { S } = this, [w, l] = p.r.size, y = p.y + .35, L = []; for (const across of [true, false]) for (const s of [-1, 1]) { const half = (across ? l : w) / 2, holes = p.holes.filter(h => h.across === across && h.s === s).sort((a, b) => a.pos - b.pos); let v = -half; for (const h of [...holes, null]) { const to = h ? h.pos - h.half : half, n = Math.floor((to - v - .5) / 3); for (let i = 0; i < n; i++) L.push([across, s, v + (to - v) * (i + .5) / n]); v = h ? h.pos + h.half : to; } }
    this.F.in(p.zone); const f = S.finishes.add({ kind: 'paint', color: '#131415', gloss: .5 }), D = .1, wall = (across, s) => across ? s * w / 2 : s > 0 ? -l : 0;
    S.room(p.light, k => k.along(p.way, () => { for (const [across, s, v] of L) if (across) k.box(Math.min(wall(true, s), wall(true, s) - s * D), y, -l / 2 - v - .65, Math.max(wall(true, s), wall(true, s) - s * D), y + 1.8, -l / 2 - v + .65, f, s > 0 ? 'X' : 'x'); else k.box(v - .65, y, s > 0 ? -l : -D, v + .65, y + 1.8, s > 0 ? D - l : 0, f, s > 0 ? 'z' : 'Z'); }));
    S.room({ ...p.light, map: S.sheet.map }, k => k.along(p.way, () => { L.forEach(([across, s, v], i) => { const r = signs.art(S.sheet, i % 6); if (across) hang(k, r, s * (w / 2 - D - .005), y + .06, -l / 2 - v, 1.18, 1.68, -s * Math.PI / 2, .75); else hang(k, r, v, y + .06, s > 0 ? D + .005 - l : -D - .005, 1.18, 1.68, s > 0 ? 0 : Math.PI, .75); }); })); this.F.in(null);
  }
  /** Over every opening of a landing hangs what one reaches through it: trains with their end, other lines, the street. */
  async boards() {
    const { S } = this, ends = P => [P.V.A, P.V.B].map(q => q && (P.V.line.patterns?.find(p => p.way === q.i)?.to || T.tracks[q.i].stops.at(-1)?.stop.name)), sheet = S.sheet;
    for (const p of this.places.values()) { if (p.h || p.well) continue; await breath(); if (p.r.ads) await this.posters(p); const L = []; for (const w of this.ways) for (const [e, far] of [[w.A, w.B], [w.B, w.A]]) { if (e.node !== p.id) continue; const D = this.reach(p.id), seen = [...D].filter(([, r]) => r.steps[0]?.[0] === w).map(([n]) => n), trains = seen.filter(n => /^p\d+:/.test(n)), out = seen.find(n => this.tails.get(n)?.length); let r = null;
          if (far.P) { const P = far.P, t = P.tracks.length < 2 || !far.strip.wall ? 0 : (far.strip.wall > 0) === (P.tracks[1] === (P.V.B ? P.V.B.side / 2 : 0)) ? 1 : 0, to = ends(P); r = signs.way(sheet, P.V.line, (far.strip.wall ? to[t] : to[0]) || '', S.facts.name); } else if (trains.length) r = toLines(sheet, [...new Set(trains.map(n => this.S.parts.find(P => P.zone === n.split(':')[0]).V.line))], out); else if (out) r = signs.exit(sheet, plainStreet(this.S.street.find(d => d.id === this.tails.get(out)[0].door)?.street) || 'Carrer'); if (r) L.push([e.hole, r]); }
      if (L.length) { this.F.in(p.zone); const [w, l] = p.r.size, y = p.y + (p.r.door || 2.4) + .05; S.room({ ...p.light, map: sheet.map }, k => k.along(p.way, () => { for (const [h, r] of L) { const wide = Math.min(2, 2 * h.half - .1); if (h.across) hang(k, r, h.s * (w / 2 - .03), y, -l / 2 - h.pos, wide, wide * .14, -h.s * Math.PI / 2, .4); else hang(k, r, h.pos, y, h.s > 0 ? .03 - l : -.03, wide, wide * .14, h.s > 0 ? 0 : Math.PI, .4); } })); this.F.in(null); } }
  }
}

/** Doorways through the wall between two platforms that stand back to back, at these places along them. */
export async function pierce(S, P, Z, look, half = 1.2) {
  const [a, b] = [1, -1].map(w => P.strips.find(q => q.wall === w)), x0 = a.x1, x1 = b.x0, F = S.floors, f = q => S.finishes.add(q), stone = f(look.wall), floor = f(look.floor), lamp = f({ kind: 'glow', color: '#fffaf0', glow: 6 }), { way, y, zone } = P; F.in(zone); await breath();
  for (const z of Z) { P.holes.push({ side: 1, z0: z - half, z1: z + half }, { side: -1, z0: z - half, z1: z + half }); F.lay(way, x0 - .05, z + half, x1 + .05, z - half, y, y, { top: 2.2 }); for (const e of [-half, half]) F.fence(way, [x0, z + e], [x1, z + e], y - .2, y + 3); }
  S.room({ box: [x0, y, -P.half, x1, y + 2.3, P.half], tubes: [[(x0 + x1) / 2, y + 2.2, P.half, (x0 + x1) / 2, y + 2.2, -P.half, .7, .1]], amb: [.06, .06, .06], room: [[.1, .1, .1], [.2, .2, .2], [.08, .08, .08]] }, k => k.along(way, () => { for (const z of Z) { k.floor(x0, z - half, x1, z + half, y + .001, floor).ceil(x0, z - half, x1, z + half, y + 2.24, stone).wall([x1, z - half], [x0, z - half], y, y + 2.24, stone).wall([x0, z + half], [x1, z + half], y, y + 2.24, stone); k.box((x0 + x1) / 2 - .04, y + 2.2, z - half + .2, (x0 + x1) / 2 + .04, y + 2.23, z + half - .2, lamp, 'Y'); } })); F.in(null);
}
/** The walls across the tracks that an island looks at, as sides for bays, bands and lamps of clones/platform.js. */
export const across = (b, rim = 1.4, deep = 1.1) => { const T = b.P.tracks, l = T[T.length - 1]; return [{ wall: 1, x0: l + rim, x1: l + rim + deep }, { wall: -1, x0: T[0] - rim - deep, x1: T[0] - rim }]; };

/** The board of an exchange: an arrow, the lines, and the white square of the way out if that lies there too. */
export const toLines = (sheet, lines, out) => sheet.put('to' + lines.map(l => l.id).join() + (out ? '+' : ''), 640, 90, (g, w, h) => { g.fillStyle = '#0d0f10'; g.fillRect(0, 0, w, h); arrow(g, 44, h / 2, 22, Math.PI / 2); let x = 92; for (const l of lines) x += chip(g, x, 18, 54, l) + 12; if (out) { x += 16; g.fillStyle = '#fff'; g.fillRect(x, 20, 50, 50); g.fillStyle = '#0d0f10'; g.fillRect(x + 14, 32, 22, 38); } });

/**
 * Halls and passages by plan, for `halls` in a station's own file. Places are [x, z] in metres of the game, directions degrees of the compass.
 * o.rooms: { name: { at, dir, y, size: [across, along], high, look, more, ads: lit posters on its free walls } } are landings; with `hall: true` it is a hall with gates (its facts under the same name), `at` the middle of the wall one enters by from the trains, `dir` the way out, `port` half the width of its door, `hand: 'right'` if that door is at the right. `turn: true`: 7 m long and without gates. `ends: 'L1'` leaves it to the kit, at the end of these platforms nearest to `at`. `well: { P, at, top, ... }` is the shaft of a deep line (special/l9.js), P the numbers of its two platforms, `at` its place along the lower one; its one door is at its head. `lamps: false` with a `light` of its own for a landing lit otherwise.
 * o.ways: [{ from, to, w: half its width, via: [[x, z, height over its start], ...], esc: moving stairs beside the steps, look: { wall, floor, roof, step: the colour of its stairs }, long: a look for corridor.js, next: the station that builds the other half of it }]. Ends: a room by name ('mig', 'mig:far:1.5' for a wall and a place on it), a hall ('nord' its door, 'nord:left' and 'nord:right' its sides before the gates, 'nord:left:-8' eight metres in, beyond them, 'nord:far' the wall towards the street) or an opening in a platform { part, at, side, end }.
 */
export const plan = o => async (K, S, below) => { const L = new Layout(S, below, typeof o === 'function' ? o(S) : o); await L.settle(); L.join(); await L.halls(); await L.passages(); await L.landings(); L.lay(); await L.boards(); };
