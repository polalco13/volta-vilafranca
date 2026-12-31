"""Where a model is off: finds the same places in photographs and in the game seen from the same spots, and measures how far apart they lie.

  drift.py 26a,26b out_folder [--quality high] [--root checkout] [--keep] [--again] [--cell .5] [--rows 40] [--least 3] [--by-place]
Views from $SURVEY/survey/views.json, all of one house. Needs torch and kornia (LoFTR) in the python it runs with.

1. The game is photographed from the camera of each view, with the place in the world of each dot.
2. LoFTR pairs the two pictures.
3. The camera is solved again on all pairs at once, so that most of the model fits as well as it can; what is wrong in the model then sticks out. --keep writes that camera to the file of the view.
4. For each patch of the front the pairs of all views together say where the real thing lies from the one in the game: centimetres to the right, up and out to the street. With one view, or views from nearly the same spot, `out` stays near 0 and what is too far out shows as too high or low.
<view>_drift.jpg has these on the photograph as arrows four times as long. A spread as large as the offset itself means pairs that contradict each other; an offset of just one block or bar is often a pattern taken for its neighbour, or begun on the wrong foot in the model.
--again: uses the pictures and pairs of the last run. --least: offsets below this many centimetres are not listed.
"""
import json, math, os, subprocess, sys
import cv2, numpy as np
from scipy.optimize import least_squares
from cam import project, world, O, U, R_
from bench import LINE, PLOTS, VIEWS, arg, photo
from frame import ROOT, WORK

WIDE = 1600


def shoot(views, out):
    cams = []
    for v in views:
        im, c = photo(v)
        road = (0.0185 * c['s'] + 22.38 if c['t'] > 20 else 0.0141 * c['s'] + 22.828 if c['t'] < -20 else .0145 * c['s'] + 22.876) - .12
        cams.append(dict(name=v, s=c['s'], t=c['t'], y=c['y'] - road, yaw=c['yaw'], pitch=c['pitch'], roll=c['roll'], fov=2 * math.degrees(math.atan(c['h'] / 2 / c['f'])), w=WIDE, h=round(c['h'] * WIDE / c['w'])))
    json.dump(cams, open(out + '/drift_cams.json', 'w'))
    r = subprocess.run(['node', os.path.join(os.path.dirname(__file__), 'cap.mjs'), out + '/drift_cams.json', out, '--bare', '--empty', '--places', '--quality', arg('quality', 'high'), '--time', 'noon', '--root', arg('root', ROOT)], capture_output=True, text=True, timeout=1500)
    if r.returncode:
        sys.exit(r.stdout[-900:] + r.stderr[-900:])


