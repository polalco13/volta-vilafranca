// The furniture of the ground floor, room by room, and SOLIDS, the room it takes: [u0, u1, y0, y1, w0, w1].
import * as THREE from 'three';
import {
  armchair, basket, books, bottle, BRASS, bouquet, candle, chair, CLAY, COPPER, crown, DARK, door, floorLamp, fruit, glass, IRON, jar, kentia, lantern, OAK, OLIVE, ORANGE,
  picture, PORCELAIN, pot, rug, setting, sofa, stack, STEEL, stool, strelitzia, tableLamp, throwOver, toss, trailing, tree, vase, wallPlate, WALNUT, woven,
} from './furniture.js';
import { ART, CLOTH, TILE } from './paint.js';
import { bevel, cropped, cushion, drape, FLAT, put, tube, wallShape, seeded } from './pile.js';
import { IN, tilePatch } from './shell.js';
const SAGE = '#7c9384', LINEN = '#e2d3b8', SEAM = '#b9a27c';
export const SOLIDS = [
  [-9.68, -8.62, 0, 0.85, 20.5, 23.7], [-4.72, -3.78, 0, 0.85, 20.75, 21.65], [-4.72, -3.78, 0, 0.85, 22.6, 23.5], [-7.02, -6.18, 0, 0.42, 21.4, 22.8],
  [-6.95, -6.35, 0, 0.4, 19.75, 20.35], [-10.55, -9.85, 0, 1.8, 19.4, 20.1], [-10.25, -9.95, 0, 1.7, 24.45, 24.75],
  [-8.13, -5.13, 0, 3.9, 25.59, 26.38], [-8.45, -4.85, 0, 0.36, 25.14, 25.6], [-11.06, -8.13, 0, 3, 25.69, 26.1],
  [-6.55, -5.88, 0, 1.24, 15.85, 17.35], [-7.35, -6.95, 0, 0.5, 16.2, 17], [-10.1, -9.2, 0, 0.85, 16.2, 17.1], [-10.85, -10.25, 0, 1.6, 15.45, 16.05],
  [-10.98, -10.2, 0, 0.78, 26.6, 28.2], [-9.95, -9.45, 0, 0.9, 27.15, 27.65], [-10.95, -6.95, 0, 2.2, 29.46, 29.85],
  [-2.3, -1.6, 0, 1.4, 18.35, 19.05], [1.6, 2.3, 0, 1.4, 18.35, 19.05],
  [5.1, 8.64, 0, 0.92, 19.65, 21.91], [10.52, 11.06, 0, 0.95, 19.05, 21.05],
  [9.5, 10.4, 0, 0.85, 16.8, 17.7], [7.2, 8.1, 0, 0.85, 16.2, 17.1], [8.5, 9.1, 0, 0.55, 16.4, 17], [10.2, 10.9, 0, 1.6, 15.4, 16.1], [6, 6.7, 0, 1.5, 15.45, 16.15], [6.16, 6.54, 0, 0.6, 17.18, 18.02],
  [6.2, 9.84, 0, 0.7, 24.5, 24.98], [5.94, 10.1, 0, 0.9, 25.13, 26.51], [5.38, 11.06, 0, 0.93, 29.07, 29.85], [4.5, 5.38, 0, 1.95, 29.1, 29.85],
];
const fireplace = (p, m, d) => {
  const wall = '#fbf5ea';
  p.at(-6.63, 0, 25.59, 0, () => {
    p.add(m.wall, wallShape(-1.5, 1.5, 3.72, [{ x: 0.12, y: 0.4, w: 1.36, h: 0.84 }, { x: -1.02, y: 0.4, w: 0.46, h: 0.84 }]), wall);
    for (const s of [-1, 1]) p.at(s * 1.5, 0, 0, s * Math.PI / 2, () => p.add(m.wall, wallShape(s > 0 ? 0 : -0.79, s > 0 ? 0.79 : 0, 3.72), wall));
    p.at(0, 0, 0.79, Math.PI, () => p.add(m.wall, wallShape(-1.5, 1.5, 3.72), wall));
    const hearth = (x, a, deep, tint, glow) => {
      const near = (v) => 0.55 + glow * Math.exp(-((v.x - x) ** 2 * 3 + (v.y - 0.55) ** 2 * 5));
      p.add(m.matte, new THREE.PlaneGeometry(a, 0.84, 6, 6).translate(x, 0.82, -deep), tint, near);
      for (const s of [-1, 1]) p.add(m.matte, new THREE.PlaneGeometry(deep, 0.84, 4, 6).rotateY(-s * Math.PI / 2).translate(x + s * a / 2, 0.82, -deep / 2), tint, near);
      p.add(m.matte, new THREE.PlaneGeometry(a, deep).rotateX(Math.PI / 2).translate(x, 1.24, -deep / 2), tint, () => 0.3);
      p.add(m.matte, new THREE.PlaneGeometry(a, deep, 6, 3).rotateX(FLAT).translate(x, 0.402, -deep / 2), tint, near);
    };
    hearth(0.12, 1.36, 0.5, '#6b4433', 2.4);
    hearth(-1.02, 0.46, 0.42, '#c9ad8c', 0);
    const s = 0.136, ring = tilePatch(12, 8, s, (i, j) => (i > 0 && i < 11 && j < 7 ? null : [TILE.glazed, 0]));
    p.add(m.tile, ring.translate(0.12 - 6 * s, 0.4 - 0.112, 0.012));
    p.box(m.wall, 0, 0.16, 0.2, 3.5, 0.32, 0.44, '#f3e8d6', { r: 0.02 });
    p.box(m.stone, 0, 0.335, 0.2, 3.62, 0.05, 0.52, '#c98a66', { r: 0.015 });
    p.box(m.wood, 0.12, 1.63, 0.1, 2.5, 0.17, 0.3, '#7a5236', { r: 0.02 });
    for (const x of [-0.78, 1.02]) p.box(m.wood, x, 1.48, 0.07, 0.15, 0.16, 0.18, '#7a5236', { r: 0.03 });
  });
  d.at(-6.63, 0, 25.59, 0, () => {
    for (const [x, y, z, a] of [[-0.18, 0.49, -0.24, 0.12], [0.36, 0.49, -0.2, -0.1], [0.1, 0.6, -0.24, 0.35]]) {
      d.add(m.matte, new THREE.CylinderGeometry(0.06, 0.066, 0.62, 9, 5).rotateZ(Math.PI / 2 + a * 0.5).rotateY(a).translate(x, y, z), '#5a3a26', (v) => 0.6 + 1.6 * Math.exp(-((v.x - 0.12) ** 2) * 16) * Math.max(0, 0.62 - v.y) * 6);
    }
    for (let i = 0; i < 22; i++) d.ball(m.matte, 0.12 + Math.sin(i * 2.4) * 0.3 * Math.sqrt(i / 22), 0.42, -0.24 + Math.cos(i * 2.4) * 0.13 * Math.sqrt(i / 22), 0.03, new THREE.Color(i % 3 ? '#ff4a10' : '#7a2610').multiplyScalar(i % 3 ? 2.6 : 1.2), [1.3, 0.7, 1], 6);
    for (const [x, z, h, turn] of [[0.02, -0.24, 0.5, 0], [0.22, -0.2, 0.42, 0.5], [0.12, -0.28, 0.6, -0.4], [-0.1, -0.22, 0.32, 0.9], [0.36, -0.24, 0.3, -0.8]]) d.add(m.fire, new THREE.PlaneGeometry(h * 0.52, h).rotateY(turn).translate(x, 0.5 + h / 2, z), '#ffffff');
    for (const s of [-0.42, 0.66]) {
      d.add(m.metal, tube([[s, 0.41, -0.05], [s, 0.56, -0.07], [s, 0.6, -0.12]], 0.013, 6, 6), IRON);
      d.ball(m.metal, s, 0.63, -0.07, 0.026, BRASS);
    }
    const rnd = seeded(51);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) {
      const r = 0.05 + rnd() * 0.008, x = -1.19 + i * 0.112 + (j % 2) * 0.03, y = 0.455 + j * 0.1;
      d.add(m.matte, new THREE.CylinderGeometry(r, r, 0.3, 9).rotateX(Math.PI / 2).translate(x, y, -0.16), '#8d6a48', (v, n) => n.z > 0.5 ? 1.5 - 14 * Math.abs(Math.hypot(v.x - x, v.y - y) - r * 0.4) : 0.55);
    }
    picture(d, m, ART.cove, 0.12, 2.55, 1.84, 1.15, { wood: '#a9743f' });
    d.at(0, 1.715, 0, 0, () => {
      candle(d, m, -0.92, 0, 0.12, 0.3);
      candle(d, m, -0.79, 0, 0.09, 0.22);
      vase(d, m, 1.06, 0, 0.09, 0.27, '#2f6a62', 0);
      bouquet(d, m, 1.06, 0.24, 0.09, 0.9, 3, '#8aa07c');
      vase(d, m, 0.86, 0, 0.12, 0.15, '#d9b183', 2);
      d.add(m.wood, bevel(0.2, 0.24, 0.09, 0.03).translate(-0.45, 0.12, 0.09), WALNUT);
      d.add(m.art, cropped(new THREE.CircleGeometry(0.075, 24), ART.clock).translate(-0.45, 0.135, 0.1365));
      d.ring(m.metal, -0.45, 0.135, 0.137, 0.077, 0.006, BRASS, false, 24);
    });
    d.add(m.fabric, cushion(0.62, 0.1, 0.44, 0.04, 0.02, 4).translate(1.35, 0.41, 0.2), '#b4583a');
    toss(d, m, 1.5, 0.62, 0.1, 0.38, CLOTH.suzani, -0.25, -0.2, 0.08);
    d.at(2.12, 0, -0.45, 0, () => {
      basket(d, m, 0, 0, 0, 0.23, 0.36);
      for (const [x, z, t] of [[-0.05, 0.03, '#d8b46a'], [0.08, -0.04, '#e9ddc6']]) d.add(m.fabric, cushion(0.26, 0.2, 0.3, 0.07, 0.02, 2).rotateY(x * 5).translate(x, 0.36, z), t);
    });
    d.rod(m.metal, [-1.62, 0.36, 0.24], [-1.62, 0.95, 0.24], 0.008, 0.008, IRON, 6);
    d.turned(m.metal, -1.62, 0.36, 0.24, [[0, 0], [0.09, 0], [0.09, 0.012], [0.02, 0.03]], IRON, 16);
    for (const [x, z] of [[-1.69, 0.24], [-1.55, 0.24], [-1.62, 0.3]]) d.rod(m.metal, [x, 0.42, z], [x, 0.9, z], 0.005, 0.005, IRON, 5);
    d.ball(m.metal, -1.62, 0.97, 0.24, 0.022, BRASS);
  });
};
/** An oak bookcase of 2.8 m, cupboards below. */
const library = (p, m, d) => {
  const rnd = seeded(18), a = 2.79, z = 0.4, rows = [0.76, 1.2, 1.62, 2.04, 2.46];
  p.at(-9.585, 0, 26.09, 0, () => {
    p.box(m.wood, 0, 1.5, 0.012, a, 3, 0.024, '#9a7048');
    for (const x of [-a / 2 + 0.03, 0, a / 2 - 0.03]) p.box(m.wood, x, 1.5, z / 2, 0.055, 3, z, OAK);
    p.box(m.wood, 0, 2.98, z / 2 + 0.015, a + 0.02, 0.09, z + 0.05, OAK);
    p.box(m.wood, 0, 3.045, z / 2 + 0.03, a + 0.08, 0.035, z + 0.1, OAK, { r: 0.01 });
    p.box(m.wood, 0, 0.38, z / 2 - 0.02, a - 0.08, 0.72, z - 0.03, '#a97f54');
    for (let i = 0; i < 4; i++) door(p, m, (i - 1.5) * 0.675, 0.4, z - 0.028, 0.66, 0.6, OAK, i % 2 ? -1 : 1, 0.16);
    rows.forEach((y, i) => {
      p.box(m.wood, 0, y - 0.016, z / 2 + (i ? 0 : 0.02), a - 0.06, 0.032, z - (i ? 0.02 : -0.02), OAK);
    });
  });
  d.at(-9.585, 0, 26.09, 0, () => {
    rows.forEach((y, i) => {
      const high = (rows[i + 1] ?? 2.93) - y - 0.05;
      for (const s of [-1, 1]) {
        const a0 = s < 0 ? -1.34 : 0.05, b0 = s < 0 ? -0.05 : 1.34, gap = (i + (s > 0 ? 1 : 0)) % 3;
        if (gap === 0) {
          const x = books(d, m, a0, a0 + 0.62, y, 0.31, high, rnd);
          vase(d, m, x + 0.2, y, 0.2, 0.26, ['#2f6a62', '#e9dfc9', '#b4583a'][i % 3], i % 3);
          stack(d, m, x + 0.5, y, 0.2, 3, i + 2, 0.24);
        } else if (gap === 1) books(d, m, a0, b0, y, 0.31, high, rnd);
        else {
          d.at(a0 + 0.2, y, -0.17, 0.12, () => { picture(d, m, i % 2 ? ART.beach : ART.cat, 0, 0.16, 0.2, 0.25, { wood: DARK }); });
          books(d, m, a0 + 0.42, b0 - 0.3, y, 0.31, high, rnd);
          if (i > 2) { vase(d, m, b0 - 0.14, y, 0.2, 0.13, '#e9dfc9', 2); trailing(d, m, b0 - 0.14, y + 0.12, 0.2, i, 0.62); } else d.ball(m.gloss, b0 - 0.13, y + 0.09, 0.2, 0.085, '#c98d3a', [1, 1, 1], 16);
        }
      }
    });
    basket(d, m, -0.7, 3.065, 0.2, 0.17, 0.2);
    vase(d, m, 0.65, 3.065, 0.2, 0.32, '#c98a66', 2);
    vase(d, m, 0.95, 3.065, 0.22, 0.2, '#e9dfc9', 1);
  });
};
const lounge = (p, m, d) => {
  const at = (u, w, yaw, f) => p.at(u, 0, w, yaw, () => d.at(u, 0, w, yaw, f));
  at(-9.15, 22.1, Math.PI / 2, () => sofa(p, m, d, {
    long: 3.1, seats: 3, tint: LINEN, edge: SEAM, blanket: '#4f7a72',
    cushions: [[-1.12, 0.5, '#2f6a62', 0.06], [-0.84, 0.42, CLOTH.stripe, -0.1], [0.9, 0.42, CLOTH.leaves, 0.12], [1.16, 0.5, CLOTH.suzani, -0.05]],
  }));
  at(-4.25, 21.2, -Math.PI / 2 - 0.22, () => { armchair(p, m, '#b9643f'); toss(d, m, 0, 0.62, -0.12, 0.4, CLOTH.ikat, -0.3); });
  at(-4.25, 23.05, -Math.PI / 2 + 0.22, () => {
    armchair(p, m, '#b9643f');
    d.at(0, 0, 0, Math.PI / 2, () => throwOver(d, m, [[0.62, 0.46], [0.5, 0.78], [0.46, 0.97], [0.56, 0.86], [0.6, 0.5]], 0.42, '#e6d7ba', 0.04));
  });
  at(-6.6, 22.1, Math.PI / 2, () => {
    for (let i = 0; i < 4; i++) p.box(m.wood, 0, 0.385, (i - 1.5) * 0.188, 1.36, 0.05, 0.184, ['#a87b50', '#9c7048', '#ad8055', '#a0744b'][i], { r: 0.008 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(m.wood, sx * 0.6, 0.185, sz * 0.3, 0.075, 0.37, 0.075, '#8f6642');
    p.box(m.wood, 0, 0.12, 0, 1.2, 0.03, 0.62, '#96693f');
    d.at(0, 0.41, 0, 0, () => {
      stack(d, m, -0.42, 0, 0.1, 3, 5, 0.3, ART.covers[1]);
      candle(d, m, -0.12, 0, -0.18, 0.2);
      candle(d, m, -0.02, 0, -0.12, 0.13);
      d.turned(m.wood, 0.34, 0, 0.04, [[0, 0], [0.2, 0], [0.215, 0.03], [0.2, 0.03], [0.19, 0.012], [0, 0.012]], '#7d5438', 32);
      vase(d, m, 0.42, 0.012, 0, 0.2, '#e9dfc9', 2);
      bouquet(d, m, 0.42, 0.18, 0, 1.15, 8, '#4c7a3a', ['#f6efe0', '#f3e2c8', '#eebf9a']);
      d.turned(m.gloss, 0.25, 0.012, 0.09, [[0, 0], [0.055, 0.003], [0.058, 0.008], [0.028, 0.01], [0.038, 0.056], [0.034, 0.056], [0.026, 0.014], [0, 0.014]], PORCELAIN, 18);
      d.box(m.matte, -0.36, 0.004, -0.22, 0.21, 0.007, 0.29, '#efe8d8', { turn: [0, 0.5, 0] });
      d.sheet(m.art, ART.paper, 0.21, 0.29, put(-0.36, 0.0085, -0.22, FLAT, 0.5));
    });
    d.at(-0.2, 0.135, 0, 0, () => { stack(d, m, -0.1, 0, 0, 4, 12, 0.32); basket(d, m, 0.42, 0, 0, 0.17, 0.15, '#c9a368', false); });
  });
  at(-6.65, 20.05, 0.3, () => {
    p.turned(m.matte, 0, 0.01, 0, [[0, 0], [0.22, 0], [0.31, 0.08], [0.33, 0.19], [0.29, 0.31], [0.12, 0.365], [0, 0.37]], '#a8683f', 32, (v) => 0.76 + 0.26 * Math.abs(Math.sin(Math.atan2(v.z, v.x) * 6)));
  });
  at(-10.2, 19.75, 0, () => { pot(p, m, 0.33, 0.5); tree(p, m, {...OLIVE, h: 2.75, r: 0.82, seed: 71, base: 0.44 }); });
  at(-10.1, 24.6, 0, () => floorLamp(p, m));
  at(-6.6, 22.1, 0.2, () => crown(p, m, 2.62, 3.72, 0.62));
  at(-9.25, 24.15, 0, () => {
    p.turned(m.wood, 0, 0, 0, [[0, 0], [0.2, 0], [0.19, 0.025], [0.035, 0.06], [0.028, 0.5], [0.23, 0.53], [0.235, 0.555], [0, 0.555]], WALNUT, 24);
    d.at(0, 0.555, 0, 0, () => { stack(d, m, 0.02, 0, 0, 2, 4, 0.22, ART.covers[3]); });
  });
};
/** The west wing: an upright piano, a chair to read in, a palm. */
const music = (p, m, d) => {
  const at = (u, w, yaw, f) => p.at(u, 0, w, yaw, () => d.at(u, 0, w, yaw, f));
  rug(p, m, CLOTH.bedside, -8.5, 16.7, 1.9, 2.4, Math.PI / 2);
  at(-6.2, 16.6, -Math.PI / 2, () => {
    const ink = '#6a4630';
    p.box(m.wood, 0, 0.62, -0.12, 1.46, 1.2, 0.36, ink, { r: 0.012 });
    p.box(m.wood, 0, 1.225, -0.11, 1.52, 0.03, 0.42, ink, { r: 0.008 });
    p.box(m.wood, 0, 0.66, 0.16, 1.46, 0.09, 0.34, ink, { r: 0.012 });
    for (const s of [-1, 1]) {
      p.box(m.wood, s * 0.7, 0.74, 0.16, 0.06, 0.1, 0.34, ink, { r: 0.01 });
      p.turned(m.wood, s * 0.66, 0.04, 0.26, [[0, 0], [0.035, 0], [0.028, 0.1], [0.045, 0.3], [0.03, 0.5], [0.045, 0.57]], ink, 12);
      p.box(m.wood, s * 0.66, 0.03, 0.1, 0.09, 0.06, 0.5, ink);
      d.box(m.wood, s * 0.38, 0.99, 0.064, 0.52, 0.28, 0.012, '#7c543a', { r: 0.005 });
      d.at(s * 0.52, 1.0, -0.085, 0, () => { d.rod(m.metal, [0, 0, 0], [0, 0.03, 0.06], 0.006, 0.006, BRASS, 6); candle(d, m, 0, 0.02, 0.07, 0.15); });
    }
    p.box(m.gloss, 0, 0.712, 0.22, 1.3, 0.018, 0.17, '#fbf6ea');
    for (let i = 0; i < 52; i++) {
      d.box(m.matte, -0.65 + (i + 1) * 0.025, 0.7215, 0.22, 0.0015, 0.001, 0.17, '#5a5148');
      if ([0, 1, 3, 4, 5].includes(i % 7)) d.box(m.gloss, -0.65 + (i + 1) * 0.025, 0.727, 0.185, 0.013, 0.013, 0.1, '#1a1715');
    }
    d.box(m.wood, 0, 0.83, 0.08, 0.6, 0.02, 0.05, ink);
    for (const s of [-1, 1]) d.sheet(m.art, ART.music, 0.2, 0.275, put(s * 0.105, 0.985, 0.1, -0.16, s * 0.06));
    d.at(0, 1.24, 0.1, 0, () => {
      stack(d, m, -0.45, 0, 0, 3, 9, 0.27, ART.covers[0]);
      vase(d, m, 0.5, 0, 0, 0.24, '#b4583a', 1);
      bouquet(d, m, 0.5, 0.22, 0, 0.95, 14, '#8fa47c');
      d.box(m.wood, 0.12, 0.09, 0, 0.09, 0.18, 0.09, WALNUT, { r: 0.012 });
    });
  });
  at(-7.15, 16.6, Math.PI / 2, () => {
    p.add(m.fabric, cushion(0.72, 0.1, 0.36, 0.035, 0.018, 6).translate(0, 0.47, 0), '#2f6a62');
    p.box(m.wood, 0, 0.39, 0, 0.7, 0.07, 0.34, '#6a4630');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.rod(m.wood, [sx * 0.31, 0, sz * 0.14], [sx * 0.31, 0.37, sz * 0.14], 0.014, 0.022, '#6a4630', 8);
  });
  at(-9.65, 16.65, Math.PI / 2 - 0.35, () => { armchair(p, m, '#6f8f82'); toss(d, m, 0, 0.62, -0.12, 0.42, CLOTH.leaves, -0.3); });
  at(-10.55, 15.75, 0, () => { pot(p, m, 0.28, 0.42, '#e9dfc9', true); kentia(p, m, 0.95, 23); });
  at(-7.4, 15.65, 0.4, () => {
    p.rod(m.metal, [0, 0, -0.12], [0, 0.62, -0.09], 0.011, 0.011, IRON, 6);
    for (const s of [-1, 1]) p.rod(m.metal, [0, 0.16, -0.1], [s * 0.17, 0, 0.12], 0.009, 0.009, IRON, 6);
    d.at(0, 0.16, 0, 0, () => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.bezierCurveTo(0.24, 0, 0.21, 0.24, 0.12, 0.27);
      s.bezierCurveTo(0.19, 0.33, 0.16, 0.48, 0, 0.48);
      s.bezierCurveTo(-0.16, 0.48, -0.19, 0.33, -0.12, 0.27);
      s.bezierCurveTo(-0.21, 0.24, -0.24, 0, 0, 0);
      const tilt = (g) => g.rotateX(-0.14).translate(0, 0, -0.02);
      d.add(m.wood, tilt(new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false, curveSegments: 10 })), '#c98a4c');
      d.add(m.matte, tilt(new THREE.CircleGeometry(0.048, 20).translate(0, 0.29, 0.092)), '#1d140e');
      d.add(m.wood, tilt(new THREE.BoxGeometry(0.052, 0.46, 0.022).translate(0, 0.66, 0.09)), DARK);
      d.add(m.wood, tilt(new THREE.BoxGeometry(0.075, 0.15, 0.018).translate(0, 0.95, 0.08)), '#8a5f3e');
      d.add(m.wood, tilt(new THREE.BoxGeometry(0.16, 0.022, 0.012).translate(0, 0.12, 0.095)), DARK);
    });
  });
};
/** A place to work behind the chimney. */
const study = (p, m, d) => {
  const at = (u, w, yaw, f) => p.at(u, 0, w, yaw, () => d.at(u, 0, w, yaw, f));
  rug(p, m, CLOTH.jute, -8.9, 27.9, 2.7, 2);
  at(-10.6, 27.4, Math.PI / 2, () => {
    p.box(m.wood, 0, 0.75, 0, 1.6, 0.04, 0.72, '#a5764c', { r: 0.01 });
    for (const s of [-1, 1]) {
      p.box(m.wood, s * 0.58, 0.6, -0.02, 0.36, 0.26, 0.6, '#96693f');
      door(p, m, s * 0.58, 0.6, 0.28, 0.34, 0.22, '#a5764c', 0);
      p.ball(m.metal, s * 0.58, 0.6, 0.312, 0.014, BRASS, [1, 1, 1], 8);
      for (const z of [-0.28, 0.26]) p.rod(m.wood, [s * 0.73, 0, z], [s * 0.73, 0.5, z], 0.017, 0.026, '#96693f', 8);
    }
    d.at(0, 0.77, 0, 0, () => {
      d.at(0.58, 0, 0.12, 0, () => tableLamp(d, m, '#2f6a62', 1));
      d.box(m.metal, -0.02, 0.008, 0.02, 0.34, 0.014, 0.24, '#b9bcba', { r: 0.004 });
      d.box(m.metal, -0.02, 0.125, -0.13, 0.34, 0.23, 0.009, '#b9bcba', { turn: [-0.24, 0, 0] });
      d.box(m.gloss, -0.02, 0.125, -0.1245, 0.32, 0.205, 0.003, '#1a2624', { turn: [-0.24, 0, 0] });
      for (let r = 0; r < 4; r++) d.box(m.matte, -0.02, 0.0158, -0.045 + r * 0.03, 0.29, 0.001, 0.022, '#3a3d3b');
      stack(d, m, -0.58, 0, -0.1, 4, 21, 0.27, ART.covers[2]);
      d.sheet(m.art, ART.paper, 0.21, 0.29, put(-0.42, 0.003, 0.16, FLAT, 0.3));
      d.turned(m.gloss, 0.28, 0, -0.12, [[0, 0], [0.034, 0], [0.038, 0.09], [0.034, 0.09], [0.03, 0.01]], '#c98a66', 16);
      for (let i = 0; i < 5; i++) d.rod(m.wood, [0.28 + Math.cos(i) * 0.012, 0.01, -0.12 + Math.sin(i) * 0.012], [0.28 + Math.cos(i * 2) * 0.03, 0.17, -0.12 + Math.sin(i * 2) * 0.03], 0.0035, 0.0035, ['#d6a24a', '#b4583a', '#2f6a62'][i % 3], 5);
    });
  });
  at(-9.7, 27.4, -Math.PI / 2, () => { chair(p, m, WALNUT); d.add(m.fabric, cushion(0.4, 0.05, 0.38, 0.022, 0.01, 3).translate(0, 0.51, 0), '#d6a24a'); });
  const rnd = seeded(63);
  at(-8.95, 29.82, 0, () => {
    const a = 3.9, z = 0.34;
    p.box(m.wood, 0, 0.9, 0.01, a, 1.8, 0.02, '#8d6440');
    for (let i = 0; i <= 4; i++) p.box(m.wood, -a / 2 + 0.02 + i * (a - 0.04) / 4, 0.9, z / 2, 0.035, 1.8, z, '#b48554');
    [0.08, 0.5, 0.92, 1.34, 1.8].forEach((y) => p.box(m.wood, 0, y, z / 2, a, 0.034, z, '#b48554'));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const x = -a / 2 + 0.05 + c * (a - 0.04) / 4, y = [0.1, 0.52, 0.94, 1.36][r];
      if ((r + c) % 3 === 1) { const e = books(d, m, x, x + 0.5, y, 0.27, 0.36, rnd); stack(d, m, e + 0.17, y, 0.17, 3, r * 4 + c, 0.22); } else if (r === 0 && c % 2 === 0) basket(d, m, x + 0.44, y, 0.17, 0.15, 0.27, '#c9a368', false);
      else books(d, m, x, x + 0.9, y, 0.27, 0.36, rnd);
    }
    d.at(0, 1.817, 0, 0, () => {
      d.turned(m.wood, -1.5, 0, 0.17, [[0, 0], [0.09, 0], [0.085, 0.02], [0.012, 0.04], [0.012, 0.06]], WALNUT, 18);
      d.ball(m.gloss, -1.5, 0.21, 0.17, 0.135, '#6f9ba0', [1, 1, 1], 20);
      d.ring(m.metal, -1.5, 0.21, 0.17, 0.15, 0.005, BRASS, false, 30);
      vase(d, m, 1.55, 0, 0.17, 0.3, '#d8a46a', 0);
      stack(d, m, 1.15, 0, 0.17, 3, 33, 0.26);
      vase(d, m, -0.9, 0, 0.18, 0.14, '#e9dfc9', 2);
      trailing(d, m, -0.9, 0.13, 0.18, 5, 0.6);
    });
    picture(d, m, ART.hills, 0.12, 2.62, 1.12, 0.7, { mat: 0.07, wood: OAK });
    picture(d, m, ART.beach, -1.3, 2.72, 0.32, 0.4, { mat: 0.06, wood: DARK });
    picture(d, m, ART.shapes, 1.45, 2.7, 0.36, 0.56, { mat: 0.05, wood: DARK });
  });
  d.at(-6.63, 0, 26.385, Math.PI, () => { for (let i = 0; i < 4; i++) picture(d, m, ART.plants[i], (i - 1.5) * 0.66, 1.75, 0.4, 0.55, { mat: 0.055, wood: '#7a5236' }); });
};
const hall = (p, m, d) => {
  const at = (u, w, yaw, f) => p.at(u, 0, w, yaw, () => d.at(u, 0, w, yaw, f));
  at(-1.95, 18.7, 0, () => { pot(p, m, 0.33, 0.52, '#c98a66'); tree(p, m, {...ORANGE, h: 2.35, r: 0.62, seed: 12, base: 0.46 }); });
  at(1.95, 18.7, 0.8, () => { pot(p, m, 0.33, 0.52, '#c98a66'); tree(p, m, {...ORANGE, h: 2.25, r: 0.6, seed: 19, base: 0.46 }); });
  at(0, 20.6, 0, () => lantern(p, m, 2.75, 3.72, 1.25));
  p.at(0, 0, 27.35, 0, () => d.at(0, 0, 27.35, 0, () => {
    for (let j = 0; j < 3; j++) {
      const y = 0.36 + j * 0.38, half = [0.8, 0.8, 0.78][j];
      p.box(m.wood, 2.75, y, -0.45, 2 * half, 0.03, 0.6, '#8f6642');
      for (let i = 0; i < 9; i++) {
        const x = 2.75 + (i - 4) * 0.165;
        if ((i * 7 + j) % 11 === 3) continue;
        d.add(m.gloss, new THREE.LatheGeometry([[0, 0], [0.037, 0], [0.038, 0.19], [0.015, 0.235], [0.014, 0.3], [0, 0.31]].map(([a, b]) => new THREE.Vector2(a, b)), 12).rotateX(Math.PI / 2).translate(x, y + 0.055, -0.44), ['#2f4028', '#3d2a20', '#284034'][(i + j) % 3]);
      }
    }
    for (const x of [2.2, 2.75, 3.3]) p.box(m.wood, x, 0.58, -0.45, 0.03, 1.12, 0.58, '#8f6642');
    basket(d, m, 2.35, 1.135, -0.4, 0.2, 0.2);
    for (let i = 0; i < 3; i++) bottle(d, m, 2.85 + i * 0.13, 1.135, -0.42, ['#2f4028', '#5a2a22', '#2f4028'][i]);
    const rnd = seeded(7);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 9 - (j > 4 ? 2 : 0); i++) {
      const r = 0.055 + rnd() * 0.01, x = 0.06 + i * 0.122 + (j % 2) * 0.05, y = 0.07 + j * 0.11;
      d.add(m.matte, new THREE.CylinderGeometry(r, r, 0.4, 8).rotateX(Math.PI / 2).translate(x, y, -0.32), '#93704c', (v, n) => n.z > 0.5 ? 1.45 - 12 * Math.abs(Math.hypot(v.x - x, v.y - y) - r * 0.4) : 0.5);
    }
  }));
  at(-1.85, 27.08, 0, () => {
    p.box(m.wood, 0, 0.44, 0, 1.6, 0.045, 0.36, '#a5764c', { r: 0.01 });
    for (const s of [-1, 1]) { p.box(m.wood, s * 0.68, 0.21, 0, 0.05, 0.42, 0.32, '#96693f'); }
    p.box(m.wood, 0, 0.2, 0, 1.32, 0.05, 0.05, '#96693f');
    toss(d, m, -0.55, 0.66, -0.02, 0.4, CLOTH.ikat, -0.28, 0.1, 0.05);
    d.turned(m.matte, 0.42, 0.463, 0.02, [[0.19, 0.004], [0.2, 0.012], [0.1, 0.014], [0.092, 0.09], [0.06, 0.105], [0, 0.1]], '#dcbd80', 28);
    d.ring(m.fabric, 0.42, 0.486, 0.02, 0.097, 0.011, '#2f6a62');
  });
};
const dining = (p, m, d) => {
  const at = (u, w, yaw, f) => p.at(u, 0, w, yaw, () => d.at(u, 0, w, yaw, f));
  at(6.87, 20.78, 0, () => {
    for (let i = 0; i < 5; i++) p.box(m.wood, 0, 0.745, (i - 2) * 0.208, 3.3, 0.05, 0.205, ['#b98a5b', '#ad7e51', '#bd8f60', '#b18355', '#b88a5a'][i], { r: 0.008 });
    for (const s of [-1, 1]) {
      p.box(m.wood, s * 1.62, 0.745, 0, 0.1, 0.055, 1.05, '#a97a4d', { r: 0.01 });
      for (const q of [-1, 1]) p.rod(m.wood, [s * 1.2, 0, q * 0.36], [s * 1.2, 0.72, q * 0.16], 0.042, 0.042, '#96693f', 4);
      p.box(m.wood, s * 1.2, 0.68, 0, 0.09, 0.08, 0.86, '#96693f');
      p.box(m.wood, s * 1.2, 0.09, 0, 0.08, 0.07, 0.86, '#96693f', { r: 0.015 });
    }
    p.box(m.wood, 0, 0.3, 0, 2.4, 0.09, 0.05, '#96693f');
    const inks = ['#2f5f86', '#c98d3a', '#5f8f6a', '#b4583a'];
    [-1.2, -0.4, 0.4, 1.2].forEach((x, i) => {
      for (const s of [-1, 1]) {
        p.at(x, 0, -s * 0.84, s > 0 ? Math.PI : 0, () => { chair(p, m, i % 2 ? '#b98a5b' : '#ad7e51'); });
        d.at(x, 0, -s * 0.33, s > 0 ? 0 : Math.PI, () => setting(d, m, 0.77, inks[(i + (s > 0 ? 0 : 2)) % 4]));
      }
    });
    d.add(m.print, cropped(drape([[-1.72, 0.56], [-1.68, 0.76], [-1.6, 0.776], [0, 0.775], [1.6, 0.776], [1.68, 0.76], [1.72, 0.56]], 0.3, 0.0005, 1, 2), CLOTH.spread), '#ffffff');
    d.at(0, 0.777, 0, 0, () => {
      vase(d, m, 0, 0, 0, 0.23, PORCELAIN, 2);
      bouquet(d, m, 0, 0.2, 0, 1.35, 31, '#4c7a3a', ['#f6efe0', '#ee9a4c', '#f3dcae', '#e8b05c']);
      fruit(d, m, -0.62, 0, 0, 0.17, '#2f6a62');
      for (const [x, h] of [[-0.3, 0.27], [0.3, 0.27], [0.95, 0.2]]) candle(d, m, x, 0, 0.02, h);
      d.box(m.wood, 0.64, 0.01, 0, 0.36, 0.02, 0.2, '#8f6642', { r: 0.006 });
      d.add(m.matte, new THREE.SphereGeometry(0.085, 14, 10).scale(1.55, 0.72, 0.86).translate(0.62, 0.07, 0), '#c98a4a', (v, n) => 0.82 + 0.3 * n.y + (Math.sin(v.x * 95) > 0.6 ? 0.35 : 0));
      bottle(d, m, 1.16, 0, -0.06, '#4a1c22');
      glass(d, m, -1.02, 0, 0.04, 0, '#cfe6e0');
      d.turned(m.glass, -1.16, 0, 0, [[0, 0], [0.055, 0], [0.066, 0.1], [0.045, 0.19], [0.052, 0.22]], '#d6ece6', 18);
      d.turned(m.glass, -1.16, 0, 0, [[0, 0.01], [0.052, 0.01], [0.062, 0.1], [0, 0.13]], '#f0b75a', 16);
    });
  });
  for (const u of [6, 7.74]) p.at(u, 0, 20.78, 0, () => woven(p, m, 2.02, 3.72, 0.36));
  at(11.0, 20.05, -Math.PI / 2, () => {
    p.box(m.matte, 0, 0.49, 0.24, 1.9, 0.78, 0.44, '#7e9a90');
    p.box(m.wood, 0, 0.9, 0.245, 1.98, 0.045, 0.5, '#a5764c', { r: 0.012 });
    for (let i = 0; i < 4; i++) {
      door(p, m, (i - 1.5) * 0.465, 0.41, 0.46, 0.455, 0.56, '#7e9a90', i % 2 ? -1 : 1, 0.12);
      p.box(m.matte, (i - 1.5) * 0.465, 0.79, 0.466, 0.44, 0.15, 0.018, '#7e9a90', { r: 0.006 });
      p.ball(m.metal, (i - 1.5) * 0.465, 0.79, 0.49, 0.015, BRASS, [1, 1, 1], 8);
    }
    for (const sx of [-1, 1]) for (const z of [0.07, 0.41]) p.rod(m.wood, [sx * 0.88, 0, z], [sx * 0.88, 0.11, z], 0.02, 0.028, '#7e9a90', 8);
    d.at(0, 0.923, -0.24, 0, () => {
      d.at(-0.72, 0, 0, 0, () => tableLamp(d, m, '#e9dfc9', 1.12));
      for (let i = 0; i < 4; i++) d.turned(m.gloss, -0.26, i * 0.011, 0.02, [[0, 0], [0.07, 0], [0.115, 0.014], [0.112, 0.018], [0.07, 0.006], [0, 0.006]], i === 3 ? '#8fb0b6' : PORCELAIN, 24);
      d.turned(m.gloss, -0.26, 0.05, 0.02, [[0, 0], [0.05, 0], [0.095, 0.06], [0.09, 0.06], [0.04, 0.01], [0, 0.01]], '#2f5f86', 22);
      vase(d, m, 0.16, 0, -0.02, 0.33, '#c98d3a', 1);
      vase(d, m, 0.34, 0, 0.06, 0.18, '#2f7a55', 2);
      d.turned(m.metal, 0.72, 0, 0.02, [[0, 0], [0.18, 0], [0.19, 0.016], [0.178, 0.012], [0, 0.006]], BRASS, 28);
      bottle(d, m, 0.66, 0.008, -0.03, '#b0733a', false);
      bottle(d, m, 0.76, 0.008, -0.05, '#2f4028');
      for (const [x, z] of [[0.62, 0.08], [0.71, 0.1], [0.8, 0.06]]) glass(d, m, x, 0.008, z, 0);
    });
    const spots = [[0, 1.95, 0.19], [-0.42, 2.12, 0.14], [0.42, 2.1, 0.15], [-0.36, 1.72, 0.13], [0.38, 1.7, 0.12], [0, 2.36, 0.14], [-0.74, 1.88, 0.12], [0.76, 1.87, 0.13], [0, 1.56, 0.11]];
    spots.forEach(([x, y, r], i) => wallPlate(d, m, i, x, y, r));
  });
  d.at(5.885, 0, 16.7, Math.PI / 2, () => {
    picture(d, m, ART.patio, -0.62, 1.8, 0.72, 0.9, { wood: '#a9743f' });
    picture(d, m, ART.still, 0.5, 1.8, 0.72, 0.9, { wood: '#a9743f' });
  });
};
/** The east wing: a winter garden with an unfinished game of chess. */
const conservatory = (p, m, d) => {
  const at = (u, w, yaw, f) => p.at(u, 0, w, yaw, () => d.at(u, 0, w, yaw, f));
  rug(p, m, CLOTH.jute, 8.7, 16.8, 3.1, 1.9, 0.0);
  at(9.95, 17.2, -Math.PI / 2 - 0.5, () => { armchair(p, m, '#ece0c8', '#c79a5e'); toss(d, m, 0, 0.62, -0.12, 0.42, CLOTH.leaves, -0.3); });
  at(7.65, 16.65, Math.PI / 2 - 0.25, () => { armchair(p, m, '#ece0c8', '#c79a5e'); toss(d, m, 0, 0.62, -0.12, 0.42, CLOTH.ikat, -0.3); });
  at(8.8, 16.7, 0.3, () => {
    p.turned(m.wood, 0, 0, 0, [[0, 0], [0.2, 0], [0.18, 0.03], [0.04, 0.07], [0.034, 0.44], [0.1, 0.5], [0.3, 0.505], [0.3, 0.53], [0, 0.53]], '#a5764c', 28);
    d.at(0, 0.53, 0, 0, () => {
      d.box(m.wood, 0, 0.012, 0, 0.36, 0.024, 0.36, DARK, { r: 0.005 });
      d.sheet(m.art, ART.chess, 0.33, 0.33, put(0, 0.0248, 0, FLAT));
      const rnd = seeded(20);
      for (let i = 0; i < 17; i++) {
        const c = Math.floor(rnd() * 8), r = i < 9 ? Math.floor(rnd() * 3.4) : 7 - Math.floor(rnd() * 3.4), h = 0.03 + (i % 4) * 0.009;
        d.turned(m.gloss, (c - 3.5) * 0.0412, 0.025, (r - 3.5) * 0.0412, [[0, 0], [0.013, 0], [0.012, 0.006], [0.005, h * 0.55], [0.009, h * 0.75], [0, h]], i < 9 ? '#efe0bd' : '#3a2418', 9);
      }
    });
  });
  at(10.55, 15.75, 0, () => { pot(p, m, 0.32, 0.46, '#2f6a62', true); kentia(p, m, 1.12, 51, 0.4, 11); });
  at(6.35, 15.8, 0, () => { pot(p, m, 0.31, 0.46); strelitzia(p, m, 1.08, 45, 0.4); });
  at(6.35, 17.6, 0, () => {
    p.box(m.wood, 0, 0.4, 0, 0.34, 0.035, 0.8, '#a5764c', { r: 0.008 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.rod(m.wood, [sx * 0.13, 0, sz * 0.33], [sx * 0.12, 0.39, sz * 0.31], 0.014, 0.018, '#96693f', 6);
    d.at(0, 0.418, -0.24, 0, () => { pot(d, m, 0.1, 0.16); trailing(d, m, 0, 0.14, 0, 41, 0.4); });
    d.at(0, 0.418, 0.02, 0, () => { pot(d, m, 0.085, 0.14, '#e9dfc9', true); bouquet(d, m, 0, 0.1, 0, 0.72, 44, '#7f9474', ['#8f74b0', '#a58cc4']); });
    d.at(0, 0.418, 0.27, 0, () => { pot(d, m, 0.09, 0.15, '#2f5f86', true); bouquet(d, m, 0, 0.12, 0, 0.8, 47, '#4c7a3a', ['#c7432e', '#d9563a']); });
  });
  at(10.75, 17.95, 0, () => { pot(p, m, 0.18, 0.28, '#e9dfc9', true); strelitzia(p, m, 0.55, 88, 0.24); });
};
const kitchen = (p, m, d) => {
  const top = '#fffaf1', z0 = 0.76, run = (x0, n, a, f) => { for (let i = 0; i < n; i++) f(x0 + (i + 0.5) * a, i); };
  p.at(8.2, 0, IN.back, 0, () => {
    p.box(m.matte, 0, 0.49, z0 / 2 - 0.02, 5.62, 0.8, z0 - 0.08, '#6c8275');
    p.box(m.matte, 0, 0.05, z0 / 2 - 0.05, 5.6, 0.1, z0 - 0.1, '#3a332c');
    run(-2.82, 2, 0.45, (x, i) => door(p, m, x, 0.5, z0 - 0.055, 0.45, 0.78, SAGE, i ? -1 : 1, 0.28));
    run(-1.0 - 0.92, 2, 0.46, (x, i) => door(p, m, x, 0.37, z0 - 0.055, 0.46, 0.52, SAGE, i ? -1 : 1, 0.16));
    for (const [x, a] of [[0.92, 0.76], [2.46, 0.72]]) for (let r = 0; r < 3; r++) {
      const h = [0.32, 0.26, 0.18][r], y = [0.27, 0.57, 0.8][r];
      p.box(m.matte, x, y, z0 - 0.045, a - 0.01, h - 0.012, 0.024, SAGE, { r: 0.006 });
      p.rod(m.metal, [x - 0.07, y + 0.02, z0 - 0.012], [x + 0.07, y + 0.02, z0 - 0.012], 0.006, 0.006, BRASS, 6);
      for (const s of [-1, 1]) p.rod(m.metal, [x + s * 0.06, y + 0.02, z0 - 0.03], [x + s * 0.06, y + 0.02, z0 - 0.012], 0.005, 0.005, BRASS, 5);
    }
    run(1.3, 2, 0.4, (x, i) => door(p, m, x, 0.5, z0 - 0.055, 0.4, 0.78, SAGE, i ? -1 : 1, 0.28));
    const slab = (a, b) => p.box(m.stone, (a + b) / 2, 0.925, z0 / 2, b - a, 0.05, z0 + 0.04, top, { r: 0.01 });
    slab(-2.84, -1.78);
    slab(-1.02, -0.38);
    slab(0.52, 2.84);
    p.box(m.stone, -1.4, 0.925, 0.07, 0.78, 0.05, 0.14, top);
    p.box(m.gloss, -1.4, 0.79, 0.45, 0.76, 0.27, 0.66, PORCELAIN, { r: 0.03 });
    p.box(m.gloss, -1.4, 0.9265, 0.44, 0.62, 0.002, 0.48, '#c9c4b8');
    p.add(m.metal, tube([[-1.4, 0.94, 0.09], [-1.4, 1.22, 0.09], [-1.4, 1.3, 0.17], [-1.4, 1.27, 0.27], [-1.4, 1.2, 0.29]], 0.014, 18, 8), BRASS);
    for (const s of [-1, 1]) { p.rod(m.metal, [-1.4 + s * 0.12, 0.95, 0.09], [-1.4 + s * 0.12, 1.02, 0.09], 0.013, 0.013, BRASS, 8); p.box(m.metal, -1.4 + s * 0.12, 1.03, 0.1, 0.014, 0.014, 0.075, BRASS); }
    p.box(m.gloss, 0.07, 0.5, 0.39, 0.89, 0.82, 0.76, '#24413c', { r: 0.012 });
    p.box(m.metal, 0.07, 0.925, 0.39, 0.9, 0.022, 0.78, '#8b8f8c');
    p.box(m.gloss, 0.07, 0.45, 0.776, 0.78, 0.46, 0.02, '#1b322e', { r: 0.01 });
    p.box(m.gloss, 0.07, 0.45, 0.788, 0.5, 0.25, 0.008, '#0c1110');
    p.rod(m.metal, [-0.28, 0.72, 0.82], [0.42, 0.72, 0.82], 0.011, 0.011, BRASS, 8);
    for (let i = 0; i < 6; i++) {
      p.add(m.metal, new THREE.CylinderGeometry(0.022, 0.024, 0.03, 12).rotateX(Math.PI / 2).translate(-0.27 + i * 0.136, 0.825, 0.785), BRASS);
      const x = -0.2 + (i % 3) * 0.27, z = i < 3 ? 0.22 : 0.54;
      p.ring(m.metal, x, 0.952, z, 0.085, 0.008, '#22211f', true, 18);
      for (const a of [0, Math.PI / 2]) p.box(m.metal, x, 0.952, z, 0.2, 0.012, 0.012, '#22211f', { turn: [0, a, 0] });
    }
    p.add(m.tile, tilePatch(37, 4, 0.152, (i, j) => [j === 3 ? TILE.wave : (i + j * 3) % 9 === 4 ? [TILE.boat, TILE.fish, TILE.lemon, TILE.bird, TILE.sprig][(i + j) % 5] : TILE.white, 0]).translate(-2.82, 0.95, 0.012));
    p.add(m.tile, tilePatch(8, 2, 0.152, () => [TILE.glazed, 0]).translate(0.07 - 4 * 0.152, 0.95 + 4 * 0.152, 0.012));
    const hood = new THREE.CylinderGeometry(0.62, 0.95, 1.6, 4, 1, true, Math.PI / 4).scale(1, 1, 0.8);
    p.add(m.wall, hood.toNonIndexed().translate(0.07, 2.88, 0.02), '#fbf5ea');
    p.box(m.wood, 0.07, 2.05, 0.32, 1.44, 0.13, 0.68, '#7a5236', { r: 0.015 });
    p.box(m.light, 0.07, 1.982, 0.36, 0.7, 0.012, 0.05);
    for (const [a, b] of [[-2.82, -0.76], [0.9, 2.82]]) {
      for (const y of [1.62, 2.04, 2.46]) {
        p.box(m.wood, (a + b) / 2, y, 0.16, b - a, 0.036, 0.3, '#9a6c44', { r: 0.006 });
        for (const x of [a + 0.2, b - 0.2]) p.box(m.metal, x, y - 0.03, 0.14, 0.02, 0.02, 0.26, BRASS);
      }
      p.box(m.light, (a + b) / 2, 1.598, 0.29, b - a - 0.1, 0.01, 0.018);
    }
    p.box(m.gloss, -3.26, 1.0, 0.36, 0.76, 1.86, 0.68, '#efe3c6', { r: 0.07 });
    p.box(m.matte, -3.26, 0.69, 0.702, 0.72, 0.012, 0.006, '#8a7f68');
    p.box(m.matte, -3.26, 0.04, 0.34, 0.7, 0.08, 0.6, '#3a332c');
    for (const [y, h] of [[1.2, 0.34], [0.52, 0.2]]) { p.rod(m.metal, [-2.96, y - h / 2, 0.74], [-2.96, y + h / 2, 0.74], 0.011, 0.011, STEEL, 8); for (const s of [-1, 1]) p.rod(m.metal, [-2.96, y + s * h * 0.42, 0.7], [-2.96, y + s * h * 0.42, 0.74], 0.008, 0.008, STEEL, 6); }
  });
  d.at(8.2, 0, IN.back, 0, () => {
    const y = 0.951;
    d.rod(m.metal, [-0.55, 1.88, 0.04], [0.7, 1.88, 0.04], 0.008, 0.008, BRASS, 6);
    for (let i = 0; i < 5; i++) {
      const x = -0.42 + i * 0.25, r = 0.07 + (i % 3) * 0.017;
      d.rod(m.metal, [x, 1.87, 0.05], [x, 1.62, 0.055], 0.006, 0.008, i % 2 ? COPPER : IRON, 6);
      d.add(m.metal, new THREE.LatheGeometry([[0, 0], [r, 0], [r * 1.06, 0.07]].map(([a, b]) => new THREE.Vector2(a, b)), 18).rotateX(Math.PI / 2).translate(x, 1.62 - r, 0.03), COPPER);
    }
    d.turned(m.metal, -0.2, 0.965, 0.54, [[0, 0], [0.12, 0], [0.13, 0.16], [0.136, 0.165], [0.05, 0.19], [0, 0.195]], COPPER, 24);
    d.ball(m.metal, -0.2, 1.17, 0.54, 0.016, BRASS);
    for (const s of [-1, 1]) d.add(m.metal, tube([[-0.2 + s * 0.128, 1.09, 0.51], [-0.2 + s * 0.17, 1.1, 0.54], [-0.2 + s * 0.128, 1.09, 0.57]], 0.007, 8, 5), BRASS);
    d.turned(m.gloss, 0.34, 0.965, 0.24, [[0, 0], [0.085, 0], [0.105, 0.05], [0.085, 0.13], [0.03, 0.155], [0, 0.16]], '#b4583a', 22);
    d.add(m.gloss, tube([[0.42, 1.03, 0.24], [0.49, 1.07, 0.24], [0.52, 1.12, 0.24]], 0.012, 8, 6), '#b4583a');
    d.add(m.wood, new THREE.TorusGeometry(0.075, 0.008, 5, 14, Math.PI).translate(0.34, 1.12, 0.24), WALNUT);
    ['#e9dcb8', '#b98a4a', '#6b3f2b'].forEach((c, i) => jar(d, m, 0.82 + i * 0.16, y, 0.16, 0.065, 0.24 - i * 0.035, c));
    for (const [x, a, h, t] of [[1.55, 0.26, 0.36, '#a5764c'], [1.7, 0.2, 0.28, '#c79a6b']]) d.box(m.wood, x, y + h / 2, 0.1 + (x - 1.55) * 0.25, a, h, 0.02, t, { r: 0.008, turn: [-0.14, 0, 0] });
    d.turned(m.gloss, 2.05, y, 0.2, [[0, 0], [0.06, 0], [0.07, 0.07], [0.062, 0.15], [0.054, 0.15], [0.05, 0.02]], '#e9dfc9', 20);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, u = 2.05 + Math.cos(a) * 0.055, w = 0.2 + Math.sin(a) * 0.05;
      d.rod(m.wood, [2.05 + Math.cos(a) * 0.02, y + 0.03, 0.2 + Math.sin(a) * 0.02], [u, y + 0.28 + (i % 3) * 0.025, w], 0.005, 0.005, i % 2 ? OAK : WALNUT, 5);
      d.add(m.wood, new THREE.SphereGeometry(0.022, 8, 6).scale(1, 1.5, 0.35).translate(u, y + 0.3 + (i % 3) * 0.025, w), i % 2 ? OAK : WALNUT);
    }
    fruit(d, m, 2.5, y, 0.4, 0.15, '#e9dfc9', '#e2c03a');
    bottle(d, m, 0.72, y, 0.34, '#8f8a2c', false);
    d.at(-0.62, y, -0.2, 0, () => { pot(d, m, 0.075, 0.12); bouquet(d, m, 0, 0.09, 0, 0.62, 73, '#5f8f4a'); });
    d.at(-0.86, y, -0.18, 0, () => { pot(d, m, 0.065, 0.11, '#e9dfc9', true); bouquet(d, m, 0, 0.08, 0, 0.52, 79, '#7f9474'); });
    d.turned(m.metal, -2.3, y, 0.28, [[0, 0], [0.06, 0], [0.045, 0.1], [0.058, 0.12], [0.05, 0.22], [0.01, 0.25], [0, 0.27]], STEEL, 8);
    d.add(m.matte, tube([[-2.25, y + 0.2, 0.28], [-2.19, y + 0.2, 0.28], [-2.18, y + 0.13, 0.28]], 0.009, 8, 5), '#241d18');
    for (const [x, z] of [[-2.1, 0.44], [-2.46, 0.46]]) d.turned(m.gloss, x, y, z, [[0, 0], [0.05, 0.003], [0.053, 0.008], [0.026, 0.01], [0.036, 0.056], [0.032, 0.056], [0.024, 0.014], [0, 0.014]], PORCELAIN, 16);
    d.box(m.art, -2.62, y + 0.12, 0.12, 0.19, 0.25, 0.02, '#ffffff', { turn: [-0.2, 0.2, 0] });
    d.at(0.2, 0, -0.832, Math.PI / 2, () => d.add(m.print, cropped(drape([[-0.012, 0.4], [-0.014, 0.6], [-0.002, 0.735], [0.012, 0.6], [0.012, 0.44]].map(([a, b]) => [-a, b]), 0.3, 0.004, 5, 8), CLOTH.stripe)));
    const shelf = (x0, x1, v, kind) => {
      let x = x0 + 0.13;
      for (let i = 0; x < x1 - 0.1; i++) {
        const k = (i + kind) % 6;
        if (k === 0) { for (let n = 0; n < 6; n++) d.turned(m.gloss, x, v + n * 0.012, 0.16, [[0, 0], [0.07, 0], [0.12, 0.013], [0.117, 0.017], [0.07, 0.005], [0, 0.005]], n % 2 ? PORCELAIN : '#dfe6df', 22); x += 0.28; } else if (k === 1) { for (let n = 0; n < 3; n++) d.turned(m.gloss, x, v + n * 0.032, 0.16, [[0, 0], [0.035, 0], [0.075, 0.055], [0.071, 0.055], [0.03, 0.008]], ['#2f5f86', '#e9dfc9', '#c98d3a'][n], 18); x += 0.2; } else if (k === 2) { for (let n = 0; n < 3; n++) glass(d, m, x + n * 0.09, v, 0.15 + (n % 2) * 0.05, 0.08); x += 0.33; } else if (k === 3) { ['#c9803a', '#e6d5a8', '#7d5a34'].forEach((c, n) => jar(d, m, x + n * 0.12, v, 0.16, 0.05, 0.17, c)); x += 0.42; } else if (k === 4) { vase(d, m, x, v, 0.16, 0.22, ['#2f7a55', '#c98d3a', '#e9dfc9'][i % 3], i % 3); x += 0.21; } else { basket(d, m, x + 0.03, v, 0.17, 0.11, 0.14, '#c9a368', false); x += 0.3; }
      }
    };
    [1.638, 2.058, 2.478].forEach((v, r) => { shelf(-2.8, -0.8, v, r * 2 + 1); shelf(0.92, r === 2 ? 2.4 : 2.8, v, r * 2); });
    d.at(2.62, 2.478, -0.16, 0, () => { pot(d, m, 0.08, 0.13, '#e9dfc9', true); trailing(d, m, 0, 0.12, 0, 9, 0.75); });
    basket(d, m, -3.36, 1.93, 0.3, 0.17, 0.2);
    vase(d, m, -3.06, 1.93, 0.3, 0.24, '#2f6a62', 1);
  });
  p.at(8.02, 0, 25.82, 0, () => {
    p.box(m.wood, 0, 0.45, 0, 4.12, 0.9, 1.34, '#8c623f');
    for (let i = 0; i < 5; i++) {
      door(p, m, (i - 2) * 0.82, 0.48, 0.672, 0.8, 0.8, '#9a6c44', 0);
      p.at((i - 2) * 0.82, 0, 0.672, Math.PI, () => door(p, m, 0, 0.48, 0, 0.8, 0.8, '#9a6c44', i % 2 ? 1 : -1, 0.26));
    }
    for (const s of [-1, 1]) p.at(s * 2.06, 0, 0, s * Math.PI / 2, () => { for (const x of [-0.33, 0.33]) door(p, m, x, 0.48, 0, 0.64, 0.8, '#9a6c44', 0); });
    p.box(m.stone, 0, 0.93, 0, 4.48, 0.06, 1.59, top, { r: 0.014 });
    for (const x of [-1.57, -0.52, 0.52, 1.57]) p.at(x, 0, -1.08, x, () => stool(p, m));
    for (const x of [-1.5, 0, 1.5]) p.at(x, 0, 0, 0, () => {
      p.turned(m.gloss, 0, 2.08, 0, [[0.2, 0], [0.19, 0.05], [0.11, 0.15], [0.05, 0.19], [0.045, 0.25], [0, 0.26]], '#2c5a50', 28);
      p.turned(m.gloss, 0, 2.08, 0, [[0, 0.17], [0.09, 0.14], [0.17, 0.05], [0.198, 0.001]], '#fff4dd', 24, () => 1.35);
      p.ball(m.light, 0, 2.16, 0, 0.045, '#fff0d2');
      p.rod(m.metal, [0, 2.33, 0], [0, 3.72, 0], 0.005, 0.005, BRASS, 5);
    });
  });
  d.at(8.02, 0.96, 25.82, 0, () => {
    d.box(m.wood, -1.35, 0.013, 0.12, 0.52, 0.026, 0.32, '#a5764c', { r: 0.008, turn: [0, 0.12, 0] });
    d.add(m.matte, new THREE.SphereGeometry(0.1, 16, 10).scale(1.5, 0.75, 0.92).translate(-1.42, 0.09, 0.1), '#c48443', (v, n) => 0.8 + 0.3 * n.y + (Math.sin(v.x * 80 + 1) > 0.55 ? 0.35 : 0));
    for (let i = 0; i < 3; i++) d.add(m.matte, new THREE.CylinderGeometry(0.066, 0.066, 0.016, 14).rotateX(1.3 - i * 0.12).scale(1, 1, 0.8).translate(-1.2 + i * 0.03, 0.06, 0.14), '#ecd2a0');
    d.box(m.metal, -1.12, 0.029, 0.27, 0.2, 0.003, 0.03, STEEL, { turn: [0, 0.4, 0] });
    d.box(m.wood, -0.99, 0.034, 0.32, 0.1, 0.016, 0.02, DARK, { turn: [0, 0.4, 0] });
    fruit(d, m, 0.1, 0, 0, 0.2, '#b4583a');
    vase(d, m, 0.85, 0, -0.18, 0.28, '#e9dfc9', 2);
    bouquet(d, m, 0.85, 0.25, -0.18, 1.35, 23, '#4c7a3a', ['#f3e2c8', '#f6efe0', '#ee9a4c']);
    for (const s of [-1, 1]) d.box(m.matte, 1.5 + s * 0.105, 0.014, 0.22, 0.21, 0.018, 0.28, '#f7f0df', { turn: [0, 0, s * 0.07] });
    d.sheet(m.art, ART.herbs, 0.19, 0.08, put(1.4, 0.026, 0.16, FLAT));
    glass(d, m, 1.86, 0, 0.12, 0.09, '#eef6f2', '#7a1c2a');
    bottle(d, m, 1.98, 0, -0.06, '#2f4028');
  });
  d.at(11.0, 0.76, 27.4, -Math.PI / 2, () => {
    [-0.55, -0.18, 0.2, 0.58].forEach((x, i) => d.at(x, 0, -0.01, 0, () => { pot(d, m, 0.07, 0.12, i % 2 ? CLAY : '#e9dfc9', !(i % 2)); bouquet(d, m, 0, 0.09, 0, 0.6, 90 + i, ['#5f8f4a', '#7f9474', '#4c7a3a', '#6f9a58'][i], i === 2 ? ['#8f74b0'] : undefined); }));
  });
  p.at(11.02, 0, 24.75, -Math.PI / 2, () => d.at(11.02, 0, 24.75, -Math.PI / 2, () => {
    picture(d, m, ART.still, 0, 1.95, 0.52, 0.65, { wood: '#a9743f' });
    p.box(m.wood, 0, 1.42, 0.05, 0.9, 0.09, 0.025, '#9a6c44', { r: 0.008 });
    for (const x of [-0.3, 0, 0.3]) d.rod(m.metal, [x, 1.42, 0.06], [x, 1.43, 0.12], 0.008, 0.008, BRASS, 6);
    d.at(-0.3, 0, -0.1, 0, () => d.add(m.fabric, cushion(0.4, 0.78, 0.05, 0.02, 0.01, 9).translate(0, 1.02, 0), '#5d7f73'));
    for (let i = 0; i < 9; i++) d.ball(m.matte, 0.3 + (i % 2 ? 0.03 : -0.03), 1.36 - i * 0.055, 0.1, 0.031, '#efe4cf', [1, 0.95, 1], 9);
  }));
};
export const ROOMS = [fireplace, library, lounge, music, study, hall, dining, conservatory, kitchen];
