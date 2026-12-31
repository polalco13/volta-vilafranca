// The rooms that tools/blender/rooms.py bakes for the windows, and who uses which. Plain data and sums, for the game, the shaders (homes.js) and the tools alike.

/** What a building is for: Plot.purpose. */
export const PURPOSE = { home: 0, office: 1, school: 2, health: 3, hotel: 4, shop: 5, works: 6, public: 7 };
/** When a building was built: Plot.epoch. old: before 1940, middle: to 1979, late: since. */
export const ERA = { old: 0, middle: 1, late: 2 }, eraOf = year => year < 1940 ? 0 : year < 1980 ? 1 : 2;

/** Kinds of rooms. The first five are roomOf() in src/light/rhythm.js; a hall is a living room so wide that several windows of a flat look into it. */
export const KIND = Object.fromEntries('living kitchen bedroom bathroom study hall office meeting classroom ward hotel corridor shopfloor workshop'.split(' ').map((k, i) => [k, i]));
/** Every baked room in the order of the sheets: [name, kind, half its width in metres, first era, last era]. Rooms of one kind stand together, from old to late, so that each era has an unbroken run of them. */
export const ROOMS = [
  ['living2', 'living', 2, 0, 0], ['living3', 'living', 2, 0, 1], ['living4', 'living', 2, 1, 2], ['living1', 'living', 2, 1, 2],
  ['kitchen2', 'kitchen', 2, 0, 1], ['kitchen1', 'kitchen', 2, 0, 2],
  ['bedroom2', 'bedroom', 2, 0, 0], ['bedroom3', 'bedroom', 2, 0, 2], ['bedroom1', 'bedroom', 2, 1, 2],
  ['bathroom2', 'bathroom', 2, 0, 1], ['bathroom1', 'bathroom', 2, 0, 2],
  ['study1', 'study', 2, 0, 2],
  ['hall1', 'hall', 3.5, 0, 0], ['hall2', 'hall', 3.5, 0, 1], ['hall3', 'hall', 3.5, 1, 2],
  ['office1', 'office', 3.5, 0, 2], ['meeting1', 'meeting', 3.5, 0, 2], ['classroom1', 'classroom', 3.5, 0, 2], ['ward1', 'ward', 3.5, 0, 2],
  ['hotel1', 'hotel', 2, 0, 2], ['corridor1', 'corridor', 3.5, 0, 2], ['shopfloor1', 'shopfloor', 3.5, 0, 2], ['workshop1', 'workshop', 3.5, 0, 2],
];
export const NAMES = ROOMS.map(r => r[0]);
/** The run of rooms for a kind and an era: [first, how many]. A kind that has no room yet borrows the study's. */
export const run = (kind, era) => { const L = ROOMS.map((r, i) => [r, i]).filter(([r]) => KIND[r[1]] === kind && era >= r[3] && era <= r[4]).map(q => q[1]); return L.length ? [L[0], L.length] : [NAMES.indexOf('study1'), 1]; };
/** Which rooms a building that is no home has, with their shares: PURPOSE -> [[kind, share], ...]. */
export const MAKEUP = { office: [['office', .7], ['meeting', .2], ['corridor', .1]], school: [['classroom', .8], ['corridor', .2]], health: [['ward', .7], ['office', .15], ['corridor', .15]], hotel: [['hotel', .95], ['corridor', .05]], shop: [['shopfloor', .8], ['office', .2]], works: [['workshop', .8], ['office', .2]], public: [['office', .6], ['meeting', .25], ['corridor', .15]] };
/** SIZE: dots of one picture, whatever the width of its room. TALL, DEEP: metres. EYE: how far in front of the glass the pictures were taken from. RANGE: the brightest light that a picture can hold; the mean is 1. */
export const SIZE = [480, 360], TALL = 3, DEEP = 4.2, EYE = 5, RANGE = 8;

/** A number from 0 to 255 for a window (which bay) or a flat (FLAT + which) of a storey. The same sum stands in BULBS (homes.js) in whole numbers, so that the walls and the balconies in front of them speak of the same room. */
export const FLAT = 900;
export const mixed = (house, which, storey) => { let h = Math.imul(house, 374761393) + Math.imul(which, 668265263) + Math.imul(storey, 2246822519) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) & 255; };
/** How many flats share the n windows of a storey on one side of a house, and which of them window i belongs to. */
export const flatOf = (i, n) => Math.floor(i * Math.max(1, Math.floor((2 * n + 3) / 6)) / n);
/** The shape of a window decides what lies behind it: small or high up, with a sill, down to the floor, one of several that share a room, on a yard, very wide. */
export const SHAPE = { small: 0, sill: 1, tall: 2, shared: 3, yard: 4, wide: 5 };
const { fround } = Math;
export const shapeOf = (half, high, sill, shared) => shared ? 3 : fround(half) < fround(.4) || fround(high) < fround(.9) || fround(sill) > fround(1.45) ? 0 : fround(half) >= fround(1.1) ? 5 : fround(high) > fround(1.9) && fround(sill) < fround(.6) ? 2 : 1;
/** Which windows of a flat look into the same room as window i of n, with `bay` metres from one to the next: [the first of them, how many]. */
export const PAIR = 300, NEAR = 3.3;
export function spanOf(i, n, house, storey, bay) {
  const flats = Math.max(1, Math.floor((2 * n + 3) / 6)), flat = Math.floor(i * flats / n), from = Math.floor((flat * n + flats - 1) / flats), to = Math.floor(((flat + 1) * n + flats - 1) / flats), a = from + (i - from >> 1) * 2;
  return a + 1 < to && fround(bay) <= fround(NEAR) && mixed(house, PAIR + a, storey) < 140 ? [a, 2] : [i, 1];
}
