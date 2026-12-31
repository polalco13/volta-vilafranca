import * as THREE from 'three';

/** Metres covered by one repeat of the tile picture, before scaling. */
const REPEAT = 0.98;
const ROAD = -0.885,
  INNER = -0.68;

const lerp = (a, b, t) => a + (b - a) * t;

/** Half the thickness of the back at height y: the iron plates lie against it. */
export const backHalf = y => lerp(0.125, 0.07, Math.min(1, Math.max(0, (y - 0.5) / 0.24)));
/** Where the end of the back stands at height y. */
export const backEnd = y => lerp(0.255, 0.175, Math.min(1, Math.max(0, (y - 0.5) / 0.24)));

/** Steps of the bench from the ground up: height, half width at the road, half width at the far end, far end, corner radius, flare into the end wall, dirt. */
const STEPS = {
  foot: [[0, 0.625, 0.445, 0.5, 0.15, 0, 0.88], [0.012, 0.62, 0.44, 0.495, 0.15, 0, 0.9], [0.028, 0.55, 0.4, 0.44, 0.14, 0, 0.82], [0.062, 0.475, 0.365, 0.385, 0.12, 0, 0.74], [0.12, 0.445, 0.345, 0.36, 0.11, 0, 0.76], [0.215, 0.44, 0.345, 0.36, 0.11, 0, 0.72], [0.255, 0.465, 0.39, 0.405, 0.12, 0, 0.66], [0.278, 0.54, 0.5, 0.505, 0.14, 0, 0.7]],
  lip: [[0.278, 0.54, 0.5, 0.505, 0.14, 0, 0.7], [0.295, 0.585, 0.56, 0.565, 0.15, 0, 0.86], [0.327, 0.607, 0.588, 0.59, 0.16, 0, 0.97], [0.36, 0.602, 0.584, 0.587, 0.16, 0, 1], [0.383, 0.572, 0.55, 0.555, 0.15, 0, 1]],
  seat: [[0.383, 0.572, 0.55, 0.555, 0.15, 0, 1], [0.39, 0.49, 0.46, 0.49, 0.14, 0, 1], [0.388, 0.32, 0.3, 0.385, 0.13, 0.06, 0.96], [0.395, 0.225, 0.21, 0.315, 0.12, 0.14, 0.9]],
  back: [[0.395, 0.225, 0.21, 0.315, 0.12, 0.14, 0.9], [0.425, 0.18, 0.165, 0.28, 0.115, 0.17, 0.95], [0.5, 0.145, 0.125, 0.25, 0.11, 0.19, 0.98], [0.6, 0.12, 0.1, 0.22, 0.1, 0.19, 1], [0.7, 0.092, 0.08, 0.19, 0.08, 0.17, 1], [0.74, 0.078, 0.066, 0.175, 0.066, 0.14, 1], [0.757, 0.05, 0.04, 0.145, 0.04, 0.09, 0.95], [0.76, 0.001, 0.001, 0.11, 0.001, 0.03, 0.9]],
};

/** The outline of one step: from the end wall along one side, round the far end and back. */
function outline([, road, walk, end, r], flare, far) {
  const side = far ? [0, 1] : [0, 0.05, 0.1, 0.15, 0.2, 0.35, 0.55, 0.78, 1],
    bend = far ? [0.5] : [0.17, 0.33, 0.5, 0.67, 0.83],
    across = far ? [0.5] : [0, 0.25, 0.5, 0.75, 1],
    z0 = INNER - 0.03,
    z1 = end - r,
    left = side.map(t => {
      const z = lerp(z0, z1, t),
        s = Math.min(1, Math.max(0, (INNER + 0.17 - z) / 0.17));
      return [-(lerp(road, walk, t) + flare * (1 - Math.sqrt(1 - s * s))), z];
    }),
    corner = bend.map(t => [-walk + r - r * Math.cos((t * Math.PI) / 2), z1 + r * Math.sin((t * Math.PI) / 2)]),
    front = across.map(t => {
      const x = (walk - r) * (2 * t - 1);
      return [x, end + 0.035 * (1 - (x / walk) ** 2) - 0.035 * (1 - ((walk - r) / walk) ** 2)];
    });
  return [...left, ...corner, ...front, ...corner.map(([x, z]) => [-x, z]).reverse(), ...left.map(([x, z]) => [-x, z]).reverse()];
}

