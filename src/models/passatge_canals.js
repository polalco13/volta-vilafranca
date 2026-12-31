import * as M from '../monument.js';
import { front } from '../passeig/frame.js';
import { house } from '../passeig/house.js';
import { acanthus, basket, box, closed, plate, ring, stone, wire } from '../passeig/parts.js';

const SITE = front('even', 85.61, 89.7),
  H = SITE.width / 2,
  /** The front of El Nacional closes the passage: its distance from the street, the middle of its door and the ground before it. */
  END = { z: -50, x: -1.6, y: -0.4 };

/** The low house behind no. 26, on the left of the passage. */
const REAR = [[-15.05, -29.7], [-3.55, -30.04], [-4.05, -39.5], [-16.05, -39.3]];

export const meta = {
  id: 'passatge_canals',
  name: 'Passatge de Maria Canals',
  about: 'The gate of the passage between nos. 24 and 26, with the bulbs above it and the front of El Nacional at its end.',
  kind: 'landmark',
  album: false,
  footing: false,
  reach: 60,
  at: SITE.at,
  covers: [REAR.map(([x, z]) => SITE.plan(x, z))],
  solid: [REAR.map(([x, z]) => SITE.plan(x, z))],
};

const STONES = {
    grey: ['render', { color: 0xa39c8e, color2: 0x8c8577, dirt: 0.4, far: { color: 0x999283 } }],
    stucco: ['render', { color: 0xca8470, color2: 0xb56e5b, dirt: 0.3, far: { color: 0xbf7a66 } }],
  },
  STEEL = 0x34373a,
  PLATE = 0x7d8388,
  CREAM = 0xf2dcb6,
  IRON = 0x3b3833;

const put3 = (g, x, y, z) => M.put(g, { at: [x, y, z] });

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, STONES);
  gate(h);
  bulbs(h, k);
  cross(h);
  nacional(h, k);
  rear(h);
  return h.done();
}

/** The letters of the sign, drawn from photographs: capitals one unit high with heavy and light strokes. Each has its width and its outlines, holes after the outer one. */
const oval = (cx, rx, ry, a0 = 0, a1 = M.TAU, n = 26) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + ((a1 - a0) * i) / n;
  return [cx + Math.cos(a) * rx, 0.5 + Math.sin(a) * ry];
});
const GLYPHS = {
  E: { w: 0.52, shapes: [[[[0, 0], [0.52, 0], [0.5, 0.13], [0.24, 0.13], [0.24, 0.46], [0.42, 0.46], [0.42, 0.57], [0.24, 0.57], [0.24, 0.87], [0.48, 0.87], [0.5, 1], [0, 1]]]] },
  L: { w: 0.5, shapes: [[[[0, 0], [0.5, 0], [0.48, 0.13], [0.24, 0.13], [0.24, 1], [0, 1]]]] },
  N: { w: 0.86, shapes: [[[[0.14, 0], [0.22, 0], [0.22, 0.72], [0.66, 0], [0.86, 0], [0.86, 1], [0.78, 1], [0.78, 0.3], [0.36, 1], [0, 1], [0.05, 0.92], [0.14, 0.86]]]] },
  A: { w: 0.86, shapes: [[[[0, 0], [0.09, 0], [0.17, 0.2], [0.52, 0.2], [0.58, 0], [0.86, 0], [0.5, 1], [0.34, 1], [0.22, 0.72]], [[0.21, 0.29], [0.34, 0.68], [0.49, 0.29]]]] },
  C: { w: 0.74, shapes: [[[...oval(0.48, 0.48, 0.52, 0.72, M.TAU - 0.72), ...oval(0.52, 0.28, 0.38, 0.8, M.TAU - 0.8).reverse()]]] },
  I: { w: 0.24, shapes: [[[[0, 0], [0.24, 0], [0.24, 1], [0, 1]]]] },
  O: { w: 0.98, shapes: [[oval(0.49, 0.49, 0.52).slice(0, -1), oval(0.49, 0.24, 0.41).slice(0, -1)]] },
};
/** One line of these letters, tall high, its left lower corner at 0, 0; solid shapes d deep with their face at z = 0. */
function sign(text, tall, d, track = 0.17) {
  const shapes = [];
  let at = 0;
  for (const c of text) {
    const g = GLYPHS[c];
    if (!g) {
      at += 0.34;
      continue;
    }
    for (const [outer, ...holes] of g.shapes) {
      const place = P => P.map(([x, y]) => [(x + at) * tall, y * tall]);
      shapes.push(M.slab(place(outer), d, { blocks: 0, back: true, holes: holes.map(place) }));
    }
    at += g.w + track;
  }
  return { shapes, width: (at - track) * tall };
}

