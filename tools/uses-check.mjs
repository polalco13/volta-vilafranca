// Do the buildings of the game know what they are for? Opens the game at places everybody knows and asks the wall that stands there; counts what is round them.
//   node tools/uses-check.mjs
import { play } from './game.mjs';
const PLACES = [['Hospital Clínic', 41.38900, 2.15310, 'health', 60], ['Hospital de Sant Pau, the new building', 41.4145, 2.1745, 'health', 70], ['Escola Industrial', 41.3882, 2.1480, 'school', 60], ['Pompeu Fabra, Ciutadella', 41.3893, 2.1905, 'school', 60], ['Hotel Avenida Palace', 41.38909, 2.16720, 'hotel', 30], ['Hotel Arts and Mapfre', 41.3872, 2.1965, 'hotel', 70], ['Offices, Diagonal at Glòries', 41.4041, 2.1905, 'office', 90], ['Homes in Gràcia', 41.40338, 2.15578, 'home', 25], ['Zona Franca', 41.3440, 2.1340, 'works', 120]];
const g = await play({ w: 640, h: 400, wait: 240000 }); g.p.setDefaultTimeout(240000); let missed = 0;
for (const [name, lat, lon, want, reach] of PLACES) {
  await g.p.evaluate(([a, b]) => LDN.go(a, b, 0), [lat, lon]); await g.p.waitForTimeout(12000);
  const r = await g.p.evaluate(async ([a, b, reach]) => { const { project } = await import('/src/city.js'), { PURPOSE } = await import('/src/facade/rooms.js'), names = Object.keys(PURPOSE), [x, z] = project(a, b), near = {}, all = {}; for (const c of LDN.city.relief.all()) for (const f of c.L) { const k = names[f.plot.purpose ?? 0]; all[k] = (all[k] || 0) + 1; if (Math.hypot(f.pts[0] - x, f.pts[1] - z) < reach) near[k] = (near[k] || 0) + 1; } return { near, all }; }, [lat, lon, reach]);
  const ok = r.near[want] > 0; if (!ok) missed++; console.log(ok ? 'ok  ' : 'MISS', name.padEnd(40), 'wants', want.padEnd(7), 'fronts near it', JSON.stringify(r.near), ' in the window of cells', JSON.stringify(r.all));
}
if (g.errors.length) console.log('ERRORS', g.errors.slice(0, 3)); await g.close(); console.log(missed ? `${missed} places are not what they should be` : 'every place is what it should be'); process.exit(missed ? 1 : 0);
