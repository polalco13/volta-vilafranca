// The outside of the office: steps, terrace, a front of glass under a frieze with the name in brass, awnings, hedges, and the cards of the three homes in the windows.
// Heights are counted from the floor. All that is plain wears the materials of the town (src/kit.js), so it has their weather and their nights; what is printed and what shines has two pictures of its own.
import * as THREE from 'three';
import { U } from '../data.js';
import { H } from '../land.js';
import { Pile, cropped, seeded } from '../tarongers/pile.js';
import { emblemRods, flat, flatName, plate, solidName } from './bench.js';
import { picture } from './finish.js';
import * as paint from './paint.js';
import { ORIGIN, PANEL, PAVED, RISE, TITLE, toWorld } from './site.js';

const STONE = 0xe9dcc4, JOINT = 0xae9d80, GRANITE = 0x9d8d76, FLOOR = 0xcbbca1, GREEN = 0x244d33, CLOTH = 0x2f6844, BRASS = 0xd6a552, LAMP = 0xffd6a0, IRON = 0x6d7571, HEDGE = [0x47622f, 0x3b5528, 0x55713a], HALF = Math.PI / 2, SIDES = [-1, 1];
/** The middles of the three panes of each window. */
const PANES = [3.1, 5, 6.9];

export function office(photos, owned) {
  const p = new Pile(), rnd = seeded(714);
  /** A box between two corners: u, height, w. */
  const slab = (slot, a, b, y, top, f, back, hex) => p.add(slot, new THREE.BoxGeometry(b - a, top - y, back - f).translate((a + b) / 2, (y + top) / 2, -(f + back) / 2), hex);
  const stone = (...o) => slab('stone', ...o, STONE), granite = (...o) => slab('stone', ...o, GRANITE), green = (...o) => slab('paint', ...o, GREEN), brass = (...o) => slab('gold', ...o, BRASS), floor = (...o) => slab('stone', ...o, FLOOR);
  const v = (u, y, w) => [u, y, -w], rod = (slot, a, b, r, hex, r1 = r, n = 8) => p.rod(slot, a, b, r, r1, hex, n);
  const art = (r, g) => p.add('art', cropped(g, paint.onFront(r))), glow = (k, g) => p.add('lit', cropped(g, paint.lit(k)));

  // Plinth, five steps, a terrace on both sides of them.
  granite(-9.05, 9.05, -2.6, -.07, 2.5, 15); floor(-9.09, 9.09, -.07, 0, 2.5, 15.04);
  for (let i = 0; i < 5; i++) {
    const y = -RISE * (4 - i) / 5; floor(-2.56, 2.56, y - .055, y, i * .5 - .03, (i + 1) * .5); granite(-2.56, 2.56, -2.2, y - .055, i * .5, (i + 1) * .5);
    slab('glow', -2.35, 2.35, y - .072, y - .06, i * .5 - .009, i * .5 + .001, LAMP); glow('step', flat(-2.3, 2.3, i * .5 - .03, (i + 1) * .5, y + .008));
  }
  // flags over the strip of grass between the pavement and the steps; each lies as the land does there
  for (let i = -4; i < 4; i++) for (let j = 0; j < 3; j++) { const u = (i + .5) * .7, w = -.22 - j * .44, y = H(...toWorld(u, w)) - H(...ORIGIN) - RISE - PAVED + .165; slab('stone', u - .343, u + .343, y - .3, y, w - .213, w + .213, j % 2 === (i & 1) ? FLOOR : 0xc2b298); }
  /** The joints of ashlar, 1.2 by 0.6 m, on a wall that starts at x = a and looks along +z of `turn`. */
  const ashlar = (a, b, place) => {
    const line = (x, y, w, h) => { const g = new THREE.PlaneGeometry(w, h).translate(x, y, .003); p.add('stone', place(g), JOINT); };
    for (let row = 0; row < 7; row++) { const y = .42 + row * .6; if (row) line((a + b) / 2, y, b - a, .012); for (let x = a + (row % 2 ? .6 : 1.2); x < b; x += 1.2) line(x, y + .3, .01, .6); }
  };
  for (const s of SIDES) {
    const x = 5.8 * s; granite(x - 3.24, x + 3.24, -2.6, -.07, .45, 2.5); floor(x - 3.27, x + 3.27, -.07, 0, .41, 2.5);
    // side wall with its base and pilasters
    slab('stone', s * 8.6 - .2, s * 8.6 + .2, 0, 4.25, 3, 14.6, STONE); ashlar(s > 0 ? 3 : -14.6, s > 0 ? 14.6 : -3, g => g.rotateY(s * HALF).translate(s * 8.8, 0, 0));
    for (const w of [3.42, 7, 10.6, 14.2]) stone(s * 8.84 - .08, s * 8.84 + .08, 0, 4.3, w - .32, w + .32);
    granite(s * 8.87 - .1, s * 8.87 + .1, 0, .42, 3.05, 14.85);
    for (const u of [s * 8.21, s * 1.75]) {
      stone(u - .36, u + .36, 0, 4.25, 2.57, 3.44); granite(u - .41, u + .41, 0, .3, 2.48, 3.46); brass(u - .39, u + .39, .3, .324, 2.485, 2.575);
      for (const [y, top, out] of [[3.88, 3.93, .03], [3.98, 4.06, .035], [4.06, 4.25, .07]]) stone(u - .36 - out, u + .36 + out, y, top, 2.57 - out, 3.44 + out);
      for (let i = -3; i <= 3; i++) p.add('stone', new THREE.CylinderGeometry(.04, .04, 3.5, 6, 1, true, -HALF, Math.PI).translate(u + i * .094, 2.1, -2.572), STONE);
    }
  }
  stone(-8.8, 8.8, 0, 4.3, 14.4, 14.78); ashlar(-8.8, 8.8, g => g.rotateY(Math.PI).translate(0, 0, -14.78)); granite(-8.97, 8.97, 0, .42, 14.7, 14.86);
  for (const u of [-8.55, -2.9, 2.9, 8.55]) stone(u - .32, u + .32, 0, 4.3, 14.7, 14.85);

  // Architrave, frieze and cornice with its parapet: one profile led round the house.
  moulding(p, 'stone', STONE, -9.24, 9.24, 1.87, 15.24, [[-.13, 4.3], [-.13, 4.2], [.02, 4.2], [.02, 4.38], [.05, 4.41], [.05, 4.52], [.09, 4.56], [.09, 4.61], [0, 4.61], [0, 5.74], [.05, 5.78], [.05, 5.86], [.11, 5.94], [.23, 6.03], [.26, 6.08], [.26, 6.27], [-.28, 6.27], [-.28, 5.9]]);
  p.add('stone', new THREE.PlaneGeometry(18.4, 13.3).rotateX(HALF).translate(0, 4.3, -8.555), STONE); p.add('stone', flat(-9, 9, 2.1, 15, 5.95), 0x9c968a);
  p.add('timber', new THREE.PlaneGeometry(18.1, .97).rotateX(HALF).translate(0, 4.215, -2.465), 0xa8794f); for (let i = 1; i < 6; i++) slab('matte', -9.05, 9.05, 4.209, 4.214, 1.98 + i * .16, 1.988 + i * .16, 0x3a2414);
  // The sign: a panel of green lacquer in brass, the emblem and the name on it.
  const { half, y0, y1, w: front } = PANEL; green(-half, half, y0, y1, front, 1.9); for (const y of [y0, y1]) brass(-half - .025, half + .025, y - .0175, y + .0175, front - .025, front + .025); for (const s of SIDES) brass(s * half - .0175, s * half + .0175, y0, y1, front - .025, front + .025);
  p.add('gold', solidName(TITLE.cap, .045).translate(TITLE.nameU, TITLE.base, -front + .03), BRASS); emblemRods(g => p.add('gold', g.translate(TITLE.emblemU, TITLE.emblemY, -front + .05), BRASS), TITLE.mark, .021);
  glow('halo', plate(half * 2 - .04, y1 - y0 - .03, 0, (y0 + y1) / 2, front - .004)); p.add('gold', flatName(.15).translate(0, 3.69, -2.995), BRASS);
  slab('glow', -9, 9, 4.185, 4.199, 1.92, 1.955, LAMP);

  const sconce = (u, w, y, turn) => {
    const sin = Math.sin(turn), cos = Math.cos(turn), at = (d, h) => [u + sin * d, y + h, -w + cos * d]; p.add('gold', new THREE.BoxGeometry(.11, .3, .02).rotateY(turn).translate(...at(.01, 0)), BRASS); rod('gold', at(0, 0), at(.09, 0), .016, BRASS, .016, 6); rod('gold', at(.1, -.19), at(.1, .19), .056, BRASS, .056, 12);
    for (const s of SIDES) rod('glow', at(.1, s * .186), at(.1, s * .215), .05, LAMP, .044, 12); glow('cone', new THREE.PlaneGeometry(1.25, 2.75).rotateY(turn).translate(...at(.012, 0)));
  };
  for (const s of SIDES) {
    const mid = s * 5, bed = mid + s * .75;
    p.add('gold', flatName(.34, 2).rotateY(s * HALF).translate(s * 9.255, 5.01, -8.55), BRASS); for (const u of [s * 8.21, s * 1.75]) sconce(u, 2.52, 2.72, 0); for (const w of [7, 10.6]) sconce(s * 8.92, w, 2.9, s * HALF);
    // Window: glass between green bars.
    p.add('clear', plate(5.74, 4, mid, 2.2, 3.012), 0xc6d8d4); green(mid - 2.89, mid + 2.89, 0, .27, 2.93, 3.1); green(mid - 2.89, mid + 2.89, 4.02, 4.3, 2.93, 3.1); for (const u of [2.14, 4.05, 5.95, 7.86]) green(s * u - .032, s * u + .032, .27, 4.02, 2.94, 3.09); green(mid - 2.86, mid + 2.86, 3.42, 3.485, 2.95, 3.08); brass(mid - 2.85, mid + 2.85, .27, .286, 2.93, 2.98);
    // Glass doors that stand open.
    p.add('clear', plate(1.3, 3.3, 1.37 * s, 1.72, 3.68, HALF), 0xc6d8d4); for (const w of [3.045, 4.32]) green(s * 1.37 - .027, s * 1.37 + .027, 0, 3.42, w - .04, w + .04); for (const [y, top] of [[0, .24], [3.33, 3.42]]) green(s * 1.37 - .027, s * 1.37 + .027, y, top, 3, 4.36); green(s * 1.39 - .04, s * 1.39 + .04, 3.42, 4.3, 2.94, 3.09);
    for (const side of SIDES) { const u = s * 1.37 + side * .055; rod('gold', v(u, .72, 4.18), v(u, 2.02, 4.18), .017, BRASS); for (const y of [.86, 1.88]) rod('gold', v(u, y, 4.18), v(s * 1.37, y, 4.18), .01, BRASS, .01, 6); }
    art(paint.ART.door, plate(.76, .825, s * 1.355, 1.55, 3.62, -s * HALF));
    awning(p, mid - 2.88, mid + 2.88); green(mid - 2.92, mid + 2.92, 4.1, 4.27, 1.73, 1.88); rod('gold', v(mid - 2.9, 3.675, .795), v(mid + 2.9, 3.675, .795), .02, BRASS, .02, 6); brass(mid - 2.885, mid + 2.885, 3.421, 3.439, .767, .783); for (const u of [2.17, 7.83]) rod('paint', v(s * u, 3.3, 2.7), v(s * u, 3.66, .82), .012, GREEN, .012, 6);
    art(s < 0 ? paint.ART.left : paint.ART.right, plate(2.9, .226, mid, 3.545, .764));
    // The three homes hang on wires on both sides: from the right window one reads the same row again with other photographs.
    PANES.forEach((pane, i) => {
      const u = s * pane; brass(u - .675, u + .675, 1.004, 2.556, 3.682, 3.718); art(paint.ART.card(s < 0 ? 2 - i : i, s < 0 ? 0 : 1), plate(1.3, 1.5, u, 1.78, 3.679)); art(paint.ART.back, plate(1.31, 1.512, u, 1.78, 3.721, Math.PI));
      for (const d of [-.56, .56]) { rod('metal', v(u + d, 2.55, 3.7), v(u + d, 4.25, 3.7), .004, IRON, .004, 4); rod('metal', v(u + d, .02, 3.7), v(u + d, 1.01, 3.7), .004, IRON, .004, 4); }
    });
    for (const u of [...PANES, 8.75]) { rod('glow', v(s * u, 4.2, 2.62), v(s * u, 4.212, 2.62), .055, LAMP, .055, 12); glow('pool', flat(s * u - .95, s * u + .95, 1.35, 2.52, .012)); } glow('window', flat(mid - 3.2, mid + 3.2, .5, 2.5, .01)); rod('glow', v(s * .8, 4.2, 2.5), v(s * .8, 4.212, 2.5), .055, LAMP, .055, 12);
    // Hedge, a clipped tree by the steps, a strelitzia at the corner.
    green(bed - 1.6, bed + 1.6, .03, .42, .5, .86); brass(bed - 1.615, bed + 1.615, .39, .41, .4875, .8725); slab('leaf', bed - 1.52, bed + 1.52, .4, .6, .55, .81, HEDGE[1]); for (let i = 0; i < 17; i++) p.add('leaf', bush(.185 + (i * 7 % 4) * .008, 1, i + s).scale(1, .9, .98).translate(bed - 1.44 + i * .18, .49 + (i * 5 % 3) * .014, -.68 - (i % 2) * .012), HEDGE[i % 3]);
    const t = s * 3; green(t - .28, t + .28, .03, .52, .74, 1.3); green(t - .24, t + .24, 0, .03, .78, 1.26); brass(t - .29, t + .29, .489, .511, .73, 1.31); rod('timber', v(t, .5, 1.02), v(t, 1.3, 1.02), .02, 0x6d5842, .018, 6); p.add('leaf', bush(.31, 3, t).translate(t, .8, -1.02), HEDGE[0]); p.add('leaf', bush(.19, 2, t + 1).translate(t, 1.25, -1.02), HEDGE[2]);
    strelitzia(p, 8.32 * s, 1.36, 1.22);
    for (const w of [5.2, 8.8, 12.4]) blindWindow(p, s * 8.8, w, s * HALF);
  }
  for (const u of [-5.7, 0, 5.7]) blindWindow(p, u, 14.78, Math.PI);
  green(-1.39, 1.39, 3.42, 3.5, 2.94, 3.09); green(-1.39, 1.39, 4.02, 4.3, 2.94, 3.09); p.add('clear', plate(2.78, .6, 0, 3.76, 3.012), 0xc6d8d4); brass(-1.32, 1.32, 0, .007, 2.57, 3.47); granite(-1.29, 1.29, .001, .011, 2.6, 3.44);
  // The hours beside the door, the letter box on its other side.
  art(paint.ART.plate, plate(.42, .588, 1.75, 1.62, 2.462)); brass(1.53, 1.97, 1.316, 1.924, 2.464, 2.5); brass(-1.92, -1.58, 1.2, 1.42, 2.47, 2.5); green(-1.88, -1.62, 1.33, 1.36, 2.464, 2.48); emblemRods(g => p.add('gold', g.translate(-1.75, 1.56, -2.5), BRASS), .2, .005, 5);
  banner(p, art, rod, v, -8.62); roof(p, slab, rod, v);
  // The light of the windows on the pavement, which follows the land.
  const spill = new THREE.PlaneGeometry(17.2, 3.5, 24, 7).rotateX(-HALF).translate(0, 0, 1.35), q = spill.attributes.position, base = H(...ORIGIN) + PAVED + RISE; for (let i = 0; i < q.count; i++) q.setY(i, H(...toWorld(q.getX(i), -q.getZ(i))) + PAVED - base + .02); glow('spill', spill);

  // ---- what is not of the town
  const maps = [picture(paint.front(photos, owned)), picture(paint.lights())], ink = new THREE.MeshStandardMaterial({ map: maps[0], emissiveMap: maps[0], emissive: 0xffffff, alphaTest: .4, roughness: .5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const shine = new THREE.MeshBasicMaterial({ map: maps[1], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); shine.userData.noShadow = true; ink.name = 'agency front'; shine.name = 'agency lights';
  const own = [['art', ink], ['lit', shine]].map(([slot, m]) => { const g = join(p.parts.get(slot)); p.parts.delete(slot); const o = new THREE.Mesh(g, m); o.castShadow = false; o.receiveShadow = m === ink; return o; });
  own[1].renderOrder = 2; let was = -1;
  return {
    parts: Object.fromEntries([...p.parts].map(([slot, G]) => [slot, G.map(g => g.toNonIndexed())])), own,
    update() { const n = U.uNight.value; if (Math.abs(n - was) < .01) return; was = n; ink.emissiveIntensity = .04 + .6 * n; shine.color.setScalar(.95 * n); own[1].visible = n > .02; },
    /** The cards again, when a home was sold. */
    sold(ids) { const c = paint.front(photos, ids); maps[0].image.getContext('2d').drawImage(c, 0, 0); maps[0].needsUpdate = true; },
    dispose() { ink.dispose(); shine.dispose(); for (const t of maps) t.dispose(); },
  };
}

/** Loose triangles, each with a flat face. */
function loose(pos) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return g; }

/** Several shapes with corners, normals and places in a picture as one. */
function join(G) {
  const L = G.map(g => g.index ? g.toNonIndexed() : g), g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const A = new Float32Array(L.reduce((s, q) => s + q.attributes.position.count * n, 0)); let o = 0; for (const q of L) { A.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(A, n)); }
  return g;
}

/** profile: [how far out, height] from the bottom up, led round a rectangle with its corners mitred. */
function moulding(p, slot, hex, a, b, f, back, profile) {
  const pos = [], at = o => [[a - o, o - f], [b + o, o - f], [b + o, -back - o], [a - o, -back - o]];
  for (let i = 1; i < profile.length; i++) {
    const [o0, y0] = profile[i - 1], [o1, y1] = profile[i], q = at(o0), r = at(o1);
    for (let j = 0; j < 4; j++) { const n = (j + 1) % 4; pos.push(q[j][0], y0, q[j][1], q[n][0], y0, q[n][1], r[n][0], y1, r[n][1], q[j][0], y0, q[j][1], r[n][0], y1, r[n][1], r[j][0], y1, r[j][1]); }
  }
  p.add(slot, loose(pos), hex);
}

/** Striped cloth that hangs a little between its two rods, with a straight valance. */
function awning(p, a, b) {
  const line = Array.from({ length: 6 }, (_, i) => { const e = i / 5; return [1.76 - .97 * e, 4.17 - .48 * e - .05 * Math.sin(Math.PI * e)]; }), n = 12, dark = new THREE.Color(CLOTH).multiplyScalar(.62); line.push([.785, 3.43]);
  for (let s = 0; s < n; s++) {
    const l = a + (b - a) * s / n, r = a + (b - a) * (s + 1) / n, pos = []; for (let i = 1; i < line.length; i++) { const [w0, y0] = line[i - 1], [w1, y1] = line[i]; pos.push(l, y1, -w1, r, y1, -w1, r, y0, -w0, l, y1, -w1, r, y0, -w0, l, y0, -w0); }
    for (let i = pos.length - 9; i >= 0; i -= 9) for (const j of [0, 6, 3]) pos.push(pos[i + j], pos[i + j + 1] - .004, pos[i + j + 2]); // the same from below
    p.add('cloth', loose(pos), s % 2 ? dark : CLOTH);
  }
}

/** Clipped box: a ball with bumps, so that its edge is no circle. */
function bush(r, detail, seed) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, n = Math.sin(x * 9.1 + seed) * Math.sin(y * 8.3 + seed * 2) * Math.sin(z * 9.7 - seed) + .6 * Math.sin(x * 21 + z * 17 + y * 19 + seed); p.setXYZ(i, p.getX(i) * (1 + n * .05), p.getY(i) * (1 + n * .05), p.getZ(i) * (1 + n * .05)); }
  return g;
}

