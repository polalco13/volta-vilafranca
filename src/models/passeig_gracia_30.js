import * as M from '../monument.js';
import { guard, railing } from '../passeig/corner_iron.js';
import { AXES, GROUND, OPENINGS, PAVILION, SIDES, STEP, WALL, on, outline } from '../passeig/corner_plan.js';
import { attic, pavilion } from '../passeig/corner_attic.js';
import { bracket, ledge, pilaster, scrolls, stately, surround, window } from '../passeig/corner_windows.js';
import { house } from '../passeig/house.js';
import { FRONTS } from '../passeig/houses.js';
import { box, plate, ring, stone, unbacked, wire } from '../passeig/parts.js';
import { roofs as roofscape } from '../passeig/roof_things.js';
import { ROOFS } from '../passeig/roofs.js';

const SITE = FRONTS[30],
  /** The floors: upper edge of each balcony or string course above the pavement, from the LiDAR. */
  FLOOR = [0, 5.5, 10.33, 14.33, 17.97, 21.35, 24.8],
  TERRACE = 29.25,
  COURSE = 0.2915;

/** The plot by the Cadastre, from the party wall on Passeig de Gràcia backwards round the yard to Carrer de la Diputació. */
const PLOT = [
  [3.85, 0.03], [-3.85, 0.06], [-4.1, 0.34], [-9.25, -1.54], [-9.15, -1.89], [-19.01, -11.49], [-19.6, -11.52], [-21.72, -16.4], [-21.36, -16.63], [-21.9, -32.86],
  [-10.93, -33.22], [1.94, -33.63], [2.41, -25.33], [3.02, -14.49], [1.16, -14.48], [1.51, -7.02], [3.45, -7.03],
];

export const meta = {
  id: 'passeig_gracia_30',
  name: 'Passeig de Gràcia 30',
  about: 'The corner house with Carrer de la Diputació, its cut corner held between two narrow fronts with pediments, in yellow ashlar with green shutters.',
  kind: 'landmark',
  album: false,
  reach: 60,
  footing: false,
  fronts: 48,
  at: SITE.at,
  covers: [PLOT.map(([x, z]) => SITE.plan(x, z))],
  solid: [PLOT.map(([x, z]) => SITE.plan(x, z))],
};

const STONES = {
    wall: ['limestone', { color: 0xcfbd98, color2: 0xbaa882, relief: 0.45, vary: 0.1, dirt: 0.5, far: { color: 0xc2b18c } }],
    cut: ['limestone', { color: 0xcdc2ac, color2: 0xb7aa92, relief: 0.45, vary: 0.07, dirt: 0.6, far: { color: 0xc3b496 } }],
    base: ['limestone', { color: 0xbdb4a2, color2: 0xa79d8b, relief: 0.4, vary: 0.06, dirt: 0.45, far: { color: 0xb2a48f } }],
    granite: ['granite', { color: 0x33322c, color2: 0x24231e, relief: 0.25, vary: 0.1, dirt: 0.3, far: { color: 0x2d2c27 } }],
    back: ['render', { color: 0xc4b08d, color2: 0xa8936f, dirt: 0.55, far: { color: 0xb29d7b } }],
  },
  GREY = 0xe4e0dc,
  OCHRE = 0xfff1d6,
  SHADE = 0xb7a99c,
  { PI } = M;

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, STONES);
  ground(h);
  h.rise(0.42);
  cornice(h);
  walls(h);
  strings(h);
  corner(h);
  narrow(h, SIDES.west, AXES.west[0], ['ajar', 'shut', 'shut', 'shut']);
  narrow(h, SIDES.east, AXES.east[0], ['open', 'shut', 'open', 'open']);
  long(h, SIDES.diputacio, AXES.diputacio, [['open', 'shut', 'shut', 'shut', 'shut'], ['open', 'shut', 'shut', 'ajar', 'shut'], ['ajar', 'shut', 'shut', 'shut', 'ajar']], true);
  long(h, SIDES.gracia, AXES.gracia, [['open', 'shut', 'ajar', 'shut', 'open'], ['open', 'shut', 'ajar', 'open', 'open']]);
  narrow(h, SIDES.diputacio, AXES.pavilion[0], ['shut', 'shut', 'shut', 'shut'], 0.1);
  first(h);
  top(h);
  body(h);
  return h.done();
}

const local = (side, [x, z]) => {
    const [a, b] = side.to(0);
    return (x - a) * side.u[0] + (z - b) * side.u[1];
  },
  /** The line `deep` behind the walls from right to left, to close a slab that lies on them. */
  inside = deep => [SIDES.diputacio, SIDES.corner, SIDES.gracia].flatMap(side => [side.to(0, -deep), side.to(side.width, -deep)]).reverse(),
  between = (side, points) => points.map(p => local(side, p));

