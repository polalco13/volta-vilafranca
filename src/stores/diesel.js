import { BOXES, DOOR, HALF, HEAD, SILL, SITE, STRIP, WINDOWS, pieces, spot } from '../passeig/diesel_corner.js';
import { letters } from '../passeig/letters.js';
import { dimmed } from '../passeig/room.js';
import { shop } from './_shop.js';

const W = SITE.width,
  BACK = -17,
  LEFT = -HALF + 0.35,
  RED = 0xc4141d,
  SLIM = "'Helvetica Neue Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif",
  /** Clothes of the season: washed denim, black, bone, red. */
  DENIM = [0x4d6d92, 0x2c3e58, 0x8ea6bd, 0x17181b, 0xd9d2c2, 0x6b6f75, 0xa3222a, 0xb7a98c];

export const meta = {
  id: 'diesel',
  name: 'Diesel',
  names: [/^diesel$/i],
  on: 'landmark',
  at: [[...SITE.at, SITE.face]],
  width: [W, W],
  height: 5.6,
  floors: 1,
  source: 'The corner, its windows, light tubes, red signs and light boxes: Commons, Edifici d’oficines Passeig de Gràcia 19b, 30 April 2025. Marble, pilasters and first floor: Commons, DIESEL in Passeig de Gracia - panoramio, 28 June 2013. OpenStreetMap has the shop here on 15 September 2024. The goods of that month and the back of the room were not found in photographs.',
};

