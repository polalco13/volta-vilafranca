// The visit to the penthouse: by lift from the street door, through the rooms and out to the pool, and down again. Read docs/PENTHOUSE.md.
import { Vector4 } from 'three';
import { U, clamp } from '../data.js';
import { H } from '../land.js';
import { L } from '../light/chunks.js';
import { YOURS, homeOf, owns, sleep, visited } from '../agency/homes.js';
import { FLAT, FRAME, LIFT, DOOR, ROOF, inward, level, step, toOwn, toWorld } from './place.js';

const NEAR = 45,
  FAR = 260,
  HOME = 'atic-gracia',
  RIDE = 3.4, // seconds in the lift
  BOX = 19; // half of the shadow box: it holds the flat and the terrace, so that shadows stand still when she walks
const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));

/** Lamp lights: x, height, z, colour, reach, strength by day and at night. The last two belong to the terrace, or to the upper floor while she is there. */
const LAMPS = [
    [-0.95, 4.9, 3.5, 0xffd3a0, 11, 0, 26],
    [-1.35, 2, -3.96, 0xffd3a0, 7, 0, 9],
    [3.3, 1.75, -5.1, 0xffd9ad, 6.5, 0, 8],
    [4.7, 0.75, -2.56, 0xff8a3c, 4.5, 1.6, 5],
  ],
  TERRACE = [[-3.75, 2.4, -11.6, 0xffcf98, 9, 0, 12], [4.5, 2.2, -11, 0xffcf98, 8, 0, 10]],
  UPSTAIRS = [[0.2, FLAT.upper + 1.4, -4.7, 0xffcf98, 7, 0, 8], [5.2, FLAT.upper + 1.9, -3.9, 0xffe6c8, 7, 5, 8]];

export class Penthouse {
  constructor(below) {
    this.b = below;
    this.G = below.G;
    this.foot = below.foot;
    this.ui = this.G.ui;
    this.foot.more.push(this);
    this.box = new Vector4(0.5 / BOX, 1 / 89, 1, 0);
    this.time = 0;
    this.G.gps?.add({ id: 'penthouse', x: step[0], z: step[1], icon: 'door', label: 'Penthouse with a pool', data: { text: 'Walk up to the bronze door and press E to take the lift.', address: 'Passeig de Gràcia 111' } });
    this.veil = document.createElement('div');
    this.veil.style.cssText = 'position:fixed;inset:0;background:#12100e;transition:opacity .15s;opacity:0;pointer-events:none';
    this.G.renderer.domElement.after(this.veil);
  }

  get on() {
    return !!this.floors && this.foot.floor === this.floors;
  }
  get own() {
    return toOwn(this.foot.pos.x, this.foot.pos.z);
  }
  get up() {
    return this.foot.y > this.y + FLAT.upper * 0.6;
  }
  get plan2d() {
    return this.plans[+this.up];
  }
  get place() {
    const [x, z] = this.own;
    let room = 'Living room';
    if (z < -FLAT.z) room = 'Terrace';
    else if (this.up) room = x > 1.56 && z < -1.86 ? 'Bathroom' : 'Bedroom';
    else if (x > LIFT.x0) room = 'Lift';
    else if (z < 0) room = x > 1.2 && z < -4.4 ? 'Kitchen' : 'Dining room';
    return { street: 'The penthouse', hood: `${room} · Passeig de Gràcia 111`, cross: '', two: true };
  }

  /** Once for every picture of the street. */
  frame() {
    if (this.inside && !this.on) this.end();
    const p = this.G.bike.pos,
      far = Math.hypot(p.x - step[0], p.z - step[1]);
    if (far < NEAR && !this.loading && !this.failed) this.need().catch(() => {});
    if (far > FAR && this.floors && !this.busy) this.unload();
  }

