import { letters } from '../passeig/letters.js';

export const meta = {
  id: 'quiosc_once_gracia',
  name: 'Lottery booth of Passeig de Gràcia',
  about: 'A blue booth for the daily lottery ticket under a small vault of pale green plastic in a white frame.',
  kind: 'street',
  place: { order: 61, at: 'kerb', every: 90, named: /^$/, size: [1.1, 1.1], tall: 2.95, near: 32, far: 190, maxNear: 2, maxFar: 6, farShadow: true },
};

const BLUE = 0x1f5596,
  DEEP = 0x173f73,
  SLAT = 0x2763ac,
  PALE = 0xdfe3df,
  WHITE = 0xe9ece8,
  VAULT = 0xb4c4b4,
  VIOLET = 0x54489a,
  CYAN = 0x3f8fbd,
  HALF = 0.55,
  TOP = 2.32,
  /** The counter, and the foot of the poster a little above it. */
  SILL = 1.12,
  POSTER = 1.24,
  /** The vault: half its width, its foot and rise, its ends towards the road and over the pavement. */
  ROOF = { half: 0.8, foot: TOP + 0.1, rise: 0.47, road: -0.58, back: 0.94 };

/** A poster on the road side (-z), windows with a board of tickets above on both ends, a door behind; between booth and vault a stack of blue slats. */
export function build(k, detail) {
  const far = !!detail,
    { box, put } = k,
    matte = [box(1.06, 0.08, 1.06, 0x2a2d30, 0, 0.04, 0), box(1.1, 0.1, 1.1, BLUE, 0, TOP - 0.05, 0), box(1.02, SILL - 0.1, 1.02, PALE, 0, (SILL + 0.1) / 2, 0), box(1.1, 0.05, 1.1, BLUE, 0, SILL, 0), box(1.02, TOP - SILL, 0.05, BLUE, 0, (TOP + SILL) / 2, HALF - 0.05)],
    paint = [],
    clear = [],
    glow = [],
    metal = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) matte.push(box(0.1, TOP, 0.1, BLUE, x * (HALF - 0.05), TOP / 2, z * (HALF - 0.05)));
  matte.push(box(0.92, TOP - SILL - 0.1, 0.03, WHITE, 0, (TOP + SILL) / 2 - 0.05, -HALF + 0.025));

  const steps = far ? 8 : 24,
    { half, foot, rise, road, back } = ROOF,
    arc = Array.from({ length: steps + 1 }, (_, i) => {
      const a = (1 - i / steps) * 2 - 1,
        turn = a * 1.06;
      return [(-Math.sin(turn) / Math.sin(1.06)) * half, foot + ((Math.cos(turn) - Math.cos(1.06)) / (1 - Math.cos(1.06))) * rise];
    }),
    skin = [road, back].map(z => arc.map(([x, y]) => [x, y, z])),
    height = x => arc.reduce((y, p, i) => (i && (arc[i - 1][0] - x) * (p[0] - x) <= 0 ? p[1] : y), foot);
  paint.push(k.skin(skin, VAULT), k.skin(skin.slice().reverse(), VAULT));
  const n = far ? 2 : 6,
    pitch = 0.4 / n;
  for (let i = 0; i < n; i++) {
    const y = TOP + 0.02 + i * pitch,
      wide = Math.min(0.62, ...[0.62, 0.55, 0.45, 0.35].filter(x => height(x) > y + pitch));
    matte.push(put(box(2 * wide, pitch * 0.86, 0.94, SLAT, 0, 0, 0), { rot: [far ? 0 : 0.05 * (i % 2 ? 1 : -1), 0, 0], at: [0, y + pitch / 2, 0] }));
  }
  if (far) {
    matte.push(box(1.0, 0.95, 0.9, 0x1a2126, 0, 1.66, 0.03));
    return { parts: { paint, matte } };
  }

  const pipe = (a, b, r = 0.017) => matte.push(k.rod(a, b, r, WHITE, r, 6));
  for (const z of [road, back]) {
    matte.push(k.tube(arc.map(([x, y]) => [x, y, z]), 0.02, WHITE, 28, 6));
    pipe([-half, foot, z], [half, foot, z], 0.019);
    pipe([0, foot, z], [0, foot + rise, z]);
    for (const x of [-1, 1]) pipe([0, foot + 0.01, z], [x * half * 0.62, height(half * 0.62), z], 0.013);
  }
  for (const x of [-1, 1]) {
    pipe([x * half, foot, road], [x * half, foot, back], 0.021);
    for (const z of [-0.42, 0.42]) matte.push(box(0.045, foot - TOP, 0.045, WHITE, x * 0.4, (foot + TOP) / 2, z), box(half - 0.36, 0.03, 0.03, WHITE, x * ((half + 0.36) / 2), foot, z));
  }

  matte.push(box(0.98, 0.02, 0.98, 0x22282b, 0, SILL + 0.03, 0), box(0.96, 0.02, 0.96, 0x9aa09d, 0, TOP - 0.11, 0));
  matte.push(box(0.88, 0.96, 0.02, 0x14191d, 0, 1.62, HALF - 0.09), box(0.88, 0.96, 0.02, 0x14191d, 0, 1.62, -HALF + 0.06));
  const RED = [0xa03a35, 0xb4502f, 0x96323f];
  for (const side of [1, -1]) {
    const turn = g => put(g, { rot: [0, (side * Math.PI) / 2, 0] });
    clear.push(turn(box(0.9, 0.86, 0.012, 0x1c2a33, 0, 1.6, -HALF + 0.04)));
    matte.push(turn(box(0.9, 0.2, 0.03, WHITE, 0, 2.11, -HALF + 0.03)));
    for (let i = 0; i < 3; i++) {
      const x = -0.29 + i * 0.29;
      matte.push(turn(box(0.14, 0.022, 0.004, RED[i], x, 2.18, -HALF + 0.013)), turn(box(0.12, 0.022, 0.004, RED[(i + 1) % 3], x, 2.145, -HALF + 0.013)), turn(box(0.14, 0.055, 0.004, [0x3b3d36, 0xc25a3c, 0x7c2f2a][i], x, 2.065, -HALF + 0.013)));
    }
    matte.push(turn(box(0.13, 0.24, 0.004, 0xbfc9bd, side * 0.33, 1.28, -HALF + 0.055)), turn(box(0.1, 0.17, 0.004, 0x9fb9b4, side * -0.2, 1.24, -HALF + 0.055)));
  }

  const face = -HALF + 0.008,
    words = (text, h, hex, x, y) => letters(k, text, { h, d: 0.003, hex, weight: 700, align: 0 }).shapes.map(g => put(put(g, { rot: [0, Math.PI, 0] }), { at: [x, y, face] }));
  matte.push(...words('La', 0.055, CYAN, 0.06, 1.95), ...words('il·lusió', 0.15, VIOLET, 0.36, 1.73), ...words('la comunitat', 0.05, CYAN, 0.24, 1.64), ...words('entre tots', 0.05, CYAN, 0.24, 1.56));
  for (let i = 0; i < 9; i++) matte.push(box(0.03 + 0.02 * k.hash(i, 3), 0.022, 0.003, [0x33363d, 0xc89a3c, 0x54489a][i % 3], 0.38 - 0.09 * (i % 5), 2.13 - 0.045 * k.hash(i, 1) - 0.07 * (i > 4), face));
  matte.push(box(0.06, 0.03, 0.003, 0xc0392f, 0.32, 1.31, face), box(0.12, 0.02, 0.003, 0x8a4a46, -0.02, 1.31, face), box(0.92, 0.02, 0.02, 0xa9b3bb, 0, POSTER, -HALF + 0.01), box(0.006, SILL - 0.2, 0.004, 0xa9b0b0, 0, SILL / 2 + 0.05, -0.512), ...letters(k, 'ONCE', { h: 0.075, d: 0.003, hex: DEEP, weight: 700 }).shapes.map(g => put(put(g, { rot: [0, Math.PI, 0] }), { at: [0.2, 0.92, -0.512] })));

  metal.push(box(0.16, 0.02, 0.5, 0xa9afad, HALF + 0.05, SILL + 0.04, 0), box(0.02, 0.12, 0.03, 0xa9afad, -0.32, 1.1, HALF - 0.01));
  matte.push(box(0.74, 1.95, 0.02, DEEP, 0, 1.16, HALF - 0.02));
  glow.push(box(0.7, 0.02, 0.05, 0xfff2d8, 0, TOP - 0.13, -0.2));
  matte.push(put(k.body([{ at: [0, 0.8, 0], r: [0.2, 0.13] }, { at: [0, 1.15, 0], r: [0.22, 0.12] }, { at: [0, 1.3, 0], r: [0.12, 0.08] }, { at: [0, 1.37, 0], r: [0.05, 0.05] }], 0x4a3c44, 10), { at: [0.05, 0.12, 0.12] }), put(k.ball(0.095, 0xa67456), { at: [0.05, 1.6, 0.1] }), put(k.ball(0.1, 0x3a332f), { scale: [1, 0.85, 1], at: [0.05, 1.64, 0.12] }));
  return { parts: { paint, matte, clear, glow, metal } };
}
