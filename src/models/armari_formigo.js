export const meta = {
  id: 'armari_formigo',
  name: 'Concrete cabinet',
  about: 'A concrete box for cables on the edge of the pavement. Felt pens find it sooner than electricians do.',
  kind: 'street',
  place: { order: 65, at: 'kerb', every: 90, named: /^$/, size: [0.62, 0.62], tall: 1.15, near: 24, far: 140, maxNear: 2, maxFar: 6 },
};

const CONCRETE = 0xa39f94,
  INK = 0x23211f;

/** A box of 0.5 by 0.5 m on a wider foot, 1.12 m high, with a steel door to the houses (+z) and scrawls on two sides. */
export function build(k, detail) {
  const { box, put } = k,
    matte = [box(0.62, 0.07, 0.62, 0x8f8b81, 0, 0.035, 0), box(0.5, 1.02, 0.5, CONCRETE, 0, 0.58, 0), box(0.53, 0.05, 0.53, 0xaaa69b, 0, 1.1, 0)];
  if (detail) return { parts: { matte } };
  const metal = [box(0.4, 0.86, 0.012, 0x8b8d8b, 0, 0.58, 0.256), box(0.03, 0.05, 0.02, 0x5d605f, 0.15, 0.62, 0.268)],
    scrawl = (turn, seed) => {
      for (let j = 0; j < 4; j++) {
        const y = 0.92 - j * 0.2,
          line = Array.from({ length: 13 }, (_, i) => [-0.18 + i * 0.03 + Math.sin(i * 1.9 + seed + j) * 0.028, y + Math.sin(i * 2.3 + seed * 2 + j * 1.7) * 0.075, -0.2515]);
        matte.push(put(k.tube(line, 0.007, INK, 44, 4), { rot: [0, turn, 0] }));
      }
    };
  scrawl(Math.PI / 2, 1);
  scrawl(-Math.PI / 2, 4);
  return { parts: { matte, metal } };
}
