"""Hairline and swept locks for the portrait, in face-aligned millimetres."""

from mathutils.bvhtree import BVHTree
import numpy as np


HEAD_AXES = np.array([[.989, .148, 0], [.148, -.989, 0], [0, 0, 1]])

SWEEP = np.array([
    [[0, 90, 101], [1, 89, 113], [7, 81, 132], [11, 57, 153], [8, 24, 164], [5, -12, 164], [1, -56, 149]],
    [[16, 87, 102], [19, 86, 114], [23, 76, 131], [27, 55, 151], [26, 22, 161], [24, -16, 160], [21, -54, 145]],
    [[36, 80, 98], [41, 79, 111], [47, 66, 128], [52, 45, 141], [53, 19, 148], [51, -14, 147], [44, -57, 135]],
    [[50, 70, 93], [55, 68, 105], [63, 54, 118], [70, 33, 128], [73, 8, 130], [70, -18, 131], [60, -57, 122]],
    [[57, 66, 82], [63, 63, 93], [72, 49, 104], [80, 30, 111], [85, 8, 114], [82, -18, 114], [75, -52, 109]],
    [[61, 69, 68], [67, 63, 78], [77, 52, 89], [87, 34, 96], [90, 8, 101], [89, -19, 101], [80, -56, 95]],
    [[62, 70, 56], [69, 66, 64], [80, 52, 76], [89, 34, 85], [95, 10, 89], [94, -19, 86], [83, -59, 77]],
    [[66, 63, 42], [72, 59, 49], [82, 47, 61], [91, 28, 70], [96, 7, 74], [95, -25, 73], [84, -56, 67]],
    [[70, 57, 29], [76, 53, 37], [84, 40, 48], [90, 24, 58], [96, 3, 62], [94, -22, 61], [82, -57, 57]],
    [[74, 49, 20], [79, 43, 26], [85, 35, 36], [90, 22, 44], [95, 0, 48], [92, -22, 46], [80, -55, 41]],
    [[78, 35, 22], [81, 32, 27], [86, 21, 33], [91, 9, 40], [93, -7, 40], [90, -28, 39], [78, -55, 33]],
    [[80, 20, 28], [83, 16, 31], [88, 10, 33], [92, -4, 33], [93, -20, 31], [87, -38, 27], [75, -59, 18]],
], dtype='f')


def unit(v):
    return v / np.maximum(1e-6, np.linalg.norm(v, axis=-1, keepdims=True))


def surface(mesh):
    vertices = np.empty((len(mesh.vertices), 3), 'f')
    mesh.vertices.foreach_get('co', vertices.ravel())
    skin = [p.vertices[:] for p in mesh.polygons if p.material_index == 0]
    return BVHTree.FromPolygons(vertices @ HEAD_AXES * 1000, skin)


def interpolate(locks, t):
    """Evaluate one smooth path per lock at the requested fractions of its length."""
    u = t * (locks.shape[1] - 1)
    i = u.astype('i').clip(0, locks.shape[1] - 2)
    v = (u - i)[..., None]
    slopes = np.gradient(locks, axis=1)
    row = np.arange(len(locks)).reshape((-1,) + (1,) * (t.ndim - 1))
    p, q = locks[row, i], locks[row, i + 1]
    a, b = slopes[row, i], slopes[row, i + 1]
    return p + v * (a + v * (3 * (q - p) - 2 * a - b + v * (2 * (p - q) + a + b)))


