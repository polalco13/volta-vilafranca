// Fits the map to the survey of the block: road, paving, kerbs and crossings from src/passeig/pavement.js, trees and lamps from src/passeig/survey.js, and the streets of the graph. A second run changes nothing.
//   node tools/surveyed-street.mjs          after tools/cells.mjs has cut a new map; then: node tools/bake.mjs with the cells it names
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './serve.mjs';
import { CELL, cellOf } from '../src/pack.js';
import { ShapeUtils, Vector2 } from 'three';
import { CROSSINGS, KERB_LINES, LAID, ROOMS, kerbT } from '../src/passeig/pavement.js';
import { surveyedPoints } from '../src/passeig/survey.js';
import { LINE, street, world } from '../src/passeig/frame.js';

globalThis.self ??= globalThis;
const { findKerbs } = await import('../src/road/kerb.js');

const TYPES = { float32: Float32Array, uint32: Uint32Array, int32: Int32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array },
  D = path.join(ROOT, 'public/data/cells'),
  kinds = parts(path.join(ROOT, 'public/data/streets.json')).head.kinds,
  corners = LAID.s.flatMap(s => LAID.t.map(t => world(s, t))),
  span = k => [Math.min(...corners.map(c => c[k])), Math.max(...corners.map(c => c[k]))].map(cellOf),
  [x0, x1] = span(0),
  [z0, z1] = span(1),
  done = [];

function parts(file) {
  const b = Buffer.concat(JSON.parse(fs.readFileSync(file)).map(s => Buffer.from(s, 'base64'))),
    n = b.readUInt32LE(4);
  if (b.toString('latin1', 0, 4) !== 'LDN1') throw new Error(`${file}: not a map pack. Cut the map again with tools/cells.mjs.`);
  return { b, head: JSON.parse(b.subarray(8, 8 + n)), from: 8 + n };
}

/** A pack whose sections can be read, replaced and written back. */
function sectionsOf(file) {
  const { b, head, from } = parts(file),
    kept = new Map(),
    get = k => {
      if (!kept.has(k)) {
        const [t, o, n] = head.sections[k];
        kept.set(k, new TYPES[t](b.buffer.slice(b.byteOffset + from + o, b.byteOffset + from + o + n * TYPES[t].BYTES_PER_ELEMENT)));
      }
      return kept.get(k);
    };
  return {
    head,
    get,
    set: (k, a) => kept.set(k, a),
    lines(k) {
      const at = get(`${k}.at`),
        xy = get(`${k}.xy`);
      return { n: at.length - 1, of: i => xy.subarray(at[i] * 2, at[i + 1] * 2) };
    },
    write() {
      const sections = {},
        out = [];
      let n = 0;
      for (const k in head.sections) {
        const a = get(k),
          bytes = Buffer.from(a.buffer, a.byteOffset, a.byteLength),
          pad = -bytes.length & 3;
        sections[k] = [head.sections[k][0], n, a.length];
        out.push(bytes, Buffer.alloc(pad));
        n += bytes.length + pad;
      }
      let text = JSON.stringify({ ...head, sections });
      while ((8 + Buffer.byteLength(text)) % 8) text += ' ';
      const lead = Buffer.alloc(8);
      lead.write('LDN1', 0, 'latin1');
      lead.writeUInt32LE(Buffer.byteLength(text), 4);
      fs.writeFileSync(file, JSON.stringify([Buffer.concat([lead, Buffer.from(text), ...out]).toString('base64')]));
    },
  };
}

/** Where the layers begin in the row of a tile, and where its kerb and yellow lines stand. */
const ROAD = 2,
  PAVING = 6,
  LAYERS = [2, 6, 10, 14, 22],
  LINES = { kerb: 18, yellow: 20 },
  [S0, S1] = LAID.s,
  [T0, T1] = LAID.t;

/** The part of a convex shape on one side of a line across or along the street: k 0 for s, 1 for t; sign 1 keeps what lies above the value. */
function cut(shape, k, value, sign) {
  const out = [];
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length],
      d = (p[k] - value) * sign,
      e = (q[k] - value) * sign;
    if (d >= 0) out.push(p);
    if ((d > 0 && e < 0) || (d < 0 && e > 0)) {
      const u = d / (d - e),
        m = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
      m[k] = value;
      out.push(m);
    }
  });
  return out;
}
const area = shape => Math.abs(shape.reduce((sum, p, i) => sum + p[0] * shape[(i + 1) % shape.length][1] - p[1] * shape[(i + 1) % shape.length][0], 0)) / 2;

