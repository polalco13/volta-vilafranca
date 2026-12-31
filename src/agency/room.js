// The office as one thing: its outside in the materials of the town, its room, and the table with the three homes. Loaded when somebody comes near, thrown away when they leave: src/villa/house.js.
import * as THREE from 'three';
import { compile, single, U } from '../kit.js';
import { pack } from '../slim.js';
import { under, whole } from '../land.js';
import { melt } from '../tarongers/pile.js';
import { Bench, SLOTS } from './bench.js';
import { Finishes } from './finish.js';
import * as F from './furniture.js';
import { maquette } from './maquette.js';
import { office } from './office.js';
import * as S from './shell.js';
import { ORIGIN, PAVED, RISE, TURN, toOffice, toWorld } from './site.js';

const PICTURED = ['prints', 'photos', 'brand', 'screens', 'rug'], APART = [...PICTURED, 'stone', 'parquet', 'shadow'];
/** From here one sees the room through the windows, and the small things in it. */
const SEE = 110, NEAR = [12, 20, 32];

/** A step from her towards the camera. */
const towards = (cam, p) => { const x = cam.x - p.x, z = cam.z - p.z, k = 1.1 / (Math.hypot(x, z) || 1); return [p.x + x * k, p.z + z * k]; };

/** p takes what one sees from the street, d what is small. */
const WORKS = [
  p => { S.floors(p); S.ceiling(p); }, S.leftWall, S.rightWall, S.backWall, p => { S.curtains(p); S.counter(p); F.globes(p); }, (p, d) => F.counterThings(d),
  // a sofa along the wall with the old map, two armchairs opposite
  (p, d) => { F.rug(p, -5.75, 8.5, 4.3, 4.3); p.at(-7.74, 0, 8.5, Math.PI / 2, () => d.at(-7.74, 0, 8.5, Math.PI / 2, () => F.sofa(p, d))); p.at(-5.9, 0, 8.65, 0, () => d.at(-5.9, 0, 8.65, 0, () => F.coffeeTables(p, d))); },
  p => { p.at(-4.35, 0, 7.52, -Math.PI / 2 - 0.22, () => F.armchair(p, '#24614f')); p.at(-4.35, 0, 9.48, -Math.PI / 2 + 0.22, () => F.armchair(p, '#24614f')); p.at(-7.75, 0, 6.45, 0, () => F.floorLamp(p)); p.at(-5.7, 0, 8.5, 0.4, () => F.rings(p)); },
  (p, d) => { F.maquetteSpace(p); F.credenza(p, d); d.at(-2.8, 0, 4.6, 0, () => F.umbrellas(d)); },
  p => { p.at(-7.35, 0, 12.9, 0.6, () => F.ficus(p)); p.at(7.45, 0, 4.95, 0.2, () => F.kentia(p)); },
  p => { p.at(-7.1, 0, 4.8, 0, () => F.strelitzia(p, 'terracotta', 1, 44)); p.at(8.05, 0, 12.55, 0, () => F.sansevieria(p)); p.at(2.8, 0, 13.15, 0, () => F.strelitzia(p, 'fluted', 0.8, 45)); },
];

export async function furnish(rest, owned) {
  const f = await Finishes.make(rest); let triangles = 0;
  const p = new Bench(), d = new Bench(); for (const w of WORKS) { w(p, d); await rest(); }
  const mesh = (L, mat) => { const L1 = L.filter(([, G]) => G?.length); if (!L1.length) return null; const m = new THREE.Mesh(melt(L1, SLOTS), mat); triangles += m.geometry.index.count / 3; m.castShadow = false; m.receiveShadow = mat !== f.shadow; return m; };
  const plain = q => [...q.parts].filter(([k]) => !APART.includes(k)), of = (...keys) => [p, d].flatMap(q => keys.map(k => [k, q.parts.get(k)]));
  const big = [mesh(plain(p), f.solid), mesh(of(...PICTURED), f.sheet), mesh(of('stone'), f.stone), mesh(of('parquet'), f.parquet)]; await rest();
  const small = [mesh(plain(d), f.solid), mesh(of('shadow'), f.shadow)]; small[1].geometry.deleteAttribute('color'); await rest();
  const table = await maquette(f.fresh, f.sheet, rest); await rest();
  const front = office(f.photos, owned); await rest();
  const c = pack(await compile({ meta: { id: 'agency' }, build: () => ({ joints: { house: { rot: [0, TURN, 0], parts: front.parts } } }) }, 0, rest)), root = single(c), house = root.J.house;
  house.add(...big, ...small, table.root, ...front.own); whole(root); root.name = 'Àngels & Vilars'; root.position.set(ORIGIN[0], 0, ORIGIN[1]); house.position.set(0, PAVED + RISE, 0); root.updateMatrixWorld(true);
  let lamp = null;
  /** After dark one of the six lamps of the street (src/props.js) comes in with her, or she would be a shadow in a bright room. */
  const lit = own => {
    const { foot } = own, [u, w] = toOffice(foot.pos.x, foot.pos.z), L = own.on && Math.abs(u) < 8.4 && w > 3 ? own.G.props.pools.at(-1) : null;
    if (lamp && lamp !== L) { lamp.distance = lamp.userData.reach; own.G.props.last = null; } if (L && lamp !== L) L.userData.reach = L.distance; lamp = L; if (!L) return;
    const [x, z] = w > 6.5 ? toWorld(0.1, 10.7) : towards(own.G.camera.position, foot.pos); // over the counter it lights Mercè too
    L.position.set(x, foot.y + 2.5, z); L.distance = w > 6.5 ? 5 : 3.4; L.intensity = 5 * U.uNight.value;
  };
  return {
    root, triangles, table, sold: ids => front.sold(ids),
    update(dt, camera, own) {
      const { x: X, y: Y, z: Z } = camera.position, [u, w] = toOffice(X, Z), y = Y + under(camera) - own.base, away = Math.hypot(Math.max(0, Math.abs(u) - 9), Math.max(0, 3 - w, w - 15), Math.max(0, y - 5)), front1 = w < 14.5 && y < 9;
      const detail = front1 && away < NEAR[own.G.finish.level];
      for (const m of big) m.visible = away < SEE && front1; for (const m of small) m.visible = detail; table.root.visible = detail; if (detail) table.update(dt); front.update(); lit(own);
    },
    dispose() { if (lamp) lamp.distance = lamp.userData.reach; root.removeFromParent(); table.dispose(); root.traverse(q => q.geometry?.dispose()); front.dispose(); f.dispose(); },
  };
}
