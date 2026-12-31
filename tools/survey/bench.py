"""Photograph beside game, square on and to scale, for any part of a front.

  bench.py list.json out_folder [--no-game] [--quality ultra] [--root checkout] [--time noon] [--rain]

list.json: [{ "name": "lion", "view": "26a", "at": [x0, x1, y0, y1], "z": 0.4, "r": 500 }, ...]
  at: metres in the house's own frame, x to the right from the middle of the front as seen from the street, y above the pavement before it.
  z: how far the piece stands before the building line; what lies deeper or nearer is shifted. r: dots a metre.
  plane: [x0, z0, x1, z1] instead of z for a front that turns away; x in `at` then runs along it from its left end.
Views and the size of their photographs stand in $SURVEY/survey/views.json: { id: { house, cam, photo, stretch } }.
Prints mean colour, contrast and the detail at five sizes for both, after the light of the two has been matched on the whole piece.
"""
import json, math, os, subprocess, sys
import cv2, numpy as np
from cam import cvec, project, world
from frame import ROOT, WORK

LINE = {'even': 30.06, 'odd': -31.62}
VIEWS = json.load(open(WORK + 'survey/views.json'))
PLOTS = json.load(open(WORK + 'survey/fronts.json'))
arg = lambda k, d=None: sys.argv[sys.argv.index('--' + k) + 1] if '--' + k in sys.argv else d
_photos = {}


def place(house, x, z, plane=None):
    """(s, t) of points x along the front, z before it."""
    h = PLOTS[house]
    if plane:
        x0, z0, x1, z1 = plane
        l = math.hypot(x1 - x0, z1 - z0)
        ux, uz = (x1 - x0) / l, (z1 - z0) / l
        x, z = x0 + ux * x - uz * z, z0 + uz * x + ux * z
    mid = (h['from'] + h['to']) / 2
    return (mid - x, LINE['even'] - z) if h['side'] == 'even' else (mid + x, LINE['odd'] + z)


def photo(view):
    if view not in _photos:
        v = VIEWS[view]
        im = cv2.imread(WORK + v['photo'])
        if v.get('stretch'):
            im = cv2.resize(im, None, fx=1, fy=v['stretch'], interpolation=cv2.INTER_CUBIC)
        c = json.load(open(WORK + v['cam']))
        k = im.shape[1] / c['w']
        c = {**c, 'w': im.shape[1], 'h': im.shape[0], 'f': c['f'] * k, 'cy': c.get('cy', c['h'] / 2) * k}
        if 'cx' in c:
            c['cx'] = c['cx'] * k
        _photos[view] = im, c
    return _photos[view]


def rect(im, c, item):
    x0, x1, y0, y1 = item['at']
    R = item.get('r', 300)
    w, h = round((x1 - x0) * R), round((y1 - y0) * R)
    X, Y = np.meshgrid(x0 + (np.arange(w) + .5) / R, y1 - (np.arange(h) + .5) / R)
    house = item.get('house') or VIEWS[item['view']]['house']
    s, t = place(house, X, np.full_like(X, item.get('z', 0)), item.get('plane'))
    v = cvec(c)
    if 'cx' in c:
        v[8] = c['cx']
    q = project(v, world(s, t, Y + PLOTS[house]['pave'])).astype(np.float32)
    step = np.hypot(np.gradient(q[..., 0], axis=1), np.gradient(q[..., 1], axis=1)).mean()
    if step > 1.6:
        k = step
        small = cv2.GaussianBlur(im, (0, 0), k * .45)
        return cv2.remap(small, q[..., 0], q[..., 1], cv2.INTER_LINEAR, borderValue=(40, 40, 40)), step * R
    return cv2.remap(im, q[..., 0], q[..., 1], cv2.INTER_CUBIC, borderValue=(40, 40, 40)), step * R