/** A skin over rows of points of equal length. `chart(point, run, climb)` gives the place on the tile picture from the way along the middle row and across the rows. */
function skin(rows, dirt, chart) {
  const wide = rows[0].length,
    pos = [],
    col = [],
    uv = [],
    index = [];
  const middle = rows[Math.floor(rows.length / 2)],
    runs = [0];
  for (let j = 1; j < wide; j++) runs.push(runs[j - 1] + Math.hypot(...middle[j].map((v, n) => v - middle[j - 1][n])));
  let climb = 0;
  rows.forEach((row, i) => {
    if (i) climb += Math.hypot(...row[Math.floor(wide / 3)].map((v, n) => v - rows[i - 1][Math.floor(wide / 3)][n]));
    row.forEach((p, j) => {
      pos.push(...p);
      const d = dirt[i];
      col.push(d, d ** 1.15, d ** 1.4);
      const [u, v] = chart(p, runs[j], climb);
      uv.push(u / REPEAT, v / REPEAT);
      if (i && j) index.push((i - 1) * wide + j - 1, i * wide + j, i * wide + j - 1, (i - 1) * wide + j - 1, (i - 1) * wide + j, i * wide + j);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Makes the normals of neighbouring skins agree where their edges meet. */
function weld(list) {
  const seen = new Map(),
    key = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)].map(v => Math.round(v * 2000)).join();
  for (const g of list) {
    const p = g.attributes.position,
      n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const s = seen.get(key(p, i)) || [0, 0, 0];
      seen.set(key(p, i), [s[0] + n.getX(i), s[1] + n.getY(i), s[2] + n.getZ(i)]);
    }
  }
  for (const g of list) {
    const p = g.attributes.position,
      n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const s = seen.get(key(p, i)),
        l = Math.hypot(...s) || 1;
      n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l);
    }
  }
}

const around = (p, run, climb) => [run, climb],
  flat = p => [p[0] + 0.31, p[2] + 0.17];

function seats(far) {
  const pick = list => (far ? list.filter((_, i) => i % 3 === 0 || i === list.length - 1) : list),
    part = (name, chart, shift) => {
      const steps = pick(STEPS[name]);
      return skin(steps.map(s => outline(s, s[5], far).map(([x, z]) => [x, s[0], z])), steps.map(s => s[6]), (p, run, climb) => chart(p, run + shift, climb + shift));
    },
    list = [part('foot', around, 0), part('lip', around, 0.37), part('seat', flat, 0), part('back', around, 0.61)];
  weld(list);
  return list;
}

/** The end wall towards the road with its arched top, its edge rounded over. */
function endWall(far) {
  const top = [[0.595, 0], [0.597, 0.2], [0.594, 0.42], [0.582, 0.5], [0.548, 0.575], [0.475, 0.643], [0.385, 0.697], [0.2, 0.765], [0, 0.792]],
    half = far ? top.filter((_, i) => i % 2 === 0) : top,
    edge = [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])],
    shrink = d => edge.map(([x, y]) => [x * (1 - d / 0.6), y > 0.3 ? y - d : y]),
    layers = far ? [[0, ROAD], [0, INNER]] : [[0.045, ROAD], [0.018, ROAD + 0.008], [0.004, ROAD + 0.028], [0, ROAD + 0.055], [0, INNER - 0.05], [0.006, INNER - 0.022], [0.03, INNER]],
    rim = skin(layers.map(([d, z]) => shrink(d).map(([x, y]) => [x, y, z])), layers.map(() => 0.98), around),
    face = (d, z, s) => {
      const P = shrink(d),
        tris = THREE.ShapeUtils.triangulateShape(P.map(q => new THREE.Vector2(...q)), []),
        g = new THREE.BufferGeometry(),
        at = tris.flatMap(t => (s < 0 ? [t[0], t[2], t[1]] : t).flatMap(i => [...P[i], z]));
      g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 2 ? s : 0)), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(at.filter((_, i) => i % 3 < 2).map(v => v / REPEAT + 0.4), 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(at.map(() => 0.98), 3));
      return g;
    };
  return [rim, face(layers[0][0], ROAD, -1), face(layers.at(-1)[0], INNER, 1)];
}

/** One of the two round-headed blocks on which the side rods stand. */
function drum(side, far) {
  const n = far ? 6 : 24,
    steps = [[0, 0, 0.94], [0.02, 0.003, 0.97], [0.18, 0.01, 1], [0.265, 0.022, 1], [0.325, 0.048, 1], [0.365, 0.088, 1], [0.388, 0.133, 1], [0.397, 0.19, 0.98]].filter((_, i) => !far || i % 2 === 0 || i === 7),
    rows = steps.map(([y, d]) => Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI * 2,
        p = v => Math.sign(v) * Math.abs(v) ** 0.62;
      return [side * 0.59 + p(Math.sin(a)) * Math.max(0.001, 0.195 - d), y, -0.725 + p(Math.cos(a)) * Math.max(0.001, 0.165 - d * 0.86)];
    }));
  const body = skin(rows.slice(0, far ? 3 : 6), steps.map(s => s[2]), around),
    head = skin(rows.slice(far ? 2 : 5), steps.map(s => s[2]), flat);
  weld([body, head]);
  return [body, head];
}

