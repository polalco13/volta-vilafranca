import * as M from '../monument.js';
import { borsa } from './borsa_letters.js';
import { grooved } from './cladding.js';
import { letters } from './letters.js';
import { box, stone, wire } from './parts.js';

const SOFFIT_TOP = 7.13,
  BACK = -5.61,
  DOORS = -4.95,
  FLOOR = 0.45,
  STEEL = 0xb3ab9a,
  POLISHED = 0xf2e4cc,
  DARK = 0x2a2018;

/** The dark inside of a shallow room behind the glass: its two sides, its ceiling, its floor and its back. */
function niche(h, x0, x1, y0, y1, z0, z1, hex) {
  const m = new M.Mesh({ blocks: 0 });
  m.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
  m.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
  m.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  m.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  m.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  h.put('matte', hex, m.done());
}

/** A sign with four columns under a gable and a disc beside it, as etched on the glass. w: width of its base. */
function temple(x, y, z, w) {
  const q = w / 0.312,
    at = P => M.face(P.map(([a, b]) => [x + a * q, y + b * q]), { z, blocks: 0 }),
    disc = Array.from({ length: 20 }, (_, i) => [0.147 + Math.cos((i / 20) * 2 * M.PI) * 0.024, 0.157 + Math.sin((i / 20) * 2 * M.PI) * 0.024]);
  return [box(-0.156, 0.156, 0, 0.028), ...[-0.1, -0.034, 0.032, 0.098].map(c => box(c - 0.011, c + 0.011, 0.045, 0.152)), [[-0.11, 0.166], [0.112, 0.166], [0.112, 0.176], [0.01, 0.206], [-0.11, 0.176]], disc].map(at);
}

/** The open hall at the foot of the Borsa: pillars with grooved sides, the ramp, the steps, the glass wall with its steel doors and the hall behind it. */
export function portico(k, h, { X, W, FRONT, SOFFIT }) {
  const { near } = h,
    side = (v, z0, z1, way, seed, y0 = -0.6) => h.add('board', M.put(grooved(Math.abs(z1 - z0), y0, SOFFIT, { seed }), { rot: [0, (way * M.PI) / 2, 0], at: [X(v), 0, way > 0 ? Math.max(z0, z1) : Math.min(z0, z1)] })),
    wall = (v0, v1, seed, y0 = FLOOR) => h.add('board', M.put(grooved(v1 - v0, y0, SOFFIT, { seed }), { at: [X(v0), 0, BACK] })),
    pane = (v0, v1, y0, y1, z = BACK) => h.glass(0x4a443a, M.face(box(X(v0), X(v1), y0, y1), { z: z - 0.02, blocks: 0 })),
    bars = (lines, w = 0.05, z = BACK) => h.put('paint', DARK, wire(lines.map(l => l.map(([v, y]) => [X(v), y])), { w, d: 0.06, z: z + 0.01 }));

  h.put('matte', 0xd3cdc2, M.put(M.face([[X(0), -FRONT + 0.02], [X(0), -BACK + 0.4], [X(W), -BACK + 0.4], [X(W), -FRONT + 0.02]].map(([a, b]) => [a, -b]), { blocks: 0 }), { rot: [M.PI / 2, 0, 0], at: [0, SOFFIT, 0] }));
  h.add('wall', stone(X(0), X(W), SOFFIT - 0.01, SOFFIT + 0.02, FRONT - 0.3, FRONT - 0.002, { bevel: 0 }));

  for (const [a, b, deep] of [[0, 0.62, 5.4], [6.42, 7.59, 2.6], [22.0, 23.2, 2.6], [28.85, W, 5.4]]) {
    const back = FRONT - deep,
      cuts = near ? [a, a + (b - a) * 0.36, a + (b - a) * 0.72, b] : [a, b];
    for (let i = 1; i < cuts.length; i++) h.add('wall', M.face(box(X(cuts[i - 1]) + (i > 1 ? 0.012 : 0), X(cuts[i]), -0.6, SOFFIT), { z: FRONT, blocks: 0, tint: [0xffffff, 0xf4eee4, 0xfaf6ee][i - 1] }));
    if (near) h.put('plain', 0x7d7263, wire([...cuts.slice(1, -1).map(v => [[X(v) + 0.006, -0.6], [X(v) + 0.006, SOFFIT]]), ...[2.55, 4.85].map(y => [[X(a), y], [X(b), y]])], { w: 0.014, d: 0.002, z: FRONT + 0.003 }));
    if (a) side(a, FRONT, back, -1, a + 3);
    if (b < W) side(b, FRONT, back, 1, b + 5);
    if (deep < 5) h.add('board', M.put(grooved(b - a, -0.6, SOFFIT, { seed: a }), { rot: [0, M.PI, 0], at: [X(b), 0, back] }));
  }

  ground(h, X, FRONT);
  wall(3.72, 7.9, 41);
  wall(21.55, 25.74, 43);
  garage(h, { X, pane, bars });
  passage(h, { X, pane, bars });
  screen(k, h, { X, pane, bars });
  hall(k, h, X);

  if (!near) return;
  h.put('plain', 0xdfe3e4, stone(X(29.16), X(29.68), 3.98, 4.34, FRONT, FRONT + 0.02, { bevel: 0.004 }));
  for (const [t, y] of [['PASSEIG', 4.235], ['DE', 4.15], ['GRÀCIA', 4.05]]) h.put('plain', 0x3b4350, k.put(letters(k, t, { h: t === 'DE' ? 0.04 : 0.055, d: 0.004, hex: 0x3b4350, weight: 400, track: 0.12 }).shapes, { at: [X(29.42), y, FRONT + 0.02] }));
  h.put('paint', 0xe2e2de, M.rod([[X(22.0), 5.5, FRONT - 0.12], [X(21.72), 5.52, FRONT - 0.12], [X(21.6), 5.42, FRONT - 0.12]], 0.035, { n: 8 }), M.put(M.turned([[0, -0.16], [0.07, -0.14], [0.1, -0.07], [0.1, 0.02], [0.05, 0.08], [0, 0.09]], { n: 14 }), { at: [X(21.6), 5.36, FRONT - 0.12] }));
}

