import * as M from '../monument.js';
import { letters } from './letters.js';
import { railings } from './iron24.js';
import { moved } from './passage24.js';
import { foliage } from './room.js';
import { bitten, bow, box, casement, plate, ring, scallops, sideways, stone, string, wire } from './parts.js';

/**
 * The low house behind no. 24: two storeys along the passage from RIGHT to LEFT, then the one-storey entrance of the hotel to END with a terrace on its roof. DEEP: how far both reach away from the passage.
 * The passage falls by about two metres and a half from the street to here and the land of the game does not, so everything stands 1.32 m higher than it should.
 */
const RIGHT = -27.1,
  LEFT = -37.47,
  END = -41.75,
  DEEP = 12,
  FOOT = -0.9,
  STRING = 3.3,
  DECK = 3.8,
  EAVES = 7.36,
  /** Middles of the scalloped windows, of the pairs of keyhole windows, and the door at the right end. */
  WINDOWS = [-35.24, -32.31, -28.64],
  PAIRS = [[-35.86, -34.79], [-32.89, -31.81]],
  DOOR = -28.42,
  /** Heights of the chains painted on the stone. */
  CHAINS = [1.22, 1.59, 1.97, 2.34, 2.74, 3.72, 4.12, 4.52, 4.92, 5.29, 5.72, 6.14, 6.54, 6.94];

const CHAIN = 0xb07a66,
  GRILLE = 0x3d4042,
  BLACK = 0x26211f,
  CLAY = 0xb8693d,
  OLIVE = [0x5d6b4c, 0x6f7d5a, 0x49573c, 0x7f8a68];

/** Links of a chain between a and b: long six-sided ones with a twist between them. */
function chain(a, b, y) {
  const n = Math.max(1, Math.round((b - a) / 0.42)),
    p = (b - a) / n;
  return [1, -1].map(s => [[a, y], ...Array.from({ length: n }, (_, i) => [[0.09, 1], [0.58, 1], [0.68, 0], [0.84, -1], [1, 0]].map(([u, v]) => [a + (i + u) * p, y + s * v * 0.042])).flat()]);
}

/** The stretches of a wall from a to b that `taken` leaves free. taken: [from, to] */
function between(a, b, taken) {
  const free = [];
  let at = a;
  for (const [p, q] of taken.filter(([p, q]) => q > a && p < b).sort((m, n) => m[0] - n[0])) {
    if (p - at > 0.3) free.push([at, p]);
    at = Math.max(at, q);
  }
  if (b - at > 0.3) free.push([at, b]);
  return free;
}

const painted = (w, a, b, rows, taken) => w.near && w.put('plain', CHAIN, wire(rows.flatMap(y => between(a, b, taken(y)).flatMap(([p, q]) => chain(p + 0.03, q - 0.03, y))), { w: 0.01, d: 0, z: 0.004 }));

/** w: the wall of no. 24 on the passage, see passageSide(). frame, veil: as at the front. */
export function wing(w, k, { frame, veil }) {
  const end = moved(w, g => [g].flat(9).map(q => M.put(q, { rot: [0, -M.PI / 2, 0], at: [LEFT, 0, 0] })));
  lower(w);
  upper(w, WINDOWS, RIGHT, LEFT, { frame, veil, rail: true });
  upper(end, [-2, -5.6, -9.2], 0, -DEEP, { frame, veil });
  roof(w);
  entrance(w, k);
  terrace(w, k);
}

