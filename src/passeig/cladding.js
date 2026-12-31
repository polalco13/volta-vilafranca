import * as M from '../monument.js';
import { hash } from '../data.js';
import { follow, way, wire, within } from './parts.js';

/** Smooth noise between 0 and 1 over the plane. */
export function cloud(x, y, seed = 0) {
  const [i, j] = [Math.floor(x), Math.floor(y)],
    ease = t => t * t * (3 - 2 * t),
    [u, v] = [ease(x - i), ease(y - j)],
    at = (a, b) => hash(a + seed * 131, b),
    low = at(i, j) + (at(i + 1, j) - at(i, j)) * u,
    high = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
  return low + (high - low) * v;
}

/**
 * A wall of sawn slabs laid in straight rows and the joints between them.
 * holes: rectangles from box(). l, c: how wide and high a slab is. tone(x, y, r): the tint at a point, r: a number of the slab's own between 0 and 1.
 */
export function slabs(h, name, x0, x1, y0, y1, holes, { c, l, z = 0, d = 0.018, joint = 0x74695a, tone = () => 0xffffff, seed = 1 }) {
  const cut = (a, b, step, k) => {
      const n = Math.max(1, Math.round((b - a) / step)),
        at = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
      return [...at, ...holes.flatMap(o => [o[0][k], o[2][k]]).filter(v => v > a + 1e-4 && v < b - 1e-4)].sort((p, q) => p - q).filter((v, i, all) => !i || v - all[i - 1] > 1e-4);
    },
    X = cut(x0, x1, h.far ? 99 : l, 0),
    Y = cut(y0, y1, h.far ? 99 : c, 1),
    open = (x, y) => holes.some(o => within(o, x, y));
  const skin = new M.Mesh({ blocks: 0 });
  for (let j = 0; j < Y.length - 1; j++)
    for (let i = 0; i < X.length - 1; i++) {
      const [w, t] = [X[i + 1] - X[i], Y[j + 1] - Y[j]],
        [x, y] = [X[i] + w / 2, Y[j] + t / 2];
      if (open(x, y)) continue;
      const r = hash(Math.round((x - x0) / l - 0.5) + seed * 57, Math.round((y - y0) / c - 0.5)),
        n = h.far ? 1 : Math.ceil(w / 0.24),
        m = h.far ? 1 : Math.ceil(t / 0.36),
        rows = [];
      for (let q = 0; q <= m; q++)
        rows.push(
          Array.from({ length: n + 1 }, (_, p) => {
            const [a, b] = [X[i] + (w * p) / n, Y[j] + (t * q) / m];
            skin.tint = tone(a, b, r);
            return skin.vert(a, b, z, 0, 0, 1, a, b);
          })
        );
      for (let q = 0; q < m; q++)
        for (let p = 0; p < n; p++) {
          const [a, b, d, e] = [rows[q][p], rows[q][p + 1], rows[q + 1][p + 1], rows[q + 1][p]];
          skin.i.push(a, b, d, a, d, e);
        }
    }
  h.add(name, skin.done());
  if (h.far) return;
  const lines = [],
    n = Math.round((x1 - x0) / l),
    m = Math.round((y1 - y0) / c);
  for (let j = 1; j < m; j++) {
    const y = y0 + ((y1 - y0) * j) / m;
    for (let i = 0; i < X.length - 1; i++) if (!open((X[i] + X[i + 1]) / 2, y)) lines.push([[X[i], y], [X[i + 1], y]]);
  }
  for (let i = 1; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    for (let j = 0; j < Y.length - 1; j++) if (!open(x, (Y[j] + Y[j + 1]) / 2)) lines.push([[x, Y[j]], [x, Y[j + 1]]]);
  }
  h.put('plain', joint, wire(lines, { w: d, d: 0.003, z: z + 0.004 }));
}

/** A wall of narrow upright boards of stone with open grooves between them, no two boards alike. It runs from x = 0 to w on the plane z = 0. */
export function grooved(w, y0, y1, { seed = 1, wide = 0.17, groove = 0.022, deep = 0.03 } = {}) {
  if (!M.near()) return [M.face([[0, y0], [w, y0], [w, y1], [0, y1]], { blocks: 0 })];
  const out = [];
  let x = 0,
    i = 0;
  while (x < w - 1e-3) {
    const next = w - x < wide * 1.6 ? w : x + wide * (0.55 + 0.9 * hash(i, seed)),
      shade = 0xe4 + Math.round(27 * hash(i, seed + 5));
    out.push(M.face([[x, y0], [next - groove, y0], [next - groove, y1], [x, y1]], { blocks: 0, tint: (shade << 16) | ((shade - 3) << 8) | (shade - 9) }));
    out.push(M.surface([[[next - groove, y0, 0], [next - groove, y0, -deep], [next, y0, -deep], [next, y0, 0]], [[next - groove, y1, 0], [next - groove, y1, -deep], [next, y1, -deep], [next, y1, 0]]], { crease: 10, tint: 0x8d8371 }));
    x = next;
    i++;
  }
  return out;
}

/** The same house, but all that is added goes through change(shapes) first: a front drawn flat can so be turned or bent into its place. */
export const through = (h, change) => ({
  ...h,
  add: (name, ...list) => h.add(name, change(list)),
  put: (slot, hex, ...list) => h.put(slot, hex, change(list)),
  glass: (hex, ...list) => h.glass(hex, change(list)),
});

/** Bends flat shapes along a line [[x, z], ...] seen from above; x counts the metres along it from its left end. Only what passes one of its corners is cut finer, into parts of `step`. */
export function along(path, step = 0.45) {
  const { total } = way(path),
    corners = path.slice(1, -1).map((_, i) => way(path.slice(0, i + 2)).total),
    bent = g => {
      const p = g.attributes.position;
      let a = Infinity,
        b = -Infinity;
      for (let i = 0; i < p.count; i++) {
        a = Math.min(a, p.getX(i));
        b = Math.max(b, p.getX(i));
      }
      return corners.some(c => c > a + 0.02 && c < b - 0.02);
    };
  return list => {
    const shapes = list
      .flat(9)
      .filter(Boolean)
      .map(g => (g.attributes.aS ? g : M.own(g)))
      .map(g => (bent(g) ? M.fine(g, step) : g));
    return follow(M.put(shapes, { at: [-total / 2, 0, 0] }), path);
  };
}
