import * as THREE from 'three';
import { Ink, LAMP } from '../stock/ink.js';
import { material, uniforms, instanced } from '../stock/paint.js';
import { body } from '../stock/facts.js';
import { SHEET, SCREENS } from './screens.js';

const lerp = (a, b, t) => a + (b - a) * t, EYE_BACK = 1.62, DESK = { depth: .6, low: 1.83, high: 1.92 };
const LINING = { inside: 1, c: 0x9aa0a4, ro: .75, ao: .8 }, SHADE = { inside: 1, c: 0x23272b, ro: .8, ao: .7 }, CONSOLE = { inside: 1, c: 0x343a40, ro: .62, ao: 1 }, RUBBER = { inside: 1, c: 0x16181a, ro: .85, ao: .6 };
const BUTTONS = [[-.6, 0x2f9a4a], [-.5, 0xd9a81c], [-.4, 0x2f9a4a], [.62, 0xd8d8d0], [.71, 0x3f86b8]];
const LEVER = { x: .46, y: DESK.low + .05, back: .34 };

/** The room behind the windscreen: lining, pillars and side windows follow the outer shape of the series. */
function shell(o, F, { S, half, glass: [w0, w1], top, side, pane: [from, to, p0, p1] }, z0) {
  const fl = F.floor, lid = Math.min(top, 3.2), inward = p => [p[0] * .965, p[1], p[2] + .05];
  const front = (a, b, y0, y1, nu, nv) => o.grid((s, t) => { const y = lerp(y0, y1, t); return inward(S(lerp(a(y), b(y), s), y)); }, nu, nv);
  o.fresh(SHADE); front(() => -1, () => 1, fl, w0, 16, 4);
  o.set({ c: 0x1b1e21 }); front(() => -1, () => 1, w1, lid, 16, 3);
  o.set({ ...LINING, c: 0x545b60, ao: .6 }); front(() => -1, y => -half(y), w0, w1, 3, 8); front(half, () => 1, w0, w1, 3, 8);
  const M = o.mark(), hull = (y, t) => { const p = side(y, t); return [p[0] - .05, y, p[2] + .02 * (1 - t)]; };
  const wall = (a, b, y0, y1, nu, nv) => o.grid((s, t) => { const y = lerp(y0, y1, t); return hull(y, lerp(a(y), b(y), s)); }, nu, nv);
  const zero = () => 0, one = () => 1;
  o.fresh(LINING); wall(zero, one, fl, p0, 8, 3); wall(zero, one, p1, lid, 8, 2); wall(zero, from, p0, p1, 4, 5); wall(to, one, p0, p1, 3, 5);
  o.set({ ...RUBBER, ao: .4 });
  const rim = L => o.bar(L.map(([t, y]) => { const p = hull(y, t(y)); return [p[0] - .004, p[1], p[2]]; }), .014, 6, .03);
  rim([[from, p0], [to, p0], [to, p1], [from, p1], [from, p0]]);
  o.mirror(M);
  const w = F.w - .07, f = S(0, fl)[2] + .1;
  o.fresh({ ...LINING, c: 0x4a5055, ao: .5 }); o.quad([-w, fl, z0], [w, fl, z0], [w, fl, f], [-w, fl, f], [0, 1, 0]);
  o.set({ c: 0x7d8387, ao: .6 }); o.quad([w, fl, z0 - .03], [-w, fl, z0 - .03], [-w, lid, z0 - .03], [w, lid, z0 - .03], [0, 0, -1]);
  o.set({ c: 0x8d9397, ao: .5 }); o.quad([-w, lid, S(0, lid)[2]], [w, lid, S(0, lid)[2]], [w, lid, z0], [-w, lid, z0], [0, -1, 0]);
  o.set({ ...RUBBER, ao: .5 }); const lip = y => { const L = []; for (let i = 0; i <= 12; i++) { const p = inward(S(lerp(-half(y), half(y), i / 12), y)); L.push([p[0], p[1], p[2] + .005]); } return L; };
  o.bar(lip(w0), .018, 6); o.bar(lip(w1), .018, 6);
  for (const s of [-1, 1]) o.bar(Array.from({ length: 9 }, (_, i) => { const y = lerp(w0, w1, i / 8), p = inward(S(s * half(y), y)); return [p[0], p[1], p[2] + .005]; }), .018, 6);
  if (F.front === 'flat') { o.fresh({ c: 0x0d0e0f, ro: .6 }); const out = (u, y) => { const p = S(u, y); return [p[0], y, p[2] - .03]; }; o.bar([out(.06, w0 - .04), out(-.42, w0 + .12)], .012, 6); o.bar([out(-.5, w0 + .06), out(-.3, w0 + .2)], .01, 6); }
}

