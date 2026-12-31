// The story: missions that follow one another, each a file in cities/<name>/data/story. A mission is a list of steps; the kinds of step are at the foot of this file, and src/story/check.js says what each may have.
//   G.vila.story.begin('not-my-van')   resume()   leave()     now   the mission being played, or null
// Kept in the browser: saved.story = { done: [ids], at: { id, step, spot } }, where spot is the place of the last checkpoint: { x, z, yaw, van: was she driving it? }.
import { said } from '../lang.js'; import { project } from '../city.js'; import { emit, on } from '../play/bus.js'; import { isReady } from '../outline.js'; import { Marks } from '../drive/race/marks.js'; import { bird } from '../pigeon/bird.js';
import { StoryHud } from './hud.js'; import { Talk } from './talk.js'; import { Film } from './film.js'; import { complaints } from './check.js'; import { DEEDS } from './deeds.js';
const WINE = 0xc21d4d, LEFT = 60, LOST = 150, /** The police of the story stay at their first level: a van cannot outrun more. */ CALM = { t: 50, heat: 1.9 };
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), read = f => fetch(`./data/story/${f}.json`).then(r => { if (!r.ok) throw new Error(`story ${f}: ${r.status}`); return r.json(); }).then(said);

export class Story {
  constructor(G) {
    Object.assign(this, { G, F: G.foot, now: null, token: 0, people: new Map(), files: new Map() }); const S = this.saved = G.ui.saved.story ||= { done: [] }; S.done ||= [];
    this.hud = new StoryHud(G.ui.root); this.talk = new Talk(this); this.film = new Film(this);
  }
  async start() {
    const G = this.G; this.book = await read('story'); this.door = this.metres(this.book.start); this.marks = new Marks(G.scene, G.streets, WINE);
    G.below.use({ frame: dt => this.frame(dt) }); G.foot.more.unshift({ key: k => k === 'use' && this.atDoor() && (this.play(), true), hint: () => this.atDoor() ? `<kbd class="tap">E</kbd> ${this.saved.at || this.saved.done.length ? 'Go on with' : 'Begin'} the story` : '' }, { key: k => k === 'use' && this.kind === 'burn' && DEEDS.burn.ready(this) && (DEEDS.burn.give(this), true), hint: () => this.kind === 'burn' && DEEDS.burn.ready(this) ? '<kbd class="tap">E</kbd> Give it to the fire' : '' });
    on('race', e => { if (this.kind !== 'race' || this.failing || this.busy) return; if (e.state === 'done') this.result = e.place === 1 ? 1 : 0; else if (e.state === 'off') this.result = null; });
    on('gotaway', () => { if (this.kind === 'escape') { this.away = true; queueMicrotask(() => G.drive.chase.close()); } }); on('busted', () => { if (!this.now) return; if (this.purse !== undefined) G.drive.races.store.money = this.purse; /* the fine is the free game's */ this.fail('The police have got you', true); }); on('wrecked', () => { if (!this.busy && this.needsVan && this.driving) this.fail('There is not much left of the van'); });
    this.hour(); /* the page was closed in the middle of a film or of a mission, which sets its own hour again */
    addEventListener('keydown', e => this.key(e), true); G.ui.town = Object.assign(G.ui.town || {}, { story: q => this.page(q) }); await this.locate();
    if (!S(this).told && !this.saved.done.length) { S(this).told = true; G.ui.save(); G.ui.toast('Somebody is waiting for you', `The story begins at the ${this.book.start.name.toLowerCase()}: follow the wine-red sign, or open Menu, Story.`, '', 8000); }
    return this;
  }
  get next() { return this.saved.at?.id ?? this.book.missions.find(id => !this.saved.done.includes(id)); }
  get step() { return this.now?.steps[this.i]; }
  get kind() { return this.step?.do; }
  get needsVan() { return this.step?.in === 'van'; }
  name(id) { return id === 'you' ? 'You' : this.now?.places?.[id]?.name ?? this.book.actors[this.who(id)].name; }
  /** The same person may stand in two places of a mission: { is: 'neus', at } under another name. */
  who(id) { return this.now?.cast?.[id]?.is ?? id; }
  spot(id) { return this.cast[id] ?? this.places[id]; }
  atDoor() { const G = this.G, F = G.foot; return !this.now && !this.busy && this.next && F.active && !F.away && !F.act && !G.vila.festa?.act && far(F.pos, this.door) < 4.5; }
  /** The story waits where its next mission starts. */
  async locate() { const id = this.next; if (id) try { const M = await this.mission(id); if (id !== this.next) return; this.door = this.metres(M.start.at ? M.start : this.book.start); } catch (e) { console.error('story', e); } this.sign(); }
  /** Out of whatever room of the town she is in, to its door. */
  out() { for (const R of ['cellar', 'casino', 'cinema', 'grill', 'figarot'].map(k => this.G.vila[k])) if (R?.on) { const [x, z, yaw] = R.o.door; this.F.land(null, x - Math.sin(yaw) * 2.6, z + Math.cos(yaw) * 2.6, undefined, yaw + Math.PI); R.gone(); } }
  /** The sign on both maps where the story waits. */
  sign() { const g = this.G.gps; if (this.now || !this.next) return g.remove('story'); g.add({ id: 'story', ...this.door, icon: 'story', label: this.saved.at ? 'Go on with the story' : 'The story', edge: true, data: { text: 'Come here on foot and press E.' } }); }

