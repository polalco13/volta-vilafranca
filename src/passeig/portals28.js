import * as M from '../monument.js';
import { basket, bow, box, closed, plate, stone, way, wire } from './parts.js';

/** Measures of the ground floor of no. 28 that its shop needs too: x from the middle of the front, y above the pavement. */
export const PORTAL = { x: 5.575, half: 1.525, spring: 3.15, rise: 0.69, haunch: 0.46, back: -0.5 },
  ARCADE = { axes: [-1.61, 0, 1.61], half: 0.675, r: 0.56, spring: 3.34, back: -0.6 },
  PILLARS = [-2.37, -0.805, 0.805, 2.37],
  /** Where the smooth middle part begins, and how far it stands out. */
  MIDDLE = { x: 3.47, z: 0.05 };

const COURSE = 0.4115,
  PLINTH = 0.57,
  IMPOST = 3.04,
  BAND = 0.3,
  TOP = 5.3,
  END = 7.73,
  WOOD = 0x5a2310,
  IRON = 0x2c2a2a,
  /** The shade between the dentils. */
  BED = 0x8d816f,
  /** One block and one gap of the dentils. */
  STEP = 0.113;

const put3 = (g, x, y, z) => M.put(g, { at: [x, y, z] });
const portal = (x, foot = PORTAL.spring) => basket({ x, y: PORTAL.spring, half: PORTAL.half, rise: PORTAL.rise, haunch: PORTAL.haunch, foot, n: 34 });

/** The ground floor of no. 28: two broad portals in channelled stone, a smooth middle with three arches on square pillars. */
export function ground(h) {
  side(h, -1);
  side(h, 1);
  middle(h);
  carriageDoor(h);
  houseDoors(h);
  fittings(h);
}

/** One portal with its jambs, the courses above and the toothed band that runs level and then climbs over the arch. */
function side(h, s) {
  const { near } = h,
    x = s * PORTAL.x,
    [a, b] = s < 0 ? [-END, -MIDDLE.x] : [MIDDLE.x, END],
    l = x - PORTAL.half,
    r = x + PORTAL.half,
    arch = portal(x),
    hood = M.offset(portal(x, IMPOST), -BAND, false),
    gap = near ? 0.024 : 0;
  h.add('base', M.fine(M.face([[a, -0.6], [l, -0.6], [l, PORTAL.spring], ...arch.slice(1, -1), [r, PORTAL.spring], [r, -0.6], [b, -0.6], [b, TOP], [a, TOP]], { z: near ? -0.022 : 0, blocks: 0, tint: near ? 0xa59a88 : 0xffffff }), 1.4));
  h.add('base', M.sides([[l, -0.6], ...portal(x), [r, -0.6]], 0, PORTAL.back, { inside: true, blocks: 0, tint: 0xe6ddcd, skip: (i, j, P) => P[j][1] < -0.5 && P[(j + 1) % P.length][1] < -0.5 }));
  for (const [p, q] of [[a, l], [r, b]]) {
    h.add('base', stone(p - (p === a ? 0 : 0.03), q + (q === b ? 0 : 0.03), -0.6, PLINTH, -0.04, 0.035, { bevel: 0.015 }));
    if (near) for (let i = 0; i < 6; i++) h.add('base', M.piece(plate(box(p, q, PLINTH + i * COURSE + gap / 2, PLINTH + (i + 1) * COURSE - gap / 2), -0.03, 0.03, { bevel: 0.012 }), i * 7 + p));
  }
  if (near) for (let y = IMPOST + BAND, i = 0; y < TOP - 0.05; y += COURSE, i++) for (const p of course(hood, a, b, y + gap / 2, Math.min(TOP, y + COURSE) - gap / 2)) h.add('base', M.piece(plate(p, -0.03, 0.03, { bevel: 0.01 }), i * 11 + p[0][0]));

  const foot = s < 0 ? [[a, IMPOST], [b + 0.02, IMPOST]] : [[a - 0.02, IMPOST], [b, IMPOST]],
    path = [foot[0], ...portal(x, IMPOST), foot[1]];
  h.add('cut', M.moulding([[0, 0], [0, 0.06], [0.03, 0.06], [0.032, 0]], path, { on: 'wall', z: 0, blocks: 0 }), M.moulding([[0.15, 0], [0.152, 0.07], [0.18, 0.075], [0.215, 0.115], [0.255, 0.135], [0.262, 0.15], [0.29, 0.152], [BAND, 0.02], [BAND, 0]], path, { on: 'wall', z: 0, blocks: 0 }));
  h.add('cut', M.moulding([[0.03, 0], [0.03, 0.012], [0.152, 0.012], [0.152, 0]], path, { on: 'wall', z: 0, blocks: 0, tint: near ? BED : 0xe0d6c6 }));
  if (near) h.add('cut', ...teeth(path, 0.012));
}

