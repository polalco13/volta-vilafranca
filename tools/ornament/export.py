"""Works out the pieces of files in this folder for pack.mjs.

  export.py scratch_folder sheets_folder file ...
Writes into the scratch folder <file>.json, the sizes and places of its pieces, and <file>.raw, their heights (float32, metres, -1 where there is nothing) and how open each dot is to the sky (uint8).
Writes into the sheets folder <file>-<n>.webp: sheets of 2.048 m with a dot every 2 mm, five grey pictures one below the other:
  how far the surface leans to the right and up (128 is not at all), how open it is to the sky, its height (255 is 0.128 m), and how much it stands out from what lies round it (crests above 128, hollows below).
"""
import json
import sys

import cv2
import numpy as np

from check import carve, load
from sculpt import NONE

SIDE, DOTS, GUTTER, TALL = 2.048, 1024, .012, .128


def openness(H, there, mm):
    z = np.where(there, np.maximum(H, 0), 0).astype(np.float32) * 1000 / mm
    o = np.ones_like(z)
    for r in (2.5, 6, 14, 30):
        q = r / mm
        o *= 1 - .5 * np.clip((cv2.GaussianBlur(z, (0, 0), q) - z) / q * 1.5, 0, 1)
    return o


def look(s, open_):
    """The five pictures of a piece at the scale of the sheets, with a margin in which its edge goes on."""
    m = int(round(GUTTER * 1000 / s.mm))
    H = cv2.copyMakeBorder(np.where(s.H > NONE / 2, s.H, -1).astype(np.float32), m, m, m, m, cv2.BORDER_CONSTANT, value=-1)
    there = H > -.5
    _, near = cv2.distanceTransformWithLabels((~there).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    own = np.zeros(near.max() + 1, np.int64)
    flat = np.flatnonzero(there.ravel())
    own[near.ravel()[flat]] = flat
    full = H.ravel()[own[near]]
    away = cv2.distanceTransform((~there).astype(np.uint8), cv2.DIST_L2, 5) * s.mm / 1000
    lean = np.maximum(full - away * 2.2, -.02)
    gy, gx = np.gradient(cv2.GaussianBlur(lean, (0, 0), .6 / s.mm), s.mm / 1000)
    n = np.stack([-gx, gy, np.ones_like(gx)])
    n /= np.sqrt((n ** 2).sum(0))
    o = cv2.copyMakeBorder(open_.astype(np.float32), m, m, m, m, cv2.BORDER_CONSTANT, value=0).ravel()[own[near]] * np.exp(-away * 60)
    z = np.maximum(lean, 0) * 1000 / s.mm
    crest = np.clip((z - cv2.GaussianBlur(z, (0, 0), 5 / s.mm)) / (3 / s.mm), -1, 1)
    k = SIDE * 1000 / DOTS / s.mm
    size = (int(round(H.shape[1] / k)), int(round(H.shape[0] / k)))
    return [cv2.resize(a.astype(np.float32), size, interpolation=cv2.INTER_AREA) for a in (n[0] * .5 + .5, n[1] * .5 + .5, o, np.clip(np.maximum(full, 0) / TALL, 0, 1), crest * .5 + .5)]


def main():
    out, sheets, files = sys.argv[1], sys.argv[2], sys.argv[3:]
    for f in files:
        done = []
        with open(f'{out}/{f}.raw', 'wb') as raw:
            for name, p in load(f).PIECES.items():
                s = carve(p)
                there = s.H > NONE / 2
                o = openness(s.H, there, s.mm)
                raw.write(np.where(there, s.H, -1).astype('<f4').tobytes())
                raw.write((o * 255).astype(np.uint8).tobytes())
                done.append((dict(name=name, nx=s.nx, ny=s.ny, mm=s.mm, ox=s.ox, oy=s.oy, h=s.h, deep=float(s.H.max()), levels=p.get('levels', [.002, .0045, .009])), look(s, o)))
        pages, x, y, row = [], DOTS, DOTS, 0
        for head, pics in sorted(done, key=lambda q: -q[1][0].shape[0]):
            h, w = pics[0].shape
            if x + w > DOTS:
                x, y, row = 0, y + row, 0
            if y + h > DOTS:
                pages.append([np.full((DOTS, DOTS), q, np.float32) for q in (.5, .5, 1, 0, .5)])
                x = y = row = 0
            for page, pic in zip(pages[-1], pics):
                page[y:y + h, x:x + w] = pic
            k = SIDE / DOTS
            head['page'], head['at'] = len(pages) - 1, [x * k + GUTTER + head['ox'], SIDE - (y * k + GUTTER + head['h'] - head['oy'])]
            x, row = x + w, max(row, h)
        for i, page in enumerate(pages):
            cv2.imwrite(f'{sheets}/{f}-{i}.webp', (np.vstack(page) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84])
        json.dump([head for head, _ in done], open(f'{out}/{f}.json', 'w'))
        print(f'{f}: {len(pages)} sheets, the last one filled to {(y + row) / DOTS:.0%}')


if __name__ == '__main__':
    main()
