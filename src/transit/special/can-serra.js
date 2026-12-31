// Can Serra, L1 (platforms of 2018, hall and passage of November 2020): red floor, white walls, black vault, the plainest and strongest of the three-colour stations of 1987. Eighteen metres down: from the hall long stairs lead to a passage half way, and from its end others to both platforms.
import { redFloor, close, breath, BRICK, SAND, SLATE, LETTERS } from './clones/l1.js'; import { finish, tidy, passage, flights, Way } from './clones/hall.js'; import { hall } from '../kit/halls.js'; import { housed, ART } from './clones/l1-halls.js';

const MIDDLE = 5.4, LONG = 21;

export function facts(f) { f.parts[0].high = 5.5; tidy(f, { ceiling: { kind: 'paint', color: '#121212' }, floor: SLATE }); Object.assign(f.halls[0], { gates: 7, ownGates: true, beam: false, office: 'no', bare: ['far'], machines: 2, open: true, gateAt: .5, light: { amb: [.05, .048, .043], room: [[.02, .02, .02], [.22, .2, .16], [.04, .04, .035]] }, wall: [{ from: 0, to: 3, kind: 'tile', color: '#e0dbcf', joint: '#a39f94', size: [15, 15], gap: .3, gloss: .55 }] }); }
/** Turnstiles and doors of the eighties, pale strips to follow in the slate. */
export const dress = housed({ '*': { gates: 'ddddttt', beam: true, booth: { wall: 'far', at: 0 }, more: (k, { x0, x1, y, gz }, fin) => k.floor(x0 + .3, gz - 1.75, x1 - .3, gz - 1.35, y + .003, fin({ kind: 'tile', color: '#cdc7b8', joint: '#3b3833', size: [40, 10], gap: 1.1, gloss: .45 })) } });

export async function halls(K, S, below) {
  const P = S.parts[0], F = S.floors, mat = o => finish(S, o.kind, o.color, o), look = { wall: [[0, 9, mat(BRICK)]], floor: mat(SAND), roof: mat({ kind: 'paint', color: '#131312', gloss: .15 }), step: '#9a8b6e' }, plain = { floor: SAND, ceiling: { kind: 'paint', color: '#131312' }, wall: [{ from: 0, to: 3, ...BRICK }], light: { amb: [.05, .048, .044], room: [[.02, .02, .02], [.24, .23, .21], [.05, .045, .04]] } };
  S.plans = []; S.links ||= []; S.street = []; S.rooms ??= new Map(); const [fx, fz] = P.way.out(0, P.half + 60), e = 1;
  const shut = ['left', 'right'].map(wall => ({ wall, at: -3.5, half: 0 })), meet = { ...plain, id: 'distribuidor', turn: true, P, e, x: fx, z: fz, top: P.y + MIDDLE + 4.5, depth: 4.5, D: [], gates: 2, gaps: shut, want: [{ to: null, at: [fx, fz] }] }; S.plans.push(meet); await hall(S, meet, 0, below); await breath();
  const g = meet.plugs[0], top = P.y + P.part.depth - (S.facts.halls[0].depth || 5), rise = top - g.y, [[run]] = flights(rise, 99), length = LONG + run + 1.4, end = [g.at[0] + g.n[0] * length, g.at[1] + g.n[1] * length];
  passage(S, new Way([g.at, end]), { ...look, y: g.y, segs: [[LONG, 0], [run, rise]], w: 1.95, h: 2.6, zone: 'k0', esc: true }); F.link(g.zone, 'k0'); await breath();
  const to = new Way([[end[0] - g.n[0] * 10, end[1] - g.n[1] * 10], end]), over = { ...P, part: { ...P.part, shape: 'box' }, way: to, half: 10, y: top, zone: 'k0', strips: [{ x0: -1.95, x1: 1.95, wall: 1, rims: [] }], holes: [], tracks: [-99] }, fact = { ...S.facts.halls[0], P: over, e: -1, x: end[0], z: end[1], top: top + 4.5, depth: 1, D: [] };
  S.plans.push(fact); const R = await hall(S, fact, 1, below); if (R) S.rooms.set(fact.id, R);
}

export async function stage(K, S, P, cut) {
  const mat = o => finish(S, o.kind, o.color, o), serra = LETTERS.out(S.sheet, 'Av. Can Serra', 0), park = LETTERS.out(S.sheet, 'Parc de les Planes', 0);
  const { st } = redFloor(K, S, P, cut, { shelf: { f: mat({ kind: 'stone', color: '#d9cfb6', joint: '#aaa088', size: [300, 90], gap: .15, gloss: .6 }), y: .46, deep: .44, thick: .09 }, hoses: a => [a.d * -21], bins: () => [-27, 18], signs: () => [[-31, serra, park], [27, serra, park]], screens: () => [-14, 13] });
  await close(st, { inset: .02 });
}
