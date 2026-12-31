# Another city

Volta is Barcelona. `CITY=<name>` in front of a command makes it another place:

```sh
npm run dev:vilafranca      # the same as CITY=vilafranca npx vite, http://localhost:5199
npm run build:vilafranca    # writes dist-vilafranca/
CITY=vilafranca node tools/map-check.mjs work/v/world   # every tool listens to it, too
```

Without `CITY` everything is Barcelona, as before.

There is one other city so far: **Vilafranca del Penedès**, the capital of a wine region 40 km west of Barcelona, with its whole municipality (19.6 km²) and the vineyards around it.

## How a city is put together

| | |
|---|---|
| `src/cities/<name>.js` | its name, its origin on the globe, its box, and how much of the horizon is drawn in detail |
| `src/cities/<name>-places.js` | where one can start, sights, houses, errands, races, hideouts, pigeons and cats |
| `src/cities/<name>-dispatches.js` | the secret missions of the pigeon |
| `cities/<name>/data/` | its map, laid over `public/data/`: a file that is missing there comes from Barcelona, so whatever only Barcelona has needs an empty file |
| `cities/<name>/cover/` | its pictures for the first screen, laid over `public/cover/`; `tools/city-cover.mjs` draws them |
| `tools/city-page.mjs` | the title and the lines of the first screen; the plug-in for Vite |
| `src/models/*.js` with `city: '<name>'` in `meta` | its landmarks. One without `city` is Barcelona's |

`src/city.js` says which city it is. `BCN` is true in Barcelona only, and stands before what was made for its streets alone: the harbour, the beaches, the metro and buses, the company interviews, the inside of the Sagrada Família, the 3D topic maps and the recorded voices of the pigeon's missions.

## How the map of Vilafranca was made

Downloads go to `raw/`, results between the steps to `work/v/`; neither is in the repository. The tools need the Python packages listed in [the map guide](MAP.md). All with `CITY=vilafranca`:

1. `tools/extract.py` cuts the region out of the OpenStreetMap file of Catalonia, `tools/cadastre.py` reads the building files of the Cadastre (municipality 08306).
2. `tools/town.py` writes the outline, the vineyards and what Barcelona's open data portal has and a small town has not: trees, benches, shops.
3. `tools/build_map.py`, `tools/kerb-ease.mjs`, `tools/map-check.mjs`: streets, buildings and roofs.
4. `tools/land.py`: the ground, from the 5 m grid of the ICGC.
5. `tools/cells.mjs`, `tools/town_rest.py`: the cells, woods, fields and the empty files.
6. `tools/horizon_extract.py`, `tools/horizon.py`, `tools/gps-map.mjs`: hills, towns far off, and the map in the hand.
7. `tools/land-level.mjs` once, `tools/bake.mjs`, `tools/racks.mjs`, `tools/cells-check.mjs`.

## What is measured and what is not

