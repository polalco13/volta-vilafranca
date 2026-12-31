"""Bake Volta expression weights into a new Blender shape-key action."""

import argparse
import json
from pathlib import Path
import sys

import bpy
import numpy as np


def portrait(blocks):
    """Use the two halves of each expression instead of adding the recorded take to them."""
    rules = {
        'Knit': {'browDown': 1},
        'Cheek raise': {'cheekSquint': .85, 'eyeSquint': .22, 'noseSneer': .25},
        'Purse': {'mouthPucker': 1, 'mouthFunnel': .72},
        'Press': {'mouthPress': 1, 'mouthClose': .6},
        'Jaw open': {'jawOpen': 1.25, 'mouthLowerDown': .4, 'mouthClose': -1},
    }
    for name in blocks.keys():
        if name in ('Smile', 'Brow lift') or name.startswith('Detail   '):
            rules[name] = {}
    for side, sign in [('L', 1), ('R', -1)]:
        rules[f'Blink {side}'] = {f'eyeBlink_{side}': 1, f'eyeSquint_{side}': .2}
        rules[f'Brow lift {side}'] = {f'browInnerUp_{side}': .59, f'browOuterUp_{side}': .53}
        rules[f'Smile {side}'] = {f'mouthSmile_{side}': .91, f'mouthFrown_{side}': -.85, f'mouthDimple_{side}': .18}
        rules[f'Look right {side}'] = {f'eyeLookOut_{side}': sign, f'eyeLookIn_{side}': -sign}
        rules[f'Look down {side}'] = {f'eyeLookDown_{side}': 1, f'eyeLookUp_{side}': -1}
    return rules


def rocketbox(blocks, channels):
    """Keep directional controls such as jawLeft whole. Only paired inputs split by side."""
    recipes = Path(__file__).resolve().parents[1] / 'people/scan/rocketbox-moves.json'
    rules = {}
    for name, recipe in json.loads(recipes.read_text()).items():
        for target, gain in recipe.items():
            source = name
            if name + '_L' in channels and target.endswith(('Left', 'Right')):
                source += '_L' if target.endswith('Left') else '_R'
            rules.setdefault(target, {})[source] = gain
    corners = {side: f'AU_12_{side}_LipCornerPuller' for side in 'LR'}
    if all(key in blocks for key in corners.values()):
        gain = rules.pop('AU_12_LipCornerPuller')['mouthSmile']
        for side, key in corners.items():
            rules[key] = {f'mouthSmile_{side}': gain}
    return rules


def standard(blocks, sources):
    """Prefer per-side keys over a shared key, including on capitalized ARKit rigs."""
    rules, mapped = {}, set()
    for name in sources:
        if name + '_L' in mapped or name + '_R' in mapped:
            continue
        long_name = name.replace('_L', 'Left').replace('_R', 'Right')
        for candidate in (name, long_name, long_name[0].upper() + long_name[1:]):
            if candidate in blocks:
                rules[candidate] = {name: 1}
                mapped.add(name)
                break
    return rules


def read_clip(stream):
    data = json.load(stream)
    fps = data['fps']
    if type(fps) is not int or not 1 <= fps <= 240:
        raise ValueError('Expected an integer fps from 1 to 240')
    channels = {name: np.asarray(track, dtype=float) for name, track in data['channels'].items()}
    if not channels or len({track.shape for track in channels.values()}) != 1:
        raise ValueError('Expected equal-length expression channels')
    for name, track in channels.items():
        if track.ndim != 1 or not track.size or not np.isfinite(track).all() or track.min() < 0 or track.max() > 1:
            raise ValueError(f'Invalid weights for {name}: expected an array of values from 0 to 1')
    return fps, channels