/** The ground floor: a ledge, two pairs of keyhole windows behind iron, the door with the star. */
function lower(w) {
  const { near } = w,
    r = 0.43,
    keyhole = x => [[x - 0.4, 0.9], [x + 0.4, 0.9], [x + 0.4, 1.82], [x + 0.35, 1.9], ...bow({ x, y: 2.24, r, foot: 1.95, n: 26 }).reverse(), [x - 0.35, 1.9], [x - 0.4, 1.82]],
    holes = PAIRS.flat().map(keyhole),
    door = box(DOOR - 0.78, DOOR + 0.78, FOOT + 0.01, 2.72);
  w.add('pale', M.fine(M.face(box(LEFT, RIGHT, FOOT, STRING), { z: 0, holes: [...holes, door], blocks: 1 }), 2), holes.map(o => M.sides(o, 0, -0.34, { inside: true, blocks: 0 })), M.sides(door, 0, -0.34, { inside: true, blocks: 0 }));
  w.add('trim', string('string', LEFT, RIGHT, STRING - 0.24, 0.16, 0.24, { ends: false }), stone(LEFT, DOOR - 1.05, FOOT, 0.72, 0, 0.09), string('band', LEFT, DOOR - 1.05, 0.72, 0.17, 0.17));
  const frames = [...PAIRS.map(([a, b]) => [a - 0.7, b + 0.7]), [DOOR - 1.12, DOOR + 1.12]];
  if (near) for (const [a, b] of frames) w.add('trim', M.moulding([[0, 0], [0.01, 0.06], [0.05, 0.075], [0.09, 0.05], [0.13, 0.05], [0.15, 0]], [[a - 0.12, 1.85], [a, 1.85], [a, 3], [b, 3], [b, 1.85], [b + 0.12, 1.85]], { on: 'wall', z: 0, blocks: 0 }));
  painted(w, LEFT, RIGHT, CHAINS.filter(y => y < STRING), y => frames.map(([a, b]) => (y > 1.8 ? [a - 0.16, b + 0.16] : [a + 0.18, b - 0.18])));
  for (const [i, o] of holes.entries()) {
    const x = PAIRS.flat()[i];
    w.put('window', 0x171a1b, M.face(o, { z: -0.32, blocks: 0 }));
    if (!near) continue;
    const star = Array.from({ length: 10 }, (_, j) => [0, 3].map(d => {
        const a = ((j + d) * 2 * M.PI) / 10 + 0.31;
        return [x + Math.cos(a) * 0.3, 2.24 + Math.sin(a) * 0.3];
      })),
      feet = Array.from({ length: 5 }, (_, j) => [[x - 0.3 + j * 0.15, 0.94], [x - 0.3 + j * 0.15, 1.88]]),
      hoops = Array.from({ length: 6 }, (_, j) => ring(x - 0.33 + j * 0.132, 1.02, 0.06, 10));
    w.put('metal', GRILLE, wire([...star, ...hoops, ring(x, 2.24, 0.4, 28)], { w: 0.014, d: 0.012, z: -0.12 }), wire([ring(x, 2.24, 0.31, 26), ...feet, [[x - 0.38, 0.94], [x + 0.38, 0.94]], [[x - 0.38, 1.42], [x + 0.38, 1.42]]], { w: 0.022, d: 0.02, z: -0.115 }));
  }
  w.put('paint', 0x2f3133, plate(door, -0.3, 0.05, { holes: near ? [ring(DOOR, 1.75, 0.62, 28).slice(0, -1), box(DOOR - 0.62, DOOR + 0.62, 0.25, 1.02)] : [] }));
  if (!near) return;
  w.glass(0x6c7674, M.face(box(DOOR - 0.7, DOOR + 0.7, 0.1, 2.5), { z: -0.29, blocks: 0 }));
  const star = Array.from({ length: 12 }, (_, j) => [0, 5].map(d => [DOOR + Math.cos(((j + d) * M.PI) / 6) * 0.61, 1.75 + Math.sin(((j + d) * M.PI) / 6) * 0.61]));
  w.put('metal', GRILLE, wire([...star, ...Array.from({ length: 9 }, (_, j) => [[DOOR - 0.6 + j * 0.15, 0.25], [DOOR - 0.6 + j * 0.15, 1.02]])], { w: 0.02, d: 0.015, z: -0.24 }));
}

/**
 * The upper storey on the passage and over the terrace: horseshoe arches with scallops in a carved frame, chains between them, a heavy cornice.
 * places: middles of the windows. right, left: ends of the wall. rail: whether they have balconies; without they are doors that reach down to the terrace.
 */
