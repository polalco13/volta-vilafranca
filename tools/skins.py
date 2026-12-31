"""Turns scans of real surfaces into the skins of the measured houses (src/monument/skin.js).

  python tools/skins.py folder_with_scans [name ...]

folder_with_scans/<name of the scan>/ holds color.jpg, normal.jpg (GL), opacity.jpg as ambientCG and Poly Haven hand them out (CC0). Each has its credit in src/credits/tx-skin-<id>.json.
Writes public/data/skins/<id>.webp (colour as a ratio to its own mean: the square root of half of it) and <id>-s.webp (slopes: to the right in the upper half, upwards in the lower half,
0.5 is level and the ends stand for the `steep` that it prints; src/monument/skin.js wants that number).
The colour of a wall is measured on photographs of the house; the scan only says how it varies.

SKINS: id -> scan, metres that the finished tile covers, how much of its broad blotches stays (1 all), and `quilt` to sew it anew without the joints of the scan or `colour` to leave its slopes out.
QUILTED: metres that such a scan covers. MASKS: three grey pictures in one layer.
A scan whose mean slope is below FLAT kept no relief: its dark specks are taken for pits and its pale ones for grains, PIT metres from black to white.
"""
import os
import sys

import cv2
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'public/data/skins')
N = 1024
FLAT = .02
PIT = .0005

SKINS = {
    'dressed': ('marble_01', 1.0, .55, 'quilt'),
    'hammered': ('rough_concrete', 1.2, .5, ''),
    'patina': ('Marble026', 1.3, .6, ''),
    'ochre': ('yellow_plaster', 2.0, .8, ''),
    'granite': ('Granite002A', .5, .6, ''),
    'crust': ('worn_mossy_plasterwall', 1.8, 1, 'colour'),
}
QUILTED = {'marble_01': 1.5}
MASKS = {
    'runs': [('Leaking001', 'opacity'), ('Leaking003', 'opacity'), ('Leaking005', 'opacity')],
    'dirt': [('SurfaceImperfections003', 'color'), ('SurfaceImperfections008', 'color'), ('Leaking002', 'opacity')],
}


def read(folder, scan, kind, grey=False):
    im = cv2.imread(f'{folder}/{scan}/{kind}.jpg', cv2.IMREAD_GRAYSCALE if grey else cv2.IMREAD_COLOR)
    if im is None:
        raise SystemExit(f'{folder}/{scan}/{kind}.jpg is missing. Fetch the scan (2K, JPG) from ambientCG or Poly Haven.')
    return im.astype(np.float32) / 255


