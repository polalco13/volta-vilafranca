# The Catalan of Vilafranca

Vilafranca speaks Catalan and, for who asks, English: the switch is on the first screen and in Menu → Ride → Language. The choice is kept in the browser (`volta-lang`), and the page starts again, as many texts are made once. Barcelona stays in English and none of this touches it.

## How it works

The code keeps its English texts, as in [the original](https://github.com/jcllobet/volta), so that a merge brings no conflicts. When the town is built or served, [tools/lang/plugin.mjs](../tools/lang/plugin.mjs) puts the Catalan text beside each English one; [src/lang.js](../src/lang.js) says which is shown.

| | |
|---|---|
| `cities/vilafranca/lang/ca/*.json` | the texts, by file of the code: `{ "src/ui.js": { "Night": "Nit" } }`. `page.json` holds the first screen |
| `cities/vilafranca/data/story-ca.json` | the missions and the films of the story |
| `cities/vilafranca/lang/skip.json` | what looks like text and is none: names of keys, meshes, licences |

A text with gaps carries their numbers: `` `To ${name}, ${n} stops` `` is `"To {0}, {1} stops"`. In Catalan they may stand in another order, and three more forms are understood:

- `{1|parada|parades}`: the first word when the value is 1, the second otherwise. It does not print the number.
- `{de 0}`, `{a 0}`, `{per 0}`: the value with its preposition: *del Grill*, *d’Olot*, *als Monjos*, *pel Casino*.

## After a merge of the original

`CITY=vilafranca node tools/lang/check.mjs` lists the texts that have no Catalan yet and those no longer used. Translate them, or write them down as no text with `--skip`. A text that was never translated shows in English; nothing breaks.

## What stays as it is

The voices on the street speak Catalan, Spanish and English as recorded; their subtitles are Catalan. The radio is as it is. The names of the makers and their licences are never translated. Shop signs were Catalan already.
