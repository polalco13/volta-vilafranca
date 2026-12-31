import * as M from '../monument.js';
import { box, casement, fan, plate, shutter, stone, unbacked, wire } from './parts.js';

const GREEN = 0x868063,
  GREEN_DARK = 0x726c50,
  /** Louvres that stand open and show the dark behind them. */
  OPEN = 0x484131,
  /** The shade along the steps of the window frames. */
  EDGE = 0x8d8272,
  { PI } = M;

const at = (g, x, y, z = 0, rot = [0, 0, 0]) => M.put(g, { at: [x, y, z], rot });
/** A level moulding on one front from x0 to x1, its ends turned back to the wall. */
export const ledge = (profile, x0, x1, y, o = {}) => M.moulding(profile, [[x0, -0.02], [x0, 0], [x1, 0], [x1, -0.02]], { y, blocks: 0, ...o });

/** A louvred leaf w wide and tall high with its hinge at x, swung by `swing` radians. side: 1 opens to the right of the hinge, -1 to the left. */
function leaf(s, x, y, z, w, tall, swing, side, slat = GREEN_DARK) {
  const { frame, slats } = shutter(w, () => tall, { pitch: 0.089, rails: [0.36], stile: 0.045, d: 0.032 }),
    place = { at: [x, y, z], rot: [0, side > 0 ? swing : PI + swing, 0] };
  s.put('matte', GREEN, M.put(frame, place));
  s.put('matte', slat, M.put(slats, place));
}

/**
 * One window: the reveal, shutters or glass, and the dark behind. x: middle, y0, y1: foot and top, w: width of the opening.
 * lift: how far the shutters end above the foot, where a low guard stands. state: 'shut' four leaves closed, 'ajar' one pair half open, 'open' the leaves folded back at the sides and the glass doors seen.
 */
export function window(s, { x, y0, y1, w, state = 'shut', lift = 0, deep = 0.34, jamb = 'cut', tint, transom }) {
  const a = x - w / 2,
    b = x + w / 2,
    hole = box(a, b, y0, y1),
    z = -0.2;
  s.add(jamb, M.sides(hole, 0, -deep, { inside: true, blocks: 0, tint }));
  if (s.far) {
    if (state === 'open') s.glass(0x6e7876, M.face(hole, { z: -0.2, blocks: 0 }));
    else s.put('plain', 0x5f5a45, M.face(hole, { z: -0.16, blocks: 0 }));
    return;
  }
  const q = w / 4 - 0.004,
    tall = y1 - y0 - lift - 0.03,
    open = i => (Math.abs(Math.round(x * 7 + y0 * 3)) + i * 3) % 7 < 3;
  if (state === 'shut') {
    for (let i = 0; i < 4; i++) leaf(s, a + 0.008 + (i * (w - 0.016)) / 4, y0 + lift + 0.015, z, q, tall, 0, 1, open(i) ? OPEN : GREEN_DARK);
    s.put('matte', 0x15140f, M.face(hole, { z: -deep + 0.02, blocks: 0 }));
    return;
  }
  if (state === 'ajar') {
    leaf(s, a + 0.01, y0 + 0.015, z + 0.02, q, tall, -1.05, 1);
    leaf(s, a + 0.01 + q * 0.5, y0 + 0.015, z + 0.02 + q * 0.87, q, tall, 1.05, 1);
    for (let i = 2; i < 4; i++) leaf(s, a + 0.008 + (i * (w - 0.016)) / 4, y0 + 0.015, z, q, tall, 0, 1);
  } else {
    leaf(s, a - 0.01, y0 + 0.015, 0.05, q, tall, -2.35, 1);
    leaf(s, a + 0.04, y0 + 0.015, 0.05, q, tall, -2.27, 1);
    leaf(s, b + 0.01, y0 + 0.015, 0.05, q, tall, 2.35, -1);
    leaf(s, b - 0.04, y0 + 0.015, 0.05, q, tall, 2.27, -1);
  }
  const frame = { slot: 'matte', hex: GREEN, w: 0.09, d: 0.06 };
  casement(s, hole, { z: -deep + 0.06, frame, posts: [x], rails: [y0 + 0.5, ...(transom ? [transom] : [])], glass: state === 'ajar' ? 0x2c2d2a : 0x6e7876 });
  s.put('matte', GREEN, M.face(box(a, b, y0, y0 + 0.46), { z: -deep + 0.055, blocks: 0 }));
}

