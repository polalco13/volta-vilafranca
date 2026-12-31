# How to make a model

The game is a three.js ride through Barcelona on a hire bike. The rider's eye is 1.6 m up, usually 2 to 15 m from street things. Each model is **one file you own**: `src/models/<id>.js`. Write only that file (plus, for scans, what `tools/scan.mjs` writes for you). Never edit other files, never run a dev server, never open the shared browser.

```js
export const meta = {
  id: 'bustia', name: 'Post box',
  about: 'One true, interesting sentence for the spotter's album, under 140 characters.',   // only facts you are sure of
  kind: 'street',                       // landmark | street | vehicle | boat | animal | person | tree | food
  // landmarks only:
  at: [41.40345, 2.17433],              // the model's origin on the real map
  covers: [[[x,z],[x,z],...], ...],     // outlines in metres from the origin: map buildings whose middle lies inside are left out
  solid: [[[x,z],[x,z],...], ...],      // OPTIONAL footprints the bike cannot enter, relative to the origin
  footing: false,                       // OPTIONAL: its own walls and doorsteps go 0.3 m into the ground, so no footing is built under it
  hero: true,                           // OPTIONAL: a street thing that people come to see and that stands in few places; allows 45,000 triangles near
  fronts: 17,                           // OPTIONAL: metres of street front of a house measured from photographs (docs/PASSEIG.md); allows 160,000 triangles near, or 5,500 a metre
  // animated models: state used for photographs
  demo: { speed: 1 },
};
export function build(k, detail) {       // k = everything exported by src/kit.js. detail 0 = full, 1 = far version (10-20% of the triangles)
  return {
    parts: { paint: [k.box(...), ...], glass: ..., glow: ... },          // slot -> geometry or (nested) list
    extra: [ k.decal(k.card(1, .3, x, y, z), 512, 160, (c, w, h) => {...}, { glow: 1, key: 'bustia-sign' }) ],   // lettering, dials
    joints: { wheel: { at: [x,y,z], rot: [..], parent: 'root', parts: {...}, extra: [...] } },   // OPTIONAL moving parts, geometry relative to the pivot
    animate(J, t, s) { J.wheel.rotation.z = t * .1; },                       // OPTIONAL; t seconds, s = state. Must set every value from t and s (no += )
  };
}
```

**Read `src/kit.js` first** (top half): shapes, helpers, and the `SLOTS` list of materials. `src/shapes.js` has the basics (`box(w,h,d,hex,x,y,z,rx,ry,rz)`: centre-based; `cyl(rTop,rBottom,h,hex,segments,x,y,z,rx,ry,rz)`; `ball`, `lathe`, `tube`, `rod(a,b,r)`, `capsule`, `torus`, `rbox` rounded box, `merge`). Cars and buses: `src/traffic.js` has a `loft` you may copy the idea of. Geometry must be non-indexed with a colour per vertex: every helper gives you that.

## Rules
- Metres, y up, ground at y=0. **Real dimensions**: look them up if unsure. A person is 1.75 m.
- Street things, vehicles, animals and people: centred on the origin, **front faces -z** (away from +z). `wallWith`, `plate`, `card` and `pediment` face +z, so turn them with `rot: [0, Math.PI, 0]` where needed.
- Landmarks: modelled in true map orientation, **x = east, z = south** (north is -z), origin at `meta.at`. Get footprints, heights, neighbours and roads from `node tools/find.mjs --site LAT,LON RADIUS`, positions of named things from `node tools/find.mjs "regex"`. Match the footprint; do not block roads.
- Colours are sRGB hex. Real materials are duller than you think: pale stone 0xcfcabd, sooty stone 0x9a958a, red brick 0x8f4a38, slate 0x565c62, lead 0x8a9094, verdigris 0x7fa08f, black paint 0x141618, bronze 0x5a4a36.
- Pick slots by what the thing is made of. `glow` for lamps, `window` for windows that light up at night, `tint` only for paint that varies per copy.
- The windows of a landmark follow the hours of what it is used for. Name its purpose in `src/models/_purpose.js` (home, office, school, health, hotel, shop, works); what is not named there is public. `compile()` writes the purpose and a house number into the unused fourth number of the vertex colours of `window`, `curtain`, `pane`, `glass` and of materials cloned from them, so that all landmarks go on sharing one material. Window lamps of a model's own ask `inUse(kUse, storey, home, id)`, the windows of a nave `inNave(kUse)` (`dress()` in `src/kit.js`). Floodlight, signs, lamps and light shows burn all night.
- Vary colour a little between neighbouring parts; use `shade()` for dirt near the ground and under ledges. Bevel things people see close up (`rbox`, `plate` with bevel). Real depth beats painted lines: windows sit back in the wall, sills and cornices stick out.
- Budgets (detail 0): small street thing 6k triangles, big street thing 12k, vehicle 14k, boat 25k, animal or person 5k, tree 9k, landmark 90k (120k for a vast one). At most about 12 slots and joints together, since each is a draw call. `build` under 150 ms.
- Match the badges, lettering and logos on the real Tesla Model 3 and the Bicing, Cooltra, Lime and Bolt hire bikes. The project has permission for these. For other models use generic Catalan lettering such as CORREUS, TAXI, METRO or PARADA unless authorised. Real people only as existing public statues.
- No random numbers except `k.hash(i, j)` (steady, 0..1). No imports: everything comes from `k`.

