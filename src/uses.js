// What each building of the city is for: homes, offices, schools, hospitals, hotels ... The answer comes from public/data/uses.json, made by tools/uses.py from the Cadastre and OpenStreetMap.
// It decides which rooms stand behind the windows and when these are lit (src/facade/rooms.js, src/light/rhythm.js). Whoever builds houses for good waits for usesReady; without the file everybody lives everywhere.
import { PURPOSE } from './facade/rooms.js';
const HERE = import.meta.url, known = new Map();
function open(f) { for (const k in PURPOSE) { let n = 0; if (f[k]) for (const step of f[k].split('.')) known.set(n += parseInt(step, 36), PURPOSE[k]); } }
/** The purpose (PURPOSE) of the building with this number of the map; 0, a home, for those that nobody knows better. */
export const purposeOf = plot => known.get(plot) ?? PURPOSE.home;
/** Resolves to true when the file is there. Never fails. */
export const usesReady = (async () => {
  try {
    if (typeof window === 'undefined' && typeof process !== 'undefined') open(JSON.parse(process.getBuiltinModule('node:fs').readFileSync(new URL('../public/data/uses.json', HERE), 'utf8')));
    else { const r = await fetch('./data/uses.json'); if (!r.ok) throw new Error(r.status); open(await r.json()); }
    return true;
  } catch (e) { console.warn('no uses.json, every building is a home:', String(e.message ?? e)); return false; }
})();
