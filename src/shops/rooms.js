// The two rooms, one for the chains and one for the shop on the corner, used again at every door. x runs to her right as she enters, z is negative into the shop, the door is at the origin.
import * as THREE from 'three';
import { Floors } from '../transit/floor.js';
import { dispose } from '../poblenou/kit.js';
import { aloof } from '../land.js';
import { Print, shopPrices } from './goods.js';
import { C, Fittings } from './fittings.js';
export { Carried } from './carried.js';
export { crew } from './crew.js';

const half = Math.PI / 2;
const SIGNS = [['#0b3d91', '#ffd23f'], ['#b3121c', '#ffe27a'], ['#14532d', '#f6c945'], ['#5b1f6b', '#f8c537'], ['#063c35', '#ffcb56'], ['#22304a', '#ff9f43']];

function tiles(w, d, size, tone) {
  const c = document.createElement('canvas'), n = 512;
  c.width = c.height = n;
  const g = c.getContext('2d');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const l = tone + (i * 5 + j * 3) % 4 * 2;
    g.fillStyle = `rgb(${l},${l - 3},${l - 11})`;
    g.fillRect(i * 128, j * 128, 128, 128);
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = i & 1 ? '#51453420' : '#ffffff38';
    g.fillRect(i * 197 % n, (i * 71 + (i >> 6) * 13) % n, 1 + i % 3, 1);
  }
  g.fillStyle = '#6d6a6266';
  for (let i = 0; i < 4; i++) {
    g.fillRect(i * 128, 0, 2, n);
    g.fillRect(0, i * 128, n, 2);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(w / size / 4, d / size / 4);
  map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-half).translate(0, 0, -d / 2), aloof(new THREE.MeshStandardMaterial({ map, roughness: .42 })));
  m.receiveShadow = true;
  return m;
}

/** Walls, ceiling with its lamps, and the glass front with the door. */
function shell(k, w, d, h, { wall, frame, door, lamps }) {
  k.box(0, h / 2, -d - .06, w + .24, h, .12, wall);
  for (const s of [-1, 1]) k.box(s * (w / 2 + .06), h / 2, -d / 2, .12, h, d, wall);
  k.box(0, h + .05, -d / 2, w + .24, .1, d + .2, 0xc9c5ba, 'light'); // bright from the lamps under it
  for (const [x, z, long] of lamps) {
    k.box(x, h - .09, z, .2, .1, long, C.steel);
    k.box(x, h - .15, z, .13, .03, long - .08, 0xfffaf0, 'light');
  }
  const top = 2.62, side = (w - door) / 2;
  k.box(0, (h + top) / 2, .03, w, h - top, .2, frame);
  for (const s of [-1, 1]) {
    const x = s * (door + side) / 2, panes = Math.max(2, Math.round(side / 1.6));
    k.box(x, .24, 0, side, .48, .16, frame);
    k.box(x, (top + .48) / 2, 0, side, top - .48, .02, 0xb9dbe0, 'glass');
    for (let i = 0; i <= panes; i++) k.box(x + (i / panes - .5) * side, top / 2, 0, .06, top, .12, frame);
    const leaf = s * door / 4;
    k.box(leaf, top / 2, 0, door / 2 - .04, top - .1, .02, 0xb9dbe0, 'glass');
    for (const e of [-1, 1]) k.box(leaf + e * (door / 4 - .03), top / 2, 0, .05, top, .06, C.steel);
    for (const y of [.05, top - .05]) k.box(leaf, y, 0, door / 2, .1, .06, C.steel);
    k.box(s * .1, 1.08, -.07, .03, .46, .04, C.steel, 'pad');
  }
  k.floors.flat(-w / 2, -d, w / 2, 0, 0, { sound: 'stone', top: h });
  k.floors.block(-w / 2, -d, w / 2, -.06, 0, h);
}