  need() {
    return (this.loading ??= this.build().catch(e => {
      this.loading = null;
      this.failed = true;
      console.error('The penthouse', e);
      throw e;
    }));
  }
  async build() {
    const { G } = this,
      [{ Stage }, { sunMap }, { Build }, { Finishes }, { shell, terrace }, { rooms }, { garden }, { floors }, { leaves, slide }, { plan }] = await Promise.all([
        import('../inside/stage.js'), import('../lean.js'), import('./build.js'), import('./finishes.js'), import('./shell.js'), import('./rooms.js'), import('./garden.js'), import('./floors.js'), import('./leaves.js'), import('./map.js'),
      ]);
    const y = level(),
      finishes = new Finishes(y),
      b = new Build();
    for (const part of [b => shell(b, true), b => terrace(b, true), ...rooms, ...garden]) {
      part(b);
      await nextFrame();
    }
    const root = b.finish(finishes, 'penthouse'),
      doors = leaves(finishes);
    root.add(...doors);
    root.position.set(FRAME.x, y, FRAME.z);
    root.rotation.y = -FRAME.yaw;
    root.updateMatrixWorld(true);

    if (!this.stage) {
      const stage = (this.stage = new Stage(this.b)),
        sh = stage.sun.shadow,
        c = sh.camera;
      stage.scene.name = 'penthouse';
      stage.scene.background = null;
      stage.taken = true;
      sh.map.dispose();
      sh.mapSize.set(2048, 2048);
      sh.map = sunMap(2048);
      c.left = c.bottom = -BOX;
      c.right = c.top = BOX;
      c.near = 1;
      c.far = 90;
      c.updateProjectionMatrix();
      const [x, z] = toWorld(0, (ROOF.z0 + ROOF.z1) / 2);
      stage.sun.target.position.set(x, y + 2, z);
    }
    await G.firsts.ready(root, this.stage.scene);
    this.stage.scene.add(root);
    const walk = floors(y);
    this.seats = b.seats.map(s => {
      const [x, z] = walk.out(s.x, s.z);
      return { ...s, x, z, y: y + s.y, face: s.face + FRAME.yaw };
    });
    Object.assign(this, { y, finishes, root, doors, slide, plans: [plan(0), plan(1)], open: 0, floors: walk });
    this.slide(doors, 0);
  }
  unload() {
    this.stage.scene.remove(this.root);
    this.root.traverse(o => o.geometry?.dispose());
    this.finishes.dispose();
    this.loading = this.root = this.floors = this.finishes = this.doors = this.seats = null;
  }