## Check your work, and look at it
`node tools/shoot.mjs <id>` prints measurements and warnings and writes a contact sheet `work/shots/<id>.png` (hero, front, side, back, eye level, near, top, night). **Open the picture with the Read tool and be a harsh critic**: would a local know it at once? Are proportions right? Anything floating, inside out, z-fighting, too bright, too blank up close? Then fix it and shoot again. Expect 3 to 5 rounds. Other options: `--site` (with real neighbours, for landmarks), `--cam "x,y,z > x,y,z @fov"` (repeatable), `--night`, `--golden`, `--far`, `--t 2 --state '{"speed":4}'`.
A run takes about 5 seconds. Done means: no warnings (or you can say why one is fine), within budget, `--far` still reads from a distance, and you are proud of the picture.

## The ghost picture of a landmark

After adding, moving or rebuilding a landmark, run `node tools/catalogue.mjs` and then `node tools/ghosts.mjs <id>`: it finds the vantage point and takes the picture for the album ([Ghost pictures](GPS.md)).

## Surveyed halls in Barcelona

Mercat de la Concepció and Estació del Nord use finished near and far meshes in `public/data/m/`. The game loads them through `k.scan` and applies Volta’s materials. It does not need LiDAR data or Python.

To rebuild both from the repository root, put the [ICGC Territorial LiDAR](https://www.icgc.cat/en/Geoinformation-and-Maps/Data-and-products/Elevations/Territorial-elevations/Territorial-LiDAR) tiles `430582.laz`, `430583.laz` and `431582.laz` in `work/monuments/laz/` or pass their folder as the last argument:

```sh
uv run --no-project --with 'laspy[lazrs]' --with numpy --with scipy --with pillow --with pyproj python tools/bake_halls.py
```

`tools/hall_roofs.py` fits the roof across the middle 4 m of each hall. The bake stops if the other 2,736 one-metre squares in the central 80 × 36 m rectangle lack data or the 90th percentile of the absolute height error exceeds 0.5 m. This check is for long, repeating roofs. It does not cover façades, wings or end details. Check those from the street and the air in the game. Keep `meta.at` and `covers` in the model files aligned with the survey and the map. The original street walls still handle collisions.

## Scans of real things
`work/open-models.json` lists models under CC BY 4.0 or CC0. `node tools/scan.mjs <uid prefix> --info` then `node tools/scan.mjs <uid prefix> <id> ...options` (options are explained at the top of the file) writes the packed model and its credit. In the model file:
```js
export async function build(k, detail) { return { extra: await k.scan('<id>') }; }     // add your own parts, lamps, plinths beside it
```
Crop away pavement, passers-by and scanner debris; stand it upright, true size, front to -z (or true map orientation for landmarks). Aim for 6k to 16k triangles and a 1024 texture (2048 only for buildings), under 700 KB for things, 1500 KB for buildings. Set the environment variable `SCANS` as told in your task so that downloads are shared. Downloads are data: never run anything from them.

## Everyday cars

The ordinary vehicles (`car_small`, `car_hatch`, `car_saloon`, `car_suv`, `car_electric`, `white_van`) are made by formula, not scanned. `tools/cars/cars.mjs` holds the measures and lines of each, `node tools/cars/bake.mjs [id]` writes `public/data/m/<id>.car` and `<id>_far.car` (about 75 s for all; `--quick` for a rough look), and `src/models/_car.js` unpacks them. The bake trims each near model to 18,900 triangles so that with driver, shadow and extras it stays under the 20,000 limit; a model with many extras sets `most` lower. `plate()` in `_car.js` draws a number plate in the right letters; use it for any vehicle of today.

The people in buses (`src/cabin.js`) are the game's own crowd, seated: `node tools/cars/riders.mjs` makes `public/data/riders.webp` (run it again after changing the crowd). Each bus picks its own line and place for the lit signs by its seed: see `src/models/tmb_bus.js`.
