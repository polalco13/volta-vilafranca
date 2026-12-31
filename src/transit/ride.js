// Her journey: the next train comes near with a key, the stations ahead are built while she rides, the voice says where, and she steps out where she likes. Also what a train sounds like, from the platform and from inside.
import * as THREE from 'three';
import { emit, on } from '../play/bus.js'; import { T, departures, runs, place, track, point } from './timetable.js'; import { now, skip } from './clock.js';
import * as Say from './say.js'; import { survey } from './kit/platform.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, esc = s => String(s).replace(/[<&]/g, '');

/** A floor that is nothing but what she stands on. */
const HOLD = { place() {}, tread() {}, piece: () => null, height: () => null, resolve: () => false, room: (x, y, z, dx, dz, far) => far, sound: () => 'rubber', gates: [], pieces: [], walls: [] };

export class Ride {
  constructor(trains) {
    this.trains = trains; this.below = trains.below; this.G = trains.G; this.foot = this.G.foot; this.got = new Map(); this.none = new Set(); this.t = 9; this.said = ''; this.sound = new Rail(this.G.sound); trains.ride = this; trains.lost = v => this.out(v);
    const d = this.box = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;bottom:11vh;transform:translateX(-50%);max-width:min(620px,86vw);padding:9px 16px 10px;border-radius:9px;background:rgba(14,16,18,.78);color:#fff;font:500 17px/1.35 var(--font-sans);text-align:center;opacity:0;transition:opacity .35s;pointer-events:none'; d.setAttribute('role', 'status'); this.G.ui.root.append(d); const f = this.veil = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;background:#07080a;opacity:0;pointer-events:none;transition:opacity .22s'; this.G.ui.root.before(f);
    this.foot.more.push({ key: k => this.key(k), hint: () => this.hint() }); on('board', ({ car }) => { if (car.train) { this.t = 9; this.gap = 0; } }); on('ridealong', run => { if (run.pattern.bus) return; run.aboard = true; this.along(run); }); on('station', ({ id, on: is }) => { if (!is) this.got.delete(id); });
  }
  /** The run she is aboard of, or null. */
  get run() { return this.foot.car?.train?.run || null; }
  caption(s, sec = 5) { this.box.textContent = s; this.box.style.opacity = 1; clearTimeout(this.off); this.off = setTimeout(() => this.box.style.opacity = 0, sec * 1000); emit('say', { text: s }); }
  need(id) { if (!id || this.none.has(id) || this.got.has(id)) return; this.got.set(id, null); this.below.need(id).then(S => this.got.set(id, S), () => { this.none.add(id); this.got.delete(id); }); }
  station(id) { for (const S of this.below.here) if (S.id === id) return S; return null; }

  // ---- waiting
  ways(S, part) { const M = S.ways ||= new Map(); if (!M.has(part)) M.set(part, survey(S.id, part)); return M.get(part); }
  /** The track she stands beside: { S, q (track of the kit's survey), d }. */
  beside() { const p = this.foot.pos; if (this.foot.car || !this.foot.deep) return null; let b = null; for (const S of this.below.here) for (const part of S.facts.parts || []) { const V = this.ways(S, part); for (const q of V ? [V.A, V.B] : []) { if (!q || Math.abs(q.y - this.foot.y) > 1.5) continue; const o = point(q.W, q.m, {}), s = (p.x - o.x) * Math.sin(o.yaw) - (p.z - o.z) * Math.cos(o.yaw); if (Math.abs(s) > (part.length || 90) / 2 + 4) continue; const c = point(q.W, q.m + s, {}), d = Math.hypot(c.x - p.x, c.z - p.z); if (d < 7 && (!b || d < b.d)) b = { S, q, d, line: V.line }; } } return b; }
  next() { const b = this.beside(); if (!b) return null; const D = departures(b.q.stop, now(), 1, P => P.way === b.q.i)[0]; return D ? { ...D, S: b.S } : null; }
  key(k) { if (k !== 'time' || !this.foot.deep || this.foot.car) return false; const d = this.next(); if (!d) return false; const away = d.s - now().s - 45; if (away < 4) return true; this.veil.style.opacity = 1; setTimeout(() => { skip(away); this.t = 9; setTimeout(() => this.veil.style.opacity = 0, 180); }, 240); return true; }
  hint() { const D = this.trains.driver, F = this.foot; if (F.car) return !F.car.train ? '' : this.run?.stop && this.run.open > .6 && !this.run.next.length ? 'Final de trajecte' : F.car.i === 0 && F.at.z < 0 || !F.seatNear() ? D.hint() : ''; if (!this.foot.deep) return ''; if ((this.ht = (this.ht || 0) + 1) % 4 === 1) { const d = this.next(), w = d && d.s - now().s; this.h = d && w > 70 ? `<kbd class="tap">T</kbd> ${w > 5400 ? `Primer tren a les ${String(Math.floor(d.s / 3600) % 24).padStart(2, '0')}:${String(Math.floor(d.s / 60) % 60).padStart(2, '0')}` : `Next train, ${esc(d.line.name)} to ${esc(d.to)}`}` : ''; this.h = [this.h, D.hint()].filter(Boolean).join(' · '); } return this.h || ''; }