def rooted_locks(rng, skin, count, children, samples, layer):
    """Sample by hairline arc length. Project each follicle independently before gathering hairs into locks."""
    length = np.r_[0., np.linalg.norm(np.diff(SWEEP[:, 0], axis=0), axis=1).cumsum()]
    arc = rng.uniform(48 if layer == 'undercoat' else 0, length[-1], count) * rng.choice([-1, 1], count)
    location = np.interp(abs(arc), length, np.arange(len(SWEEP)))
    side = np.sign(arc)[:, None]
    i = np.minimum(location.astype(int), len(SWEEP) - 2)
    guides = SWEEP[i] + np.diff(SWEEP, axis=0)[i] * (location - i)[:, None, None]
    guides[:, :, 0] -= SWEEP[0, :, 0] * np.maximum(0, 1 - abs(arc[:, None]) / 28)
    guides[:, :, 0] *= side
    guides[:, :, 0] += np.exp(-(arc[:, None] / 42) ** 2) * [0, 3, 10, 15, 15, 10, 5]
    guides[:, :, 1] -= 2.2 * side
    normal = unit((guides - [0, 6, 51]) * [1.32, 1, 1])
    direction = unit(guides[:, 1] - guides[:, 0])
    tangent = unit(np.cross(direction, normal[:, 0]))
    inward = unit(np.cross(normal[:, 0], tangent))
    wave = .85 * np.sin(.27 * arc) + .58 * np.sin(.61 * arc) + .39 * np.cos(1.33 * arc)
    depth = rng.normal(6.6, 3.1, count) + wave
    curl = rng.normal(0, 1.65, (count, 1, 1))
    extent = rng.uniform(.72, 1, (count, 1))
    height = rng.normal(-1.6, 2.1, (count, 1))
    radius = rng.uniform(.025, .049, (count, children, 1))
    if layer == 'edge':
        extent *= rng.uniform(.2, .46, (count, 1))
        height -= 2.2
        depth -= 1.4
        radius *= .78
    elif layer == 'undercoat':
        extent *= rng.uniform(.41, .73, (count, 1))
        depth += rng.uniform(0, 13, count)
        height -= 3.8
        radius *= 1.1
    elif layer == 'wisps':
        extent *= rng.uniform(.1, .32, (count, 1))
        depth -= rng.uniform(5, 12, count)
        curl *= 1.2
        radius *= .66
    elif layer == 'flyaways':
        height += rng.uniform(1, 6, (count, 1))
        extent *= rng.uniform(.35, 1, (count, 1))
        curl *= 2.4
        radius *= .56
    depth = depth[:, None] + rng.normal(0, 1.4, (count, children))
    shift = rng.normal(0, 1.24, (count, children, 1)) * tangent[:, None]
    starts = guides[:, :1] + shift + inward[:, None] * depth[..., None]
    roots = np.array([skin.find_nearest(p)[0][:] for p in starts.reshape(-1, 3)], 'f').reshape(starts.shape)
    roots -= .16 * normal[:, :1]
    guides += normal * ((height + rng.normal(0, .8, (count, guides.shape[1]))) * [0, .55, 1, 1, .9, .8, .6])[..., None]
    sweep = curl + np.sin(.21 * arc)[:, None, None] * 1.8
    guides += tangent[:, None] * sweep * np.array([0, 1, 1.8, .45, -.45, .5, 0])[None, :, None]
    t = np.linspace(0, 1, samples)
    u = extent * rng.uniform(.76, 1.04, (count, children))
    path = interpolate(guides, t * u[..., None])
    drift = (roots - guides[:, :1])[:, :, None]
    path += drift * np.exp(-2.6 * u[:, :, None, None] * t[:, None])
    path += tangent[:, None, None] * rng.normal(0, 1.25, (count, children, 1, 1)) * np.sin(4 * t[:, None])
    path += normal[:, None, :1] * rng.normal(0, .88, (count, children, 1, 1)) * np.sin(3 * t[:, None])
    if layer == 'flyaways':
        path += tangent[:, None, None] * rng.normal(0, 2.8, (count, children, 1, 1)) * np.sin(7 * t[:, None]) * t[:, None]
    if layer == 'wisps':
        path += tangent[:, None, None] * rng.normal(0, 3.2, (count, 1, 1, 1)) * np.sin(2.7 * t[:, None])
    radius = radius * (.62 + .38 * np.minimum(1, t * 9)) * (1 - .97 * t ** 3)
    return path.reshape(-1, samples, 3) @ HEAD_AXES, radius.reshape(-1, samples)


def temple_curls(rng, skin):
    """Lay short, fine strands along the curved skin in front of each ear."""
    count = 1100
    side = rng.choice([-1, 1], count)
    level = rng.uniform(6.6, 10.1, count)
    i = level.astype(int)
    start = SWEEP[i, 0] + np.diff(SWEEP[:, 0], axis=0)[i] * (level - i)[:, None]
    start[:, 0] *= side
    start += rng.normal(0, 2.6, start.shape)
    t = np.linspace(0, 1, 14)
    span = rng.uniform(6, 22, (count, 1))
    loop = rng.uniform(1, 5, (count, 1)) * np.sin(t * rng.uniform(3, 6, (count, 1)))
    reach = loop + rng.uniform(-5, 7, (count, 1)) * t
    paths = start[:, None] + np.stack((-reach * side[:, None] * .6, reach, -span * t), axis=2)
    paths = np.array([skin.find_nearest(p)[0][:] for p in paths.reshape(-1, 3)], 'f').reshape(paths.shape)
    lift = rng.uniform(.2, 2.4, (count, 1)) * np.sin(t * 2.8) - .08
    paths += unit(paths - [0, 0, 40]) * lift[..., None]
    radius = rng.uniform(.009, .027, (count, 1)) * (1 - .96 * t ** 2)
    return paths @ HEAD_AXES, radius


def wet_offset(curves, children):
    """Gather strands across their guide without stretching them along it or moving the roots."""
    locks = curves.reshape(-1, children, *curves.shape[1:])
    center = locks.mean(axis=1, keepdims=True)
    tangent = unit(np.gradient(center, axis=2))
    delta = center - locks
    delta -= tangent * (tangent * delta).sum(axis=-1, keepdims=True)
    t = np.linspace(0, 1, curves.shape[1])
    delta *= (.78 * (1 - np.exp(-6 * t)))[None, None, :, None]
    delta[:, :, :, 2] -= 2.8 * t ** 2
    return delta.reshape(curves.shape)
