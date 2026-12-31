// The language of the game. The texts stand in the code in English; tools/lang/plugin.mjs puts the Catalan ones of cities/<town>/lang/ca beside them when the town is built. See docs/LANGUAGE.md.
const KEY = 'volta-lang', saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const NAMES = null; // [English, Catalan] of the sights and houses that have two names. The build of a town that has a book of Catalan texts writes them in; without them there is only English
/** Whether the game speaks Catalan: a town with a book does, unless the player asked for English. A worker or a test has no page and speaks English. */
export const CA = !!NAMES && typeof document !== 'undefined' && saved() !== 'en';
/** Whether there is a choice. */
export const CHOICE = !!NAMES;
/** Changes the language. Many texts are made once, so the page starts again. */
export function speak(lang) { try { localStorage.setItem(KEY, lang); } catch {} location.reload(); }
const bare = x => String(x ?? ''), low = s => s.replace(/^(?:<[^>]*>|\*)+/, '').toLowerCase();
/** de, a and per before a name: del Grill, dels Monjos, d’Olot; al Grill, als Monjos. */
const JOIN = {
  de: x => { const s = bare(x), l = low(s); return /^els? /.test(l) ? 'd' + s.replace(/els? /i, m => m.toLowerCase()) : /^h?[aeiouàèéíòóú]/.test(l) && !/^(ia|ie|io|iu|hie|hia|ui|ue)[a-z]/.test(l) ? 'd’' + s : 'de ' + s; },
  a: x => { const s = bare(x); return /^els? /.test(low(s)) ? s.replace(/els? /i, m => m.toLowerCase().replace('e', 'a')) : 'a ' + s; },
  per: x => { const s = bare(x); return /^els? /.test(low(s)) ? s.replace(/els? /i, m => 'p' + m.toLowerCase()) : 'per ' + s; },
};
/** A text with gaps. en: the English pieces, with a gap after each; ca: pieces and gaps: a number is that value, [n, one, many] a word that goes with it, [n, 'de'] the value joined to its preposition. */
export function fill(en, ca, ...v) {
  let s = ''; if (!CA) { for (let i = 0; i < en.length; i++) { s += en[i]; if (i < v.length) s += v[i]; } return s; }
  for (const p of ca) s += typeof p === 'number' ? v[p] : typeof p === 'string' ? p : p.length === 3 ? (Number(v[p[0]]) === 1 ? p[1] : p[2]) : JOIN[p[1]](v[p[0]]);
  return s;
}
const MINE = new Map((NAMES || []).flatMap(([en, ca]) => [[en, CA ? ca : en], [ca, CA ? ca : en]]));
/** The name of a place in the language of the game, whichever it was written down in: a saved game and the marks of the map keep names. */
export const mine = name => MINE.get(name) ?? name;
let words;
/** The texts of a file of data (a mission, a film) in the language of the game. */
export async function said(data) {
  if (!CA) return data; words ??= fetch('./data/story-ca.json').then(r => r.ok ? r.json() : {}); const W = await words;
  const walk = (x, k) => typeof x === 'string' ? (SAYS.has(k) && W[x]) || x : Array.isArray(x) ? x.map(q => walk(q, k)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([q, w]) => [q, walk(w, q)])) : x;
  return walk(data);
}
const SAYS = new Set(['text', 'say', 'says', 'title', 'hint', 'name', 'note', 'small', 'line', 'lines', 'big', 'fail', 'poor', 'card']);
