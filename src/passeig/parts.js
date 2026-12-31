import * as M from '../monument.js';

const { PI } = M;

/** A flat plate [[x, y], ...] standing d thick on the plane z, its front at z + d. */
export const plate = (outline, z, d, o = {}) => M.put(M.slab(outline, d, { blocks: 0, ...o }), { at: [0, 0, z + d] });

/** The corners of a rectangle, counter-clockwise from below on the left. */
export const box = (x0, x1, y0, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

/** A squared stone from corner to corner. */
export const stone = (x0, x1, y0, y1, z0, z1, o = {}) =>
  M.put(M.block(x1 - x0, y1 - y0, z1 - z0, { bevel: 0.006, ...o }), { at: [(x0 + x1) / 2, y0, (z0 + z1) / 2] });

/** A shape that touches the wall, without the faces that look into it (its own -z); under: it also hangs under a slab, and its top is left out. Call it before the shape is turned. */
export function unbacked(g, { under = false } = {}) {
  const index = g.index.array,
    normal = g.attributes.normal,
    kept = [];
  for (let i = 0; i < index.length; i += 3) if (normal.getZ(index[i]) > -0.9 && !(under && normal.getY(index[i]) > 0.9)) kept.push(index[i], index[i + 1], index[i + 2]);
  g.setIndex(kept);
  return g;
}

/** A moulding that runs level along the front. returns: how far its ends turn back to the wall as mitred corners, 0 for a cut end. */
export function string(profile, x0, x1, y, out, h, { z = 0, ends = true, ...o } = {}) {
  const path = ends
    ? [
        [x0, z - 0.02],
        [x0, z],
        [x1, z],
        [x1, z - 0.02],
      ]
    : [
        [x0, z],
        [x1, z],
      ];
  return M.moulding(profile, path, { y, out, h, blocks: 0, ...o });
}

/**
 * The bite that a scalloped horseshoe arch takes out of a plate, from its left foot over the top to the right one.
 * x, y: middle at the height where it is widest, r: half its width there, rise: from there to the top, foot: height where it begins, half: half its width there.
 * All is measured to the points between the scallops; n scallops go `deep` further out.
 */
export function scallops({ x, y, r, rise = r, foot, half = r, n, deep, steps = 5 }) {
  const curve = [],
    low = y - foot,
    fine = 48;
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    curve.push([-(half + (r - half) * Math.sin((t * PI) / 2)), -low * (1 - t)]);
  }
  for (let i = 1; i < fine; i++) curve.push([-Math.cos((i / fine) * PI) * r, Math.sin((i / fine) * PI) * rise]);
  for (let i = 10; i >= 0; i--) curve.push([-curve[i][0], curve[i][1]]);
  const length = [0];
  for (let i = 1; i < curve.length; i++) length.push(length[i - 1] + Math.hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1]));
  const total = length.at(-1),
    at = s => {
      let i = 1;
      while (i < curve.length - 1 && length[i] < s) i++;
      const [a, b] = [curve[i - 1], curve[i]],
        k = Math.min(1, (s - length[i - 1]) / (length[i] - length[i - 1])),
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, -(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    },
    m = M.near() ? steps : 1,
    pts = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m || (i === n - 1 && j === m); j++) {
      const u = j / m,
        [a, b, c, d] = at((total * (i + u)) / n),
        q = M.near() ? deep * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) : deep * 0.6;
      pts.push([x + a + c * q, Math.max(foot, y + b + d * q)]);
    }
  pts[0][1] = pts.at(-1)[1] = foot;
  return pts.filter((p, i) => i === 0 || i === pts.length - 1 || p[1] > foot + 1e-3);
}

/** A plain arch as such a bite: a circle's part from foot to foot. bulge: how far the feet turn inwards, as a height below the middle */
export function bow({ x, y, r, foot = y, n = 22 }) {
  const dip = Math.asin(Math.min(1, Math.max(-1, (y - foot) / r))),
    m = M.seg(n, 6);
  return Array.from({ length: m + 1 }, (_, i) => {
    const t = PI + dip - ((PI + 2 * dip) * i) / m;
    return [x + Math.cos(t) * r, y + Math.sin(t) * r];
  });
}

