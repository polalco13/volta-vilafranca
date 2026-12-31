import * as THREE from 'three';
import { squarePlate, number } from '../../models/_car.js';
import { bar, cover, flip, hull, lathe, lining, mirror, outward, patch, plate, rbox, solid, surface, tube, two } from './shapes.js';

/** The motorbike with gears, close up: a naked twin of no make, all of it shapes in code. Ported from my own game, Barcelona Open City. Drawn along +x (see shapes.js) and turned at the end to face -z like every model. */
const X = .7, R = .3, RAKE = .44, BLACK = 0x131315, DARK = 0x1f2023, GREY = 0x4a4c50, STEEL = 0xb9bcc0, ALU = 0x8d9196, GOLD = 0xb08a3c, RUBBER = 0x0f0f10, RIM = 0x2b2c2f, AMBER = 0xd9801a, LIGHT = 0xf6f4ea;
/** Where the fork is at height y. */
const ax = y => X - Math.tan(RAKE) * (y - R);
const both = f => [...f(1), ...f(-1)];
/** Pieces in their slots; every piece is painted and turned as it goes in. */
class Heap {
  constructor(k) { this.k = k; this.parts = {}; }
  add(slot, hex, ...L) { for (const g of L) (this.parts[slot] ??= []).push(this.k.paint(g.index ? g.toNonIndexed() : g, hex).rotateY(Math.PI / 2)); }
  /** Into the frame of a joint at `at`, tilted by rot about x. */
  into(at, rot = 0) { const m = new THREE.Matrix4().makeRotationX(rot).setPosition(...at).invert(); for (const n in this.parts) for (const g of this.parts[n]) g.applyMatrix4(m); return this.parts; }
}

/** A 17 inch wheel about its own axle: a round tyre, five split spokes, the discs. */
function wheel(k, rear) {
  const m = new Heap(k), w = rear ? .078 : .058;
  m.add('rubber', RUBBER, outward(lathe([[.212, -w * .72], [.235, -w * .94], [.262, -w], [.279, -w * .86], [.291, -w * .58], [.298, -w * .28], [R, 0], [.298, w * .28], [.291, w * .58], [.279, w * .86], [.262, w], [.235, w * .94], [.212, w * .72]], 48), [.27, 0, 0]));
  m.add('metal', RIM, lathe([[.2, 0], [.198, -w * .4], [.204, -w * .72], [.219, -w * .78], [.219, -w * .7], [.206, -w * .4], [.206, w * .4], [.219, w * .7], [.219, w * .78], [.204, w * .72], [.198, w * .4], [.2, 0]], 40), inward(lathe([[.199, -w * .6], [.197, 0], [.199, w * .6]], 40)));
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const a = i / 5 * Math.PI * 2, c = a + s * .21; m.add('metal', RIM, bar([Math.cos(a) * .035, Math.sin(a) * .035, 0], [Math.cos(c) * .2, Math.sin(c) * .2, 0], .017, .01, 8).scale(1, 1, 1.35)); }
  m.add('metal', GREY, lathe([[.012, -.062], [.03, -.06], [.036, -.03], [.036, .03], [.03, .06], [.012, .062]], 18));
  const disc = (r, z, hub) => { m.add('metal', 0xa9adb2, outward(lathe([[hub, -.0025], [r, -.0025], [r, .0025], [hub, .0025], [hub, -.0025]], 36), [(r + hub) / 2, 0, 0]).translate(0, 0, z)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .2; m.add('metal', DARK, bar([Math.cos(a) * .03, Math.sin(a) * .03, z * .85], [Math.cos(a + .25) * (hub + .006), Math.sin(a + .25) * (hub + .006), z], .007, .005, 6)); } };
  if (rear) { disc(.11, .088, .07); m.add('metal', ALU, outward(lathe([[.05, -.003], [.102, -.003], [.102, .003], [.05, .003], [.05, -.003]], 36), [.076, 0, 0]).translate(0, 0, -.092)); } else for (const z of [-.07, .07]) disc(.149, z, .1); return m.parts;
}
/** A turned piece seen from inside. */
function inward(g) { outward(g, [0, 0, 0]); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return flip(g); }

