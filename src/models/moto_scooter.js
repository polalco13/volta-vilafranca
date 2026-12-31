import { squarePlate, number, beacons } from './_car.js';
// A 125 scooter and its rider: jacket, jeans, open helmet, a black case on the rack. Front faces -z. The body takes the colour of the copy.
export const meta = {
  id: 'moto_scooter', name: 'Scooter',
  about: 'Barcelona has more motorbikes and scooters for its size than almost any other city in Europe.',
  kind: 'vehicle', demo: { roll: .5, brake: 0 },
};
const BODY = 0xf4f4f2, BLK = 0x17191b, PLA = 0x24272a, GREY = 0x54595d, STL = 0xa9aeb1, TYRE = 0x161718, SILV = 0x8d9296, NAVY = 0x2b3340, JEAN = 0x33445c, SKIN = 0xb07b58, GLOVE = 0x1b1c1e;
/** What the rider wears and how the case is painted. */
const CITIZEN = { jacket: NAVY, hem: NAVY, sleeve: NAVY, legs: JEAN, helmet: 0xe9e7e0, crest: 0x2c3e6b, lid: 0x222427, yoke: 0xb8b4a8 }, OFFICER = { jacket: 0xc3d41c, hem: 0x141a2c, sleeve: 0x141a2c, legs: 0x141a2c, helmet: 0xf4f5f4, crest: 0x16296e, lid: 0xeef0ee, yoke: 0xd9dcda };
/** The blue lamps: beside the screen, and on the lid of the case. */
const LAMPS = [[.07, .06, .06, .2, 1.06, -.45, .6], [.08, .06, .06, .13, 1.165, .66, .7]];
const FA = [.27, -.62], RA = [.27, .60], WR = .27;

