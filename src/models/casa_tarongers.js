// The outside of Casa dels Tarongers: walls, arches, roofs, tower, terrace, pool, garden. The measures are in src/tarongers/plan.js, the rooms in src/tarongers/rooms.js, the way in in src/villa/house.js.
// Heights here are counted from the terrace; the origin of the model is the lowest corner of the plot.
import { ORIGIN, TURN, CORNER, RISE, FOOT, PLOT, FLOOR, CEILING, POOL, STEPS, TREES, toWorld } from '../tarongers/plan.js';

const corner = toWorld(...CORNER), AT = [ORIGIN[0] - corner[0], RISE, ORIGIN[1] - corner[1]], { half, deep } = PLOT;
// The plot, with a dent at the gate: on foot one walks in there, and src/villa/house.js takes over.
const outline = [[-half, 0], [-STEPS.half, 0], [-STEPS.half, 0.95], [STEPS.half, 0.95], [STEPS.half, 0], [half, 0], [half, deep], [-half, deep]].map(([u, w]) => { const [x, z] = toWorld(u, w); return [x - corner[0], z - corner[1]]; });

export const meta = {
  id: 'casa_tarongers', name: 'Casa dels Tarongers', kind: 'landmark',
  about: 'Nobody lives here: the house is invented. The empty plot it stands on is real, and the door is open.',
  at: [41.39544305, 2.10421207], // to the centimetre: the rooms must fit inside
  covers: [],
  solid: [outline],
};

const WALL = 0xecd9b4, TRIM = 0xf1e8d6, STONE = 0xcdbfa8, PAVING = [0xd6c9b2, 0xcfc1a8, 0xdacfba, 0xc9baa0], CLAY = 0xa85637, GREEN = 0x205049, SHUTTER = 0x2e6454, WOOD = 0x6f4a30, IRON = 0x292925, BRASS = 0xc6994e, LAMP = 0xffd9a0, TILES = [0xb06a44, 0xbb774f, 0xa35d3a, 0xc68a63], LAWN = 0x66773f;
const LEAF = [0x3c5a2a, 0x4a6b32, 0x33502a, 0x587a3c], VINE = [0xc23f84, 0xb02a68, 0xd45a98, 0x3f5a2a, 0x4a6b32], WINDOWS = [17.6, 22.5, 27.4];

