# The rooms behind the windows of homes, offices, schools and the rest: models them, and bakes each into pictures that src/facade/homes.js puts together again.
#   blender -b --factory-startup -P tools/blender/rooms.py -- [room ...] [--fast]     then: node tools/rooms.mjs
# A room is a box 4 m wide (7 m if it is marked @wide), 3 m high and 4.2 m deep (x to the right, y into the house, z up), seen from 5 m in front of the glass.
# Every picture has the same number of dots, so those of a wide room are wider than they are high. For each one, in work/rooms:
#   <room>-paint   its colours without any light
#   <room>-lamps   the light of one lamp in each of red, green and blue, as if everything were white: 0 the ceiling lamps, 1 the small lamps by the sofa, bed, desk or wall, 2 the screens or strips
#   <room>-depth   how far behind the glass each dot lies (red), and where the walls are painted (green)
# Light adds up, so the game can switch and colour the three lamps as it likes without working out any light.
import bpy, math, os, random, sys
import numpy as np

W, H, D, EYE = 4.0, 3.0, 4.2, 5.0
PX, PY, RANGE = 480, 360, 8.0
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'work', 'rooms')
TMP = os.path.join(OUT, f'tmp{os.getpid()}.exr')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
FAST = '--fast' in args
wanted = [a for a in args if not a.startswith('--')]
MATS, LIGHTS = {}, []


def lin(h):
    c = [(h >> s & 255) / 255 for s in (16, 8, 0)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (1,)


class Mat:
    """A paint whose colour can be baked by itself. tex: ('wood' | 'tiles' | 'check' | 'stripes' | 'cloth' | 'art', second colour, size, axes). lamp: the number of the lamp it glows with."""
    def __init__(self, name, color, rough=.6, metal=0, tex=None, wall=False, lamp=None, power=1.0):
        self.wall, self.lamp, self.power = wall, lamp, power
        m = self.m = bpy.data.materials.new(name)
        m.use_nodes = True
        t = self.t = m.node_tree
        t.nodes.clear()
        self.out, self.bsdf, self.flat = t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeBsdfPrincipled'), t.nodes.new('ShaderNodeEmission')
        self.bsdf.inputs['Roughness'].default_value, self.bsdf.inputs['Metallic'].default_value = rough, metal
        rgb = t.nodes.new('ShaderNodeRGB')
        rgb.outputs[0].default_value = lin(color)
        self.col = self.texture(rgb.outputs[0], *tex) if tex else rgb.outputs[0]
        t.links.new(self.col, self.bsdf.inputs['Base Color'])
        pos, sep, div = t.nodes.new('ShaderNodeNewGeometry'), t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeMath')
        div.operation, div.inputs[1].default_value = 'DIVIDE', D
        t.links.new(pos.outputs['Position'], sep.inputs[0])
        t.links.new(sep.outputs['Y'], div.inputs[0])
        self.deep = t.nodes.new('ShaderNodeCombineColor')
        t.links.new(div.outputs[0], self.deep.inputs[0])
        self.deep.inputs[1].default_value = 1 if wall else 0

    def texture(self, base, kind, second, size, axes='xy'):
        t = self.t
        two = t.nodes.new('ShaderNodeRGB')
        two.outputs[0].default_value = lin(second)
        pos, sep, com = t.nodes.new('ShaderNodeNewGeometry'), t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeCombineXYZ')
        t.links.new(pos.outputs['Position'], sep.inputs[0])
        for i, a in enumerate(axes):
            t.links.new(sep.outputs[a.upper()], com.inputs[i])
        mix = t.nodes.new('ShaderNodeMixRGB')
        t.links.new(base, mix.inputs[1])
        t.links.new(two.outputs[0], mix.inputs[2])
        if kind == 'tiles':
            n = t.nodes.new('ShaderNodeTexBrick')
            n.offset = .5 if size[1] < size[0] * .6 else 0
            n.inputs['Scale'].default_value = 1
            n.inputs['Mortar Size'].default_value = .006
            n.inputs['Brick Width'].default_value, n.inputs['Row Height'].default_value = size
            n.inputs['Color1'].default_value = n.inputs['Color2'].default_value = (0, 0, 0, 1)
            n.inputs['Mortar'].default_value = (1, 1, 1, 1)
            t.links.new(com.outputs[0], n.inputs['Vector'])
            t.links.new(n.outputs['Color'], mix.inputs[0])
        elif kind == 'check':
            n = t.nodes.new('ShaderNodeTexChecker')
            n.inputs['Scale'].default_value = 1 / size
            n.inputs['Color1'].default_value, n.inputs['Color2'].default_value = (0, 0, 0, 1), (1, 1, 1, 1)
            t.links.new(com.outputs[0], n.inputs['Vector'])
            t.links.new(n.outputs['Color'], mix.inputs[0])
        else:
            n = t.nodes.new('ShaderNodeTexWave' if kind in ('wood', 'stripes') else 'ShaderNodeTexNoise')
            n.inputs['Scale'].default_value = size
            if kind == 'wood':
                n.inputs['Distortion'].default_value, n.inputs['Detail'].default_value = 5, 3
            if kind == 'art':
                n.inputs['Detail'].default_value = 0
            t.links.new(com.outputs[0], n.inputs['Vector'])
            ramp = t.nodes.new('ShaderNodeValToRGB')
            a, b = {'wood': (.1, .9), 'stripes': (.46, .54), 'cloth': (.3, .7), 'art': (.47, .5)}[kind]
            ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = a, b
            t.links.new(n.outputs[0] if kind in ('wood', 'stripes') else n.outputs[0], ramp.inputs[0])
            t.links.new(ramp.outputs[0], mix.inputs[0])
        return mix.outputs[0]

    def show(self, what):
        t = self.t
        if what in ('paint', 'depth'):
            t.links.new(self.col if what == 'paint' else self.deep.outputs[0], self.flat.inputs['Color'])
            self.flat.inputs['Strength'].default_value = 1
        elif self.lamp == what:
            for q in list(self.flat.inputs['Color'].links):
                t.links.remove(q)
            self.flat.inputs['Color'].default_value, self.flat.inputs['Strength'].default_value = (1, 1, 1, 1), self.power
        glows = what in ('paint', 'depth') or self.lamp == what
        t.links.new((self.flat if glows else self.bsdf).outputs[0], self.out.inputs['Surface'])


def mat(name, *a, **k):
    if name not in MATS:
        MATS[name] = Mat(name, *a, **k)
    return MATS[name]


def give(o, m, smooth=False):
    o.data.materials.clear()
    o.data.materials.append(m.m)
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def box(x0, y0, z0, x1, y1, z1, m, bevel=.008, turn=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), rotation=(0, 0, turn))
    o = bpy.context.object
    o.scale = (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))
    bpy.ops.object.transform_apply(location=False, rotation=False)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments = min(bevel, .45 * min(o.dimensions)), 3 if bevel > .02 else 2
    return give(o, m, bevel > .02)


def cyl(x, y, z0, z1, r, m, r2=None, n=28):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=z1 - z0, location=(x, y, (z0 + z1) / 2))
    return give(bpy.context.object, m, True)


def rod(a, b, r, m):
    d = [q - p for p, q in zip(a, b)]
    n = math.sqrt(sum(v * v for v in d))
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=r, depth=n, location=[(p + q) / 2 for p, q in zip(a, b)], rotation=(0, math.acos(d[2] / n), math.atan2(d[1], d[0])))
    return give(bpy.context.object, m, True)


def ball(x, y, z, r, m, flat=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=r, location=(x, y, z))
    bpy.context.object.scale[2] = flat
    return give(bpy.context.object, m, True)


