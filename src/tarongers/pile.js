// The workbench for the rooms of Casa dels Tarongers. src/shapes.js makes loose triangles in one colour; the cloths, curtains, tiles and boards in here need corners that share a normal, and a place in a picture.
// Every piece is made in its own frame (x across, z towards whoever looks at it) and put into that of the house with Pile.at. A slot says what it is made of: src/tarongers/finish.js.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);

/** The same row of chances for the same seed. */
export const seeded = seed => { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/** How each slot behaves: roughness, metal, light of its own, and which grain lies over it (1 wood, 2 weave). */
export const SLOT = {
  wall: [0.94, 0, 0, 0], roof: [0.96, 0, 0, 0], matte: [0.78, 0, 0, 0], gloss: [0.14, 0, 0, 0], stone: [0.24, 0, 0, 0], leaf: [0.46, 0, 0, 0], metal: [0.3, 1, 0, 0], mirror: [0.05, 1, 0, 0],
  wood: [0.5, 0, 0, 1], fabric: [0.96, 0, 0, 2], light: [0.6, 0, 1, 0], tile: [0.2, 0, 0, 0], print: [1, 0, 0, 0], art: [0.6, 0, 0, 0], floor: [0.55, 0, 0, 0], glass: [0.06, 0, 0, 0], fire: [1, 0, 0, 0],
};
/** Metres that one copy of the grain covers. */
const TILE = { wood: 1, fabric: 0.25, floor: 2.4 };
/** Colours reach up to this: embers and lit shades are brighter than white. Stored as a share of it. */
export const BRIGHT = 3;

export class Pile {
  /** room(u, w): leaves count only where they fit, so that no plant grows through a wall. */
  constructor(room) { this.room = room; this.parts = new Map(); this.frame = new THREE.Matrix4(); this.rnd = seeded(1914); }

  /** What f adds lies in the frame at (u, y, w), turned by yaw. */
  at(u, y, w, yaw, f) {
    const before = this.frame;
    this.frame = before.clone().multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(u, y, -w));
    f();
    this.frame = before;
  }

  /** light(place, normal, uv): how bright each corner is, in the frame of the piece. */
  add(slot, g, tint = '#ffffff', light) {
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    const { position, normal, uv } = g.attributes, n = position.count, c = new THREE.Color(tint), colors = new Float32Array(n * 3), p = new THREE.Vector3(), q = new THREE.Vector3(), t = new THREE.Vector2();
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    if (light) for (let i = 0; i < n; i++) { const k = light(p.fromBufferAttribute(position, i), q.fromBufferAttribute(normal, i), t.fromBufferAttribute(uv, i)); for (let j = 0; j < 3; j++) colors[i * 3 + j] *= k; }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.applyMatrix4(this.frame);
    if (slot === 'leaf' && this.room) for (let i = 0; i < n; i++) if (!this.room(position.getX(i), -position.getZ(i))) return;
    if (!this.parts.has(slot)) this.parts.set(slot, []);
    this.parts.get(slot).push(g);
  }

  /** A box by its middle and size, the picture in metres. r: round edges; turn: angles. */
  box(slot, x, y, z, a, h, d, tint, o = {}) {
    const g = o.r ? bevel(a, h, d, o.r) : new THREE.BoxGeometry(a, h, d);
    this.metric(slot, g, a, h, d);
    if (o.turn) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.turn)));
    this.add(slot, g.translate(x, y, z), tint, o.light);
  }
  /** Every piece is cut from another part of the plank, the grain along its longest side. */
  metric(slot, g, a, h, d) {
    const tile = TILE[slot];
    if (!tile) return;
    const uv = g.attributes.uv, per = uv.count / 6, long = Math.max(a, h, d), ou = this.rnd(), ov = this.rnd();
    for (let i = 0; i < uv.count; i++) {
      const [w, v] = [[d, h], [d, h], [a, d], [a, d], [a, h], [a, h]][Math.floor(i / per)], s = uv.getX(i) * w / tile + ou, r = uv.getY(i) * v / tile + ov;
      if (slot === 'wood' && w === long && v !== long) uv.setXY(i, r, s); else uv.setXY(i, s, r);
    }
  }

  rod(mat, a, b, r, r1 = r, tint, sides = 8) {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p);
    const g = new THREE.CylinderGeometry(r1, r, d.length(), sides);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    this.add(mat, g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), tint);
  }
  /** A turned body: profile [radius, height] from the bottom up. */
  turned(mat, x, y, z, profile, tint, sides = 18, light) {
    const g = new THREE.LatheGeometry(profile.map(([r, v]) => new THREE.Vector2(r, v)), sides);
    // Where the profile touches the axis, half of the triangles have no area.
    const n = profile.length, axis = (i) => profile[i % n][0] === 0, index = g.index.array, keep = [];
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
      if (![[a, b], [b, c], [c, a]].some(([q, r]) => q % n === r % n && axis(q))) keep.push(a, b, c);
    }
    g.setIndex(keep);
    this.add(mat, g.translate(x, y, z), tint, light);
  }
  ball(mat, x, y, z, r, tint, k = [1, 1, 1], n = 10) {
    this.add(mat, new THREE.SphereGeometry(r, n, Math.ceil(n * 0.65)).scale(...k).translate(x, y, z), tint);
  }
  ring(mat, x, y, z, r, t, tint, flat = true, sides = 22) {
    const g = new THREE.TorusGeometry(r, t, 5, sides);
    if (flat) g.rotateX(Math.PI / 2);
    this.add(mat, g.translate(x, y, z), tint);
  }
  /** A sheet that shows a part of a picture and faces +z. */
  sheet(mat, crop, a, h, m, tint) {
    this.add(mat, cropped(new THREE.PlaneGeometry(a, h), crop).applyMatrix4(m), tint);
  }
}

