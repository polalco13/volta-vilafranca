# Light, air and the picture

Every lit material takes part without being changed. three.js builds all its lit shaders from the same text blocks (`THREE.ShaderChunk`); `src/light/chunks.js` rewrites those blocks once, before anything compiles. Use ordinary `MeshStandardMaterial` or `MeshPhysicalMaterial`, with or without `onBeforeCompile`, and you get all of this.

## What there is
- **Town map** (`src/light/town.js`): 2.56 m per spot, as wide as the window of cells and wrapping round, made on the graphics card cell by cell from the houses (drawn by `src/cells-worker.js`), the lamps, trees and streets. Five layers: sky seen at 1.5 m, sky seen at 14 m, bounced sun (rgb) with the height of shade (a), lamps and shop windows, wall colour (rgb) with height (a). Only the sun layer is redone when the hour changes, a slice per frame.
- **Skylight** is dimmed by what the roofs hide, by direction. What the walls hide comes back as bounced light, warm beside sunny brick.
- **Sun shadows**: sharp at the foot, softer the further the shade has travelled. What stands still is drawn once and kept, what moves has a small picture of its own every frame; see "Shadows that are kept".
- **Mirrors**: anything with roughness under .45 walks over the town map, so glass and the coat on car paint show dark buildings below the skyline and sky above it. Wet ground also mirrors the picture itself (screen space).
- **Haze**: per metre (`fog` in `TIMES`), counted more for the first kilometre, so that the far end of an avenue is paler than its near one, thinner with height, brighter towards the sun, same colour as the bottom of the sky.
- **Mist under the trees** (`src/light/mist.js`): where the woods are closed (share of 40 m squares with a tree over 5 m, from `woods.json`) a mist some 7 m deep lies on the ground and drifts. Sun that comes through a gap in the leaves draws a ray in it. The ray grows weaker on its way down and with its distance from the eye, until only mist is left. It thins out for an eye between 15 and 45 m up. High quality only, like all sun in the air; the film has none.
- **Distance** (`distant` in `chunks.js`): before the haze is laid over it, everything far off loses colour (up to 65 %) and is drawn towards a blue air (up to 42 %), which lifts its shade and dims its sunny side. It starts about 120 m away and grows gently over some kilometres; seen from a height the air is thinner, as for the haze. The haze still comes last, so the farthest things meet the bottom of the sky without an edge. `Sky.distance` sets the colour (the horizon turned half way to `zen`, as bright as the horizon) and the strength in `L.lFar`: full on a dry day, about a third at night so that lit windows carry, half in rain. Metro and rooms set it to nought.
- **Finishing** (`src/light/finish.js`): corner shade and contact shadows, mirrors, sun in the air, the memory of the pictures before, streaks of motion, glow, an eye that adapts, the camera's curve, sharpening, a slightly soft and fringed lens edge, grain in the dark only. See "From the scene to the screen".
- **The camera's curve** (`film` in `finish.js`): AgX colours, but its flat curve is replaced by an S: scene grey .25 lands in the middle, sunlit stone at .85 to .95, black is black. Alone, the sky is held back by up to 1.6 times (a low-resolution copy of the glow says by how much), as a phone does by joining two exposures; round the sun it still burns out. Deep shade is opened in the same way by day, up to 3.2 times (`develop` in `finish.js`; `open` in `look` says how much of it). In a shaded street the eye opens up to 2.3 times and sunny walls go nearly white.
- **Sky picture** (`photo` part of the dome in `sky.js`): `sky-*.webp` holds the colours in eight bits, `sky-*-hdr.webp` how many times brighter the real sky is there (`tools/hdri.mjs` works it out from the HDRI of Poly Haven, up to 30 times beside the sun). Together they light the town and stand in every mirror (`around.js`); to the eye the brightest parts are shown a little held back. The disc of the sun is not in them: that is the game's own light. Air near the horizon is paled in the colour of the hour, and the sky whitens towards the sun. In rain the picture is flattened by half and brightened: a true overcast is the brightest thing in the street and nearly even. Only what is seen, not what lights the town.
- **Lamp light has a side** (`side` in `chunks.js`): the lamp map is read 2.4 m in front of a surface and 2.4 m behind it, so faces, coats and cars have a bright and a dark side at night. One more texture read, night only.
- **Corner shade** is stronger than measured (power 2.1 by day, 2.8 at night in `compose`), so that feet and tyres stand on the ground where no sun or lamp throws a shadow.
- **Glowing things at night** are raised in `chunks.js` by up to about 2.4 times. Very dark parts are left dark, or a shop window turns into flat paper, and pure colours (pink wheel, tail lamps) are hardly raised.

