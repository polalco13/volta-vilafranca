// The table with the three homes. Each is the model that stands in the city, seen through the wrong end of a telescope: src/models for the two houses, src/penthouse for the flat on its shortened tower.
import * as THREE from 'three';
import { compile } from '../kit.js';
import { FLAT, melt, put, seeded } from '../tarongers/pile.js';
import { Bench, SLOTS } from './bench.js';
import { HOMES } from './homes.js';
import { PRINT, at } from './paint.js';
import { TABLE } from './site.js';

const { hu: HX, hw: HZ, top: TOP } = TABLE, DEEP = 1.06, BACK = -0.17, HIGH = 0.05, LIFT = 0.022;
/** One plinth each: its middle and width along the table, metres of the city in a metre of the table, which place of the house lies in the middle, and how deep its ground goes. */
const PLINTHS = { tarongers: [-0.95, 0.9, 38.9, 0, -15.3, 1.75], 'atic-gracia': [-0.09, 0.6, 80, 0, 0, 0.9], 'villa-lorda': [0.86, 1.08, 54.9, 21.5, -20.5, 0.9] };
/** How the camera looks at one home, or at the whole table: the point, turn and tilt in degrees, distance. */
const SHOTS = { tarongers: [[-0.95, 0.96, -0.1], -22, 33, 1.28], 'atic-gracia': [[-0.09, 1.25, -0.1], -31, 34, 1.36], 'villa-lorda': [[0.84, 1, -0.12], -23, 33, 1.36], table: [[-0.02, 1.04, -0.05], -25, 27, 2.95] };
/** What the materials of the town turn into at this size. Glass is painted. */
const AS = { leaf: 'leaf', gold: 'brass', glow: 'light', water: 'gloss', window: 'gloss', pane: 'gloss', clear: 'gloss', glass: 'gloss', extra: null };

/** Eye and aim, in the frame of the office: [u, y, w]. */
export function shotOf(home) {
  const [a, yaw, pitch, d] = SHOTS[home] ?? SHOTS.table, y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, e = [a[0] + d * Math.sin(y) * Math.cos(p), a[1] + d * Math.sin(p), a[2] + d * Math.cos(y) * Math.cos(p)];
  return { eye: [TABLE.u + e[0], e[1], TABLE.w - e[2]], at: [TABLE.u + a[0], a[1], TABLE.w - a[2]] };
}

/** make(): a fresh material of the room; sheet: the one with the pictures. */
export async function maquette(make, sheet, rest) {
  const root = new THREE.Group(), table = new Bench(), homes = []; root.name = 'agency maquette'; let triangles = 0;
  body(table); await rest();
/** The light of the room asks for places in the frame of the office. */
  const mesh = (L, mat) => { const m = new THREE.Mesh(melt(L, SLOTS).translate(TABLE.u, 0, -TABLE.w), mat); m.receiveShadow = true; root.add(m); triangles += m.geometry.index.count / 3; return m; };
  for (const { id } of HOMES) {
    const p = new Bench(), [x, wide, scale, cx, cz, low] = PLINTHS[id], half = wide / 2, k = 1 / scale;
    p.box('light', x, TOP - 0.009, BACK, wide - 0.028, 0.042, DEEP - 0.028); p.box('walnut', x, TOP + 0.031, BACK, wide, 0.038, DEEP, '#f0e2d2'); p.box('brass', x, TOP + 0.03, BACK, wide + 0.003, 0.004, DEEP + 0.003);
    const own = new THREE.Matrix4().makeScale(k, k, k).setPosition(x - cx * k, TOP + HIGH - 0.004 + low * k, BACK - cz * k), ground = { x0: cx - (half - 0.02) * scale, x1: cx + (half - 0.02) * scale, z0: cz - (DEEP / 2 - 0.02) * scale, z1: cz + (DEEP / 2 - 0.02) * scale };
    p.frame = own.clone(); await SITES[id](p, ground, rest); const material = make(); homes.push({ id, material, mesh: mesh([...p.parts], material), glow: 1, up: 0 }); await rest();
    const z = BACK + DEEP / 2 + 0.095, y = TOP + 0.062, i = HOMES.findIndex(h => h.id === id);
    table.box('walnut', x, y - 0.006, z, 0.436, 0.01, 0.136, '#8a6a52', { turn: [Math.PI / 2 - 0.9, 0, 0] }); table.sheet('prints', at(PRINT.plate, i, 3), 0.42, 0.12, put(x, y + 0.002, z + 0.002, -0.9)); for (const e of [-1, 1]) table.rod('brass', [x + e * 0.15, TOP, z - 0.03], [x + e * 0.15, y - 0.008, z - 0.018], 0.006);
  }
  const prints = table.parts.get('prints'); table.parts.delete('prints'); mesh([...table.parts], make()); mesh([['prints', prints]], sheet);
  let chosen;
  return {
    root, triangles,
    /** The home one talks about rises a little and gets the light; without one all three have the same. */
    choose(id) { chosen = id; },
    update(dt) { const k = 1 - Math.exp(-dt * 7.5); for (const h of homes) { h.glow += ((chosen ? h.id === chosen ? 1.25 : 0.5 : 1) - h.glow) * k; h.up += ((h.id === chosen ? LIFT : 0) - h.up) * k; h.mesh.position.y = h.up; h.material.color.setScalar(3 * h.glow); } },
    dispose() { root.traverse(o => { if (o.material && o.material !== sheet) o.material.dispose(); }); },
  };
}

