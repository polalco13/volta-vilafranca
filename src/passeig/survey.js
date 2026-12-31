import { street, world } from './frame.js';

/**
 * What stands on the pavements of the block between Gran Via and Carrer de la Diputació, in the street's own frame [s, t].
 * Places from the 1:500 map of the city (ICGC and AMB, CC BY 4.0). Which lamps are bench-lamps was read from street photographs of November 2017 to August 2025.
 */
export const AREA = { s: [17.8, 147.2], t: [-31, 30] };
/** Small lanterns between the plane trees. */
const LANTERNS = [
  [23.19, -21.2], [27.06, -21.5], [34.9, -21.37], [43.77, -21.43], [50.51, -21.49], [56.7, -21.5],
  [64.47, -21.52], [72.22, -21.53], [79.8, -21.58], [87.58, -21.58], [95.55, -21.47], [105.65, -21.52],
  [111.19, -21.67], [126.64, -21.57], [134.36, -21.62], [24.85, 21.68], [30.04, 21.42], [35.67, 21.4],
  [43.67, 21.38], [51.83, 21.41], [59.59, 20.66], [67.34, 21.5], [74.63, 21.4], [81.38, 21.57],
  [91.68, 21.41], [98.15, 20.82], [111.18, 21.5], [120.22, 21.51], [127.93, 21.4], [134.16, 21.48],
  [134.17, 21.48], [140.38, 21.44],
];
/** Tall steel posts along the kerbs of the main road. */
const POSTS = [
  [41.27, -9.7], [58.92, -9.67], [79.2, -9.89], [99.6, -9.9], [120.15, -9.97],
  [41.5, 9.52], [59.94, 9.45], [78.15, 9.16], [99.33, 9.11],
  [125.75, 9.01],
];
const TREES = [
  [48.3, -9.55], [54.86, -9.81], [62.57, -10.12], [69.11, -9.95], [76.04, -9.9], [82.55, -10.12],
  [89.86, -10.02], [96.45, -9.9], [103.22, -9.86], [110.02, -9.93], [116.67, -9.93], [123.92, -10.2],
  [129.98, -10.29], [136.97, -9.97], [31.08, -20.82], [48.06, -20.89], [53, -20.96], [60.27, -20.79],
  [68.35, -21.26], [76.02, -20.79], [83.23, -20.92], [91.48, -20.74], [99.68, -20.6], [107.27, -21.07],
  [114.79, -20.77], [122.7, -20.74], [130.38, -20.99], [138.25, -20.56], [36.81, 9.39], [47.38, 9.65],
  [55, 9.59], [79.89, 9.53], [88.38, 9.14], [95.38, 9.52], [109.33, 9.24], [115.78, 9.6],
  [122.23, 9.37], [128.98, 9.03], [27.5, 21.06], [33.14, 20.83], [39.38, 20.88], [47.97, 20.78],
  [56.17, 20.61], [63.12, 21.13], [70.83, 21.03], [78.28, 20.69], [86.38, 20.58], [94.36, 20.58],
  [101.84, 20.82], [109.46, 20.57], [116.77, 20.86], [124.49, 20.96], [131.24, 20.75], [135.36, 29.28],
  [137.61, 20.58],
];
/** Bench-lamps by Pere Falqués: [s, t of the bench, side]. Their iron doors look at the road. */
const BENCH_LAMPS = [
  [51.86, -10.7, -1],
  [92.09, 11.03, 1],
  [126.9, -10.7, -1],
];
/** Old candelabra with several arms at the four corners. */
const CANDELABRA = [
  [22.99, -12.82],
  [26.29, 12.75],
  [141.1, -11.2],
  [142.1, 10.8],
];
/** Traffic lights at the two crossings: [s, t, 1 for who drives up the street and -1 for who drives down]. */
const SIGNALS = [
  [30.6, -9.6, -1],
  [30.5, 9.5, 1],
  [136.9, -10.2, -1],
  [137, 9.2, 1],
];
/** Slatted benches beside the lanterns: [s, t]. Whoever sits there looks at the houses. */
const BENCHES = [
  [62.7, -21.4], [66.2, -21.4], [78.1, -21.2], [81.9, -21.3], [93.2, -21.3], [96.75, -21.35],
  [109.3, -21.4], [113.6, -21.6], [125.15, -21.55], [128.2, -21.1],
  [57.4, 21.4], [65.4, 22], [68.7, 22], [118.3, 21.9], [122.5, 22],
];
const BINS = [
  [36.3, -10.2], [80.2, -21], [129.5, -16.1], [140.8, -25],
];
/** What stands on the pavements besides: id of the model, then [s, t, way its front looks]. Ways: up or down the street, the odd or the even side. */
const FURNITURE = {
  jardinera_rodona: [
    [36.9, -15.5, 'up'], [39.8, -15.6, 'odd'], [82, -15.2, 'down'], [87.2, -15.3, 'even'], [93.6, -15.8, 'up'], [95, -15.9, 'down'], [128.1, -15.7, 'odd'],
    [91, 14.8, 'odd'], [93.6, 14.8, 'up'], [125.6, 15.1, 'down'],
  ],
  quiosc_once_gracia: [[54.25, 21.05, 'odd']],
  senyal_direccio: [[64.2, -11.2, 'up']],
  senyal_prioritat: [[138.5, -19.9, 'up']],
  placa_bus_taxi: [[120.15, -9.97, 'up'], [59.94, 9.45, 'down']],
  armari_formigo: [[51.1, -20.8, 'odd']],
  aparcabicis: [[38.43, -10.4, 'even'], [41.82, -10.4, 'even'], [125.4, 10.7, 'odd'], [128.3, 10.7, 'odd']],
  aparcabicis_parell: [[44.64, -10.4, 'even']],
  motos_gracia: [[67.3, -10.8, 'even'], [70.9, -10.8, 'even'], [106.4, -10.9, 'even'], [113.4, -10.9, 'even'], [101.1, 9.8, 'odd'], [103.8, 9.8, 'odd'], [106.5, 9.8, 'odd']],
  tapa_quadrada: [
    [36.4, -29.8], [36.6, -28.5], [38.3, -28.3], [46.2, -28.6], [58.9, -28.8], [71.1, -28.8], [97.4, -26.3], [105.3, -25.7], [108.5, -27.2], [110, -26.5], [123.9, -25.7],
    [126.8, -27.3], [136.1, -27.2], [136.1, -26.4], [38.7, -21.6], [38.6, -14.7], [35, -13.7], [41.7, -13.3], [73, -12.6], [76.7, 9.4], [125.5, 13.6], [135.6, 26.4],
  ].map(q => [...q, 'odd']),
  tapa_rodona: [[78.5, -27.4], [90, -26.4], [90, -24], [76.4, 11.1], [139.7, 28.2]].map(q => [...q, 'odd']),
};
/** How a lamp of the map is drawn: the sixth number of its point. */
export const LANTERN = 1,
  POST = 2,
  CANDELABRUM = 3;

