// The hall: 40 by 30 metres of black walls, 11 high. Floor, stage, a balcony on three sides with its two stairs, the red bar, trusses, pillars. Its frame lies along that of the street wall (site.js): the door at z = 15, the stage at the far end, the bar on the right as one walks in.
import * as T from 'three';
import { aloof } from '../land.js';
import { Kit } from '../poblenou/kit.js';
import { Floors } from '../transit/floor.js';
import { NAME, toWorld, wall } from './site.js';
import { painted } from './house.js';
import { Lights } from './lights.js';

export const RIM = 16, UP = 4.5, BAR = { x: 17.4, a: -5, b: 8 };
const W = 20, D = 15, H = 11, STAIR = [-13.4, -6.3], TRUSS = H - 2.4, black = 0x0e0e11, panel = 0x16161b, metal = 0x4a4d52;

/** Four tubes and their lacing, .4 m thick, along x or z. */
function truss(k, x, y, z, len, across) {
  const t = .045, box = (a, b, c, w, h, d, tilt = 0) => across ? k.box(x + a, y + b, z + c, w, h, d, metal, 'box', 0, tilt) : k.box(x + c, y + b, z + a, d, h, w, metal);
  for (const b of [-.2, .2]) for (const c of [-.2, .2]) box(0, b, c, len, t, t);
  for (let a = -len / 2, i = 0; a <= len / 2 + .01; a += .8, i++) { for (const c of [-.2, .2]) box(a, 0, c, t, .4, t); box(a, i % 2 ? .2 : -.2, 0, t, t, .4); if (across && a < len / 2 - .1) for (const c of [-.2, .2]) box(a + .4, 0, c, .88, .03, .03, i % 2 ? .46 : -.46); }
}

/** What one stands on and bumps into. */
function ways(y) {
  const [x, z] = toWorld(0, -D), F = new Floors({ x, z, y, yaw: wall.yaw }), run = STAIR[1] - STAIR[0]; F.tall = true;
  F.flat(-RIM, -D, RIM, 11, 0, { top: 9 }); F.flat(-RIM, 11, RIM, D, 0, { top: 3.7 }); F.flat(-RIM, 11, RIM, D, UP, { top: 5.6 }); F.wall([-RIM, 11], [RIM, 11], UP, UP + 1.1);
  F.block(-W + .1, -D + .1, W - .1, D - .1, 0, H); F.block(-11.7, -D, 11.7, -8.3, 0, 3); F.block(BAR.x - .35, BAR.a, W, BAR.b, 0, 2.6);
  for (const s of [-1, 1]) {
    const side = (z0, z1, h, o) => F.flat(Math.min(s * RIM, s * W), z0, Math.max(s * RIM, s * W), z1, h, o), x1 = s * 17.82; side(-D, D, 0, { top: 3.7 }); side(STAIR[1], D, UP, { top: 5.6 });
    F.run([s * 18.9, STAIR[0]], [s * 18.9, STAIR[1]], 2.1, 0, UP, { steps: 26, top: 4 });
    for (let i = 0; i < 7; i++) { const a = STAIR[0] + .5 + i * (run - .5) / 7, b = a + (run - .5) / 7, h = (b - STAIR[0]) / run * UP; F.wall([x1, a], [x1, b], Math.max(0, h - 4), h + 1.05); }
    F.wall([x1, STAIR[1]], [s * W, STAIR[1]], 0, UP - .4); F.wall([s * RIM, STAIR[1]], [s * RIM, 11], UP, UP + 1.1); F.wall([s * RIM, STAIR[1]], [x1, STAIR[1]], UP, UP + 1.1);
  }
  return F;
}

