// The first drawing of a new material can stop the graphics card for a tenth of a second and more, on a computer that has never run the game: only then does it make its own version of the shader. So nothing new comes into the picture unprepared:
//   ready(o, scene)   makes everything new in o: shaders beside the game, then one drawing of each in secret (4 by 4 points), one at a time, with a rest after it as long as it held things up
//   brace()           somebody is in the air, on one wheel or about to jump: nothing is made until a moment after
//   haste(scene)      behind a picture that covers everything: what this scene needs comes before all the rest, and without rests; haste(null) ends it
//   the guard         what is new and has not come through ready() is left out of the picture and made ready, instead of holding it up
import * as THREE from 'three'; import { sunMap } from './lean.js';
const TOGETHER = 12; // milliseconds of drawings between two pictures while somebody waits for them
const LAYER = 7, KNOWN = Symbol('drawn before as'), sleep = ms => new Promise(ok => setTimeout(ok, ms)), frame = () => new Promise(ok => { let on = true; const go = () => { if (on) { on = false; ok(); } }; requestAnimationFrame(go); setTimeout(go, 80); });
let hold = 0;
export const brace = (ms = 450) => { hold = Math.max(hold, performance.now() + ms); };
export const tense = () => performance.now() < hold;
/** Waits for a moment in which a short stop hurts nobody; never longer than `most` ms. */
export async function lull(most = 15000) { for (const t = performance.now(); tense() && performance.now() - t < most;) await frame(); }
/** Resolves when the graphics card is through with all it was given; at the earliest after the next picture. */
export async function through(gl) { const t = performance.now(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); do await frame(); while (f && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t < 3000); gl.deleteSync(f); }
/** What makes three.js take another version of a material's shader for this object. */
const kind = (g, o) => (o.isInstancedMesh ? o.instanceColor ? 3 : 1 : 0) + (o.isBatchedMesh ? o._colorsTexture ? 12 : 4 : 0) + (o.isSkinnedMesh ? 16 : 0) + (g.attributes.color?.itemSize === 4 ? 32 : 0) + (g.attributes.tangent ? 64 : 0) + (g.morphAttributes?.position ? 128 : 0);
const seen = (g, m, o) => { const S = m[KNOWN]; return S !== undefined && S.has(kind(g, o)); }, note = (g, m, o) => { (m[KNOWN] ??= new Set()).add(kind(g, o)); };

