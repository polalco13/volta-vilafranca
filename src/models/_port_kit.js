import { clump } from './_norrsken_leaves.js';

/** Tools for the buildings round the old harbour. Each is drawn in its own metres: x along its main front, z out of it, y up; `place` then turns it into the map. */
export const oblong = (x0, z0, x1, z1) => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];
export const rect = (x, y, w, h) => [
  [x - w / 2, y],
  [x + w / 2, y],
  [x + w / 2, y + h],
  [x - w / 2, y + h],
];
/** An opening with a flat arch above it that rises by `rise`, or with a round one if rise is half its width. Counter-clockwise from the lower left corner. */
export const arched = (x, y, w, h, rise = w / 2, n = 8) => {
  const a = w / 2,
    R = (a * a + rise * rise) / (2 * rise),
    from = Math.asin(Math.min(1, a / R)),
    P = [
      [x - a, y],
      [x + a, y],
    ];
  for (let i = 0; i <= n; i++) {
    const t = from - (2 * from * i) / n;
    P.push([x + Math.sin(t) * R, y + h - R + Math.cos(t) * R]);
  }
  return P;
};
/** Turns [x, z] of a building with its x axis at `yaw` radians (clockwise from east, seen from above) into metres of the map from meta.at. */
export const turner = (yaw, ox = 0, oz = 0) => {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return ([x, z]) => [+(ox + x * c - z * s).toFixed(2), +(oz + x * s + z * c).toFixed(2)];
};