export const bench = far => [...seats(far), ...endWall(far), ...drum(-1, far), ...drum(1, far)].map(g => (g.index ? g.toNonIndexed() : g));

/** The pieces of tile of one repeat: outlines in parts of the repeat with a number for their colour. */
function pieces(hash) {
  const n = 18,
    seed = (i, j) => {
      const a = ((i % n) + n) % n,
        b = ((j % n) + n) % n;
      return [(i + 0.5 + (hash(a, b) - 0.5) * 1.2) / n, (j + 0.5 + (hash(b + 60, a) - 0.5) * 1.2) / n];
    },
    cut = (P, [x, y], [nx, ny]) => P.flatMap((p, i) => {
      const q = P[(i + 1) % P.length],
        d = (p[0] - x) * nx + (p[1] - y) * ny,
        e = (q[0] - x) * nx + (q[1] - y) * ny,
        t = d / (d - e);
      return [...(d <= 0 ? [p] : []), ...(d < 0 !== e < 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [])];
    }),
    list = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const c = seed(i, j);
      let P = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([x, y]) => [c[0] + x / n, c[1] + y / n]);
      for (let a = -3; a <= 3; a++)
        for (let b = -3; b <= 3; b++) {
          if (!a && !b) continue;
          const o = seed(i + a, j + b),
            d = [o[0] - c[0], o[1] - c[1]],
            l = Math.hypot(...d),
            gap = 0.0019 + 0.0026 * hash(i + a + j, j + b + 90);
          P = cut(P, [(c[0] + o[0]) / 2 - (d[0] / l) * gap, (c[1] + o[1]) / 2 - (d[1] / l) * gap], [d[0] / l, d[1] / l]);
        }
      const tone = hash(i + 11, j + 5),
        age = hash(i + 31, j + 71),
        size = Math.max(...P.map(p => Math.hypot(p[0] - c[0], p[1] - c[1])));
      if (size * n < 0.78 || hash(i + 3, j + 40) < 0.25) {
        list.push([P, tone, age]);
        continue;
      }
      const turn = hash(i + 17, j + 23) * Math.PI,
        d = [Math.cos(turn), Math.sin(turn)],
        m = [0, 1].map(q => P.reduce((sum, p) => sum + p[q], 0) / P.length),
        gap = 0.0028;
      for (const s of [1, -1]) list.push([cut(P, [m[0] - d[0] * s * gap, m[1] - d[1] * s * gap], [d[0] * s, d[1] * s]), (tone * 7 + s * 0.2 + 1) % 1, age]);
    }
  return list;
}

/** Draws the tiles, as colour or (`deep`) as height. */
export function shards(c, w, h, hash, deep) {
  c.fillStyle = deep ? '#101010' : '#7b766e';
  c.fillRect(0, 0, w, h);
  if (!deep)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = `rgba(${hash(i, 3) > 0.5 ? '160,154,142' : '84,79,72'},.35)`;
      c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 2 + hash(i, 4) * 3, 2 + hash(i, 5) * 3);
    }
  c.lineJoin = 'round';
  for (const [P, tone, age] of pieces(hash)) {
    const v = Math.round(214 + tone * 30),
      warm = 4 + age ** 2 * 26;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const Q = P.map(([x, y]) => [(x + dx) * w, (y + dy) * h]);
      if (Q.every(q => q[0] < 0) || Q.every(q => q[1] < 0) || Q.every(q => q[0] > w) || Q.every(q => q[1] > h)) continue;
      const trace = () => {
        c.beginPath();
        Q.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q)));
        c.closePath();
      };
      trace();
      if (deep) {
        c.fillStyle = '#b8b8b8';
        c.fill();
        c.save();
        trace();
        c.clip();
        c.strokeStyle = '#8a8a8a';
        c.lineWidth = w / 160;
        c.stroke();
        c.restore();
        continue;
      }
      c.fillStyle = `rgb(${v},${Math.round(v - warm * 0.35)},${Math.round(v - warm)})`;
      c.fill();
      c.save();
      trace();
      c.clip();
      c.strokeStyle = 'rgba(120,108,90,.2)';
      c.lineWidth = w / 170;
      c.stroke();
      if (age > 0.86) {
        c.fillStyle = 'rgba(150,112,66,.3)';
        c.beginPath();
        c.ellipse(Q[0][0], Q[0][1], w / 34, w / 50, tone * 6, 0, 7);
        c.fill();
      }
      c.restore();
    }
  }
}
