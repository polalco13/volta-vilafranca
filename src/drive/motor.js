import { U, clamp } from '../data.js';
import { Gauge, LIGHT } from './gauge.js';
import { speaker } from './speaker.js';
import { Engine } from './engine.js';

/** How the car sounds: 'calm' is close to a real electric car, 'sport' sings under load, 'race' is raw. They are described in synth.js. */
export const CHARACTER = 'sport';
const HEARD = 150, WAKE = 1.6, ASTERN = 1.25;

/** What the car sounds like. The sound itself is made by synth.js on the audio thread; here the car is read, once a frame, and the city is muffled for whoever sits inside. */
export class Motor {
  constructor(sound) { this.sound = sound; this.on = false; this.character = CHARACTER; this.gauge = new Gauge(); this.desks = new WeakMap(); this.rest = 0; this.turn = 0; this.like = null; this.stone = null; this.look = 0; this.engine = new Engine(sound); }
  ignite() { if (this.on) this.engine.ignite(); }
  start() { this.on = true; this.gauge.forget(); this.sound.one('gear', .12, { rate: .7 }); }
  stop() { this.on = false; this.sound.one('gear', .1, { rate: .62 }); }
  /** Another character, at once: LDN.drive.motor.choose('race'). */
  choose(name) { this.character = name; this.desk?.port.postMessage({ character: name }); }

  /** The synthesiser at the mixer m: made when it is first needed. Null until it is there, and for good where the browser has none. */
  plug(m) {
    let d = this.desks.get(m); if (d) return d.node ? d : null; if (!this.on) return null; this.desks.set(m, d = {}); const c = m.c;
    speaker(c, this.character).then(output => {
      const dull = c.createBiquadFilter(), low = c.createGain();
      dull.type = 'highshelf'; dull.frequency.value = 650; dull.gain.value = 0; m.town.disconnect(); m.town.connect(dull).connect(low).connect(m.lim); output.node.connect(m.lim); output.node.connect(m.selfVerb); Object.assign(d, output, { dull: dull.gain, low: low.gain });
    }).catch(e => console.warn('the car is silent:', e.message)); return null;
  }

