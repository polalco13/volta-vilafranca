// What stands in the office, each thing in its own frame: x across, z towards whoever looks at it. p takes what one sees from the street, d what is small.
import * as THREE from 'three';
import { FLAT, TAU, aim, blade, cushion, pillow, piping, put, seeded, vein } from '../tarongers/pile.js';
import { PRINT, at } from './paint.js';
import { ROOM, TABLE } from './site.js';
import { frame } from './shell.js';

const { smoothstep } = THREE.MathUtils, TRAY = ROOM.high, UV = new THREE.Vector2();

/** What lies on the counter. */
export function counterThings(p) {
  const top = 1.072;
  p.at(0, top, 10.985, 0, () => {
    p.at(1.42, 0, -0.02, 0.34, () => {
      p.box('gloss', 0, 0.007, 0, 0.26, 0.014, 0.18, '#26282a', { r: 0.006 });
      p.rod('gloss', [0, 0, -0.01], [0, 0.17, -0.01], 0.016, 0.016, '#26282a', 12);
      p.box('gloss', 0, 0.32, 0, 0.62, 0.37, 0.026, '#17191a', { r: 0.01 });
      p.sheet('screens', at(PRINT.client), 0.595, 0.335, put(0, 0.324, 0.0138));
      p.sheet('screens', at(PRINT.work), 0.595, 0.335, put(0, 0.324, -0.0138, 0, Math.PI));
      p.contact(0, 0, 0.42, 0.32, 0.003);
    });
    p.at(1.3, 0, 0.38, 0.34, () => {
      p.box('fabric', 0.06, 0.003, 0, 0.74, 0.005, 0.26, '#25463f');
      p.box('gloss', -0.04, 0.013, 0, 0.42, 0.014, 0.13, '#d9d4c8', { r: 0.005 });
      for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) p.box('matte', -0.04 + (i - 6) * 0.031, 0.0215, (r - 1.5) * 0.029, 0.026, 0.005, 0.024, '#f6f2e8');
      p.add('gloss', new THREE.SphereGeometry(0.036, 14, 8, 0, TAU, 0, Math.PI / 2).scale(0.85, 0.75, 1.4).translate(0.31, 0.006, 0), '#f3efe5');
    });
    p.at(0.36, 0, -0.42, -0.12, () => {
      p.box('brass', 0, 0.006, 0, 0.13, 0.012, 0.07);
      p.box('brass', 0, 0.03, -0.03, 0.13, 0.05, 0.006, undefined, { turn: [-0.25, 0, 0] });
      p.box('matte', 0, 0.036, -0.008, 0.095, 0.05, 0.026, '#fbf6ea', { turn: [-0.25, 0, 0] });
      p.sheet('prints', at(PRINT.card), 0.095, 0.055, put(0, 0.04, 0.0095, -0.25));
    });
    p.at(-0.02, 0, -0.45, 0, () => {
      p.turned('gloss', 0, 0, 0, [[0, 0], [0.047, 0], [0.047, 0.012], [0.04, 0.016], [0, 0.016]], '#1d2422', 24);
      p.turned('brass', 0, 0.018, 0, [[0.042, 0], [0.041, 0.012], [0.032, 0.03], [0.014, 0.041], [0.004, 0.043], [0.004, 0.052], [0.009, 0.054], [0.007, 0.061], [0, 0.062]], undefined, 24);
      p.contact(0, 0, 0.15, 0.15, 0.002);
    });
    for (let i = 0; i < 9; i++) p.box('matte', 0.78 + i * 0.0006, 0.002 + i * 0.0034, 0.42 + (i % 3) * 0.002, 0.148, 0.003, 0.21, '#efe8d8', { turn: [0, 0.12 + (i % 4) * 0.02, 0] });
    p.sheet('prints', at(PRINT.brochure), 0.148, 0.21, put(0.785, 0.0325, 0.422, FLAT, 0.14));
    p.sheet('prints', at(PRINT.brochure), 0.148, 0.21, put(0.98, 0.0035, 0.47, FLAT, -0.3));
    p.contact(0.79, 0.42, 0.28, 0.32, 0.002);
    p.box('matte', -0.72, 0.006, 0.3, 0.5, 0.012, 0.34, '#5a3524', { turn: [0, 0.05, 0] });
    p.sheet('prints', at(PRINT.sheet), 0.21, 0.297, put(-0.83, 0.0135, 0.3, FLAT, 0.05));
    p.sheet('prints', at(PRINT.licence), 0.21, 0.154, put(-0.6, 0.0135, 0.3, FLAT, 0.05));
    p.rod('gloss', [-0.72, 0.02, 0.4], [-0.6, 0.02, 0.46], 0.006, 0.005, '#14201e', 8);
    p.rod('brass', [-0.6, 0.02, 0.46], [-0.58, 0.018, 0.47], 0.005, 0.001);
    bouquet(p, -1.86, 0.1);
    p.at(2.04, 0, -0.1, 0, () => {
      p.turned('brass', 0, 0, 0, [[0, 0], [0.085, 0], [0.085, 0.012], [0.03, 0.03], [0.014, 0.05], [0.011, 0.3], [0, 0.3]]);
      p.rod('brass', [-0.13, 0.335, 0], [0.13, 0.335, 0], 0.006);
      p.rod('brass', [0, 0.29, 0], [0, 0.35, 0], 0.01);
      p.add('gloss', new THREE.CylinderGeometry(0.075, 0.075, 0.27, 16, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.85, 1).translate(0, 0.325, 0), '#1d6b57', (_v, n) => 0.8 + 0.5 * Math.max(0, n.y));
      p.box('light', 0, 0.326, 0, 0.24, 0.008, 0.12);
      p.contact(0, 0, 0.28, 0.28, 0.002);
    });
  });
}

