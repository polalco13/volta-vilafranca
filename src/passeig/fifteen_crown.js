import * as M from '../monument.js';
import { box, plate, stone, wire } from './parts.js';
import { level, opening, row } from './fifteen.js';
import { flank } from './fifteen_flank.js';
import { roofs as roofscape } from './roof_things.js';
import { ROOFS } from './roofs.js';

/** Floors and tops of the storeys added above the old cornice, from the LiDAR. */
const ATTIC = 21.17,
  TERRACE = 24.16,
  ROOF = 27.15,
  PENT = 30.4,
  UPPER = 33.4,
  /** The middle block between the two side terraces, and how far their back wall is set in. */
  MID = [-4.08, 4.42],
  SETBACK = -2.65,
  DEEP = -29.6;

const CORNICE = [[0, 0], [0.04, 0], [0.05, 0.06], [0.12, 0.1], [0.14, 0.18], [0.3, 0.24], [0.36, 0.32], [0.4, 0.38], [0.4, 0.42], [0, 0.44]],
  CAP = [[-0.2, 0], [0, 0], [0.02, 0.02], [0.05, 0.05], [0.05, 0.12], [-0.24, 0.12], [-0.24, 0.02], [-0.2, 0]];

/** Everything above the fourth floor: the walled balcony, two storeys, side terraces under pergolas, the penthouse and the blocks behind. */
export function crown(h, W, bays) {
  const H = W / 2;
  balcony(h, H);
  storeys(h, H, bays);
  terraces(h, H);
  penthouse(h, H);
  behind(h, H);
  flank(h, H);
}

/** A balustrade between solid piers. groups: [from, to, number of balusters]; all else from x0 to x1 is wall. */
function pierced(h, name, x0, x1, y, z, tall, groups, { d = 0.18, r = 0.058, sides = 6, foot = 0.16, cap = 0.15 } = {}) {
  let from = x0;
  for (const [a, b, n] of [...groups, [x1, x1, 0]]) {
    if (a - from > 0.02) h.add(name, stone(from, a, y + foot, y + tall - cap, z - d, z, { bevel: 0 }));
    if (n) row(h, name, [[a, z - d / 2], [b, z - d / 2]], y + foot, tall - foot - cap, { n, r, sides });
    from = b;
  }
  h.add(name, stone(x0, x1, y, y + foot, z - d - 0.02, z + 0.02, { bevel: 0 }), stone(x0 - 0.02, x1 + 0.02, y + tall - cap, y + tall, z - d - 0.05, z + 0.05, { bevel: 0.015 }));
}

/** The balcony of the fifth floor along the whole front: masonry with three groups of balusters. */
function balcony(h, H) {
  const out = 0.98,
    l = -H + 0.72,
    r = H - 0.7,
    path = [[l, 0], [l, out - 0.12], [r, out - 0.12], [r, 0]];
  h.add('trim', M.prism(path, 20.68, ATTIC, { blocks: 0, bottom: true, tint: 0xe2d2b4 }), level([[0, 0], [0.04, 0], [0.05, 0.05], [0.09, 0.08], [0.12, 0.13], [0.12, 0.18], [0, 0.2]], path, 20.68));
  pierced(h, 'trim', l + 0.08, r - 0.08, 20.88, out - 0.1, 0.99, [[-7.24, -5.14, 11], [-1.84, 1.88, 20], [5.18, 7.28, 11]], { foot: 0.27, cap: 0.13 });
  for (const s of [-1, 1]) {
    const x = s < 0 ? l + 0.08 : r - 0.08;
    h.add('trim', stone(Math.min(x, x - s * 0.18), Math.max(x, x - s * 0.18), 20.88, 21.74, 0, out - 0.28, { bevel: 0 }), stone(Math.min(x + s * 0.05, x - s * 0.23), Math.max(x + s * 0.05, x - s * 0.23), 21.74, 21.87, 0, out - 0.05, { bevel: 0 }));
  }
  for (const s of [-1, 1]) h.add('trim', level([[0, 0], [0.05, 0.02], [0.08, 0.1], [0.08, 0.14], [0, 0.15]], s < 0 ? [[-H, 0], [l, 0]] : [[r, 0], [H, 0]], 20.95), level([[0, 0], [0.05, 0.02], [0.08, 0.1], [0.08, 0.14], [0, 0.15]], s < 0 ? [[-H, 0], [l, 0]] : [[r, 0], [H, 0]], 21.98));
}

