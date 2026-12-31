import * as M from '../monument.js';
import { guard, terrace } from './corner_iron.js';
import { on } from './corner_plan.js';
import { ledge, pilaster, window } from './corner_windows.js';
import { box, plate, stone, wire } from './parts.js';

const FOOT = 24.8,
  LIGHT = { y0: 25.32, y1: 27.4, w: 1.47 },
  /** The face of the window blocks and that of the wall behind them, before the wall below. */
  BLOCK = -0.15,
  WALL = -0.8,
  CREAM = 0xe6dab8,
  JOINT = 0x836e48,
  RAILED = 25.62;

const wallpath = (x0, x1, z, back) => [[x0, back], [x0, z], [x1, z], [x1, back]],
  upright = (p, q, y0, y1, tint) => M.surface([[[p[0], y0, p[1]], [q[0], y0, q[1]]], [[p[0], y1, p[1]], [q[0], y1, q[1]]]], { blocks: 0, tint });

/** The window of the attic with its flat frame and low guard. The face of the wall lies at z = 0 of `s`. */
function light(s, x, tint) {
  window(s, { x, ...LIGHT, state: 'shut', lift: 0.36, tint });
  const a = LIGHT.w / 2;
  s.add('cut', plate([[x - a - 0.17, FOOT + 0.3], [x + a + 0.17, FOOT + 0.3], [x + a + 0.17, LIGHT.y1 + 0.17], [x - a - 0.17, LIGHT.y1 + 0.17]], 0, 0.035, { tint, holes: [box(x - a, x + a, LIGHT.y0, LIGHT.y1)] }));
  guard(s, x - a, x + a, LIGHT.y0 + 0.02, 0.32, -0.05);
}

/** A cream panel in its thin raised border. */
function panel(s, x0, x1, y0, y1, tint) {
  s.put('plain', CREAM, M.face(box(x0, x1, y0, y1), { z: 0.008, blocks: 0 }));
  if (s.near) s.add('cut', wire([[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]], { w: 0.05, d: 0.03, z: 0.035 }));
}

/** The attic of a long front. from, to: ends of the wall set back; the block of windows stands before it between the outermost pilasters. */
export function attic(h, side, { axes, from, to, tint }) {
  const s = on(h, side, BLOCK),
    b = on(h, side, WALL),
    x0 = axes[0] - 1.34,
    x1 = axes.at(-1) + 1.34,
    back = WALL - BLOCK,
    head = 27.86;
  b.add('cut', M.face(box(from, to, FOOT, 29.32), { z: 0, blocks: 0, tint }));
  s.add('cut', M.face(box(x0, x1, FOOT, head), { z: 0, blocks: 0, tint, holes: axes.map(x => box(x - LIGHT.w / 2, x + LIGHT.w / 2, LIGHT.y0, LIGHT.y1)) }));
  s.add('cut', upright([x0, back], [x0, 0], FOOT, head, tint), upright([x1, 0], [x1, back], FOOT, head, tint));
  s.add('cut', M.moulding([[0, 0], [0.04, 0.01], [0.06, 0.07], [0.07, 0.12], [0.22, 0.17], [0.24, 0.24], [0.32, 0.3], [0.36, 0.36], [0.36, 0.41], [0, 0.42]], wallpath(x0, x1, 0, back), { y: head, blocks: 0, tint }));
  s.add('cut', M.prism([[x0, 0], [x1, 0], [x1, back], [x0, back]], head + 0.3, head + 0.415, { blocks: 0, tint }));
  s.add('cut', M.moulding([[0, 0], [0.03, 0], [0.04, 0.04], [0, 0.05]], [[x0, 0], [x1, 0]], { y: head - 0.17, blocks: 0, tint }));

  for (const x of axes) {
    light(s, x, tint);
    for (const k of [-1, 1]) {
      pilaster(s, x + k * 1.16, FOOT + 0.1, head - 0.06, { w: 0.28, out: 0.06, tint });
      s.add('cut', stone(x + k * 1.16 - 0.18, x + k * 1.16 + 0.18, RAILED, RAILED + 0.14, 0, 0.09, { bevel: 0.01, tint }));
    }
  }
  for (let i = 1; i < axes.length; i++) {
    const [a, c] = [axes[i - 1] + 1.36, axes[i] - 1.36];
    panel(s, a + 0.08, c - 0.08, RAILED + 0.33, head - 0.42, tint);
    panel(s, a + 0.02, c - 0.02, FOOT + 0.36, RAILED - 0.1, tint);
    s.add('cut', stone(a - 0.05, c + 0.05, RAILED, RAILED + 0.11, 0, 0.06, { bevel: 0.01, tint }));
  }

  for (const [p, q] of [[from, x0], [x1, to]]) {
    if (q - p < 0.2) continue;
    b.add('cut', M.moulding([[0, 0], [0.05, 0.01], [0.05, 0.08], [0, 0.1]], [[p, 0], [q, 0]], { y: RAILED, blocks: 0, tint }));
    b.put('plain', CREAM, M.face(box(p, q, FOOT + 0.38, RAILED - 0.1), { z: 0.008, blocks: 0 }));
    if (h.near) b.put('plain', JOINT, wire(Array.from({ length: 7 }, (_, i) => [[p, RAILED + 0.42 + i * 0.35], [q, RAILED + 0.42 + i * 0.35]]), { w: 0.032, d: 0.003, z: 0.012 }));
  }
  b.add('cut', M.moulding([[0, 0], [0.05, 0.02], [0.06, 0.09], [0.13, 0.13], [0.14, 0.2], [0, 0.22]], [[from, 0], [to, 0]], { y: 28.72, blocks: 0, tint }), M.moulding([[0, 0], [0.04, 0.01], [0.04, 0.08], [0, 0.09]], [[from, 0], [to, 0]], { y: 29.28, blocks: 0, tint }));
  b.add('cut', M.prism([[from, 0], [to, 0], [to, -0.3], [from, -0.3]], 29.3, 29.37, { blocks: 0, tint }), upright([to, -0.3], [from, -0.3], 29, 29.35, tint));
  terrace(h, [side.to(from + 0.55, WALL - 0.14), side.to(to - (axes.length === 2 ? 0.1 : 0.55), WALL - 0.14)], 29.37);
}

