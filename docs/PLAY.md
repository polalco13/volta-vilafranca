# The game on top of the ride

Everything is in `src/play/`. `src/main.js` makes one `Play` (index.js), calls `before()` ahead of the bike, `step(dt, clock)` after it and `frame(dt, seen)` once a picture. `tricks.js` wraps `bike.update`, `bike.camera`, `bike.place`, `feel.frame` and `traffic.hit`, and hands the ride back whenever both wheels are down.

![The first bike lesson and the mission list after a bunny hop. The diamond marks the tracked mission. More bars mean a harder mission.](mission-tracker.webp)

| File | What |
|---|---|
| `tricks.js` | The bike on one wheel, in the air, on an edge, on its side. One method for each: ground, air, wheelie, stoppie, grind, castell, down |
| `poses.js` | The body in each trick, from outside (`poser`, called by `hero.js`) and through her own eyes (`Own`) |
| `course.js`, `course-kinds.js`, `spots.js` | Kerbs, benches, and what was set down by hand: 34 ramps, ledges and steps, 14 gaps, 11 runs (five in Sants, Gràcia, Sant Andreu, Carmel and at the Fòrum). Walls and paving are known only where cells stand, so each is settled when the rider comes near. `streets.height` knows them. The bike goes by the measures in `course-kinds.js`; what one sees is [art](ART.md) made to fit them |
| `score.js`, `fare.js` | Sums without pictures. `node tools/play/check.mjs` tests them |
| `deeds.js`, `heat.js` | Points of the city, and the stars of the Guardia Urbana |
| `patrol.js`, `roadblock.js`, `patrolhud.js` | The pursuit: motorbikes behind her, cars and officers ahead of her, and what of it is on the screen. See The pursuit below |
| `runs.js`, `dares.js`, `gaps.js` | Runs and dares count through `Play.count(what, n, max)` |
| `lesson.js`, `walk.js` | First lessons for bike, pigeon, car and walking. The [driving lesson](DRIVE.md) covers the pedals, steering, boost, radio, Self-drive and taking back control. Use Skip or Enter to end a lesson. Each mode remembers its own lesson. |
| `missions.js`, `missions.css` | After a lesson ends, the top left shows the easiest unfinished mission. Open the heading to track another mission. Click the tracked mission for a hint. Each mode remembers its selection and credits any mission you complete, even during a lesson. |
| `../moment.js` | Time of day, weather and graphics at the top right. It shows `saved.clock`, `saved.rain` and `saved.quality`, including changes from the Ride menu |
| `cards.js` | Keeps everything on the screen apart: a new card that may meet others belongs in its list |
| `purse.js` | Pocket money, €25 a day, for the beach vendors and the shops: `docs/SUPERMARKETS.md` |
| `day.js` | The light: it follows the city's one clock (`src/transit/clock.js`) and the true sun of the day. How one light goes over into the next: `docs/LIGHT.md`. `DAY.speed`: only for the hire and its meter 1 second is 30 |
| `bus.js` | Events between this and the street (react, honk, thieves). Not ours: see the list at its top |
| `mask.js`, `snatch.js`, `snatchrun.js`, `phones.js` | Thief mode and its button, phone snatching from the bike, the run Pispa!, and the phones, ranks and headlines: see Phone snatching below |

[Banc Barcelona](BANK.md), in `src/bank/`, is a caper on foot that ends in the same pursuit: it calls `heat.steal()` as a snatched phone does.

## Up a kerb
Tap Space (A on a pad) early enough for the front tyre to clear the stone, or slow to walking pace and take it square on. A late hop can still catch the front wheel. Rolling up costs speed and knocks the bars towards the line of the kerb. `Tricks.kerb` rolls `dice()` once on the way up at 1.8 m/s or more. The faster and more sideways the approach, the more likely a fall. A wheelie or a step down gives a smaller knock without that risk. A dropped kerb at a crossing is a smooth way up.

## Walking, the edge, and where to
| File | What |
|---|---|
| `walk.js` | Walking as its own way to be in the city, beside bike and pigeon (the switch at the bottom right, `Z`, the first screen). It wraps `foot.js`, which says how she moves: mouse, seats, ways round posts, passers-by, steps by what is underfoot, four small lessons. `go('walk' / 'bike' / 'pigeon')`, `free`: no hire runs |
| `trip.js` | Metro, FGC and bus on the maps, and the guide along a journey. The journey itself is worked out by `src/transit/journey.js` (rounds over the real timetable, a few milliseconds at a time) |
| `../boats/` | Hire boats: a motorboat and a jet ski in Port Vell and Port Olímpic, `docs/BOATS.md` |
| `edge.js`, `expand.js` | The card at the edge of what is built, and the prompt for the next square: `docs/EXPAND.md` |
| `spawn.js`, `spawn-places.js` | Where to start: twelve places with pictures from the game, a search, any point of the map |

