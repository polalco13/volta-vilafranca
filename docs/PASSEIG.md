# Passeig de Gràcia, house by house

The block between Gran Via and Carrer de la Diputació is not made by the wall shader. Every house is measured from photographs and is a landmark of its own, every shop on it is a store of its own, and lamps, trees, kerbs and terraces stand where the city's map has them. Reference date for all that changes: **September 2024**.

| Odd side, from Gran Via | Even side, from Gran Via |
|---|---|
| 13 Palau Marcet: Massimo Dutti, Guess, Oysho | 18: Swatch, Uniqlo |
| 15: FC Barcelona, Tommy Hilfiger | 20: Bel y Cía |
| 17: WeWork, Nike | 22: Mango Kids |
| 19 Borsa de Barcelona | 24 Casa Pere Llibre: Oassis, with its terrace; Hotel Praktik Èssens in the passage |
| 19 bis: Diesel | Passatge de Maria Canals: gate of El Nacional |
| | 26 Casa Antoni i Marc Rocamora: Arket |
| | 28: Five Guys, with its terrace |
| | 30: Zara Home |

## Where things are

- `src/passeig/frame.js` The frame of the street: `s` metres up from the middle of the Gran Via fountain, `t` metres to the right of the axis (even numbers positive). `front(side, from, to)` gives the place and direction of a front; `houses.js` has the fronts of the block from the Cadastre.
- `src/passeig/house.js` One house: stones with `add()`, painted things with `put()`, panes with `glass()`. Near it is a few meshes, far it goes into the slots that all landmarks share. `rise(share)` after the ground floor saves steps round the curves of the storeys above.
- `src/passeig/parts.js` Plates, arches, ashlar, windows, shutters, balusters, thin iron. Behind the panes of `casement()` stands the wall of a room, lit at night while somebody is in (`occupied()` in `src/kit.js`); what each house is for stands in `src/models/_purpose.js`. `letters.js` cuts solid letters from a font, `room.js` darkens what stands behind shop glass, `terrace.js` has tables and chairs.
- `src/models/` The houses, terraces and street things; the helpers of one house or thing stand in `src/passeig/` under its name (`marcet*`, `fifteen*`, `corner*`, `p20_*`, `lamp_*`, ...). `src/stores/` The shops: the house has the stone and the holes, the store has frames, glass, letters and the room. What goes through `dimmed()` of `room.js` keeps its own light by day and night, and the panes before it mirror the street.
- `src/passeig/roofs.js` What lies above the cornices, one list a house; `roof_things.js` builds it.
- `src/passeig/pavement.js` The ground: kerbs, side lanes level with the pavement, crossings. `paving.js` has its look for the shader, `markings.js` the paint and the lanes that traffic keeps to.
- `src/passeig/survey.js` What stands on it: trees, lamps, bench-lamps, benches, bins, planters, signs, covers. After a change here or in `pavement.js`, and after `tools/cells.mjs` has cut a new map, run `node tools/surveyed-street.mjs`, then `node tools/bake.mjs` with the cells it names.
- `src/tier.js` How fine a house is built, from the level of graphics. No. 26 is the trial of two things that only High and Ultra have: stone with the grain of scanned surfaces (`src/monument/skin.js`; its colour still comes from photographs, `tools/skins.py` makes the pictures) and carving traced from photographs (`relief()` of `src/passeig/ornament.js`, drawn in `tools/ornament/`). Such a house has `tiers` in its `meta` and names its `carving` to `house()`.
- `docs/passeig/` What is known. `block.json`: frame, shared sources, sections of 10 m. One file a house, and `street.json`, `street_kiosk.json`, `street_metro.json` and `street_lamp.json`: every statement with its sources and a grade: A observed, B confirmed by a second source, C inferred, D unknown or known to differ. `plots.json`: footprints, pavement levels and the heights at which the LiDAR of 2025 finds balconies and cornices.

## How to measure a house

The tools stand in `tools/survey/`. They work in a folder outside git, `work/gracia` or `$SURVEY`: `ref/` photographs, `cams/` solved cameras, `render/` pictures, `survey/` tables. They need Python with numpy, scipy, OpenCV and pyproj.

1. **Look.** `csearch.py "query"` and `cget.py dir "File title"` find and fetch Commons photographs with author, date and licence. `seen.py even 99.7 115.2 0 8 out.jpg` and `at.py s t height out.jpg` cut every street photograph of `survey/mly.json` (Mapillary metadata with solved poses) to a front or a thing. `sheet.py` makes a contact sheet. `ortho.py` turns an ICGC orthophotograph into the frame of the street.
2. **Solve the camera.** Give `solve()` in `cam.py` points with known places: the ends of the front from the Cadastre, slab heights from the LiDAR, the building line.
   ```python
   from cam import *
   feats, pts = {}, []
   def pt(name, place, px, py): feats[name] = place; pts.append([px, py, name])
   pt('left', [115.19, 30.06, (30, 9)], 302, 555)               # s, t, height above the sea; (value, spread) where it is only roughly known
   pt('slab', [(109, .3), (29.3, .15), (24.37 + 5.5, .05)], 456, 482)
   c, places = solve({'k': dict(size=(1024, 768), guess=[109, 17, 27, 42, 24, 0, 347], pts=pts)}, feats)   # s t height bearing pitch roll focal length in dots
   json.dump(c['k'], open('cams/p28_k.json', 'w'))
   ```
   Pictures on Commons are often straightened by their authors: then the pitch is 0 and the middle lies elsewhere (`shift`), or the height is squeezed. A camera that floats or lies underground is wrong however small the error.
3. **Square up.** `elev.py 28 cams/p28_k.json photo.jpg 0 12 0 118 0 15.5 out.png` shows the front as seen square on with rulers in metres. Things before the wall need their own plane: at 7 m from a wall, 10 cm of depth move a point at 18 m height by 20 cm.
4. **Build**, then `node tools/survey/try.mjs $PWD <model> out.png 1000x800 "0,9,30 > 0,11,0 @45"` for the model alone.
   Carving: `check.py trace view x0 x1 y0 y1 z out.jpg` in `tools/ornament/` shows a piece with a grid of centimetres, a function in `<house>.py` draws it with the chisels of `sculpt.py`, `check.py <house>` lays it beside the photograph, `node tools/ornament/pack.mjs <house>` makes the meshes and sheets of the game.
5. **Compare from the photograph's own place.** `tocams.py` turns solved cameras into cameras of the game, `node tools/survey/cap.mjs cams.json folder [--bare] [--time night] [--rain]` photographs the game, `match.py cam.json photo render out.jpg` puts photograph, render and overlay side by side. Correct and repeat. Keep one photograph aside for the end.
   `cfull.py` fetches the photographs at their full size. With them `bench.py list.json folder` shows any piece of a front as photograph and as game, square on and to scale, with the colour and the detail of both, and `drift.py 26a,26b folder` pairs thousands of places in both and prints how far each patch of the front is off, in centimetres; it needs torch and kornia. Views stand in `survey/views.json`.
6. Let somebody who did not build it compare it with the photographs again and list what differs, most visible first.
7. `node tools/monument.mjs <id>` works out the shade of nooks, for a house with `tiers` once for each, and `node tools/shade-far.mjs` the small file for the far version. Both again after every change of shape.

A house may have 160,000 triangles near, or 5,500 for each metre of front when that is more (`fronts` in its `meta`); the bench-lamp may have 45,000 (`hero`). `node tools/test.mjs models` checks it. `node tools/survey/perf.mjs cams.json --root <checkout>` measures frame time, calls, triangles and memory of a checkout at fixed cameras.