/** Two posts of forged bars that open like a lyre under a lattice beam, the name standing on it, and the old iron leaves folded back against the walls. */
function gate(h) {
  const { near } = h,
    low = 4.42,
    top = 4.7,
    z = 0.05;
  const beam = [stone(-H, H, low, low + 0.05, z - 0.09, z, { bevel: 0 }), stone(-H, H, top - 0.06, top, z - 0.12, z + 0.02, { bevel: 0 })];
  h.put('paint', STEEL, beam);
  if (near) {
    const n = 19,
      step = (H * 2) / n;
    h.put('paint', STEEL, Array.from({ length: n }, (_, i) => [0, 1].map(q => M.rod([[-H + (i + q) * step, low + 0.05, z - 0.045], [-H + (i + 0.5) * step, (low + top) / 2 + 0.005, z - 0.03 + q * 0.03 - 0.015], [-H + (i + 1 - q) * step, top - 0.06, z - 0.045]], 0.011, { n: 4 }))));
    h.put('paint', STEEL, Array.from({ length: n }, (_, i) => put3(M.turned([[0, -0.028], [0.026, 0], [0, 0.028]], { n: 6 }), -H + (i + 0.5) * step, (low + top) / 2, z - 0.045)));
  } else h.put('paint', STEEL, stone(-H, H, low + 0.1, low + 0.16, z - 0.06, z - 0.02, { bevel: 0 }));
  for (const s of [-1, 1]) {
    const x = s * (H - 0.44);
    h.put('paint', PLATE, stone(x - 0.44, x + 0.44, top - 0.075, top + 0.012, z + 0.02, z + 0.035, { bevel: 0 }));
    const p = s * (H - 0.13);
    h.put('paint', STEEL, ...[-0.075, 0, 0.075].map(d => stone(p + d - 0.017, p + d + 0.017, -0.3, 3.45, z - 0.06, z - 0.02, { bevel: 0 })), stone(p - 0.12, p + 0.12, low - 0.06, top, z - 0.13, z + 0.03, { bevel: 0.01 }));
    if (near) for (const q of [-1, 1]) h.put('paint', STEEL, M.rod([[p + q * 0.04, 3.42, z - 0.04], [p + q * 0.045, 3.62, z - 0.04], [p + q * 0.125, 3.86, z - 0.04], [p + q * 0.115, 4.05, z - 0.04], [p + q * 0.05, 4.24, z - 0.04], [p + q * 0.035, low, z - 0.04]], 0.02, { n: 5 }));
    if (near) h.put('paint', STEEL, put3(M.turned([[0.02, 0], [0.045, 0.12], [0.03, 0.2], [0, 0.5]], { n: 6 }), p, 3.45, z - 0.04), stone(p - 0.11, p + 0.11, 3.36, 3.42, z - 0.09, z + 0.01, { bevel: 0.01 }));
    leafOf(h, s);
  }
  const { shapes, width } = sign('EL NACIONAL', 0.345, 0.11),
    x = -H + 0.13;
  const scale = (H * 2 - 0.3) / width,
    fit = g => M.put(g, { scale: [scale, 1, 1], at: [x, top + 0.012, z + 0.02] });
  h.put('matte', 0x8f7a62, shapes.map(fit));
  h.put('glow', CREAM, sign('EL NACIONAL', 0.345, 0.004).shapes.map(g => M.put(fit(g), { at: [0, 0, 0.008] })));
  h.put('paint', STEEL, ...Array.from({ length: near ? 9 : 0 }, (_, i) => stone(-H + 0.4 + i * 0.42, -H + 0.42 + i * 0.42, top, top + 0.3, z - 0.1, z - 0.085, { bevel: 0 })));
}

