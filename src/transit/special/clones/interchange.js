// Places that two stations share. First the straight way under the Carrer del Rosselló that ties Diagonal (L3, L5) and Provença (FGC) together, 326 m from end to end. The part between L5 and the railway belongs to both stations: each builds all of it, and she changes from one to the other in its middle (x.js, `next`).
import { T, track } from '../../timetable.js'; import { signs } from '../../kit/signs.js'; import { platform, survey } from '../../kit/platform.js'; import { breath } from '../../kit/shape.js';
const C = [-932.5, -831.4], R = Math.SQRT1_2;
/** n metres along the street from the middle of the L5 platforms towards the Besòs, e metres to the right of that. */
export const rossello = (n, e) => [C[0] + (n + e) * R, C[1] + (e - n) * R];
export const HIGH = { metro: 36.11, fgc: 35.43 }; // true heights of its two ends

const SLATE = { kind: 'stone', color: '#6b6d6a', joint: '#54565a', gloss: .75, size: [120, 60], gap: .15 }, COVE = { kind: 'panel', color: '#bdbbb2', joint: '#66645f', gloss: .5, size: [90, 200], gap: 1 };
/** Coves of light over grey granite on both sides, and a line of round lamps down the dark ceiling. */
const coves = (k, c) => { const f = c.fin(COVE), l = c.fin({ kind: 'glow', color: '#fffdf4', glow: 6 }), g = c.fin({ kind: 'glow', color: '#fffdf6', glow: 7 }), a = Math.max(c.s0, 1.4), b = Math.min(c.s1, c.len - 1.4); if (b > a) for (const s of [-1, 1]) { const X = s * c.w, x = s * (c.w - .62), P = [[X, c.y(a) + 2.3, -a], [X, c.y(b) + 2.3, -b], [x, c.y(b) + c.high, -b], [x, c.y(a) + c.high, -a]]; if (s > 0) P.reverse(); k.quad(...P, f); const e = s * (c.w - .3), L = [[e - .03, c.y(b) + 2.5, -b], [e + .03, c.y(b) + 2.5, -b], [e + .03, c.y(a) + 2.5, -a], [e - .03, c.y(a) + 2.5, -a]]; k.quad(...L, l); } for (let s = Math.ceil(c.s0 / 3) * 3; s < c.s1; s += 3) k.rod([0, c.y(s) + c.high - .012, -s], [0, c.y(s) + c.high - .008, -s], .1, g, 16, .1, true); };
/** w: half its width; walks: moving walkways on either hand. */
export const cove = (w, walks) => ({ w, high: 2.95, floor: { kind: 'stone', color: '#34363a', joint: '#1f2124', gloss: 1.8, size: [60, 60], gap: .12 }, roof: { kind: 'panel', color: '#303236', joint: '#17181a', gloss: .34, size: [120, 120], gap: .3 }, wall: [[0, 2.95, SLATE]], lamps: [[.3 - w, 2.5, 1.35, .03], [w - .3, 2.5, 1.35, .03], [0, 2.9, .5, .05]], amb: [.035, .036, .038], room: [[.05, .05, .055], [.26, .26, .26], [.05, .05, .055]], ...(walks && { walks: [[-2.1, 1], [2.1, -1]], strip: { kind: 'glow', color: '#cfe0ff', glow: 2.6 } }), sign: 2.3, more: coves });

const line = (S, id, to, name) => signs.way(S.sheet, T.lines.find(l => l.id === id), to, name), end = n => rossello(n, 2);
/** The shared passage as one of a plan's `ways`. here: 'metro' or 'fgc', room: the wall of that station's landing before it. */
export const toOther = (here, room) => ({ from: { point: end(-65), dir: 225, sea: HIGH.metro, room: here === 'metro' && room }, to: { point: end(-158.25), dir: 45, sea: HIGH.fgc, room: here === 'fgc' && room }, w: 1.6, next: here === 'metro' ? 'provenca' : 'diagonal', long: { ...cove(3.3, true), signs: S => [line(S, 'L5', 'Vall d\'Hebron', 'Diagonal'), line(S, 'L6', 'Sarrià', 'Provença')] } });

/** The platforms of another station in the frame of S, measured and not drawn: what a hall lies along that both stations build. part: what of its facts gives the measures. */
export async function neighbour(S, id, part) { for (const [i, t] of T.tracks.entries()) if (t.stops.some(s => s.stop.station === id)) { track(i); await breath(); } return platform(S, part, survey(id, part), S.sheet, 'x' + id); }
/** Where a point of the frame lies along a way, near its place z: [x, z]. */
export const seat = (way, z, p) => { const o = way.at(-z), c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = p[0] - o.x, dz = p[1] - o.z; return [way.plan(dx * c + dz * s, -z), z + dz * c - dx * s]; };
/** A grille across an opening at x of a way, z[0] to z[1], that is drawn and bars the way for as long as open() says no. */
export function shutter(K, S, way, { x, z: [z0, z1], y, high, zone, open }) {
  const F = S.floors, bars = new K.THREE.Group(), zinc = S.finishes.add({ kind: 'paint', color: '#8c9092', gloss: .4 }), m = (z0 + z1) / 2; F.in(zone); const bar = F.wall(way.out(x, z0), way.out(x, z1), y - .2, y + 3, { gate: true, open: 0 });
  bars.add(S.room({ box: [x - 4, y, z0, x + 4, y + 3, z1], tubes: [[x - 2, y + 2.9, m, x + 2, y + 2.9, m, 1, .04]], amb: [.1, .1, .1], zone }, k => k.along(way, () => { for (let z = z0 + .1; z < z1; z += .17) k.box(x - .012, y + .04, z, x + .012, y + high - .1, z + .025, zinc, 'yY'); for (const h of [.06, high / 2 - .1, high - .15]) k.box(x - .03, y + h, z0, x + .03, y + h + .06, z1, zinc); }))); S.group.add(bars); F.in(null);
  S.ticks.push(() => { const up = open(); bar.open = up ? 1 : 0; bars.visible = !up; });
}