- **Lamps of vehicles** (`src/light/beams.js`): one draw of flat patches on the road, two dipped beams in front of each vehicle and a red one behind, brighter on the brake. They multiply the picture, so road grain and paint stay. Night only; `main.js` hands over the traffic with `sky.cars`.
- **Birds** have their own rules (`src/pigeon/light.js`), for the lamps are below them: up to 2.6 m the light of the street as for everybody, above it more and more from below, falling off with height, with moonlight on the back and a warm edge underneath. One's own bird must be told the height of the land (`standsOn`), or the shader thinks that it stands on the pavement and lights it white.
- **Leaves** take light from the lamp map from below at night, and light thrown back by sunny ground by day (`LIGHT` in `src/green/mat.js`).

## The rhythm of the lights
`src/light/rhythm.js` says how many people are at home, up, cooking or in bed at this hour, and what is open. `src/play/day.js` hands it the hour twice a second (`beat`). The film stays at 21:30.

- **The figures** are what people in the city of Barcelona do at the start of each hour: Idescat, *Enquesta de l'ús del temps* 2024, table 22033. The survey does not ask when shops, bars, signs and office cleaners put their lights out: `SHOPS`, `BARS`, `SIGNS` and `CLEANERS` are estimates.
- **A home** is a number that all windows of one flat share. From it follow the hours at which its people come home, go to bed and get up, so a flat goes dark together. Each window is also a room (`roomOf`): living rooms are lit while somebody is up, kitchens mostly at mealtimes, bedrooms round bedtime and on waking. At dusk every lamp comes on at its own degree of darkness (`darkEnough`).
- **Lamps**: which of them burn follows the hour too (`uIndoors`): ceiling lamps at dinner, screens and small lamps later, the bedside lamp last. See "Lamps in homes".
- **In a shader** put `RHYTHM` on lines of its own and ask `atHome(home, room, id)` or `atWork(storey, id)`. Every lit material already has the three uniforms. Far houses (`horizon.js`) only take the mean share, `uWake.w`.
- **Shops** go dark or let the shutter down when they close. Their light on the pavement lies in the town map, which is drawn again, a cell at a time, when enough of them have closed (`Town.tick`).
- **Always on**: street lamps, vehicles, floodlit landmarks and the doors of houses. Late at night traffic thins out to three in ten (`city.traffic`) and people on foot to one in twenty (`city.walkers`); racers and police are not counted in it.
- **To check it**: `node tools/night.mjs out.png "lat,lon,y,yaw,pitch,fov"` photographs a place with no light, with every window lit and through the night, and counts the lit windows. Take a view from above: from the pavement trees and passers-by spoil the count.

## Lamps in homes
![Four views at 21:30: a front level with its windows, a narrow street, the roofs and an avenue](night-windows-look.webp)

Behind a window stands one of 23 furnished rooms, lit by lamps that differ from flat to flat. No light is worked out while the game runs.

- **The trick**: light adds up. `tools/blender/rooms.py` models the rooms and bakes each as its *paint* (colours without light) and its *lamps* (the light of three lamps, one in each of red, green and blue: 0 ceiling, 1 floor, wall or bedside lamp, 2 screen or strip). The game multiplies each lamp by a colour and a strength and adds them up: one more look at a picture for any mix of filament bulbs, warm to cold LEDs, old tubes, coloured strips and television. Alpha holds how deep each dot lies and where the walls may be painted anew.

  ![The rooms: paint alone, ceiling lamp, small lamp and screen alone, then all of them, then a late evening](night-rooms-look.webp)

- **What a building is for** (`PURPOSE` in `src/facade/rooms.js`) comes from the Cadastre and OpenStreetMap: see "What the buildings are for" in [MAP.md](MAP.md). It decides the rooms (`MAKEUP`) and the hours (`atPlace()` in `rhythm.js`): schools empty at five, wards never go dark, hotel guests put their lights out one by one. **How old it is** (`ERA`) picks among the rooms of a home: patterned tiles and cornices before 1940, plain rooms since.

  ![At 18:00 and 21:00: a hospital, the sales floors of a shop, offices, a hotel](rooms-by-use-look.webp)