/** The floor of the portico, one hand above the pavement on the right and two feet on the left, its steps and the ramp beside it. */
function ground(h, X, front) {
  const { near } = h,
    flat = (name, v0, v1, z0, z1, y0, y1) => h.add(name, M.prism([[X(v0), z0], [X(v1), z0], [X(v1), z1], [X(v0), z1]], y0, y1, { blocks: 0 })),
    tread = 0.33,
    stair = (v0, v1, n) => {
      for (let i = 0; i < n; i++) flat('step', v0, v1, front - 0.02 - i * tread, front - 0.02 - (i + 1) * tread, -0.6, FLOOR - (n - 1 - i) * 0.15 - 0.15);
      return front - 0.02 - n * tread;
    };
  flat('floor', 4.1, 10.55, front, BACK - 0.4, -0.6, FLOOR);
  flat('floor', 10.55, 18.45, stair(10.55, 18.45, 4), BACK - 0.4, -0.6, FLOOR);
  flat('floor', 18.45, 23.2, front, BACK - 0.4, -0.6, FLOOR);
  flat('floor', 23.2, 28.85, stair(23.2, 28.85, 2), BACK - 0.4, -0.6, FLOOR);
  h.add('floor', stone(X(3.72), X(4.1), -0.6, FLOOR + 0.02, BACK, front - 1.6, { bevel: 0.01 }), stone(X(3.72), X(4.1), FLOOR, FLOOR + 0.3, BACK, BACK + 2.4, { bevel: 0.01 }));
  h.put('matte', 0x4b4a48, M.surface([[[X(0.62), -0.26, front], [X(4.1), -0.2, front]], [[X(0.62), 0.28, BACK - 0.4], [X(4.1), 0.28, BACK - 0.4]]]));
  if (!near) return;
  const joints = [];
  for (let v = 4.9; v < 28; v += 1.2) joints.push([[X(v), -BACK], [X(v), -front + (v > 10.6 && v < 18.4 ? 1.36 : v > 23.2 ? 0.7 : 0)]]);
  for (const z of [2.6, 3.8, 5.0]) joints.push([[X(4.1), z], [X(28.85), z]]);
  h.put('plain', 0x8d8373, M.put(wire(joints.map(l => l.map(([x, z]) => [x, -z])), { w: 0.01, d: 0 }), { rot: [-M.PI / 2, 0, 0], at: [0, FLOOR + 0.003, 0] }));
}

