import { front } from '../passeig/frame.js';
import { cutout, letters } from '../passeig/letters.js';
import { dimmed } from '../passeig/room.js';
import { shop } from './_shop.js';

/** The left opening of number 15, between its stone jambs. */
const SITE = front('odd', 61.5, 65.34),
  W = SITE.width,
  TOP = 4.12,
  CEILING = 3.86,
  BACK = -10.5;

export const meta = {
  id: 'barca',
  name: 'FC Barcelona Official Store',
  names: [/^fc barcelona official store/i, /^bar[cç]a store/i],
  on: 'landmark',
  at: [[...SITE.at, SITE.face]],
  width: [W, W],
  height: TOP,
  floors: 1,
  source: 'The shop in September 2024: OpenStreetMap, checked on the spot on 28 October 2023 and again on 24 May 2026. The front, the crest, the board and the first metres of the room: Commons, Passeig de Gràcia 15 portal, 6 April 2017. No photograph of the front of 2024 was found; the back of the room is inferred.',
};

const BLUE = 0x1d3f94,
  CLARET = 0xa21d3c,
  GOLD = 0xe3cf7a,
  BLACK = 0x17171a,
  KIT = [BLUE, CLARET, 0xe8c33a, 0x15161c, CLARET, BLUE, 0xf0eee8, 0x1fa3a0];

/** The outline of the crest on w by h, its point below. */
function crest(c, w, h) {
  const P = (x, y) => [x * w, y * h];
  c.beginPath();
  c.moveTo(...P(0.09, 0.05));
  c.quadraticCurveTo(...P(0.24, 0.09), ...P(0.38, 0.0));
  c.quadraticCurveTo(...P(0.5, 0.09), ...P(0.69, 0.0));
  c.quadraticCurveTo(...P(0.83, 0.09), ...P(0.98, 0.05));
  c.quadraticCurveTo(...P(0.88, 0.3), ...P(1.0, 0.49));
  c.quadraticCurveTo(...P(0.93, 0.52), ...P(0.95, 0.66));
  c.bezierCurveTo(...P(0.9, 0.88), ...P(0.68, 0.94), ...P(0.58, 0.95));
  c.lineTo(...P(0.485, 1.0));
  c.lineTo(...P(0.4, 0.95));
  c.bezierCurveTo(...P(0.28, 0.93), ...P(0.07, 0.86), ...P(0.05, 0.64));
  c.quadraticCurveTo(...P(0.06, 0.52), ...P(0.0, 0.49));
  c.quadraticCurveTo(...P(0.15, 0.3), ...P(0.09, 0.05));
  c.closePath();
}

