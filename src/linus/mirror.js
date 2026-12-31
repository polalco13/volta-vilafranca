import * as THREE from 'three';
import { SHARED } from './finish.js';

const LIT = ['day', 'morning', 'noon', 'golden', 'lamp'], WARM = new THREE.Color(1, 0.67, 0.38);

/**
 * What hall and office look like all round at this hour, for everything in them that mirrors. The views were taken once for each source of light; here they are laid over one another as bright as the sources are now.
 * views: from src/linus/pictures.js.
 */
export class Mirror {
  constructor(renderer, views) {
    this.r = renderer; this.maker = new THREE.PMREMGenerator(renderer); this.views = views; this.now = LIT.map(() => new THREE.Color(-1, 0, 0)); this.next = LIT.map(() => new THREE.Color()); this.maps = []; this.rooms = {};
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: [] }, k: { value: LIT.map(() => new THREE.Color()) } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 u; uniform sampler2D t[${LIT.length}]; uniform vec3 k[${LIT.length}]; void main() { vec3 c = vec3(0.), q; ${LIT.map((_, i) => `q = texture2D(t[${i}], u).rgb; c += q * q * k[${i}];`).join(' ')} gl_FragColor = vec4(c, 1.); }` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false; this.eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    for (const room of ['hall', 'office']) {
      const maps = LIT.map(k => { const t = new THREE.Texture(views[`${room}-${k}`].image); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; this.maps.push(t); return t; });
      this.rooms[room] = { maps, around: new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping }), blurred: null };
    }
    this.turn = 0;
  }
  /** sky, sun: light of the hour. hours: share of each sunny hour. lamps: strength of the lamps. One room is drawn anew in a frame, and only when the light has changed. */
  update(sky, sun, hours, lamps) {
    const N = this.next; N[0].copy(sky); for (let i = 0; i < 3; i++) N[i + 1].copy(sun).multiplyScalar(hours.getComponent(i)); N[4].copy(WARM).multiplyScalar(lamps);
    if (!this.left && N.some((c, i) => Math.abs(c.r - this.now[i].r) + Math.abs(c.g - this.now[i].g) + Math.abs(c.b - this.now[i].b) > 0.015 * (c.r + c.g + c.b) + 1e-4)) { N.forEach((c, i) => this.now[i].copy(c)); this.left = ['hall', 'office']; }
    if (!this.left) return; this.draw(this.left.shift()); if (!this.left.length) this.left = null;
  }
  draw(room) {
    const R = this.rooms[room], { r } = this, u = this.mat.uniforms, was = r.getRenderTarget(), clear = r.autoClear; let mean = 0; u.t.value = R.maps;
    LIT.forEach((k, i) => { const v = this.views[`${room}-${k}`]; u.k.value[i].copy(this.now[i]).multiplyScalar(v.white / Math.PI); const c = this.now[i]; mean += v.mean * (0.3 * c.r + 0.59 * c.g + 0.11 * c.b); });
    r.autoClear = false; r.setRenderTarget(R.around); r.render(this.quad, this.eye); r.setRenderTarget(was); r.autoClear = clear;
    R.blurred = this.maker.fromEquirectangular(R.around.texture, R.blurred); SHARED[room === 'hall' ? 'tHall' : 'tOffice'].value = R.blurred.texture; SHARED.uMean.value[room === 'hall' ? 'x' : 'y'] = mean;
  }
  dispose() { SHARED.tHall.value = SHARED.tOffice.value = null; for (const t of this.maps) { t.image.close?.(); t.dispose(); } for (const R of Object.values(this.rooms)) { R.around.dispose(); R.blurred?.dispose(); } this.maker.dispose(); this.mat.dispose(); this.quad.geometry.dispose(); }
}