/** Uv turned by a quarter, so that a carved band runs along a level piece. */
export function sideways(g) {
  const u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i));
  return g;
}

/** A plate from x0 to x1 and y0 to y1 with bites (from scallops() or bow()) taken out of its lower edge. */
export const bitten = (x0, x1, y0, y1, bites) => [[x0, y0], ...bites.flat(), [x1, y0], [x1, y1], [x0, y1]];

/** Lines moved apart from themselves by d, to the left of their direction. */
export const beside = (line, d) => M.offset(line, d, false);

/**
 * Thin iron or glazing bars along lines [[x, y], ...] in the plane z: a face w wide with two sides d deep and no back.
 * Lines that end where they begin are closed.
 */
export function wire(lines, { w, d, z = 0 }) {
  const g = new M.Mesh({ blocks: 0 }),
    unit = (a, b) => {
      const x = b[0] - a[0],
        y = b[1] - a[1],
        l = Math.hypot(x, y) || 1;
      return [-y / l, x / l];
    };
  for (const line of lines) {
    const n = line.length,
      shut = n > 3 && Math.hypot(line[0][0] - line[n - 1][0], line[0][1] - line[n - 1][1]) < 1e-5,
      side = line.map((p, i) => {
        const a = i ? line[i - 1] : shut ? line[n - 2] : null,
          b = i < n - 1 ? line[i + 1] : shut ? line[1] : null,
          u = a && unit(a, p),
          v = b && unit(p, b),
          e = u || v,
          f = v || u,
          k = Math.max(0.35, 1 + e[0] * f[0] + e[1] * f[1]);
        return [((e[0] + f[0]) / k) * (w / 2), ((e[1] + f[1]) / k) * (w / 2)];
      });
    for (let i = 0; i < n - 1; i++) {
      const [a, b] = [line[i], line[i + 1]],
        [p, q] = [side[i], side[i + 1]],
        l = [a[0] + p[0], a[1] + p[1]],
        r = [a[0] - p[0], a[1] - p[1]],
        L = [b[0] + q[0], b[1] + q[1]],
        R = [b[0] - q[0], b[1] - q[1]];
      g.quad([...r, z], [...R, z], [...L, z], [...l, z]);
      if (!M.near()) continue;
      g.quad([...l, z], [...L, z], [...L, z - d], [...l, z - d]);
      g.quad([...R, z], [...r, z], [...r, z - d], [...R, z - d]);
    }
  }
  return g.done();
}

/** A circle as a closed line. */
export const ring = (x, y, r, n = 28, a0 = 0) =>
  Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(a0 + (i / n) * 2 * PI) * r, y + Math.sin(a0 + (i / n) * 2 * PI) * r]);

/**
 * A net of iron in bands from below: [height, 0] upright bars, [height, n] n half rows of diamonds. The bars stand `pitch` apart and the diamonds hang between them.
 */
export function net(length, pitch, bands) {
  const n = Math.round(length / pitch),
    p = length / n,
    lines = [];
  let y = 0,
    odd = bands[0][1] % 2;
  for (const [tall, rows] of bands) {
    if (!rows) {
      for (let i = 0; i <= n; i++) lines.push([[-length / 2 + i * p, y], [-length / 2 + i * p, y + tall]]);
      odd = 0;
    }
    for (let j = 0; j < rows; j++) {
      const a = y + (tall * j) / rows,
        b = y + (tall * (j + 1)) / rows,
        shift = odd ? 0.5 : 0;
      for (let i = -1; i <= n; i++)
        for (const s of [-0.5, 0.5]) {
          const u = i + shift,
            v = u + s;
          if (Math.min(u, v) < 0 || Math.max(u, v) > n) continue;
          lines.push([[-length / 2 + u * p, a], [-length / 2 + v * p, b]]);
        }
      odd = 1 - odd;
    }
    y += tall;
  }
  return lines;
}

