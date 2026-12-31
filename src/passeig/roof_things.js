import * as THREE from 'three';

const TAU = Math.PI * 2,
  shade = new THREE.Color();

/**
 * What a roof is laid with. color: as in full light. cell: [along the rows, across them] in metres. vary: how much one piece differs from the next.
 * stripe: how much every second row is darker. slot: of src/kit.js.
 */
const LOOKS = {
  tile: { color: 0xb8765c, cell: [2.2, 0.3], vary: 0.07, stripe: 0.07 },
  red: { color: 0xa05b4b, cell: [2.6, 1], vary: 0.05, stripe: 0.03 },
  ochre: { color: 0xd2b27c, cell: [2, 0.5], vary: 0.05, stripe: 0.05 },
  sand: { color: 0xc9b79a, cell: [2.2, 0.5], vary: 0.05, stripe: 0.04 },
  brown: { color: 0x7c5f51, cell: [2.4, 0.3], vary: 0.09, stripe: 0.06 },
  gravel: { color: 0x9d8a74, cell: [0.9, 0.9], vary: 0.1, stripe: 0 },
  bitumen: { color: 0x9a9388, cell: [5, 1], vary: 0.05, stripe: 0.06 },
  dark: { color: 0x54504b, cell: [4, 1], vary: 0.08, stripe: 0.05 },
  slab: { color: 0xa5a5a1, cell: [0.8, 0.8], vary: 0.08, stripe: 0 },
  white: { color: 0xe4e2da, cell: [3, 1.2], vary: 0.03, stripe: 0.02 },
  ribbed: { color: 0xa29d90, cell: [20, 0.28], vary: 0.02, stripe: 0.2 },
  steel: { color: 0xc3c6c6, cell: [20, 0.5], vary: 0.03, stripe: 0.12 },
  pantile: { color: 0xa5513a, cell: [20, 0.24], vary: 0.06, stripe: 0.22 },
  wood: { color: 0x8a7461, cell: [3, 0.45], vary: 0.09, stripe: 0.06 },
  grass: { color: 0x566843, cell: [0.7, 0.7], vary: 0.12, stripe: 0 },
  water: { color: 0x5b7e98, cell: [9, 9], vary: 0, stripe: 0, slot: 'glass' },
};

const luck = (a, b) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const area = P => P.reduce((sum, [x, z], i) => sum + x * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * z, 0) / 2;

/** The outline in the order whose right-hand side is outside as seen from above, so that walls and lids face the right way. */
const wound = P => (area(P) > 0 ? P.slice().reverse() : P);

/** What a rectangle keeps of an outline. */
function clip(P, x0, x1, z0, z1) {
  for (const [axis, limit, keep] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) {
    const out = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        da = (a[axis] - limit) * keep,
        db = (b[axis] - limit) * keep;
      if (da >= 0) out.push(a);
      if (da * db < 0) out.push([0, 1].map(k => a[k] + ((b[k] - a[k]) * da) / (da - db)));
    }
    P = out;
    if (P.length < 3) return [];
  }
  return P;
}

