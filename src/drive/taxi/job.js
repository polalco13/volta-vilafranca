import { Marks } from '../race/marks.js';

/** What fares by car (./index.js) and deliveries by motorbike (../delivery/index.js) share: one key and one button, a list of offers, and a ring in the road to stop in. */
export class Job {
  constructor(drive) {
    this.drive = drive;
    this.on = false;
    this.batch = 0;
  }

  /** At the wheel, and nothing else going on. */
  get free() {
    const d = this.drive;
    return d.on && !d.races.state && !d.races.dare.now && !d.chase.state && !d.selfDrive.active && !d.body.damage?.dead && !d.leaving;
  }

  toggle() {
    if (this.on) return this.close();
    if (!this.available || this.drive.busy() || this.drive.mode() !== 'ride') return;
    this.on = true;
    this.panel.show(true);
    this.find();
  }

  async find() {
    this.offers = null;
    this.panel.requests(null);
    const batch = ++this.batch;
    const offers = await this.quote(batch - 1).catch(() => []);
    if (!this.on || this.batch !== batch) return;
    this.offers = offers;
    this.panel.requests(offers);
  }

  key(code) {
    if (code === 'KeyI' && (this.on || this.available)) this.toggle();
    else if (this.on && this.drive.on && /^Digit[123]$/.test(code)) this.press(Number(code.at(-1)));
    else return false;
    return true;
  }

  /** The next place to stop at, on the map and in the road. */
  aim(stop) {
    const gps = this.drive.gps();
    gps.set({ ...stop, kind: 'taxi' });
    this.goal = gps.goal;
    this.near = false;
    this.still = 0;
    this.drive.sound.ping(880, .22, .06, 'triangle');
  }

  /** Somebody else has set or forgotten the goal. */
  get lost() {
    return !!this.goal && this.drive.gps().goal !== this.goal;
  }

  ring(dt, places, eye = this.drive.body) {
    this.marks ??= new Marks(this.drive.scene, this.drive.streets, 0x2996ff);
    this.marks.update(dt, eye, places);
  }

  /** Has the driver stood in the ring for a moment? */
  stopped(dt, distance, radius = 8) {
    this.near = distance < 28;
    this.still = distance <= radius && this.drive.body.speed < .6 ? this.still + dt : 0;
    return this.still >= .6;
  }

  removePerson() {
    if (this.waiting) this.waiting.gone = 1;
    this.waiting = null;
  }

  clear() {
    this.removePerson();
    const gps = this.drive.gps();
    if (this.goal && this.goal === gps.goal) gps.clear();
    if (this.marks) this.ring(0, []);
    this.goal = null;
  }
}
