// Finds where to stand for a picture of each landmark, and takes it: ghosts.json and ghosts/<id>.webp in the data of the city, the faint pictures of the album (src/play/ghosts.js).
//   node tools/ghosts.mjs [id ...] [--browsers 3]      no ids: every landmark. Run it after a landmark is added, moved or rebuilt.
//   node tools/ghosts.mjs --check [id ...]              takes no pictures: can every place still be walked to, and does the game name the landmark from there?
// Every place can be reached on foot, the lens is the one the game's camera starts with, and the game itself must name the landmark in the picture.
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
import { play } from './game.mjs'; import { DATA } from './serve.mjs';

const W = 360, H = 270, VIEW = { w: 1080, h: 810 }, EYE = 1.65, FOV = 60, PATIENCE = 90000;
/** Chosen by eye where the search finds a blank side or a tree: latitude, longitude, compass bearing and tilt in degrees. */
const BY_HAND = {
  ajuntament_bcn: [41.382755, 2.176828, 139, 8], basilica_merce: [41.379197, 2.179448, 24, 22], bunkers_carmel: [41.419332, 2.162105, -66, 1],
  casa_amatller: [41.391661, 2.16527, -125, 20], casa_batllo: [41.391783, 2.1651, -146, 15], cascada_ciutadella: [41.389295, 2.1866, 0, 8],
  casa_tarongers: [41.395609, 2.103748, 141, 9], castell_montjuic: [41.364571, 2.166717, -155, 8], correus: [41.381658, 2.181878, -83, 20], estadi_olimpic: [41.364301, 2.157634, -73, 5],
  ferrer_cajigal: [41.3922948, 2.1448039, -10, 9], francesc_macia_10: [41.3923848, 2.1448876, 65, 20],
  fundacio_miro: [41.367893, 2.159912, -4, 3], hospital_santa_creu: [41.381139, 2.171018, -102, 6], hotel_w: [41.369844, 2.189551, 156, 11],
  imax_port_vell: [41.378089, 2.183707, 144, 9], mercat_born: [41.385431, 2.183322, 42, 15],
  palau_musica: [41.387122, 2.1753, 0, 17], palau_nacional: [41.370391, 2.152264, 155, 14], palau_sant_jordi: [41.364703, 2.153425, -156, 0],
  park_guell: [41.413379, 2.153253, -46, 15], placa_reial_font: [41.379947, 2.175278, 0, 5], placa_rosa_dels_vents: [41.368287, 2.188354, 102, 2],
  pont_bac_de_roda: [41.415334, 2.19197, 24, 1], pont_vallcarca: [41.412106, 2.14416, -90, 11],
  prefectura_laietana: [41.386534, 2.175445, -111, 19],
  santa_maria_del_mar: [41.38338, 2.181706, 28, 34], santa_maria_del_pi: [41.38238, 2.173566, 127, 29], tibidabo_temple: [41.421418, 2.11921, -29, 22],
  torre_barcelona: [41.3932132, 2.1443257, 120, 14], torre_jaume_i: [41.37208, 2.179403, 90, 34],
  // Vilafranca: streets five metres wide, where the search ends up inside the house opposite
  casa_estadella: [41.348418, 1.699505, 163, 22], casa_galtes: [41.344021, 1.700845, 9, 18], casa_guasch: [41.346277, 1.700034, 24, 24], casa_jane: [41.345981, 1.697688, -7, 24],
  casa_quer: [41.346088, 1.698147, -110, 24], casa_serda: [41.34559, 1.697949, 91, 20], casa_torres_merce: [41.346647, 1.699614, -119, 22], fanals_santa_maria: [41.346717, 1.697762, -64, 20],
  casa_sole: [41.345971, 1.701973, 153, 12], magatzems_mory: [41.345895, 1.70336, 92, 18],
  sant_francesc: [41.34507, 1.697007, 101, 14], trinitat: [41.348016, 1.700114, 3, 16],
};
/** Too hidden or too small for a picture that anybody would know, or not to be reached on foot. */
const WITHOUT = new Set(['laberint_horta', 'miraestels', 'placa_fotovoltaica', 'port_vell_pavellons', 'santa_anna', 'temple_august']);
const args = process.argv.slice(2), check = args.includes('--check'); if (check) args.splice(args.indexOf('--check'), 1);
const at = args.indexOf('--browsers'), browsers = at < 0 ? 3 : +args.splice(at, 2)[1];
const folder = path.join(DATA, 'ghosts'), table = path.join(DATA, 'ghosts.json'); // of the city that CITY names
fs.mkdirSync(folder, { recursive: true });

