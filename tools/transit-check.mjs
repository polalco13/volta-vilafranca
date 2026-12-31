// Is the timetable of the game that of the companies, and does everything move as a train can?
//   python3 -I tools/transit_truth.py <raw> public/data/transit/net.json work/truth.json
//   node tools/transit-check.mjs work/truth.json
import { readFileSync } from 'node:fs'; import { net, runs, departures, place, path, services } from '../src/transit/timetable.js'; import { read, midnight, dayAfter } from '../src/transit/clock.js';
const T = await net(async n => JSON.parse(readFileSync(new URL(`../public/data/transit/${n}.json`, import.meta.url)))), truth = JSON.parse(readFileSync(process.argv[2])); let bad = 0;
const fail = (what, n, some = []) => { if (n) bad++; console.log(n ? 'NO ' : 'yes', what, n ? `${n}: ${some.slice(0, 5).map(q => JSON.stringify(q)).join('  ')}` : ''); };

const ADDED = new Set(['fgc:aigues']), named = r => r.pattern.stops.map((s, i) => i).filter(i => !ADDED.has(r.pattern.stops[i].id)); // stops on request that no company names (CALLS in tools/transit.py)
{ // the same trips at the same second, at every stop
  const lost = [], extra = [], late = [], dep = []; let trips = 0, stops = 0, boards = 0, worst = 0; const kinds = {}, late2 = { rail: [0, 0, 0, 0], bus: [0, 0, 0, 0] };
  for (const m of truth) {
    const c = { day: m.day, s: m.s }, mine = new Map(), key = (op, line, ids, t) => `${op} ${line} ${ids} ${t}`; kinds[m.kind] = (kinds[m.kind] || 0) + 1;
    for (const r of runs(c)) { const u = c.s - r.base; if (u < 0 || u >= r.R.printed) continue; const k = key(r.line.op, r.line.id, named(r).map(i => r.pattern.stops[i].id), r.base); (mine.get(k) || mine.set(k, []).get(k)).push(r); }
    for (const [op, line, v] of m.runs) {
      trips++; const k = key(op, line, v.map(q => op + ':' + q[0]), v[0][2]), L = mine.get(k), i = L ? L.findIndex(r => v.every((q, i) => q[2] === null || Math.abs(r.base + r.R.dep[named(r)[i]] - q[2]) <= (r.R.late ? 340 : 1))) : -1; if (i < 0) { lost.push([m.day, m.s, op, line, v[0]]); continue; }
      const r = L.splice(i, 1)[0]; if (!L.length) mine.delete(k);
      v.forEach((q, j) => { const i = named(r)[j]; if (q[2] === null) return; stops++; const Z = late2[r.pattern.bus ? 'bus' : 'rail']; Z[0]++; if (r.R.late) { const e = Math.max(r.base + r.R.dep[i] - q[2], r.base + r.R.arr[i] - q[1]); if (e > 1) { Z[1]++; Z[2] = Math.max(Z[2], e); if (r.base + r.R.dep[i] - q[2] > 1) Z[3]++; } return; } const e = Math.max(Math.abs(r.base + r.R.dep[i] - q[2]), r.pattern.bus && i < v.length - 1 ? 0 : Math.abs(r.base + r.R.arr[i] - q[1])); worst = Math.max(worst, e); if (e > 1) late.push([op, line, q, e]); });
    }
    for (const L of mine.values()) for (const r of L) extra.push([m.day, m.s, r.id]);
    for (const id in m.departures) { const S = T.byId.get(id); boards++; const mineD = departures(S, c, 400).filter(d => d.s < m.s + 2200).map(d => [d.s, d.line.id]); for (const x of m.departures[id]) { const j = mineD.findIndex(d => d[1] === x[1] && d[0] - x[0] > -1 && d[0] - x[0] < 340); if (j < 0) dep.push([m.day, m.s, id, x]); else mineD.splice(j, 1); } }
  }
  console.log(truth.length, 'moments', JSON.stringify(kinds), trips, 'trips', stops, 'stops,', boards, 'boards, worst', worst.toFixed(3), 's'); fail('every trip of the companies is under way', lost.length, lost); fail('and no other', extra.length, extra); fail('within a second at every stop', late.length, late); for (const k in late2) { const Z = late2[k]; console.log(`   ${k}: ${Z[1]} of ${Z[0]} stops (${(Z[1] / Z[0] * 100).toFixed(2)} %) later than printed, by ${Z[2].toFixed(0)} s at most, because no vehicle could do it; at ${Z[3]} it also leaves later`); } fail('every departure stands on the boards', dep.length, dep);
}
{ // how they move: a whole weekday morning and a night, twice a second
  const jump = [], back = [], fast = new Map(), hard = new Map(), turn = [];
  for (const [day, from, len] of [['20270112', 8 * 3600, 900], ['20261225', 12 * 3600, 600], ['20270116', 86400, 600]]) {
    const was = new Map(); for (let s = from; s < from + len; s += .5) for (const r of runs({ day, s })) {
      const p = place(r), w = was.get(r.id); if (w && w.s === s - .5) { const d = Math.hypot(p.x - w.x, p.z - w.z), max = Math.max(r.v, w.v) * .5 + .35; if (r.m < w.m - .001) back.push([r.id, r.m, w.m]); if (d > max) jump.push([r.line.id, r.id, d, r.v]); if (!r.pattern.bus && Math.abs(((p.yaw - w.yaw + 9.42478) % 6.28319) - Math.PI) > .13) turn.push([r.line.id, r.m, p.yaw - w.yaw]); }
      was.set(r.id, { s, m: r.m, x: p.x, z: p.z, v: r.v, yaw: p.yaw });
    }
  }
  fail('nothing jumps', jump.length, jump); fail('nothing goes backwards', back.length, back); fail('no train turns sharply', turn.length, turn);
  let segs = 0, over = 0, busOver = 0, busSegs = 0; const worst = {}, brake = {};
  for (const R of T.profiles) if (R.arr) for (let i = 0; i < R.arr.length - 1; i++) { const L = R.P.line, bus = R.P.bus; bus ? busSegs++ : segs++; if (R.v[i] > L.limit + .3 || !R.a[i]) { bus ? busOver++ : over++; if (!bus && !(worst[L.id]?.[0] > R.v[i] * 3.6)) worst[L.id] = [Math.round(R.v[i] * 3.6), R.P.stops[i].name + ' > ' + R.P.stops[i + 1].name, R.arr[i + 1] - R.dep[i], Math.round(R.P.at[i + 1] - R.P.at[i])]; } if (!bus && R.a[i] > 1.3) brake[L.id] = [R.a[i].toFixed(2), R.P.stops[i].name, R.arr[i + 1] - R.dep[i], Math.round(R.P.at[i + 1] - R.P.at[i])]; }
  fail(`trains keep to the limit of their line (${segs} pieces)`, over, Object.entries(worst)); fail('and set off as a train can', Object.keys(brake).length, Object.entries(brake)); console.log('   buses over 60 km/h:', busOver, 'of', busSegs, 'pieces');
}
{ // room between trains on one track
  const close = new Map(); let least = 1e9;
  for (const [day, from, len] of [['20270112', 7.5 * 3600, 5400], ['20261225', 17 * 3600, 3600], ['20270116', 84600, 3600]]) for (let s = from; s < from + len; s += 5) {
    const by = new Map(); for (const r of runs({ day, s }, { kind: ['metro', 'rail', 'funicular'] })) { const u = s - r.base; if (u < 0 || u >= r.R.end) continue; const t = T.tracks[r.pattern.way], i = seg(t, r.m - r.line.length); for (const [p, a, b] of i) (by.get(p) || by.set(p, []).get(p)).push([a, b, r]); }
    for (const [p, L] of by) if (L.length > 1) { L.sort((a, b) => a[0] - b[0]); for (let i = 1; i < L.length; i++) { if (L[i][2] === L[i - 1][2]) continue; const d = L[i][0] - L[i - 1][1]; least = Math.min(least, d); if (d < 0) { const a = L[i][2], b = L[i - 1][2], k = [a.line.id, b.line.id].sort().join('/') + ' ' + (a.stop || b.stop || a.next[0].stop).name; const q = close.get(k) || [0, 0]; q[0]++; q[1] = Math.min(q[1], Math.round(d)); close.set(k, q); } } }
  }
  fail('no train runs into another', close.size, [...close].sort((a, b) => b[1][0] - a[1][0])); console.log('   least room', least.toFixed(0), 'm');
  function seg(t, m) { const W = path({ path: null, bus: false, way: t.id }); t.from ??= (() => { let a = lengthOf(t.tail); return t.pieces.map(p => { const q = [p, a]; a += lengthOf(p); return q; }); })(); const e = m + t.length, o = []; for (const [p, a] of t.from) { const l = lengthOf(p); if (e > a && m < a + l) o.push([p, Math.max(0, m - a), Math.min(l, e - a)]); } return o; }
}
function lengthOf(i) { const p = T.pieces[i]; if (p.len) return p.len; const s = v => { let a = 0, d = 0; return v.map(q => (d += a += q) / 100); }, x = s(p[0]), z = s(p[1]); let l = 0; for (let k = 1; k < x.length; k++) l += Math.hypot(x[k] - x[k - 1], z[k] - z[k - 1]); return p.len = l; }
{ // nor do any two trains of any line stand in one place: on single track, where lines join, at the ends
  const hit = new Map(); for (const [day, from, len] of [['20270112', 7.5 * 3600, 5400], ['20270112', 17 * 3600, 5400], ['20261225', 17 * 3600, 3600], ['20270116', 84600, 7200]]) for (let s = from; s < from + len; s += 6) {
    const cell = new Map(); for (const r of runs({ day, s }, { kind: ['metro', 'rail', 'funicular'] })) { const u = s - r.base; if (u < 0 || u > r.R.end) continue; for (let b = 2; b < r.line.length; b += 9) { const p = place(r, b), i = Math.floor(p.x / 4), j = Math.floor(p.z / 4); for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const [q, o] of cell.get((i + a) * 1e5 + j + c) || []) if (o !== r && Math.hypot(p.x - q.x, p.z - q.z) < 1.4 && Math.abs(p.y - q.y) < 2.5) { const k = [r.line.id, o.line.id].sort().join('/') + (r.dir === o.dir ? ' same way ' : ' facing ') + (r.stop || r.next[0].stop).name; hit.set(k, (hit.get(k) || 0) + 1); } const k = i * 1e5 + j; (cell.get(k) || cell.set(k, []).get(k)).push([p, r]); } }
  }
  const L = [...hit].sort((a, b) => b[1] - a[1]); fail('no two trains stand in one place', L.length, []); for (const q of L.slice(0, 24)) console.log('     ', q[0], q[1]);
}
{ // the clock
  const e = []; for (const t of [Date.UTC(2026, 11, 25, 11), Date.UTC(2026, 11, 26, 1, 30), Date.UTC(2027, 2, 28, 0, 30), Date.UTC(2027, 2, 28, 1, 30), Date.UTC(2027, 2, 28, 10), Date.UTC(2027, 9, 31, 0, 30), Date.UTC(2027, 9, 31, 10)]) { const c = read(t); if (Math.abs(midnight(c.day) + c.s * 1000 - t) > 1) e.push([t, c]); } const n = read(Date.UTC(2026, 11, 26, 1, 30)); if (n.day !== '20261225' || n.s !== 95400) e.push(n); const u = read(Date.UTC(2027, 2, 28, 10)); if (u.s !== 12 * 3600) e.push(u); fail('the clock keeps its days, also when the hour changes', e.length, e);
  const far = []; for (const op of ['tmb', 'fgc', 'amb']) for (let i = 0; i < 9; i++) if (!services(op, dayAfter('20280110', i)).length) far.push([op, i]); fail('days beyond the feeds have a service', far.length, far);
}
process.exit(bad ? 1 : 0);
