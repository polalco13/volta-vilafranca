# Keys

One table for the whole game. The menu (Esc, Keys) shows `PAGES` of `src/play/keys.js`: change both together. A key means one thing in one situation; `mode()` as `src/main.js` gives it to `Play` says which situation holds: `ride`, `foot` (also while a question is open), `drive`, `docked`, `pause`, `fly`.

| Key | On the bike | On foot, in the street, a station or on board | In an interview | Big map |
|---|---|---|---|---|
| Z | on foot, at once and free | back to a bike: from the station she stands at, else one comes | | |
| Tab | the pigeon | the pigeon, and back again | | |
| W S, up down | pedal; brake, at a stop walk back | walk | up and down the answers | arrows move the map |
| A D, left right | steer; in the air spin | turn; while the mouse is held by a click into the picture, walk sideways | slider, sides | arrows move the map |
| Shift | full speed, up to 40 km/h | run | | |
| Space | hop, hold for higher | jump or [climb](CLIMB.md) what stands in front; tackle when the ring is green | say it, go on | |
| E | shove a blocker in a phone chase; in thief mode, riding past a phone in somebody’s hand: snatch it; else dock within reach, else get off when standing | shove a blocker in a phone chase; otherwise the nearest of: open question's first answer, police desk, company door, [pharmacy](PHARMACIES.md) door, the door of a supermarket or corner shop, own bike, the door of [Banc Barcelona](BANK.md), the gate and the white door of [Studio OAK](LINUS.md), a bike at a dock, a bench or a chair of a terrace, the gate of a ride on the Tibidabo (on it: get off, Shift faster, V from outside), a car in Saló Motors; at a bus stop wave, on board tap the card and sit; at a red portal of the cable car the lift, up and down | say it, go on | |
| 1 to 6 | tricks J K L I O U | 1 to 4: answers | 1 to 9: answers | |
| J K L I O U | bar spin, wheelie, grind, no hands, no feet, special | | | |
| F | the finger | | | |
| B | bell | at a stop the next bus sooner; on board ask to get off | | |
| C | skid | walking pace or jogging | | |
| Q | look behind | | | |
| Enter | skip the lesson, otherwise start a run | skip the lesson | say it, go on | in the search: go to the first |
| X | drop the errand | during a chase: report the theft instead, else drop the errand | | |
| R | back to the street | back to the street | | |
| V | view | view | | |
| M | big map | big map | | close |
| G | forget the goal | forget the goal | | forget the goal |
| / + - | | | | search, closer, farther |
| T | time of day | the same; on a platform the next train sooner, on a landing of the cable car the next cabin, on board the next tower | | |
| P H | camera, hide the display | the same | | |
| Esc | menu | menu | leave | close |

Enter skips the current lesson in all four modes. The Skip button does the same. A small row at the bottom shows the main keys for the current mode.

In the sea, off a beach (`src/beach/swim/index.js`, docs/SWIMMING.md): W A S D wade and swim, Shift faster, hold C to dive, hold Space to come up, V her own eyes, R back to the beach. Z, Tab and N wait until she is ashore. Gamepad: L3 dives, A comes up.

In the car (`src/drive/index.js`, docs/DRIVE.md): W go, S brake and at a stop backwards, A D steer, Space handbrake, Shift boost, C slow motion, V cycle through chase, driver’s seat, bonnet and wheel views, Q look behind, B horn, F flash the headlamps, J self-drive to the map goal or take over, Y open or close the radio, [ and ] tune the previous and next stations, U show the doors while stopped in or standing beside your own car (1–4 toggle front left, front right, rear left and rear right), E stop and get out, R back to the street, Enter at a golden ring or beside a rival at a red light: race, X gives the race up, N out again, Z on foot, Tab the pigeon. M, T, P, H, G and Esc as always. N on the bike or on foot calls the car; as the pigeon it is a dare.

At the desk of a train (`src/transit/drive/`, docs/TRANSIT.md): B on a platform or on board takes the train, and leaves it at a platform with the doors open; W and S move the handle one step, held they go on; E doors, Space emergency brake, C stop assist, T on to the time of departure, V cab or beside the track. X leaves like B. The buttons on the screen do the same.

In a hire boat (`src/boats/`, docs/BOATS.md): W throttle, S brake and at a stop astern, A D steer, Shift faster, V helm or chase view, E step ashore at a quay, R back to the mooring at once.

On a ladder up a house wall ([Climbing](CLIMB.md)): walk into it to take hold, W up, S down, Space jumps off low down, R back to the street. Gamepad: A jumps and climbs on foot too.

On the lifts and platforms of the four towers, and in the air (`src/jump/jump.js`, docs/PARACHUTE.md): E up, down again and off a roof, Space jump and open the parachute, A D steer, W faster, S brake.

On foot beside a car that is not one's own, E steals it (`src/drive/steal.js`). Beside a parked motorbike, or a scooter that has stopped in the traffic, E takes that one (`src/drive/moto/`, docs/MOTORBIKE.md); the keys are those of the car, V shows chase and her own eyes. I offers food to deliver (`src/drive/delivery/`, docs/DELIVERY.md) where a car offers taxi fares: 1–3 choose a round and later the next address, X drops it, on foot too. With a gamepad X boosts and Y is slow motion.

At the car pound (`src/drive/parking/`, docs/PARKING.md), E gets a towed car back. Until then N only says where it is.

## Buttons on the screen

| Where | What | Same as |
|---|---|---|
| top right | time of day: Now, Morning, Midday, Golden hour, Night, Late night | T or Ride → Time of day |
| top right | weather: Dry, Rain | Ride → Weather |
| top right | graphics quality: Auto, Low, Medium, High, Ultra | Ride → Graphics |
| top right | menu and settings | Esc |
| bottom right | bike, walk, pigeon, car; as the pigeon also "Bike, come here" | Z, Tab, N |
| bottom right, above the bike | the mask: thief mode on and off (on the bike only) | |
| bottom left | click the small map to open the city map | M |

The game remembers your time, weather and graphics choices. Auto starts at Medium, or Low if the browser reports limited hardware or the last ride needed Low. Without a saved Auto result, it also starts at Low if the browser reports up to eight logical cores and the Medium picture would have at least as many pixels as 1920 × 1080. It lowers detail when frames often run late and raises it after a smooth stretch. The selector still shows Auto. Auto goes up to High. Choose Ultra yourself for full resolution.

In the metro, only the menu and settings button stays at the top right. The map, camera, menu, a docked bike, interviews and the edge of the map hide what they do not need.

Who listens: `src/main.js` (CODE, TAP), `src/play/keys.js` (HOLDS, TAPS, gamepad), `src/play/ask.js` (digits, only while a question is open; it stops them there), `src/play/bigmap.js` (G always, the rest while open), `src/play/interview/ui.js` (first in line while an interview runs; `door.js` stops everything it does not use). `src/play/walk.js` (Z, C, Tab and Enter on foot, the mouse, seats). What stations, trains and buses know of keys stands in `foot.more`; so does the nightclub, where E on the floor dances and E on the beat goes to the next move ([NIGHTCLUB.md](NIGHTCLUB.md)). E on foot is dealt out by `key()` in `src/play/foot.js`, in the order of the table. E on the bike asks `src/play/snatch.js` first, then foot.js.

Gamepad in the car: RT go, LT brake, left stick steer, A handbrake, right view, up horn, left flash, down look behind, R3 get out.

Gamepad: A hop, B wheelie, X bars, Y grind, LB feet, RB hands, LB+RB special, LT brake, RT pedal, L3 skid, R3 = E, D-pad up bell, left finger, right view, down look behind, Back run, Start menu.