def quilt(maps, metres, size, patch=.2, seed=3):
    """A tile without joints, sewn together from places of the scan that have none (after Efros and Freeman). maps: arrays of the same size that are cut alike; the last holds the slopes."""
    rng = np.random.default_rng(seed)
    h, w = maps[0].shape[:2]
    p = round(patch / metres * w)
    o = p // 3
    step = p - o
    slopes = cv2.GaussianBlur(maps[-1], (0, 0), 2)
    edge = np.hypot(slopes[..., 0], slopes[..., 1])
    rough = cv2.boxFilter((edge > np.percentile(edge, 98.5)).astype(np.float32), -1, (p, p), borderType=cv2.BORDER_REFLECT)
    calm = np.percentile(rough, 30)
    ok = [(y, x) for y in range(0, h - p, 12) for x in range(0, w - p, 12) if rough[y + p // 2, x + p // 2] <= calm]
    n = max(3, round(size / metres * w / step))
    full = n * step
    out = [np.zeros((full + o, full + o) + m.shape[2:], np.float32) for m in maps]
    light = maps[0].mean(2) if maps[0].ndim == 3 else maps[0]
    canvas = np.zeros((full + o, full + o), np.float32)
    for i in range(n):
        for j in range(n):
            y, x = i * step, j * step
            want = canvas[y:y + p, x:x + p]
            mask = np.zeros((p, p), np.float32)
            if i:
                mask[:o] = 1
            if j:
                mask[:, :o] = 1
            if i == n - 1:
                want = want.copy(); want[-o:] = canvas[:o, x:x + p]; mask[-o:] = 1
            if j == n - 1:
                want = want.copy(); want[:, -o:] = canvas[y:y + p, :o]; mask[:, -o:] = 1
            tries = [ok[k] for k in rng.integers(0, len(ok), 160)]
            cost = [((light[a:a + p, b:b + p] - want) ** 2 * mask).sum() for a, b in tries]
            a, b = tries[int(np.argmin(cost))]
            ramp = np.ones((p, p), np.float32)
            soft = cv2.GaussianBlur(np.pad(np.zeros((p - o, p - o), np.float32) + 1, o // 2 + p % 2), (0, 0), o * .16)[:p, :p]
            if i:
                ramp[:o] = np.minimum(ramp[:o], np.linspace(0, 1, o)[:, None])
            if j:
                ramp[:, :o] = np.minimum(ramp[:, :o], np.linspace(0, 1, o)[None])
            ramp = np.clip((ramp - .5) * 4 + .5, 0, 1) if soft.shape == ramp.shape else ramp
            for m, q in zip(maps, out):
                r = ramp if m.ndim == 2 else ramp[..., None]
                q[y:y + p, x:x + p] = q[y:y + p, x:x + p] * (1 - r) + m[a:a + p, b:b + p] * r
            canvas[y:y + p, x:x + p] = canvas[y:y + p, x:x + p] * (1 - ramp) + light[a:a + p, b:b + p] * ramp
    done = []
    r = np.linspace(0, 1, o)
    for q in out:
        for axis in (0, 1):
            q = np.moveaxis(q, axis, 0)
            t = r.reshape((-1,) + (1,) * (q.ndim - 1))
            q[:o] = q[full:full + o] * (1 - t) + q[:o] * t
            q = np.moveaxis(q[:full], 0, axis)
        done.append(q)
    return done


def even(a, keep):
    """Takes broad blotches out, so that the repeat of the tile does not show; keep: the share that stays."""
    s = a.shape[0] / 7
    pad = int(s * 2.5)
    broad = cv2.GaussianBlur(cv2.copyMakeBorder(a, pad, pad, pad, pad, cv2.BORDER_WRAP), (0, 0), s)[pad:-pad, pad:-pad]
    mean = a.reshape(-1, *a.shape[2:]).mean(0)
    return broad, mean, keep


def skin(folder, name):
    scan, metres, keep, way = SKINS[name]
    colour = read(folder, scan, 'color') ** 2.2
    n = read(folder, scan, 'normal')[..., ::-1] * 2 - 1
    slopes = n[..., :2] / np.maximum(n[..., 2:], .25)
    if slopes.shape[:2] != colour.shape[:2]:
        slopes = cv2.resize(slopes, colour.shape[1::-1], interpolation=cv2.INTER_AREA)
    if way == 'quilt':
        colour, slopes = quilt([colour, slopes], QUILTED[scan], metres)
    colour, slopes = [cv2.resize(m, (N, N), interpolation=cv2.INTER_AREA) for m in (colour, slopes)]
    broad, mean, k = even(colour, keep)
    ratio = colour / (broad * (1 - k) + mean * k)
    ratio /= ratio.reshape(-1, 3).mean(0)
    slopes = slopes - even(slopes, 0)[0]
    if np.sqrt((slopes ** 2).mean()) < FLAT:
        light = np.clip(ratio.mean(2), .4, 1.6) * PIT * N / metres
        wrap = cv2.copyMakeBorder(light, 1, 1, 1, 1, cv2.BORDER_WRAP)
        slopes = slopes + np.dstack([wrap[1:-1, :-2] - wrap[1:-1, 2:], wrap[2:, 1:-1] - wrap[:-2, 1:-1]]) / 2
    steep = float(np.percentile(np.abs(slopes), 99.6))
    save(name, np.sqrt(np.clip(ratio / 2, 0, 1)), 84)
    if way != 'colour':
        save(name + '-s', np.vstack([slopes[..., 0], slopes[..., 1]]) / steep / 2 + .5, 70)
    print(f"  {name}: {{ size: {metres}, steep: {steep:.3f} }},  contrast {ratio.mean(2).std():.3f}, slope {np.sqrt((slopes ** 2).mean()):.3f}")


def mask(folder, name):
    L = []
    for scan, kind in MASKS[name]:
        a = cv2.resize(read(folder, scan, kind, True), (N, N), interpolation=cv2.INTER_AREA)
        L.append(np.clip(a / max(np.percentile(a, 99.7), .05), 0, 1))
    save(name, np.dstack(L[::-1]), 86)
    print(name, 'mask')


def save(name, a, quality):
    os.makedirs(OUT, exist_ok=True)
    f = f'{OUT}/{name}.webp'
    cv2.imwrite(f, np.round(a * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, quality])
    print('  ', os.path.basename(f), os.path.getsize(f) // 1024, 'KB')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    want = sys.argv[2:] or [*SKINS, *MASKS]
    for q in want:
        (skin if q in SKINS else mask)(sys.argv[1], q)