  /** Once a frame, also while nobody drives. live: the town can be heard. Gives the ears of the game what they should listen to instead of the bike: something that makes no noise of its own. */
  step(dt, drive, bike, live) {
    const m = this.sound.m, d = this.desk = m && this.plug(m);
    this.engine.step(dt, drive, this.on);
    if (!this.on) { if (d && this.rest > 0) { this.rest -= dt; this.tell(d, dt, drive, false); } return bike; }
    if (d) { this.rest = WAKE; this.tell(d, dt, drive, this.engine.running && live && !(m.only && !m.only.test('car'))); }
    const like = this.like ??= Object.create(bike, Object.fromEntries(['v', 'skid', 'effort', 'crank', 'brake', 'air', 'stand', 'jolt'].map(k => [k, { value: 0, writable: true }]))); like.v = d ? 0 : Math.min(drive.body.speed * .34, 16); return like;
  }
  tell(d, dt, drive, on) {
    const c = drive.body, S = drive.streets, m = this.sound.m, g = this.gauge, inside = on && drive.view.inside && !c.light; if ((this.look -= dt) < 0) { this.look = .12; this.stone = S.wear?.(c.x, c.z)?.kind || (S.surface(c.x, c.z) === 0 ? 'asphalt' : null); }
    m.to(d.dull, inside ? -17 : 0, .05); m.to(d.low, inside ? .7 : 1, .05);
    const row = g.read(dt, c, { on, inside, throttle: drive.throttle || 0, revs: drive.revs || 0, rpm: this.engine.rpm, wet: U.uWet.value, stone: this.stone, left: on ? this.near(drive, -1) : 0, right: on ? this.near(drive, 1) : 0 });
    this.rivals(drive, on); d.port.postMessage(row); for (const blow of g.blows) d.port.postMessage({ blow }); g.blows.length = 0; d.queue?.();
  }
  /** How close things are that throw the noise of the car back as it goes past: rows of parked cars with their gaps, trees and posts, traffic, houses. 0 to 1; side: -1 left, 1 right. */
  near(drive, side) {
    const c = drive.body, S = drive.streets, rx = -c.fz * side, rz = c.fx * side, X = c.x + rx * 2.6, Z = c.z + rz * 2.6, close = gap => clamp(1 - gap / 3.6, 0, 1); let most = 0;
    for (const [x, z, dx, dz, hl, hw] of S.parking?.boxes.near(X, Z, .5) || []) { const a = (c.x - x) * dx + (c.z - z) * dz, gap = (x - c.x) * rx + (z - c.z) * rz - hw - c.hw; if (Math.abs(a) < hl && gap > -.5) most = Math.max(most, close(gap) * (.3 + .7 * Math.abs(Math.sin(Math.PI * (a + hl) / (2 * hl) * Math.max(1, Math.round(hl / 2.4)))))); }
    for (const [x, z, r] of S.posts.near(X, Z, 2)) { const gap = (x - c.x) * rx + (z - c.z) * rz - r - c.hw; if (gap > -.5 && Math.abs((x - c.x) * c.fx + (z - c.z) * c.fz) < .6 + r) most = Math.max(most, close(gap) * clamp(.35 + r, 0, .8)); }
    for (const v of drive.traffic.v) { const x = v.x - c.x, z = v.z - c.z, gap = x * rx + z * rz - 1.9; if (gap > -.8 && gap < 3.6 && Math.abs(x * c.fx + z * c.fz) < 2.4) most = Math.max(most, close(gap)); }
    const w = this.sound.ears?.wall(c.x, c.z, rx, rz); return Math.max(most, w ? clamp(2.4 / (w.d + 1), 0, .5) : 0);
  }
  /** The other cars of a race: where they are to the ears, and how much higher or lower they sound for coming nearer or going away. */
  rivals(drive, on) {
    const L = on ? [...drive.traffic.racers, ...drive.traffic.police] : [], E = this.sound.ears, c = drive.body, S = drive.streets; E.w.racing = drive.traffic.racers.length > 0;
    const count = Math.min(LIGHT, L.length), slots = Math.max(count, this.voices || 0); this.voices = count; this.turn = (this.turn + 1) % LIGHT;
    for (let i = 0; i < slots; i++) {
      const b = L[i]?.loose, q = b && E.hear(b.x, b.z, 5, HEARD); if (!q?.gain) { this.gauge.rival(i, { gain: 0 }); continue; } if (i === this.turn) L[i].shut = S.clear?.(E.x, E.z, b.x, b.z) === false;
      const away = ((b.vx - c.vx) * (b.x - E.x) + (b.vz - c.vz) * (b.z - E.z)) / q.d; this.gauge.rival(i, { gain: q.gain * (L[i].shut ? .4 : 1), low: q.low * (L[i].shut ? .2 : 1), pan: q.pan, pitch: 1 / (1 + clamp(away, -90, 90) / 343 * ASTERN) }, b);
    }
  }
  /** The car touches something at t. what: 'wall' for all that stands (houses, posts, parked cars), or a vehicle. */
  rub(car, t, what) { this.gauge.touch(car, t, what?.v || 0); }
  smash(speed) {
    const now = performance.now();
    if (now < this.nextSmash) return;
    this.nextSmash = now + 75;
    const gain = clamp(.22 + speed * .016, .22, .62), rate = 1.15 + Math.random() * .3;
    this.sound.one('crash', gain, { rate, send: .3 });
    this.sound.one('gear', gain * .6, { rate: rate * .65, at: .08, send: .24 });
  }
  crash({ body, streets: S }, blow, t, what) {
    if (!this.desk) return this.sound.one(blow > 2.5 ? 'crash' : 'knock', clamp(blow / 14, .06, .9), { rate: .8, send: .3 });
    const parked = what === 'wall' && S.parking?.boxes.near(t.x, t.z, .1).some(([x, z, dx, dz, hl, hw]) => Math.abs((t.x - x) * dx + (t.z - z) * dz) < hl + .1 && Math.abs((t.z - z) * dx - (t.x - x) * dz) < hw + .1);
    this.gauge.blow(body, t, blow, what !== 'wall' || parked ? 'car' : 'thin' in t ? 'post' : 'wall');
  }
  horn() { const m = this.sound.m; m?.shot('toot-small', { gain: .5, bus: m.bike, send: .4 }); }
}
