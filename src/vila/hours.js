// Vilafranca lives by the clock and the week: what is open now, the sign on each door, and the wait until it opens. The clock itself is the one of the whole city (src/transit/clock.js).
// Nothing here may stop a game: a closed door always offers to wait (E: the hour jumps to the opening), and as long as the mission of a place is not done somebody inside opens to her at any hour.
//   G.vila.hours.open('grill') -> true, false      .next('grill') -> { day, s }      .when('grill') -> 'open until 01:30', 'opens tomorrow at 10:00'      .gate(id) -> null while open, or { hint, go }      .wait({ day, s })
import { clamp } from '../data.js'; import { emit, on } from '../play/bus.js'; import { Signs } from './hours-signs.js';
import { now, at, dayAfter, weekday, sunTimes, text } from '../transit/clock.js';
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const BRIEF = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], WEEK = [1, 2, 3, 4, 5, 6, 0];
/** Hours of the day, days in English: after midnight they go on, 25.5 is half past one. Real where a source stands beside them (read in December 2026), else ESTIMATED: the usual hours of such a place here. mission: what its first visit is for (src/cities/vilafranca-missions.js). The signs themselves: hours-signs.js. */
export const PLACES = {
  // elgrillvilafranca.com/ca/contacte
  grill: { week: 'Tu-Th 19-25.5; Fr-Sa 18.5-27.33', mission: 'grill' },
  // days and beginnings: castellersdevilafranca.cat, "Entra a la colla"; the end is ESTIMATED
  figarot: { week: 'Mo 20-23.5; We 20.5-23.5; Fr 21.5-24.5', mission: 'colla' },
  // its wine bar, 12 to 22.30 every day: penedesturisme.cat; that the cellar keeps the same hours, and opens at ten, is ESTIMATED
  celler: { week: 'Mo-Su 10-22.5', mission: 'cellar' },
  casino: { week: 'Fr-Sa 22-28', mission: 'club' },
  cinema: { week: 'Th-Fr 18-24.5; Sa-Su 16.5-24.5', mission: 'cinema' },
  shop_cudie: { week: 'Mo-Sa 10-14 16.5-20.5; Su 10-14', mission: 'shop' },
  shop_xixona: { week: 'Mo-Su 11-23', mission: 'shop' },
  shop_celis: { week: 'Mo-Sa 7-14 16.5-20.5; Su 7-14.5', mission: 'shop' },
  shop_biciclera: { week: 'Tu-Fr 9-13.5 16.5-20; Sa 9-14', mission: 'shop' },
  shop_hill: { week: 'Mo-Sa 10-13.5 16.5-20.5', mission: 'shop' },
  shop_roig: { week: 'Mo-Fr 9.5-13.5 16.5-20.5; Sa 9.5-13.5', mission: 'shop' },
  shop_linies: { week: 'Tu-Sa 10-13.5 16.5-20', mission: 'shop' },
  // turismevilafranca.com, "El Mercat dels dissabtes": 8 to 14 h
  market: { week: 'Sa 8-14' },
};
/** 'Mo-Fr 10-14 17-20; Sa 10-14' -> for each day of the week, Sunday first, a list of [from, to] in seconds. */
export function parse(week) { const W = DAYS.map(() => []); for (const part of week.split(';')) { const [d, ...L] = part.trim().split(' '), [a, b = a] = d.split('-').map(q => WEEK.indexOf(SHORT.indexOf(q))); for (let i = a; i <= b; i++) W[WEEK[i]].push(...L.map(q => q.split('-').map(h => Math.round(h * 60) * 60))); } return W; }
for (const id in PLACES) PLACES[id].days = parse(PLACES[id].week);
const css = `.passing { position: fixed; inset: 0; display: grid; place-content: center; justify-items: center; gap: 6px; background: #0b0d10; color: #fff; opacity: 0; pointer-events: none; transition: opacity .3s; font-family: var(--font-sans); text-align: center } .passing b { font-size: clamp(64px, 11vw, 132px); line-height: 1; font-weight: 700; font-variant-numeric: tabular-nums } .passing span { font-size: 24px; font-weight: 600 }`;

export class Hours {
  constructor(G) { this.G = G; this.F = G.foot; this.crews = []; }
  start() {
    const G = this.G, s = document.createElement('style'); s.textContent = css; document.head.append(s); this.veil = document.createElement('div'); this.veil.className = 'passing'; this.veil.innerHTML = '<span></span><b></b>'; document.querySelector('canvas').after(this.veil); this.veil.setAttribute('aria-live', 'polite');
    G.ui.town = Object.assign(G.ui.town || {}, { week: row => row('Day', WEEK.map(d => [d, BRIEF[d]]), weekday(now().day), k => this.choose(+k)) });
    this.tags = (G.ui.moment?.times || []).map(([, b]) => { const i = document.createElement('i'); b.append(i); return i; }); /* the day of the week, beside the hour that is chosen */
    on('clock', () => this.look()); this.look(); this.timer = setInterval(() => this.look(), 900); this.signs = new Signs(this); this.signs.start().then(() => this.look()).catch(e => console.error('signs of the doors', e)); return this;
  }

  /** Saturday */
  get day() { return DAYS[weekday(now().day)]; }

