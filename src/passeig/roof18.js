import * as M from '../monument.js';
import { AXES, BACK, CORNERS, FOUNDATION, SIDES, along, arch, mitre, spot } from './corner18.js';
import { ashlar, baluster, box, casement, closed, stone, wire } from './parts.js';
import { roofs as roofscape } from './roof_things.js';
import { ROOFS } from './roofs.js';

const PARAPET = [26.67, 27.4],
  RIDGE = 30.15,
  ROOF = 29.8,
  /** How far the slate stands behind the wall at its foot and at its head. */
  LEAN = [0.45, 1.25],
  TOWER = { side: 0.72, deep: 2.6, top: 31.75, string: 29.62 },
  RAILING = 0x8794a6;

/** Where the slate begins and ends on each long side, clear of the towers. */
const SPAN = {
  P: [0, SIDES.P.length - TOWER.side],
  C: [TOWER.side, SIDES.C.length - TOWER.side],
  G: [TOWER.side, SIDES.G.length],
};

/** Everything above the fifth floor: main cornice, parapet, slate roof with dormers, two towers, flat roof, party walls. */
export function crown(h, f, { eaves, green, iron }) {
  const profile = [[0, 0], [0.06, 0.01], [0.09, 0.08], [0.16, 0.12], [0.16, 0.2], [0.36, 0.22], [0.36, 0.34], [0.4, 0.38], [0.46, 0.48], [0.46, 0.55], [0, 0.6]];
  h.add('trim', M.moulding(profile, along(0, 0.09), { y: eaves, blocks: 0 }));
  for (const side of Object.keys(SIDES)) {
    const { length } = SIDES[side],
      n = Math.round(length / 0.62);
    if (h.near) for (let i = 0; i < n; i++) f[side].add('trim', stone(((i + 0.5) * length) / n - 0.08, ((i + 0.5) * length) / n + 0.08, eaves + 0.06, eaves + 0.21, 0, 0.36, { bevel: 0.01 }));
  }
  for (const side of ['P', 'C', 'G']) {
    const xs = AXES[side];
    breast(f[side], side, xs);
    slates(f[side], side, xs);
    for (const [i, x] of xs.entries()) dormer(f[side], x, green, i + side.charCodeAt(0));
    railing(f[side], side);
  }
  tower(h, f, 1, 'P', 'L', 'C', green, iron);
  tower(h, f, 3, 'C', 'R', 'G', green, iron);
  shell(h);
  h.put('metal', 0x8f9498, M.put(M.rod([[0, ROOF, 0], [0, 35.4, 0]], 0.025, { n: 5 }), { at: [spot('C', 6.95, -2.4)[0], 0, spot('C', 6.95, -2.4)[1]] }));
}

/** The low wall above the cornice, open before each dormer where five balusters stand. */
function breast(f, side, xs) {
  const [y0, y1] = PARAPET,
    half = 0.62,
    { length } = SIDES[side],
    stops = [0, ...xs.flatMap(x => [x - half, x + half]), length];
  for (let i = 0; i < stops.length; i += 2) f.add('trim', stone(stops[i], stops[i + 1], y0, y1 - 0.1, -0.36, 0.02, { bevel: 0 }), stone(stops[i], stops[i + 1], y1 - 0.1, y1, -0.4, 0.07, { bevel: f.near ? 0.015 : 0 }));
  for (const x of xs) {
    f.add('trim', stone(x - half, x + half, y0, y0 + 0.12, -0.3, 0.02, { bevel: 0 }), stone(x - half, x + half, y1 - 0.13, y1 + 0.01, -0.32, 0.08, { bevel: 0 }));
    f.put('matte', 0x22241f, M.face(box(x - half, x + half, y0 + 0.1, y1 - 0.12), { z: -0.27, blocks: 0 }));
    for (let i = 0; i < 5; i++) {
      const u = x + (i - 2) * 0.225;
      f.add('trim', f.near ? M.put(baluster(0.49, 0.075, 'vase', 8), { at: [u, y0 + 0.12, -0.08] }) : stone(u - 0.05, u + 0.05, y0 + 0.12, y1 - 0.12, -0.13, -0.03, { bevel: 0 }));
    }
  }
  const ends = { P: [length - 1.12], C: [1.12, length - 1.12], G: [1.12] }[side];
  for (const u of ends) f.add('trim', stone(u - 0.4, u + 0.4, y1, y1 + 0.42, -0.42, 0.05, { bevel: f.near ? 0.03 : 0 }), stone(u - 0.47, u + 0.47, y1 + 0.42, y1 + 0.62, -0.46, 0.12, { bevel: f.near ? 0.05 : 0 }));
}

