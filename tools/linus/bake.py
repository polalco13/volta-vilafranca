"""Turns Linus Ekenstam's model of his studio into what the game loads. See docs/LINUS.md.

    blender -b --python-exit-code 1 -P tools/linus/bake.py -- Studio-OAK-v16.glb public/data/linus work/linus/raw [quality]

Writes workshop.bin and outside.bin (the shapes) into the first folder and the light as plain numbers into the second. tools/linus/views.py adds what one sees all round in the rooms, and tools/linus/pictures.py turns all of it into pictures.
quality: 1 is what the game has, 0.1 is enough for a look.
"""
import gzip, json, os, struct, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import light
from model import GATE, build
from surfaces import FINISHES, KINDS, SPAN

SRC, OUT, RAW, *REST = sys.argv[sys.argv.index('--') + 1:]
QUALITY = float(REST[0]) if REST else 1
SIDE = 2048
INSIDE = -0.05
NARROW = 3.2
SOURCES = ('day', 'lamp', *light.SUNS)
os.makedirs(OUT, exist_ok=True); os.makedirs(RAW, exist_ok=True); started = time.time()


def rays(n):
    return max(8, int(n * QUALITY))


def note(*what):
    print(f'{time.time() - started:6.0f} s ', *what, flush=True)


def corners(o):
    """All that the game needs of a mesh, one row for each corner of each triangle."""
    me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles); T = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('loops', T); M = np.empty(n, np.int32); me.loop_triangles.foreach_get('material_index', M); M = np.repeat(M, 3)
    V = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', V); P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)[V]; N = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3)
    F = [FINISHES[s.name] for s in me.materials]; pick = lambda k: np.array([f[k] for f in F], np.float32)[M]; uv = lambda k: np.array([d.uv for d in me.uv_layers[k].data], np.float32)[T] if k in me.uv_layers else np.zeros((n * 3, 2), np.float32)
    L = shared(P, N, T, [kept[o.name, k] for k in SOURCES]) if (o.name, 'day') in kept else [np.zeros((len(V), 3), np.float32)] * len(SOURCES)
    place = uv('light')
    if o.name == 'maps': place[slim(place)] = 0
    if o.name == 'skin': L = [np.maximum(l, least) for l, least in zip(L, (0.15, 0, 0.03, 0.03, 0.03))]
    return dict(co=P[T], normal=N[T], color=pick('color'), rough=pick('rough'), metal=pick('metal'), kind=pick('kind'), clear=pick('clear'), surface=uv('surface'), place=place, light=[l[T] for l in L])


def slim(place):
    """True for the corners of pieces of the light map that are too narrow to hold a picture. They keep their light at the corners."""
    _, dot = np.unique(np.round(place * SIDE * 16).astype(np.int64) @ [1, 1 << 20], return_inverse=True); T = dot.reshape(-1, 3); piece = np.arange(dot.max() + 1)
    while True:
        low = piece[T].min(1); new = piece.copy(); np.minimum.at(new, T.ravel(), np.repeat(low, 3)); new = new[new]
        if (new == piece).all(): break
        piece = new
    own = piece[T[:, 0]]; q = place.reshape(-1, 3, 2) * SIDE; e, f = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; area = np.bincount(own, np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]) / 2, minlength=len(piece)); lo, hi = np.full((len(piece), 2), 1e9), np.full((len(piece), 2), -1e9)
    for i in range(3): np.minimum.at(lo, own, q[:, i]); np.maximum.at(hi, own, q[:, i])
    return np.repeat((area / np.maximum((hi - lo).max(1), 1e-6) < NARROW)[own], 3)


def shared(P, N, T, L):
    """Corners that meet in one plane share their light. Corners that stick in something else are pitch dark and take the light of those beside them, or the dark would spread along the whole face."""
    K = np.concatenate([np.round(P * 2000), np.round(N * 8)], 1).astype(np.int32); _, same = np.unique(K, axis=0, return_inverse=True); same = same.ravel(); many = np.bincount(same); L = [np.stack([np.bincount(same, l[:, i]) / many for i in range(3)], 1) for l in L]
    t = same[T].reshape(-1, 3); a, b = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]], t[:, [1, 0]], t[:, [2, 1]], t[:, [0, 2]]]).T; known = sum(l.sum(1) for l in L) > 5e-4
    for _ in range(8):
        use = known[b] & ~known[a]; n = np.bincount(a[use], minlength=len(known)); new = n > 0
        for l in L:
            for i in range(3): l[new, i] = np.bincount(a[use], l[b[use], i], minlength=len(known))[new] / n[new]
        known |= new
    return [l[same] for l in L]


def byte(a):
    return np.clip(np.round(a * 255), 0, 255).astype(np.uint8)


