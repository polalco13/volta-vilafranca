// Glòries, L1, as it stands since 2012 (photographs to 2024): three platforms under one wide dark vault with thin ribs, everything below it white. A red spine with four lines of light hangs over the middle one.
import { nave, close, vault, duct, solid, vendor, LETTERS } from './clones/l1.js'; import { tidy } from './clones/hall.js'; import { Vestibule, ART } from './clones/l1-halls.js';

const PALE = { kind: 'stone', color: '#b9b5a8', joint: '#77736a', size: [60, 60], gap: .25, gloss: 1.15 }, PANEL = ['panel', '#e6e4dd', { joint: '#55534e', size: [142, 98], gap: .7, gloss: .5 }];

const WHITE = { kind: 'panel', color: '#e6e4dd', joint: '#55534e', size: [142, 98], gap: .6, gloss: .5 }, DARK = { kind: 'paint', color: '#111112', gloss: .2 }, STAIR = { kind: 'stone', color: '#c3beb1', joint: '#8a857a', size: [142, 60], gloss: .4 };
/** White panels under a black ceiling full of square lamps, a pale polished floor with dark ribbed strips. */
const LOOK = { wall: [[0, 2.62, WHITE], [2.62, 9, DARK]], floor: PALE, roof: DARK, step: '#cfc9bb', riser: '#a9a397' }, U0 = 11.8, OPEN = { u0: U0, crown: [2.7, 5.9, 2.3], wall: [[0, 2.4, WHITE], [2.4, 3, DARK]], flank: { kind: 'panel', color: '#cfccc3', joint: '#55534e', size: [142, 98], gloss: .4 }, roof: { kind: 'paint', color: '#1b1a19', gloss: .15 }, bed: '#2a2723' };

export const sheet = 4096;
export function facts(f) { tidy(f, {}); }

