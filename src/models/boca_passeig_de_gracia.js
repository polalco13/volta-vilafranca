import * as M from '../monument.js';
import { front } from '../passeig/frame.js';
import { house } from '../passeig/house.js';
import { plate } from '../passeig/parts.js';
import { leaning, lid, pitMaterial } from '../passeig/pit.js';
import { bar } from '../passeig/terrace.js';
import { wellMaterial } from './metro_entrada.js';

/** The city's 1:500 map gives the walls, the LiDAR survey the heights and the first steps, in metres up the street (S) and across it (T). */
const S0 = 54.4,
  S1 = 63.5,
  MID = 59,
  AXIS = -14.5,
  SITE = front('odd', 54.4, 63.6, AXIS),
  SLOPE = 0.0155,
  STAIRS = { t: -15.6, from: 60.3, to: 54.6, half: 0.96 },
  MOVING = { t: -13.4, from: 62, to: 54.66, slope: 60.1, half: 0.9 },
  WALLS = [
    [S0, S1, -12.5, -12.22],
    [S0, S1, -16.86, -16.58],
    [S0, 54.6, -16.58, -12.5],
  ],
  COPING = 0.64,
  BAND = 0.18,
  RAIL = 0.89,
  GUARD = 1.12,
  STEEL = 0xa7acae,
  RED = 0xc8141c,
  AMBER = 0xffb54a,
  FALL = 0.55;

const area = (s0, s1, t0, t1) =>
  [
    [s0, t0],
    [s1, t0],
    [s1, t1],
    [s0, t1],
  ].map(([s, t]) => SITE.plan(s - MID, t - AXIS));

export const meta = {
  id: 'boca_passeig_de_gracia',
  name: 'Metro Passeig de Gràcia, Gran Via',
  about: 'The way down to line 4 on the lower corner of Passeig de Gràcia: stairs and an escalator behind a low stone parapet with an iron railing.',
  kind: 'landmark',
  album: false,
  footing: false,
  reach: 60,
  at: SITE.at,
  solid: [area(S0, 63.1, -14.56, -12.22), area(S0, S1, -16.86, -16.58), area(S0, 54.6, -16.86, -12.22)],
};

const lean = leaning(SLOPE),
  at = (s, y, t) => [s - MID, y, t - AXIS],
  block = (s0, s1, y0, y1, t0, t1) => lean(bar(s0 - MID, s1 - MID, y0, y1, t0 - AXIS, t1 - AXIS)),
  tube = (path, r, n) => lean(M.rod(path.map(p => at(...p)), r, { n }));

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, {
    brown: ['granite', { color: 0x5a4238, color2: 0x47332b, course: 0.65, length: 0.9, dirt: 0.5, far: { color: 0x4d3830 } }],
    pale: ['limestone', { color: 0xb9b3a4, color2: 0xa09a8b, course: 0.4, length: 1.5, relief: 0.3, dirt: 0.8, far: { color: 0xaca697 } }],
  });
  for (const w of WALLS) parapet(h, ...w);
  between(h);
  escalator(h);
  const signs = sign(h, k);
  if (h.far) {
    h.put('matte', 0x17181a, block(STAIRS.to, STAIRS.from, -0.05, 0.03, -16.56, -14.64), block(MOVING.to, MOVING.from, -0.05, 0.03, -14.3, -12.5));
    return h.done();
  }
  const model = await h.done();
  model.joints.site.extra.push(signs);
  model.joints.stairs = card(STAIRS.from - 1.66, STAIRS.t, lid(STAIRS.half, -1.66, STAIRS.from - STAIRS.to - 1.66, -SLOPE), wellMaterial(k, {
    name: 'metro-stairwell-gran-via',
    flight: { z0: -1.66, z1: STAIRS.from - STAIRS.to - 1.66, g: 0.3, r: 0.165, n: 17 },
    half: STAIRS.half,
    walls: [1.05, [0.16, 0.055, 0.025], [0.09, 0.06, 0.02]],
    lit: true,
  }));
  model.joints.moving = card(MOVING.from, MOVING.t, lid(MOVING.half, 0, MOVING.from - MOVING.to, -SLOPE), pitMaterial(k, 'metro-escalator', {
    half: MOVING.half,
    z0: 0,
    z1: MOVING.from - MOVING.to,
    flat: MOVING.from - MOVING.slope,
    n: 12,
    going: 0.4,
    riser: 0.231,
    wall: [0.13, 0.05, 0.025],
    floor: [0.26, 0.27, 0.275],
    escalator: true,
    lamps: [MOVING.from - MOVING.to + 0.6, -0.5, 1.5, 1.5, 0.6],
  }));
  return model;
}

