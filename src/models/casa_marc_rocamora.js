import * as M from '../monument.js';
import { house } from '../passeig/house.js';
import { FRONTS } from '../passeig/houses.js';
import { bloom, palmette } from '../passeig/roses.js';
import { acanthus, basket, box, casement, closed, fan, follow, plate, ring, shutter, stone, string, way, wire } from '../passeig/parts.js';
import { carvings, relief } from '../passeig/ornament.js';
import { roofs as roofscape } from '../passeig/roof_things.js';
import { ROOFS } from '../passeig/roofs.js';

const SITE = FRONTS[26],
  W = SITE.width,
  H = W / 2,
  BAYS = [-2.79, 0, 2.79];
/** The plot: the front, the passage on the right, the light well and the party wall with no. 28 on the left. */
const PLOT = [
  [-H, 0],
  [H, 0],
  [H - 1.54, -30.04],
  [-8.02, -29.68],
  [-6.8, -17.74],
  [-5.3, -17.74],
  [-4.9, -10.42],
  [-6.05, -10.41],
];

export const meta = {
  id: 'casa_marc_rocamora',
  name: 'Casa Antoni i Marc Rocamora',
  about: 'A stone front with roses in its friezes, a gable with a round eye and a dragon on the corner of the passage.',
  kind: 'landmark',
  album: false,
  footing: false,
  tiers: true,
  fronts: 40,
  reach: 60,
  at: SITE.at,
  covers: [PLOT.map(([x, z]) => SITE.plan(x, z))],
  solid: [PLOT.map(([x, z]) => SITE.plan(x, z))],
};

const STONES = {
    wall: ['montjuic', { color: 0xbcaa8f, course: 0.2285, length: 0.47, joint: 0.004, mortar: 0xb5a892, vary: 0.15, dirt: 0.4, wash: 0.3, skin: 'hammered', draft: 0.02, proud: 0.22, slope: 0.6, blotch: 0.35, far: { color: 0xab9b84 } }],
    cut: ['montjuic', { color: 0xbcac96, vary: 0.07, dirt: 0.45, wash: 0.3, skin: 'dressed', grain: 1.7, slope: 1.4, blotch: 0.3, far: { color: 0xab9c86 } }],
    base: ['montjuic', { color: 0xb3a088, vary: 0.07, course: 0.92, length: 1.5, joint: 0.004, dirt: 0.5, skin: 'hammered', slope: 0.35, grain: 0.8, blotch: 0.4, far: { color: 0xa2917a } }],
    foot: ['montjuic', { color: 0xb1a089, vary: 0.08, dirt: 0.5, skin: 'dressed', grain: 1.7, slope: 1.4, blotch: 0.35, far: { color: 0xa2927b } }],
    pale: ['limestone', { color: 0xd3cabf, vary: 0.04, dirt: 0.35, skin: 'dressed', grain: 1.2, slope: 1, blotch: 0.25, far: { color: 0xc8beb1 } }],
    shaft: ['granite', { color: 0xc3c4c1, vary: 0.05, dirt: 0.35, skin: 'granite', grain: 0.7, slope: 0.12, blotch: 0.3, far: { color: 0xb6b7b3 } }],
    back: ['render', { color: 0xc2ad8c, dirt: 0.55, skin: 'ochre', far: { color: 0xb29d7b } }],
  },
  /** What a hundred years of traffic have done to the undersides. */
  SOOT = 0xe0d6ca,
  RAIL = 0x8a8a76,
  RAIL_DARK = 0x4a4c43,
  SHUTTER = 0x9fbac8,
  SASH = 0xb4bec4,
  STEEL_BLUE = 0x6c747a;

/** The heights of the floors above the pavement: the edge of each balcony. */
const FLOOR = [0, 5.03, 9.53, 13.85, 17.95];

export async function build(k, detail) {
  if (detail === 0) await carvings('rocamora');
  const h = house(k, detail, meta.id, SITE, STONES, { carving: ['rocamora'] });
  ground(h);
  terrace(h);
  h.rise(0.6);
  walls(h);
  balconies(h);
  friezes(h);
  arcade(h);
  fittings(h);
  crown(h);
  dragon(h);
  flank(h);
  body(h);
  return h.done();
}

const at = (g, x, y, z = 0, turn = 0) => M.put(g, { at: [x, y, z], rot: [0, 0, turn] });

/** Profile of the mouldings round arches and windows: [away from the opening, towards the street]. */
const ARCHIVOLT = [[0, 0], [0, 0.05], [0.028, 0.055], [0.04, 0.03], [0.055, 0.052], [0.085, 0.045], [0.09, 0]];
/** Profile of a string or cornice: [out, up]. */
const CORNICE = [[0, 0], [0.02, 0], [0.02, 0.04], [0.045, 0.06], [0.045, 0.09], [0.07, 0.11], [0.1, 0.16], [0.16, 0.2], [0.19, 0.21], [0.19, 0.27], [0.175, 0.29], [0, 0.3]],
  STRING = [[0, 0], [0.03, 0.005], [0.035, 0.03], [0.055, 0.045], [0.07, 0.07], [0.055, 0.095], [0, 0.1]];
const level = (profile, path, y, o = {}) => M.moulding(profile, path, { y, blocks: 0, ...o });

/** Corner stones between two heights, every second one long with small ears. They turn round the corner of the passage on the right. */
function quoins(h, y0, y1, courses, first, name = 'cut') {
  const c = (y1 - y0) / courses;
  for (const s of [-1, 1])
    for (let i = 0; i < courses; i++) {
      const y = y0 + i * c,
        piece = (i * 0.37 + (s > 0 ? 0.5 : 0)) % 1,
        long = (i + first) % 2 === 0,
        span = (a, b) => (s < 0 ? [-H + a, -H + b] : [H - b, H - a]);
      if (h.far) {
        const [a, b] = span(0, long ? 0.6 : 0.45);
        h.add(name, plate(box(a, b, y, y + c), 0, 0.05));
        continue;
      }
      const [a, b] = span(s < 0 ? 0 : -0.05, 0.45);
      h.add(name, stone(a, b, y + 0.005, y + c - 0.005, s < 0 ? -0.02 : -0.5, 0.06, { bevel: 0.022, piece }));
      if (!long) continue;
      const [d, e] = span(0.45, 0.6);
      h.add(name, stone(d, e, y + 0.005, y + c - 0.005, -0.02, 0.028, { bevel: 0, piece }));
      for (const v of [y + 0.005, y + c - 0.1]) h.add(name, stone(d, e, v, v + 0.095, 0, 0.055, { bevel: 0.01, piece }));
    }
}

const SPRING = 3.46,
  GLASS = -0.42;

/** Three flat arches on two fluted columns between corner stones, over a plinth and a step of white marble. */
function ground(h) {
  const { near } = h,
    line = (x, half, rise) => basket({ x, y: SPRING, half, rise, haunch: rise * 0.78 }),
    front = BAYS.map(x => line(x, 1.21, 0.6)),
    back = [line(-2.722, 1.122, 0.54), line(0, 1.12, 0.54), line(2.722, 1.122, 0.54)],
    jamb = 4,
    inner = 3.844;
  h.add('base', M.fine(M.face([[-H, -0.6], [-jamb, -0.6], ...front.flat(), [jamb, -0.6], [H, -0.6], [H, 5], [-H, 5]], { z: 0 }), 1.1));
  front.forEach((f, i) => {
    const b = back[i],
      foot = i - 1,
      ends = (l, x) => (foot < 0 ? [[-x, -0.6], ...l] : foot > 0 ? [...l, [x, -0.6]] : l),
      F = ends(f, jamb),
      B = ends(b, inner),
      row = (t, z) => F.map(([x, y], j) => [x + (B[j][0] - x) * t, y + (B[j][1] - y) * t, z]);
    h.add('foot', M.surface([row(1, GLASS), row(0.86, -0.24), row(0.42, -0.1), row(0, 0)], { blocks: 0, crease: 40 }));
    const low = foot < 0 ? [[-jamb, 0.95], ...f] : foot > 0 ? [...f, [jamb, 0.95]] : f;
    if (near) h.add('foot', M.moulding(ARCHIVOLT, low, { on: 'wall', z: 0, blocks: 0, ends: false }));
    if (near) {
      h.add('foot', plate([[BAYS[i] - 0.27, 4.07], [BAYS[i] + 0.27, 4.07], [BAYS[i] + 0.34, 4.42], [BAYS[i] - 0.34, 4.42]], 0, 0.022));
      for (const s of [-1, 1]) h.add('foot', at([palmette({ foot: 0.05, top: 0.26, h: 0.3, lobes: 5 })], BAYS[i] + s * 0.31, 4.13, 0.04, -s * 0.75), at([bloom(0.055)], BAYS[i] + s * 0.32, 4.11, 0.06));
    }
  });
  for (const s of [-1, 1]) {
    pillar(h, s * 1.395);
    const path = s < 0 ? [[-H, 0], [-jamb, 0], [-inner, GLASS]] : [[inner, GLASS], [jamb, 0], [H + 0.02, 0], [H + 0.02, -0.55]];
    h.add('base', level([[0.14, 0], [0.1, 0.1], [0.085, 0.6], [0.085, 0.72], [0, 0.72]], path, 0));
    h.add('foot', level([[0.085, 0.7], [0.12, 0.72], [0.125, 0.8], [0.075, 0.83], [0.07, 0.86], [0.1, 0.885], [0.1, 0.94], [0.03, 0.98], [0, 0.98]], path, 0));
  }
  quoins(h, 0.98, 4.72, 8, 0, 'foot');
  h.put('plain', 0xdcdad5, M.prism([[-4.06, 0.17], [4.06, 0.17], [4.06, GLASS - 0.1], [-4.06, GLASS - 0.1]], -0.4, 0.13, { blocks: 0 }));
  h.put('plain', 0xd3d1cb, M.surface([[[-4.02, 0.13, 0.12], [4.02, 0.13, 0.12]], [[-4.02, 0.2, GLASS], [4.02, 0.2, GLASS]]], { blocks: 0 }));
}

