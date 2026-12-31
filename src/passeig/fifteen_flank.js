import * as M from '../monument.js';
import { box, casement, stone, wire } from './parts.js';

/** Tints of the render: the pale ground of the painted wall, its ochre fields, the upper block. */
const GROUND = 0xeceadd,
  OCHRE = 0xeecb9c,
  UPPER = 0xf6e6dc,
  RED = 0x9f5a46,
  WHITE = 0xd9d8d1;

const LOW = 24.95,
  TOP = 28.1,
  STEP = -2.65,
  END = -29.6;

/** Fields and ladders painted on the wall over no. 13, [from, to] in metres behind the building line, and the heights of the zones between the bands of lines. */
const LADDERS = [[-3.55, -2.88], [-0.66, -0.06]],
  COLUMNS = [[-6.65, -4.05], [-10.45, -7.85], [-14.25, -11.65], [-18.05, -15.45], [-21.85, -19.25]],
  ZONES = [
    { ladder: [21.25, 24.2], field: [21.42, 23.62] },
    { ladder: [9.2, 20.5], field: [11.95, 20.05] },
  ];

/** Something of a house drawn flat with x = metres behind the building line, turned to the side that looks to the lower numbers and set on the plane x. */
function west(h, x) {
  const set = g => M.put([g].flat(9).filter(Boolean), { rot: [0, -M.PI / 2, 0], at: [x, 0, 0] });
  return {
    near: h.near,
    far: h.far,
    add: (name, ...g) => h.add(name, set(g)),
    put: (slot, hex, ...g) => h.put(slot, hex, set(g)),
    glass: (hex, ...g) => h.glass(hex, set(g)),
  };
}

const outline = ([a, b], [c, d], e = 0) => [...box(a + e, b - e, c + e, d - e), [a + e, c + e]];

/** The painted wall over the roofs of no. 13: ochre fields in red frames, painted ashlar at its edges, one long opening. */
function painted(q) {
  const gap = [-17.3, -11.5],
    high = [25.32, 27.0],
    hole = box(gap[0], gap[1], 25.48, 26.84);
  q.add('wall', M.fine(M.face([[END, -0.6], [0, -0.6], [0, LOW], [STEP, LOW], [STEP, TOP], [END, TOP]], { z: 0.03, holes: [hole], blocks: 0, tint: GROUND }), 1.6));
  q.add('wall', M.sides(hole, 0.03, -0.5, { inside: true, blocks: 0, tint: GROUND }), M.face(hole, { z: -0.5, blocks: 0, tint: 0xb9b2a6 }));
  q.add('trim', stone(END, STEP, TOP, TOP + 0.06, -0.24, 0.07, { bevel: 0, tint: 0xc9c2b4 }), stone(STEP, 0, LOW, LOW + 0.05, -0.2, 0.07, { bevel: 0, tint: 0xc9c2b4 }));
  q.add('wall', M.put(M.face(box(-STEP, -END, 24.0, TOP), { blocks: 0, tint: GROUND }), { rot: [0, M.PI, 0], at: [0, 0, -0.22] }));

  const fields = [
      [[-10.2, -4.05], high],
      [[-24.6, -18.65], high],
      ...ZONES.flatMap(({ field }) => COLUMNS.map(c => [c, field])),
    ],
    frames = [...fields, [[gap[0] - 0.2, gap[1] + 0.2], high]];
  for (const [u, v] of fields) q.add('wall', M.fine(M.face(outline(u, v, 0.16).slice(0, 4), { z: 0.042, blocks: 0, tint: OCHRE }), 1.6));
  const line = (w, ...lines) => q.put('plain', RED, wire(lines, { w, d: 0, z: 0.05 }));
  line(0.085, ...frames.map(([u, v]) => outline(u, v)));
  line(0.045, ...frames.map(([u, v]) => outline(u, v, 0.15)));
  const level = (y, to = 0) => [[END, y], [to, y]];
  line(0.055, level(27.55, STEP), level(24.72), level(24.46), level(24.2), level(20.97), level(20.52), level(11.42, LADDERS[0][0]));
  line(0.11, level(20.77), level(11.22, LADDERS[0][0]));

  const rungs = ([a, b], y0, y1, pitch) => Array.from({ length: Math.round((y1 - y0) / pitch) }, (_, i) => [[a, y0 + i * pitch], [b, y0 + i * pitch]]),
    upright = (x, y0, y1) => [[x, y0], [x, y1]];
  line(0.05, ...rungs([-3.55, STEP], 25.05, 27.5, 0.42), upright(-3.55, 25.0, 27.55));
  for (const { ladder: [y0, y1] } of ZONES) line(0.05, ...LADDERS.flatMap(l => [...rungs(l, y0, y1, 0.345), upright(l[0], y0, y1), upright(l[1], y0, y1)]), upright(-2.72, y0, y1));
  for (let i = 0; i < 5; i++) {
    const y = 10.86 - i * 0.42;
    line(0.05, level(y, LADDERS[0][0]), ...Array.from({ length: 21 }, (_, j) => -3.9 - (j + (i % 2) / 2) * 1.2).map(x => upright(x, y, Math.min(y + 0.42, 11.2))));
  }
}