function upper(w, places, right, left, { frame, veil, rail }) {
  const { near } = w,
    foot = rail ? STRING + 0.02 : DECK,
    r = 0.76,
    y = 5.66,
    spring = 4.97,
    holes = places.map(x => box(x - 0.92, x + 0.92, foot, 6.7));
  w.add('pale', M.fine(M.face(box(left, right, rail ? STRING : DECK - 0.3, EAVES + 0.1), { z: 0, holes, blocks: 1 }), 2), holes.map(o => M.sides(o, 0, -0.5, { inside: true, blocks: 0 })));
  for (const x of places) {
    const arch = { x, y, r, rise: r, foot: spring, half: 0.64, n: 21, deep: 0.055, steps: near ? 4 : 2 };
    w.add('pale', plate(bitten(x - 0.92, x + 0.92, spring, 6.7, [scallops(arch)]), -0.4, 0.4));
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [x - 0.92, x - 0.68] : [x + 0.68, x + 0.92];
      w.add('pale', stone(a, b, foot, spring - 0.24, -0.4, 0, { bevel: 0 }), stone(s < 0 ? a : b - 0.32, s < 0 ? a + 0.32 : b, spring - 0.24, spring, -0.4, 0.035));
    }
    if (near) {
      w.add('braid', plate(box(x - 1.13, x - 1.03, foot, 7), 0, 0.02), plate(box(x + 1.03, x + 1.13, foot, 7), 0, 0.02), sideways(plate(box(x - 1.03, x + 1.03, 6.9, 7), 0, 0.02)));
      w.add('trim', M.moulding([[0, 0], [0.005, 0.045], [0.04, 0.055], [0.07, 0.02], [0.08, 0]], [[x - 1.03, foot], [x - 1.03, 6.9], [x + 1.03, 6.9], [x + 1.03, foot]], { on: 'wall', z: 0, blocks: 0 }));
      const rays = [-1, 1].flatMap(s => [0.62, 0.74, 0.86, 0.98].map(a => [[x + s * Math.sin(a) * 0.98, y + Math.cos(a) * 0.98], [x + s * Math.min(0.9, Math.sin(a) * 1.5), y + Math.min(0.98, Math.cos(a) * 1.5)]]));
      w.add('trim', wire([...rays, [[x - 0.8, 6.74], [x + 0.8, 6.74]]], { w: 0.03, d: 0.012, z: 0.012 }), M.moulding('roll', scallops({ ...arch, r: r + 0.1, rise: r + 0.1, half: 0.74, deep: 0.012, steps: 1 }), { on: 'wall', out: 0.02, h: 0.03, z: 0, blocks: 0, ends: false }));
    }
    casement(w, box(x - 0.9, x + 0.9, foot, 6.6), { z: -0.52, frame, posts: [x], rails: [spring + 0.1], curtain: rail ? [{ hex: veil, from: 0.1, to: 0.34 }, { hex: veil, from: 0.7, to: 0.9 }] : [], room: 1.4 });
  }
  if (rail) for (const x of places) railings(w).starred(x, 1.98, STRING + 0.03, 0.26, 3, false, true);
  painted(w, left, right, CHAINS.filter(v => v > (rail ? STRING : DECK)), () => places.map(x => [x - 1.16, x + 1.16]));
}

/** Cornice, parapet with its posts, and the private terraces behind it, parted by wooden screens. */
function roof(w) {
  const { near } = w,
    back = -DEEP,
    lid = 8,
    profile = [[0, 0], [0.05, 0], [0.07, 0.1], [0.14, 0.17], [0.16, 0.24], [0.34, 0.25], [0.34, 0.36], [0.38, 0.37], [0.38, 0.44], [0.42, 0.45], [0.42, 0.52], [0.46, 0.6], [0.55, 0.74], [0.57, 0.88], [0.61, 0.89], [0.61, 1], [0, 1]];
  w.add('trim', M.moulding(profile, [[LEFT, back], [LEFT, 0], [RIGHT, 0]], { y: EAVES, blocks: 0 }));
  w.add('trim', stone(LEFT - 0.42, RIGHT, 8.35, 8.72, 0.12, 0.42), stone(LEFT - 0.46, RIGHT, 8.72, 8.8, 0.06, 0.48), stone(LEFT - 0.42, LEFT - 0.12, 8.35, 8.72, back, 0.12), stone(LEFT - 0.48, LEFT - 0.06, 8.72, 8.8, back, 0.06), [LEFT - 0.16, -33.64, -30.24].map(x => [stone(x - 0.3, x + 0.3, 8.35, 8.86, 0.04, 0.48), stone(x - 0.35, x + 0.35, 8.86, 8.95, 0, 0.53)]));
  w.add('trim', M.surface([[[RIGHT, 8.35, back], [RIGHT, 8.35, 0.2]], [[LEFT, 8.35, back], [LEFT, 8.35, 0.2]]], { blocks: 0, flip: true }));
  w.put('timber', 0x7a5c49, M.put(M.face([[LEFT, 0], [-29.5, 0], [-29.5, -back], [LEFT, -back]], { blocks: 0 }), { rot: [-M.PI / 2, 0, 0], at: [0, lid, 0] }));
  w.add('back', M.surface([[[-29.5, FOOT, back], [LEFT, FOOT, back]], [[-29.5, 8.75, back], [LEFT, 8.75, back]]], { blocks: 0 }));
  for (const z of [-3.1, -6.2, -9.3]) w.put('timber', 0x63493a, stone(LEFT + 0.4, -29.5, lid, lid + 1.5, z - 0.04, z + 0.04, { bevel: 0 }));
  if (near) w.put('metal', GRILLE, M.rod([[LEFT - 0.27, 9.12, back], [LEFT - 0.27, 9.12, 0.27], [RIGHT, 9.12, 0.27]], 0.016, { n: 4 }));
}

