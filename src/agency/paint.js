// Every picture in and on the office, drawn on canvas when somebody comes near: grains that repeat, one sheet with all that is printed inside, one for the front, and the light on the wall after dark.
import { seeded, TAU } from '../tarongers/pile.js';
import { ADDRESS, BRAND, drawEmblem, drawWordmark, WORDMARK } from './brand.js';
import { euros } from './homes.js';
import { LISTINGS, rooms } from './listing.js';
import { PANEL, SIGNS, TITLE } from './site.js';

function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; }

/** Draws f and its copies next door: what leaves on one side comes in on the other. */
function wrapped(g, size, f) {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
    g.save();
    g.translate(dx, dy);
    f();
    g.restore();
  }
}

/** The blurred shadow of what f draws, without f itself. Not every browser knows `filter`. */
function blurred(g, blur, color, f) {
  g.save();
  g.shadowColor = color;
  g.shadowBlur = blur;
  g.shadowOffsetX = 4096;
  g.translate(-4096, 0);
  f();
  g.restore();
}

/** A line that wanders, for veins and old roads. */
function wander(g, rnd, x, y, dx, dy, steps, wild) {
  g.beginPath();
  g.moveTo(x, y);
  let a = 0;
  for (let i = 0; i < steps; i++) {
    a = a * 0.8 + (rnd() - 0.5) * wild;
    const nx = x + dx * Math.cos(a) - dy * Math.sin(a), ny = y + dx * Math.sin(a) + dy * Math.cos(a);
    g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    x = nx;
    y = ny;
  }
}

// ---- grains
/** Walnut, the grain upright: 1 m. */
export function walnut() {
  const rnd = seeded(77);
  return canvas(512, 512, (g) => {
    g.fillStyle = '#85654d';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 150; i++) {
      const x = rnd() * 512, amp = 3 + rnd() * 9, ph = rnd() * TAU, n = 1 + Math.floor(rnd() * 2), dark = rnd() > 0.42;
      g.strokeStyle = dark ? `rgba(48,32,22,${0.05 + rnd() * 0.17})` : `rgba(206,172,136,${0.04 + rnd() * 0.12})`;
      g.lineWidth = 0.7 + rnd() ** 3 * 12;
      wrapped(g, 512, () => {
        g.beginPath();
        for (let y = 0; y <= 512; y += 16) g.lineTo(x + amp * Math.sin((y / 512) * TAU * n + ph), y);
        g.stroke();
      });
    }
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = rnd() > 0.35 ? 'rgba(38,20,11,.17)' : 'rgba(232,190,148,.1)';
      g.fillRect(rnd() * 512, rnd() * 512, 1, 6 + rnd() * 34);
    }
  });
}

/** each(x, y, w, h, id, along x) for every board of a herringbone floor. */
function herringbone(size, each) {
  const n = 6, cells = 24, c = size / cells;
  for (let i = -n; i < cells; i++) for (let j = -n; j < cells; j++) {
    const m = (((i - j) % (2 * n)) + 2 * n) % (2 * n), a = (i + cells) % cells, b = (j + cells) % cells, id = a * cells + b;
    if (m === 0) each(i * c, j * c, n * c, c, id, true);
    if (m === 2 * n - 1) each(i * c, j * c, c, n * c, id + 600, false);
  }
}

/** Oak in herringbone: 2.4 m. */
export function parquet() {
  const S = 1024;
  return canvas(S, S, (g) => {
    g.fillStyle = '#4a3322';
    g.fillRect(0, 0, S, S);
    herringbone(S, (x, y, w, h, id, along) => {
      const rnd = seeded(id * 131 + 17), l = 45 + rnd() * 12, s = 25 + rnd() * 8;
      g.save();
      g.beginPath();
      g.rect(x + 0.6, y + 0.6, w - 1.2, h - 1.2);
      g.clip();
      g.fillStyle = `hsl(${29 + rnd() * 4},${s}%,${l}%)`;
      g.fillRect(x, y, w, h);
      g.translate(x, y);
      if (!along) g.transform(0, 1, 1, 0, 0, 0);
      const L = Math.max(w, h), W = Math.min(w, h);
      for (let i = 0; i < 15; i++) {
        const yy = rnd() * W, bow = (rnd() - 0.5) * 9;
        g.strokeStyle = rnd() > 0.3 ? `rgba(84,50,24,${0.07 + rnd() * 0.16})` : `rgba(255,226,180,${0.06 + rnd() * 0.1})`;
        g.lineWidth = 0.6 + rnd() * 1.7;
        g.beginPath();
        g.moveTo(0, yy);
        g.quadraticCurveTo(L / 2, yy + bow, L, yy + (rnd() - 0.5) * 4);
        g.stroke();
      }
      g.restore();
    });
  });
}

/** Veins of marble in a rectangle: some large ones, many fine. */
function veins(g, rnd, x, y, w, h, o) {
  const step = Math.min(w, h) / 9;
  for (let i = 0; i < o.n; i++) {
    const a = o.tilt + (rnd() - 0.5) * 0.7, big = i % 5 === 0, sx = x + (rnd() * 1.5 - 0.25) * w, ink = o.ink[Math.floor(rnd() * o.ink.length)];
    for (const [k, alpha] of big ? [[7, 0.07], [2.6, 0.16], [1, 0.42]] : [[2.4, 0.07], [0.7, 0.24]]) {
      const same = seeded(i * 977 + Math.floor(x) + 3 * Math.floor(y) + 5);
      g.strokeStyle = ink;
      g.globalAlpha = alpha;
      g.lineWidth = k * o.wide;
      wander(g, same, sx, y - step, Math.sin(a) * step, Math.cos(a) * step, 15, big ? 0.9 : 1.5);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}

function clouds(g, rnd, S, n, r, inks) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * S, y = rnd() * S, q = r * (0.4 + rnd()), ink = inks[Math.floor(rnd() * inks.length)];
    wrapped(g, S, () => {
      const f = g.createRadialGradient(x, y, 0, x, y, q);
      f.addColorStop(0, ink);
      f.addColorStop(1, ink.slice(0, 7) + '00');
      g.fillStyle = f;
      g.fillRect(x - q, y - q, q * 2, q * 2);
    });
  }
}

