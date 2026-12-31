// Mercè at her counter and the talk with her. What is said and what follows from it lies in talk.js, the money in homes.js; here the camera turns to her or to the table, and the answers are carried out.
import { damp } from '../data.js';
import { H } from '../land.js';
import { buy, homeOf, record } from './homes.js';
import { balance } from '../play/wallet.js';
import { shotOf } from './maquette.js';
import { AGENT, toOffice, toWorld } from './site.js';
import * as T from './talk.js';
import { project } from '../city.js';

/** Metres of width and height that have to be seen of her, of a home and of the whole table. */
const PERSON = [0.95, 0.98], HOUSE = [1.7, 1.05], TABLE = [3.6, 2.2], EYES = 1.56, FOV = 40, AWAY = 25;

export class Visit {
  constructor(own) { this.own = own; this.G = own.G; this.foot = own.foot; this.told = []; this.met = this.greeted = false; this.away = AWAY; }
  get saved() { return this.G.play.saved; }
  get base() { return this.own.floors.fy; }
  world() { const r = record(this.saved); return { owned: r.owned, visits: r.visits, told: this.told, met: this.met, greeted: this.greeted, hour: this.hour, balance: balance(this.saved) }; }
  get hour() { return this.G.play.day.hour; }
  toast(line) { this.G.ui.toast(T.AGENT, line, '', 3600); }

  /** The street lends her body, as in every shop: here the one in a suit. She goes back when nobody is near any more. */
  staff(near) {
    if (this.her) { // behind a counter nobody steps aside; and she looks at whoever has come in
      const p = this.her, { people } = this.G.traffic, [x, z, yaw] = p.home; Object.assign(p, { x, z, dg: 0, heed: -1, stop: this.own.on ? people.t + 1 : 0 }); p.yaw = damp(p.yaw, yaw - (this.state ? 0.2 : 0), 4, 1 / 60);
    }
    const { people } = this.G.traffic; if (this.her && (this.her.gone || !people.lent && !people.p.includes(this.her))) this.her = null;
    if (!near) return this.leave(); if (this.her || !people.crowd || people.lent || people.free.length <= 20) return;
    const [x, z] = toWorld(AGENT.u, AGENT.w), yaw = Math.PI + this.own.floors.fa, p = people.make({ id: 'office_woman', x, z, y: this.base - H(x, z), deck: this.base - H(x, z), yaw, mode: 'stand', how: 'inside', home: [x, z, yaw], style: 1, pal: 0, scale: 0.985, wide: 1 });
    if (!p) return; p.has = []; p.L = p.R = p.s0.L = p.s0.R = null; p.spectator = true; this.her = p;
  }
  leave() { const { people } = this.G.traffic, i = this.her ? people.p.indexOf(this.her) : -1; if (i >= 0) { const [p] = people.p.splice(i, 1); p.gone = true; people.free.push(p.row); } this.her = null; }

  /** She calls out when somebody comes in, but not again to one who only stepped out for a moment. */
  enter(dt, inside) {
    if (inside && this.away >= AWAY) { this.toast(T.welcome(this.world())); this.greeted = true; this.G.sound.ping(1175, 0.5, 0.04); this.G.sound.ping(1568, 0.7, 0.035, 'sine', 0.1); }
    this.away = inside ? 0 : this.away + dt; if (this.away > AWAY) this.greeted = false;
  }
  /** Before the counter. */
  get near() { const f = this.foot; if (this.state || !this.own.on || f.sat || f.act || f.air || f.shot || f.ask.open || !this.her) return false; const [u, w] = toOffice(f.pos.x, f.pos.z); return Math.abs(u) < 2.9 && w > 7.9 && w < 10.42; }
  get hint() { return this.near ? `<kbd class="tap">E</kbd> Talk to ${T.AGENT}` : ''; }