/** Two storeys of the attic: five windows above each other in the middle, one on each side below the terraces. */
function storeys(h, H, bays) {
  const low = [21.2, 23.36],
    high = [24.98, 26.26],
    five = [[bays[1] + 0.13, 0.56], [bays[2] - 1.22, 0.355], [bays[2] + 0.02, 0.355], [bays[2] + 1.26, 0.355], [bays[3] - 0.03, 0.555]],
    sides = [bays[0] + 0.14, bays[4] - 0.05],
    holes = [...five.map(([x, w]) => box(x - w, x + w, ...low)), ...five.map(([x, w]) => box(x - w, x + w, ...high))],
    outer = sides.map(x => box(x - 0.56, x + 0.56, ...low));
  h.add('wall', M.fine(M.face(box(MID[0], MID[1], 21.1, 26.85), { z: 0, holes, blocks: 0 }), 1.6));
  h.add('wall', M.face(box(-H, MID[0], 21.1, 23.9), { z: 0, holes: [outer[0]], blocks: 0 }), M.face(box(MID[1], H, 21.1, 23.9), { z: 0, holes: [outer[1]], blocks: 0 }));
  const states = ['blind', 'blind', 'blind', 'blind', 'bare', 'bare', 'bare', 'blind', 'blind', 'blind', 'blind', 'bare'];
  [...holes, ...outer].forEach((o, i) => {
    const [x0, x1, y0, y1] = [o[0][0], o[1][0], o[0][1], o[2][1]],
      x = (x0 + x1) / 2,
      half = (x1 - x0) / 2,
      upper = i > 4 && i < 10,
      side = i > 9 ? 0.27 : 0.17,
      base = upper ? y0 - 0.02 : y0;
    h.add('trim', plate([[x0 - side, base], [x0, base], [x0, y1], [x1, y1], [x1, base], [x1 + side, base], [x1 + side, y1 + side], [x0 - side, y1 + side]], 0, 0.03), M.sides(o, 0.03, -0.42, { inside: true, blocks: 0 }));
    if (h.near) h.add('trim', M.moulding([[0, 0], [0, 0.02], [0.04, 0.025], [0.05, 0]], [[x0, base], [x0, y1], [x1, y1], [x1, base]], { on: 'wall', z: 0.03, blocks: 0, ends: false }));
    opening(h, { x, half, y0, y1, state: states[i], seed: 40 + i, transom: 0 });
    if (i > 9 || states[i] === 'blind') h.put('paint', 0x8d917f, plate(box(x0, x1, y1 - 0.09, y1), -0.19, 0.06));
  });
  const sill = [[0, 0], [0.04, 0.01], [0.05, 0.05], [0.1, 0.08], [0.1, 0.13], [0, 0.13]],
    ledge = (a, b) => h.add('trim', level(sill, [[a, 0], [b, 0]], 24.84));
  ledge(five[0][0] - 0.76, five[0][0] + 0.76);
  ledge(five[4][0] - 0.76, five[4][0] + 0.76);
  ledge(five[1][0] - 0.58, five[3][0] + 0.58);
  if (h.near) for (const i of [0, 4]) garland(h, five[i][0], 24.72, 0.56, 0);

  const pilaster = (a, b, y0, y1, joints) => {
    if (!joints || h.far) return h.add('trim', M.fine(stone(a, b, y0, y1, -0.02, 0.05, { bevel: 0 }), 0.35));
    const n = Math.round((y1 - y0) / 0.468),
      c = (y1 - y0) / n;
    h.add('trim', stone(a + 0.015, b - 0.015, y0, y1, -0.02, 0.03, { bevel: 0 }));
    for (let i = 0; i < n; i++) h.add('trim', stone(a, b, y0 + i * c + 0.012, y0 + (i + 1) * c - 0.012, -0.02, 0.055, { bevel: 0.01 }));
  };
  for (const [a, b] of [[MID[0], MID[0] + 0.42], [-2.28, -1.9], [2.24, 2.63], [MID[1] - 0.41, MID[1]]]) pilaster(a, b, 21.17, 26.85, true);
  for (const [a, b] of [[-7.79, -7.55], [-4.82, -4.55], [4.88, 5.12], [7.82, 8.05]]) pilaster(a, b, 21.17, 23.88, false);
  for (const s of [-1, 1]) {
    const line = s < 0 ? [[-H + 0.02, 0], [MID[0] + 0.12, 0]] : [[MID[1] - 0.12, 0], [H - 0.02, 0]];
    h.add('trim', level(CORNICE, line, 23.74));
  }
  h.add('trim', level([[0, 0], [0.03, 0.01], [0.04, 0.06], [0, 0.07]], [[MID[0], 0], [MID[1], 0]], 26.79));
  const round = [[MID[0], SETBACK], [MID[0], 0], [MID[1], 0], [MID[1], SETBACK]];
  h.add('trim', level(CORNICE.map(([a, b]) => [a * 1.25, b * 0.98]), round, 26.72));
  const y = 27.13;
  pierced(h, 'trim', MID[0] + 0.12, MID[1] - 0.12, y, -0.02, 1.02, [[-1.78, 0.02, 10], [0.16, 2.12, 11]], { foot: 0.17, cap: 0.13 });
  if (h.near) for (const [a, b] of [[MID[0] + 0.3, -1.98], [2.32, MID[1] - 0.3]]) {
    h.add('trim', plate(box(a, b, y + 0.24, y + 0.84), -0.02, 0.012, { holes: [box(a + 0.04, b - 0.04, y + 0.28, y + 0.8)] }));
    garland(h, (a + b) / 2, y + 0.54, (b - a) / 2 - 0.12, -0.02);
  }
  for (const x of [MID[0] + 0.12, MID[1] - 0.32]) h.add('trim', stone(x, x + 0.2, y, y + 0.9, SETBACK, -0.2, { bevel: 0 }), stone(x - 0.03, x + 0.23, y + 0.89, y + 1.02, SETBACK, -0.24, { bevel: 0 }));
}

