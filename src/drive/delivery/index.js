import { Job } from '../taxi/job.js';
import { DeliveryPanel } from './panel.js';
import { earn } from '../../play/wallet.js';

/** Metres and seconds she may be off the motorbike before the round goes to somebody else. */
const ASTRAY = 60, PATIENCE = 60;
/** Metres per second the kitchen reckons with, and what it adds for each stop. */
const PACE = 8.5, GRACE = 20;
/** Seconds that a late pickup can cost the first delivery. */
const COUNTER = 30;
/** From this blow on the food moves; the euros of a tip at most, and the part of the time that is worth all of it. */
const BUMP = 1.6, TIP = 4, QUICK = .5;

/** "Repartiment exprés": food by motorbike, the sibling of the taxi (../taxi/index.js): one kitchen, three addresses in the order she likes, and a load that minds how she rides. */
export class Delivery extends Job {
  constructor(drive) {
    super(drive);
    this.panel = new DeliveryPanel(this);
    drive.foot.more.push({ key: k => k === 'drop' && this.on && (this.close(), true) });
  }

  get stats() {
    return this.drive.saved().delivery ??= { rounds: 0, drops: 0, money: 0, best: 0 };
  }

  get available() {
    return this.free && !!this.drive.car && this.drive.body.light;
  }

  /** The rounds, the box and the handing over load with the first list of orders. */
  async quote() {
    this.round = null;
    const [{ rounds }, box, hand, words] = await (this.parts ??= Promise.all([import('./rounds.js'), import('./box.js'), import('./hand.js'), import('./clients.js')]).catch(e => { this.parts = null; throw e; }));
    Object.assign(this, { Box: box.Box, handOver: hand.handOver, person: hand.person });
    this.panel.words = words;
    return rounds(this.drive);
  }

  press(n) {
    if (!this.on || this.hand) return;
    if (this.goal) {
      const p = this.fetched && this.round.drops[n - 1];
      if (p && !p.done && p !== this.stop) this.head(p);
    } else if (this.round || !this.offers?.length) {
      if (n === 1 && this.offers) this.find();
    } else if (this.offers[n - 1]) this.accept(this.offers[n - 1]);
  }

  accept(round) {
    this.round = round;
    this.open = [round.pickup];
    this.bike = this.drive.car;
    this.fetched = false;
    this.load = 1;
    this.paid = this.knocks = this.time = this.away = 0;
    this.from = null;
    this.box?.dispose();
    this.box = new this.Box(this.bike.look, this.drive);
    this.panel.start();
    this.head(round.pickup);
  }

  /** Off to the kitchen or to one of the addresses. */
  head(stop) {
    this.removePerson();
    this.stop = stop;
    this.aim(stop);
    this.panel.head();
  }

  /** Seconds left for the stop she heads for. Changing her mind does not give any back. */
  get left() {
    return this.allowed(this.stop) - this.time;
  }
  allowed(stop) {
    const { legs, drops, way } = this.round, from = this.from ? drops.indexOf(this.from) : 3;
    return Math.ceil(((this.fetched ? legs[from][drops.indexOf(stop)] : way) / PACE + GRACE) / 5) * 5;
  }

  /** Every hard contact of the motorbike; one that throws her off takes about half of the food with it. */
  struck(blow) {
    if (!this.fetched || !this.goal || blow < BUMP || this.sore > 0) return;
    this.sore = .7;
    this.load = Math.max(0, this.load - Math.min(.5, .04 + (blow - BUMP) * .05));
    this.knocks++;
    this.panel.ouch();
  }

