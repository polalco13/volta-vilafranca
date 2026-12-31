"""Draws what one sees all round from the middle of a room in Studio OAK, once for each source of light. The game mirrors these views. See docs/LINUS.md.

    blender -b --python-exit-code 1 -P tools/linus/views.py -- Studio-OAK-v16.glb work/linus/raw hall|office [quality]
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import light
from model import build

SRC, RAW, VIEW, *REST = sys.argv[sys.argv.index('--') + 1:]
QUALITY = float(REST[0]) if REST else 1

parts, lamps = build(SRC); parts['far'].hide_render = parts['turf'].hide_render = True
light.dull(bpy.data.images.new('unused', 8, 8, float_buffer=True)); light.town(); light.setting(lamps); light.lean(light.FLAT)
for source in ('day', 'lamp', *light.SUNS):
    np.save(os.path.join(RAW, f'view-{VIEW}-{source}.npy'), light.panorama(VIEW, source, max(16, int(256 * QUALITY))).astype(np.float32)); print('VIEW', VIEW, source, flush=True)
