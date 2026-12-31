// Bellvitge, L1, as it stands since 2012 (photographs of 2016 to 2024, hall of November 2020): the station of colours. From the end towards the hospital to the end towards Avinguda Carrilet both walls pass from blue through green and yellow to red, in steps like pixels, and the slats over each platform take the colour of the wall.
import { nave, close, halls as beyond, dice, LETTERS } from './clones/l1.js'; import { finish, tidy } from './clones/hall.js'; import { housed, ART } from './clones/l1-halls.js';

const HUES = ['#a3161f', '#c4281d', '#de5419', '#e8861c', '#e9ab1d', '#dcb81f', '#8fb51f', '#4f9a2b', '#17713b', '#12583f', '#1f4a78'];
const BOARD = .8, ROWS = [0, .78, 1.56, 2.34], FLOOR = { kind: 'terrazzo', color: '#a3a7a9', joint: '#83878a', size: [120, 60], gap: .12, gloss: 1.25 };
/** The colour at a place of the wall: t runs 0..1 from the red end to the blue one, r shakes it so that neighbours mix. */
const hue = (t, r = .5) => Math.max(0, Math.min(HUES.length - 1, Math.floor(t * HUES.length + (r - .5) * .8)));

export function facts(f) {
  tidy(f, { ceiling: { kind: 'panel', color: '#1f2021', joint: '#0b0b0c', gloss: .3, size: [14, 400] }, floor: FLOOR });
  f.halls.forEach((h, i) => Object.assign(h, { gates: 6, gateAt: .5, open: true, beam: false, light: { amb: [.06, .06, .06], room: [[.03, .03, .03], [.22, .22, .2], [.07, .07, .07]] }, wall: [{ from: 0, to: 3, kind: 'panel', color: '#a39a8f', joint: '#6f675d', gloss: .4, size: [120, 240] }] }));
}
/** Behind the gates the wall is orange and yellow, as on the platforms; before them it is grey stone. */
export const dress = housed({ '*': { beam: true, post: -.12, more: (k, { X, ports, x0, x1, y, hh, gz }, fin) => { const tones = HUES.slice(3, 6).map(color => fin({ kind: 'panel', color, joint: '#0f1113', gloss: .8, size: [93, 78] })); let a = x0, i = 0; for (const [m, w] of [...X.map((x, j) => [x, ports[j].w]).sort((p, q) => p[0] - q[0]), [x1, 0]]) { if (m - w - a > .1) k.box(a, y, -.03, m - w, y + hh, 0, tones[i++ % 3], 'Zy'); a = m + w; } for (const x of [x0, x1]) k.box(x === x0 ? x : x - .03, y, gz + .3, x === x0 ? x + .03 : x, y + hh, 0, tones[1], 'y'); } } });
export const halls = (K, S, below) => beyond(K, S, below);

export async function stage(K, S, P, cut) {
  const mat = o => finish(S, o.kind, o.color, o), { half } = P, wall = HUES.map(color => S.finishes.add({ kind: 'panel', color, joint: '#101112', size: [900, 900], gap: 0, gloss: .85 })), joint = mat({ kind: 'paint', color: '#17181a', gloss: .3 }), stone = mat({ kind: 'granite', color: '#8b8d8c', joint: '#6f7170', size: [300, 90], gap: .1, gloss: .5 }), lamp = mat({ kind: 'glow', color: '#fffdf6', glow: 6.5 }), tray = mat({ kind: 'paint', color: '#8f9192', gloss: .4 }), nord = LETTERS.out(S.sheet, 'Travessia Industrial', 1), sud = LETTERS.out(S.sheet, 'Av. Gran Via', -1);
  const t = z => (z + half) / (2 * half), columns = Math.round(2 * half / BOARD), w = 2 * half / columns, seats = [-37, -25, -12, 9, 21, 33];
  const { st, R } = nave(K, S, P, cut, {
    h: 4.5, at: 2.36, wire: 3.6, beams: 4.6, bed: 'slab', bedColor: '#3a3632', amb: [.036, .036, .036], mirror: [[.03, .03, .03], [.2, .19, .15], [.02, .02, .02]],
    lamps: () => [[-.42, 2.98, -1.6, .05, { color: '#3b3c3d' }], [.7, 3.02, -2.9, .14, { bare: true }], [1.7, 2.9, .5, .4, { bare: true }]],
    roof: (s, st, sides, x0, x1) => { s.ceil(x0, -half, x1, half, st.H, st.black); for (const a of sides) for (let z = -half + .2; z < half; z += .3) { const [p, q] = [st.X(a, .12), st.X(a, a.W - .2)].sort((m, n) => m - n); s.box(p, 3.2, z, q, 3.32, z + .05, wall[hue(t(z))]); } },
    deck: { field: mat(FLOOR), edge: mat({ kind: 'stone', color: '#cfc9b9', joint: '#9a9484', size: [75, 98], gap: .25, gloss: .6 }), w: .98, lines: [[.36, .035], [.5, .035], [.9, .03]], guide: [2.1, 2.62], strip: mat({ kind: 'tile', color: '#cdc5b1', joint: '#5a554a', size: [40, 11], gap: .9, gloss: .55 }) },
    wall: (s, a, L, st) => {
      for (const [p, q] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.36]], p, q, joint);
      const r = dice(a.d + 21); for (let i = 0; i < columns; i++) for (let j = 0; j < 3; j++) { const k = r(), z0 = -half + i * w; for (const [p, q] of st.left(a, z0 + .006, z0 + w - .006, a.mod)) st.skin(s, a, [[a.W - .02, ROWS[j] + .006], [a.W - .02, ROWS[j + 1] - .006]], p, q, wall[hue(t(z0 + w / 2), k)]); }
      for (const z of seats) for (const [p, q] of st.left(a, z - 1.5, z + 1.5, a.mod)) { st.box(s, a, a.W - .62, a.W - .1, .38, .47, p, q, stone); st.box(s, a, a.W - .5, a.W - .22, 0, .38, z - .5, z + .5, stone, 'yY'); }
    },
    band: { h: .36, strip: .2, lean: .1, out: .14 }, ends: joint, info: a => ({ z: a.d * 2, l: 3.4, deep: .3, top: 2.62, color: '#e3e3de' }), hoses: a => [a.d * -18, a.d * 28], bins: () => [-30, 15], signs: () => [[-28, sud, nord], [27, sud, nord]], screens: () => [-15, 12], signAt: 2.3 });
  for (const a of st.sides) for (const z of seats) for (const [p, q] of st.left(a, z - 1.5, z + 1.5, a.mod)) st.sits(a, p, q, a.W - .36, .47, .8);
  R.solid(s => { for (const a of st.sides) { const x = st.X(a, .7); s.box(x - .2, 3.04, -half + .3, x + .2, 3.1, half - .3, tray); for (let z = -half + .4; z < half - 1; z += 1.3) s.box(x - .16, 3.0, z, x + .16, 3.04, z + 1.18, lamp, 'Y'); }
    for (const [e, k] of [[-1, 1], [1, 10]]) for (const a of st.sides) st.end(s, a, e, wall[k], { y0: 0, y1: 2.9, z: e * (half - .02) }); });
  await close(st, { inset: .03 });
}
