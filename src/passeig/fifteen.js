import * as M from '../monument.js';
import { box, casement, plate, shutter, stone, wire } from './parts.js';

const { PI } = M;

/** The greens of the louvred shutters and the window frames. */
export const GREEN = 0x908f77,
  SASH = 0x84866f,
  SHADE = 0xb9ae9e;

/** Things of a house from house() whose stone takes another tint. */
export const toned = (h, hex) => ({ ...h, add: (name, ...list) => h.add(name, M.tint(list, hex)) });

/** The same line with corners no further apart than 0.7 m, so that each piece of a long moulding gets its own shade. */
const dense = path =>
  path.flatMap((p, i) => {
    if (!i || !M.near()) return [p];
    const [a, b] = path[i - 1],
      n = Math.ceil(Math.hypot(p[0] - a, p[1] - b) / 0.7);
    return Array.from({ length: n }, (_, j) => [a + ((p[0] - a) * (j + 1)) / n, b + ((p[1] - b) * (j + 1)) / n]);
  });

/** A level moulding along a line in plan [[x, z], ...] from left to right. */
export const level = (profile, path, y, o = {}) => M.moulding(profile, dense(path), { y, blocks: 0, ...o });

const VASE = [[0.66, 0.1], [0.74, 0.13], [0.46, 0.17], [0.92, 0.27], [1, 0.34], [0.86, 0.44], [0.5, 0.6], [0.66, 0.63], [0.44, 0.67], [0.42, 0.82], [0.72, 0.87], [0.72, 0.9]],
  TALL = [[0.7, 0.07], [0.45, 0.1], [0.95, 0.17], [0.95, 0.21], [0.5, 0.26], [0.86, 0.36], [0.62, 0.6], [0.45, 0.8], [0.8, 0.84], [0.5, 0.87], [0.7, 0.92]];

/** One marble baluster h high; kind: vase (short and round) or tall (slender, a ring low down). */
function spindle(h, r, kind, n) {
  const foot = y => M.put(M.block(r * 1.8, h * 0.1, r * 1.8, { open: true }), { at: [0, y, 0] });
  return M.join(M.turned((kind === 'tall' ? TALL : VASE).map(([a, b]) => [a * r, b * h]), { n }), foot(0), foot(h * 0.9));
}

/** Balusters side by side between two points [x, z] on the height y. Far they are flat bars. */
export function row(h, name, [a, b], y, tall, { n, r = 0.062, kind = 'vase', sides = 8 }) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  if (h.far) {
    if (Math.abs(dx) < 0.5) return;
    const m = Math.ceil(n / 2);
    h.add(name, wire(Array.from({ length: m }, (_, i) => [[a[0] + (dx * (i + 0.5)) / m, y], [a[0] + (dx * (i + 0.5)) / m, y + tall]]), { w: r * 1.9, d: 0, z: a[1] }));
    return;
  }
  const one = spindle(tall, r, kind, sides);
  h.add(name, Array.from({ length: n }, (_, i) => M.put(M.copy(one), { at: [a[0] + (dx * (i + 0.5)) / n, y, a[1] + (dz * (i + 0.5)) / n] })));
}

/** The front of a pedestal from a to b and y0 to y1, its face on the plane z: a panel sunk 2 cm with a raised frame and a facetted boss. x0, x1, c, d: the panel. */
export function sunk(h, name, [a, b, y0, y1], z, [x0, x1, c, d]) {
  if (h.far) return h.add(name, M.face(box(a, b, y0, y1), { z, blocks: 0 }));
  const deep = z - 0.02,
    panel = box(x0, x1, c, d),
    ring = d => (p => [...p, p[0]])(M.offset(panel, d)),
    slope = Math.min(d - c, x1 - x0) / 2,
    [l, r, m, e] = [x0 + slope, x1 - slope, (c + d) / 2, z - 0.002],
    g = new M.Mesh({ blocks: 0 });
  h.add(name, plate(box(a, b, y0, y1), deep, 0.02, { holes: [panel] }), wire([ring(0.018)], { w: 0.022, d: 0.011, z: z + 0.011 }));
  h.put('plain', 0x8f9597, wire([ring(-0.008)], { w: 0.014, d: 0, z: deep + 0.002 }), wire([ring(0.034)], { w: 0.008, d: 0, z: z + 0.002 }));
  const [lo, hi] = d - c > x1 - x0 ? [c + slope, d - slope] : [m, m];
  g.poly([[x0, c, deep], [x1, c, deep], [r, lo, e], [l, lo, e]]);
  g.poly([[x1, d, deep], [x0, d, deep], [l, hi, e], [r, hi, e]]);
  g.poly([[x0, d, deep], [x0, c, deep], [l, lo, e], [l, hi, e]]);
  g.poly([[x1, c, deep], [x1, d, deep], [r, hi, e], [r, lo, e]]);
  h.add(name, g.done());
}

