// Writes docs/STATIONS.md, the list of every metro and FGC station with what stands in the game: node tools/transit/list.mjs
import fs from 'node:fs'; import { net, T } from '../../src/transit/timetable.js'; import { OWN } from '../../src/transit/special/list.js';
const at = p => new URL(`../../${p}`, import.meta.url), json = p => JSON.parse(fs.readFileSync(at(p))); await net(async n => json(`public/data/transit/${n}.json`));
const LINES = [['L1', ['L1']], ['L2', ['L2']], ['L3', ['L3']], ['L4', ['L4']], ['L5', ['L5']], ['L9 Nord', ['L9N']], ['L9 Sud', ['L9S']], ['L10 Nord', ['L10N']], ['L10 Sud', ['L10S']], ['L11', ['L11']], ['Funicular de Montjuïc', ['FM']], ['L6', ['L6']], ['L7', ['L7']], ['L8', ['L8']], ['L12', ['L12']], ['Funicular de Vallvidrera', ['FV']]];
const doors = Map.groupBy(json('public/data/transit/doors.json'), d => d[0]), URBAN = new Set(LINES.flatMap(l => l[1])), KIND = ['stairs', 'escalator', 'lift', 'door', 'door'];
const facts = id => json(`public/data/transit/stations/${id}.json`), cell = s => String(s ?? '').replace(/\s+/g, ' ').replaceAll('|', '/').trim(), badge = id => id.replace(/^(L\d+)[NS]$/, '$1');
const shape = f => [...new Set(f.parts.map(p => ({ side: 'side platforms', island: 'island platform', both: 'platforms on both sides', single: 'one platform', stacked: 'two floors of track' })[p.layout] || p.layout))].join(', ');
const down = s => { if (!s.inside) return 'by train (beyond the map)'; const n = {}; for (const d of doors.get(s.id) || []) n[KIND[d[4]]] = (n[KIND[d[4]]] || 0) + 1; return Object.entries(n).map(([k, v]) => `${v} ${v === 1 ? k.replace(/s$/, '') : k.endsWith('s') ? k : k + 's'}`).join(', '); };
const own = f => { const s = cell((f.own || []).find(q => !q.startsWith('('))); return s.length > 170 ? s.slice(0, 168).replace(/\s\S*$/, '') + ' …' : s; };
const seen = new Set(), out = []; let special = 0;
for (const [title, ids] of LINES) {
  const P = T.lines.filter(l => ids.includes(l.id)).flatMap(l => l.patterns).sort((a, b) => b.stops.length - a.stops.length)[0], S = [...new Set(P.stops.map(s => s.station))].map(id => T.stations.get(id));
  out.push(`\n## ${title}\n\n| Station | Other lines | Layout | Way down from the street | Built from | What makes it itself |\n|---|---|---|---|---|---|`);
  for (const s of S) { const f = facts(s.id), rest = [...new Set(s.lines.filter(l => URBAN.has(l) && !ids.includes(l)).map(badge))]; if (!seen.has(s.id) && OWN[s.id]) special++; seen.add(s.id); out.push(`| ${cell(s.name)} | ${rest.join(' ')} | ${shape(f)} | ${down(s)} | ${OWN[s.id] ? `[own file](../src/transit/special/${s.id}.js)` : 'survey and kit'} | ${own(f)} |`); }
}
const inside = [...seen].filter(id => T.stations.get(id).inside).length;
fs.writeFileSync(at('docs/STATIONS.md'), `# Every metro station\n\nWritten by \`node tools/transit/list.mjs\` from the survey, the timetable and the code; do not edit by hand.\n\n${seen.size} stations of the metro and of the FGC lines inside the city, ${inside} of them with ways down from the street of the game. The others lie beyond the edge of the map and are reached by train. ${special} have a file of their own; the kit builds the rest from their survey ([TRANSIT.md](TRANSIT.md), "A station"). Interchanges stand in the list of each of their lines.\n${out.join('\n')}\n`);
console.log(seen.size, 'stations', inside, 'inside', special, 'with a file of their own');
