import * as M from '../monument.js';
import { house } from '../passeig/house.js';
import { ARCHES, AXES, BACK, CORNERS, FOUNDATION, SIDES, SITE, STRIP, along, arch, mitre, on, spot } from '../passeig/corner18.js';
import { letters } from '../passeig/letters.js';
import { acanthus, ashlar, baluster, box, casement, closed, plate, stone, wire } from '../passeig/parts.js';
import { jeweller } from '../passeig/roca18.js';
import { crown } from '../passeig/roof18.js';

/** Floor, head of the windows and foot of the pavilion windows of each storey above the shops, metres above the pavement. */
const STOREYS = [
    { y: 6.07, top: 9.85, sill: 6.2, bar: 8.43 },
    { y: 11.23, top: 14.6, sill: 11.83, bar: 13.75 },
    { y: 15.75, top: 18.42, sill: 16.38, bar: 17.75 },
    { y: 19.22, top: 21.99, sill: 19.98, bar: 21.3 },
    { y: 22.82, top: 25.52, sill: 23.65, bar: 24.8 },
  ],
  BANDS = [11.0, 15.53, 19.0, 22.6],
  EAVES = 26.1,
  DEPTH = -0.28,
  WIDE = 0.75,
  NARROW = 0.655,
  PAVILION = 1.265,
  LAST = 0.69;

const PLOT = [...CORNERS, ...BACK];

export const meta = {
  id: 'passeig_gracia_18',
  name: 'Passeig de Gràcia 18',
  about: 'A corner house with stone pavilions and a slate roof; its ground floor still has the glass-block front that Josep Lluís Sert built in 1934 for the jeweller Roca.',
  kind: 'landmark',
  album: false,
  reach: 60,
  footing: false,
  fronts: 47,
  at: SITE.at,
  covers: [PLOT.map(([x, z]) => SITE.plan(x, z))],
  solid: [PLOT.map(([x, z]) => SITE.plan(x, z))],
};

const STONES = {
    trim: ['limestone', { color: 0xd9d3c6, color2: 0xc5beaf, relief: 0.4, vary: 0.06, dirt: 0.5, far: { color: 0xccc5b6 } }],
    wall: ['render', { color: 0xaca89a, color2: 0x9b9787, relief: 0.4, dirt: 0.4, far: { color: 0xa39f90 } }],
    black: ['granite', { color: 0x11100f, color2: 0x0a0908, relief: 0.1, rough: 0.85, dirt: 0.1, far: { color: 0x1b1a18 } }],
    pink: ['granite', { color: 0x84654f, color2: 0x674b38, relief: 0.15, rough: 0.62, dirt: 0.2, far: { color: 0x70543f } }],
    slate: ['tile', { color: 0x4a4f56, color2: 0x43484f, course: 0.11, length: 0.18, joint: 0.006, depth: 0.6, relief: 0.2, vary: 0.07, dirt: 0.15, far: { color: 0x454a51 } }],
  },
  GREEN = 0x2a3a34,
  IRON = 0x25272a,
  BLIND = 0x848c78,
  JOINT = 0x6f6758,
  FOOT = 0xc6c4c0,
  /** Height of the pavement of the game before the house door, against the floor of the house. */
  DOORSTEP = -0.42;

const CORBEL = [[0, 0], [0.05, 0.01], [0.07, 0.06], [0.12, 0.1], [0.15, 0.17], [0.16, 0.24], [0, 0.24]],
  SLAB = [[0, 0], [0.03, 0], [0.05, 0.05], [0.09, 0.08], [0.1, 0.13], [0.14, 0.15], [0.15, 0.24], [0, 0.24]];

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, STONES),
    f = Object.fromEntries(Object.keys(SIDES).map(side => [side, on(h, side)]));
  jeweller(h);
  ground(h, f);
  portal(f.C);
  h.rise(0.55);
  lintel(f);
  plaster(f);
  strips(f);
  for (const y of BANDS) h.add('trim', M.moulding(CORBEL, along(0, 0.09), { y, blocks: 0 }));
  h.add('trim', M.moulding(CORBEL.map(([a, b]) => [a * 1.2, b * 1.05]), along(0.02, 0.09), { y: 5.82, blocks: 0 }));
  windows(f);
  pavilions(h, f);
  noble(f.C);
  if (h.near) nameplate(k, f.P);
  crown(h, f, { eaves: EAVES, green: GREEN, iron: IRON });
  return h.done();
}

