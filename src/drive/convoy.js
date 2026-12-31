/** How a car looks to the other players, as one whole number of 24 bits: which vehicle it is, its paint, and how deep each of its eight dents is (damage.js), in four steps. No three.js, no page. */
export const NET_CARS = ['own', 'taxi_bcn', 'car_hatch', 'car_saloon', 'car_suv', 'car_small', 'car_electric', 'white_van', 'van_white_bcn', 'guardia_urbana', 'moto_scooter'];
export const PAINTS = [0xffffff, 0x0d0e11, 0x3d4248, 0x565b61, 0x7a8086, 0xa9aeb2, 0xe6e7e5, 0x18243c, 0x2a3f5f, 0x2f6a8a, 0x6d1218, 0x8c1c1e, 0x1f3a31, 0x2d4438, 0xb9a988, 0x4a5a66];
const far = (a, b) => ((a >> 16 & 255) - (b >> 16 & 255)) ** 2 + ((a >> 8 & 255) - (b >> 8 & 255)) ** 2 + ((a & 255) - (b & 255)) ** 2;
/** The paint of the list that is nearest to a colour. */
export const paintOf = hex => PAINTS.reduce((best, c, i) => far(c, hex) < far(PAINTS[best], hex) ? i : best, 0);
/** Eight dents of 0 to 1 as 16 bits, and back. A dent that can be seen at all is never told as none. */
export const packDents = d => { let n = 0; if (d) for (let i = 0; i < 8; i++) n |= (d[i] > .06 ? Math.max(1, Math.min(3, Math.round(d[i] * 3))) : 0) << i * 2; return n; };
export const unpackDents = n => n ? Float32Array.from({ length: 8 }, (_, i) => (n >> i * 2 & 3) / 3) : null;
/** id: of a vehicle in src/traffic.js, or 'own'; hex: its paint; dents: eight numbers or null. */
export const packCar = (id, hex, dents) => (Math.max(0, NET_CARS.indexOf(id)) | paintOf(hex ?? 0xffffff) << 4 | packDents(dents) << 8) >>> 0;
export const unpackCar = n => ({ id: NET_CARS[n & 15] || 'own', color: PAINTS[n >> 4 & 15], dents: unpackDents(n >> 8 & 65535) });
