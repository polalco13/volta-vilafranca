import * as M from '../monument.js';
import { unproject } from '../city.js';
import { H } from '../land.js';
import { world } from './frame.js';
import { FRONTS } from './houses.js';

export const SITE = FRONTS[18];

/** Corners of the street front in the frame of SITE, solved from four photographs: Passeig, left pavilion, cut corner, right pavilion, Gran Via. */
export const CORNERS = [
  [-5.28, -0.07],
  [4.49, -0.05],
  [8.22, -1.42],
  [18.79, -12.39],
  [20.24, -15.86],
  [19.36, -31.96],
];
export const BACK = [
  [9.38, -31.69],
  [-5.45, -31.33],
];

/** How far the walls go down below the floor of the house: the pavement falls by 0.6 m to the end on Gran Via. */
export const FOUNDATION = 1.05;

const MIDDLE = 45.35,
  LINE = 30.06,
  names = ['P', 'L', 'C', 'R', 'G'];

/** The five planes: a: left end, length, ang: turn about the upright axis, d: direction to the right, n: outwards, lead and trail: half the turn at each end as a tangent. */
export const SIDES = Object.fromEntries(
  names.map((name, i) => {
    const a = CORNERS[i],
      b = CORNERS[i + 1],
      length = Math.hypot(b[0] - a[0], b[1] - a[1]),
      d = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    return [name, { a, b, length, d, n: [-d[1], d[0]], ang: Math.atan2(-d[1], d[0]), lead: 0, trail: 0 }];
  }),
);
for (let i = 1; i < names.length; i++) {
  const p = SIDES[names[i - 1]],
    q = SIDES[names[i]],
    t = Math.tan((q.ang - p.ang) / 2);
  p.trail = q.lead = t;
}

/** Place [x, z] at u metres from the left end of a side, `out` metres before its wall. */
export const spot = (side, u, out = 0) => {
  const { a, d, n } = SIDES[side];
  return [a[0] + d[0] * u + n[0] * out, a[1] + d[1] * u + n[1] * out];
};

/** Turns shapes drawn flat on a side (x from its left end, z outwards) into the frame of the house. */
export const onto = (side, list) => M.put(list, { rot: [0, SIDES[side].ang, 0], at: [SIDES[side].a[0], 0, SIDES[side].a[1]] });

/** The house h as one side sees it: what is added is drawn flat and turned into place. */
export function on(h, side) {
  const f = {
    near: h.near,
    far: h.far,
    add(name, ...list) {
      h.add(name, onto(side, list));
      return f;
    },
    put(slot, hex, ...list) {
      h.put(slot, hex, onto(side, list));
      return f;
    },
    glass(hex, ...list) {
      h.glass(hex, onto(side, list));
      return f;
    },
  };
  return f;
}

/** A corner of the front moved `out` metres before both walls that meet there. */
export function mitre(i, out) {
  const p = CORNERS[i],
    a = SIDES[names[i - 1]],
    b = SIDES[names[i]];
  if (!a || !b) return spot(names[Math.min(i, 4)], a ? a.length : 0, out);
  const k = out / (1 + a.n[0] * b.n[0] + a.n[1] * b.n[1]);
  return [p[0] + (a.n[0] + b.n[0]) * k, p[1] + (a.n[1] + b.n[1]) * k];
}

/** Where the white corner strips end on the three plastered walls. */
export const STRIP = { P: [0, 8.3], C: [1.56, 13.92], G: [1.65, 12.05] };

/** Line along the whole front, `out` before the plaster and `more` further before the corner strips and pavilions. */
export function along(out, more = 0) {
  const o = out + more;
  return [
    spot('P', 0, out),
    ...(more ? [spot('P', STRIP.P[1], out), spot('P', STRIP.P[1], o)] : []),
    mitre(1, o),
    mitre(2, o),
    ...(more ? [spot('C', STRIP.C[0], o), spot('C', STRIP.C[0], out), spot('C', STRIP.C[1], out), spot('C', STRIP.C[1], o)] : []),
    mitre(3, o),
    mitre(4, o),
    ...(more ? [spot('G', STRIP.G[0], o), spot('G', STRIP.G[0], out), spot('G', STRIP.G[1], out), spot('G', STRIP.G[1], o)] : []),
    spot('G', SIDES.G.length, o),
  ];
}

/** Where a shop stands that is drawn square to one side with its middle at u: at, rot and face as front() in frame.js gives them. */
export function stand(side, u) {
  const [x, z] = spot(side, u),
    [X, Z] = world(MIDDLE - x, LINE - z),
    rot = SITE.rot + SIDES[side].ang,
    c = Math.cos(rot),
    n = Math.sin(rot);
  return { at: unproject(X, Z), rot, face: ((Math.atan2(n, -c) * 180) / Math.PI + 360) % 360 };
}

/** How much higher (or, negative, lower) the pavement of the game lies one metre before a side than where the house stands. */
export function fall(side, u, out = 1) {
  const [x, z] = spot(side, u, out);
  return H(...world(MIDDLE - x, LINE - z)) - H(...world(MIDDLE, LINE));
}

/** Axes of the windows on each side, metres from its left end. */
export const AXES = { P: [2.29, 6.33], L: [2.0], C: [3.67, 7.71, 11.75], R: [1.93], G: [4.08, 9.87, 14.7] };

/** Openings of the ground floor right of the house door: [side, middle, half width, springing, crown]. */
export const ARCHES = [
  ['C', 11.73, 1.18, 4.65, 5.0],
  ['R', 1.9, 1.08, 4.65, 5.0],
  ['G', 4.05, 1.18, 4.55, 4.92],
  ['G', 9.75, 1.18, 4.55, 4.92],
  ['G', 14.6, 1.05, 4.5, 4.88],
];

/** A segmental arch from its left foot over the crown to the right one, with jambs down to `foot`. */
export function arch(x, half, spring, crown, foot, n = 16) {
  const rise = crown - spring,
    r = (half * half + rise * rise) / (2 * rise),
    a = Math.asin(half / r),
    m = M.seg(n, 6),
    line = [[x - half, foot]];
  for (let i = 0; i <= m; i++) {
    const t = -a + (2 * a * i) / m;
    line.push([x + Math.sin(t) * r, crown - r + Math.cos(t) * r]);
  }
  line.push([x + half, foot]);
  return line;
}
