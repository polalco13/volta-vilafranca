"""Carved ornament as a field of heights, drawn in metres from lines traced on photographs.

A piece is a function that takes a Relief and draws on it. Coordinates are metres, x to the right and y up, 0, 0 in the middle of the piece unless it says otherwise; heights are metres before the wall.

  from sculpt import *
  def rose(s):
      for i in range(5): s.petal(arc(0, 0, .02, i * 72 - 40, i * 72 + 40), .016, z=.01, rise=.012)
      s.dome(0, 0, .012, z=.02, h=.01)

Shapes lie on one another as carved ones do: the higher wins, with a sharp valley between them. See check.py for how to compare a piece with a photograph, and pack.mjs for how it gets into the game.
"""
import math

import cv2
import numpy as np

NONE = -1.0


def curve(points, n=48, closed=False):
    """A smooth line through points (centripetal Catmull-Rom), as n places."""
    P = np.asarray(points, float)
    if len(P) < 3 and not closed:
        t = np.linspace(0, 1, n)[:, None]
        return P[0] * (1 - t) + P[-1] * t
    Q = np.vstack([P[-1], P, P[:2]]) if closed else np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    spans = len(Q) - 3
    for i in range(spans):
        p0, p1, p2, p3 = Q[i:i + 4]
        t0 = 0
        t1 = t0 + max(np.linalg.norm(p1 - p0), 1e-9) ** .5
        t2 = t1 + max(np.linalg.norm(p2 - p1), 1e-9) ** .5
        t3 = t2 + max(np.linalg.norm(p3 - p2), 1e-9) ** .5
        m = max(4, int(np.ceil(n / spans)))
        t = np.linspace(t1, t2, m, endpoint=i == spans - 1)[:, None]
        a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
        a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
        a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
        b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
        b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
        out.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    return np.vstack(out)


def arc(cx, cy, r, a0, a1, n=40, ry=None):
    """Part of a circle or ellipse, degrees counted from the right against the clock."""
    a = np.radians(np.linspace(a0, a1, n))
    return np.stack([cx + np.cos(a) * r, cy + np.sin(a) * (ry or r)], 1)


def spiral(cx, cy, r0, r1, a0, turns, n=70):
    """A volute from radius r0 at angle a0 (degrees) to r1; turns below 0 run with the clock."""
    t = np.linspace(0, 1, n)
    a = np.radians(a0) + t * turns * 2 * math.pi
    r = r0 * (r1 / r0) ** t
    return np.stack([cx + np.cos(a) * r, cy + np.sin(a) * r], 1)


def along(values, t):
    """Values spread evenly from the start to the end of a line, or [(t, value), ...], looked up at t from 0 to 1."""
    if np.isscalar(values):
        return np.full_like(t, values, float)
    V = np.asarray(values, float)
    x, y = (V[:, 0], V[:, 1]) if V.ndim == 2 else (np.linspace(0, 1, len(V)), V)
    k = np.clip(np.searchsorted(x, t, side='right') - 1, 0, len(x) - 2)
    u = np.clip((t - x[k]) / (x[k + 1] - x[k]), 0, 1)
    u = u * u * (3 - 2 * u) if len(x) > 2 else u
    return y[k] * (1 - u) + y[k + 1] * u


