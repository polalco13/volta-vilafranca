import { KERB } from '../ground.js';
import { Grid } from '../streets.js';
import { CELL } from '../pack.js';
import { BCN } from '../city.js';
import { hash } from '../data.js';
import { GATE, HEDGE, GAP, BACK, away, ousts } from './rules.js';

const TALL = [1.9, 2, 1.75, 1.2, 1.95];
const here = c => BCN && c.cx >= -2 && c.cx <= 0 && c.cz >= -9 && c.cz <= -8;
const PIECE = 2.6;
const NEAR = 1.9, FAR = 2.6, SLOW = 1.5;

let got = null, asked = null;
const ask = () => asked ??= Promise.all([fetch('./data/fargues.json').then(r => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); }), import('./build.js')]).then(([d, B]) => { got = { cells: d.cells, B }; }, e => { console.error('La Font d\'en Fargues: ' + e.message); got = { cells: {} }; });
const bytes = s => Uint8Array.from(atob(s), q => q.charCodeAt(0));
/** What the cell has: { walls: [x0, z0, x1, z1, type, colour], trees: [x, z, height, kind], ousts(x, z, r): is a plant that wide in the way of a wall or a gate? }. */
function unpack(c) {
  const [w, t] = got.cells[c.key] || ['', ''], W = bytes(w), T = bytes(t), M = CELL / 2 + 60, X = (b, i) => (b[i] | b[i + 1] << 8) / 100 - M + c.x, Z = (b, i) => (b[i] | b[i + 1] << 8) / 100 - M + c.z, walls = [], trees = [], g = new Grid(8);
  for (let i = 0; i < W.length; i += 9) { const q = [X(W, i), Z(W, i + 2), X(W, i + 4), Z(W, i + 6), W[i + 8] >> 5, W[i + 8] & 31]; g.add(walls.length, ...q.slice(0, 4)); walls.push(q); } for (let i = 0; i < T.length; i += 6) trees.push([X(T, i), Z(T, i + 2), T[i + 4] / 10, T[i + 5]]);
  return { walls, trees, ousts: (x, z, r) => g.near(x, z, 3).some(i => ousts(walls[i], x, z, r)) };
}
/** Waits, without holding up a frame, until the gardens of a cell are known. null for every cell of the city but six. */
export function* gardensOf(c) { if (!here(c)) return null; ask(); while (!got) { yield 'wait'; if (c.over) return null; } return c.gardens ??= unpack(c); }

export class Fargues {
  /** o: { streets, world, foot, bike } */
  constructor(o) {
    Object.assign(this, o); this.gates = new Grid(8); this.open = []; const grid = this.grid = new Grid(24);
    this.fleet = { id: 'garden_wall', list: [], grid, o: { live: true }, size: 1.8, a: { items: [], meshes: [] } };
  }
  *add(c) {
    const G = yield* gardensOf(c); if (!G?.walls.length) return; const { B } = got, S = this.streets; c.fences = []; c.gates = [];
    if (!this.fleet.a.meshes.length) { this.fleet.a.meshes.push(B.solid(PIECE)); this.world.fleets.push(this.fleet); }
    let n = 0; for (const w of G.walls) {
      const [x0, z0, x1, z1, t] = w; if (t === GAP) continue; const L = Math.hypot(x1 - x0, z1 - z0), k = t === GATE ? 1 : Math.ceil(L / PIECE), yaw = Math.atan2(z1 - z0, x1 - x0), at = i => [x0 + (x1 - x0) * i / k, z0 + (z1 - z0) * i / k];
      for (let i = 0; i < k; i++) { const a = at(i), b = at(i + 1), q = { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, y: KERB, yaw, scale: [L / k / PIECE, TALL[t]] }, wall = S.wall(...a, ...b, 'low'); if (t !== HEDGE) { this.grid.add(q, q.x, q.z, q.x, q.z); c.fences.push(q); } if (t === GATE) { const gate = { x: q.x, z: q.z, w, wall, c, turn: 0, shut: true, L, q }; this.gates.add(gate, q.x, q.z, q.x, q.z); c.gates.push(gate); } }
      if (t === HEDGE) { const ux = -(z1 - z0) / L * BACK, uz = (x1 - x0) / L * BACK; S.wall(x0 + ux, z0 + uz, x1 + ux, z1 + uz, 'low'); }
      if (++n % 200 === 0) yield;
    }
    yield* B.draw(c, G.walls.filter(w => w[4] !== GAP), (x, z) => S.solid.near(x, z, .4).some(i => !S.loose.has(i) && away(S.side(i), x, z) < .4));
  }
  *remove(c) { for (const q of c.fences || []) this.grid.take(q, q.x, q.z, q.x, q.z); for (const g of c.gates || []) this.gates.take(g, g.x, g.z, g.x, g.z); if (c.gates?.length && this.open.length) { this.open = this.open.filter(g => g.c !== c); got.B.swing(this.open); } c.fences = c.gates = c.gardens = c.hedges = null; yield; }

  *plant(c, all, kinds, names, hedge) {
    const G = c.gardens; if (!G || !got.B) return; let n = 0;
    for (const q of G.trees) { const o = got.B.tree(q, kinds, names); if (!o) continue; o.y = KERB; o.pit = 0; all.push(o); this.streets.post(o.x, o.z, Math.max(.1, (o.kind.geo.userData.girth || .1) * o.sx * 1.15)); if (++n % 200 === 0) yield; }
    for (const [x, z, yaw, sx] of c.hedges || []) { const h = hash(Math.round(x * 9) + Math.round(z * 7), 3); all.push({ x, y: KERB + .01, z, yaw: h > .5 ? yaw + Math.PI : yaw, sx, sy: .97 + h * .06, tint: .4 + h * .2, phase: h, kind: hedge }); }
  }

  /** The gates open for her when she walks at them, and for nobody else: no garden can lock her in, and none lets a bike in at speed. */
  update(dt, on, samples) {
    if (!got?.B) return; got.B.dots(samples);
    const p = this.bike.pos, foot = this.foot.on, a = foot ? this.foot.yaw : this.bike.yaw, fx = Math.sin(a), fz = -Math.cos(a), may = on && !this.foot.away && (foot || Math.abs(this.bike.v) < SLOW);
    if (may) for (const g of this.gates.near(p.x, p.z, 4)) { if (g.on || away(g.w, p.x, p.z) > NEAR) continue; const [x0, z0, x1, z1] = g.w, nx = -(z1 - z0) / g.L, nz = (x1 - x0) / g.L, side = (g.x - p.x) * nx + (g.z - p.z) * nz; if ((fx * nx + fz * nz) * Math.sign(side) < .5) continue; g.on = true; if (!this.open.includes(g)) this.open.push(g); if (g.shut) { g.shut = false; g.q.gone = true; this.streets.solid.take(g.wall, ...this.streets.side(g.wall)); } }
    if (!this.open.length) return;
    for (const g of this.open) { if (g.on && away(g.w, p.x, p.z) > FAR) g.on = false; g.turn = Math.max(0, Math.min(1, g.turn + (g.on ? dt / .55 : -dt / 1.1))); if (!g.on && !g.shut && g.turn < .5 && away(g.w, p.x, p.z) > .6) { g.shut = true; g.q.gone = false; this.streets.solid.add(g.wall, ...this.streets.side(g.wall)); } }
    this.open = this.open.filter(g => g.on || g.turn > 0 || !g.shut); got.B.swing(this.open);
  }
}
