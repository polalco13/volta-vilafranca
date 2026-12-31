// Every way down from the street, from one small file (tools/transit/doors.mjs): the pavement shows them long before any station is built.
import { world } from '../passeig/frame.js';
const list = fetch('./data/transit/doors.json').then(r => r.ok ? r.json() : []).catch(() => []); let L = [];
/** Entrances measured on the city's 1:500 map and in the LiDAR survey, in the frame of Passeig de Gràcia: s of the first step and of the far end of the opening, t of the middle of the stairs. The steps go down towards smaller s. */
const SURVEYED = { 'E.42501': { from: 60.3, to: 54.6, t: -15.6 } };
function surveyed(d) {
  const q = SURVEYED[d.id];
  if (!q) return d;
  const [x, z] = world((q.from + q.to) / 2, q.t), [ax, az] = world(q.from, q.t), [bx, bz] = world(q.to, q.t);
  return { ...d, x, z, yaw: Math.atan2(bx - ax, az - bz), long: q.from - q.to };
}
/** { station, x, z, yaw, kind, id, street, long }: the middle of the stairwell; yaw: the way its steps go down; kind 0 stairs, 1 escalator, 2 lift, 3 and 4 a door on the level (gate.js): x, z the middle of its opening, yaw the way one goes in; long: length of the opening where it is not the usual one. */
export const doorsReady = list.then(q => L = q.map(([station, x, z, yaw, kind, id, street]) => ({ station, x, z, yaw: yaw * Math.PI / 180, kind, id, street })).map(surveyed));
export const doors = () => L;
/** Entrances whose parapet is built as it really stands (special/urquinaona/street.js, models/boca_passeig_de_gracia.js; the halls under the viaduct of L10: special/clones/viaduct-street.js), so the general model stays away: half width, half length of the opening, and, where an escalator lies on the right of who looks up the steps and a road on the left, how far to the right people can stand. */
export const BUILT = { 'E.42401': [2.12, 4.3], 'E.42411': [1.72, 3.65], 'E.42501': [.96, 2.85, 3.5], ...Object.fromEntries(['E.95401', 'E.95402', 'E.95403', 'E.95301', 'E.95302', 'E.95303', 'E.95201', 'E.95202', 'E.95203', 'E.95101', 'E.95102', 'E.95103'].map(id => [id, [1.2, 0]])) };
export const doorsOf = station => L.filter(d => d.station === station);
/** How the model in the street stands for a door: its middle lies 1.66 m behind the first step, .74 m before the middle of the usual well, and it looks up the steps. */
export const BACK = .74, stand = d => { const back = d.long ? d.long / 2 - 1.66 : BACK; return { x: d.x - Math.sin(d.yaw) * back, z: d.z + Math.cos(d.yaw) * back, yaw: d.yaw + Math.PI }; };
export const inCell = (cx, cz) => L.filter(d => Math.floor(d.x / 512) === cx && Math.floor(d.z / 512) === cz);