/** One leaf of the old gate, open against its wall: bars with spearheads, two bands of scrolls and a crest. */
function leafOf(h, s) {
  const wide = 1.75,
    tall = 3.1,
    turn = g => [g].flat(9).map(q => M.put(q, { rot: [0, (-s * M.PI) / 2, 0], at: [s * (H - 0.09), 0, -0.25] })),
    from = s > 0 ? -wide : 0,
    lines = [];
  const n = h.near ? 13 : 6;
  for (let i = 0; i <= n; i++) lines.push([[from + (wide * i) / n, 0.08], [from + (wide * i) / n, tall - 0.25 + 0.3 * Math.sin((i / n) * M.PI)]]);
  for (const y of [0.1, 0.95, 1.2, 2.35, 2.62]) lines.push([[from, y], [from + wide, y]]);
  h.put('metal', IRON, turn(wire(lines, { w: h.near ? 0.022 : 0.045, d: 0.02 })));
  if (!h.near) return;
  for (let i = 0; i < 6; i++) for (const [y, r] of [[1.075, 0.11], [2.485, 0.12]]) h.put('metal', IRON, turn(put3(M.volute(r, 0.02, { turns: 1.6, n: 16, side: i % 2 ? 1 : -1 }), from + (i + 0.5) * (wide / 6), y, 0.01)));
  for (let i = 1; i < n; i++) h.put('metal', IRON, turn(put3(M.turned([[0.012, 0], [0.034, 0.05], [0.02, 0.1], [0, 0.2]], { n: 4 }), from + (wide * i) / n, tall - 0.25 + 0.3 * Math.sin((i / n) * M.PI), 0)));
}

/** Strings of bulbs that run from the beam into the passage. */
function bulbs(h, k) {
  const strings = h.near ? 10 : 3,
    long = 15,
    cable = [],
    lamps = [];
  for (let i = 0; i < strings; i++) {
    const x = -H + 0.25 + (i * (H * 2 - 0.5)) / (strings - 1),
      n = h.near ? 26 : 9,
      at = t => [x - t * long * 0.049 + 0.12 * Math.sin(i * 2.3) * t, 4.4 - 0.75 * Math.sin(t * M.PI) * (0.75 + 0.25 * k.hash(i, 3)) + 0.5 * t, -t * long];
    if (h.near) cable.push(M.rod(Array.from({ length: 13 }, (_, j) => at(j / 12)), 0.006, { n: 3 }));
    for (let j = 0; j < n; j++) {
      const p = at((j + 0.35 + 0.3 * k.hash(j, i)) / n);
      lamps.push(put3(M.turned([[0, -0.042], [0.03, -0.012], [0, 0.03]], { n: 4 }), p[0], p[1] - 0.03, p[2]));
    }
  }
  h.put('paint', 0x1c1b1a, cable);
  h.put('signal', 0xffc873, lamps);
}

/** The green cross of the chemist's, a screen on both faces of a flat box that hangs from the left post. */
function cross(h) {
  const a = 0.4,
    b = 0.13,
    arm = 0.27,
    P = [[-b, b], [-arm, a], [arm, a], [b, b], [a, arm], [a, -arm], [b, -b], [arm, -a], [-arm, -a], [-b, -b], [-a, -arm], [-a, arm]].reverse(),
    set = g => M.put(g, { rot: [0, -0.35, 0], at: [-H + 0.52, 3.95, 0.16] });
  h.put('paint', 0xb9bfc2, set(put3(M.slab(P, 0.16, { blocks: 0, back: true }), 0, 0, 0.08)));
  const lit = P.map(([x, y]) => [x * 0.88, y * 0.88]);
  h.put('signal', 0x1c9a4a, set(M.face(lit, { z: 0.086, blocks: 0 })));
  if (h.near) h.put('matte', 0x0f1512, set(wire(Array.from({ length: 9 }, (_, i) => [[-0.36, -0.32 + i * 0.08], [0.36, -0.32 + i * 0.08]]).map(([p, q]) => (Math.abs(p[1]) > 0.14 ? [[-0.24, p[1]], [0.24, q[1]]] : [p, q])), { w: 0.018, d: 0.001, z: 0.089 })));
  h.put('paint', STEEL, M.rod([[-H + 0.14, 4.25, 0.03], [-H + 0.4, 4.18, 0.12]], 0.016, { n: 5 }), M.rod([[-H + 0.14, 3.7, 0.03], [-H + 0.4, 3.72, 0.12]], 0.016, { n: 5 }));
}