/** The fields of the crest: cross, stripes, letters and the ball over the blue and claret. */
function fields(c, w, h) {
  const box = (hex, x, y, a, b) => {
    c.fillStyle = hex;
    c.fillRect(x * w, y * h, a * w, b * h);
  };
  c.save();
  c.translate(w * 0.06, h * 0.05);
  c.scale(0.88, 0.89);
  crest(c, w, h);
  c.clip();
  box('#f4f3ee', 0, 0, 0.5, 0.41);
  box('#cf2030', 0.23, 0, 0.12, 0.41);
  box('#cf2030', 0, 0.17, 0.5, 0.12);
  box('#f2c21c', 0.5, 0, 0.5, 0.41);
  for (let i = 0; i < 4; i++) box('#cf2030', 0.55 + i * 0.105, 0, 0.05, 0.41);
  box('#e3cf7a', 0, 0.4, 1, 0.16);
  box('#2b45a8', 0, 0.56, 1, 0.44);
  for (const x of [0.16, 0.42, 0.68]) box('#a8203c', x, 0.56, 0.13, 0.44);
  c.restore();
  c.fillStyle = '#37301c';
  c.font = `600 ${h * 0.13}px 'Helvetica Neue', Helvetica, Arial, sans-serif`;
  c.textAlign = 'center';
  c.fillText('F C B', w * 0.5, h * 0.525);
  c.fillStyle = '#e3cf7a';
  c.strokeStyle = '#5b4a1c';
  c.lineWidth = w * 0.008;
  c.beginPath();
  c.arc(w * 0.5, h * 0.71, w * 0.115, 0, 7);
  c.fill();
  c.stroke();
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3;
    c.beginPath();
    c.arc(w * (0.5 + 0.11 * Math.cos(a)), h * 0.71 + w * 0.11 * Math.sin(a), w * 0.095, a + 1.9, a + 4.1);
    c.stroke();
  }
}

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W, H: TOP }, 'barca'),
    { far, add } = s,
    { box, cyl, put, hash } = k,
    half = W / 2,
    X = v => v - 3.82,
    room = (...list) => s.room(dimmed(list, { light: 0.62, deep: 0.36, from: -0.5, to: BACK })),
    deep = -BACK - 0.5,
    zm = (BACK - 0.5) / 2;

  add('paint', box(W, 0.32, 0.22, BLACK, 0, TOP - 0.06, -0.6), box(0.07, TOP, 0.12, BLACK, -half + 0.035, TOP / 2, -0.56), box(0.07, TOP, 0.12, BLACK, half - 0.035, TOP / 2, -0.56));
  add('paint', box(W - 0.02, 0.23, 0.05, 0x1b1c20, 0, 3.27, -0.12));
  const mark = (text, from, weight = 500) => {
    if (far) return s.text(text, { x: X(from) + 0.45, y: 3.27, z: -0.085, h: 0.11, hex: '#f3f3f0', weight: 600, glow: 1 });
    const word = letters(k, text, { h: 0.105, d: 0.012, hex: 0xf4f4f1, weight, align: 0, track: 0.01, font: "'DIN Alternate', 'Avenir Next', 'Helvetica Neue', Arial, sans-serif" });
    add('glow', put(word.shapes, { at: [X(from), 3.212, -0.095] }));
    return word.width;
  };
  if (far) mark('FCBARCELONA', 2.44);
  else mark('ARCELONA', 2.44 + mark('FCB', 2.44, 800) * 0.98 + 0.012);
  mark('OFFICIAL STORE', 4.5);
  const cw = 0.92,
    ch = 0.96,
    cx = X(3.92),
    cy = 2.93;
  if (!far) {
    add('paint', put(cutout(k, c => { crest(c, cw, ch); c.fill(); }, { w: cw, h: ch, d: 0.1, hex: BLACK, px: 150 }), { at: [cx - (cw / 2) * 1.05, cy - 0.025, -0.1], scale: [1.05, 1.05, 1] }));
    add('gel', put(cutout(k, c => { crest(c, cw, ch); c.fill(); }, { w: cw, h: ch, d: 0.03, hex: GOLD, px: 200 }), { at: [cx - cw / 2, cy, 0.0] }));
  }
  s.picture(cw, ch, cx, cy + ch / 2, far ? 0 : 0.034, far ? (c, w, h) => { crest(c, w, h); c.fillStyle = '#e3cf7a'; c.fill(); fields(c, w, h); } : fields, { clear: 1, glow: 0.35, px: 420 });

  room(box(W, 0.03, deep, 0x5a4334, 0, 0.0, zm), box(W, 0.04, deep, 0x1a1719, 0, CEILING, zm), box(0.05, CEILING, deep, 0x3b2733, -half, CEILING / 2, zm), box(0.05, CEILING, deep, 0x33232e, half, CEILING / 2, zm), box(W, CEILING, 0.05, 0x2a2036, 0, CEILING / 2, BACK));
  add('glow', box(W - 0.2, 0.05, 0.05, 0xe64ae0, 0, 3.86, -0.76));
  for (let i = 0, n = far ? 4 : 18; i < n; i++) {
    const z = -0.95 - (i * 8) / n;
    add('glow', box(W - 0.35, 0.02, far ? 0.3 : 0.05, i % 2 ? 0x3548f0 : 0xf02f6a, 0, CEILING - 0.05, z));
  }
  if (!far) for (const [v, z] of [[3.4, -4.2], [4.42, -4.2], [2.7, -7.4], [5.1, -7.4]]) add('glow', box(0.025, 1.3, 0.025, 0xffb45a, X(v), 2.5, z));

  s.picture(1.5, 1.15, -half + 0.034, 1.2, -1.75, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#3a2a63');
    g.addColorStop(1, '#8b2346');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e9e6ea';
    c.font = `700 ${h * 0.17}px 'Helvetica Neue', Helvetica, Arial, sans-serif`;
    c.fillText('TICKETS', w * 0.07, h * 0.42);
    c.fillText('BUY IT HERE', w * 0.07, h * 0.66);
  }, { turn: Math.PI / 2, room: 0.3, px: 170 });

  for (const [v, seed] of [[2.8, 1], [3.86, 2], [4.86, 3]]) {
    const x = X(v),
      z = -0.72;
    add('chrome', box(0.17, 1.5, 0.3, 0x55565a, x, 0.75, z));
    s.picture(0.145, 1.2, x, 0.86, z + 0.152, (c, w, h) => {
      c.fillStyle = '#4a1638';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#e9b53a';
      c.fillRect(w * 0.12, h * (0.1 + seed * 0.01), w * 0.76, h * 0.1);
      c.fillStyle = '#b8243f';
      c.fillRect(0, h * 0.82, w, h * 0.18);
      c.fillStyle = '#c08a6a';
      c.beginPath();
      c.ellipse(w * 0.5, h * 0.42, w * 0.2, h * 0.055, 0, 0, 7);
      c.fill();
      c.fillStyle = '#2b45a8';
      c.fillRect(w * 0.2, h * 0.48, w * 0.6, h * 0.12);
      c.fillStyle = '#f0eee8';
      c.font = `700 ${w * 0.2}px 'Helvetica Neue', Arial, sans-serif`;
      c.textAlign = 'center';
      c.fillText('BARÇA', w / 2, h * 0.72);
    }, { room: 0.3, px: 200 });
  }

  const pillar = X(4.62);
  room(box(0.5, CEILING, 0.5, 0xb77f93, pillar, CEILING / 2, -2.5));
  if (!far) for (let y = 0.32; y < CEILING; y += 0.32) room(box(0.51, 0.018, 0.51, 0x6d4354, pillar, y, -2.5));

  room(box(0.95, 0.3, 1.5, 0xb9b8b4, half - 0.52, 0.16, -1.42), box(0.93, 0.03, 1.48, 0x4f8a35, half - 0.52, 0.325, -1.42));
  player(s, k, half - 0.55, 0.34, -1.35);
  room(box(0.34, 0.46, 0.03, 0x17181c, half - 0.25, 0.6, -0.78));
  s.picture(0.32, 0.44, half - 0.25, 0.6, -0.76, (c, w, h) => {
    c.fillStyle = '#17181c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e8d23a';
    c.font = `800 ${h * 0.26}px 'Helvetica Neue', Arial, sans-serif`;
    c.textAlign = 'center';
    c.fillText('BARÇA', w / 2, h * 0.45, w * 0.86);
    c.fillText('STORE', w / 2, h * 0.75, w * 0.86);
  }, { room: 0.3, px: 260 });

  for (const side of [-1, 1])
    for (let b = 0; b < (far ? 1 : 5); b++) {
      const z = far ? -6 : -3.4 - b * 1.35,
        x = side * (half - 0.2),
        long = far ? 6 : 1.22;
      room(box(0.05, 2.6, long, 0x211a24, side * (half - 0.05), 1.5, z), box(0.34, 0.03, long, 0x4a3b44, x, 0.45, z), box(0.34, 0.03, long, 0x4a3b44, x, 1.62, z));
      if (far) {
        room(box(0.24, 0.8, long, side < 0 ? BLUE : CLARET, x, 1.1, z), box(0.24, 0.8, long, side < 0 ? CLARET : BLUE, x, 2.3, z));
        continue;
      }
      for (const y of [1.5, 2.75]) for (let i = 0; i < 9; i++) shirt(k, room, x, y, z - 0.52 + i * 0.13, KIT[Math.floor(hash(b + side * 3, Math.floor(i / 3) + y * 4) * KIT.length)]);
    }
  if (!far) {
    for (const [x, z, c] of [[-0.6, -4.4, CLARET], [0.75, -6.4, BLUE]]) {
      room(box(1.1, 0.06, 0.7, 0x3a2f36, x, 0.82, z), box(0.9, 0.8, 0.5, 0x241d22, x, 0.4, z));
      for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) room(box(0.22, 0.035, 0.28, i % 3 ? c : 0xe8c33a, x - 0.41 + (i % 4) * 0.27, 0.87 + j * 0.037, z + (i < 4 ? 0.17 : -0.17)));
    }
    s.person(-0.35, -2.4, { coat: 0x2c3444, legs: 0x23252b, turn: 2.7 });
    s.person(0.2, -3.3, { coat: 0x9a3a45, legs: 0x3a4660, turn: 0.4, long: true });
    s.person(-1.2, -5.6, { coat: 0xd9d3c6, legs: 0x3b3f4b, turn: 1.7 });
    for (let i = 0; i < 8; i++) add('signal', cyl(0.045, 0.045, 0.012, 0xfff0dc, 8, i % 2 ? 0.9 : -0.9, CEILING - 0.075, -1.6 - i * 1.05));
  }
  return s.done();
}