As a pigeon, press `C` to aim. The bird slows and flies level while you move the sight with `WASD` or drag. `Space` drops, `C` cancels, and `G` switches the sight off for extra points. A gold sight leads a moving target. `V` switches to the bird’s eyes. Press `E` over a red run ring or a walking activity to land in the right mode before it starts.

Press `B` or choose **Eat ∞** to eat pocket seeds, even in flight. You never run out of seeds. The count beside the button shows how many drops you have left. A full belly gives 14.

**The Crumb Society** has five cases. Fly through the gold rings at Plaça de Catalunya to meet Mercè. Each pickup or delivery starts a conversation on entry. `E` or `Space` advances the dialogue. `J` tracks or leaves the case. Each delivery saves the next starting point. While carrying a dispatch, `Q` locks a lookout within 42 m and `F` dives with claws.

Follow the smell through the rings at Port Olímpic and Bogatell before visiting Lola. The last case takes place at the Sagrada Família’s Nativity entrance. Aim at a visitor with a clean hat. The flock drops with you. Hit all eight visitors, then fly back through Mercè’s rings.

`VOICE_CHARACTER_LIMIT=2300 node --env-file=.env tools/voices.mjs --post` generates missing ElevenLabs speech clips. It spends credits. Add a clip ID such as `post-1-send-1` to replace just that line. The paper notes are silent.

Her bike is sunk below the street during a walk, not hidden: its lamp is one of the scene's lights, and one light less makes every material new (35 s).

`node tools/play/robot.mjs tools/play/<script>`: `walk.mjs` the three ways and seats, `stroll.mjs` long walks along real ways (stuck? smooth?), `edge.mjs` card, prompt, chooser, `edges.mjs` the edge by bike, pigeon and from a station, `trip.mjs` a journey, `spawn-shots.mjs` draws the pictures again. `node tools/play/first-screen.mjs walk`; `node tools/transit/journey.mjs` checks journeys against the timetable.

## The nightclub

Razzmatazz, Carrer dels Almogàvers 122: dance to the beat, order at the bar. [NIGHTCLUB.md](NIGHTCLUB.md).

## Studio OAK

The workshop of Linus Ekenstam in Poblenou, from his own 3D model. On foot, press E at the open gate, cross the patio, press E at the white door and climb to the office. [LINUS.md](LINUS.md).

## The harbour cable car

On foot, press E at a red portal below the Torre de Sant Sebastià, the Torre de Jaume I or in the gardens of Miramar. The cabins keep to a timetable; T skips the wait and, on board, most of the way to the next tower. See [the cable car](CABLECAR.md).

## Camp Nou penalties

On foot, open the map with M, search for `Penalties` and choose **Camp Nou · Penalties**. **Start here** takes you to Travessera de les Corts. Press E outside the stadium. Aim with the mouse or arrow keys. Hold the mouse button or Space and release to shoot. At half power the ball reaches the height you picked. A softer kick drops more. A harder one rises. On a gamepad, aim with the left stick and hold A. After five kicks press Enter or A for another round. Esc or B returns you to the street.

