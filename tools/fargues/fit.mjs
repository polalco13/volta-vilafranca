import { Grid } from '../../src/grid.js';
import { HEDGE, GATE, GAP, BACK, ousts } from '../../src/fargues/rules.js';

const CALM = 7;
const PAVE = 2.1, MOVE = 6, EASE = .35, STEP = .2;
const HALF = .12, AIR = .16, YARD = .72;
const OPEN = { step: 1.3, door: 2.6, shop: 3.2, bar: 3.2, garage: 4.2 };


const dot = (a, b, c, d) => a * c + b * d;
const segGrid = L => { const g = new Grid(8); L.forEach((w, i) => g.add(i, w[0], w[1], w[2], w[3])); return g; };
const foot = (x, z, w) => { const dx = w[2] - w[0], dz = w[3] - w[1], t = Math.max(0, Math.min(1, ((x - w[0]) * dx + (z - w[1]) * dz) / (dx * dx + dz * dz || 1e-9))); return [w[0] + dx * t, w[1] + dz * t]; };
/** How far along a direction of length 1 a line is met, or far. */
const ray = (x, z, dx, dz, far, L, g) => { let b = far; for (const i of g.near(x + dx * far / 2, z + dz * far / 2, far / 2 + .1)) { const w = L[i], wx = w[2] - w[0], wz = w[3] - w[1], D = dx * wz - dz * wx; if (Math.abs(D) < 1e-7) continue; const t = ((w[0] - x) * wz - (w[1] - z) * wx) / D, u = ((w[0] - x) * dz - (w[1] - z) * dx) / D; if (t > 1e-4 && t < b && u >= 0 && u <= 1) b = t; } return b; };
const inside = (x, z, R) => { let c = false; for (const r of R) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };

/** T: what tools/fargues.mjs has read out of the game. */
export function town(T) {
  const kerb = T.kerbs.flatMap(l => Array.from({ length: l.length / 2 - 1 }, (_, i) => l.slice(i * 2, i * 2 + 4))), kg = segGrid(kerb), walls = T.walls, wg = segGrid(walls);
  const plant = new Set(T.plants.map(p => p[0] + ',' + p[1])), garden = new Set(T.trees.filter(t => t[6] === 3 || !t[6]).map(t => t[0] + ',' + t[1])), posts = T.posts.filter(q => !plant.has(q[0] + ',' + q[1]) && !garden.has(q[0] + ',' + q[1]));
  for (const [id, x, z] of T.things) { const r = { banc_fusta: .8, cadira: .5, parada_bus: 1.7, parada_pal: .5, bicing_dock: .6, bicing_totem: .5, aparcabicis: .7, font_ferro: .5, brollador: .8, terrassa: 1.2, terrassa_petita: .9, paperera: .35, bustia: .4, armari: .5, parquimetre: .35, carregador: .4 }[id]; if (r) posts.push([x, z, r]); }
  const pg = new Grid(8); posts.forEach((q, i) => pg.add(i, q[0] - q[2], q[1] - q[2], q[0] + q[2], q[1] + q[2]));
  const houses = T.houses.filter(h => h.mh < 2.2), hg = new Grid(16); houses.forEach((h, i) => { const r = h.rings[0]; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let k = 0; k < r.length; k += 2) { a = Math.min(a, r[k]); c = Math.max(c, r[k]); b = Math.min(b, r[k + 1]); d = Math.max(d, r[k + 1]); } hg.add(i, a, b, c, d); });
  return {
    T, posts, walls, wg, kerb,
    surface(x, z) { const i = Math.floor((x - T.B[0]) * 2), j = Math.floor((z - T.B[1]) * 2); return i < 0 || j < 0 || i >= T.W || j >= T.H ? -1 : T.ground[j * T.W + i] - 1; },
    /** The nearest kerb: [metres, its place], or null beyond 12 m. */
    kerbAt(x, z) { let b = null, bd = 12; for (const i of kg.near(x, z, 12)) { const f = foot(x, z, kerb[i]), d = Math.hypot(f[0] - x, f[1] - z); if (d < bd) { bd = d; b = f; } } return b && [bd, b]; },
    house(x, z) { return (hg.cell(x, z) || []).some(i => inside(x, z, houses[i].rings)); },
    toWall(x, z, dx, dz, far) { return ray(x, z, dx, dz, far, walls, wg); },
    wallNear(x, z, r) { for (const i of wg.near(x, z, r)) { const f = foot(x, z, walls[i]); if (Math.hypot(f[0] - x, f[1] - z) < r) return true; } return false; },
    postsNear: (x, z, r) => pg.near(x, z, r).map(i => posts[i]),
  };
}

