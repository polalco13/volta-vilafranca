// Photographs the game from cameras given in the street frame of the block (or as solved photo cameras).
//   node cap.mjs <cams.json> <out folder> [--root <checkout>] [--time noon|morning|golden|night|late] [--rain] [--quality high|ultra] [--bare] [--w 1600 --h 1000] [--only name,name] [--places]
// A camera: { name, s, t, y, to: [s, t, y], fov } or { name, s, t, y, yaw, pitch, roll, fov, w, h }. s = metres up the street from Gran Via, t = metres to the right of its axis, y above the pavement's road.
// --places: writes <name>.xyz beside each picture: where in the world each second dot of it lies, two uint32 for width and height, the camera as three float32, then x, y, z as float32 from the lower left dot; and <name>.json with the places of the landmarks in it.
import fs from 'node:fs'; import path from 'node:path';
const a = process.argv.slice(2), val = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, has = k => a.includes('--' + k), ROOT = path.resolve(val('root', path.resolve(import.meta.dirname, '../..')));
const { play } = await import(path.join(ROOT, 'tools/game.mjs')), { unproject } = await import(path.join(ROOT, 'src/city.js'));
const { world } = await import('../../src/passeig/frame.js');
const cams = JSON.parse(fs.readFileSync(a[0])).filter(c => !val('only') || val('only').split(',').includes(c.name)), out = a[1]; fs.mkdirSync(out, { recursive: true });
const W = +val('w', 1600), H = +val('h', 1000), g = await play({ w: W, h: H, saved: { quality: val('quality', 'high') } }), { p } = g; console.log('loaded', g.loaded, 'ms');
await p.addStyleTag({ content: '#ui{display:none!important}' });
await p.evaluate(([time, rain, bare, quality]) => { LDN.ui.saved.rain = rain ? 1 : 0; LDN.play.day.choose(time); LDN.A.weather(); LDN.A.quality?.(quality); window.EMPTY = bare === 2; if (bare) { window.BARE = () => { LDN.scene.traverse(o => { const n = o.name || o.material?.name || ''; if (/^green:/.test(n) || window.EMPTY && (o.isInstancedMesh || /^(people|clutter|person)/.test(n))) o.layers.mask = 0; }); }; } }, [val('time', 'noon'), has('rain'), has('empty') ? 2 : has('bare') ? 1 : 0, val('quality', 'high')]);
let first = true;
for (const c of cams) {
  const [x, z] = world(c.s, c.t), [lat, lon] = unproject(x, z); let yaw = c.yaw, pitch = c.pitch ?? 0; if (c.to) { const [X, Z] = world(c.to[0], c.to[1]), d = Math.hypot(X - x, Z - z); yaw = Math.atan2(X - x, -(Z - z)) * 180 / Math.PI; pitch = Math.atan2(c.to[2] - c.y, d) * 180 / Math.PI; }
  if (c.w) await p.setViewportSize({ width: c.w, height: c.h });
  await p.evaluate(async ([lat, lon, y, yaw, pitch, fov, roll, first]) => { if (first) { LDN.go(lat, lon, yaw); await new Promise(r => setTimeout(r, 400)); } LDN.shot(lat, lon, y, yaw, pitch * Math.PI / 180, fov); LDN.camera.rotation.z = (roll || 0) * Math.PI / 180; await LDN.there?.(); }, [lat, lon, c.y, yaw, pitch, c.fov ?? 60, c.roll ?? 0, first]); first = false;
  const t0 = Date.now(); while (Date.now() - t0 < 25000) { await p.waitForTimeout(500); if (!await p.evaluate(() => LDN.world.busy || LDN.city.relief.stores?.busy)) break; } await p.waitForTimeout(+val('wait', 1800)); if (has('bare') || has('empty')) { await p.evaluate(() => window.BARE()); await p.waitForTimeout(700); }
  await p.screenshot({ path: path.join(out, c.name + '.png') }); if (has('places')) { fs.writeFileSync(path.join(out, c.name + '.xyz'), Buffer.from(await p.evaluate(places), 'base64')); fs.writeFileSync(path.join(out, c.name + '.json'), JSON.stringify(await p.evaluate(() => Object.fromEntries(LDN.world.marks.filter(m => m.near?.visible).map(m => [m.id, [m.x, m.y, m.z]]))))); } console.log(c.name, JSON.stringify(await p.evaluate(() => ({ calls: LDN.renderer.info.render.calls, Mtris: +(LDN.renderer.info.render.triangles / 1e6).toFixed(2) }))));
}
if (g.errors.length) console.log('ERRORS', [...new Set(g.errors)].slice(0, 8)); await g.close();
/** The place of each second dot. The game leaves out what the graphics card has not prepared yet, so the picture is taken again until something stands in it. */
async function places() {
  const T = await import('three'), { renderer, scene, camera } = LDN, w = Math.round(innerWidth / 2), h = Math.round(innerHeight / 2), target = new T.WebGLRenderTarget(w, h, { type: T.FloatType }), dots = new Float32Array(w * h * 4);
  const material = globalThis.PLACES ??= new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying vec3 at; void main() { vec4 q = vec4(position, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nq = modelMatrix * q; at = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: 'varying vec3 at; void main() { gl_FragColor = vec4(at, 1.); }' });
  for (let again = 0, last = -1, n = 0; again < 12 && (n < w * h * .2 || n !== last); again++) {
    const was = renderer.getRenderTarget(), shadow = renderer.shadowMap.autoUpdate; last = n; n = 0;
    scene.overrideMaterial = material; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.readRenderTargetPixels(target, 0, 0, w, h, dots); renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = shadow; scene.overrideMaterial = null;
    for (let i = 0; i < dots.length; i += 4) if (dots[i]) n++; await new Promise(r => setTimeout(r, 300));
  }
  target.dispose(); const out = new Float32Array(5 + w * h * 3); new Uint32Array(out.buffer).set([w, h]); out.set(camera.position.toArray(), 2); for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) out[5 + i * 3 + k] = dots[i * 4 + k];
  const bytes = new Uint8Array(out.buffer); let t = ''; for (let i = 0; i < bytes.length; i += 32768) t += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(t);
}
