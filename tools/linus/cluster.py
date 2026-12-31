"""Four DGX Sparks in a small rack on the desk upstairs, wired as NVIDIA describes it: one QSFP cable from each to a switch.

It is not in Linus Ekenstam's model. The rack follows a photograph, the Spark the measures and the rear panel of its user guide.
In the frame of the rack x runs to the right as seen from behind, y to the front and z up, in metres. Everything after place() is in the frame of the model.
"""
import math, random
import bmesh, bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon
from shapes import box, edit, shape, slab
from surfaces import plain

SPOT, TURN, DESK, FLOOR = (12.15, 1.25), math.radians(-11), 3.372, 2.612
WIDE, HIGH, DEEP, BAR = 0.204, 0.332, 0.250, 0.024
SPARK, BODY, FOOT, PITCH = 0.150, 0.0447, 0.0058, 0.0585
FACE, BACK = 0.1165, -0.0335
FEET = 0.006
PORTS = {'button': 0.0162, 'power': 0.0237, 'usb1': 0.0311, 'usb2': 0.0386, 'usb3': 0.0460, 'hdmi': 0.0623, 'ethernet': 0.0830, 'qsfp1': 0.1060, 'qsfp2': 0.1250}
PORT_HEIGHT = 0.0183
COLOURS = {
    'gold': (0.62, 0.485, 0.315), 'foam': (0.60, 0.475, 0.315), 'pocket': (0.10, 0.075, 0.048), 'aluminium': (0.62, 0.62, 0.61), 'smoked': (0.010, 0.010, 0.012), 'black': (0.016, 0.016, 0.017), 'hole': (0.004, 0.004, 0.004), 'white': (0.78, 0.785, 0.78), 'cable': (0.013, 0.013, 0.014), 'blue cable': (0.055, 0.16, 0.36),
    'plug': (0.55, 0.55, 0.54), 'label': (0.006, 0.006, 0.006), 'logo': (0.18, 0.47, 0.0), 'letters': (0.80, 0.80, 0.80), 'tab': (0.10, 0.30, 0.03), 'green led': (0.05, 1.0, 0.16), 'amber led': (1.0, 0.36, 0.02), 'grey': (0.20, 0.205, 0.21),
}
parts, paint = [], {}


def matter(name):
    """The material of a part of the cluster, made once."""
    if name not in paint: paint[name] = plain('cluster ' + name, COLOURS[name])
    return paint[name]


def add(o, soft=0.0, segments=2):
    """Keeps a part. soft: how far its edges are rounded."""
    o.name = 'Cluster • ' + o.name
    if soft: edit(o, lambda bm: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=soft, segments=segments, affect='EDGES', profile=0.5, clamp_overlap=True))
    for q in o.data.polygons: q.use_smooth = bool(soft)
    if soft: o.modifiers.new('n', 'WEIGHTED_NORMAL').keep_sharp = False
    parts.append(o); return o


def block(name, x, y, z, material, soft=0.0, segments=2):
    """A box between two values on each axis."""
    return add(box(name, x, y, z, matter(material)), soft, segments)


def rounded(wide, high, r, at=(0, 0), n=6):
    """The outline of a rectangle with round corners. r of half the width makes it a stadium."""
    P = []
    for cx, cz, a in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)): P += [(at[0] + cx * (wide / 2 - r) + r * math.cos((a + k / n) * math.pi / 2), at[1] + cz * (high / 2 - r) + r * math.sin((a + k / n) * math.pi / 2)) for k in range(n + 1)]
    return P


def sheet(name, outline, holes, y, material, front=True):
    """An upright sheet with holes that faces the front, or the back."""
    loops = [[Vector((x, z, 0)) for x, z in L] for L in (outline, *holes)]; P = [p for L in loops for p in L]; o = shape(name, [(p.x, y, p.y) for p in P], [tuple(t) for t in tessellate_polygon(loops)], matter(material)); way = Vector((0, 1 if front else -1, 0))
    edit(o, lambda bm: [q.normal_flip() for q in bm.faces if q.normal.dot(way) < 0]); return add(o)


