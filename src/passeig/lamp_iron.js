import * as THREE from 'three';

const colour = new THREE.Color();

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Two planes of the lamp: (a, b, c) = (along, up, across). SIDE holds the arm, FRONT(z) the scrolls seen from the road. */
export const SIDE = (a, b, c) => [c, b, a];
export const FRONT = (z, sign = 1) => (a, b, c) => [a * sign, b, z + c];

/** A smooth line through the points, cut so that no chord strays more than `slack` metres from the curve. */
export function course(points, slack = 0.0022) {
  const P = [points[0].map((v, i) => 2 * v - points[1][i]), ...points, points.at(-1).map((v, i) => 2 * v - points.at(-2)[i])],
    fine = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [a, b, c, d] = P.slice(i - 1, i + 3);
    for (let j = 0; j < 8; j++) {
      const t = j / 8;
      fine.push(b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)));
    }
  }
  fine.push(points.at(-1));
  const way = i => fine[i + 1].map((v, n) => v - fine[i][n]),
    out = [fine[0]];
  let angle = 0,
    run = 0;
  for (let i = 1; i < fine.length - 1; i++) {
    const p = way(i - 1),
      q = way(i),
      lp = Math.hypot(...p),
      lq = Math.hypot(...q);
    angle += Math.acos(Math.min(1, Math.max(-1, p.reduce((s, v, n) => s + v * q[n], 0) / (lp * lq || 1))));
    run += lp;
    if (angle < 0.75 && ((run + lq) * angle) / 8 < slack) continue;
    out.push(fine[i]);
    angle = run = 0;
  }
  out.push(fine.at(-1));
  return out;
}

/** Collects triangles with their own normals and colours. */
export class Smith {
  constructor(iron, worn) {
    this.iron = iron;
    this.worn = worn;
    this.p = [];
    this.n = [];
    this.c = [];
  }

  tri(a, b, c, na, nb, nc, hex = this.iron) {
    const facing = dot(cross(minus(b, a), minus(c, a)), plus(plus(na, nb), nc));
    this.p.push(...a, ...(facing < 0 ? c : b), ...(facing < 0 ? b : c));
    this.n.push(...na, ...(facing < 0 ? nc : nb), ...(facing < 0 ? nb : nc));
    colour.set(hex);
    for (let i = 0; i < 3; i++) this.c.push(colour.r, colour.g, colour.b);
  }

  quad(a, b, c, d, na, nb, nc, nd, hex) {
    this.tri(a, b, c, na, nb, nc, hex);
    this.tri(a, c, d, na, nc, nd, hex);
  }

  /** A flat strap that stands on edge along a line in a plane. `size(u)` narrows it towards its end. */
  strap(line, map, { wide = 0.045, thick = 0.012, at = 0, slack, size = () => 1, face, edge } = {}) {
    const P = course(line, slack),
      zero = map(0, 0, 0),
      to = (a, b, c) => minus(map(a, b, c), zero),
      over = to(0, 0, 1),
      under = to(0, 0, -1),
      rows = P.map((p, i) => {
        const a = P[Math.max(0, i - 1)],
          b = P[Math.min(P.length - 1, i + 1)],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
          s = size(i / (P.length - 1)),
          h = (thick / 2) * Math.min(1, s * 1.6),
          w = (wide / 2) * s,
          corner = (k, c) => map(p[0] + n[0] * h * k, p[1] + n[1] * h * k, at + c * w);
        return { q: [corner(1, -1), corner(1, 1), corner(-1, 1), corner(-1, -1)], n: to(n[0], n[1], 0), m: to(-n[0], -n[1], 0), t: to((b[0] - a[0]) / l, (b[1] - a[1]) / l, 0) };
      });
    for (let i = 0; i < rows.length - 1; i++) {
      const r = rows[i],
        s = rows[i + 1];
      this.quad(r.q[0], r.q[1], s.q[1], s.q[0], r.n, r.n, s.n, s.n, face);
      this.quad(r.q[2], r.q[3], s.q[3], s.q[2], r.m, r.m, s.m, s.m, face);
      this.quad(r.q[1], r.q[2], s.q[2], s.q[1], over, over, over, over, edge ?? this.worn);
      this.quad(r.q[3], r.q[0], s.q[0], s.q[3], under, under, under, under, edge ?? this.worn);
    }
    for (const [r, k] of [[rows[0], -1], [rows.at(-1), 1]]) {
      const n = r.t.map(v => v * k);
      this.quad(...r.q, n, n, n, n, edge ?? this.worn);
    }
  }