/** Ranunculus in green glass. */
function bouquet(p, x, z) {
  const rnd = seeded(17), v = new THREE.Vector3();
  p.at(x, 0, -z, 0, () => {
    p.turned('gloss', 0, 0, 0, [[0, 0], [0.055, 0], [0.074, 0.05], [0.07, 0.12], [0.045, 0.18], [0.056, 0.215], [0.05, 0.215]], '#2c6a5b', 24);
    p.contact(0, 0, 0.3, 0.3, 0.002);
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4, r = 0.035 + 0.036 * Math.sqrt(i), y = 0.4 - r * r * 3.4 + rnd() * 0.05;
      v.set(Math.cos(a) * r, y, Math.sin(a) * r);
      p.rod('leaf', [Math.cos(a) * 0.02, 0.18, Math.sin(a) * 0.02], [v.x, v.y, v.z], 0.003, 0.0025, '#557d3f', 4);
      const ink = ['#eebfa0', '#e08c66', '#f3e2cc', '#c95f3c', '#e8a67e'][i % 5], s = 0.031 + rnd() * 0.013;
      const tilt = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.sin(a) * r * 3.4, 0, -Math.cos(a) * r * 3.4)).setPosition(v);
      for (const [n, len, bend, tone] of [[7, 1.75, -1.75, 1.12], [6, 1.5, -2.2, 0.98], [5, 1.15, -2.6, 0.82]]) for (let j = 0; j < n; j++) {
        const g = blade(s * len, s * 1.5 * len ** 0.5, bend - rnd() * 0.25, 0.22, 4, 0.6);
        p.add('leaf', g.rotateY((j + n * 0.13) / n * TAU + rnd() * 0.2).applyMatrix4(tilt), ink, (_p, _n, uv) => tone * (0.5 + 0.62 * uv.y));
      }
      p.add('matte', new THREE.IcosahedronGeometry(s * 0.42, 1).applyMatrix4(tilt).translate(0, s * 0.3, 0), ink, () => 0.45);
    }
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4 + 1, r = 0.04 + rnd() * 0.05, y = 0.24 + rnd() * 0.16;
      p.add('leaf', aim(blade(0.13 + rnd() * 0.06, 0.036, 0.9, 0.3, 4), new THREE.Vector3(Math.cos(a) * r * 0.6, y, Math.sin(a) * r * 0.6), new THREE.Vector3(Math.cos(a), 0.55, Math.sin(a))), i % 3 ? '#6a8f5a' : '#8fa47c', vein);
    }
  });
}

