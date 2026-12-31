// Floor, ceiling, walls and counter of the office. Every wall is made in its own frame (x along it, z into the room) and put in its place with Pile.at.
import * as THREE from 'three';
import { FLAT, TAU, aim, blade, put, seeded, vein } from '../tarongers/pile.js';
import { emblemRods, solidName } from './bench.js';
import { PHOTO, PRINT, at } from './paint.js';
import { ROOM, SIGNS } from './site.js';

const { smoothstep } = THREE.MathUtils, SOFFIT = ROOM.low, TRAY = ROOM.high, MID = 8.7;
/** The tray in the ceiling: |u|, and w. */
const OPEN = { u: 6.5, from: 4.9, to: 12.5 };
const INKS = ['#1f4c43', '#e8dcc2', '#a5603f', '#33524c', '#c9b48c', '#6b3f2b', '#ded3bd', '#7d8a72'];

/** Marble down the middle, oak on both sides. */
export function floors(p) {
  const y = 0.006, front = 2.94, back = 14.38, depth = back - front;
  const plane = (mat, a, b, size, turn) => {
    const g = new THREE.PlaneGeometry(b - a, depth, 4, 6).rotateX(FLAT).translate((a + b) / 2, y, -(front + back) / 2);
    const { position, uv } = g.attributes, c = Math.cos(turn) / size, s = Math.sin(turn) / size;
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) * c - position.getZ(i) * s, position.getX(i) * s + position.getZ(i) * c);
    p.add(mat, g);
  };
  plane('stone', -2.25, 2.25, 2.4, 0);
  for (const s of [-1, 1]) {
    plane('parquet', s < 0 ? -8.4 : 2.29, s < 0 ? -2.29 : 8.4, 2.4, Math.PI / 4);
    p.box('brass', s * 2.27, y, -(front + back) / 2, 0.04, 0.008, depth);
  }
  p.box('brass', 0, 0.007, -4.03, 1.86, 0.012, 1.08);
  p.sheet('prints', at(PRINT.mat), 1.8, 1.02, put(0, 0.0145, -4.03, FLAT));
}

/** The low ceiling round a tray that is lit from its rim. */
export function ceiling(p) {
  const { u, from, to } = OPEN, cream = '#fffaf0', mid = (from + to) / 2, half = (to - from) / 2;
  const soffit = (a, b, f, k) => p.box('roof', (a + b) / 2, SOFFIT + 0.035, -(f + k) / 2, b - a, 0.07, k - f, cream);
  soffit(-8.4, 8.4, 3.5, from);
  soffit(-8.4, 8.4, to, 14.4);
  for (const s of [-1, 1]) soffit(s < 0 ? -8.4 : u, s < 0 ? -u : 8.4, from, to);
  const g = new THREE.PlaneGeometry(2 * u + 0.44, 2 * half + 0.44, 36, 22).rotateX(Math.PI / 2).translate(0, TRAY, -mid);
  p.add('roof', g, cream, (v) => 1 + 1.7 * Math.exp(-Math.min(u + 0.22 - Math.abs(v.x), half + 0.22 - Math.abs(v.z + mid)) / 0.6));
  for (const s of [-1, 1]) {
    p.box('roof', s * (u + 0.24), 4.06, -mid, 0.04, 0.3, 2 * half + 0.5, cream, { light: () => 2.2 });
    p.box('roof', 0, 4.06, -mid + s * (half + 0.24), 2 * u + 0.5, 0.3, 0.04, cream, { light: () => 2.2 });
    p.box('light', s * (u + 0.2), 3.96, -mid, 0.03, 0.025, 2 * half);
    p.box('light', 0, 3.96, -mid + s * (half + 0.2), 2 * u, 0.025, 0.03);
    p.box('brass', s * u, SOFFIT + 0.006, -mid, 0.018, 0.02, 2 * half);
    p.box('brass', 0, SOFFIT + 0.006, -mid + s * half, 2 * u, 0.02, 0.018);
  }
  p.box('roof', 0, 4.05, -3.49, 16.8, 0.38, 0.02, cream);
  p.box('roof', 0, 4.235, -3.26, 16.8, 0.02, 0.48, '#cfc6b6');
  const lamp = (x, w) => {
    p.add('brass', new THREE.TorusGeometry(0.066, 0.011, 6, 20).rotateX(Math.PI / 2).translate(x, SOFFIT, -w));
    p.add('light', new THREE.CylinderGeometry(0.056, 0.056, 0.012, 16).translate(x, SOFFIT + 0.002, -w));
  };
  for (const s of [-1, 1]) for (const w of [5.6, 7, 8.4, 9.8, 11.2]) lamp(s * 7.45, w);
  for (const x of [-6.6, -4.2, -1.4, 1.4, 4.2, 6.6]) lamp(x, 4.2);
  for (const x of [-7.4, -4.6, -3, -1.3, 1.3, 3, 4.6, 7.4]) lamp(x, 13.2);
  for (const s of [-1, 1]) p.box('matte', s * 5.6, SOFFIT - 0.002, -13.6, 2.2, 0.008, 0.07, '#2b2a27');
}

