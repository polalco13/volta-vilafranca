// Several people in one Barcelona. Each browser keeps its own city; only where the riders are and what they do goes over the net (wire.js), through a room for each patch of the city (rooms.js, deploy/room.js), and is made smooth again on arrival (track.js). Loaded after the start, and only where the host says that it has rooms (deploy/stamp.mjs): anywhere else the game is played alone and nobody is told.
import { Starts } from './starts.js';
import { Rooms } from './rooms.js'; import { RATE, FLAGS, CAR_FLAGS } from './wire.js'; import { me } from './me.js'; import { on } from '../play/bus.js';

/** `room/` beside the page itself, whatever its address. */
const address = patch => { const u = new URL(`./room/${patch}`, document.baseURI); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; u.search = u.hash = ''; return u.href; };

export class Together {
  drawers = new Map();
  figures = [];

  /** G: window.LDN of src/main.js; below(): what of the metro there is */
  constructor(G) {
    this.G = G; this.deed = ''; this.count = 0; this.away = null; this.rang = undefined;
    this.rooms = new Rooms({ url: address, rider: () => me });
    this.starts = new Starts(G, this.rooms);
    for (const what of ['finger', 'trick']) on(what, () => this.does(what)); on('air', () => this.does('hop')); on('inside', e => { this.away = e.on ? 'inside' : null; }); on('interview', e => {
      this.away = e.on ? 'inside' : null;
      if (!e.on && G.foot?.active) this.arrive();
    });
    addEventListener('me', () => { clearTimeout(this.soon); this.soon = setTimeout(() => this.rooms.changed(), 400); }); this.clock = setInterval(() => this.tell(), 1000 / RATE); addEventListener('pagehide', () => this.rooms.leave());
  }
  does(what) { this.deed = what; this.count = this.count + 1 & 31; }
  arrive() { this.starts.enter(); this.tell(); }
  tell() {
    const waiting = this.starts.waiting(), s = this.self();
    if (s) this.rooms.tell(s, waiting); this.rooms.escort(!waiting && this.G.drive?.chase?.convoy() || []);
  }
  /** Where the rider of this page is, as put() of wire.js wants it. Heights are those of the flat town, like all heights in the game. */
  self() {
    const { bike, foot, pigeon, below, mode } = this.G, H = bike.hero, rang = H?.ring; if (rang !== this.rang) { if (this.rang !== undefined || rang) this.does('bell'); this.rang = rang; }
    const paused = mode === 'pause' || mode === 'aloft' || mode === 'photo';
    const base = { lean: 0, steer: 0, pitch: 0, crank: 0, flags: 0, deed: this.deed, count: this.count };
    if (pigeon?.on) return { ...base, x: pigeon.at.x, y: pigeon.at.y, z: pigeon.at.z, yaw: pigeon.bird.yaw, v: paused ? 0 : pigeon.pace, way: 'wing' };
    const { x, z } = bike.pos; if (this.away || below?.on || foot?.away && !foot.car?.seen) return { ...base, x, y: 0, z, yaw: bike.yaw, v: 0, way: this.away || 'below' };
    const { drive } = this.G; if (drive?.on) { const c = drive.body; return { ...base, x, y: 0, z, yaw: c.yaw, v: paused ? 0 : c.v, steer: c.steer, way: 'car', car: drive.appearance, wrecked: !!c.damage?.dead, flags: (drive.brake ? CAR_FLAGS.brake : 0) | (drive.lit > 0 ? CAR_FLAGS.flash : 0) | (c.held > .5 && c.speed > 3 ? CAR_FLAGS.slide : 0) }; }
    if (foot?.active) return { ...base, x, y: foot.y - foot.lift, z, yaw: foot.yaw, v: paused ? 0 : foot.v, crank: foot.far * Math.PI * 2, way: 'foot', flags: (foot.air ? FLAGS.air : 0) | (foot.act?.name === 'sit' ? FLAGS.sit : 0) | (foot.v > 4 ? FLAGS.run : 0) };
    return { ...base, x, y: bike.y, z, yaw: bike.yaw, v: paused ? 0 : bike.v, lean: bike.lean, steer: bike.steer, pitch: bike.root.rotation.x, crank: bike.crank, way: 'bike', flags: (bike.air > 0 ? FLAGS.air : 0) | (bike.effort > .3 ? FLAGS.pedal : 0) | (bike.root.rotation.x > .15 ? FLAGS.wheel : 0) | (bike.walk ? FLAGS.push : 0) };
  }
  /** Draws the smoothed group for one way each frame, including an empty group when it leaves. */
  register(way, draw) {
    this.drawers.get(way)?.draw([], 0, this.G.traffic.riders);
    const group = { draw, items: [] };
    this.drawers.set(way, group);
    return () => {
      if (this.drawers.get(way) !== group) return;
      this.drawers.delete(way);
      draw([], 0, this.G.traffic.riders);
    };
  }
  step(dt) {
    if (!this.rooms.people.size && !this.list?.length) return;
    const all = this.see(this.list ??= []), street = this.G.traffic.riders;
    street.length = 1;
    this.figures.length = 0;
    for (const group of this.drawers.values()) group.items.length = 0;
    if (!this.away && !this.G.below?.on) for (const sample of all) {
      const group = this.drawers.get(sample.way);
      if (group) group.items.push(sample);
      else if (sample.way === 'bike' || sample.way === 'foot' || sample.way === 'wing') this.figures.push(sample);
    }
    if (this.riders) {
      this.riders.step(this.figures, dt);
      street.push(...this.riders.street);
    } else if (this.figures.length && !this.loading && !(this.retry > performance.now())) {
      this.loading = import('./riders.js').then(m => m.Riders.load(this.G)).then(r => this.riders = r)
        .catch(() => this.retry = performance.now() + 15000).finally(() => this.loading = null);
    }
    const police = this.drawers.get('police'); if (police && !this.away && !this.G.below?.on) police.items.push(...this.rooms.escorts(this.chased ??= []));
    for (const group of this.drawers.values()) group.draw(group.items, dt, street);
  }
  /** Everybody else to be seen now: see() of rooms.js. */
  see(out) { return this.rooms.see(out); }
}
export function start(G) {
  G.together = new Together(G);
  G.drive?.meet(G);
  G.together.arrive();
  return G.together;
}
