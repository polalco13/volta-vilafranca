# Express Delivery

![A waiter puts the bags into the box, a client comes for theirs, what a clumsy round earns, and the box on the naked motorbike](moto-delivery-look.webp)

*Repartiment exprés*: food by motorbike, the sibling of the taxi. On any motorbike or scooter ([MOTORBIKE.md](MOTORBIKE.md)) press **I**, or the box above the car button. Up to three rounds are on offer: a bar, a café or a restaurant near by, and three addresses.

| Key | |
|---|---|
| I | orders near by; again: stop working |
| 1 2 3 | choose a round; with the food on board, choose the next address |
| X | drop the round, on the motorbike or beside it |

1. **Pick up.** Follow the blue line and stop in the ring. Somebody of the kitchen comes out between the parked cars, the lid goes up, the bags go in.
2. **Deliver, in any order.** The nearest address is on the map; 1 to 3 change it, and stopping in another ring counts too. Somebody waits on the pavement and comes for theirs.
3. **The clock** runs for each leg: 20 seconds and the way there at 30 km/h. It stops while the bag changes hands. Changing the address gives no time back, and a late pickup costs the first delivery up to 30 seconds.
4. **The food** suffers from every blow over 6 km/h; a fall takes half of it.
5. **Pay.** Three euros and one for each 220 m from the kitchen, by the state of the food; half of that when it is cold. In time there is a tip of up to four euros, all of it with half of the time left.

Off the motorbike the clock goes on. After a minute, or 60 m away from it, somebody else takes the round. So they do when the police give chase or a race begins. What was delivered stays paid. Money, rounds, deliveries and the best round are saved beside those of the taxi (`saved().delivery`).

## Where the places come from

- **Kitchens** are the real shop fronts of the city data that are open and within 700 m. The front itself says where its door is (`u.front`, `src/facade/chains.js`), and the ring lies on its side of the street in sight of that door. Where there is none, a round begins at a bakery, a pizzeria, a Chinese restaurant, a burger joint or a sushi bar without a name.
- **Addresses** are places in the road before a wall of houses, 250 to 900 m from the kitchen and from each other, on three different streets, where somebody can walk up between the parked cars. The city data has no house numbers, so an address is a street and the one that crosses it.
- All nine legs of a round are asked of the GPS before it is offered.

## Files

| File | What it does |
|---|---|
| `src/drive/taxi/job.js`, `job-panel.js` | what both jobs share: key, light, offers, ring, goal, panel |
| `src/drive/delivery/index.js` | a round: legs, clock, food, pay, what ends it |
| `panel.js`, `delivery.css` | what the panel says |
| `rounds.js` | kitchens, addresses, routes |
| `clients.js` | who orders, and what they think of it |
| `hand.js` | the one who comes to the box |
| `box.js` | the box, and a small rack for the naked motorbike |

The last four load when she first asks for orders.

## What is invented

That these places deliver, what they pay, and what the clients say. Clients are a flat, an office, a shop, a hotel, a design studio or a music school, and stand for nobody at that address. The box has no name on it. The idea, the title, the clients, the nameless kitchens and the clock are ported from my own game, Barcelona Open City; the box is code, with no new files to license.