/** The entrance of Hotel Praktik Èssens: doubled pilasters, a frieze with a procession in relief, a pierced balustrade, black glass doors with the name on a bar, a square sign and two olive trees in clay pots. */
function entrance(w, k) {
  const { near } = w,
    z = 0.3,
    a = LEFT,
    b = END + 0.13,
    c = (a + b) / 2,
    head = 2.65,
    half = 0.95;
  w.add('trim', M.face(box(END, LEFT, FOOT, DECK), { z: 0, holes: [box(c - half, c + half, FOOT + 0.01, head)], blocks: 0 }), M.sides(box(c - half, c + half, FOOT + 0.01, head), z, -0.4, { inside: true, blocks: 0 }));
  for (const s of [-1, 1]) {
    const e = s < 0 ? b : a,
      inner = c + s * half;
    w.add('trim', stone(Math.min(e, inner), Math.max(e, inner), FOOT, 0.9, 0, z + 0.06), stone(Math.min(e, inner), Math.max(e, inner), 0.9, head + 0.02, 0, z - 0.1, { bevel: 0 }));
    for (const d of [0.23, 0.74]) {
      const x = c + s * (half + d);
      w.add('trim', stone(x - 0.2, x + 0.2, 1.1, 2.34, z - 0.1, z + 0.02), stone(x - 0.24, x + 0.24, 0.9, 1, z - 0.1, z + 0.07, { bevel: 0.03 }), stone(x - 0.22, x + 0.22, 1, 1.1, z - 0.1, z + 0.05, { bevel: 0.03 }));
      w.add('trim', stone(x - 0.2, x + 0.2, 2.34, 2.56, z - 0.1, z + 0.05), stone(x - 0.25, x + 0.25, 2.56, head, z - 0.1, z + 0.1));
      if (near) w.add('trim', [-1, 1].map(q => M.put(M.volute(0.085, 0.05, { turns: 1.5, n: 14 }), { at: [x + q * 0.17, 2.47, z + 0.05] })), wire([bow({ x, y: 2.5, r: 0.13, n: 8 }).map(([u, v]) => [u, 4.94 - v])], { w: 0.035, d: 0.03, z: z + 0.06 }));
    }
  }
  w.add('trim', stone(b, a, head, 3.42, 0, z), stone(b - 0.1, a + 0.1, 3.42, 3.5, 0, z + 0.1), stone(b - 0.16, a + 0.16, 3.5, 3.62, 0, z + 0.18), stone(b, a, 3.62, 3.68, z - 0.24, z, { bevel: 0 }), stone(b, a, 3.98, 4.08, z - 0.26, z + 0.03));
  for (const x of [b + 0.22, a - 0.22]) w.add('trim', stone(x - 0.24, x + 0.24, 3.62, 4.14, z - 0.32, z + 0.06), stone(x - 0.28, x + 0.28, 4.14, 4.22, z - 0.36, z + 0.1));
  const stars = Array.from({ length: 13 }, (_, i) => b + 0.62 + ((a - b - 1.24) * i) / 12);
  w.add('trim', plate(box(b + 0.46, a - 0.46, 3.68, 3.98), z - 0.16, 0.08, { holes: near ? stars.map(x => Array.from({ length: 16 }, (_, j) => [x + Math.cos((j * M.PI) / 8) * (j % 2 ? 0.055 : 0.095), 3.83 + Math.sin((j * M.PI) / 8) * (j % 2 ? 0.055 : 0.095)])) : [], back: true }));
  if (near) procession(w, k, b + 0.12, a - 0.12, head + 0.04, z);
  sign(w, k);

  w.put('room', 0x6e6152, M.surface([[[c - 1.6, -0.3, -4.6], [c + 1.6, -0.3, -4.6]], [[c - 1.6, 3, -4.6], [c + 1.6, 3, -4.6]]], { blocks: 0 }));
  w.put('paint', BLACK, stone(c - half, c + half, 1.72, 1.98, -0.3, -0.08));
  if (!near) return;
  w.put('room', 0x7d6f5e, M.surface([[[c - 1.6, -0.3, -0.4], [c - 1.6, -0.3, -4.6]], [[c - 1.6, 3, -0.4], [c - 1.6, 3, -4.6]]], { blocks: 0 }), M.surface([[[c + 1.6, -0.3, -4.6], [c + 1.6, -0.3, -0.4]], [[c + 1.6, 3, -4.6], [c + 1.6, 3, -0.4]]], { blocks: 0 }));
  w.put('room', 0x3f3a34, M.put(M.face(box(c - 1.6, c + 1.6, 0.4, 4.6), { blocks: 0 }), { rot: [-M.PI / 2, 0, 0], at: [0, -0.22, 0] }));
  w.put('room', 0x8f836f, M.put(M.face(box(c - 1.6, c + 1.6, 0.4, 4.6), { blocks: 0 }), { rot: [M.PI / 2, 0, 0], at: [0, 2.9, -5] }));
  w.put('signal', 0xffdfb0, ...[-0.8, 0, 0.8].map(d => stone(c + d - 0.02, c + d + 0.02, 2.84, 2.88, -4.2, -0.8, { bevel: 0 })));
  w.put('room', 0x4a2c1c, stone(c - 1, c + 0.7, -0.22, 0.85, -4, -3.4, { bevel: 0.05 }), stone(c + 1.3, c + 1.58, 0.3, 2.2, -3.6, -1.2, { bevel: 0 }));
  w.put('room', 0xa99a86, stone(c + 1.32, c + 1.5, 1.02, 1.06, -3.6, -1.15, { bevel: 0 }), stone(c + 1.32, c + 1.5, 1.6, 1.64, -3.6, -1.15, { bevel: 0 }));
  w.put('paint', BLACK, wire([[[c - half + 0.03, -0.25], [c - half + 0.03, head - 0.03], [c + half - 0.03, head - 0.03], [c + half - 0.03, -0.25]]], { w: 0.06, d: 0.05, z: -0.28 }), stone(c + 0.02, c + 0.08, -0.25, 1.72, -0.34, -0.28, { bevel: 0 }));
  w.glass(0x9aa3a0, M.face(box(c - half, c + half, 1.98, head), { z: -0.27, blocks: 0 }), M.face(box(c + 0.05, c + half, -0.25, 1.72), { z: -0.31, blocks: 0 }));
  const name = letters(k, 'PRAKTIK', { h: 0.105, d: 0.012, hex: 0xf4efe4, weight: 700, track: 0.04, align: 0 }),
    more = letters(k, 'èssens:', { h: 0.115, d: 0.012, hex: 0xf4efe4, weight: 700, font: "Didot, 'Bodoni 72', 'Playfair Display', Georgia, serif", align: 0 }),
    from = c - (name.width + 0.05 + more.width) / 2;
  w.put('signal', 0xf4efe4, M.put(name.shapes, { at: [from, 1.795, -0.075] }), M.put(more.shapes, { at: [from + name.width + 0.05, 1.795, -0.075] }));
  w.add('trim', stone(c - half, c + half, -0.6, -0.2, -0.4, z + 0.1, { bevel: 0 }));
  w.put('matte', 0x6a675f, ...[0, 1, 2, 3].map(i => stone(c - half + 0.1, c + half - 0.1, -0.2, -0.19, -0.2 + i * 0.13, -0.14 + i * 0.13, { bevel: 0 })));
  for (const [i, x] of [c - half - 0.42, c + half + 0.3].entries()) olive(w, k, x, z + 0.55, i);
}