  // ---- beginning, going on, ending
  async mission(id) { if (!this.files.has(id)) this.files.set(id, read(id)); const M = await this.files.get(id).catch(e => { this.files.delete(id); throw e; }), wrong = complaints(this.book, M); if (wrong.length) throw new Error(wrong.join('\n')); return M; }
  /** The next thing to do: the mission that was left, from its last checkpoint, or the first that is not done. */
  play() { const at = this.saved.at; return at ? this.resume() : this.begin(this.next); }
  async begin(id) {
    if (this.busy) return; const S = this.saved, at = S.at; if (at && at.id !== id && S.done.includes(id) && !S.done.includes(at.id)) S.held = at; /* a mission played once more does not cost the one that is half done */ else if (!S.done.includes(id)) delete S.held; S.at = null;
    if (await this.enter(id, 0, null, true) === false) { S.at = at; delete S.held; }
  }
  /** After a mission that was played once more: back to the one that is half done. */
  unhold(M) { const S = this.saved; if (!M || !S.done.includes(M.id)) return; S.at = S.held ?? null; delete S.held; this.G.ui.save(); }
  async resume() { const { id, step, spot } = this.saved.at; return this.enter(id, step, spot); }
  /** film: the one that belongs before the mission is shown; a retry goes without. */
  async enter(id, i, spot, film) {
    if (this.busy || !id) return; const G = this.G; this.busy = true; let M; try { M = await this.mission(id); } catch (e) { this.busy = false; console.error('story', e); G.ui.toast('This mission cannot be opened', 'Check your connection and try again.', '', 4000); return false; }
    const token = this.stop(); await this.hud.dark(true); if (token !== this.token) return void (this.busy = false);
    try {
      this.sweep();
      if (M.clock) { this.saved.clock ??= G.ui.saved.clock; if (G.ui.saved.clock !== M.clock) G.play.A.when(M.clock); } this.now = M; this.vanAt = spot?.vanAt ?? (M.van && this.metres(M.van)); this.cast = Object.fromEntries(Object.entries(M.cast || {}).map(([k, c]) => [k, this.metres(c)])); this.places = Object.fromEntries(Object.entries(M.places || {}).map(([k, c]) => [k, this.metres(c)]));
      if (M.feast) { await G.vila.festa.begin(); if (token !== this.token) { G.vila.festa.end(); this.busy = false; return void this.hud.dark(false); } }
      if (spot) { await G.walk.set(spot.x, spot.z, spot.yaw); if (spot.van && token === this.token) { this.vanAt = { x: spot.x, z: spot.z, yaw: spot.yaw }; await this.wheel(); } }
      else if (!film || !M.film || await this.show(M.film) !== 'seen') { if (token !== this.token) { this.busy = false; return void this.hud.dark(false); } await this.hud.dark(true); if (G.drive.on) G.drive.leave(true); const { station } = M.start; if (M.clock && G.ui.saved.clock !== M.clock) G.play.A.when(M.clock); const door = this.metres(M.start.at ? M.start : this.book.start); await G.walk.set(door.x, door.z, door.yaw); if (station && token === this.token) await G.below.enter({ station }); }
      if (token !== this.token) { this.busy = false; return void this.hud.dark(false); } /* she left it from the menu meanwhile */
      G.drive.theft.busy = false; this.hud.active(true); this.hud.name(M.title); this.sign(); this.go(i, spot);
    } catch (e) { console.error('story', e); this.stop(); this.now = null; this.hud.active(false); G.ui.toast('This mission could not be set up', 'Try it again from the menu.', '', 4000); }
    this.busy = false; await this.hud.dark(false);
  }
  /** Whatever she was at, she is not any more. */
  sweep() { const G = this.G; G.play.A.resume(); this.out(); G.vila.festa?.end(); G.drive.races.giveUp(); G.drive.taxi.close(); G.drive.chase.vanish(); if (bird.on) G.pigeon.go('bike'); if (G.drive.on) G.drive.leave(true); this.scrap(); }
  /** A film by itself. at: where she stands afterwards, else where she was; the hour is hers again. */
  async watch(id, at) {
    if (this.busy) return; this.out(); const G = this.G, P = G.foot.on ? G.foot.pos : G.bike.pos, back = at ?? { x: P.x, z: P.z, yaw: G.bike.camYaw, ...G.walk.outside(P.x, P.z) }; /* before the house, if she was in one */ this.busy = true; const token = this.stop(); await this.hud.dark(true);
    try { this.sweep(); this.saved.clock ??= G.ui.saved.clock; await this.show(id); await this.hud.dark(true); if (token === this.token) { if (!this.film.off) { if (G.drive.on) G.drive.leave(true); await G.walk.set(back.x, back.z, back.yaw); } } } catch (e) { console.error('story film', e); }
    const act = G.vila.festa, elsewhere = this.film.off; if (elsewhere && (act?.act || act?.busy)) delete this.saved.clock; /* the feast has an hour of its own */ else this.hour(); this.busy = false; await this.hud.dark(false); return token === this.token && !elsewhere;
  }
  /** The film after a mission, and the town as it always was. */
  async epilogue(M) { const t = this.token, s = (await this.film_(M.after))?.shots.at(-1); if (t !== this.token) return; if (await this.watch(M.after, s && { x: s.stand[0], z: s.stand[1], yaw: s.yaw * Math.PI / 180 })) this.G.ui.toast('The story ends here', 'The town does not: the feast, the trades and the races go on. Menu, Story, to live it again.', '', 9000); }
  film_(id) { if (!this.files.has(id)) this.files.set(id, read(id)); return this.files.get(id).catch(e => { this.files.delete(id); console.error('story film', e); return null; }); }
  /** Everything from the beginning; what has been earned is not earned again. */
  restart() { if (this.busy) return; delete this.saved.held; this.saved.paid ||= [...this.saved.done]; this.saved.done = []; this.saved.at = null; this.G.ui.save(); return this.begin(this.book.missions[0]); }
  /** Tells whether it was seen to its end. One that cannot be shown is no reason not to play. */
  async show(id) { const f = await this.film_(id); try { return f ? await this.film.play(f) : 'skipped'; } catch (e) { console.error('story film', e); return 'skipped'; } }
  metres({ at, yaw = 0 }) { const [x, z] = project(...at); return { x, z, yaw: yaw * Math.PI / 180 }; }
  go(i, spot) {
    this.i = i; const G = this.G, s = this.step; this.away = false; this.told = 0; if (!s) return this.pass(); const P = G.bike.pos;
    if (s.checkpoint) { const van = this.driving, c = G.drive.body; this.saved.at = { id: this.now.id, step: i, spot: i ? spot ?? { x: P.x, z: P.z, yaw: van ? c.yaw : G.foot.yaw, van, vanAt: this.vanAt && { ...this.vanAt } } : null }; G.ui.save(); }
    this.from = { x: P.x, z: P.z }; this.gone = 0; if (s.message) { this.hud.message(this.name(s.message.from), s.message.text); G.sound.ping?.(880, .09, .05, 'triangle'); G.sound.ping?.(1175, .14, .05, 'triangle', .1); }
    this.hud.goal(s.text, s.hint); this.result = undefined; STEPS[s.do].begin?.(this, s); this.lead();
  }
  end() { if (!this.now || this.failing) return; STEPS[this.kind].stop?.(this); this.go(this.i + 1); }
  pass() {
    const M = this.now, G = this.G; this.stop(); this.now = null; const again = this.saved.done.includes(M.id); if (again) this.unhold(M); else this.saved.at = null; const paid = this.saved.paid ||= [...this.saved.done]; if (!this.saved.done.includes(M.id)) this.saved.done.push(M.id); if (!paid.includes(M.id)) { paid.push(M.id); G.vila.purse.earn(M.reward || 0, M.title); this.hud.passed(M.title, M.reward); } else this.hud.passed(M.title); /* money only once */
    G.ui.save(); this.hud.active(false); G.sound.found?.(); this.locate(); if (this.van) this.van.keep = 0; this.van = null; emit('story', { id: M.id, state: 'passed' }); const token = this.token; setTimeout(() => { if (token !== this.token) return; if (M.after) this.epilogue(M); else this.usual(M); }, M.after ? 4600 : 6000);
  }
  /** quiet: the free game has a card of its own for this, which stays away. */
  fail(why, quiet) {
    if (this.failing || !this.now) return; const G = this.G, token = this.token; this.failing = true; if (quiet) queueMicrotask(() => G.drive.chase.board.result(null)); this.hud.hush();
    setTimeout(() => { if (token !== this.token) return; STEPS[this.kind]?.stop?.(this); G.drive.chase.vanish(); G.sound.ping?.(196, .7, .08, 'triangle'); G.sound.ping?.(147, .9, .08, 'triangle', .16); G.A.sleep(true); this.hud.failed(why, { retry: () => this.over(true), leave: () => this.over(false) }); }, 1300);
  }
  async over(again) { if (!this.failing || this.busy) return; this.G.A.sleep(false); this.hud.clear(); emit('story', { id: this.now.id, state: 'failed', again }); if (again) await this.resume(); else this.leave(); document.getElementById('view').focus(); }
  /** Out of the mission; it waits at its last checkpoint. */
  leave() { const M = this.now; this.unhold(M); this.stop(); this.now = null; this.usual(M); this.hud.active(false); if (this.van) this.van.keep = 0; this.van = null; this.locate(); }
  /** An ordinary day again, at her own hour. */
  usual(M) { if (M?.feast) this.G.vila.festa.end(); this.hour(); }
  /** The hour of the day is hers again. */
  hour() { const was = this.saved.clock; if (was === undefined) return; delete this.saved.clock; this.G.play.A.when(was); }
  /** Whatever the running step holds is let go. Everything that still waits for something sees another token and gives up. */
  stop() { this.film.skip(); if (this.failing) { this.G.A.sleep(false); this.hud.clear(); } this.failing = false; this.purse = undefined; const kind = this.kind; this.token++; /* what the step lets go of must not count as its result */ if (kind) STEPS[kind].stop?.(this); this.G.gps.goal?.kind === 'story' && this.G.gps.drop(); for (const p of this.people.values()) { p.gone = 1; } this.people.clear(); this.marks.update(0, this.G.bike.pos, []); return ++this.token; }

