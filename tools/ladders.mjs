import fs from 'node:fs'; import { play } from './game.mjs'; import { BCN, CITY } from '../src/city.js';
const GAP = 95, FILE = BCN ? 'public/data/ladders.json' : `cities/${CITY}/data/ladders.json`, read = f => JSON.parse(fs.readFileSync(f)), write = L => fs.writeFileSync(FILE, JSON.stringify(L) + '\n'), [what, out, ...rest] = process.argv.slice(2);
if (what === 'pick') {
  const all = [out, ...rest].flatMap(read).sort((a, b) => b[6] - a[6] || a[0] - b[0]), L = []; for (const q of all) if (!L.some(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < GAP)) L.push(q);
  L.sort((a, b) => a[0] - b[0]);
  write(L.map(([x, z, dx, dz, y1, lip]) => [x * 100, z * 100, Math.atan2(dx, -dz) * 1000, y1 * 100, lip * 100].map(Math.round))); console.log(all.length, 'walls,', L.length, 'ladders'); process.exit();
}
if (what === 'keep') { const L = [out, ...rest].flatMap(read).sort((a, b) => a[0] - b[0]); write(L); console.log(L.length, 'ladders'); process.exit(); }
const part = rest[0]?.split('/').map(Number), g = await play({ w: 320, h: 200 }), p = g.p;
await p.evaluate(async () => { const T = await import('three'); T.BufferAttribute.prototype.onUpload = function () { return this; }; });
if (what === 'check') {
  const L = read(FILE).sort((a, b) => Math.floor(a[0] / 102400) - Math.floor(b[0] / 102400) || a[1] - b[1]).filter((_, i, A) => !part || Math.floor(i * part[1] / A.length) === part[0]), ok = []; await p.evaluate(() => { LDN.play.saved.strolled = true; });
  for (const q of L) {
    const [x, z, yaw] = [q[0] / 100, q[1] / 100, q[2] / 1000]; await p.evaluate(([x, z, y]) => LDN.walk.set(x, z, y, true), [x - Math.sin(yaw) * 1.6, z + Math.cos(yaw) * 1.6, yaw]); await p.waitForTimeout(500); await p.waitForFunction(() => !LDN.cells.busy, null, { timeout: 30000 }).catch(() => {});
    const good = await p.waitForFunction(([x, z]) => { const l = LDN.below?.climb?.body?.ladders.here; return l && Math.hypot(l.x - x, l.z - z) < .1 && l.ok && !l.ok.none; }, [x, z], { timeout: 12000 }).then(() => true).catch(() => false); if (good) ok.push(q); else console.log('no', q.join());
  }
  fs.writeFileSync(out, JSON.stringify(ok)); console.log(ok.length, 'of', L.length, 'errors', [...new Set(g.errors)].slice(0, 5)); await g.close(); process.exit();
}
const cells = await p.evaluate(() => [...LDN.cells.all].map(k => k.split('_').map(Number))), S = 512, stops = new Map(); for (const [x, z] of cells) { const k = Math.floor(x / 4) + '_' + Math.floor(z / 4); if (!stops.has(k)) stops.set(k, []); stops.get(k).push([x, z]); }
const all = [], sum = {}; let i = 0;
for (const [k, L] of stops) {
  if (part && i++ % part[1] !== part[0]) continue; const [a, b] = k.split('_').map(Number); await p.evaluate(([x, z]) => { const G = LDN; if (G.foot.on) G.foot.back(); G.bike.place(x, z, 0); G.cells.follow(x, z); }, [(a * 4 + 2) * S, (b * 4 + 2) * S]);
  await p.waitForTimeout(400); await p.waitForFunction(() => !LDN.cells.busy, null, { timeout: 120000 }).catch(() => console.log('slow', k)); const r = await p.evaluate(scan, L.map(c => c.join('_'))); all.push(...r.list); for (const q in r.why) sum[q] = (sum[q] || 0) + r.why[q]; console.log(k, L.length, r.list.length, JSON.stringify(r.why));
}
fs.writeFileSync(out, JSON.stringify(all)); console.log('candidates', all.length, JSON.stringify(sum), 'errors', [...new Set(g.errors)].slice(0, 5)); await g.close();

