// A front: one plot's wall on one street. A style fills in its layout; this file turns that into the record the wall shader reads
// and into the list of openings the mouldings are placed by. See docs/FACADES.md.
import { hash, clamp } from '../data.js';
import { callers } from './names.js';
import { aged } from './lived.js';
import { lease } from './chains.js';
import { pierced, complete, put4, rise } from './openings.js';

export const SURF = { stock: 0, red: 1, brick: 0, stucco: 2, paint: 2, stone: 3, concrete: 5, smooth: 6, metal: 7, tile: 8, faience: 8, granite: 9, timber: 10, painted: 11 }; // names a style may use for a surface
const HEAD = { none: 0, brick: 1, stone: 2, hood: 3 }, DOOR = { panel: 0, glazed: 1, boarded: 2, flush: 3 }, KIND = { windows: 0, house: 2, curtain: 3, blank: 4, open: 5 };
const key = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h & 0xffff; }, keys = new Map(), num = k => typeof k === 'number' ? k : keys.get(k) ?? (keys.set(k, key(k)), keys.get(k));

/** Small tools handed to every style. o is a plot or a front: anything with a seed. k names the question, so each answer is steady. */
export const H = {
  hash, clamp,
  rnd: (o, k) => hash(o.seed, num(k)), range: (o, k, a, b) => a + (b - a) * hash(o.seed, num(k)), chance: (o, k, p) => hash(o.seed, num(k)) < p, pick: (o, k, list) => list[Math.floor(hash(o.seed, num(k)) * list.length)],
  /** Mixes two colours. */
  mix(a, b, t) { let o = 0; for (const s of [16, 8, 0]) o |= Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s; return o; },
  /** Lighter (k > 1) or darker (k < 1). */
  tone(a, k) { let o = 0; for (const s of [16, 8, 0]) o |= Math.min(255, Math.round((a >> s & 255) * k)) << s; return o; },
  /** Divides a wall of height h into storeys: ground, then first, then as many upper ones as fit, then an optional attic. Returns their heights; they add up to h exactly. */
  storeys(h, { ground = 3.6, first, upper = 3, attic = 0, min = 0, max = 8 } = {}) {
    h = Math.max(h, .3); if (h < ground + 1.9) return [h]; const f = first ?? upper, rest = h - ground; let a = [f], best = 1e9; for (let n = 0; n < max - 1; n++) for (const top of attic ? [attic] : [0]) { const b = [f]; for (let i = 0; i < n; i++) b.push(upper); if (top) b.push(top); if (!n && attic) { const q = Math.abs(Math.log(rest / f)); if (q < best && min < 3) { best = q; a = [f]; } } if (b.length + 1 > max || b.length + 1 < min && n < max - 2) continue; const e = Math.abs(Math.log(rest / b.reduce((s, v) => s + v, 0))); if (e < best) { best = e; a = b; } } // whichever count needs the least stretching
    let t = 0; for (const v of a) t += v; const g = clamp(ground * (1 + (rest / t - 1) * .35), 2.6, h - 1), k = (h - g) / t; return [g, ...a.map(v => v * k)];
  },
};

export class Front {
  /** pts: [x, z, x, z, ...] along the wall, left to right as seen from the street. */
  constructor(plot, pts, H0, o) { this.plot = plot; pts = this.pts = Array.from(pts); const n = pts.length / 2, S = this.S = [0]; for (let i = 1; i < n; i++) S[i] = Math.fround(S[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1])); this.W = S[n - 1]; this.H = H0; this.y0 = 0; this.main = true; this.pave = 99; this.street = ''; this.rank = 9; this.e = -1; this.joinL = this.joinR = 0; this.seed = plot.seed; this.gaps = null; Object.assign(this, o); }
  /** World place and direction at x metres from the left. */
  at(x, o = {}) { const { S, pts } = this, n = S.length; let i = 1; while (i < n - 1 && x > S[i]) i++; const L = S[i] - S[i - 1] || 1, tx = (pts[i * 2] - pts[i * 2 - 2]) / L, tz = (pts[i * 2 + 1] - pts[i * 2 - 1]) / L, d = x - S[i - 1]; o.x = pts[i * 2 - 2] + tx * d; o.z = pts[i * 2 - 1] + tz * d; o.tx = tx; o.tz = tz; o.nx = -tz; o.nz = tx; o.i = i; return o; }
  rnd(k) { return H.rnd(this, k); } range(k, a, b) { return H.range(this, k, a, b); } chance(k, p) { return H.chance(this, k, p); } pick(k, list) { return H.pick(this, k, list); }
}

