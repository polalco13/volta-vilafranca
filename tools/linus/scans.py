"""Fetches the scanned surfaces of Studio OAK from Poly Haven (CC0) and packs them for the game. See docs/LINUS.md.

    uv run --no-project --with pillow --with numpy python -I tools/linus/scans.py work/linus/tex public/data/linus

Each surface becomes two pictures. NN-c.webp says how each dot differs from the mean colour of the surface (128 is the mean), so that the game can paint it in any colour. Differences in hue are kept to less than half, for the same reason.
NN-n.webp holds the slope to the right and upwards, the roughness, and in alpha how deep a dot lies.
Grain always runs up the picture.
"""
import json, pathlib, sys, urllib.request
import numpy as np
from PIL import Image

RAW, OUT = map(pathlib.Path, sys.argv[1:3])
SURFACES = [
    ('painted_brick', 1024, False), ('garage_floor', 1024, False), ('beige_wall_001', 512, False), ('plastered_wall', 768, False), ('walnut_veneer', 1024, False), ('oak_veneer_01', 1024, False), ('coated_pine_02', 1024, True), ('plywood', 512, True),
    ('green_metal_rust', 768, False), ('rust_coarse_01', 768, False), ('granular_concrete', 640, False), ('velour_velvet', 384, False), ('rough_linen', 512, False), ('curly_teddy_natural', 512, False), ('rusty_metal_sheet', 768, False), ('jogging_melange', 384, False),
]
HUES = {'coated_pine_02': 0.1, 'rust_coarse_01': 0.6}
AGENT = {'User-Agent': 'volta-studio/1.0'}


def fetch(url, path):
    """Downloads once and keeps the file."""
    if not path.exists():
        with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=120) as r: path.write_bytes(r.read())
    return path


def maps(name, side):
    """Colour, normals, height and (shade, roughness, metal) of a surface as arrays from 0 to 1."""
    files = json.loads(fetch(f'https://api.polyhaven.com/files/{name}', RAW / f'{name}.json').read_text()); pictures = {}
    for ours, theirs in (('colour', ('Diffuse', 'diffuse')), ('normal', ('nor_gl',)), ('height', ('Displacement', 'displacement')), ('arm', ('arm',))):
        key = next((k for k in theirs if k in files), None)
        if key is None: pictures[ours] = None; continue
        image = Image.open(fetch(files[key]['2k']['jpg']['url'], RAW / f'{name}-{ours}.jpg')); wide = np.asarray(image.convert('L' if ours == 'height' else 'RGB').resize((side, side), Image.LANCZOS), np.float32) / 255
        pictures[ours] = wide
    return pictures


def save(a, path, quality):
    Image.fromarray(np.clip(np.round(a * 255), 0, 255).astype(np.uint8)).save(path, quality=quality, method=6, use_sharp_yuv=True, alpha_quality=60, exact=True)
    return path.stat().st_size


RAW.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True); total = 0
for i, (name, side, turned) in enumerate(SURFACES):
    m = maps(name, side); colour, normal, height, arm = m['colour'] ** 2.2, m['normal'], m['height'], m['arm']
    mean = np.maximum(colour.reshape(-1, 3).mean(0), 0.03); detail = colour / mean; grey = detail @ np.array([0.3, 0.59, 0.11], np.float32); detail = np.sqrt(np.clip(grey[..., None] * np.clip(detail / np.maximum(grey, 1e-3)[..., None], 0.05, 4) ** HUES.get(name, 0.45), 0, 4) / 4)
    height = np.zeros(colour.shape[:2], np.float32) + 0.5 if height is None else (height - np.percentile(height, 1)) / max(1e-4, np.percentile(height, 99) - np.percentile(height, 1))
    x, y, rough = normal[..., 0], normal[..., 1], arm[..., 1]
    if turned: detail, height, rough = (np.rot90(q) for q in (detail, height, rough)); x, y = np.rot90(1 - y), np.rot90(x)
    size = save(detail, OUT / f'{i:02}-c.webp', 74) + save(np.stack([x, y, rough, np.clip(height, 0, 1)], 2), OUT / f'{i:02}-n.webp', 76); total += size
    print(f'{i:02} {name:22} mean {np.round(mean, 3)} roughness {rough.mean():.2f} height {height.mean():.2f} {size // 1024} KB')
print(total // 1024, 'KB')
