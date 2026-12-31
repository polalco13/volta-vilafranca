import { FRONT, SIDE, fanFlower, handLeaf, heart, longLeaf, oakLeaf, rosette, vineLeaf } from './lamp_iron.js';
import { HOLES, LEAVES, LINES, ROSETTES } from './lamp_plan.js';
import { backEnd, backHalf } from './lamp_bench.js';

const ROAD = -0.8,
  WALK = 0.122,
  SHIELD = -1.205,
  RAIL = 7,
  LANTERN = { arm: [-4.24, 5.52, 0.158], walk: [0.697, 2.855, 0.147] };

const both = f => [-1, 1].forEach(f);
const taper = (from, to = 0.25) => u => (u < from ? 1 : 1 + ((to - 1) * (u - from)) / (1 - from));
const move = (P, x, y) => P.map(([a, b]) => [a + x, b + y]);
/** A shape turned a quarter about its own length: broad across the plane it is laid in. */
const edgeways = ({ p, n }) => ({ p: p.map(([u, v, w]) => [w, v, u]), n: n.map(([u, v, w]) => [w, v, u]) });
const flip = P => P.map(([a, b]) => [-a, b]);

/** An upright: a core with a plate on either face, held by pairs of rivets. */
function upright(s, z, y0, y1, half, far) {
  if (far) return s.block(-half, half, y0, y1, z - 0.05, z + 0.05);
  s.block(-half * 0.55, half * 0.55, y0, y1, z - 0.04, z + 0.04);
  for (const k of [-1, 1]) {
    s.block(-half, half, y0, y1, z + k * 0.046 - 0.007, z + k * 0.046 + 0.007);
    both(x => s.block(x * half * 0.86 - 0.006, x * half * 0.86 + 0.006, y0, y1, z + k * 0.024 - 0.015, z + k * 0.024 + 0.015));
    for (let y = y0 + 0.52, i = 0; y < y1 - 0.1; i++, y += i % 2 ? 0.085 : 0.36) both(x => s.rivet([x * half * 0.5, y, z + k * 0.053], [0, 0, k], 0.013, 0.009, 5));
  }
}

/** A clamp round an upright. */
function collar(s, x, y, z, a, b, high = 0.045, hex = s.worn) {
  s.block(x - a, x + a, y - high / 2, y + high / 2, z - b, z + b, hex);
  s.rivet([x, y, z - b], [0, 0, -1], 0.01, 0.007, 5);
  s.rivet([x, y, z + b], [0, 0, 1], 0.01, 0.007, 5);
}

/** The ribs of the arm: two straps with a web between them. */
function rib(s, line, high, far) {
  if (far) return s.strap(line, SIDE, { wide: 0.08, thick: high, slack: 0.02, edge: s.iron });
  const shift = d => line.map((p, i) => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(line.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d];
  });
  s.strap(shift(high / 2 - 0.006), SIDE, { wide: 0.088, thick: 0.012, slack: 0.002 });
  s.strap(shift(6e-3 - high / 2), SIDE, { wide: 0.088, thick: 0.012, slack: 0.002 });
  s.strap(line, SIDE, { wide: 0.03, thick: high - 0.02, slack: 0.002, edge: s.iron });
}

