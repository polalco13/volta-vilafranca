import * as THREE from 'three';

/**
 * The relief of Gaudí's hexagonal tile, traced from a photograph seen square on (Commons, Andreu ledoux bcn-2009 131).
 * Places are in parts of the tile's side: the middle is 0, 0 and one corner points up at 0, 1. The sea anemone lies in that corner, the ammonite in the lower right one,
 * the octopus in the lower left one. Three tiles turned by a third complete each of them.
 */
const RIBS = [
  [[-0.16, 0.5], [-0.26, 0.38], [-0.25, 0.24], [-0.17, 0.12], [-0.1, 0.05]],
  [[-0.12, 0.5], [-0.21, 0.38], [-0.2, 0.24], [-0.14, 0.12], [-0.09, 0.04]],
  [[-0.09, 0.49], [-0.16, 0.36], [-0.155, 0.22], [-0.115, 0.11], [-0.08, 0.03]],
  [[-0.06, 0.47], [-0.1, 0.34], [-0.105, 0.2], [-0.09, 0.1], [-0.075, 0.02]],
  [[-0.03, 0.45], [-0.045, 0.32], [-0.055, 0.18], [-0.065, 0.08], [-0.07, 0.01]],
  [[0, 0.44], [0.02, 0.3], [0, 0.17], [-0.04, 0.07], [-0.065, 0]],
  [[0.03, 0.43], [0.07, 0.3], [0.05, 0.17], [0, 0.08]],
  [[0.06, 0.43], [0.12, 0.3], [0.1, 0.18], [0.06, 0.1]],
  [[0.09, 0.45], [0.19, 0.34], [0.2, 0.25]],
  [[0.12, 0.46], [0.24, 0.35], [0.25, 0.26]],
  [[-0.2, 0.47], [-0.31, 0.37], [-0.3, 0.26]],
];
const LINES = [
  [[-0.72, 0.5], [-0.62, 0.56], [-0.5, 0.64], [-0.34, 0.7], [-0.22, 0.72], [-0.12, 0.7], [-0.1, 0.62], [-0.17, 0.555], [-0.28, 0.58], [-0.42, 0.59], [-0.55, 0.53], [-0.72, 0.5]],
  [[-0.72, 0.485], [-0.6, 0.42], [-0.48, 0.415], [-0.36, 0.465], [-0.3, 0.52]],
  [[-0.57, 0.4], [-0.5, 0.35], [-0.4, 0.355], [-0.32, 0.42]],
  [[0.7, 0.51], [0.58, 0.6], [0.45, 0.66], [0.3, 0.69], [0.2, 0.725], [0.1, 0.72], [0.07, 0.65], [0.12, 0.585], [0.22, 0.57], [0.33, 0.6], [0.36, 0.635]],
  [[0.1, 0.53], [0.2, 0.535], [0.35, 0.515], [0.5, 0.475], [0.68, 0.495]],
  [[0.68, 0.47], [0.56, 0.41], [0.45, 0.345], [0.3, 0.32]],
  [[-0.12, 0.77], [-0.1, 0.83], [-0.04, 0.87], [0.06, 0.885]],
  [[-0.09, 0.77], [-0.07, 0.82], [-0.01, 0.855], [0.07, 0.865]],
  [[-0.06, 0.78], [-0.04, 0.815], [0.02, 0.84], [0.09, 0.845]],
  [[-0.03, 0.79], [0, 0.81], [0.05, 0.825], [0.1, 0.825]],
  [[0.3, 0.28], [0.3, 0.13], [0.4, 0.08], [0.5, 0.12], [0.51, 0.21], [0.45, 0.28], [0.39, 0.25], [0.4, 0.16]],
  [[0.6, 0.42], [0.6, 0.34], [0.68, 0.3], [0.75, 0.36], [0.72, 0.43], [0.66, 0.42], [0.65, 0.36]],
  [[-0.8, 0.25], [-0.72, 0.3], [-0.66, 0.34], [-0.6, 0.32], [-0.55, 0.36]],
  [[-0.82, 0.16], [-0.7, 0.19], [-0.6, 0.22], [-0.5, 0.21], [-0.4, 0.2]],
  [[-0.82, 0.13], [-0.7, 0.1], [-0.6, 0.07], [-0.52, 0.1], [-0.46, 0.17], [-0.4, 0.2]],
  [[-0.3, -0.1], [-0.32, -0.17], [-0.42, -0.23], [-0.35, -0.27], [-0.2, -0.3], [-0.05, -0.32], [0.02, -0.29], [0.06, -0.22], [0.05, -0.17]],
  [[0, -0.53], [-0.06, -0.6], [-0.07, -0.68], [0, -0.72], [0.08, -0.72], [0.14, -0.69]],
  [[-0.35, -0.34], [-0.34, -0.41]],
];
const ARMS = [
  [[-0.79, -0.37], [-0.83, -0.3], [-0.82, -0.15], [-0.76, -0.06], [-0.65, 0], [-0.5, 0.02], [-0.38, 0], [-0.28, -0.04], [-0.2, -0.03], [-0.14, 0.02], [-0.15, 0.08], [-0.2, 0.1]],
  [[-0.77, -0.48], [-0.74, -0.42], [-0.62, -0.38], [-0.5, -0.38], [-0.4, -0.43], [-0.32, -0.5], [-0.26, -0.6], [-0.22, -0.72], [-0.18, -0.82], [-0.12, -0.89], [-0.04, -0.9], [-0.01, -0.85], [-0.06, -0.82]],
];
/** Fields of pearls: outline, distance from pearl to pearl, size of one. */
const PEARLS = [
  [[[-0.78, -0.12], [-0.65, -0.05], [-0.45, -0.03], [-0.3, -0.09], [-0.33, -0.17], [-0.43, -0.22], [-0.4, -0.3], [-0.37, -0.35], [-0.6, -0.34], [-0.76, -0.37], [-0.79, -0.25]], 0.074, 0.026],
  [[[-0.72, -0.5], [-0.62, -0.43], [-0.46, -0.43], [-0.36, -0.53], [-0.29, -0.68], [-0.25, -0.8], [-0.3, -0.84], [-0.6, -0.67], [-0.78, -0.55]], 0.074, 0.026],
  [[[-0.83, 0.46], [-0.72, 0.47], [-0.58, 0.4], [-0.56, 0.36], [-0.64, 0.34], [-0.74, 0.3], [-0.83, 0.25]], 0.04, 0.012],
  [[[-0.83, 0.1], [-0.6, 0.05], [-0.5, 0.09], [-0.36, 0.2], [-0.26, 0.12], [-0.24, 0.02], [-0.5, 0.05], [-0.7, 0], [-0.83, -0.08]], 0.045, 0.013],
];
const SHELL = { x: 0.866, y: -0.5, r: 0.8 };

