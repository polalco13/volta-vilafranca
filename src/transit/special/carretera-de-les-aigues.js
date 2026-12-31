import { ropeway, moved, lift, ladder, rubble, FGC } from './vallvidrera-inferior.js';
import { finish, rail } from './clones/hall.js';
import { mesh, bin } from './fgc.js';
import { SANS, hang } from '../kit/signs.js';

const WALL = 1.44 + 2.6, GATE = [2.2, 4.1], HOUSE = -5.7, ROOF = { z0: -6, z1: 2.1, x0: .75, x1: 4.75, low: 2.7, high: 2.95 }, STREET = 7.6;

const name = S => S.sheet.put('fv-aigues', 330, 220, (g, w, h) => { g.clearRect(0, 0, w, h); const k = (a, b, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(w / 2, h / 2 - b); g.lineTo(w / 2 + a, h / 2); g.lineTo(w / 2, h / 2 + b); g.lineTo(w / 2 - a, h / 2); g.fill(); }; k(163, 108, '#8e1f26'); k(92, 60, '#efede6'); g.fillStyle = '#24366f'; g.fillRect(26, 84, w - 52, 50); g.font = `500 32px ${SANS}`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Ctra. de les aigües', w / 2, 110, 268); });
const wires = S => S.sheet.put('fv-wires', 200, 200, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = '#7f8a85'; g.lineWidth = 2.3; for (let i = -10; i < 21; i++) { g.beginPath(); g.moveTo(i * 20, 0); g.lineTo(i * 20 + w, w); g.moveTo(i * 20, w); g.lineTo(i * 20 + w, 0); g.stroke(); } });
const sign = S => S.sheet.put('fv-i', 100, 100, (g, w) => { g.fillStyle = '#c8361d'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(50, 50, 36, 0, 7); g.stroke(); g.font = `800 54px ${SANS}`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('i', 50, 53); });

/** The game has no road through this wood that reaches the gate, so a lift goes down to it. */
export async function halls(K, S) {
  const P = S.parts[0], z = (GATE[0] + GATE[1]) / 2, raw = finish(S, 'concrete', '#8b857a', { size: [240, 0] }); P.holes.push({ side: 1, z0: GATE[0], z1: GATE[1] });
  const d = moved(S, STREET, z, 'osm.halt'); lift(S, d, [[d.lx, d.lz], [WALL, z]], 'e0', { wall: [[0, 9, raw]], floor: raw, roof: finish(S, 'paint', '#596a76', { gloss: .3 }), y: P.y }, { w: .95 }); S.floors.link(P.zone, 'e0'); S.floors.in(null);
}

export const stage = (K, S, P, cut) => {
  const mat = (kind, color, q) => finish(S, kind, color, q), ochre = mat('concrete', '#c9ab6c', { size: [0, 0] }), block = S.finishes.add({ kind: 'brick', color: '#a39783', joint: '#7d7466', size: [40, 20], gap: 1.2, gloss: .05, bond: true }), raw = mat('concrete', '#98928a', { size: [0, 0] }), blue = mat('paint', '#4d5f6d', { gloss: .4 }), sheet = S.finishes.add({ kind: 'ribs', color: '#8f999d', size: [16, 16], gloss: .4 }), steel = mat('metal', '#a9acab', { gloss: .7 }), grey = mat('paint', '#a5a59c', { gloss: .3 }), slate = mat('paint', '#3c444a', { gloss: .35 }), green = mat('paint', '#24533f', { gloss: .35 }), sos = mat('paint', '#2f8f35', { gloss: .5 }), lamp = mat('glow', '#fff6e2', { glow: 5 }), left = { rim: -1.44, d: -1, W: 1.5 };
  return ropeway(K, S, P, cut, { board: [2.5, 2.25, 1.75], head: 0, track: false, h: 3, z: [-13, 13], field: { kind: 'concrete', color: '#98928a', size: [0, 0] }, guide: null, tubes: [[3.7, 2.62, -1.9, -.5, .7, .3]], amb: [.03, .031, .033], room: [[.2, .22, .25], [.16, .15, .13], [.09, .09, .08]], day: { x: 0, y: 13, z: 0, w: 40, l: 46 },
    walls: (s, st) => {
      const { half } = st, box = (x0, x1, y0, y1, z0, z1, f, skip) => s.box(x0, y0, z0, x1, y1, z1, f, skip);
      s.wall([WALL, HOUSE], [WALL, .9], -.1, 3.0, ochre); s.wall([1.9, HOUSE], [WALL, HOUSE], -.1, 3.1, ochre); box(WALL, WALL + .3, -2.6, 2.75, .6, .9, ochre, 'y'); s.wall([WALL + .3, .9], [WALL, .9], -.1, 2.75, ochre); s.wall([1.9, -half], [1.9, HOUSE], -2.4, .0, raw);
      for (const [a, b] of [[.9, GATE[0]], [GATE[1], half + 5]]) { box(WALL, WALL + .22, -2.6, .95, a, b, block, 'y'); box(WALL - .03, WALL + .25, .95, 1.02, a, b, raw); }
      s.floor(1.5, HOUSE, WALL, -half, 0, raw); s.floor(1.5, half, WALL, half + 5, 0, raw); box(1.44, 1.7, -2.4, .34, half, half + 5, block, 'y'); box(1.44, 1.72, -2.4, .0, HOUSE, -half, raw, 'y'); s.wall([WALL, half + 5], [1.44, half + 5], -2.4, 0, raw);
      for (let i = 0; i < 5; i++) box(2.6, 3.85, 0, .17 * (i + 1), HOUSE, -half + .35 - .27 * i, raw, 'yz'); box(2.72, 3.6, .85, 2.85, HOUSE, HOUSE + .04, slate, 'z'); box(1.75, 2.45, 0, .82, HOUSE + .1, -half + .1, raw, 'y');
      const roof = z => ROOF.high + (ROOF.low - ROOF.high) * (z - ROOF.z0) / (ROOF.z1 - ROOF.z0), [a, b] = [roof(ROOF.z0), roof(ROOF.z1)]; s.quad([ROOF.x0, a, ROOF.z0], [ROOF.x1, a, ROOF.z0], [ROOF.x1, b, ROOF.z1], [ROOF.x0, b, ROOF.z1], sheet); s.quad([ROOF.x0, b + .2, ROOF.z1], [ROOF.x1, b + .2, ROOF.z1], [ROOF.x1, a + .2, ROOF.z0], [ROOF.x0, a + .2, ROOF.z0], blue); s.wall([ROOF.x1, ROOF.z1], [ROOF.x0, ROOF.z1], b - .02, b + .22, blue); s.wall([ROOF.x0, ROOF.z1], [ROOF.x1, ROOF.z1], b, b + .2, blue); for (const x of [ROOF.x0, ROOF.x1]) for (const e of [0, 1]) { const p = [[x, a - .02, ROOF.z0], [x, b - .02, ROOF.z1], [x, b + .22, ROOF.z1], [x, a + .22, ROOF.z0]]; s.quad(...(e ? p : p.reverse()), blue); }
      for (const z of [-4.2, -1.1, 1.75]) box(ROOF.x0, ROOF.x1, roof(z) - .14, roof(z), z - .04, z + .04, blue); for (const [x, z] of [[1.95, 1.75], [1.95, -.45], [3.95, 1.75]]) s.rod([x, 0, z], [x, roof(z) - .1, z], .052, blue, 12);
      box(3.55, 3.63, 2.52, 2.6, -1.95, -.45, grey); box(3.62, 3.66, 2.55, 2.58, -1.9, -.5, lamp);
      for (const [z, w, y0, y1, f, d] of [[-3.5, .62, .75, 1.62, grey, .28], [-3.55, .7, 1.72, 2.35, grey, .24], [-2.75, .5, .85, 1.5, mat('paint', '#8e1d24', { gloss: .4 }), .26]]) box(WALL - d, WALL, y0, y1, z - w / 2, z + w / 2, f, 'X');
      for (const [z0, z1] of [[-2.1, -1.0], [-.9, .2]]) box(WALL - .07, WALL, .95, 1.98, z0, z1, slate, 'X'); s.box(2.95, 0, 1.2, 3.25, 1.5, 1.42, slate, 'y'); s.box(3.28, 0, .92, 3.62, 1.85, 1.1, sos, 'y');
      ladder(s, S, -1.98, 12, -12, -1.35, .02); for (const [x, r] of [[1.72, .03], [2, .03], [WALL - .05, .035]]) s.rod([x, 0, half + .05], [x, 2.05, half + .05], r, steel, 8);
      for (const [z0, z1] of [[HOUSE, -3.65], [-1.05, 1.62], [4.15, half + 5]]) for (let z = z0; z <= z1 + .01; z += (z1 - z0) / Math.max(1, Math.round((z1 - z0) / 1.6))) s.rod([1.56, 0, z], [1.56, 2.05, z], .028, green, 8); for (const [z0, z1] of [[HOUSE, -3.65], [-1.05, 1.62], [4.15, half + 5]]) for (const y of [1.0, 2.03]) s.rod([1.56, y, z0], [1.56, y, z1], .02, green, 6); for (let z = GATE[1] + .1; z < half + 5; z += 1.5) s.rod([WALL + .1, 1, z], [WALL + .1, 2.4, z], .028, steel, 8);
    },
    more: (st, R) => { const { half } = st, r = wires(S), m = name(S);
      rubble(st, R, left, 1.2, [-13, 13], [-1.95, 1.9]); R.solid(s => { st.skin(s, left, [[1.2, 1.9], [1.62, 1.96], [1.62, 1.5]], -13, 13, raw, { flat: true }); });
      const net = (s, x, z0, z1, y0, y1) => { for (let z = z0; z < z1 - .02; z += 1) { const e = Math.min(z1, z + 1), f = r[0] + (r[2] - r[0]) * (e - z), t = r[1] + (r[3] - r[1]) * Math.min(1, y1 - y0), uv = [[r[0], r[1]], [f, r[1]], [f, t], [r[0], t]]; for (let y = y0; y < y1 - .02; y += 1) { const h = Math.min(y1, y + 1); s.quad([x, y, z], [x, y, e], [x, h, e], [x, h, z], 0, { k: .02, uv }); s.quad([x, y, e], [x, y, z], [x, h, z], [x, h, e], 0, { k: .02, uv }); } } };
      R.pic(s => { for (const [z0, z1] of [[HOUSE, -3.65], [-1.05, 1.62], [4.15, half + 5]]) net(s, 1.56, z0, z1, .05, 2.02); net(s, WALL + .1, GATE[1] + .1, half + 5, 1.02, 2.4); hang(s, m, WALL - .03, 1.78, -4.55, 1.2, .8, -Math.PI / 2, .03); for (const c of [-1.55, -.35]) hang(s, FGC.info(S), WALL - .075, .99, c, 1.02, .95, -Math.PI / 2, .1); hang(s, sign(S), 3.72, 2.02, .62, .42, .42, 0, .15); hang(s, sign(S), 3.72, 2.02, .6, .42, .42, Math.PI, .15); hang(s, FGC.help(S), 3.45, .1, 1.105, .3, 1.7, 0, .12); });
      R.solid(s => { mesh(s, { S, P, f: S.finishes, d: 1, W: WALL, y: P.y, steel }, -.55, 2, .72); bin(s, { f: S.finishes, W: WALL, d: 1, y: P.y }, 1.62, .32); rail(s, [[1.56, 0, half + 5], [WALL, 0, half + 5]], steel, { every: 1.2 }); });
    },
  });
};
