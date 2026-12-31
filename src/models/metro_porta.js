import { frame } from './_metro_door.js';
export const meta = { id: 'metro_porta', name: 'Metro door', kind: 'street', about: 'At Fontana one goes down to the metro through the ground floor of a building.' };
export const build = (k, detail) => frame(k, !!detail, false);
