"""Works out with Cycles how much light reaches every part of the studio: from the sky, from the lamps, and thrown on by what the sun shines on at the three sunny hours of the game."""
import math, sys
import bmesh, bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from shapes import box, edit
from surfaces import FINISHES, KINDS, plain

SUNS = {'morning': (103, 20), 'noon': (192, 54), 'golden': (292, 9)}
FACING = 28.13
SHEET = (1.0, 0.95, 0.82)
OPEN, SUNLIT = 0.36, 0.22
LEANS = ((math.sqrt(2 / 3), 0, 1 / math.sqrt(3)), (-1 / math.sqrt(6), 1 / math.sqrt(2), 1 / math.sqrt(3)), (-1 / math.sqrt(6), -1 / math.sqrt(2), 1 / math.sqrt(3)))
FLAT = (0, 0, 1)
CLOSE = (((11.8, 13.8), (0.8, 1.7), (3.34, 3.39), 2.6), ((11.0, 14.6), (0.1, 2.5), (2.595, 2.62), 1.6))
VIEWS = {'hall': (5.0, 5.2, 1.7), 'office': (13.0, 2.9, 3.85)}
sheets, lamps, suns = [], [], {}


def lean_group():
    """A normal that leans away from the real one, for the first surface a ray meets only: with three of them a picture knows from where its light comes."""
    g = bpy.data.node_groups.new('lean', 'ShaderNodeTree'); g.interface.new_socket('Normal', in_out='OUTPUT', socket_type='NodeSocketVector'); new, link = g.nodes.new, g.links.new
    face, lean, out, ray = new('ShaderNodeNewGeometry'), new('ShaderNodeCombineXYZ'), new('NodeGroupOutput'), new('ShaderNodeLightPath'); lean.name = 'way'; way = new('ShaderNodeSeparateXYZ'); link(lean.outputs[0], way.inputs[0])
    def vector(what, *q):
        n = new('ShaderNodeVectorMath'); n.operation = what
        for i, v in enumerate(q):
            if isinstance(v, tuple): n.inputs[i].default_value = v
            elif what == 'SCALE' and i == 1: link(v, n.inputs[3])
            else: link(v, n.inputs[i])
        return n.outputs[0]
    split = new('ShaderNodeSeparateXYZ'); link(face.outputs['Normal'], split.inputs[0]); size = new('ShaderNodeMath'); size.operation = 'ABSOLUTE'; link(split.outputs[2], size.inputs[0]); level = new('ShaderNodeMath'); level.operation = 'GREATER_THAN'; link(size.outputs[0], level.inputs[0]); level.inputs[1].default_value = 0.9
    help_ = new('ShaderNodeMix'); help_.data_type = 'VECTOR'; link(level.outputs[0], help_.inputs[0]); help_.inputs[4].default_value = (0, 0, 1); help_.inputs[5].default_value = (1, 0, 0)
    N = face.outputs['Normal']; T = vector('NORMALIZE', vector('CROSS_PRODUCT', help_.outputs[1], N)); B = vector('CROSS_PRODUCT', N, T); leaning = vector('ADD', vector('ADD', vector('SCALE', T, way.outputs[0]), vector('SCALE', B, way.outputs[1])), vector('SCALE', N, way.outputs[2]))
    first = new('ShaderNodeMix'); first.data_type = 'VECTOR'; link(ray.outputs['Is Camera Ray'], first.inputs[0]); link(N, first.inputs[4]); link(leaning, first.inputs[5]); link(first.outputs[1], out.inputs[0]); return g


def lean(way):
    """Sets which way all surfaces lean."""
    for i, v in enumerate(way): bpy.data.node_groups['lean'].nodes['way'].inputs[i].default_value = v