  start() {
    const f = this.foot, w = this.world(), done = T.begin(w), [x, z] = toWorld(0, 9.15); f.v = 0; f.glide(); f.pos.set(x, 0, z); f.yaw = this.own.floors.fa; this.G.walk.head = f.yaw; this.G.bike.look = this.G.bike.camPitch = 0;
    this.what = ''; this.go(done, w); if (done.home && w.visits[done.home] === 'done') this.told.push(done.home); this.met = true; return true;
  }
  go(state, w = this.world()) {
    const slim = innerWidth < 640 && innerHeight > innerWidth, p = T.page(state, w), look = p.table ? `table ${state.home ?? ''}` : 'her'; this.state = state;
    this.foot.ask.show({ chat: true, who: p.title === T.OFFICE ? T.AGENT : `${T.AGENT} · ${T.OFFICE}`, title: p.title, text: p.text, small: slim ? '' : p.small, rows: slim ? p.rows?.slice(-1) : p.rows, /* on a phone held upright all the answers are to be seen without scrolling */ sum: p.sum, options: p.options.map(o => ({ text: o.text, note: o.note, quit: o.quit, go: () => this.pick(o) })) });
    if (look !== this.look) this.foot.glide(); this.look = look; this.film(p.table, state.home); this.own.rooms?.table.choose(p.table ? state.home : null);
  }
  pick(o) {
    if (o.quit) return this.end(true);
    const { act, to } = o, id = this.state.home, h = homeOf(id);
    if (act === 'buy') { const result = buy(this.saved, id, () => this.G.ui.save()); if (result === 'ok') { this.what = 'buy'; this.own.rooms?.sold(this.saved.homes.owned); this.good(); } else this.bad(); return this.go({ at: result === 'ok' ? 'keys' : result === 'money' ? 'short' : 'home', home: id }); }
    if (act) {
      const [x, z] = project(...h.at); this.G.gps?.set({ x, z, name: h.name }); this.good();
      if (act === 'visit') { record(this.saved).visits[id] = 'asked'; this.told = this.told.filter(t => t !== id); this.what ||= 'visit'; this.G.ui.save(); }
    } else if (to.at === 'short') this.bad();
    this.go(to);
  }
  good() { this.G.sound.ping(880, 0.35, 0.05); this.G.sound.ping(1320, 0.5, 0.045, 'sine', 0.09); }
  bad() { this.G.sound.ping(196, 0.3, 0.05, 'triangle'); }
  end(bye) { if (!this.state) return; const f = this.foot; if (bye) this.toast(T.parting(this.what, this.hour)); this.state = this.look = null; this.own.rooms?.table.choose(null); if (f.ask.open) f.ask.close(); if (f.shot === this.shot) { f.glide(); f.shot = null; } this.shot = null; this.G.bike.camYaw = f.yaw; }

  /** The camera, turned a little aside so that the card does not lie over what is shown: beside it on a wide screen, below it on a phone held upright. */
  film(table, home) {
    const f = this.foot, box = f.ask.card.getBoundingClientRect(), W = innerWidth, V = innerHeight, side = box.width < W * 0.6, free = side ? [box.left / W, 1] : [1, Math.max(0.35, box.top / V)], sx = side ? -(1 - free[0]) : 0, sy = side ? 0 : 1 - free[1];
    const fov = table && !home && !side ? 62 : FOV, tall = Math.tan(fov * Math.PI / 360), wide = tall * W / V, need = table ? home ? HOUSE : TABLE : PERSON; let { eye, at } = table ? shotOf(home) : { eye: [AGENT.u + 0.62, EYES, AGENT.w - 2], at: [AGENT.u, EYES - (side ? 0.2 : 0.1), AGENT.w] };
    const d = eye.map((v, i) => v - at[i]), far = Math.hypot(...d), fit = Math.max(need[0] / (2 * wide * free[0]), need[1] / (2 * tall * free[1])), k = Math.min(table ? side || !home ? 1.55 : 2 : 1.3, /* further back stands the window */ Math.max(table ? 1 : 0.72, fit / far)); eye = at.map((v, i) => v + d[i] * k);
    const yaw = Math.atan2(-d[0], -d[2]) - Math.atan(sx * wide), pitch = Math.atan2(-d[1], Math.hypot(d[0], d[2])) - Math.atan(sy * tall), aim = [eye[0] + Math.sin(yaw) * Math.cos(pitch), eye[1] + Math.sin(pitch), eye[2] + Math.cos(yaw) * Math.cos(pitch)], y = this.base - f.lift;
    const place = ([u, h, w]) => { const [x, z] = toWorld(u, w); return [x, y + h, z]; }; f.shot = this.shot = { from: place(eye), at: place(aim), fov };
  }
  update() {
    if (!this.state) return; const f = this.foot;
    if (!this.own.on) { this.shot && (f.shot = null); return this.end(); }
    if (!f.ask.open) return this.end(true); // Esc
    if (this.size !== innerWidth + innerHeight) { this.size = innerWidth + innerHeight; const p = T.page(this.state, this.world()); this.film(p.table, this.state.home); }
  }
  dispose() { this.end(); this.leave(); }
}