/** The attic of a narrow front, higher than the rest: a window under a pediment, toothed corner stones, a cornice and a parapet with a sunk panel. */
export function pavilion(h, side, { x, from, to, out = -0.1, tint }) {
  const s = on(h, side, out),
    back = -0.95,
    head = 29.0,
    crown = 29.94,
    a = LIGHT.w / 2;
  s.add('cut', M.face(box(from, to, FOOT, crown), { z: 0, blocks: 0, tint, holes: [box(x - a, x + a, LIGHT.y0, LIGHT.y1)] }));
  s.add('cut', upright([from, back], [from, 0], FOOT, crown, tint), upright([to, 0], [to, back], FOOT, crown, tint), upright([to, back], [from, back], 29, crown, tint));
  s.add('cut', M.moulding([[0, 0], [0.05, 0.02], [0.06, 0.09], [0.14, 0.13], [0.16, 0.22], [0, 0.24]], wallpath(from, to, 0, back), { y: head, blocks: 0, tint }), M.moulding([[0, 0], [0.05, 0.01], [0.06, 0.09], [0, 0.11]], wallpath(from, to, 0, back), { y: crown, blocks: 0, tint }));
  s.add('cut', M.prism([[from, 0], [to, 0], [to, back], [from, back]], crown, crown + 0.105, { blocks: 0, tint }));
  light(s, x, tint);
  for (const k of [-1, 1]) {
    pilaster(s, x + k * 1.08, FOOT + 0.1, 27.86, { w: 0.3, out: 0.07, tint });
    s.add('cut', stone(x + k * 1.08 - 0.19, x + k * 1.08 + 0.19, RAILED, RAILED + 0.14, 0, 0.1, { bevel: 0.01, tint }));
  }
  const half = 1.32,
    foot = 27.86,
    apex = 28.72;
  s.add('cut', ledge([[0, 0], [0.05, 0.01], [0.06, 0.06], [0.16, 0.1], [0.18, 0.16], [0, 0.17]], x - half, x + half, foot, { tint }));
  s.add('cut', plate([[x - half - 0.02, foot + 0.16], [x + half + 0.02, foot + 0.16], [x, apex - 0.1]], 0, 0.05, { tint }));
  for (const k of [-1, 1]) {
    const run = [[x + k * (half + 0.2), foot + 0.14], [x, apex - 0.02]],
      t = 0.13;
    s.add('cut', plate(k < 0 ? [run[0], run[1], [x, apex + t], [run[0][0], run[0][1] + t]] : [run[1], run[0], [run[0][0], run[0][1] + t], [x, apex + t]], 0, 0.18, { tint }));
  }
  if (h.near) {
    const n = 11,
      c = (head - RAILED - 0.16) / n;
    for (let i = 0; i < n; i++) for (const k of [0, 1]) {
      const long = i % 2 ? 0.38 : 0.55,
        y = RAILED + 0.14 + i * c;
      s.add('cut', stone(k ? to - long : from, k ? to : from + long, y + 0.006, y + c - 0.006, -0.02, 0.022, { bevel: 0.006, tint: 0xe9d6b4, piece: (i * 0.37 + k * 0.5) % 1 }));
    }
    s.put('plain', CREAM, ...[-1, 1].map(k => M.face(k < 0 ? box(from + 0.56, x - 1.26, RAILED + 0.16, head) : box(x + 1.26, to - 0.56, RAILED + 0.16, head), { z: 0.006, blocks: 0 })));
    panel(s, from + 0.95, to - 0.95, 29.38, 29.74, tint);
  }
  for (const [p, q] of [[from, x - 1.24], [x + 1.24, to]]) {
    s.add('cut', stone(p, q, RAILED, RAILED + 0.12, 0, 0.06, { bevel: 0.01, tint }));
    s.put('plain', CREAM, M.face(box(p + 0.08, q - 0.08, FOOT + 0.32, RAILED - 0.1), { z: 0.008, blocks: 0 }));
  }
}
