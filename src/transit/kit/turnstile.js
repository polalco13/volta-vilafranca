// The old row of gates of the metro, still there in 2020 at Verdaguer, Plaça de Sants, Espanya and in the hall of the mosaics at Sagrada Família: cream boxes with a tripod of steel, and beside them the lanes out between rails. A hall asks for it with `old: 'curls'` or `old: 'bars'` in its facts, by the kind of rail.
import * as THREE from 'three'; import { Shape } from './shape.js'; import { surface } from './surface.js';
const TURN = Math.PI * 2 / 3, AXIS = new THREE.Vector3(1, -1, 0).normalize();

/** A rail from a to b ([x, z]), floor at y: two posts, a flat top, and between them curls of cast metal or upright bars. */
export function lane(k, a, b, y, f, curls) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], at = (s, h) => [a[0] + u[0] * s, y + h, a[1] + u[1] * s], bar = (s, h, t, g, r = .011) => k.rod(at(s, h), at(t, g), r, f, 5);
  for (const s of [.02, L - .02]) k.rod(at(s, 0), at(s, .98), .026, f, 6); bar(0, .96, L, .96, .024); bar(0, .14, L, .14, .016); bar(0, .8, L, .8, .012);
  if (!curls) { for (let s = .14; s < L - .08; s += .12) bar(s, .14, s, .8); return; }
  const n = Math.max(1, Math.round(L / .44)), w = L / n, r = Math.min(.19, w * .42); for (let i = 0; i < n; i++) { const c = (i + .5) * w; for (const [m, d, R] of [[.31, 1, r * .82], [.61, -1, r * .82]]) { let p = null; for (let j = 0; j <= 9; j++) { const g = j / 9 * 5.4 + (d > 0 ? .5 : 3.6), q = R * (1 - j / 9 * .45), v = at(c + Math.cos(g) * q, m + Math.sin(g) * q); if (p) k.rod(p, v, .012, f, 4); p = v; } } bar(c - w / 2 + .01, .14, c - w / 2 + .01, .8); }
}
/** The boxes of the row and its lanes, drawn in the room of the hall. d: { y, gz, g0, nG, pitch, rest: [[x0, x1], ...] }. */
export function turnstiles(k, S, { y, gz, g0, nG, pitch, rest }, curls) {
  const f = S.finishes, body = f.add({ kind: 'paint', color: '#d9d5c8', gloss: .45 }), foot = f.add({ kind: 'paint', color: '#2b2d2e', gloss: .4 }), head = f.add({ kind: 'metal', color: '#8d9192', gloss: .55 }), slot = f.add({ kind: 'paint', color: '#17181a', gloss: .6 }), red = f.add({ kind: 'paint', color: '#c4161c', gloss: .5 }), steel = f.add({ kind: 'metal', color: '#c3c5c2', gloss: .7 });
  for (let j = 0; j <= nG; j++) { const x = g0 + j * pitch, w = .13; k.box(x - w, y, gz - .62, x + w, y + .12, gz + .62, foot, 'yY'); k.box(x - w, y + .12, gz - .62, x + w, y + .9, gz + .62, body, 'yY');
    k.quad([x - w, y + .9, gz + .62], [x + w, y + .9, gz + .62], [x + w, y + 1.02, gz + .42], [x - w, y + 1.02, gz + .42], head).quad([x - w, y + 1.02, gz + .42], [x + w, y + 1.02, gz + .42], [x + w, y + 1.02, gz - .42], [x - w, y + 1.02, gz - .42], head).quad([x - w, y + 1.02, gz - .42], [x + w, y + 1.02, gz - .42], [x + w, y + .9, gz - .62], [x - w, y + .9, gz - .62], head);
    for (const e of [-1, 1]) { const X = x + e * w, P = [[X, y + .9, gz + .62], [X, y + .9, gz - .62], [X, y + 1.02, gz - .42], [X, y + 1.02, gz + .42]]; k.quad(...(e > 0 ? P : P.reverse()), body); }
    k.box(x - w + .02, y + .66, gz - .626, x + w - .02, y + .82, gz - .62, slot, 'Z'); k.box(x - w + .02, y + .6, gz - .626, x + w - .02, y + .65, gz - .62, red, 'Z'); if (j < nG) k.rod([x + w, y + .84, gz], [x + w + .06, y + .8, gz], .06, slot, 10, .05, true); }
  for (const [a, b] of rest) { lane(k, [a + .02, gz], [b, gz], y, steel, curls); const n = Math.floor((b - a) / .8); for (let i = 0; i < n; i++) { const x = b - i * (b - a) / n; if (x - a > .3) lane(k, [x, gz - .62], [x, gz + .62], y, steel, curls); } }
}
/** The arms, one tripod for each gate: an InstancedMesh in the frame of the hall, its floor at 0, and turn(j, open) for gate j. */
export function arms(S, light, { gz, g0, nG, pitch }) {
  const f = S.finishes, steel = f.add({ kind: 'metal', color: '#c9ccca', gloss: .8 }), one = new Shape(), v = new THREE.Vector3(), M = new THREE.Matrix4(); for (let i = 0; i < 3; i++) { v.set(1, 0, 0).applyAxisAngle(AXIS, i * TURN); one.rod([0, 0, 0], [v.x * .5, v.y * .5, v.z * .5], .017, steel, 7, .017, true); }
  const mesh = new THREE.InstancedMesh(one.geometry(), surface(f, light), Math.max(0, nG)); mesh.frustumCulled = false;
  return { mesh, turn(j, open) { M.makeRotationAxis(AXIS, open * TURN).setPosition(g0 + j * pitch + .17, .82, gz); mesh.setMatrixAt(j, M); mesh.instanceMatrix.needsUpdate = true; } };
}
