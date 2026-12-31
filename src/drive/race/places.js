import * as town from '../../cities/vilafranca-places.js'; import { BCN } from '../../city.js';
/** Where a race can begin. at: the start, the gates in order and the finish, as [lat, lon]; the way between them is found on the map when the race is chosen. rivals: how many cars besides the player's, seven at most; with none it is a drive for its own sake, without places or prizes. laps: the way closes, and the finish is where it began. corners: the name of each gate. */
export const RACES = !BCN ? town.RACES : [
  { id: 'granvia', name: 'Gran Via', text: 'Plaça d’Espanya to Tetuan. Straight, wide and very fast.', rivals: 7, at: [[41.3766, 2.1512], [41.3853, 2.1630], [41.3950, 2.1753]] },
  { id: 'platja', name: 'From Colom to the beach', text: 'Along the old harbour and out to the Port Olímpic.', rivals: 7, at: [[41.3757, 2.1777], [41.3812, 2.1830], [41.3880, 2.1960], [41.3925, 2.2020]] },
  { id: 'diagonal', name: 'Diagonal Mar', text: 'Glòries to the Fòrum. The streets go round, the squares go straight.', rivals: 6, at: [[41.40274, 2.19085], [41.4062, 2.2000], [41.4095, 2.2105], [41.4100, 2.2170]] },
  { id: 'arago', name: 'Carrer d’Aragó', text: 'Down one side of the Eixample and back up the other.', rivals: 6, at: [[41.3825, 2.1500], [41.3905, 2.1610], [41.3985, 2.1715], [41.4045, 2.1798]] },
  { id: 'sagrada', name: 'Round the Sagrada Família', text: 'Five laps. Last place drops out each lap until two race for the win.', rivals: 5, elimination: true, at: [[41.4055, 2.1700], [41.40229, 2.17609], [41.40608, 2.17669], [41.40863, 2.17092]] },
  { id: 'tibidabo', name: 'Up to Tibidabo', text: 'From the Diagonal to the foot of the mountain, uphill all the way.', rivals: 5, at: [[41.3975, 2.1480], [41.4050, 2.1400], [41.4110, 2.1335], [41.4165, 2.1300]] },
  { id: 'montjuic', name: 'The bends of Montjuïc', text: 'Climb past the Poble Espanyol, sweep round the stadium and make for Miramar.', rivals: 4, at: [[41.37142, 2.15081], [41.36555, 2.14731], [41.36615, 2.15569], [41.36834, 2.16057], [41.37016, 2.16879]] },
  { id: 'circuit', name: 'Montjuïc Circuit', text: 'One lap of the old Grand Prix track, the way Formula 1 drove it between 1969 and 1975.', rivals: 0, laps: 1,
    corners: ['Angle de Miramar', 'La Rosaleda', 'Teatre Grec', 'Les Vies', 'Guàrdia Urbana', 'Recta de les Fonts', 'Poble Espanyol', 'Sant Jordi', 'Recta de l’Estadi'],
    at: [[41.36609, 2.15400], [41.36757, 2.15705], [41.36844, 2.15796], [41.37023, 2.15740], [41.37045, 2.15569], [41.37130, 2.15431], [41.37203, 2.15239], [41.36949, 2.14761], [41.36558, 2.14745]] },
  { id: 'lescorts', name: 'Camp Nou to Sants', text: 'A hard left round the ground. Save some brakes for the right into Numància.', rivals: 5, at: [[41.37986, 2.11901], [41.38030, 2.12497], [41.38313, 2.12922], [41.38562, 2.13654], [41.38073, 2.14217]] },
  { id: 'meridiana', name: 'Avinguda Meridiana', text: 'Sant Andreu to the Clot. Pick a lane before the road swings south at La Sagrera.', rivals: 7, at: [[41.43493, 2.18371], [41.42692, 2.18523], [41.41897, 2.18682], [41.41057, 2.18677]] },
  { id: 'poblenou', name: 'Three turns in Poblenou', text: 'Inland from the Fòrum. Left, left, right, then flat out down Pujades.', rivals: 5, at: [[41.40630, 2.21918], [41.41137, 2.21248], [41.41221, 2.20794], [41.40990, 2.20764], [41.40301, 2.20245]] },
  { id: 'guinardo', name: 'Across the Guinardó', text: 'Follow the curve of Maragall out of Horta. The tight bends come after the climb.', rivals: 5, at: [[41.42934, 2.16230], [41.42669, 2.17167], [41.42002, 2.17302], [41.41387, 2.16179]] },
  { id: 'gracia', name: 'Up to La Pedrera', text: 'Up Via Laietana, round Urquinaona and a last dash along Passeig de Gràcia.', rivals: 6, at: [[41.38150, 2.18198], [41.38773, 2.17374], [41.39229, 2.16995], [41.39543, 2.16468], [41.39602, 2.16012]] },
];
/** Euros for the first three. */
export const PRIZES = [300, 150, 75];

/** Who one meets at the start. car: a vehicle of src/traffic.js; skill: how much of the road's grip they dare to use. */
const DRIVERS = [
  { name: 'Quim, taxi 2214', home: 'granvia', trick: 'On Gran Via I pick my lane two lights ahead.', car: 'car_saloon', kit: 'nit', color: 0x242333, skill: .97, says: ['Night rate applies. Even at noon.', 'I know a way round. I always know a way round.'] },
  { name: 'Marta de Gràcia', home: 'gracia', trick: 'I can turn this little car on a tile in Gràcia.', car: 'car_small', kit: 'corall', color: 0xed1934, skill: .95, says: ['I gave up a parking space for this.', 'If you scratch it, you find me a new space.'] },
  { name: 'Nil, 19', home: 'meridiana', trick: 'On Meridiana I win the first fifty metres.', car: 'car_hatch', kit: 'brasa', color: 0xff6414, skill: .99, says: ['Does your mum know you have the car?', 'I passed the test on Tuesday.'] },
  { name: 'Doctora Puig', home: 'guinardo', trick: 'I know when to put my foot down on the climb to Guinardó.', car: 'car_saloon', kit: 'pols', color: 0xf6f5eb, skill: .96, says: ['I have a patient at the finish. He is early.', 'This will not hurt. Me.'] },
  { name: 'Àvia Rosario', home: 'montjuic', trick: 'Lift on those long Montjuïc bends and you’ll lose me, sweetheart.', car: 'car_hatch', kit: 'seda', color: 0x8531b9, skill: .98, says: ['I drove here before there were one-way streets.', 'Seat belt, sweetheart. I am not going to wait.'] },
  { name: 'Senyor Vilar', home: 'diagonal', trick: 'I save the battery for the long straights on Diagonal.', car: 'car_electric', kit: 'ona', color: 0x1354de, skill: .94, says: ['Eleven per cent battery. That is plenty for you.', 'I charge at home. And I win at home.'] },
  { name: 'Toni, parcels', home: 'lescorts', trick: 'I squeeze past delivery vans in Sants every morning.', car: 'car_saloon', kit: 'fletxa', color: 0xb6ed24, skill: .93, says: ['Your parcel gets there before you do.', 'Two hundred stops today. You are one of them.'] },
];
export const RIVALS = BCN ? DRIVERS : DRIVERS.map(r => ({ ...r, ...town.SEASON[r.kit] }));
