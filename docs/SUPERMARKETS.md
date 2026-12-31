# Supermarkets and corner shops

![A supermarket and a corner shop](supermarkets-look.webp)

Walk up to a supermarket or a grocer's in the street and press `E` at its door. The city already knows from the census of ground floors who trades where, and draws the shopfront; `src/shops/fronts.js` reads the same front, so the door she opens is the door one sees. Shops with the shutter down stay shut, and so do the bazaars, florists and butchers that the census files next to the supermarkets. At night many shutters of the city come down; those of the shops with a room stay up.

There are two rooms. One is for the chains: four aisles, twelve cold cupboards, fruit and vegetables, a bakery and two tills. The other is for the shop on the corner: narrow, full to the ceiling, with the counter by the door. Every shop of a kind has the same room; the corner shop carries its own name inside.

| Key | What it does |
|---|---|
| Walk and look | A yellow frame shows what is within reach; look up and down for the other shelves |
| `E` at a shelf, a crate or the bread | Takes one into the basket, twelve at most |
| `E` at the till | Shows the bill: pay, or put the last thing back |
| `E` at the door | Leaves. With unpaid things in the basket she is asked first |

After paying, she carries a paper bag with the shopping until she gets on a bike.

## Money

There is one purse, €25 a day, for the beach and for the shops (`src/play/purse.js`). One allowance is easier to understand than two, and it makes a drink on the beach and a bag of oranges cost the same money. It is still saved under its old name, `play.beach`, so nobody gets it twice. The hire of the bike is another bill. The corner shop charges a fifth more than the supermarket.

## Not paying

She can put everything back, or walk out. Then the alarm rings and the police wanted level rises to two stars at most, through the same `heat` that everything else uses. There is no robbery, and nobody gets hurt. During the first lesson, when Volta keeps the police out, only the alarm rings.

## Files

| File | What |
|---|---|
| `src/shops/index.js` | The door, the basket, the till and the picture inside. Loaded from the start, together with `kinds.js` and `fronts.js`; the rest comes with the first door she opens |
| `src/shops/kinds.js` | Which shops of the census have a room. The facades ask it too, for the shutters at night |
| `src/shops/fronts.js` | Where the doors of these shops are |
| `src/shops/rooms.js` | The two rooms |
| `src/shops/fittings.js` | Shelves, fridges, crates and tills, and taking things from them |
| `src/shops/goods.js` | The products and the sheet on which their packs, tags and signs are painted |
| `src/shops/carried.js` | Basket, till scene and paper bag |
| `src/shops/crew.js` | The cashier and the customers, borrowed from the street |

## What is invented

The rooms, the brand La Cantonada, the products and the prices. The bag carries the name on the shopfront, in plain letters. A room can be larger than the house it stands in. The other side of the street behind the glass is painted, not the real one.

The idea and the till scene are ported from my own game, Barcelona Open City. Everything is drawn in code; no files were added.