const FL = { h: 3, n: 1, kind: 'windows' };
/** Does business go on on this ground floor? */
const trading = (q, f) => !f.y0 && (q.shops || f.W > 3.4 && (f.main && f.plot.use !== 'house' && (q.kind ?? 'windows') !== 'curtain' || f.e >= 0 && !/public|church/.test(f.plot.style?.meta.id) && callers(f).length > 0));
/** Checks and completes what a style returned. Every floor gets y (its base), x0, bw (bay width), win and a list of openings on demand. */
export function finish(L, f) {
  L.wall ??= 'stock'; L.color ??= 0xa58d62; L.trim ??= 0xc9c2b2; L.frame ??= 0xe4e2da; L.dirt ??= .5; if (L.floors.length > 8) { const more = L.floors.splice(8); L.floors[7].h += more.reduce((a, q) => a + q.h, 0); L.floors[7].repeat = more.length + 1; } let y = f.y0;
  L.floors.forEach((q, i) => { if (!i && !q.openings && trading(q, f)) { Object.assign(q, pierced(f, q), { doors: undefined }); for (const s of q.shops || []) s.sign = -1; } /* every ground floor with shops is a wall with openings */ for (const k in FL) q[k] ??= FL[k]; q.i = i; q.y = y; y += q.h; if (q.shops && !q.openings) { q.kind = 'shop'; q.n = q.shops.length; } if (q.doors?.length && q.kind === 'windows') q.kind = 'house'; q.x0 ??= 0; q.n = Math.max(0, Math.round(q.n)); q.bw ??= (f.W - q.x0 * 2) / Math.max(1, q.n); const rep = q.repeat || 1, lh = q.h / rep; q.lh = lh; if (q.kind !== 'shop' && !q.openings && (q.bw < .8 || !q.n)) { q.n = 0; q.kind = 'blank'; }
    if (q.openings) q.win = { w: 1.8, h: 3, sill: 0, arch: 0, cols: 1, rows: 1, meet: 0, fw: .05, lights: 1, depth: .25 }; else if (q.win && q.kind !== 'shop') { const w = q.win; w.sill ??= .8; w.arch ??= 0; w.cols ??= 1; w.rows ??= 1; w.meet ??= 0; w.lights ??= 1; w.fw ??= .06; w.depth ??= .13; w.w = Math.min(w.w ?? 1.1, q.bw - .24); w.h = Math.min(w.h ?? 1.7, lh - w.sill - .12); if (w.h < .3 || w.w < .3) q.kind = 'blank'; } else if (q.kind === 'windows') q.kind = 'blank';
    if (q.doors?.length) { const d = q.door ??= {}; d.w ??= .95; d.fan ??= .5; d.h = Math.min(d.h ?? 2.1 + d.fan, q.h - .25); d.sill ??= .15; d.arch ??= 0; d.color ??= 0x1a1c1e; d.kind ??= 'panel'; d.depth ??= .22; d.w = Math.min(d.w, q.bw - .2); }
if (q.openings) complete(f, q); });
  L.parapet = f.H - y; aged(L, f); if (L.floors[0].openings) lease(f, L); return L;
}
/** Every opening of floor q: {x (middle), y (bottom), w, h, i, floor, door, blank, arch}. */
export function openings(L, f, q) {
  const out = []; if (q.openings) return q.openings.map((o, i) => ({ x: o.x, y: q.y + (o.sill || 0), w: o.w, h: o.h - (o.sill || 0), arch: rise(o) / (o.w / 2), i, floor: 0, door: o.use === 'door', use: o.use, q })); if (!q.n || q.kind === 'shop' || q.kind === 'blank' || q.kind === 'curtain') return out; const lh = q.lh; for (let r = 0; r < (q.repeat || 1); r++) for (let i = 0; i < q.n; i++) { const door = !!q.doors?.includes(i), o = door ? q.door : q.win, x = q.x0 + (i + .5) * q.bw; out.push({ x, y: q.y + r * lh + o.sill, w: o.w, h: o.h, arch: o.arch, i, floor: q.i + r, door, blank: !!q.blanks?.includes(i), q }); } return out;
}

