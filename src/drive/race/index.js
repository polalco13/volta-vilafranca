import { project } from '../../city.js';
import { clamp, hash } from '../../data.js';
import { emit } from '../../play/bus.js';
import { RACES, RIVALS, PRIZES } from './places.js';
import { layRoute, racingLine, grid } from './route.js';
import { Wake } from './wake.js';
import { Rival } from './rival.js';
import { Marks } from './marks.js';
import { Meet } from './meet.js';
import { Guide } from './guide.js';
import { Board } from './board.js';
import { Dare } from './dare.js';

const RED = 10, RETRY = 3, FINAL = 400, NEAR = 9, SLOW = 16, CLEAR = 70, ME = 'You', HASTE = .06, EASE = .3, STRETCH = 520, DAY = .07, PARKED = 8.5, OFF = 1.4;

/** Races against drivers of the game. One is always in one state: null, 'coming' (the way is looked for), 'red', 'go' or 'done'. Everybody starts at the same green light and only the gates count: any way between them is allowed. */
export class Races {
  /** drive: src/drive/index.js; arrive(x, z): builds the town round a new place; saved(): what is kept of the play; save(). */
  constructor(drive, { arrive, saved, save }) {
    Object.assign(this, { drive, arrive, saved, save }); this.state = null; this.rivals = []; this.places = RACES.map(r => { const [x, z] = project(...r.at[0]); return { x, z, race: r }; }); this.marks = null; this.board = new Board(drive.ui.root); this.outlines = []; this.dare = new Dare(this); this.meet = new Meet(this);
  }
  get on() { return this.state !== null && this.state !== 'done'; }
  startGuide() {
    const D = this.drive;
    this.guide ??= new Guide(D.scene, D.streets);
    this.guide.start(this.line, this.way.steps, this.gates.at(-1).m);
    this.prepared ??= D.prepare?.(this.guide.ribbon.mesh);
  }
  /** The signs on the maps. Each start is moved onto the road first. */
  signs() { const G = this.drive.gps(), S = this.drive.streets; if (this.signed || !G?.blips) return; this.signed = true; for (const p of this.places) { const q = S.nearest(p.x, p.z, 40, 5); if (q) { p.x = q.x; p.z = q.z; p.road = q; } G.blips.add({ id: 'race ' + p.race.id, x: p.x, z: p.z, icon: 'race', label: p.race.name, data: { text: p.race.rivals ? `${p.race.text} ${p.race.rivals} rivals. First prize €${PRIZES[0]}.` : `${p.race.text} No rivals and no time limit.`, race: p.race.id, start: p.race.rivals ? 'Start this race' : 'Drive a lap' } }); } G.race = id => this.begin(id); }
  get store() { const S = this.saved(); return S.races ??= { money: 0, best: {}, won: [] }; }

  /** The start one stands at in the car, slow enough to mean it. */
  here() { const D = this.drive, c = D.body; if (!D.on || D.working || this.on || c.speed > SLOW || D.chase?.state) return null; return this.places.find(p => Math.hypot(p.x - c.x, p.z - c.z) < NEAR)?.race || null; }
  /** Enter: starts the race one stands at, or the same one again. True if there was one. */
  enter() { if (this.on || this.dare.take()) return true; if (this.state === 'done') { this.again(); return true; } const id = this.here()?.id; if (!id) return false; this.begin(id); return true; }
  again() {
    if (this.pending || this.board.end.querySelector('.season')) return;
    if (this.race.id === 'dare') return this.close();
    const kit = this.season?.outcome?.kit;
    if (kit && this.season.status(kit).ready) return this.season.start(kit);
    return this.begin(this.race.id);
  }