/** Dressed courses with sunk joints in a rectangle, cut round `holes` [x0, x1, y0, y1] and their stones (`clear`). long: length of a stone, 0 for level joints only. */
function courses(s, name, [x0, x1, y0, y1], holes, { c = COURSE, long = 0.92, clear = [], joint = 0x8f7549, d = 0.023, tint } = {}) {
  const open = holes.filter(o => o[2] <= y0 + 1e-3).sort((a, b) => a[0] - b[0]),
    shut = holes.filter(o => o[2] > y0 + 1e-3),
    low = open.flatMap(([a, b, , t]) => [[a, y0], [a, t], [b, t], [b, y0]]);
  s.add(name, M.fine(M.face([[x0, y0], ...low, [x1, y0], [x1, y1], [x0, y1]], { z: 0, blocks: 0, tint, holes: shut.map(([a, b, t, u]) => box(a, b, t, u)) }), 1.6));
  if (s.far) return;
  const m = new M.Mesh({ blocks: 0 }),
    all = [...holes, ...clear],
    n = Math.round((y1 - y0) / c),
    z = 0.012,
    strip = (a, b, t, u) => m.quad([a, t, z], [b, t, z], [b, u, z], [a, u, z]);
  for (let j = 0; j <= n; j++) {
    const y = y0 + ((y1 - y0) * j) / n;
    let spans = [[x0, x1]];
    for (const [a, b, t, u] of all) if (y > t && y < u) spans = spans.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, b), q]].filter(([p, q]) => q - p > 0.02));
    for (const [a, b] of spans) strip(a, b, y - d * 0.68, y + d * 0.68);
    if (!long || j === n) continue;
    const top = y + (y1 - y0) / n;
    for (let x = x0 + (j % 2 ? 0.31 : 0.77); x < x1 - 0.1; x += long) if (all.every(([a, b, t, u]) => x < a - 0.03 || x > b + 0.03 || top < t + 0.05 || y > u - 0.05)) strip(x - d / 2, x + d / 2, y, top);
  }
  s.put('plain', joint, m.done());
}

/** The ground floor of the five fronts: smooth stone with wide shop windows, piers with level joints on black granite at the narrow fronts. */
function ground(h) {
  const line = outline(GROUND, GROUND.reach),
    [a, b, c, d, e, f, g, i, j, l, m, n] = line,
    foot = -0.6,
    head = 4.9;
  for (const [p, q] of [[b, c], [d, e], [f, g], [i, j], [l, m]]) h.add('base', M.surface([[[p[0], foot, p[1]], [q[0], foot, q[1]]], [[p[0], head, p[1]], [q[0], head, q[1]]]], { blocks: 0 }));
  const shopfront = (name, [x0, x1], openings) => {
    const s = on(h, SIDES[name], GROUND[name]);
    courses(s, 'base', [x0, x1, foot, head], openings.map(o => (o[2] ? o : [o[0], o[1], foot, o[3]])), { c: 0.61, long: 1.35, joint: 0xa19480, d: 0.008 });
    for (const [p, q, y0, y1] of openings) {
      if (y0 === OPENINGS.door[2]) continue;
      s.add('base', M.sides(box(p, q, y0, y1), 0, -0.62, { inside: true, blocks: 0 }));
      if (s.near) s.add('base', M.moulding([[0.03, 0], [0.03, 0.02], [0.06, 0.035], [0.09, 0.03], [0.12, 0.045], [0.14, 0.04], [0.15, 0]], [[p, y0], [p, y1], [q, y1], [q, y0]], { on: 'wall', z: 0, blocks: 0 }));
      s.add('base', stone(p - 0.1, q + 0.1, y0 - 0.09, y0, -0.05, 0.06, { bevel: 0.01 }));
    }
    return s;
  };
  const main = shopfront('diputacio', between(SIDES.diputacio, [c, d]), OPENINGS.diputacio);
  main.put('matte', 0x3a3631, M.face(box(5.32, 7.38, 0.22, 0.78), { z: 0.006, blocks: 0 }));
  if (h.near) main.put('matte', 0x5a544c, wire(Array.from({ length: 9 }, (_, q) => [[5.36, 0.27 + q * 0.058], [7.34, 0.27 + q * 0.058]]), { w: 0.02, d: 0.02, z: 0.02 }));
  shopfront('gracia', between(SIDES.gracia, [m, n]), OPENINGS.gracia);
  entrance(shopfront('corner', between(SIDES.corner, [g, i]), [...OPENINGS.corner, OPENINGS.door]));

  const pier = (name, [x0, x1], [p, q, , t]) => {
    const s = on(h, name === 'pavilion' ? SIDES.diputacio : SIDES[name], GROUND[name]);
    courses(s, 'base', [x0, x1, foot, 4.52], [[p, q, foot, t]], { c: 0.3012, long: 0, joint: 0x7d7264, d: 0.022 });
    s.add('base', M.face(box(x0, x1, 4.52, head), { z: 0, blocks: 0 }), M.sides(box(p, q, foot, t), 0, -0.62, { inside: true, blocks: 0 }));
    s.add('base', stone(p - 0.02, q + 0.02, foot, name === 'pavilion' ? 0.26 : STEP, -0.62, 0, { bevel: 0 }));
    for (const [u, v] of [[x0, p], [q, x1]]) {
      s.add('granite', stone(u - 0.03, v + 0.03, foot, 1.62, -0.6, 0.07, { bevel: 0.01 }), stone(u - 0.07, v + 0.07, 1.62, 1.82, -0.62, 0.12, { bevel: 0.03 }));
      if (s.near) s.add('granite', stone(u - 0.05, v + 0.05, foot, 0.42, -0.6, 0.09, { bevel: 0.015 }));
    }
  };
  pier('pavilion', between(SIDES.diputacio, [a, b]), OPENINGS.pavilion);
  pier('west', between(SIDES.west, [e, f]), OPENINGS.west);
  pier('east', between(SIDES.east, [j, l]), OPENINGS.east);
}

