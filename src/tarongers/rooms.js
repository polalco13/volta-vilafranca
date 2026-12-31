// The inside of Casa dels Tarongers and what stands in its garden. Loaded when somebody comes near, thrown away when they leave: src/villa/house.js.
// Each floor is two or three meshes: what is large, what is small and only drawn near by, and its boards or tiles. All of them share the materials of finish.js.
import * as THREE from 'three';
import { compile, single, U } from '../kit.js';
import { pack } from '../slim.js';
import { under, whole } from '../land.js';
import * as V from '../villa/furniture.js';
import { Finishes } from './finish.js';
import { melt, Pile, SLOT } from './pile.js';
import { CORNER, FLOOR, HEADBOARD, ORIGIN, RISE, TURN, toHouse, toWorld } from './plan.js';
import { balustrade, highCeiling, highFloor, highWalls, IN, lowCeiling, lowFloor, lowWalls, stairs } from './shell.js';
import { ROOMS as DOWN } from './ground.js';
import { ROOMS as UP } from './first.js';
import { porch } from './porch.js';
import { armchair, pot, strelitzia } from './furniture.js';

const M = Object.fromEntries(Object.keys(SLOT).map(k => [k, k])), PICTURED = ['tile', 'print', 'art'], APART = [...PICTURED, 'floor', 'glass', 'fire'];
/** What the slots are called among the materials of the town, for all that stands in the open. */
const TOWN = { wall: 'plain', roof: 'plain', matte: 'matte', gloss: 'paint', stone: 'stone', metal: 'metal', mirror: 'metal', wood: 'timber', fabric: 'cloth', leaf: 'leaf', light: 'glow', glass: 'clear', tile: 'paint' };
/** From here one sees the small things, and the rooms at all. */
const NEAR = 30, SEE = 70;

const { side, front, wing, back, notch } = IN;
const hall = (u, w) => Math.abs(u) < side - 0.02 && w < back - 0.02 && w > (Math.abs(u) < notch + 0.02 ? front : wing) + 0.02;
const suites = (u, w) => hall(u, w) && !(w < HEADBOARD + 0.24 && (Math.abs(Math.abs(u) - 4.6) < 0.13 || (w > HEADBOARD - 0.04 && Math.abs(u) > 4.6)));

/** Garden furniture out of the workshop of Vil·la Lorda, with its back to the house or to the street. */
function outdoors() {
  const p = new V.Pile(), white = 0xf1ece0;
  for (const u of [6.25, 8.03, 10.24, 12.02]) p.to(u, 0, 4.31, Math.PI, V.lounger); p.to(9.1, 0, 3.78, 0, V.parasol);
  p.to(-10.5, 0.03, 10.77, 0, q => V.sofa(q, 2.5, white, [[-0.85, 0.44, 0xb4583a, 0.1], [0.8, 0.44, 0x2f6a62, -0.1]])); p.to(-12.64, 0.03, 8.86, Math.PI / 2, q => V.armchair(q, white)); p.to(-8.36, 0.03, 8.86, -Math.PI / 2, q => V.armchair(q, white));
  p.to(-10.5, 0.03, 9.02, 0, q => { q.box('timber', 1.2, 0.05, 0.64, 0xa5764c, 0, 0.4, 0); for (const x of [-0.5, 0.5]) for (const z of [-0.24, 0.24]) q.box('timber', 0.06, 0.38, 0.06, 0x8f6642, x, 0.19, z); });
  return p.parts;
}