/** Desk, instruments and seat. `z` is the edge of the desk at the windscreen. */
function furniture(o, F, z) {
  const w = F.w - .2, { depth, low, high } = DESK, near = z + depth, fl = F.floor;
  o.fresh(CONSOLE); o.grid((s, t) => { const x = lerp(-w, w, s), wing = .2 * Math.max(0, Math.abs(x) / w - .45) ** 1.5; return [x, lerp(low, high, t), lerp(near + wing, z, t)]; }, 18, 4);
  o.set({ ...RUBBER, c: 0x1d2023 }); o.bar(Array.from({ length: 19 }, (_, i) => { const x = lerp(-w, w, i / 18); return [x, low - .012, near + .2 * Math.max(0, Math.abs(x) / w - .45) ** 1.5]; }), .026, 8);
  o.set({ ...CONSOLE, c: 0x2a2f34, ao: .5 }); for (const s of [-1, 1]) { const a = s < 0 ? -w : .36, b = s < 0 ? -.36 : w; o.quad([a, fl, near + .02], [b, fl, near + .02], [b, low - .02, near + .02], [a, low - .02, near + .02], [0, 0, 1]); }
  o.set({ ao: .22 }); o.quad([-.36, fl, z + .12], [.36, fl, z + .12], [.36, low - .03, z + .12], [-.36, low - .03, z + .12], [0, 0, 1]);
  o.set({ ...RUBBER, ao: .5 }); o.placed([0, fl + .02, z + .34], 0, .5, () => { for (const x of [-.14, .14]) o.box(x - .1, 0, -.13, x + .1, .02, .13, 'y'); });
  o.fresh({ ...CONSOLE, c: 0x22262a });
  for (const { x: [a, b], z: dz, y: [y0, y1], lean, turn } of SCREENS) o.placed([(a + b) / 2, y0, z + dz], turn, -lean, () => { const h = (b - a) / 2 + .025; o.set({ c: 0x1b1e21, ao: .9 }); o.box(-h, -.02, -.07, h, y1 - y0 + .025, -.002, 'z'); o.set({ c: 0x2c3136 }); o.box(-h + .05, -.07, -.06, h - .05, -.02, -.02, 'yY'); });
  for (const [x, c] of BUTTONS) { o.fresh({ inside: 1, c: 0x8d9194, me: .7, ro: .35 }); o.turn([[.026, 0], [.026, .012], [.02, .014]], [x, low + .035, near - .2], 'y', 16); o.set({ c, me: 0, ro: .3, lamp: LAMP.desk }); o.turn([[.019, .012], [.019, .024], [0, .026]], [x, low + .035, near - .2], 'y', 16); }
  o.fresh({ inside: 1, c: 0xe0b31e, ro: .5 }); o.turn([[.05, 0], [.05, .012], [.028, .014]], [-.76, low + .03, near - .16], 'y', 20); o.set({ c: 0xc4201b, ro: .35, lamp: LAMP.desk }); o.turn([[.022, .012], [.022, .035], [.042, .038], [.042, .05], [.02, .06], [0, .061]], [-.76, low + .03, near - .16], 'y', 20);
  o.fresh({ ...RUBBER, ao: .9 }); o.placed([LEVER.x, LEVER.y, near - LEVER.back + .12], 0, .15, () => { o.box(-.06, -.012, -.16, .06, .012, .16, 'y'); o.set({ c: 0xb9bdc0, lamp: LAMP.desk }); for (let i = 0; i < 9; i++) o.box(.036, .012, -.13 + i * .0325 - .002, i === 4 ? .058 : .05, .014, -.13 + i * .0325 + .002, 'y'); });
}

