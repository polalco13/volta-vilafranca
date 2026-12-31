// The moving window: 5 x 5 cells of 512 m round the rider are built, everything else is the horizon's. Each system of the game that has something in a cell is a part with two hooks:
//   *add(cell)     builds it, a little at a time: every yield is a place where the frame may go on
//   *remove(cell)  takes it away and gives the memory back; it must also work for a cell that is only half built
// A cell: { cx, cz, pack, street, group, walls, posts, rasters, above, high, put(mesh) }. Shapes handed to put() go to the graphics card first and show only when the whole cell stands,
// in the same frame in which the horizon takes its boxes away.
import * as THREE from 'three';
import { packOf } from './data.js';
import { kind, HEIGHT_KIND } from './land.js';
import { carve } from './tunnel/cut.js';
import { CELL, cellOf } from './pack.js';
import { READY, SPAN, PATCH, COVER_AND_READY, cover, slot } from './outline.js';

const REACH = 2, HOLD = 70, LOAD = 1.6e6; // cells each way; metres past the rim of a cell before the window moves on; bytes a frame for the graphics card
/** Which cells stand, for shaders: `#define TOWN(p)` in horizon.js reads it. */
export const MASK = { value: new THREE.DataTexture(READY, SPAN, SPAN, THREE.RedFormat, THREE.UnsignedByteType) }; MASK.value.needsUpdate = true;
const W = SPAN * PATCH, D = CELL / PATCH; export const GROUND = { value: new THREE.DataTexture(COVER_AND_READY, W, COVER_AND_READY.length / W, THREE.RedFormat, THREE.UnsignedByteType) }; GROUND.value.needsUpdate = true;
/** Where the game's own ground lies. */
export const ON_GROUND = `\nuniform sampler2D tGround;\nbool onGround(vec2 p) { ivec2 c = ivec2(floor(p / ${D.toFixed(1)})) + ${W / 2}; return c.x >= 0 && c.y >= 0 && c.x < ${W} && c.y < ${W} && texelFetch(tGround, c, 0).r > .5; }\n`;
const inTown = fetch => `\nbool inTown(vec2 p) { ivec2 c = ivec2(floor(p / ${CELL.toFixed(1)})) + ${SPAN / 2}; return c.x >= 0 && c.y >= 0 && c.x < ${SPAN} && c.y < ${SPAN} && ${fetch}.r > .5; }\n`;
export const IN_TOWN = `\nuniform sampler2D tReady;` + inTown('texelFetch(tReady, c, 0)');
export const GROUND_TOWN = ON_GROUND + inTown(`texelFetch(tGround, ivec2(c.x + (c.y % ${PATCH}) * ${SPAN}, ${W} + c.y / ${PATCH}), 0)`);
const still = () => {}, weigh = g => { let n = 0; for (const a of [...Object.values(g.attributes), g.index]) n += a?.array?.byteLength || a?.data?.array?.byteLength || 0; return n; };