/** The way down to the garage: a dark window over a ribbed roller shutter. */
function garage(h, { X, pane, bars }) {
  const { near } = h,
    z = BACK - 0.35;
  h.add('board', M.face(box(X(0.62), X(3.72), 3.4, 4.38), { z: BACK, blocks: 0, tint: 0xb9ac96 }), stone(X(0.62), X(3.72), 4.38, 4.9, BACK - 0.1, BACK + 0.08, { bevel: 0.01 }));
  h.add('board', ...[[0.62, 0.8], [3.55, 3.72]].map(([a, b]) => stone(X(a), X(b), -0.3, 3.4, z, BACK, { bevel: 0 })), M.put(M.face(box(X(0.62), X(3.72), z, BACK), { blocks: 0 }), { rot: [M.PI / 2, 0, 0], at: [0, 3.4, 0] }));
  const n = near ? 24 : 1,
    rows = [];
  for (let i = 0; i < n; i++) {
    const y = 0.2 + (3.2 * i) / n,
      t = 3.2 / n;
    rows.push([[X(0.8), y, z], [X(3.55), y, z]], [[X(0.8), y + t * 0.5, z + 0.028], [X(3.55), y + t * 0.5, z + 0.028]]);
  }
  rows.push([[X(0.8), 3.4, z], [X(3.55), 3.4, z]]);
  h.put('matte', 0x9b9a94, M.surface(rows, { crease: 12 }));
  if (near) h.put('matte', 0x6f6e69, wire([[[X(0.8), 0.3], [X(3.55), 0.3]], [[X(0.84), 0.2], [X(0.84), 3.4]], [[X(3.51), 0.2], [X(3.51), 3.4]]], { w: 0.09, d: 0.04, z: z + 0.045 }));
  pane(0.62, 3.72, 4.9, SOFFIT_TOP);
  bars([[[0.62, 4.93], [3.72, 4.93], [3.72, SOFFIT_TOP - 0.03], [0.62, SOFFIT_TOP - 0.03], [0.62, 4.93]]], 0.07);
  niche(h, X(0.62), X(3.72), 4.9, SOFFIT_TOP, BACK - 0.03, BACK - 1.4, 0x1b1815);
}

/** The narrow bay on the right: a window over a glazed door with a pale blind. */
function passage(h, { X, pane, bars }) {
  h.add('board', stone(X(25.74), X(28.85), 4.38, 4.9, BACK - 0.1, BACK + 0.08, { bevel: 0.01 }));
  pane(25.74, 28.85, 4.9, SOFFIT_TOP);
  pane(25.74, 28.85, FLOOR, 4.38);
  bars([[[25.77, FLOOR], [25.77, 4.38]], [[28.82, FLOOR], [28.82, 4.38]], [[25.74, 2.75], [28.85, 2.75]], [[26.76, FLOOR], [26.76, 4.38]], [[27.8, FLOOR], [27.8, 4.38]], [[25.74, 4.93], [28.85, 4.93]], [[25.74, SOFFIT_TOP - 0.03], [28.85, SOFFIT_TOP - 0.03]]], 0.07);
  h.put('cloth', 0xb7c0b2, M.face(box(X(25.8), X(28.8), 2.8, 3.95), { z: BACK - 0.16, blocks: 0 }));
  niche(h, X(25.74), X(28.85), FLOOR, SOFFIT_TOP, BACK - 0.03, BACK - 1.6, 0x1e1a17);
  if (h.near) h.put('metal', STEEL, ...[27.2, 27.36].map(v => M.rod([[X(v), 1.1, BACK + 0.07], [X(v), 1.9, BACK + 0.07]], 0.014, { n: 6 })));
}