/** What is left of a convex shape when a rectangle [from s, to s, from t, to t] is taken out of it. */
function outside(shape, [s0, s1, t0, t1]) {
  const kept = [];
  let rest = shape;
  for (const [k, value, sign] of [[0, s0, -1], [0, s1, 1], [1, t0, -1], [1, t1, 1]]) {
    const part = cut(rest, k, value, sign);
    if (part.length > 2 && area(part) > 1e-3) kept.push(part);
    rest = cut(rest, k, value, -sign);
    if (rest.length < 3 || area(rest) < 1e-3) break;
  }
  return kept;
}

/** The pieces of a line of [s, t] outside the laid ground, and the places where it enters or leaves it. */
function linesOutside(line) {
  const runs = [],
    ends = [];
  let run = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    let from = 0,
      to = 1;
    for (const [k, low, high] of [[0, S0, S1], [1, T0, T1]]) {
      const d = b[k] - a[k];
      if (Math.abs(d) < 1e-9) {
        if (a[k] < low || a[k] > high) from = 2;
        continue;
      }
      const u = [(low - a[k]) / d, (high - a[k]) / d].sort((p, q) => p - q);
      from = Math.max(from, u[0]);
      to = Math.min(to, u[1]);
    }
    const at = u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    if (from < to) {
      if (from > 0) {
        run.push(at(from));
        ends.push(at(from));
        runs.push(run);
      }
      run = [];
      if (to < 1) {
        run.push(at(to));
        ends.push(at(to));
      }
    }
    if (from >= to || to < 1) run.push(b);
  }
  runs.push(run);
  return { runs: runs.filter(r => r.length > 1), ends };
}

/** The new outlines: both pavements and the road between them. ends: where the kerbs of the map meet the laid ground; rim: corners of the old ground on its rim, which the new ground takes up so that no crack opens. */
function outlines(ends, rim) {
  const between = (side, t) => {
      const inner = KERB_LINES[side].filter(p => (side === 'odd' ? p[1] > t + 0.8 : p[1] < t - 0.8)),
        join = (end, fallback) => {
          const near = ends.filter(q => Math.abs(q[1] - t) < 1e-6 && q[0] > 80 === end > 0).sort((p, q) => Math.abs(p[0] - fallback) - Math.abs(q[0] - fallback))[0];
          return near && Math.abs(near[0] - fallback) < 1.5 ? near : [fallback, t];
        },
        cross = (p, q) => p[0] + ((q[0] - p[0]) * (t - p[1])) / (q[1] - p[1]),
        line = KERB_LINES[side],
        first = line.indexOf(inner[0]),
        last = line.indexOf(inner.at(-1)),
        [endA, endB] = side === 'odd' ? [1, 0] : [0, 1];
      return [join(endA, cross(line[first - 1], line[first])), ...inner, join(endB, cross(line[last], line[last + 1]))];
    },
    odd = between('odd', T0),
    even = between('even', T1),
    along = (a, b) => {
      const k = Math.abs(a[0] - b[0]) < 1e-6 ? 1 : 0,
        way = Math.sign(b[k] - a[k]);
      return [a, ...rim.filter(p => Math.abs(p[1 - k] - a[1 - k]) < 1e-6 && (p[k] - a[k]) * way > 0.02 && (b[k] - p[k]) * way > 0.02).sort((p, q) => (p[k] - q[k]) * way)];
    },
    ring = corners => corners.flatMap((p, i) => {
      const q = corners[(i + 1) % corners.length],
        onRim = [0, 1].some(k => Math.abs(p[k] - q[k]) < 1e-6 && LAID[k ? 't' : 's'].some(v => Math.abs(v - p[k]) < 1e-6));
      return onRim ? along(p, q) : [p];
    });
  return {
    kerbs: [odd, even],
    paving: [ring(odd), ring(even)],
    road: [ring([[S0, T0], [S0, T1], ...even, [S1, T1], [S1, T0], ...odd])],
  };
}
const triangles = ring => ShapeUtils.triangulateShape(ring.map(p => new Vector2(...p)), []).map(tri => tri.map(i => ring[i]));

