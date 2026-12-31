"""Shapes Linus Ekenstam's model for the game: what is left out, what is added round it, and which pieces the light maps cover.

Blender counts x into the plot from the front of the hall, y to the left and z up.
"""
import random
import bmesh, bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from cluster import cluster
from shapes import box, chamfered, cut, edit, fewer, islands, join, lids, outward, rod, sheet, slab, slope, turn
from surfaces import FINISHES, KINDS, dress, lay, plain

LONGER, GATE = 2.0, 22.2
FRONT = -0.27
DROPPED = ('Patio • fine artificial', 'Patio • running', 'Patio • 20 x 8', 'Pitched roof backing', 'Mezzanine skylight • ribs', 'Upstairs cabinet • carcass 01', 'Upstairs cabinet • closed door 01', 'Floor structural', 'Rear bay • 6', 'Stair clearance • floor', 'Additional bay', 'Rear floor', 'Existing slate', 'Green grout bed', 'Extended mezzanine floor finish')
FEWER = {
    'Workshop curtains': 0.55, 'Dining bouquet • pink': 0.6, 'Patio festoon • 48': 0.6, 'Patio festoon • sagging': 0.5, 'Patio festoon • dark socket': 0.45, 'Patio festoon • pendant': 0.3, 'Patio • woven': 0.6, 'Patio dining • lavender': 0.5, 'Moccamaster wordmark': 0.4, 'Vitamix wordmark': 0.4,
    'Circular crane': 0.6, 'Workshop festoon • hanging': 0.5, 'Scaffold • slotted': 0.5, 'End plate fixing': 0.25, 'Swivel caster • rubber': 0.5, 'Workshop festoon • warm': 0.7, 'Column shallow': 0.6,
}
SLANTED = ('Truss', 'Rear bay • roof support', 'Scaffold')
WHOLE = ('Bird', 'Plant', 'Patio plant', 'Patio neighboring', 'Dining bouquet', 'Original sign', 'Sign baseline', 'Patio dining • woven')
STANDS_IN = ('Patio boundary', 'Patio window', 'Patio workshop', 'Patio floor', 'Patio • 4 m', 'Revised entrance', 'Industrial entrance', 'Personnel door lintel', 'Entrance steel', 'Patio planter')
NEAR = ('leaf', 'glow', 'soil', 'clay', 'bare', 'rust')
FLOOR = (((0, 5), (-0.9, 11)), ((5, 11.75), (-0.9, 17)), ((11.75, 17), (-0.6, 6.05)))
TURFS = (('lawn', (-3.99, -0.01), (0.01, 7.99), 0.010, 0.030), ('rug', (7.16, 9.14), (8.96, 11.04), 0.020, 0.024))
BLADES = 12
objects = []


def by(*start):
    """The objects whose names begin so."""
    return [o for o in objects if o.name.startswith(start)]


def load(path):
    """Takes the model in, with every piece in the frame of the plot."""
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=path); scene = bpy.context.scene
    for o in [o for o in scene.objects if o.type == 'MESH']:
        M = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(M); o.matrix_world = Matrix.Identity(4)
        if M.determinant() < 0: o.data.flip_normals()
    for o in list(scene.objects):
        if o.type != 'MESH' or o.name.startswith(DROPPED): bpy.data.objects.remove(o)
    objects.extend(o for o in scene.objects if o.type == 'MESH')
    print('inside out:', sorted({o.name.split('.')[0] for o in objects if outward(o)}))


def patio():
    """Two metres more between the gate and the first door; one leaf of the gate pushed behind the other."""
    for o in by('Patio boundary', 'Patio neighboring'):
        for v in o.data.vertices:
            if v.co.x < -19: v.co.x -= LONGER
    for o in by('Patio neighboring'):
        left = max(v.co.y for v in o.data.vertices) > 4
        edit(o, lambda bm: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 8.42 if left else -0.42, 0), plane_no=(0, 1 if left else -1, 0), clear_outer=True))
    for o in by('Patio boundary • far gate', 'Patio boundary • gate horizontal'):
        for v in o.data.vertices: v.co.y *= 0.5
        leaf = o.copy(); leaf.data = o.data.copy(); leaf.name = o.name + ' pushed'; bpy.context.scene.collection.objects.link(leaf); objects.append(leaf)
        for v in leaf.data.vertices: v.co.x += 0.17


