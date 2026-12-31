// The one clock of the city: the real time in Barcelona, second by second. Trains, buses, signs and light are pure functions of it.
// `day` is a service day as in the timetable, which ends about four in the morning: s passes 86400 for the last trains of the night.
import { emit } from '../play/bus.js'; import { BCN } from '../city.js';

const NIGHT = 4 * 3600, ZONE = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
/** The menu's times of day, in seconds since midnight. In Vilafranca the shops have opened by then. */
export const TIMES = { morning: (BCN ? 8.5 : 10) * 3600, noon: 12.5 * 3600, night: 22 * 3600, late: 3 * 3600 };

let shift = 0, base = null, last = 0, still = null; // shift: how far the city's time was moved from the real one, in ms
function wall() { if (still !== null) return still; // finer than Date.now(), which moves trains in steps of a millisecond; anchored anew when the computer has slept
  const p = performance.now(), d = Date.now(); if (base === null || Math.abs(base + p - d) > 500) base = d - p;
  return base + p;
}

/** For a camera that needs longer over a picture than the picture lasts: the clock stands and goes on only by step(), until hold(false). Then it runs on from where it is. */
export function hold(on = true) { if (on) { if (still === null) still = wall(); } else if (still !== null) { const t = still; still = null; shift += t - wall(); } }
export const step = seconds => { still += seconds * 1000; };

const offsets = new Map();
/** How many ms Barcelona is ahead of UTC at this moment. */
function ahead(t) {
  const k = Math.floor(t / 9e5); let o = offsets.get(k); if (o !== undefined) return o;
  const f = {}, u = k * 9e5; for (const p of ZONE.formatToParts(u)) f[p.type] = +p.value;
  o = Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute, f.second) - u; if (offsets.size > 99) offsets.clear(); offsets.set(k, o); return o;
}
const name = u => new Date(u).toISOString().slice(0, 10).replaceAll('-', ''), utc = day => Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8));
const midnights = new Map();
/** The moment (ms) from which the seconds of a service day count: twelve hours before its noon, as GTFS has it, so that days with a change of the hour come out right. */
export function midnight(day) { let m = midnights.get(day); if (m === undefined) { const n = utc(day) + 432e5; m = n - ahead(n - 36e5) - 432e5; midnights.set(day, m); } return m; }
export const dayAfter = (day, n = 1) => name(utc(day) + n * 864e5);
/** 0 Sunday to 6 Saturday. */
export const weekday = day => new Date(utc(day)).getUTCDay();

/** The service day and second of a moment in ms. */
export function read(t) { const day = name(t + ahead(t) - NIGHT * 1000); return { day, s: (t - midnight(day)) / 1000 }; }
/** Now, in the city. */
export const now = () => read(last = wall() + shift);
export const moment = () => wall() + shift;
export const isReal = () => Math.abs(shift) < 1;

const tell = why => emit('clock', { ...now(), why, real: isReal() });
/** Goes to a moment; the clock runs on from there. */
export function at(day, s, why = 'at') { shift = midnight(day) + s * 1000 - wall(); tell(why); }
export function skip(seconds) { shift += seconds * 1000; tell('skip'); }
export function real() { shift = 0; tell('real'); }

/** The day of the calendar in Barcelona, by the real clock. */
export const today = () => { const t = wall(); return name(t + ahead(t)); };
const LAT = 41.387 * Math.PI / 180, LON = 2.17, DEG = Math.PI / 180;
/** The sun's declination and how far a sundial is ahead of the clock (minutes), for a day of the year. */
const sundial = u => { const n = (u - Date.UTC(new Date(u).getUTCFullYear(), 0, 0)) / 864e5, g = 2 * Math.PI * (n - 81) / 364; return [.4093 * Math.sin(2 * Math.PI * (n - 81) / 365.25), 9.87 * Math.sin(2 * g) - 7.53 * Math.cos(g) - 1.5 * Math.sin(g)]; };
/** Sunrise, the sun's noon and sunset at Barcelona, in seconds since midnight, right within two minutes. */
export function sunTimes(day = today()) { const u = utc(day) + 432e5, [dec, eot] = sundial(u), h = Math.acos((-.01454 - Math.sin(LAT) * Math.sin(dec)) / (Math.cos(LAT) * Math.cos(dec))) / DEG * 240, noon = 43200 - eot * 60 - LON * 240 + ahead(u) / 1000; return { rise: noon - h, noon, set: noon + h }; }
/** Where the sun stands now: compass bearing and height in degrees. */
export function sun(t = moment()) { const [dec, eot] = sundial(t), H = ((t / 6e4 % 1440 + eot + LON * 4) / 4 - 180) * DEG, el = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(LAT) - Math.cos(dec) * Math.sin(LAT) * Math.cos(H)); return { az: (az / DEG + 360) % 360, el: el / DEG }; }
export const timeOf = place => place === 'golden' ? sunTimes().set - 2400 /* forty minutes before the sun is gone */ : TIMES[place];
/** The next day, from today on, that is this day of the week, 0 Sunday to 6 Saturday. */
export const coming = w => dayAfter(today(), (w - weekday(today()) + 7) % 7);
/** One of the menu's places: now, morning, noon, golden, night or late, on today's date or on the day given. */
export function go(place, day = today()) { if (place === 'now') real(); else at(day, timeOf(place), place); }

/** The hour of the day, 0 to 24, for the light. */
export const hour = () => { const t = wall() + shift; return (t + ahead(t)) / 36e5 % 24; };
/** Seconds of a service day as a clock shows them: 25:10 is 01:10. */
export const text = (s = now().s) => { const m = Math.floor(s / 60 + 1e-6); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