export const GAUDI = { size: 512, metres: 0.32, side: 0.144338 };

/** Points close together on a soft curve through the given ones. */
function curve(points, step = 0.006) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [p, a, b, q] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let j = 0; j < n; j++) {
      const t = j / n,
        s = t * t,
        c = s * t;
      out.push([0, 1].map(k => 0.5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * s + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * c)));
    }
  }
  out.push(points.at(-1));
  return out;
}
const within = (P, x, y) => P.reduce((c, a, i) => { const b = P[(i + 1) % P.length]; return a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !c : c; }, false);

/** Heights of the relief from 0 to 1, row by row from below, in short pieces of work. */
export function* relief({ size, metres, side } = GAUDI) {
  const H = new Float32Array(size * size),
    unit = metres / side / size,
    from = -metres / side / 2,
    cell = v => (v - from) / unit,
    ridge = (points, wide, tall) => {
      for (const [x, y] of points) {
        const x0 = Math.max(0, Math.floor(cell(x - wide))),
          x1 = Math.min(size - 1, Math.ceil(cell(x + wide))),
          y0 = Math.max(0, Math.floor(cell(y - wide))),
          y1 = Math.min(size - 1, Math.ceil(cell(y + wide)));
        for (let j = y0; j <= y1; j++)
          for (let i = x0; i <= x1; i++) {
            const d = Math.hypot(from + (i + 0.5) * unit - x, from + (j + 0.5) * unit - y) / wide;
            if (d < 1) H[j * size + i] = Math.max(H[j * size + i], tall * Math.sqrt(1 - d * d));
          }
      }
    };
  for (let j = 0; j < size; j++) {
    const y = from + (j + 0.5) * unit;
    for (let i = 0; i < size; i++) {
      const x = from + (i + 0.5) * unit,
        dx = x - SHELL.x,
        dy = y - SHELL.y,
        r = Math.hypot(dx, dy);
      if (r > SHELL.r) continue;
      const a = Math.atan2(dy, dx) + 0.05 * Math.sin(r * 42),
        row = (r / 0.146) % 1,
        rib = 0.5 + 0.5 * Math.cos(a * 27 + r * 1.5),
        edge = Math.min(1, (SHELL.r - r) / 0.14, r / 0.05);
      H[j * size + i] = edge * (0.12 + 0.6 * Math.sin(Math.PI * row) ** 0.7 * rib + 0.28 * rib ** 6);
    }
    if (j % 64 === 63) yield;
  }
  for (const l of RIBS) ridge(curve(l), 0.024, 0.9);
  yield;
  for (const l of LINES) ridge(curve(l), 0.02, 0.62);
  yield;
  for (const l of ARMS) {
    ridge(curve(l), 0.032, 1);
    ridge([l[0]], 0.045, 1);
    yield;
  }
  for (const [outline, step, r] of PEARLS) {
    const dots = [];
    for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) {
      const p = [(i + (j & 1) / 2) * step, j * step * 0.866];
      if (within(outline, ...p)) dots.push(p);
    }
    ridge(dots, r, 0.8);
    yield;
  }
  return H;
}