/** A fluted column on a round drum, with a capital of leaves and roses under a square slab. */
function pillar(h, x) {
  const { near } = h,
    z = -0.2,
    body = profile => M.put(M.turned(profile, { n: 24 }), { at: [x, 0, z] });
  h.add('foot', stone(x - 0.31, x + 0.31, 3.36, SPRING, z - 0.31, z + 0.31, { bevel: 0.012 }), stone(x - 0.27, x + 0.27, 3.32, 3.36, z - 0.27, z + 0.27, { bevel: 0 }));
  if (h.far) {
    h.add('shaft', body([[0.25, 0], [0.21, 0.7], [0.16, 1], [0.15, 2.86]]));
    h.add('foot', body([[0.15, 2.86], [0.27, 3.34]]));
    return;
  }
  h.add('shaft', body([[0.265, 0], [0.245, 0.06], [0.225, 0.2], [0.212, 0.6], [0.212, 0.74], [0.2, 0.76], [0.225, 0.78], [0.23, 0.82], [0.215, 0.86], [0.185, 0.88], [0.18, 0.92], [0.2, 0.935], [0.2, 0.975], [0.18, 1], [0.168, 1.03]]));
  const flutes = 20,
    ringAt = (r, y, cut) => Array.from({ length: flutes * 4 }, (_, i) => {
      const a = (i / (flutes * 4)) * M.TAU,
        q = r - [0, 0, cut * 0.8, cut * 0.8][i % 4];
      return [x + Math.sin(a) * q, y, z + Math.cos(a) * q];
    });
  h.add('shaft', M.surface([ringAt(0.168, 1.03, 0), ringAt(0.166, 1.09, 0.018), ringAt(0.164, 1.9, 0.018), ringAt(0.15, 2.76, 0.016), ringAt(0.15, 2.82, 0)], { closeU: true, crease: 25, blocks: 0 }));
  h.add('foot', body([[0.15, 2.82], [0.175, 2.835], [0.18, 2.86], [0.175, 2.885], [0.15, 2.9], [0.16, 3.05], [0.2, 3.24], [0.25, 3.33]]));
  const rim = (n, r, y, make, turn = 0) => M.around(n, 1, i => M.put(make(i), { at: [0, y, r - 1] }), turn).map(g => M.put(g, { at: [x, 0, z] }));
  h.add('foot', rim(8, 0.15, 2.9, () => M.put(acanthus(0.13, 0.2, { curl: 0.07, teeth: 3 }), { rot: [0.1, 0, 0] })), rim(8, 0.165, 2.96, () => M.put(acanthus(0.13, 0.27, { curl: 0.08, teeth: 3 }), { rot: [0.22, 0, 0] }), M.PI / 8));
  h.add('foot', rim(4, 0.262, 3.27, () => M.rosette(0.062, { petals: 6 })), rim(4, 0.3, 3.24, () => M.put(M.volute(0.055, 0.05, { turns: 1.4, n: 16 }), { rot: [0, M.PI / 2, 0] }), M.PI / 4));
}

/** The long balcony of the first floor: slab on nine brackets, small arches between them, a balustrade with four carved piers. */
function terrace(h) {
  const { near } = h,
    y = FLOOR[1],
    half = 4.085,
    out = 0.9,
    rail = [-half + 0.06, half - 0.06],
    edge = [[0, 0], [0.02, 0], [0.03, 0.025], [0.05, 0.03], [0.09, 0.09], [0.1, 0.13], [0.09, 0.16], [0.075, 0.165], [0.075, 0.2], [0, 0.2]],
    d = out - 0.1,
    side = half - 0.1;
  h.add('cut', level(edge, [[-side, 0], [-side, d], [side, d], [side, 0]], y - 0.2, { tint: 0xbdb2a5 }), M.prism([[-side, d], [side, d], [side, 0], [-side, 0]], y - 0.2, y, { blocks: 0, bottom: true, tint: SOOT }));
  for (const s of [-1, 1]) h.add('cut', level(CORNICE, s < 0 ? [[-H, 0.05], [-4.35, 0.05]] : [[4.35, 0.05], [H + 0.05, 0.05], [H + 0.05, -0.5]], 4.72));
  h.add('cut', level(CORNICE, [[-4.35, 0], [4.35, 0]], 4.72, { ends: false }));

  const step = 0.93,
    foot = 0.12;
  for (let i = -4; i <= 4; i++) bracket(h, i * step, y - 0.2);
  const spans = near ? 8 : 1;
  for (let i = -4; i < 4; i++) {
    const a = i * step + foot,
      b = (i + 1) * step - foot,
      bite = Array.from({ length: near ? 11 : 4 }, (_, j, L = near ? 10 : 3) => [a + ((b - a) * j) / L, 4.47 + 0.17 * Math.sin((j / L) * M.PI) ** 0.85]);
    if (i + 4 >= spans) continue;
    h.add('cut', put3(M.slab([[a, y - 0.2], ...bite, [b, y - 0.2]], 0.3, { blocks: 0, tint: 0xc4b9ad }), 0, 0, 0.3));
    if (near) h.add('cut', M.moulding([[0, 0], [0, 0.03], [0.03, 0.035], [0.045, 0.012], [0.06, 0.03], [0.085, 0.025], [0.09, 0]], bite, { on: 'wall', z: 0.3, blocks: 0, ends: false }));
  }
  if (!near) h.add('cut', stone(-half + 0.2, half - 0.2, 4.6, y - 0.2, 0, 0.3, { bevel: 0 }));

  const piers = [-3.745, -1.468, 1.468, 3.745],
    z = out - 0.2;
  h.add('pale', stone(rail[0], rail[1], y, y + 0.16, z - 0.13, z + 0.13, { bevel: 0.01 }));
  for (const s of [-1, 1]) h.add('pale', stone(s < 0 ? rail[0] : rail[1] - 0.24, s < 0 ? rail[0] + 0.24 : rail[1], y, y + 0.16, 0, z, { bevel: 0.01 }), stone(s < 0 ? rail[0] : rail[1] - 0.24, s < 0 ? rail[0] + 0.24 : rail[1], y + 0.86, y + 0.975, 0, z, { bevel: 0.012 }));
  const cap = [[0, 0], [0.02, 0], [0.03, 0.03], [0.05, 0.04], [0.05, 0.075], [0.03, 0.095], [0, 0.1]];
  h.add('pale', stone(rail[0], rail[1], y + 0.86, y + 0.975, z - 0.1, z + 0.08, { bevel: 0 }), level(cap, [[rail[0], z + 0.08], [rail[1], z + 0.08]], y + 0.875));
  for (const x of piers) cartouche(h, x, y, z);
  const spindle = near ? [[0.052, 0.09], [0.058, 0.1], [0.036, 0.13], [0.03, 0.15], [0.05, 0.19], [0.058, 0.225], [0.044, 0.26], [0.036, 0.275], [0.05, 0.31], [0.056, 0.36], [0.04, 0.5], [0.032, 0.56], [0.044, 0.575], [0.044, 0.59], [0.034, 0.6], [0.05, 0.62]] : [[0.045, 0.05], [0.055, 0.25], [0.035, 0.6]],
    baluster = (x, zz) => {
      const g = [M.turned(spindle, { n: near ? 10 : 4 })];
      if (near) g.push(M.block(0.105, 0.095, 0.105, {}), M.put(M.block(0.105, 0.075, 0.105, {}), { at: [0, 0.625, 0] }));
      h.add('pale', g.map(q => M.put(q, { at: [x, y + 0.16, zz] })));
    };
  for (const [a, b, n] of [[-3.345, -1.866, 9], [-1.076, 1.076, 13], [1.866, 3.345, 9]]) for (let i = 0; i < n; i++) if (near || i % 2 === 0) baluster(a + ((b - a) * i) / (n - 1), z);
  for (const s of [-1, 1]) for (const zz of [0.14, 0.33]) baluster(s * (half - 0.18), zz);
}

const put3 = (g, x, y, z) => M.put(g, { at: [x, y, z] });

