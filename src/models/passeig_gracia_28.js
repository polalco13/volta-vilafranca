import * as M from '../monument.js';
import { fourth, noble, second, slab, third } from '../passeig/arcades28.js';
import { crown, parapet, slotsRound } from '../passeig/crown28.js';
import { house } from '../passeig/house.js';
import { FRONTS } from '../passeig/houses.js';
import { ashlar, box, casement, plate, stone, wire } from '../passeig/parts.js';
import { ground } from '../passeig/portals28.js';
import { roofs as roofscape } from '../passeig/roof_things.js';
import { ROOFS } from '../passeig/roofs.js';

const SITE = FRONTS[28],
  W = SITE.width,
  H = W / 2,
  /** Outer edge of the middle part, middles of the two side windows, width of the quoin strips, from the middle of the front. */
  EDGE = 3.56,
  SIDE = 5.58,
  QUOIN = 0.45,
  ROOF = 21.3,
  ATTIC = -3.05,
  SKY = 29.15,
  /** The side windows floor by floor: floor, sill and head, half width, depth of the reveal, first joint and pitch of the quoins. */
  ROWS = [
    { floor: 5.53, head: 8.93, half: 0.675, deep: 0.45, from: 6.55, pitch: 0.323 },
    { floor: 10.08, head: 13.11, half: 0.665, deep: 0.3, from: 11.2, pitch: 0.317 },
    { floor: 14.04, head: 16.87, half: 0.58, deep: 0.3, from: 15.1, pitch: 0.335 },
    { floor: 17.84, head: 20.7, half: 0.59, deep: 0.32, from: 18.85, pitch: 0.34 },
  ];
const PLOT = [
  [-H, 0],
  [H, 0],
  [6.61, -11.15],
  [4.29, -34.08],
  [-9.64, -33.63],
  [-8.38, -11.42],
];

export const meta = {
  id: 'passeig_gracia_28',
  name: 'Passeig de Gràcia 28',
  about: 'A broad house of 1861 with three rows of triple arches behind long iron balconies, a curved gable and two storeys added on the roof.',
  kind: 'landmark',
  album: false,
  footing: false,
  fronts: 15.5,
  reach: 60,
  at: SITE.at,
  covers: [PLOT.map(([x, z]) => SITE.plan(x, z))],
  solid: [PLOT.map(([x, z]) => SITE.plan(x, z))],
};

const STONES = {
    cut: ['limestone', { color: 0xcfc4ae, color2: 0xb8ab93, relief: 0.5, vary: 0.07, dirt: 0.55, far: { color: 0xc6bba5 } }],
    wall: ['limestone', { color: 0xd9d0bd, color2: 0xc3b8a3, relief: 0.5, vary: 0.09, dirt: 0.45, far: { color: 0xc9bfaa } }],
    mid: ['limestone', { color: 0xc6baa3, color2: 0xac9f88, relief: 0.5, vary: 0.08, dirt: 0.6, far: { color: 0xbbaf99 } }],
    base: ['montjuic', { color: 0xbcb09a, color2: 0xa1957f, relief: 0.7, vary: 0.09, dirt: 0.55, far: { color: 0xafa38d } }],
    back: ['render', { color: 0xc9b898, color2: 0xb09f82, dirt: 0.55, far: { color: 0xbcab8c } }],
  },
  IRON = 0x2b2826,
  FRAME = 0x302a29;

const level = (profile, path, y, o = {}) => M.moulding(profile, path, { y, blocks: 0, ...o });
const put3 = (g, x, y, z) => M.put(g, { at: [x, y, z] });

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, STONES);
  ground(h);
  h.rise(0.6);
  noble(h);
  second(h);
  third(h);
  fourth(h);
  sides(h);
  crown(h);
  attic(h);
  body(h);
  return h.done();
}

