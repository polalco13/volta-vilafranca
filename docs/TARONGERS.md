# Casa dels Tarongers

A Mediterranean villa with an orange-tree courtyard and a pool, open to visitors. **The house is invented.** What is real is the ground: an empty plot on the Avinguda de Pearson in Pedralbes. The welcome at the gate and the pin on the map say so. No real address, owner or project is meant.

![The house by the pool, the living room, the main bedroom, and the front at night](tarongers-look.webp)

## A visit

Open the map with M, search for `Tarongers` and start there. On foot, go up the steps between the iron gates. The front door stands open and there is no cut: the city goes on round her.

- courtyard: seven orange trees in clay pots, a fountain, a pergola with bougainvillea, a pool one can wade in, loungers
- porch with three arches, a table for breakfast under one of them
- ground floor: hall, living room with a fireplace, music corner with a piano, study, dining room, kitchen, winter garden
- up the tiled stairs: a sitting room, two bedrooms with a bath and a desk, and the balcony over the porch
- E sits down; at the piano she plays

## Files

| File | What |
| --- | --- |
| `src/tarongers/plan.js` | measures of plot, house, pool and trees, without three.js, so model, game and node tools share it |
| `src/models/casa_tarongers.js` | the outside and the garden as an ordinary landmark, near and far |
| `src/tarongers/index.js` | the text, the gate and the trees of this house. The rest is `src/villa/house.js`, shared with [Vil·la Lorda](VILLA.md) |
| `src/tarongers/rooms.js` | puts the rooms together; loaded at 150 m, dropped at 230 m |
| `shell.js`, `ground.js`, `first.js`, `porch.js`, `furniture.js` | walls and stairs, the rooms of each floor, the porch, single pieces |
| `pile.js`, `paint.js`, `finish.js` | shapes gathered into few meshes, the painted tiles, cloths and pictures, the materials and the light in the rooms |
| `src/tarongers/floors.js` | where one walks, what stands in the way, where one sits |

## How it works

- Positions are `u` metres to the right along the avenue, `w` metres into the plot and a height above the terrace. `toWorld` and `toHouse` change between that and the map.
- The plot falls 4 m to the back. The terrace is level and stands on walls; the model stands on the lowest corner of the plot.
- The light of the city knows streets, not rooms. The materials in `finish.js` work out their own: rows of windows that hand on the sky, and the lamps of the floor one is on. The sun still falls through the real windows, with its shadows.
- All that is plain shares one material, whose corners carry colour, roughness, metal and glow. Small things are drawn within 30 m, and indoors only those of the floor one is on.
- Every texture is painted in code. No file was used.

## Other than in the original

- The pool is 1.5 m deep, not 2.05: below that lies the real slope.
- Left out: the sign of the estate agency at the gate. How one buys the house: [AGENCY.md](AGENCY.md).

Ported from my own game, [Barcelona Open City](https://barcelonaopencity.com): name, place, layout, measures and furnishing.
