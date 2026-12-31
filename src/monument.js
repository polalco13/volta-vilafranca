// THE MASONS' KIT: everything a monument is built from. In a model file: import * as M from '../monument.js';  Read work/monuments/kit/README.md (pictures of every function).
//
//   export async function build(k, detail) {                 // 0 near, 1 far, 2 middle
//     await M.figures();                                       // only when you use figure(): load first, then build without any further await
//     const m = M.mason('my_id', detail), rock = M.stone('montjuic', { flood: {...} });
//     m.add(rock, M.wall({ w: 12, h: 9, openings: [{ kind: 'round', w: 2, h: 5, reveal: .6 }] }), M.moulding('cornice', M.plan(12, 8), { closed: true, y: 9, out: .5, h: .6 }));
//     return m.done({ at: [ox, 0, oz], rot: angle });
//   }
import * as THREE from 'three';
import { LOD, join, put, count } from './monument/mesh.js';
import { stone } from './monument/stone.js';
export { stone, KINDS } from './monument/stone.js';
export * from './monument/mesh.js';
export * from './monument/parts.js';
export * from './monument/works.js';
export { figures, figure, wing, FIGURES } from './monument/figure.js';

/** Starts a model and sets how fine the helpers work. shadeOf: name of its shade file near by where the levels of graphics differ (see src/tier.js). add(material or kind, ...shapes) collects; done() joins them into one piece per material, with the shade of nooks and the shelter from rain. */
export function mason(id, detail = 0, shadeOf = id) {
  LOD.level = detail; LOD.fine = 1; const by = new Map(), other = [];
  return { id, detail, near: detail === 0, far: detail === 1, mid: detail === 2,
    add(mat, ...g) { const m = typeof mat === 'string' ? stone(mat) : mat; if (!m?.isMaterial) throw new Error('monument ' + id + ': add(material, shapes)'); const L = g.flat(9).filter(Boolean); if (globalThis.MASON_WHERE) for (const q of L) { const k = m.name.slice(6) + ' ' + q.index.count / 3; MASON_WHERE.set(k, (MASON_WHERE.get(k) || 0) + q.index.count / 3); } for (const q of L) if (!q.attributes?.aS) throw new Error('monument ' + id + ': a shape from elsewhere: wrap it in M.own()'); if (!by.has(m)) by.set(m, []); by.get(m).push(...L); return this; },
    /** things that are not of the kit: { geo, mat } as in `extra` */
    also(...e) { other.push(...e.flat(9).filter(Boolean)); return this; },
    count: () => [...by.values()].reduce((t, g) => t + count(g), 0),
    /** o.at, o.rot (turn about y, radians) place the whole; o.joints, o.animate as in any model */
    async done(o = {}) {
      const parts = [...by].map(([mat, g]) => { const geo = join(g), n = geo.attributes.normal, a = new Int8Array(n.count * 4); for (let i = 0; i < n.count; i++) { a[i * 4] = n.array[i * 3] * 127; a[i * 4 + 1] = n.array[i * 3 + 1] * 127; a[i * 4 + 2] = n.array[i * 3 + 2] * 127; } geo.setAttribute('normal', new THREE.BufferAttribute(a, 4, true)); geo.userData.slim = true; return { geo, mat }; }); by.clear();
      await shade(detail ? id : shadeOf, parts, detail); const extra = [...parts, ...other]; if (!o.at && !o.rot) return { extra, joints: o.joints, animate: o.animate }; return { joints: { site: { at: o.at || [0, 0, 0], rot: [0, o.rot || 0, 0], extra }, ...o.joints }, animate: o.animate };
    } };
}

const files = new Map();
/** Shade of nooks and shelter from rain, worked out by tools/monument.mjs with rays and kept in public/data/m/<id>.shade: two bytes for each corner. Without the file (or after a change) a rough guess from the slope. mason().done() calls it. */
export async function shade(id, parts, level = 0) {
  const key = level ? id + '.far' : id; /* the far versions have a small file of their own: tools/shade-far.mjs */ if (globalThis.MASON_BAKE) { globalThis.MASON_BAKE(parts, level); return true; } if (!globalThis.MASON_RAW) { if (!files.has(key)) files.set(key, (async () => { const r = await fetch(`./data/m/${key}.shade`).catch(() => null); if (!r?.ok || /html/.test(r.headers.get('content-type') || '')) return null; return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); })().catch(() => null)); }
  const f = globalThis.MASON_RAW ? null : await files.get(key), n = parts.reduce((t, p) => t + p.geo.attributes.position.count, 0); let o = 12, ok = false; if (f) { const h = new Uint32Array(f.buffer, 0, 3); for (let i = level ? 1 : 0; i < level; i++) o += h[i] * 2; ok = h[level] === n; }
  for (const p of parts) { const s = p.geo.attributes.aS.array, N = p.geo.attributes.normal.array, c = s.length / 4; for (let i = 0; i < c; i++) if (ok) { s[i * 4] = f[o++]; s[i * 4 + 1] = f[o++]; } else { const y = N[i * 4 + 1] / 127; s[i * 4] = 225 + 30 * Math.min(0, y); s[i * 4 + 1] = y < -.2 ? 10 : 190 + 60 * y; } } return ok;
}
