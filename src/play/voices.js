// Who may speak now, what they say, how it sounds from where you are, and the words over their head.
// The rules of a street that is lively and not noisy: one voice at a time, five seconds from one shout to the next, no line twice within four minutes.
import { H, under } from '../land.js';
import { Vector3 } from 'three'; import { project, clamp } from '../data.js'; import { SHORE } from '../life.js'; import { Channel } from '../sound/mixer.js';
import { CA } from '../lang.js'; import { ALL } from './lines.js'; import { english } from './english.js'; import { emit } from './bus.js';
export const GAP = 5, AGAIN = 240; const KEEP = 24, LOUD = 1.5, HOME = './data/voices/';
const WHO = { office_man: 'm', suit_man: 'm', builder: 'm', tourist_man: 'm', dad: 'm', polo_man: 'm', beach_man: 'm', waiter: 'm', guardia: 'm', sweeper: 'm', chore_man: 'm', runner_man: 'm', office_woman: 'f', dress_woman: 'f', linen_woman: 'f', hijab_woman: 'f', runner_woman: 'f', tourist_woman: 'f', mum: 'f', shopper_woman: 'f', boss_woman: 'f', beach_woman: 'f', beach_food: 'f', beach_masseuse: 'f', old_man: 'o', old_woman: 'w', student_f: 'y', student_m: 'y', skater: 'y', teen: 'y', biker_woman: 'y' };
/** Which voice of lines.js fits this person: m, f, o, w or y. */
export const voiceOf = p => WHO[p.id] || 'm';
// what is heard where: [latitude, longitude, metres, Catalan, Spanish, English]
const TALK = [[41.3835, 2.1722, 260, .15, .4, .45], [41.3806, 2.1740, 260, .15, .4, .45], [41.3780, 2.1762, 260, .15, .4, .45], [41.4036, 2.1744, 380, .15, .35, .5], [41.4020, 2.1565, 620, .68, .24, .08], [41.4350, 2.1900, 900, .66, .3, .04], [41.3995, 2.1215, 900, .68, .26, .06]].map(([a, b, ...r]) => [...project(a, b), ...r]);
const USUAL = [.42, .42, .16], BEACH = [.14, .4, .46], I = { ca: 0, es: 1, en: 2 };
export function tongues(x, z) { for (const [a, b, r, ...w] of TALK) if (Math.hypot(a - x, b - z) < r) return w; for (const [a, b] of SHORE) if (Math.hypot(a - x, b - z) < 300) return BEACH; return USUAL; }
const HE = new Set(['robbed-en-01', 'robbed-ca-02']); // these two say "he" of the thief