/** Polished slabs of crema marfil, 1.2 m each: 2.4 m. */
export function marfil() {
  const S = 1024, rnd = seeded(1859);
  return canvas(S, S, (g) => {
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const x = i * S / 2, y = j * S / 2;
      g.save();
      g.beginPath();
      g.rect(x, y, S / 2, S / 2);
      g.clip();
      g.fillStyle = `hsl(38,${17 + rnd() * 6}%,${82 + rnd() * 4}%)`;
      g.fillRect(x, y, S / 2, S / 2);
      for (let n = 0; n < 26; n++) {
        const cx = x + rnd() * S / 2, cy = y + rnd() * S / 2, r = 40 + rnd() * 130;
        const f = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        f.addColorStop(0, rnd() > 0.5 ? 'rgba(188,166,136,.2)' : 'rgba(255,250,238,.3)');
        f.addColorStop(1, 'rgba(230,205,170,0)');
        g.fillStyle = f;
        g.fillRect(x, y, S / 2, S / 2);
      }
      veins(g, rnd, x, y, S / 2, S / 2, { n: 13, ink: ['#9a7e5e', '#82725f', '#bb9c74'], wide: 1.5, tilt: i === j ? 0.8 : -0.75 });
      g.restore();
      g.strokeStyle = 'rgba(112,88,62,.75)';
      g.lineWidth = 1.6;
      g.strokeRect(x, y, S / 2, S / 2);
    }
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(120,90,58,.07)' : 'rgba(255,255,250,.13)';
      g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1);
    }
  });
}

/** White marble with grey and gold veins: 1.6 m. */
export function calacatta() {
  const S = 512, rnd = seeded(33);
  return canvas(S, S, (g) => {
    g.fillStyle = '#f0ebe2';
    g.fillRect(0, 0, S, S);
    clouds(g, rnd, S, 26, 120, ['#cfc8bd38', '#ffffff60', '#dccfb63a']);
    wrapped(g, S, () => veins(g, seeded(8), 0, 0, S, S, { n: 11, ink: ['#75706a', '#8d8478', '#b08a52'], wide: 2, tilt: 0.95 }));
  });
}

/** Limewash, almost smooth: 4 m. */
export function limewash() {
  const S = 512, rnd = seeded(61);
  return canvas(S, S, (g) => {
    g.fillStyle = '#f4f1ea';
    g.fillRect(0, 0, S, S);
    clouds(g, rnd, S, 90, 90, ['#ddd7cb2a', '#ffffff40', '#e8e0d22a']);
    for (let i = 0; i < 700; i++) {
      g.strokeStyle = rnd() > 0.5 ? 'rgba(168,152,126,.028)' : 'rgba(255,255,255,.07)';
      g.lineWidth = 1 + rnd() * 5;
      const x = rnd() * S, y = rnd() * S, a = rnd() * TAU, l = 14 + rnd() * 46;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.6) * l * 1.7, y + Math.sin(a + 0.6) * l * 1.7);
      g.stroke();
    }
  });
}

/** Upholstery: a grey weave, each piece has its own colour. 25 cm. */
export function weave() {
  const S = 256, rnd = seeded(5);
  return canvas(S, S, (g) => {
    g.fillStyle = '#b9b9b9';
    g.fillRect(0, 0, S, S);
    const n = 32, c = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const over = (i + j) % 2 === 0, l = 196 + rnd() * 50, x = i * c, y = j * c;
      const f = over ? g.createLinearGradient(x, y, x, y + c) : g.createLinearGradient(x, y, x + c, y);
      f.addColorStop(0, 'rgb(150,150,150)');
      f.addColorStop(0.5, `rgb(${l},${l},${l})`);
      f.addColorStop(1, 'rgb(150,150,150)');
      g.fillStyle = f;
      g.fillRect(over ? x - 1 : x + 0.5, over ? y + 0.5 : y - 1, over ? c + 2 : c - 1, over ? c - 1 : c + 2);
    }
    for (let i = 0; i < 900; i++) {
      g.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(90,90,90,.14)';
      g.beginPath();
      g.arc(rnd() * S, rnd() * S, 1 + rnd() * 3, rnd() * TAU, rnd() * TAU);
      g.stroke();
    }
  });
}

// ---- the sheet: all that is printed, shown or woven in the room, on one picture. [x, y, w, h] in pixels, y down.
const SIZE = 2048, PRINTS_Y = 640;
export const PRINT = {
  map: [0, 640, 1000, 700], cover: [1008, 640, 260, 344], brochure: [0, 1352, 206, 300], sheet: [214, 1352, 212, 300], licence: [434, 1352, 300, 220], clock: [742, 1352, 220, 220], mat: [970, 1352, 330, 190],
  label: [434, 1580, 66, 76], card: [970, 1550, 160, 96], tag: [1140, 1550, 38, 26], art: [1308, 1352, 220, 190],
  work: [1536, 640, 512, 288], client: [1536, 928, 512, 288], rug: [1536, 1216, 512, 512], brand: [0, 1664, 480, 384], line: [500, 1664, 1020, 76], plate: [500, 1760, 512, 146],
};
export const PHOTO = { main: h => [h * 640, 0, 640, 360], thumb: (h, i) => [h * 640 + i * 214, 364, 212, 120], card: h => [h * 640, 488, 640, 128] };
/** Number i of a strip in rows of `cols`, as shares of the sheet: what Pile.sheet() wants. */
export const at = (r, i = 0, cols = 1) => [(r[0] + (i % cols) * r[2]) / SIZE, (r[1] + Math.floor(i / cols) * r[3]) / SIZE, r[2] / SIZE, r[3] / SIZE];