class Relief:
    """w, h: size in metres. mm: size of a dot in millimetres. origin: where 0, 0 lies, as parts of the size from the lower left corner."""

    def __init__(self, w, h, mm=1.0, origin=(.5, .5)):
        self.w, self.h, self.mm = w, h, mm
        self.nx, self.ny = int(round(w * 1000 / mm)), int(round(h * 1000 / mm))
        self.ox, self.oy = w * origin[0], h * origin[1]
        self.H = np.full((self.ny, self.nx), NONE)
        self.stack = [np.eye(3)]

    def at(self, x=0, y=0, turn=0, scale=1, flip=False):
        """`with s.at(...)`: what is drawn inside is moved, turned (degrees), scaled and mirrored in x."""
        a = math.radians(turn)
        c, n = math.cos(a) * scale, math.sin(a) * scale
        m = np.array([[c * (-1 if flip else 1), -n, x], [n * (-1 if flip else 1), c, y], [0, 0, 1]])
        return _Frame(self, m)

    def _map(self, P):
        P = np.asarray(P, float)
        return P @ self.stack[-1][:2, :2].T + self.stack[-1][:2, 2]

    @property
    def _scale(self):
        return math.sqrt(abs(np.linalg.det(self.stack[-1][:2, :2])))

    def _window(self, P, margin):
        x0, y0 = P.min(0) - margin
        x1, y1 = P.max(0) + margin
        k = 1000 / self.mm
        i0, i1 = max(0, int((x0 + self.ox) * k)), min(self.nx, int((x1 + self.ox) * k) + 2)
        j0, j1 = max(0, int((self.h - self.oy - y1) * k)), min(self.ny, int((self.h - self.oy - y0) * k) + 2)
        if i0 >= i1 or j0 >= j1:
            return None
        X, Y = np.meshgrid((np.arange(i0, i1) + .5) / k - self.ox, self.h - self.oy - (np.arange(j0, j1) + .5) / k)
        return (slice(j0, j1), slice(i0, i1)), X, Y

    def _lay(self, where, z, inside, blend):
        old = self.H[where]
        z = np.where(inside, z, NONE)
        if blend:
            both = (old > NONE / 2) & inside
            d = np.clip(.5 + .5 * (z - old) / blend, 0, 1)
            soft = old * (1 - d) + z * d + blend * d * (1 - d)
            self.H[where] = np.where(both, soft, np.maximum(old, z))
        else:
            self.H[where] = np.maximum(old, z)

    def _sweep(self, axis, reach):
        """For each dot near a line: how far along it lies (0 to 1), and how far to the left (metres)."""
        P = self._map(axis)
        w = self._window(P, reach)
        if not w:
            return None
        where, X, Y = w
        A, B = P[:-1], P[1:]
        D = B - A
        L = np.maximum(np.hypot(D[:, 0], D[:, 1]), 1e-9)
        S = np.concatenate([[0], np.cumsum(L)])
        best = np.full(X.shape, 1e9)
        T = np.zeros(X.shape)
        side = np.zeros(X.shape)
        over = np.zeros(X.shape)
        for i in range(len(A)):
            u, v = X - A[i, 0], Y - A[i, 1]
            f = (u * D[i, 0] + v * D[i, 1]) / L[i]
            g = np.clip(f, 0, L[i])
            d = np.hypot(u - D[i, 0] / L[i] * g, v - D[i, 1] / L[i] * g)
            near = d < best
            best = np.where(near, d, best)
            T = np.where(near, (S[i] + g) / S[-1], T)
            side = np.where(near, np.sign(D[i, 0] * v - D[i, 1] * u) * d, side)
            over = np.where(near, f - g, over)
        return where, T, side, best, over

    def petal(self, axis, width, z=0, rise=.01, dish=0, rib=0, flutes=0, lean=0, blend=0):
        """A leaf, petal or finger along a line, `width` half as wide as it is.

        width, z, rise: one number or several from foot to tip. rise: how much the middle stands over the edge. dish: 0 round, 1 hollow like a gouged acanthus finger, with the edge high.
        rib: height of a fine rib in the middle. flutes: number of grooves on either side of it. lean: how much higher the left edge is than the right one.
        """
        axis = np.asarray(axis, float)
        k = self._scale
        most = float(np.max(np.asarray(width)[..., 1] if np.ndim(width) == 2 else width)) * k
        s = self._sweep(axis, most * 1.05 + .002)
        if not s:
            return self
        where, t, side, d, over = s
        w = np.maximum(along(width, t) * k, 1e-5)
        v = side / w
        a = np.clip(np.abs(np.where(np.abs(over) > 1e-9, d / w * np.sign(v + 1e-12), v)), 0, 2)
        inside = a <= 1
        a = np.minimum(a, 1)
        round_ = np.sqrt(1 - a * a)
        hollow = 1.22 * np.minimum(a, .86) ** 2 - .9 * np.clip((a - .86) / .14, 0, 1) ** 2
        shape = round_ * (1 - dish) + hollow * dish
        r = along(rise, t) * k
        high = along(z, t) * k + r * shape + lean * k * v * .5
        if rib:
            high += rib * k * np.exp(-(side / (.0016 + .05 * w)) ** 2) * np.clip(1.15 - t, 0, 1)
        if flutes:
            high += r * .22 * np.cos(a * math.pi * 2 * flutes) * np.clip((1 - a) * 4, 0, 1)
        self._lay(where, high, inside, blend * k)
        return self

    def tube(self, axis, radius, z=0, flat=1, blend=0):
        """A half-round stem along a line. radius: one number or several. flat: its height as a share of its radius."""
        k = self._scale
        s = self._sweep(axis, float(np.max(np.asarray(radius)[..., 1] if np.ndim(radius) == 2 else radius)) * k + .002)
        if not s:
            return self
        where, t, _, d, _ = s
        r = np.maximum(along(radius, t) * k, 1e-5)
        self._lay(where, along(z, t) * k + np.sqrt(np.maximum(r * r - d * d, 0)) * flat, d <= r, blend * k)
        return self

    def dome(self, x, y, r, z=0, h=None, ry=None, turn=0, blend=0, power=2):
        """A round or oval boss. h: its height, half a ball without it. power: above 2 flatter on top, below 2 more pointed."""
        k = self._scale
        c = self._map([[x, y]])[0]
        w = self._window(np.array([c]), max(r, ry or r) * k + .002)
        if not w:
            return self
        where, X, Y = w
        m = np.linalg.inv(self.stack[-1][:2, :2] / k)
        u, v = X - c[0], Y - c[1]
        u, v = u * m[0, 0] + v * m[0, 1], u * m[1, 0] + v * m[1, 1]
        a = math.radians(turn)
        u, v = u * math.cos(a) + v * math.sin(a), -u * math.sin(a) + v * math.cos(a)
        e = np.hypot(u / (r * k), v / ((ry or r) * k))
        self._lay(where, z * k + (r if h is None else h) * k * np.maximum(1 - e ** power, 0) ** (1 / power), e <= 1, blend * k)
        return self

    def _filled(self, outline, holes=()):
        P = self._map(outline)
        w = self._window(P, .004)
        if not w:
            return None
        where, X, Y = w
        k = 1000 / self.mm
        up = 4
        x0, y0 = X[0, 0] - .5 / k, Y[0, 0] + .5 / k
        big = np.zeros((X.shape[0] * up, X.shape[1] * up), np.uint8)
        dots = lambda Q: np.round(np.stack([(Q[:, 0] - x0) * k * up, (y0 - Q[:, 1]) * k * up], 1)).astype(np.int32)
        cv2.fillPoly(big, [dots(P)] + [dots(self._map(q)) for q in holes], 255)
        inside = cv2.distanceTransform(big, cv2.DIST_L2, 5) / up * self.mm / 1000
        return where, cv2.resize(inside, X.shape[::-1], interpolation=cv2.INTER_AREA), cv2.resize(big, X.shape[::-1], interpolation=cv2.INTER_AREA) > 127

    def swell(self, outline, z=0, h=.01, over=.01, holes=(), blend=0):
        """A closed outline blown up like a cushion: it rises by h within `over` metres from its edge."""
        k = self._scale
        f = self._filled(outline, holes)
        if not f:
            return self
        where, d, inside = f
        t = np.clip(d / (over * k), 0, 1)
        self._lay(where, z * k + h * k * np.sqrt(1 - (1 - t) ** 2), inside, blend * k)
        return self

    def plate(self, outline, z=.01, bevel=.002, holes=(), foot=0):
        """A flat raised panel with a broken edge."""
        k = self._scale
        f = self._filled(outline, holes)
        if not f:
            return self
        where, d, inside = f
        self._lay(where, foot * k + (z - foot) * k * np.clip(.35 + .65 * d / max(bevel * k, 1e-6), 0, 1), inside, 0)
        return self

    def groove(self, axis, width, depth, soft=True):
        """Cuts a line into what is there."""
        k = self._scale
        s = self._sweep(axis, float(np.max(width)) * k + .001)
        if not s:
            return self
        where, t, _, d, _ = s
        a = np.clip(d / np.maximum(along(width, t) * k, 1e-5), 0, 1)
        cut = along(depth, t) * k * (np.cos(a * math.pi) * .5 + .5 if soft else 1 - a)
        old = self.H[where]
        self.H[where] = np.where(old > NONE / 2, old - cut, old)
        return self

    def dent(self, x, y, r, depth):
        """Presses a round hollow into what is there: eyes, drill holes."""
        k = self._scale
        c = self._map([[x, y]])[0]
        w = self._window(np.array([c]), r * k + .002)
        if not w:
            return self
        where, X, Y = w
        e = np.clip(np.hypot(X - c[0], Y - c[1]) / (r * k), 0, 1)
        old = self.H[where]
        self.H[where] = np.where(old > NONE / 2, old - depth * k * np.sqrt(1 - e * e), old)
        return self

    def gouged(self, body, fingers, z=.02, rise=.014, dish=.92, over=.014, end=.72, blend=.002):
        """A leaf as the chisel makes it: one sheet with the outline `body`, and on it hollow fingers with sharp crests between them.

        fingers: [places from root to tip, half its width, how high its tip stands over z]. The sheet may be None when the fingers touch all along.
        """
        if body is not None:
            self.swell(curve(body, len(body) * 8, closed=True), z=0, h=z, over=over)
        for pts, w, up in fingers:
            self.petal(curve(pts, 34), [(0, w * .3), (.35, w * .75), (.72, w), (.92, w * .95), (1, w * end)], z=[(0, z * .7), (.4, z + up * .4), (.8, z + up), (1, z + up * .62)], rise=[rise * .4, rise, rise * .9], dish=dish, blend=blend)
        return self

    def leaf(self, spine, width, fingers=4, z=.004, tip=.012, rise=.008, open=.55, hook=.25, dish=.8, both=True):
        """An acanthus leaf: gouged fingers on both sides of a stem that ends in one of its own.

        spine: line from foot to tip. width: how far the fingers reach, one number or several from foot to tip. fingers: on each side. z, tip: height at the foot and at the tip, which curls forward.
        open: angle of the fingers to the stem, 0 along it, 1 square to it. hook: how much their ends bend back towards the tip of the leaf.
        """
        S = curve(spine, 80)
        d = np.gradient(S, axis=0)
        d /= np.maximum(np.hypot(d[:, 0], d[:, 1])[:, None], 1e-9)
        n = np.stack([-d[:, 1], d[:, 0]], 1)
        length = np.hypot(*np.diff(S, axis=0).T).sum()
        step = length / (fingers + .6)
        for side in ((1, -1) if both else (1,)):
            for i in range(fingers):
                t = (i + .35) / (fingers + .5)
                j = int(t * 79)
                reach = float(along(width, np.array([min(1, t + .12)]))[0])
                a = open * math.pi / 2
                way = d[j] * math.cos(a) + n[j] * side * math.sin(a)
                p0, p1 = S[max(0, j - 4)], S[j] + way * reach * .55
                p2 = S[j] + way * reach + d[j] * reach * hook
                high = z + (tip - z) * t
                self.petal(curve([p0, p1, p2], 24), [(0, step * .2), (.45, step * .52), (.8, step * .4), (1, step * .06)], z=[high * .7, high, high + rise * .4], rise=rise, dish=dish, lean=.002 * side)
        self.petal(S[int(79 * .5):], [(0, step * .3), (.5, step * .55), (1, step * .05)], z=[z + (tip - z) * .5, tip], rise=rise, dish=dish)
        self.tube(S[:int(79 * .85)], [step * .2, step * .1], z=[z, tip * .9], flat=1.1)
        return self

    def flower(self, x, y, r, petals=5, z=0, rise=.006, turn=90, heart=.28, round=1, cup=.4):
        """An open flower. round: width of its petals, 1 when they touch. cup: how much their ends stand up."""
        half = math.pi / petals * r * .62 * round
        for i in range(petals):
            a = math.radians(turn + 360 * i / petals)
            u = np.array([math.cos(a), math.sin(a)])
            self.petal(np.array([[x, y] + u * r * q for q in (.12, .5, 1)]), [(0, half * .35), (.6, half), (.9, half * .72), (1, half * .3)], z=[z, z + rise * .3, z + rise * cup], rise=rise, dish=.45, rib=rise * .15)
        self.dome(x, y, r * heart, z=z + rise * .4, h=rise * 1.1)
        return self

    def worn(self, soft=.7, chips=.25, seed=1):
        """What the chisel and a hundred years leave: edges softened by `soft` mm, and shallow uneven places of `chips` mm."""
        there = self.H > NONE / 2
        base = np.where(there, self.H, 0).astype(np.float32)
        k = soft / self.mm
        a, b = cv2.GaussianBlur(base, (0, 0), k), cv2.GaussianBlur(there.astype(np.float32), (0, 0), k)
        rng = np.random.default_rng(seed)
        n = cv2.GaussianBlur(rng.normal(size=self.H.shape).astype(np.float32), (0, 0), 3 / self.mm)
        n += cv2.GaussianBlur(rng.normal(size=self.H.shape).astype(np.float32), (0, 0), 9 / self.mm) * 2
        self.H = np.where(there, a / np.maximum(b, 1e-3) + n / n.std() * chips / 1000, NONE)
        return self


