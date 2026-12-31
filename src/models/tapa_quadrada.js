export const meta = {
  id: 'tapa_quadrada',
  name: 'Square cover in the pavement',
  about: 'Under each cast-iron lid runs somebody else’s cable or pipe.',
  kind: 'street',
  place: { order: 66, at: 'kerb', every: 90, named: /^$/, size: [0.6, 0.6], tall: 0.01, solid: 0, near: 16, far: 60, maxNear: 14, maxFar: 40, shadow: false },
};

/** A ribbed cast-iron lid of 0.58 m in its frame, level with the paving. */
export function build(k, detail) {
  const { box } = k,
    metal = [box(0.6, 0.012, 0.6, 0x5a5450, 0, 0.002, 0)];
  if (detail) return { parts: { matte: metal } };
  for (let i = 0; i < 17; i++) metal.push(box(0.5, 0.005, 0.012, 0x746d67, 0, 0.009, -0.24 + i * 0.03));
  for (const [w, d, x, z] of [[0.6, 0.022, 0, 0.289], [0.6, 0.022, 0, -0.289], [0.022, 0.6, 0.289, 0], [0.022, 0.6, -0.289, 0]]) metal.push(box(w, 0.006, d, 0x6d6762, x, 0.01, z));
  metal.push(box(0.12, 0.004, 0.06, 0x48433f, 0, 0.0125, 0));
  return { parts: { matte: metal } };
}
