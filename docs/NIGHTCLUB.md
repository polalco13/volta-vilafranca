# The nightclub · Razzmatazz

Razzmatazz, a club in an old industrial building at Carrer dels Almogàvers 122, Poblenou (41.39773, 2.19107). Find it on the map (**M**) by its name, or by "nightclub" or "discoteca". The door is open at any hour; the queue stands there after dark.

![The hall](nightclub-look.webp)

- **From the street** the music comes through the wall as a thud that grows towards the door. The glass front glows in time with it at night.
- **Enter with E.** Inside is one hall, 40 by 30 metres and 11 high: floor, stage with DJ and screens, trusses with moving heads, a mirror ball, a balcony on three sides with a stair at each side of the stage, and the red bar on the right.
- **Dance with E** anywhere on the floor. E again on the beat goes to the next of six moves and scores: 10 points times the run, up to eight, and 10 more when it is right on the beat. Off the beat the run starts again. Walk to stop; the points then go to the score.
- **Order with E** at the bar. Four soft drinks, on the house.

## How it is made

| File | What |
|---|---|
| `src/nightclub/site.js` | the place, and the swap of the register's house for ours |
| `src/nightclub/house.js` | the outside |
| `src/nightclub/index.js` | door, sound in the street, dancing, bar, keys, picture |
| `src/nightclub/music.js` | the song, made note by note, and the clock everything follows |
| `src/nightclub/hall.js`, `lights.js` | the hall and its lights |
| `src/nightclub/crowd.js`, `dances.js` | who is there and how they move |
| `tools/nightclub/dances.mjs` → `public/data/dances.json` | cuts the recorded dances into loops |

The song is house at 124 beats a minute and turns round every 64 bars: groove 16, break 8, build 8, drop 32. Where it is follows the clock of the computer, so everybody hears the same bar. `moment()` gives lights, crowd and score the beat. Nothing is scheduled out of earshot.

The people are the street crowd's own bodies, grown-ups only, borrowed while one is inside. They step aside for the player.

**Light and eyes.** Nothing flashes. Brightness swells with the beat, about twice a second, by a fifth or so, and never over the whole picture. With "reduce motion" on in the system the beat leaves the lights and the beams turn slowly.

## What is real and what is invented

The name, the place, the outline of the building, the light ground floor with a glass wall above it and the general layout of a big hall with balcony and side bar follow the building that stands there. The drawing of the signs, the drinks, all other details and the song are invented. The club has no part in this game. The hall is larger than the real plot behind the front.

The dances are from the [Microsoft Rocketbox library](https://github.com/microsoft/Microsoft-Rocketbox) (MIT). To bake them again the tool needs an avatar of that library as FBX and the clips in the small format described at its top.