/** The enamel plate with the name of the street, on the Passeig beside the corner. */
function nameplate(k, f) {
  const [x, y] = [7.86, 6.54];
  f.put('paint', 0xe9e9e4, stone(x - 0.33, x + 0.33, y - 0.21, y + 0.21, 0, 0.03, { bevel: 0 }));
  for (const [text, up] of [['PASSEIG', 0.09], ['DE', -0.03], ['GRÀCIA', -0.15]]) f.put('paint', 0x1c1d1f, M.put(letters(k, text, { h: 0.062, d: 0.006, hex: 0x1c1d1f, weight: 600, track: 0.06, px: 500 }).shapes, { at: [x, y + up, 0.031] }));
}

/** White stone of the ground floor with its arches, from the house door round to the last arch on Gran Via. */
function ground(h, f) {
  const from = { C: 9.85, R: 0, G: 0 },
    z = 0.06;
  for (const side of ['C', 'R', 'G']) {
    const { length, lead, trail } = SIDES[side],
      x0 = side === 'C' ? from.C : -lead * z,
      x1 = length + (side === 'G' ? 0.06 : trail * z),
      own = ARCHES.filter(a => a[0] === side),
      holes = own.map(([, x, half, spring, top]) => closed(arch(x, half, spring, top, -FOUNDATION))),
      g = f[side];
    g.add('trim', M.fine(front(x0, x1, holes, z), 1.6), ...holes.map(o => M.sides(o, z, -0.42, { inside: true, blocks: 0 })));
    const stops = [x0, ...own.flatMap(([, x, half]) => [x - half, x + half]), x1];
    for (let i = 0; i < stops.length; i += 2) g.add('trim', stone(stops[i], stops[i + 1], -FOUNDATION, 1.08, -0.02, z + 0.045, { bevel: h.near ? 0.012 : 0, tint: FOOT }));
    if (h.near) g.put('plain', JOINT, wire(joints(x0, x1, own), { w: 0.022, d: 0.01, z: z + 0.014 }));
  }
  if (!h.near) return;
  for (const u of [0.95, 2.95]) scroll(f.R, u, 5.84, { w: 0.24, tall: 0.42, out: 0.42 });
  f.R.add('trim', M.put(M.turned([[0.17, 0], [0.17, 0.03], [0.12, 0.05], [0, 0.06]], { n: 14 }), { rot: [M.PI / 2, 0, 0], at: [1.93, 5.3, 0.06] }));
}

/** The strip of old wall that shows between the marquee of the jeweller and the balconies. */
function lintel(f) {
  const ends = { P: SIDES.P.length, L: SIDES.L.length, C: 5.52 };
  for (const [side, x1] of Object.entries(ends)) f[side].add('trim', M.face(box(0, x1, 5.3, 5.95), { z: 0, blocks: 0, tint: 0xd6d0c4 }));
}

/** The face of the ground floor from the pavement to the string course, with the arches bitten out of it. */
const front = (x0, x1, holes, z) => M.face([[x0, -FOUNDATION], ...holes.flatMap(o => [o[0], ...o.slice(1).reverse()]), [x1, -FOUNDATION], [x1, 5.84], [x0, 5.84]], { z, blocks: 0 });

/** Joints of the ground floor: level ones that stop at the stones of the arches, and the fan of each arch. */
function joints(x0, x1, own) {
  const lines = [],
    c = 0.395,
    ledge = 5.42,
    wing = 0.36;
  for (let y = ledge; y > 1.1; y -= c) {
    let from = x0;
    for (const [, x, half, spring] of own) {
      const side = y < ledge - 0.01 && y > spring - 0.1 ? half + wing : y < ledge - 0.01 ? half : 0;
      if (!side) continue;
      lines.push([[from, y], [x - side, y]]);
      from = x + side;
    }
    lines.push([[from, y], [x1, y]]);
  }
  for (const [, x, half, spring, top] of own) {
    const rise = top - spring,
      r = (half * half + rise * rise) / (2 * rise),
      a = Math.asin(half / r),
      n = 7;
    for (let i = 0; i <= n; i++) {
      const t = a * ((2 * i) / n - 1),
        dir = [Math.sin(t * 1.5), Math.cos(t * 1.5)],
        p = [x + Math.sin(t) * r, top - r + Math.cos(t) * r],
        far = Math.min((ledge - p[1]) / dir[1], dir[0] ? (half + wing - Math.abs(p[0] - x)) / Math.abs(dir[0]) : 9);
      lines.push([p, [p[0] + dir[0] * far, p[1] + dir[1] * far]]);
    }
  }
  return lines;
}