/** A builder for one house. far: leave out what only shows close up. Its parts go to the slots of the kit; `room` is one more, see roomlit(). */
export function yard(k, far) {
  const { THREE, box, cyl, prism, put, paint, hash } = k,
    parts = {},
    extra = [];
  /** add(slot, shapes or lists of shapes ..., at?, ry?): keeps them under their material; at and ry move and turn them first. */
  const add = (slot, ...given) => {
    const ry = typeof given.at(-1) === 'number' ? given.pop() : 0,
      at = Array.isArray(given.at(-1)) && typeof given.at(-1)[0] === 'number' ? given.pop() : null,
      L = given.flat(5).filter(Boolean);
    if (at || ry) put(L, { at: at || [0, 0, 0], rot: [0, ry, 0] });
    (parts[slot] ||= []).push(...L);
    return L;
  };
  const shapeOf = (P, holes) => {
    const s = new THREE.Shape(P.map(p => new THREE.Vector2(...p)));
    for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
    return s;
  };
  /** A flat outline that looks along +z. */
  const flat = (P, hex, z = 0, holes = []) => paint(new THREE.ShapeGeometry(shapeOf(P, holes)), hex, 0, 0, z);
  /** The sides of an opening, from the face of the wall back by `deep`. */
  const reveal = (P, deep, hex, z = 0, skip = -1) => {
    const V = [];
    P.forEach((p, i) => {
      if (i === skip) return;
      const q = P[(i + 1) % P.length];
      V.push(p[0], p[1], z, q[0], q[1], z, q[0], q[1], z - deep, p[0], p[1], z, q[0], q[1], z - deep, p[0], p[1], z - deep);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
    g.computeVertexNormals();
    return paint(g, hex);
  };
  /** A wall that looks along +z, with real openings: its face and their sides. */
  const wall = (P, holes, hex, deep = 0.35, sides = hex) => [flat(P, hex, 0, holes), ...holes.map(h => reveal(h, deep, sides))];
  /** A strip that follows an outline, t wide outside it, and stands out of the wall by d. closed: also along the foot. */
  const trim = (P, t, d, hex, closed = false) => {
    const grown = P.map((p, i) => {
        const a = P[(i + P.length - 1) % P.length],
          b = P[(i + 1) % P.length],
          u = [p[0] - a[0], p[1] - a[1]],
          v = [b[0] - p[0], b[1] - p[1]],
          lu = Math.hypot(...u) || 1,
          lv = Math.hypot(...v) || 1,
          n = [u[1] / lu + v[1] / lv, -u[0] / lu - v[0] / lv],
          m = 2 / Math.max(0.6, n[0] * n[0] + n[1] * n[1]);
        return [p[0] + n[0] * t * m, p[1] + n[1] * t * m];
      }),
      V = [],
      quad = (a, b, c, e) => V.push(...a, ...b, ...c, ...a, ...c, ...e);
    P.forEach((p, i) => {
      if (!closed && i === 0) return;
      const j = (i + 1) % P.length,
        q = P[j],
        G = grown[i],
        H = grown[j];
      quad([p[0], p[1], d], [G[0], closed || i !== 1 ? G[1] : p[1], d], [H[0], closed || j !== 0 ? H[1] : q[1], d], [q[0], q[1], d]);
      quad([G[0], G[1], d], [G[0], G[1], 0], [H[0], H[1], 0], [H[0], H[1], d]);
      if (d > 0.08) quad([q[0], q[1], d], [q[0], q[1], 0], [p[0], p[1], 0], [p[0], p[1], d]);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
    g.computeVertexNormals();
    return paint(g, hex);
  };
  /** A bar between two points of the plan at height y. */
  const bar = (a, b, y, h, d, hex) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return put(box(l, h, d, hex), { at: [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2], rot: [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0] });
  };
  /** Rail with uprights along a line of the plan. */
  const rail = (L, y, hex = 0x8e9698, { h = 1.05, wires = 3, glass = false, step = 1.6 } = {}) => {
    for (let i = 0; i < L.length - 1; i++) {
      const a = L[i],
        b = L[i + 1],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / step));
      add('metal', bar(a, b, y + h, 0.045, 0.05, hex));
      if (glass) add('clear', bar(a, b, y + h * 0.5, h * 0.86, 0.02, 0xbfd8d2));
      if (far) continue;
      if (!glass) for (let w = 1; w <= wires; w++) add('metal', bar(a, b, y + (h * w) / (wires + 1), 0.014, 0.014, hex));
      for (let j = i ? 1 : 0; j <= n; j++) add('metal', box(0.045, h, 0.045, hex, a[0] + ((b[0] - a[0]) * j) / n, y + h / 2, a[1] + ((b[1] - a[1]) * j) / n));
    }
  };
  /** A square parasol, w across. shut: tied up round its pole. */
  const parasol = (x, z, y, w = 3, hex = 0xece6d8, { h = 2.55, ry = 0, shut = false } = {}) => {
    const g = shut ? [cyl(0.06, 0.2, 1.5, hex, 7, 0, h - 0.55, 0)] : [k.spire(w / 2, h, h + w * 0.17, hex, 4, 0.03), box(w, 0.16, w, hex, 0, h - 0.07, 0)];
    add('cloth', g, [x, y, z], ry);
    add('metal', cyl(0.035, 0.035, h + 0.25, 0xb9b6ae, far ? 4 : 7, x, y + h / 2 + 0.1, z));
    if (!far) add('matte', box(0.7, 0.12, 0.7, 0x77736b, x, y + 0.06, z));
  };
  /** A table laid for guests and its chairs. */
  const table = (x, z, y, ry = 0, { chair = 0xe4e1d9, top = 0xf1eee7, seats = 4 } = {}) => {
    if (far) return;
    const g = [box(0.8, 0.04, 0.8, top, 0, 0.74, 0), paint(new THREE.CylinderGeometry(0.035, 0.05, 0.72, 5, 1, true), 0x3a3a38, 0, 0.37, 0)];
    for (let i = 0; i < seats; i++) {
      const a = (i * Math.PI) / 2,
        d = 0.66 + 0.08 * hash(Math.round(x * 10) + i, Math.round(z * 10)),
        c = [box(0.44, 0.05, 0.44, chair, 0, 0.45, 0), box(0.44, 0.4, 0.04, chair, 0, 0.68, 0.21)];
      for (const u of [-0.19, 0.19]) for (const v of [-0.19, 0.19]) c.push(paint(new THREE.CylinderGeometry(0.022, 0.018, 0.44, 3, 1, true), chair, u, 0.22, v));
      g.push(...put(c, { at: [Math.sin(a) * d, 0, Math.cos(a) * d], rot: [0, a, 0] }));
    }
    add('matte', g, [x, y, z], ry);
  };
  /** A long planter with green in it. */
  const planter = (a, b, y, hex = 0x4d372b, { h = 0.62, w = 0.5, tall = 0.5, tones = [0x4e6236, 0x64743f, 0x75804f, 0x586b3f] } = {}) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / (far ? 3.2 : 1)));
    add('matte', bar(a, b, y + h / 2, h, w, hex));
    if (!far) add('matte', bar(a, b, y + h, 0.05, w + 0.05, hex));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        x = a[0] + (b[0] - a[0]) * t,
        z = a[1] + (b[1] - a[1]) * t,
        s = hash(Math.round(x * 9), Math.round(z * 9));
      add('leaf', clump(k, [x, y + h - 0.12, z], far ? 1.3 : (w > 0.9 ? 0.62 : 0.5) + s * 0.15, tall * (0.55 + s * 1.1), far ? 9 : w > 0.9 ? 96 : 32, far ? 0.9 : 0.27, tones));
    }
  };
  /** A lantern of the old harbour on its bracket, for a wall that looks along +z. */
  const lantern = (x, y, z, ry = 0) => {
    add('glow', cyl(0.17, 0.1, 0.34, 0xffd49a, 6, 0, 0, 0.62), [x, y, z], ry);
    if (!far) add('paint', [cyl(0.02, 0.24, 0.16, 0x1b1c1d, 6, 0, 0.25, 0.62), box(0.03, 0.03, 0.66, 0x1b1c1d, 0, 0.34, 0.33), box(0.03, 0.36, 0.03, 0x1b1c1d, 0, 0.18, 0.02)], [x, y, z], ry);
  };
  /** A lamp that hangs at a height of y under a parasol or a ceiling. */
  const lamp = (x, y, z, r = 0.13) => add('glow', paint(new THREE.OctahedronGeometry(r, far ? 0 : 1), 0xffc98a, x, y, z));
  /** Bulbs on a wire that sags between two points. */
  const bulbs = (a, b, n = 9, sag = 0.35) => {
    if (far) return;
    const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i++) {
      add('matte', k.rod(at(i / n), at((i + 1) / n), 0.008, 0x1b1c1d, 0.008, 3));
      const p = at((i + 0.5) / n);
      add('glow', paint(new THREE.OctahedronGeometry(0.055, 0), 0xffdca8, p[0], p[1] - 0.07, p[2]));
    }
  };
  /** Rows of solar panels on a roof. */
  const solar = (x0, z0, x1, z1, y, { rows = 4, tilt = 0.18 } = {}) => {
    for (let i = 0; i < rows; i++) {
      const z = z0 + ((i + 0.5) / rows) * (z1 - z0),
        d = ((z1 - z0) / rows) * 0.72;
      add('glass', put(box(x1 - x0, 0.05, d, 0x1c2a44), { at: [(x0 + x1) / 2, y + 0.3, z], rot: [tilt, 0, 0] }));
      if (!far) for (let x = x0 + 1.05; x < x1 - 0.3; x += 1.05) add('metal', put(box(0.03, 0.02, d, 0xb9bcbc), { at: [x, y + 0.335, z], rot: [tilt, 0, 0] }));
    }
  };
  /** Boxes, ducts and fans on a flat roof, by chance that hangs on their place. */
  const plant = (x0, z0, x1, z1, y, n, seed = 1) => {
    for (let i = 0; i < n; i++) {
      const r = q => hash(i * 7 + seed, q + seed * 13),
        w = 0.9 + r(1) * 2.4,
        d = 0.8 + r(2) * 1.3,
        h = 0.5 + r(3) * 0.9;
      add('plain', box(w, h, d, [0xc6c7c2, 0xb2b4b0, 0xd6d5ce, 0xa3a6a3][Math.floor(r(4) * 4)], x0 + r(5) * (x1 - x0), y + h / 2, z0 + r(6) * (z1 - z0)));
    }
  };
  /** Turns all that was added into the map and gives what build() returns. */
  const place = (yaw, ox = 0, oz = 0) => {
    const T = { at: [ox, 0, oz], rot: [0, -yaw, 0] };
    if (parts.room) {
      extra.push({ geo: k.merge(parts.room), mat: roomlit(k) });
      delete parts.room;
    }
    for (const L of Object.values(parts)) put(L, T);
    for (const e of extra) put(e.geo, T);
    return { parts, extra };
  };
  return { far, parts, extra, add, flat, reveal, wall, trim, bar, rail, parasol, table, planter, lantern, lamp, bulbs, solar, plant, place, prism };
}