/** Plan drawers of walnut, ends of green reeds, a top of pale lacquer with a line of brass. */
function body(p) {
  const X = HX - 0.11, Z = HZ - 0.11, y0 = 0.09, y1 = TOP - 0.075, green = '#1f5247';
  p.box('matte', 0, y0 / 2, 0, 2 * X - 0.14, y0, 2 * Z - 0.14, '#1d1712'); p.box('brass', 0, y0 + 0.009, 0, 2 * X + 0.008, 0.018, 2 * Z + 0.008); p.box('walnut', 0, (y0 + y1) / 2 + 0.009, 0, 2 * X, y1 - y0 - 0.018, 2 * Z, '#c0a088');
  p.box('matte', 0, TOP - 0.062, 0, 2 * X - 0.04, 0.026, 2 * Z - 0.04, '#2a211a'); p.box('gloss', 0, TOP - 0.025, 0, 2 * HX, 0.05, 2 * HZ, '#efe6d6'); p.box('brass', 0, TOP - 0.025, 0, 2 * HX + 0.003, 0.01, 2 * HZ + 0.003); p.box('light', 0, TOP - 0.052, 0, 2 * X + 0.06, 0.004, 2 * Z + 0.06);
  const from = y0 + 0.045, h = (y1 - from - 0.02) / 4, w = (2 * X - 0.09) / 2;
  for (const side of [0, Math.PI]) p.at(0, 0, 0, side, () => { for (let c = 0; c < 2; c++) for (let r = 0; r < 4; r++) {
    const x = -X + 0.045 + w * (c + 0.5), y = from + h * (r + 0.5); p.box('walnut', x, y, Z + 0.008, w - 0.016, h - 0.012, 0.016, ['#e6d6c6', '#d8c8b8', '#f0e2d2'][(r * 2 + c) % 3]);
    for (const e of [-1, 1]) p.box('brass', x + e * w * 0.27, y, Z + 0.025, 0.09, 0.024, 0.018); p.box('brass', x, y, Z + 0.0175, 0.1, 0.044, 0.003); p.box('matte', x, y, Z + 0.0198, 0.086, 0.03, 0.0015, '#f5ecd9');
  } });
  for (const e of [-1, 1]) { p.box('brass', e * X, (y0 + y1) / 2, 0, 0.012, y1 - y0 - 0.07, 2 * Z - 0.1); const n = 34, step = (2 * Z - 0.13) / n; for (let i = 0; i < n; i++) { const z = -Z + 0.065 + step * (i + 0.5); p.rod('gloss', [e * (X + 0.008), y0 + 0.06, z], [e * (X + 0.008), y1 - 0.03, z], step * 0.46, step * 0.46, green, 6); } }
  // what an architect leaves behind: two rolled plans, a ruler, a pencil
  for (const [z, r, long, x] of [[0.8, 0.02, 0.5, 0.02], [0.757, 0.022, 0.44, 0.05]]) { p.rod('matte', [x - long / 2, TOP + r, z], [x + long / 2, TOP + r, z], r, r, '#fbf7ec', 12); p.rod('matte', [x + 0.06, TOP + r, z], [x + 0.075, TOP + r, z], r + 0.0012, r + 0.0012, '#24695a', 12); }
  p.rod('matte', [0.9, TOP + 0.008, 0.81], [1.22, TOP + 0.008, 0.77], 0.016, 0.016, '#fdfaf2', 3); p.rod('matte', [0.98, TOP + 0.0045, 0.86], [1.15, TOP + 0.0045, 0.85], 0.0045, 0.0045, '#e2b43c', 6);
}