/** A scrolled bracket under a balcony. */
function scroll(f, x, top, { w = 0.2, tall = 0.36, out = 0.45, z = 0.05 } = {}) {
  const side = [[0, -tall], [out * 0.22, -tall], [out * 0.4, -tall * 0.62], [out * 0.8, -tall * 0.34], [out, -tall * 0.24], [out, 0], [0, 0]];
  f.add('trim', M.put(M.slab(side, w, { blocks: 0, back: true }), { rot: [0, -M.PI / 2, 0], at: [x - w / 2, top, z] }));
  if (f.far) return;
  for (const s of [-1, 1]) f.add('trim', M.put(M.volute(0.045, 0.03, { turns: 1.2, n: 12, side: s }), { at: [x + s * (w / 2 - 0.05), top - tall * 0.16, z + out] }));
}

/** The house door on the cut corner: a flat arch in a deep moulded frame with leaves in its spandrels, glass and iron behind. */
function portal(f) {
  const { near } = f,
    x = 7.71,
    half = 1.29,
    low = DOORSTEP,
    line = arch(x, half, 4.62, 5.0, -FOUNDATION, 20),
    hole = closed(line),
    z = 0.06,
    [a, b] = [5.5, 9.85];
  f.add('trim', plate([[a, -FOUNDATION], ...line, [b, -FOUNDATION], [b, 5.84], [a, 5.84]], z - 0.02, 0.08));
  f.add('trim', M.sides(hole, z, -0.55, { inside: true, blocks: 0 }));
  if (near) {
    f.add('trim', M.moulding([[0, 0], [0, 0.05], [0.09, 0.06], [0.1, 0.03], [0.13, 0.03], [0.15, 0.1], [0.21, 0.12], [0.26, 0.09], [0.28, 0.05], [0.33, 0.06], [0.38, 0.15], [0.44, 0.16], [0.46, 0]], line, { on: 'wall', z: z + 0.06, blocks: 0, ends: false }));
    for (const s of [-1, 1]) {
      const at = x + s * 1.35;
      f.add('trim', M.put([acanthus(0.34, 0.7), M.put(acanthus(0.3, 0.5), { rot: [0, 0, s * 0.6], at: [0, 0.1, 0] })], { rot: [0, 0, s * 1.95], at: [at + s * 0.05, 5.5, z + 0.06] }), M.put(M.volute(0.13, 0.05, { turns: 1.6, n: 22, side: s }), { at: [at + s * 0.12, 5.5, z + 0.1] }));
    }
  } else f.add('trim', plate([...arch(x, half + 0.42, 4.62, 5.4, -FOUNDATION, 10), ...arch(x, half, 4.62, 5.0, -FOUNDATION, 10).reverse()].reverse(), z + 0.06, 0.1));
  for (const [p, q] of [[a, 5.86], [9.5, b]]) f.add('trim', stone(p, q, -FOUNDATION, 5.62, z, z + 0.14, { bevel: near ? 0.012 : 0 }));
  for (const [p, q] of [[a - 0.02, 6.42], [9.0, b + 0.02]]) f.add('trim', stone(p, q, -FOUNDATION, 1.08, z, z + 0.2, { bevel: near ? 0.015 : 0, tint: FOOT }));

  const back = -0.5;
  f.add('trim', stone(x - half, x + half, -FOUNDATION, low, back - 0.9, z - 0.03, { bevel: 0, tint: FOOT }));
  f.put('matte', 0x100f0f, M.put(M.face(hole, { blocks: 0 }), { at: [0, 0, back - 0.9] }));
  f.glass(0x8f9a99, M.face(box(x - half, x + half, low, 2.92), { z: back, blocks: 0 }));
  f.put('window', 0x262c2d, M.face(closed(arch(x, half - 0.02, 4.6, 4.98, 3.2, 14)), { z: back - 0.02, blocks: 0 }));
  f.put('matte', 0x171b1b, stone(x - half, x + half, 2.9, 3.22, back - 0.05, back + 0.08, { bevel: 0 }), stone(x - 0.05, x + 0.05, 3.2, 4.98, back - 0.03, back + 0.06, { bevel: 0 }));
  if (!near) return;
  const bars = [[[x - half + 0.03, low], [x - half + 0.03, 4.6]], [[x + half - 0.03, low], [x + half - 0.03, 4.6]], [[x - 0.62, low], [x - 0.62, 2.9]], [[x + 0.62, low], [x + 0.62, 2.9]], [[x - half, 2.25], [x + half, 2.25]], [[x - half, low + 0.05], [x + half, low + 0.05]]];
  f.put('matte', 0x171b1b, wire(bars, { w: 0.05, d: 0.05, z: back + 0.05 }));
  f.put('metal', 0xb9bbb8, M.rod([[x - half + 0.08, 1.12, back + 0.08], [x + half - 0.08, 1.12, back + 0.08]], 0.018, { n: 6 }));
  const one = [[0, 0.16], [0.04, 0.2], [0.04, 0]],
    eight = Array.from({ length: 25 }, (_, i) => {
      const t = (i / 24) * 4 * M.PI;
      return t < 2 * M.PI ? [0.13 + Math.sin(t) * 0.042, 0.1 - 0.05 * (1 - Math.cos(t))] : [0.13 - Math.sin(t) * 0.036, 0.1 + 0.05 * (1 - Math.cos(t))];
    });
  f.put('gold', 0xb79a55, M.put(wire([one, eight], { w: 0.018, d: 0.01 }), { at: [x - 0.09, 2.96, back + 0.095] }));
}

