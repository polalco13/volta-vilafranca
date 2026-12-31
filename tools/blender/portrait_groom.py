"""Scalp coordinates and lock shapes for the portrait, in face-aligned millimetres."""

import numpy as np

from portrait_hair import HEAD_AXES, interpolate, unit


CROWN = np.array([0., 0., 45.])
RIM = np.array([
    [0, 91], [18, 90], [32, 88], [40, 90], [45, 98], [49, 114], [53, 134], [55, 152],
    [58, 174], [62, 173], [71, 162], [79, 155], [88, 156], [102, 158], [108, 161],
    [114, 177], [120, 202], [129, 222], [147, 238], [180, 246],
])


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def rim(q):
    x, y = q.T
    angle = np.degrees(np.arctan2(x, y))
    return np.interp(abs(angle), *RIM.T) + 1.4 * np.sin(angle * .29) + .75 * np.sin(angle * .68)


def follicles(seed, spacing, children):
    """Distribute lock centers on a polar scalp chart. Return a separate root per child, plus its guide center."""
    rng = np.random.default_rng(seed)
    axis = np.arange(-248, 249, spacing)
    q = np.stack(np.meshgrid(axis, axis), axis=-1).reshape(-1, 2)
    q += rng.uniform(-.49, .49, q.shape) * spacing
    r = np.linalg.norm(q, axis=1)
    keep = (r < rim(q)) & (rng.random(len(r)) < np.sinc(r / (96 * np.pi)))
    q = q[keep]
    scatter = rng.normal(0, .56 * spacing, (len(q), children, 2)).clip(-2 * spacing, 2 * spacing)
    roots = (q[:, None] + scatter).reshape(-1, 2)
    excess = np.maximum(0, np.linalg.norm(roots, axis=1) - rim(roots) - rng.uniform(-1, 1, len(roots)))
    roots -= unit(roots) * (1.3 * excess)[:, None]
    return q, roots.reshape(len(q), children, 2)


def scalp(skin, q):
    """Unroll the chart from the crown. Sample the head, not the ear shells, along the lower sides."""
    angle = np.linalg.norm(q, axis=-1, keepdims=True) / 96
    normal = np.concatenate((unit(q) * np.sin(angle), np.cos(angle)), axis=-1)
    rays = normal.reshape(-1, 3)
    hits = np.array([skin.ray_cast(CROWN, direction)[3] or 94 for direction in rays]).reshape(angle.shape)
    limit = 86.8 - 1.8 * normal[..., :1] + 8 * smooth((abs(normal[..., 1:2]) - .2) / .64)
    length = hits + smooth((angle - 1.63) / .09) * (np.minimum(hits, limit) - hits)
    return CROWN + normal * length, normal


def hairline(skin):
    """Lay short hairs across the transition from forehead to scalp, below the longer locks."""
    q, roots = follicles(91, 2.55, 12)
    front = (q[:, 1] > 28) & (np.abs(q[:, 0]) < 88)

    def brush(q, rng, t):
        x = q[:, :1]
        spread = (.23 * x + 7 * np.sin(.12 * x) + rng.normal(0, 7, x.shape)) * t
        back = -rng.uniform(23, 45, x.shape) * t
        path = q[:, None] + np.stack((spread, back), axis=-1)
        height = rng.uniform(1.6, 3.8, x.shape) * np.sin(2.6 * t)
        return path, height, np.zeros_like(x)

    return locks(skin, q[front], roots[front], brush, 894, samples=16)


def part(y):
    return 10 + .14 * y + 1.6 * np.sin(y / 23)


def side_part(q, rng, t):
    x, y = q.T[:, :, None]
    r = np.linalg.norm(q, axis=1, keepdims=True)
    d = x - part(y)
    bank = np.sign(d)
    front = smooth((y + 22) / 86)
    upper = smooth((154 - r) / 78)
    top = upper * smooth((y + 80) / 64)
    boundary = smooth((rim(q)[:, None] - r) / 56)
    fringe = smooth((y - 29) / 43) * smooth((64 - abs(d)) / 54)
    reach = np.where(bank < 0, 108, 88) - abs(d) * .36
    swing = np.sin(.15 * x + .046 * y) + .4 * np.sin(.31 * y + .08 * x)
    across = reach * rng.uniform(.86, 1.16, x.shape) + 9 * swing - fringe * (19 + swing * 8)
    dx = bank * across * (.84 * t + .16 * np.sin(t * np.pi / 2))
    fall = 55 - .38 * y - .32 * abs(d) + 8.5 * swing + fringe * (13 - 10 * swing)
    dy = (fall + rng.normal(0, 7, x.shape)) * t - front * 6 * np.sin(t * 1.72 * np.pi)
    bend = (7 + 4 * swing - fringe * 7) * np.sin(t * np.pi) * bank
    trail = np.stack((dx + bend, dy), axis=-1)
    outer = unit(q - [6, 8])
    outer[:, 1] -= .53 * smooth((q[:, 1] + 85) / 70)
    side = unit(outer)[:, None] * (t * (9 + 41 * boundary))[..., None]
    path = q[:, None] + side + top[..., None] * (trail - side)
    lift = (1.3 + 3.9 * boundary + top * (9 + 7 * front + 3.7 * swing)) * rng.uniform(.64, 1.24, x.shape)
    taper = 1 - .72 * smooth((abs(path[..., 0]) - 62) / 58)
    height = taper * lift * (np.sin(t * 2.85) + .31 * t) + top * front * 3 * np.sin(2 * np.pi * t)
    height += fringe * 8 * t ** 3
    return path, height, top