/** The other side of the street, seen through the glass. Its colours sink with the day. */
function outlook(w) {
  const parts = [], add = (x, y, z, a, b, c, color) => parts.push([new THREE.Matrix4().makeScale(a, b, c).setPosition(x, y, z), new THREE.Color(color)]);
  add(0, -.09, 8, w * 3, .1, 15.8, 0x77746f);
  for (const z of [2, 14]) add(0, -.03, z, w * 3, .1, 3.8, 0xa8a297);
  for (let i = -3; i <= 3; i++) {
    const x = i * 8.4;
    add(x, 7, 16, 8.4, 14, .4, [0xcaa27c, 0xdcc6a4, 0xb9ac97, 0xd2b08e][(i + 8) % 4]);
    add(x, 3.62, 15.6, 8.4, .22, .5, 0xa79c8a);
    for (let j = -1; j < 2; j++) for (let l = 0; l < 3; l++) {
      const a = x + j * 2.6, y = 1.5 + l * 3.6;
      add(a, y, 15.76, l ? 1.25 : 2, l ? 2.4 : 2.9, .1, l ? 0x47555c : 0x2e3b40);
      if (l) {
        add(a, y - 1.15, 15.4, 1.7, .12, .7, 0xa79c8a);
        add(a, y - .65, 15.08, 1.7, .9, .04, 0x3c3f3e);
      } else if ((i + j) % 2) add(a, 2.75, 15.2, 2.1, .1, 1, [0x8c3b2c, 0x2f5c49, 0xb98a3a][(i + 9) % 3]);
    }
  }
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(), aloof(new THREE.MeshBasicMaterial()), parts.length);
  parts.forEach(([matrix, color], i) => {
    m.setMatrixAt(i, matrix);
    m.setColorAt(i, color);
  });
  return m;
}

const dry = ['coffee', 'tea', 'biscuits', 'muesli', 'honey'], jars = ['chickpeas', 'lentils', 'tomato', 'tuna', 'spices'], staples = ['rice', 'pasta', 'chickpeas', 'oil', 'tomato'], drinks = ['cola', 'water', 'lemonade', 'juice'];
const spin = (list, n) => list.map((_, i) => list[(i + n) % list.length]);