  /** A strap that runs freely: points in space, `side` is the direction of its width at each point. */
  ribbon(points, side, { wide = 0.03, thick = 0.006, slack, size = () => 1, face } = {}) {
    const P = course(points, slack),
      rows = P.map((p, i) => {
        const t = unit(minus(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])),
          u = i / (P.length - 1),
          raw = typeof side === 'function' ? side(u) : side,
          s = unit(plus(raw, t, -dot(raw, t))),
          n = unit(cross(t, s)),
          w = (wide / 2) * size(u),
          corner = (a, b) => plus(plus(p, s, a * w), n, (b * thick) / 2);
        return { q: [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)], n, m: n.map(v => -v), s, r: s.map(v => -v), t };
      });
    for (let i = 0; i < rows.length - 1; i++) {
      const r = rows[i],
        s = rows[i + 1];
      this.quad(r.q[0], r.q[1], s.q[1], s.q[0], r.n, r.n, s.n, s.n, face);
      this.quad(r.q[2], r.q[3], s.q[3], s.q[2], r.m, r.m, s.m, s.m, face);
      this.quad(r.q[1], r.q[2], s.q[2], s.q[1], r.s, r.s, s.s, s.s, this.worn);
      this.quad(r.q[3], r.q[0], s.q[0], s.q[3], r.r, r.r, s.r, s.r, this.worn);
    }
    for (const [r, k] of [[rows[0], -1], [rows.at(-1), 1]]) {
      const n = r.t.map(v => v * k);
      this.quad(...r.q, n, n, n, n, this.worn);
    }
  }

  /** A flat bar turned like a corkscrew between two points. */
  twist(from, to, { wide = 0.03, thick = 0.012, turns = 3, end = 1, steps = 5, phase = 0 } = {}) {
    const t = unit(minus(to, from)),
      s = unit(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      q = cross(t, s),
      n = Math.ceil(turns * 2 * steps),
      rows = Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n,
          a = phase + u * turns * Math.PI * 2,
          k = 1 + (end - 1) * u,
          x = plus(s.map(v => v * Math.cos(a)), q, Math.sin(a)),
          y = plus(s.map(v => -v * Math.sin(a)), q, Math.cos(a)),
          p = from.map((v, j) => v + (to[j] - v) * u),
          corner = (g, h) => plus(plus(p, x, (g * wide * k) / 2), y, (h * thick * k) / 2);
        return { q: [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)], x, y };
      }),
      neg = v => v.map(w => -w);
    for (let i = 0; i < n; i++) {
      const a = rows[i],
        b = rows[i + 1];
      this.quad(a.q[0], a.q[1], b.q[1], b.q[0], a.y, a.y, b.y, b.y);
      this.quad(a.q[2], a.q[3], b.q[3], b.q[2], neg(a.y), neg(a.y), neg(b.y), neg(b.y));
      this.quad(a.q[1], a.q[2], b.q[2], b.q[1], a.x, a.x, b.x, b.x, this.worn);
      this.quad(a.q[3], a.q[0], b.q[0], b.q[3], neg(a.x), neg(a.x), neg(b.x), neg(b.x), this.worn);
    }
    for (const [r, n0] of [[rows[0], neg(t)], [rows[n], t]]) this.quad(...r.q, n0, n0, n0, n0);
  }

  /** A shape made once ({ p, n } triangles in its own units), put down where `move` takes its points and `turn` its normals. */
  stamp(shape, move, turn, hex) {
    for (let i = 0; i < shape.p.length; i += 3) this.tri(...[0, 1, 2].map(k => move(shape.p[i + k])), ...[0, 1, 2].map(k => unit(turn(shape.n[i + k]))), hex);
  }

  /** Puts a shape with u to the right, v up and w out of the plane into a plane of the lamp: foot at `at`, v towards `to`. */
  lay(shape, map, at, to, { size, lift = 0, back = false, hex } = {}) {
    const d = [to[0] - at[0], to[1] - at[1]],
      l = Math.hypot(...d),
      k = size ?? l,
      e = [d[0] / l, d[1] / l],
      m = back ? -1 : 1,
      zero = map(0, 0, 0),
      flat = ([u, v, w], s) => [(e[1] * u * m + e[0] * v) * s, (-e[0] * u * m + e[1] * v) * s, w * m * s];
    this.stamp(shape, q => {
      const [a, b, c] = flat(q, k);
      return map(at[0] + a, at[1] + b, lift + c);
    }, q => minus(map(...flat(q, 1)), zero), hex);
  }

  /** A block with its edges along the axes. */
  block(x0, x1, y0, y1, z0, z1, hex) {
    const v = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0],
      face = (a, b, c, d, n) => this.quad(a, b, c, d, n, n, n, n, hex);
    face(v(0, 0, 0), v(0, 1, 0), v(0, 1, 1), v(0, 0, 1), [-1, 0, 0]);
    face(v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), v(1, 0, 1), [1, 0, 0]);
    face(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1), [0, -1, 0]);
    face(v(0, 1, 0), v(1, 1, 0), v(1, 1, 1), v(0, 1, 1), [0, 1, 0]);
    face(v(0, 0, 0), v(1, 0, 0), v(1, 1, 0), v(0, 1, 0), [0, 0, -1]);
    face(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1), [0, 0, 1]);
  }

  /** The head of a rivet, or a round knob when `deep` is about its radius. */
  rivet(at, normal, r = 0.013, deep = 0.008, sides = 6, hex = this.worn) {
    const n = unit(normal),
      s = unit(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      q = cross(n, s),
      rim = (i, k, h) => {
        const a = (i / sides) * Math.PI * 2;
        return { p: plus(plus(plus(at, s, Math.cos(a) * r * k), q, Math.sin(a) * r * k), n, deep * h), n: unit(plus(plus(plus([0, 0, 0], s, Math.cos(a) * k), q, Math.sin(a) * k), n, h * 0.9)) };
      },
      top = plus(at, n, deep);
    for (let i = 0; i < sides; i++) {
      const a = rim(i, 1, 0),
        b = rim(i + 1, 1, 0);
      if (r < 0.0145) {
        this.tri(a.p, b.p, top, a.n, b.n, n, hex);
        continue;
      }
      const c = rim(i + 1, 0.68, 0.74),
        d = rim(i, 0.68, 0.74);
      this.quad(a.p, b.p, c.p, d.p, a.n, b.n, c.n, d.n, hex);
      this.tri(d.p, c.p, top, d.n, c.n, n, hex);
    }
  }

  /** A thorn of three sides from a point along `way`, bent by `sag`. */
  thorn(at, way, sag, r = 0.008) {
    const mid = plus(plus(at, way, 0.5), sag),
      tip = plus(at, way),
      t = unit(way),
      s = unit(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      q = cross(t, s),
      ring = (p, k) => [0, 1, 2].map(i => {
        const n = plus(s.map(v => v * Math.cos(i * 2.0944)), q, Math.sin(i * 2.0944));
        return { p: plus(p, n, r * k), n };
      }),
      a = ring(at, 1),
      b = ring(mid, 0.7);
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      this.quad(a[i].p, a[j].p, b[j].p, b[i].p, a[i].n, a[j].n, b[j].n, b[i].n);
      this.tri(b[i].p, b[j].p, tip, b[i].n, b[j].n, t);
    }
  }

  /** A flat plate with holes, seen from both sides. */
  pane(outline, holes, map, half, hex) {
    const all = [outline, ...holes].flat(),
      V = P => P.map(q => new THREE.Vector2(...q)),
      zero = map(0, 0, 0);
    for (const s of [1, -1]) {
      const n = minus(map(0, 0, s), zero);
      for (const f of THREE.ShapeUtils.triangulateShape(V(outline), holes.map(V))) this.tri(...f.map(i => map(...all[i], s * half)), n, n, n, hex);
    }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.p.length / 3) * 2), 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}

