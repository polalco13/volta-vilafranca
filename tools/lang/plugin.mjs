// Puts the Catalan texts of a town beside the English ones of the code while Vite builds or serves it. The sources stay as they are, so what is new in the original comes in without conflicts. See docs/LANGUAGE.md.
import fs from 'node:fs'; import path from 'node:path'; import { parseAst } from 'vite'; import { BCN, CITY } from '../../src/city.js';
const ROOT = path.resolve(import.meta.dirname, '../..'), DIR = path.join(ROOT, 'cities', CITY, 'lang/ca');
/** Every text: { 'src/ui.js': { English: Catalan } }. A text with gaps is written with {0}, {1} in both; { ca, in: 'ArrayExpression' } is said only there, where the same word is a key elsewhere in the file. */
export function book() { const B = {}; if (BCN || !fs.existsSync(DIR)) return B; for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort()) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')))) Object.assign(B[k] ??= {}, v); return B; }
/** The literals of a program that may be text: [node, English, gaps]. Names of properties, addresses of modules and directives are none. A regular expression that looks for a text of the screen is one too. */
export function literals(ast) {
  const out = [], see = (n, p, k) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { for (const c of n) see(c, p, k); return; }
    if (typeof n.type === 'string') {
      if (n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration' || n.type === 'ImportExpression' && n.source.type === 'Literal') return;
      if (n.type === 'TaggedTemplateExpression') { see(n.quasi.expressions, n, ''); return; }
      if (n.regex) { out.push([n, `/${n.regex.pattern}/${n.regex.flags}`, 0, p, k]); return; }
      if (n.type === 'Literal') { if (typeof n.value === 'string' && !(k === 'key' && !p.computed) && k !== 'source' && !(p.type === 'ExpressionStatement')) out.push([n, n.value, 0, p, k]); return; }
      if (n.type === 'TemplateLiteral') out.push([n, n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : '')).join(''), n.expressions.length, p, k]);
    }
    for (const q in n) if (q !== 'type' && q !== 'start' && q !== 'end') see(n[q], n, q);
  }; see(ast, null, ''); return out;
}
const GAP = /\{(\d+)(?:\|([^|{}]*)\|([^|{}]*))?\}|\{(de|a|per) (\d+)\}/g;
/** A Catalan text with gaps as fill() in src/lang.js wants it. */
export function pieces(s, gaps) { const out = []; let at = 0; for (const m of s.matchAll(GAP)) { const n = +(m[1] ?? m[5]); if (n >= gaps) continue; if (m.index > at) out.push(s.slice(at, m.index)); out.push(m[4] ? [n, m[4]] : m[2] !== undefined ? [n, m[2], m[3]] : n); at = m.index + m[0].length; } if (at < s.length) out.push(s.slice(at)); return out; }
/** The program with both languages, or null when none of its texts is in the book. */
export function both(code, words) {
  if (!words) return null; const edits = [];
  for (const [n, en, gaps, p] of literals(parseAst(code))) { let ca = words[en]; if (ca?.in) { if (p.type !== ca.in) continue; ca = ca.ca; } if (ca === undefined || ca === en) continue;
    if (!gaps) { edits.push([n.start, 0, ' (__CA ? ' + (n.regex ? ca : JSON.stringify(ca)) + ' : '], [n.end, 1, ')']); continue; }
    // the values are worked out once, in their old order; what stands inside them may hold texts of its own
    const X = n.expressions; edits.push([n.start, X[0].start - n.start, ` __fill(${JSON.stringify(n.quasis.map(q => q.value.cooked))}, ${JSON.stringify(pieces(ca, gaps))}, (`]);
    X.forEach((x, i) => edits.push([x.end, (i + 1 < X.length ? X[i + 1].start : n.end) - x.end, i + 1 < X.length ? '), (' : '))']));
  }
  if (!edits.length) return null;
  // insertions that close come before those that open at the same place
  const L = edits.map(([at, cut, text], i) => ({ at, cut: text === ')' ? 0 : cut, text, i, shut: text === ')' })).sort((a, b) => a.at - b.at || (b.shut - a.shut) || a.i - b.i);
  let out = '', at = 0; for (const e of L) { out += code.slice(at, e.at) + e.text; at = Math.max(at, e.at + e.cut); } return out + code.slice(at);
}
const HEAD = "import { CA as __CA, fill as __fill } from ";
/** For the script that stands in the page itself and imports nothing: src/cover. */
export const inPage = (f, js) => both(js, book()[path.relative(ROOT, path.resolve(f))]) ?? js;
/** The page: a small script says its texts in Catalan before it is seen. __CA and __fill of the cover's script come from here too. */
export function page(h) {
  if (BCN) return h; const W = book()['index.html'] || {}, lang = fs.readFileSync(path.join(ROOT, 'src/lang.js'), 'utf8').replace(/^export /gm, '').replace('const NAMES = null;', 'const NAMES = [];');
  const TONGUE = `<div class="tongue" role="group" aria-label="Llengua · Language"><button lang="ca" data-lang="ca">Català</button><button lang="en" data-lang="en">English</button></div>`, LOOK = '<style>.tongue { pointer-events: auto; position: absolute; z-index: 3; top: 24px; right: 24px; display: flex; gap: 2px; padding: 3px; border-radius: 22px; background: rgba(11,16,32,.72) } .tongue button { min-height: 32px; padding: 0 14px; border: 0; border-radius: 18px; font: 600 14px/1 inherit; font-family: inherit; color: #fff; background: none; cursor: pointer } .tongue button[aria-pressed=true] { color: #14161a; background: #fff } .tongue button:focus-visible { outline: 2px solid #ffd24a; outline-offset: 2px }</style>';
  return h.replace('</head>', () => LOOK + '\n</head>').replace('<div class="load keep cv">', m => m + '\n  ' + TONGUE).replace('<script>/*COVER*/</script>', () => `<script>\nconst [__CA, __fill] = (() => {${lang}\nreturn [CA, fill]; })();\nfor (const b of document.querySelectorAll('.tongue button')) { b.setAttribute('aria-pressed', String((b.dataset.lang === 'ca') === __CA)); b.onclick = () => { if (b.getAttribute('aria-pressed') === 'true') return; try { localStorage.setItem('volta-lang', b.dataset.lang); } catch {} location.reload(); }; }\nif (__CA) { document.documentElement.lang = 'ca'; const W = ${JSON.stringify(W).replaceAll('</', '<\\/')}; if (self.COVER_LINES) COVER_LINES = COVER_LINES.map(([k, t]) => [k, W[t] || t]); if (self.COVER_PICTURES) COVER_PICTURES = COVER_PICTURES.map(([f, t]) => [f, W[t] || t]); const T = document.createTreeWalker(document.getElementById('ui'), 5); for (let n; (n = T.nextNode());) if (n.nodeType === 3) { const s = n.data.trim(); if (W[s]) n.data = n.data.replace(s, () => W[s]); } else for (const a of ['aria-label', 'title', 'placeholder']) { const s = n.getAttribute(a); if (W[s]) n.setAttribute(a, W[s]); } }\n</script>\n<script>/*COVER*/</script>`);
}
/** src/lang.js with the names that have two forms: the first thing said of a sight, a house or a start of the town. */
async function names(code, W = {}) { globalThis.self ??= globalThis; const { SIGHTS, HOUSES, STARTS } = await import(`../../src/cities/${CITY}-places.js`), N = [...new Set([...SIGHTS, ...HOUSES, ...STARTS].map(q => q[0]))].filter(n => W[n]); return code.replace('const NAMES = null;', () => `const NAMES = ${JSON.stringify(N.map(n => [n, W[n]]))};`); }
/** A file of the code as the town gets it, or null when it stays as it is. */
export async function spoken(f, code, B) {
  if (BCN) return null; if (f === 'src/lang.js') return names(code, B[`src/cities/${CITY}-places.js`]);
  const t = f.endsWith('.js') && both(code, B[f]); return t ? HEAD + JSON.stringify(path.posix.relative(path.posix.dirname(f), 'src/lang.js').replace(/^(?!\.)/, './')) + ';\n' + t : null;
}
export const langPlugin = () => { let B = book(); return {
  name: 'lang', enforce: 'pre',
  async transform(code, id) { const t = await spoken(path.relative(ROOT, id.split('?')[0]), code, B); return t ? { code: t, map: null } : null; },
  transformIndexHtml: { order: 'pre', handler: page },
  configureServer(s) { s.watcher.add(DIR); s.watcher.on('change', f => { if (f.startsWith(DIR)) { B = book(); s.moduleGraph.invalidateAll(); s.ws.send({ type: 'full-reload' }); } }); },
}; };