/** The house door in the middle of the cut corner: strips of veined marble, a stepped frame and two bronze leaves of four starred squares. */
function entrance(s) {
  const [x0, x1, y0, y1] = OPENINGS.door,
    mid = (x0 + x1) / 2,
    back = -0.5,
    BRONZE = 0x8a7c72,
    MARBLE = 0xc9c0b6;
  s.add('base', M.sides(box(x0, x1, y0, y1), 0, back, { inside: true, blocks: 0 }), stone(x0 - 0.25, x1 + 0.25, -0.6, y0, back, 0.16, { bevel: 0.02, tint: 0xffffff }));
  for (const [r, z] of [[0.2, 0.05], [0.1, 0.09]]) s.add('base', plate([[x0 - r, y0], [x0, y0], [x0, y1], [x1, y1], [x1, y0], [x1 + r, y0], [x1 + r, y1 + r], [x0 - r, y1 + r]], z - 0.05, 0.05, {}));
  for (const k of [-1, 1]) {
    const x = mid + k * 1.62;
    s.put('plain', MARBLE, stone(x - 0.27, x + 0.27, 0.78, 4.88, 0, 0.05, { bevel: 0.005 }));
    s.add('base', stone(x - 0.31, x + 0.31, -0.6, 0.78, 0, 0.09, { bevel: 0.01, tint: 0xffffff }));
  }
  s.add('base', M.moulding([[0.2, 0], [0.2, 0.06], [0.23, 0.08], [0.26, 0.05], [0.29, 0.065], [0.32, 0.06], [0.33, 0]], [[x0, y0], [x0, y1], [x1, y1], [x1, y0]], { on: 'wall', z: 0, blocks: 0 }));
  s.put('matte', 0x211b18, M.face(box(x0, x1, y0, y1), { z: back - 0.04, blocks: 0 }));
  s.put('metal', BRONZE, stone(x0, x1, 3.3, 3.42, back, back + 0.08, { bevel: 0 }), stone(x0, x1, 3.56, 3.62, back, back + 0.07, { bevel: 0 }), stone(x0, x1, y1 - 0.1, y1, back, back + 0.08, { bevel: 0 }), ...[x0, x0 + 0.2, x1 - 0.26, x1 - 0.06].map(x => stone(x, x + 0.06, y0, y1, back, back + 0.07, { bevel: 0 })));
  if (s.near) s.put('metal', BRONZE, wire([[...box(mid - 0.64, mid + 0.64, 3.78, 4.08), [mid - 0.64, 3.78]]], { w: 0.02, d: 0.015, z: back + 0.03 }));
  for (const k of [-1, 1]) {
    const x = mid + k * 0.4,
      half = 0.37,
      tall = (3.24 - y0) / 4;
    s.put('matte', 0x2a221e, M.face(box(x - half, x + half, y0, 3.3), { z: back + 0.02, blocks: 0 }));
    if (s.far) continue;
    for (let i = 0; i < 4; i++) {
      const y = y0 + 0.06 + (i + 0.5) * tall,
        r = half - 0.04,
        t = tall / 2 - 0.03;
      s.put('metal', BRONZE, wire([[[x - r, y - t], [x + r, y - t], [x + r, y + t], [x - r, y + t], [x - r, y - t]]], { w: 0.05, d: 0.04, z: back + 0.07 }), wire([[[x - r, y - t], [x + r, y + t]], [[x - r, y + t], [x + r, y - t]], ring(x, y, 0.2, 16), ...[0, 1, 2, 3].map(q => ring(x + Math.cos((q * PI) / 2) * 0.24, y + Math.sin((q * PI) / 2) * 0.24, 0.055, 8))], { w: 0.018, d: 0.02, z: back + 0.06 }));
      s.put('metal', 0x9a8b80, M.put(M.rosette(0.075, { petals: 8 }), { at: [x, y, back + 0.06] }));
    }
    s.put('gold', 0x9a7a44, stone(mid + k * 0.05 - 0.012, mid + k * 0.05 + 0.012, 1.35, 1.65, back + 0.09, back + 0.13, { bevel: 0 }));
  }
}