/** Walnut slats on black, from a to b along a wall. */
function slats(p, a, b, rnd) {
  const n = Math.round((b - a) / 0.092), graze = (v) => 0.86 + 0.75 * Math.exp((v.y - SOFFIT) / 0.75); // lighter above, where the lamps graze them
  p.box('matte', (a + b) / 2, SOFFIT / 2, 0.006, b - a, SOFFIT, 0.012, '#17120f');
  for (let i = 0; i < n; i++) { const k = 0.82 + rnd() * 0.36; p.box('walnut', a + (i + 0.5) * (b - a) / n, SOFFIT / 2, 0.034, 0.05, SOFFIT, 0.046, new THREE.Color(k, k * (0.97 + rnd() * 0.06), k), { rows: 6, light: graze }); }
}

export function frame(p, mat, x, y, z, a, h, t, d, tint) {
  for (const s of [-1, 1]) {
    p.box(mat, x, y + s * (h - t) / 2, z, a, t, d, tint);
    p.box(mat, x + s * (a - t) / 2, y, z, t, h - 2 * t, d, tint);
  }
}

/** Slats, plaster in the middle, a skirting. */
function sideWall(p, side, a, b, tint, trim, rnd) {
  const back = 14.38 - MID, front = 3.02 - MID;
  p.box('wall', (a + b) / 2, SOFFIT / 2, 0.012, b - a, SOFFIT, 0.024, tint);
  slats(p, side < 0 ? front : -back, a - 0.02, rnd);
  slats(p, b + 0.02, side < 0 ? back : -front, rnd);
  for (const x of [a - 0.01, b + 0.01]) p.box('brass', x, SOFFIT / 2, 0.03, 0.02, SOFFIT, 0.06);
  p.box('wall', (a + b) / 2, 0.07, 0.034, b - a, 0.14, 0.02, trim);
}