/** The dentils along a line in the wall, set apart from it to the left of its way. */
function teeth(path, z) {
  const line = way(M.offset(path, -0.092, false)),
    n = Math.round(line.total / STEP),
    one = plate(box(-0.036, 0.036, -0.048, 0.048), 0, 0.052, { bevel: 0.004 });
  return Array.from({ length: n }, (_, i) => {
    const { x, z: y, u, v } = line.at(((i + 0.5) * line.total) / n);
    return M.put(M.copy(one), { rot: [0, 0, Math.atan2(v, u)], at: [x, y, z] });
  });
}

/** What the arch leaves of one course of stone between a and b, y0 and y1. */
function course(hood, a, b, y0, y1) {
  const top = Math.max(...hood.map(p => p[1])),
    peak = hood.findIndex(p => p[1] === top),
    cut = (line, y) => {
      const i = line.findIndex((p, j) => j && (line[j - 1][1] - y) * (p[1] - y) <= 0);
      if (i < 1) return null;
      const [p, q] = [line[i - 1], line[i]],
        t = (y - p[1]) / (q[1] - p[1] || 1e-9);
      return [p[0] + (q[0] - p[0]) * t, y];
    },
    left = hood.slice(0, peak + 1),
    right = hood.slice(peak),
    between = line => line.filter(p => p[1] > y0 + 1e-4 && p[1] < y1 - 1e-4);
  if (y0 >= top) return [box(a, b, y0, y1)];
  const [p, q] = [cut(left, y0), cut(right, y0)];
  if (!p || !q) return [box(a, b, y0, y1)];
  if (y1 > top) return [[[a, y0], p, ...between(left), ...(between(right).length ? between(right).slice(between(left).length && between(right)[0] === between(left).at(-1) ? 1 : 0) : []), q, [b, y0], [b, y1], [a, y1]]];
  return [
    [[a, y0], p, ...between(left), cut(left, y1), [a, y1]],
    [q, [b, y0], [b, y1], cut(right, y1), ...between(right)],
  ];
}

/** An opening of the arcade: straight between the pillars, a narrower arch above. grow: how much wider on all sides. */
export function arcadeOpening(x, foot, grow = 0) {
  const { half, r, spring } = ARCADE,
    w = half + grow;
  return [[x - w, foot], [x + w, foot], [x + w, spring], ...bow({ x, y: spring, r: r + grow, n: 28 }).reverse(), [x - w, spring]];
}

/** The joints of the smooth middle part, which end behind the pillars and the rolls of the arches. */
function joints(h) {
  const { x: m, z } = MIDDLE,
    { axes, half, r, spring } = ARCADE,
    rows = 28,
    pitch = (TOP + 0.6) / rows,
    lines = [],
    reach = y => {
      if (y < IMPOST + 0.3) return half + 0.24;
      const rise = y - spring,
        out = r + 0.25;
      return rise < out ? Math.sqrt(out * out - rise * rise) : 0;
    },
    clear = (x, y) => axes.every(a => Math.abs(x - a) >= reach(y));
  for (let j = 0; j <= rows; j++) {
    const y = -0.6 + j * pitch,
      w = reach(y);
    let from = -m;
    for (const a of w ? axes : []) {
      if (a - w - from > 0.05) lines.push([[from, y], [a - w, y]]);
      from = Math.max(from, a + w);
    }
    lines.push([[from, y], [m, y]]);
    if (j < rows) for (let x = -m + (j % 2 ? 0.27 : 0.53); x < m - 0.1; x += 0.415) if (clear(x, y) && clear(x, y + pitch)) lines.push([[x, y], [x, y + pitch]]);
  }
  h.put('plain', 0x9c907d, wire(lines, { w: 0.007, d: 0.004, z: z + 0.006 }));
}

