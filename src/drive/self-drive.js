import { clamp } from '../data.js';
import { lightState } from '../streets.js';
import { LanePath } from './lane-path.js';
import { yieldToTraffic } from './yield.js';

const BRAKING = 2.6;

function pedals(car, speed, steer, climb) {
  const v = car.v;
  if (speed < .15 && v < .6) return { go: 0, brake: 0, hold: true, stick: true, steer };
  const a = clamp((speed - v) * 2.2 + climb * 9.81 + .16, -8, 2.6);
  return { go: Math.max(0, a) / car.push, brake: v > .55 ? Math.max(0, -a) / car.brake : 0, hold: false, stick: true, steer };
}

function steerTo(car, path, m) {
  const target = path.at(m + 3.5 + .45 * car.speed);
  const x = target.x - car.x + car.fx * car.back, z = target.z - car.z + car.fz * car.back;
  const angle = Math.atan2(2 * car.length * (z * car.fx - x * car.fz), x * x + z * z);
  return clamp(angle / car.lockAt(car.speed), -1, 1);
}

function beforeCrosswalk(drive, path, light) {
  const p = path.at(light.m);
  let setback = 2.4;
  for (const crossing of drive.traffic.people.cross.near(p.x, p.z, 12)) {
    const x = p.x - crossing.x, z = p.z - crossing.z;
    const along = x * p.dx + z * p.dz;
    if (along < 0 || along > 8 || Math.abs(z * p.dx - x * p.dz) > crossing.w / 2) continue;
    if (Math.abs(crossing.c * p.dx + crossing.s * p.dz) > .85) setback = Math.max(setback, along + 3.2);
  }
  return setback;
}

/** Uses the same clock, red/amber phases and barrier lines as the other drivers. Distances are from the front bumper. */
function stopLine(drive, path, m) {
  const c = drive.body, clock = drive.now();
  const rail = { x: c.x, z: c.z, B: [c.x, c.z, c.fx, c.fz], bar: Infinity, gap: Infinity };
  drive.streets.stopLine?.(rail, c.hl);
  let gap = rail.bar, reason = 'Level crossing';
  for (const light of path.signals) {
    const d = light.m - m - c.hl;
    if (d < -.1) continue;
    if (d > 70 || d > gap + 12) break;
    const state = lightState(light.g, clock);
    if (state === 2) continue;
    const amber = 16 - (clock + light.g * 17) % 34;
    if (state === 1 && d < c.speed * amber - 1 && d < c.speed ** 2 / 7 + 2.4) continue;
    const room = d - beforeCrosswalk(drive, path, light);
    if (room >= gap) continue;
    gap = room;
    reason = state === 1 ? 'Amber light' : 'Red light';
  }
  return { gap, reason };
}

function blocked(drive, path, m) {
  const c = drive.body, reach = Math.min(path.len - m, 9 + c.speed ** 2 / 4);
  for (let d = 2; d <= reach; d += 2) {
    const p = path.at(m + d);
    const box = { x: p.x, z: p.z, fx: p.dx, fz: p.dz, hl: c.hl, hw: c.hw };
    if (!drive.obstacles.still(box).next().done) return d - 2;
  }
  return Infinity;
}