def bind(keys, channels, profile=None):
    """Resolve target keys before changing the scene. Unsided inputs average both sides."""
    sources = dict(channels)
    for name, left in channels.items():
        if name.endswith('_L') and name[:-2] + '_R' in channels:
            sources[name[:-2]] = (left + channels[name[:-2] + '_R']) / 2
    blocks = keys.key_blocks
    if profile is not None:
        if not isinstance(profile, dict):
            raise ValueError('Expected a profile mapping shape key names to input weights')
        rules = profile
    elif {'Blink L', 'Blink R', 'Smile L', 'Smile R'} <= set(blocks.keys()):
        rules = portrait(blocks)
    elif 'AK_09_EyeBlinkLeft' in blocks and 'AU_12_LipCornerPuller' in blocks:
        rules = rocketbox(blocks, channels)
    else:
        rules = standard(blocks, sources)
    drivers = {curve.data_path for curve in keys.animation_data.drivers} if keys.animation_data else set()
    tracks, used = {}, set()
    for target, mix in rules.items():
        block = blocks.get(target)
        if not block or block == keys.reference_key or block.mute:
            raise ValueError(f'{keys.name}: missing or disabled target {target!r}')
        path = block.path_from_id('value')
        if path in drivers:
            raise ValueError(f'{target} is driven. Map the control that drives it instead.')
        if not isinstance(mix, dict):
            raise ValueError(f'{target}: expected a map of input weights to gains')
        values = np.zeros_like(next(iter(channels.values())))
        for source, gain in mix.items():
            if source not in sources or type(gain) not in (int, float) or not np.isfinite(gain):
                raise ValueError(f'{target}: invalid input {source!r} or gain {gain!r}')
            values += sources[source] * gain
            used.update([source] if source in channels else [source + '_L', source + '_R'])
        tracks[path] = np.clip(values, block.slider_min, block.slider_max)
    active = {name for name, values in channels.items() if values.any()}
    if not tracks or (active and not any(track.any() for track in tracks.values())):
        raise ValueError(f'{keys.name}: no matching movement. Check the mesh or supply --profile FILE.')
    if active - used:
        print('Unmapped inputs:', ', '.join(sorted(active - used)))
    return tracks


def bake(obj, channels, profile=None):
    """Replace bound curves on a copy of the active action, retaining drivers and other animation."""
    keys = obj.data.shape_keys
    if not keys.use_relative or obj.data.users != 1 or keys.library:
        raise ValueError(f'{obj.name}: use a local, single-user mesh with relative shape keys')
    tracks = bind(keys, channels, profile)
    anim = keys.animation_data_create()
    if anim.nla_tracks:
        raise ValueError(f'{obj.name}: isolate the face action from NLA tracks before baking')
    if anim.action:
        previous = anim.action
        slot = anim.action_slot
        if slot is None:
            raise ValueError(f'{obj.name}: choose the shape-key action slot before baking')
        action = previous.copy()
        previous.use_fake_user = True
        anim.action = action
        anim.action_slot = action.slots[slot.identifier]
        for layer in action.layers:
            for strip in layer.strips:
                bag = strip.channelbag(anim.action_slot)
                if bag:
                    for curve in list(bag.fcurves):
                        if curve.data_path in tracks:
                            bag.fcurves.remove(curve)
    else:
        action = bpy.data.actions.new('Expressions')
        anim.action = action
    obj.show_only_shape_key = False
    action.name = f'{obj.name} / Expressions'
    for path, values in tracks.items():
        curve = action.fcurve_ensure_for_datablock(keys, path, group_name='Expressions')
        if np.all(values == values[0]):
            values = values[:1]
        points = curve.keyframe_points
        points.add(len(values))
        points.foreach_set('co', np.column_stack((np.arange(1, len(values) + 1), values)).astype('f').ravel())
        for point in points:
            point.interpolation = 'LINEAR'
        curve.update()
    return action


def main(argv):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('clip', help='Sampled face channels, or - for stdin')
    parser.add_argument('output', type=Path)
    parser.add_argument('--mesh', help='Object name when more than one mesh has shape keys')
    parser.add_argument('--profile', type=Path, help='JSON map of shape key names to weighted inputs')
    args = parser.parse_args(argv)
    dest = args.output.resolve()
    if dest.suffix != '.blend' or dest.exists():
        parser.error('Choose a new .blend output path; the source and previous takes are never overwritten')
    scene = bpy.context.scene
    faces = [o for o in scene.objects if o.type == 'MESH' and o.data.shape_keys]
    candidates = [o for o in faces if not args.mesh or o.name == args.mesh]
    if len(candidates) != 1:
        parser.error(f'Select one face with --mesh. Meshes with shape keys: {[o.name for o in faces]}')
    if args.clip == '-':
        fps, channels = read_clip(sys.stdin)
    else:
        with open(args.clip) as stream:
            fps, channels = read_clip(stream)
    profile = json.loads(args.profile.read_text()) if args.profile else None
    if args.profile and profile is None:
        parser.error('Expected a profile mapping shape key names to input weights')
    action = bake(candidates[0], channels, profile)
    scene.render.fps, scene.render.fps_base = fps, 1
    scene.frame_start, scene.frame_end = 1, len(next(iter(channels.values())))
    scene.use_preview_range = False
    scene.frame_set(1)
    dest.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)
    print(f'{action.name}: {scene.frame_end} frames at {fps} fps → {dest}')


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:])