/** Runs in the page. Places on foot round a landmark with a free line to it, best first and well apart. Heights count from the ground under the eye, for a landmark may stand on a hill. */
async function candidates([id, eye, fov]) {
  const { H: ground } = await import('/src/land.js'), S = LDN.streets, m = LDN.world.marks.find(q => q.id === id), half = fov * Math.PI / 360;
  const want = Math.min(320, Math.max(8, m.h * 1.05, m.r * 1.7)), found = [];
  const add = (x, z, least, cost) => {
    if (S.surface(x, z) < least || S.inside?.(x, z) || S.resolve({ x, z }, .5)) return;
    const d = Math.hypot(x - m.cx, z - m.cz); if (d < m.r * .5 + 5) return;
    const reach = Math.max(0, d - m.r - 2) / d, nx = (m.cz - z) / d * m.r, nz = -(m.cx - x) / d * m.r, rise = ground(m.cx, m.cz) - ground(x, z) - eye;
    const open = [-.6, 0, .6].filter(f => S.clear(x, z, x + (m.cx - x) * reach + nx * f, z + (m.cz - z) * reach + nz * f)).length;
    const pitch = Math.min(.75, Math.max(-.3, Math.atan2(m.h + rise, d) - half * .8, Math.atan2(m.h * .5 + rise, d) * .9));
    found.push({ x, z, d, pitch, yaw: Math.atan2(m.cx - x, z - m.cz), score: open * 30 - Math.abs(Math.log(d / want)) * 45 - cost });
  };
  for (let a = 0; a < 60; a++) for (const k of [.35, .5, .7, .85, 1, 1.25, 1.6, 2.1]) {
    const angle = a * Math.PI / 30, X = m.cx + Math.sin(angle) * want * k, Z = m.cz - Math.cos(angle) * want * k, g = S.nearest(X, Z, 30, 9); add(X, Z, 1, 12);
    if (g) for (const side of [1, -1, 0]) { const off = side * (S.w[g.e] / 2 + 1.4); if (side || S.rank[g.e] >= 7) add(g.x - g.dz * off, g.z + g.dx * off, side ? 1 : 0, 0); }
  }
  found.sort((a, b) => b.score - a.score); const kept = [];
  for (const q of found) { if (kept.length === 24) break; if (!kept.some(o => Math.hypot(o.x - q.x, o.z - q.z) < want * .22)) kept.push(q); }
  return kept;
}

/** Runs in the page. The place chosen by hand, in the form of a candidate. */
async function chosen([id, [lat, lon, bearing, tilt]]) {
  const { project } = await import('/src/city.js'), [x, z] = project(lat, lon), m = LDN.world.marks.find(q => q.id === id);
  return [{ x, z, d: Math.hypot(x - m.cx, z - m.cz), yaw: bearing * Math.PI / 180, pitch: tilt * Math.PI / 180, hand: true }];
}

/** Runs in the page. Which of these places can be walked to from a street: not the courtyards inside the blocks. */
function walkable(places) {
  const S = LDN.streets, STEP = 1.2, REACH = 260;
  const street = (x, z) => { const g = S.nearest(x, z, 12, 9); return !!g && g.d < S.w[g.e] / 2 + 1; };
  return places.map(q => {
    const seen = new Set(['0,0']), queue = [[0, 0]];
    for (let n = 0; n < queue.length; n++) {
      const [i, j] = queue[n], x = q.x + i * STEP, z = q.z + j * STEP; if (street(x, z)) return true;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const u = i + a, v = j + b, k = u + ',' + v, X = q.x + u * STEP, Z = q.z + v * STEP; if (seen.has(k) || Math.hypot(u, v) * STEP > REACH) continue; seen.add(k);
        if (S.surface(X, Z) >= 0 && !S.resolve({ x: X, z: Z }, .3) && S.clear(x, z, X, Z)) queue.push([u, v]);
      }
    }
    return false;
  });
}

