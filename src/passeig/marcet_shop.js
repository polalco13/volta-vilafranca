import { dimmed } from './room.js';

/**
 * The parts that the shops of Palau Marcet share, drawn for one opening of the house at a time.
 * s, k: shop() of src/stores/_shop.js and src/kit.js. to: step() from the place of the shop to the opening; everything given here lies in the opening's own frame.
 */
export function opening(s, k, to) {
  const { box, cyl, put } = k,
    move = list => put([list].flat(9).filter(Boolean), to),
    c = Math.cos(to.rot[1]),
    n = Math.sin(to.rot[1]),
    place = (x, z) => ({ x: to.at[0] + x * c + z * n, z: to.at[2] - x * n + z * c, turn: to.rot[1] });
  const o = {
    place,
    add: (slot, ...g) => s.add(slot, move(g)),
    /** Things in the room, darker towards its back. */
    room: (g, deep = -9, light = 0.5, end = 0.24) => s.room(move(dimmed(g, { light, deep: end, from: -0.5, to: deep }))),
    glass: (x0, x1, y0, y1, z, hex = 0xc4cdcc) => o.add('clear', k.paint(new k.THREE.PlaneGeometry(x1 - x0, y1 - y0), hex, (x0 + x1) / 2, (y0 + y1) / 2, z)),
    /** Upright and level bars [x or y, from, to], w wide. */
    bars: (slot, hex, z, w, d, ups, levels) => o.add(slot, ups.map(([x, a, b]) => box(w, b - a, d, hex, x, (a + b) / 2, z)), levels.map(([y, a, b]) => box(b - a, w, d, hex, (a + b) / 2, y, z))),
    picture: (x, y, z, w, h, draw, q = {}) => s.picture(w, h, place(x, z).x, y, place(x, z).z, draw, { ...q, turn: to.rot[1] }),
    /** Floor, ceiling and walls of a room from x0 to x1, y0 to y1 and z0 back to z1. */
    shell: (x0, x1, y0, y1, z0, z1, { wall, floor, ceil, back = wall, lit = 0 }) => {
      const m = (x0 + x1) / 2,
        w = x1 - x0,
        d = z0 - z1,
        z = (z0 + z1) / 2,
        h = y1 - y0;
      o.room([box(w, 0.04, d, floor, m, y0, z), box(w, 0.04, d, ceil, m, y1, z), box(0.04, h, d, wall, x0, y0 + h / 2, z), box(0.04, h, d, wall, x1, y0 + h / 2, z)], z1);
      if (lit) o.add('glow', box(w, h, 0.04, lit, m, y0 + h / 2, z1), box(w - 0.2, 0.02, d - 0.3, lit, m, y1 - 0.03, z));
      else o.room([box(w, h, 0.04, back, m, y0 + h / 2, z1)], z1);
    },
    /** Rows of small lamps under a ceiling. */
    lamps: (x0, x1, nx, y, zs, hex = 0xfff0d8) => o.add('signal', zs.flatMap(z => Array.from({ length: s.far ? Math.min(nx, 3) : nx }, (_, i, m = s.far ? Math.min(nx, 3) : nx) => cyl(0.05, 0.05, 0.014, hex, 8, x0 + ((i + 0.5) * (x1 - x0)) / m, y, z)))),
    person: (x, z, q = {}) => s.person(place(x, z).x, place(x, z).z, { ...q, turn: (q.turn ?? 0) + to.rot[1] }),
    /** A dummy on a low stand. */
    dummy: (x, z, y, coat, legs, q = {}) => {
      o.room([box(0.5, 0.06, 0.5, 0xb9b4aa, x, y + 0.03, z)]);
      s.dummy(place(x, z).x, place(x, z).z, { y: y + 0.06, coat, legs, turn: to.rot[1] + (q.turn ?? 0), ...q });
    },
    /** Clothes on a rail that runs back into the room along a side wall. */
    rail: (x, z0, z1, y, colors, tall = 0.85) => {
      const count = s.far ? 4 : Math.round((z0 - z1) / 0.09),
        t = (z0 - z1) / count;
      o.room([box(0.03, 0.03, z0 - z1, 0x9a958c, x, y, (z0 + z1) / 2), Array.from({ length: count }, (_, i) => {
        const h = tall * (0.75 + 0.35 * k.hash(i, x * 7 + y));
        return box(0.4, h, t * 0.7, colors[Math.floor((i / count) * 4 + k.hash(i, 5) * 1.5) % colors.length], x, y - 0.04 - h / 2, z0 - (i + 0.5) * t);
      })], z1);
    },
    /** A table with folded things. */
    table: (x, z, w, d, colors, top = 0xd9d2c4) => o.room([box(w, 0.06, d, top, x, 0.84, z), box(w * 0.86, 0.8, d * 0.8, top, x, 0.4, z), s.far ? [] : Array.from({ length: 12 }, (_, i) => box(0.24, 0.05 + 0.03 * (i % 3), 0.3, colors[i % colors.length], x - w / 2 + 0.2 + (i % 6) * ((w - 0.4) / 5), 0.9, z + (i < 6 ? 0.2 : -0.2) * d))]),
  };
  return o;
}