/** Both halls look down on the platforms, whose stairs climb in the open: glass between the flights, then the gates, and beyond them machines and ways out. (Photographs of September 2014, February and October 2020.) */
export async function halls(K, S) {
  const P = S.parts[0], sh = S.sheet, w = 9.24, strip = { kind: 'tile', color: '#6f6d68', joint: '#2c2b29', size: [40, 9], gap: .9, gloss: .5 };
  const signs = h => { const L = h.line; h.hung(ART.down(sh, L, h.bound(0).to), -7.5, U0 + .4, 'out', { w: 2.1, h: .3 }).hung(ART.down(sh, L, h.bound(2).to), 7.5, U0 + .4, 'out', { w: 2.1, h: .3 }).hung(ART.both(sh, L, h.bound(2).to, h.bound(0).to), h.stairs[1].x, U0 + .4, 'out', { w: 2.5, h: .28 }); return h; };
  const paths = (h, list) => { const f = h.f(strip), g = h.f({ ...strip, size: [9, 40] }); h.solid(s => { for (const [a, b, c, d] of list) s.floor(a, -d, c, -b, h.y + .003, d - b > c - a ? f : g); }); };
  { const gate = 17.2, far = 23.4, cut = 6.1, hall = new Vestibule(K, S, P, { e: 1, id: 'sud', rise: 5.34, h: 2.95, hidden: true, look: LOOK, open: OPEN, rects: [[-w, U0, w, 13.7], [-w, 13.7, cut, 19.4], [-w, 19.4, w, far]], ring: [[-w, far], [w, far], [w, 19.4], [cut, 19.4], [cut, 13.7], [w, 13.7], [w, U0], [-w, U0]], lamps: [[-8, 13, 8, 13, 2.62], [-8, 15.4, 5, 15.4, 2.62], [-8, 18.4, 5, 18.4, 2.62], [-8, 20.6, 8, 20.6, 2.62], [-8, 22.6, 8, 22.6, 2.62]], amb: [.075, .075, .073], room: [[.03, .03, .03], [.26, .26, .25], [.08, .08, .078]] });
    signs(hall.flight(0, { w: 1.6, esc: null }).flight(1, { w: .9, x: -1.12, esc: null, by: [.8, 3.4] }).flight(2, { w: 1.6, esc: null, inner: [[5.2, 12.9]] })); hall.exit('E.13011', [w, 21.4], 'right', { via: [[20.4, -20.6], [14.6, -14], [14.6, 21.4]] }).exit('E.1013011', [7.63, 19.4], 'in');
    hall.steel(-5.1, gate, 7).screen([-w, gate], [-5.24, gate]).screen([1.48, gate], [cut, gate]).over(-5, 1.4, gate, 'rules', { y: 2.3, h: .26 }).squares(-8.3, 12.8, 5.2, 22.5).squares(7.0, 20.6, 8.5, 22.5).charts(-w, 14.6, 'right').hose(-4.8, far, 'in').sign(LETTERS.run(sh, 1), -w, 16, 'right', { w: .42, h: .21, y: 2.1 });
    hall.sign(ART.staff(sh), -w, 20.6, 'right', { y: .35, w: 3.7, h: 1.95, glow: .75, frame: '#c9ccca' }).sellers(4.4, far, 'in', 3).thing('info', 1.2, far, 'in').thing('plan', -1.4, far, 'in').thing('advert', 7.0, far, 'in', 2).hung(LETTERS.out(sh, 'Av. Meridiana', 1), 6.4, 20.9, 'left', { w: 2.1 }).beams([14.2, 19.6], { f: hall.f(DARK), deep: .36, w: .3 });
    paths(hall, [[-8.6, 14.6, 5.6, 15.02], [-8.6, 20.2, 8.9, 20.62], [-2, 15.02, -1.58, gate - 1.1], [-2, gate + 1.1, -1.58, 20.2], [2.2, 20.9, 5.6, 22.3]]); await hall.done(); }
  { const gate = 17, far = 23, hall = new Vestibule(K, S, P, { e: -1, id: 'nord', rise: 4.6, h: 2.95, hidden: true, look: LOOK, open: OPEN, rects: [[-w, U0, w, far]], ring: [[-w, far], [w, far], [w, U0], [-w, U0]], lamps: [[-8, 13, 8, 13, 2.62], [-8, 15.4, 8, 15.4, 2.62], [-8, 18.4, 8, 18.4, 2.62], [-8, 20.4, 8, 20.4, 2.62], [-8, 22.2, 8, 22.2, 2.62]], amb: [.075, .075, .073], room: [[.03, .03, .03], [.26, .26, .25], [.08, .08, .078]] });
    signs(hall.flight(0, { w: 1.6, esc: null }).flight(1, { w: 1.9, esc: null }).flight(2, { w: 1.6, esc: null })); hall.exit('E.13001', [-w, 20], 'left', { via: [[-44.6, 17.4], [-41.6, 15.2], [-15, 20]] }).exit('E.13002', [w, 20], 'right');
    hall.steel(-3.6, gate, 8).screen([-w, gate], [-3.74, gate]).screen([3.9, gate], [w, gate]).over(-3.6, 3.8, gate, 'rules', { y: 2.3, h: .26 }).squares(-8.3, 12.8, 8.3, 22).charts(-w, 14.6, 'right').charts(w, 14.6, 'left').beams([14.2, 19.6], { f: hall.f(DARK), deep: .36, w: .3 });
    hall.sellers(-3.6, far, 'in', 2).thing('info', -6.3, far, 'in').thing('screen', -.2, far, 'in').thing('advert', 3.6, far, 'in', 4).thing('plan', 6.4, far, 'in').cube(-5.45, far - .7, -4.55, far, 0, 1.95, hall.f({ kind: 'paint', color: '#2f7fc0', gloss: .5 }), 'yz').block(-5.45, far - .7, -4.55, far).hung(LETTERS.out(sh, 'Pl. de les Glòries', -1), -6.6, 20, 'right', { w: 2.2 }).hung(LETTERS.out(sh, 'Badajoz', 1), 6.6, 20, 'left', { w: 1.9 });
    paths(hall, [[-8.6, 14.6, 8.6, 15.02], [-8.9, 19.8, 8.9, 20.22], [-.2, 15.02, .22, gate - 1.1], [-.2, gate + 1.1, .22, 19.8]]); await hall.done(); }
}

