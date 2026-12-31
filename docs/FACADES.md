# How to add a building style

One block of Passeig de Gràcia, between Gran Via and Carrer de la Diputació, is not made this way but measured house by house: see [PASSEIG.md](PASSEIG.md).

> **Barcelona.** Only styles whose id begins with `bcn_` are chosen. New in the plot `p`: `year` (the map's, 0 = unknown), `chamfer` (metres of the cut corner of an Eixample block, 0 = none), `owner` (one number for all parts of a cadastral building, 0 = none; such a building is not cut again, and its parts share a style). `corner` is true for chamfered corners too. `era` keeps its six words, but they now mean: georgian before 1860, victorian to 1899, edwardian to 1918, interwar to 1939, postwar to 1979, modern since; where the year is unknown it is a guess from the quarter and the height. Roofs are flat terraces with a stair house, light wells and party walls (`azotea()` in `src/buildings.js`); there are no chimney stacks and no slates, and `chimneys` has no effect. `'pitched'` gives clay tiles. A sample may state `year`.

Every ordinary building in the game is dressed by a **style**: one file, `src/facade/styles/<id>.js`, that you own. Write only that file. There is no list to edit: `node tools/catalogue.mjs` finds it. You do not need to read any other code. A good style takes about half an hour, most of it spent looking at pictures.

A style does two things for each street wall (a **front**):

1. `layout(f, h)` says what the wall is: material, colours, storeys, bays, window sizes, doors, shops. The wall shader draws that at every distance: brick, holes, reveals, glass, curtains, rooms, shop interiors, dirt.
2. `dress(f, h)` lays real mouldings over it for riders who are near: sills, cornices, door cases, balconies. They are placed by the same numbers, so they fit the picture exactly.

At a distance (over about 185 m) only the layout is seen. **It must look right alone.** Between the end of the small mouldings and there, each part shows its simple version (`detail` 1). It must have the colour, the outline and the pattern of the fine one, or it changes under the rider's eyes: compare both with `relief.near0 = 30` and `= 100` from the same place. Railings, slats and louvres are paint there (`src/facade/rail.js`): one sheet with the bars drawn on it. What hangs on a front and is larger than a hand is in `LARGE` (`relief.js`) and always stays.

## Try it

```
node tools/catalogue.mjs                      after adding a file (again only if you add or rename files)
node tools/facade.mjs <id>                    five plots of your style on a sample street -> work/facade/<id>.png and work/facade/<id>/<view>.png
node tools/facade.mjs <id> --quick            three views only
node tools/facade.mjs <id> --w 5,6,7 --h 12 --use shop,house --mat red --seed 2 --gap 4
node tools/facade.mjs <id> --cam "2,1.6,-3 > 0,3,-6.6 @50"     your own camera; x along the street, z towards the viewer, walls at z = -6.6
node tools/facade.mjs --where <id>            ten real places that use the style, ready for the next line
node work/road.mjs try "41.39153,2.16569,317,morning"          the view from the saddle there -> work/v/try0.png (make the folder work/v first)
```

The sheet shows: `opposite` (from the pavement across the road), `close`, `oblique` (from the saddle), `row`, `up`, `roof`, `shader` (the mouldings switched off, to judge the layout alone), `night`. **Open the pictures at full size** and compare them with photographs of the real thing. `opposite` and `shader` should look like the same building. Try two or three `--seed` values: a style that looks the same each time is not finished.

The tool prints triangles per metre of wall, the heaviest parts, and warnings. Fix every warning.

## Coordinates

All in metres. For each front: **x** runs along the wall, 0 at the left end as seen from the street, `f.W` at the right end. **y** is up from the road; the pavement is at .12. **z** is out from the wall towards the street. Bends in the wall are handled for you.

Colours are sRGB numbers, `0xRRGGBB`. Real materials are dull: pale stone 0xcbc5b6, sooty stone 0xaea899, red brick 0x8a4637, cream stucco 0xe3ddcf, slate 0x565c62, white-painted timber 0xdedbd2.

## The file

```js
export const meta = {
  id: 'my_style',                    // same as the file name: small letters, digits, _
  name: 'What it is called', years: [1870, 1895],
  districts: ['gracia', 'sants'],    // where it belongs (list below); for your own use in fits()
  terrace: true,                     // OPTIONAL a long footprint becomes a row of matching houses. Otherwise each plot chooses for itself
  chimneys: false,                   // OPTIONAL no chimney stacks (default: stacks on houses of brick, stucco and stone, except postwar and modern)
  whole: true,                       // OPTIONAL never cut a long front into several buildings (institutions, mansion blocks)
  tiles: true,                       // OPTIONAL clay tiles in place of slates
  sample: { w: [5.5, 6], h: [12, 13], d: 10, mat: 'red', use: ['shop', 'house'], district: 'gracia' },   // the sample street; each value alone or a list for the five plots
};
export function fits(p) { return 0; }                   // 0 to 1: how well this plot suits the style. The best answer wins, with some luck mixed in
export function roof(p, h) { return 'parapet'; }        // OPTIONAL: 'parapet' | 'pitched' | 'mansard' | { kind: 'mansard', rise: 2.9 }
export function layout(f, h) { return { ... }; }        // see below
export function dress(f, h) { ... }                     // OPTIONAL, see below
export const parts = { my_part: { meta: { size: { w: 1 } }, build(k, detail, o) { ... } } };   // OPTIONAL shapes only this style needs
```

No imports are needed. No `Math.random`: use the helpers in `h`. `layout` and `dress` are called again whenever the rider comes back, and must give the same answer each time. They must be quick (well under 1 ms): `layout` runs about 60,000 times while the game loads.

### The plot `p` (also `f.plot`)

| field | meaning |
|---|---|
| `mat` | `'stock'` (yellow-brown brick) `'red'` `'stucco'` `'stone'` `'concrete'` `'glass'` |
| `use` | `'house'` (also offices), `'shop'`, `'pub'`, `'theatre'` |
| `H`, `W`, `D`, `area` | height, frontage and depth in metres, footprint in square metres |
| `era` | a guess: `'georgian' 'victorian' 'edwardian' 'interwar' 'postwar' 'modern'` |
| `district` | one of the names below |
| `street`, `rank`, `grand` | street name; 1 main road ... 4 ordinary street ... 6 lane; true on Passeig de Gràcia, Rambla de Catalunya, Gran Via, Diagonal, Via Laietana, La Rambla and Passeig de Sant Joan |
| `corner` | it has two street sides |
| `color` | the wall colour, if the map states it (else `undefined`). Respect it: `p.color ?? h.pick(...)` |
| `seed`, `base` | the plot's own number; in a terrace, `base` is the number the whole row shares |
| `count`, `index` | how many plots the footprint was cut into, and which one this is |
| `roof` | what the roof became: `'parapet' 'pitched' 'mansard'` (known in `layout` and `dress`) |

Districts: eixample_dreta eixample_esquerra passeig santantoni sagrada fortpienc gracia gotic raval born barceloneta portvell vilaolimpica ciutadella poblenou glories poblesec montjuic hostafrancs sants.

**`fits`** must return 0 for anything the style cannot do (wrong material, too low, too high, too wide). Give 1 only to a plot that is exactly right. A plot that no style claims with more than .08 gets a plain front. Good shape:

```js
if (p.mat !== 'red' || p.H < 9 || p.H > 18 || p.W > 14) return 0;
return (meta.districts.includes(p.district) ? 1 : .55) * (p.era === 'victorian' ? 1 : .3);
```

### The front `f`

`f.W` width, `f.H` height of the wall (where the roof begins: for a mansard or pitched roof this is less than `p.H`), `f.main` true for the principal street side, `f.pave` pavement width in metres, `f.street`, `f.rank`, `f.plot`, `f.seed`, and in `dress` also `f.L`, the finished layout. A front may be narrower than 2 m or 60 m long: guard for both.

### The helpers `h`

`o` is `p` or `f`; `key` is any word: the same word always gives the same answer for the same plot.

`h.chance(o, key, .3)` true 30% of the time · `h.range(o, key, a, b)` · `h.pick(o, key, [list])` · `h.rnd(o, key)` 0 to 1 · `h.hash(i, j)` 0 to 1 · `h.clamp(v, a, b)` · `h.tone(color, 1.1)` lighter or darker · `h.mix(c1, c2, t)`
`h.storeys(height, { ground, first, upper, attic, min, max })` divides a height into storeys that add up exactly; `attic` is the height of a low top floor, `min` and `max` limit the number of storeys. Take the parapet off first: `h.storeys(f.H - .9, { ground: 3.4, first: 3.5, upper: 2.9 })`.
For things a whole terrace has in common use `{ seed: p.base ?? p.seed }` as `o`.

## `layout(f, h)`

```js
{ wall: 'stock',        // stock red stucco stone (ashlar with joints) smooth (stone or render without joints) concrete tile (or faience) granite metal timber
  color, trim, frame,   // the wall; stone or painted dressings; window frames
  dirt: .6,             // 0 clean to 1 sooty
  cornice: { top: .4, h: .35 },     // OPTIONAL painted cornice h high, its top edge .4 below the wall top
  floors: [ ... ] }     // from the ground up, at most 8 (more are folded into a repeating last floor). What is left above them is parapet
```

Each floor:

| field | default | |
|---|---|---|
| `h` | 3 | storey height |
| `n` | 1 | number of bays, spread evenly. 0 gives a blank wall |
| `x0`, `bw` | 0, even | first bay's left edge and the bay width, if the bays should not fill the wall |
| `win` | | `{ w, h, sill, arch, cols, rows, meet, lights, fw, depth }`: size; `sill` height above the floor; `arch` 0 flat, 1 round, .3 segmental, 2 pointed; `cols`, `rows` panes; `meet: 1` a sash with a meeting rail; `lights: 3` split by stone mullions; `fw` frame thickness; `depth` how far it is set back (.11 render, .25 stone) |
| `head`, `headH` | none, .25 | flat band over each window: `'brick'` (gauged red or matching), `'stone'`, `'hood'` |
| `trimW` | 0 | width of a painted surround |
| `sills` | true | draw a sill |
| `band` | 0 | height of a string course at the foot of the floor |
| `wall`, `color` | the building's | another surface for this floor, such as a stucco ground floor |
| `rust` | 0 | banded rustication, course height in metres (.36 to .5) |
| `doors`, `door` | | bays with a door, such as `[0]`; `{ w, h, fan, sill, arch, color, kind, depth }`: `h` includes the fanlight `fan`; kind `'panel' 'glazed' 'boarded' 'flush'` |
| `blanks` | | bays bricked up, such as `[2]` (first 12 bays only, the same for `doors`) |
| `shops` | | makes it a shop floor: one entry per unit `{ paint, sign, door, sells, stall, fascia, top, recess }`: `sign: f.name(i)` or -1; door `'left' 'middle' 'right' 'none'`; sells `'shelves' 'cafe' 'clothes' 'office' 'shut'`; `stall` height of the stall riser; `top` top of the name board; `fascia` its height. `panes`: sheets of glass per unit |
| `kind: 'curtain'` | | a glass wall between thin posts: `win: { sill, h, cols, rows }`, `post` |

Only front doors where `f.main` is true. Windows are limited to the bay and storey for you.

## `dress(f, h)`

What you can call:

- `f.put(part, x, y, q)` places a part. `q`: `o` the part's own sizes; `z` out from the wall; `far: true` keep it, in its simple version, out to 180 m; `stay: true` never sink it into the wall (balconies, anything standing free of the wall); `turn` radians about the vertical; `flip`; `scale`; `color` for a part's own paint; `wallColor`, `trimColor`, `frameColor` to override the building's colours.
- `f.band(profile, y, q)` runs a moulding along the whole wall, mitred at corners. Profiles: `string plat coping plinth cornice small great fillet blocking shop gutter`, or your own `[[out, up], ...]` from bottom to top. `q`: `size` scale, `far`, `x0`, `x1`, `slot` (`'trim'`), `color`.
- `f.each(fn, { from, to, doors, blanks })` calls `fn(o, floor)` for each window: `o.x` its middle, `o.y` the foot of the opening, `o.w`, `o.h`, `o.arch`, `o.i` the bay, `o.floor`. `floor.i`, `floor.y`, `floor.h`.
- `f.open(k)` the list of openings of floor k, doors included (`o.door`).
- `f.shopfront({ kind: 'old' | 'plain', blinds: .2, signs: .4 })` real joinery for every shop, with names, some blinds, hanging signs and alarms.
- `f.hangsign(x, y, f.name(0), paint)`, `f.sign(x, y, w, h, f.name(0), paint)`, `f.pit(x, w, d)` the dark area in front of a basement.

Use `far: true` for what shapes the silhouette or the big shadows (cornices, pilasters, balconies, door cases, shopfronts). Leave it off for sills, pipes and alarms: they sink into the wall where they are smaller than about a dot and a half: at 28 to 39 m on a plain screen of 810 rows, 41 to 58 m at one and a half times the dots, never beyond 78 m. The shader has already drawn them there. Only `far` things cast shadows.

### Shared parts

Sizes in brackets are the defaults and go in `q.o`. Most stand on the wall with y = 0 where the text says.

| part | y = 0 is | sizes |
|---|---|---|
| `sill` | foot of the opening | w, h .1, d .1 |
| `architrave` | foot of the opening | w, h, t .16, d .06, arch 0/1, ears 0/1 |
| `hood` | under the shelf | w, d .26, kind flat pediment segment, brackets 1 |
| `doorcase` | door sill | w, h, kind pilasters columns plain, arch 1 |
| `steps` | .12 | w, n 1 |
| `balcony` | top of the slab | w, d .5, h .85, kind cross spears |
| `pilaster` | its foot | w, h, d, order doric ionic corinthian, round, flutes |
| `quoins` | foot; x is the corner | h, side -1 left / 1 right, t, long, short, d |
| `blocks` | under a cornice | len, kind dentil modillion, gap, h, w, d |
| `parapet` | its foot | len, h 1, gap: a balustrade |
| `cartouche` | its middle | w, h, swag |
| `shopfront`, `awning`, `hangsign` | placed by `f.shopfront()` | |
| `pipe` | .12 | h, r, hopper 1, waste 0 |
| `windowbox` | foot of the opening | w, kind 0 flowers 1 box 2 ivy |
| `lantern`, `alarm`, `vent` (kind brick flue unit), `flag` | the bracket or foot | |

### Your own parts

Put them in `parts` in your style file (or, if several styles need one, in `src/facade/parts/<id>.js` with `export const meta = { id, name, size }` and `export function build`). `build(k, detail, o)` returns geometry by material, as in docs/MODELS.md, but **facing +z**, with its back at z = 0:

```js
build: (k, detail, { w }) => ({ trim: [k.box(w, .1, .2, 0xffffff, 0, .05, .1)], iron: ... })
```

`k` has everything from `src/kit.js`, plus the light `k.ball(r, hex, x, y, z, seg, rings)`, `k.torus(R, r, hex, sides, seg, x, y, z)`, `k.bar(a, b, r, hex, sides)` and `k.bracket(w, h, d, hex, x, y, z)`. `detail` 0 is near, 1 is the far version (aim for a quarter of the triangles).

Materials: `wall trim frame tint` take the building's colours (draw them in 0xffffff, or greys for darker bits); `stock brick stucco stone ashlar concrete tile granite timber paint iron metal gold sheet slate lead cloth glass glow leaf matte` keep the colour you give.

A part is built once for each set of sizes and then copied, so **do not make up a new size for every window**: take sizes from the layout.

## Rules

- **Nothing may stick out more than 0.35 m from the wall below 2.4 m.** Riders and walkers do not collide with mouldings. The tool checks this.
- Triangles per metre of wall: near, aim under 450, never over 700; far, aim under 150, never over 230. One part under 3 ms to build.
- No real brand names, no logos. Names come from `f.name(i)`.
- Vary things: colour, one storey more or less, sashes against plate glass, blind windows, balcony or none, shop or house, clean or sooty. Not everything at once: real terraces repeat, with exceptions.
- Test the shop and the house version, narrow (4 m) and wide (18 m), low and high.
- If something in your style throws an error, that front loses its mouldings and the console names the style.

## Examples to learn from

`src/facade/styles/bcn_barceloneta.js` is a whole style on one page: balconies, a tiled foot, barred windows and three small parts of its own. `bcn_render60.js` is the shortest, `bcn_eixample_rich.js` the richest.

## How it works, for the curious

Brick, stone and weather come from `src/facade/surface.js`: one array of pictures (brick, its relief, stone, its relief, wear) in one texture unit, drawn by `node tools/walls-bake.mjs` into `public/data/wall-*.webp` and unpacked in a worker while the streets are built. Nothing in them is photographed.

`src/facade/lived.js` adds a hundred years of owners to every style alike. `aged(L, f)` changes paint, brick, trim and dirt a little from house to house, and turns some small brick houses into painted ones (`wall: 'painted'`). `clutter(f)` runs after a style's own `dress` and hangs pipes, cables, vents, tie plates, alarms, plants and boards between the windows, and dishes at the sides and backs. A style need not add these, but if it puts up its own `pipe` or `alarm`, no second one comes.

Rules that keep the walls believable: painted stucco and pale stone stay fairly clean (dirt sits under ledges and in a few rain runs, not everywhere); rooms by day are nearly black (the furnished ones: docs/LIGHT.md, "Lamps in homes"); `soaked()` in the shader darkens brick and stone in rain; blank side walls carry the ghost of a gone neighbour or a coat of render. `L.bare` keeps the brick colour of a painted house, for its stacks and sides. In `src/buildings.js`, `relief.aerial()` puts a television aerial on most stair houses (near mesh only), and stone gables of churches get stepped lancets and buttresses.

Parts that lie across a bend in the wall follow the wall, so a cornice's blocks can be put up in one piece on a curved front (not if the part has a `turn`).

`src/buildings.js` cuts footprints into plots, asks the styles, builds the shells and roofs. `src/facade/survey.js` finds which walls face a street. `place.js` guesses material, age, plot width and whether there is a shop; the quarters come from `src/district.js`. `layout.js` turns a layout into a record in a data texture, read by `shader.js`. `relief.js` stamps the parts of each 32 m square into one mesh as the rider approaches, for at most 2 ms a frame, so more styles cost no more draw calls. Buildings replaced by landmark models, churches and other special stone buildings never reach a style. Collisions follow the map and are not changed by styles.

## Shops in the street

Everything at street level behind and on the glass is in `src/facade/shops.js`; a style only says `sells`, `paint`, `sign` and the sizes. From these `look()` picks a room, furniture with people, a window display and a kind of lettering, always the same for the same door.

**Names** are in `src/facade/names.js`. `f.name(i)` takes the business of `public/data/shopnames.json` that stands behind that door (inside the plot, between the ends of the front, nearest first, each only once), else a made-up Catalan name. If the kind of business is known it decides `sells` and the room, whatever the style asked for (`KIND`). The number that comes back is a place on a sheet of 680 names. Each place serves several shops at least about 200 m apart and shows the one nearest the rider: `followNames()` finds what has to change, `paintNames()` writes at most two places a frame, with their own small copies for the distance. Long names get smaller letters, then lose their last words.

- The pictures are one sheet, `public/data/shops.webp` (4096 x 4608; `shops-s.webp` at half size for saved quality low or medium). Rooms 1024 x 512, four to a row: a box 6 x 3 x 5 m seen through the glass from 8 m in front of it, laid back on the walls of the box by `shopRoom()`. Then cut-outs with alpha: furniture 2 m in, displays .45 m in, shutters, bills; in the last 512 rows the street that the glass mirrors (left half) and four more displays. Colour is stored as c / (1 + .75 c), so that lamps can glow, and multiplied by alpha.
- Made in `work/bake`: `panos.py` (rooms from Poly Haven photographs, brands blurred in `pack.py`), `rooms.py`, `cards.py`, `more.py` (Blender, headless), `prints.mjs` (invented bills and menus), `pack.py` (the sheet; the places on it are repeated in `ROOM`, `MID`, `SHOW`). Credits: `src/facade/shopcredits.js`.
- By day the room is dim and the glass mirrors a real row of the game's own shops (`over()`): `work/strip.mjs` photographs it square on, 42 x 10 m, day in the colours and what is lit at night in the alpha, which is not multiplied in. Take it again if the shops change much. At night the room glows while the shop is open; when it has closed (docs/LIGHT.md, "The rhythm of the lights") it stands dark or lit only in the window, or has the shutter down.
- The same picture serves many shops, so they are told apart in the shader: dummies wear other colours (`dyed()`), some cafes have a net on a rod, some offices blinds. The bills on the glass are still the English ones of the sheet.
- Lettering (`BOARD`): painted, cut letters with a thickness, gilded, lit from behind, a glowing box, a glass tube; two kinds come with a row of `fascialamp`s. The kind travels to the mouldings as `index + 1024 * kind`.

## Ground floors: openings

The wall comes down to the pavement and is cut by separate openings; what stands in them is not the style's business. A style gives

```js
floors[0] = { h: 4.9, openings: [{ x: 1.9, w: 2.3, h: 3.9, head: 'segment', use: 'shop', recess: .25 }, ...], base: { mat: 'smooth', color: 0xa79a83, plinth: .8, plinthColor: 0x77736b, plinthMat: 'granite' } }
```

- `x` middle of the opening in metres from the left edge of the front, `w`, `h` (to the top of the head), at most 14, not overlapping. `head`: `flat`, `segment` (rise .16 of the width), `arch` (half), `basket` (.3).
- `use`: `shop`, `bar`, `door` (the house door: two leaves; give `old: true` for wood and iron in a house of the sixties), `window` (`sill` 1.1 unless given; barred, frosted), `garage`, `blind` (walled up). `recess` .1 to .4, doors to .7. `shut: 1` always closed, `shut: 0` never; else it is decided.
- `base.mat` is a surface (`smooth stone granite tile concrete stucco` ...). Below `plinth` metres stands `plinthMat` in `plinthColor`.
- Mezzanine: make the openings as high as shop and mezzanine together; the part above the sign becomes glass, a panel or louvres by itself.
- In `dress()`, `f.open(0)` returns the openings as `{ x, y, w, h, arch, use, door, i }`, for stone frames and portals. Leave signs, awnings, shutters and doors alone: `lease()` and `outfit()` in `src/facade/chains.js` do them. `f.name()` returns -1 and `f.shopfront()` does nothing now.
- A style that still gives `shops`, or windows in a house where the map knows a shop, gets openings made for it (`pierced()` in `src/facade/openings.js`): copy from there. Late houses get wide bays and granite or tile, old ones stone and arches.

Names: `lease()` lets the openings to the real businesses of that stretch, in their order, each once. Nobody is invented: what is left is a shutter, papered glass or EN LLOGUER. Give a house as many `shop` openings as it really has; openings wider than 2.7 m are split where the street has more shops than openings.

`node tools/facade.mjs <style> --use shop --shops "Zara/clothes,Bar Pepe/bar,..."` puts real names on the sample street.

## Shops by data

What stands in an opening is decided in three steps, the same every time a front is laid out.

1. `callers()` and `admit()` in `names.js`: which businesses of `shopnames.json` open onto this front, chains and shops before offices. `lease()` in `chains.js` gives them the openings in the order in which they stand.
2. **A chain** (`tools/brands.txt`, one line each: words of its name, logo, kind, sign, frame, room, extras) looks the same everywhere. **A trade** (`trades.js`) is told by words in the name together with the kind of the map: fruit, bazaar, bodega, barber, locutori ... and `EMBLEM`, the old wooden shops. The chain's kind corrects the map's.
3. `outfit()` hangs signs, blade signs, posters, awnings and goods; the parts are `signbox`, `signboard`, `bladebox`, `greencross`, `film`, `plate`, `gual`, `woodfront`, `out_*`.

After a change in `tools/brands.txt`: `node tools/brands.mjs --check` lists which shops each chain takes, `--fetch` gets missing logos from Wikimedia Commons (in the background, it takes long), without arguments it writes `public/data/brands.json` and `brands.webp` and the overview `work/brands.png`. `brands.json` names the source of each logo. `node --test tools/brands.test.mjs` and `node tools/shops-check.mjs [--left]` check names and doors.
## Real houses: photographs, houses like them, and the shared ground floor

`public/data/fronts.json` says for some 2,900 houses what the official photograph of the Cadastre shows: openings from left to right, cladding, wall, balconies, blinds, style. People looked at the photographs and wrote it down; no photograph is used as a picture. `node tools/fronts.mjs <folder with read-*.jsonl> <cadastre_bu_08900.zip>` makes the file (the letters are explained at its top, `stats` in the file says what is usual by year and quarter), `node tools/fronts-check.mjs` tests it against every style.

- `readFront(p)` in `src/facade/place.js` gives each plot `p.read = { photo, o, w, base, sgraffito, bal, blind, f, style, sign, mez, graf, awn }`. With `photo: true` it is this very house; else it is a photographed house of the same years and the same kind of quarter, about as wide and as high, so that numbers, shapes and colours come in the shares in which they were seen. Colours lose the yellow of the sun (`plain()`). A colour the map really states wins.
- A line may also describe every floor (`up`, `top`, `porch` ...). Then `p.read.more` is set and the house is drawn by `vf_read` just as it was read. Only Vilafranca has such lines so far; see [CITIES.md](CITIES.md).
- `styleOf(p)` turns the reader's word into a style of ours. A quarter that nobody photographed (Gràcia, Sants, Sarrià, Horta ...) keeps the styles its `fits()` give, but takes its openings and colours from the houses like it. `lastStyle(p)` catches what no style claims.
- `src/facade/ground.js`: `floors[0] = ground(f, h, H, { stone, head, mat, late })` makes the openings, `foot(f, h, { frames, slab })` in `dress()` lays plinth, stone frames, bells and number, meter doors, tags, and on later houses pillars and the slab of the first floor. `blindOf(p, h, list)` gives the colour of the blinds. A new style for Barcelona uses these three and no `shops`.
