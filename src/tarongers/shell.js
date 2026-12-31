// The rooms of Casa dels Tarongers without their furniture: walls, arches, beams, floors, the tiled stairs and their rail.
import * as THREE from 'three';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { board } from './furniture.js';
import { TILE, tileCell } from './paint.js';
import { archTrim, curtain, FLAT, wallShape } from './pile.js';
import { FLOOR, HEADBOARD } from './plan.js';
export const IN = { side: 11.04, front: 18.205, wing: 15.25, back: 29.83, notch: 5.88, mid: 22.54, low: 3.89, high: 3.55 };
export const WELL = { u: 4.5, from: 27.35, to: 29.85 };
const WINDOWS = [17.6, 22.5, 27.4];
const LIME = '#fdf9f1', CREAM = '#fffaf0', CHESTNUT = '#8a5f3e', GREEN = '#2f6d63', IRON = '#38332e', BRASS = '#d8a656';
/** Loose tiles in a field of nx by ny from (0, 0), each with its own picture and turn: pick(i, j) gives [tile, quarter turns]. */
export function tilePatch(nx, ny, size, pick, high = size) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const what = pick(i, j);
    if (!what) continue;
    const [x, y, w, h] = tileCell(what[0]), base = pos.length / 3;
    const c = [[x, 1 - y - h], [x + w, 1 - y - h], [x + w, 1 - y], [x, 1 - y]];
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b], k) => {
      pos.push((i + a) * size, (j + b) * high, 0);
      uv.push(...c[(k + what[1]) % 4]);
    });
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** A carpet of hydraulic tiles: middle, border and corners. */
export const carpet = (nx, ny, a = TILE.flower, b = TILE.star) => (i, j) => {
  const l = i === 0, r = i === nx - 1, d = j === 0, u = j === ny - 1;
  if ((l || r) && (d || u)) return [TILE.corner, l ? (u ? 0 : 1) : u ? 3 : 2];
  if (l || r) return [TILE.border, 1];
  if (d || u) return [TILE.border, 0];
  return [(i + j) % 2 ? a : b, 0];
};
/** Skirting board along a wall, with gaps [from, to]. */
function skirting(p, m, x0, x1, gaps = [], tint = CREAM, h = 0.13) {
  let x = x0;
  for (const [a, b] of [...gaps].sort((q, r) => q[0] - r[0]).concat([[x1, x1]])) {
    if (a - x > 0.02) p.box(board(m, tint), (x + a) / 2, h / 2, 0.011, a - x, h, 0.022, tint);
    x = b;
  }
}
const rail = (p, m, x, y, a) => {
  p.rod(m.metal, [x - a / 2, y, 0.1], [x + a / 2, y, 0.1], 0.013, 0.013, IRON, 8);
  for (const s of [-1, 1]) {
    p.ball(m.metal, x + s * a / 2, y, 0.1, 0.028, BRASS, [1, 1, 1], 10);
    p.rod(m.metal, [x + s * (a / 2 - 0.08), y, 0.1], [x + s * (a / 2 - 0.08), y, 0], 0.008, 0.008, IRON, 6);
  }
};
/** The glass behind makes the cloth glow; its deep folds are darker. */
const veil = (v) => 0.86 + 0.3 * THREE.MathUtils.smoothstep(v.z, -0.04, 0.05);
/** Two linen curtains beside an opening of half width r. */
function curtains(p, m, x, r, top, wide, tint = '#fffaf0', only = 0) {
  rail(p, m, x, top, 2 * r + 2 * wide + 0.12);
  for (const s of [-1, 1]) {
    if (only && s !== only) continue;
    const h = top - 0.03, g = curtain(wide, h, x + s, 0.36, s);
    p.add(m.fabric, g.translate(x + s * (r + wide / 2 - 0.02), h / 2 + 0.012, 0.1), tint, veil);
    p.box(m.fabric, x + s * (r + wide * 0.88 - 0.02), h * 0.36 + 0.02, 0.1, wide * 0.36, 0.035, 0.105, '#a9834a', { r: 0.015 });
  }
}
/** A side window from the inside. The glass is at z = -0.19. */
function casement(p, m, x) {
  const y = 0.72, h = 2.11, r = 0.98;
  for (const s of [-1, 1]) {
    p.box(m.wall, x + s * (r - 0.006), y + h / 2, -0.09, 0.014, h, 0.19, LIME);
    p.box(m.matte, x + s * (r - 0.05), y + h / 2, -0.13, 0.085, h, 0.055, GREEN);
  }
  p.box(m.wall, x, y + h - 0.005, -0.09, 2 * r, 0.014, 0.19, LIME);
  p.box(m.stone, x, y + 0.012, -0.05, 2 * r + 0.16, 0.05, 0.3, '#e2b48f', { r: 0.012 });
  for (const q of [y + 0.08, y + h - 0.05]) p.box(m.matte, x, q, -0.13, 2 * r, 0.09, 0.055, GREEN);
  p.box(m.matte, x, y + h / 2, -0.128, 0.1, h, 0.06, GREEN);
  p.box(m.matte, x, y + 1.06, -0.13, 2 * r, 0.08, 0.06, GREEN);
  p.rod(m.metal, [x + 0.03, y + 0.78, -0.09], [x + 0.03, y + 1.1, -0.09], 0.009, 0.009, BRASS, 6);
  p.box(m.metal, x + 0.03, y + 0.94, -0.075, 0.02, 0.12, 0.03, BRASS);
}
/** An arched window with its fan from the inside. open: without leaves; those of the entrance stand open. */
function fanlight(p, m, x, r, open) {
  const spring = 2.44, rise = 0.94, z = -0.115;
  p.add(m.wall, archTrim(r - 0.012, spring, rise, 0.172, 0.21).translate(x, 0, 0.05), '#f3e6cf');
  for (const s of [-1, 1]) {
    p.box(m.stone, x + s * (r + 0.08), spring, -0.03, 0.34, 0.13, 0.23, '#efe0c6', { r: 0.015 });
    p.box(m.matte, x + s * (r - 0.06), spring / 2, z, 0.1, spring, 0.05, GREEN);
  }
  p.box(m.matte, x, spring, z, 2 * r, 0.1, 0.06, GREEN);
  for (let i = 1; i < 8; i++) {
    const a = i * Math.PI / 8;
    p.rod(m.matte, [x, spring, z], [x + (r - 0.02) * Math.cos(a), spring + (rise - 0.02) * Math.sin(a), z], 0.023, 0.018, GREEN, 5);
  }
  if (open) return;
  for (let i = -1; i <= 1; i++) p.box(m.matte, x + i * r / 2, spring / 2, z, i ? 0.066 : 0.1, spring, 0.05, GREEN);
  for (const h of [0.14, 0.86, 1.65]) p.box(m.matte, x, h, z, 2 * r, h < 0.2 ? 0.26 : 0.07, 0.045, GREEN);
  for (const s of [-1, 1]) {
    p.rod(m.metal, [x + s * 0.09, 1.05, z + 0.03], [x + s * 0.09, 1.05, z + 0.075], 0.009, 0.009, BRASS, 6);
    p.rod(m.metal, [x + s * 0.09, 1.05, z + 0.075], [x + s * 0.2, 1.05, z + 0.075], 0.01, 0.01, BRASS, 6);
  }
}
/** A straight balcony door of the first floor, or its opening. */
function french(p, m, x, r, open = false) {
  const h = 2.65, z = -0.115;
  for (const s of [-1, 1]) {
    p.box(m.matte, x + s * (r + 0.075), h / 2, -0.03, 0.17, h, 0.2, CREAM);
    p.box(m.matte, x + s * (r - 0.055), h / 2, z, 0.1, h, 0.05, GREEN);
  }
  p.box(m.matte, x, h + 0.075, -0.03, 2 * r + 0.36, 0.17, 0.2, CREAM);
  p.box(m.matte, x, h + 0.175, 0, 2 * r + 0.46, 0.04, 0.24, CREAM);
  if (open) {
    for (const s of [-1, 1]) p.at(x + s * (r + 0.02), 0, -0.075, -s * 0.12, () => leaf(p, m, s * r / 2, r - 0.02, h - 0.05, GREEN, 3));
    return;
  }
  p.box(m.matte, x, h / 2, z, 0.1, h, 0.055, GREEN);
  for (const y of [0.2, 0.93, 1.8, h - 0.05]) p.box(m.matte, x, y, z, 2 * r, y < 0.3 ? 0.4 : 0.06, 0.045, GREEN);
  p.rod(m.metal, [x + 0.03, 1, z + 0.03], [x + 0.03, 1.5, z + 0.03], 0.009, 0.009, BRASS, 6);
}
/** A door leaf with raised panels on both sides, centred on x. */
export function leaf(p, m, x, a, h, tint, panels = 2) {
  const wood = board(m, tint), c = new THREE.Color(tint), dark = c.clone().multiplyScalar(0.72);
  p.box(wood, x, h / 2, 0, a, h, 0.042, tint);
  const q = (h - 0.16) / panels;
  for (let i = 0; i < panels; i++) for (const s of [-1, 1]) {
    const y = 0.1 + q * (i + 0.5);
    p.box(wood, x, y, s * 0.022, a - 0.2, q - 0.12, 0.006, dark);
    p.box(wood, x, y, s * 0.028, a - 0.28, q - 0.2, 0.014, tint, { r: 0.006 });
  }
}
/** The front door: two chestnut leaves, open towards the hall. */
function entrance(p, m) {
  for (const s of [-1, 1]) p.at(s * 1.24, 0, 18.02, -Math.PI / 2, () => {
    leaf(p, m, -0.655, 1.3, 2.37, '#a87249', 3);
    for (const z of [-1, 1]) {
      p.rod(m.metal, [-1.17, 0.94, z * 0.06], [-1.17, 1.3, z * 0.06], 0.011, 0.011, BRASS, 8);
      for (const y of [0.97, 1.27]) p.rod(m.metal, [-1.17, y, z * 0.02], [-1.17, y, z * 0.06], 0.008, 0.008, BRASS, 6);
      for (const y of [0.14, 2.24]) p.box(m.metal, -0.3, y, z * 0.025, 0.58, 0.05, 0.008, IRON);
    }
  });
  p.box(m.stone, 0, 0.012, -18.08, 2.62, 0.024, 0.36, '#dfc6a6');
}
const FLAT_DOWN = Math.PI / 2;
/** The shallow brick vault between two beams, as Catalan ceilings have them. */
function vault(p, m, a, b, from, to, y, rise) {
  const g = new THREE.PlaneGeometry(b - a, to - from, 8, 1).rotateX(FLAT_DOWN), { position: q, normal: n } = g.attributes, r = (b - a) / 2;
  for (let i = 0; i < q.count; i++) {
    const t = q.getX(i) / r, l = Math.hypot(1, 2 * rise * t / r);
    q.setY(i, y + rise * (1 - t * t));
    n.setXYZ(i, -2 * rise * t / r / l, -1 / l, 0);
  }
  p.add(m.roof, g.translate((a + b) / 2, 0, -(from + to) / 2), '#fffaf0', (v) => 0.8 + 0.22 * (1 - ((v.x - (a + b) / 2) / r) ** 2));
}
function beams(p, m, a, b, n, from, to, y, deep = 0.17) {
  const s = (b - a) / n;
  for (let i = 0; i < n; i++) {
    vault(p, m, a + i * s, a + (i + 1) * s, from, to, y - 0.105, 0.1);
    const x = a + (i + 0.5) * s, k = 0.88 + ((i * 7) % 5) * 0.05;
    p.box(m.wood, x + s / 2, y - deep / 2 - 0.01, -(from + to) / 2, 0.12, deep, to - from, new THREE.Color(CHESTNUT).multiplyScalar(k));
  }
  p.box(m.wood, a, y - deep / 2 - 0.01, -(from + to) / 2, 0.12, deep, to - from, CHESTNUT);
  for (const w of [from + 0.025, to - 0.025]) p.box(m.wood, (a + b) / 2, y - 0.07, -w, b - a, 0.15, 0.05, '#7a5236');
}
function floorPlane(p, mat, a, b, from, to, y, size = 2.4) {
  const g = new THREE.PlaneGeometry(b - a, to - from).rotateX(FLAT).translate((a + b) / 2, y, -(from + to) / 2), { position: q, uv } = g.attributes;
  for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / size, -q.getZ(i) / size);
  p.add(mat, g);
}
export function lowWalls(p, m) {
  const { side, front, wing, back, notch, mid } = IN, top = IN.low;
  for (const s of [-1, 1]) {
    p.at(s * side, 0, mid, -s * Math.PI / 2, () => {
      const x = (w) => -s * (w - mid), a = Math.min(x(wing), x(back)), b = Math.max(x(wing), x(back));
      p.add(m.wall, wallShape(a, b, top, WINDOWS.map((w) => ({ x: x(w), y: 0.72, w: 1.96, h: 2.11 }))), LIME);
      for (const w of WINDOWS) casement(p, m, x(w));
      for (const w of WINDOWS.slice(0, 2)) curtains(p, m, x(w), 0.98, 3.06, 0.5);
      skirting(p, m, a, b);
    });
    p.at(s * 8.55, 0, wing, Math.PI, () => {
      const a = s > 0 ? -2.49 : -2.67, b = s > 0 ? 2.67 : 2.49;
      p.add(m.wall, wallShape(a, b, top, [{ x: 0, r: 1.58, spring: 2.44, rise: 0.94 }]), LIME);
      fanlight(p, m, 0, 1.58, false);
      curtains(p, m, 0, 1.76, 3.52, 0.6);
      skirting(p, m, a, b, [[-1.76, 1.76]]);
    });
    p.at(s * notch, 0, (wing + front) / 2, s * Math.PI / 2, () => {
      p.add(m.wall, wallShape(-1.478, 1.478, top), LIME);
      skirting(p, m, -1.478, 1.478);
    });
  }
  p.at(0, 0, front, Math.PI, () => {
    const holes = [-3.8, 0, 3.8].map((x) => ({ x, r: 1.32, spring: 2.44, rise: 0.94 }));
    p.add(m.wall, wallShape(-notch, notch, top, holes), LIME);
    for (const x of [-3.8, 0, 3.8]) fanlight(p, m, x, 1.32, x === 0);
    skirting(p, m, -notch, notch, [-3.8, 0, 3.8].map((x) => [x - 1.49, x + 1.49]));
  });
  entrance(p, m);
  p.at(0, 0, back, 0, () => {
    p.add(m.wall, wallShape(-side, side, FLOOR, []), LIME);
    skirting(p, m, -side, -4.5);
    skirting(p, m, 4.5, side);
  });
}
export function lowCeiling(p, m) {
  const { side, front, wing, back, notch, low } = IN;
  for (const s of [-1, 1]) {
    const pair = (a, b) => s < 0 ? [-b, -a] : [a, b];
    beams(p, m,...pair(notch, side), 7, wing, back, low);
    beams(p, m,...pair(WELL.u, notch), 2, front, back, low);
    p.box(m.wood, s * (notch + side) / 2, low - 0.28, -front + 0.06, side - notch, 0.24, 0.24, '#7a5236');
    for (const u of [notch + 0.02, side - 0.02]) p.box(m.wood, s * u, low - 0.47, -front + 0.06, 0.34, 0.16, 0.22, '#7a5236', { r: 0.03 });
  }
  beams(p, m, -WELL.u, WELL.u, 12, front, WELL.from, low);
  p.box(m.wood, 0, low - 0.17, -WELL.from + 0.09, 2 * WELL.u + 0.5, 0.36, 0.18, '#7a5236');
}
export function lowFloor(p, m) {
  const { side, front, wing, back, notch } = IN;
  for (const s of [-1, 1]) floorPlane(p, m.floor, s < 0 ? -side - 0.02 : notch, s < 0 ? -notch : side + 0.02, wing - 0.2, back + 0.02, 0.012);
  floorPlane(p, m.floor, -notch, notch, front - 0.2, back + 0.02, 0.012);
  const lay = (u, w, nx, ny, a, b) => {
    const size = 0.2;
    p.box(m.matte, u, 0.009, -w, nx * size + 0.05, 0.014, ny * size + 0.05, '#5b3a2a');
    p.add(m.tile, tilePatch(nx, ny, size, carpet(nx, ny, a, b)).translate(-nx * size / 2, -ny * size / 2, 0).rotateX(FLAT).translate(u, 0.0175, -w));
  };
  lay(-6.6, 22.1, 31, 25);
  lay(0, 20.5, 11, 11, TILE.octagon, TILE.octagon);
}
/** Clay treads with a chestnut nosing, tiled risers, an iron rail; two niches under them for the wine and the firewood. */
export function stairs(p, d, m) {
  const n = 24, run = 9 / n, rise = FLOOR / n, deep = WELL.to - WELL.from;
  p.at(0, 0, WELL.from, 0, () => {
    const s = new THREE.Shape(), niches = [{ x: 0.55, r: 0.62, spring: 0.72, rise: 0.55 }, { x: 2.75, r: 0.84, spring: 1.2, rise: 0.74 }];
    s.moveTo(-4.5, 0);
    for (const o of niches) {
      s.lineTo(o.x - o.r, 0);
      s.lineTo(o.x - o.r, o.spring);
      s.absellipse(o.x, o.spring, o.r, o.rise, Math.PI, 0, true);
      s.lineTo(o.x + o.r, 0);
    }
    s.lineTo(4.5, 0);
    for (let i = n; i > 0; i--) {
      s.lineTo(-4.5 + i * run, i * rise);
      s.lineTo(-4.5 + (i - 1) * run, i * rise);
    }
    s.closePath();
    const g = new THREE.ShapeGeometry(s, 12), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
    p.add(m.wall, g, LIME);
    for (const o of niches) {
      p.add(m.wall, archTrim(o.r, o.spring, o.rise, 0.1, 0.03).translate(o.x, 0, 0.03), '#f0dfc4');
      const q = new THREE.Shape();
      q.moveTo(-o.r, 0);
      q.lineTo(-o.r, o.spring);
      q.absellipse(0, o.spring, o.r, o.rise, Math.PI, 0, true);
      q.lineTo(o.r, 0);
      const line = q.getPoints(10), long = 0.85, pos = [], idx = [];
      line.forEach((v, i) => {
        pos.push(v.x, v.y, 0, v.x, v.y, -long);
        if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
      });
      const side = new BufferGeometry();
      side.setAttribute('position', new Float32BufferAttribute(pos, 3));
      side.setAttribute('uv', new Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
      side.setIndex(idx);
      side.computeVertexNormals();
      const inside = (v) => 0.42 + 0.5 * Math.exp(v.z / 0.3);
      p.add(m.wall, side.translate(o.x, 0, 0), '#efdfc6', inside);
      p.add(m.wall, new THREE.ShapeGeometry(q, 10).translate(o.x, 0, -long), '#efdfc6', () => 0.46);
      p.add(m.floor, new THREE.PlaneGeometry(2 * o.r, long).rotateX(FLAT).translate(o.x, 0.014, -long / 2), '#a99a90');
    }
    for (let i = 0; i < n; i++) {
      const x = -4.5 + i * run, y = (i + 1) * rise;
      p.box(m.stone, x + run / 2 + 0.01, y - 0.016, -deep / 2 + 0.012, run + 0.02, 0.032, deep + 0.024, '#c98863');
      p.box(m.wood, x - 0.012, y - 0.018, -deep / 2 + 0.014, 0.05, 0.044, deep + 0.03, '#7d5438', { r: 0.012 });
    }
    const figure = [TILE.boat, TILE.fish, TILE.bird, TILE.lemon, TILE.sprig];
    for (let i = 0; i < n; i++) {
      const g2 = tilePatch(14, 1, deep / 14, (k) => (k * 5 + i * 3) % 7 === 0 ? [figure[(k + i) % 5], 0] : [TILE.diagonal, (k + i) % 2 ? 1 : 3], rise - 0.03);
      p.add(m.tile, g2.rotateY(-Math.PI / 2).translate(-4.5 + i * run - 0.001, i * rise, -deep));
    }
    p.at(4.5, 0, 0, Math.PI / 2, () => p.add(m.wall, wallShape(0, deep, FLOOR), LIME));
    p.box(m.matte, -2.6, 0.065, 0.011, 3.7, 0.13, 0.022, CREAM);
  });
  p.at(0, 0, 0, 0, () => {
    const size = 0.1875, rows = 6;
    for (let i = 0; i < n * 2; i++) {
      const y = Math.ceil((i + 1) / 2) * rise;
      const g = tilePatch(1, rows, size, (_i, j) => j === rows - 1 ? [TILE.wave, 0] : [TILE.glazed, 0]);
      p.add(m.tile, g.translate(-4.5 + i * size, y, -IN.back + 0.012));
    }
  });
  const slope = FLOOR / 9, hand = 0.96, z = -WELL.from - 0.1;
  p.rod(m.wood, [-4.62, hand + 0.06, z], [4.5, FLOOR + hand + 0.02, z], 0.034, 0.034, '#7d5438', 8);
  p.rod(m.metal, [-4.5, 0.32, z], [4.4, FLOOR + 0.18, z], 0.01, 0.01, IRON, 5);
  p.rod(m.metal, [-4.55, 0, z], [-4.55, 1.12, z], 0.028, 0.022, IRON, 10);
  d.ball(m.metal, -4.55, 1.17, z, 0.055, BRASS, [1, 1, 1], 14);
  for (let i = 0; i < n * 2; i++) {
    const x = -4.5 + (i + 0.5) * run / 2, y = Math.ceil((i + 1) / 2) * rise, top = hand + (x + 4.5) * slope;
    p.rod(m.metal, [x, y, z], [x, top, z], 0.0085, 0.0085, IRON, 5);
    if (i % 3 === 1) d.ball(m.metal, x, (y + top) / 2 + 0.05, z, 0.03, IRON, [1, 1.9, 1], 8);
  }
  p.rod(m.wood, [-4.4, 1.02, -29.74], [4.4, FLOOR + 0.92, -29.74], 0.026, 0.026, '#7d5438', 8);
  for (let i = 0; i < 6; i++) {
    const x = -4 + i * 1.6, y = 1.0 + (x + 4.5) * slope;
    d.rod(m.metal, [x, y - 0.02, -29.74], [x, y - 0.06, -29.83], 0.01, 0.01, BRASS, 6);
  }
}
/** The iron rail round the stairwell, upstairs. */
export function balustrade(p, m, d) {
  const bar = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.125);
    const at = (t, y) => [a[0] + (b[0] - a[0]) * t, y, -(a[1] + (b[1] - a[1]) * t)];
    p.rod(m.wood, at(0, 1.02), at(1, 1.02), 0.034, 0.034, '#7d5438', 8);
    for (const y of [0.09, 0.86]) p.rod(m.metal, at(0, y), at(1, y), 0.011, 0.011, IRON, 5);
    for (let i = 0; i <= n; i++) {
      const t = i / n, q = at(t, 0);
      p.rod(m.metal, at(t, 0.02), at(t, 0.98), 0.0085, 0.0085, IRON, 5);
      if (i % 3 === 1) d.ball(m.metal, q[0], 0.48, q[2], 0.03, IRON, [1, 1.9, 1], 8);
    }
  };
  bar([-4.5, 27.33], [4.5, 27.33]);
  bar([-4.52, 27.35], [-4.52, 29.8]);
  for (const [u, w] of [[-4.52, 27.33], [4.52, 27.33]]) {
    p.rod(m.metal, [u, 0, -w], [u, 1.06, -w], 0.024, 0.02, IRON, 10);
    d.ball(m.metal, u, 1.1, -w, 0.05, BRASS, [1, 1, 1], 14);
  }
  p.box(m.wall, 0, -0.16, -WELL.from - 0.008, 2 * WELL.u, 0.32, 0.02, LIME);
  for (const s of [-1, 1]) p.box(m.wall, s * WELL.u - s * 0.008, -0.16, -(WELL.from + WELL.to) / 2, 0.02, 0.32, WELL.to - WELL.from, LIME);
  p.box(m.wood, 0, 0.012, -WELL.from + 0.06, 2 * WELL.u + 0.2, 0.024, 0.14, '#8f6242');
}
/** A stepped moulding round a ceiling. */
function cornice(p, m, a, b, f, k, top) {
  for (const [h, out, y] of [[0.1, 0.05, 0.05], [0.05, 0.1, 0.025], [0.028, 0.15, 0.014]]) {
    for (const s of [-1, 1]) {
      p.box(m.roof, (a + b) / 2, top - y, -(s < 0 ? f + out / 2 : k - out / 2), b - a, h, out, '#fffaf0');
      p.box(m.roof, s < 0 ? a + out / 2 : b - out / 2, top - y, -(f + k) / 2, out, h, k - f, '#fffaf0');
    }
  }
}
export function highWalls(p, m) {
  const { side, front, wing, back, notch, mid, high: top } = IN;
  const rose = '#fdf3e8', sea = '#eef3ea';
  for (const s of [-1, 1]) {
    const tint = s < 0 ? rose : sea;
    p.at(s * side, 0, mid, -s * Math.PI / 2, () => {
      const x = (w) => -s * (w - mid), a = Math.min(x(wing), x(back)), b = Math.max(x(wing), x(back));
      p.add(m.wall, wallShape(a, b, top, WINDOWS.map((w) => ({ x: x(w), y: 0.72, w: 1.96, h: 2.11 }))), tint);
      for (const w of WINDOWS) casement(p, m, x(w));
      curtains(p, m, x(22.5), 0.98, 3.02, 0.5, s < 0 ? '#fff5e8' : '#f8faf0');
      if (s > 0) curtains(p, m, x(17.6), 0.98, 3.02, 0.5, '#f8faf0');
      skirting(p, m, a, b);
    });
    p.at(s * 8.55, 0, wing, Math.PI, () => {
      const a = s > 0 ? -2.49 : -2.67, b = s > 0 ? 2.67 : 2.49;
      p.add(m.wall, wallShape(a, b, top, [{ x: 0, r: 1.04, spring: 2.65, rise: 0 }]), tint);
      french(p, m, 0, 1.04);
      curtains(p, m, 0, 1.22, 3.05, 0.56, s < 0 ? '#fff5e8' : '#f8faf0');
      skirting(p, m, a, b, [[-1.2, 1.2]]);
    });
    p.at(s * notch, 0, (wing + front) / 2, s * Math.PI / 2, () => {
      p.add(m.wall, wallShape(-1.478, 1.478, top), tint);
      skirting(p, m, -1.478, 1.478);
    });
    const door = 23.475, from = front - 0.02, to = HEADBOARD + 0.2;
    for (const [u, turn, paint] of [[4.505, -s, LIME], [4.695, s, tint]]) {
      p.at(s * u, 0, door, turn * Math.PI / 2, () => {
        const x = (w) => turn * (w - door), a = Math.min(x(from), x(to)), b = Math.max(x(from), x(to));
        p.add(m.wall, wallShape(a, b, top, [{ x: 0, r: 0.875, spring: 2.5, rise: 0 }]), paint);
        for (const q of [-1, 1]) p.box(m.matte, q * 0.93, 1.25, 0.012, 0.13, 2.5, 0.03, CREAM);
        p.box(m.matte, 0, 2.565, 0.012, 1.99, 0.13, 0.03, CREAM);
        skirting(p, m, a, b, [[-0.99, 0.99]]);
      });
    }
    for (const q of [-1, 1]) p.box(m.matte, s * 4.6, 1.25, -door + q * 0.872, 0.19, 2.5, 0.016, CREAM);
    p.box(m.matte, s * 4.6, 2.496, -door, 0.19, 0.016, 1.75, CREAM);
    p.at(s * 4.78, 0, 24.36, 0, () => p.at(0, 0, 0.43, Math.PI / 2, () => {
      leaf(p, m, 0, 0.84, 2.46, CREAM, 3);
      for (const z of [-1, 1]) p.ball(m.metal, 0.35, 1.02, z * 0.055, 0.028, BRASS, [1, 1, 1], 10);
    }));
    const half = (side - 4.6) / 2, centre = s * (side + 4.6) / 2;
    p.at(centre, 0, HEADBOARD - 0.008, 0, () => {
      p.add(m.wall, wallShape(-half, half, top), tint);
      skirting(p, m, -half, half);
    });
    p.at(centre, 0, HEADBOARD + 0.208, Math.PI, () => {
      p.add(m.wall, wallShape(-half - 0.09, half + 0.09, top), LIME);
      skirting(p, m, -half, half);
    });
  }
  p.at(0, 0, front, Math.PI, () => {
    p.add(m.wall, wallShape(-notch, notch, top, [-3.8, 0, 3.8].map((x) => ({ x, r: 0.84, spring: 2.65, rise: 0 }))), LIME);
    for (const x of [-3.8, 0, 3.8]) french(p, m, x, 0.84, x === 0);
    skirting(p, m, -4.5, 4.5, [-3.8, 0, 3.8].map((x) => [x - 0.99, x + 0.99]));
  });
  p.at(0, 0, back, 0, () => {
    p.add(m.wall, wallShape(-side, side, top, [], 0), LIME);
    skirting(p, m, -side, -4.5);
    skirting(p, m, 4.5, side);
  });
  const [a, b] = [-side, -5.38], r = 0.7, x = -6.28;
  for (const [w, yaw, paint] of [[19.18, 0, '#f4efe4'], [19.38, Math.PI, rose]]) {
    p.at(x, 0, w, yaw, () => {
      const q = yaw ? -1 : 1, x0 = Math.min(q * (a - x), q * (b - x)), x1 = Math.max(q * (a - x), q * (b - x));
      p.add(m.wall, wallShape(x0, x1, top, [{ x: 0, r, spring: 2.1, rise: 0.42 }]), paint);
      if (yaw) {
        p.add(m.wall, archTrim(r - 0.01, 2.1, 0.42, 0.13, 0.25).translate(0, 0, 0.03), '#f7ecdc');
        skirting(p, m, x0, x1, [[-r - 0.12, r + 0.12]]);
      }
    });
  }
  p.box(m.wall, -5.385, top / 2, -19.28, 0.014, top, 0.2, rose);
}
export function highCeiling(p, m) {
  const { side, front, wing, back, notch, high: top } = IN;
  const flat = (a, b, f, k) => p.add(m.roof, new THREE.PlaneGeometry(b - a, k - f).rotateX(FLAT_DOWN).translate((a + b) / 2, top, -(f + k) / 2), '#fffaf0');
  for (const s of [-1, 1]) {
    const lay = (a, b, f, k) => {
      const [x0, x1] = s < 0 ? [-b, -a] : [a, b];
      flat(x0, x1, f, k);
      return [x0, x1, f, k];
    };
    lay(notch, side, wing, front);
    cornice(p, m,...lay(4.69, side, front, HEADBOARD), top);
    p.box(m.roof, s * (notch + side) / 2, top - 0.05, -wing - 0.05, side - notch, 0.1, 0.1, '#fffaf0');
    p.box(m.roof, s * (side - 0.05), top - 0.05, -(wing + front) / 2, 0.1, 0.1, front - wing, '#fffaf0');
    const [x0, x1] = s < 0 ? [-side, -4.5] : [4.5, side];
    beams(p, m, x0, x1, 9, HEADBOARD + 0.2, back, top, 0.15);
    p.turned(m.roof, s * 7.87, top - 0.035, -21.6, [[0, 0], [0.12, 0], [0.16, 0.012], [0.3, 0.012], [0.34, 0.03], [0.42, 0.034]], '#fffaf0', 32);
  }
  beams(p, m, -4.51, 4.51, 12, front, back, top, 0.15);
  p.box(m.wood, 0, top - 0.24, -HEADBOARD - 0.1, 9, 0.24, 0.2, '#7a5236');
}
export function highFloor(p, m) {
  const { side, front, wing, back, notch } = IN, y = 0.012;
  for (const s of [-1, 1]) {
    const lay = (a, b, f, k) => floorPlane(p, m.floor, s < 0 ? -b : a, s < 0 ? -a : b, f, k, y);
    if (s > 0) lay(notch, side + 0.02, wing - 0.1, front);
    lay(WELL.u, side + 0.02, front, back + 0.02);
  }
  floorPlane(p, m.floor, -WELL.u, WELL.u, front - 0.2, WELL.from, y);
  const size = 0.2, nx = 26, ny = 20;
  p.add(m.tile, tilePatch(nx, ny, size, () => [TILE.octagon, 0]).rotateX(FLAT).translate(-side - 0.02, y + 0.004, -15.2));
  p.box(m.stone, -6.28, y + 0.004, -19.28, 1.4, 0.02, 0.24, '#e9dcc8');
  const dado = (x0, n, x1 = 0) => {
    p.add(m.tile, tilePatch(n, 7, 0.17, (_i, j) => j === 6 ? [TILE.wave, 0] : [TILE.white, 0]).translate(x0, 0, 0.012), '#ffffff');
    p.box(m.stone, x0 + n * 0.17 / 2 + x1, 1.202, 0.014, n * 0.17, 0.024, 0.036, '#f3ece0', { r: 0.008 });
  };
  p.at(-side, 0, wing, Math.PI / 2, () => { dado(0, 8); dado(3.33, 3); });
  p.at(-side, 0, 19.18, 0, () => dado(0, 23));
  p.at(-notch, 0, front, -Math.PI / 2, () => dado(0, 17));
  p.at(-notch, 0, wing, Math.PI, () => dado(0, 8));
  p.at(-7.7 - 2.1, 0, wing, Math.PI, () => dado(0, 7));
}
