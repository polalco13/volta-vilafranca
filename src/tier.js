/**
 * How finely the measured houses are made, from the level of graphics in the menu: 0 Low, 1 Medium, 2 High, 3 Ultra.
 * Builders of models read it when they start, so a house that stands keeps its tier until World.retier() brings it again. The worker that builds them gets it with every order.
 */
export const TIER = { level: 2 };
export const ULTRA = 3;
