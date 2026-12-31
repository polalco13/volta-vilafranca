export const meta = {
  id: 'paperera_passeig',
  name: 'Litter bin on a post',
  about: 'A pierced drum on one leg, so that the street sweeper gets round it with a single stroke.',
  kind: 'street',
};
const BLACK = 0x292c2e,
  EDGE = 0x596064,
  FOOT = 0.44,
  TOP = 1.015;

/** Dark drum of pierced sheet, wider at the top, on one post: 1.02 m high, 0.42 m across, after street photographs of November 2017. */
export function build(k, detail) {
  const { box, cyl, lathe, put, THREE } = k,
    far = !!detail,
    round = far ? 8 : 28,
    wide = y => 0.182 + (0.028 * (y - FOOT)) / (TOP - FOOT),
    paint = [
      lathe([[0, FOOT], [wide(FOOT) - 0.01, FOOT], [wide(FOOT), FOOT + 0.012], [wide(TOP), TOP], [wide(TOP) - 0.012, TOP + 0.004], [wide(TOP) - 0.014, TOP - 0.02]], BLACK, round),
      cyl(0.03, 0.03, FOOT, BLACK, far ? 6 : 14, 0, FOOT / 2, 0),
    ],
    matte = [k.paint(put(new THREE.CircleGeometry(wide(TOP) - 0.014, far ? 8 : 24), { rot: [-Math.PI / 2, 0, 0], at: [0, TOP - 0.05, 0] }), 0x0e0f10)];
  if (far) return { parts: { paint, matte } };
  paint.push(cyl(0.125, 0.125, 0.012, BLACK, 24, 0, 0.006, 0), lathe([[wide(TOP) + 0.001, TOP - 0.03], [wide(TOP) + 0.008, TOP - 0.026], [wide(TOP) + 0.008, TOP - 0.002], [wide(TOP) - 0.002, TOP + 0.006]], EDGE, round));
  for (const a of [0.3, Math.PI + 0.3]) {
    const rib = put(box(0.05, TOP - FOOT - 0.02, 0.008, BLACK, 0, 0, 0), { rot: [0.049, 0, 0], at: [0, (TOP + FOOT) / 2, wide((TOP + FOOT) / 2) + 0.004] }),
      catchPlate = box(0.03, 0.02, 0.02, EDGE, 0, TOP - 0.06, wide(TOP) + 0.01);
    paint.push(...[rib, catchPlate].map(g => put(g, { rot: [0, a, 0] })));
  }
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (Math.PI / 2);
    paint.push(cyl(0.008, 0.008, 0.01, EDGE, 6, Math.sin(a) * 0.1, 0.016, Math.cos(a) * 0.1));
  }
  const skin = new THREE.CylinderGeometry(wide(0.86) + 0.002, wide(0.52) + 0.002, 0.34, 28, 1, true).translate(0, 0.69, 0),
    holes = k.decal(skin, 1024, 256, (c, w, h) => {
      c.fillStyle = '#292c2e';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#0d0e0f';
      for (let j = 0; j < 20; j++) for (let i = 0; i < 80; i++) {
        c.beginPath();
        c.arc(((i + (j % 2 ? 0.75 : 0.25)) * w) / 80, ((j + 0.5) * h) / 20, 4.1, 0, 6.3);
        c.fill();
      }
    }, { key: 'paperera-passeig', rough: 0.55 });
  return { parts: { paint, matte }, extra: [holes] };
}