  // ---- the van
  get driving() { const D = this.G.drive; return !!this.van && D.on && D.car === this.van; }
  get stands() { return !!this.van?.loose && (this.driving || this.G.traffic.loose.includes(this.van)); }
  vanNear(p, r) { const b = this.stands && this.van.loose; return !!b && Math.hypot(Math.max(0, Math.abs((p.x - b.x) * b.fx + (p.z - b.z) * b.fz) - b.hl), Math.max(0, Math.abs((p.z - b.z) * b.fx - (p.x - b.x) * b.fz) - b.hw)) < r; }
  /** Puts it where it was last seen: with nobody in it, and with the key. */
  park() {
    const { traffic: T, obstacles } = this.G.drive, { x, z, yaw } = this.vanAt, t = T.types.findIndex(k => k.id === this.now.van.model); if (t < 0 || !T.types[t].fleet) return null;
    const v = T.fresh(t, 0, 0, 1, { x, z, dx: Math.sin(yaw), dz: -Math.cos(yaw) }); Object.assign(v, { color: T.types[t].c[0], v: 0, keep: 1, wired: true }); v.state.empty = 1; T.types[t].n++; obstacles.loosen(v); obstacles.ground(v, v.loose, 1); return this.van = v;
  }
  /** Straight behind its wheel. */
  async wheel() { const D = this.G.drive, v = this.park(); if (!v) throw new Error('no van'); await Promise.all(D.extras.map(q => q.ready?.())); D.theft.take(v, false); }
  scrap() { const T = this.G.traffic, i = T.loose.indexOf(this.van); if (i >= 0) { T.types[this.van.t].n--; T.loose.splice(i, 1); } this.van = null; }

