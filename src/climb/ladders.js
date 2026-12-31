import * as THREE from 'three';
import { hash } from '../data.js';
import { H } from '../land.js';
import { box, cyl, merge, rod } from '../shapes.js';
import { LADDER, ladderPoint } from './rules.js';

const DRAWN = 170, GONE = 220, SOLID = 40, FORGET = 330, AGAIN = 5;
const IRON = 0x6b6862, RUST = 0x6a3d24, YELLOW = 0xe8b21e, PAINT = 2.05, RAIL = 1.05, CAGE = 2.6, HOOP = .9, TALL = 4.2;
let paint = null;

export const topRung = high => Math.floor((high - .05) / LADDER.rung);
/** One ladder in its own frame: the wall at z = 0, she is on the side of +z, y = 0 at the pavement. high: the edge of the roof over the pavement; roof: the roof itself. */
function shape(high, roof, seed) {
  const L = [], { rung, half, out, rail } = LADDER, iron = i => hash(seed, i) < .22 ? RUST : IRON, col = (y, i) => y < PAINT ? YELLOW : iron(i), n = topRung(high);
  for (let k = 1; k <= n; k++) L.push(cyl(.0135, .0135, half * 2, col(k * rung, k), 6, 0, k * rung, out, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) {
    for (let y = 0, i = 0; y < high - .3; i++) { const h = Math.min(y < PAINT ? PAINT - y : 2.4, high - .3 - y); L.push(box(.014, h, .055, col(y, i + 90), s * half, y + h / 2, out)); y += h; }
    L.push(rod([s * half, high - .32, out], [s * rail, high + .02, out], .018, IRON), rod([s * rail, high, out], [s * rail, high + RAIL, out], .018, YELLOW), rod([s * rail, high + RAIL, out + .01], [s * rail, high + RAIL, -.42], .018, YELLOW), rod([s * rail, high + RAIL, -.42], [s * rail, roof - .02, -.42], .018, YELLOW));
    for (let k = 2; k <= n; k += 7) L.push(box(.03, .03, out, IRON, s * (half + .018), k * rung + .07, out / 2), box(.075, .13, .012, IRON, s * (half + .018), k * rung + .07, .006));
  }
  if (high > TALL) {
    const at = a => [Math.cos(a) * .36, out + Math.sin(a) * .66], top = high + .5, hoops = Math.round((top - CAGE) / HOOP), gap = (top - CAGE) / hoops;
    for (let i = 0; i <= hoops; i++) { const y = CAGE + i * gap; for (let j = 0; j < 9; j++) { const [x0, z0] = at(j * Math.PI / 9), [x1, z1] = at((j + 1) * Math.PI / 9); L.push(box(Math.hypot(x1 - x0, z1 - z0) + .006, .05, .008, iron(i + 200), (x0 + x1) / 2, y, (z0 + z1) / 2, 0, -Math.atan2(z1 - z0, x1 - x0))); } for (const s of [-1, 1]) L.push(box(.36 - half, .03, .008, IRON, s * (half + .36) / 2, y, out)); }
    for (const a of [.16, .33, .5, .67, .84]) { const [x, z] = at(a * Math.PI); L.push(box(.035, top - CAGE, .008, IRON, x, (top + CAGE) / 2, z, 0, Math.PI / 2 - Math.atan2((z - out) / .66, x / .36))); }
  }
  return merge(L);
}

export class Ladders {
  constructor(G, scene) { this.G = G; this.scene = scene; this.solid = G.pigeon.solid; this.list = []; this.mine = new Set(); fetch('./data/ladders.json').then(r => r.json()).then(L => { this.list = L.map(this.read); }).catch(e => console.error('ladders', e)); }
  read([x, z, yaw, roof, lip], i) { const l = { i, x: x / 100, z: z / 100, yaw: yaw / 1000, roof: roof / 100, high: lip / 100 }; l.dx = Math.sin(l.yaw); l.dz = -Math.cos(l.yaw); return l; }
  /** Now and then: what is drawn, and whose house can be climbed. */
  look(x, z) {
    this.here = null; let best = SOLID * SOLID;
    for (const l of this.list) {
      const d = (l.x - x) ** 2 + (l.z - z) ** 2; if (d < DRAWN * DRAWN && !l.mesh) this.draw(l); else if (d > GONE * GONE && l.mesh) { l.mesh.removeFromParent(); l.mesh.geometry.dispose(); l.mesh = l.ok = null; }
      if (d < best) { best = d; this.here = l; }
    }
    const l = this.here; if (l?.ok?.none && !--l.ok.none) l.ok = null; if (l?.mesh && !l.ok) this.ready(l);
    for (const m of this.mine) { const b = m.geometry.boundingBox; if (!m.parent || Math.max(b.min.x - x, x - b.max.x, b.min.z - z, z - b.max.z) > FORGET) { this.solid.tiles.delete(m); this.mine.delete(m); } }
  }
  draw(l) {
    const { x, z } = ladderPoint(l, LADDER.gap); l.ground = this.G.streets.height(x, z); paint ??= Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .35 }), { name: 'ladder' });
    const m = l.mesh = new THREE.Mesh(shape(l.high - l.ground, l.roof - l.ground, l.i), paint); m.position.set(l.x, l.ground, l.z); m.rotation.y = Math.atan2(-l.dx, -l.dz); m.castShadow = m.receiveShadow = true; m.name = 'ladder'; this.G.world.prepare(m).then(() => { if (l.mesh === m) this.scene.add(m); });
  }
  /** Its house is made solid; then the roof is looked for, as it stands today. */
  ready(l) {
    const W = this.solid; let wait = false; for (const m of W.city.meshes) { const b = m.geometry.boundingBox; if (!m.parent?.visible || !b || !/^-?\d+,-?\d+$/.test(m.name) || Math.max(b.min.x - l.x, l.x - b.max.x, b.min.z - l.z, l.z - b.max.z) > 6) continue; const s = W.tiles.get(m); if (!s) { this.mine.add(m); W.make(W.tiles, m, () => [[m.geometry]], { box: b, what: 'house' }); wait = true; } else if (!s.shape) wait = true; }
    if (wait || !W.tiles.size) return; l.ok = this.roof(l) || { none: AGAIN }; l.mesh.visible = !l.ok.none;
  }
  /** Where she stands up there and the highest thing before it, true heights; null if the wall or the roof is not there. */
  roof(l) {
    const W = this.solid, base = H(l.x, l.z), a = ladderPoint(l, 1), into = { x: l.dx, y: 0, z: l.dz }, hit = (y, far) => W.ray({ x: a.x, y, z: a.z }, into, far, false); l.y0 = base + l.ground;
    for (const y of [1.2, l.roof / 2, l.roof - .3]) { const h = hit(y, 1.4); if (!h || Math.abs(h.t - 1) > .12) return null; }
    let lip = l.roof; for (let y = l.roof + .03; y < l.roof + 2; y += .05) if (hit(y, 2)) lip = y + .02; if (lip > l.roof + 1.5) return null;
    for (const s of [LADDER.inside, 1.05, 1.2, 1.4]) { const q = ladderPoint(l, -s), f = W.floor(q.x, l.roof + .8, q.z), g = H(q.x, q.z), p = { ...q, y: f.y + .95 }; if (f.what !== 'house' || Math.abs(f.y - l.roof) > .7 || W.hit(p, .3)) continue; l.y1 = f.y + g; return { ...q, y: f.y + g, lip: Math.max(lip + base, f.y + g) }; }
    return null;
  }
}
