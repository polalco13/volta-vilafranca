// The furniture of the first floor, room by room, and SOLIDS, the room it takes. Heights count from that floor.
import * as THREE from 'three';
import {
  armchair, basket, board, books, BRASS, bouquet, candle, chair, CLAY, CREAM, crown, DARK, door, frame, glass, kentia, lantern, mirror, OAK, OLIVE,
  picture, PORCELAIN, pot, rug, sofa, stack, strelitzia, tableLamp, throwOver, toss, trailing, tree, vase, WALNUT, woven,
} from './furniture.js';
import { ART, CLOTH, TILE } from './paint.js';
import { cropped, cushion, drape, FLAT, pillow, put, tube, seeded } from './pile.js';
import { IN, tilePatch } from './shell.js';
import { HEADBOARD } from './plan.js';
const BED = 7.87, LINEN = '#f6f0e4';
export const SOLIDS = [
  [-2.85, -1.87, 0, 0.85, 19.45, 22.15], [1.87, 2.85, 0, 0.85, 19.45, 22.15], [-0.56, 0.56, 0, 0.44, 20.24, 21.36],
  [-4.5, -4.14, 0, 0.82, 19.7, 21.3], [4.14, 4.5, 0, 0.82, 19.7, 21.3], [-2.65, -2.05, 0, 1.4, 18.35, 18.95], [2.05, 2.65, 0, 1.4, 18.35, 18.95],
  [-9.72, -6.02, 0, 2.3, 29.45, 29.85], [6.02, 9.72, 0, 2.3, 29.45, 29.85], [-11.06, -10.5, 0, 0.5, 26.5, 28.3], [10.5, 11.06, 0, 0.5, 26.5, 28.3],
...[-1, 1].flatMap((s) => {
    const pair = (a, b) => (s < 0 ? [-b, -a] : [a, b]);
    return [
      [...pair(BED - 1.03, BED + 1.03), 0, 0.72, 23.2, HEADBOARD], [...pair(BED - 0.72, BED + 0.72), 0, 0.5, 22.62, 23.05],
      [...pair(BED - 1.76, BED - 1.2), 0, 0.6, 24.93, HEADBOARD], [...pair(BED + 1.2, BED + 1.76), 0, 0.6, 24.93, HEADBOARD],
      [...pair(4.69, 5.36), 0, 2.75, 18.2, 21.9],
    ];
  }),
  [-10.15, -8.45, 0, 0.88, 19.37, 19.86], [-10.65, -9.75, 0, 0.85, 20.75, 21.65], [-10.75, -10.35, 0, 0.5, 23.75, 24.15], [-10.85, -10.35, 0, 1.6, 24.75, 25.25],
  [10.34, 11.06, 0, 0.78, 16.9, 18.4], [6.5, 7.4, 0, 0.85, 16.1, 17], [8.95, 9.85, 0, 0.85, 16.2, 17.1], [7.95, 8.45, 0, 0.5, 16.55, 17.05], [10.3, 10.9, 0, 1.6, 15.4, 16], [10.35, 10.85, 0, 1.6, 24.7, 25.2],
  [-9.56, -7.56, 0, 0.62, 15.95, 16.87], [-10.45, -7.75, 0, 0.86, 18.6, 19.19], [-11.06, -10.3, 0, 0.8, 17.35, 17.85], [-7.2, -6.8, 0, 0.5, 16.2, 16.6],
  [-7.14, -6.98, 0, 3.56, 19.19, 19.37], [-5.58, -5.36, 0, 3.56, 19.19, 19.37],
];
const both = (p, d) => (u, w, yaw, f) => p.at(u, 0, w, yaw, () => d.at(u, 0, w, yaw, f));
const sala = (p, m, d) => {
  const at = both(p, d);
  rug(p, m, CLOTH.kilim, 0, 20.8, 5.4, 3.5);
  for (const s of [-1, 1]) {
    at(s * 2.36, 20.8, -s * Math.PI / 2, () => sofa(p, m, d, {
      long: 2.6, seats: 2, tint: '#dfd2ba', edge: '#a8966f', deep: 0.94, legs: WALNUT, blanket: s < 0 ? '#c07a4e' : undefined,
      cushions: s < 0 ? [[-0.86, 0.48, '#b4583a', 0.08], [-0.55, 0.4, CLOTH.ikat, -0.1], [0.78, 0.46, CLOTH.suzani, -0.06]] : [[-0.84, 0.46, CLOTH.leaves, 0.06], [0.58, 0.4, CLOTH.stripe, 0.1], [0.86, 0.48, '#2f6a62', -0.08]],
    }));
    at(s * 2.35, 18.65, s, () => { pot(p, m, 0.29, 0.46, s < 0 ? '#2f6a62' : '#e9dfc9', true); strelitzia(p, m, 0.9, 60 + s, 0.4); });
    at(s * 4.495, 20.5, -s * Math.PI / 2, () => {
      p.box(m.wood, 0, 0.8, 0.17, 1.5, 0.036, 0.34, '#9c7048', { r: 0.008 });
      p.box(m.wood, 0, 0.73, 0.16, 1.4, 0.1, 0.28, '#8d6440');
      for (const sx of [-1, 1]) for (const z of [0.05, 0.29]) p.rod(m.wood, [sx * 0.67, 0, z], [sx * 0.67, 0.7, z], 0.013, 0.022, '#8d6440', 8);
      p.box(m.wood, 0, 0.16, 0.17, 1.36, 0.025, 0.27, '#8d6440');
      d.at(-0.5, 0.818, -0.17, 0, () => tableLamp(d, m, s < 0 ? '#c98d3a' : '#2f7a55', 1.05));
      d.at(0, 0.818, -0.17, 0, () => {
        stack(d, m, 0.12, 0, 0, 3, 40 + s, 0.25, ART.covers[s < 0 ? 0 : 2]);
        vase(d, m, 0.5, 0, 0, 0.26, s < 0 ? '#e9dfc9' : '#b4583a', 0);
        bouquet(d, m, 0.5, 0.24, 0, 1, 61 + s, '#8fa47c');
      });
      for (const x of [-0.4, 0.36]) basket(d, m, x, 0.175, 0.17, 0.13, 0.2, '#c9a368', false);
      picture(d, m, s < 0 ? ART.patio : ART.still, 0.02, 1.75, 0.8, 1, { wood: '#a9743f' });
      picture(d, m, ART.plants[s < 0 ? 0 : 2], -0.8, 1.7, 0.3, 0.41, { mat: 0.05, wood: DARK });
      picture(d, m, ART.plants[s < 0 ? 1 : 3], 0.84, 1.7, 0.3, 0.41, { mat: 0.05, wood: DARK });
    });
  }
  at(0, 20.8, 0, () => {
    p.turned(m.wood, 0, 0.4, 0, [[0, 0], [0.54, 0], [0.555, 0.014], [0.55, 0.036], [0, 0.036]], '#9c7048', 40);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3 + 0.4;
      p.rod(m.wood, [Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42], [Math.cos(a) * 0.3, 0.4, Math.sin(a) * 0.3], 0.018, 0.028, '#8d6440', 9);
    }
    d.at(0, 0.436, 0, 0, () => {
      vase(d, m, 0.05, 0, -0.08, 0.2, '#2f6a62', 2);
      bouquet(d, m, 0.05, 0.18, -0.08, 1.1, 66, '#4c7a3a', ['#f6efe0', '#eebf9a', '#f3dcae']);
      stack(d, m, -0.28, 0, 0.12, 2, 45, 0.28, ART.covers[3]);
      candle(d, m, 0.32, 0, 0.1, 0.16);
      candle(d, m, 0.24, 0, 0.2, 0.11);
    });
  });
  at(0, 21.2, 0, () => lantern(p, m, 2.55, 3.4, 1.15));
};
const passage = (p, m, d) => {
  const at = both(p, d);
  d.at(0, 0, IN.back, 0, () => {
    picture(d, m, ART.hills, 0, 1.95, 2.1, 1.31, { mat: 0.09, wood: '#a9743f' });
    for (const s of [-1, 1]) for (const y of [1.6, 2.32]) picture(d, m, ART.plants[(s > 0 ? 1 : 0) + (y > 2 ? 2 : 0)], s * 1.85, y, 0.4, 0.5, { mat: 0.05, wood: DARK });
    for (const s of [-1, 1]) picture(d, m, s < 0 ? ART.beach : ART.cat, s * 2.75, 1.95, 0.56, 0.7, { mat: 0.07, wood: '#a9743f' });
  });
  for (const s of [-1, 1]) {
    rug(p, m, CLOTH.bedside, s * 7.85, 27.5, 1.3, 3.6, Math.PI / 2);
    const rnd = seeded(s < 0 ? 81 : 87), a = 3.7, z = 0.36, rows = [0.1, 0.52, 0.94, 1.36, 1.78];
    at(s * BED, IN.back, 0, () => {
      p.box(m.wood, 0, 1.13, 0.012, a, 2.2, 0.024, '#8d6440');
      for (let i = 0; i <= 4; i++) p.box(m.wood, -a / 2 + 0.02 + i * (a - 0.04) / 4, 1.13, z / 2, 0.036, 2.26, z, '#b48554');
      for (const y of rows) p.box(m.wood, 0, y - 0.016, z / 2, a, 0.032, z, '#b48554');
      p.box(m.wood, 0, 0.05, z / 2, a, 0.1, z - 0.02, '#9c7048');
      p.box(m.wood, 0, 2.26, z / 2 + 0.02, a + 0.06, 0.05, z + 0.06, '#b48554', { r: 0.01 });
      rows.forEach((y, r) => {
        for (let c = 0; c < 4; c++) {
          const x = -a / 2 + 0.05 + c * (a - 0.04) / 4;
          if ((r * 3 + c * 5 + (s > 0 ? 2 : 0)) % 7 === 3) { const e = books(d, m, x, x + 0.42, y, 0.28, 0.35, rnd); vase(d, m, e + 0.2, y, 0.18, 0.22, ['#2f6a62', '#e9dfc9', '#c98d3a', '#b4583a'][c], r % 3); } else if (r === 0 && c % 2) basket(d, m, x + 0.44, y, 0.18, 0.16, 0.26, '#c9a368', false);
          else books(d, m, x, x + (r === 4 ? 0.7 : 0.86), y, 0.28, 0.35, rnd);
        }
      });
      vase(d, m, -1.4, 2.285, 0.18, 0.3, '#c98a66', 2);
      vase(d, m, 1.45, 2.285, 0.18, 0.2, '#e9dfc9', 1);
      trailing(d, m, 1.45, 2.47, 0.2, 70 + s, 0.6);
    });
    d.at(s * BED, 0, HEADBOARD + 0.209, Math.PI, () => {
      const wood = ['#a9743f', DARK, OAK], set = [
        [ART.cove, 0, 1.75, 1.2, 0.75, 0], [ART.shapes, -1.15, 1.75, 0.42, 0.65, 1], [ART.cat, 1.12, 1.95, 0.36, 0.45, 2], [ART.plants[2], 1.12, 1.33, 0.3, 0.41, 1],
        [ART.beach, -1.88, 1.95, 0.4, 0.5, 2], [ART.plants[0], -1.88, 1.35, 0.28, 0.38, 0], [ART.patio, 1.95, 1.7, 0.56, 0.7, 1],
      ];
      for (const [crop, x, y, w, h, k] of set) picture(d, m, crop, s * x, y, w, h, { mat: k === 0 && w > 1 ? 0 : 0.055, wood: wood[k] });
    });
    at(s * IN.side, 27.4, -s * Math.PI / 2, () => {
      p.box(m.matte, 0, 0.2, 0.26, 1.76, 0.4, 0.5, CREAM);
      for (const x of [-0.44, 0.44]) { door(p, m, x, 0.21, 0.51, 0.84, 0.32, CREAM, 0); p.ball(m.metal, x, 0.21, 0.54, 0.016, BRASS, [1, 1, 1], 8); }
      p.add(m.fabric, cushion(1.74, 0.1, 0.52, 0.035, 0.014, 5).translate(0, 0.45, 0.26), s < 0 ? '#7f9b90' : '#c78a5e');
      toss(d, m, -0.62, 0.72, 0.16, 0.42, CLOTH.suzani, -0.28, 0.25, 0.06);
      toss(d, m, 0.64, 0.71, 0.16, 0.4, s < 0 ? CLOTH.stripe : CLOTH.leaves, -0.28, -0.25, -0.05);
      d.at(0.1, 0.505, -0.3, 0, () => stack(d, m, 0, 0, 0, 1, 77 + s, 0.24, ART.covers[1]));
    });
  }
};
/** A made bed. Its head is at z = 0. */
function bed(p, m, d, velvet, accent, throwTint) {
  const a = 1.94, long = 2.12, z0 = 0.13, mid = z0 + long / 2;
  for (const sx of [-1, 1]) for (const z of [0.2, 2.12]) p.turned(m.wood, sx * 0.88, 0, z, [[0, 0], [0.022, 0], [0.036, 0.11], [0, 0.11]], DARK, 12);
  p.box(m.fabric, 0, 0.225, mid, a + 0.04, 0.25, long + 0.02, velvet, { r: 0.035 });
  for (let i = 0; i < 9; i++) p.add(m.fabric, cushion(0.236, 1.22, 0.12, 0.045, 0.012, i + 1, 4).translate((i - 4) * 0.236, 0.72, 0.065), velvet, (v) => 0.72 + 0.32 * THREE.MathUtils.smoothstep(v.y, 0.4, 1.1));
  p.box(m.wood, 0, 1.35, 0.06, 2.17, 0.035, 0.14, WALNUT, { r: 0.008 });
  p.add(m.fabric, cushion(a, 0.27, long, 0.07, 0.012, 2).translate(0, 0.475, mid), '#fbf7ee');
  p.add(m.fabric, cushion(a + 0.13, 0.4, 1.5, 0.075, 0.03, 6, 9).translate(0, 0.455, z0 + long - 0.7), LINEN, (v, n) => (0.74 + 0.28 * THREE.MathUtils.smoothstep(v.y, 0.3, 0.62)) * (0.96 + 0.05 * Math.sin(v.x * 9 + v.z * 5) + 0.04 * n.y));
  p.add(m.fabric, cushion(a + 0.14, 0.055, 0.34, 0.026, 0.012, 8, 9).translate(0, 0.672, 0.94), '#fffdf6');
  p.box(m.fabric, 0, 0.7, 0.8, a + 0.08, 0.004, 0.012, accent);
  const spread = (y) => [[-1.045, 0.27], [-1.05, 0.5], [-1.0, y], [-0.6, y + 0.022], [0, y + 0.032], [0.6, y + 0.022], [1.0, y], [1.05, 0.5], [1.045, 0.27]];
  d.add(m.print, cropped(drape(spread(0.672), 0.66, 0.003, 3, 4), CLOTH.spread).translate(0, 0, 1.86), '#ffffff', (v) => 0.72 + 0.3 * THREE.MathUtils.smoothstep(v.y, 0.3, 0.66));
  const lean = (x, y, z, w, h, t, tilt, tint) =>
    p.add(m.fabric, pillow(w, h, t).rotateX(-tilt).translate(x, y, z), tint, (_v, n) => 0.84 + 0.18 * Math.max(0, n.y * 0.6 + n.z * 0.6));
  for (const s of [-1, 1]) {
    lean(s * 0.48, 0.87, 0.27, 0.86, 0.56, 0.2, 0.32, '#fbf7ee');
    lean(s * 0.47, 0.82, 0.47, 0.78, 0.48, 0.19, 0.55, s < 0 ? '#fffdf6' : '#f3ead8');
  }
  toss(d, m, -0.26, 0.85, 0.68, 0.44, CLOTH.suzani, -0.5, 0.05, 0.04);
  toss(d, m, 0.24, 0.81, 0.72, 0.36, accent, -0.55, -0.06, -0.06);
  p.at(0, 0, -2.62, 0, () => {
    p.add(m.fabric, cushion(1.38, 0.13, 0.4, 0.045, 0.018, 4).translate(0, 0.415, 0), velvet);
    p.box(m.wood, 0, 0.335, 0, 1.34, 0.05, 0.36, WALNUT);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.rod(m.wood, [sx * 0.61, 0, sz * 0.15], [sx * 0.61, 0.32, sz * 0.14], 0.014, 0.024, WALNUT, 8);
  });
  d.at(-0.36, 0, -2.62, Math.PI / 2, () => throwOver(d, m, [[0.215, 0.2], [0.22, 0.4], [0.18, 0.495], [0, 0.508], [-0.18, 0.495], [-0.22, 0.4], [-0.215, 0.24]], 0.44, throwTint));
}
function bedside(p, m, d, lamp, side, seed) {
  p.box(m.wood, 0, 0.36, 0.24, 0.5, 0.4, 0.4, '#9c7048', { r: 0.01 });
  p.box(m.wood, 0, 0.575, 0.24, 0.54, 0.028, 0.44, '#a87b50', { r: 0.008 });
  p.box(m.wood, 0, 0.46, 0.445, 0.45, 0.15, 0.016, '#a87b50', { r: 0.006 });
  p.box(m.matte, 0, 0.27, 0.442, 0.43, 0.17, 0.004, '#4a3220');
  p.ball(m.metal, 0, 0.46, 0.468, 0.014, BRASS, [1, 1, 1], 8);
  for (const sx of [-1, 1]) for (const z of [0.07, 0.41]) p.rod(m.wood, [sx * 0.21, 0, z], [sx * 0.2, 0.17, z], 0.012, 0.018, '#8d6440', 7);
  d.at(-side * 0.06, 0.589, -0.18, 0, () => tableLamp(d, m, lamp, 1.1));
  d.at(side * 0.13, 0.589, -0.33, 0, () => { stack(d, m, 0, 0, 0, 2, seed, 0.18, ART.covers[seed % 4]); });
  stack(d, m, 0, 0.19, 0.3, 3, seed + 5, 0.26);
  if (side > 0) glass(d, m, -0.16, 0.589, 0.36, 0, '#d6ece6');
}
function wardrobe(p, m, d, tint) {
  const a = 3.64, h = 2.62, z = 0.6, n = 5, w = (a - 0.06) / n, wood = board(m, tint);
  p.box(wood, 0, h / 2, z / 2, a, h, z, tint);
  p.box(wood, 0, 0.06, z / 2 + 0.012, a + 0.02, 0.12, z + 0.024, tint, { r: 0.008 });
  for (const [y, out, t] of [[h + 0.02, 0.02, 0.05], [h + 0.06, 0.05, 0.04], [h + 0.09, 0.08, 0.03]]) p.box(wood, 0, y, z / 2 + out / 2, a + out, t, z + out, tint);
  const dark = new THREE.Color(tint).multiplyScalar(0.8), light = new THREE.Color(tint).multiplyScalar(1.03);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w, side = i % 2 ? -1 : 1;
    p.box(wood, x + w / 2, h / 2 + 0.05, z + 0.002, 0.008, h - 0.18, 0.006, new THREE.Color(tint).multiplyScalar(0.45));
    p.box(wood, x, h / 2 + 0.05, z + 0.012, w - 0.014, h - 0.18, 0.024, tint, { r: 0.006 });
    for (const [y, q] of [[0.72, 0.96], [1.86, 1.12]]) {
      p.box(wood, x, y, z + 0.026, w - 0.18, q, 0.004, dark);
      frame(p, wood, x, y, z + 0.03, w - 0.16, q + 0.02, 0.02, 0.018, light);
      p.box(wood, x, y, z + 0.03, w - 0.27, q - 0.09, 0.012, light, { r: 0.005 });
    }
    d.turned(m.metal, x + side * (w / 2 - 0.045), 1.22, z + 0.05, [[0, -0.02], [0.014, -0.01], [0.016, 0], [0.014, 0.01], [0, 0.02]], BRASS, 10);
    d.rod(m.metal, [x + side * (w / 2 - 0.045), 1.22, z + 0.02], [x + side * (w / 2 - 0.045), 1.22, z + 0.05], 0.006, 0.006, BRASS, 6);
  }
  basket(d, m, -1.1, h + 0.1, 0.3, 0.22, 0.22);
  d.box(m.matte, 0.55, h + 0.2, 0.3, 0.7, 0.2, 0.42, '#a8683f', { r: 0.03 });
  for (const x of [0.35, 0.75]) d.box(m.matte, x, h + 0.2, 0.3, 0.035, 0.206, 0.426, '#5f3f2a');
}
function dresser(p, m, a, tint, metal = BRASS) {
  const z = 0.44, wood = board(m, tint);
  p.box(wood, 0, 0.47, z / 2, a, 0.72, z - 0.02, tint);
  p.box(m.wood, 0, 0.85, z / 2 + 0.01, a + 0.06, 0.035, z + 0.04, '#a5764c', { r: 0.01 });
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]) {
    const y = 0.225 + r * 0.235;
    p.box(wood, s * a / 4, y, z, a / 2 - 0.03, 0.215, 0.022, tint, { r: 0.007 });
    for (const q of [-1, 1]) p.ball(m.metal, s * a / 4 + q * a * 0.11, y, z + 0.024, 0.014, metal, [1, 1, 1], 8);
  }
  for (const sx of [-1, 1]) for (const q of [0.05, z - 0.06]) p.rod(m.wood, [sx * (a / 2 - 0.05), 0, q], [sx * (a / 2 - 0.05), 0.12, q], 0.016, 0.026, '#8d6440', 8);
}
const westSuite = (p, m, d) => {
  const at = both(p, d);
  rug(p, m, CLOTH.bedside, -BED, 23.35, 3, 3.6);
  at(-BED, HEADBOARD - 0.01, 0, () => {
    bed(p, m, d, '#a9573a', '#b4583a', '#e2c79a');
    for (const s of [-1, 1]) p.at(s * 1.48, 0, 0, 0, () => d.at(s * 1.48, 0, 0, 0, () => bedside(p, m, d, '#e9dfc9', s, 50 + s)));
    picture(d, m, ART.cove, 0, 2.14, 1.55, 0.97, { wood: '#a9743f' });
    for (const s of [-1, 1]) d.box(m.matte, 0.52 + s * 0.075, 0.705, 1.18, 0.15, 0.014, 0.21, '#f7f0df', { turn: [0, 0, s * 0.1] });
  });
  at(-4.695, 20.06, -Math.PI / 2, () => wardrobe(p, m, d, '#e4d6bb'));
  at(-9.3, 19.385, Math.PI, () => {
    dresser(p, m, 1.62, '#7f9b90');
    mirror(d, m, 0, 1.68, 0.42, BRASS, 1.12);
    d.at(0, 0.868, -0.2, 0, () => {
      d.at(-0.58, 0, 0, 0, () => tableLamp(d, m, '#b4583a', 0.95));
      d.turned(m.metal, 0.08, 0, 0.05, [[0, 0], [0.13, 0], [0.14, 0.014], [0.13, 0.01], [0, 0.005]], BRASS, 26);
      for (const [x, h, c] of [[0.03, 0.1, '#e8b05c'], [0.12, 0.075, '#d9a2a0'], [0.09, 0.13, '#a9d6cf']]) { d.box(m.gloss, x, h / 2 + 0.006, 0.04 + (x > 0.1 ? 0.05 : 0), 0.045, h * 0.7, 0.03, c, { r: 0.006 }); d.rod(m.metal, [x, h * 0.75, 0.04], [x, h, 0.04], 0.008, 0.008, BRASS, 8); }
      vase(d, m, 0.58, 0, 0, 0.24, '#e9dfc9', 2);
      bouquet(d, m, 0.58, 0.22, 0, 1, 83, '#7f9474', ['#eebf9a', '#f6efe0']);
    });
  });
  at(-10.2, 21.2, Math.PI / 2 + 0.25, () => {
    armchair(p, m, '#7f9b90');
    toss(d, m, 0, 0.62, -0.12, 0.42, CLOTH.ikat, -0.3);
    d.at(0, 0, 0, Math.PI / 2, () => throwOver(d, m, [[0.62, 0.42], [0.5, 0.78], [0.46, 0.97], [0.56, 0.86], [0.6, 0.55]], 0.4, '#d8b46a', -0.06));
  });
  at(-10.55, 23.95, 0, () => {
    p.turned(m.wood, 0, 0, 0, [[0, 0], [0.16, 0], [0.15, 0.022], [0.028, 0.05], [0.024, 0.46], [0.2, 0.485], [0.2, 0.505], [0, 0.505]], WALNUT, 22);
    d.at(0, 0.505, 0, 0, () => { pot(d, m, 0.09, 0.15, '#2f5f86', true); bouquet(d, m, 0, 0.12, 0, 0.8, 85, '#5f8f4a', ['#f6efe0']); });
  });
  at(-10.6, 25, 0.4, () => { pot(p, m, 0.25, 0.4, '#c98a66'); strelitzia(p, m, 0.82, 86, 0.34); });
  at(-BED, 21.6, 0.2, () => crown(p, m, 2.5, 3.53, 0.46));
};
const eastSuite = (p, m, d) => {
  const at = both(p, d);
  rug(p, m, CLOTH.bedside, BED, 23.35, 3, 3.6);
  rug(p, m, CLOTH.jute, 8.15, 16.75, 3, 1.9);
  at(BED, HEADBOARD - 0.01, 0, () => {
    bed(p, m, d, '#4f7a72', '#2f6a62', '#c98d5e');
    for (const s of [-1, 1]) p.at(s * 1.48, 0, 0, 0, () => d.at(s * 1.48, 0, 0, 0, () => bedside(p, m, d, '#2f6a62', s, 56 + s)));
    for (let i = 0; i < 4; i++) picture(d, m, ART.plants[i], (i - 1.5) * 0.56, 2.1, 0.36, 0.5, { mat: 0.05, wood: '#a9743f' });
  });
  at(4.695, 20.06, Math.PI / 2, () => wardrobe(p, m, d, '#dfe0d0'));
  at(10.68, 17.65, -Math.PI / 2, () => {
    p.box(m.wood, 0, 0.75, 0, 1.4, 0.036, 0.62, '#a5764c', { r: 0.01 });
    p.box(m.wood, 0, 0.67, -0.02, 1.28, 0.12, 0.52, '#96693f');
    for (const x of [-0.42, 0, 0.42]) { p.box(m.wood, x, 0.67, 0.25, 0.4, 0.1, 0.016, '#a5764c', { r: 0.005 }); p.ball(m.metal, x, 0.67, 0.27, 0.012, BRASS, [1, 1, 1], 8); }
    for (const sx of [-1, 1]) for (const z of [-0.24, 0.2]) p.rod(m.wood, [sx * 0.6, 0, z], [sx * 0.6, 0.62, z], 0.015, 0.025, '#96693f', 8);
    d.at(0, 0.768, 0, 0, () => {
      d.at(-0.5, 0, 0.08, 0, () => tableLamp(d, m, '#c98d3a', 0.95));
      stack(d, m, 0.5, 0, -0.08, 3, 57, 0.25, ART.covers[0]);
      d.sheet(m.art, ART.paper, 0.21, 0.29, put(0, 0.003, 0.08, FLAT, 0.1));
      vase(d, m, 0.24, 0, -0.18, 0.16, PORCELAIN, 1);
      bouquet(d, m, 0.24, 0.14, -0.18, 0.75, 58, '#5f8f4a', ['#8f74b0', '#a58cc4']);
    });
  });
  at(9.98, 17.65, Math.PI / 2, () => chair(p, m, '#ad7e51'));
  at(6.95, 16.55, Math.PI / 2 - 0.3, () => { armchair(p, m, '#efe4cc', '#b98a5b'); toss(d, m, 0, 0.62, -0.12, 0.42, CLOTH.leaves, -0.3); });
  at(9.4, 16.6, -Math.PI / 2 - 0.3, () => { armchair(p, m, '#efe4cc', '#b98a5b'); toss(d, m, 0, 0.62, -0.12, 0.42, CLOTH.stripe, -0.3); });
  at(8.2, 16.8, 0, () => {
    p.turned(m.stone, 0, 0.47, 0, [[0, 0], [0.24, 0], [0.245, 0.01], [0.24, 0.025], [0, 0.025]], '#fffaf0', 28);
    p.rod(m.metal, [0, 0.02, 0], [0, 0.47, 0], 0.014, 0.014, BRASS, 8);
    p.turned(m.metal, 0, 0, 0, [[0, 0], [0.17, 0], [0.17, 0.012], [0.02, 0.03]], BRASS, 24);
    d.at(0, 0.495, 0, 0, () => {
      for (const [x, z] of [[-0.1, 0.06], [0.1, -0.05]]) d.turned(m.gloss, x, 0, z, [[0, 0], [0.055, 0.003], [0.058, 0.008], [0.028, 0.01], [0.038, 0.056], [0.034, 0.056], [0.026, 0.014], [0, 0.014]], PORCELAIN, 16);
      candle(d, m, 0.06, 0, 0.12, 0.12);
    });
  });
  at(10.6, 15.7, 0, () => { pot(p, m, 0.28, 0.42, '#e9dfc9', true); kentia(p, m, 0.92, 91); });
  at(10.6, 24.95, 0.8, () => { pot(p, m, 0.25, 0.4, '#2f6a62', true); tree(p, m, {...OLIVE, leaves: 260, h: 1.9, r: 0.5, seed: 92, base: 0.36 }); });
  at(BED, 21.6, 0, () => woven(p, m, 2.35, 3.53, 0.42));
  d.at(5.885, 0, 16.7, Math.PI / 2, () => { picture(d, m, ART.shapes, 0, 1.7, 0.7, 1.09, { mat: 0.08, wood: OAK }); });
};
const bath = (p, m, d) => {
  const at = both(p, d);
  p.add(m.tile, tilePatch(4, 5, 0.2, () => [TILE.octagon, 0]).rotateX(FLAT).translate(-5.86, 0.016, -18.2));
  at(-8.56, 16.41, 0, () => {
    const oval = (prof, mat, tint) => {
      const g = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 48);
      p.add(mat, g.scale(2.08, 1, 1).translate(0, 0.016, 0), tint);
    };
    oval([[0, 0], [0.34, 0], [0.36, 0.05], [0.42, 0.22], [0.468, 0.52], [0.482, 0.585]], m.gloss, '#2c5a50');
    oval([[0.478, 0.585], [0.488, 0.6], [0.48, 0.617], [0.45, 0.615], [0.436, 0.59], [0.4, 0.34], [0.33, 0.14], [0, 0.11]], m.gloss, '#fdfaf2');
    oval([[0.405, 0.4], [0, 0.4]], m.gloss, '#b9dcd6');
    d.box(m.wood, -0.18, 0.645, 0, 0.17, 0.022, 1.02, '#a5764c', { r: 0.008 });
    candle(d, m, -0.18, 0.656, 0.2, 0.13);
    d.at(-0.18, 0.656, 0.06, Math.PI / 2, () => stack(d, m, 0, 0, 0, 1, 71, 0.2, ART.covers[2]));
    d.ball(m.matte, -0.18, 0.69, -0.24, 0.045, '#e6c98a', [1.2, 0.75, 1], 10);
    d.add(m.metal, tube([[1.16, 0.016, 0], [1.16, 0.86, 0], [1.1, 0.94, 0], [0.94, 0.93, 0], [0.9, 0.84, 0]], 0.019, 20, 9), BRASS);
    d.turned(m.metal, 1.16, 0.016, 0, [[0, 0], [0.06, 0], [0.06, 0.012], [0.02, 0.03]], BRASS, 18);
    for (const s of [-1, 1]) { d.rod(m.metal, [1.16, 0.74, 0], [1.16, 0.74, s * 0.09], 0.01, 0.01, BRASS, 7); d.rod(m.metal, [1.16, 0.7, s * 0.09], [1.16, 0.78, s * 0.09], 0.009, 0.009, BRASS, 7); }
    d.at(0.52, 0, 0, Math.PI / 2, () => d.add(m.fabric, drape([[-0.54, 0.2], [-0.53, 0.5], [-0.47, 0.642], [-0.42, 0.6], [-0.4, 0.46]], 0.36, 0.005, 4), '#fffaf0', (v, n) => 0.78 + 0.25 * Math.abs(n.y) + (Math.abs(v.y - 0.27) < 0.02 ? -0.2 : 0)));
  });
  at(-9.1, 19.17, 0, () => {
    p.box(m.wood, 0, 0.52, 0.27, 2.62, 0.5, 0.5, '#8d6440');
    for (let i = 0; i < 4; i++) door(p, m, (i - 1.5) * 0.65, 0.52, 0.525, 0.64, 0.47, '#a5764c', i % 2 ? -1 : 1, 0.1);
    p.box(m.stone, 0, 0.8, 0.28, 2.7, 0.05, 0.58, '#fffaf1', { r: 0.012 });
    p.box(m.wood, 0, 0.17, 0.27, 2.56, 0.03, 0.46, '#a5764c');
    for (const x of [-1.27, 0, 1.27]) for (const z of [0.06, 0.48]) p.box(m.wood, x, 0.14, z, 0.05, 0.28, 0.05, '#8d6440');
    for (const x of [-0.7, 0.7]) {
      p.turned(m.gloss, x, 0.826, 0.31, [[0, 0], [0.12, 0], [0.19, 0.07], [0.215, 0.125], [0.205, 0.13], [0.17, 0.07], [0.1, 0.018], [0, 0.014]], '#fdfaf2', 32);
      d.turned(m.metal, x, 0.842, 0.31, [[0, 0], [0.02, 0], [0.02, 0.004], [0, 0.005]], BRASS, 12);
      d.add(m.metal, tube([[x, 0.826, 0.07], [x, 1.08, 0.07], [x, 1.13, 0.11], [x, 1.12, 0.2], [x, 1.06, 0.215]], 0.012, 16, 8), BRASS);
      for (const s of [-1, 1]) { d.rod(m.metal, [x + s * 0.1, 0.826, 0.08], [x + s * 0.1, 0.88, 0.08], 0.012, 0.012, BRASS, 8); d.box(m.metal, x + s * 0.1, 0.89, 0.09, 0.012, 0.012, 0.07, BRASS); }
      mirror(d, m, x, 1.72, 0.37, BRASS, 1.18);
    }
    for (const x of [-1.25, 0, 1.25]) {
      d.rod(m.metal, [x, 1.72, 0.01], [x, 1.72, 0.11], 0.01, 0.01, BRASS, 7);
      d.turned(m.metal, x, 1.69, 0.11, [[0, 0], [0.026, 0.006], [0.03, 0.04]], BRASS, 14);
      d.ball(m.light, x, 1.79, 0.11, 0.062, '#fff0d2', [1, 1.15, 1], 14);
    }
    for (const [x, h, c] of [[-0.12, 0.15, '#c98a66'], [0, 0.13, '#8fa47c'], [0.36, 0.14, '#e9dfc9']]) {
      d.turned(m.gloss, x, 0.826, 0.16, [[0, 0], [0.032, 0], [0.034, h * 0.7], [0.012, h * 0.8], [0.01, h], [0, h]], c, 14);
      d.rod(m.metal, [x, 0.826 + h, 0.16], [x + 0.035, 0.826 + h + 0.012, 0.18], 0.005, 0.005, BRASS, 5);
    }
    d.at(1.14, 0.826, -0.2, 0, () => { pot(d, m, 0.07, 0.11, '#2f6a62', true); trailing(d, m, 0, 0.1, 0, 72, 0.12); });
    ['#f6f0e4', '#c78a5e', '#7f9b90'].forEach((c, i) => { for (let j = 0; j < 1; j++) d.box(m.fabric, -0.92 + i * 0.44, 0.215 + j * 0.062, 0.27, 0.36, 0.06, 0.3, c, { r: 0.02 }); });
    basket(d, m, 0.85, 0.185, 0.27, 0.13, 0.08, '#c9a368', false);
  });
  at(-10.98, 17.6, Math.PI / 2, () => {
    p.box(m.gloss, 0, 0.56, 0.1, 0.42, 0.34, 0.18, '#fdfaf2', { r: 0.03 });
    p.box(m.gloss, 0, 0.745, 0.1, 0.44, 0.03, 0.2, '#fdfaf2', { r: 0.01 });
    p.add(m.gloss, new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.115, 0.12], [0.15, 0.28], [0.195, 0.385], [0.19, 0.4], [0, 0.4]].map(([a, b]) => new THREE.Vector2(a, b)), 28).scale(1, 1, 1.28).translate(0, 0.016, 0.42), '#fdfaf2');
    p.add(m.wood, new THREE.CylinderGeometry(0.2, 0.2, 0.025, 28).scale(1, 1, 1.26).translate(0, 0.43, 0.42), '#a5764c');
    d.ball(m.metal, 0, 0.768, 0.1, 0.018, BRASS, [1, 0.5, 1], 10);
  });
  at(-7, 16.4, 0.4, () => {
    p.turned(m.wood, 0, 0.42, 0, [[0, 0], [0.17, 0], [0.175, 0.012], [0.165, 0.032], [0, 0.032]], '#a5764c', 24);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; p.rod(m.wood, [Math.cos(a) * 0.17, 0.016, Math.sin(a) * 0.17], [Math.cos(a) * 0.12, 0.42, Math.sin(a) * 0.12], 0.013, 0.018, '#96693f', 7); }
    d.box(m.fabric, 0, 0.485, 0, 0.26, 0.06, 0.2, '#f6f0e4', { r: 0.02 });
    d.box(m.fabric, 0, 0.54, 0, 0.24, 0.05, 0.19, '#c78a5e', { r: 0.018 });
  });
  at(-6.25, 15.65, 0, () => { basket(p, m, 0, 0.016, 0, 0.22, 0.5); d.add(m.fabric, cushion(0.34, 0.12, 0.32, 0.05, 0.03, 2).translate(0, 0.51, 0), '#f6f0e4'); });
  at(-10.55, 15.75, 0, () => { pot(p, m, 0.24, 0.38, CLAY); strelitzia(p, m, 0.72, 73, 0.33); });
  at(-5.9, 17.1, -Math.PI / 2, () => {
    const tilt = (y) => 0.34 - y * 0.165;
    for (const s of [-1, 1]) p.rod(m.wood, [s * 0.27, 0.016, tilt(0)], [s * 0.24, 1.9, tilt(1.9)], 0.019, 0.017, '#a5764c', 8);
    for (let i = 0; i < 5; i++) p.rod(m.wood, [-0.26, 0.35 + i * 0.35, tilt(0.35 + i * 0.35)], [0.26, 0.35 + i * 0.35, tilt(0.35 + i * 0.35)], 0.013, 0.013, '#a5764c', 7);
    for (const [y, c, w] of [[1.75, '#fffaf0', 0.42], [1.05, '#c78a5e', 0.4]]) {
      const z = tilt(y);
      d.at(0, 0, 0, -Math.PI / 2, () => d.add(m.fabric, drape([[z + 0.03, y - 0.5], [z + 0.026, y - 0.1], [z, y + 0.018], [z - 0.026, y - 0.1], [z - 0.03, y - 0.36]], w, 0.004, 6), c, (v, n) => 0.8 + 0.2 * Math.abs(n.y) - (Math.abs(v.y - y + 0.42) < 0.016 ? 0.18 : 0)));
    }
  });
  at(-8.5, 17.1, 0, () => {
    p.turned(m.metal, 0, 3.5, 0, [[0, 0], [0.07, 0.01], [0.09, 0.05]], BRASS, 20);
    p.rod(m.metal, [0, 3.05, 0], [0, 3.5, 0], 0.007, 0.007, BRASS, 6);
    p.ball(m.light, 0, 2.92, 0, 0.15, '#fff0d2', [1, 1, 1], 20);
  });
};
export const ROOMS = [sala, passage, westSuite, eastSuite, bath];