/** The stone round a plain window: a frame with short ears on every third course, a lintel, and a thin cap where `cap` says so. */
export function surround(s, { x, y0, y1, w, cap = true, head = 0.3, tint, ears = 0.583 }) {
  const a = x - w / 2,
    b = x + w / 2,
    side = 0.26,
    top = y1 + head;
  s.add('cut', plate([[a - side, y0], [a, y0], [a, y1], [b, y1], [b, y0], [b + side, y0], [b + side, y1 + 0.04], [b + side + 0.09, y1 + 0.04], [b + side + 0.09, top], [a - side - 0.09, top], [a - side - 0.09, y1 + 0.04], [a - side, y1 + 0.04]], 0, 0.045, { tint }));
  if (cap) s.add('cut', ledge([[0, 0], [0.05, 0.01], [0.07, 0.04], [0.11, 0.05], [0.11, 0.09], [0, 0.1]], a - side - 0.12, b + side + 0.12, top, { tint }));
  if (s.far) return;
  for (let y = y1 - 0.62; y > y0 + 0.2; y -= ears) for (const k of [-1, 1]) {
    const p = k < 0 ? a - side - 0.075 : b + side;
    s.add('cut', unbacked(stone(p, p + 0.075, y, y + 0.29, 0, 0.045, { bevel: 0, tint })));
    s.put('plain', EDGE, ...[y - 0.012, y + 0.29].map(q => M.face(box(k < 0 ? p : b + 0.17, k < 0 ? a - 0.17 : p + 0.075, q, q + 0.012), { z: 0.048, blocks: 0 })));
  }
  s.put('plain', EDGE, ...[-1, 1].map(k => M.face(box(x + k * (w / 2 + 0.15) - 0.007, x + k * (w / 2 + 0.15) + 0.007, y0 + 0.1, y1 + 0.02), { z: 0.049, blocks: 0 })));
}

/** Gives a carved leaf the tone of the stone it lies on. */
function shaded(g, tint = 0xffffff) {
  const c = g.attributes.color,
    f = [16, 8, 0].map(b => (((tint >> b) & 255) / 255) ** 2.2 * 0.8);
  if (c) for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * f[0], c.getY(i) * f[1], c.getZ(i) * f[2]);
  return g;
}

/** A flat pilaster with a palmette for its capital, x its middle. */
export function pilaster(s, x, y0, y1, { w = 0.27, out = 0.07, tint } = {}) {
  s.add('cut', stone(x - w / 2, x + w / 2, y0, y1 - 0.4, 0, out, { bevel: 0.008, tint }), stone(x - w / 2 - 0.02, x + w / 2 + 0.02, y1 - 0.4, y1 - 0.33, 0, out + 0.03, { bevel: 0.01, tint }), stone(x - w / 2, x + w / 2, y1 - 0.33, y1, 0, out - 0.01, { bevel: 0, tint }));
  if (s.near) s.add('cut', at(fan(0.1, 0.3, [-62, -34, 0, 34, 62], { sizes: [0.6, 0.85, 1, 0.85, 0.6], teeth: 1 }).map(g => shaded(g, tint)), x, y1 - 0.32, out - 0.015));
}

/** The low relief of running scrolls that fills a frieze from x0 to x1 round the height y. */
export function scrolls(s, x0, x1, y, r = 0.085, tint) {
  if (s.far) return;
  const n = Math.max(2, Math.round((x1 - x0) / (r * 3.1))),
    p = (x1 - x0) / n;
  for (let i = 0; i < n; i++) s.add('cut', at(M.volute(r, 0.02, { turns: 1.4, n: 14, side: i % 2 ? 1 : -1, tint }), x0 + (i + 0.5) * p, y + (i % 2 ? 0.02 : -0.02), 0.02));
}

/** The stepped frame of the richer windows: three flat bands that go back towards the opening, pilasters with palmettes outside and a frieze of scrolls above. */
export function stately(s, { x, y0, y1, w, frieze, reach = 0.62, tint }) {
  const a = w / 2,
    legs = (r, z, d) => s.add('cut', plate([[x - r, y0], [x - a, y0], [x - a, y1], [x + a, y1], [x + a, y0], [x + r, y0], [x + r, y1 + (r - a)], [x - r, y1 + (r - a)]], z, d, { tint }));
  legs(a + 0.36, 0, 0.05);
  legs(a + 0.24, 0.05, 0.03);
  legs(a + 0.12, 0.08, 0.02);
  if (s.near) for (const [r, z] of [[a + 0.365, 0.052], [a + 0.245, 0.082], [a + 0.125, 0.102]]) s.put('plain', EDGE, wire([[[x - r, y0], [x - r, y1 + r - a], [x + r, y1 + r - a], [x + r, y0]]], { w: 0.014, d: 0, z }));
  for (const k of [-1, 1]) pilaster(s, x + k * (a + reach - 0.14), y0, y1 + 0.52, { w: 0.24, out: 0.06, tint });
  if (!frieze) return;
  s.add('cut', plate(box(x - a - reach, x + a + reach, y1 + 0.44, frieze), 0, 0.03, { tint }));
  scrolls(s, x - a - reach + 0.1, x + a + reach - 0.1, (y1 + 0.5 + frieze) / 2 + 0.03, 0.09, tint);
}

/** A fluted bracket under a sill or slab: x its middle, top its upper edge. */
export function bracket(s, x, top, { w = 0.2, tall = 0.4, out = 0.3, tint } = {}) {
  const side = [[0, -tall], [out * 0.25, -tall], [out * 0.34, -tall * 0.7], [out * 0.6, -tall * 0.4], [out, -tall * 0.24], [out, 0], [0, 0]];
  s.add('cut', at(M.slab(side, w, { blocks: 0, back: true, tint }), x - w / 2, top, 0, [0, -PI / 2, 0]));
  if (s.far) return;
  for (const k of [-0.3, 0, 0.3]) s.add('cut', at(M.rod([[0, -tall * 0.95, out * 0.27], [0, -tall * 0.6, out * 0.44], [0, -tall * 0.36, out * 0.7]], 0.013, { n: 4, tint }), x + k * w, top, 0.01));
}
