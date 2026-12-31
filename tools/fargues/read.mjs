import { play } from '../game.mjs';

export async function read(box) {
  const g = await play({ w: 500, h: 320 }), at = [41.4255, 2.165]; await g.p.route('**/data/fargues.json', r => r.abort());
  await g.p.evaluate(a => LDN.go(...a, 0), at); await g.p.waitForTimeout(3000); await g.p.waitForFunction(() => !LDN.cells.busy, null, { timeout: 120000 });
  const T = await g.p.evaluate(async B => {
    const S = LDN.streets, W = (B[2] - B[0]) * 2, H = (B[3] - B[1]) * 2, a = new Uint8Array(W * H), inb = (x, z) => x > B[0] && x < B[2] && z > B[1] && z < B[3], cm = v => +v.toFixed(2), cells = [...LDN.cells.live.values()];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) a[j * W + i] = S.surface(B[0] + (i + .5) / 2, B[1] + (j + .5) / 2) + 1; let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192));
    const kerbs = [], houses = [], fronts = [], walls = [], doors = [], posts = [], trees = [], plants = [], things = [], woods = [], edges = [], walks = [];
    for (const c of cells) {
      const p = c.pack; if (!p) continue; const K = p.lines('kerb'), R = p.lines('ring'), rs = p.get('rings'), h = p.get('h'), mh = p.get('mh'); for (let i = 0; i < K.n; i++) { const l = K.of(i); if (inb(l[0], l[1])) kerbs.push([...l].map(cm)); }
      for (let i = 0; i < p.head.own; i++) { if (!inb(...R.of(rs[i]))) continue; const rings = []; for (let r = rs[i]; r < rs[i + 1]; r++) rings.push([...R.of(r)].map(cm)); houses.push({ rings, h: h[i], mh: mh[i] }); }
      for (const i of c.walls) { const w = S.side(i); if (inb(w[0], w[1])) walls.push(w.map(cm)); } for (const q of c.posts) if (inb(q[0], q[1])) posts.push([cm(q[0]), cm(q[1]), cm(q[2])]); for (const d of c.doors || []) if (inb(d.x, d.z)) doors.push({ x: d.x, z: d.z, nx: d.nx, nz: d.nz });
      for (const o of c.green || []) if (inb(o.x, o.z)) (o.tall ? trees : plants).push([cm(o.x), cm(o.z), o.kind.id, o.pit || 0]);
    }
    for (const c of LDN.city.relief.all()) for (const f of c.L || []) { const q = f.L?.floors[0]; if (!q || f.y0 > 1) continue; for (const o of q.openings || []) if (['shop', 'bar', 'garage', 'door'].includes(o.use)) { const e = f.at(o.x); if (inb(e.x, e.z)) fronts.push({ x: cm(e.x), z: cm(e.z), nx: e.nx, nz: e.nz, w: cm(o.w), use: o.use }); } }
    (await import('/src/green/woods.js')).treesNear((B[0] + B[2]) / 2, (B[1] + B[3]) / 2, 900, (x, z) => { if (inb(x, z)) woods.push([cm(x), cm(z)]); });
    for (const f of LDN.world.fleets) if (f.grid && !f.green) for (const q of f.grid.near((B[0] + B[2]) / 2, (B[1] + B[3]) / 2, 900)) if (inb(q.x, q.z)) things.push([f.id, cm(q.x), cm(q.z)]);
    for (let e = 0; e < S.n; e++) { const p = S.pts.of(e); if (inb(p[0], p[1]) || inb(p[p.length - 2], p[p.length - 1])) edges.push({ w: S.w[e], p: [...p].map(cm) }); } for (const q of S.wsegs) if (inb(q[1], q[2])) walks.push(q.slice(1).map(cm));
    return { B, W, H, s: btoa(s), kerbs, houses, fronts, walls, doors, posts, trees, plants, things, woods, edges, walks };
  }, box);
  if (g.errors.length) console.log('errors in the game:', g.errors.slice(0, 4)); await g.close(); T.ground = Buffer.from(T.s, 'base64'); return T;
}
