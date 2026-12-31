# Tunnels

The two one-way bores under Plaça de Lesseps can be driven through, by the player's car and by the cars and vans of the traffic: down from Travessera de Dalt and out on Ronda del General Mitre, and back. All other tunnels are still left out (docs/MAP.md).

![Into the bore at night, among the traffic inside, and by day](tunnel-look.webp)

| File | What it does |
| --- | --- |
| `src/tunnel/lesseps.js` | The lines of the bores, from OpenStreetMap, and how long the approaches stay level |
| `src/tunnel/find.js` | Finds the streets that end and begin at the mouths. They are `streets.shut`: nobody is put down there. Adds one street a bore beyond `S.n`, which only `src/traffic.js` knows (`S.through`, `S.bores`) |
| `src/tunnel/bore.js` | The shape in numbers: `at(s, off)`, `find(x, z)`, `floor(s)`. No three.js |
| `src/tunnel/cut.js` | Cuts the ramps out of ground, kerbs and paint; `isOpen(x, z)` |
| `src/tunnel/build.js` | Draws ramps, walls, roof and lamps. The light inside is worked out once |
| `src/tunnel/level.js` | `apart(a, b)`: do two things on one spot of the map lie at different heights? |
| `src/tunnel/index.js` | Which bore the car is in, and what follows for road height, walls, camera and rain |

**Two roads over each other.** The simulation is flat and knows one road for each x, z. So a car is either in the street or in a bore (`tunnels.on`), and it changes only at a mouth. In a bore `Under.height` returns the bore's road, which lies below the flat town, and only the bore's walls count. Over the roof a car stays in the street.

**Who meets whom.** Everything in a bore or on its ramp has `bore`, and `below` as soon as the street above is out of reach. Whatever compares places on the map asks `apart()` first: vehicles, the player, cars knocked loose. Drivers use `ridersFor(v)` to see only riders on their own level. Pedestrians ignore vehicles below the street.

**Traffic.** Cars and vans turn in like into any street; buses, lorries and bicycles do not. Few would, so up to four a bore also start under the roof while the player is not in it (`place()`).

**Light.** Lamps and daylight are baked. The player's headlamp is added in the shader (`beam()` in `build.js`) with the sums three.js uses for a SpotLight, so that it goes on through the mouth.

**Shape.** The road is a string pulled tight between both streets and held down wherever a roof must fit. The steepest ramp has 15 %, because the approach streets on the map are short. Clear height is 4.1 m; the earth and slab above are at least .57 m thick. Depth, slope and width are estimates: OpenStreetMap gives only the line, the lanes and the height limit.

**Getting out** inside puts driver and car up in the nearest street. **R** puts the car back in the middle of its bore.

**Not there yet:** police, self-drive and route guidance do not use the tunnel. Bicycles and walkers are stopped at the ramps.

**Another tunnel** needs an entry in `BORES` whose ends meet one-way streets on the map. `RAMPS` in `cut.js` has room for two bores.
