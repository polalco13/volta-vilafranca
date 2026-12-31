// Massimo Dutti: bronze and dark walnut, warm low light, thin pale letters on a dark band, dummies in camel and navy.
import { flagship, dummies, people } from './_flagship.js';
export const meta = { id: 'massimodutti', name: 'Massimo Dutti', names: [], at: [[41.386297, 2.172409]], width: [7, 14], floors: 1, source: 'general knowledge of the chain in 2026; the mark from Commons' };
export const build = (k, detail, o) => flagship(k, detail, o, 'massimodutti', {
  wall: 0x4a4038, pier: .4, bay: 3.2, frame: 0x7a5f3e, frameSlot: 'metal', signH: .62, board: 0x2a231d, room: { wall: 0x6a5240, back: 0x7a5f48, floor: 0x8a6a4a, ceil: 0xb8a68c }, lamp: 0xe8bf86,
  show: dummies({ n: 2, colors: [0xb08a5c, 0x232b3a, 0xe6ddcc, 0x4a3a2c, 0x6a6f74], plinth: 0x5a4636, back: 0x8a7258, skirt: false }), inside: (s, g) => people(s, g, { colors: [0xb08a5c, 0x232b3a, 0xe6ddcc, 0x4a3a2c] }),
  sign: (s, g) => { s.logo('massimodutti', { x: g.xs[g.di], y: g.y, z: .12, h: .26, hex: '#e9dfc9', glow: 1 }); },
});