/** The old map and two lamps. */
export function leftWall(p, d) {
  const rnd = seeded(31);
  p.at(-8.4, 0, MID, Math.PI / 2, () => {
    sideWall(p, -1, -3.3, 2.9, '#ece3d3', '#d5c9b4', rnd);
    for (const [x, a] of [[-2.55, 1.1], [-0.2, 3.3], [2.15, 1.1]]) {
      frame(p, 'wall', x, 2.32, 0.034, a, 2.5, 0.07, 0.034, '#f3ebdc');
      frame(p, 'wall', x, 0.62, 0.034, a, 0.68, 0.07, 0.034, '#f3ebdc');
    }
  });
  d.at(-8.4, 0, MID, Math.PI / 2, () => {
    d.box('matte', -0.2, 2.2, 0.05, 2.42, 1.76, 0.03, '#f4ecda');
    frame(d, 'walnut', -0.2, 2.2, 0.065, 2.5, 1.84, 0.055, 0.06, '#8a7a6c');
    frame(d, 'brass', -0.2, 2.2, 0.068, 2.2, 1.55, 0.012, 0.01);
    d.sheet('prints', at(PRINT.map), 2.16, 1.512, put(-0.2, 2.2, 0.0665));
    for (const x of [-0.55, 0.15]) d.rod('brass', [x, 3.16, 0.05], [x, 3.3, 0.2], 0.008);
    d.rod('brass', [-0.85, 3.29, 0.2], [0.45, 3.29, 0.2], 0.022, 0.022, undefined, 12);
    d.box('light', -0.2, 3.268, 0.194, 1.24, 0.012, 0.022);
    for (const x of [-2.55, 2.15]) {
      d.turned('brass', x, 1.86, 0.045, [[0, 0], [0.05, 0.005], [0.05, 0.02], [0, 0.03]].map(([r, y]) => [r, y]));
      d.rod('brass', [x, 1.75, 0.03], [x, 1.98, 0.03], 0.034, 0.034, undefined, 14);
      d.rod('brass', [x, 1.86, 0.03], [x, 1.86, 0.14], 0.011);
      d.rod('brass', [x, 1.72, 0.14], [x, 1.78, 0.14], 0.03, 0.03, undefined, 14);
      d.add('light', new THREE.CapsuleGeometry(0.036, 0.22, 4, 12).translate(x, 1.92, 0.14));
    }
  });
}

/** Photographs of the three homes in brass frames, on green. */
export function rightWall(p, d) {
  p.at(8.4, 0, MID, -Math.PI / 2, () => sideWall(p, 1, -3.5, 3.5, '#33685c', '#2d5c51', seeded(57)));
  d.at(8.4, 0, MID, -Math.PI / 2, () => {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 2.24, w = 1.84;
      const framed = (crop, cx, cy, a, h, t) => {
        d.box('matte', cx, cy, 0.04, a, h, 0.03, '#efe6d3');
        frame(d, 'brass', cx, cy, 0.052, a + t * 2, h + t * 2, t, 0.05);
        d.sheet('photos', at(crop), a, h, put(cx, cy, 0.0565));
      };
      framed(PHOTO.main(i), x, 2.24, w, w * 0.5625, 0.026);
      for (let n = 0; n < 3; n++) framed(PHOTO.thumb(i, n), x + (n - 1) * 0.635, 1.43, 0.565, 0.32, 0.013);
      d.box('brass', x, 1.02, 0.034, 1.87, 0.394, 0.012);
      d.sheet('photos', at(PHOTO.card(i)), 1.84, 0.368, put(x, 1.02, 0.0415));
      for (const s of [-0.3, 0.3]) d.rod('brass', [x + s, 2.84, 0.04], [x + s, 2.95, 0.19], 0.007);
      d.rod('brass', [x - 0.5, 2.945, 0.19], [x + 0.5, 2.945, 0.19], 0.018, 0.018, undefined, 10);
      d.box('light', x, 2.927, 0.186, 0.94, 0.01, 0.018);
    }
  });
}