const CORNICE = [[0, 0], [0.025, 0], [0.025, 0.06], [0.05, 0.07], [0.05, 0.18], [0.13, 0.2], [0.15, 0.27], [0.19, 0.3], [0.19, 0.38], [0.3, 0.42], [0.32, 0.48], [0.36, 0.53], [0.36, 0.6], [0, 0.62]];

/** The cornice over the ground floor with its row of teeth. It steps out with the narrow fronts and stops at the balcony over the door. */
function cornice(h) {
  const line = outline(GROUND, GROUND.reach),
    y = 4.9,
    mid = AXES.corner[1],
    stop = [SIDES.corner.to(mid - 2.42, GROUND.corner), SIDES.corner.to(mid + 2.42, GROUND.corner)];
  for (const path of [[...line.slice(0, 7), stop[0]], [stop[1], ...line.slice(7)]]) h.add('cut', M.moulding(CORNICE, path, { y, blocks: 0, tint: GREY }));
  h.add('cut', M.prism([...line, ...inside(0.12)], 5.42, 5.515, { blocks: 0, tint: GREY }));
  const s = on(h, SIDES.corner, GROUND.corner);
  s.add('base', M.face(box(mid - 2.42, mid + 2.42, 4.88, 5.44), { z: 0, blocks: 0 }));
  s.add('cut', M.moulding([[0, 0], [0.05, 0.01], [0.06, 0.06], [0.1, 0.09], [0, 0.1]], [[mid - 1.95, 0], [mid + 1.95, 0]], { y: 4.88, blocks: 0, tint: GREY }));
  if (h.far) return;
  const teeth = (p, q) => {
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]),
      u = [(q[0] - p[0]) / long, (q[1] - p[1]) / long],
      n = Math.floor(long / 0.115);
    for (let i = 0; i < n; i++) {
      const v = (i + 0.5) * (long / n);
      h.add('cut', M.put(unbacked(M.block(0.062, 0.1, 0.06, { bevel: 0, tint: SHADE }), { under: true }), { at: [p[0] + u[0] * v - u[1] * 0.075, y + 0.075, p[1] + u[1] * v + u[0] * 0.075], rot: [0, Math.atan2(-u[1], u[0]), 0] }));
    }
  };
  for (const path of [[...line.slice(0, 7), stop[0]], [stop[1], ...line.slice(7)]]) for (let i = 1; i < path.length; i++) teeth(path[i - 1], path[i]);
}

/** Heights of foot and top of the windows floor by floor and their widths. */
const ROWS = [
  { y0: FLOOR[1], y1: 8.87, w: 1.22 },
  { y0: FLOOR[2], y1: 13.3, w: 1.18 },
  { y0: FLOOR[3], y1: 17.12, w: 1.12 },
  { y0: FLOOR[4], y1: 20.58, w: 1.2 },
  { y0: FLOOR[5], y1: 23.9, w: 1.18 },
];
const GATE = { y0: FLOOR[1], y1: 9.17, w: 1.34 },
  /** The fifth floor of the narrow fronts has windows with a sill, not doors. */
  SILL = { y0: 21.98, y1: 23.92, w: 1.46 };

const hole = (x, { y0, y1, w }) => [x - w / 2, x + w / 2, y0, y1],
  dressed = (x, { y0, y1, w }) => [x - w / 2 - 0.34, x + w / 2 + 0.34, y0 - 0.1, y1 + 0.4];