/** The two side bays, floor by floor: wall, quoin strips, string course, window with its surround and little balcony. */
function sides(h) {
  const { near } = h;
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-H, -EDGE] : [EDGE, H],
      c = s * SIDE;
    ROWS.forEach((q, i) => {
      const y0 = i ? q.floor - 0.1 : 5.3,
        y1 = i < 3 ? ROWS[i + 1].floor - 0.1 : 21.12,
        hole = box(c - q.half, c + q.half, q.floor + 0.02, q.head);
      if (i) h.add('wall', M.fine(M.face(box(a, b, y0, y1), { holes: [hole], blocks: 0 }), 1.5));
      else ashlar(h, 'wall', a, b, y0, y1, [hole], { c: 0.1615, l: 0.55, d: 0.006, joint: 0xa89d8a });
      h.add('cut', M.sides(hole, 0, -q.deep, { inside: true, blocks: 0 }));
      if (i) h.add('cut', level([[0, 0], [0.03, 0.008], [0.045, 0.05], [0.05, 0.08], [0, 0.09]], [[a, 0], [b, 0]], q.floor - 0.12, { ends: false }));
      if (near)
        for (const [l, r] of [[a, a + QUOIN], [b - QUOIN, b]]) {
          for (let y = q.from, j = 0; y + q.pitch < y1 + 0.02; y += q.pitch, j++) h.add('cut', M.piece(plate(box(l, r, y + 0.012, y + q.pitch - 0.012), 0, i ? 0.018 : 0.034, { bevel: i ? 0.006 : 0.012 }), j * 5 + i + l));
          h.add('cut', plate(box(l, r, q.floor, q.from), 0, 0.016, { bevel: 0.006 }));
        }
      surround(h, c, q, i);
      window28(h, c, q, i);
      const half = 1.05;
      slab(h, q.floor, c - half - 0.03, c + half + 0.03, i < 3 ? 0.4 : 0.34, 0, 0.2);
      castRail(h, c, q.floor, half, i < 3 ? 0.33 : 0.27, i);
    });
  }
}

/** The flat frame round a side window and the hood above it: studded on the first floor, plainer from floor to floor. */
function surround(h, c, { floor, head, half }, i) {
  const { near } = h,
    y0 = floor + 0.02,
    w = [0.24, 0.225, 0.29, 0.21][i],
    top = head + [0.19, 0.28, 0.22, 0.4][i],
    o = half + w,
    hole = [box(c - half, c + half, y0 + 0.001, head)];
  h.add('cut', plate([[c - o, y0], [c + o, y0], [c + o, top], [c - o, top]], 0, [0.03, 0.03, 0.018, 0.02][i], { holes: hole }));
  if (i < 2) h.add('cut', M.moulding([[0, 0], [0, 0.025], [0.02, 0.03], [0.028, 0.012], [0.045, 0.02], [0.05, 0]], [[c - o + 0.05, y0], [c - o + 0.05, top - 0.05], [c + o - 0.05, top - 0.05], [c + o - 0.05, y0]], { on: 'wall', z: 0.03, blocks: 0, ends: false }));
  if (i === 1 && near) h.add('cut', M.moulding([[0, 0], [0, 0.012], [0.02, 0.016], [0.025, 0]], [[c - half - 0.03, y0], [c - half - 0.03, head + 0.03], [c + half + 0.03, head + 0.03], [c + half + 0.03, y0]], { on: 'wall', z: 0.03, blocks: 0, ends: false }));
  const hood = (y, x, profile) => h.add('cut', level(profile, [[c - x, -0.01], [c - x, 0.03], [c + x, 0.03], [c + x, -0.01]], y));
  if (i === 0) {
    hood(top + 0.005, 0.93, [[0, 0], [0.02, 0], [0.04, 0.03], [0.09, 0.05], [0.1, 0.09], [0.12, 0.095], [0.12, 0.24], [0.14, 0.25], [0.17, 0.28], [0.27, 0.32], [0.28, 0.34], [0.28, 0.4], [0, 0.42]]);
    h.add('cut', stone(c - 0.95, c + 0.95, top + 0.41, top + 0.48, 0, 0.17, { bevel: 0.008 }));
    if (!near) return;
    h.put('plain', 0x8e8371, Array.from({ length: 17 }, (_, j) => stone(c - 0.97 + (j * 1.94) / 16 - 0.008, c - 0.97 + (j * 1.94) / 16 + 0.008, top + 0.12, top + 0.23, 0.13, 0.1515, { bevel: 0 })));
    const stud = M.put(M.turned([[0.034, 0], [0.034, 0.012], [0.022, 0.024], [0.012, 0.022], [0, 0.03]], { n: 10 }), { rot: [M.PI / 2, 0, 0] });
    for (const y of [9.02, 8.5, 7.98, 7.46, 6.94, 6.42, 5.9]) for (const x of [-0.775, 0.775]) h.add('cut', put3(M.copy(stud), c + x, y, 0.03));
    for (const x of [-0.26, 0.26]) h.add('cut', put3(M.copy(stud), c + x, 9.02, 0.03));
  } else if (i === 1) {
    hood(top + 0.02, 0.92, [[0, 0], [0.03, 0], [0.035, 0.03], [0.06, 0.05], [0.1, 0.12], [0.11, 0.13], [0.13, 0.17], [0.22, 0.24], [0.235, 0.26], [0.235, 0.32], [0, 0.34]]);
    if (near) h.add('cut', Array.from({ length: 24 }, (_, j) => put3(M.turned([[0, -0.036], [0.022, -0.02], [0.026, 0.01], [0, 0.03]], { n: 6 }), c - 0.93 + (j * 1.86) / 23, top + 0.105, 0.115)));
  } else if (i === 2) hood(top + 0.02, 0.9, [[0, 0], [0.02, 0], [0.03, 0.04], [0.05, 0.05], [0.09, 0.12], [0.13, 0.17], [0.14, 0.19], [0.14, 0.25], [0, 0.27]]);
}