def dull(target):
    """For the light every surface is dull and every pane an opening, whatever it is in the game."""
    group = lean_group()
    for name, f in FINISHES.items():
        t = bpy.data.materials[name].node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial'); kind = KINDS[f['kind']]; color = (*[min(0.9, max(0.015, c)) for c in f['color']], 1)
        body = t.nodes.new('ShaderNodeBsdfDiffuse'); body.inputs[0].default_value = color; n = t.nodes.new('ShaderNodeGroup'); n.node_tree = group; t.links.new(n.outputs[0], body.inputs['Normal']); last = body
        if kind in ('glass', 'polycarbonate', 'glow'):
            clear = t.nodes.new('ShaderNodeBsdfTransparent'); clear.inputs[0].default_value = (0.92, 0.95, 0.94, 1) if kind == 'glass' else (0.9, 0.9, 0.88, 1)
            if kind == 'polycarbonate': last = t.nodes.new('ShaderNodeMixShader'); last.inputs[0].default_value = 0.35; t.links.new(clear.outputs[0], last.inputs[1]); t.links.new(body.outputs[0], last.inputs[2])
            else: last = clear
        if kind in ('skylight', 'glow'):
            e, s = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeAddShader'); e.inputs[1].default_value = 0; t.links.new(last.outputs[0], s.inputs[0]); t.links.new(e.outputs[0], s.inputs[1]); last = s
            if kind == 'skylight': e.inputs[0].default_value = (*SHEET, 1); sheets.append(e)
        t.links.new(last.outputs[0], out.inputs[0]); picture = t.nodes.new('ShaderNodeTexImage'); picture.image = target; t.nodes.active = picture


def town():
    """The houses beside the plot and across the street, as the land register has them, and the ground."""
    m = plain('town', (0.4, 0.37, 0.32)); principled = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); principled.inputs['Roughness'].default_value = 1
    for x, y, z in (((-22.05, -5.45), (8.42, 17), (-0.2, 15.4)), ((-5.45, -0.4), (8.42, 17), (-0.2, 4.4)), ((-22.2, -0.4), (-9, -0.55), (-0.2, 4.4)), ((-50, -30), (-30, 30), (-0.2, 12)), ((-60, 40), (-40, 40), (-0.6, -0.4))): box('town', x, y, z, m)


def setting(lights):
    """Cycles, the sky, the suns and the lamps, all dark."""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; prefs = bpy.context.preferences.addons['cycles'].preferences; mac = sys.platform == 'darwin'; prefs.compute_device_type = 'METAL' if mac else 'NONE'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type != 'CPU' or not mac
    c = s.cycles; c.device = 'GPU' if mac else 'CPU'; c.use_denoising = False; c.max_bounces = 12; c.diffuse_bounces = 10; c.transparent_max_bounces = 24; c.sample_clamp_indirect = 6; c.use_adaptive_sampling = False; s.render.bake.margin = 6; s.render.bake.margin_type = 'EXTEND'
    world = bpy.data.worlds.new('sky'); s.world = world; world.use_nodes = True; world.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
    for name, (azimuth, height) in SUNS.items():
        l = bpy.data.lights.new(name, 'SUN'); l.energy = math.pi; l.angle = 0.012; o = bpy.data.objects.new(name, l); s.collection.objects.link(o); a, h = math.radians(azimuth - FACING), math.radians(height); way = Vector((math.cos(a) * math.cos(h), -math.sin(a) * math.cos(h), math.sin(h))); o.rotation_euler = way.to_track_quat('Z', 'Y').to_euler(); suns[name] = o
    for at, watts, size, down in lights:
        l = bpy.data.lights.new('lamp', 'SPOT' if down else 'POINT'); l.energy = watts; l.shadow_soft_size = size; o = bpy.data.objects.new('lamp', l); o.location = at; s.collection.objects.link(o); lamps.append(o)
        if down: l.spot_size, l.spot_blend = math.radians(145), 0.7