/** The relief as slopes in red and green and height in blue. Flat until fill() has run; fill() hands out its work in pieces. */
export function gaudiRelief() {
  const { size, metres } = GAUDI,
    data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) data.set([128, 128, 60, 255], i);
  const texture = new THREE.DataTexture(data, size, size);
  Object.assign(texture, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  return {
    texture,
    *fill() {
      const H = yield* relief(),
        deep = 0.0024 / (metres / size) / 2,
        at = (i, j) => H[Math.min(size - 1, Math.max(0, j)) * size + Math.min(size - 1, Math.max(0, i))],
        soft = (i, j) => (at(i, j) * 4 + at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1)) / 8;
      for (let j = 0; j < size; j++) {
        for (let i = 0; i < size; i++) {
          const o = (j * size + i) * 4;
          data[o] = 128 - Math.max(-1, Math.min(1, (soft(i + 1, j) - soft(i - 1, j)) * deep)) * 127;
          data[o + 1] = 128 - Math.max(-1, Math.min(1, (soft(i, j + 1) - soft(i, j - 1)) * deep)) * 127;
          data[o + 2] = 40 + soft(i, j) * 215;
        }
        if (j % 48 === 47) yield;
      }
      texture.needsUpdate = true;
    },
  };
}

export const GAUDI_RELIEF = gaudiRelief();
let begun = false;
/** Carves the relief the first time paving of this kind comes near, a few milliseconds at a time. */
export function carve() {
  if (begun) return;
  begun = true;
  const work = GAUDI_RELIEF.fill(),
    later = globalThis.requestIdleCallback || (f => setTimeout(f, 16)),
    slice = () => {
      const start = performance.now();
      while (performance.now() - start < 5) if (work.next().done) return;
      later(slice);
    };
  later(slice);
}