def crop(q, rng, t):
    x, y = q.T[:, :, None]
    r = np.linalg.norm(q, axis=1, keepdims=True)
    upper = smooth((137 - r) / 58) * smooth((y + 90) / 55)
    edge = smooth((rim(q)[:, None] - r) / 52)
    fringe = smooth((y - 36) / 44) * smooth((74 - abs(x)) / 50)
    curl = np.sin(.19 * x + .087 * y) + .66 * np.cos(.21 * y - .095 * x)
    flick = .16 * curl + rng.normal(0, .13, x.shape)
    whorl = unit(q - [14, -53])[:, None]
    sweep = np.stack((-.57 + flick + .17 * np.sin(.12 * y), .9 + .09 * curl), axis=-1)
    direction = unit(whorl + upper[..., None] * (sweep - whorl))
    length = 8 + 19 * edge + 39 * upper + fringe * (1 + curl * 4)
    travel = length * t * rng.uniform(.72, 1.16, x.shape)
    twist = (3.4 * curl + 4 * flick) * np.sin(t * np.pi) * upper
    path = q[:, None] + direction * travel[..., None] + twist[..., None] * [1, .24]
    lift = (1.2 + 2.4 * edge + upper * (9 + 2.4 * curl)) * rng.uniform(.7, 1.21, x.shape)
    height = lift * (np.sin(2.48 * t) + t * (.12 + flick * .45))
    return path, height, upper


FORELOCKS = [
    [(13, 69, 0), (7, 67, 14), (-9, 76, 22), (-25, 96, 20), (-36, 118, 14), (-50, 133, 9)],
    [(18, 79, 0), (9, 78, 13), (-8, 87, 19), (-20, 107, 15), (-32, 121, 11), (-49, 125, 9)],
    [(9, 77, 0), (-3, 73, 16), (-23, 80, 24), (-38, 101, 19), (-50, 117, 13), (-72, 123, 8)],
    [(13, 61, 0), (-9, 62, 18), (-29, 76, 25), (-48, 96, 22), (-61, 110, 17), (-78, 118, 13)],
    [(5, 65, 0), (-16, 63, 18), (-37, 76, 24), (-58, 95, 19), (-68, 109, 13), (-88, 110, 11)],
    [(-2, 60, 0), (-26, 59, 20), (-48, 69, 24), (-63, 88, 19), (-82, 98, 14), (-105, 97, 9)],
    [(-7, 56, 0), (-34, 57, 22), (-55, 66, 23), (-80, 87, 20), (-105, 89, 15), (-122, 76, 10)],
    [(27, 73, 0), (34, 68, 13), (49, 78, 19), (61, 93, 17), (70, 107, 14), (85, 110, 11)],
    [(31, 65, 0), (45, 59, 15), (59, 71, 20), (75, 88, 18), (90, 97, 13), (108, 93, 8)],
    [(34, 53, 0), (47, 52, 16), (72, 63, 23), (89, 75, 18), (110, 79, 11), (132, 71, 7)],
]


def forelocks(skin):
    """Detail the fringe independently of crown density. Knots are (lateral, forward, lift) on the scalp chart."""
    rng = np.random.default_rng(952)
    sections = np.repeat(np.array(FORELOCKS, 'f'), [7, 13, 32, 24, 39, 38, 26, 17, 26, 28], axis=0)
    sections[:, :, :2] += rng.normal(0, 2.4, (len(sections), 1, 2))
    sections[:, :, 2] *= rng.uniform(.87, 1.07, (len(sections), 1))
    q = sections[:, 0, :2]
    roots = q[:, None] + rng.normal(0, 1.8, (len(q), 16, 2))

    def fringe(q, rng, t):
        path = interpolate(sections, t)
        return path[..., :2], path[..., 2], np.ones((len(q), 1))

    return locks(skin, q, roots, fringe, 1272)