/** Whether paving lies at a place of the street. */
function isPaved(S, s, t) {
  const T = S.head.tile,
    v = S.get('v'),
    index = S.get('i'),
    [x, z] = world(s, t);
  return S.head.tiles.some(tile => {
    const [vo, , io, many] = tile.slice(PAVING, PAVING + 4),
      at = i => [(v[(vo + i) * 2] - 2000) / 100 + tile[0] * T - x, (v[(vo + i) * 2 + 1] - 2000) / 100 + tile[1] * T - z];
    for (let i = io; i < io + (many || 0); i += 3) {
      const tri = [at(index[i]), at(index[i + 1]), at(index[i + 2])],
        side = tri.map((p, k) => Math.sign(p[0] * tri[(k + 1) % 3][1] - p[1] * tri[(k + 1) % 3][0]));
      if (side.every(q => q > 0) || side.every(q => q < 0)) return true;
    }
    return false;
  });
}

/** Whether the kerbs on the laid ground are already those of the survey, and the shops free of paving. */
function isDone(S) {
  const L = S.lines('kerb'),
    here = [],
    within = ([s, t]) => s > S0 + 0.5 && s < S1 - 0.5 && t > T0 + 1 && t < T1 - 1,
    wanted = Object.values(KERB_LINES).flat().filter(within),
    away = (p, a, b) => {
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
        u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dy * u);
    };
  for (let i = 0; i < L.n; i++) {
    const l = L.of(i);
    for (let j = 0; j < l.length; j += 2) if (within(street(l[j], l[j + 1]))) here.push(street(l[j], l[j + 1]));
  }
  return !ROOMS.some(([s0, s1, t0, t1]) => isPaved(S, (s0 + s1) / 2, (t0 + t1) / 2)) && wanted.every(p => here.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.02)) && here.every(p => Object.values(KERB_LINES).some(l => l.some((b, i) => i && away(p, l[i - 1], b) < 0.05)));
}

/** Lays road, paving, kerbs and crossings of the block as they were surveyed. Answers false where none of it lies in this cell, or nothing is left to do. */
function layGround(S) {
  const T = S.head.tile,
    v = S.get('v'),
    index = S.get('i'),
    tiles = S.head.tiles,
    pieces = tiles.map(() => new Map()),
    rim = [],
    ends = [],
    lines = {};
  if (!tiles.some(t => corners.some(([x, z]) => Math.floor(x / T) === t[0] && Math.floor(z / T) === t[1])) || isDone(S)) return false;
  let wound = 0;
  tiles.forEach((t, n) => {
    for (const o of LAYERS) {
      const [vo, , io, many] = t.slice(o, o + 4);
      if (many === undefined) continue;
      const list = [],
        at = i => street((v[(vo + i) * 2] - 2000) / 100 + t[0] * T, (v[(vo + i) * 2 + 1] - 2000) / 100 + t[1] * T);
      for (let i = io; i < io + many; i += 3) {
        const tri = [at(index[i]), at(index[i + 1]), at(index[i + 2])];
        wound += (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0]);
        if (o !== ROAD && o !== PAVING) list.push(tri);
        else list.push(...outside(tri, [S0, S1, T0, T1]));
      }
      if (o === ROAD || o === PAVING) for (const p of list.flat()) if (LAID.s.includes(p[0]) || LAID.t.includes(p[1])) rim.push(p);
      pieces[n].set(o, list);
    }
  });
  for (const k in LINES) {
    const L = S.lines(k);
    lines[k] = tiles.map(t => {
      const out = [];
      for (let i = t[LINES[k]]; i < t[LINES[k]] + t[LINES[k] + 1]; i++) {
        const l = L.of(i),
          { runs, ends: found } = linesOutside(Array.from({ length: l.length / 2 }, (_, j) => street(l[j * 2], l[j * 2 + 1])));
        out.push(...runs);
        if (k === 'kerb') ends.push(...found);
      }
      return out;
    });
  }
  const fresh = outlines(ends, rim),
    inTile = (shape, t) => {
      let q = shape.map(p => world(...p));
      for (const [k, sign] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
        q = cut(q, k, (t[k] + (sign < 0 ? 1 : 0)) * T, sign);
        if (q.length < 3) return [];
      }
      return q.map(p => street(...p));
    };
  for (const [o, rings] of [[ROAD, fresh.road], [PAVING, fresh.paving]])
    for (const tri of rings.flatMap(triangles))
      tiles.forEach((t, n) => {
        const part = inTile(tri, t);
        if (part.length > 2 && area(part) > 1e-3) pieces[n].get(o).push(part);
      });
  for (const layers of pieces) layers.set(PAVING, ROOMS.reduce((list, room) => list.flatMap(shape => outside(shape, room)), layers.get(PAVING)));
  for (const kerb of fresh.kerbs) {
    let run = [kerb[0]];
    const tileOf = p => {
        const [x, z] = world(...p);
        return tiles.findIndex(t => Math.floor(x / T) === t[0] && Math.floor(z / T) === t[1]);
      },
      give = () => {
        if (run.length > 1) lines.kerb[tileOf([(run[0][0] + run[1][0]) / 2, (run[0][1] + run[1][1]) / 2])]?.push(run);
      };
    for (let i = 1; i < kerb.length; i++) {
      const [a, b] = [world(...kerb[i - 1]), world(...kerb[i])],
        cuts = [0, 1].flatMap(k => [Math.min(a[k], b[k]), Math.max(a[k], b[k])].map(q => Math.floor(q / T)).filter((q, j, two) => j && q !== two[0]).map(q => (q * T - a[k]) / (b[k] - a[k])));
      for (const u of cuts.sort((p, q) => p - q)) {
        const m = street(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u);
        run.push(m);
        give();
        run = [m];
      }
      run.push(kerb[i]);
    }
    give();
  }
  writeGround(S, pieces, lines, Math.sign(wound));
  layCrossings(S);
  return true;
}