/** Triangles with smooth normals on both faces of a thin bent sheet. `points` [u, v, w], `faces` triples of numbers. */
function sheet(points, faces, thick = 0.012) {
  const same = new Map(),
    sum = points.map(q => {
      const key = q.map(v => Math.round(v * 1e4)).join();
      if (!same.has(key)) same.set(key, [0, 0, 0]);
      return same.get(key);
    });
  for (const f of faces) {
    let n = cross(minus(points[f[1]], points[f[0]]), minus(points[f[2]], points[f[0]]));
    if (n[2] < 0) n = n.map(v => -v);
    for (const i of f) n.forEach((v, j) => (sum[i][j] += v));
  }
  const N = sum.map(unit),
    shape = { p: [], n: [] };
  for (const side of [1, -1])
    for (const f of faces)
      for (const i of f) {
        shape.p.push(plus(points[i], N[i], (side * thick) / 2));
        shape.n.push(N[i].map(v => v * side));
      }
  return shape;
}

const VINE = [[0.05, 0], [0.065, 0.08], [0.035, 0.17], [0.05, 0.24], [0.085, 0.3], [0.13, 0.3], [0.15, 0.255], [0.11, 0.19], [0.115, 0.1], [0.165, 0.035], [0.215, 0.09], [0.29, 0.15], [0.32, 0.24], [0.3, 0.31], [0.35, 0.28], [0.46, 0.23], [0.45, 0.3], [0.5, 0.37], [0.475, 0.42], [0.51, 0.48], [0.44, 0.515], [0.3, 0.5], [0.15, 0.47], [0.27, 0.54], [0.44, 0.56], [0.48, 0.585], [0.44, 0.65], [0.45, 0.71], [0.38, 0.75], [0.37, 0.82], [0.3, 0.84], [0.25, 0.9], [0.19, 0.82], [0.1, 0.65], [0.13, 0.8], [0.18, 0.93], [0.14, 0.975], [0.075, 0.96], [0.03, 1]],
  OAK = [[0.03, 0], [0.04, 0.05], [0.12, 0.045], [0.16, 0.12], [0.125, 0.2], [0.05, 0.22], [0.06, 0.27], [0.145, 0.27], [0.18, 0.35], [0.14, 0.43], [0.055, 0.445], [0.055, 0.49], [0.125, 0.5], [0.155, 0.57], [0.12, 0.64], [0.05, 0.655], [0.045, 0.7], [0.1, 0.715], [0.12, 0.79], [0.085, 0.88], [0.03, 0.97]],
  HAND = [[0.12, 0], [0.15, 0.24], [0.3, 0.3], [0.43, 0.48], [0.5, 0.66], [0.45, 0.8], [0.31, 0.8], [0.21, 0.66], [0.165, 0.7], [0.2, 0.86], [0.14, 0.99]];

