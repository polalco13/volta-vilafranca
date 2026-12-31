// Àngels & Vilars: an invented estate agency on an empty plot of Avinguda de Pedralbes, where the three open houses of the game are for sale. docs/AGENCY.md
// How one walks in is that of any open house (src/villa/house.js). Only this and homes.js are loaded from the start.
import { OpenHouse } from '../villa/house.js';
import { PAVED, PLINTH, RISE, ROOM, STEPS, TURN, toOffice, toWorld } from './site.js';

const PLAN = {
  name: 'Àngels & Vilars', TURN, toWorld, toHouse: toOffice, mid: [0, 8], corner: [0, 0], rise: PAVED + RISE, bring: 260, drop: 340, seats: [], piano: { u: 1e3, w: 1e3 }, ground: 0, upper: 1e3, roof: [-ROOM.half, ROOM.half, 1.9, ROOM.back], trees() {},
  async load() { const [{ furnish }, { floorsOf }, { Visit }] = await Promise.all([import('./room.js'), import('./floors.js'), import('./visit.js')]); PLAN.Visit = Visit; return { furnish: rest => furnish(rest, PLAN.owned()), floors: floorsOf }; },
  gate: (u, w) => Math.abs(u) < STEPS.half - 0.1 && w > -0.4 && w < 1.2, away: (u, w) => w < -0.65, // before the wall of block(), which keeps the walkers of the street off the steps
};

export class Agency extends OpenHouse {
  constructor(below) { super(below, PLAN); this.trees = []; this.walls = []; PLAN.owned = () => this.G.play.saved.homes?.owned ?? []; }
  /** Mercè greets instead of a card, once one is through the door. */
  enter() { this.foot.land(this.floors); }
  frame(dt, camera) {
    if (this.visit?.shot && this.foot.shot === this.visit.shot) camera.userData.hold = this.foot.lift;
    super.frame(dt, camera);
    if (this.rooms && !this.visit) { this.visit = new PLAN.Visit(this); this.block(); } else if (!this.rooms && this.visit) { this.visit.dispose(); this.visit = null; this.open(); }
    if (!this.visit) return; const { pos } = this.foot, away = Math.hypot(camera.position.x - this.x, camera.position.z - this.z); this.visit.staff(away < 45); this.visit.enter(dt, this.on && toOffice(pos.x, pos.z)[1] > 3.6);
  }
  hint() { return this.visit?.hint || ''; }
  key(k) { return k === 'use' && !!this.visit?.near && this.visit.start(); }
  update() { this.visit?.update(); }

  /** To bikes, cars and the pigeon and to the people of the street this is a block. On foot one is on the floors of the office just before it: PLAN.gate. */
  block() {
    const S = this.G.streets, own = S.own, wall = (a, b) => this.walls.push(S.wall(...toWorld(...a), ...toWorld(...b))), { half: P, front, back } = PLINTH, { half: s } = STEPS; S.own = null; // a part of the city may be loading at this moment, and would take these with it when it goes
    for (const [a, b] of [[[-P, front], [-s, front]], [[s, front], [P, front]], [[-s, front], [-s, 0]], [[s, 0], [s, front]], [[-s, 0], [s, 0]], [[P, front], [P, back]], [[P, back], [-P, back]], [[-P, back], [-P, front]]]) wall(a, b); S.own = own;
    const people = this.G.traffic.people; for (const p of people.p) { const [u, w] = toOffice(p.x, p.z); if (p.ambient && Math.abs(u) < P + 0.4 && w > -0.1 && w < back + 0.5) p.gone = 1; }
  }
  open() { for (const i of this.walls.splice(0)) this.G.streets.removeWall(i); }
}