/** photos: public/agency/homes.webp, see photoOf(). One part per picture of the game: all at once would make it stumble. */
export async function sheet(photos, rest) {
  let g; const c = canvas(SIZE, SIZE, q => { g = q; });
  const into = async ([x, y], k, f) => { g.save(); g.translate(x, y); g.scale(k, k); f(g); g.restore(); g.globalAlpha = 1; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; await rest(); };
  await into([0, 0], 1, g => board(g, photos)); await into([0, PRINTS_Y], 1, prints); await into(PRINT.work, 1, screens); await into(PRINT.rug, 0.5, rug); await into(PRINT.brand, 1, brandWall);
  await into(PRINT.plate, 1, g => LISTINGS.forEach(h => { plate(g, h); g.translate(512, 0); }));
  await into(PRINT.line, 1, g => { g.fillStyle = '#e0ac58'; g.textAlign = 'center'; g.font = `bold 47px ${BRAND.serif}`; g.letterSpacing = '7px'; g.fillText('HOMES WITH HISTORY · BARCELONA', 510, 54, 1000); g.letterSpacing = '0px'; });
  return c;
}
/** Four photographs of each home: two of 640 by 360, two of half that size. */
const photoOf = (h, n) => n < 2 ? [n * 640, h * 360, 640, 360] : [1280, h * 360 + (n - 2) * 180, 320, 180];
export async function photos() { const i = new Image(); i.src = './agency/homes.webp'; await i.decode(); return i; }

/** The brass plate before a model. */
function plate(g, h) {
  const [, , w, tall] = PRINT.plate, sheen = g.createLinearGradient(0, 0, w, tall); [[0, '#f0d39a'], [0.45, '#dfb872'], [0.6, '#eed097'], [1, '#d6aa60']].forEach(q => sheen.addColorStop(...q)); g.fillStyle = sheen; g.fillRect(0, 0, w, tall);
  g.strokeStyle = '#6d4a1c'; g.lineWidth = 2.5; g.strokeRect(9, 9, w - 18, tall - 18); g.fillStyle = '#160c03'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [text, y] of [[h.name, 0.33], [euros(h.price), 0.72]]) { g.font = `700 60px ${BRAND.serif}`; g.font = `700 ${Math.min(60, 60 * (w - 44) / g.measureText(text).width)}px ${BRAND.serif}`; g.fillText(text, w / 2, tall * y); }
}

/** The three homes on the wall: a large photograph, three small ones and the card with the price. */
function board(g, pictures) {
  g.fillStyle = '#b9b2a2'; g.fillRect(0, 0, 1920, 620);
  LISTINGS.forEach((h, i) => {
    for (let n = 0; n < 4; n++) g.drawImage(pictures, ...photoOf(i, n), ...(n ? PHOTO.thumb(i, n - 1) : PHOTO.main(i)));
    const [x, y, w, tall] = PHOTO.card(i); g.fillStyle = BRAND.cream; g.fillRect(x, y, w, tall);
    g.fillStyle = BRAND.ink; g.font = `41px ${BRAND.serif}`; g.fillText(h.name, x + 26, y + 52, 400);
    g.fillStyle = '#716c5d'; g.font = '23px sans-serif'; g.fillText(`${h.area} · ${h.m2} m² · ${rooms(h)}`, x + 26, y + 94, 400);
    g.fillStyle = BRAND.green; g.textAlign = 'right'; g.font = `bold 38px ${BRAND.serif}`; g.fillText(euros(h.price), x + w - 24, y + 76); g.textAlign = 'left';
  });
}

function screens(g) {
    g.fillStyle = '#f4efe4';
    g.fillRect(0, 0, 512, 288);
    g.fillStyle = BRAND.green;
    g.fillRect(0, 0, 512, 30);
    drawEmblem(g, 20, 15, 22);
    drawWordmark(g, 104, 20, 9.5, BRAND.cream);
    g.fillStyle = BRAND.cream;
    g.font = '11px sans-serif';
    g.textAlign = 'right';
    g.fillText('Listings · Viewings · Keys', 500, 19);
    g.textAlign = 'left';
    LISTINGS.forEach((h, i) => {
      const x = 14 + i * 164;
      const sky = g.createLinearGradient(0, 44, 0, 150);
      for (const [k, c] of [['#8fb6c9', '#e8d6b2', '#5d7a4e'], ['#48639a', '#e3a57c', '#4b4f58'], ['#6ea5bd', '#cfe0e0', '#7a8c74']][i].entries()) sky.addColorStop(k / 2, c);
      g.fillStyle = sky;
      g.fillRect(x, 44, 154, 98);
      g.fillStyle = BRAND.ink;
      g.font = `bold 12px ${BRAND.serif}`;
      g.fillText(h.name, x, 160, 154);
      g.font = '11px sans-serif';
      g.fillStyle = '#6d6a5e';
      g.fillText(`${h.area} · ${h.m2} m²`, x, 176, 154);
      g.fillStyle = BRAND.green;
      g.font = 'bold 13px sans-serif';
      g.fillText(euros(h.price), x, 194);
    });
    g.font = '11px sans-serif';
    for (let r = 0; r < 4; r++) {
      g.fillStyle = r % 2 ? '#ece5d6' : '#e4dbc8';
      g.fillRect(14, 208 + r * 18, 482, 18);
      g.fillStyle = '#5b5a50';
      g.fillText(`${9 + r * 2}:30 Viewing · ${LISTINGS[(r + 1) % 3].name}`, 22, 221 + r * 18);
      g.fillStyle = ['#5f8f6a', '#c79a4b', '#5f8f6a', '#b7705a'][r];
      g.fillRect(470, 213 + r * 18, 16, 8);
    }
    const f = g.createRadialGradient(256, 420, 20, 256, 432, 300);
    f.addColorStop(0, '#1f5a50');
    f.addColorStop(1, BRAND.deep);
    g.fillStyle = f;
    g.fillRect(0, 288, 512, 288);
    drawEmblem(g, 256, 392, 118);
    g.textAlign = 'center';
    drawWordmark(g, 256, 500, 25, BRAND.cream);
    g.fillStyle = BRAND.brass;
    g.font = '15px sans-serif';
    g.fillText('Welcome · Benvinguts · Bienvenidos', 256, 532);
}