def grounds():
    """Floors as plain sheets: their stones and joints are drawn by the game. Grass as a pile of sheets, on which the game leaves only the blades."""
    stone, paving, grass = (next(m for m in bpy.data.materials if w in m.name) for w in ('Slate floor variation 00', 'provisional paving', 'artificial turf'))
    for i, (x, y) in enumerate(FLOOR): objects.append(sheet(f'Hall floor {i}', x, y, 0.0005, stone))
    objects.append(sheet('Patio floor', (-20 - LONGER, -4), (0, 8), 0.001, paving))
    for name, x, y, z, high in TURFS:
        for k in range(1, BLADES + 1): objects.append(sheet(f'Turf {name} {k:02}', x, y, z + high * k / BLADES, grass))


def settle():
    """Small corrections, then as many corners as the light and the eye need."""
    for o in by('Upstairs cabinets • timber top'):
        for v in o.data.vertices:
            if v.co.x < 11: v.co.x += 0.69
    for o in by('Original sign letter', 'Sign baseline'): o.data.transform(Matrix.Translation((0, 0.006, 0)))
    for o in by('Upstairs round table • glass top'): o.data.materials.clear(); o.data.materials.append(bpy.data.materials['Review Side table light grey'])
    for o in by('Dining rug • cotton'): lids(o)
    for o in by('Mezzanine • sloped', 'Rear bay • roof continuation', 'Workshop east roof'): turn(o, (0, 0, -1))
    for o in by('Kitchen gable upper'): turn(o, (0, 1, 0))
    for o in objects:
        k = next((v for p, v in FEWER.items() if o.name.startswith(p)), None)
        if k: fewer(o, k)
        elif not rod(o): chamfered(o)


def bulbs():
    """The model has shades but no bulbs in the lamps over the hall."""
    glass = plain('warm bulb glass of the hall', (0.9, 0.6, 0.3))
    for o in by('Galvanized industrial pendant'):
        low = min((Vector(c) for c in o.bound_box), key=lambda c: c.z).z; mid = sum((Vector(c) for c in o.bound_box), Vector()) / 8; m = bpy.data.meshes.new('Hall bulb'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=0.055, matrix=Matrix.Translation((mid.x, mid.y, low + 0.03))); bm.to_mesh(m); bm.free(); m.materials.append(glass)
        for q in m.polygons: q.use_smooth = True
        b = bpy.data.objects.new('Hall bulb', m); bpy.context.scene.collection.objects.link(b); objects.append(b)


def lettering():
    """The name on the surfboard runs up the board, as on the real one. In the model it hangs in the air beside it."""
    deck, text = by('Surfboard • cream')[0], by('Surfboard • SUPWORLD')[0]; tree = BVHTree.FromPolygons([v.co for v in deck.data.vertices], [p.vertices for p in deck.data.polygons]); co = np.array([v.co for v in text.data.vertices]); mid = (co.min(0) + co.max(0)) / 2; middle = sum(v.co.y for v in deck.data.vertices) / len(deck.data.vertices)
    for v in text.data.vertices:
        along, up = -(v.co.y - mid[1]) * 1.25, (v.co.z - mid[2]) * 1.5; y, z = middle + up, 1.72 + along; hit = tree.ray_cast(Vector((9, y, z)), Vector((1, 0, 0)))[0]; v.co = Vector(((hit.x if hit else 11.1) - 0.004 + (v.co.x - mid[0]) * 0.2, y, z))


