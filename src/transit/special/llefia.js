// Llefià: ring over ring of steel galleries, each with its line of light, round six big lifts; the platforms are like the inside of an aircraft. The hall at the top is a round house on the street, its band of windows bends along the whole front.
import { soldevila } from './clones/l10.js'; import { gallery } from './clones/l10-front.js';
export const { facts, halls } = soldevila({ sides: [1, -1], at: 4, r: 12.5, exit: 5, front: gallery });
