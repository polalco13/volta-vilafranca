import * as M from '../monument.js';

/**
 * Passeig de Gràcia 30 has five fronts. Its wall above the ground floor turns at these places, [x, z] in the frame of FRONTS[30]:
 * F, E on Carrer de la Diputació, E to D a narrow front, D to C the cut corner, C to B a narrow front, B to A on Passeig de Gràcia.
 */
const TURN = { F: [-21.25, -32.86], E: [-20.83, -16.47], D: [-19.13, -12.46], C: [-8.21, -1.83], B: [-4.07, -0.33], A: [3.85, -0.35] };

/** One front, drawn flat: x from 0 at its left end to `width`, z towards the street. to() gives the place of a point on it in plan. */
function front(from, to) {
  const [a, b] = [TURN[from], TURN[to]],
    width = Math.hypot(b[0] - a[0], b[1] - a[1]),
    u = [(b[0] - a[0]) / width, (b[1] - a[1]) / width],
    n = [-u[1], u[0]],
    turn = Math.atan2(n[0], n[1]);
  return {
    width,
    u,
    n,
    turn,
    to: (x, out = 0) => [a[0] + u[0] * x + n[0] * out, a[1] + u[1] * x + n[1] * out],
    place: { at: [a[0], 0, a[1]], rot: [0, turn, 0] },
  };
}

export const SIDES = { diputacio: front('F', 'E'), west: front('E', 'D'), corner: front('D', 'C'), east: front('C', 'B'), gracia: front('B', 'A') };

/** The pavilion at the far end of Carrer de la Diputació, from 0 to here. */
export const PAVILION = 4.05;

/** Middles of the windows of each front. */
export const AXES = { diputacio: [6.35, 10.0, 13.72], pavilion: [2.1], west: [2.2], corner: [2.83, 7.62, 12.41], east: [2.2], gracia: [2.41, 5.83] };

/** How far the ground floor stands before the wall above it, and how far the narrow fronts reach past their corners there. */
export const GROUND = { diputacio: 0.15, pavilion: 0.3, west: 0.17, corner: 0.12, east: 0.17, gracia: 0.18, reach: 0.48 };

/** The floor of the shop. The pavement rises from -0.07 m at the party wall on Passeig de Gràcia to 0.33 m at the corner by Carrer de la Diputació. */
export const STEP = 0.34;

/** Openings of the ground floor: [left, right, foot, top]. */
export const OPENINGS = {
  pavilion: [0.95, 3.35, 0, 4.45],
  diputacio: [
    [5.3, 7.4, 0.95, 4.33],
    [8.95, 11.05, 0.42, 4.33],
    [12.67, 14.77, 0.42, 4.33],
  ],
  west: [0.75, 4.3, 0, 4.4],
  corner: [
    [1.72, 4.25, 0.58, 4.33],
    [10.98, 13.51, 0.56, 4.33],
  ],
  door: [6.53, 8.71, 0.4, 4.48],
  east: [0.12, 3.68, 0, 4.3],
  gracia: [
    [1.2, 3.5, 0.62, 4.28],
    [4.5, 6.8, 0.62, 4.28],
  ],
};

/** Where the line of front `a`, `out` before its wall, is met by the return that leaves front `b` at x. */
function meet(a, out, b, x) {
  const p = b.to(x),
    q = a.to(0, out),
    gap = (p[0] - q[0]) * a.n[0] + (p[1] - q[1]) * a.n[1],
    slope = b.n[0] * a.n[0] + b.n[1] * a.n[1];
  return b.to(x, -gap / slope);
}

/** The line of a storey in plan from left to right. outs: distance before the wall for each front, reach: how far the narrow fronts go past their corners. */
export function outline(outs, reach) {
  const { diputacio, west, corner, east, gracia } = SIDES;
  return [
    diputacio.to(0, outs.pavilion),
    diputacio.to(PAVILION + reach / 2, outs.pavilion),
    diputacio.to(PAVILION + reach / 2, outs.diputacio),
    meet(diputacio, outs.diputacio, west, -reach),
    west.to(-reach, outs.west),
    west.to(west.width + reach, outs.west),
    meet(corner, outs.corner, west, west.width + reach),
    meet(corner, outs.corner, east, -reach),
    east.to(-reach, outs.east),
    east.to(east.width + reach, outs.east),
    meet(gracia, outs.gracia, east, east.width + reach),
    gracia.to(gracia.width, outs.gracia),
  ];
}

/** The wall above the ground floor in plan, with the step of the pavilion. */
export const WALL = [SIDES.diputacio.to(0, 0.1), SIDES.diputacio.to(PAVILION, 0.1), SIDES.diputacio.to(PAVILION), TURN.E, TURN.D, TURN.C, TURN.B, TURN.A];

/** A house from house() whose shapes are drawn flat on one front, `out` before its wall, and turned into place. */
export function on(h, side, out = 0) {
  const { at, rot } = side.place,
    place = { at: [at[0] + side.n[0] * out, 0, at[2] + side.n[1] * out], rot },
    turned = list => list.flat(9).filter(Boolean).map(g => M.put(g, place));
  return {
    near: h.near,
    far: h.far,
    add: (name, ...list) => h.add(name, turned(list)),
    put: (slot, hex, ...list) => h.put(slot, hex, turned(list)),
    glass: (hex, ...list) => h.glass(hex, turned(list)),
  };
}