/** Melts shapes of several slots into one. L: [[slot, shapes], ...]. table: how the slots behave. */
export function melt(L, table = SLOT) {
  let n = 0, m = 0;
  for (const [, G] of L) for (const g of G) { n += g.attributes.position.count; m += g.index.count; }
  if (!n) return null;
  const P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint16Array(n * 4), T = new Float32Array(n * 2), K = new Uint8Array(n * 4), I = new Uint32Array(m), full = 65535 / BRIGHT;
  let o = 0, e = 0;
  for (const [slot, G] of L) {
    const k = table[slot].map((v, i) => i < 3 ? Math.round(v * 255) : v * 100);
    for (const g of G) {
      const a = g.attributes, c = a.position.count, ix = g.index.array;
      P.set(a.position.array.subarray(0, c * 3), o * 3); T.set(a.uv.array.subarray(0, c * 2), o * 2);
      for (let i = 0; i < c; i++) { const j = (o + i) * 4; for (let q = 0; q < 3; q++) { N[j + q] = Math.round(a.normal.array[i * 3 + q] * 127); C[j + q] = Math.min(65535, a.color.array[i * 3 + q] * full); } C[j + 3] = 65535; K.set(k, j); }
      for (let i = 0; i < ix.length; i++) I[e + i] = ix[i] + o;
      o += c; e += ix.length;
    }
  }
  const g = new THREE.BufferGeometry(), set = (name, A, size, whole) => g.setAttribute(name, new THREE.BufferAttribute(A, size, whole));
  set('position', P, 3); set('normal', N, 4, true); set('color', C, 4, true); set('uv', T, 2); set('aK', K, 4, true); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

/** Where a sheet goes: place and turns. */
export const put = (x, y, z, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
export const FLAT = -Math.PI / 2;
/** Moves the 0..1 uv of a shape to a part of a picture: x, y, width, height in fractions, y down. */
export function cropped(g, crop) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, crop[0] + uv.getX(i) * crop[2], 1 - crop[1] - (1 - uv.getY(i)) * crop[3]);
  return g;
}
/** A box with round edges; the faces in the order of BoxGeometry. */
export function bevel(a, h, d, r) {
  const g = new THREE.BoxGeometry(a, h, d, 3, 3, 3), { position: p, normal: n, uv } = g.attributes;
  const half = [a / 2, h / 2, d / 2], q = [0, 0, 0], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    let l = 0;
    for (let k = 0; k < 3; k++) {
      const at = p.getComponent(i, k), s = Math.sign(at), edge = Math.abs(at) > half[k] * 0.9;
      q[k] = edge ? s * (half[k] - r) : s * (half[k] - r);
      v.setComponent(k, edge ? s : 0);
      l += edge ? 1 : 0;
    }
    v.divideScalar(Math.sqrt(l || 1));
    p.setXYZ(i, q[0] + v.x * r, q[1] + v.y * r, q[2] + v.z * r);
    n.setXYZ(i, v.x, v.y, v.z);
    const face = Math.floor(i / (p.count / 6)), [s, t] = [[2, 1], [2, 1], [0, 2], [0, 2], [0, 1], [0, 1]][face];
    uv.setXY(i, p.getComponent(i, s) / (2 * half[s]) + 0.5, p.getComponent(i, t) / (2 * half[t]) + 0.5);
  }
  return g;
}
/** Soft normals between vertices that meet (the faces of a bent box are loose). */
export function smooth(g) {
  const p = g.attributes.position, idx = g.index, sum = new Map();
  const key = (i) => `${Math.round(p.getX(i) * 5e3)},${Math.round(p.getY(i) * 5e3)},${Math.round(p.getZ(i) * 5e3)}`;
  const [a, b, c] = [0, 0, 0].map(() => new THREE.Vector3());
  for (let i = 0; i < idx.count; i += 3) {
    const [i0, i1, i2] = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)];
    a.fromBufferAttribute(p, i0);
    b.fromBufferAttribute(p, i1).sub(a);
    c.fromBufferAttribute(p, i2).sub(a);
    b.cross(c);
    for (const k of [i0, i1, i2]) {
      const q = key(k), v = sum.get(q);
      if (v) v.add(b);
      else sum.set(q, b.clone());
    }
  }
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    a.copy(sum.get(key(i)) ?? a.set(0, 1, 0)).normalize();
    n.setXYZ(i, a.x, a.y, a.z);
  }
  return g;
}
/** A seat or back cushion: soft edges, swollen above and in front, with a crease or two. */
export function cushion(a, h, d, r, crown, seed = 1, n = 7) {
  const g = new THREE.BoxGeometry(2, 2, 2, n, 4, n), p = g.attributes.position, uv = g.attributes.uv;
  const spread = (t) => Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.9);
  const half = new THREE.Vector3(a / 2, h / 2, d / 2), core = half.clone().subScalar(r), low = core.clone().negate(), q = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = spread(p.getX(i)), y = spread(p.getY(i)), z = spread(p.getZ(i));
    q.set(x, y, z).multiply(half);
    c.copy(q).clamp(low, core);
    q.sub(c);
    if (q.lengthSq() > 0) q.setLength(r);
    q.add(c);
    const soft = ((1 - x * x) * (1 - z * z)) ** 0.7;
    if (y > 0) q.y += y * (crown * soft + 0.006 * soft * Math.sin(x * 4.1 + seed * 2.3) * Math.sin(z * 3.7 + seed));
    if (z > 0) q.z += crown * 0.5 * z * ((1 - x * x) * (1 - y * y)) ** 0.7;
    p.setXYZ(i, q.x, q.y, q.z);
    uv.setXY(i, (q.x + q.y * 0.3) * 4, (q.z + q.y) * 4);
  }
  return smooth(g);
}
/** A loose pillow: two cloths sewn at the rim, with pointed corners. uv 0..1, or in metres with `metric`. */
export function pillow(a, h, t, metric = true, n = 8) {
  const g = new THREE.BoxGeometry(2, 2, 2, n, n, 1), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), k = Math.max(0, (1 - x ** 4) * (1 - y ** 4)) ** 0.55;
    p.setXYZ(i, x * a / 2 * (1 - 0.09 * (1 - y * y)), y * h / 2 * (1 - 0.09 * (1 - x * x)), p.getZ(i) * (t / 2) * k);
    if (metric) uv.setXY(i, x * a * 2, y * h * 2);
    else uv.setXY(i, x / 2 + 0.5, y / 2 + 0.5);
  }
  return smooth(g);
}
/** The cord sewn round a cushion. */
export function piping(a, d, r, y, t = 0.006) {
  const pts = [];
  for (const [sx, sz, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    for (let i = 0; i <= 3; i++) {
      const k = (from + i / 3) * Math.PI / 2;
      pts.push(new THREE.Vector3(sx * (a / 2 - r) + Math.cos(k) * r, y, sz * (d / 2 - r) + Math.sin(k) * r));
    }
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.3), 40, t, 4, true);
}
/** A tube through some points: bent legs, handles, taps. */
export function tube(points, r, n = 14, sides = 6) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), n, r, sides);
}
/** Cloth that falls over a path [x, y], `wide` in z, with soft folds. uv 0..1. */
export function drape(path, wide, wave = 0.008, seed = 1, cols = 12) {
  const curve = new THREE.CatmullRomCurve3(path.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'), n = path.length * 4;
  const pos = [], uv = [], idx = [], p = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    curve.getPoint(i / n, p);
    curve.getTangent(i / n, t);
    for (let j = 0; j <= cols; j++) {
      const s = j / cols, k = wave * (Math.sin(s * 19 + seed * 3 + i * 0.12) + 0.6 * Math.sin(s * 37 + seed)) * (0.4 + 0.6 * Math.abs(t.y));
      pos.push(p.x - t.y * k, p.y + t.x * k, (s - 0.5) * wide * (1 + 0.012 * Math.sin(i + seed)));
      uv.push(s, 1 - i / n);
      if (i && j) {
        const a = i * (cols + 1) + j;
        idx.push(a - cols - 2, a - 1, a - cols - 1, a - 1, a, a - cols - 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** A curtain with its folds; `tie`: gathered at that part of its height, towards `side`. */
export function curtain(a, h, seed = 1, tie = 0, side = 1) {
  const n = Math.round(a / 0.018), rows = tie ? 8 : 4, g = new THREE.PlaneGeometry(a, h, n, rows), { position: p, normal, uv } = g.attributes;
  const deep = 0.042;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) / h + 0.5, t = x * 62 + seed + 0.5 * Math.sin(x * 11 + seed);
    const loose = 0.75 + 0.35 * (1 - y);
    const pinch = tie ? Math.exp(-(((y - tie) / 0.2) ** 2)) * 0.62 + (y < tie ? 0.22 : 0) : 0;
    p.setXYZ(i, THREE.MathUtils.lerp(x, side * a * 0.4, pinch), p.getY(i), Math.sin(t) * deep * loose * (1 - pinch * 0.4));
    const s = -Math.cos(t) * 2.2, q = Math.hypot(s, 1);
    normal.setXYZ(i, s / q, 0, 1 / q);
    uv.setXY(i, x * 8, p.getY(i) * 4);
  }
  return g;
}
/** A leaf with a rib: a strip of n pieces that bends down and folds a little along the middle. */
export function blade(len, wide, bend, fold, n = 4, blunt = 1) {
  const pos = [], uv = [], idx = [];
  let y = 0, z = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = bend * t, w = wide / 2 * Math.sin(Math.PI * Math.min(1, t ** blunt * 0.97 + 0.03)) ** 0.8;
    if (i) {
      y -= Math.sin(a) * len / n;
      z += Math.cos(a) * len / n;
    }
    pos.push(-w, y + w * fold, z, 0, y, z, w, y + w * fold, z);
    uv.push(0, t, 0.5, t, 1, t);
    if (i) {
      const k = i * 3;
      idx.push(k - 3, k, k - 2, k, k + 1, k - 2, k - 2, k + 1, k - 1, k + 1, k + 2, k - 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Points a leaf from `at` along `dir`. */
export function aim(g, at, dir, roll = 0) {
  const z = dir.clone().normalize(), x = new THREE.Vector3().crossVectors(UP, z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
  return g.rotateZ(roll).applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(at));
}
/** The rib is a little lighter, the tip a little brighter. */
export const vein = (_p, _n, uv) => (Math.abs(uv.x - 0.5) < 0.1 ? 1.2 : 0.82) * (0.85 + 0.3 * uv.y);
/** A flat wall from x0 to x1 with its holes: windows { x, y, w, h } or arches that reach the floor { x, r, spring, rise }. uv in metres / 4. */
export function wallShape(x0, x1, top, holes = [], from = 0) {
  const s = new THREE.Shape();
  s.moveTo(x0, from);
  for (const o of [...holes].sort((a, b) => a.x - b.x)) {
    if (!('r' in o)) continue;
    s.lineTo(o.x - o.r, from);
    s.lineTo(o.x - o.r, o.spring);
    if (o.rise) s.absellipse(o.x, o.spring, o.r, o.rise, Math.PI, 0, true);
    else s.lineTo(o.x + o.r, o.spring);
    s.lineTo(o.x + o.r, from);
  }
  s.lineTo(x1, from);
  s.lineTo(x1, top);
  s.lineTo(x0, top);
  s.closePath();
  for (const o of holes) {
    if ('r' in o) continue;
    const q = new THREE.Path();
    q.moveTo(o.x - o.w / 2, o.y);
    q.lineTo(o.x - o.w / 2, o.y + o.h);
    q.lineTo(o.x + o.w / 2, o.y + o.h);
    q.lineTo(o.x + o.w / 2, o.y);
    q.closePath();
    s.holes.push(q);
  }
  return scaleUv(new THREE.ShapeGeometry(s, 14), 1 / 4);
}
export function scaleUv(g, k) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k);
  return g;
}
/** Jambs and moulding of an arch that reaches the floor, `depth` towards -z. */
export function archTrim(r, spring, rise, lip, depth) {
  const s = new THREE.Shape();
  s.moveTo(-r - lip, 0);
  s.lineTo(-r - lip, spring);
  s.absellipse(0, spring, r + lip, rise + lip, Math.PI, 0, true);
  s.lineTo(r + lip, 0);
  s.lineTo(r, 0);
  s.lineTo(r, spring);
  s.absellipse(0, spring, r, rise, 0, Math.PI, false);
  s.lineTo(-r, 0);
  s.closePath();
  return scaleUv(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -depth), 1 / 4);
}