def camera_for(item):
    """A camera of the game at the place of the photographer that looks at the piece."""
    c = photo(item['view'])[1]
    house = item.get('house') or VIEWS[item['view']]['house']
    x0, x1, y0, y1 = item['at']
    s, t = place(house, np.array([x0, x1, x0, x1, (x0 + x1) / 2]), np.full(5, float(item.get('z', 0))), item.get('plane'))
    P = world(s, t, np.array([y0, y0, y1, y1, (y0 + y1) / 2]) + PLOTS[house]['pave'])
    C = world(c['s'], c['t'], c['y'])
    d = P[4] - C
    yaw = math.degrees(math.atan2(d[0], -d[2])) % 360
    pitch = math.degrees(math.atan2(d[1], math.hypot(d[0], d[2])))
    probe = dict(s=c['s'], t=c['t'], y=c['y'], yaw=yaw, pitch=pitch, roll=0, f=1000, k1=0, w=0, h=0, cy=0)
    q = project(cvec(probe), P[:4])
    half = np.abs(q).max(0) * 1.06
    w = 1500
    h = int(np.clip(w * half[1] / half[0], 500, 1700))
    f = min(w / 2 / half[0], h / 2 / half[1]) * 1000
    road = (0.0185 * c['s'] + 22.38 if c['t'] > 20 else 0.0141 * c['s'] + 22.828 if c['t'] < -20 else .0145 * c['s'] + 22.876) - .12
    game = dict(name=item['name'], s=c['s'], t=c['t'], y=c['y'] - road, yaw=yaw, pitch=pitch, roll=0, fov=2 * math.degrees(math.atan(h / 2 / f)), w=w, h=h)
    return game, {**probe, 'f': f, 'w': w, 'h': h, 'cy': h / 2}


def ruled(im, item, step=None):
    x0, x1, y0, y1 = item['at']
    R = item.get('r', 300)
    im = im.copy()
    step = step or next(q for q in (.05, .1, .25, .5, 1, 2, 5) if q * R > 60)
    for k in range(math.ceil(x0 / step), math.floor(x1 / step) + 1):
        X = int((k * step - x0) * R)
        cv2.line(im, (X, 0), (X, 7), (0, 0, 255), 1)
        cv2.putText(im, f'{k * step:g}', (X + 2, 11), 0, .36, (0, 0, 255), 1, cv2.LINE_AA)
    for k in range(math.ceil(y0 / step), math.floor(y1 / step) + 1):
        Y = int((y1 - k * step) * R)
        cv2.line(im, (0, Y), (7, Y), (0, 0, 255), 1)
        cv2.putText(im, f'{k * step:g}', (9, Y + 4), 0, .36, (0, 0, 255), 1, cv2.LINE_AA)
    return im


def numbers(im, gain=None):
    """Mean colour in Lab and the strength of detail in five bands, as shares of the mean light."""
    a = (im.astype(np.float32) / 255) ** 2.2
    if gain is not None:
        a = a * gain
    y = a @ np.array([.114, .587, .299], np.float32)
    bands, base = [], y
    for _ in range(5):
        low = cv2.GaussianBlur(base, (0, 0), 2)
        bands.append(float((base - low).std() / max(y.mean(), 1e-4)))
        base = cv2.resize(low, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(np.clip(a ** (1 / 2.2), 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab).reshape(-1, 3)
    return lab.mean(0), bands, a.reshape(-1, 3).mean(0)


def main():
    items, out = json.load(open(sys.argv[1])), sys.argv[2]
    os.makedirs(out, exist_ok=True)
    cams = {}
    if '--no-game' not in sys.argv:
        L = [camera_for(i) for i in items]
        json.dump([g for g, _ in L], open(out + '/cams.json', 'w'))
        cams = {g['name']: c for g, c in L}
        cmd = ['node', os.path.join(os.path.dirname(__file__), 'cap.mjs'), out + '/cams.json', out, '--bare', '--empty', '--quality', arg('quality', 'ultra'), '--time', arg('time', 'noon'), '--root', arg('root', ROOT)] + (['--rain'] if '--rain' in sys.argv else [])
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=1500)
        if r.returncode or 'ERRORS' in r.stdout:
            print(r.stdout[-900:], r.stderr[-900:])
    for i in items:
        im, c = photo(i['view'])
        a, sharp = rect(im, c, i)
        row = [ruled(a, i)]
        la, ba, ma = numbers(a)
        line = f"{i['name']}: photograph {sharp:.0f} dots a metre, Lab {la[0]:.0f} {la[1]:.0f} {la[2]:.0f}, detail {' '.join(f'{b * 100:.1f}' for b in ba)}"
        f = f"{out}/{i['name']}.png"
        if i['name'] in cams and os.path.exists(f):
            g, _ = rect(cv2.imread(f), cams[i['name']], i)
            _, _, mg = numbers(g)
            lg, bg, _ = numbers(g, float((ma / mg).mean()))
            line += f" | game Lab {lg[0]:.0f} {lg[1]:.0f} {lg[2]:.0f}, detail {' '.join(f'{b * 100:.1f}' for b in bg)}"
            row += [np.full((a.shape[0], 8, 3), 255, np.uint8), ruled(g, i)]
        cv2.imwrite(f"{out}/{i['name']}_cmp.jpg", np.hstack(row), [1, 92])
        print(line)


if __name__ == '__main__':
    main()