export function build(k, detail, o) {
  const s = shop(k, detail, { ...o, W, H: 4.2 }, 'diesel'),
    { far, add } = s,
    { THREE, box, cyl, rod, put, plate, hash } = k,
    room = (...list) => s.room(dimmed(list, { light: 0.95, deep: 0.62, from: 0, to: BACK })),
    pane = (w, h, hex) => k.paint(new THREE.PlaneGeometry(w, h), hex, 0, 0, 0),
    stand = (g, at, y, out = 0) => {
      const p = spot(at, out);
      return put(g, { at: [p.at[0], y, p.at[2]], rot: [0, p.turn, 0] });
    };

  const tube = (a, b, y0, y1) => {
    for (const x of [a + 0.07, b - 0.07]) add('glow', stand(box(0.05, y1 - y0 - 0.1, 0.05, 0xfff1f3, 0, 0, 0), x, (y0 + y1) / 2, -0.12));
    for (const y of [y0 + 0.07, y1 - 0.07]) for (const [m, w] of pieces([a + 0.07, b - 0.07], far ? 1.8 : 0.5)) add('glow', stand(box(w + 0.02, 0.05, 0.05, 0xfff1f3, 0, 0, 0), m, y, -0.12));
  };
  for (const [a, b] of WINDOWS) {
    for (const [m, w] of pieces([a, b], far ? 1.8 : 0.5)) {
      add('clear', stand(pane(w + 0.01, HEAD - SILL, 0xc7c9c4), m, (HEAD + SILL) / 2, -0.2));
      room(stand(box(w + 0.06, 0.1, 1.3, 0x6f6a62, 0, 0, 0), m, SILL - 0.05, -0.85));
    }
    for (const x of [a + 0.02, b - 0.02]) add('paint', stand(box(0.05, HEAD - SILL, 0.1, 0x6d6354, 0, 0, 0), x, (HEAD + SILL) / 2, -0.1));
    tube(a, b, SILL, HEAD);
  }

  display(k, s, { room, stand });
  door(k, s, { room, stand, pane });
  sides(k, s, { stand });
  upstairs(k, s, { room, stand, pane });

  const foot = [[0.3, -0.36], [2, -0.36], [3.6, -0.36], [5, -0.36], [6.4, -0.36], [7.8, -0.36], [9.2, -0.36], [10.4, -0.36], [12, -0.36], [14, -0.36], [16.4, -0.36], [20.5, -0.36]].map(([a, out]) => spot(a, out).at),
    plan = [...foot.map(([x, , z]) => [x, -z]), [foot.at(-1)[0], -BACK], [LEFT, -BACK]],
    sheet = (y, hex) => put(plate(plan, 0.03, hex), { rot: [-Math.PI / 2, 0, 0], at: [0, y, 0] }),
    right = foot.at(-1)[0];
  room(sheet(0.03, 0x9b958b), sheet(4.12, 0xcfc6b2));
  room(box(0.05, 4.1, 16.4, 0xc4b493, LEFT, 2.05, (BACK - 0.6) / 2), box(0.05, 4.1, 9, 0xb5a687, right, 2.05, BACK + 4.5));
  add('glow', box(right - LEFT, 4.1, 0.05, 0x6f6048, (LEFT + right) / 2, 2.05, BACK));
  if (far) return s.done();

  for (let i = 0; i < 6; i++) for (const x of [-2, 0.2, 2.2]) if (x < 0.5 + i * 0.6) {
    room(cyl(0.05, 0.05, 0.12, 0x1a1a1a, 8, x, 4.0, -2.6 - i * 2.2));
    add('signal', cyl(0.042, 0.042, 0.012, 0xffe9c8, 8, x, 3.93, -2.6 - i * 2.2));
  }
  const rail = (x, z, w, turn, seed) => {
    const g = [rod([-w / 2, 1.5, 0], [w / 2, 1.5, 0], 0.014, 0x2a2a2a, 0.014, 6)];
    for (const q of [-1, 1]) g.push(rod([(q * w) / 2, 0, 0], [(q * w) / 2, 1.5, 0], 0.014, 0x2a2a2a, 0.014, 6));
    for (let i = 0; i < w / 0.075; i++) {
      const tall = 0.7 + 0.25 * hash(i, seed);
      g.push(box(0.045, tall, 0.42, DENIM[Math.floor(hash(i >> 1, seed + 3) * DENIM.length)], -w / 2 + 0.05 + i * 0.075, 1.46 - tall / 2, 0));
    }
    room(put(g, { rot: [0, turn, 0], at: [x, 0, z] }));
  };
  rail(-3.1, -4.6, 2.4, Math.PI / 2, 1);
  rail(-3.1, -8.2, 2.8, Math.PI / 2, 5);
  rail(-0.8, -6.2, 1.8, 0.2, 9);
  rail(1.2, -9.4, 2, 1.2, 13);
  rail(-0.6, -11.8, 2.2, 0, 17);
  const table = (x, z, w, d) => {
    room(box(w, 0.06, d, 0x2c2b2b, x, 0.8, z), box(w - 0.3, 0.77, d - 0.3, RED, x, 0.4, z));
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) room(box(0.27, 0.045, 0.32, DENIM[(i * 3 + j) % 3], x - w / 2 + 0.24 + (i % 4) * ((w - 0.48) / 3), 0.86 + j * 0.047, z + (i < 4 ? 0.2 : -0.2)));
  };
  table(-1.2, -3.9, 1.5, 0.85);
  table(1.6, -7.2, 1.5, 0.85);
  for (const [x, z, turn] of [[-0.35, -3.6, -0.5], [0.9, -5, -0.8]]) {
    const g = [box(1.5, 2.1, 0.03, 0x2a1a18, 0, 1.05, -0.18)];
    for (let i = 0; i <= 5; i++) g.push(box(1.5, 0.03, 0.36, 0x1b1b1c, 0, 0.05 + i * 0.41, 0));
    for (let i = 0; i <= 4; i++) g.push(box(0.03, 2.1, 0.36, 0x1b1b1c, -0.735 + i * 0.3675, 1.05, 0));
    for (let i = 0; i < 20; i++) g.push(box(0.29, 0.22 + 0.1 * hash(i, 91), 0.26, i % 5 ? RED : 0xe8e2d5, -0.55 + (i % 4) * 0.3675, 0.2 + Math.floor(i / 4) * 0.41, 0.02));
    room(put(g, { rot: [0, turn, 0], at: [x, 0, z] }));
  }
  room(box(2.6, 2.5, 0.08, RED, -1.9, 1.25, BACK + 1), box(2.2, 1.05, 0.6, 0x1c1c1d, -1.9, 0.52, BACK + 1.9));
  s.person(-2.4, -5.9, { coat: 0x2f3b4d, legs: 0x1b1c20, turn: 1.2 });
  s.person(0.4, -7.6, { coat: 0xcfc4ae, legs: 0x41597a, turn: 3.6 });
  s.person(-1.9, BACK + 1.45, { coat: 0x141414, legs: 0x141414, turn: 0 });
  return s.done();
}