export function hall(y, stage) {
  const F = ways(y), k = new Kit(F), glow = new Kit(), root = k.root, some = (i, r = 0) => Math.abs(Math.sin(i * 7.13 + r * 3.7) * 999) % 1; root.name = NAME + ' inside'; root.position.set(F.fx, y, F.fz); root.rotation.y = -wall.yaw; root.add(glow.root);
  // ---- shell
  for (const s of [-1, 1]) k.box(s * (W + .1), H / 2, 0, .2, H, 2 * D, black); k.box(0, H / 2, -D - .1, 2 * W, H, .2, black); k.box(0, H / 2, D + .1, 2 * W, H, .2, black); k.box(0, H + .1, 0, 2 * W, .2, 2 * D, 0x08080a);
  const boards = painted(512, 512, (g, w, h) => { g.fillStyle = '#1b1b20'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = i % 3 ? '#ffffff08' : '#00000030'; g.fillRect(i * 131 % w, i * 67 % h, 2 + i % 26, 1 + i % 2); } g.strokeStyle = '#08080a'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.strokeRect(0, h / 2, w, h / 2); }); boards.wrapS = boards.wrapT = T.RepeatWrapping; boards.repeat.set(16, 12);
  const floor = new T.Mesh(new T.PlaneGeometry(2 * W, 2 * D).rotateX(-Math.PI / 2), aloof(new T.MeshStandardMaterial({ map: boards, roughness: .38 }))); floor.receiveShadow = true; root.add(floor);
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) k.box(s * (W - .06), 7.9, -13.8 + i * 2.1, .1, 4.8, 1.85, panel); // sound panels over the balcony
  // ---- stage: the DJ, the screens, the name, the stacks of loudspeakers
  k.box(0, .62, -12, 18, 1.24, 6, 0x121216); k.box(0, 1.26, -12, 18, .06, 6, 0x232328); for (let i = 0; i < 12; i++) k.box(-8.25 + i * 1.5, .62, -8.98, 1.42, 1.1, .05, 0x1c1c22); glow.box(0, 1.22, -8.96, 18, .05, .05, 0xffffff, 'light');
  for (const s of [-1, 1]) { for (const h of [.55, 1.08]) k.box(s * 5.7, h, -8.35, 11.1, .08, .06, metal); for (let i = 0; i <= 11; i++) k.box(s * (.2 + i), .55, -8.35, .06, 1.1, .06, metal); }
  k.box(0, 1.86, -10.3, 4, 1.14, .9, 0x101014, 'pad'); k.box(0, 2.45, -10.3, 4.2, .05, 1.05, 0x2a2a30); k.box(0, 2.52, -10.35, .5, .1, .52, 0x202126); k.sign(NAME.toUpperCase(), 0, 1.9, -9.83, 3.5, .5, '#ffffff', '#101014');
  for (const x of [-1.15, 1.15]) { k.box(x, 2.51, -10.35, .62, .08, .5, 0x1a1b1f); k.box(x, 2.56, -10.35, .34, .02, .34, 0x9a9ea2, 'drum'); glow.box(x, 2.56, -10.08, .3, .02, .03, 0xffffff, 'light'); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) for (const z of [-9.5, -11.4]) { k.box(s * 10.6, .82 + i * 1.62, z, 1.9, 1.56, 1.7, 0x17171b); k.box(s * 10.6, .82 + i * 1.62, z + .87, 1.2, 1.2, .04, 0x050506, 'pad'); }
    for (let i = 0; i < 8; i++) { const z = -9.4 + Math.max(0, i - 4) * .05; k.box(s * 10.4, 9.2 - i * .4, z, 1.3, .36, .8, 0x1a1a1f); k.box(s * 10.4, 9.2 - i * .4, z + .42, 1.16, .26, .03, 0x060607); } k.box(s * 10.4, 10.2, -9.4, .05, 1.7, .05, metal);
  }
  const screens = [[0, 4.5, -14.7, 9.6, 4], [-14.2, 4.6, -14.7, 5, 3], [14.2, 4.6, -14.7, 5, 3]]; for (const [x, h, z, w, t] of screens) k.box(x, h, z - .12, w + .2, t + .2, .16, 0x050507);
  const name = new T.Mesh(new T.PlaneGeometry(17, 2.1), aloof(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: painted(1536, 190, (g, w, h) => { g.font = '900 150px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.strokeStyle = '#fff'; g.strokeText(NAME.toUpperCase(), w / 2, h * .54, w * .96); }) }))); name.position.set(0, 8.1, -14.8); root.add(name);
  // ---- trusses with the heads, the ball, ducts
  for (const z of [-11, -5, 1, 7, 13]) truss(k, 0, H - .55, z, 2 * W - .4, true); truss(k, 0, H - 2.1, -8.6, 18, true);
  for (const s of [-1, 1]) { truss(k, 0, TRUSS, -1 + s * 6, 12.4, true); truss(k, s * 6, TRUSS, -1, 11.6, false); for (const z of [-7, 5]) k.box(s * 6, (TRUSS + H) / 2 + .1, z, .03, H - TRUSS, .03, metal); for (let i = 0; i < 10; i++) k.box(s * 12, H - 1.15, -13.5 + i * 3, .95, .95, 2.92, 0x2b2d31, 'pad'); }
  const heads = [[-6, -7], [0, -7], [6, -7], [6, -1], [6, 5], [0, 5], [-6, 5], [-6, -1]].map(([x, z]) => [x, TRUSS - .75, z]).concat([-7, -2.4, 2.4, 7].map(x => [x, H - 2.85, -8.6]));
  for (const [x, h, z] of heads) { k.box(x, h + .42, z, .42, .16, .3, 0x141417); k.box(x, h + .12, z, .3, .42, .3, 0x1d1d22, 'drum'); k.box(x, h - .11, z, .17, .02, .17, 0xf4f1ff, 'light'); }
  const mirrors = painted(256, 128, (g, w, h) => { g.fillStyle = '#20242c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 48; i++) for (let j = 0; j < 24; j++) { const u = some(i * 13, j * 5); g.fillStyle = `hsl(${215 + u * 40} ${20 + u * 30}% ${18 + u * u * 74}%)`; g.fillRect(i * w / 48 + .5, j * h / 24 + .5, w / 48 - 1, h / 24 - 1); } }), ball = new T.Mesh(new T.SphereGeometry(.72, 32, 20), aloof(new T.MeshBasicMaterial({ map: mirrors, color: 0x9a9a9a }))); ball.position.set(0, TRUSS - 1.25, -1); root.add(ball); k.box(0, TRUSS + .7, -1, .03, 2.6, .03, metal); k.box(0, TRUSS, -1, 12, .06, .06, metal);
  // ---- balcony, stairs, pillars
  const run = STAIR[1] - STAIR[0], slope = Math.atan2(UP, run), pillar = (x, z) => { k.box(x, UP / 2 - .15, z, .32, UP - .3, .32, 0x24242a); k.box(x, .1, z, .5, .2, .5, 0x33343a); k.block(x, z, .4, .4, UP - .3); };
  const rail = (ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 1.4); for (const h of [.12, .55, 1.05]) k.box((ax + bx) / 2, UP + h, (az + bz) / 2, l, h > 1 ? .07 : .035, .05, metal, 'box', Math.atan2(bz - az, bx - ax)); for (let i = 0; i <= n; i++) k.box(ax + (bx - ax) * i / n, UP + .52, az + (bz - az) * i / n, .05, 1.05, .05, metal); };
  k.box(0, UP - .16, 13, 2 * RIM, .3, 4, 0x1a1a20); glow.box(0, UP - .2, 10.97, 2 * RIM, .07, .05, 0xffffff, 'light'); rail(-RIM, 11, RIM, 11);
  for (const s of [-1, 1]) {
    k.box(s * 18, UP - .16, (STAIR[1] + D) / 2, 4, .3, D - STAIR[1], 0x1a1a20); glow.box(s * (RIM - .03), UP - .2, (STAIR[1] + 11) / 2, .05, .07, 11 - STAIR[1], 0xffffff, 'light'); rail(s * RIM, STAIR[1], s * RIM, 11); rail(s * RIM, STAIR[1], s * 17.82, STAIR[1]);
    for (let i = 0; i < 26; i++) { const z = STAIR[0] + (i + .5) * run / 26, h = (i + 1) * UP / 26; k.box(s * 18.9, h / 2, z, 2.1, h, .285, 0x202026); glow.box(s * 18.9, h - .03, z - .145, 1.9, .018, .012, 0x8a8a8a, 'light'); }
    for (let i = 0; i <= 8; i++) k.box(s * 17.82, i * UP / 8 + .52, STAIR[0] + i * run / 8, .05, 1.05, .05, metal); for (const h of [.55, 1.05]) k.box(s * 17.82, UP / 2 + h, (STAIR[0] + STAIR[1]) / 2, Math.hypot(run, UP), h > 1 ? .07 : .035, .05, metal, 'box', Math.PI / 2, slope);
    for (const z of [-6, -2, 2, 6, 10.9]) pillar(s * RIM, z); for (const x of [5.4, 11]) pillar(s * x, 11);
  }
  // ---- the red bar
  const m = (BAR.a + BAR.b) / 2, l = BAR.b - BAR.a, X = BAR.x, red = new T.Color(0xff2a18).multiplyScalar(1.4).getHex(); k.box(X, .55, m, .66, 1.1, l, 0x3a1c14); k.box(X - .06, 1.12, m, .86, .06, l + .1, 0x5a2a1c); k.box(X - .345, .94, m, .03, .04, l, red, 'light');
  k.box(W - .06, 1.95, m, .1, 3.2, l, 0x6a0f12); k.box(W - .3, .5, m, .55, 1, l - .3, 0x1c1513); for (const h of [1.25, 2.15, 3.05]) { k.box(W - .24, h, m, .36, .04, l - .3, 0x1a0c0a); k.box(W - .1, h - .05, m, .05, .05, l - .4, red, 'light'); }
  const drinks = [0x8a4a14, 0x2f6a2c, 0xc6d4da, 0x8a1a16, 0xc9a050, 0x274a78]; for (let r = 0; r < 3; r++) for (let i = 0; i < 40; i++) { const u = some(i, r), x = W - .26 + (u - .5) * .1, z = BAR.a + .5 + i * (l - 1) / 39, h = .2 + u * .09, b = 1.27 + r * .9, c = drinks[(i * 7 + r * 3) % 6]; k.box(x, b + h / 2, z, .078, h, .078, c, 'drum'); k.box(x, b + h + .05, z, .03, .1, .03, c, 'drum'); }
  for (let z = BAR.a + 1; z < BAR.b; z += 2) { k.box(X, 3.9, z, .015, .8, .015, 0x111111); k.box(X, 3.4, z, .34, .24, .34, 0xff3320, 'light'); }
  for (let z = BAR.a + 1; z < BAR.b - .3; z += 1.5) { k.box(X - .95, .74, z, .36, .07, .36, 0x7a1b18, 'drum'); k.box(X - .95, .36, z, .05, .72, .05, metal, 'drum'); k.box(X - .95, .02, z, .38, .04, .38, metal, 'drum'); }
  for (const z of [-2.4, 3.6]) { k.box(X + .02, 1.3, z, .22, .36, .3, 0xb9bcbe, 'pad'); for (const q of [-.08, .08]) k.box(X - .16, 1.44, z + q, .14, .03, .03, 0xd6d8da); }
  k.at(X - .4, m, -Math.PI / 2, () => k.sign('LA BARRA', 0, .6, .02, 2.6, .46, '#ffb8a0', '#3a1c14'));
  // ---- opposite: tall blue windows and a bench
  for (let i = 0; i < 10; i++) { const z = -5.4 + i * 1.86; k.box(-W + .05, 2.3, z, .06, 2.7, 1.7, 0x16307a, 'light'); for (const h of [1.4, 2.3, 3.2]) k.box(-W + .1, h, z, .05, .05, 1.75, 0x0b0c10); k.box(-W + .1, 2.3, z + .93, .08, 2.8, .1, 0x0b0c10); } k.box(-W + .45, .24, 3, .6, .44, 17, 0x2a1418, 'pad'); k.block(-W + .45, 3, .6, 17, .7);
  // ---- the way out and the cloakroom
  k.box(0, 1.45, D - .04, 3.7, 2.9, .06, 0x23262b); for (const s of [-1, 1]) { k.box(s * .9, 1.4, D - .1, 1.7, 2.7, .05, 0x35191f); k.box(s * .13, 1.25, D - .16, .04, .7, .05, metal, 'drum'); glow.box(s * 1.92, 1.45, D - .09, .05, 2.9, .05, 0xffffff, 'light'); }
  k.at(0, D - .06, Math.PI, () => k.sign('SORTIDA', 0, 3.2, .06, 1.5, .4, '#ffffff', '#12804a')); k.box(6.5, .55, 13.9, 3.2, 1.1, .7, 0x202026, 'pad'); k.block(6.5, 13.9, 3.2, .7, 1.2); k.at(6.5, 13.5, Math.PI, () => k.sign('GUARDA-ROBA', 0, .7, .02, 2.2, .3, '#e8e4ff', '#202026'));
  k.finish(); glow.finish(); const tint = glow.root.children.find(o => o.name.endsWith('light')).material;
  const lights = new Lights(root, { heads, ball: ball.position.toArray(), box: [W - .05, D - .05, H - .02], screens, tint, stage, floors: F }); root.updateMatrixWorld(true);
  return { root, floors: F, update(dt, now) { ball.rotation.y -= dt * .16; lights.update(dt, now); name.material.color.copy(lights.B).multiplyScalar(1.1); } };
}
