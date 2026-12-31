import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, renameSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { zip } from './tools/zip.mjs';
import { COUNT } from './tools/count.mjs';
import { publicCopy } from './tools/open.mjs';
import { HOLD } from './tools/hold.mjs';
import { BCN, NAME } from './src/city.js';
import { cityFiles, cityPlugin, OWN } from './tools/city-page.mjs';
import { inPage, langPlugin } from './tools/lang/plugin.mjs';
// Hosts tell browsers to keep files, so every name carries a fingerprint of what is inside: an update is seen at once, and what has not changed is not fetched again.
const prints = d => readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap(e => e.isDirectory() ? prints(`${d}/${e.name}`) : e.name[0] === '.' ? [] : [`${d}/${e.name} ` + createHash('sha256').update(readFileSync(`${d}/${e.name}`)).digest('hex')]);
// A city's own files lie in the same folder and are not counted: deploy/vilafranca.sh has the browser ask after those each time, so that a new version of the town does not fetch 40 MB of people, cars and textures again.
const DATA = () => 'data-' + createHash('sha256').update([...prints('public/data'), readFileSync('tools/zip.mjs', 'utf8')].join('\n')).digest('hex').slice(0, 10);
function start(html) {
  const tag = /<script type="module"(?: crossorigin)? src="(\.\/assets\/app-[\w-]+\.js)"><\/script>\s*/;
  const [, app] = html.match(tag);
  const script = `(async () => { ${COUNT}
  ${HOLD}
  const fail = message => {
    const ui = document.getElementById('ui');
    ui.innerHTML = '<div class="err" role="alert"><h1>${NAME} could not load</h1><p></p></div>';
    ui.querySelector('p').textContent = message;
  };
  if (!self.DecompressionStream) return fail('This browser is too old for the ride. Please update it, or try another one.');
  try { await import('${app}'); }
  catch (e) { console.error(e); fail('Check your connection, then reload the page.'); }
})();`;
  return html.replace(tag, '').replace('</body>', () => `<script>${script}</script>\n</body>`);
}
/** The cover's own script stands in the page itself, before anything is loaded: a file and all it imports, one after the other, without the words `import` and `export`. Their names must not meet: the build stops if they do. */
const plain = (f, had = new Set()) => { if (had.has(f)) return ''; had.add(f); const js = inPage(f, readFileSync(f, 'utf8').replaceAll('\r\n', '\n')); return [...js.matchAll(/^import .* from '([^']+)';$/gm)].map(m => plain(join(dirname(f), m[1]), had)).join('') + js.replace(/^import .*;\n/gm, '').replace(/^export (?=const|let|function|async|class)/gm, '') + '\n'; };
function freshData() {
  let name, out; const swap = code => code.includes('./data/') ? { code: code.replaceAll('./data/', `./${name}/`), map: null } : null;
  return { name: 'fresh-data', apply: 'build', configResolved(c) { out = c.build.outDir; name = DATA(); }, renderChunk: swap,
    async closeBundle() { if (!existsSync(`${out}/data`)) return; /* the build has failed already: let its own error be seen */ cityFiles(out); renameSync(`${out}/data`, `${out}/${name}`); const [a, b] = await zip(`${out}/${name}`); console.log(`data: ${(a / 1e6).toFixed(1)} MB zipped to ${(b / 1e6).toFixed(1)} MB`); } };
}
function serveOpenSource(server) {
  server.middlewares.use((req, res, next) => {
    req.url = req.url.replace(/^\/open-source\/?(?=\?|$)/, '/open-source.html');
    next();
  });
}
// Relative paths, so the build can be hosted from any folder.
export default defineConfig({
  base: './', server: { port: 5199, strictPort: true }, build: { modulePreload: false, chunkSizeWarningLimit: 1200, rollupOptions: { output: { entryFileNames: 'assets/app-[hash].js', assetFileNames: 'assets/app-[hash][extname]' } } },
  // REPO_URL (such as https://github.com/you/barcelona) puts "Open the repository" on the card at the edge of the city; without it the line is left out.
  define: { __REPO_URL__: JSON.stringify((process.env.REPO_URL || '').trim().replace(/\/+$/, '')) },
  // Link previews need the full web address of the picture. Set SITE_URL (such as https://example.com) when building.
  worker: { plugins: () => [cityPlugin()] },
  plugins: [cityPlugin(), langPlugin(), { name: 'open-source-page', configureServer: serveOpenSource, configurePreviewServer: serveOpenSource }, publicCopy(), freshData(), { name: 'start', apply: 'build', transformIndexHtml: { order: 'post', handler: start } }, { name: 'cover', transformIndexHtml: { order: 'pre', handler: h => h.replace('/*COVER*/', () => { const js = `(() => {\n${plain('src/cover/cover.js')}\n})()`; new Function(js); return js.replaceAll('</', '<\\/'); }) } }, /* in the page itself: it is there before anything has loaded */ { name: 'plain-tags', enforce: 'post', transformIndexHtml: h => { const site = (process.env.SITE_URL || '').trim().replace(/\/+$/, ''); h = h.replace(/ crossorigin(?=[ >])/g, ''); return site ? h.replace(/(<meta property="og:image" content=")\.\/([^"]*)"/, `$1${site}/$2"`).replace('</head>', `<meta property="og:url" content="${site}/">\n</head>`) : h; } }],
});
