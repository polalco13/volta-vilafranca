import { angleTo, clamp, damp } from '../data.js';
import { DOOR, GATE, NAME, PATIO, TURN, toPlot, toWorld } from './site.js';

const PACE = 1.65, THERE = 0.12, SHOULDER = 0.42, LOOKS_AT_IT = 0.35;
const inside = ([u0, u1, w0, w1], u, w) => u > u0 && u < u1 && w > w0 && w < w1;

/**
 * The two openings one passes with E, each in both directions. Numbers are metres of the plot (site.js).
 * zone: [u0, u1, w0, w1], where she can stand; gap: the opening, between left and right; through: how deep she stands before it and behind it.
 */
const PASSAGES = [
  { word: `Go into ${NAME}`, street: true, zone: [-5.2, 4.4, -3.4, 0.1], gap: GATE, through: [-0.6, 2.4] },
  { word: 'Out to the street', out: true, zone: [GATE.left, GATE.right, 0.1, 2.6], gap: GATE, through: [0.7, -1.3] },
  { word: 'Go into the workshop', zone: [DOOR.left - 0.4, DOOR.right + 0.4, PATIO - 2, PATIO - 0.1], gap: DOOR, through: [PATIO - 0.75, PATIO + 1.15] },
  { word: 'Out to the patio', out: true, zone: [DOOR.left - 0.4, DOOR.right + 0.4, PATIO - 0.1, PATIO + 1.6], gap: DOOR, through: [PATIO + 0.4, PATIO - 1.3] },
];

/** Is this place in the world on the pavement before the gate? */
export const beforeGate = p => inside(PASSAGES[0].zone, ...toPlot(p.x, p.z));

/**
 * The passage she can take from where she stands, or null. She has to look at it, or two passages would answer to one key.
 * On the pavement she may look anywhere, unless her own bike lies within reach: then E beside it is for the bike.
 */
export function passageFor(foot, floors) {
  if (foot.act || foot.sat || foot.air || foot.ask.open || foot.car) return null;
  const here = !!floors && foot.floor === floors; if (foot.floor && !here || here && foot.y > floors.fy + 1) return null;
  const [u, w] = toPlot(foot.pos.x, foot.pos.z), ahead = Math.cos(angleTo(foot.yaw, -TURN));
  return PASSAGES.find(q => !!q.street !== here && inside(q.zone, u, w) && ((q.out ? -ahead : ahead) > LOOKS_AT_IT || q.street && !foot.near())) ?? null;
}

/**
 * Walks her through a passage by her own feet. A step back or a turn (`held.brake`, `held.steer`) ends the walk where she is.
 * Resolves when the walk is over, however it ended.
 */
export function walkThrough(foot, { gap, through }, held) {
  const u = clamp(toPlot(foot.pos.x, foot.pos.z)[0], gap.left + SHOULDER, gap.right - SHOULDER), way = through.map(w => toWorld(u, w)); let v = foot.v, next = 0;
  const from = toPlot(foot.pos.x, foot.pos.z)[1], sign = Math.sign(through[1] - through[0]); if ((from - through[0]) * sign > 0) next = 1;
  return foot.start('door', Infinity, { move(t, dt) {
    const p = foot.pos, [x, z] = way[next], dx = x - p.x, dz = z - p.z, far = Math.hypot(dx, dz);
    if (far < THERE && ++next === way.length || held.brake || held.steer) { foot.act.len = 0; foot.v = v; return; }
    v = damp(v, PACE, 5, dt); foot.v = v; if (far < THERE) return;
    const step = Math.min(far, v * dt); p.x += dx / far * step; p.z += dz / far * step; foot.yaw += angleTo(foot.yaw, Math.atan2(dx, -dz)) * (1 - Math.exp(-7 * dt)); foot.stride(step, dt);
  } });
}