function prints(g) {
    g.fillStyle = '#f3ecdc'; g.fillRect(0, 0, 1536, 1024);
    const cell = (r, f, i = 0, cols = 1) => { r = [r[0], r[1] - PRINTS_Y, r[2], r[3]];
      g.save();
      g.beginPath();
      g.rect(r[0] + (i % cols) * r[2], r[1] + Math.floor(i / cols) * r[3], r[2], r[3]);
      g.clip();
      g.translate(r[0] + (i % cols) * r[2], r[1] + Math.floor(i / cols) * r[3]);
      f(r[2], r[3]);
      g.restore();
      g.globalAlpha = 1;
      g.textAlign = 'left';
    };
    cell(PRINT.map, (w, h) => oldMap(g, w, h));
    for (let i = 0; i < 4; i++) cell(PRINT.cover, (w, h) => cover(g, w, h, i), i, 2);
    cell(PRINT.brochure, (w, h) => {
      g.fillStyle = BRAND.green;
      g.fillRect(0, 0, w, h);
      drawEmblem(g, w / 2, h * 0.36, 110);
      g.textAlign = 'center';
      drawWordmark(g, w / 2, h * 0.68, 12, BRAND.cream);
      g.fillStyle = BRAND.brass;
      g.fillRect(w * 0.3, h * 0.76, w * 0.4, 1.5);
      g.font = '13px sans-serif';
      g.fillText('Three homes', w / 2, h * 0.84);
    });
    cell(PRINT.sheet, (w, h) => {
      g.fillStyle = '#fbf8f0';
      g.fillRect(0, 0, w, h);
      drawEmblem(g, 28, 28, 32);
      g.fillStyle = BRAND.ink;
      g.font = `15px ${BRAND.serif}`;
      g.fillText('Contract of sale', 50, 32, w - 60);
      g.fillStyle = '#8d8a80';
      const rnd = seeded(4);
      for (let y = 62; y < h - 60; y += 11) g.fillRect(18, y, (y % 5 ? w - 36 : (w - 36) * (0.4 + rnd() * 0.4)), 2.4);
      g.strokeStyle = '#2b3d74';
      g.lineWidth = 2;
      wander(g, seeded(9), w * 0.52, h - 34, 9, 0, 9, 4);
      g.stroke();
    });
    cell(PRINT.licence, (w, h) => {
      g.fillStyle = '#f7efdc';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = BRAND.brass;
      g.lineWidth = 3;
      g.strokeRect(12, 12, w - 24, h - 24);
      g.lineWidth = 1;
      g.strokeRect(18, 18, w - 36, h - 36);
      g.textAlign = 'center';
      g.fillStyle = BRAND.ink;
      g.font = `26px ${BRAND.serif}`;
      g.fillText('Registered estate agents', w / 2, 78, w - 60);
      g.font = `italic 16px ${BRAND.serif}`;
      g.fillText('Barcelona, 1926', w / 2, 108);
      drawEmblem(g, w / 2, 158, 62);
    });
    cell(PRINT.clock, (w) => {
      g.fillStyle = '#f7f1e2';
      g.fillRect(0, 0, w, w);
      g.translate(w / 2, w / 2);
      g.fillStyle = BRAND.ink;
      for (let i = 0; i < 60; i++) {
        g.save();
        g.rotate(i / 60 * TAU);
        g.fillRect(-(i % 5 ? 0.8 : 3), -w * 0.46, i % 5 ? 1.6 : 6, i % 5 ? 6 : 22);
        g.restore();
      }
      drawEmblem(g, 0, w * 0.2, 34);
    });
    cell(PRINT.mat, (w, h) => {
      g.fillStyle = '#2a2723';
      g.fillRect(0, 0, w, h);
      drawEmblem(g, w / 2, h * 0.5, 128, '#b08a4e', 1.1);
      const rnd = seeded(3);
      for (let i = 0; i < 6000; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,.25)' : 'rgba(150,132,104,.16)';
        g.fillRect(rnd() * w, rnd() * h, 1, 2.5);
      }
    });
    const zones = ['Pedralbes', 'Eixample', 'Sarrià', 'Gràcia', 'Tibidabo', 'Diagonal', 'Horta', 'Les Corts'];
    for (let i = 0; i < 8; i++) cell(PRINT.label, (w, h) => {
      g.fillStyle = '#f5ecd9';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = BRAND.green;
      g.strokeRect(3, 3, w - 6, h - 6);
      g.fillStyle = BRAND.ink;
      g.textAlign = 'center';
      g.font = `bold 13px ${BRAND.serif}`;
      g.fillText(zones[i], w / 2, 32, w - 10);
      g.font = '12px sans-serif';
      g.fillText(`${2018 + i}`, w / 2, 56);
    }, i, 8);
    cell(PRINT.card, (w, h) => {
      g.fillStyle = '#fbf6ea';
      g.fillRect(0, 0, w, h);
      drawEmblem(g, 26, 28, 30);
      drawWordmark(g, 73, 66, 8.5, BRAND.ink);
      g.fillStyle = '#8c8778';
      g.font = '9px sans-serif';
      g.fillText(ADDRESS, 14, 80);
    });
    for (let i = 0; i < 32; i++) cell(PRINT.tag, (w, h) => {
      g.fillStyle = '#fbf6ea';
      g.fillRect(0, 0, w, h);
      g.fillStyle = BRAND.ink;
      g.textAlign = 'center';
      g.font = 'bold 17px sans-serif';
      g.fillText(String(101 + i * 7).slice(-3), w / 2, 19, w - 4);
    }, i, 10);
    cell(PRINT.art, (w, h) => {
      // arches and a sun
      g.fillStyle = '#eee2ca';
      g.fillRect(0, 0, w, h);
      for (const [x, y, r, c] of [[70, 190, 62, '#b56a45'], [142, 190, 48, '#24584d'], [70, 190, 34, '#eee2ca'], [180, 46, 24, '#c79a4b']]) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x, y, r, Math.PI, y > 100 ? 0 : 3 * Math.PI);
        g.fill();
      }
    });
}

