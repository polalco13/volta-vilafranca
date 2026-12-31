import * as THREE from 'three';
import { Ink } from '../stock/ink.js';
import { material, uniforms, instanced } from '../stock/paint.js';

const AHEAD = 2.6, SIZE = [256, 256];

/** The board beside the track at which the front of the train has to stand, with the signal that lets it go. */
export class Mark {
  constructor(cars) {
    const v = document.createElement('canvas'); [v.width, v.height] = SIZE; this.canvas = v; this.cars = cars; this.map = new THREE.CanvasTexture(v); this.map.colorSpace = THREE.SRGBColorSpace;
    const o = new Ink(), k = new Ink(true); o.fresh({ c: 0x6d7276, me: .4, ro: .5 }); o.box(-.03, -1.9, -.11, .03, .74, -.05, 'y'); o.set({ c: 0x15181a, me: 0, ro: .7 }); o.box(-.2, -.2, -.05, .2, .2, -.004, 'Z'); o.box(-.11, .24, -.05, .11, .72, -.004, 'Z');
    const quad = (x0, y0, x1, y1, uv) => k.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [0, 0, 1], uv); k.fresh({ inside: 0 }); quad(-.2, -.2, .2, .2, [0, .5, .5, 1]); quad(-.11, .24, .11, .72, [.5, .4, .72, .88]);
    this.group = new THREE.Group(); this.group.name = 'stop mark'; this.M = new THREE.Matrix4(); this.told = null; const U = uniforms([1.3, 1.1, 3.2, 0]), F = { door: { wide: 1.3 }, body: 17 }, still = new THREE.InstancedBufferAttribute(new Float32Array(4), 4);
    this.meshes = [[o, 'body'], [k, 'live', this.map]].map(([ink, kind, map]) => { const g = instanced(ink.geometry(), 1); for (const a of ['iA', 'iB', 'iC']) g.setAttribute(a, still); const m = new THREE.InstancedMesh(g, material(kind, U, F, map), 1); m.frustumCulled = false; this.group.add(m); return m; }); this.signal(true);
  }
  signal(clear) {
    if (this.told === clear) return; this.told = clear; const c = this.canvas.getContext('2d'); c.fillStyle = '#0a0c0e'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#f4f4f0'; c.fillRect(6, 6, 116, 116); c.fillStyle = '#101214'; c.font = '700 92px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.fillText(String(this.cars), 64, 97);
    for (const [y, on, lit, dark] of [[66, clear, '#3dff9a', '#0d2a1c'], [116, !clear, '#ff3b2b', '#2c0e0b']]) { c.fillStyle = on ? lit : dark; c.beginPath(); c.arc(156, y, 19, 0, 7); c.fill(); } this.map.needsUpdate = true;
  }
  /** `o` is the rail where the front stops; `side` 1 or -1 is where the board stands, seen from the driver. */
  place(o, side) { const s = Math.sin(o.yaw), c = -Math.cos(o.yaw), x = o.x + s * AHEAD - c * side * 1.78, z = o.z + c * AHEAD + s * side * 1.78; this.M.makeRotationY(-o.yaw).setPosition(x, o.y + 2.25, z); for (const m of this.meshes) { m.setMatrixAt(0, this.M); m.instanceMatrix.needsUpdate = true; } }
  dispose() { for (const m of this.meshes) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } this.map.dispose(); this.group.removeFromParent(); }
}