/** The glass wall between two steel posts and, before it, the canopy with six doors. */
function screen(k, h, { X, pane, bars }) {
  const { near } = h,
    [a, b] = [7.9, 21.55],
    posts = [[10.6, 10.87], [18.87, 19.14]];
  for (const [p, q] of posts) h.put('chrome', POLISHED, stone(X(p), X(q), FLOOR, SOFFIT_TOP, BACK - 0.1, BACK + 0.2, { bevel: 0.01 }));
  for (const [p, q] of [[a, 10.6], [10.87, 18.87], [19.14, b]]) h.put('chrome', POLISHED, stone(X(p), X(q), 4.46, 4.95, BACK - 0.08, BACK + 0.08, { bevel: 0.01 }));
  for (const [p, q] of [[a, 10.6], [10.87, 18.87], [19.14, b]]) for (const [y0, y1] of [[FLOOR, 4.46], [4.95, SOFFIT_TOP]]) h.put('chrome', 0x5b4d3a, M.face(box(X(p), X(q), y0, y1), { z: BACK - 0.02, blocks: 0 }));
  const inner = [11.4, 13.72, 16.06, 18.33],
    frame = (p, q, y0, y1) => [[p + 0.03, y0 + 0.03], [q - 0.03, y0 + 0.03], [q - 0.03, y1 - 0.03], [p + 0.03, y1 - 0.03], [p + 0.03, y0 + 0.03]];
  bars([frame(a, 10.6, FLOOR, 4.46), frame(a, 10.6, 4.95, SOFFIT_TOP), frame(19.14, b, FLOOR, 4.46), frame(19.14, b, 4.95, SOFFIT_TOP), frame(10.87, 18.87, 4.95, SOFFIT_TOP), frame(10.87, 18.87, 2.95, 4.46), [[a, 2.97], [10.6, 2.97]], [[19.14, 2.97], [b, 2.97]], ...inner.flatMap(v => [[[v, 4.95], [v, SOFFIT_TOP]], [[v, 2.95], [v, 4.46]]])], 0.055);

  const at = p => 11.45 + (p - 160) * 0.00452,
    foot = FLOOR + 0.01,
    top = 2.57,
    band = 2.92;
  h.put('paint', 0xc9c2b4, stone(X(at(220)), X(at(1700)), top, band, BACK + 0.05, DOORS + 0.06, { bevel: 0.006 }));
  h.add('board', M.put(grooved(0.28, FLOOR, 3.02, { seed: 2, wide: 0.05, groove: 0.012, deep: 0.012 }), { at: [X(at(160)), 0, DOORS + 0.1] }), M.put(grooved(0.26, FLOOR, 3.02, { seed: 3, wide: 0.05, groove: 0.012, deep: 0.012 }), { at: [X(at(1700)), 0, DOORS + 0.1] }));
  for (const [p, q] of [[160, 222], [1700, 1757]]) h.add('board', stone(X(at(p)), X(at(q)), FLOOR, 3.02, BACK, DOORS + 0.085, { bevel: 0 }));
  if (near) h.put('matte', 0x1f2420, M.put(borsa(3.6, 0.28, 0.012), { at: [X(at(566)), 2.6, DOORS + 0.06] }));
  for (const p of [245, 721, 1203, 1676]) h.put('metal', STEEL, M.rod([[X(at(p)), foot, DOORS], [X(at(p)), top, DOORS]], 0.068, { n: near ? 14 : 5 }));
  for (const [p, q, way] of [[262, 481, 1], [484, 705, -1], [739, 963, 1], [966, 1186, -1], [1220, 1439, 1], [1441, 1658, -1]]) {
    const [l, r] = [X(at(p)) + 0.005, X(at(q)) - 0.005],
      hole = box(l + 0.13, r - 0.13, foot + 0.24, top - 0.13);
    h.put('chrome', POLISHED, M.put(M.slab(box(l, r, foot, top - 0.01), 0.05, { blocks: 0, holes: [hole], back: true }), { at: [0, 0, DOORS + 0.02] }));
    h.glass(0x3a3630, M.face(hole, { z: DOORS - 0.005, blocks: 0 }));
    if (!near) continue;
    h.put('metal', 0xd9d4c8, wire([[...hole, hole[0]]], { w: 0.016, d: 0.012, z: DOORS + 0.03 }));
    const x = way > 0 ? r - 0.05 : l + 0.05;
    h.put('metal', 0xcfcabd, M.rod([[x + (way > 0 ? -0.16 : 0.16), foot + 0.13, DOORS + 0.09], [x + (way > 0 ? -0.16 : 0.16), top - 0.04, DOORS + 0.09]], 0.018, { n: 8 }));
    h.put('plain', 0x8d9a96, temple((l + r) / 2 - way * 0.02, 1.72, DOORS + 0.002, 0.52));
  }
  if (near) h.put('plain', 0x6d746d, temple(X(15.0), 3.16, BACK - 0.012, 1.5));
}

/** The hall behind the doors: a pale floor, a warm wall and a long desk. */
function hall(k, h, X) {
  const z0 = BACK - 0.03,
    z1 = BACK - 9,
    [a, b] = [X(7.88), X(21.57)],
    m = new M.Mesh({ blocks: 0 });
  m.quad([a, FLOOR, z0], [a, FLOOR, z1], [a, SOFFIT_TOP, z1], [a, SOFFIT_TOP, z0]);
  m.quad([b, FLOOR, z1], [b, FLOOR, z0], [b, SOFFIT_TOP, z0], [b, SOFFIT_TOP, z1]);
  h.put('matte', 0x3d352a, m.done());
  const flat = (y, up, hex) => h.put('matte', hex, M.put(M.face(up ? box(a, b, -z0, -z1) : box(a, b, z1, z0), { blocks: 0 }), { rot: [up ? -M.PI / 2 : M.PI / 2, 0, 0], at: [0, y, 0] }));
  flat(FLOOR + 0.01, true, 0x5e574b);
  flat(SOFFIT_TOP - 0.02, false, 0x2c2822);
  h.put('glow', 0x3b3122, M.face(box(a, b, FLOOR, SOFFIT_TOP), { z: z1, blocks: 0 }));
  if (h.far) return;
  h.put('matte', 0x9a958a, stone(X(12.9), X(16.9), FLOOR, 1.5, BACK - 6.4, BACK - 5.7, { bevel: 0.01 }));
  h.put('timber', 0x6d5136, stone(X(12.8), X(17), 1.5, 1.55, BACK - 6.5, BACK - 5.6, { bevel: 0.01 }));
  h.put('matte', 0x4c4436, ...[11, 18.9].map(v => stone(X(v) - 0.3, X(v) + 0.3, FLOOR, SOFFIT_TOP, BACK - 5.2, BACK - 4.6, { bevel: 0 })));
}