  // ---- in and out
  async fade(change) {
    this.veil.style.opacity = 1;
    try {
      await new Promise(resolve => setTimeout(resolve, 165));
      change();
      await nextFrame();
      await nextFrame();
    } finally {
      this.veil.style.opacity = 0;
    }
  }
  /** Puts her in the cabin, looking at its door. */
  board() {
    const F = this.foot,
      [x, z] = toWorld(6.45, LIFT.z);
    F.sat = null;
    F.land(this.floors, x, z, this.y, FRAME.yaw - Math.PI / 2);
    F.last = [...toWorld(5, LIFT.z), this.y];
    this.G.walk.head = F.yaw;
    this.G.bike.look = this.G.bike.camPitch = 0;
  }
  atDoor() {
    const F = this.foot;
    if (!F.on || F.away) return false;
    const [x, z] = this.own;
    return Math.abs(x) < DOOR.wide / 2 + 0.4 && z > DOOR.z && z < DOOR.z + 3;
  }
  async enter() {
    if (this.busy || !this.atDoor()) return;
    const F = this.foot;
    if (F.tied?.()) return;
    this.busy = 'Calling the lift…';
    F.glide();
    try {
      await this.need();
      if (!this.atDoor()) return;
      await this.fade(() => {
        this.outsideView = F.view;
        F.view = 0;
        this.open = 0;
        this.board();
        F.blend = null;
        this.b.mode = 'below';
        this.inside = true;
        this.ride = { t: 0, up: true };
        F.loss.stop();
        this.G.sound.one('gear', 0.12, { rate: 0.6 });
      });
    } catch {
      this.ui.toast('The penthouse', 'The lift does not answer.', '', 3000);
    } finally {
      this.busy = '';
      F.h = '';
    }
  }
  leave() {
    if (this.busy || this.ride) return;
    this.foot.glide();
    this.board();
    this.ride = { t: 0, up: false };
    this.G.sound.one('gear', 0.1, { rate: 0.7 });
  }
  /** Out of the lift: into the flat, or into the street. */
  async arrive() {
    const F = this.foot,
      { up } = this.ride;
    if (up) {
      this.ride = null;
      this.G.sound.ping(880, 0.5, 0.05);
      const { saved } = this.G.play;
      if (visited(saved, HOME)) this.ui.save();
      const text = owns(saved, HOME) ? YOURS : ['Two floors, a terrace and a pool over the roofs of the Eixample.', 'The terrace is behind the dining table. The lift takes you back down.'];
      this.ui.toast('The penthouse', ...text, 5000);
      return;
    }
    this.busy = 'Going down…';
    try {
      await this.fade(() => {
        this.ride = null;
        if (!this.on) return;
        F.land(null, ...step, undefined, inward + Math.PI);
        F.last = F.blend = null;
        this.G.walk.head = F.yaw;
        this.G.bike.look = this.G.bike.camPitch = 0;
        if (F.left && !F.left.dock && !F.left.away) F.loss.start();
        this.G.sound.ping(660, 0.4, 0.04);
        this.end();
      });
    } finally {
      this.busy = '';
      F.h = '';
    }
  }
  end() {
    this.inside = false;
    this.ride = this.beforeSeat = null;
    this.foot.view = this.outsideView;
    this.rain(false);
  }

  // ---- what she can do
  sit(seat) {
    const F = this.foot;
    this.beforeSeat = [F.pos.x, F.pos.z];
    F.glide();
    F.pos.set(seat.x + 0.2 * Math.sin(seat.face), 0, seat.z - 0.2 * Math.cos(seat.face));
    F.sat = seat;
    this.G.walk.head = seat.face;
    F.play('sit', { high: seat.high, face: seat.face });
    this.ui.hint('<kbd class="tap">E</kbd> Stand up');
    F.h = '';
  }
  update() {
    const F = this.foot;
    if (!this.on) return;
    if (F.act?.name === 'sit' && (this.G.I.go || this.G.I.hop)) {
      F.sat = null;
      F.play('rise');
    }
    if (this.beforeSeat && !F.act && !F.sat) {
      F.pos.set(this.beforeSeat[0], 0, this.beforeSeat[1]);
      this.beforeSeat = F.shot = null;
      this.ui.hint('');
    }
  }
  action() {
    if (!this.on) return this.atDoor() ? ['Take the lift to the penthouse', () => this.enter()] : null;
    const F = this.foot;
    if (F.act || F.sat) return null;
    const [x, z] = this.own;
    if (!this.up && Math.hypot(x - LIFT.x0, z - LIFT.z) < 1.9) return ['Take the lift down to the street', () => this.leave()];
    const { bed } = homeOf(HOME);
    if (this.up && owns(this.G.play.saved, HOME) && Math.hypot(x - bed[0], z - bed[1]) < 1.15) return ['Sleep until morning', () => sleep(this.G, HOME)];
    let best = null,
      range = 1.35;
    for (const seat of this.seats) {
      const d = Math.hypot(F.pos.x - seat.x, F.pos.z - seat.z);
      if (d < range && Math.abs(seat.y - F.y) < 1) {
        best = seat;
        range = d;
      }
    }
    return best && [`Sit on the ${best.name}`, () => this.sit(best)];
  }
  get waiting() {
    return this.busy || (this.on && this.ride ? (this.ride.up ? 'Going up…' : 'Going down…') : '');
  }
  hint() {
    if (this.waiting) return this.waiting;
    const action = this.action();
    return action ? `<kbd class="tap">E</kbd> ${action[0]}` : '';
  }
  key(k) {
    if (k !== 'use') return false;
    if (this.waiting) return true;
    const action = this.action();
    if (!action) return false;
    action[1]();
    return true;
  }