/** Collects flat faces with a colour each and hands them to a house as one shape for each slot. */
class Faces {
  constructor(near) {
    this.near = near;
    this.slots = {};
  }
  /** Corners run anticlockwise as seen from outside. */
  poly(slot, hex, corners, light = 1) {
    const s = (this.slots[slot] ||= { P: [], N: [], C: [] }),
      [a, b] = corners,
      c = corners[2],
      u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      l = Math.hypot(...n) || 1;
    shade.set(hex).multiplyScalar(light);
    for (let i = 1; i < corners.length - 1; i++)
      for (const p of [a, corners[i], corners[i + 1]]) {
        s.P.push(...p);
        s.N.push(n[0] / l, n[1] / l, n[2] / l);
        s.C.push(shade.r, shade.g, shade.b);
      }
  }
  /** A squared block, turned by `turn` round its own middle. ends: whether the underside is seen. */
  block(slot, hex, [x, y, z], [w, h, d], { turn = 0, under = false, light = 1 } = {}) {
    const c = Math.cos(turn),
      s = Math.sin(turn),
      at = (u, v, t) => [x + u * c + t * s, y + v, z - u * s + t * c],
      [a, b] = [w / 2, d / 2],
      side = (p, q) => this.poly(slot, hex, [at(p[0], 0, p[1]), at(q[0], 0, q[1]), at(q[0], h, q[1]), at(p[0], h, p[1])], light);
    side([-a, b], [a, b]);
    side([a, b], [a, -b]);
    side([a, -b], [-a, -b]);
    side([-a, -b], [-a, b]);
    this.poly(slot, hex, [at(-a, h, b), at(a, h, b), at(a, h, -b), at(-a, h, -b)], light);
    if (under) this.poly(slot, hex, [at(-a, 0, -b), at(a, 0, -b), at(a, 0, b), at(-a, 0, b)], light);
  }
  /** A bar from place to place. w: its width level, h: its height. */
  bar(slot, hex, a, b, w, h = w) {
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(dx, dy, dz) || 1,
      flat = Math.hypot(dx, dz),
      s = flat > 1e-4 ? [dz / flat, 0, -dx / flat] : [1, 0, 0],
      f = [dx / l, dy / l, dz / l],
      u = [f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0]],
      ring = p => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => p.map((v, k) => v + (i * s[k] * w) / 2 + (j * u[k] * h) / 2)),
      A = ring(a),
      B = ring(b);
    for (let i = 0; i < 4; i++) this.poly(slot, hex, [A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]]);
    this.poly(slot, hex, A.slice().reverse());
    this.poly(slot, hex, B);
  }
  /** A round body on an upright axis. line: [radius, height] from the foot up. */
  turned(slot, hex, [x, y, z], line, n = 10) {
    const at = ([r, v], i) => [x + r * Math.cos((i / n) * TAU), y + v, z - r * Math.sin((i / n) * TAU)];
    for (let k = 1; k < line.length; k++)
      for (let i = 0; i < n; i++) {
        const q = [at(line[k - 1], i), at(line[k - 1], i + 1), at(line[k], i + 1), at(line[k], i)];
        this.poly(slot, hex, line[k][0] < 1e-3 ? q.slice(0, 3) : line[k - 1][0] < 1e-3 ? [q[0], q[2], q[3]] : q);
      }
  }
  /** A level outline laid with a look. dir: bearing of its rows in radians. */
  lay(name, P, y, { dir = 0, color, plain = false } = {}) {
    const look = LOOKS[name],
      hex = color ?? look.color,
      slot = look.slot ?? 'plain',
      c = Math.cos(dir),
      s = Math.sin(dir),
      Q = P.map(([x, z]) => [x * c + z * s, -x * s + z * c]),
      back = ([u, v]) => [u * c - v * s, y, u * s + v * c],
      face = (R, light) => {
        const flat = R.map(([u, v]) => new THREE.Vector2(u, -v));
        for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
          const q = t.map(i => R[i]),
            size = area(q);
          if (Math.abs(size) > 1e-5) this.poly(slot, hex, (size < 0 ? q : q.reverse()).map(back), light);
        }
      };
    if (!this.near || plain || !look.vary) return face(Q, 1 - look.stripe / 2);
    const us = Q.map(p => p[0]),
      vs = Q.map(p => p[1]),
      [U, V] = look.cell,
      [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
    for (let j = 0; v0 + j * V < v1; j++)
      for (let i = 0; u0 + (i - 0.5) * U < u1; i++) {
        const u = u0 + (i - (j % 2) * 0.5) * U,
          v = v0 + j * V,
          R = clip(Q, u, u + U, v, v + V);
        if (R.length > 2) face(R, 1 + (luck(i + u0, j + v0) - 0.5) * 2 * look.vary - (j % 2) * look.stripe);
      }
  }
  hand(h) {
    for (const [slot, { P, N, C }] of Object.entries(this.slots)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3));
      h.set(slot, g);
    }
  }
}

const inset = (P, by) =>
  P.map((p, i) => {
    const a = P[(i + P.length - 1) % P.length],
      b = P[(i + 1) % P.length],
      n = (q, r) => {
        const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
        return [(r[1] - q[1]) / l, -(r[0] - q[0]) / l];
      },
      [m, k] = [n(a, p), n(p, b)],
      f = by / Math.max(0.3, 1 + m[0] * k[0] + m[1] * k[1]);
    return [p[0] + (m[0] + k[0]) * f, p[1] + (m[1] + k[1]) * f];
  });

const SHOPS = 8;
/**
 * A part of the roof: a lid at height y laid with `look`, walls down to `from`, a parapet `rim` metres high round it.
 * open: numbers of the edges (from corner i to i + 1 as written) that have neither wall nor parapet; bare: edges with a wall and no parapet.
 * Walls that stand inside the plot over the shops end at SHOPS, so that none crosses a room.
 */
function part(f, { ring, y, from, look = 'tile', color, dir, wall = 0xd9cbb4, rim = 0, thick = 0.2, cap = 0xd8c6ae, open = [], bare = [] }) {
  const turned = area(ring) > 0,
    P = wound(ring),
    n = P.length,
    half = Math.max(...P.map(p => Math.abs(p[0]))),
    overShop = ([x0, z0], [x1, z1]) => (z0 + z1) / 2 > -14 && (z0 + z1) / 2 < -0.4 && Math.abs(x0 + x1) / 2 < half - 0.4,
    edge = i => (turned ? (2 * n - 2 - i) % n : i),
    I = inset(P, thick);
  f.lay(look, P, y, { dir, color });
  for (let i = 0; i < n; i++) {
    const k = edge(i),
      j = (i + 1) % n,
      [a, b, c, d] = [P[i], P[j], I[j], I[i]],
      up = ([x, z], v) => [x, v, z];
    if (open.includes(k)) continue;
    const top = y + (bare.includes(k) ? 0 : rim);
    const foot = from !== undefined && overShop(a, b) ? Math.max(from, SHOPS) : from;
    if (foot !== undefined && top > foot) f.poly('plain', wall, [up(a, foot), up(b, foot), up(b, top), up(a, top)]);
    if (top <= y) continue;
    if (from === undefined) f.poly('plain', wall, [up(a, y), up(b, y), up(b, top), up(a, top)]);
    f.poly('plain', cap, [up(a, top), up(b, top), up(c, top), up(d, top)]);
    f.poly('plain', wall, [up(c, y), up(d, y), up(d, top), up(c, top)], 0.95);
  }
}

