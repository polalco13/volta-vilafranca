import { unproject } from '../city.js';
import * as M from '../monument.js';
import { LINE, world } from './frame.js';
import { FRONTS } from './houses.js';
import { acanthus, baluster, bow, box, casement, closed, fan, plate, ring, stone, wire } from './parts.js';

/** The sides of Palau Marcet in the frame of FRONTS[13]: where x = 0 of each lies and the way it runs, to the right as seen from the street. */
export const SIDES = {
  granvia: { at: [-27.82, -43.65], way: [0.0662, 0.9978] },
  corner: { at: [-23.44, -11.43], way: [0.7248, 0.689] },
  passeig: { at: [-7.79, 0.2], way: [1, 0.0096] },
  left: { at: [-26.09, -17.58], way: [0.0662, 0.9978], r: 9.96, turn: 0.7454 },
  right: { at: [-13.46, -1.93], way: [0.7248, 0.689], r: 7.74, turn: 0.7507 },
  flank: { at: [3.15, 0.305], way: [0.0096, -1] },
  overRight: { at: [-7.73, 0.2], way: [0, 1] },
  overLeft: { at: [-26.125, -18.106], way: [0.9978, -0.0662] },
};

/** How far down walls, piers and doorsteps go: the pavement on Gran Via lies 0.31 m under that before the middle of FRONTS[13]. */
export const BASE = -0.75;

/** Colour of the sunk joints of the walls and of the glazed ridges of the roofs. */
export const JOINT = 0x7d5a34,
  RIDGE = 0x35558c;

/** Longest edge of the triangles of a wall in metres: the shade lies on their corners, and a corner behind a pilaster darkens no more than this. */
export const PATCH = 0.55;

/** Place [x, z] on a side: u metres along it and `out` before its wall. */
export function spot(name, u, out = 0) {
  const { at, way, r, turn } = SIDES[name],
    a = Math.atan2(way[1], way[0]);
  if (!r) return [at[0] + way[0] * u - way[1] * out, at[1] + way[1] * u + way[0] * out];
  const t = Math.min(turn, Math.max(0, u / r)),
    b = a - t,
    over = u - t * r,
    c = [at[0] + r * way[1], at[1] - r * way[0]];
  return [c[0] - Math.sin(b) * (r + out) + Math.cos(b) * over, c[1] + Math.cos(b) * (r + out) + Math.sin(b) * over];
}

/** Direction of a side at u, as an angle from x towards z. */
export function heading(name, u = 0) {
  const { way, r, turn } = SIDES[name];
  return Math.atan2(way[1], way[0]) - (r ? Math.min(turn, Math.max(0, u / r)) : 0);
}

/** Cuts the triangles of a shape along upright planes `step` apart, so that it can follow a curve. */
function sliced(g, step) {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  if (max.x - min.x < step * 0.8) return g;
  const names = Object.keys(g.attributes),
    size = names.map(n => g.attributes[n].itemSize),
    index = g.index?.array ?? Array.from({ length: g.attributes.position.count }, (_, i) => i),
    corner = i => names.map((n, k) => Array.from(g.attributes[n].array.subarray(i * size[k], (i + 1) * size[k]))),
    p = names.indexOf('position'),
    mix = (a, b, t) => a.map((v, k) => v.map((q, j) => q + (b[k][j] - q) * t)),
    out = [],
    clip = (poly, x, side) => {
      const kept = [];
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length],
          da = (a[p][0] - x) * side,
          db = (b[p][0] - x) * side;
        if (da >= 0) kept.push(a);
        if (da * db < 0) kept.push(mix(a, b, da / (da - db)));
      });
      return kept;
    };
  for (let i = 0; i < index.length; i += 3) {
    let rest = [corner(index[i]), corner(index[i + 1]), corner(index[i + 2])];
    const xs = rest.map(c => c[p][0]),
      last = Math.max(...xs);
    for (let x = (Math.floor(Math.min(...xs) / step + 1e-6) + 1) * step; x < last - 1e-6 && rest.length > 2; x += step) {
      const piece = clip(rest, x, -1);
      for (let j = 1; j < piece.length - 1; j++) out.push(piece[0], piece[j], piece[j + 1]);
      rest = clip(rest, x, 1);
    }
    for (let j = 1; j < rest.length - 1; j++) out.push(rest[0], rest[j], rest[j + 1]);
  }
  names.forEach((n, k) => {
    const old = g.attributes[n],
      a = new old.array.constructor(out.length * size[k]);
    out.forEach((c, i) => a.set(c[k], i * size[k]));
    g.setAttribute(n, new old.constructor(a, size[k], old.normalized));
  });
  const order = new Uint32Array(out.length).map((_, i) => i);
  if (g.index) g.setIndex(new g.index.constructor(order, 1));
  return g;
}

