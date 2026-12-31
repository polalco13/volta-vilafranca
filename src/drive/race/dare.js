import { clamp, hash } from '../../data.js';
import { lightState } from '../../streets.js';
import { RIVALS } from './places.js';
import { layRoute, racingLine } from './route.js';
import { Rival } from './rival.js';

const ROUND = 34, WAITS = 1.1, REST = 45, LEAST_RED = 6.5, BESIDE = [3, -3, 3.4, -3.4], COMES = 33, LEAST_ROOM = 6, NEAR_LIGHT = 26, FAR = [900, 1700], PRIZE = 100;
/** Seconds until a light of group g is green. */
const untilGreen = (g, clock) => { const p = (clock + g * 17) % ROUND; return p < 13 ? 0 : ROUND - p; };

/** A rival at a red light: comes up in the next lane while the player waits, looks across and flashes. Whoever takes the dare starts when that very light turns green; whoever does not sees him drive off. */
export class Dare {
  constructor(races) { this.races = races; this.drive = races.drive; this.rest = 12; this.still = 0; this.now = null; this.gone = []; this.k = 0; }
  get offered() { return this.now?.ready && !this.now.taken ? this.now : null; }

  /** clock: the seconds the lights go by. */
  step(dt, clock) {
    this.leaving(dt); const D = this.drive, c = D.body; this.rest = Math.max(0, this.rest - dt); if (this.now) return this.go(dt, clock);
    this.still = D.on && c.speed < .4 && !this.races.on && !D.selfDrive?.active ? this.still + dt : 0; if (this.still < WAITS || this.rest > 0 || this.races.state !== null || this.looking || D.chase?.state) return; this.still = WAITS - .7;
    const at = this.light(clock); if (at) this.call(at, clock);
  }
  /** The red light the player waits at: { e, dir, s, g }, or null. */
  light(clock) {
    if (this.drive.working || this.races.here()) return null;
    const { streets: S, body: c } = this.drive, q = S.nearest(c.x, c.z, 8, 5); if (!q) return null; const dir = q.dx * c.fx + q.dz * c.fz; if (Math.abs(dir) < .8 || S.one[q.e] && dir < 0) return null;
    for (const o of S.sig.get(q.e) || []) { const far = (o.s - q.s) * Math.sign(dir); if (far > -3 && far < NEAR_LIGHT && lightState(o.g, clock) === 0 && untilGreen(o.g, clock) > LEAST_RED) return { e: q.e, dir: Math.sign(dir), s: q.s, g: o.g }; } return null;
  }
  /** Looks for a free lane beside the player and for a finish ahead, then sends somebody. */
  async call(at, clock) {
    const D = this.drive, { streets: S, body: c, obstacles } = D, who = RIVALS[Math.floor(hash(++this.k, 77) * RIVALS.length)]; let side = 0, back = 0;
    for (const s of BESIDE) { const free = b => { const q = { x: c.x - c.fz * s - c.fx * b, z: c.z + c.fx * s - c.fz * b, fx: c.fx, fz: c.fz, hl: 2.7, hw: 1.05 }; return S.surface(q.x, q.z) === 0 && obstacles.free(q); }; let b = -3; while (b < COMES && free(b + 3)) b += 3; if (b > back) { back = b; side = s; } if (back >= COMES) break; } if (back < LEAST_ROOM) { this.rest = 3; return; }
    this.looking = true; const turn = (hash(this.k, 5) - .5) * 1.5, far = FAR[0] + hash(this.k, 9) * (FAR[1] - FAR[0]), yaw = c.yaw + turn, end = S.nearest(c.x + Math.sin(yaw) * far, c.z - Math.cos(yaw) * far, 160, 3), mid = S.nearest(c.x + Math.sin(yaw - turn * .4) * far * .5, c.z - Math.cos(yaw - turn * .4) * far * .5, 160, 3);
    try {
      if (!end || !mid || S.w[end.e] < 6) return; const name = S.names[S.name[end.e] - 1] || 'the next lights', race = { id: 'dare', name: `To ${name}`, text: '', rivals: 1, points: [[c.x + c.fx * 6, c.z + c.fz * 6], [mid.x, mid.z], [end.x, end.z]] }, G = D.gps(); await G.tiles.ready; const route = await layRoute(race, (...a) => G.tiles.ask(...a), c.yaw);
      if (route.way.len < 700 || route.way.len > 3600 || this.races.on || !D.on || D.body.speed > 1 || this.light(clock) === null) return; const line = racingLine(route.way, S), r = new Rival(who, 0, { traffic: D.traffic, streets: S, obstacles, line });
      r.gate = 0; this.now = { r, at, side, race, route, line, back, ready: false, taken: false, flash: 0, x: c.x, z: c.z, yaw: c.yaw, says: who.says[Math.floor(hash(this.k, 3) * who.says.length)] }; this.set(0); this.races.rivals = [r]; D.traffic.racers = [r.item];
    } catch (e) { console.warn('no dare here:', e.message); } finally { this.looking = false; if (!this.now) this.rest = 8; }
  }
  /** Rolls up beside the player and stops there. */
  set(dt) { const n = this.now, b = n.r.body, v = Math.min(11, Math.sqrt(Math.max(0, 2 * 3.2 * n.back))); n.back = Math.max(0, n.back - v * dt); const fx = Math.sin(n.yaw), fz = -Math.cos(n.yaw), keep = b.push2; b.place(n.x - fz * n.side - fx * n.back, n.z + fx * n.side - fz * n.back, n.yaw); b.vx = fx * v; b.vz = fz * v; b.push2 = keep + ((v > .3 ? -3.2 : 0) - keep) * Math.min(1, dt * 6); n.r.brake = true; n.r.tell(dt); return v; }

