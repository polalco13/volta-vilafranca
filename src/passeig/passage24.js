import * as M from '../monument.js';
import { bitten, bow, box, casement, net, plate, ring, scallops, sideways, stone, string, wire } from './parts.js';

/** Middles of the bays along the wall in metres from the street, which lies on the right. */
const FRONT = [-2.92, -5.88, -8.84],
  BACK = [-18.84, -21.74, -24.71],
  /** The part between them stands a hand further out and has the stairs behind it. */
  STAIRS = { x0: -16.1, x1: -11.1, out: 0.22 },
  /** Here the low house begins to cover the wall: see wing24.js. */
  LOW = -26.95,
  /** The string over the ground floor behind the stairs. */
  MEZZANINE = 3.3,
  /** Storeys with one arch in a bay: foot and top of the window, scallops, the net of its railing. */
  SINGLE = [
    { y: 10.5, top: 12.9, n: 21 },
    { y: 13.95, top: 16.3, n: 21 },
    { y: 17.25, top: 19.95, n: 0 },
  ],
  /** Fields with lattice between the windows, and the storeys they run through. */
  LATTICE = [[-1.85, -0.9], [-4.87, -3.93], [-7.83, -6.89], [-10.85, -9.9], [-17.85, -16.4], [-20.77, -19.82], [-23.7, -22.75], [-26.66, -25.72]],
  STOREYS = [[7, 9.75], [10.9, 13.2], [14.4, 16.75], [18, 20.4]];

const WOOD = 0x2e2019,
  GRILLE = 0x3a3a38,
  LEVELS = [10.02, 13.45, 16.92];

/** The figures 24, tall high, round a middle at 0. */
export function number(tall) {
  const two = [[-0.62, 0.78], [-0.55, 0.93], [-0.38, 1], [-0.2, 0.93], [-0.14, 0.76], [-0.22, 0.55], [-0.64, 0], [-0.1, 0]],
    four = [[0.52, 0], [0.52, 1], [0.1, 0.32], [0.68, 0.32]];
  return wire([two, four].map(l => l.map(([x, y]) => [x * tall, y * tall])), { w: tall * 0.15, d: 0.02, z: 0.022 });
}

/** The same wall drawn elsewhere: whatever is given to it goes through `set` first. */
export const moved = (h, set) => ({
  near: h.near,
  far: h.far,
  add: (name, ...g) => h.add(name, set(g)),
  put: (slot, hex, ...g) => h.put(slot, hex, set(g)),
  set: (slot, ...g) => h.set(slot, set(g)),
  glass: (hex, ...g) => h.glass(hex, set(g)),
});

/**
 * The side of no. 24 on the Passatge de Maria Canals, squared up from a photograph of 2016 taken at its far end: three bays, the stairs with the marble doorway of the house, three bays again and a blank end.
 * w: the wall, x to the right towards the street, z out into the passage. long: its length. frame, veil: as at the front.
 */