/** Bends something drawn flat along x round the three sides of a balcony: w wide, out deep. What lies beyond the corners goes back to the wall. */
export function round(shapes, w, out) {
  for (const g of [shapes].flat(9)) {
    const p = g.attributes.position.array,
      n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i],
        z = p[i + 2],
        way = Math.abs(x) > w / 2 + 1e-6 ? Math.sign(x) : 0;
      if (!way) {
        p[i + 2] = z + out;
        continue;
      }
      p[i] = way * (w / 2 + z);
      p[i + 2] = out - (Math.abs(x) - w / 2);
      const a = n[i],
        c = n[i + 2];
      n[i] = way * c;
      n[i + 2] = -way * a;
    }
  }
  return shapes;
}

/**
 * A window in an opening of any outline: its frame, the panes, and a shallow room behind them.
 * outline: counter-clockwise. z: face of the frame. posts, rails: places of the bars in metres. frame: { slot, hex, w, d }.
 * curtain: { hex, from, to } in parts of the width, several allowed. lamp: colour of the light on the wall behind while somebody is in at night; lit: the same for a shop, where it burns all night.
 * Near by it returns the middle of the wall behind.
 */
export function casement(h, outline, { z, frame, posts = [], rails = [], curtain = [], lamp = 0x4b3520, lit, room = 0.9, glass = 0xaebdbd }) {
  const X = outline.map(p => p[0]),
    Y = outline.map(p => p[1]),
    x0 = Math.min(...X),
    x1 = Math.max(...X),
    y0 = Math.min(...Y),
    y1 = Math.max(...Y);
  if (h.far) {
    h.glass(glass, M.face(outline, { z: z - 0.02, blocks: 0 }));
    if (posts.length) h.put(frame.slot, frame.hex, wire(posts.map(x => [[x, y0], [x, y1 - (y1 - y0) * 0.06]]), { w: frame.w * 1.5, d: 0, z }));
    return;
  }
  const { w, d } = frame,
    inner = M.offset(outline, -w / 2),
    crossings = (at, k) =>
      outline.flatMap((p, i) => {
        const q = outline[(i + 1) % outline.length];
        return (p[k] - at) * (q[k] - at) < 0 ? [p[1 - k] + ((at - p[k]) / (q[k] - p[k])) * (q[1 - k] - p[1 - k])] : [];
      }),
    upright = x => {
      const c = crossings(x, 0);
      return [[x, Math.min(...c)], [x, Math.max(...c)]];
    },
    level = y => {
      const c = crossings(y, 1);
      return [[Math.min(...c), y], [Math.max(...c), y]];
    };
  h.put(frame.slot, frame.hex, wire([[...inner, inner[0]]], { w, d, z }), wire([...posts.map(upright), ...rails.map(level)], { w: w * 0.85, d, z: z - 0.004 }));
  h.glass(glass, M.face(outline, { z: z - d * 0.6, blocks: 0 }));
  const b = z - d - 0.02,
    e = b - room,
    m = new M.Mesh({ blocks: 0 });
  m.quad([x0, y0, b], [x0, y0, e], [x0, y1, e], [x0, y1, b]);
  m.quad([x1, y0, e], [x1, y0, b], [x1, y1, b], [x1, y1, e]);
  m.quad([x0, y1, e], [x1, y1, e], [x1, y1, b], [x0, y1, b]);
  m.quad([x0, y0, b], [x1, y0, b], [x1, y0, e], [x0, y0, e]);
  h.put('matte', 0x1b1916, m.done());
  const back = new M.Mesh({ blocks: 0 });
  back.quad([x0, y0, e], [x1, y0, e], [x1, y1, e], [x0, y1, e]);
  h.put(lit ? 'glow' : 'occupied', lit ?? lamp, back.done());
  for (const c of [curtain].flat()) h.put('cloth', c.hex, drape(x0 + c.from * (x1 - x0), x0 + c.to * (x1 - x0), y0 + 0.03, y1, b - 0.09));
  return [(x0 + x1) / 2, (y0 + y1) / 2, e];
}