/** Moves shapes drawn flat (x along the side, z out of the wall) to their place on the house. */
export function placed(name, shapes, step = M.near() ? 0.45 : 1.5) {
  const list = [shapes].flat(9).filter(Boolean);
  for (const g of list) {
    if (SIDES[name].r) sliced(g, step);
    const p = g.attributes.position.array,
      n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) {
      const a = heading(name, p[i]),
        [x, z] = spot(name, p[i], p[i + 2]),
        c = Math.cos(a),
        s = Math.sin(a),
        [u, v] = [n[i], n[i + 2]];
      p[i] = x;
      p[i + 2] = z;
      n[i] = u * c - v * s;
      n[i + 2] = u * s + v * c;
    }
    g.boundingBox = g.boundingSphere = null;
  }
  return list;
}

/** A house from house() on which one draws a single side flat. */
export function side(h, name) {
  const q = {
    near: h.near,
    far: h.far,
    add: (stone, ...g) => (h.add(stone, placed(name, g)), q),
    put: (slot, hex, ...g) => (h.put(slot, hex, placed(name, g)), q),
    glass: (hex, ...g) => (h.glass(hex, placed(name, g)), q),
  };
  return q;
}

/** A level moulding on the wall from x0 to x1, its ends turned back. Near it is cut into short lengths, so that a hidden end darkens only itself. */
export function belt(profile, x0, x1, y, { z = 0, turn = true, ...o } = {}) {
  const n = M.near() ? Math.max(1, Math.round((x1 - x0) / 0.9)) : 1,
    line = Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, z]);
  return M.moulding(profile, turn ? [[x0, z - 0.2], ...line, [x1, z - 0.2]] : line, { y, blocks: 0, ends: turn, ...o });
}

export const FILLET = [[0, 0], [0.03, 0.01], [0.05, 0.05], [0.05, 0.08], [0, 0.09]],
  CROWN = [[0, 0], [0.06, 0.02], [0.08, 0.08], [0.24, 0.12], [0.24, 0.2], [0.3, 0.27], [0.33, 0.33], [0.33, 0.38], [0, 0.4]],
  BAND = [[0, 0], [0.03, 0], [0.03, 0.14], [0.06, 0.16], [0.06, 0.3], [0.1, 0.34], [0.13, 0.4], [0, 0.41]];

/** Smooth wall from x0 to x1 with sunk level joints. holes: openings, those that reach y0 are bitten out. fields: [from, to] of the free wall on which joints are drawn. */
export function courses(q, x0, x1, y0, y1, holes, fields) {
  const open = holes.filter(o => o[0][1] <= y0 + 1e-3).sort((a, b) => a[0][0] - b[0][0]),
    bites = open.flatMap(o => [o[0], ...o.slice(1).reverse()].map(([x, y]) => [x, Math.max(y, y0)])),
    n = Math.round((y1 - y0) / 0.457);
  q.add('wall', M.fine(M.face([[x0, y0], ...bites, [x1, y0], [x1, y1], [x0, y1]], { holes: holes.filter(o => !open.includes(o)), blocks: 0 }), PATCH));
  if (q.near) q.put('plain', JOINT, wire(Array.from({ length: n + 1 }, (_, i) => y0 + ((y1 - y0) * i) / n).flatMap(y => fields.filter(([a, b]) => b - a > 0.05).map(([a, b]) => [[a, y], [b, y]])), { w: 0.03, d: 0.01, z: 0.013 }));
}

/** The smooth wall between ground floor and first floor. It is cut between its mouldings, for a triangle whose three corners lie behind them would turn black in the shade. */
export function plainBand(q, x0, x1, holes) {
  const cuts = q.near ? [7.4, 7.5, 7.64, 7.9, 9.4] : [7.4, 9.4];
  cuts.slice(1).forEach((y1, i) => q.add('wall', M.fine(M.face(box(x0, x1, cuts[i], y1), { z: 0, holes: y1 === 9.4 ? holes : [], blocks: 0 }), PATCH)));
}