/** Four magazines: a city, the sea, a room, a garden. */
function cover(g, w, h, i) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  const [a, b, ink] = [['#e8b58a', '#f6e4c6', '#23312d'], ['#5e97a8', '#dfe9e0', '#fffaf0'], ['#d9cdb8', '#f1eadc', '#2d2620'], ['#7f9a72', '#e6e6c8', '#fffaf0']][i];
  sky.addColorStop(0, a);
  sky.addColorStop(1, b);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const rnd = seeded(40 + i);
  if (i === 0) for (let k = 0; k < 11; k++) {
    g.fillStyle = `hsl(${18 + rnd() * 16},${28 + rnd() * 20}%,${32 + rnd() * 26}%)`;
    const x = k * 25 - 8, y = h * (0.45 + rnd() * 0.22);
    g.fillRect(x, y, 24, h);
    g.fillStyle = 'rgba(255,232,180,.75)';
    for (let q = 0; q < 24; q++) if (rnd() > 0.45) g.fillRect(x + 4 + (q % 3) * 6, y + 8 + Math.floor(q / 3) * 15, 3, 7);
  } else if (i === 1) {
    g.fillStyle = '#2f6f86';
    g.fillRect(0, h * 0.56, w, h);
    g.fillStyle = '#e9d9b6';
    g.beginPath();
    g.ellipse(w * 0.2, h * 1.02, w * 0.95, h * 0.24, -0.15, 0, TAU);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(170, h * 0.6);
    g.lineTo(170, h * 0.4);
    g.lineTo(206, h * 0.6);
    g.fill();
  } else if (i === 2) {
    g.fillStyle = '#a4532f';
    g.fillRect(34, h * 0.62, 190, 58);
    g.fillRect(34, h * 0.53, 190, 34);
    g.fillStyle = '#23463d';
    g.beginPath();
    g.arc(204, h * 0.44, 30, 0, TAU);
    g.fill();
    g.fillStyle = '#c79a4b';
    g.fillRect(60, h * 0.3, 52, 38);
  } else for (let k = 0; k < 60; k++) {
    g.fillStyle = `hsl(${95 + rnd() * 40},${30 + rnd() * 20}%,${20 + rnd() * 26}%)`;
    g.beginPath();
    g.ellipse(rnd() * w, h * (0.5 + rnd() * 0.5), 9, 34, rnd() * 3, 0, TAU);
    g.fill();
  }
  g.textAlign = 'center';
  g.fillStyle = ink;
  g.font = `bold 58px ${BRAND.serif}`;
  g.fillText(['Barcelona', 'Costa', 'Casa', 'Jardins'][i], w / 2, 66, w - 24);
  g.font = '13px sans-serif';
  g.fillText(['Architecture of Barcelona', 'Homes by the sea', 'Interiors with character', 'Courtyards and terraces'][i], w / 2, 90, w - 24);
}