/** A hanging curtain with folds. */
export function drape(x0, x1, y0, y1, z, { fold = 0.11, deep = 0.035 } = {}) {
  const n = Math.max(6, Math.round(((x1 - x0) / fold) * 6)),
    row = y =>
      Array.from({ length: n + 1 }, (_, i) => {
        const x = x0 + ((x1 - x0) * i) / n,
          a = (x / fold) * 2 * PI;
        return [x + Math.sin(a * 0.5 + 1) * 0.012, y, z + Math.sin(a) * deep + Math.sin(a * 0.37 + 2) * deep * 0.5];
      });
  return M.surface([row(y0), row(y1)], { crease: 80 });
}

/** A turned baluster h high on its square foot. kind: vase (a belly low down), double (two bellies meeting at a ring) */
export function baluster(h, r, kind = 'vase', n = 12) {
  const P = {
    vase: [
      [0.62, 0.08],
      [0.7, 0.1],
      [0.5, 0.14],
      [0.62, 0.2],
      [1, 0.34],
      [0.92, 0.44],
      [0.5, 0.66],
      [0.42, 0.78],
      [0.7, 0.82],
      [0.7, 0.86],
      [0.5, 0.9],
    ],
    double: [
      [0.7, 0.08],
      [0.78, 0.11],
      [0.5, 0.15],
      [0.95, 0.32],
      [0.6, 0.46],
      [0.85, 0.48],
      [0.85, 0.52],
      [0.6, 0.54],
      [0.95, 0.68],
      [0.5, 0.85],
      [0.78, 0.89],
      [0.7, 0.92],
    ],
  }[kind].map(([a, b]) => [a * r, b * h]);
  const foot = (y, t) => M.put(M.block(r * 2, t, r * 2, {}), { at: [0, y, 0] });
  return M.join(M.turned(P, { n }), foot(0, h * 0.08), foot(h * 0.91, h * 0.09));
}

/** Letters cut out of a sheet and set off the wall: strokes as polygons [[x, y], ...] in parts of the capitals' height, see letters.js. */
export function lettering(glyphs, text, { x = 0, y = 0, z = 0, h, d, track = 0.08, align = 0.5 }) {
  let at = 0;
  const parts = [];
  for (const c of text) {
    const g = glyphs[c];
    if (!g) {
      at += 0.35;
      continue;
    }
    for (const { outline, holes = [] } of g.shapes)
      parts.push(M.put(M.slab(outline.map(([a, b]) => [(a + at) * h, b * h]), d, { blocks: 0, holes: holes.map(H => H.map(([a, b]) => [(a + at) * h, b * h])) }), { at: [0, y, z + d] }));
    at += g.width + track;
  }
  return M.put(M.join(parts), { at: [x - (at - track) * h * align, 0, 0] });
}

/**
 * A basket-handle arch as an open line from its left foot over the top to the right one: two tight curves at the haunches and a flat one between them.
 * half: half its width, rise: height above the springing at y, haunch: radius of the tight curves, foot: how far straight jambs go down from there.
 */
export function basket({ x = 0, y, half, rise, haunch = rise * 0.72, foot = y, n = 22 }) {
  const R = (half * half + rise * rise - 2 * half * haunch) / (2 * (rise - haunch)),
    turn = Math.atan2(half - haunch, R - rise),
    m = M.seg(n, 6),
    small = Math.max(2, Math.round(m * 0.3)),
    side = [];
  for (let i = 0; i <= small; i++) {
    const a = PI - ((PI / 2 - turn) * i) / small;
    side.push([-(half - haunch) + Math.cos(a) * haunch, Math.sin(a) * haunch]);
  }
  const wide = Math.max(2, Math.round(m * 0.2));
  for (let i = 1; i <= wide; i++) {
    const a = PI / 2 + turn * (1 - i / wide);
    side.push([Math.cos(a) * R, rise - R + Math.sin(a) * R]);
  }
  const line = [...side, ...side.slice(0, -1).reverse().map(([a, b]) => [-a, b])].map(([a, b]) => [x + a, y + b]);
  return foot < y - 1e-6 ? [[x - half, foot], ...line, [x + half, foot]] : line;
}

