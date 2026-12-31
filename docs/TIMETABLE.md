# The timetable and the tracks

Every train and bus is where the companies' own timetables say, second by second. Three GTFS files, OpenStreetMap's rails, the surveyors' depths and the ICGC's terrain go in; five files in `public/data/transit/` come out.

## To renew it
1. **TMB** (metro, funicular of Montjuïc, city buses): a free key from developer.tmb.cat, then `https://api.tmb.cat/v1/static/datasets/gtfs.zip?app_id=...&app_key=...`. Its conditions ask for the words "Font: TMB, dades actualitzades el DD/MM/YYYY": change the date in `credit` in `tools/transit.py` and in `src/credits.js`. Never put the key into the repository.
2. **AMB** (buses of the towns round about): the GTFS of ambmobilitat.cat, no key. It is published for a few days at a time; its calendar reaches further, and we use it up to the day in `span`.
3. **FGC**: fgc.cat/opendata, CC BY 4.0, no key.
4. Put them where the tool looks (`<raw>/gtfs/tmb.zip`, `gtfs-amb/amb.zip`, `gtfs-fgc/fgc.zip`), set the first and last day of each in `span` in `tools/transit.py`, and run

       uv run --no-project --with osmium,numpy python -I tools/transit.py osm <catalunya.osm.pbf> work/transit/rails.pkl
       uv run --no-project --with numpy,scipy,pillow python -I tools/transit.py data <raw> work/transit/rails.pkl <facts/> <tiles/>
       python3 -I tools/transit_truth.py <raw> public/data/transit/net.json work/truth.json
       node tools/transit-check.mjs work/truth.json
       uv run --no-project --with numpy,pillow python -I tools/transit_profile.py work/transit/tracks.pkl sheet.png

   `facts/` holds one file for each station (docs/TRANSIT.md); without it depths are guessed. `tiles/` starts empty. Then `tools/ways.py` and `tools/transit/doors.mjs`, which build on these files.

A line that is new or has a new end needs its two relations of OpenStreetMap in `RAIL`. Left out: RL1, RL2, the rack railways, and AMB lines that never come near the city.

## What was decided
- **Days beyond a feed** take the same weekday of its last whole week, so the game never runs dry; holidays are then not known.
- **A bus** has only the moment it leaves in its timetable: it arrives up to 14 s before. Between two timed stops of TMB the others are shared out by distance.
- **Times no train can keep.** FGC rounds to half minutes (la Bonanova to Muntaner, 577 m in 30 s). There the train leaves on time and arrives later, taking it from its stand of at least 8 s. That is 4 % of the arrivals on rails, 34 s at most; about 0.3 % of the stops are also left late.
- **The funicular of Montjuïc** runs "every 13 minutes" in the timetable, without exact times; ours are counted from the first.
- **A stop on request** stands in no timetable. Carretera de les Aigües, on the funicular of Vallvidrera, comes from `CALLS` in `tools/transit.py`: every car calls there for 9 s, inside the printed 180 s, and the two cars pass in the loop. `python3 tools/transit.py calls` puts such stops into finished files.
- **Trains appear** at their first platform up to a minute before they leave and go from their last one after 25 to 40 s: the timetable does not say which train turns into which.
- **Stops** are the middle of the platform where OpenStreetMap has it (464 of 898), else the point it gives.

## Heights
One least-squares sum over all 58,500 points of the rails: known depths, level platforms, gradients, 6 m of earth over a tube, 6.4 m between lines that cross. Depths are counted from the street before the station's doors. Who passes over whom comes from OpenStreetMap's `layer`; the five places where that does not say are in `OVER`. **Not certain:** L1 under FGC at Plaça Catalunya, L2 under FGC at Gran Via, L9 under L5 at Collblanc are taken from their age; which direction has the upper floor of L9 and L10 was found nowhere (`upper`). L1 at Universitat really lies on two levels (trenscat.cat).

## How it is packed
Lists of rising numbers are kept as differences (`delta`), curves as differences of differences (`second`), centimetres on rails and half metres on bus ways. A pattern is a list of stops on a way, a profile its times from the first departure, a trip a list of starts of one profile in one service, a day a set of services.