export function sofa(p, d) {
  const wool = '#d9cbb2', dark = '#b7a688', L = 2.62;
  const lit = (v) => 0.62 + 0.38 * smoothstep(v.y, 0.12, 0.5);
  p.box('walnut', 0, 0.165, 0, L - 0.1, 0.07, 0.86, '#b0a59b');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.rod('brass', [sx * 1.2, 0, sz * 0.36], [sx * 1.17, 0.14, sz * 0.34], 0.013, 0.02, undefined, 10);
  p.box('fabric', 0, 0.255, 0.01, L - 0.04, 0.13, 0.92, wool, { r: 0.04, light: lit });
  p.box('fabric', 0, 0.53, -0.39, L - 0.3, 0.56, 0.17, wool, { r: 0.06, light: lit });
  for (const s of [-1, 1]) {
    p.add('fabric', cushion(0.2, 0.42, 0.98, 0.07, 0.018).translate(s * (L / 2 - 0.02), 0.4, 0), wool, lit);
    p.add('fabric', piping(0.19, 0.97, 0.06, 0).translate(s * (L / 2 - 0.02), 0.585, 0), dark);
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.775;
    p.add('fabric', cushion(0.768, 0.17, 0.76, 0.055, 0.035).translate(x, 0.4, 0.09), wool, (v) => lit(v, v, UV) * (0.8 + 0.2 * smoothstep(0.388 - Math.abs(v.x - x), 0, 0.05)));
    p.add('fabric', piping(0.758, 0.75, 0.05, 0.452).translate(x, 0, 0.09), dark);
    const back = cushion(0.76, 0.2, 0.44, 0.07, 0.05).rotateX(Math.PI / 2 - 0.2).translate(x, 0.67, -0.23);
    p.add('fabric', back, wool, (v) => (0.7 + 0.3 * smoothstep(v.y, 0.44, 0.7)) * (0.8 + 0.2 * smoothstep(0.385 - Math.abs(v.x - x), 0, 0.05)));
  }
  p.contact(0, 0.02, L + 0.7, 1.6, 0.027);
  const throwIn = (x, y, z, a, ink, turn, roll) =>
    d.add('fabric', pillow(a, a, 0.17).rotateZ(roll).rotateX(-0.36).rotateY(turn).translate(x, y, z), ink);
  throwIn(-1.0, 0.7, 0.02, 0.46, '#1f5a4c', 0.35, 0.05);
  throwIn(-0.73, 0.67, 0.12, 0.38, '#c0724a', 0.12, -0.12);
  throwIn(1.02, 0.7, 0.02, 0.46, '#b98a3e', -0.32, 0.08);
  const path = [[0.19, 0.3], [0.185, 0.6], [0.12, 0.655], [-0.03, 0.655], [-0.1, 0.62], [-0.115, 0.5]], z0 = 0.18;
  d.at(L / 2 - 0.02 - 0.02, 0, 0, 0, () => {
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1], [bx, by] = path[i], len = Math.hypot(bx - ax, by - ay);
      d.box('fabric', (ax + bx) / 2, (ay + by) / 2, z0, len + 0.012, 0.014, 0.46, '#2f6b5d', { turn: [0, 0, Math.atan2(by - ay, bx - ax)] });
    }
    for (let i = 0; i < 22; i++) d.rod('fabric', [0.19, 0.31, z0 - 0.22 + i * 0.021], [0.194, 0.225, z0 - 0.222 + i * 0.0213], 0.004, 0.002, '#dccfb4', 4);
  });
}