/** The name behind the counter, shelves on both sides. */
export function backWall(p, d) {
  const rnd = seeded(8);
  p.at(0, 0, 14.38, 0, () => {
    const a = 4.8, h = 3.84, z = 0.2;
    p.box('matte', 0, h / 2, z / 2 - 0.005, a, h, z - 0.012, '#0e2a27');
    p.sheet('brand', at(PRINT.brand), a, h, put(0, h / 2 + 0.02, z));
    for (const s of [-1, 1]) p.box('brass', s * (a / 2 + 0.012), SOFFIT / 2, z / 2 + 0.02, 0.024, SOFFIT, z + 0.04);
    p.box('brass', 0, 0.05, z + 0.006, a, 0.1, 0.012);
    for (const s of [-1, 1]) slats(p, s < 0 ? -8.38 : 5.36, s < 0 ? -5.36 : 8.38, rnd);
    for (const s of [-1, 1]) d.at(0, 0, 14.38, 0, () => shelves(p, d, s * 3.89, s < 0 ? 'files' : 'keys', rnd));
  });
  p.at(0, 0, 14.38, 0, () => {
    const [ex, ey, size] = SIGNS.emblem, [nx, ny, cap] = SIGNS.name, z = 0.206;
    p.add('brass', solidName(cap, 0.03).translate(nx, ny - cap / 2, z)); emblemRods((g) => p.add('brass', g.translate(ex, ey, z + 0.014)), size, 0.017); p.sheet('prints', at(PRINT.line), 3.4, 0.253, put(0, 1.94, z));
  });
}

/** 2.9 m of shelves with lights. kind: 'keys' has the board of keys in its middle. */
function shelves(p, d, x, kind, rnd) {
  const a = 2.9, z = 0.36, base = 0.88, top = 3.42;
  p.at(x, 0, 0, 0, () => {
    for (const s of [-1, 1]) p.box('walnut', s * (a / 2 - 0.02), SOFFIT / 2, z / 2, 0.04, SOFFIT, z);
    p.box('walnut', 0, (top + SOFFIT) / 2, z / 2, a - 0.08, SOFFIT - top, z);
    p.box('walnut', 0, base / 2 + 0.04, z / 2 - 0.01, a - 0.08, base - 0.08, z, '#c8c0b8');
    p.box('matte', 0, 0.04, z / 2 - 0.03, a - 0.08, 0.08, z, '#1a1613');
    for (let i = 0; i < 4; i++) {
      const cx = (i - 1.5) * 0.7, k = 0.92 + rnd() * 0.16;
      p.box('walnut', cx, 0.48, z + 0.006, 0.692, 0.76, 0.02, new THREE.Color(k, k, k));
      p.box('brass', cx + (i % 2 ? -0.29 : 0.29), 0.66, z + 0.026, 0.014, 0.2, 0.018);
    }
    p.box('marble', 0, base + 0.012, z / 2 + 0.01, a - 0.08, 0.026, z + 0.02);
    const rows = kind === 'keys' ? [base + 0.025, 2.46, 2.94] : [base + 0.025, 1.46, 1.98, 2.46, 2.94];
    rows.forEach((y, i) => {
      const next = rows[i + 1] ?? top, high = next - y;
      if (i) p.box('walnut', 0, y - 0.014, z / 2 - 0.01, a - 0.08, 0.028, z - 0.03);
      p.box('light', 0, next - 0.034, z - 0.05, a - 0.14, 0.01, 0.016);
      p.add('matte', new THREE.PlaneGeometry(a - 0.08, high, 1, 6).translate(0, y + high / 2, 0.014), '#2f5f54', (v) => 0.55 + 1.9 * Math.exp((v.y - next) / 0.2));
    });
  });
  d.at(x, 0, 0, 0, () => {
    if (kind === 'keys') {
      keyBoard(d, 1.62, rnd);
      fill(d, -a / 2 + 0.1, -0.1, 0.907, 0.4, rnd, 'mix');
      fill(d, 0.2, a / 2 - 0.1, 0.907, 0.4, rnd, 'files');
      fill(d, -a / 2 + 0.1, a / 2 - 0.1, 2.46, 0.42, rnd, 'files');
      fill(d, -a / 2 + 0.1, a / 2 - 0.1, 2.94, 0.42, rnd, 'mix');
    } else {
      fill(d, -a / 2 + 0.1, a / 2 - 0.1, 0.907, 0.44, rnd, 'mix');
      fill(d, -a / 2 + 0.1, a / 2 - 0.1, 1.46, 0.44, rnd, 'files');
      fill(d, -a / 2 + 0.1, 0.1, 1.98, 0.42, rnd, 'books');
      fill(d, 0.25, a / 2 - 0.1, 1.98, 0.42, rnd, 'mix');
      fill(d, -a / 2 + 0.1, a / 2 - 0.1, 2.46, 0.42, rnd, 'files');
      fill(d, -a / 2 + 0.1, a / 2 - 0.1, 2.94, 0.42, rnd, 'mix');
    }
  });
}

