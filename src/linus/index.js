import { Vector3 } from 'three';
import { LOOK } from '../light/finish.js';
import { SHARED } from './finish.js';
import { OpenHouse } from '../villa/house.js';
import { U } from '../kit.js';
import { under } from '../land.js';
import { beforeGate, passageFor, walkThrough } from './doors.js';
import { GATE, NAME, PATIO, ROOMS, RISE, STREET, TURN, UPPER, toPlot, toWorld } from './site.js';

const PLAN = {
  name: NAME, line: 'The workshop of Linus Ekenstam, from his own model.', text: 'Cross the patio: the white door stands open. The stairs lead to his office.',
  TURN, toWorld, toHouse: toPlot, mid: [0, 20], corner: [0, 0], rise: RISE, bring: 130, drop: 190, seats: [], piano: { u: 1e3, w: 1e3 }, ground: 0, upper: UPPER, roof: ROOMS, trees() {},
  async load() { const [{ furnish }, { floorsOf, SEATS }] = await Promise.all([import('./rooms.js'), import('./floors.js')]); PLAN.seats = SEATS; return { furnish: rest => furnish(rest, PLAN.G), floors: floorsOf }; },
  gate: (u, w) => u > GATE.left + 0.25 && u < GATE.right - 0.25 && w > -0.4 && w < 1.2, away: (u, w) => w < -0.65,
};
export const DAY = { gain: 4.8, key: 1.15, con: 1.95, sat: 1.0, cool: 0.2, warm: 0, bloom: 0.03, open: 0.36 }, NIGHT = { gain: 1.05, key: 0.22, con: 1.86, sat: 1.0, cool: 0.2, warm: 0, bloom: 0.1, open: 0.8 }, SECONDS = 0.7, WHITE_DAY = new Vector3(0.94, 1, 1.16), WHITE_NIGHT = new Vector3(0.93, 1, 1.18), NEUTRAL = new Vector3(1, 1, 1);
const MIDDLE = (GATE.left + GATE.right) / 2, plate = word => `<kbd class="tap">E</kbd> <span class="studio-door">${word}</span>`, RIDER = plate('Get off to go into ' + NAME), SLOW = 2.2;

export class Studio extends OpenHouse {
  constructor(below) {
    super(below, PLAN); PLAN.G = below.G; this.trees = []; const [x, z] = toWorld(MIDDLE, -0.8);
    this.G.gps?.add({ id: 'studio', x, z, icon: 'door', label: `${NAME} · Linus Ekenstam`, data: { text: 'His workshop, from his own model. Walk up to the gate and press E.', address: STREET, search: ['linus', 'ekenstam', 'workshop', 'taller', 'studio oak', 'talleres morlan'], visit: () => this.visit() } });
  }
  /** Opens the eye for the rooms, as a camera does, and sets its white balance to them. after() takes both back, so the street keeps its own look. */
  frame(dt = 1 / 60, camera) {
    super.frame(dt, camera); this.beckon(); const [u, w] = toPlot(camera.position.x, camera.position.z), y = camera.position.y + under(camera) - this.base, inside = !!this.rooms && u > ROOMS[0] && u < ROOMS[1] && w > PATIO && w < ROOMS[3] && y < 6.8;
    this.indoors = Math.min(1, Math.max(0, (this.indoors ?? +inside) + (inside ? dt : -dt) / SECONDS)); if (!this.indoors) { SHARED.uWhite.value.copy(NEUTRAL); return; } const k = this.indoors * this.indoors * (3 - 2 * this.indoors), night = U.uNight.value; this.outdoors = {}; SHARED.uWhite.value.lerpVectors(WHITE_DAY, WHITE_NIGHT, night).lerp(NEUTRAL, 1 - k);
    for (const q in DAY) { this.outdoors[q] = LOOK[q]; LOOK[q] += (DAY[q] + (NIGHT[q] - DAY[q]) * night - LOOK[q]) * k; }
  }
  /** Gives the street its own look back once the picture is drawn. */
  after() { if (this.outdoors) Object.assign(LOOK, this.outdoors); this.outdoors = null; }
  /** Is p before the gate? The bird lands there and goes on foot (src/play/walk.js). */
  landing(p) { return beforeGate(p) ? NAME : ''; }
  hint() { const q = !this.waiting && passageFor(this.foot, this.floors); return q ? plate(q.word) : super.hint(); }
  key(k) {
    if (k !== 'use') return super.key(k); if (this.waiting) return true; const q = passageFor(this.foot, this.floors); if (!q) return super.key(k);
    this.pass(q); return true;
  }
  /** Through the gate or the white door. If the rooms are still on their way she waits at the gate; walking off calls it off. */
  async pass(q) {
    const { foot, G } = this;
    if (!this.rooms) { if (!await this.ready()) return G.ui.toast(NAME, 'The gate is stuck. Press E to try again.', '', 3200); if (passageFor(foot, this.floors) !== q) return; }
    G.walk.head = -TURN + (q.out ? Math.PI : 0); await walkThrough(foot, q, G.I);
  }
  /** Resolves to whether the rooms are there: 8 s at most, and a load that failed is tried once more. */
  async ready() {
    this.waiting = true; this.failed = false; try { for (let i = 0; i < 80 && !this.rooms && !this.failed; i++) await new Promise(r => setTimeout(r, 100)); } finally { this.waiting = false; } return !!this.rooms;
  }
  /** Tells a rider who stops before the gate that one goes in on foot. */
  beckon() {
    const { foot, G } = this, { ui, bike } = G, p = bike.pos, asks = !foot.on && foot.mode() === 'ride' && !G.drive?.on && !G.pigeon?.on && !foot.ask.open && Math.abs(bike.v) < SLOW && beforeGate(p) && !G.game.near(p.x, p.z);
    if (asks) { if (!ui.h0) ui.hint(RIDER); } else if (ui.h0 === RIDER) ui.hint('');
  }
  /** What the plate above the small map says. */
  get place() { const [, w] = toPlot(this.foot.pos.x, this.foot.pos.z); return { street: NAME, hood: w < PATIO ? 'Patio' : this.foot.y > this.floors.fy + 1.2 ? 'Office' : 'Workshop', cross: '', two: true }; }
  /** Puts her before the gate, then on the patio once the rooms are loaded (8 s at most). Does nothing while she is busy elsewhere. */
  async visit() {
    const { foot, G } = this, { walk, drive, ui } = G; if (foot.tied()) return; if (foot.away || drive?.races.on) return ui.toast(NAME, 'Return to the street first.', '', 2600);
    if (drive?.on) drive.leave(false); await walk.set(...toWorld(MIDDLE, -0.9), -TURN); walk.glide(0);
    const open = await this.ready(), [u, w] = toPlot(foot.pos.x, foot.pos.z); if (open && foot.on && !foot.floor && Math.hypot(u - MIDDLE, w) < 2) { foot.land(this.floors, ...toWorld(MIDDLE, 2.4), this.base, -TURN); this.enter(); }
  }
}
