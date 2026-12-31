export const meta = {
  id: 'banc_liviano',
  name: 'Bench with aluminium legs',
  about: 'Miguel Milá took the old park bench, kept the wooden slats and threw away all the iron he could.',
  kind: 'street',
};
const LONG = 1.76,
  WOOD = [0x7a4a2c, 0x84522f, 0x744528, 0x7f4d2d, 0x8a5834, 0x764729, 0x81502f],
  ALLOY = 0xb0b3b3;

/** Bench of wooden slats between two flat legs of cast aluminium, 0.84 m high, after photographs of 2016 and 2017. Whoever sits on it looks towards -z. */
export function build(k, detail) {
  const { box, put, rbox, tube } = k,
    far = !!detail,
    timber = [],
    metal = [],
    slat = (i, y, z, tilt, tall) => timber.push(put(far ? box(LONG, tall, 0.028, WOOD[i], 0, 0, 0) : rbox(LONG, tall, 0.03, 0.007, WOOD[i], 0, 0, 0), { rot: [tilt, 0, 0], at: [0, y, z] })),
    strap = (points, x, steps) => put(tube(points.map(([z, y]) => [0, y, z]), 0.021, ALLOY, far ? 3 : steps, far ? 3 : 8), { scale: [0.36, 1, 1], at: [x, 0, 0] });
  for (let i = 0; i < 3; i++) slat(i, 0.535 + i * 0.122, 0.262 + i * 0.03, 0.24, 0.108);
  for (let i = 0; i < 4; i++) slat(i + 3, 0.418 - Math.abs(i - 1) * 0.004, -0.235 + i * 0.122, Math.PI / 2 - 0.06, 0.108);
  for (const x of [-1, 1]) {
    metal.push(strap([[0.37, 0], [0.315, 0.25], [0.285, 0.43], [0.3, 0.6], [0.352, 0.845]], x * (LONG / 2 + 0.01), 14));
    metal.push(strap([[-0.33, 0], [-0.305, 0.25], [-0.285, 0.46], [-0.262, 0.585], [-0.2, 0.632], [0, 0.642], [0.31, 0.65]], x * (LONG / 2 + 0.01), 20));
    if (far) continue;
    metal.push(strap([[-0.29, 0.396], [0.29, 0.392]], x * (LONG / 2 - 0.012), 1));
    for (const z of [-0.33, 0.37]) metal.push(box(0.05, 0.008, 0.075, ALLOY, x * (LONG / 2 + 0.01), 0.004, z));
  }
  if (!far) metal.push(put(box(0.03, 0.35, 0.008, ALLOY, 0, 0, 0), { rot: [0.24, 0, 0], at: [0, 0.655, 0.31] }), box(0.03, 0.008, 0.46, ALLOY, 0, 0.398, -0.03));
  return { parts: { timber, matte: metal } };
}
