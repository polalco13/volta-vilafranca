// Where the nightclub stands: the old industrial building at Carrer dels Almogàvers 122. Light, because the start of the game reads it. Everything else is loaded when somebody comes near: docs/NIGHTCLUB.md.
import { project } from '../city.js';
import { H } from '../land.js';

export const NAME = 'Razzmatazz', ADDRESS = 'Carrer dels Almogàvers 122';
/** The building in the land register's numbers, as the cells of the city hold them. */
const BUILDING = 54780;
const [ax, az] = project(41.397637, 2.1909421), [bx, bz] = project(41.397821, 2.1911901);
/** The street wall. Its frame: x to the right as one looks at it from the street, z out of the wall towards the street. yaw is also the way in. */
export const wall = { x: (ax + bx) / 2, z: (az + bz) / 2, length: Math.hypot(bx - ax, bz - az), yaw: Math.atan2(az - bz, ax - bx) };
const c = Math.cos(wall.yaw), s = Math.sin(wall.yaw);
export const toWorld = (x, z) => [wall.x + x * c - z * s, wall.z + x * s + z * c];
export const toWall = (x, z) => [(x - wall.x) * c + (z - wall.z) * s, (z - wall.z) * c - (x - wall.x) * s];
/** The barriers of the queue: x of each, z of the row. */
export const BARRIERS = { x: [3, 5.25, 7.5, 9.75, 12], z: 2.35, w: 2.1 };
export const ground = streets => { const [x, z] = toWorld(0, 2); return H(x, z) + streets.height(x, z); };

/** Draws the club instead of the house the register would give, in the cell that owns it. The walls one bumps into stay those of the register. */
export function clubHouse(streets, city) {
  city.gone.add(BUILDING);
  return {
    *add(cell) {
      if (!cell.pack.head.own) return;
      const i = cell.pack.get('gid').subarray(0, cell.pack.head.own).indexOf(BUILDING);
      if (i < 0) return;
      const xz = cell.pack.lines('ring').of(cell.pack.get('rings')[i]), ring = Array.from({ length: xz.length / 2 }, (_, n) => toWall(xz[n * 2], xz[n * 2 + 1]));
      for (const x of BARRIERS.x) for (let k = -1; k <= 1; k++) streets.post(...toWorld(x + k * .8, BARRIERS.z), .3);
      const mine = cell.club = {};
      import('./house.js').then(m => { if (cell.club === mine) cell.group.add((mine.house = clubHouse.now = m.house(ring, ground(streets))).root); }).catch(e => console.error(NAME, e));
    },
    *remove(cell) {
      const mine = cell.club;
      cell.club = null;
      mine?.house?.dispose();
      if (mine?.house && clubHouse.now === mine.house) clubHouse.now = null;
    },
  };
}