/** Barcelona and its Eixample in ink on brown paper. */
function oldMap(g, w, h) {
  const rnd = seeded(1859), ink = '#4c3a26';
  g.fillStyle = '#e8d5ac';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 120, f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, rnd() > 0.5 ? 'rgba(150,104,50,.07)' : 'rgba(255,244,214,.1)');
    f.addColorStop(1, 'rgba(200,160,100,0)');
    g.fillStyle = f;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.save();
  g.beginPath();
  g.rect(34, 34, w - 68, h - 68);
  g.clip();
  // the sea, with lines along the coast
  const coast = (d) => {
    g.beginPath();
    g.moveTo(330 - d * 0.5, h + 40);
    for (const [x, y] of [[372, 640], [446, 612], [486, 566], [560, 548], [610, 575], [664, 528], [760, 470], [880, 396], [1040, 300]]) g.lineTo(x + d * 0.42, y + d);
  };
  coast(0);
  g.lineTo(w + 60, h + 60);
  g.fillStyle = 'rgba(92,140,140,.34)';
  g.fill();
  for (let i = 0; i < 9; i++) {
    coast(i * i * 1.5 + i * 3);
    g.strokeStyle = `rgba(52,82,84,${0.75 - i * 0.075})`;
    g.lineWidth = i ? 0.9 : 2.2;
    g.stroke();
  }
  // the blocks of the Eixample, the Diagonal and Passeig de Gràcia left open
  g.save();
  g.translate(500, 300);
  g.rotate(-0.42);
  const s = 25, gap = 5.4;
  for (let i = -14; i <= 17; i++) for (let j = -8; j <= 5; j++) {
    const x = i * s, y = j * s, diag = Math.abs(y - (x * 0.42 - 34)) < 15, old = x > -86 && x < 84 && y > 62;
    // not in the sea, on Montjuïc or in the old town
    const px = 500 + Math.cos(-0.42) * x - Math.sin(-0.42) * y, py = 300 + Math.sin(-0.42) * x + Math.cos(-0.42) * y;
    if (diag || old || i === 1 || (j === -3 && i < 4) || py > 610 - px * 0.32 + (px > 560 ? 70 : 0) || (px < 330 && py > 400)) continue;
    const q = (s - gap) / 2, k = 4.2;
    g.beginPath();
    for (const [a, b] of [[-q + k, -q], [q - k, -q], [q, -q + k], [q, q - k], [q - k, q], [-q + k, q], [-q, q - k], [-q, -q + k]]) g.lineTo(x + a, y + b);
    g.closePath();
    const park = rnd() < 0.05;
    g.fillStyle = park ? 'rgba(96,122,70,.6)' : `rgba(${170 + rnd() * 24},${92 + rnd() * 20},62,${0.34 + rnd() * 0.2})`;
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = 0.9;
    g.stroke();
    if (!park) {
      g.fillStyle = 'rgba(236,216,174,.85)';
      g.fillRect(x - q * 0.42, y - q * 0.42, q * 0.84, q * 0.84);
    }
  }
  g.restore();
  // the old town inside its wall
  g.save();
  g.translate(486, 478);
  g.beginPath();
  for (const [x, y] of [[-72, -56], [4, -88], [92, -66], [118, 6], [70, 62], [-6, 78], [-78, 30]]) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = 'rgba(188,98,60,.5)';
  g.fill();
  g.strokeStyle = ink;
  g.lineWidth = 3;
  g.stroke();
  g.clip();
  g.strokeStyle = '#ecd9b0';
  for (let i = 0; i < 46; i++) {
    g.lineWidth = 1 + rnd() * 1.8;
    wander(g, rnd, -90 + rnd() * 200, -100 + rnd() * 50, (rnd() - 0.4) * 22, 9 + rnd() * 9, 12, 0.7);
    g.stroke();
  }
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(-6, -90);
  g.lineTo(-30, 90);
  g.stroke();
  g.restore();
  // Montjuïc and Collserola
  const hill = (x, y, rx, ry, n) => {
    g.strokeStyle = 'rgba(76,58,38,.55)';
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rnd() * 0.08, k = 0.32 + rnd() * 0.2;
      g.lineWidth = 0.7 + rnd();
      g.beginPath();
      g.moveTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k);
      g.lineTo(x + Math.cos(a) * rx * (0.8 + rnd() * 0.2), y + Math.sin(a) * ry * (0.8 + rnd() * 0.2));
      g.stroke();
    }
    g.fillStyle = 'rgba(122,132,72,.28)';
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, TAU);
    g.fill();
  };
  hill(262, 548, 106, 74, 150);
  for (const [x, y, r] of [[120, 92, 92], [262, 62, 74], [402, 66, 82], [560, 48, 70], [700, 74, 66]]) hill(x, y, r, r * 0.52, 80);
  // roads and the railway
  g.strokeStyle = 'rgba(76,58,38,.7)';
  g.lineWidth = 1.4;
  for (const [x, y, dx, dy] of [[330, 390, -16, -22], [650, 200, 24, -13], [250, 330, -24, 6], [820, 330, 22, -14]]) {
    wander(g, rnd, x, y, dx, dy, 13, 0.6);
    g.stroke();
  }
  g.restore();
  const word = (s, x, y, size, a = 0, spacing = 0, style = '') => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.font = `${style} ${size}px ${BRAND.serif}`;
    g.letterSpacing = `${spacing}px`;
    g.textAlign = 'center';
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(232,213,172,.75)';
    g.strokeText(s, 0, 0);
    g.fillStyle = ink;
    g.fillText(s, 0, 0);
    g.restore();
  };
  word('Eixample', 520, 296, 34, -0.42, 9, 'italic');
  word('Gràcia', 452, 158, 20, 0, 2, 'italic');
  word('Pedralbes', 150, 178, 18, 0, 2, 'italic');
  word('Montjuïc', 262, 552, 19, 0, 2, 'italic');
  word('MAR MEDITERRÀNIA', 800, 560, 25, -0.52, 8);
  word('Sant Martí', 748, 262, 19, -0.3, 2, 'italic');
  // the compass
  g.save();
  g.translate(906, 138);
  g.strokeStyle = g.fillStyle = ink;
  g.lineWidth = 1.2;
  for (const r of [30, 35]) {
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const r = i % 4 === 0 ? 54 : i % 2 ? 26 : 40;
    g.save();
    g.rotate(i / 16 * TAU);
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(5, 0);
    g.lineTo(0, 0);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(-5, 0);
    g.lineTo(0, 0);
    g.closePath();
    g.stroke();
    g.restore();
  }
  g.restore();
  // the title
  g.fillStyle = '#f1e2bd';
  g.strokeStyle = ink;
  g.lineWidth = 2;
  g.fillRect(660, 590, 296, 74);
  g.strokeRect(660, 590, 296, 74);
  g.strokeRect(666, 596, 284, 62);
  word('Plan of Barcelona', 808, 627, 26);
  word('and its Eixample · 1859', 808, 648, 15, 0, 1, 'italic');
  g.strokeStyle = ink;
  g.lineWidth = 4;
  g.strokeRect(22, 22, w - 44, h - 44);
  g.lineWidth = 1.2;
  g.strokeRect(31, 31, w - 62, h - 62);
}

/** A wool rug with the flower of Barcelona's paving stones. */
function rug(g) {
  const W = 1024, H = 1024, rnd = seeded(1906);
    g.fillStyle = '#e6dac2';
    g.fillRect(0, 0, W, H);
    const n = 8, m = 96, c = (W - m * 2) / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = m + (i + 0.5) * c, y = m + (j + 0.5) * c;
      g.save();
      g.translate(x, y);
      g.strokeStyle = 'rgba(151,124,84,.45)';
      g.lineWidth = 3;
      g.strokeRect(-c / 2, -c / 2, c, c);
      // four petals and the middle
      g.fillStyle = (i + j) % 2 ? 'rgba(30,80,68,.85)' : 'rgba(178,98,58,.8)';
      for (let k = 0; k < 4; k++) {
        g.rotate(Math.PI / 2);
        g.beginPath();
        g.ellipse(c * 0.225, 0, c * 0.17, c * 0.125, 0, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#efe5d1';
      g.beginPath();
      g.arc(0, 0, c * 0.1, 0, TAU);
      g.fill();
      g.strokeStyle = 'rgba(230,218,194,.8)';
      g.lineWidth = 3;
      for (let k = 0; k < 4; k++) {
        g.rotate(Math.PI / 2);
        g.beginPath();
        g.arc(c * 0.23, 0, c * 0.065, 0, TAU);
        g.stroke();
      }
      g.restore();
    }
    g.strokeStyle = BRAND.green;
    g.lineWidth = 26;
    g.strokeRect(40, 40, W - 80, H - 80);
    g.strokeStyle = '#b98a4a';
    g.lineWidth = 5;
    g.strokeRect(66, 66, W - 132, H - 132);
    // wool
    for (let i = 0; i < 42000; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,250,236,.2)' : 'rgba(66,48,30,.15)';
      g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 2 + rnd() * 4);
    }
}

