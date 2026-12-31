import * as THREE from './three.module.js';
import { mannequin } from './mannequin.js';

const previewSize = 960;

const vertexShader = `
  attribute vec2 lids;
  attribute float slot;
  varying vec2 tex, fold;
  varying float material, side;
  varying vec3 n;
  void main() {
    tex = uv;
    fold = lids;
    material = slot;
    side = smoothstep(-.004, .004, position.x - .008);
    n = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const fragmentShader = `
  uniform sampler2D skin, lid, iris;
  uniform vec2 blink;
  varying vec2 tex, fold;
  varying float material, side;
  varying vec3 n;
  void main() {
    vec3 normal = normalize(n);
    float wrap = max(0., dot(normal, vec3(.54,.42,.71)));
    vec3 base = texture2D(skin, tex).rgb;
    if (material < .5) {
      vec4 crease = texture2D(lid, fold);
      base = mix(base, crease.rgb, crease.a * mix(blink.y, blink.x, side));
      base *= vec3(.83,.78,.77) + vec3(.40,.41,.42) * wrap;
    } else if (material < 1.5) {
      base = texture2D(iris, tex).rgb * (.66 + .43 * wrap);
    } else if (material < 2.5) {
      base = vec3(.13,.045,.045) * (.6 + .4 * wrap);
    } else {
      base = vec3(.57,.48,.42) * (.42 + .37 * wrap);
    }
    gl_FragColor = vec4(base, 1.);
  }