/** The smooth middle part: wall, pillars with incised panels, caps, three arches of rolls. */
function middle(h) {
  const { near } = h,
    { x: m, z } = MIDDLE,
    holes = ARCADE.axes.map(x => arcadeOpening(x, -0.6));
  h.add('base', M.fine(M.face([[-m, -0.6], ...holes.flatMap(o => [o[0], ...o.slice(1).reverse()]), [m, -0.6], [m, TOP], [-m, TOP]], { z, blocks: 0 }), 1.6));
  if (near) joints(h);
  h.add('base', M.surface([[[-m, -0.6, -0.05], [-m, -0.6, z]], [[-m, TOP, -0.05], [-m, TOP, z]]]), M.surface([[[m, -0.6, z], [m, -0.6, -0.05]], [[m, TOP, z], [m, TOP, -0.05]]]));
  for (const x of ARCADE.axes) {
    h.add('base', M.sides(closed(bow({ x, y: ARCADE.spring, r: ARCADE.r, n: 28 })), z, ARCADE.back, { inside: true, blocks: 0, tint: 0xe6ddcd, skip: (i, j, P) => P[j][1] < ARCADE.spring + 1e-3 && P[(j + 1) % P.length][1] < ARCADE.spring + 1e-3 }));
    h.add('cut', M.moulding([[0, 0], [0, 0.03], [0.03, 0.055], [0.075, 0.06], [0.09, 0.035], [0.105, 0.055], [0.135, 0.085], [0.17, 0.09], [0.185, 0.06], [0.2, 0.09], [0.235, 0.115], [0.265, 0.115], [0.27, 0]], bow({ x, y: ARCADE.spring, r: ARCADE.r, n: 28 }), { on: 'wall', z, blocks: 0, ends: false }));
  }
  const level = [[0, 0], [0.055, 0], [0.055, 0.028], [0.014, 0.03], [0.014, 0.152], [0.06, 0.156], [0.07, 0.18], [0.11, 0.215], [0.13, 0.255], [0.145, 0.262], [0.15, 0.29], [0.02, 0.3], [0, 0.3]];
  for (const [a, b] of [[-m, -2.56], [2.56, m]]) {
    h.add('cut', M.moulding(level, [[a, z], [b, z]], { y: IMPOST, blocks: 0 }));
    if (near) h.add('cut', ...teeth([[a, IMPOST], [b, IMPOST]], z + 0.014), stone(a, b, IMPOST + 0.031, IMPOST + 0.151, z, z + 0.0155, { bevel: 0, tint: BED }));
    h.add('base', stone(a, b, -0.6, PLINTH, 0, z + 0.04, { bevel: 0.015 }));
  }
  for (const x of PILLARS) pillar(h, x);
}

function pillar(h, x) {
  const w = 0.13,
    f = 0.09,
    back = ARCADE.back - 0.05;
  h.add('cut', stone(x - w, x + w, PLINTH - 0.02, IMPOST + 0.3, back, f, { bevel: 0.02 }), stone(x - w - 0.045, x + w + 0.045, -0.6, PLINTH, back, f + 0.04, { bevel: 0.018 }));
  h.add('cut', M.moulding([[0, 0], [0.028, 0], [0.034, 0.025], [0.028, 0.045], [0.002, 0.05], [0.002, 0.11], [0.02, 0.12], [0.034, 0.16], [0.08, 0.205], [0.095, 0.225], [0.095, 0.285], [0, 0.295]], [[x - w, back], [x - w, f], [x + w, f], [x + w, back]], { y: 3.045, blocks: 0 }));
  if (h.far) return;
  const half = 0.052,
    lines = [0, 1, 2].map(i => {
      const a = 0.675 + i * 0.7517,
        b = a + 0.7517;
      return [[x, a], [x + half, a + 0.085], [x + half, b - 0.085], [x, b], [x - half, b - 0.085], [x - half, a + 0.085], [x, a]];
    });
  h.put('plain', 0x85796a, wire(lines, { w: 0.013, d: 0.002, z: f + 0.002 }));
}