export class SelfDrive {
  constructor(drive) {
    this.drive = drive;
    this.gps = drive.gps();
    this.gps.selfDrive = this;
    this.button = document.createElement('button');
    this.button.className = 'gps-drive';
    this.button.hidden = true;
    this.button.type = 'button';
    this.button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.8"/><path d="M2.5 10.5Q12 7 21.5 10.5M2.5 12Q11 12 11 21.5M21.5 12Q13 12 13 21.5"/></svg><span></span><kbd>J</kbd>';
    this.button.onclick = () => this.toggle();
    this.label = this.button.querySelector('span');
  }
  get active() { return !!this.goal; }
  get available() {
    if (this.drive.streets.tunnels?.on) return false;
    const d = this.drive;
    return d.on && !d.car && !d.held && !d.leaving && !d.races.on && !d.working && !d.chase.on && !d.body.damage?.dead && !this.gps.fixed;
  }
  show() {
    const g = this.gps, b = this.button;
    if (!b.isConnected && g.box) g.box.after(b);
    const visible = !!g.goal && this.available;
    if (b.hidden === visible) b.hidden = !visible;
    if (!visible) return;
    const text = this.active ? this.reason || 'Self-driving' : 'Self-drive';
    if (this.label.textContent !== text) this.label.textContent = text;
    if (b.getAttribute('aria-pressed') !== String(this.active)) {
      b.setAttribute('aria-pressed', this.active);
      b.title = this.active ? 'Take over (J)' : 'Self-drive to this destination (J)';
      b.setAttribute('aria-label', this.active ? 'Take over' : 'Self-drive');
    }
  }
  toggle() {
    if (this.active) return this.stop('You have control');
    if (!this.available) return;
    const g = this.gps;
    if (!g.goal) return g.A.map();
    this.drive.shots.end();
    this.drive.tesla.own?.doors.close();
    this.goal = g.goal;
    this.plan();
  }
  plan() {
    this.path = null;
    this.wait = 0;
    this.reason = 'Finding route';
    this.gps.route();
  }
  follow(way) {
    if (!this.active) return false;
    if (!way?.cuts?.length || way.len < .5) {
      this.stop('No driving route', 'Choose a nearby street or turn the car around.');
      return false;
    }
    const c = this.drive.body, path = new LanePath(way, this.drive), start = path.at(0);
    const end = path.at(path.len);
    if (Math.hypot(end.x - this.goal.x, end.z - this.goal.z) > 130) {
      this.stop('No street near the pin', 'Pick a destination closer to a road.');
      return false;
    }
    if (Math.hypot(c.x - start.x, c.z - start.z) > 7 || c.fx * start.dx + c.fz * start.dz < -.25) {
      this.stop('Face the route first', 'Move onto the road and try again.');
      return false;
    }
    this.path = path;
    this.m = this.scan = this.wait = 0;
    return true;
  }
  stop(title, detail = '') {
    if (!this.active) return;
    const planning = !this.path;
    this.path = this.goal = null;
    this.gps.turnNo++;
    if (title && planning) this.gps.route();
    if (title) this.drive.ui.toast(title, detail, '', 2400);
    this.show();
  }
  hands(dt, manual, climb) {
    if (!this.active) return manual;
    if (!this.available || this.gps.goal !== this.goal) { this.stop(); return manual; }
    if (manual.go || manual.brake || Math.abs(manual.steer) > .08 || manual.hold || manual.boost) {
      this.stop('You have control'); return manual;
    }
    const d = this.drive, car = d.body, path = this.path;
    if (!path) {
      if ((this.wait += dt) > 8) this.stop('No route yet', 'Try again from the map.');
      return pedals(car, 0, 0, climb);
    }
    const near = path.nearest(car, this.m);
    if (near.d > 7) { this.plan(); return pedals(car, 0, 0, climb); }
    this.m = near.m;
    const left = path.len - this.m;
    if (left < 2 && car.speed < .15) {
      this.gps.arrive(this.goal);
      return pedals(car, 0, 0, climb);
    }
    if ((this.scan -= dt) <= 0) {
      this.scan = .1;
      this.traffic = yieldToTraffic(d, path, this.m);
      this.obstacle = blocked(d, path, this.m);
    }
    const stop = stopLine(d, path, this.m), t = this.traffic;
    const limit = path.at(this.m).speed;
    let speed = limit, reason = left < 16 ? 'Arriving' : 'Self-driving';
    const slow = (room, label, lead = 0) => {
      const lag = .4 * Math.max(0, car.speed - lead);
      const target = Math.sqrt(Math.max(0, lead ** 2 + 2 * BRAKING * (room - lag)));
      if (target < speed) { speed = target; reason = label; }
    };
    slow(left - 1.1, 'Arriving');
    slow(stop.gap, stop.reason);
    const gate = stop.reason === 'Level crossing' && stop.gap < this.obstacle + 3;
    slow(this.obstacle - .7, gate ? stop.reason : 'Road blocked');
    if (t) slow(t.gap - 2 - Math.min(car.speed, t.speed) * 1.1, t.reason, t.speed);
    this.reason = reason;
    this.wait = car.speed < .2 && reason !== 'Level crossing' ? this.wait + dt : 0;
    if (this.wait > 70 || this.wait > 5 && reason === 'Road blocked') this.stop('Road blocked', 'Take over and move past the obstruction.');
    return pedals(car, speed, steerTo(car, path, this.m), climb);
  }
}