/** A bracket of two parts: a block with rolled edges above, below it on the slope a leaf with two eyes, or a plain leaf on the smaller ones. top: height of the slab's underside, size: 1 for one 0.75 m deep, w: its width. */
function bracket(h, x, top, size = 1, w = 0.235) {
  const set = h.add.bind(h, 'cut'),
    at = g => M.put(g, { scale: [1, size, size], at: [x, top, 0] }),
    profile = [[0, -0.46], [0.05, -0.455], [0.13, -0.41], [0.24, -0.34], [0.34, -0.25], [0.39, -0.2], [0.41, -0.215], [0.6, -0.215], [0.66, -0.2], [0.69, -0.15], [0.72, -0.12], [0.745, -0.06], [0.73, 0], [0, 0]],
    cheek = h.near ? profile : [[0, -0.46], [0.36, -0.22], [0.68, -0.2], [0.74, 0], [0, 0]],
    side = M.slab(cheek, w, { blocks: 0, back: true, tint: 0xbfb4a8 });
  set(at(M.put(side, { rot: [0, -M.PI / 2, 0], at: [-w / 2, 0, 0] })));
  if (h.far) return;
  const slope = 0.93,
    lie = (g, up, out = 0.012) => at(M.put(g, { rot: [slope, 0, 0], at: [0, -0.455 + up * Math.cos(slope) - out * Math.sin(slope), 0.05 + up * Math.sin(slope) + out * Math.cos(slope)] })),
    roll = M.put(M.rod([[-w / 2 - 0.008, 0, 0], [w / 2 + 0.008, 0, 0]], 0.042, { n: 9 }), { at: [0, -0.2, 0.655] });
  set(at(roll), at(M.put(M.rod([[-w / 2 - 0.006, 0, 0], [w / 2 + 0.006, 0, 0]], 0.028, { n: 8 }), { at: [0, -0.235, 0.42] })));
  for (const s of [-1, 1]) set(at(M.put(M.volute(0.05, 0.02, { turns: 1.2, n: 12, side: s }), { at: [s * (w / 2 - 0.055), -0.075, 0.742] })), at(M.put(M.volute(0.085, 0.018, { turns: 1.4, n: 14 }), { rot: [0, (s * M.PI) / 2, 0], at: [s * (w / 2), -0.12, 0.62] })));
  if (size < 1) {
    set(lie(M.join([palmette({ foot: w * 0.5, top: w * 1.1, h: 0.42, lobes: 5, deep: 0.05, curl: 0.05, droop: 0.5 }), acanthus(w * 0.6, 0.34, { deep: 0.07, curl: 0.05, teeth: 3 })]), 0.015));
    return;
  }
  set(lie(palmette({ foot: w * 0.35, top: w * 1.15, h: 0.26, lobes: 5, deep: 0.045, curl: 0.06, droop: 0.5 }), 0.2));
  set(lie(M.put(palmette({ foot: w * 0.55, top: w * 0.8, h: 0.24, lobes: 3, deep: 0.05, curl: 0.03, droop: 0.3 }), { rot: [0, 0, M.PI] }), 0.24));
  for (const s of [-1, 1]) set(lie(M.put(M.turned([[0.012, 0.004], [0.022, 0.03], [0.038, 0.034], [0.046, 0.018], [0.046, 0]], { n: 10 }), { rot: [M.PI / 2, 0, 0], at: [s * 0.052, 0, 0.03] }), 0.21));
}

/** A pier of the balustrade: a waisted slab with a band of three roses, a sheaf of lines and a boss. */
function cartouche(h, x, y, z) {
  const right = [[0.29, 0], [0.29, 0.14], [0.265, 0.155], [0.27, 0.19], [0.29, 0.23], [0.285, 0.3], [0.255, 0.4], [0.232, 0.5], [0.23, 0.62], [0.245, 0.7], [0.29, 0.73], [0.302, 0.78], [0.29, 0.83], [0.305, 0.9], [0.295, 0.97], [0.26, 1], [0.16, 1.005], [0.15, 1.05], [0.11, 1.075]],
    use = h.near ? right : [[0.29, 0], [0.24, 0.5], [0.3, 0.9], [0.2, 1.05]],
    outline = [...use, ...use.slice().reverse().map(([a, b]) => [-a, b])],
    front = z + 0.16;
  h.add('pale', M.put(M.slab(outline, 0.33, { blocks: 0, back: true, bevel: h.near ? 0.014 : 0 }), { at: [x, y, front] }));
  if (h.far) return;
  const v = g => M.put(g, { at: [x, y, front] });
  h.add('pale', v(M.put(M.turned([[0.085, 0], [0.085, 0.012], [0.068, 0.018], [0.066, 0.01], [0.05, 0.026], [0, 0.034]], { n: 16 }), { rot: [M.PI / 2, 0, 0], at: [0, 0.155, 0] })));
  h.add('pale', v(M.put(M.slab(box(-0.225, 0.225, 0.845, 0.99), 0.018, { blocks: 0 }), { at: [0, 0, 0.018] })));
  for (const i of [-1, 0, 1]) h.add('pale', v(M.put(M.rosette(0.068, { petals: 6 }), { at: [i * 0.15, 0.918, 0.018] })));
  const sheaf = [-0.17, -0.125, -0.08, -0.03, 0.03, 0.08, 0.125, 0.17].map(a => Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    return [a * (0.12 + 0.88 * t ** 1.4), 0.5 + 0.335 * t];
  }));
  const waves = [-1, 1].flatMap(s => [
    Array.from({ length: 7 }, (_, i) => [s * (0.02 + 0.2 * (i / 6)), 0.5 - 0.14 * (i / 6) ** 1.8]),
    Array.from({ length: 6 }, (_, i) => [s * (0.03 + 0.1 * (i / 5)), 0.42 + 0.02 * Math.sin((i / 5) * M.PI)]),
    Array.from({ length: 6 }, (_, i) => [s * (0.04 + 0.07 * (i / 5)), 0.36 - 0.012 * Math.sin((i / 5) * M.PI)]),
  ]);
  h.add('pale', v(wire([...sheaf, ...waves], { w: 0.011, d: 0.009, z: 0.009 })));
  h.add('pale', M.put(M.block(0.3, 0.05, 0.2, { bevel: 0.02 }), { at: [x, y + 1.03, z] }));
}

/** The windows of a floor. y: the balcony's edge, spring and rise of the flat arch, ledge: foot of the leaves beside it, ears: top of its smooth stones, key: top of the block over the arch. */
const WINDOWS = [
  { y: FLOOR[1], half: 0.675, spring: 7.95, rise: 0.34, ledge: 7.33, ears: 8.47, key: 8.7 },
  { y: FLOOR[2], half: 0.675, spring: 12.37, rise: 0.34, ledge: 11.78, ears: 12.6, key: 13.03 },
  { y: FLOOR[3], half: 0.675, spring: 16.52, rise: 0.34, ledge: 16.08, ears: 16.94, key: 17.33 },
  { y: FLOOR[4], half: 0.63, spring: 20.47, rise: 0.36, ledge: 19.9, ears: 21.0, key: 21.27 },
];
const opening = (w, x, foot = w.y - 0.02) => basket({ x, y: w.spring, half: w.half, rise: w.rise, haunch: w.rise * 0.72, foot });

/** Walls of small rough stones between corner stones, with the smooth surrounds, the mouldings and the leaves of all windows. */
function walls(h) {
  const { near } = h,
    holes = WINDOWS.flatMap(w => BAYS.map(x => closed(opening(w, x))));
  h.add('wall', M.fine(M.face(box(-H, H, 4.95, 22.6), { z: 0, holes }), 1.7));
  h.add('cut', ...holes.map(o => M.sides(o, 0, -0.34, { inside: true, blocks: 0 })));
  quoins(h, 5.044, 8.7, 8, 0);
  quoins(h, 9.6, 17.4, 17, 0);
  WINDOWS.forEach((w, floor) => {
    BAYS.forEach((x, bay) => {
      const wide = floor === 3 ? 0.86 : 1.02,
        slim = floor === 3 ? 0.76 : 0.875,
        block = w.half - 0.02,
        half = [[wide, w.y - 0.02], [wide, w.ledge - 0.92], [slim, w.ledge - 0.92], [slim, w.ledge - 0.46], [wide, w.ledge - 0.46], [wide, w.ears], [block, w.ears], [block, w.key]],
        outline = [...half, ...half.slice().reverse().map(([a, b]) => [-a, b])].map(([a, b]) => [a + x, b]);
      h.add('cut', plate(outline, 0, 0.02, { holes: [closed(opening(w, x, w.y - 0.019))] }));
      if (!near) return;
      h.add('cut', M.moulding(ARCHIVOLT, opening(w, x, w.y), { on: 'wall', z: 0.012, blocks: 0, ends: false }));
      if (floor < 3) for (const s of [-1, 1]) spray(h, x + s * 0.775, w.ledge, s, bay === 1);
      const crown = w.spring + w.rise;
      if (floor !== 1) {
        const tall = floor === 3 ? 0.36 : 0.43;
        h.add('cut', stone(x - 0.115, x + 0.115, crown - 0.02, crown + 0.1, -0.05, 0.1, { bevel: 0.012 }), put3(relief('rocamora/keystone', { h: tall * 1.12, curl: 0.09 }), x, crown + 0.05 + tall / 2, 0.055));
      }
    });
    sashes(h, w, floor);
  });
  h.add('cut', level(STRING, [[-H, 0.05], [H + 0.05, 0.05], [H + 0.05, -0.5]], 8.7));
  h.add('cut', level(STRING.map(([a, b]) => [a, b * 2]), [[-4.1, 0], [3.75, 0]], 17.33));
}

/** Carved leaves beside a window on a small ledge: a scroll of acanthus, or a passion flower over a curled leaf. x: the edge of the window's moulding, side: -1 left, 1 right. */
function spray(h, x, y, side, flower) {
  h.add('cut', stone(...(side < 0 ? [x - 0.345, x - 0.2] : [x + 0.2, x + 0.345]), y, y + 0.075, 0, 0.075, { bevel: 0.012 }));
  h.add('cut', put3(M.put(relief(flower ? 'rocamora/passion' : 'rocamora/scroll'), { scale: [flower ? -side : side, 1, 1] }), x + side * (flower ? 0.17 : 0.16), y + 0.29, 0.01));
}