- **A room fits its window.** The wall knows the height of the sill and of the storey, and the room takes both. The *shape* of the window (`SHAPE`, `shapeOf()`) decides what a home shows: small ones are bathrooms, those with a sill bedrooms, kitchens or studies, those down to the floor living rooms or bedrooms. Two neighbouring windows of a flat may look into *one* room 7 m wide (`spanOf()`), and offices, classrooms and shops of all sorts run behind as many windows as 7 m hold, or behind a whole front of glass.
- **Files**: `src/facade/rooms.js` lists the rooms and holds the sums that JavaScript and the shaders must agree on, `src/facade/homes.js` fetches and draws them, `lampsOf()` and `lampsAt()` there choose the lamps. `gLamp`, `gSide`, `gScreen` are then the *mean* light of each, for every picture is scaled to a mean of 1.
- **By size on the screen, not by mode**: from a dot of about 3 cm (a window some 36 dots wide) `homeRoom()` follows the view into the picture by its depth, so that furniture shifts as one moves past. Farther off a window has one colour, the smallest copy of the same picture under the same lamps (`homeMean()`), so nothing jumps on the way. The far town only takes the mix of bulb colours.
- **Glazed bays** are real glass that stands before the wall (`relief.js`): each pane carries the numbers of the window behind it (`windowAt()`) and its own place in the room, so `glazed()` looks past it into the very room that the windows beside it show.
- **Light that leaves the window** (`windowLight()`) falls on the thickness of the wall, and on the floor and the rail of a balcony. A balcony is another mesh than the wall: `windowAt()` in `relief.js` gives it the numbers of its flat and room and the shape of its window, worked out in whole numbers on both sides. On the pavement an upstairs window adds about 0.2 lux to the ten or more of the street lamps, so that is left out.
- **Rooms are fetched** at the first dark hour, some 620 KB, and take 42 MB on the graphics card, a quarter of that at Medium. Low never shows or fetches them. Until they are here, and in the film, windows show the plain room of `roomLook()`.
- **A new room**: write a function with `@room` in `rooms.py`, add its line to `ROOMS` in `rooms.js` beside its kind, run `blender -b --factory-startup -P tools/blender/rooms.py -- <name>` and `node tools/rooms.mjs`, and look at `work/rooms/sheet.png`. Only shapes of our own: no maker's furniture, no brands.

## From the scene to the screen
`Finish.picture` does this for every picture. Each step has a file of its own in `src/light/`.

| step | file | what it does |
|---|---|---|
| world | `finish.js`, `motion.js` | draws the scene once into three pictures: light; which way a surface faces, how rough it is and how strongly it mirrors; how far it has moved by itself. The eye is shaken by part of a dot |
| openness | `shade.js` | corner shade from the true faces of things, and the last hand's breadth of the way to the sun |
| mirrors | `gloss.js` | follows the mirrored view of everything with a roughness under .6 through the picture; what it does not meet stays as the material worked it out |
| sun in the air | `shafts.js`, `mist.js` | walks along the view through the kept shadows, leaves and all within 38 m; `air` in `look` says how thick it is. Under the trees of the woods it also lays on the mist |
| join | `compose` in `finish.js` | lays the three over the light, and notes in the alpha what the memory asks about each dot (`NOTE` in `steady.js`): this picture has fewer dots than the finished one, so it is cheaper here |
| memory | `steady.js` | lays the picture over the ones before, each thing along the way it has moved. Smooths edges, evens out every scatter, and brings the picture up to the size of the screen |
| photo camera | `lens.js` | only while the camera is up: sharp where the middle of the picture is, soft before and behind |
| streaks | `smear.js` | what an open shutter sees, 180 degrees at 60 pictures a second and never longer than 2.2 hundredths of the picture's height. Off in the menu, and from the start for whoever asks their computer for less motion |
| print | `develop`, `mEnd` | glow, eye, curve; then writing (`writing.js`); sharpness, grain |

- **Three sizes** (`quality` in `src/main.js`). The *world* is drawn small, with one sample a dot: `share` x `dpr` dots to a CSS pixel. The memory brings it up to the *finished picture*: `out` dots to a CSS pixel (High: all that the screen has, Medium 1.5, Low 0.8). On Low, a 1920 × 1080 screen draws the world at 1018 × 572 and finishes it at 1536 × 864. The *canvas* has every dot of the screen at every level, so the browser never stretches it and a change of level never wipes it. `src/screen.js` counts the dots. A finished picture stops at 3840 x 2160 dots; only Ultra, which draws the world at full size too, goes beyond. Phones keep a canvas of one dot to a CSS pixel, to save memory.

  ![Low at 1920 × 1080: the same view at the old size (left) and the smaller size (right)](low-frame-size.webp)

  ![Left before, right after: a street and the map on a screen of 2 dots to a CSS pixel. Below: rain on Low and Ultra before, then on Low and Ultra after](crisp-look.webp)

