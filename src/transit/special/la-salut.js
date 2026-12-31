// La Salut: daylight falls through an oval hole in the dark roof over the lifts; behind the gates a hall under a lantern of milky glass, and a long pale corridor. Below, galleries of steel with lines of light, and platforms of ribs and pierced silver sheets.
import { soldevila } from './clones/l10.js'; import { lantern } from './clones/l10-front.js';
export const { facts, halls } = soldevila({ sides: [1, -1], at: -4, r: 13.4, skylight: true, exit: 5, front: lantern });