def tunnel(name, outline, y0, y1, material, inward=False):
    """The wall along an outline from y0 to y1."""
    n = len(outline); o = shape(name, [(x, y, z) for y in (y0, y1) for x, z in outline], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], matter(material)); mid = Vector((sum(p[0] for p in outline) / n, 0, sum(p[1] for p in outline) / n))
    edit(o, lambda bm: [q.normal_flip() for q in bm.faces if (q.normal.dot(q.calc_center_median() * Vector((1, 0, 1)) - mid) < 0) != inward]); add(o)
    for q in o.data.polygons: q.use_smooth = True
    return o


def dots(name, places, r, y, material, sides=10, thick=0.0004, axis='y'):
    """Many small discs as one part: screw holes, screws, lights."""
    V, F = [], []
    for at in places:
        k = len(V); ring = [(math.cos(i * math.tau / sides) * r, math.sin(i * math.tau / sides) * r) for i in range(sides)]
        for t in (0, thick): V += [(at[0] + a, y + t, at[1] + b) if axis == 'y' else (at[0] + a, at[1] + b, y + t) for a, b in ring]
        F += [tuple(range(k, k + sides)), tuple(range(k + sides, k + 2 * sides))] + [(k + i, k + (i + 1) % sides, k + sides + (i + 1) % sides, k + sides + i) for i in range(sides)]
    return add(shape(name, V, F, matter(material)))


def smooth(points, step=0.008):
    """A soft curve through points, with one place every few millimetres."""
    P = [Vector(p) for p in points]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        n = max(2, math.ceil((c - b).length / step))
        for i in range(n): t = i / n; out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-2]]


def cable(name, points, r, material, sides=8):
    """A round cable along a soft curve."""
    L = smooth(points); V, F = [], []; up = Vector((0.123, 0.31, 0.94)).normalized()
    for i, p in enumerate(L):
        way = (L[min(i + 1, len(L) - 1)] - L[max(i - 1, 0)]).normalized(); a = (up - way * up.dot(way)).normalized(); b = way.cross(a); up = a
        V += [p + (a * math.cos(k * math.tau / sides) + b * math.sin(k * math.tau / sides)) * r for k in range(sides)]
    for i in range(len(L) - 1): F += [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k) for k in range(sides)]
    F += [tuple(range(sides))[::-1], tuple(range(len(V) - sides, len(V)))]; o = add(shape(name, V, F, matter(material)))
    for q in o.data.polygons: q.use_smooth = len(q.vertices) == 4
    return o


def words(text, size, material):
    """Flat letters, lying in x and y with their middle at nought."""
    c = bpy.data.curves.new('words', 'FONT'); c.body, c.size, c.align_x, c.align_y, c.offset, c.resolution_u = text, size, 'CENTER', 'CENTER', size * 0.018, 3; t = bpy.data.objects.new('words', c); bpy.context.scene.collection.objects.link(t); bpy.context.view_layer.update()
    m = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); m.materials.clear(); m.materials.append(matter(material)); o = bpy.data.objects.new('words', m); bpy.context.scene.collection.objects.link(o); return o


def label(x, z, y):
    """The black tab in the left handle: the mark on top, the name running down."""
    sheet('label', rounded(0.0125, 0.0370, 0.0022, (x, z)), [], y, 'label'); tunnel('label rim', rounded(0.0125, 0.0370, 0.0022, (x, z)), y - 0.004, y, 'label')
    o = words('NVIDIA', 0.0066, 'letters'); o.data.transform(Matrix(((0, -1, 0, x), (0, 0, 1, y + 0.0002), (-1, 0, 0, z - 0.0042), (0, 0, 0, 1)))); add(o); lid = lambda a: 0.0024 * math.sin(a) ** 2
    top = z + 0.0128; sheet('mark', [(x - 0.0033, top - 0.0030), (x + 0.0033, top - 0.0030), (x + 0.0033, top + 0.0030), (x - 0.0033, top + 0.0030)], [], y + 0.0002, 'logo')
    eye = [(x + 0.0029 * math.cos(a), top + math.copysign(lid(a), math.sin(a))) for a in np.linspace(0, math.tau, 24, endpoint=False)]; sheet('eye', eye, [], y + 0.0004, 'label'); sheet('iris', rounded(0.0026, 0.0026, 0.00129, (x, top)), [], y + 0.0006, 'logo'); sheet('pupil', rounded(0.0011, 0.0011, 0.00054, (x, top)), [], y + 0.0008, 'label')


