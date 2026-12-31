"""Packs the light that bake.py worked out as pictures for the game. See docs/LINUS.md.

    uv run --no-project --with pillow --with numpy python -I tools/linus/pictures.py work/linus/raw public/data/linus

light-0 to light-4: light of the sky, where it comes from, light of the lamps, where that comes from, and what the suns of the three sunny hours throw on (red: morning, green: noon, blue: golden hour). view-*: what one sees all round in a room, for reflections.
All hold the root of the light. light.json says what white stands for.
"""
import json, pathlib, sys
import numpy as np
from PIL import Image

RAW, OUT = map(pathlib.Path, sys.argv[1:3])
SUNS = ('morning', 'noon', 'golden')
read = lambda n: np.load(RAW / f'{n}.npy')[::-1]
lit = sum(read(f'light-{k}').sum(2) for k in ('day', 'lamp')) > 6e-4
load = lambda n: spread(read(n), lit)
scales = json.loads((RAW / 'scales.json').read_text()); inside = read('inside') > 0.5; total = 0


def save(a, name, quality):
    """Light maps become AVIF, which keeps colour as fine as brightness. WebP keeps it half as fine, and indoors, where the eye is wide open, that shows as blocks."""
    global total
    fine = name.startswith('light'); path = OUT / f'{name}.{"avif" if fine else "webp"}'; image = Image.fromarray(np.clip(np.round(a * 255), 0, 255).astype(np.uint8))
    if fine: image.save(path, quality=quality, subsampling='4:4:4', speed=4)
    else: image.save(path, quality=quality, method=6, use_sharp_yuv=True)
    total += path.stat().st_size; print(name, path.stat().st_size // 1024, 'KB')


def spread(a, known):
    """Fills what no light reached, inside other things and between the pieces of the map, with the light of the nearest places."""
    w = known.astype(np.float32); a = a * w[..., None] if a.ndim == 3 else a * w; levels = []
    while min(w.shape) > 1: levels.append((a, w)); a, w = (q[0::2, 0::2] + q[1::2, 0::2] + q[0::2, 1::2] + q[1::2, 1::2] for q in (a, w))
    part = lambda w, a: w[..., None] if a.ndim == 3 else w; full = a / np.maximum(part(w, a), 1e-9)
    for a, w in reversed(levels):
        up = np.repeat(np.repeat(full, 2, 0), 2, 1); k = part(np.minimum(w, 1), a); full = np.where(k > 0, a / np.maximum(part(w, a), 1e-9) * k + up * (1 - k), up)
    return full


def root(a, scale):
    return np.sqrt(np.clip(a * scale, 0, 1))


def lean(source):
    """The share of the light from each of three directions, with the mean at the middle grey."""
    L = np.stack([load(f'lean-{source}-{i}') for i in range(3)], 2); return np.clip(L / np.maximum(L.mean(2, keepdims=True), 1e-5) / 2, 0, 1)


save(root(load('light-day'), np.where(inside, scales['day'], 1)[..., None]), 'light-0', 86); save(lean('day'), 'light-1', 72)
save(root(load('light-lamp'), scales['lamp']), 'light-2', 86); save(lean('lamp'), 'light-3', 70)
save(root(np.stack([load(f'light-{k}').mean(2) for k in SUNS], 2), np.where(inside, scales['sun'], 2)[..., None]), 'light-4', 82)
views = {}
for path in sorted(RAW.glob('view-*.npy')):
    a = np.load(path)[::-1]; white = float(np.clip(np.percentile(a, 99.9), 0.05, 12)); save(root(a, 1 / white), path.stem, 80); high = a.shape[0]; weight = np.sin((np.arange(high) + 0.5) / high * np.pi)[:, None, None]; views[path.stem[5:]] = dict(white=round(white, 4), mean=round(float((a * weight).sum() / weight.sum() / a.shape[1] / 3), 5))
(OUT / 'light.json').write_text(json.dumps(dict(scales=scales, views=views))); print(total // 1024, 'KB')