export function passageSide(w, { long, frame, veil }) {
  const { near } = w,
    { x0, x1 } = STAIRS,
    curtain = [{ hex: veil, from: 0.02, to: 0.32 }, { hex: veil, from: 0.74, to: 0.98 }],
    upper = [],
    lower = [];

  /** Two arches on a column over a balustrade. foot: of the window, y: where the arches are widest, top: of the plate they are cut into. */
  const twin = (x, { foot, y, top, rail }) => {
    const hole = box(x - 0.84, x + 0.84, foot, top - 0.06),
      spring = y - 0.29,
      sill = foot + rail;
    w.add('trim', plate(bitten(x - 1.02, x + 1.02, spring, top, [-0.45, 0.45].map(d => scallops({ x: x + d, y, r: 0.35, rise: 0.38, foot: spring, half: 0.31, n: 15, deep: 0.03, steps: 3 }))), -0.22, 0.25));
    for (const s of [-1, 1]) w.add('trim', plate(s < 0 ? box(x - 1.02, x - 0.84, sill + 0.08, spring) : box(x + 0.84, x + 1.02, sill + 0.08, spring), -0.02, 0.05));
    const tall = spring - sill - 0.08;
    w.add('trim', M.put(M.turned([[0.085, 0], [0.085, 0.05], [0.052, 0.1], [0.046, tall * 0.82], [0.066, tall * 0.84], [0.095, tall]], { n: 10 }), { at: [x, sill + 0.08, -0.1] }), stone(x - 0.14, x + 0.14, spring - 0.15, spring, -0.22, 0.03));
    w.add('trim', stone(x - 0.84, x + 0.84, sill, sill + 0.08, -0.18, 0.02), stone(x - 0.13, x + 0.13, foot, sill, -0.18, 0.03));
    if (near) for (const s of [-1, 1]) for (let j = 0; j < 4; j++) w.add('trim', M.put(M.turned([[0.035, 0], [0.02, 0.07], [0.046, 0.2], [0.02, 0.4], [0.035, 0.58]], { n: 6 }), { scale: [1, rail / 0.58, 1], at: [x + s * (0.22 + j * 0.165), foot, -0.08] }));
    if (near && top > 9) w.add('braid', sideways(plate(box(x - 1.02, x + 1.02, top + 0.08, top + 0.3), -0.02, 0.05)));
    casement(w, hole, { z: -0.42, frame, posts: [x], curtain });
    return hole;
  };

  /** One arch with a low railing. */
  const single = (x, { y, top, n }) => {
    const half = 0.74,
      cy = top - half,
      foot = cy - (n ? 0.3 : 0),
      hole = box(x - half, x + half, y, top),
      bite = n ? scallops({ x, y: cy, r: half - 0.04, foot, half: half - 0.11, n, deep: 0.03, steps: 3 }) : bow({ x, y: cy, r: half - 0.01, n: 18 });
    w.add('trim', plate(bitten(x - half - 0.18, x + half + 0.18, foot, top + 0.2, [bite]), -0.22, 0.25), plate(box(x - half - 0.18, x - half, y, foot), -0.02, 0.05), plate(box(x + half, x + half + 0.18, y, foot), -0.02, 0.05));
    casement(w, hole, { z: -0.42, frame, posts: [x], curtain });
    if (near) w.put('matte', 0x83898c, M.put(wire([...net(half * 2, 0.2, [[0.17, 1], [0.17, 0], [0.17, 1]]), [[-half, 0.51], [half, 0.51]]], { w: 0.018, d: 0.01 }), { at: [x, y, -0.12] }));
    return hole;
  };

  for (const x of [...FRONT, ...BACK]) {
    upper.push(twin(x, { foot: 6.4, y: 8.93, top: 9.5, rail: 0.58 }));
    for (const row of SINGLE) upper.push(single(x, row));
  }
  for (const row of [[10.85, 12], [14.1, 15.2], [17.7, 18.75]]) {
    const [y0, y1] = row,
      hole = [[-29.16, y0], [-28.74, y0], ...bow({ x: -28.95, y: y1 - 0.21, r: 0.21, n: 10 }).reverse()];
    upper.push(hole);
    w.glass(0x59605f, M.face(hole, { z: -0.24, blocks: 0 }));
    w.add('trim', stone(-29.25, -27.75, y1 + 0.75, y1 + 0.87, 0, 0.26));
  }
  for (const [a, b] of LATTICE) for (const [y0, y1] of STOREYS) w.add('lattice', M.face(box(a, b, y0, y1), { z: 0.008, blocks: 0 }));

  const inside = (o, z) => M.sides(o, z, z - 0.44, { inside: true, blocks: 0 }),
    parts = [[x1, 0], [-long, x0]];
  for (const [a, b] of parts) {
    const mine = upper.filter(o => o[0][0] > a && o[0][0] < b);
    w.add('trim', M.fine(M.face(box(a, b, 6.22, 21.5), { z: 0, holes: mine, blocks: 0 }), 3), mine.map(o => inside(o, 0)));
    for (const y of LEVELS) w.add('trim', string('string', a, b, y, 0.13, 0.2, { ends: false }));
  }
  ground(w, lower, twin);
  stairs(w, frame);

  w.add('trim', string('cornice', -long, 0, 21.36, 0.45, 0.36, { ends: false }), string('cyma', -long, 0, 20.42, 0.12, 0.26, { ends: false }), stone(-long, 0, 5.99, 6.22, 0, 0.2), stone(-long, 0, 21.7, 22.3, -0.3, 0));
  if (near) for (let x = -0.1; x > -long; x -= 1.02) w.add('trim', stone(x - 0.09, x + 0.09, 20.75, 21.3, 0, 0.24, { bevel: 0 }));
}

