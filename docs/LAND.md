# The lie of the land

The game itself is flat: every x, y, z keeps y = 0 for the road and .12 for the pavement, and streets, traffic, people and collisions know nothing of hills. The height of the ground is added when things are drawn. `?flat` in the address leaves it out, to compare.

**The heights.** `public/data/land.json`: `{ x0, z0, step, nx, nz, h }`, a grid of 8 m over the whole municipality, metres = value / 64 - 20 (packing: `tools/land.py`). Each square is two flat triangles, cut from north-west to south-east. `heightOf()` in `src/land-grid.js` (no three.js: for workers and tools) and `landAt()` in the shaders give the same height to a millimetre. The code reads the step from the file.

`python tools/land.py tiles/ streets.json` makes it (numpy, scipy, pillow; 15 s): the ICGC's 5 m terrain (CC BY 4.0), then a least-squares fit that gives every street the profile of the real one, level from kerb to kerb. The slope along a street comes before the level across it. Quays and beaches stand at 0. Run it again when the street graph changes. `python tools/land_check.py tiles/ streets.json` holds every street against the raw heights and ends with 1 while a goal is missed.

`node tools/land-level.mjs` once after it: landmarks are level, so a level place is cut into the land under each, running out over 15 m, never more than 8 m deep; streets keep their profile. What is left under a wall gets a stone footing (`src/footing.js`).

`node tools/land-even.mjs` once, last (half a minute): takes the bumps out of the carriageways. The fit gives a street its height but does not ask that it runs smoothly, so walls, cuttings and the grain of the 5 m model used to throw cars about. Along every lane cars use the slope may only change gently, and the street is level from kerb to kerb; the ground beside it comes along. Landmarks, the villa's plot, the sea, quays and beaches stay. It prints how much the slope changes within 4 m before and after: 95 in 100 places by less than 1 point (it was 6). Streets move by 16 cm in the middle, by several metres where the model had a step in the road.

![Three streets before, on the left, and after](land-even-look.webp)

A stage of its own (an interview) calls `asleep(true)`: flat ground for everything until `asleep(false)`.

**In the shaders** (`src/land.js`, through three.js' ShaderChunk: every built-in material has it). A material says which height its corners take:

| | height | for |
|---|---|---|
| nothing | the ground at the origin of the object, instance or batch copy | everything that stands: it stays upright and whole |
| `lies(m)` | the ground at each corner; light follows the slope | ground, paint, kerbs, decals, shadows under cars |
| `owns(m)` | `float landOwn`, set in the shader before `<project_vertex>` | houses, people, far trees |
| `based(m)` | the mesh's own matrix is lifted already; add `baseDepth()` for its shadow | heavy things that never move: mouldings |
| `aloof(m)` | none | sky, sea, ponds, the horizon, which knows true heights |

- `vLand` is how far a point was lifted. True height less `vLand` is the height above the street: all rules of light, dirt and lamps go by that. `landEye` is the eye seen from the flat town: use it, not `cameraPosition`, with a place that was not lifted.
- An own ShaderMaterial: put `LAND` before its vertex shader and `...landUniforms` among its uniforms, and add `landAt(world.xz)`.
- What throws a shadow and lies on the ground needs `customDepthMaterial = lyingDepth()`.
- Shapes larger than 2 m that lie on the ground go through `cutGeometry(g, ox, oz)`, lines through `follow(line)`. Tiles of ground are cut beside the game: `cutBeside()` hands them to two workers (`src/land-worker.js`; the sums are in `src/land-grid.js`), 5 cm coarse while the cell is built, 1.2 cm within 80 m of the rider, outlines always 4 mm. `tile(mesh, x, z, size, shape)` when the cell is `shown`, not before; `untile(mesh)` when it goes.
- Never look at the land for every pixel of an expensive shader: on the walls it cost 2 ms a frame.

**On the processor.** `H(x, z)`; `lift(camera)` and `lower()` round everything that is drawn (Finish.render does it) or that casts a ray; `strike(origin, direction)` for a click on the ground; `under(camera)` for labels. Lamps need `+ H`. Culling knows the land. `whole(group)` for one thing in several pieces. Vehicles (`kind: 'vehicle'`) stand on the slope with their axles, `stance()`.

**The pigeon** flies in the flat town as well. `src/pigeon/world.js` gives it houses, fronts and landmarks as they look from there (true height less the ground under each point); `hold()` in `src/pigeon/index.js` lets the land come up to bird and camera smoothly, through `camera.userData.hold`, which `under()` obeys. The bird itself is `based()`: one height for all its feathers.

**Stores** (`src/facade/stores.js`) are bent when they are built: the front follows the pavement as the wall beside it does, the floor inside is level.

**Houses** stand level on the height of the street at the front door. Below 3.4 m their walls and mouldings are drawn out or pressed together so that doors and shops meet the pavement all along (`settle()` in `src/facade/shader.js`), and the wall goes down into the ground on the low side.

**The bike.** `CRUISE`, `SPRINT`, `POWER`, `MOTOR`, `DRAG` in `src/bike.js`: 20 km/h on the flat, 12 up 10 in 100, brakes needed downhill. With Shift the electric motor helps with all it has: 40 km/h on the flat after about ten seconds, 27 up 10 in 100. Gold times in `src/game.js` (`PAR`) go by that speed.