/** Carved scrollwork that fills a band from x0 to x1: a wave with leaves, a mask at each end and one in the middle. */
export function scrollwork(q, x0, x1, y0, y1, z, masks = 3) {
  const w = x1 - x0,
    h = y1 - y0;
  if (q.far) return q.add('trim', M.put(M.face(box(x0, x1, y0, y1), { blocks: 0 }), { at: [0, 0, z + 0.03] }));
  q.add('trim', M.put(M.face(box(x0, x1, y0, y1), { blocks: 0, tint: 0xe2dace }), { at: [0, 0, z + 0.006] }));
  const n = Math.max(2, Math.round(w / (h * 0.92))),
    pitch = w / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * pitch,
      way = i % 2 ? 1 : -1,
      ringed = masks && (i === 0 || i === n - 1 || (masks > 2 && i === n >> 1));
    if (ringed) q.add('trim', mask(x, y0 + h * 0.06, h * 0.88, z));
    else q.add('trim', M.put(M.volute(h * 0.36, 0.03, { turns: 1.6, n: 18, side: way }), { at: [x, (y0 + y1) / 2, z + 0.04] }), M.put(M.rosette(h * 0.13, { petals: 5 }), { at: [x, (y0 + y1) / 2, z + 0.04] }), [0.9, 2.5, 4.1, 5.6].map(a => M.put(acanthus(h * 0.13, h * 0.24, { teeth: 2 }), { rot: [0, 0, a], at: [x - Math.sin(a) * h * 0.3, (y0 + y1) / 2 + Math.cos(a) * h * 0.3, z + 0.01] })));
    if (i) q.add('trim', [-1, 1].map(s => M.put(acanthus(h * 0.2, h * 0.42, { teeth: 3 }), { rot: [0, 0, s * 1.1 * way], at: [x - pitch / 2, y0 + h * (0.5 - s * 0.12 * way), z + 0.01] })));
  }
}

/** A small carved face in front view, h high, standing on y. curls: with locks and a beard */
export function mask(x, y, h, z, { grin = 0, curls = true } = {}) {
  const w = h * 0.66,
    g = [
      M.put(M.turned([[0, 0], [w * 0.26, h * 0.06], [w * 0.42, h * 0.3], [w * 0.46, h * 0.56], [w * 0.4, h * 0.82], [w * 0.2, h * 0.96], [0, h]], { n: 14, a0: -M.PI / 2, a1: M.PI / 2 }), { scale: [1, 1, 0.5], at: [x, y, z] }),
      M.put(M.block(w * 0.13, h * 0.26, w * 0.16, { bevel: 0.006 }), { at: [x, y + h * 0.4, z + w * 0.24] }),
    ];
  for (const s of [-1, 1]) {
    g.push(M.put(M.block(w * 0.27, h * 0.05, w * 0.1, { bevel: 0.006 }), { rot: [0, 0, s * (grin ? 0.35 : -0.3)], at: [x + s * w * 0.2, y + h * 0.64, z + w * 0.2] }));
    if (curls) g.push(M.put(M.volute(w * 0.16, 0.03, { turns: 1.4, n: 12, side: s }), { at: [x + s * w * 0.46, y + h * 0.78, z + 0.06] }), M.put(acanthus(w * 0.3, h * 0.4), { rot: [0, 0, s * 2.6], at: [x + s * w * 0.42, y + h * 0.4, z + 0.01] }));
  }
  return g;
}