/** The yellow ashlar of the upper floors with its openings, the corner stones of the narrow fronts and the pale strip at the foot of each floor. */
function walls(h) {
  const top = FLOOR[6] + 0.02,
    quoin = [0.42, 0.58],
    ends = width => [[0, 0.5, 5, 25], [width - 0.5, width, 5, 25]];
  const face = (s, from, width, axes, rows, extra = []) => {
    const holes = axes.flatMap(x => rows(x).map(r => hole(x, r)));
    courses(s, 'wall', [from, width, FLOOR[1] - 0.1, top], holes, { clear: [...axes.flatMap(x => rows(x).map(r => dressed(x, r))), ...extra] });
  };
  const { diputacio, west, corner: cut, east, gracia } = SIDES,
    [, door] = AXES.corner;
  face(on(h, diputacio), PAVILION, diputacio.width, AXES.diputacio, () => ROWS);
  face(on(h, gracia), 0, gracia.width, AXES.gracia, () => ROWS);
  face(on(h, cut), 0, cut.width, AXES.corner, x => (x === door ? [GATE, ...ROWS.slice(1)] : ROWS), [[door - 1.9, door + 1.9, 5, 10], [door - 1.15, door + 1.15, 10, 14.1]]);
  const thin = () => [{ ...ROWS[0], y1: 8.95 }, ...ROWS.slice(1, 4), SILL];
  for (const [side, x, out, width] of [[diputacio, AXES.pavilion[0], 0.1, PAVILION], [west, AXES.west[0], 0, west.width], [east, AXES.east[0], 0, east.width]]) {
    const s = on(h, side, out);
    face(s, 0, width, [x], thin, [...ends(width), [x - 1.25, x + 1.25, 8.9, 14.1], [x - 1.25, x + 1.25, 21.4, 24.3]]);
    const n = Math.round((top - FLOOR[1]) / COURSE),
      c = (top - FLOOR[1]) / n;
    if (h.far) for (const [a, b] of [[0, 0.5], [width - 0.5, width]]) s.add('cut', M.face(box(a, b, FLOOR[1], top), { z: 0.03, blocks: 0, tint: GREY }));
    else for (let i = 0; i < n; i++) for (const k of [0, 1]) {
      const long = quoin[i % 2],
        y = FLOOR[1] + i * c;
      s.add('cut', unbacked(stone(k ? width - long : 0, k ? width : long, y + 0.006, y + c - 0.006, -0.02, 0.03, { bevel: 0.008, tint: y > 21.3 ? OCHRE : GREY, piece: (i * 0.37 + k * 0.5) % 1 })));
    }
  }
  h.add('wall', M.surface([[...[WALL[1], WALL[2]].map(([x, z]) => [x, FLOOR[1], z])], [...[WALL[1], WALL[2]].map(([x, z]) => [x, top, z])]], { blocks: 0 }));
}

const BELT = [[0, 0], [0.03, 0], [0.04, 0.03], [0.04, 0.09], [0.1, 0.11], [0.1, 0.16], [0.15, 0.19], [0.16, 0.24], [0, 0.25]],
  CROWN = [[0, 0], [0.04, 0], [0.05, 0.05], [0.05, 0.14], [0.09, 0.16], [0.13, 0.22], [0.2, 0.26], [0.2, 0.31], [0.24, 0.36], [0, 0.37]];

/** The string courses that run round all five fronts, each with its own band: a fret, flutes, flutes, scrolls, and the double one under the attic. */
function strings(h) {
  const run = (profile, y, tint, path = WALL) => h.add('cut', M.moulding(profile, path, { y, blocks: 0, tint }));
  for (const i of [2, 3, 4]) run(BELT, FLOOR[i] - 0.25, GREY);
  run([[0, 0], [0.05, 0.02], [0.06, 0.07], [0.12, 0.1], [0.13, 0.15], [0, 0.16]], FLOOR[5] - 0.14, OCHRE);
  run([[0, 0], [0.03, 0], [0.03, 0.06], [0, 0.07]], 6.35, GREY);
  run([[0, 0], [0.03, 0], [0.05, 0.05], [0.05, 0.1], [0, 0.11]], 24.18, OCHRE);

  const stepped = [];
  for (const [side, axes, from, to] of [[SIDES.diputacio, AXES.pavilion, 0, PAVILION], [SIDES.diputacio, AXES.diputacio, PAVILION], [SIDES.west, AXES.west, 0], [SIDES.corner, AXES.corner, 0], [SIDES.east, AXES.east, 0], [SIDES.gracia, AXES.gracia, 0]]) {
    const base = axes === AXES.pavilion ? 0.1 : 0;
    stepped.push(side.to(from, base));
    for (const x of axes) stepped.push(side.to(x - 1.06, base), side.to(x - 1.06, base + 0.09), side.to(x + 1.06, base + 0.09), side.to(x + 1.06, base));
    if (to || side === SIDES.gracia) stepped.push(side.to(to ?? side.width, base));
  }
  run(CROWN, FLOOR[6] - 0.25, OCHRE, stepped);
  h.add('cut', M.prism([...stepped, ...inside(0.7)], FLOOR[6], FLOOR[6] + 0.115, { blocks: 0, tint: OCHRE }));
  if (h.far) return;

  for (const [name, side] of Object.entries(SIDES)) {
    const s = on(h, side, 0),
      from = name === 'diputacio' ? PAVILION : 0,
      band = (y0, y1, tint) => s.add('cut', M.face(box(from, side.width, y0, y1), { z: 0.014, blocks: 0, tint })),
      marks = (y0, y1, step, wide, hex) => {
        const m = new M.Mesh({ blocks: 0 });
        for (let x = from + step / 2; x < side.width; x += step) m.quad([x - wide / 2, y0, 0.018], [x + wide / 2, y0, 0.018], [x + wide / 2, y1, 0.018], [x - wide / 2, y1, 0.018]);
        s.put('plain', hex, m.done());
      };
    band(9.82, 9.99, GREY);
    marks(9.87, 9.95, 0.115, 0.05, 0x8c8073);
    for (const y of [13.93, 17.57]) {
      band(y, y + 0.13, GREY);
      marks(y + 0.02, y + 0.11, 0.062, 0.022, 0x8c8073);
    }
    band(21.02, 21.21, OCHRE);
    scrolls(s, from + 0.1, side.width - 0.1, 21.115, 0.07, OCHRE);
    for (const i of [2, 3]) {
      band(FLOOR[i], FLOOR[i] + 0.3, GREY);
      for (let x = from + 0.2; x < side.width - 0.1; x += 0.38) s.add('cut', unbacked(stone(x - 0.055, x + 0.055, FLOOR[i] - 0.23, FLOOR[i] - 0.14, 0.03, 0.12, { bevel: 0, tint: SHADE }), { under: true }));
    }
  }
}

