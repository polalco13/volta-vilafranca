import * as M from '../monument.js';
import { house } from '../passeig/house.js';
import { FRONTS } from '../passeig/houses.js';
import { antique, modern } from '../passeig/cluselles.js';
import { interlace } from '../passeig/interlace.js';
import { railings } from '../passeig/iron24.js';
import { bitten, bow, box, casement, plate, scallops, sideways, stone, string, wire } from '../passeig/parts.js';
import { moved, passageSide } from '../passeig/passage24.js';
import { roofs as roofscape } from '../passeig/roof_things.js';
import { ROOFS } from '../passeig/roofs.js';
import { wing } from '../passeig/wing24.js';

const SITE = FRONTS[24],
  W = SITE.width,
  DEEP = 29.5,
  HIGH = 21.9;
/** The plot: the front, the passage on the left, the party wall on the right. */
const PLOT = [
  [-W / 2, 0],
  [W / 2, 0],
  [W / 2, -DEEP],
  [-W / 2 - 1.47, -DEEP],
];
/** The low house behind it. */
const REAR = [
  [-6.53, -29.6],
  [5.18, -29.4],
  [5.47, -41.9],
  [-7.13, -41.7],
];

export const meta = {
  id: 'casa_pere_llibre',
  name: 'Casa Pere Llibre',
  about: 'A house in the taste of the Alhambra, drawn by Domènec Balet in 1872; its twin across the passage was pulled down.',
  kind: 'landmark',
  album: false,
  footing: false,
  fronts: 66,
  reach: 60,
  at: SITE.at,
  covers: [PLOT, REAR].map(P => P.map(([x, z]) => SITE.plan(x, z))),
  solid: [PLOT, REAR].map(P => P.map(([x, z]) => SITE.plan(x, z))),
};

const SAND = 0xbfab94,
  PALE = 0xc6baa6,
  STONES = {
    trim: ['limestone', { color: SAND, color2: 0xab947a, vary: 0.05, dirt: 0.4, far: { color: 0xbfa88c } }],
    pale: ['limestone', { color: PALE, color2: 0xafa28e, vary: 0.05, dirt: 0.45, far: { color: 0xc6bbaa } }],
    braid: ['limestone', { color: PALE, color2: 0xb8ab97, vary: 0.04, dirt: 0.45, pattern: 'braid', ground: 0xa99d8b, tile: 0.13, raise: 1.1, far: { color: 0xbdb19f } }],
    earth: ['render', { color: 0xb47863, color2: 0xa46955, dirt: 0.3, far: { color: 0xc49a75 } }],
    strap: ['render', { color: 0xd2b585, color2: 0xc4a575, dirt: 0.25 }],
    lattice: ['render', { color: 0xcaab7f, color2: 0xbd9d72, dirt: 0.3, pattern: 'lozenge', ground: 0xb08a62, tile: 0.13, far: { color: 0xbf9d72 } }],
    porphyry: ['granite', { color: 0x624e4b, color2: 0x554340, vary: 0.07, dirt: 0.3, course: 0.98, length: 2.6, joint: 0.004, far: { color: 0x594744 } }],
    back: ['render', { color: 0xc4b092, color2: 0xad987b, dirt: 0.6, far: { color: 0xb09c80 } }],
  };
const GREY = 0x83898c,
  FRAME = 0x2b2725,
  VEIL = 0xbfcfc6;