/** Dark metal windows with a fixed light above; on the first floor a grating stands in its place. */
function window28(h, c, { floor, head, half, deep }, i) {
  const z = -deep + 0.1,
    bar = head - (i ? 0.45 : 0.46);
  casement(h, box(c - half, c + half, floor + 0.05, head), { z, frame: { slot: 'matte', hex: FRAME, w: 0.09, d: 0.06 }, rails: [bar], room: 1.5, glass: i ? 0x9aa7ab : 0x59605f, curtain: i === 1 ? [{ hex: 0xe3e1da, from: 0.02, to: 0.98 }] : i ? [{ hex: 0xd6d2c8, from: 0.02, to: 0.36 }] : [] });
  if (h.near && !i) h.put('matte', 0x2a2422, M.face(box(c - half + 0.06, c + half - 0.06, bar + 0.05, head - 0.05), { z: z - 0.02, blocks: 0 })), h.put('paint', 0x554c48, wire(Array.from({ length: 22 }, (_, j) => [[c - 0.42 + j * 0.04, bar + 0.1], [c - 0.42 + j * 0.04, head - 0.1]]), { w: 0.012, d: 0.01, z: z - 0.005 }));
}

/** A cast-iron railing round a small balcony: knotted bars, between their feet little wheels with a flower. */
function castRail(h, c, y, half, out, i) {
  const l = c - half,
    r = c + half,
    n = 10,
    step = (r - l) / n,
    at = [...Array.from({ length: n + 1 }, (_, j) => [l + j * step, out]), [l, out * 0.45], [r, out * 0.45]];
  const rail = (v, w, t) => M.rod([[l, y + v, 0], [l, y + v, out], [r, y + v, out], [r, y + v, 0]], 1, { flat: [t, w] });
  h.put('paint', IRON, rail(0.05, 0.03, 0.02), rail(0.94, 0.045, 0.024));
  if (h.far) {
    h.put('paint', IRON, wire(at.slice(0, n + 1).map(([x]) => [[x, y], [x, y + 0.92]]), { w: 0.04, d: 0, z: out }));
    return;
  }
  const bar = [[0.012, 0], [0.012, 0.07], [0.021, 0.085], [0.009, 0.105], [0.009, 0.3], [0.021, 0.32], [0.009, 0.34], [0.007, 0.62], [0.02, 0.64], [0.009, 0.66], [0.022, 0.73], [0.009, 0.78], [0.011, 0.93]];
  h.put('paint', IRON, at.map(([x, z]) => M.put(M.turned(bar, { n: 5 }), { at: [x, y, z] })));
  if (i === 3) return;
  const wheel = [];
  for (let j = 0; j < n; j++) {
    const x = l + (j + 0.5) * step,
      v = y + 0.165,
      circle = (q, m) => Array.from({ length: m + 1 }, (_, k) => [x + Math.cos((k / m) * 2 * M.PI) * q, v + Math.sin((k / m) * 2 * M.PI) * q]);
    wheel.push(circle(0.068, 12), circle(0.028, 6), [[x - step / 2, y + 0.33], [x - 0.05, y + 0.27], [x, v + 0.07], [x + 0.05, y + 0.27], [x + step / 2, y + 0.33]]);
    if (i) wheel.push([[x - step / 2, y + 0.4], [x - 0.02, y + 0.33], [x, y + 0.42], [x + 0.02, y + 0.33], [x + step / 2, y + 0.4]]);
  }
  h.put('paint', IRON, wire(wheel, { w: 0.013, d: 0.012, z: out + 0.006 }));
}