const box = (p, slot, g, y0, y1, w0, w1, hex) => p.add(slot, new THREE.BoxGeometry(g.x1 - g.x0, y1 - y0, w1 - w0).translate((g.x0 + g.x1) / 2, (y0 + y1) / 2, -(w0 + w1) / 2), hex);
/** Pavement and road before a house that begins at w = 0. */
function street(p, g, y) { box(p, 'matte', g, y - 0.3, y, -2.6, 0, '#dcd4c4'); box(p, 'matte', g, y - 0.3, y - 0.12, -g.z1, -2.6, '#8d8982'); for (let x = g.x0 + 2; x < g.x1 - 2; x += 4) p.add('matte', new THREE.BoxGeometry(2, 0.02, 0.25).translate(x + 1, y - 0.1, (g.z1 + 2.6) / 2), '#f6f1e4'); }
/** A house of the city, in its own frame. */
async function house(p, name, rest) {
  const { build } = await name(), c = await compile({ build: k => build(k, 0, { miniature: true }) }, 0, rest);
  for (const { slot, geo, joint } of c.list) {
    const to = slot in AS ? AS[slot] : 'matte'; if (!to || joint !== 'house') continue; const g = geo.index ? geo.toNonIndexed() : geo, C = g.attributes.color, glass = slot === 'clear' || slot === 'glass' || slot === 'window' || slot === 'pane';
    if (!C) continue; if (glass && C.getX(0) + C.getY(0) + C.getZ(0) < 0.001) continue; // a painted shadow
    model(p, to, g, glass ? [0.09, 0.16, 0.2] : null);
  }
}
/** Puts a finished shape with its own colours into the pile, moved to the table. */
function model(p, slot, g, ink) {
  const { position: P, normal: N, color: C } = g.attributes, n = P.count, q = new THREE.BufferGeometry(), a = new Float32Array(n * 3), b = new Float32Array(n * 3), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { a[i * 3 + j] = P.getComponent(i, j); b[i * 3 + j] = N.getComponent(i, j); c[i * 3 + j] = ink ? ink[j] : C.getComponent(i, j); }
  q.setAttribute('position', new THREE.BufferAttribute(a, 3)); q.setAttribute('normal', new THREE.BufferAttribute(b, 3)); q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); q.setIndex([...Array(n).keys()]);
  p.add(slot, q); const last = p.parts.get(slot).at(-1); last.setAttribute('color', new THREE.BufferAttribute(c, 3));
}
const tree = (p, x, y, z, h, r, hex, rnd) => { p.rod('matte', [x, y, z], [x, y + h, z], 0.25, 0.2, '#7a6248', 5); const g = new THREE.IcosahedronGeometry(r, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = 0.9 + 0.2 * Math.sin(q.getX(i) * 5 + q.getZ(i) * 7 + x); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); } p.add('leaf', g.translate(x, y + h + r * 0.6, z), hex, () => 0.85 + rnd() * 0.3); };

