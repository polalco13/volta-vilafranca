// The rhythm of the day: who is at home, up, cooking or in bed at this hour, and what is open. Every window reads it, so that lights come on and go out one by one. See docs/LIGHT.md, "The rhythm of the lights".
import { Vector4 } from 'three';

/** What the people of the city of Barcelona do at the start of each hour, from 0 to 23, in per cent of everybody over ten on an average day.
 *  Idescat, Enquesta de l'ús del temps 2024 (idescat.cat/pub/?id=eut&n=22033). Figures too small to be published stand as 0. */
export const CITY = {
  asleep: [71.1, 88.3, 94.8, 97, 97.8, 97.2, 89.8, 70.4, 40.7, 19.8, 8, 4.2, 2.1, 1.5, 2.2, 6.9, 7.9, 4.2, 1.1, 0, 0, 1.1, 8.5, 35.1],
  eating: [5.6, 2.5, 0, 0, 0, 1.1, 6.1, 17.4, 25.4, 23, 16.9, 9.4, 5.7, 12, 34.7, 21.9, 9, 7.3, 7.5, 8.2, 16.6, 34.9, 19.8, 10.6],
  working: [1.6, 1.3, 0, 0, 0, 0, 1.3, 2.8, 12.2, 27.6, 34.4, 36.4, 37, 30.6, 21.5, 25.3, 27.1, 23, 17.7, 14, 9.1, 6, 4, 3.4],
  house: [.7, 0, 0, 0, 0, 0, .9, 3.5, 7.7, 12.5, 18.6, 20.9, 20.1, 21.5, 14.6, 10.8, 8.9, 11.8, 15.2, 17.1, 23.5, 17, 9.8, 3.1],
  social: [5.7, 2.6, 1, 0, 0, 0, 0, 0, 1.5, 3.1, 4.7, 6.8, 8.7, 9.4, 8.5, 9.3, 12.1, 12.3, 14.3, 16.5, 14.5, 10.4, 10.4, 8.7],
  hobbies: [1.6, .9, 0, 0, 0, 0, 0, 1.2, 2.3, 3.5, 5.8, 8.6, 11.4, 8.2, 3.6, 4.2, 7.4, 12.1, 16.1, 15.3, 9.5, 4.3, 4, 3.4],
  media: [11.3, 3.1, 1.3, 0, 0, 0, 0, .8, 1.4, 2.5, 4.2, 5.1, 6.3, 6.5, 5.5, 12.5, 18.1, 15.9, 13.9, 15.5, 15.2, 18.1, 39.2, 32.7],
  trips: [2.4, 1, 0, 0, 0, 0, 0, 3.3, 8.8, 8.1, 7.3, 8.6, 8.6, 10.2, 9.3, 9.2, 9.4, 13.4, 14.2, 13, 11.5, 8.3, 4.4, 3],
};
// Estimates, for the survey does not ask: the share of small shops, of bars and restaurants and of signs that are lit, of offices lit for the cleaners, and of rooms in use whose ceiling lamp is on rather than a smaller one. Pairs of hour and share; hours past 24 belong to the night before.
const SHOPS = [[4, .03], [7, .05], [8, .15], [9, .5], [10, .95], [19.5, .95], [20, .82], [20.5, .5], [21, .22], [21.5, .1], [22, .06], [28, .03]];
const BARS = [[4, .02], [6, .08], [7, .4], [9, .85], [12, .95], [22, .95], [23, .8], [24, .5], [25, .25], [26, .12], [27, .04], [28, .02]];
const SIGNS = [[4, .12], [7, .2], [9, .7], [10, .97], [20, .97], [21, .8], [22, .55], [24, .3], [26, .16], [28, .12]];
/** The same for rooms in buildings that are no homes: schools, hospitals, hotel guests in their rooms, public buildings, workshops. Estimates. */
const SCHOOLS = [[4, .01], [7.5, .05], [8, .6], [9, .95], [17, .9], [18, .45], [20, .2], [21, .05], [28, .01]];
const HEALTH = [[4, .35], [6.5, .45], [8, .9], [20, .85], [22, .6], [23.5, .4], [28, .35]];
const HOTELS = [[4, .04], [6, .1], [7.5, .35], [9, .3], [12, .15], [18, .3], [20, .45], [22.5, .5], [24, .3], [25.5, .12], [28, .04]];
const PUBLIC = [[4, .04], [7.5, .15], [9, .8], [19, .8], [20, .5], [21, .2], [22, .1], [28, .04]];
const WORKS = [[4, .05], [6, .2], [7, .7], [17, .7], [19, .35], [21, .15], [22, .1], [28, .05]];
const CEILING = [[4, .85], [20, .9], [21.5, .8], [22.5, .5], [24, .3], [28, .3]];
const CLEANERS = [[4, .03], [5, .06], [6, .14], [7.5, .14], [9, 0], [19, 0], [20, .1], [22, .12], [23.5, .05], [28, .03]];
const FEW = .05, BEDWARD = .6, LEAST_TRAFFIC = .3, BUSY_ROADS = 8.5;

