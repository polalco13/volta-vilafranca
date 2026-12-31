"""What each part of the studio is made of: the kind of surface, its colour and roughness, and how the picture of the surface lies on it.

Colours are linear. Those of walls, floor, crane, wood and cloth were matched by eye to photographs of the real rooms. How the game draws a kind is in src/linus/surface.js.
"""
import random, zlib
import bpy
import numpy as np

KINDS = ['paint', 'brick', 'wall', 'render', 'stone', 'paving', 'walnut', 'oak', 'pine', 'board', 'steel', 'crane', 'rust', 'bare', 'corrugated', 'skylight', 'velvet', 'linen', 'wool', 'pile', 'turf', 'leaf', 'glow', 'screen', 'worktop', 'clay', 'glass', 'polycarbonate', 'glaze', 'sign', 'lampshade', 'soil', 'roof', 'carpet', 'shag', 'anodised', 'foam', 'led']
WHITE = (0.80, 0.785, 0.74)
BRICK = ('Kitchen gable', 'Opposite gable', 'Rear bay outer wall', 'Main hall side wall', 'Annex', 'Revised entrance', 'Industrial entrance', 'Personnel door lintel', 'Old structural', 'Historic masonry')
SMOOTH = ('Mezzanine', 'Stair enclosure', 'Hidden passage', 'Extended mezzanine structural', 'Straight false', 'Tapered false', 'Upstairs desk • raised', 'Upstairs TV • low')
RULES = [
    ((), 'cluster foam', 'foam', None, 0.42), ((), 'cluster gold', 'anodised', None, 0.36), ((), 'cluster aluminium', 'anodised', None, 0.40), ((), 'cluster plug', 'anodised', None, 0.34), ((), 'cluster pocket', 'anodised', None, 0.30), ((), 'cluster smoked', 'glaze', None, 0.07), ((), ' led', 'led', None, 0.4), ((), 'cluster hole', 'paint', None, 0.8), ((), 'cluster white', 'paint', None, 0.38), ((), 'cluster', 'paint', None, 0.48),
    (('Open white personnel', 'Personnel door raised'), '', 'paint', (0.74, 0.73, 0.69), 0.45),
    (('Rolling whiteboard • writing',), '', 'glaze', (0.80, 0.80, 0.79), 0.18), (('Upstairs cabinet •', 'Upstairs desk • white', 'Upstairs TV • low'), 'painted walls', 'paint', (0.78, 0.77, 0.74), 0.32),
    ((), 'render front', 'render', (0.76, 0.745, 0.69), 0.85), (BRICK, '', 'brick', WHITE, 0.72), (('Rear bay • roof continuation', 'Workshop east roof'), '', 'wall', (0.62, 0.61, 0.57), 0.8), (('Mezzanine • skylight',), '', 'skylight', (0.72, 0.62, 0.38), 0.4), (SMOOTH, 'painted walls', 'wall', (0.78, 0.765, 0.73), 0.62), (SMOOTH, 'Warm painted', 'wall', (0.78, 0.765, 0.73), 0.62),
    ((), 'corrugated rooflight', 'skylight', (0.72, 0.62, 0.38), 0.45), (('Corrugated metal',), 'Warm painted', 'corrugated', (0.74, 0.735, 0.70), 0.6), ((), 'Slate floor', 'stone', (0.200, 0.176, 0.146), 0.42), ((), 'provisional paving', 'paving', (0.36, 0.335, 0.285), 0.86), ((), 'artificial turf', 'turf', (0.055, 0.125, 0.018), 0.9), ((), 'grass-green rug', 'turf', (0.075, 0.170, 0.012), 0.9),
    ((), 'microcement', 'worktop', (0.235, 0.225, 0.205), 0.4), ((), 'walnut', 'walnut', (0.160, 0.094, 0.055), 0.46), (('Open stair', 'Stair handrail'), 'timber', 'pine', (0.38, 0.185, 0.080), 0.38), ((), 'timber framing', 'pine', (0.47, 0.295, 0.165), 0.6), ((), 'timber edges', 'pine', (0.42, 0.255, 0.135), 0.6), ((), 'natural oak', 'oak', (0.42, 0.27, 0.135), 0.5), ((), 'plywood', 'board', (0.42, 0.275, 0.145), 0.68), ((), 'weathered teak', 'oak', (0.27, 0.155, 0.075), 0.8), ((), 'bamboo', 'oak', (0.33, 0.215, 0.11), 0.85),
    ((), 'ochre yellow', 'crane', (0.60, 0.40, 0.020), 0.42), (('Truss', 'Longitudinal', 'Rear bay • roof support'), '', 'steel', (0.70, 0.69, 0.65), 0.55), (('Decorative', 'Column'), '', 'wall', WHITE, 0.6), ((), 'rust scaffold', 'rust', (0.25, 0.105, 0.05), 0.75), ((), 'galvanized scaffold', 'bare', (0.42, 0.43, 0.42), 0.5), ((), 'stainless', 'bare', (0.56, 0.56, 0.55), 0.3), ((), 'brushed aluminium', 'bare', (0.55, 0.55, 0.54), 0.38),
    ((), 'lounge upholstery', 'velvet', (0.27, 0.110, 0.095), 0.9), ((), 'upholstery', 'wool', (0.25, 0.24, 0.215), 0.95), ((), 'cushions', 'wool', (0.30, 0.285, 0.255), 0.95), ((), 'pillow', 'wool', None, 0.95), (('Upstairs sofa • throw pillow',), '', 'wool', (0.56, 0.36, 0.09), 0.95), ((), 'linen', 'linen', (0.36, 0.345, 0.315), 0.95),
    ((), 'warm grey woven', 'carpet', (0.40, 0.385, 0.35), 1), ((), 'oatmeal', 'linen', (0.42, 0.395, 0.345), 1), ((), 'grey carpet', 'carpet', (0.42, 0.385, 0.335), 1), ((), 'dark fleck', 'shag', (0.115, 0.115, 0.105), 1), ((), 'Storage box 1', 'paint', (0.40, 0.27, 0.155), 0.85),
    ((), 'oliage', 'leaf', None, 0.42), ((), 'growth', 'leaf', None, 0.42), ((), 'paradise green', 'leaf', None, 0.34), ((), 'Petals', 'leaf', None, 0.6), ((), 'blooms', 'leaf', None, 0.7), ((), 'golden centres', 'leaf', None, 0.8), ((), 'warm bulb glass', 'glow', None, 0.3), ((), 'festoon glass', 'glow', None, 0.3), ((), 'warm diffuser', 'glow', None, 0.4), ((), 'Monitor muted', 'screen', None, 0.25),
    ((), 'architectural glass', 'glass', (0.75, 0.82, 0.80), 0.05), ((), 'smoked clear glass', 'glass', (0.30, 0.36, 0.33), 0.06), ((), 'polycarbonate', 'polycarbonate', (0.72, 0.74, 0.70), 0.22), ((), 'warm white backsplash', 'glaze', (0.80, 0.795, 0.75), 0.12), ((), 'TV dark glass', 'glaze', (0.006, 0.007, 0.008), 0.08), ((), 'dark window glass', 'glaze', (0.03, 0.04, 0.045), 0.06), ((), 'original blue sign', 'sign', (0.012, 0.085, 0.135), 0.5), ((), 'cream lettering', 'paint', (0.80, 0.77, 0.66), 0.55),
    ((), 'erracotta', 'clay', None, 0.8), ((), 'blue grey planters', 'clay', None, 0.55), ((), 'charcoal ceramic', 'clay', None, 0.5), ((), 'potting mix', 'soil', None, 1), ((), 'Potting soil', 'soil', None, 1), (('Patio neighboring', 'Patio boundary • far gate', 'Patio boundary • gate horizontal'), '', 'corrugated', (0.36, 0.36, 0.33), 0.7),
    ((), 'chalk white', 'render', (0.76, 0.745, 0.69), 0.85), ((), 'faded blue', 'render', (0.085, 0.27, 0.34), 0.7), ((), 'perimeter edging', 'worktop', None, 0.8), ((), 'graphite laminate', 'paint', (0.028, 0.029, 0.030), 0.36), ((), 'Charcoal black', 'steel', (0.020, 0.021, 0.021), 0.42), ((), 'black steel', 'steel', (0.022, 0.022, 0.022), 0.5), ((), 'black powder', 'steel', (0.022, 0.023, 0.024), 0.5), ((), 'graphite powder', 'steel', (0.035, 0.038, 0.038), 0.5),
    ((), 'render', 'render', None, 0.85), ((), 'party', 'render', None, 0.9), ((), 'sheet', 'corrugated', None, 0.6), ((), 'strip', 'skylight', None, 0.5), ((), 'low roof', 'roof', None, 0.9), ((), 'joint', 'soil', None, 1), ((), 'behind glass', 'glaze', None, 0.1),
    ((), 'painted walls', 'wall', (0.76, 0.745, 0.705), 0.6), ((), 'Warm painted', 'steel', (0.70, 0.69, 0.65), 0.55),
]
CLEAR = {'architectural glass': 0.06, 'smoked clear glass': 0.35, 'polycarbonate': 0.62}
METAL = {'bare': 0.95, 'rust': 0.35, 'anodised': 0.92, 'foam': 0.92}
SPAN = 64