/** How far the shutters of each window of the first floor stood open on 29 September 2024: outer and inner leaf on the left, outer and inner leaf on the right. */
const NOBLE = [
  [0, 0, 0, 0.6],
  [1.25, -1.05, 0, 0],
  [0, 0, 0, 0.55],
];
/** Panes, and shutters as they stood in September 2024: half shut on the first floor, none on the second, ajar on the third, open on the fourth. */
function sashes(h, w, floor) {
  BAYS.forEach((x, bay) => {
    const lit = floor === 0 ? 0xb9a582 : undefined;
    casement(h, closed(opening(w, x)), { z: -0.26, frame: { slot: floor ? 'paint' : 'matte', hex: floor ? SASH : STEEL_BLUE, w: floor ? 0.07 : 0.1, d: 0.05 }, room: floor ? 0.9 : 2.6, posts: [x], rails: floor === 0 ? [] : [w.y + 0.62], lit, curtain: floor === 1 || floor === 2 ? [{ hex: 0xe2ded2, from: 0.02, to: 0.3 }, { hex: 0xe2ded2, from: 0.72, to: 0.98 }] : [] });
    if (floor === 0 && h.near) wares(h, x, w.y);
    if (floor === 1) return;
    const part = (w.half * 2 - 0.03) / 4,
      high = w.spring - w.y,
      top = d => high - 0.22 + 0.3 * (d / (part * 2)) ** 2 * (3 - (2 * d) / (part * 2)),
      leaf = (side, inner, hinge, z, turn) => {
        const s = shutter(part, u => top(inner ? part + u : u), { rails: [0.34, 0.68] }),
          place = g => {
            if (side > 0) M.put(g, { scale: [-1, 1, 1] });
            return M.put(g, { rot: [0, turn, 0], at: [hinge, w.y + 0.02, z] });
          };
        h.put('paint', SHUTTER, s.frame.map(place));
        h.put('paint', 0x86a4b3, s.slats.map(place));
      };
    if (floor === 0) {
      for (const side of [-1, 1]) {
        const [outer, inner] = NOBLE[bay].slice(side < 0 ? 0 : 2, side < 0 ? 2 : 4),
          post = x + side * (w.half - 0.015);
        leaf(side, false, post, -0.1, side * outer);
        leaf(side, true, post - side * Math.cos(outer) * part, -0.1 + Math.sin(outer) * part, side * inner);
      }
      return;
    }
    for (const side of [-1, 1]) {
      const post = x + side * (w.half - 0.015),
        open = floor === 2 ? 0.75 : 1.95,
        a = side * -1 * open,
        far = [post - side * Math.cos(open) * part, -0.1 + Math.sin(open) * part],
        fold = floor === 2 ? 0.75 : open;
      leaf(side, false, post, -0.1, side < 0 ? -open : open);
      leaf(side, true, far[0], far[1], side < 0 ? (floor === 2 ? fold : -open) : floor === 2 ? -fold : a * -1);
    }
  });
}

/** Plan of a balcony's edge, from the wall on the left round the front to the wall on the right: it swells before each of the places in `at`. cut: how much of the corner is taken off. */
function swelling(half, deep, swell, at, cut, reach = 0.9) {
  const n = 12 * at.length,
    z = x => deep + at.reduce((t, c) => t + (Math.abs(x - c) < reach ? (swell / 2) * (1 + Math.cos(((x - c) / reach) * M.PI)) : 0), 0),
    front = Array.from({ length: n + 1 }, (_, i) => {
      const x = -half + cut + ((half - cut) * 2 * i) / n;
      return [x, z(x)];
    });
  return [[-half, 0], [-half, deep - cut], ...front, [half, deep - cut], [half, 0]];
}

/** The balconies of the second, third and fourth floor with their brackets. */
function balconies(h) {
  const { near } = h,
    slab = (path, y) => {
      const edge = [[0, 0], [0.012, 0], [0.02, 0.035], [0.05, 0.05], [0.075, 0.1], [0.08, 0.15], [0.07, 0.165], [0.06, 0.17], [0.06, 0.21], [0, 0.21]],
        use = near ? path : path.filter((_, i) => i < 3 || i > path.length - 4 || i % 3 === 0);
      h.add('cut', level(edge, use, y - 0.21, { tint: 0xc9beb1 }), M.prism(use, y - 0.21, y, { blocks: 0, bottom: true, tint: SOOT }));
    };
  for (const x of BAYS) {
    const move = path => path.map(([a, b]) => [a + x, b]);
    slab(move(swelling(1.035, 0.7, 0.2, [0], 0.07)), FLOOR[2]);
    rail(h, move(swelling(1.06, 0.73, 0.2, [0], 0.13)), FLOOR[2], [x], []);
    for (const d of [-0.776, 0, 0.776]) bracket(h, x + d, FLOOR[2] - 0.21, 0.84, 0.2);
    slab(move(swelling(1.03, 0.58, 0.19, [0], 0.07)), FLOOR[3]);
    rail(h, move(swelling(1.055, 0.61, 0.19, [0], 0.13)), FLOOR[3], [x], []);
    for (const d of [-0.765, 0.765]) bracket(h, x + d, FLOOR[3] - 0.21, 0.72, 0.2);
    basketOf(h, x);
  }
  slab(swelling(4.0, 0.5, 0.18, BAYS, 0.07), FLOOR[4]);
  rail(h, swelling(4.03, 0.53, 0.18, BAYS, 0.1), FLOOR[4], BAYS, [-3.76, -1.565, -0.765, 0.765, 1.565, 3.76]);
  for (const x of [-3.548, -2.061, -0.749, 0.749, 2.061, 3.548]) bracket(h, x, FLOOR[4] - 0.21, 0.6, 0.18);
}

/** An iron railing along the plan of a balcony: upright bars under two swags, a wreath with a bow at each place in `wreaths`, pierced panels at the corners and at each place in `panels`. */
function rail(h, path, y, wreaths, panels) {
  const { near } = h,
    w = way(path),
    half = w.total / 2,
    top = 0.94,
    second = 0.815,
    along = x => {
      let best = 0;
      for (let i = 0; i <= 400; i++) if (Math.abs(w.at((w.total * i) / 400).x - x) < Math.abs(w.at(w.total * best).x - x) - 1e-9 || !i) best = i / 400;
      return best * w.total - half;
    },
    corner = Math.hypot(path[2][0] - path[1][0], path[2][1] - path[1][1]),
    side = path[1][1],
    set = (hex, ...shapes) => h.put('paint', hex, follow(shapes.flat(9).map(g => M.put(g, { at: [0, y, 0] })), path));
  const long = (v, width, hex) => set(hex, wire([Array.from({ length: near ? 30 * wreaths.length : 10 }, (_, i, n = near ? 30 * wreaths.length - 1 : 9) => [-half + (w.total * i) / n, v])], { w: width, d: near ? 0.035 : 0, z: 0.017 }));
  long(top, near ? 0.026 : 0.05, RAIL_DARK);
  long(0.02, near ? 0.022 : 0.04, RAIL);
  if (!near) {
    set(RAIL, wire(Array.from({ length: Math.round(w.total / 0.3) + 1 }, (_, i, n = Math.round(w.total / 0.3)) => [[-half + (w.total * i) / n, 0], [-half + (w.total * i) / n, i % 3 ? 0.6 : top]]), { w: 0.034, d: 0 }));
    return;
  }
  long(second, 0.02, RAIL);
  const stops = [];
  const pierced = (c, width) => {
    const leaf = (x, v, s) => [[x, v], [x + s * width * 0.2, v + 0.012], [x + s * width * 0.3, v + 0.06], [x + s * width * 0.1, v + 0.045]],
      holes = Array.from({ length: 8 }, (_, i) => leaf(i % 2 ? 0.006 : -0.006, 0.08 + i * 0.082, i % 2 ? 1 : -1));
    set(RAIL, M.put(M.slab(box(-width / 2, width / 2, 0.03, second), 0.014, { blocks: 0, back: true, holes }), { at: [c, 0, 0.012] }));
    stops.push([c - width / 2, c + width / 2]);
  };
  if (panels.length) for (const x of panels) pierced(along(x), 0.17);
  else for (const s of [-1, 1]) pierced(s * (half - side - corner / 2), corner - 0.01);
  const bars = [],
    swags = [],
    ribbons = [];
  const centres = wreaths.map(along);
  const edges = [...stops.map(q => q[0]), ...stops.map(q => q[1])].sort((a, b) => a - b);
  const heightAt = s => {
    const c = centres.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a)),
      d = Math.abs(s - c),
      end = Math.min(...edges.filter(e => (e - c) * (s - c) > 0 && Math.abs(e - c) > 0.3).map(e => Math.abs(e - c)));
    if (d > end + 1e-6) return second;
    const t = Math.max(0, (d - 0.19) / (end - 0.19));
    return 0.455 + 0.27 * t ** 2.1;
  };
  for (const c of centres)
    for (const s of [-1, 1]) {
      const end = Math.min(...edges.filter(e => (e - c) * s > 0.3).map(e => Math.abs(e - c))),
        spot = t => c + s * (0.19 + (end - 0.19) * t);
      swags.push(Array.from({ length: 11 }, (_, i) => [spot(i / 10), heightAt(spot(i / 10))]), Array.from({ length: 11 }, (_, i) => [spot(i / 10), 0.64 + 0.15 * (i / 10) ** 2.6]));
      ribbons.push(Array.from({ length: 7 }, (_, i) => [spot(0.08 + i * 0.14), i % 2 ? heightAt(spot(0.08 + i * 0.14)) + 0.01 : 0.63 + 0.15 * (0.08 + i * 0.14) ** 2.6]));
    }
  const n = Math.round(w.total / 0.122);
  for (let i = 0; i <= n; i++) {
    const s = -half + (w.total * i) / n;
    if (stops.some(([a, b]) => s > a - 0.03 && s < b + 0.03)) continue;
    const onFront = Math.abs(s) < half - side - corner,
      nearest = Math.min(...centres.map(c => Math.abs(c - s)));
    bars.push([[s, 0.03], [s, onFront ? (nearest < 0.19 ? 0.4 : heightAt(s)) : second]]);
  }
  set(RAIL, wire(bars, { w: 0.015, d: 0.015, z: 0.006 }), wire(swags, { w: 0.018, d: 0.016, z: 0.01 }), wire(ribbons, { w: 0.03, d: 0.004, z: 0.004 }));
  const loops = [];
  for (const c of centres) {
    const put = g => M.put(g, { at: [c, 0, 0.012] });
    set(RAIL, put(M.rod(ring(0, 0.6, 0.165, 18).map(([a, b]) => [a, b, 0]), 0.026, { n: 5 })), put(M.slab([[-0.17, 0.85], [-0.03, 0.815], [0, 0.835], [0.03, 0.815], [0.17, 0.85], [0.155, 0.75], [0.03, 0.79], [0, 0.775], [-0.03, 0.79], [-0.155, 0.75]], 0.024, { blocks: 0 })));
    set(RAIL, put(wire([[[0, 0.8], [-0.1, 0.5]], [[0, 0.8], [0.1, 0.5]], [[0, 0.8], [0, 0.42]], [[-0.15, 0.46], [0, 0.42], [0.15, 0.46]], ...[-1, 1].map(s => [[s * 0.13, 0.44], [s * 0.13, 0.25], [s * 0.115, 0.19], [s * 0.07, 0.165], [s * 0.025, 0.18], [0, 0.23]])], { w: 0.018, d: 0.014 })));
    set(RAIL, [-0.13, 0, 0.13].map(a => put(M.put(M.turned([[0, -0.024], [0.022, 0], [0, 0.024]], { n: 6 }), { at: [a, 0.3, 0] }))));
    for (const s of [-1, 1]) loops.push(ring(c + s * 0.33, (top + second) / 2, 0.05, 12));
  }
  set(RAIL, wire(loops, { w: 0.012, d: 0.012, z: 0.006 }));
}