/** A balcony: its slab with moulded edges, blocks or a plain soffit under it, and the railing on three sides. */
function balcony(h, side, x, y, half, { out = 0.45, blocks = 6, kind = 'spade', base = 0, mid = [], flowers = [], tint = GREY } = {}) {
  const s = on(h, side, base),
    a = x - half,
    b = x + half,
    edge = blocks ? [[0, 0], [0.03, 0.01], [0.05, 0.05], [0.09, 0.07], [0.09, 0.13]] : [[0, 0], [0.02, 0.05], [0.05, 0.08], [0.07, 0.15], [0.09, 0.16], [0.09, 0.21]],
    tall = edge.at(-1)[1],
    d = out - 0.09;
  s.add('cut', M.moulding(edge, [[a + 0.09, 0], [a + 0.09, d], [b - 0.09, d], [b - 0.09, 0]], { y: y - tall, blocks: 0, tint }), M.prism([[a + 0.09, d], [b - 0.09, d], [b - 0.09, 0], [a + 0.09, 0]], y - tall, y - tall + 0.02, { blocks: 0, bottom: true, tint: SHADE }), M.prism([[a, out], [b, out], [b, 0], [a, 0]], y - 0.02, y, { blocks: 0, tint }));
  if (blocks) for (let i = 0; i < blocks; i++) {
    const at = a + 0.24 + ((2 * half - 0.48) * i) / (blocks - 1);
    if (h.far) break;
    s.add('cut', unbacked(stone(at - 0.055, at + 0.055, y - tall - 0.13, y - tall, 0, d - 0.03, { bevel: 0.01, tint: SHADE }), { under: true }));
  }
  if (h.far && blocks) s.add('cut', stone(a + 0.2, b - 0.2, y - tall - 0.1, y - tall, 0, d - 0.1, { bevel: 0, tint: SHADE }));
  const e = out - 0.06;
  railing(h, [side.to(a + 0.06, base), side.to(a + 0.06, base + e), side.to(b - 0.06, base + e), side.to(b - 0.06, base)], y, { kind, posts: mid.map(v => v + e), flowers: flowers.map(v => v + e), tall: kind === 'plain' ? 0.93 : 0.96 });
}

