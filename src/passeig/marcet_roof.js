import { hash } from '../data.js';
import * as M from '../monument.js';
import { RIDGE, antefix, belt, loop, side } from './marcet.js';
import { bow, box, casement, plate, stone, wire } from './parts.js';

/** Reds of the flat tiles on the wings, and of the glazed scales on the domes with their few blue ones. */
const TILES = [0x9a5a4a, 0xa66452, 0x874a40, 0x935349, 0xb07060, 0x7e4a44],
  SCALES = [0x8c4a4a, 0x7c4046, 0x98584f, 0x6f3f48, 0x9c6260, 0x665a66, 0x844a4c, 0x744448],
  BED = 0x6b4038;

/**
 * Scale tiles in rows on a slope. at(u, s): the point [x, y, z] u metres along the slope and s metres up from its foot, lifted by a third number.
 * long: length from foot to ridge, span(s): from and to along the row at that height, free(u, s): false where something else stands.
 */
function scaled(at, { long, span, step, wide, tones, round = false, free = () => true }) {
  const g = new M.Mesh({ blocks: 0 }),
    half = wide / 2,
    rows = Math.floor(long / step),
    shape = round
      ? [[-0.36, 0.14], [0, -0.04], [0.36, 0.14], [0.49, 0.6], [0.49, 1.4], [-0.49, 1.4], [-0.49, 0.6]]
      : [[-0.3, 0.02], [0.3, 0.02], [0.49, 0.35], [0.49, 1.3], [-0.49, 1.3], [-0.49, 0.35]],
    under = shape.map(p => p[1] > 1);
  for (let i = 0; i < rows; i++) {
    const s = i * step,
      [a, b] = span(s + step * 0.5),
      shift = i % 2 ? 0.5 : 0;
    for (let j = Math.floor(a / wide); j <= Math.ceil(b / wide); j++) {
      const x = (j + shift) * wide;
      if (x + half < a + 0.03 || x - half > b - 0.03 || !free(x, s)) continue;
      const from = g.c.length;
      g.tint = tones[Math.floor(hash(i, j + 50) * tones.length)];
      g.poly(shape.map(([u, v], k) => at(Math.min(b, Math.max(a, x + u * wide)), Math.min(long, Math.max(0, s + v * step)), under[k] ? 0.006 : 0.04)));
      if (g.c.length > from) under.forEach((dark, k) => {
        if (dark) for (let c = 0; c < 3; c++) g.c[from + k * 4 + c] *= 0.42;
      });
    }
  }
  return g.done();
}

/** A roof with hips over a rectangle on one of the sides, tiled on the three slopes that the street sees. */
export function hip(h, name, u0, u1, z0, z1, eave, ridge, inset) {
  const q = side(h, name),
    m = (z0 + z1) / 2,
    rise = ridge - eave,
    A = [u0, eave, z0],
    B = [u1, eave, z0],
    C = [u1, eave, z1],
    D = [u0, eave, z1],
    E = [u0 + inset[0], ridge, m],
    F = [u1 - inset[1], ridge, m],
    bed = (...rows) => q.add('roof', M.fine(M.surface(rows, { tint: h.near ? BED : TILES[0] }), 1.4));
  bed([A, B], [E, F]);
  bed([C, D], [F, E]);
  bed([B, C], [F, F]);
  bed([D, A], [E, E]);
  q.add('trim', M.surface([[[u0, eave - 0.02, z1], [u1, eave - 0.02, z1]], [[u0, eave - 0.02, 0], [u1, eave - 0.02, 0]]]));
  q.put('paint', RIDGE, [[A, E], [D, E], [E, F], [F, B], [F, C]].map(([a, b]) => M.rod([a, b], 0.07, { n: 5 })));
  if (!h.near) return;
  const slope = (run, place, span) => {
    const long = Math.hypot(run, rise),
      [c, n] = [run / long, rise / long];
    q.add('roof', scaled((u, s, up) => place(u, s * c - up * n, eave + s * n + up * c), { long, span: s => span(s / long), step: 0.27, wide: 0.24, tones: TILES }));
  };
  slope(z0 - m, (u, d, y) => [u, y, z0 - d], t => [u0 + inset[0] * t, u1 - inset[1] * t]);
  slope(inset[0], (u, d, y) => [u0 + d, y, u], t => [z1 + (m - z1) * t, z0 + (m - z0) * t]);
  slope(inset[1], (u, d, y) => [u1 - d, y, -u], t => [(z0 - m) * t - z0, (z1 - m) * t - z1]);
}