/** The steep slope of slate on one side, with holes where the dormers stand, and the zinc edge on top. */
function slates(f, side, xs) {
  const [a, b] = LEAN,
    foot = PARAPET[1] - 0.12,
    tall = RIDGE - foot,
    slope = Math.hypot(tall, b - a),
    [x0, x1] = SPAN[side],
    up = y => ((y - foot) / tall) * slope,
    holes = xs.map(x => box(x - 0.68, x + 0.68, 0.02, up(29.1)));
  f.add('slate', M.put(M.face(box(x0, x1, 0, slope), { holes, blocks: 1 }), { rot: [-Math.atan2(b - a, tall), 0, 0], at: [0, foot, -a] }));
  f.add('trim', M.moulding([[0, 0], [0.08, 0.02], [0.1, 0.1], [0.14, 0.14], [0.14, 0.24], [0, 0.26]], [[x0, -b - 0.03], [x1, -b - 0.03]], { y: RIDGE - 0.02, blocks: 0 }));
}

/** A dormer of stone: two pilasters, a pediment, cheeks that run back into the slate. */
function dormer(f, x, green, seed) {
  const y = PARAPET[1],
    half = 0.6,
    top = 29.0,
    out = 0.94,
    near = f.near;
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [x - out, x - half] : [x + half, x + out];
    f.add('trim', stone(a, b, y, top + 0.18, -1.15, -0.06, { bevel: 0 }));
    if (near) f.add('trim', stone(x + s * 0.8 - 0.1, x + s * 0.8 + 0.1, y, top - 0.12, -0.08, 0, { bevel: 0.01 }), stone(x + s * 0.8 - 0.14, x + s * 0.8 + 0.14, top - 0.12, top, -0.08, 0.04, { bevel: 0.01 }));
  }
  f.add('trim', stone(x - out, x + out, top, top + 0.2, -1.15, -0.04, { bevel: 0 }), stone(x - out - 0.2, x + out + 0.2, top + 0.2, top + 0.34, -1.2, 0.16, { bevel: near ? 0.02 : 0 }));
  const w = out + 0.2,
    base = top + 0.34,
    peak = RIDGE - 0.02;
  f.add('trim', M.put(M.slab([[x - w, base], [x + w, base], [x + 0.02, peak], [x - 0.02, peak]], 1.25, { blocks: 0 }), { at: [0, 0, 0.02] }));
  if (near) f.add('trim', M.moulding([[0, 0], [0, 0.1], [0.05, 0.16], [0.1, 0.17], [0.11, 0]], [[x - w, base], [x, peak], [x + w, base]], { on: 'wall', z: 0, blocks: 0 }));
  casement(f, box(x - half, x + half, y - 0.06, top), {
    z: -0.3,
    frame: { slot: 'matte', hex: green, w: 0.07, d: 0.05 },
    posts: [x],
    rails: [28.45],
    curtain: seed % 3 ? [{ hex: 0xe4e0d5, from: 0.05, to: 0.3 }] : [],
    lamp: 0x54402a,
    room: 1.4,
    glass: 0xa3adad,
  });
}

/** The iron railing that runs behind the roof edge. */
function railing(f, side) {
  const [x0, x1] = SPAN[side],
    z = -LEAN[1] - 0.12,
    y0 = RIDGE + 0.2,
    y1 = RIDGE + 0.82,
    pitch = f.near ? 0.16 : 1.4,
    n = Math.round((x1 - x0) / pitch),
    lines = [[[x0, y1], [x1, y1]], [[x0, y0 + 0.04], [x1, y0 + 0.04]]];
  f.put('metal', RAILING, wire(lines, { w: 0.05, d: 0.03, z }), wire(Array.from({ length: n + 1 }, (_, i) => [[x0 + ((x1 - x0) * i) / n, y0 - 0.1], [x0 + ((x1 - x0) * i) / n, y1]]), { w: 0.018, d: 0.01, z: z - 0.004 }));
}

