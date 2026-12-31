import * as THREE from './three.module.js';

const size = 1200;

const clay = {
  side: THREE.DoubleSide,
  vertexShader: `
    varying vec3 viewNormal, eye;
    void main() {
      viewNormal = normalMatrix * normal;
      vec4 point = modelViewMatrix * vec4(position, 1.);
      eye = -point.xyz;
      gl_Position = projectionMatrix * point;
    }
  `,
  fragmentShader: `
    uniform sampler2D depthMap;
    uniform mat4 inverseProjection;
    varying vec3 viewNormal, eye;
    float shadow(vec3 normal) {
      vec2 uv = gl_FragCoord.xy / vec2(textureSize(depthMap, 0));
      vec2 direction = vec2(.94, .34);
      float sum = 0.;
      for (int i = 0; i < 24; ++i) {
        direction = mat2(-.73737, .67549, -.67549, -.73737) * direction;
        float t = float(i) / 24.;
        vec2 sampleUV = uv + direction * (.0025 + .058 * t * t);
        float depth = texture2D(depthMap, sampleUV).r;
        vec4 p = inverseProjection * vec4(vec3(sampleUV, depth) * 2. - 1., 1.);
        vec3 offset = p.xyz / p.w + eye;
        float radius = length(offset);
        sum += max(0., dot(normal, offset) - .00015) / max(radius, .0001) * (1. - smoothstep(.008, .035, radius));
      }
      return min(.79, sum * (1.55 / 24.));
    }
    void main() {
      vec3 n = normalize(viewNormal);
      vec3 v = normalize(eye);
      vec3 key = normalize(vec3(-.54, .74, .6));
      float wrap = max(0., .26 + .74 * dot(n, key));
      float fill = max(0., dot(n, normalize(vec3(.78, .12, .66))));
      float rim = max(0., dot(n, normalize(vec3(.88, .75, -.61))));
      float gloss = pow(max(0., dot(n, normalize(key + v))), 24.);
      vec3 shade = vec3(.286, .282, .29) + vec3(.49, .445, .4) * wrap;
      shade += vec3(.106, .12, .14) * fill + vec3(.35, .36, .38) * rim * rim;
      shade += .054 * gloss + .034 * (1. - max(0., dot(n, v)));
      shade *= 1. - shadow(n);
      gl_FragColor = vec4(gl_FrontFacing ? shade : .55 * shade, 1.);
    }
  `,
};

/** Pick stable vertices in neutral. Sample more closely where the lid corrections bend around the eye. */
function surfaceSamples(rest, slots, lidArcs) {
  const cells = new Map();
  for (let i = 0; i < slots.length; i++) {
    if (slots[i] > 1) continue;
    const j = 3 * i;
    const lid = lidArcs.some(arc => Math.hypot(arc[j], arc[j + 1], arc[j + 2]) > .0005);
    const spacing = lid ? .0045 : .006;
    const x = rest[j] / spacing, y = rest[j + 1] / spacing, z = rest[j + 2] / spacing;
    const u = Math.round(x), v = Math.round(y), w = Math.round(z);
    const cell = `${slots[i]},${spacing},${u},${v},${w}`;
    const distance = (x - u) ** 2 + (y - v) ** 2 + (z - w) ** 2;
    if (!cells.has(cell) || distance < cells.get(cell).distance) cells.set(cell, { i, distance });
  }
  return Array.from(cells.values(), cell => cell.i);
}

function motionPoints(surface, rest, lidArcs, depthMap) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', surface.getAttribute('position'));
  geometry.setAttribute('normal', surface.getAttribute('normal'));
  geometry.setAttribute('rest', new THREE.BufferAttribute(rest, 3));
  geometry.setIndex(surfaceSamples(rest, surface.getAttribute('slot').array, lidArcs));
  const material = new THREE.ShaderMaterial({
    uniforms: { depthMap: { value: depthMap } },
    transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `
      uniform sampler2D depthMap;
      attribute vec3 rest;
      varying float travel;
      void main() {
        vec4 point = modelViewMatrix * vec4(position, 1.);
        float mm = length(position - rest) * 1000.;
        travel = clamp((mm - .1) / 4.9, 0., 1.);
        gl_Position = projectionMatrix * point;
        vec3 center = .5 * (gl_Position.xyz / gl_Position.w + 1.);
        float surfaceDepth = texture2D(depthMap, center.xy).r;
        gl_PointSize = 6. + 4.6 * sqrt(travel);
        if (mm < .1 || center.z > surfaceDepth + .00014 || dot(normalMatrix * normal, normalize(-point.xyz)) < .18) {
          gl_Position = vec4(2., 2., 2., 1.);
        }
      }
    `,
    fragmentShader: `
      varying float travel;
      void main() {
        float d = length(gl_PointCoord - .5) * 2.;
        vec3 heat = mix(vec3(1., .86, .32), vec3(1., .23, .12), travel);
        vec3 color = mix(heat, vec3(.22, .09, .04), smoothstep(.58, .86, d));
        gl_FragColor = vec4(color, (1. - smoothstep(.76, 1., d)) * (.62 + .38 * sqrt(travel)));
      }
    `,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

/** The untextured head shares the portrait's posed buffer. Measure displacement before the head turn. */
export function mannequin(canvas, geometry, rest, lidArcs) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(size, size, false);
  const depth = new THREE.WebGLRenderTarget(size, size, { depthTexture: new THREE.DepthTexture(size, size) });
  const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const uniforms = { depthMap: { value: depth.depthTexture }, inverseProjection: { value: new THREE.Matrix4() } };
  const model = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ ...clay, uniforms }));
  const points = motionPoints(geometry, rest, lidArcs, depth.depthTexture);
  model.add(points);
  const scene = new THREE.Scene();
  scene.add(model);
  const slots = geometry.getAttribute('slot').array;
  const posed = geometry.getAttribute('position').array;
  let peak = 0;
  return (head, camera, showPoints, changed) => {
    if (changed) {
      let maxSquared = 0;
      for (let i = 0; i < slots.length; i++) {
        if (slots[i] > 1) continue;
        const j = 3 * i;
        const d = (posed[j] - rest[j]) ** 2 + (posed[j + 1] - rest[j + 1]) ** 2 + (posed[j + 2] - rest[j + 2]) ** 2;
        maxSquared = Math.max(maxSquared, d);
      }
      peak = 1000 * Math.sqrt(maxSquared);
    }
    model.position.copy(head.position);
    model.quaternion.copy(head.quaternion);
    uniforms.inverseProjection.value.copy(camera.projectionMatrix).invert();
    points.visible = false;
    scene.overrideMaterial = depthOnly;
    renderer.setRenderTarget(depth);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    points.visible = showPoints;
    renderer.render(scene, camera);
    return peak;
  };
}
