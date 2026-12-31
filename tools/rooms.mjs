// Packs the baked rooms (tools/blender/rooms.py) for the windows of homes: public/data/homes-{paint,lamps,depth}.webp, one room under the other in the order of src/facade/rooms.js.
//   node tools/rooms.mjs             also writes work/rooms/sheet.png: paint, the three lamps alone, all of them, and the evening of a cosy home; a wide room is drawn as wide as it is
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'; import { ROOT } from './serve.mjs'; import { ROOMS, NAMES, SIZE, RANGE } from '../src/facade/rooms.js';
const [W, H] = SIZE, dir = path.join(ROOT, 'work/rooms'), read = async (n, k) => sharp(path.join(dir, `${n}-${k}.png`)).removeAlpha().raw().toBuffer();
for (const [k, o] of [['paint', { quality: 82, effort: 6 }], ['lamps', { quality: 84, effort: 6 }], ['depth', { lossless: true, effort: 6 }] /* a depth that is only nearly right leaves blots on plain walls */]) {
  const f = path.join(ROOT, `public/data/homes-${k}.webp`), out = Buffer.concat(await Promise.all(NAMES.map(n => read(n, k)))); await sharp(out, { raw: { width: W, height: H * NAMES.length, channels: 3 } }).webp(o).toFile(f); console.log(path.relative(ROOT, f), Math.round(fs.statSync(f).size / 1024), 'KB');
}
const WARM = [1, .64, .34], CANDLE = [1, .52, .2], COLD = [.88, .95, 1], TV = [.42, .62, 1], tone = v => 255 * (1 - Math.exp(-1.5 * v)) ** (1 / 2.2);
const mixes = [null, [[1, 1, 1], 0, 0], [0, [1, 1, 1], 0], [0, 0, [1, 1, 1]], [WARM, WARM, COLD], [0, CANDLE, TV]], tiles = [], wide = ROOMS.map(r => 160 * r[2]);
for (const [j, n] of NAMES.entries()) { const [p, l] = await Promise.all(['paint', 'lamps'].map(k => read(n, k)));
  for (const [i, m] of mixes.entries()) { const o = Buffer.alloc(p.length); for (let q = 0; q < p.length; q += 3) for (let c = 0; c < 3; c++) { const a = (p[q + c] / 255) ** 2; let v = m ? 0 : a * 1.2; if (m) for (let k = 0; k < 3; k++) if (m[k]) v += a * (l[q + k] / 255) ** 2 * RANGE * m[k][c] * [.9, .6, .4][k]; o[q + c] = tone(v); } tiles.push({ input: await sharp(o, { raw: { width: W, height: H, channels: 3 } }).resize(wide[j], 240, { fit: 'fill' }).png().toBuffer(), left: i * wide[j], top: j * 240 }); } }
await sharp({ create: { width: Math.max(...wide) * mixes.length, height: 240 * NAMES.length, channels: 3, background: '#000' } }).composite(tiles).png().toFile(path.join(dir, 'sheet.png')); console.log('work/rooms/sheet.png');