/** The two storeys added on the roof, set back behind a terrace: five square windows under thin hoods, jointed strips between the bays, a parapet with slots. */
function attic(h) {
  const { near } = h,
    CROWN = 28.05,
    above = [-SIDE, -1.61, 0, 1.61, SIDE].map(x => box(x - 0.52, x + 0.52, 25.75, 27.05)),
    below = [-SIDE, -1.61, 0, 1.61, SIDE].map(x => box(x - 0.55, x + 0.55, ROOF + 0.05, 23.7)),
    holes = [...above, ...below];
  h.add('wall', M.fine(M.face(box(-H, H, ROOF, CROWN + 0.1), { z: ATTIC, holes, blocks: 0 }), 2));
  for (const o of holes) {
    const [l, r] = [o[0][0], o[1][0]];
    h.add('wall', M.sides(o, ATTIC, ATTIC - 0.2, { inside: true, blocks: 0 }));
    casement(h, o, { z: ATTIC - 0.12, frame: { slot: 'matte', hex: 0x5a4a40, w: 0.06, d: 0.04 }, room: 1, glass: 0x7f8f98 });
    h.put('matte', 0x6a5648, stone(l - 0.09, r + 0.09, o[2][1], o[2][1] + 0.05, ATTIC, ATTIC + 0.12, { bevel: 0 }), wire([[[l, o[0][1]], [l, o[2][1]]], [[r, o[0][1]], [r, o[2][1]]]], { w: 0.05, d: 0.02, z: ATTIC + 0.012 }));
  }
  if (near) for (const x of [-3.78, 3.78]) for (let y = 25.5; y < 27.9; y += 0.33) h.add('cut', plate(box(x - 0.24, x + 0.24, y + 0.01, y + 0.32), ATTIC, 0.02, { bevel: 0.006 }));
  h.add('cut', level([[0, 0], [0.04, 0.01], [0.05, 0.05], [0.1, 0.07], [0.16, 0.13], [0.16, 0.17], [0, 0.18]], [[-H, ATTIC], [H, ATTIC]], CROWN - 0.05, { ends: false }));
  parapet(h, CROWN + 0.1, SKY + 0.08, ATTIC - 0.24, ATTIC, [...[-SIDE, SIDE].flatMap(slotsRound), ...[-1.61, 0, 1.61].flatMap(x => [-2, -1, 0, 1, 2].map(j => x + j * 0.165))]);
  h.add('back', M.put(M.face(box(-H, H, 0.1, -ATTIC), { blocks: 0, tint: 0xd9a48c }), { rot: [-M.PI / 2, 0, 0], at: [0, ROOF, 0] }));
}

/** Party walls, back, roof and the lift house on it. */
function body(h) {
  const at = ([x, z], y) => [x, y, z],
    wall = (a, b, y0, y1) => h.add('back', M.surface([[at(a, y0), at(b, y0)], [at(a, y1), at(b, y1)]])),
    on = ([x0, z0], [x1, z1], z) => [x0 + ((x1 - x0) * (z - z0)) / (z1 - z0), z],
    [A, B, C, D, E, F] = PLOT,
    R0 = on(B, C, ATTIC),
    L0 = on(A, F, ATTIC),
    R1 = on(C, D, -29.2),
    L1 = on(F, E, -29.2);
  wall(B, R0, -0.6, 23.1);
  wall(L0, A, -0.6, 23.1);
  wall(R0, C, -0.6, 28);
  wall(C, R1, -0.6, 28);
  wall(F, L0, -0.6, 28);
  wall(L1, F, -0.6, 28);
  wall(R1, L1, -0.6, 28);
  roofscape(h, ROOFS[28]);
}
