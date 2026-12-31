import { front } from './frame.js';

/** The fronts of the block between Gran Via and Carrer de la Diputació by house number, from the Cadastre. */
export const FRONTS = {
  13: front('odd', 38.0, 59.6),
  15: front('odd', 59.6, 76.65),
  17: front('odd', 76.65, 99.48),
  19: front('odd', 99.48, 129.24),
  18: front('even', 40.07, 50.63),
  20: front('even', 50.63, 67.29),
  22: front('even', 67.29, 75.54),
  24: front('even', 75.54, 85.61),
  26: front('even', 89.7, 99.73),
  28: front('even', 99.73, 115.19),
  30: front('even', 115.19, 122.89),
};