/** Greenish plaster of the three long walls, drawn as large pale blocks, with every window cut out. */
function plaster(f) {
  const cut = {
    P: STOREYS.flatMap((s, i) => AXES.P.map(x => box(x - (i ? NARROW : WIDE), x + (i ? NARROW : WIDE), s.y, s.top))),
    C: STOREYS.flatMap((s, i) => AXES.C.map(x => box(x - (i ? NARROW : WIDE), x + (i ? NARROW : WIDE), s.y, s.top))),
    G: STOREYS.flatMap((s, i) => AXES.G.slice(0, 2).map(x => box(x - (i ? NARROW : WIDE), x + (i ? NARROW : WIDE), s.y, s.top))),
  };
  for (const [side, holes] of Object.entries(cut)) {
    ashlar(f[side], 'wall', STRIP[side][0] - 0.02, STRIP[side][1] + 0.02, 5.9, EAVES + 0.1, holes, { c: 0.56, l: 1.25, d: 0.008, joint: 0xa0977b });
    f[side].add('trim', ...holes.map(o => M.sides(o, 0, DEPTH - 0.05, { inside: true, blocks: 0 })));
  }
}

/** Channelled white stone at the corners: [side, from, to, how far out]. */
function strips(f) {
  const at = (side, end) => SIDES[side][end] * 0.09,
    list = [
      ['P', 8.3, 8.56, 0.045],
      ['P', 8.56, SIDES.P.length + at('P', 'trail'), 0.09],
      ['L', -at('L', 'lead'), 0.44, 0.09],
      ['L', 3.56, SIDES.L.length + at('L', 'trail'), 0.09],
      ['C', -at('C', 'lead'), 1.28, 0.09],
      ['C', 1.28, 1.56, 0.045],
      ['C', 13.92, 14.2, 0.045],
      ['C', 14.2, SIDES.C.length + at('C', 'trail'), 0.09],
      ['R', -at('R', 'lead'), 0.37, 0.09],
      ['R', 3.49, SIDES.R.length + at('R', 'trail'), 0.09],
      ['G', -at('G', 'lead'), 1.37, 0.09],
      ['G', 1.37, 1.65, 0.045],
      ['G', 12.05, 13.75, 0.09],
      ['G', 15.65, SIDES.G.length + 0.06, 0.09],
    ],
    edges = [6.07, ...BANDS.flatMap(y => [y, y + 0.24]), EAVES];
  for (const [side, x0, x1, out] of list) {
    const g = f[side];
    if (g.far) {
      g.add('trim', stone(x0, x1, 6.0, EAVES + 0.05, -0.05, out, { bevel: 0 }));
      continue;
    }
    g.add('trim', M.face(box(x0, x1, 6.0, EAVES + 0.05), { z: out - 0.035, blocks: 0, tint: 0xb9ae9b }));
    for (let i = 0; i < edges.length; i += 2) {
      const n = Math.round((edges[i + 1] - edges[i]) / 0.487),
        c = (edges[i + 1] - edges[i]) / n;
      for (let j = 0; j < n; j++) g.add('trim', M.piece(stone(x0, x1, edges[i] + j * c + 0.014, edges[i] + (j + 1) * c - 0.014, out - 0.06, out, { bevel: 0.01 }), i * 40 + j, 0));
    }
  }
  f.L.add('trim', M.face(box(0.42, 3.58, 6.0, EAVES + 0.05), { z: 0.05, holes: STOREYS.map(s => box(AXES.L[0] - PAVILION, AXES.L[0] + PAVILION, s.sill, s.top)), blocks: 0 }));
  f.R.add('trim', M.face(box(0.35, 3.51, 6.0, EAVES + 0.05), { z: 0.05, holes: STOREYS.map(s => box(AXES.R[0] - PAVILION, AXES.R[0] + PAVILION, s.sill, s.top)), blocks: 0 }));
  f.G.add('trim', M.face(box(13.73, 15.67, 6.0, EAVES + 0.05), { z: 0.05, holes: STOREYS.map(s => box(AXES.G[2] - LAST, AXES.G[2] + LAST, s.sill + (s.sill < 7 ? 0.6 : -0.1), s.top)), blocks: 0 }));
}

