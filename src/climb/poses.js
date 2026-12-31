import * as THREE from 'three';
import { mix } from '../hero/acts.js';
import { FIST, FLAT, REST, SIDE, mixGrip, turn } from '../hero/body.js';
import { INDEX } from '../hero/rig.js';
import { lerp } from '../data.js';
import { gait } from '../play/gait.js';
import { LADDER, ease, limbRung } from './rules.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), E = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), SIDES = [['L', -1], ['R', 1]];
/** The palm of a hand at a place, fingers along d, facing n. deep: how far off the skin the place is, in centimetres. */
function palm(s, at, d, n, pole, grip, deep = 1.4) { const q = turn(SIDE[s].d, SIDE[s].n, d.normalize(), n.normalize()), off = SIDE[s].pt(6.3, .1, -deep).sub(REST[INDEX['hand' + s]]).applyQuaternion(q); return { p: at.sub(off), q, pole, grip, lift: 0 }; }
/** An ankle; tip: the toes raised, radians. */
const ankle = (m, x, y, z, tip, pole, toe = 0) => ({ p: V(m * x, y, z), q: E(tip, -m * .1), toe, pole });

/** Up onto something. k: 0..1 of the way; top: the edge, metres over her feet; wall: metres before her. */
export function up(t, { k, top, wall, cut }) {
  const press = ease(1.15 - top, 0, .6), stand = ease(k, .7, .95), low = ease(1.05 - top, 0, .35), lean = .08 + .42 * low * (1 - ease(k, .6, .85)), B = gait({ t, cut }), P = { ...B, hip: B.hip.clone(), hips: E(-lean * .8), chest: E(-lean), head: E(lerp(.35, -.12, press)), face: { ...B.face, squint: .4 } };
  P.hip.z += .05; const tuck = ease(k, .4, .58) * (1 - ease(k, .66, .95)); P.hip.y -= .4 * tuck;
  const reach = ease(k, 0, .14), off = 1 - ease(k, .5, .7), step = .1 * Math.sin(k * Math.PI * 4) * (1 - ease(k, .3, .45));
  for (const [s, m] of SIDES) {
    const H = palm(s, V(m * lerp(.2, .27, press), top + .015, -(wall + .06)), V(m * .25 * press, .35 * (1 - press), -1), V(0, -1, -.35 * (1 - press)), V(m * lerp(.6, .9, press), lerp(-1, .25, press), lerp(.2, .8, press)), mixGrip(FLAT, FIST, .35 * (1 - press)));
    P['hand' + s] = aim(B['hand' + s], H, reach * off);
    const from = m > 0 ? .4 : .52, y0 = m > 0 ? .3 + step : .2 - step, z1 = m > 0 ? Math.max(.1, wall + .17) : Math.max(.02, Math.min(.12, wall + .17)), rise = ease(k, from, from + .15), on = ease(k, from + .09, from + .24), free = Math.max(on, ease(.42 - top, 0, .2)), face = Math.max(-.05, Math.min(.2, wall - .19));
    const F = ankle(m, lerp(.15, .12, on), lerp(y0, Math.max(.1, top + .11), rise), -lerp(face, z1, on), lerp(-.75, 0, on), V(m * lerp(1.6, .3, free), .15, -lerp(.35, 1, free)), .5 * (1 - on)); P['foot' + s] = aim(B['foot' + s], F, ease(k, 0, .12));
  }
  return mix(P, B, stand);
}
/** Over something low: one hand on it, the legs drawn up and past it on the other side. */
export function over(t, { k, top, wall, v, cut, cycle }) {
  const B = gait({ t, v, cut, cycle, air: .2, vy: lerp(2, -2, k) }), on = ease(k, 0, .2) * (1 - ease(k, .8, 1)), mid = Math.sin(Math.PI * k), P = { ...B, hip: B.hip.clone(), hips: E(-.1 * mid, 0, .3 * mid), chest: E(-.3 * mid, 0, .22 * mid), head: E(-.05 * mid, 0, .06 * mid), face: { ...B.face, squint: .4 } };
  P.hip.y -= .3 * mid;
  const hold = ease(k, .05, .2) * (1 - ease(k, .42, .62)), clear = Math.max(.12, top + .14), lead = ease(k, .1, .45), land = ease(k, .6, .95);
  P.handL = aim(B.handL, palm('L', V(-.36, top + .015, -Math.max(-.22, wall + .12)), V(-.35, 0, -1), V(0, -1, 0), V(-.9, .2, .7), FLAT), hold);
  P.handR = aim(B.handR, { p: V(.5, 1.12, -.22), q: null, pole: V(.6, -1, .4), grip: B.handR.grip, lift: 0 }, mid);
  P.footR = ankle(1, .34, lerp(clear + .2 * lead, .1, land), -lerp(.34 * lead, .25, land), .1, V(.5, .35, -1)); P.footL = ankle(1, .14, lerp(clear + .06, .12, land), -lerp(.05 + .2 * lead, -.1, land), -.35, V(.1, .35, -1), .2);
  return mix(B, P, on);
}
/** On the rungs. height: her feet over the foot of the ladder; last: the highest rung, from there on she holds the rails; wall: metres to the house. */
export function rungs(t, { height, last, wall, cut }) {
  const B = gait({ t, cut }), z = -(wall - LADDER.out), sway = Math.sin(height / LADDER.rung * Math.PI), P = { ...B, hip: V(-.03 * sway, .9, .13), hips: E(-.07, .04 * sway, -.03 * sway), chest: E(-.11, -.05 * sway), head: E(.16, .05 * sway), face: { ...B.face, squint: .25 } };
  for (const [s, m] of SIDES) {
    const h = limbRung(height, 'hand' + s), f = limbRung(height, 'foot' + s);
    const grip = mixGrip(FIST, FLAT, .6 * h.lift), past = ease(h.y + height - last, .02, .25), pole = V(m * .75, -1, .25);
    P['hand' + s] = aim(palm(s, V(m * (LADDER.half - .05), h.y, z + .09 * h.lift), V(0, .75, -.65), V(0, -.3, -1), pole, grip, 3.02), palm(s, V(m * LADDER.rail, h.y, z + .06 * h.lift), V(0, .25, -1), V(-m, 0, -.15), pole.clone(), grip, 3.02), past);
    P['foot' + s] = ankle(m, .1, f.y + .108 + .05 * f.lift, z + .13 + .12 * f.lift, .06, V(m * .45, .15, -1));
  }
  return P;
}
/** Two aims of one hand or foot, mixed. */
function aim(a, b, t) { if (t <= 0) return a; if (t >= 1) return b; return { p: a.p.clone().lerp(b.p, t), q: a.q && b.q ? a.q.clone().slerp(b.q, t) : t > .3 ? b.q : a.q, toe: lerp(a.toe || 0, b.toe || 0, t), pole: a.pole.clone().lerp(b.pole, t), grip: a.grip && b.grip ? mixGrip(a.grip, b.grip, t) : a.grip, lift: lerp(a.lift || 0, b.lift || 0, t) }; }
export { mix };