// ---------- everything printed: one 512 sheet with the plate and the dials
function art(c, k) {
  c.fillStyle = '#0c0f12'; c.fillRect(0, 0, 512, 512); squarePlate(c, number(k, 5), 0, 0, 256 / 220); c.strokeStyle = '#cfd6d8'; c.lineWidth = 5; c.beginPath(); c.arc(384, 104, 74, Math.PI, 0); c.stroke(); for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 + i / 8); c.beginPath(); c.moveTo(384 + Math.cos(a) * 60, 104 + Math.sin(a) * 60); c.lineTo(384 + Math.cos(a) * 73, 104 + Math.sin(a) * 73); c.stroke(); } c.strokeStyle = '#ff5030'; c.beginPath(); c.moveTo(384, 104); c.lineTo(356, 56); c.stroke();
}
function livery(c, k) {
  c.fillStyle = '#16296e'; c.fillRect(0, 256, 512, 128); c.fillStyle = '#f4f5f4'; c.font = `700 54px ${k.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GUÀRDIA URBANA', 256, 306, 480);
  for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#f4f5f4' : '#16296e'; c.fillRect(i * 16, 352 + j * 16, 16, 16); }
}

/** o.ride: the machine alone, in full, with bars and front wheel that turn, for src/drive/moto. o.bare: the machine alone, with fewer triangles and its lamps off, for moto_parked. o.police: with an officer of the Guàrdia Urbana, for moto_guardia. */
export function build(k, detail, o = {}) {
  const { THREE, skin, rod, cyl, lathe, box, paint, clamp, lerp, decal, merge } = k, far = detail > 0, X = Math.PI / 2, H = (a, b) => far ? b : o.bare && typeof a === 'number' ? Math.max(b, Math.round(a * .42)) : a;
  const tint = [], paintP = [], matte = [], cloth = [], metal = [], signal = [], dec = [], tau = Math.PI * 2, W = o.police ? OFFICER : CITIZEN, blue = o.police ? beacons(k, LAMPS, far) : null, pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  // smooth values between knots [[t, a, b, ...], ...]
  const at = (K, t) => { const n = K.length; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1); let i = 0; while (K[i + 1][0] < t) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, m = (j, q) => { const p = K[Math.max(0, j - 1)], r = K[Math.min(n - 1, j + 1)]; return (r[q] - p[q]) / (r[0] - p[0]); }; return a.slice(1).map((_, q) => { q++; const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[q] + (u3 - 2 * u2 + u) * h * m(i, q) + (3 * u2 - 2 * u3) * b[q] + (u3 - u2) * h * m(i + 1, q); }); };
  const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
  // closed skin through rings, capped, always facing out
  const hull = (rings, hex) => { const mid = r => { const c = [0, 0, 0]; for (const p of r) for (let i = 0; i < 3; i++) c[i] += p[i] / r.length; return r.map(() => c); }, R = [mid(rings[0]), ...rings, mid(rings[rings.length - 1])]; let v = 0; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < R[0].length; j++) { const n = (j + 1) % R[0].length, T = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); v += T(R[i][j], R[i][n], R[i + 1][j]) + T(R[i][n], R[i + 1][n], R[i + 1][j]); } return skin(v < 0 ? R.reverse() : R, hex, { closeU: true }); };
  const ringXY = (z, yc, hw, hh, e, seg) => Array.from({ length: seg }, (_, j) => { const a = (j + .5) / seg * tau; return [pw(Math.cos(a), 2 / e) * hw, yc + pw(Math.sin(a), 2 / e) * hh, z]; });
  // tube of changing section through [x, y, z, rx, ry]
  const sweep = (c, hex, { seg = 10, n = 12, e = 2, ref = [1, 0, 0], puff = 0 } = {}) => {
    if (far) { seg = 5; n = Math.min(n, Math.max(2, c.length - 2)); puff = 0; }
    const cu = new THREE.CatmullRomCurve3(c.map(q => new THREE.Vector3(q[0], q[1], q[2])), false, 'centripetal'), F = new THREE.Vector3(...ref), m = c.length - 1, rings = [];
    for (let i = 0; i <= n; i++) { const u = i / n, p = cu.getPoint(u), t = cu.getTangent(u), sx = F.clone().addScaledVector(t, -F.dot(t)).normalize(), sy = t.clone().cross(sx), a = Math.min(m - 1, Math.floor(u * m)), f = u * m - a, g = f * f * (3 - 2 * f), w = 1 + puff * (i % 2 ? 1 : -1), rx = lerp(c[a][3], c[a + 1][3], g) * w, ry = lerp(c[a][4] ?? c[a][3], c[a + 1][4] ?? c[a + 1][3], g) * w; rings.push(Array.from({ length: seg }, (_, j) => { const q = (j + .5) / seg * tau; return p.clone().addScaledVector(sx, pw(Math.cos(q), 2 / e) * rx).addScaledVector(sy, pw(Math.sin(q), 2 / e) * ry).toArray(); })); }
    return hull(rings, hex);
  };
  const quads = (g, f) => { const p = g.attributes.position, c = g.attributes.color, q = new THREE.Color(); for (let i = 0; i < p.count; i += 6) { const m = a => (p['get' + a](i) + p['get' + a](i + 1) + p['get' + a](i + 2) + p['get' + a](i + 4)) / 4, h = f(m('X'), m('Y'), m('Z')); if (h === undefined) continue; q.set(h); for (let j = 0; j < 6; j++) q.toArray(c.array, (i + j) * 3); } return g; };
  // bevelled box, cheap
  const bbox = (w, h, d, b, hex, ...p) => { if (far) return box(w, h, d, hex, ...p); const a = w / 2, c = h / 2, s = new THREE.Shape([[a, -c + b], [a, c - b], [a - b, c], [-a + b, c], [-a, c - b], [-a, -c + b], [-a + b, -c], [a - b, -c]].map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }); g.translate(0, 0, -d / 2 + b); return paint(g, hex, ...p); };
  // open sheet f(u, v): u in reading direction, v up. reg = [x, y, w, h] on the printed sheet
  const sheet = (f, nu, nv, hex, reg) => { if (far) { nu = Math.max(1, nu >> 1); nv = Math.max(1, nv >> 1); } const g = skin(span(0, 1, nv).map(v => span(0, 1, nu).map(u => f(u, v))), hex); if (!reg) return g; reg = [reg[0] + 3, reg[1] + 3, reg[2] - 6, reg[3] - 6]; const uv = new Float32Array(nu * nv * 12); let o = 0; for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) for (const [a, b] of [[j, i], [j + 1, i], [j, i + 1], [j + 1, i], [j + 1, i + 1], [j, i + 1]]) { uv[o++] = (reg[0] + a / nu * reg[2]) / 512; uv[o++] = 1 - (reg[1] + (1 - b / nv) * reg[3]) / 512; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
  const inn = q => [q[0] + 3, q[1] + 3, q[2] - 6, q[3] - 6], print = (w, h, reg, ...p) => { reg = inn(reg); const g = new THREE.PlaneGeometry(w, h), a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, (reg[0] + a.getX(i) * reg[2]) / 512, 1 - (reg[1] + (1 - a.getY(i)) * reg[3]) / 512); return paint(g, 0xffffff, ...p); };
  const both = f => [-1, 1].flatMap(s => [f(s)].flat());

  // what turns with the bars, taken out of the pieces that follow a mark
  const all = { tint, paint: paintP, matte, cloth, metal, dec }, turns = {}; let mark; const from = () => { mark = Object.fromEntries(Object.entries(all).map(([n, L]) => [n, L.length])); }, turned = () => { if (o.ride) for (const n in all) (turns[n] ??= []).push(...all[n].splice(mark[n])); };

  // ---------- wheels, about their axles
  const wheel = front => { const seg = H(28, 9), t = [], m = []; t.push(lathe(H([[.2, -.045], [.235, -.056], [.258, -.045], [.268, -.022], [WR, 0], [.268, .022], [.258, .045], [.235, .056], [.2, .045]], [[.2, -.05], [.255, -.05], [WR, 0], [.255, .05], [.2, .05]]), TYRE, seg).rotateZ(X));
    m.push(lathe([[.186, -.03], [.206, -.046], [.206, .046], [.186, .03], ...(far ? [] : [[.186, -.03]])], 0x3d4144, seg).rotateZ(X)); if (far) { m.push(cyl(.19, .19, .03, 0x2a2d2f, 10, 0, 0, 0, 0, 0, X)); return { matte: t, metal: m }; }
    for (let i = 0; i < 5; i++) { const a = i / 5 * tau; for (const q of [-.13, .13]) m.push(box(.026, .155, .02, 0x4a4e51, 0, .115, 0).rotateX(a + q)); } m.push(cyl(.04, .04, .1, 0x5b6063, 10, 0, 0, 0, 0, 0, X)); if (front) m.push(lathe([[.075, -.002], [.11, -.002], [.11, .002], [.075, .002]], STL, 20, 0, 0, 0, 0, 0, 0).rotateZ(X).translate(.056, 0, 0)); return { matte: t, metal: m }; };

  // ---------- front end
  const guard = (A, a0, a1, R, hw, hex, n) => { const prof = [[1, -.045], [.98, -.012], [.72, .012], [0, .024], [-.72, .012], [-.98, -.012], [-1, -.045]], surf = (d, back) => skin(span(a0, a1, n).map(a => { const tap = 1 - .25 * Math.abs((a - a0) / (a1 - a0) * 2 - 1) ** 3, r = prof.map(([x, q]) => [x * (hw - d) * tap, A[0] + Math.cos(a) * (R + q - d), A[1] + Math.sin(a) * (R + q - d)]); return back ? r.reverse() : r; }), back ? 0x1a1b1c : hex); return far ? [surf(0)] : [surf(0), surf(.006, 1)]; }; // angle from straight up toward +z
  from(); { const g = guard(FA, -1.15, 1.25, .295, .078, BODY, H(12, 5)); tint.push(g[0]); if (g[1]) matte.push(g[1]); }
  for (const s of [-1, 1]) { metal.push(rod([s * .083, .25, -.625], [s * .083, .5, -.53], .021, 0x6b7073, .021, H(8, 5)), rod([s * .083, .48, -.538], [s * .083, .68, -.462], .015, STL, .015, H(8, 4))); if (!far) metal.push(box(.03, .06, .06, 0x5b6063, s * .083, .27, -.62)); }
  if (!far) metal.push(box(.035, .07, .05, 0x8d2a20, .075, .35, -.55, .4)); // caliper
  turned();
  // fairing: y -> front, sweep-back, half width
  const FK = [[.33, -.27, .06, .11], [.42, -.315, .07, .165], [.52, -.37, .09, .2], [.62, -.505, .15, .222], [.72, -.575, .2, .235], [.82, -.575, .19, .228], [.92, -.52, .14, .19], [1.0, -.445, .09, .135]];
  const fz = (x, y) => { const [z, d, w] = at(FK, y), q = clamp(Math.abs(x) / w, 0, 1); return z + d * q ** 2.3; }, fw = y => at(FK, y)[2];
  tint.push(hull(span(.33, 1, H(16, 5)).map(y => { const [z, d, w] = at(FK, y), m = H(9, 5), f = span(-1, 1, m).map(u => { const x = Math.sin(u * X) * w; return [x, y, fz(x, y)]; }); return [...f, [w * .93, y, z + d + .035], [-w * .93, y, z + d + .035]]; }), BODY));
  matte.push(hull(span(.32, .985, H(8, 3)).map(y => { const [z, d, w] = at(FK, y); return span(0, 1, H(13, 7)).slice(0, -1).map(t => { const a = t * tau; return [pw(Math.cos(a), .6) * w * .9, y, z + d + .05 + pw(Math.sin(a), .6) * .035]; }); }), PLA)); // inner panel by the knees
  const onF = (x0, x1, ya, yb, lift, s = 1) => (u, v) => { if (far) lift = .022; const x = s * lerp(x0, x1, s > 0 ? u : 1 - u), y = lerp(ya(Math.abs(x)), yb(Math.abs(x)), v); return [x, y, fz(x, y) - lift]; };
  for (const s of [-1, 1]) { // a pair of cat's-eye lamps in black sockets
    const lo = x => .715 + x * .38, hi = x => .76 + x * .48; matte.push(sheet(onF(.198, .012, x => lo(x) - .014, x => hi(x) + .014, .004, s), 6, 1, 0x0d0e0f)); signal.push(sheet((q => far ? (u, v) => { const p = q(u, v); p[2] -= .008; return p; } : q)(onF(.186, .024, lo, hi, .008, s)), 6, 1, 0xe8eef2));
    if (!far) { matte.push(sheet(onF(.18, .1, x => .66 + x * .3, x => .69 + x * .3, .006, s), 3, 1, 0xd9761a)); }
  }
  matte.push(sheet(onF(.075, -.075, () => .565, x => .69 - x * .5, .004), H(6, 2), H(3, 1), 0x141618)); // nose vent
  if (!far) for (let i = 0; i < 3; i++) matte.push(sheet(onF(.055 - i * .006, -.055 + i * .006, () => .583 + i * .03, () => .593 + i * .03, .012), 4, 1, GREY));
  // screen, bar cowl, dials
  paintP.push(hull(span(.97, 1.2, H(4, 1)).map(y => { const t = (y - .97) / .23, w = lerp(.15, .1, t * t), z = -.47 + t * .1; const n = H(6, 3), a = span(-1, 1, n).map(u => [u * w, y, z + u * u * .05]); return [...a, ...a.map(p => [p[0] * .97, p[1], p[2] + .008]).reverse()]; }), 0x23292e));
  from(); matte.push(sweep([[0, 1.0, -.44, .1, .05], [0, 1.025, -.37, .15, .055], [0, 1.03, -.29, .1, .035]], PLA, { n: 5, e: 2.6 })); if (!far) dec.push(print(.12, .06, [256, 0, 256, 128], -.045, 1.0975, -.2965, -.6, 0, 0));
  for (const s of [-1, 1]) {
    metal.push(rod([s * .1, 1.03, -.35], [s * .31, 1.01, -.29], .012, 0x3a3e41, .012, H(7, 4)));
    // grip, lever and a gloved hand
    metal.push(rod([s * .22, 1.02, -.32], [s * .375, 1.005, -.262], .019, 0x141517, .019, H(9, 4))); if (!o.bare && !o.ride) cloth.push(sweep([[s * .352, 1.03, -.19, .03, .026], [s * .345, 1.036, -.225, .036, .028], [s * .33, 1.034, -.268, .043, .03], [s * .318, 1.016, -.312, .04, .024], [s * .316, .988, -.318, .034, .018], [s * .322, .974, -.29, .03, .015]], GLOVE, { seg: 10, n: 9, ref: [1, 0, 0], e: 2.4 }));
    if (!far) metal.push(rod([s * .2, 1.03, -.365], [s * .37, 1.0, -.325], .005, STL, .004, 5));
    metal.push(rod([s * .17, 1.05, -.36], [s * .27, 1.23, -.34], .0065, 0x2a2d30, .0065, H(6, 3)));
    paintP.push(sweep([[s * .3, 1.265, -.352, .03, .02], [s * .3, 1.265, -.342, .072, .042], [s * .3, 1.265, -.322, .075, .045]], BLK, { seg: 12, n: 4 })); if (!far) metal.push(cyl(.001, .066, .002, 0xb8c4cc, 14).scale(1, 1, .6).rotateX(X).translate(s * .3, 1.265, -.321));
  }
  turned();
  // ---------- floor, engine, tail
  const BK = [[-.34, .255, .15, .05], [-.2, .245, .19, .055], [0, .245, .195, .06], [.08, .3, .17, .11], [.18, .46, .155, .24], [.3, .585, .17, .16], [.45, .655, .168, .105], [.62, .69, .14, .075], [.76, .715, .09, .045], [.82, .725, .05, .022]]; // z -> centre height, half width, half height
  const EB = 2.8, bx = (z, y) => { const [c, w, h] = at(BK, z), q = clamp(Math.abs(y - c) / h, 0, .999); return w * (1 - q ** EB) ** (1 / EB); };
  tint.push(hull(span(-.34, .82, H(20, 7)).map(z => ringXY(z, ...at(BK, z), EB, H(15, 7))), BODY));
  matte.push(bbox(.355, .022, .37, .008, BLK, 0, .305, -.14)); if (!far) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) matte.push(box(.1, .006, .014, 0x34383b, s * .1, .318, -.28 + i * .055));
  for (const s of [-1, 1]) { // dark lower flash and a red stripe along each flank
    const fl = (za, zb, ya, yb, hex, d, L = matte) => L.push(sheet((u, v) => { const z = lerp(za, zb, s > 0 ? 1 - u : u), y = lerp(ya(z), yb(z), v); return [s * (bx(z, y) + d + (far ? .01 : 0)), y, z]; }, 10, 2, hex));
    const c = z => at(BK, z)[0], h = z => at(BK, z)[2]; fl(.14, .5, z => c(z) - h(z) * .72, z => c(z) - h(z) * .25, 0x26292c, .004);  
    if (!far) metal.push(rod([s * .15, .245, .12], [s * .215, .25, .14], .012, 0x6b7073), rod([s * .215, .25, .12], [s * .215, .25, .19], .013, BLK));
  }
  // seat
  cloth.push(sweep([[0, .72, -.07, .06, .035], [0, .745, 0, .11, .05], [0, .755, .15, .15, .05], [0, .76, .3, .16, .045], [0, .785, .42, .14, .04], [0, .785, .7, .1, .03]], 0x1c1e20, { seg: 12, n: 12, e: 2.8 }));
  // engine, belt case on the left, silencer on the right
  matte.push(bbox(.17, .17, .3, .04, 0x2d3033, 0, .27, .3)); metal.push(sweep([[-.115, .285, .2, .035, .075], [-.13, .28, .3, .04, .09], [-.13, .275, .46, .036, .07], [-.125, .27, .62, .035, .085], [-.12, .27, .69, .03, .05]], 0x4b5053, { n: 10, e: 3 }));
  if (!far) { for (let i = 0; i < 4; i++) metal.push(box(.008, .012, .13, 0x6d7276, -.172, .245 + i * .025, .32)); metal.push(cyl(.045, .045, .012, 0x777c80, 14, -.165, .27, .61, 0, 0, X)); metal.push(k.tube([[.05, .24, .16], [.12, .17, .22], [.14, .17, .34], [.15, .22, .42]], .017, 0x6a625a, 10, 7)); metal.push(rod([-.09, .165, .1], [-.13, .13, .28], .011, GREY), rod([.09, .165, .1], [.13, .13, .28], .011, GREY)); }
  metal.push(sweep([[.15, .235, .4, .03, .03], [.158, .25, .44, .05, .062], [.165, .3, .7, .052, .066], [.168, .325, .82, .04, .05]], 0x35383b, { n: 7, seg: 12 })); if (!far) { metal.push(sheet((u, v) => { const z = lerp(.74, .5, u), y = lerp(.262, .335, v) + (z - .6) * .2; return [.218 - ((v - .5) * 2) ** 2 * .008, y, z]; }, 3, 3, 0xaeb3b5), cyl(.02, .02, .03, 0x0c0c0c, 10, .168, .328, .822, X)); }
  for (const s of far ? [-1] : [-1, 1]) { metal.push(rod([s * .115, .3, .6], [s * .115, .62, .53], .009, STL)); if (!far) { const pts = []; for (let i = 0; i <= 36; i++) { const t = i / 36, a = t * 6 * tau; pts.push([s * .115 + Math.cos(a) * .024, lerp(.37, .57, t), lerp(.586, .54, t) + Math.sin(a) * .024]); } metal.push(k.tube(pts, .0045, 0xb5241c, 38, 3)); } }
  matte.push(guard(RA, -.35, 1.2, .29, .07, BLK, H(8, 4)));
  // plate hanger, number plate, rear L, lamps
  matte.push(hull([[.71, .77, .06], [.6, .85, .05], [.42, .885, .09]].map(([y, z, w]) => [[-w, y, z - .006], [w, y, z - .006], [w, y, z + .006], [-w, y, z + .006]]), BLK));
  matte.push(box(.226, .166, .005, 0x2a2c2e, 0, .5, .884, -.12)); if (!o.bare) dec.push(print(.22, .16, [-3, -3, 262, 192], 0, .5, .8875, -.12));
  signal.push(bbox(.17, .042, .03, .01, 0x7a0a0a, 0, .705, .815, -.2)); const brake = [box(.15, .026, .012, 0xff2214, 0, .705, .832, -.2)];
  for (const s of [-1, 1]) if (!far) { matte.push(rod([s * .06, .68, .79], [s * .15, .675, .8], .008, BLK), bbox(.05, .034, .04, .008, 0xd9761a, s * .165, .675, .805)); }
  // rack
  for (const s of [-1, 1]) metal.push(rod([s * .12, .815, .33], [s * .12, .815, .8], .011, 0x2e3134, .011, H(6, 3))); if (!far) for (const z of [.36, .58, .79]) metal.push(rod([-.17, .817, z], [.17, .817, z], .009, 0x2e3134, .009, 6)); if (!far) for (const s of [-1, 1]) metal.push(rod([s * .12, .815, .74], [s * .07, .73, .68], .01, 0x2e3134, .01, 6));

  // ---------- the case on the rack
  { const BY = .835, BZ = .66, c = (y, w, d, hw = .0) => Array.from({ length: H(20, 8) }, (_, j) => { const a = (j + .5) / H(20, 8) * tau; return [pw(Math.cos(a), .5) * w, BY + y, BZ + pw(Math.sin(a), .5) * d]; });
    matte.push(hull([c(0, .15, .15), c(.02, .185, .175), c(.13, .205, .195), c(.135, .205, .195)], 0x1b1d1f)); (far ? matte : paintP).push(hull([c(.142, .208, .198), c(.2, .205, .194), c(.27, .175, .16), c(.295, .11, .1)], W.lid)); signal.push(bbox(.24, .035, .02, .006, 0x7a0a0a, 0, BY + .1, BZ + .186)); if (!far) metal.push(bbox(.05, .03, .02, .006, STL, 0, BY + .145, BZ + .2));
    if (o.police) { dec.push(print(.34, .085, [0, 256, 512, 128], 0, BY + .21, BZ + .206)); for (const s of [-1, 1]) dec.push(print(.32, .08, [0, 256, 512, 128], s * .216, BY + .21, BZ, 0, s * X, 0)); for (const [w, h, d, x, y, z] of LAMPS) for (const s of [-1, 1]) matte.push(box(w + .012, .03, d + .012, BLK, s * x, y - h / 2 - .012, z)); for (const s of [-1, 1]) metal.push(rod([s * .11, 1.0, -.41], [s * .2, 1.03, -.45], .009, BLK)); } }

  if (!o.bare && !o.ride) {
  // ---------- the rider
  const torso = [[0, .8, .14, .165, .135], [0, .92, .165, .178, .14], [0, 1.08, .155, .188, .145], [0, 1.22, .115, .205, .142], [0, 1.33, .07, .195, .115], [0, 1.4, .045, .11, .085], [0, 1.44, .035, .078, .075]];
  const jn = H(20, 7), J = sweep(torso, W.jacket, { seg: 16, n: jn, e: 2.35, puff: .012 }); cloth.push(quads(J, (x, y, z) => y > 1.235 && y < 1.275 && z < .08 || o.police && y > 1.03 && y < 1.075 ? W.yoke : y < .98 ? W.hem : undefined));
  const band = (y0, y1, z0, z1, a, b, d, hex, L = matte) => { const s = H(20, 8), r = (y, z) => Array.from({ length: s }, (_, j) => { const q = (j + .5) / s * tau; return [pw(Math.cos(q), .85) * (a + d), y - Math.sin(q) * 0, z + pw(Math.sin(q), .85) * (b + d)]; }); L.push(hull([r(y0, z0), r(y1, z1)], hex)); };
  if (!far) { band(.8, .835, .14, .145, .176, .143, .006, 0x12192a, cloth); }
  if (!far) { cloth.push(paint(new THREE.TorusGeometry(.077, .024, 6, 18), 0x3a4657).rotateX(X + .15).scale(1, .9, 1).translate(0, 1.44, .03)); matte.push(sheet((u, v) => { const y = lerp(.86, 1.36, v), z = lerp(.02, -.045, v) + Math.sin(v * 3.1) * -.018; return [(.5 - u) * .014, y, z - .004]; }, 1, 6, 0x9ba0a2)); }
  for (const s of [-1, 1]) {
    cloth.push(sweep([[s * .1, 1.325, .07, .06, .05], [s * .165, 1.318, .068, .078, .064], [s * .225, 1.285, .057, .079, .071], [s * .285, 1.19, .02, .067, .066], [s * .33, 1.085, -.03, .06, .062]], W.jacket, { seg: 11, n: 13, ref: [0, 0, 1], puff: .02 }));
    cloth.push(sweep([[s * .322, 1.105, .0, .058, .06], [s * .336, 1.062, -.045, .063, .063], [s * .35, 1.03, -.11, .05, .052], [s * .352, 1.03, -.185, .04, .042]], W.sleeve, { seg: 11, n: 9, ref: [0, 1, 0], puff: .03 }));
    cloth.push(sweep([[s * .07, .815, .17, .1, .09], [s * .1, .825, .06, .092, .085], [s * .145, .82, -.12, .076, .075], [s * .165, .785, -.245, .066, .066], [s * .165, .68, -.268, .062, .06], [s * .16, .52, -.225, .062, .062], [s * .155, .405, -.2, .053, .055]], W.legs, { seg: 11, n: 14, ref: [1, 0, 0] }));
    matte.push(sweep([[s * .155, .355, -.135, .032, .03], [s * .155, .372, -.175, .042, .05], [s * .157, .365, -.25, .046, .042], [s * .162, .347, -.335, .046, .027], [s * .164, .34, -.375, .03, .016]], 0x2f3338, { seg: 10, n: 8, e: 2.5 }), sweep([[s * .155, .327, -.125, .034, .012], [s * .157, .327, -.22, .046, .013], [s * .163, .327, -.33, .049, .013], [s * .164, .33, -.387, .032, .01]], 0xf2f0ea, { seg: 8, n: 6, e: 4 }));
    if (!far) cloth.push(cyl(.05, .05, .05, 0xd8d4c8, 10, s * .155, .4, -.185));
  }
  // head: open-face helmet, dark visor half down
  const HC = [0, 1.6, .005], el = d => d * Math.PI / 180, sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ell = (az, e, r, sx = .126, sy = .137, sz = .15) => [HC[0] + Math.sin(az) * Math.cos(e) * sx * r, HC[1] + Math.sin(e) * sy * r, HC[2] - Math.cos(az) * Math.cos(e) * sz * r]; // az 0 looks along -z
  const open = e => lerp(el(66), 0, sm(el(8), el(30), e)) , nh = H(24, 18), shell = (r, hex, fl, nx = nh, ny = H(11, 10)) => sheet((u, v) => { const e = lerp(el(-48), X, v), o = open(e) , a = lerp(o, tau - o, fl ? 1 - u : u); return ell(-a, e, r * (1 + .05 * sm(0, el(-48), e))); }, nx, ny, hex);
  paintP.push(shell(1.03, W.helmet));
  if (!far) matte.push(shell(.98, 0x1a1b1d, 1, 14, 5)); matte.push(sheet((u, v) => ell(lerp(-.13, .13, 1 - u) , 0, 1).map((q, i) => { const e = lerp(el(33), el(212), v), R = 1.045 * (1 + .05 * sm(0, el(-48), el(180) - e)), w = (.5 - u) * .05; return [w, HC[1] + Math.sin(e) * .137 * R, HC[2] - Math.cos(e) * .15 * R][i]; }), 2, 14, W.crest));
  matte.push(sweep([[0, 1.45, .02, .052, .055], [0, 1.5, -.025, .062, .078], [0, 1.545, -.03, .078, .095], [0, 1.61, -.02, .09, .108], [0, 1.68, -.01, .07, .09]], SKIN, { seg: 14, n: 9 }));
  if (!far) { const HK = [[1.45, .02, .052, .055], [1.5, -.025, .062, .078], [1.545, -.03, .078, .095], [1.61, -.02, .09, .108]]; matte.push(sheet((u, v) => { const a = lerp(1.35, -1.35, u), y = lerp(1.482 + .03 * (a / 1.35) ** 2, 1.532 + .058 * (a / 1.35) ** 4, v), [z, b, c] = at(HK, y); return [Math.sin(a) * (b + .008), y, z - Math.cos(a) * (c + .008)]; }, 14, 3, 0x4a2f21)); }
  if (!far) { matte.push(sweep([[0, 1.6, -.122, .011, .01], [0, 1.572, -.14, .014, .014], [0, 1.557, -.134, .017, .012]], SKIN, { seg: 6, n: 3 }), sheet((u, v) => { const a = lerp(-.24, .24, 1 - u); return [Math.sin(a) * .1, 1.526 + v * .008 + a * a * .1, -.028 - Math.cos(a) * .1005]; }, 4, 1, 0x7a4034)); }
  paintP.push(sheet((u, v) => ell(lerp(el(-74), el(74), 1 - u), lerp(el(-1), el(40), v), 1.075 + (far ? .05 : 0)), H(12, 8), H(5, 4), 0x15191d)); if (!far) { matte.push(sheet((u, v) => ell(lerp(el(-74), el(74), u), lerp(el(-1), el(40), v), 1.065), 10, 3, 0x0c0d0e)); for (const s of [-1, 1]) metal.push(cyl(.02, .02, .012, 0x3a3e41, 10, s * .136, 1.62, -.03, 0, 0, X)); }
  for (const s of [-1, 1]) if (!far) matte.push(sheet((u, v) => { const t = v, w = (u - .5) * .018 * -s; return [s * lerp(.03, .104, t), lerp(1.475, 1.535, t), -.05 + w + lerp(-.03, 0, t)]; }, 1, 3, 0x101113));
  }

  const f = wheel(1), r = wheel(0); // far away the wheels need not turn: fold them into the body and save four draws
  if (far || o.bare) for (const [w, a] of [[f, FA], [r, RA]]) { matte.push(...w.matte.map(g => g.translate(0, ...a))); metal.push(...w.metal.map(g => g.translate(0, ...a))); }
  if (o.bare) return { tint, paint: paintP, matte, cloth, metal, glass: signal };
  const printed = L => [decal(merge(L.map(g => g.index ? g.toNonIndexed() : g)), 512, 512, c => { art(c, k); if (o.police) livery(c, k); }, { key: o.police ? 'moto-guardia' : 'moto-scooter', rough: .55 })];
  if (o.ride) return { parts: { tint, paint: paintP, matte, cloth, metal, signal }, extra: printed(dec), steer: { ...turns, dec: null, extra: printed(turns.dec) }, front: f, rear: r, brake, FA, RA };
  return {
    parts: { tint, paint: paintP, matte, cloth, metal, signal },
    extra: printed(dec),
    joints: { ...(far ? {} : { front: { at: [0, ...FA], parts: f }, rear: { at: [0, ...RA], parts: r } }), brake: { at: [0, 0, 0], parts: { signal: brake } }, ...blue?.joints },
    animate(J, t, s) { if (J.front) J.front.rotation.x = J.rear.rotation.x = -(s.roll || 0); J.brake.scale.setScalar((s.brake || 0) > .05 ? 1 : 1e-4); blue?.flash(J, t, s); },
  };
}
