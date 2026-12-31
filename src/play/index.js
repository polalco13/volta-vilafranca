// The game on top of the ride: tricks, points, runs, challenges, the law, the meter and the first lesson. src/main.js makes one Play and calls step() and frame().
import { Missions } from './missions.js';
import { Tricks } from './tricks.js'; import { Course } from './course.js'; import { Score } from './score.js'; import { Fx } from './fx.js'; import { Keys } from './keys.js'; import { Hud } from './hud.js'; import { Cards } from './cards.js'; import { Day, DAY } from './day.js'; import { poser, rude, Own } from './poses.js'; import { Salute } from './salute.js';
import { REST, metered } from './fare.js'; import { on, emit } from './bus.js'; import { Deeds } from './deeds.js'; import { Heat } from './heat.js'; import { PatrolHud } from './patrolhud.js'; import { Gaps } from './gaps.js'; import { Runs, RUNS } from './runs.js'; import { Dares, DARES } from './dares.js'; import { Lesson, Practice } from './lesson.js'; import { HATS, wear } from './hats.js'; import { GAPS } from './spots.js'; import { num } from './hud.js'; import { clock as clockOf } from '../drive/race/board.js'; import { SHORE } from '../life.js'; import { BCN } from '../city.js';
const AWAY = new Set(['foot', 'pigeon', 'drive', 'docked']), SPIN = { 180: 'spin1', 360: 'spin2', 540: 'spin3', 720: 'spin4' };
export class Play {
  /** o: scene ui bike streets props traffic life game sound sky camera I K analog, and mode() act(name) pause() from src/main.js */
  constructor(o) {
    Object.assign(this, o); const S = this.ui.saved; this.saved = S.play ||= { points: 0, gaps: [], runs: {}, done: [], best: 0 }; const motion = matchMedia('(prefers-reduced-motion: reduce)'); this.cost = 0; this.time = 0;
    this.hud = new Hud(this.ui.root); this.cards = new Cards(this.ui.root); this.score = new Score(); this.score.total = this.saved.points; this.day = new Day(this.sky, S); this.fx = new Fx(this.scene, this.streets); this.course = new Course(this); this.course.build();
    this.keys = new Keys({ riding: () => this.mode() === 'ride', afoot: () => this.mode() === 'foot', driving: () => this.mode() === 'drive', act: k => this.press(k), pause: () => this.pause(), K: this.K, analog: this.analog, down: k => this.tricks.taps.add(k), look: (x, y) => { this.I.looking = !!(x || y); if (x || y) { this.bike.look += x * -.05; this.bike.camPitch = Math.max(-1, Math.min(1.1, this.bike.camPitch - y * .03)); } } });
    this.tricks = new Tricks({ B: this.bike, streets: this.streets, course: this.course, traffic: this.traffic, score: this.score, held: this.keys.held, fx: this.fx, calm: motion.matches });
    motion.onchange = () => { this.tricks.calm = motion.matches; };
    this.tricks.shake = v => { this.tricks.blow.take(v); this.keys.rumble(.5, .3, 90); };
    this.tricks.bang = (why, v) => { this.sound.event('bump', 6 + v); this.keys.rumble(1, 1, 260); this.tricks.blow.take(7, v, this.tricks.side); };
    if (this.bike.hero) this.bike.hero.trick = poser(this.tricks, this.bike); this.own = new Own(this.tricks, this.bike); this.salute = new Salute(this); if (this.bike.hero) this.bike.hero.rude = P => this.tricks.p.finger ? rude(P, this.tricks.p) : P;
    this.score.on((what, d) => { if (what === 'bank') { this.saved.points = this.score.total; this.saved.best = Math.max(this.saved.best, d.points); this.hud.end(d, true); if (d.points > 400) this.sound.ping(660 + Math.min(600, d.points / 12), .3, .05, 'triangle'); } else if (what === 'lost') this.hud.end(d, false); else if (what === 'city') { this.hud.pop(d.name, d.pts, { note: d.note }); this.saved.points = this.score.total; if (d.pts > 0) this.sound.ping(880, .12, .035, 'triangle'); } else if (what === 'special') { this.hud.pop('Special!', 0, { note: 'Press ' + (this.keys.pad ? 'LB + RB' : 'U') + ' for a special trick' }); this.sound.found(); } });
    const U = this, has = { bike: this.bike, streets: this.streets, props: this.props, traffic: this.traffic, life: this.life, game: this.game, sound: this.sound, scene: this.scene, hud: this.hud, score: this.score, tricks: this.tricks, fx: this.fx, keys: this.keys, I: this.I, saved: this.saved, tally: (k, n, m) => this.count(k, n, m), save: () => this.ui.save(), trip: () => this.game.trip, busy: () => !!(U.runs?.now || U.lesson?.on || U.snatch?.run.on || U.left > 0) };
    this.heat = new Heat(has); this.chased = new PatrolHud(this.ui.root); this.deeds = new Deeds({ ...has, heat: this.heat }); this.gaps = new Gaps(has); this.runs = new Runs({ ...has, camera: this.camera, busy: () => U.lesson?.on, to: (x, z, y) => this.A.to(x, z, y), result: d => this.result(d, () => this.runs.start(d.id)) }); this.dares = new Dares({ ...has, shore: P => BCN ? Math.min(...SHORE.map(q => Math.hypot(q[0] - P.x, q[1] - P.z))) : Math.hypot(P.x + 77, P.z + 45) + 90 /* the end of the long way down: 40 m round the stone castellers */, gift: g => this.gift(g) }); this.lesson = new Lesson(has);
    this.practice = { pigeon: new Practice(this, 'pigeon'), drive: new Practice(this, 'drive') };
    this.hud.skip.onclick = () => { this.skipLesson(); this.walk.canvas.focus(); };
    this.missions = new Missions(this);
    on('combo', d => { d.names.forEach((n, i) => { const id = d.ids[i]; this.count(SPIN[n] || (n === 'Ledge Grind' ? 'ledge' : id), 1); }); this.count('combo', d.points, true); this.count('tricks', d.n, true); }); on('wheeling', e => this.count('wheelie', e.dist, true)); let g0 = 0; on('grinding', e => { if (e.dist < g0) g0 = 0; this.count('grind', e.dist - g0); g0 = e.dist; }); on('landed', e => { if (e.top < .4) return; if (e.off === 'ramp') this.count('ramp', 1); if (e.off === 'steps') this.count('drop', 1); }); on('fall', ({ why }) => {
      if (this.score.total) this.heat.calm = 0;
      if (why !== 'kerb' || this.saved.kerbTip) return;
      this.ui.toast('Mind the kerb', `Hop with ${this.keys.pad ? 'A' : 'Space'}, or take it slowly and square on.`, '', 4200);
      this.saved.kerbTip = true; this.ui.save();
    });
    const fin = this.game.finish.bind(this.game); this.game.finish = () => { const id = this.game.job?.j.id, r = fin(); if (id === (BCN ? 'paella' : 'cava')) { this.dares.delivered = true; } return r; }; if (this.bike.hero) { const show = this.bike.hero.show.bind(this.bike.hero); this.bike.hero.show = o => { show(o); if (this.bike.hero.cap) this.bike.hero.cap.visible = o && this.bike.hero.capOn; }; wear(this.bike.hero, this.saved.hat || ''); }
    this.hud.onfare = () => { this.sound.ping(520, .1, .05, 'square'); this.sound.ping(390, .16, .05, 'square', .1); };
  }
  /** She has run into something at v metres a second and stays on the bike. */
  struck(v) { this.tricks.blow.take(v * .25, v, Math.sign(this.bike.steer) || 1); this.keys.rumble(.6, .4, 120); }
  /** Minutes on the meter since the hire began. */
  get minutes() { return metered(this.game.trip, DAY.speed); }
  /** Seconds until a docked bike may leave again. */
  get rest() { const D = this.game.docked; return D && !D.slot.rack ? Math.max(0, REST * 60 / DAY.speed - D.t) : 0; }
  /** Something happened that a run or a dare may be counting. */
  count(k, n, max) { this.runs?.count(k, n, max); this.dares?.count(k, n, max); }
  /** A hat won with a dare. */
  gift(id) { (this.saved.hats ||= []).push(id); this.saved.hat = id; wear(this.bike.hero, id); this.ui.toast('New hat: ' + HATS.find(h => h[0] === id)[1], 'You are wearing it. Menu, Tricks takes it off again.', '', 5000); }
  tutorial(mode) {
    if (!this.day.on || this.walk?.gps?.()?.inside?.on) return null;
    if (mode === 'ride') return this.lesson.on && !this.runs.now ? this.lesson : null;
    if (mode === 'foot') return this.walk?.at >= 0 && !this.walk.seat && !this.walk.foot.ask.open ? this.walk : null;
    if (mode === 'drive' && (this.drive.races.state || this.drive.chase.state || this.drive.working)) return null;
    return this.practice[mode]?.on ? this.practice[mode] : null;
  }
  skipLesson() {
    const lesson = this.tutorial(this.mode());
    if (!lesson || this.hud.tut._off) return false;
    if (lesson === this.walk) this.walk.learnt();
    else lesson.end(true);
    this.hud.teach(null);
    return true;
  }
  /** Enter: ends the lesson, starts the run one stands on, or the same run again. */
  enter() { if (this.skipLesson()) return; if (this.mode() === 'drive') return this.drive.races.enter(); if (this.mode() !== 'ride' || this.lesson.on) return; if (this.left > 0) { const again = this.again; this.shut(); return again?.(); } const r = this.runs.now || this.snatch?.run.on ? null : this.runs.at(); if (r) this.runs.start(r.id); }
  /** The card at the end of a run, for 20 seconds or until she rides off. again: what Enter and its first button start. */
  result(d, again) { this.left = 20; this.again = again; this.hud.result(d, () => this.enter(), () => this.shut()); }
  shut() { this.left = 0; this.hud.result(null); }
  /** The page Tricks of the menu. */
  page(q) {
    const el = (t, c, h, p = q) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; p.append(e); return e; }, S = this.saved; el('ul', 'stats', `<li><b>${num(this.score.total)}</b>points</li><li><b>${num(S.best)}</b>best combo</li><li><b>${S.gaps.length}/${GAPS.length}</b>gaps</li><li><b>${S.done.length}/${DARES.length}</b>dares</li>`);
    if (this.snatch) { const N = this.snatch.saved; el('h3', '', 'Phone snatcher'); el('p', '', 'Press the button with the mask to turn thief mode on, ride past somebody with a phone in their hand and press E. Every snatch brings the Guardia Urbana: lose them and the phones are sold, get caught and they go back. It is a game. Look up, and keep yours in your pocket.'); const b = el('button', '', `<b>Pispa!</b><span>Three and a half minutes. Snatches in a row count double, and up to five times.</span><span>${N.best ? `Best €${num(N.best)}, ` : ''}€${num(N.cash)} sold, ${N.phones} phone${N.phones === 1 ? '' : 's'}, caught ${N.caught === 1 ? 'once' : N.caught + ' times'}</span>`, el('li', N.best ? 'done' : '', '', el('ul', 'play-list'))); b.onclick = () => { this.A.resume(); this.snatch.run.start(); }; }
    if (BCN) { el('h3', '', 'Banc Barcelona'); el('p', '', `A bank on Plaça de Catalunya that does not exist. Walk in, look round, and see what is behind the round door when the guard is not looking.${S.bank?.done ? ` €${num(S.bank.cash)} carried off so far, best €${num(S.bank.best)}.` : ''}`); }
    el('h3', '', 'Runs: two minutes, ten goals'); let u = el('ul', 'play-list'); for (const r of RUNS) { const m = this.runs.of(r.id), b = el('button', '', `<b>${r.name}</b><span>${r.text}</span><span>${m.done.length} of 10 goals${m.best ? `, best ${num(m.best)}` : ''}</span>`, el('li', m.done.length === 10 ? 'done' : '', '', u)); b.onclick = () => { this.snatch?.run.end('quit', true); this.runs.start(r.id); }; }
    if (this.drive) { const { races } = this.drive, best = races.store; el('h3', '', `Races, in the car${best.money ? `: €${num(best.money)} won` : ''}`); u = el('ul', 'play-list'); for (const { race: r } of races.places) { const b = el('button', '', `<b>${r.name}</b><span>${r.text}</span><span>${r.rivals ? `${r.rivals} rivals` : 'No rivals, no time limit'}${best.best[r.id] ? `, your best ${clockOf(best.best[r.id])}` : ''}</span>`, el('li', best.won.includes(r.id) ? 'done' : '', '', u)); b.onclick = () => { this.A.resume(); races.begin(r.id); }; } }
    const row = el('div', 'row', '<span>Hat</span>'); row.style.marginTop = '20px'; for (const [id, name] of HATS) { const b = el('button', '', name, row), ok = !id || (S.hats || []).includes(id); b.disabled = !ok; b.style.opacity = ok ? 1 : .4; b.title = ok ? '' : HATS.find(h => h[0] === id)[2] || 'Won with a dare'; b.setAttribute('aria-pressed', (S.hat || '') === id); b.onclick = () => { S.hat = id; wear(this.bike.hero, id); this.ui.save(); this.ui.open(); }; }
    window.LDN?.vila?.shops?.page(q); /* what was bought in Vilafranca */ const les = el('div', 'row', '<span>First lesson</span>'), b = el('button', '', 'Ride it again', les); b.onclick = () => { this.A.resume(); this.lesson.start(); };
    el('h3', '', 'Dares'); el('p', '', 'They come up by themselves in the street.'); u = el('ul', 'sights'); for (const d of DARES) el('li', S.done.includes(d.id) ? '' : 'no', `<b>${d.name}</b>${d.text}`, u); el('h3', '', 'Gaps'); u = el('ul', 'sights'); for (const g of GAPS) el('li', S.gaps.includes(g.id) ? '' : 'no', `<b>${g.name}</b>${num(g.pts)} points`, u); S.hats ||= [];
  }
  rides(dt, clock) {
    if (!this.runs.now) {
      if (!this.saved.taught && !this.lesson.on && !this.lesson.seen && this.day.on) { this.lesson.seen = true; this.lesson.start(); }
      this.lesson.update(dt);
    }
    this.gaps.update(dt); const L = this.lesson.on && !this.runs.now; this.heat.off = L; if (!L) { this.deeds.update(dt, clock); this.heat.update(dt); } this.runs.update(dt); this.dares.update(dt, clock, this.where()); this.left = Math.max(0, (this.left || 0) - dt); if (this.hud.card._off === false && (!this.left || Math.abs(this.bike.v) > 4 && this.left < 17)) this.shut();
  }
  where() { this.whereAt = (this.whereAt || 0) - 1; if (this.whereAt < 0) { this.whereAt = 20; const P = this.bike.pos, [fx, fz] = this.bike.fwd(); this.W = this.streets.where(P.x, P.z, fx, fz); } return this.W; }
  /** The motorbikes on the small map. */
  signs() { const L = this.heat.patrol.units, B = this.walk?.gps?.()?.blips; if (!B) return; for (let i = 0; i < 3; i++) { const id = 'patrol' + i, there = !!B.get(id); if (L[i] && !there) B.add({ id, live: () => { const o = this.heat.patrol.units[i]?.item; return o ? [o.x, o.z] : null; }, icon: 'cop', label: 'Guàrdia Urbana', edge: true }); else if (!L[i] && there) B.remove(id); } }
  /** What is written at the side, ten times a second. */
  write() {
    const H = this.hud, mode = this.mode(), riding = mode === 'ride', L = this.tutorial(mode)?.show(), R = riding && this.runs.now, Z = riding && this.snatch?.run.on;
    this.missions.check(mode);
    const busy = R || Z || this.left > 0 || this.drive.races.state || this.drive.chase.state || this.drive.working || this.walk.foot.ask.open;
    const learnt = riding ? this.saved.taught && !this.lesson.on : mode === 'foot' ? this.saved.strolled : this.saved.lessons?.[mode];
    const available = this.day.on && !busy && !this.drive.radio.open;
    this.missions.show(available && learnt ? mode : null);
    H.shortcuts(available && !this.keys.pad ? mode === 'foot' && this.walk.foot.car?.keys || mode : null);
    H.teach(L); H.heat(this.heat.stars); H.timer(R ? R.t : Z ? Z.t : null, R ? num(this.runs.points) + ' points' : Z ? (Z.t > 0 ? `€${num(Z.cash)} sold` : 'Lose them!') : ''); H.todo(R ? this.runs.board() : Z ? this.snatch.run.board() : L || !riding ? null : this.dares.board()); const m = riding && !R && !Z && !L && !this.left && this.runs.at(); if (m && !this.hinted) { this.hinted = true; this.ui.hint(`${this.keys.cap('enter')} Run: ${m.name}. Two minutes, ten goals`); } else if (!m && this.hinted) { this.hinted = false; if (/Run: /.test(this.ui.h0 || '')) this.ui.hint(''); }
  }
  /** The bell has been rung (told by src/main.js, whichever key or button it was). */
  rung() { this.lesson.up('bell'); if (!this.lesson.on) this.deeds.bell(); }
  press(k) {  if (k === 'finger') { this.salute.press(); emit('finger', { x: this.bike.pos.x, z: this.bike.pos.z }); } else if (k === 'enter') this.enter?.(); else this.act(k); }
  /** Before the bike moves. */
  before() { this.keys.poll(); }
  /** After the world has moved by dt. */
  step(dt, clock) {
    const t0 = performance.now(), mode = this.mode(), riding = mode === 'ride', P = this.bike.pos; this.time += dt; this.salute.step(dt); if (this.practice[mode] && this.walk.mode() === 'ride') this.tutorial(mode)?.update(dt); if (riding || mode === 'docked') this.day.update(dt); if (riding) { this.course.update(dt, P.x, P.z); this.rides?.(dt, clock); } else if (AWAY.has(mode)) this.heat.left(); this.snatch?.step(dt, mode); this.fx.update(dt); this.cost = this.cost * .97 + (performance.now() - t0) * .03;
  }
  /** Once a picture: what is written on the screen. */
  frame(dt, seen) { this.cards.update(dt); this.snatch?.draw();
    const t0 = performance.now(), H = this.hud, S = this.score, T = this.tricks; H.riding(seen); if (!seen) this.missions.show(null); this.chased.show(this.heat.patrol, seen && this.mode() === 'ride'); if (seen) { H.points(S, dt); H.chain(S); H.balance(['wheelie', 'stoppie', 'grind', 'castell'].includes(T.mode), T.bal, T.mode === 'wheelie' || T.mode === 'stoppie'); this.slow = (this.slow || 0) + dt; if (this.slow > .1) { this.slow = 0; this.signs(); H.hire(this.minutes, this.game.trip.fines || 0); this.write?.(); } } this.costHud = (this.costHud || 0) * .97 + (performance.now() - t0) * .03;
  }
}
export { on, emit };