export class Cells {
  /** head: of streets.json. baked: names of the cells whose street is worked out. light: what cells-worker.js needs to draw the houses from above. */
  constructor(scene, streets, head, baked, light, base = './data/') {
    this.scene = scene; this.s = streets; this.light = light; this.base = new URL(base, location.href).href; this.all = new Set(); for (let i = 0; i < head.cells.length; i += 2) this.all.add(head.cells[i] + '_' + head.cells[i + 1]); this.baked = new Set(baked); this.live = new Map(); this.leaving = []; this.parts = []; this.at = null; this.job = null; this.fresh = []; this.staged = [];
    this.stage = new THREE.Group(); this.stage.name = 'on the way to the graphics card'; scene.add(this.stage); this.reach = REACH; this.rush = false; /* just landed somewhere new: the rest of the window may take more of each frame */ this.stats = { built: 0, dropped: 0, worst: 0, worstIn: '' }; this.quick = true; this.workers = [0, 1].map(() => { const w = new Worker(new URL('./cells-worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => this.arrive(e.data); w.onerror = e => console.error('cells: ' + e.message); return w; }); this.turn = 0;
  }
  use(name, part) { this.parts.push({ name, part }); }
  /** Keeps the window round x, z. */
  follow(x, z) { if (this.only) return; const a = this.at; if (a && x > a[0] * CELL - HOLD && x < (a[0] + 1) * CELL + HOLD && z > a[1] * CELL - HOLD && z < (a[1] + 1) * CELL + HOLD) return; this.at = [cellOf(x), cellOf(z)]; this.plan(); }
  /** For the film: exactly these cells stand (names 'cx_cz'), the nearest to x, z first, until pin(null) brings the window back. */
  pin(keys, x, z) { this.only = keys && new Set([...keys].filter(k => this.all.has(k))); this.at = [cellOf(x), cellOf(z)]; this.plan(); }
  /** Builds every pinned cell and takes the others away, as fast as it goes. */
  async stand(ms = 60) { await this.#finish(ms, () => this.busy); }
  #idle = false;
  #waiting = new Set();
  #wake() {
    this.#idle = false;
    for (const resume of this.#waiting) resume();
    this.#waiting.clear();
  }
  async #finish(ms, remaining, say) {
    this.quick = true;
    const all = remaining();
    let left = all;
    while (left) {
      this.tick(ms);
      const n = remaining();
      if (n !== left) say?.(1 - n / all);
      left = n;
      if (left) await new Promise(resume => this.#idle ? this.#waiting.add(resume) : setTimeout(resume));
    }
    this.quick = false;
  }
  inside(c) { return this.only ? this.only.has(c.key) : Math.max(Math.abs(c.cx - this.at[0]), Math.abs(c.cz - this.at[1])) <= this.reach; }
  far(c) { return Math.hypot(c.cx - this.at[0], c.cz - this.at[1]); }
  plan() {
    this.#wake();
    for (const [k, c] of this.live) if (!this.inside(c)) { this.live.delete(k); if (c.state !== 'asked') this.leaving.push(c); c.over = true; this.seen?.leave(c); } const want = [], near = this.only ? [...this.only].map(k => k.split('_').map(Number)) : []; if (!this.only) for (let i = -this.reach; i <= this.reach; i++) for (let j = -this.reach; j <= this.reach; j++) near.push([this.at[0] + i, this.at[1] + j]);
    for (const [cx, cz] of near) { const k = cx + '_' + cz; if (!this.all.has(k) || this.live.has(k)) continue; const b = this.leaving.findIndex(c => c.key === k && c.state === 'ready'); /* still standing: it stays */ if (b >= 0) { const c = this.leaving.splice(b, 1)[0]; c.over = false; c.leftAt = 0; this.seen?.stand(c); this.live.set(k, c); } else want.push({ cx, cz, k }); } want.sort((a, b) => this.far(a) - this.far(b));
    for (const { cx, cz, k } of want) { const c = { cx, cz, key: k, x: (cx + .5) * CELL, z: (cz + .5) * CELL, state: 'asked', walls: [], posts: [], rasters: [], meshes: [], shops: [], wait: 0, begun: [] }; this.live.set(k, c); this.workers[this.turn++ % this.workers.length].postMessage({ base: this.base, cx, cz, street: this.baked.has(k), light: this.light }); }
  }
  arrive(m) { const c = this.live.get(m.cx + '_' + m.cz); if (!c || c.state !== 'asked') return; this.#wake(); if (m.error) { console.error('cells: ' + m.error); c.state = 'missing'; return; } Object.assign(c, { pack: packOf(m.buffer, m.head, m.base), street: m.street, rasters: m.rasters, above: m.above, high: m.high, ground: m.ground, sand: m.sand, surf: m.surf, tops: m.tops, state: 'here' }); }
  /** What to do next: the nearest cell that has come in; then what is left behind. */
  next() { if (this.steady && [...this.live.values()].some(c => c.state === 'asked')) return null; /* for the bake: always in the same order, whatever comes first over the wire */ let b = null; for (const c of this.live.values()) if (c.state === 'here' && (!b || this.far(c) < this.far(b))) b = c; const old = b ? this.leaving.findIndex(c => c.key === b.key) : -1; if (old >= 0) return this.drop(this.leaving.splice(old, 1)[0]); if (b && this.leaving.length < 12) return this.build(b); const c = this.leaving.shift(); return c ? this.drop(c) : b ? this.build(b) : null; }
  *run(c, gen, name) { for (;;) { const t = performance.now(); this.s.own = c; let r; try { r = gen.next(); } catch (e) { console.error(`cells: ${name} in ${c.key}: ${e.stack || e}`); return; /* the rest of the cell still stands */ } finally { this.s.own = null; } const ms = performance.now() - t; if (!this.quick && ms > this.stats.worst) { this.stats.worst = ms; this.stats.worstIn = name; } if (this.times) this.times[name] = (this.times[name] || 0) + ms; if (r.done) return; yield r.value; } }
  *build(c) {
    c.state = 'building'; const g = c.group = new THREE.Group(); g.name = 'cell ' + c.key; g.visible = false; g.matrixAutoUpdate = false; g.updateMatrixWorld = still; this.scene.add(g); c.put = o => { if (kind(o.material) === HEIGHT_KIND.each && !o.isInstancedMesh) carve(o.geometry, o.position.x, o.position.z); o.matrixAutoUpdate = false; o.updateMatrix(); o.matrixWorld.copy(o.matrix); o.matrixWorldNeedsUpdate = false; c.meshes.push(o); this.seen?.know(o); if (this.quick) g.add(o); else { c.wait++; this.fresh.push([o, c]); } return o; };
    for (const p of this.parts) { c.begun.push(p); yield* this.run(c, p.part.add(c), p.name); if (c.over) return; yield; } while (c.wait) { yield 'wait'; if (c.over) return; } this.show(c);
  }
  show(c) { c.group.visible = true; c.state = 'ready'; this.seen?.stand(c); READY[slot(c.cx, c.cz)] = 255; cover(c.cx, c.cz, c.ground); MASK.value.needsUpdate = GROUND.value.needsUpdate = true; this.stats.built++; for (const p of this.parts) p.part.shown?.(c); this.onchange?.(c, true); }
  *drop(c) {
    for (let n = 0; n < 20 && this.seen?.leans(c); n++) yield 'wait'; this.seen?.gone(c); if (c.state === 'ready') { READY[slot(c.cx, c.cz)] = 0; cover(c.cx, c.cz, null); MASK.value.needsUpdate = GROUND.value.needsUpdate = true; this.onchange?.(c, false); } if (c.group) this.scene.remove(c.group);
    for (const o of c.meshes) o.cellDropped = true;
    for (const p of c.begun.reverse()) { if (p.part.remove) yield* this.run(c, p.part.remove(c), p.name + ' off'); yield; }
    this.fresh = this.fresh.filter(q => q[1] !== c); let n = 0; for (const o of c.meshes) { o.removeFromParent(); o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (++n % 6 === 0) yield; } c.meshes = []; c.group = c.pack = c.street = c.above = c.high = null; c.rasters = []; this.stats.dropped++;
  }
  /** Hands some shapes to the graphics card: each is in the picture for one frame with nothing in it. */
  load() {
    for (const [o, c, cull, range, count] of this.staged) { o.frustumCulled = cull; if (o.isInstancedMesh) o.count = count; else o.geometry.drawRange.count = range; this.stage.remove(o); if (!c.over && c.group) c.group.add(o); c.wait--; } this.staged.length = 0;
    for (let n = 0; this.fresh.length && n < LOAD;) { const [o, c] = this.fresh.shift(), g = o.geometry; n += weigh(g) + 2e4; this.staged.push([o, c, o.frustumCulled, g.drawRange.count, o.count]); o.frustumCulled = false; if (o.isInstancedMesh) o.count = 0; else g.drawRange.count = 0; o.visible = true; this.stage.add(o); }
  }
  /** Once a frame. ms: how long it may work. */
  tick(ms) {
    if (!this.at) return; if (this.rush) { ms = Math.max(ms, 7); if (!this.missing()) this.rush = false; } this.load(); const t = performance.now(); do { this.job ??= this.next(); if (!this.job) { this.#idle = true; break; } const r = this.job.next(); if (r.done) this.job = null; else if (r.value === 'wait') break; } while (performance.now() - t < ms);
  }
  /** How many of the cells within n of the rider's own do not stand yet. */
  missing(n = this.only ? 1e9 : this.reach) { let k = 0; for (const c of this.live.values()) if (c.state !== 'ready' && c.state !== 'missing' && Math.max(Math.abs(c.cx - this.at[0]), Math.abs(c.cz - this.at[1])) <= n) k++; return k; }
  get busy() { return !!this.job || this.leaving.length > 0 || this.missing() > 0; }
  /** Takes everything away (tools). */
  clear() { this.#wake(); for (const [k, c] of this.live) { this.live.delete(k); c.over = true; if (c.state !== 'asked') this.leaving.push(c); } this.at = null; if (this.job) { while (!this.job.next().done); this.job = null; } while (this.leaving.length) for (const _ of this.drop(this.leaving.shift())); this.fresh.length = 0; }
  /** Builds everything within n cells of x, z behind a curtain, as fast as it goes. */
  async whole(x, z, n = 1, say, ms = 40) { this.at = null; this.follow(x, z); await this.#finish(ms, () => this.missing(n), say); this.rush = true; }
}
