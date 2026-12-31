// Vallcarca (1985): walls of broken brown marble, a sloping roof of ribbed sheet over each platform and black above the tracks; the corner where the stairs arrive is clad in polished steel.
import { nave, canopy, central, close, bench, free, finish, stuff, LETTERS, thing, signs } from './clones/l3.js';
import { STEEL } from '../kit/surface.js';
const STONE = ['terrazzo', '#6d5942', { size: [60, 90], joint: '#4c3a26', gap: .15, chip: 11, gloss: .85 }], DARK = ['stone', '#3c4147', { size: [60, 60], joint: '#2a2e33', gap: .15, gloss: 1.3 }];

export async function halls(K, S) {
  const mat = (...a) => finish(S, ...a), stone = mat(...STONE), floor = mat('stone', '#2a2929', { size: [60, 60], joint: '#1d1c1c', gap: .15, gloss: 1.35 }), cream = mat('paint', '#bfb79f', { gloss: .3 }), slats = mat('slats', '#857b69', { size: [14, 6], gloss: .45 });
  await central(K, S, { at: 34.8, y: 4.6, h: 2.95, out: 1, gates: 7, deep: 12, flights: [-1], look: { wall: [[0, 9, stone]], floor, roof: cream, step: '#8d8577', riser: '#4d463f' }, down: { wall: [[0, 9, stone]], floor: mat(...DARK), roof: stuff(S, 'black'), step: '#8d8577', riser: '#4d463f' },
    streets: [{ id: 'E.33101', drop: 6, flat: 3.4, on: 1.8, to: ['left', 10.6] }, { id: 'E.33102', via: [[-14.6, 13.6], [-14.6, 39]], to: ['left', 4.2] }, { id: 'E.33103', via: [[2.75, 54.4]], to: ['far', 4.5] }, { id: 'E.1033101', via: [[-20.8, 42.2]], to: ['left', 7.4] }],
    dress(hall, { gx, g0, end, U, cx, Z }) {
      const y = hall.y, a = Z(-g0) + .02, b = Z(end) - .02; hall.solid(s => { s.ceil(gx[0] + .02, a, gx[1] - .02, Z(g0), y + hall.h - .03, slats); s.ceil(cx - U + .02, Z(g0), cx + U - .02, b, y + hall.h - .03, slats); });
      hall.guide([[cx, Z(g0 + 1.4)], [cx, Z(g0 + 4.2)], [cx - U + .3, Z(g0 + 4.2)]], .6).guide([[cx, Z(g0 + 4.2)], [cx + 4.5, Z(g0 + 4.2)], [cx + 4.5, Z(end) - .3]], .6); hall.machines(cx + U, Z(g0 + 5.6), -Math.PI / 2, 4); thing(hall, 'office', cx + U, Z(g0 + 7.6), -Math.PI / 2); thing(hall, 'drinks', cx + U, Z(g0 + 10.4), -Math.PI / 2); thing(hall, 'info', cx - 3.4, Z(end), Math.PI); for (const [i, x] of [-5.4, -.6].entries()) thing(hall, 'advert', cx + x, Z(end), Math.PI, i + 2);
      for (const [i, x] of [-4.2, -2.2, 2.2, 4.2].entries()) thing(hall, 'advert', cx + x, Z(-g0), 0, i); thing(hall, 'plan', cx, Z(-g0), 0);
    } });
}
export async function stage(K, S, P, cut) {
  const mat = (...a) => finish(S, ...a), { half } = P, stone = mat(...STONE), dark = mat(...DARK), sheet = mat('panel', '#8f8c82', { size: [600, 7.5], joint: '#2f2e2b', gap: 1.6, gloss: .3 }), polished = S.finishes.add({ ...STEEL, size: [120, 230] }), stud = mat('tactile', '#c9b45e', { size: [5, 5], gloss: .35 }), dash = mat('plain', '#d8d6cc', { gloss: .4 }), out = d => LETTERS.out(S.sheet, 'República Argentina', d);
  const st = nave(K, S, P, cut, { h: 4.5, up: .4, bed: 'slab', bedColor: '#3a332d', ends: stone, floor: dark, portal: polished, mirror: [[.05, .049, .045], [.14, .11, .08], [.03, .03, .03]], deck: { field: dark, edge: stuff(S, 'rim'), w: .5, lines: [[.3, .03], [.4, .03]], guide: [1.9, 2.36], strip: stuff(S, 'pale') },
    fields: a => [[-half, half, .56, .86, stud], [-half, half, .67, .75, dash]], wall: (s, a, L, st) => { for (const [z0, z1] of L) { const c = cut.find(c => c.side === a.d && Math.abs(c.z0 - z1) < .05), w = c ? 1.6 : 0; st.skin(s, a, [[a.W, 0], [a.W, 2.32]], z0, z1 - w, stone); if (w) st.skin(s, a, [[a.W - .02, 0], [a.W - .02, 2.32]], z1 - w, z1, polished); } },
    info: a => ({ z: a.d > 0 ? 6 : 9, l: 3.8, deep: .5, top: 2.7, color: '#d3d2cc' }), hoses: a => [a.d > 0 ? -12 : -15], bins: a => [a.d > 0 ? 1.5 : 4.2, -30], posters: a => a.d > 0 ? [[-26, 1, { w: 1.2, h: 1.74, glow: .7, deep: .24 }]] : [[-24, 4, { w: 1.2, h: 1.74, glow: .7, deep: .24 }]], signs: () => [[-26, out(0), out(1)], [11, out(-1), out(1)]], screens: () => [14.5, -14] });
  canopy(st, sheet); for (const a of st.sides) { a.R.solid(s => { for (const c of cut.filter(c => c.side === a.d)) { st.skin(s, a, [[a.W - .05, 2.42], [a.W - 1.55, 3.24]], c.z0 - 1.5, c.z1 + .1, polished); st.skin(s, a, [[a.W - 1.55, 3.24], [a.W - 1.56, 3.5]], c.z0 - 1.5, c.z1 + .1, st.dark); } }); for (const [z0, z1] of [[-43, -33.5], [-23, -16], [-9.5, -1], [27, 34], [36.5, 44]]) if (free(cut, a, z0, z1) && !a.mod.some(m => m[0] < z1 && m[1] > z0)) bench(st, a.R, a, z0, z1); }
  await close(st);
}
