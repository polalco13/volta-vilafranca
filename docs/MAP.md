# The map: the whole municipality

## Roof survey

Use [ICGC Territorial LiDAR](https://www.icgc.cat/en/Geoinformation-and-Maps/Data-and-products/Elevations/Territorial-elevations/Territorial-LiDAR) tiles in ETRS89 / UTM zone 31N and the current `public/data/cells` and `land.json`. The survey is offline. It does not need Mapbox.

```sh
uv run --no-project --with 'laspy[lazrs]' --with numpy --with scipy --with pillow --with pyproj python tools/roof-survey.py work/monuments/laz > work/roofs.csv
```

Add `--layer public/data/roof-scan.json` only with the full tile collection. The optional [city map](GPS.md) layer samples one classified roof metre every 4 m. Each value is metres above the game terrain, rounded to the nearest metre. Zero means no usable sample. A gap does not prove a building is missing.

The CSV ranks absolute differences. A positive gap means the scan is higher. The survey uses the highest class 6 return in each square metre, excludes a one-metre rim and courtyards, then requires at least 16 samples and 65% interior coverage. It compares the median roof elevation minus the median ground level around the footprint against the cell record. Spread is the 90th minus the 10th percentile. The survey does not measure custom landmark meshes. Check those, overhangs, changes since the flight, steep slopes and neighbouring roofs before accepting a correction. For thin structures such as Les Tres Xemeneies, inspect the original returns and city heritage positions instead.

`tools/surveyed-roofs.mjs` lists reviewed corrections by mean outer-ring position, old height and new height, all in metres. A fifth field can set an interior spot check for a concave footprint. The cell and GPS map builders both use the corrections. Generate cells in a separate output directory and compare before replacing files: `tools/cells.mjs` clears its output cells and does not restore street detail from a world without baked street data.

**Optional Mapbox comparison.** With Mapbox CLI 2.2 signed in, run `node tools/mapbox-check.mjs`. It makes up to nine read-only Tilequery calls: seven reviewed roofs, the middle chimney and the Sant Antoni market roof. The last two use landmark heights. It reports [Mapbox Streets v8](https://docs.mapbox.com/data/tilesets/reference/mapbox-streets-v8/#building) building heights, not Mapbox Standard landmark meshes. Multiple matches and missing heights do not produce a difference. Results are for inspection only. No Mapbox data or credentials go into the game.

## Build the base map

    B=/path/to/data/raw      # OpenStreetMap extract, Cadastre, Open Data BCN
    python -I tools/extract.py   $B/cataluna-latest.osm.pbf work/osm.pkl        # 4 minutes
    python -I tools/cadastre.py  $B/cadastre_bu_08900.zip work/cadastre.pkl
    python -I tools/outline.py   work/osm.pkl $B                                # public/data/outline.json
    python -I tools/build_map.py work/osm.pkl work/cadastre.pkl $B work/stations.json work/world   # 3 minutes
    node tools/kerb-ease.mjs work/world      # once after every build
    node tools/map-check.mjs work/world      # must end with "the map is whole"

`outline.json` is the edge of the ride area for everybody: the municipality, its harbour, 300 m of sea, and the road to Santa Creu d'Olorda. The ground goes on for 100 m beyond it. No house stands further out than that; there the horizon begins. `src/city.js` has only the box round it.

What `streets.json` has beyond the numbers the game always read, one entry for each edge unless it says otherwise:

| section | type | meaning |
|---|---|---|
| `nobike` | uint8 | 1: ring road or motorway, for cars only. Routes and errands must leave it out |
| `layer` | int16 | OpenStreetMap's layer: 0 on the ground, 1 and more on a bridge, below 0 in a cutting. Two edges that cross without a common node on different layers do not meet |
| `steps` | lines | flights of steps, not in the graph. A line climbs, where the map knows which way is up |

- Edges of rank 6 are living streets. Only `surface=asphalt` gives them a carriageway, kerbs and asphalt instead of the district's road material. The kerbs are an estimate: the surface tag does not say whether the street is level. Other living streets and pedestrian streets keep wall-to-wall paving. The game does not add random rows of parked cars on living streets.
- Edges of rank 11 are tracks and paths: `flush` is 1, the surface is gravel, 1 to 5 m wide. No cars, lamps, signals or stop lines.
- Tunnels are left out, so a ring road ends where its tunnel or cover begins and starts again behind it. The one exception is the tunnel under Plaça de Lesseps, which has its own data and code: [TUNNELS.md](TUNNELS.md).
- Trees in the woods, on the scrub and in private gardens are placed by rule (steady for each place); all others come from the city's inventory.
- Gardens: ground round houses that stand apart, up to the pavement. In Sarrià-Sant Gervasi and Pedralbes all ground between such houses that the map says nothing about.

![Carrer de Francisco Giner in Gràcia, before and after using the asphalt tag](living-street.webp)

**Logos.** `public/data/logos/<id>.webp`, 96 px, 177 companies: the icon each shows on its own site. `python3 -I tools/logos_fetch.py public/data/companies.json raw/` fetches them, `node tools/logos.mjs raw/ public/data/logos sheet.jpg` draws them small and makes a sheet to look at (throw out wrong, blank and 16 px ones by hand); `logo` in `companies.json` names the file. A company without one keeps the plain sign.

**What the buildings are for.** `tools/uses.py` asks the Cadastre and OpenStreetMap and writes `public/data/uses.json` (20 KB): the numbers of the 8,500 buildings that are offices, schools, hospitals, hotels, shops, workshops or public; all others are homes. The parts of a building vote by their size. The key is the number that `build_map.py` gives each building, so run it again after every new map:

    uv run --no-project --with numpy --with shapely python -I tools/uses.py work/osm.pkl work/cadastre.pkl public/data
    node tools/uses-check.mjs        # nine places everybody knows

`src/uses.js` reads it before the first house is built; `src/buildings.js` gives every plot its `purpose` and `epoch`, and the walls their share of both.

