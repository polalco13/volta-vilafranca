import { Smith } from '../passeig/lamp_iron.js';
import { bench, shards } from '../passeig/lamp_bench.js';
import { arms, belt, bracket, crest, crown, doors, ends, foot, frame, lantern, outlines, rods, scrolls } from '../passeig/lamp_parts.js';

const meta = {
  id: 'banc_fanal', name: 'Bench-lamp of Passeig de Gràcia', kind: 'street', hero: true,
  about: 'Not by Gaudí, whatever the guide says: the municipal architect Pere Falqués drew these bench-lamps in 1906.',
  place: { order: 8, at: 'kerb', every: 42, chance: 1, named: /^Passeig de Gr[àa]cia$/, regular: true, districts: { passeig: 1 }, streets: ['main', 'high', 'side'], size: [2.3, 2.8], tall: 2.2, out: 1.9, walk: 1.8, clear: 0.3, apart: 28, solid: 0.5, near: 46, far: 280, maxNear: 6, maxFar: 40, max: 40, farShadow: true },
};
export { meta };

const IRON = 0x312624,
  WORN = 0x463632,
  /** The parts are measured in a frame in which the lamp is 7.8 m high; the LiDAR gives 9.5 m (docs/passeig/street_lamp.json). */
  SIZE = 1.22;

export function build(k, detail) {
  const far = !!detail,
    s = new Smith(IRON, WORN),
    solid = [];
  frame(s, far);
  rods(s, far);
  belt(s, far);
  foot(s, far);
  bracket(s, far);
  solid.push(...crown(s, k, far), ...ends(s, k, far));
  const lights = ['arm', 'walk'].map(which => lantern(s, k, which, far)),
    leaves = doors(s, k, far);
  if (far) {
    outlines(s);
    solid.push(k.put(k.cyl(0.31, 0.31, 0.03, IRON, 9), { rot: [0, 0, Math.PI / 2], at: [0, 6.62, -1.205] }));
  } else {
    scrolls(s);
    crest(s);
    arms(s);
  }
  const grown = g => k.put(g, { scale: SIZE }),
    tiles = k.decal(grown(k.merge(bench(far))), 1024, 1024, (c, w, h) => shards(c, w, h, k.hash), { key: 'banc-fanal-tiles', rough: 0.3, shiny: true });
  tiles.mat.map.wrapS = tiles.mat.map.wrapT = k.THREE.RepeatWrapping;
  tiles.mat.polygonOffset = false;
  tiles.mat.userData.noShadow = false;
  if (!tiles.mat.bumpMap) {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    shards(c.getContext('2d'), 1024, 1024, k.hash, true);
    tiles.mat.bumpMap = new k.THREE.CanvasTexture(c);
    tiles.mat.bumpMap.wrapS = tiles.mat.bumpMap.wrapT = k.THREE.RepeatWrapping;
    tiles.mat.bumpScale = 1;
  }
  return { parts: { paint: [grown(s.geometry()), ...solid.map(grown), ...lights.map(o => grown(o.neck))], glow: lights.map(o => grown(o.globe)), matte: leaves.map(grown) }, extra: [tiles] };
}