export async function furnish(rest) {
  const f = await Finishes.make(rest); let triangles = 0;
  const mesh = (L, mat) => { const g = melt(L); if (!g) return null; triangles += g.index.count / 3; const m = new THREE.Mesh(g, mat); m.castShadow = false; m.receiveShadow = true; return m; };
  /** One pile as meshes: all that is plain, all that shows a picture. */
  const meshes = (p, floor) => [mesh([...p.parts].filter(([k]) => !APART.includes(k)), f.solid), mesh([...p.parts].filter(([k]) => PICTURED.includes(k)), f.sheet), floor && mesh([...p.parts].filter(([k]) => k === 'floor'), floor)].filter(Boolean);
  const clear = [], flames = [], storeys = [];
  for (const [y, room, floor, works] of [[0, hall, f.low, [lowWalls, lowCeiling, lowFloor, (p, m, d) => stairs(p, d, m), ...DOWN]], [FLOOR, suites, f.high, [highWalls, highCeiling, highFloor, balustrade, ...UP]]]) {
    const p = new Pile(room), d = new Pile(room); for (const q of [p, d]) q.frame.makeTranslation(0, y, 0);
    for (const w of works) { w(p, M, d); await rest(); }
    const big = meshes(p, floor); await rest(); const small = meshes(d); await rest(); storeys.push({ y, big, small }); clear.push(...(p.parts.get('glass') || []), ...(d.parts.get('glass') || [])); flames.push(...(d.parts.get('fire') || []));
  }
  // in the open: the lights and the weather of the town
  const o = new Pile(); porch(o, M); o.frame.makeTranslation(0, FLOOR, 0);
  for (const s of [-1, 1]) { o.at(s * 3.01, 0, 16.36, 0, () => armchair(o, M, '#efe4cc')); o.at(s * 5.02, 0, 15.58, s, () => { pot(o, M, 0.28, 0.44); strelitzia(o, M, 0.8, 33 + s, 0.4); }); }
  const parts = outdoors(); for (const [k, G] of o.parts) if (TOWN[k]) (parts[TOWN[k]] ??= []).push(...G.map(g => g.toNonIndexed()));
  const c = pack(await compile({ meta: { id: 'casa_tarongers_garden' }, build: () => ({ joints: { house: { rot: [0, TURN, 0], parts } } }) }, 0, rest)), root = single(c), house = root.J.house;
  const cloth = mesh([['print', o.parts.get('print') || []]], f.outside), panes = mesh([['glass', clear]], f.glass), fire = mesh([['fire', flames]], f.fire); fire.geometry.deleteAttribute('color');
  house.add(...storeys.flatMap(s => [...s.big, ...s.small]), cloth, panes, fire);
  const [x, z] = toWorld(...CORNER); whole(root); root.name = 'Casa dels Tarongers'; root.position.set(x, 0, z); house.position.set(ORIGIN[0] - x, RISE, ORIGIN[1] - z); root.updateMatrixWorld(true);
  let t = 0, lamp = null;
  /** After dark one of the six lamps of the street (src/props.js) comes in with her, or she would be a shadow in a bright room. */
  const lit = own => {
    const { foot } = own, [u, w] = toHouse(foot.pos.x, foot.pos.z), inside = own.on && Math.abs(u) < 11.2 && w > 15, L = inside ? own.G.props.pools.at(-1) : null;
    if (lamp && lamp !== L) { lamp.distance = lamp.userData.reach; own.G.props.last = null; } if (L && lamp !== L) L.userData.reach = L.distance; lamp = L; if (!L) return;
    const cam = own.G.camera.position, x = cam.x - foot.pos.x, z = cam.z - foot.pos.z, d = Math.hypot(x, z) || 1; L.position.set(foot.pos.x + x / d * 1.1, foot.y + 2.5, foot.pos.z + z / d * 1.1); L.distance = 3.4; L.intensity = 5 * U.uNight.value;
  };
  return {
    root, triangles,
    /** Of the other floor one sees only what shows in the stairwell. */
    update(dt, camera, own) {
      f.update(t += dt); const { x: X, y: Y, z: Z } = camera.position, [u, w] = toHouse(X, Z), y = Y + under(camera) - own.base, d = Math.hypot(Math.max(0, Math.abs(u) - 11.4), Math.max(0, 15 - w, w - 30), Math.max(0, y - 8)), inside = d === 0 && y < 8, upstairs = y > FLOOR + 0.2;
      root.visible = d < SEE;
      for (const s of storeys) { const same = !inside || (s.y > 0) === upstairs; for (const m of s.small) m.visible = d < NEAR && (same || w > 22); }
      panes.visible = fire.visible = d < NEAR; lit(own);
    },
    dispose() { if (lamp) lamp.distance = lamp.userData.reach; root.removeFromParent(); root.traverse(q => q.geometry?.dispose()); f.dispose(); },
  };
}
