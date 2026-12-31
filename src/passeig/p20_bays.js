import * as M from '../monument.js';
import { dial } from './p20_carving.js';
import { baluster, box, casement, plate, stone, wire } from './parts.js';

const FRAME = 0x827e76,
  TIMBER = 0x6a6761,
  CAP = [[0, 0], [0.02, 0], [0.03, 0.03], [0.055, 0.05], [0.055, 0.1], [0.03, 0.13], [0, 0.13]];

/** A house that puts everything it is given onto the upright plane over the line from p to q, seen from above. x runs along the line from its middle, z stands out to the street. */
function onto(h, p, q) {
  const move = { rot: [0, Math.atan2(p[1] - q[1], q[0] - p[0]), 0], at: [(p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2] },
    turned = list => M.put(list.flat(9).filter(Boolean), move);
  return {
    near: h.near,
    far: h.far,
    length: Math.hypot(q[0] - p[0], q[1] - p[1]),
    add: (name, ...list) => h.add(name, turned(list)),
    put: (slot, hex, ...list) => h.put(slot, hex, turned(list)),
    glass: (hex, ...list) => h.glass(hex, turned(list)),
  };
}

const edges = path => path.slice(1).map((q, i) => [path[i], q]);

/** Balusters between x0 and x1 on the plane z: foot, n balusters and rail. y: floor, tall: height of the whole. */
export function parapet(h, x0, x1, y, z, { n, tall = 0.83, foot = 0.17, d = 0.16 }) {
  const top = y + tall - 0.13,
    high = top - y - foot;
  h.add('cut', stone(x0, x1, y, y + foot, z - d, z, { bevel: 0.008 }), M.moulding(CAP, [[x0, z - 0.02], [x1, z - 0.02]], { y: top, blocks: 0, ends: false }), stone(x0, x1, top, y + tall, z - d, z - 0.01, { bevel: 0 }));
  if (h.far) return h.add('cut', plate(box(x0, x1, y + foot, top), z - 0.12, 0.03, { tint: 0x9b907f }));
  const step = (x1 - x0) / n;
  for (let i = 0; i < n; i++) h.add('cut', M.put(baluster(high, step * 0.31, 'vase', 9), { at: [x0 + (i + 0.5) * step, y + foot, z - d / 2] }));
}

/** A pier of a parapet with its sunk panel. carved: with the sundial. */
export function pier(h, x0, x1, y, z, { tall = 0.83, carved = true, d = 0.2 }) {
  h.add('cut', stone(x0, x1, y, y + tall - 0.13, z - d, z + 0.02, { bevel: 0.008 }), stone(x0 - 0.01, x1 + 0.01, y, y + 0.17, z - d, z + 0.035, { bevel: 0.008 }), M.moulding(CAP, [[x0, z - d], [x0, z], [x1, z], [x1, z - d]], { y: y + tall - 0.13, blocks: 0 }), stone(x0, x1, y + tall - 0.13, y + tall, z - d, z, { bevel: 0 }));
  if (h.near && carved) h.add('cut', dial((x0 + x1) / 2, y + tall * 0.53, x1 - x0, tall - 0.33, z + 0.02));
}

/** The plan of a bay round its middle, from the wall on the left round to the wall on the right. grow: how much wider all round. */
export const plan = (x, grow = 0) => [
  [x - 1.12 - grow, 0],
  [x - 1.12 - grow, 0.5 + grow * 0.45],
  [x - 0.72 - grow * 0.5, 1.05 + grow],
  [x + 0.72 + grow * 0.5, 1.05 + grow],
  [x + 1.12 + grow, 0.5 + grow * 0.45],
  [x + 1.12 + grow, 0],
];

/** The stone bay window of the first floor with its parapet on top. x: its middle. */
export function bay(h, x, floor, roof) {
  const path = plan(x),
    sill = floor + 0.44,
    head = 8.36,
    pane = [0.13, 0.25, 0.495];
  h.add('wall', M.prism(plan(x, 0.012), floor - 0.02, sill, { blocks: 0 }));
  edges(path).forEach(([p, q], i) => {
    const f = onto(h, p, q),
      half = pane[Math.min(i, 4 - i)],
      L = f.length / 2,
      hole = box(-half, half, sill, i === 2 ? head : head - 0.02);
    f.add('wall', M.face(box(-L, L, sill, 8.52), { z: 0, holes: [hole], blocks: 0 }), M.sides(hole, 0, -0.18, { inside: true, blocks: 0 }));
    casement(f, hole, { z: -0.12, frame: { slot: 'paint', hex: FRAME, w: 0.07, d: 0.05 }, rails: [7.72], room: i === 2 ? 0.7 : 0.12, glass: 0xa7b6bb, curtain: i === 2 ? [{ hex: 0xb9b6aa, from: 0.62, to: 0.98 }] : [] });
    if (f.far) return;
    f.put('paint', FRAME, stone(-half, half, 7.68, 7.78, -0.13, -0.06, { bevel: 0 }), stone(-half, half, sill, sill + 0.09, -0.16, -0.05, { bevel: 0 }));
    f.put('matte', 0x33343a, wire([sill + 0.18, sill + 0.35].map(y => [[-half, y], [half, y]]), { w: 0.024, d: 0.02, z: 0.035 }));
    for (const s of [-1, 1]) for (const y of [sill + 0.18, sill + 0.35]) f.put('matte', 0x33343a, stone(s * half - 0.018, s * half + 0.018, y - 0.025, y + 0.025, -0.03, 0.05, { bevel: 0 }));
  });
  h.add('wall', M.prism(path, 8.5, 9.02, { blocks: 0 }));
  h.add('cut', M.moulding([[0, 0], [0.02, 0.005], [0.045, 0.04], [0.045, 0.07], [0, 0.08]], path, { y: 8.5, blocks: 0 }));
  edges(path).slice(1, 4).forEach(([p, q], i) => {
    const f = onto(h, p, q),
      half = i === 1 ? 0.52 : 0.2;
    if (f.near) garland(f, half, 8.66, 8.88);
  });
  h.add('cut', M.moulding([[0, 0], [0.03, 0.01], [0.05, 0.06], [0.09, 0.08], [0.1, 0.13], [0.15, 0.17], [0.17, 0.24], [0.17, 0.29], [0, 0.31]], path, { y: 8.99, blocks: 0 }), M.prism(plan(x, 0.02), 8.99, roof, { blocks: 0 }));
  crown(h, x, roof);
}

/** Two rows of small scrolls in a sunk frame. */
function garland(f, half, y0, y1) {
  const n = Math.max(2, Math.round(half / 0.075)),
    step = (half * 2) / n,
    m = (y0 + y1) / 2,
    lines = [[[-half - 0.03, y0], [half + 0.03, y0], [half + 0.03, y1], [-half - 0.03, y1], [-half - 0.03, y0]]];
  for (let i = 0; i < n; i++) {
    const x = -half + (i + 0.5) * step,
      s = i % 2 ? 1 : -1;
    lines.push(Array.from({ length: 11 }, (_, j) => [x + Math.cos((j / 10) * 5.2 + s) * step * (0.42 - j * 0.02), m + s * Math.sin((j / 10) * 5.2 + s) * (0.075 - j * 0.004)]));
  }
  f.add('cut', plate(box(-half - 0.07, half + 0.07, y0 - 0.04, y1 + 0.04), 0, 0.004, { tint: 0xd6ccbd }), wire(lines, { w: 0.02, d: 0.02, z: 0.026 }));
}

/** The stone parapet that stands on a bay: posts at its corners, balusters between them. */
function crown(h, x, y) {
  const line = plan(x, -0.02),
    faces = edges(line),
    tall = 0.96;
  faces.forEach(([p, q], i) => {
    const f = onto(h, p, q),
      L = f.length / 2,
      post = i === 2 ? 0.17 : 0.12,
      a = i === 0 ? -L : -L + post,
      b = i === 4 ? L : L - post;
    parapet(f, a, b, y, 0, { n: [2, 3, 6, 3, 2][i], tall, d: 0.15 });
    for (const [u, v] of [[-L, a], [b, L]]) if (v - u > 0.05) f.add('cut', stone(u, v, y, y + tall - 0.12, -0.16, 0.015, { bevel: 0.006 }), stone(u, v, y + tall - 0.13, y + tall, -0.16, 0.035, { bevel: 0.01 }), stone(u, v, y, y + 0.17, -0.16, 0.03, { bevel: 0.006 }));
  });
}

/** The glazed timber gallery that somebody set behind the parapet of the right-hand bay on the second floor. */
export function gallery(h, x, y, top) {
  const path = plan(x, -0.17),
    sill = y + 0.72,
    pane = [0.1, 0.24, 0.47];
  h.put('timber', TIMBER, M.prism(path, y, sill, { blocks: 0 }));
  edges(path).forEach(([p, q], i) => {
    const f = onto(h, p, q),
      half = pane[Math.min(i, 4 - i)],
      L = f.length / 2,
      hole = box(-half, half, sill, top - 0.3);
    f.put('timber', TIMBER, M.face(box(-L, L, sill, top - 0.2), { z: 0, holes: [hole], blocks: 0 }), M.sides(hole, 0, -0.08, { inside: true, blocks: 0 }));
    casement(f, hole, { z: -0.05, frame: { slot: 'timber', hex: TIMBER, w: 0.05, d: 0.04 }, rails: [top - 0.78], room: i === 2 ? 0.6 : 0.1, glass: 0xa7b6bb });
  });
  h.put('timber', 0x56534e, M.prism(path, top - 0.22, top, { blocks: 0, bottom: true }), M.moulding([[0, 0], [0.04, 0.01], [0.06, 0.07], [0.12, 0.1], [0.14, 0.17], [0.19, 0.2], [0.19, 0.24], [0, 0.27]], path, { y: top - 0.24, blocks: 0 }));
}