/** A flat pilaster with a sunk carved shaft, a leaf capital and a pedestal. foot: top of the balcony floor. */
export function pilaster(q, x, { w, foot, knee, neck, top, z = 0, d = 0.12, garland = false }) {
  const a = x - w / 2,
    b = x + w / 2;
  q.add('trim', stone(a - 0.04, b + 0.04, foot, knee - 0.1, z - 0.02, z + d + 0.04, { bevel: 0.01 }), stone(a - 0.08, b + 0.08, knee - 0.1, knee, z - 0.02, z + d + 0.08, { bevel: 0.02 }), stone(a, b, knee, neck, z - 0.02, z + d, { bevel: 0.01 }));
  if (q.far) return q.add('trim', stone(a - 0.06, b + 0.06, neck, top, z - 0.02, z + d + 0.08, { bevel: 0 }));
  const inner = [a + w * 0.2, b - w * 0.2],
    f = z + d;
  q.add('trim', wire([[...box(inner[0], inner[1], knee + 0.12, neck - 0.1), box(inner[0], inner[1], knee + 0.12, neck - 0.1)[0]]], { w: 0.035, d: 0.025, z: f + 0.025 }));
  const tall = neck - knee - 0.3,
    n = Math.max(7, Math.round(tall / (w * 0.36)));
  for (let i = 0; i < n; i++) {
    const y = knee + 0.16 + (tall * i) / n;
    const t = tall / n;
    if (i % 4 === 2) q.add('trim', M.put(M.rosette(w * 0.17, { petals: 6 }), { at: [x, y + t * 0.5, f] }));
    else if (i % 4 === 0) q.add('trim', [-1, 1].map(s => M.put(M.volute(w * 0.12, 0.025, { turns: 1.3, n: 10, side: s }), { at: [x + s * w * 0.14, y + t * 0.5, f + 0.03] })), M.put(acanthus(w * 0.12, t, { teeth: 0 }), { at: [x, y, f] }));
    else q.add('trim', [-1, 1].map(s => M.put(acanthus(w * 0.18, t * 1.1, { teeth: 2 }), { rot: [0, 0, -s * 0.75], at: [x, y, f] })));
  }
  const low = foot + 0.16,
    rise = knee - 0.3 - low;
  if (rise > 0.3) {
    if (garland) for (const s of [-1, 0, 1]) for (let i = 0; i < 5; i++) q.add('trim', M.put(acanthus(w * 0.17, rise * 0.24, { teeth: 0 }), { rot: [0, 0, M.PI], at: [x + s * w * 0.27, low + rise * (1 - i / 5), f + 0.04] }));
    else q.add('trim', M.put(M.shield(w * 0.5, rise * 0.7, { kind: 'plain', d: 0.03 }), { at: [x, low + rise * 0.14, f + 0.04] }), [-1, 1].map(s => M.put(M.volute(w * 0.12, 0.02, { turns: 1.2, n: 10, side: s }), { at: [x + s * w * 0.2, low + rise * 0.9, f + 0.06] })));
  }
  const cap = top - neck;
  q.add('trim', stone(a - 0.02, b + 0.02, neck, neck + 0.05, z - 0.02, f + 0.03, { bevel: 0.01 }), stone(a, b, neck + 0.05, top - 0.07, z - 0.02, f, { bevel: 0 }), stone(a - 0.1, b + 0.1, top - 0.08, top, z - 0.02, f + 0.12, { bevel: 0.015 }));
  q.add('trim', M.put(fan(w * 0.4, cap * 0.66, [-34, 0, 34], { sizes: [0.9, 1, 0.9] }), { at: [x, neck + 0.05, f] }), [-1, 1].map(s => M.put(M.volute(w * 0.17, 0.06, { turns: 1.6, n: 14, side: s }), { at: [x + s * w * 0.42, top - 0.08 - w * 0.17, f + 0.07] })));
}

/** A console under a cornice: an S with a leaf on its back. top: its upper edge. */
export function console(q, x, top, { w = 0.3, tall = 0.62, out = 0.6, z = 0 } = {}) {
  const line = [[0, -tall], [out * 0.22, -tall * 0.98], [out * 0.34, -tall * 0.8], [out * 0.3, -tall * 0.62], [out * 0.42, -tall * 0.42], [out * 0.78, -tall * 0.32], [out * 0.94, -tall * 0.2], [out, 0], [0, 0]];
  q.add('trim', M.put(M.slab(line, w, { blocks: 0, back: true, crease: 45 }), { rot: [0, -M.PI / 2, 0], at: [x - w / 2, top, z] }));
  if (q.far) return;
  q.add('trim', stone(x - w / 2 - 0.03, x + w / 2 + 0.03, top - 0.08, top, z, z + out + 0.04, { bevel: 0.012 }));
  q.add('trim', M.put(acanthus(w * 0.72, tall * 0.5, { curl: 0.08 }), { rot: [0.95, 0, 0], at: [x, top - tall * 0.5, z + out * 0.36] }));
}