  step(dt) {
    const d = this.drive;
    this.panel.offer(this.available);
    if (!this.on) return;
    if (!this.goal) return void (this.available || this.close());
    if (this.lost) return this.close();
    if (d.chase.state) return this.close('The police are not on the list', 'The orders go to somebody quieter.');
    if (d.races.state || d.races.dare.now) return this.close('One thing at a time', 'Soup does not race.');
    if (this.bike.gone || this.bike.loose?.damage?.dead) return this.close('Well done, all of it', 'The orders went with the motorbike.');
    if (dt <= 0) return;
    this.sore = Math.max(0, (this.sore || 0) - dt);
    this.box.step(dt);
    if (d.on && d.car !== this.bike) return this.close('Wrong vehicle', 'The box is on the other one.');
    const at = d.on ? d.body : d.bike.pos, { stop } = this, distance = Math.hypot(at.x - stop.x, at.z - stop.z);
    this.ring(dt, this.open, at);
    if (this.hand) {
      if (d.on && d.body.speed < 1.5) return this.hand.step(dt);
      this.hand.stop();
      this.hand = null;
    }
    this.time += dt;
    if (!d.on) {
      this.away += dt;
      this.still = 0;
      if (this.away > PATIENCE || Math.hypot(at.x - this.bike.x, at.z - this.bike.z) > ASTRAY) return this.close('No bike, no delivery', 'Somebody else took the round.');
    } else {
      this.away = 0;
      // any open address will do, not only the one the map shows
      const here = this.open.find(p => p !== stop && Math.hypot(at.x - p.x, at.z - p.z) < 5);
      if (here && d.body.speed < 1) return this.head(here);
      if (distance < 80 && (!this.waiting || this.waiting.gone)) this.waiting = this.person(d, stop, this.fetched);
      if (this.stopped(dt, distance, 5)) this.hand = this.handOver(this, () => this.done());
    }
    this.panel.update();
  }

  /** The bag has changed hands. */
  done() {
    const { round, stop } = this, d = this.drive;
    this.hand = this.waiting = null;
    if (this.fetched) {
      const late = this.left < 0, tip = late ? 0 : Math.round(TIP * this.load * Math.min(1, this.left / this.allowed(stop) / QUICK));
      stop.paid = Math.round(stop.fee * this.load * (late ? .5 : 1)) + tip;
      stop.said = this.load < .75 ? stop.client.spoilt : late ? stop.client.late : stop.client.thanks;
      stop.done = true;
      this.open = this.open.filter(p => p !== stop);
      this.paid += stop.paid;
      const S = this.stats;
      S.drops++;
      S.money += stop.paid;
      earn(stop.paid, 'Food delivered');
      this.from = stop;
      if (!this.open.length) return this.finish();
      d.save();
      this.panel.said = `${stop.client.name}: “${stop.said}” +€${stop.paid}`;
      this.time = 0;
    } else {
      // what has stood on the counter for a while goes cold sooner
      this.time = Math.min(COUNTER, Math.max(0, -this.left));
      this.fetched = true;
      this.open = round.drops.slice();
    }
    // the nearest one first, until she says otherwise
    const from = this.from ? round.drops.indexOf(this.from) : 3;
    this.head(this.open.sort((a, b) => round.legs[from][round.drops.indexOf(a)] - round.legs[from][round.drops.indexOf(b)])[0]);
  }

  finish() {
    const S = this.stats, record = this.paid > S.best;
    S.rounds++;
    if (record) S.best = this.paid;
    this.drive.save();
    this.clear();
    this.panel.receipt(this.paid, record && S.rounds > 1);
    this.drive.sound.ping(1047, .45, .08, 'triangle');
  }

  clear() {
    this.hand?.stop();
    this.hand = null;
    super.clear();
    this.box?.dispose();
    this.box = null;
  }

  /** title, line: why, when it was not her own wish. */
  close(title, line) {
    if (!this.on) return;
    if (this.goal) this.drive.ui.toast(title ?? 'Round dropped', line ?? (this.fetched ? 'Somebody in the kitchen sighs.' : 'The kitchen finds another rider.'), this.paid ? `€${this.paid} for what arrived.` : '', 3200);
    this.clear();
    this.on = false;
    this.panel.show(false);
  }
}
