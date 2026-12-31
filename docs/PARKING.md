# Parking: the blue zone and the car pound

What becomes of a car she gets out of. Ported from my own game, Barcelona Open City.

![The parking meter’s question, a fine, the way to the pound, and its counter](parking-look.webp)

**The blue zone.** In a bay painted blue, from 9:00 to 20:00, a card offers a ticket for €3. It lasts three minutes. Come back after more than 45 seconds without a valid one, and there is a fine of €60. This goes for her own car and for a stolen one, not for motorbikes.

**The tow truck.** A car or motorbike left where others drive, within 3.2 km of Plaça de Catalunya, is towed after 45 seconds in which she is more than 60 m away. The seconds stop while she is nearer. Bays along the kerb are safe, whether they are painted or not. The truck is never seen, and waits until she looks elsewhere. A stolen car is simply gone. Her own stands at the car pound in Carrer de los Castillejos, near Glòries: an orange mark on both maps and a ring on the pavement, there only as long as her car is. `E` in the ring gets it back for €150.

**N in the meantime.** Nobody brings her a car while hers is at the pound. `N` says where it is and, if the map has no other goal, sets the way there. The charging points and the races ask for the same car. Whoever has less than €150 pays what she has, even nothing, so she always gets it back. The car stays there after a reload. A new car from [Saló Motors](SHOWROOM.md) takes its place.

**Which clock.** The hours follow the one clock of the city (`src/transit/clock.js`), which the light, the trains and the display in the car show too: the real time in Barcelona, unless she has chosen another time of day. The seconds of a ticket are seconds of play.

**Money.** `src/play/wallet.js` adds up the bank, the taxi, the food deliveries and the races, less what went into [homes](AGENCY.md) (`homes.spent`) and into tickets, fines and the pound (`fees`). It never falls below zero, and a message names what was really taken. The €25 a day for the beach and the shops are another purse. A fine after a [chase](CHASE.md) comes off the race winnings, as before, but no longer takes euros that are spent already.

| File | What |
|---|---|
| `src/drive/parking/rules.js` | hours, sums, distances; no three.js. `node --test tools/drive/parking.test.mjs` |
| `src/drive/parking/index.js` | `Parking`, stepped by `Drive`: the card, the fine, the tow, the pound |
| `src/play/wallet.js` | `balance`, `charge` |

The bays are those the road painter lays down in blue, from the city’s table of regulated parking (`public/data/zones.json`): it hands the list to each cell as `cell.blue`. **Invented:** the sums, the times and the pound, which has no building and no name.