/** A low wall of balusters between panelled posts on a balcony. posts: [[from, to], ...], runs: balusters between them, back: how far the sides reach back to the wall. */
export function parapet(q, posts, runs, { y, z, top, back = 0, returns = 3 }) {
  const { near } = q,
    a = posts[0][0],
    b = posts.at(-1)[1],
    d = 0.2,
    foot = y + 0.13,
    cap = top - 0.12,
    path = back ? [[a, back], [a, z], [b, z], [b, back]] : [[a, z], [b, z]];
  const strip = (lo, hi, wide) => M.moulding([[0, 0], [wide, 0], [wide, hi - lo], [-d - wide, hi - lo], [-d - wide, 0], [0, 0]], path, { y: lo, blocks: 0 });
  q.add('rail', strip(y, foot, 0.03), strip(cap, top - 0.05, 0.02), strip(top - 0.05, top, 0.06));
  for (const [l, r] of posts) {
    q.add('rail', stone(l + 0.02, r - 0.02, foot, cap, z - d, z, { bevel: 0 }));
    if (near) q.add('rail', M.put(M.slab(box(l + 0.13, r - 0.13, foot + 0.09, cap - 0.08), 0.03, { bevel: 0.025, blocks: 0 }), { at: [0, 0, z + 0.03] }));
  }
  const one = (x, zz) => M.put(baluster(cap - foot, 0.075, 'vase', 8), { at: [x, foot, zz] });
  posts.slice(1).forEach(([next], i) => {
    const l = posts[i][1],
      n = runs[i];
    if (!near) return q.add('rail', stone(l, next, foot, cap, z - d * 0.6, z - d * 0.4, { bevel: 0 }));
    for (let j = 0; j < n; j++) q.add('rail', one(l + ((j + 0.5) * (next - l)) / n, z - d / 2));
  });
  if (back) for (const x of [a + d / 2, b - d / 2]) for (let j = 0; j < returns; j++) if (near) q.add('rail', one(x, back + ((j + 0.5) * (z - d - back)) / returns));
}

/** Floor slab of a balcony with its moulded edge, from x0 to x1. */
export function slab(q, x0, x1, top, out, wall = 0) {
  q.add('wall', M.moulding([[-0.42, 0], [-0.3, 0.03], [-0.26, 0.1], [-0.1, 0.14], [-0.08, 0.22], [0, 0.26], [0, 0.36], [-0.5, 0.36]], [[x0, wall], [x0, out], [x1, out], [x1, wall]], { y: top - 0.36, blocks: 0 }));
  q.add('wall', M.prism([[x0 + 0.42, out - 0.42], [x1 - 0.42, out - 0.42], [x1 - 0.42, wall], [x0 + 0.42, wall]], top - 0.36, top - 0.3, { blocks: 0, bottom: true, tint: 0xe4ddd0 }), M.prism([[x0 + 0.02, out - 0.02], [x1 - 0.02, out - 0.02], [x1 - 0.02, wall], [x0 + 0.02, wall]], top - 0.03, top, { blocks: 0 }));
}

/** Outline of the opening of a window on the first floor of the wings. */
export const tall = (x, half = 0.68) => box(x - half, x + half, 8.72, 12.66);

/** The big C with the hanging tassel that the cinema stuck on its windows. */
export function initial(q, x, y, z, worn = false) {
  const arc = [];
  for (let i = 0; i <= 22; i++) {
    const a = 0.62 + (i / 22) * (2 * M.PI - 1.24);
    arc.push([Math.cos(a), Math.sin(a), Math.sin((i / 22) * M.PI)]);
  }
  const at = (r, k) => arc.map(([c, s, w]) => [x + 0.1 + c * (r + k * 0.055 * w) * 0.92, y + s * (r + k * 0.03)]),
    skin = [...at(0.34, 1), ...at(0.29, -1).reverse()],
    parts = worn ? [0, 1, 2, 3].map(i => [...at(0.34, 1).slice(i * 6, i * 6 + 4), ...at(0.3, -1).slice(i * 6, i * 6 + 4).reverse()]) : [skin];
  q.put('plain', worn ? 0x4f8f9a : 0xa9c9cc, parts.map(p => M.face(p, { z, blocks: 0 })), wire([[[x - 0.36, y - 0.36], [x - 0.33, y + 0.3], [x - 0.3, y - 0.36]]], { w: 0.022, d: 0, z }));
}

/**
 * A window of the first floor of the wings: carved pilasters, a small gable with a head on it, a half round field with a medallion.
 * glazing: 'blind' for the panels of the cinema, 'doors' for the brown window doors of the shop.
 */
