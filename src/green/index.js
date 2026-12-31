// The town's greenery, started by props.js: loads the leaf pictures, grows every kind of tree and plant once, and puts them where place.js decided, cell by cell.
import { hash } from '../data.js';
import { KERB } from '../ground.js'; import { BCN, project } from '../city.js';
import { Grid } from '../streets.js';
import { CAT } from '../models/index.js';
import { Forest, Copies } from './forest.js';
import { Lawn } from './lawn.js';
import { load } from './mat.js';
import * as P from './place.js';
import { Wild, TILE } from './wild.js';
import { Woods, loadWoods, groundAt, treesNear, KIND } from './woods.js';
import { CELL, cellOf, unpackTrees, unpackPlants } from '../pack.js';
import * as tarongers from '../tarongers/plan.js';
import * as agency from '../agency/site.js';
import { gardensOf } from '../fargues/index.js';

const plots = [tarongers, agency], plotReach = CELL / 2 + 40;

const macia = CAT.placa_francesc_macia;
const [gardenX, gardenZ] = project(...macia.meta.at);

export class Greenery {
  constructor(props) { this.p = props; this.scene = props.scene; this.s = props.s; this.forest = new Forest(this.scene); }
  /** Which way a tree is turned. The crowns of street planes lean along their own +x: that side goes over the carriageway, or the two rows never meet. */
  lean(o, k, pit) { const h = hash(o.id, 7), q = /plane_tree\/[12]/.test(P.KINDS[k]) && (pit === 1 || pit === 2) && this.s.nearest(o.x, o.z, 20, 6); return q ? Math.atan2(q.z - o.z, q.x - o.x) + (h - .5) * .8 : h * 6.283; }
  /** Everything place.js works out. tools/bake.mjs saves it. */
  layout(c, trees, L) { const { s } = this, pond = new Grid(20); for (const q of [c, ...(c.around || [])]) { const E = q.pack.lines('pondedge'); for (let i = 0; i < E.n; i++) { const p = E.of(i); for (let k = 0; k < p.length; k += 2) { const o = [p[k], p[k + 1]]; pond.add(o, o[0], o[1], o[0], o[1]); } } } const wet = (x, z) => { for (const q of pond.near(x, z, 8)) if (Math.hypot(q[0] - x, q[1] - z) < 8) return true; return false; }; return { trees: c.K.tree.made ?? P.trees(c.K.tree, s, wet), ...(L ? { plants: P.plants(s, trees, L, wet, c) } : {}) }; }
  async build(say) {
    await Promise.all([load(), loadWoods().catch(e => console.error('woods: ' + e.message))]); const F = this.forest, kinds = this.kinds = [];
    for (const k of P.KINDS) { const [id, v] = k.split('/'); if (!CAT[id]) { kinds.push(null); continue; } kinds.push(F.add(id, CAT[id])[+v]); if (kinds.length % 3 === 0) { say?.(); await new Promise(r => setTimeout(r)); } }
    this.pot = F.add('tree_pit', CAT.tree_pit); this.more = P.PLANTS.map(k => { if (!k) return null; const [id, v] = k.split('/'); return F.add(id, CAT[id])[+v]; }); this.drift = F.add('leaf_drift', CAT.leaf_drift); say?.();
    { const k = id => F.add(id, CAT[id]), pine = k('aleppo_pine'), oak = k('wood_oak'), bush = k('arbutus'); F.woods = this.woods = new Woods(F, this.s, this.scene); F.dress({ [KIND.pine]: pine, [KIND.oak]: oak, [KIND.broadleaf]: k('nettle_tree'), [KIND.cypress]: k('cypress'), [KIND.olive]: k('olive_tree'), [KIND.arbutus]: bush }, k('scrub')); this.woods.wild = new Wild(this.woods, { grass: k('wild_grass'), shrub: k('garrigue'), agave: k('agave'), pear: k('prickly_pear'), stones: k('hill_stones') }); this.scene.userData.canopy = this.woods.canopy; say?.(); } // every kind is grown now, never while riding
    this.lawn = new Lawn(this.s, (geo, max, name) => { const c = new Copies(this.scene, geo, geo.userData.a, max, name); c.m.castShadow = false; return c; }); this.show(); return this;
  }
  *add(c) {
    const g = c.street?.green, trees = c.K.tree, { kinds, pot, more, drift } = this, T = trees.made ?? (g ? unpackTrees(g.trees) : this.layout(c).trees), all = [];
    const garden = BCN && c.cx === cellOf(gardenX) && c.cz === cellOf(gardenZ);
    if (garden) trees.forEach(({ x, z }, i) => {
      if (!macia.onIsland(x, z)) return;
      const dx = x - gardenX, dz = z - gardenZ;
      if (dx > -12 && dx < 15 || dx > 0 && dz < -15) T[i] = [-1];
      else if (dx > 0) T[i] = [P.KINDS.indexOf('nettle_tree/0'), 1.22, .97, 0, .51];
      else if (dz > 12) T[i] = [P.KINDS.indexOf('tipuana/0'), 1.12, 1.09, 0, .36];
    });
    for (const { ORIGIN: [x, z], inPlot } of plots) {
      if (Math.abs(c.x - x) > plotReach || Math.abs(c.z - z) > plotReach) continue;
      trees.forEach((tree, i) => { if (inPlot(tree.x, tree.z)) T[i] = [-1]; });
    }
    const villas = yield* gardensOf(c); yield; trees.forEach((o, i) => { const [k, sx, sy, pit, tint] = T[i] || [1, 1, 1, 0, .5], K = kinds[k]; if (!K || pit !== 1 && pit !== 2 && groundAt(o.x, o.z)) return; /* the woods have their own trees, measured from the air */ if (villas && pit !== 1 && pit !== 2 && villas.ousts(o.x, o.z, .4)) return; Object.assign(o, { kind: K, sx, sy, scale: sy, tint, phase: hash(o.id, 12), yaw: this.lean(o, k, pit), y: KERB, tall: P.SIZE[P.KINDS[k]][0] * sy, pit }); all.push(o); this.s.post(o.x, o.z, Math.max(.1, (K.geo.userData.girth || .1) * sx * 1.15)); });
    const wide = o => (o.kind.geo.userData.girth || .1) * o.sx; yield;
    trees.forEach(o => { if (!o.pit) return; const w = wide(o), k = o.pit === 3 ? Math.max(.7, w / .3) : Math.min(1.5, Math.max(.8, w / .36)), q = o.pit === 3 ? 0 : (this.s.nearest(o.x, o.z, 20, 7)?.dx ?? 1); all.push({ x: o.x, y: (BCN ? KERB : this.s.deck?.(o.x, o.z) ?? KERB) + (o.pit === 3 ? .012 : 0), z: o.z, yaw: o.pit === 3 ? o.yaw : Math.acos(Math.max(-1, Math.min(1, q))) * Math.sign(this.s.nearest(o.x, o.z, 20, 7)?.dz || 1), sx: k, sy: 1, tint: o.tint, phase: 0, kind: pot[o.pit - 1] }); });
    // what has blown against the kerb under planes, tipuanas and jacarandas in flower
    yield; let n = 0; for (const o of trees) { if (++n % 60 === 0) yield; const v = { plane_tree: 0, tipuana: 1, jacaranda: 2 }[o.kind?.id]; if (v === undefined || (o.pit !== 1 && o.pit !== 2) || hash(o.id, 14) > (v ? .85 : .6)) continue; const q = this.s.nearest(o.x, o.z, 12, 6); if (!q) continue; const w = this.s.w[q.e] / 2 - .42, l = Math.hypot(o.x - q.x, o.z - q.z) || 1, nx = (o.x - q.x) / l, nz = (o.z - q.z) / l, a = (hash(o.id, 15) - .5) * 3, x = q.x + nx * w + q.dx * a, z = q.z + nz * w + q.dz * a; if (l < w || cellOf(x) !== c.cx || cellOf(z) !== c.cz || cellOf(x + nx * .9) !== c.cx || cellOf(z + nz * .9) !== c.cz /* the ground next door may not be there yet */ || this.s.surface(x, z) !== 0 || this.s.surface(x + nx * .9, z + nz * .9) !== 1) continue; all.push({ x, y: .012, z, yaw: Math.atan2(nx, -nz), sx: .9 + o.tint * .3, sy: 1, tint: hash(o.id, 16), phase: 0, kind: drift[v] }); }
    yield; for (const [k, x, z, y, yaw, s, tint] of (g?.plants ? unpackPlants(g.plants, c.cx, c.cz) : [])) { if (++n % 300 === 0) yield; if (this.s.bare?.(x, z) || garden && macia.onIsland(x, z)) continue; const K = more[k], hedge = K.id === 'hedge' || K.id === 'pittosporum'; if (villas?.ousts(x, z, hedge ? .62 : .4)) continue; all.push({ x, y: KERB + y + (/hedge|shrub|bed|oleander|pittosporum/.test(K.id) ? .01 : 0), z, yaw: hedge && tint > .5 ? yaw + Math.PI : yaw, sx: s, sy: hedge ? (K.id === 'hedge' ? 1 : s) * (.95 + tint * .1) : s, tint: hedge ? .4 + tint * .2 : tint, phase: tint, kind: K }); if ((hedge && (K.v || K.id === 'pittosporum')) || K.id === 'oleander') this.s.post(x, z, .75); }
    if (villas) yield* this.p.w.gardens.plant(c, all, kinds, P.SIZE, more[P.PLANTS.indexOf('hedge/2')]);
    { const L = []; treesNear(c.x, c.z, 363, (x, z, h) => { if (cellOf(x) === c.cx && cellOf(z) === c.cz) L.push([x, z, h]); }); let m = 0; for (const [x, z, h] of L) { if (++m % 150 === 0) yield; if (this.s.nearest(x, z, 14, 7)) this.s.post(x, z, .08 + h * .012); } } // trunks of the woods beside a road are solid
    { const n = Math.ceil(CELL / 2 / TILE), i0 = Math.round(c.x / TILE), j0 = Math.round(c.z / TILE); let m = 0; for (let j = j0 - n; j <= j0 + n; j++) for (let i = i0 - n; i <= i0 + n; i++) { if (++m % 900 === 0) yield; const o = this.woods.wild.thorn(i, j); if (o && cellOf(o.x) === c.cx && cellOf(o.z) === c.cz && this.s.nearest(o.x, o.z, 14, 7)) this.s.post(o.x, o.z, o.wide); } } // so are agaves and prickly pears
    yield; yield* this.forest.plant(c, all); yield* this.lawn.add(c);
  }
  *remove(c) { yield* this.forest.remove(c); yield* this.lawn.remove(c); }
  /** The camera, the album and the tests look through world.fleets: give them something that looks like one. */
  show() { for (const [id, L] of this.forest.by) { const items = c => L.flatMap(k => k[c].items || []); this.p.w.fleets.push({ id, list: [], green: true, o: { live: true, near: 36, far: 84 }, size: L[0].geo.userData.h, a: { get items() { return items('near'); }, meshes: L.map(k => k.near.m) }, b: { get items() { return items('mid'); }, meshes: L.map(k => k.mid.m) } }); } }
  bake(renderer) { this.forest.bake(renderer); }
  update(x, z, t, rise) { this.forest.update(x, z, rise); this.lawn.update(x, z, rise); }
}