  async loadSeason() {
    const { Season } = await import('./season.js');
    return this.season ??= new Season(this);
  }
  /** guest: the only rival, for whom nothing is won or written down: the story's (src/story). */
  async begin(id, kit = null, guest = null) {
    const race = RACES.find(r => r.id === id), D = this.drive; if (!race || this.on) return; if (D.working) return D.ui.toast(D.taxi.on ? 'Taxi mode' : 'Express Delivery', 'Press X to go off duty first.', '', 2200); if (D.chase?.on) return D.ui.toast('Not now', 'First lose the police.', '', 2200); this.close(); this.dare.drop(); this.meet.clear(); this.state = 'coming'; this.race = race; this.guest = guest;
    const entry = this.entry = {};
    try {
      if (!this.course) {
        const [{ Course }] = await Promise.all([import('./course.js'), this.loadSeason()]);
        if (this.entry !== entry) return;
        this.course = new Course(D);
      }
      this.season.duel = kit;
      const G = D.gps(); await G.tiles.ready; const route = await layRoute(race, (...a) => G.tiles.ask(...a));
      if (this.entry !== entry) return;
      const seated = await D.seated(); if (this.entry !== entry) return; if (!seated) return this.stop();
      this.way = route.way; this.way.seconds = this.way.len / 27; this.gates = route.gates; const q = route.way.pts, yaw = Math.atan2(q[4] - q[0], q[1] - q[5]); D.stand(q[0], q[1], yaw); if (race.night) this.dark(); await this.arrive(q[0], q[1]);
      if (this.entry !== entry) return;
      D.traffic.clear(); this.line = racingLine(route.way, D.streets);
      const crew = this.crew(race, race.rivals), spots = grid(this.line, crew.length + 1, o => D.obstacles.free(o), D.body, crew.length ? 14 : 0);
      if (spots.length < Math.min(2, crew.length + 1) || race.elimination && spots.length !== race.rivals + 1) throw new Error('no room for the grid of ' + id);
      const me = spots.splice(Math.min(spots.length - 1, Math.ceil(spots.length * .6)), 1)[0];
      this.turn = (this.turn || 0) + 1; this.rivals = spots.map((s, i) => { const r = new Rival(crew[i], i, { traffic: D.traffic, streets: D.streets, obstacles: D.obstacles, line: this.line, race, gates: this.gates }); r.place(s); r.pilot.skill *= 1 - hash(this.turn * 5 + i, 23) * DAY; r.gate = 0; return r; });
      D.traffic.racers = this.rivals.map(r => r.item); D.stand(me.x, me.z, me.yaw); D.glide(1.2); this.start = me;
      this.red = this.lastRace === id && this.lastKit === kit ? RETRY : RED;
      this.speaker = this.rivals.length ? this.rivals.reduce((a, r) => Math.hypot(me.x - r.body.x, me.z - r.body.z) < Math.hypot(me.x - a.body.x, me.z - a.body.z) ? r : a).who : null;
      this.t = -this.red; this.said = 0; this.gate = 0; this.time = 0; this.done = []; this.out = []; this.lapGates = race.elimination ? this.gates.length / race.rivals : 0; this.near = this.count(D.body, this);
      this.prizes = race.rivals ? PRIZES : []; G.follow(route.way, this.gates.at(-1), race.name); D.held = true; this.state = 'red'; this.board.racing(true); this.fast(true); this.mark(); this.startGuide(); this.course.grid(this); emit('race', { id, state: 'red' });
    } catch (e) { if (this.entry !== entry) return; console.error(e); this.stop(); D.ui.toast('This race cannot start', 'Try another one.', '', 3000); }
  }
  /** The light has turned green for a dare: from where both stand. */
  off(n, prize) { const D = this.drive; this.close(); this.guest = null; Object.assign(this, { race: n.race, way: n.route.way, gates: n.route.gates, line: n.line, rivals: [n.r], prizes: [prize], gate: 0, time: 0, t: 0, done: [], out: [], lapGates: 0, turn: (this.turn || 0) + 1, start: { x: n.x, z: n.z, yaw: n.yaw, at: 0 } }); this.way.seconds = this.way.len / 27; n.r.pilot.start(0); D.traffic.racers = [n.r.item]; this.near = this.count(D.body, { gate: 0 }); D.gps().follow(this.way, this.gates.at(-1), this.race.name); this.mark(); this.startGuide(); this.board.racing(true); this.fast(true); this.green(); }
  /** Who drives against you: others each time, never the same twice in one race. */
  crew(race, n) {
    if (this.guest) return [this.guest];
    const opponent = this.season?.opponent(race.id);
    if (opponent) return [opponent];
    if (this.season?.duel) this.season.cancel();
    const k = (this.turn || 0) + 1 + this.store.won.length * 3;
    return RIVALS.map((r, i) => [r.home === race.id ? -1 : hash(i * 13 + k, race.id.length * 7 + k), r]).sort((a, b) => a[0] - b[0]).map(q => q[1]).slice(0, n);
  }

  mark() { const g = this.gates[this.gate]; this.marks.next(g, g ? Math.max(6, Math.min(11, this.drive.streets.w[this.drive.streets.nearest(g.x, g.z, 12, 8)?.e] / 2 + 1.6 || 8)) : 0, this.gate === this.gates.length - 1); }
  /** Metres still to go for a car whose next gate is c.gate: straight to that gate, then along the way. */
  count(body, c) { const g = this.gates[c.gate]; return g ? Math.hypot(g.x - body.x, g.z - body.z) + this.gates.at(-1).m - g.m : 0; }
  through(body, c) { const g = this.gates[c.gate]; return g && Math.hypot(g.x - body.x, g.z - body.z) < g.r; }