- **What is measured in dots** (points, hairs) goes by `U.uTall`, the height of the picture that the world is drawn into, never by the canvas: that one is larger.
- **How things say that they have moved.** Nothing to do for a mesh, an `InstancedMesh` or a skinned body: `motion.js` compares their places from picture to picture and hands the step to the shader in two attributes, `lGoA` and `lGoB`, which nobody else may use (places 14 and 15). A shader that puts its vertices somewhere by itself says `#define MOVE_OWN` and sets `vec3 moveOwn`, the step in metres, before `<project_vertex>` (`src/people/crowd.js`). Leaves in the wind say nothing: the memory bends itself to them.
- **Writing that hangs in the world** (names over riders) is not drawn with the world: `writingOf(scene).add(mesh)` with `ink(map)` as its material (`src/light/writing.js`). It comes over the finished picture, at full size, and what stands before it hides it. Whatever is see-through and leaves no depth is smeared along the way of the wall behind it; if it need not be see-through against its own back, let it write depth.
- **What is thinner than a dot** (bars of a railing far off) says `#define THIN`, gives its share of the dot as alpha and uses `alphaToCoverage`. There is one sample a dot, so `chunks.js` scatters it over the pictures, and the memory lets its colour stand if it is seen within two dots. Never scatter it with `gl_FragCoord` alone: a pattern that stands still leaves dots.
- **Rain** (`src/light/rain.js`): one streak a drop, as long as an exposure of 1/45 s and as wide as the drop looks. A streak thinner than 1.8 dots is drawn wider and weaker, so rain and sparks look the same at every quality. Streaks lean towards where the eye is going and take the light of the lamp map at night.
- **What is gone in the next picture** (rain, sparks) writes `pc_face = vec4(0., 0., -1., 1.)` inside `#ifdef MANY_OUT`, or the memory wipes it out.
- **The film and every stage of its own** (workshop, samples) have no memory: `finish.remembers` is false, edges are smoothed by samples, each picture stands alone and comes out the same every time.

## Shadows that are kept
`src/light/kept.js` holds pictures of all that stands still, one over the other in a single depth texture (`lKept`), so that a shader needs one texture unit for all of them. They lie round the rider, whichever way one looks:

| picture | half its width | a dot (high) | holds |
|---|---|---|---|
| near | 38 m | 2 cm | houses, mouldings, stores, landmarks, street furniture, parked cars, in the near model |
| leaves | 38 m | 2 cm | trees and shrubs, hanging as without wind; the shader moves the place where it looks, in the same gusts |
| middle | 132 m | 6 cm | all of that in the light model |
| far | 620 m | 30 cm | plain walls (`Walls` in `town.js`); past it the town map |

- **When a picture is drawn again**: the rider has gone a fifth of its half width; something in it has come or gone (`Casters.list().key`, looked at every 12 frames); the sun has moved on; or the eye has climbed (`CLIMB`: then near and middle are 2, 4, 6 times as wide). It is drawn unseen into a free layer, in batches of about `TRIS` triangles or `DRAWS` shapes, larger when the rider approaches the edge, and swapped when it is whole. If only the place has changed, old and new agree dot for dot (the pictures lie on a fixed grid) and the swap is not seen; otherwise they change over in .6 s.
- **The sun moves on every ten minutes of the city's clock** (`STEP_MS` in `src/play/day.js`), about 2.5 degrees. `Sky.lean` asks for pictures for the new place, and when they are whole, shadows, bounced light (`Town.drift`, `ease`), the light on the walls, the disc and the photograph go over together in four seconds.
- **A new light** (`Sky.change`) draws them while the sun goes out; it stays out until they are whole.
- **A new place** (map, metro, door): everything at once, in the first frame.
- **What stands still** is decided in `src/light/casters.js`. It does not ask what is in sight. Whoever hides a thing that the eye cannot see does it with layers, never with `visible`: `visible` says that this thing, in this detail, exists.
- Moving shadows update on every ride frame at every quality. Skipping a frame on Low can leave the rider’s shadow several metres behind after a stall.
- **What moves** is everything in the scene that `mark()` does not know. A new system that stands still works without a change, but costs its triangles every frame until it is listed there. A model whose `animate(J, t)` takes the time counts as moving in its joints and as still in its root.
- **How a dot asks**: the place itself and four round it. Where all five agree, that is the answer; only in a soft edge comes the search for how far off the thing is (12 looks) and the soft look itself (14). First the houses, then the leaves, then the middle or the far picture, last what moves: a dot in the shade of a house stops after five.
- Above 150 m, and in the film, the one picture of the sun holds everything, as it did before 26 Dec.