/** Places read from the rectified front are counted from its left end; the house is drawn from its middle. */
const X = v => v - W / 2;

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, STONES, { fine: 0.8 }),
    { near, far } = h,
    frame = { slot: 'paint', hex: FRAME, w: 0.055, d: 0.05 };

  // ---------- the wall: three bays, the middle one a hand's width further out
  const OUT = 0.09,
    MID = [X(2.86), X(7.25)],
    LEVELS = [6.22, 10.12, 13.6, 17.1, 20.42];
  /** The openings of the wall, from the pavement up. Each is a plain hole; plates with arches stand in it. */
  const holes = { side: [], mid: [] };
  const opening = (list, x0, x1, y0, y1) => {
    list.push(box(x0, x1, y0, y1));
    return { x0, x1, y0, y1 };
  };

  /** A field of the esgrafiat in its sunk panel: yellow bands raised on red. */
  const field = (x0, x1, y0, y1, z) => {
    h.add('earth', M.face(box(x0, x1, y0, y1), { z: near ? z - 0.007 : z, blocks: 0 }));
    if (near) h.add('strap', interlace(x0, x1, y0, y1, { z: z - 0.007, d: 0.018, low: y0 > 13.4 }));
  };

  // ---------- windows
  /** A row of slender columns with rings below the capital. */
  const column = (x, y0, y1, z, r = 0.05) => {
    const tall = y1 - y0,
      cap = 0.27;
    h.add(
      'pale',
      M.put(M.turned([[r * 1.7, 0], [r * 1.7, 0.05], [r * 1.25, 0.08], [r * 1.5, 0.12], [r * 1.1, 0.16], [r, 0.2], [r * 0.94, tall * 0.66], [r * 1.2, tall * 0.67], [r * 1.2, tall * 0.69], [r * 0.94, tall * 0.7], [r * 1.2, tall * 0.75], [r * 1.2, tall * 0.77], [r * 0.94, tall * 0.78], [r * 1.2, tall - cap - 0.05], [r * 1.2, tall - cap - 0.02], [r * 0.95, tall - cap]], { n: 12 }), { at: [x, y0, z] }),
      M.put(near ? M.capital('cushion', { r, h: cap, n: 12 }) : M.block(r * 2.6, cap, r * 2.6, {}), { at: [x, y1 - cap, z] })
    );
  };
  /** Glass far back in the wall, with a post in the middle, and pale green curtains on some. */
  const glazing = (hole, z, posts, seed) => {
    const open = 0.3 + 0.2 * k.hash(seed, 7);
    casement(h, box(hole.x0, hole.x1, hole.y0, hole.y1), {
      z,
      frame,
      posts,
      curtain: seed === 1 || k.hash(seed, 5) > 0.25 ? [{ hex: VEIL, from: 0.02, to: open }, { hex: VEIL, from: 1 - open * 0.8, to: 0.98 }] : [],
    });
  };

  /** The balcony of an upper floor: slab, four brackets, and a railing of long hexagons. */
  const balcony = (x, w, y, floor) => {
    const out = 0.52,
      slab = M.plan(w + 0.1, out * 2);
    h.add('trim', M.put(M.moulding([[0, 0], [0.04, 0], [0.04, 0.05], [0.1, 0.09], [0.1, 0.16], [0, 0.16]], slab, { closed: true, blocks: 0 }), { at: [x, y - 0.16, 0] }), M.put(M.block(w + 0.1, 0.16, out * 2, {}), { at: [x, y - 0.16, 0] }));
    for (let i = 0; i < 4; i++) {
      const bx = x + ((i - 1.5) / 3) * (w - 0.34);
      const steps = [
        [0.4, 0.13],
        [0.27, 0.13],
        [0.14, 0.15],
      ];
      let top = y - 0.16;
      for (const [deep, tall] of steps) {
        h.add('trim', near ? M.put(M.corbel(0.17, tall, deep, { simple: true }), { at: [bx, top - tall, 0] }) : stone(bx - 0.085, bx + 0.085, top - tall, top, 0, deep));
        top -= tall;
      }
    }
    railing(x, w, y, out - 0.03, GREY, mesh(w + (out - 0.03) * 2, floor), high(NETS[floor].bands));
  };

  const { railing, starred, mesh, high, NETS } = railings(h);

  /** The raised line that follows a scalloped arch at a finger's distance. */
  const halo = (a, z) => M.moulding('roll', scallops({ ...a, r: a.r + a.deep + 0.045, rise: a.rise + a.deep + 0.045, half: a.half + a.deep + 0.03, deep: 0.012 }), { on: 'wall', out: 0.03, h: 0.03, z, blocks: 0, ends: false });

  // ---------- first floor: one wide window of three arches, two single ones; carved plates of pale stone on free columns
  const F1 = 6.22;
  {
    const z = -0.02,
      spring = 8.62,
      hole = opening(holes.mid, X(3.4), X(6.62), F1, 9.72),
      arches = [
        { x: X(4.03), y: 8.95, r: 0.215, rise: 0.3, foot: spring, half: 0.175, n: 11, deep: 0.035 },
        { x: X(5.01), y: 8.95, r: 0.435, rise: 0.49, foot: spring, half: 0.39, n: 15, deep: 0.05 },
        { x: X(5.99), y: 8.95, r: 0.215, rise: 0.3, foot: spring, half: 0.175, n: 11, deep: 0.035 },
      ];
    h.add('pale', plate(bitten(hole.x0 + 0.17, hole.x1 - 0.17, spring, 9.55, arches.map(scallops)), z - 0.24, 0.26));
    h.add('braid', plate(box(hole.x0, hole.x0 + 0.17, spring, 9.72), z - 0.24, 0.285), plate(box(hole.x1 - 0.17, hole.x1, spring, 9.72), z - 0.24, 0.285), sideways(plate(box(hole.x0 + 0.17, hole.x1 - 0.17, 9.55, 9.72), z - 0.24, 0.285)));
    for (const x of [X(4.52), X(5.5)]) h.add('braid', plate(box(x - 0.075, x + 0.075, spring + 0.02, 9.55), z, 0.045));
    if (near) for (const a of arches) h.add('pale', halo(a, z + 0.02));
    for (const x of [X(3.53), X(4.5), X(5.52), X(6.49)]) {
      h.add('pale', stone(x - 0.15, x + 0.15, spring - 0.09, spring, z - 0.25, z + 0.05), stone(x - 0.11, x + 0.11, spring - 0.17, spring - 0.09, z - 0.2, z));
      column(x, F1, spring - 0.17, z - 0.1, 0.052);
    }
    glazing(hole, z - 0.42, [X(4.5), X(5.52)], 1);
    canopy((hole.x0 + hole.x1) / 2, 9.72);
    starred((hole.x0 + hole.x1) / 2, 3.42, F1 + 0.02, 0.32, 5, true);
  }
  for (const [n, c] of [1.55, 8.5].entries()) {
    const spring = 8.2,
      hole = opening(holes.side, X(c) - 0.86, X(c) + 0.86, F1, 9.45),
      arch = { x: X(c), y: 8.68, r: 0.53, rise: 0.54, foot: spring, half: 0.42, n: 17, deep: 0.055 };
    h.add('pale', plate(bitten(hole.x0 + 0.14, hole.x1 - 0.14, spring, 9.31, [scallops(arch)]), -0.24, 0.24));
    h.add('braid', plate(box(hole.x0, hole.x0 + 0.14, spring, 9.45), -0.24, 0.265), plate(box(hole.x1 - 0.14, hole.x1, spring, 9.45), -0.24, 0.265), sideways(plate(box(hole.x0 + 0.14, hole.x1 - 0.14, 9.31, 9.45), -0.24, 0.265)));
    if (near) h.add('pale', halo(arch, 0));
    for (const s of [-1, 1]) {
      const x = X(c) + s * 0.63;
      h.add('pale', stone(x - 0.16, x + 0.16, spring - 0.09, spring, -0.25, 0.05), stone(x - 0.11, x + 0.11, spring - 0.17, spring - 0.09, -0.2, 0));
      column(x, F1, spring - 0.17, -0.1, 0.055);
    }
    glazing(hole, -0.42, [X(c)], 11 + n);
    starred(X(c), 1.96, F1 + 0.02, 0.32, 3, false);
  }

  // ---------- second to fourth floor
  const SIDES = [1.56, 8.5];
  /** Two narrow arches with a column between them, in a plate; low: what closes the window below */
  const twin = (floor, { x0, x1, y0, top, bites, impost, plateTop, name = 'trim', round: head }) => {
    const hole = opening(holes.mid, x0, x1, y0, plateTop - 0.02),
      z = OUT;
    if (!head) h.add(name, plate(bitten(x0, x1, impost, plateTop, bites), z - 0.24, 0.26));
    h.add('pale', stone(X(5.02) - 0.13, X(5.02) + 0.13, impost - 0.08, impost + 0.02, z - 0.23, z + 0.02));
    column(X(5.02), top, impost - 0.08, z - 0.1, 0.045);
    h.add('trim', stone(x0, x0 + 0.02, y0, impost, z - 0.24, z), stone(x1 - 0.02, x1, y0, impost, z - 0.24, z));
    glazing(hole, z - 0.42, [X(5.02)], floor * 7);
    return hole;
  };
  {
    const y = LEVELS[1] + 0.1,
      hole = twin(2, {
        x0: X(4.13),
        x1: X(5.87),
        y0: y + 0.38,
        top: 11,
        impost: 12.4,
        plateTop: 12.95,
        name: 'pale',
        bites: [X(4.55), X(5.45)].map(x => scallops({ x, y: 12.55, r: 0.32, rise: 0.29, foot: 12.4, half: 0.29, n: 15, deep: 0.028 })),
      });
    const bars = X(5.0);
    h.add('pale', stone(bars - 0.15, bars + 0.15, y + 0.38, 11.02, OUT - 0.2, OUT + 0.02), stone(hole.x0, hole.x1, 10.93, 11, OUT - 0.17, OUT - 0.01));
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) h.add('pale', M.put(M.turned([[0.03, 0], [0.03, 0.05], [0.018, 0.09], [0.036, 0.2], [0.018, 0.33], [0.03, 0.37], [0.03, 0.43]], { n: 8 }), { at: [bars + s * (0.2 + i * 0.095), 10.5, OUT - 0.09] }));
    h.add('braid', plate(box(X(3.93), X(4.13), y + 0.42, 12.95), OUT - 0.02, 0.05), plate(box(X(5.87), X(6.07), y + 0.42, 12.95), OUT - 0.02, 0.05), sideways(plate(box(X(3.93), X(6.07), 12.95, 13.13), OUT - 0.02, 0.05)));
    for (const [n, c] of SIDES.entries()) {
      const hole = opening(holes.side, X(c) - 0.68, X(c) + 0.68, y, 12.82),
        arch = { x: X(c), y: 12.36, r: 0.53, rise: 0.4, foot: 12.02, half: 0.46, n: 11, deep: 0.06 };
      h.add('pale', plate(bitten(hole.x0, hole.x1, 12.02, 12.95, [scallops(arch)]), -0.24, 0.25), stone(hole.x0, hole.x0 + 0.13, 11.93, 12.02, -0.24, 0.03), stone(hole.x1 - 0.13, hole.x1, 11.93, 12.02, -0.24, 0.03));
      h.add('braid', plate(box(hole.x0 - 0.2, hole.x0, y, 12.95), -0.02, 0.05), plate(box(hole.x1, hole.x1 + 0.2, y, 12.95), -0.02, 0.05));
      glazing(hole, -0.4, [X(c)], 21 + n);
      balcony(X(c), 2.12, y, 2);
    }
  }
  {
    const y = LEVELS[2];
    const hole = twin(3, {
      x0: X(4.25),
      x1: X(5.82),
      y0: y,
      top: 13.72,
      impost: 15.62,
      plateTop: 16.35,
      bites: [X(4.57), X(5.5)].map(x => scallops({ x, y: 15.83, r: 0.29, foot: 15.62, half: 0.27, n: 19, deep: 0.02 })),
      round: true,
    });
    const head = [X(4.57), X(5.5)].map(x => bow({ x, y: 15.83, r: 0.47, foot: 15.83, n: 14 }));
    h.add('trim', plate([[X(4.03), 14.02], [hole.x0, 14.02], [hole.x0, 15.62], ...scallops({ x: X(4.57), y: 15.83, r: 0.29, foot: 15.62, half: 0.27, n: 19, deep: 0.02 }), ...scallops({ x: X(5.5), y: 15.83, r: 0.29, foot: 15.62, half: 0.27, n: 19, deep: 0.02 }), [hole.x1, 15.62], [hole.x1, 14.02], [X(6.03), 14.02], [X(6.03), 16.12], ...head[1].slice().reverse().filter(p => p[1] > 16.12), ...head[0].slice().reverse().filter(p => p[1] > 16.12), [X(4.03), 16.12]], OUT - 0.24, 0.27));
    h.put('matte', GREY, M.put(wire(mesh(1.57, 3), { w: 0.016, d: 0.012 }), { at: [X(5.035), y, OUT - 0.12] }));
    muqarnas(X(3.05), X(7.0), 16.72);
    for (const [n, c] of SIDES.entries()) {
      const hole = opening(holes.side, X(c) - 0.64, X(c) + 0.64, y, 16.2),
        arch = { x: X(c), y: 15.58, r: 0.63, foot: 15.38 };
      h.add('trim', plate(bitten(hole.x0 - 0.22, hole.x1 + 0.22, 15.38, 16.45, [bow(arch)]), -0.24, 0.27), stone(hole.x0 - 0.22, hole.x0 + 0.03, y, 15.38, -0.24, 0.03), stone(hole.x1 - 0.03, hole.x1 + 0.22, y, 15.38, -0.24, 0.03));
      glazing(hole, -0.4, [X(c)], 31 + n);
      balcony(X(c), 2.08, y, 3);
    }
  }
  {
    const y = LEVELS[3];
    const hole = twin(4, {
      x0: X(4.25),
      x1: X(5.83),
      y0: y - 0.12,
      top: 17.38,
      impost: 18.98,
      plateTop: 19.73,
      bites: [X(4.57), X(5.51)].map(x => scallops({ x, y: 19.24, r: 0.285, foot: 18.98, n: 19, deep: 0.02 })),
    });
    h.add('trim', stone(X(4.03), hole.x0, y + 0.15, 19.73, OUT - 0.1, OUT + 0.03), stone(hole.x1, X(6.07), y + 0.15, 19.73, OUT - 0.1, OUT + 0.03), stone(X(5.02) - 0.11, X(5.02) + 0.11, y - 0.12, 17.38, OUT - 0.2, OUT));
    h.put('matte', GREY, M.put(wire(mesh(1.57, 4), { w: 0.014, d: 0.012 }), { at: [X(5.035), y - 0.1, OUT - 0.12] }));
    for (const [n, c] of [1.62, 8.55].entries()) {
      const hole = opening(holes.side, X(c) - 0.67, X(c) + 0.67, y, 19.62),
        arch = { x: X(c), y: 18.94, r: 0.67 };
      h.add('trim', plate(bitten(hole.x0 - 0.24, hole.x1 + 0.24, 18.94, 19.74, [bow(arch)]), -0.24, 0.27), stone(hole.x0 - 0.24, hole.x0, y, 18.94, -0.24, 0.03), stone(hole.x1, hole.x1 + 0.24, y, 18.94, -0.24, 0.03));
      glazing(hole, -0.4, [X(c)], 41 + n);
      balcony(X(c), 2.02, y, 4);
    }
  }

  // ---------- the wall itself, its pilasters, panels and strings
  const wall = (x0, x1, z, list) => h.add('trim', M.fine(M.face(box(x0, x1, F1, HIGH - 0.3), { z, holes: list, blocks: 0 }), 1.6), ...list.map(o => M.sides(o, z, z - 0.45, { inside: true, blocks: 0 })));
  wall(X(0), MID[0], 0, holes.side.filter(o => o[0][0] < 0));
  wall(MID[1], X(W), 0, holes.side.filter(o => o[0][0] > 0));
  wall(MID[0], MID[1], OUT, holes.mid);
  for (const s of [0, 1]) h.add('trim', M.surface([[[MID[s], F1, s ? 0 : OUT], [MID[s], F1, s ? OUT : 0]], [[MID[s], HIGH - 0.3, s ? 0 : OUT], [MID[s], HIGH - 0.3, s ? OUT : 0]]], { flip: true }));
  /** The parts of a skirting from a to b that no opening cuts. */
  const beside = (a, b, y0, y1) => {
    const cuts = [...holes.side, ...holes.mid].filter(o => o[0][1] < y1 && o[2][1] > y0 && o[0][0] < b && o[1][0] > a).sort((p, q) => p[0][0] - q[0][0]),
      edges = [a, ...cuts.flatMap(o => [o[0][0], o[1][0]]), b];
    return Array.from({ length: edges.length / 2 }, (_, i) => [edges[i * 2], edges[i * 2 + 1]]).filter(([c, d]) => d - c > 0.01);
  };
  /** One storey: pilasters and a skirting stand proud of the fields of strapwork. */
  const storey = (y0, y1, skirt, fieldsMid, fieldsSide) => {
    const p = 0.045;
    for (const [a, b, z] of [
      [X(0), X(0.17), 0],
      [X(2.66), X(2.86), 0],
      [X(2.9), X(3.08), OUT],
      [X(6.95), X(7.22), OUT],
      [X(7.25), X(7.42), 0],
      [X(9.88), X(W), 0],
    ])
      h.add('trim', plate(box(a, b, y0, y1), z - 0.01, p + 0.01));
    if (skirt > y0) for (const [a, b, z] of [[X(0.17), X(2.66), 0], [X(3.08), X(6.95), OUT], [X(7.42), X(9.88), 0]]) for (const [c, d] of beside(a, b, y0, skirt)) h.add('trim', plate(box(c, d, y0, skirt), z - 0.01, p + 0.008));
    for (const [a, b] of fieldsMid) field(a, b, skirt, y1, OUT + 0.012);
    for (const [a, b] of fieldsSide) field(a, b, skirt, y1, 0.012);
  };
  storey(F1, 9.62, 7.02, [[X(3.08), X(3.4)], [X(6.62), X(6.95)]], [[X(0.17), X(0.69)], [X(2.41), X(2.66)], [X(7.42), X(7.64)], [X(9.36), X(9.88)]]);
  storey(10.3, 13.28, 10.62, [[X(3.08), X(3.93)], [X(6.07), X(6.95)]], [[X(0.17), X(0.68)], [X(2.44), X(2.66)], [X(7.42), X(7.62)], [X(9.38), X(9.88)]]);
  storey(13.72, 16.8, 14.03, [[X(3.08), X(4.03)], [X(6.03), X(6.95)]], [[X(0.17), X(0.7)], [X(2.42), X(2.66)], [X(7.42), X(7.64)], [X(9.36), X(9.88)]]);
  storey(17.2, 20.42, 17.26, [[X(3.08), X(4.03)], [X(6.07), X(6.95)]], [[X(0.17), X(0.71)], [X(2.53), X(2.66)], [X(7.42), X(7.64)], [X(9.46), X(9.88)]]);
  for (const [a, b, c, d] of [[4.03, 6.07, 13.13, 13.28], [4.03, 6.03, 16.12, 16.5], [4.03, 6.07, 19.73, 20.42]]) field(X(a), X(b), c, d, OUT + 0.012);
  for (const [a, b, c, d] of [[0.7, 2.42, 16.45, 16.8], [7.64, 9.36, 16.45, 16.8], [0.71, 2.53, 19.74, 20.42], [7.64, 9.46, 19.74, 20.42], [0.68, 2.44, 12.95, 13.28], [7.62, 9.38, 12.95, 13.28]]) field(X(a), X(b), c, d, 0.012);
  for (const y of [10.02, 13.45, 16.92]) {
    h.add('trim', string('string', X(0), MID[0], y, 0.13, 0.2), string('string', MID[0], MID[1], y, 0.13, 0.2, { z: OUT }), string('string', MID[1], X(W), y, 0.13, 0.2));
    h.add('trim', string('torus', X(0), MID[0], y - 0.12, 0.05, 0.06), string('torus', MID[0], MID[1], y - 0.12, 0.05, 0.06, { z: OUT }), string('torus', MID[1], X(W), y - 0.12, 0.05, 0.06));
  }

  // ---------- frieze, cornice and the parapet with its three open fields
  for (const [a, b, z] of [[X(0), MID[0], 0], [MID[0], MID[1], OUT], [MID[1], X(W), 0]]) {
    h.add('trim', string('cyma', a, b, 20.42, 0.12, 0.26, { z }), string('band', a, b, 21.27, 0.36, 0.09, { z }), string('cornice', a, b, 21.36, 0.5, 0.36, { z }));
    field(a, b, 20.68, 21.27, z + 0.012);
  }
  for (const [c, z] of [[0.1, 0], [1.1, 0], [2.08, 0], [3.06, OUT], [4.08, OUT], [5.1, OUT], [6.12, OUT], [7.1, OUT], [7.82, 0], [9.03, 0], [9.97, 0]])
    for (const [i, [y0, y1, d]] of [[20.7, 20.86, 0.13], [20.88, 21.02, 0.2], [21.04, 21.27, 0.29]].entries()) h.add('trim', stone(X(c) - 0.09, X(c) + 0.09, y0, y1, z, z + d, { bevel: 0.012, piece: i / 3 }));
  for (const [a, b] of [[0, 0.9], [2.62, 3.88], [6.2, 7.5], [9.32, W]]) h.add('trim', stone(X(a), X(b), 21.7, 22.25, -0.38, -0.02));
  for (const [a, b, n] of [[0.9, 2.62, 10], [3.88, 6.2, 14], [7.5, 9.32, 11]]) {
    const pitch = (b - a) / n,
      z = -0.2;
    h.add('trim', stone(X(a), X(b), 22.15, 22.25, -0.38, -0.02, { bevel: 0 }));
    for (let i = 0; i < n; i += near ? 1 : 2) {
      const x = X(a) + (i + 0.5) * pitch;
      if (far) h.add('trim', stone(x - 0.05, x + 0.05, 21.7, 22.15, z, z + 0.05, { bevel: 0 }));
      else h.add('trim', M.put(M.turned([[0.042, 0], [0.042, 0.04], [0.026, 0.06], [0.024, 0.33], [0.034, 0.35], [0.034, 0.37]], { n: 8 }), { at: [x, 21.7, z] }), plate([[x - 0.036, 22.06], [x + 0.036, 22.06], [x + 0.05, 22.1], [x + pitch / 2, 22.155], [x - pitch / 2, 22.155], [x - 0.05, 22.1]], z - 0.05, 0.1));
    }
  }
  for (const [a, b] of [[0.05, 0.9], [2.62, 2.86], [2.93, 3.88], [6.2, 7.2], [7.24, 7.5], [9.32, 10.02]]) h.add('trim', stone(X(a), X(b), 21.7, 22.32, -0.42, 0.06), M.put(M.moulding('cornice', M.plan(X(b) - X(a), 0.48), { closed: true, out: 0.08, h: 0.15, blocks: 0 }), { at: [(X(a) + X(b)) / 2, 22.32, -0.18] }), stone(X(a), X(b), 22.32, 22.49, -0.42, 0.06));
  h.add('trim', string('cornice', X(0), X(W), 22.24, 0.08, 0.13, { z: -0.02 }), stone(X(0), X(W), 22.24, 22.37, -0.42, -0.02));

  // ---------- ground floor of 1950 and 1962: porphyry piers, three deep openings and the two reliefs by Enric Cluselles
  const DOORS = [
    [0.77, 2.83],
    [3.29, 7.13],
    [7.61, 9.65],
  ].map(([a, b]) => box(X(a), X(b), -0.6, 4.65));
  h.add('porphyry', M.fine(M.face(box(X(0), X(W), -0.6, 5.78), { z: 0, holes: DOORS, blocks: 1 }), 1.4), ...DOORS.map(o => M.sides(o, 0, -0.62, { inside: true, blocks: 1 })));
  h.add('trim', string('band', X(0), X(W), 5.78, 0.06, 0.05), string('cavetto', X(0), X(W), 5.83, 0.3, 0.16), stone(X(0) - 0.3, X(W), 5.99, 6.22, -0.3, 0.34, { bevel: 0.015 }));
  for (const [a, b, art] of [[0.76, 3.8, antique], [6.61, 9.63, modern]]) h.add('porphyry', M.put(M.relief(art, { w: b - a, h: 0.74, d: 0.11, back: 0.03, nx: 200, ny: 50 }), { at: [(X(a) + X(b)) / 2, 4.87, 0] }));

  // ---------- the passage front, the party wall, the back and the roof
  const turn = Math.atan2(1.47, DEEP) - M.PI / 2,
    flank = moved(h, g => [g].flat(9).map(q => M.put(q, { rot: [0, turn, 0], at: [X(0), 0, 0] })));
  passageSide(flank, { long: Math.hypot(1.47, DEEP), frame, veil: VEIL });
  wing(flank, k, { frame, veil: VEIL });
  const roof = 21.2;
  h.add('back', M.surface([[[X(W), -0.6, -DEEP], [X(W), -0.6, 0]], [[X(W), roof + 0.7, -DEEP], [X(W), roof + 0.7, 0]]], { flip: true }), M.surface([[[-W / 2 - 1.47, -0.6, -DEEP], [X(W), -0.6, -DEEP]], [[-W / 2 - 1.47, roof + 0.7, -DEEP], [X(W), roof + 0.7, -DEEP]]], { flip: true }));
  const rearward = moved(h, g => [g].flat(9).map(q => M.put(q, { rot: [0, M.PI, 0], at: [0, 0, -DEEP] })));
  for (const y of [10.02, 13.45, 16.92]) rearward.add('back', stone(-W / 2, W / 2 + 1.47, y, y + 0.2, 0, 0.12));
  for (const y of [14.45, 17.9]) {
    const pane = box(2.6, 4.5, y, y + 1.5);
    rearward.put('window', 0x55707c, M.face(pane, { z: 0.01, blocks: 0 }));
    rearward.put('paint', 0xdfe1df, wire([[...pane, pane[0]], [[3.25, y], [3.25, y + 1.5]], [[3.9, y], [3.9, y + 1.5]]], { w: 0.07, d: near ? 0.03 : 0, z: 0.02 }));
    rearward.add('back', stone(2.5, 4.6, y - 0.08, y, 0, 0.08));
  }
  roofscape(h, ROOFS[24]);
  return h.done();

  /** The canopy over the wide window: a plain band, a hollow with eleven shells, and stepped merlons of two sizes on top. y: its foot */
  function canopy(x, y) {
    const z = OUT,
      half = [1.68, 1.72, 1.83],
      out = [0.2, 0.22, 0.34],
      up = [0.16, 0.38, 0.45],
      lean = Math.atan2(out[2] - out[1] - 0.02, up[1] - up[0]);
    h.add('pale', stone(x - half[0], x + half[0], y, y + up[0], z - 0.1, z + out[0], { bevel: 0.01 }));
    h.add('pale', M.put(M.moulding([[0, 0], [out[1], 0], [out[2] - 0.02, up[1] - up[0]], [out[2], up[1] - up[0]], [out[2], up[2] - up[0]], [0, up[2] - up[0]]], [[x - half[0] + 0.2, z - 0.02], [x - half[0] + 0.2, z], [x + half[0] - 0.2, z], [x + half[0] - 0.2, z - 0.02]], { blocks: 0 }), { at: [0, y + up[0], 0] }));
    if (near) for (let i = 0; i < 11; i++) h.add('pale', M.put(shell(0.128), { rot: [lean, 0, 0], at: [x + (i - 5) * 0.292, y + up[0] + 0.018, z + out[1] + 0.002] }));
    const row = [[-1.7, 0.24, 0.3], [-1.35, 0.25, 0.17], [-0.88, 0.45, 0.32], [-0.44, 0.25, 0.17], [0, 0.45, 0.32], [0.44, 0.25, 0.17], [0.88, 0.45, 0.32], [1.35, 0.25, 0.17], [1.7, 0.24, 0.3]];
    for (const [d, w, tall] of row) h.add('pale', M.put(crest(w, tall), { at: [x + d, y + up[2], z + out[2] - 0.03] }));
  }

  /** A shell in a round frame, its hinge below. */
  function shell(r) {
    const n = 14,
      line = Array.from({ length: n + 1 }, (_, i) => {
        const a = -0.9 + ((M.PI + 1.8) * i) / n;
        return [Math.cos(a) * r, r * 0.86 + Math.sin(a) * r];
      }),
      rib = (t, q, z) => {
        const a = 0.12 + (M.PI - 0.24) * t;
        return [Math.cos(a) * q, r * 0.25 + Math.sin(a) * q * 1.55, z];
      },
      ribs = 12;
    return [
      wire([line], { w: 0.022, d: 0.03, z: 0.03 }),
      M.surface([Array.from({ length: ribs + 1 }, (_, i) => rib(i / ribs, 0.012, 0.022)), Array.from({ length: ribs + 1 }, (_, i) => rib(i / ribs, r * 0.92, i % 2 ? 0.026 : 0.008))].reverse(), { blocks: 0, crease: 12 }),
    ];
  }

  /** A stepped merlon with a carved leaf. */
  function crest(w, tall) {
    const steps = 4,
      side = [];
    for (let i = 0; i < steps; i++) side.push([0.5 - i * 0.115, i / steps], [0.5 - i * 0.115, (i + 1) / steps]);
    const shapes = [M.slab([...side, ...side.slice().reverse().map(([a, b]) => [-a, b])].map(([a, b]) => [a * w, b * tall]), 0.075, { blocks: 0, back: true })];
    if (near) {
      const cut = [-1, 1].flatMap(s => [
        [[0, 0.1], [s * 0.2, 0.18], [s * 0.3, 0.42], [s * 0.12, 0.34], [0, 0.1]],
        [[0, 0.34], [s * 0.1, 0.46], [s * 0.13, 0.7], [0, 0.88]],
      ]);
      shapes.push(wire(cut.map(l => l.map(([a, b]) => [a * w, b * tall])), { w: 0.016, d: 0.014, z: 0.014 }));
    }
    return shapes;
  }

  /** The row of small hanging arches under the string of the fourth floor. */
  function muqarnas(x0, x1, y) {
    if (far) return h.add('trim', stone(x0, x1, y - 0.2, y, OUT, OUT + 0.05));
    const n = 20,
      s = (x1 - x0) / n,
      bites = Array.from({ length: n }, (_, i) => bow({ x: x0 + (i + 0.5) * s, y: y - 0.14, r: s * 0.36, foot: y - 0.22, n: 12 }));
    h.add('trim', plate(bitten(x0, x1, y - 0.22, y, bites), OUT, 0.085));
  }
}
