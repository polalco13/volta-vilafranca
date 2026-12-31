import * as THREE from 'three';
import { carry, COVER, faceOf, grips, hold, mix, sole } from '../../hero/acts.js';
import { mixGrip } from '../../hero/body.js';
import { gait } from '../../play/gait.js';
import { handling } from '../../play/moves.js';

/** How she sits on a motorbike, gets on and off, and wheels one out of its row. Poses are the aims of src/hero/acts.js. */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), E = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, soft = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const Q = new THREE.Quaternion(), UP = V(0, 1, 0);
/** A point on the bars once they are turned by steer (right is positive). */
export function onBars(F, [x, y, z], steer) { const c = Math.cos(F.tilt), s = Math.sin(F.tilt); return V(x, y, z).sub(V(...F.at)).applyQuaternion(Q.setFromAxisAngle(V(0, c, s), -steer)).add(V(...F.at)); }

/**
 * In the saddle, in the frame of the machine as it leans. F: its FIT; s: { t, steer, bank (right is positive), brake, push (metres a second squared forwards), v, foot: 0..1 the left one on the ground, tip: how far the bike leans to the left as it stands }
 */
export function astride(F, s) {
  const t = s.t || 0, v = s.v || 0, bank = s.bank || 0, st = s.steer || 0, foot = s.foot || 0, fast = clamp((v - 8) / 22, 0, 1), push = clamp((s.push || 0) / 9, -1, 1), air = Math.sin(t * 1.5) * .008;
  const P = { hip: V(bank * .035 - foot * .03, F.hip[0] - .012 * fast - foot * .012, F.hip[1] + push * .015), hips: E(-.1 + F.chest * .45 - fast * .06, 0, -bank * .06), face: faceOf(t, { smile: .26, squint: .2 * fast }) };
  // she stays in line with the bike, a little into the bend, and keeps her eyes level and on where the road goes
  P.chest = E(F.chest - fast * .16 + push * .05 - Math.max(0, -push) * .04 + air, -st * .25, -bank * .09 + foot * .05); P.head = E(F.chest * .1 - fast * .03 - push * .03, -clamp(st * .55 + bank * .42, -.7, .7) + foot * .02 * Math.sin(t * .7), bank * .62 - foot * (s.tip || 0));
  for (const k of ['L', 'R']) {
    const m = k === 'L' ? -1 : 1, at = u => onBars(F, [m * lerp(F.grip[0][0], F.grip[1][0], u), lerp(F.grip[0][1], F.grip[1][1], u), lerp(F.grip[0][2], F.grip[1][2], u)], st), a = at(1), b = at(0), mid = at(.56), h = hold(k, mid, b.sub(a).normalize(), V(0, -1, -.45)), G = grips()[k];
    P['hand' + k] = { p: h.p, q: h.q, pole: V(m * .75, -.75, .5), grip: s.brake > .02 ? mixGrip(G, COVER(G), Math.min(1, s.brake)) : G, lift: -.05 };
    const [x, y, z, up] = F.foot; P['foot' + k] = { ...sole(k, m * x, y, z, m * -.06, up), toe: up * .2, pole: V(m * F.knee, .35, -1) };
  }
  if (foot > .001) { // the ground is where it is, however the bike leans
    const lean = -bank + (s.tip || 0), c = Math.cos(lean), n = Math.sin(lean), lift = Math.sin(foot * Math.PI) * .07, down = sole('L', -.3 * c + lift * n, .3 * n + lift * c, F.hip[1] - .23, .16, .04), at = P.footL;
    P.footL = { ...down, q: E(0, 0, -lean).multiply(down.q), p: at.p.clone().lerp(down.p, foot), toe: 0, pole: V(-.45, .2, -1) }; P.footL.q = at.q.clone().slerp(P.footL.q, foot);
  }
  return P;
}
const FRAME = new THREE.Matrix4(), HERS = new THREE.Matrix4();
/** A pose on the machine at B { x, z, yaw, lean } seen from where she stands, H { x, z, yaw }; up: how much higher the machine stands than she does. */
export function seenFrom(P, B, H, up = 0) { return carry(P, FRAME.compose(V(B.x, up, B.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -B.yaw, B.lean || 0, 'YXZ')), V(1, 1, 1)).premultiply(HERS.compose(V(H.x, 0, H.z), Q.setFromAxisAngle(UP, -H.yaw), V(1, 1, 1)).invert())); }
/** From standing on its left into the saddle: u from 0 to 1. sat: astride() as she sees it from where she stands; back: which way the tail is, for her. */
export function mount(t, u, sat) {
  const P = gait({ t }), arms = soft(u / .35), body = soft((u - .12) / .7), leg = soft((u - .2) / .66), O = mix(P, sat, body); for (const k of ['handL', 'handR']) { const q = mix(P, sat, k === 'handL' ? arms : soft((u - .1) / .45)); O[k] = q[k]; }
  // the right leg goes back, up over the seat and down on the other side
  const swing = Math.sin(leg * Math.PI), f = mix(P, sat, leg).footR; f.p.y += swing * .62; f.p.addScaledVector(V(0, 0, 1), swing * .5); O.footR = { ...f, pole: V(.5, .3, -1).lerp(sat.footR.pole, leg) }; O.footL = mix(P, sat, soft((u - .6) / .4)).footL;
  O.chest.multiply(E(-.32 * Math.sin(Math.min(1, u * 1.15) * Math.PI), 0, 0)); O.hip.y += swing * .03; return O;
}
/** On foot beside it. l, r: what her hands hold, in her frame, and gl, gr how firmly, 0..1; far: how far through a stride; k: how much she stoops. */
export function wheeling(t, far, v, l, r, k, gl, gr) { const W = handling(t, k, l, null, gl); W.handR = handling(t, k, null, r, gr).handR; const G = gait({ t, cycle: far, v }); W.footL = G.footL; W.footR = G.footR; W.hip.y = Math.min(W.hip.y, G.hip.y); return W; }