/** A barrel chair in velvet. */
export function armchair(p, ink) {
  const span = 4.1, start = Math.PI - span / 2, r = 0.4;
  const ring = [];
  for (let i = 0; i <= 14; i++) {
    const a = i / 14 * TAU, s = (v) => Math.sign(v) * Math.abs(v) ** 0.55;
    ring.push([r + s(Math.cos(a)) * 0.055, 0.45 + s(Math.sin(a)) * 0.29]);
  }
  const rise = (g) => {
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const y = q.getY(i), back = Math.max(0, -q.getZ(i) / r);
      if (y > 0.3) q.setY(i, y + (y - 0.3) * 0.42 * back * back);
    }
    g.computeVertexNormals();
    return g;
  };
  const lit = (v) => 0.58 + 0.42 * smoothstep(v.y, 0.15, 0.62);
  const shell = rise(new THREE.LatheGeometry(ring.map(([x, y]) => new THREE.Vector2(x, y)), 30, start, span));
  const uv = shell.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 6);
  p.add('fabric', shell, ink, lit);
  for (const a of [start, start + span]) {
    const cap = new THREE.SphereGeometry(1, 12, 10).scale(0.062, 0.29, 0.06).translate(Math.sin(a) * r, 0.45, Math.cos(a) * r);
    p.add('fabric', cap, ink, lit);
  }
  for (let i = 1; i < 12; i++) {
    const a = start + span * i / 12, x = Math.sin(a) * (r - 0.056), z = Math.cos(a) * (r - 0.056), back = Math.max(0, -z / r);
    p.rod('fabric', [x, 0.44, z], [x * 1.01, 0.69 + 0.16 * back * back, z * 1.01], 0.0045, 0.0045, '#184539', 4);
  }
  const seat = [[0, 0.26], [0.33, 0.26], [0.365, 0.29], [0.37, 0.4], [0.345, 0.45], [0.2, 0.475], [0, 0.482]];
  p.turned('fabric', 0, 0, 0.03, seat, ink, 30, lit);
  p.add('fabric', new THREE.TorusGeometry(0.362, 0.006, 5, 40).rotateX(Math.PI / 2).translate(0, 0.432, 0.03), '#123a31');
  p.turned('brass', 0, 0, 0, [[0, 0], [0.3, 0], [0.305, 0.012], [0.29, 0.024], [0.06, 0.04], [0.05, 0.2], [0.2, 0.24], [0, 0.25]]);
  p.contact(0, 0, 1.25, 1.25, 0.028);
}

/** Two marble tables with magazines, a vase and a cup. */
export function coffeeTables(p, d) {
    for (const [x, z, r, h] of [[0, 0.12, 0.52, 0.36], [0.24, -0.6, 0.33, 0.47]]) {
    p.turned('marble', x, h - 0.04, z, [[0, 0], [r - 0.02, 0], [r, 0.012], [r, 0.03], [r - 0.008, 0.04], [0, 0.04]], '#ffffff', 40);
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU, q = r * 0.5;
      p.rod('brass', [x + Math.cos(a) * q, 0.02, z + Math.sin(a) * q], [x + Math.cos(a) * q, h - 0.04, z + Math.sin(a) * q], 0.006, 0.006, undefined, 5);
    }
    p.turned('brass', x, 0.02, z, [[0, 0], [r * 0.54, 0], [r * 0.54, 0.014], [0, 0.014]], undefined, 32);
    p.contact(x, z, r * 2.7, r * 2.7, 0.028);
  }
  const mag = (x, z, y, i, turn) => {
    d.box('matte', x, y + 0.004, z, 0.212, 0.008, 0.28, '#f4efe4', { turn: [0, turn, 0] });
    d.sheet('prints', at(PRINT.cover, i, 2), 0.212, 0.28, put(x, y + 0.0088, z, FLAT, turn));
  };
  mag(-0.26, 0.28, 0.36, 0, -1.35);
  mag(-0.25, 0.27, 0.369, 1, -1.62);
  mag(-0.24, -0.08, 0.36, 2, -1.4);
  mag(0.2, -0.62, 0.47, 3, 1.2);
  d.at(0.16, 0.36, -0.2, 0, () => {
    d.box('walnut', 0, 0.012, 0, 0.34, 0.024, 0.22, '#c9bdb0', { r: 0.008 });
    d.turned('gloss', 0.08, 0.024, 0, [[0, 0], [0.05, 0.004], [0.052, 0.008], [0.026, 0.01], [0.036, 0.055], [0.032, 0.055], [0.026, 0.04], [0, 0.04]], '#faf5ea', 20);
    d.add('gloss', new THREE.CylinderGeometry(0.029, 0.029, 0.002, 16).translate(0.08, 0.07, 0), '#3a1f12');
    d.turned('gloss', -0.08, 0.024, 0, [[0, 0], [0.04, 0], [0.062, 0.05], [0.05, 0.12], [0.018, 0.16], [0.02, 0.18]], '#bb6a44', 20);
    const rnd = seeded(6);
    for (let b = 0; b < 4; b++) {
      const a = b * 1.7, tip = new THREE.Vector3(-0.08 + Math.cos(a) * 0.17, 0.48 + rnd() * 0.1, Math.sin(a) * 0.17), from = new THREE.Vector3(-0.08, 0.19, 0);
      d.rod('leaf', from.toArray(), tip.toArray(), 0.004, 0.002, '#6b5a3c', 5);
      for (let i = 0; i < 13; i++) {
        const at = from.clone().lerp(tip, 0.2 + i / 16), t = i * 2.2;
        d.add('leaf', aim(blade(0.075, 0.015, 0.4, 0.2, 2), at, new THREE.Vector3(Math.cos(t), 0.6, Math.sin(t))), i % 2 ? '#7f9770' : '#a9b79a', vein);
      }
    }
  });
}