/** The basket of roses that carries the middle of a balcony on the third floor and grows out of the keystone below it. */
function basketOf(h, x) {
  const { near } = h,
    y = WINDOWS[1].spring + WINDOWS[1].rise,
    top = FLOOR[3] - 0.21,
    put = g => M.put(g, { at: [x, 0, 0] });
  h.add('cut', put(stone(-0.175, 0.175, y - 0.015, y + 0.42, -0.06, 0.07, { bevel: 0.01 })), put(M.put(M.turned([[0.1, 0], [0.13, 0.08], [0.24, 0.26], [0.37, 0.42], [0.43, top - y - 0.38]], { n: 20, a0: -M.PI / 2, a1: M.PI / 2 }), { at: [0, y + 0.38, 0.02], scale: [1, 1, 1.25] })));
  if (!near) return;
  const edge = [[0.17, 0], [0.22, 0.02], [0.225, 0.07], [0.18, 0.1], [0.2, 0.17], [0.27, 0.19], [0.3, 0.25], [0.36, 0.24], [0.42, 0.27], [0.43, 0.33], [0.4, 0.38]];
  h.add('cut', put(M.put(M.slab([...edge, ...edge.slice().reverse().map(([a, b]) => [-a, b])], 0.05, { blocks: 0 }), { at: [0, y + 0.2, 0.05] })));
  h.add('cut', put(M.put(palmette({ foot: 0.09, top: 0.52, h: 0.46, lobes: 7, deep: 0.06, curl: 0.1, droop: 0.45 }), { rot: [0.42, 0, 0], at: [0, y + 0.3, 0.14] })));
  const rose = (a, up, out, r) => put(M.put(bloom(r), { rot: [0.3, a, 0], at: [Math.sin(a) * out, y + up, 0.03 + Math.cos(a) * out * 1.25] }));
  for (const [n, wide, up, sink, out, r] of [[7, 1.35, 0.85, 0.12, 0.42, 0.098], [6, 1.2, 0.7, 0.14, 0.38, 0.09], [4, 1.35, 0.56, 0.1, 0.31, 0.075]])
    h.add('cut', Array.from({ length: n }, (_, i) => (i / (n - 1)) * 2 - 1).map(t => rose(t * wide, up - sink * t * t, out, r)));
  for (const s of [-1, 1]) h.add('cut', put(M.put(palmette({ foot: 0.05, top: 0.22, h: 0.26, lobes: 5 }), { rot: [0.3, s * 0.7, -s * 1.2], at: [s * 0.15, y + 0.36, 0.16] })));
  h.add('cut', [-1, 1].map(s => put(M.put(bloom(0.062), { at: [s * 0.058, y + 0.28, 0.12] }))), put(M.put(palmette({ foot: 0.05, top: 0.2, h: 0.18, lobes: 5 }), { rot: [0, 0, M.PI], at: [0, y + 0.24, 0.08] })));
}

const bow = (w, tall) => M.slab([[-w / 2, tall * 0.5], [-w * 0.1, tall * 0.12], [0, tall * 0.2], [w * 0.1, tall * 0.12], [w / 2, tall * 0.5], [w * 0.46, -tall * 0.5], [w * 0.1, -tall * 0.14], [0, -tall * 0.2], [-w * 0.1, -tall * 0.14], [-w * 0.46, -tall * 0.5]], 0.022, { blocks: 0 });
/** A rose in relief lying on a wall. */
const rose = (x, y, r, z = 0.02, petals = 6) => at([petals === 5 ? M.rosette(r, { petals }) : bloom(r, { n: r < 0.05 ? 2 : 3 })], x, y, z);
const leaf = (x, y, angle, tall, w = tall * 0.5) => at([acanthus(w, tall, { deep: w * 0.3, curl: w * 0.35, teeth: 2 })], x, y, 0.004, (-angle * M.PI) / 180);

/** Garlands of roses hung from bows over the first floor, flowers over the third, and the cornices above them. */
function friezes(h) {
  const { near } = h,
    breaks = [[-H, 0.055], [-H + 0.6, 0.055], [-H + 0.6, 0], [H - 0.6, 0], [H - 0.6, 0.055], [H + 0.055, 0.055], [H + 0.055, -0.5]];
  h.add('cut', level(CORNICE, breaks, 9.235));
  for (const s of [-1, 1]) {
    const end = [[0, 8.8], [0.45, 8.8], [0.45, 9.07], [0.47, 9.12], [0.53, 9.14], [0.54, 9.19], [0.58, 9.2], [0.58, 9.235], [0, 9.235]].map(([a, b]) => [s < 0 ? -H + a : H - a, b]);
    h.add('cut', plate(s < 0 ? end : end.reverse(), -0.02, 0.07));
    if (near) h.add('cut', at([bow(0.25, 0.1)], s * (H - 0.21), 9.16, 0.07), rose(s * (H - 0.21), 9.16, 0.035, 0.07), rose(s * (H - 0.21), 8.93, 0.09, 0.055), [-1, 1].map(q => at(leaf(0, 0, q * 128, 0.16, 0.07), s * (H - 0.21) + q * 0.05, 8.96, 0.055)));
  }
  if (!near) {
    h.add('cut', ...BAYS.map(x => plate(box(x - 1.25, x + 1.25, 8.83, 9.05), 0, 0.03)), ...BAYS.map(x => plate(box(x - 1.1, x + 1.1, 17.56, 17.8), 0, 0.04)));
    return;
  }
  for (const x of BAYS) {
    for (const d of [-1.19, -0.39, 0.39, 1.19]) h.add('cut', at([bow(0.26, 0.11)], x + d, 9.17, 0.022), rose(x + d, 9.17, 0.032, 0.03), leaf(x + d, 9.13, 180, 0.13, 0.06));
    for (let i = -7; i <= 7; i++) {
      const d = i * 0.17,
        sag = Math.abs(Math.sin(((d - 0.39) / 0.8) * M.PI)),
        y = 8.965 - 0.075 * sag;
      h.add('cut', rose(x + d, y, i % 3 ? 0.078 : 0.092, 0.045));
      if (i < 7) h.add('cut', rose(x + d + 0.085, y + (i % 2 ? 0.075 : -0.07), 0.05, 0.03, i % 2 ? 6 : 5));
      for (const q of [-1, 1]) h.add('cut', at([palmette({ foot: 0.03, top: 0.05, h: 0.13, lobes: 1, deep: 0.014, curl: 0.03 })], x + d + q * 0.03, y + q * 0.05, 0.022, q > 0 ? 0.5 * (i % 2 ? 1 : -1) : M.PI - 0.6 * (i % 2 ? 1 : -1)));
    }
    for (const q of [-1, 1]) h.add('cut', at([M.slab([[0, 0], [0.05, 0.02], [0.11, -0.12], [0.17, -0.22], [0.25, -0.28], [0.2, -0.32], [0.1, -0.24], [0.03, -0.12]].map(([a, b]) => [q * a, b]), 0.014, { blocks: 0 })], x + q * 1.24, 9.13, 0.014));
  }
  for (const x of [-3.62, -2.79, -1.4, 0, 1.4, 2.79, 3.62]) {
    h.add('cut', [-0.11, 0, 0.11].map(d => rose(x + d, 17.7 + (d ? 0 : 0.05), 0.075, 0.03, 6)), [-1, 1].flatMap(q => [leaf(x + q * 0.16, 17.68, q * 78, 0.3, 0.1), leaf(x + q * 0.2, 17.62, q * 100, 0.24, 0.08)]));
    if (Math.abs(x) < 3) h.add('cut', [-1, 1].map(q => at([M.volute(0.055, 0.03, { turns: 1.3, n: 12, side: q })], x + q * 0.5, 17.64, 0.02)));
  }
}