  go(dt, clock) {
    const D = this.drive, n = this.now, c = D.body, left = untilGreen(n.at.g, clock), moved = Math.hypot(c.x - n.x, c.z - n.z) > 7; if (n.back > .01) this.set(dt); else if (!n.ready) { n.ready = true; D.sound.m?.shot('toot-small', { gain: .3, send: .4 }); }
    if (n.ready && (n.flash -= dt) < 0) { n.flash = 2.4; D.street.honk?.flash(n.r.item); } this.races.board.dare(n.ready ? { who: n.r.who.name, says: n.says, race: n.race, len: n.route.way.len, prize: PRIZE, left: Math.ceil(left), taken: n.taken } : null);
    if (!D.on || moved && !n.taken) return this.decline(); if (n.taken) { D.held = true; if (left <= 0) { this.now = null; this.rest = REST; this.races.board.dare(null); this.races.off(n, PRIZE); } } else if (left <= 0) this.decline();
  }
  take() { if (!this.offered) return false; this.now.taken = true; this.drive.sound.ping(988, .2, .06, 'triangle'); return true; }
  decline() { const n = this.now; this.now = null; this.rest = REST * .6; this.drive.held = false; this.races.board.dare(null); this.races.rivals = []; n.r.pilot.pace = .5; this.gone.push(n.r); }
  /** Those who drive off by themselves, until nobody sees them any more. */
  leaving(dt) {
    const D = this.drive, T = D.traffic; if (!this.gone.length) return; const all = this.races.all();
    this.gone = this.gone.filter(r => { r.step(dt, all, true); return Math.hypot(r.body.x - D.bike.pos.x, r.body.z - D.bike.pos.z) < 150 && !(T.unseen(r.item, D.bike.pos) && r.body.speed > 0); }); T.racers = [...this.races.rivals, ...this.gone].map(r => r.item);
  }
  /** Nobody waits for an answer any more: a place race begins, or the player is elsewhere. */
  drop() { if (this.now) this.decline(); this.gone = []; }
}