def shine(source):
    """Lights one source: day, lamp, or one of the suns. Returns which part of the light a picture of it should hold."""
    s = bpy.context.scene; s.world.node_tree.nodes['Background'].inputs[1].default_value = float(source == 'day')
    through = OPEN if source == 'day' else SUNLIT * math.sin(math.radians(SUNS[source][1]) + 0.12) if source in SUNS else 0
    for e in sheets: e.inputs[1].default_value = through
    for name, o in suns.items(): o.hide_render = name != source
    for o in lamps: o.hide_render = source != 'lamp'


def only(o, others):
    """Makes o the one that is baked."""
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o


def at_corners(o, source, samples):
    """Light at every corner of a mesh, as rows of red, green and blue. That of a sun is without what it shines on directly."""
    shine(source); bpy.context.scene.cycles.samples = samples; me = o.data; L = me.color_attributes
    if 'baked' in L: L.remove(L['baked'])
    L.new('baked', 'FLOAT_COLOR', 'CORNER'); L.active_color = L['baked']; only(o, ()); total = 0
    for what in passes(source):
        bpy.ops.object.bake(type='DIFFUSE', pass_filter=what, target='VERTEX_COLORS'); v = np.empty(len(me.loops) * 4, np.float32); L['baked'].data.foreach_get('color', v); total = total + v.reshape(-1, 4)[:, :3]
    return total


def passes(source):
    """The sun itself is left to the game, with its moving shadows. Sheets of the roof count as lamps and are asked for on their own."""
    return ({'INDIRECT'},) if source in SUNS else ({'DIRECT', 'INDIRECT'},)


def picture(o, image, source, samples, way=FLAT):
    """The same as a picture of the light map, without noise."""
    shine(source); lean(way); bpy.context.scene.cycles.samples = samples; only(o, ()); n = image.size[0]; total = 0
    for what in passes(source): bpy.ops.object.bake(type='DIFFUSE', pass_filter=what, target='IMAGE_TEXTURES', use_clear=True); total = total + pixels(image)
    lean(FLAT); return calm(total)


def pixels(image):
    v = np.empty(image.size[0] * image.size[1] * 4, np.float32); image.pixels.foreach_get(v); return v.reshape(image.size[1], image.size[0], 4)[..., :3].copy()


def calm(a):
    """Takes the noise out of a picture with Open Image Denoise."""
    h, w = a.shape[:2]; image = bpy.data.images.new('noisy', w, h, float_buffer=True, alpha=False); image.colorspace_settings.name = 'Non-Color'; px = np.ones((h, w, 4), np.float32); px[..., :3] = a; image.pixels.foreach_set(px.ravel()); image.update()
    s = bpy.data.scenes.new('calm'); g = bpy.data.node_groups.new('calm', 'CompositorNodeTree'); s.compositing_node_group = g; g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); i, d, o = g.nodes.new('CompositorNodeImage'), g.nodes.new('CompositorNodeDenoise'), g.nodes.new('NodeGroupOutput'); i.image = image; g.links.new(i.outputs[0], d.inputs[0]); g.links.new(d.outputs[0], o.inputs[0])
    cam = bpy.data.objects.new('eye', bpy.data.cameras.new('eye')); s.collection.objects.link(cam); s.camera = cam; path = bpy.app.tempdir + 'calm.exr'; r = s.render; r.engine = 'BLENDER_WORKBENCH'; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.filepath = path; s.view_settings.view_transform = 'Raw'
    bpy.ops.render.render(write_still=True, scene=s.name); out = bpy.data.images.load(path); out.colorspace_settings.name = 'Non-Color'; b = pixels(out)
    for q in (image, out): bpy.data.images.remove(q)
    bpy.data.scenes.remove(s); bpy.data.node_groups.remove(g); return np.maximum(b, 0)