/** What has been fixed to the front: the number on a corner stone, a red alarm on the left, a six-sided case between two windows, and the coolers on the balconies of the second floor. */
function fittings(h) {
  if (h.far) return;
  const digit = {
      2: [[0, 0.76], [0.07, 0.93], [0.27, 1], [0.47, 0.93], [0.54, 0.74], [0.46, 0.52], [0, 0.04], [0.58, 0.04]],
      6: [[0.5, 0.9], [0.3, 1], [0.1, 0.84], [0.02, 0.5], [0.04, 0.2], [0.2, 0.02], [0.42, 0.04], [0.56, 0.2], [0.56, 0.42], [0.42, 0.56], [0.2, 0.55], [0.05, 0.38]],
    },
    tall = 0.13,
    lines = [2, 6].map((n, i) => digit[n].map(([a, b]) => [H - 0.35 + (a + i * 0.8) * tall, 2.68 + b * tall]));
  h.put('matte', 0x24211f, wire(lines, { w: 0.032, d: 0.012, z: 0.073 }));
  const dome = (r, deep, n) => M.put(M.turned([[r, 0], [r, deep * 0.5], [r * 0.82, deep * 0.85], [0, deep]], { n, blocks: 0 }), { rot: [M.PI / 2, 0, 0] });
  h.put('paint', 0xa82630, put3(dome(0.12, 0.07, 18), -4.26, 4.5, 0));
  h.put('matte', 0xe7d9d6, stone(-4.33, -4.19, 4.505, 4.52, 0.05, 0.068, { bevel: 0 }), stone(-4.31, -4.21, 4.475, 4.487, 0.05, 0.068, { bevel: 0 }));
  h.put('matte', 0x6d6d70, put3(M.put(M.turned([[0.17, 0], [0.17, 0.05], [0.14, 0.06]], { n: 16 }), { rot: [M.PI / 2, 0, 0] }), 1.42, 11.09, 0));
  h.put('plain', 0xe9e8e6, M.put(M.slab(ring(0, 0, 0.14, 6).slice(0, -1), 0.05, { blocks: 0 }), { at: [1.42, 11.09, 0.1] }));
  for (const [x, w, hex] of [[-3.42, 0.8, 0xb5b3ad], [-2.42, 0.82, 0xa9a7a1], [0.45, 0.78, 0xd5d3cb]]) {
    const y = FLOOR[2] + 0.06,
      z = 0.42;
    h.put('matte', hex, stone(x - w / 2, x + w / 2, y, y + 0.62, z - 0.28, z, { bevel: 0.012 }));
    h.put('matte', 0x34353a, put3(M.put(M.turned([[0.23, 0], [0.23, 0.004], [0, 0.004]], { n: 18 }), { rot: [M.PI / 2, 0, 0] }), x - 0.1, y + 0.31, z));
    h.put('matte', 0x8d8c88, put3(wire([ring(0, 0, 0.21, 16), ring(0, 0, 0.14, 14), ring(0, 0, 0.07, 10), [[-0.23, 0], [0.23, 0]], [[0, -0.23], [0, 0.23]]], { w: 0.01, d: 0.004, z: 0.012 }), x - 0.1, y + 0.31, z));
  }
}

const RING = { y: 20.56, out: 1.55, mid: 1.27, in: 1.15 };
const arc = (x, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / n;
  return [x + Math.cos(a) * r, RING.y + Math.sin(a) * r];
});

/** Three round arches before the fourth floor on corbels of leaves, two round openings in scrollwork between them, reeded strips at the corners and the main cornice. */
function arcade(h) {
  const { near } = h,
    n = near ? 26 : 8,
    end = H - 0.62,
    meet = Math.acos(1.395 / RING.out),
    proud = 0.075;
  h.add('wall', M.put(M.slab([[-end, RING.y], ...BAYS.flatMap(x => arc(x, RING.mid - 0.02, M.PI, 0, n)), [end, RING.y], [end, 22.56], [-end, 22.56]], proud, {}), { at: [0, 0, proud] }));
  for (const x of BAYS) {
    const left = x < -1 ? M.PI : M.PI - meet,
      right = x > 1 ? 0 : meet,
      outer = arc(x, RING.out, right, left, n),
      band = [[x - (x < -1 ? RING.out : 1.395), RING.y], ...arc(x, RING.mid, M.PI, 0, n), [x + (x > 1 ? RING.out : 1.395), RING.y], ...outer];
    h.add('cut', M.put(M.slab(band, 0.03, { blocks: 0 }), { at: [0, 0, proud + 0.022] }));
    if (near) h.add('cut', M.moulding([[0, -0.06], [0, 0.02], [0.03, 0.03], [0.05, 0.01], [0.075, 0.035], [0.12, 0.03], [0.125, -0.03]], arc(x, RING.in, M.PI, 0, n), { on: 'wall', z: proud, blocks: 0, ends: false }));
  }
  for (const [x, wide] of [[-end + 0.2, 0], [-1.395, 1], [1.395, 1], [end - 0.2, 0]]) {
    h.add('cut', M.put(M.turned([[0.03, 19.86], [0.1, 19.93], [0.13, 20], [0.17, 20.2], [0.25, 20.5], [0.26, RING.y + 0.01], [0, RING.y + 0.01]], { n: near ? 14 : 6, a0: -M.PI / 2, a1: M.PI / 2 }), { at: [x, 0, 0], scale: [1, 1, 0.75] }));
    if (!near) continue;
    h.add('cut', put3(M.put(fan(0.2, 0.62, [-26, 0, 26], { sizes: [0.86, 1, 0.86], curl: 0.1 }), { rot: [0.16, 0, 0] }), x, 19.98, 0.1), put3(M.turned([[0, -0.04], [0.09, 0], [0.12, 0.03], [0.06, 0.06]], { n: 10 }), x, 19.93, 0.06));
    for (const s of wide ? [-1, 1] : [x < 0 ? 1 : -1]) h.add('cut', leaf(x + s * 0.13, 20.12, s * 58, 0.42, 0.2), leaf(x + s * 0.15, 20.08, s * 92, 0.4, 0.17), leaf(x + s * 0.12, 20.05, s * 122, 0.26, 0.13), at([M.volute(0.07, 0.05, { turns: 1.4, n: 14, side: s })], x + s * 0.42, 20.2, 0.03));
  }
  for (const s of [-1, 1]) oculus(h, s * 1.395);
  for (const s of [-1, 1]) strip(h, s);
  const step = [[-H, 0.1], [-end - 0.02, 0.1], [-end - 0.02, 0.02], [end + 0.02, 0.02], [end + 0.02, 0.1], [H + 0.08, 0.1], [H + 0.08, -0.6]],
    profile = [[0, 0], [0.04, 0.02], [0.05, 0.06], [0.1, 0.1], [0.13, 0.16], [0.13, 0.2], [0.26, 0.21], [0.26, 0.33], [0.29, 0.35], [0.31, 0.36], [0.31, 0.46], [0.38, 0.48], [0.4, 0.5], [0.4, 0.55], [0, 0.56]];
  h.add('cut', level(profile, step, 22.52), stone(-H, H, 22.56, 23.07, -0.6, 0.02, { bevel: 0 }));
  if (!near) return;
  const eggs = [],
    count = 83;
  for (let i = 0; i < count; i++) eggs.push(M.put(M.turned([[0, -0.048], [0.034, -0.02], [0.036, 0.015], [0, 0.046]], { n: 6, a0: -M.PI / 2, a1: M.PI / 2 }), { at: [-4.36 + (8.72 * i) / (count - 1), 22.93, 0.325] }));
  h.add('cut', eggs);
}

/** A round opening in a frame of scrolls. */
function oculus(h, x) {
  const y = 22.2,
    z = 0.09;
  h.put('matte', 0x191714, M.put(M.turned([[0, 0], [0.16, 0]], { n: 16 }), { rot: [M.PI / 2, 0, 0], at: [x, y, z + 0.034] }));
  h.add('cut', M.put(M.rod(ring(0, 0, 0.19, h.near ? 20 : 8).map(([a, b]) => [a * 0.92, b * 1.08, 0]), 0.038, { n: h.near ? 6 : 3 }), { at: [x, y, z + 0.02] }));
  if (!h.near) return h.add('cut', plate(box(x - 0.45, x + 0.45, y - 0.34, y + 0.34), z - 0.05, 0.06));
  const outline = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * M.TAU,
      wide = 0.42 + 0.05 * Math.cos(a * 8) + 0.06 * Math.cos(a * 2);
    return [Math.cos(a) * wide, Math.sin(a) * wide * 0.88];
  });
  h.add('cut', M.put(M.slab(outline, 0.05, { blocks: 0, bevel: 0.015 }), { at: [x, y, z + 0.03] }));
  for (const [a, d, tall] of [[0, 0.26, 0.2], [180, 0.24, 0.18]]) h.add('cut', at([acanthus(0.17, tall, { teeth: 3 })], x, y + (a ? -d + 0.02 : d - 0.03), z + 0.03, (a * M.PI) / 180));
  for (const s of [-1, 1]) {
    h.add('cut', ...[[0.2, 0.2, 40, 0.24], [0.27, 0.06, 74, 0.26], [0.27, -0.08, 104, 0.24], [0.2, -0.2, 142, 0.22]].map(([dx, dy, turn, tall]) => at([acanthus(0.13, tall, { teeth: 3, curl: 0.06 })], x + s * dx, y + dy, z + 0.03, (-s * turn * M.PI) / 180)));
    h.add('cut', put3(M.turned([[0, -0.06], [0.05, -0.035], [0.062, 0], [0.05, 0.035], [0, 0.06]], { n: 8 }), x + s * 0.6, y - 0.03, z + 0.05), at([M.volute(0.07, 0.05, { turns: 1.4, n: 14, side: s })], x + s * 0.34, y + 0.2, z + 0.05), at([M.volute(0.06, 0.05, { turns: 1.4, n: 14, side: -s })], x + s * 0.33, y - 0.22, z + 0.05));
  }
}

