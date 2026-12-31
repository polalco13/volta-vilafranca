// How the town breathes with the clock: how many people and cars are about, who sits at the tables under the trees. The windows follow src/light/rhythm.js. ESTIMATED, all of it: nobody has counted.
import { hash, clamp } from '../data.js';
import { now, weekday } from '../transit/clock.js';
import { on } from '../play/bus.js';
import { TOWN } from '../people/tourists.js';

// hour, share: an ordinary day. The nights before Saturday and Sunday are longer, their mornings slower, and at noon there is vermouth
const ABOUT = [[0, .3], [1.5, .12], [5, .08], [6.5, .3], [8, .85], [11, 1], [13.5, 1], [15, .72], [17, 1], [19, 1.12], [21, .85], [22.5, .7], [24, .3]];
const TABLES = [[0, .1], [1, 0], [8, 0], [9.5, .3], [11.5, .3], [13, .42], [16, .22], [18.5, .4], [20.5, .5], [23, .25], [24, .1]];
const read = (L, h) => { let i = 1; while (i < L.length - 1 && L[i][0] < h) i++; const [a, b] = [L[i - 1], L[i]]; return a[1] + (b[1] - a[1]) * clamp((h - a[0]) / (b[0] - a[0]), 0, 1); }, hill = (h, a, b, soft = .6) => clamp((h - a) / soft, 0, 1) * clamp((b - h) / soft, 0, 1);
/** How things stand at an hour of a service day: { about, tables }. w: 0 Sunday to 6 Saturday; h runs on past 24 till four. */
export function pulse(w, h) {
  const late = w === 5 || w === 6 ? hill(h, 21.5, 27, 1.2) : 0, k = h % 24, vermouth = w === 0 || w === 6 ? hill(h, 11.8, 15) : 0, slow = w === 0 ? hill(h, 5, 11.5) : 0;
  return { about: Math.max(read(ABOUT, k), late * .75) * (1 - .45 * slow) + vermouth * .15, tables: Math.max(read(TABLES, k), late * .45, vermouth * .85) };
}
const SEAT = .45, Q = Math.PI / 2;

export class Pulse {
  constructor(G) { this.G = G; this.seats = new Map(); this.sat = new Set(); this.jump = 0; on('bells', d => this.startle(d.x, d.z)); on('clock', () => { this.jump = performance.now(); this.tick(); /* at once: the streets are filled anew in this very frame */ }); this.tick(); setInterval(() => this.tick(), 2000); }
  tick() {
    const { day, s } = now(), p = this.now = pulse(weekday(day), s / 3600), festa = this.G.vila.festa?.on; TOWN.k = festa ? Math.max(1, p.about) : p.about; this.tables(p.tables);
  }
  /** The chairs of src/models/taula_terrassa.js, four round each table of the squares near her. */
  tables(share) {
    const G = this.G, P = G.traffic.people, f = G.props?.squares?.f.get('taula_terrassa'); if (!f || !P?.spots) return; const here = new Set(), eye = G.foot?.pos || G.bike.pos;
    for (const o of f.grid.near(eye.x, eye.z, 140)) { if (o.gone) continue; const n = Math.round(o.x * 10) * 4001 + Math.round(o.z * 10), C = Math.cos(o.yaw), N = Math.sin(o.yaw); for (let i = 0; i < 4; i++) {
      const key = n + '/' + i; here.add(key); if (this.seats.has(key)) continue; const a = i * Q + (hash(i, 3) - .5) * .5, r = .56 + hash(i, 5) * .14, x = Math.sin(a) * r, z = Math.cos(a) * r; // as in the model
      this.seats.set(key, { id: 9.5e6 + this.seats.size, x: o.x + C * x - N * z, z: o.z + N * x + C * z, yaw: o.yaw - a - (hash(i, 7) - .5) * .5, how: 'sit', seat: SEAT, table: 1, p: 1, key, when: hash(n, 1) * .55 + hash(n, i + 2) * .45 }); // whole tables fill, not one chair at each
    } }
    const blind = performance.now() - this.jump < 2500; for (const q of this.seats.values()) { const want = here.has(q.key) && q.when < share, is = this.sat.has(q); if (want === is) continue; if (want) { this.sat.add(q); P.spots.add(q, q.x, q.z, q.x, q.z); P.taken.delete(q.id); continue; } const p = P.p.find(p => p.spot === q.id); if (p && here.has(q.key) && !blind && Math.hypot(q.x - eye.x, q.z - eye.z) < 45) continue; /* nobody vanishes from a chair before her eyes */ this.sat.delete(q); P.spots.take(q, q.x, q.z, q.x, q.z); if (p) p.gone = 1; }
  }
  /** The bells of Santa Maria have begun: up go the pigeons of its square. */
  startle(x, z) { const life = this.G.life; for (const b of life?.birds || []) if (Math.hypot(b.x - x, b.z - z) < 70) b.up = life.t + hash(b.i, 12) * 1.4; }
}