The models show a proposed finish, not a survey of the construction site. They interpret the club’s plans for [Spotify Camp Nou](https://www.fcbarcelona.com/en/news/708165/this-is-the-futur-camp-nou) and the [Nou Palau Blaugrana complex](https://www.fcbarcelona.com/en/card/708217/this-is-the-new-palau-blaugrana). The two Barça Escola pitches sit above the smaller arena and ice rink on the former Miniestadi site. The goalkeeper is an original player, not a likeness of a specific footballer.

## Pharmacies

On foot, press E at any pharmacy front to go in: [docs/PHARMACIES.md](PHARMACIES.md).

## Vil·la Lorda

Search the map for `Lorda` and walk up the steps by the bronze gate. The house is invented, its empty plot is not. [How it is made](VILLA.md).

## Casa dels Tarongers

Search the map for `Tarongers`: a Mediterranean villa with orange trees and a pool on the Avinguda de Pearson, open to visitors. The house is invented, its empty plot is not. [How it is made](TARONGERS.md).

## Buying a home

Search the map for `Vilars`: an estate agency on the Avinguda de Pedralbes. Go in and press E at the counter. Mercè shows three houses on her model table, sets the route to their doors and sells them: Casa dels Tarongers, the Passeig de Gràcia penthouse and Vil·la Lorda. What you carry out of the bank, earn with the taxi and food deliveries and win in races pays for them. In a house of your own, E beside the bed sleeps until morning. [How it is made](AGENCY.md).

## Parking

In a blue bay, from nine to eight, buy a ticket or risk a fine. A car left in the middle of the road is towed: follow the orange mark to the car pound and press E. [How it works](PARKING.md).

## Parachute jumps

On foot, open the map, search for `Parachute` and choose a tower. Press E at the lift, walk to the end of the board and press Space. Space again opens the parachute; W A S D steer it to the rings. More in docs/PARACHUTE.md.

## Saló Motors

A showroom at Passeig de la Zona Franca. Walk in, press `E` at a car, pick its paint and drive it out of the door. See [SHOWROOM](SHOWROOM.md).

## Construction sites

[Open Data BCN · Obres](https://opendata-ajuntament.barcelona.cat/data/ca/dataset/obres) is the Ajuntament de Barcelona’s public works register (CC BY 4.0). `node tools/worksites.mjs` refreshes `src/worksites/active.json` from the daily feed. To repeat a snapshot, use `node tools/worksites.mjs YYYY-MM-DD path/to/obres_espai_public.json` with the original download. Run it after changes to the street or cell data. No city service is required at play time.

The importer keeps `En execució` projects whose dates include the snapshot day. It merges districts by project code and finds one accessible street edge near each mapped footprint. It checks the ground, buildings, crossings, bike lanes, street furniture and space for people to pass. The reported `distance` is an upper bound in metres from a sampled boundary point. Citywide records without a footprint are not placed. Check the `missing` list before accepting a refresh.

The sign identifies the project. Staged equipment illustrates the work, not the exact position of machinery. At La Rambla 2 the project description specifies a tower crane. At Portal de l’Àngel 19–21 it mentions cranes and trucks. The game omits the Camp Nou worksite because it shows the projected stadium. The sites do not reroute traffic.

Walk or ride slowly towards the crew in daylight. One worker can speak within 8 m if the player is looking their way and no wall intervenes. Leaving the site and waiting two minutes allows another greeting. The scripts in `src/worksites/lines.js` are fictional. Spoken Catalan and Spanish use the street mixer and show an English translation. Lines can refer to the current jacket, stripes or raincoat. Personal banter uses only the selected adult character’s profile, never a player’s name or appearance.

`VOICE_CHARACTER_LIMIT=2000 node --env-file=.env tools/voices.mjs works` regenerates those clips with ElevenLabs. This spends credits. The limit covers submitted text, including retries, for that invocation. Do not rerun it to refresh the map.

## The screen
The round button with the mask (thief mode, on the bike only) stands above the bike; up to 640 px wide it stands above the speed. The seven round buttons keep one place at the bottom right, on the bike, on foot, as the pigeon and in the car (docs/DRIVE.md), with the speed above them (`src/pigeon/ui.js`). Up to 640 px wide they are a row along the bottom and the small map stands above it; up to 560 px high the speed stands beside them. From 700 px the times of day are words, below that signs. A device whose main pointer is a finger, phone or tablet, sees `tools/hold.mjs` instead of the game.

## Rules of the points
Value of a chain = sum of its tricks x how many. Banked .42 s after both wheels are down and nothing else has begun; lost in a fall. The same trick again gives three quarters, never under a fifth. 5,000 points fill the special bar.

## Tariff
Bicing, electric bike, flat rate since 16 January 2026 (bicing.barcelona/tarifes, seen 25 December 2026). Read as: 0.40 for the first half hour as a whole, 1.04 for each further half hour that has begun up to two hours, 5.75 for each hour that has begun after that. So 29 min 0.40, 31 min 1.44, 95 min 3.52, 130 min 9.27.

## Tests
`node tools/play/check.mjs` does the sums without a browser. `node tools/play/robot.mjs <script>` plays the real game with key events and saves pictures and films under `work/tricks/`:
`lesson.mjs` the six steps with keys alone, `tricks.mjs` every trick, `body.mjs` through her own eyes, falls into walls, walking back, `ramps.mjs` all that was set down, `run.mjs` two minutes at the MACBA, `reach.mjs` can everything in a run be ridden to, `hire.mjs` bill, police, the day, `pad.mjs` a gamepad, a dare, milliseconds.

## Phone snatching
**Thief mode is off** until the button with the mask is pressed, and off again after a reload (`Snatch.toggle`, `Snatch.on`). While it is off there is no mark over anybody and E takes nothing. Starting Pispa! turns it on; turning it off ends Pispa!, but does not call off the police.

Ride at more than 1 m/s in thief mode. Look for the price above somebody holding a phone. Press E or tap the prompt within 8 m. The mark turns yellow within reach (3.8 m), even just behind the bike. An early press waits up to one second. In free play as in Pispa!, people ahead take out their phones. Teenagers, old people, mums, dads and the guard are never robbed (`SPARED` in `phones.js`).

- Somebody who has been looking at the bike for more than 0.55 s (`p.heed` to `p.stop` of people.js: a bell, a near miss, riding on the pavement, a snatch close by) holds on to it. The mark says *Looking!*; trying costs 0.7 of a star.
- Every snatch sets the heat to three stars (`Heat.steal`) and starts the pursuit. The phone goes into the bag. When there are no stars and nobody behind her any more, the bag is sold. Caught (`fined`), the phones go back. Getting off the bike during a pursuit leaves them in the basket (`abandoned`). `saved.play.snatch` keeps what was sold, phones, times caught, the best run.
- The victim shouts a line of `phone` (or `spotted`) in lines.js. These lines have no recording yet: they are shown, not heard, until `tools/voices.mjs` speaks them.
- **Pispa!** (menu, Tricks): 3:30 on the bike, where she is. Snatches within 17 s of each other are a streak: 2, 5, 8 and 12 give ×2 to ×5. Over 8 m/s a phone is worth a quarter more. Two people with a phone out are kept in clear view ahead: a walker takes one out, or somebody new stands at the kerb 40 to 72 m on; one in four of them looks up every few seconds, one in sixteen is an influencer live. Caught ends the run. When time is up with the police behind her, she has 30 s to lose them, or the bag is dropped. Getting off the bike ends it. The card gives a rank and tomorrow's front page.

## Getting your phone back

On La Rambla, a crew can take **your** phone while you ride without the mask or walk. The thief who takes it keeps it. Follow the red **Your phone** mark on screen and the moving thief on the map. Sprint with Shift and catch the marked thief by contact.

Up to two accomplices run into your path and brace. Steer around them, or press E (R3 on a gamepad) or tap **Shove or dodge**. An early press applies to that blocker when you get close. Running into one without shoving slows you down. Shoving never recovers the phone or counts as hitting an innocent. The crew leaves when you recover the phone or the thief escapes. Elsewhere, lone thieves still rob passers-by (`thieves.js`, `crew.js`).

## The pursuit
`Heat` counts the stars; at three it starts `Patrol`. `force` is 0 for bad riding (one motorbike, half tired already) and the number of phones in the bag for a theft: two motorbikes, three from the third phone on.

- **Behind her.** The motorbikes (`src/models/moto_guardia.js`, loaded when thief mode is first turned on) ride along the way she rode, 4 to 11 m behind. Every few seconds one comes up beside her into view. After `FRESH` seconds they tire over `FADE` seconds, and they slow down in corners: that is where she gets away. A new snatch wakes them up.
- **Ahead of her** (`roadblock.js`, thefts only, every 11 to 19 s by turns). A patrol car comes towards her in a lane without other cars and stops across it. It is solid: go round it. An officer runs at her from the pavement: swerve in the last metres, or ride at 31 km/h or more and they jump aside; slower, they grab the bike.
- **Caught**: under 19 km/h with a motorbike within 3.5 m for about two seconds, or for longer under 27 km/h. **Lost**: three seconds out of everybody's sight, by a corner or by 40 m.
- **On the screen**: blue light from both sides, stronger the closer they are; it swells about once in two seconds and stands still with reduced motion. A card says how far they are, and fills up red or green. They are on the small map.
- `traffic.patrol` holds all their vehicles (`traffic.police` are the cars of the car chase, which have bodies). The traffic draws them and waits for them, `ears.js` gives them the siren.

Measured on 27 December 2026 with simulated rides over the real street map (24 a kind, four quarters): at full speed 81 of 96 got away, with a median of 60 to 65 s in each quarter; at 25 km/h all were caught, after 10 to 19 s.