const clamp01 = v => Math.min(1, Math.max(0, v));
const wrap = h => (h % 24 + 24) % 24;
/** The share, 0 to 1, of people who do this at hour h. */
const share = (what, h) => { const L = CITY[what], a = Math.floor(wrap(h)), t = wrap(h) - a; return (L[a] + (L[(a + 1) % 24] - L[a]) * t) / 100; };
const along = (L, h) => { const n = h < 4 ? h + 24 : h; let i = 0; while (i < L.length - 2 && n >= L[i + 1][0]) i++; const [a, u] = L[i], [b, v] = L[i + 1]; return u + (v - u) * clamp01((n - a) / (b - a)); };
/** The share of people who have gone to bed since the evening; the nap after lunch is left out. From five in the morning until the afternoon it is everybody, and `risen` says who is up again. */
const abed = h => { const n = wrap(h); return n >= 14 && n < 20 ? 0 : n >= 20 || n < 3 ? share('asleep', n) : n < 5 ? share('asleep', 3) + (1 - share('asleep', 3)) * (n - 3) / 2 : 1; };
const risen = h => { const n = wrap(h); return n < 4 || n >= 14 ? 0 : (1 - share('asleep', n)) * clamp01((n - 4) * 2); };

/** How often a living room, kitchen, bedroom, bathroom and study lie behind a window: roomOf() below, over all shapes of window on the street, and on the yard. */
const ROOMS = { street: [.54, .06, .3, .02, .08], yard: [.2, .35, .3, .15, 0] };
/** The part of all windows of homes that is lit in this state of the city: what the shader's atHome() comes to on average. side: 'street' or 'yard'. */
export function homesLit(s, side = 'street') {
  const up = Math.max(1 - s.soon, 0) + s.risen - Math.max(1 - s.soon, 0) * s.risen, turn = Math.max(0, s.soon - s.abed) + Math.max(0, s.risen - s.before), either = (a, b) => a + b - a * b;
  const [living, kitchen, bed, bath, study] = ROOMS[side];
  return s.home * (living * up * .92 + kitchen * up * s.kitchen + bed * either(turn, up * .2) + bath * either(turn * .5, up * .08) + study * up * .35);
}

/** The state of the city at hour h (0 to 24): shares from 0 to 1.
 *  walkers, traffic: people and cars about, against those of the day. home: at home; kitchen: of those up, in the kitchen; abed, soon: gone to bed, and gone within the next 36 minutes; risen, before: up again, and up again 36 minutes ago. */
export function rhythmAt(h) {
  const awake = Math.max(.02, 1 - share('asleep', h)), daytime = wrap(h) >= 8 && wrap(h) < 21;
  const s = {
    home: clamp01(1 - share('working', h) - .8 * share('social', h) - .5 * share('hobbies', h) - share('trips', h)),
    kitchen: clamp01(1.5 * (share('eating', h) + share('house', h)) / awake), abed: abed(h), soon: abed(h + BEDWARD), risen: risen(h), before: risen(h - BEDWARD),
    ceiling: along(CEILING, h), screens: Math.min(.7, share('media', h) / awake), walkers: daytime ? 1 : Math.max(FEW, Math.min(1, .05 + (share('trips', h) + .35 * share('social', h)) / .13)), offices: clamp01(share('working', h) / .37 + along(CLEANERS, h)), shops: along(SHOPS, h), bars: along(BARS, h), schools: along(SCHOOLS, h), health: along(HEALTH, h), hotels: along(HOTELS, h), open: along(PUBLIC, h), works: along(WORKS, h), signs: along(SIGNS, h),
    traffic: daytime ? 1 : Math.max(LEAST_TRAFFIC, Math.min(1, LEAST_TRAFFIC + (1 - LEAST_TRAFFIC) * share('trips', h) * 100 / BUSY_ROADS)),
  };
  s.lit = (homesLit(s) + homesLit(s, 'yard')) / 2; return s;
}

