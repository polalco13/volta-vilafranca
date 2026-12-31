import * as M from '../monument.js';
import { FOUNDATION, SIDES, spot } from './corner18.js';

const OUT = 0.15,
  /** Length of the straight tangents that the round corner replaces. */
  TANGENT = 2.0;

/** Plan of the jeweller's front that Sert built in 1934: straight on the Passeig, a quarter of a turn's half on a radius of 4.7 m, straight on the cut corner. */
const CURVE = (() => {
  const { P, C } = SIDES,
    a = spot('P', 0, OUT),
    b = spot('C', 0, OUT),
    det = P.d[1] * C.d[0] - P.d[0] * C.d[1],
    reach = ((b[1] - a[1]) * C.d[0] - (b[0] - a[0]) * C.d[1]) / det,
    peak = [a[0] + P.d[0] * reach, a[1] + P.d[1] * reach],
    turn = C.ang - P.ang,
    r = TANGENT / Math.tan(turn / 2),
    middle = [peak[0] - P.d[0] * TANGENT - P.n[0] * r, peak[1] - P.d[1] * TANGENT - P.n[1] * r],
    straight = reach - TANGENT,
    end = [peak[0] + C.d[0] * TANGENT, peak[1] + C.d[1] * TANGENT];
  return { a, r, turn, middle, straight, end, bow: r * turn };
})();

/** Length of the front along its line, and where its parts lie, all read from three photographs. */
export const LENGTH = 19.5;
export const DOOR = [0.68, 2.81],
  CASES = [
    [2.91, 5.07],
    [5.35, 7.6],
    [7.87, 10.14],
    [10.5, 13.3],
    [13.55, 15.85],
    [16.2, 18.1],
  ],
  CASE = [1.05, 2.37],
  BLOCKS = [0.68, 18.27, 3.02, 4.68];

/** Place [x, z] and direction at s metres along the front, `out` before its face. */
export function at(s, out = 0) {
  const { P, C } = SIDES,
    { a, r, turn, middle, straight, end, bow } = CURVE;
  if (s <= straight) return { p: [a[0] + P.d[0] * s + P.n[0] * out, a[1] + P.d[1] * s + P.n[1] * out], ang: P.ang };
  if (s >= straight + bow) {
    const t = s - straight - bow;
    return { p: [end[0] + C.d[0] * t + C.n[0] * out, end[1] + C.d[1] * t + C.n[1] * out], ang: C.ang };
  }
  const ang = P.ang + (turn * (s - straight)) / bow;
  return { p: [middle[0] + Math.sin(ang) * (r + out), middle[1] + Math.cos(ang) * (r + out)], ang };
}

/** Points along the front from s0 to s1, close together where it is round. */
export function trace(s0, s1, out = 0) {
  const { straight, bow } = CURVE,
    n = M.near() ? 18 : 5,
    stops = [s0];
  for (let i = 0; i <= n; i++) {
    const s = straight + (bow * i) / n;
    if (s > s0 + 1e-3 && s < s1 - 1e-3) stops.push(s);
  }
  stops.push(s1);
  return stops.map(s => at(s, out).p);
}

/** A skin along the front between two heights. */
export const band = (s0, s1, y0, y1, out = 0) => {
  const line = trace(s0, s1, out);
  return M.surface([y0, y1].map(y => line.map(([x, z]) => [x, y, z])), { blocks: 0 });
};

/** Moves shapes drawn flat (x along the front from s, z outwards) to their place. */
export const set = (s, list, out = 0) => {
  const { p, ang } = at(s, out);
  return M.put(list, { rot: [0, ang, 0], at: [p[0], 0, p[1]] });
};

/** A bar that follows the front: t thick, from y0 to y1. */
const bar = (s0, s1, y0, y1, t, from = 0) => M.moulding([[0, 0], [t, 0], [t, y1 - y0], [0, y1 - y0]], trace(s0, s1, from), { y: y0, blocks: 0 });

export const STEEL = 0x393b3c;
const JOINT = 0x55585a;

/** Granite with grains of 6 to 9 mm: the drawing of the stone is laid on much larger than the masons' kit does. */
const grained = g => {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.055, uv.getY(i) * 0.055);
  return g;
};

const chance = (i, n) => Math.abs(Math.sin(i * (12.9898 + n * 65.31) + n) * 43758.5453) % 1;

/** Bright grains in the black granite, n of them scattered between s0 and s1 along the front and y0 and y1 up it. */
function glitter(s0, s1, y0, y1, n, [least, most], seed) {
  const g = new M.Mesh({ blocks: 0 });
  for (let i = 0; i < n; i++) {
    const { p, ang } = at(s0 + chance(i, seed) * (s1 - s0), 0.003),
      y = y0 + chance(i, seed + 1) * (y1 - y0),
      r = least + (most - least) * chance(i, seed + 2) ** 2,
      a = chance(i, seed + 3) * 6.28,
      corner = [0, 2.1, 4.2].map(d => {
        const u = Math.cos(a + d) * r;
        return g.vert(p[0] + Math.cos(ang) * u, y + Math.sin(a + d) * r, p[1] - Math.sin(ang) * u, Math.sin(ang), 0, Math.cos(ang), 0, 0);
      });
    g.i.push(...corner);
  }
  return g.done();
}

