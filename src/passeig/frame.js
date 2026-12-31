import { BCN, unproject } from '../city.js';

/** The block's own frame: s metres up the street from the middle of the Gran Via fountain, t metres to the right of the axis. Even house numbers have positive t. In any other city it lies out of reach, and so does all that is laid, taken away or painted by it. */
const ORIGIN = BCN ? [-144, -271] : [1e6, 1e6],
  UP = [-0.67983528, -0.73336484],
  ACROSS = [0.73336484, -0.67983528];
/** The same for shaders. */
export const FRAME = { origin: ORIGIN, up: UP, across: ACROSS };

/** World metres [x, z] of a place in the street's frame. */
export const world = (s, t) => [ORIGIN[0] + s * UP[0] + t * ACROSS[0], ORIGIN[1] + s * UP[1] + t * ACROSS[1]];

/** Street frame [s, t] of a place in world metres. */
export const street = (x, z) => [
  (x - ORIGIN[0]) * UP[0] + (z - ORIGIN[1]) * UP[1],
  (x - ORIGIN[0]) * ACROSS[0] + (z - ORIGIN[1]) * ACROSS[1],
];

/** Building lines measured by the Cadastre. */
export const LINE = { even: 30.06, odd: -31.62 };

/**
 * Where a house front stands. from, to: its two ends along the street in metres.
 * The house is drawn with x to the right as seen from the street, 0 in the middle of the front, y up and z towards the street.
 * `at` and `rot` place it on the map; plan() turns its own [x, z] into metres east and south of `at`, as `covers` and `solid` want them.
 */
export function front(side, from, to, t = LINE[side]) {
  const [X, Z] = world((from + to) / 2, t),
    way = side === 'even' ? -1 : 1,
    rot = Math.atan2(ACROSS[0] * way, ACROSS[1] * way),
    c = Math.cos(rot),
    n = Math.sin(rot);
  return {
    at: unproject(X, Z),
    rot,
    width: Math.abs(to - from),
    face: ((Math.atan2(n, -c) * 180) / Math.PI + 360) % 360,
    plan: (x, z) => [x * c + z * n, -x * n + z * c],
  };
}
