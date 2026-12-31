// What stands on the porch and along the way to the door.
import * as THREE from 'three';
import { basket, bouquet, BRASS, chair, CLAY, fruit, glass, OAK, pot, setting, sofa, strelitzia, toss, trailing, vase, WALNUT } from './furniture.js';
import { CLOTH } from './paint.js';
import { put, FLAT } from './pile.js';
export const SOLIDS = [
  [-4.35, -3.25, 0, 0.8, 15.95, 17.05], [2.75, 4.75, 0, 0.85, 16.95, 17.8],
  [-5.4, -4.7, 0, 1.6, 17, 17.7], [5, 5.5, 0, 1.6, 17.1, 17.7],
];
/** Breakfast under the western arch, a bench, pots along the pillars, lanterns beside the way. */
export function porch(p, m) {
  const at = (u, w, yaw, f, y = 0) => p.at(u, y, w, yaw, f);
  at(-3.8, 16.5, 0.3, () => {
    p.turned(m.stone, 0, 0.72, 0, [[0, 0], [0.53, 0], [0.55, 0.012], [0.545, 0.032], [0, 0.032]], '#efe6d6', 40);
    p.turned(m.metal, 0, 0, 0, [[0, 0], [0.27, 0], [0.27, 0.02], [0.05, 0.05], [0.035, 0.35], [0.06, 0.66], [0.2, 0.72]], '#38332e', 20);
    for (const a of [0.5, 2.6, 4.7]) p.at(Math.sin(a) * 0.72, 0, -Math.cos(a) * 0.72, a + Math.PI, () => chair(p, m, OAK));
    for (const a of [0.5, 2.6, 4.7]) p.at(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3, a, () => setting(p, m, 0.753, a < 1 ? '#2f5f86' : '#c98d3a'));
    p.at(0, 0.753, 0, 0, () => {
      vase(p, m, 0.02, 0, 0, 0.17, '#2f6a62', 2);
      bouquet(p, m, 0.02, 0.15, 0, 0.9, 5, '#4c7a3a', ['#f6efe0', '#ee9a4c', '#f3dcae']);
      fruit(p, m, -0.22, 0, 0.16, 0.1, '#e9dfc9');
      p.turned(m.glass, 0.2, 0, 0.17, [[0, 0], [0.045, 0], [0.055, 0.09], [0.038, 0.16], [0.044, 0.19]], '#d6ece6', 16);
      p.turned(m.gloss, 0.2, 0, 0.17, [[0, 0.008], [0.042, 0.008], [0.05, 0.085], [0, 0.11]], '#f0a03a', 14);
      glass(p, m, 0.1, 0, 0.26, 0, '#cfe6e0');
    });
  });
  at(3.75, 17.4, 0, () => sofa(p, m, p, {
    long: 1.95, seats: 2, tint: '#e9dcc2', edge: '#a8966f', deep: 0.82, legs: WALNUT, blanket: '#4f7a72',
    cushions: [[-0.62, 0.42, CLOTH.stripe, 0.06], [0.5, 0.42, CLOTH.leaves, -0.08]],
  }));
  for (const [u, w, k, seed, tint] of [[-5.05, 17.35, 1.05, 21, CLAY], [5.25, 17.4, 0.85, 22, '#2f6a62']]) at(u, w, seed, () => { pot(p, m, 0.31, 0.48, tint, tint !== CLAY); strelitzia(p, m, k, seed, 0.42); });
  const bloom = [['#8f74b0', '#a58cc4'], ['#c7432e', '#d9563a'], ['#f3e2c8', '#eebf9a']];
  for (const s of [-1, 1]) {
    [[1.9, 14.45, 0.2, 0], [2.32, 14.55, 0.14, 1], [5.55, 14.5, 0.22, 1], [6.05, 14.45, 0.15, 2], [7.05, 14.4, 0.2, 0], [10.2, 14.4, 0.23, 1], [10.75, 14.4, 0.16, 0]].forEach(([u, w, r, kind], i) => at(s * u, w, i, () => {
      pot(p, m, r, r * 1.5, i % 3 === 1 ? '#e9dfc9' : CLAY, i % 3 === 1);
      bouquet(p, m, 0, r * 1.2, 0, r * 5.4, 30 + i + s, ['#7f9474', '#4c7a3a', '#5f8f4a'][kind], bloom[(kind + (s > 0 ? 1 : 0)) % 3]);
      if (kind === 1) trailing(p, m, 0, r * 1.4, 0, 60 + i, 0.18);
    }));
    for (const [u, w, k] of [[1.55, 14.2, 1], [1.55, 5.4, 0.85], [2.2, 11.9, 0.85]]) at(s * u, w, 0.3, () => {
      const a = 0.13 * k, h = 0.4 * k;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.rod(m.metal, [sx * a, 0, sz * a], [sx * a, h, sz * a], 0.01, 0.01, '#38332e', 5);
      for (const y of [0.012, h]) p.box(m.metal, 0, y, 0, 2 * a + 0.03, 0.02, 2 * a + 0.03, '#38332e');
      p.add(m.metal, new THREE.ConeGeometry(a * 1.35, 0.12 * k, 4, 1, true).rotateY(Math.PI / 4).translate(0, h + 0.07 * k, 0), '#38332e');
      p.add(m.metal, new THREE.TorusGeometry(0.045 * k, 0.006, 5, 14).translate(0, h + 0.16 * k, 0), BRASS);
      p.rod(m.matte, [0, 0.02, 0], [0, 0.2 * k, 0], 0.036, 0.036, '#fbf2dd', 12);
      p.ball(m.light, 0, 0.235 * k, 0, 0.022, '#ffe2b0', [1, 1.7, 1], 8);
    });
  }
  at(-9.3, 11.0, 0, () => { basket(p, m, 0, 0.026, 0, 0.24, 0.36); toss(p, m, 0.02, 0.42, 0, 0.36, CLOTH.ikat, -0.9, 0.4, 0.2); });
  p.at(-10.5, 0, 9.1, 0, () => p.sheet(m.print, CLOTH.jute, 4.1, 2.9, put(0, 0.034, 0, FLAT)));
  at(7.1, 4.6, 0.3, () => { p.box(m.fabric, 0, 0.05, 0, 0.42, 0.07, 0.3, '#e9c08a', { r: 0.025 }); p.box(m.fabric, 0, 0.12, 0, 0.4, 0.06, 0.29, '#f6f0e4', { r: 0.022 }); });
  p.at(-3.8, 0, 16.5, 0, () => p.sheet(m.print, CLOTH.jute, 2.5, 2.3, put(0, 0.012, 0, FLAT)));
}