/** A sign as the brand hangs it in its windows: white letters on red in a white line. */
function plaque(c, w, h, small = true) {
  c.fillStyle = '#c4141d';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#fff';
  c.lineWidth = h * 0.04;
  c.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.save();
  c.translate(w / 2, h * (small ? 0.72 : 0.8));
  c.font = `900 ${h * 0.7}px ${SLIM}`;
  const m = c.measureText('DIESEL').width;
  c.scale((w * 0.84) / m, 1);
  c.fillText('DIESEL', 0, 0);
  c.restore();
  if (!small) return;
  c.font = `700 ${h * 0.12}px 'Helvetica Neue', Arial, sans-serif`;
  c.fillText('FOR SUCCESSFUL LIVING', w / 2, h * 0.88, w * 0.84);
}

/** What stands in the windows: figures without heads, crumpled dark drapes on low blocks, two red signs. */
function display(k, s, { room, stand }) {
  const { box, ball, rod, cyl, hash } = k,
    figure = (at, out, coat, legs) => {
      const g = [];
      for (const q of [-1, 1]) g.push(rod([q * 0.09, 0.03, 0], [q * 0.1, 0.86, 0], 0.075, legs, 0.095, 9), rod([q * 0.2, 1.4, 0], [q * 0.27, 0.86, 0.04], 0.05, coat, 0.04, 8), box(0.1, 0.06, 0.25, 0x1b1b1c, q * 0.09, 0.03, 0.05));
      g.push(cyl(0.21, 0.16, 0.3, coat, 14, 0, 1.3, 0), cyl(0.16, 0.18, 0.34, coat, 14, 0, 1.0, 0), cyl(0.05, 0.06, 0.12, 0xe2d6c1, 10, 0, 1.5, 0));
      for (const q of [-1, 1]) g.push(ball(0.075, coat, q * 0.19, 1.39, 0));
      room(stand(k.put(g, { at: [0, SILL, 0] }), at, 0, out));
    },
    block = (at, out, w, h, seed) => {
      const g = [box(w, h, 0.5, 0x3b3833, 0, h / 2, 0)];
      if (!s.far) for (let i = 0; i < 70; i++) g.push(k.put(box(0.035, h * (0.35 + 0.6 * hash(i, seed)), 0.02, i % 3 ? 0x2a2824 : 0x9b9484, 0, 0, 0), { rot: [0.1 * hash(i, seed + 1), hash(i, seed + 2), (hash(i, seed + 3) - 0.5) * 0.35], at: [(hash(i, seed + 4) - 0.5) * w, h * (0.35 + 0.35 * hash(i, seed + 5)), 0.26] }));
      room(stand(k.put(g, { at: [0, SILL, 0] }), at, 0, out));
    };
  figure(4.75, -0.95, 0xd8cdb8, 0x3b3f47);
  figure(8.0, -0.9, 0x2f2f31, 0xd8d0c0);
  figure(14.1, -0.9, 0xd9b51e, 0xcfc3a6);
  if (s.far) return;
  block(2.95, -0.95, 0.75, 0.75, 1);
  block(3.8, -0.95, 0.75, 0.75, 5);
  block(7.1, -0.95, 0.7, 0.85, 9);
  block(11.9, -0.95, 0.7, 1.5, 13);
  room(stand([box(0.24, 0.16, 0.12, 0x15151a, 0, SILL + 0.83, 0), box(0.2, 0.1, 0.26, 0xe6e2d8, 0.85, SILL + 0.8, 0)], 2.95, 0, -0.95));
  for (const [from, to, seed] of [[2.12, 2.42, 21], [6.55, 7.5, 25], [11.2, 12.5, 29], [14.6, 15.15, 33]])
    for (let i = 0; i < (to - from) / 0.022; i++) {
      const drop = 2.1 + 1.2 * hash(i, seed);
      room(stand(box(0.02 + 0.03 * hash(i, seed + 1), drop, 0.02, i % 4 ? 0x23211f : 0x8b8478, 0, 0, 0), from + i * 0.022, HEAD - 0.05 - drop / 2, -1.25 - 0.12 * hash(i, seed + 2)));
    }
  for (const [at, y, w, h] of [[2.86, 3.14, 1.12, 0.62], [14.35, 3.2, 1.0, 0.56]]) {
    const p = spot(at, -0.3);
    s.picture(w, h, p.at[0], y, p.at[2], (c, cw, ch) => plaque(c, cw, ch), { glow: 1, turn: p.turn, px: 220 });
  }
}