/** An olive tree in a clay pot. */
function olive(w, k, x, z, seed) {
  const y = -0.22;
  w.put('matte', CLAY, M.put(M.turned([[0, 0], [0.21, 0], [0.3, 0.46], [0.33, 0.47], [0.33, 0.54], [0.28, 0.54], [0.27, 0.46], [0, 0.46]], { n: 18 }), { at: [x, y, z] }));
  w.put('timber', 0x8b8070, M.rod([[x, y + 0.4, z], [x + 0.03, y + 0.8, z + 0.02], [x - 0.02, y + 1.2, z], [x + 0.05, y + 1.55, z]], 0.026, { n: 6 }), ...[[-0.22, 1.85, 0.1], [0.25, 1.95, -0.08], [0.03, 2.1, 0.14]].map(([dx, dy, dz]) => M.rod([[x, y + 1.25, z], [x + dx * 0.6, y + dy - 0.25, z + dz * 0.6], [x + dx, y + dy, z + dz]], 0.012, { n: 4 })));
  for (const [i, [dx, dy, r]] of [[-0.2, 1.75, 0.27], [0.22, 1.85, 0.28], [0, 2.05, 0.3]].entries()) w.set('leaf', foliage(k, 420, [x + dx - r, x + dx + r, y + dy - r, y + dy + r, z - r, z + r], { size: 0.055, wide: 0.4, sides: 1, rise: i > 0, colors: OLIVE, seed: seed * 7 + i + 2 }));
}