/** The reeded strip at a corner of the fourth floor: on a cornice over a carved console, three roped rods below three roses, two consoles under the main cornice. */
function strip(h, s) {
  const { near } = h,
    X = (a, b) => (s < 0 ? [-H + a, -H + b] : [H - b, H - a]),
    mid = v => s * (H - v),
    back = s < 0 ? -0.05 : -0.6;
  h.add('cut', stone(...X(s < 0 ? 0 : -0.08, 0.62), 18.3, 22.56, back, 0.08, { bevel: 0 }), stone(...X(s < 0 ? 0 : -0.12, 0.66), 18.12, 18.34, back, 0.13, { bevel: 0.02 }));
  const run = s < 0 ? [[-H, 0.06], [-H + 0.62, 0.06], [-H + 0.62, -0.02]] : [[H - 0.62, -0.02], [H - 0.62, 0.06], [H + 0.06, 0.06], [H + 0.06, -0.6]];
  h.add('cut', level(CORNICE.map(([a, b]) => [a, b * 0.9]), run, 17.86), stone(...X(s < 0 ? 0 : -0.06, 0.6), 17.4, 17.87, back, 0.06, { bevel: 0.02 }));
  if (!near) return;
  h.add('cut', [-0.17, 0, 0.17].map(d => at([acanthus(0.2, 0.4, { teeth: 3, curl: 0.1 })], mid(0.3) + d, 17.45, 0.06, -d * 1.6)), [-1, 1].map(q => at([M.volute(0.075, 0.06, { turns: 1.4, n: 14, side: q })], mid(0.3) + q * 0.19, 17.76, 0.09)));
  for (const v of [0.14, 0.31, 0.48]) {
    const turns = 26,
      rope = Array.from({ length: turns * 4 + 1 }, (_, i) => [mid(v) + 0.011 * Math.cos((i / 4) * M.TAU), 18.42 + (2.98 * i) / (turns * 4), 0.095 + 0.011 * Math.sin((i / 4) * M.TAU)]);
    h.add('cut', M.rod(rope, 0.016, { n: 3 }));
    for (const q of [-1, 1]) h.add('cut', stone(mid(v) + q * 0.055 - 0.012, mid(v) + q * 0.055 + 0.012, 18.4, 21.42, 0.075, 0.1, { bevel: 0 }));
  }
  h.add('cut', rose(mid(0.14), 21.56, 0.11, 0.09), rose(mid(0.48), 21.56, 0.11, 0.09), rose(mid(0.31), 21.86, 0.11, 0.09));
  for (const v of [0.18, 0.47]) h.add('cut', M.put(M.corbel(0.23, 0.46, 0.24, { scroll: true }), { at: [mid(v), 22.08, 0.08] }), at([acanthus(0.15, 0.2, { teeth: 2 })], mid(v), 22.1, 0.17));
}

/** Half the outline of the gable from its middle outwards: [away from the middle, height]. */
const GABLE = [[0, 25.93], [0.17, 25.915], [0.35, 25.86], [0.52, 25.76], [0.66, 25.63], [0.76, 25.47], [0.81, 25.3], [0.82, 25.16], [0.98, 25.16], [0.98, 25.08], [0.95, 25.07], [0.96, 24.95], [1.0, 24.82], [1.08, 24.71], [1.2, 24.62], [1.31, 24.52], [1.38, 24.4], [1.4, 24.29], [1.68, 24.29], [1.68, 24.21], [1.61, 24.2], [1.64, 24.08], [1.72, 23.96], [1.84, 23.87], [2.0, 23.81], [2.2, 23.78]];
const TERRACE = 23.07;

/** The parapet: a stepped gable with a round eye, pierced panels of leaves and roses on both sides, a scroll on the left end. */
function crown(h) {
  const { near } = h,
    half = near ? GABLE : GABLE.filter((_, i) => i % 3 === 0 || (i > 6 && i < 10) || i > 23),
    line = [...half.slice().reverse().map(([a, b]) => [-a, b]), ...half.slice(1)],
    outline = [[-2.2, TERRACE], [2.2, TERRACE], ...line.slice().reverse()],
    z = -0.05,
    eye = ring(0, 24.07, 0.42, near ? 24 : 10).slice(0, -1);
  h.add('wall', M.put(M.slab(outline, 0.26, { holes: [eye], back: true }), { at: [0, 0, z] }));
  h.add('cut', M.moulding([[-0.1, 0], [-0.09, 0.035], [-0.05, 0.045], [-0.02, 0.075], [0.03, 0.08], [0.03, -0.3], [0, -0.3]], line, { on: 'wall', z, blocks: 0, ends: false }));
  h.add('cut', M.put(M.turned([[0.42, -0.03], [0.43, 0.04], [0.5, 0.055], [0.53, 0.03], [0.6, 0.06], [0.66, 0.05], [0.68, 0]], { n: near ? 28 : 10 }), { rot: [M.PI / 2, 0, 0], at: [0, 24.07, z] }));
  if (near) {
    const put = (g, x, y, turn = 0, out = 0.02) => h.add('cut', at([g].flat(), x, y, z + out, (-turn * M.PI) / 180));
    put(M.rosette(0.2, { petals: 8 }), 0, 25.22, 0, 0.05);
    put(M.rosette(0.28, { petals: 8, simple: true }), 0, 25.22, 22, 0.03);
    for (const [dx, y, a, tall] of [[0, 24.62, 0, 0.42], [-0.1, 24.62, -34, 0.38], [0.1, 24.62, 34, 0.38], [-0.24, 24.76, -80, 0.36], [0.24, 24.76, 80, 0.36], [-0.5, 24.84, -140, 0.24], [0.5, 24.84, 140, 0.24], [-0.36, 24.88, -30, 0.2], [0.36, 24.88, 30, 0.2]]) put(acanthus(tall * 0.5, tall, { teeth: 3 }), dx, y, a, 0.05);
    for (const s of [-1, 1]) put(M.rosette(0.075, { petals: 6 }), s * 0.62, 24.62, 0, 0.03), put(M.volute(0.09, 0.05, { turns: 1.4, n: 14, side: s }), s * 0.52, 24.88, 0, 0.04);
    for (let i = -4; i <= 4; i++) put(acanthus(0.17, 0.66 - Math.abs(i) * 0.02, { teeth: 4, curl: 0.12 }), i * 0.045, 23.7, 180 - i * 15, 0.05);
    for (const s of [-1, 1]) put(acanthus(0.17, 0.34, { teeth: 3 }), s * 0.3, 23.52, s * 74, 0.03);
  }
  const rail = [[0, 0], [0.02, 0.01], [0.03, 0.05], [0.06, 0.08], [0.06, 0.115], [0, 0.12]];
  for (const s of [-1, 1]) {
    const X = (a, b) => (s < 0 ? [-b, -a] : [a, b]),
      [a, b] = X(2.18, 4.36),
      holes = [2.29, 3.0, 3.71].map(v => {
        const [c, d] = X(v, v + 0.6),
          m = (c + d) / 2;
        return near ? [[c, 23.12], [d, 23.12], [d, 23.4], ...Array.from({ length: 9 }, (_, i) => [m + Math.cos((i / 8) * M.PI) * 0.3, 23.4 + Math.sin((i / 8) * M.PI) * 0.21]).slice(1, -1), [c, 23.4]] : [[c, 23.12], [d, 23.12], [d, 23.5], [c, 23.5]];
      });
    h.add('cut', M.put(M.slab(box(a, b, TERRACE, 23.66), 0.18, { holes, blocks: 0, back: true }), { at: [0, 0, z] }), stone(a, b, 23.65, 23.77, z - 0.2, z, { bevel: 0 }), level(rail, [[a, z], [b, z]], 23.65, { ends: false }));
    for (const v of [2.59, 3.3, 4.01]) {
      const m = s * v;
      h.add('cut', stone(m - 0.3, m + 0.3, 23.12, 23.2, z - 0.15, z - 0.04, { bevel: 0 }));
      if (!near) continue;
      h.add('cut', put3(fan(0.17, 0.4, [-58, -26, 0, 26, 58], { sizes: [0.72, 0.88, 1, 0.88, 0.72], teeth: 3 }), m, 23.18, z - 0.12), [-0.22, -0.11, 0, 0.11, 0.22].map((d, i) => rose(m + d, 23.22, 0.062, z - 0.06, i % 2 ? 5 : 6)));
    }
  }
  const scroll = [[0, TERRACE], [0.78, TERRACE], [0.78, 23.76], [0.72, 23.84], [0.62, 23.88], [0.56, 23.95], [0.6, 24.03], [0.66, 24.12], [0.64, 24.22], [0.55, 24.29], [0.42, 24.31], [0.26, 24.28], [0.1, 24.18], [0.02, 24.04], [0.03, 23.86], [0.1, 23.7], [0.08, 23.55], [0, 23.4]].map(([a, b]) => [-H + a, b]);
  h.add('cut', M.put(M.slab(scroll, 0.34, { blocks: 0, back: true, bevel: near ? 0.02 : 0 }), { at: [0, 0, 0.06] }));
  if (near) h.add('cut', at([acanthus(0.2, 0.42, { teeth: 4, curl: 0.12 })], -H + 0.36, 23.84, 0.06, -0.5), at([acanthus(0.15, 0.26, { teeth: 3 })], -H + 0.4, 24.0, 0.07, -1.3), at([M.volute(0.13, 0.07, { turns: 1.6, n: 20 })], -H + 0.5, 24.16, 0.07));
}