const chance = (...n) => {
  const v = Math.sin(n.reduce((t, a, i) => t + a * (12.99 + i * 65.2), 4.1)) * 43758.5453;
  return v - Math.floor(v);
};

/** A dark green window: posts below the transom, all of its height when `bar` is missing; now and then a blind or a curtain; on the first floor the rooms of the shop. */
function sash(f, x, half, y0, top, { bar, posts, storey, z = DEPTH, seed = 0 }) {
  const shop = storey === 0,
    q = chance(x, y0, seed),
    curtain = shop ? [] : q > 0.55 ? [{ hex: 0xe4e0d5, from: 0.03, to: 0.3 }, { hex: 0xe4e0d5, from: 0.72, to: 0.97 }] : [];
  casement(f, box(x - half, x + half, y0, top), {
    z,
    frame: { slot: 'matte', hex: GREEN, w: 0.075, d: 0.06 },
    posts: f.far ? posts : bar ? [] : posts,
    rails: bar ? [bar] : [],
    curtain,
    room: shop ? 3.2 : 1.6,
    lit: shop ? 0x5e4e39 : undefined,
    lamp: 0x54402a,
    glass: 0xa3adad,
  });
  if (f.far) return;
  if (bar) f.put('matte', GREEN, wire(posts.map(p => [[p, y0], [p, bar]]), { w: 0.085, d: 0.06, z: z + 0.004 }));
  if (shop) for (const s of [-0.5, 0.5]) f.put('signal', 0xfff2dc, M.put(M.block(half * 0.5, 0.03, 0.5), { at: [x + s * half, top - 0.12, z - 1.3] }));
  else if (q > 0.3 && q < 0.55) {
    const low = top - (top - y0) * (0.25 + q);
    f.put('matte', BLIND, M.face(box(x - half + 0.03, x + half - 0.03, low, top), { z: z - 0.1, blocks: 0 }));
  }
}

/** Flat stone frame round an opening that goes down to y0, with a small moulding inside. ears: the head is wider than the jambs. */
function surround(f, x, half, y0, top, { jamb, head, ears = 0, z = 0 }) {
  const J = half + jamb,
    T = top + head,
    E = J + ears,
    side = ears ? [[x + J, T - 0.52], [x + E, T - 0.52]] : [[x + J, y0 + 0.001]],
    right = ears ? [[x + J, y0], ...side, [x + E, T], [x + E - 0.36, T], [x + E - 0.36, T - 0.07]] : [[x + J, y0], [x + J, T]],
    left = right.map(([a, b]) => [2 * x - a, b]).reverse();
  f.add('trim', plate([[x - half, y0], [x - half, top], [x + half, top], [x + half, y0], ...right, ...left], z, 0.07));
  if (f.far) return;
  f.add('trim', M.moulding([[0, 0], [0, 0.02], [0.03, 0.035], [0.05, 0.02], [0.08, 0.025], [0.09, 0]], [[x - half, y0], [x - half, top], [x + half, top], [x + half, y0]], { on: 'wall', z: z + 0.07, blocks: 0, ends: false }));
  const o = J - 0.05;
  if (!ears) f.add('trim', M.moulding([[0, 0], [0, 0.03], [0.05, 0.035], [0.055, 0]], [[x - o, y0], [x - o, T - 0.05], [x + o, T - 0.05], [x + o, y0]], { on: 'wall', z: z + 0.07, blocks: 0, ends: false }));
}