  /** Before the traffic moves. */
  step(dt, clock) {
    const D = this.drive; this.signs(); if (dt > 0) this.dare.step(dt, clock);
    this.marks ??= new Marks(D.scene, D.streets);
    const start = this.marks.update(dt, D.bike.pos, this.on ? [] : this.places);
    this.meet.update(this.state === null && !D.traffic.racers.length && start?.race.rivals ? start : null);
    this.offer(); if (this.state !== 'red' && this.state !== 'go' && this.state !== 'done' || this.pending || !(dt > 0)) return; /* the first step after a jump can last less than nothing */
    this.t += dt; const go = this.state !== 'red'; if (this.state === 'red') this.wait(); if (this.state === null) return;
    if (this.state === 'go') {
      this.time = this.t;
      this.course?.step(dt);
      if (this.through(D.body, this)) {
        D.gps().done = this.gates[this.gate++].m;
        D.sound.ping(this.gate === this.gates.length ? 1319 : 988, .3, .06, 'triangle'); this.mark();
        if (this.gate === this.gates.length) return this.finish();
        if (this.lapGates) this.guide.pilot.start(this.closest(D.body));
      }
      this.near = this.count(D.body, this);
    }
    this.drivers(dt, go);
    if (this.state === 'go' && this.lapGates) this.cut();
    if (this.on) this.lead(dt); if (this.state === 'go') this.tell(dt);
  }
  /** Shows the player the line and the next turn. */
  lead(dt) {
    const D = this.drive, G = D.gps(), go = this.state === 'go', c = this.guide.step(dt, D.body, this.outlines, this.gates[this.gate], { go, night: G.night, shown: G.saved.line, closest: () => this.closest(D.body) });
    this.board.turn(go && this.time > OFF ? c : null, this.nextGate);
  }
  /** Outlines of everything that drives or stands about, for whoever has to go round it. */
  all() {
    const T = this.drive.traffic, all = this.outlines; all.length = 0; for (const v of T.v) { if (v.gone) continue; const k = T.types[v.t]; all.push({ x: v.x, z: v.z, fx: Math.sin(v.yaw), fz: -Math.cos(v.yaw), hl: k.L / 2, hw: k.w, v: v.v }); } for (const v of T.loose) all.push({ x: v.x, z: v.z, fx: v.loose.fx, fz: v.loose.fz, hl: v.loose.hl, hw: v.loose.hw, v: v.loose.v }); if (this.drive.on) all.push({ ...this.drive.outline, body: this.drive.body }); for (const r of [...this.rivals, ...this.dare.gone]) all.push(r.outline); return all;
  }
  drivers(dt, go) {
    const all = this.all();
    for (const r of this.rivals) {
      let drives = go;
      if (r.gate >= this.gates.length) {
        const last = this.done.findIndex(d => d[0] === r); r.pilot.prefer = 9; r.pilot.pace = .42;
        if (this.line[r.pilot.i].way > this.way.len - 6 - last * PARKED) { r.pilot.pace = 0; drives = false; }
      } else {
        const left = this.count(r.body, r), assist = clamp((Math.min(left, this.near) - FINAL) / FINAL, 0, 1);
        r.pilot.pace = 1 + assist * clamp((left - this.near) / STRETCH, -EASE, HASTE);
      }
      r.step(dt, all, drives);
      if (go && (this.through(r.body, r) || !this.lapGates && r.gate < this.gates.length && this.line[r.pilot.i].way > this.gates[r.gate].m + 25)) {
        if (++r.gate === this.gates.length) this.done.push([r, this.time]);
      }
    }
  }
  /** The red light: engines hum, drivers talk, whatever stands on the grid drives off. */
  wait() {
    const D = this.drive, T = D.traffic, left = -this.t, n = Math.ceil(left), retry = this.red === RETRY;
    const who = retry ? this.speaker : this.rivals[Math.max(0, Math.floor((RED - left) / 2.4)) % this.rivals.length]?.who;
    for (let i = T.v.length - 1; i >= 0; i--) if (Math.hypot(T.v[i].x - this.start.x, T.v[i].z - this.start.z) < CLEAR && (left > this.red - .6 || Math.hypot(T.v[i].x - this.start.x, T.v[i].z - this.start.z) < 26)) T.drop(i);
    if (n !== this.said) { this.said = n; if (n <= 3 && n > 0) D.sound.ping(523, .16, .07, 'square'); }
    if (left > 0) {
      if (!who) return this.board.start(left < 1.2 ? 'amber' : 'red', this.race, n, null, retry);
      const line = who.home === this.race.id ? who.trick : who.says[Math.floor(hash(this.turn, who.name.length) * who.says.length)];
      return this.board.start(left < 1.2 ? 'amber' : 'red', this.race, n, [who.name, line], retry);
    }
    this.t = 0; this.green();
  }
  green() {
    const D = this.drive; this.state = 'go'; D.held = false; D.view.overlook(true); D.hush(true); D.sound.ping(1047, .7, .09, 'square'); this.board.start('green', this.race); this.board.focused(true); D.boost.kick = 1;
    this.lastRace = this.race.id; this.lastKit = this.season?.duel ?? null;
    this.greenTimer = setTimeout(() => this.board.start(null), 1300);
    this.wake = new Wake(this); D.extras.push(this.wake);
    if (this.season) this.season.wear(true);
    else this.loadSeason().then(s => { if (this.state === 'go') s.wear(true); }).catch(e => console.error(e));
    this.course?.start();
    emit('race', { id: this.race.id, state: 'go' });
  }
  get nextGate() { return (this.lapGates ? this.gate % this.lapGates : this.gate) + 1; }
  order() {
    if (this.standings) return this.standings;
    const me = { me: true, name: ME, gate: this.gate, far: this.near, t: this.mine };
    const others = this.rivals.map(r => ({ name: r.who.name, gate: r.gate, far: this.count(r.body, r), t: this.done.find(d => d[0] === r)?.[1], r }));
    return [me, ...others].sort((a, b) => (a.t ?? Infinity) - (b.t ?? Infinity) || (this.lapGates && b.gate - a.gate) || a.far - b.far);
  }
  cut() {
    const lap = this.out.length + 1, line = lap * this.lapGates;
    if (this.rivals.length < 2 || this.gate < line && !this.rivals.some(r => r.gate >= line)) return;
    const last = this.order().at(-1);
    if (last.me) return this.finish(lap);
    this.out.unshift({ ...last, out: lap }); this.cutTime = this.time;
    this.rivals.splice(this.rivals.indexOf(last.r), 1);
    this.drive.traffic.racers = this.rivals.map(r => r.item);
  }
  tell(dt) {
    const L = this.order(), first = L[0], lap = this.lapGates ? Math.floor(this.gate / this.lapGates) + 1 : 0;
    const out = lap && this.out.length && this.time - this.cutTime < 3 ? this.out[0].name : null;
    this.board.way(dt, { solo: !this.race.rivals, corner: this.race.corners?.[this.gate], place: L.findIndex(q => q.me) + 1, of: L.length, gate: this.nextGate, gates: this.lapGates || this.gates.length, lap, laps: this.race.rivals, out, wake: this.wake?.hint, time: this.time, left: this.near, list: L.map(q => [q.name, q.me, Math.max(0, q.far - first.far)]) });
  }