/** One shirt on its hanger, seen from the side. */
function shirt(k, room, x, y, z, hex) {
  room(k.box(0.3, 0.55, 0.05, hex, x, y - 0.3, z), k.box(0.3, 0.1, 0.055, 0xd8b93c, x, y - 0.16, z));
}

/** The dummy of a footballer about to shoot, in the striped shirt. */
function player(s, k, x, y, z) {
  const { rod, box, cyl } = k,
    skin = 0x7a5238,
    P = (a, b, c) => [x + a, y + b, z + c],
    put = (...g) => s.room(g);
  put(rod(P(-0.06, 0.92, 0), P(-0.17, 0.5, 0.14), 0.085, skin, 0.06, 8), rod(P(-0.17, 0.5, 0.14), P(-0.3, 0.1, 0.02), 0.062, BLUE, 0.045, 8), box(0.24, 0.09, 0.1, 0xe04a63, x - 0.36, y + 0.06, z + 0.03));
  put(rod(P(0.1, 0.92, 0), P(0.13, 0.48, -0.04), 0.085, skin, 0.06, 8), rod(P(0.13, 0.48, -0.04), P(0.14, 0.06, 0), 0.062, BLUE, 0.045, 8), box(0.1, 0.09, 0.25, 0xe04a63, x + 0.14, y + 0.045, z + 0.05));
  put(box(0.4, 0.3, 0.24, 0x23378a, x + 0.02, y + 0.92, z));
  for (let i = 0; i < 5; i++) put(box(0.082, 0.58, 0.23 - Math.abs(i - 2) * 0.03, i % 2 ? CLARET : BLUE, x - 0.145 + i * 0.083, y + 1.33, z));
  for (const q of [-1, 1]) put(rod(P(0.02 + q * 0.2, 1.55, 0), P(0.02 + q * 0.42, 1.3, 0.08), 0.06, q < 0 ? CLARET : BLUE, 0.05, 7), rod(P(0.02 + q * 0.42, 1.3, 0.08), P(0.02 + q * 0.5, 1.06, 0.2), 0.042, skin, 0.032, 7));
  put(cyl(0.05, 0.06, 0.12, skin, 8, x + 0.02, y + 1.68, z), k.put(k.paint(new k.THREE.SphereGeometry(0.1, 10, 8), skin), { at: [x + 0.02, y + 1.82, z], scale: [0.85, 1.15, 0.95] }), k.put(k.paint(new k.THREE.SphereGeometry(0.11, 10, 8), 0xefeee8), { at: [x - 0.62, y + 0.11, z + 0.1] }));
}