/** In the page: every blank wall down to a free pavement, at its best place. */
async function scan(keys) {
  const G = LDN, S = G.streets, W = G.pigeon.solid, mine = new Set(keys), why = {}, no = k => { why[k] = (why[k] || 0) + 1; }, list = [], segs = new Map();
  for (const m of G.city.meshes) {
    const A = m.geometry.attributes, P = A.position?.array, U = A.aS?.array, N = A.normal?.array, L = A.aLand?.array, ix = m.geometry.index?.array; if (!P || !U || !N || !L || !ix) { no('mesh'); continue; }
    for (let t = 0; t < ix.length; t += 3) {
      const V = [ix[t], ix[t + 1], ix[t + 2]]; if (U[V[0] * 4 + 1] !== 9 || Math.abs(N[V[0] * 4 + 1]) > 12) continue; const v = V.map(q => [P[q * 3], P[q * 3 + 1] - L[q * 2 + 1], P[q * 3 + 2]]), lo = v.filter(q => q[1] < .8); if (lo.length !== 2) continue; const C = v.find(q => !lo.includes(q)), len = Math.hypot(lo[0][0] - lo[1][0], lo[0][2] - lo[1][2]); if (len < 1.6 || C[1] < 2.6 || C[1] > 30) continue;
      const nx = N[V[0] * 4] / 127, nz = N[V[0] * 4 + 2] / 127, l = Math.hypot(nx, nz), mx = (lo[0][0] + lo[1][0]) / 2, mz = (lo[0][2] + lo[1][2]) / 2; if (!mine.has(Math.floor(mx / 512) + '_' + Math.floor(mz / 512))) continue;
      if ([mx, mz].some(v => Math.abs(v - Math.round(v / 2048) * 2048) < 30)) { no('border'); continue; } const near = S.nearest(mx + nx * 2, mz + nz * 2, 30, 6); if (!near || near.d > S.w[near.e] / 2 + 14) { no('no street'); continue; } segs.set([mx, mz, nx].map(q => q.toFixed(1)).join(), { a: lo[0], b: lo[1], nx: nx / l, nz: nz / l, top: C[1], len, mx, mz });
    }
  }
  const byTile = [...segs.values()].sort((a, b) => Math.floor(a.mx / 90) - Math.floor(b.mx / 90) || a.mz - b.mz); let at = null, n = 0;
  for (const q of byTile) {
    if (!at || Math.hypot(at[0] - q.mx, at[1] - q.mz) > 40) { at = [q.mx, q.mz]; W.look(...at); while (W.queue.length) if (W.queue[0].next().done) W.queue.shift(); if (++n % 6 === 0) await new Promise(requestAnimationFrame); }
    const { nx, nz } = q, steps = Math.floor((q.len - 1.3) / .7), order = Array.from({ length: steps + 1 }, (_, i) => i).sort((a, b) => Math.abs(a - steps / 2) - Math.abs(b - steps / 2)); let last = 'narrow', done = null;
    for (const i of order.slice(0, 14)) { const u = (.65 + i * (q.len - 1.3) / Math.max(1, steps)) / q.len, x = q.a[0] + (q.b[0] - q.a[0]) * u, z = q.a[2] + (q.b[2] - q.a[2]) * u, r = test(x, z, nx, nz, q.top); if (typeof r === 'string') { last = r; continue; } done = r; break; }
    if (done) { list.push(done); no('good'); } else no(last);
  }
  return { list, why };

  function test(x, z, nx, nz, top) {
    const at = (o, s = 0) => ({ x: x + nx * o - nz * s, z: z + nz * o + nx * s });
    for (const [o, s] of [[.5, 0], [1.3, 0], [2.2, 0], [1.3, .9], [1.3, -.9]]) { const c = at(o, s); if (S.surface(c.x, c.z) < 1) return 'no pavement'; }
    for (const [o, r] of [[.45, .4], [1.3, .55], [2, .5]]) { const c = at(o); if (S.resolve({ ...c }, r)) return 'walled'; if (S.bumpPosts({ ...c }, r + .35)) return 'post'; }
    { const c = at(1); if (W.things(c.x, c.z, 2.4).some(t => !/leaf|leaves|gully|manhole|grating|drift|puddle|decal|notice|litter|tree_pit/.test(t.id))) return 'thing'; }
    for (const [o, s] of [[.45, 0], [1.3, 0], [2.4, 0], [1.2, 1], [1.2, -1]]) { const c = at(o, s), f = W.floor(c.x, 60, c.z); if (f.y > .6) return 'roofed'; }
    const g = S.nearest(x + nx * 2, z + nz * 2, 30, 6), a = at(1.6); if (!g || !S.clear(a.x, a.z, g.x, g.z)) return 'shut off'; for (let k = 1; k < 8; k++) if (W.floor(a.x + (g.x - a.x) * k / 8, 60, a.z + (g.z - a.z) * k / 8).y > .6 && k < 7) return 'shut off';
    const R = at(-.9), roof = W.floor(R.x, 60, R.z); if (roof.what !== 'house' || roof.s < .97) return 'steep'; const y1 = roof.y; if (y1 < 2.6 || y1 > 30 || y1 > top + 1 || y1 < top - 2.4) return 'height';
    let lip = y1; for (let k = 0; k < 9; k++) { const c = at(.05 - k * .1), f = W.floor(c.x, 60, c.z); if (k && f.y < y1 - .3) return 'hole'; lip = Math.max(lip, f.y); } { const c = at(1); for (let y = y1 + .02; y < y1 + 2; y += .04) if (W.ray({ x: c.x, y, z: c.z }, { x: -nx, y: 0, z: -nz }, 2.2, false)) lip = Math.max(lip, y + .02); } if (lip > y1 + 1.4) return 'parapet';
    for (let y = .7; y < lip - .1; y += .8) for (const s of [-.45, 0, .45]) { const c = at(1, s), h = W.ray({ x: c.x, y, z: c.z }, { x: -nx, y: 0, z: -nz }, 1.6, false); if (!h || Math.abs(h.t - 1) > .04) return 'not flat'; }
    for (let y = .5; y < lip + 1.6; y += .5) { const c = at(.5), h = W.hit({ x: c.x, y, z: c.z }, .36); if (h && h.what !== 'ground') return 'in the way'; } for (let y = 1; y < lip + 1; y += 1) { const c = at(.6); if (W.leaves({ x: c.x, y, z: c.z }) > .02) return 'leaves'; }
    for (const [o, s] of [[-.9, 0], [-1.6, 0], [-2.4, 0], [-1.2, .7], [-1.2, -.7]]) { const c = at(o, s), f = W.floor(c.x, 60, c.z); if (Math.abs(f.y - y1) > .3 || f.s < .97) return 'cluttered'; }
    const seen = new Set(['1,0']), todo = [[1, 0]]; while (todo.length && seen.size < 90) { const [i, j] = todo.pop(); for (const [k, l] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + k, J = j + l, id = I + ',' + J; if (I < 1 || seen.has(id)) continue; const c = at(-I, J), f = W.floor(c.x, y1 + .6, c.z); if (Math.abs(f.y - y1) > .5 || f.s < .7) continue; seen.add(id); todo.push([I, J]); } } if (seen.size < 30) return 'small';
    return [x, z, -nx, -nz, y1, lip, seen.size].map(v => +v.toFixed(3));
  }
}
