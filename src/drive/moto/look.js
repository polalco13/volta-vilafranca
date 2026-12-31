import * as THREE from 'three';
import { U, clamp, damp } from '../../data.js';
import { rise } from '../../land.js';
import { EYES } from '../../hero/face.js';
import { solve } from '../../hero/acts.js';
import { HotLook } from '../look.js';
import { FIT } from './machines.js';
import { astride } from './pose.js';

const EYE = new THREE.Vector3(), LYING = 1.2;
/** One machine as it is drawn, with her on it or waiting on its stand. The traffic does not draw it: it leans, and it may be a kind the traffic has not got. */
export class MotoLook extends HotLook {
  constructor(scene, streets, bike, kind, model) {
    super(scene, streets); this.root.name = 'moto'; this.bike = bike; this.kind = kind; this.fit = FIT[kind]; this.model = model; this.lampAt = this.fit.lamp; this.shell.add(model); this.root.userData.seatTip = .36;
    /** foot: 0..1 her left one on the ground; tip: how far it leans on it, or on its stand; steer, turn, roll: of the wheels while nobody rides it. */
    this.foot = 1; this.tip = this.fit.tip; this.steer = .3; this.out = 1; this.t = 0; this.turned = [0, 0]; this.inside = false;
  }
  get hero() { return this.bike.hero; }
  seat(inside) { if (this.inside !== inside) this.hero.eyes(this.inside = inside); if (!this.hero.on) this.hero.show(true); }
  carry(v, car, brake) { super.carry(v, car, brake); }
  /** Stands upright with her foot down: she is about to ride, or has just stopped. */
  park(car) { car.rest(this.under); this.place(car.x, car.ride.y, car.z, car.yaw, car.ride.pitch, 1); }
  place(x, y, z, yaw, pitch, dt = 0) { const fx = Math.sin(yaw), fz = -Math.cos(yaw), climb = rise(x, z, fx, fz, 1.2), R = this.root; R.userData.climb = damp(R.userData.climb, climb, 9, Math.min(dt || 1, .5)); R.position.set(x, y, z); R.rotation.set(Math.atan(climb) + pitch, -yaw, this.tip); }
  /** Nobody on it: on its stand, on its side (v.fallen: -1 or 1), or in somebody's hands (v.pushed: { v, steer }). */
  rest(v, dt) {
    const down = v.fallen ? 1 : 0, by = v.pushed; this.fallen = damp(this.fallen || 0, down, 6, dt); this.out = damp(this.out, down || by ? 0 : 1, 7, dt); this.tip = damp(this.tip, down ? LYING * v.fallen : by ? .05 : this.fit.tip, 6, dt); this.steer = damp(this.steer, by ? by.steer : down ? .5 : .32, by ? 8 : 4, dt); if (by) for (const i of [0, 1]) this.turned[i] += by.v * dt / .28;
    this.place(v.x, this.under.height(v.x, v.z) + .05 * this.fallen, v.z, v.yaw, 0, dt); this.model.pose({ steer: this.steer, front: this.turned[0], rear: this.turned[1], stand: this.out });
  }
  /** With her on it, once a frame. */
  pose(dt, car, { brake, night = 0 }) {
    const R = this.root, { x, z, fx, fz, yaw, ride } = car, v = car.v, f = this.fit; this.t += dt; const climb = rise(x, z, fx, fz, 1.2); R.userData.climb = damp(R.userData.climb, climb, 9, Math.min(dt, .5));
    // the left foot goes down as it stops and comes up as it sets off
    this.foot = damp(this.foot, Math.abs(v) < (car.gas > .05 ? .5 : 1.5) ? 1 : 0, car.gas > .05 ? 7 : 5, dt); if (this.foot < .001) this.foot = 0; this.tip = damp(this.tip, .085 * this.foot, 9, dt); this.out = damp(this.out, 0, 8, dt); this.fallen = 0;
    const steer = this.steer = damp(this.steer, car.steer, 22, dt), roll = this.tip - car.bank; R.position.set(x, ride.y + car.heave, z); R.rotation.set(Math.atan(R.userData.climb) + ride.pitch + car.pitch, -yaw, roll);
    this.turned[0] = car.wheels[0].turn; this.turned[1] = car.wheels[2].turn; this.model.pose({ steer, front: this.turned[0], rear: this.turned[1], brake, stand: this.out, dive: car.pitch, rise: car.heave });
    if (this.lamp) this.lamp.intensity = night * 150;
    const H = this.hero; H.root.position.copy(R.position); H.root.rotation.copy(R.rotation); H.t += dt; H.stir(dt, Math.abs(v), car.push2);
    solve(H.body, astride(f, { t: this.t, v: Math.abs(v), steer, bank: car.bank, brake: brake && Math.abs(v) > .5 ? 1 : 0, push: car.push2, foot: this.foot, tip: this.tip })); H.far();
    const e = H.body.carry('head', EYES, EYE); R.userData.eye = [e.x, e.y + .04, e.z + .09];
  }
  dispose() { this.root.removeFromParent(); this.model.dispose(); }
}
