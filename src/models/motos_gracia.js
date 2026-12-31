import { build } from './moto_parked.js';

export const meta = {
  id: 'motos_gracia',
  name: 'Motorbikes of Passeig de Gràcia',
  about: 'Rows of motorbikes fill the pavement between the plane trees along the main road.',
  kind: 'vehicle',
  place: { order: 68, at: 'kerb', every: 90, named: /^$/, size: [2.5, 2.1], tall: 1.3, solid: 1, near: 22, far: 170, maxNear: 5, maxFar: 16, farShadow: true },
};
export { build };