  // ---- the picture
  /** The rain of the street falls on the terrace while she is out there, and behind the glass while she is not. */
  rain(out) {
    const { rain } = this.G.sky,
      home = out ? this.stage.scene : this.b.street;
    if (rain.parent !== home) home.add(rain);
  }
  /** Sun, sky and air are those of the street at this moment; lamps come on with the dusk. */
  light(dt) {
    const { sky } = this.G,
      { scene, sun, sky: hemi, lamps } = this.stage,
      { street } = this.b,
      d = sky.dir,
      t = sun.target.position,
      wet = U.uWet.value;
    sun.color.copy(sky.sun.color);
    sun.intensity = sky.sun.intensity;
    sun.position.set(t.x + d.x * 45, t.y + d.y * 45, t.z + d.z * 45);
    hemi.color.copy(sky.hemi.color);
    hemi.groundColor.copy(sky.hemi.groundColor);
    hemi.intensity = sky.hemi.intensity;
    scene.environment = street.environment;
    scene.environmentIntensity = street.environmentIntensity;
    scene.fog = street.fog;
    const dusk = clamp(Math.max(U.uNight.value, 0.5 * clamp((14 - sky.now.el) / 8, 0, 1), 0.22 * wet), 0, 1);
    this.finishes.light(dusk);
    this.time += dt;
    const set = [...LAMPS, ...(this.up ? UPSTAIRS : TERRACE)];
    lamps.forEach((lamp, i) => {
      const q = set[i];
      if (!q) return (lamp.intensity = 0);
      const [x, z] = toWorld(q[0], q[2]);
      lamp.position.set(x, this.y + q[1], z);
      lamp.color.setHex(q[3]);
      lamp.distance = q[4];
      lamp.intensity = q[5] + (q[6] - q[5]) * dusk;
      if (i === 3) lamp.intensity *= 0.88 + 0.12 * Math.sin(this.time * 9) * Math.sin(this.time * 5.3); // the fire
    });
  }

  render(finish, camera, exposure, dt) {
    const { b, G } = this,
      F = this.foot,
      { scene } = this.stage,
      { rain } = G.sky;
    b.mode = 'below';
    b.depth = 1;
    b.open(null);
    if (b.hero.parent !== scene) scene.add(b.hero);
    if (camera.parent && camera.parent !== scene) scene.add(camera);
    if (this.ride && !this.busy && (this.ride.t += dt) > RIDE) this.arrive();
    const [x, z] = this.own,
      near = !this.ride && !this.up && Math.hypot(x - LIFT.x0, z - LIFT.z) < 2.3;
    this.open = clamp(this.open + (near ? 1 : -1) * dt * 1.1, 0, 1);
    this.floors.door.open = this.open;
    this.slide(this.doors, this.open);
    if (camera.near !== 0.08) {
      camera.near = 0.08; // so high up the game pushes it away, past the hand that opens a door
      camera.updateProjectionMatrix();
    }
    const out = z < -FLAT.z,
      raining = G.sky.wet > 0.1;
    this.light(dt);
    this.rain(out && raining);
    rain.visible = raining;
    if (raining) rain.follow(camera.position, dt);
    const roof = [...G.cells.live.values()].find(c => c.penthouse)?.penthouse;
    finish.paint = (r, s, c) => {
      const clears = r.autoClear,
        box = L.lSh.value;
      // first the living city without its own copy of the flat, then the flat over it: both stand in the same metres, so the depth of one hides the other
      roof?.show(false);
      try {
        r.render(b.street, c);
        r.autoClear = false;
        L.lSh.value = this.box;
        r.render(scene, c);
      } finally {
        roof?.show(true);
        r.autoClear = clears;
        L.lSh.value = box;
      }
    };
    try {
      finish.render(scene, camera, exposure);
    } finally {
      finish.paint = null;
    }
  }
}