/** A leaf cut from sheet, alike on both sides of its middle rib and bent by `bend(u, v)`. Stalk at 0, 0, tip at 0, 1. */
function cutLeaf(edge, bend, thick) {
  const half = [...edge, ...[1, 0.8, 0.62, 0.45, 0.25, 0].map(v => [0, v])],
    faces = THREE.ShapeUtils.triangulateShape(half.map(q => new THREE.Vector2(...q)), []),
    points = [...half.map(([u, v]) => [u, v, bend(u, v)]), ...half.map(([u, v]) => [-u, v, bend(u, v)])];
  return sheet(points, [...faces, ...faces.map(f => f.map(i => i + half.length))], thick);
}

/** The vine leaf of the lamp: five lobes with an eye beside the stalk, folded along the middle, its lobes bent back. */
export const vineLeaf = () => cutLeaf(VINE, (u, v) => 0.2 * u - 0.5 * u * u + 0.05 * Math.sin(v * 11) * u - 0.12 * (v - 0.4) ** 2, 0.022);
/** The hanging oak leaf below the collars of the side rods. */
export const oakLeaf = () => cutLeaf(OAK, (u, v) => 0.12 * Math.sin(v * 3.1) - 1.6 * u * u + 0.02 * Math.sin(v * 27), 0.02);
/** The small leaf of three round lobes above and below the collars. */
export const handLeaf = () => cutLeaf(HAND, (u, v) => 0.28 * v * v - 0.5 * u * u, 0.05);

