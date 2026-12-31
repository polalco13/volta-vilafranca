import { usual, close, dice, LETTERS } from './usual.js';
import { Screen, SANS, hang, lozenge } from '../../kit/signs.js';
import { screen, stopsAt } from '../../kit/screen.js';
import { Way } from '../../kit/shape.js';

export const LIME = '#8fd31b', INK = '#17200b';
/** The floor of the line: black speckled stone, polished. */
export const BLACK = { kind: 'stone', color: '#1f1e1d', joint: '#0f0e0e', size: [60, 60], gap: .2, gloss: 1.4 };
const PX = 340, NAME = 5, MAP = 2.2, BAND = .34, STRIP = .2;

const write = (g, t, x, y, px, o = {}) => { g.font = `${o.w || 500} ${px}px ${SANS}`; g.fillStyle = o.c || '#fff'; g.textAlign = o.a || 'left'; g.textBaseline = 'middle'; g.fillText(t, x, y, o.max); return Math.min(o.max || 1e9, g.measureText(t).width); };
const arrow = (g, x, y, r, a, c = '#fff') => { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = c; g.lineWidth = r * .3; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r * .8, 0); g.moveTo(r * .1, -r * .7); g.lineTo(r * .85, 0); g.lineTo(r * .1, r * .7); g.stroke(); g.restore(); };
const pictogram = (g, x, y, h, kind) => {
  g.fillStyle = kind === 'chair' ? '#1f4fb0' : '#fff'; g.fillRect(x, y, h, h); const c = kind === 'chair' ? '#fff' : '#111'; g.strokeStyle = g.fillStyle = c; g.lineWidth = h * .09;
  if (kind === 'chair') { g.beginPath(); g.arc(x + h * .46, y + h * .64, h * .21, -.4, Math.PI * 1.45); g.stroke(); g.beginPath(); g.arc(x + h * .42, y + h * .17, h * .07, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + h * .42, y + h * .27); g.lineTo(x + h * .44, y + h * .53); g.lineTo(x + h * .66, y + h * .53); g.lineTo(x + h * .76, y + h * .8); g.stroke(); }
  if (kind === 'lift') { g.strokeRect(x + h * .2, y + h * .38, h * .6, h * .5); g.beginPath(); g.moveTo(x + h * .5, y + h * .38); g.lineTo(x + h * .5, y + h * .88); g.stroke(); arrow(g, x + h * .34, y + h * .2, h * .12, -Math.PI / 2, c); arrow(g, x + h * .66, y + h * .2, h * .12, Math.PI / 2, c); }
  if (kind === 'out') { g.strokeRect(x + h * .2, y + h * .48, h * .6, h * .36); g.fillStyle = '#fff'; g.fillRect(x + h * .36, y + h * .4, h * .28, h * .2); arrow(g, x + h * .5, y + h * .4, h * .22, -Math.PI / 2, c); }
  return h;
};