/** The dark square sign that stands out from the wall, with the name in four lines on both faces. */
function sign(w, k) {
  const x = LEFT + 0.42,
    [y0, y1] = [2.5, 3.34],
    [z0, z1] = [0.14, 0.88];
  w.put('paint', BLACK, stone(x - 0.05, x + 0.05, y0, y1, z0, z1));
  w.put('metal', BLACK, stone(x - 0.02, x + 0.02, 2.7, 2.74, 0, z0, { bevel: 0 }), stone(x - 0.02, x + 0.02, 3.1, 3.14, 0, z0, { bevel: 0 }));
  if (!w.near) return;
  const serif = "Didot, 'Bodoni 72', 'Playfair Display', Georgia, serif",
    lines = [['PRA', 3.1, 0.125, undefined, 800], ['KTIK', 2.95, 0.115, undefined, 800], ['èss', 2.815, 0.115, serif, 700], ['ens:', 2.69, 0.115, serif, 700], ['BOUTIQUE HOTEL', 2.57, 0.035, undefined, 500]];
  for (const s of [-1, 1])
    for (const [text, y, h, font, weight] of lines) {
      const { shapes } = letters(k, text, { h, d: 0.008, hex: 0xf4efe4, weight, ...(font && { font }), track: 0.02 });
      w.put('signal', 0xf1ebdf, M.put(shapes, { rot: [0, (s * M.PI) / 2, 0], at: [x + s * 0.052, y, (z0 + z1) / 2] }));
    }
}

/** Seventeen standing people in long folds, between a and b on the plane z. */
function procession(w, k, a, b, y, z) {
  const n = 17,
    step = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const x = a + (i + 0.5) * step,
      lean = (k.hash(i, 3) - 0.5) * 0.16,
      turn = (k.hash(i, 5) - 0.5) * 0.9,
      body = M.turned([[0.085, 0], [0.095, 0.05], [0.07, 0.26], [0.078, 0.4], [0.088, 0.5], [0.05, 0.56], [0.026, 0.58]], { n: 9 }),
      headShape = M.turned([[0, 0], [0.036, 0.03], [0.04, 0.06], [0.03, 0.095], [0, 0.11]], { n: 8 });
    w.add('trim', M.put([body, M.put(headShape, { at: [0, 0.58, 0.01] })], { scale: [1, 1, 0.7], rot: [0, turn, lean], at: [x, y, z + 0.01] }));
    const folds = [-0.045, -0.015, 0.02, 0.05].map(d => [[x + d - lean * 0.1, y + 0.02], [x + d * 0.7 - lean * 0.25, y + 0.28], [x + d * 0.9 + 0.03 * Math.sin(i * 2.1) - lean * 0.45, y + 0.46]]);
    w.add('trim', wire(folds, { w: 0.012, d: 0.012, z: z + 0.07 }));
    if (i % 3) w.add('trim', M.rod([[x + 0.06, y + 0.5, z + 0.03], [x + 0.1, y + 0.38, z + 0.075], [x + 0.02 + 0.08 * k.hash(i, 9), y + 0.36 + 0.14 * k.hash(i, 8), z + 0.09]], 0.018, { n: 5 }));
  }
}