def spark(low):
    """One Spark that stands on the height low: metal foam in front and behind, a handle on either side."""
    mid = low + FOOT + BODY / 2; outer = rounded(SPARK, BODY, 0.0035, (0, mid)); inner = rounded(SPARK - 0.0036, BODY - 0.0036, 0.0026, (0, mid)); left, right = 0.0615, -0.0615; grip = lambda x, k=0.0: rounded(0.0185 + k, 0.0385 + k, (0.0185 + k) / 2 - 1e-5, (x, mid))
    tunnel('case', outer, BACK, FACE, 'gold'); sheet('front rim', outer, [inner], FACE, 'gold'); sheet('front foam', inner, [grip(left, 0.0022), grip(right, 0.0022)], FACE - 0.0004, 'foam'); block('foot', (-0.056, 0.056), (BACK + 0.012, FACE - 0.012), (low, low + FOOT + 0.001), 'black', 0.0015)
    for x in (left, right): sheet('grip rim', grip(x, 0.0022), [grip(x)], FACE + 0.0004, 'gold'); tunnel('grip edge', grip(x, 0.0022), FACE - 0.001, FACE + 0.0004, 'gold'); tunnel('grip', grip(x), FACE - 0.020, FACE + 0.0004, 'gold', True); sheet('grip floor', grip(x), [], FACE - 0.020, 'pocket')
    label(left - 0.0026, mid, FACE - 0.0006)
    at = lambda k: PORTS[k] - SPARK / 2; row = low + PORT_HEIGHT; panel = rounded(0.1285, 0.0150, 0.0036, (-0.0003, row)); sheet('rear rim', outer, [inner], BACK, 'gold', False); sheet('rear foam', inner, [panel], BACK + 0.0004, 'foam', False); sheet('panel', panel, [], BACK + 0.0006, 'black', False); rear = lambda x, w, h, r, what='hole', y=0.0: sheet('port', rounded(w, h, r, (x, row)), [], BACK + y, what, False)
    rear(at('button'), 0.0034, 0.0092, 0.0016, 'plug')
    for k in ('power', 'usb1', 'usb2', 'usb3'): rear(at(k), 0.0036, 0.0094, 0.0017)
    rear(at('hdmi'), 0.0152, 0.0058, 0.0012); rear(at('ethernet'), 0.0130, 0.0096, 0.0006)
    for k in ('qsfp1', 'qsfp2'): rear(at(k), 0.0186, 0.0096, 0.0005, 'plug'); rear(at(k), 0.0170, 0.0080, 0.0004, 'hole', -0.0003)
    dots('rear lights', [(at('ethernet') - 0.0045, row + 0.0058)], 0.0007, BACK - 0.0006, 'green led', 8); dots('rear lights', [(at('ethernet') + 0.0045, row + 0.0058)], 0.0007, BACK - 0.0006, 'amber led', 8)


def network(low):
    """The white switch below: slanted slots in front, four QSFP cages behind. Returns where the cages open."""
    x, y0, y1, z0, z1 = 0.0735, -0.070, 0.112, low, low + 0.038; o = add(slab('switch', [(-x, y, z) for y, z in ((y0, z0), (y1, z0), (y1, z1 - 0.016), (y1 - 0.016, z1), (y0, z1))], (2 * x, 0, 0), matter('white')), 0.0022); s = math.sqrt(0.5)
    for i in range(13): c = -0.060 + i * 0.010; P = [(-0.0045, -0.0072), (-0.0015, -0.0072), (0.0045, 0.0072), (0.0015, 0.0072)]; add(shape('slot', [(c + a, y1 - 0.008 - b * s + 0.0002, z1 - 0.008 + b * s + 0.0002) for a, b in P], [(0, 1, 2, 3)], matter('hole')))
    dots('switch lights', [(0.058 - i * 0.006, z0 + 0.0075) for i in range(5)], 0.0009, y1, 'green led', 8); L = [(-0.044 + i * 0.0215, z0 + 0.013) for i in range(4)]
    for a, b in L: sheet('cage', rounded(0.0196, 0.0104, 0.0005, (a, b)), [], y0 - 0.0003, 'plug', False); sheet('cage hole', rounded(0.0176, 0.0084, 0.0004, (a, b)), [], y0 - 0.0006, 'hole', False)
    dots('switch lights', [(a, z0 + 0.0215) for a, _ in L], 0.0008, y0 - 0.0006, 'green led', 8); return [(a, y0, b) for a, b in L]