function corner(k, name) {
  const w = 8.88, d = 12.58, h = 3.3, [back, ink] = SIGNS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % SIGNS.length];
  const hung = (text, x, y, z, wide, high, a, b) => {
    k.board(text, x, y, z, wide, high, a, b);
    for (const s of [-1, 1]) k.box(x + s * wide * .42, (y + h) / 2, z - .03, .012, h - y, .012, C.steel);
  };
  shell(k, w, d, h, { wall: 0xefeade, frame: 0x1d3035, door: 1.9, lamps: [-3.2, -1.1, 1.1, 3.2].flatMap(x => [-2.6, -6.3, -10].map(z => [x, z, 2.9])) });
  // both long walls full as high as a hand reaches, islands between them, the cold cupboards across the end
  const wall = [['water', 'cola', 'soap'], ['rice', 'pasta', 'oil', 'soap'], ['oil', 'tomato', 'chickpeas', 'lentils'], ['coffee', 'honey', 'tea', 'crisps', 'spices'], ['tuna', 'biscuits', 'muesli', 'pasta'], ['crisps', 'biscuits', 'tea']];
  for (const s of [-1, 1]) {
    k.at(s * (w / 2 - .5), -7, s * half, () => k.shelf(8.8, .5, 2.34, s < 0 ? wall : wall.map(q => spin(q, 1)), { trim: C.red }));
    k.block(s * (w / 2 - .25), -7, .5, 8.8, 2.34);
    for (let i = 0; i < 13; i++) { // what does not fit on the shelves waits on top of them
      if ((i * 5 + s) % 4 === 0) continue;
      const q = .24 + (i * 7 % 5) * .03;
      k.box(s * (w / 2 - .26), 2.34 + q / 2, -3 - i * .64, .42, q, .5, [0xb98d58, 0xc79c68, 0xa97c4a][i % 3]);
      k.box(s * (w / 2 - .471), 2.34 + q / 2, -3 - i * .64, .004, q, .06, 0xd8bd8c); // tape
    }
  }
  [-2.24, 0, 2.24].forEach((x, i) => k.island(x, -8.2, 4.2, .78, 1.84,
    [drinks, staples, jars, spin(dry, i), ['crisps', 'biscuits', 'tea', 'spices']],
    [['rice', 'soap', 'water'], spin(staples, 2), spin(jars, i), spin(dry, 2 + i), ['tuna', 'crisps', 'honey']], C.green));
  k.at(0, -d + .74, 0, () => k.fridge(['Frescos', 'Llet', 'Begudes', 'Aigua', 'Cola'], 1.44, [
    ['water', 'milk', 'cola', 'water', 'cola'],
    ['cheese', 'milk', 'lemonade', 'water', 'cola'],
    ['yoghurt', 'juice', 'juice', 'water', 'lemonade'],
    ['butter', 'yoghurt', 'cola', 'lemonade', 'cola'],
    ['cheese', 'butter', 'lemonade', 'juice', 'juice'],
  ]));
  k.at(-2.75, -1.05, Math.PI, () => k.stand(['oranges', 'tomatoes', 'lemons', 'apples', 'peppers', 'pears', 'aubergines', 'oranges'], 4, 2));
  for (const x of [1.55, 2.15]) k.bread(x, -.62);
  k.stack(3, -.57, 6);
  for (const [s, text, tone] of [[-1, 'Fruita fresca', '#3d7a2c'], [1, 'Pa calent', '#8a5a2b']]) k.at(s * (w / 2 - .02), -1.5, s * half, () => k.board(text, 0, 2.15, .06, 1.5, .3, tone));
  k.at(1.75, -3.15, 0, () => { // the counter
    k.box(0, .47, 0, 2.5, .94, .72, 0x7c5233);
    for (let i = 0; i < 12; i++) k.box(-1.15 + i * .209, .5, .365, .19, .8, .016, i % 2 ? 0x8a5d3b : 0x94673f);
    k.box(0, .965, 0, 2.6, .05, .82, 0x33393a);
    k.box(0, .05, .33, 2.5, .1, .1, C.dark);
    k.box(-.96, 1.12, -.12, .5, .28, .42, 0xcfe4e6, 'glass');
    for (let i = 0; i < 12; i++) k.box(-1.14 + (i % 4) * .12, 1.015 + Math.floor(i / 4) * .05, -.17 + (i % 3) * .05, .1, .045, .06, [0xd34a2a, 0xe8b52b, 0x3b7d4f, 0x2d6ca8][(i * 3) % 4], 'pad');
    k.box(.98, 1.1, -.12, .3, .22, .24, C.dark);
    k.box(.98, 1.33, -.05, .36, .26, .03, 0x1b2226);
    k.box(.36, 1.02, .24, .09, .06, .15, 0x22282b, 'pad');
    k.shade(0, 0, 3.4, 1.7);
    k.block(0, 0, 2.6, .82, 1);
  });
  hung(name.toUpperCase(), 1.75, 2.62, -3.3, 3.4, .42, back, ink);
  hung('Espècies · Arròs · Te', -1.12, 2.62, -6, 1.75, .25, '#fffdf0', '#7a2216');
  hung('Llegums · Conserves', 1.12, 2.62, -6, 1.75, .25, '#fffdf0', '#7a2216');
  return {
    w, d, h, enter: [-.5, -2.6], lamps: [[0, 2.9, -2.2, 6], [-2.6, 2.9, -3.6, 5], [2.4, 2.9, -4.2, 6], [-1.1, 2.9, -7.4, 6], [1.1, 2.9, -9, 6], [0, 2.7, -10.9, 5]],
    till: { reach: 1.15, stand: [1.5, -2.42], yaw: 0, belt: { from: [.95, .99, -3.02], to: [1.95, .99, -3.08], bag: [2.45, .99, -3.02], turn: 0 }, eye: [3.75, 2.05, -1.05], at: [1.8, 1.1, -3.15], fov: 47 },
    clerk: ['polo_man', 1.95, -3.98, Math.PI], people: [['old_woman', [[-1.15, -6.4], [-1.15, -10.9], [-3.35, -10.9], [-3.35, -5.6], [-1.15, -5.6]]]],
  };
}