def apart(step=0.002):
    """Pieces that share a plane flicker, and each keeps the light off the other. The smaller one of every such pair steps back by a hair on all sides."""
    rnd = random.Random(3); L = [o for o in objects if len(o.data.polygons) < 900 and not o.name.startswith(WHOLE + ('Hall floor', 'Patio floor', 'Turf'))]; co = {o: np.array([v.co for v in o.data.vertices]) for o in L}; box_of = {o: (q.min(0) - 0.003, q.max(0) + 0.003) for o, q in co.items()}
    tree = {o: BVHTree.FromPolygons([v.co for v in o.data.vertices], [p.vertices for p in o.data.polygons]) for o in L}; size = {o: sum(p.area for p in o.data.polygons) for o in L}; back = {}
    for o in L:
        lo, hi = box_of[o]; near = [q for q in L if q is not o and (box_of[q][0] < hi).all() and (box_of[q][1] > lo).all() and (size[q], q.name) > (size[o], o.name)]
        for p in o.data.polygons:
            if p.area < 0.003 or not near: continue
            vs = [o.data.vertices[i].co for i in p.vertices]
            for _ in range(min(40, 4 + int(p.area * 12))):
                w = [rnd.random() for _ in vs]; c = sum((v * (k / sum(w)) for v, k in zip(vs, w)), Vector())
                for q in near:
                    if (np.array(c) > box_of[q][0]).all() and (np.array(c) < box_of[q][1]).all():
                        hit = tree[q].find_nearest(c, step)
                        if hit[0] is not None and hit[1].dot(p.normal) > 0.98: back[o] = max(back.get(o, 0), back.get(q, 0) + 1)
    for o, n in back.items():
        lo, hi = co[o].min(0), co[o].max(0); mid, half = (lo + hi) / 2, (hi - lo) / 2; k = np.where(half > 0.004, np.maximum(half - step * n, half * 0.8) / np.maximum(half, 1e-6), 1); M = Matrix.Diagonal((*k, 1)); M.translation = Vector(mid - mid * k); o.data.transform(M)
    print('stepped back:', len(back))


def front_wall():
    """The street side of the front wall is rendered like the patio, its other sides are painted brick."""
    render = plain('render front', (0.76, 0.745, 0.69))
    for o in by('Revised entrance', 'Industrial entrance', 'Personnel door lintel', 'Opposite gable wall'):
        o.data.materials.append(render); n = len(o.data.materials) - 1
        for q in o.data.polygons:
            if q.center.x < FRONT: q.material_index = n