/** A running band of S-scrolls along x between a and b, `tall` high on y, as lines for wire(). */
function scrolls(a, b, y, tall) {
  const n = Math.max(2, Math.round((b - a) / (tall * 1.5))),
    step = (b - a) / n,
    lines = [];
  for (let i = 0; i < n; i++) {
    const c = a + (i + 0.5) * step,
      m = y + tall / 2,
      q = step * 0.25,
      r = Math.min(tall * 0.46, q * 1.15),
      half = Array.from({ length: 11 }, (_, j) => {
        const t = j / 10,
          v = M.PI * 0.5 - t * M.PI * 2.3,
          k = r * (0.22 + 0.78 * t);
        return [-q + Math.cos(v) * k * (1 - t * 0.12), Math.sin(v) * k];
      });
    lines.push([...half, ...half.slice().reverse().map(([u, v]) => [-u, -v])].map(([u, v]) => [c + u, m + v]));
  }
  return lines;
}

/** The varnished double door of the left portal with its fan window and iron bars, and the dark hall behind. */
function carriageDoor(h) {
  const { near } = h,
    z = PORTAL.back + 0.02,
    v = q => q - END,
    fan = [[v(0.755), 3.25], [v(3.564), 3.25], [v(3.564), 3.38], ...arcOver(v(0.755), v(3.564), 3.38, 3.72, 24).reverse()],
    leaves = [[v(0.755), v(2.006)], [v(2.31), v(3.564)]],
    holes = [fan, ...leaves.map(([a, b]) => box(a, b, 0.31, 2.95))];
  h.put('timber', WOOD, plate([[-PORTAL.x - 1.56, 0.02], [-PORTAL.x + 1.56, 0.02], ...portal(-PORTAL.x, 0.05).slice(1, -1).reverse().map(([x, y]) => [-PORTAL.x + (x + PORTAL.x) * 1.02, y + 0.03])], z - 0.07, 0.07, { holes }));
  h.put('matte', 0x24211f, stone(-PORTAL.x - 1.53, -PORTAL.x + 1.53, -0.6, 0.08, PORTAL.back - 0.1, -0.02, { bevel: 0 }));
  h.glass(0x2a2725, ...holes.map(o => M.face(o, { z: z - 0.05, blocks: 0 })));
  rollerShutter(h, -PORTAL.x - 1.6, -PORTAL.x + 1.6, z - 0.3);
  if (!near) return;
  h.put('timber', 0x6e2d14, wire([...holes.map(o => [...M.offset(o, 0.035), M.offset(o, 0.035)[0]])], { w: 0.022, d: 0.02, z: z + 0.016 }));
  h.put('timber', 0x2c1710, wire([[[v(2.158), 0.1], [v(2.158), 3.09]], [[v(0.6), 3.09], [v(3.7), 3.09]]], { w: 0.012, d: 0.002, z: z + 0.002 }));
  const bars = [];
  for (const [a, b] of leaves) {
    for (let i = 0; i < 10; i++) bars.push([[a + 0.107 + (i * (b - a - 0.21)) / 9, 0.45], [a + 0.107 + (i * (b - a - 0.21)) / 9, 2.8]]);
    for (const y of [0.45, 2.67, 2.8]) bars.push([[a, y], [b, y]]);
    bars.push(...scrolls(a, b, 0.32, 0.125), ...scrolls(a, b, 2.81, 0.13));
  }
  const n = 25,
    step = (fan[1][0] - fan[0][0]) / n,
    head = x => Math.min(...arcOver(fan[0][0], fan[1][0], 3.38, 3.72, 40).map(([a, b]) => (Math.abs(a - x) < step ? b : 9)));
  for (let i = 1; i < n; i++) {
    const x = fan[0][0] + i * step,
      top = head(x) - 0.075;
    bars.push([[x, 3.25], [x, top]]);
    if (i < n - 1) bars.push(bow({ x: x + step / 2, y: Math.min(top, head(x + step) - 0.075), r: step / 2, n: 8 }));
  }
  h.put('paint', 0x5c544f, wire(bars, { w: 0.013, d: 0.013, z: z - 0.025 }));
  h.put('metal', 0x8f8a80, M.put(M.turned([[0.03, 0], [0.03, 0.02], [0, 0.03]], { n: 12 }), { rot: [M.PI / 2, 0, 0], at: [v(2.06), 1.42, z] }));
}