/** Green lacquer in five boards, with the light and the shadow that the brass letters throw on it. */
function brandWall(g) {
  const W = 480, H = 384, rnd = seeded(12); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = BRAND.green; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.05})`; g.fillRect(i * W / 5, 0, W / 5, H); if (i) { g.fillStyle = 'rgba(3,16,14,.7)'; g.fillRect(i * W / 5 - 1, 0, 1.5, H); } }
  for (let i = 0; i < 700; i++) {
    g.strokeStyle = rnd() > 0.5 ? 'rgba(120,190,170,.05)' : 'rgba(0,14,12,.09)'; g.lineWidth = 0.4 + rnd() * 1.6; const x = rnd() * W, y = rnd() * H, l = 30 + rnd() * 130;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (rnd() - 0.5) * 6, y + l / 2, x + (rnd() - 0.5) * 4, y + l); g.stroke();
  }
  const k = W / 4.8, at = m => (3.86 - m) * k, [ex, ey, es] = SIGNS.emblem, [nx, ny, cap] = SIGNS.name;
  const halo = (blur, color, weight, dx = 0, dy = 0) => blurred(g, blur, color, () => { drawEmblem(g, W / 2 + ex * k + dx, at(ey) + dy, es * k, '#000', weight); drawWordmark(g, W / 2 + nx * k + dx, at(ny) + cap * k / 2 + dy, cap * k, '#000'); });
  halo(24, 'rgba(255,200,130,.5)', 3); halo(9, 'rgba(255,212,150,.45)', 2); halo(5, 'rgba(1,10,8,.8)', 1.6, 1.5, 4);
}

// ---- the front: six cards for the windows and what is printed on cloth, plates and glass
const FRONT = [2048, 1600], CARD = [512, 590];
export const ART = { banner: [1540, 0, 430, 640], plate: [1540, 650, 300, 420], back: [1040, 1186, 270, 312], left: [0, 1186, 640, 50], right: [0, 1242, 640, 50], door: [660, 1186, 350, 380], white: [1540, 1200, 40, 40], card: (col, row) => [col * CARD[0], row * CARD[1], ...CARD] };
export const onFront = ([x, y, w, h]) => [x / FRONT[0], y / FRONT[1], w / FRONT[0], h / FRONT[1]];
const VERD = '#1c4430'; // the green of the brand, a little warmer: the sky turns it blue

export const front = (pictures, sold) => canvas(...FRONT, g => {
  const { cream, brass, serif } = BRAND, into = ([x, y, w, h], draw) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.textAlign = 'center'; draw(w, h); g.restore(); }, fill = (color, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); };
  into(ART.white, (w, h) => fill('#ffffff', w, h));
  into(ART.banner, (w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#255a40'); bg.addColorStop(1, VERD); fill(bg, w, h);
    g.strokeStyle = brass; g.lineWidth = 3; g.beginPath(); g.moveTo(26, h - 26); g.lineTo(26, w / 2); g.arc(w / 2, w / 2, w / 2 - 26, Math.PI, 0); g.lineTo(w - 26, h - 26); g.closePath(); g.stroke();
    drawEmblem(g, w / 2, 236, 300, cream, 1); drawWordmark(g, w / 2, 452, 22, cream); g.fillStyle = brass; g.fillRect(w / 2 - 44, 482, 88, 3); g.font = `bold 21px ${serif}`; g.fillText('ESTATE AGENTS', w / 2, 526); g.fillText('PEDRALBES', w / 2, 562);
  });
  into(ART.plate, (w, h) => {
    fill(VERD, w, h); g.strokeStyle = brass; g.lineWidth = 2.5; g.strokeRect(11, 11, w - 22, h - 22); drawEmblem(g, w / 2, 68, 92, brass, 1.2); drawWordmark(g, w / 2, 144, 15, cream); g.fillStyle = cream;
    [['21px', 'Monday to Saturday', 194], ['bold 24px', '9.30 – 20.30 h', 227], ['21px', 'Sunday', 273], ['italic 21px', 'Viewings by appointment', 306]].forEach(([font, line, y]) => { g.font = `${font} ${serif}`; g.fillText(line, w / 2, y, w - 44); });
    g.fillStyle = brass; g.fillRect(w / 2 - 60, 330, 120, 2); g.font = `bold 29px ${serif}`; g.fillText(ADDRESS, w / 2, 374);
  });
  into(ART.back, (w, h) => { fill('#143423', w, h); g.strokeStyle = brass; g.lineWidth = 1.5; g.strokeRect(12, 12, w - 24, h - 24); drawEmblem(g, w / 2, h / 2 - 12, 150, brass, 0.9); drawWordmark(g, w / 2, h - 56, 13, cream); });
  for (const [r, text] of [[ART.left, 'ESTATE AGENTS'], [ART.right, 'PEDRALBES']]) into(r, (w, h) => { g.fillStyle = cream; g.font = `bold 38px ${serif}`; g.letterSpacing = '12px'; g.fillText(text, w / 2 + 6, h / 2 + 14); g.letterSpacing = '0px'; });
  into(ART.door, w => { drawEmblem(g, w / 2, 118, 210, cream, 0.95); drawWordmark(g, w / 2, 262, 20, cream); g.fillStyle = cream; g.font = `24px ${serif}`; g.fillText('Mon–Sat · 9.30 – 20.30', w / 2, 306, w - 20); g.fillText(ADDRESS, w / 2, 342); });
  for (let row = 0; row < 2; row++) LISTINGS.forEach((h, i) => into(ART.card(i, row), (w, tall) => card(g, w, tall, h, pictures, photoOf(i, row), sold.includes(h.id))));
});
/** One card of the window. Sold homes lose their price and get a ribbon. */
function card(g, w, h, home, pictures, photo, sold) {
  const { brass, ink, green, serif } = BRAND, tall = w * 9 / 16; g.fillStyle = '#fbf5e8'; g.fillRect(0, 0, w, h);
  g.drawImage(pictures, ...photo, 0, 0, w, tall); g.fillStyle = brass; g.fillRect(0, tall, w, 5);
  g.textAlign = 'left'; g.fillStyle = ink; let px = 46; do g.font = `bold ${px--}px ${serif}`; while (g.measureText(home.name).width > w - 58 && px > 22); g.fillText(home.name, 29, tall + 57);
  g.fillStyle = '#7d5a1e'; g.font = `italic 27px ${serif}`; g.fillText(home.street, 29, tall + 94, w - 58); g.fillStyle = '#d8c9a8'; g.fillRect(29, tall + 115, w - 58, 2);
  g.fillStyle = '#2f3d37'; g.font = `27px ${serif}`; g.fillText(`${rooms(home)} · ${home.m2} m²`, 29, tall + 153, w - 58); g.fillText(home.features.slice(0, 2).join(' · '), 29, tall + 188, w - 58);
  g.fillStyle = sold ? '#a2937a' : green; g.font = `bold 57px ${serif}`; g.fillText(sold ? 'Sold' : euros(home.price), 29, h - 30); drawEmblem(g, w - 58, h - 46, 64, brass, 1.4);
  if (sold) { g.translate(w - 92, 92); g.rotate(Math.PI / 4); g.fillStyle = brass; g.fillRect(-214, -27, 428, 54); g.fillStyle = BRAND.deep; g.textAlign = 'center'; g.font = `bold 33px ${serif}`; g.fillText('SOLD', 0, 12); }
}

// ---- light that is added to the walls and the steps after dark
const GLOW = [1024, 512];
const LIT = { halo: [0, 0, 1024, 96], cone: [2, 98, 160, 340], pool: [170, 98, 220, 220], window: [400, 98, 512, 200], spill: [400, 304, 512, 200], step: [440, 314, 432, 50] };
export const lit = k => { const [x, y, w, h] = LIT[k]; return [x / GLOW[0], y / GLOW[1], w / GLOW[0], h / GLOW[1]]; };
export const lights = () => canvas(...GLOW, g => {
  g.fillStyle = '#000'; g.fillRect(0, 0, ...GLOW);
  // f(x, y) from -1 to 1, painted small and stretched
  const blob = ([x, y, w, h], f) => {
    const c = canvas(64, 96, q => { const img = q.createImageData(64, 96); for (let j = 0; j < 96; j++) for (let i = 0; i < 64; i++) { const k = Math.max(0, Math.min(1, f((i + 0.5) / 32 - 1, (j + 0.5) / 48 - 1))); img.data.set([255 * k, 205 * k ** 1.1, 140 * k ** 1.3, 255], (j * 64 + i) * 4); } q.putImageData(img, 0, 0); });
    g.drawImage(c, x, y, w, h);
  }, edge = x => Math.max(0, 1 - Math.abs(x) ** 6);
  blob(LIT.cone, (x, y) => { const d = Math.max(0, Math.abs(y) - 0.17); return Math.exp(-((x / (0.13 + d * 0.82)) ** 2) * 1.7) * edge(y) * edge(x) * (Math.abs(y) < 0.17 ? 0.25 : 0.95 / (1 + (d * 3.1) ** 2)); });
  blob(LIT.pool, (x, y) => Math.max(0, 1 - Math.hypot(x, y)) ** 1.7 * 0.9);
  blob(LIT.window, (x, y) => Math.min(1, 0.35 + Math.abs(Math.sin((x + 1) * 1.5 * Math.PI)) * 1.4) * edge(x) * (1 - (y + 1) / 2) ** 1.25 * 0.8);
  blob(LIT.spill, (x, y) => edge(x) ** 2 * (0.5 + 0.5 * Math.cos(Math.min(1, Math.abs(y + 0.72) / (y < -0.72 ? 0.28 : 1.72)) * Math.PI)) * 0.3);
  const [x, y, w, h] = LIT.halo, k = w / (PANEL.half * 2), at = m => y + h - (m - PANEL.y0) * k; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (const [blur, color] of [[40, '#c98a3a'], [22, '#e89c48'], [9, '#ffd08a']]) blurred(g, blur, color, () => { drawWordmark(g, x + w / 2 + TITLE.nameU * k, at(TITLE.base), TITLE.cap * k, '#fff'); drawEmblem(g, x + w / 2 + TITLE.emblemU * k, at(TITLE.emblemY), TITLE.mark * k, '#fff', 1.4); });
  g.restore();
});
/** A soft dark spot with square sides, for what stands on the floor. */
export const shadow = () => canvas(64, 64, g => {
  const px = g.createImageData(64, 64), f = v => { const k = Math.min(1, Math.max(0, (1 - v) / 0.55)); return k * k * (3 - 2 * k); };
  for (let i = 0; i < 4096; i++) px.data.set([26, 15, 7, 255 * f(Math.abs((i % 64) / 31.5 - 1)) * f(Math.abs(Math.floor(i / 64) / 31.5 - 1))], i * 4); g.putImageData(px, 0, 0);
});