def soft(x, y, z, w, d, h, m, turn=0, tilt=0):
    """A cushion, mattress or quilt; z is its underside."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=(tilt, 0, turn))
    o = bpy.context.object
    o.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False)
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments = h * .42, 5
    return give(o, m, True)


def light(kind, at, power, lamp, size=.1, to=None, angle=1.2):
    q = bpy.data.lights.new('l', kind)
    q.energy = 0
    if kind == 'AREA':
        q.shape, q.size, q.size_y = 'RECTANGLE', size if not isinstance(size, tuple) else size[0], size if not isinstance(size, tuple) else size[1]
    else:
        q.shadow_soft_size = size
    if kind == 'SPOT':
        q.spot_size, q.spot_blend = angle, .7
    o = bpy.data.objects.new('l', q)
    o.location = at
    if to:
        from mathutils import Vector
        o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    bpy.context.collection.objects.link(o)
    LIGHTS.append((q, lamp, power))


# ---- paints that several rooms share
def white(): return mat('white', 0xece9e2, .5)
def black(): return mat('black', 0x1c1c1e, .4)
def steel(): return mat('steel', 0xb9bbbc, .3, 1)
def brass(): return mat('brass', 0xb48a45, .3, 1)
def oak(): return mat('oak', 0xb98f5f, .5, tex=('wood', 0x9b7147, 2.2, 'yxz'))
def pine(): return mat('pine', 0xd9b98a, .5, tex=('wood', 0xc49f6c, 2.6, 'xzy'))
def walnut(): return mat('walnut', 0x6b472d, .45, tex=('wood', 0x4d311f, 2.4, 'xzy'))
def leaf(): return mat('leaf', 0x3f6a34, .5, tex=('cloth', 0x27471f, 9, 'xyz'))
def clay(): return mat('clay', 0xb0643f, .8)


def shell(floor, wall=None, ceiling=None, back=None, side=None, rose=False, skirting=True):
    """The box itself. back, side: tiles or paper instead of the paint that the game may change. rose: a cornice, and where along the ceiling its plaster roses are."""
    w = wall or mat('wall', 0xdedad0, .9, wall=True)
    box(-W / 2, 0, -.1, W / 2, D, 0, floor, 0)
    box(-W / 2, 0, H, W / 2, D, H + .1, ceiling or mat('ceiling', 0xf0eee8, .95), 0)
    box(-W / 2, D, 0, W / 2, D + .1, H, back or w, 0)
    box(-W / 2 - .1, 0, 0, -W / 2, D, H, side or w, 0)
    box(W / 2, 0, 0, W / 2 + .1, D, H, side or w, 0)
    if skirting:
        for q in ((-W / 2, D - .015, 0, W / 2, D, .09), (-W / 2, 0, 0, -W / 2 + .015, D, .09), (W / 2 - .015, 0, 0, W / 2, D, .09)):
            box(*q, white(), 0)
    if rose:  # the plaster cornice of an old flat
        for q in ((-W / 2, D - .09, H - .1, W / 2, D, H), (-W / 2, -.2, H - .1, -W / 2 + .09, D, H), (W / 2 - .09, -.2, H - .1, W / 2, D, H)):
            box(*q, mat('ceiling', 0xf0eee8, .95), .03)
        for x in (0,) if rose is True else rose:
            cyl(x, 2.1, H - .035, H, .34, mat('ceiling', 0xf0eee8, .95))


def door(x, m, wide=.82):
    box(x - wide / 2 - .07, D - .03, 0, x + wide / 2 + .07, D, 2.14, white())
    box(x - wide / 2, D - .05, 0, x + wide / 2, D - .02, 2.06, m)
    for z in (.25, 1.12):
        box(x - wide / 2 + .12, D - .06, z, x + wide / 2 - .12, D - .045, z + (.72 if z < 1 else .8), m, .02)
    ball(x + wide / 2 - .09, D - .1, 1.02, .028, brass())


def picture(x, z, w, h, a, b, wall='back', at=0, frame=None):
    f, art = frame or black(), mat(f'art{a}{b}', a, .8, tex=('art', b, 2.1 + (a % 7) * .3, 'xzy' if wall == 'back' else 'yzx'))
    if wall == 'back':
        box(x - w / 2, D - .03, z, x + w / 2, D, z + h, f)
        box(x - w / 2 + .025, D - .036, z + .025, x + w / 2 - .025, D - .028, z + h - .025, art, 0)
    else:
        s = -1 if wall == 'left' else 1
        box(s * W / 2, at - w / 2, z, s * (W / 2 - .03), at + w / 2, z + h, f)
        box(s * (W / 2 - .036), at - w / 2 + .025, z + .025, s * (W / 2 - .028), at + w / 2 - .025, z + h - .025, art, 0)


def books(x0, x1, y0, z, tall, seed, deep=.2, gap=.12, along='x'):
    """A row of books; along 'y' it stands on a side wall, and x0, x1 are measured into the room."""
    r, x = random.Random(seed), x0
    hues = (0x8c3b2a, 0x2f4a63, 0xd8cdb6, 0x3c5a45, 0xc99a3f, 0x24262b, 0xa8553a, 0x6f7f8c, 0xe6e0d2, 0x5b3a55, 0xb8c0b4, 0x1f3550)
    while x < x1 - .02:
        w = r.uniform(.016, .045)
        if r.random() < gap:
            x += r.uniform(.04, .2)
            continue
        c, h, d = r.choice(hues), tall * r.uniform(.68, .97), deep * r.uniform(.7, 1)
        b = mat(f'book{c}', c, .7)
        if along == 'x':
            box(x, y0 - d, z, min(x + w, x1), y0, z + h, b, 0)
        else:
            s = 1 if y0 < 0 else -1
            box(y0, x, z, y0 + s * d, min(x + w, x1), z + h, b, 0)
        x += w + .002


def plant(x, y, z, tall, seed=1, pot=None, wide=1.0):
    r = random.Random(seed)
    cyl(x, y, z, z + tall * .22, tall * .12 * wide, pot or clay(), tall * .15 * wide)
    for _ in range(26):
        a, up, out = r.uniform(0, 6.28), r.uniform(.35, 1), r.uniform(.1, .34) * wide
        p = (x + math.cos(a) * out * tall, y + math.sin(a) * out * tall, z + up * tall)
        rod((x, y, z + tall * .2), p, .004, leaf())
        o = ball(*p, tall * .1, leaf(), .16)
        o.rotation_euler, o.scale = (r.uniform(-.9, .9), r.uniform(-.9, .9), a), (1.25, .62, .16)


def shelves(x0, x1, z0, z1, cols, rows, m, seed, deep=.32, y1=D, fill=.75):
    """An open rack of square compartments, with books, boxes and odd things in them."""
    r, t = random.Random(seed), .035
    for i in range(cols + 1):
        x = x0 + (x1 - x0 - t) * i / cols
        box(x, y1 - deep, z0, x + t, y1 - .005, z1, m, .003)
    for j in range(rows + 1):
        z = z0 + (z1 - z0 - t) * j / rows
        box(x0, y1 - deep, z, x1, y1 - .005, z + t, m, .003)
    cw, ch = (x1 - x0 - t) / cols, (z1 - z0 - t) / rows
    for i in range(cols):
        for j in range(rows):
            x, z, k = x0 + cw * i + t, z0 + ch * j + t, r.random()
            if k < fill * .7:
                books(x, x + cw * r.uniform(.5, 1) - t, y1 - .02, z, ch - t - .03, seed * 100 + i * 10 + j)
            elif k < fill * .9:
                c = r.choice((0xc9b48c, 0x5d6b62, 0xd7d2c6, 0xa65b3c))
                box(x + .015, y1 - deep + .02, z, x + cw - t - .015, y1 - .02, z + ch - t - .05, mat(f'crate{c}', c, .85, tex=('stripes', c - 0x101010, 18, 'zxy')))
            elif k < fill:
                cyl(x + cw * .45, y1 - .16, z, z + ch * .5, ch * .16, mat('vase', 0x4f7480, .35), ch * .08)


# ---- lamps
def globe(x, y, z, r, lamp=0, power=9, rice=True):
    rod((x, y, z + r * .95), (x, y, H), .004, black())
    ball(x, y, z, r, mat(f'paper{lamp}', 0xf4efe2, .9, lamp=lamp, power=3.2 if rice else 7), .92 if rice else 1)
    light('POINT', (x, y, z), power * 10, lamp, r * 1.02)


def dome(x, y, z, r, m, lamp=0, power=9):
    """A metal shade: the light falls down in a cone, and the ceiling stays dim."""
    rod((x, y, z + r * .7), (x, y, H), .005, black())
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r, location=(x, y, z))
    o = bpy.context.object
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.bisect(plane_co=(x, y, z), plane_no=(0, 0, 1), clear_inner=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    o.scale[2] = .8
    o.modifiers.new('s', 'SOLIDIFY').thickness = .008
    give(o, m, True)
    ball(x, y, z + r * .22, r * .3, mat(f'bulb{lamp}', 0xffffff, lamp=lamp, power=22))
    light('SPOT', (x, y, z + r * .3), power * 26, lamp, .05, (x, y, 0), 2.5)


def disc(x, y, r, lamp=0, power=9):
    cyl(x, y, H - .075, H - .002, r, mat(f'disc{lamp}', 0xf6f4ee, lamp=lamp, power=6))
    light('AREA', (x, y, H - .09), power * 7, lamp, r * 1.7, (x, y, 0))


def rail(x0, x1, y, lamp=0, power=9, n=4):
    box(x0, y - .018, H - .05, x1, y + .018, H - .02, black())
    for i in range(n):
        x = x0 + (x1 - x0) * (i + .5) / n
        to = (x + (-.7 if i % 2 else .5), D if i % 3 else y + .6, .9 if i % 3 else 0)
        rod((x, y, H - .05), (x + (to[0] - x) * .05, y + .06, H - .19), .04, black())
        ball(x + (to[0] - x) * .055, y + .07, H - .2, .03, mat(f'spot{lamp}', 0xffffff, lamp=lamp, power=40))
        light('SPOT', (x + (to[0] - x) * .06, y + .09, H - .23), power * 9, lamp, .02, to, 1.15)


def tube(x0, x1, y, lamp=0, power=9):
    box(x0 - .04, y - .05, H - .06, x1 + .04, y + .05, H - .01, white())
    o = rod((x0, y, H - .085), (x1, y, H - .085), .018, mat(f'tube{lamp}', 0xffffff, lamp=lamp, power=26))
    light('AREA', ((x0 + x1) / 2, y, H - .11), power * 7, lamp, (x1 - x0, .06), ((x0 + x1) / 2, y, 0))
    return o


def shade(x, y, z, r, tall, lamp=1, power=5):
    """A cloth shade, open above and below: a bright patch on the ceiling and a pool under it."""
    bpy.ops.mesh.primitive_cone_add(vertices=36, radius1=r, radius2=r * .78, depth=tall, end_fill_type='NOTHING', location=(x, y, z + tall / 2))
    give(bpy.context.object, mat(f'shade{lamp}', 0xefe2c6, .9, lamp=lamp, power=2.6), True)
    light('SPOT', (x, y, z + tall * .5), power * 14, lamp, .04, (x, y, 9), 2.0)
    light('SPOT', (x, y, z + tall * .5), power * 14, lamp, .04, (x, y, -9), 2.2)
    light('POINT', (x, y, z + tall * .5), power * 2.2, lamp, r * 1.05)


def floorlamp(x, y, tall=1.6, lamp=1, power=5):
    cyl(x, y, 0, .03, .14, black())
    rod((x, y, 0), (x, y, tall), .011, black())
    shade(x, y, tall - .12, .2, .27, lamp, power)


def tablelamp(x, y, z, lamp=1, power=3, m=None):
    cyl(x, y, z, z + .2, .055, m or mat('glaze', 0x5f7f86, .25), .03)
    shade(x, y, z + .2, .12, .17, lamp, power)


def strip(a, b, lamp=2, power=4, to=None):
    rod(a, b, .008, mat(f'strip{lamp}', 0xffffff, lamp=lamp, power=20))
    m = [(p + q) / 2 for p, q in zip(a, b)]
    n = math.dist(a, b)
    light('AREA', m, power * 5, lamp, (n, .03) if abs(a[0] - b[0]) > .1 else (.03, n), to or (m[0], m[1], -9))


def screen(at, w, h, side='left', z=.95, lamp=2, power=5):
    """A television on a side wall: side 'left' looks to the right."""
    s = -1 if side == 'left' else 1
    x = s * (W / 2 - .07)
    box(s * (W / 2 - .02), at - w / 2, z, x, at + w / 2, z + h, black(), .006)
    box(x - s * .004, at - w / 2 + .012, z + .014, x, at + w / 2 - .012, z + h - .012, mat(f'screen{lamp}', 0x9fb2c8, .3, lamp=lamp, power=5, tex=('cloth', 0x31465f, 3, 'yzx')), 0)
    light('AREA', (x - s * .03, at, z + h / 2), power * 5, lamp, (w, h), (0, at, z + h / 2 - .1))


# ---- furniture, in plain shapes of its own
def sofa(x, y, w, m, turn=0, seats=2, cushions=(), legs=None):
    """Turned to -y, towards the window, when turn is 0; with turn +-pi/2 it stands along a side wall."""
    c, s = math.cos(turn), math.sin(turn)
    P = lambda u, v: (x + u * c - v * s, y + u * s + v * c)
    def slab(u0, v0, z0, u1, v1, z1, b):
        p = P((u0 + u1) / 2, (v0 + v1) / 2)
        soft(p[0], p[1], z0, u1 - u0, v1 - v0, z1 - z0, b, turn)
    slab(-w / 2, -.42, .12, w / 2, .42, .3, m)
    slab(-w / 2, .2, .2, w / 2, .44, .8, m)
    for q in (-1, 1):
        slab(q * w / 2 - .09, -.42, .14, q * w / 2 + .09, .42, .6, m)
    for i in range(seats):
        u = (w - .2) / seats
        slab(-w / 2 + .1 + u * i + .005, -.44, .29, -w / 2 + .1 + u * (i + 1) - .005, .22, .45, m)
        slab(-w / 2 + .12 + u * i, .08, .44, -w / 2 + .08 + u * (i + 1), .26, .82, m)
    for i, (u, hue) in enumerate(cushions):
        p = P(u, -.02)
        soft(p[0], p[1], .46, .42, .13, .4, mat(f'cushion{hue}', hue, .95, tex=('cloth', hue ^ 0x0a0a0a, 30, 'xyz')), turn + (.25 if i % 2 else -.2), -.25 * c)
    for u in (-w / 2 + .1, w / 2 - .1):
        for v in (-.34, .34):
            p = P(u, v)
            cyl(p[0], p[1], 0, .13, .018, legs or oak(), .024)


def chair(x, y, m, turn=0, legs=None):
    c, s = math.cos(turn), math.sin(turn)
    P = lambda u, v, z: (x + u * c - v * s, y + u * s + v * c, z)
    for u in (-.18, .18):
        rod(P(u, -.18, 0), P(u * .9, -.16, .44), .013, legs or m)
        rod(P(u * 1.05, .2, 0), P(u, .17, .84), .013, legs or m)
    p = P(0, 0, 0)
    box(p[0] - .21, p[1] - .2, .43, p[0] + .21, p[1] + .2, .465, m, .02, turn)
    p = P(0, .185, 0)
    box(p[0] - .2, p[1] - .012, .62, p[0] + .2, p[1] + .012, .84, m, .012, turn)


def table(x, y, w, d, h, m, legs=None, t=.035):
    box(x - w / 2, y - d / 2, h - t, x + w / 2, y + d / 2, h, m)
    for a in (-1, 1):
        for b in (-1, 1):
            rod((x + a * (w / 2 - .06), y + b * (d / 2 - .06), h - t), (x + a * (w / 2 - .04), y + b * (d / 2 - .04), 0), .018, legs or m)


def bed(x, y, w, sheet, quilt, frame, head='back', tall=.95):
    """head 'back': the headboard stands against the back wall; 'left' or 'right': against that side."""
    if head == 'back':
        box(x - w / 2 - .04, y, .12, x + w / 2 + .04, D - .06, .32, frame, .02)
        box(x - w / 2 - .06, D - .1, 0, x + w / 2 + .06, D - .03, tall, frame, .02)
        soft(x, (y + D - .1) / 2, .3, w, D - .14 - y, .22, sheet)
        soft(x, y + .72, .36, w + .16, 1.42, .22, quilt)
        for q in (-w / 4, w / 4):
            soft(x + q, D - .4, .5, w * .43, .42, .15, sheet, 0, .35)
    else:
        s = -1 if head == 'left' else 1
        a, b = s * (W / 2 - .06), s * (W / 2 - 2.06)
        box(min(a, b), y - w / 2 - .04, .12, max(a, b), y + w / 2 + .04, .32, frame, .02)
        box(s * (W / 2 - .02), y - w / 2 - .06, 0, s * (W / 2 - .09), y + w / 2 + .06, tall, frame, .02)
        soft((a + b) / 2, y, .3, 1.96, w, .22, sheet)
        soft(b + s * .7, y, .36, 1.42, w + .16, .22, quilt)
        for q in (-w / 4, w / 4):
            soft(a - s * .32, y + q, .5, .42, w * .43, .15, sheet, 0, 0)


def wardrobe(x0, x1, tall, m, knob=None, deep=.58, doors=2):
    box(x0, D - deep, 0, x1, D - .01, tall, m)
    for i in range(doors):
        w = (x1 - x0) / doors
        box(x0 + w * i + .006, D - deep - .02, .07, x0 + w * (i + 1) - .006, D - deep, tall - .02, m, .006)
        x = x0 + w * (i + (.92 if i % 2 == 0 else .08))
        rod((x, D - deep - .04, tall * .46), (x, D - deep - .04, tall * .6), .008, knob or steel())


def rug(x, y, w, d, a, b, kind='stripes', size=3.2):
    box(x - w / 2, y - d / 2, 0, x + w / 2, y + d / 2, .014, mat(f'rug{a}{b}', a, 1, tex=(kind, b, size, 'yxz')), .005)


def units(x0, x1, top, front, m_top, high=True, tiles=None, hob=None, sink=None, oven=False, y=D, gap=None):
    """Kitchen units along the back wall: cupboards below and above, a worktop, a hob, a sink."""
    n = round((x1 - x0) / .6)
    w = (x1 - x0) / n
    box(x0, y - .58, .1, x1, y - .01, top - .04, front)
    box(x0, y - .54, 0, x1, y - .1, .1, black(), 0)
    box(x0 - .01, y - .62, top - .04, x1 + .01, y - .005, top, m_top)
    for i in range(n):
        a, b = x0 + w * i + .004, x0 + w * (i + 1) - .004
        if oven and i == round((hob - x0) / w - .5):
            box(a, y - .605, .16, b, y - .58, top - .07, mat('ovenglass', 0x17181b, .15))
            rod((a + .06, y - .635, top - .17), (b - .06, y - .635, top - .17), .009, steel())
        else:
            box(a, y - .6, .12, b, y - .58, top - .3, front, .004)
            box(a, y - .6, top - .292, b, y - .58, top - .06, front, .004)
            rod((a + w * .3, y - .615, top - .1), (b - w * .3, y - .615, top - .1), .006, steel())
    if tiles:
        box(x0, y - .012, top, x1, y - .002, 1.48, tiles, 0)
    if high:
        for i in range(n):
            a, b = x0 + w * i + .004, x0 + w * (i + 1) - .004
            if gap is not None and abs((a + b) / 2 - gap) < w * .6:
                continue
            box(a, y - .34, 1.48, b, y - .005, 2.2, front, .004)
            rod((b - .05, y - .355, 1.54), (b - .05, y - .355, 1.7), .006, steel())
    if hob is not None:
        box(hob - .28, y - .55, top, hob + .28, y - .08, top + .008, mat('hob', 0x111214, .1))
        cyl(hob - .11, y - .4, top + .01, top + .15, .1, steel())
        cyl(hob + .13, y - .22, top + .01, top + .08, .12, mat('pan', 0xa8402c, .4))
        box(hob - .29, y - .46, 1.62, hob + .29, y - .005, 1.7, steel())
        box(hob - .11, y - .26, 1.7, hob + .11, y - .005, 2.55, steel())
    if sink is not None:
        box(sink - .26, y - .5, top - .001, sink + .26, y - .14, top + .004, steel())
        rod((sink, y - .09, top), (sink, y - .09, top + .26), .012, steel())
        rod((sink, y - .09, top + .26), (sink, y - .27, top + .24), .011, steel())


def fridge(x, m, tall=1.86, y=D):
    box(x - .3, y - .64, .02, x + .3, y - .01, tall, m, .02)
    box(x - .3, y - .645, tall * .36, x + .3, y - .636, tall * .36 + .008, black(), 0)
    for a, b in ((.4, .62), (.2, .33)):
        rod((x - .25, y - .67, tall * a), (x - .25, y - .67, tall * b), .009, steel())


def basin(x, m, top=.84, w=.9):
    box(x - w / 2, D - .46, .3, x + w / 2, D - .01, top - .08, m)
    box(x - w / 2 - .01, D - .48, top - .08, x + w / 2 + .01, D - .005, top, mat('china', 0xf3f3f0, .15), .015)
    rod((x, D - .08, top), (x, D - .08, top + .16), .013, steel())
    rod((x, D - .08, top + .16), (x, D - .22, top + .14), .011, steel())
    cyl(x + w * .35, D - .16, top, top + .13, .03, mat('glaze', 0x5f7f86, .25))


def toilet(x, y=D):
    c = mat('china', 0xf3f3f0, .15)
    box(x - .19, y - .18, .38, x + .19, y - .01, .8, c, .03)
    cyl(x, y - .42, 0, .36, .13, c, .19)
    cyl(x, y - .44, .36, .41, .21, c)


ROOMS = {}
def room(f, width=4.0):
    ROOMS[f.__name__] = f, width
    return f


def wide(f):
    return room(f, 7.0)


@room
def living1():  # a rented flat of today: grey sofa along the wall, white cubes full of things, a paper globe
    shell(oak())
    door(1.45, white())
    shelves(-1.92, .55, 0, 1.52, 5, 3, white(), 4)
    plant(-1.6, D - .18, 1.52, .5, 3)
    cyl(-.75, D - .16, 1.52, 1.82, .07, mat('vase', 0x4f7480, .35), .03)
    picture(.1, 1.72, .5, .7, 0xe8dcc4, 0xc2563a)
    picture(-.62, 1.86, .34, .46, 0x2c4a5c, 0xe7d9b9)
    sofa(1.5, 2.15, 1.9, mat('grey', 0x7d8184, .95, tex=('cloth', 0x6c7073, 40, 'xyz')), -math.pi / 2, 2, ((-.55, 0xd9a441), (.5, 0x35566b)))
    rug(.25, 2.1, 1.9, 2.1, 0xd9d2c2, 0x4a5a62)
    table(.2, 2.05, .62, 1.0, .4, white())
    cyl(.12, 2.25, .4, .43, .1, mat('pan', 0xa8402c, .4))
    box(.1, 1.72, .4, .32, 1.95, .43, mat('book2', 0x2f4a63, .7), 0)
    box(-1.98, 1.2, 0, -1.6, 2.9, .42, white())
    screen(2.05, 1.2, .68, 'left', .56)
    picture(0, 1.45, .7, .5, 0xb9c7bd, 0x2d4437, 'right', 2.1)
    globe(.1, 2.1, 2.2, .3)
    floorlamp(1.66, 3.55, 1.62)


@room
def kitchen1():  # white units, metro tiles, a ceiling disc and a strip under the cupboards
    shell(mat('floor_k1', 0xb7b2a6, .4, tex=('tiles', 0x8f8a7f, (.4, .4), 'xy')))
    units(-1.9, 1.1, .9, white(), pine(), tiles=mat('metro', 0xf1f1ec, .15, tex=('tiles', 0xb4b2aa, (.2, .1), 'xzy')), hob=-.1, sink=-1.3, oven=True, gap=-.1)
    fridge(1.52, mat('fridge', 0xd4d7d8, .35))
    table(.55, 1.75, 1.3, .8, .75, pine(), white())
    chair(.1, 1.2, mat('chairred', 0xb4472f, .5), math.pi)
    chair(.95, 1.2, mat('chairred', 0xb4472f, .5), math.pi)
    chair(.55, 2.4, white())
    cyl(.55, 1.75, .75, .83, .16, mat('bowl', 0x3f6f78, .3), .2)
    for i, h in enumerate((0xd6902f, 0xc2452d, 0x88a03c)):
        ball(.48 + i * .08, 1.72 + (i % 2) * .08, .86, .045, mat(f'fruit{h}', h, .5))
    for i in range(4):
        cyl(.55 + i * .13, D - .2, .9, 1.02 + (i % 2) * .05, .045, mat(f'jar{i}', (0xd8cdb6, 0xa8553a, 0x6f7f8c, 0xd9a441)[i], .4))
    box(-.75, D - .2, .9, -.5, D - .06, 1.2, mat('kettle', 0x2b2d30, .3), .03)
    picture(0, 1.5, .5, .7, 0xf0e2bf, 0x8c3b2a, 'left', 1.7)
    box(-1.98, .9, 1.55, -1.75, 2.4, 1.585, pine())
    books(1.0, 1.9, -1.98, 1.585, .24, 9, .18, .15, 'y')
    plant(-1.86, 2.2, 1.585, .34, 5)
    disc(-.1, 2.1, .26)
    dome(.55, 1.75, 1.72, .19, mat('shadeblack', 0x222326, .4), 1, 3.4)
    strip((-1.85, D - .3, 1.472), (-.45, D - .3, 1.472))


@room
def bedroom1():  # a double bed against the back wall, bedside lamps, a strip behind the headboard
    shell(oak())
    bed(-.35, 2.05, 1.5, white(), mat('quilt', 0x8fa3a8, .95, tex=('cloth', 0x7b9096, 5, 'xyz')), pine())
    soft(-.35, 2.5, .56, 1.7, .42, .06, mat('throw', 0xc27a4a, .95, tex=('stripes', 0xdcb48c, 9, 'yxz')))
    for x in (-1.45, .75):
        box(x - .2, D - .42, 0, x + .2, D - .03, .5, pine())
        box(x - .185, D - .435, .28, x + .185, D - .42, .46, white(), .004)
    tablelamp(-1.45, D - .2, .5)
    tablelamp(.75, D - .2, .5, power=2)
    box(.62, D - .3, .5, .72, D - .12, .56, mat('book2', 0x2f4a63, .7), 0)
    wardrobe(1.12, 1.98, 2.3, white(), deep=.6)
    picture(-.62, 1.5, .46, .62, 0xe9e1d0, 0x5f7f6b, frame=pine())
    picture(-.06, 1.5, .46, .62, 0xe9e1d0, 0xb4663c, frame=pine())
    rug(-.3, 1.45, 2.3, 1.3, 0xe2dccd, 0xa9a292, 'cloth', 14)
    box(-1.98, .7, .72, -1.62, 1.75, .76, pine())
    chair(-1.35, 1.2, white(), math.pi / 2)
    picture(0, 1.1, .6, .85, 0xc7d4da, 0xf3f1ea, 'left', 1.22, brass())
    plant(1.65, .95, 0, 1.05, 7, mat('pot', 0xded8cb, .8))
    globe(-.2, 2.0, 2.3, .24, power=7)
    strip((-1.05, D - .06, .97), (.35, D - .06, .97), to=(-.35, D, 9), power=3)


@room
def bathroom1():  # white and sea-green tiles, a glass shower, a lit mirror
    t = mat('bathtile', 0xe9ece8, .15, tex=('tiles', 0xb9c0bb, (.2, .2), 'xzy'))
    shell(mat('floor_b1', 0x6e8a86, .3, tex=('check', 0xd9ddd6, .2)), back=t, side=mat('bathside', 0x7fa8a0, .15, tex=('tiles', 0xc5d6d0, (.15, .15), 'yzx')), skirting=False)
    basin(.1, walnut(), w=1.0)
    toilet(1.25)
    box(-1.98, D - 1.0, 0, -.72, D - .01, .06, mat('china', 0xf3f3f0, .15), .02)
    for z0, z1 in ((.06, 2.05),):
        for a, b in (((-.72, D - 1.0), (-.72, D - .02)), ((-1.98, D - 1.0), (-.72, D - 1.0))):
            rod((*a, z1), (*b, z1), .012, steel())
    rod((-.72, D - 1.0, .06), (-.72, D - 1.0, 2.05), .012, steel())
    rod((-1.35, D - .06, 1.0), (-1.35, D - .06, 2.15), .011, steel())
    rod((-1.35, D - .06, 2.15), (-1.35, D - .35, 2.15), .011, steel())
    cyl(-1.35, D - .35, 2.1, 2.13, .11, steel())
    box(-.38, D - .03, 1.12, .58, D - .008, 1.85, mat('mirror', 0xa9b6b9, .05), .004)
    for i, h in enumerate((0xd98f6c, 0xf0ece2)):
        box(1.96, 2.2 + i * .5, .8, 1.985, 2.6 + i * .5, 1.5, mat(f'towel{h}', h, 1, tex=('cloth', h - 0x0c0c0c, 60, 'xyz')), .01)
    rod((1.94, 2.1, 1.5), (1.94, 3.2, 1.5), .01, steel())
    cyl(1.5, 1.5, 0, .55, .2, mat('basket', 0xb8925f, .9, tex=('stripes', 0x97744a, 22, 'zxy')), .23)
    plant(.95, D - .2, 1.5, .3, 8)
    box(.8, D - .22, 1.46, 1.75, D - .01, 1.5, walnut())
    disc(.1, 2.0, .2, power=8)
    strip((-.36, D - .08, 1.9), (.56, D - .08, 1.9), 1, 4, (.1, 2.6, 1.0))
    strip((-.36, D - .05, 1.08), (.56, D - .05, 1.08), 2, 2)


@room
def study1():  # a desk under a wall of books, a screen that is still on
    shell(mat('parquet', 0x9a6f45, .45, tex=('tiles', 0x6e4b2c, (.5, .09), 'yxz')))
    shelves(-1.95, .15, 0, 2.52, 4, 6, walnut(), 21, fill=.95)
    box(.45, D - .75, .72, 1.95, D - .02, .755, pine())
    for x in (.5, 1.9):
        box(x - .02, D - .72, 0, x + .02, D - .06, .72, black())
    box(.85, D - .2, .92, 1.5, D - .165, 1.32, black())
    box(.862, D - .204, .932, 1.488, D - .2, 1.308, mat('screen2', 0x9fb2c8, .3, lamp=2, power=5, tex=('cloth', 0x31465f, 4, 'xzy')), 0)
    light('AREA', (1.175, D - .24, 1.12), 14, 2, (.62, .37), (1.175, 1.5, .9))
    cyl(1.175, D - .16, .755, .93, .03, black())
    box(.95, D - .52, .755, 1.38, D - .38, .775, white())
    rod((1.8, D - .2, .755), (1.8, D - .28, 1.2), .009, black())
    rod((1.8, D - .28, 1.2), (1.58, D - .4, 1.32), .009, black())
    cyl(1.56, D - .41, 1.22, 1.33, .085, mat('desklamp', 0xc9a02c, .4), .03)
    ball(1.56, D - .41, 1.225, .035, mat('bulb1', 0xffffff, lamp=1, power=22))
    light('SPOT', (1.56, D - .41, 1.21), 60, 1, .03, (1.45, D - .45, .7), 2.3)
    chair(1.15, D - 1.15, black(), math.pi, steel())
    picture(.75, 1.62, .4, .56, 0xe6e0d2, 0x24262b)
    picture(1.25, 1.6, .5, .66, 0xd9a441, 0x2f4a63)
    picture(1.72, 1.7, .3, .4, 0x8c3b2a, 0xe6e0d2)
    soft(-1.1, 1.55, .2, .8, .8, .24, mat('armchair', 0x3d5f4c, .95), .5)
    soft(-1.36, 1.86, .3, .82, .2, .66, mat('armchair', 0x3d5f4c, .95), .5)
    rug(-.2, 1.9, 2.2, 1.6, 0x8a3a2c, 0xd2b48a, 'art', 5)
    plant(1.65, 1.2, 0, 1.2, 12, mat('pot', 0xded8cb, .8))
    picture(0, 1.3, .8, .6, 0xcfd8d2, 0x3c5a45, 'right', 2.0)
    disc(.1, 2.1, .24)


@room
def living2():  # an old Eixample flat: patterned tiles, a cornice, a dome lamp over the dining table
    shell(mat('hydraulic', 0xc9a27c, .45, tex=('check', 0x7d4a3a, .2)), rose=True)
    door(-1.42, mat('olddoor', 0xcfc6b2, .5), .8)
    box(-.75, D - .46, 0, .75, D - .03, .86, walnut())
    for i in range(3):
        box(-.74 + i * .497, D - .475, .1, -.26 + i * .497, D - .46, .8, walnut(), .006)
        ball(-.5 + i * .497, D - .485, .55, .018, brass())
    tablelamp(-.5, D - .24, .86, power=4)
    plant(.5, D - .24, .86, .44, 31, mat('glaze', 0x5f7f86, .25))
    picture(0, 1.42, .95, .66, 0xd7c08c, 0x54705f, frame=brass())
    books(-.2, .25, D - .1, .86, .23, 71)
    table(.1, 2.0, 1.55, .9, .75, walnut())
    for x in (-.35, .5):
        chair(x, 1.36, walnut(), math.pi)
        chair(x, 2.64, walnut())
    chair(1.12, 2.0, walnut(), -math.pi / 2)
    cyl(.1, 2.0, .75, .79, .19, mat('plate', 0xe9e4d6, .3), .22)
    for i, h in enumerate((0xd6902f, 0xd6902f, 0x88a03c, 0xc2452d)):
        ball(.04 + (i % 2) * .11, 1.95 + (i // 2) * .1, .84, .05, mat(f'fruit{h}', h, .5))
    cyl(.55, 2.1, .75, 1.02, .036, mat('bottle', 0x2f4a33, .15), .03)
    box(1.62, 2.5, 0, 1.97, 3.7, 2.05, walnut())
    for z in (.72, 1.12, 1.52):
        books(2.55, 3.65, 1.66, z, .3, int(z * 100), .04, .1, 'y')
    box(-1.98, 1.3, 0, -1.62, 2.5, .5, walnut())
    screen(1.9, 1.05, .6, 'left', .62)
    dome(.1, 2.0, 1.72, .27, mat('shadegreen', 0x2f5a47, .35), 0, 9)


@room
def living3():  # a wall of books, a green sofa under it, a brass ball lamp
    dark = mat('racks', 0xe6e2d8, .5)
    shell(mat('parquet', 0x9a6f45, .45, tex=('tiles', 0x6e4b2c, (.5, .09), 'yxz')))
    shelves(-1.96, 1.96, .84, 2.74, 8, 5, dark, 55, .3, fill=1)
    box(-1.96, D - .34, 0, 1.96, D - .01, .84, dark)
    sofa(-.35, 2.95, 2.1, mat('moss', 0x47634a, .95, tex=('cloth', 0x3c5640, 40, 'xyz')), 0, 3, ((-.7, 0xc9a13f), (-.25, 0xb5563c), (.72, 0xe2d8c3)), walnut())
    rug(-.2, 1.75, 2.7, 1.9, 0x7e2f2a, 0xd8c39c, 'art', 4)
    cyl(-.35, 1.95, .36, .4, .42, walnut())
    for a in (0, 2.1, 4.2):
        rod((-.35 + .3 * math.cos(a), 1.95 + .3 * math.sin(a), 0), (-.35 + .24 * math.cos(a), 1.95 + .24 * math.sin(a), .36), .016, walnut())
    box(-.5, 1.86, .4, -.24, 2.06, .44, mat('book3', 0xc99a3f, .7), .003, .3)
    soft(1.42, 2.2, .24, .72, .72, .22, mat('rust', 0xa9583a, .95), .6)
    soft(1.6, 2.42, .34, .74, .2, .62, mat('rust', 0xa9583a, .95), .6)
    floorlamp(1.72, 3.2, 1.66)
    box(-1.98, 1.1, 0, -1.6, 2.3, .46, walnut())
    screen(1.7, 1.1, .62, 'left', .58)
    plant(-1.62, .75, 0, 1.25, 41, mat('pot', 0xded8cb, .8))
    globe(-.1, 2.2, 2.3, .17, power=9, rice=False)


@room
def living4():  # a small shared flat: a worn sofa, crates, fairy lights and posters
    shell(mat('greyfloor', 0xa9a59b, .5, tex=('tiles', 0x8c887f, (.33, .33), 'xy')))
    door(1.5, white(), .78)
    sofa(-.45, 3.55, 1.9, mat('sand', 0xb7a27e, .95, tex=('cloth', 0xa48f6b, 30, 'xyz')), 0, 2, ((-.6, 0x3d6f86), (.55, 0xc9603f)))
    for i, (x, z, w, h, a, b) in enumerate(((-1.35, 1.35, .5, .7, 0xe6b83c, 0x24262b), (-.72, 1.42, .42, .6, 0xe9e1d0, 0xb23b34), (-.2, 1.28, .56, .78, 0x2f6f73, 0xf0dfc0), (.42, 1.45, .4, .54, 0xd98a9c, 0x3a3550))):
        picture(x, z, w, h, a, b)
    n = 26
    for i in range(n):
        x = -1.9 + 2.75 * i / (n - 1)
        ball(x, D - .05, 2.42 - .13 * math.sin(math.pi * ((i * 3 / (n - 1)) % 1)), .017, mat('fairy', 0xffffff, lamp=1, power=60))
    light('AREA', (-.5, D - .12, 2.32), 30, 1, (2.7, .1), (-.5, D - .4, 0))
    table(-.35, 2.35, .95, .55, .38, pine())
    for i, h in enumerate((0x4f7480, 0xc2452d, 0xe8dcc4)):
        cyl(-.6 + i * .2, 2.3 + (i % 2) * .12, .38, .47, .036, mat(f'mug{h}', h, .4))
    rug(-.35, 2.2, 2.3, 1.7, 0x31556b, 0xe3d6b8, 'stripes', 1.6)
    for j in range(3):
        for i in range(2):
            box(1.62, 1.5 + i * .5, j * .36, 1.97, 1.96 + i * .5, j * .36 + .34, pine(), .004)
            books(1.54 + i * .5, 1.9 + i * .5, 1.6, j * .36 + .05, .24, 81 + i + j * 2, .03, .1, 'y')
    plant(1.78, 1.75, 1.08, .5, 51)
    box(-1.98, 1.4, 0, -1.6, 2.5, .4, white())
    screen(1.95, .95, .56, 'left', .52)
    box(.75, 3.75, 0, .95, 4.05, .92, mat('amp', 0x2a2a2c, .7))
    disc(0, 2.1, .2)


@room
def kitchen2():  # wooden fronts, green tiles, a rail of spots, an island with stools
    shell(mat('terracotta', 0xb4714c, .5, tex=('tiles', 0x8a5236, (.3, .3), 'xy')))
    units(-1.9, 1.9, .92, oak(), mat('stone', 0xd9d6ce, .25), high=False, tiles=mat('greentile', 0x5f8a6f, .15, tex=('tiles', 0x9db8a4, (.075, .15), 'xzy')), hob=.95, sink=-.65, oven=True)
    box(-1.9, D - .26, 1.62, .45, D - .005, 1.66, oak())
    for i in range(9):
        c = (0xd8cdb6, 0x5f7f86, 0xe9e4d6, 0xa8553a, 0x88a03c)[i % 5]
        cyl(-1.75 + i * .25, D - .14, 1.66, 1.76 + (i * 7 % 4) * .035, .05 + (i % 3) * .012, mat(f'crock{c}', c, .35), .06)
    plant(.3, D - .14, 1.66, .36, 61)
    fridge(-1.6, mat('fridgegreen', 0xa9c0ae, .3), 1.62, D - .0)
    box(-.75, 1.75, .06, .95, 2.35, .9, mat('island', 0x3e5a52, .5))
    box(-.8, 1.55, .9, 1.0, 2.4, .94, mat('stone', 0xd9d6ce, .25))
    for x in (-.45, .1, .65):
        cyl(x, 1.3, .62, .66, .17, oak())
        for a in (.8, 2.4, 3.9, 5.5):
            rod((x + .17 * math.cos(a), 1.3 + .17 * math.sin(a), 0), (x + .1 * math.cos(a), 1.3 + .1 * math.sin(a), .62), .011, black())
    cyl(.45, 2.0, .94, 1.03, .17, mat('bowl2', 0xe9e4d6, .3), .22)
    for i, h in enumerate((0xc2452d, 0xd6902f, 0x88a03c)):
        ball(.4 + i * .07, 1.98 + (i % 2) * .08, 1.05, .045, mat(f'fruit{h}', h, .5))
    box(-.5, 1.85, .94, -.12, 2.1, .965, pine())
    rail(-1.2, 1.3, 2.7)
    for x in (-.35, .55):
        globe(x, 1.95, 1.95, .1, 1, 2.2, False)
    strip((-1.25, D - .23, 1.612), (.4, D - .23, 1.612))


@room
def bedroom2():  # a blue room: an iron bed along the side, a dome lamp, a string of small lights
    shell(oak(), rose=True)
    q = mat('mustard', 0xc7963b, .95, tex=('cloth', 0xb1812c, 6, 'xyz'))
    bed(0, 2.75, 1.05, white(), q, white(), 'left', .9)
    for y in (2.2, 2.48, 2.76, 3.04, 3.3):
        rod((-1.95, y, .3), (-1.95, y, 1.02), .012, black())
    box(-1.96, 3.42, 0, -1.55, 3.8, .52, walnut())
    tablelamp(-1.76, 3.6, .52, power=3, m=mat('lampred', 0xa8402c, .3))
    wardrobe(-1.0, .3, 2.15, walnut(), brass(), .55, 2)
    door(1.05, white())
    table(1.55, 1.75, .8, 1.1, .74, pine(), white())
    chair(.98, 1.75, white(), math.pi / 2)
    box(1.5, 1.6, .74, 1.8, 1.95, .765, mat('book2', 0x2f4a63, .7), .003, .2)
    books(1.95, 2.25, 1.94, .74, .23, 93, .18, .05, 'y')
    picture(0, 1.35, .7, .95, 0xe8c7b0, 0x2f5d73, 'right', 1.75, white())
    picture(0, 1.4, .8, .6, 0x2f4a63, 0xe7dcc2, 'left', 2.7, brass())
    n = 20
    for i in range(n):
        ball(-1.93, 1.9 + 1.7 * i / (n - 1), 2.16 - .16 * math.sin(math.pi * ((i * 2 / (n - 1)) % 1)), .016, mat('fairy2', 0xffffff, lamp=2, power=55))
    light('AREA', (-1.86, 2.75, 2.08), 14, 2, (.06, 1.6), (0, 2.75, .6))
    rug(.1, 2.1, 1.5, 1.7, 0xe2d5bd, 0x7e2f2a, 'stripes', 2.4)
    dome(.1, 2.1, 2.0, .24, mat('shadewhite', 0xe7e3da, .4), 0, 8)


@room
def bedroom3():  # a child's room: bunk beds, a kite of colours, a moon lamp
    shell(mat('palefloor', 0xd6bd98, .5, tex=('wood', 0xc4a87f, 2.0, 'yxz')))
    for z, h in ((.32, 0x4f8aa3), (1.42, 0xd9793f)):
        box(-1.94, D - 1.02, z, .1, D - .06, z + .12, pine())
        soft(-.92, D - .54, z + .1, 1.96, .88, .16, white())
        soft(-.62, D - .54, z + .16, 1.3, .94, .16, mat(f'duvet{h}', h, .95, tex=('stripes', h + 0x1a1a1a, 5, 'xyz')))
        soft(-1.62, D - .54, z + .27, .42, .6, .13, white())
    for x in (-1.92, .07):
        for y in (D - 1.0, D - .1):
            box(x - .035, y - .035, 0, x + .035, y + .035, 1.95, pine())
    box(-1.94, D - 1.03, 1.68, -.35, D - 1.0, 1.76, pine())
    for i in range(6):
        box(-.28, D - 1.04, .35 + i * .27, .06, D - 1.0, .39 + i * .27, pine())
    shelves(.55, 1.92, 0, 1.12, 3, 3, white(), 103, .34, fill=.95)
    for i, h in enumerate((0xc9603f, 0x3d6f86, 0xe6b83c, 0x6f9a62)):
        box(.68 + i * .16, D - .28, 1.12, .8 + i * .16, D - .16, 1.24 + (i % 2) * .1, mat(f'toy{h}', h, .5), .006, i * .3)
    ball(1.62, D - .2, 1.27, .14, mat('moon', 0xf6f0dc, lamp=1, power=5))
    light('POINT', (1.62, D - .22, 1.27), 22, 1, .16)
    picture(1.2, 1.62, .85, .6, 0x9ec7cf, 0x5f8a56, frame=white())
    rug(.1, 1.8, 1.9, 1.5, 0x5b8f8a, 0xf0dfb4, 'check', .24)
    ball(-.7, 1.35, .13, .13, mat('ballred', 0xc2452d, .4))
    box(.5, 1.5, 0, .85, 1.75, .28, mat('truck', 0xe6b83c, .4), .03, .5)
    table(-1.5, 1.35, .8, .6, .5, white())
    soft(1.3, 1.5, 0, .8, .8, .34, mat('pouf', 0x7a6a9a, .95))
    strip((-1.9, D - .08, 1.38), (.02, D - .08, 1.38), 2, 2.5)
    globe(.1, 2.1, 2.3, .26, power=8)


@room
def bathroom2():  # a bath behind a curtain, green tiles to shoulder height
    t = mat('halftile', 0x7d9c7a, .15, tex=('tiles', 0xc8d4c2, (.15, .15), 'xzy'))
    shell(mat('floor_b2', 0x2e3033, .35, tex=('check', 0xe6e3da, .25)), skirting=False)
    box(-W / 2, D - .02, 0, W / 2, D - .001, 1.45, t, 0)
    side = mat('halftile2', 0x7d9c7a, .15, tex=('tiles', 0xc8d4c2, (.15, .15), 'yzx'))
    for x in (-W / 2, W / 2 - .02):
        box(x, 0, 0, x + .02, D, 1.45, side, 0)
    box(-1.97, D - .82, 0, -.25, D - .03, .56, mat('china', 0xf3f3f0, .15), .04)
    box(-1.88, D - .74, .5, -.34, D - .11, .565, mat('water', 0xb8cfd0, .05), .02)
    rod((-1.97, D - .84, 2.05), (-.22, D - .84, 2.05), .012, steel())
    for i in range(12):
        cyl(-1.92 + i * .062, D - .84 + (i % 2) * .03, .2, 2.04, .036, mat('curtain', 0xe9d8c0, .9), n=10)
    basin(.55, white(), w=.72)
    toilet(1.4)
    cyl(.55, D - .02, 1.5, 1.505, .3, mat('mirror', 0xa9b6b9, .05))
    o = bpy.context.object
    o.rotation_euler[0], o.location = math.pi / 2, (.55, D - .03, 1.62)
    for x in (.12, .98):
        ball(x, D - .1, 1.66, .065, mat('ball1', 0xffffff, lamp=1, power=9))
        light('POINT', (x, D - .12, 1.66), 15, 1, .07)
    box(1.96, 1.9, 1.0, 1.985, 2.5, 1.7, mat('towel3', 0xc9603f, 1, tex=('cloth', 0xb5522f, 60, 'xyz')), .01)
    plant(1.62, 1.35, 0, .95, 111, mat('pot', 0xded8cb, .8))
    globe(.1, 2.2, 2.62, .15, power=8, rice=False)
    strip((.24, D - .3, .275), (.86, D - .3, .275), power=3)


# ---- offices, schools, hospitals, hotels, shops and workshops, and wide living rooms
def grid(): return mat('ceilgrid', 0xeeede8, .95, tex=('tiles', 0xcfcec8, (.6, .6), 'xy'))
def dull(): return mat('greypaint', 0xc3c6c6, .45)
def plastic(h): return mat(f'plastic{h}', h, .45)


def panel(x, y, w, d, lamp=0, power=9):
    """A flat lighted panel in the ceiling."""
    box(x - w / 2 - .02, y - d / 2 - .02, H - .025, x + w / 2 + .02, y + d / 2 + .02, H - .002, white(), 0)
    box(x - w / 2, y - d / 2, H - .032, x + w / 2, y + d / 2, H - .02, mat(f'panel{lamp}', 0xf6f6f2, lamp=lamp, power=7), 0)
    light('AREA', (x, y, H - .045), power * 7, lamp, (w, d), (x, y, 0))


def bar(x0, x1, y, z, lamp=0, power=9):
    """A long lamp on two wires over a table: most of its light falls down, some goes up."""
    for x in (x0 + .15, x1 - .15):
        rod((x, y, z), (x, y, H), .004, black())
    box(x0, y - .035, z, x1, y + .035, z + .05, black(), .004)
    box(x0 + .01, y - .028, z - .012, x1 - .01, y + .028, z, mat(f'bar{lamp}', 0xffffff, lamp=lamp, power=16), 0)
    light('AREA', ((x0 + x1) / 2, y, z - .02), power * 7, lamp, (x1 - x0, .06), ((x0 + x1) / 2, y, 0))
    light('AREA', ((x0 + x1) / 2, y, z + .07), power * 2, lamp, (x1 - x0, .06), ((x0 + x1) / 2, y, 9))


def sconce(x, z, lamp=1, power=3, side=None, y=2.0):
    """A cloth shade on the back wall, or on a side wall at y."""
    if side:
        s = -1 if side == 'left' else 1
        rod((s * W / 2, y, z + .06), (s * (W / 2 - .14), y, z + .06), .012, brass())
        shade(s * (W / 2 - .14), y, z, .09, .19, lamp, power)
    else:
        rod((x, D, z + .06), (x, D - .14, z + .06), .012, brass())
        shade(x, D - .14, z, .09, .19, lamp, power)


def piclight(x, z, lamp=1, power=3, wide=.4):
    """A small brass lamp on an arm above a picture or a board; z is its height."""
    rod((x, D, z), (x, D - .2, z + .05), .009, brass())
    rod((x - wide / 2, D - .2, z + .05), (x + wide / 2, D - .2, z + .05), .022, brass())
    rod((x - wide / 2 + .02, D - .2, z + .032), (x + wide / 2 - .02, D - .2, z + .032), .012, mat(f'pic{lamp}', 0xffffff, lamp=lamp, power=22))
    light('AREA', (x, D - .2, z + .015), power * 6, lamp, (wide, .04), (x, D - .02, z - .7))


def reading(x, y, z, lamp=1, power=3, reach=.26, m=None):
    """A desk lamp with a jointed arm and a metal hood; reach is how far the hood hangs to the side of its foot."""
    p = m or black()
    cyl(x, y, z, z + .02, .07, p)
    rod((x, y, z), (x - reach * .35, y, z + .27), .009, p)
    rod((x - reach * .35, y, z + .27), (x + reach, y, z + .4), .009, p)
    cyl(x + reach, y, z + .32, z + .42, .075, p, .03)
    ball(x + reach, y, z + .325, .035, mat(f'bulb{lamp}', 0xffffff, lamp=lamp, power=22))
    light('SPOT', (x + reach, y, z + .31), power * 14, lamp, .03, (x + reach, y, 0), 2.3)


def monitor(x, y, z, w=.56, h=.33, turn=0, lamp=2, power=3, second=0x31465f):
    """A screen on a foot, looking to -y (towards the window) when turn is 0."""
    c, s = math.cos(turn), math.sin(turn)
    P = lambda v: (x - v * s, y + v * c)
    cyl(*P(.05), z, z + .012, .1, black())
    box(P(.04)[0] - .02, P(.04)[1] - .02, z, P(.04)[0] + .02, P(.04)[1] + .02, z + .2, black(), 0)
    box(x - w / 2, y - .015, z + .11, x + w / 2, y + .015, z + .11 + h, black(), .004, turn)
    p = P(-.017)
    box(p[0] - w / 2 + .012, p[1] - .002, z + .122, p[0] + w / 2 - .012, p[1] + .002, z + .098 + h, mat(f'monitor{lamp}{second}', 0x8c9fb3, .3, lamp=lamp, power=7, tex=('cloth', second, 4, 'xzy')), 0, turn)
    light('AREA', (*P(-.04), z + .11 + h / 2), power * 5, lamp, (w, h), (*P(-2), z + .1))


def swivel(x, y, m, turn=0):
    """An office chair on five castors."""
    c, s = math.cos(turn), math.sin(turn)
    P = lambda u, v, z: (x + u * c - v * s, y + u * s + v * c, z)
    for i in range(5):
        a = i * 1.257 + .3
        rod((x, y, .1), (x + .27 * math.cos(a), y + .27 * math.sin(a), .06), .018, black())
        ball(x + .27 * math.cos(a), y + .27 * math.sin(a), .035, .034, black())
    cyl(x, y, .08, .42, .028, steel())
    soft(x, y, .42, .48, .47, .1, m, turn)
    rod(P(0, .2, .44), P(0, .26, .75), .02, black())
    p = P(0, .25, 0)
    soft(p[0], p[1], .58, .44, .09, .5, m, turn)
    for u in (-.27, .27):
        rod(P(u, .04, .46), P(u, .04, .66), .014, black())
        q = P(u, 0, 0)
        box(q[0] - .03, q[1] - .13, .655, q[0] + .03, q[1] + .13, .685, black(), .008, turn)


def drape(a, b, z0, z1, m, step=.062):
    """A gathered curtain that hangs from a to b."""
    d = math.dist(a, b)
    u, n = ((b[0] - a[0]) / d, (b[1] - a[1]) / d), max(2, round(d / step))
    for i in range(n):
        t, o = d * (i + .5) / n, .014 if i % 2 else -.014
        cyl(a[0] + u[0] * t - u[1] * o, a[1] + u[1] * t + u[0] * o, z0, z1, step * .62, m, step * .54, 10)


def pile(x, y, z, n, seed, w=.3, d=.27, hues=(0x35506b, 0xe5dfd2, 0xb4573a, 0x8b9a86, 0x2d3138, 0xd3a24a, 0xa7b7c2, 0x6d3f47)):
    """Folded clothes, one on the other."""
    r = random.Random(seed)
    for i in range(n):
        c, v = r.choice(hues), r.uniform(-.01, .01)
        box(x - w / 2 + v, y - d / 2, z + i * .042, x + w / 2 + v, y + d / 2, z + i * .042 + .038, mat(f'folded{c}', c, .95), .014)


def clothes(x0, x1, y, seed, tall=1.42, long=.85, turn='x', hues=(0x35506b, 0xe5dfd2, 0xb4573a, 0x8b9a86, 0x2d3138, 0xd3a24a, 0xa7b7c2, 0x6d3f47)):
    """A rail full of clothes on hangers; with turn 'y' it runs into the room, x0 and x1 are then measured that way and y is its place across."""
    r, Q = random.Random(seed), (lambda t, o: (t, y + o)) if turn == 'x' else (lambda t, o: (y + o, t))
    for t in (x0, x1):
        rod((*Q(t, 0), .03), (*Q(t, 0), tall), .016, black())
        rod((*Q(t, -.24), .03), (*Q(t, .24), .03), .016, black())
    rod((*Q(x0, 0), tall), (*Q(x1, 0), tall), .014, black())
    t = x0 + .08
    while t < x1 - .1:
        c, w, h, k = r.choice(hues), r.uniform(.17, .23), long * r.uniform(.72, 1), r.randint(2, 5)
        for _ in range(k):
            if t > x1 - .08:
                break
            m = mat(f'folded{c}', c, .95)
            rod((*Q(t, 0), tall), (*Q(t, 0), tall - .1), .004, steel())
            a, b = Q(t - .017, -w), Q(t + .017, w)
            box(min(a[0], b[0]), min(a[1], b[1]), tall - .14 - h, max(a[0], b[0]), max(a[1], b[1]), tall - .14, m, .014)
            a, b = Q(t - .015, -w * .6), Q(t + .015, w * .6)
            box(min(a[0], b[0]), min(a[1], b[1]), tall - .15, max(a[0], b[0]), max(a[1], b[1]), tall - .09, m, .01)
            t += .052
        t += r.uniform(.01, .06)


def rack(x0, x1, tall, rows, seed, y1=D, deep=.45, m=None, bays=2, hues=(0x3f6a8c, 0xc4683a, 0x7d8790, 0xd8b04a, 0xb8925f, 0xb8925f, 0x5b7a58)):
    """Steel shelving with crates and cartons on it."""
    r, f = random.Random(seed), m or mat('racksteel', 0x5c6670, .45)
    for i in range(bays + 1):
        x = x0 + (x1 - x0) * i / bays
        for y in (y1 - deep, y1 - .04):
            box(x - .02, y - .02, 0, x + .02, y + .02, tall, f, 0)
    for j in range(rows):
        z = .12 + (tall - .2) * j / (rows - 1)
        box(x0, y1 - deep - .01, z, x1, y1 - .02, z + .035, f, .003)
        room_up = (tall - .2) / (rows - 1) - .08 if j < rows - 1 else .3
        for i in range(bays):
            a, end = x0 + (x1 - x0) * i / bays + .04, x0 + (x1 - x0) * (i + 1) / bays - .04
            while a < end - .2:
                w, h, c = min(r.uniform(.26, .46), end - a), min(room_up, r.uniform(.17, .34)), r.choice(hues)
                if r.random() < .86:
                    box(a, y1 - deep + r.uniform(.01, .05), z + .035, a + w - .02, y1 - .06, z + .035 + h, plastic(c), .012)
                    box(a - .004, y1 - deep - .002, z + h - .005, a + w - .016, y1 - .055, z + .035 + h + .004, plastic(c), .006)
                    box(a + w * .3, y1 - deep - .006, z + .035 + h * .4, a + w * .62, y1 - deep + .02, z + .035 + h * .66, white(), 0)
                a += w


def wardbed(x, quilt, seed=0):
    """A hospital bed with its head to the back wall: rails, castors, a raised pillow end."""
    f, y0, y1 = plastic(0xd9dcda), D - 2.28, D - .22
    for u in (-.38, .38):
        for y in (y0 + .22, y1 - .22):
            cyl(x + u, y, .1, .3, .02, steel())
            ball(x + u, y, .07, .068, plastic(0x4a4f54), 1)
    box(x - .4, y0 + .2, .28, x + .4, y1 - .2, .34, dull(), .01)
    box(x - .2, y0 + .6, .32, x + .2, y1 - .6, .46, dull(), .01)
    box(x - .46, y0 + .03, .44, x + .46, y1 - .02, .52, f, .015)
    soft(x, (y0 + y1) / 2, .51, .9, y1 - y0 - .08, .17, white())
    soft(x, y0 + .72, .57, .98, 1.36, .15, quilt)
    box(x - .47, y0 + 1.3, .6, x + .47, y0 + 1.5, .735, white(), .03)
    soft(x, y1 - .3, .67, .64, .4, .14, white(), 0, .3)
    for y, top in ((y0, .92), (y1, 1.12)):
        box(x - .46, y - .02, .4, x + .46, y + .02, top, f, .03)
        box(x - .36, y - .027, .56, x + .36, y + .027, top - .1, plastic(0x8fb0b4), .02)
    for s in (-1, 1):
        for z in (.76, .85, .94):
            rod((x + s * .49, y0 + .75, z), (x + s * .49, y1 - .35, z), .013, steel())
        for y in (y0 + .75, y0 + 1.22, y1 - .35):
            rod((x + s * .49, y, .47), (x + s * .49, y, .94), .013, steel())


def dining(x, y, w, d, m, seat, ends=True, across=None, legs=None):
    """A table with chairs all round it."""
    table(x, y, w, d, .75, m, legs)
    n = across or max(1, int(w / .6))
    for i in range(n):
        u = x + (i - (n - 1) / 2) * w / n
        chair(u, y - d / 2 - .2, seat, math.pi, legs)
        chair(u + .03, y + d / 2 + .2, seat, 0, legs)
    if ends:
        chair(x - w / 2 - .28, y, seat, math.pi / 2, legs)
        chair(x + w / 2 + .28, y, seat, -math.pi / 2, legs)


def fruit(x, y, z, m=None):
    cyl(x, y, z, z + .06, .13, m or mat('plate', 0xe9e4d6, .3), .19)
    for i, h in enumerate((0xd6902f, 0xc2452d, 0x88a03c, 0xd6902f)):
        ball(x - .05 + (i % 2) * .1, y - .04 + (i // 2) * .09, z + .08, .048, mat(f'fruit{h}', h, .5))


@wide
def hall1():  # an old Eixample flat: two rooms made one, tiles laid like a carpet, a dome lamp over the dining table
    shell(mat('hydraulic3', 0xc8b48e, .45, tex=('check', 0x7f8f7c, .2)), rose=(-1.9, 1.75))
    edge, line = mat('border', 0x7d4a3a, .45, tex=('check', 0x9b6a50, .1)), mat('borderline', 0x3d3a38, .45)
    for x0, x1 in ((-3.3, -.2), (.2, 3.3)):
        for q in ((x0, .3, x1, .5), (x0, D - .5, x1, D - .3), (x0, .3, x0 + .2, D - .3), (x1 - .2, .3, x1, D - .3)):
            box(q[0], q[1], 0, q[2], q[3], .003, edge, 0)
        for q in ((x0 + .2, .5, x1 - .2, .54), (x0 + .2, D - .54, x1 - .2, D - .5), (x0 + .2, .5, x0 + .24, D - .5), (x1 - .24, .5, x1 - .2, D - .5)):
            box(q[0], q[1], 0, q[2], q[3], .004, line, 0)
    door(0, mat('olddoor', 0xcfc6b2, .5), 1.0)
    dining(-1.9, 1.95, 1.7, .95, walnut(), walnut(), across=2)
    fruit(-1.9, 1.95, .75)
    cyl(-1.45, 2.1, .75, 1.02, .036, mat('bottle', 0x2f4a33, .15), .03)
    dome(-1.9, 1.95, 1.75, .28, mat('shadegreen', 0x2f5a47, .35), 0, 9)
    box(-2.75, D - .48, .06, -1.05, D - .03, .9, walnut(), .012)
    for i in range(4):
        box(-2.73 + i * .42, D - .495, .12, -2.33 + i * .42, D - .478, .84, walnut(), .006)
        ball(-2.4 + i * .42 - (.27 if i % 2 else 0), D - .505, .55, .018, brass())
    tablelamp(-2.5, D - .25, .9, power=3.4)
    plant(-1.3, D - .25, .9, .46, 131, mat('glaze', 0x5f7f86, .25))
    books(-2.2, -1.75, D - .1, .9, .24, 133)
    picture(-1.9, 1.5, 1.15, .72, 0xd7c08c, 0x54705f, frame=brass())
    box(-3.47, 2.35, 0, -3.05, 3.55, 2.2, walnut(), .015)
    for z in (.95, 1.35, 1.75):
        box(-3.06, 2.42, z - .03, -3.03, 3.48, z - .012, brass(), 0)
        books(2.46, 3.44, -3.06, z, .3, int(z * 100), .035, .12, 'y')
    picture(0, 1.35, .55, .75, 0xe6d6bd, 0x8c3b2a, 'left', 1.5, brass())
    sofa(1.85, 3.45, 2.1, mat('wine', 0x7a3b3a, .95, tex=('cloth', 0x6a302f, 40, 'xyz')), 0, 3, ((-.72, 0xd8b35c), (.68, 0xe2d8c3)), walnut())
    picture(1.35, 1.38, .7, .9, 0x31505f, 0xe2c79a, frame=brass())
    picture(2.22, 1.5, .56, .7, 0xe8dcc4, 0xb4563c, frame=walnut())
    piclight(1.35, 2.4, power=2.2)
    rug(1.85, 2.15, 2.4, 1.6, 0x31485b, 0xcdb58b, 'art', 4)
    table(1.85, 2.2, 1.05, .6, .42, walnut())
    box(1.6, 2.08, .42, 1.9, 2.3, .45, mat('book3', 0xc99a3f, .7), .003, .2)
    cyl(2.15, 2.25, .42, .5, .035, mat('mug5', 0xe8dcc4, .4))
    soft(.72, 1.75, .22, .72, .72, .22, mat('ochre', 0xb98a45, .95), -.9)
    soft(.47, 1.58, .3, .74, .2, .6, mat('ochre', 0xb98a45, .95), math.pi / 2 + .35)
    for u, v in ((-.25, -.2), (.25, -.2), (.25, .25), (-.25, .25)):
        cyl(.72 + u, 1.75 + v, 0, .24, .016, walnut(), .022)
    floorlamp(3.12, 3.7, 1.66, power=2.8)
    box(3.08, 1.25, 0, 3.47, 2.75, .48, walnut(), .012)
    screen(2.0, 1.15, .66, 'right', .56)
    dome(1.85, 2.2, 2.05, .24, mat('shadegreen', 0x2f5a47, .35), 0, 7)


@wide
def hall2():  # parquet of the fifties: a sofa with its back to a round table, a piano, a wall of books
    shell(mat('parquet', 0x9a6f45, .45, tex=('tiles', 0x6e4b2c, (.5, .09), 'yxz')), rose=(-1.8, 2.0))
    shelves(-3.3, -1.0, 0, 2.3, 5, 6, walnut(), 211, .32, fill=.95)
    door(-.35, white(), .84)
    picture(.62, 1.35, .62, .84, 0xe9e1d0, 0x3d6f86, frame=pine())
    sofa(-.45, 2.05, 1.95, mat('petrol', 0x35606b, .95, tex=('cloth', 0x2b525c, 40, 'xyz')), -math.pi / 2, 2, ((-.6, 0xc9a13f), (.55, 0xb5563c)), walnut())
    rug(-1.75, 2.0, 1.9, 2.2, 0xb8492f, 0xe6d3ac, 'art', 4)
    cyl(-1.65, 2.0, .34, .38, .42, oak())
    for a in (0, 2.1, 4.2):
        rod((-1.65 + .3 * math.cos(a), 2.0 + .3 * math.sin(a), 0), (-1.65 + .24 * math.cos(a), 2.0 + .24 * math.sin(a), .35), .017, oak())
    box(-1.8, 1.9, .38, -1.54, 2.1, .415, mat('book2', 0x2f4a63, .7), .003, .3)
    box(-3.47, 1.2, .14, -3.08, 2.8, .5, walnut(), .012)
    for y in (1.3, 2.7):
        cyl(-3.27, y, 0, .15, .02, walnut())
    screen(2.0, 1.1, .64, 'left', .58)
    floorlamp(-.68, 3.4, 1.64, power=3.2)
    globe(-1.8, 2.1, 2.3, .22, power=8)
    cyl(1.75, 1.9, .715, .75, .62, oak())
    cyl(1.75, 1.9, .03, .72, .05, oak())
    cyl(1.75, 1.9, 0, .04, .3, oak(), .26)
    for a in (.55, 1.95, 3.6, 5.1):
        chair(1.75 + .86 * math.cos(a), 1.9 + .78 * math.sin(a), oak(), a - math.pi / 2)
    fruit(1.75, 1.9, .75, mat('bowl2', 0x3f6f78, .3))
    globe(1.75, 1.9, 1.95, .19, power=8, rice=False)
    box(1.45, D - .56, .02, 2.95, D - .04, .98, walnut(), .012)
    box(1.42, D - .6, .98, 2.98, D - .02, 1.02, walnut(), .008)
    box(1.5, D - .76, .6, 2.9, D - .5, .68, walnut(), .008)
    box(1.55, D - .75, .68, 2.85, D - .56, .7, mat('ivory', 0xf1ecdc, .25), 0)
    for i in range(26):
        if i % 7 not in (2, 6):
            box(1.61 + i * .047, D - .68, .7, 1.635 + i * .047, D - .56, .715, black(), 0)
    for x in (1.55, 2.85):
        box(x - .035, D - .74, 0, x + .035, D - .66, .61, walnut(), .008)
    box(1.95, D - .58, 1.02, 2.4, D - .55, 1.3, mat('sheets', 0xefe9da, .9), .002)
    box(1.95, 2.98, .44, 2.6, 3.24, .5, mat('ochre', 0xb98a45, .95), .02)
    for x in (2.0, 2.55):
        for y in (3.02, 3.2):
            cyl(x, y, 0, .45, .016, walnut())
    tablelamp(2.75, D - .28, 1.02, power=3, m=brass())
    picture(1.75, 1.45, .5, .68, 0x24262b, 0xd9a441)
    picture(2.35, 1.6, .42, .54, 0xe6e0d2, 0x7a3b3a)
    picture(0, 1.3, .9, .7, 0xcfd8d2, 0x3c5a45, 'right', 2.3, pine())
    plant(3.1, 1.15, 0, 1.25, 217, mat('pot', 0xded8cb, .8))
    strip((-3.25, D - .3, 2.33), (-1.05, D - .3, 2.33), power=3, to=(-2.15, D, 9))


@wide
def hall3():  # a new flat in one piece: a kitchen with an island at one side, a low sofa at the other
    shell(mat('palefloor', 0xd0b48c, .5, tex=('wood', 0xbd9d72, 2.0, 'yxz')))
    units(.55, 2.95, .92, mat('sagefront', 0x8d9d8c, .5), mat('stone', 0xd9d6ce, .25), tiles=mat('metro', 0xf1f1ec, .15, tex=('tiles', 0xb4b2aa, (.2, .1), 'xzy')), hob=2.05, sink=1.15, oven=True, gap=2.05)
    fridge(3.18, mat('fridge', 0xd4d7d8, .35), 2.0)
    for i, h in enumerate((0xd8cdb6, 0xa8553a, 0x6f7f8c)):
        cyl(1.5 + i * .1, D - .16, .92, 1.05 + (i % 2) * .05, .042, mat(f'jar{i}', h, .4))
    box(.85, 1.95, .06, 2.75, 2.6, .9, mat('sagefront', 0x8d9d8c, .5), .008)
    box(.78, 1.7, .9, 2.82, 2.66, .94, mat('stone', 0xd9d6ce, .25), .008)
    for x in (1.2, 1.8, 2.4):
        cyl(x, 1.5, .62, .66, .17, oak())
        for a in (.8, 2.4, 3.9, 5.5):
            rod((x + .18 * math.cos(a), 1.5 + .18 * math.sin(a), 0), (x + .11 * math.cos(a), 1.5 + .11 * math.sin(a), .62), .012, black())
    fruit(2.35, 2.15, .94)
    plant(1.05, 2.3, .94, .4, 311, mat('pot', 0xded8cb, .8))
    for x in (1.25, 1.8, 2.35):
        rod((x, 2.15, 2.0), (x, 2.15, H), .004, black())
        cyl(x, 2.15, 1.84, 2.02, .11, mat('shadeclay', 0xb0643f, .6), .035)
        ball(x, 2.15, 1.85, .05, mat('bulb1', 0xffffff, lamp=1, power=22))
        light('SPOT', (x, 2.15, 1.83), 90, 1, .04, (x, 2.15, 0), 2.4)
    strip((.6, D - .3, 1.472), (1.7, D - .3, 1.472), power=2.5)
    strip((2.4, D - .3, 1.472), (2.9, D - .3, 1.472), power=1.2)
    door(-.15, white(), .82)
    sofa(-2.05, 3.5, 2.4, mat('grey', 0x8b8d8c, .95, tex=('cloth', 0x797b7a, 40, 'xyz')), 0, 3, ((-.9, 0xc9603f), (-.45, 0xe2d8c3), (.85, 0x3d6f86)), oak())
    soft(-3.0, 2.75, .14, .82, .75, .3, mat('grey', 0x8b8d8c, .95, tex=('cloth', 0x797b7a, 40, 'xyz')))
    for u, v in ((-.3, -.28), (.3, -.28)):
        cyl(-3.0 + u, 2.75 + v, 0, .16, .018, oak(), .024)
    picture(-2.1, 1.35, 1.5, .95, 0xefe6d6, 0xc9704c, frame=pine())
    rug(-1.9, 2.0, 2.4, 1.6, 0xe2dccd, 0x9aa39c, 'stripes', 1.3)
    for x, y, r, z in ((-1.75, 2.05, .38, .36), (-1.2, 2.3, .26, .46)):
        cyl(x, y, z - .03, z, r, oak())
        for a in (.3, 2.4, 4.5):
            rod((x + r * .7 * math.cos(a), y + r * .7 * math.sin(a), 0), (x + r * .7 * math.cos(a), y + r * .7 * math.sin(a), z - .02), .012, black())
    box(-1.92, 1.95, .36, -1.65, 2.14, .39, mat('book2', 0x2f4a63, .7), .003, .3)
    cyl(-1.2, 2.3, .46, .62, .05, mat('vase', 0x4f7480, .35), .03)
    box(-3.47, .95, .16, -3.1, 2.25, .5, white(), .01)
    screen(1.6, 1.15, .66, 'left', .6)
    floorlamp(-.88, 3.6, 1.62, power=2.4)
    plant(-.72, 1.2, 0, 1.1, 313, mat('pot', 0xded8cb, .8))
    picture(0, 1.4, .7, .9, 0xc7d4da, 0x2f5d73, 'right', 1.7, white())
    rail(-3.0, -.6, 2.4, 0, 9, 4)
    rail(.6, 3.0, 2.75, 0, 9, 4)


@wide
def office1():  # an open floor: two islands of desks, screens still on, low cupboards along the wall
    shell(mat('carpet', 0x6f7678, .98, tex=('tiles', 0x666d6f, (.5, .5), 'xy')), ceiling=grid())
    for x in (-2.4, 0, 2.4):
        for y in (1.2, 3.0):
            panel(x, y, 1.2, .3)
    seat, top = mat('seat', 0x2f3b45, .9), mat('deskwhite', 0xe9e7e1, .4)
    for n, cx in enumerate((-1.75, 1.75)):
        for i in range(2):
            x = cx + (i - .5) * 1.5
            for j, y in enumerate((1.75, 2.53)):
                table(x, y, 1.47, .75, .74, top, dull())
                k = n * 4 + i * 2 + j
                monitor(x + (.1 if k % 2 else -.12), y + (.17 if j == 0 else -.17), .74, .6, .35, 0 if j == 0 else math.pi, second=(0x31465f, 0x5a6f7c, 0x3f5a54)[k % 3])
                q = -.17 if j == 0 else .17
                box(x - .24, y + q - .06, .74, x + .18, y + q + .06, .757, white(), .004)
                box(x - .62, y - .12, .74, x - .4, y + .18, .74 + .02 * (1 + k % 3), mat('paper', 0xf2efe6, .9), .002, .1 * (k % 3))
                cyl(x + .58, y + q * .5, .74, .83, .036, mat(f'mug{k % 3}', (0xc2452d, 0x4f7480, 0xe6b83c)[k % 3], .4))
                box(x + .3, y - .28, .08, x + .68, y + .28, .6, dull(), .008)
            swivel(x - .12, 1.12 - .08 * i, seat, math.pi + (.35 if i else -.2))
            swivel(x + .05, 3.2, seat, .3 * (1 - 2 * i))
        box(cx - 1.48, 2.125, .72, cx + 1.48, 2.155, 1.08, mat('felt', 0x7d9490, .98), .006)
        for q in (-.13, 1.36):
            reading(cx + q, 1.95, .74, power=6, reach=-.3)
    for i in range(4):
        x = -3.4 + i * .82
        box(x, D - .45, .04, x + .8, D - .02, 1.12, white(), .006)
        box(x + .395, D - .456, .08, x + .405, D - .448, 1.08, black(), 0)
        rod((x + .35, D - .47, .55), (x + .35, D - .47, .7), .007, steel())
        rod((x + .45, D - .47, .55), (x + .45, D - .47, .7), .007, steel())
    r = random.Random(41)
    for i in range(17):
        if i % 6 != 5:
            h = (0x3d5a78, 0x8a8f93, 0xb4573a, 0xe6e0d2)[r.randrange(4)]
            box(-3.3 + i * .078, D - .36, 1.12, -3.226 + i * .078, D - .06, 1.44, mat(f'binder{h}', h, .6), .003)
    plant(-1.55, D - .24, 1.12, .5, 401, white())
    tablelamp(-.55, D - .24, 1.12, power=.9)
    picture(-1.05, 1.75, .9, .62, 0xe9e1d0, 0x3f6f78, frame=white())
    door(.55, mat('glassdoor', 0xa9b6b9, .15), .86)
    shelves(1.35, 3.45, 0, 1.9, 4, 5, white(), 43, .36, fill=.9)
    plant(1.75, D - .2, 1.9, .42, 403)
    plant(0, 1.55, 0, 1.15, 405, mat('pot', 0xded8cb, .8))
    picture(0, 1.3, 1.2, .8, 0x2f4a63, 0xe7dcc2, 'left', 2.4, white())
    picture(0, 1.3, 1.2, .8, 0xe6b83c, 0xe9e1d0, 'right', 2.2, white())


@wide
def meeting1():  # a long table under two bars of light, a screen on a wooden wall
    shell(mat('carpet2', 0x5d6b78, .98, tex=('cloth', 0x536170, 9, 'xyz')))
    seat = mat('seat2', 0xb0643f, .85)
    box(-2.6, 1.55, .71, 2.6, 2.75, .75, oak(), .015)
    for x in (-1.9, 0, 1.9):
        box(x - .06, 1.75, .02, x + .06, 2.55, .71, black(), .01)
        box(x - .3, 1.7, 0, x + .3, 2.6, .025, black(), .006)
    for i in range(6):
        x = -2.2 + i * .88
        swivel(x, 1.18 + (.1 if i == 3 else 0), seat, math.pi + (.4 if i == 3 else 0))
        swivel(x, 3.08, seat, (-.3 if i == 1 else 0))
        box(x - .15, 1.68, .75, x + .13, 1.9, .756, mat('paper', 0xf2efe6, .9), 0, .08 * (i % 3 - 1))
        if i % 2:
            cyl(x + .24, 1.95, .75, .85, .034, mat('glass', 0xb8cfd0, .05))
    swivel(-2.98, 2.15, seat, math.pi / 2)
    swivel(2.98, 2.15, seat, -math.pi / 2)
    for x in (-1.3, 1.35):
        cyl(x, 2.2, .75, .98, .055, mat('jug', 0xc9d3d3, .15), .045)
        box(x + .3, 2.0, .75, x + .62, 2.22, .765, black(), .004, .2)
    cyl(0, 2.15, .75, .81, .1, mat('hubpot', 0x2b2d30, .4), .06)
    box(-1.55, D - .05, 0, 1.55, D - .01, H, walnut(), 0)
    for i in range(21):
        x = -1.5 + i * .15
        box(x - .025, D - .08, 0, x + .025, D - .045, H, walnut(), 0)
    box(-1.0, D - .1, 1.05, 1.0, D - .04, 2.15, black(), 0)
    box(-.98, D - .15, 1.04, .98, D - .06, 2.16, black(), .006)
    box(-.965, D - .156, 1.055, .965, D - .149, 2.145, mat('bigscreen', 0x8c9fb3, .3, lamp=2, power=6, tex=('cloth', 0x2b4c63, 1.3, 'xzy')), 0)
    light('AREA', (0, D - .18, 1.6), 50, 2, (1.9, 1.05), (0, 0, 1.2))
    box(-3.3, D - .035, .95, -1.75, D - .01, 2.05, steel(), .006)
    box(-3.27, D - .04, .98, -1.78, D - .03, 2.02, mat('whiteboard', 0xf4f5f3, .12), 0)
    for i, (x, z, w, h) in enumerate(((-3.1, 1.75, .5, .02), (-3.1, 1.6, .36, .02), (-3.1, 1.45, .44, .02), (-2.4, 1.3, .02, .5), (-2.4, 1.3, .5, .02), (-2.3, 1.32, .08, .2), (-2.15, 1.32, .08, .36), (-2.0, 1.32, .08, .28))):
        box(x, D - .044, z, x + w, D - .039, z + h, mat(f'pen{i % 3}', (0x2f4a63, 0xb4472f, 0x3c5a45)[i % 3], .6), 0)
    box(-3.2, D - .1, .93, -1.85, D - .02, .95, steel(), 0)
    piclight(-2.52, 2.2, power=3, wide=.7)
    box(1.8, D - .45, .1, 3.35, D - .03, .82, walnut(), .01)
    for i in range(3):
        box(1.82 + i * .51, D - .465, .14, 2.31 + i * .51, D - .45, .78, white(), .005)
    box(1.95, D - .36, .82, 2.25, D - .1, 1.18, mat('kettle', 0x2b2d30, .3), .02)
    for i in range(5):
        cyl(2.42 + i * .09, D - .24, .82, .9, .036, mat('mugw', 0xe9e4d6, .4))
    plant(3.12, D - .24, .82, .5, 421, white())
    picture(2.55, 1.4, 1.1, .7, 0xd98f5c, 0x31505f, frame=white())
    piclight(2.55, 2.24, power=3, wide=.6)
    for x in (-1.42, 1.42):
        strip((x, D - .1, .15), (x, D - .1, 2.85), power=1.2, to=(x * 2, D - .3, 1.5))
    for y in (1.6, 2.9):
        sconce(0, 1.75, 1, 2.6, 'left', y)
        sconce(0, 1.75, 1, 2.6, 'right', y)
    bar(-2.4, -.15, 2.15, 2.15, power=9)
    bar(.15, 2.4, 2.15, 2.15, power=9)


@wide
def classroom1():  # rows of small desks that look to a green board at the side, drawings on a line, tube lamps
    shell(mat('lino', 0xb9a98a, .5, tex=('cloth', 0xad9d7f, 14, 'xyz')), ceiling=grid())
    low = mat('dado', 0x8fb09c, .5)
    box(-W / 2, D - .012, 0, W / 2, D - .001, 1.1, low, 0)
    for x in (-W / 2, W / 2 - .012):
        box(x, 0, 0, x + .012, D, 1.1, low, 0)
    for y in (1.15, 2.95):
        for x in (-2.25, 0, 2.25):
            tube(x - .75, x + .75, y)
    hues = (0xc9603f, 0x3d6f86, 0xe6b83c, 0x6f9a62)
    for i in range(5):
        for j, y in enumerate((1.05, 1.95, 2.85)):
            x = -1.95 + i * 1.12 + (.05 if j % 2 else 0)
            table(x, y, .52, .72, .64, pine(), dull(), .03)
            chair(x + .42, y, plastic(hues[(i + j * 2) % 4]), -math.pi / 2 + (.3 if (i + j) % 4 == 1 else 0), dull())
            if (i * 3 + j) % 4 != 1:
                box(x - .14, y - .18, .64, x + .08, y + .1, .652, mat('paper', 0xf2efe6, .9), 0, .15 * ((i + j) % 3 - 1))
            if (i + j) % 3 == 0:
                box(x - .1, y + .14, .64, x + .1, y + .3, .69, plastic(hues[(i + j) % 4]), .01)
    box(-3.49, 1.5, .85, -3.45, 3.4, 1.95, pine(), .006)
    box(-3.452, 1.55, .9, -3.444, 3.35, 1.9, mat('greenboard', 0x2f5142, .7, tex=('cloth', 0x3a5e4e, 3, 'yzx')), 0)
    for i, (y, z, w) in enumerate(((1.8, 1.7, .5), (1.8, 1.55, .7), (1.8, 1.4, .4), (2.7, 1.5, .4))):
        box(-3.443, y, z, -3.44, y + w, z + .02, white(), 0)
    screen(.95, .8, .5, 'left', 1.3, power=6)
    strip((-3.2, 1.6, 2.2), (-3.2, 3.3, 2.2), 1, 0)
    rod((-3.5, 2.45, 2.22), (-3.2, 2.45, 2.22), .012, steel())
    light('AREA', (-3.2, 2.45, 2.18), 18, 1, (1.7, .05), (-3.5, 2.45, 1.3))
    table(-2.95, 3.25, .55, 1.1, .74, pine(), dull())
    reading(-2.95, 3.6, .74, power=3, reach=.12, m=plastic(0xb4472f))
    pile(-2.95, 3.05, .74, 3, 5, .22, .3)
    for i in range(6):
        c = hues[(i * 3) % 4]
        x = -2.25 + i * .5
        box(x, D - .4, 0, x + .485, D - .02, .92, pine(), .004)
        for j in range(3):
            box(x + .03, D - .412, .06 + j * .285, x + .455, D - .39, .31 + j * .285, plastic(hues[(i + j) % 4]), .012)
    for i, h in enumerate((0x4f7480, 0xc2452d, 0xe6b83c)):
        cyl(-2.1 + i * .14, D - .2, .92, 1.05, .045, mat(f'mug{h}', h, .4))
    ball(-1.45, D - .2, 1.14, .14, mat('earth', 0x4f8aa3, .4, tex=('art', 0x7f9a62, 7, 'xyz')))
    cyl(-1.45, D - .2, .92, 1.0, .09, pine(), .03)
    books(-1.1, -.3, D - .1, .92, .25, 441)
    plant(.45, D - .2, .92, .45, 443)
    rod((-2.3, D - .05, 2.12), (.75, D - .05, 2.12), .005, black())
    for x in (-1.6, .05):
        piclight(x, 2.32, power=2.6, wide=.8)
    art = ((0xf3d36b, 0xc2452d), (0x9ec7cf, 0x3c7a56), (0xf0e8d8, 0x3d6f86), (0xe59a78, 0x5b3a55), (0xd3e0a8, 0xc9603f), (0xf3efe4, 0xe6902f), (0x8fb6d6, 0xf3efe4))
    for i in range(7):
        picture(-2.08 + i * .43, 1.62 + (i % 3) * .015, .35, .48 - (i % 3) * .015, *art[i], frame=white())
    door(1.35, mat('doorblue', 0x4f7f93, .5), .88)
    shelves(2.1, 3.42, 0, 1.55, 3, 4, pine(), 445, .34, fill=.95)
    tablelamp(3.15, D - .2, 1.55, power=1.1, m=plastic(0xe6b83c))
    box(2.2, D - .3, 1.55, 2.75, D - .05, 1.72, plastic(0x3d6f86), .02)
    picture(2.55, 1.95, .6, .42, 0xf3efe4, 0x4f8aa3, frame=white())
    for j in range(4):
        picture(0, 1.35 + (j % 2) * .03, .4, .52, *art[(j * 2 + 1) % 7], 'right', 1.0 + j * .55, white())


@wide
def ward1():  # three beds under a rail of lights, curtains between them
    shell(mat('vinyl', 0xa9bdb8, .35, tex=('cloth', 0xa0b5b0, 12, 'xyz')), ceiling=grid())
    for x in (-2.25, 0, 2.25):
        panel(x, 1.5, 1.2, .3)
    for x in (-1.12, 1.12):
        panel(x, 2.55, .6, .6, power=5)
    cloth = mat('curtain', 0xdcc98f, .95)
    quilt = mat('wardquilt', 0x7fa3b5, .95, tex=('stripes', 0x92b3c3, 7, 'xyz'))
    box(-3.4, D - .06, 1.32, 3.4, D - .005, 1.56, mat('bedhead', 0xc9ad84, .5, tex=('wood', 0xb89a6e, 2.6, 'zxy')), .01)
    for n, x in enumerate((-2.25, 0, 2.25)):
        wardbed(x, quilt)
        box(x - .55, D - .1, 1.56, x + .55, D - .01, 1.62, white(), .006)
        strip((x - .5, D - .06, 1.625), (x + .5, D - .06, 1.625), 2, 3, (x, D - .3, 9))
        light('AREA', (x, D - .1, 1.55), 7, 2, (1.0, .03), (x, D - .5, 0))
        rod((x + .4, D - .05, 1.45), (x + .36, D - .3, 1.52), .01, steel())
        cyl(x + .34, D - .34, 1.44, 1.52, .05, white(), .025)
        ball(x + .34, D - .34, 1.445, .026, mat('bulb1', 0xffffff, lamp=1, power=22))
        light('SPOT', (x + .34, D - .34, 1.43), 40, 1, .03, (x + .1, D - .6, .7), 2.0)
        for i in range(3):
            box(x - .42 + i * .1, D - .068, 1.4, x - .35 + i * .1, D - .058, 1.47, white(), .003)
        u = x + .82
        box(u - .22, D - .5, .1, u + .22, D - .08, .82, white(), .012)
        for z in (.14, .4, .62):
            box(u - .2, D - .515, z, u + .2, D - .5, z + (.24 if z < .3 else .2), plastic(0x8fb0b4), .008)
        cyl(u - .1, D - .25, .82, .94, .034, mat('glass', 0xb8cfd0, .05))
        if n == 1:
            plant(u + .06, D - .25, .82, .34, 461, mat('glaze', 0x5f7f86, .25))
        else:
            box(u, D - .32, .82, u + .16, D - .12, .86, mat('book2', 0x2f4a63, .7), .002)
    for x in (-3.42, -1.02, 1.22, 3.42):
        rod((x, D - .02, 2.35), (x, 1.75, 2.35), .014, steel())
        for y in (1.75, 3.0):
            rod((x, y, 2.35), (x, y, H), .009, steel())
    for a, b in (((-3.42, 1.75), (-1.02, 1.75)), ((-1.02, 1.75), (1.22, 1.75)), ((1.22, 1.75), (3.42, 1.75))):
        rod((*a, 2.35), (*b, 2.35), .014, steel())
    drape((-1.02, 2.95), (-1.02, 4.1), .4, 2.33, cloth)
    drape((1.22, 2.95), (1.22, 4.1), .4, 2.33, cloth)
    drape((-3.42, 1.78), (-3.42, 2.3), .4, 2.33, cloth)
    drape((3.42, 1.78), (3.42, 2.3), .4, 2.33, cloth)
    rod((-1.42, 3.0, .08), (-1.42, 3.0, 1.95), .013, steel())
    rod((-1.54, 3.0, 1.95), (-1.3, 3.0, 1.95), .01, steel())
    for a in range(5):
        rod((-1.42, 3.0, .1), (-1.42 + .24 * math.cos(a * 1.257), 3.0 + .24 * math.sin(a * 1.257), .04), .014, steel())
    soft(-1.53, 3.0, 1.62, .13, .05, .26, mat('drip', 0xcfe0e2, .1))
    box(.5, 1.55, .88, 1.05, 1.95, .915, pine(), .01)
    box(1.0, 1.72, .1, 1.05, 1.78, .89, steel(), .005)
    box(.55, 1.55, .06, 1.05, 1.95, .1, steel(), .01)
    cyl(.68, 1.72, .915, 1.0, .035, mat('mug5', 0xe8dcc4, .4))
    for x, t in ((-1.25, .25), (3.02, -.3)):
        chair(x, 1.45, plastic(0x5f8a86), math.pi + t, dull())
    monitor(2.78, D - .3, 1.56, .42, .3, 0, 2, 1.6, 0x24443c)
    rod((2.78, D, 1.62), (2.78, D - .26, 1.58), .016, steel())
    picture(0, 1.45, .8, .6, 0xb9d3cf, 0x5f8a56, 'left', 1.1, white())
    picture(0, 1.45, .8, .6, 0xe7dcc2, 0x4f8aa3, 'right', 1.1, white())


@room
def hotel1():  # a hotel room: a wide headboard, a lamp on each side of it, a long desk, drawn curtains
    shell(mat('hotelcarpet', 0x5f6660, .98, tex=('art', 0x6d746b, 5, 'xyz')))
    head = mat('headcloth', 0x8a6a4f, .95, tex=('cloth', 0x7d5f46, 30, 'xyz'))
    box(-1.98, D - .05, .3, 1.98, D - .01, 1.28, walnut(), .008)
    for i in range(4):
        soft(-.9 + i * .5, D - .07, .5, .5, .1, .72, head)
    bed(-.15, 2.0, 1.75, white(), mat('hotelquilt', 0xf0ede5, .95), walnut(), tall=.5)
    soft(-.15, 2.38, .565, 1.95, .55, .05, mat('runner', 0x3f5a5c, .95, tex=('stripes', 0x587476, 9, 'yxz')))
    for i, h in enumerate((0x3f5a5c, 0xb98a45)):
        soft(-.38 + i * .46, D - .78, .6, .42, .16, .34, mat(f'cushion{h}', h, .95), .08 - .15 * i, -.3)
    for x in (-1.42, 1.12):
        box(x - .23, D - .44, .36, x + .23, D - .05, .52, walnut(), .008)
        rod((x, D - .05, 1.5), (x, D - .16, 1.5), .012, brass())
        box(x - .05, D - .062, 1.42, x + .05, D - .0, 1.58, brass(), .004)
        shade(x, D - .17, 1.42, .1, .22, 1, 3.4)
    cyl(1.2, D - .22, .52, .64, .034, mat('glass', 0xb8cfd0, .05))
    box(-1.52, D - .32, .52, -1.34, D - .16, .56, mat('book3', 0xc99a3f, .7), .002, .2)
    strip((-1.85, D - .035, 1.3), (1.85, D - .035, 1.3), 2, 3, (0, D - .1, 9))
    picture(-.15, 1.62, 1.3, .72, 0xe3d5bb, 0x46656a, frame=brass())
    box(1.5, 1.05, .7, 1.97, 3.0, .75, walnut(), .008)
    box(1.52, 1.07, 0, 1.96, 1.12, .7, walnut(), .004)
    box(1.52, 2.35, .06, 1.96, 2.98, .7, walnut(), .008)
    box(1.505, 2.37, .1, 1.52, 2.96, .66, mat('fridgedark', 0x3a2c22, .4), .004)
    screen(2.35, 1.0, .58, 'right', .98, power=4)
    chair(1.3, 1.6, mat('chairteal', 0x3f5a5c, .8), -math.pi / 2 - .35 + math.pi, walnut())
    tablelamp(1.72, 1.3, .75, 1, 2.6, brass())
    box(1.62, 1.7, .75, 1.84, 1.98, .765, mat('paper', 0xf2efe6, .9), 0)
    soft(-1.4, 1.62, .2, .74, .74, .24, mat('hotelchair', 0xb98a45, .95), -.9)
    soft(-1.66, 1.42, .3, .76, .2, .58, mat('hotelchair', 0xb98a45, .95), math.pi / 2 + .5)
    for u, v in ((-.2, -.25), (.25, -.15), (.2, .25), (-.25, .2)):
        cyl(-1.4 + u, 1.62 + v, 0, .22, .016, walnut(), .022)
    for s in (-1, 1):
        drape((s * 1.93, .12), (s * 1.93, .86), .02, 2.9, mat('hotelcurtain', 0xb59a78, .95, tex=('cloth', 0xa58a69, 20, 'xyz')))
        rod((s * 1.93, 0, 2.92), (s * 1.93, .9, 2.92), .014, brass())
    disc(-.1, 2.1, .26)


@wide
def corridor1():  # a public corridor: painted doors, wall lamps between them, a bench under a notice board, a lit case
    shell(mat('terrazzo', 0xc4bdb0, .3, tex=('cloth', 0xb1a99c, 26, 'xyz')))
    dado = mat('dado2', 0x6f8f8c, .5)
    box(-W / 2, D - .014, 0, W / 2, D - .001, 1.12, dado, 0)
    box(-W / 2, D - .03, 1.12, W / 2, D - .001, 1.17, pine(), .004)
    for x in (-W / 2, W / 2 - .014):
        box(x, 0, 0, x + .014, D, 1.12, dado, 0)
        box(x if x < 0 else x - .016, 0, 1.12, x + .03, D, 1.17, pine(), 0)
    line = mat('floorline', 0x5b6462, .3)
    for q in ((-3.3, .3, 3.3, .42), (-3.3, D - .5, 3.3, D - .38), (-3.3, .3, -3.18, D - .38), (3.18, .3, 3.3, D - .38)):
        box(q[0], q[1], 0, q[2], q[3], .003, line, 0)
    for x in (-2.8, 0, 2.8):
        door(x, pine(), .9)
        box(x - .52, D - .035, 2.14, x + .52, D - .01, 2.62, white(), .004)
        box(x - .45, D - .04, 2.2, x + .45, D - .03, 2.56, mat('transom', 0x9fb2b6, .1), 0)
        box(x + .56, D - .03, 1.45, x + .74, D - .005, 1.62, steel(), .004)
    for x in (-2.08, -.7, .7, 2.08):
        sconce(x, 1.86, 1, 3.2)
    for side in ('left', 'right'):
        sconce(0, 1.86, 1, 3.2, side, 3.05)
    box(-1.98, D - .04, 1.27, -.82, D - .012, 1.8, pine(), .006)
    box(-1.94, D - .044, 1.31, -.86, D - .036, 1.76, mat('cork', 0xb98d5c, .95, tex=('cloth', 0xa87c4c, 30, 'xyz')), 0)
    r = random.Random(47)
    for i, (x, z) in enumerate(((-1.88, 1.38), (-1.68, 1.5), (-1.5, 1.35), (-1.3, 1.46), (-1.1, 1.36), (-1.48, 1.62), (-1.1, 1.6))):
        h = (0xf2efe6, 0xe6b83c, 0xf2efe6, 0x9ec7cf, 0xf2efe6, 0xe59a78, 0xd3e0a8)[i]
        box(x, D - .05, z, x + .15, D - .043, z + (.2 if z < 1.55 else .12), mat(f'note{h}', h, .9), 0, 0)
    for z, y in ((.44, .32),):
        for i in range(4):
            box(-2.0, D - .2 - i * .1, z, -.8, D - .115 - i * .1, z + .035, pine(), .006)
        for i in range(2):
            box(-2.0, D - .09, z + .16 + i * .13, -.8, D - .06, z + .26 + i * .13, pine(), .006)
    for x in (-1.85, -.95):
        box(x - .02, D - .5, 0, x + .02, D - .46, .44, black(), 0)
        box(x - .02, D - .1, 0, x + .02, D - .06, .82, black(), 0)
        box(x - .02, D - .5, .4, x + .02, D - .06, .44, black(), 0)
    box(.86, D - .42, 0, 1.94, D - .02, .78, pine(), .01)
    box(.86, D - .42, 1.74, 1.94, D - .02, 1.8, pine(), .006)
    box(.88, D - .06, .78, 1.92, D - .03, 1.74, mat('caseback', 0xe9e4d6, .8), 0)
    for x in (.87, 1.92):
        for y in (D - .41, D - .05):
            box(x - .012, y - .012, .78, x + .012, y + .012, 1.74, pine(), 0)
    box(.88, D - .36, 1.24, 1.92, D - .06, 1.255, mat('glass', 0xb8cfd0, .05), 0)
    for i, (x, z, h, a) in enumerate(((1.02, .78, .3, .07), (1.28, .78, .22, .09), (1.6, .78, .34, .06), (1.8, .78, .2, .05), (1.1, 1.255, .2, .06), (1.4, 1.255, .3, .05), (1.7, 1.255, .22, .08))):
        c = (0xb0643f, 0x4f7480, 0xd8b35c, 0x7a3b3a)[i % 4]
        cyl(x, D - .22, z, z + h, a, mat(f'pot{c}', c, .35), a * .55)
    strip((.92, D - .37, 1.73), (1.88, D - .37, 1.73), 2, 1.6, (1.4, D - .1, .8))
    strip((.92, D - .3, 1.232), (1.88, D - .3, 1.232), 2, .8, (1.4, D - .1, .7))
    for x in (-2.8, 2.8):
        box(x - .17, D - .09, 2.68, x + .17, D - .02, 2.84, mat('exit', 0x8fc79a, .4, lamp=2, power=2.5), .006)
        light('AREA', (x, D - .12, 2.76), 2, 2, (.34, .16), (x, 0, 1.4))
    for x in (-1.75, 1.75):
        box(x - .75, 1.72, .4, x + .75, 2.18, .47, mat('benchtop', 0x3f5a5c, .9), .025)
        for u in (-.6, .6):
            box(x + u - .02, 1.76, 0, x + u + .02, 2.14, .4, black(), .004)
    plant(0, 1.95, 0, 1.2, 471, mat('pot', 0xded8cb, .8))
    plant(-3.15, 2.9, 0, 1.1, 473, mat('pot', 0xded8cb, .8))
    picture(0, 1.45, 1.1, .8, 0xd8c7a2, 0x31505f, 'left', 1.7, brass())
    picture(0, 1.45, 1.1, .8, 0xcfd8d2, 0xa8553a, 'right', 1.9, brass())
    for x in (-2.3, 0, 2.3):
        disc(x, 2.0, .24)


@wide
def shopfloor1():  # an upper sales floor: rails of clothes, tables with folded things, lit shelves, a counter
    shell(mat('shopfloor', 0xb79a74, .4, tex=('tiles', 0x9d815e, (1.2, .16), 'xyz')))
    for n, (x0, x1) in enumerate(((-3.4, -1.3), (1.55, 3.4))):
        w = (x1 - x0) / 3
        box(x0, D - .03, .1, x1, D - .01, 2.35, pine(), 0)
        for i in range(4):
            box(x0 + i * w - .015, D - .4, 0, x0 + i * w + .015, D - .01, 2.35, pine(), .003)
        for j, z in enumerate((.1, .55, 1.0, 1.45, 1.9, 2.32)):
            box(x0, D - .4, z, x1, D - .01, z + .03, pine(), .003)
            if j in (1, 2, 3, 4):
                strip((x0 + .03, D - .39, z - .008), (x1 - .03, D - .39, z - .008), 2, 1.1, ((x0 + x1) / 2, D - .1, z - .4))
            if j < 5:
                for i in range(3):
                    for k in range(2):
                        if (i * 5 + j * 3 + k + n) % 7:
                            pile(x0 + w * (i + .27 + k * .46), D - .2, z + .03, 3 + (i + j + k) % 5, 500 + n * 90 + i * 20 + j * 4 + k, w * .4, .28)
    box(-.95, D - .035, 0, .15, D - .005, 2.25, white(), .008)
    box(-.88, D - .042, .1, .08, D - .034, 2.17, mat('mirror', 0xa9b6b9, .05), 0)
    rod((.3, D - .5, 2.25), (1.45, D - .5, 2.25), .014, steel())
    box(.25, D - .55, 0, .29, D - .01, 2.3, white(), .004)
    box(1.45, D - .55, 0, 1.49, D - .01, 2.3, white(), .004)
    drape((.32, D - .5), (1.05, D - .5), .12, 2.24, mat('fitting', 0x8a4a3f, .95), .066)
    clothes(-3.1, -1.5, 2.65, 61)
    clothes(1.7, 3.1, 2.7, 62, long=.95)
    clothes(.95, 2.1, -3.05, 63, 1.3, .7, 'y')
    clothes(.95, 2.1, 3.08, 64, 1.3, .7, 'y')
    for x, m, s in ((-1.55, oak(), 65), (1.45, oak(), 66)):
        table(x, 1.55, 1.6, .85, .78, m, black(), .05)
        table(x, 1.55, 1.5, .75, .28, m, black(), .03)
        for i in range(4):
            for j in range(2):
                pile(x - .57 + i * .38, 1.37 + j * .37, .78, 2 + (i * 3 + j) % 4, s * 10 + i * 2 + j)
        for i in range(3):
            box(x - .6 + i * .42, 1.3, .28, x - .26 + i * .42, 1.7, .46, mat(f'shoebox{i}', (0xd7c4a0, 0x5d6b62, 0xb4573a)[i], .8), .006)
    box(-.62, 2.35, 0, .72, 2.9, .92, mat('counter', 0xe9e4d9, .5), .01)
    box(-.66, 2.3, .92, .76, 2.94, .97, walnut(), .008)
    for i in range(12):
        box(-.6 + i * .11, 2.335, .05, -.53 + i * .11, 2.352, .88, pine(), .004)
    monitor(.45, 2.62, .97, .36, .26, math.pi, 2, 1.0)
    pile(-.05, 2.6, .97, 3, 67)
    for i, h in enumerate((0xd7c4a0, 0xe9e4d6, 0xb4573a)):
        box(-.52 + i * .02, 2.5 + i * .05, .97, -.34 + i * .02, 2.6 + i * .05, 1.22 - i * .02, mat(f'bag{h}', h, .8), .003)
    for x in (-.35, .4):
        rod((x, 2.6, 2.02), (x, 2.6, H), .004, black())
        cyl(x, 2.6, 1.86, 2.04, .13, brass(), .04)
        ball(x, 2.6, 1.87, .055, mat('bulb1', 0xffffff, lamp=1, power=22))
        light('SPOT', (x, 2.6, 1.85), 50, 1, .04, (x, 2.6, 0), 2.4)
    for x in (-1.12, .19):
        sconce(x, 1.75, 1, 2.6)
    for y in (1.6, 3.0):
        sconce(0, 1.8, 1, 2.4, 'left', y)
        sconce(0, 1.8, 1, 2.4, 'right', y)
    plant(-1.1, 3.5, 0, 1.0, 501, mat('pot', 0xded8cb, .8))
    for y in (1.0, 2.55):
        rail(-3.2, -.2, y, 0, 8, 5)
        rail(.2, 3.2, y, 0, 8, 5)


@wide
def workshop1():  # a workshop: a wall of tools over the bench, a machine with a lit window, crates, tube lamps
    shell(mat('concrete', 0x8f8d87, .7, tex=('cloth', 0x7f7d77, 2.5, 'xyz')), ceiling=mat('rawceiling', 0xc9c7c0, .95), back=mat('brick', 0xcdbfae, .85, tex=('tiles', 0xb3a695, (.28, .085), 'xzy')))
    for y in (1.3, 2.9):
        for x in (-2.25, 0, 2.25):
            tube(x - .85, x + .85, y)
    rod((-3.5, 3.65, 2.72), (3.5, 3.65, 2.72), .11, steel())
    for x in (-2.6, -.4, 1.8):
        rod((x, 3.65, 2.72), (x, 3.65, H), .012, steel())
    wood = mat('benchwood', 0xb98f5f, .6, tex=('wood', 0x8f6a44, 2.2, 'zxy'))
    iron = plastic(0x3f5f6b)
    box(-3.4, D - .72, .84, .75, D - .04, .92, wood, .008)
    for x in (-3.35, -2.0, -.7, .66):
        for y in (D - .68, D - .12):
            box(x - .035, y - .035, 0, x + .035, y + .035, .84, iron, .003)
    for i, x in enumerate((-2.9, -.25)):
        box(x - .3, D - .7, .12, x + .3, D - .1, .82, iron, .008)
        for j in range(4):
            box(x - .28, D - .715, .15 + j * .165, x + .28, D - .7, .3 + j * .165, plastic(0xb4472f), .005)
            rod((x - .1, D - .73, .26 + j * .165), (x + .1, D - .73, .26 + j * .165), .008, steel())
    box(-1.75, D - .6, .2, -.85, D - .15, .24, wood, .004)
    for i, h in enumerate((0xb8925f, 0x3f6a8c)):
        box(-1.7 + i * .43, D - .55, .24, -1.32 + i * .43, D - .2, .5, plastic(h), .01)
    box(-3.3, D - .035, 1.15, .65, D - .01, 2.2, mat('pegs', 0xe2d9c4, .8, tex=('check', 0xd8ceb7, .05)), .004)
    r, red, dark = random.Random(71), plastic(0xb4472f), plastic(0x33383d)
    for i in range(11):
        x, top = -3.12 + i * .15, 2.08
        h = .2 + .022 * i
        rod((x, D - .05, top), (x, D - .05, top - h), .012, steel())
        ball(x, D - .05, top - h, .026, steel())
        ball(x, D - .05, top, .024, steel())
    for i in range(6):
        x = -3.1 + i * .17
        rod((x, D - .055, 1.62), (x, D - .055, 1.46), .02, (red, plastic(0xe6b83c))[i % 2])
        rod((x, D - .055, 1.46), (x, D - .055, 1.27), .007, steel())
    for i in range(3):
        x = -1.85 + i * .24
        rod((x, D - .055, 1.64), (x, D - .055, 1.3), .015, pine())
        box(x - .075, D - .085, 1.6, x + .075, D - .035, 1.67, dark, .006)
    for i in range(2):
        z = 1.98 - i * .3
        box(-1.3, D - .05, z - .12, -.72 + i * .08, D - .04, z, steel(), 0)
        box(-1.46, D - .07, z - .14, -1.28, D - .035, z + .03, wood, .015)
    for i in range(4):
        x, a = -.42 + i * .26, .05 + .012 * i
        bpy.ops.mesh.primitive_torus_add(major_radius=a + .03, minor_radius=.013, location=(x, D - .06, 1.93), rotation=(math.pi / 2, 0, 0))
        give(bpy.context.object, (dark, plastic(0xc4683a))[i % 2], True)
    box(-1.12, D - .19, 1.36, .6, D - .035, 1.39, wood, .004)
    for i in range(10):
        c = (0xd8cdb6, 0xb4472f, 0x5f7f86, 0xe6b83c, 0x7d8790)[i % 5]
        cyl(-1.02 + i * .17, D - .12, 1.39, 1.5 + (i * 7 % 4) * .025, .05, plastic(c))
    strip((-1.1, D - .17, 1.35), (.58, D - .17, 1.35), 2, 2.4)
    reading(-2.35, D - .3, .92, power=6, reach=.32, m=red)
    reading(.42, D - .3, .92, power=6, reach=-.3, m=red)
    box(-1.75, D - .5, .92, -1.2, D - .28, .97, wood, .004, .12)
    rack(.98, 3.42, 2.2, 5, 73)
    box(-2.55, 1.35, .82, -.15, 2.2, .9, wood, .01)
    for x in (-2.45, -.25):
        for y in (1.43, 2.12):
            box(x - .045, y - .045, 0, x + .045, y + .045, .82, wood, .005)
    box(-2.5, 1.42, .2, -.2, 2.13, .23, wood, .004)
    for i, (x, h, w) in enumerate(((-2.3, 0xb8925f, .45), (-1.75, 0x3f6a8c, .4), (-1.2, 0x7d8790, .5), (-.65, 0xc4683a, .36))):
        box(x, 1.5, .23, x + w, 2.0, .47 + (i % 2) * .08, plastic(h), .012)
    box(-.52, 1.28, .9, -.3, 1.56, .97, iron, .01)
    for y in (1.26, 1.36):
        box(-.55, y - .02, .95, -.27, y + .025, 1.07, iron, .008)
    rod((-.41, 1.12, 1.0), (-.41, 1.36, 1.0), .016, steel())
    rod((-.51, 1.12, 1.0), (-.31, 1.12, 1.0), .01, steel())
    for i in range(4):
        box(-2.0 + i * .02, 1.6 + i * .09, .9, -1.1 + i * .02, 1.675 + i * .09, .94, pine(), .003, .04)
    box(-2.4, 1.55, .9, -2.12, 1.75, 1.0, red, .015)
    rod((-2.4, 1.65, 1.06), (-2.12, 1.65, 1.06), .012, dark)
    for x in (-2.38, -2.14):
        rod((x, 1.65, .99), (x, 1.65, 1.06), .008, dark)
    body = plastic(0xd5d8d3)
    box(1.35, 1.5, .1, 2.95, 2.55, 1.85, body, .03)
    box(1.4, 1.55, 0, 2.9, 2.5, .1, dark, 0)
    box(1.33, 1.485, .1, 2.97, 1.52, .5, iron, .01)
    box(1.48, 1.488, .78, 2.38, 1.51, 1.58, dark, .02)
    box(1.53, 1.482, .83, 2.33, 1.49, 1.53, mat('machinewindow', 0x9fb8b4, .2, lamp=2, power=2.6, tex=('cloth', 0x4f6a66, 3, 'xzy')), 0)
    light('AREA', (1.93, 1.45, 1.18), 12, 2, (.8, .7), (1.93, 0, .3))
    rod((2.42, 1.46, 1.0), (2.42, 1.46, 1.36), .014, steel())
    box(2.52, 1.46, 1.0, 2.86, 1.5, 1.5, dark, .01)
    box(2.55, 1.452, 1.24, 2.83, 1.46, 1.46, mat('panelscreen', 0xb4c2cf, .3, lamp=2, power=5, tex=('cloth', 0x31465f, 8, 'xzy')), 0)
    for i in range(6):
        ball(2.58 + (i % 3) * .11, 1.455, 1.15 - (i // 3) * .08, .02, (red, plastic(0xe6b83c), plastic(0x5b7a58))[i % 3])
    cyl(2.75, 2.35, 1.85, 2.05, .04, steel())
    for i, h in enumerate((0x5b7a58, 0xe6b83c, 0xb4472f)):
        cyl(2.75, 2.35, 2.0 + i * .06, 2.055 + i * .06, .045, plastic(h))
    for x in (.45, .75):
        cyl(x, 1.9 + (x - .45), 0, .62, .19, plastic(0x3f6a8c if x < .5 else 0xc4683a))
        cyl(x, 1.9 + (x - .45), .62, .64, .2, steel())
    box(3.24, 1.35, 1.3, 3.49, 1.95, 1.95, red, .015)
    box(3.225, 1.38, 1.33, 3.245, 1.92, 1.92, red, .006)
    rod((3.21, 1.45, 1.55), (3.21, 1.45, 1.7), .01, steel())
    picture(0, 1.35, .8, .6, 0xe2d9c4, 0x3f5f6b, 'left', 1.6, steel())
    for side in ('left', 'right'):
        sconce(0, 1.95, 1, 1.1, side, 2.9)


# ---- baking
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    LIGHTS.clear()


def stage():
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    try:
        p = bpy.context.preferences.addons['cycles'].preferences
        p.compute_device_type = 'METAL'
        p.get_devices()
        for d in p.devices:
            d.use = True
        s.cycles.device = 'GPU'
    except Exception as e:
        print('no graphics card for baking:', e)
    c = bpy.data.cameras.new('c')
    c.sensor_fit, c.angle_x, c.clip_start = 'HORIZONTAL', 2 * math.atan(W / 2 / EYE), .1
    o = bpy.data.objects.new('c', c)
    o.location, o.rotation_euler = (0, -EYE, H / 2), (math.pi / 2, 0, 0)
    bpy.context.collection.objects.link(o)
    s.camera = o
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[1].default_value = 0
    s.render.pixel_aspect_x = W / H * PY / PX
    s.view_settings.view_transform = 'Raw'
    s.render.image_settings.file_format, s.render.image_settings.color_depth = 'OPEN_EXR', '32'
    s.cycles.max_bounces, s.cycles.diffuse_bounces, s.cycles.sample_clamp_indirect = 8, 6, 8
    return s


def shoot(s, what, scale, samples, soften=1.5, clean=False):
    for m in MATS.values():
        m.show(what)
    for q, lamp, power in LIGHTS:
        q.energy = power if lamp == what else 0
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = PX * scale, PY * scale, 100
    s.cycles.samples, s.cycles.use_denoising, s.cycles.pixel_filter_type, s.cycles.filter_width = samples, clean, 'BLACKMAN_HARRIS', soften
    s.render.filepath = f = TMP
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f, check_existing=False)
    im.colorspace_settings.name = 'Non-Color'
    a = np.empty(PX * scale * PY * scale * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    a = a.reshape(PY * scale, PX * scale, 4)[..., :3]
    return a.reshape(PY, scale, PX, scale, 3).mean((1, 3)) if scale > 1 else a


def save(name, a):
    im = bpy.data.images.new('o', PX, PY, alpha=False, float_buffer=False)
    im.colorspace_settings.name = 'Non-Color'
    q = np.ones((PY, PX, 4), np.float32)
    q[..., :3] = np.clip(a, 0, 1)
    im.pixels.foreach_set(q.ravel())
    im.filepath_raw, im.file_format = os.path.join(OUT, name + '.png'), 'PNG'
    im.save()
    bpy.data.images.remove(im)


os.makedirs(OUT, exist_ok=True)
for name, (make, W) in ROOMS.items():
    if wanted and name not in wanted:
        continue
    clear()
    make()
    s = stage()
    paint, depth = shoot(s, 'paint', 2, 16), shoot(s, 'depth', 1, 1, .01)
    grey, lamps = np.maximum(paint, .04), []
    for k in range(3):
        r = shoot(s, k, 1, 64 if FAST else 256, clean=True)
        l = (r / grey).mean(2)
        print(name, 'lamp', k, 'mean', round(float(l.mean()), 3))
        lamps.append(np.sqrt(l / max(float(np.minimum(l, l.mean() * RANGE).mean()), 1e-6) / RANGE))
    save(name + '-paint', np.sqrt(paint))
    save(name + '-lamps', np.stack(lamps, 2))
    save(name + '-depth', depth)
    print('baked', name)
os.path.exists(TMP) and os.remove(TMP)