/** For the shaders: uHomes = home, kitchen, abed, soon. uWake = risen, before, 1 to light every window (test pictures only), mean share of lit homes. uTrade = offices, shops, bars, signs. uIndoors = ceiling lamps, workshops, screens. uPlaces = schools, hospitals, hotel rooms, public buildings. */
export const R = { uHomes: { value: new Vector4() }, uWake: { value: new Vector4() }, uTrade: { value: new Vector4() }, uIndoors: { value: new Vector4() }, uPlaces: { value: new Vector4() } };
/** The city as it is now. leaps: how often the clock has jumped by more than half an hour, as it does when another time is chosen in the menu. */
export const city = { leaps: 0 };
/** Sets the lights of the city to a state, or to an hour. */
export function beat(at) {
  if (typeof at === 'number') { const far = Math.abs(wrap(at - (city.hour ?? at) + 12) - 12); if (far > .5) city.leaps++; city.hour = at; }
  const s = Object.assign(city, { all: 0 }, typeof at === 'number' ? rhythmAt(at) : at);
  R.uHomes.value.set(s.home, s.kitchen, s.abed, s.soon); R.uWake.value.set(s.risen, s.before, s.all || 0, s.lit); R.uTrade.value.set(s.offices, s.shops, s.bars, s.signs); R.uIndoors.value.set(s.ceiling ?? .8, s.works ?? 0, s.screens ?? .2, 0); R.uPlaces.value.set(s.schools ?? 0, s.health ?? 0, s.hotels ?? 0, s.open ?? 0);
}
beat(21.5);

/** GLSL. A home is a number from 0 to 1 that all windows of one flat share, so that a flat goes to bed together; id is the window's own. */
export const RHYTHM = /* glsl */`
#ifndef RHYTHM_PARS
#define RHYTHM_PARS
uniform vec4 uHomes, uWake, uTrade, uIndoors, uPlaces; float rTurn = 0.; // 1 where atHome() found somebody going to bed or just up
float rNum(float a, float b) { return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }
/** 0 living room, 1 kitchen, 2 bedroom, 3 bathroom, 4 study, by the shape of the window (SHAPE in src/facade/rooms.js): small ones are bathrooms, wide ones and those that share a room are living rooms, kitchens look at the yard. */
float roomOf(float id, int shape) { float r = rNum(id, 8.7); return shape == 0 ? (r < .7 ? 3. : 1.) : shape == 1 ? (r < .1 ? 0. : r < .4 ? 1. : r < .85 ? 2. : 4.) : shape == 2 ? (r < .5 ? 0. : r < .92 ? 2. : 4.) : shape == 3 ? 0. : shape == 4 ? (r < .35 ? 1. : r < .5 ? 3. : r < .8 ? 2. : 0.) : r < .8 ? 0. : 2.; }
float atHome(float home, float room, float id) {
  float here = step(rNum(home, 1.7), uHomes.x), bed = rNum(home, 2.9), wake = rNum(home, 4.3), q = rNum(id, 5.1), risen = step(wake, uWake.x);
  float up = max(step(uHomes.w, bed), risen), turn = max(step(uHomes.z, bed) * step(bed, uHomes.w), risen * step(uWake.y, wake));
  rTurn = turn; float on = room < .5 ? up * step(q, .92) : room < 1.5 ? up * step(q, uHomes.y) : room < 2.5 ? max(turn, up * step(q, .2)) : room < 3.5 ? max(turn * step(q, .5), up * step(q, .08)) : up * step(q, .35);
  return max(here * on, uWake.z);
}
/** storey: a number of the office floor, whose people mostly leave together; three rooms in ten keep hours of their own. */
float atWork(float storey, float id) { return max(step(rNum(id, 6.3) < .7 ? rNum(storey, 3.1) : rNum(id, 7.9), uTrade.x), uWake.z); }
/** The same for any building that is no home; purpose: PURPOSE in src/facade/rooms.js. Hotel guests and wards put their lights out room by room, the others mostly storey by storey. */
float atPlace(int purpose, float storey, float id) {
  if (purpose == 1) return atWork(storey, id); float open = purpose == 2 ? uPlaces.x : purpose == 3 ? uPlaces.y : purpose == 4 ? uPlaces.z : purpose == 5 ? uTrade.y : purpose == 6 ? uIndoors.y : uPlaces.w, own = purpose == 3 || purpose == 4 ? 1. : .3;
  return max(step(rNum(id, 6.3) < own ? rNum(id, 7.9) : rNum(storey, 3.1), open), uWake.z);
}
/** At dusk each lamp comes on at its own degree of darkness, and at dawn it goes out the same way. */
float darkEnough(float id, float night) { float k = rNum(id, 9.4) * .55; return smoothstep(k, k + .1, night); }
#endif`;
