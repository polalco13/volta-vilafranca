// The light of the day. It follows the one clock of the city (src/transit/clock.js) and the true sun over Barcelona on that date. Only the meter of the hire still runs faster: one second at the screen is DAY.speed seconds of it.
import { TIMES, blend } from '../sky.js'; import { hour, sun, sunTimes, text, go, coming, now, moment } from '../transit/clock.js'; import { on } from './bus.js'; import { beat } from '../light/rhythm.js'; import { lightUp } from '../facade/homes.js';
export const DAY = { speed: 30 };
const ORIGIN = structuredClone(TIMES), FILM = /[?&]film/.test(globalThis.location?.search || '');
const STEP_MS = 10 * 60 * 1000;
const shadowTime = ms => Math.floor(ms / STEP_MS) * STEP_MS;
// Hours of a day in June, to which every other day is stretched (`june`).
// hour: where the sun stands (compass, height), which photograph of the sky hangs, and how the light is mixed from the four that src/sky.js knows
const PATH = [[0, 170, 40, 'night'], [5.6, 236, 24, 'night'], [6.2, 74, 3, 'golden'], [7, 82, 9, 'morning'], [8.5, 103, 20, 'morning'], [11, 138, 44, 'noon'], [13.5, 188, 56, 'noon'], [17, 254, 40, 'noon'], [18.8, 279, 21, 'golden'], [20.2, 294, 7, 'golden'], [20.9, 300, 3, 'golden'], [21.4, 104, 26, 'night'], [24, 170, 40, 'night']];
const MIX = [[0, 'night'], [5.6, 'night'], [6.2, 'golden'], [7.4, 'morning'], [9.5, 'morning'], [11.5, 'noon'], [16.8, 'noon'], [19, 'golden'], [20.8, 'golden'], [21.4, 'night'], [24, 'night']];
const lerp = (a, b, t) => a + (b - a) * t;
const find = (T, h) => { let i = 0; while (i < T.length - 2 && h >= T[i + 1][0]) i++; return [T[i], T[i + 1], Math.min(1, Math.max(0, (h - T[i][0]) / (T[i + 1][0] - T[i][0])))]; };
/** The hour of a June day whose light is that of this hour today: sunrise to sunrise, noon to noon, sunset to sunset. */
function june(h) { const { rise, noon, set } = sunTimes(now().day), T = [[0, 0], [rise / 3600 - .7, 5.6], [rise / 3600, 6.2], [noon / 3600, 13.5], [set / 3600, 20.9], [set / 3600 + .5, 21.4], [24, 24]], [a, b, t] = find(T, h); return lerp(a[1], b[1], t); }
/** Where the sun (or at night the moon) stands at this hour, and the light it gives. The place is that of the last full ten minutes. */
export function lightAt(h, true_ = sun(shadowTime(moment()))) {
  const local = shadowTime(Math.round(h * 36e5)) / 36e5;
  h = june(h); const [p, q, t] = find(PATH, h), jump = (p[3] === 'night') !== (q[3] === 'night'), key = jump && t >= .5 ? q[3] : p[3];
  const [a, b, m] = find(MIX, h), T = blend(ORIGIN[a[1]], ORIGIN[b[1]], m);
  if (key === 'night') {
    const [start, end, w] = find(PATH, june(local)), k = start[3] !== 'night' ? 1 : end[3] !== 'night' ? 0 : w;
    T.az = lerp(start[1], end[1], k); T.el = lerp(start[2], end[2], k);
  } else {
    T.az = true_.az; T.el = Math.max(3, true_.el); T.exp *= 1 + .3 * Math.max(0, 9 - T.el) / 9;
  }
  T.name = ORIGIN[key].name;
  if (jump) T.si *= Math.max(.03, Math.abs(t - .5) * 2); /* the sun goes down before the moon takes over: no shadow jumps while anything still casts one */ return [key, T];
}
/** The day of the week chosen in the menu of Vilafranca (src/vila/hours.js), or today. */
const dayOf = saved => saved.week === undefined ? undefined : coming(saved.week);
/** Before anything is drawn: sets the clock to the place chosen in the menu (`now` if none was) and gives the sky the light of that moment. */
export function wake(saved) { if (FILM) return; saved.clock ??= 'now'; go(saved.clock, dayOf(saved)); beat(hour()); const [key, T] = lightAt(hour()); saved.time = key; Object.assign(TIMES[key], T); }

export class Day {
  constructor(sky, saved) { this.sky = sky; this.saved = saved; this.key = saved.time; this.since = 9; this.lit = null; this.on = !FILM; on('clock', () => this.look(true)); }
  get hour() { return hour(); }
  get text() { return text(); }
  /** A place on the clock: now, morning, noon, golden, night, late. */
  choose(place) { this.saved.clock = place; if (place === 'now') delete this.saved.week; go(place, dayOf(this.saved)); }
  update(dt) {
    if (!this.on) return; if (this.saved.time !== this.key) { this.key = this.saved.time; this.choose(this.key); return; } // set from outside, by a tool
    this.since += dt; if (this.since < .5) return; this.since = 0; this.look(false);
  }
  look(all) {
    if (!this.on) return; beat(this.hour); lightUp(); const [key, T] = lightAt(this.hour), S = this.sky, L0 = this.lit, moved = !L0 || Math.abs(L0.az - T.az) + Math.abs(L0.el - T.el) > .25, other = !L0 || Math.abs(L0.exp - T.exp) + Math.abs(L0.si - T.si) / 9 + Math.abs(L0.night - T.night) > .02;
    if (all || key !== S.key || other) { this.lit = T; if (key !== this.key) { Object.assign(TIMES[this.key], ORIGIN[this.key]); this.key = this.saved.time = key; } Object.assign(TIMES[key], T); S.change(key); return; }
    if (moved && S.lean(T.az, T.el)) this.lit = { ...this.lit, az: T.az, el: T.el };
  }
}
