import { street, world } from './frame.js';
import { CROSSINGS, isLaid, kerbT } from './pavement.js';

/**
 * What is painted on the main road of the block, in the street's own frame [s, t]. Read from the orthophotograph of 2020 (10 cm); those of 2024 and 2025 show the same lines (ICGC, CC BY 4.0).
 * From the odd side to the even one: a lane down for buses and taxis, one lane down, three lanes up, a lane up for buses and taxis.
 */
const WHITE = [152, 150, 143],
  TAR = [15, 15, 15.5],
  TOP = 129.85,
  LOW = 36.95,
  WEAR = 0.2;

/** Lines along the street: from s, to s, t, width. */
const LONG = [
  [LOW, 130.6, -6.1, 0.3],
  [LOW, TOP, -3.17, 0.12],
  [LOW, TOP, -2.93, 0.12],
  [LOW - 0.4, 101.8, 5.7, 0.3],
  ...[103.4, 107.4, 111.5, 115.6, 119.6, 123.7, 127.7].map(s => [s, s + 2.2, 5.7, 0.3]),
  ...[0, 2.85].flatMap(t => [
    ...Array.from({ length: 9 }, (_, k) => [40.4 + k * 6.68, 43.1 + k * 6.68, t, 0.12]),
    ...Array.from({ length: 8 }, (_, k) => [100.85 + k * 3.92, Math.min(TOP, 103.1 + k * 3.92), t, 0.12]),
  ]),
];
/** Lines across the street: s, from t, to t, width. */
const ACROSS = [
  [LOW, -8.7, -3, 0.5],
  [TOP, -3.2, 8.2, 0.5],
];
/** Straight arrows of the three lanes up. */
const ARROWS = [97.2, 111.8, 125.5].flatMap(s => [-1.55, 1.3, 4.2].map(t => [s, t]));
/** Words for buses and taxis: where, and which way the lane runs. */
const WORDS = [[51, 7.1, 1], [102.9, 7.1, 1], [125.4, -7.6, -1]];
/** Asphalt dug up and closed again: from s, to s, from t, to t. */
const REPAIRS = [
  [45.7, 49.1, -0.55, 1.95], [71.1, 73.5, -0.8, 2.1], [119.4, 122.7, 0.5, 5.5],
  [52.1, 52.8, -8.9, 8.6], [76.1, 76.7, -8.9, 8.6], [100.1, 100.8, -8.9, 8.6], [121.6, 122.5, -8.9, 8.4], [133.4, 134.3, -8.9, 8.4],
];
/** The hatched wedge before the crossing at Gran Via: its three corners, the point first, and its stripes, which run half across and half up the street: t less s. */
const WEDGE = [[30.4, -3.1], [22.1, -4.6], [22.2, 1.5]],
  WEDGE_STRIPES = [-23.3, -25, -26.9, -28.9, -31.2];

/** Whether a street of the graph lies on the ground that is laid by hand, so that nothing is painted there by rule. */
export const isOwnStreet = (S, e) => {
  const { x, z } = S.at(e, S.len[e] / 2, {});
  return isLaid(x, z);
};

/** Middles of the lanes of the main road: t for cars and for buses, taxis and bicycles, down the street and up. */
const LANES = { down: { cars: [-4.55], bus: -7.55 }, up: { cars: [-1.55, 1.4, 4.25], bus: 7.05 } };

/** The lanes of a street painted by hand, in metres right of its middle as the driver sees it: first those along the street's own line, then those against it. Null for streets without. */
export function lanesOf(S, e) {
  if (S.one[e] || !isOwnStreet(S, e)) return null;
  const at = S.at(e, S.len[e] / 2, {}),
    [s0, middle] = street(at.x, at.z),
    [s1] = street(at.x + at.dx, at.z + at.dz),
    ways = s1 > s0 ? ['up', 'down'] : ['down', 'up'],
    right = (way, t) => (way === 'up' ? t - middle : middle - t);
  return ways.map(way => ({ cars: LANES[way].cars.map(t => right(way, t)), bus: right(way, LANES[way].bus) }));
}

/** Paints the road of the block. paint: a Paint of src/road/paint.js; say(kind, x, z, yaw, options) puts words and arrows down. */
export function paintBlock(paint, say) {
  const bar = (a, b, wide, colour = WHITE, wear = WEAR) => paint.bar(...world(...a), ...world(...b), wide, colour, wear),
    [ox, oz] = world(0, 0),
    [ux, uz] = world(1, 0),
    up = Math.atan2(ux - ox, oz - uz),
    put = (kind, [s, t], way, options) => say(kind, ...world(s, t), way > 0 ? up : up + Math.PI, { wear: WEAR, ...options });
  for (const [a, b, c, d] of REPAIRS) bar([a, (c + d) / 2], [b, (c + d) / 2], d - c, TAR, 0.05);
  for (const [a, b, t, wide] of LONG) bar([a, t], [b, t], wide);
  for (const [s, a, b, wide] of ACROSS) bar([s, a], [s, b], wide);
  for (const s of CROSSINGS)
    for (const row of [s - 2.88, s + 2.88]) {
      const [odd, even] = [kerbT('odd', row), kerbT('even', row)],
        many = Math.floor((even - odd - 0.2) / 0.98),
        first = (odd + even) / 2 - ((many - 1) * 0.98) / 2;
      for (let k = 0; k < many; k++) bar([row, first + k * 0.98 - 0.25], [row, first + k * 0.98 + 0.25], 0.5);
    }
  for (const q of ARROWS) put('arrow', q, 1, { length: 2.4, width: 0.7 });
  for (const [s, t, way] of WORDS) put('bus_taxi', [s, t], way, { length: 4.4, width: 2 });
  WEDGE.forEach((p, i) => bar(p, WEDGE[(i + 1) % 3], 0.15));
  for (const c of WEDGE_STRIPES) {
    const ends = WEDGE.flatMap((p, i) => {
      const q = WEDGE[(i + 1) % 3],
        [d, e] = [p[1] - p[0] - c, q[1] - q[0] - c],
        u = d / (d - e);
      return d * e < 0 ? [[p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]] : [];
    });
    if (ends.length === 2) bar(...ends, 0.4);
  }
}
