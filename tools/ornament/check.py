"""Lays a carved piece beside the photograph it was traced from.

  check.py trace view x0 x1 y0 y1 z out.jpg [dots a metre]     the photograph square on with a grid of centimetres, to read places from
  check.py file.py piece [piece ...]                            photograph, relief, and the lines of the relief over the photograph -> $SURVEY/render/ornament/<file>_<piece>.jpg

file.py stands in this folder and has PIECES = { name: dict(size=(w, h), draw=function, seen=(view, x, y, z), ...) }.
  seen: the view of tools/survey/bench.py, and where 0, 0 of the piece lies in the frame of the house. flip: the photograph shows it mirrored. wide: metres of wall shown round it.
"""
import importlib.util
import os
import sys

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '../survey')]
from bench import WORK, photo, rect  # noqa: E402
from sculpt import NONE, Relief, shaded  # noqa: E402


def load(name):
    f = os.path.join(HERE, name if name.endswith('.py') else name + '.py')
    spec = importlib.util.spec_from_file_location(os.path.basename(f)[:-3], f)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def carve(piece, mm=1.0):
    s = Relief(*piece['size'], mm=piece.get('mm', mm), origin=piece.get('origin', (.5, .5)))
    piece['draw'](s)
    return s.worn(piece.get('soft', .7), piece.get('chips', .2))


def cut(view, x0, x1, y0, y1, z, r, house=None):
    im, c = photo(view)
    item = dict(view=view, at=[x0, x1, y0, y1], z=z, r=r)
    if house:
        item['house'] = house
    a, sharp = rect(im, c, item)
    lo, hi = np.percentile(a, [1, 99.5])
    return np.clip((a.astype(np.float32) - lo) / max(hi - lo, 1) * 255, 0, 255).astype(np.uint8), sharp


def grid(a, x0, y1, r, every=.01):
    a = a.copy()
    h, w = a.shape[:2]
    step = every if every * r >= 9 else .05
    for k in range(int(np.ceil(x0 / step)), int((x0 + w / r) / step) + 1):
        X = int((k * step - x0) * r)
        big = k % 5 == 0
        cv2.line(a, (X, 0), (X, h), (0, 220, 255) if big else (150, 200, 210), 1)
        if big:
            cv2.putText(a, f'{k * step:.2f}', (X + 2, 11), 0, .38, (0, 0, 255), 1, cv2.LINE_AA)
    for k in range(int(np.ceil((y1 - h / r) / step)), int(y1 / step) + 1):
        Y = int((y1 - k * step) * r)
        big = k % 5 == 0
        cv2.line(a, (0, Y), (w, Y), (0, 220, 255) if big else (150, 200, 210), 1)
        if big:
            cv2.putText(a, f'{k * step:.2f}', (2, Y - 2), 0, .38, (0, 0, 255), 1, cv2.LINE_AA)
    return a


def main():
    if sys.argv[1] == 'trace':
        view, (x0, x1, y0, y1, z), out = sys.argv[2], map(float, sys.argv[3:8]), sys.argv[8]
        r = float(sys.argv[9]) if len(sys.argv) > 9 else min(1400 / (x1 - x0), 1400 / (y1 - y0))
        a, sharp = cut(view, x0, x1, y0, y1, z, r)
        cv2.imwrite(out, np.hstack([a, np.full((a.shape[0], 6, 3), 255, np.uint8), grid(a, x0, y1, r)]) if a.shape[1] < 1000 else grid(a, x0, y1, r), [1, 92])
        return print(out, a.shape, f'the photograph has {sharp:.0f} dots a metre here')
    m = load(sys.argv[1])
    os.makedirs(WORK + 'render/ornament', exist_ok=True)
    for name in sys.argv[2:] or list(m.PIECES):
        p = m.PIECES[name]
        s = carve(p)
        k = max(1, min(4, 620 / max(s.H.shape)))
        pic = cv2.resize(shaded(s), None, fx=k, fy=k, interpolation=cv2.INTER_LINEAR)
        row = [pic]
        if p.get('seen'):
            view, x, y, z = p['seen'][:4]
            w, h = p['size']
            ox, oy = (q * v for q, v in zip(p.get('origin', (.5, .5)), (w, h)))
            r = pic.shape[1] / w
            x0 = x - (w - ox if p.get('flip') else ox)
            a, _ = cut(view, x0, x0 + w, y - oy, y - oy + h, z, r, p.get('house'))
            a = cv2.resize(a, pic.shape[1::-1])
            if p.get('flip'):
                a = a[:, ::-1]
            H = cv2.resize(np.where(s.H > NONE / 2, s.H, -.004).astype(np.float32), pic.shape[1::-1])
            g = np.hypot(cv2.Sobel(H, cv2.CV_32F, 1, 0), cv2.Sobel(H, cv2.CV_32F, 0, 1))
            lines = a.copy()
            lines[g > np.percentile(g, 90)] = (60, 60, 255)
            row = [a, pic, cv2.addWeighted(a, .45, lines, .55, 0)]
        gap = np.full((pic.shape[0], 6, 3), 255, np.uint8)
        out = f"{WORK}render/ornament/{os.path.basename(sys.argv[1]).replace('.py', '')}_{name}.jpg"
        cv2.imwrite(out, np.hstack([q for a in row for q in (a, gap)][:-1]), [1, 92])
        there = s.H > NONE / 2
        print(f'{out}: {s.nx} x {s.ny} dots, up to {s.H[there].max() * 1000:.0f} mm high')


if __name__ == '__main__':
    main()