const SITES = {
  async tarongers(p, g, rest) {
    box(p, 'matte', g, -1.75, -1.6, 0, -g.z0, '#c9b48e'); for (const [a, b, c, d] of [[0.02, 5.8, g.x0, g.x1], [11.7, -g.z0, g.x0, g.x1], [5.8, 11.7, g.x0, 2.2], [5.8, 11.7, 13.8, g.x1]]) box(p, 'matte', { x0: c, x1: d }, -1.7, -0.1, a, b, '#d9c7a3'); p.add('gloss', new THREE.BoxGeometry(11.6, 0.1, 5.9).translate(8, -0.2, -8.75), '#2f9fb8'); street(p, g, -1.42); await house(p, () => import('../models/casa_tarongers.js'), rest);
    const rnd = seeded(19), { TREES } = await import('../tarongers/plan.js'); for (const [id, , u, w, tall, y = 0] of TREES) if (id === 'cypress') p.add('leaf', new THREE.SphereGeometry(0.75, 7, 6).scale(1, tall / 1.5, 1).translate(u, y + tall / 2, -w), '#3b5a30'); else tree(p, u, y + 0.7, -w, tall * 0.35, tall * 0.3, '#56793c', rnd);
  },
  async 'villa-lorda'(p, g, rest) {
    for (let k = 0; k < 7; k++) box(p, 'matte', g, -0.9, 0.2 + k * 1.75, 0.2 + k * 5.6, -g.z0, k % 2 ? '#a9ad74' : '#b6b982'); street(p, g, 0); await house(p, () => import('../models/vila_lorda.js'), rest);
    const rnd = seeded(39); for (let w = 13; w < 46; w += 3.5) for (const u of [-0.2 * w + 0.6, 42 + 0.26 * w]) if (u > g.x0 + 1 && u < g.x1 - 1) p.add('leaf', new THREE.SphereGeometry(0.8, 7, 6).scale(1, 5 + rnd() * 1.5, 1).translate(u, 0.2 + Math.floor(w / 5.6) * 1.75 + 5, -w), '#41602f');
  },
  async 'atic-gracia'(p, g, rest) {
    const W = 17.25, D = 7, N = 15, HIGH = 3.25, top = 5.4 + N * HIGH, rnd = seeded(29), pale = '#e9e1d1';
    box(p, 'matte', g, -0.9, 0, -17.2, -g.z0, '#d9cfbb'); box(p, 'matte', g, -0.9, -0.15, -32, -17.2, '#8d8982'); box(p, 'matte', g, -0.9, 0, -g.z1, -32, '#d9cfbb');
    for (let x = -13; x < 22; x += 5) for (const z of [22.3, 27]) p.add('matte', new THREE.BoxGeometry(2.4, 0.02, 0.28).translate(x + 1.2, -0.13, z), '#f6f1e4');
    p.box('gloss', 0, top / 2 - 0.1, 0, 2 * W - 0.8, top - 0.2, 2 * D - 0.8, '#223342');
    for (let f = 0; f <= N; f++) p.box('matte', 0, 5.4 + f * HIGH - 0.27, 0, 2 * W, 0.55, 2 * D, pale);
    for (const [half, deep, yaw, bays] of [[W, D, 0, 12], [W, D, Math.PI, 12], [D, W, Math.PI / 2, 5], [D, W, -Math.PI / 2, 5]]) p.at(0, 0, 0, yaw, () => {
      const step = 2 * half / bays; for (let i = 0; i <= bays; i++) p.box('matte', -half + i * step + (i ? i === bays ? -0.17 : 0 : 0.17), top / 2, deep - 0.21, i && i < bays ? 0.68 : 0.34, top, 0.42, pale);
      for (let f = -1; f < N; f++) for (let i = 0; i < bays; i++) if (f < 0 || rnd() < 0.13) p.add('light', new THREE.PlaneGeometry(step, f < 0 ? 4.8 : HIGH - 0.5).translate(-half + (i + 0.5) * step, f < 0 ? 2.5 : 5.4 + f * HIGH + (HIGH - 0.5) / 2, deep - 0.3), f < 0 ? '#8a6234' : '#6f5a40');
    });
    await rest(); const [{ Build }, { shell, terrace }] = await Promise.all([import('../penthouse/build.js'), import('../penthouse/shell.js')]), b = new Build(), bare = p.frame.clone();
    shell(b, false); terrace(b, false); const o = b.finish({ get: name => Object.assign(new THREE.Material(), { name }) }, 'model'); p.frame = bare.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(8.25, top + 2, 0));
    for (const { geometry, material: { name } } of o.children) if (!['shade', 'pool', 'hall', 'sign', 'picture'].includes(name)) { const q = geometry.toNonIndexed(); model(p, name === 'light' || name === 'lamp' ? 'light' : name === 'pane' || name === 'glass' ? 'gloss' : name === 'water' ? 'gloss' : name === 'leaf' ? 'leaf' : 'matte', q, name === 'water' ? [0.06, 0.42, 0.5] : name === 'light' ? [0.6, 0.42, 0.25] : null); geometry.dispose(); }
    p.frame = bare; for (const x of [-18, -10.8, -3.6, 3.6, 10.8, 18]) tree(p, x, 0, 13.4, 3.3, 2.1, '#6d8f45', rnd); for (const x of [-14.4, -7.2, 0, 7.2, 14.4]) tree(p, x, 0, 36.4, 3.1, 1.9, '#7a9a4e', rnd);
    for (const [x, z, hex] of [[-9, 20.4, '#1d1d1f'], [6.5, 24.4, '#c23b2e'], [-3, 29, '#e9e6df'], [14, 20.6, '#e9e6df']]) { p.box('gloss', x, 0.55, z, 4.2, 0.8, 1.8, hex); p.box('gloss', x - 0.2, 1.2, z, 2.2, 0.6, 1.6, '#20282c'); }
    for (const [a, c, n, z0, z1] of [[-21.4, -2.6, 6, -38, -17], [1.2, 21.4, 5, -38, -18.5]]) { for (let i = 0; i < n; i++) p.box('matte', (a + c) / 2, i * 3.4 + 1.8, (z0 + z1) / 2, c - a, 3.1, z1 - z0, '#f4eee1'); p.box('matte', (a + c) / 2, n * 1.7, (z0 + z1) / 2, c - a - 0.6, n * 3.4 - 0.2, z1 - z0 - 0.6, '#d9d1c0'); }
  },
};