/** Fills a shelf with files, books and other things, and leaves gaps. */
function fill(p, a, b, y, high, rnd, kind) {
  let x = a;
  while (x < b - 0.12) {
    const what = kind === 'files' ? (rnd() < 0.86 ? 'file' : 'gap') : kind === 'books' ? (rnd() < 0.92 ? 'book' : 'gap') : rnd();
    if (what === 'gap') x += 0.1 + rnd() * 0.2;
    else if (what === 'file' || (typeof what === 'number' && what < 0.26)) {
      const n = 3 + Math.floor(rnd() * 5), ink = INKS[Math.floor(rnd() * INKS.length)];
      for (let i = 0; i < n && x < b - 0.08; i++, x += 0.083) {
        p.box('matte', x + 0.04, y + 0.16, 0.19, 0.078, 0.32, 0.25, ink, { light: (v) => 0.8 + 0.25 * (v.z > 0.25 ? 1 : 0) });
        p.sheet('prints', at(PRINT.label, Math.floor(rnd() * 8), 8), 0.056, 0.065, put(x + 0.04, y + 0.215, 0.3165));
        p.add('brass', new THREE.TorusGeometry(0.013, 0.003, 4, 10).translate(x + 0.04, y + 0.075, 0.317));
      }
    } else if (what === 'book' || (typeof what === 'number' && what < 0.5)) {
      const n = 5 + Math.floor(rnd() * 8);
      for (let i = 0; i < n && x < b - 0.05; i++) {
        const t = 0.018 + rnd() * 0.03, h = Math.min(high - 0.06, 0.2 + rnd() * 0.14), q = 0.17 + rnd() * 0.05, ink = INKS[Math.floor(rnd() * INKS.length)];
        const lean = i === n - 1 && rnd() > 0.5 ? -0.2 : 0;
        p.box('matte', x + t / 2 + (lean ? 0.03 : 0), y + h / 2, 0.3 - q / 2, t, h, q, ink, { turn: [0, 0, lean] });
        for (const k of [0.16, 0.8]) p.box('matte', x + t / 2 + (lean ? 0.03 + (0.5 - k) * 0.2 * h : 0), y + h * k, 0.3, t * 0.98, 0.007, 0.002, '#d9b56c');
        x += t + 0.0015 + (lean ? 0.06 : 0);
      }
      x += 0.05;
    } else if (typeof what === 'number' && what < 0.64) {
      for (let i = 0; i < 3; i++) p.box('matte', x + 0.13, y + 0.02 + i * 0.037, 0.2, 0.24 - i * 0.02, 0.034, 0.19, INKS[(i * 3 + Math.floor(rnd() * 8)) % 8], { turn: [0, (rnd() - 0.5) * 0.3, 0] });
      p.turned('brass', x + 0.13, y + 0.112, 0.2, [[0, 0], [0.035, 0], [0.038, 0.01], [0.012, 0.03], [0.03, 0.07], [0, 0.1]], undefined, 16);
      x += 0.34;
    } else if (typeof what === 'number' && what < 0.8) {
      const ink = ['#efe7d6', '#2d6256', '#b3683f', '#d9c9a4'][Math.floor(rnd() * 4)], h = 0.18 + rnd() * 0.12;
      p.turned('gloss', x + 0.12, y, 0.2, [[0, 0], [0.045, 0], [0.085, h * 0.35], [0.075, h * 0.65], [0.026, h * 0.88], [0.034, h]], ink, 20);
      x += 0.27;
    } else if (typeof what === 'number' && what < 0.9) {
      p.at(x + 0.16, y, -0.18, 0.1 - rnd() * 0.3, () => {
        frame(p, 'brass', 0, 0.13, 0, 0.27, 0.24, 0.012, 0.02);
        p.sheet('prints', at(PRINT.art), 0.25, 0.22, put(0, 0.13, 0.002));
      });
      x += 0.38;
    } else {
      p.turned('gloss', x + 0.13, y, 0.19, [[0, 0], [0.06, 0], [0.085, 0.11], [0.078, 0.115], [0, 0.1]], '#f0e8d8', 18);
      for (let i = 0; i < 24; i++) {
        const t = rnd() * TAU, r = 0.03 + rnd() * 0.12, drop = i > 13 ? (i - 13) * 0.034 : 0;
        const at = drop ? new THREE.Vector3(x + 0.1 + rnd() * 0.08, y + 0.1 - drop, 0.34 + rnd() * 0.03) : new THREE.Vector3(x + 0.13 + Math.cos(t) * r * 0.5, y + 0.13 + rnd() * 0.05, 0.2 + Math.sin(t) * r * 0.5);
        p.add('leaf', aim(blade(0.085, 0.062, 0.6, 0.25, 3), at, new THREE.Vector3(Math.cos(t), drop ? -0.9 : 0.35, Math.sin(t) + (drop ? 1 : 0))), rnd() > 0.5 ? '#5f9a4c' : '#43803f', vein);
      }
      x += 0.32;
    }
    if (kind === 'mix') x += rnd() * 0.12;
  }
}