/** The ground floor: deep openings with lattice between them next to the street, as in 2021; behind the stairs plain stone under a low storey of twin arches, as in 2016. */
function ground(w, holes, twin) {
  const { near } = w,
    { x0, x1 } = STAIRS;
  for (const x of FRONT) holes.push(box(x - 0.95, x + 0.95, -0.6, 4.75));
  w.add('porphyry', M.face(box(-0.62, 0, -0.6, 5.78), { z: 0.012, blocks: 1 }));
  w.add('trim', M.fine(M.face(box(x1, -0.62, -0.6, 6), { z: 0, holes: holes.map(o => o.map(([x, y]) => [x, Math.max(y, -0.599)])), blocks: 0 }), 3), holes.map(o => M.sides(o, 0, -0.5, { inside: true, blocks: 0 })));
  for (const [i, o] of holes.entries()) {
    const x = FRONT[i];
    w.put('window', 0x1a1f20, M.face(o, { z: -0.46, blocks: 0 }));
    if (!near) continue;
    w.put('paint', 0x2b2725, wire([[[x, 0], [x, 4.75]], [[x - 0.95, 2.95], [x + 0.95, 2.95]], [[x - 0.92, 0.03], [x + 0.92, 0.03], [x + 0.92, 4.72], [x - 0.92, 4.72], [x - 0.92, 0.03]]], { w: 0.07, d: 0.05, z: -0.41 }));
    if (i === holes.length - 1) continue;
    const [a, b] = [FRONT[i + 1] + 1.13, x - 1.13];
    w.add('lattice', M.face(box(a, b, 2, 5), { z: 0.01, blocks: 0 }));
    w.add('trim', M.moulding([[0, 0], [0, 0.03], [0.05, 0.03], [0.05, 0]], [[a, 2], [a, 5], [b, 5], [b, 2], [a, 2]], { on: 'wall', z: 0.005, blocks: 0 }));
  }
  if (near) {
    w.put('metal', 0x2b2320, M.put(number(0.2), { at: [-0.3, 5.36, 0.012] }));
    w.put('matte', 0xcfcabb, stone(-1.85, -1.1, 4.3, 4.72, 0, 0.02, { bevel: 0 }));
  }

  const twins = BACK.map(x => twin(x, { foot: MEZZANINE + 0.14, y: 5.16, top: 5.72, rail: 0.42 })),
    doors = [[-25.8, -24.4, 2.45], [-22.9, -21.5, 2.45]].map(([a, b, y]) => box(a, b, -0.599, y)),
    small = [-19.2, -18.56].map(x => [[x - 0.17, 1.55], [x + 0.17, 1.55], ...bow({ x, y: 2.15, r: 0.17, n: 10 }).reverse()]);
  w.add('trim', M.fine(M.face(box(LOW, x0, MEZZANINE, 6), { z: 0, holes: twins, blocks: 0 }), 3), twins.map(o => M.sides(o, 0, -0.44, { inside: true, blocks: 0 })));
  w.add('trim', M.fine(M.face(box(LOW, x0, -0.6, MEZZANINE), { z: 0, holes: [...doors, ...small], blocks: 1 }), 2), [...doors, ...small].map(o => M.sides(o, 0, -0.35, { inside: true, blocks: 0 })));
  w.add('trim', string('string', LOW, x0, MEZZANINE - 0.24, 0.14, 0.24, { ends: false }));
  for (const [a, b] of LATTICE.slice(4)) w.add('lattice', M.face(box(a, b, MEZZANINE + 0.5, 5.72), { z: 0.008, blocks: 0 }));
  for (const o of [...doors, ...small]) w.put('window', 0x16191a, M.face(o, { z: -0.33, blocks: 0 }));
  if (near) for (const o of doors) w.put('paint', 0x2b2725, wire([[...o, o[0]], [[(o[0][0] + o[1][0]) / 2, 0], [(o[0][0] + o[1][0]) / 2, o[2][1]]]], { w: 0.07, d: 0.05, z: -0.3 }));
}

