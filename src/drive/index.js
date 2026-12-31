import { angleTo, clamp, U } from '../data.js';
import { SIDE } from '../city.js';
import { rise } from '../land.js';
import { isReady } from '../outline.js';
import { bird } from '../pigeon/bird.js';
import { emit } from '../play/bus.js';
import { CarBody, GROUND } from './body.js';
import { MODELS } from './models.js';
import { Obstacles } from './obstacles.js';
import { Leap } from './leap.js';
import { CarLook, HotLook } from './look.js';
import { Theft } from './steal.js';
import { Boost } from './boost.js';
import { Chase } from './chase/index.js';
import { packCar } from './convoy.js';
import { CarView } from './view.js';
import { Shots } from './shots.js';
import { DriveHud } from './hud.js';
import { Motor } from './motor.js';
import { drawScreen } from './screen.js';
import { stepCabin } from './cabin.js';
import { extras } from './extras.js';
import { Under } from './under.js';
import { Races } from './race/index.js';
import { Battered } from './dents.js';
import { SelfDrive } from './self-drive.js';
import { Summon } from './summon.js';
import { Radio } from './radio/index.js';
import { Taxi } from './taxi/index.js';
import { Delivery } from './delivery/index.js';
import { Parking } from './parking/index.js';

const NEAR = 3.4, PLUG = 3.2, HOT_VIEWS = ['behind', 'bonnet'], MOTO_VIEWS = ['behind', 'seat'], ELSEWHERE = 150, LOOKED = 1.5;