/** Wall of glass blocks, n by rows: pale joints, the rim of each block and its ribbed face, lit from behind at night. */
function pavement(h, [b0, b1, y0, y1], n, rows) {
  const step = (b1 - b0) / n,
    tall = (y1 - y0) / rows,
    CELLS = [0x686f66, 0x646b63, 0x6d7469, 0x616861];
  if (h.far) {
    h.put('glow', 0x676e65, band(b0, b1, y0, y1, 0.004));
    const upright = [];
    for (let i = 0; i <= n; i++) upright.push(set(b0 + i * step, M.put(M.face([[-0.011, y0], [0.011, y0], [0.011, y1], [-0.011, y1]], { blocks: 0 }), { at: [0, 0, 0.012] })));
    h.put('plain', 0xd3d5cc, upright);
    for (let j = 0; j <= rows; j++) h.put('plain', 0xd3d5cc, band(b0, b1, y0 + j * tall - 0.011, y0 + j * tall + 0.011, 0.014));
    return;
  }
  h.put('plain', 0xe6e6df, band(b0, b1, y0, y1, 0.004));
  const rim = [],
    cells = CELLS.map(() => []);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < rows; j++) {
      const y = y0 + j * tall,
        u = b0 + (i + 0.5) * step,
        w = step / 2 - 0.026,
        t = tall / 2 - 0.026;
      rim.push(set(u, M.put(M.block(step - 0.02, tall - 0.02, 0.012, { open: true }), { at: [0, y + 0.01, 0.01] })));
      cells[Math.floor(chance(i * 11 + j, 5) * CELLS.length)].push(set(u, M.put(M.face([[-w, -t], [w, -t], [w, t], [-w, t]], { blocks: 0 }), { at: [0, y + tall / 2, 0.0175] })));
    }
  h.put('plain', 0x9ba18c, rim);
  cells.forEach((list, i) => h.put('glow', CELLS[i], list));
}

/** Black granite, a wall of glass blocks, a sill of steel, pink granite with six show cases and the porch on the left. */
export function jeweller(h) {
  const { near } = h,
    [d0, d1] = DOOR,
    [b0, b1, y0, y1] = BLOCKS,
    steel = near ? 'matte' : 'plain',
    top = 5.45,
    foot = -FOUNDATION;
  h.add('black', band(0, d0, foot, top), band(b1, LENGTH, foot, top), band(d0, b1, y1, top));
  h.add('black', M.surface([foot, top].map(y => [at(LENGTH).p, at(LENGTH, -0.3).p].map(([x, z]) => [x, y, z]))), M.surface([foot, top].map(y => [at(0, -0.3).p, at(0).p].map(([x, z]) => [x, y, z]))));
  h.put(steel, STEEL, bar(0, LENGTH, 5.45, 5.62, 0.36, -0.1), bar(0, LENGTH, 5.41, 5.45, 0.3, 0), bar(d0, b1, 2.86, y0, 0.07));
  h.put('plain', 0xd9dad4, bar(0, LENGTH, 5.38, 5.41, 0.12));

  pavement(h, BLOCKS, Math.round((b1 - b0) / 0.277), 10);

  const [c0, c1] = CASE,
    edge = [d1, ...CASES.flat(), b1];
  h.add('pink', grained(band(d1, b1, 0.18, c0)), grained(band(d1, b1, c1, 2.86)));
  for (let i = 0; i < edge.length; i += 2) h.add('pink', grained(band(edge[i], edge[i + 1], c0, c1)));
  h.put('matte', 0x23282b, bar(d1, b1, foot, 0.18, 0.02));
  for (const [a, b] of CASES) {
    h.put(steel, STEEL, bar(a, b, c0, c0 + 0.07, 0.05), bar(a, b, c1 - 0.07, c1, 0.05));
    for (const s of [a + 0.035, b - 0.035]) h.put(steel, STEEL, set(s, M.put(M.block(0.07, c1 - c0, 0.1), { at: [0, c0, 0] })));
  }

  const deep = -1.3,
    [p, q] = [at(d0).p, at(d1).p],
    [r, s] = [at(d0, deep).p, at(d1, deep).p],
    wall = (a, b) => M.surface([foot, 2.95].map(y => [a, b].map(([x, z]) => [x, y, z])));
  h.add('black', wall(p, r), wall(s, q));
  h.put('matte', 0x191a1b, M.surface([[p, q], [r, s]].map(l => l.map(([x, z]) => [x, 2.86, z])), { flip: true }));
  if (!near) {
    h.put('matte', 0x14100d, wall(r, s));
    return;
  }

  const fields = [[d0, b1, y1 + 0.02, top - 0.03, 0.57], [b1 + 0.02, LENGTH - 0.02, 0, top - 0.03, 0.28], [0.02, d0 - 0.02, 0, top - 0.03, 0.15]];
  fields.forEach(([s0, s1, a, b, share], i) => {
    h.put('plain', 0x8a918e, glitter(s0, s1, a, b, Math.round(5200 * share), [0.002, 0.007], i * 8 + 3));
    h.put('plain', 0xe6eae7, glitter(s0, s1, a, b, Math.round(1500 * share), [0.0025, 0.011], i * 8 + 7));
  });

  const lines = [];
  for (let u = d0 + 1.3; u < b1; u += 1.38) lines.push([u, y1, top]);
  for (let u = d1 + 0.9; u < b1; u += 0.92) {
    lines.push([u, 0.18, c0], [u, c1, 2.86]);
  }
  for (const [u, a, b] of lines) h.put('plain', a < 3 ? 0x6d4f3b : JOINT, set(u, M.put(M.face([[-0.004, a], [0.004, a], [0.004, b], [-0.004, b]], { blocks: 0 }), { at: [0, 0, 0.004] })));
  for (const y of [1.2, 2.42, 3.62, 4.68]) for (const [a, b] of [[0, d0], [b1, LENGTH]]) h.put('plain', JOINT, band(a, b, y - 0.004, y + 0.004, 0.004));
}