export class Firsts {
  /** G: { renderer, camera, finish }. Until `on` is set it only notes what is drawn. */
  constructor(G) {
    this.G = G; this.on = false; this.secret = false; this.scenes = new Set(); this.shadows = new WeakMap(); this.jobs = []; this.asked = new WeakMap(); this.rest = 2; this.stops = []; this.cam = new THREE.PerspectiveCamera(60, 1, .1, 4000); this.cam.layers.set(LAYER);
    const R = G.renderer, draw = R.renderBufferDirect;
    R.renderBufferDirect = (cam, scene, g, m, o, group) => {
      const fresh = scene !== null && (this.secret || this.scenes.has(scene)) && !seen(g, m, o);
      if (fresh && this.on && !this.secret && !this.may(scene, g, m, o)) return;
      draw.call(R, cam, scene, g, m, o, group);
      if (fresh) note(g, m, o);
    };
  }
  haste(scene) { this.hasty = scene; if (scene) this.jobs.sort((a, b) => (b.scene === scene) - (a.scene === scene)); }
  /** Something new in the picture itself: it is drawn at once if its shader stands and nobody is in the air, or else made ready and left out until then. */
  may(scene, g, m, o) { const P = this.G.renderer.properties.get(m).currentProgram; if (P?.isReady() && !tense()) return true; const K = kind(g, o); let S = this.asked.get(m); if (!S) this.asked.set(m, S = new Set()); if (!S.has(K)) { S.add(K); setTimeout(() => this.make([[o, m]], scene, true).then(() => S.delete(K))); } return false; }
  /** A small picture like the one the world is drawn into. */
  get spot() { const { finish } = this.G; if (this.small?.samples !== finish.rt.samples) { this.small?.dispose(); this.small = finish.alike(4, 4); } return this.small; }
  /** Draws these objects of a scene once in secret, and nothing else of it. shade: their shadows too, into a map of their own. */
  draw(scene, L, shade = false) {
    const { renderer: r } = this.G, t = r.getRenderTarget(), s = r.shadowMap, a = s.autoUpdate, n = s.needsUpdate, m = scene.matrixWorldAutoUpdate, was = L.map(o => [o.frustumCulled, o.visible, o.layers.mask, o.count, [].concat(o.material).map(q => q.visible)]), suns = [];
    let shadows = this.shadows.get(scene);
    if (!shadows) { shadows = []; scene.traverse(o => { if (!o.isLight) return; o.layers.enable(LAYER); if (o.shadow) shadows.push(o.shadow); }); this.shadows.set(scene, shadows); }
    for (const shadow of shadows) if (shadow.map) r.initRenderTarget(shadow.map);
    for (const o of L) { o.frustumCulled = false; o.visible = true; o.layers.enable(LAYER); if (o.isInstancedMesh && !o.count) o.count = 1; for (const q of [].concat(o.material)) q.visible = true; }
    if (shade) scene.traverseVisible(o => { if (o.isDirectionalLight && o.castShadow && o.shadow.map) suns.push([o.shadow, o.shadow.map, o.shadow.mapSize.x, o.shadow.autoUpdate, o.shadow.needsUpdate]); }); for (const [q] of suns) { q.map = this.shadow ??= sunMap(16); q.mapSize.set(16, 16); q.autoUpdate = true; }
    s.autoUpdate = s.needsUpdate = suns.length > 0; scene.matrixWorldAutoUpdate = false; r.setRenderTarget(this.spot); this.secret = true;
    try { r.render(scene, this.cam); } finally { this.secret = false; r.setRenderTarget(t); for (const [q, map, size, au, nu] of suns) { q.map = map; q.mapSize.set(size, size); q.autoUpdate = au; q.needsUpdate = nu; } s.autoUpdate = a; s.needsUpdate = n; scene.matrixWorldAutoUpdate = m; L.forEach((o, i) => { let M; [o.frustumCulled, o.visible, o.layers.mask, o.count, M] = was[i]; if (!o.isInstancedMesh) delete o.count; [].concat(o.material).forEach((q, k) => { q.visible = M[k]; }); }); }
  }
  /** Resolves when all of o can be drawn without a stop. o need not be in the scene yet. */
  ready(o, scene) { const L = [], got = new Map(); o.traverse(q => { if (!(q.isMesh || q.isPoints || q.isLine || q.isSprite) || !q.geometry) return; for (const m of [].concat(q.material)) { const K = kind(q.geometry, q); if (!m || m[KNOWN]?.has(K) || got.get(m)?.has(K)) continue; got.set(m, (got.get(m) || new Set()).add(K)); L.push([q, m]); } }); return this.make(L, scene); }
  /** L: [object, the material it will wear], one for each new thing. */
  async make(L, scene, first = false) {
    if (!L.length) return;
    await lull();
    L = L.filter(([o]) => !o.cellDropped);
    if (!L.length) return;
    const { renderer: r, camera, finish } = this.G, wear = L.flatMap(([o, m]) => { const as = q => Object.create(o, { material: { value: q } }), d = o.castShadow && o.customDepthMaterial; if (d) { d.side = m.shadowSide ?? [THREE.BackSide, THREE.FrontSide, THREE.DoubleSide][m.side]; d.alphaTest = m.alphaTest; d.map = m.map ?? null; d.alphaMap = m.alphaMap ?? null; } return d ? [as(m), as(d)] : [as(m)]; });
    const t = r.getRenderTarget(); r.setRenderTarget(finish.rt); const p = r.compileAsync({ traverse: f => wear.forEach(f), traverseVisible() {} }, camera, scene); r.setRenderTarget(t); await p; if (!this.on) return; // behind the loading screen everything is drawn soon anyway
    await Promise.all(L.map(([o, m]) => new Promise(ok => { const job = () => { if (!o.cellDropped && !seen(o.geometry, m, o)) this.once(o, m, scene); ok(); }; job.scene = scene; if (first || this.hasty === scene) this.jobs.unshift(job); else this.jobs.push(job); this.go(); })));
  }
  /** One secret drawing of o as it will be, wherever it is kept now. */
  once(o, m, scene) {
    const was = o.material, up = [], out = (() => { let q = o; while (q.parent) q = q.parent; return q !== scene; })(), box = out && new THREE.Group(), home = o.parent; if (!Array.isArray(was)) o.material = m; if (out) { o.updateWorldMatrix(true, false); box.children.push(o); o.parent = box; scene.add(box); } o.traverseAncestors(a => { if (!a.visible) { up.push(a); a.visible = true; } });
    try { this.draw(scene, [o], o.castShadow); } catch (e) { console.warn('not made ready: ' + (o.name || m.name), e); } finally { for (const a of up) a.visible = false; if (out) { box.children.length = 0; o.parent = home; scene.remove(box); } o.material = was; }
  }
  /** One job after the other: a calm moment, the job, waiting until the card is through with it, a rest. */
  async go() {
    if (this.busy) return; this.busy = true; const gl = this.G.renderer.getContext();
    for (let job; (job = this.jobs.shift());) { await lull(); const t = performance.now(); do try { job(); } catch (e) { console.warn(e); } while (this.hasty && job.scene === this.hasty && performance.now() - t < TOGETHER && (job = this.jobs.shift())); await through(gl); const ms = performance.now() - t; if (ms > 60 && !this.hasty) { this.stops.push(Math.round(ms)); await sleep(Math.min(900, (ms - 30) * this.rest)); } }
    this.busy = false;
  }
}
