"""Small tools for meshes in Blender, used by model.py."""
import math
import bmesh, bpy
import numpy as np
from mathutils import Vector


def edit(o, f):
    """Runs f on the mesh of an object and writes the result back."""
    bm = bmesh.new(); bm.from_mesh(o.data); r = f(bm); bm.to_mesh(o.data); bm.free(); return r


def islands(bm):
    """The loose pieces of a mesh, each as a list of its corners."""
    seen = set()
    for v in bm.verts:
        if v in seen: continue
        part, todo = [], [v]; seen.add(v)
        while todo:
            q = todo.pop(); part.append(q)
            for e in q.link_edges:
                w = e.other_vert(q)
                if w not in seen: seen.add(w); todo.append(w)
        yield part


def lids(o):
    """Every loose piece becomes one level sheet as large as its top."""
    def f(bm):
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); L = []
        for p in islands(bm): L.append(([min(v.co[i] for v in p) for i in range(3)], [max(v.co[i] for v in p) for i in range(3)], p[0].link_faces[0].material_index))
        bm.clear()
        for a, b, m in L: q = bm.faces.new([bm.verts.new(c) for c in ((a[0], a[1], b[2]), (b[0], a[1], b[2]), (b[0], b[1], b[2]), (a[0], b[1], b[2]))]); q.material_index = m; q.normal_update()
    edit(o, f)


def chamfered(o):
    """A box along the axes with finely rounded edges gets one bevel instead of three. Other shapes stay as they are."""
    co = np.array([v.co for v in o.data.vertices]); a, b = co.min(0), co.max(0); d = b - a
    if len(o.data.polygons) != 188 or min(d) < 1e-4: return
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); full = abs(bm.calc_volume()); bm.free()
    if full < 0.93 * d[0] * d[1] * d[2]: return
    def f(bm):
        m = bm.faces[:][0].material_index; bm.clear(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector([(a[i] + b[i]) / 2 + v.co[i] * d[i] for i in range(3)])
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(0.008, min(d) * 0.16), segments=2, affect='EDGES', profile=0.5)
        for q in bm.faces: q.material_index = m; q.smooth = True
    edit(o, f); o.modifiers.new('n', 'WEIGHTED_NORMAL').keep_sharp = False


def rod(o):
    """Tubes of forty sides become tubes of twelve, with a ring of corners in every half metre. False when it is not a thin tube."""
    if len(o.data.polygons) != 156: return False
    co = np.array([v.co for v in o.data.vertices]); mid = co.mean(0); way = np.linalg.svd(co - mid, full_matrices=False)[2][0]; along = (co - mid) @ way; a, b = along.min(), along.max(); wide = np.linalg.norm(co - mid - along[:, None] * way, axis=1); r0, r1 = wide[along < a + 1e-3].max(), wide[along > b - 1e-3].max()
    if b - a < 5 * max(r0, r1) or max(r0, r1) > 0.09 or wide.max() > 1.02 * max(r0, r1): return False
    def f(bm):
        m = bm.faces[:][0].material_index; bm.clear(); n = max(2, math.ceil((b - a) / 0.5)); side = Vector(way).to_track_quat('Z', 'Y'); rings = []; K = 12
        for i in range(n + 1):
            k = i / n; q = Vector(mid + way * (a + (b - a) * k)); rings.append([bm.verts.new(q + side @ Vector((math.cos(t * math.tau / K), math.sin(t * math.tau / K), 0)) * (r0 + (r1 - r0) * k)) for t in range(K)])
        for x, y in zip(rings, rings[1:]):
            for t in range(K): q = bm.faces.new([x[t], x[(t + 1) % K], y[(t + 1) % K], y[t]]); q.smooth = True; q.material_index = m
        for q in (bm.faces.new(rings[0][::-1]), bm.faces.new(rings[-1])): q.material_index = m; q.smooth = False; [setattr(e, 'smooth', False) for e in q.edges]
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    edit(o, f); return True


def fewer(o, k):
    """Leaves about k of the triangles, once the modifiers are carried out."""
    edit(o, lambda bm: bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)); o.modifiers.new('d', 'DECIMATE').ratio = k


def cut(o, step, ways=(0, 1, 2), at=0.013):
    """Cuts long faces along a grid of the whole room, step metres wide."""
    co = np.array([v.co for v in o.data.vertices]); a, b = co.min(0), co.max(0)
    def f(bm):
        for i in ways:
            if b[i] - a[i] < step * 1.5: continue
            n = Vector([float(i == j) for j in range(3)]); k = math.floor(a[i] / step) + 1
            while k * step < b[i] - 0.03:
                if k * step > a[i] + 0.03: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * (k * step + at), plane_no=n, dist=1e-4)
                k += 1
    edit(o, f)


def turn(o, way):
    """Makes single sheets face a direction."""
    edit(o, lambda bm: [q.normal_flip() for q in bm.faces if q.normal.dot(Vector(way)) < 0])


def outward(o):
    """Turns a closed shape right side out. True when it was inside out."""
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); wrong = all(e.is_manifold for e in bm.edges) and bm.calc_volume(signed=True) < 0; bm.free()
    if wrong: o.data.flip_normals()
    return wrong


def shape(name, verts, faces, material):
    """A new object from corners and faces, right side out."""
    m = bpy.data.meshes.new(name); m.from_pydata(verts, [], faces); m.materials.append(material); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    edit(o, lambda bm: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)); return o


def slab(name, ring, way, material):
    """A flat ring of points, pushed along way."""
    n, w = len(ring), Vector(way); P = [Vector(p) for p in ring]
    return shape(name, P + [p + w for p in P], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], material)


def box(name, x, y, z, material):
    """A box between two values on each axis."""
    return slab(name, [(x[0], y[0], z[0]), (x[1], y[0], z[0]), (x[1], y[1], z[0]), (x[0], y[1], z[0])], (0, 0, z[1] - z[0]), material)


def sheet(name, x, y, z, material):
    """A level rectangle that faces up."""
    return shape(name, [(x[0], y[0], z), (x[1], y[0], z), (x[1], y[1], z), (x[0], y[1], z)], [(0, 1, 2, 3)], material)


def slope(x0, z0, x1, z1, y0, y1, material, thick=0.05):
    """A roof from the height z0 at x0 to z1 at x1, between two values of y."""
    return slab('roof', [(x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0)], (0, 0, thick), material)


def join(name, objects, settled=None):
    """Carries out all modifiers, runs settled on each mesh, and makes one object of them. The originals are removed."""
    g = bpy.context.evaluated_depsgraph_get(); M = []
    for o in objects:
        m = bpy.data.meshes.new_from_object(o.evaluated_get(g), preserve_all_data_layers=True, depsgraph=g); q = bpy.data.objects.new(o.name, m); bpy.context.scene.collection.objects.link(q)
        if settled: settled(q)
        M.append(q)
    for o in objects: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for q in M: q.select_set(True)
    bpy.context.view_layer.objects.active = M[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; return o