/** A flat arc from (a, y) over the height `top` to (b, y). */
function arcOver(a, b, y, top, n) {
  const half = (b - a) / 2,
    rise = top - y,
    r = (half * half + rise * rise) / (2 * rise),
    turn = Math.asin(half / r);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = -turn + (2 * turn * i) / n;
    return [(a + b) / 2 + Math.sin(t) * r, top - r + Math.cos(t) * r];
  });
}

/** The closed roller shutter behind the carriage door, black below its pale box. */
function rollerShutter(h, a, b, z) {
  const foot = 0.05,
    box0 = 2.42,
    top = 3.9,
    n = h.near ? 30 : 1,
    pitch = (box0 - foot) / n,
    slats = new M.Mesh({ blocks: 0 }),
    head = new M.Mesh({ blocks: 0 });
  for (let i = 0; i < n; i++) {
    const y = foot + i * pitch;
    slats.quad([a, y, z + 0.018], [b, y, z + 0.018], [b, y + pitch, z], [a, y + pitch, z]);
  }
  head.quad([a, box0, z + 0.05], [b, box0, z + 0.05], [b, top, z + 0.05], [a, top, z + 0.05]);
  h.put('matte', 0x0d0b0a, slats.done());
  h.put('matte', 0x5d534b, head.done());
}

/** An unlit room behind a door: walls and ceiling that get lost in the dark. foot: height of its floor, above the pavement that climbs along the front. */
function hall(h, a, b, top, z, deep, foot = 0.17) {
  if (h.far) return;
  const m = new M.Mesh({ blocks: 0 }),
    e = z - deep;
  m.quad([a, 0, z], [a, 0, e], [a, top, e], [a, top, z]);
  m.quad([b, 0, e], [b, 0, z], [b, top, z], [b, top, e]);
  m.quad([a, 0, e], [b, 0, e], [b, top, e], [a, top, e]);
  h.put('matte', 0x090807, m.done());
  const c = new M.Mesh({ blocks: 0 });
  c.quad([a, top, e], [b, top, e], [b, top, z], [a, top, z]);
  h.put('matte', 0x0e0d0c, c.done());
  const f = new M.Mesh({ blocks: 0 });
  f.quad([a, foot, z], [b, foot, z], [b, foot, e], [a, foot, e]);
  h.put('matte', 0x0c0b0a, f.done());
}

/** The wooden fronts in the three arches: a half-round fan light over a glazed leaf with iron bars. The third belongs to the restaurant, which puts in glass and room. */
function houseDoors(h) {
  const { near } = h,
    z = ARCADE.back + 0.03,
    r = 0.46;
  h.put('matte', 0x3a3835, stone(-2.62, 0.78, -0.6, 0.1, ARCADE.back - 0.1, 0.24, { bevel: 0 }), stone(0.78, 2.4, -0.6, 0.04, ARCADE.back - 0.1, 0.02, { bevel: 0 }));
  ARCADE.axes.forEach((x, i) => {
    const light = closed(bow({ x, y: 3.07, r, n: 20 })),
      leaf = box(x - r, x + r, 0.44, 2.9);
    h.put('timber', WOOD, plate([[x - 0.72, 0.12], [x + 0.72, 0.12], [x + 0.72, 3.36], ...bow({ x, y: 3.34, r: 0.62, n: 24 }).reverse(), [x - 0.72, 3.36]], z - 0.07, 0.07, { holes: [light, leaf] }));
    h.glass(i === 2 ? 0x9aa39e : 0x2c3431, M.face(light, { z: z - 0.05, blocks: 0 }));
    if (i < 2) {
      h.glass(0x222624, M.face(leaf, { z: z - 0.05, blocks: 0 }));
      hall(h, x - 0.75, x + 0.75, 3.9, z - 0.1, 2.6);
    }
    if (!near) return;
    h.put('timber', 0x6e2d14, wire([light, leaf].map(o => [...M.offset(o, 0.03), M.offset(o, 0.03)[0]]), { w: 0.02, d: 0.02, z: z + 0.015 }));
    const bars = [];
    for (let j = 0; j < 9; j++) bars.push([[x - r + 0.06 + j * 0.1, 0.44], [x - r + 0.06 + j * 0.1, 2.9]]);
    for (const y of [0.62, 2.72]) bars.push([[x - r, y], [x + r, y]]);
    for (let j = 1; j < 7; j++) {
      const a = (j * M.PI) / 7;
      bars.push([[x + Math.cos(a) * 0.12, 3.07 + Math.sin(a) * 0.12], [x + Math.cos(a) * r, 3.07 + Math.sin(a) * r]]);
    }
    bars.push(bow({ x, y: 3.07, r: 0.12, n: 10 }), bow({ x, y: 3.07, r: 0.3, n: 14 }));
    h.put('metal', IRON, wire([...bars, ...scrolls(x - r, x + r, 0.46, 0.15)], { w: 0.013, d: 0.013, z: z - 0.025 }));
  });
}

