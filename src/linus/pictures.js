import * as THREE from 'three';
import { PLAIN, SHARED } from './finish.js';
import { PICTURES } from './surface.js';

const DATA = './data/linus/', LIGHTS = 5, LIGHT_SIDE = 2048;

/** Fetches a picture and unpacks it beside the game. side: its size on the graphics card. */
async function picture(name, side, flipped) {
  const kind = name.startsWith('light') ? 'avif' : 'webp', r = await fetch(`${DATA}${name}.${kind}`); if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return createImageBitmap(new Blob([await r.arrayBuffer()], { type: 'image/' + kind }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: flipped ? 'flipY' : 'from-image', ...side && { resizeWidth: side, resizeHeight: side, resizeQuality: 'high' } });
}
/** Room for a pile of pictures on the graphics card. */
function pile(renderer, side, layers, repeats) {
  const rt = new THREE.WebGLArrayRenderTarget(side, side, layers, { depthBuffer: false, generateMipmaps: false, minFilter: repeats ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: repeats ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, wrapT: repeats ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, anisotropy: repeats ? 8 : 1 });
  renderer.initRenderTarget(rt); return rt;
}
/** Lays a picture on a pile and lets go of it. last: the smaller sizes of the whole pile are made now. */
function lay(renderer, rt, image, layer, last) {
  const t = new THREE.Texture(image); t.flipY = false; t.generateMipmaps = false; t.unpackAlignment = 1; rt.texture.generateMipmaps = last; renderer.copyTextureToTexture(t, rt.texture, null, new THREE.Vector3(0, 0, layer)); image.close(); t.dispose();
}

/**
 * Brings the scanned surfaces and the light maps of the studio, one picture between two frames, and puts them into SHARED when all are there.
 * fine: surfaces of 1024 dots instead of 512. rest() lets a picture of the game pass. Returns { views, dispose }: the views of the rooms for src/linus/mirror.js with their measures.
 */
export async function pictures(renderer, fine, rest) {
  const side = fine ? 1024 : 512, piles = [], pair = [['c', SHARED.tStuff], ['n', SHARED.tShape]], number = i => String(i).padStart(2, '0');
  const waiting = Object.fromEntries(pair.flatMap(([k]) => Array.from({ length: PICTURES }, (_, i) => [`${number(i)}-${k}`, picture(`${number(i)}-${k}`, side)]))), lights = Array.from({ length: LIGHTS }, (_, i) => picture(`light-${i}`)); for (const q of [...Object.values(waiting), ...lights]) q.catch(() => {});
  const { scales, views } = await (await fetch(`${DATA}light.json`)).json(), seen = Object.fromEntries(await Promise.all(Object.entries(views).map(async ([k, v]) => [k, { ...v, image: await picture(`view-${k}`, 0, true) }])));
  for (const [k] of pair) { const rt = pile(renderer, side, PICTURES, true); piles.push(rt); await rest(); for (let i = 0; i < PICTURES; i++) { lay(renderer, rt, await waiting[`${number(i)}-${k}`], i, i === PICTURES - 1); await rest(); } }
  const light = pile(renderer, LIGHT_SIDE, LIGHTS, false); piles.push(light); await rest(); for (let i = 0; i < LIGHTS; i++) { lay(renderer, light, await lights[i], i, false); await rest(); }
  pair.forEach(([, u], i) => { u.value = piles[i].texture; }); SHARED.tLight.value = light.texture; SHARED.uScale.value.set(scales.day, scales.lamp, scales.sun);
  return { views: seen, dispose() { SHARED.tStuff.value = PLAIN.stuff; SHARED.tShape.value = PLAIN.shape; SHARED.tLight.value = PLAIN.light; for (const p of piles) p.dispose(); } };
}