  // ---- people
  /** The person of the story, made when she comes near, for the crowd forgets whoever is far away. now: however far it is. */
  actor(id, now) {
    const at = this.cast[id], P = this.G.traffic.people, had = this.people.get(id); if (P.lent) return null; /* the crowd is in a room with her */ if (had && !had.gone && P.p.includes(had)) return had; if (!now && far(at, this.G.bike.pos) > 90) return null;
    const p = this.person(this.who(id), at); if (p) this.people.set(id, p); return p;
  }
  /** Somebody of story.json stands there: the same skin, hair and clothes every time. */
  person(who, at) {
    const P = this.G.traffic.people, A = this.book.actors[who], k = P.k; P.k = A.seed;
    const p = P.make({ id: A.look, style: A.style, pal: A.colours, x: at.x, z: at.z, yaw: at.yaw, mode: 'stand', home: [at.x, at.z, at.yaw], fed: 2, scale: 1 }); P.k = k; if (!p) return null; p.has = []; p.L = p.R = p.s0.L = p.s0.R = null; return p;
  }

  // ---- once a picture
  frame(dt) {
    const G = this.G; if (G.mode !== 'ride') return; this.hud.step(dt); if (this.film.on) return this.film.step(dt); const eye = G.bike.pos; if (!this.now) { this.marks.update(dt, eye, this.next && !G.vila.festa?.act && !G.foot.deep && !G.drive.races.state ? [this.door] : []); return; } if (this.busy || this.failing) return;
    if (this.vanAt) { if (this.stands) { const b = this.van.loose; this.vanAt = { x: b.x, z: b.z, yaw: b.yaw }; this.van.keep = 1; } else if (far(this.vanAt, eye) < 200 && !G.foot.deep && isReady(this.vanAt.x, this.vanAt.z)) this.park(); }
    for (const id of Object.keys(this.cast)) this.actor(id); const s = this.step, K = STEPS[s.do], to = K.to?.(this, s); this.marks.update(dt, eye, to && !G.foot.deep && !K.plain ? [to] : []);
    if (this.driving && s.do !== 'escape' && G.drive.chase.on) G.drive.chase.vanish(); /* a knock against a police car starts no second hunt: the story has its own */
    if (this.needsVan && !this.kept(eye)) return; if (K.step?.(this, s, dt)) this.end();
  }
  /** Is the van still with her? Says so when it is not, and gives up on her when she is gone. */
  kept(eye) {
    if (this.van?.loose?.damage?.dead) { this.fail('There is not much left of the van'); return false; } const d = this.driving ? 0 : far(this.vanAt, eye); if (d > LOST) { this.fail('You left the van behind'); return false; }
    if (d > LEFT && !this.told) { this.told = 1; this.hud.goal('Go back to the *van*.'); this.lead(this.vanAt, 'The van'); } else if (this.told && this.driving) { this.told = 0; this.hud.goal(this.step.text); this.lead(); } return true;
  }
  /** The line on the map and in the street. */
  lead(at, name) { const s = this.step, q = at ?? STEPS[s.do].to?.(this, s), g = this.G.gps; if (q) g.set({ x: q.x, z: q.z, name: name ?? (s.to ? this.name(s.to) : 'The van'), kind: 'story' }); else if (g.goal?.kind === 'story') g.drop(); }
  key(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target.tagName === 'INPUT') return; const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (this.failing && !this.hud.end.classList.contains('off')) { if (e.code === 'KeyE' || e.code === 'Enter') { eat(); this.over(true); } else if (e.code === 'KeyX' || e.code === 'Escape') { eat(); this.over(false); } return; }
    if (this.film.on && this.G.mode === 'ride' && e.code !== 'Escape') { eat(); if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') this.film.skip(); return; }
    if (e.code === 'KeyO' && this.now && this.G.mode === 'ride' && !this.failing && this.kind !== 'talk') { this.hud.goal(this.told ? 'Go back to the *van*.' : this.step.text, this.step.hint); if (this.G.gps.goal?.kind !== 'story') this.told ? this.lead(this.vanAt, 'The van') : this.lead(); }
  }
  /** The page Story of the menu: what is next, every mission, and the films. */
  page(q) {
    const G = this.G, S = this.saved, B = this.book, id = this.next, add = (t, c, h, p = q) => { const e = document.createElement(t); if (c) e.className = c; e.textContent = h; p.append(e); return e; }, go = f => () => { G.play.A.resume(); f(); }, row = () => add('div', 'row', ''), button = (r, t, f) => { add('button', '', t, r).onclick = go(f); }, n = S.done.length, all = B.missions.length;
    add('p', '', !n && !S.at ? 'You come home on the R4 with a one-way ticket. Five missions, from the last days of August to the last fire of the feast.' : id ? 'The wine-red sign on the map is where it goes on. O shows again what there is to do.' : 'You have lived the whole story. Pick a mission to play it once more.');
    const r = row(); if (this.now) button(r, 'Leave the mission', () => this.leave()); else if (this.film.on) button(r, 'Leave the film', () => this.film.skip()); else if (id && !this.busy) { button(r, S.at ? 'Go on from the last checkpoint' : n ? 'Go on with the story' : 'Begin', () => this.play()); if (S.at) button(r, 'Start this mission again', () => this.begin(S.at.id)); }
    const free = !this.now && !this.film.on && !this.busy; if (free && !id) button(r, 'Begin the story again', () => this.restart());
    add('h3', '', `The missions, ${n} of ${all}`); const u = add('ul', 'play-list', '');
    B.missions.forEach((m, i) => {
      const done = S.done.includes(m), here = m === (this.now?.id ?? id), li = add('li', done ? 'done' : '', '', u), k = add('button', '', '', li), t = add('b', '', `${i + 1}. …`, k), a = add('span', '', '', k), b = add('span', '', '', k); k.disabled = !free || !done && !here;
      k.onclick = go(() => here && !done ? this.play() : this.begin(m)); this.mission(m).then(M => { t.textContent = `${i + 1}. ${M.title}`; a.textContent = done || here ? M.text : ''; b.textContent = this.now?.id === m ? 'Under way' : done ? 'Play it again' : here ? `${S.at ? 'Half done' : 'Next'}, €${M.reward}` : 'Not yet: first the one before'; }).catch(e => { console.error('story', e); a.textContent = 'Could not be loaded. Check your connection.'; });
    });
    const films = free ? [n && ['opening', 'Watch the opening'], n === all && ['ending', 'Watch the ending']].filter(Boolean) : []; if (!films.length) return; add('h3', '', 'The films'); const f = row(); for (const [m, t] of films) button(f, t, () => this.watch(m));
  }
}
const S = story => story.saved;