| | |
|---|---|
| Streets, their names, vineyards, woods, sights | OpenStreetMap contributors, ODbL, December 2026 |
| Buildings, their floors and years | Dirección General del Catastro, INSPIRE |
| Ground and hills | Institut Cartogràfic i Geològic de Catalunya (ICGC), CC BY 4.0 |
| The 37 landmarks: place, plan and heights | plans of the Cadastre, heights from the laser scan of the ICGC, LiDAR Territorial 2021 to 2023, CC BY 4.0. The scan does not reach Magatzems Berger: its heights are **estimated** from a photograph. So are those of the Casino, measured in photographs; its lit sign and the porch behind the gate are **invented** |
| Fronts of the landmarks | drawn after the photographs of the [heritage map](https://patrimonicultural.diba.cat/), of the Cadastre and of the town's guide, which stay out of the repository. What a tree or a car hides there, the backs, courtyards and roofs without a photograph are **estimated**. Mosaics, stained glass and reliefs are drawn after their subject, they are no copies |
| What the carving of the basilica looks like, and the five figures of the monument to the castellers | **estimated** from written descriptions |
| The 33 stops of the modernista route: numbers, names, addresses, years, architects | the [guide of the tourist office, edition of 2025](https://www.turismevilafranca.com/sites/default/files/2026-05/4_Revista%20Ruta%20Modernista%20cat-eng_2025.pdf%20%281%29.pdf). The order in which one rides them is ours, the shortest found; the lines are ours too |
| 155 plaques on old houses | names, authors and years from the records of the heritage map |
| Direction of the rows of vines | **estimated**: along the longer side of each field. The distance between rows is 2.8 m everywhere |
| Shape, height and colour of the roofs, and height of the walls | **measured** for 5,878 of 6,994 buildings in the [LiDAR Territorial 2021 to 2023](https://datacloud.icgc.cat/datacloud/lidar-territorial/vigent/laz_unzip/) of the Institut Cartogràfic i Geològic de Catalunya, CC BY 4.0, by `tools/town_scan.py`; the other 1,116 **estimated** by rule |
| Trees: place, height and crown | **measured** in the same scan for 15,948; 2,959 outside it are **estimated** by rule unless OpenStreetMap has them. A trunk may stand up to 2.6 m aside to clear kerbs, walls and doors. Species: OpenStreetMap where it says so, else **estimated** |
| Most benches and lamps outside the squares, and the trees in the woods | **estimated** by rule; 11 benches are on the map |
| Fronts of 1,196 houses: all but five within 250 m of Plaça de la Vila and 614 more up to 400 m | read by eye from the Cadastre's photographs, floor by floor: `cities/vilafranca/fronts`. A few had no photograph of their own and were read from the edge of the one next door. The photographs are some ten years old; 34 houses of the outer ring were partly hidden and are marked `doubt`. The side of a corner house that is not on the photograph is **estimated**, and so are the colours of doors and garages, plants, and which terraces have their canvas out |
| Attic floors, and bare walls above one-floor fronts, where the map is taller than the photograph | height from the Cadastre, windows **estimated** |
| The other five | **estimated**: three have an empty photograph, one was being rebuilt, one was still a plot |
| Brick and granite underfoot in Carrer de la Cort | seen on the same photographs; the widths are **estimated** |
| What the shops there sell, where the map has no name | **invented**, and they carry no sign |
| Fronts of all houses farther out | **estimated**: the styles made for Barcelona, with colours and ground floors like those of similar houses that were read in the old town |
| Hire stations | **invented**: we found no public bike hire on the street in this town. The bikes are a plain grey-green, without the name or the map of Barcelona's scheme |
| The human tower on Plaça de la Vila | a real custom on 30 August, here every day; its people are **invented** |
| People and story of the pigeon's missions | **invented** |
| Rails, platforms and stations of the R4 | places from OpenStreetMap; **estimated**: heights and slopes, the hall and its finishes, the stairs on Plaça de l'Estació |
| Train of the R4 | a Civia of series 465: length, cars, width and doors as published ([Wikipedia](https://es.wikipedia.org/wiki/Civia)); its face is **estimated**. The timetable, one train every 30 minutes each way, is **invented** |
| Saturday market | a real market of more than 200 stalls, [on Saturdays from 8 to 14](https://www.turismevilafranca.com/sites/default/files/2023-10/Mercat%20dissabtes.pdf). The stalls, some 40, their places and goods are **invented**. On other days the square is empty, and one can wait for Saturday |
| Dragon, eagle, giants and big-heads of the Festa Major | dates, measures of the dragon and what the eagle carries from the Catalan Wikipedia. The dragon is black after photographs on Wikimedia Commons. Faces, colours, clothes and the height of the giants are **estimated**, the four big-heads **invented**, and so are the squares on which they stand all year |
| Inside of the basilica and its crypt | length, width, bays, chapels, windows, organ and works of art from the [heritage map](https://patrimonicultural.diba.cat/) and the [Enciclopèdia](https://www.enciclopedia.cat/). All heights, the single chapels, the way down and the size of the crypt are **estimated**; windows and figures are drawn here after their subjects, they are no copies |
| Grape harvest | **invented** as a game, black grapes all year included |
| Ramps, ledges and steps on six squares and promenades, and the jumps and runs over them | **invented**. Measured: each has 14 m free before it and 12 m after, on ground that slopes less than 1.5 % |
| Six car races, seven road checks, eight hideouts, and what the radio says about them | **invented**, on real streets and roads. The barrels of the checks are **invented** too |
| Things carried on errands | real things of the town and the Penedès: the [cock and its fair](https://www.femturisme.cat/agenda/fira-del-gall) near Sant Tomàs in December, the [catànies](https://patrimonicultural.diba.cat/print/pdf/node/73633) of the Cudié family since 1946, the [dove](https://patrimonicultural.diba.cat/print/pdf/node/73518) of the eagle, the fire of the [devils](https://patrimonifestiu.cultura.gencat.cat/), the gralla, the porró and the [xató](https://surtdecasa.cat/penedes/menjar-i-beure/receptes-dels-cinc-xatons) with three Maria biscuits. How they look is drawn here and **estimated**; the errands and their people are **invented** |
| Casino Unió Comercial, the building | café in front, vestibule, theatre behind on the first floor, one tier of boxes in a U, a stage, plaster on columns, ceiling and boxes: [heritage map](https://patrimonicultural.diba.cat/element/casino-unio-comercial) and [I. Alcázar](https://cargocollective.com/observatoriespaisescenics/) (2012). The stair with its lights, rails and pictures from a photograph. Sources differ on the year of the theatre: 1872 or 1876 |
| Casino, what happened there | society of 1853, on the Rambla since about 1870, cinema from 1906, bingo in the 1970s, discotheque since 1988 (the same sources); reopened as 1876 Casino Club in [November 2015](https://www.rtvvilafranca.cat/). Whether it is open today was **not found out**: in the game it always is |
| Casino, the discotheque inside | where the toilets are (both sides of the booth, in the corners, one floor down, men left and women right) and the backstage (up on the right side of the stage, a bar at its far end on the left): told by somebody of the town, December 2026. Its brick and neon are after photographs of the second room of the house; that it is this one is a guess, and its furniture is **invented**. Square pillars of wood, red valance with a gold hem under the boxes, small chandeliers, dark bar lit blue with the year 1876: after photographs of the club of 2015. No plan of the hall was found: every measure is **estimated**; the other colours, lit floor, booth, how stairs and toilets look, most lamps, posters, people and their words are **invented**. The hall is drawn square to the street, in the cadastre it lies 6.6 degrees askew. The music is written for the game and played by the browser: no recording, nobody's tune |
| Cava cellar at Mastinell | rooms and people **invented**. How bottles are riddled, by an eighth of a turn at 25 to 30 degrees, is [known](https://www.infoagro.com/viticultura/cava2.htm) |
| Eleven squares and promenades (Vila, Sant Joan, Jaume I, Rambla de Sant Francesc, Constitució, Oli, Rambla de Nostra Senyora, Penedès, Milà i Fontanals, Estació, Vall del Castell): outlines | footprints of the Cadastre and orthophotos of the ICGC, CC BY 4.0 |
| Their paving, benches, lamps, drums, bollards, hedges, playgrounds, pergolas, boxes with trees | places from the ICGC orthophotos of 2010 to 2025; what they look like from photographs on Wikimedia Commons ([Rambla de Sant Francesc](https://commons.wikimedia.org/wiki/Category:Rambla_de_Sant_Francesc_(Vilafranca_del_Penedès)), [Jaume I](https://commons.wikimedia.org/wiki/Category:Plaça_de_Jaume_I_(Vilafranca_del_Penedès)), [Rambla de Nostra Senyora](https://commons.wikimedia.org/wiki/Category:Rambla_de_Nostra_Senyora_(Vilafranca_del_Penedès)), [Oli](https://commons.wikimedia.org/wiki/Category:Plaça_de_l'Oli_(Vilafranca_del_Penedès))) and the Cadastre's fronts. Heights, sizes of slabs and the exact places of benches, bins, lamps and tables are **estimated**. The merry-go-round of Plaça del Penedès stands on the orthophoto of 2012 and is gone on that of 2023. Its figures, the posters on the columns, the tables under the pergolas and which cars are parked at the station are **invented** |
| Cal Figarot, Carrer del General Prim 11, house of the Castellers de Vilafranca | plan from the Cadastre, heights from the laser scan. [Bought at the end of 1983, the courtyard as the heart of the house](https://castellersdevilafranca.cat/calfigarot/cal-figarot/); [restaurant, terrace, garden for the rehearsals of summer, and a hall in old cellars, acquired in 1998, for bad weather](https://castellersdevilafranca.cat/calfigarot/els-espais/); [rehearsals on Mondays, Wednesdays and Fridays, and a team that receives whoever comes](https://castellersdevilafranca.cat/els-castellers/uneix-te/entra-a-la-colla/). Furniture and decoration **estimated** from photographs on the group's site; people, their words, prices, pictures and mural, and that it is always a dry evening of rehearsal, **invented** |
| Words, order and music of the human tower there | the Catalan Wikipedia's [glossary](https://ca.wikipedia.org/wiki/Glossari_de_termes_castellers) and its pages on each part, and on the [music](https://ca.wikipedia.org/wiki/M%C3%BAsica_de_castells). The melody is our own simple version after the [score of 1926](https://commons.wikimedia.org/wiki/File:Partitura_del_Toc_de_castell.jpg) by F. de P. Bové, in the public domain. How many stand in the pinya and how fast they climb: **estimated** |
| Cinema Kubrick, Carrer del General Prim 7 | [opened in August 1994, one hall](https://surtdecasa.cat/penedes/arts/el-kubrick-compleix-20-anys); [closed in December 2021, open again since 8 June 2022](https://surtdecasa.cat/penedes/arts/cinema-vilafranca) with the Cineclub Vilafranca and the town hall; [314 seats](https://www.taquilla.com/vilafranca-del-penedes/kubrick-cinema-vilafranca-del-penedes). Heights from the laser scan; the depth of the porch, sizes and order of the rooms are **estimated**. The three films, posters, people, music, prices, hours and the booth are **invented** |
| El Grill Vilafranca, Rambla de Nostra Senyora 49 | bar, terrace, dishes, live music and the look of the room from its [own site](https://elgrillvilafranca.com/ca/contacte); heights from the laser scan. The front is **estimated** from a photograph some ten years old, the pergola too. Layout (bar on the left, the cubicle of the music at its far end, the kitchen behind that, a long room and a square one at the back, only toilets upstairs, their stair on the left past the kitchen): told by somebody of the town, December 2026. Length and width of the house: Cadastre. Wall of bottles, red curtains, mirror ball, red wood and red tubes behind the music, the paper of the stair: after photographs on its [Instagram](https://www.instagram.com/elgrillvilafranca/). Every measure inside: **estimated**. Kitchen, toilets, sofa, paintings, tables, people, music, prices and hours are **invented** |
| Shops one can enter: names, trades, addresses | [Cudié](https://www.cataniascudie.com/botigues-propies/), [Xixona](https://gelatomaps.com/heladeria/xixona-vilafranca-del-penedes/), [Celis](https://www.botiguesdecatalunya.cat/cat/botigues/forn-de-pa/vilafranca-del-penedes), [La Biciclera](https://www.labiciclera.com/), Hill (botiguesdecatalunya.cat; whether it still trades is **not certain**), [Òptica Roig](https://www.facebook.com/opticadevilafranca/), Entre línies ([public library](https://bibliotecavirtual.diba.cat/es/noticies/-/contingut/351940/politica-de-donatius-de-la-biblioteca-torras-i-bages-2024)), read in December 2026. Where the door is in the front: **estimated** |
| Shop fronts of these seven | Cudié's after a photograph of the Cadastre of 2015; signs, colours and windows of the others **invented** |
| Shops without a name on the street | that there is a shop: photographs of the Cadastre. What it sells: **invented**. Two chemists, by their names on OpenStreetMap, can be entered; the room is the one of every chemist of the game |
| Opening hours | [El Grill](https://elgrillvilafranca.com/ca/contacte), [rehearsals at Cal Figarot](https://castellersdevilafranca.cat/els-castellers/uneix-te/entra-a-la-colla/) and the [wine bar of Mastinell](https://www.penedesturisme.cat/en/activity/visit-cava-wine-bar-hotel-mas-tinell) as published; those of the shops, the Casino and the Kubrick, when Cal Figarot closes and when Mastinell opens **estimated**. Whoever comes for the first time is always let in |
| Town buses L1 and L2 | routes, stops and names from OpenStreetMap (relations 3667180 and 3667208, ODbL). Timetable, fare, ticket, colours and lettering **invented**, length of the bus **estimated** |
| Cercavila of the Festa Major | day, streets, order and the rule of keeping one's distance: [protocol of the town of 2006](https://web.archive.org/web/20220302205752/https://www.vilafranca.cat/doc/doc_10755609_1.pdf). [The dragon turns on itself and carries six points of fire](https://ca.wikipedia.org/wiki/Drac_de_Vilafranca). Only some of the many dances walk here. That a visitor helps to carry, the steps, the numbers, the words, the points and the three tunes, our own, are **invented** |
| Diada of Sant Fèlix | [groups and colours of 30 August 2026](https://es.ara.cat/misc/sant-felix-bestia_1_5835821.html), [three rounds, then pilars](https://ca.wikipedia.org/wiki/Diada_castellera), [points](https://ca.wikipedia.org/wiki/Llista_de_taules_de_puntuacions_de_concursos_de_castells), [folre](https://ca.wikipedia.org/wiki/Folre), [places in the pinya](https://ca.wikipedia.org/wiki/Pinya_(castell)), [when the gralles play](https://ca.wikipedia.org/wiki/M%C3%BAsica_de_castells). Which corner each group has, how many people fit, the order of the pinya and how hard each tower is are **estimated**. That a visitor chooses the towers, what the other groups try here, every face, the game of balance and rhythm and the sound of the crowd are **invented** |
| Cloths and flags over the streets during the feast | they hang on the balconies the game knows. How many, what is drawn on them and where each cable hangs: **invented** |
| Ball de Foc | [on 1 September, by the Ball de Diables, since 2003, with the alchemist and the Silè, up to Santa Maria](https://ca.wikipedia.org/wiki/Ball_de_Foc); [the dress of the devils](https://patrimonicultural.diba.cat/print/pdf/node/73514). The look of the Silè, the tunnel of forks, and that only part of the route is run are **invented** |
| The same shops inside | rooms, goods, prices, assistants and their words **invented**; always open here. The small plates at La Biciclera and Entre línies are **invented** |
| Booklet on the town, sold in the bookshop | facts from the [Catalan Wikipedia](https://ca.wikipedia.org/wiki/Vilafranca_del_Pened%C3%A8s), the [heritage map](https://patrimonicultural.diba.cat/), its [sheet on the catànies](https://patrimonicultural.diba.cat/print/pdf/node/73633) and the tourist office's guide of 2025; the booklet itself is **invented** |
| The story: Magí, Neus, Baldiri, the grandfather, his debt, the receipt, the race for the folder and the van | **invented**, in real streets. Neus’s vines are no real estate |
| Jobs with wages: bosses, wages, tips, steps up, prices, customers and what they say | **invented**, at real places. Months, sugar and degrees of the cava asked for in the cellar: [D.O. Cava](https://www.cava.wine/en/categories-types/serving-storing/). The castellers are volunteers and are no job |

Dates and facts in the texts come from the [heritage map of the Diputació de Barcelona](https://patrimonicultural.diba.cat/), the [Gran Enciclopèdia Catalana](https://www.enciclopedia.cat/) and the Catalan Wikipedia.

## Missions of its own

`src/cities/vilafranca-missions.js` holds the lists and places; `src/vila/` holds what they need: the market, the beasts, the harvest, the cellar and the basilica. A mission on foot is done with `emit('vila', { id })`.

Tricks (`SETS`, `GAPS`, `RUNS`), dares (`DARES`) and beasts are in that file too; errands (`JOBS`), races, road checks (`TRAPS`), hideouts and the words of the radio are in `src/cities/vilafranca-places.js`, and the pigeon's dares in `src/vila/pigeon-dares.js`. A race may ask for `night: true`: it brings the night and gives the hour back at the end. Look at a new race with `node tools/drive/race.mjs <address> <id>` and keep it well inside `outline.json`: near the line the game says that the town ends, and the race never starts.

The season of the races (`SEASON` in `vilafranca-places.js`) says where each of the seven rivals is at home and which race one has to win besides. The lines of the police radio in `RADIO` take the place of recorded ones that speak of Barcelona, and have no voice: `mute`. The cover shows the pictures listed in `tools/city-page.mjs` in place of Barcelona's film.

A room behind a door extends `Room` in `src/vila/room.js`: it gives the door, builds itself with the kit of the stations (`src/transit/kit`), and says who stands in it.

Money and jobs: `src/vila/purse.js` keeps the money (`earn`, `spend`, `has`, `get`), `src/vila/work.js` the trades. A trade is a row of `TRADES` and a method `shift(level)` of its place that plays about two minutes and answers `{ score, tips, note }`, or `null` if one walks out; wage, steps up and the page Work of the menu follow from that. Errands pay by the metre. Barcelona has none of this.

### The story

A mission of the story is a file in `cities/vilafranca/data/story/`; `story.json` has their order, who is in them (`look` and `style` of the cast, `colours`, and `seed` for skin and hair) and where the story waits. To add one, write the file and put its id in `missions`: no code. Its `steps` follow one another, and `src/story/check.js` says what each may have:

| `do` | What it asks |
| --- | --- |
| `go` | reach `to`, somebody of the `cast`, within `near` metres; `in: "van"` brings the van, `stop` halts it, `after` ends the step after so many metres |
| `talk` | the lines with `with`; `choose` gives answers, each with lines of its own |
| `board` | get in the van |
| `escape` | the owner rings the police; lose them. `cars`: how many come at once, two if it is not said; `patience`: seconds at speed until they give up the hunt and only look for the van |
| `shift` | a shift in a `room` (`cellar`), worth at least `good` of 1 |
| `dance` | the dance of a `room` (`casino`), `good` as above |
| `overhear` | two people of `story.json` (`who`) talk in a `room` and do not see her; `lines` as in `talk` |
| `race` | a race of the city (`race`) against one `rival`, whose `car` stands in `story.json`; it is won or lost, and no prize or record is kept |
| `act` | an act of the Festa Major, by its id |
| `burn` | a bowl of fire at `to`; E gives it the paper |

These say why they were lost with `fail` (she walked away) and `poor` (not good enough). `start` is a `station` or `at`, where the story waits for that mission; `places` are spots with a `name`; `feast: true` dresses the town; and somebody of the cast may stand in a second spot under another name with `is`.

Any step may have `text` (the goal; `*word*` is what to look for), a `hint`, a `message` on the phone and `checkpoint: true`, where a retry begins. Goals and dialogue are English. `node --test tools/play/story.test.mjs` reads every file. `after` names one shown when the mission is over. `film` names a film shown before the mission, once, and again when it is begun anew: a file of the same folder, listed in `films`. It is played in the town itself, shot by shot: `set` (`open`, `fire`, `train`, `platform`, or `vines`, where somebody of the cast stands `with` her), `eye` and `look` (the way of the lens), `say` (words under the picture) and `music` (a phrase of `src/story/theme.js`). `src/story/film.js` says the rest. The words and the tune are **invented**. A new kind of step is an entry of `STEPS` in `src/story/index.js` or of `DEEDS` in `src/story/deeds.js`, and of `KINDS` in `check.js`.

## Landmarks and the modernista route

A landmark is one file, `src/models/<id>.js`. `src/models/_vila.js` holds what the houses of the town share: `site()` makes `meta` from a plan in metres, the middle of the front and the way it looks; `builder()` gives fronts with moulded holes, balconies, copings, eaves, roofs and the house behind. With `tight: true` a landmark hides only the map building under its middle, so that a neighbour wall to wall stays. After a change:

1. `node tools/catalogue.mjs`, `node tools/monument.mjs <id>` (its shadows) and `node tools/shade-far.mjs`. The last one writes the files of every landmark again: keep only your own.
2. `CITY=vilafranca node tools/ghosts.mjs <id>` takes the picture for the album. In a street five metres wide the search ends up inside the house opposite: put the place in `BY_HAND`.
3. `CITY=vilafranca node tools/map-marks.mjs` draws the small pictures on the maps.

The 33 stops are `HOUSES` in `src/cities/vilafranca-places.js`. 27 of them stand in a model of their own; the other six (Rigual, Figueres, Florit, Bertran, Raurell, Batlle) are houses of the map with the front read from their photograph. The tour leads through pedestrian streets here (`RIDE` in `src/modernista.js`).

Sources do not agree on some years: Casa Estadella is Santiago Güell 1905 in the guide and Eugeni Campllonch 1908 in the heritage map, Casa Mestre 1903 or 1904, Cal Figarot for Maria Via 1888 or for [Joan Via 1889](https://patrimonicultural.diba.cat/print/pdf/node/73150). The game follows the guide.

## Roofs and trees from the laser scan

`tools/town_scan.py` reads the tiles of the ICGC in four steps: `cut work/scan <folders of tiles>`, `fit work/scan`, `roofs work/scan`, `trees work/scan work/v/osm.pkl`. It writes `roofs.json` and `trees.json`, which `src/roofs.js` and `src/green/measured.js` read. Tiles stay out of the repository. After a new door, terrace or bench run `trees` again; after a change of outlines, all four. The night map, the far shadows and the map of the small screen still have the heights by rule.

## Real fronts, street by street

1. Look at the Cadastre's photograph of each house (`RecuperarFotoFachadaGet?ReferenciaCatastral=` and the 14 letters). Keep the pictures out of the repository.
2. Write one line for each house in `cities/vilafranca/fronts/read-<street>.jsonl`. The letters are explained at the top of `tools/fronts.mjs`.
3. `CITY=vilafranca node tools/fronts.mjs cities/vilafranca/fronts raw/cadastre_bu_08306.zip work/v/world` finds the houses on the map and writes `fronts.json`; `src/facade/styles/vf_read.js` draws them.

## What came with the original in December 2026, and how it is here

| | |
|---|---|
| Lights in the windows | by the hours of [LIGHT.md](LIGHT.md), whose survey is of the city of Barcelona. What each building is for comes from the Cadastre and OpenStreetMap: `CITY=vilafranca work/venv/bin/python -I tools/uses.py work/v/osm.pkl work/v/cadastre.pkl cities/vilafranca/data`, again whenever the map has been made anew. How many people and cars are about is still said by `src/vila/pulse.js` |
| [Ladders](CLIMB.md) | 14, on blank walls with a flat roof behind; most roofs here are tiled. **Invented.** `CITY=vilafranca node tools/ladders.mjs scan a.json`, then `pick a.json`, then `check b.json` |
| [Food by motorbike](DELIVERY.md) | the kitchens are bars and restaurants of the map; that they deliver, and what they pay, is **invented**. Its wages and the fares of the taxi go into the purse of the town |
| [The tow truck](PARKING.md) | within 1.1 km of Plaça de la Vila, after three minutes, never during a mission of the story; not in the lanes of the old town, which have no carriageway. The pound on the Llevant estate and its €40 are **invented** |
| Even streets | `CITY=vilafranca node tools/land-even.mjs`, last of all, after `land-level.mjs`: half of the street points moved less than 13 cm, the most 3.4 m. The railway and its halts stay where they were |
| Blue zone | none: OpenStreetMap does not say where it is |
| [Driving the train](TRANSIT.md) | the R4, between Els Monjos, Vilafranca and La Granada |
| Left in Barcelona | the houses for sale, the tunnel of Lesseps, the measured block of Passeig de Gràcia (`src/passeig/frame.js` puts it out of reach), the gardens of La Font d'en Fargues, Studio OAK, the lap of Montjuïc, the halls of the metro |

## Bringing in what is new in the original

`git fetch upstream && git merge upstream/main` on a branch of its own. Lines here are long, so git sees conflicts where there are none: cut both sides at `;`, `,` and brackets, merge the pieces with `git merge-file`, and join them again. `src/models/index.js` is written by `node tools/catalogue.mjs`. Then look for what is new and only for Barcelona (shops, rooms, stadiums, films) and put it behind `BCN`.

## Publishing Vilafranca

`SITE_URL=https://<address> bash deploy/vilafranca.sh` builds the public copy, checks it and puts it on a Worker of its own (`deploy/vilafranca.json`): plain files, without rooms or a visitor counter. It has nothing to do with https://tourbarcelona.live, which only the original project publishes. `--dry-run` sends nothing. It asks for a Wrangler login.

## Still missing

Only the station, the basilica, the cava cellar, the discotheque of the Casino, the Cinema Kubrick, El Grill, Cal Figarot, seven shops and two chemists can be entered. Many dances of the Festa Major do not walk yet. The R4 goes as far as Els Monjos and La Granada, and these two halts have no way out: one crosses to the other platform and rides home. Only the houses within 400 m of Plaça de la Vila have their real fronts. Most shop names there are not copied yet. The porches can be looked into, not walked through.