/** What hangs on the wall: the number, the plate that keeps the portal free, a service box, two cameras and a lamp. */
function fittings(h) {
  if (h.far) return;
  const z = MIDDLE.z,
    bronze = 0x9d9276,
    ring = (x, y, a, b, n = 26, from = 0, to = 2 * M.PI) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(from + ((to - from) * i) / n) * a, y + Math.sin(from + ((to - from) * i) / n) * b]);
  const x = -3.25,
    two = [...ring(x + 0.125, 2.03, 0.105, 0.105, 18, M.PI * 0.95, -M.PI * 0.22), [x + 0.005, 1.76], [x + 0.255, 1.76]];
  h.put('metal', bronze, wire([two, ring(x + 0.45, 2.04, 0.085, 0.09), ring(x + 0.45, 1.86, 0.105, 0.112)], { w: 0.05, d: 0.03, z: z + 0.055 }));
  const p = -END + 0.17;
  h.put('paint', 0xe4e4de, plate(box(p, p + 0.31, 2.1, 2.39), 0.0, 0.008), plate(box(p, p + 0.31, 1.96, 2.09), 0.0, 0.008));
  h.put('paint', 0xc9802c, wire([ring(p + 0.155, 2.25, 0.105, 0.105)], { w: 0.035, d: 0, z: 0.0095 }), wire([[[p + 0.085, 2.32], [p + 0.225, 2.18]]], { w: 0.028, d: 0, z: 0.0105 }));
  h.put('paint', 0x5f6f96, M.face(ring(p + 0.155, 2.25, 0.09, 0.09).slice(0, -1), { z: 0.009, blocks: 0 }), wire([[...box(p + 0.01, p + 0.3, 1.97, 2.08), [p + 0.01, 1.97]]], { w: 0.01, d: 0, z: 0.0095 }));
  h.put('paint', 0x25272d, wire([ring(p + 0.06, 2.025, 0.016, 0.026), [[p + 0.09, 2.025], [p + 0.105, 2.025]], [...ring(p + 0.13, 2.035, 0.014, 0.014, 8, M.PI, -0.6), [p + 0.118, 2.0], [p + 0.146, 2.0]], [[p + 0.182, 2.0], [p + 0.182, 2.05], [p + 0.16, 2.014], [p + 0.192, 2.014]], [[p + 0.215, 2.055], [p + 0.215, 2.0]], [[p + 0.215, 2.025], [p + 0.24, 2.027], [p + 0.24, 2.0]]], { w: 0.008, d: 0, z: 0.0095 }));
  h.put('plain', 0xcdc8b9, stone(2.66, 3.4, 0.86, 1.48, z, z + 0.055, { bevel: 0.01 }));
  h.put('plain', 0x9a9486, wire([[...box(2.71, 3.35, 0.91, 1.43), [2.71, 0.91]]], { w: 0.008, d: 0, z: z + 0.0565 }));
  for (const [a, b] of [[1.98, 4.42], [6.95, 4.5]]) h.put('matte', 0x26272a, stone(a - 0.03, a + 0.03, b, b + 0.06, z, z + 0.1, { bevel: 0 }), M.put(M.turned([[0, -0.05], [0.035, -0.035], [0.05, 0], [0.05, 0.03], [0, 0.03]], { n: 12 }), { at: [a, b - 0.01, z + 0.11] }));
  h.put('matte', 0x2b2b2d, M.rod([[7.32, 3.36, 0.1], [7.36, 3.44, 0.32]], 0.012, { n: 5 }), M.put(M.block(0.2, 0.09, 0.13, {}), { rot: [0.5, 0.35, 0], at: [7.34, 3.42, 0.36] }));
}