/** Scrolls of leaves in low relief on both sides of a flower. */
function garland(h, x, y, half, z) {
  h.add('trim', M.put(M.rosette(0.085, { petals: 6 }), { at: [x, y, z] }));
  for (const s of [-1, 1]) {
    const n = Math.max(2, Math.round(half / 0.3));
    for (let i = 0; i < n; i++) {
      const c = x + s * (0.16 + ((half - 0.16) * (i + 0.5)) / n),
        r = 0.085 - i * 0.008;
      h.add('trim', M.put(M.volute(r, 0.022, { turns: 1.3, n: 12, side: i % 2 ? s : -s }), { at: [c, y + (i % 2 ? 0.02 : -0.02), z + 0.022] }), M.put(M.leaf(0.09, 0.15, { curl: 0.3, lobes: 0 }), { rot: [0, 0, -s * (i % 2 ? 1.2 : 1.9)], at: [c + s * r * 0.6, y, z] }));
    }
  }
}

/** The two side terraces: parapet, corner pier, steel pergola and the set-back wall with its own balustrade above. */
function terraces(h, H) {
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-H, MID[0]] : [MID[1], H],
      groups = s < 0 ? [[-7.72, -4.58, 17]] : [[4.96, 8.0, 17]],
      end = s < 0 ? a : b,
      span = (p, q) => [Math.min(p, q), Math.max(p, q)];
    pierced(h, 'trim', a, b, 24.14, 0, 0.81, groups, { foot: 0.1, cap: 0.13 });
    h.add('trim', stone(...span(end, end - s * 0.2), 24.1, 24.95, SETBACK, -0.18, { bevel: 0 }));
    const pier = end - s * (s < 0 ? 0.42 : 0.08);
    h.add('trim', stone(...span(pier, pier - s * 0.34), 24.95, 26.28, -0.36, -0.02, { bevel: 0.01 }));
    h.add('wall', M.prism([[a, 0], [b, 0], [b, SETBACK], [a, SETBACK]], TERRACE - 0.06, TERRACE, { blocks: 0, bottom: true, tint: 0xc99c86 }));
    const steel = s < 0 ? [a + 0.24, b] : [a, b - 0.06];
    h.put('matte', 0x35333a, stone(...steel, 26.26, 26.44, -0.2, -0.08, { bevel: 0 }));
    for (let i = 0; i < 7; i++) {
      const x = steel[0] + 0.3 + i * 0.578;
      if (x > steel[1]) continue;
      h.put('matte', 0x35333a, stone(x - 0.035, x + 0.035, 26.44, 26.56, SETBACK, 0.52, { bevel: 0 }));
    }
    const mast = s < 0 ? a + 2.33 : b - 1.95;
    if (h.near) h.put('matte', 0x35333a, stone(mast - 0.03, mast + 0.03, 26.56, 27.1, 0.44, 0.5, { bevel: 0 }));
    if (s < 0 && h.near) h.put('paint', 0xe4e4e0, wire([[[a + 0.72, 25.12], [b, 25.12]], [[a + 0.72, 25.28], [b, 25.28]], ...[0.74, 1.6, 2.5, 3.5].map(v => [[a + v, 24.95], [a + v, 25.28]])], { w: 0.035, d: 0.03, z: -0.24 }));

    const door = (a + b) / 2,
      hole = box(door - 1.25, door + 1.25, TERRACE, 26.36);
    h.add('wall', M.face(box(a, b, 24.1, ROOF), { z: SETBACK, holes: [hole], blocks: 0 }));
    h.add('trim', M.sides(hole, SETBACK, SETBACK - 0.2, { inside: true, blocks: 0 }));
    h.glass(0x93a5aa, M.face(hole, { z: SETBACK - 0.14, blocks: 0 }));
    h.put('matte', 0x23211e, M.face(hole, { z: SETBACK - 0.19, blocks: 0 }));
    h.put('paint', 0xdad8d0, wire([-1.22, 0, 1.22].map(v => [[door + v, TERRACE], [door + v, 26.36]]), { w: 0.06, d: 0.04, z: SETBACK - 0.1 }));
    h.add('trim', level(CORNICE.map(([p, q]) => [p * 0.55, q * 0.7]), [[a, SETBACK], [b, SETBACK]], 26.86, { ends: false }));
    pierced(h, 'trim', a, b, 27.17, SETBACK - 0.04, 0.8, s < 0 ? [[-7.4, -4.3, 17]] : [[4.7, 7.7, 17]], { foot: 0.12, cap: 0.12, sides: 5 });
  }
}