def principled(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


def plain(name, color):
    """A new material of one colour."""
    m = bpy.data.materials.new(name); m.use_nodes = True; principled(m).inputs['Base Color'].default_value = (*color, 1); return m


FINISHES = {}


def dress(objects):
    """Gives every object materials that say what the thing is made of. FINISHES holds them by name."""
    for o in objects:
        for s in o.material_slots:
            was = s.material
            if was.name in FINISHES: continue
            kind, color, rough = next(((k, c, r) for names, word, k, c, r in RULES if (not names or o.name.startswith(names)) and word in was.name), ('paint', None, None)); b = principled(was)
            color = color or tuple(b.inputs['Base Color'].default_value)[:3]; rough = b.inputs['Roughness'].default_value if rough is None else rough; key = f'{kind} {was.name}' + ('' if color is None else ' %.3f %.3f %.3f' % tuple(color))
            if key not in FINISHES:
                m = bpy.data.materials.new(key); m.use_nodes = True; key = m.name
                FINISHES[key] = dict(kind=KINDS.index(kind), color=color, rough=rough, metal=METAL.get(kind, 0), clear=next((v for k, v in CLEAR.items() if k in was.name), 0) if kind in ('glass', 'polycarbonate') else 0)
            s.material = bpy.data.materials[key]


GRAINED = ('walnut', 'oak', 'pine', 'board')
STEADY = ('brick', 'wall', 'render', 'stone', 'paving', 'turf', 'corrugated', 'skylight', 'roof')


def lay(o):
    """Lays the picture of the surface on an object, in metres. Grain follows the longest side, on walnut fronts it stands upright. Walls and floors share one grid, everything else starts somewhere of its own."""
    me = o.data; uv = me.uv_layers.new(name='surface') if 'surface' not in me.uv_layers else me.uv_layers['surface']; n = len(me.loops)
    if not n: return
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); V = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', V); N = np.empty(len(me.polygons) * 3, np.float32); me.polygons.foreach_get('normal', N); N = np.abs(N.reshape(-1, 3))
    many = np.array([p.loop_total for p in me.polygons]); face = np.repeat(np.argmax(N + [0, 0, 1e-3], 1), many); size = np.ptp(co, 0); names = [KINDS[FINISHES[s.material.name]['kind']] for s in o.material_slots] or ['paint']; which = np.repeat(np.array([min(p.material_index, len(names) - 1) for p in me.polygons]), many)
    rnd = random.Random(zlib.crc32(o.name.encode())); shift = np.array([rnd.uniform(4, 40), rnd.uniform(4, 40)]); P = co[V]; out = np.zeros((n, 2), np.float32); order = np.argsort(-size)
    for k, name in enumerate(names):
        for a in range(3):
            pick = (which == k) & (face == a)
            if not pick.any(): continue
            rest = [i for i in range(3) if i != a]; up = 2 if a != 2 else 1
            if name in GRAINED: up = 2 if name == 'walnut' and a != 2 else next(i for i in order if i in rest)
            across = next(i for i in rest if i != up); out[pick] = np.stack([P[pick, across], P[pick, up]], 1) + (28 if name in STEADY else shift)
    uv.data.foreach_set('uv', out.ravel())
