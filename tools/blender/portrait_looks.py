"""Build the studio from the original packed face. Pass -- --render for Cycles stills."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile

import bmesh
import bpy
import numpy as np
from mathutils import Color

sys.path.insert(0, str(Path(__file__).resolve().parent))
import portrait_groom as groom
from portrait_hair import HEAD_AXES, rooted_locks, surface, temple_curls, wet_offset


ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'work/koro-gnm/Portrait/Portrait.blend'
OUTPUT = ROOT / 'work/characters'
PORTRAIT = OUTPUT / 'Studio.blend'
PIGMENTS = json.loads((ROOT / 'tools/people/studio/pigments.json').read_text())
RAIN = 'Rain'
STYLE = 'Hairstyle'
COLOR = 'Hair color'


def face():
    return bpy.data.collections['01   •   Face'].objects[0]


def controls():
    model = face()
    del model[RAIN]
    model[RAIN] = False
    model.id_properties_ui(RAIN).update(description='Switch wet skin, hair highlights, drops and rain', default=False)
    for key, names in [(STYLE, ['Tied back', 'Side part', 'Textured crop']), (COLOR, [p['name'] for p in PIGMENTS])]:
        model[key] = 0
        description = ', '.join(f'{i}: {name}' for i, name in enumerate(names))
        model.id_properties_ui(key).update(description=description, min=0, max=len(names) - 1, default=0)
    for selected in bpy.context.selected_objects:
        selected.select_set(False)
    bpy.context.view_layer.objects.active = model
    model.select_set(True)
    for area in bpy.context.screen.areas:
        if area.type == 'PROPERTIES':
            area.spaces.active.context = 'OBJECT'
        if area.type == 'VIEW_3D':
            area.spaces.active.show_region_ui = True


def drive(owner, attribute, expression):
    driver = owner.driver_add(attribute).driver
    for variable, key in [('rain', RAIN), ('style', STYLE), ('pigment', COLOR)]:
        if variable not in expression:
            continue
        var = driver.variables.new()
        var.name = variable
        var.targets[0].id = face()
        var.targets[0].data_path = f'["{key}"]'
    driver.expression = expression


def hide_when(obj, expression):
    for prop in ['hide_viewport', 'hide_render']:
        drive(obj, prop, expression)


def prepare_maps():
    """Repack the corrected originals and dry variants in the studio scene, leaving the donor file untouched."""
    with tempfile.TemporaryDirectory() as folder:
        Path(folder, 'portrait_ears.png').write_bytes(SOURCE.with_name('portrait_ears.png').read_bytes())
        for name in ['Skin.png', 'Surface.png', 'Lids.png', 'Night.png']:
            Path(folder, name).write_bytes(bpy.data.images[name].packed_file.data)
        prep = Path(__file__).with_name('portrait_dry.py').resolve()
        subprocess.run([
            'uv', 'run', '--offline', '--no-project', '--with', 'opencv-python==5.1.0.95', '--with', 'numpy==2.6.0',
            'python', str(prep),
        ], cwd=folder, check=True)
        for name in ['Skin.png', 'Surface.png', 'Dry skin.png', 'Dry lids.png', 'Clear.png']:
            path = str(Path(folder, 'Maps', name))
            image = bpy.data.images.get(name)
            if image:
                image.unpack(method='REMOVE')
                image.filepath = path
                image.reload()
            else:
                image = bpy.data.images.load(path)
            image.pack()
            image.filepath_raw = f'//Maps/{name}'


def switch_texture(tree, wet_image, dry_image, x, y):
    """Insert a rain switch on the original color connections, retaining UVs and lid alpha."""
    wet = next(n for n in tree.nodes if n.type == 'TEX_IMAGE' and n.image.name == wet_image)
    targets = [link.to_socket for link in wet.outputs['Color'].links]
    coords = wet.inputs['Vector'].links[0].from_socket
    coords.node.location = (x - 810, y)
    wet.location = (x - 580, y)
    dry = tree.nodes.new('ShaderNodeTexImage')
    dry.image = bpy.data.images[dry_image]
    dry.interpolation = wet.interpolation
    dry.extension = wet.extension
    dry.location = (x - 300, y)
    tree.links.new(coords, dry.inputs['Vector'])
    mix = tree.nodes.new('ShaderNodeMixRGB')
    mix.label = 'Rain / ' + wet_image.removesuffix('.png')
    mix.location = (x, y)
    drive(mix.inputs[0], 'default_value', 'rain')
    tree.links.new(dry.outputs['Color'], mix.inputs[1])
    tree.links.new(wet.outputs['Color'], mix.inputs[2])
    for target in targets:
        tree.links.new(mix.outputs[0], target)
    return dry


def weather():
    prepare_maps()
    skin = face().data.materials[0].node_tree
    dry = switch_texture(skin, 'Skin.png', 'Dry skin.png', -1110, 660)
    switch_texture(skin, 'Lids.png', 'Dry lids.png', -1110, 325)
    switch_texture(bpy.context.scene.world.node_tree, 'Night.png', 'Clear.png', -485, -290)
    for target, label, y in [
        (skin.nodes['Epidermis'].inputs['Height'], 'Pores', -785),
        (skin.nodes['Skin'].inputs['Roughness'], 'Roughness', -495),
    ]:
        mix = skin.nodes.new('ShaderNodeMix')
        mix.label = 'Rain / ' + label
        mix.location = (-555, y)
        skin.links.new(skin.nodes['Rain'].outputs[0], mix.inputs[0])
        if label == 'Pores':
            skin.links.new(dry.outputs['Color'], mix.inputs[2])
        else:
            mix.inputs[2].default_value = 0.59
        skin.links.new(target.links[0].from_socket, mix.inputs[3])
        skin.links.new(mix.outputs[0], target)
    skin.nodes['Epidermis'].location = (-286, -677)
    lengths = bpy.data.materials['Black  /  damp lengths'].node_tree
    glints = lengths.nodes['Wet glints'].outputs['Vector'].links[0].to_node
    drive(glints.inputs[0], 'default_value', 'rain')
    soft_sheen(lengths, lengths.nodes['Mix (Legacy)'].outputs[0], lengths.nodes['Mix Shader'], '0.07 * (1 - rain)')


def soft_sheen(tree, color, base, factor):
    x, y = base.location
    hair = tree.nodes.new('ShaderNodeBsdfHairPrincipled')
    hair.location = (x, y + 450)
    tree.links.new(color, hair.inputs['Color'])
    hair.inputs['Random Roughness'].default_value = 0.25
    hair.inputs['Radial Roughness'].default_value = 0.36
    drive(hair.inputs['Roughness'], 'default_value', '0.22 if rain else 0.34')
    drive(hair.inputs['Coat'], 'default_value', '0.45 * rain')
    mix = tree.nodes.new('ShaderNodeMixShader')
    mix.location = (x + 270, y + 140)
    drive(mix.inputs[0], 'default_value', factor)
    tree.links.new(base.outputs[0], mix.inputs[1])
    tree.links.new(hair.outputs[0], mix.inputs[2])
    output = tree.nodes['Material Output']
    output.location = (x + 490, y + 140)
    tree.links.new(mix.outputs[0], output.inputs['Surface'])
    return mix


def fibre_material():
    """Keep the palette in the packed scene. The shaft varies in pigment, while the lights supply the reflections."""
    mat = bpy.data.materials.new('Hair  /  pigment and sheen')
    tree = mat.node_tree
    palette = tree.nodes.new('ShaderNodeValToRGB')
    palette.label = COLOR
    palette.location = (-980, 290)
    ramp = palette.color_ramp
    ramp.interpolation = 'CONSTANT'
    ramp.elements.remove(ramp.elements[1])
    for i, entry in enumerate(PIGMENTS):
        stop = ramp.elements.new(i / len(PIGMENTS)) if i else ramp.elements[0]
        srgb = Color([v / 255 for v in bytes.fromhex(entry['color'][1:])])
        stop.color = (*srgb.from_srgb_to_scene_linear(), 1)
    drive(palette.inputs[0], 'default_value', f'(pigment + .5) / {len(PIGMENTS)}')
    tone = tree.nodes.new('ShaderNodeAttribute')
    tone.attribute_name = 'Fibre'
    tone.location = (-940, -90)
    color = tree.nodes.new('ShaderNodeVectorMath')
    color.operation = 'SCALE'
    color.location = (-610, 190)
    tree.links.new(palette.outputs[0], color.inputs[0])
    tree.links.new(tone.outputs['Fac'], color.inputs['Scale'])
    base = tree.nodes['Principled BSDF']
    base.location = (-320, 80)
    tree.links.new(color.outputs[0], base.inputs['Base Color'])
    tree.links.new(color.outputs[0], base.inputs['Emission Color'])
    drive(base.inputs['Emission Strength'], 'default_value', '.30 if rain else .48')
    base.inputs['Roughness'].default_value = .6
    base.inputs['Specular IOR Level'].default_value = .005
    mix = soft_sheen(tree, color.outputs[0], base, '.18 if rain else .10')
    hair = mix.inputs[2].links[0].from_node
    hair.inputs['Random Roughness'].default_value = .17
    hair.inputs['Radial Roughness'].default_value = .44
    return mat


def pigment(obj, material, seed, children):
    """Vary locks and individual fibers independently. Keep their membership for preview sampling."""
    curves = obj.data
    obj['Lock size'] = children
    count = len(curves.curves)
    rng = np.random.default_rng(seed)
    t = np.linspace(0, 1, len(curves.points) // count)
    lock = rng.uniform(.72, 1.28, (count // children, 1)).repeat(children, axis=0)
    grain = .17 + 3.25 * rng.random((count, 1)) ** 5.2
    tone = lock * grain * (.31 + .59 * groom.smooth(t / .36) + .24 * t)
    if obj.name in {'Hairline', 'Undercoat'}:
        tone *= .65
    curves.attributes.new('Fibre', 'FLOAT', 'POINT').data.foreach_set('value', tone.astype('f').ravel())
    curves.materials.clear()
    curves.materials.append(material)


def hair_drops(rng, strands_mm, style):
    """Seat the beads on the outer wet locks. Only the tied cut has a long ringlet."""
    rain = bpy.data.collections['04   •   Rain']
    pendants = rain.objects['02   /   Pendant drops']
    glints = rain.objects['03   /   Water in swept hair']
    if style == 0:
        short = pendants.copy()
        short.name = '02   /   Pendant drops without ringlet'
        short.data = pendants.data.copy()
        mesh = bmesh.new()
        mesh.from_mesh(short.data)
        ringlet = [vert for vert in mesh.verts if vert.co.x > 0.08]
        bmesh.ops.delete(mesh, geom=ringlet, context='VERTS')
        mesh.to_mesh(short.data)
        mesh.free()
        rain.objects.link(short)
        hide_when(short, 'not rain or style == 0')
        hide_when(rain.objects['01   /   Mist beads'], 'not rain')
        hide_when(pendants, 'not rain or style != 0')
        beads = glints
    else:
        beads = glints.copy()
        beads.name = f'03   /   Hair beads {style}'
        beads.animation_data_clear()
        beads.data = glints.data.copy()
        rain.objects.link(beads)
    verts = np.empty((len(beads.data.vertices) // 35, 35, 3), np.float32)
    beads.data.vertices.foreach_get('co', verts.ravel())
    verts -= verts.mean(axis=1, keepdims=True)
    hair = np.concatenate([layer.reshape(-1, 3) for layer in strands_mm])
    x, y, z = hair.T
    bin_id = np.floor(np.arctan2(x, -y) * 32) + 256 * np.floor(z / 3)
    outside = np.argsort(-(x * x + y * y))
    _, ids = np.unique(bin_id[outside], return_index=True)
    positions = hair[rng.choice(outside[ids], len(verts), replace=False)]
    verts += positions[:, None] * 0.001
    beads.data.vertices.foreach_set('co', verts.ravel())
    hide_when(beads, f'not rain or style != {style}')


def gather():
    tree = bpy.data.node_groups.new('Gather wet locks', 'GeometryNodeTree')
    for direction in ['INPUT', 'OUTPUT']:
        tree.interface.new_socket(name='Geometry', in_out=direction, socket_type='NodeSocketGeometry')
    source = tree.nodes.new('NodeGroupInput')
    target = tree.nodes.new('NodeGroupOutput')
    offset = tree.nodes.new('GeometryNodeInputNamedAttribute')
    offset.data_type = 'FLOAT_VECTOR'
    offset.inputs['Name'].default_value = 'Wet offset'
    move = tree.nodes.new('GeometryNodeSetPosition')
    source.location = (-250, 220)
    offset.location = (-250, -20)
    target.location = (250, 0)
    tree.links.new(source.outputs[0], move.inputs['Geometry'])
    tree.links.new(offset.outputs['Attribute'], move.inputs['Offset'])
    tree.links.new(move.outputs[0], target.inputs[0])
    return tree


def plant(group, name, data, children, material, seed, style=None):
    """Build one layer from positions, radii and optional rain offsets in mm. Return wet points for the bead pass."""
    co, radius, *wet = data
    curves = bpy.data.hair_curves.new(name)
    curves.add_curves([co.shape[1]] * len(co))
    curves.attributes['position'].data.foreach_set('vector', (co * .001).astype('f').ravel())
    radii = curves.attributes.new('radius', 'FLOAT', 'POINT')
    radii.data.foreach_set('value', (radius * .001).astype('f').ravel())
    obj = bpy.data.objects.new(name, curves)
    obj.parent = face().parent
    group.objects.link(obj)
    pigment(obj, material, seed, children)
    if style is not None:
        hide_when(obj, f'style != {style}')
    if not wet:
        return co
    offsets = wet[0]
    attr = curves.attributes.new('Wet offset', 'FLOAT_VECTOR', 'POINT')
    attr.data.foreach_set('vector', (offsets * .001).astype('f').ravel())
    mod = obj.modifiers.new('Rain', 'NODES')
    mod.node_group = bpy.data.node_groups.get('Gather wet locks') or gather()
    for prop in ['show_render', 'show_viewport']:
        drive(mod, prop, 'rain')
    return co + offsets


def layer_group(name):
    group = bpy.data.collections.new('02   •   ' + name)
    bpy.context.scene.collection.children.link(group)
    return group


def hairstyle():
    material = fibre_material()
    tied = bpy.data.collections['02   •   Tied hair']
    for name in ['01   /   Undergrowth', '02   /   Combed bundles', '03   /   Frizz']:
        bpy.data.objects.remove(tied.objects[name], do_unlink=True)
    for obj in tied.objects:
        ringlet = 'ringlets' in obj.name
        hide_when(obj, 'style != 0 or not rain' if ringlet else 'style != 0')
        if obj.type == 'CURVES':
            pigment(obj, material, 46 if ringlet else 47, 1)
    skin = surface(face().data)
    shared = layer_group('Roots')
    plant(shared, 'Hairline', groom.hairline(skin), 12, material, 110)
    for seed, (layer, count, children, samples) in enumerate([
        ('undercoat', 740, 16, 22), ('edge', 790, 10, 16), ('wisps', 570, 4, 18),
    ], 907):
        data = rooted_locks(np.random.default_rng(seed), skin, count, children, samples, layer)
        plant(shared, layer.title(), data, children, material, seed + 100)
    plant(shared, 'Sideburns', temple_curls(np.random.default_rng(954), skin), 1, material, 42)
    q, roots = groom.follicles(375, 3.8, 15)
    for style, (group, shape) in enumerate([
        (tied, groom.tied), (layer_group('Side part'), groom.side_part), (layer_group('Textured crop'), groom.crop),
    ]):
        data = groom.locks(skin, q, roots, shape, 127, samples=(44, 32, 24)[style])
        wet = plant(group, 'Scalp  /  ' + shape.__name__, data, roots.shape[1], material, 128, style)
        beads = [wet[:, 3::3].copy()]
        if style == 0:
            co, radius = rooted_locks(np.random.default_rng(756), skin, 840, 16, 30, 'sweep')
            lifted = plant(tied, 'Lifted crown', (co, radius, wet_offset(co, 16)), 16, material, 48, style)
            beads.append(lifted[:, 3::3].copy())
        elif style == 1:
            fringe = plant(group, 'Forelocks', groom.forelocks(skin), 16, material, 129, style)
            beads.append(fringe[:, 3::3].copy())
        hair_drops(np.random.default_rng(137 + style), beads, style)


def mouth():
    """Shade the inner lip UV island as oral tissue. Seat the incisors and taper jaw travel at the corners."""
    mesh = face().data
    uv = mesh.uv_layers['Dermis'].data
    keys = mesh.shape_keys.key_blocks
    base = np.array([v.co[:] for v in keys[0].data])
    x, depth, z = (base @ HEAD_AXES).T * 1000
    jaw = np.array([v.co[:] for v in keys['Jaw open'].data]) - base
    teeth = np.zeros(len(base), bool)
    for poly in mesh.polygons:
        if poly.material_index == 0 and poly.center.y < 0 and poly.center.z < -.014 and uv[poly.loop_start].uv.y > .85:
            poly.material_index = 2
        if poly.material_index == 3:
            teeth[list(poly.vertices)] = True
    for slot, power in [(2, .06), (3, .11)]:
        shader = mesh.materials[slot].node_tree.nodes['Principled BSDF']
        shader.inputs['Emission Strength'].default_value = power
    upper = teeth & (jaw[:, 2] > -.003)
    corners = np.clip((abs(x - 1) - 3) / 20, 0, 1) ** 1.5 * ~teeth
    corners *= np.exp(-((z + 34) / 10) ** 2) * np.clip((depth - 84) / 12, 0, 1)
    jaw[:, 2] = jaw[:, 2] * (1 - .95 * corners) - .0058 * corners
    lip = np.exp(-((z + 34) / 20) ** 2 - (x / 22) ** 2) * np.clip((depth - 70) / 20, 0, 1)
    for key in keys:
        co = np.array([v.co[:] for v in key.data])
        if key.name == 'Jaw open':
            co = base + jaw
        if key.name in ('Smile L', 'Smile R', 'Smile'):
            co[:, 2] -= .63 * lip * (co[:, 2] - base[:, 2])
        co[upper, 2] -= .0017 * np.clip((depth[upper] - 80) / 24, 0, 1)
        key.data.foreach_set('co', co.astype('f').ravel())
    mesh.update()


def build():
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE), use_scripts=False)
    controls()
    weather()
    hairstyle()
    mouth()
    scene = bpy.context.scene
    scene.frame_set(1)
    scene.camera.data.lens = 59
    scene.camera.data.shift_x = -.082
    scene.camera.data.shift_y = .177
    scene.cycles.filter_width = 1.18
    scene.render.filepath = '//Studio-'
    OUTPUT.mkdir(parents=True, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(PORTRAIT), relative_remap=False, compress=True)


def render_examples():
    """Reopen the packed copy and change only the two controls between renders."""
    bpy.ops.wm.open_mainfile(filepath=str(PORTRAIT), use_scripts=False)
    scene = bpy.context.scene
    prefs = bpy.context.preferences.addons['cycles'].preferences
    devices = prefs.get_devices_for_type('METAL')
    if any(device.type == 'METAL' for device in devices):
        prefs.compute_device_type = 'METAL'
        for device in devices:
            device.use = device.type == 'METAL'
        scene.cycles.device = 'GPU'
    else:
        scene.cycles.device = 'CPU'
    model = face()
    for name, rain, style in [('tied', False, 0), ('part', False, 1), ('crop', False, 2), ('wet', True, 0)]:
        model[RAIN] = rain
        model[STYLE] = style
        model.update_tag()
        scene.frame_set(1)
        scene.render.filepath = str(OUTPUT / f'Studio-{name}.png')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    build()
    if '--render' in sys.argv:
        render_examples()