export function floorLamp(p) {
  p.turned('marble', 0, 0, 0, [[0, 0], [0.17, 0], [0.17, 0.04], [0.16, 0.05], [0, 0.05]], '#ffffff', 32);
  p.rod('brass', [0, 0.05, 0], [0, 1.72, 0], 0.013, 0.013, undefined, 10);
  shadeAt(p, 0, 1.52, 0, 0.17, 0.25, 0.3);
  p.contact(0, 0, 0.7, 0.7);
}

/** A lampshade. */
export function shadeAt(p, x, y, z, r0, r1, h) {
  const g = new THREE.CylinderGeometry(r0, r1, h, 28, 6, true), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 0.75);
  p.add('light', g.translate(x, y + h / 2, z), '#e8d3b0');
  for (const [r, v] of [[r0, y + h], [r1, y]]) p.add('brass', new THREE.TorusGeometry(r, 0.004, 5, 32).rotateX(Math.PI / 2).translate(x, v, z));
}

/** Three rings of light over the sofas. */
export function rings(p) {
  for (const [r, y, tilt] of [[0.78, 2.78, 0.05], [0.54, 3.08, -0.07], [0.32, 3.33, 0.06]]) {
    const turn = (g) => g.rotateX(Math.PI / 2 + tilt).translate(0, y, 0);
    p.add('brass', turn(new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.05, 56, 1, true).rotateX(Math.PI / 2)));
    p.add('brass', turn(new THREE.TorusGeometry(r, 0.014, 6, 56).translate(0, 0, -0.026)));
    p.add('light', turn(new THREE.TorusGeometry(r - 0.004, 0.02, 6, 56)));
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * TAU + r * 4;
      p.rod('brass', [Math.cos(a) * r, y - Math.sin(a) * r * Math.sin(tilt), Math.sin(a) * r], [Math.cos(a) * 0.05, TRAY - 0.03, Math.sin(a) * 0.05], 0.0035, 0.0035, undefined, 4);
    }
  }
  p.turned('brass', 0, TRAY - 0.05, 0, [[0, 0], [0.09, 0], [0.1, 0.015], [0.1, 0.05]], undefined, 24);
}

/** Opal globes over the counter. */
export function globes(p) {
  for (const [x, w, y, r] of [[-1.75, 10.9, 3.12, 0.13], [-0.95, 10.65, 3.4, 0.105], [-0.05, 10.95, 3.26, 0.12], [0.85, 10.65, 3.08, 0.105], [1.7, 10.9, 3.34, 0.13]]) {
    p.add('light', new THREE.SphereGeometry(r, 22, 16).translate(x, y, -w));
    p.turned('brass', x, y + r * 0.86, -w, [[r * 0.55, 0], [r * 0.5, 0.02], [0.018, 0.045], [0.014, 0.1], [0, 0.1]], undefined, 18);
    p.rod('brass', [x, y + r + 0.08, -w], [x, TRAY - 0.02, -w], 0.005, 0.005, undefined, 5);
    p.turned('brass', x, TRAY - 0.03, -w, [[0, 0], [0.045, 0], [0.05, 0.03]], undefined, 16);
  }
}

/** Rug and lamp of the model table. */
export function maquetteSpace(p) {
  const { u, w, hu, hw } = TABLE;
  rug(p, u, w, hu * 2 + 1.7, hw * 2 + 1.9);
  p.contact(u, -w, hu * 2 + 0.5, hw * 2 + 0.5, 0.027);
  p.box('brass', u, 2.68, -w, 2.3, 0.06, 0.07);
  p.box('light', u, 2.647, -w, 2.24, 0.012, 0.05);
  for (const s of [-1, 1]) p.rod('brass', [u + s * 0.95, 2.7, -w], [u + s * 0.95, TRAY, -w], 0.004, 0.004, undefined, 4);
}