/** Driving as a fourth way to be in the city, beside bike, walk and pigeon. While one drives, bike.pos is where the car is, so that maps, cells and traffic follow it, as they do on foot. */
export class Drive {
  /** o: { scene, bike, foot, walk, pigeon, traffic, streets, street, cells, ground, ui, sound, I, K, keys, fx, gps(), hour(), glide(seconds), mode(), busy(), prepare(object), arrive(x, z), saved(), save(), now(): the clock of the lights } */
  constructor(o) {
    Object.assign(this, o); this.on = false; /** The player's own car: `out` while it stands somewhere. */ this.mine = new CarBody(MODELS['3'].spec); this.mine.player = true; this.tesla = null; this.out = false; /** The stolen vehicle one sits in, or null; `body` and `looks` are those of the car one drives. */ this.car = null; this.body = this.mine; this.looks = null; this.view = new CarView(this.bike.feel, this.ui.saved);
    this.obstacles = new Obstacles({ ...o, dockBikes: this.foot.props.dockBikes }); this.leap = new Leap({ people: this.traffic.people, bodies: this.street.bodies, streets: this.streets }); this.hud = new DriveHud(this.ui, this); this.motor = new Motor(this.sound);
    this.under = new Under(this.streets);
    this.outline = { x: 0, z: 0, fx: 0, fz: -1, hl: this.mine.hl, hw: this.mine.hw, v: 0 }; this.limit = this.mine.top; this.knock = 0; this.held = false; this.walk.drive = this; this.races = new Races(this, o); this.extras = extras(this, o);
    this.selfDrive = new SelfDrive(this);
    this.summon = new Summon(this);
    this.radio = new Radio(this);
    this.taxi = new Taxi(this);
    this.delivery = new Delivery(this);
    this.parking = new Parking(this);
    this.hook();
    this.shots = new Shots(this); this.traffic.battered = new Battered(this.scene, this.prepare); this.theft = new Theft(this); this.boost = new Boost(this); this.chase = new Chase(this, o); this.back = 0;
  }
  hook() {
    const wrap = (o, n, f) => { const was = o[n].bind(o); o[n] = (...a) => f(was, ...a); }, B = this.bike;
    wrap(B, 'update', (was, dt, I, bus) => { if (this.on) return this.update(dt, I); was(dt, I, bus); if (this.out) this.keepOut(); });
    wrap(B, 'camera', (was, cam, dt, I) => { if (this.on) return this.watch(cam, dt, I); was(cam, dt, I); if (this.boost.look > .001) this.boost.grade(dt); });
    wrap(B, 'place', (was, x, z, yaw) => { this.working?.close(); this.races.giveUp(); if (Math.hypot(x - B.pos.x, z - B.pos.z) > ELSEWHERE) this.chase.vanish(); if (!this.on) return was(x, z, yaw); const g = this.spot(x, z, yaw) || { x, z, yaw }; this.stand(g.x, g.z, g.yaw); });
    wrap(this.traffic, 'hit', (was, ...a) => !this.on && was(...a));
    wrap(this.traffic, 'update', (was, dt, at, ...a) => { this.beside(dt, at); was(dt, at, ...a); });
    wrap(this.traffic, 'clear', was => { this.obstacles.clear(); was(); });
    wrap(this.foot, 'key', (was, k) => this.on ? this.key(k) : was(k));
    wrap(this.sound, 'update', (was, dt, b, ...a) => was(dt, this.motor.step(dt, this, b, a[1]), ...a));
    this.foot.more.push({ key: k => k === 'use' && this.offer(true), hint: () => this.offer(false) });
    addEventListener('keydown', e => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName) || this.mode() !== 'ride' || this.busy()) return;
      if (this.taxi.key(e.code) || this.delivery.key(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.code === 'KeyJ' && this.selfDrive.available) { e.preventDefault(); e.stopImmediatePropagation(); return this.selfDrive.toggle(); }
      if (this.canUseDoors && this.hud.doorKey(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.code === 'Enter' && this.chase.board.shown) { e.preventDefault(); e.stopImmediatePropagation(); return void this.chase.close(); }
      if (e.code === 'KeyC' && this.on) { e.preventDefault(); e.stopImmediatePropagation(); return this.boost.toggle(); }
      if (e.code === 'KeyN' && !bird.on) { e.preventDefault(); this.walk.go(this.on ? 'walk' : 'car'); }
      if (e.code === 'Tab' && this.on) { e.preventDefault(); e.stopImmediatePropagation(); this.walk.go('pigeon'); }
      if (e.code === 'Enter' && this.on && e.target.tagName !== 'BUTTON' && this.races.enter()) e.preventDefault();
      if (e.code === 'KeyF' && this.on) { e.preventDefault(); this.flash(); }
    }, true);
  }

  /** Several people in one city (src/together): draws the cars of the others, from the moment the first one comes near. */
  meet(G) {
    let cars = null, coming = null; G.together.register('police', (L, dt, street) => { if (cars) cars.police(L, dt, street); else if (L.length) coming ??= import('./others.js').then(m => cars = new m.OtherCars(G)).catch(() => setTimeout(() => coming = null, 15000)); });
    G.together.register('car', (L, dt, street) => { if (cars) cars.draw(L, dt, street); else if (L.length) coming ??= import('./others.js').then(m => cars = new m.OtherCars(G)).catch(() => setTimeout(() => coming = null, 15000)); });
  }

  /** What this car looks like, for the other players. */
  get appearance() { const v = this.car; return packCar(v ? this.traffic.types[v.t].id : 'own', v ? v.color : this.tesla?.coat.color.getHex(), this.body.damage?.dents); }

  // ---------- in and out
  /** Load the driveable car in time for the opening shader pass. */
  async load() {
    try { this.tesla = await new CarLook(this.scene, this.streets).load(); }
    catch (e) { console.warn(e); }
  }
  /** Applies the final cover choice before the first ride, including a player who starts on foot. */
  choose(id, colour, drift = false) {
    const model = Object.hasOwn(MODELS, id) ? MODELS[id] : MODELS['3'];
    this.drift = drift;
    this.mine = this.body = new CarBody(model.spec);
    this.mine.player = true;
    this.limit = this.mine.top;
    this.tesla?.choose(model, colour);
  }
  /** The views of a car without a cabin; undefined: all of them. */
  get views() { return this.car && this.body.light ? MOTO_VIEWS : this.car || MODELS[this.tesla?.id]?.open ? HOT_VIEWS : undefined; }
  /** The paid work that is going on: a taxi fare, or a delivery. */
  get working() { return this.taxi.on ? this.taxi : this.delivery.on ? this.delivery : null; }
  get canUseDoors() {
    if (!this.tesla?.own?.doors.available || this.mine.damage?.dead || this.car || this.selfDrive.active || this.races.on || this.working || this.held || this.mode() !== 'ride' || this.busy()) return false;
    if (this.on) return this.mine.speed < .08 && !this.mine.gas && !this.leaving;
    const p = this.bike.pos;
    return this.out && this.foot.active && !bird.on && Math.hypot(p.x - this.mine.x, p.z - this.mine.z) < 4.5;
  }
  /** What E does beside a charging point or beside one's own car. */
  offer(now) {
    if (this.on || this.foot.away || !this.foot.active || this.foot.busy) return now ? false : '';
    const p = this.bike.pos, own = this.out && !this.mine.damage?.dead && Math.hypot(this.mine.x - p.x, this.mine.z - p.z) < NEAR;
    const plug = own || this.mine.damage?.dead || this.summon.active || this.parking.towed ? null : this.plug(p);
    if (!own && !plug) return now ? this.theft.start() : this.theft.hint();
    if (now) { this.enter(plug); return true; }
    return `<kbd class="tap">E</kbd> ${own ? 'Get in' : 'Take the electric car'}`;
  }
  /** The charging point within reach, looked for a few times a second. */
  plug(p) {
    const now = performance.now(); if (now - (this.asked || 0) < 250) return this.found; this.asked = now; this.found = null; let best = PLUG;
    for (const c of this.cells.live.values()) for (const q of c.L?.things?.carregador || []) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (!q.gone && d < best) { best = d; this.found = q; } }
    return this.found;
  }
  /** The car button or N calls a replacement after a wreck. E boards a parked car or takes one from a charging point. */
  enter(at, summon = false) {
    if (this.on || this.mode() !== 'ride' || this.summon.active || this.theft.busy) return; const from = this.walk.way; if (this.parking.towed) return this.parking.refuse();
    if (from !== 'pigeon' && !this.walk.above) return this.ui.toast(...this.walk.foot.car?.leave ?? ['Up in the street first', 'There is no driving down here.'], '', 2400);
    if (summon && this.chase.on && !(this.out && Math.hypot(this.mine.x - this.bike.pos.x, this.mine.z - this.bike.pos.z) < NEAR)) return this.ui.toast('Nobody brings you a car now', 'The police are looking. Steal one, or hide.', '', 2600);
    if (!this.tesla) return this.ui.toast('The car could not load', 'Check your connection and reload the game.', '', 3200);
    if (this.mine.damage?.dead || summon && this.wrecked) {
      if (bird.on) this.pigeon.back(true);
      this.walk.begin(true);
      if (this.walk.free) return this.summon.start();
      return;
    }
    const p = bird.on ? bird.pos : this.bike.pos, yaw = bird.on ? bird.yaw : from === 'walk' ? this.foot.yaw : this.bike.yaw, own = this.out && !bird.on && Math.hypot(this.mine.x - p.x, this.mine.z - p.z) < NEAR;
    const inPlace = own && (!summon || this.streets.surface(this.mine.x, this.mine.z) === 0);
    const g = inPlace ? this.mine : this.spot(at?.x ?? p.x, at?.z ?? p.z, yaw, !!at); if (!g) return this.ui.toast('No street near', 'A car cannot reach you here.', '', 2600);
    if (bird.on) { this.bike.pos.set(g.x, 0, g.z); this.pigeon.back(summon); } this.walk.begin(true); if (!this.walk.free) return;
    if (!summon && from !== 'pigeon') this.glide(own ? .7 : 1.1);
    if (!own) this.mine.damage?.mend(this.mine); this.car = null; this.body = this.mine; this.looks = this.tesla; this.out = false; this.stand(g.x, g.z, g.yaw); this.seat();
    this.details ??= Promise.all([this.tesla.equip(this.prepare), ...this.extras.map(q => q.ready?.())]).catch(e => console.error(e));
  }
  /** Behind the wheel of somebody else's car. v: the vehicle of the traffic; body: how it drives. */
  board(v, body) { this.hot ??= new HotLook(this.scene, this.streets); this.car = v; this.body = body; this.looks = v.look || this.hot; this.glide(.7); this.stand(body.x, body.z, body.yaw); this.seat(); }
  /** What getting into any car has in common. */
  seat() {
    this.wrecked = false; this.evacuation = 0; this.on = true; this.sink(); this.looks.takeLamp(this.bike.lampL);
    { const k = this.saved().carView; this.view.choose(this.views && !this.views.includes(k) ? 'behind' : k); } this.hud.inside(this.view.inside);
    this.hud.show(true); this.walk.unlock(); this.walk.mark(); this.motor.start();
    if (!this.car && this.body.gearbox) this.motor.ignite();
    emit('driving', { on: true });
  }
  /** Resolves when one sits in the car and the camera has arrived; false if that is not possible here. */
  async seated() { if (!this.on) this.enter(); for (let i = 0; i < 60 && this.on && this.busy(); i++) await new Promise(r => setTimeout(r, 50)); return this.on; }
  /** Out of the car. The car stays where it is; one steps out on the side with room. quick: something else follows at once, so the camera does not travel. */
  leave(quick = false) {
    if (!this.on) return true;
    if (this.streets.tunnels.on) this.climbOut();
    this.taxi.close();
    this.selfDrive.stop();
    this.leaving = false;
    this.boost.stop();
    if (this.body.damage?.dead) {
      this.wrecked = true;
      this.races.giveUp();
      emit('wrecked', { x: this.body.x, z: this.body.z });
      this.ui.toast(this.body.light ? 'Motorbike on fire' : 'Car on fire', this.chase.on ? 'Take another car or hide from the police.' : 'Press N for Tesla Summon, or take another car with E.', '', 5500);
    }
    const c = this.body, F = this.foot, hot = this.car; this.on = false; if (!hot) this.out = true; c.place(c.x, c.z, c.yaw); this.looks.giveLamp(); this.looks.park(c); this.hud.show(false); this.motor.stop(); this.traffic.riders[0] = this.traffic.bike; if (hot) { this.theft.drop(hot); this.car = null; this.body = this.mine; this.looks = this.tesla; }
    stepCabin(this, 0);
    let best = null; const beside = c.light ? .72 : 1.5; for (const [a, b] of [[-.1, -beside], [-.1, beside], [-3, 0], [3, 0]]) { const q = { x: c.x + c.fx * a - c.fz * b, z: c.z + c.fz * a + c.fx * b }, w = { ...q }; if (this.streets.resolve(w, .3) || this.streets.bumpPosts(w, .3) || !this.obstacles.free({ x: q.x, z: q.z, fx: c.fx, fz: c.fz, hl: .3, hw: .3 })) continue; best = q; break; }
    best ??= { x: c.x + c.fz * beside, z: c.z - c.fx * beside }; this.bike.v = 0; F.pos.set(best.x, 0, best.z); F.yaw = this.walk.head = this.bike.camYaw = c.yaw; this.bike.look = this.bike.camPitch = 0; F.stand(); F.tell(); this.ui.root.classList.add('strolling'); if (!quick) this.glide(.8); this.walk.mark(); emit('driving', { on: false }); emit('onfoot', { on: true, free: true }); if (hot?.look) this.theft.motos.left(hot, quick); return true;
  }
  /** Nobody walks in a tunnel: whoever gets out there stands in the street above, and so does the car. */
  climbOut() { const c = this.body; this.streets.tunnels.forget(this.view); const g = this.spot(c.x, c.z, c.yaw); if (g) c.place(g.x, g.z, g.yaw); if (!c.damage?.dead) this.ui.toast('Out of the tunnel', 'Your car waits for you up in the street.', '', 3200); }
  /** The person is not drawn beside the car: out of sight, as the bike is during a walk. */
  sink() { this.bike.root.position.y = this.bike.hero.root.position.y = -80; }
  stand(x, z, yaw) { this.selfDrive.stop(); this.streets.tunnels.forget(this.view); this.body.place(x, z, yaw); if (this.car) this.body.rest(this.under); this.view.reset(yaw); this.looks?.park(this.body); this.tell(); }

  /** A free place for the car on the street nearest to x, z, in the lane that goes the way of yaw; beside: at the kerb instead. */
  spot(x, z, yaw, beside = false) {
    const S = this.streets, g = S.nearest(x, z, 60, 5) || S.nearest(x, z, 260, 6); if (!g) return null;
    const e = g.e, dir = !S.one[e] && Math.sin(yaw) * g.dx - Math.cos(yaw) * g.dz < 0 ? -1 : 1, half = S.w[e] / 2, kerb = Math.sign((z - g.z) * g.dx - (x - g.x) * g.dz) || 1, lane = S.parking ? S.parking.lane(e, g.s, dir) : S.one[e] ? 0 : SIDE * dir * half / 2, o = {};
    const across = beside ? [kerb * (half - 1.15), kerb * (half - 3.2), lane, 0] : [lane, 0, lane * .5, -lane];
    for (const m of [0, 3, -3, 6, -6, 10, -10, 15, -15, 22, -22, 30, -30]) { const s = g.s + m; if (s < 2 || s > S.len[e] - 2) continue; S.at(e, s, o); for (const k of across) { const q = { x: o.x - o.dz * k, z: o.z + o.dx * k, fx: o.dx * dir, fz: o.dz * dir, hl: this.body.hl + .4, hw: this.body.hw + .15 }; if (this.obstacles.free(q)) return { x: q.x, z: q.z, yaw: Math.atan2(q.fx, -q.fz) }; } }
    return S.len[e] > 6 ? { x: g.x, z: g.z, yaw: Math.atan2(g.dx * dir, -g.dz * dir) } : null;
  }

  // ---------- keys
  key(k) {
    if (k === 'drop' && this.working) { this.working.close(); return true; }
    if (k === 'time') return false; const c = this.body; if (k === 'drop') { if (!this.races.on) return false; this.races.giveUp(); return true; }
    if (k === 'use' && this.races.on) { this.ui.toast('You are in a race', 'X gives it up.', '', 1800); return true; }
    if (k === 'use') { if (c.speed > 11) this.ui.toast('Slow down first', 'Then press E to get out.', '', 1800); else this.leaving = true; }
    if (k === 'view') { this.saved().carView = this.view.next(this.views); this.hud.inside(this.view.inside); this.save(); }
    if (k === 'bell') { this.motor.horn(); this.traffic.people.bell(c.x, c.z); }
    if (k === 'finger') this.flash();
    if (k === 'recover' && !this.held) { const T = this.streets.tunnels, b = !this.races.on && T.on, g = this.races.on ? this.races.back() : b ? T.back(c) : this.spot(c.x, c.z, c.yaw); if (g) { this.glide(.5); this.stand(g.x, g.z, g.yaw); if (b) { T.on = T.last = b; T.step(this); this.looks.park(c); } } }
    return true;
  }
  flash() { this.lit = .5; emit('flash', { x: this.body.x, z: this.body.z }); }

  // ---------- each step of the world
  /** Metres of finished city in the direction of travel. */
  road() { const c = this.body, v = c.speed; if (v < 12) return 900; const dx = c.vx / v, dz = c.vz / v; for (let m = 64; m < 800; m += 48) { const x = c.x + dx * m, z = c.z + dz * m; if (this.cells.all.has(`${Math.floor(x / 512)}_${Math.floor(z / 512)}`) && !isReady(x, z)) return m; } return 900; }
  hands(I) {
    const g = this.keys.g, pad = this.keys.pad && g ? { go: g.buttons[7]?.value || 0, brake: g.buttons[6]?.value || 0 } : null;
    return { drift: this.drift, go: pad ? pad.go : I.go ? 1 : 0, brake: pad ? pad.brake : I.brake ? 1 : 0, steer: I.steer, stick: !!pad || I.steer % 1 !== 0, hold: !!this.keys.held.hop || !!this.K.skid, boost: pad ? !!g.buttons[2]?.pressed : !!I.sprint, slow: !!pad && !!g.buttons[3]?.pressed };
  }
  update(dt, I) {
    if (!(dt > 0)) return this.tell();
    const c = this.body, P = this.bike.pos, tunnels = this.streets.tunnels; tunnels.step(this); const climb = tunnels.on ? tunnels.climb(c) : rise(c.x, c.z, c.fx, c.fz, 1.4);
    const h = this.shots.hands(dt, this.selfDrive.hands(dt, this.hands(I), climb));
    if (h.slow && !this.slowed) this.boost.toggle(); this.slowed = h.slow; this.boost.step(dt / this.boost.pace, h);
    if (Math.hypot(P.x - c.x, P.z - c.z) > .002) { c.x = P.x; c.z = P.z; c.vx *= .4; c.vz *= .4; }
    if ((this.scan = (this.scan || 0) - dt) < 0) { this.scan = .1; this.limit = clamp((this.road() - 60) / 2.4, 8, c.top * 1.25); }
    const doors = this.looks.own?.doors;
    if (doors?.movingOrOpen) {
      if (h.go || h.brake || this.races.on || c.speed >= .08) doors.close();
      h.go = h.brake = 0; h.hold = true;
    }
    if (this.held) { this.revs = h.go; h.go = h.brake = 0; h.hold = true; } else this.revs = 0;
    if (this.leap.blocked && c.v > 0) { h.go = 0; h.brake = 1; if (c.speed < 1.5) { c.vx *= .5; c.vz *= .5; h.brake = 0; h.hold = true; } }
    if (c.damage?.dead) {
      this.evacuation += dt;
      if (c.speed < 1 || this.evacuation >= 1.5) return this.leave();
      h.go = h.steer = 0; h.brake = c.v > .5 ? 1 : 0; h.hold = true;
    }
    if (this.leaving) { if (c.speed < .6) { this.leaving = false; this.leave(); return; } if (h.go) this.leaving = false; else { h.brake = c.v > 0 ? 1 : 0; h.hold = true; } }
    this.boost.lend(c); if (!this.races.on) c.frail = this.chase.on ? .7 : 1; const kind = this.under.kind(c.x, c.z), world = { kind, under: this.under.look(c.x, c.z), ground: GROUND[kind] || GROUND[0], wet: tunnels.dark ? 0 : U.uWet.value, climb, limit: Math.min(this.limit, c.top) }, n = Math.max(1, Math.ceil(c.speed * dt / .35)); let worst = 0;
    const contact = (blow, t, what) => {
      if (what === 'prop') {
        this.motor.smash(blow);
        for (const q of this.extras) q.touch?.(Math.min(5, blow * .35), t, what);
        return;
      }
      this.motor.rub(c, t, what); if (blow > worst) worst = blow;
      for (const q of this.extras) q.touch?.(blow, t, what);
      if (blow > .4) this.struck(blow, t, what);
    };
    for (let i = 0; i < n; i++) { c.drive(dt / n, h, world); this.obstacles.settle(c, contact); } this.boost.undo(c); if (this.fell) { const blow = this.fell; this.fell = 0; if (this.theft.motos.thrown(blow)) return; }
    if (worst > .8) this.view.shake(worst); this.obstacles.dodge(c, dt); this.kind = kind; this.brake = h.brake && c.v > -.2 || h.hold ? 1 : 0; this.throttle = h.go; this.tell(); this.sink(); this.lit = Math.max(0, (this.lit || 0) - dt); this.leap.saved && this.hooted(); this.hud.update(dt, this); this.map(dt);
  }
  /** The live picture on the screen of the car, twelve times a second for the driver and now and then for whoever looks in from behind. */
  map(dt) {
    if (this.car) return;    if ((this.age = (this.age || 0) + dt) < (this.view.inside ? .08 : 1.2)) return; this.age = 0; const G = this.gps(), c = this.body, n = G?.next, on = !!G?.way && !!G.goal; if (!G?.mini) return;
    drawScreen(G.mini, { kmh: Math.round(Math.abs(c.v) * 3.6), limit: this.hud.limit, gear: this.throttle || c.v > .3 ? 'D' : c.v < -.3 ? 'R' : 'P', street: G.ui?.st || '', hour: this.hour(), night: G.night, goal: on ? n.querySelector('span').textContent : '', turn: on ? n.querySelector('b').textContent : '', line: { yaw: c.yaw } }, this);
  }
  /** Somebody had to jump: those in the street have something to say about it. */
  hooted() { if (!((this.quiet ||= 0) > performance.now())) { this.quiet = performance.now() + 2600; this.street.speak?.('near', this.street.near?.(12) || [], .8); } this.leap.saved = 0; }
  /** The light of a chase, or the ordinary one. */
  mood(kind) { this.boost.light(kind); }
  /** Time slows and the eye turns round: something is coming down behind the car. */
  cinema() { if (this.view.still) return; this.boost.watch(LOOKED); this.back = LOOKED; }
  struck(blow, t, what) {
    this.working?.struck(blow);
    this.chase.struck(blow, what);
    const now = performance.now(); if (now - this.knock > 90) { this.knock = now; this.motor.crash(this, blow, t, what); }
    if (what !== 'wall' && blow > 1.5) emit('crashed', { x: t.x, z: t.z, blow });
    if (this.body.light) this.fell = Math.max(this.fell || 0, blow);
  }
  /** Tells the rest of the game where the car is. */
  tell() { const c = this.body, B = this.bike, o = this.outline; B.pos.set(c.x, 0, c.z); B.yaw = c.yaw; B.v = c.v; B.y = 0; o.x = c.x; o.z = c.z; o.fx = c.fx; o.fz = c.fz; o.v = c.v; o.bore = c.bore; o.below = c.below; o.hl = c.hl; o.hw = c.hw; if (this.on) this.traffic.riders[0] = o; if (this.car) this.looks.carry(this.car, c, this.brake); }
  /** Before the traffic moves: what was knocked loose, who has to jump, and what else stands in the road. */
  beside(dt, at) {
    this.radio.update(dt);
    this.taxi.step(dt);
    this.delivery.step(dt);
    this.parking.step(dt);
    this.selfDrive.show();
    const doors = this.tesla?.own?.doors;
    if (doors) {
      if (this.races.on) doors.close();
      doors.step(dt);
      this.hud.parked(this.canUseDoors, doors);
    }
    if (this.out) this.tesla.own?.step(dt, this.mine, 0, 0);
    for (const q of this.extras) q.step(dt); this.theft.step(dt); this.obstacles.mine = this.out ? this.mine : null; const T = this.traffic, eye = this.on ? this.body : at; this.races.step(dt, this.now()); this.chase.step(dt); this.obstacles.coast(dt, eye); T.riders = T.riders.filter(r => !r.drive);
    this.summon.step(dt);
    for (const v of T.loose) T.riders.push({ bore: v.bore, below: v.below, x: v.x, z: v.z, fx: v.loose.fx, fz: v.loose.fz, hl: v.loose.hl, hw: v.loose.hw, v: v.loose.v, drive: true });
    for (const r of [...this.races.rivals, ...this.races.dare.gone, ...this.chase.units]) T.riders.push(r.outline);
    for (const v of T.patrol) { const k = T.types[v.t]; T.riders.push({ x: v.x, z: v.z, fx: Math.sin(v.yaw), fz: -Math.cos(v.yaw), hl: k.L / 2, hw: k.w, v: v.v, drive: true }); }
    if (this.out) { const { x, z, fx, fz, hl, hw } = this.mine; T.riders.push({ x, z, fx, fz, hl, hw, v: 0, drive: true }); }
    if (this.hushed) this.leap.blocked = false; else if (this.on || T.loose.length || this.chase.units.length) this.leap.update(dt, [...(this.on && !this.body.below ? [this.body] : []), ...T.loose.map(v => v.loose).filter(b => b.speed > 1.5 && !b.below), ...this.chase.units.map(u => u.body).filter(b => b.speed > 1.5)]); T.eye = this.on ? this.body : null;
  }
  /** In a race there is only the road: nobody walks about until it is over. Afterwards people come back from round the corners. */
  hush(on) { if (on === !!this.hushed) return; this.hushed = on; const P = this.traffic.people; P.clear(); P.hush = on; P.soft = P.t + 14; }
  /** Walkers and the bike go round the parked car. */
  keepOut() { const c = this.mine, p = this.bike.pos, x = p.x - c.x, z = p.z - c.z; if (this.foot.away || bird.on || Math.abs(x) > 4 || Math.abs(z) > 4) return; const u = x * c.fx + z * c.fz, v = z * c.fx - x * c.fz, r = this.foot.active ? .3 : .45, a = c.hl + r - Math.abs(u), b = c.hw + r - Math.abs(v); if (a <= 0 || b <= 0) return; const k = a < b ? [Math.sign(u) * a, 0] : [0, Math.sign(v) * b]; p.x += k[0] * c.fx - k[1] * c.fz; p.z += k[0] * c.fz + k[1] * c.fx; if (!this.foot.active && Math.abs(this.bike.v) > 2) this.bike.v *= .3; }

  watch(cam, dt, I) {
    const B = this.bike; if (!I.looking) { const k = Math.exp(-dt * 3.2); B.look *= k; B.camPitch *= k; } this.looks.seat(this.view.inside); this.looks.pose(dt, this.body, { brake: this.brake, night: Math.max(U.uNight.value, this.lit > 0 ? 1.4 : 0, this.streets.tunnels.dark) });
    const real = dt / this.boost.pace; this.back = Math.max(0, this.back - real); this.view.put(cam, this.boost.pace < 1 ? real : dt, this.body, this.looks.root, { look: B.look, tip: B.camPitch, held: I.looking }, I.back || this.back > 0); if (this.boost.look > .01 || this.boost.on) this.view.rush(cam, this.boost);
    this.shots.film(cam, dt);
    stepCabin(this, dt); this.boost.grade(real); const c = this.body, d = c.damage, E = this.motor.engine; this.hud.dash.draw(real, { spec: c.spec, kmh: Math.round(Math.abs(c.v) * 3.6), rev: E.share || 0, gear: E.name || 'P', boost: this.boost.gas, boosting: this.boost.on, focus: this.boost.focus, focused: this.boost.slow, wear: d?.wear || 0, flat: !!d?.flat });
  }
}
