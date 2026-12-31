# Motion of the new heads

To play one expression on different characters, see [Face-only scores](#face-only-scores).

`src/people/head/motion.js` turns a score into everything that moves at second `t`. No renderer, no game: the same second always gives the same picture. Made and judged on the Rocketbox people (`Female_Adult_05`, `Medical_Male_01`).

```js
import { actor, embody, addClips, react, later, join, listen, verdict, DO, TONES, HAND_BONES } from './people/head/motion.js';
addClips(await (await fetch('./data/heads/gestures.json')).json());          // recorded gestures; without them the scores use postures of their own

const ana = actor({ seed: 3, eyes: body.eyes, gaps: file.gaps, visemes: true, places: { you: { at: [0, 1.2, -1.5], face: true }, mate: {...}, paper: {...} },
  mood: [[0, 'listening'], [2, 'smile']],                                    // second, name or { doubt: .6, smile: .4 }, how much, seconds to arrive, to stay, to go
  do: [[0, 'attentive'], [2.1, 'nod']], look: [[0, 'you'], [3, 'thinking'], [4, 'you']], arms: [[0, 'folded'], [1, 'open', 'R']], laugh: [[2, 1.9]],
  say: [{ at: 1, text: 'Tell me *more*.', lang: 'en', seconds, loud }] });    // seconds and loud(t) 0..1 from the voice file, if there is one

const now = ana.at(t);
embody(body, hands, now.pose, M, { seat: .475, table: .74, t, seed });       // M: Float32Array(HAND_BONES * 12), the bones of pose.js and 16 of the fingers
const { face, eyes } = ana.see(now, M);                                      // face: weights; eyes: [{ yaw, pitch } left, right] in the head
now.holds                                                                    // 'pen', 'mug', 'phone' or null: what to put in the right hand
```

Points are in the space of the person: metres, y up, facing -z, the person's left at -x.

| File | One thing |
|---|---|
| `motion.js` | the score played; everything else is exported from here |
| `moods.js` | 27 feelings, how one becomes the next, small life at rest, the beat of a laugh |
| `shapes.js` | names of the 53 movements; `fit()`: what the mesh can bear |
| `sounds.js`, `speech.js` | spelling to sounds (English, Catalan, Spanish); sounds to visemes, stress to brows and nods |
| `gaze.js` | both eyes on one point, darts, looking away, blinks |
| `body.js`, `hands.js`, `clips.js` | trunk, head, arms; each finger by itself; recorded gestures |
| `react.js` | the interviews: `DO` (every `do` of the scripts), `TONES`, `react(kind)`, `verdict(points, { tone, mark })`, `listen()`, `exchange()` (a look between colleagues) |

**In an interview.** `src/play/interview/acting.js` keeps one score a person and goes on writing it while it is played: `do(name)` of the scripts, `tone(name)` of an answer, `react(kind, role)`, `listen(seconds)`, `say(text, seconds, loud)`, `feel(mood)`. `play(piece)` puts any piece of a score in from now on: what was planned for later is dropped, what has begun goes on, so nothing jumps. `attend('you' | 'mate', point)` says whom they look at. The words of the script for a person (`voice.mood`: "loud, generous") set how readily they smile and how much their hands talk (`temper`). `!`, `?` and `...` in a line pass over the face.

**A head from Rocketbox.** The library's shapes are uneven: `EyeLookDown` opens the lids, `EyeLookUp` throws the eyeballs 66 mm away, `MouthStretch` pulls the corners down, `MouthSmile` hardly smiles. So each movement is a recipe of library shapes in `tools/people/scan/rocketbox-moves.json`, split into a left and a right half when baked. Eyeballs are never moved by shapes, only turned. The bake also measures `gaps`: by how many millimetres each shape opens or shuts lips and lids of this very head. `fit()` adds them up, so a blink shuts in any grimace and lips meet on p, b, m. Keep both when a head is baked: recipe and `gaps` (`tools/people/scan/motion-people.py` does it).

    Blender -b -P tools/people/scan/motion-people.py -- Female_Adult_05     bakes a person for the bench into work/faces-lab/out/motion
    Blender -b -P tools/people/scan/motion-clips.py                         recorded gestures -> public/data/heads/gestures.json
    node tools/people/scan/motion.mjs moods|speech|reaction|gestures|clips|eyes|mouth|views|shapes|film [--who roger] [--text "..."] [--kind weak]
    node tools/people/scan/motion-check.mjs [--raw]                         lips and lids of every pair of moods, in millimetres
    node --test tools/people/scan/motion.test.mjs

## Face-only scores

Write the performance once. [The example](../tools/people/expressions.json) goes from neutral to a smile, a left wink, a sideways glance, surprise and a double blink. A score uses seconds and the person's own left and right. It contains no vertex indices or Blender object names.

```js
import { expressions } from './src/people/head/expressions.js';

const take = expressions({
  mood: [[0, {}], [0.25, 'smile', 0.8], [1.5, { doubt: 0.6, thinking: 0.4 }]],
  shapes: [[0.9, { eyeBlink_L: 0 }], [1, { eyeBlink_L: 1 }], [1.2, { eyeBlink_L: 0 }]],
  blink: [2.1, 2.27], seed: 7,
});
const weights = take.at(1);
```

`at(seconds)` returns a fresh set of 53 weights from 0 to 1. You can seek in any order. The seed controls small variations. For a loaded Volta head `h`, measure `const gaps = gapsOf(h)` once. Each frame use `h.set(null).set(toLibrary(fit(take.at(t), 0, gaps))).tick()`. Import `fit` from `shapes.js` and `gapsOf` and `toLibrary` from `drive.js`. Volta turns the eyes separately with `h.look(worldPoint)`.

- `mood`: `[start, feeling, strength, attack, hold, release]`. Only the first two fields are required. Choose a [feeling](../src/people/head/moods.js) or mix several. A cue at zero sets the initial pose. A timed hold releases back to the previous expression. Use `{}` for zero weights; `rest` is a living face.
- `shapes`: `[time, weights]`. Use [movement names](../src/people/head/shapes.js), for example `mouthSmile: [0.2, 0.7]`, `browOuterUp_R: 0.5` or `jawOpen: 0.2`. Each named movement replaces its mood channel for the whole take. It eases between points from zero and holds the last value. Put mood and shape cues in increasing time order within each list.
- `blink`: start times. Both lids take the greater of the blink and the current closure. For a double blink with a partial reopening, start the second 0.17 s after the first.

### Bake a Blender action

From the repository root, use Node 22.12+ and Blender 5 (tested with 5.3.1). Set `BLENDER` to the executable if it is not on `PATH`. No character files are needed to export the weights.

```sh
node tools/people/expressions.mjs tools/people/expressions.json > take.json
node tools/people/expressions.mjs tools/people/expressions.json source.blend new.blend
```

For JSON scores, add `seconds` and optionally `fps` (default 30). All cues must start before `seconds`. The export is `{fps, channels}` with one array per movement. Sample `i` is Blender frame `i + 1` at `i / fps` seconds. In the example, check frames 1 and 180 for zero weights, 34 for a left wink, 59 for a raised right brow, 92 for an open jaw and 123, 127, 129 for shut, partly open, shut.

Use a local, single-user mesh with relative shape keys and no shape-key NLA tracks. The baker does not rig a bare mesh or animate bones. It recognizes the reconstructed portrait, Rocketbox and standard keys such as `eyeBlink_L`, `eyeBlinkLeft` or `EyeBlinkLeft`. If several objects have shape keys, add `--mesh 'Face'` with the exact object name.

For Rocketbox, import the adult FBX and save a `.blend` first. The [movement recipes](../tools/people/scan/rocketbox-moves.json) approximate vertical gaze with eyelids rather than moving the eyeballs.

For different controls, append `--profile rig.json`. The profile replaces automatic detection. Each target key receives a sum of input weights times gains, limited to its slider range. Unsided pairs use the mean. For example:

```json
{
  "Wink.L": { "eyeBlink_L": 1 },
  "Wink.R": { "eyeBlink_R": 1 },
  "Grin": { "mouthSmile": 0.9, "mouthFrown": -0.5 },
  "Lower jaw": { "jawOpen": 1.2, "mouthClose": -1 }
}
```

The baker reports active inputs it cannot map. It writes a new file, sets the scene rate and frame range and replaces only mapped curves on a copy of the active action. An empty mix `{}` zeros a target. The portrait uses this to silence recorded detail and duplicate bilateral keys. The original action, eyelid drivers and independent head motion stay in the file. Other animation keeps its frame numbers, so use the source frame rate to retain its timing.

Credit: Microsoft Rocketbox avatar library, MIT.

## Portrait studio

The studio uses the reconstructed portrait, not a game avatar. From the repository root, run `node tools/people/studio/serve.mjs` and open <http://127.0.0.1:4782/> after `Studio ready`. It needs the repository’s Node packages, Blender 5.3.1 on `PATH` and the local packed `work/characters/Studio.blend`. Set `BLENDER` to use another executable. The optional arguments are the bind address and port. Use only loopback or a trusted private network: the app serves model data and accepts render requests without a login. Stop it with Ctrl+C.

To rebuild the scene, put the original `Portrait.blend` and its `portrait_ears.png` relief atlas in `work/koro-gnm/Portrait/`. These reference assets are local, not part of the repository. Stop the studio first. The builder uses `uv` offline with cached `numpy==2.6.0` and `opencv-python==5.1.0.95`. The following command replaces `work/characters/Studio.blend`, not the original. Append `-- --render` for example stills.

```sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/blender/portrait_looks.py
```

In Blender, select **01 / Face**. Under **Item → Properties**, `Hairstyle` selects tied back (0), side part (1) or crop (2). `Hair color` selects soft black (0), espresso (1), chestnut (2), copper (3), honey blond (4) or silver (5). `Rain` switches the skin, droplets, locks, highlights and world background. The packed file retains both recorded actions. The server disconnects them in memory only, then uses the face-only score and the portrait bindings above. It keeps the world lighting but renders a transparent background in both weather states.

### Edit the groom

- [portrait_groom.py](../tools/blender/portrait_groom.py) defines the scalp in millimetres. `RIM` gives the distance from the crown at each angle, starting at the forehead. `follicles()` distributes guide centers and individual roots. `scalp()` projects the chart onto this head. A different head needs its own rim and ear clearance.
- `side_part`, `crop` and `tied` give each guide a path and lift. Edit `part()` to move the part, or `FORELOCKS` to reshape the fringe without changing the other guides. Each knot gives lateral distance, forward distance and lift. `locks()` adds smaller groups of strands, length variation, fine hairs and tapered tips. It stores a separate rain displacement with zero movement at the roots.
- All cuts share the **Roots** collection, including the short front layer and the temple guides from [portrait_hair.py](../tools/blender/portrait_hair.py). [portrait_looks.py](../tools/blender/portrait_looks.py) builds the collections and places drops on the wet curves. **Gather wet locks** applies the `Wet offset` displacement. Rain changes the shape without simulating motion.
- Edit [pigments.json](../tools/people/studio/pigments.json) to change the swatches. Rebuild the packed scene and restart the server after a palette or groom edit. The material converts the sRGB swatches to linear color and varies the shade along each strand. The brows, lashes, beard and skin do not use that palette.

### Check the portrait

**Mannequin** on the left is the same smoothed Blender head as **Portrait** on the right, without hair or textures. Both views share the camera, facial deformation and navigation. Drag either head or use the arrow keys to turn up to 40° and tilt up to 12°. Select an expression, change **Intensity** and hold **Hold for neutral** to compare at the same angle.

**Motion points** marks a sample of skin and eye vertices. Each dot follows one vertex. Its color shows the distance from its neutral position, not its speed. Yellow starts at 0.1 mm and red means 5 mm or more. **Peak** measures the greatest displacement across all skin and eye vertices, including those outside the view. Turning a neutral head must leave no dots and a peak of 0.0 mm.

Try **Wink** at 50% and 100%, **Skeptical**, **Smile** and **Pout**. Change color and rain without resetting the pose. Check the moving lids and lash line, raised brow and both lip corners. Switch the points off to inspect the bare surface.

During a drag, WebGL draws tapered ribbons from a sample of each lock. It loads the shared roots and selected cut first. It uses Blender’s smoothed face, including separate lid corrections, and binds brows, lashes and facial hair to the moving surface. The preview approximates lighting and omits cheek down and individual beads. Wait for **Cycles** to see the full 1080 × 1080 frame. The studio uses the selected color for the hair thumbnails. Expression thumbnails show the same dark side part for comparison.

The local `portrait_ears.png` stores the fold shading and blend mask for this head. It combines shadows from the ear mesh with details from the [two profile views](https://pbs.twimg.com/media/HaOm03iaAAA0Gz4.jpg?name=orig). `portrait_dry.py` applies it to both skin maps and the surface height channel before packing. Hide the hair collections to check that no hair color remains on the ears.

The original color maps contain bright strips inside both nostrils. `shade_nostrils()` blends them into shadow on the wet and dry maps. Check **Smile** at −23° turn and −12° tilt, then −9° turn and −1° tilt. The interiors should stay dark and the rims should still catch light.

The front of the face is the color reference. `portrait_dry.py` samples each dry cheek separately and carries its color toward the ear, neck and shoulder on that side. The same correction applies in rain. Pore detail and rain highlights fade out separately. To check the blend, select **Crop → Eyes shut**, turn to −40° and switch **Rain** on and off. Repeat at +40°. Compare the eyes open and shut with the original portrait, not the flat skin map: the irises and moving lids use separate textures.

Use **+** to zoom in or use the wheel over a detail. While zoomed, drag either view to pan both. Shift-drag or use the arrow keys to turn. Click the zoom value to return to 1×. **Save PNG** saves the full portrait with transparency, without the mannequin or points. At **Cycles · 2400 px**, the studio shows and saves a new 2400 × 2400 render, not an enlarged preview. Check both temples at 2.5× with the head turned each way. Switch **Rain** and check the tips and the part.

The server caches 48 soft-black front views, 30 neutral front views in the other colors and six soft-black neutral detail views in `work/characters/studio/`. The 78 standard views also have 224 × 224 thumbnails. Other combinations render on demand. Recent custom poses stay in memory. Restart the studio after editing the packed scene or Blender worker. The skin still contains lighting and a few fine hairs from the source. The ears, mouth interior and steep angles are approximations.