export function window1(q, x, { glazing, worn = false, tree = 0 }) {
  const { near } = q,
    half = 0.68,
    z = 0.02;
  for (const s of [-1, 1]) {
    pilaster(q, x + s * 1.28, { w: 0.42, foot: 8.72, knee: 10.8, neck: 13.32, top: 13.82, garland: true });
    q.add('trim', stone(x + s * (half + 0.12) - 0.12, x + s * (half + 0.12) + 0.12, 8.72, 12.24, -0.02, 0.05, { bevel: 0.01 }), stone(x + s * (half + 0.12) - 0.15, x + s * (half + 0.12) + 0.15, 12.24, 12.6, -0.02, 0.1, { bevel: 0.02 }));
    if (near) q.add('trim', M.put(fan(0.13, 0.26, [-28, 0, 28]), { at: [x + s * (half + 0.12), 12.27, 0.1] }));
  }
  q.add('trim', M.sides(tall(x), 0, -0.42, { inside: true, blocks: 0 }), belt(FILLET, x - 0.94, x + 0.94, 12.62, { z }));
  const arch = bow({ x, y: 12.82, r: 0.74, n: 20 }).map(([a, b]) => [a, 12.82 + (b - 12.82) * 0.9]);
  if (near) {
    q.add('trim', M.moulding([[0, 0], [0, 0.04], [0.03, 0.06], [0.07, 0.03], [0.1, 0.05], [0.12, 0]], [...arch, arch[0]], { on: 'wall', z: 0, blocks: 0 }), belt(FILLET, x - 0.8, x + 0.8, 12.76, { turn: false }));
    q.add('trim', M.put(M.face(closed(arch), { blocks: 0, tint: 0xe2dace }), { at: [0, 0, 0.008] }), wire([ring(x, 13.1, 0.24, 20)], { w: 0.05, d: 0.03, z: 0.04 }), mask(x, 12.95, 0.32, 0.01), [-1, 1].flatMap(s => [M.put(M.volute(0.11, 0.03, { turns: 1.3, n: 12, side: s }), { at: [x + s * 0.4, 12.98, 0.04] }), M.put(acanthus(0.13, 0.26, { teeth: 2 }), { rot: [0, 0, s * 0.8], at: [x + s * 0.32, 13.0, 0.01] })]));
  }
  q.add('trim', stone(x - 1.52, x + 1.52, 13.82, 14.28, -0.02, 0.16, { bevel: 0.01 }), belt(FILLET, x - 1.54, x + 1.54, 13.8, { z: 0.16 }), belt(CROWN.map(([a, b]) => [a, b * 0.62]), x - 1.5, x + 1.5, 14.27, { z: 0.14 }));
  const gable = [[x - 1.72, 14.5], [x + 1.72, 14.5], [x + 1.6, 14.58], [x + 0.2, 14.86], [x - 0.2, 14.86], [x - 1.6, 14.58]];
  q.add('trim', plate(gable, 0.02, 0.26));
  if (near) {
    for (let i = 0; i < 19; i++) q.add('trim', stone(x - 0.99 + i * 0.11 - 0.02, x - 0.99 + i * 0.11 + 0.02, 13.95, 14.17, 0.15, 0.185, { bevel: 0 }));
    for (const s of [-1, 1]) {
      q.add('trim', M.put(M.rosette(0.085, { petals: 8 }), { at: [x + s * 1.28, 14.06, 0.16] }), M.put(M.volute(0.12, 0.08, { turns: 1.3, n: 12, side: s }), { at: [x + s * 1.72, 14.68, 0.27] }));
      for (let i = 0; i < 5; i++) q.add('trim', M.put(acanthus(0.13, 0.24, { teeth: 2 }), { rot: [0, 0, s * 1.25], at: [x + s * (0.3 + i * 0.27), 14.56 + (4 - i) * 0.035, 0.28] }));
    }
    q.add('trim', mask(x, 14.72, 0.44, 0.18));
  }
  if (glazing === 'blind') {
    q.put('paint', 0x47282a, wire([[...box(x - half + 0.035, x + half - 0.035, 8.76, 12.62), [x - half + 0.035, 8.76]]], { w: 0.07, d: 0.07, z: -0.3 }));
    q.put('glass', 0x4f6163, M.face(tall(x), { z: -0.34, blocks: 0 }));
    if (near) q.put('plain', 0x4a5252, wire([[[x - half, 10.06], [x + half, 10.06]]], { w: 0.02, d: 0, z: -0.335 }));
    if (near) initial(q, x, 11.42, -0.332, worn);
    return;
  }
  const rows = [9.6, 10.42, 11.2, 11.92];
  casement(q, tall(x), { z: -0.28, frame: { slot: 'paint', hex: 0x4a2222, w: 0.1, d: 0.07 }, posts: [x], rails: rows, room: 1.6, glass: 0x9fb4bd, curtain: [{ hex: 0xd9d6cf, from: 0.04, to: 0.3 }, { hex: 0xd9d6cf, from: 0.7, to: 0.96 }] });
  if (near) q.put('paint', 0x4a2222, wire([-1, 1].map(s => [[x + s * 0.06, 8.74], [x + s * 0.06, 12.64]]), { w: 0.07, d: 0.07, z: -0.275 }));
  if (tree) cypress(q, x + tree * 0.42, 9.0, 0.3);
}