/** The front of El Nacional: pink stucco between grooved strips of grey, a frieze on brackets, a curved gable with a coat of arms, a wide arched door of steel and glass. */
function nacional(h, k) {
  const { near } = h,
    set = g => [g].flat(9).map(q => M.put(q, { at: [END.x, END.y, END.z] })),
    grey = (...g) => h.add('grey', set(g)),
    iron = (hex, ...g) => h.put('paint', hex, set(g)),
    half = 5.2,
    base = 1.35,
    eaves = 7.4,
    top = 8.65,
    door = basket({ y: 4.55, half: 1.3, rise: 0.72, foot: 0, n: 18 });
  h.add('stucco', set(M.fine(M.face([[-half, 0], ...door, [half, 0], [half, eaves], [-half, eaves]], { z: 0, blocks: 0 }), 2.5)));
  grey(M.sides(closed(door), 0, -0.45, { inside: true, blocks: 0 }), M.moulding([[0, 0], [0, 0.07], [0.12, 0.08], [0.15, 0.04], [0.22, 0.05], [0.42, 0.1], [0.46, 0.12], [0.5, 0]], door, { on: 'wall', z: 0, blocks: 0, ends: false }));
  for (const s of [-1, 1]) {
    const x = s * 2.62;
    grey(plate(box(x - 0.43, x + 0.43, 0, eaves), 0, 0.12), plate(box(x - 0.5, x + 0.5, 0, base), 0, 0.18), plate(s < 0 ? box(-half, x - 0.43, 0, base) : box(x + 0.43, half, 0, base), 0, 0.09), plate(s < 0 ? box(x + 0.43, -1.3, 0, base) : box(1.3, x - 0.43, 0, base), 0, 0.09));
    if (near) h.put('plain', 0x5f594d, set(wire(Array.from({ length: 12 }, (_, i) => [[x - 0.43, base + 0.25 + i * 0.47], [x + 0.43, base + 0.25 + i * 0.47]]), { w: 0.03, d: 0.002, z: 0.124 })));
    lanterns(h, set, x);
  }
  grey(M.put(M.moulding([[0, 0], [0.05, 0.02], [0.07, 0.08], [0.14, 0.12], [0.14, 0.2], [0, 0.22]], [[-half, 0.05], [half, 0.05]], { y: eaves, blocks: 0 }), {}), M.face(box(-half, half, eaves + 0.2, top), { z: 0.02, blocks: 0 }));
  const cornice = [[0, 0], [0.32, 0.02], [0.36, 0.1], [0.44, 0.14], [0.5, 0.24], [0.56, 0.3], [0.56, 0.4], [0, 0.44]];
  grey(M.moulding(cornice, [[-half, 0.02], [half, 0.02]], { y: top, blocks: 0 }));
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.94;
    grey(M.put(M.corbel(0.26, 0.85, 0.3, { scroll: true, simple: !near }), { at: [x, top - 0.85, 0.02] }));
    if (!near || i === 5) continue;
    grey(...[-0.17, 0.17].map(d => M.put(acanthus(0.24, 0.42, { teeth: 3 }), { at: [x + 0.47 + d, eaves + 0.34, 0.03] })), ...[-0.2, 0, 0.2].map(d => put3(M.rosette(0.1, { petals: 5 }), x + 0.47 + d, eaves + 0.36, 0.03)));
  }
  const gable = Array.from({ length: 15 }, (_, i) => {
      const t = i / 14;
      return [-2.9 + 5.8 * t, top + 1.28 + 0.62 * Math.sin(t * M.PI) ** 1.15];
    }),
    attic = [[-2.9, top + 0.44], [2.9, top + 0.44], ...gable.slice().reverse()];
  h.add('stucco', set(plate(attic, -0.25, 0.25)));
  grey(M.moulding([[0, 0], [0.04, 0.04], [0.08, 0.14], [0.16, 0.2], [0.2, 0.2], [0.2, -0.3], [0, -0.3]], gable, { on: 'wall', z: 0, blocks: 0, ends: true }), plate(box(-2.9, 2.9, top + 0.44, top + 0.72), 0, 0.05), ...[-1, 1].map(s => plate(box(s * 2.62 - 0.45, s * 2.62 + 0.45, top + 0.44, top + 1.28), 0, 0.08)), ...[-1, 1].map(s => stone(s < 0 ? -half : 2.9, s < 0 ? -2.9 : half, top + 0.44, top + 1.05, -0.3, -0.05, { bevel: 0 })));
  arms(set, h);
  const { shapes, width } = sign('EL NACIONAL', 0.42, 0.05);
  h.put('gold', 0xbfa06a, set(shapes.map(g => put3(g, -width / 2, 6.36, 0.05))));

  const z = -0.38,
    bars = [];
  h.put('matte', 0x15130f, set(M.face(closed(door), { z: z - 0.9, blocks: 0 })));
  h.glass(0x8fa3a6, set(M.face(closed(door), { z: z - 0.02, blocks: 0 })));
  for (let i = -3; i <= 3; i++) bars.push([[i * 0.37, 2.55], [i * 0.37, 4.55 + 0.7 * Math.sqrt(1 - (i / 3.6) ** 2)]]);
  for (const y of [2.55, 3.05, 3.55, 4.05, 4.55]) bars.push([[-1.28, y], [1.28, y]]);
  iron(0x222425, wire(bars, { w: 0.05, d: 0.05, z }), stone(-1.3, 1.3, 2.42, 2.6, z - 0.06, z + 0.04, { bevel: 0 }), ...[-1.27, 0, 1.27].map(x => stone(x - 0.035, x + 0.035, 0, 2.45, z - 0.05, z + 0.03, { bevel: 0 })));
  for (let i = 0; i < (near ? 14 : 4); i++) h.put('signal', [0xffc36b, 0xffe2a8, 0xf0a04a][i % 3], set(put3(M.turned([[0, -0.05], [0.06, 0], [0, 0.05]], { n: 5 }), -1.05 + 2.1 * k.hash(i, 5), 2.8 + 1.9 * k.hash(i, 6), z - 0.7)));
  const canopy = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return [-1.95 + 3.9 * t, 4.72 + 0.86 * Math.sin(t * M.PI)];
  });
  h.glass(0xa9b6b2, set(M.surface([canopy.map(([x, y]) => [x, y - 0.12, 0.95]), canopy.map(([x, y]) => [x, y + 0.08, 0.1])], { blocks: 0 })));
  iron(IRON, ...canopy.map(([x, y]) => M.rod([[x, y - 0.13, 0.96], [x, y + 0.07, 0.1]], 0.016, { n: 4 })), M.rod(canopy.map(([x, y]) => [x, y - 0.13, 0.96]), 0.022, { n: 4 }));
  if (near) for (const s of [-1, 1]) iron(IRON, M.rod([[s * 1.95, 4.6, 0.95], [s * 1.98, 4.2, 0.5], [s * 1.95, 3.3, 0.12], [s * 1.95, 2.9, 0.1]], 0.018, { n: 4 }), M.put(M.volute(0.2, 0.02, { turns: 1.6, n: 18 }), { rot: [0, M.PI / 2, 0], at: [s * 1.95, 4.25, 0.32] }));
  greenery(h, set, k);
}