/** The part with the stairs: strips and narrow panels, a wide arch at every landing, half a storey off the others, and the doorway below. */
function stairs(w, frame) {
  const { near } = w,
    { x0, x1, out } = STAIRS,
    c = (x0 + x1) / 2,
    half = 0.87,
    landings = [[8.75, 11.1], [12.4, 14.75], [15.9, 18.4]],
    holes = landings.map(([y0, y1]) => [[c - half, y0], [c + half, y0], ...bow({ x: c, y: y1 - half, r: half, n: 20 }).reverse()]);
  w.add('trim', M.fine(M.face(box(x0, x1, 6.22, 21.5), { z: out, holes, blocks: 0 }), 3), holes.map(o => M.sides(o, out, out - 0.34, { inside: true, blocks: 0 })));
  for (const s of [-1, 1]) {
    const e = s < 0 ? x0 : x1;
    w.add('trim', M.surface([[[e, -0.6, 0], [e, -0.6, out]], [[e, 21.5, 0], [e, 21.5, out]]], { flip: s > 0, blocks: 0 }));
    for (const [a, b] of [[0, 0.38], [1.08, 1.36]]) w.add('trim', plate(s < 0 ? box(x0 + a, x0 + b, 6.22, 20.42) : box(x1 - b, x1 - a, 6.22, 20.42), out, 0.05));
    for (const [y0, y1] of [[6.9, 9.5], [10.6, 12.9], [14, 16.3], [17.5, 20]]) {
      const [a, b] = s < 0 ? [x0 + 0.5, x0 + 0.96] : [x1 - 0.96, x1 - 0.5];
      w.add('trim', stone(a - 0.05, b + 0.05, y1, y1 + 0.09, out, out + 0.1));
      if (near) w.add('trim', M.moulding([[0, 0], [0, 0.025], [0.05, 0.025], [0.05, 0]], [[a, y0], [a, y1], [b, y1], [b, y0], [a, y0]], { on: 'wall', z: out, blocks: 0 }));
    }
  }
  for (const [i, [y0, y1]] of landings.entries()) {
    casement(w, holes[i], { z: out - 0.3, frame, posts: [c], rails: [y1 - half], room: 1.4 });
    w.add('trim', M.moulding([[0, 0], [0.02, 0.04], [0.07, 0.05], [0.1, 0]], bow({ x: c, y: y1 - half, r: half + 0.12, n: 20 }), { on: 'wall', z: out, blocks: 0, ends: true }));
    w.add('trim', stone(c - 1.5, c + 1.5, y0 - 0.2, y0, out - 0.05, out + 0.42), [-1.05, 1.05].map(d => M.put(M.corbel(0.2, 0.36, 0.34, { simple: true }), { at: [c + d, y0 - 0.56, out] })));
  }
  for (const y of LEVELS) for (const [a, b] of [[x0, c - 1.14], [c + 1.14, x1]]) w.add('trim', string('string', a, b, y, 0.13, 0.2, { z: out }));
  w.add('trim', string('cyma', x0, x1, 20.42, 0.12, 0.26, { z: out }), string('cornice', x0, x1, 21.36, 0.45, 0.36, { z: out }), stone(x0, x1, 5.99, 6.22, 0, out + 0.2));
  doorway(w, c);
}