/** A line from the left foot over the top to the right foot, closed at the bottom into an outline that runs counter-clockwise. */
export const closed = line => [line[0], ...line.slice(1).reverse()];

/** Length of a line [[x, z], ...] and the place, direction and outward side at a distance along it. The outside is on the right-hand side of the way. */
export function way(path) {
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const total = len.at(-1);
  return {
    total,
    at(s) {
      let i = 1;
      while (i < path.length - 1 && len[i] < s) i++;
      const [a, b] = [path[i - 1], path[i]],
        l = len[i] - len[i - 1] || 1e-9,
        k = (s - len[i - 1]) / l,
        u = (b[0] - a[0]) / l,
        v = (b[1] - a[1]) / l;
      return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, u, v };
    },
  };
}

/** Bends something drawn flat along x, 0 in the middle, so that it follows a line [[x, z], ...] seen from above: from the left end round the front to the right one. */
export function follow(shapes, path) {
  const w = way(path);
  for (const g of [shapes].flat(9)) {
    const p = g.attributes.position.array,
      n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) {
      const { x, z, u, v } = w.at(p[i] + w.total / 2),
        out = p[i + 2],
        a = n[i],
        c = n[i + 2];
      p[i] = x - v * out;
      p[i + 2] = z + u * out;
      n[i] = a * u - c * v;
      n[i + 2] = a * v + c * u;
    }
  }
  return shapes;
}

/**
 * One carved leaf lying on a wall: its foot at 0, 0, its tip up at h, its back on z = 0.
 * deep: how far its two ridges stand out, curl: how far the tip comes forward, teeth on each side.
 */
export function acanthus(w, h, { deep = w * 0.24, curl = w * 0.4, teeth = 4 } = {}) {
  const wide = [0.4, 0.62, 0.88, 1, 0.98, 0.8, 0.44],
    R = M.near() ? teeth * 2 + 1 : 3,
    rows = [];
  for (let i = 0; i <= R; i++) {
    const t = i / R,
      q = t * (wide.length - 1),
      a = Math.min(wide.length - 2, Math.floor(q)),
      lobe = M.near() && i % 2 && i < R,
      half = (w / 2) * (wide[a] + (wide[a + 1] - wide[a]) * (q - a)) * (lobe ? 1.1 : 0.88),
      lift = curl * t ** 3,
      up = lobe ? h * 0.035 : 0,
      tip = i === R ? h * 0.06 : 0;
    rows.push([
      [-half, h * t + up - tip * 1.6, deep * 0.05 + lift * 0.7],
      [-half * 0.55, h * t + up * 0.4, deep * (lobe ? 1 : 0.86) + lift],
      [0, h * t + tip * 0.4, deep * 0.62 + lift * 1.05],
      [half * 0.55, h * t + up * 0.4, deep * (lobe ? 1 : 0.86) + lift],
      [half, h * t + up - tip * 1.6, deep * 0.05 + lift * 0.7],
    ]);
  }
  return M.surface(rows, { crease: 62, blocks: 0 });
}

/** Leaves spread like a hand from one foot at 0, 0. angles in degrees from upright, sizes in parts of h. */
export const fan = (w, h, angles, { sizes = [], ...o } = {}) =>
  angles.map((a, i) => M.put(acanthus(w, h * (sizes[i] ?? 1), o), { rot: [0, 0, (-a * PI) / 180] }));

