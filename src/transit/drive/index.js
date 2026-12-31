import { emit, on } from '../../play/bus.js';
import { sit } from '../../play/moves.js';
import { T, delay, path, place, point } from '../timetable.js';
import { now, skip } from '../clock.js';
import { Trip } from './trip.js';
import { neighbours, authority, holdBack, recover } from './spacing.js';
import { SERIES, seriesOf, train } from '../stock/facts.js';
import { Cab } from './cab.js';
import { Hud } from './hud.js';
import { Mark } from './mark.js';
import { SHEET, draw } from './screens.js';

const KMH = 3.6, REPEAT = .32, LOOK = .25, DRAW = .12, STEP = { KeyW: 1, ArrowUp: 1, KeyS: -1, ArrowDown: -1 }, kbd = k => `<kbd class="tap">${k}</kbd>`;
const badge = line => line.id.replace(/(\d)[NS]$/, '$1');
const lengthOf = run => train(SERIES[seriesOf(run.line.id, run.id)]).length;
const drivable = run => run.line.kind === 'metro' || run.line.kind === 'rail';

/** The player at the desk of a train of the timetable: how she gets there, what her keys do, and how she leaves it. */
export class Driver {
  constructor(trains) {
    this.trains = trains; this.below = trains.below; this.foot = trains.G.foot; this.trip = null; this.wanted = null; this.cabs = new Map();
    this.canvas = document.createElement('canvas'); [this.canvas.width, this.canvas.height] = SHEET;
    this.hud = new Hud(trains.G.ui.root, name => this.act(name)); this.foot.more.unshift({ key: k => this.key(k), hint: () => '' });
    this.shot = { from: [0, 0, 0], at: [0, 0, 0], fov: 52 }; this.t = { look: 9, draw: 9, hold: 0, warn: 0 };
    this.taps = []; addEventListener('keydown', e => { const way = STEP[e.code]; if (!this.trip || e.repeat) return; if (way) this.taps.push(way); if (e.code === 'KeyC') this.act('assist'); });
    on('clock', () => { const s = now().s, d = this.trip && this.s !== undefined ? s - this.s : 0; if (this.trip && Math.abs(d) > 2) { if (!this.waiting) this.trip.shifted(d); this.s = s; } this.waiting = false; });
  }
  get run() { return this.trip?.run || null; }
  is(run) { return this.trip?.run === run; }

  /** The train she could take now: the one she rides, or the one at her platform, or the next to come there. */
  offer() {
    const f = this.foot, ride = this.trains.ride; if (this.trip || this.wanted || !f.deep) return null;
    if (f.car) return f.car.train && drivable(f.car.train.run) ? { id: f.car.train.run.id } : null;
    const b = ride.beside(); if (!b) return null;
    const here = this.trains.list.find(r => r.pattern.way === b.q.i && r.stop?.station === b.S.id && r.i < r.pattern.stops.length - 1 && r.open > .4 && (r.leaves ?? 0) - now().s > 5); if (here) return drivable(here) ? { id: here.id, station: b.S.id } : null;
    const d = ride.next(); return d && d.line.kind !== 'funicular' ? { id: d.run, station: b.S.id, s: d.s } : null;
  }
  hint() { return this.offer() ? `${kbd('B')} Drive ${this.foot.car ? 'this train' : 'it'}` : ''; }

  key(k) {
    if (!this.trip) { if (k !== 'bell') return false; const o = this.offer(); if (!o) return false; this.begin(o); return true; }
    const name = { use: 'doors', hop: 'stop', bell: 'leave', drop: 'leave', time: 'wait' }[k]; if (name) this.act(name); return !!name;
  }
  act(name) {
    const { trip: t, foot: f } = this; if (!t) return; const M = t.motion;
    if (name === 'power' || name === 'brake') { M.shift(name === 'power' ? 1 : -1); this.click(); }
    if (name === 'doors') { this.said = null; if (!t.door(now().s) && t.doors === 'shut') this.say(M.v > 0 ? 'Stop first' : 'Not at the mark', 2.4, true); }
    if (name === 'stop') { M.urgent(); this.click(); }
    if (name === 'assist') { M.assist = !M.assist; this.say(M.assist ? 'Stop assist on' : 'Stop assist off: the braking is yours', 3); }
    if (name === 'view') f.view = f.view ? 0 : 1;
    if (name === 'wait' && t.standing && t.doors === 'open' && t.i < t.end) { const d = t.due - 7 - now().s; if (d > 3) { this.waiting = true; skip(d); this.s = now().s; } }
    if (name === 'leave') this.leave();
  }
  show(on) { this.hud.show(on); this.trains.ride.box.style.display = on ? 'none' : ''; }
  click() { this.foot.sound.one?.('gear', .1, { rate: 1.7 }); }
  say(text, seconds = 3, bad = false) { this.said = { text, bad, t: seconds }; }