export class Voices {
  constructor({ sound, streets, camera, root }) {
    Object.assign(this, { sound, streets, camera, root }); this.t = 0; this.free = 0; this.said = new Map(); this.files = null; this.bufs = new Map(); this.busy = 0; this.queue = []; this.wish = []; this.log = []; this.k = 1; this.V = new Vector3();
    if (!document.getElementById('says')) { const s = document.createElement('style'); s.id = 'says'; s.textContent = '.says { position: absolute; left: 0; top: 0; max-width: 250px; width: max-content; text-align: center; padding: 6px 12px 7px; border-radius: 13px; background: var(--paper); color: var(--ink); box-shadow: 0 3px 12px #0006; transition: opacity .15s; will-change: transform } .says b { display: block; font: 700 17px/1.15 var(--font-sans) } .says i { display: block; font: 500 13px/1.2 var(--font-sans); opacity: .72; margin-top: 2px } .says:empty { display: none } .hunted { position: absolute; left: 0; top: 0; padding: 4px 10px 3px; background: var(--red); color: #fff; font: 700 17px/1.1 var(--font-sans); text-transform: uppercase; box-shadow: 0 2px 10px #0006; will-change: transform }'; document.head.append(s); }
    this.el = document.createElement('div'); this.el.className = 'says off'; this.el.append(document.createElement('b'), document.createElement('i')); root.append(this.el);
  }
  /** The list of spoken lines. Until there is one, there are only the words. */
  async load(home = HOME) { this.home = home; try { const r = await fetch(home + 'index.json'); if (r.ok) this.files = new Map((await r.json()).clips.map(c => [c.id, c])); } catch { /* no voices yet */ } return this; }
  dice() { const q = Math.sin(this.k++ * 91.17) * 43758.5453; return q - Math.floor(q); }
  /** May somebody start to speak? ahead: seconds from now. */
  open(ahead = 0) { return !this.dialogue && !this.now && this.t + ahead >= this.free; }
  /** Has this line been silent for long enough to be said again? */
  rested(l) { return this.t - (this.said.get(l.id) ?? -1e9) >= (l.again ?? AGAIN); }
  /** The line this person would say. thief: who the shout is about, if anybody. */
  choose(when, p, thief) {
    const who = p.voice || voiceOf(p), W = tongues(p.x, p.z), tour = p.C?.tags?.includes('tour'), he = !thief || 'mo'.includes(voiceOf(thief)) || thief.id === 'student_m'; let sum = 0, best = null;
    for (const l of ALL) { if (l.when !== when || l.who !== who || !this.rested(l) || (!he && HE.has(l.id)) || p.fits?.(l) === false) continue; const w = W[I[l.lang]] * (tour ? [.04, .5, 3][I[l.lang]] : who === 'o' || who === 'w' ? [1.4, 1.2, .3][I[l.lang]] : 1) * (this.bufs.has(l.id) ? 3 : 1); sum += w; if (this.dice() * sum < w) best = l; } return best;
  }
  /** Lets one of these people say something that fits the moment. L: whoever should speak rather, first. Returns the speaker, or null if nobody may or can. */
  say(when, L, o = {}) { if (!this.open()) return null; for (const p of L) { if (p.gone) continue; const l = this.choose(when, p, o.thief); if (l) { this.start(l, p); return p; } } return null; }
  /** The same, but it may wait its turn for so many seconds, and until then nobody else gets a word in. */
  soon(when, L, wait = 9, o = {}) { if (!this.say(when, L, o)) this.queue.push({ when, L, o, till: this.t + wait }); }
  start(l, p) {
    const f = this.files?.get(l.id), sec = f?.s || clamp(.9 + l.show.length * .055, 1.3, 4); this.now = { l, p, x: p.x, z: p.z, t: 0, sec, src: null }; this.said.set(l.id, this.t); this.free = this.t + Math.max(GAP, sec + .3);
    this.el.children[0].textContent = l.show; this.el.children[1].textContent = CA && l.lang === 'ca' ? '' /* it stands above */ : l.en || english(l.id); this.el.classList.remove('off'); this.log.push({ t: +this.t.toFixed(2), id: l.id, sec: +sec.toFixed(2), by: p.id || p.voice, x: Math.round(p.x), z: Math.round(p.z) }); if (this.log.length > 400) this.log.shift(); if (f) this.fetch(l.id);
    emit('shout', { id: l.id, when: l.when, lang: l.lang, who: l.who, text: l.show, x: p.x, z: p.z });
  }
  /** What may be said soon: [moment, person] pairs. Their clips are fetched beforehand, two at a time. */
  expect(pairs) { if (!this.files) return; this.wish = pairs; }
  async fetch(id) {
    const b = this.bufs.get(id); if (b) { this.bufs.delete(id); this.bufs.set(id, b); return; } if (this.busy > 2 || !this.sound.c || !this.files?.has(id)) return; this.busy++; for (const k of this.bufs.keys()) { if (this.bufs.size < KEEP) break; if (k !== this.now?.l.id) this.bufs.delete(k); } this.bufs.set(id, {});
    try { const r = await fetch(`${this.home}${id}.mp3`); if (!r.ok) throw new Error(id); const a = await this.sound.c.decodeAudioData(await r.arrayBuffer()); if (this.bufs.has(id)) this.bufs.set(id, { a }); } catch { this.bufs.delete(id); this.files.delete(id); } this.busy--;
  }
  /** One throat in the street. The clips are spoken close to the microphone: chest and breath are taken off, the more the further away, and a driver sounds through glass and tin. */
  throat(m) { const c = m.c, ch = this.ch = new Channel(m), G = this.gain = c.createGain(), f = (type, freq, q, g) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = freq; b.Q.value = q; b.gain.value = g; return b; }; this.chest = f('highpass', 170, .6, 0); this.bite = f('peaking', 2300, .8, 4); this.glass = f('lowpass', 15000, .5, 0); this.tin = f('peaking', 480, 1.6, 0); G.connect(this.chest).connect(this.bite).connect(this.glass).connect(this.tin).connect(ch.in); }
  /** Sends the clip through the street: its place, walls in between, and the echo. */
  sing(N) { const m = this.sound.m, b = this.bufs.get(N.l.id); if (!m || !b?.a || N.t > .6) return; if (this.ch?.m !== m) this.throat(m); const s = N.src = m.c.createBufferSource(), car = N.p.kind && N.p.kind !== 'scooter'; s.buffer = b.a; s.connect(this.gain); this.glass.frequency.value = car ? 1500 : 15000; this.tin.gain.value = car ? 6 : 0; this.gain.gain.value = car ? 1.25 : 1; N.fresh = 1; N.sec = Math.max(N.sec, N.t + b.a.duration); this.free = Math.max(this.free, this.t + b.a.duration + .3); this.hear(N, 0); s.start(); }
  hear(N, dt) {
    const E = this.sound.ears; if (!E || E.x === undefined) return; const q = E.hear(N.x, N.z, 7, 80); N.look = (N.look || 0) - dt; if (N.look <= 0) { N.look = .2; N.wall = this.streets.clear(E.x, E.z, N.x, N.z) ? 0 : 1; } const g = LOUD * q.gain * (1 - .55 * N.wall), low = Math.max(400, q.low * (1 - .7 * N.wall)), wet = .16 + .3 * N.wall + clamp(q.d / 45, 0, .55); this.ch.m.to(this.chest.frequency, 150 + clamp(q.d, 0, 40) * 6, .1);
    if (N.fresh) { N.fresh = 0; const c = this.ch; for (const [p, v] of [[c.in.gain, g], [c.lp.frequency, low], [c.wet.gain, wet]]) { p.cancelScheduledValues(0); p.value = v; p.was = v; } } this.ch.place(g, low, q.pan, wet);
  }
  hush() { try { this.now?.src?.stop(); } catch { /* it was over already */ } this.now = null; this.el.classList.add('off'); this.queue.length = 0; }
  update(dt) {
    this.t += dt; const N = this.now; if (N) { N.t += dt; if (!N.p.gone) { N.x = N.p.x; N.z = N.p.z; } if (!N.src && this.files) this.sing(N); if (N.src) this.hear(N, dt); if (N.t > N.sec) { this.now = null; this.el.classList.add('off'); } }
    const Q = this.queue; while (Q.length && (this.t > Q[0].till || (this.open() && (this.say(Q[0].when, Q[0].L, Q[0].o), true)))) Q.shift();
    if (this.files && this.wish.length && this.busy < 2) { const [w, p] = this.wish.shift(), who = p.voice || voiceOf(p); if (!p.gone && !ALL.some(l => l.when === w && l.who === who && this.bufs.has(l.id) && this.rested(l) && p.fits?.(l) !== false)) { const l = this.choose(w, p); if (l) this.fetch(l.id); } } // one that fits is enough
  }
  /** Something waits for its turn: small talk must hold its tongue. */
  get kept() { return this.queue.length > 0; }
  /** Where on the screen a place in the street is: [x, y, 0..1 size]; whoever is behind you or beside the picture is shown at its edge. */
  spot(x, y, z, pad = 120) { const c = this.camera, v = this.V.set(x, y + H(x, z) - under(c), z), e = c.matrixWorld.elements, d = Math.hypot(x - e[12], z - e[14]), back = (x - e[12]) * -e[8] + (z - e[14]) * -e[10] < .2, right = (x - e[12]) * e[0] + (z - e[14]) * e[2]; v.project(c); const w = innerWidth, h = innerHeight; if (back) return [right > 0 ? w - pad : pad, h * .55, 1]; return [clamp((v.x + 1) / 2 * w, pad, w - pad), clamp((1 - v.y) / 2 * h, 96, h * .8), clamp(1.25 - d / 45, .72, 1)]; }
  /** Moves the words with the head they belong to. Runs after the camera. */
  draw() { const N = this.now; if (!N) return; const [x, y, k] = this.spot(N.x, (N.p.tall || 1.95) + (N.p.y || 0), N.z, 140); this.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(2)})`; }
}
