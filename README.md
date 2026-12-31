# Volta Vilafranca

**The whole of Vilafranca del Penedès as an open-world game in the browser.** Walk, cycle, drive or fly over the capital of the wine country west of Barcelona: every street, the roofs as a laser scan measured them, and the vineyards row by row up to the hills.

*Tot Vilafranca del Penedès en un joc al navegador: a peu, en bici, en cotxe o volant com un colom.*

**[Play in your browser](https://volta-vilafranca.pol-alcoverro.workers.dev)** · [What to do there](#what-to-do-there) · [How true it is](#how-true-it-is) · [Run it](#run-it)

![Vilafranca del Penedès from the air at golden hour, with the basilica of Santa Maria over the roofs of the old town.](docs/readme/vilafranca/air.webp)

> [!NOTE]
> **This is a second city for [Volta](https://github.com/jcllobet/volta), the open-world Barcelona by [jcllobet](https://github.com/jcllobet) and its contributors.** The engine, the bike, the traffic, the pigeon and much more are theirs; Vilafranca is built on top, with their whole history kept here. Play the original at [tourbarcelona.live](https://tourbarcelona.live/). This is an independent project, not an official part of Volta or of the town.

It is made for a computer with a keyboard. The game speaks English.

## What to do there

| | |
|---|---|
| ![A human tower of eight storeys on Plaça de la Vila, with the pinya in green shirts around its foot.](docs/readme/vilafranca/castell.webp) | ![Rows of vines at golden hour, with the town on the horizon.](docs/readme/vilafranca/vines.webp) |
| ![The courtyard of Cal Figarot at night: a rehearsal, with a tower standing in the middle.](docs/readme/vilafranca/rehearsal.webp) | ![The town hall on Plaça de la Vila, lit at night.](docs/readme/vilafranca/night.webp) |

- **Raise a human tower.** At Cal Figarot, the house of the Castellers de Vilafranca, somebody winds your sash and you take a place in the *pinya*.
- **Live the Festa Major.** Carry the dragon through the *cercavila*, call in the *pinya* on Sant Fèlix before a full square, run under the sparks of the *Ball de Foc*. The menu has a page for it.
- **Go in.** The basilica and its crypt, a cava cellar, the old theatre of the Casino as a discotheque, the Cinema Kubrick, El Grill, the station, seven shops and two chemists. They keep opening hours, and the market comes on Saturdays.
- **Work for a living.** Serve at the market, pick grapes, riddle cava, run the grill, the box office or the decks, deliver by bike, or food by motorbike from the bars of the town. Then spend it.
- **See the town.** The official route of 33 modernista buildings, 54 sights, the dragon, the eagle and the giants of the Festa Major.
- **Or misbehave.** Races, tricks, errands against the clock, a parked motorbike, a ladder up to the roofs, the town bus, and the R4 to the next village, also from the driver's seat. A car left in the way is towed.

Press `Esc` for the menu and the keys. The page **Work** shows where jobs and shops are.

## How true it is

| | |
|---|---|
| Buildings | all 6,994 of the municipality, on the footprints of the Spanish Cadastre |
| Roofs and heights | 5,878 measured in the laser scan of the Institut Cartogràfic i Geològic de Catalunya |
| Trees | some 19,000, most of them found in the same scan |
| House fronts | 1,196 around Plaça de la Vila, drawn one by one after their photographs in the Cadastre |
| Landmarks | 42 with a model of their own |
| Squares | eleven, with their real paving and furniture |

What is measured, what is estimated and what is invented is written down row by row, with sources, in **[docs/CITIES.md](docs/CITIES.md)**. In short: the town outside is as real as we could make it. Interiors, people, prices, films, music and what anybody says are invented, also where a place carries its real name.

**Know a corner we got wrong?** [Open an issue](https://github.com/polalco13/volta-vilafranca/issues/new) with the street and what you remember. Press `P` in the game for a picture.

## Run it

[Node.js](https://nodejs.org) 22.12 or newer. The data of the town is in the repository; no keys and no downloads are needed.

```bash
git clone https://github.com/polalco13/volta-vilafranca.git
cd volta-vilafranca
npm ci
npm run dev:vilafranca
```

Open [localhost:5199](http://localhost:5199/). `npm run dev` without the name of the town starts Barcelona: both cities share one engine, so that what gets better in Volta can be brought here.

- **What belongs to Vilafranca:** [`cities/vilafranca/`](cities/vilafranca/) (its data), [`src/cities/`](src/cities/) (places and missions), [`src/vila/`](src/vila/) (interiors, jobs, market, shops) and the landmarks in [`src/models/`](src/models/) marked `city: 'vilafranca'`.
- **How another town is made:** [docs/CITIES.md](docs/CITIES.md).
- **The Catalan texts:** [docs/LANGUAGE.md](docs/LANGUAGE.md). The game speaks Catalan and, if you ask it to, English.
- **How the engine works:** the [README of Volta](https://github.com/jcllobet/volta#readme) and [docs/](docs/).

Improvements to the engine or to Barcelona belong in [the original](https://github.com/jcllobet/volta/blob/main/CONTRIBUTING.md), not here.

## Credits and licences

- **Volta** by jcllobet and contributors, [MIT](LICENSE). It started as a fork of Altan Tutar’s [Boris Bikes](https://github.com/terminum-labs/boris-bikes). What was added for Vilafranca is under the same licence.
- **Map** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). **Buildings:** Dirección General del Catastro. **Terrain, laser scan and aerial pictures:** [ICGC](https://www.icgc.cat/), CC BY 4.0. **Hours at which the windows light up:** Idescat, *Enquesta de l'ús del temps* 2024.
- Everything else, asset by asset: **Credits** in the game, [public/licences.txt](public/licences.txt) and [docs/licences](docs/licences/).

The businesses, associations and institutions in the game have no part in it. Their names belong to them.