  begin(o) {
    const wait = o.s === undefined ? 0 : o.s - now().s - 30; this.wanted = { ...o, t: 0 };
    if (wait < 4) return; const v = this.trains.ride.veil.style; v.opacity = 1; setTimeout(() => { skip(wait); this.trains.ride.t = 9; setTimeout(() => v.opacity = 0, 180); }, 240);
  }
  /** Waits for the train she asked for, until it stands with its doors open. */
  await(dt) {
    const w = this.wanted, f = this.foot, v = this.trains.views.get(w.id), r = v?.run; w.t += dt;
    if (w.t > 60 || !f.deep || f.car && f.car.train !== v || !f.car && w.t > 1 && !this.trains.ride.beside()) { this.wanted = null; return; }
    if (r && (f.car || r.stop?.station === w.station && r.open > .9)) { this.wanted = null; this.take(v).catch(e => console.error('cab', e)); }
  }

  async take(v) {
    const f = this.foot, run = v.run, series = v.series, ui = this.trains.ride.veil.style; if (f.act && f.act.name !== 'sit') return; ui.opacity = 1; this.taking = true;
    try {
      const cab = await this.cab(v); await new Promise(q => setTimeout(q, 230)); if (this.trains.views.get(run.id) !== v || !f.deep || series !== v.series) return;
      const s = now().s, from = f.floor || f.from; this.trip = new Trip(run, s, { length: v.length, room: /^L(9|10)/.test(run.line.id) ? .6 : 2, tell: (w, d) => this.hear(w, d) }); delay(run, 0, this.trip); this.view = v; this.now = cab; this.s = s;
      if (f.car) f.swap(() => { f.car = v.carriers[0]; }); else f.board(v.carriers[0]); f.from = from; f.at ||= {}; f.sat = cab.seat; Object.assign(f.at, { x: cab.seat.x, y: 0, z: cab.seat.z, yaw: 0 }); f.carry(); f.yaw0 = f.yaw; f.bike.camYaw = f.yaw; f.bike.look = f.bike.camPitch = 0; f.view = 0; f.start('drive', Infinity, { pose: () => sit(f.t, 1, cab.seat.y) }); f.act.t = 1; f.act.fov = 74; f.ui.hint(f.h = '');
      this.mark = new Mark(v.F.cars.length); await this.below.ready(this.mark.group); if (!this.trip) return; this.below.scene.add(cab.group, this.mark.group); this.t.look = 9; this.show(true); this.stops = 0; emit('drivetrain', { on: true, line: run.line.id });
      f.ui.toast(`${badge(run.line)} · ${run.to}`, this.trip.standing ? 'E shuts the doors. Then W for power, S to brake' : 'The train is yours. W for power, S to brake', 'With stop assist on, let go of the power before the station: the train stops at the mark', 7000);
    } finally { this.taking = false; ui.opacity = 0; }
  }
  /** One cab for each series and line, kept once it is made. */
  async cab(v) {
    const key = v.series + ' ' + v.lineId; if (this.cabs.has(key)) return this.cabs.get(key);
    const cab = new Cab(v.S, v.line, this.canvas); await this.below.ready(cab.group); this.cabs.set(key, cab); if (this.cabs.size > 3) { const [k, old] = this.cabs.entries().next().value; if (old !== this.now) { this.cabs.delete(k); old.dispose(); } } return cab;
  }

  hear(what, d) {
    const run = this.run, stop = i => T.stations.get(run.pattern.stops[i].station)?.name || run.pattern.stops[i].name, far = Math.abs(d.error ?? 0);
    if (what === 'arrive' || what === 'end') { this.stops++; const by = far < .1 ? 'Exactly at the mark' : `${far.toFixed(1)} m ${d.error > 0 ? 'past' : 'before'} the mark`; this.say(`${by}. E opens the doors`, 6); emit('trainstop', { line: run.line.id, station: run.pattern.stops[d.i].station, error: far, late: d.late, end: what === 'end' }); }
    if (what === 'end') this.foot.ui.toast(`${stop(d.i)}: end of the line`, `${this.stops} stops served`, 'E opens the doors, then B leaves the cab', 7000);
    if (what === 'wait') this.say(`Too early to leave: ${Math.ceil(d.seconds)} s to go. T goes there`, 3);
    if (what === 'crowd') this.say('People are still getting on', 2);
    if (what === 'miss') this.say(`You went through ${stop(d.i)}`, 5, true);
  }

  /** Out to the platform, where the doors are open; the timetable takes the train back. */
  leave() {
    const t = this.trip; if (!t) return; if (!t.standing || t.open < .9) { this.say(t.standing ? 'Open the doors first: E' : 'Stop at a platform first', 3, true); return; }
    const v = this.view; this.foot.glide(); this.trains.lost(v); this.release();
  }
  /** Gives the train back to the timetable, however she came to leave it. */
  release() {
    const t = this.trip; if (!t) return; const run = t.run, s = now().s, at = t.standing ? t.i === t.end ? t.R.arr[t.end] + 4 : Math.min(s - t.zero, t.R.dep[t.i] - 8) : null;
    delay(run, Math.max(0, at === null ? t.lag : s - t.zero - at)); this.trip = this.view = null; this.show(false); this.now?.group.removeFromParent(); this.now = null; this.mark?.dispose(); this.mark = null; const f = this.foot; if (f.shot === this.shot) f.shot = null; emit('drivetrain', { on: false });
  }

