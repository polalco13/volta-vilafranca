# Studio OAK

The workshop of [Linus Ekenstam](https://x.com/LinusEkenstam) in Poblenou, from the 3D model he made of it. **The rooms are his; the address is not.** He chose the place on the Passatge d’Iglèsias himself, because it is not where the workshop really is. Do not move it closer and do not write the real address anywhere.

![The patio, the hall by day, the cluster on the desk upstairs, and the hall at night](studio-oak-look.webp)

## A visit

Open the map with M, search for `Linus`, `Studio OAK` or `workshop`, and choose **Go inside**. Or walk up to the gate from the passage and press E: she walks in by herself. E also takes her through the white door of the hall, and out again when she faces the way out. The left half of the gate and the door stand open, so W alone does it too. There is no cut. Bikes and cars stay outside; a rider who stops at the gate is told to get off with E.

- patio: 22 m of paving under festoon lights, then lawn, plants and a table
- hall: through the white door. Kitchen and island, long table, ring crane, scaffold, two sheds on wheels, the old sign of the garage
- office: up the stairs, with desk, sofa and 3D printer under a skylight. On the desk four DGX Sparks in a small rack work as one cluster
- E sits down: at the table, the island, in the armchairs, on the patio, on the sofa, at the desk

## Files

| File | What |
| --- | --- |
| `src/linus/site.js` | place and measures, without three.js |
| `src/linus/plot.js` | the outside, which comes and goes with its cell, instead of three low buildings of the land register |
| `src/linus/index.js` | text, gate, map pin, and how the eye opens indoors. How one walks in is `src/villa/house.js`, as in any open house |
| `src/linus/doors.js` | what E does at the gate and at the white door |
| `src/linus/rooms.js` | the rooms; loaded at 130 m, dropped at 190 m |
| `src/linus/floors.js` | where one walks, what stands in the way, where one sits |
| `src/linus/surface.js` | how each kind of surface is drawn: scan, scale, relief, joints, wear |
| `src/linus/finish.js` | the three materials (solid, glass, grass) and the light in them |
| `src/linus/pictures.js`, `unpack.js` | bring scans, light maps and shapes to the graphics card |
| `src/linus/mirror.js`, `gauge.js` | what the rooms look like all round at this hour, for reflections; how bright the open sky is |
| `tools/linus/` | makes everything in `public/data/linus`, 10 MB in all |

## Make it again

The model (`Studio-OAK-v16.glb`, 21 MB) is not in the repository. With Blender 5.3 and a graphics card it takes about ten minutes. `work/` is not in git.

```sh
uv run --no-project --with pillow --with numpy python -I tools/linus/scans.py work/linus/tex public/data/linus
blender -b --python-exit-code 1 -P tools/linus/bake.py -- Studio-OAK-v16.glb public/data/linus work/linus/raw 0.8
for room in hall office; do blender -b --python-exit-code 1 -P tools/linus/views.py -- Studio-OAK-v16.glb work/linus/raw $room 0.5; done
uv run --no-project --with pillow --with numpy python -I tools/linus/pictures.py work/linus/raw public/data/linus
```

The last number is the quality; 0.1 is enough for a look. Blender 5.3.1 can hang between two pictures: start that step again.

- `model.py` says what is left out, moved or drawn with fewer triangles, and which pieces have a place in the light maps.
- `surfaces.py` says what each material of the model is made of. Colours were matched by eye to photographs of the real rooms that Linus Ekenstam posted. The photographs are not in the game.
- `light.py` lights it. The places of the suns are those of `src/light/hours.js`; change both together.

## The DGX Spark cluster

`tools/linus/cluster.py` builds it; it is not in the model of Linus Ekenstam. The rack follows a photograph. Size and rear panel of the Sparks are those of [NVIDIA’s user guide](https://docs.nvidia.com/dgx/dgx-spark/hardware.html), the wiring is that of [its playbook for four Sparks](https://github.com/NVIDIA/dgx-spark-playbooks/tree/main/nvidia/multi-sparks-through-switch): one QSFP cable from each to a switch.

| Cable | From | To |
| --- | --- | --- |
| four short black ones with green tabs | first QSFP port of each Spark | white switch at the bottom of the rack |
| four thin black ones | USB-C power | four supplies on the floor behind the desk, on a socket strip |
| four blue ones | Ethernet | small network switch on the floor, and from there to the wall |
| one thicker black one | HDMI of the uppermost Spark | monitor |

The white switch is invented. The monitor shows made-up code, the load of the four Sparks and a log; no letter on it can be read. NVIDIA has no part in this game.

## How it works

- `site.js` counts `u` metres to the right along the passage and `w` metres into the plot. The model counts `x` into the plot from the front of the hall and `z` to the right: `u = z + 4`, `w = x + 22.2`. `floors.js` keeps the numbers of the model.
- **Surfaces.** Sixteen CC0 scans. Each holds only how a dot differs from the mean, so one scan serves in many colours. Grain runs along each board and every board starts somewhere else. Floor stones and paving are drawn in the shader: each stone has its own piece of the scan, its own tone, and lies a little askew, so that reflections break at the joints.
- **Light.** The light of the city knows streets, not rooms. Blender works out how much light arrives from the sky, from the lamps, and from what the sun shines on in the morning, at noon and at the golden hour. Large pieces keep it in light maps of 2048 dots, about 2.7 cm each, small ones at their corners. A second map says from where it arrives, so that rough brick has a bright and a dark side. The sun itself is that of the game, with its shadows.
- The light maps are AVIF, all other pictures WebP. WebP keeps colour half as fine as brightness, which showed as blocks indoors.
- Painted table tops tell the finishing pass to leave out its corner shade (`gl_FragColor.a = -1`, see [LIGHT.md](LIGHT.md)): theirs is in the light map already.
- **Reflections.** Hall and office were drawn all round once for each source of light. `mirror.js` lays these views over one another as bright as the sources are now. The shader bends a reflection to where the surface is in the room.
- **The eye.** Indoors `index.js` exposes longer and takes the white of the rooms as white, as a camera does. The street gets its own look back after each picture.
- `GONE` in `site.js` names the three buildings of the land register. Their walls still stop bikes and cars; the open gate has a wall of its own for them.

What the materials share is in `SHARED` of `finish.js`:

| Name | What |
| --- | --- |
| `tStuff`, `tShape` | the scans: colour; slope, roughness and depth |
| `tLight` | light of the sky, where from, light of the lamps, where from, the three suns |
| `tHall`, `tOffice`, `uMean` | the views for reflections and how bright they are |
| `uSky`, `uHour`, `uSheet`, `uLamps` | the open sky, share of each sunny hour, the clear sheets of the roof, the lamps (light, bulbs, screen) |
| `uScale`, `uWhite`, `uIn` | what white stands for in the light maps, white balance, whether the eye is in a room |

## Other than in the model

- The patio is 2 m longer, so that the gate stands on the line of the street, and half of the gate is pushed aside.
- The first cupboard upstairs is left out: it stood in the doorway.
- The lamps over the hall have bulbs, and the name on the surfboard runs up the board.
- The neighbours’ roofs beside the patio are cut off where the real neighbours begin. What is left of the three low buildings is plain walls and roofs.