/** Joins the source's pieces [x0, z0, x1, z1, type, colour] end to end into fronts: lists of pieces. The garden lies on the right hand of each, (-uz, ux). */
function link(L) {
  const at = new Map(), key = (x, z) => Math.round(x) + ',' + Math.round(z), used = new Uint8Array(L.length), find = (x, z, j) => { let b = -1, bd = .35; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const q of at.get((Math.round(x) + i) + ',' + (Math.round(z) + k)) || []) { if (used[q]) continue; const d = Math.hypot(L[q][j] - x, L[q][j + 1] - z); if (d < bd) { bd = d; b = q; } } return b; };
  const out = [], ends = L.map(w => key(w[2], w[3])), has = new Set(ends);
  L.forEach((w, i) => { const k = key(w[0], w[1]); if (!at.has(k)) at.set(k, []); at.get(k).push(i); });
  const first = L.map((_, i) => i).sort((a, b) => has.has(key(L[a][0], L[a][1])) - has.has(key(L[b][0], L[b][1])) || a - b);
  for (const s of first) { if (used[s]) continue; const f = []; let i = s; while (i >= 0) { used[i] = 1; f.push(L[i]); i = find(L[i][2], L[i][3], 0); } out.push(f); }
  return out;
}

export function fit(source, W, say = () => {}) {
  const S = {}, no = (k, n = 1) => { S[k] = (S[k] || 0) + n; }, out = [], { T } = W;
  const paths = [...T.edges.filter(e => { let n = 0, k = 0; for (let i = 0; i < e.p.length - 2; i += 2) for (const u of [.25, .5, .75]) { n++; if (W.surface(e.p[i] + (e.p[i + 2] - e.p[i]) * u, e.p[i + 1] + (e.p[i + 3] - e.p[i + 1]) * u) !== 0) k++; } return k > n / 2; }).flatMap(e => Array.from({ length: e.p.length / 2 - 1 }, (_, i) => [...e.p.slice(i * 2, i * 2 + 4), Math.max(1.3, e.w / 2 + .3)])), ...T.walks.map(w => [...w, 1.4])], pathGrid = new Grid(8); paths.forEach((w, i) => pathGrid.add(i, w[0] - 3, w[1] - 3, w[0] + 3, w[1] + 3)); paths.forEach((w, i) => { const n = Math.ceil(Math.hypot(w[2] - w[0], w[3] - w[1]) / 6); for (let k = 1; k <= n; k++) { const x = w[0] + (w[2] - w[0]) * k / n, z = w[1] + (w[3] - w[1]) * k / n; pathGrid.add(i, x - 3, z - 3, x + 3, z + 3); } });
  const fronts = [...T.fronts, ...T.doors.map(d => ({ ...d, w: 1, use: 'step' }))], openings = new Grid(8); fronts.forEach((o, i) => openings.add(i, o.x - 4.5, o.z - 4.5, o.x + 4.5, o.z + 4.5));

  /** Where the wall may stand that would run through x, z: off the road, and PAVE metres from it. */
  const off = (x, z, vx, vz) => {
    let q = [x, z], n = 0; while (W.surface(q[0], q[1]) <= 0) { if (++n > MOVE * 10) return null; q = [q[0] + vx * .1, q[1] + vz * .1]; }
    for (let k = 0; k < 10; k++) { const e = W.kerbAt(q[0], q[1]); if (!e || e[0] >= PAVE - .01) return dot(q[0] - x, q[1] - z, vx, vz) > -.05 && Math.hypot(q[0] - x, q[1] - z) <= MOVE ? q : null; if (e[0] < .01) { q = [q[0] + vx * .1, q[1] + vz * .1]; continue; } const m = (PAVE - e[0]) / e[0]; q = [q[0] + (q[0] - e[1][0]) * m, q[1] + (q[1] - e[1][1]) * m]; if (W.surface(q[0], q[1]) <= 0) return null; }
    return null;
  };
  const round = (x, z, vx, vz) => {
    let t = 0; for (let k = 0; k < 6; k++) { let more = 0; for (const [px, pz, r] of W.postsNear(x + vx * t, z + vz * t, 2.4)) { const need = r + HALF + AIR, ax = x + vx * t - px, az = z + vz * t - pz; if (Math.hypot(ax, az) >= need - .005) continue; const b = dot(ax, az, vx, vz), c = ax * ax + az * az - need * need; more = Math.max(more, -b + Math.sqrt(b * b - c)); } if (!more) return t; t += more; if (t > 2.6) return -1; } return -1;
  };

  for (const F of link(source.filter(w => Math.hypot(w[2] - w[0], w[3] - w[1]) > .05))) {
    const P = []; F.forEach((w, k) => { const L = Math.hypot(w[2] - w[0], w[3] - w[1]), n = Math.max(1, Math.round(L / STEP)), ux = (w[2] - w[0]) / L, uz = (w[3] - w[1]) / L; for (let i = 0; i <= n; i++) P.push({ x: w[0] + (w[2] - w[0]) * i / n, z: w[1] + (w[3] - w[1]) * i / n, vx: -uz, vz: ux, k, t: w[4], c: w[5], dx: 0, dz: 0, ok: 1, why: '' }); });
    const s = P.map((p, i) => i ? Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z) : 0), len = p => Math.hypot(p.dx, p.dz), lose = (p, why) => { if (p.ok) { p.ok = 0; p.why = why; } };
    for (const p of P) { const q = off(p.x, p.z, p.vx, p.vz); if (!q) lose(p, 'no room beside the road'); else { p.dx = q[0] - p.x; p.dz = q[1] - p.z; } }
    const ease = () => { for (const [a, b, d] of [[1, P.length, 1], [P.length - 2, -1, -1]]) for (let i = a; i !== b; i += d) { const p = P[i], q = P[i - d]; if (!q.ok || !p.ok) continue; const l = len(q), m = l - EASE * s[d > 0 ? i : i + 1]; if (m > len(p)) { p.dx = q.dx / l * m; p.dz = q.dz / l * m; } } };
    const at = []; s.forEach((v, i) => at[i] = v + (i ? at[i - 1] : 0));
    const calm = () => {
      const near = i => { const L = [i]; for (const d of [-1, 1]) for (let j = i + d; j >= 0 && j < P.length && Math.abs(at[j] - at[i]) < CALM && P[j].ok && dot(P[j].vx, P[j].vz, P[i].vx, P[i].vz) > .97; j += d) L.push(j); return L; }, N = P.map((p, i) => p.ok ? near(i) : []), l = P.map(len), far = P.map((p, i) => Math.max(0, ...N[i].map(j => l[j]))), back = P.map((p, i) => Math.min(...N[i].map(j => far[j])));
      P.forEach((p, i) => { const m = back[i] - l[i]; if (!p.ok || m < .02) return; const x = p.x + p.dx + p.vx * m, z = p.z + p.dz + p.vz * m; if (W.wallNear(x, z, YARD) || W.house(x, z) || W.surface(x, z) <= 0) return; p.dx += p.vx * m; p.dz += p.vz * m; });
    };
    const gates = []; for (let i = 0; i < P.length;) { let j = i; while (j + 1 < P.length && P[j + 1].k === P[i].k) j++; if (P[i].t === GATE) gates.push([i, j]); i = j + 1; }
    for (let r = 0; r < 5; r++) {
      if (r === 1 || r === 2) calm(); ease(); for (const p of P) { if (!p.ok) continue; const t = round(p.x + p.dx, p.z + p.dz, p.vx, p.vz); if (t < 0) lose(p, 'no room beside a post'); else { p.dx += p.vx * t; p.dz += p.vz * t; } }
      for (const [a, b] of gates) { let m = P[a]; for (let i = a; i <= b; i++) if (len(P[i]) > len(m)) m = P[i]; const { dx, dz } = m; for (let i = a; i <= b; i++) { P[i].dx = dx; P[i].dz = dz; } }
    }
    for (const p of P) { p.X = p.x + p.dx; p.Z = p.z + p.dz; }
    for (const p of P) {
      if (!p.ok) continue; if (len(p) > MOVE) { lose(p, 'no room beside the road'); continue; }
      const g = W.surface(p.X, p.Z); if (g <= 0) { lose(p, 'on a road'); continue; }
      if (W.house(p.X, p.Z)) { lose(p, 'in a house'); continue; }
      if (W.toWall(p.X, p.Z, p.vx, p.vz, YARD) < YARD || W.toWall(p.X, p.Z, -p.vx, -p.vz, .3) < .3) { lose(p, 'against a house'); continue; }
      for (const i of openings.cell(p.X, p.Z) || []) { const o = fronts[i]; if (p.t === GATE && o.use !== 'shop' && o.use !== 'bar') continue; const ax = p.X - o.x, az = p.Z - o.z, out = dot(ax, az, o.nx, o.nz); if (out > -.1 && out < OPEN[o.use] + (p.t === HEDGE ? 1.1 : 0) && Math.abs(dot(ax, az, -o.nz, o.nx)) < o.w / 2 + (p.t === HEDGE ? .6 : .35)) { lose(p, 'before a ' + o.use); break; } }
      if (p.ok) for (const i of pathGrid.cell(p.X, p.Z) || []) { const w = paths[i], f = foot(p.X, p.Z, w), d = Math.hypot(f[0] - p.X, f[1] - p.Z), l = Math.hypot(w[2] - w[0], w[3] - w[1]) || 1, along = Math.abs(dot(-p.vz, p.vx, (w[2] - w[0]) / l, (w[3] - w[1]) / l)); if (d < (along < .8 ? w[4] : .9)) { lose(p, 'across a path'); break; } }
    }
    for (let i = 0; i < P.length;) { if (W.surface(P[i].X, P[i].Z) !== 3) { i++; continue; } let j = i, l = 0; while (j + 1 < P.length && W.surface(P[j + 1].X, P[j + 1].Z) === 3) l += s[++j]; const m = P[(i + j) >> 1]; if (i && j < P.length - 1 && l < 7 && [1.6, -1.6].every(o => W.surface(m.X + m.vx * o, m.Z + m.vz * o) === 3)) for (let k = i; k <= j; k++) lose(P[k], 'across a path'); i = j + 1; }
    for (const [a, b] of gates) {
      const m = P[(a + b) >> 1]; let bad = 0; for (let i = a; i <= b; i++) if (!P[i].ok) bad++; if (bad && bad <= 2 && !P.slice(a + 2, b - 1).some(p => !p.ok)) for (let i = a; i <= b; i++) P[i].ok = 1; else if (bad) { const why = P.slice(a, b + 1).find(p => !p.ok).why; for (let i = a; i <= b; i++) P[i].ok = 0; no('gates: ' + why); m.said = 1; }
      if (P[a].ok && W.toWall(m.X, m.Z, m.vx, m.vz, 1.1) < 1.1) { for (let i = a; i <= b; i++) P[i].ok = 0; no('gates: a house right behind'); m.said = 1; }
    }
    let run = null; const runs = []; P.forEach((p, i) => { if (!p.ok) { if (p.why) no('m ' + p.why, s[i]); run = null; return; } if (!run || i && Math.hypot(p.X - P[i - 1].X, p.Z - P[i - 1].Z) > .6) runs.push(run = []); run.push(p); });
    for (const R of runs) {
      const L = R.reduce((t, p, i) => t + (i ? Math.hypot(p.X - R[i - 1].X, p.Z - R[i - 1].Z) : 0), 0), plain = R.reduce((t, p, i) => t + (i && p.t !== GATE ? Math.hypot(p.X - R[i - 1].X, p.Z - R[i - 1].Z) : 0), 0);
      const held = [R[0], R[R.length - 1]].filter(p => W.wallNear(p.X, p.Z, 1.3)).length, gate = R.some(p => p.t === GATE); if (L < [2.5, 1.6, 1][held] && !(gate && held) || plain < .7 && held < 2) { if (R.some(p => p.t === GATE)) no('gates: no wall beside'); else no('m crumbs', L); continue; }
      const parts = []; for (const p of R) { const q = parts[parts.length - 1]; if (q && q.k === p.k) q.P.push([p.X, p.Z]); else { if (q && q.t === p.t && q.c === p.c && p.t !== GATE) { q.k = p.k; q.P.push([p.X, p.Z]); } else parts.push({ k: p.k, t: p.t, c: p.c, P: [[p.X, p.Z]], v: [p.vx, p.vz] }); } }
      parts.forEach((q, i) => { if (i) { const o = parts[i - 1]; if (q.t === GATE) o.P[o.P.length - 1] = q.P[0].slice(); else q.P[0] = o.P[o.P.length - 1].slice(); } });
      for (const e of [0, 1]) { const q = parts[e ? parts.length - 1 : 0]; if (q.t === GATE || q.P.length < 3) continue; const a = q.P[e ? q.P.length - 1 : 0], b = q.P[e ? Math.max(0, q.P.length - 4) : Math.min(3, q.P.length - 1)], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, dx = (a[0] - b[0]) / l, dz = (a[1] - b[1]) / l, d = W.toWall(a[0], a[1], dx, dz, 1.6); if (d < 1.6 && d > .05) { const X = a[0] + dx * d, Z = a[1] + dz * d; if (!fronts.some(o => Math.hypot(o.x - X, o.z - Z) < o.w / 2 + .2)) e ? q.P.push([X, Z]) : q.P.unshift([X, Z]); } }
      for (const q of parts) { const A = q.t === GATE ? [q.P[0], q.P[q.P.length - 1]] : simple(q.P, .05); for (let i = 1; i < A.length; i++) if (Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]) > .06) out.push([...A[i - 1], ...A[i], q.t, q.c]); else if (i < A.length - 1) A[i] = A[i - 1]; }
    }
  }
  say(S); return { walls: out, why: S };
}
/** Fewer points on a line, none of them more than tol away from it. */
function simple(P, tol) { if (P.length < 3) return P; const [a, b] = [P[0], P[P.length - 1]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1e-9; let m = 0, at = 0; for (let i = 1; i < P.length - 1; i++) { const d = l < .01 ? Math.hypot(P[i][0] - a[0], P[i][1] - a[1]) : Math.abs((P[i][0] - a[0]) * dz - (P[i][1] - a[1]) * dx) / l; if (d > m) { m = d; at = i; } } return m <= tol ? [a, b] : [...simple(P.slice(0, at + 1), tol).slice(0, -1), ...simple(P.slice(at), tol)]; }

/** Walks the whole quarter, in squares of 20 cm: what could be reached from the streets before the walls came and cannot be now. Gates open for whoever walks. Returns pockets: { area, x, z }. */
export function pockets(W, walls, trunks = []) {
  const { B } = W.T, C = .2, nx = Math.round((B[2] - B[0]) / C), nz = Math.round((B[3] - B[1]) / C), shut = new Uint8Array(nx * nz), R = .28;
  const line = (w, r, v) => { const [a, b, c, d] = w; for (let j = Math.max(0, Math.floor((Math.min(b, d) - r - B[1]) / C)); j <= Math.min(nz - 1, (Math.max(b, d) + r - B[1]) / C); j++) for (let i = Math.max(0, Math.floor((Math.min(a, c) - r - B[0]) / C)); i <= Math.min(nx - 1, (Math.max(a, c) + r - B[0]) / C); i++) { const x = B[0] + (i + .5) * C, z = B[1] + (j + .5) * C, f = foot(x, z, w); if (Math.hypot(f[0] - x, f[1] - z) < r) shut[j * nx + i] |= v; } };
  const green = new Map(W.T.plants.map(p => [p[0] + ',' + p[1], /hedge|pittosporum/.test(p[2]) ? .62 : .4])), wall = segGrid(walls);
  for (const w of W.walls) line(w, R, 1); for (const q of W.T.posts) { const r = green.get(q[0] + ',' + q[1]), keeps = !r || !wall.near(q[0], q[1], 3).some(i => ousts(walls[i], q[0], q[1], r)); line([q[0], q[1], q[0], q[1]], q[2] + R, keeps ? 1 : 4); }
  const flood = v => { const seen = new Uint8Array(nx * nz), st = []; for (let j = 0; j < nz; j += 3) for (let i = 0; i < nx; i += 3) { const k = j * nx + i; if (!(shut[k] & v) && W.surface(B[0] + (i + .5) * C, B[1] + (j + .5) * C) === 0 && !seen[k]) { seen[k] = 1; st.push(k); } } while (st.length) { const k = st.pop(), i = k % nx; for (const n of [i ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (n >= 0 && n < seen.length && !seen[n] && !(shut[n] & v)) { seen[n] = 1; st.push(n); } } return seen; };
  const before = flood(1); for (const w of walls) if (w[4] < GATE) line(w, R + .1, 2); for (const [a, b, c, d, t] of walls) if (t === HEDGE) { const l = Math.hypot(c - a, d - b), x = (b - d) / l * BACK / 2, z = (c - a) / l * BACK / 2; line([a + x, b + z, c + x, d + z], R + .57, 2); } for (const [x, z, r] of trunks) line([x, z, x, z], r + R + .1, 2); const after = flood(3), out = [], done = new Uint8Array(nx * nz);
  for (let k = 0; k < before.length; k++) { if (!before[k] || after[k] || done[k] || shut[k] & 3) continue; const st = [k], L = []; done[k] = 1; while (st.length) { const c = st.pop(); L.push(c); for (const n of [c - 1, c + 1, c - nx, c + nx]) if (before[n] && !after[n] && !done[n] && !(shut[n] & 3)) { done[n] = 1; st.push(n); } } if (L.length * C * C > .4) { const m = L[L.length >> 1]; out.push({ area: +(L.length * C * C).toFixed(1), x: +(B[0] + (m % nx + .5) * C).toFixed(1), z: +(B[1] + (Math.floor(m / nx) + .5) * C).toFixed(1), cells: L }); } }
  return { pockets: out.sort((a, b) => b.area - a.area), after, at: (x, z) => after[Math.floor((z - B[1]) / C) * nx + Math.floor((x - B[0]) / C)], before: (x, z) => before[Math.floor((z - B[1]) / C) * nx + Math.floor((x - B[0]) / C)] };
}

/** Opens the walls wherever they shut something off that has no gate: the middle of the longest piece that lies between it and the rest gets a way through. Returns the walls and how many were opened. */
export function open(W, walls, trunks) {
  let n = 0, left = 0; const C = .2, { B } = W.T;
  for (let turn = 0; turn < 9; turn++) {
    const { pockets: Q, at } = pockets(W, walls, trunks), cut = new Map(), nx = Math.round((B[2] - B[0]) / C); left = Q.length; if (!Q.length) break;
    for (const q of Q) {
      const mine = new Set(q.cells), is = (x, z) => mine.has(Math.floor((z - B[1]) / C) * nx + Math.floor((x - B[0]) / C)); let best = null;
      const near = new Set(q.cells.filter((_, i) => i % 3 === 0).map(k => (k % nx >> 3) + ',' + (Math.floor(k / nx) >> 3))), close = (x, z) => { const i = Math.floor((x - B[0]) / C) >> 3, j = Math.floor((z - B[1]) / C) >> 3; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (near.has((i + a) + ',' + (j + b))) return true; return false; };
      walls.forEach((w, i) => { if (w[4] >= GATE) return; const L = Math.hypot(w[2] - w[0], w[3] - w[1]), m = Math.max(1, Math.ceil(L / .2)); if (!close((w[0] + w[2]) / 2, (w[1] + w[3]) / 2) && L < 3) return; const vx = -(w[3] - w[1]) / L, vz = (w[2] - w[0]) / L; let run = 0, a = 0; for (let k = 0; k <= m; k++) { const x = w[0] + (w[2] - w[0]) * k / m, z = w[1] + (w[3] - w[1]) * k / m; let ok = false; for (const d of [.4, .55, .75, 1.4]) { const D = w[4] === HEDGE ? 1.4 : d, p = is(x + vx * D, z + vz * D), o = is(x - vx * d, z - vz * d); if (p && at(x - vx * d, z - vz * d) || o && at(x + vx * D, z + vz * D)) ok = true; } if (ok) { if (!run) a = k; run++; if (!best || run > best.run) best = { i, run, a: a / m, b: k / m, L }; } else run = 0; } });
      if (best && !cut.has(best.i)) cut.set(best.i, best);
    }
    if (!cut.size) break; const out = []; walls.forEach((w, i) => { const c = cut.get(i); if (!c) return out.push(w); n++; const mid = (c.a + c.b) / 2 * c.L, a = Math.max(0, mid - .75), b = Math.min(c.L, mid + .75), P = t => [w[0] + (w[2] - w[0]) * t / c.L, w[1] + (w[3] - w[1]) * t / c.L]; if (a > .8) out.push([w[0], w[1], ...P(a), w[4], w[5]]); out.push([...P(a), ...P(b), GAP, 0]); if (c.L - b > .8) out.push([...P(b), w[2], w[3], w[4], w[5]]); }); walls = out;
  }
  return { walls, opened: n, left };
}

/** The garden trees [x, z, scale, kind of the source] that Volta does not have yet and that do not stand in a house, on a road or in a wall: [x, z, height, kind]. */
export function trees(W, list, walls) {
  const S = {}, no = k => { S[k] = (S[k] || 0) + 1; }, have = new Grid(16), g = segGrid(walls), out = []; for (const [x, z] of [...W.T.trees, ...W.T.woods]) have.add([x, z], x, z, x, z);
  for (let [x, z, s, k] of list) {
    const h = s * (k === 4 ? 10 : 13.5), free = k === 4 ? 1.1 : h > 8 ? 1.8 : 1.3, x0 = x, z0 = z;
    if (!W.house(x, z)) for (let n = 0; n < 6; n++) { let b = null, bd = free; for (const i of W.wg.near(x, z, free)) { const f = foot(x, z, W.walls[i]), d = Math.hypot(f[0] - x, f[1] - z); if (d < bd) { bd = d; b = f; } } if (!b || bd < .01) break; const m = (free + .02 - bd) / bd; x += (x - b[0]) * m; z += (z - b[1]) * m; }
    if (Math.hypot(x - x0, z - z0) > 1.8) { no('no room beside a house'); continue; } if (W.surface(x, z) <= 0) { no('on a road'); continue; } if (W.surface(x, z) !== 2) { const e = W.kerbAt(x, z); if (e && e[0] < 2.6) { no('on a pavement'); continue; } }
    if (W.house(x, z) || W.wallNear(x, z, free - .02)) { no('in a house'); continue; } if (have.near(x, z, 3).some(q => Math.hypot(q[0] - x, q[1] - z) < 3)) { no('Volta has one there'); continue; }
    if (g.near(x, z, 3).some(i => ousts(walls[i], x, z, .55)) || W.postsNear(x, z, 1).some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + .8)) { no('in a wall or a thing'); continue; }
    if ([...W.T.fronts, ...W.T.doors].some(o => { const ax = x - o.x, az = z - o.z, d = dot(ax, az, o.nx, o.nz); return d > 0 && d < 3 && Math.abs(dot(ax, az, -o.nz, o.nx)) < 1.4; })) { no('before a door'); continue; }
    out.push([x, z, h, k]);
  }
  return { trees: out, why: S };
}

/** What may be reached and what not, once more with the trees in it: a wall is opened where that helps, and a tree that still shuts something off is left out, and in the end the wall. Returns { walls, trees, opened }. */
export function settle(W, walls, list) {
  const trunk = q => [q[0], q[1], .15 + q[2] * .028]; let opened = 0, felled = 0;
  for (let turn = 0; turn < 8; turn++) { const o = open(W, walls, list.map(trunk)), Q = pockets(W, o.walls, list.map(trunk)).pockets; walls = o.walls; opened += o.opened; if (!Q.length) break; const C = .2, nx = Math.round((W.T.B[2] - W.T.B[0]) / C), n = list.length; list = list.filter(q => !Q.some(p => p.cells.some(k => Math.hypot(W.T.B[0] + (k % nx + .5) * C - q[0], W.T.B[1] + (Math.floor(k / nx) + .5) * C - q[1]) < 1.3))); felled += n - list.length; if (n === list.length && !o.opened) walls = walls.filter(w => w[4] >= GATE || !Q.some(p => { const f = foot(p.x, p.z, w); return Math.hypot(f[0] - p.x, f[1] - p.z) < 1.4; })); }
  const P = pockets(W, walls, list.map(trunk)), shut = W.T.doors.map(d => [d.x + d.nx * .6, d.z + d.nz * .6]).filter(q => P.before(...q) && !P.at(...q)); walls = walls.filter(w => w[4] >= GATE || !shut.some(q => { const f = foot(...q, w); return Math.hypot(f[0] - q[0], f[1] - q[1]) < 1.4; }));
  return { walls, trees: list, opened, felled };
}