  /** One step of the handle for each press, however short, and more while it is held; held, it stays at neutral. */
  handle(dt) {
    const I = this.foot.I, way = I.go ? 1 : I.brake ? -1 : 0, H = this.t, taps = this.taps.splice(0), turn = q => this.act(q > 0 ? 'power' : 'brake');
    if (!way) { taps.forEach(turn); this.way = 0; return; }
    if (way !== this.way) { this.way = way; H.hold = REPEAT * 1.4; turn(way); return; }
    if ((H.hold -= dt) > 0) return;
    H.hold = REPEAT; if (this.trip.motion.notch !== 0) turn(way);
  }

  /** Before the trains are laid on their tracks. */
  step(dt) {
    recover(dt); if (this.wanted) this.await(dt); const t = this.trip; if (!t) return; const f = this.foot; if (f.car !== this.view?.carriers[0] || f.act?.name !== 'drive') { this.release(); return; }
    const clock = now(), M = t.motion, H = this.t, gone = Math.max(0, Math.min(.25, clock.s - this.s)); this.s = clock.s; this.handle(dt);
    if ((H.look += dt) > LOOK) { H.look = 0; const n = neighbours(t.run, clock); M.ahead = authority(n.front, lengthOf); holdBack(t.run, n.rear, clock, lengthOf); }
    for (let left = gone; left > 0; left -= 1 / 60) t.step(Math.min(left, 1 / 60), clock.s);
    if (M.warning && (H.warn -= dt) < 0) { H.warn = .45; f.sound.m?.ping?.(M.cutting ? 1560 : 1180, .12, .05, 'square'); } if (this.said && (this.said.t -= dt) < 0) this.said = null;
  }
  /** Once the trains lie on their tracks. */
  place(dt) {
    const t = this.trip, v = this.view, cab = this.now; if (!t || !v || !cab || !this.mark) return; const f = this.foot, run = t.run, M = t.motion, next = t.standing ? t.i : Math.min(t.i + 1, t.end), stop = run.pattern.stops[next], side = this.trains.sideOf(run.pattern.way, stop);
    const near = t.gap < 60 || t.standing ? 1 : 0; cab.place(v.cars[0].M, near && M.m - t.at[next] < 20 && t.gap < 90 ? 1 : 0, M.notch, dt); this.mark.place(point(path(run.pattern), t.at[next], this.o ||= {}), side === 2 ? 1 : -side); this.mark.signal(M.ahead - t.at[next] > 60);
    const q = this.q = { line: badge(run.line), color: run.line.color, text: run.line.text, to: run.to, name: T.stations.get(stop.station)?.name || stop.name, standing: t.standing, side: t.standing || t.gap < 200 ? side : 0, open: t.open, cars: v.F.cars.length, pairs: (v.F.door.at.mid || v.F.door.at.cab).length, due: t.standing && t.i === t.end ? null : t.due, speed: M.v * KMH, permitted: M.permitted * KMH, limit: M.limit(M.m) * KMH, over: M.warning, notch: M.notch, assist: M.assist, gap: t.gap, lag: t.lag, s: this.s, share: t.standing ? 1 : 1 - Math.max(0, t.gap) / (t.at[next] - t.at[t.i] || 1) };
    if ((this.t.draw += dt) > DRAW) { this.t.draw = 0; draw(this.canvas, q); cab.map.needsUpdate = true; }
    const say = this.said || (M.notch === -5 ? { text: M.v > 0 ? 'Emergency brake' : 'S or W frees the brake' } : M.cutting ? { text: 'Too fast: the train brakes itself', bad: true } : M.warning ? { text: `Slow down to ${Math.round(q.permitted)} km/h`, bad: true } : M.assisting && !t.standing ? { text: `Stop assist · ${t.gap.toFixed(0)} m` } : t.standing && t.doors === 'shut' ? { text: t.opened === null ? 'E opens the doors' : t.i < t.end ? 'Doors shut. W to leave' : '' } : t.standing && t.doors === 'open' ? { text: t.i === t.end ? 'B leaves the cab' : this.s > t.due - 6 ? 'Time to go: E shuts the doors' : 'E shuts the doors' } : !t.standing && M.v === 0 && t.gap < 0 ? { text: 'Past the mark: hold S to set back' } : null); this.hud.update(q, say?.text, say?.bad); this.outside(run);
  }
  /** The view from beside the track, looking at the train as it comes. */
  outside(run) {
    const f = this.foot; if (!f.view) { if (f.shot === this.shot) f.shot = null; return; }
    const a = place(run, -13, this.a ||= {}), b = place(run, 5, this.b ||= {}), h = f.lift, s = Math.sin(a.yaw), c = -Math.cos(a.yaw), turn = f.bike.look || 0, off = 1.5 * Math.cos(turn); this.shot.from = [a.x - c * off, a.y + 2.7 - h, a.z + s * off]; this.shot.at = [b.x, b.y + 2 - h, b.z]; f.shot = this.shot;
  }
}
