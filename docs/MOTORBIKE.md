# Riding a motorbike

![A bend from the front and from behind, a foot down at the lights, and through her eyes](motorbike-look.webp)

On foot, stand beside a parked motorbike and press **E**. She wheels it out of its row, turns it into the lane, gets on and joins two wires. A scooter that has stopped in the traffic can be taken too: its rider steps off, unhurt and not amused, and calls the police. The keys are those of the car.

| Key | |
|---|---|
| E | take it; get off again, on any street and any pavement |
| W S | go; brake, and at a stop walk it backwards |
| A D | lean into the bend |
| Space | locks the rear wheel: it slides |
| V | from behind, or through her eyes |

Rows of three stand all over the Eixample and round Plaça de Catalunya, the nearest about 160 m from where the ride begins. There are three kinds:

| | Looks like | 0 to 50 | Top |
|---|---|---|---|
| scooter | the one in the traffic, `src/models/moto_scooter.js` | 3.0 s | 104 km/h |
| big scooter | the same, larger, with a tall screen | 2.7 s | 137 km/h |
| motorbike | an unfaired twin | 1.8 s | 201 km/h |

A blow of more than 34 km/h throws her off. She rolls over the road and gets up; nobody is hurt. The bike lies on its side, and E beside it picks it up. Left somewhere, it stands on its side stand until she is far away. Damage, chase, radio and boost are those of the cars. Instead of taxi fares there is [food to deliver](DELIVERY.md).

## How it rides

It has a small body of its own, `MotoBody`, with the interface of `CarBody`, so that the obstacles, the HUD, the engine and the police need not know the difference. The four wheels, springs and weight transfer of the car are a poor start for something that balances. Here the keys ask for a turn, the bike falls into the lean at which that turn and gravity agree (`atan(v² / r g)`), and it turns only as far as it leans. For a moment the front wheel points the other way, as on a real one. The lean ends at 34 to 44 degrees. It is 68 cm wide and passes between two waiting lanes.

## Files

| File in `src/drive/moto/` | What it does |
|---|---|
| `index.js` | which one is near, wheeling it out, getting on and off, the fall, what is left of a row |
| `body.js` | measures of the three kinds, the belt gearbox of the scooters, balance |
| `machines.js` | the shapes as one model with joints: bars, wheels, brake light, stand; where hands and feet go |
| `naked.js`, `shapes.js` | the motorbike, and the few shapes it is made of |
| `pose.js` | her aims in the saddle, getting on and off, pushing |
| `look.js` | draws one of them, with her or on its stand |

`body.js` and `index.js` come with the car code. The rest loads within 16 m of a row and is thrown away after a minute and a half without a motorbike.

A parked row is one model of three (`src/models/moto_parked.js`). When one is taken the row is drawn without it (`without`), with posts of its own, and is whole again when she is 150 m away.

Other players see the scooter of the traffic, with its own rider and in the nearest paint, whichever kind she rides. It takes a free place in the list of cars (`convoy.js`), so no byte more is sent; a game from before this change draws the Tesla instead.

## What is invented

The makes, the plates, the figures, and that anybody leaves a motorbike without a steering lock. She wears her cycling helmet. The motorbike and the way it leans are ported from my own game, Barcelona Open City; all of it is code, with no new files to license.
