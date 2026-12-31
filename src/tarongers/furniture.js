// Single pieces for Casa dels Tarongers: seats, lamps, plants, crockery, books. Each is built round the place Pile.at() gives it.
import * as THREE from 'three';
import { ART, CLOTH } from './paint.js';
import { aim, blade, cropped, cushion, drape, FLAT, pillow, piping, put, TAU, tube, vein, seeded } from './pile.js';
export const BRASS = '#d8a656', IRON = '#38332e', STEEL = '#c9cbc9', COPPER = '#cf7d55';
export const WALNUT = '#8a5f3e', OAK = '#c79a6b', DARK = '#5f3f2a', CLAY = '#c06a43', CREAM = '#f7eedd', PORCELAIN = '#f8f3e8';
const PAINTED = new Set(['#f7eedd', '#fffaf0', '#2f6d63', '#7c9384', '#6c8275', '#7e9a90', '#7f9b90', '#e4d6bb', '#dfe0d0']);
/** What is painted is smooth; the rest shows its grain. */
export const board = (m, tint) => PAINTED.has(tint) ? m.matte : m.wood;
/** Low down it is darker: the light comes from above. */
export const lit = (from, to, floor = 0.6) => (v) => floor + (1 - floor) * THREE.MathUtils.smoothstep(v.y, from, to);
/** A frame of laths, for pictures, mouldings and doors. */
export function frame(p, mat, x, y, z, a, h, t, d, tint) {
  for (const s of [-1, 1]) {
    p.box(mat, x, y + s * (h - t) / 2, z, a, t, d, tint);
    p.box(mat, x + s * (a - t) / 2, y, z, t, h - 2 * t, d, tint);
  }
}
/** A picture on the wall: sheet, mount and frame. */
export function picture(p, m, crop, x, y, a, h, o = {}) {
  const q = o.mat ?? 0;
  if (q) p.box(m.matte, x, y, 0.012, a + 2 * q, h + 2 * q, 0.012, '#f6efe0');
  p.sheet(m.art, crop, a, h, put(x, y, q ? 0.0195 : 0.016));
  frame(p, o.brass ? m.metal : m.wood, x, y, 0.018, a + 2 * q + 0.05, h + 2 * q + 0.05, 0.028, 0.036, o.brass ? BRASS : o.wood ?? OAK);
}
/** Turned legs, loose seats and backs with their cord, pillows and a throw. */
export function sofa(p, m, d, o) {
  const { long: L, seats, tint, edge } = o, deep = o.deep ?? 0.96, shade = lit(0.1, 0.5, 0.6), arm = 0.2, inner = L - 2 * arm, w = inner / seats;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.turned(m.wood, sx * (L / 2 - 0.1), 0, sz * (deep / 2 - 0.1), [[0, 0], [0.018, 0], [0.026, 0.05], [0.032, 0.13], [0, 0.13]], o.legs ?? DARK, 12);
  p.box(m.fabric, 0, 0.22, 0, L - 0.03, 0.2, deep - 0.04, tint, { r: 0.04, light: shade });
  p.box(m.fabric, 0, 0.55, -deep / 2 + 0.1, L - 0.2, 0.5, 0.18, tint, { r: 0.07, light: shade });
  for (const s of [-1, 1]) {
    p.add(m.fabric, cushion(arm, 0.4, deep - 0.02, 0.075, 0.016, s + 3).translate(s * (L / 2 - arm / 2), 0.41, 0), tint, shade);
    p.add(m.fabric, piping(arm - 0.02, deep - 0.05, 0.06, 0.585).translate(s * (L / 2 - arm / 2), 0, 0), edge);
  }
  for (let i = 0; i < seats; i++) {
    const x = (i - (seats - 1) / 2) * w, seam = (v) => 0.78 + 0.22 * THREE.MathUtils.smoothstep(w / 2 - Math.abs(v.x - x), 0, 0.06);
    p.add(m.fabric, cushion(w - 0.008, 0.18, deep - 0.24, 0.06, 0.036, i + 1).translate(x, 0.405, 0.1), tint, (v, n, uv) => shade(v, n, uv) * seam(v, n, uv));
    p.add(m.fabric, piping(w - 0.03, deep - 0.27, 0.05, 0.462).translate(x, 0, 0.1), edge);
    p.add(m.fabric, cushion(w - 0.012, 0.19, 0.46, 0.075, 0.055, i + 7).rotateX(Math.PI / 2 - 0.22).translate(x, 0.695, -deep / 2 + 0.27), tint,
      (v, n, uv) => (0.68 + 0.32 * THREE.MathUtils.smoothstep(v.y, 0.46, 0.76)) * seam(v, n, uv));
  }
  for (const [x, size, what, roll] of o.cushions ?? []) toss(d, m, x, 0.49 + size / 2, -deep / 2 + 0.44, size, what, -0.32, x > 0 ? -0.3 : 0.3, roll);
  if (o.blanket) {
    d.at(L / 2 - arm / 2, 0, 0, 0, () => throwOver(d, m, [[0.125, 0.2], [0.13, 0.45], [0.108, 0.6], [0, 0.625], [-0.108, 0.6], [-0.125, 0.5]], 0.5, o.blanket));
  }
}
/** A pillow, plain or printed. */
export function toss(d, m, x, y, z, size, what, lean = -0.3, turn = 0, roll = 0) {
  const crop = Array.isArray(what) || (typeof what === 'object' && 'length' in (what));
  const g = pillow(size, size, 0.17, !crop);
  if (crop) cropped(g, what);
  d.add(crop ? m.print : m.fabric, g.rotateZ(roll).rotateX(lean).rotateY(turn).translate(x, y, z), crop ? '#ffffff' : (what), (_v, n) => 0.82 + 0.2 * Math.max(0, n.y * 0.5 + n.z * 0.7));
}
/** A blanket over a path [x, y], with a fringe at its first end. */
export function throwOver(d, m, path, wide, tint, z = 0) {
  d.add(m.fabric, drape(path, wide, 0.008, 2).translate(0, 0, z), tint, (v, n) => 0.75 + 0.3 * Math.abs(n.y) + 0.04 * Math.sin(v.z * 60));
  const [x, y] = path[0];
  for (let i = 0; i < 20; i++) d.rod(m.fabric, [x, y + 0.01, z + (i / 19 - 0.5) * wide], [x + 0.004, y - 0.06, z + (i / 19 - 0.5) * wide * 1.02], 0.004, 0.002, tint, 3);
}
/** Bent wood with a cloth seat and back. */
export function armchair(p, m, tint, wood = WALNUT, piped = '#7f7668') {
  const shade = lit(0.2, 0.6, 0.7);
  for (const s of [-1, 1]) {
    p.add(m.wood, tube([[s * 0.33, 0, 0.36], [s * 0.35, 0.3, 0.33], [s * 0.36, 0.57, 0.3]], 0.021, 8, 7), wood);
    p.add(m.wood, tube([[s * 0.31, 0, -0.44], [s * 0.33, 0.34, -0.33], [s * 0.33, 0.62, -0.38], [s * 0.3, 0.95, -0.5]], 0.021, 12, 7), wood);
    p.add(m.wood, tube([[s * 0.36, 0.57, 0.34], [s * 0.375, 0.6, 0.1], [s * 0.36, 0.59, -0.2], [s * 0.33, 0.57, -0.36]], 0.026, 12, 7), wood);
    p.box(m.wood, s * 0.33, 0.27, 0, 0.028, 0.06, 0.66, wood);
  }
  for (const [y, z] of [[0.27, 0.32], [0.25, -0.33], [0.9, -0.475]]) p.box(m.wood, 0, y, z, 0.64, 0.055, 0.028, wood);
  p.add(m.fabric, cushion(0.63, 0.15, 0.68, 0.055, 0.04, 3).rotateX(-0.06).translate(0, 0.365, 0.0), tint, shade);
  p.add(m.fabric, piping(0.6, 0.65, 0.05, 0.42, 0.005).rotateX(-0.06), piped);
  p.add(m.fabric, cushion(0.6, 0.15, 0.58, 0.055, 0.045, 5).rotateX(Math.PI / 2 - 0.27).translate(0, 0.7, -0.345), tint, shade);
}
/** Beech with a rush seat. */
export function chair(p, m, wood = OAK, seat = '#d9b877') {
  for (const s of [-1, 1]) {
    p.rod(m.wood, [s * 0.2, 0, 0.19], [s * 0.2, 0.47, 0.18], 0.016, 0.02, wood, 7);
    p.add(m.wood, tube([[s * 0.18, 0, -0.21], [s * 0.18, 0.46, -0.18], [s * 0.18, 0.72, -0.2], [s * 0.175, 0.97, -0.25]], 0.017, 8, 6), wood);
    p.rod(m.wood, [s * 0.195, 0.2, 0.185], [s * 0.18, 0.2, -0.19], 0.011, 0.011, wood, 5);
  }
  p.rod(m.wood, [-0.2, 0.27, 0.185], [0.2, 0.27, 0.185], 0.011, 0.011, wood, 5);
  for (const [y, z, h] of [[0.61, -0.19, 0.05], [0.75, -0.205, 0.06], [0.91, -0.235, 0.085]]) p.box(m.wood, 0, y, z, 0.35, h, 0.018, wood, { r: 0.008 });
  const weave = (v) => 0.8 + 0.28 * Math.sin((Math.abs(v.x) > Math.abs(v.z) ? v.z : v.x) * 260);
  p.add(m.matte, new THREE.BoxGeometry(0.43, 0.04, 0.41, 14, 1, 14).translate(0, 0.468, 0), seat, weave);
}
/** A high stool with a rush seat. */
export function stool(p, m, h = 0.68, wood = OAK) {
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * TAU / 4, x = Math.cos(a), z = Math.sin(a), b = a + TAU / 4;
    p.rod(m.wood, [x * 0.23, 0, z * 0.23], [x * 0.17, h - 0.02, z * 0.17], 0.015, 0.018, wood, 7);
    const y = 0.22 + (i % 2) * 0.07, r = 0.212;
    p.rod(m.wood, [x * r, y, z * r], [Math.cos(b) * r, y, Math.sin(b) * r], 0.01, 0.01, wood, 5);
  }
  p.turned(m.matte, 0, h - 0.03, 0, [[0, 0], [0.17, 0], [0.19, 0.02], [0.185, 0.045], [0, 0.052]], '#d9b877', 24, (v) => 0.86 + 0.22 * Math.sin(Math.hypot(v.x, v.z) * 330));
}
/** A cupboard door with its panel, on the z face of the piece; side: where the knob is, 0 for none. */
export function door(p, m, x, y, z, a, h, tint, side = 1, pull = 0, metal = BRASS) {
  const c = new THREE.Color(tint), t = Math.min(0.075, a * 0.2), wood = board(m, tint);
  p.box(wood, x, y, z + 0.004, a - 0.006, h - 0.006, 0.008, c.clone().multiplyScalar(0.8));
  frame(p, wood, x, y, z + 0.011, a - 0.006, h - 0.006, t, 0.022, tint);
  p.box(wood, x, y, z + 0.01, a - 2 * t - 0.05, h - 2 * t - 0.05, 0.012, c.clone().multiplyScalar(0.94));
  if (!side) return;
  const u = x + side * (a / 2 - t / 2), v = y + pull;
  p.rod(m.metal, [u, v, z + 0.02], [u, v, z + 0.036], 0.006, 0.006, metal, 6);
  p.ball(m.metal, u, v, z + 0.044, 0.015, metal, [1, 1, 0.8], 10);
}
export function pedestal(p, m, r, h, tint = WALNUT, stone = false) {
  const top = [[0, 0], [r - 0.025, 0], [r, 0.014], [r, 0.03], [r - 0.012, 0.04], [0, 0.04]];
  p.turned(stone ? m.stone : m.wood, 0, h - 0.04, 0, top, stone ? '#fffaf0' : tint, 40);
  p.turned(m.wood, 0, 0, 0, [[0, 0], [r * 0.62, 0], [r * 0.6, 0.03], [r * 0.2, 0.06], [r * 0.12, h * 0.3], [r * 0.2, h * 0.55], [r * 0.11, h * 0.72], [r * 0.3, h - 0.04]], tint, 22);
}
/** A clay body and a linen shade. */
export function tableLamp(p, m, tint, k = 1) {
  p.turned(m.gloss, 0, 0, 0, [[0, 0], [0.05 * k, 0], [0.056 * k, 0.012], [0.095 * k, 0.09 * k], [0.082 * k, 0.17 * k], [0.03 * k, 0.24 * k], [0.02 * k, 0.27 * k], [0, 0.27 * k]], tint, 20);
  p.rod(m.metal, [0, 0.26 * k, 0], [0, 0.36 * k, 0], 0.006, 0.006, BRASS, 6);
  shadeOf(p, m, 0, 0.32 * k, 0, 0.105 * k, 0.17 * k, 0.2 * k);
}
/** A lampshade. */
export function shadeOf(p, m, x, y, z, r0, r1, h) {
  const g = new THREE.CylinderGeometry(r0, r1, h, 26, 5, true), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 0.75);
  p.add(m.light, g.translate(x, y + h / 2, z), '#ecd8b6');
  for (const [r, v] of [[r0, y + h], [r1, y]]) p.ring(m.fabric, x, v, z, r, 0.0045, '#cdb083');
}
export function floorLamp(p, m) {
  p.turned(m.metal, 0, 0, 0, [[0, 0], [0.16, 0], [0.16, 0.014], [0.05, 0.03], [0.014, 0.06]], IRON, 24);
  p.rod(m.metal, [0, 0.03, 0], [0, 1.68, 0], 0.011, 0.011, IRON, 8);
  shadeOf(p, m, 0, 1.44, 0, 0.14, 0.24, 0.3);
}
/** An iron and glass lantern hung from `top`, its middle at y. */
export function lantern(p, m, y, top, k = 1) {
  const r = 0.19 * k, h = 0.44 * k, six = (i, q) => [Math.cos(i * TAU / 6) * q, Math.sin(i * TAU / 6) * q];
  for (let i = 0; i < 6; i++) {
    const [x, z] = six(i, r), [u, v] = six(i + 1, r), [a, c] = six(i, r * 0.72), [e, f] = six(i + 1, r * 0.72), [b, w] = six(i, r * 0.3);
    p.rod(m.metal, [a, y - h / 2, c], [x, y + h / 2, z], 0.009, 0.009, IRON, 5);
    p.rod(m.metal, [x, y + h / 2, z], [u, y + h / 2, v], 0.011, 0.011, IRON, 5);
    p.rod(m.metal, [a, y - h / 2, c], [e, y - h / 2, f], 0.01, 0.01, IRON, 5);
    p.add(m.metal, tube([[x, y + h / 2, z], [x * 0.75, y + h * 0.72, z * 0.75], [b, y + h * 0.92, w]], 0.008, 6, 5), IRON);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, y - h / 2, c, e, y - h / 2, f, u, y + h / 2, v, x, y + h / 2, z], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    g.computeVertexNormals();
    p.add(m.glass, g, '#ffe9c4');
  }
  p.turned(m.metal, 0, y + h * 0.9, 0, [[r * 0.34, 0], [r * 0.2, 0.05 * k], [0.012, 0.09 * k], [0, 0.09 * k]], IRON, 12);
  for (const [x, z] of [[0.05, 0], [-0.03, 0.045], [-0.03, -0.045]]) {
    p.rod(m.matte, [x * k, y - h / 2, z * k], [x * k, y - h * 0.08, z * k], 0.013 * k, 0.013 * k, CREAM, 8);
    p.ball(m.light, x * k, y + h * 0.02, z * k, 0.02 * k, '#ffe2b0', [1, 2, 1], 10);
  }
  chain(p, m, y + h * 0.98, top);
}
function chain(p, m, y, top) {
  p.rod(m.metal, [0, y, 0], [0, top, 0], 0.005, 0.005, IRON, 5);
  p.turned(m.metal, 0, top - 0.05, 0, [[0, 0], [0.03, 0.01], [0.06, 0.05]], IRON, 14);
}
/** An iron ring with glass candles. */
export function crown(p, m, y, top, r = 0.58) {
  p.ring(m.metal, 0, y, 0, r, 0.017, IRON, true, 40);
  p.ring(m.metal, 0, y + 0.03, 0, r * 0.985, 0.008, BRASS, true, 40);
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8, x = Math.cos(a) * r, z = Math.sin(a) * r;
    p.turned(m.metal, x, y + 0.015, z, [[0, 0], [0.045, 0], [0.05, 0.012], [0.018, 0.02], [0.018, 0.03]], BRASS, 14);
    p.rod(m.matte, [x, y + 0.03, z], [x, y + 0.13, z], 0.014, 0.014, CREAM, 8);
    p.ball(m.light, x, y + 0.165, z, 0.022, '#ffe2b0', [1, 1.8, 1], 10);
    if (i % 2 === 0) p.rod(m.metal, [x, y, z], [0, y + 0.62, 0], 0.006, 0.006, IRON, 5);
  }
  p.ball(m.metal, 0, y + 0.64, 0, 0.035, BRASS);
  chain(p, m, y + 0.66, top);
}
/** A hanging lamp of woven fibre. */
export function woven(p, m, y, top, r = 0.34) {
  const prof = [[0.05, 0.36], [0.12, 0.33], [0.22, 0.24], [0.3, 0.12], [0.34, 0]].map(([a, b]) => [a * r / 0.34, b * r / 0.34]);
  const g = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 40);
  const [cx, cy, cw, ch] = CLOTH.jute;
  p.add(m.print, cropped(g, [cx + cw * 0.15, cy + ch * 0.2, cw * 0.7, ch * 0.6]).translate(0, y, 0), '#f0d6a4', (v) => 0.72 + 0.65 * Math.exp(-Math.max(0, v.y - y - 0.03) / 0.09));
  p.ring(m.matte, 0, y, 0, r, 0.009, '#a9824d', true, 40);
  p.ball(m.light, 0, y + 0.1, 0, 0.055, '#fff0d2');
  chain(p, m, y + 0.35 * r / 0.34, top);
}
const INKS = ['#2d5b57', '#e8dcc2', '#b4583a', '#39566e', '#d6a24a', '#6b3f2b', '#ded3bd', '#7d8a72', '#8c2f2a'];
/** Books in a row from a to b, their backs towards z. Returns where they end. */
export function books(p, m, a, b, y, z, high, rnd) {
  let x = a;
  while (x < b - 0.03) {
    if (rnd() < 0.05) { x += 0.05; continue; }
    const t = 0.018 + rnd() * 0.032, h = Math.min(high, 0.19 + rnd() * 0.13), q = 0.15 + rnd() * 0.05, ink = INKS[Math.floor(rnd() * INKS.length)];
    p.box(m.matte, x + t / 2, y + h / 2, z - q / 2, t, h, q, ink, { light: (v) => 0.7 + 0.3 * THREE.MathUtils.smoothstep(v.z, z - 0.06, z) });
    p.add(m.matte, new THREE.PlaneGeometry(t * 0.98, 0.008).translate(x + t / 2, y + h * 0.78, z + 0.001), '#dcb978');
    x += t + 0.0015;
  }
  return x;
}
/** Books lying on each other. */
export function stack(p, m, x, y, z, n, seed = 1, a = 0.27, cover) {
  const rnd = seeded(seed * 91 + 7);
  let top = y;
  for (let i = 0; i < n; i++) {
    const h = 0.022 + rnd() * 0.018, w = a - i * 0.018, turn = (rnd() - 0.5) * 0.4;
    p.box(m.matte, x, top + h / 2, z, w - 0.008, h * 0.8, w * 0.72 - 0.008, '#efe6d2', { turn: [0, turn, 0] });
    for (const s of [0.08, 0.92]) p.box(m.matte, x, top + h * s, z, w, h * 0.12, w * 0.72, INKS[Math.floor(rnd() * INKS.length)], { turn: [0, turn, 0] });
    top += h;
    if (cover && i === n - 1) p.sheet(m.art, cover, w * 0.72, w, put(x, top + 0.001, z, FLAT, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2 + turn)));
  }
  return top;
}
export function vase(p, m, x, y, z, h, tint, kind = 0) {
  const prof = [
    [[0, 0], [0.32, 0], [0.5, 0.3], [0.46, 0.62], [0.2, 0.86], [0.24, 1], [0.2, 1]],
    [[0, 0], [0.26, 0], [0.42, 0.18], [0.46, 0.5], [0.3, 0.78], [0.33, 1], [0.29, 1]],
    [[0, 0], [0.4, 0], [0.62, 0.35], [0.58, 0.7], [0.3, 0.94], [0.34, 1], [0.3, 1]],
  ][kind];
  p.turned(m.gloss, x, y, z, prof.map(([r, v]) => [r * h * 0.72, v * h]), tint, 22);
}
export function candle(p, m, x, y, z, h, metal = BRASS) {
  p.turned(m.metal, x, y, z, [[0, 0], [0.045, 0], [0.045, 0.01], [0.012, 0.025], [0.009, h * 0.5], [0.016, h * 0.55], [0.024, h * 0.58], [0, h * 0.58]], metal, 14);
  p.rod(m.matte, [x, y + h * 0.58, z], [x, y + h, z], 0.0105, 0.01, '#fbf2dd', 8);
  p.ball(m.light, x, y + h + 0.018, z, 0.0075, '#ffdf9e', [1, 2.2, 1], 7);
}
/** A bowl of oranges, or of lemons. */
export function fruit(p, m, x, y, z, r, bowl, tint = '#e8862a') {
  p.turned(m.gloss, x, y, z, [[0, 0], [r * 0.4, 0], [r * 0.42, 0.012], [r * 0.86, r * 0.4], [r, r * 0.62], [r * 0.95, r * 0.62], [r * 0.4, 0.03], [0, 0.03]], bowl, 26);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, q = i ? r * 0.55 * Math.sqrt((i % 6) / 6 + 0.16) : 0, up = i > 5 ? r * 0.72 : r * 0.42;
    p.ball(m.matte, x + Math.cos(a) * q, y + up, z + Math.sin(a) * q, r * 0.27, new THREE.Color(tint).multiplyScalar(0.88 + (i % 3) * 0.1), [1, 0.94, 1], 10);
  }
  for (const a of [0.6, 2.9]) p.add(m.leaf, aim(blade(r * 0.7, r * 0.3, 0.7, 0.2, 3), new THREE.Vector3(x + Math.cos(a) * r * 0.3, y + r * 0.9, z + Math.sin(a) * r * 0.3), new THREE.Vector3(Math.cos(a), 0.3, Math.sin(a))), '#4c7a3a', vein);
}
/** A wine glass, or a tumbler when stem is 0. */
export function glass(p, m, x, y, z, stem = 0.09, tint = '#eef6f2', wine) {
  const s = y + stem;
  if (stem) p.turned(m.glass, x, y, z, [[0, 0], [0.033, 0], [0.033, 0.003], [0.004, 0.008], [0.004, stem]], tint, 12);
  p.turned(m.glass, x, s, z, stem ? [[0.004, 0], [0.03, 0.022], [0.038, 0.055], [0.031, 0.1]] : [[0, 0], [0.027, 0], [0.034, 0.095]], tint, 14);
  if (wine) p.turned(m.gloss, x, s, z, [[0, 0.004], [0.028, 0.024], [0.035, 0.046], [0, 0.046]], wine, 12);
}
export function bottle(p, m, x, y, z, tint = '#2a3a26', label = true) {
  p.turned(m.gloss, x, y, z, [[0, 0], [0.037, 0], [0.038, 0.19], [0.015, 0.235], [0.014, 0.3], [0.016, 0.3], [0.016, 0.312], [0, 0.312]], tint, 16);
  if (label) p.add(m.art, cropped(new THREE.CylinderGeometry(0.0388, 0.0388, 0.09, 12, 1, true, -1, 2), ART.wine).translate(x, y + 0.1, z));
}
/** One place at the table. Whoever sits there sits at +z. */
export function setting(p, m, y, rim) {
  p.turned(m.matte, 0, y, 0, [[0, 0], [0.17, 0], [0.172, 0.006], [0, 0.007]], '#c9a566', 22, (v) => 0.84 + 0.24 * Math.sin(Math.hypot(v.x, v.z) * 420));
  p.turned(m.gloss, 0, y + 0.007, 0, [[0, 0], [0.09, 0], [0.135, 0.014], [0.132, 0.019], [0.09, 0.007], [0, 0.007]], PORCELAIN, 22);
  p.ring(m.gloss, 0, y + 0.0245, 0, 0.127, 0.0028, rim, true, 22);
  p.turned(m.gloss, 0, y + 0.016, 0, [[0, 0], [0.05, 0], [0.095, 0.012], [0.092, 0.016], [0.05, 0.006], [0, 0.006]], rim, 18);
  p.box(m.fabric, -0.225, y + 0.008, 0, 0.1, 0.014, 0.2, '#e9d9bb', { r: 0.005 });
  for (const [x, w] of [[-0.21, 0.018], [0.2, 0.016], [0.232, 0.02]]) {
    p.box(m.metal, x, y + (x < 0 ? 0.019 : 0.004), 0.02, 0.008, 0.004, 0.14, STEEL);
    p.box(m.metal, x, y + (x < 0 ? 0.019 : 0.004), -0.07, w, 0.003, 0.055, STEEL);
  }
  glass(p, m, 0.17, y, -0.2, 0.085);
  glass(p, m, 0.075, y, -0.23, 0, '#a9d6cf');
}
/** A wicker basket. */
export function basket(p, m, x, y, z, r, h, tint = '#bd9257', handles = true) {
  const weave = (v) => (Math.floor(((v.y - y) / h) * 9 + 0.01) + Math.floor((Math.atan2(v.z - z, v.x - x) / TAU + 0.5) * 26)) % 2 ? 0.74 : 1.08;
  p.add(m.matte, new THREE.CylinderGeometry(r, r * 0.82, h, 26, 9, true).translate(x, y + h / 2, z), tint, weave);
  p.add(m.matte, new THREE.CylinderGeometry(r * 0.96, r * 0.8, h * 0.9, 18, 1, true).scale(-1, 1, 1).translate(x, y + h / 2, z), '#7d5a30');
  p.ring(m.matte, x, y + h, z, r, r * 0.06, new THREE.Color(tint).multiplyScalar(0.9), true, 24);
  if (handles) for (const s of [-1, 1]) p.add(m.matte, new THREE.TorusGeometry(r * 0.3, r * 0.045, 5, 12, Math.PI).rotateY(Math.PI / 2).translate(x + s * r, y + h, z), tint);
}
export function jar(p, m, x, y, z, r, h, inside) {
  p.turned(m.gloss, x, y, z, [[0, 0.004], [r * 0.9, 0.004], [r * 0.9, h * 0.66], [0, h * 0.68]], inside, 14);
  p.turned(m.glass, x, y, z, [[0, 0], [r, 0], [r, h * 0.84], [r * 0.8, h * 0.9]], '#f2faf6', 14);
  p.turned(m.wood, x, y + h * 0.88, z, [[0, 0], [r * 0.86, 0], [r * 0.86, h * 0.12], [0, h * 0.12]], OAK, 14);
}
/** A plate on the wall. */
export function wallPlate(p, m, i, x, y, r) {
  const c = ART.plates[i % 5], g = new THREE.CircleGeometry(r, 32);
  p.add(m.art, cropped(g, [c[0] + c[2] * 0.02, c[1] + c[3] * 0.02, c[2] * 0.96, c[3] * 0.96]).translate(x, y, 0.034));
  p.add(m.gloss, new THREE.LatheGeometry([[r * 0.7, 0.004], [r * 1.02, 0.03], [r * 1.0, 0.036]].map(([a, b]) => new THREE.Vector2(a, b)), 32).rotateX(Math.PI / 2).translate(x, y, 0), PORCELAIN);
}
/** A mirror and its frame. */
export function mirror(p, m, x, y, r, tint = BRASS, k = 1) {
  p.add(m.mirror, new THREE.CircleGeometry(r, 36).scale(1, k, 1).translate(x, y, 0.022));
  p.add(m.metal, new THREE.TorusGeometry(r, 0.02, 8, 44).scale(1, k, 1).translate(x, y, 0.02), tint);
}
export function pot(p, m, r, h, tint = CLAY, glazed = false) {
  p.turned(glazed ? m.gloss : m.matte, 0, 0, 0, [[0, 0], [r * 0.68, 0], [r * 0.93, h * 0.82], [r, h * 0.82], [r * 1.02, h], [r * 0.9, h], [r * 0.88, h * 0.86]], tint, 26, (v) => 0.74 + 0.3 * v.y / h);
  p.add(m.matte, new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.02, 20).translate(0, h * 0.88, 0), '#33241a');
}
/** Bird of paradise: large leaves on long stems, and a flower or two. */
export function strelitzia(p, m, k, seed, base = 0.32) {
  const rnd = seeded(seed);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4 + rnd(), lean = 0.08 + (i % 5) * 0.1, l = (0.62 + rnd() * 0.55) * k;
    const root = new THREE.Vector3(Math.cos(a) * 0.05, base, Math.sin(a) * 0.05);
    const tip = root.clone().add(new THREE.Vector3(Math.cos(a) * Math.sin(lean) * l, Math.cos(lean) * l, Math.sin(a) * Math.sin(lean) * l));
    p.rod(m.leaf, root.toArray(), tip.toArray(), 0.014, 0.008, '#7d9a55', 6);
    const s = (0.5 + rnd() * 0.22) * k;
    p.add(m.leaf, aim(blade(s, s * 0.42, 1.25, 0.28, 7, 0.85), tip, new THREE.Vector3(Math.cos(a) * (0.35 + lean * 1.5), 1, Math.sin(a) * (0.35 + lean * 1.5)), (rnd() - 0.5) * 0.5), ['#3b7a48', '#47874d', '#326b43'][i % 3], vein);
    if (i % 5 === 2) for (let q = 0; q < 4; q++) p.add(m.leaf, aim(blade(0.17, 0.035, 0.2, 0.4, 3), root.clone().setY(base + l * 1.35), new THREE.Vector3(Math.cos(a + q * 0.3), 0.5 + q * 0.4, Math.sin(a + q * 0.3))), q % 3 ? '#ee8a2c' : '#4a5fa8');
  }
}
/** An olive or orange tree for a room: stem and a crown of small leaves. */
export function tree(p, m, o) {
  const rnd = seeded(o.seed), top = o.base + (o.h - o.base) * 0.52, v = new THREE.Vector3();
  p.add(m.matte, tube([[0, o.base - 0.06, 0], [0.04, o.base + 0.22, 0.02], [-0.03, (o.base + top) / 2, 0.03], [0.02, top, 0]], 0.03, 12, 7), '#7c6650', (q) => 0.8 + 0.25 * Math.sin(q.y * 50 + q.x * 60));
  const tips = [];
  for (let b = 0; b < 9; b++) {
    const a = b * 2.4, q = o.r * (0.45 + 0.5 * rnd()), from = new THREE.Vector3(0.01, top - 0.18 + rnd() * 0.16, 0);
    const tip = new THREE.Vector3(Math.cos(a) * q, top + (o.h - top) * (0.15 + 0.7 * rnd()), Math.sin(a) * q);
    p.rod(m.matte, from.toArray(), tip.toArray(), 0.014, 0.005, '#7c6650', 5);
    tips.push(from.lerp(tip, 0.5), tip);
  }
  for (let i = 0; i < o.leaves; i++) {
    const c = tips[i % tips.length], a = rnd() * TAU, e = Math.acos(2 * rnd() - 1), q = o.r * 0.42 * Math.cbrt(rnd());
    v.set(Math.sin(e) * Math.cos(a), Math.cos(e) * 0.85, Math.sin(e) * Math.sin(a));
    p.add(m.leaf, aim(blade(o.long * (0.75 + rnd() * 0.5), o.wide, 0.5, 0.25, 3), c.clone().addScaledVector(v, q), v.clone().add(new THREE.Vector3(0, 0.25, 0)), rnd()), o.tints[i % o.tints.length], vein);
  }
  if (o.fruit) for (let i = 0; i < 13; i++) {
    const c = tips[(i * 5) % tips.length], a = i * 2.4;
    p.ball(m.matte, c.x + Math.cos(a) * o.r * 0.32, c.y - 0.06 - rnd() * 0.12, c.z + Math.sin(a) * o.r * 0.32, 0.036, o.fruit, [1, 0.96, 1], 9);
  }
}
export const OLIVE = { leaves: 760, tints: ['#93a683', '#b3c19f', '#7d9470'], long: 0.115, wide: 0.034 };
export const ORANGE = { leaves: 330, tints: ['#3f7038', '#4d8040', '#356232'], long: 0.12, wide: 0.05, fruit: '#ee8a2a' };
/** A palm for a room. */
export function kentia(p, m, k, seed, base = 0.36, n = 10) {
  const rnd = seeded(seed), at = new THREE.Vector3(), dir = new THREE.Vector3();
  for (let f = 0; f < n; f++) {
    const a = f * 2.4, lean = 0.25 + (f % 4) * 0.13, long = (1.5 + rnd() * 0.45) * k, steps = 10;
    let prev = new THREE.Vector3(Math.cos(a) * 0.05, base, Math.sin(a) * 0.05), tilt = lean * 0.35;
    for (let i = 0; i < steps; i++) {
      const next = prev.clone().add(dir.set(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)).multiplyScalar(long / steps));
      p.rod(m.leaf, prev.toArray(), next.toArray(), 0.01 - i * 0.0008, 0.0092 - i * 0.0008, '#7a9650', 4);
      if (i > 2) for (const s of [-1, 1]) for (const h of [0.2, 0.7]) {
        const reach = (0.42 * Math.sin(((i - 2 + h) / (steps - 1.4)) * Math.PI) ** 0.6 + 0.08) * k;
        at.copy(prev).lerp(next, h);
        const out = new THREE.Vector3(-Math.sin(a) * s, 0, Math.cos(a) * s).addScaledVector(dir, 4 * k / steps).add(new THREE.Vector3(0, -0.12, 0));
        p.add(m.leaf, aim(blade(reach, 0.036 * k, 0.75, 0.35, 3), at, out), i % 2 ? '#4a8040' : '#5a9149', vein);
      }
      prev = next;
      tilt += (lean * 2.1) / steps * (0.6 + i / steps);
    }
  }
}
/** A plant that hangs over the rim of its pot, along +z. */
export function trailing(p, m, x, y, z, seed, long = 0.5, tint = '#5f9a4c') {
  const rnd = seeded(seed);
  for (let i = 0; i < 34; i++) {
    const t = rnd() * TAU, r = 0.03 + rnd() * 0.12, drop = i > 15 ? (i - 15) * long / 18 : 0;
    const at = drop ? new THREE.Vector3(x - 0.05 + rnd() * 0.1, y + 0.02 - drop, z + 0.11 + rnd() * 0.03) : new THREE.Vector3(x + Math.cos(t) * r * 0.5, y + 0.02 + rnd() * 0.05, z + Math.sin(t) * r * 0.5);
    p.add(m.leaf, aim(blade(0.09, 0.066, 0.6, 0.25, 3), at, new THREE.Vector3(Math.cos(t), drop ? -0.9 : 0.35, Math.sin(t) + (drop ? 1 : 0))), i % 3 ? tint : '#7eb35f', vein);
  }
}
/** Twigs in a vase: leaves and, if asked for, flowers. */
export function bouquet(p, m, x, y, z, k, seed, leafTint, bloom) {
  const rnd = seeded(seed);
  for (let b = 0; b < 7; b++) {
    const a = b * 2.4, q = (0.1 + rnd() * 0.12) * k, from = new THREE.Vector3(x, y, z), tip = new THREE.Vector3(x + Math.cos(a) * q, y + (0.24 + rnd() * 0.16) * k, z + Math.sin(a) * q);
    p.rod(m.leaf, from.toArray(), tip.toArray(), 0.0035 * k, 0.002 * k, '#6f7a48', 4);
    for (let i = 0; i < 9; i++) {
      const at = from.clone().lerp(tip, 0.35 + i / 13), t = i * 2.2;
      p.add(m.leaf, aim(blade(0.075 * k, 0.024 * k, 0.4, 0.2, 2), at, new THREE.Vector3(Math.cos(t), 0.6, Math.sin(t))), i % 2 ? leafTint : new THREE.Color(leafTint).multiplyScalar(1.25), vein);
    }
    if (bloom) for (const [s, c] of [[0.032, 1], [0.023, 0.82]]) p.ball(m.matte, tip.x, tip.y + (1 - c) * 0.05 * k, tip.z, s * k, new THREE.Color(bloom[b % bloom.length]).multiplyScalar(c), [1, 0.75, 1], 9);
  }
}
/** A rug with its edge, flat on the floor. */
export function rug(p, m, crop, u, w, a, d, turn = 0, tint = '#ffffff') {
  p.at(u, 0, w, turn, () => {
    p.box(m.matte, 0, 0.018, 0, a, 0.01, d, '#8d7a5b');
    p.sheet(m.print, crop, a, d, put(0, 0.0242, 0, FLAT), tint);
  });
}
