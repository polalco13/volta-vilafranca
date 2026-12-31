// The plan of Casa dels Tarongers: an invented house on a real, empty plot of Avinguda de Pearson, Pedralbes. docs/TARONGERS.md
// Everything is counted in the frame of the house: u metres along the avenue, w metres from the pavement into the garden, heights above the terrace. No three.js here: model, game and node tools share it.

/** Which way the avenue runs here, and where u = w = 0 lies: the edge of the pavement, in the middle of the gate. */
const R = [-0.729072, 0.684434];
export const ORIGIN = [-5537.33, -950.323];
/** The turn of the frame as three.js counts it; Floors counts the other way round. */
export const TURN = Math.atan2(-R[1], R[0]);
/** The model stands on the lowest corner of the plot, so that the hill never needs a footing. The terrace is this much higher: 1.5 m above the pavement at the gate. */
export const CORNER = [-16.7, 33];
export const RISE = 5.646;
export const FOOT = -1.5;

export const toWorld = (u, w) => [ORIGIN[0] + R[0] * u + R[1] * w, ORIGIN[1] + R[1] * u - R[0] * w];
export const toHouse = (x, z) => {
  const a = x - ORIGIN[0], b = z - ORIGIN[1];
  return [a * R[0] + b * R[1], a * R[1] - b * R[0]];
};

export const PLOT = { half: 16.7, deep: 33 };
export const inPlot = (x, z, rim = 0) => { const [u, w] = toHouse(x, z); return Math.abs(u) < PLOT.half - rim && w > rim && w < PLOT.deep - rim; };

/** First floor and the ceiling over it. */
export const FLOOR = 4.2, CEILING = 7.76;
/** Where the walls behind the beds begin. */
export const HEADBOARD = 25.45;
/** Half a metre shallower than in the original: below this bed lies the real slope. */
export const POOL = { left: 2.4, right: 13.6, front: 6, back: 11.6, water: -0.13, bed: -1.5 };
/** The steps from the gate to the terrace. */
export const STEPS = { half: 1.85, land: 5 };
/** Where the stairs go up through the first floor. */
export const WELL = { u: 4.5, from: 27.35, to: 29.85 };

/** Trees the town has already: kind, which shape, u, w, height, foot. The oranges stand in clay pots. */
export const TREES = [
  ...[[-13, 3.4], [-8.2, 3.4], [-3.6, 3.4], [6.8, 2.8], [12.4, 2.8], [-3.94, 13.1], [3.94, 13.1]].map(([u, w], i) => ['orange_tree', 0, u, w, 3.05 + 0.12 * (i % 3), 0.62]),
  ...[-15.38, 15.38].flatMap((u, s) => [3.6, 13.9, 19.5, 25.8, 31.3].map((w, i) => ['cypress', 0, u, w, 5.4 + ((i * 7 + s * 3) % 5) * 0.65, 0])),
  ['olive_tree', 0, -13.1, 10.71, 2.6, 0.5],
];

/** The slope becomes a garden: no trees of the woods, no wild grass through the terrace. f: public/data/woods.json, a: its four bytes a square. Called by src/green/woods.js before anything grows. */
export function garden(f, a, lawn) {
  const [x, z] = toWorld(0, PLOT.deep / 2), reach = 26;
  for (let j = Math.max(0, Math.floor((z - reach - f.z0) / f.step)); j < Math.min(f.nz, (z + reach - f.z0) / f.step); j++) for (let i = Math.max(0, Math.floor((x - reach - f.x0) / f.step)); i < Math.min(f.nx, (x + reach - f.x0) / f.step); i++) {
    if (!inPlot(f.x0 + (i + 0.5) * f.step, f.z0 + (j + 0.5) * f.step, -2)) continue;
    const k = (j * f.nx + i) * 4; a[k] = a[k + 1] = a[k + 3] = 0; if (a[k + 2]) a[k + 2] = lawn;
  }
}