export function rug(p, u, w, a, d) {
  p.contact(u, -w, a + 0.16, d + 0.16, 0.009);
  p.add('matte', new THREE.BoxGeometry(a, 0.012, d).translate(u, 0.012, -w), '#8d7a5b');
  p.sheet('rug', at(PRINT.rug), a, d, put(u, 0.019, -w, FLAT), '#d9ccb4');
}

/** Coffee, a lamp, and the clock above. */
export function credenza(p, d) {
  p.at(6.75, 0, 14.02, 0, () => {
    p.box('walnut', 0, 0.5, 0, 1.9, 0.56, 0.46, '#efe6de');
    p.box('marble', 0, 0.792, 0, 1.94, 0.024, 0.48);
    for (let i = 0; i < 3; i++) {
      p.box('walnut', (i - 1) * 0.625, 0.5, 0.236, 0.612, 0.52, 0.016, i === 1 ? '#ffffff' : '#e2d8cf');
      p.add('brass', new THREE.SphereGeometry(0.014, 10, 8).translate((i - 1) * 0.625 + 0.24, 0.62, 0.258));
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.rod('brass', [sx * 0.88, 0, sz * 0.18], [sx * 0.85, 0.22, sz * 0.16], 0.01, 0.016);
    p.contact(0, 0.02, 2.4, 0.95);
  });
  d.at(6.75, 0.804, 14.02, 0, () => {
    d.turned('gloss', 0.72, 0, 0, [[0, 0], [0.06, 0], [0.095, 0.08], [0.085, 0.18], [0.03, 0.25], [0.016, 0.3], [0, 0.3]], '#2f6b5c', 24);
    shadeAt(d, 0.72, 0.33, 0, 0.11, 0.17, 0.2);
    d.rod('brass', [0.72, 0.29, 0], [0.72, 0.5, 0], 0.006);
    d.box('gloss', -0.62, 0.15, -0.02, 0.24, 0.3, 0.28, '#1b2321', { r: 0.02 });
    d.box('gloss', -0.62, 0.018, 0.13, 0.22, 0.036, 0.12, '#1b2321', { r: 0.01 });
    d.box('brass', -0.62, 0.2, 0.135, 0.07, 0.05, 0.05);
    d.turned('gloss', -0.62, 0.036, 0.13, [[0, 0], [0.022, 0], [0.03, 0.05], [0.026, 0.05], [0, 0.01]], '#faf5ea', 16);
    for (let i = 0; i < 3; i++) d.turned('gloss', -0.4, i * 0.034, 0.02, [[0, 0], [0.024, 0], [0.034, 0.05], [0.03, 0.05], [0, 0.01]], '#faf5ea', 16);
    d.turned('brass', 0.06, 0, 0.02, [[0, 0], [0.19, 0], [0.2, 0.018], [0.188, 0.014], [0, 0.006]], undefined, 36);
    d.turned('gloss', 0, 0.008, 0, [[0, 0], [0.05, 0], [0.056, 0.09], [0.018, 0.14], [0.016, 0.17], [0.024, 0.175], [0.024, 0.21], [0, 0.22]], '#b0733a', 20);
    for (const [x, z] of [[0.12, 0.06], [0.1, -0.06], [0.17, 0]]) d.turned('gloss', x, 0.008, z, [[0, 0], [0.026, 0], [0.03, 0.08], [0.028, 0.08], [0.024, 0.008]], '#d8e4dc', 14);
  });
  d.at(6.75, 0, 14.38, 0, () => {
    d.add('brass', new THREE.TorusGeometry(0.31, 0.022, 8, 44).translate(0, 2.1, 0.09));
    d.add('matte', new THREE.CylinderGeometry(0.31, 0.31, 0.05, 40).rotateX(Math.PI / 2).translate(0, 2.1, 0.082), '#1d2b28');
    const g = new THREE.CircleGeometry(0.3, 40), uv = g.attributes.uv, [x, y, w, h] = at(PRINT.clock);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, x + uv.getX(i) * w, 1 - y - (1 - uv.getY(i)) * h);
    d.add('prints', g.translate(0, 2.1, 0.109));
    for (const [a, l, t] of [[-0.98, 0.15, 0.016], [1.05, 0.22, 0.01]]) d.box('matte', Math.sin(a) * l / 2, 2.1 + Math.cos(a) * l / 2, 0.113, t, l, 0.003, '#17201e', { turn: [0, 0, -a] });
    d.add('brass', new THREE.SphereGeometry(0.014, 10, 8).translate(0, 2.1, 0.115));
    for (const [q, cell] of [[2.42, PRINT.licence], [1.94, PRINT.art]]) {
      const left = -12.55;
      d.box('matte', left, q, 0.066, 0.52, 0.4, 0.012, '#f7f1e3');
      frame(d, 'brass', left, q, 0.074, 0.54, 0.42, 0.014, 0.024);
      d.sheet('prints', at(cell), 0.42, 0.31, put(left, q, 0.0735));
    }
  });
}