/** The doorway of the house, all of pale marble: a horseshoe arch with nineteen scallops on two free columns, a dark double door and its carved fan. Measured from a photograph of 2015. */
function doorway(w, c) {
  const { near } = w,
    { x0, x1, out } = STAIRS,
    step = 0.15,
    impost = 2.78,
    centre = 3.33,
    jamb = 1.32,
    top = 4.72;
  w.add('pale', M.face(box(x0, x1, -0.6, 6), { z: out, holes: [box(c - jamb, c + jamb, -0.599, top - 0.04)], blocks: 0 }), M.sides(box(c - jamb, c + jamb, -0.599, top - 0.04), out, -0.5, { inside: true, blocks: 0 }));
  w.add('pale', plate(bitten(c - jamb, c + jamb, impost, top, [scallops({ x: c, y: centre, r: 1.1, rise: 1.1, foot: impost, half: 0.96, n: 19, deep: 0.1, steps: near ? 5 : 2 })]), out - 0.42, 0.42));
  w.add('pale', stone(c - 1.6, c + 1.6, -0.6, step, out - 0.7, out + 0.42));
  const round = (r, d) => M.moulding([[0, 0], [0.01, d], [0.05, d], [0.06, 0]], bow({ x: c, y: centre, r, foot: impost + 0.06, n: 40 }), { on: 'wall', z: out, blocks: 0 });
  w.add('pale', round(1.46, 0.025), round(1.83, 0.025));
  if (near) w.add('pale', M.moulding([[0, 0], [0, 0.02], [0.05, 0.02], [0.05, 0]], [[c - 1.9, impost + 0.06], [c - 1.9, 5.24], [c + 1.9, 5.24], [c + 1.9, impost + 0.06]], { on: 'wall', z: out, blocks: 0 }));
  for (const [a, b] of [[x0, c - jamb], [c + jamb, x1]]) {
    w.add('pale', stone(a, b, impost - 0.08, impost + 0.05, out, out + 0.13), stone(a, b, impost - 0.4, impost - 0.33, out, out + 0.05));
    if (!near) continue;
    const n = Math.floor((b - a) / 0.13);
    w.add('pale', Array.from({ length: n }, (_, i) => stone(a + ((i + 0.25) * (b - a)) / n, a + ((i + 0.75) * (b - a)) / n, impost - 0.2, impost - 0.08, out, out + 0.08, { bevel: 0 })));
    w.add('pale', M.moulding([[0, 0], [0.02, -0.02], [0.05, -0.02], [0.05, 0]], [[a + 0.3, 0.75], [a + 0.3, 2.2], [b - 0.3, 2.2], [b - 0.3, 0.75], [a + 0.3, 0.75]], { on: 'wall', z: out, blocks: 0 }));
  }
  for (const s of [-1, 1]) {
    const x = c + s * 1.08,
      z = out - 0.2;
    w.add('pale', stone(x - 0.3, x + 0.3, step, step + 0.14, z - 0.3, z + 0.3), stone(x - 0.25, x + 0.25, step + 0.14, step + 0.26, z - 0.25, z + 0.25));
    w.add('pale', M.put(M.turned([[0.22, 0], [0.2, 0.05], [0.12, 0.13], [0.105, 0.2], [0.115, 0.24], [0.098, 0.3], [0.092, 1.5], [0.108, 1.53], [0.108, 1.62], [0.092, 1.66], [0.095, 1.86], [0.12, 1.92]], { n: 18 }), { at: [x, step + 0.26, z] }));
    w.add('pale', M.put(M.block(0.36, 0.26, 0.36, { bevel: 0.03 }), { at: [x, impost - 0.42, z] }), stone(x - 0.26, x + 0.26, impost - 0.16, impost, z - 0.26, z + 0.26));
    if (near) for (const d of [-1, 1]) w.add('pale', M.put(M.volute(0.07, 0.03, { turns: 1.4, n: 14 }), { at: [x + d * 0.13, impost - 0.24, z + 0.18] }));
  }

  const z = out - 0.52,
    fan = 3.05,
    arch = M.arch('segment', 1.66, fan - step, { rise: 0.18 }).map(([x, y]) => [c + x, step + y]);
  w.put('timber', WOOD, M.face(box(c - jamb, c + jamb, step, top - 0.04), { z: z - 0.12, holes: [[[c - 0.76, step + 0.12], [c + 0.76, step + 0.12], [c + 0.76, 2.72], [c - 0.76, 2.72]]], blocks: 0 }));
  w.put('timber', 0x3a2a20, M.moulding([[0, 0], [0, 0.06], [0.08, 0.06], [0.1, 0]], arch.slice(0), { on: 'wall', z: z - 0.1, blocks: 0 }), stone(c - 0.05, c + 0.05, step, 2.95, z - 0.12, z - 0.02, { bevel: 0 }), stone(c - 0.82, c + 0.82, 2.15, 2.26, z - 0.12, z - 0.03, { bevel: 0 }), stone(c - 0.82, c + 0.82, step, step + 0.14, z - 0.12, z - 0.03, { bevel: 0 }));
  w.glass(0x7c8683, M.face(box(c - 0.78, c + 0.78, step + 0.1, 2.74), { z: z - 0.1, blocks: 0 }));
  w.put('room', 0x2a211a, M.face(box(c - 1.1, c + 1.1, step, 2.9), { z: z - 1.5, blocks: 0 }));
  if (!near) return;
  const bars = [];
  for (const s of [-1, 1])
    for (const [y0, y1] of [[step + 0.18, 2.12], [2.3, 2.7]]) {
      const [a, b] = s < 0 ? [c - 0.74, c - 0.08] : [c + 0.08, c + 0.74];
      for (let i = 0; i <= 6; i++) bars.push([[a + ((b - a) * i) / 6, y0], [a + ((b - a) * i) / 6, y1]]);
      for (const y of [y0, y0 + 0.1, y1 - 0.1, y1]) bars.push([[a, y], [b, y]]);
      for (let i = 0; i < 6; i++) for (const y of [y0 + 0.05, y1 - 0.05]) bars.push(ring(a + ((b - a) * (i + 0.5)) / 6, y, 0.042, 10));
    }
  w.put('metal', GRILLE, wire(bars, { w: 0.014, d: 0.012, z: z - 0.06 }));
  const ribs = Array.from({ length: 7 }, (_, i) => {
    const a = 0.16 + ((M.PI - 0.32) * i) / 6;
    return [[c + Math.cos(a) * 0.32, 3.42 + Math.sin(a) * 0.32], [c + Math.cos(a) * 1.05, 3.42 + Math.sin(a) * 1.0]];
  });
  w.put('timber', 0x3f2e22, wire([...ribs, ring(c, 3.42, 0.32, 24), ring(c, 3.42, 0.24, 20), bow({ x: c, y: 3.42, r: 1.04, foot: 3.3, n: 30 })], { w: 0.05, d: 0.03, z: z - 0.1 }));
  const curls = [];
  for (let i = 0; i < 6; i++) {
    const a = 0.16 + ((M.PI - 0.32) * (i + 0.5)) / 6;
    for (const [r, size, way] of [[0.47, 0.13, 1], [0.66, 0.2, -1], [0.88, 0.22, 1]]) curls.push(M.scroll(c + Math.cos(a) * r, 3.42 + Math.sin(a) * r, size, { n: 10, flip: way < 0 }));
  }
  w.put('timber', 0x4a3627, wire(curls, { w: 0.022, d: 0.015, z: z - 0.1 }));
  w.put('metal', 0xb9b4a6, M.put(M.turned([[0.075, 0], [0.07, 0.04], [0, 0.08]], { n: 12 }), { rot: [M.PI / 2, 0, 0], at: [c, 3.42, z - 0.07] }));
  w.put('metal', 0x6d6a62, M.put(number(0.13), { at: [c + 1.72, 2.12, out] }), stone(c + jamb + 0.04, c + jamb + 0.13, 1.25, 1.6, out, out + 0.03, { bevel: 0 }));
}