/** Puts shapes and lines back into the tiles. wound: which way round the triangles of the map run. */
function writeGround(S, pieces, lines, wound) {
  const T = S.head.tile,
    V = [],
    I = [];
  S.head.tiles.forEach((t, n) => {
    for (const [o, list] of pieces[n]) {
      const base = V.length / 2,
        first = I.length,
        known = new Map(),
        corner = p => {
          const [x, z] = world(...p),
            q = [Math.round((x - t[0] * T) * 100) + 2000, Math.round((z - t[1] * T) * 100) + 2000],
            key = q.join();
          if (!known.has(key)) {
            known.set(key, V.length / 2 - base);
            V.push(...q);
          }
          return known.get(key);
        };
      for (const shape of list) {
        const at = shape.map(corner);
        for (let k = 2; k < at.length; k++) {
          const tri = [at[0], at[k - 1], at[k]],
            [a, b, c] = tri.map(i => [V[(base + i) * 2], V[(base + i) * 2 + 1]]),
            turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
          if (turn) I.push(...(Math.sign(turn) === wound ? tri : [tri[0], tri[2], tri[1]]));
        }
      }
      t.splice(o, 4, base, V.length / 2 - base, first, I.length - first);
    }
  });
  S.set('v', new Uint16Array(V));
  S.set('i', new Uint32Array(I));
  for (const k in LINES) {
    const at = [0],
      xy = [];
    lines[k].forEach((list, n) => {
      S.head.tiles[n][LINES[k]] = at.length - 1;
      S.head.tiles[n][LINES[k] + 1] = list.length;
      for (const l of list) {
        for (const p of l) xy.push(...world(...p));
        at.push(xy.length / 2);
      }
    });
    S.set(`${k}.at`, new Uint32Array(at));
    S.set(`${k}.xy`, new Float32Array(xy));
  }
}

/** Puts the two crossings of the main road where they are painted. The others stay. */
function layCrossings(S) {
  const X = S.get('cross'),
    sides = S.get('side'),
    rows = [],
    ramps = [];
  let own = 0;
  for (let i = 0; i < X.length / 5; i++) {
    if (i === S.head.cross) own = rows.length;
    const [s, t] = street(X[i * 5], X[i * 5 + 1]);
    if (s > S0 && s < S1 && Math.abs(t) < 12) continue;
    rows.push([...X.subarray(i * 5, i * 5 + 5)]);
    ramps.push([...sides.subarray(i * 18, i * 18 + 18)]);
  }
  if (S.head.cross * 5 === X.length) own = rows.length;
  const [ox, oz] = world(0, 0),
    [ux, uz] = world(-1, 0),
    fresh = CROSSINGS.map(s => {
      const [odd, even] = [kerbT('odd', s), kerbT('even', s)];
      return [...world(s, (odd + even) / 2), Math.atan2(uz - oz, ux - ox), even - odd, 2];
    });
  rows.splice(own, 0, ...fresh);
  ramps.splice(own, 0, ...fresh.map(() => Array(18).fill(NaN)));
  S.head.cross = own + fresh.length;
  S.set('cross', new Float32Array(rows.flat()));
  const found = findKerbs({ head: S.head, get: S.get, lines: S.lines });
  fresh.forEach((_, k) => (ramps[own + k] = found[own + k].side.flatMap(r => (r ? [r.x, r.z, r.tx, r.tz, r.nx, r.nz, r.t, r.room, r.ramp ? 1 : 0] : Array(9).fill(NaN)))));
  S.set('side', new Float32Array(ramps.flat()));
}