def rack():
    """The frame: two rings with threaded holes, posts, smoked sides, a slotted lid and two handles."""
    w, h, low = WIDE / 2, HIGH, FEET
    for y0, y1, sign in ((DEEP / 2 - 0.006, DEEP / 2, 1), (-DEEP / 2, -DEEP / 2 + 0.006, -1)):
        outer, inner = rounded(WIDE, h, 0.0025, (0, low + h / 2), 3), rounded(WIDE - 2 * BAR, h - 2 * BAR, 0.0015, (0, low + h / 2), 3); front = y1 if sign > 0 else y0
        sheet('ring', outer, [inner], front, 'aluminium', sign > 0); sheet('ring back', outer, [inner], y0 if sign > 0 else y1, 'aluminium', sign < 0); tunnel('ring edge', outer, y0, y1, 'aluminium'); tunnel('ring bore', inner, y0, y1, 'aluminium', True)
        across = [(-w + BAR / 2 + 0.019 + i * 0.0158, z) for i in range(10) for z in (low + BAR / 2, low + h - BAR / 2)]; along = [(x, low + BAR / 2 + 0.0205 + i * 0.0157) for i in range(18) for x in (-w + BAR / 2, w - BAR / 2)]; face = front if sign > 0 else front - 0.0004
        dots('holes', across + along, 0.0022, face, 'hole', 12); corner = [(sx * (w - 0.0075 - k * 0.0085), low + h / 2 + sz * (h / 2 - 0.0160 + k * 0.0085)) for sx in (-1, 1) for sz in (-1, 1) for k in (0, 1)]
        dots('screws', corner, 0.0036, face, 'plug', 14, 0.0006); dots('screw slots', corner, 0.0014, face + (0.0004 if sign > 0 else -0.0004), 'hole', 6)
    for sx in (-1, 1):
        for sz in (0, 1): z = low + 0.002 + sz * (h - 0.018); block('rail', tuple(sorted((sx * (w - 0.001), sx * (w - 0.015)))), (-DEEP / 2 + 0.006, DEEP / 2 - 0.006), (z, z + 0.014), 'aluminium', 0.0008, 1)
        block('side', tuple(sorted((sx * (w - 0.0022), sx * (w - 0.0052)))), (-DEEP / 2 + 0.006, DEEP / 2 - 0.006), (low + 0.016, low + h - 0.016), 'smoked')
        c = sx * 0.078; top = low + h; arch = [(-0.098, 0), (-0.098, 0.012), (-0.094, 0.019), (-0.070, 0.036), (-0.064, 0.038), (0.064, 0.038), (0.070, 0.036), (0.094, 0.019), (0.098, 0.012), (0.098, 0), (0.078, 0), (0.078, 0.009), (0.062, 0.022), (0.056, 0.024), (-0.056, 0.024), (-0.062, 0.022), (-0.078, 0.009), (-0.078, 0)]
        add(slab('handle', [(c - 0.0095, a, top + b) for a, b in arch], (0.019, 0, 0), matter('aluminium')), 0.0022, 3)
        for y in (0.0981, -0.0985): dots('handle bolt', [(c, top + 0.0085)], 0.0062, y, 'plug', 20, 0.0012); dots('handle hex', [(c, top + 0.0085)], 0.0030, y + (0.0010 if y > 0 else -0.0004), 'hole', 6)
    block('lid', (-w + 0.004, w - 0.004), (-DEEP / 2 + 0.006, DEEP / 2 - 0.006), (low + h - 0.004, low + h - 0.001), 'black'); block('floor', (-w + 0.004, w - 0.004), (-DEEP / 2 + 0.006, DEEP / 2 - 0.006), (low + 0.018, low + 0.021), 'black')
    for i in range(12):
        for x0, x1 in ((-0.060, -0.004), (0.004, 0.060)): y = -0.088 + i * 0.016; add(shape('lid slot', [(x0, y, low + h - 0.0006), (x1, y, low + h - 0.0006), (x1, y + 0.005, low + h - 0.0006), (x0, y + 0.005, low + h - 0.0006)], [(0, 1, 2, 3)], matter('hole')))
    dots('feet', [(sx * 0.085, sy * 0.105) for sx in (-1, 1) for sy in (-1, 1)], 0.008, 0, 'black', 14, FEET, 'z')


