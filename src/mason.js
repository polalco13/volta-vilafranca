// The near versions of landmarks, built in a worker (src/mason-worker.js). far(id, c): remembers the materials of the far version; near(id): a promise of the finished model, or of null where the game has to build it itself.
import * as THREE from 'three';
import { stone } from './monument/stone.js';
import { sign, uber, occupied } from './kit.js';
import { TIER } from './tier.js';
const mats = new Map(), asked = new Map(); let W = null;
export const far = (id, c) => { mats.set(id, c.list.filter(p => p.slot === 'extra').map(p => p.mat)); };
function hands() {
  if (W) return W; W = new Worker(new URL('./mason-worker.js', import.meta.url), { type: 'module' }); W.postMessage({ base: new URL('./data/', location.href).href /* the build puts the folder's real name here, in a worker it cannot */, fonts: new URL('./fonts/fonts.css', location.href).href });
  W.onmessage = e => { const q = asked.get(e.data.id); asked.delete(e.data.id); q?.(e.data); }; W.onerror = e => { e.preventDefault?.(); console.warn('masons: ' + e.message); for (const q of asked.values()) q({ no: 'broken' }); asked.clear(); mats.clear(); }; return W;
}
export async function near(id, meta, slots) {
  slots = { ...slots, uber: uber(), occupied: occupied() }; const M = mats.get(id); if (!M || typeof Worker === 'undefined' || asked.has(id)) return null; const r = await new Promise(ok => { asked.set(id, ok); hands().postMessage({ id, tier: TIER.level }); }); if (!r.list || r.list.some(p => p.slot === 'extra' ? !(p.m?.stone || p.m?.sign >= 0 || M[p.m] || slots[p.m]) : !slots[p.slot])) { mats.delete(id); return null; } // not again
  const signs = r.pics.map(p => { const c = Object.assign(document.createElement('canvas'), { width: p.bitmap.width, height: p.bitmap.height }); c.getContext('2d').drawImage(p.bitmap, 0, 0); p.bitmap.close(); /* a canvas can be turned over for the graphics card, a bitmap cannot */ return sign(c, p.sign); }), mat = p => p.slot !== 'extra' ? slots[p.slot] : p.m?.stone ? stone(...p.m.stone) : p.m?.sign >= 0 ? signs[p.m.sign] : M[p.m] || slots[p.m];
  return { id, meta, joints: r.joints, list: r.list.map(p => { const g = new THREE.BufferGeometry(); for (const k in p.at) g.setAttribute(k, new THREE.BufferAttribute(...p.at[k])); if (p.ix) g.setIndex(new THREE.BufferAttribute(...p.ix)); g.groups = p.groups; if (p.hard) g.userData.solid = { ...p.hard, ix: g.index?.array || null }; /* what the pigeon flies into, see src/pigeon/keep.js */ g.userData.slim = p.slim; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(p.s[0], p.s[1], p.s[2]), p.s[3]); g.boundingBox = new THREE.Box3(new THREE.Vector3(...p.b.slice(0, 3)), new THREE.Vector3(...p.b.slice(3))); return { joint: p.joint, slot: p.slot, tint: p.tint, geo: g, mat: mat(p) }; }) };
}