/** A card in the pavement whose own frame looks down the steps. */
const card = (s, t, geo, mat) => {
  const [x, , z] = at(s, 0, t);
  return { at: [x, 0.03 + SLOPE * x, z], rot: [0, -M.PI / 2, 0], parent: 'site', extra: [{ geo, mat }] };
};

/** One side of the parapet: dark stone, a band of pale stone on it and the iron railing with its broad top. */
function parapet(h, s0, s1, t0, t1) {
  const long = s1 - s0 > t1 - t0,
    a = long ? s0 : t0,
    b = long ? s1 : t1,
    m = long ? (t0 + t1) / 2 : (s0 + s1) / 2,
    piece = (u0, u1, y0, y1, w) => (long ? block(u0, u1, y0, y1, m - w, m + w) : block(m - w, m + w, y0, y1, u0, u1)),
    half = (long ? t1 - t0 : s1 - s0) / 2;
  h.add('brown', piece(a, b, -0.3, COPING - BAND, half - 0.012));
  h.add('pale', piece(a, b, COPING - BAND, COPING, half));
  h.put('metal', 0x8f8c82, piece(a + 0.05, b - 0.05, RAIL - 0.055, RAIL, 0.035));
  if (long) h.put('metal', 0x7e8283, block(s1, s1 + 0.06, 0, RAIL, t0, t1));
  if (h.far) {
    h.put('matte', 0x23221f, piece(a, b, COPING + 0.05, RAIL - 0.06, 0.004));
    return;
  }
  h.put('matte', 0x191a1a, piece(a + 0.05, b - 0.05, RAIL - 0.075, RAIL - 0.055, 0.012), piece(a + 0.05, b - 0.05, COPING + 0.045, COPING + 0.06, 0.01));
  const n = Math.round((b - a - 0.2) / 0.18);
  for (let i = 0; i <= n; i++) {
    const u = a + 0.1 + ((b - a - 0.2) * i) / n,
      post = i % 5 === 0;
    h.put('matte', 0x191a1a, piece(u - 0.007, u + 0.007, post ? COPING : COPING + 0.05, RAIL - 0.06, post ? 0.012 : 0.007));
  }
}

/** Between the stairs and the escalator: a kerb, panes on steel posts, two steel tubes that close in a loop and run down with the steps, and the shining hand rails. */
function between(h) {
  const t = -14.46,
    top = 63.15,
    bend = STAIRS.from - 0.1,
    foot = y => bend - (y - 0.06) / FALL;
  h.put('plain', 0x7d7871, block(54.6, STAIRS.from, -0.05, 0.05, -14.64, -14.3), block(54.6, STAIRS.from, -0.05, 0.05, -16.6, -16.56));
  h.put('plain', 0x8f8b82, block(STAIRS.from, 63.2, -0.05, 0.05, -14.56, -14.3));
  const n = h.far ? 2 : 8;
  const loop = Array.from({ length: n + 1 }, (_, i) => {
    const a = (M.PI * i) / n;
    return [top - 0.13 + Math.sin(a) * 0.13, (GUARD + 0.86) / 2 + (Math.cos(a) * (GUARD - 0.86)) / 2, t];
  });
  h.put('metal', STEEL, tube([[foot(GUARD), 0.06, t], [bend, GUARD, t], ...loop, [bend, 0.86, t], [foot(0.86), 0.06, t]], 0.021, h.far ? 4 : 9));
  const posts = [62.75, 61.5, bend];
  for (const s of posts) h.put('metal', STEEL, block(s - 0.022, s + 0.022, 0.04, GUARD, t - 0.022, t + 0.022));
  for (const [a, b] of [[posts[1], posts[0]], [posts[2], posts[1]]]) h.glass(0x9fb0a4, block(a + 0.04, b - 0.04, 0.14, 0.82, t - 0.006, t + 0.006));
  if (h.far) return;
  for (const [y, m] of [[-14.66, 1], [-16.54, -1]]) {
    const z = y - m * 0.045,
      path = [[62.4, 0.93, z], [STAIRS.from + 0.05, 0.93, z], [STAIRS.from - 0.9 / FALL + 0.05, 0.03, z]];
    h.put('metal', STEEL, tube(path, 0.022, 9));
    h.put('glow', AMBER, tube(path.map(([s, q, w]) => [s, q - 0.026, w]), 0.011, 6));
    for (const s of [62.2, 61.3, 60.45]) h.put('metal', STEEL, tube([[s, 0.92, z], [s, 0.84, z], [s, 0.84, z + m * (m > 0 ? 0.16 : 0.08)]], 0.008, 5));
  }
}

