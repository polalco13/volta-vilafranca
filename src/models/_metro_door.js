// A door to the metro on the level of the street: a steel frame round a wide opening, a dark band above it with the red diamond. The dark leaf behind the frame gives way to the real passage as soon as the station stands (src/transit/entrance.js).
import { GATE } from '../transit/gate.js';
const STEEL = 0xa7acae, BAND = 0x1d2124, DARK = 0x121416;

/** The frame, opening towards -z. house: it stands free and has a small body of its own, not a wall behind it. */
export function frame(k, far, house) {
  const { box } = k, W = GATE.half, H = GATE.tall, metal = [], matte = [], glow = [], plain = [], signs = [], back = house ? 2.9 : .3, mid = (back - .16) / 2;
  for (const s of [-1, 1]) metal.push(box(.16, H, .46, STEEL, s * (W + .08), H / 2, .07));
  metal.push(box(2 * W + .32, .08, .46, STEEL, 0, H + .04, .07)); matte.push(box(2 * W + .5, .56, .4, BAND, 0, H + .36, .06)); const leaf = k.paint(new k.THREE.PlaneGeometry(2 * W, H), DARK, 0, 0, 0); leaf.rotateY(Math.PI); leaf.translate(0, H / 2, .05); matte.push(leaf); // seen from the street only plain.push(box(2 * W, .03, .5, 0x8b867d, 0, .015, .02));
  glow.push(box(2 * W - .3, .05, .05, 0xfff6e4, 0, H - .05, .02));
  if (house) { for (const s of [-1, 1]) plain.push(box(.2, H + .5, back - .3, 0xb9b6ae, s * (W + .24), (H + .5) / 2, mid + .3)); plain.push(box(2 * W + .68, H + .5, .2, 0xb9b6ae, 0, (H + .5) / 2, back)); matte.push(box(2 * W + 1.1, .2, back + .75, 0x5b5f61, 0, H + .72, mid + .12)); }
  const mark = k.card(2 * W + .3, .5, 0, 0, 0); mark.rotateY(Math.PI); mark.translate(0, H + .36, -.145); signs.push(mark);
  const sign = k.decal(k.merge(signs), 1160, 200, (c, w, h) => {
    c.fillStyle = '#1d2124'; c.fillRect(0, 0, w, h); c.save(); c.translate(120, h / 2); c.rotate(Math.PI / 4); c.fillStyle = '#c3141b'; c.fillRect(-58, -58, 116, 116); c.restore(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 92px ${k.FONT}`; c.fillText('M', 120, h / 2 + 6); c.textAlign = 'left'; c.font = `600 84px ${k.FONT}`; c.fillText('Metro', 236, h / 2 + 6); c.textAlign = 'right'; c.font = `500 46px ${k.FONT}`; c.fillText('Entrada', w - 40, h / 2 + 6);
  }, { key: 'metro-door', rough: .4, glow: .8 });
  return { parts: { metal, matte, plain, glow }, extra: [sign] };
}