class _Frame:
    def __init__(self, relief, m):
        self.r, self.m = relief, m

    def __enter__(self):
        self.r.stack.append(self.r.stack[-1] @ self.m)
        return self.r

    def __exit__(self, *_):
        self.r.stack.pop()


def shaded(s, sun=(-.25, .8, .55), flat=False):
    """A picture of a relief in light from above with dark hollows, as sRGB bytes (BGR), to be laid beside a photograph. The wall behind it is shown at height 0."""
    there = s.H > NONE / 2
    H = np.where(there, np.maximum(s.H, 0), 0).astype(np.float32) * 1000 / s.mm
    gy, gx = np.gradient(cv2.GaussianBlur(H, (0, 0), .5))
    n = np.dstack([-gx, gy, np.ones_like(gx)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    L = np.array(sun) / np.linalg.norm(sun)
    lit = np.ones_like(H)
    for d in range(2, int(60 / s.mm), 2):
        x, y = L[0] / L[1] * d, d
        far = cv2.warpAffine(H, np.float32([[1, 0, -x], [0, 1, y]]), H.shape[::-1], borderMode=cv2.BORDER_REPLICATE)
        lit = np.minimum(lit, np.clip(1 - (far - H - d * L[2] / L[1]) / (1.5 + d * .1), 0, 1))
    open_ = np.ones_like(H)
    for r in (2.5, 6, 14, 30):
        rr = r / s.mm
        open_ *= 1 - .5 * np.clip((cv2.GaussianBlur(H, (0, 0), rr) - H) / rr * 1.5, 0, 1)
    light = np.clip(n @ L, 0, 1) * lit * .65 + ((.5 + .5 * n[..., 1]) * .35 + n[..., 2] * .2) * open_
    c = np.clip(light[..., None] * np.array([.47, .56, .62]) * 1.15, 0, 1)
    c = (c ** (1 / 2.2) * 255).astype(np.uint8)
    lo, hi = np.percentile(c, [1, 99.5])
    return np.clip((c.astype(np.float32) - lo) / max(hi - lo, 1) * 255, 0, 255).astype(np.uint8)
