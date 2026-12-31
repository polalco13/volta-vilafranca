import * as THREE from 'three';

const box = (x, y, a, b) => [
  [x - a, y - b],
  [x + a, y - b],
  [x + a, y + b],
  [x - a, y + b],
  [x - a, y - b],
];
const quarters = line => [
  line,
  line.map(([x, y]) => [1 - x, y]),
  line.map(([x, y]) => [x, 1 - y]),
  line.map(([x, y]) => [1 - x, 1 - y]),
];

/**
 * Relief that repeats every tile, drawn in parts of one tile: lines, the width of a strap, how broad its broken edge is, sunk: the lines are grooves.
 * strapwork: the esgrafiat of Casa Pere Llibre. lozenge: the lattice of its passage front. braid: the carved bands round its windows, running upwards.
 */
const PATTERNS = {
  strapwork: {
    lines: [
      box(0, 0, 0.115, 0.25),
      box(0, 0, 0.255, 0.115),
      box(0.5, 0.5, 0.25, 0.25),
      ...quarters([
        [0.5, 0],
        [0.385, 0.115],
        [0.385, 0.385],
        [0.115, 0.385],
        [0, 0.5],
      ]),
    ],
    width: 0.082,
    edge: 0.016,
  },
  lozenge: {
    lines: [
      [
        [0, 0],
        [1, 1],
      ],
      [
        [0, 1],
        [1, 0],
      ],
    ],
    width: 0.15,
    edge: 0.05,
    sunk: true,
  },
  braid: {
    lines: [
      ...quarters([
        [0.2, 0],
        [0.2, 0.2],
        [0.5, 0.5],
      ]),
      [
        [0, 0],
        [0, 1],
      ],
    ],
    width: 0.09,
    edge: 0.04,
  },
};

const made = new Map(),
  SIZE = 256;

function toLine(x, y, [ax, ay], [bx, by]) {
  const dx = bx - ax,
    dy = by - ay,
    t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}

/**
 * The picture of one tile, made once: red and green hold the slope of the relief, blue how open the ground is to the light, alpha its height.
 * Its rows run upwards, so it is not turned over.
 */
export function patternTexture(name) {
  if (made.has(name)) return made.get(name);
  const { lines, width, edge, sunk } = PATTERNS[name],
    parts = lines
      .flatMap(line => line.slice(1).map((q, i) => [line[i], q]))
      .flatMap(([a, b]) => [-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => [[a[0] + i, a[1] + j], [b[0] + i, b[1] + j]])))
      .filter(L => [0, 1].every(k => Math.min(L[0][k], L[1][k]) < 1.1 && Math.max(L[0][k], L[1][k]) > -0.1)),
    far = new Float32Array(SIZE * SIZE),
    data = new Uint8Array(SIZE * SIZE * 4),
    at = (i, j) => far[((j + SIZE) % SIZE) * SIZE + ((i + SIZE) % SIZE)],
    strap = d => Math.min(1, Math.max(0, (width / 2 + edge / 2 - d) / edge)),
    rise = d => (sunk ? 1 - strap(d) : strap(d));
  for (let j = 0; j < SIZE; j++)
    for (let i = 0; i < SIZE; i++) {
      let d = 9;
      for (const [a, b] of parts) d = Math.min(d, toLine((i + 0.5) / SIZE, (j + 0.5) / SIZE, a, b));
      far[j * SIZE + i] = d;
    }
  for (let j = 0; j < SIZE; j++)
    for (let i = 0; i < SIZE; i++) {
      const o = (j * SIZE + i) * 4,
        h = rise(at(i, j)),
        sx = rise(at(i + 1, j)) - rise(at(i - 1, j)),
        sy = rise(at(i, j + 1)) - rise(at(i, j - 1)),
        open = h > 0.5 ? 1 : sunk ? 0.5 : Math.min(1, 0.45 + (at(i, j) - width / 2) * 9);
      data[o] = 128 + sx * 120;
      data[o + 1] = 128 + sy * 120;
      data[o + 2] = open * 255;
      data[o + 3] = h * 255;
    }
  const t = new THREE.DataTexture(data, SIZE, SIZE);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  made.set(name, t);
  return t;
}