def pairs(a, b):
    """Places in two grey pictures of the same size that show the same thing, found tile by tile: x, y in a, x, y in b, how sure."""
    import torch
    import kornia.feature as KF
    net = KF.LoFTR(pretrained='outdoor').eval().to('mps' if torch.backends.mps.is_available() else 'cpu')
    dev = next(net.parameters()).device
    h, w = a.shape
    side, step = 640, 400
    found = []
    for y in sorted({min(y, max(0, h - side)) for y in range(0, h, step)}):
        for x in sorted({min(x, max(0, w - side)) for x in range(0, w, step)}):
            cut = [q[y:y + side, x:x + side] for q in (a, b)]
            hh, ww = [v // 8 * 8 for v in cut[0].shape]
            if min(hh, ww) < 200:
                continue
            t = [torch.from_numpy(cv2.createCLAHE(3, (6, 6)).apply(q[:hh, :ww].copy())).float()[None, None].to(dev) / 255 for q in cut]
            with torch.inference_mode():
                m = net({'image0': t[0], 'image1': t[1]})
            p, q, c = (m[k].cpu().numpy() for k in ('keypoints0', 'keypoints1', 'confidence'))
            found += [(u[0] + x, u[1] + y, v[0] + x, v[1] + y, s) for u, v, s in zip(p, q, c) if s > .35 and np.hypot(*(u - v)) < 70]
    return np.array(found).reshape(-1, 5)


def straight(c, shape):
    """For each dot of the game's picture, which has no bent lines and its axis in the middle, the dot of the photograph on the same ray."""
    h, w = shape[:2]
    x, y = np.meshgrid((np.arange(w) - w / 2) / c['f'], (np.arange(h) - h / 2) / c['f'])
    d = 1 + c.get('k1', 0) * (x * x + y * y)
    return np.dstack([c.get('cx', c['w'] / 2) + c['f'] * x * d, c['cy'] + c['f'] * y * d])


def refit(c, P, q):
    """The camera again, on places P in the world and their dots q."""
    x0 = np.array([c['s'], c['t'], c['y'], math.radians(c['yaw']), math.radians(c['pitch']), math.radians(c['roll']), c['f'] / 1000, c.get('k1', 0), c['cy'] / 1000])
    size = np.array([1, 1, .3, .05, .05, .03, .05, .02, .02])
    vec = lambda x: [*x[:6], x[6] * 1000, x[7], c.get('cx', c['w'] / 2), x[8] * 1000]
    pull = np.array([1, 1, 2, .2, .2, 2, 2, 4, 6])
    res = lambda u: np.concatenate([(project(vec(x0 + u * size), P) - q).ravel(), u * pull])
    s = least_squares(res, np.zeros(9), loss='cauchy', f_scale=3, max_nfev=400)
    return vec(x0 + s.x * size)


def main():
    views, out = sys.argv[1].split(','), sys.argv[2]
    os.makedirs(out, exist_ok=True)
    again = '--again' in sys.argv
    if not again:
        shoot(views, out)
    plot = PLOTS[VIEWS[views[0]]['house']]
    mid, even = (plot['from'] + plot['to']) / 2, plot['side'] == 'even'
    axes = world(*(np.array([-1, 0, 0]) if even else np.array([1, 0, 0])), ) - world(0, 0, 0), np.array([0, 1., 0]), world(0, -1 if even else 1, 0) - world(0, 0, 0)
    all_, seen = [], {}
    for n, v in enumerate(views):
        im, c = photo(v)
        k = WIDE / c['w']
        small = cv2.resize(im, (WIDE, round(c['h'] * k)), interpolation=cv2.INTER_AREA)
        c = {**c, 'w': WIDE, 'h': small.shape[0], 'f': c['f'] * k, 'cy': c['cy'] * k, **({'cx': c['cx'] * k} if 'cx' in c else {})}
        game = cv2.imread(f'{out}/{v}.png')
        raw = np.fromfile(f'{out}/{v}.xyz', '<f4')
        w, h = raw[:2].view('<u4')
        base = json.load(open(f'{out}/{v}.json')).get(plot['model'])
        if not base:
            print(f"{v}: {plot['model']} is not near enough to be seen in full")
            continue
        up = plot['pave'] - (base[1] + .12)
        xyz = raw[5:].reshape(h, w, 3)[::-1] + np.array([0, up, 0])
        rays = straight(c, game.shape)
        f = f'{out}/{v}_pairs.npy'
        if again and os.path.exists(f):
            m = np.load(f)
        else:
            flat = cv2.remap(small, *[a.astype(np.float32) for a in np.split(rays, 2, -1)], cv2.INTER_LINEAR)
            m = pairs(cv2.cvtColor(flat, cv2.COLOR_BGR2GRAY), cv2.cvtColor(game, cv2.COLOR_BGR2GRAY))
            np.save(f, m)
        at = (m[:, 2:4] / 2).astype(int)
        P = xyz[np.clip(at[:, 1], 0, h - 1), np.clip(at[:, 0], 0, w - 1)].astype(float)
        real = rays[np.clip(m[:, 1].round().astype(int), 0, game.shape[0] - 1), np.clip(m[:, 0].round().astype(int), 0, game.shape[1] - 1)]
        q = P[:, [0, 2]] - np.array([O[0], O[1]])
        s, t = q @ U, q @ R_
        H = np.stack([mid - s if even else s - mid, P[:, 1] - plot['pave'], LINE['even'] - t if even else t - LINE['odd']], 1)
        ok = (np.abs(H[:, 0]) < (plot['to'] - plot['from']) / 2 + 1) & (np.abs(H[:, 2]) < 4) & (H[:, 1] > -.5) & (H[:, 1] < 40)
        P, real, H = P[ok], real[ok], H[ok]
        if len(P) < 60:
            print(f'{v}: only {len(P)} of {len(m)} pairs lie on the front, too few to measure')
            continue
        cam = refit(c, P, real)
        off = real - project(cam, P)
        J = np.stack([(project(cam, P + a * .01) - project(cam, P)) / .01 for a in axes], -1)
        size = np.linalg.norm(J[:, :, 1], axis=1)
        far = np.hypot(*off.T) / size * 100
        print(f"{v}: {len(P)} pairs, camera moved {np.hypot(cam[0] - c['s'], cam[1] - c['t']):.2f} m along the ground and {cam[2] - c['y']:+.2f} m up, f x {cam[6] / c['f']:.3f}; half of the places within {np.median(far):.1f} cm, nine tenths within {np.percentile(far, 90):.1f} cm")
        if '--keep' in sys.argv:
            f = WORK + VIEWS[v]['cam']
            o = json.load(open(f))
            r = o['w'] / WIDE
            o.update(s=cam[0], t=cam[1], y=cam[2], yaw=math.degrees(cam[3]) % 360, pitch=math.degrees(cam[4]), roll=math.degrees(cam[5]), f=cam[6] * r, k1=cam[7], cy=cam[9] * r, fov=2 * math.degrees(math.atan(o['h'] / 2 / (cam[6] * r))))
            json.dump(o, open(f, 'w'))
        seen[v] = small, cam
        all_.append((np.full(len(P), n), P, H, off / size[:, None], J / size[:, None, None]))
    if not all_:
        return
    N, P, H, off, J = (np.concatenate(a) for a in zip(*all_))
    cell = float(arg('cell', .5))
    keys = np.stack([np.floor(H[:, 0] / cell), np.floor(H[:, 1] / cell), np.floor((H[:, 2] + .1) / .35)], 1).astype(int)
    rows = []
    for key in np.unique(keys, axis=0):
        on = np.flatnonzero((keys == key).all(1))
        if len(on) < 6:
            continue
        d, ease = np.zeros(3), np.ones(len(on))
        for _ in range(12):
            A = np.einsum('n,nij,nik->jk', ease, J[on], J[on]) + np.diag([1e-3, 1e-3, .02 * len(on)])
            d = np.linalg.solve(A, np.einsum('n,nij,ni->j', ease, J[on], off[on]))
            e = np.linalg.norm(off[on] - J[on] @ d, axis=1)
            ease = 1 / (1 + (e / max(np.median(e), .004)) ** 2)
        rows.append((float(np.linalg.norm(d)), H[on].mean(0), d * 100, np.median(e) * 100, [int((N[on] == n).sum()) for n in range(len(views))], P[on].mean(0)))
    rows.sort(key=lambda r: -r[0])
    good = [r for r in rows if r[3] < 100 * r[0] * .8]
    print('      x      y      z     right     up    out   spread   pairs in', ' '.join(views), '  (metres; centimetres)')
    some = [r for r in good if r[0] * 100 >= float(arg('least', 3))][:int(arg('rows', 40))]
    if '--by-place' in sys.argv:
        some.sort(key=lambda r: (round(r[1][2] / .35), round(r[1][1] / cell), r[1][0]))
    for e, at, d, sp, n, _ in some:
        print(f'{at[0]:7.2f} {at[1]:6.2f} {at[2]:6.2f}    {d[0]:+6.1f} {d[1]:+6.1f} {d[2]:+6.1f}   {sp:5.1f}    {" ".join(f"{k:4d}" for k in n)}')
    for v, (pic, cam) in seen.items():
        pic = pic.copy()
        for e, at, d, sp, n, p in rows:
            if not n[views.index(v)]:
                continue
            a, b = project(cam, np.array([p, p + sum(q * k / 100 * 4 for q, k in zip(axes, d))]))
            hot = min(1, e / .12)
            cv2.arrowedLine(pic, tuple(int(q) for q in a), tuple(int(q) for q in b), (0, int(255 * (1 - hot)), int(255 * hot)) if sp < 100 * e * .8 or e < .03 else (200, 200, 200), 2, cv2.LINE_AA, tipLength=.25)
        cv2.imwrite(f'{out}/{v}_drift.jpg', pic, [1, 90])


if __name__ == '__main__':
    main()