/** Three round lanterns under each other on a grooved strip. */
function lanterns(h, set, x) {
  for (let i = 0; i < 3; i++) h.put('glow', 0xf3b9a4, set(put3(M.turned([[0.03, -0.17], [0.13, -0.11], [0.17, 0], [0.13, 0.11], [0.05, 0.16]], { n: h.near ? 12 : 6 }), x, 3.95 - i * 0.52, 0.32)));
  if (h.near) h.put('metal', IRON, set([M.rod([[x, 4.7, 0.14], [x, 4.45, 0.3], [x, 2.75, 0.32]], 0.014, { n: 4 }), ...[0, 1, 2].map(i => put3(M.turned([[0.02, 0.19], [0.08, 0.17], [0.09, 0.14]], { n: 8 }), x, 3.95 - i * 0.52, 0.32))]));
}

/** The coat of arms in the gable: a shield with crossed bands, an eagle's head and scrolls. */
function arms(set, h) {
  const y = 10.05,
    outline = [[0, -0.55], [0.32, -0.36], [0.46, -0.08], [0.46, 0.34], [-0.46, 0.34], [-0.46, -0.08], [-0.32, -0.36]];
  h.add('grey', set(M.put(M.slab(outline, 0.1, { blocks: 0, bevel: 0.02 }), { at: [0, y, 0.1] })));
  if (!h.near) return;
  const bands = [-0.24, -0.08, 0.08, 0.24].flatMap(d => [[[-0.26 + d, 0.26], [0.2 + d * 0.6, -0.26]], [[0.26 + d, 0.26], [-0.2 + d * 0.6, -0.26]]]);
  h.add('grey', set(M.put(wire(bands, { w: 0.05, d: 0.02, z: 0.12 }), { at: [0, y, 0] })));
  for (const s of [-1, 1]) h.add('grey', set([put3(M.volute(0.17, 0.08, { turns: 1.5, n: 18, side: s }), s * 0.62, y + 0.32, 0.03), M.put(acanthus(0.22, 0.5, { teeth: 3 }), { rot: [0, 0, -s * 2.7], at: [s * 0.62, y + 0.2, 0.02] }), M.put(acanthus(0.2, 0.36, { teeth: 3 }), { rot: [0, 0, -s * 0.8], at: [s * 0.12, y + 0.36, 0.05] })]));
}

