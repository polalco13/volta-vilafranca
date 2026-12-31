import { TOP, LOW, EMERGENCY } from './motion.js';

export const SHEET = [1024, 384];
/** Where each screen stands on the desk (metres in the car's frame, `z` from the windscreen edge) and its piece of the sheet in pixels. */
export const SCREENS = [
  { x: [-.62, -.26], y: [1.95, 2.17], z: .24, lean: .5, turn: .28, at: [0, 0, 368, 224] },
  { x: [-.16, .16], y: [1.94, 2.13], z: .2, lean: .55, turn: 0, at: [368, 0, 656, 172] },
  { x: [.26, .62], y: [1.95, 2.17], z: .24, lean: .5, turn: -.28, at: [656, 0, 1024, 224] },
];
const INK = '#e9eef2', DIM = '#7f8b95', GROUND = '#0b1016', GREEN = '#4fd08a', AMBER = '#f2b632', RED = '#ff5a48', FONT = '"Helvetica Neue", Arial, sans-serif';

const clock = s => [s / 3600 % 24, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
const fit = (c, text, wide, size, weight = 600) => { do c.font = `${weight} ${size}px ${FONT}`; while (c.measureText(text).width > wide && --size > 10); };
export const lateness = s => Math.abs(s) < 10 ? 'a l’hora' : `${s > 0 ? '+' : '−'}${Math.floor(Math.abs(s) / 60)}:${String(Math.floor(Math.abs(s) % 60)).padStart(2, '0')}`;

function doors(c, q) {
  c.textAlign = 'left'; c.fillStyle = INK; fit(c, q.name, 330, 30); c.fillText(q.name, 18, 40);
  c.fillStyle = DIM; c.font = `500 17px ${FONT}`; c.fillText(q.standing ? 'Estació' : 'Propera parada', 18, 66);
  const wide = 332 / q.cars, colour = q.open > .02 ? AMBER : GREEN;
  for (let i = 0; i < q.cars; i++) {
    const x = 18 + i * wide; c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(x, 104, wide - 8, 34); c.fillStyle = INK; c.font = `600 18px ${FONT}`; c.textAlign = 'center'; c.fillText(String(i + 1), x + (wide - 8) / 2, 128);
    for (const [y, side] of [[90, -1], [144, 1]]) { c.fillStyle = q.side === side || q.side === 2 ? colour : '#27323b'; for (let k = 0; k < q.pairs; k++) c.fillRect(x + 3 + k * (wide - 12) / q.pairs, y, (wide - 12) / q.pairs - 3, 8); }
  }
  c.textAlign = 'left'; c.fillStyle = colour; c.font = `600 22px ${FONT}`; c.fillText(q.open > .02 ? 'PORTES OBERTES' : 'PORTES TANCADES', 18, 194);
}

function dial(c, q) {
  const x = 512, y = 98, r = 76, at = v => (-220 + v / 100 * 260) * Math.PI / 180, ray = (v, a, b) => { c.beginPath(); c.moveTo(x + Math.cos(at(v)) * a, y + Math.sin(at(v)) * a); c.lineTo(x + Math.cos(at(v)) * b, y + Math.sin(at(v)) * b); c.stroke(); };
  c.lineWidth = 7; c.strokeStyle = '#22303a'; c.beginPath(); c.arc(x, y, r + 6, at(0), at(100)); c.stroke();
  c.strokeStyle = q.over ? RED : GREEN; c.beginPath(); c.arc(x, y, r + 6, at(0), at(Math.min(100, q.permitted))); c.stroke();
  for (let v = 0; v <= 100; v += 10) { c.lineWidth = v % 20 ? 1.5 : 3; c.strokeStyle = INK; ray(v, r - (v % 20 ? 8 : 13), r); }
  c.lineWidth = 4; c.strokeStyle = '#ff7a3c'; ray(Math.min(100, q.speed), 26, r - 5);
  c.textAlign = 'center'; c.fillStyle = q.over ? RED : INK; c.font = `700 34px ${FONT}`; c.fillText(String(Math.round(q.speed)), x, y + 12); c.fillStyle = DIM; c.font = `500 12px ${FONT}`; c.fillText('km/h', x, y + 30);
  const n = TOP - LOW, w = 14; for (let i = 0; i <= n; i++) { const v = LOW + i, on = v === 0 || v > 0 && q.notch >= v || v < 0 && q.notch <= v; c.fillStyle = q.notch === EMERGENCY ? RED : !on ? '#22303a' : v > 0 ? GREEN : v < 0 ? AMBER : INK; c.fillRect(x - (n + 1) * w / 2 + i * w, 158, w - 3, 9); }
}

function line(c, q) {
  c.fillStyle = q.color; c.fillRect(674, 16, 58, 34); c.fillStyle = q.text; c.textAlign = 'center'; c.font = `700 24px ${FONT}`; c.fillText(q.line, 703, 41);
  c.textAlign = 'left'; c.fillStyle = INK; fit(c, q.to, 270, 25); c.fillText(q.to, 742, 41);
  c.fillStyle = DIM; c.font = `500 17px ${FONT}`; c.fillText(q.standing ? 'Sortida' : 'Distància', 674, 82); c.fillText('Límit', 900, 82);
  c.fillStyle = INK; c.font = `700 40px ${FONT}`; c.fillText(q.standing ? q.due === null ? '—' : clock(q.due) : q.gap > 995 ? `${(q.gap / 1000).toFixed(1)} km` : `${Math.max(0, Math.round(q.gap / 5) * 5)} m`, 674, 122);
  c.fillStyle = AMBER; c.fillText(String(Math.round(q.limit)), 900, 122);
  c.fillStyle = DIM; c.font = `500 17px ${FONT}`; c.fillText('Horari', 674, 160); c.fillText('Hora', 830, 160);
  c.fillStyle = Math.abs(q.lag) < 10 ? GREEN : q.lag > 0 ? AMBER : INK; c.font = `600 26px ${FONT}`; c.fillText(lateness(q.lag), 674, 192); c.fillStyle = INK; c.fillText(clock(q.s), 830, 192);
}

/** Draws all three screens of the desk from one picture of the moment. */
export function draw(canvas, q) {
  const c = canvas.getContext('2d'); c.fillStyle = GROUND; c.fillRect(0, 0, ...SHEET); doors(c, q); dial(c, q); line(c, q);
}