  finish(eliminated = 0) {
    if (this.guest) return this.settle();
    const S = this.store, id = this.race.id, before = S.best[id], dare = id === 'dare', duel = this.season?.duel;
    if (!eliminated) { this.mine = this.time; this.near = 0; }
    const L = this.order(), place = L.findIndex(q => q.me) + 1, prize = eliminated ? 0 : this.prizes[place - 1] || 0;
    if (eliminated) L[place - 1].out = eliminated;
    if (this.lapGates) { L.push(...this.out); this.standings = L; }
    const record = !dare && !duel && !eliminated && (!before || this.time < before);
    S.money += prize;
    if (record) S.best[id] = this.time;
    if (place === 1 && !dare && !duel && !S.won.includes(id)) S.won.push(id);
    if (dare && place === 1) S.dares = (S.dares || 0) + 1;
    this.season?.finish(place); this.save();
    this.board.racing(false); this.board.start(null);
    this.pending = { race: this.race, place, of: L.length, time: this.time, best: S.best[id], record, dare, duel, eliminated, nextLeg: duel && place === 1 && this.season.status(duel).ready, prize, money: S.money, list: L.map(q => [q.name, q.me, q.t, q.out]) };
    this.state = 'done'; this.after();
    const chase = this.drive.chase;
    if (chase.on) chase.board.flash(!this.race.rivals ? 'Lap complete' : eliminated ? 'Eliminated' : `Place ${place}/${L.length}${prize ? ` · €${prize}` : ''}`, 'Lose the police');
    else this.showResult();
    if (eliminated || chase.on) { this.rivals = []; this.drive.traffic.racers = []; }
    place < 4 && !eliminated ? this.drive.sound.found() : this.drive.sound.ping(392, .5, .06, 'triangle'); emit('race', { id, state: 'done', place, solo: !this.race.rivals, time: this.time });
  }
  settle() { this.mine = this.time; this.near = 0; const id = this.race.id, place = this.order().findIndex(q => q.me) + 1; this.board.racing(false); this.board.start(null); this.state = 'done'; this.after(); emit('race', { id, state: 'done', place, time: this.time }); }
  showResult() {
    const result = this.pending;
    this.pending = null;
    this.board.result(result, result.dare ? null : () => this.again(), () => this.close());
    if (result.race.rivals) this.season?.results();
  }
  giveUp() { if (!this.on) return; const race = this.race; this.stop(); this.drive.ui.toast(race.rivals ? 'Race given up' : 'Lap given up', race.name, '', 1800); emit('race', { id: race.id, state: 'off' }); }
  /** The light, the sound and the bodywork of a race: a scrape does not end it. */
  fast(on) { const D = this.drive; this.fastened = on; D.boost.light(D.chase.on ? 'chase' : on ? 'race' : null); D.motor.choose(on || D.chase.on ? 'race' : 'sport'); D.body.frail = on ? .15 : D.chase.on ? .7 : 1; if (on) { D.boost.gas = D.boost.focus = 1; for (const r of this.rivals) r.body.frail = .1; } }
  /** Night for as long as the race lasts; `dark(false)` gives back the hour that was chosen before. */
  dark(on = true) { const D = this.drive; if (on && D.clock() !== 'night') { this.hour0 = D.clock() || 'now'; D.clock('night'); } else if (!on && this.hour0) { const h = this.hour0; this.hour0 = null; if (D.clock() === 'night') D.clock(h); } }
  /** The street belongs to everybody again. */
  after() {
    const D = this.drive;
    clearTimeout(this.greenTimer);
    if (this.wake) { D.extras.splice(D.extras.indexOf(this.wake), 1); this.wake = null; }
    for (const r of this.rivals) if (r.pilot.home) r.pilot.home = null;
    this.course?.stop(); this.season?.wear(false);
    if (this.fastened) this.fast(false); D.held = false; D.view.overlook(false); D.hush(false); this.marks?.next(null); this.guide?.stop(); D.gps()?.clear();
  }
  /** Back to driving about; the rivals go home as soon as nobody looks, or at once if a new race begins. */
  close() { this.board.result(null); if (this.state === 'done') this.stop(); }
  stop() {
    this.dark(false); if (this.on) { this.season?.cancel(); this.after(); }
    this.pending = this.state = this.entry = this.standings = null; this.mine = undefined; this.rivals = []; this.drive.traffic.racers = []; this.board.racing(false); this.board.start(null);
  }

