import { street, world } from './frame.js';

/**
 * The ground of the block between Gran Via and Carrer de la Diputació, in the street's own frame [s, t].
 * Kerbs and side lanes come from the 1:500 map of the city (ICGC and AMB, CC BY 4.0), ramps, bands and covers from the orthophotographs of 2020 (10 cm) and 2024 (25 cm, both ICGC, CC BY 4.0).
 */

/** The ground that tools/surveyed-street.mjs lays anew: from s to s, from t to t. */
export const LAID = { s: [17.8, 147.2], t: [-36.5, 41] };

/** The kerb round the pavement of each side, from neighbour street to neighbour street, with the pavement to its right. Both ends lie beyond the laid ground. */
export const KERB_LINES = {
  odd: [
    [142.12, -36.89], [143.27, -11.34], [143.2, -10.95], [143.05, -10.58], [142.65, -10.01], [142.08, -9.6], [141.71, -9.45], [141.32, -9.37],
    [27.9, -9], [26.9, -9.08], [25.92, -9.28], [24.88, -9.63], [23.98, -10.07], [23.15, -10.62], [22.38, -11.26], [21.64, -12.07],
    [21.05, -12.88], [20.58, -13.76], [20.12, -14.98], [19.87, -16.15], [18.93, -26.23], [18.32, -32.53], [18.26, -35.09], [17.99, -39.57],
  ],
  even: [
    [22.65, 45.34], [21.64, 18.34], [21.8, 16.84], [21.97, 15.9], [22.41, 14.55], [22.77, 13.81], [23.12, 13.2], [24.02, 12],
    [24.64, 11.36], [25.26, 10.81], [26.37, 10.05], [27.57, 9.48], [29.01, 9.09], [30.95, 8.79], [141.68, 8.38], [142.42, 8.49],
    [143.09, 8.8], [143.41, 9.05], [143.68, 9.34], [144.06, 9.98], [144.24, 10.71], [145.36, 40.8], [145.38, 41.4],
  ],
};

/** Ground under the shops, from a hand's breadth behind their glass: from s, to s, from t, to t. The pavement ends there, for it climbs along the fronts and their floors do not. */
export const ROOMS = [
  [41.6, 99.3, -46, -32.07],
  [40.6, 85.4, 30.51, 46],
  [89.95, 120, 30.51, 46],
];

/** Where the kerb of the main road lies at s. */
export function kerbT(side, s) {
  const line = KERB_LINES[side],
    i = line.findIndex((p, k) => k && Math.abs(p[1]) < 13 && (line[k - 1][0] - s) * (p[0] - s) <= 0);
  const [a, b] = [line[i - 1], line[i]];
  return a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]);
}

/** Crossings of the main road: s of their middle. Their two dotted lines stand 5.8 m apart. */
export const CROSSINGS = [33.35, 133.63];

/** The side lanes lie level with the pavement. t of both edges, s of both ends, s and t of the loading bay beside them. */
export const SIDE_LANES = [
  { t: [-19.86, -17.05], s: [19.45, 142.95], bay: { s: [98.7, 123.7], t: [-17.05, -14.92] } },
  { t: [16.45, 20], s: [21.7, 144.45], bay: { s: [98.25, 124.3], t: [13.72, 16.45] } },
];
const KERB = 0.12,
  RAMP = 1.3;

/** The place on the kerb of a neighbour street where t is reached, and the direction of the stone there. end: 0 at Gran Via, 1 at Diputació. */
function kerbAt(line, t, end) {
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1], line[k]],
      u = (t - a[1]) / (b[1] - a[1]),
      s = a[0] + (b[0] - a[0]) * u;
    if (u >= 0 && u <= 1 && s > 80 === end > 0) return { at: world(s, t), along: [b[0] - a[0], b[1] - a[1]] };
  }
  throw new Error(`src/passeig/pavement.js: no kerb at t = ${t}. Look at KERB_LINES.`);
}

/** Where the side lanes climb over the kerbs of the neighbour streets: dropped kerbs as src/road/kerb.js describes them. */
export const LANE_RAMPS = ['odd', 'even'].flatMap((side, i) =>
  [0, 1].map(end => {
    const { t } = SIDE_LANES[i],
      { at: [x, z], along } = kerbAt(KERB_LINES[side], (t[0] + t[1]) / 2, end),
      [ox, oz] = world(0, 0),
      [x1, z1] = world(...along),
      long = Math.hypot(...along),
      [tx, tz] = [(x1 - ox) / long, (z1 - oz) / long];
    return { x, z, tx, tz, nx: -tz, nz: tx, t: 0, room: 9, ramp: true };
  })
);

/** Height of the side lanes of the block above the road, for what drives there. Undefined away from them. */
export function laneHeight(x, z) {
  const [s, t] = street(x, z);
  for (const lane of SIDE_LANES) {
    if (t < lane.t[0] - 1.5 || t > lane.t[1] + 1.5 || s < lane.s[0] || s > lane.s[1]) continue;
    return KERB * Math.min(1, (s - lane.s[0]) / RAMP, (lane.s[1] - s) / RAMP);
  }
  return undefined;
}

/** Whether a place lies on a side lane, where nobody strolls although it is level with the pavement. */
export const onLane = (x, z) => {
  const [s, t] = street(x, z);
  return SIDE_LANES.some(lane => s > lane.s[0] && s < lane.s[1] && t > lane.t[0] && t < lane.t[1]);
};

/** Whether a place lies on the ground that is laid out by hand. */
export function isLaid(x, z, margin = 0) {
  const [s, t] = street(x, z);
  return s > LAID.s[0] - margin && s < LAID.s[1] + margin && t > LAID.t[0] - margin && t < LAID.t[1] + margin;
}
