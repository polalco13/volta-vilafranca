# Vil·la Lorda

A modern luxury house above Pedralbes that anybody may walk into. **The house is invented.** What is real is the ground: an empty plot of about 45 by 50 m on the hillside above a bend of the Avinguda de la Mare de Déu de Lorda, its slope of 13 m, the street and the view. The welcome on the steps, the album and the pin on the map all say so. No real address, owner or project is meant.

![The house from the avenue, the pool, the hall, and the house at night](villa-pedralbes-look.webp)

## A visit

Open the map with M, search for `Lorda` and start there, or ride up the avenue. On foot, go up the steps by the bronze gate. There is no door to press and no cut: the city goes on round her.

- garden terrace with olives and a long pond, 5.6 m above the foot of the steps
- main terrace, 12.6 m up: a pool of 32 m that runs over its edge (she can wade in it), loungers, a fire, a summer table
- glass hall: fireplace, sofas, kitchen, a table for twelve, a grand piano. E sits down; at the piano she plays
- up the oak stairs: three bedrooms, a dressing room, a bath by the window and the balcony over the pool

## Files

| File | What |
| --- | --- |
| `src/villa/plan.js` | the measures of plot, house and floors, the hill under it, what stops her, where to sit. No three.js, so model, game and node tools share it |
| `src/models/vila_lorda.js` | the outside as an ordinary landmark, near and far |
| `src/villa/house.js` | what any open house does: brings the rooms at 150 m and drops them at 230 m, plants the trees, puts her on the floors at the gate and back on the street, seats. Casa dels Tarongers uses it too |
| `src/villa/index.js` | what is this house's own: its text, its trees, its gate |
| `src/villa/rooms.js`, `furniture.js`, `picture.js` | the inside, its pieces, and the one picture that marble, rugs and paintings share. All drawn in code |

## How it works

- Positions are `u` metres along the avenue, `w` metres uphill and a height above the foot of the steps. `toWorld` and `toHouse` change between that and the map.
- The plot is not levelled. The terraces stand on walls that go down into the slope; `HILL` in the plan holds the ground they meet. After a change of `land.json` read it again.
- The model stands on the lowest corner of the plot, so `src/footing.js` adds nothing. `solid` stops bikes along the plot, with a dent at the steps.
- `floors.outside` tells `src/transit/below.js` to go on drawing the street while she stands on floors of true height.
- Lamps cost no lights: `rooms.js` works out once how much of their light reaches each corner and stores it where `uber()` keeps the glow of a lamp. It shows after dark.
- `garden()` clears the trees of the woods from the plot before anything grows.

## Left out

Buying the house, saved games, the garage behind the gate and the helicopter of the original. The pad on the roof is only paint.

Ported from my own game, [Barcelona Open City](https://barcelonaopencity.com): layout, measures and furnishing. Shapes, pictures and light were made again for Volta; no model or texture was copied.