/** Stone parapet of n balusters set into the foot of a window. */
function parapet(f, x, half, y0, { base = 0.28, tall = 0.56, cap = 0.17, n = 7, z = 0.09 }) {
  f.add('trim', stone(x - half, x + half, y0, y0 + base, -0.2, z, { bevel: 0 }), stone(x - half, x + half, y0 + base + tall, y0 + base + tall + cap, -0.22, z + 0.03, { bevel: f.near ? 0.012 : 0 }));
  f.put('matte', 0x23271f, M.face(box(x - half, x + half, y0 + base, y0 + base + tall), { z: -0.19, blocks: 0 }));
  const step = (2 * half) / (n + 0.2);
  for (let i = 0; i < n; i++) {
    const at = [x + (i - (n - 1) / 2) * step, y0 + base, -0.03];
    f.add('trim', f.near ? M.put(baluster(tall, 0.082, 'vase', 9), { at }) : stone(at[0] - 0.05, at[0] + 0.05, at[1], at[1] + tall, -0.09, 0.02, { bevel: 0 }));
  }
}

/** A balcony of cast iron on a stone slab whose edge continues the string course: x its middle, w its width, out its depth. */
function balcony(f, x, w, y, out, { tall = 0.96, under } = {}) {
  const l = x - w / 2,
    r = x + w / 2,
    e = out - 0.15;
  f.add('trim', M.moulding(SLAB, [[l + 0.15, 0], [l + 0.15, e], [r - 0.15, e], [r - 0.15, 0]], { y: y - 0.24, blocks: 0 }), M.prism([[l + 0.15, e], [r - 0.15, e], [r - 0.15, 0], [l + 0.15, 0]], y - 0.24, y, { blocks: 0, bottom: true }));
  for (const u of under || []) scroll(f, u, y - 0.24, { out: out * 0.62, tall: 0.34, w: 0.18, z: 0 });
  const z = out - 0.07,
    a = l + 0.07,
    b = r - 0.07,
    n = Math.round((b - a) / 0.138),
    m = Math.max(2, Math.round(z / 0.138)),
    rail = (v, t) => M.rod([[a, y + v, 0], [a, y + v, z], [b, y + v, z], [b, y + v, 0]], 1, { flat: [f.far ? 0.05 : 0.02, t] });
  f.put('matte', IRON, rail(tall, f.far ? 0.07 : 0.045), rail(0.05, f.far ? 0.06 : 0.03));
  if (f.far) {
    const c = Math.round((b - a) / 0.2),
      s = Math.max(1, Math.round(z / 0.2));
    f.put('matte', IRON, [a, b].map(u => M.put(wire(Array.from({ length: s }, (_, i) => [[(z * i) / s, y], [(z * i) / s, y + tall]]), { w: 0.06, d: 0 }), { rot: [0, u === a ? -M.PI / 2 : M.PI / 2, 0], at: [u, 0, u === a ? 0 : z] })), wire(Array.from({ length: c + 1 }, (_, i) => [[a + ((b - a) * i) / c, y], [a + ((b - a) * i) / c, y + tall]]), { w: 0.06, d: 0, z }));
    return;
  }
  f.put('matte', IRON, rail(0.17, 0.018), rail(tall - 0.13, 0.018));
  const bar = [[0.012, 0], [0.012, 0.18], [0.009, 0.21], [0.02, 0.24], [0.009, 0.27], [0.017, 0.38], [0.02, 0.45], [0.009, 0.62], [0.018, 0.65], [0.009, 0.68], [0.012, tall]],
    places = [...Array.from({ length: n + 1 }, (_, i) => [a + ((b - a) * i) / n, z]), ...Array.from({ length: m - 1 }, (_, i) => (z * (i + 1)) / m).flatMap(v => [[a, v], [b, v]])];
  f.put('matte', IRON, places.map(([u, v]) => M.put(M.turned(bar, { n: 8 }), { at: [u, y, v] })));
  const loops = [],
    p = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const c = a + (i + 0.5) * p;
    loops.push([[c - p * 0.42, y + 0.06], [c - p * 0.2, y + 0.14], [c, y + 0.165], [c + p * 0.2, y + 0.14], [c + p * 0.42, y + 0.06]], [[c - p * 0.4, y + tall - 0.12], [c, y + tall - 0.035], [c + p * 0.4, y + tall - 0.12]]);
  }
  f.put('matte', IRON, wire(loops, { w: 0.013, d: 0.008, z: z + 0.004 }));
}

