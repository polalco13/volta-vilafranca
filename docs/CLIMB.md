# Climbing, and ladders to the roofs

On foot, Space before a parked car, a van's bonnet, a cabinet or a charging point climbs onto it; before a bench or a litter bin it goes over without stopping. With nothing to climb it is the jump it always was. Two hundred houses have an iron ladder on a blank wall: walk into it to take hold.

![Over a bench, onto a parked car, up a ladder and on the roof](climb-look.webp)

| | |
|---|---|
| Space (A on a pad) | up, over, onto a ladder in reach, or jump |
| W, S (RT, LT) | up and down the ladder. At the edge W steps onto the roof; walk back to the ladder, forwards or backwards, to go down |
| Space on a ladder | below 2.5 m: jump off |
| R | back to the street, from a car roof, a ladder or a house |

**Where.** Everywhere on foot. Ladders are in `public/data/ladders.json`, at least 95 m apart, 3 to 27 m high; one is in Carrer de Joaquín Costa, near Carrer del Peu de la Creu.

**What can be climbed.** Edges .5 to 2.2 m over her feet, 1 m before her and further at a run. A thing less than .9 m deep and 1.15 m high is vaulted if the other side is free ground. Never climbed: people and whatever they sit on, anything that belongs to the traffic, moving or not, bikes, café tables, boats, houses, hedges. Walls and plinths of landmarks have no height in the game, so she cannot climb those either.

| File in `src/climb/` | |
|---|---|
| `index.js` | the light part; loads the rest the first time she is on foot |
| `rules.js` | sizes and times, what to do about an obstacle, the way of her feet; the ladder. No three.js, no game |
| `look.js` | what stands near her, from the solid shapes of the pigeon's world; the top of a thing as a floor |
| `body.js` | the climber: a carrier of `src/play/foot.js`, one in the flat town, one in true heights for the houses |
| `poses.js` | hands on the edge or on the rungs |
| `ladders.js` | the ladders near her, and whether house and roof are still there |

The roof under her feet is `src/jump/roof.js`: she cannot walk off it. Things are looked for when Space is pressed; the shapes round her are made before that, at most .8 ms in a picture.

**The list of ladders** is made by `tools/ladders.mjs` from the houses as the game builds them: a blank wall down to a pavement that is open to a street, no door, post, tree or furniture before it, a flat roof of at least 30 m² behind. Make it again when the houses change. A ladder whose wall or roof is gone is not shown.

**Invented:** the ladders. Real houses of Barcelona have few of them on the street side.
