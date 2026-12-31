import * as M from '../monument.js';
import { front } from '../passeig/frame.js';
import { house } from '../passeig/house.js';
import { letters } from '../passeig/letters.js';
import { wire } from '../passeig/parts.js';
import { foliage } from '../passeig/room.js';
import { bar, footprint, setting } from '../passeig/terrace.js';

/** The strip before nos. 24 and 22 that the three parasols cover, from the photographs of 2021 and 2022 and the orthophotograph of 2024. */
const SITE = front('even', 72.8, 85.35),
  PITCH = 4.2,
  HALF = 1.98,
  Z = 5.35,
  EDGE = 7.75,
  SAGE = 0x9aa58a,
  RUST = 0x5b3626,
  TROUGH = 0x9a9288,
  OAK = 0x9c6a3a,
  middles = [-PITCH, 0, PITCH],
  tables = middles.flatMap(c => [[c - 1.05, 4.25], [c + 1.05, 4.25], [c - 1.05, 6.35], [c + 1.05, 6.35]]),
  troughs = Array.from({ length: 8 }, (_, i) => (i - 3.5) * 1.57);

export const meta = {
  id: 'terrassa_gracia_24',
  name: 'Terrace before Passeig de Gràcia 24',
  about: 'Tables under three sage-green parasols, screened from the side road by troughs of grey wood with rusty lattices and ivy.',
  kind: 'landmark',
  album: false,
  footing: false,
  reach: 45,
  at: SITE.at,
  solid: [footprint(0, EDGE, 12.5, 0.5), ...tables.map(([x, z]) => footprint(x, z, 0.9, 1.5))].map(P => P.map(([x, z]) => SITE.plan(x, z))),
};

export async function build(k, detail) {
  const h = house(k, detail, meta.id, SITE, {});
  for (const c of middles) parasol(h, k, c);
  tables.forEach(([x, z], i) => setting(h, x, z, i + 3, { top: { slot: 'timber', hex: 0xb58a55 }, legs: 0x2b2c2d, wood: OAK, arms: false }));
  troughs.forEach((x, i) => trough(h, k, x, i));
  return h.done();
}

/** A square parasol of four cloth slopes on a middle pole, with a short edge that carries the name. */
function parasol(h, k, c) {
  const top = 3.0,
    low = 2.38,
    m = new M.Mesh({ blocks: 0 }),
    ring = [[-HALF, HALF], [HALF, HALF], [HALF, -HALF], [-HALF, -HALF]].map(([x, z]) => [c + x, z + Z]);
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % 4],
      a = [p[0], low, p[1]],
      b = [q[0], low, q[1]],
      t = [c, top, Z];
    m.poly([a, b, t]);
    m.poly([b, a, t]);
    const d = [p[0], low - 0.17, p[1]],
      e = [q[0], low - 0.17, q[1]];
    m.quad(d, e, b, a);
    m.quad(e, d, a, b);
  });
  h.put('cloth', SAGE, m.done());
  h.put('timber', 0x6d4a2c, bar(c - 0.035, c + 0.035, 0, top, Z - 0.035, Z + 0.035));
  h.put('metal', 0x8b8f90, bar(c - 0.42, c + 0.42, 0, 0.07, Z - 0.42, Z + 0.42));
  if (h.far) return;
  for (const [x, z] of ring) h.put('timber', 0x6d4a2c, M.rod([[c, top - 0.5, Z], [(c + x) / 2, (top + low) / 2 - 0.05, (Z + z) / 2]], 0.014, { n: 4 }), M.rod([[c, top - 0.05, Z], [x, low - 0.02, z]], 0.013, { n: 4 }));
  const name = () => letters(k, 'OASSIS', { h: 0.1, d: 0.003, hex: 0xeeeee6, weight: 400, track: 0.16, font: "'Futura', 'Avenir Next', sans-serif", align: 0 }).shapes;
  h.put('cloth', 0xeeeee6, k.put(name(), { at: [c - HALF + 0.35, low - 0.135, Z + HALF + 0.004] }), k.put(name(), { rot: [0, M.PI, 0], at: [c + HALF - 0.35, low - 0.135, Z - HALF - 0.004] }));
}

/** A trough of weathered boards with a lattice of rusty bars and ivy in it. */
function trough(h, k, x, i) {
  const w = 0.76,
    z = EDGE;
  h.put('timber', TROUGH, bar(x - w, x + w, 0.03, 0.55, z - 0.23, z + 0.23));
  h.put('metal', 0x6f7476, bar(x - w - 0.012, x - w + 0.012, 0, 0.57, z - 0.24, z + 0.24), bar(x + w - 0.012, x + w + 0.012, 0, 0.57, z - 0.24, z + 0.24));
  if (h.far) {
    h.put('cloth', 0x44603a, bar(x - w, x + w, 0.55, 1.3, z - 0.06, z + 0.06));
    return;
  }
  h.put('matte', 0x3a3026, bar(x - w + 0.02, x + w - 0.02, 0.5, 0.555, z - 0.21, z + 0.21));
  const lines = [];
  for (let j = 0; j <= 9; j++) lines.push([[x - w + 0.03 + (j * (2 * w - 0.06)) / 9, 0.55], [x - w + 0.03 + (j * (2 * w - 0.06)) / 9, 1.6]]);
  for (let j = 0; j <= 6; j++) lines.push([[x - w + 0.03, 0.55 + j * 0.175], [x + w - 0.03, 0.55 + j * 0.175]]);
  h.put('matte', RUST, wire(lines, { w: 0.012, d: 0.012, z: z + 0.006 }), M.put(wire(lines.map(l => l.map(([a, b]) => [-a, b])), { w: 0.012, d: 0, z: 0.006 }), { rot: [0, M.PI, 0], at: [0, 0, z] }));
  const thick = [560, 640, 520, 600, 140, 240, 70, 380][i],
    tall = [1.75, 1.7, 1.55, 1.75, 1.0, 1.25, 0.9, 1.4][i];
  h.set('leaf', foliage(k, thick, [x - w + 0.03, x + w - 0.03, 0.5, tall, z - 0.13, z + 0.13], { size: 0.075, sides: 1, seed: 31 + i }));
}