/** The middle fronts of the cut corner: three bays, the middle one richer over the house door. */
function corner(h) {
  const side = SIDES.corner,
    s = on(h, side),
    [l, m, r] = AXES.corner,
    states = { [l]: ['open', 'ajar', 'ajar', 'shut', 'shut'], [m]: ['', 'shut', 'ajar', 'ajar', 'shut'], [r]: ['open', 'shut', 'open', 'open', 'shut'] };
  for (const x of [l, r]) {
    window(s, { x, ...ROWS[0], state: states[x][0], tint: GREY });
    surround(s, { x, ...ROWS[0], tint: GREY, head: 0.36 });
  }
  for (const x of AXES.corner)
    for (const i of [1, 2, 3, 4]) {
      const tint = i === 4 ? OCHRE : GREY;
      window(s, { x, ...ROWS[i], state: states[x][i], tint });
      if (x === m && i === 1) stately(s, { x, ...ROWS[1], tint });
      else surround(s, { x, ...ROWS[i], tint, cap: i < 4, head: i === 4 ? 0.26 : 0.32 });
    }
  for (const x of [l, r]) {
    balcony(h, side, x, FLOOR[2], 1.15);
    balcony(h, side, x, FLOOR[3], 1.08);
    balcony(h, side, x, FLOOR[4], 1.2);
    balcony(h, side, x, FLOOR[5], 1.2, { blocks: 0, kind: 'plain', tint: OCHRE });
  }
  balcony(h, side, m, FLOOR[2], 2.07, { blocks: 9, out: 0.52 });
  balcony(h, side, m, FLOOR[3], 1.5, { blocks: 7 });
  balcony(h, side, m, FLOOR[4], 1.2);
  balcony(h, side, m, FLOOR[5], 1.2, { blocks: 0, kind: 'plain', tint: OCHRE });
  balcony(h, side, m, FLOOR[1] + 0.02, 2.45, { blocks: 10, out: 0.9, mid: [0.5, 0.86, 3.92, 4.28], flowers: [0.68, 4.1] });

  window(s, { x: m, ...GATE, state: 'open', transom: 8.77, tint: GREY });
  const inner = GATE.w / 2,
    jamb = 1.4;
  for (const k of [-1, 1]) {
    s.add('cut', stone(m + k * ((inner + jamb) / 2) - (jamb - inner) / 2, m + k * ((inner + jamb) / 2) + (jamb - inner) / 2, FLOOR[1], 9.17, 0, 0.05, { bevel: 0.006, tint: GREY }));
    for (let i = 0, y = 6.42; y < 9.4; i++, y += COURSE) {
      const long = i % 2 ? 0.4 : 0.54,
        a = k > 0 ? m + jamb : m - jamb - long;
      s.add('cut', stone(a, a + long, y + 0.006, Math.min(9.45, y + COURSE) - 0.006, 0, 0.04, { bevel: 0.01, tint: GREY, piece: (i * 0.37) % 1 }));
      if (h.near) s.put('plain', 0x8d8272, M.face(box(a, a + long, y - 0.007, y + 0.007), { z: 0.043, blocks: 0 }));
    }
    bracket(s, m + k * 1.06, 9.24, { w: 0.13, tall: 0.42, out: 0.2, tint: GREY });
  }
  s.add('cut', stone(m - jamb, m + jamb, 9.17, 9.46, 0, 0.07, { bevel: 0.006, tint: GREY }), ledge([[0, 0], [0.06, 0.01], [0.08, 0.06], [0.14, 0.09], [0.16, 0.17], [0.2, 0.2], [0, 0.22]], m - 1.8, m + 1.8, 9.46, { tint: GREY }), plate(box(m - 1.82, m + 1.82, 9.72, 10.0), 0, 0.035, { tint: GREY }));
  scrolls(s, m - 1.75, m + 1.75, 9.87, 0.1, GREY);
}

/** One of the narrow fronts, or the pavilion at the end of Carrer de la Diputació: one window to a floor, consoles under the second balcony, pilasters at the fifth floor. */
function narrow(h, side, x, states, base = 0) {
  const s = on(h, side, base),
    rows = [{ ...ROWS[0], y1: 8.95 }, ...ROWS.slice(1, 4)];
  rows.forEach((r, i) => window(s, { x, ...r, state: states[i], tint: GREY }));
  surround(s, { x, ...rows[0], cap: false, tint: GREY, head: 0.42 });
  for (const k of [-1, 1]) bracket(s, x + k * 1.08, 9.88, { w: 0.2, tall: 0.42, out: 0.34, tint: GREY });
  s.add('cut', stone(x - 1.27, x + 1.27, 9.88, 10.08, 0, 0.38, { bevel: 0.02, tint: GREY }));
  stately(s, { x, ...rows[1], frieze: 14.05, tint: GREY });
  surround(s, { x, ...rows[2], tint: GREY });
  surround(s, { x, ...rows[3], tint: GREY, head: 0.4 });
  balcony(h, side, x, FLOOR[2], base ? 1.35 : 1.65, { base, blocks: 7, out: 0.5 });
  balcony(h, side, x, FLOOR[3], base ? 1.35 : 1.45, { base });
  balcony(h, side, x, FLOOR[4], 1.28, { base });

  window(s, { x, ...SILL, state: 'shut', lift: 0.36, tint: OCHRE });
  guard(s, x - SILL.w / 2, x + SILL.w / 2, SILL.y0 + 0.02, 0.32, -0.05);
  for (const k of [-1, 1]) {
    pilaster(s, x + k * 1.03, 21.95, 24.12, { tint: OCHRE });
    bracket(s, x + k * 1.03, 21.82, { w: 0.24, tall: 0.3, out: 0.1, tint: OCHRE });
  }
  s.add('cut', stone(x - 1.27, x + 1.27, 21.82, 21.95, 0, 0.16, { bevel: 0.02, tint: OCHRE }), plate([[x - 0.9, 21.95], [x - 0.73, 21.95], [x - 0.73, SILL.y1], [x + 0.73, SILL.y1], [x + 0.73, 21.95], [x + 0.9, 21.95], [x + 0.9, 24.12], [x - 0.9, 24.12]], 0, 0.04, { tint: OCHRE }));
}

