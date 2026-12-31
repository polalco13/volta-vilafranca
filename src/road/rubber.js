// Low rubber blocks that keep cars out of the bike lane: 82 cm long, 9 cm high, black with two pale bands, set slantwise in a row. They shine a little in the wet.
import { isOpen } from '../tunnel/cut.js';
import * as THREE from 'three';
import { hash } from '../data.js';
import { R } from './map.js';
const BLOCK = 128, SEE = 110;

function shape() { // a loaf: five cross cuts along its length, sloping down at both ends
  const P = [], C = [], I = [], cut = [[-.41, .02, .055], [-.33, .062, .078], [-.15, .088, .086], [-.149, .088, .086], [0, .09, .087], [.15, .088, .086], [.151, .088, .086], [.33, .062, .078], [.41, .02, .055]], ring = [[-1, 0], [-.86, .62], [-.5, 1], [.5, 1], [.86, .62], [1, 0]];
  for (const [z, h, w] of cut) for (const [x, y] of ring) { P.push(x * w, y * h, z); const pale = Math.abs(z) > .149 && Math.abs(z) < .35, k = (pale ? .56 : .030) * (.45 + .55 * y); C.push(k, k, k * (pale ? .94 : 1)); }
  const n = ring.length; for (let i = 0; i < cut.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } for (const i of [0, cut.length - 1]) for (let j = 1; j < n - 1; j++) i ? I.push(i * n, i * n + j, i * n + j + 1) : I.push(0, j + 1, j);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const N = new Float32Array(P.length); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.computeVertexNormals(); return g;
}
/** Only the squares close by are drawn. */
export class Rubber {
  constructor() { this.g = shape(); this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }); this.meshes = new Set(); }
  /** list: x, z, yaw of every block of a cell. */
  add(c, list) {
    const by = new Map(); for (let i = 0; i < list.length; i += 3) { const k = Math.floor(list[i] / BLOCK) + ',' + Math.floor(list[i + 1] / BLOCK); if (!by.has(k)) by.set(k, []); by.get(k).push(list[i], list[i + 1], list[i + 2]); } const M = new THREE.Matrix4(), t = new THREE.Color(); c.rubber = [];
    for (const L of by.values()) { const n = L.length / 3, q = new THREE.InstancedMesh(shape(), this.mat, n); let j = 0; for (let i = 0; i < L.length; i += 3) { const h = hash(Math.round(L[i] * 10), Math.round(L[i + 1] * 10)); if (h < .035 || isOpen(L[i], L[i + 1], .3)) continue; M.makeRotationY(-L[i + 2] + (h - .5) * .12).setPosition(L[i], .004, L[i + 1]); q.setMatrixAt(j, M); q.setColorAt(j++, t.setScalar(.7 + .5 * hash(j, 5))); } q.count = j; q.receiveShadow = true; q.computeBoundingSphere(); c.put(q); c.rubber.push(q); this.meshes.add(q); } // here and there one is missing
  }
  remove(c) { for (const q of c.rubber || []) this.meshes.delete(q); c.rubber = null; }
  update(x, z) { this.mat.roughness = .8 - .5 * R.uWet.value; for (const q of this.meshes) { const b = q.boundingSphere; if (q.parent?.name !== 'on the way to the graphics card') q.visible = Math.hypot(b.center.x - x, b.center.z - z) < b.radius + SEE; } }
}
