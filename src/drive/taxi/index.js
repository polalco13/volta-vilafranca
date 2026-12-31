import { Job } from './job.js';
import { earn } from '../../play/wallet.js';
import { Cabin } from './passengers.js';
import { requests, waitingPassenger } from './requests.js';
import { TaxiPanel } from './panel.js';

export class Taxi extends Job {
  constructor(drive) {
    super(drive);
    this.panel = new TaxiPanel(this);
  }

  get stats() {
    return this.drive.saved().taxi ??= { trips: 0, stars: 0, money: 0 };
  }

  get available() {
    return this.free && !this.drive.body.light;
  }

  quote(batch) {
    this.trip = null;
    return requests(this.drive, batch);
  }

  press(n) {
    if (!this.on) return;
    if (!this.goal) {
      if (n === 1 && (this.trip || this.offers?.length === 0)) this.find();
      else if (this.offers?.[n - 1]) this.accept(this.offers[n - 1]);
      return;
    }
    if (!this.cabin) return;
    if (n === 1) {
      const radio = this.drive.radio;
      if (radio.on) radio.power();
      else {
        if (!radio.volume) radio.setVolume(.5);
        radio.tune(radio.station?.music ? radio.fm : 88.5);
        radio.save();
      }
    }
    if (n === 2) this.cabin.air = !this.cabin.air;
    if (n === 3) this.cabin.talk();
    this.panel.update();
  }

  accept(trip) {
    this.trip = trip;
    this.left = trip.target;
    this.reason = '';
    this.aim(trip.pickup);
    this.panel.start();
  }

  get rating() {
    return this.reason ? 1 : this.cabin?.stars(this.drive.radio) ?? 0;
  }

  struck(blow) {
    if (this.goal && blow > 2.2) this.reason = 'Crash';
  }

  step(dt) {
    const d = this.drive, available = this.available;
    this.panel.offer(available);
    if (!this.on) return;
    if (!available || this.lost) return this.close();
    if (!this.goal || dt <= 0) return;
    const c = d.body, distance = Math.hypot(c.x - this.goal.x, c.z - this.goal.z);
    this.left -= dt;
    if (this.left < 0 && !this.reason) this.reason = 'Late';
    this.ring(dt, [this.goal]);
    if (this.cabin) this.cabin.step(dt, c.speed);
    else if (distance < 70 && (!this.waiting || this.waiting.gone)) this.waiting = waitingPassenger(d, this.trip.pickup, this.trip.passenger.model);
    if (this.stopped(dt, distance)) {
      if (this.cabin) return this.finish();
      this.removePerson();
      this.cabin = new Cabin(this.trip.passenger);
      this.aim(this.trip.drop);
      this.panel.board();
    }
    this.panel.update();
  }

  record(rating, paid) {
    const stats = this.stats;
    stats.trips++;
    stats.stars += rating;
    stats.money += paid;
    earn(paid, 'Taxi fare');
    this.drive.save();
  }

  finish() {
    const rating = this.rating, paid = this.trip.fare + Math.max(0, rating - 3);
    const review = this.reason === 'Crash' ? 'You crashed. One star.' : this.reason ? 'We got here too late.' :
      rating === 5 ? this.trip.passenger.thanks : this.cabin.pace < 0 ? 'Too fast for me.' : rating < 4 ? 'Not quite the ride I asked for.' : 'Thanks for the lift.';
    this.record(rating, paid);
    this.clear();
    this.panel.receipt(rating, paid, review);
    this.drive.sound.ping(rating === 1 ? 330 : 1047, .45, .08, 'triangle');
  }

  clear() {
    super.clear();
    this.cabin = null;
  }

  close() {
    if (!this.on) return;
    if (this.goal && (this.cabin || this.reason)) {
      this.record(1, 0);
      this.drive.ui.toast('Taxi trip ended · ★☆☆☆☆', 'Passenger not delivered', '', 2400);
    }
    this.clear();
    this.on = false;
    this.panel.show(false);
  }
}