function pot(p, kind, r, h) {
  if (kind === 'basket') {
    const weave = (v) => (Math.floor((v.y / h) * 14) + Math.floor((Math.atan2(v.z, v.x) / TAU + 0.5) * 34)) % 2 ? 0.72 : 1.08;
    const g = new THREE.CylinderGeometry(r, r * 0.84, h, 34, 14, true).toNonIndexed();
    p.add('matte', g.translate(0, h / 2, 0), '#b98e58', weave);
    p.add('matte', new THREE.TorusGeometry(r, 0.018, 6, 34).rotateX(Math.PI / 2).translate(0, h, 0), '#a87d49');
  } else if (kind === 'fluted') {
    const n = 40, g = new THREE.CylinderGeometry(r, r * 0.8, h, n * 2, 1, true), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const k = i % (n * 2 + 1) % 2 ? 0.955 : 1;
      q.setX(i, q.getX(i) * k);
      q.setZ(i, q.getZ(i) * k);
    }
    g.computeVertexNormals();
    p.add('matte', g.translate(0, h / 2, 0), '#e9e0cf', (v) => 0.72 + 0.32 * v.y / h);
    p.add('matte', new THREE.TorusGeometry(r * 0.975, 0.016, 6, 36).rotateX(Math.PI / 2).translate(0, h, 0), '#efe7d8');
  } else p.turned('matte', 0, 0, 0, [[0, 0], [r * 0.7, 0], [r * 0.92, h * 0.84], [r, h * 0.84], [r, h], [r * 0.9, h], [r * 0.88, h * 0.9]], '#b4613c', 30, (v) => 0.75 + 0.3 * v.y / h);
  p.add('matte', new THREE.CylinderGeometry(r * 0.94, r * 0.94, 0.02, 24).translate(0, h - 0.045, 0), '#33241a');
  p.contact(0, 0, r * 3.4, r * 3.4);
}

export function ficus(p) {
  const rnd = seeded(91);
  pot(p, 'basket', 0.27, 0.42);
  const trunk = [[0, 0.36, 0], [0.03, 0.95, 0.02], [-0.03, 1.5, 0.03], [0.02, 2.25, 0]];
  for (let i = 1; i < 4; i++) p.rod('matte', trunk[i - 1], trunk[i], 0.026 - i * 0.004, 0.022 - i * 0.004, '#6d5842', 7);
  p.rod('matte', [0.02, 1.05, 0.02], [0.26, 1.75, -0.08], 0.015, 0.009, '#6d5842', 6);
  p.rod('matte', [-0.01, 1.3, 0.02], [-0.24, 1.95, 0.1], 0.014, 0.008, '#6d5842', 6);
  for (let i = 0; i < 66; i++) {
    const b = i % 3, t = rnd(), a = i * 2.4 + rnd() * 0.5;
    const from = b === 0 ? new THREE.Vector3(0, 1.35 + t * 0.9, 0.02) : b === 1 ? new THREE.Vector3(0.1 + t * 0.17, 1.28 + t * 0.5, -0.03 - t * 0.05) : new THREE.Vector3(-0.08 - t * 0.17, 1.48 + t * 0.5, 0.05 + t * 0.05);
    const l = 0.29 + rnd() * 0.14;
    p.add('leaf', aim(blade(l, l * 0.66, 1.1, 0.22, 5, 1.5), from, new THREE.Vector3(Math.cos(a), 0.35 + t * 0.6, Math.sin(a)), (rnd() - 0.5) * 0.7), ['#2f5a2c', '#3c6b33', '#4f7f3c'][i % 3], vein);
  }
}

