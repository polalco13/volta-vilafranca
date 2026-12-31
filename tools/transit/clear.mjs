// Does a train run through a floor, or a way through a street lift? node tools/transit/clear.mjs [station ...]: without names every metro station (five minutes). Prints the clashes, exits 1 if a train runs through 3 m of floor or more, or a way through a lift.
import fs from 'node:fs'; import { open } from '../chrome.mjs'; import { serve } from '../serve.mjs';
const LINES = new Set(['L1', 'L2', 'L3', 'L4', 'L5', 'L9N', 'L9S', 'L10N', 'L10S', 'L11', 'L6', 'L7', 'L8', 'L12']), LEAST = 3, named = process.argv.slice(2), net = JSON.parse(fs.readFileSync(new URL('../../public/data/transit/net.json', import.meta.url)));
const ids = named.length ? named : net.stations.filter(s => s.lines.some(l => LINES.has(l))).map(s => s.id), s = await serve(), g = await open('about:blank', { w: 320, h: 200 }), p = g.p; p.setDefaultTimeout(300000);
await p.goto(`http://127.0.0.1:${s.port}/index.html`); await p.waitForFunction(() => window.LDN?.below?.trains?.ready, null, { timeout: 240000 });

/** Where a train of any line would stand in a floor of the station: metres from the middle of the platform, height of the floor over the rail. */
const trains = async id => {
  const { T, track, point } = await import('/src/transit/timetable.js'), S = await LDN.below.need(id), F = S.floors, keep = F.now, hit = {}, o = {}, STEP = 1, HALF = 1.1, TOP = 3.4;
  for (const t of T.tracks) {
    const W = track(t.id), stop = t.stops.find(q => q.stop.station === id); if (!W.x.some((x, i) => i % 4 === 0 && Math.hypot(x - S.frame.x, W.z[i] - S.frame.z) < 330)) continue;
    for (let m = Math.max(0, t.stops[0].m - 36); m < t.stops.at(-1).m; m += STEP) {
      point(W, m, o); if (Math.hypot(o.x - S.frame.x, o.z - S.frame.z) > 320) continue;
      for (const zone of S.zones.keys()) { F.now = zone; const deep = [-HALF, 0, HALF].map(u => F.height(o.x + Math.cos(o.yaw) * u, o.z + Math.sin(o.yaw) * u, o.y + TOP - .6)).filter(h => h !== null && h > o.y - .25 && h < o.y + TOP); if (!deep.length) continue; const at = Math.round(m - (stop?.m ?? 0) + 43), q = hit[`${t.lines.join('/')} → ${T.stations.get(t.stops.at(-1).stop.station).name}`] ||= { n: new Set(), zones: new Set(), over: 9 }; q.n.add(at); q.zones.add(zone); q.over = Math.min(q.over, ...deep.map(h => h - o.y)); }
    }
  }
  F.now = keep; return Object.entries(hit).map(([train, q]) => ({ train, metres: q.n.size, from: Math.min(...q.n), to: Math.max(...q.n), over: +q.over.toFixed(2), zones: [...q.zones].slice(0, 6).join(' ') }));
};
/** The street lifts through whose cabin people would walk on their way to the platforms. */
const lifts = async id => {
  const S = await LDN.below.need(id), F = S.floors, hit = new Set(), keep = F.now; if (!S.parts) return [];
  for (const R of S.routes) {
    const P = R.pts, part = S.parts.find(q => q.zone === R.part) || S.well; if (!part || P[0].x === undefined) continue; F.now = R.zones[0]; const q = { x: P[0].x, z: P[0].z }; let y = part.y + S.frame.y;
    walk: for (let i = 1; i < P.length - 1; i++) for (let n = 0; Math.hypot(P[i].x - q.x, P[i].z - q.z) > .14; n++) {
      const d = Math.hypot(P[i].x - q.x, P[i].z - q.z); q.x += (P[i].x - q.x) / d * .12; q.z += (P[i].z - q.z) / d * .12; F.resolve(q, .28, y, w => w.gate); const h = F.height(q.x, q.z, y); if (h === null || n > 2400) break walk; y = h; F.tread(q.x, q.z, y);
      for (const L of S.lifts) { if (L.inner || Math.abs(y - L.y0 - S.frame.y) > 1) continue; const c = Math.cos(L.yaw), k = Math.sin(L.yaw), dx = q.x - L.x, dz = q.z - L.z; if (Math.abs(dx * c + dz * k) < 1.05 && Math.abs(dz * c - dx * k) < 1) hit.add(L.d.id); }
    }
  }
  F.now = keep; return [...hit];
};
let bad = 0; await p.evaluate(() => LDN.hold(true));
for (const id of ids) {
  const [T, L] = [await p.evaluate(trains, id), await p.evaluate(lifts, id)]; await p.evaluate(id => LDN.below.drop(id), id); const long = T.filter(q => q.metres >= LEAST); if (!long.length && !L.length) continue; bad++; console.log(id);
  for (const q of long) console.log(`   train ${q.train}: ${q.metres} m, ${q.from} to ${q.to} from the middle of the platform, floor ${q.over} m over the rail, zones ${q.zones}`); for (const l of L) console.log(`   lift ${l} stands in a way`);
}
console.log(`${ids.length} stations, ${bad} with a clash`); await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]); s.close(); process.exit(bad ? 1 : 0);