/** The terrace of the guests over the entrance: planks, an iron fence with spikes, box trees, a striped couch, a table, and bulbs across the passage. */
function terrace(w, k) {
  const { near } = w,
    back = -DEEP;
  w.put('timber', 0x8a6f5d, M.put(M.face([[END, 0], [LEFT, 0], [LEFT, -back], [END, -back]], { blocks: 0 }), { rot: [-M.PI / 2, 0, 0], at: [0, DECK, 0] }));
  w.add('pale', M.surface([[[END, FOOT, back], [END, FOOT, 0]], [[END, DECK + 0.2, back], [END, DECK + 0.2, 0]]], { blocks: 0 }), M.surface([[[LEFT, FOOT, back], [END, FOOT, back]], [[LEFT, DECK + 2.2, back], [END, DECK + 2.2, back]]], { blocks: 0 }));
  if (!near) return;
  w.put('metal', 0x2c2a29, M.put(M.grille({ w: DEEP - 0.6, h: 1.35, gap: 0.17, r: 0.01, scrolls: false }), { rot: [0, -M.PI / 2, 0], at: [END + 0.08, DECK + 0.1, back / 2] }));
  for (const [x0, x1, z0, z1] of [[-40.1, -39.2, -5.6, -3.4], [-41.2, -38, -11.8, -10.9]]) {
    w.put('timber', 0x6b4a39, stone(x0, x1, DECK, DECK + 0.3, z0, z1, { bevel: 0 }));
    w.put('cloth', 0xe9e4d8, stone(x0, x1, DECK + 0.3, DECK + 0.45, z0, z1, { bevel: 0.03 }));
    for (let z = z0 + 0.03; z < z1 - 0.1; z += 0.2) w.put('cloth', 0x2f3032, stone(x0 - 0.003, x1 + 0.003, DECK + 0.31, DECK + 0.455, z, z + 0.1, { bevel: 0 }));
  }
  w.put('cloth', 0x1f8f83, ...[-40.7, -40.1, -38.9].map(x => M.put(M.block(0.42, 0.42, 0.13, { bevel: 0.05 }), { rot: [0.35, 0, 0.1], at: [x, DECK + 0.45, -11.6] })));
  w.put('paint', 0x8e969a, stone(-40.3, -39.4, DECK + 0.7, DECK + 0.73, -2.4, -1), ...[[-40.2, -2.3], [-39.5, -2.3], [-40.2, -1.1], [-39.5, -1.1]].map(([x, z]) => stone(x - 0.02, x + 0.02, DECK, DECK + 0.7, z - 0.02, z + 0.02, { bevel: 0 })));
  for (const [x, z, h, i] of [[-41.2, -0.8, 1.15, 0], [-41.2, -3.6, 0.9, 1], [-41.25, -7.2, 1.2, 2], [-38, -3.8, 1.05, 3], [-38, -7.4, 1.1, 4]]) {
    w.put('matte', CLAY, M.put(M.turned([[0.2, 0], [0.28, 0.42], [0.3, 0.44], [0.25, 0.44]], { n: 12 }), { at: [x, DECK, z] }));
    w.set('leaf', foliage(k, 300, [x - 0.38, x + 0.38, DECK + 0.4, DECK + 0.4 + h, z - 0.38, z + 0.38], { size: 0.07, wide: 0.7, rise: true, sides: 1, colors: [0x3c5a34, 0x4c6d40, 0x2f4a2a], seed: i + 21 }));
  }
  const cable = [],
    lamps = [];
  for (let i = 0; i < 5; i++) {
    const x = END + 0.4 + i * 1.7,
      from = i < 3 ? [x, DECK + 1.9, -0.6] : [x, 8.2, 0.1],
      to = [x - 0.8, 5.1, 3.9],
      line = Array.from({ length: 9 }, (_, j) => {
        const t = j / 8;
        return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 0.45 * Math.sin(t * M.PI), from[2] + (to[2] - from[2]) * t];
      });
    cable.push(M.rod(line, 0.008, { n: 3 }));
    for (const [px, py, pz] of line.slice(1, -1)) lamps.push(M.put(M.turned([[0, -0.07], [0.03, -0.03], [0.018, 0.02], [0, 0.03]], { n: 6 }), { at: [px, py - 0.03, pz] }));
  }
  w.put('matte', BLACK, cable);
  w.put('signal', 0xffd9a0, lamps);
}