/** Four rows of hooks, a number under each and a tag on every key. */
function keyBoard(p, y, rnd) {
  p.box('fabric', 0, y + 0.345, 0.03, 2.74, 0.96, 0.02, '#7d9c8e');
  frame(p, 'walnut', 0, y + 0.345, 0.045, 2.78, 1, 0.03, 0.04);
  for (let r = 0; r < 4; r++) {
    p.box('walnut', 0, y + 0.73 - r * 0.235, 0.045, 2.66, 0.045, 0.02, '#a89c90');
    for (let i = 0; i < 16; i++) {
      const x = (i - 7.5) * 0.166, top = y + 0.72 - r * 0.235, n = r * 16 + i;
      p.sheet('prints', at(PRINT.tag, n % 32, 10), 0.034, 0.022, put(x, top + 0.013, 0.0556));
      if (rnd() < 0.2) continue;
      const ink = ['#b3512e', '#1f5c4e', '#d6a24a', '#e9dfc9'][Math.floor(rnd() * 4)], sway = (rnd() - 0.5) * 0.25;
      p.rod('brass', [x, top - 0.012, 0.05], [x, top - 0.006, 0.085], 0.004, 0.004, undefined, 5);
      p.add('brass', new THREE.TorusGeometry(0.015, 0.0025, 4, 10).rotateY(0.5).translate(x, top - 0.026, 0.076));
      p.at(x, top - 0.04, -0.076, sway, () => {
        p.box('brass', 0.012, -0.012, 0, 0.022, 0.024, 0.004);
        p.box('brass', 0.012, -0.05, 0, 0.008, 0.056, 0.004);
        for (const k of [0, 1]) p.box('brass', 0.0185, -0.058 - k * 0.012, 0, 0.007, 0.006, 0.004);
        p.box('matte', -0.014, -0.034, 0.004, 0.026, 0.062, 0.005, ink, { turn: [0, 0, sway] });
      });
    }
  }
}