export function build(k, detail, { miniature = false } = {}) {
  const far = detail > 0 || miniature, { THREE, box, cyl, rod, hash } = k, P = {}, extra = [];
  const add = (slot, ...g) => { (P[slot] ??= []).push(...g.flat()); };
  const block = (slot, u0, u1, y0, y1, w0, w1, hex) => add(slot, box(u1 - u0, y1 - y0, w1 - w0, hex, (u0 + u1) / 2, (y0 + y1) / 2, -(w0 + w1) / 2));
  /** The same by its middle and size. */
  const lump = (slot, u, y, w, a, h, d, hex) => add(slot, box(a, h, d, hex, u, y, -w));
  const flat = (slot, u0, u1, w0, w1, y, hex) => add(slot, k.paint(new THREE.PlaneGeometry(u1 - u0, w1 - w0), hex, (u0 + u1) / 2, y, -(w0 + w1) / 2, -Math.PI / 2));
  const front = (slot, u0, u1, y0, y1, w, hex, turn = 0) => add(slot, k.paint(new THREE.PlaneGeometry(u1 - u0, y1 - y0), hex, (u0 + u1) / 2, (y0 + y1) / 2, -w, 0, turn));
  const side = (slot, w0, w1, y0, y1, u, hex, s) => add(slot, k.paint(new THREE.PlaneGeometry(w1 - w0, y1 - y0), hex, u, (y0 + y1) / 2, -(w0 + w1) / 2, 0, s * Math.PI / 2));
  const stick = (slot, a, b, r, hex, r2 = r, n = 6) => add(slot, rod([a[0], a[1], -a[2]], [b[0], b[1], -b[2]], r, hex, r2, n));
  const pillar = (slot, u, y, w, h, r1, hex, r2 = r1, n = 16) => add(slot, cyl(r2, r1, h, hex, far ? 7 : n, u, y + h / 2, -w));
  const pane = far ? 'window' : 'clear', PANE = far ? 0x2a3438 : 0xc6d8d4;
  /** Loose leaves: place(i) gives the middle of each, [u, y, w], and which way it looks. */
  const leaves = (n, size, colours, place) => {
    if (far) { n = Math.ceil(n / 16); size *= 3.6; } const p = [], q = [], c = [], col = new THREE.Color(), t = new THREE.Vector3(), up = new THREE.Vector3(), e = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const [u, y, w, a, b, d] = place(i), s = size * (0.7 + 0.6 * hash(i, 9)); e.set(a + hash(i, 5) - 0.5, b + hash(i, 6) * 0.7, -d + hash(i, 7) - 0.5).normalize(); t.set(hash(i, 8) - 0.5, hash(i, 10) - 0.5, hash(i, 12) - 0.5).cross(e).normalize(); up.crossVectors(e, t);
      const v = [[-1, 0], [0, -0.7], [1, 0], [0, 0.7]].map(([m, l]) => [u + (t.x * m + up.x * l) * s / 2, y + (t.y * m + up.y * l) * s / 2, -w + (t.z * m + up.z * l) * s / 2]);
      col.set(colours[Math.floor(hash(i, 13) * colours.length)]).multiplyScalar(0.7 + 0.5 * hash(i, 15)); for (const j of [0, 1, 2, 0, 2, 3]) { p.push(...v[j]); q.push(e.x, e.y, e.z); c.push(col.r, col.g, col.b); }
    }
    const g = new THREE.BufferGeometry(), set = (name, A, s) => g.setAttribute(name, new THREE.Float32BufferAttribute(A, s)); set('position', p, 3); set('normal', q, 3); set('color', c, 3); set('uv', new Float32Array(p.length / 3 * 2), 2); add('leaf', g);
  };
  let seed = 0;
  const ball = (r, hex, x, y, z) => k.paint(new THREE.SphereGeometry(r, far ? 5 : 16, far ? 3 : 10), hex, x, y, z);
  /** Mown grass. */
  const lawn = (u0, u1, w0, w1) => { const U = u1 - u0, W = w1 - w0; add('cloth', k.shade(k.paint(new THREE.PlaneGeometry(U, W, far ? 1 : Math.ceil(U * 4), far ? 1 : Math.ceil(W * 4)), LAWN, (u0 + u1) / 2, 0.015, -(w0 + w1) / 2, -Math.PI / 2), (x, _, z, c) => c.multiplyScalar(0.78 + 0.2 * hash(Math.round(x * 9), Math.round(z * 9)) + 0.2 * hash(Math.round(x), Math.round(z))))); };
  /** A bush, with flowers or without. */
  const bush = (u, y, w, r, colours = LEAF, n = 60) => { const o = seed += 53; leaves(n * 1.25, 0.14, colours, i => { const a = hash(i + o, 1) * 6.28, z = hash(i + o, 2) * 1.6 - 0.6, q = Math.sqrt(Math.max(0, 1 - z * z)), l = r * (0.65 + 0.35 * hash(i + o, 3)); return [u + Math.cos(a) * q * l, y + z * l * 0.8, w + Math.sin(a) * q * l, Math.cos(a) * q, z, Math.sin(a) * q]; }); };
  /** A clipped hedge: a dark core and leaves on the sides one sees. sides: which of -u, +u, -w, +w, top. */
  const hedge = (u0, u1, y0, y1, w0, w1, sides) => {
    block('matte', u0 + 0.05, u1 - 0.05, y0, y1 - 0.05, w0 + 0.05, w1 - 0.05, 0x24361a); const U = u1 - u0, Y = y1 - y0, W = w1 - w0, F = { l: [W * Y, i => [u0, y0 + Y * hash(i, 2), w0 + W * hash(i, 1), -1, 0, 0]], r: [W * Y, i => [u1, y0 + Y * hash(i, 2), w0 + W * hash(i, 1), 1, 0, 0]], f: [U * Y, i => [u0 + U * hash(i, 1), y0 + Y * hash(i, 2), w0, 0, 0, -1]], b: [U * Y, i => [u0 + U * hash(i, 1), y0 + Y * hash(i, 2), w1, 0, 0, 1]], t: [U * W, i => [u0 + U * hash(i, 1), y1 - 0.02, w0 + W * hash(i, 2), 0, 1.2, 0]] };
    if (!far) for (const s of sides) leaves(Math.round(F[s][0] * 32), 0.17, LEAF, F[s][1]);
  };
  /** The wall over an arch and the moulding round it, both `thick`, middle at w. */
  const arch = (slot, u, w, r, spring, rise, top, thick) => {
    const curve = far ? 5 : 12, a = new THREE.Shape(), b = new THREE.Shape(), lip = Math.min(0.145, r * 0.19); a.moveTo(-r, top); a.lineTo(-r, spring); a.absellipse(0, spring, r, rise, Math.PI, 0, true); a.lineTo(r, top); a.closePath();
    b.absellipse(0, spring, r - 0.012, rise - 0.012, Math.PI, 0, true); b.absellipse(0, spring, r + lip, rise + lip, 0, Math.PI, false); b.closePath();
    for (const [s, hex, d] of far ? [[a, WALL, thick]] : [[a, WALL, thick], [b, TRIM, thick + 0.105]]) add(slot, k.paint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: curve }), hex, u, 0, -w - d / 2));
    if (!far) lump('stone', u, spring + rise + lip * 0.56, w - thick / 2 - 0.04, lip * 1.6, lip * 1.9, 0.12, STONE);
  };
  const fan = (u, w, r) => { if (far) return front('window', u - r, u + r, 2.44, 3.3, w, PANE); const s = new THREE.Shape(); s.absellipse(0, 2.44, r, 0.94, Math.PI, 0, true); s.closePath(); add('clear', k.paint(new THREE.ShapeGeometry(s), PANE, u, 0, -w)); };
  /** Garden windows with a fan of green bars; the leaves of the front door stand open. */
  const fanlight = (u, w, r, open) => {
    arch('plain', u, w, r, 2.44, 0.94, 3.92, 0.36); fan(u, w, r); if (far && open) front('matte', u - r, u + r, 0, 2.44, w + 0.2, 0x2b2620); lump('paint', u, 2.44, w, r * 2, 0.095, 0.14, GREEN);
    if (!far) for (let i = 1; i < 8; i++) { const a = i * Math.PI / 8; stick('paint', [u, 2.44, w], [u + r * Math.cos(a), 2.44 + 0.94 * Math.sin(a), w], 0.022, GREEN, 0.018, 4); }
    for (const s of [-1, 1]) { lump('plain', u + s * (r + 0.073), 1.22, w, 0.145, 2.44, 0.46, TRIM); lump('plain', u + s * (r + 0.08), 2.44, w, 0.3, 0.12, 0.53, TRIM); lump('paint', u + s * (r - 0.045), 1.22, w, 0.09, 2.44, 0.13, GREEN); }
    if (open) return; front(pane, u - r, u + r, 0, 2.44, w, PANE); for (let i = -1; i <= 1; i++) lump('paint', u + i * r / 2, 1.22, w, 0.058, 2.44, 0.12, GREEN); for (const h of [0.16, 0.86, 1.65]) lump('paint', u, h, w, 2 * r, 0.06, 0.095, GREEN);
  };
  /** An iron rail along u. */
  const rail = (u0, u1, y, w) => { block('metal', u0, u1, y + 1.0, y + 1.05, w - 0.03, w + 0.03, IRON); block('metal', u0, u1, y + 0.08, y + 0.11, w - 0.015, w + 0.015, IRON); if (!far) for (let u = u0 + 0.06; u < u1; u += 0.12) block('metal', u - 0.009, u + 0.009, y + 0.1, y + 1.0, w - 0.009, w + 0.009, IRON); };
  /** A hipped roof with rows of round tiles. */
  const roof = (u, w, y, a, b, rise) => {
    const e = [[u - a, w - b], [u + a, w - b], [u + a, w + b], [u - a, w + b]], ridge = a - b, top = [-1, 1, 1, -1].map(s => [u + s * ridge, w]);
    for (let i = 0; i < 4; i++) {
      const p = e[i], q = e[(i + 1) % 4], l = top[i], r = top[(i + 1) % 4], g = new THREE.BufferGeometry(), V = [[...p, 0], [...q, 0], [...r, 1], [...p, 0], [...r, 1], [...l, 1]].flatMap(([x, z, h]) => [x, y + h * rise, -z]); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); g.computeVertexNormals(); add('plain', k.paint(g, far ? TILES[1] : 0x7f4a30));
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(L / 0.27), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; if (!far || miniature) for (let j = 0; j < n; j++) { const s = (j + 0.5) * L / n, t = Math.min(1, s / b, (L - s) / b), at = [p[0] + d[0] * s, p[1] + d[1] * s]; stick('plain', [at[0] + d[1] * 0.09, y + 0.0, at[1] - d[0] * 0.09], [at[0] - d[1] * b * t, y + rise * t + 0.01, at[1] + d[0] * b * t], 0.095, TILES[Math.floor(hash(i * 100 + j, Math.round(u)) * 4)], 0.085, 6); }
      stick('plain', [p[0], y, p[1]], [l[0], y + rise + 0.03, l[1]], 0.12, CLAY);
    }
    if (ridge > 0) stick('plain', [top[0][0], y + rise + 0.03, w], [top[1][0], y + rise + 0.03, w], 0.14, CLAY);
  };

  // ---- the terrace on the slope, the gate, the steps
  {
    const b = -RISE - 0.6, hole = POOL; for (const s of [-1, 1]) { const [a, c] = [s * STEPS.half, s * half].sort((p, q) => p - q); front('stone', a, c, b, 0, 0, STONE); side('stone', 0, deep, b, 0, s * half, STONE, s); side('stone', 0, STEPS.land, b, 0, s * STEPS.half, STONE, -s); } front('stone', -half, half, b, 0, deep, STONE, Math.PI);
    const slabs = (u0, u1, w0, w1) => { if (far) return flat('plain', u0, u1, w0, w1, 0, PAVING[0]); flat('matte', u0, u1, w0, w1, -0.012, 0xa3957e); const n = Math.max(1, Math.round((u1 - u0) / 1.1)), m = Math.max(1, Math.round((w1 - w0) / 0.62)), a = (u1 - u0) / n, c = (w1 - w0) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) flat('plain', u0 + i * a + 0.006, u0 + (i + 1) * a - 0.006, w0 + j * c + 0.006, w0 + (j + 1) * c - 0.006, 0, PAVING[Math.floor(hash(i + Math.round(u0 * 9), j + Math.round(w0 * 5)) * 4)]); };
    for (const q of [[-half, -STEPS.half, 0, STEPS.land], [STEPS.half, half, 0, STEPS.land], [-half, half, STEPS.land, hole.front], [-half, hole.left, hole.front, hole.back], [hole.right, half, hole.front, hole.back], [-half, half, hole.back, 17.82], [-half, -11.4, 17.82, deep], [11.4, half, 17.82, deep], [-11.4, 11.4, 30.2, deep]]) slabs(...q);
    const n = 9, run = STEPS.land / n; for (let i = 0; i < n; i++) { const y = FOOT + (i + 1) * -FOOT / n; block('plain', -STEPS.half, STEPS.half, y - 1.2, y, i * run, (i + 1) * run + 0.02, PAVING[i % 2]); if (!far && i % 3 === 1) block('glow', -1.75, 1.75, y - 0.09, y - 0.065, i * run - 0.012, i * run, LAMP); }
    for (const s of [-1, 1]) {
      const x = s * 2.13; block('plain', x - 0.295, x + 0.295, b, 1.08, -0.03, 0.6, TRIM); lump('stone', x, 1.12, 0.3, 0.72, 0.12, 0.74, STONE); pillar('metal', x, 1.18, 0.3, 0.16, 0.15, IRON, 0.07); add('glow', ball(0.17, LAMP, x, 1.5, -0.3));
      if (!far) for (let i = 0; i < 13; i++) lump('metal', s * 1.78, FOOT + 1.32, 0.24 + i * 0.135, 0.032, 2.46, 0.032, IRON); for (const h of [0.3, 1.99, 2.35]) lump('metal', s * 1.78, FOOT + h, 1.05, 0.06, 0.06, 1.76, IRON); lump('metal', s * 1.73, FOOT + 1.35, 1.76, 0.07, 0.46, 0.06, BRASS);
      const [a, c] = [s * 2.42, s * (half - 0.2)].sort((p, q) => p - q); block('stone', a, c, 0, 0.48, 0, 0.62, STONE); block('plain', a, c, 0.475, 0.565, -0.07, 0.69, TRIM); hedge(a, c, 0.24, 1.16, 0.62, 1.33, 'fbt'); for (let i = 0; i < 9; i++) bush(s * (3.6 + i * 1.5), 0.5 - 0.2 * hash(i, 3), 0.1, 0.8, VINE, 60);
      block('plain', ...[s * (half - 0.47), s * half].sort((p, q) => p - q), 0, 1.42, 0, deep, TRIM); hedge(...[s * (half - 1.12), s * (half - 0.4)].sort((p, q) => p - q), 0, 2.37, 1, deep - 0.1, s > 0 ? 'lt' : 'rt');
    }
    block('plain', -half + 0.46, half - 0.46, 0, 1.5, deep - 0.35, deep, TRIM); hedge(-half + 1, half - 1, 0, 2.64, deep - 1.06, deep - 0.3, 'ft');
    const y = FOOT + 1.68; block('metal', 2.61, 5.63, y - 0.375, y + 0.375, -0.09, 0.01, BRASS);
    extra.push(k.decal(k.card(2.94, 0.68, 4.12, y, 0.1), 1176, 272, (c, w, h) => { c.fillStyle = '#153b3e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f9da97'; c.lineWidth = 6; c.strokeRect(16, 16, w - 32, h - 32); c.fillStyle = '#f9da97'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 104px ${k.FONT}`; c.fillText('Casa dels Tarongers', w / 2, h / 2 + 6, w - 90); }, { key: 'casa-tarongers-name', glow: 0.8 }));
    // two lines of orange blossom tiles beside the way to the door
    const tile = k.merge([-1.19, 1.19].map(u => k.paint(new THREE.PlaneGeometry(0.34, 12.8), 0xffffff, u, 0.006, -11.4, -Math.PI / 2)));
    extra.push(k.decal(tile, 48, 1824, c => { for (let i = 0; i < 38; i++) { c.save(); c.translate(24, 24 + i * 48); c.fillStyle = '#efe6d2'; c.fillRect(-24, -24, 48, 48); for (const [r, hex, n] of [[17, '#2f5f86', 8], [11, '#8fb0b6', 8]]) { c.fillStyle = hex; for (let j = 0; j < n; j++) { c.rotate(Math.PI * 2 / n); c.beginPath(); c.ellipse(r * 0.62, 0, r * 0.45, r * 0.18, 0, 0, 7); c.fill(); } } c.fillStyle = '#c98d3a'; c.beginPath(); c.arc(0, 0, 4.4, 0, 7); c.fill(); for (const x of [-24, 24]) for (const z of [-24, 24]) { c.beginPath(); c.arc(x, z, 9, 0, 7); c.fillStyle = '#6f8f78'; c.fill(); } c.strokeStyle = 'rgba(90,74,54,.6)'; c.strokeRect(-24, -24, 48, 48); c.restore(); } }, { key: 'casa-tarongers-tiles', rough: 0.45 }));
  }

  // ---- the pool: broad steps at its left end
  {
    const { left: a, right: b, front: f, back: g, bed, water } = POOL, T = [0x74c6cb, 0x68bcc3]; const tone = i => [0x7fd0d4, 0x6cc0c7, 0x74c8cd, 0x8ad8da][Math.floor(hash(i, 21) * 4)]; let n = 0;
    // mosaic in squares, each of its own blue
    const mosaic = (L, W, put) => { const c = far ? 99 : 0.28, i1 = Math.max(1, Math.round(L / c)), j1 = Math.max(1, Math.round(W / c)); for (let i = 0; i < i1; i++) for (let j = 0; j < j1; j++) put(i / i1 * L, (i + 1) / i1 * L, j / j1 * W, (j + 1) / j1 * W, tone(n++)); };
    mosaic(b - a, g - f, (p, q, r, s, hex) => flat('plain', a + p, a + q, f + r, f + s, bed, hex)); for (const [w, t] of [[g, 0], [f, Math.PI]]) mosaic(b - a, -bed, (p, q, r, s, hex) => front('plain', a + p, a + q, bed + r, bed + s, w, hex, t)); for (const [u, s] of [[a, 1], [b, -1]]) mosaic(g - f, -bed, (p, q, r, t, hex) => side('plain', f + p, f + q, bed + r, bed + t, u, hex, s));
    for (let i = 0; i < 8; i++) block('plain', a + 0.4 * i, a + 0.4 * (i + 1), bed, bed - bed * (1 - (i + 1) / 9), f, g, T[i % 2]);
    for (const q of [[a - 0.3, b + 0.3, f - 0.3, f], [a - 0.3, b + 0.3, g, g + 0.3], [a - 0.3, a, f, g], [b, b + 0.3, f, g]]) block('plain', q[0], q[1], -0.1, 0.035, q[2], q[3], TRIM);
    flat(far ? 'water' : 'clear', a, b, f, g, water, far ? 0x3f9aa2 : 0x58c2cc); for (const [w, s] of [[f, 1], [g, -1]]) for (let u = a + 1.8; u < b; u += 2.5) block('glow', u - 0.12, u + 0.12, -0.62, -0.48, ...(s > 0 ? [w, w + 0.02] : [w - 0.02, w]), 0x9fe9ff);
  }

  // ---- the house
  {
    // porch: three arches on four pillars, the balcony over it
    for (const u of [-5.7, -1.9, 1.9, 5.7]) { const post = (slot, a, y0, y1, hex) => block(slot, Math.max(-5.85, u - a), Math.min(5.85, u + a), y0, y1, 15.05 - a, 15.05 + a, hex); /* behind the outer ones lie rooms */ post('plain', 0.23, 0, 2.29, TRIM); post('plain', 0.2, 2.29, 3.9, WALL); if (!far) for (const [y, h, a] of [[0.16, 0.32, 0.32], [0.36, 0.08, 0.28], [2.16, 0.12, 0.28], [2.27, 0.1, 0.34]]) post('stone', a, y - h / 2, y + h / 2, STONE); }
    for (const u of [-3.8, 0, 3.8]) { arch('plain', u, 15.05, 1.67, 2.29, 1.24, 3.92, 0.4); fanlight(u, 18, 1.32, u === 0); for (const s of [-1, 1]) block('plain', u + s * 1.61 - 0.29, u + s * 1.61 + 0.29, 0, 3.9, 17.82, 18.18, WALL); pillar('metal', u, 3.42, 16.25, 0.48, 0.016, BRASS, 0.016, 5); add('glow', ball(0.16, LAMP, u, 3.32, -16.25)); }
    for (const s of [-1, 1]) for (const u of [5.62, 1.9]) block('plain', ...[s * (u - 0.29), s * (u + 0.29)].sort((p, q) => p - q), 0, 3.9, 17.83, 18.17, WALL);
    rail(-5.65, 5.65, FLOOR, 14.84); for (const u of [-5.5, -1.9, 1.9, 5.5]) { lump('plain', u, FLOOR + 0.56, 14.85, 0.3, 1.12, 0.34, TRIM); lump('stone', u, FLOOR + 1.1, 14.85, 0.38, 0.08, 0.42, STONE); }
    // doors of the first floor with their shutters
    for (const u of [-8.55, -3.8, 0, 3.8, 8.55]) {
      const wing = Math.abs(u) > 5, w = wing ? 15.05 : 18, r = wing ? 1.04 : 0.84, edge = wing ? 2.85 : 1.9, leaf = wing ? 0.86 : 0.63;
      for (const s of [-1, 1]) {
        const [a, b] = [u + s * r, u + s * edge].sort((p, q) => p - q), x = u + s * (r + leaf / 2 + 0.22); block('plain', a, b, FLOOR, CEILING, w - 0.18, w + 0.18, WALL); lump('plain', u + s * (r + 0.075), FLOOR + 1.33, w, 0.15, 2.66, 0.48, TRIM); lump('paint', u + s * (r - 0.05), FLOOR + 1.32, w, 0.1, 2.64, 0.13, GREEN); shutter(x, FLOOR + 1.33, w - 0.24, leaf, 2.6);
      }
      block('plain', u - r, u + r, FLOOR + 2.65, CEILING, w - 0.18, w + 0.18, WALL); lump('plain', u, FLOOR + 2.74, w - 0.05, 2 * r + 0.48, 0.2, 0.44, TRIM); lump('stone', u, FLOOR + 2.87, w - 0.14, 2 * r + 0.6, 0.08, 0.4, STONE);
      if (u) { front(pane, u - r, u + r, FLOOR, FLOOR + 2.65, w, PANE); lump('paint', u, FLOOR + 1.33, w, 0.064, 2.65, 0.12, GREEN); for (const y of [0.13, 0.93, 1.8, 2.6]) lump('paint', u, FLOOR + y, w, r * 2, 0.055, 0.09, GREEN); } else if (far) front('matte', -r, r, FLOOR, FLOOR + 2.65, 18.1, 0x2b2620);
      if (wing) { lump('plain', u, FLOOR - 0.055, 14.53, 2.8, 0.14, 0.78, TRIM); rail(u - 1.31, u + 1.31, FLOOR, 14.21); for (const s of [-1, 1]) for (const h of [0.1, 0.95]) lump('metal', u + s * 1.3, FLOOR + h, 14.54, 0.045, 0.05, 0.69, IRON); }
    }
    for (const s of [-1, 1]) {
      const span = (a, b) => [s * a, s * b].sort((p, q) => p - q); fanlight(s * 8.55, 15.05, 1.58, false); for (const q of [[5.7, 6.97], [10.13, 11.4]]) block('plain', ...span(...q), 0, 3.9, 14.87, 15.23, WALL);
      for (const y of [0, FLOOR]) {
        const top = y ? CEILING : 3.92; block('plain', ...span(5.54, 5.86), y, top, 15.23, 18, WALL); let w = 14.87; for (const c of [...WINDOWS, 31.18]) { block('plain', ...span(11.06, 11.4), y, top, w, c - 0.98, WALL); w = c + 0.98; }
        for (const c of WINDOWS) {
          block('plain', ...span(11.06, 11.4), y, y + 0.72, c - 0.98, c + 0.98, WALL); block('plain', ...span(11.06, 11.4), y + 2.83, top, c - 0.98, c + 0.98, WALL); side(pane, c - 0.98, c + 0.98, y + 0.72, y + 2.83, s * 11.23, PANE, s);
          lump('paint', s * 11.23, y + 1.78, c, 0.07, 2.1, 0.1, GREEN); lump('paint', s * 11.23, y + 1.78, c, 0.07, 0.07, 1.96, GREEN); for (const h of [0.72, 2.83]) lump('plain', s * 11.36, y + h, c, 0.3, 0.1, 2.12, TRIM); for (const d of [-1, 1]) shutter(s * 11.44, y + 1.78, c + d * 1.42, 0.76, 2.1, s);
        }
      }
      for (const u of [6.43 * s, 10.67 * s]) { lump('metal', u, 1.98, 14.8, 0.12, 0.6, 0.17, BRASS); pillar('glow', u, 1.72, 14.65, 0.52, 0.095, LAMP, 0.095, 12); for (const y of [1.68, 2.24]) pillar('metal', u, y, 14.65, 0.06, 0.116, BRASS, 0.116, 12); }
    }
    block('plain', -11.4, 11.4, 0, CEILING, 29.85, 30.2, WALL);
    // plinth, string course, stepped cornice
    for (const [y, h, e, slot, hex] of [[0.19, 0.38, 0.06, 'stone', STONE], [3.95, 0.19, 0.2, 'plain', TRIM], [4.1, 0.08, 0.29, 'stone', STONE], [7.56, 0.09, 0.12, 'plain', TRIM], [7.73, 0.19, 0.25, 'plain', TRIM], [7.91, 0.18, 0.44, 'stone', STONE]]) { if (y > 1) lump(slot, 0, y, 14.81, 22.8 + 2 * e, h, e * 2 + 0.2, hex); for (const s of [-1, 1]) lump(slot, s * 11.41, y, 22.52, e * 2, h, 15.4 + 2 * e, hex); lump(slot, 0, y, 30.24, 22.8 + 2 * e, h, e * 2 + 0.1, hex); }
    for (const q of [[-11.4, 11.4, 14.7, 27.35], [-11.4, -4.5, 27.35, 29.85], [4.5, 11.4, 27.35, 29.85]]) block('plain', q[0], q[1], FLOOR - 0.3, FLOOR, q[2], q[3], TRIM); if (far) flat('plain', -5.7, 5.7, 14.7, 18, FLOOR + 0.009, TILES[0]); else { flat('matte', -5.7, 5.7, 14.7, 18, FLOOR + 0.004, 0x8d7a66); for (let i = 0; i < 36; i++) for (let j = 0; j < 10; j++) flat('plain', -5.7 + i * 0.3167 + 0.005, -5.7 + (i + 1) * 0.3167 - 0.005, 14.7 + j * 0.33 + 0.005, 15.03 + j * 0.33 - 0.005, FLOOR + 0.009, TILES[Math.floor(hash(i + 40, j) * 4)]); } block('plain', -11.77, 11.77, CEILING, 8.02, 14.45, 30.56, TRIM); roof(0, 22.5, 8.02, 12, 8.18, 2.16);
    // the tower over the right wing, with a weathervane, and the chimney of the living room
    const x = 8.4, w = 17.9; block('plain', x - 2.45, x + 2.45, 8, 9.76, w - 2.45, w + 2.45, WALL); lump('plain', x, 9.74, w, 5.06, 0.16, 5.06, TRIM);
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) block('plain', x + s * 2.2 - 0.25, x + s * 2.2 + 0.25, 9.76, 11.53, w + t * 2.2 - 0.25, w + t * 2.2 + 0.25, WALL); for (const u of [-1.4, 0, 1.4]) { arch('plain', x + u, w + s * 2.21, 0.55, 10.78, 0.5, 11.56, 0.35); lump('paint', x + s * 2.18, 10.6, w + u, 0.13, 1.7, 1.38, GREEN); } for (const u of [-0.7, 0.7]) block('plain', x + u - 0.15, x + u + 0.15, 9.75, 11.55, w + s * 2.21 - 0.18, w + s * 2.21 + 0.18, TRIM);
      for (const u of [-1.92, -0.7, 0.7, 1.92]) lump('plain', x + s * 2.26, 10.63, w + u, 0.41, 1.8, 0.22, TRIM);
    }
    block('plain', x - 2.65, x + 2.65, 11.53, 11.74, w - 2.65, w + 2.65, TRIM); roof(x, w, 11.74, 2.86, 2.86, 1.29); pillar('gold', x, 12.95, w, 1.2, 0.033, BRASS, 0.033, 6); add('gold', ball(0.13, BRASS, x, 13.42, -w)); lump('gold', x, 13.93, w, 1.17, 0.044, 0.044, BRASS); lump('gold', x - 0.45, 13.93, w, 0.21, 0.24, 0.04, BRASS); stick('gold', [x + 0.52, 13.93, w], [x + 0.77, 13.93, w], 0.13, BRASS, 0, 4);
    block('plain', -10.8, -9.75, 8, 10.37, 21, 22.5, WALL); lump('plain', -10.27, 10.4, 21.75, 1.25, 0.16, 1.72, TRIM); for (const d of [-0.36, 0.36]) { pillar('plain', -10.27, 10.48, 21.75 + d, 0.56, 0.25, CLAY, 0.18, 12); pillar('plain', -10.27, 10.96, 21.75 + d, 0.11, 0.23, CLAY, 0.23, 12); }
  }

  // ---- the garden
  for (const q of [[-14.9, 14.9, 31.18, deep - 1], [-14.9, -2.54, 1.3, 5.34], [2.54, 14.9, 1.3, 3.03], [-14.9, -6.94, 6.56, 11.63], [-15.86, -14.9, 1, deep - 1], [14.9, 15.86, 1, deep - 1]]) lawn(...q);
  block('plain', -13.49, -7.5, 0, 0.026, 6.95, 11.28, PAVING[2]);
  for (const s of [-1, 1]) { lump('stone', s * 14.9, 0.044, 16.6, 0.13, 0.09, deep - 0.95, STONE); for (let i = 0; i < deep - 3; i++) bush(s * 15.38, 0.34, 1.65 + i, 0.5 + hash(i, s + 4) * 0.25, i % 4 === 1 ? VINE : LEAF); lump('plain', s * 8.55, FLOOR + 0.21, 14.49, 2.19, 0.37, 0.39, CLAY); for (let i = -3; i <= 3; i++) bush(s * 8.55 + i * 0.29, FLOOR + 0.5, 14.42, 0.34, i % 3 ? VINE : LEAF); }
  for (const [id, , u, w] of TREES) if (id !== 'cypress') { pillar('plain', u, 0, w, 0.7, 0.37, CLAY, 0.56, 20); pillar('plain', u, 0.63, w, 0.12, 0.6, 0xb4603e, 0.6, 20); pillar('matte', u, 0.75, w, 0.012, 0.52, 0x33241a, 0.52, 14); if (id === 'orange_tree') for (let i = 0; i < (far ? 6 : 26); i++) { const a = i * 2.4 + u, y = -0.45 + 0.95 * hash(i, Math.round(u * 7)), r = 0.92 * Math.sqrt(1 - y * y * 0.8); add('leather', k.paint(new THREE.SphereGeometry(far ? 0.09 : 0.052, far ? 3 : 8, far ? 2 : 5), 0xf0801c, u + Math.cos(a) * r, 2.75 + y * 0.85, -w + Math.sin(a) * r)); } }
  for (const u of [-14, -7]) for (const w of [6.6, 11.6]) { block('timber', u - 0.1, u + 0.1, 0, 3.04, w - 0.1, w + 0.1, WOOD); lump('stone', u, 0.28, w, 0.32, 0.56, 0.32, STONE); for (let i = 0; i < 4; i++) bush(u, 3.1 - i * 0.36, w, 0.5 - 0.06 * i, VINE); }
  for (const w of [6.6, 11.6]) lump('timber', -10.5, 3.02, w, 7.7, 0.24, 0.19, WOOD); for (let i = 0; i < 23; i++) lump('timber', -14.13 + i * 0.33, 3.2, 9.1, 0.14, 0.2, 5.96, WOOD); for (let i = 0; i < 13; i++) bush(-14 + i * 0.58, 3.3, 6.56, 0.6 + hash(i, 6) * 0.2, VINE, 60); for (let i = 0; i < 9; i++) bush(-7, 3.27, 6.77 + i * 0.58, 0.55, VINE, 50);
  for (const u of [-12.2, -10.5, -8.8]) { pillar('metal', u, 2.53, 9.1, 0.68, 0.012, IRON, 0.012, 5); pillar('metal', u, 2.4, 9.1, 0.23, 0.29, BRASS, 0.13); add('glow', ball(0.14, LAMP, u, 2.39, -9.1)); }
  { // a fountain of two stone bowls
    const u = -4.13, w = 9.1, cup = (L, hex) => add('stone', k.lathe(L, hex, far ? 10 : 32, u, 0, -w)); cup([[1.27, 0], [1.34, 0.4], [1.36, 0.46], [1.2, 0.46], [1.16, 0.3], [0, 0.28]], STONE); cup([[0.26, 0.28], [0.12, 1.0], [0.19, 1.18], [0.74, 1.47], [0.76, 1.51], [0.68, 1.5], [0.2, 1.3], [0, 1.3]], TRIM); add('gold', ball(0.13, BRASS, u, 1.6, -w));
    for (const [y, r] of [[0.41, 1.19], [1.47, 0.7]]) add(far ? 'water' : 'clear', k.paint(new THREE.CircleGeometry(r, 28), 0x7fcbd2, u, y, -w, -Math.PI / 2)); if (!far) for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9, c = Math.cos(a), s = Math.sin(a); add('clear', k.tube([[u + c * 0.72, 1.5, -w + s * 0.72], [u + c * 0.86, 1.36, -w + s * 0.86], [u + c * 0.95, 0.9, -w + s * 0.95], [u + c * 0.98, 0.42, -w + s * 0.98]], 0.016, 0xd8f0f2, 8, 5)); }
  }

  /** A louvred shutter against the wall: of the front, or of the side s. */
  function shutter(u, y, w, a, h, s = 0) {
    const put = (du, dy, x, t, d, hex) => s ? lump('paint', u + s * (d ? 0.03 : 0), y + dy, w + du, d || 0.06, t, x, hex) : lump('paint', u + du, y + dy, w - (d ? 0.03 : 0), x, t, d || 0.06, hex); put(0, 0, a, h, 0, SHUTTER); if (far) return;
    for (const e of [-1, 1]) put(e * (a / 2 - 0.035), 0, 0.07, h, 0.05, GREEN); for (const e of [-h / 2 + 0.05, -h * 0.1, h / 2 - 0.05]) put(0, e, a, 0.09, 0.05, GREEN); for (let i = 0; i < h / 0.09 - 2; i++) put(0, -h / 2 + 0.13 + i * 0.09, a - 0.13, 0.035, 0.04, 0x3a7564);
  }

  // Up close the shapes keep the frame of the house, so that their grain runs along its walls. From afar they join the skyline's own batch.
  if (!far || miniature) return { joints: { house: { at: AT, rot: [0, TURN, 0], parts: P, extra } } };
  const place = { at: AT, rot: [0, TURN, 0] }; for (const L of Object.values(P)) k.put(L, place); for (const e of extra) k.put(e.geo, place);
  return { parts: P, extra };
}