def outside():
    """Skins round the walls and over the roofs, and what is left of the neighbours that were cut open for the studio."""
    WALL, TOP, STRIP, SHED, SEAL = plain('render skin', (0.60, 0.585, 0.53)), plain('sheet roof', (0.34, 0.34, 0.32)), plain('strip', (0.62, 0.58, 0.42)), plain('low roof', (0.30, 0.17, 0.115)), plain('party', (0.46, 0.42, 0.36))
    L = []; add = L.append; fall, ridge = 0.3455, 6.80; left, right = (lambda x: ridge - (5.5 - x) * fall), (lambda x: ridge - (x - 5.5) * fall); office = lambda x: 5.17 - (x - 9.9) * 0.1507
    add(slope(-0.5, left(-0.5), 5.5, ridge, -1.12, 11.45, TOP)); add(slope(4.5, left(4.5), 5.5, ridge, 11.45, 17.45, TOP)); add(slope(5.5, ridge, 9.98, right(9.98), -1.12, 6.0, TOP)); add(slope(5.5, ridge, 11, right(11), 6.0, 17.45, TOP)); add(slope(11, right(11), 12.2, 4.84, 6.3, 17.45, TOP))
    for y in (3.32, 7.17): add(slope(0.4, left(0.4) + 0.05, 5.3, left(5.3) + 0.05, y - 0.5, y + 0.5, STRIP, 0.02)); add(slope(5.7, right(5.7) + 0.05, 9.7, right(9.7) + 0.05, y - 0.5, y + 0.5, STRIP, 0.02))
    for x0, x1, y0, y1 in ((9.86, 12.5, -0.6, 6.4), (14.9, 17.4, 1.6, 6.4), (14.9, 15.8, -0.6, 1.6), (9.86, 11.27, -1.12, -0.6), (12.5, 14.9, -0.6, 2.3), (12.5, 14.9, 4.7, 6.4)): add(slope(x0, office(x0), x1, office(x1), y0, y1, WALL, 0.07))
    add(slope(12.45, office(12.45) + 0.08, 14.95, office(14.95) + 0.08, 2.25, 4.75, STRIP, 0.03))
    add(slab('side', [(x, -0.94, z) for x, z in ((-0.36, 0), (11.2, 0), (11.2, 4.95), (9.9, 5.26), (5.5, 6.84), (-0.36, 4.82))], (0, -0.07, 0), WALL))
    add(slab('annex right', [(x, -0.51, z) for x, z in ((11.2, 0), (15.76, 0), (15.76, 4.32), (11.2, 5.02))], (0, -0.06, 0), WALL)); add(slab('annex left', [(x, 6.31, z) for x, z in ((12.06, 0), (17.37, 0), (17.37, 4.05), (12.06, 4.86))], (0, 0.06, 0), WALL))
    add(slab('rear', [(x, 17.31, z) for x, z in ((4.63, 0), (12.12, 0), (12.12, 4.86), (11, 4.9), (5.5, 6.8), (4.63, 6.5))], (0, 0.06, 0), WALL)); add(slab('left', [(x, 11.31, z) for x, z in ((-0.36, 0), (4.69, 0), (4.69, 6.5), (-0.36, 4.82))], (0, 0.06, 0), WALL))
    for name, x, y, z in (('annex step', (11.2, 11.26), (-1.0, -0.5), (0, 4.95)), ('annex far', (17.31, 17.37), (1.64, 6.37), (0, 4.06)), ('annex notch', (15.71, 15.77), (-0.57, 1.7), (0, 4.3)), ('annex return', (15.71, 17.37), (1.63, 1.69), (0, 4.05)), ('hall far', (12.06, 12.12), (6.31, 17.37), (0, 4.86)), ('rear left', (4.63, 4.69), (11.31, 17.37), (0, 6.5)), ('brow', (-0.37, -0.29), (-1.0, 11.37), (4.68, 4.95)), ('corner', (-0.36, 0), (-1.0, 0.02), (0, 4.8)), ('front left', (-0.312, -0.302), (7.99, 11.37), (0, 4.8))): add(box(name, x, y, z, WALL))
    add(box('party right', (-GATE + 0.1, -0.36), (-0.52, -0.46), (0, 4.6), SEAL)); add(box('party left', (-GATE + 0.1, -0.36), (8.44, 8.5), (0, 4.6), SEAL))
    for ring in (
        [(-0.35, -1.05), (16.39, -1.3), (16.42, -8.27), (16.92, -8.21), (17.06, -17.2), (0.54, -17.73), (0.61, -7.94), (-0.39, -7.99)],
        [(9.2, 21.54), (18.96, 21.68), (19.59, -1.45), (16.39, -1.3), (15.82, -1.2), (15.82, 1.58), (17.42, 1.58), (17.42, 6.42), (12.17, 6.42), (12.17, 17.42), (9.2, 17.42)],
        [(-0.1, 16.89), (0.96, 17.26), (4.6, 17.35), (4.6, 11.42), (-0.4, 11.42)],
    ):
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1])); ring = ring if area > 0 else ring[::-1]
        add(slab('shed', [(x, y, -0.3) for x, y in ring], (0, 0, 4.0), SEAL)); add(slab('shed top', [(x, y, 3.7) for x, y in ring], (0, 0, 0.04), SHED))
        for (ax, ay), (bx, by_) in zip(ring, ring[1:] + ring[:1]):
            d = Vector((bx - ax, by_ - ay, 0)); l = d.length; e = Vector((-d.y, d.x, 0)) / l * 0.18
            if l > 0.3: add(slab('rim', [Vector((ax, ay, 3.7)), Vector((bx, by_, 3.7)), Vector((bx, by_, 3.7)) + e, Vector((ax, ay, 3.7)) + e], (0, 0, 0.42), WALL))
    for o in L:
        if o.name.startswith(('shed', 'side', 'party', 'roof')): cut(o, 1.5)
    return L


def stand_ins():
    """Plain copies of the patio and the front, for whoever is too far away to see more."""
    L = []
    for o in by(*STANDS_IN):
        if 'horizontal ribs' in o.name: continue
        q = o.copy(); q.data = q.data.copy(); q.name = 'far ' + o.name; bpy.context.scene.collection.objects.link(q); m = q.modifiers.new('p', 'DECIMATE'); m.decimate_type = 'DISSOLVE'; L.append(q)
    dark = plain('room behind glass', (0.03, 0.032, 0.03)); L.append(box('far pane', (-0.1, -0.06), (0.75, 4.25), (0, 4.2), dark)); L.append(box('far door', (-0.1, -0.06), (4.75, 5.7), (0, 2.2), dark)); return L