With traffic on High, the shadow pass drew 0.18–0.28 million triangles per frame at rest across four locations. On a 60 km/h ride along Passeig de Gràcia it averaged 0.43 million including updates. Nine 16-bit depth layers use 302 MB on High, 170 MB on Medium and 75 MB on Low.

## The mirror of the water
![Before on the left, after on the right: yachts, the sailing clubs, the pond of the Ciutadella](water-look.webp)

`src/road/reflection.js` draws the town once more from an eye under the water, before the picture itself. The sea, the harbour and the ponds read it (`PLANAR`, used in `src/road/water.js`), so they also show what stands outside the picture.

- **One picture, one height of water.** It goes to the sheet that fills most of the view (`largest`) and fades over when that changes. Other water, and all water on Low, on phones, in the film and from more than 40 m up, keeps the older way: `mirror()` in `src/road/shade.js`, which looks through the last picture.
- **Ripples.** The alpha of the picture holds one over the distance. The shader follows the rippled ray to that distance, so a far house sways more than a hull at its own waterline. Ripples too small to see draw the reflection out upright.
- **Cost.** It is drawn in every other picture, at half the width on High and a third on Medium. The water looks it up by true places, so it holds for the next picture. A fast eye (`STRIDE`, `SWING`) gets a new one at once. Size hardly matters; the number of things does. `look` leaves out what is small, what lies flat on the ground and what stays below the far shore.
- **No water in sight, no mirror.** The graphics card is asked whether any dot of a sheet was seen (`watch`). For that the water is drawn after the quays and hulls (`renderOrder` 1).
- Whoever adds a material that lies flat on the ground puts it into `flat` of `src/ground.js`. A new sheet of water needs `userData.sheets` and a place in `ground.waters`.

## From one light to the next
`Sky.set(key, rain)` changes at once (loading, film, tools). `Sky.change(key, rain)` takes 1.3 s and is what the game uses once it is seen; while a tool holds the game it is the same as `set`.
- `put()` lays a light on everything but the sky's photograph; `between()` mixes two lights. The sun goes out in one place before it comes up in the other. To sweep it over the city sent flashes of sunshine through every street.
- The photograph (`src/light/pictures.js`) is unpacked beside the game and handed to the card in eight strips, one a frame. `Sky.prepare()` fetches all five files once the ride runs (half a megabyte).
- The light from all round (`src/light/around.js`) is one texture for good, into which the new one is blended. A new texture makes three.js go through the shaders of all materials.
- The shade of the town is worked out beside it and swapped when the sun is out (`Town.hurry`).
- Whatever begins or ends at a value of `uNight` or `uWet` must begin at nought there, or it jumps.

Cost, measured one by one at 1280 x 720 on the card: 2 to 3 ms once at the start, then about 1 ms a frame until it is over; nothing afterwards.

## Knobs
- `TIMES` in `src/sky.js`, one line per hour: `si` sun, `amb` skylight, `exp` exposure, `fog` haze; `look`: `air` sun in the air, `mist` mist under the trees (`MIST` in `finish.js` is how much of the light a metre of it takes, `MIST_DEEP` in `mist.js` how deep it lies), `open` how far deep shade is opened, `con` contrast (slope of the curve; 1.8 is a phone, 1.5 is soft), `sat` colour, `cool` blue in shade, `warm` in light, `bloom` glow, `key` how bright the eye wants the street.
- Distance: in `distant`, 300 is where it starts and 3200 how slowly it grows (both in the metres of `hazeDepth`, which count the first kilometre more), .65 the loss of colour, .42 the blue air.
- `L` in `chunks.js`: shared uniforms. `lQ` = soft sun (3 high, 1 plain), far shadows, building mirrors, bounce strength. Where the kept shadows lie stands in a block of its own (`Keep`, written by `Kept.lay` and `tell`), so that no shader has to be told one by one. Rain scales the sun and sky in `Sky.set`.
- Lamp brightness, colour and reach: `lampLight` in `town.js`.
- Quality: high = all; medium = plain shadow edges, no contact shadows, no sun in the air, mirrors only in the rain, the rest on; low = no corner shade, mirrors or streaks. The eye works at every level, so a change of level does not change how bright the street is. All three have the memory, so that all have smooth edges. The kept pictures are as large as the sun's own: 4096, 3072, 2048 dots.

