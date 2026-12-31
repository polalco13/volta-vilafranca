import { frame } from './_metro_door.js';
export const meta = { id: 'metro_caseta', name: 'Metro entrance hall', kind: 'street', about: 'The southern stations of L10 stand on a viaduct; one enters them on the level of the street.' };
export const build = (k, detail) => frame(k, !!detail, true);
