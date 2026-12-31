import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Smooth bodywork for the motorbike: skins through a net of points, hulls through sections, tubes and turned pieces. Axes of the drawing: x forwards, y up from the road, z to the right, metres. Ported from my own game, Barcelona Open City. */
const cr = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
/** The point t (0 to 1) of the smooth curve through pts; closed: it comes back to the first. */
function along(pts, t, closed = false) {
  const n = closed ? pts.length : pts.length - 1, f = Math.min(Math.max(t, 0), 1) * n, i = Math.min(Math.floor(f), n - 1), k = f - i, at = j => closed ? pts[(j % n + n) % n] : pts[Math.min(Math.max(j, 0), n)];
  const ext = (j, near, far) => closed || j >= 0 && j <= n ? at(j) : near.map((v, q) => 2 * v - far[q]), b = at(i), c = at(i + 1), a = ext(i - 1, b, c), d = ext(i + 2, c, b); return [0, 1, 2].map(q => cr(a[q], b[q], c[q], d[q], k));
}
/** The surface through rows of points, all of the same length: u along a row, v from the first row to the last. */
export const surface = (rows, closed = false) => (u, v) => along(rows.map(r => along(r, u, closed)), v);

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), I = new THREE.Vector3();
/** Turns the triangles round. */
export function flip(g) {
  const ix = g.index; if (ix) { for (let i = 0; i < ix.count; i += 3) { const b = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b); } return g; }
  for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const b = a.getComponent(i + 1, k); a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, b); } return g;
}
const facing = (g, inside) => { const p = g.attributes.position, ix = g.index; let sum = 0; I.set(...inside); for (let t = 0; t < ix.count; t += 3) { A.fromBufferAttribute(p, ix.getX(t)); B.fromBufferAttribute(p, ix.getX(t + 1)).sub(A); C.fromBufferAttribute(p, ix.getX(t + 2)).sub(A); sum += B.cross(C).dot(A.sub(I)); } return sum; };
/** A piece of a surface that faces away from the point inside. lift: metres out along its own normal. */
export function patch(s, nu, nv, inside, o = {}) {
  const [u0, u1] = o.u ?? [0, 1], [v0, v1] = o.v ?? [0, 1], w = nu + 1, pos = new Float32Array(w * (nv + 1) * 3), idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.set(s(u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv), (j * w + i) * 3);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w; idx.push(a, c, b, b, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); if (facing(g, inside) < 0) flip(g); g.computeVertexNormals(); const n = g.attributes.normal, p = g.attributes.position;
  if (o.closed) for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu; A.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, A.x, A.y, A.z); n.setXYZ(b, A.x, A.y, A.z); }
  if (o.lift) for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * o.lift, p.getY(i) + n.getY(i) * o.lift, p.getZ(i) + n.getZ(i) * o.lift); return g;
}
/** The inner side of a sheet. */
export function lining(g, depth = .005) { const r = g.clone(), p = r.attributes.position, n = r.attributes.normal; for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i) - n.getX(i) * depth, p.getY(i) - n.getY(i) * depth, p.getZ(i) - n.getZ(i) * depth); n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); } return flip(r); }
/** The same piece on the other side of the bike. */
export function mirror(g) { const r = g.clone(), p = r.attributes.position, n = r.attributes.normal; for (let i = 0; i < p.count; i++) { p.setZ(i, -p.getZ(i)); n.setZ(i, -n.getZ(i)); } return flip(r); }
export const two = g => [g, mirror(g)];

const RING = 16, pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
/** A section of a long body: [x, height of its middle, half width, up, down, exponent (2 an ellipse, 5 almost a box), how much wider towards the top]. */
const ring = ([x, y, half, up, down, e = 2.4, taper = 0]) => Array.from({ length: RING }, (_, i) => { const a = i / RING * Math.PI * 2, c = pw(Math.cos(a), 2 / e), d = pw(Math.sin(a), 2 / e); return [x, y + d * (d > 0 ? up : down), half * c * (1 + taper * d)]; });
export const hull = secs => surface(secs.map(ring), true);
/** A solid body through sections, closed at both ends. */
export function solid(secs, nu = 32, nv = 24) {
  const s = hull(secs), m = secs[secs.length >> 1], mid = [m[0], m[1], 0], out = [patch(s, nu, nv, mid, { closed: true })];
  for (const [end, q] of [[0, secs[0]], [1, secs[secs.length - 1]]]) { const c = [q[0], q[1] + (q[3] - q[4]) * .3, 0]; out.push(patch((u, v) => s(u, end).map((p, i) => c[i] + (p - c[i]) * v), nu, 1, mid, { v: [.001, 1] })); } return out;
}
export const tube = (pts, r, seg = 9, each = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), (pts.length - 1) * each, r, seg, false);
/** A straight bar, or a cone: r0 at a, r1 at b. */
export function bar(a, b, r0, r1 = r0, seg = 12) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); }
/** A box with round edges, tilted in the plane of the bike. */
export function rbox(lx, ly, lz, at, r = .008, tilt = 0) { const g = new RoundedBoxGeometry(lx, ly, lz, 1, Math.min(r, lx / 2.01, ly / 2.01, lz / 2.01)); if (tilt) g.rotateZ(tilt); return g.translate(...at); }
/** Turned about the z axis: [radius, z]. */
export const lathe = (profile, n = 32, at = [0, 0, 0]) => new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2).translate(...at);
/** Makes a turned piece face away from the point inside. */
export function outward(g, inside) {
  if (facing(g, inside) < 0) flip(g); const p = g.attributes.position, n = g.attributes.normal, ix = g.index; let agree = 0;
  for (let t = 0; t < ix.count; t += 3) { A.fromBufferAttribute(p, ix.getX(t)); B.fromBufferAttribute(p, ix.getX(t + 1)).sub(A); C.fromBufferAttribute(p, ix.getX(t + 2)).sub(A); agree += B.cross(C).dot(A.fromBufferAttribute(n, ix.getX(t))); }
  if (agree < 0) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g;
}
/** A round cover on one side of the engine that stands out by h. */
export function cover(r, h, at, side, n = 28) { const g = outward(lathe([[r, 0], [r, h * .55], [r * .95, h * .88], [r * .86, h], [r * .5, h * 1.04], [.0001, h * 1.05]], n), [0, 0, h * .3]); return (side > 0 ? g : mirror(g)).translate(...at); }
/** A flat piece cut out along an outline of x, y. */
export function plate(outline, t, z) { const b = Math.min(.003, t / 3), g = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(q => new THREE.Vector2(...q))), { depth: t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 4 }); return g.translate(0, 0, z - t / 2 + b); }
