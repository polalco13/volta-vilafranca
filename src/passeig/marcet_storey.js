import * as M from '../monument.js';
import { BAND, FILLET, JOINT, PATCH, antefix, belt, console as bracket, courses, eye, loop, scrollwork } from './marcet.js';
import { cornice, slender } from './marcet_corner.js';
import { box, stone, wire } from './parts.js';

/** Upper edge of the main cornice and foot of the eaves of the wings. */
export const CORNICE = 16.72,
  EAVE = 19.62;

/** A strip of raised blocks that runs up the whole wall. */
export function quoins(q, a, b, y0, y1, z = 0) {
  const n = Math.round((y1 - y0) / 0.457),
    c = (y1 - y0) / n;
  q.add('wall', stone(a, b, y0, y1, z - 0.05, z + 0.05, { bevel: 0 }));
  if (q.near) for (let i = 0; i < n; i++) q.add('wall', stone(a - 0.01, b + 0.01, y0 + i * c + 0.05, y0 + (i + 1) * c - 0.05, z, z + 0.12, { bevel: 0.035 }));
}

/** Row of dentils and the small moulding on them under the eaves, broken by consoles at `spots`. */
function dentils(q, a, b, spots) {
  if (!q.near) return;
  for (let x = a + 0.1; x < b; x += 0.15) if (spots.every(s => Math.abs(s - x) > 0.22)) q.add('trim', stone(x - 0.04, x + 0.04, 19.14, 19.24, 0, 0.06, { bevel: 0 }));
  q.add('trim', belt([[0, 0], [0.05, 0.02], [0.08, 0.06], [0, 0.08]], a, b, 19.24, { turn: false }));
}

/** The block of a strip beside the small windows with its sunk joints. */
function block(q, l, r) {
  q.add('wall', stone(l, r, 17.3, 18.86, -0.05, 0.12, { bevel: 0.01 }));
  q.add('trim', belt(FILLET, l - 0.02, r + 0.02, 18.86, { z: 0.12 }));
  if (q.near) q.put('plain', JOINT, wire([17.62, 17.95, 18.28, 18.6].map(y => [[l, y], [r, y]]), { w: 0.03, d: 0, z: 0.124 }));
}

/** A wing from 15 m to the eaves: carved frieze, main cornice, small windows in pairs, consoles, lion masks. windows: middles of the pairs, strips: [from, to] of the raised strips */
export function storey(q, { ends: [a, b], strips, windows }) {
  const { near } = q,
    fields = strips.slice(1).map((s, i) => [strips[i][1], s[0]]),
    eyes = windows.flatMap(x => [x - 0.64, x + 0.64]);
  for (const [l, r] of strips) {
    q.add('wall', stone(l, r, 15.0, CORNICE - 0.6, -0.05, 0.1, { bevel: 0.01 }));
    block(q, l, r);
    q.add('trim', belt(BAND, l - 0.02, r + 0.02, 15.0, { z: 0.1 }));
    cornice(q, l - 0.04, r + 0.04, CORNICE + 0.004, { pitch: 0.4 });
  }
  q.add('wall', M.fine(M.face(box(a, b, 15.0, CORNICE), { z: 0, blocks: 0 }), PATCH));
  q.add('trim', belt(BAND, a, b, 15.0, { z: 0, turn: false }));
  cornice(q, a, b, CORNICE, { turn: false });
  for (const [l, r] of fields) scrollwork(q, l + 0.22, r - 0.22, 15.48, 15.96, 0.01, 3);

  q.add('wall', M.fine(M.face(box(a, b, CORNICE, EAVE), { z: 0, holes: eyes.map(x => loop(x, 17.24, 18.48)), blocks: 0 }), PATCH));
  for (const x of eyes) eye(q, x, 17.24, 18.48);
  for (const x of windows) for (const d of [-1.28, 0, 1.28]) slender(q, x + d, 17.2, 18.86, 0);
  if (near) for (const [l, r] of fields) {
    const inner = windows.filter(x => x > l && x < r),
      edges = [l, ...inner.flatMap(x => [x - 1.5, x + 1.5]), r];
    for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.45) q.add('trim', wire([[...box(edges[i] + 0.14, edges[i + 1] - 0.14, 17.3, 18.7), [edges[i] + 0.14, 17.3]]], { w: 0.05, d: 0.03, z: 0.03 }));
  }
  q.add('trim', belt(FILLET, a, b, 18.88, { turn: false }));
  const pairs = windows.flatMap(x => [x - 1.28, x, x + 1.28]),
    spots = [...pairs, ...strips.flatMap(([l, r]) => [l + 0.2, r - 0.2])];
  for (const x of spots) bracket(q, x, EAVE, { w: 0.32, tall: 0.64, out: 0.68 });
  dentils(q, a, b, spots);
  for (const x of [...pairs, ...strips.map(([l, r]) => (l + r) / 2)]) antefix(q, x, EAVE + 0.22, 0.82, 0.42);
}

/** The side of the wing on Passeig de Gràcia over the low wing: joints between two strips of blocks, above them the same storey as on the front. deep: its length */
export function flank(q, deep) {
  const strips = [[-0.1, 1.0], [deep - 1.0, deep]];
  courses(q, 0, deep, 8.6, 15.0, [], [[1.0, deep - 1.0]]);
  for (const [l, r] of strips) quoins(q, l, r, 8.8, 15.0);
  storey(q, { ends: [0, deep], strips, windows: [3.2, deep - 3.2] });
}

/** The end of a wing over the dome of a bow: a block, consoles under the eaves, lion masks. way: 1 or -1, the direction in which it leaves the corner at 0. deep: its length */
export function cheek(q, way, deep) {
  const span = (p, r) => (way > 0 ? [p, r] : [-r, -p]),
    [a, b] = span(0, deep),
    spots = [0.2, 0.74, 2.0, 3.3].map(d => d * way);
  q.add('wall', M.fine(M.face(box(a, b, 16.6, EAVE + 0.05), { z: 0, blocks: 0 }), PATCH));
  block(q, ...span(-0.1, 0.94));
  q.add('trim', belt(FILLET, a, b, 18.88, { turn: false }));
  for (const x of spots) bracket(q, x, EAVE, { w: 0.32, tall: 0.64, out: 0.68 });
  dentils(q, ...span(0, 4.2), spots);
  for (const d of [0.47, 1.75, 3.0]) antefix(q, d * way, EAVE + 0.22, 0.82, 0.42);
}
