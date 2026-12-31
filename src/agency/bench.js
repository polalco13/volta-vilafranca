// The workbench of the office: that of Casa dels Tarongers (src/tarongers/pile.js) with the finishes of Àngels & Vilars, and its name and emblem as solid brass.
import * as THREE from 'three';
import { Pile, bevel, cropped } from '../tarongers/pile.js';
import { EMBLEM, WORDMARK } from './brand.js';

/** Roughness, metal, light of its own, and the grain over it: 0.5 walnut, 1 weave, 1.5 limewash, 2 marble. The last ones lie in the sheet of paint.js. */
export const SLOTS = {
  walnut: [0.46, 0, 0, 0.5], fabric: [0.96, 0, 0, 1], wall: [0.94, 0, 0, 1.5], roof: [0.96, 0, 0, 1.5], marble: [0.14, 0, 0, 2],
  brass: [0.27, 1, 0, 0], matte: [0.74, 0, 0, 0], gloss: [0.16, 0, 0, 0], leaf: [0.46, 0, 0, 0], light: [0.6, 0, 1, 0],
  stone: [0.15, 0, 0, 0], parquet: [0.5, 0, 0, 0], prints: [0.62, 0, 0, 0], photos: [0.3, 0, 0.16, 0], brand: [0.38, 0, 0.02, 0], screens: [0.2, 0, 0.3, 0], rug: [1, 0, 0, 0], shadow: [1, 0, 0, 0],
};
/** Metres that one copy of the grain covers, and the colour a slot has before its tint. */
const TILE = { walnut: 1, wall: 4, roof: 4, marble: 1.6, fabric: 0.25 };
const BASE = Object.fromEntries(Object.entries({ brass: ['#c9a566', 0.9], light: ['#ffcf94', 1], roof: ['#ffffff', 1.35], screens: ['#ffffff', 0.7] }).map(([k, [c, l]]) => [k, new THREE.Color(c).multiplyScalar(l)]));
const ink = new THREE.Color();

export class Bench extends Pile {
  add(slot, g, tint = '#ffffff', light) { super.add(slot, g, BASE[slot] ? ink.set(tint).multiply(BASE[slot]).clone() : tint, light); }
  /** rows: cuts along the height, for boxes that a lamp grazes from above. */
  box(slot, x, y, z, a, h, d, tint, o = {}) {
    const g = o.r ? bevel(a, h, d, o.r) : new THREE.BoxGeometry(a, h, d, 1, o.rows ?? 1, 1); this.metric(slot, g, a, h, d);
    if (o.turn) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.turn)));
    this.add(slot, g.translate(x, y, z), tint, o.light);
  }
  /** Every piece is cut from another part of its grain, walnut along the longest side. */
  metric(slot, g, a, h, d) {
    const tile = TILE[slot]; if (!tile) return;
    const uv = g.attributes.uv, per = uv.count / 6, long = Math.max(a, h, d), ou = this.rnd(), ov = this.rnd();
    for (let i = 0; i < uv.count; i++) {
      const [w, v] = [[d, h], [d, h], [a, d], [a, d], [a, h], [a, h]][Math.floor(i / per)], s = uv.getX(i) * w / tile + ou, r = uv.getY(i) * v / tile + ov;
      if (slot === 'walnut' && w === long && v !== long) uv.setXY(i, r, s); else uv.setXY(i, s, r);
    }
  }
  /** The soft dark a piece leaves on the floor. */
  contact(x, z, a, d, y = 0.01) { this.add('shadow', new THREE.PlaneGeometry(a, d).rotateX(-Math.PI / 2).translate(x, y, z)); }
}

/** A flat picture w by h at (u, y, w), its face to the street; turn: counter-clockwise from above. */
export const plate = (a, h, u, y, w, turn = 0) => new THREE.PlaneGeometry(a, h).rotateY(turn).translate(u, y, -w);
/** One that lies, its top away from the street. */
export const flat = (a, b, f, back, y) => new THREE.PlaneGeometry(b - a, back - f).rotateX(-Math.PI / 2).translate((a + b) / 2, y, -(f + back) / 2);
export { cropped };

// ---- the name and the emblem
const commands = d => [...d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)].map(([, op, n]) => [op, n.trim() ? n.trim().split(/[\s,]+/).map(Number) : []]);
let shapes = null;
function outlines() {
  if (shapes) return shapes; const path = new THREE.ShapePath(), x = n => n - WORDMARK.width / 2;
  for (const [op, n] of commands(WORDMARK.d)) { if (op === 'M') path.moveTo(x(n[0]), -n[1]); else if (op === 'L') path.lineTo(x(n[0]), -n[1]); else if (op === 'Q') path.quadraticCurveTo(x(n[0]), -n[1], x(n[2]), -n[3]); }
  return shapes = path.toShapes();
}
/** Flat letters, capitals `cap` metres high, facing +z; the middle of the line they stand on is the origin. */
export const flatName = (cap, curve = 3) => new THREE.ShapeGeometry(outlines(), curve).scale(cap / WORDMARK.cap, cap / WORDMARK.cap, 1);
/** Solid letters with a broken edge. */
export function solidName(cap, depth) {
  const k = cap / WORDMARK.cap;
  return new THREE.ExtrudeGeometry(outlines(), { depth: depth / k, curveSegments: 3, bevelEnabled: true, bevelThickness: 0.007 / k, bevelSize: 0.005 / k, bevelOffset: -0.002 / k, bevelSegments: 1 }).scale(k, k, k);
}
/** The emblem bent from rod: add(shape) gets each piece, facing +z round the origin. */
export function emblemRods(add, size, r, curve = 9) {
  const k = size / 24, p = (x, y) => new THREE.Vector3((x - 12) * k, (12 - y) * k, 0); let at = p(0, 0);
  for (const [op, n] of commands(EMBLEM)) {
    const end = p(...n.slice(-2));
    if (op === 'L') add(new THREE.TubeGeometry(new THREE.LineCurve3(at, end), 1, r, 6)); if (op === 'C') add(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(at, p(n[0], n[1]), p(n[2], n[3]), end), curve, r, 6));
    add(new THREE.SphereGeometry(r * 1.02, 6, 4).translate(end.x, end.y, 0)); at = end;
  }
}