/** A louvred shutter leaf w wide with its hinge on x = 0. top(x) gives its height at each place; it stands on y = 0 with its face at z = 0. Returns { frame, slats }. */
export function shutter(w, top, { rails = [0.06, 0.5], d = 0.035, stile = 0.05, pitch = 0.055 } = {}) {
  const steps = M.near() ? 6 : 1,
    head = Array.from({ length: steps + 1 }, (_, i) => [(w * i) / steps, top((w * i) / steps)]),
    low = Math.min(...head.map(p => p[1])) - 0.07,
    outline = [[0, 0], [w, 0], ...head.slice().reverse()];
  if (!M.near()) return { frame: [M.put(M.face(outline, { blocks: 0 }), { at: [0, 0, d] })], slats: [] };
  const edges = [0, ...rails.map(r => r * low), low],
    holes = [],
    slats = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const a = edges[i] + (i ? 0.03 : 0.07),
      b = edges[i + 1] - (i === edges.length - 2 ? 0 : 0.03);
    if (b - a < 0.1) continue;
    holes.push(box(stile, w - stile, a, b));
    const n = Math.round((b - a) / pitch),
      g = new M.Mesh({ blocks: 0 });
    for (let j = 0; j < n; j++) {
      const y = a + ((b - a) * j) / n;
      g.quad([stile, y, d * 0.9], [w - stile, y, d * 0.9], [w - stile, y + ((b - a) / n) * 1.05, d * 0.12], [stile, y + ((b - a) / n) * 1.05, d * 0.12]);
      g.quad([stile, y + ((b - a) / n) * 0.95, d * 0.1], [w - stile, y + ((b - a) / n) * 0.95, d * 0.1], [w - stile, y, d * 0.8], [stile, y, d * 0.8]);
    }
    slats.push(g.done());
  }
  return { frame: [M.put(M.slab(outline, d, { blocks: 0, holes, back: true }), { at: [0, 0, d] })], slats };
}

/**
 * Ashlar with drawn joints from x0 to x1 and y0 to y1 on a house from house(): courses c high, blocks l long laid in turn (0 for courses only), joints d wide in the colour `joint`.
 * holes: outlines of the openings. Those that reach the lower edge are bitten out of it. The face lies at z.
 */
export function ashlar(h, name, x0, x1, y0, y1, holes, { c, l, z = 0, d = 0.02, joint = 0x6d6356 }) {
  const open = o => o[0][1] <= y0 + 1e-3,
    bites = holes.filter(open).map(o => [o[0], ...o.slice(1).reverse()].map(([x, y]) => [x, Math.max(y, y0)])).sort((a, b) => a[0][0] - b[0][0]);
  h.add(name, M.fine(M.face([[x0, y0], ...bites.flat(), [x1, y0], [x1, y1], [x0, y1]], { z, holes: holes.filter(o => !open(o)), blocks: 0 }), 1.6));
  if (h.far) return;
  const lines = [],
    clear = (x, y) => holes.every(o => !within(o, x, y)),
    n = Math.round((y1 - y0) / c),
    run = (a, b, y) => {
      const parts = 40;
      let from = null;
      for (let i = 0; i <= parts; i++) {
        const x = a + ((b - a) * i) / parts,
          ok = clear(x, y);
        if (ok && from === null) from = x;
        if ((!ok || i === parts) && from !== null) {
          if (x - from > 0.05) lines.push([[from, y], [x, y]]);
          from = null;
        }
      }
    };
  for (let j = 0; j <= n; j++) {
    const y = y0 + ((y1 - y0) * j) / n;
    run(x0, x1, y);
    if (j === n || !l) continue;
    for (let x = x0 + (j % 2 ? 0.27 : 0.53); x < x1 - 0.1; x += l) if (clear(x, y + 0.02) && clear(x, y + (y1 - y0) / n - 0.02)) lines.push([[x, y], [x, y + (y1 - y0) / n]]);
  }
  h.put('plain', joint, wire(lines, { w: d, d: 0.004, z: z + 0.006 }));
}

/** Whether a point lies inside an outline. */
export function within(P, x, y) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
}
