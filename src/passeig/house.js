import * as THREE from 'three';
import * as M from '../monument.js';
import { FINISH, hash, occupied, uber } from '../kit.js';
import { TIER } from '../tier.js';

const PAVEMENT = 0.12,
  /** What the lamps of the street do for a front at night: far less than the floodlights of a monument. */
  STREETLIGHT = { color: 0xffd9a8, power: 0.22 },
  STOREY = 3.5,
  FLAT = 7,
  linear = new THREE.Color();

/** Shapes of the masons' kit or of src/kit.js, given one colour for the slots of src/kit.js. The shapes themselves change. */
export function coloured(hex, ...shapes) {
  linear.set(hex);
  const { r, g, b } = linear;
  return shapes
    .flat(9)
    .filter(Boolean)
    .map(shape => {
      const n = shape.attributes.position.count,
        c = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i += 3) {
        c[i] = r;
        c[i + 1] = g;
        c[i + 2] = b;
      }
      shape.setAttribute('color', new THREE.BufferAttribute(c, 3));
      return shape;
    });
}

/** Joins shapes of several slots into one that uber() draws in a single call. list: [slot, shape] */
function bundle(list) {
  let n = 0,
    m = 0;
  for (const [, g] of list) {
    n += g.attributes.position.count;
    m += g.index ? g.index.count : g.attributes.position.count;
  }
  const P = new Float32Array(n * 3),
    N = new Int8Array(n * 4),
    C = new Uint16Array(n * 4),
    A = new Uint8Array(n * 4),
    I = new Uint32Array(m);
  let o = 0,
    e = 0;
  for (const [slot, g] of list) {
    const { position, normal, color } = g.attributes,
      count = position.count,
      finish = FINISH[slot];
    P.set(position.array.subarray(0, count * 3), o * 3);
    for (let i = 0; i < count; i++) {
      const j = (o + i) * 4;
      N[j] = normal.getX(i) * 127;
      N[j + 1] = normal.getY(i) * 127;
      N[j + 2] = normal.getZ(i) * 127;
      C[j] = Math.min(1, color.getX(i)) * 65535;
      C[j + 1] = Math.min(1, color.getY(i)) * 65535;
      C[j + 2] = Math.min(1, color.getZ(i)) * 65535;
      C[j + 3] = 65535;
      for (let k = 0; k < 4; k++) A[j + k] = Math.round((finish[k] || 0) * 255);
    }
    const t = g.index?.array;
    for (let i = 0, c = t ? t.length : count; i < c; i++) I[e++] = o + (t ? t[i] : i);
    o += count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
  g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
  g.setAttribute('aM', new THREE.BufferAttribute(A, 4, true));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.userData.slim = true;
  return g;
}

/**
 * Back walls and lamps of rooms upstairs as one shape for occupied() of src/kit.js. A room is known by the middle of its wall, a lamp by `userData.room`, the middle of the window it belongs to.
 * Rooms at one height share a storey, those within 7 m of each other a home.
 */
function lodgings(list) {
  const g = joined(list),
    n = g.attributes.position.count,
    { array } = g.attributes.color,
    color = new Float32Array(n * 4).fill(1),
    room = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) color[i * 4 + k] = array[i * 3 + k];
  let o = 0;
  for (const shape of list) {
    shape.computeBoundingBox();
    const [x, y, z] = shape.userData.room ?? shape.boundingBox.getCenter(new THREE.Vector3()).toArray(),
      storey = Math.floor(y / STOREY),
      own = [storey, storey * 40 + Math.floor((x - z) / FLAT), hash(Math.round(x * 10) - Math.round(z * 10) * 7, Math.round(y * 10))];
    for (let i = 0; i < shape.attributes.position.count; i++, o += 3) room.set(own, o);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 4));
  g.setAttribute('aRoom', new THREE.BufferAttribute(room, 3));
  g.userData.slim = true;
  return g;
}

/** Stone as a slot of src/kit.js for the far version: its mean colour, darkened where little sky is seen. */
function weathered(g, a) {
  const q = g.toNonIndexed(),
    { aC, aS } = q.attributes,
    n = aC.count,
    c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const shade = 0.42 + 0.58 * (aS.getX(i) ** 1.2);
    c[i * 3] = a.r * aC.getX(i) ** 2.2 * shade;
    c[i * 3 + 1] = a.g * aC.getY(i) ** 2.2 * shade;
    c[i * 3 + 2] = a.b * aC.getZ(i) ** 2.2 * shade;
  }
  for (const name of ['uv', 'aC', 'aS']) q.deleteAttribute(name);
  q.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return q;
}

/**
 * One house front of the street, drawn with x to the right, y up from the pavement before its middle and z towards the street (0 is the building line).
 * site: from front() in frame.js. stones: name -> [kind, options] of stone(), with `far`: the slot and mean colour that stand for it at a distance.
 * fine: below 1 for a house with many fronts: fewer steps round the curves of its near version.
 * carving: files of carved pieces it uses, see ornament.js. Such a house is finer on High and Ultra, has `tiers` in its meta and a shade file for each of the two.
 *
 * add(name, ...shapes) takes shapes of the masons' kit, put(slot, colour, ...shapes) anything for a slot of src/kit.js, glass(...shapes) see-through panes.
 * put('occupied', colour, ...shapes) near by: what the lamp of a room lights, see lodgings().
 * Near (detail 0) the whole is a few meshes of its own. Far it is handed over in the slots that all landmarks share, turned to the map, and costs no draw call.
 */