const lit = {};
/** A material slot under floodlights after dark: code gives how strong, from y in metres above the house's foot. Near and far must ask for the same name. */
export function floodlit(k, slot, name, code) {
  const key = `${name} ${slot}`;
  if (lit[key]) return lit[key];
  const base = k.materials()[slot],
    m = (lit[key] = base.clone()),
    was = base.onBeforeCompile;
  m.name = key;
  m.onBeforeCompile = (s, r) => {
    was?.call(base, s, r);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      if (uNight > .01) { vec3 n_ = normalize(kN); float y = kP.y, e_ = ${code}; totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .7, .38) * e_ * clamp(.9 - .5 * n_.y, .2, 1.3) * uNight; }`
    );
  };
  m.customProgramCacheKey = () => key;
  return m;
}

/** One landmark from several houses, each already placed. Shapes of the same material become one. */
export const joined = (k, ...houses) => {
  const parts = {},
    same = new Map();
  for (const h of houses) {
    for (const [slot, L] of Object.entries(h.parts)) (parts[slot] ||= []).push(...L);
    for (const { geo, mat } of h.extra) same.set(mat, [...(same.get(mat) || []), geo]);
  }
  const one = L => {
    if (L.length === 1) return L[0];
    const g = new k.THREE.BufferGeometry();
    for (const [name, { itemSize }] of Object.entries(L[0].attributes)) {
      const all = new Float32Array(L.reduce((t, q) => t + q.attributes[name].array.length, 0));
      let at = 0;
      for (const q of L) {
        all.set(q.attributes[name].array, at);
        at += q.attributes[name].array.length;
      }
      g.setAttribute(name, new k.THREE.BufferAttribute(all, itemSize));
    }
    return g;
  };
  return { parts, extra: [...same].map(([mat, L]) => ({ geo: one(L), mat })) };
};

let rooms = null;
/** Large panes with a restaurant or a shop behind them: the game's window glass by day; after dark whole bays glow, softly and each a little different, instead of single panes, while the house is open. */
export function roomlit(k) {
  if (rooms) return rooms;
  const base = k.materials().window,
    m = (rooms = base.clone()),
    was = base.onBeforeCompile;
  m.name = 'port rooms';
  m.onBeforeCompile = (s, r) => {
    was?.call(base, s, r);
    s.fragmentShader = s.fragmentShader.replace(
      /if \(uNight > \.05\) \{ vec3 c = floor\(kP \* vec3\(\.62, \.3, \.62\)[^}]*\}/,
      `if (uNight > .01) { vec3 n_ = normalize(kN); float u_ = dot(kP, vec3(-n_.z, 0., n_.x)), f_ = kP.y / 3.7, y_ = fract(f_), h_ = kh(vec3(floor(u_ / 3.3), floor(f_), 1.)), g_ = kh(vec3(floor(u_ / .62), floor(f_), 5.)), in_ = kUse > 1015. ? 1. : inUse(kUse, floor(f_), floor(u_ / 10.), h_);
        float lamp_ = smoothstep(.16, .02, length(vec2((fract(u_ / 1.65) - .5) * 1.65, (y_ - .68) * 3.7))) * (1. - smoothstep(.1, .5, fwidth(u_))), low_ = mix(.35 + .3 * g_, 1., smoothstep(.12 + .16 * g_, .2 + .18 * g_, y_));
        totalEmissiveRadiance += (mix(vec3(1., .5, .2), vec3(1., .68, .38), h_) * (.05 + .3 * smoothstep(.12, .75, h_)) * low_ * (.7 + .5 * y_) + vec3(1., .8, .55) * lamp_ * step(.3, h_) * .9) * in_ * uNight; }`
    );
  };
  m.customProgramCacheKey = () => 'port-rooms';
  return m;
}