def mapped(o):
    """True for what is large and plain enough for a place in the light maps."""
    names = [KINDS[FINISHES[s.material.name]['kind']] for s in o.material_slots]
    if o.name.startswith(('Turf',) + SLANTED) or any(n in NEAR for n in names) or len(o.data.polygons) > 3000: return False
    return not o.name.startswith(('Corrugated', 'Workshop curtains', 'Circular crane', 'Crane runway', 'Longitudinal', 'Patio boundary • gate horizontal')) and (max((q.area for q in o.data.polygons), default=0) > 0.05 or o.name.startswith(('Lounge chair', 'Upstairs sofa')))


def detail(o):
    """Cuts what keeps its light at its corners, so that the light can follow along it."""
    if o.name.startswith(WHOLE) or any(m.type == 'DECIMATE' for m in o.modifiers): return
    long = np.array(o.dimensions); thin = np.sort(long)[1] < 0.16 or o.name.startswith(SLANTED)
    if o.name.startswith('Turf'): cut(o, 0.5, (0, 1))
    elif o.name.startswith('Corrugated'): cut(o, 0.5, (0,))
    elif thin: cut(o, 0.5, (int(np.argmax(long)),))
    elif any(KINDS[FINISHES[s.material.name]['kind']] == 'clay' for s in o.material_slots): cut(o, 0.12)
    else: cut(o, 0.35)


def build(path):
    """Returns the finished meshes by name: maps (with places in the light maps), corners and cluster (with light at the corners), turf, glass, skin and far."""
    load(path); patio(); grounds(); settle(); lettering(); apart(); bpy.context.view_layer.update(); bulbs(); front_wall(); copies = stand_ins(); skins = outside(); sparks = cluster(); dress(objects + copies + skins + sparks); bpy.context.view_layer.update()
    clear = [o for o in objects if any(FINISHES[s.material.name]['clear'] for s in o.material_slots)]; grass = by('Turf'); rest = [o for o in objects if o not in clear and o not in grass]; big = [o for o in rest if mapped(o)]; fine = [o for o in rest if o not in big]
    for o in big:
        if not o.name.startswith(('Hall floor', 'Patio floor')): cut(o, 0.8)
    for o in fine + grass: detail(o)
    print('objects', len(big), 'in the maps,', len(fine), 'with light at their corners,', len(clear), 'clear'); lamps = lamps_of()
    return {'maps': join('maps', big, lay), 'corners': join('corners', fine, lay), 'cluster': join('cluster', sparks, lay), 'turf': join('turf', grass, lay), 'glass': join('glass', clear, lay), 'skin': join('skin', skins, lay), 'far': join('far', copies, lay)}, lamps


def lamps_of():
    """Where the lamps of the model hang: place, watts, size of the bulb, and whether it only shines downwards."""
    middle = lambda o: sum((Vector(c) for c in o.bound_box), Vector()) / 8; L = []
    for o in by('Patio festoon • 48'):
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); L += [(sum((v.co for v in p), Vector()) / len(p), 5, 0.04, False) for p in islands(bm)]; bm.free()
    L += [(middle(o), 2.2, 0.04, False) for o in by('Workshop festoon • warm bulb')] + [(middle(o) + Vector((0, 0, -0.25)), 75, 0.08, True) for o in by('Galvanized industrial pendant')] + [(middle(o) + Vector((0, 0, -0.02)), 9, 0.07, False) for o in by('Upstairs floor lamp • shade')]
    L += [(middle(o) + Vector((0, 0, 0.1)), 4, 0.05, False) for o in by('Upstairs cabinet lamp • glowing')] + [(middle(o) + Vector((0, 0, -0.1)), 1.5, 0.04, False) for o in by('Dining lamp • warm')]
    return L + [(Vector(p), w, 0.05, False) for p, w in (((13.2, 2.6, 2.1), 9), ((13.2, 5.2, 2.1), 9), ((6.6, 0.15, 1.25), 5), ((10.6, 0.15, 1.25), 6), ((8.2, 13.6, 4.2), 40), ((7.8, 14.6, 2.2), 6), ((3.1, 9.4, 2.3), 6), ((12.7, 0.22, 2.75), 10), ((13.6, 0.22, 3.6), 8))]