const inside = (x, z) => {
  const [s, t] = street(x, z);
  return s > AREA.s[0] && s < AREA.s[1] && t > AREA.t[0] && t < AREA.t[1];
};
const across = side => {
  const [x0, z0] = world(0, 0),
    [x1, z1] = world(0, 1);
  return Math.atan2(-(x0 - x1) * side, (z0 - z1) * side) + Math.PI;
};

/** The turn of a thing whose front (its own -z) looks up or down the street or to one of its sides. */
const looking = way => {
  const [x0, z0] = world(0, 0),
    [x1, z1] = world(...{ up: [1, 0], down: [-1, 0], odd: [0, -1], even: [0, 1] }[way]);
  return Math.atan2(x1 - x0, z0 - z1);
};

/** The points of a map with the trees, lamps, benches, litter bins and traffic lights of the block replaced by the surveyed ones. pts: six numbers each, kind, x, z, turn, name, value; ids: one each. within(x, z) says which places belong to this piece of the map. */
export function surveyedPoints(kinds, pts, ids, within = () => true) {
  const [lamp, tree, bench, bin, signal] = ['lamp', 'tree', 'bench', 'bin', 'signal'].map(k => kinds.indexOf(k)),
    ours = p => [lamp, tree, bench, bin].includes(p[0]) || (p[0] === signal && Math.abs(street(p[1], p[2])[1]) < 13),
    rows = [],
    old = [];
  for (let i = 0; i < ids.length; i++) {
    const p = [...pts.subarray(i * 6, i * 6 + 6)];
    (ours(p) && inside(p[1], p[2]) ? old : rows).push([p, ids[i]]);
  }
  if (!old.length) return null;
  const wanted = [[lamp, [...LANTERNS, ...POSTS, ...CANDELABRA]], [tree, TREES], [bench, BENCHES], [bin, BINS], [signal, SIGNALS]].flatMap(([kind, L]) => L.map(([s, t]) => [kind, ...world(s, t)])).filter(q => within(q[1], q[2]));
  if (wanted.length === old.length && wanted.every(([kind, x, z]) => old.some(([p]) => p[0] === kind && Math.abs(p[1] - x) < 0.02 && Math.abs(p[2] - z) < 0.02))) return null;
  const spare = Object.fromEntries([lamp, tree, bench, bin, signal].map(kind => [kind, old.filter(([p]) => p[0] === kind).map(q => q[1])]));
  let fresh = 4e9;
  const give = (kind, [s, t], turn, value) => {
    const [x, z] = world(s, t);
    if (within(x, z)) rows.push([[kind, x, z, turn, 0, value], spare[kind].shift() ?? fresh++]);
  };
  for (const q of LANTERNS) give(lamp, q, 0, LANTERN);
  for (const q of POSTS) give(lamp, q, across(Math.sign(q[1])), POST);
  for (const q of CANDELABRA) give(lamp, q, 0, CANDELABRUM);
  for (const q of TREES) {
    const [x, z] = world(...q),
      near = old.filter(([p]) => p[0] === tree).sort(([a], [b]) => Math.hypot(a[1] - x, a[2] - z) - Math.hypot(b[1] - x, b[2] - z))[0];
    give(tree, q, near ? near[0][3] : 0, near && Math.hypot(near[0][1] - x, near[0][2] - z) < 4 ? near[0][5] : 12);
  }
  for (const q of BENCHES) give(bench, q, looking(q[1] < 0 ? 'odd' : 'even') - Math.PI / 2, 0);
  for (const q of BINS) give(bin, q, looking('odd') - Math.PI / 2, 0);
  for (const [s, t, way] of SIGNALS) give(signal, [s, t], looking(way > 0 ? 'up' : 'down') - Math.PI / 2, 0);
  return { pts: Float32Array.from(rows.flatMap(r => r[0])), ids: ids.constructor.from(rows.map(r => r[1])) };
}

