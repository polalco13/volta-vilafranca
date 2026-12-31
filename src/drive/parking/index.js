import { BCN, SIDE, project } from '../../city.js';
import { bird } from '../../pigeon/bird.js';
import { POUND } from '../../places.js';
import { balance, charge } from '../../play/wallet.js';
import { hour } from '../../transit/clock.js';
import { Marks } from '../race/marks.js';
import { FEE, FINE, LASTS, TICKET, TOW, fined, inBay, inTheWay, paying } from './rules.js';

const METER = 7, ASKS = 25, SEEN = 60, REACH = 3;
const [CX, CZ] = BCN ? project(41.38702, 2.17005) : project(41.34624, 1.69836);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Parking {
  constructor(drive) {
    this.drive = drive;
    this.t = 0;
    this.was = null;
    this.parked = this.left = null;
    drive.foot.more.push({ key: k => k === 'use' && this.atPound && this.counter(), hint: () => this.atPound ? '<kbd class="tap">E</kbd> Car pound' : '' });
  }

  /** Her own car is in the pound, and she has no other. */
  get towed() { return !!this.drive.saved().pound && !this.drive.out && (!this.drive.on || !!this.drive.car); }
  /** On the pavement: { x, z, and the kerb beside it }. */
  get pound() {
    if (this.place) return this.place;
    const S = this.drive.streets, [x, z] = project(POUND[1], POUND[2]), g = S.nearest(x, z, 60, 5), side = (z - g.z) * g.dx - (x - g.x) * g.dz > 0 ? 1 : -1, k = side * (S.w[g.e] / 2 + 2), dir = S.one[g.e] || side === SIDE ? 1 : -1;
    return this.place = { x: g.x - g.dz * k, z: g.z + g.dx * k, yaw: Math.atan2(g.dx * dir, -g.dz * dir) };
  }
  get atPound() {
    const { foot } = this.drive;
    return this.towed && !this.drive.on && foot.active && !foot.away && !foot.busy && distance(foot.pos, this.pound) < REACH;
  }

  step(dt) {
    const D = this.drive, saved = D.saved(), now = D.on ? D.car || D.mine : null;
    this.t += dt;
    if (now !== this.was) {
      if (now) this.enter(now); else this.leave(this.was);
      this.was = now;
    }
    if (this.parked?.blue) this.meter();
    if (this.left && !globalThis.LDN?.vila?.story?.now /* a mission may need the car where it stands */) this.tow(dt);
    if (saved.pound && !this.towed) { delete saved.pound; D.save(); }
    if (saved.pound || this.signed) this.sign(dt);
  }

  /** The body of a car that stands in the street, or null if it is gone. */
  body(car) {
    const D = this.drive, own = car === D.mine, b = own ? D.out && car : D.traffic.loose.includes(car) && car.loose;
    return b && !b.damage?.dead ? b : null;
  }
  light(car) { return car !== this.drive.mine && this.drive.theft.motos.is(car); }
  leave(car) {
    const D = this.drive, S = D.streets, b = this.body(car);
    if (!b) return;
    const { x, z } = b, blue = !this.light(car) && [...D.cells.live.values()].some(c => c.blue?.some(bay => inBay(bay, x, z)));
    this.parked = { car, x, z, at: this.t, paid: 0, blue };
    if (blue) return;
    const g = Math.hypot(x - CX, z - CZ) < TOW.within && S.surface(x, z) === 0 && S.nearest(x, z, 12, 6);
    if (g && inTheWay(g.d, S.w[g.e])) this.left = { car, t: 0 };
  }
  enter(car) {
    const D = this.drive, p = this.parked;
    if (this.left?.car === car) this.left = null;
    if (p?.car !== car) return;
    this.parked = null;
    if (!fined({ blue: p.blue, hour: hour(), gone: this.t - p.at, paid: p.paid })) return;
    const taken = charge(D.saved(), FINE);
    D.save();
    D.sound.ping(233, .4, .06, 'square');
    D.ui.toast(`Parking fine: €${taken}`, 'Blue zone, no ticket.', taken < FINE ? `It is €${FINE}. That was all you had.` : '', 4000);
  }

  meter() {
    const D = this.drive, p = this.parked, F = D.foot, { ask } = F;
    const near = !D.on && this.t - p.at < ASKS && distance(F.pos, p) < METER && paying(hour());
    if (p.card && ask.now === p.card) { if (!near) ask.close(); return; }
    if (!near || p.asked || !F.active || F.away || F.busy || ask.open || D.busy()) return;
    p.asked = true;
    const has = balance(D.saved()), risk = `Without a ticket you could get a fine (€${FINE}).`;
    if (has < TICKET) return D.ui.toast('Blue zone', risk, `A ticket is €${TICKET}. You have €${has}.`, 5000);
    ask.show(p.card = { sudden: true, title: 'Blue zone', text: risk, options: [
      { text: 'Pay for a parking ticket', note: `€${TICKET} · ${LASTS / 60} minutes`, go: () => this.pay(p) },
      { text: 'No, thanks' },
    ] });
  }
  pay(p) {
    const D = this.drive;
    charge(D.saved(), TICKET);
    p.paid = this.t - p.at + LASTS;
    D.save();
    D.ui.toast('Ticket paid', 'You can leave the car for a while.', '', 3000);
  }

  tow(dt) {
    const D = this.drive, { left } = this, b = this.body(left.car), eye = bird.on ? bird.pos : D.bike.pos;
    if (!b) return void (this.left = null);
    if (distance(b, eye) <= TOW.far || (left.t += dt) <= TOW.after || !D.traffic.unseen(b, eye)) return;
    this.left = null;
    if (this.parked?.car === left.car) this.parked = null;
    if (left.car !== D.mine) {
      const T = D.traffic, v = left.car;
      T.types[v.t].n--; T.loose.splice(T.loose.indexOf(v), 1); v.loose = null; v.gone = 1;
      return D.ui.toast(`The council tow truck took the ${this.light(v) ? 'motorbike' : 'car'} you left in the middle of the street.`, '', '', 5000);
    }
    D.out = false;
    D.tesla.own?.doors.close();
    D.tesla.root.position.y = -80;
    D.saved().pound = 1;
    D.save();
    D.ui.toast('Your car has been towed', `Get it back at the pound (€${FEE}).`, 'It is marked on the map.', 5000);
  }
  /** Something asks for her car while it is in the pound: N, a charging point, a race. */
  refuse() {
    const D = this.drive, G = D.gps(), { x, z } = this.pound, free = !!G && !G.goal;
    if (free) G.set({ x, z, name: POUND[0], id: 'pound' });
    D.ui.toast('Your car is at the pound', `Get it back there (€${FEE}, or what you have).`, free ? 'The way there is on your map.' : 'It is marked on the map.', 4000);
  }
  counter() {
    const { foot, saved } = this.drive, has = balance(saved()), due = Math.min(FEE, has);
    foot.ask.show({
      title: 'Car pound',
      text: `You have 1 car here.${due === FEE ? '' : due ? ` The fee is €${FEE}. What you have will do.` : ` The fee is €${FEE}. You have nothing, so this one is free.`}`,
      options: [{ text: 'Get your car back', note: `€${due}`, go: () => this.release() }, { text: 'Not now' }],
    });
    return true;
  }
  /** Out of the pound and to the kerb beside it. She pays what she has, up to the fee, so that nobody is left without a car. */
  release() {
    const D = this.drive, { x, z, yaw } = this.pound, g = D.tesla && D.spot(x, z, yaw, true);
    if (!g) return D.ui.toast('The car could not load', 'Check your connection and reload the game.', '', 3200);
    const taken = charge(D.saved(), FEE), G = D.gps();
    delete D.saved().pound;
    D.save();
    D.mine.place(g.x, g.z, g.yaw);
    D.tesla.park(D.mine);
    D.out = true;
    D.wrecked = false;
    if (G?.goal?.id === 'pound') G.clear();
    D.sound.chime();
    D.ui.toast('Car recovered', 'It’s waiting for you at the kerb.', taken ? `€${taken} paid.` : '', 4000);
  }
  /** On both maps and in the street, only while her car is there. */
  sign(dt) {
    const D = this.drive, { towed } = this, B = D.gps()?.blips;
    this.signed = towed;
    if (B && !!B.get('pound') !== towed) {
      if (towed) B.add({ id: 'pound', x: this.pound.x, z: this.pound.z, icon: 'pound', label: POUND[0], edge: true, data: { text: `Your car is here. It costs €${FEE} to get it back, or what you have.` } });
      else B.remove('pound');
    }
    const near = towed && distance(D.bike.pos, this.pound) < SEEN;
    if (!near && !this.lit) return;
    if (near) D.tesla?.equip(D.prepare);
    this.lit = near;
    this.ring ??= new Marks(D.scene, D.streets, 0xff9a1f);
    this.ring.update(dt, D.bike.pos, near ? [{ ...this.pound, size: .3 }] : []);
    if (near) this.ring.starts[0].position.y = D.streets.height(this.pound.x, this.pound.z);
  }
}
