// What the well-known shops in this folder share: glass, lit rooms, goods, people, awnings and lettering.
// A store is drawn as its customer sees it: x to the right, y up, z TOWARDS the street, the pavement at 0. done() turns the whole into the frame the engine wants (street at -z).
// What stands behind the glass gets the light of the ceiling baked into its colours; all lettering and pictures of a store are one sheet (one more for each strength of light, glow: 1 full, .3 faint), so a store costs about five draw calls.
import { LOGOS } from './_logos.js';

export const CLOTHES = [0x20242c, 0x3a4350, 0x7a7468, 0xb9ab92, 0x5b2a2c, 0x2f4a3c, 0xd9d4c8, 0x8a4b2e, 0x4f6a86, 0x15161a], SKIN = [0xc99a78, 0xb98468, 0x8a5a40, 0xd8ae90, 0x6a4430], HAIR = [0x1c1512, 0x33261c, 0x5a3d24, 0x8a6a42, 0x9a948c];

export function shop(k, detail, { W, H, seed = 1 }, id) {
  const { THREE, box, cyl, ball, rod, body, put, plate, merge, card, wallWith, hash } = k, far = detail > 0, P = {}, inside = [], art = []; let n = 0, crowd = 0;
  const rnd = (salt = 0) => hash(seed * 31 + (++n), 900 + salt), pick = (list, salt) => list[Math.floor(rnd(salt) * list.length) % list.length];
  const add = (slot, ...g) => { (P[slot] ||= []).push(...g.flat(5).filter(Boolean)); }, room = (...g) => { inside.push(...g.flat(5).filter(Boolean)); }, into = (slot, ...g) => slot === 'room' ? room(g) : add(slot, g);
  const s = { W, H, far, k, add, room, rnd, pick };

  // ---------- building
  /** Wall with openings [{x, y, w, h, rise}] (x middle, y foot); its face lies at z. */
  s.wall = (slot, hex, openings, { w = W, h = H, d = .3, x = 0, y = 0, z = 0 } = {}) => add(slot, put(wallWith(w, h, d, hex, openings.map(o => ({ y: 0, ...o, rise: o.rise ?? 'flat' }))), { at: [x, y, z - d / 2] }));
  /** The ground floor of a real house: stone down to the pavement, cut by openings [{x, y, w, h, rise}], with its courses and a foot of granite. jamb: colour of the stones round the openings. */
  s.house = ({ stone = 0xc2b59b, openings, course = .46, foot = .7, footHex = 0x8f8a80, jamb, slot = 'plain', d = .45, z = 0 }) => {
    s.wall(slot, stone, openings, { d, z }); const cut = (y0, y1) => { let a = [[-W / 2, W / 2]]; for (const o of openings) { if ((o.y || 0) > y1 || (o.y || 0) + o.h < y0) continue; const m = jamb ? .16 : 0; a = a.flatMap(([p, q]) => [[p, Math.min(q, o.x - o.w / 2 - m)], [Math.max(p, o.x + o.w / 2 + m), q]].filter(([p, q]) => q - p > .03)); } return a; };
    if (foot) for (const [p, q] of cut(0, foot)) add('plain', box(q - p, foot, .07, footHex, (p + q) / 2, foot / 2, z + .035)); if (far) return; if (course) for (let y = foot + course; y < H - .1; y += course) for (const [p, q] of cut(y - .01, y + .01)) add('matte', box(q - p, .014, .008, 0x6f6655, (p + q) / 2, y, z + .002));
    if (jamb) for (const o of openings) for (const q of [-1, 1]) { const t = o.h - (o.rise === 'flat' || !o.rise ? 0 : o.rise === 'segment' ? o.w * .16 : o.w / 2); add('plain', box(.16, t, .05, jamb, o.x + q * (o.w / 2 + .08), (o.y || 0) + t / 2, z + .02)); }
  };
  /** Roller shutter of ribbed steel; draw(c, w, h) paints it. */
  s.shutter = (x, y, w, h, { hex = 0x9a9c9c, z = -.16, draw } = {}) => { add('metal', box(w, h, .03, hex, x, y + h / 2, z), box(w, .16, .1, hex, x, y + .06, z)); if (!far) for (let i = 1; i < h / .11; i++) add('metal', box(w, .022, .02, hex, x, y + i * .11, z + .018)); if (draw) s.picture(w - .04, h - .2, x, y + h / 2 + .06, z + .034, draw, { px: 110 }); };
  /** Two-leaved house door of dark wood with panels, or of iron and glass. */
  s.gate = (x, w, h, { hex = 0x3a2419, z = -.2, iron = 0 } = {}) => { add(iron ? 'paint' : 'timber', box(w, h, .08, iron ? 0x15191a : hex, x, h / 2, z)); for (const q of [-1, 1]) { if (iron) { add('glass', box(w / 2 - .14, h * .52, .02, 0x2a3236, x + q * w / 4, h * .62, z + .05)); if (!far) for (let i = -1; i < 2; i++) add('paint', box(.018, h * .52, .03, 0x15191a, x + q * w / 4 + i * w * .11, h * .62, z + .07)); } else if (!far) for (const [a, b] of [[.2, .26], [.5, .28], [.79, .2]]) add('timber', box(w / 2 - .18, h * b, .03, hex, x + q * w / 4, h * a, z + .05)); add('gold', box(.035, .16, .05, 0xa8864a, x + q * .05, 1.05, z + .07)); } };
  /** Empty room behind the glass, from x0 to x1: floor, ceiling and three walls. */
  s.box = ({ x0 = -W / 2, x1 = W / 2, y = .02, h = H - .3, z = -.12, deep = 2.35, wall = 0xd8d2c6, floor = 0x9a9184, ceil = 0xe8e4da, back = wall } = {}) => {
    const w = x1 - x0, m = (x0 + x1) / 2; room(box(w, .04, deep, floor, m, y, z - deep / 2), box(w, .04, deep, ceil, m, y + h, z - deep / 2), box(w, h, .04, back, m, y + h / 2, z - deep), box(.04, h, deep, wall, x0, y + h / 2, z - deep / 2), box(.04, h, deep, wall, x1, y + h / 2, z - deep / 2));
  };
  /** A pane in its frame: x middle, y foot; cols and rows are the places of the bars (0..1). open: no glass. */
  s.pane = ({ x = 0, y = 0, w, h, z = -.1, t = .05, d = .08, hex = 0x1b1c1e, slot = 'paint', cols = [], rows = [], bar = t * .7, foot = t, glass = 0xb8c6c6, open = false }) => {
    if (t) add(slot, box(t, h, d, hex, x - w / 2 + t / 2, y + h / 2, z), box(t, h, d, hex, x + w / 2 - t / 2, y + h / 2, z), box(w, t, d, hex, x, y + h - t / 2, z), foot ? box(w, foot, d, hex, x, y + foot / 2, z) : 0);
    add(slot, cols.map(c => box(bar, h, d * .8, hex, x + (c - .5) * w, y + h / 2, z)), rows.map(r => box(w, bar, d * .8, hex, x, y + r * h, z))); if (!open) add('clear', k.paint(new THREE.PlaneGeometry(w, h), glass, x, y + h / 2, z - .01));
  };
  /** Pair of bar handles on a double door. */
  s.handles = (x, y = 1.05, z = 0, hex = 0xb8b8b4, len = .5) => { if (!far) for (const q of [-1, 1]) add('metal', rod([x + q * .07, y - len / 2, z], [x + q * .07, y + len / 2, z], .013, hex, .013, 6)); };
  /** Sloping cloth awning with a hanging edge. Its writing is on the edge (edge) or on the slope (top). */
  s.awning = ({ x = 0, y, w, out = 1.05, fall = .55, edge = .24, hex, z = .02, text, top, o = {}, sides = true, stripe }) => {
    const a = Math.atan2(fall, out), l = Math.hypot(fall, out); const strips = stripe ? Math.max(3, Math.round(w / .3)) : 1, sw = w / strips;
    for (let i = 0; i < strips; i++) { const c = stripe && i % 2 ? stripe : hex, X = x - w / 2 + sw * (i + .5); add('cloth', box(sw, .015, l, c, X, y - fall / 2, z + out / 2, a), edge ? box(sw, edge, .015, c, X, y - fall - edge / 2, z + out) : 0); }
    if (sides) for (const q of [-1, 1]) { const g = plate([[0, 0], [out, -fall], [out, -fall - edge], [0, -fall * .1 - .02]], .012, hex); add('cloth', put(g, { at: [x + q * w / 2, y, z], rot: [0, -Math.PI / 2, 0] })); }
    add('metal', rod([x - w / 2, y - fall + .01, z + out - .02], [x + w / 2, y - fall + .01, z + out - .02], .018, 0x8b8b88, .018, 6));
    if (text) s.text(text, { x, y: y - fall - edge / 2, z: z + out + .012, h: edge * .62, fit: w * .92, ...o }); if (top) s.text(top, { x, y: y - fall * .55, z: z + out * .55 + .02, h: l * .34, fit: w * .8, tilt: -(Math.PI / 2 - a), ...o });
  };

  // ---------- writing and pictures. All of a store's go on one sheet; px = dots per metre
  /** draw(c, w, h) paints a picture of w x h dots. glow: lit from behind at night. clear: with holes. */
  s.picture = (w, h, x, y, z, draw, { px = 160, glow = 0, clear = 0, tilt = 0, turn = 0, room: r = 0 } = {}) => { const g = card(w, h); if (tilt || turn) put(g, { rot: [tilt, turn, 0] }); put(g, { at: [x, y, z] }); art.push({ g, w: Math.max(8, Math.min(2000, Math.round(w * px))), h: Math.max(8, Math.min(1000, Math.round(h * px))), draw, glow: glow || r, clear }); };
  let ruler; const measure = (t, font, gap) => { ruler ||= document.createElement('canvas').getContext('2d'); ruler.font = font; ruler.letterSpacing = gap + 'px'; return ruler.measureText(t).width; };
  /** One line of lettering. h = height of the capitals. align: 0 left, .5 middle, 1 right. deep: solid letters standing off the wall. */
  s.text = (t, { x = 0, y, z = .03, h = .3, hex = '#fff', font = "'Helvetica Neue', Helvetica, Arial, sans-serif", weight = 700, style = '', gap = 0, fit = 99, align = .5, glow = 0, tilt = 0, turn = 0, stretch = 1, edge = 0, deep = 0, px } = {}) => {
    const S = 100, f = `${style} ${weight} ${S}px ${font}`, cap = .72, wide = (measure(t, f, gap * S) + S * .24) * stretch; let hh = h / cap * 1.5, w = wide / (S * 1.5) * hh; if (w > fit) { hh *= fit / w; w = fit; }
    const draw = col => (c, cw, ch) => { const q = ch / (S * 1.5); c.save(); c.scale(q * stretch * (cw / (wide * q)), q); c.font = f; c.letterSpacing = gap * S + 'px'; c.textBaseline = 'alphabetic'; c.fillStyle = col; if (edge) { c.lineWidth = edge * S; c.lineJoin = 'round'; c.strokeStyle = col; c.strokeText(t, S * .12, S * (.75 + cap / 2)); } c.fillText(t, S * .12, S * (.75 + cap / 2)); c.restore(); }, o = { px: px || Math.min(420, Math.max(110, 34 / h)), clear: 1, tilt, turn }, X = x + (.5 - align) * w;
    if (deep && !far) for (let i = 0; i < 2; i++) s.picture(w, hh, X, y, z + deep * i / 2, draw('#3a3a3a'), o); s.picture(w, hh, X, y, z + (deep || 0), draw(hex), { ...o, glow }); return w;
  };
  /** A mark from _logos.js, h metres high; hex paints it in one colour. */
  s.logo = (name, { x = 0, y, z = .03, h, hex, glow = 0, turn = 0, room: r = 0, px } = {}) => {
    const L = LOGOS[name], [vx, vy, vw, vh] = L.box, w = h * vw / vh; s.picture(w, h, x, y, z, (c, cw, ch) => { c.save(); c.scale(cw / vw, ch / vh); c.translate(-vx, -vy); for (const [d, fill, m] of L.paths) { c.save(); if (m) c.transform(...m); c.fillStyle = hex || fill; c.fill(new Path2D(d), 'evenodd' === L.rule ? 'evenodd' : 'nonzero'); c.restore(); } c.restore(); }, { clear: 1, glow, turn, room: r, px: px || Math.min(420, Math.max(130, 220 / h)) }); return w;
  };

  // ---------- people and goods
  /** Somebody standing or sitting. slot 'room' behind the glass, 'cloth' outside. arms: down | fwd | up. turn 0 looks at the street. */
  s.person = (x, z, { tall = 1.62 + rnd() * .2, coat = pick(CLOTHES), legs = pick(CLOTHES), skin = pick(SKIN), hair = pick(HAIR), turn = rnd() * 6.28, arms = rnd() < .5 ? 'down' : 'fwd', sit = 0, y = 0, slot = 'room', bare = 0, skirt = 0, apron = 0, long = rnd() < .4 } = {}) => { if (++crowd > (far ? 6 : 18)) return; if (far) return into(slot, box(.36, .62, .2, coat, x, y + 1.16 * tall / 1.75, z), box(.26, .84, .18, legs, x, y + .42, z), box(.16, .22, .16, skin, x, y + 1.62 * tall / 1.75, z));
    const u = tall / 1.75, g = [], seat = sit ? sit - .82 : 0, sg = far ? 5 : 8, F = [];
    if (sit) for (const q of [-1, 1]) g.push(rod([q * .09, .84, 0], [q * .11, .82, .42], .075, legs, .06, sg), rod([q * .11, .82, .42], [q * .11, .38, .44], .058, legs, .045, sg), box(.09, .07, .23, 0x1a1a1c, q * .11, .37, .5));
    else for (const q of [-1, 1]) g.push(rod([q * .085, .86, 0], [q * .1, .46, .02], .083, legs, .06, sg), rod([q * .1, .46, .02], [q * .1, .05, 0], .058, legs, .042, sg), box(.09, .08, .25, 0x1a1a1c, q * .1, .04, .04));
    if (skirt) g.push(cyl(.15, .25, .5, coat, sg, 0, .72, 0)); g.push(body([{ at: [0, .8, 0], r: [.155, .11] }, { at: [0, 1.0, 0], r: [.14, .1] }, { at: [0, 1.25, 0], r: [.18, .115] }, { at: [0, 1.4, 0], r: [.185, .095] }, { at: [0, 1.48, 0], r: [.07, .06] }], coat, sg)); if (apron) g.push(box(.27, .62, .02, apron, 0, .93, .115));
    for (const q of [-1, 1]) { const e = arms === 'fwd' ? [[q * .25, 1.13, .06], [q * .15, 1.08, .32]] : arms === 'up' ? [[q * .3, 1.35, .12], [q * .2, 1.62, .25]] : [[q * .245, 1.12, -.01], [q * .235, .87, .06]]; g.push(rod([q * .185, 1.39, 0], e[0], .05, coat, .042, sg), rod(e[0], e[1], .042, bare ? skin : coat, .03, sg)); F.push(k.paint(new THREE.SphereGeometry(.042, 6, 5), skin, ...e[1])); }
    F.push(cyl(.05, .055, .1, skin, sg, 0, 1.51, 0), put(k.paint(new THREE.SphereGeometry(.1, far ? 6 : 10, far ? 5 : 8), skin), { at: [0, 1.635, .01], scale: [.8, 1.15, .95] })); if (hair != null) { g.push(put(k.paint(new THREE.SphereGeometry(.108, far ? 6 : 10, 6, 0, Math.PI * 2, 0, Math.PI * .52), hair), { at: [0, 1.655, -.012], rot: [-.35, 0, 0], scale: [.86, 1.12, 1] })); if (long) g.push(put(k.paint(new THREE.SphereGeometry(.09, 8, 6), hair), { at: [0, 1.57, -.055], scale: [.95, 1.5, .55] })); }
    const at = { at: [x, y + seat * u, z], rot: [0, turn, 0], scale: u }; into(slot, put(g, at)); into(slot === 'room' ? 'room' : 'flesh', put(F, at));
  };
  /** Shop-window dummy in clothes. */
  s.dummy = (x, z, { y = 0, skin = 0xe9e6df, coat = pick(CLOTHES), legs = pick(CLOTHES), turn = (rnd() - .5) * .9, skirt = rnd() < .35, ...o } = {}) => { s.person(x, z, { y, skin, hair: null, coat, legs, turn, tall: 1.8, arms: 'down', skirt, long: 0, bare: 1, ...o }); if (!far) room(cyl(.17, .17, .015, 0xb8b8b4, 12, x, y + .01, z)); };
  /** Clothes on a rail. */
  s.rail = (x, z, w, { y = 1.45, colors = CLOTHES, long = .8, up = 0 } = {}) => { const from = inside.length; room(box(w, .025, .025, 0x8a8a88, x, y, z), box(.025, y, .025, 0x8a8a88, x - w / 2, y / 2, z), box(.025, y, .025, 0x8a8a88, x + w / 2, y / 2, z)); const m = far ? 4 : Math.round(w / .07); for (let i = 0; i < m; i++) { const l = long * (.8 + rnd() * .3); room(box(w / m * .75, l, .42, colors[Math.floor(i / m * 5 + rnd() * 1.4) % colors.length], x - w / 2 + (i + .5) * w / m, y - .04 - l / 2, z)); } if (up) put(inside.slice(from), { at: [0, up, 0] }); };
  /** Shelves full of things: rows boards, each filled with boxes (or 'bottle', 'jar', 'fold'). */
  s.shelves = (x, z, w, h, { y = .1, rows = 5, d = .3, wood = 0xc9b797, colors = CLOTHES, kind = 'box', full = .92, size = .16, back = wood } = {}) => {
    room(box(w, h, .03, back, x, y + h / 2, z - d / 2)); for (let r = 0; r <= rows; r++) room(box(w, .025, d, wood, x, y + r * h / rows, z)); const gap = h / rows; if (far) { for (let r = 0; r < rows; r++) for (let i = 0; i < 5; i++) room(box(w / 5.4, gap * .6, d * .7, pick(colors), x - w / 2 + (i + .5) * w / 5, y + r * gap + gap * .32, z)); return; }
    for (let r = 0; r < rows; r++) for (let q = -w / 2 + size * .6; q < w / 2 - size * .4; q += size * (.95 + rnd() * .2)) { if (rnd() > full) continue; const c = pick(colors), hh = gap * (.5 + rnd() * .34), Y = y + r * gap + .013; room(kind === 'bottle' ? [cyl(size * .4, size * .4, hh * .62, c, 7, x + q, Y + hh * .31, z), cyl(size * .13, size * .32, hh * .38, c, 7, x + q, Y + hh * .81, z)] : kind === 'jar' ? [cyl(size * .42, size * .42, hh * .8, c, 9, x + q, Y + hh * .4, z), cyl(size * .4, size * .4, hh * .14, 0x3a2c22, 9, x + q, Y + hh * .87, z)] : kind === 'fold' ? [0, 1, 2].map(j => box(size * .86, gap * .16, d * .78, pick(colors), x + q, Y + gap * (.09 + j * .17), z)) : box(size * .84, hh, d * .7, c, x + q, Y + hh / 2, z)); }
  };
  s.table = (x, z, w, d, { h = .9, hex = 0xc9a87c, leg = .08, top = .07, slot = 'room' } = {}) => into(slot, box(w, top, d, hex, x, h - top / 2, z), [-1, 1].flatMap(a => [-1, 1].map(b => box(leg, h - top, leg, hex, x + a * (w / 2 - leg / 2), (h - top) / 2, z + b * (d / 2 - leg / 2)))));
  /** Rows of small ceiling lamps. */
  s.spots = (y, { x0 = -W / 2 + .4, x1 = W / 2 - .4, nx = Math.max(2, Math.round((x1 - x0) / .9)), zs = [-.6, -1.5], r = .05, hex = 0xfff0d8 } = {}) => add('signal', zs.flatMap(z => Array.from({ length: far ? Math.min(nx, 4) : nx }, (_, i) => cyl(r, r, .012, hex, 8, x0 + (i + .5) * (x1 - x0) / nx, y, z))));
  /** Hanging lamp: cord and shade. */
  s.hang = (x, z, y, { top = H - .35, r = .14, hex = 0xffc27a, shade = 0x1c1c1c } = {}) => { room(box(.012, top - y, .012, 0x222222, x, (top + y) / 2, z), cyl(r * .35, r, r * .9, shade, 12, x, y + r * .5, z)); add('signal', cyl(r * .86, r * .86, .02, hex, 12, x, y + .02, z)); };
  /** Metal cafe chair and small round table, outside. */
  s.chair = (x, z, turn = 0, { metal = 0xc9cbca, slot = 'metal' } = {}) => { const g = []; for (const a of [-1, 1]) g.push(rod([a * .21, 0, .2], [a * .2, .66, .19], .012, metal, .012, 5), rod([a * .21, 0, -.22], [a * .2, .84, -.24], .012, metal, .012, 5), rod([a * .2, .66, .19], [a * .2, .66, -.23], .014, metal, .014, 5)); g.push(box(.4, .02, .4, metal, 0, .44, 0)); for (const y of [.6, .7, .8]) g.push(box(.4, .045, .012, metal, 0, y, -.235)); add(slot, put(g, { at: [x, 0, z], rot: [0, turn, 0] })); };
  s.round = (x, z, { r = .32, h = .73, top = 0xd2d3d1, slot = 'metal' } = {}) => add(slot, cyl(r, r, .025, top, 18, x, h, z), cyl(.025, .025, h, 0x8b8d8d, 8, x, h / 2, z), cyl(.2, .22, .03, 0x55585a, 12, x, .015, z));

  // ---------- finish
  /** Packs the pictures on one sheet and turns everything to face the engine's street (-z). */
  s.done = () => {
    const back = { rot: [0, Math.PI, 0] }, extra = []; if (inside.some(g => g.userData.lit)) for (const g of P.clear || []) mirroring(g); for (const q in P) put(P[q], back);
    if (far) { // from 84 m on: the smallest pieces go until the store is light enough
      const all = [...Object.entries(P).flatMap(([q, L]) => L.map(g => [q, g])), ...inside.map(g => ['', g])].map(([q, g]) => { g.computeBoundingBox(); const b = g.boundingBox; return { q, g, t: (g.index ? g.index.count : g.attributes.position.count) / 3, big: (b.max.x - b.min.x) * (b.max.y - b.min.y) + .2 * (b.max.y - b.min.y + b.max.x - b.min.x) + (q === 'signal' || q === 'glow' ? .3 : 0) }; }).sort((a, b) => b.big / Math.sqrt(b.t) - a.big / Math.sqrt(a.t));
      let sum = art.length * 2; const keep = new Set(); for (const a of all) if (sum + a.t <= 1450) { sum += a.t; keep.add(a.g); } for (const q in P) P[q] = P[q].filter(g => keep.has(g)); inside.splice(0, inside.length, ...inside.filter(g => keep.has(g)));
    }
    for (const [slot, list] of [['matte', inside.filter(g => !g.userData.lit)], ['room', inside.filter(g => g.userData.lit)]]) if (list.length) { const g = merge(list), p = g.attributes.position, N = g.attributes.normal, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), f = (.64 + .34 * N.getY(i) + .32 * Math.max(0, N.getZ(i)) + .06 * Math.abs(N.getX(i))) * (.8 + .2 * Math.min(1, y / 2.2)) * (.84 + .16 * Math.min(1, Math.max(0, (z + 2.5) / 2))) + (N.getY(i) < -.9 && y > 2.2 ? .5 : 0); c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f); } (P[slot] ||= []).push(put(g, back)); }
    for (const glow of [...new Set(art.map(a => +a.glow))]) { const L = art.filter(a => +a.glow === glow); // shelves, tallest first
      const half = far ? .5 : 1; for (const a of L) { a.cw = Math.ceil(a.w * half); a.ch = Math.ceil(a.h * half); } const S = Math.max(...L.map(a => a.cw + 4), Math.min(2048, 2 ** Math.ceil(Math.log2(Math.sqrt(L.reduce((t, a) => t + (a.cw + 4) * (a.ch + 4), 0)) * 1.1)))); let x = 2, y = 2, row = 0;
      for (const a of [...L].sort((a, b) => b.ch - a.ch)) { if (x + a.cw + 2 > S) { x = 2; y += row + 4; row = 0; } a.x = x; a.y = y; x += a.cw + 4; row = Math.max(row, a.ch); } const T = y + row + 2;
      for (const a of L) { const u = a.g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (a.x + u.getX(i) * a.cw) / S, 1 - (a.y + (1 - u.getY(i)) * a.ch) / T); }
      extra.push(k.decal(put(merge(L.map(a => a.g)), back), S, T, c => { for (const a of L) { c.save(); c.translate(a.x, a.y); c.beginPath(); c.rect(0, 0, a.cw, a.ch); c.clip(); a.draw(c, a.cw, a.ch); c.restore(); } }, { clear: 1, glow: glow === 1 ? 1.1 : glow, key: `store-${id}-${glow}-${far ? 1 : 0}-${W.toFixed(1)}-${H.toFixed(1)}-${seed}`, rough: .5 })); }
    for (const q in P) if (!P[q].length) delete P[q]; return { parts: P, extra };
  };
  return s;
}const PANE = [.0104, .0088, .0104]; // the code of dark mirroring glass in the slot `clear` of kit.js: green is a twentieth of how dark it is
/** Glass before a room with its own light: by day it is dark and shows the street, as shop windows do. */
function mirroring(g) { const c = g.attributes.color; for (let i = 0; i < c.count; i++) if (c.getX(i) + c.getY(i) + c.getZ(i) > .3) c.setXYZ(i, ...PANE); }

