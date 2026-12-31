# La Font d'en Fargues

The hillside of villas in Horta-Guinardó has its garden walls: railings on plinths, high walls, low walls, clipped hedges, gates that open, and the trees behind them. Ported from my own game, [Barcelona Open City](https://barcelonaopencity.com).

![A railing by day, a hedge with its gate, the same street at night, the gardens from above](fargues-look.webp)

Search the map for `La Font d'en Fargues`. The pin stands in the road at 41.42575, 2.16507, 28 m from the middle of the neighbourhood (41.4260, 2.1650), which lies inside a block.

## What is real and what is not

- **Real:** the lines of the walls, which are the street fronts of the plots of the Catastro, and the places and heights of the garden trees, from the laser scan of the ICGC. Palms and evergreens were told apart from the scan and the aerial photographs.
- **Invented:** which plot has a railing and which a hedge, the colours, where the gates are, and the exact species of the trees. The types were modelled after photographs of the neighbourhood, not copied plot by plot.
- **Moved:** many streets of this game are wider than the plots leave room for. A wall that would stand in the road or in the way on the pavement moves into its garden, 6 m at most. Where there is no room, before a shop or a front door, across a path or against a house, it gives way. 12.8 of 16.8 km of walls stand, with 900 of 1,235 gates and 1,824 of 2,598 trees; 211 of the trees left out are ones this map already had.

The ground of the gardens is the one the map already had, and the houses keep the colours that `docs/FACADES.md` reads from photographs.

## On foot, by bike, by car

Walls stop everybody. A gate opens for her when she walks up to it, from either side, and closes behind her. A gate stops a bike that arrives at speed, and gives way once it stands there and pedals on; a car never opens one. Where the walls would shut something off that has no gate, there is a gap: 119 of them.

The pigeon can stand on walls and gates. They are listed in `world.fleets` as `garden_wall` with their height, for whatever else wants to know it. Hedges are not: they have no top to stand on.

## Files

| File | What |
| --- | --- |
| `src/fargues/index.js` | a part of the moving window; does nothing outside six cells. Collisions, gates, what is planted |
| `src/fargues/build.js` | the shapes, three for each cell; fetched with the walls when one of the six cells is built |
| `src/fargues/rules.js` | which plants give way to a wall or a gate; shared with the tool |
| `public/data/fargues.json` | walls and trees of each cell, 74 kB |
| `tools/fargues/` | makes that file: `make.mjs` reads the pack of the other game, `read.mjs` asks this game what stands there, `fit.mjs` puts one against the other and checks that every place that could be reached still can |

The ironwork is one flat sheet for each stretch. The shader works out which rods stand on it, and how wide a round rod looks from the side, so there are no pictures to load and nothing shimmers far away.

When the streets or houses here change, make the file again. The pack of the other game is not in this repository.
