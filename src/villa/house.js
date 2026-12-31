// A house one can walk into without a cut: Vil·la Lorda (index.js here) and Casa dels Tarongers (src/tarongers). The outside is an ordinary landmark; this part grows its trees, brings the rooms when somebody is near, and lets her in while the city goes on round her.
import { shedAll } from '../lean.js';
import { H } from '../land.js';
import { hash } from '../data.js';
import { YOURS, homeOf, owns, sleep, visited } from '../agency/homes.js';

const BRING = 150, DROP = 230, GREEN = 1500;
const breath = () => new Promise(requestAnimationFrame);
const CHORDS = [[57, 64, 69, 72, 76], [53, 60, 65, 69, 72], [48, 55, 64, 67, 72], [55, 62, 67, 71, 74]];

export class OpenHouse {
  /** plan: { id (in src/agency/homes.js, if it is for sale), name, line, text, TURN, toWorld, toHouse, mid: [u, w], corner: [u, w], rise, gate(u, w), away(u, w), trees(add), seats, piano, ground, upper, roof: [u0, u1, w0, w1]?, floors(y)?, load(), bring?, drop? }. load resolves to { furnish(rest), floors(y)? }. */
  constructor(below, plan) { this.b = below; this.G = below.G; this.foot = below.foot; this.plan = plan; [this.x, this.z] = plan.toWorld(...plan.mid); this.foot.more.push(this); }
  get on() { return !!this.floors && this.foot.floor === this.floors; }
  /** How high u = w = 0 of the plan lies above the sea. */
  get base() { return H(...this.plan.toWorld(...this.plan.corner)) + this.plan.rise; }

  /** Every picture, whoever looks: the rider, the bird, the free camera. */
  frame(dt, camera) {
    const { foot, plan } = this, d = Math.hypot(camera.position.x - this.x, camera.position.z - this.z);
    if (d < GREEN && !this.trees) this.trees = this.plant();
    if (d < (plan.bring ?? BRING)) { if (plan.floors) this.floors ??= plan.floors(this.base); if (!this.rooms && !this.busy && !this.failed) this.bring(); }
    else if (d > (plan.drop ?? DROP) && this.rooms && !this.on) { this.rooms.dispose(); this.rooms = null; this.welcomed = false; this.shelter(false); }
    this.rooms?.update(dt, camera, this);
    if (!this.floors || !foot.on) return;
    const [u, w] = plan.toHouse(foot.pos.x, foot.pos.z);
    if (!foot.away && plan.gate(u, w)) this.enter();
    else if (this.on && plan.away(u, w)) { foot.land(null); this.seat = null; }
  }
  enter() {
    this.foot.land(this.floors); if (this.welcomed) return; this.welcomed = true;
    const { id, name, line, text } = this.plan, { saved } = this.G.play; if (visited(saved, id)) this.G.ui.save(); this.G.ui.toast(name, ...owns(saved, id) ? YOURS : [line, text], 5200);
  }
  async bring() {
    this.busy = true;
    try { const part = await this.plan.load(), rooms = await part.furnish(breath); if (part.floors) this.floors ??= part.floors(this.base); if (this.G.world.lean) shedAll(rooms.root); await this.b.above.ready(this.b.street, rooms.root, breath); this.b.street.add(rooms.root); this.rooms = rooms; this.shelter(true); }
    catch (e) { this.failed = true; console.error(this.plan.name, e); } finally { this.busy = false; }
  }
  /** The rain stays outside. */
  shelter(on) { const { roof, toWorld } = this.plan; if (!roof) return; const [u0, u1, w0, w1] = roof, u = (u0 + u1) / 2, w = (w0 + w1) / 2; this.G.sky.rain.shelter(...on ? [toWorld(u, w), toWorld(u1, w), toWorld(u, w1)] : []); }
  /** Trees of the kinds the town has already. */
  plant() {
    const forest = this.G.props.green?.forest; if (!forest) return null; const L = [], base = this.base;
    this.plan.trees((id, v, u, w, tall, y) => { const kind = forest.by.get(id)?.[v]; if (!kind) return; const [x, z] = this.plan.toWorld(u, w), i = L.length, s = tall / kind.geo.userData.h; L.push({ x, z, y: y === undefined ? 0.05 : base + y - H(x, z), yaw: hash(i, 7) * 6.28, sx: s ** 0.8, sy: s, tint: 0.2 + 0.5 * hash(i, 9), phase: hash(i, 12), kind }); });
    for (const _ of forest.plant({ x: this.x, z: this.z, put: m => this.b.street.add(m) }, L)); forest.last = null; return L;
  }

  // ---- what one can do there
  near() {
    const f = this.foot, { ground, upper, piano, seats } = this.plan; if (!this.on || f.sat || f.act) return null; const [u, w] = this.plan.toHouse(f.pos.x, f.pos.z), y = f.y - this.floors.fy; if (Math.abs(y - ground) > 0.3 && Math.abs(y - upper) > 0.3) return null;
    if (y < upper - 1 && Math.hypot(u - piano.u, w - piano.w) < 1.3) return { ...piano, name: 'at the piano and play', piano: true };
    const bed = y > upper - 1 && owns(this.G.play.saved, this.plan.id) && homeOf(this.plan.id).bed; if (bed && Math.hypot(u - bed[0], w - bed[1]) < 1.15) return { bed };
    let b = null, bd = 1.15; for (const [su, sw, look, high, name, up] of seats) { const d = Math.hypot(su - u, sw - w); if (d < bd && !!up === y > upper - 1) { bd = d; b = { u: su, w: sw, look, high, name }; } } return b;
  }
  hint() { const s = this.near(); return s ? `<kbd class="tap">E</kbd> ${s.bed ? 'Sleep until morning' : 'Sit ' + s.name}` : ''; }
  key(k) {
    if (k !== 'use' || !this.on || this.foot.sat) return false; const s = this.near(); if (!s) return false; if (s.bed) { sleep(this.G, this.plan.id); return true; }
    const f = this.foot, yaw = s.look * Math.PI / 2 - this.plan.TURN, [x, z] = this.plan.toWorld(s.u, s.w); this.seat = { ...s, back: [f.pos.x, f.pos.z] }; this.note = 0; this.beat = 0.8;
    f.glide(); f.pos.set(x + 0.32 * Math.sin(yaw), 0, z - 0.32 * Math.cos(yaw)); f.sat = s; this.G.walk.head = yaw; f.play('sit', { high: s.high, face: yaw }); f.h = ''; this.G.ui.hint('<kbd class="tap">E</kbd> Stand up'); return true;
  }
  update(dt) {
    const f = this.foot, s = this.seat; if (!s) return;
    if (!this.on || !f.sat && !f.act) { if (this.on) { f.pos.set(s.back[0], 0, s.back[1]); f.glide(); } this.seat = null; this.G.ui.hint(''); return; }
    if (s.piano && f.sat && (this.beat -= dt) < 0) { // slow broken chords
      const n = this.note++, bar = Math.floor(n / 8), C = CHORDS[bar % 4], i = [0, 1, 2, 3, 4, 3, 2, 1][n % 8], hz = m => 440 * 2 ** ((m - 69) / 12); this.beat += 0.27;
      this.G.sound.ping(hz(C[i]), 1.5, i ? 0.05 : 0.075, 'triangle'); if (n % 8 === 4 && hash(bar, 5) > 0.35) this.G.sound.ping(hz(C[4] + [0, 3, 5, 7][Math.floor(hash(bar, 9) * 4)]), 2, 0.035, 'sine');
    }
  }
}