/** The upper end of the escalator above the pavement: floor plate, two dark balustrades with round ends and black hand rails. The painted card carries them on below. */
function escalator(h) {
  const c = MOVING.t,
    knee = MOVING.slope,
    fall = 0.231 / 0.4,
    nose = 62.62,
    r = 0.42;
  h.put('metal', 0xc9cccd, block(MOVING.from - 0.02, 63.42, -0.05, 0.035, c - 0.8, c + 0.8));
  if (!h.far) for (let i = 0; i < 12; i++) h.put('metal', 0x8b9092, block(62.12 + i * 0.1, 62.15 + i * 0.1, 0.035, 0.039, c - 0.55, c + 0.55));
  const arc = (q, n = h.far ? 4 : 12) => Array.from({ length: n + 1 }, (_, i) => [nose + Math.sin((M.PI * i) / n) * q, 0.47 + Math.cos((M.PI * i) / n) * q]);
  for (const m of [-1, 1]) {
    const t = c + m * 0.6,
      panel = [[knee - 0.89 / fall, 0], [nose, 0.01], ...arc(r).reverse().slice(1), [knee, 0.89]],
      deck = [[knee - 0.15 / fall, 0], [nose, 0], [nose, 0.15], [knee, 0.15]],
      flat = (P, w, z) => lean(M.put(plate(P.map(([s, y]) => [s - MID, y]), -w / 2, w, { back: true }), { at: [0, 0, z - AXIS] }));
    h.put('metal', 0x8f9496, flat(deck, MOVING.half - 0.62, c + (m * (MOVING.half + 0.62)) / 2));
    h.put('paint', 0x101112, flat(panel, 0.03, t));
    h.put('matte', 0x0b0b0c, tube([[knee - 0.93 / fall, 0, t], [knee, 0.93, t], ...arc(r + 0.04).map(([s, y]) => [s, y, t]), [nose - 0.3, 0.02, t]], 0.036, h.far ? 4 : 8));
    if (h.near) h.put('metal', STEEL, tube([[knee, 0.86, t - m * 0.022], ...arc(r - 0.03).map(([s, y]) => [s, y, t - m * 0.022])], 0.008, 5));
  }
}

/** The red box with the white lozenge on a steel pole beside the road, turned a little out of the street's line. */
function sign(h, k) {
  const [x, , z] = at(62.75, 0, -12.36),
    w = 0.5,
    low = 3.65,
    tall = 0.92,
    turn = -0.19,
    set = g => lean(M.put(g, { rot: [0, turn, 0], at: [x, 0, z] }));
  h.put('metal', 0x8b9092, set(M.rod([[0, COPING, 0], [0, low + 0.05, 0]], 0.038, { n: h.far ? 4 : 12 })), set(bar(-0.09, 0.09, COPING, COPING + 0.02, -0.09, 0.09)));
  h.put('paint', RED, set(bar(-w / 2, w / 2, low, low + tall, -w / 2, w / 2)));
  if (h.far) return null;
  h.put('metal', 0x9c1218, set(bar(-w / 2 - 0.008, w / 2 + 0.008, low + tall, low + tall + 0.015, -w / 2 - 0.008, w / 2 + 0.008)));
  const faces = [0, 1, 2, 3].map(i => set(k.put(k.card(w, tall), { rot: [0, (i * M.PI) / 2, 0], at: [Math.sin((i * M.PI) / 2) * (w / 2 + 0.003), low + tall / 2, Math.cos((i * M.PI) / 2) * (w / 2 + 0.003)] })));
  return k.decal(
    k.merge(faces.flat()),
    256,
    471,
    (c, W, H) => {
      c.fillStyle = '#c8141c';
      c.fillRect(0, 0, W, H);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#fff';
      const y = H * 0.37,
        r = W * 0.5;
      c.beginPath();
      c.moveTo(W / 2, y - r);
      c.lineTo(W / 2 + r, y);
      c.lineTo(W / 2, y + r);
      c.lineTo(W / 2 - r, y);
      c.fill();
      c.beginPath();
      c.arc(W / 2, H * 0.8, W * 0.2, 0, 7);
      c.fill();
      c.fillStyle = '#c8141c';
      c.font = `700 ${W * 0.46}px ${k.FONT}`;
      c.fillText('M', W / 2, y + W * 0.02);
      c.font = `700 ${W * 0.12}px ${k.FONT}`;
      c.fillText('TMB', W / 2, H * 0.803);
    },
    { key: 'metro-box', rough: 0.35, glow: 0.7 },
  );
}
