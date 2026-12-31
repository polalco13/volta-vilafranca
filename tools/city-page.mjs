// The page and the data of a city that is not Barcelona, for vite.config.js and tools/serve.mjs. CITY=vilafranca chooses it; without it nothing here changes a byte. See docs/CITIES.md.
import fs from 'node:fs'; import path from 'node:path';
import { BCN, CITY, NAME } from '../src/city.js';
const ROOT = path.resolve(import.meta.dirname, '..');
/** What a city brings in place of the files in public/: cities/<name>/data and cities/<name>/cover. */
export const OWN = path.join(ROOT, 'cities', CITY);
const PAGES = {
  vilafranca: {
    title: 'Volta: fes una volta per Vilafranca', tag: 'per Vilafranca',
    about: 'Take a turn round Vilafranca del Penedès in your browser: the whole town and its vineyards in 3D, on foot, by bike, by car or as a pigeon.',
    search: 'A 3D cycling game set in Vilafranca del Penedès. Ride from the basilica and the human tower on Plaça de la Vila down the ramblas and out between the vines, on foot, by bike, by car or as a pigeon, at four times of day or in rain.',
    pictures: [['./cover/bike.webp', 'Basílica de Santa Maria'], ['./cover/walk.webp', 'The vines below Sant Pau'], ['./cover/pigeon.webp', 'Centre Vila']],
    lines: [[0, 'Unrolling the Penedès'], [.09, 'Planting 2,470 hectares of vines, row by row'], [.18, 'Raising the hills on both sides of the plain'], [.27, 'Hauling 52 metres of bell tower upright'], [.36, 'Turning the petals of the great rose'], [.45, 'Asking for silence: the tower goes up'], [.54, 'Tightening sashes. Ten times round'], [.63, 'Laying clay tiles on the old town'], [.72, 'Lining the ramblas with plane trees'], [.81, 'Putting the giants back in their corner'], [.9, 'Counting the catànies. One short'], [1, 'Som-hi! (Let’s go)']],
  },
};
/** index.html as this city shows it. */
export function cityHtml(h) {
  if (BCN) return h; const P = PAGES[CITY] || { title: 'Volta: ' + NAME, tag: 'per ' + NAME, about: `Take a turn round ${NAME} in your browser.`, search: `A 3D cycling game set in ${NAME}.` };
  h = h.replace(/<title>[^<]*<\/title>/, `<title>${P.title}</title>`).replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*"/g, `$1${P.about}"`).replace(/(<meta name="claude:search" content=")[^"]*"/, `$1${P.search}"`).replace(/(<span class="city-name">)[^<]*/, `$1${P.tag}`);
  if (fs.existsSync(path.join(OWN, 'cover/share.jpg'))) h = h.replace('content="./share.jpg"', 'content="./cover/share.jpg"').replace(/(<meta property="og:image:alt" content=")[^"]*"/, `$1${P.title}"`);
  return P.lines ? h.replace('</head>', () => `<script>COVER_LINES = ${JSON.stringify(P.lines)}; COVER_PICTURES = ${JSON.stringify(P.pictures)}</script>\n</head>`) : h;
}
/** src/city.js as the browser gets it, with the name of the city written in. */
export const named = code => code.replace("globalThis.process?.env?.CITY || 'barcelona'", JSON.stringify(CITY));
/** The file a city has of its own for an address of the site, such as data/land.json or cover/bike.webp, or null. */
export function own(rel) { if (BCN || !/^(data|cover)\//.test(rel)) return null; const f = path.join(OWN, path.normalize(rel)); return f.startsWith(OWN + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile() ? f : null; }
/** Drawn or measured for Barcelona's streets, and of no use anywhere else. */
const LEAVE = ['cover/reel.mp4', 'data/cells', 'data/atlas', 'data/ghosts', 'data/spawn', 'data/film-santa.bin.gz', 'agency', 'data/linus', 'data/pedralbes', 'data/ornaments', 'data/skins', 'data/itnig', 'data/fargues.json'];
const TYPES = { '.json': 'application/json', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
/** Models no street of this city shows: another city's landmarks and, without a harbour, the boats. Three quarters of the code, and once more in every worker. src/props.js asks Plaça de Francesc Macià for the shape of its island, so that one stays. */
let spare; const strangers = () => spare ??= (async () => { globalThis.self ??= globalThis; const { CAT } = await import('../src/models/index.js'); return new Set(Object.entries(CAT).filter(([id, { meta: m }]) => id !== 'placa_francesc_macia' && (m?.kind === 'landmark' ? (m.city || 'barcelona') !== CITY : m?.kind === 'boat')).map(([id]) => id)); })();
/** src/models/index.js without them. */
async function ours(code) { const out = await strangers(), gone = []; code = code.replace(/^import \* as (m\d+) from '\.\/(\w+)\.js';\n/gm, (all, m, id) => out.has(id) ? (gone.push(`${id}: ${m}`), '') : all); const drop = new Set(gone); return code.replace(/export const CAT = \{ (.*) \};/, (_, L) => `export const CAT = { ${L.split(', ').filter(q => !drop.has(q)).join(', ')} };`); }
/** For Vite: the name of the city in the code, its page, and its own files over those of public/. */
export const cityPlugin = () => ({
  name: 'city', enforce: 'pre',
  transform: async (code, id) => { const f = id.split('?')[0]; return f.endsWith('/src/city.js') ? { code: named(code), map: null } : !BCN && f.endsWith('/src/models/index.js') ? { code: await ours(code), map: null } : null; },
  transformIndexHtml: { order: 'pre', handler: cityHtml },
  configureServer(server) { server.middlewares.use((req, res, next) => { const f = own(decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '')); if (!f) return next(); res.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); res.setHeader('cache-control', 'no-store'); fs.createReadStream(f).pipe(res); }); },
});
/** In a finished build: Barcelona's own files out, the city's own in. */
export function cityFiles(out) { if (BCN) return; for (const f of LEAVE) fs.rmSync(path.join(out, f), { recursive: true, force: true }); for (const d of ['data', 'cover']) if (fs.existsSync(path.join(OWN, d))) fs.cpSync(path.join(OWN, d), path.join(out, d), { recursive: true }); }