/** The dome of glazed scales over a bow. c: middle of the dormer, end: the side of the wing, where a blue ridge runs down */
export function scales(q, from, to, c, end) {
  const profile = [[-0.04, 16.84], [-0.1, 17.3], [-0.26, 17.8], [-0.56, 18.25], [-1.05, 18.62], [-1.7, 18.88], [-2.5, 19.02]],
    cuts = [from, (from + c - 1.3) / 2, c - 1.3, c, c + 1.3, (to + c + 1.3) / 2, to],
    base = profile.map(([z, y]) => cuts.map(x => [x, y, z]));
  q.add('roof', M.surface(base, { crease: 50, tint: q.near ? BED : SCALES[0], skip: (i, j) => i < 2 && (j === 2 || j === 3) }));
  q.put('paint', RIDGE, M.rod([[from, 19.04, -2.5], [(from + to) / 2, 19.04, -2.5], [to, 19.04, -2.5]], 0.06, { n: 5 }), M.rod(profile.map(([z, y]) => [end, y + 0.03, z + 0.03]), 0.07, { n: 5 }));
  if (!q.near) return;
  const len = [0];
  for (let i = 1; i < profile.length; i++) len.push(len[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  const at = (u, s, up) => {
    let i = 1;
    while (i < profile.length - 1 && len[i] < s) i++;
    const l = len[i] - len[i - 1],
      t = (s - len[i - 1]) / l,
      [a, b] = [profile[i - 1], profile[i]];
    return [u, a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / l) * up, a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / l) * up];
  };
  q.add('roof', scaled(at, { long: len.at(-1), span: () => [from, to], step: 0.14, wide: 0.2, tones: SCALES, round: true, free: (x, s) => Math.abs(x - c) > 1.3 || s > 1.9 }));
}

const HEAD = 17.86,
  FRONT = 0.34,
  /** The twin windows of a dormer: how far their middles stand from its own, foot, top and half width of the arches. */
  TWIN = { out: 0.37, foot: 15.95, top: 17.15, half: 0.27 };

/** The wall over the window of a bow from y0 to y1, raised behind the dormer and cut by its two arches. */
export function gableWall(from, to, c, y0, y1) {
  return M.face([[from, y0], [to, y0], [to, y1], [c + 0.92, y1], [c + 0.92, 17.45], [c - 0.92, 17.45], [c - 0.92, y1], [from, y1]], { z: 0, holes: [-1, 1].map(s => loop(c + s * TWIN.out, TWIN.foot, TWIN.top, TWIN.half)), blocks: 0 });
}