  offer() { const D = this.drive, r = this.state === null ? this.here() : null; if (r?.id === this.offered) return; this.offered = r?.id; if (r) D.ui.hint(this.hinted = `<kbd class="tap">Enter</kbd> ${r.name}: ${r.rivals ? `${r.rivals} rivals, €${PRIZES[0]} for the first` : 'one lap, no rivals, no time limit'}`); else if (this.hinted && D.ui.h0 === this.hinted) D.ui.hint(''); }
  /** The place on the line nearest to a car, between the gate it has passed and the next one. */
  closest(c) { const from = this.gate ? this.gates[this.gate - 1].m : 0, to = this.gates[this.gate]?.m ?? Infinity; let best = Infinity, k = 0; this.line.forEach((q, i) => { const d = Math.hypot(q.x - c.x, q.z - c.z); if (q.way >= from - 5 && q.way <= to && d < best) { best = d; k = i; } }); return k; }
  /** Where a car that is lost goes back to the road. */
  back() {
    this.wake?.touch();
    const c = this.drive.body, k = this.closest(c), end = this.lapGates ? this.gates[this.gate].m : Infinity;
    const at = this.line.slice(k, k + 14).find(q => q.way <= end && this.drive.obstacles.free({ x: q.x, z: q.z, fx: q.dx, fz: q.dz, hl: c.hl + .3, hw: c.hw + .15 })) || this.line[k];
    if (this.lapGates) this.guide.pilot.start(k);
    return { x: at.x, z: at.z, yaw: Math.atan2(at.dx, -at.dz) };
  }
}