/** The plain fronts on the two streets. joined: one balcony along all windows of the fourth floor, as on Carrer de la Diputació. */
function long(h, side, axes, states, joined = false) {
  const s = on(h, side);
  axes.forEach((x, n) => {
    ROWS.forEach((r, i) => {
      const tint = i === 4 ? OCHRE : GREY;
      window(s, { x, ...r, state: states[n][i], tint });
      surround(s, { x, ...r, tint, cap: i < 4, head: i === 4 ? 0.26 : i ? 0.32 : 0.36 });
    });
    balcony(h, side, x, FLOOR[2], 1.15);
    balcony(h, side, x, FLOOR[3], 1.08);
    if (!joined) balcony(h, side, x, FLOOR[4], 1.18);
    balcony(h, side, x, FLOOR[5], 1.18, { blocks: 0, kind: 'plain', tint: OCHRE });
  });
  if (joined) balcony(h, side, (axes[0] + axes.at(-1)) / 2 - 0.14, FLOOR[4], 4.95, { blocks: 26, mid: [4.9] });
}

/** The railings of the first floor that stand on the cornice. Those of the narrow fronts turn the corner on both sides. */
function first(h) {
  const { diputacio, west, corner: cut, east, gracia } = SIDES,
    y = FLOOR[1] + 0.02,
    lip = 0.3,
    outs = Object.fromEntries(Object.entries(GROUND).map(([k, v]) => [k, v + lip])),
    line = outline(outs, GROUND.reach - 0.25),
    short = (side, x, half, out) => railing(h, [side.to(x - half, 0.02), side.to(x - half, out), side.to(x + half, out), side.to(x + half, 0.02)], y, { posts: [0.36 + out, 2 * half - 0.36 + out], flowers: [0.18 + out, 2 * half - 0.18 + out] });
  for (const x of [AXES.corner[0], AXES.corner[2]]) short(cut, x, 1.27, outs.corner);
  short(diputacio, AXES.diputacio[0], 1.3, outs.diputacio);
  short(diputacio, AXES.diputacio[1], 1.3, outs.diputacio);
  short(diputacio, AXES.pavilion[0], 1.9, outs.pavilion);
  short(gracia, AXES.gracia[1], 1.3, outs.gracia);
  railing(h, [diputacio.to(AXES.diputacio[2] - 1.3, 0.02), diputacio.to(AXES.diputacio[2] - 1.3, outs.diputacio), ...line.slice(3, 7), cut.to(1.0, outs.corner), cut.to(1.0, 0.02)], y, { posts: [0.8], flowers: [0.62] });
  railing(h, [cut.to(cut.width - 1.0, 0.02), cut.to(cut.width - 1.0, outs.corner), ...line.slice(7, 11), gracia.to(AXES.gracia[0] + 1.15, outs.gracia), gracia.to(AXES.gracia[0] + 1.15, 0.02)], y, { posts: [0.8], flowers: [0.62] });
}

/** The attic: set back between the narrow fronts, with a block of windows that comes forward again under a heavy cornice. */
function top(h) {
  const { diputacio, west, corner: cut, east, gracia } = SIDES;
  attic(h, diputacio, { axes: AXES.diputacio, from: PAVILION - 0.2, to: diputacio.width - 0.1, tint: OCHRE });
  attic(h, cut, { axes: AXES.corner, from: 0.15, to: cut.width - 0.15, tint: OCHRE });
  attic(h, gracia, { axes: AXES.gracia, from: 0.1, to: gracia.width, tint: OCHRE });
  pavilion(h, west, { x: AXES.west[0], from: 0, to: west.width, tint: OCHRE });
  pavilion(h, east, { x: AXES.east[0], from: 0, to: east.width, tint: OCHRE });
  pavilion(h, diputacio, { x: AXES.pavilion[0], from: 0, to: PAVILION, out: 0.0, tint: OCHRE });
}

/** Party walls, the yard side, the roof terrace and what LiDAR found standing on it. */
function body(h) {
  const { gracia, diputacio } = SIDES,
    skirt = (points, y0, y1) => {
      for (let i = 1; i < points.length; i++) h.add('back', M.surface([[points[i - 1], points[i]].map(([x, z]) => [x, y0, z]), [points[i - 1], points[i]].map(([x, z]) => [x, y1, z])], { blocks: 0 }));
    },
    end = gracia.to(gracia.width),
    start = diputacio.to(0);
  skirt([end, [3.45, -7.03], [1.51, -7.02], [1.16, -14.48], [3.02, -14.49], [2.41, -25.33], [-10.72, -25.05], [-10.93, -33.22], start], -0.6, TERRACE);
  skirt([[2.41, -25.33], [1.94, -33.63], [-10.93, -33.22]], -0.6, 12.3);
  h.add('back', M.prism([[-10.72, -25.05], [2.41, -25.33], [1.94, -33.63], [-10.93, -33.22]], 12.1, 12.3, { blocks: 0, tint: 0xd9a48c }));
  roofscape(h, ROOFS[30]);
}
