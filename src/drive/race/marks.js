import * as THREE from 'three';
import { LAND, landUniforms, lies } from '../../land.js';

const SEEN = 340, MEET = 80, GOLD = 0xffc21a;

/** What a race shows in the street: a ring with a column of light where one can begin, two columns of light at the next gate, a chequered band at the finish. */
export class Marks {
  /** color: of the rings and columns where something can begin. */
  constructor(scene, streets, color = GOLD) {
    this.streets = streets; this.group = new THREE.Group(); this.group.name = 'race-marks'; scene.add(this.group); this.t = { value: 0 };
    const beam = (color, high) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: this.t, tint: { value: new THREE.Color(color) }, high: { value: high }, ...landUniforms }, vertexShader: LAND + 'varying float h, a; void main() { h = position.y; a = atan(position.z, position.x); vec4 p = modelViewMatrix * vec4(position, 1.); p.xyz += viewMatrix[1].xyz * landAt(modelMatrix[3].xz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float h, a; uniform float t, high; uniform vec3 tint; void main() { float u = clamp(h / high, 0., 1.); gl_FragColor = vec4(tint * 1.6, (1. - u) * (1. - u) * (.5 + .12 * sin(a * 6. + t * 2.5))); }' }); m.name = 'race beam ' + high; return m; };
    const flat = (map, color = 0xffffff) => { const m = lies(new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); m.name = 'race paint'; return m; };
    const chequers = this.chequers(), ring = new THREE.RingGeometry(3.6, 4.4, 72).rotateX(-Math.PI / 2), column = new THREE.CylinderGeometry(4, 4, 16, 48, 1, true).translate(0, 8, 0); this.starts = [];
    this.ringPaint = flat(null, color); this.columnLight = beam(color, 16); this.make = () => { const g = new THREE.Group(), a = new THREE.Mesh(ring, this.ringPaint), b = new THREE.Mesh(column, this.columnLight); a.position.y = .04; g.add(a, b); g.visible = false; this.group.add(g); return g; };
    const post = new THREE.CylinderGeometry(.42, .42, 11, 20, 1, true).translate(0, 5.5, 0), light = beam(GOLD, 11), band = new THREE.PlaneGeometry(1, 2.4, 14, 2).rotateX(-Math.PI / 2); this.gate = new THREE.Group(); this.posts = [new THREE.Mesh(post, light), new THREE.Mesh(post, light)]; this.band = new THREE.Mesh(band, flat(null, GOLD)); this.band.material.opacity = .55; this.last = new THREE.Mesh(band, flat(chequers)); this.gate.add(...this.posts, this.band, this.last); this.band.position.y = this.last.position.y = .05; this.gate.visible = false; this.group.add(this.gate);
    this.group.traverse(o => { o.castShadow = o.receiveShadow = false; if (o.isMesh) o.renderOrder = 7; });
  }
  chequers() { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#f6f6f4' : '#121314'; g.fillRect(i * 16, j * 16, 16, 16); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  /** places: [{ x, z, size }] where a race can begin; none while one is going on. size: 1 for a ring that holds a car. */
  update(dt, eye, places) {
    this.t.value += dt; let nearest = null, distance = MEET;
    places.forEach((p, i) => {
      const g = this.starts[i] ??= this.make(), d = Math.hypot(p.x - eye.x, p.z - eye.z);
      if (d < distance) { nearest = p; distance = d; }
      g.visible = d < SEEN; if (g.visible) { g.position.set(p.x, 0, p.z); g.scale.set(p.size ?? 1, 1, p.size ?? 1); g.children[1].visible = d > 7; }
    });
    for (let i = places.length; i < this.starts.length; i++) this.starts[i].visible = false;
    return nearest;
  }
  /** The gate to drive through next; null when there is none. wide: metres from its middle to either column. */
  next(gate, wide, finish) {
    this.gate.visible = !!gate; if (!gate) return; this.gate.position.set(gate.x, 0, gate.z); this.gate.rotation.y = -Math.atan2(gate.dx, -gate.dz); this.posts[0].position.x = -wide; this.posts[1].position.x = wide;
    this.band.visible = !finish; this.last.visible = finish; this.band.scale.x = this.last.scale.x = wide * 2; this.gate.updateMatrixWorld(true);
  }
}
