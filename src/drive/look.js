import * as THREE from 'three';
import { damp } from '../data.js';
import { model } from '../world.js';
import { single } from '../kit.js';
import { whole, rise } from '../land.js';
import { Under } from './under.js';
import { COLOURS, DEFAULT_PAINT } from './colours.js';

const WHEELS = /^(rim|tyre|front|back|hub)/, LAMP = { distance: 75, angle: .46, penumbra: .75, decay: 1.05, to: [0, -.35, -16], power: 170 };

/** The player's car as it is drawn: the body rocks on its wheels, the front wheels turn, and the lamp of the bike lights the road, because one lamp more or less would rebuild every shader. */
export class CarLook {
  constructor(scene, streets) {
    this.streets = streets; this.root = whole(new THREE.Group()); this.root.name = 'own-car'; this.root.rotation.order = 'YXZ'; this.root.position.y = -80; this.root.userData.climb = 0; scene.add(this.root);
    this.shell = new THREE.Group(); this.under = new Under(streets); this.way = 0; this.lamp = null;
  }
  async load() {
    let c = await model('car_own', 0, false);
    if (!c || c === 'later') c = await model('car_electric', 0, false);
    if (!c || c === 'later') throw new Error('The electric car did not load');
    const m = this.model = single(c);
    const body = m.meshes[c.list.findIndex(p => p.slot === 'car')];
    const shared = body.material;
    this.coat = body.material = shared.clone();
    this.coat.onBeforeCompile = shared.onBeforeCompile;
    this.coat.customProgramCacheKey = () => shared.customProgramCacheKey();
    this.paint(DEFAULT_PAINT);
    for (const o of [...m.children]) if (!WHEELS.test(Object.keys(m.J || {}).find(k => m.J[k] === o) || o.name)) this.shell.add(o);
    m.add(this.shell); this.fit(m); this.root.add(m);
    return this;
  }
  choose(model, colour) {
    this.id = model.id;
    this.root.userData.eye = model.eye;
    this.root.userData.seatTip = model.seatTip;
    this.lampAt = [0, model.eye[1] - .427, .16 - model.spec.hl];
    this.paint(colour);
  }
  paint(index = DEFAULT_PAINT) {
    this.colour = index;
    if (this.racePaint) this.coat.color.set(this.racePaint);
    else this.coat.color.setRGB(...COLOURS[index].base);
    this.own?.materials.wear(index, this.racePaint);
  }
  /** Keeps the current car on the road until the detailed body and cabin can replace it. */
  async equip(prepare) {
    if (this.own) return;
    try {
      const { equip } = await import('./car.js');
      await equip(this, window.LDN, prepare);
    } catch (e) { console.warn('Keeping the stand-in car', e); }
  }
  /** Finds what goes up and down with each wheel: `hub_fl` with `spin_fl` in it, or the rims and tyres of car_own with one shaft for both rear wheels. */
  fit(m) {
    const find = n => m.J?.[n] || m.getObjectByName(n), low = o => ({ o, y: o.position.y });
    this.hubs = ['fl', 'fr', 'rl', 'rr'].map((n, i) => { const hub = find('hub_' + n), side = 'LR'[i & 1]; return { hub: hub ? [low(hub)] : i < 2 ? [find('rim' + side), find('tyre' + side)].filter(Boolean).map(low) : [], spin: find('spin_' + n) || (i < 2 && !hub ? find('rim' + side) : null), own: !!hub }; });
    const shaft = this.hubs[2].own ? null : find('back'); if (shaft) { shaft.rotation.order = 'ZXY'; this.shaft = low(shaft); }
  }
  /** Stands somewhere without moving. */
  park(car) { car.rest(this.under); this.pose(1, car, { brake: 0 }); }

  pose(dt, car, { brake, night = 0 }) {
    const { x, z, fx, fz, yaw, ride } = car, R = this.root, climb = rise(x, z, fx, fz, 1.4), lean = rise(x, z, -fz, fx, .85); R.userData.climb = damp(R.userData.climb, climb + (this.under.deep && this.streets.tunnels?.on ? ride.pitch : 0), 9, Math.min(dt, .5));
    R.position.set(x, ride.y, z); R.rotation.set(Math.atan(climb) + ride.pitch, -yaw, Math.atan(lean) - ride.lean); this.shell.position.y = car.heave; this.shell.rotation.set(car.pitch, 0, -car.lean);
    this.way += car.v * dt; this.model?.tick?.(performance.now() / 1000, { roll: this.way / .32, speed: car.v, brake, steer: car.steer }); if (this.hubs) this.wheels(car);
    if (this.lamp) this.lamp.intensity = night * LAMP.power;
    this.own?.step(dt, car, brake, night);
  }
  /** Every wheel stands on its own bit of road, turns as fast as it really does and steers by itself. */
  wheels({ wheels: W, ride, x, z, fx, fz }) {
    const up = W.map(w => {
      const ground = this.under.height(x + fx * w.a - fz * w.b, z + fz * w.a + fx * w.b);
      return (w.load > 0 ? ground : Math.max(ground, w.y)) - ride.y - w.a * ride.pitch + w.b * ride.lean;
    }), S = this.shaft;
    this.hubs.forEach(({ hub, spin, own }, i) => { const w = W[i]; for (const { o, y } of hub) { o.position.y = y + up[i]; if (own || i < 2) o.rotation.y = -w.steer; } if (spin) spin.rotation.x = -w.turn; if (spin && !own) spin.rotation.order = 'YXZ'; });
    if (S) { S.o.position.y = S.y + (up[2] + up[3]) / 2; S.o.rotation.set(-(W[2].turn + W[3].turn) / 2, 0, (up[3] - up[2]) / (W[3].b - W[2].b)); }
  }

  /** Through one's own eyes there is no driver in the seat. */
  seat(own) { const J = this.model.J; if (J?.crew) J.crew.visible = !own; }

  takeLamp(lamp) { this.lamp = lamp; this.was = { distance: lamp.distance, angle: lamp.angle, penumbra: lamp.penumbra, decay: lamp.decay, at: lamp.position.clone(), to: lamp.target.position.clone(), home: lamp.parent }; for (const k of ['distance', 'angle', 'penumbra', 'decay']) lamp[k] = LAMP[k]; lamp.position.set(...(this.lampAt ?? [0, .72, -2.2])); lamp.target.position.set(...LAMP.to); this.shell.add(lamp, lamp.target); }
  giveLamp() { const l = this.lamp, w = this.was; if (!l) return; for (const k of ['distance', 'angle', 'penumbra', 'decay']) l[k] = w[k]; l.position.copy(w.at); l.target.position.copy(w.to); w.home.add(l, l.target); l.intensity = 0; this.lamp = null; }
}

const SWAY = .7;
/** Somebody else's car with the player in it. The traffic draws it (src/traffic.js); this is only the place from which the camera looks and where the headlamp hangs. */
export class HotLook extends CarLook {
  constructor(scene, streets) { super(scene, streets); this.root.name = 'stolen-car'; this.root.add(this.shell); }
  seat() {}
  /** Moves the vehicle of the traffic to where the body has got to. */
  carry(v, car, brake) { const R = car.ride; v.x = car.x; v.z = car.z; v.yaw = car.yaw; v.v = car.v; v.brake = brake; v.y = R.y; v.pitch = R.pitch + car.pitch * SWAY; v.roll = -R.lean - car.lean * SWAY; }
}