/** The recessed door under a red sign. */
function door(k, s, { room, stand, pane }) {
  const { add } = s,
    { box, rod } = k,
    mid = (DOOR[0] + DOOR[1]) / 2,
    w = DOOR[1] - DOOR[0],
    p = spot(mid, -0.34);
  room(stand(box(w, 0.03, 1.2, 0x55524d, 0, 0, 0), mid, 0.045, -0.6));
  for (const q of [-1, 1]) add('paint', stand(box(0.06, HEAD, 0.4, 0x17181a, 0, 0, 0), mid + (q * (w - 0.06)) / 2, HEAD / 2, -0.36));
  add('paint', stand(box(w, HEAD - 2.62, 0.1, 0x17181a, 0, 0, 0), mid, (HEAD + 2.62) / 2, -0.42));
  s.picture(w - 0.2, 0.72, p.at[0], 3.12, p.at[2], (c, cw, ch) => plaque(c, cw, ch, false), { glow: 1, turn: p.turn, px: 220 });
  if (s.far) return;
  for (const q of [-1, 1]) {
    const leaf = [pane(0.6, 2.5, 0xb9c0bd)];
    add('clear', stand(k.put(leaf, { rot: [0, q * -1.35, 0], at: [q * (w / 2 - 0.08), 1.3, -0.3] }), mid, 0, -0.4));
    add('chrome', stand(k.put([rod([0, 0.7, 0], [0, 1.7, 0], 0.016, 0xc8c8c4, 0.016, 7)], { at: [q * (w / 2 - 0.14), 0, -0.7] }), mid, 0, -0.4));
  }
}