function lever() {
  const o = new Ink(); o.fresh({ inside: 1, c: 0xb4b8ba, me: .8, ro: .3 }); o.bar([[0, 0, 0], [0, .1, 0]], .011, 10);
  o.set({ c: 0x17191b, me: 0, ro: .5 }); o.turn([[0, .09], [.026, .094], [.034, .115], [.032, .14], [.02, .155], [0, .158]], [0, 0, 0], 'y', 18); o.set({ c: 0xd9a81c }); o.turn([[.0345, .118], [.0345, .124]], [0, 0, 0], 'y', 18); return o.geometry();
}

function faces(z) {
  const k = new Ink(true);
  for (const { x: [a, b], z: dz, y: [y0, y1], lean, turn, at: [u0, v0, u1, v1] } of SCREENS) k.placed([(a + b) / 2, y0, z + dz], turn, -lean, () => { const h = (b - a) / 2; k.fresh({ inside: 1, ro: .3 }); k.quad([-h, 0, 0], [h, 0, 0], [h, y1 - y0, 0], [-h, y1 - y0, 0], [0, 0, 1], [u0 / SHEET[0], 1 - v1 / SHEET[1], u1 / SHEET[0], 1 - v0 / SHEET[1]]); });
  return k.geometry();
}

/** The inside of one driver's cab, in the frame of the car it belongs to: `place(matrix)` sets it there, `notch(n)` moves the handle. */
export class Cab {
  constructor(shapes, line, canvas) {
    const F = shapes.F, K = shapes.kinds.cab, z0 = -K.half + F.cab, o = new Ink(), z = K.face.S(0, K.face.glass[0])[2] + .1;
    shell(o, F, K.face, z0); furniture(o, F, z);
    this.seat = { x: 0, y: .42, z: Math.min(z + EYE_BACK - .2, z0 - .22), yaw: 0 }; this.lever = new THREE.Matrix4(); this.pivot = [LEVER.x, LEVER.y, z + DESK.depth - LEVER.back + .12]; this.lean = 0;
    this.U = uniforms([F.w - .06, F.floor, 3.19, 0], new THREE.Color(line.color)); this.U.uStrip.value.set(.5, 3.12, .1, .2); this.U.uWall.value.set(0x8d9397); this.U.uSeat.value.set(0x23272b); this.U.uFloor.value.set(0x4a5055);
    this.map = new THREE.CanvasTexture(canvas); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 8;
    this.air = new THREE.InstancedBufferAttribute(new Float32Array(4), 4); const D = { door: F.door, body: body(F, 'cab') }, still = new THREE.InstancedBufferAttribute(new Float32Array(4), 4);
    this.group = new THREE.Group(); this.group.name = 'cab ' + F.id;
    const mesh = (geometry, kind, map) => { const g = instanced(geometry, 1); g.setAttribute('iA', still); g.setAttribute('iB', still); g.setAttribute('iC', this.air); const m = new THREE.InstancedMesh(g, material(kind, this.U, D, map), 1); m.frustumCulled = false; this.group.add(m); return m; };
    this.room = mesh(o.geometry(), 'body'); this.screens = mesh(faces(z), 'live', this.map); this.handle = mesh(lever(), 'body');
  }
  /** `lit` 0 to 1: how much light of a platform falls in from outside. */
  place(matrix, lit, notch, dt) {
    this.U.uStrip.value.w += ((.16 + .3 * lit) - this.U.uStrip.value.w) * Math.min(1, dt * 3); this.air.setXYZW(0, lit, lit, 0, 0); this.air.needsUpdate = true;
    this.lean += (-notch * .11 - this.lean) * Math.min(1, dt * 14); this.lever.makeRotationX(this.lean).setPosition(...this.pivot).premultiply(matrix);
    for (const m of [this.room, this.screens]) { m.setMatrixAt(0, matrix); m.instanceMatrix.needsUpdate = true; } this.handle.setMatrixAt(0, this.lever); this.handle.instanceMatrix.needsUpdate = true;
  }
  dispose() { for (const m of [this.room, this.screens, this.handle]) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } this.map.dispose(); this.group.removeFromParent(); }
}