/** A fluted console that carries a balcony: a quarter scroll below its cap. drop: height of the block with a rosette that hangs under it. */
export function console_(h, name, x, top, { w = 0.24, tall = 0.36, out = 0.66, drop = 0 } = {}) {
  const n = h.near ? 7 : 3,
    curve = Array.from({ length: n + 1 }, (_, i) => {
      const t = (i / n) * (PI / 2);
      return [0.06 + (out - 0.08) * Math.sin(t) ** 0.75, -tall + (tall - 0.09) * (1 - Math.cos(t)) ** 1.15];
    }),
    side = [[0, -tall], ...curve, [out - 0.02, 0], [0, 0]];
  h.add(name, M.put(M.slab(side, w, { blocks: 0, back: true, tint: SHADE }), { rot: [0, -PI / 2, 0], at: [x + w / 2 - w, top, 0] }));
  if (drop) h.add(name, stone(x - w / 2, x + w / 2, top - tall - drop, top - tall, 0, 0.09, { bevel: 0.01 }), stone(x - w / 2 - 0.025, x + w / 2 + 0.025, top - tall - drop - 0.04, top - tall - drop, 0, 0.11, { bevel: 0.006 }));
  if (h.far) return;
  h.add(name, stone(x - w / 2 - 0.03, x + w / 2 + 0.03, top - 0.07, top, 0, out + 0.03, { bevel: 0.012 }));
  for (const q of [-0.32, 0, 0.32]) h.add(name, M.put(M.rod(curve.map(([z, y]) => [0, y - 0.004, z + 0.004]), 0.04, { n: 6 }), { at: [x + q * w, top - 0.012, -0.022] }));
  if (drop) h.add(name, M.put(M.rosette(0.075, { petals: 6, simple: 2 }), { at: [x, top - tall - drop / 2, 0.09] }));
}

/** Two shutter leaves folded into one pack w wide, or one leaf of a closed shutter. x: its left edge, turn: how far it stands open. */
function leaf(h, x, y, z, w, tall, turn = 0, side = 1) {
  const { frame, slats } = shutter(w, () => tall, { rails: [], stile: 0.07, pitch: 0.062, d: 0.035 }),
    at = { at: [x, y, z], rot: [0, turn, 0] };
  if (side < 0) for (const g of [...frame, ...slats]) M.put(g, { at: [-w, 0, 0] });
  h.put('paint', GREEN, M.put(frame, at), M.put(slats, at));
}

/**
 * A window door with its louvred shutters: x the middle, half its half width, y0 to y1 the opening.
 * state: closed (four leaves in the reveal), in (packs that cover the sides of the opening), out (packs turned back over the frame), bare (no shutters), blind (a roller blind).
 */
export function opening(h, { x, half, y0, y1, state = 'closed', seed = 0, transom = 0.62 }) {
  const w = half / 2,
    outline = box(x - half, x + half, y0, y1),
    pick = (Math.sin(seed * 12.9898 + x * 4.1) * 43758.5453) % 1;
  if (state === 'closed') {
    for (let i = 0; i < 4; i++) leaf(h, x - half + i * w + 0.004, y0 + 0.03, -0.29, w - 0.008, y1 - y0 - 0.07);
    h.put('paint', GREEN, plate(box(x - half, x + half, y1 - 0.06, y1), -0.3, 0.05));
    if (h.near) h.put('matte', 0x151613, M.face(box(x - half - 0.1, x + half + 0.1, y0 - 0.1, y1 + 0.1), { z: -0.33, blocks: 0 }));
    return;
  }
  if (state === 'blind') {
    h.put('matte', 0xa9ad9b, M.face(outline, { z: -0.2, blocks: 0 }));
    if (h.far) return;
    const n = Math.round((y1 - y0) / 0.055);
    h.put('matte', 0x868a7b, wire(Array.from({ length: n }, (_, i) => [[x - half, y0 + ((y1 - y0) * i) / n], [x + half, y0 + ((y1 - y0) * i) / n]]), { w: 0.008, d: 0, z: -0.197 }));
    return;
  }
  casement(h, outline, {
    z: -0.4,
    frame: { slot: 'paint', hex: SASH, w: 0.075, d: 0.05 },
    posts: [x],
    rails: transom ? [y1 - transom] : [],
    curtain: Math.abs(pick) > 0.35 ? [{ hex: 0xe9e6dc, from: 0.03, to: 0.36 }, { hex: 0xe9e6dc, from: 0.64, to: 0.97 }] : [],
    lamp: 0x5a4026,
    room: 1.6,
    glass: 0xa6bcc6,
  });
  if (state === 'bare') return;
  const tall = y1 - y0 - 0.06,
    turn = state === 'in' ? 0.22 : 2.7;
  for (const s of [-1, 1])
    for (const k of [0, 1]) leaf(h, x + s * (half - 0.01), y0 + 0.03, -0.03 + k * 0.045 + (state === 'out' ? 0.13 : 0), w, tall, s < 0 ? -turn : turn, -s);
}

/** The flat stone frame of a window with the stepped moulding round its opening. */
export function surround(h, name, { x, half, y0, y1, side, top, out = 0.05 }) {
  h.add(name, plate([[x - side, y0], [x - half - 0.1, y0], [x - half - 0.1, y1 + 0.1], [x + half + 0.1, y1 + 0.1], [x + half + 0.1, y0], [x + side, y0], [x + side, top], [x - side, top]], 0, out));
  h.add(name, M.moulding([[0, -0.46], [0, 0], [0.035, 0.005], [0.04, 0.03], [0.075, 0.035], [0.1, 0.075], [0.135, 0.075], [0.14, out]], [[x - half, y0], [x - half, y1], [x + half, y1], [x + half, y0]], { on: 'wall', z: 0, blocks: 0, ends: false }));
}

/** A handrail and its foot that follow a line in plan. foot, cap: how high they are, tall: from the floor to the top, d: how deep. */
export function rails(h, name, path, y, { foot = 0.13, tall = 0.77, cap = 0.2, d = 0.22 }) {
  const top = [[-d, 0], [0, 0], [0.012, 0.05], [0.012, cap * 0.55], [0.045, cap * 0.72], [0.05, cap], [-d - 0.04, cap], [-d - 0.04, cap * 0.6], [-d, 0]],
    low = [[0.03, 0], [0.03, foot * 0.6], [0, foot * 0.75], [0, foot], [-d, foot], [-d, 0]];
  h.add(name, level(top, path, y + tall - cap), level(low, path, y));
}