/** A tower over a pavilion: channelled stone with one window, a string course, a blind half-round light with a lattice, a flat cornice. */
function tower(h, f, i, before, side, after, green, iron) {
  const g = f[side],
    { length, lead, trail } = SIDES[side],
    x = AXES[side][0],
    { side: s, deep, top, string } = TOWER,
    y0 = PARAPET[0],
    z = 0.05,
    hole = box(x - 1.0, x + 1.0, 27.1, 29.1),
    r = 0.95,
    light = closed(arch(x, r, 29.99, 29.99 + r - 0.001, 29.98, 20)),
    from = SIDES[before].length - s,
    look = { c: 0.42, l: 0, d: 0.022, joint: 0x83796a, z };
  ashlar(g, 'trim', -lead * z, length + trail * z, y0, string, [hole], look);
  ashlar(f[before], 'trim', from, SIDES[before].length + lead * z, y0, string, [], look);
  ashlar(f[after], 'trim', -trail * z, s, y0, string, [], look);
  g.add('trim', M.face(box(-lead * z, length + trail * z, string, top), { z, holes: [light], blocks: 0 }), M.sides(light, z, -0.16, { inside: true, blocks: 0 }), M.face(light, { z: -0.12, blocks: 0, tint: 0xc9bfae }), M.sides(hole, z, -0.3, { inside: true, blocks: 0 }));
  f[before].add('trim', M.face(box(from, SIDES[before].length + lead * z, string, top), { z, blocks: 0 }));
  f[after].add('trim', M.face(box(-trail * z, s, string, top), { z, blocks: 0 }));

  const ring = o => [spot(before, from - o, o), mitre(i, o), mitre(i + 1, o), spot(after, s + o, o)],
    tail = [spot(after, s, -deep), spot(before, from, -deep)],
    [a, b] = [spot(before, from, z), spot(after, s, z)],
    wall = (p, q) => M.surface([ROOF - 3.2, top].map(y => [p, q].map(([u, v]) => [u, y, v])));
  h.add('trim', wall(tail[1], a), wall(b, tail[0]), wall(tail[0], tail[1]));
  const cap = [...ring(z), ...tail];
  h.add('trim', M.moulding([[0, 0], [0.05, 0.01], [0.08, 0.08], [0.14, 0.1], [0.14, 0.17], [0, 0.2]], [tail[1], ...ring(z), tail[0]], { y: string, blocks: 0 }));
  h.add('trim', M.moulding([[0, 0], [0.06, 0.02], [0.1, 0.1], [0.2, 0.14], [0.22, 0.24], [0.22, 0.32], [0, 0.35]], cap, { y: top, blocks: 0, closed: true }));
  h.add('wall', M.prism(cap.slice().reverse(), top + 0.2, top + 0.34, { blocks: 0 }));
  if (h.near) {
    const lattice = [];
    for (let k = -6; k <= 6; k++)
      for (const w of [-1, 1]) {
        const line = Array.from({ length: 25 }, (_, q) => [x + k * 0.24 + w * q * 0.045, 30.0 + q * 0.045]).filter(([u, v]) => Math.hypot(u - x, v - 29.99) < r - 0.02);
        if (line.length > 1) lattice.push([line[0], line.at(-1)]);
      }
    g.add('trim', wire(lattice, { w: 0.045, d: 0.05, z: -0.06 }), M.moulding([[0, 0], [0, 0.03], [0.06, 0.05], [0.1, 0.03], [0.11, 0]], arch(x, r, 29.99, 29.99 + r - 0.001, 29.98, 20), { on: 'wall', z, blocks: 0 }));
    g.put('paint', iron, M.rod([[x, 30.75, -0.1], [x, 30.62, 0.5], [x, 30.25, 1.05]], 0.03, { n: 6 }));
  }
  g.add('trim', stone(x - 1.12, x + 1.12, 26.96, 27.1, 0, 0.14, { bevel: 0 }));
  casement(g, hole, { z: -0.24, frame: { slot: 'matte', hex: green, w: 0.075, d: 0.06 }, posts: [x - 0.38, x + 0.38], rails: [28.55], room: 1.6, glass: 0xa3adad });
}

/** Flat roofs, party walls that follow the slope of the slate, and the back. */
function shell(h) {
  const foot = -FOUNDATION,
    [a, b] = LEAN,
    low = PARAPET[1] - 0.12,
    end = (side, u, corner, flip) => {
      const p = (o, y) => {
          const [x, z] = spot(side, u, -o);
          return [x, y, z];
        },
        m = new M.Mesh({ blocks: 0 }),
        line = [p(0, foot), [corner[0], foot, corner[1]], [corner[0], ROOF, corner[1]], p(b, RIDGE), p(a, low), p(0, low)];
      m.poly(flip ? line.reverse() : line);
      return m.done();
    },
    wall = (p, q, y0, y1) => M.surface([y0, y1].map(y => [p, q].map(([x, z]) => [x, y, z])));
  h.add('wall', end('P', 0, BACK[1], true), end('G', SIDES.G.length, BACK[0], false));
  h.add('wall', wall(BACK[0], BACK[1], foot, 27.4));
  roofscape(h, ROOFS[18]);
}
