// Maria Cristina (1975): the sister of Palau Reial in brown and cream. Ribbed panels change colour in broad blocks and the floor repeats them.
import { twin, central, close, walls, steps, bench, free, finish, stuff, LETTERS, thing, signs } from './clones/l3.js';
const CREAM = ['terrazzo', '#c2b18a', { size: [40, 40], joint: '#9c8b66', gap: .2, gloss: 1.05 }], BROWN = ['terrazzo', '#4b3a2e', { size: [40, 40], joint: '#2f2420', gap: .2, gloss: 1.05 }];
const DARK = 3, PALE = 2.4;

export async function halls(K, S) {
  const mat = (...a) => finish(S, ...a), brick = mat('tile', '#cfc19b', { size: [20, 7], joint: '#8b7f60', gap: .4, gloss: .6, bond: true }), floor = mat('terrazzo', '#a79a80', { size: [60, 60], joint: '#8b7f67', gap: .15, gloss: 1.1 }), black = stuff(S, 'black');
  await central(K, S, { at: -10.2, y: 5.6, out: 1, gates: 8, look: { wall: [[0, 9, brick]], floor, roof: black, step: '#bfb18c', riser: '#8f8267' }, down: { wall: [[0, 9, brick]], floor, lobby: mat(...CREAM), roof: black, step: '#bfb18c', riser: '#8f8267' },
    meet: { box: [-23.4, -8.4, -18.6, 9.3], from: { 'E.31602': [-23.4, 7.4], 'E.31604': [-23.4, -6.5] }, out: [-18.6, .4], to: ['left', 10.6] },
    streets: [{ id: 'E.31603', via: [[30.4, -2.2], [30.4, 5.6], [2.6, 5.6]], to: ['far', 4.5] }, { id: 'E.1031603', via: [[21.5, -3.6], [21.5, .4]], to: ['right', 10.6], r: 1.4 }, { id: 'E.31602', drop: 2.2, flat: 3.4, on: 1.8 }, { id: 'E.31604', drop: 2.2, flat: 3.4, on: 1.8 }],
    dress(hall, { gx, g0, end, U, cx, Z }) {
      const dark = hall.mat('paint', '#1b1b1c', { gloss: .3 }), foot = hall.mat('stone', '#5a4638', { size: [100, 20], joint: '#3a2d24', gloss: .4 }), z0 = Z(-g0); hall.solid(s => { for (let z = z0 + .9; z < Z(end); z += 1.8) s.box(z < Z(g0) ? gx[0] : cx - U, hall.y + hall.h - .14, z - .06, z < Z(g0) ? gx[1] : cx + U, hall.y + hall.h, z + .06, dark, 'Y'); s.box(gx[0] + 3.35, hall.y, z0, gx[1] - 3.35, hall.y + .12, z0 + .03, foot, 'yz'); });
      hall.put(S.sheet.put('wide-ad', 900, 330, (g, w, h) => { g.fillStyle = '#b01a20'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { g.fillStyle = ['#e9b14c', '#f1d08a', '#d8742c', '#f4e2bd', '#8f1217'][i]; g.beginPath(); g.arc(120 + i * 165, 150 + (i % 2) * 36, 46 - i * 3, 0, 7); g.fill(); } g.fillStyle = '#f8efe0'; for (let i = 0; i < 9; i++) g.fillRect(70 + i * 88, 262, 54, 10); }), cx - 2.4, .5, z0, 5.2, 1.9, 0, .25, '#17181a').put(signs.art(S.sheet, 3), cx + 2.2, .45, z0, 1.2, 1.75, 0, .5, '#17181a'); thing(hall, 'plan', cx + 4.6, z0, 0);
      hall.guide([[cx, Z(g0 + 1.4)], [cx, Z(end - 1.8)], [cx + 4.5, Z(end - 1.8)], [cx + 4.5, Z(end - .2)]], .6).guide([[cx, Z(g0 + 4)], [cx - U + .3, Z(g0 + 4)]], .6); hall.machines(cx - U, Z(g0 + 1.9), Math.PI / 2, 4); thing(hall, 'office', cx + U, Z(g0 + 2.3), -Math.PI / 2); thing(hall, 'info', cx + U, Z(g0 + 4.4), -Math.PI / 2); thing(hall, 'bin', cx - 1, Z(end), Math.PI); thing(hall, 'advert', cx + .8, Z(end), Math.PI, 2); thing(hall, 'drinks', cx - 3.2, Z(end), Math.PI);
    } });
}
export async function stage(K, S, P, cut) {
  const mat = (...a) => finish(S, ...a), { half } = P, cream = mat(...CREAM), brown = mat(...BROWN), pale = mat('chevron', '#94866d', { size: [9.6, 125], gap: 24, gloss: .25 }), dark = mat('chevron', '#4d4338', { size: [9.6, 125], gap: 24, gloss: .25 }), jamb = stuff(S, 'jamb'), plate = mat('tactile', '#33363a', { size: [2.4, 2.4], gloss: .3 }), out = d => LETTERS.out(S.sheet, 'Gran Via Carles III', d);
  const st = twin(K, S, P, cut, { floor: cream, portal: stuff(S, 'cream'), deck: { field: cream, edge: stuff(S, 'rim'), w: .34, lines: [[.24, .03], [.33, .03]], guide: [1.55, 1.98], strip: stuff(S, 'guide') },
    fields: a => { const L = [], w = half * 2 / Math.round(half * 2 / (DARK + PALE)), z1 = a.d > 0 ? -half + 1.6 : half - 8.6; for (let z = -half + 1.4; z < half - .2; z += w) L.push([z, Math.min(half, z + DARK), .5, a.W - .62, brown]); L.push([z1, z1 + 7, .36, 1.42, plate]); return L; },
    wall: (s, a, L, st) => walls(s, st, a, L, jamb, (z0, z1) => steps(st, z0, z1, 2.5, (p, q, i) => st.skin(s, a, [[a.W, 0], [a.W, 2.32]], p, q, (i + (a.d > 0 ? 0 : 1)) % 2 ? pale : dark))),
    info: a => ({ z: a.d > 0 ? -13 : -6, l: 3.4, deep: .5, top: 2.6, color: '#b3b4b0' }), hoses: () => [-37, 14.5], bins: () => [-19.5, 24.5], posters: a => [[-34.6, 1], [-32.8, 4], [16.6, 0], [18.4, 3]].map(([z, i]) => [z, i, { w: 1.2, h: 1.74, glow: .65, deep: .24 }]), signs: a => [[-34, out(1), out(-1)], [-14, out(1), out(-1)], [14, out(-1), out(1)], [33, out(-1), out(1)]], screens: () => [-20, 22] });
  for (const a of st.sides) for (const [z0, z1] of [[-45, -38.5], [-3, 1.5], [26, 32], [36, 42.5]]) if (free(cut, a, z0, z1)) bench(st, a.R, a, z0, z1);
  await close(st);
}
