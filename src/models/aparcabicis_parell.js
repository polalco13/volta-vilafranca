export const meta = {
  id: 'aparcabicis_parell',
  name: 'Pair of bike stands',
  about: 'Two more hoops of steel at the end of a row.',
  kind: 'street',
  place: { order: 69, at: 'kerb', every: 90, named: /^$/, size: [1.2, 0.9], tall: 0.8, solid: 0.4, near: 18, far: 120, maxNear: 3, maxFar: 10 },
};

/** Two hoops like those of aparcabicis.js, 1.13 m apart. */
export function build(k, detail) {
  const C = 0x8b9194,
    metal = [-0.565, 0.565].flatMap(x => {
      const line = [[x, 0, -0.42], [x, 0.6, -0.42], [x, 0.74, -0.36], [x, 0.78, -0.24], [x, 0.78, 0.24], [x, 0.74, 0.36], [x, 0.6, 0.42], [x, 0, 0.42]];
      return detail ? [k.tube(line, 0.025, C, 7, 4)] : [k.tube(line, 0.0245, C, 26, 7), ...[-0.42, 0.42].map(z => k.cyl(0.062, 0.068, 0.01, 0x81878a, 16, x, 0.005, z))];
    });
  return { parts: { metal } };
}
