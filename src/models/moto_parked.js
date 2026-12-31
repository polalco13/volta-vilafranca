import { squarePlate, number } from './_car.js';
import { build as bare } from './moto_scooter.js';
// Three machines side by side on their stands, as they fill the corners of the Eixample: a scooter, a big scooter with a case, a naked motorbike. Fronts to -z, 2.5 m wide. The scooter takes the colour of the copy.
export const meta = {
  id: 'moto_parked', name: 'Parked motorbikes', kind: 'vehicle',
  about: 'The cut corners of the Eixample, made so that trams could turn, now hold long rows of parked motorbikes.',
};
/** The scooter of moto_scooter.js without its rider; big: with a tall see-through screen. */
function scooter(k, far, big) { const m = bare(k, far ? 1 : 0, { bare: true }); m.clear = []; return big ? screen(k, m, far) : m; }
/** Puts the tall screen on the pieces m of a scooter. */
export function screen(k, m, far) {
  const n = far ? 3 : 8; m.clear ??= [];
  const at = (t, i) => { const a = (i / n - .5) * 1.7, w = .2 + .03 * Math.sin(t * 3); return [Math.sin(a) * w, 1.0 + t * .46, -.34 - Math.cos(a) * .17 + t * .17]; }, rows = [0, .35, .7, 1].map(t => Array.from({ length: n + 1 }, (_, i) => at(t, i))), tint = g => { const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, .0104, .34 / 20, .0104); return g; };
  m.clear.push(tint(k.skin(rows, 0xffffff)), tint(k.skin(rows.slice().reverse(), 0xffffff))); if (!far) m.matte.push(k.tube([...rows.map(q => q[0]), ...rows[3].slice(1, -1), ...rows.map(q => q[n]).reverse()], .006, 0x17191b, 26, 4)); return m;
}
function motorbike(k, far) {
  const V = a => new k.THREE.Vector3(...a), body = (L, hex, n) => { if (far) return k.body(L, hex, n); const P = new k.THREE.CatmullRomCurve3(L.map(q => V(q.at))), Q = new k.THREE.CatmullRomCurve3(L.map(q => V([...q.r, 0]))), m = (L.length - 1) * 3; return k.body(Array.from({ length: m + 1 }, (_, i) => { const r = Q.getPoint(i / m); return { at: P.getPoint(i / m).toArray(), r: [Math.max(.006, r.x), Math.max(.004, r.y)] }; }), hex, n); }, { rod, box, cyl } = k, sg = far ? 6 : 14, D = 0x17181a, tint = [], matte = [], metal = [], W = 0xffffff, F = -.72, R = .69, r = .31, n = far ? 4 : 8;
  const wheel = (z, w) => { matte.push(k.paint(new k.THREE.TorusGeometry(r - w, w, far ? 4 : 9, far ? 12 : 28), 0x131314, 0, r, z, 0, Math.PI / 2, 0)); metal.push(k.paint(new k.THREE.TorusGeometry(r - w * 1.9, .016, 4, far ? 10 : 24), 0x34373a, 0, r, z, 0, Math.PI / 2, 0)); if (far) { matte.push(cyl(.19, .19, .03, 0x222426, 10, 0, r, z, 0, 0, Math.PI / 2)); return; } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; metal.push(rod([0, r, z], [0, r + Math.sin(a) * (r - w * 2), z + Math.cos(a) * (r - w * 2)], .02, 0x3b3f42, .013, 6)); } metal.push(cyl(.14, .14, .006, 0x9ea2a4, 22, .062, r, z, 0, 0, Math.PI / 2), cyl(.05, .05, .13, 0x4d5154, 10, 0, r, z, 0, 0, Math.PI / 2)); }; wheel(F, .058); wheel(R, .078);
  tint.push(body([{ at: [0, .86, -.4], r: [.09, .07] }, { at: [0, .9, -.26], r: [.15, .11] }, { at: [0, .88, -.08], r: [.145, .11] }, { at: [0, .8, .1], r: [.09, .06] }], W, sg), body([{ at: [0, .8, .52], r: [.1, .05] }, { at: [0, .87, .74], r: [.075, .045] }, { at: [0, .92, .9], r: [.03, .02] }], W, sg), body([{ at: [0, .63, -1.0], r: [.03, .012] }, { at: [0, .655, -.76], r: [.07, .03] }, { at: [0, .62, -.5], r: [.05, .02] }], W, sg));
  matte.push(body([{ at: [0, .83, .04], r: [.09, .035] }, { at: [0, .83, .22], r: [.14, .05] }, { at: [0, .85, .42], r: [.14, .05] }, { at: [0, .905, .56], r: [.12, .045] }, { at: [0, .93, .76], r: [.07, .03] }], 0x121315, sg));
  // engine, frame, pipes
  metal.push(box(.3, .24, .34, 0x35383b, 0, .4, .02), cyl(.12, .12, .36, 0x4a4e51, far ? 8 : 18, 0, .38, .09, 0, 0, Math.PI / 2), rod([0, .46, -.06], [0, .72, -.2], .1, 0x585d60, .11, n)); if (!far) for (let i = 0; i < 5; i++) metal.push(k.put(box(.25, .014, .25, 0x74797c), { at: [0, .53 + i * .037, -.095 - i * .019], rot: [.48, 0, 0] }));
  for (const s of [-1, 1]) { metal.push(rod([s * .09, .92, -.42], [s * .095, r, F], .024, 0xa2a6a8, .03, n), rod([s * .1, .82, -.36], [s * .1, .42, .22], .02, D, .02, n), rod([s * .1, .42, .22], [s * .11, r, R], .026, 0x2a2c2f, .024, n), rod([s * .09, .8, -.1], [s * .08, .84, .6], .016, D, .016, n)); matte.push(rod([s * .07, 1.0, -.41], [s * .34, 1.05, -.3], .014, D, .018, n)); if (far) continue; metal.push(rod([s * .22, 1.04, -.34], [s * .3, 1.2, -.35], .005, 0x1d1e20, .005, 5), rod([s * .2, .28, .16], [s * .28, .28, .16], .012, 0x6c7073, .012, 6)); matte.push(k.put(k.ball(.06, D), { at: [s * .33, 1.23, -.35], scale: [1.2, .75, .3] })); matte.push(k.put(k.ball(.024, 0xd97812), { at: [s * .17, .86, -.52] })); }
  if (!far) { for (const x of [-.05, .05]) metal.push(k.tube([[x, .55, -.24], [x * 1.4, .4, -.34], [x * 1.5, .22, -.24], [.1, .18, .1], [.15, .24, .3]], .019, 0x8c7d66, 22, 7)); matte.push(k.cyl(.085, .1, .05, 0x1d1f21, 16, 0, .92, -.52, Math.PI / 2), k.lathe([[.085, 0], [.07, .02], [0, .03]], 0xd4dadc, 16, 0, .92, -.545, -Math.PI / 2), box(.17, .06, .07, D, 0, 1.03, -.44, -.4)); matte.push(box(.1, .05, .02, 0x9b1f1a, 0, .9, .915), box(.18, .2, .012, D, 0, .66, .93, .3)); metal.push(rod([-.1, .24, .1], [-.27, .035, .0], .012, 0x6c7073, .012, 6)); matte.push(k.tube([[.12, .5, .5], [.12, .36, .66], [.1, .3, .72]], .012, 0xc27a1c, 8, 5)); }
  metal.push(rod([.17, .27, .28], [.2, .42, .74], .05, 0x9da1a3, .056, far ? 6 : 14));
  return { tint, matte, metal };
}
/** Where the three stand in the row: [right, back, turned, leaning]. */
export const STAND = [[-.82, .04, .07, .05], [0, -.05, -.03, .04], [.84, .02, .05, .11]];
/** o.without: places of STAND that are empty, because somebody rides that one (src/drive/moto). */
export function build(k, detail, { without = [] } = {}) {
  const far = detail > 0, P = { tint: [], paint: [], matte: [], metal: [], cloth: [], glass: [], clear: [] }, pl = [], col = new k.THREE.Color();
  const place = (n, make, hex, s, tail) => { if (without.includes(n)) return; const m = make(), [x, z, yaw, lean] = STAND[n], o = { at: [x, 0, z], rot: [0, yaw, lean], scale: s }; for (const q in m) if (q !== 'tint') P[q].push(...k.put(m[q].flat(3).filter(Boolean), o)); for (const g of k.put(m.tint.flat(3), o)) { if (hex === null) { P.tint.push(g); continue; } col.set(hex); const a = g.attributes.color.array; for (let i = 0; i < a.length; i += 3) { a[i] *= col.r; a[i + 1] *= col.g; a[i + 2] *= col.b; } P.paint.push(g); } const [y, q, t] = tail; if (far) P.matte.push(k.put(k.box(.22, .16, .012, 0xdcdcd6, 0, y, q, t), o)); else { const i = n, c = k.card(.22, .16, 0, y, q, t), u = c.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, (u.getX(j) + i) / 3, u.getY(j)); pl.push(k.put(c, o)); } };
  place(0, () => scooter(k, far, false), null, 1, [.5, .8875, -.12]); place(1, () => scooter(k, far, true), 0x46525c, [1.1, 1.07, 1.1], [.5, .8875, -.12]); place(2, () => motorbike(k, far), 0x9c1a1c, 1, [.66, .942, .3]);
  return { parts: P, contact: far || without.length ? false : [1.15, .8, .35, .55], extra: far ? [] : [k.decal(k.merge(pl), 660, 160, c => { for (let i = 0; i < 3; i++) squarePlate(c, number(k, i + 6), i * 220, 0, 1); }, { key: 'moto-parked-plates', rough: .45 })] };
}