/** The upper block behind the terrace: two rows of windows, white flues and a ventilation duct. */
function upper(q) {
  const y0 = 27.3,
    window = (a, b, c, d, { hex = WHITE, posts = [], blind } = {}) => {
      const o = box(a, b, c, d);
      q.add('wall', M.sides(o, 0.03, -0.16, { inside: true, blocks: 0, tint: UPPER }));
      if (q.near) q.add('trim', stone(a - 0.05, b + 0.05, c - 0.05, c, 0, 0.07, { bevel: 0 }));
      if (blind) q.put('matte', blind, M.face(o, { z: -0.12, blocks: 0 }));
      else casement(q, o, { z: -0.1, frame: { slot: 'paint', hex, w: 0.07, d: 0.05 }, posts, room: 0.6, glass: 0x7f929b });
      return o;
    },
    holes = [
      ...[-17.15, -15.4, -13.15, -10.7].map(a => window(a, a + 0.64, 30.6, 32.1)),
      window(-21.95, -21.35, 31.4, 32.15),
      window(-20.85, -20.35, 31.5, 32.2),
      window(-22.4, -21.75, 28.2, 29.15),
      window(-20.85, -20.15, 28.2, 29.05),
      window(-16.7, -16.35, 27.9, 29.2),
      window(-15.45, -14.6, 27.9, 29.2, { blind: 0x8fb39c }),
      window(-12.85, -12.4, 27.9, 29.1),
      window(-10.75, -9.7, y0 + 0.02, 29.15, { posts: [-10.2] }),
    ];
  q.add('wall', M.fine(M.face(box(-24.4, -10, y0, 33.4), { z: 0.03, holes, blocks: 0, tint: UPPER }), 1.6));
  const pipe = (x, top, foot = y0, r = 0.075) => M.rod([[x, foot, 0.16], [x, top, 0.16]], r, { n: q.near ? 8 : 4 }),
    cowl = (x, top) => M.rod([[x, top, 0.16], [x, top + 0.16, 0.16]], 0.115, { n: 8 });
  const flues = [[-18.85, 35.35], [-18.15, 36.4], [-17.94, 36.15], [-17.73, 35.95], [-17.52, 35.6], [-12.1, 36.05], [-11.88, 36.5]];
  q.put('matte', WHITE, flues.map(([x, top]) => pipe(x, top)));
  q.put('matte', WHITE, M.rod([[-13.2, y0, 0.16], [-13.2, 29.65, 0.16], [-12.75, 29.95, 0.16], [-12.75, 35.4, 0.16]], 0.07, { n: q.near ? 8 : 4 }));
  if (q.far) return;
  q.put('matte', WHITE, flues.map(([x, top]) => cowl(x, top)), M.rod([[-20.7, 30.05, 0.2], [-19.2, 29.2, 0.2], [-18.95, 28.7, 0.16]], 0.1, { n: 8 }));
  q.put('matte', 0x9a988f, [28.9, 30.9, 32.8].map(y => stone(-18.24, -17.42, y, y + 0.04, 0.03, 0.25, { bevel: 0 })), [28.9, 30.9, 32.8].map(y => stone(-12.18, -11.78, y, y + 0.04, 0.03, 0.25, { bevel: 0 })));
  q.add('wall', stone(-11.42, -11.12, y0, 33.2, 0, 0.2, { bevel: 0, tint: 0xe9e6d6 }));
  q.put('plain', 0xa89284, wire([[[-24.4, 33.15], [-10, 33.15]], [[-18.8, 30.55], [-10, 30.55]]], { w: 0.025, d: 0, z: 0.036 }));
}

/** The side of the house over no. 13 as photographs of 2011 to 2019 show it. H: half the width of the front */
export function flank(h, H) {
  painted(west(h, -H));
  upper(west(h, -6.98));
}