export function kentia(p) {
  const rnd = seeded(23), at = new THREE.Vector3(), dir = new THREE.Vector3();
  pot(p, 'fluted', 0.27, 0.46);
  for (let f = 0; f < 11; f++) {
    const a = f * 2.4, lean = 0.25 + (f % 4) * 0.13, long = 1.55 + rnd() * 0.45;
    let prev = new THREE.Vector3(Math.cos(a) * 0.05, 0.4, Math.sin(a) * 0.05), tilt = lean * 0.35;
    const n = 11;
    for (let i = 0; i < n; i++) {
      const next = prev.clone().add(dir.set(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)).multiplyScalar(long / n));
      p.rod('leaf', prev.toArray(), next.toArray(), 0.011 - i * 0.0008, 0.0102 - i * 0.0008, '#6d8a45', 5);
      if (i > 3) for (const s of [-1, 1]) for (const h of [0.2, 0.7]) {
        const reach = 0.42 * Math.sin(((i - 3 + h) / (n - 2.4)) * Math.PI) ** 0.6 + 0.08;
        at.copy(prev).lerp(next, h);
        const out = new THREE.Vector3(-Math.sin(a) * s, 0, Math.cos(a) * s).addScaledVector(dir, 0.012 * 60 / long * 0.5).add(new THREE.Vector3(0, -0.12, 0));
        p.add('leaf', aim(blade(reach, 0.036, 0.75, 0.35, 3), at, out), i % 2 ? '#3f7338' : '#4e8540', vein);
      }
      prev = next;
      tilt += (lean * 2.1) / n * (0.6 + i / n);
    }
  }
}

export function strelitzia(p, kind, scale, seed) {
  const rnd = seeded(seed);
  pot(p, kind, 0.24, 0.38);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4 + rnd(), lean = 0.08 + (i % 5) * 0.1, l = (0.62 + rnd() * 0.5) * scale;
    const root = new THREE.Vector3(Math.cos(a) * 0.05, 0.33, Math.sin(a) * 0.05);
    const tip = root.clone().add(new THREE.Vector3(Math.cos(a) * Math.sin(lean) * l, Math.cos(lean) * l, Math.sin(a) * Math.sin(lean) * l));
    p.rod('leaf', root.toArray(), tip.toArray(), 0.014, 0.008, '#6f8f4a', 6);
    const s = (0.5 + rnd() * 0.2) * scale;
    p.add('leaf', aim(blade(s, s * 0.42, 1.25, 0.28, 7, 0.85), tip, new THREE.Vector3(Math.cos(a) * (0.35 + lean * 1.5), 1, Math.sin(a) * (0.35 + lean * 1.5)), (rnd() - 0.5) * 0.5), ['#2f6b40', '#3b7a45', '#2a5f3c'][i % 3], vein);
  }
}

export function sansevieria(p) {
  const rnd = seeded(14);
  pot(p, 'terracotta', 0.17, 0.27);
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, r = 0.012 * i ** 0.75;
    p.add('leaf', aim(blade(0.5 + rnd() * 0.32, 0.062, 0.12, 0.35, 5, 0.5), new THREE.Vector3(Math.cos(a) * r, 0.22, Math.sin(a) * r), new THREE.Vector3(Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2), a), i % 2 ? '#587f4c' : '#76985a', (_v, _n, uv) => (Math.abs(uv.x - 0.5) > 0.4 ? 1.7 : 0.8) * (0.8 + 0.3 * Math.sin(uv.y * 24) ** 2));
  }
}

export function umbrellas(p) {
  p.turned('brass', 0, 0, 0, [[0, 0], [0.12, 0], [0.12, 0.46], [0.128, 0.47], [0.112, 0.47], [0.11, 0.02]], undefined, 28);
  for (const [x, z, ink, lean] of [[0.03, 0.02, '#1d4b41', 0.12], [-0.04, -0.02, '#2a2a30', -0.14]]) {
    const top = [x + lean * 0.85, 0.86, z];
    p.rod('fabric', [x, 0.1, z], [x + lean * 0.68, 0.7, z], 0.012, 0.036, ink, 8);
    p.rod('walnut', [x + lean * 0.68, 0.7, z], top, 0.009);
    p.add('walnut', new THREE.TorusGeometry(0.036, 0.01, 6, 14, Math.PI).translate(top[0] + 0.036, top[1], z));
  }
  p.contact(0, 0, 0.5, 0.5);
}