## Taking part
- **Glowing things** (lamps, signs, windows): write to `totalEmissiveRadiance`, 1 to 4 at night. They glow and appear in wet roads, but do not light their surroundings.
- **Things that light their surroundings**: add them to the lamp list. `sky.raise(pack, bounds, lamps, trees, streets)` in `main.js` takes any `{x, z}`; join extra lamps to `props.K.lamp` there. Shop buildings (`use` over 0 in the map data) spill light already. Never add a real light or toggle one: that rebuilds every shader.
- **Shiny things**: set a true roughness; under .45 mirrors buildings and costs eight texture reads a pixel. Use .5 or more for cloth, skin and stone.
- **Wet ground**: flat, facing up, below .6 m. Lower roughness mirrors more.
- **Custom `ShaderMaterial`**: write plain linear light, alpha 1 if solid. With `fog: true` and the fog chunks you must also add `...L` to the uniforms, or there is no sun glow in your haze.

## Traps
- Inside `Finish.picture` the camera is lifted by the height of the land. Ask `high` how far the eye is above the street, never `camera.position.y`: with that, sun in the air was missing on every hill over 150 m.
- Never read a canvas back from the graphics card while the game runs: `getImageData` waits for everything before it, up to .08 s. Ask for the canvas with `willReadFrequently`.
- A cube camera looks out mirrored: what surrounds it is taken for out of sight. Set `frustumCulled = false`. And three.js does not scale the window to the size of the picture that is drawn into.
- Compare a change of the light with the film: `node tools/film.mjs still "sea@1" "carmel@2" ...` gives the same picture every time, to the last point.
- `horizon.js` stops the sun's shadow map above 60 m and starts it again only if a frame falls between 20 and 60 m. After a jump from the air to the street (map or tests) no person, car, tree or lamp cast a shadow. `Sky.follow` now starts it again itself. Pictures taken before 23 Dec lack sun shadows, and timings taken before then lack their cost.
- Whatever a shared text block says twice stands twice in 400 shaders, and a first visitor waits for it: the first version of the kept shadows, with four copies of each search, made all shaders take half as long again. Keep each search inside one loop, and measure with a shader the computer has never seen (write a new number into it).
- A renderer of its own that draws lit things with shadows (a workshop, a sample) must call `shadeless(renderer)` once; `Sky` does it. Binding point 0 for uniform blocks belongs to `Keep`.
- In shaders, every loop needs a fixed length. A loop that ended at a uniform cost 7 to 10 ms a frame here. Switch work off with an `if` around the loop instead.
- Names starting `l` plus a capital (`lW`, `lN`, `lV`, `lSky`) are taken inside lit shaders. `lW` and `lN` (world place and normal) can be used after `lights_fragment_begin`.
- A target that the world is drawn into must be made with `alike()` of `finish.js`. With other pictures in it the driver builds every pipeline anew, and the game stands still.
- Every fragment shader gets its two further outputs from `manyOutputs` in `motion.js`, on the way to the graphics card. `new Finish` must therefore come before the first shader. Blended things leave them alone by writing noughts with alpha nought.
- A scatter that stays the same from picture to picture does not even out in the memory. Inside lit shaders take `lGrain(lDot)`, which changes every time (and stays as it is in the film). A shader of its own adds the uniform `L.lTick` to `gl_FragCoord.xy`. Do not carry it in anything that `src/transit/below.js` or `src/inside/light.js` exchange for their own light, or it stands still down there.
- Two texture units of the sixteen are used here, on top of three.js's own three (shadow, environment, lookup). A material may use at most eleven of its own; pack more into an array texture.
- Alpha of solid lit things is a note for the finishing pass (dry: share of soft light; wet: mirror strength). Do not write your own after `opaque_fragment`. One exception: -1 (her long hair) means it brings its own shade, so corner shade mostly and contact shadows wholly stay off it.
- The town map comes from map data, so it does not know about new building shapes made in `buildings.js`.
