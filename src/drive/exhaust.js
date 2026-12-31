import { AT } from './gauge.js';
import { Band, BLOCK, Slide, clamp, ease, sine, soft } from './dsp.js';

const ENGINES = {
  1: { firing: [1], bass: 142, pipe: 610, order: 1, growl: .12, edge: .82 }, // a scooter
  2: { firing: [1.27, .75], bass: 112, pipe: 540, order: 1, growl: .3, edge: 1.1 }, // a motorbike
  3: { firing: [1.23, .79, .98], bass: 105, pipe: 465, order: 2, growl: .29, edge: .84 },
  4: { firing: [1.13, .87, 1.08, .92], bass: 118, pipe: 515, order: 2, growl: .2, edge: .95 },
  5: { firing: [1.26, .8, 1.21, .71, 1.02], bass: 110, pipe: 580, order: 3, growl: .37, edge: 1.08 },
  6: { firing: [1.08, .95, 1.04, .91, 1.05, .97], bass: 97, pipe: 490, order: 3, growl: .41, edge: 1 },
  flat: { firing: [1.14, .86, 1.11, .89, 1.18, .82, 1.08, .92], bass: 105, pipe: 624, order: 4, growl: .29, edge: 1.18 },
  8: { firing: [1.43, .58, 1.35, 1.46, .62, 1.38, .56, .62], bass: 79, pipe: 342, order: 3, growl: .52, edge: .88 },
  12: { firing: [1.16, .86, 1.12, .81, 1.19, .88, 1.15, .84, 1.18, .8, 1.13, .88], bass: 126, pipe: 790, order: 6, growl: .5, edge: 1.24 },
};

export class Exhaust {
  constructor(rate) {
    this.rate = rate;
    this.step = new Slide(rate, .024);
    this.level = new Slide(rate, .013);
    this.air = new Slide(rate, .018);
    this.bass = new Band(rate, 100, 1.1);
    this.pipe = new Band(rate, 440, 1.5);
    this.intake = new Band(rate, 900, .85);
    this.rumble = new Band(rate, 125, .8);
    this.out = new Band(rate, 1500, .66);
    this.hiss = new Band(rate, 2500, 1.4);
    this.spool = new Slide(rate, .05);
    this.vent = new Slide(rate, .012);
    this.thumpDecay = Math.exp(-1 / (rate * .046));
    this.dc = 1 - Math.exp(-2 * Math.PI * 28 / rate);
    this.phase = this.mean = this.whistle = this.strike = this.thump = 0;
    this.fire = 1;
  }

  plan(q, cab, near, jitter) {
    const model = ENGINES[q[AT.flatPlane] ? 'flat' : q[AT.cylinders]] || ENGINES[4], rpm = q[AT.rpm], throttle = q[AT.throttle];
    const spin = clamp(rpm / q[AT.red], 0, 1), load = q[AT.load], shift = q[AT.shift] > 0, down = q[AT.down];
    const step = rpm * model.firing.length / (120 * this.rate);
    if (model !== this.model) {
      this.model = model;
      this.bass.tune(model.bass); this.pipe.tune(model.pipe);
      this.phase = this.boost = this.thump = this.release = 0;
      this.vent.v = this.vent.at = this.spool.v = this.spool.at = 0;
      this.step.v = this.step.at = step;
      this.pedal = throttle;
      this.shift = shift;
    }
    this.pedal += (throttle - this.pedal) * near(.15);
    const tip = Math.max(0, throttle - this.pedal), lift = Math.max(0, this.pedal - throttle);
    if (this.shift && !shift) {
      this.strike = 0;
      this.thump = .04 + .095 * this.pedal + .03 * spin;
    }
    const blip = shift && down ? ease(0, .075, q[AT.shift]) : 0;
    const work = shift ? blip * .65 : load, open = Math.min(1, work + tip * .7);
    const cut = shift && !down ? .24 : 1;
    this.overrun = lift * ease(.29, .72, spin);
    this.scatter = .052 + .08 * (1 - spin) + .25 * q[AT.wear];
    this.step.to(step * (1 + jitter * (.002 + .009 * (1 - spin) ** 3 + .008 * q[AT.wear])));
    this.level.to((.032 + .061 * spin + work * (.133 + .095 * spin) + .038 * tip + .044 * this.overrun) * cut * (1 - .16 * cab));
    this.air.to((.12 + .48 * open + .25 * tip + .27 * this.overrun) * model.edge * (1 - .4 * cab));
    this.intake.tune(470 + (980 * spin + 370 * open) * model.edge);
    this.out.tune((760 + spin * 1320 + open * 2250) * model.edge * (1 - .55 * cab));
    this.turbo = q[AT.turbo];
    if (this.turbo) {
      const dump = shift && !this.shift && !down ? .72 : lift;
      this.release = Math.max(this.release * Math.exp(-BLOCK / this.rate / .115), this.boost * dump);
      this.boost += (q[AT.boost] - this.boost) * near(.09);
      this.spool.to(this.boost * open * .019 * (1 - .55 * cab));
      this.turbine = (1160 + 1810 * this.boost + 520 * spin + jitter * 18) / this.rate;
      this.hiss.tune(1270 + 1750 * this.boost + 650 * this.release);
      this.vent.to((.015 * this.boost * open + .063 * this.release) * this.hiss.even * (1 - .65 * cab));
    }
    this.shift = shift;
  }

  next(a, b) {
    const { firing, order, growl } = this.model, n = firing.length;
    const last = this.phase | 0;
    this.phase += this.step.next();
    if (this.phase >= n) this.phase -= n;
    const cylinder = this.phase | 0;
    if (last !== cylinder) {
      this.fire = firing[cylinder] * (1 + a * this.scatter);
      if (b > 1 - .15 * this.overrun) this.fire *= 2.4;
    }
    const puff = .5 - .5 * sine(this.phase + .25), pulse = puff * puff * puff * puff;
    const open = this.air.next(), burst = pulse * pulse * pulse * pulse;
    const body = (2 * pulse - .55) * (1 + this.rumble.mid(b) * 2.6) + growl * sine(this.phase / n * order + .12);
    const bark = (burst - .5 * pulse) * this.fire * open;
    const air = this.intake.mid(a) * open * (.5 + pulse * 2.7);
    const pipe = this.pipe.mid(body + 2.5 * bark);
    const pressure = soft(body + 2 * pulse * (this.fire - 1) + this.bass.mid(body) * .68 + pipe * .6 + air);
    this.mean += (pressure - this.mean) * this.dc;
    let x = this.out.low(pressure - this.mean + air * .8 + bark * 1.1) * this.level.next();
    if (this.thump > 1e-5) {
      this.strike += (54 + 350 * this.thump) / this.rate;
      this.thump *= this.thumpDecay;
      x += this.thump * (sine(this.strike) + .32 * sine(2.7 * this.strike));
    }
    if (this.turbo) {
      this.whistle += this.turbine * (1 + .025 * a);
      if (this.whistle >= 1) this.whistle--;
      x += sine(this.whistle) * this.spool.next() + this.hiss.mid(b) * this.vent.next();
    }
    return x;
  }
}
