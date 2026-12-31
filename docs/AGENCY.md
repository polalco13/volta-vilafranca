# Àngels & Vilars

An estate agency on the Avinguda de Pedralbes where three houses of the game can be bought. **The agency, Mercè Vilars and the three houses are invented.** What is real is the ground: an empty plot by the pavement. No real firm, address or person is meant.

![The front by day, the room, the talk at the counter and the model table](agency-look.webp)

## A visit

Open the map with M, search for `Vilars` and start there. On foot, go up the five steps; there is no cut. Mercè stands at the counter: E talks to her.

- Three homes: Casa dels Tarongers €150,000, the Passeig de Gràcia penthouse €260,000, Vil·la Lorda €480,000. For each she shows the model on the table, answers questions, sets the route to the door, and sells it.
- Bank loot, taxi takings, food deliveries and race prizes pay together. One robbery of Banc Barcelona brings €120,000 at most. From nothing that is two robberies for Casa dels Tarongers, three for the penthouse, four for Vil·la Lorda, eight for all three. The €25 a day of the purse have nothing to do with it.
- After a visit to a home she had sent you to, she asks what you thought of it.
- In a home of your own the welcome says so, and E beside the bed upstairs sleeps until morning. The next game then starts in the street by its door. The houses stay open to visitors.

## Files

| File | What |
| --- | --- |
| `src/agency/homes.js` | the three homes, prices and doors; buying, sleeping. With `site.js` and `index.js` all that is loaded from the start |
| `src/agency/site.js` | place and measures, without three.js |
| `src/agency/index.js` | the way in, which is that of any open house (`src/villa/house.js`), and the walls for bikes and cars |
| `src/agency/visit.js`, `talk.js`, `listing.js` | Mercè and the camera; what is said, as pure functions; the texts of the homes |
| `src/agency/room.js` | puts the building together; loaded at 260 m, dropped at 340 m |
| `office.js`, `shell.js`, `furniture.js`, `maquette.js` | the outside, the room, what stands in it, the model table |
| `bench.js`, `paint.js`, `finish.js`, `brand.js` | solid letters and shapes, painted pictures, materials and light, the name and the emblem |
| `src/agency/floors.js` | where one walks and what stands in the way |
| `public/agency/homes.webp` | twelve pictures of the three homes, taken in this game |

## How it works

- `saved.homes` holds `owned`, `spent`, `visits` and `bed`. What she has is worked out in `src/play/wallet.js`: all she ever earned, less what she spent here and on [parking](PARKING.md). The totals of the bank, the taxi, the deliveries and the races never drop. `buy()` adds the home and the price in one step, followed by one save.
- The houses on the table are the models of the city, made small: `src/models` for the two villas, `src/penthouse` for the flat, on a tower cut to fifteen floors.
- The name is traced from [Cinzel](https://github.com/NDISCOVER/Cinzel) (SIL OFL 1.1). All other textures are painted in code.

## Other than in the original

- Mercè is one of the people of the street, in a dark suit, and does not hand over keys with a gesture.
- Left out: the garages, the flats in Sants, Gràcia and Poblenou, the phone, and sleeping in one's own bed at the start.