/** Linen, gathered beside each window. */
export function curtains(p) {
  const drape = (a, b) => {
    const n = Math.round((b - a) / (0.012)), g = new THREE.PlaneGeometry(b - a, 3.76, n, 3);
    const { position, normal, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), t = x * 58, k = 0.75 + 0.25 * Math.sin(x * 17);
      const loose = 0.75 + 0.25 * (0.5 - position.getY(i) / 3.76);
      position.setZ(i, Math.sin(t + 0.35 * Math.sin(x * 9)) * 0.052 * k * loose);
      const s = -Math.cos(t) * 2.4;
      const q = Math.hypot(s, 1);
      normal.setXYZ(i, s / q, 0, 1 / q);
      uv.setXY(i, x * 9, position.getY(i) * 4);
    }
    p.add('fabric', g.translate((a + b) / 2, 1.9, -3.99), '#efe6d4', (v) => 0.72 + 0.34 * smoothstep(v.z + 3.99, -0.05, 0.05));
  };
  for (const s of [-1, 1]) {
    for (const [a, b] of [[2.2, 2.66], [7.42, 7.98]]) drape(s < 0 ? -b : a, s < 0 ? -a : b);
    p.rod('brass', [s * 2.16, 3.81, -3.99], [s * 8.02, 3.81, -3.99], 0.016, 0.016, undefined, 10);
    for (const x of [2.16, 8.02]) p.add('brass', new THREE.SphereGeometry(0.028, 12, 8).translate(s * x, 3.81, -3.99));
    p.box('wall', s * 1.787, SOFFIT / 2, -3.47, 0.79, SOFFIT, 0.028, '#ece3d3');
    p.box('wall', s * 2.17, SOFFIT / 2, -3.24, 0.024, SOFFIT, 0.45, '#ece3d3');
    p.box('wall', s * 8.08, SOFFIT / 2, -3.47, 0.6, SOFFIT, 0.028, '#ece3d3');
    p.box('wall', s * 7.792, SOFFIT / 2, -3.24, 0.024, SOFFIT, 0.45, '#ece3d3');
  }
}

/** Reeded walnut under a slab of marble. */
export function counter(p) {
  p.at(0, 0, 10.985, 0, () => {
    p.box('matte', 0, 0.5, 0, 4.56, 0.98, 1.09, '#1d1613');
    p.box('brass', 0, 0.045, 0.53, 4.6, 0.09, 0.05);
    const n = 62, r = 0.0355;
    const graze = (v) => 0.8 + 2.5 * Math.exp((v.y - 1) / 0.2);
    for (let i = 0; i < n; i++) {
      const k = 0.85 + ((i * 7919) % 31) / 100, g = new THREE.CylinderGeometry(r, r, 0.9, 7, 5, true, -Math.PI / 2, Math.PI);
      const uv = g.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 0.11 + i * 0.137, uv.getY(j) * 0.9 + i * 0.31);
      p.add('walnut', g.translate((i - (n - 1) / 2) * 0.0735, 0.545, 0.532), new THREE.Color(k, k, k), graze);
    }
    for (const s of [-1, 1]) p.box('marble', s * 2.32, 0.505, 0, 0.06, 1.01, 1.14, '#ffffff');
    p.box('marble', 0, 1.042, 0.1, 4.86, 0.06, 1.36, '#ffffff', { r: 0.012 });
    p.box('marble', 0, 0.982, 0.76, 4.86, 0.075, 0.04, '#ffffff', { r: 0.01 });
    p.box('light', 0, 1.003, 0.6, 4.5, 0.014, 0.03);
    p.box('matte', 0, 0.42, -0.548, 1.5, 0.84, 0.01, '#0f0c0a');
    for (const s of [-1, 1]) for (let r0 = 0; r0 < 3; r0++) for (const c of [0, 1]) {
      const x = s * (1.14 + c * 0.76);
      p.box('walnut', x, 0.22 + r0 * 0.29, -0.552, 0.74, 0.275, 0.018, '#e6ded6');
      p.box('brass', x, 0.3 + r0 * 0.29, -0.57, 0.2, 0.012, 0.016);
    }
    p.contact(0, 0.22, 5.4, 2);
  });
}
