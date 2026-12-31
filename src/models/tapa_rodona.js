export const meta = {
  id: 'tapa_rodona',
  name: 'Round cover in the pavement',
  about: 'The lid of a sewer shaft is round so that it can never fall in.',
  kind: 'street',
  place: { order: 67, at: 'kerb', every: 90, named: /^$/, size: [0.7, 0.7], tall: 0.01, solid: 0, near: 16, far: 60, maxNear: 6, maxFar: 20, shadow: false },
};

/** A cast-iron lid of 0.7 m with rings of studs, level with the paving. */
export function build(k, detail) {
  const { cyl } = k,
    matte = [cyl(0.35, 0.35, 0.012, 0x5a5450, detail ? 14 : 36, 0, 0.002, 0)];
  if (detail) return { parts: { matte } };
  matte.push(cyl(0.3, 0.3, 0.004, 0x67605b, 36, 0, 0.0095, 0));
  for (const [r, n] of [[0.25, 22], [0.18, 16], [0.11, 10]]) for (let i = 0; i < n; i++) matte.push(cyl(0.016, 0.016, 0.004, 0x7a736d, 6, Math.sin((i / n) * 6.283) * r, 0.013, Math.cos((i / n) * 6.283) * r));
  return { parts: { matte } };
}
