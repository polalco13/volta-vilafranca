import * as M from '../monument.js';
import { net, ring, round, stone, wire } from './parts.js';

export const IRON = 0x5f6467;

/**
 * The railings of Casa Pere Llibre for a wall h (near, far, put): railing() a rail round a balcony with lines of one's own, starred() the balconies with stars in rings between plaited bands,
 * mesh(length, floor) the net of an upper floor and high(bands) its height, NETS the bands of each.
 */
export function railings(h) {
  const { near, far } = h;
  /** A rail and its uprights round a balcony, with `lines` drawn flat for its three sides together. */
  const railing = (x, w, y, out, hex, lines, tall, thick = 0.016) => {
    const full = w + out * 2,
      shapes = [wire(lines, { w: far ? thick * 1.7 : thick, d: 0.012 })];
    if (near) shapes.push(...[0.02, tall].map(v => M.rod([[-full / 2, v, 0], [-w / 2, v, 0], [w / 2, v, 0], [full / 2, v, 0]], 1, { flat: [0.022, 0.034] })));
    else shapes.push(wire([[[-full / 2, tall], [full / 2, tall]]], { w: 0.05, d: 0 }));
    h.put('matte', hex, M.put(round(shapes, w, out), { at: [x, y, 0] }));
    if (near) for (const s of [-1, 1]) h.put('matte', hex, stone(x + s * (w / 2) - 0.02, x + s * (w / 2) + 0.02, y, y + tall + 0.02, out - 0.02, out + 0.02, { bevel: 0 }));
  };

  /** The nets of the upper floors, each with a mesh of its own. */
  const NETS = {
    2: { pitch: 0.165, bands: [[0.24, 4], [0.36, 0], [0.24, 3]] },
    3: { pitch: 0.16, bands: [[0.214, 3], [0.22, 0], [0.115, 2], [0.19, 0], [0.21, 3]] },
    4: { pitch: 0.098, bands: [[0.194, 4], [0.18, 0], [0.13, 2], [0.165, 0], [0.18, 4]] },
  };
  const high = bands => bands.reduce((t, [v]) => t + v, 0);
  const mesh = (length, floor) => {
    const { pitch, bands } = NETS[floor];
    return near ? net(length, pitch, bands) : net(length, pitch * 2, [[high(bands), 0]]);
  };

  /** The plaited band of the first floor's railings: from x0 to x1, foot at y, tall high. */
  const plait = (x0, x1, y, tall) => {
    const n = Math.max(1, Math.round((x1 - x0) / 0.148)),
      c = (x1 - x0) / n,
      L = [];
    for (const v of [0, 0.22, 0.78, 1]) L.push([[x0, y + tall * v], [x1, y + tall * v]]);
    for (let i = 0; i < n; i++) {
      const p = (u, v) => [x0 + (i + u) * c, y + v * tall];
      L.push([p(0.22, 0), p(0.22, 0.28), p(0.78, 0.72), p(0.78, 1)], [p(0.78, 0), p(0.78, 0.28), p(0.22, 0.72), p(0.22, 1)], [p(0.06, 0.36), p(0.06, 0.64)], [p(0.94, 0.36), p(0.94, 0.64)]);
    }
    return L;
  };
  /** One ring with its star: ten straps bent at a small inner star and ten chords. */
  const star = (x, y, R) => {
    const r = R - 0.008,
      at = (q, deg) => [x + Math.cos((deg * M.PI) / 180) * q, y + Math.sin((deg * M.PI) / 180) * q],
      L = [];
    for (let j = 0; j < 10; j++) {
      const c = 90 + 36 * j;
      L.push([at(r, c + 44.5), at(R * 0.205, c), at(r, c - 44.5)], [at(r, c + 44.5), at(r, c - 44.5)]);
    }
    return L;
  };
  /** A railing of the first floor: stars in rings between plaited bands; the wide one is plaited all round. flat: its thin wires without thickness, for places where nobody comes close. */
  const starred = (x, w, y, out, count, framed, flat = false) => {
    const tall = 0.95,
      band = 0.165,
      side = framed ? 0.17 : 0,
      z = out,
      deep = flat ? 0 : 0.01;
    if (far) return railing(x, w, y, out, IRON, [...net(w + out * 2, 0.2, [[tall, 0]]), [[-w / 2, tall / 2], [w / 2, tall / 2]]], tall);
    const at = (g, dx = 0) => M.put(g, { at: [x + dx, y, z] }),
      x0 = -w / 2 + 0.03 + side,
      x1 = -x0,
      step = (x1 - x0) / count,
      R = Math.min(step, tall - band * 2) / 2,
      thin = [],
      rings = [];
    for (let i = 0; i < count; i++) {
      const c = x0 + (i + 0.5) * step;
      rings.push(ring(c, tall / 2, R, 32));
      thin.push(...star(c, tall / 2, R));
    }
    const bands = [...plait(-w / 2 + 0.03, w / 2 - 0.03, 0.015, band - 0.03), ...plait(-w / 2 + 0.03, w / 2 - 0.03, tall - band + 0.005, band - 0.03)];
    if (framed) for (const s of [-1, 1]) for (const l of plait(0, tall - band * 2, 0, side - 0.02)) bands.push(l.map(([a, b]) => [s * (w / 2 - 0.03 - b), band + a]));
    h.put('matte', IRON, at(wire(thin, { w: 0.011, d: deep })), at(wire(bands, { w: 0.012, d: deep, z: 0.002 })), at(wire(rings, { w: 0.024, d: 0.016, z: 0.004 })));
    h.put('matte', IRON, at(wire([[[x0, band], [x1, band], [x1, tall - band], [x0, tall - band], [x0, band]], [[-w / 2, 0.01], [w / 2, 0.01]], [[-w / 2, tall], [w / 2, tall]]], { w: 0.022, d: 0.02, z: 0.006 })));
    const curls = [];
    for (let i = 0; i <= count; i++) for (const v of [-1, 1]) for (const s of [-1, 1]) {
      if ((i === 0 && s < 0) || (i === count && s > 0)) continue;
      const corner = x0 + i * step,
        top = tall / 2 + v * (tall / 2 - band);
      curls.push(M.scroll(corner + s * 0.05, top - v * 0.045, 0.085, { n: 12, flip: s * v < 0 }), M.scroll(corner + s * 0.02, top - v * 0.125, 0.05, { n: 9, flip: s * v > 0 }), [[corner + s * 0.09, top - v * 0.02], [corner + s * 0.15, top - v * 0.022]]);
    }
    for (let i = 0; i <= count; i++) for (const v of [-1, 1]) curls.push([[x0 + i * step, tall / 2 + v * (tall / 2 - band)], [x0 + i * step, tall / 2 + v * 0.1]]);
    h.put('matte', IRON, at(wire(curls, { w: 0.013, d: deep, z: 0.005 })));
    for (const s of [-1, 1]) {
      h.put('matte', IRON, stone(x + s * (w / 2) - 0.026, x + s * (w / 2) + 0.026, y - 0.01, y + tall + 0.02, z - 0.03, z + 0.022, { bevel: 0.004 }));
      const panel = [...plait(0, z - 0.03, 0.015, band - 0.03), ...plait(0, z - 0.03, tall - band + 0.005, band - 0.03), ...plait(0, tall - band * 2, 0, z - 0.05).map(l => l.map(([a, b]) => [b + 0.01, band + a]))];
      h.put('matte', IRON, M.put(wire(panel, { w: 0.012, d: deep }), { rot: [0, (s * M.PI) / 2, 0], at: [x + s * (w / 2), y, s > 0 ? z - 0.02 : 0.01] }));
    }
    h.put('matte', IRON, M.put(M.rod([[-w / 2, 0, -z], [-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, 0, -z]], 1, { flat: [0.03, 0.05] }), { at: [x, y + tall + 0.012, z] }));
  };
  return { railing, starred, mesh, high, NETS };
}