/** The dormer over a bow: two round-headed windows in a deep frame under a curved gable, on a ledge with a fluted bracket. */
export function dormer(q, c) {
  const { near } = q,
    { out, foot, top, half } = TWIN,
    hole = box(c - 0.86, c + 0.86, 16.2, 17.46);
  q.add('trim', plate([[c - 1.33, 16.44], [c - 1.12, 16.2], [c - 0.86, 16.2], [c - 0.86, 17.46], [c + 0.86, 17.46], [c + 0.86, 16.2], [c + 1.12, 16.2], [c + 1.33, 16.44], [c + 1.33, HEAD], [c - 1.33, HEAD]], FRONT - 0.06, 0.06));
  q.add('trim', M.sides(hole, FRONT, 0, { inside: true, blocks: 0, skip: (i, j) => j === 0 }));
  if (near) q.add('trim', M.moulding([[0, 0], [0, 0.05], [0.07, 0.08], [0.12, 0.03], [0.19, 0.05], [0.24, 0]], [[c - 0.88, 16.2], [c - 0.88, 17.48], [c + 0.88, 17.48], [c + 0.88, 16.2]], { on: 'wall', z: FRONT, blocks: 0 }));
  for (const s of [-1, 1]) {
    q.add('trim', M.surface([[[c + s * 1.33, 16.44, s > 0 ? FRONT : -1.6], [c + s * 1.33, 16.44, s > 0 ? -1.6 : FRONT]], [[c + s * 1.33, HEAD + 0.1, s > 0 ? FRONT : -1.6], [c + s * 1.33, HEAD + 0.1, s > 0 ? -1.6 : FRONT]]]));
    const x = c + s * out;
    q.add('trim', M.sides(loop(x, foot, top, half), 0, -0.3, { inside: true, blocks: 0 }), stone(x - half, x + half, foot, foot + 0.3, -0.34, -0.13, { bevel: 0 }));
    casement(q, loop(x, foot + 0.3, top, half), { z: -0.2, frame: { slot: 'paint', hex: 0x2c2523, w: 0.07, d: 0.04 }, room: 0.5, glass: 0x7f929b });
    if (near) q.add('trim', M.moulding([[0, 0], [0, 0.02], [0.05, 0.035], [0.08, 0]], bow({ x, y: top - half, r: half, n: 10 }), { on: 'wall', z: 0, blocks: 0, ends: false }));
  }
  for (const [d, w] of near ? [[-0.72, 0.06], [0, 0.1], [0.72, 0.06]] : [[0, 0.1]]) q.add('trim', stone(c + d - w, c + d + w, foot, 16.72, -0.02, 0.05, { bevel: 0.01 }), stone(c + d - w - 0.035, c + d + w + 0.035, 16.72, 16.88, -0.02, 0.09, { bevel: 0.02 }));
  q.add('trim', belt([[0, 0], [0.08, 0.01], [0.12, 0.08], [0.2, 0.14], [0.22, 0.27], [0, 0.29]], c - 0.76, c + 0.76, 15.66, { z: 0.02 }));
  const fan = [[-0.6, 15.66], [-0.44, 15.56], [-0.22, 15.47], [-0.09, 15.42], [-0.07, 15.34], [0.07, 15.34], [0.09, 15.42], [0.22, 15.47], [0.44, 15.56], [0.6, 15.66]];
  q.add('trim', plate(fan.map(([x, y]) => [c + x, y]), 0, 0.11));
  if (near) q.add('trim', wire([-0.5, -0.36, -0.22, -0.08, 0.08, 0.22, 0.36, 0.5].map(x => [[c + x * 0.16, 15.43], [c + x, 15.655]]), { w: 0.055, d: 0.04, z: 0.15 }));
  const n = near ? 18 : 6,
    curve = Array.from({ length: n + 1 }, (_, i) => {
      const t = (i / n) * 2 - 1;
      return [c + t * 1.68, HEAD + 0.2 + 0.46 * (1 - t * t)];
    });
  q.add('trim', belt([[0, 0], [0.12, 0.02], [0.2, 0.1], [0.24, 0.18], [0, 0.2]], c - 1.44, c + 1.44, HEAD, { z: FRONT }));
  q.add('wall', plate([[c - 1.6, HEAD + 0.19], [c + 1.6, HEAD + 0.19], ...curve.slice(1, -1).reverse()], FRONT - 0.02, 0.1));
  q.add('trim', M.moulding([[-0.02, 0], [0, 0.22], [0.07, 0.28], [0.14, 0.3], [0.14, -1.9], [-0.02, -1.9]], curve, { on: 'wall', z: FRONT, blocks: 0 }));
  if (near) for (const t of [-0.72, -0.4, 0, 0.4, 0.72]) antefix(q, c + t * 1.6, HEAD + 0.33 + 0.46 * (1 - t * t), FRONT + 0.2, t ? 0.18 : 0.26);
  for (const s of [-1, 1]) antefix(q, c + s * 2.1, 16.88, 0.16, 0.56);
}