def tied(q, rng, t):
    angle = np.linalg.norm(q, axis=1, keepdims=True) / 96
    x, y = (unit(q) * np.sin(angle)).T[:, :, None]
    start = np.arctan2(y, np.cos(angle))
    arc = start * (1 - t) - 2.24 * t
    bank = x * (1 - smooth((t - .2) / .86))
    bank += .05 * np.sin(4.5 * t + 6 * x) * np.sin(np.pi * t)
    radius = np.sqrt(np.maximum(.001, 1 - bank ** 2))
    direction = np.stack((bank, np.sin(arc) * radius), axis=-1)
    path = unit(direction) * (96 * np.arccos(np.cos(arc) * radius))[..., None]
    upper = smooth((q[:, 1:2] + 30) / 95)
    height = (6 + 8 * upper) * rng.uniform(.68, 1.24, x.shape) * np.sin(3.2 * t)
    return path, height, upper


def locks(skin, q, roots, shape, seed, samples=32):
    """Keep the follicle fixed while styling the guide and its smaller daughter locks. Return dry and rainy curves."""
    rng = np.random.default_rng(seed)
    n, children = roots.shape[:2]
    t = np.linspace(0, 1, 9)[None, :]
    path, height, upper = shape(q, rng, t)
    base, normal = scalp(skin, path)
    guides = base + normal * height[..., None]
    if shape is tied:
        guides[:, -1] = rng.normal([0, -104, -49], [3, 3, 4], (n, 3))
    if shape is side_part:
        roots = roots.copy()
        x, y = roots.transpose(2, 0, 1)
        bank = np.sign(q[:, :1] - part(q[:, 1:]))
        x += bank * np.maximum(.25 - bank * (x - part(y)), 0) * smooth((y + 52) / 58)
    spread, outward = scalp(skin, roots)
    attachments = np.array([skin.find_nearest(p)[0][:] for p in spread.reshape(-1, 3)])
    attachments = attachments.reshape(spread.shape) - .13 * outward
    first = attachments - guides[:, :1]
    width = rng.uniform(.64, 1.52, (n, 1))
    sideways = unit(np.cross(normal, np.gradient(guides, axis=1)))
    phase = rng.uniform(0, 6.28, (n, 1))
    bend = width * (1.15 + upper * 2.2) * np.sin(phase + 5.2 * t) * t
    guides += sideways * bend[..., None]
    guides += normal * (rng.normal(0, .7, (n, 1)) * np.sin(7 * t) * t)[..., None]
    u = np.linspace(0, 1, samples)[None, None, :]
    length = rng.uniform(.82, 1.065, (n, children, 1))
    length[:, 0] += .048
    if shape is tied:
        length = .962 + .04 * length
    curves = interpolate(guides, u * length)
    axis = unit(interpolate(normal, u * length))
    across = unit(interpolate(sideways, u * length))
    fine = rng.random((n, children, 1)) < .07
    split = rng.normal(0, 1.4, (n, 3, 1))[:, np.arange(children) % 3]
    split += rng.normal(0, .55, (n, children, 1))
    curl = rng.uniform(0, 6.28, (n, children, 1)) + u * rng.uniform(6, 14, (n, children, 1))
    wave = (.28 + 1.45 * fine) * np.sin(curl)
    rise = (.18 + .95 * fine) * np.cos(curl) + fine * rng.uniform(0, 4, (n, children, 1))
    drift = first[:, :, None] * (1 - .93 * u[..., None])
    drift += (across * (split + wave)[..., None] + axis * rise[..., None]) * (u * (2 - u))[..., None]
    curves += drift
    gather = rng.uniform(.53, .88, (n, 1, 1)) * (1 - np.exp(-5 * u))
    wet = -drift * gather[..., None]
    wet -= axis * (interpolate(height[..., None], u * length) * .32)
    wet[..., 2] -= (1.4 + upper[:, :, None] * 4.1) * u ** 2
    radius = rng.uniform(.029, .055, (n, children, 1)) * (1 - .34 * fine) * (1 - .96 * u ** 3.8)
    if shape is tied:
        wet *= (1 - smooth((u - .75) / .25))[..., None]
    return (curves.reshape(-1, samples, 3) @ HEAD_AXES, radius.reshape(-1, samples),
            wet.reshape(-1, samples, 3) @ HEAD_AXES)