/** A round daisy of two rows of petals, alike on both faces. Radius 1. */
export function rosette(petals = 16) {
  const shape = { p: [], n: [] },
    row = (count, r0, r1, w0, w1, turn, lean) => {
      for (let i = 0; i < count; i++) {
        const a = ((i + turn) / count) * Math.PI * 2,
          h = Math.PI / count,
          at = (b, r, w) => [Math.cos(b) * r, Math.sin(b) * r, w],
          root = [at(a - h, r0, w0), at(a, r0, w0 + 0.12), at(a + h, r0, w0)],
          rim = [at(a - h * 0.94, r1, w1), at(a, r1 * 1.1, w1), at(a + h * 0.94, r1, w1)];
        for (const f of [[root[0], rim[0], rim[1]], [root[0], rim[1], root[1]], [root[1], rim[1], root[2]], [root[2], rim[1], rim[2]]].slice(lean, 4 - lean)) {
          const n = unit(cross(minus(f[1], f[0]), minus(f[2], f[0]))),
            up = n[2] < 0 ? n.map(v => -v) : n;
          shape.p.push(...f);
          shape.n.push(up, up, up);
        }
      }
    };
  row(petals, 0.2, 1, 0.2, 0.08, 0, 0);
  row(8, 0.2, 0.7, 0.34, 0.28, 0.5, 1);
  const knob = 5,
    dome = i => [Math.cos((i / knob) * Math.PI * 2) * 0.24, Math.sin((i / knob) * Math.PI * 2) * 0.24, 0.3];
  for (let i = 0; i < knob; i++) {
    shape.p.push([0, 0, 0.44], dome(i), dome(i + 1));
    shape.n.push([0, 0, 1], unit([dome(i)[0], dome(i)[1], 0.14]), unit([dome(i + 1)[0], dome(i + 1)[1], 0.14]));
  }
  const count = shape.p.length;
  for (let i = 0; i < count; i++) {
    const [u, v, w] = shape.p[i],
      n = shape.n[i];
    shape.p.push([u, v, -w]);
    shape.n.push([n[0], n[1], -n[2]]);
  }
  return shape;
}

/** The flower of the belt: four fluted fans round a knob, in thin sheet. Radius 1. */
export function fanFlower() {
  const points = [],
    faces = [],
    flutes = 6;
  for (let q = 0; q < 4; q++) {
    const first = points.length;
    for (let i = 0; i <= flutes; i++) {
      const t = i / flutes - 0.5,
        a = (q * Math.PI) / 2 + t * 1.12,
        neck = (q * Math.PI) / 2 + t * 0.7,
        rib = i % 2 ? 0.07 : 0,
        r = 0.98 + (i % 2 ? 0.05 : 0) - Math.abs(t) * 0.1;
      points.push([Math.cos(neck) * 0.17, Math.sin(neck) * 0.17, 0.02], [Math.cos(neck * 1) * 0.5, Math.sin(neck * 1) * 0.5, 0.1 + rib], [Math.cos(a) * r, Math.sin(a) * r, -0.02 + rib]);
      if (i) for (const k of [0, 1]) {
        const b = first + i * 3 + k,
          c = b - 3;
        faces.push([c, c + 1, b + 1], [c, b + 1, b]);
      }
    }
  }
  return sheet(points, faces, 0.03);
}

/** The hammered heart at the end of a scroll, a cushion. Lobes up, point at 0, -1. */
export function heart() {
  const rim = [[0, -1], [0.5, -0.55], [0.86, 0.02], [0.8, 0.5], [0.42, 0.74], [0, 0.42], [-0.42, 0.74], [-0.8, 0.5], [-0.86, 0.02], [-0.5, -0.55]],
    shape = { p: [], n: [] };
  for (const s of [1, -1])
    rim.forEach((a, i) => {
      const b = rim[(i + 1) % rim.length],
        in2 = q => [q[0] * 0.55, q[1] * 0.55 + 0.02, s * 0.3],
        n = q => unit([q[0], q[1], s * 0.75]);
      shape.p.push([...a, 0], [...b, 0], in2(b), [...a, 0], in2(b), in2(a), in2(a), in2(b), [0, 0, s * 0.36]);
      shape.n.push(n(a), n(b), [b[0] * 0.3, b[1] * 0.3, s], n(a), [b[0] * 0.3, b[1] * 0.3, s], [a[0] * 0.3, a[1] * 0.3, s], [a[0] * 0.3, a[1] * 0.3, s], [b[0] * 0.3, b[1] * 0.3, s], [0, 0, s]);
    });
  return shape;
}

/** A long leaf of sheet along v from 0 to 1: `wide(v)` half its width, folded by `fold`, bowed by `bow`. */
export function longLeaf(wide, { steps = 12, fold = 0.35, bow = 0, wave = 0, thick = 0.02 } = {}) {
  const points = [],
    faces = [];
  for (let i = 0; i <= steps; i++) {
    const v = i / steps,
      w = wide(v),
      c = bow * Math.sin(v * Math.PI);
    points.push([-w, v, c + w * fold + (i % 2) * wave], [0, v, c], [w, v, c + w * fold + (i % 2) * wave]);
    if (i) for (const k of [0, 1]) {
      const b = i * 3 + k;
      faces.push([b - 3, b - 2, b + 1], [b - 3, b + 1, b]);
    }
  }
  return sheet(points, faces, thick);
}
