import * as THREE from 'three';
import { U, damp } from '../data.js';
import { L } from './chunks.js';

const DROPS = 5200, BOX_METRES = [34, 20, 34], DROP_METRES = .006, SHUTTER_SECONDS = 1 / 45, FASTEST_EYE = 60;

/**
 * Falling rain. Each drop is the line that it draws during one exposure, in a box round the eye.
 * A streak is as wide as the drop looks from here, never narrower than 1.8 dots; what it gains in width it loses in strength, so rain looks the same at every resolution.
 * It leans towards where the eye is going, as rain does on a ride. At night it shines where a lamp is near.
 */
export class Rain extends THREE.Mesh {
  constructor() {
    const at = new Float32Array(DROPS * 12), end = new Float32Array(DROPS * 8), ix = new Uint16Array(DROPS * 6);
    for (let i = 0; i < DROPS; i++) {
      const drop = [Math.random(), Math.random(), Math.random()], o = i * 4;
      for (let k = 0; k < 4; k++) { at.set(drop, (o + k) * 3); end.set([k & 1 ? 1 : -1, k >> 1], (o + k) * 2); }
      ix.set([o, o + 1, o + 2, o + 2, o + 1, o + 3], i * 6);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('end', new THREE.BufferAttribute(end, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    super(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: U.uTime, night: U.uNight, wet: U.uWet, tall: U.uTall, go: { value: new THREE.Vector3() }, lTown: L.lTown, lMap: L.lMap, lAir: L.lAir, roof: { value: new THREE.Vector4(1e3, 1e3, 1e3, 1e3) }, over: { value: new THREE.Vector2() } },
      vertexShader: `attribute vec2 end; uniform float t, tall, night, wet; uniform vec3 go; uniform highp sampler2DArray lTown; uniform vec4 lMap, lAir, roof; uniform vec2 over; varying vec2 v; varying vec4 c;
        const vec3 B = vec3(${BOX_METRES.map(n => n.toFixed(1)).join()});
        void main() {
          vec3 fall = vec3(1.6, -17. - position.x * 5., 0.), w = mod(position * B + fall * t - cameraPosition, B) - B * .5 + cameraPosition;
          vec4 a = viewMatrix * vec4(w, 1.), b = viewMatrix * vec4(w + (go - fall) * ${SHUTTER_SECONDS.toFixed(5)}, 1.); float near = min(-a.z, -b.z), z = end.y > .5 ? -b.z : -a.z;
          vec2 o = w.xz - over; bool dry = abs(dot(o, roof.xy)) < 1. && abs(dot(o, roof.zw)) < 1.;
          v = end; c = vec4(0.); if (near < .3 || dry) { gl_Position = vec4(0., 0., 2., 1.); return; }
          vec4 p = projectionMatrix * a, q = projectionMatrix * b, r = end.y > .5 ? q : p; float lens = projectionMatrix[1][1], shape = projectionMatrix[0][0] / lens;
          vec2 way = (q.xy / q.w - p.xy / p.w) / vec2(shape, 1.); float l = length(way); way = l > 1e-5 ? way / l : vec2(0., 1.);
          float dots = ${DROP_METRES} * lens * tall * .5 / z, wide = max(dots, 1.8); r.xy += vec2(-way.y * shape, way.x) * end.x * wide / tall * r.w; gl_Position = r;
          vec3 lamp = texture(lTown, vec3((w.xz - lMap.xy) * lMap.zw, 3.)).rgb; float high = max(w.y - 4., 0.) / 4.5;
          c.rgb = mix(vec3(.8, .84, .88), vec3(.24, .27, .32) + lamp * lamp * lAir.y * 8. / (1. + high * high), night);
          c.a = .6 * min(1., dots / wide) * smoothstep(17., 5., z) * smoothstep(.3, 2., near) * smoothstep(.1, .8, wet);
        }`,
      fragmentShader: `varying vec2 v; varying vec4 c;
        void main() {
          float k = c.a * (1. - v.x * v.x) * smoothstep(0., .15, v.y) * smoothstep(1., .55, v.y); if (k < .004) discard;
          #ifdef MANY_OUT
          pc_face = vec4(0., 0., -1., 1.);
          #endif
          gl_FragColor = vec4(c.rgb, k);
        }`,
    }));
    this.frustumCulled = false; this.renderOrder = 20; this.eye = null;
  }
  /** No rain falls on this rectangle, a house one can walk into: its middle and the middles of two neighbouring sides, each [x, z]. Without them it rains everywhere. */
  shelter(m, a, b) {
    const { roof, over } = this.material.uniforms; if (!m) { roof.value.setScalar(1e3); return; }
    const axis = p => { const x = p[0] - m[0], z = p[1] - m[1], q = x * x + z * z; return [x / q, z / q]; }; over.value.set(...m); roof.value.set(...axis(a), ...axis(b));
  }
  /** Notes how fast the eye moves. A leap to another place does not count as a movement. */
  follow(eye, dt) {
    const go = this.material.uniforms.go.value, to = this.step ??= new THREE.Vector3(); if (!(dt > 0)) return;
    if (this.eye) to.copy(eye).sub(this.eye).divideScalar(dt); else { to.set(0, 0, 0); this.eye = new THREE.Vector3(); }
    if (to.length() > FASTEST_EYE) to.copy(go); this.eye.copy(eye); for (const k of ['x', 'y', 'z']) go[k] = damp(go[k], to[k], 14, dt);
  }
}