def place(p):
    """From the frame of the rack to that of the model."""
    x, y, z = p; c, s = math.cos(TURN), math.sin(TURN); return Vector((SPOT[0] + x * c - y * s, SPOT[1] + x * s + y * c, DESK + z))


def fan(i, n, wide):
    """Where the i-th of n things lies in a row."""
    return (i - (n - 1) / 2) * wide


def wiring(cages, floors):
    """All cables. Power and network leave over the back of the desk to the floor behind it, the picture goes to the monitor."""
    rnd = random.Random(8); wobble = lambda k=0.004: rnd.uniform(-k, k); edge = 0.85; runs = []
    for i, low in enumerate(floors):
        row = low + PORT_HEIGHT; at = lambda k: PORTS[k] - SPARK / 2
        x, (cx, cy, cz) = at('qsfp1'), cages[i]; block('qsfp plug', (x - 0.0082, x + 0.0082), (BACK - 0.016, BACK + 0.001), (row - 0.0039, row + 0.0039), 'plug', 0.0006, 1); block('qsfp boot', (x - 0.0078, x + 0.0078), (BACK - 0.036, BACK - 0.015), (row - 0.0044, row + 0.0044), 'black', 0.0016); block('qsfp tab', (x - 0.0055, x + 0.0055), (BACK - 0.060, BACK - 0.020), (row + 0.0050, row + 0.0060), 'tab', 0.0004, 1)
        block('qsfp plug', (cx - 0.0082, cx + 0.0082), (cy - 0.016, cy + 0.001), (cz - 0.0039, cz + 0.0039), 'plug', 0.0006, 1); block('qsfp boot', (cx - 0.0078, cx + 0.0078), (cy - 0.034, cy - 0.015), (cz - 0.0044, cz + 0.0044), 'black', 0.0016); out = -0.132 - 0.012 * i
        cable('qsfp cable', [(x, BACK - 0.034, row), (x + 0.002, BACK - 0.060, row - 0.001), (x + 0.012 + 0.004 * i, out, row - 0.020), (x + 0.014 + 0.004 * i, out - 0.006, (row + cz) / 2), (cx + 0.006, out + 0.004, cz + 0.012), (cx + 0.001, cy - 0.052, cz + 0.001), (cx, cy - 0.032, cz)], 0.0030, 'cable', 10)
        x = at('ethernet'); block('network plug', (x - 0.0056, x + 0.0056), (BACK - 0.012, BACK + 0.001), (row - 0.0040, row + 0.0040), 'grey', 0.0006, 1); block('network boot', (x - 0.0045, x + 0.0045), (BACK - 0.028, BACK - 0.011), (row - 0.0038, row + 0.0038), 'blue cable', 0.0014); runs.append(('blue cable', 0.0027, i, (x, BACK - 0.027, row)))
        x = at('power'); block('power plug', (x - 0.0034, x + 0.0034), (BACK - 0.024, BACK + 0.001), (row - 0.0062, row + 0.0062), 'black', 0.0016); runs.append(('cable', 0.0023, i, (x, BACK - 0.023, row)))
    x, row = PORTS['hdmi'] - SPARK / 2, floors[3] + PORT_HEIGHT; block('picture plug', (x - 0.0100, x + 0.0100), (BACK - 0.034, BACK + 0.001), (row - 0.0056, row + 0.0056), 'black', 0.0016); picture = (x, BACK - 0.033, row)
    for o in parts: o.data.transform(Matrix.LocRotScale(Vector((SPOT[0], SPOT[1], DESK)), Matrix.Rotation(TURN, 3, 'Z'), None))
    drop = 12.03; bricks = [(11.985 + i * 0.104, 0.585) for i in range(4)]; box_x, box_y = 11.70, 0.66
    for material, r, i, start in runs:
        blue = material != 'cable'; lane = drop + (0.030 if blue else 0.0) + fan(i, 4, 0.0066); s = place(start); back = place((start[0], start[1] - 0.045 - 0.006 * i, start[2] - 0.004)); lie = DESK + r
        path = [s, back, place((start[0] - 0.006 + wobble(), -0.158 - 0.005 * i, (start[2] + 0.02) * 0.5)), (lane + 0.012 + wobble(), 1.040 + wobble(), lie + 0.004), (lane + wobble(0.002), 0.955, lie), (lane, edge + 0.018, lie), (lane, edge - 0.010, DESK - 0.004), (lane + wobble(0.002), edge - 0.020, DESK - 0.12), (lane + wobble(), edge - 0.034 + wobble(), 3.02)]
        if blue: path += [(lane - 0.03, 0.80, 2.80), (lane - 0.10 - 0.01 * i, 0.775, 2.665), (box_x + 0.12, 0.765 - 0.006 * i, FLOOR + 0.006), (box_x + fan(i, 4, 0.0165), 0.752, FLOOR + 0.010), (box_x + fan(i, 4, 0.0165), box_y + 0.060, FLOOR + 0.0105)]
        else: bx, by = bricks[i]; path += [(lane + (bx - lane) * 0.25, 0.80, 2.76), (lane + (bx - lane) * 0.7, 0.785, 2.655), (bx + 0.004, 0.745, FLOOR + 0.010), (bx, by + 0.092, FLOOR + 0.0135)]
        cable('network cable' if blue else 'power cable', path, r, material)
    for y, z, flat in ((0.965, DESK + 0.004, True), (0.826, 3.13, False)): o = box('tie', (drop - 0.017, drop + 0.047), (y - 0.006, y + 0.006) if flat else (y - 0.0065, y + 0.0065), (z - 0.0048, z + 0.0052) if flat else (z - 0.006, z + 0.006), matter('black')); add(o, 0.002)
    cable('picture cable', [place(picture), place((picture[0] + 0.004, picture[1] - 0.05, picture[2] - 0.006)), place((picture[0] + 0.035, -0.150, 0.16)), (12.27, 1.055, DESK + 0.05), (12.36, 0.985, DESK + 0.004), (12.52, 0.925, DESK + 0.0035), (12.68, 0.915, DESK + 0.006), (12.735, 0.925, DESK + 0.07), (12.74, 0.950, DESK + 0.17), (12.74, 0.968, DESK + 0.225)], 0.0034, 'cable', 10); block('picture plug', (12.729, 12.751), (0.957, 0.991), (DESK + 0.222, DESK + 0.250), 'black', 0.002)
    behind_desk(bricks, box_x, box_y, wobble)