/** Runs in the page. Looks from q and measures the landmark in the picture: draws the scene with it and without it, and looks at what changed. */
async function judge([id, q, eye, fov]) {
  const L = LDN, m = L.world.marks.find(o => o.id === id), C = L.camera, wait = ms => new Promise(r => setTimeout(r, ms)), { unproject } = await import('/src/city.js');
  L.hold(false); L.shot(...unproject(q.x, q.z), eye, q.yaw * 180 / Math.PI, q.pitch, fov); await wait(650);
  for (let i = 0; i < 40 && !m.near; i++) await wait(200);
  L.hold(true); await wait(40);
  const { H: ground } = await import('/src/land.js'), W = 160, T = 120, c = document.createElement('canvas'); c.width = W; c.height = T; const g = c.getContext('2d', { willReadFrequently: true }), canvas = L.renderer.domElement;
  const look = () => { for (let i = 0; i < 8; i++) L.finish.render(L.scene, C, L.sky.exposure); const w = Math.min(canvas.width, canvas.height * 4 / 3), h = w * 3 / 4; g.drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, W, T); return g.getImageData(0, 0, W, T).data; };
  const parts = [m.near, m.far].filter(Boolean), were = parts.map(o => o.visible), seen = look();
  const far = m.ids.map(([b, i]) => [b, i, b.getVisibleAt(i)]); parts.forEach(o => { o.visible = false; }); far.forEach(([b, i]) => b.setVisibleAt(i, false));
  const bare = look(); parts.forEach((o, i) => { o.visible = were[i]; }); far.forEach(([b, i, v]) => b.setVisibleAt(i, v)); look();
  let n = 0, detail = 0; const grey = o => seen[o] + seen[o + 1] + seen[o + 2];
  for (let y = 0; y < T - 1; y++) for (let x = 0; x < W - 1; x++) { const o = (y * W + x) * 4; if (Math.abs(seen[o] - bare[o]) + Math.abs(seen[o + 1] - bare[o + 1]) + Math.abs(seen[o + 2] - bare[o + 2]) < 36) continue; n++; detail += Math.min(120, Math.abs(grey(o) - grey(o + 4)) + Math.abs(grey(o) - grey(o + W * 4))); }
  const half = fov * Math.PI / 360, rise = ground(m.cx, m.cz) - ground(q.x, q.z) - eye, top = Math.tan(Math.atan2(m.h + rise, q.d) - q.pitch) / Math.tan(half), foot = Math.tan(Math.max(-1.2, Math.atan2(rise, q.d) - q.pitch)) / Math.tan(half), wide = m.r / q.d / (Math.tan(half) * 4 / 3);
  const box = Math.max(.002, Math.min(1, wide) * Math.max(.02, Math.min(1, top) - Math.max(-1, foot)) / 2), area = n / (W * T);
  const named = L.game.subjects(C).findIndex(s => s.id === id); L.hold(false);
  return { area, clear: Math.min(1, area / box), detail: detail / Math.max(1, n), named, whole: (top > .98 ? .3 : 1) * (wide > 1.15 ? .85 : 1) };
}

/** The best of the views, each measured against the others: the whole landmark, little in front of it, large, and not its blank side. */
function choose(views) {
  const L = views.filter(v => v.named >= 0 && (v.hand || v.area >= .025)), most = k => Math.max(...L.map(v => v[k])) || 1, clear = most('clear'), detail = most('detail');
  return L.map(v => ({ ...v, score: (v.clear / clear * .55 + Math.min(1, v.area / .28) * .45) * v.whole * (.55 + .45 * v.detail / detail) * (v.named ? .95 : 1) })).sort((a, b) => b.score - a.score)[0];
}

async function stage() {
  const g = await play(VIEW);
  await g.p.evaluate(() => { document.getElementById('ui').style.display = 'none'; LDN.A.quality('high'); LDN.A.traffic(0); });
  return g;
}

async function portrait(g, id) {
  const { p } = g;
  await p.evaluate(async id => { const { unproject } = await import('/src/city.js'), m = LDN.world.marks.find(q => q.id === id); LDN.shot(...unproject(m.cx, m.cz), 40, 0); await LDN.there(); for (let i = 0; i < 100 && !m.near; i++) await new Promise(r => setTimeout(r, 200)); /* only then its true size is known */ }, id);
  const found = BY_HAND[id] ? await p.evaluate(chosen, [id, BY_HAND[id]]) : await p.evaluate(candidates, [id, EYE, FOV]), open = await p.evaluate(walkable, found), kept = found.filter((_, i) => open[i]);
  if (!kept.length) return { why: 'nowhere to stand' };
  const views = []; for (const q of kept) views.push({ ...q, ...await p.evaluate(judge, [id, q, EYE, FOV]) });
  const best = choose(views);
  if (!best) return { why: `seen from nowhere: at most ${(Math.max(...views.map(v => v.area)) * 100).toFixed(1)} % of the picture, named ${views.filter(v => v.named >= 0).length} times of ${views.length}` };
  await p.evaluate(async ([q, eye, fov]) => { const { unproject } = await import('/src/city.js'); LDN.shot(...unproject(q.x, q.z), eye, q.yaw * 180 / Math.PI, q.pitch, fov); }, [best, EYE, FOV]);
  await p.waitForTimeout(1800);
  await sharp(await p.screenshot()).resize(W, H, { fit: 'cover' }).webp({ quality: 62, effort: 6 }).toFile(path.join(folder, id + '.webp'));
  return { spot: [Math.round(best.x * 10) / 10, Math.round(best.z * 10) / 10, Math.round(best.yaw * 100) / 100, Math.round(best.pitch * 100) / 100], area: best.area, d: best.d };
}