def panorama(view, source, samples, wide=2048):
    """What one sees all round from a place in a room, with the game's right-hand side in the middle of the picture."""
    shine(source); s = bpy.context.scene; c = bpy.data.cameras.new(view); o = bpy.data.objects.new(view, c); s.collection.objects.link(o); o.location = VIEWS[view]; o.rotation_euler = (math.pi / 2, 0, math.pi); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; s.camera = o
    r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = wide, wide // 2, 100; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.filepath = bpy.app.tempdir + 'view.exr'; s.view_settings.view_transform = 'Raw'; s.cycles.samples = samples
    bpy.ops.render.render(write_still=True); image = bpy.data.images.load(r.filepath); image.colorspace_settings.name = 'Non-Color'; a = pixels(image); bpy.data.images.remove(image); bpy.data.objects.remove(o); return calm(np.minimum(a, 40))


def finer(me):
    """Gives what one looks at from close by more room in the light map, before the pieces are packed."""
    uv = me.uv_layers['light'].data
    for (x0, x1), (y0, y1), (z0, z1), k in CLOSE:
        L = [i for p in me.polygons if p.normal.z > 0.9 and x0 < p.center.x < x1 and y0 < p.center.y < y1 and z0 < p.center.z < z1 for i in p.loop_indices]; mid = sum((uv[i].uv for i in L), Vector((0, 0))) / max(1, len(L))
        for i in L: uv[i].uv = mid + (uv[i].uv - mid) * k


def unwrap(o):
    """Gives every face of the light maps a place of its own, all at one scale."""
    me = o.data; me.uv_layers.new(name='light'); me.uv_layers.active = me.uv_layers['light']; only(o, ()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), margin_method='FRACTION', island_margin=0.0016, area_weight=0.0, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); finer(me); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, rotate_method='AXIS_ALIGNED', scale=True, margin_method='FRACTION', margin=0.0016, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    me.uv_layers['light'].active_render = True


def buried(o, skins, samples=24):
    """Deletes the faces that nobody can see: no light reaches their corners nor their middle, or they stand with their front to the skin round the walls. Faces that are only lit in their middle get a corner there, which can keep that light."""
    me = o.data; count = len(me.polygons); me.attributes.new('face', 'INT', 'FACE').data.foreach_set('value', np.arange(count)); q = o.copy(); q.data = me.copy(); bpy.context.scene.collection.objects.link(q); o.hide_render = True; edit(q, lambda bm: bmesh.ops.poke(bm, faces=bm.faces)); m = q.data
    lit = sum(at_corners(q, k, samples).sum(1) for k in ('day', 'lamp')) > 3e-4; face = np.empty(len(m.polygons), np.int32); m.attributes['face'].data.foreach_get('value', face); many = np.array([p.loop_total for p in m.polygons]); seen = np.bincount(np.repeat(face, many), lit, minlength=count) > 0; old = np.empty(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', old); middle = np.bincount(np.repeat(face, many), lit & (old >= len(me.vertices)), minlength=count) > 0; edge = np.bincount(np.repeat(face, many), lit & (old < len(me.vertices)), minlength=count) > 0; bpy.data.objects.remove(q); o.hide_render = False
    own = np.array([KINDS[FINISHES[m.name]['kind']] in ('glow', 'screen') for m in me.materials]); keep = seen | own[[p.material_index for p in me.polygons]]; tree = BVHTree.FromObject(skins, bpy.context.evaluated_depsgraph_get())
    behind = np.array([tree.ray_cast(p.center + p.normal * 0.004, p.normal, 0.3)[0] is not None for p in me.polygons]); gone = np.nonzero(~keep | behind)[0]
    hollow = np.nonzero(middle & ~edge & keep & ~behind)[0]
    def f(bm): bm.faces.ensure_lookup_table(); dead, open_ = [bm.faces[i] for i in gone], [bm.faces[i] for i in hollow]; bmesh.ops.delete(bm, geom=dead, context='FACES'); bmesh.ops.poke(bm, faces=open_)
    edit(o, f); print(o.name, 'faces', count, 'without the buried', len(o.data.polygons))