/** The records of all fronts, four numbers to a texel, 2048 texels to a row. */
export class Records {
  constructor() { this.a = new Float32Array(1 << 17); this.n = 0; }
  need(k) { if ((this.n + k) * 4 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; } }
  put(x, y, z, w) { const i = this.n++ * 4, a = this.a; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = w; }
  /** Writes a finished layout and returns where it starts. */
  add(L, f) {
    const F = L.floors, n = F.length, R = this.n; this.need(8 + n * 6 + 90 + 60); let ex = 4 + n * 4; const c = L.cornice, last = F[n - 1], put = this.put.bind(this);
    put((SURF[L.wall] ?? 0) + 16 * (f.plot.purpose ?? 0) + 128 * (f.plot.epoch ?? 1), (f.seed % 997) / 7, n, last.repeat ? last.lh : 0); put(L.trim, L.frame, L.dirt, c ? Math.round(clamp(c.top ?? 0, 0, 20) * 100) * 256 + Math.round(clamp(c.h, 0, 2.5) * 100) : 0); const b = i => i < n ? F[i].y + F[i].h : 1e9; put(b(0), b(1), b(2), b(3)); put(b(4), b(5), b(6), b(7));
    for (const q of F) { const w = q.win || { w: 1, h: 1, sill: 1, arch: 0, cols: 1, rows: 1, meet: 0, fw: .06, lights: 1, depth: .13 }, k = KIND[q.kind] ?? 0; put(q.x0, q.bw, q.n, k);
      if (k === 5) put(q.base.plinth, q.base.plinthColor, SURF[q.base.plinthMat ?? 'granite'] ?? 9, 0); else if (k === 3) put(q.post ?? .04, w.h, w.sill, 0); else put(w.w / 2, w.h, w.sill, w.arch); let m = 0; for (const d of q.doors || []) if (d < 12) m += 2 ** d; for (const d of q.blanks || []) if (d < 12) m += 2 ** (d + 12);
      put(w.cols + w.rows * 16 + (w.meet ? 256 : 0) + Math.round(w.fw * 100) * 512 + w.lights * 16384, (HEAD[q.head] ?? 0) + Math.min(31, Math.round((q.headH ?? .25) / .05)) * 8 + Math.round((q.trimW ?? 0) * 100) * 256 + (q.sills === false ? 0 : 16384), m, q.band ?? 0); put(q.color ?? -1, (SURF[q.wall ?? L.wall] ?? 0) + Math.round((q.rust ?? 0) * 100) * 16, w.depth, k === 5 || q.doors?.length ? ex : 0); if (k === 5) ex += q.n * 4; else if (q.doors?.length) ex += 2; }
    for (const q of F) if (q.kind === 'open') for (const o of q.openings) put4(put, o); else if (q.doors?.length) { const d = q.door; put(d.w / 2, d.h, d.sill, d.arch); put(d.color, DOOR[d.kind] ?? 0, d.fan, d.depth); }
    return R;
  }
  data() { const h = Math.max(1, Math.ceil(this.n / 2048)), a = this.a.slice(0, h * 2048 * 4); if (a.length === h * 8192) return { a, h }; const b = new Float32Array(h * 8192); b.set(a); return { a: b, h }; }
}