function market(k) {
  const w = 22, d = 20, h = 3.7;
  shell(k, w, d, h, { wall: 0xe9e8df, frame: C.dark, door: 2.8, lamps: [-9, -6.3, -2.9, .5, 3.9, 8].flatMap(x => [-3, -7.6, -12.2, -16.8].map(z => [x, z, 4.2])) });
  for (let i = 1; i < 16; i++) k.box(0, h - .005, -i * 1.25, w, .012, .02, 0xb9b6ac);
  for (let i = -8; i <= 8; i++) k.box(i * 1.3, h - .005, -d / 2, .02, .012, d, 0xb9b6ac);
  [
    ['Esmorzar', '#963c25', [['muesli', 'soap', 'coffee'], ['muesli', 'biscuits', 'coffee'], ['coffee', 'muesli', 'honey'], ['biscuits', 'tea', 'coffee', 'honey'], ['tea', 'honey', 'biscuits']]],
    ['Pasta i arròs', '#b0721a', [['rice', 'pasta'], ['pasta', 'rice', 'oil'], ['rice', 'pasta', 'tomato'], ['tomato', 'rice', 'pasta', 'spices'], ['spices', 'tomato']]],
    ['Conserves i oli', '#535c23', [['oil', 'water'], ['oil', 'tomato', 'chickpeas'], ['chickpeas', 'lentils', 'oil', 'tuna'], ['tuna', 'tomato', 'lentils', 'oil'], ['tuna', 'spices', 'chickpeas']]],
    ['Begudes', '#285b91', [['water', 'cola'], ['cola', 'lemonade', 'water'], ['juice', 'water', 'cola', 'lemonade'], ['juice', 'lemonade', 'cola'], ['crisps', 'juice']]],
  ].forEach(([title, color, lists], i) => {
    const x = -4.6 + i * 3.4;
    k.island(x, -12, 8, 1.1, 1.92, lists, lists.map((q, j) => spin(q, 1 + j)), new THREE.Color(color).getHex());
    k.board(`${i + 1}  ${title}`, x, 2.86, -7.86, 2.5, .42, color);
    for (const s of [-1, 1]) k.box(x + s, 3.38, -7.89, .012, .64, .012, C.steel);
  });
  k.at(0, -d + .74, 0, () => k.fridge(['Lactis', 'Iogurts', 'Formatges', 'Mantega', 'Frescos', 'Sucs', 'Begudes', 'Aigua', 'Lactis', 'Iogurts', 'Formatges', 'Sucs'], 1.6, [
    ['milk', 'milk', 'water', 'milk', 'water', 'juice', 'cola', 'water', 'milk', 'milk', 'milk', 'juice'],
    ['milk', 'yoghurt', 'cheese', 'butter', 'cheese', 'juice', 'cola', 'water', 'milk', 'yoghurt', 'cheese', 'juice'],
    ['milk', 'yoghurt', 'cheese', 'butter', 'yoghurt', 'juice', 'lemonade', 'water', 'milk', 'yoghurt', 'cheese', 'juice'],
    ['milk', 'yoghurt', 'cheese', 'butter', 'cheese', 'juice', 'lemonade', 'water', 'milk', 'yoghurt', 'cheese', 'juice'],
    ['yoghurt', 'butter', 'cheese', 'butter', 'butter', 'yoghurt', 'cola', 'lemonade', 'yoghurt', 'yoghurt', 'cheese', 'cheese'],
  ]));
  // greens along the left wall, the bakery along the right one
  const green = ['oranges', 'apples', 'pears', 'lemons', 'tomatoes', 'peppers', 'aubergines'];
  [-4.4, -8.2, -12, -15.6].forEach((z, i) => k.at(-8.4, z, 0, () => k.stand(spin(green, i * 2), 3, 4, .09)));
  k.at(-w / 2 + .02, -5.2, -half, () => k.board('Fruita i verdura', 0, 2.75, .08, 4.4, .56, '#3d7a2c'));
  k.at(-w / 2 + .5, -13.6, -half, () => k.shelf(9, .5, 2.1, [['soap'], ['soap', 'crisps'], ['crisps', 'biscuits'], ['biscuits', 'tea', 'crisps'], ['tea', 'coffee', 'honey']], { trim: 0x3d7a2c }));
  k.block(-w / 2 + .25, -13.6, .5, 9, 2.1);
  k.at(w / 2 - .5, -13, half, () => {
    k.shelf(6, .5, 2.1, [['biscuits', 'muesli'], ['bread'], ['bread'], ['bread'], ['honey', 'biscuits', 'tea']], { trim: C.wood, back: C.pale });
    k.board('Forn de pa', 0, 2.75, -.42, 3.4, .56, '#8a5a2b');
  });
  k.block(w / 2 - .25, -13, .5, 6, 2.1);
  for (const z of [-10.6, -11.5, -14.2, -15.1]) k.bread(8.5, z);
  for (const [x, open] of [[4.9, true], [8.1, false]]) k.at(x, -3.6, 0, () => { // two tills, the first one open
    k.box(0, .43, 0, .66, .86, 3.3, C.cream);
    k.box(-.335, .5, 0, .015, .5, 3.2, C.green);
    k.box(0, .07, 0, .7, .14, 3.34, C.dark);
    k.box(0, .87, -.75, .56, .03, 1.7, 0x23282a);
    k.box(0, .875, .95, .6, .03, 1.3, C.steel);
    k.box(0, .885, .16, .5, .014, .3, 0x16262b);
    for (const s of [-1, 1]) k.box(s * .31, .9, 0, .04, .06, 3.3, C.steel);
    k.box(.24, 1.15, -.35, .05, .5, .05, C.dark);
    k.box(.24, 1.42, -.35, .06, .28, .36, 0x1b2226);
    k.box(-.24, 1.03, .55, .05, .3, .05, C.dark);
    k.box(-.26, 1.2, .55, .11, .16, .09, 0x22282b, 'pad');
    k.box(0, 1.6, -1.55, .05, 1.5, .05, C.steel);
    for (const [z, yaw] of [[-1.6, Math.PI], [-1.5, 0]]) k.at(0, z, yaw, () => k.board(open ? 'Caixa 1' : 'Tancada', 0, 2.45, .02, .8, .24, open ? '#17604a' : '#8b1b1f'));
    k.box(.95, .46, .95, .4, .07, .4, C.dark, 'pad'); // the stool, pushed back
    k.box(.95, .23, .95, .06, .46, .06, C.steel);
    k.box(.95, .02, .95, .44, .04, .44, C.dark, 'drum');
    k.shade(0, 0, 1.6, 4.4);
    k.block(0, 0, .7, 3.34, 1);
  });
  k.stack(-1.95, -1, 7);
  k.stack(-2.5, -1, 5);
  for (const s of [-1, 1]) { // the gates that listen for unpaid things
    k.box(s * 1.32, .78, -.62, .07, 1.56, .5, 0xdfe3e2, 'pad');
    k.box(s * 1.32, 1.4, -.62, .08, .05, .36, C.red, 'light');
    k.block(s * 1.32, -.62, .08, .5, 1.5);
  }
  k.at(6.5, -.2, Math.PI, () => k.board('Moltes gràcies per la visita', 0, 3.12, 0, 6, .44));
  return {
    w, d, h, enter: [0, -3.2], lamps: [[0, 3.2, -3, 9], [4.6, 3.1, -3.4, 7], [-8.2, 3.2, -6, 9], [-2.9, 3.2, -11, 8], [3.9, 3.2, -12, 8], [0, 3.1, -17.2, 9]],
    till: { reach: 1.5, stand: [4.12, -3.35], yaw: half, belt: { from: [4.9, .89, -4.9], to: [4.9, .89, -3.5], bag: [4.88, .89, -2.7], turn: -half }, eye: [2.35, 2.05, -1.35], at: [5.05, 1.08, -3.7], fov: 45 },
    clerk: ['office_woman', 5.7, -3.4, -half],
    people: [['mum', [[-2.9, -8.6], [-2.9, -15.3]]], ['old_man', [[-6.3, -5.2], [-6.3, -15]]], ['student_m', [[3.9, -15.4], [3.9, -9]]], ['chore_man', [[-6, -17.6], [6, -17.6]]]],
  };
}