/** The penthouse with its broken corners, glass doors and the balustrade of its own roof. */
function penthouse(h, H) {
  const line = [[-H + 0.3, -6], [-5.3, -6], [-2.95, -3.6], [3.0, -3.6], [5.35, -6], [H - 0.3, -6]],
    len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]],
      l = len(a, b),
      turn = -Math.atan2(b[1] - a[1], b[0] - a[0]),
      place = { at: [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], rot: [0, turn, 0] },
      doors = i === 2 ? [[-1.5, 1.05], [1.5, 1.05]] : [[0, Math.min(1.1, l / 2 - 0.4)]],
      holes = doors.map(([x, w]) => box(x - w, x + w, ROOF + 0.05, 29.4));
    h.add('wall', M.put(M.face(box(-l / 2, l / 2, ROOF, PENT), { holes, blocks: 0 }), place), holes.map(o => M.put(M.sides(o, 0, -0.18, { inside: true, blocks: 0 }), place)));
    h.glass(0x93a5aa, holes.map(o => M.put(M.face(o, { z: -0.12, blocks: 0 }), place)));
    h.put('matte', 0x25231f, holes.map(o => M.put(M.face(o, { z: -0.17, blocks: 0 }), place)));
    h.put('paint', 0xdad8d0, doors.map(([x, w]) => M.put(wire([-w + 0.03, 0, w - 0.03].map(v => [[x + v, ROOF], [x + v, 29.4]]), { w: 0.06, d: 0.03, z: -0.09 }), place)));
  }
  h.add('trim', level(CORNICE.map(([a, b]) => [a * 0.7, b * 0.8]), line, 30.06, { ends: false }));
  const top = 30.42,
    foot = [[0, 0], [0, 0.15], [-0.18, 0.15], [-0.18, 0]];
  h.add('trim', level(foot, line, top), level(CAP, line, top + 0.78));
  line.slice(0, -1).forEach((a, i) => {
    const b = line[i + 1],
      l = len(a, b),
      n = [9, 0, 21, 0, 9][i],
      u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      at = d => [a[0] + u[0] * d + u[1] * 0.09, a[1] + u[1] * d - u[0] * 0.09],
      place = { at: [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], rot: [0, -Math.atan2(u[1], u[0]), 0] },
      wall = (p, q) => h.add('trim', M.put(stone(p - l / 2, q - l / 2, top + 0.15, top + 0.78, -0.18, 0, { bevel: 0 }), place));
    if (!n) return wall(0, l);
    const e = (l - n * 0.19) / 2;
    wall(0, e);
    wall(l - e, l);
    row(h, 'trim', [at(e), at(l - e)], top + 0.15, 0.63, { n, r: 0.055, sides: 5 });
  });
}

/** What stands behind the front rooms, from the plan of the Cadastre and the heights of the LiDAR: party walls, upper block, back wing. */
function behind(h, H) {
  const tall = [
    [[H, -10], [H, SETBACK], 27.95],
    [[H, SETBACK], [H, 0], 24.9],
    [[-H, -10], [-H, DEEP], 27.95],
    [[-H + 0.3, -6], [-H + 0.3, -9.5], 31.3, ROOF],
    [[H - 0.3, -9.5], [H - 0.3, -6], 31.3, ROOF],
  ];
  const side = (a, b, y1, y0) => M.surface([[[a[0], y0, a[1]], [b[0], y0, b[1]]], [[a[0], y1, a[1]], [b[0], y1, b[1]]]], { tint: 0xeadfca }),
    wall = ([a, b, y1, y0 = -0.6]) => h.add('wall', side(a, b, y1, y0), side(b, a, y1, y0));
  for (const [a, b, y, y0] of tall) wall([b, a, y, y0]);
  wall([[6.4, -10], [H, -10], ROOF]);
  roofscape(h, ROOFS[15]);
}