def pack(c, lo, size):
    """Corners as rows of 36 bytes, each once, in the order in which the triangles need them."""
    co = c['co']; X = np.stack([4 - co[:, 1], co[:, 2], -(co[:, 0] + GATE)], 1); q = np.clip(np.round((X - lo) / size * 65535), 0, 65535).astype(np.uint16); N = c['normal']; n = np.clip(np.round(np.stack([-N[:, 1], N[:, 2], -N[:, 0]], 1) * 127), -127, 127).astype(np.int8)
    room = np.where(co[:, :1] > INSIDE, SCALES['day'], 1); lamp = SCALES['lamp']; sun = np.where(co[:, :1] > INSIDE, SCALES['sun'], 2); day, lamps, *suns = c['light']; suns = np.stack([s.mean(1) for s in suns], 1); wide = lambda a, k: np.clip(np.round(a / k * 65535), 0, 65535).astype(np.uint16).view(np.uint8).reshape(-1, 4)
    zero = np.zeros((len(co), 1), np.uint8); row = np.concatenate([q.view(np.uint8).reshape(-1, 6), c['kind'].astype(np.uint8)[:, None], byte(c['clear'])[:, None], n.view(np.uint8).reshape(-1, 3), byte(c['metal'])[:, None], byte(np.sqrt(np.clip(c['color'], 0, 1))), byte(c['rough'])[:, None], wide(c['surface'], SPAN), wide(c['place'], 1), byte(np.sqrt(np.clip(day * room, 0, 1))), zero, byte(np.sqrt(np.clip(lamps * lamp, 0, 1))), zero, byte(np.sqrt(np.clip(suns * sun, 0, 1))), zero], 1)
    rows, at = np.unique(row, axis=0, return_inverse=True); T = at.reshape(-1, 3); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; first = np.full(len(rows), T.size, np.int64); np.minimum.at(first, T.ravel(), np.arange(T.size)); order = np.argsort(first, kind='stable'); rank = np.empty_like(order); rank[order] = np.arange(len(order)); used = int((first < T.size).sum())
    return rows[order][:used], rank[T].astype(np.uint32)


def write(name, L):
    """Header length, header, then for each mesh its corners byte by byte and its triangles as steps from one corner to the next. All zipped."""
    body, head = b'', dict(span=SPAN, kinds=KINDS, scales=SCALES, meshes={})
    for key, c in L:
        P = c['co']; X = np.stack([4 - P[:, 1], P[:, 2], -(P[:, 0] + GATE)], 1); lo, size = X.min(0) - 0.001, np.ptp(X, 0) + 0.002; rows, T = pack(c, lo, size); head['meshes'][key] = dict(corners=len(rows), triangles=len(T), at=len(body), lo=lo.tolist(), size=size.tolist()); steps = np.diff(T.ravel().astype(np.int64), prepend=0).astype(np.int32); body += np.ascontiguousarray(rows.T).tobytes() + np.ascontiguousarray(steps.view(np.uint8).reshape(-1, 4).T).tobytes(); note(name, key, head['meshes'][key])
    h = json.dumps(head).encode(); path = os.path.join(OUT, name)
    with open(path, 'wb') as f: f.write(gzip.compress(struct.pack('<I', len(h)) + h + body, 9, mtime=0))
    note(path, os.path.getsize(path) // 1024, 'KB')


parts, lamps = build(SRC); far, skin, maps, fine, turf, sparks = (parts[k] for k in ('far', 'skin', 'maps', 'corners', 'turf', 'cluster')); far.hide_render = turf.hide_render = True
target = bpy.data.images.new('light', SIDE, SIDE, float_buffer=True, alpha=False); target.colorspace_settings.name = 'Non-Color'
light.dull(target); light.town(); light.setting(lamps); note('ready')
light.buried(maps, skin); light.buried(fine, skin); light.buried(sparks, skin); light.unwrap(maps); a = maps.data; print('area', round(sum(p.area for p in a.polygons)), 'm2')

kept = {}
for o, n in ((fine, 1024), (sparks, 1024), (maps, 512), (parts['glass'], 256), (turf, 256), (skin, 256), (far, 256)):
    far.hide_render = o is not far; turf.hide_render = o is not turf; near = [maps, fine, sparks, parts['glass']]
    for q in near: q.hide_render = o is far
    for k in SOURCES: kept[o.name, k] = light.at_corners(o, k, rays(n))
    note('corners of', o.name)
far.hide_render = turf.hide_render = True
for q in (maps, fine, sparks, parts['glass']): q.hide_render = False

inside = np.concatenate([[p.center.x > INSIDE] * p.loop_total for p in a.polygons]); a.color_attributes.new('inside', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', np.repeat(inside.astype(np.float32), 4))
for k in SOURCES:
    np.save(os.path.join(RAW, f'light-{k}.npy'), light.picture(maps, target, k, rays(512))); note('map of', k)
    if k in ('day', 'lamp'):
        for i, way in enumerate(light.LEANS): np.save(os.path.join(RAW, f'lean-{k}-{i}.npy'), light.picture(maps, target, k, rays(256), way).mean(2))
        note('directions of', k)
for m in a.materials:
    t = m.node_tree; e, c = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'inside'; t.links.new(c.outputs[0], e.inputs[0]); keep = t.nodes['Material Output'].inputs[0].links[0].from_socket; t.links.new(e.outputs[0], t.nodes['Material Output'].inputs[0]); m['keep'] = keep.node.name
light.shine('none'); bpy.context.scene.cycles.samples = 1; light.only(maps, ()); bpy.ops.object.bake(type='EMIT', use_clear=True); np.save(os.path.join(RAW, 'inside.npy'), light.pixels(target)[..., 0])
for m in a.materials: t = m.node_tree; t.links.new(t.nodes[m['keep']].outputs[0], t.nodes['Material Output'].inputs[0])
day = np.load(os.path.join(RAW, 'light-day.npy'))[np.load(os.path.join(RAW, 'inside.npy')) > 0.5]; bright = lambda v: round(float(1 / max(1e-5, np.percentile(v, 99.5))), 4); rooms = np.load(os.path.join(RAW, 'inside.npy')) > 0.5
SCALES = dict(day=bright(day), lamp=bright(np.load(os.path.join(RAW, 'light-lamp.npy'))), sun=bright(np.concatenate([np.load(os.path.join(RAW, f'light-{k}.npy'))[rooms].mean(1) for k in light.SUNS])))
json.dump(SCALES, open(os.path.join(RAW, 'scales.json'), 'w')); note('scales', SCALES)
write('workshop.bin', [(k, corners(parts[k])) for k in ('maps', 'corners', 'cluster', 'turf', 'glass')]); write('outside.bin', [('skin', corners(skin)), ('far', corners(far))])
