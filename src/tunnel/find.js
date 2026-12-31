import { BCN, project } from '../city.js';
import { BORES } from './lesseps.js';
import { Bore } from './bore.js';

const NEAR = 3;
/** Makes one road of the street before the bore, the bore itself (street e, new and beyond S.n, so that nothing that counts the streets of the map finds it) and the street behind it. Their lines are those of the bore, for its corners are rounder than the map's. */
function join(S, b, down, up, e) {
  b.edge = e;
  const from = S.b[down], to = S.a[up], s0 = b.find(S.nodes[from * 2], S.nodes[from * 2 + 1]).s, s1 = b.find(S.nodes[to * 2], S.nodes[to * 2 + 1]).s, flat = (a, c) => b.steps(a, c).flatMap(s => b.at(s)), P = S.pts, of = P.of.bind(P), own = S.lines ??= new Map(), first = b.before.flat(), last = b.after.flat();
  if (!S.bores) { S.bores = new Map(); S.through = new Map(); P.of = i => own.get(i) || of(i); }
  own.set(down, [...first.slice(0, -2), ...flat(0, s0)]); own.set(e, flat(s0, s1)); own.set(up, [...flat(s1, b.long), ...last.slice(2)]);
  S.a[e] = from; S.b[e] = to; S.one[e] = 1; S.w[e] = 6.6; for (const k of ['name', 'rank', 'speed']) S[k][e] = S[k][down];
  for (const i of [down, e, up]) { const p = own.get(i); let m = 0; for (let k = 2; k < p.length; k += 2) m += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]); S.len[i] = m; S.bores.set(i, b); }
  S.through.set(from, e); S.through.set(to, e);
}

/** Puts the bores into the street network: each hangs between the street that ends at its mouth and the one that begins behind it. S: streets with n, a, b, one, nodes and pts. -> { bores, shut: the streets that lead only into them }. A bore whose streets are not on the map is left out. */
export function findBores(S, ground) {
  const bores = [], shut = new Set(), node = v => [S.nodes[v * 2], S.nodes[v * 2 + 1]], line = e => { const p = S.pts.of(e), L = []; for (let k = 0; k < p.length; k += 2) L.push([p[k], p[k + 1]]); return L; };
  for (const o of BCN ? BORES : []) {
    const way = o.way.map(([lon, lat]) => project(lat, lon)), by = (ends, [x, z]) => { let best = -1, bd = NEAR; for (let e = 0; e < S.n; e++) { if (!S.one[e]) continue; const [u, w] = node(ends[e]), d = Math.hypot(u - x, w - z); if (d < bd) { bd = d; best = e; } } return best; }, down = by(S.b, way[0]), up = by(S.a, way.at(-1));
    if (down < 0 || up < 0) { console.warn('tunnel: no street leads to ' + o.id); continue; }
    shut.add(down); shut.add(up); const b = new Bore(o, line(down), way, line(up), ground); bores.push(b); join(S, b, down, up, S.n + bores.length - 1);
  }
  return { bores, shut };
}