/** All windows of the three long walls with their frames, stone parapets and balconies. */
function windows(f) {
  const place = {
    P: { axes: AXES.P, grand: 0 },
    C: { axes: AXES.C, grand: 1 },
    G: { axes: AXES.G.slice(0, 2), grand: 1 },
  };
  for (const [side, { axes, grand }] of Object.entries(place)) {
    const g = f[side],
      middle = side === 'C';
    axes.forEach((x, i) => {
      STOREYS.forEach((s, j) => {
        const half = j ? NARROW : WIDE,
          open = i === grand || j > 1;
        if (!(middle && open && j === 0)) surround(g, x, half, s.y, s.top, j ? { jamb: 0.24, head: 0.24 } : { jamb: 0.34, head: 0.38, ears: 0.09 });
        sash(g, x, half, s.y, s.top, { bar: s.bar, posts: [x], storey: j, seed: i + side.charCodeAt(0) });
        if (!open) parapet(g, x, half, s.y, j ? { base: 0.2, tall: 0.52, cap: 0.17, n: 6 } : { n: 7 });
        else if (j === 0) balcony(g, x, middle ? 5.0 : 3.4, s.y, middle ? 0.85 : 0.62, { tall: 1.02, under: middle ? undefined : [x - 1.2, x + 1.2] });
        else if (j === 1) balcony(g, x, middle ? 3.68 : 2.95, s.y, middle ? 0.65 : 0.5, { tall: 1.0, under: middle ? undefined : [x - 1.0, x + 1.0] });
        else balcony(g, x, middle && i === 1 ? 3.68 : 2.33, s.y, middle && i === 1 ? 0.65 : 0.36);
      });
    });
  }
  const x = AXES.G[2];
  STOREYS.forEach((s, j) => {
    const y = s.sill + (s.sill < 7 ? 0.6 : -0.1);
    f.G.add('trim', M.sides(box(x - LAST, x + LAST, y, s.top), 0.05, DEPTH, { inside: true, blocks: 0 }), stone(x - LAST - 0.16, x + LAST + 0.16, y - 0.14, y, 0, 0.15, { bevel: f.G.near ? 0.012 : 0 }));
    sash(f.G, x, LAST, y, s.top, { bar: s.bar, posts: [x], storey: j, z: DEPTH + 0.03, seed: 9 });
  });
}

/** The wide windows of the two pavilions, and the stone balcony that goes round each of them on the first floor. */
function pavilions(h, f) {
  for (const side of ['L', 'R']) {
    const g = f[side],
      [x] = AXES[side];
    STOREYS.forEach((s, j) => {
      const o = box(x - PAVILION, x + PAVILION, s.sill, s.top);
      g.add('trim', M.sides(o, 0.05, DEPTH, { inside: true, blocks: 0 }));
      surround(g, x, PAVILION, s.sill, s.top, { jamb: 0.29, head: 0.24, z: 0.05 });
      if (j) g.add('trim', M.moulding(CORBEL.map(([a, b]) => [a * 0.9, b * 0.7]), [[x - 1.63, 0.05], [x + 1.63, 0.05]], { y: s.sill - 0.17, blocks: 0 }));
      sash(g, x, PAVILION, s.sill, s.top, { bar: j < 3 ? [8.9, 14.05, 17.8][j] : undefined, posts: [x - 0.47, x + 0.47], storey: j, z: DEPTH + 0.05, seed: side === 'L' ? 3 : 5 });
      if (g.near && j) g.put('matte', GREEN, wire([0.12, 0.24].map(v => [[x - PAVILION, s.sill + v], [x + PAVILION, s.sill + v]]), { w: 0.02, d: 0.02, z: DEPTH + 0.12 }));
    });
  }
  terrace(h, 1, 'P', 'C');
  terrace(h, 3, 'C', 'G');
}

