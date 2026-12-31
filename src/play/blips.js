// The signs on the maps: what they look like, where they are, and how they sit on the rim when their place lies outside.
// Both maps (src/play/minimap.js, src/play/bigmap.js) draw from the one list that Gps keeps here.

import { BCN } from '../city.js';
import { SANS } from '../type.js';

/** Each sign: colour of the disc, order (higher lies on top), what the legend says, and the drawing in a box from -12 to 12. */
export const ICONS = {
  goal: { c: '#ffd000', ink: '#141414', top: 90, name: 'Goal', d: 'M-5 9V-9M-5-8H7L3.5-3.5 7 1H-5' },
  story: { c: '#a3173f', top: 88, name: 'The story', d: 'M-6.500-7 0 8 6.500-7' },
  company: { c: '#6a3df0', top: 50, name: 'Companies', d: 'M-7 8V-7H2V8M2-2H7V8M-9 8H9M-4-3.5H-1M-4 .5H-1M-4 4.5H-1' },
  hiring: { c: '#0f8a50', top: 55, name: 'Companies hiring', d: 'M-7 8V-7H2V8M2-2H7V8M-9 8H9M-4-3.5H-1M-4 .5H-1M-4 4.5H-1' },
  dock: { c: '#d4001a', top: 20, name: BCN ? 'Bicing stations' : 'Bike stations', d: 'M-5 3.5m-3.6 0a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0M5 3.5m-3.6 0a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0M-5 3.5-2-3.5H3.5L5 3.5M-2-3.5 0 3.5 3.5-3.5M2.5-6.5H5' },
  share: { c: '#46b914', top: 20, name: 'Shared bikes', d: 'M-5 3.5m-3.6 0a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0M5 3.5m-3.6 0a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0M-5 3.5-2-3.5H3.5L5 3.5M-2-3.5 0 3.5 3.5-3.5M2.5-6.5H5' },
  stands: { c: '#54606b', top: 8, name: 'Bike stands with room', d: 'M-7 7V-2A3.5 3.5 0 0 1 0-2V7M0-2A3.5 3.5 0 0 1 7-2V7M-9 7H9' },
  police: { c: '#1b3f94', top: 60, name: 'Police', d: 'M0-9 7.5-6V0C7.5 5 4 7.5 0 9.5-4 7.5-7.5 5-7.5 0V-6ZM-3.5 0-1 3 4-3' },
  thief: { c: '#ff1f2e', top: 95, name: 'Thief', d: 'M-8-3H8L6 2H1.5L0 0-1.5 2H-6ZM-5-6C-3-9 3-9 5-6M-4 6C-2 8 2 8 4 6', pulse: true },
  bike: { c: '#ffffff', ink: '#d4001a', top: 80, name: 'Your bike', d: 'M-5 3.5m-3.6 0a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0M5 3.5m-3.6 0a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0M-5 3.5-2-3.5H3.5L5 3.5M-2-3.5 0 3.5 3.5-3.5M2.5-6.5H5' },
  dispatch: { c: '#ffe369', ink: '#101c27', top: 84, name: 'Secret pigeon missions', d: 'M-8-6H8V6H-8ZM-8-5 0 1 8-5M-8 6-3-1M8 6 3-1' },
  challenge: { c: '#ff7a00', top: 45, name: 'Challenges', d: 'M-5-8H5V-3C5 1 3 3 0 3S-5 1-5-3ZM5-6H8C8-2 7-1 4.5-1M-5-6H-8C-8-2-7-1-4.5-1M0 3V7M-4 8H4' },
  race: { c: '#14161a', ink: '#ffc21a', top: 47, name: 'Races, by car', d: 'M-6 9.500V-9M-6-8.500H7.500V1.500H-6M-6-3.500H7.500M-1.500-8.500V1.500M3-8.500V1.500' },
  trap: { c: '#e01919', top: 48, name: 'Traps for the police', d: 'M0-8 9 7.500H-9ZM0-2.500V2M0 4.800V5' },
  hideout: { c: '#1769d2', top: 49, name: 'Hideouts', d: 'M-8 8V-3L0-8 8-3V8M-4.500 8V1H4.500V8M-4.500 4.500H4.500' },
  cop: { c: '#1b3f94', top: 96, name: 'Police cars', d: 'M0-9 7.5-6V0C7.5 5 4 7.5 0 9.5-4 7.5-7.5 5-7.5 0V-6Z' },
  pound: { c: '#ff9a1f', ink: '#141414', top: 71, name: 'Car pound', d: 'M-4-7.5V7.500H0C9.500 7.500 9.500-7.500 0-7.500Z' },
  run: { c: '#00a88a', top: 44, name: 'Runs', d: 'M-8 7C-2 7-6-1 0-1S2-8 8-8M5-8H8V-5' },
  caganer: { c: '#a8232d', top: 40, name: 'Caganers found', d: 'M-4-5C-4-10 4-10 4-5M-5-5H5M-3.5-5V-2C-3.5 1 3.5 1 3.5-2V-5M-6 8C-6 3-3 2 0 2S6 3 6 8Z' },
  sight: { c: '#10307a', top: 12, name: 'Sights', d: 'M0-8 2.4-2.8 8-2.2 3.8 1.6 5 7.2 0 4.3-5 7.2-3.8 1.6-8-2.2-2.4-2.8Z' },
  door: { c: '#8a5a1c', top: 13, name: 'Open doors', d: 'M-6 9V-3C-6-10 6-10 6-3V9M-9 9H9M0-7.5V9M2.5 2V3.5' },
  house: { c: '#0f7a55', top: 11, name: 'Modernista houses', d: 'M-7 8V-2C-7-8 7-8 7-2V8ZM-2.5 8V2C-2.5-1 2.5-1 2.5 2V8' },
  metro: BCN ? { c: '#d2232a', top: 22, name: 'Metro entrances', d: 'M-7 6.5V-6L0 2L7-6V6.5' } : { c: '#c96f00', top: 22, name: 'Train station', d: 'M-4.5 7V-7H1A4.2 4.2 0 0 1 1 1.4H-4.5M.6 1.4L5.2 7' },
  fgc: { c: '#5f9e1f', top: 21, name: 'FGC entrances', d: 'M-5-7H5L7-2V5H-7V-2ZM-6.5-1H6.5M-4 8.5-6 10.5M4 8.5 6 10.5M-4 2H-3.5M3.5 2H4' },
  bus: { c: '#1f5f99', top: 9, name: 'Bus stops', d: 'M-7-7H7V5H-7ZM-7-1H7M-4 5V8M4 5V8M-4.5 2.2H-4M4 2.2H4.5' },
  shop: { c: '#8a6d3b', top: 10, name: 'Shops', d: 'M-7-3-5-8H5L7-3C7 0 3.5 0 3.5-3 3.5 0 0 0 0-3 0 0-3.5 0-3.5-3-3.5 0-7 0-7-3M-6 0V8H6V0' },
  errand: { c: '#e0a800', ink: '#141414', top: 70, name: 'Errands', d: 'M-7-3H7V8H-7ZM-7-3-4-8H4L7-3M0-8V-3' },
  monument: { c: '#6b4fa0', top: 4, name: 'Public art', d: 'M-7 9H7M-4 9V4H4V9M0 4V-2M-4-1 0 1 4-1M0-6m-2.2 0a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0' },
  heritage: { c: '#8a4a24', top: 4, name: 'Heritage', d: 'M-8-3 0-8 8-3ZM-6-3V6M-2-3V6M2-3V6M6-3V6M-8 8H8' },
  water: { c: '#1c86c7', top: 3, name: 'Drinking water', d: 'M0-8C4-3 6 0 6 3A6 6 0 0 1-6 3C-6 0-4-3 0-8Z' },
  rack: { c: '#2c8a80', top: 3, name: 'Bicycle racks', d: 'M-7 7V-2A3.5 3.5 0 0 1 0-2V7M0-2A3.5 3.5 0 0 1 7-2V7M-9 7H9' },
  terrace: { c: '#c4682d', top: 3, name: 'Terraces', d: 'M-8-2C-6-8 6-8 8-2ZM0-2V8M-4 8H4' },
  kiosk: { c: '#4a5a8a', top: 3, name: 'Kiosks', d: 'M-7 8V-2H7V8ZM-8-2-6-7H6L8-2M-4 2H4' },
  bins: { c: '#5b6b4a', top: 3, name: 'Street bins', d: 'M-6-4H6L5 8H-5ZM-8-4H8M-2-7H2' },
  place: { c: '#3a4250', top: 5, name: 'Places', d: 'M0 9C-4 3-6 0-6-3A6 6 0 0 1 6-3C6 0 4 3 0 9M0-3m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
};
const kindOf = i => Object.hasOwn(ICONS, i) ? i : 'place', isPicture = i => typeof i === 'string' && /^(data:|blob:|https?:|\.{0,2}\/)|\.(svg|png|webp|jpe?g)$/i.test(i);

export class Blips {
  constructor() { this.all = new Map(); this.sprites = new Map(); this.pictures = new Map(); this.version = 0; }

  /** { id, x, z, icon, label, live: () => [x, z] | null, edge: true, kind, count, logo, vague, data }: icon is a name out of ICONS or the address of a picture; kind (else the icon) decides the filter; count is a small number beside the sign; the same id again replaces the old one. */
  add(b) {
    if (b?.id === undefined || !b.live && !(Number.isFinite(b.x) && Number.isFinite(b.z))) throw new Error('blip without id or place');
    const q = { edge: false, label: '', icon: 'place', ...b }; q.kind = kindOf(b.kind ?? b.icon); if (isPicture(q.icon)) { q.logo ??= q.icon; q.icon = q.kind; } q.icon = kindOf(q.icon); this.all.set(q.id, q); this.version++; return q;
  }
  remove(id) { if (this.all.delete(id)) this.version++; }
  get(id) { return this.all.get(id); }
  /** Where it is now, or null while it is nowhere (its live() says so). */
  at(b) { if (!b.live) return b; const p = b.live(); if (!p) return null; b.x = p[0]; b.z = p[1]; return b; }

  /** The sign drawn once for a size in device pixels, then only copied. */
  sprite(b, r, night = false) {
    const pic = b.logo ? this.picture(b.logo) : null, key = `${b.icon}|${r}|${night ? 1 : 0}|${pic ? b.logo : ''}|${b.vague ? 1 : 0}`; let s = this.sprites.get(key); if (s) return s;
    const I = ICONS[b.icon], n = Math.ceil(r * 2.7), c = s = new OffscreenCanvas(n, n), g = c.getContext('2d'); g.translate(n / 2, n / 2);
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = r * .3; g.shadowOffsetY = r * .1; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.shadowColor = 'transparent';
    if (pic) { g.save(); g.beginPath(); g.arc(0, 0, r * .9, 0, 7); g.clip(); const k = r * 1.3 / Math.max(pic.width, pic.height); g.drawImage(pic, -pic.width * k / 2, -pic.height * k / 2, pic.width * k, pic.height * k); g.restore(); g.strokeStyle = I.c; g.lineWidth = r * .16; g.beginPath(); g.arc(0, 0, r * .92, 0, 7); g.stroke(); }
    else { g.fillStyle = I.c; g.beginPath(); g.arc(0, 0, r * .86, 0, 7); g.fill(); g.scale(r / 17, r / 17); g.strokeStyle = I.ink || '#fff'; g.lineWidth = 2.1; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(I.d)); }
    if (b.vague) { g.setTransform(1, 0, 0, 1, n / 2, n / 2); g.strokeStyle = '#fff'; g.lineWidth = r * .22; g.beginPath(); g.arc(0, 0, r * .95, 0, 7); g.stroke(); g.setLineDash([r * .2, r * .26]); g.strokeStyle = I.c; g.beginPath(); g.arc(0, 0, r * .95, 0, 7); g.stroke(); } // the address is only roughly known
    this.sprites.set(key, s); return s;
  }
  picture(url) { let p = this.pictures.get(url); if (p === undefined) { this.pictures.set(url, null); const i = new Image(); i.onload = () => { if (!i.width) i.width = i.height = 64; this.pictures.set(url, i); this.version++; }; i.src = url; } return p || null; }

  /** The picture of a landmark, standing on x, y, with a rim that lifts it off the map; size: device pixels of a square picture's side. Gives its width and height. */
  stand(g, b, x, y, size, night) {
    const m = b.mark, [sx, sy, w, h] = m.box, k = Math.min(size / Math.sqrt(w * h), size * 1.5 / Math.max(w, h)), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), key = `mark ${m.id}|${W}|${night ? 1 : 0}`; let s = this.sprites.get(key);
    if (!s) { const e = Math.max(1, size / 22), p = Math.ceil(e) + 1, c = new OffscreenCanvas(W + p * 2, H + p * 2), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; for (let i = 0; i < 12; i++) q.drawImage(m.image, sx, sy, w, h, p + Math.cos(i * Math.PI / 6) * e, p + Math.sin(i * Math.PI / 6) * e, W, H); q.globalCompositeOperation = 'source-in'; q.fillStyle = night ? '#0d1422' : '#fffdf6'; q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = 'source-over'; q.drawImage(m.image, sx, sy, w, h, p, p, W, H); this.sprites.set(key, s = c); }
    g.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height + size * .16)); return [W, H];
  }
  /** Draws one sign at device pixels x, y; on the rim it is smaller and has a small arrow towards its place (turn, clockwise from up). */
  draw(g, b, x, y, r, { rim, turn = 0, night, t = 0 } = {}) {
    const I = ICONS[b.icon], q = rim ? Math.round(r * .82) : r; if (I.pulse) { const k = t * 1.6 % 1; g.globalAlpha = .55 * (1 - k); g.strokeStyle = I.c; g.lineWidth = r * .3; g.beginPath(); g.arc(x, y, r * (1 + k * 1.2), 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (rim) { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -q * 1.5); g.lineTo(q * .5, -q * .8); g.lineTo(-q * .5, -q * .8); g.closePath(); g.fill(); g.restore(); }
    const s = this.sprite(b, q, night); g.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height / 2));
    if (b.count !== undefined && !rim) { const n = String(typeof b.count === 'function' ? b.count() : b.count), w = q * (.7 + n.length * .52); g.fillStyle = b.icon === 'hiring' ? I.c : '#141414'; g.beginPath(); g.roundRect(x + q * .25, y + q * .2, w, q * 1.05, q * .4); g.fill(); g.fillStyle = '#fff'; g.font = `700 ${Math.round(q * .92)}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + q * .25 + w / 2, y + q * .77); }
  }
}

/** Where the way from the middle (0, 0) to x, y leaves a box of half width w and half height h; null if it does not. */
export function rimOf(x, y, w, h) { const k = Math.max(Math.abs(x) / w, Math.abs(y) / h); return k <= 1 ? null : [x / k, y / k]; }