  // ---- on board
  update(dt) {
    const r = this.run, F = this.foot; this.t += dt; if (r) { const v = F.car.train, S = r.stop && this.station(r.stop.station); if (S) F.from = S.floors; else for (const c of v.carriers) for (const d of c.doors) d.open = 0; // nothing is built there: the doors stay shut for her
      if (this.t > .5) { this.t = 0; const n = r.next, ids = [r.stop?.station, n[0]?.stop.station, n[1]?.stop.station].filter(Boolean); if (!r.stop && r.m - r.pattern.at[r.i] < 160) ids.unshift(r.pattern.stops[r.i].station); const want = [...new Set(ids)].slice(0, 3); for (const id of [...this.below.stations.keys()]) if (!want.includes(id)) this.below.drop(id); for (const id of want) this.need(id); }
      this.speak(r); }
    else if (F.deep && this.t > 1) { this.t = 0; const b = this.beside(); if (b) { const c = this.trains.list.find(q => q.pattern.way === b.q.i && q.stop !== null && q.stop.station === b.S.id) || null, P = b.q.W && T.tracks[b.q.i].stops, i = P?.findIndex(s => s.stop.station === b.S.id); if (P?.[i + 1]) this.need(P[i + 1].stop.station); } }
    this.sound.update(dt, this.trains, r);
  }
  speak(r) {
    const i = r.stop ? r.i : r.i + 1, s = r.pattern.stops[i], last = i === r.pattern.stops.length - 1, name = T.stations.get(s.station)?.name || s.name, far = r.stop ? 0 : r.pattern.at[i] - r.m; let k = ''; if (!r.stop && r.m - r.pattern.at[r.i] > 45) k = 'next' + i; if (!r.stop && far < 130 && far > 0) k = 'near' + i; if (r.stop && r.open > .2) k = 'here' + i; if (!k || k === this.said) return; const was = this.said; this.said = k;
    const change = s.station ? Say.links(s.station, r.line) : []; if (k.startsWith('next')) this.caption(Say.next(name, change, last), 6.5); else if (k.startsWith('near')) { if (was !== 'next' + i) this.caption(Say.next(name, change, last), 5); } else this.caption(last ? Say.END : Say.here(name), last ? 9 : 3);
  }
  /** The train is taken away with her in it: at the end of the line everybody is on the platform by then. */
  out(v) { const F = this.foot, r = v.run, s = r.pattern.stops[r.i]?.station, S = this.station(s) || [...this.below.here][0]; if (!S) { F.alight(null); return; } const c = v.cars[F.car.i], way = v.side === 2 ? 1 : v.side, side = c.turned ? -way : way, z = v.S.kinds[c.kind].doors.reduce((a, b) => Math.abs(b - F.at.z) < Math.abs(a - F.at.z) ? b : a), p = new THREE.Vector3(side * (v.F.w + 1), v.F.floor, z).applyMatrix4(c.M); F.from = S.floors; F.alight(S.floors); F.land(S.floors, p.x, p.z, p.y - .05); }
  /** From the live map into that very train. */
  async along(id) {
    const F = this.foot, r = runs(now()).find(q => q.id === (id?.id || id)); if (!r || r.line.kind === 'bus') return false; if (!F.active) F.leave('drop'); this.trains.keep = true; const o = place(r, 20), y = o.y + 1.2; this.veil.style.opacity = 1; await new Promise(q => setTimeout(q, 230)); const go = r.stop?.station || r.pattern.stops[Math.min(r.i + 1, r.pattern.stops.length - 1)].station; if (go) { this.need(go); if (this.got.has(go)) this.below.hasten(go, true).catch(() => {}); } F.land(HOLD); F.pos.set(o.x, 0, o.z); F.y = F.eyeY = y; // out of any other train, and nowhere for a moment
    for (let i = 0; i < 400; i++) { const v = this.trains.views.get(r.id); if (v) { const q = place(r, 20); F.pos.set(q.x, 0, q.z); const c = v.carriers[1] || v.carriers[0], e = c.matrix.elements; F.act = F.arm = null; F.pos.set(e[12], 0, e[14]); F.y = F.eyeY = e[13]; F.yaw = F.bike.camYaw = F.carYaw(c); F.board(c); F.from = null; this.t = 9; break; } F.pos.set(place(r, 20, o).x, 0, o.z); await new Promise(q => setTimeout(q, 50)); }
    this.trains.keep = false; this.veil.style.opacity = 0; emit('below', { on: true, station: null }); return !!F.car;
  }
}

