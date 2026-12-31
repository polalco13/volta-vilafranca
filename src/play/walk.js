// Walking as a way of its own to be in the city, beside the bike and the pigeon: no hire, no meter, nothing to look after. How she moves is src/play/foot.js; this is how a walk begins and ends,
// the hands on mouse and keys while it lasts, seats, passers-by, and the short lesson. The old way, off the bike with E while the meter runs, stays as it was.
//   go('walk' | 'bike' | 'pigeon' | 'car')   changes over, from wherever one is      free   she walks without a hire      turn()   what Tab does
import { BCN } from '../city.js';
import { angleTo, clamp } from '../data.js';
import { bird } from '../pigeon/bird.js';
import { emit } from './bus.js';
import { PACE } from './foot.js';
const SLOW = PACE.walk, SUNK = -80, CSS = `
#ui.strolling :is(.meter, .points, .spec, .speed) { display: none } #ui.strolling .wind { bottom: 90px }`;

export class Walk {
  /** o: { foot, pigeon, bike, game, streets, people, street, sound, ui, canvas, I, K, A, ground, gps(), play, put(g, yaw), glide(seconds), mode(), busy() } */
  constructor(o) {
    Object.assign(this, o); this.free = false; this.home = 'bike'; this.head = 0; this.brisk = false; this.locked = false; this.seat = null; this.side = 1; this.jam = 0; this.t = 0; this.met = 8; this.at = -1; this.c = {}; this.root = this.ui.root; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s);
    this.pigeon.landFor = activity => this.landFor(activity);
    this.pigeon.swap.go = k => this.go(k); this.pigeon.turn = () => this.turn(); this.hook(); this.hear(); this.mark(); this.A.somewhere = () => this.somewhere();
  }
  hook() {
    const F = this.foot, B = this.bike, G = this.game, W = (o, n, f) => { const was = o[n].bind(o); o[n] = (...a) => f(was, ...a); };
    W(F, 'update', (was, dt, I) => this.update(was, dt, I)); W(F, 'watch', (was, c, dt, I) => this.watch(was, c, dt, I)); W(F, 'key', (was, k) => this.key(was, k)); W(F, 'hint', was => was() || this.word());
    W(F, 'carry', was => { const y = F.yaw; was(); this.head += F.yaw - y; }); W(F, 'step', (was, half) => F.away ? was(half) : this.tread(half)); W(F, 'back', was => { was(); this.end(); }); W(F, 'leave', (was, how) => { const ok = was(how); if (ok) this.mark(); return ok; });
    W(B, 'place', (was, x, z, yaw) => (this.free || F.away) && !this.calling ? this.stand(x, z, yaw) : was(x, z, yaw)); // the map sets a walker down as a walker
    for (const [o, n] of [[G, 'start'], [this.play.runs, 'start'], [this.play.lesson, 'start']]) W(o, n, (was, ...a) => { if (this.free) this.ride(true); return was(...a); }); // these need the bike under her
  }

  // ---------- from one way to another
  get way() { return this.drive?.on ? 'car' : bird.on ? 'pigeon' : this.foot.active ? 'walk' : 'bike'; }
  get above() { return !this.foot.away; }
  go(way) {
    if (this.mode() !== 'ride' || this.busy()) return; if (this.drive?.races.on) return this.drive.key('use'); const from = this.way; if (way === 'car') return this.drive.enter(undefined, true); if (from === 'car') { this.drive.leave(way !== 'walk'); if (way === 'walk') return; } if (way === 'call') { this.pigeon.go('call'); return this.mark(); } if (way === from && !(way === 'walk' && !this.free)) return; if (!this.above) return this.ui.toast(...this.foot.car?.leave ?? ['Up in the street first', way === 'bike' ? 'There is no riding down here.' : 'A pigeon needs the sky.'], '', 2400);
    if (from === 'pigeon') { this.home = way; way === 'bike' ? this.pigeon.go('bike') : this.alight(); } else if (way === 'pigeon') { this.home = from; if (from !== 'bike' && !this.ride(true)) return; this.pigeon.go('pigeon'); } else if (way === 'walk') { if (!this.foot.tied()) this.begin(); } else this.ride();
    this.mark(); this.canvas.focus();
  }
  /** The opening flight lands on the chosen bike, walker or car. A pigeon takes off after landing. */
  first(way) {
    this.ui.saved.way = way || 'bike';
    this.ui.save();
    if (way === 'car') {
      this.drive.enter(undefined, true);
      this.canvas.focus();
    } else if (way === 'walk') {
      this.begin(true); const x = this.foot.pos.x, z = this.foot.pos.z; this.stand(x, z, this.foot.yaw); this.foot.blend = null; if (!this.play.saved.strolled) this.at = 0;
    } else if (way === 'pigeon') {
      const go = () => this.busy() ? setTimeout(go, 200) : this.go('pigeon'); go();
    }
  }
  /** Tab: to the bird, and back to whatever one was before. */
  turn() { this.go(bird.on ? this.home : 'pigeon'); }
  mark() { this.pigeon.swap.mark(this.way); }
  /** Down at a place inside the city in whatever way she is about: a walker on that very spot, a bike and a bird's bike on the street beside it. g: the street nearest to it, if there is one. */
  async land(x, z, yaw, g) { this.spawner?.hide(); const far = Math.hypot(x - this.bike.pos.x, z - this.bike.pos.z) > 150; if (!this.free && !this.foot.away) return this.A.land(g?.x ?? x, g?.z ?? z, yaw * 180 / Math.PI); const there = this.A.to(x, z, yaw); if (far) this.glide(0); /* no flight through the houses between */ await there; { const q = this.outside(x, z); if (q) { ({ x, z } = q); this.bike.place(x, z, yaw); } } if (this.foot.on) { this.stand(x, z, yaw); window.LDN?.together?.arrive(); } }
  /** On her own feet at this very spot, from wherever she is. */
  async set(x, z, yaw, quiet) { if (bird.on) this.pigeon.go('bike'); if (!this.free) this.begin(true); const far = Math.hypot(x - this.foot.pos.x, z - this.foot.pos.z) > 150, there = this.A.to(x, z, yaw, quiet); if (far) this.glide(0); await there; this.stand(x, z, yaw); const F = this.foot, p = { x, z }; this.streets.resolve(p, .28); this.streets.bumpPosts(p, .28); F.pos.set(p.x, 0, p.z); F.stand(); F.tell(); /* not a better place nearby: this one */ if (this.at >= 0) { this.kept = Math.min(3, this.at); this.at = -1; } /* the lesson waits for the next walk */ this.mark(); }
  /** Once a step of the world, on whichever way. The edge of the city and the choice of places come once the ride runs. */
  step(dt) {
    if (bird.on) this.pigeon.activity = this.activity(dt);
    if (this.landing && this.mode() === 'ride' && !this.busy()) {
      const { run, use, x, z } = this.landing;
      this.landing = null;
      if (Math.hypot(this.bike.pos.x - x, this.bike.pos.z - z) < 3) {
        if (run && this.way === 'bike') this.play.runs.start(run.id, true);
        else if (use && this.way === 'walk') use();
      }
    }
    this.edge?.step(dt); this.trip?.step(dt); if (this.asked || (this.age = (this.age || 0) + dt) < 4) return; this.asked = true; this.rest();
  }
  activity(dt) {
    const p = bird.pos, { courier } = this.pigeon;
    const free = !courier.contact && !this.gps()?.inside?.on && !this.play.snatch?.run.on;
    const run = this.play.runs.markers(dt, p, free);
    if (!free || this.busy() || bird.mode === 'hit' || p.y > 15 || courier.nearby) return;
    if (run) return { label: `Bike run · ${run.name}`, run, x: run.x, z: run.z };
    if (p.y > 8 || courier.game.want || this.pigeon.solid.water(p.x, p.z)) return;
    const { x, z } = p, door = this.foot.door;
    const bell = door?.nearby(p)[0];
    if (bell) return { label: `Walk · Ring at ${bell.name}`, x: bell.x, z: bell.z, use: () => door.key('use') };
    for (const part of this.foot.more) {
      const label = part.landing?.(p);
      if (label) return { label: `Walk · ${label}`, x, z, use: () => part.key('use') };
    }
    if (this.bench(p)) return { label: 'Walk · Sit down', x, z, use: () => this.foot.key('use') };
  }
  landFor(activity) {
    if (this.busy() || this.mode() !== 'ride' || !bird.on) return;
    const { run, x, z } = activity, yaw = run ? run.at[2] : bird.yaw;
    this.landing = activity;
    this.home = run ? 'bike' : 'walk';
    this.A.to(x, z, yaw);
    this.pigeon.back(true);
    if (!run) {
      this.begin(true);
      const f = this.foot;
      f.blend = null;
      f.pos.set(x, 0, z);
      this.streets.resolve(f.pos, .28);
      this.streets.bumpPosts(f.pos, .28);
      f.stand(); f.tell();
    }
    this.mark();
  }
  async rest() { const [{ Edge }, { Trip }] = await Promise.all([import('./edge.js'), import('./trip.js')]);  this.edge = new Edge({ walk: this, foot: this.foot, bike: this.bike, ground: this.ground, ui: this.ui, A: this.A, mode: this.mode }); this.trip = new Trip(this); }
  /** The menu's "Start somewhere else". */
  async somewhere() { const { Spawn } = await import('./spawn.js'); (this.spawner ||= new Spawn(this)).show(null); }
  /** Off the bike at once, wherever that is. The hire ends without a bill: this is a walk, not a bike left in the street. */
  begin(silent) {
    const F = this.foot, B = this.bike, G = this.game; if (this.free) return; if (F.act) { F.act = null; F.shot = null; } if (F.left?.away) return F.loss.remind(); if (G.docked) F.leave('dock');
    F.loss.stop(); F.ask.close(); if (!F.on) { F.glide(); F.on = true; F.v = F.vy = F.air = F.slow = 0; F.wind = 1; F.yaw = B.yaw; const s = Math.sin(B.yaw), c = Math.cos(B.yaw); F.pos.x += c * .5; F.pos.z += s * .5; F.s.resolve(F.pos, .28); B.hands.visible = B.arms.visible = false; B.hero.riding = false; B.hero.lap(false); }
    if (F.left?.dock) G.hand(F.left); F.left = null; F.meter = false; B.root.position.y = SUNK; /* not hidden: its lamp is one of the scene's lights, and with one light less every material would be made anew */ G.trip = { from: 'the street', t: 0, m: 0 }; this.free = true; this.head = F.yaw; this.root.classList.add('strolling'); if (!silent && F.s.surface(F.pos.x, F.pos.z) === 0) { const x = F.pos.x, z = F.pos.z; this.stand(x, z); if (Math.hypot(F.pos.x - x, F.pos.z - z) > 9) F.pos.set(x, 0, z); } F.stand(); emit('onfoot', { on: true, free: true }); this.mark();
    if (!silent && !this.told) { this.told = true; this.ui.toast('On foot', 'The bike finds its own way back to its station.', '', 3200); } if (!this.play.saved.strolled) this.at = this.kept || 0;
  }
  /** She is no longer on foot: a bike is under her, or the map put her on one. */
  end() { if (this.seat) this.seat = null; this.free = false; this.kept = this.at < 0 ? this.kept : Math.min(3, this.at); this.at = -1; this.unlock(); this.root.classList.remove('strolling'); this.mark(); }
  /** A bike from the station she stands at, else one rolls to the nearest street. at: no time for getting on. */
  ride(at) {
    const F = this.foot, p = F.pos, L = F.left; if (!F.on) return true; if (L?.away) { F.loss.remind(); return false; } if (!at && !F.act) { if (F.near()) return F.mount(); const d = (!L || L.dock) && F.dockNear(); if (d) return F.hire(d); }
    const g = this.streets.nearest(p.x, p.z, 260, 6); if (!g) { this.ui.toast('No street near', 'A bike cannot find you here. Walk on a little.', '', 2400); return false; }
    const far = g.d > 25; if (!at) this.glide(far ? 1.6 : 1.1); this.calling = true; if (L) { F.loss.stop(); if (L.dock) this.game.hand(L); F.left = null; } this.put(g, F.yaw * 180 / Math.PI); if (F.on) F.back(); this.calling = false; emit('onfoot', { on: false }); if (!at) this.sound.bell(); return true;
  }
  /** Down from the sky onto the pavement below the bird. */
  alight() {
    const P = bird.pos, g = this.streets.nearest(P.x, P.z, 260, 8); if (!g) return this.ui.toast('Nowhere to stand down there', 'Fly on a little.', '', 2400); this.calling = true; this.put(g); this.calling = false; this.pigeon.back(); if (this.pigeon.was === 0) this.bike.view = 0; this.pigeon.was = undefined; this.begin(true); this.foot.blend = null; /* the bird's own flight home carries the camera */ this.stand(g.x, g.z, this.bike.yaw);
  }
  /** Metres she can walk straight on from x, z before a post, a tree or a wall is in her way; at most far. */
  open(x, z, yaw, far = 12) { const S = this.streets, dx = Math.sin(yaw), dz = -Math.cos(yaw); for (let d = 0; d < far; d += .6) { const q = { x: x + dx * d, z: z + dz * d }; if (S.bumpPosts(q, .45) || S.resolve(q, .4) || S.surface(q.x, q.z) === 0) return d; } return far; }
  /** The street before a place that walls part from it, such as a yard or the middle of a house. Nothing in Barcelona, whose places were each tried on foot. */
  outside(x, z) { if (BCN) return null; const S = this.streets, g = S.nearest(x, z, 260, 9); return g && !S.clear(g.x, g.z, x, z) ? { x: g.x, z: g.z } : null; }
  /** On the pavement beside this place in the road, if there is one: where the way ahead is open, not in the row of lamps and signs along the kerb. */
  stand(x, z, yaw = this.foot.yaw) {
    const F = this.foot, S = this.streets, g = S.nearest(x, z, 14, 9); this.seat = null; if (F.away) F.land(null, x, z); F.act = F.shot = F.arm = null; F.v = 0; let px = x, pz = z; if (g && g.d < S.w[g.e] / 2) { const s = Math.sin(yaw) * -g.dz + -Math.cos(yaw) * g.dx > 0 ? 1 : -1; let best = -1; for (const k of [s, -s]) { for (const out of [2.2, 2.8, 3.6, 1.4, 1.8, .4, -.6, -1.4]) for (const on of [0, 2, -2]) { const off = S.w[g.e] / 2 + out, q = { x: g.x - g.dz * off * k + g.dx * on, z: g.z + g.dx * off * k + g.dz * on }, a = { ...q }; if (!S.clear(g.x, g.z, q.x, q.z)) continue; /* a narrow street: that is behind the house front */ S.resolve(q, .3); if (!S.clear(g.x, g.z, q.x, q.z) || Math.hypot(q.x - a.x, q.z - a.z) >= .3 || S.surface(q.x, q.z) === 0 || S.bumpPosts({ ...q }, .4)) continue; const free = this.open(q.x, q.z, yaw); if (free > best + .5) { best = free; px = q.x; pz = q.z; } } if (best >= 0) break; } }
    F.pos.set(px, 0, pz); F.yaw = this.head = this.bike.camYaw = yaw; F.stand(); F.tell();
  }

  // ---------- hands
  hear() {
    const F = this.foot, c = this.canvas, mine = () => this.mode() === 'ride' && F.active && !this.drive?.on && !this.busy(); let down = null;
    addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey || e.repeat || this.mode() !== 'ride') return;
      if (e.code === 'Enter' && e.target.tagName !== 'BUTTON' && !this.busy() && this.play.skipLesson()) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.code === 'KeyZ') { e.preventDefault(); return this.go(this.way === 'walk' && this.free ? 'bike' : 'walk'); } if (!mine()) return; if (e.code === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); this.turn(); } if (e.code === 'KeyC') this.pace(!this.brisk);
    }, true);
    c.addEventListener('pointerdown', e => { down = mine() && !e.button && e.pointerType === 'mouse' && !this.locked ? [e.clientX, e.clientY] : null; }); c.addEventListener('pointerup', e => { if (down && mine() && !F.ask.open && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) try { c.requestPointerLock?.()?.catch?.(() => {}); } catch { /* the browser does not want to: dragging still turns her */ } down = null; });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === c; if (this.locked) { this.head = this.bike.camYaw + this.bike.look; this.bike.look = 0; } });
    document.addEventListener('mousemove', e => { if (!this.locked || !mine()) return; this.head += e.movementX * .0024; this.bike.camPitch = clamp(this.bike.camPitch - e.movementY * .0026, -1, 1.1); if (this.at === 2) this.c.look = (this.c.look || 0) + Math.abs(e.movementX) / 500; });
  }
  unlock() { if (this.locked) document.exitPointerLock?.(); }
  pace(on) { this.brisk = on; PACE.walk = on ? PACE.jog : SLOW; }
  key(was, k) {
    const F = this.foot; if (F.active && this.mode() === 'ride') { if (this.seat) { if (k === 'use' || k === 'hop') { this.rise(); return true; } if (k === 'view') { F.view = F.view ? 0 : 1; return true; } } if (k === 'view') this.c.view = 1; else if (k === 'hop') this.c.jump = 1; else if (k === 'use' && !F.busy && !F.ask.open) { const s = !taken(F) && this.bench(); if (s) { this.sit(s); return true; } } }
    return was(k);
  }

  // ---------- each step of the world
  update(was, dt, I) {
    const F = this.foot, p = F.pos, B = this.bike; this.t += dt; if (this.locked && (F.ask.open || this.mode() !== 'ride')) this.unlock();
    if (this.seat) { if (I.go || I.hop) this.rise(); if (this.locked) B.look = 0; was(dt, I); return; }
    let J = I, x = 0; const own = !F.act && !F.shot; if (own && this.locked) { const K = this.K, z = (K.go ? 1 : 0) - (K.brake ? 1 : 0); x = I.steer; J = { ...I, go: !!(x || z), brake: false, steer: 0 }; if (x || z) F.yaw += angleTo(F.yaw, this.head + Math.atan2(x, z)) * (1 - Math.exp(-dt * 13)); else if (!F.view) F.yaw = this.head; }
    else if (own && I.looking && I.go) { const q = B.look * (1 - Math.exp(-dt * 6)); F.yaw += q; B.camYaw += q; B.look -= q; } // whoever drags while she walks steers her
    const ox = p.x, oz = p.z, bump = F.s.bumpPosts; if (this.thin > 0) { this.thin -= dt; F.s.bumpPosts = () => null; } was(dt, J); F.s.bumpPosts = bump; if (own && this.above) { if (J.go) this.round(dt, p, ox, oz); else { this.out = null; this.stuck = null; } this.meet(dt); } if (this.at >= 0) this.teach(dt, J, Math.hypot(p.x - ox, p.z - oz));
  }
  /** Something stands in the way (a post, a board before a shop, the corner of a stall): she looks for a way round it, even if that means a step back, instead of marching on the spot. */
  round(dt, p, ox, oz) {
    const F = this.foot, S = F.s, bump = q => this.thin > 0 ? null : S.bumpPosts(q, .2), T = this.traffic, near = { v: T.v.filter(o => !o.below && Math.abs(o.x - p.x) + Math.abs(o.z - p.z) < 14), types: T.types, aboard: T.aboard }, cars = q => { if (near.v.length) T.hit.call(near, q, 0); return q; }, s = Math.sin(F.yaw), c = -Math.cos(F.yaw), at = cars({ x: p.x, z: p.z }), /* the traffic pushes her back only after this step: seen now, she walks round a car that waits for her */ got = (at.x - ox) * s + (at.z - oz) * c, d = Math.max(F.v, SLOW * .7) * dt, go = (q, y, m) => { for (let i = Math.round(m / .045); i > 0; i--) { /* paces as short as her own, or she would step over a corner here and not out there */ q.x += Math.sin(y) * .045; q.z -= Math.cos(y) * .045; S.resolve(q, .28); bump(q); cars(q); } return q; };
    const w = this.stuck ||= { x: p.x, z: p.z, t: 0 }; if (Math.hypot(p.x - w.x, p.z - w.z) > .7) { w.x = p.x; w.z = p.z; w.t = 0; } else if ((w.t += dt) > 1.6) { this.thin = 1.5; w.t = 0; this.out = null; this.look = 0; } /* wedged, between a board and a wall for instance: she squeezes past what is no wall */
    if (this.out) { const o = this.out; p.x = ox + Math.sin(o.y) * d; p.z = oz - Math.cos(o.y) * d; /* instead of the pace ahead, not on top of it: the two together only pressed her into the corner */ S.resolve(p, .28); bump(p); F.v = Math.max(F.v, SLOW * .7); if ((o.m -= d) <= 0) this.out = null; return; }
    if (got > d * .45) { this.jam = Math.max(0, this.jam - dt * 2); return; } this.jam += dt; if (this.jam < .06 || (this.look = (this.look || 0) - dt) > 0) return; this.look = .2; let best = null, bs = .3;
    for (const a of [.55, 1, 1.4, 1.9, 2.5, 3.1]) for (const m of [this.side, -this.side]) for (const l of near.v.length ? [.36, .84, 1.75] : [.36, .84]) { const q = go(go({ x: p.x, z: p.z }, F.yaw + a * m, l), F.yaw, .72), sc = (q.x - p.x) * s + (q.z - p.z) * c - a * .1 - l * .1 - (m === this.side ? 0 : .06); if (sc > bs) { bs = sc; best = { a, y: F.yaw + a * m, m: l, side: m }; } }
    if (best) { this.side = best.side; this.out = best; }
  }
  /** Passers-by make room for a walker, look up, and now and then say good day. */
  meet(dt) {
    const F = this.foot, D = this.street?.bodies; if (!D || (this.beat = (this.beat || 0) + dt) < .12) return; this.beat = 0; const p = F.pos, s = Math.sin(F.yaw), c = -Math.cos(F.yaw), v = Math.max(0, F.v); let hello = null;
    for (const q of this.people.p) { if (q.ctl || q.fallen || q.gone) continue; const dx = q.x - p.x, dz = q.z - p.z, a = dx * s + dz * c, b = Math.abs(dz * s - dx * c); if (a < -.2 || a > 5 || b > 2.4) continue; if (v > .4 && a < .9 + v * .8 && b < .6 && !q.sit) D.look(q, 1.2); if (a > .8 && a < 4 && (q.sit || Math.cos(q.yaw - F.yaw) < -.5)) hello = q; }
    this.met -= .12; if (hello && this.met < 0 && v < PACE.jog + .3) { this.met = 22 + Math.random() * 30; D.look(hello, 2.4); this.street.voices.say('hello', [hello]); }
  }
  /** Through the mouse the view turns first and she follows; without it the view follows her, as it always did. */
  watch(was, cam, dt, I) {
    const F = this.foot, B = this.bike, act = F.act, eyes = this.seat && !F.view; if (eyes) { F.act = null; F.eyeY = F.y - .42; } if (!this.locked || F.shot) { was(cam, dt, I); if (eyes) F.act = act; return; }
    const k = 1 - Math.exp(-dt * (F.act ? 2.5 : 5)), look = I.looking; B.camYaw = this.head; B.look = -angleTo(this.head, F.yaw) * k + (I.back ? Math.PI : 0); I.looking = true; was(cam, dt, I); I.looking = look; B.camYaw = this.head; B.look = 0; if (eyes) F.act = act;
  }

  /** What a step sounds like in the street: 0 road, 1 paving, 2 grass, 3 gravel, 4 sand. */
  tread(half) { const F = this.foot, M = this.sound.m, u = this.streets.surface(F.pos.x, F.pos.z), n = Math.abs(half * 7) % 3, v = Math.abs(F.v), o = { gain: .05 + v * .022, bus: M?.bike, send: .12, rate: .95 + (Math.abs(half * 13) % 5) * .025 }; if (!M) return; if (u === 2) { o.low = 620; o.gain *= .8; o.rate *= .8; return M.shot('grit' + n, o); } if (u === 3) return M.shot('grit' + n, { ...o, gain: o.gain * 1.25 }); if (u === 4) return M.shot('grit' + n, { ...o, low: 1500, rate: o.rate * .7, gain: o.gain * .9 }); M.shot('step' + n, o); }

  // ---------- seats
  /** A free place on a bench or at a table of a terrace, an arm's length away. */
  bench(p = this.foot.pos) { if (!this.above) return null; let b = null, bd = 1.5; for (const s of this.people.spots.near(p.x, p.z, 2)) { if (s.how !== 'sit') continue; const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd && !this.people.p.some(q => q.spot === s.id || Math.hypot(q.x - s.x, q.z - s.z) < .35)) { bd = d; b = s; } } return b; }
  sit(s) { const F = this.foot; this.people.taken.add(s.id); this.seat = s; this.was = [F.pos.x, F.pos.z]; F.glide(); F.pos.set(s.x + Math.sin(s.yaw) * .2, 0, s.z - Math.cos(s.yaw) * .2); this.head = s.yaw; F.play('sit', { high: s.seat, face: s.yaw }); this.c.sat = 1; this.ui.hint('<kbd class="tap">E</kbd> Stand up'); }
  rise() { const F = this.foot, s = this.seat; if (!s) return; this.seat = null; this.ui.hint(''); F.play('rise').then(() => { if (!F.on) return; F.glide(); const [x, z] = this.was; F.pos.set(x, 0, z); }); }
  word() { return this.foot.active && !this.seat && this.bench() ? '<kbd class="tap">E</kbd> Sit down' : ''; }

  // ---------- the lesson: four small things, each learnt by doing it
  teach(dt, I, m) { const c = this.c; if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0) { this.at++; if (this.at > 4) this.learnt(); else this.c = {}; } return; } if (this.at === 0) { c.m = (c.m || 0) + m; if (this.locked || I.steer) c.turn = (c.turn || 0) + dt; } if (this.at === 1 && I.sprint && m > 0) c.run = (c.run || 0) + dt; if (this.at === 2 && this.I.looking) c.look = (c.look || 0) + dt; if (this.at === 3) c.t = (c.t || 0) + dt; const L = this.steps()[this.at]; if (L && L.k >= .999) { this.sound.ping(784, .16, .05, 'triangle'); this.sound.ping(1047, .3, .05, 'triangle', .1); this.hold = this.at === 3 ? 2.6 : .7; if (this.at === 3) this.at = 4; } }
  steps() { const c = this.c, u = (...L) => L.reduce((a, x) => a + Math.min(1, x || 0), 0) / L.length, K = k => `<kbd>${k}</kbd>`; return [
    { title: 'Walk', text: `Hold ${K('W')}, turn with ${K('A')}${K('D')}`, small: 'Or click into the picture and turn with the mouse', k: u(c.m / 6, c.turn / .4) }, { title: 'Run and jump', text: `Hold ${K('Shift')} with ${K('W')}, jump with ${K('Space')}`, small: 'C changes between walking and jogging', k: u(c.run / 1.2, c.jump) },
    { title: 'Look about', text: `Through your own eyes with ${K('V')}. Drag to look round`, k: u(c.view, c.look / .4) }, { title: 'Where to', text: `${K('E')} sits down, takes a bike, opens doors. ${K('M')} is the map`, small: BCN ? 'It shows every metro entrance and bus stop, and finds the way there' : 'It finds the way there', k: u(c.t / 7) }]; }
  show() { if (this.at < 0 || this.seat) return null; if (this.at > 3) return { title: 'Bon passeig!', text: `<kbd>Z</kbd> brings a bike, <kbd>Tab</kbd> makes you the pigeon`, done: true }; const s = this.steps()[this.at]; return { ...s, step: this.at + 1, total: 4, done: this.hold > 0 }; }
  learnt() { this.at = -1; this.hold = 0; this.play.saved.strolled = true; this.ui.save(); }
}
/** Does E already mean something else here: her bike, one at a dock, a door, the police? */
const taken = F => !!(F.near() || F.loss.hint() || F.door?.hint() || (!F.left || F.left.dock) && F.dockNear());