/** The pinnacle at the corner of the passage: a dragon winds up a column that carries a crown of leaves and a scaly cone. */
function dragon(h) {
  const { near } = h,
    x = H - 0.62,
    z = -0.18,
    put = (g, dx = 0, y = 0, dz = 0, rot = [0, 0, 0]) => M.put(g, { rot, at: [x + dx, y, z + dz] });
  h.add('cut', put(M.block(0.84, 0.3, 0.62, { bevel: 0.03 }), 0.02, TERRACE), put(M.block(0.66, 0.5, 0.5, { bevel: 0.05 }), 0.03, 23.35));
  const foot = [[-0.3, 23.8], [0.36, 23.8], [0.41, 23.95], [0.42, 24.1], [0.36, 24.25], [0.22, 24.36], [0.05, 24.4], [-0.16, 24.38], [-0.3, 24.2], [-0.33, 24.0]];
  h.add('cut', M.put(M.slab(foot, 0.44, { blocks: 0, back: true, bevel: near ? 0.03 : 0 }), { at: [x, 0, z + 0.22] }));
  h.add('cut', put(M.turned([[0.17, 24.3], [0.155, 25.36], [0.2, 25.4], [0.24, 25.46], [0.27, 25.52], [0.29, 25.62], [0.2, 25.68], [0.17, 25.72], [0.165, 25.8], [0.155, 26.1], [0.12, 26.45], [0.08, 26.58], [0, 26.63]], { n: near ? 14 : 6 })));
  if (!near) return;
  h.add('cut', M.around(8, 0.22, i => M.put(acanthus(0.17, 0.24, { teeth: 2, curl: 0.12 }), { rot: [0.35, 0, 0], at: [0, 25.56, 0] }), 0.2).map(g => put(g)));
  for (let r = 0; r < 9; r++) {
    const y = 25.76 + r * 0.088,
      radius = 0.158 - Math.max(0, r - 3) * 0.013;
    h.add('cut', M.around(7, radius, () => M.put(M.surface([[[-0.075, 0.12, -0.012], [0, 0.13, 0.002], [0.075, 0.12, -0.012]], [[-0.07, 0.05, 0.014], [0, 0.045, 0.026], [0.07, 0.05, 0.014]], [[-0.02, 0, 0.022], [0, -0.012, 0.03], [0.02, 0, 0.022]]], { flip: true, blocks: 0 }), { at: [0, y, 0] }), (r % 2) * (M.PI / 7)).map(g => put(g)));
  }
  const coil = Array.from({ length: 34 }, (_, i) => {
      const t = i / 33,
        a = 0.6 + t * 9.2,
        r = 0.23 + 0.06 * Math.sin(t * M.PI);
      return [Math.sin(a) * r, 24.0 + t * 1.32, Math.cos(a) * r];
    }),
    thick = t => 0.05 + 0.1 * Math.sin(Math.min(1, 0.12 + t * 0.95) * M.PI) ** 0.7;
  h.add('cut', put(M.rod(coil, thick, { n: 7 })));
  for (let i = 3; i < 32; i += 2) {
    const [a, y, b] = coil[i],
      turn = Math.atan2(a, b);
    h.add('cut', put(M.put(acanthus(0.09, 0.15, { teeth: 1, deep: 0.03, curl: 0.01 }), { rot: [0.9, 0, 0], at: [0, 0, thick(i / 33) * 0.8] }), a, y, b, [0, turn, 0]));
  }
  const head = coil.at(-1),
    face = (g, rot = [0, 0, 0]) => put(M.put(g, { rot, scale: 1.25 }), head[0] + 0.02, head[1], head[2] + 0.04, [0, 0.5, 0]);
  h.add('cut', face(M.rod([[-0.12, 0, 0], [0.02, 0.05, 0.03], [0.14, 0.05, 0.05], [0.29, 0.02, 0.06]], t => 0.095 - 0.05 * t, { n: 7 })), face(M.rod([[0.02, -0.02, 0.03], [0.14, -0.06, 0.05], [0.25, -0.08, 0.06]], t => 0.055 - 0.025 * t, { n: 6 })));
  for (const q of [-1, 1]) h.add('cut', face(M.put(acanthus(0.09, 0.2, { teeth: 2 }), { rot: [-0.5, 0, 1.9], at: [-0.02, 0.08, 0.05 * q] })), put(M.put(acanthus(0.3, 0.6, { teeth: 4, curl: 0.16 }), { rot: [0.2, q * 0.9, q * -0.6] }), q * 0.16, 24.66, 0.16));
  h.add('cut', put(M.rod([[0.02, 24.35, 0.3], [0.1, 24.5, 0.33], [0.16, 24.66, 0.28]], 0.075, { n: 7 })), put(M.turned([[0, 24.66], [0.07, 24.7], [0.085, 24.77], [0.06, 24.85], [0, 24.87]], { n: 8 }), 0.19, 0, 0.26), put(M.rod([[0.12, 24.6, 0.32], [0.26, 24.58, 0.34], [0.32, 24.5, 0.28]], 0.035, { n: 5 })), put(M.rod([[0.02, 24.36, 0.3], [-0.14, 24.42, 0.33], [-0.2, 24.28, 0.32]], 0.045, { n: 5 })));
}

/** The long side on the passage: the same rough stones and strings, with one flat-arched window over the other. */
function flank(h) {
  const { near } = h,
    long = Math.hypot(1.54, 30.04),
    set = g => [g].flat(9).map(q => M.put(q, { rot: [0, Math.atan2(30.04, -1.54), 0], at: [H, 0, 0] })),
    bays = Array.from({ length: 9 }, (_, i) => 2.1 + i * 3.2),
    rows = [[5.6, 7.75], [10.1, 12.1], [14.4, 16.3], [18.5, 20.4]],
    line = (x, [y0, y1]) => basket({ x, y: y1 - 0.24, half: 0.56, rise: 0.24, foot: y0, n: 12 }),
    upper = rows.flatMap(r => bays.map(x => line(x, r))),
    doors = bays.slice(2).map(x => box(x - 0.55, x + 0.55, 0.9, 3.4));
  h.add('wall', set(M.fine(M.face([[0, 4.95], [long, 4.95], [long, 24.35], [1.3, 24.35], [1.3, 23], [0, 23]], { z: 0, holes: upper.map(closed) }), 3)));
  h.add('base', set(M.fine(M.face(box(0, long, -0.6, 5), { z: 0, holes: doors }), 2.5)));
  h.add('cut', set(upper.map(l => M.sides(closed(l), 0, -0.26, { inside: true, blocks: 0 }))), set(doors.map(o => M.sides(o, 0, -0.26, { inside: true, blocks: 0 }))));
  h.put('window', 0x20282b, set([...upper.map(closed), ...doors].map(o => M.face(o, { z: -0.24, blocks: 0 }))));
  if (near) {
    h.add('cut', set(upper.map(l => M.moulding([[0, 0], [0, 0.02], [0.16, 0.02], [0.16, 0]], l, { on: 'wall', z: 0, blocks: 0, ends: false }))));
    h.put('paint', SASH, set(upper.map(l => wire([[[l[0][0] + 0.56, l[0][1]], [l[0][0] + 0.56, l[0][1] + 1.9]]], { w: 0.07, d: 0.02, z: -0.2 }))));
  }
  const run = y => ({ y, blocks: 0, ends: false });
  h.add('cut', set(M.moulding(CORNICE, [[0.5, 0], [long, 0]], run(4.72))), set(M.moulding(STRING, [[0.5, 0], [long, 0]], run(8.7))), set(M.moulding(CORNICE, [[0.5, 0], [long, 0]], run(9.235))), set(M.moulding(CORNICE, [[0.6, 0], [long, 0]], run(17.86))), set(M.moulding(CORNICE, [[0.6, 0], [long, 0]], run(22.72))));
  h.add('base', set(M.moulding([[0.1, -0.6], [0.09, 0.8], [0.05, 0.9], [0, 0.9]], [[0.5, 0], [long, 0]], run(0))));
}

/** Party wall, back, and the storey that stands behind the parapet with its flat roof. */
function body(h) {
  const top = 24.9,
    turned = PLOT.slice(2).concat([PLOT[0]]);
  for (let i = 0; i < turned.length - 1; i++) {
    const [a, b] = [turned[i], turned[i + 1]];
    h.add('back', M.surface([[[...at2(a, -0.6)], [...at2(b, -0.6)]], [[...at2(a, top)], [...at2(b, top)]]]));
  }
  const front = -1.35;
  h.add('back', M.surface([[[-H, TERRACE, front], [H - 0.35, TERRACE, front]], [[-H, 24.5, front], [H - 0.35, 24.5, front]]]), M.surface([[[H - 0.35, TERRACE, -14], [H - 0.35, TERRACE, front]], [[H - 0.35, 24.5, -14], [H - 0.35, 24.5, front]]], { flip: true }));
  h.add('back', M.put(M.face([[-H, 0.2], [H, 0.2], [H - 0.35, 1.6], [-H, 1.6]].map(([x, y]) => [x, y]), { blocks: 0 }), { rot: [-M.PI / 2, 0, 0], at: [0, TERRACE + 0.02, 0] }));
  roofscape(h, ROOFS[26]);
}
const at2 = ([x, z], y) => [x, y, z];

/** What is seen of the shop's upper room through a window of the first floor: a rail of clothes, shelves and a strip of light. */
function wares(h, x, y) {
  const COLOURS = [0x2f3b4c, 0xcfc8b8, 0x6d7d8c, 0x8a7a63, 0x3c3a38, 0xb7c1c6];
  for (let i = 0; i < 15; i++) h.put('cloth', COLOURS[Math.floor(Math.abs(Math.sin(i * 7.3 + x * 3)) * 6)], stone(x - 0.6 + i * 0.08, x - 0.545 + i * 0.08, y + 0.55, y + 1.38, -1.15, -0.8, { bevel: 0 }));
  h.put('metal', 0x8b8b88, stone(x - 0.64, x + 0.64, y + 1.4, y + 1.425, -0.99, -0.965, { bevel: 0 }));
  for (const v of [1.7, 2.1, 2.5]) h.put('matte', 0xd5d0c5, stone(x - 0.64, x + 0.64, y + v, y + v + 0.03, -2.75, -2.4, { bevel: 0 }));
  for (let i = 0; i < 6; i++) h.put('cloth', COLOURS[(i * 5 + Math.round(x)) % 6 < 0 ? 0 : (i * 5 + Math.round(Math.abs(x))) % 6], stone(x - 0.58 + (i % 3) * 0.4, x - 0.26 + (i % 3) * 0.4, y + 1.73 + (i > 2 ? 0.4 : 0), y + 1.9 + (i > 2 ? 0.4 : 0), -2.72, -2.42, { bevel: 0 }));
  h.put('signal', 0xfff0d8, stone(x - 0.5, x - 0.46, y + 3.02, y + 3.05, -2.3, -0.7, { bevel: 0 }));
}