function engine(m) {
  m.add('metal', 0x2c2d30, ...solid([[.25, .42, .09, .07, .08, 4], [.19, .42, .13, .11, .13, 4], [.05, .41, .14, .13, .14, 4], [-.1, .42, .135, .12, .13, 4], [-.2, .43, .11, .08, .09, 4]], 26, 14));
  m.add('metal', 0x3d3f43, cover(.092, .045, [-.035, .41, .132], 1), cover(.066, .035, [.135, .395, .128], 1), cover(.084, .05, [.115, .4, -.128], -1)); m.add('metal', 0x232427, rbox(.17, .15, .04, [-.115, .42, -.14], .018, -.1)); m.add('metal', GREY, cover(.05, .02, [-.035, .41, .176], 1, 20), cover(.045, .02, [.115, .4, -.177], -1, 20));
  const bolts = (cx, cy, z, r, n) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + .3, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; return bar([x, y, z], [x, y, z + Math.sign(z) * .012], .0055, .0055, 6); }); m.add('metal', ALU, ...bolts(-.035, .41, .152, .096, 9), ...bolts(.115, .4, -.152, .088, 8));
  // cylinders, tipped forwards, with their fins, and the head
  const T = -.3, c = Math.cos(T), s = Math.sin(T), up = d => [.1 - d * s, .5 + d * c, 0]; m.add('metal', 0x26272a, rbox(.17, .2, .235, up(.1), .012, T)); for (let i = 0; i < 7; i++) m.add('metal', 0x34363a, rbox(.19, .009, .255, up(.045 + i * .019), .004, T)); m.add('metal', 0x3f4145, rbox(.185, .06, .262, up(.215), .014, T)); m.add('metal', 0x1d1e20, rbox(.165, .05, .245, up(.262), .02, T));
  // radiator
  const rx = .375, rt = .12; m.add('matte', 0x0c0c0d, rbox(.032, .25, .3, [rx, .63, 0], .008, rt)); for (let i = 0; i < 13; i++) { const d = (i / 12 - .5) * .21; m.add('metal', 0x36383c, rbox(.004, .0045, .27, [rx + .017 - d * Math.sin(rt), .63 + d, 0], .001, rt)); }
  m.add('matte', BLACK, ...both(z => [rbox(.036, .25, .022, [rx, .63, z * .15], .006, rt), tube([[.36, z < 0 ? .54 : .7, z * .13], [.3, z < 0 ? .5 : .68, z * .15], [.2, z < 0 ? .47 : .67, z * .135]], .014, 8)]));
  // pipes, and the silencer on the right
  m.add('metal', 0x8a7a66, ...both(z => [tube([[.24, .655, z * .06], [.305, .62, z * .065], [.328, .53, z * .066], [.31, .38, z * .062], [.25, .25, z * .055], [.13, .2, z * .045], [-.03, .195, z * .03 + .01]], .021, 11)])); m.add('metal', 0x5b5148, ...solid([[.02, .2, .035, .025, .025], [-.04, .2, .075, .04, .038], [-.16, .21, .085, .045, .042], [-.22, .22, .05, .03, .03]], 20, 12));
  const a = [-.34, .31, .172], b = [-.63, .41, .2], at = t => a.map((v, i) => v + (b[i] - v) * t); m.add('metal', 0x6b6259, tube([[-.18, .215, .03], [-.25, .235, .09], [-.31, .285, .155], a], .022, 11)); m.add('metal', 0x2a2b2e, bar(at(0), at(.12), .024, .047, 20), bar(at(.12), at(.9), .047, .052, 20)); m.add('metal', STEEL, bar(at(.9), at(.97), .054, .05, 20), bar(at(.12), at(.15), .049, .049, 20)); m.add('matte', 0x050505, bar(at(.97), at(.985), .03, .03, 16));
}
/** Swinging arm, chain, spring, rear guard, pegs. */
function rear(m, [px, py, pz]) {
  const arm = surface([[[-.17, .46, .105], [-.17, .46, .13], [-.17, .385, .13], [-.17, .385, .105]], [[-.32, .465, .105], [-.32, .465, .135], [-.32, .375, .135], [-.32, .375, .105]], [[-.52, .405, .105], [-.52, .405, .135], [-.52, .33, .135], [-.52, .33, .105]], [[-.67, .33, .105], [-.67, .33, .132], [-.67, .272, .132], [-.67, .272, .105]], [[-.76, .32, .108], [-.76, .32, .128], [-.76, .28, .128], [-.76, .28, .108]]], true);
  m.add('metal', 0x3a3c40, ...two(patch(arm, 14, 14, [-.45, .38, .12], { closed: true })), rbox(.07, .07, .24, [-.33, .42, 0], .02)); m.add('chrome', STEEL, bar([-X, R, -.15], [-X, R, .15], .013));
  const p = [-.14, .425, -.092], run = s => { const q = [p[0], p[1] + s * .036], e = [-X + .02 * s, R + s * .1]; return rbox(Math.hypot(q[0] - e[0], q[1] - e[1]), .014, .016, [(q[0] + e[0]) / 2, (q[1] + e[1]) / 2, p[2]], .002, Math.atan2(q[1] - e[1], q[0] - e[0])); }; m.add('metal', 0x6d6a62, run(1), run(-1)); m.add('matte', BLACK, rbox(.34, .035, .035, [-.44, .476, -.118], .01, .12));
  const a = [-.2, .68, 0], b = [-.3, .45, 0], coil = Array.from({ length: 57 }, (_, i) => { const t = i / 56, w = t * 7 * Math.PI * 2; return [a[0] + (b[0] - a[0]) * (.1 + t * .8) + Math.cos(w) * .032, a[1] + (b[1] - a[1]) * (.1 + t * .8) + Math.cos(w) * .013, Math.sin(w) * .034]; }); m.add('metal', STEEL, bar(a, b, .016)); m.add('paint', 0xc9b21c, tube(coil, .006, 5, 2));
  m.add('matte', BLACK, ...fender(-X, .325, .75, 1.75, .082)); m.add('metal', 0x26272a, rbox(.06, .05, .035, [-.6, .37, .092], .012, .6));
  m.add('metal', 0x33353a, ...both(z => [plate([[px + .1, .6], [px + .03, .62], [px - .02, .54], [px - .055, py + .03], [px - .02, py - .035], [px + .025, py - .03], [px + .04, .5]], .012, z * .152)])); const y = py - .013;
  m.add('metal', ALU, ...both(z => [bar([px, y, z * .155], [px, y, z * .185], .012), bar([px - .03, py + .05, z * .158], [px + .135, y - .004, z * .168], .0055, .0055, 7), bar([px + .135, y - .004, z * .165], [px + .135, y - .004, z * .215], .008, .008, 7)])); m.add('rubber', RUBBER, ...both(z => [bar([px, y, z * .18], [px, y + .004, z * (pz + .045)], .013, .012, 10)]));
  m.add('metal', 0x33353a, ...both(z => [tube([[-.3, .72, z * .1], [-.4, .6, z * .15], [-.42, .55, z * .16]], .009, 7), bar([-.42, .55, z * .155], [-.43, .555, z * .245], .011, .01, 8)]));
}
/** A sheet over a wheel whose axle is at x = cx, between two angles (0 ahead, a quarter turn above). */
function fender(cx, r, from, to, half, ends = .72) { const rows = []; for (let j = 0; j <= 6; j++) { const t = j / 6, a = from + (to - from) * t, w = half * (ends + (1 - ends) * Math.sin(Math.PI * t)), p = (d, z) => [cx + Math.cos(a) * (r + d), R + Math.sin(a) * (r + d), z]; rows.push([p(-.035, -w), p(-.012, -w * .96), p(.004, -w * .6), p(.009, 0), p(.004, w * .6), p(-.012, w * .96), p(-.035, w)]); } const g = patch(surface(rows), 16, 22, [cx, R, 0]); return [g, lining(g, .004)]; }
function fork(m) {
  const leg = .104, top = .985, at = (y, z, d = 0) => [ax(y) + d, y, z];
  m.add('chrome', 0x9a9da2, ...both(z => [bar(at(.33, z * leg), at(.56, z * leg), .0195, .0195, 14)])); m.add('metal', 0x202124, ...both(z => [bar(at(.27, z * leg), at(.4, z * leg), .026, .024, 14), rbox(.05, .075, .035, at(.3, z * leg), .012, RAKE), bar(at(.525, z * leg), at(.55, z * leg), .029, .029, 14)])); m.add('metal', GOLD, ...both(z => [bar(at(.55, z * leg), at(top, z * leg), .0265, .0265, 16)]));
  m.add('metal', STEEL, ...both(z => [bar(at(top, z * leg), at(top + .008, z * leg), .02, .018, 12)]), bar([X, R, -.13], [X, R, .13], .011)); const crown = (y, h) => rbox(.07, h, .26, at(y, 0, -.012), .012, RAKE); m.add('metal', 0x2a2b2e, crown(.8, .045), crown(top - .02, .028), bar(at(.8, 0, -.03), at(top - .02, 0, -.03), .026));
  m.add('paint', 0x1a1b1d, ...both(z => [rbox(.058, .1, .05, [X - .142, R + .06, z * .076], .014, -.42), rbox(.03, .05, .03, [X - .095, R + .075, z * .1], .008, .2)])); m.add('matte', BLACK, ...both(z => [tube([[X - .14, R + .11, z * .085], [X - .18, .55, z * .09], [ax(.78) + .03, .76, z * .05]], .0042, 6)])); m.add('paint', BLACK, ...fender(X, .32, .98, 2.5, .07, .45));
  m.add('matte', BLACK, ...both(z => [plate([[X - .005, R + .27], [X - .17, R + .25], [X - .13, R + .17], [X - .07, R + .17]], .006, z * .078)]));
}
const blinker = (at, k = 1) => new THREE.SphereGeometry(1, 12, 8).scale(.016 * k, .012 * k, .034 * k).translate(...at);
/** Bars, grips, levers, mirrors, the dial and the round lamp. */
function bars(m, [gx, gy, gz]) {
  const a = [gx + .022, gy + .004, gz - .085], b = [gx - .013, gy - .003, gz + .055], at = (t, dx = 0, dy = 0) => [a[0] + (b[0] - a[0]) * t + dx, a[1] + (b[1] - a[1]) * t + dy, a[2] + (b[2] - a[2]) * t];
  m.add('metal', 0x1b1c1e, ...two(tube([[.365, 1.035, 0], [.365, 1.036, .07], [.35, 1.075, .15], a], .0125, 11))); m.add('metal', GREY, ...both(z => [rbox(.04, .06, .03, [.363, 1.015, z * .04], .008)]));
  m.add('rubber', RUBBER, ...two(bar(at(.32), at(.94), .0172, .0172, 14)), ...two(bar(at(.3), at(.335), .024, .022, 14))); m.add('metal', ALU, ...two(bar(at(.94), at(1.04), .017, .0155, 14))); m.add('matte', BLACK, ...two(rbox(.04, .036, .042, at(.17), .01)), ...two(rbox(.05, .026, .034, at(-.02, .018, .004), .008))); m.add('metal', 0x77797d, ...two(bar(at(0, .042, -.002), at(.4, .052, -.008), .0068, .0055, 8)), ...two(bar(at(.4, .052, -.008), at(.84, .045, -.006), .0055, .0045, 8)), ...two(new THREE.SphereGeometry(.0075, 8, 6).translate(...at(.84, .045, -.006))));
  m.add('matte', BLACK, rbox(.022, .082, .15, [.465, 1.06, 0], .009, -.7)); m.add('glass', 0x0b1a24, rbox(.004, .062, .125, [.465 - .011 * Math.cos(-.7), 1.06 - .011 * Math.sin(-.7), 0], .002, -.7));
  // mirrors
  const c = [a[0] + .02, a[1] + .01, a[2] + .01], d = [a[0] + .035, 1.19, .29], e = [a[0] + .01, 1.235, .355], shell = new THREE.SphereGeometry(1, 18, 12).scale(.024, .038, .066).rotateX(-.12).translate(...e), p = shell.attributes.position, disc = (y, z, x) => new THREE.CircleGeometry(1, 22).rotateY(-Math.PI / 2).scale(1, y, z).rotateX(-.12).translate(e[0] - x, e[1], e[2]); for (let i = 0; i < p.count; i++) p.setX(i, Math.max(p.getX(i), e[0] - .0165));
  m.add('matte', BLACK, ...two(tube([c, d, e], .0058, 7)), ...two(disc(.035, .062, .0175))); m.add('paint', BLACK, ...two(shell)); m.add('chrome', 0xaeb8c0, ...two(disc(.032, .058, .0185)));
  // the lamp: a dark bowl, two lights one over the other and a ring round them
  const face = g => g.rotateY(Math.PI / 2).rotateZ(-.06).translate(.5, .925, 0); m.add('paint', 0x18191b, face(outward(lathe([[.0001, -.03], [.045, -.026], [.075, -.004], [.09, .04], [.094, .075], [.092, .084], [.084, .086]], 40), [0, 0, .03]))); m.add('metal', ALU, face(new THREE.TorusGeometry(.0885, .005, 7, 40).translate(0, 0, .083))); m.add('glass', 0x0e1114, face(outward(lathe([[.086, .081], [.06, .089], [.03, .093], [.0001, .094]], 40), [0, 0, 0]))); m.add('signal', LIGHT, face(new THREE.TorusGeometry(.0735, .0042, 6, 40).translate(0, 0, .0855)));
  for (const y of [.028, -.028]) { m.add('signal', LIGHT, face(new THREE.SphereGeometry(1, 18, 10).scale(.036, .0165, .008).translate(0, y, .091))); m.add('metal', ALU, face(new THREE.TorusGeometry(1, .075, 6, 26).scale(.0385, .019, .02).translate(0, y, .092))); }
  m.add('metal', 0x2a2b2e, ...both(z => [bar([.52, .925, z * .09], [ax(.92), .92, z * .112], .011, .011, 7), rbox(.05, .028, .012, [.53, .925, z * .096], .004)])); m.add('matte', BLACK, ...both(z => [bar([ax(.86), .86, z * .13], [ax(.86) + .01, .86, z * .185], .006, .006, 6), blinker([ax(.86) + .01, .86, z * .212])])); m.add('paint', AMBER, ...both(z => [blinker([ax(.86) + .018, .86, z * .213], .8)]));
}
function body(m) {
  const frame = 0x2f3135; m.add('metal', frame, ...both(z => [tube([[.37, .87, z * .035], [.24, .775, z * .125], [.05, .69, z * .148], [-.1, .6, z * .142], [-.19, .43, z * .128]], .0165, 9), tube([[.385, .8, z * .035], [.26, .68, z * .14], [.08, .585, z * .152], [-.08, .53, z * .146], [-.19, .43, z * .128]], .0145, 9), bar([.2, .752, z * .133], [.16, .625, z * .147], .011), bar([.16, .625, z * .147], [.02, .675, z * .147], .011), bar([.02, .675, z * .147], [-.03, .545, z * .146], .011), tube([[-.06, .63, z * .13], [-.25, .735, z * .105], [-.6, .82, z * .07]], .012, 8)]), bar([.39, .77, 0], [.35, .9, 0], .033));
  // tank with hollows for the knees, and a scoop on either side
  m.add('tint', 0xffffff, ...solid([[.325, .89, .05, .04, .05, 2.2], [.3, .892, .1, .075, .085, 2.4], [.22, .895, .145, .115, .115, 2.6, .06], [.11, .89, .162, .128, .12, 2.7, .1], [0, .875, .142, .112, .11, 2.6, .14], [-.09, .855, .112, .075, .09, 2.5, .12], [-.16, .835, .082, .03, .06, 2.4]])); m.add('metal', 0x26272a, lathe([[.034, 0], [.034, .006], [.028, .01], [.0001, .011]], 24).rotateX(-Math.PI / 2).translate(.115, 1.0165, 0));
  const scoop = surface([[[.415, .865, .15], [.33, .91, .166], [.2, .915, .182], [.07, .875, .168], [0, .84, .15]], [[.435, .82, .166], [.34, .835, .192], [.2, .84, .196], [.08, .825, .175], [.01, .805, .152]], [[.425, .765, .16], [.35, .755, .182], [.24, .765, .184], [.12, .78, .168], [.04, .782, .152]], [[.4, .71, .145], [.35, .705, .16], [.27, .725, .165], [.16, .75, .155], [.06, .768, .145]]]), mid = [.2, .8, 0], sp = patch(scoop, 32, 18, mid);
  m.add('tint', 0xffffff, ...two(sp)); m.add('matte', BLACK, ...two(lining(sp, .006))); m.add('matte', 0x0d0d0e, ...two(patch(scoop, 14, 6, mid, { u: [.03, .42], v: [.4, .88], lift: .002 }))); m.add('paint', 0xd7d9db, ...two(patch(scoop, 20, 2, mid, { u: [.1, .9], v: [.2, .245], lift: .0018 })));
  // seat in two steps, dark covers under it, the tail
  m.add('leather', 0x151517, ...solid([[-.1, .815, .07, .025, .03], [-.15, .8, .1, .028, .035, 2.8], [-.25, .786, .138, .03, .04, 3], [-.35, .792, .138, .034, .04, 3], [-.42, .818, .12, .042, .05, 2.8], [-.46, .835, .1, .035, .05, 2.6]]), ...solid([[-.43, .84, .085, .03, .03, 2.8], [-.5, .86, .103, .034, .03, 3], [-.6, .875, .098, .03, .03, 3], [-.7, .888, .075, .02, .025, 2.8], [-.73, .89, .05, .008, .015]]));
  m.add('matte', 0x1a1b1d, ...solid([[.02, .73, .085, .05, .06, 3], [-.1, .725, .112, .06, .08, 3.2], [-.25, .73, .118, .045, .075, 3.2], [-.38, .755, .1, .035, .045, 3], [-.46, .775, .08, .03, .03]])); m.add('tint', 0xffffff, ...solid([[-.3, .755, .124, .012, .03, 3], [-.38, .772, .132, .03, .045, 3], [-.5, .808, .116, .04, .045, 2.8], [-.64, .843, .09, .034, .038, 2.6], [-.77, .872, .06, .022, .028, 2.6], [-.815, .88, .045, .014, .018, 2.6]]));
  m.add('signal', 0x7a0a0a, tail(1, .012)); m.add('matte', BLACK, rbox(.03, .046, .116, [-.812, .878, 0], .01));
  // plate on its arm
  const r = [-.74, .842], e = [-.925, .66], t = .3, at = (k, up) => [r[0] + (e[0] - r[0]) * k - up * .76, r[1] + (e[1] - r[1]) * k + up * .65]; m.add('matte', BLACK, plate([at(-.1, -.028), at(.3, -.022), at(.75, -.012), at(1, -.008), at(1, .008), at(.5, .014), at(-.1, .024)], .062, 0), rbox(.012, .035, .2, [e[0] + .006, e[1] - .012, 0], .005, t), rbox(.004, .16, .205, [e[0] - .003, e[1] - .094, 0], .002, t));
  const x = (r[0] + e[0]) / 2 + .01, y = (r[1] + e[1]) / 2 + .012; m.add('matte', BLACK, ...both(z => [bar([x, y, z * .03], [x - .01, y, z * .1], .006, .006, 6), blinker([x - .012, y, z * .13])])); m.add('paint', AMBER, ...both(z => [blinker([x - .02, y, z * .131], .8)]));
}
/** The red glass at the back, k times its size, bulging by d. */
function tail(k, d) { const q = [0, .878, .052 * k, .017 * k, .017 * k, 3.4], edge = hull([q, [.001, ...q.slice(1)]]); return patch((u, v) => { const p = edge(u, 0); return [-.826 - d * (1 - v * v), .878 + (p[1] - .878) * v, p[2] * v]; }, 24, 4, [.1, .878, 0], { v: [.001, 1] }); }

/** The pieces as scooter() and naked() of machines.js want them. grip and peg: [x, y, z] of the right hand and the right foot. */
export function build(k, { grip, peg }) {
  const fixed = new Heap(k), turns = new Heap(k), brake = new Heap(k); engine(fixed); rear(fixed, peg); body(fixed); fork(turns); bars(turns, grip); brake.add('signal', 0xff2214, tail(1.04, .016));
  const card = k.card(.2, .15).rotateX(.3).translate(0, .565, .9345);
  return { parts: fixed.parts, extra: [k.decal(card, 220, 160, c => squarePlate(c, number(k, 8), 0, 0, 1), { key: 'moto-naked-plate', rough: .45 })], steer: turns, front: wheel(k, false), rear: wheel(k, true), brake: brake.parts, FA: [R, -X], RA: [R, X] };
}