  // ---- what is open
  /** The stretch of hours that runs now, or null. */
  span(id, { day, s } = now()) { const P = PLACES[id]; return P?.days[weekday(day)].find(([a, b]) => s >= a && s < b) || null; }
  /** Places that are not in the list have no hours: always open. */
  open(id) { return !PLACES[id] || !!this.span(id); }
  /** The next time it opens. */
  next(id, { day, s } = now()) { const P = PLACES[id]; for (let k = 0; P && k < 8; k++) { const d = dayAfter(day, k); for (const [a] of P.days[weekday(d)]) if (k || a > s) return { day: d, s: a }; } return null; }
  /** Friday at 22:00, tomorrow at 10:00, at 16:30. */
  say({ day, s }) { const t = now(), h = `at ${text(s)}`; return day === t.day ? h : day === dayAfter(t.day) && t.s < 86400 ? `tomorrow ${h}` : `${DAYS[weekday(day)]} ${h}`; }
  when(id) { if (!PLACES[id]) return ''; const o = this.span(id), n = !o && this.next(id); return o ? `open until ${text(o[1])}` : n ? `closed, opens ${this.say(n)}` : ''; }
  /** Has she still to be here for the first time? Then the hour does not matter. */
  first(id) { const m = PLACES[id]?.mission; return !!m && !this.G.play.missions?.done[m]; }
  /** What a door says and does while the place is closed. */
  gate(id) {
    if (this.open(id)) return null; if (this.first(id)) return { first: true, hint: 'It is closed, but there is somebody inside: knock' };
    const n = this.next(id); return { hint: `Closed. Wait until it opens ${this.say(n)}`, go: () => this.wait(n) };
  }

  /** The first visit, at an hour at which the place is closed. */
  let(o) { this.G.ui.toast('They let you in', `At this hour ${o.name} is closed, but this is your first time here. Its hours: ${this.words(o.id)}.`, '', 6000); }
  /** Tuesday to Thursday 19:00 to 01:30, Friday and Saturday 18:30 to 03:20 */
  words(id) { return (PLACES[id]?.week || '').split(';').map(q => { const [d, ...L] = q.trim().split(' '), [a, b] = d.split('-').map(k => SHORT.indexOf(k)); return `${b === undefined ? DAYS[a] : (b - a + 7) % 7 === 6 ? 'every day' : (b - a + 7) % 7 === 1 ? `${DAYS[a]} and ${DAYS[b]}` : `${DAYS[a]} to ${DAYS[b]}`} ${L.map(k => k.split('-').map(h => text(Math.round(h * 60) * 60)).join(' to ')).join(' and ')}`; }).join(', '); }

  /** Places in the street (src/people.js) that are only taken while something is open: the terrace of a bar. */
  staff(id, spots) { this.crews.push({ id, spots, on: false }); }
  crew(q, on) { const P = this.G.traffic.people; if (q.on === on || !P?.spots) return; q.on = on; for (const o of q.spots) { P.spots[on ? 'add' : 'take'](o, o.x, o.z, o.x, o.z); if (on) P.taken.delete(o.id); } if (!on) for (const p of P.p) if (q.spots.some(o => o.id === p.spot)) p.gone = 1; }

  // ---- the clock is moved
  /** A day of the week from the menu. While the clock runs with the real one, it takes the light of this hour. */
  choose(d) { const S = this.G.ui.saved, A = this.G.A; S.week = d; A.when(S.clock === 'now' ? S.time : S.clock); }
  /** Time goes by, behind a dark picture with a clock that runs: she stands where she stood. */
  async wait(to, note = '') {
    if (this.busy || !to) return; this.busy = true; const G = this.G, v = this.veil, [d, b] = v.children, t0 = now(), from = t0.s, len = (Date.UTC(+to.day.slice(0, 4), to.day.slice(4, 6) - 1, +to.day.slice(6)) - Date.UTC(+t0.day.slice(0, 4), t0.day.slice(4, 6) - 1, +t0.day.slice(6))) / 1000 + to.s - from; this.F.glide?.();
    const show = k => { const s = from + len * k, day = dayAfter(t0.day, Math.floor(s / 86400)); d.textContent = DAYS[weekday(day)]; b.textContent = text(Math.floor(s / 300) * 300 % 86400); }; show(0); v.style.opacity = 1; await new Promise(r => setTimeout(r, 320));
    const S = G.ui.saved; S.week = weekday(to.day); S.clock = this.place(to); at(to.day, to.s + 60, 'wait'); G.ui.save(); G.ui.moment?.show(); G.traffic.clear?.(); this.look(); const t1 = performance.now(), long = Math.min(1500, 700 + len / 100);
    await new Promise(r => { const f = () => { const k = clamp((performance.now() - t1) / long, 0, 1); show(1 - (1 - k) ** 3); k < 1 ? requestAnimationFrame(f) : r(); }; f(); }); b.textContent = text(to.s); d.textContent = DAYS[weekday(to.day)]; G.sound.one?.('knock', .08, { rate: 1.6 }); await new Promise(r => setTimeout(r, 420)); v.style.opacity = 0; this.busy = false; if (note) G.ui.toast(...note);
  }
  /** The next market day at ten, when all the stalls stand and the shops round it have opened. */
  saturday() { const n = this.next('market'); return this.wait({ day: n.day, s: 10 * 3600 }, ['Saturday, market day', 'The stalls stand until two, along Rambla de Sant Francesc. After that they are packed.', '', 5200]); }
  /** Which time of day of the menu comes nearest: what the game wakes up with after a reload. */
  place({ day, s }) { const { set } = sunTimes(day); return s < 11.5 * 3600 ? 'morning' : s < 15.5 * 3600 ? 'noon' : s < set + 900 ? 'golden' : 'night'; }

  // ---- the signs
  look() {
    const t = now(), w = weekday(t.day), tag = BRIEF[w]; for (const i of this.tags || []) if (i.textContent !== tag) i.textContent = tag;
    const L = Object.keys(PLACES).map(id => this.open(id)); if (L.join() !== this.was) { this.was = L.join(); emit('hours', {}); } for (const q of this.crews) this.crew(q, this.open(q.id)); this.signs?.write();
  }
}