def behind_desk(bricks, box_x, box_y, wobble):
    """Four power supplies, the socket strip they hang on, a small network switch, and the sockets in the wall."""
    strip_y, strip = 0.415, (11.86, 12.44); block('strip', strip, (strip_y - 0.026, strip_y + 0.026), (FLOOR, FLOOR + 0.040), 'white', 0.006, 3); sockets = [11.915 + i * 0.112 for i in range(5)]
    dots('sockets', [(x, strip_y) for x in sockets], 0.0195, FLOOR + 0.0400, 'grey', 24, 0.0004, 'z'); dots('strip light', [(12.425, strip_y)], 0.004, FLOOR + 0.0400, 'amber led', 10, 0.0008, 'z')
    for i, (x, y) in enumerate(bricks):
        block('supply', (x - 0.036, x + 0.036), (y - 0.074, y + 0.074), (FLOOR, FLOOR + 0.029), 'black', 0.005, 3); dots('supply light', [(x + 0.022, y + 0.060)], 0.0012, FLOOR + 0.0290, 'green led', 8, 0.0004, 'z'); block('supply plug', (x - 0.0055, x + 0.0055), (y + 0.072, y + 0.094), (FLOOR + 0.0085, FLOOR + 0.0185), 'black', 0.002)
        s = sockets[i]; dots('mains plug', [(s, strip_y)], 0.0180, FLOOR + 0.040, 'black', 20, 0.026, 'z'); cable('mains cable', [(s, strip_y, FLOOR + 0.064), (s + 0.002, strip_y + 0.006, FLOOR + 0.082), (s + (x - s) * 0.4 + wobble(), strip_y + 0.045, FLOOR + 0.079), (x + wobble(), y - 0.106, FLOOR + 0.034), (x, y - 0.090, FLOOR + 0.0145), (x, y - 0.072, FLOOR + 0.0145)], 0.0036, 'cable')
    s = sockets[4]; block('switch supply', (s - 0.024, s + 0.024), (strip_y - 0.024, strip_y + 0.024), (FLOOR + 0.040, FLOOR + 0.082), 'black', 0.004)
    cable('switch power', [place((0.062, -0.069, FEET + 0.040)), place((0.063, -0.100, FEET + 0.036)), (12.235, 1.020, DESK + 0.004), (12.215, 0.930, DESK + 0.0025), (12.205, 0.872, DESK + 0.0030), (12.202, 0.838, DESK - 0.022), (12.203, 0.826, DESK - 0.10), (12.208, 0.818, 3.05), (12.30, 0.80, 2.78), (12.415, 0.70, 2.632), (12.425, 0.55, 2.622), (12.40, 0.462, 2.640), (s, strip_y + 0.026, FLOOR + 0.060), (s, strip_y + 0.022, FLOOR + 0.060)], 0.0021, 'cable')
    block('network box', (box_x - 0.052, box_x + 0.052), (box_y - 0.044, box_y + 0.044), (FLOOR, FLOOR + 0.024), 'grey', 0.0025); dots('network lights', [(box_x + fan(i, 4, 0.0165) + 0.004, box_y + 0.030) for i in range(4)], 0.0012, FLOOR + 0.0240, 'green led', 8, 0.0004, 'z'); dots('network lights', [(box_x + fan(i, 4, 0.0165) - 0.002, box_y + 0.030) for i in range(4)], 0.0012, FLOOR + 0.0240, 'amber led', 8, 0.0004, 'z')
    for i in range(4): x = box_x + fan(i, 4, 0.0165); block('network plug', (x - 0.0056, x + 0.0056), (box_y + 0.043, box_y + 0.060), (FLOOR + 0.0065, FLOOR + 0.0145), 'grey', 0.0006, 1)
    wall = -0.0290; plate = (11.18, 2.93); block('wall plate', (plate[0] - 0.080, plate[0] + 0.080), (wall - 0.004, wall + 0.009), (plate[1] - 0.041, plate[1] + 0.041), 'white', 0.003); sheet('wall network', rounded(0.013, 0.011, 0.001, (plate[0] - 0.040, plate[1])), [], wall + 0.0094, 'hole'); dots('wall socket', [(plate[0] + 0.036, plate[1])], 0.0215, wall + 0.0090, 'grey', 24)
    x = plate[0] + 0.036; o = dots('wall plug', [(x, plate[1])], 0.0185, wall + 0.009, 'black', 20, 0.030); cable('strip lead', [(x, wall + 0.036, plate[1]), (x + 0.002, wall + 0.052, plate[1] - 0.006), (x + 0.006, wall + 0.040, plate[1] - 0.09), (x + 0.016, wall + 0.055, 2.74), (x + 0.06, 0.12, 2.632), (11.38, 0.27, FLOOR + 0.0045), (11.60, 0.400, FLOOR + 0.0045), (11.78, 0.417, FLOOR + 0.010), (11.862, strip_y, FLOOR + 0.018)], 0.0042, 'cable')
    x = plate[0] - 0.040; block('wall network plug', (x - 0.0058, x + 0.0058), (wall + 0.008, wall + 0.028), (plate[1] - 0.0042, plate[1] + 0.0042), 'grey', 0.0006, 1); cable('uplink', [(x, wall + 0.026, plate[1]), (x, wall + 0.046, plate[1] - 0.006), (x - 0.004, wall + 0.036, plate[1] - 0.10), (x + 0.012, wall + 0.060, 2.72), (x + 0.10, 0.18, 2.630), (11.36, 0.40, FLOOR + 0.003), (11.52, 0.600, FLOOR + 0.003), (11.60, box_y, FLOOR + 0.008), (box_x - 0.050, box_y, FLOOR + 0.0105)], 0.0027, 'blue cable')


def cluster():
    """Builds rack, Sparks, switch and cables on the desk and returns their parts."""
    rack(); cages = network(FEET + 0.0215); floors = [FEET + BAR + 0.0445 + i * PITCH for i in range(4)]
    for low in floors: spark(low); block('shelf', (-0.0775, 0.0775), (BACK + 0.004, FACE - 0.004), (low - 0.0018, low - 0.0002), 'black')
    wiring(cages, floors); return parts
