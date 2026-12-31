// What is painted in Casa dels Tarongers, all of it on canvases: clay and oak floors, wood, weave, and one large sheet with the tiles, the rugs and cloths, and the pictures on the walls.
import { seeded } from './pile.js';

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; };
/** The large sheet: tiles at the upper left, cloths beside them, pictures below. */
const SHEET = 2048;
export const sheet = () => canvas(SHEET, SHEET, g => { tiles(g); cloths(g); pictures(g); });
/** Woven cloth in light grey, 25 cm: each piece brings its own colour. */
export function weave() {
  const S = 256, rnd = seeded(5), n = 32, c = S / n;
  return canvas(S, S, g => {
    g.fillStyle = '#b9b9b9'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const over = (i + j) % 2 === 0, l = 196 + rnd() * 50, x = i * c, y = j * c, f = over ? g.createLinearGradient(x, y, x, y + c) : g.createLinearGradient(x, y, x + c, y);
      f.addColorStop(0, 'rgb(150,150,150)'); f.addColorStop(0.5, `rgb(${l},${l},${l})`); f.addColorStop(1, 'rgb(150,150,150)'); g.fillStyle = f;
      g.fillRect(over ? x - 1 : x + 0.5, over ? y + 0.5 : y - 1, over ? c + 2 : c - 1, over ? c - 1 : c + 2);
    }
  });
}
const TAU = Math.PI * 2;
/** What leaves the sheet on one side comes back on the other. */
function wrapped(g, size, f) {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
    g.save();
    g.translate(dx, dy);
    f();
    g.restore();
  }
}
/** Nearly neutral wood, its grain upright (1 m): each piece brings its own colour. */
export function grain() {
  const rnd = seeded(41), S = 512;
  return canvas(S, S, (g) => {
    g.fillStyle = '#c4b8a8';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 170; i++) {
      const x = rnd() * S, amp = 2 + rnd() * 9, ph = rnd() * TAU, n = 1 + Math.floor(rnd() * 2);
      g.strokeStyle = rnd() > 0.45 ? `rgba(96,72,50,${0.05 + rnd() * 0.17})` : `rgba(240,226,204,${0.05 + rnd() * 0.16})`;
      g.lineWidth = 0.7 + rnd() ** 3 * 11;
      wrapped(g, S, () => {
        g.beginPath();
        for (let y = 0; y <= S; y += 16) g.lineTo(x + amp * Math.sin((y / S) * TAU * n + ph), y);
        g.stroke();
      });
    }
    for (let k = 0; k < 3; k++) {
      const x = 60 + rnd() * 400, y = 60 + rnd() * 400;
      for (let r = 9; r > 1; r -= 1.6) {
        g.strokeStyle = `rgba(82,54,32,${0.3 - r * 0.022})`;
        g.lineWidth = 1.2;
        g.beginPath();
        g.ellipse(x, y, r * 0.75, r * 1.9, 0.1, 0, TAU);
        g.stroke();
      }
    }
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = rnd() > 0.4 ? 'rgba(74,50,32,.14)' : 'rgba(255,246,228,.12)';
      g.fillRect(rnd() * S, rnd() * S, 1, 6 + rnd() * 34);
    }
  });
}
/** Waxed clay tiles of 30 cm (2.4 m a copy). */
export function terracotta() {
  const S = 1024, c = S / 8, rnd = seeded(1908);
  return canvas(S, S, (g) => {
    g.fillStyle = '#a98a6c';
    g.fillRect(0, 0, S, S);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const x = i * c, y = j * c, h = 17 + rnd() * 9, s = 40 + rnd() * 12, l = 46 + rnd() * 11;
      g.save();
      g.beginPath();
      g.roundRect(x + 2.4, y + 2.4, c - 4.8, c - 4.8, 5);
      g.clip();
      g.fillStyle = `hsl(${h},${s}%,${l}%)`;
      g.fillRect(x, y, c, c);
      for (let n = 0; n < 9; n++) {
        const cx = x + rnd() * c, cy = y + rnd() * c, r = 18 + rnd() * 62, f = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        f.addColorStop(0, rnd() > 0.5 ? `rgba(255,206,158,${0.08 + rnd() * 0.13})` : `rgba(106,46,22,${0.06 + rnd() * 0.12})`);
        f.addColorStop(1, 'rgba(180,110,70,0)');
        g.fillStyle = f;
        g.fillRect(x, y, c, c);
      }
      g.strokeStyle = 'rgba(86,40,22,.28)';
      g.lineWidth = 5;
      g.strokeRect(x + 2, y + 2, c - 4, c - 4);
      for (let n = 0; n < 70; n++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(80,36,18,.16)' : 'rgba(255,220,184,.16)';
        g.fillRect(x + rnd() * c, y + rnd() * c, 1 + rnd() * 2.4, 1 + rnd() * 1.6);
      }
      g.restore();
    }
  });
}
const PLANKS = 12;
function planks(S, each) {
  const h = S / PLANKS;
  for (let r = 0; r < PLANKS; r++) {
    const cut = ((r * 397) % 1000) / 1000 * S, half = S / 2 + ((r * 7) % 5) * 12;
    for (const [k, x, next] of [[0, cut - S, cut - S + half], [1, cut - S + half, cut], [0, cut, cut + half], [1, cut + half, cut + S]]) each(x, r * h, next - x, h, r * 2 + k);
  }
}
/** Oak boards of 20 cm along x (2.4 m a copy). */
export function oak() {
  const S = 1024;
  return canvas(S, S, (g) => {
    g.fillStyle = '#4b3524';
    g.fillRect(0, 0, S, S);
    planks(S, (x, y, w, h, id) => {
      const rnd = seeded(id * 131 + 29);
      g.save();
      g.beginPath();
      g.rect(x + 1, y + 1, w - 2, h - 2);
      g.clip();
      g.fillStyle = `hsl(${29 + rnd() * 5},${26 + rnd() * 9}%,${52 + rnd() * 10}%)`;
      g.fillRect(x, y, w, h);
      for (let i = 0; i < 26; i++) {
        const yy = y + rnd() * h, bow = (rnd() - 0.5) * 16;
        g.strokeStyle = rnd() > 0.35 ? `rgba(96,58,28,${0.06 + rnd() * 0.15})` : `rgba(255,232,192,${0.06 + rnd() * 0.12})`;
        g.lineWidth = 0.7 + rnd() ** 2 * 5;
        g.beginPath();
        g.moveTo(x, yy);
        g.bezierCurveTo(x + w * 0.3, yy + bow, x + w * 0.65, yy - bow * 0.6, x + w, yy + (rnd() - 0.5) * 7);
        g.stroke();
      }
      if (rnd() > 0.55) {
        const kx = x + (0.2 + rnd() * 0.6) * w, ky = y + (0.3 + rnd() * 0.4) * h;
        for (let r = 8; r > 1; r -= 1.5) {
          g.strokeStyle = `rgba(74,40,18,${0.34 - r * 0.028})`;
          g.lineWidth = 1.3;
          g.beginPath();
          g.ellipse(kx, ky, r * 2.2, r * 0.8, 0, 0, TAU);
          g.stroke();
        }
      }
      for (let i = 0; i < 240; i++) {
        g.fillStyle = 'rgba(80,46,20,.12)';
        g.fillRect(x + rnd() * w, y + rnd() * h, 8 + rnd() * 34, 1);
      }
      g.restore();
    });
  });
}
export const TILE = {
  flower: 0, star: 1, border: 2, corner: 3, cream: 4, diagonal: 5, glazed: 6, white: 7, boat: 8, fish: 9, bird: 10, lemon: 11, octagon: 12, wave: 13, sprig: 14, sage: 15,
};
/** Which part of the sheet a tile is. */
export const tileCell = i => [(i % 4) / 8 + 0.0005, Math.floor(i / 4) / 8 + 0.0005, 0.124, 0.124];
const BLUE = '#2f5f86', OCHRE = '#c98d3a', RED = '#a8502f', SAGE = '#6f8f78', CREAM = '#efe6d2', DEEP = '#274b52';
function tiles(g) {
  const S = 256, rnd = seeded(77);
  const petals = (n, from, long, wide, color, turn = 0) => {
    g.fillStyle = color;
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate(turn + (i / n) * TAU);
      g.beginPath();
      g.moveTo(from, 0);
      g.quadraticCurveTo(from + long * 0.45, wide, from + long, 0);
      g.quadraticCurveTo(from + long * 0.45, -wide, from, 0);
      g.fill();
      g.restore();
    }
  };
  const disc = (r, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
  };
  const corners = (f) => {
    for (let i = 0; i < 4; i++) {
      g.save();
      g.rotate(i * TAU / 4);
      g.translate(128, 128);
      f();
      g.restore();
    }
  };
  const base = (color) => {
    g.fillStyle = color;
    g.fillRect(-128, -128, 256, 256);
  };
  const glaze = () => {
    const f = g.createLinearGradient(-128, -128, 128, 128);
    f.addColorStop(0, '#fbf8ef');
    f.addColorStop(0.5, '#f1ecdf');
    f.addColorStop(1, '#f8f4e9');
    g.fillStyle = f;
    g.fillRect(-128, -128, 256, 256);
  };
  const line = (color, w, f) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    f();
    g.stroke();
  };
  const spandrel = () => corners(() => {
    g.fillStyle = BLUE;
    for (const [r, a] of [[30, 0], [16, -26], [16, 26]]) {
      g.beginPath();
      g.arc(-6 - Math.abs(a) * 0.2, -6 - Math.abs(a) * 0.2, r, 0, TAU);
      g.fill();
    }
    disc(9, '#f3efe3');
  });
  const draw = [
    () => { base(CREAM); corners(() => { disc(74, SAGE); disc(56, CREAM); disc(30, OCHRE); }); petals(8, 18, 88, 30, BLUE); petals(8, 26, 60, 14, '#8fb0b6'); disc(24, OCHRE); disc(11, CREAM); },
    () => { base(DEEP); g.save(); g.rotate(TAU / 8); g.fillStyle = CREAM; g.fillRect(-86, -86, 172, 172); g.restore(); g.fillStyle = RED; g.fillRect(-58, -58, 116, 116); petals(4, 0, 54, 26, CREAM, TAU / 8); petals(4, 0, 50, 16, OCHRE); },
    () => { base(CREAM); g.fillStyle = DEEP; g.fillRect(-128, -128, 256, 40); g.fillRect(-128, 88, 256, 40); g.fillStyle = OCHRE; g.fillRect(-128, -82, 256, 8); g.fillRect(-128, 74, 256, 8); line(RED, 13, () => { for (let x = -128; x <= 128; x += 4) g.lineTo(x, 36 * Math.sin((x / 128) * Math.PI)); }); for (const x of [-64, 64]) { g.save(); g.translate(x, x < 0 ? 26 : -26); petals(6, 5, 24, 9, BLUE); disc(6, OCHRE); g.restore(); } },
    () => { base(CREAM); g.fillStyle = DEEP; g.fillRect(-128, -128, 256, 40); g.fillRect(-128, -128, 40, 256); g.fillRect(88, 88, 40, 40); g.fillStyle = OCHRE; g.fillRect(-82, -82, 210, 8); g.fillRect(-82, -82, 8, 210); petals(8, 12, 56, 18, RED); petals(4, 12, 40, 10, BLUE); disc(16, OCHRE); },
    () => base('#e4d8bf'),
    () => { glaze(); g.fillStyle = '#2f7a55'; g.beginPath(); g.moveTo(-128, -128); g.lineTo(128, 128); g.lineTo(-128, 128); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(-128, 40, 256, 88); },
    () => { glaze(); corners(() => { disc(60, BLUE); disc(48, '#f6f2e7'); disc(26, '#7ea3bb'); }); petals(4, 10, 74, 26, BLUE, TAU / 8); petals(4, 10, 84, 18, OCHRE); disc(18, BLUE); disc(8, '#f6f2e7'); },
    glaze,
    () => { glaze(); spandrel(); g.fillStyle = '#7d4b2a'; g.beginPath(); g.moveTo(-58, 26); g.lineTo(58, 26); g.lineTo(38, 52); g.lineTo(-40, 52); g.fill(); line(BLUE, 5, () => { g.moveTo(0, 26); g.lineTo(0, -66); }); g.fillStyle = OCHRE; g.beginPath(); g.moveTo(6, -62); g.lineTo(54, 14); g.lineTo(6, 14); g.fill(); g.fillStyle = '#8fb0c2'; g.beginPath(); g.moveTo(-6, -50); g.lineTo(-42, 14); g.lineTo(-6, 14); g.fill(); line(BLUE, 5, () => { g.moveTo(-76, 64); g.quadraticCurveTo(-50, 52, -26, 64); g.quadraticCurveTo(0, 76, 26, 64); g.quadraticCurveTo(50, 52, 76, 64); }); },
    () => { glaze(); spandrel(); g.fillStyle = BLUE; g.beginPath(); g.ellipse(-8, 0, 58, 26, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(40, 0); g.lineTo(82, -28); g.lineTo(82, 28); g.fill(); g.fillStyle = OCHRE; for (const x of [-20, 4, 26]) { g.beginPath(); g.arc(x, 0, 14, -1.1, 1.1); g.lineTo(x, 0); g.fill(); } g.save(); g.translate(-44, -6); disc(6, '#fff'); g.restore(); },
    () => { glaze(); spandrel(); g.fillStyle = OCHRE; g.beginPath(); g.ellipse(0, 6, 40, 24, -0.25, 0, TAU); g.fill(); g.save(); g.translate(34, -20); disc(17, OCHRE); g.translate(4, -3); disc(3.5, '#22312f'); g.restore(); g.fillStyle = '#2f7a55'; g.beginPath(); g.ellipse(-10, 2, 28, 12, 0.35, 0, TAU); g.fill(); line(RED, 5, () => { g.moveTo(50, -20); g.lineTo(66, -16); }); line(BLUE, 5, () => { g.moveTo(-36, 16); g.lineTo(-74, 30); g.moveTo(2, 30); g.lineTo(0, 54); g.moveTo(14, 28); g.lineTo(16, 54); g.moveTo(-40, 56); g.lineTo(54, 56); }); },
    () => { glaze(); spandrel(); g.fillStyle = '#e7bb2f'; g.beginPath(); g.ellipse(0, 10, 44, 34, -0.5, 0, TAU); g.fill(); g.beginPath(); g.ellipse(37, -14, 12, 8, -0.6, 0, TAU); g.fill(); g.fillStyle = '#2f7a55'; for (const a of [-0.7, 0.2]) { g.beginPath(); g.ellipse(-38, -34, 32, 13, a, 0, TAU); g.fill(); } },
    () => { base('#f2ecde'); corners(() => { g.save(); g.rotate(TAU / 8); g.fillStyle = DEEP; g.fillRect(-46, -46, 92, 92); g.restore(); }); line('#b9c7bd', 7, () => { for (let i = 0; i <= 8; i++) g.lineTo(100 * Math.cos((i + 0.5) * TAU / 8), 100 * Math.sin((i + 0.5) * TAU / 8)); }); petals(4, 0, 42, 14, SAGE, TAU / 8); disc(9, OCHRE); },
    () => { glaze(); g.fillStyle = BLUE; g.fillRect(-128, -128, 256, 22); g.fillRect(-128, 106, 256, 22); line('#3f7f92', 15, () => { for (let x = -132; x <= 132; x += 4) g.lineTo(x, 44 * Math.sin((x / 64) * Math.PI)); }); },
    () => { glaze(); line('#2f7a55', 6, () => { g.moveTo(-6, 74); g.quadraticCurveTo(10, 10, 0, -72); }); g.fillStyle = '#4f8a5c'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse((i % 2 ? 1 : -1) * 28, 50 - i * 21, 25, 9, (i % 2 ? -0.6 : 0.6), 0, TAU); g.fill(); } g.save(); g.translate(0, -72); petals(5, 2, 22, 10, '#fff'); disc(6, OCHRE); g.restore(); },
    () => base('#8ea58d'),
  ];
  draw.forEach((f, i) => {
    g.save();
    g.beginPath();
    g.rect((i % 4) * S, Math.floor(i / 4) * S, S, S);
    g.clip();
    g.translate((i % 4) * S + 128, Math.floor(i / 4) * S + 128);
    f();
    for (let k = 0; k < 160; k++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(90,70,48,.05)' : 'rgba(255,255,255,.07)';
      g.beginPath();
      g.arc(-128 + rnd() * 256, -128 + rnd() * 256, 2 + rnd() * 14, 0, TAU);
      g.fill();
    }
    g.strokeStyle = i < 5 || i === 12 || i === 15 ? 'rgba(116,98,74,.75)' : 'rgba(158,150,134,.9)';
    g.lineWidth = 6;
    g.strokeRect(-128, -128, 256, 256);
    g.restore();
  });
}
const cloth = (x, y, w, h) => [(1024 + x) / SHEET, y / SHEET, w / SHEET, h / SHEET];
export const CLOTH = {
  kilim: cloth(0, 0, 640, 480), bedside: cloth(640, 0, 384, 480), jute: cloth(0, 480, 512, 288),
  spread: cloth(512, 480, 512, 288), ikat: cloth(0, 768, 256, 256), stripe: cloth(256, 768, 256, 256), leaves: cloth(512, 768, 256, 256), suzani: cloth(768, 768, 256, 256),
};
function cloths(g) {
  const S = SHEET, rnd = seeded(303);
  const cell = (r, f) => {
    g.save();
    g.beginPath();
    g.rect(r[0] * S, r[1] * S, r[2] * S, r[3] * S);
    g.clip();
    g.translate(r[0] * S, r[1] * S);
    f(r[2] * S, r[3] * S);
    for (let i = 0; i < r[2] * r[3] * 248000; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,248,230,.13)' : 'rgba(58,40,26,.12)';
      g.fillRect(rnd() * r[2] * S, rnd() * r[3] * S, 2 + rnd() * 5, 1);
    }
    g.restore();
  };
  const lozenge = (x, y, a, b, c) => {
    g.fillStyle = c;
    const n = 6;
    for (let i = -n; i <= n; i++) {
      const w = a * (1 - Math.abs(i) / (n + 1));
      g.fillRect(x - w, y + (i - 0.5) * b / n, w * 2, b / n + 0.6);
    }
  };
  cell(CLOTH.kilim, (w, h) => {
    g.fillStyle = '#e9dcc0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2f5b57';
    g.fillRect(0, 0, w, 34);
    g.fillRect(0, h - 34, w, 34);
    g.fillRect(0, 0, 34, h);
    g.fillRect(w - 34, 0, 34, h);
    for (let x = 17; x < w; x += 32) for (const y of [17, h - 17]) lozenge(x, y, 11, 8, '#d9a24a');
    for (let y = 49; y < h - 34; y += 32) for (const x of [17, w - 17]) lozenge(x, y, 11, 8, '#d9a24a');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
      const x = 34 + (i + 0.5) * (w - 68) / 4, y = 34 + (j + 0.5) * (h - 68) / 3;
      lozenge(x, y, 66, 58, (i + j) % 2 ? '#b4583a' : '#2f5b57');
      lozenge(x, y, 44, 39, '#e9dcc0');
      lozenge(x, y, 27, 24, (i + j) % 2 ? '#d9a24a' : '#b4583a');
      lozenge(x, y, 9, 8, '#2b3b3a');
    }
  });
  cell(CLOTH.bedside, (w, h) => {
    g.fillStyle = '#e8dcc6';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(150,104,66,.75)';
    g.lineWidth = 5;
    for (let k = -h; k < w + h; k += 64) for (const s of [-1, 1]) {
      g.beginPath();
      for (let y = 0; y <= h; y += 16) g.lineTo(k + s * y + ((y / 16) % 2) * 5, y);
      g.stroke();
    }
    g.strokeStyle = '#a4603c';
    g.lineWidth = 14;
    g.strokeRect(16, 16, w - 32, h - 32);
  });
  cell(CLOTH.jute, (w, h) => {
    g.fillStyle = '#b99a68';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 9) for (let x = 0; x < w; x += 18) {
      const o = (y / 9) % 2 ? 9 : 0;
      g.fillStyle = `hsl(${34 + rnd() * 6},${30 + rnd() * 10}%,${50 + rnd() * 16}%)`;
      g.beginPath();
      g.ellipse(x + o, y + 4.5, 8.4, 3.7, rnd() * 0.3 - 0.15, 0, TAU);
      g.fill();
    }
    g.strokeStyle = '#8d6e44';
    g.lineWidth = 12;
    g.strokeRect(6, 6, w - 12, h - 12);
  });
  cell(CLOTH.spread, (w, h) => {
    g.fillStyle = '#f1e8d6';
    g.fillRect(0, 0, w, h);
    for (const [x, t, c] of [[60, 16, '#a4603c'], [92, 5, '#a4603c'], [170, 8, '#587a73'], [256, 26, '#a4603c'], [290, 5, '#587a73'], [342, 8, '#587a73'], [420, 5, '#a4603c'], [440, 16, '#a4603c']]) {
      g.fillStyle = c;
      g.fillRect(x, 0, t, h);
    }
  });
  cell(CLOTH.ikat, (w, h) => {
    g.fillStyle = '#efe4cd';
    g.fillRect(0, 0, w, h);
    for (let j = -1; j < 5; j++) for (let i = -1; i < 4; i++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * 85, y = j * 62;
      for (const [k, c] of [[1, '#2e6469'], [0.62, '#efe4cd'], [0.34, '#c98d3a']]) {
        g.fillStyle = c;
        for (let q = -26; q <= 26; q += 2) {
          const a = 38 * k * (1 - Math.abs(q) / 28) + rnd() * 5 * k;
          if (Math.abs(q) < 28 * k) g.fillRect(x - a, y + q, a * 2, 2.4);
        }
      }
    }
  });
  cell(CLOTH.stripe, (w, h) => {
    g.fillStyle = '#efe6d3';
    g.fillRect(0, 0, w, h);
    for (let x = 14; x < w; x += 42) {
      g.fillStyle = '#b4583a';
      g.fillRect(x, 0, 12, h);
      g.fillStyle = '#b4583a99';
      g.fillRect(x + 18, 0, 3, h);
    }
  });
  cell(CLOTH.leaves, (w, h) => {
    g.fillStyle = '#d6a64e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const x = (i % 7) * 40 + ((Math.floor(i / 7) % 2) * 20), y = Math.floor(i / 7) * 40;
      g.save();
      g.translate(x, y);
      g.rotate((i * 1.7) % TAU);
      g.fillStyle = '#f4ead2';
      for (const a of [-0.7, 0, 0.7]) {
        g.save();
        g.rotate(a);
        g.beginPath();
        g.ellipse(13, 0, 12, 4.4, 0, 0, TAU);
        g.fill();
        g.restore();
      }
      g.restore();
    }
  });
  cell(CLOTH.suzani, (w, h) => {
    g.fillStyle = '#ece2cd';
    g.fillRect(0, 0, w, h);
    for (const [x, y, r] of [[64, 64, 48], [192, 64, 48], [64, 192, 48], [192, 192, 48], [128, 128, 26], [0, 128, 26], [256, 128, 26], [128, 0, 26], [128, 256, 26]]) {
      for (const [k, c, n] of [[1, '#a4482f', 12], [0.66, '#ece2cd', 12], [0.5, '#355f6b', 8], [0.24, '#c98d3a', 6]]) {
        g.fillStyle = c;
        for (let i = 0; i < n; i++) {
          g.beginPath();
          g.ellipse(x + Math.cos(i / n * TAU) * r * k * 0.62, y + Math.sin(i / n * TAU) * r * k * 0.62, r * k * 0.36, r * k * 0.2, i / n * TAU, 0, TAU);
          g.fill();
        }
      }
    }
  });
}
const art = (x, y, w, h) => [x / SHEET, (1024 + y) / SHEET, w / SHEET, h / SHEET];
export const ART = {
  cove: art(0, 0, 640, 400), patio: art(640, 0, 320, 400), still: art(960, 0, 320, 400), shapes: art(1280, 0, 256, 400),
  plants: [0, 1, 2, 3].map((i) => art(i * 160, 400, 160, 220)), hills: art(640, 400, 448, 280), cat: art(1088, 400, 224, 280), beach: art(1312, 400, 224, 280),
  plates: [0, 1, 2, 3, 4].map((i) => art(i * 128, 620, 128, 128)), clock: art(640, 680, 128, 128), chess: art(768, 680, 128, 128),
  covers: [0, 1, 2, 3].map((i) => art(896 + i * 130, 680, 130, 180)), music: art(0, 748, 200, 276), paper: art(200, 748, 200, 276), wine: art(400, 748, 80, 100), herbs: art(480, 748, 160, 60),
};
function pictures(g) {
  const cell = (r, f) => {
    g.save();
    g.beginPath();
    g.rect(r[0] * SHEET, r[1] * SHEET, r[2] * SHEET, r[3] * SHEET);
    g.clip();
    g.translate(r[0] * SHEET, r[1] * SHEET);
    f(r[2] * SHEET, r[3] * SHEET);
    g.restore();
  };
  const dab = (rnd, x, y, l, t, a, h, s, v, alpha = 0.8) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.globalAlpha = alpha;
    g.fillStyle = `hsl(${h + (rnd() - 0.5) * 12},${s + (rnd() - 0.5) * 12}%,${v + (rnd() - 0.5) * 9}%)`;
    g.beginPath();
    g.ellipse(0, 0, l, t, 0, 0, TAU);
    g.fill();
    g.restore();
  };
  cell(ART.cove, (w, h) => {
    const rnd = seeded(11);
    for (let i = 0; i < 1500; i++) {
      const y = rnd() * h * 0.5, k = y / (h * 0.5);
      dab(rnd, rnd() * w, y, 16 + rnd() * 26, 3 + rnd() * 5, (rnd() - 0.5) * 0.3, 205 - k * 165, 40, 66 + k * 14);
    }
    for (let i = 0; i < 700; i++) {
      const x = rnd() * w, top = h * (0.3 + 0.07 * Math.sin(x / 90) + 0.05 * Math.sin(x / 31 + 2)), y = top + rnd() * (h * 0.52 - top);
      dab(rnd, x, y, 8 + rnd() * 16, 4 + rnd() * 6, 0.3, x > w * 0.55 ? 95 : 220, 20, 40 + (y - top) * 0.1);
    }
    for (let i = 0; i < 1700; i++) {
      const y = h * (0.52 + rnd() * 0.48), k = (y / h - 0.52) / 0.48;
      dab(rnd, rnd() * w, y, 10 + rnd() * 30 * (0.4 + k), 1.5 + rnd() * 3.5, 0, 192 + k * 14, 46, 52 - k * 17);
    }
    for (let i = 0; i < 46; i++) {
      const x = 40 + rnd() * 330, y = h * 0.52 - rnd() * 78 * (1 - Math.abs(x - 200) / 260), a = 18 + rnd() * 20, b = 18 + rnd() * 26;
      g.fillStyle = `hsl(38,${28 + rnd() * 20}%,${86 + rnd() * 8}%)`;
      g.fillRect(x, y - b, a, b + 4);
      g.fillStyle = 'rgba(96,110,140,.35)';
      g.fillRect(x + a * 0.7, y - b, a * 0.3, b + 4);
      g.fillStyle = `hsl(${16 + rnd() * 8},52%,${46 + rnd() * 10}%)`;
      g.fillRect(x - 1, y - b - 4, a + 2, 5);
      g.fillStyle = 'rgba(50,70,92,.8)';
      for (let q = 0; q < 2; q++) g.fillRect(x + 4 + q * 8, y - b * 0.65, 3, 6);
      for (let q = 0; q < 5; q++) dab(rnd, x + a / 2, h * 0.53 + q * 9 + rnd() * 5, 9 + rnd() * 8, 1.6, 0, 40, 40, 82, 0.5);
    }
    g.fillStyle = '#f4ead4';
    g.fillRect(208, h * 0.52 - 122, 17, 66);
    g.fillStyle = '#b8623c';
    g.beginPath();
    g.moveTo(204, h * 0.52 - 122);
    g.lineTo(216, h * 0.52 - 142);
    g.lineTo(229, h * 0.52 - 122);
    g.fill();
    for (const [x, y, k, c] of [[430, 270, 1, '#b8472e'], [510, 306, 1.4, '#2d6a8c'], [330, 330, 1.7, '#d8a13a']]) {
      g.save();
      g.translate(x, y);
      g.scale(k, k);
      g.fillStyle = 'rgba(24,50,66,.5)';
      g.fillRect(-26, 7, 54, 4);
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(-28, -4);
      g.quadraticCurveTo(0, 6, 30, -7);
      g.quadraticCurveTo(18, 9, -16, 8);
      g.fill();
      g.fillStyle = '#f7efdc';
      g.fillRect(-28, -5, 54, 2.4);
      g.strokeStyle = '#4c3a28';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(2, -36);
      g.stroke();
      g.restore();
    }
  });
  cell(ART.patio, (w, h) => {
    const rnd = seeded(5);
    g.fillStyle = '#eccb94';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) dab(rnd, rnd() * w, rnd() * h, 14, 6, rnd() * 3, 36, 58, 72, 0.4);
    g.fillStyle = '#2d5d6b';
    g.beginPath();
    g.moveTo(166, 300);
    g.lineTo(166, 150);
    g.arc(222, 150, 56, Math.PI, 0);
    g.lineTo(278, 300);
    g.fill();
    for (let i = 0; i < 160; i++) dab(rnd, 172 + rnd() * 100, 120 + rnd() * 175, 10, 5, 1.2, 190, 30, 34, 0.5);
    g.fillStyle = '#c47a4e';
    g.fillRect(0, 300, w, 100);
    for (let i = 0; i < 260; i++) dab(rnd, rnd() * w, 300 + rnd() * 100, 16, 4, 0, 20, 48, 56, 0.5);
    g.fillStyle = 'rgba(70,52,110,.35)';
    g.beginPath();
    g.moveTo(0, 400);
    g.lineTo(0, 326);
    g.lineTo(190, 312);
    g.lineTo(120, 400);
    g.fill();
    g.strokeStyle = '#5c3a22';
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(84, 330);
    g.quadraticCurveTo(76, 250, 96, 170);
    g.stroke();
    for (let i = 0; i < 420; i++) {
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * 78;
      dab(rnd, 94 + Math.cos(a) * r, 132 + Math.sin(a) * r * 0.86, 11, 5, rnd() * 3, 96 + rnd() * 30, 40, 26 + (Math.sin(a) < 0 ? 16 : 0));
    }
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4, r = 14 + i * 3.6;
      dab(rnd, 94 + Math.cos(a) * r, 136 + Math.sin(a) * r * 0.8, 9, 8.6, 0, 27, 90, 54, 1);
    }
  });
  cell(ART.still, (w, h) => {
    const rnd = seeded(8);
    g.fillStyle = '#48605e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) dab(rnd, rnd() * w, rnd() * 270, 22, 9, rnd() * 3, 172, 16, 32, 0.45);
    for (let i = 0; i < 700; i++) dab(rnd, rnd() * w, 262 + rnd() * 140, 22, 7, 0.05, 26, 38, 46, 0.6);
    g.fillStyle = '#e9e2d2';
    g.beginPath();
    g.moveTo(40, 330);
    g.lineTo(230, 306);
    g.lineTo(296, 372);
    g.lineTo(90, 400);
    g.fill();
    for (let i = 0; i < 90; i++) dab(rnd, 80 + rnd() * 180, 326 + rnd() * 50, 20, 3, 0.4, 210, 14, 74, 0.35);
    const jug = g.createLinearGradient(80, 0, 200, 0);
    jug.addColorStop(0, '#f7f2e4');
    jug.addColorStop(0.55, '#d6dcd6');
    jug.addColorStop(1, '#8c9c9b');
    g.fillStyle = jug;
    g.beginPath();
    g.moveTo(112, 118);
    g.quadraticCurveTo(66, 210, 92, 310);
    g.quadraticCurveTo(140, 330, 190, 310);
    g.quadraticCurveTo(212, 206, 172, 118);
    g.fill();
    g.strokeStyle = '#aab6b2';
    g.lineWidth = 12;
    g.beginPath();
    g.arc(202, 190, 42, -1.3, 1.5);
    g.stroke();
    g.strokeStyle = '#2f5f86';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(82, 226);
    g.quadraticCurveTo(140, 244, 200, 226);
    g.stroke();
    for (const [x, y, r] of [[232, 318, 32], [188, 342, 30], [262, 350, 28]]) {
      const f = g.createRadialGradient(x - 9, y - 11, 2, x, y, r);
      f.addColorStop(0, '#fff2a6');
      f.addColorStop(0.5, '#e9bd32');
      f.addColorStop(1, '#a4771c');
      g.fillStyle = f;
      g.beginPath();
      g.ellipse(x, y, r, r * 0.8, -0.3, 0, TAU);
      g.fill();
    }
  });
  cell(ART.shapes, (w, h) => {
    g.fillStyle = '#eee4d0';
    g.fillRect(0, 0, w, h);
    for (const [x, y, r, c] of [[88, 300, 84, '#2d5b57'], [184, 300, 58, '#b85c39'], [184, 300, 30, '#eee4d0'], [150, 104, 46, '#d6a043']]) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, Math.PI, y > 200 ? 0 : Math.PI * 3);
      g.fill();
    }
    g.strokeStyle = '#25302e';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(34, 344);
    g.bezierCurveTo(90, 326, 160, 372, 226, 340);
    g.moveTo(62, 190);
    g.lineTo(62, 60);
    g.moveTo(40, 94);
    g.lineTo(62, 118);
    g.lineTo(86, 82);
    g.stroke();
  });
  ART.plants.forEach((r, i) => cell(r, (w, h) => {
    const rnd = seeded(60 + i);
    g.fillStyle = '#f2e9d5';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6b6a3c';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w / 2 - 4, h - 34);
    g.quadraticCurveTo(w / 2 + 10, h / 2, w / 2, 30);
    g.stroke();
    const n = [10, 16, 18, 24][i], long = [30, 24, 13, 15][i], thin = [12, 4.6, 3, 2.6][i];
    for (let k = 0; k < n; k++) {
      const y = h - 46 - k * (h - 86) / n, s = k % 2 ? 1 : -1;
      g.fillStyle = `hsl(${[104, 88, 120, 134][i]},${[36, 20, 22, 26][i]}%,${32 + rnd() * 12}%)`;
      g.beginPath();
      g.ellipse(w / 2 + s * (long * 0.8 + 5), y - 6, long, thin, s * -0.6, 0, TAU);
      g.fill();
    }
    if (i === 0) for (const [x, y] of [[50, 132], [108, 104], [70, 72]]) {
      g.fillStyle = '#e08a2c';
      g.beginPath();
      g.arc(x, y, 15, 0, TAU);
      g.fill();
    }
    if (i === 1) for (const [x, y] of [[54, 120], [104, 90], [60, 78], [98, 140]]) {
      g.fillStyle = '#5a6136';
      g.beginPath();
      g.ellipse(x, y, 6, 9, 0.2, 0, TAU);
      g.fill();
    }
    if (i === 2) for (let k = 0; k < 30; k++) {
      g.fillStyle = `hsl(268,36%,${50 + rnd() * 16}%)`;
      g.beginPath();
      g.arc(w / 2 + (rnd() - 0.5) * 18, 26 + k * 2.6, 4.4, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#4b4538';
    g.textAlign = 'center';
    g.font = "italic 13px Georgia, 'Times New Roman', serif";
    g.fillText(['Citrus sinensis', 'Olea europaea', 'Lavandula', 'Salvia rosmarinus'][i], w / 2, h - 14);
  }));
  cell(ART.hills, (w, h) => {
    const rnd = seeded(29);
    for (let i = 0; i < 500; i++) dab(rnd, rnd() * w, rnd() * h * 0.5, 30, 9, 0.1, 40 - rnd() * 14, 62, 78, 0.7);
    for (const [l, y0, hue, s, v] of [[0, 0.42, 215, 20, 60], [1, 0.52, 190, 18, 48], [2, 0.64, 110, 24, 40], [3, 0.78, 82, 34, 40]]) {
      for (let i = 0; i < 420; i++) {
        const x = rnd() * w, top = h * (y0 + 0.06 * Math.sin(x / (52 + l * 18) + l * 2)), y = top + rnd() * h * 0.2;
        dab(rnd, x, y, 14 + rnd() * 12, 4, 0.25 * Math.cos(x / 52), hue, s, v);
      }
    }
    for (let i = 0; i < 13; i++) {
      const x = 24 + i * 33 + rnd() * 12, y = h * 0.86 + rnd() * 18;
      for (let k = 0; k < 16; k++) dab(rnd, x + (rnd() - 0.5) * 9, y - k * 3.4, 6 - k * 0.3, 5, 1.4, 118, 30, 21);
    }
  });
  cell(ART.cat, (w, h) => {
    g.fillStyle = '#c98d52';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#8f4a30';
    g.fillRect(0, h * 0.74, w, h);
    g.fillStyle = '#23211f';
    g.beginPath();
    g.moveTo(70, 246);
    g.quadraticCurveTo(52, 150, 86, 118);
    g.quadraticCurveTo(70, 96, 76, 52);
    g.lineTo(98, 74);
    g.lineTo(124, 74);
    g.lineTo(146, 50);
    g.quadraticCurveTo(154, 98, 136, 118);
    g.quadraticCurveTo(178, 150, 160, 246);
    g.fill();
    g.strokeStyle = '#23211f';
    g.lineWidth = 13;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(154, 238);
    g.quadraticCurveTo(206, 236, 190, 176);
    g.stroke();
    g.fillStyle = '#e3bf4a';
    for (const x of [98, 126]) {
      g.beginPath();
      g.ellipse(x, 92, 7, 6, 0, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#23211f';
    for (const x of [98, 126]) g.fillRect(x - 1.2, 87, 2.4, 10);
  });
  cell(ART.beach, (w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, '#e9dfcb');
    f.addColorStop(0.5, '#cbbda2');
    f.addColorStop(0.52, '#8f8068');
    f.addColorStop(0.72, '#a99a80');
    f.addColorStop(0.74, '#dccfb6');
    f.addColorStop(1, '#b9a98c');
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4ecda';
    g.beginPath();
    g.moveTo(140, 146);
    g.lineTo(140, 84);
    g.lineTo(174, 144);
    g.fill();
    g.fillStyle = '#54493a';
    g.fillRect(128, 147, 48, 6);
    for (const [x, y, k] of [[62, 210, 1], [84, 214, 0.86], [104, 220, 0.6]]) {
      g.beginPath();
      g.arc(x, y - 34 * k, 7 * k, 0, TAU);
      g.fill();
      g.fillRect(x - 6 * k, y - 27 * k, 12 * k, 32 * k);
    }
  });
  ART.plates.forEach((r, i) => cell(r, (w) => {
    const c = w / 2, ink = ['#2f5f86', '#2f7a55', '#b4583a', '#2f5f86', '#b98a34'][i];
    g.fillStyle = '#f4eedf';
    g.fillRect(0, 0, w, w);
    g.translate(c, c);
    for (const q of [58, 40]) {
      g.strokeStyle = ink;
      g.lineWidth = q > 50 ? 5 : 2.5;
      g.beginPath();
      g.arc(0, 0, q, 0, TAU);
      g.stroke();
    }
    const n = [16, 12, 10, 20, 14][i];
    for (let k = 0; k < n; k++) {
      g.save();
      g.rotate(k / n * TAU);
      g.fillStyle = k % 2 && i % 2 ? '#c98d3a' : ink;
      g.beginPath();
      g.ellipse(49, 0, 6, 3.4, i % 2 ? 0 : Math.PI / 2, 0, TAU);
      g.fill();
      g.restore();
    }
    if (i === 3) {
      g.fillStyle = ink;
      g.beginPath();
      g.ellipse(-3, 0, 24, 10, 0, 0, TAU);
      g.fill();
      g.beginPath();
      g.moveTo(16, 0);
      g.lineTo(33, -11);
      g.lineTo(33, 11);
      g.fill();
    } else for (let k = 0; k < 6; k++) {
      g.save();
      g.rotate(k / 6 * TAU + i);
      g.fillStyle = k % 2 ? ink : '#c98d3a';
      g.beginPath();
      g.ellipse(16, 0, 14, 6, 0, 0, TAU);
      g.fill();
      g.restore();
    }
  }));
  cell(ART.clock, (w) => {
    g.fillStyle = '#f5eeda';
    g.fillRect(0, 0, w, w);
    g.translate(w / 2, w / 2);
    g.fillStyle = '#26302d';
    for (let i = 0; i < 12; i++) {
      g.save();
      g.rotate(i / 12 * TAU);
      g.fillRect(-2, -56, 4, i % 3 ? 9 : 16);
      g.restore();
    }
    for (const [a, l, t] of [[-0.98, 30, 5], [1.05, 46, 3]]) {
      g.save();
      g.rotate(a);
      g.fillRect(-t / 2, -l, t, l + 6);
      g.restore();
    }
  });
  cell(ART.chess, (w) => {
    for (let i = 0; i < 64; i++) {
      g.fillStyle = (i + Math.floor(i / 8)) % 2 ? '#5b3a24' : '#e3cfa6';
      g.fillRect((i % 8) * w / 8, Math.floor(i / 8) * w / 8, w / 8, w / 8);
    }
  });
  ART.covers.forEach((r, i) => cell(r, (w, h) => {
    const [a, b] = [['#2d5b57', '#efe4cd'], ['#d08a3e', '#2b2620'], ['#e8dcc4', '#b4583a'], ['#39566e', '#f0e6d2']][i];
    g.fillStyle = a;
    g.fillRect(0, 0, w, h);
    g.fillStyle = b;
    g.textAlign = 'center';
    g.font = "bold 21px Georgia, 'Times New Roman', serif";
    g.fillText(['Cuina', 'Jardins', 'Rajoles', 'La mar'][i], w / 2, 42, w - 16);
    if (i === 0) for (const y of [96, 122, 148]) g.fillRect(30, y, w - 60, 9);
    else if (i === 3) for (let k = 0; k < 4; k++) g.fillRect(18, 92 + k * 19, w - 36, 5);
    else {
      g.beginPath();
      g.arc(w / 2, 112, 34, 0, TAU);
      g.fill();
    }
  }));
  cell(ART.music, (w, h) => {
    const rnd = seeded(12);
    g.fillStyle = '#f8f2e2';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2d2a26';
    g.textAlign = 'center';
    g.font = "16px Georgia, 'Times New Roman', serif";
    g.fillText('Havanera', w / 2, 24);
    for (let s = 0; s < 7; s++) {
      const y = 44 + s * 33;
      for (let l = 0; l < 5; l++) g.fillRect(12, y + l * 4, w - 24, 0.9);
      for (let x = 26; x < w - 18; x += 11 + rnd() * 7) {
        const q = y + Math.floor(rnd() * 8) * 2;
        g.beginPath();
        g.ellipse(x, q, 3, 2.2, -0.4, 0, TAU);
        g.fill();
        g.fillRect(x + 2, q - 13, 1, 13);
      }
    }
  });
  cell(ART.paper, (w, h) => {
    g.fillStyle = '#ece6d8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#25231f';
    g.textAlign = 'center';
    g.font = "bold 23px Georgia, 'Times New Roman', serif";
    g.fillText('El Matí', w / 2, 30);
    g.fillRect(12, 38, w - 24, 1.4);
    g.fillStyle = '#8f8a7e';
    g.fillRect(12, 50, 112, 78);
    g.fillStyle = '#77736a';
    for (let y = 138; y < h - 12; y += 6) for (let c = 0; c < 3; c++) g.fillRect(12 + c * 60, y, 54 - ((y * 7 + c * 13) % 17), 2);
    for (let y = 52; y < 128; y += 6) g.fillRect(132, y, 56 - ((y * 5) % 15), 2);
  });
  cell(ART.wine, (w, h) => {
    g.fillStyle = '#f1e7cf';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8c3b2c';
    g.lineWidth = 3;
    g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#4a2a22';
    g.textAlign = 'center';
    g.font = "italic 17px Georgia, 'Times New Roman', serif";
    g.fillText('Priorat', w / 2, 36);
    g.beginPath();
    g.arc(w / 2, 64, 13, 0, TAU);
    g.fill();
  });
  cell(ART.herbs, (w, h) => {
    ['Farigola', 'Orenga', 'Sal'].forEach((s, i) => {
      g.fillStyle = '#f4ecd8';
      g.fillRect(i * w / 3 + 2, 2, w / 3 - 4, h - 4);
      g.fillStyle = '#3a4a40';
      g.textAlign = 'center';
      g.font = "italic 13px Georgia, 'Times New Roman', serif";
      g.fillText(s, (i + 0.5) * w / 3, 35);
    });
  });
}
/** A flame: bright inside, clear outside. */
export function flame() {
  return canvas(64, 128, (g) => {
    g.clearRect(0, 0, 64, 128);
    for (const [k, c] of [[1, 'rgba(255,96,18,.55)'], [0.72, 'rgba(255,164,44,.7)'], [0.42, 'rgba(255,238,170,.95)']]) {
      const w = 26 * k, h = 112 * k;
      g.fillStyle = c;
      g.shadowColor = c;
      g.shadowBlur = 8;
      g.beginPath();
      g.moveTo(32, 124 - h);
      g.bezierCurveTo(32 + w * 0.3, 124 - h * 0.62, 32 + w * 1.15, 124 - h * 0.42, 32 + w * 0.72, 118);
      g.quadraticCurveTo(32, 128, 32 - w * 0.72, 118);
      g.bezierCurveTo(32 - w * 1.2, 124 - h * 0.36, 32 - w * 0.36, 124 - h * 0.6, 32, 124 - h);
      g.fill();
    }
  });
}
