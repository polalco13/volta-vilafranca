import * as THREE from 'three';
import { compile, single } from '../../kit.js';
import { build as scooter } from '../../models/moto_scooter.js';
import * as parked from '../../models/moto_parked.js';
import { build as naked } from './naked.js';

/** The machines one can ride, close up: bars and front wheel turn, both wheels roll, the stand comes out, the brake light burns. The scooter is the one of the traffic (src/models/moto_scooter.js) without its rider. */
const BIG = [1.1, 1.07, 1.1], ROUND = 1.085, SCALE = { maxi: BIG };
/**
 * Where a rider's hands and feet go, in the frame of the machine: x to the right, y up, z back. at, tilt: the steering axis; grip: inner and outer end of the right grip;
 * hip: height and place of the hips; chest: how far the back leans; foot: ball of the right foot and how far the heel is up; stand: where the side stand hangs.
 */
export const FIT = {
  scooter: { at: [0, .5, -.531], tilt: .363, grip: [[.22, 1.02, -.32], [.375, 1.005, -.262]], hip: [.905, .25], chest: -.1, foot: [.15, .318, -.3, 0], knee: .35, stand: [-.13, .27, .1], tip: .13, lamp: [0, .78, -.62] },
  maxi: { at: [0, .535, -.584], tilt: .363, grip: [[.242, 1.091, -.352], [.4125, 1.075, -.288]], hip: [.965, .29], chest: -.1, foot: [.165, .34, -.33, 0], knee: .38, stand: [-.14, .29, .11], tip: .13, lamp: [0, .84, -.68] },
  naked: { at: [0, .86, -.4365], tilt: .44, grip: [[.255, 1.1, -.304], [.38, 1.095, -.272]], hip: [.93, .26], chest: -.42, foot: [.215, .392, .15, .22], knee: .2, stand: [-.13, .27, .1], tip: .13, lamp: [0, .92, -.6] },
};

const made = new Map();
/** Into the frame of a joint: at, tilted by rot about x. */
const into = (parts, at, rot) => { const m = new THREE.Matrix4().makeRotationX(rot).setPosition(...at).invert(), out = {}; for (const n in parts) out[n] = n === 'extra' ? parts[n].map(e => (e.geo.applyMatrix4(m), e)) : [parts[n]].flat(9).filter(Boolean).map(g => g.applyMatrix4(m)); return out; };
function build(kind) {
  return k => {
    const F = FIT[kind], s = SCALE[kind], bike = kind === 'naked', B = bike ? naked(k, { grip: [.285, 1.098, .325], peg: [-.16, .39, .21] }) : scooter(k, 0, { ride: true }); if (kind === 'maxi') parked.screen(k, B.parts, false);
    const lists = bike ? [B.parts, B.steer.parts, B.front, B.rear, B.brake] : [B.parts, B.steer, B.front, B.rear, { signal: B.brake }], [fixed, turns, front, rear, brake] = lists;
    if (s) for (const L of lists) for (const n in L) for (const g of [L[n]].flat(9)) if (g) k.put(g.geo || g, { scale: L === front || L === rear ? [s[0], ROUND, ROUND] : s }); if (s) for (const e of B.extra) k.put(e.geo, { scale: s });
    const { extra: dials = [], ...steer } = into(turns, F.at, F.tilt), hub = new THREE.Vector3(0, ...B.FA).multiply(new THREE.Vector3(...s || [1, 1, 1])).applyMatrix4(new THREE.Matrix4().makeRotationX(F.tilt).setPosition(...F.at).invert()), back = [0, B.RA[0] * (s?.[1] ?? 1), B.RA[1] * (s?.[2] ?? 1)], [x, y, z] = F.stand;
    const leg = [k.rod([0, 0, 0], [-.135, .035 - y, -.03], .011, 0x1b1c1e, .009, 8), k.box(.055, .01, .04, 0x1b1c1e, -.145, .03 - y, -.03)];
    return {
      contact: false, parts: fixed, extra: B.extra,
      joints: { steer: { at: F.at, rot: [F.tilt, 0, 0], parts: steer, extra: dials }, front: { parent: 'steer', at: hub.toArray(), parts: front }, rear: { at: back, parts: rear }, brake: { at: [0, 0, 0], parts: brake }, stand: { at: [x, y, z], parts: { metal: leg } } },
    };
  };
}

/** A machine to stand in the street: a group with pose(). hex: its paint. */
export async function machine(kind, hex, prepare) {
  if (!made.has(kind)) made.set(kind, compile({ meta: { id: 'moto_' + kind, kind: 'vehicle' }, build: build(kind) }, 0, () => new Promise(ok => setTimeout(ok))));
  const c = await made.get(kind), m = single(c), J = m.J, y0 = J.front.position.y, r0 = J.rear.position.y, F = FIT[kind], coats = []; m.name = 'moto';
  for (const [i, p] of c.list.entries()) if (p.slot === 'tint') { const was = p.mat, q = was.clone(); q.onBeforeCompile = was.onBeforeCompile; q.customProgramCacheKey = () => was.customProgramCacheKey(); q.color.set(hex); m.meshes[i].material = q; coats.push(q); }
  /** s: { steer, front, rear: radians rolled, brake 0..1, stand 0..1 out, dive: nose up, rise: metres its springs are out } */
  m.pose = s => {
    J.steer.rotation.y = -(s.steer || 0); J.front.rotation.x = -(s.front || 0); J.rear.rotation.x = -(s.rear || 0); J.brake.visible = s.brake > .05; J.stand.rotation.x = -1.5 * (1 - (s.stand || 0));
    // the wheels stay on the road while the rest dives and squats
    J.front.position.y = y0 - (-c.joints.rear.at[2] * -(s.dive || 0) + (s.rise || 0)) / Math.cos(F.tilt); J.rear.position.y = r0 + c.joints.rear.at[2] * (s.dive || 0) - (s.rise || 0);
  };
  m.dispose = () => { m.removeFromParent(); for (const q of coats) q.dispose(); }; m.pose({}); await prepare?.(m); return m;
}
/** What is left of a row of three when some are gone. */
export async function rest(without, hex, prepare) {
  const c = await compile({ meta: parked.meta, build: (k, d) => parked.build(k, d, { without }) }, 0), m = single(c), coats = []; m.name = 'moto-row';
  for (const [i, p] of c.list.entries()) if (p.slot === 'tint') { const was = p.mat, q = was.clone(); q.onBeforeCompile = was.onBeforeCompile; q.customProgramCacheKey = () => was.customProgramCacheKey(); q.color.set(hex); m.meshes[i].material = q; coats.push(q); }
  m.dispose = () => { m.removeFromParent(); for (const p of c.list) p.geo.dispose(); for (const q of coats) q.dispose(); }; await prepare?.(m); return m;
}
/** Lets go of all shapes: nobody is near a motorbike any more. */
export function forget() { for (const p of made.values()) p.then(c => { for (const q of c.list) q.geo.dispose(); }, () => {}); made.clear(); }