const first = await stage(), all = (await first.p.evaluate(() => LDN.world.marks.map(m => m.id))).filter(id => !WITHOUT.has(id)), odd = args.filter(id => !all.includes(id));
if (odd.length) { console.error('no such landmark: ' + odd.join(' ')); process.exit(1); }
const spots = fs.existsSync(table) ? JSON.parse(fs.readFileSync(table)) : {}, wanted = args.length ? args : check ? Object.keys(spots) : all, todo = [...wanted], failed = [], errors = [], started = Date.now();
for (const id in spots) if (!all.includes(id)) delete spots[id];
const save = () => fs.writeFileSync(table, JSON.stringify(Object.fromEntries(Object.keys(spots).sort().map(id => [id, spots[id]]))));
/** Looks at a place that is in the table already. */
async function inspect({ p }, id) {
  const [x, z, yaw, pitch] = spots[id], near = await p.evaluate(async ([id, x, z, yaw, pitch, eye, fov]) => {
    const { unproject } = await import('/src/city.js'), m = LDN.world.marks.find(q => q.id === id), wait = ms => new Promise(r => setTimeout(r, ms)), aim = () => LDN.shot(...unproject(x, z), eye, yaw * 180 / Math.PI, pitch, fov);
    aim(); await LDN.there(); aim(); for (let i = 0; i < 60 && !m.near; i++) await wait(200); await wait(300); return LDN.game.subjects(LDN.camera).some(s => s.id === id);
  }, [id, x, z, yaw, pitch, EYE, FOV]);
  const [open] = await p.evaluate(walkable, [{ x, z }]), why = [!open && 'cannot be walked to', !near && 'the game does not name it'].filter(Boolean).join(', ');
  return why ? { why } : { spot: spots[id] };
}
/** Works through what is left. A browser that takes too long over one landmark is replaced, and the landmark is tried once more. */
async function work(g) {
  const again = new Set();
  for (let id; (id = todo.shift());) {
    let clock; const r = await Promise.race([(check ? inspect : portrait)(g, id).catch(e => ({ why: e.message.split('\n')[0] })), new Promise(ok => { clock = setTimeout(ok, PATIENCE, { late: true }); })]); clearTimeout(clock);
    if (r.late) { errors.push(...g.errors); g.close().catch(() => {}); g = await stage(); if (!again.has(id)) { again.add(id); todo.push(id); continue; } r.why = 'took too long'; }
    if (!r.spot) failed.push(`${id}: ${r.why}`); if (check) continue; if (r.spot) spots[id] = r.spot; else delete spots[id]; save();
    console.log(`${((Date.now() - started) / 1000).toFixed(0)}s ${id} ${r.spot ? `${(r.area * 100).toFixed(0)} % of the picture from ${r.d.toFixed(0)} m` : r.why}`);
  }
  errors.push(...g.errors); await g.close();
}
await Promise.all([work(first), ...Array.from({ length: Math.min(browsers, wanted.length) - 1 }, async () => work(await stage()))]);
if (check) { console.log(failed.length ? 'WRONG\n' + failed.join('\n') : `all ${wanted.length} places are good`); process.exit(failed.length ? 1 : 0); }
save(); for (const f of fs.readdirSync(folder)) if (!spots[f.replace('.webp', '')]) fs.unlinkSync(path.join(folder, f));
console.log(`${Object.keys(spots).length} of ${all.length} landmarks have a picture`); if (failed.length) console.log('WITHOUT\n' + failed.join('\n'));
const said = [...new Set(errors)]; if (said.length) console.log('ERRORS', said.slice(0, 5)); process.exit(0);