/** The two posts, the ribs, the top rail and the struts between them. */
export function frame(s, far) {
  upright(s, ROAD, 0.74, RAIL + 0.02, 0.058, far);
  upright(s, WALK, 0.74, 3.12, 0.052, far);
  rib(s, LINES.rib, 0.064, far);
  rib(s, LINES.arch, 0.054, far);
  rib(s, LINES.diagonal, 0.056, far);
  s.block(-0.036, 0.036, RAIL - 0.032, RAIL + 0.032, -4.7, ROAD, s.iron);
  s.block(-0.014, 0.014, RAIL - 0.014, RAIL + 0.014, -4.86, -4.7, s.iron);
  for (const [top, foot, y] of [[-1.645, -1.68, 5.63], [-2.075, -2.12, 6.09], [-2.54, -2.565, 6.46], [-2.995, -3.005, 6.7]]) s.strap([[top, RAIL], [foot, y]], SIDE, { wide: 0.042, thick: 0.034, edge: s.iron });
  s.block(-0.02, 0.02, 4.98, 7.62, SHIELD - 0.014, SHIELD + 0.014);
  if (far) return;
  for (const [z, y] of [[-3, 6.93], [-3, 6.74], [-2.55, 6.76], [-2.56, 6.42], [-2.085, 6.62], [-2.115, 6.13]]) collar(s, 0, y, z, 0.027, 0.023, 0.03);
  both(x => {
    for (const u of [0.06, 0.13, 0.2, 0.27, 0.34, 0.41, 0.48, 0.55, 0.62, 0.69, 0.76, 0.83, 0.9]) {
      const i = Math.min(LINES.rib.length - 2, Math.floor(u * (LINES.rib.length - 1))),
        t = u * (LINES.rib.length - 1) - i,
        [a, b] = [LINES.rib[i], LINES.rib[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      s.rivet([x * 0.024, a[1] + (b[1] - a[1]) * t - n[1] * 0.031, a[0] + (b[0] - a[0]) * t - n[0] * 0.031], [0, -n[1], -n[0]], 0.011, 0.008, 5);
    }
  });
}

/** The two rods that spring from the blocks beside the seat and meet the post under the belt. */
export function rods(s, far) {
  both(x => {
    const line = [[0.642, 0.24], [0.645, 0.9], [0.642, 1.2], [0.633, 1.35], [0.615, 1.52], [0.582, 1.66], [0.519, 1.82], [0.413, 2.01], [0.292, 2.21], [0.184, 2.4], [0.108, 2.58], [0.078, 2.78]],
      slope = y => -0.775 - 0.02 * Math.max(0, (y - 1.2) / 1.5);
    const map = (a, b, c) => [a * x, b, slope(b) + c];
    if (far) return s.strap(line, map, { wide: 0.06, thick: 0.06, slack: 0.02, edge: s.iron });
    s.strap(line, map, { wide: 0.066, thick: 0.02, slack: 0.0014 });
    s.strap(line.map(([a, b]) => [a - 0.022, b]), map, { wide: 0.022, thick: 0.04, slack: 0.0014, edge: s.iron });
    collar(s, x * 0.632, 0.937, -0.775, 0.05, 0.046, 0.05);
    const hand = handLeaf(),
      oak = oakLeaf();
    for (const [plane, back] of [[FRONT(-0.826), true], [FRONT(-0.724), false]]) {
      s.lay(hand, plane, [x * 0.632, 0.95], [x * 0.632, 1.065], { back });
      s.lay(hand, plane, [x * 0.632, 0.925], [x * 0.627, 0.83], { size: 0.105, back });
      s.lay(oak, plane, [x * 0.622, 0.9], [x * 0.588, 0.63], { size: 0.285, back });
    }
  });
}

/** The scrolls between the posts and in the fields of the arm. */
export function scrolls(s) {
  const strap = (name, o) => s.strap(LINES[name], SIDE, { wide: 0.042, thick: 0.011, ...o });
  for (const name of ['upperScroll', 'middleScroll', 'lowerScroll']) strap(name, { wide: 0.05, thick: 0.02, size: taper(0.6, 0.55) });
  strap('middleHoop', { thick: 0.016, size: taper(0.86, 0.3) });
  for (const name of ['stalkA', 'stalkB', 'stalkC', 'stalkD', 'stalkE', 'stalkF', 'stalkG', 'stalkH']) strap(name, { wide: 0.03, thick: 0.01, size: taper(0.3, 0.6) });
  for (const name of ['upperTendril', 'upperCurl', 'shieldStay', 'tailRight', 'bossStalk']) strap(name);
  both(x => {
    s.strap(LINES.doubleCurl, SIDE, { at: x * 0.026, wide: 0.034, slack: 0.0012 });
    s.strap(LINES.rearLoop, SIDE, { at: x * 0.03, wide: 0.014, thick: 0.009 });
    s.strap(LINES.tipLoop, SIDE, { at: x * 0.03, wide: 0.014, thick: 0.009 });
  });
  for (const name of ['tailLeft', 'footArch', 'postCurl', 'wallCurl']) strap(name, { wide: 0.05, thick: 0.01, slack: 0.0012 });
  strap('footCurl', { wide: 0.03 });
  for (const name of ['leafLoop', 'ribLoop', 'shieldCurlRight', 'shieldCurlLeft']) strap(name, { wide: 0.036, thick: 0.01 });
  for (const name of Object.keys(LINES).filter(q => q.startsWith('field'))) strap(name, { wide: 0.03, thick: 0.009, slack: 0.0042 });
  for (const name of ['finialA', 'finialB', 'finialC', 'finialD', 'crestEnd']) strap(name, { wide: 0.028, thick: 0.009, slack: 0.0045 });
  strap('hook', { wide: 0.036, thick: 0.03, edge: s.iron });
  strap('hookStrap', { wide: 0.03 });
  strap('hookCurl', { wide: 0.03 });
  const leaf = vineLeaf(),
    flower = rosette();
  LEAVES.forEach(([at, to], i) => s.lay(leaf, SIDE, at, to, { size: Math.min(0.3, Math.hypot(to[0] - at[0], to[1] - at[1]) * 1.04), lift: i % 2 ? 0.012 : -0.012, back: i % 2 === 1 }));
  for (const [z, y, r] of ROSETTES) s.lay(flower, SIDE, [z, y], [z, y + 1], { size: r });
  both(x => {
    for (const [z, y] of [[-0.935, 5.665], [-0.85, 5.56], [-0.99, 5.47], [-0.72, 5.5]]) s.lay(flower, SIDE, [z, y], [z, y + 1], { size: 0.08, lift: x * 0.085 });
  });
  collar(s, 0, 5.56, ROAD, 0.075, 0.085, 0.16, s.iron);
  const cushion = heart(),
    end = (z, y, dz, dy, r) => s.lay(cushion, SIDE, [z, y], [z + dz, y + dy], { size: r });
  end(-0.327, 0.848, 0.4, 1, 0.036);
  end(-0.02, 0.868, -1, 0.5, 0.036);
  end(-0.66, 1.262, 0.6, 1, 0.032);
  end(-0.5, 0.835, -0.3, 1, 0.032);
  s.twist([0, LINES.footTwist[0][1], LINES.footTwist[0][0]], [0, LINES.footTwist[1][1], LINES.footTwist[1][0]], { wide: 0.03, turns: 2.6, end: 0.3 });
  s.twist([0, LINES.tipTwist[0][1], LINES.tipTwist[0][0]], [0, LINES.tipTwist[1][1], LINES.tipTwist[1][0]], { wide: 0.03, turns: 1.6 });
}

/** The crest of small double scrolls on the top rail. */
export function crest(s) {
  const one = [[0, 0.02], [0.006, 0.075], [0.04, 0.125], [0.09, 0.122], [0.123, 0.08], [0.11, 0.035], [0.07, 0.025], [0.043, 0.052], [0.062, 0.082], [0.08, 0.06]],
    two = [[0.117, 0.095], [0.14, 0.045], [0.18, 0.022], [0.216, 0.045], [0.214, 0.083], [0.184, 0.092], [0.172, 0.066]],
    o = { wide: 0.026, thick: 0.009, slack: 0.0045 };
  for (const z of [-3.435, -2.985, -2.515, -2.06]) {
    collar(s, 0, RAIL + 0.045, z, 0.015, 0.012, 0.03);
    both(k => {
      for (const line of [one, two]) s.strap(move(k > 0 ? line : flip(line), z, RAIL + 0.03), SIDE, o);
    });
  }
  both(k => s.strap(move(k > 0 ? two : flip(two), -1.795 - k * 0.165, RAIL + 0.012), SIDE, o));
}

/** The belt of flowers that ties the two posts together. */
export function belt(s, far) {
  if (far) return s.block(-0.13, 0.13, 2.65, 2.88, -0.95, 0.24);
  both(x => {
    for (const y of [2.868, 2.66]) s.block(x * 0.062 - 0.008, x * 0.062 + 0.008, y - 0.027, y + 0.027, ROAD, WALK);
  });
  const flower = fanFlower(),
    spots = [-0.697, -0.458, -0.217, 0.014],
    ring = [[0.128, -0.7], [0.128, 0.1], [0.135, 0.18], [0.08, 0.235], [0, 0.245], [-0.08, 0.235], [-0.135, 0.18], [-0.128, 0.1], [-0.128, -0.7], [-0.135, -0.87], [-0.08, -0.925], [0, -0.935], [0.08, -0.925], [0.135, -0.87], [0.128, -0.7]];
  for (const y of [2.893, 2.634]) s.strap(ring, (a, b, c) => [a, y + c, b], { wide: 0.03, thick: 0.009 });
  const claw = (x, y, z, up, out) => {
    for (const k of [-1, 0, 1]) {
      const side = [out[2] * k, 0, -out[0] * k],
        way = [out[0] * 0.05 + side[0] * 0.05, up * (k ? 0.07 : 0.092), out[2] * 0.05 + side[2] * 0.05];
      s.thorn([x, y, z], way, [-out[0] * 0.012 - side[0] * 0.012, 0, -out[2] * 0.012 - side[2] * 0.012]);
    }
  };
  both(x => {
    for (const z of spots) {
      s.lay(flower, SIDE, [z, 2.762], [z, 3.762], { size: 0.116, lift: x * 0.137, back: x < 0 });
      s.rivet([x * 0.14, 2.762, z], [x, 0, 0], 0.024, 0.02, 7);
    }
    for (const z of [-0.578, -0.338, -0.1]) {
      s.block(x * 0.124 - 0.005, x * 0.124 + 0.005, 2.62, 2.905, z - 0.014, z + 0.014);
      for (const k of [-1, 1]) claw(x * 0.128, 2.764 + k * 0.14, z, k, [x, 0, 0]);
    }
    for (const z of [ROAD, WALK]) for (const k of [-1, 1]) claw(x * 0.132, 2.764 + k * 0.14, z, k, [x, 0, 0]);
    s.strap([[-0.12, 2.74], [0.12, 2.74]], x > 0 ? FRONT(0.235) : FRONT(-0.925), { wide: 0.008, thick: 0.026 });
  });
  for (const [x, z, a] of [[1, 0.2, 0.8], [-1, 0.2, -0.8], [1, -0.885, 2.34], [-1, -0.885, -2.34], [0, 0.25, 0], [0, -0.94, Math.PI]]) {
    const c = Math.cos(a),
      n = Math.sin(a),
      map = (u, v, w) => [x * 0.118 + u * c + w * n, v, z - u * n + w * c],
      out = [n, 0, c];
    s.lay(flower, map, [0, 2.762], [0, 3.762], { size: 0.105, lift: 0.016 });
    s.rivet(map(0, 2.762, 0.02), out, 0.022, 0.018, 7);
    for (const k of [-1, 1]) claw(...map(0, 2.764 + k * 0.14, 0), k, out);
  }
}

/** The plate across the posts, the scrolls at the foot and the straps that hold the ironwork on the bench. */
export function foot(s, far) {
  if (far) return s.block(-0.034, 0.034, 1.4, 1.497, ROAD, WALK);
  both(x => s.block(x * 0.034 - 0.005, x * 0.034 + 0.005, 1.4, 1.497, ROAD, WALK));
  both(x => {
    for (const z of [-0.66, -0.47, -0.2, 0.02]) s.rivet([x * 0.039, 1.448, z], [x, 0, 0], 0.011, 0.007, 5);
    s.block(x * 0.036 - 0.006, x * 0.036 + 0.006, 0.762, 0.797, -0.74, 0.06);
  });
  collar(s, 0, 1.36, ROAD, 0.082, 0.066, 0.046);
  collar(s, 0, 0.925, WALK, 0.07, 0.064, 0.05);
  collar(s, 0, 0.93, ROAD, 0.074, 0.064, 0.045);
  collar(s, 0, 0.785, WALK, 0.076, 0.07, 0.062);
  const cushion = heart(),
    leaf = longLeaf(v => 0.2 * Math.sin(Math.min(1, v * 0.93 + 0.1) * Math.PI) ** 0.8 + 0.035 * Math.sin(v * 17) * v, { steps: 10, fold: 0.4, bow: 0.16 }),
    blade = edgeways(longLeaf(v => 0.17 * Math.sin(Math.min(1, v * 0.85 + 0.12) * Math.PI) ** 0.7 + 0.03 * Math.sin(v * 15) * v, { steps: 10, fold: 0.3, bow: -0.16 })),
    ring = [[0.064, 1.32], [0.064, 1.16], [0.066, 1.02], [0.09, 0.92], [0.15, 0.83], [0.23, 0.765], [0.33, 0.732], [0.43, 0.745], [0.52, 0.8], [0.578, 0.9], [0.59, 1], [0.568, 1.07], [0.51, 1.125], [0.44, 1.142], [0.36, 1.12], [0.31, 1.06], [0.3, 1], [0.33, 0.94], [0.385, 0.922], [0.43, 0.95], [0.44, 1], [0.425, 1.03]];
  both(k => {
    const map = FRONT(ROAD, k),
      heartAt = (x, y, dx, dy, r) => s.lay(cushion, map, [x, y], [x + dx, y + dy], { size: r });
    s.strap(ring, map, { wide: 0.048, thick: 0.01, slack: 0.0011 });
    heartAt(0.392, 1.0, -0.6, 1, 0.052);
    s.strap([[0.058, 1.33], [0.07, 1.46], [0.105, 1.55], [0.16, 1.6], [0.22, 1.602], [0.272, 1.565], [0.286, 1.505], [0.258, 1.455], [0.21, 1.445], [0.17, 1.475], [0.166, 1.51]], map, { wide: 0.048, thick: 0.01, slack: 0.0011 });
    heartAt(0.205, 1.52, -0.2, 1, 0.045);
    s.strap([[0.062, 1.35], [0.076, 1.41], [0.11, 1.45], [0.16, 1.45], [0.2, 1.42], [0.206, 1.385], [0.175, 1.356], [0.135, 1.364], [0.118, 1.395]], map, { wide: 0.048, thick: 0.01, slack: 0.0011 });
    heartAt(0.15, 1.402, -0.2, 1, 0.038);
    s.strap([[0.5, 1.132], [0.43, 1.158], [0.375, 1.158], [0.335, 1.18]], map, { wide: 0.026, thick: 0.014 });
    s.lay(leaf, map, [0.385, 1.15], [0.285, 1.3], { size: 0.185, lift: -0.012, back: k < 0 });
    s.lay(leaf, map, [0.37, 1.16], [0.265, 1.03], { size: 0.17, lift: -0.012, back: k > 0 });
    s.twist(map(0.35, 1.175, 0.012), map(0.175, 1.325, 0.012), { wide: 0.036, thick: 0.012, turns: 3.2, end: 0.25, steps: 4 });
    s.twist(map(0.345, 1.14, 0.012), map(0.14, 1.012, 0.012), { wide: 0.036, thick: 0.012, turns: 3.4, end: 0.25, steps: 4 });
    s.lay(blade, map, [0.07, 1.0], [0.262, 0.775], { size: 0.29 });
    curls(s, map(0, 0, 0)[2], k);
  });
  hooks(s);
}

/** Twisted straps up the middle of the end wall, ending in rolled curls before the post. */
function curls(s, z, k) {
  const face = -0.912,
    x = k * 0.029;
  s.twist([x, 0, face], [x, 0.8, face + 0.012], { wide: 0.06, thick: 0.011, turns: 2, steps: 7, phase: Math.PI / 2 });
  s.ribbon([[x, 0.79, face + 0.012], [x * 1.1, 0.9, -0.9], [x * 1.3, 0.99, -0.905], [x * 1.45, 1.045, -0.93], [x * 1.55, 1.09, -0.962], [x * 1.6, 1.13, -0.955], [x * 1.6, 1.145, -0.92], [x * 1.6, 1.115, -0.89], [x * 1.6, 1.085, -0.905], [x * 1.6, 1.095, -0.93]], [1, 0, 0], { wide: 0.05, thick: 0.009, slack: 0.001 });
  s.ribbon([[x * 0.8, 0.8, face + 0.006], [x * 0.9, 0.88, -0.925], [x * 1.2, 0.935, -0.945], [x * 1.2, 0.952, -0.968], [x * 1.2, 0.93, -0.982], [x * 1.2, 0.915, -0.962]], [1, 0, 0], { wide: 0.044, thick: 0.009, slack: 0.001 });
  s.ribbon([[x * 1.7, 0.95, -0.868], [x * 1.9, 1.06, -0.868], [x * 2.1, 1.17, -0.875], [x * 2.15, 1.245, -0.9], [x * 2.15, 1.285, -0.945], [x * 2.15, 1.265, -0.99], [x * 2.15, 1.21, -0.995], [x * 2.15, 1.17, -0.96], [x * 2.15, 1.185, -0.925], [x * 2.15, 1.215, -0.935]], [1, 0, 0], { wide: 0.05, thick: 0.009, slack: 0.001 });
  s.block(-0.043, 0.043, 1.125, 1.168, -0.874, -0.86, s.worn);
}

/** Straps from the walk post down over the back of the bench, each ending in a plate with three bosses. */
function hooks(s) {
  const plate = longLeaf(v => 0.52 * Math.min(1, 0.25 + v * 2.4) * Math.min(1, (1.02 - v) * 1.9), { steps: 6, fold: -0.1, bow: 0.1, thick: 0.07 }),
    lean = (y, out) => backHalf(y) + out,
    hang = (path, map, at, to, size) => {
      s.strap(path, map, { wide: 0.03, thick: 0.009 });
      s.stamp(plate, ([u, v, w]) => map(at[0] + (to[0] - at[0]) * v, at[1] + (to[1] - at[1]) * v, u * size + w * 0.1 + 0), ([u, v, w]) => {
        const zero = map(0, 0, 0),
          d = Math.hypot(to[0] - at[0], to[1] - at[1]),
          e = [(to[0] - at[0]) / d, (to[1] - at[1]) / d],
          n = map(-e[1] * w + e[0] * v, e[0] * w + e[1] * v, u);
        return n.map((q, i) => q - zero[i]);
      });
      const zero = map(0, 0, 0),
        d = Math.hypot(to[0] - at[0], to[1] - at[1]),
        n = map((at[1] - to[1]) / d, (to[0] - at[0]) / d, 0).map((q, i) => q - zero[i]),
        along = (t, c) => map(at[0] + (to[0] - at[0]) * t, at[1] + (to[1] - at[1]) * t, c);
      for (const [t, c] of [[0.52, -0.27], [0.52, 0.27], [0.76, 0]]) s.rivet(along(t, c * size), n, 0.017, 0.017, 6);
    };
  both(x => {
    for (const [z0, dz] of [[WALK, 0], [WALK - 0.03, -0.1]]) {
      const map = (a, b, c) => [x * a, b, z0 + dz * Math.min(1, Math.max(0, (0.78 - b) / 0.2)) + c];
      hang([[0.07, 0.785], [0.1, 0.765], [lean(0.7, 0.012), 0.7], [lean(0.65, 0.012), 0.65]], map, [lean(0.66, 0.012), 0.66], [lean(0.53, 0.014), 0.53], 0.125);
    }
    const map = (a, b, c) => [x * a, b, -0.352 + c];
    hang([[0.02, 0.79], [0.05, 0.785], [0.085, 0.765], [lean(0.72, 0.012), 0.72]], map, [lean(0.755, 0.004), 0.755], [lean(0.632, 0.014), 0.632], 0.125);
    const c0 = [[0.066, 0.92], [0.078, 0.98], [0.108, 1.015], [0.146, 1.0], [0.15, 0.965], [0.122, 0.948], [0.106, 0.97]];
    s.strap(c0, FRONT(WALK, x), { wide: 0.045, thick: 0.009, slack: 0.001 });
  });
  const end = (a, b, c) => [c, b, a];
  hang([[WALK + 0.07, 0.785], [WALK + 0.09, 0.765], [backEnd(0.7) + 0.014, 0.7], [backEnd(0.65) + 0.014, 0.65]], end, [backEnd(0.66) + 0.014, 0.66], [backEnd(0.53) + 0.016, 0.53], 0.12);
  s.strap([[WALK + 0.06, 0.92], [WALK + 0.075, 0.985], [WALK + 0.11, 1.02], [WALK + 0.152, 1.0], [WALK + 0.152, 0.955], [WALK + 0.118, 0.943], [WALK + 0.1, 0.965]], SIDE, { wide: 0.045, thick: 0.009, slack: 0.001 });
}

/** The bracket on the walk post that carries the lower lantern. */
export function bracket(s, far) {
  s.strap(LINES.bracket, SIDE, { wide: 0.034, thick: 0.034, slack: far ? 0.05 : 0.0014, edge: s.iron });
  s.block(-0.02, 0.02, 3.5, 3.58, 0.667, 0.727);
  if (far) return;
  LINES.bracket.slice(2, 14).forEach(([z, y]) => both(x => s.rivet([x * 0.017, y, z], [x, 0, 0], 0.009, 0.006, 5)));
  both(x => s.ribbon([[0, 3.545, 0.69], [x * 0.03, 3.55, 0.6], [x * 0.075, 3.552, 0.52], [x * 0.14, 3.55, 0.5], [x * 0.185, 3.545, 0.54], [x * 0.175, 3.54, 0.6], [x * 0.125, 3.535, 0.612], [x * 0.105, 3.535, 0.57], [x * 0.13, 3.535, 0.552]], [0, 1, 0], { wide: 0.032, thick: 0.009 }));
}

/** The shield of Barcelona in its wreath: palm on the side of the arm, laurel on the other. */
export function arms(s) {
  const P = [[0, -0.315], [0.1, -0.298], [0.19, -0.247], [0.262, -0.165], [0.302, -0.07], [0.315, 0.04], [0.31, 0.17], [0.27, 0.255], [0.2, 0.3], [0, 0.315]],
    edge = [...P, ...P.slice(1, -1).reverse().map(([a, b]) => [-a, b])],
    y = 6.622,
    holes = HOLES.filter(([a, b]) => Math.hypot((a - SHIELD) / 0.3, (b - y) / 0.3) < 0.97).map(([a, b]) => [[a - 0.0075, b], [a, b - 0.0085], [a + 0.0075, b], [a, b + 0.0085]]),
    shut = [...edge, edge[0]].map(([a, b]) => [SHIELD + a, y + b]);
  s.pane(edge.map(([a, b]) => [SHIELD + a, y + b]), holes, SIDE, 0.008);
  s.strap(shut, SIDE, { wide: 0.03, thick: 0.012 });
  both(x => {
    s.block(x * 0.011 - 0.004, x * 0.011 + 0.004, y - 0.3, y + 0.3, SHIELD - 0.026, SHIELD - 0.014, s.worn);
    s.block(x * 0.011 - 0.004, x * 0.011 + 0.004, y - 0.03, y - 0.016, SHIELD - 0.3, SHIELD + 0.3, s.worn);
  });
  const blade = longLeaf(v => 0.036 * Math.sin(Math.min(1, v * 0.86 + 0.14) * Math.PI) ** 0.8 + 0.002, { steps: 2, fold: 0.5, bow: 0.05, thick: 0.012 }),
    laurel = longLeaf(v => 0.17 * Math.sin(Math.min(1, v * 0.96 + 0.03) * Math.PI) ** 0.9 + 0.004, { steps: 5, fold: 0.4, bow: 0.08, thick: 0.02 }),
    palm = [[-1.24, 6.27, -1.73, 6.31], [-1.3, 6.285, -1.82, 6.405], [-1.38, 6.31, -1.86, 6.53], [-1.45, 6.35, -1.83, 6.7], [-1.5, 6.4, -1.755, 6.745], [-1.53, 6.45, -1.76, 6.865], [-1.55, 6.52, -1.665, 6.93], [-1.545, 6.58, -1.575, 7.11], [-1.52, 6.6, -1.465, 7.22], [-1.34, 6.295, -1.73, 6.36], [-1.42, 6.33, -1.79, 6.6], [-1.51, 6.42, -1.7, 6.84], [-1.5, 6.55, -1.405, 7.06]],
    bay = [[-1.12, 6.27, -1.02, 6.4], [-1.04, 6.3, -0.93, 6.33], [-1.0, 6.33, -0.98, 6.5], [-0.95, 6.38, -0.855, 6.47], [-0.92, 6.44, -0.96, 6.6], [-0.885, 6.52, -0.83, 6.66], [-0.875, 6.6, -0.95, 6.74], [-0.87, 6.68, -0.845, 6.83], [-0.885, 6.76, -0.98, 6.88], [-0.92, 6.84, -0.93, 6.99]];
  both(x => {
    for (const [a, b, c, d] of palm) s.lay(blade, SIDE, [a, b], [c, d], { lift: x * 0.036, back: x < 0 });
    for (const [a, b, c, d] of bay) s.lay(laurel, SIDE, [a, b], [c, d], { lift: x * 0.034, back: x < 0 });
    s.strap([[-1.21, 6.265], [-1.38, 6.31], [-1.5, 6.41], [-1.545, 6.56]], SIDE, { at: x * 0.034, wide: 0.012, thick: 0.012 });
    s.strap([[-1.21, 6.265], [-1.03, 6.31], [-0.92, 6.44], [-0.872, 6.62], [-0.885, 6.77], [-0.95, 6.9]], SIDE, { at: x * 0.034, wide: 0.012, thick: 0.01 });
    s.ribbon([[x * 0.03, 7.1, -1.17], [x * 0.046, 7.05, -1.08], [x * 0.05, 6.97, -0.99], [x * 0.052, 6.88, -0.92], [x * 0.045, 6.78, -0.87]], u => [x * 0.3, Math.sin(u * 5), Math.cos(u * 5)], { wide: 0.05, thick: 0.007 });
    const bow = [[0, 0], [0.05, 0.035], [0.1, 0.04], [0.13, 0.01], [0.09, -0.02], [0.04, -0.01], [0, -0.02], [-0.04, -0.01], [-0.09, -0.02], [-0.13, 0.01], [-0.1, 0.04], [-0.05, 0.035], [0, 0]];
    s.strap(move(bow, SHIELD - 0.01, 6.255), SIDE, { at: x * 0.03, wide: 0.022, thick: 0.007 });
    s.strap(move([[0, 0], [0.05, -0.02], [0.065, -0.07], [0.02, -0.095], [-0.03, -0.08], [-0.06, -0.12], [-0.04, -0.155]], SHIELD, 6.19), SIDE, { at: x * 0.03, wide: 0.022, thick: 0.007 });
    s.strap([[-1.33, 6.14], [-1.24, 6.215], [-1.14, 6.255]], SIDE, { at: x * 0.026, wide: 0.012, thick: 0.03 });
    s.strap([[-1.09, 6.13], [-1.19, 6.215], [-1.28, 6.26]], SIDE, { at: x * 0.026, wide: 0.012, thick: 0.03 });
  });
}

/** The crown on four curls with daisies, and the bat on its twisted stem. */
export function crown(s, k, far) {
  const y = 7.28,
    ring = k.put(k.lathe([[0.138, -0.02], [0.156, -0.016], [0.165, 0.005], [0.16, 0.02], [0.17, 0.11], [0.186, 0.122], [0.187, 0.142], [0.158, 0.144], [0.15, 0.11], [0.138, 0.02], [0.138, -0.02]].filter((_, i) => !far || i === 0 || i === 6 || i === 8), s.iron, far ? 8 : 18), { at: [0, y, SHIELD] }),
    bat = [[0, 0.055], [0.012, 0.062], [0.028, 0.1], [0.044, 0.124], [0.05, 0.095], [0.028, 0.052], [0.082, 0.084], [0.118, 0.078], [0.16, 0.024], [0.19, -0.034], [0.206, -0.1], [0.172, -0.066], [0.138, -0.056], [0.115, -0.07], [0.088, -0.053], [0.062, -0.066], [0.042, -0.05], [0.026, -0.09], [0.03, -0.118], [0.048, -0.14], [0.02, -0.142], [0.012, -0.112]],
    half = far ? bat.filter((_, i) => [0, 3, 6, 8, 10, 14, 18, 21].includes(i)) : bat,
    wings = [...half, ...half.slice(1).reverse().map(([a, b]) => [-a, b])].reverse(),
    out = far ? [ring] : [ring, k.put(k.plate(wings, 0.012, s.iron), { rot: [0, Math.PI / 2, 0], at: [0, 7.8, SHIELD] })];
  if (far) s.pane(move(wings, SHIELD, 7.8), [], SIDE, 0.004);
  for (let i = 0; i < 16; i += 1) {
    const a = ((i + 0.5) / 16) * Math.PI * 2,
      tall = i % 2 === 0,
      u = [Math.sin(a), 0, Math.cos(a)],
      at = (r, h) => [u[0] * r, h, SHIELD + u[2] * r],
      top = tall ? [0.214, 7.59] : [0.2, 7.512];
    if (far) {
      if (tall) s.quad(at(0.178, 7.405).map((v, j) => v + [u[2], 0, -u[0]][j] * 0.018), at(0.178, 7.405).map((v, j) => v - [u[2], 0, -u[0]][j] * 0.018), at(...top).map((v, j) => v - [u[2], 0, -u[0]][j] * 0.012), at(...top).map((v, j) => v + [u[2], 0, -u[0]][j] * 0.012), u, u, u, u);
      continue;
    }
    s.ribbon([at(0.176, 7.405), at((0.176 + top[0]) / 2 + 0.001, (7.405 + top[1]) / 2), at(...top)], [u[2], 0, -u[0]], { wide: tall ? 0.038 : 0.03, thick: 0.007, size: v => 1 - v * 0.55, slack: 1 });
    for (const d of [1, -1]) s.rivet(at(top[0] + d * 0.003, top[1] + 0.012), [u[0] * d, 0, u[2] * d], tall ? 0.018 : 0.014, 0.007, 6, s.iron);
  }
  if (!far) s.twist([0, 7.58, SHIELD], [0, 7.7, SHIELD], { wide: 0.018, thick: 0.01, turns: 1.2 });
  if (far) return out;
  const curl = [[0.02, 7.27], [0.08, 7.285], [0.14, 7.255], [0.172, 7.18], [0.15, 7.105], [0.095, 7.085], [0.06, 7.12], [0.085, 7.155]],
    flower = rosette(12);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      c = Math.cos(a),
      n = Math.sin(a),
      map = (u, v, w) => [u * n + w * c, v, SHIELD + u * c - w * n];
    s.strap(curl, map, { wide: 0.032, thick: 0.009 });
    s.lay(flower, map, [0.1, 7.155], [0.1, 8.155], { size: 0.07 });
    s.strap([[0, 7.275], [0.15, 7.285]], map, { wide: 0.022, thick: 0.014, edge: s.iron });
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    s.twist([Math.sin(a) * 0.155, 7.405, SHIELD + Math.cos(a) * 0.155], [0, 7.6, SHIELD], { wide: 0.016, thick: 0.009, turns: 2.4, steps: 4 });
  }
  return out;
}

/** Bases of the finials, the bosses on the arm and the ball of petals with its spike. */
export function ends(s, k, far) {
  const stem = (z, y0, y1) => s.block(-0.011, 0.011, y0, y1, z - 0.017, z + 0.017),
    out = [];
  stem(-0.795, 7.02, 7.25);
  stem(-1.63, 7.02, 7.25);
  if (!far) {
    both(q => s.strap([[-0.795 + q * 0.012, 7.14], [-0.795 + q * 0.022, 7.075], [-0.795 + q * 0.1, 7.022]], SIDE, { wide: 0.05, thick: 0.03, edge: s.iron }));
    s.block(-0.03, 0.03, 7.01, 7.05, -0.88, -0.71);
    out.push(k.put(k.lathe([[0, -0.085], [0.05, -0.07], [0.082, -0.02], [0.082, 0.02], [0.05, 0.07], [0, 0.085]], s.iron, 12), { at: [0, 7.01, -3.945], rot: [Math.PI / 2, 0, 0] }));
    const flower = rosette();
    both(x => s.lay(flower, SIDE, [-3.945, 7.01], [-3.945, 8], { size: 0.083, lift: x * 0.05 }));
    const petal = rosette(9);
    s.lay(petal, SIDE, [-4.36, 6.78], [-4.36, 7.78], { size: 0.085 });
    s.twist([0, 7.006, -5.1], [0, 7.004, -5.32], { wide: 0.018, thick: 0.01, turns: 2.6, end: 0.3 });
    const scale = longLeaf(v => 0.46 * Math.sin(Math.min(1, v * 0.72 + 0.28) * Math.PI) ** 0.4, { steps: 2, fold: -0.25, bow: 0.12, thick: 0.03 });
    for (const [n, r0, z0, r1, z1, turn] of [[8, 0.045, -4.862, 0.13, -4.915, 0], [8, 0.09, -4.88, 0.15, -4.965, 0.5], [8, 0.112, -4.93, 0.128, -5.035, 0], [7, 0.098, -5.0, 0.045, -5.1, 0.5]])
      for (let i = 0; i < n; i++) {
        const a = ((i + turn) / n) * Math.PI * 2,
          c = Math.cos(a),
          q = Math.sin(a),
          map = (u, v, w) => [v * c - w * q, 7.006 + v * q + w * c, u],
          out3 = [(z1 - z0) / Math.hypot(z1 - z0, r1 - r0), (r1 - r0) / Math.hypot(z1 - z0, r1 - r0)],
          zero = map(0, 0, 0),
          to = ([u, v, w], g) => [(out3[0] * v + out3[1] * w) * g, (out3[1] * v - out3[0] * w) * g, u * g];
        s.stamp(scale, p => {
          const [b0, b1, b2] = to(p, 0.115);
          return map(z0 + b0, r0 + b1, b2);
        }, p => map(...to(p, 1)).map((v, j) => v - zero[j]));
      }
  }
  out.push(k.put(k.lathe(far ? [[0, -0.12], [0.11, -0.05], [0.13, 0.03], [0, 0.13]] : [[0, -0.09], [0.06, -0.07], [0.088, -0.02], [0.088, 0.03], [0.065, 0.09], [0.03, 0.115], [0, 0.12]], s.iron, far ? 7 : 12), { at: [0, 7.006, -4.985], rot: [Math.PI / 2, 0, 0] }));
  return out;
}

const DRUMS = {
  arm: [[0.02, 1.02], [0.022, 0.98], [0.04, 0.9], [0.014, 0.89], [0.014, 0.83], [0.06, 0.805], [0.086, 0.745], [0.098, 0.735], [0.098, 0.72], [0.088, 0.71], [0.088, 0.6], [0.097, 0.586], [0.087, 0.572], [0.086, 0.475], [0.128, 0.443], [0.128, 0.422], [0.084, 0.395], [0.082, 0.3], [0.091, 0.286], [0.082, 0.272], [0.08, 0.185], [0.14, 0.145], [0.247, 0.105], [0.243, 0.094], [0.02, 0.13]],
  walk: [[0.012, 0.62], [0.02, 0.55], [0.032, 0.46], [0.012, 0.452], [0.012, 0.415], [0.045, 0.4], [0.065, 0.34], [0.066, 0.285], [0.071, 0.275], [0.066, 0.265], [0.066, 0.17], [0.15, 0.13], [0.287, 0.072], [0.282, 0.061], [0.02, 0.12]],
};

/** A lantern: iron neck in drums, saucer, globe and the net of wire round it. */
export function lantern(s, k, which, far) {
  const [z, y, r] = LANTERN[which],
    outline = far ? (which === 'arm' ? [[0.02, 1.02], [0.09, 0.78], [0.08, 0.185], [0.247, 0.1], [0.02, 0.13]] : [[0.012, 0.62], [0.066, 0.36], [0.066, 0.17], [0.287, 0.067], [0.02, 0.12]]) : DRUMS[which],
    neck = k.put(k.lathe([...outline].reverse(), s.iron, far ? 6 : 13), { at: [0, y, z] }),
    a0 = 0.62,
    globe = k.put(k.lathe(Array.from({ length: far ? 4 : 10 }, (_, i) => {
      const a = Math.PI - ((Math.PI - a0) * i) / (far ? 3 : 9);
      return [Math.sin(a) * r, Math.cos(a) * r];
    }), 0xf6ead0, far ? 6 : 16), { at: [0, y, z] });
  s.block(-0.01, 0.01, y + (which === 'arm' ? 1 : 0.6), which === 'arm' ? 6.95 : 3.53, z - 0.01, z + 0.01);
  if (far) return { neck, globe };
  const n = 10,
    m = 8,
    R = r + 0.004,
    on = (a, b, w) => {
      const c = [Math.sin(b) * Math.sin(a + w), Math.cos(b), Math.sin(b) * Math.cos(a + w)];
      return { p: [c[0] * R, y + c[1] * R, z + c[2] * R], n: c };
    };
  for (let i = 0; i < n; i++)
    both(q => {
      for (let j = 0; j < m; j++) {
        const at = t => [(i / n) * Math.PI * 2 + q * (t / m) * 1.25, a0 + 0.2 + (t / m) * (Math.PI - a0 - 0.32)],
          [a, b] = [at(j), at(j + 1)],
          w = 0.002 / R,
          v = [on(...a, -w / Math.sin(a[1])), on(...a, w / Math.sin(a[1])), on(...b, w / Math.sin(b[1])), on(...b, -w / Math.sin(b[1]))];
        s.quad(...v.map(o => o.p), ...v.map(o => o.n), 0x4a4540);
      }
    });
  return { neck, globe };
}

/** The two iron doors in the end wall, their frame of balls and twisted wire. */
export function doors(s, k, far) {
  const shape = [[0.1, 0.17], [0.508, 0.17], [0.508, 0.475], [0.488, 0.515], [0.402, 0.555], [0.176, 0.64], [0.131, 0.628], [0.1, 0.585]],
    inner = [[0.129, 0.198], [0.476, 0.198], [0.476, 0.468], [0.461, 0.492], [0.387, 0.525], [0.179, 0.604], [0.151, 0.598], [0.129, 0.574]],
    knobs = [[0.09, 0.152], [0.196, 0.15], [0.312, 0.15], [0.412, 0.15], [0.516, 0.172], [0.522, 0.285], [0.52, 0.395], [0.508, 0.512], [0.415, 0.578], [0.31, 0.622], [0.201, 0.662], [0.092, 0.625], [0.071, 0.508], [0.073, 0.38], [0.074, 0.268]],
    plates = [];
  both(x => {
    const place = P => (x > 0 ? P.map(([a, b]) => [-a, b]).reverse() : P),
      map = FRONT(-0.885, x);
    if (far) return s.pane(shape, [], FRONT(-0.904, x), 0.001);
    plates.push(k.put(k.plate(place(shape), 0.022, s.iron), { rot: [0, Math.PI, 0], at: [0, 0, -0.892] }));
    s.strap([...inner, inner[0]], map, { at: -0.02, wide: 0.008, thick: 0.012, slack: 0.0014, edge: s.iron });
    knobs.forEach((p, i) => {
      const q = knobs[(i + 1) % knobs.length],
        c = [0.3, 0.38],
        out = (v, d) => {
          const l = Math.hypot(v[0] - c[0], v[1] - c[1]);
          return [v[0] + ((v[0] - c[0]) / l) * d, v[1] + ((v[1] - c[1]) / l) * d];
        };
      s.rivet(map(...p, -0.004), [0, 0, -1], 0.0225, 0.034, 7, s.iron);
      s.strap([out(p, 0.022), out(q, -0.022)], map, { at: -0.012, wide: 0.012, thick: 0.009 });
    });
    for (const y of [0.225, 0.41]) s.block(...[x * 0.472, x * 0.528].sort((a, b) => a - b), y - 0.013, y + 0.013, -0.912, -0.9, s.worn);
    const spiral = (cx, cy, r, turn, n, way) => Array.from({ length: n }, (_, i) => {
        const u = i / (n - 1),
          a = turn + way * u * 9.5;
        return [cx + Math.cos(a) * r * (1 - u * 0.78), cy + Math.sin(a) * r * (1 - u * 0.78)];
      }),
      dots = [...spiral(0.188, 0.552, 0.032, 0.2, 18, 1), ...spiral(0.42, 0.262, 0.032, 3, 18, -1), ...spiral(0.2, 0.252, 0.042, 1.7, 20, 1), ...[[0.222, 0.5], [0.24, 0.47], [0.245, 0.435], [0.24, 0.4], [0.228, 0.37], [0.21, 0.34], [0.2, 0.312], [0.262, 0.262], [0.282, 0.272], [0.302, 0.26], [0.318, 0.235], [0.336, 0.222], [0.356, 0.226], [0.372, 0.248]]];
    for (const [a, b] of dots) s.quad(map(a - 0.0036, b, -0.0194), map(a, b - 0.0036, -0.0194), map(a + 0.0036, b, -0.0194), map(a, b + 0.0036, -0.0194), ...Array(4).fill([0, 0, -1]), 0x080606);
  });
  return plates;
}

/** What is left of the scrolls from far away. */
export function outlines(s) {
  for (const name of ['upperScroll', 'middleHoop', 'lowerScroll']) s.strap(LINES[name].filter((_, i, a) => i % 2 === 0 || i === a.length - 1), SIDE, { wide: 0.03, thick: 0.02, slack: 0.045, edge: s.iron });
  for (const [[a, b], [c, d]] of LEAVES) {
    const l = Math.hypot(c - a, d - b),
      n = [((d - b) / l) * 0.11, (-(c - a) / l) * 0.11],
      m = [(a + c) / 2, (b + d) / 2],
      P = [[a, b], [m[0] + n[0], m[1] + n[1]], [c, d], [m[0] - n[0], m[1] - n[1]]];
    for (const x of [1, -1]) s.quad(...P.map(p => [x * 0.004, p[1], p[0]]), ...Array(4).fill([x, 0, 0]));
  }
  for (const [z, y, r] of ROSETTES.slice(0, 8)) for (const x of [1, -1]) s.quad(...[[-r, 0], [0, -r], [r, 0], [0, r]].map(([a, b]) => [x * 0.006, y + b, z + a]), ...Array(4).fill([x, 0, 0]));
}