const GREY = 0xb9bbb8,
  WHITE = 0xe2e2dd,
  DARK = 0x2b2c2d,
  STEEL = 0x8d9294;

/** Builders of what stands on a roof. p: { x, z, y, w, d, h, turn, ... }: middle, foot, size along x and z, height. */
const THINGS = {
  /** A plain block. lid: colour of a slab that overhangs it. */
  block(f, { x, z, y, w, d, h, turn, color = 0xd9cbb4, lid, look, slot = 'plain' }) {
    f.block(slot, color, [x, y, z], [w, h, d], { turn });
    if (lid !== undefined && f.near) f.block('plain', lid, [x, y + h, z], [w + 0.24, 0.12, d + 0.24], { turn, under: true });
    if (!look) return;
    const c = Math.cos(turn || 0),
      s = Math.sin(turn || 0),
      [a, b] = [w / 2, d / 2];
    f.lay(look, wound([[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, t]) => [x + u * c + t * s, z - u * s + t * c])), y + h + (lid !== undefined && f.near ? 0.135 : 0.015), { dir: turn ? -turn : 0 });
  },
  /** Outdoor units of an air conditioner that blow upwards. n: fans along x and z. */
  fans(f, { x, z, y, w, d, h = 1.5, n = [1, 1], turn = 0, color = GREY }) {
    f.block('plain', color, [x, y + (f.near ? 0.15 : 0), z], [w, h - (f.near ? 0.15 : 0), d], { turn });
    const c = Math.cos(turn),
      s = Math.sin(turn);
    if (!f.near) return;
    for (const u of [-1, 1]) f.block('plain', 0x6f716f, [x + u * (w / 2 - 0.12) * c, y, z - u * (w / 2 - 0.12) * s], [0.1, 0.15, d], { turn });
    for (let i = 0; i < n[0]; i++)
      for (let j = 0; j < n[1]; j++) {
        const u = ((i + 0.5) / n[0] - 0.5) * w,
          t = ((j + 0.5) / n[1] - 0.5) * d,
          r = Math.min(w / n[0], d / n[1]) * 0.41,
          at = [x + u * c + t * s, y + h, z - u * s + t * c];
        f.turned('matte', 0x8a8c8a, at, [[r + 0.04, 0], [r + 0.02, 0.07], [r, 0.07], [r - 0.01, 0.02]], 12);
        f.turned('matte', DARK, at, [[r, 0.025], [0, 0.026]], 12);
        for (let q = 0; q < 3; q++) f.bar('matte', 0x77797a, [at[0] - r * Math.cos(q * 1.047), at[1] + 0.06, at[2] - r * Math.sin(q * 1.047)], [at[0] + r * Math.cos(q * 1.047), at[1] + 0.06, at[2] + r * Math.sin(q * 1.047)], 0.018);
      }
  },
  /** Outdoor unit that blows sideways. turn: 0 blows towards the street. */
  split(f, { x, z, y, w = 0.9, d = 0.38, h = 0.75, turn = 0 }) {
    if (!f.near) return;
    const c = Math.cos(turn),
      s = Math.sin(turn);
    f.block('plain', WHITE, [x, y + 0.12, z], [w, h, d], { turn, under: true });
    for (const u of [-0.3, 0.3]) f.block('matte', 0x5b5d5d, [x + u * w * c, y, z - u * w * s], [0.06, 0.12, d + 0.1], { turn });
    const r = h * 0.38,
      m = [x - 0.12 * w * c + (d / 2 + 0.006) * s, y + 0.12 + h / 2, z + 0.12 * w * s + (d / 2 + 0.006) * c];
    f.poly('matte', DARK, Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU;
      return [m[0] + r * Math.cos(a) * c, m[1] + r * Math.sin(a), m[2] - r * Math.cos(a) * s];
    }));
  },
  /** A square air duct along places [x, y, z] of its middle. */
  duct(f, { path, w = 0.6, h = w, color = 0xc9cccb, slot = 'plain', feet }) {
    const line = path.map(p => p.slice());
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        e = [0, 1, 2].map(k => ((b[k] - a[k]) / l) * (w / 2)),
        A = i > 1 ? a.map((v, k) => v - e[k]) : a,
        B = i < line.length - 1 ? b.map((v, k) => v + e[k]) : b;
      f.bar(slot, color, A, B, w, h);
      if (!f.near) continue;
      for (let q = 0.7; q < l - 0.3; q += 1.3) {
        const at = v => a.map((p, k) => p + ((b[k] - p) * v) / l);
        f.bar(slot, 0x9fa3a3, at(q), at(q + 0.05), w + 0.07, h + 0.07);
        if (feet !== undefined) for (const s of [-1, 1]) {
          const [x, y, z] = at(q),
            side = [((b[2] - a[2]) / l) * s * w * 0.45, (-(b[0] - a[0]) / l) * s * w * 0.45];
          f.bar('matte', 0x6d7070, [x + side[0], feet, z + side[1]], [x + side[0], y - h / 2, z + side[1]], 0.05);
        }
      }
    }
  },
  /** Thin pipes, cables and bars along places [x, y, z]. */
  pipe(f, { path, r = 0.05, color = GREY, slot = 'plain' }) {
    if (f.near || r > 0.2) for (let i = 1; i < path.length; i++) f.bar(slot, color, path[i - 1], path[i], r * 2);
  },
  /** Panes over a rectangle, flat or as a gable. rise: height of the ridge over the foot; ridge: 'x' or 'z', the way it runs; bars: panes along x and z; h: of the kerb. */
  skylight(f, { x, z, y, w, d, h = 0.3, turn = 0, rise = 0, ridge = 'x', bars = [4, 2], frame = 0xcfd2d0, glass = 0x71828a, kerb = 0xcfc6b8 }) {
    f.block('plain', kerb, [x, y, z], [w + 0.16, h, d + 0.16], { turn });
    const c = Math.cos(turn),
      s = Math.sin(turn),
      [a, b] = [w / 2, d / 2],
      lift = (u, t) => rise * (1 - (ridge === 'x' ? Math.abs(t) / b : Math.abs(u) / a)),
      at = (u, t, o = 0) => [x + u * c + t * s, y + h + 0.02 + lift(u, t) + o, z - u * s + t * c],
      halves = !rise ? [[-a, a, -b, b]] : ridge === 'x' ? [[-a, a, -b, 0], [-a, a, 0, b]] : [[-a, 0, -b, b], [0, a, -b, b]];
    for (const [u0, u1, t0, t1] of halves) f.poly('glass', glass, [at(u0, t1), at(u1, t1), at(u1, t0), at(u0, t0)]);
    if (rise)
      for (const e of [-1, 1]) {
        const q = ridge === 'x' ? [at(e * a, e * b), at(e * a, -e * b), at(e * a, 0)] : [at(-e * a, e * b), at(e * a, e * b), at(0, e * b)];
        f.poly('glass', glass, q);
      }
    if (!f.near) return;
    const bar = (p, q, o = 0.05) => f.bar('matte', frame, p, q, o);
    for (let i = 0; i <= bars[0]; i++) {
      const u = -a + (w * i) / bars[0];
      if (rise && ridge === 'x') {
        bar(at(u, -b, 0.05), at(u, 0, 0.05));
        bar(at(u, 0, 0.05), at(u, b, 0.05));
      } else bar(at(u, -b, 0.05), at(u, b, 0.05));
    }
    for (let j = 0; j <= bars[1]; j++) {
      const t = -b + (d * j) / bars[1];
      if (rise && ridge === 'z') {
        bar(at(-a, t, 0.05), at(0, t, 0.05));
        bar(at(0, t, 0.05), at(a, t, 0.05));
      } else bar(at(-a, t, 0.05), at(a, t, 0.05));
    }
    if (rise) ridge === 'x' ? bar(at(-a, 0, 0.06), at(a, 0, 0.06), 0.1) : bar(at(0, -b, 0.06), at(0, b, 0.06), 0.1);
  },
  /** A house for stairs or a lift: walls, overhanging slab and a door. door: side it is on, 'f' towards the street, 'b', 'l' or 'r'. */
  stairs(f, { x, z, y, w, d, h, turn = 0, color = 0xd9cbb4, look = 'tile', door }) {
    THINGS.block(f, { x, z, y, w, d, h, turn, color, lid: 0xcdbfa9, look });
    if (!door || !f.near) return;
    const out = 0.02,
      [u, t, across] = { f: [0, d / 2 + out, 0], b: [0, -d / 2 - out, 0], l: [-w / 2 - out, 0, 1], r: [w / 2 + out, 0, 1] }[door],
      c = Math.cos(turn),
      s = Math.sin(turn);
    f.block('matte', 0x6b655c, [x + u * c + t * s, y, z - u * s + t * c], across ? [0.03, 2.05, 0.85] : [0.85, 2.05, 0.03], { turn });
  },
  /** A brick or rendered stack. pots: how many clay pots stand on it. */
  chimney(f, { x, z, y, w = 0.6, d = 0.6, h = 1.6, turn = 0, color = 0xd6c4ac, pots = 1 }) {
    f.block('plain', color, [x, y, z], [w, h, d], { turn });
    if (!f.near) return;
    f.block('plain', 0xb9a48c, [x, y + h, z], [w + 0.14, 0.08, d + 0.14], { turn, under: true });
    const long = w >= d;
    for (let i = 0; i < pots; i++) {
      const o = ((i + 0.5) / pots - 0.5) * (long ? w : d),
        c = Math.cos(turn),
        s = Math.sin(turn),
        [u, t] = long ? [o, 0] : [0, o];
      f.turned('plain', 0xa9674c, [x + u * c + t * s, y + h + 0.08, z - u * s + t * c], [[0.11, 0], [0.09, 0.32], [0.14, 0.34], [0.14, 0.4], [0, 0.46]], 8);
    }
  },
  /** An upright vent pipe with a hat. */
  vent(f, { x, z, y, h = 1.2, r = 0.12, color = GREY }) {
    if (!f.near && r * h < 0.4) return;
    f.turned('plain', color, [x, y, z], f.near ? [[r, 0], [r, h - 0.22], [r * 1.7, h - 0.2], [r * 1.7, h - 0.1], [0, h]] : [[r * 1.3, 0], [r * 1.3, h]], f.near ? 9 : 3);
  },
  /** A standing round tank, `long` for one that lies along x. */
  tank(f, { x, z, y, r = 0.6, h = 1.4, color = WHITE }) {
    f.turned('plain', color, [x, y, z], f.near ? [[r, 0], [r, h * 0.86], [r * 0.7, h * 0.97], [0, h]] : [[r, 0], [r, h], [0, h + 0.01]], f.near ? 14 : 5);
  },
  /** A satellite dish. turn: where it looks, 0 towards the street. */
  dish(f, { x, z, y, r = 0.6, h = 1, turn = 0, tilt = 0.6, color = WHITE }) {
    if (!f.near && r < 0.8) return;
    const c = Math.cos(turn),
      s = Math.sin(turn),
      n = f.near ? 14 : 7,
      at = (u, v, o) => {
        const b = v * Math.cos(tilt) + o * Math.sin(tilt),
          e = o * Math.cos(tilt) - v * Math.sin(tilt);
        return [x + u * c + e * s, y + h + b, z - u * s + e * c];
      },
      rings = f.near ? [[1, 0.24], [0.6, 0.08], [0, 0]] : [[1, 0.2], [0, 0]];
    for (let k = 1; k < rings.length; k++)
      for (let i = 0; i < n; i++) {
        const p = ([q, o], j) => at(q * r * Math.cos((j / n) * TAU), q * r * Math.sin((j / n) * TAU), o * r),
          q = [p(rings[k - 1], i), p(rings[k - 1], i + 1), p(rings[k], i + 1), p(rings[k], i)],
          face = rings[k][0] ? q : q.slice(0, 3);
        f.poly('plain', color, face);
        f.poly('plain', color, face.slice().reverse(), 0.7);
      }
    f.bar('matte', STEEL, [x, y, z], [x, y + h, z], 0.08);
    if (f.near) f.bar('matte', STEEL, at(0, -r * 0.9, r * 0.2), at(0, 0, r * 0.9), 0.03);
  },
  /** A mast with a television antenna. */
  mast(f, { x, z, y, h = 3, turn = 0.6, arms = 2 }) {
    if (!f.near) return;
    f.bar('matte', STEEL, [x, y, z], [x, y + h, z], 0.05);
    for (let k = 0; k < arms; k++) {
      const v = y + h - 0.25 - k * 0.55,
        a = turn + k * 1.3,
        [c, s] = [Math.cos(a), Math.sin(a)];
      f.bar('matte', STEEL, [x - 0.5 * c, v, z - 0.5 * s], [x + 0.6 * c, v, z + 0.6 * s], 0.025);
      for (let i = 0; i < 6; i++) {
        const o = -0.45 + i * 0.2,
          l = 0.3 - i * 0.025;
        f.bar('matte', STEEL, [x + o * c - l * s, v, z + o * s + l * c], [x + o * c + l * s, v, z + o * s - l * c], 0.016);
      }
    }
  },
  /** Posts, a frame and slats. run: 'x' or 'z', the way the slats lie; n: their number; cloth: colour of a cover on them. */
  pergola(f, { x, z, y, w, d, h = 2.4, turn = 0, run = 'x', n = 8, color = WHITE, cloth, slat = 0.09, posts = true }) {
    const c = Math.cos(turn),
      s = Math.sin(turn),
      at = (u, v, t) => [x + u * c + t * s, y + v, z - u * s + t * c],
      [a, b] = [w / 2, d / 2];
    if (!f.near) {
      const top = [at(-a, h, b), at(a, h, b), at(a, h, -b), at(-a, h, -b)];
      if (cloth !== undefined) f.poly('cloth', cloth, top);
      else for (let i = 0; i < 4; i++) f.bar('plain', color, top[i], top[(i + 1) % 4], 0.12);
      return;
    }
    if (posts) for (const u of [-1, 1]) for (const t of [-1, 1]) f.bar('plain', color, at(u * (a - 0.05), 0, t * (b - 0.05)), at(u * (a - 0.05), h, t * (b - 0.05)), 0.09);
    for (const e of [-1, 1]) {
      f.bar('plain', color, at(-a, h, e * b), at(a, h, e * b), 0.09, 0.14);
      f.bar('plain', color, at(e * a, h, -b), at(e * a, h, b), 0.09, 0.14);
    }
    for (let i = 0; i < n; i++) {
      const o = (i + 0.5) / n - 0.5;
      run === 'x' ? f.bar('plain', color, at(-a, h + 0.1, o * d), at(a, h + 0.1, o * d), slat, 0.07) : f.bar('plain', color, at(o * w, h + 0.1, -b), at(o * w, h + 0.1, b), slat, 0.07);
    }
    if (cloth !== undefined) f.block('cloth', cloth, [x, y + h + 0.14, z], [w, 0.04, d], { turn, under: true });
  },
  /** A cloth stretched from a high edge to a low one. fall: metres it falls towards the street. */
  awning(f, { x, z, y, w, d, h = 2.6, fall = 0.3, turn = 0, color = WHITE, posts = true }) {
    const c = Math.cos(turn),
      s = Math.sin(turn),
      at = (u, t) => [x + u * c + t * s, y + h - fall * (t / d + 0.5), z - u * s + t * c],
      q = [at(-w / 2, d / 2), at(w / 2, d / 2), at(w / 2, -d / 2), at(-w / 2, -d / 2)];
    f.poly('cloth', color, q);
    f.poly('cloth', color, q.slice().reverse(), 0.7);
    if (f.near && posts) for (const p of q) f.bar('matte', STEEL, [p[0], y, p[2]], p, 0.06);
  },
  /** Solar panels in a row along x, tilted to the south. n: panels in the row; lean: rise of the back edge, by the house's own z. */
  solar(f, { x, z, y, w, d, n = 4, rows = 1, lean = 0.35, turn = 0, color = 0x35425a }) {
    const c = Math.cos(turn),
      s = Math.sin(turn),
      at = (u, t, o = 0) => [x + u * c + t * s, y + 0.25 + lean * (0.5 - t / d) + o, z - u * s + t * c];
    f.poly('paint', color, [at(-w / 2, d / 2), at(w / 2, d / 2), at(w / 2, -d / 2), at(-w / 2, -d / 2)]);
    if (!f.near) return;
    f.poly('matte', 0x55585a, [at(-w / 2, d / 2), at(w / 2, d / 2), at(w / 2, -d / 2), at(-w / 2, -d / 2)].reverse());
    for (let i = 0; i <= n; i++) f.bar('matte', 0xaab2b8, at((i / n - 0.5) * w, -d / 2, 0.012), at((i / n - 0.5) * w, d / 2, 0.012), 0.035, 0.03);
    for (let j = 0; j <= rows; j++) f.bar('matte', 0xaab2b8, at(-w / 2, (j / rows - 0.5) * d, 0.012), at(w / 2, (j / rows - 0.5) * d, 0.012), 0.035, 0.03);
    for (const u of [-w / 2 + 0.2, w / 2 - 0.2]) for (const t of [-d / 2 + 0.1, d / 2 - 0.1]) {
      const p = at(u, t);
      f.bar('matte', STEEL, [p[0], y, p[2]], p, 0.05);
    }
  },
  /** A railing along places [x, z] at height y. pane: glass between its posts; bars: level bars under the hand rail. */
  rail(f, { path, y, h = 1, color = 0x6a6e70, pane = false, bars = 2, step = 1.4 }) {
    if (!f.near) return;
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / step)),
        at = (q, v) => [a[0] + (b[0] - a[0]) * q, y + v, a[1] + (b[1] - a[1]) * q];
      f.bar('matte', color, at(0, h), at(1, h), 0.045);
      for (let k = i > 1 ? 1 : 0; k <= n; k++) f.bar('matte', color, at(k / n, 0), at(k / n, h), 0.035);
      if (!pane) for (let k = 1; k <= bars; k++) f.bar('matte', color, at(0, (h * k) / (bars + 1)), at(1, (h * k) / (bars + 1)), 0.02);
      else for (const q of [[at(0, 0.08), at(1, 0.08), at(1, h - 0.05), at(0, h - 0.05)]]) {
        f.poly('glass', 0x8fb0a8, q);
        f.poly('glass', 0x8fb0a8, q.slice().reverse());
      }
    }
  },
  /** A wall or a screen along places [x, z]. */
  wall(f, { path, y, h, thick = 0.2, color = 0xd9cbb4, cap }) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]];
      f.bar('plain', color, [a[0], y + h / 2, a[1]], [b[0], y + h / 2, b[1]], thick, h);
      if (cap !== undefined && f.near) f.bar('plain', cap, [a[0], y + h + 0.03, a[1]], [b[0], y + h + 0.03, b[1]], thick + 0.08, 0.06);
    }
  },
  /** Slats in a frame, as they hide machines. lean: metres the slats lean. */
  louvres(f, { path, y, h, n = 7, color = WHITE }) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]];
      if (!f.near) {
        f.bar('plain', color, [a[0], y + h / 2, a[1]], [b[0], y + h / 2, b[1]], 0.08, h);
        continue;
      }
      for (const p of [a, b]) f.bar('plain', color, [p[0], y, p[1]], [p[0], y + h, p[1]], 0.1);
      for (let k = 0; k < n; k++) f.bar('plain', color, [a[0], y + (h * (k + 0.5)) / n, a[1]], [b[0], y + (h * (k + 0.5)) / n, b[1]], 0.14, (h / n) * 0.45);
    }
  },
  /** Bushes along places [x, z]. r: their size. */
  green(f, { path, y, r = 0.5, h = r * 1.6, step = r * 1.2, color = 0x434d33 }) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / (f.near ? step : step * 2.6)));
      for (let k = 0; k < n; k++) {
        const q = (k + 0.5) / n,
          m = luck(i * 7 + k, a[0] + b[1]),
          g = f.near ? r * (0.8 + m * 0.45) : r * 1.25,
          tall = h * (0.75 + m * 0.5),
          at = [a[0] + (b[0] - a[0]) * q + (m - 0.5) * r * 0.5, y, a[1] + (b[1] - a[1]) * q + (luck(k, i) - 0.5) * r * 0.5];
        shade.set(color).multiplyScalar(0.75 + m * 0.5);
        f.turned('cloth', shade.getHex(), at, f.near ? [[g * 0.55, 0], [g, tall * 0.35], [g * 0.85, tall * 0.7], [0, tall]] : [[g, 0], [0, tall]], f.near ? 7 : 4);
      }
    }
  },
  /** A sunshade. */
  parasol(f, { x, z, y, r = 1.3, h = 2.5, color = 0xe9e6dc, n = 8, turn = 0.39 }) {
    const at = (q, v, i) => [x + q * Math.cos(turn + (i / n) * TAU), y + v, z - q * Math.sin(turn + (i / n) * TAU)];
    for (let i = 0; i < n; i++) {
      const q = [at(r, h - 0.45, i), at(r, h - 0.45, i + 1), [x, y + h, z]];
      f.poly('cloth', color, q, 0.94 + (i % 2) * 0.06);
      if (f.near) f.poly('cloth', color, q.slice().reverse(), 0.65);
    }
    if (f.near) f.bar('matte', 0x77736b, [x, y, z], [x, y + h, z], 0.05);
  },
  /** Loungers in a row along x. */
  beds(f, { x, z, y, n = 4, pitch = 1.1, turn = 0, color = 0xe6e2d6, frame = 0x6b6259 }) {
    if (!f.near) return;
    const c = Math.cos(turn),
      s = Math.sin(turn);
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * pitch,
        at = (e, t) => [x + (u + e) * c + t * s, z - (u + e) * s + t * c],
        [bx, bz] = at(0, 0.15),
        [hx, hz] = at(0, -0.72);
      f.block('matte', frame, [bx, y, bz], [0.66, 0.22, 1.3], { turn });
      f.block('cloth', color, [bx, y + 0.22, bz], [0.6, 0.09, 1.3], { turn });
      f.block('cloth', color, [hx, y + 0.22, hz], [0.6, 0.38, 0.4], { turn });
    }
  },
  /** Tables with chairs or stools, set at places [x, z]. */
  tables(f, { at, y, r = 0.4, color = 0xcfc6b6, seats = 2, seat = 0x8a7a68 }) {
    if (!f.near) return;
    for (const [x, z] of at) {
      f.turned('matte', color, [x, y + 0.7, z], [[0, 0], [r, 0.01], [r, 0.05], [0, 0.051]], 8);
      f.bar('matte', 0x55524d, [x, y, z], [x, y + 0.7, z], 0.06);
      for (let i = 0; i < seats; i++) {
        const a = (i / seats) * TAU + x;
        f.block('matte', seat, [x + (r + 0.32) * Math.cos(a), y, z + (r + 0.32) * Math.sin(a)], [0.42, 0.46, 0.42], { turn: -a });
      }
    }
  },
  /** A sloping roof over a rectangle. ridge: 'x' or 'z'; rise: at the ridge, or at one side for `shed`: 'b', 'f', 'l' or 'r'. */
  pitched(f, { x, z, y, w, d, h = 0, rise = 0.8, ridge = 'x', shed, look = 'pantile', color, wall = 0xd9cbb4 }) {
    const [a, b] = [w / 2, d / 2],
      up = shed ? (u, t) => rise * { b: 0.5 - t / d, f: 0.5 + t / d, l: 0.5 - u / w, r: 0.5 + u / w }[shed] : (u, t) => rise * (1 - (ridge === 'x' ? Math.abs(t) / b : Math.abs(u) / a)),
      at = (u, t) => [x + u, y + h + up(u, t), z + t],
      { stripe, vary, cell, color: own } = LOOKS[look],
      hex = color ?? own,
      falls = shed ? (shed === 'b' || shed === 'f' ? 'z' : 'x') : ridge === 'x' ? 'z' : 'x',
      n = f.near ? Math.max(2, Math.round((falls === 'z' ? w : d) / cell[1])) : 1,
      halves = shed ? [[-1, 1]] : [[-1, 0], [0, 1]];
    for (const [p, q] of halves)
      for (let i = 0; i < n; i++) {
        const [k0, k1] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1],
          light = f.near ? 1 + (luck(i, x) - 0.5) * 2 * vary - (i % 2) * stripe : 1 - stripe / 2,
          [u0, u1, t0, t1] = falls === 'z' ? [k0 * a, k1 * a, p * b, q * b] : [p * a, q * a, k0 * b, k1 * b];
        f.poly('plain', hex, [at(u0, t1), at(u1, t1), at(u1, t0), at(u0, t0)], light);
      }
    const down = (u, t) => [x + u, y, z + t],
      side = (m, k) => {
        const mid = !shed && ((ridge === 'x' && m[0] === k[0]) || (ridge === 'z' && m[1] === k[1])),
          top = mid ? [at(...k), at((m[0] + k[0]) / 2, (m[1] + k[1]) / 2), at(...m)] : [at(...k), at(...m)];
        f.poly('plain', wall, [down(...m), down(...k), ...top]);
      };
    side([-a, b], [a, b]);
    side([a, b], [a, -b]);
    side([a, -b], [-a, -b]);
    side([-a, -b], [-a, b]);
  },
  /** An open frame of steel bars, as round a lift or for cables. n: bays along x and z. cross: whether its top is braced. */
  cage(f, { x, z, y, w, d, h, turn = 0, color = 0xb5b7b4, n = [2, 2], bar = 0.08, cross = false }) {
    if (!f.near) return;
    const c = Math.cos(turn),
      s = Math.sin(turn),
      at = (u, v, t) => [x + u * c + t * s, y + v, z - u * s + t * c];
    for (let i = 0; i <= n[0]; i++) {
      const u = (i / n[0] - 0.5) * w;
      f.bar('plain', color, at(u, h, -d / 2), at(u, h, d / 2), bar);
      for (const t of [-d / 2, d / 2]) f.bar('plain', color, at(u, 0, t), at(u, h, t), bar);
    }
    for (let j = 0; j <= n[1]; j++) {
      const t = (j / n[1] - 0.5) * d;
      f.bar('plain', color, at(-w / 2, h, t), at(w / 2, h, t), bar);
    }
    if (cross) {
      f.bar('plain', color, at(-w / 2, h, -d / 2), at(w / 2, h, d / 2), bar);
      f.bar('plain', color, at(w / 2, h, -d / 2), at(-w / 2, h, d / 2), bar);
    }
  },
  /** A sloping plane between four corners [x, y, z], the first two along its foot, or three with a point at the head. n: strips from foot to head. */
  slope(f, { at, look = 'pantile', color, n }) {
    const { stripe, vary, cell, color: own } = LOOKS[look],
      [a, b, c, d = c] = at,
      mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t),
      up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0,
      count = f.near ? (n ?? Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / cell[1]))) : 1;
    for (let i = 0; i < count; i++) {
      const [t, u] = [i / count, (i + 1) / count],
        light = f.near ? 1 + (luck(i, a[0]) - 0.5) * 2 * vary - (i % 2) * stripe : 1 - stripe / 2,
        q = [mix(a, b, t), mix(a, b, u), mix(d, c, u), mix(d, c, t)],
        face = d === c ? q.slice(0, 3) : q;
      f.poly('plain', color ?? own, up ? face : face.reverse(), light);
    }
  },
  /** Flat things on a wall: painted fields, windows. list: [from, to, foot, head] measured along the wall from `a` to `b`, seen left to right. line: colour of a border. */
  panel(f, { a, b, list, color, line, slot = 'plain', edge = 0.12 }) {
    if (!f.near && slot === 'glass') slot = 'matte';
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      at = (t, y, o) => [a[0] + ux * t - uz * o, y, a[1] + uz * t + ux * o],
      face = (s, hex, [t0, t1, y0, y1], o) => f.poly(s, hex, [at(t0, y0, o), at(t1, y0, o), at(t1, y1, o), at(t0, y1, o)]);
    for (const q of list) {
      if (line !== undefined && f.near) face('plain', line, [q[0] - edge, q[1] + edge, q[2] - edge, q[3] + edge], 0.015);
      face(slot, color, q, 0.03);
    }
  },
  /** A level patch laid on what is there: coating, mat, water. */
  patch(f, { ring, y, look = 'white', color, dir }) {
    f.lay(look, wound(ring), y + 0.02, { color, dir });
  },
};

/** Builds the roof of a house from its entry in roofs.js. */
export function roofs(h, { parts = [], things = [] }) {
  const f = new Faces(h.near);
  for (const p of parts) part(f, p);
  for (const [kind, o] of things) {
    if (!THINGS[kind]) throw new Error(`no builder for "${kind}" on a roof`);
    if (h.near || !o.near) THINGS[kind](f, o);
  }
  f.hand(h);
}
