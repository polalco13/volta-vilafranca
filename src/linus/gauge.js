import * as THREE from 'three';

const EVERY = 0.2;

/** Measures how much light the open sky gives. The game keeps that only as a picture on the graphics card. */
export class Gauge {
  constructor(renderer) {
    this.r = renderer; this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.FloatType, depthBuffer: false }); this.dot = new Float32Array(4); this.wait = 0; this.busy = false;
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, lod: { value: 5 } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform samplerCube t; uniform float lod; vec3 at(vec3 d) { return textureLod(t, d, lod).rgb; } void main() { gl_FragColor = vec4(3.14159 * (at(vec3(0., 1., 0.)) * .5 + (at(vec3(1., .35, 0.)) + at(vec3(-1., .35, 0.)) + at(vec3(0., .35, 1.)) + at(vec3(0., .35, -1.))) * .125), 1.); }' });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false; this.eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  /** Moves a colour towards the light of the sky in the prefiltered cube map env. The answer of the card comes some frames later. */
  read(env, color, dt) {
    if (this.seen) { const k = 1 - Math.exp(-dt * 6); color.lerp(this.seen, this.first ? k : 1); this.first = true; } this.wait -= dt; if (this.busy || this.wait > 0 || !env?.mipmaps?.length) return; this.wait = EVERY; this.busy = true;
    const { r } = this, was = r.getRenderTarget(), clear = r.autoClear; this.mat.uniforms.t.value = env; this.mat.uniforms.lod.value = env.mipmaps.length - 1; r.autoClear = false; r.setRenderTarget(this.rt); r.render(this.quad, this.eye); r.setRenderTarget(was); r.autoClear = clear;
    r.readRenderTargetPixelsAsync(this.rt, 0, 0, 1, 1, this.dot).then(() => { this.seen = new THREE.Color(this.dot[0], this.dot[1], this.dot[2]); }, e => console.error('studio gauge', e)).finally(() => { this.busy = false; });
  }
  dispose() { this.rt.dispose(); this.mat.dispose(); this.quad.geometry.dispose(); }
}