export function house(k, detail, id, site, stones, { fine = 1, carving } = {}) {
  const near = detail === 0,
    level = near ? 0 : 1,
    mason = M.mason(id, level, carving && TIER.level > 1 ? `${id}.${TIER.level}` : id),
    material = {},
    distant = {},
    things = [],
    panes = [],
    shapes = new Map();
  M.LOD.fine = fine;
  for (const [name, [kind, options]] of Object.entries(stones)) {
    const { far, ...o } = options;
    material[name] = M.stone(kind, { flood: STREETLIGHT, ...(carving && { carving }), ...o });
    distant[name] = { slot: far?.slot ?? 'plain', color: new THREE.Color(far?.color ?? o.color) };
  }
  const flat = list => list.flat(9).filter(Boolean);
  return {
    near,
    far: !near,
    /** What is built from here on stands high above the pavement: only this share of the steps round its curves. */
    rise(share) {
      M.LOD.fine = share;
      return this;
    },
    add(name, ...list) {
      if (!material[name]) throw new Error(`${id}: no stone "${name}"`);
      if (!shapes.has(name)) shapes.set(name, []);
      shapes.get(name).push(...flat(list));
      return this;
    },
    put(slot, hex, ...list) {
      for (const g of coloured(hex, list)) things.push([slot, g]);
      return this;
    },
    /** Shapes that carry colours of their own. */
    set(slot, ...list) {
      for (const g of flat(list)) things.push([slot, g]);
      return this;
    },
    glass(hex, ...list) {
      if (near) panes.push(...coloured(hex, list));
      else for (const g of coloured(0x1d2529, list)) things.push(['window', g]);
      return this;
    },
    async done() {
      const place = { at: [0, PAVEMENT, 0], rot: site.rot };
      if (near || globalThis.MASON_RAW) {
        for (const [name, list] of shapes) mason.add(material[name], list);
        const of = name => things.filter(([slot]) => slot === name).map(([, g]) => g),
          rooms = of('occupied'),
          leaves = of('leaf'),
          rest = things.filter(([slot]) => FINISH[slot]),
          lit = rest.length ? [{ geo: bundle(rest), mat: uber() }] : [];
        if (rooms.length) lit.push({ geo: lodgings(rooms), mat: occupied() });
        if (leaves.length) lit.push({ geo: joined(leaves), mat: k.materials().leaf });
        if (panes.length) lit.push({ geo: joined(panes), mat: k.materials().clear });
        return mason.also(lit).done(place);
      }
      const parts = {},
        list = [...shapes].map(([name, g]) => ({ name, geo: M.join(g) }));
      for (const p of list) {
        const n = p.geo.attributes.normal,
          a = new Int8Array(n.count * 4);
        for (let i = 0; i < n.count; i++) for (let j = 0; j < 3; j++) a[i * 4 + j] = n.array[i * 3 + j] * 127;
        p.geo.setAttribute('normal', new THREE.BufferAttribute(a, 4, true));
      }
      await M.shade(id, list, level);
      const turn = new THREE.Matrix4().makeRotationY(site.rot).setPosition(...place.at),
        give = (slot, g) => (parts[slot] ||= []).push(g.applyMatrix4(turn));
      for (const { name, geo } of list) {
        const n = geo.attributes.normal,
          full = new Float32Array(n.count * 3);
        for (let i = 0; i < n.count; i++) {
          full[i * 3] = n.getX(i);
          full[i * 3 + 1] = n.getY(i);
          full[i * 3 + 2] = n.getZ(i);
        }
        geo.setAttribute('normal', new THREE.BufferAttribute(full, 3));
        give(distant[name].slot, weathered(geo, distant[name].color));
      }
      for (const [slot, g] of things) {
        const q = g.index ? g.toNonIndexed() : g;
        for (const name of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(name)) q.deleteAttribute(name);
        give(slot, q);
      }
      return { parts };
    },
  };
}

function joined(list) {
  let n = 0,
    m = 0;
  for (const g of list) {
    n += g.attributes.position.count;
    m += g.index ? g.index.count : g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry(),
    I = new Uint32Array(m),
    all = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3) };
  let o = 0,
    e = 0;
  for (const g of list) {
    const count = g.attributes.position.count,
      t = g.index?.array;
    for (const name in all) all[name].set(g.attributes[name].array.subarray(0, count * 3), o * 3);
    for (let i = 0, c = t ? t.length : count; i < c; i++) I[e++] = o + (t ? t[i] : i);
    o += count;
  }
  for (const name in all) out.setAttribute(name, new THREE.BufferAttribute(all[name], 3));
  out.setIndex(new THREE.BufferAttribute(I, 1));
  return out;
}