export const L11 = {
  /** 5 m of the lime band, lit from behind: the name and the black lozenge. */
  name: S => S.sheet.put('l11-name', NAME * PX, BAND * PX, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#9ee02a'); k.addColorStop(1, '#7cc012'); g.fillStyle = k; g.fillRect(0, 0, w, h); write(g, S.facts.name, 150, h * .54, h * .62, { c: INK, max: 900 }); lozenge(g, 1290, h * .5, h * .38, '#131313', '#fff'); g.fillStyle = '#131313'; g.beginPath(); g.arc(1290 + h * .56, h * .78, h * .11, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); }),
  /** The black strip above it: the way out. */
  strip: (S, dir = -1) => S.sheet.put('l11-strip' + dir, NAME * PX, STRIP * PX, (g, w, h) => { g.fillStyle = '#0c0d0e'; g.fillRect(0, 0, w, h); const s = h * .66, y = h * .17; let x = 420; if (dir < 0) { arrow(g, x, h / 2, s * .4, Math.PI); x += s; } x += pictogram(g, x, y, s, 'out') + 10; x += write(g, 'Sortida', x, h * .54, h * .56, { w: 600 }) + 16; for (const k of ['lift', 'chair']) x += pictogram(g, x, y, s, k) + 8; if (dir > 0) arrow(g, x + s * .6, h / 2, s * .4, 0); }),
  /** The five stops of the line on black, as high as band and strip together. */
  map: (S, stops) => S.sheet.put('l11-map', MAP * PX, (BAND + STRIP) * PX, (g, w, h) => { g.fillStyle = '#0c0d0e'; g.fillRect(0, 0, w, h); const X = i => 110 + (w - 270) * i / Math.max(1, stops.length - 1), y = h * .74; g.strokeStyle = LIME; g.lineWidth = 7; g.beginPath(); g.moveTo(X(0), y); g.lineTo(X(stops.length - 1), y); g.stroke(); stops.forEach((s, i) => { const on = s === S.facts.name; g.fillStyle = on ? '#0c0d0e' : '#fff'; g.beginPath(); g.arc(X(i), y, on ? 10 : 7, 0, 7); g.fill(); if (on) { g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); } g.save(); g.translate(X(i) + 4, y - 16); g.rotate(-.72); write(g, s, 0, 0, on ? 21 : 17, { w: on ? 700 : 400, max: 145, c: on ? LIME : '#fff' }); g.restore(); }); for (const x of [26, w - 74]) { g.fillStyle = LIME; g.fillRect(x, y - 24, 48, 48); write(g, 'L11', x + 24, y + 2, 25, { w: 700, a: 'center', c: INK }); } }),
  /** A hanging sign with the way out; dir -1 left, 0 up, 1 right. */
  out: (S, dir = 0, text = 'Sortida') => S.sheet.put(`l11-out${dir}${text}`, 640, 92, (g, w, h) => { g.fillStyle = '#0d0e10'; g.fillRect(0, 0, w, h); let x = 24; const s = 56, y = 18; if (dir <= 0) { arrow(g, x + 22, h / 2, 22, dir ? Math.PI : -Math.PI / 2); x += 60; } for (const k of ['chair', 'lift']) x += pictogram(g, x, y, s, k) + 8; x += pictogram(g, x, y, s, 'out') + 14; write(g, text, x, h * .54, 42, { w: 600, max: w - x - (dir > 0 ? 74 : 16) }); if (dir > 0) arrow(g, w - 40, h / 2, 22, 0); }),
  /** Where the trains go, for the walls of halls and corridors. */
  trains: (S, dir = 0) => S.sheet.put('l11-trains' + dir, 640, 110, (g, w, h) => { g.fillStyle = '#0d0e10'; g.fillRect(0, 0, w, h); arrow(g, 44, h / 2, 24, [-Math.PI / 2, 0, Math.PI / 2, Math.PI][dir + 1]); pictogram(g, 84, 24, 62, 'lift'); pictogram(g, 154, 24, 62, 'chair'); g.fillStyle = LIME; g.fillRect(224, 24, 62, 62); write(g, 'L11', 255, 57, 32, { w: 700, a: 'center', c: INK }); write(g, 'Trinitat Nova', 302, 38, 35, { w: 600 }); write(g, 'Can Cuiàs', 302, 78, 35, { w: 600 }); }),
  /** The beam over a row of gates: green arrows, and what may not come in. */
  over: (S, inn) => S.sheet.put('l11-over' + inn, 1000, 92, (g, w, h) => { g.fillStyle = '#0b0c0d'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = (i + .5) * w / 4, shut = !inn && i === 2; if (shut) { g.strokeStyle = '#ff3a20'; g.lineWidth = 8; g.beginPath(); g.moveTo(x - 17, 28); g.lineTo(x + 17, 62); g.moveTo(x + 17, 28); g.lineTo(x - 17, 62); g.stroke(); } else arrow(g, x, h / 2, 24, Math.PI / 2, '#35f070'); if (i % 2) continue; for (const d of [92, 146]) { g.fillStyle = '#f4f4f1'; g.fillRect(x + d - 23, 23, 46, 46); g.strokeStyle = '#17181a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + d - 13, 52); g.lineTo(x + d + 12, 52); g.moveTo(x + d - 2, 38); g.lineTo(x + d - 2, 60); g.stroke(); g.strokeStyle = '#d0021b'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + d - 18, 28); g.lineTo(x + d + 18, 64); g.stroke(); } } }),
  door: S => S.sheet.put('l11-exit', 160, 80, (g, w, h) => { g.fillStyle = '#0d5a34'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#eef7f1'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.fillRect(84, 14, 32, 52); arrow(g, 40, 40, 20, Math.PI, '#eef7f1'); g.strokeStyle = '#0d5a34'; g.lineWidth = 6; g.beginPath(); g.moveTo(94, 60); g.lineTo(101, 43); g.lineTo(97, 30); g.lineTo(108, 36); g.moveTo(101, 43); g.lineTo(110, 53); g.stroke(); }),
};

/** One half of the twin sign that hangs over every platform of the line: green lamps on black under the name of an end of the line. */
class Lamps extends Screen {
  draw(line, to, L) {
    const key = to + L.join(); if (key === this.was) return; this.was = key; const g = this.g, w = 384, h = 144; g.fillStyle = '#0a0b0b'; g.fillRect(0, 0, w, h); write(g, `Direcció ${to}`, 14, 20, 25, { w: 600, max: w - 24 });
    g.save(); g.fillStyle = '#7dff3c'; g.font = '700 27px Menlo, "Courier New", monospace'; g.textBaseline = 'middle'; g.fillText('PROPER TREN', 14, 66); g.textAlign = 'right'; g.fillText(L[0] || '', w - 14, 66, 150); g.textAlign = 'left'; g.fillText(L[1] ? `SEGÜENT  ${L[1]}` : to.toUpperCase(), 14, 110, w - 28); g.fillStyle = 'rgba(0,0,0,.45)'; for (let y = 44; y < h; y += 5) g.fillRect(0, y, w, 1.6); g.restore(); this.map.needsUpdate = true;
  }
}

/** Band, strip and map of stops along a wall. at: [u, y] of the lower edge, lean: how far it comes forward on its way up, shift: metres by which the row of panels begins before the platform. */
export function band(st, R, a, { at: [u, y], lean = 0, thick = .1, shift = 0 } = {}) {
  const { S, half } = st, T = BAND + STRIP, up = v => [u - lean * v / T, y + v], back = st.mat('paint', '#17181a', { gloss: .3 }), name = L11.name(S), way = [L11.strip(S, -1), L11.strip(S, 1)], map = L11.map(S, a.stops), part = (r, from, to) => { const [p, q] = a.d > 0 ? [from, to] : [1 - to, 1 - from], w = r[2] - r[0]; return [r[0] + w * p, r[1], r[0] + w * q, r[3]]; };
  R.solid(s => { st.skin(s, a, [[u + thick, y], [u, y]], -half, half, back); st.skin(s, a, [up(T), [u + thick, y + T]], -half, half, back); });
  R.pic(s => { let from = -half - shift; for (let i = 0; from < half - .05; i++) { const l = i % 2 ? MAP : NAME, z = Math.max(-half, from), e = Math.min(half, from + l), p = (z - from) / l, q = (e - from) / l; if (e - z > .05) if (i % 2) st.pic(s, a, part(map, p, q), z, e, up(0), up(T), .5); else { st.pic(s, a, part(name, p, q), z, e, up(0), up(BAND), .62); st.pic(s, a, part(way[(i / 2) % 2], p, q), z, e, up(BAND), up(T), .4); } from += l; } });
}

/** The glass wall along the rim: the kit's doors between grey posts, under a beam with a round shoulder. */
export function guards(st, R, a) {
  const { half } = st, grey = st.mat('paint', '#868a89', { gloss: .55 }), post = st.mat('paint', '#6e7271', { gloss: .45 }), dark = st.mat('paint', '#26292b', { gloss: .3 }), { L, wide } = stopsAt(st.line.id), reach = wide / 2 + .12;
  R.solid(s => { st.skin(s, a, [[.2, 2.8], [.29, 2.77], [.35, 2.69], [.37, 2.58], [.37, 2.3]], -half, half, grey); st.skin(s, a, [[.37, 2.3], [.35, 2.28], [.35, 2.1], [.2, 2.1]], -half, half, post, { flat: true }); st.skin(s, a, [[.02, 2.8], [.2, 2.8]], -half, half, grey); });
  R.solid(s => { for (const z of L) for (const e of [-1, 1]) { const c = z + e * (reach + .13); st.box(s, a, .18, .34, 0, 2.12, c - .13, c + .13, post, 'yY'); st.box(s, a, .34, .343, .5, .62, c - .05, c + .05, dark); } for (let z = -half + .8; z < half; z += 1.6) st.box(s, a, .37, .374, 2.5, 2.53, z - .012, z + .012, dark); });
}

/** Post for help and news, black below and yellow above. */
function post(st, R, a, z) {
  const black = st.mat('paint', '#131415', { gloss: .6 }), yellow = st.mat('paint', '#e8cf00', { gloss: .55 }), foot = st.mat('metal', '#9b9d9b', { gloss: .6 }), u = a.W - .34, x = st.X(a, u), r = st.S.sheet.put('l11-help', 110, 250, (g, w, h) => { g.fillStyle = '#e8cf00'; g.fillRect(0, 0, w, h); g.fillStyle = '#17181a'; g.beginPath(); g.arc(34, 34, 19, 0, 7); g.arc(78, 34, 19, 0, 7); g.fill(); write(g, 'i', 78, 36, 28, { w: 800, a: 'center', c: '#e8cf00' }); write(g, '!', 34, 36, 28, { w: 800, a: 'center', c: '#e8cf00' }); write(g, 'Sos Info', w / 2, 72, 22, { w: 700, a: 'center', c: '#17181a' }); g.fillStyle = '#2b2e30'; g.fillRect(28, 104, 54, 64); g.fillStyle = '#d0021b'; g.beginPath(); g.arc(44, 196, 11, 0, 7); g.fill(); g.fillStyle = '#1f63b5'; g.beginPath(); g.arc(72, 196, 11, 0, 7); g.fill(); });
  R.solid(s => { st.box(s, a, u - .11, u + .2, .1, 1.0, z - .2, z + .2, black, 'y'); st.box(s, a, u - .11, u + .2, 1.0, 2.12, z - .2, z + .2, yellow, 'y'); s.rod([x, 0, z], [x, .1, z], .2, foot, 18, .2); st.box(s, a, u + .04, u + .2, 2.12, 2.2, z - .16, z + .16, black); });
  R.pic(s => st.pic(s, a, r, z - .19, z + .19, [u - .114, 1.22], [u - .114, 2.08], .12)); const F = st.S.floors; F.in(st.zone); F.fence(st.way, [st.X(a, u - .11), z - .2], [st.X(a, u - .11), z + .2], st.y, st.y + 2.2);
}

/** Both plans behind glass, the net and the streets round about. */
const plans = (st, R, a, z, m) => { const f = st.mat('metal', '#a9acab', { gloss: .7 }), at = (y, d) => [a.W - m(y) - d, y]; R.solid(s => { for (const c of [z - .67, z + .67]) st.skin(s, a, [at(.92, 0), at(.92, .05), at(2.02, .05), at(2.02, 0)], c - .66, c + .66, f, { flat: true }); }); R.pic(s => { for (const [i, c] of [[0, z - .67], [1, z + .67]]) st.pic(s, a, LETTERS.plan(st.S.sheet, i), c - .61, c + .61, at(.97, .054), at(1.97, .054), .1); }); };
/** How far a leaning wall has come forward at a height. */
const leaning = L => y => { let i = 1; while (i < L.length - 1 && L[i][1] < y) i++; const [[m, a], [n, b]] = [L[i - 1], L[i]]; return m + (n - m) * Math.max(0, Math.min(1, (y - a) / (b - a || 1))); };

/** The twin signs, lit with the times of both directions. at: [[u, y, z], ...]. */
function twins(st, R, a, at, top) {
  const { S, P, line } = st, box = st.mat('paint', '#101112', { gloss: .4 }), steel = st.mat('metal', '#9da09f', { gloss: .6 }), w = .82, h = .34, ends = [false, true].map(back => P.V.all.filter(o => o.back === back)).filter(L => L.length);
  R.solid(s => { for (const [u, y, z] of at) { const x = st.X(a, u); s.box(x - w - .03, y - .03, z - .07, x + w + .03, y + h + .03, z + .07, box); for (const e of [-.5, .5]) s.rod([x + e, y + h, z], [x + e, top(x + e, z), z], .022, steel, 6); } });
  ends.forEach((L, i) => { const scr = new Lamps(); S.floors.in(st.zone); S.room({ ...R.light, map: scr.map, glow: 1.5 }, s => s.along(st.way, () => { for (const [u, y, z] of at) for (const [d, yaw] of [[.073, 0], [-.073, Math.PI]]) hang(s, [0, 0, 1, 1], st.X(a, u) + (i ? w / 2 : -w / 2) * (yaw ? -1 : 1), st.y + y, z + d, w - .02, h, yaw, .9); })); const stop = L[0].stop, to = line.patterns?.find(p => p.way === L[0].i)?.to || ''; S.screens.push({ scr, line, zone: st.zone, stops: [stop], ways: new Set(L.map(o => o.i)), to }); });
}

/**
 * A platform of L11: pale concrete behind an endless ledge, the lime band with a line of light on it, steel overhead, black granite, a glass wall along the rim.
 * o: { h, joint: metres between the joints of the wall, lean: [[metres from the wall, y], ...] its section up to the band, upper: finish over the band, roof, across, rows, slats: the steel ceiling, plans: z, post: z, benches: [[z0, z1], ...], slab: their colour, twins: [[u, y, z], ...], signs: [[u, z, dir], ...], top(x, z), bands: [[z0, z1], ...] pale stone across the floor, guide, ends, doors: null for ends without a door, more(st, R, a), deck, room, amb, idle: 1 | -1 a side nobody uses, bare(s, a, pieces, st): its wall }
 * Gives the stage, closed.
 */
export async function platform(K, S, P, cut, o) {
  const granite = S.finishes.add(BLACK), cream = S.finishes.add({ kind: 'stone', color: '#c3beb1', joint: '#827d72', size: [60, 60], gap: .3, gloss: .75 }), ribbed = S.finishes.add({ kind: 'tile', color: '#c9c4b6', joint: '#55514a', size: [60, 8], gap: .9, gloss: .5 }), wall = S.finishes.add({ kind: 'concrete', color: o.concrete || '#8f8d87', size: [0, 0], gloss: .3 }), H = o.h || 3.4, lean = o.lean || [[0, 0], [0, 2.2]], out = leaning(lean), topOf = o.top || (() => H);
  const face = o.ends ?? S.finishes.add({ kind: 'tile', color: '#b7b4ac', joint: '#8f8c84', size: [60, 30], gap: .2, gloss: .4, bond: true });
  const { st, R } = usual(K, S, P, cut, { h: H, at: 2.2, wire: 3.18, beams: 0, bed: 'slab', bedColor: '#6d665d', band: null, tray: '#77797a', trayWide: .07, rows: o.rows || [[1.05, H - .16, -2.5], [-.16, 2.84, -1.5]], up: o.up ?? .55, amb: o.amb || [.036, .036, .036], mirror: o.room || [[.1, .1, .1], [.24, .24, .23], [.15, .15, .15]], deck: { field: o.field ?? granite, edge: cream, w: .74, lines: [], guide: o.guide === null ? null : [1.72, 2.12], strip: ribbed, ...o.deck }, fields: () => (o.bands || []).map(([z0, z1]) => [z0, z1, .74, P.strips[0].x1 - P.strips[0].x0, ribbed]),
    above: o.upper ?? S.finishes.add({ kind: 'panel', color: '#5e6162', joint: '#1d1f20', size: [60, 300], gap: .5, gloss: .55 }), ends: face, across: o.across, roof: o.roof,
    wall: (s, a, L, st) => { if (a.d === o.idle) return o.bare(s, a, L, st); const seam = st.mat('plain', '#4c4a45'), pts = lean.map(([m, y]) => [a.W - m, y]), near = pts.map(([u, y]) => [u - .004, y]), step = o.joint || 1.25; for (const [z0, z1] of L) { st.skin(s, a, pts, z0, z1, wall); for (let z = Math.ceil(z0 / step) * step; z < z1; z += step) st.skin(s, a, near, z - .009, z + .009, seam); } } });
  const [x0, , z0, x1, top, z1] = R.light.box, things = st.room({ x0, x1, z0, z1, h: top }); things.light = R.light; for (const a of st.sides) a.R = things;
  for (const a of st.sides) if (a.wall && a.d !== o.idle) {
    band(st, a.R, a, { at: [a.W - lean.at(-1)[0] - .1, 2.2], lean: o.leanBand || .02, shift: o.shift }); guards(st, a.R, a);
    const slab = st.mat('stone', o.slab || '#aeaaa0', { size: [125, 60], joint: '#77736b', gap: .4, gloss: .45 }), hollow = st.mat('plain', '#141414'), lip = st.mat('metal', '#b1b3b2', { gloss: .7 });
    for (const [z0, z1] of o.benches || [[-st.half + .3, st.half - .3]]) for (const [p, q] of st.left(a, z0, z1, o.plans === undefined ? [] : [[o.plans - 1.6, o.plans + 2.1]])) if (q - p > 1) { st.bench(a.R, a, p, q, { finish: slab, h: .46, deep: .56, thick: .09, legs: 2.4 }); a.R.solid(s => { st.box(s, a, a.W - .575, a.W - .555, .37, .465, p, q, lip); st.skin(s, a, [[a.W - .12, 0], [a.W - .12, .37]], p, q, hollow); }); }
    if (o.plans !== undefined) plans(st, a.R, a, o.plans, out); if (o.post !== undefined) post(st, a.R, a, o.post); for (const z of o.bins || []) st.bin(a.R, a, z, { u: a.W - .35 }); for (const [u, z, dir] of o.signs || []) st.sign(a.R, st.X(a, u), 2.52, z, L11.out(S, dir), L11.out(S, -dir), 1.7, .245, topOf);
    if (o.exits) a.R.pic(s => { for (const z of o.exits) st.pic(s, a, L11.door(S), z - .24, z + .24, [a.W - out(1.72) - .02, 1.72], [a.W - out(1.96) - .02, 1.96], .35); });
    for (const e of [-1, 1]) if (o.doors !== null && !cut.some(c => c.end === e)) a.R.solid(s => { const f = st.mat('paint', '#c6c7c2', { gloss: .4 }), k = st.mat('paint', '#8c8e8a', { gloss: .35 }), red = st.mat('paint', '#c3121c', { gloss: .5 }), z = e * st.half, c = st.X(a, a.W - 1.75), at = (x0, y0, x1, y1, d, m) => s.box(x0, y0, Math.min(z, z - e * d), x1, y1, Math.max(z, z - e * d), m); at(c - .72, 0, c + .72, 2.12, .03, k); at(c - .68, 0, c - .01, 2.08, .045, f); at(c + .01, 0, c + .68, 2.08, .045, f); at(st.X(a, a.W - .55) - .14, 1.0, st.X(a, a.W - .55) + .14, 1.55, .14, red); });
    for (const e of [-1, 1]) a.R.solid(s => st.end(s, a, e, face, { y0: 2.98, y1: H, z: e * (st.half - .012) })); if (o.floor) o.floor(st, a.R, a); o.more?.(st, a.R, a);
  }
  if (o.twins) for (const a of st.sides) if (a.wall && a.d !== o.idle) twins(st, a.R, a, o.twins, topOf);
  const lights = st.sides.map(a => [a, a.R.light]); await close(st);
  for (const [a, light] of lights) if (a.wall && a.d !== o.idle) { S.floors.in(P.zone); screen(S, P, light, a.rim, a.d, '#b4b7b5'); S.floors.in(P.zone); S.floors.fence(P.way, [st.X(a, .36), P.half], [st.X(a, .36), -P.half], P.y - .3, P.y + 2, { edge: true }); } S.floors.in(null); return st;
}

/** Facts all halls of the line share: black polished granite, dark steel slats, few machines. */
export function halls(f, o = {}) { for (const h of f.halls) Object.assign(h, { floor: BLACK, ceiling: { kind: 'panel', color: '#555656', joint: '#1c1d1e', size: [20, 400], gloss: .7 }, machines: 2, light: { amb: [.05, .05, .05], room: [[.05, .05, .05], [.22, .22, .21], [.03, .03, .03]] } }, o[h.id] || o['*']); }

/** A pane with the sky behind it: seen from inside, lit by the `day` of its room, dark at night. Corners [x, y, z] counter-clockwise as one looks at it. */
export function sky(s, corners, f, tint = [1, 1, 1], uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) { s.dye(tint, () => { const q = corners.map((p, i) => s.point(p, [0, 1, 0], uv[i][0], uv[i][1], f, 1)); s.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }); }

/** The steel front of a row of lifts, a hand's breadth before the wall of a hall, with a tube along its head. x, z: where u is nought; yaw: which way one looks at it; from u0 to u1 with openings at the lifts. */
export function front(hall, x, z, yaw, [u0, u1], lifts, { h = 2.45, deep = .24, signs = [], sign = null, plate = true } = {}) {
  const steel = hall.S.finishes.add({ kind: 'metal', sheet: 1, color: '#b9b5ae', joint: '#2b2c2d', size: [115, 300], gap: .5, gloss: .9 }), lamp = hall.mat('glow', '#fffdf6', { glow: 6.5 }), dark = hall.mat('paint', '#1a1b1c', { gloss: .5 }), red = hall.mat('paint', '#b3111b', { gloss: .6 }), F = hall.S.floors, c = Math.cos(yaw), q = Math.sin(yaw), P = (u, v) => [x + c * u - q * v, z + q * u + c * v], cuts = [...lifts].sort((a, b) => a - b);
  hall.solid(s => s.at(x, hall.y, z, yaw, () => { let u = u0; for (const l of [...cuts, null]) { const e = l === null ? u1 : l - .56; if (e - u > .02) s.box(u, 0, 0, e, h, deep, steel, 'yz'); if (l !== null) { s.box(l - .56, 2.08, 0, l + .56, h, deep, steel, 'z'); if (plate) { s.box(l + .66, 1.0, deep, l + .76, 1.3, deep + .012, dark); s.box(l + .67, 1.72, deep, l + .75, 1.86, deep + .012, red); } u = l + .56; } } s.box(u0, h, deep - .12, u1, h + .05, deep + .02, lamp); }));
  if (sign) for (const u of signs) { const [px, pz] = P(u, deep); hall.put(sign, px, 2.12, pz, 1.5, .26, -yaw, .5, '#0d0e10'); }
  (hall.stand ??= []).push(() => { F.in(hall.zone); let u = u0; for (const l of [...cuts, null]) { const e = l === null ? u1 : l - .56; if (e - u > .02) for (const [a, b] of [[P(u, 0), P(u, deep)], [P(u, deep), P(e, deep)], [P(e, deep), P(e, 0)]]) F.wall(a, b, hall.y, hall.y + 2.6); if (l !== null) u = l + .56; } });
  return hall;
}
/** The black beam over the gates of a hall, n of them from (x, z) to the right of yaw. */
export function beam(hall, x, z, yaw, n) { const w = n * .92, c = [x + Math.cos(yaw) * w / 2, z + Math.sin(yaw) * w / 2]; return hall.board(L11.over(hall.S, 1), ...c, Math.PI - yaw, w + .2, .32, 2.32, L11.over(hall.S, 0)); }
/** Lifts between two floors, one door over the other, each in a shaft of its own. at: [[x, z], ...] on the wall one looks at along yaw; both halls lie in one zone. back: a picture lit on the back of each shaft at the lower floor. */
export function lifts(S, at, yaw, [y0, y1], zone, light, names, back = null) {
  const raw = S.finishes.add({ kind: 'concrete', color: '#4b4945', size: [0, 300] }), top = y1 + 3, F = S.floors; F.in(zone);
  for (const [x, z] of at) S.room({ box: [x - 2.2, y0 - .4, z - 2.2, x + 2.2, top, z + 2.2], tubes: [], amb: [.05, .05, .048], zone }, s => s.at(x, 0, z, yaw, () => { s.wall([-1.12, -.02], [-1.12, -2.05], y0 - .4, top, raw).wall([-1.12, -2.05], [1.12, -2.05], y0 - .4, top, raw).wall([1.12, -2.05], [1.12, -.02], y0 - .4, top, raw).floor(-1.12, -2.05, 1.12, -.02, y0 - .4, raw).ceil(-1.12, -2.05, 1.12, -.02, top, raw); }));
  if (back) S.room({ box: [-9, y0, -9, 9, y0 + 3, 9], tubes: [], amb: [.05, .05, .05], map: S.sheet.map, zone }, s => at.forEach(([x, z], i) => s.at(x, 0, z, yaw, () => hang(s, back(i), 0, y0 + .1, -2.03, 2.1, 2.1, 0, .8))));
  at.forEach(([x, z], i) => S.lifts.push({ up: i % 2 > 0, inner: names, d: { street: '' }, y0, y1, zone, way: new Way([[x, z], [x - Math.sin(yaw) * 1.5, z + Math.cos(yaw) * 1.5]]), light }));
}
export { dice, LETTERS };