/** Streets of the graph at their true places: which one, by its two ends; its width; its corners. */
const PATHS = [
  { from: [147.6, -0.8], to: [46.1, -0.5], wide: 17.6, corners: [[147.6, -0.8], [133.4, -0.5], [86.4, -0.35], [83.7, -0.35], [46.1, -0.3]] },
  { from: [19, 14.8], to: [46.1, -0.5], wide: 7, corners: [[19, 14.8], [23.5, 6.6], [33.2, 2.6], [46.1, -0.3]] },
  { from: [46.1, -0.5], to: [17.4, -12.1], wide: 6.2, corners: [[46.1, -0.3], [37.7, -3.6], [33.4, -4.6], [24.1, -6.8], [17.4, -12.1]] },
  { from: [19, 14.8], to: [148.7, 17.9], wide: 3.5, corners: [[19, 14.8], [21.9, 18.2], [32.6, 18.2], [143.9, 18.2], [148.7, 17.9]] },
  { from: [147.9, -17.2], to: [17, -17.9], wide: 2.8, corners: [[147.9, -17.2], [140, -18.4], [63.2, -18.4], [52.7, -18.4], [21, -18.4], [17, -17.9]] },
];

/** Puts outlines of the city map back on the building line where they follow bay windows of an upper floor: they are walls for whoever walks, and below a bay the pavement goes on. True when something moved. */
function straighten(S) {
  const xy = S.get('ring.xy');
  let moved = false;
  for (let i = 0; i < xy.length; i += 2) {
    const [s, t] = street(xy[i], xy[i + 1]);
    if (s < S0 || s > S1 || t < LINE.even - 1.5 || t > LINE.even - 0.4) continue;
    xy.set(world(s, LINE.even), i);
    moved = true;
  }
  return moved;
}
/** Brings the streets of the block in the street graph onto the surveyed ground. */
function fitStreets() {
  const S = sectionsOf(path.join(ROOT, 'public/data/streets.json')),
    E = S.get('edges'),
    at = S.get('edge.at'),
    xy = S.get('edge.xy'),
    near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.7;
  let changed = false;
  for (let e = 0; e < E.length / 8; e++) {
    const [first, last] = [at[e], at[e + 1] - 1],
      a = street(xy[first * 2], xy[first * 2 + 1]),
      b = street(xy[last * 2], xy[last * 2 + 1]),
      path = PATHS.find(q => near(q.from, a) && near(q.to, b));
    if (!path) continue;
    if (path.corners.length !== last - first + 1) throw new Error(`streets.json: street ${e} has ${last - first + 1} corners, the survey ${path.corners.length}. Match PATHS in tools/surveyed-street.mjs to the new map.`);
    const wanted = [Math.round(path.wide * 10), ...path.corners.flatMap(p => world(...p))],
      now = [E[e * 8 + 5], ...xy.subarray(first * 2, last * 2 + 2)];
    if (wanted.every((q, i) => Math.abs(q - now[i]) < 0.01)) continue;
    E[e * 8 + 5] = wanted[0];
    xy.set(wanted.slice(1), first * 2);
    changed = true;
  }
  if (changed) S.write();
}

for (let cx = x0; cx <= x1; cx++)
  for (let cz = z0; cz <= z1; cz++) {
    const file = path.join(D, `${cx}_${cz}.json`);
    if (!fs.existsSync(file)) continue;
    const S = sectionsOf(file),
      moved = [layGround(S), straighten(S)].some(Boolean),
      fresh = surveyedPoints(kinds, S.get('pts'), S.get('pid'), (x, z) => cellOf(x) === cx && cellOf(z) === cz);
    if (fresh) {
      S.set('pts', fresh.pts);
      S.set('pid', fresh.ids);
    }
    if (!fresh && !moved) continue;
    S.write();
    done.push(`${cx}_${cz}`);
  }
fitStreets();
console.log(done.length ? `changed. Now: node tools/bake.mjs ${done.join(' ')}` : 'nothing of the survey lies in these cells', CELL);
