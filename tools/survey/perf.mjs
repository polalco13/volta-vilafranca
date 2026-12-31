// Time of a frame, memory and loading of one checkout at fixed cameras. perf.mjs <cams.json> --root <checkout> [--free] [--quality high|ultra|medium|low]
// A screen shows 60 frames a second and hides what a frame costs below 16.7 ms; --free lets Chrome draw as fast as it can.
import fs from 'node:fs'; import path from 'node:path';
const a = process.argv.slice(2), val = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, ROOT = path.resolve(val('root', path.resolve(import.meta.dirname, '../..')));
const { play } = await import(path.join(ROOT, 'tools/game.mjs')), { unproject } = await import(path.join(ROOT, 'src/city.js'));
const { world } = await import('../../src/passeig/frame.js'), cams = JSON.parse(fs.readFileSync(a[0])).filter(c => !val('only') || val('only').split(',').includes(c.name));
const g = await play({ w: 1600, h: 1000, saved: { quality: val('quality', 'high') }, args: a.includes('--free') ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [] }), { p } = g, out = { loaded: g.loaded, views: {} }; await p.evaluate(q => { LDN.ui.saved.time = 'noon'; LDN.A.weather(); LDN.A.quality?.(q); }, val('quality', 'high')); let first = true;
for (const c of cams) {
  const [x, z] = world(c.s, c.t), [lat, lon] = unproject(x, z), [X, Z] = world(c.to[0], c.to[1]), d = Math.hypot(X - x, Z - z), yaw = Math.atan2(X - x, -(Z - z)) * 180 / Math.PI, pitch = Math.atan2(c.to[2] - c.y, d);
  await p.evaluate(async ([lat, lon, y, yaw, pitch, fov, first]) => { if (first) { LDN.go(lat, lon, yaw); await new Promise(r => setTimeout(r, 400)); } LDN.shot(lat, lon, y, yaw, pitch, fov); await LDN.there?.(); }, [lat, lon, c.y, yaw, pitch, c.fov ?? 60, first]); first = false;
  const t0 = Date.now(); while (Date.now() - t0 < 25000) { await p.waitForTimeout(500); if (!await p.evaluate(() => LDN.world.busy || LDN.city.relief.stores?.busy)) break; } await p.waitForTimeout(4000);
  out.views[c.name] = await p.evaluate(async () => {
    const r = LDN.renderer, gl = r.getContext(), px = new Uint8Array(4), T = [], real = r.render.bind(r); let spent = 0, n = 0;
    const tick = () => new Promise(q => requestAnimationFrame(q)); for (let i = 0; i < 20; i++) await tick();
    let last = performance.now(); for (let i = 0; i < 180; i++) { await tick(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const now = performance.now(); T.push(now - last); last = now; }
    T.sort((a, b) => a - b); return { median: +T[90].toFixed(1), p95: +T[171].toFixed(1), calls: r.info.render.calls, Mtris: +(r.info.render.triangles / 1e6).toFixed(2), geometries: r.info.memory.geometries, textures: r.info.memory.textures, heapMB: Math.round((performance.memory?.usedJSHeapSize || 0) / 1e6) };
  });
}
console.log(JSON.stringify(out, null, 1)); await g.close();
