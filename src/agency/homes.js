// The three homes one can buy at Àngels & Vilars, and the money for them. Small, as the houses ask it from the start: docs/AGENCY.md
import { balance } from '../play/wallet.js';
export const euros = n => '€' + Math.round(n).toLocaleString('en-GB');

/** at: the pavement before the door, where the way on the map ends. bed: u, w beside the bed, in the plan of the house; always upstairs. */
export const HOMES = [
  { id: 'tarongers', name: 'Casa dels Tarongers', price: 150000, at: [41.3955673, 2.1037834], bed: [-5.95, 23.1] },
  { id: 'atic-gracia', name: 'Passeig de Gràcia penthouse', price: 260000, at: [41.3968927, 2.158612], bed: [0.62, -4.7] },
  { id: 'villa-lorda', name: 'Vil·la Lorda', price: 480000, at: [41.3982646, 2.1059733], bed: [37.4, 29.4] },
];
export const homeOf = id => HOMES.find(h => h.id === id);

/** What is kept in the saved game: the ids she owns, what they cost together, the visits Mercè asks about, and the home she last slept in. */
export const record = saved => saved.homes ??= { owned: [], spent: 0, visits: {}, bed: '' };
export const owns = (saved, id) => !!saved.homes?.owned.includes(id);

/** Paid and handed over in one step, with one save: there is no moment with only half of it. */
export function buy(saved, id, save) {
  const h = homeOf(id), r = record(saved);
  if (r.owned.includes(id)) return 'owned';
  if (balance(saved) < h.price) return 'money';
  r.owned.push(id); r.spent += h.price; save(); return 'ok';
}
/** She looked at a home Mercè had sent her to. */
export function visited(saved, id) { const v = saved.homes?.visits; if (v?.[id] !== 'asked') return false; v[id] = 'done'; return true; }

/** What a house says at its door, once it is hers. */
export const YOURS = ['This one is yours.', 'Press E beside the bed to sleep until morning. Visitors are still welcome.'];
/** Until morning; and the next game starts at this door. */
export function sleep(G, id) {
  record(G.play.saved).bed = id; G.A.when('morning'); G.ui.save();
  G.ui.toast('Good morning', homeOf(id).name, 'Your next game starts at its door.', 5000);
}
/** The door she starts from, in the shape of STARTS (src/places.js), or nothing. */
export const start = saved => { const r = saved?.homes, h = r?.owned?.includes(r.bed) && homeOf(r.bed); return h && [h.name, ...h.at, 0]; };
