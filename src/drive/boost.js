import { clamp, damp } from '../data.js';
import { LOOK, MOOD } from '../light/finish.js';
import { SPARK } from './bits.js';
import { RunLines } from './run-lines.js';

const BURN = 4.2, FILL = 15, DRAIN = 5, REGAIN = 22, SLOW = .34, CINEMA = .3, FIRST = .12, PUSH = 1.55, MORE = 1.9, TOP = 1.14, HOLD = 1.35;

/** What a driver in a hurry has besides the pedals: a boost (Shift) that fills up again at speed, and slow motion (C) in which the car holds the road better. Also the light of races and chases, and the pace of time itself. */
export class Boost {
  constructor(drive) { this.drive = drive; this.gas = 1; this.focus = 1; this.on = this.slow = false; this.tempo = 1; this.film = 0; this.mood = null; this.look = this.zoom = this.kick = this.recovery = 0; this.lifted = false; }
  /** 'race', 'chase' or null. */
  light(kind) {
    this.mood = kind;
    if (!kind) this.clearAssists();
    const G = this.drive.gps(); if (G) G.dark = !!kind;
  }
  /** Slow motion on or off. */
  toggle() { if (this.slow) this.slow = false; else if (this.focus > FIRST) { this.slow = true; this.drive.sound.ping(180, .5, .06, 'sine'); } }
  /** Seconds of the player's own time for something that must be seen. */
  watch(sec) { this.film = Math.max(this.film, sec); }
  stop() {
    this.on = this.slow = false; this.film = this.kick = 0; this.tempo = 1;
    this.clearAssists();
  }
  clearAssists() {
    this.lifted = false; this.recovery = 0;
    if (!this.lines) return;
    this.lines.mesh.visible = false;
    this.lines.mesh.removeFromParent();
  }
  get active() {
    const D = this.drive;
    return D.on && (D.races.state === 'go' || D.chase.state === 'hunt' || D.chase.state === 'search');
  }
  recover(c, hands) {
    this.recovery = 0;
    if (!c.slip || c.v < 3 || c.damage?.flat || c.damage?.dead) { this.lifted = false; return; }
    if (hands.hold || hands.brake || !hands.go) { this.lifted = true; return; }
    if (hands.go > c.gas + .1 || c.held) this.lifted = true;
    if (!this.lifted || Math.abs(hands.steer) > .15) return;
    this.recovery = clamp(1 - Math.abs(c.hand) / .35, 0, 1) * Math.min(1, c.slip / .08, hands.go * 2);
  }
  /** How fast the world goes: 1 is as fast as the clock on the wall. */
  get pace() { return this.tempo; }

  /** Before the car moves. real: seconds of the clock on the wall. */
  step(real, hands) {
    const D = this.drive, c = D.body, v = c.speed; if (!D.on) return this.stop(); this.film = Math.max(0, this.film - real);
    if (this.mood && this.active) this.recover(c, hands);
    if (this.slow) { this.focus -= real / DRAIN; if (this.focus <= 0) { this.focus = 0; this.slow = false; } } else this.focus = Math.min(1, this.focus + real / REGAIN * clamp(v / 22, 0, 1.4));
    const want = !!hands.boost && hands.go > 0 && this.gas > 0 && !D.held && !c.damage?.dead && v > 2 && !c.damage?.flat; if (want && !this.on) { if (this.gas < .06) return; this.kick = 1; D.sound.one('crash', .16, { rate: 2.1, low: 2600 }); D.sound.one('airbrake', .35, { rate: 1.4 }); } this.on = want;
    if (this.on) { this.gas = Math.max(0, this.gas - real / BURN); this.flames(); } else this.gas = Math.min(1, this.gas + real / FILL * clamp(v / 20, .15, 1.5)); this.kick = Math.max(0, this.kick - real * 2.2);
    this.tempo = damp(this.tempo, this.film > 0 ? CINEMA : this.slow ? SLOW : 1, this.film > 0 || this.slow ? 11 : 6, real); if (Math.abs(this.tempo - 1) < .004) this.tempo = 1;
  }
  /** What the car can do at this moment; undo() takes it off again. */
  lend(c) {
    if ((this.slow || this.recovery) && this.active) {
      this.assisted = true; c.assist(this.slow, this.recovery);
    }
    if (!this.on && !this.slow) return;
    this.was = [c.push, c.power, c.top, c.grip]; if (this.on) { c.push *= PUSH; c.power *= MORE; c.top *= TOP; } if (this.slow) c.grip *= HOLD;
  }
  undo(c) {
    if (this.assisted) { this.assisted = false; c.assist(false, 0); }
    if (!this.was) return;
    [c.push, c.power, c.top, c.grip] = this.was;
    this.was = null;
    c.damage?.feel(c);
  }
  flames() { const D = this.drive; if (D.body.light) return; const { bits } = D.extras[0].air || {}, c = D.body; if (!bits) return; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const b = s * c.hw * .55, x = c.x - c.fx * (c.hl + .05) - c.fz * b, z = c.z - c.fz * (c.hl + .05) + c.fx * b; bits.add(SPARK, x, .3, z, c.vx * .72 - c.fx * 3 + (Math.random() - .5) * 1.2, .2 + Math.random() * .5, c.vz * .72 - c.fz * 3 + (Math.random() - .5) * 1.2, .016 + Math.random() * .012, .1 + Math.random() * .12, 3, 9, 26); } }
  /** The colours of the picture, once a frame. */
  grade(dt) {
    const D = this.drive, active = this.mood && this.active, still = active && D.view.still;
    const stretch = active && !still ? clamp((D.body.speed * 3.6 - 110) / 55, 0, 1) : 0;
    this.look = damp(this.look, D.on && this.mood ? 1 : 0, 2.2, dt);
    this.zoom = damp(this.zoom, this.on ? 1 : 0, 7, dt);
    MOOD.x = this.look; MOOD.y = damp(MOOD.y, this.slow || this.film > 0 ? 1 : 0, 9, dt);
    MOOD.z = still || stretch ? 0 : this.zoom; MOOD.w = still || stretch ? 0 : this.kick;
    if (stretch) LOOK.shutter = -1;
    if (active && (this.slow || stretch)) {
      this.lines ??= new RunLines(D);
      if (!this.lines.mesh.parent) D.scene.add(this.lines.mesh);
      this.lines.draw(this.slow ? D.body.grip * HOLD : 0, stretch);
    } else if (this.lines?.mesh.visible) this.lines.mesh.visible = false;
  }
}