/** Wide leaves that open and bend, in a round pot. */
function strelitzia(p, u, w, scale) {
  const drum = (slot, y, h, r0, r1, hex) => p.add(slot, new THREE.CylinderGeometry(r1, r0, h, 24).translate(u, y + h / 2, -w), hex); drum('paint', 0, .64, .25, .33, GREEN); drum('paint', .6, .07, .355, .355, GREEN); drum('gold', .575, .026, .345, .345, BRASS); drum('matte', .668, .006, .33, .33, 0x33241a);
  for (let i = 0; i < 17; i++) {
    const n = 8, a = i * 2.4 + u, inner = 1 - i / 17, tall = (.82 + inner * .62 + (i % 3) * .07) * scale, reach = (.24 + (1 - inner) * .62) * scale, droop = (.1 + (1 - inner) * .5) * scale, wide = (.105 + (i % 4) * .013) * scale, c = Math.cos(a), s = Math.sin(a), pos = [], uv = [], idx = [];
    for (let j = 0; j <= n; j++) {
      const e = j / n, blade = Math.max(0, (e - .34) / .66), half = .011 * scale + wide * Math.sin(Math.PI * blade ** .82) ** .8, out = reach * e ** 1.7 + .05, y = .64 + tall * e - droop * e ** 3.2, fold = half * .34;
      for (const f of [-1, 0, 1]) { const o = out - Math.abs(f) * fold * .5; pos.push(u + c * o - s * half * f, y + Math.abs(f) * fold, -w + s * o + c * half * f); uv.push(.5 + f / 2, e); } if (j < n) for (const o of [0, 1]) { const q = j * 3 + o; idx.push(q, q + 1, q + 4, q, q + 4, q + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); p.add('leaf', g, [0x3f7a48, 0x356b3e, 0x4c8850][i % 3]);
  }
}

/** Closed shutters on a wall that looks towards `turn`. */
function blindWindow(p, u, w, turn) {
  const box = (slot, hex, x, y, z, a, b, c, tilt = 0) => p.add(slot, new THREE.BoxGeometry(a, b, c).rotateX(tilt).translate(x, y, z).rotateY(turn).translate(u, 0, -w), hex);
  box('stone', STONE, 0, 3.08, .05, 1.5, .16, .16); box('stone', STONE, 0, .86, .06, 1.5, .1, .2);
  for (const s of SIDES) {
    box('stone', STONE, s * .64, 1.96, .03, .16, 2.12, .09); box('paint', GREEN, s * .282, 1.95, .012, .54, 2.08, .03); for (const x of [.03, .53]) box('paint', GREEN, s * x, 1.95, .035, .055, 2.08, .04); for (const y of [.95, 1.95, 2.95]) box('paint', GREEN, s * .282, y, .035, .5, .08, .04);
    for (let i = 0; i < 18; i++) box('paint', GREEN, s * .282, 1.04 + i * .107, .032, .45, .075, .008, -.6);
  }
}

/** A sign in the shape of a doorway, across the pavement: one reads it walking along the avenue. */
function banner(p, art, rod, v, u) {
  const half = .42, top = 1.25, w = 1.2, y = 4.28, shape = new THREE.Shape(); shape.moveTo(-half, 0); shape.lineTo(half, 0); shape.lineTo(half, top - half); shape.absarc(0, top - half, half, 0, Math.PI, false); shape.lineTo(-half, 0);
  p.add('paint', new THREE.ExtrudeGeometry(shape, { depth: .06, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -.03).rotateY(HALF).translate(u, y, -w), GREEN);
  for (const s of SIDES) { const face = new THREE.ShapeGeometry(shape, 10), uv = face.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + half) / (half * 2), uv.getY(i) / top); art(paint.ART.banner, face.rotateY(s * HALF).translate(u + s * .032, y, -w)); }
  const edge = shape.getPoints(10).map(q => [u, q.y + y, -w - q.x]); for (let i = 1; i < edge.length; i++) if (Math.hypot(edge[i][1] - edge[i - 1][1], edge[i][2] - edge[i - 1][2]) > .001) rod('gold', edge[i - 1], edge[i], .034, BRASS, .034, 6);
  const arm = y + top + .1; rod('gold', v(u, arm, 1.88), v(u, arm, .72), .018, BRASS); rod('gold', v(u, y + top + .02, 1.2), v(u, arm, 1.2), .012, BRASS, .012, 6); p.ball('gold', u, arm, -.72, .034, BRASS); for (const h of [.25, .75]) rod('gold', v(u, y + h, 1.88), v(u, y + h, w + half), .014, BRASS, .014, 6);
}

/** Air conditioning, a duct, vents and solar panels, for whoever flies over. */
function roof(p, slab, rod, v) {
  const y = 5.96, iron = (...o) => slab('metal', ...o, IRON);
  for (const u of [-5.6, -3.7]) { iron(u - .75, u + .75, y + .08, y + 1.16, 11.45, 12.35); slab('paint', u - .65, u + .65, y + .19, y + 1.05, 11.425, 11.455, GREEN); rod('metal', v(u, y + 1.16, 11.9), v(u, y + 1.22, 11.9), .38, IRON, .38, 18); }
  iron(-2.95, -.25, y + .2, y + .64, 11.65, 12.15); iron(-.55, -.05, y + .2, y + .64, 7.7, 12.1); iron(4.95, 6.25, y, y + .6, 11.95, 13.25); slab('paint', 4.9, 6.3, y + .6, y + .66, 11.9, 13.3, GREEN);
  for (const [u, w, h] of [[2.4, 12.8, .7], [3.1, 13.1, .5], [-7.7, 13.4, .9]]) { rod('metal', v(u, y, w), v(u, y + h, w), .07, IRON); rod('metal', v(u, y + h, w), v(u, y + h + .06, w), .13, IRON, .1); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { p.add('paint', new THREE.BoxGeometry(1.02, .04, 1.62).rotateX(-.42).translate(2.5 + i * 1.08, y + .42, -(5.2 + r * 2.5)), 0x1b2c3a); iron(2.475 + i * 1.08, 2.525 + i * 1.08, y, y + .68, 4.535 + r * 2.5, 4.585 + r * 2.5); }
}