`;

function face(data, meta, iris, details) {
  const { corners, vertices, points, blinks } = meta;
  const index = new Uint32Array(data, 0, corners);
  const attributes = new Int32Array(data, corners * 4, vertices * 6);
  const xyz = new Int16Array(data, (corners + vertices * 6) * 4);
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  const position = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3);
  position.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position);
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(vertices * 3), 3));
  const layers = Array.from({ length: blinks.length + 3 }, () => new Float32Array(vertices * 3));
  const uv = [], lids = [], slot = [];
  const anchors = new Uint32Array(points);
  for (let i = 0; i < vertices; i++) {
    const offset = i * 6;
    anchors[attributes[offset]] = i;
    slot.push(attributes[offset + 1]);
    uv.push(attributes[offset + 2] / 8192, attributes[offset + 3] / 8192);
    lids.push(attributes[offset + 4] / 8192, attributes[offset + 5] / 8192);
    for (let k = 0; k < layers.length; k++) {
      const p = 3 * (k * points + attributes[offset]);
      for (let j = 0; j < 3; j++) layers[k][3 * i + j] = xyz[p + j] / 100000;
    }
  }
  for (const [name, values, n] of [['slot', slot, 1], ['uv', uv, 2], ['lids', lids, 2]]) {
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, n));
  }
  const uniforms = { iris: { value: iris }, skin: { value: null }, lid: { value: null }, blink: { value: new THREE.Vector2() } };
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: THREE.DoubleSide }));
  const features = facialHair(details, anchors);
  mesh.add(features.lines);
  function deform(weights) {
    let left = 0, right = 0;
    for (let i = 0; i < weights.length; i++) {
      left += weights[i] * blinks[i][0];
      right += weights[i] * blinks[i][1];
    }
    uniforms.blink.value.set(left, right);
    const mix = [...weights, 4 * left * (1 - left), 4 * right * (1 - right)];
    position.array.set(layers[0]);
    mix.forEach((value, i) => {
      if (!value) return;
      const delta = layers[i + 1];
      for (let j = 0; j < delta.length; j++) position.array[j] += value * delta[j];
    });
    position.needsUpdate = true;
    features.follow(position.array);
    geometry.computeVertexNormals();
  }
  return { mesh, uniforms, deform, rest: layers[0], lidArcs: layers.slice(-2) };
}

/** Reapply the six-point brow, lash and beard curves to their moving face vertices, behind the fringe. */
function facialHair(data, anchors) {
  const records = new Int16Array(data);
  const count = records.length / 5;
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);
  const indices = [], colors = [], bindings = [];
  for (let i = 0; i < count; i++) {
    if (i % 6) indices.push(i - 1, i);
    bindings.push(3 * anchors[records[5 * i + 3]]);
    colors.push(.008, .004, .003, Math.min(.24, records[5 * i + 4] * .007));
  }
  geometry.setIndex(indices);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  const material = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  function follow(face) {
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < 3; k++) positions.array[3 * i + k] = face[bindings[i] + k] + records[5 * i + k] * .00001;
    }
    positions.needsUpdate = true;
  }
  return { lines, follow };
}

/** Each instance draws one tapered ribbon. Its two sides use the same wet-adjusted center and tangent. */
function groom(data, order) {
  const samples = new Int16Array(data);
  const width = 2048, height = Math.ceil(samples.length / (4 * width));
  const pixels = new Int16Array(width * height * 4);
  pixels.set(samples);
  const map = new THREE.DataTexture(pixels, width, height, THREE.RGBAIntegerFormat, THREE.ShortType);
  map.internalFormat = 'RGBA16I';
  map.needsUpdate = true;
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.instanceCount = samples.length / (8 * 14);
  const triangles = [];
  for (let i = 0; i < 26; i += 2) triangles.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  geometry.setIndex(triangles);
  const material = new THREE.ShaderMaterial({
    uniforms: { strands: { value: map }, rain: { value: 0 }, pigment: { value: new THREE.Color() }, size: { value: previewSize } },
    side: THREE.DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false,
    vertexShader: `
      uniform highp isampler2D strands;
      uniform float rain, size;
      uniform vec3 pigment;
      varying vec4 fiber;
      varying vec2 edge;
      vec4 recordAt(int index) {
        return vec4(texelFetch(strands, ivec2(index % 2048, index / 2048), 0));
      }
      vec3 center(int index) {
        return recordAt(index).xyz + rain * recordAt(index + 1).xyz;
      }
      void main() {
        int knot = gl_VertexID / 2;
        int index = gl_InstanceID * 28 + knot * 2;
        vec4 dry = recordAt(index), wet = recordAt(index + 1);
        vec3 point = (dry.xyz + rain * wet.xyz) * .00001;
        vec3 segment = center(index + (knot < 13 ? 2 : 0)) - center(index - (knot > 0 ? 2 : 0));
        vec3 tangent = normalize(normalMatrix * segment + vec3(1e-6));
        vec3 view = (modelViewMatrix * vec4(point, 1.)).xyz;
        gl_Position = projectionMatrix * vec4(view, 1.);
        vec2 axis = tangent.xy + tangent.z * view.xy / -view.z;
        vec2 across = normalize(vec2(-axis.y, axis.x) + vec2(1e-6));
        float radius = wet.w * .000001 * projectionMatrix[1][1] * size * .5 / gl_Position.w;
        float temple = smoothstep(.058, .085, abs(dot(point.xy, vec2(.989, .148))));
        radius *= mix(1.55, 1.35, rain) + .64 * temple;
        float side = (gl_VertexID % 2 == 0) ? -1. : 1.;
        edge = vec2(side * (radius + .5), radius);
        gl_Position.xy += across * edge.x * (2. / size) * gl_Position.w;
        vec3 normal = normalize(normalMatrix * (point - vec3(0., 0., .045)));
        vec3 light = normalize(vec3(.54, .31, .49));
        vec3 halfVector = normalize(light - normalize(view));
        float tilt = dot(tangent, halfVector) + .05;
        float spec = exp(-mix(15., 44., rain) * tilt * tilt);
        float diffuse = .76 + .61 * max(0., dot(light, normal));
        float rim = pow(max(0., dot(normal, normalize(vec3(-1., .6, -.15)))), 4.);
        float tone = abs(dry.w) / 1024.;
        tone = mix(tone, .28 + .84 * pow(tone, .67), smoothstep(.025, .32, pigment.r));
        vec3 shaft = pigment * tone * (1. - .32 * rain);
        vec3 sheen = vec3(.016, .025, .04) * rim + vec3(.011 + .016 * rain) * spec;
        fiber = vec4(shaft * diffuse + sheen, dry.w < 0. ? rain : 1.);
      }
    `,
    fragmentShader: `
      varying vec4 fiber;
      varying vec2 edge;
      void main() {
        float coverage = clamp(min(edge.x + .5, edge.y) - max(edge.x - .5, -edge.y), 0., 1.);
        gl_FragColor = vec4(fiber.rgb, fiber.a * coverage);
        #include <colorspace_fragment>
      }
    `,
  });
  const hair = new THREE.Mesh(geometry, material);
  hair.frustumCulled = false;
  hair.renderOrder = order;
  return hair;
}

/** Use one camera and one deformation for both views. The mannequin stays live when Cycles replaces the portrait. */
export async function preview(canvas, clayCanvas, version, pigments, initial, redraw) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const url = name => `${name}?v=${version}`;
  const loader = new THREE.TextureLoader();
  const texture = name => loader.loadAsync(url(name));
  async function binary(name) {
    const response = await fetch(url(name));
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    return response.arrayBuffer();
  }
  const scene = new THREE.Scene();
  const head = new THREE.Group();
  const cuts = new Map();
  const loading = new Set();
  async function load(style) {
    loading.add(style);
    try {
      const cut = groom(await binary(`hair${style}.bin`), 2);
      cut.visible = false;
      head.add(cut);
      cuts.set(style, cut);
    } finally {
      loading.delete(style);
    }
  }
  const [meta, vertices, iris, details, roots, weather] = await Promise.all([
    fetch(url('mesh.json')).then(r => r.json()), binary('face.bin'), texture('eyes.png'), binary('features.bin'),
    binary('hairRoots.bin').then(data => groom(data, 1)),
    Promise.all([0, 1].map(i => Promise.all([texture(`skin${i}.jpg`), texture(`lids${i}.png`)]))),
    load(initial),
  ]);
  const model = face(vertices, meta, iris, details);
  const drawClay = mannequin(clayCanvas, model.mesh.geometry, model.rest, model.lidArcs);
  head.add(model.mesh, roots);
  head.position.fromArray(meta.pivot);
  scene.add(head);
  const camera = new THREE.PerspectiveCamera(2 * Math.atan(.5 / meta.focal) * 180 / Math.PI, 1, .05, 2);
  camera.rotation.x = Math.PI / 2;
  camera.projectionMatrix.elements[8] = 2 * meta.shift[0];
  camera.projectionMatrix.elements[9] = 2 * meta.shift[1];
  renderer.setSize(previewSize, previewSize, false);
  let previous;
  return ({ style, wet, color, yaw, pitch, points }, weights, showPortrait) => {
    const changed = weights.some((weight, i) => weight !== previous?.[i]);
    if (changed) model.deform(weights);
    previous = weights;
    head.rotation.set(pitch * Math.PI / 180, 0, yaw * Math.PI / 180, 'ZYX');
    const peak = drawClay(head, camera, points, changed);
    if (!cuts.has(style)) {
      if (!loading.has(style)) load(style).then(redraw).catch(error => console.warn('Using Cycles for this cut.', error));
      return { peak, ready: false };
    }
    if (!showPortrait) return { peak, ready: false };
    cuts.forEach((layer, i) => layer.visible = i === style);
    for (const layer of [roots, cuts.get(style)]) {
      layer.material.uniforms.rain.value = wet;
      layer.material.uniforms.pigment.value.set(pigments[color].color);
    }
    [model.uniforms.skin.value, model.uniforms.lid.value] = weather[wet];
    renderer.render(scene, camera);
    return { peak, ready: true };
  };
}
