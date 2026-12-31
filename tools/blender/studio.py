"""Serve one packed portrait to the private studio. Only the main thread touches Blender."""

import json
from pathlib import Path
import sys

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from expressions import bind


SCENE = bpy.context.scene
FACE = bpy.data.collections['01   •   Face'].objects[0]
TURN = bpy.data.objects['Head   /   manual turn']
KEYS = FACE.data.shape_keys
OUT = Path(sys.argv[sys.argv.index('--') + 1])


def coordinates(data, field='co', size=3):
    points = np.empty((len(data), size), 'f')
    data.foreach_get(field, points.ravel())
    return points


def evaluated_face():
    return FACE.evaluated_get(bpy.context.evaluated_depsgraph_get()).data


def preview_mesh(poses):
    """Export the smoothed face and its actual attachment surface. Leave the nonlinear lid arcs to the browser."""
    mesh = evaluated_face()
    basis = coordinates(mesh.vertices)
    preview_features(mesh)
    triangles = mesh.loop_triangles
    corners = np.empty(len(triangles) * 3, 'i')
    triangles.foreach_get('loops', corners)
    slots = np.empty(len(triangles), 'i')
    triangles.foreach_get('material_index', slots)
    slot = slots.repeat(3)
    index = np.empty(len(mesh.loops), 'i')
    mesh.loops.foreach_get('vertex_index', index)
    skin, lid, eye = [coordinates(mesh.uv_layers[name].data, 'uv', 2)[corners] for name in ('Dermis', 'Mobile lids', 'Eyes')]
    uv = np.where((slot == 1)[:, None], eye, skin)
    attrs = np.column_stack((index[corners], slot, np.clip(np.c_[uv, lid], -2, 2) * 8192))
    vertices, remap = np.unique(np.rint(attrs).astype('<i4'), axis=0, return_inverse=True)
    drivers = list(KEYS.animation_data.drivers)
    arcs = [{'Lid arc L': 1}, {'Lid arc R': 1}]
    with (OUT / 'face.bin').open('wb') as stream:
        remap.astype('<u4').tofile(stream)
        vertices.tofile(stream)
        np.rint(basis * 100000).astype('<i2').tofile(stream)
        for driver in drivers:
            driver.mute = True
        try:
            for pose in [*poses, *arcs]:
                for name, value in pose.items():
                    KEYS.key_blocks[name].value = value
                delta = coordinates(evaluated_face().vertices) - basis
                np.rint(delta * 100000).astype('<i2').tofile(stream)
                for name in pose:
                    KEYS.key_blocks[name].value = 0
        finally:
            for driver in drivers:
                driver.mute = False
            bpy.context.view_layer.update()
    camera = SCENE.camera.data
    return dict(corners=len(corners), vertices=len(vertices), points=len(basis), pivot=list(TURN.matrix_world.translation),
                focal=camera.lens / camera.sensor_width, shift=[camera.shift_x, camera.shift_y],
                blinks=[[pose['Blink L'], pose['Blink R']] for pose in poses])


def representative_hairs(obj, points):
    """Retain the longest tip and a range of lengths per lock, including finer layers along the silhouette."""
    size = obj['Lock size']
    if size == 1:
        return np.arange(0, len(points), 5 if 'ponytail' in obj.name else 1)
    keep = min(size, {'Hairline': 2, 'Undercoat': 2, 'Forelocks': 7, 'Wisps': 3}.get(obj.name, 4))
    lengths = np.linalg.norm(np.diff(points, axis=1), axis=-1).sum(axis=1).reshape(-1, size)
    order = lengths.argsort(axis=1)
    ids = order[:, np.linspace(.15 * size, size - 1, keep).round().astype(int)]
    return (ids + size * np.arange(len(order))[:, None]).ravel()


def preview_hair(style, objects):
    """Each of 14 samples occupies two RGBA16I texels: xyz, tone, rain offset and effective radius in microns."""
    with (OUT / f'hair{style}.bin').open('wb') as stream:
        for obj in objects:
            if obj.type != 'CURVES':
                continue
            curves = obj.data
            count = len(curves.curves)
            points = coordinates(curves.attributes['position'].data, 'vector').reshape(count, -1, 3)
            strands = representative_hairs(obj, points)
            ids = np.ix_(strands, np.linspace(0, points.shape[1] - 1, 14).round().astype(int))
            xyz = points[ids]
            delta = np.zeros_like(xyz)
            if 'Wet offset' in curves.attributes:
                delta = coordinates(curves.attributes['Wet offset'].data, 'vector').reshape(points.shape)[ids]
            tone = coordinates(curves.attributes['Fibre'].data, 'value', 1).reshape(points.shape[:2])[ids]
            radius = coordinates(curves.attributes['radius'].data, 'value', 1).reshape(points.shape[:2])[ids]
            width = radius * 1e6 * np.sqrt(count / len(strands))
            scale = -1024 if 'ringlets' in obj.name else 1024
            np.rint(np.dstack((xyz * 100000, tone * scale, delta * 100000, width))).astype('<i2').tofile(stream)


