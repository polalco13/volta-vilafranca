# Photogrammetry for house fronts. World: street frame (s up the street, t to the right, y metres above sea level).
#   solve(photos, feats)  cameras and unknown feature coordinates together
#   rectify(cam, image, side, s0, s1, y0, y1, t, R)  the front as seen square on, R dots per metre
import json, math, os, sys
import numpy as np, cv2
from scipy.optimize import least_squares
from frame import F, WORK as W
O, U, R_ = [np.array(F[k]) for k in 'our']
def world(s, t, y): return np.stack([O[0] + s * U[0] + t * R_[0], y, O[1] + s * U[1] + t * R_[1]], -1)
def rot(yaw, pitch, roll):  # three.js Euler YXZ with (pitch, -yaw, roll)
    a, b, c = pitch, -yaw, roll
    Ry = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]); Rx = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); Rz = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return Ry @ Rx @ Rz
def project(c, P):  # c = s t y yaw pitch roll f k1 cx cy
    C = world(c[0], c[1], c[2]); q = (P - C) @ rot(c[3], c[4], c[5]); z = np.minimum(-q[..., 2], -1e-6) if False else -q[..., 2]; z = np.where(np.abs(z) < 1e-6, 1e-6, z)
    x, y = q[..., 0] / z, q[..., 1] / z; r2 = x * x + y * y; d = 1 + c[7] * r2
    return np.stack([c[8] + c[6] * x * d, c[9] - c[6] * y * d], -1)
def solve(photos, feats, verbose=True):
    """photos: {name: dict(size=(w,h), guess=[s,t,y,yaw°,pitch°,roll°,f px], f_sd=.03, k1=False, pts=[[px,py,feature],...])}; feats: {name: [s,t,y]} with None for what is unknown, or a tuple (value, sd) for what is known roughly"""
    names = list(photos); X0 = []; sl = {}; unk = {}; pri = []
    for n in names:
        p = photos[n]; g = p['guess']; sl[n] = len(X0); X0 += [g[0], g[1], g[2], math.radians(g[3]), math.radians(g[4]), math.radians(g[5]), g[6] / 1000., 0., p.get('shift', 0.) / 1000.]
    used = {q[2] for p in photos.values() for q in p['pts']}
    for f in used:
        for i, v in enumerate(feats[f][:3]):
            if v is None or isinstance(v, (tuple, list)):
                key = feats[f][i + 3] if len(feats[f]) > 3 + i and feats[f][i + 3] else (f, i); 
                if key not in unk: unk[key] = len(X0); X0.append(v[0] if v is not None else [80, 30, 30][i]); pri.append((unk[key], v[0], v[1])) if v is not None else None
    def coords(x, f):
        o = []
        for i, v in enumerate(feats[f][:3]):
            if v is None or isinstance(v, (tuple, list)): o.append(x[unk[feats[f][i + 3] if len(feats[f]) > 3 + i and feats[f][i + 3] else (f, i)]])
            else: o.append(v)
        return o
    def cam(x, n): a = sl[n]; w, h = photos[n]['size']; c = list(x[a:a + 8]); c[6] *= 1000; return c + [w / 2, h / 2 + x[a + 8] * 1000]
    def res(x):
        r = []
        for n in names:
            c = cam(x, n); p = photos[n]; P = np.array([world(*coords(x, q[2])) for q in p['pts']]); e = project(c, P) - np.array([q[:2] for q in p['pts']], float)
            for q, (a, b) in zip(p['pts'], e): m = q[3] if len(q) > 3 else 'xy'; r += [a if 'x' in m else 0., b if 'y' in m else 0.]
            g = p['guess']; r.append((c[6] / g[6] - 1) / p.get('f_sd', .03) * 3); r.append(c[7] * (20 if p.get('k1') else 1e4)); r.append(c[5] / .03 * .3); r.append((c[9] - p['size'][1] / 2) * (0 if 'shift' in p else 10)); r.append(c[4] * 3e4 if 'shift' in p else 0.); r.append((c[2] - g[2]) / p['ysd'] if 'ysd' in p else 0.)
        for i, v, sd in pri: r.append((x[i] - v) / sd * 2)
        return np.array(r)
    s = least_squares(res, X0, loss='soft_l1', f_scale=4, x_scale='jac', max_nfev=4000); out = {}
    for n in names:
        c = cam(s.x, n); p = photos[n]; P = np.array([world(*coords(s.x, q[2])) for q in p['pts']]); e = project(c, P) - np.array([q[:2] for q in p['pts']], float); h = p['size'][1]
        out[n] = dict(s=c[0], t=c[1], y=c[2], yaw=math.degrees(c[3]) % 360, pitch=math.degrees(c[4]), roll=math.degrees(c[5]), f=c[6], k1=c[7], w=p['size'][0], h=h, fov=2 * math.degrees(math.atan(h / 2 / c[6])), cy=c[9])
        if verbose:
            print(n, {k: round(v, 3) for k, v in out[n].items()}); 
            for q, d in zip(p['pts'], e): 
                m = q[3] if len(q) > 3 else 'xy'; d = [d[0] if 'x' in m else 0, d[1] if 'y' in m else 0]
                if np.hypot(*d) > 5: print('   off', q[2], np.round(d, 1))
    F_ = {f: [round(float(v), 3) for v in coords(s.x, f)] for f in used}
    return out, F_
def cvec(c): return [c['s'], c['t'], c['y'], math.radians(c['yaw']), math.radians(c['pitch']), math.radians(c['roll']), c['f'], c['k1'], c['w'] / 2, c.get('cy', c['h'] / 2)]
def rectify(c, im, side, s0, s1, y0, y1, t, R=100, grid=None, E0=0.):
    """Left to right as seen from the street. y0, y1 above E0. grid: metres between lines."""
    w, h = int(round((s1 - s0) * R)), int(round((y1 - y0) * R)); X, Y = np.meshgrid((np.arange(w) + .5) / R, y1 - (np.arange(h) + .5) / R); s = (s1 - X) if side > 0 else (s0 + X)
    q = project(cvec(c), world(s, np.full_like(s, t), Y + E0)).astype(np.float32); o = cv2.remap(im, q[..., 0], q[..., 1], cv2.INTER_CUBIC, borderValue=(40, 40, 40))
    if grid:
        for k in np.arange(0, s1 - s0 + 1e-6, grid): x = int(k * R); cv2.line(o, (x, 0), (x, h), (0, 255, 255) if abs(k - round(k)) < 1e-6 else (0, 160, 160), 1); cv2.putText(o, f'{k:g}', (x + 2, 14), 0, .45, (0, 0, 255), 1, cv2.LINE_AA)
        for k in np.arange(math.ceil(y0 / grid) * grid, y1, grid): v = int((y1 - k) * R); cv2.line(o, (0, v), (w, v), (0, 255, 255) if abs(k - round(k)) < 1e-6 else (0, 160, 160), 1); cv2.putText(o, f'{k:g}', (2, v - 3), 0, .45, (0, 0, 255), 1, cv2.LINE_AA)
    return o