export async function stage(K, S, P, cut) {
  const mat = (k, c, o) => S.finishes.add({ kind: k, color: c, ...o }), panel = mat(...PANEL), ledge = mat('stone', '#e9e7e0', { joint: '#b9b6ad', size: [300, 90], gap: .15, gloss: .5 }), pale = mat(PALE.kind, PALE.color, PALE), grey = mat('tile', '#6f6d68', { joint: '#2c2b29', size: [40, 9], gap: .9, gloss: .5 }), steel = mat('metal', '#8d9091', { gloss: .6 }), dull = mat('metal', '#5f6262', { gloss: .5 }), beam = mat('paint', '#8f918f', { gloss: .4 }), black = mat('paint', '#141414', { gloss: .3 }), rib = mat('concrete', '#24221f', { size: [0, 0] }), sud = LETTERS.out(S.sheet, 'Av. Meridiana', -1), nord = LETTERS.out(S.sheet, 'Pl. de les Glòries', 1);
  const ledges = [[-40, -26], [-20, -9], [6, 18], [24, 39]];
  const { st, R } = nave(K, S, P, cut, {
    h: 5.9, at: 2.32, open: [-1, 1], wire: 4.6, beams: 0, bed: 'ballast', bedColor: '#2a2723', amb: [.036, .035, .034], mirror: [[.03, .03, .03], [.25, .25, .24], [.06, .06, .058]],
    lamps: a => a.wall ? [[-.5, 2.98, -2.3, .07, { color: '#9b9d9c' }]] : [[1.1, 3.05, -1.9, .06, { w: .13, color: '#9b9d9c' }], [2.0, 3.3, -1.0, .05, { color: '#9b9d9c' }]], up: null,
    roof: vault({ f: mat('concrete', '#6e6a63', { size: [0, 0] }), from: 2.7, pow: 2.3, arches: { every: 4.4, w: .16, deep: .12, f: rib }, more: (s, st, y) => {
      for (const x of [-1.3, 1.3]) duct(s, st, x, 4.75, .3, { f: dull, seam: steel, hang: y }); for (const a of st.sides) if (a.wall) s.rod([st.X(a, .1), 3.5, -st.half], [st.X(a, .1), 3.5, st.half], .035, black, 6);
      s.box(-.2, 3.74, -st.half + .4, .2, 3.92, st.half - .4, beam); for (let z = -st.half + 2.2; z < st.half; z += 4.4) { s.box(-1.9, 3.92, z - .05, 1.9, 4.02, z + .05, black); for (const x of [-1.75, 1.75]) s.rod([x, 4.02, z], [x, y(x), z], .03, black, 6); }
    } }),
    deck: { field: pale, edge: mat('stone', '#b4b0a3', { joint: '#77736a', size: [60, 60], gap: .25, gloss: .9 }), w: .62, lines: [[.26, .035], [.36, .035], [.6, .03]], guide: [1.2, 1.62], strip: grey }, under: { face: mat('concrete', '#1b1a18', { size: [0, 0] }) },
    wall: (s, a, L, st) => { for (const [p, q] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.32]], p, q, panel); for (const [z0, z1] of ledges) for (const [p, q] of st.left(a, z0, z1, a.mod)) st.box(s, a, a.W - .5, a.W, .26, .46, p, q, ledge); },
    band: { h: .36, strip: .18, lean: .06, out: .14 }, ends: panel, info: a => ({ z: a.d * 1.5, l: 4.2, deep: .34, top: 2.6, color: '#dfddd6' }), posters: a => a.wall ? [[a.d * -23, 2, { w: 2.5, h: 1.5, y: .62, glow: .6 }], [a.d * 21, 5, { w: 2.5, h: 1.5, y: .62, glow: .6 }]] : [], hoses: a => a.wall ? [a.d * 41.5] : [], bins: a => a.wall ? [-7.4, 20] : [], signs: a => a.wall ? [[-28, sud, nord], [27, sud, nord]] : [], screens: a => a.wall ? [] : [-16, 18], signAt: 1.7 });
  for (const a of st.sides) {
    if (a.wall) { for (const [z0, z1] of ledges) for (const [p, q] of st.left(a, z0, z1, a.mod)) st.sits(a, p, q, a.W - .3, .46, 1); continue; }
    st.band(R, a, { at: [a.W - .16, 2.76], h: .36, strip: .18, thick: .12, z0: -st.half + 5, z1: st.half - 5 });
    for (const z of [-31, -9, 10, 31]) st.sits(a, z - 1.2, z + 1.2, a.W - .25, .46, .8);
  }
  R.solid(s => { for (const z of [-31, -9, 10, 31]) { s.box(-.55, .3, z - 1.35, .55, .47, z + 1.35, ledge); s.box(-.4, 0, z - .45, .4, .3, z + .45, ledge, 'yY'); } }); for (const z of [-31, -9, 10, 31]) solid(st, -.55, z - 1.35, .55, z + 1.35, .47);
  vendor(R, st, 0, -21); vendor(R, st, 0, 21.5, -1); await close(st);
}