/** The bench-lamps of the block as things of a cell. */
export const benchLamps = (within = () => true) => BENCH_LAMPS.map(([s, t, side]) => {
  const [x, z] = world(s, t);
  return { x, y: 0.12, z, yaw: across(side), state: {} };
}).filter(o => within(o.x, o.z));
/** What the city's open data or a rule puts along the block although it stands elsewhere or is a model of its own here. */
const ELSEWHERE = ['terrassa', 'terrassa_petita', 'quiosc', 'cones', 'trade_bin', 'meter', 'rubbish', 'skip', 'scaffold'];
const alongTheBlock = (x, z) => {
  const [s, t] = street(x, z);
  return s > 17.8 && s < 144.5 && Math.abs(t) < 40;
};
/** Ground that the ways down to the metro and to the car park take up, with a hand's breadth round them: [s from, to, t from, to]. */
const WAYS_DOWN = [
  [54, 64.2, -17.1, -11.95],
  [63.3, 68.9, 8.7, 12.4],
  [69.7, 73.8, 9.05, 12.4],
];
/** Does a place lie where one of these stands, so that no cone and no iron cover may be there? */
export const taken = (x, z) => {
  const [s, t] = street(x, z);
  return WAYS_DOWN.some(([a, b, c, d]) => s > a && s < b && t > c && t < d);
};
/** A cell's things with the bench-lamps and the furniture of the block at their true places, and without what a rule or the open data puts there by mistake or into a way down. */
export function surveyedThings(things, within) {
  things.banc_fanal = [...(things.banc_fanal || []).filter(o => !inside(o.x, o.z)), ...benchLamps(within)];
  for (const id of ELSEWHERE) if (things[id]) things[id] = things[id].filter(o => !alongTheBlock(o.x, o.z));
  for (const [id, places] of Object.entries(FURNITURE)) {
    const placed = places.map(([s, t, way]) => {
      const [x, z] = world(s, t);
      return { x, y: 0.12, z, yaw: looking(way), state: {} };
    });
    things[id] = [...(things[id] || []).filter(o => !inside(o.x, o.z)), ...placed.filter(o => within(o.x, o.z))];
  }
  for (const id in things) things[id] = things[id].filter(o => !taken(o.x, o.z));
  return things;
}