/** A clipped cypress in a pot behind the balusters. */
function cypress(q, x, y, z) {
  q.put('matte', 0x3a3632, M.put(M.turned([[0.12, 0], [0.17, 0.3], [0, 0.3]], { n: 10 }), { at: [x, y - 0.2, z] }));
  const rows = Array.from({ length: 9 }, (_, i) => Array.from({ length: 12 }, (_, j) => {
    const t = i / 8,
      a = (j / 12) * 2 * M.PI,
      r = 0.23 * Math.sin(Math.min(1, t * 1.6 + 0.35) * M.PI * 0.55) * (1 - t ** 2) * (1 + 0.16 * Math.sin(j * 5 + i * 3));
    return [x + Math.sin(a) * r, y + 0.1 + t * 1.25, z + Math.cos(a) * r];
  }));
  q.put('matte', 0x23341f, M.surface(rows, { closeU: true, crease: 20 }));
}

/** Outline of a small round-headed window. */
export const loop = (x, y0, top, half = 0.23) => closed([[x - half, y0], ...bow({ x, y: top - half, r: half, n: 10 }), [x + half, y0]]);

/** The dark pane of a small window in the frieze storey with its raised edge. z: face of the wall */
export function eye(q, x, y0, top, half = 0.23, z = 0) {
  const o = loop(x, y0, top, half);
  q.add('trim', M.sides(o, z, z - 0.26, { inside: true, blocks: 0 }));
  if (q.near) q.add('trim', M.moulding([[0, 0], [0, 0.03], [0.05, 0.05], [0.12, 0.05], [0.14, 0]], [[x - half, y0], ...bow({ x, y: top - half, r: half, n: 10 }), [x + half, y0]], { on: 'wall', z, blocks: 0, ends: false }));
  casement(q, o, { z: z - 0.18, frame: { slot: 'paint', hex: 0x2c2523, w: 0.045, d: 0.04 }, room: 0.7, glass: 0x7f929b });
}

/** A lion's mask before a scallop that stands on the edge of the gutter. */
export function antefix(q, x, y, z, s = 0.46) {
  const shell = closed(bow({ x, y: y + s * 0.42, r: s * 0.5, foot: y, n: 14 }));
  q.add('trim', plate(shell, z - 0.1, 0.1));
  if (q.near) q.add('trim', wire([bow({ x, y: y + s * 0.42, r: s * 0.44, n: 14 })], { w: 0.05, d: 0.03, z: z + 0.03 }), mask(x, y + s * 0.1, s * 0.62, z, { curls: false }));
}

/** Where a shop stands that is drawn flat on a side with x = 0 at u: its place on the map, its turn and the bearing it looks to, as meta.at of a shop wants them. */
export function stand(name, u) {
  const [x, z] = spot(name, u),
    [X, Z] = world(48.8 + x, LINE.odd + z),
    rot = FRONTS[13].rot - heading(name, u);
  return { at: unproject(X, Z), face: ((Math.atan2(Math.sin(rot), -Math.cos(rot)) * 180) / Math.PI + 360) % 360 };
}

/** The step from a shop that stands on `from` (side, u) to things drawn on `to` (side, u): put() of src/kit.js takes it. */
export function step(from, to) {
  const [a, b] = [spot(...from), spot(...to)],
    h = heading(...from),
    [x, z] = [b[0] - a[0], b[1] - a[1]];
  return { at: [x * Math.cos(h) + z * Math.sin(h), 0, -x * Math.sin(h) + z * Math.cos(h)], rot: [0, h - heading(...to), 0] };
}
