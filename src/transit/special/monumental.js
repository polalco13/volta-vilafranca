// Monumental, L2: two platforms that never meet, each in a tunnel of its own: a smooth cream vault of metal over the platform that folds down at the rim and hides its lamps there, slabs of pale limestone and one bench along the whole wall; the wall across the track is purple as high as one reaches and grey above.
import { gallery, early, close } from './clones/l2.js'; import { vestibule } from './clones/vestibule.js'; import { doors, finish, LETTERS } from './clones/hall.js'; import { bound } from './clones/l3.js';

/** One hall for both platforms, black above and pale stone round about: stairs come up into its two arms, between them stands a wall that says which arm leads where. */
export async function halls(K, S) {
  const mat = (...a) => finish(S, ...a), stone = mat('stone', '#b7afa1', { size: [60, 34], joint: '#4d473d', gap: .5, bond: true, gloss: .5 }), raw = mat('concrete', '#7d776b', { size: [0, 0] }), beam = mat('concrete', '#37342f', { size: [0, 0] }), dark = mat('paint', '#111112', { gloss: .2 }), floor = mat('terrazzo', '#5f5f5d', { size: [60, 60], joint: '#474745', gap: .2, gloss: 1.35 }), D = doors(S), y = D['E.21502'].top - 6;
  await vestibule(K, S, { e: 1, y, h: 3.3, wall: [[0, 9, stone]], floor, roof: dark, rects: [[-10, -13, 17, 0], [-17, 0, 17, 11], [-17, 11, -5, 26], [5, 11, 17, 26]].flatMap(r => r[1] === -13 ? [[-10, -13, 13.4, 0], [13.4, -13, 17, -11], [13.4, -5.6, 17, 0]] : [r]),
    ring: [[-10, -13], [17, -13], [17, -11], [13.4, -11], [13.4, -5.6], [17, -5.6], [17, 26], [5, 26], [5, 11], [-5, 11], [-5, 26], [-17, 26], [-17, 0], [-10, 0]], tubes: [...[-4.4, -1.4, 1.7, 5].map(x => [x, -12.6, x, 10.6, 1.0, .42]), [-8.6, -12.6, -8.6, 25.4, 1.0, .42], [8.6, -12.6, 8.6, 25.4, 1.0, .42], [-14.4, .5, -14.4, 25.4, 1.0, .42], [14.4, -5, 14.4, 25.4, 1.0, .42]],
    wells: [{ strip: 0, max: 5.7, esc: true, inn: [[-9.4, 23.5], [-9.4, 11], [0, 6]] }, { strip: 1, max: 5.7, esc: true, inn: [[9.4, 23.5], [9.4, 12]] }], gates: { x: 5.2, t: 0, out: 'in', n: 7, lo: 8.6, hi: 12 },
    streets: [{ id: 'E.21501', to: [15.5, -13], inn: [[9, -4], [12, -11.9]], straight: true, max: 3.1 }, { id: 'E.21502', to: [-7.4, -13], inn: [[-4, -6]], straight: true, max: 3.1 }, { id: 'E.1021501', to: [13.4, -8.3] }], look: { wall: [[0, 9, stone]], floor, roof: dark, step: '#8f8c86' }, spots: [[0, 7], [-8, 5], [2, -6], [9, -8]],
    dress(v) {
      const { sheet } = S, black = mat('panel', '#22282b', { joint: '#0c0d0e', size: [110, 330], gloss: .95 }), left = bound(K, S, 1), right = bound(K, S, -1);
      v.beams(beam, { every: 3.05, w: .5, h: .38, along: true }).column(4.4, 5.2, .56, raw).sos(1.35, -.7, 'in').block(9.6, -5.2, 13.4, -1.2, black).sells(4.4, -13, 'out', 4).picture(LETTERS.plan(sheet, 0), -.6, -13, 'out', { w: 1.5, h: 1.2, y: .9, glow: .15 }).picture(LETTERS.plan(sheet, 1), -2.4, -13, 'out', { w: 1.5, h: 1.2, y: .9, glow: .15 });
      v.toward(-3.2, 11, 'in', left, -1).door(0, 11, 'in', { color: '#9aa2a6' }).toward(3, 11, 'in', right, 1).thing('drinks', 5.6, 12.4, 'in').led(.4, 9.4, 'in', ['Benvinguts al metro', 'Línia 2']).thing('bin', -4.6, 11, 'in').thing('advert', -17, 5, 'right', 1).thing('advert', 17, 6, 'left', 3).thing('advert', -17, 14, 'right', 4);
      v.sign('Marina', -1, 11, -8.2, 'out').sign('Marina', 1, -5, -8.2, 'out').strip([[5.2, -10.4], [5.2, -1.4]]).strip([[-7.4, -12.8], [-7.4, -10.4], [15.4, -10.4]]).strip([[5.2, 1.4], [5.2, 2.6], [1.8, 2.6], [1.8, 9.6], [-9.4, 9.6]]).strip([[1.8, 9.6], [9.4, 9.6]]).strip([[-9.4, 9.6], [-9.4, 24.4], [-14, 24.4]]).strip([[9.4, 9.6], [9.4, 24.4], [14, 24.4]]); } });
}

export async function stage(K, S, P, cut) {
  const { half } = P, { mat, lime, mirror } = early(S), purple = mat('concrete', '#43103f', { size: [500, 250] }), grey = mat('concrete', '#4a4842', { size: [500, 250] });
  const { st } = gallery(K, S, P, cut, { street: 'Marina', across: [[-1.34, 2.3, purple], [2.3, 4.12, grey]],
    wall: (s, a, L, st) => { for (const [p, q] of L) for (const [m, n, steel] of [[p, Math.min(q, 27)], [Math.max(p, 27), q, 1]]) if (n > m) st.skin(s, a, steel ? [[a.W + .05, 0], [a.W - .03, 2.32]] : [[a.W, 0], [a.W, 2.32]], m, n, steel ? mirror : lime); },
    info: a => ({ z: a.d * 4, l: 3.2, deep: .5, top: 2.75, color: '#d9d8d2' }), benches: a => { const c = a.d * 4; return [[-half + 1, c - 1.8], [c + 1.8, half - 1]].flatMap(([p, q]) => { const n = Math.ceil((q - p) / 9); return Array.from({ length: n }, (_, i) => [p + (q - p) * i / n + .01, p + (q - p) * (i + 1) / n - .01]); }); } });
  for (const a of st.sides) st.hose(a.R, a, a.d * -20, { y: 1.1 }); await close(st);
}