/** Balcony with 3, 15 and 3 stone balusters round the pavilion between two corners of the front. */
function terrace(h, i, before, after) {
  const out = 0.5,
    reach = 0.86,
    line = o => [spot(before, SIDES[before].length - reach - o + out, 0), spot(before, SIDES[before].length - reach - o + out, o), mitre(i, o), mitre(i + 1, o), spot(after, reach + o - out, o), spot(after, reach + o - out, 0)],
    y = 6.07;
  h.add('trim', M.moulding(SLAB, line(out - 0.1), { y: y - 0.26, blocks: 0 }), M.prism(line(out - 0.1).reverse(), y - 0.26, y, { blocks: 0, bottom: true }));
  const bar = (t, y0, y1) => M.moulding([[0, 0], [t, 0], [t, y1 - y0], [0, y1 - y0], [0, 0]], line(out - 0.06 - t), { y: y0, blocks: 0 });
  h.add('trim', bar(0.2, y, y + 0.27), bar(0.24, y + 0.85, y + 1.02));
  const path = line(out - 0.16),
    post = ([px, pz], w) => h.add('trim', M.put(M.block(w, 0.58, 0.2, { bevel: 0 }), { rot: [0, (SIDES[before].ang + SIDES[after].ang) / 2, 0], at: [px, y + 0.27, pz] }));
  for (const p of path.slice(1, 5)) post(p, 0.26);
  for (const [a, b, n] of [[path[1], path[2], 3], [path[2], path[3], 15], [path[3], path[4], 3]]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      gap = n > 3 ? 0.34 : 0.17;
    for (let j = 0; j < n; j++) {
      const t = (gap + ((l - 2 * gap) * (j + 0.5)) / n) / l,
        at = [a[0] + (b[0] - a[0]) * t, y + 0.27, a[1] + (b[1] - a[1]) * t];
      h.add('trim', h.near ? M.put(baluster(0.58, 0.075, 'vase', 8), { at }) : M.put(M.block(0.1, 0.58, 0.1, {}), { at }));
    }
  }
}

/** The middle window of the first floor on the cut corner: fluted pilasters, a frieze with a shield, nine corbels under the balcony above. */
function noble(f) {
  const x = AXES.C[1],
    { y, top } = STOREYS[0],
    out = 1.62;
  f.add('trim', plate([[x - out, y], [x - WIDE, y], [x - WIDE, top], [x + WIDE, top], [x + WIDE, y], [x + out, y], [x + out, 10.99], [x - out, 10.99]], 0, 0.06));
  for (const s of [-1, 1]) {
    const c = x + s * 1.44;
    f.add('trim', stone(c - 0.21, c + 0.21, y, 7.55, 0.03, 0.2, { bevel: 0 }), stone(c - 0.17, c + 0.17, 7.55, 10.2, 0.03, 0.15, { bevel: 0 }), stone(c - 0.23, c + 0.23, 10.55, 10.68, 0.03, 0.24, { bevel: 0 }), stone(c - 0.19, c + 0.19, 10.2, 10.55, 0.03, 0.17, { bevel: 0 }));
    if (!f.near) continue;
    f.add('trim', ...[-0.09, 0, 0.09].map(d => M.put(M.rod([[0, 7.7, 0], [0, 10.05, 0]], 0.028, { n: 6 }), { at: [c + d, 0, 0.15] })));
    f.add('trim', ...[-0.1, 0, 0.1].map(d => M.put(acanthus(0.12, 0.3), { at: [c + d, 10.22, 0.17] })), M.moulding([[0, 0], [0.03, 0], [0.04, 0.04], [0, 0.05]], [[c - 0.18, 0.05], [c - 0.18, 0.16], [c + 0.18, 0.16], [c + 0.18, 0.05]], { y: 7.52, blocks: 0 }));
  }
  if (f.near) {
    f.add('trim', M.moulding([[0, 0], [0, 0.03], [0.05, 0.06], [0.1, 0.04], [0.2, 0.05], [0.24, 0.08], [0.27, 0]], [[x - WIDE, y], [x - WIDE, top], [x + WIDE, top], [x + WIDE, y]], { on: 'wall', z: 0.06, blocks: 0, ends: false }));
    f.add('trim', M.put(M.turned([[0.24, 0], [0.24, 0.04], [0.19, 0.06], [0, 0.07]], { n: 20 }), { rot: [M.PI / 2, 0, 0], at: [x, 10.35, 0.06] }), M.put(M.rosette(0.13, { petals: 6 }), { at: [x, 10.35, 0.12] }));
  }
  f.add('trim', stone(x - 1.7, x + 1.7, 10.68, 10.76, 0, 0.26, { bevel: 0 }));
  for (let i = 0; i < 9; i++) scroll(f, x - 1.56 + i * 0.39, 10.99, { w: 0.15, tall: 0.26, out: 0.42, z: 0.04 });
}