/** On the side street: a red light box, two lit posters and a black panel with the name. */
function sides(k, s, { stand }) {
  const { add } = s,
    { box, hash } = k,
    lit = ([a, b], y0, y1, draw, glow = 1) => {
      const p = spot((a + b) / 2, 0.09);
      add('paint', stand(box(b - a + 0.08, y1 - y0 + 0.08, 0.08, 0x1c1d1f, 0, 0, 0), (a + b) / 2, (y0 + y1) / 2, 0.04));
      s.picture(b - a, y1 - y0, p.at[0], (y0 + y1) / 2, p.at[2], draw, { glow, turn: p.turn, px: 120 });
    },
    poster = seed => (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#d9e3ea');
      g.addColorStop(1, '#b9b3c4');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2; i++) {
        const x = w * (0.32 + i * 0.36 + 0.06 * hash(i, seed)),
          t = h * (0.14 + 0.05 * hash(i, seed + 2));
        c.fillStyle = ['#c98f6f', '#8d5b41'][(i + seed) % 2];
        c.beginPath();
        c.ellipse(x, t + h * 0.05, w * 0.05, h * 0.055, 0, 0, 7);
        c.fill();
        c.fillStyle = ['#54779f', '#202226', '#b9242c', '#e7dfcc'][(i * 2 + seed) % 4];
        c.beginPath();
        c.moveTo(x - w * 0.15, t + h * 0.15);
        c.lineTo(x + w * 0.15, t + h * 0.15);
        c.lineTo(x + w * 0.11, t + h * 0.48);
        c.lineTo(x - w * 0.11, t + h * 0.48);
        c.fill();
        c.fillStyle = ['#2d4668', '#7d9ab8'][(i + seed) % 2];
        c.fillRect(x - w * 0.1, t + h * 0.47, w * 0.09, h * 0.45);
        c.fillRect(x + w * 0.01, t + h * 0.47, w * 0.09, h * 0.45);
      }
      c.save();
      c.translate(w * 0.68, h * 0.03);
      plaque(c, w * 0.29, h * 0.1, false);
      c.restore();
    };
  lit(BOXES.red, 0.9, 2.9, (c, w, h) => {
    c.fillStyle = '#e01b12';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(120,0,0,.35)';
    c.fillRect(w * 0.3, h * 0.1, w * 0.34, h * 0.72);
    c.fillStyle = '#fff';
    c.font = `900 ${h * 0.07}px ${SLIM}`;
    c.textAlign = 'center';
    c.fillText('DIESEL', w / 2, h * 0.95);
  });
  BOXES.posters.forEach((q, i) => lit(q, 1.12, 3.28, poster(i + 1)));
  const [a, b] = BOXES.panel;
  add('paint', stand(box(b - a, 3.6, 0.06, 0x0e0f11, 0, 0, 0), (a + b) / 2, 1.7, 0.03));
  if (!s.far) add('glow', stand(letters(k, 'DIESEL', { h: 0.34, d: 0.05, hex: 0xfff8f4, font: SLIM, weight: 900 }).shapes, (a + b) / 2 + 0.1, 1.98, 0.06));
}

/** The first floor behind the long window: warm light, clothes on rails, dark posts. */
function upstairs(k, s, { room, stand, pane }) {
  const { add, far } = s,
    { box, hash } = k;
  for (const [a, b, y0, y1] of [STRIP.corner, STRIP.side]) {
    const mid = (y0 + y1) / 2;
    for (const [m, w] of pieces([a, b], far ? 3 : 0.9)) add('clear', stand(pane(w + 0.01, y1 - y0, 0xc9b98e), m, mid, -0.2));
    for (const [m, w] of pieces([Math.max(0.3, a - 0.5), b + 1.6], far ? 3 : 0.9)) {
      add('glow', stand(box(w + 0.12, y1 - y0 + 0.5, 0.04, m < 5.6 ? 0xa87f35 : 0x7f6233, 0, 0, 0), m, mid, -1.3));
      if (!far) room(stand(box(w + 0.1, 0.04, 1.2, 0x4d4030, 0, 0, 0), m, y0 - 0.06, -0.8), stand(box(w + 0.1, 0.04, 1.2, 0xc9b184, 0, 0, 0), m, y1 + 0.06, -0.8));
    }
    if (far) continue;
    for (let i = 0; i < (b - a) / 0.16; i++) {
      const at = a + 0.3 + i * 0.16;
      if (at < 6.1 || at > b - 0.3 || hash(i, 71) > 0.62 || Math.floor(at / 1.3) % 3 === 0) continue;
      const tall = Math.min(y1 - y0 - 0.06, 0.45 + 0.4 * hash(i, 73));
      room(stand(box(0.1, tall, 0.3, DENIM[Math.floor(hash(i, 77) * DENIM.length)], 0, 0, 0), at, y1 - 0.06 - tall / 2, -0.75));
    }
  }
}