/** Motors, wheels, wind, doors. One set of voices follows the train she is in, or else the nearest. */
class Rail {
  constructor(sound) { this.s = sound; this.joint = 0; }
  open() { const m = this.s.m, c = m.c, G = v => { const g = c.createGain(); g.gain.value = v; return g; }, n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let a = 0, seed = 7; for (let i = 0; i < n; i++) { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 1 | 0; const w = (seed >>> 0) / 2147483648 - 1; a = a * .985 + w * .12; d[i] = a * .6 + w * .16; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[n - 4000 + i] * (1 - i / 4000); this.out = G(1); this.out.connect(m.bike); this.pan = c.createStereoPanner(); this.pan.connect(this.out); this.echo = G(.25); this.pan.connect(this.echo); this.echo.connect(m.verb); const loop = (type, f, q) => { const s = c.createBufferSource(), k = c.createBiquadFilter(), g = G(0); s.buffer = b; s.loop = true; s.loopEnd = 3 - 4000 / c.sampleRate; k.type = type; k.frequency.value = f; k.Q.value = q; s.connect(k).connect(g).connect(this.pan); s.start(); return { f: k.frequency, g: g.gain }; };
    this.low = loop('lowpass', 90, .5); this.hiss = loop('bandpass', 700, .6); this.wind = loop('bandpass', 260, .8); this.air = loop('bandpass', 1900, .5); const tone = type => { const o = c.createOscillator(), f = c.createBiquadFilter(), g = G(0); o.type = type; f.type = 'lowpass'; f.frequency.value = 2600; o.connect(f).connect(g).connect(this.pan); o.start(); return { f: o.frequency, g: g.gain }; }; this.m1 = tone('sawtooth'); this.m2 = tone('triangle'); this.m3 = tone('sine'); this.ctx = c; }
  /** Pitch of the motor: old choppers climb in steps, new ones sing one note and slide. */
  tone(kind, v) { const f = v * 5.2; if (kind === 'gto') { const n = v < 1.4 ? 0 : v < 3.4 ? 27 : v < 5.6 ? 15 : v < 9 ? 9 : 5; return n ? [f * n, f * n * 2, f * 6] : [235, 470, f * 6]; } if (kind === 'fgc') return [180 + f * 7, 720, f * 9]; return [f * 6 + 60, 850 + v * 14, f * 12 + 120]; }
  update(dt, trains, mine) {
    const m = this.s.m; if (!m) return; if (this.ctx !== m.c) { this.kept ||= new WeakMap(); const had = this.kept.get(m.c); if (had) Object.assign(this, had); else { this.open(); const { out, pan, echo, low, hiss, wind, air, m1, m2, m3, ctx } = this; this.kept.set(m.c, { out, pan, echo, low, hiss, wind, air, m1, m2, m3, ctx }); } } let best = null, d = 1e9; for (const v of trains.views.values()) { const own = mine && v.run === mine, q = own ? 0 : v.d; if (mine ? own : q < d) { best = v; d = q; } } const to = (p, x, t = .09) => m.to(p, x, t); if (!best || (!mine && d > 260)) { for (const q of [this.low, this.hiss, this.wind, this.air, this.m1, this.m2, this.m3]) if (q) to(q.g, 0); this.was = null; return; }
    const r = best.run, v = r.v, F = trains.G.foot, acc = (v - (this.v0 ?? v)) / Math.max(dt, .001); this.v0 = v; this.a = (this.a || 0) + (clamp(acc, -1.4, 1.4) - (this.a || 0)) * Math.min(1, dt * 5); let near = 1; if (!mine) { let e = 1e9; for (const c of best.cars) e = Math.min(e, Math.hypot(c.at.x - F.pos.x, c.at.z - F.pos.z) - 8); e = Math.max(0, e); near = 1 / (1 + (e / 9) ** 1.5); const o = r.nose, yaw = trains.G.bike.camYaw || 0, dx = o.x - F.pos.x, dz = o.z - F.pos.z; to(this.pan.pan, clamp((dx * Math.cos(yaw) + dz * Math.sin(yaw)) / (Math.hypot(dx, dz) + 6), -.85, .85), .2); } else to(this.pan.pan, 0);
    const u = v / 20, k = best.F.motor, [f1, f2, f3] = this.tone(k, v), pull = clamp(Math.abs(this.a) * 1.1, 0, 1) * (v > .15 ? 1 : 0), inside = mine ? .8 : 2.7; to(this.low.g, near * (.05 + u * .62) * inside * (mine ? .5 : 1) * (v > .1 ? 1 : .5)); to(this.low.f, 70 + v * 15); to(this.hiss.g, near * u * u * .32 * inside * (mine ? 2.4 : 1)); to(this.hiss.f, 420 + v * 34); to(this.air.g, near * (.012 + (mine ? u * .07 : u * .16)) + (v > .3 && this.a < -.4 && v < 6 ? near * (mine ? .03 : .11) * (6 - v) / 6 : 0)); to(this.m1.f, Math.max(30, f1), .03); to(this.m2.f, Math.max(30, f2), .03); to(this.m3.f, Math.max(30, f3), .03); to(this.m1.g, near * pull * (k === 'gto' ? .03 : .008)); to(this.m2.g, near * pull * (k === 'gto' ? .012 : .017)); to(this.m3.g, near * pull * .02);
    const come = !mine && !r.stop && d < 240 ? clamp(1 - d / 240, 0, 1) * clamp(v / 12, 0, 1) : 0; to(this.wind.g, come * .3 + (mine ? u * u * .1 : 0), .4); to(this.wind.f, 210 + come * 260, .4); this.gust = come;
    // joints under the wheels: two and two
    this.joint += v * dt; if (this.joint > 17.2) { this.joint %= 17.2; const g = near * clamp(v / 14, 0, 1) * .16; if (g > .012) for (const at of [0, 2.1 / Math.max(v, 4)]) m.shot('knock', { gain: g, rate: .62, at, bus: this.pan, send: .1 }); }
    // doors
    const w = this.was || {}; if (r.open > 0 && !w.open && w.id === r.id) { m.ping(1180, .09, .05 * near, 'sine'); m.shot('gear', { gain: .12 * near, rate: .5, bus: this.pan, send: .2 }); } if (r.stop && r.leaves && r.open > .02) { const left = r.leaves - trains.clock.s; if (left < 3.2) { this.beep = (this.beep || 0) - dt; if (this.beep <= 0) { this.beep = .34; m.ping(1568, .11, .045 * near, 'square'); } } else this.beep = 0; } if (r.open === 0 && w.open > 0 && w.id === r.id) m.shot('knock', { gain: .3 * near, rate: .8, bus: this.pan, send: .3 }); this.was = { id: r.id, open: r.open };
  }
}