export function build(door, ground) {
  const big = door.kind === 'super', floors = new Floors({ x: door.x, z: door.z, y: ground, yaw: Math.atan2(-door.nx, door.nz) });
  const print = new Print(), k = new Fittings(floors, print, shopPrices(!big)), plan = big ? market(k) : corner(k, door.name);
  const root = k.finish(), view = outlook(plan.w), mark = new THREE.InstancedMesh(new THREE.BoxGeometry(), aloof(new THREE.MeshBasicMaterial({ color: 0xffd23a })), 4);
  root.add(tiles(plan.w, plan.d, big ? .8 : .6, big ? 196 : 186), view, mark);
  mark.frustumCulled = false;
  root.position.set(door.x, ground, door.z);
  root.rotation.y = -floors.fa;
  root.updateMatrixWorld(true);
  const c = Math.cos(floors.fa), s = Math.sin(floors.fa), m = new THREE.Matrix4(), size = new THREE.Vector3(), { stand, reach, eye, at, fov } = plan.till;

  /** What she looks at within arm's reach: the way of the eye decides between left and right, its height between the shelves. */
  function aim(f, bike) {
    const [x, z] = room.local(f.pos), way = bike.camYaw + bike.look - floors.fa, up = bike.camPitch * .8 - .1;
    let best = null, least = 1.05;
    for (const q of k.slots) {
      const dx = q.x - x, dz = q.z - z, flat = Math.hypot(dx, dz);
      if (flat > (q.up ? 1.35 : 1.25) || (!q.up && dx * q.nx + dz * q.nz > -.15)) continue;
      const a = Math.atan2(dx, -dz) - way, side = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), rise = Math.abs(Math.atan2(q.y - 1.5, flat) - up);
      const cost = side + rise * (q.up ? .35 : .8) + flat * .15;
      if (side < .95 && cost < least) { least = cost; best = q; }
    }
    return best;
  }
  const room = {
    kind: door.kind, floors, root, print, lamps: plan.lamps, clerk: plan.clerk, people: plan.people, enter: plan.enter, aimed: null,
    bag: big ? { title: door.name.toUpperCase(), line: 'S U P E R M E R C A T' } : { title: door.name.toUpperCase(), line: 'A L I M E N T A C I Ó' },
    local({ x, z }) {
      const dx = x - floors.fx, dz = z - floors.fz;
      return [dx * c + dz * s, dz * c - dx * s];
    },
    till: {
      ...plan.till,
      near: (x, z) => Math.hypot(x - stand[0], z - stand[1]) < reach,
      shot(f) {
        const place = ([x, y, z]) => { const [a, b] = floors.out(x, z); return [a, f.y - f.lift + y, b]; };
        return { from: place(eye), at: place(at), fov };
      },
    },
    update({ foot, G, carried }) {
      const q = room.aimed = foot.act || foot.shot || foot.ask.open || carried?.packed ? null : aim(foot, G.bike);
      mark.visible = !!q;
      if (!q) return;
      [[0, q.h / 2, q.w, .013], [0, -q.h / 2, q.w, .013], [q.w / 2, 0, .013, q.h], [-q.w / 2, 0, .013, q.h]].forEach(([a, b, w, h], i) => mark.setMatrixAt(i, m.makeTranslation(a, b, .012).scale(size.set(w, h, .006)).premultiply(q.m)));
      mark.instanceMatrix.needsUpdate = true;
    },
    take(slot) {
      const piece = k.take(slot), [x, z] = floors.out(slot.x, slot.z);
      return { ...piece, at: [x, floors.fy + slot.y, z] };
    },
    back(slot) { k.back(slot); },
    dusk(night) { view.material.color.setScalar(1 - .9 * night); },
    dispose() {
      for (const o of [...root.children]) if (o.material === print.standing) { // its sheet may leave with the bag
        o.geometry.dispose();
        o.dispose?.();
        o.removeFromParent();
      }
      dispose(root);
    },
  };
  const till = floors.out(...stand);
  room.map = {
    zoom: big ? 5 : 8, // a shop is small: closer than the halls of the metro
    names: [{ x: till[0], z: till[1], text: 'Till', turn: floors.fa }],
    draw(g, x, z, scale, cx, cy, w, h, night) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = night ? '#222931' : '#cfd6d2';
      g.fillRect(0, 0, w, h);
      g.setTransform(scale, 0, 0, scale, cx - x * scale, cy - z * scale);
      g.beginPath();
      for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) g.lineTo(...floors.out(a * plan.w / 2, -b * plan.d));
      g.closePath();
      g.fillStyle = night ? '#3d4449' : '#fff8ed';
      g.fill();
      g.strokeStyle = night ? '#bcbcaf' : '#757673';
      g.lineWidth = .1;
      g.beginPath();
      for (const l of floors.walls) {
        g.moveTo(l.ax, l.az);
        g.lineTo(l.bx, l.bz);
      }
      g.stroke();
      g.fillStyle = '#19955b';
      g.fillRect(door.x - .6, door.z - .6, 1.2, 1.2);
    },
  };
  return room;
}