/** Banana plants, clay jars and pots before the door. */
function greenery(h, set, k) {
  const leaf = (x, y, z, long, wide, lean, turn, hex) => h.put('cloth', hex, set(M.put(M.surface([[-0.12, 0.3], [-1, 1], [-0.9, 0.95], [-0.05, 0.05]].map((_, i) => {
    const t = i / 3,
      w = [0.12, 0.95, 0.85, 0.06][i] * wide,
      bend = lean * t * t;
    return [[-w, long * t, bend * long - 0.03], [0, long * t, bend * long + 0.05 * (t < 1)], [w, long * t, bend * long - 0.03]];
  }), { blocks: 0, crease: 70 }), { rot: [0, turn, 0], at: [x, y, z] })));
  for (const s of [-1, 1]) {
    const x = s * 1.72;
    h.put('matte', 0x3b2f2a, set(put3(M.turned([[0.22, 0], [0.3, 0.45], [0.33, 0.55], [0.28, 0.55]], { n: 12 }), x, 0, 0.7)));
    for (let i = 0; i < (h.near ? 9 : 3); i++) leaf(x + 0.1 * Math.sin(i * 2.1), 0.5 + 0.17 * i, 0.7, 1.1 + 0.6 * k.hash(i, s + 3), 0.19, 0.25 + 0.35 * k.hash(i, s + 5), i * 2.4 + s, [0x3f7a3c, 0x568f49, 0x2f6233][i % 3]);
    h.put('matte', 0xb9825c, set(put3(M.turned([[0.16, 0], [0.27, 0.3], [0.29, 0.5], [0.2, 0.68], [0.22, 0.74]], { n: 12 }), s * 1.2, 0, 1.0)));
    h.put('matte', 0x6b3328, set(put3(M.turned([[0.24, 0], [0.34, 0.5], [0.35, 0.56]], { n: 12 }), s * 3.3, 0, 0.6)));
    for (let i = 0; i < (h.near ? 7 : 2); i++) leaf(s * 3.3, 0.5, 0.6, 0.75, 0.15, 0.7, i * 0.9, [0x3a6b38, 0x4d8345][i % 2]);
  }
}

/** The low house behind no. 26, on the left of the passage's end: plain grey stone with a cornice. The one on the right belongs to no. 24. */
function rear(h) {
  const tall = 5.2,
    edges = REAR.map((p, i) => [p, REAR[(i + 1) % REAR.length]]);
  for (const [a, b] of edges) h.add('grey', M.surface([[[a[0], -0.8, a[1]], [b[0], -0.8, b[1]]], [[a[0], tall, a[1]], [b[0], tall, b[1]]]], { blocks: 0 }));
  h.add('grey', M.put(M.face(REAR.map(([x, z]) => [x, -z]), { blocks: 0 }), { rot: [-M.PI / 2, 0, 0], at: [0, tall - 0.3, 0] }));
  if (!h.near) return;
  for (const [y, out] of [[tall - 0.75, 1], [0.9, 0.5]]) h.add('grey', M.moulding([[0, 0], [0.05, 0.02], [0.08, 0.1], [0.2, 0.16], [0.22, 0.26], [0, 0.28]].map(([a, b]) => [a * out, b * out]), edges[1], { y, blocks: 0 }));
}