def preview_features(mesh):
    """Mirror Follow surface: subtract the subdivided anchor here, add the posed vertex in the browser."""
    anchors = coordinates(mesh.attributes['Anchor'].data, 'vector')
    with (OUT / 'features.bin').open('wb') as stream:
        for obj in bpy.data.collections['03   •   Facial hair'].objects:
            curves = obj.data
            if 'Cheek down' in obj.name:
                continue
            if len(curves.points) != 6 * len(curves.curves):
                raise ValueError(f'Expected six control points per facial hair: {obj.name}')
            index = np.empty(len(curves.points), 'i')
            curves.attributes['Binding'].data.foreach_get('value', index)
            delta = coordinates(curves.attributes['position'].data, 'vector') - anchors[index]
            radius = coordinates(curves.attributes['radius'].data, 'value', 1)
            np.rint(np.c_[delta * 100000, index, radius * 1e6]).astype('<i2').tofile(stream)


def export(poses):
    meta = preview_mesh(poses)
    preview_hair('Roots', bpy.data.collections['02   •   Roots'].objects)
    for style, name in enumerate(['Tied hair', 'Side part', 'Textured crop']):
        preview_hair(style, bpy.data.collections['02   •   ' + name].objects)
    settings = SCENE.render.image_settings
    settings.file_format = 'JPEG'
    settings.color_mode = 'RGB'
    settings.quality = 94
    for wet, name in enumerate(['Dry skin.png', 'Skin.png']):
        copy = bpy.data.images[name].copy()
        copy.scale(2304, 2304)
        copy.save_render(str(OUT / f'skin{wet}.jpg'), scene=SCENE)
        bpy.data.images.remove(copy)
    for name, path in [('Irises', 'eyes'), ('Dry lids', 'lids0'), ('Lids', 'lids1')]:
        (OUT / f'{path}.png').write_bytes(bpy.data.images[name + '.png'].packed_file.data)
    (OUT / 'mesh.json').write_text(json.dumps(meta))


def prepare(channels):
    SCENE.frame_set(1)
    KEYS.animation_data.action = None
    TURN.parent.animation_data_clear()
    tracks = bind(KEYS, {key: np.asarray(track) for key, track in channels.items()})
    poses = [{} for _ in next(iter(tracks.values()))]
    for key in KEYS.key_blocks:
        path = key.path_from_id('value')
        if path not in tracks:
            continue
        key.value = 0
        if not key.name.startswith('Detail'):
            for pose, value in zip(poses, tracks[path]):
                pose[key.name] = float(value)
    bpy.context.view_layer.update()
    if not (OUT / 'mesh.json').exists():
        export(poses)
    prefs = bpy.context.preferences.addons['cycles'].preferences
    devices = prefs.get_devices_for_type('METAL')
    if any(device.type == 'METAL' for device in devices):
        prefs.compute_device_type = 'METAL'
        for device in devices:
            device.use = device.type == 'METAL'
        SCENE.cycles.device = 'GPU'
        SCENE.cycles.denoising_use_gpu = True
    else:
        SCENE.cycles.device = 'CPU'
    SCENE.render.use_persistent_data = True
    SCENE.render.resolution_percentage = 100
    SCENE.render.film_transparent = True
    SCENE.render.image_settings.file_format = 'PNG'
    SCENE.render.image_settings.color_mode = 'RGBA'
    SCENE.render.image_settings.color_depth = '8'
    SCENE.render.image_settings.compression = 20
    SCENE.cycles.samples = 18
    SCENE.cycles.use_denoising = True
    SCENE.cycles.denoising_quality = 'FAST'
    return poses


def render(poses, style, wet, pose, strength, yaw, pitch, detail, color):
    SCENE.render.resolution_x = SCENE.render.resolution_y = 2400 if detail else 1080
    FACE['Hairstyle'] = style
    FACE['Hair color'] = color
    FACE['Rain'] = bool(wet)
    FACE.update_tag()
    TURN.rotation_euler = np.radians([pitch, 0, yaw])
    for name, value in poses[pose].items():
        KEYS.key_blocks[name].value = value * strength / 100
    bpy.context.view_layer.update()
    SCENE.render.filepath = str(OUT / 'current.png')
    bpy.ops.render.render(write_still=True)
    if not detail and yaw == pitch == 0 and strength == 100:
        thumb = bpy.data.images.load(SCENE.render.filepath)
        thumb.scale(224, 224)
        thumb.save_render(str(OUT / 'thumb.png'), scene=SCENE)
        bpy.data.images.remove(thumb)


if __name__ == '__main__':
    poses = prepare(json.loads(sys.stdin.readline()))
    print('studio:ready', flush=True)
    for line in sys.stdin:
        render(poses, *json.loads(line))
        print('studio:frame', flush=True)
