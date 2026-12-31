// What Àngels & Vilars writes about each home on the cards in its windows, on the wall and on the model. Only the office and its conversation read this.
import { HOMES } from './homes.js';

const L = {
  tarongers: {
    street: 'Avinguda de Pearson', area: 'Pedralbes', bedrooms: 2, m2: 520, features: ['Pool', 'Garden', 'Terrace'],
    text: 'Mediterranean villa with an orange-tree courtyard and pool. Three-arched porch and a gallery with city views.', visit: 'Open house: walk around before you buy.',
  },
  'atic-gracia': {
    street: 'Passeig de Gràcia, 111', area: 'Diagonal', bedrooms: 1, m2: 310, features: ['Rooftop pool', 'Private lift', 'City views'],
    text: 'Duplex on top of the tower, twenty floors above the Jardinets. Private lift and a terrace with a pool.', visit: 'Take the lift: the penthouse and terrace are open to visitors.',
  },
  'villa-lorda': {
    street: 'Av. de la Mare de Déu de Lorda', area: 'Pedralbes', bedrooms: 3, m2: 940, features: ['32 m pool', 'Helipad', 'Sea views'],
    text: 'Contemporary house on the ridge, open to the whole city and the sea. 32-metre pool and helipad.', visit: 'Go up the steps: the garden and house are open to visitors.',
  },
};
export const LISTINGS = HOMES.map(h => ({ ...h, ...L[h.id] }));
export const listingOf = id => LISTINGS.find(h => h.id === id);
export const rooms = h => `${h.bedrooms} bedroom${h.bedrooms > 1 ? 's' : ''}`;
