// Everything on foot, underground and on board starts here, once the first ride has begun and the shaders of the street are made. Each part adds one line.
import { BCN } from '../city.js';
import { Below } from './below.js'; import { Card } from './card.js'; import { Lifts } from './lifts.js'; import { Riders } from './riders.js';
import { Trains } from './trains.js'; import { Echo } from './echo.js';
import { TunnelWalk } from './tunnel-walk.js';
import { buses } from './buses.js';
import { Norrsken } from '../norrsken/index.js';
import { Poblenou } from '../poblenou/index.js';
import { Penthouse } from '../penthouse/index.js';
import { Pharmacies } from '../pharmacy/index.js';
import { Villa } from '../villa/index.js';
import { Tarongers } from '../tarongers/index.js';
import { Agency } from '../agency/index.js';
import { Nightclub } from '../nightclub/index.js';
import { Studio } from '../linus/index.js';
import { Shops } from '../shops/index.js';
import { CableCar } from '../cablecar/index.js';
import { Bank } from '../bank/index.js';
import { Jumps } from '../jump/index.js';
import { Climb } from '../climb/index.js';
import { Air } from './live-air.js'; import { Inside } from '../inside/index.js';

export async function start(G) {
  const below = G.below = new Below(G);
  below.card = below.use(new Card(below)); below.lifts = below.use(new Lifts(below)); below.trains = below.use(new Trains(below)); below.trains.start().catch(e => console.error('trains', e)); // the trains first: their doors are where people go
  if (!BCN) { below.riders = below.use(new Riders(below)); below.echo = below.use(new Echo(below)); below.pharmacies = below.use(new Pharmacies(below)); below.shops = below.use(new Shops(below)); below.climb = below.use(new Climb(below)); await import('../vila/bus.js').then(m => m.townBus(G)).catch(e => console.error('town bus', e)); return below; } // the R4 of Vilafranca and its two bus lines need no more: the map of lines and the rest are Barcelona's
  below.tunnelWalk = below.use(new TunnelWalk(below));
  below.riders = below.use(new Riders(below)); below.echo = below.use(new Echo(below));
  import('./special/urquinaona/street.js').then(m => m.stand(below.street, G)).catch(e => console.error('street of Urquinaona', e));
  import('./special/clones/viaduct-street.js').then(m => { below.viaduct = below.use(new m.Viaduct(below)); }).catch(e => console.error('viaduct of L10', e));
  below.norrsken = below.use(new Norrsken(below));
  below.poblenou = below.use(new Poblenou(below));
  below.penthouse = below.use(new Penthouse(below));
  below.pharmacies = below.use(new Pharmacies(below));
  below.villa = below.use(new Villa(below)); // Vil·la Lorda: docs/VILLA.md
  below.tarongers = below.use(new Tarongers(below)); // Casa dels Tarongers: docs/TARONGERS.md
  below.agency = below.use(new Agency(below)); // buying a home at Àngels & Vilars: docs/AGENCY.md
  below.nightclub = below.use(new Nightclub(below)); // docs/NIGHTCLUB.md
  below.studio = below.use(new Studio(below));
  below.shops = below.use(new Shops(below));
  below.cablecar = below.use(new CableCar(below));
  below.bank = below.use(new Bank(below));
  below.jumps = below.use(new Jumps(below)); // off four towers by parachute: docs/PARACHUTE.md
  below.climb = below.use(new Climb(below));
  await buses(G);
  below.temple = below.use(new Inside(below)); // the inside of the Sagrada Família: docs/INSIDE.md
  below.use(below.air = await new Air(G).start());
  return below;
}