/** The kinds of step. begin(story, step) once; to(story, step): the place to go to, or null; step(story, step, dt): every picture, true when it is done. */
const STEPS = {
  /** To somebody. near: metres; in: 'van' if she has to bring it; stop: it has to stand still; after: done after so many metres, wherever they lead. */
  go: { to: (S, s) => S.spot(s.to), step(S, s) { const p = S.G.bike.pos; if (s.in === 'van' && !S.driving) return false; if (s.after) { S.gone += Math.min(5, far(p, S.from)); S.from = { x: p.x, z: p.z }; return S.gone > s.after; } return !bird.on && !S.G.foot.deep && far(p, S.spot(s.to)) < (s.near ?? 5) && (!s.stop || S.G.drive.body.speed < 1.5); } },
  talk: { begin: (S, s) => { S.talk.begin(s).catch(e => { console.error('story', e); S.talk.stop(); }); }, step: (S, s, dt) => S.talk.step(dt), stop: S => S.talk.stop() },
  ...DEEDS,
  board: { to: S => S.vanAt, step: S => S.driving },
  /** The owner rings the police, and she has to lose them. cars: how many are sent at once; patience: seconds at speed after which they give up the hunt and only look for her. */
  escape: {
    begin(S) { S.hunted = 0; S.purse = S.G.drive.races.store.money; const D = S.G.drive, c = D.body, v = S.van, T = D.traffic.types[v.t]; D.chase.call({ x: c.x, z: c.z, id: T.id, name: D.theft.kind(v).name, color: D.theft.colour(v) }); S.G.ui.toastEl.classList.add('off'); },
    step(S, s, dt) { const C = S.G.drive.chase; C.t = Math.min(C.t, CALM.t); C.heat = Math.min(C.heat, CALM.heat); if (C.units.length >= (s.cars ?? 2)) C.wait = 0; /* no more are sent */
      if (s.patience && C.state === 'hunt' && C.units.length && C.target.speed > 3 && (S.hunted += dt) > s.patience) { for (const u of C.units) C.release(u); C.units = []; } return S.away || !C.on && C.state !== 'busted'; },
  },
};
