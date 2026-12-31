import { waitingPassenger } from '../taxi/requests.js';

/** Metres per second of somebody hungry; seconds at the box; seconds after which the bag has changed hands whatever happened. */
const WALK = 1.9, AT_BOX = 1.5, MOST = 11;
/** The middle of the box behind the middle of the motorbike, and how far beside it one stands. */
const BACK = .68, BESIDE = .62;

const carry = (p, on) => {
  p.R = p.s0.R = on ? 'bag' : null;
  p.has = on ? ['paperbag'] : [];
};

/** Whoever waits at a stop: somebody of the kitchen with the bags, or a client with empty hands. */
export function person(drive, stop, fetched) {
  const P = drive.traffic.people, p = waitingPassenger(drive, stop, fetched ? stop.client.model : P.B.waiter ? 'waiter' : 'chore_man');
  if (!p) return null;
  p.L = p.s0.L = null;
  p.nodog = true; // both hands for the food
  carry(p, !fetched);
  if (fetched) drive.street.bodies.gest(p, 'up', 3);
  return p;
}

/** They come between the parked cars to the box, the lid goes up, the bag goes in or out, and back they go. Returns { step(dt), stop() }; done() once the bag has changed hands. */
export function handOver(job, done) {
  const { drive, waiting: p, stop, fetched, box } = job, B = drive.street.bodies, c = drive.body;
  const home = p && [p.x, p.z], gap = [stop.x + stop.nx * 1.35, stop.z + stop.nz * 1.35];
  const side = p && (p.x - c.x) * -c.fz + (p.z - c.z) * c.fx > 0 ? 1 : -1;
  const there = () => [c.x - c.fx * BACK - c.fz * side * BESIDE, c.z - c.fz * BACK + c.fx * side * BESIDE];
  let t = 0, at = 0, leg = 0, swapped = false, over = false;
  const back = () => {
    if (!p || p.gone) return;
    const way = [gap, home];
    B.lead(p, 12, (q, dt) => { if (way.length && B.go(q, ...way[0], WALK, dt, .35)) way.shift(); if (!way.length) q.lede.t = 0; }, () => B.free(p, true));
  };
  if (p) B.lead(p, MOST + 1, (q, dt) => {
    if (leg === 0) { if (B.go(q, ...gap, WALK, dt, .45)) leg = 1; } else if (B.go(q, ...there(), WALK, dt, .28)) {
      leg = 2;
      q.yaw = Math.atan2(c.x - c.fx * BACK - q.x, q.z - c.z + c.fz * BACK);
    }
  });
  return {
    step(dt) {
      t += dt;
      if (leg === 2 || !p || p.gone || t > MOST) at += dt;
      box.open = at > 0 ? 1 : 0;
      if (at > AT_BOX * .6 && !swapped) {
        swapped = true;
        if (p) carry(p, fetched);
        drive.sound.one('gear', .08, { rate: 1.6 });
      }
      if (at < AT_BOX || over) return;
      over = true;
      box.open = 0;
      back();
      done();
    },
    /** She rode off before it was done. */
    stop() {
      box.open = 0;
      if (over) return;
      over = true;
      back();
    },
  };
}
