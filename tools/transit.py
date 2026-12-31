"""Metro, FGC and buses by the real timetable: public/data/transit/*.json (docs/TIMETABLE.md says how to renew it).
   uv run --no-project --with osmium,numpy python -I tools/transit.py osm <catalunya.osm.pbf> work/transit/rails.pkl                 once for each extract, half a minute
   uv run --no-project --with numpy,scipy,pillow python -I tools/transit.py data <raw> work/transit/rails.pkl [facts/ [tiles/]]             under two minutes
   python3 tools/transit.py calls                                                                                                          puts the stops of CALLS into the finished files; `data` does it by itself
<raw> holds gtfs/tmb.zip, gtfs-amb/amb.zip and gtfs-fgc/fgc.zip, read in place. facts/: the surveyors' files, for depths. tiles/: an empty folder at first, for the ICGC's heights along the lines outside the city.
What is in the files: see `write()` at the end; src/transit/timetable.js reads them."""
import sys, os, io, csv, json, math, heapq, pickle, zipfile, datetime, unicodedata, re, base64, zlib, time, glob
from collections import defaultdict, Counter
from itertools import accumulate
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
from city import project
OUT = ROOT / 'public/data/transit'

# id: the relation of each direction in OpenStreetMap, away from the middle first; kind; highest speed in km/h; the stock and the length of its train
RAIL = {
    'L1': ((195711, 4673507), 'metro', 80, 'tmb7000', 90), 'L2': ((195707, 4671268), 'metro', 80, 'tmb9000', 86), 'L3': ((4673508, 195705), 'metro', 80, 'tmb8000', 86),
    'L4': ((4671320, 195706), 'metro', 80, 'tmb9000', 86), 'L5': ((195713, 4673509), 'metro', 80, 'tmb5000', 86), 'L9N': ((2063281, 4673513), 'metro', 80, 'tmb9000L9', 87),
    'L9S': ((5972745, 5972746), 'metro', 80, 'tmb9000L9', 87), 'L10N': ((2063280, 4673505), 'metro', 80, 'tmb9000L9', 87), 'L10S': ((8663603, 8663604), 'metro', 80, 'tmb9000L9', 87),
    'L11': ((197493, 4673506), 'metro', 80, 'tmb500', 38), 'FM': ((12315243, 12315244), 'funicular', 36, 'funicular-montjuic', 38),
    'L6': ((197475, 4673510), 'rail', 90, 'fgc114', 80), 'L7': ((197476, 5402007), 'rail', 60, 'fgc114', 80), 'L8': ((195712, 4673512), 'rail', 90, 'fgc213', 80), 'L12': ((6699915, 6699914), 'rail', 60, 'fgc114', 80),
    'S1': ((5400965, 1647847), 'rail', 90, 'fgc113', 80), 'S2': ((1026922, 5402008), 'rail', 90, 'fgc113', 80), 'S3': ((2396233, 5721286), 'rail', 90, 'fgc213', 80), 'S4': ((5721686, 5721624), 'rail', 90, 'fgc213', 80),
    'S8': ((5721388, 5721389), 'rail', 90, 'fgc213', 80), 'S9': ((8033204, 8033203), 'rail', 90, 'fgc213', 80), 'R5': ((5724846, 5724847), 'rail', 90, 'fgc213', 80), 'R50': ((5724848, 5724849), 'rail', 90, 'fgc213', 80),
    'R53': ((5724846, 5724847), 'rail', 90, 'fgc213', 80), 'R6': ((5723836, 5723837), 'rail', 90, 'fgc213', 80), 'R60': ((5724703, 5724704), 'rail', 90, 'fgc213', 80), 'R63': ((5723836, 5723837), 'rail', 90, 'fgc213', 80),
    'FV': ((7910448, 7910449), 'funicular', 20, 'funicular-vallvidrera', 13)}
SAME = {'placa-catalunya': 'catalunya', 'placa-espanya': 'espanya',  # one station of two companies
        'av-tibidabo': 'avinguda-tibidabo', 'pl-molina': 'placa-molina', 'parallel': 'paral-lel', 'l-hospitalet-av-carrilet': 'lhospitalet-av-carrilet', 'vallbona-d-anoia': 'vallbona-danoia'}  # as the surveyors' files are called
CALLS = {'FV': dict(id='fgc:aigues', station='carretera-de-les-aigues', name='Carretera de les Aigües', at=(41.4122894, 2.1079533), runs=([0, 0, 110, 9, 61, 0], [0, 0, 61, 9, 110, 0]))}
BOX = (-6200, -9150, 5250, 8150)  # a bus line that never comes into it is left out
sec = lambda s: (lambda a: int(a[0]) * 3600 + int(a[1]) * 60 + int(a[2]))(s.split(':'))
rows = lambda z, n: csv.DictReader(io.TextIOWrapper(z.open(n), 'utf-8-sig')) if n in z.namelist() else []


def osm(pbf, out):
    """Rails, platforms, stops and entrances of the wider Barcelona."""
    import osmium
    B = (1.55, 41.25, 2.35, 41.80); W, P, N, R = {}, {}, {}, {}
    near = lambda lon, lat: B[0] < lon < B[2] and B[1] < lat < B[3]

    class H(osmium.SimpleHandler):
        def way(s, w):
            t = w.tags; rail = t.get('railway') in ('subway', 'light_rail', 'rail', 'funicular', 'narrow_gauge')
            if not rail and t.get('railway') != 'platform' and not (t.get('public_transport') == 'platform' and t.get('highway') != 'bus_stop'): return
            g = [(n.ref, n.lon, n.lat) for n in w.nodes if n.location.valid()]
            if len(g) > 1 and near(*g[0][1:]): (W if rail else P)[w.id] = (dict(t), g)

        def node(s, n):
            t = n.tags
            if (t.get('railway') in ('subway_entrance', 'train_station_entrance', 'stop', 'station', 'halt') or t.get('public_transport') in ('stop_position', 'station')) and n.location.valid() and near(n.location.lon, n.location.lat): N[n.id] = (dict(t), n.location.lon, n.location.lat)

        def relation(s, r):
            if r.tags.get('route') in ('subway', 'light_rail', 'train', 'funicular') or r.tags.get('public_transport') == 'stop_area': R[r.id] = (dict(r.tags), [(m.type, m.ref, m.role) for m in r.members])
    H().apply_file(pbf, locations=True, idx='flex_mem'); pickle.dump((W, P, N, R), open(out, 'wb')); print(len(W), 'rails', len(P), 'platforms', len(N), 'points', len(R), 'relations')


def slug(name):
    name = re.sub(r'^Barcelona *- *', '', name.strip()); s = unicodedata.normalize('NFD', name.lower().replace('·', '')); s = ''.join(c for c in s if not unicodedata.combining(c))
    s = re.sub('[^a-z0-9]+', '-', s).strip('-'); return SAME.get(s, s)


tidy = lambda s: re.sub(r'\s+', ' ', re.sub(r'^Barcelona *- *', '', s)).strip()


class Ground:
    """Heights: the game's own land inside the city, the ICGC's terrain outside it."""
    Z = 13; URL = 'https://geoserveis.icgc.cat/servei/catalunya/contextmaps-terreny-5m-rgb/wmts/%d/%d/%d.png'

    def __init__(s, tiles):
        import numpy as np
        L = json.load(open(ROOT / 'public/data/land.json')); d = np.frombuffer(zlib.decompress(base64.b64decode(L['h'])), '<u2').reshape(L['nz'], L['nx']).astype(np.int64).copy(); d[:, 0] = np.cumsum(d[:, 0]); s.h = np.cumsum(d, 1) % 65536 / 64 - 20; s.L = L; s.tiles = tiles; s.got = {}
        if tiles: os.makedirs(tiles, exist_ok=True)

    def tile(s, x, y):
        if (x, y) in s.got: return s.got[x, y]
        import numpy as np, urllib.request, urllib.error
        from PIL import Image
        f = os.path.join(s.tiles, '%d_%d_%d.png' % (s.Z, x, y))
        if not os.path.exists(f):
            time.sleep(1)
            try: b = urllib.request.urlopen(urllib.request.Request(s.URL % (s.Z, x, y), headers={'User-Agent': 'transit.py'}), timeout=60).read()
            except urllib.error.HTTPError as e:
                if e.code != 404: raise
                b = b''
            open(f, 'wb').write(zlib.decompress(b, 47) if b[:2] == b'\x1f\x8b' else b)
        b = open(f, 'rb').read(); a = None
        if b: a = np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(np.int64); a = (a[..., 0] * 65536 + a[..., 1] * 256 + a[..., 2]) * .1 - 10000; a = np.where((a > -50) & (a < 4000), a, 0)
        s.got[x, y] = a; return a

    def __call__(s, x, z):
        L = s.L; u, v = (x - L['x0']) / L['step'], (z - L['z0']) / L['step']
        if 0 <= u < L['nx'] - 1 and 0 <= v < L['nz'] - 1: g = s.h
        elif s.tiles:
            from city import LAT0, LON0, KX, KZ
            n = 2 ** s.Z * 512; la = math.radians(LAT0 - z / KZ); u = (LON0 + x / KX + 180) / 360 * n - .5; v = (1 - math.asinh(math.tan(la)) / math.pi) / 2 * n - .5; g = s.tile(int(u // 512), int(v // 512)); u %= 512; v %= 512
            if g is None: return 0.
            u, v = min(u, 510.99), min(v, 510.99)
        else: return None
        i, j = int(u), int(v); a, b = u - i, v - j; return float((g[j, i] * (1 - a) + g[j, i + 1] * a) * (1 - b) + (g[j + 1, i] * (1 - a) + g[j + 1, i + 1] * a) * b)


class Feed:
    """One GTFS file, cut down to what runs in or beside the city."""
    def __init__(s, path, op, keep):
        z = zipfile.ZipFile(path); s.op = op; s.R = {r['route_id']: r for r in rows(z, 'routes.txt') if keep(r)}; s.T = {t['trip_id']: t for t in rows(z, 'trips.txt') if t['route_id'] in s.R}; s.S = {t['stop_id']: t for t in rows(z, 'stops.txt')}
        for q in s.S.values(): q['xz'] = project(float(q['stop_lat']), float(q['stop_lon']))
        st = defaultdict(list)
        for r in rows(z, 'stop_times.txt'):
            if r['trip_id'] in s.T: st[r['trip_id']].append((int(r['stop_sequence']), r['stop_id'], sec(r['arrival_time']) if r['arrival_time'] else None, sec(r['departure_time']) if r['departure_time'] else None))
        s.st = {k: sorted(v) for k, v in st.items() if len(v) > 1}
        if op == 'amb':
            inside = {s.T[k]['route_id'] for k, v in s.st.items() if any(BOX[0] < s.S[q[1]]['xz'][0] < BOX[2] and BOX[1] < s.S[q[1]]['xz'][1] < BOX[3] for q in v)}
            s.st = {k: v for k, v in s.st.items() if s.T[k]['route_id'] in inside}; s.R = {k: v for k, v in s.R.items() if k in inside}
        want = {s.T[k].get('shape_id') for k in s.st if s.R[s.T[k]['route_id']]['route_type'] == '3'}; sh = defaultdict(list)
        for r in rows(z, 'shapes.txt'):
            if r['shape_id'] in want: sh[r['shape_id']].append((int(r['shape_pt_sequence']), *project(float(r['shape_pt_lat']), float(r['shape_pt_lon']))))
        s.shape = {k: [p[1:] for p in sorted(v)] for k, v in sh.items()}
        s.every = defaultdict(list)
        for f in rows(z, 'frequencies.txt'): s.every[f['trip_id']].append((sec(f['start_time']), sec(f['end_time']), int(f['headway_secs'])))
        s.entrances = [q for q in s.S.values() if q.get('location_type') == '2']; s.cal = list(rows(z, 'calendar.txt')); s.ex = defaultdict(list)
        for c in rows(z, 'calendar_dates.txt'): s.ex[c['date']].append((c['service_id'], c['exception_type'] == '1'))

    def on(s, d):
        k = d.strftime('%Y%m%d'); w = d.strftime('%A').lower(); a = {c['service_id'] for c in s.cal if c['start_date'] <= k <= c['end_date'] and c[w] == '1'}
        for v, yes in s.ex[k]: (a.add if yes else a.discard)(v)
        return a

    def days(s, first, last):
        """Services with the same days are one. Gives {service: number} and, for each day, the numbers that run."""
        n = (last - first).days + 1; runs = defaultdict(int); used = {s.T[k]['service_id'] for k in s.st}
        for i in range(n):
            for v in s.on(first + datetime.timedelta(i)): runs[v] |= 1 << i
        masks = {}; num = {v: masks.setdefault(runs[v], len(masks)) for v in sorted(used) if runs[v]}; sets = {}; day = [sets.setdefault(tuple(j for m, j in masks.items() if m >> i & 1), len(sets)) for i in range(n)]
        return num, dict(first=first.strftime('%Y%m%d'), sets=[list(k) for k in sets], day=day)

    def starts(s, k):
        t = s.st[k][0][3]
        return [t] if k not in s.every else [u for a, b, h in s.every[k] for u in range(a, b, h)]


# ---------------------------------------------------------------- rails

class Rails:
    """The rails as OpenStreetMap has them, cut at the stops: a piece between two stops is kept once, whatever lines use it."""
    def __init__(s, path, ground, depth):
        s.W, s.P, s.N, s.R = pickle.load(open(path, 'rb')); s.ground = ground; s.depth = depth; s.pieces = []; s.by = {}; s.xy = {}
        for t, g in s.W.values():
            for n, lon, lat in g: s.xy[n] = project(lat, lon)
        s.on = defaultdict(list)
        for w, (t, g) in s.W.items():
            for n in g: s.on[n[0]].append(w)

    def graph(s, ways):
        G = defaultdict(dict)
        for w in ways:
            if w not in s.W: continue
            t, g = s.W[w]
            for (a, *_), (b, *_) in zip(g, g[1:]): d = math.dist(s.xy[a], s.xy[b]); G[a][b] = (d, w); G[b][a] = (d, w)
        return G

    def path(s, G, a, b, back):
        """The shortest way from a to b that never turns sharply: (length, nodes)."""
        Q = [(0, a, back, (a,))]; seen = set()
        while Q:
            d, n, p, L = heapq.heappop(Q)
            if n == b: return d, L
            if (n, p) in seen: continue
            seen.add((n, p)); x = s.xy[n]
            for m, (l, w) in G[n].items():
                if m == p: continue
                if p is not None: u, v = s.xy[p], s.xy[m]; c = (x[0] - u[0]) * (v[0] - x[0]) + (x[1] - u[1]) * (v[1] - x[1]); c /= (math.dist(u, x) * l or 1)
                if p is None or c > .5: heapq.heappush(Q, (d + l, m, n, L + (m,)))
        return None

    def line(s, rel):
        """The stops of one direction and the nodes between each two of them."""
        t, M = s.R[rel]; G = s.graph([m[1] for m in M if m[0] == 'w']); stops = [m[1] for m in M if m[0] == 'n' and m[1] in s.N]; near = {}
        for q in stops:
            if q in G: near[q] = q; continue
            x = project(s.N[q][2], s.N[q][1]); near[q] = min(G, key=lambda n: math.dist(s.xy[n], x))
        out, back = [], None; stops = [near[q] for q in stops]; stops = [q for i, q in enumerate(stops) if i == 0 or q != stops[i - 1]]; near = {q: q for q in stops}
        for a, b in zip(stops, stops[1:]):
            r = s.path(G, near[a], near[b], back) or s.path(G, near[a], near[b], None)
            if not r: raise SystemExit(f'no way on the rails of {rel}: {s.xy[a]} > {s.xy[b]}')
            out.append(r[1]); back = r[1][-2]
        return stops, out

    def beyond(s, nodes, far, ways):
        """The rails go on behind the last stop: as far as there are any, then straight."""
        L = [nodes[-2], nodes[-1]]; d = 0; G = s.graph({w for n in s.reach(nodes[-1], far) for w in s.on[n]})
        while d < far:
            u, x = s.xy[L[-2]], s.xy[L[-1]]; best = None
            for m, (l, w) in G[L[-1]].items():
                if m in L or l < .01: continue
                v = s.xy[m]; c = ((x[0] - u[0]) * (v[0] - x[0]) + (x[1] - u[1]) * (v[1] - x[1])) / (math.dist(u, x) * l or 1)
                if c > .9 and (best is None or c > best[0]): best = (c, m, l)
            if not best: break
            L.append(best[1]); d += best[2]
        P = [s.xy[n] for n in L[1:]]; k = [s.about(a, b) for a, b in zip(L[1:], L[2:])]
        if d < far - 1: u, x = s.xy[L[-2]], P[-1]; l = math.dist(u, x) or 1; q = far - d; P.append((x[0] + (x[0] - u[0]) / l * q, x[1] + (x[1] - u[1]) / l * q)); k.append(k[-1] if k else s.about(L[0], L[1]))
        return P, k

    def reach(s, n, far):
        seen, Q = {n}, [(0, n)]
        while Q:
            d, a = heapq.heappop(Q)
            if d > far: continue
            for w in s.on[a]:
                g = [q[0] for q in s.W[w][1]]; i = g.index(a)
                for j in (i - 1, i + 1):
                    if 0 <= j < len(g) and g[j] not in seen: seen.add(g[j]); heapq.heappush(Q, (d + math.dist(s.xy[a], s.xy[g[j]]), g[j]))
        return seen

    def about(s, a, b):
        """What surrounds the rail between two nodes, and its layer."""
        for w in s.on[a]:
            g = [q[0] for q in s.W[w][1]]
            if any({p, q} == {a, b} for p, q in zip(g, g[1:])): t = s.W[w][0]; lay = int(re.match(r'-?\d+', t.get('layer', '0') or '0')[0] if re.match(r'-?\d+', t.get('layer', '0') or '0') else 0); return ('tube' if t.get('tunnel') not in (None, 'no') else 'viaduct' if t.get('bridge') not in (None, 'no') else 'cutting' if t.get('cutting') not in (None, 'no') else 'open', lay)
        return ('open', 0)

    def middle(s, pairs, two):
        """Tracks one above the other lie on one line; the map draws them side by side to be seen."""
        new = {}
        for A, B in pairs:
            for U, V in ((A, B), (B, A)):
                V = [n for q in V for n in q]; near = defaultdict(list)
                for a, b in zip(V, V[1:]):
                    p, q = s.xy[a], s.xy[b]
                    for k in range(int(math.dist(p, q) // 40) + 2): u = min(1, k * 40 / (math.dist(p, q) or 1)); near[int((p[0] + (q[0] - p[0]) * u) // 60), int((p[1] + (q[1] - p[1]) * u) // 60)].append((p, q))
                for n in {n for q in U for n in q}:
                    x = s.xy[n]; best = (13., None)
                    if not two(x): continue
                    for i in (-1, 0, 1):
                        for j in (-1, 0, 1):
                            for p, q in near[int(x[0] // 60) + i, int(x[1] // 60) + j]: l = math.dist(p, q) or 1; w = max(0, min(1, ((x[0] - p[0]) * (q[0] - p[0]) + (x[1] - p[1]) * (q[1] - p[1])) / l / l)); c = (p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w); best = min(best, (math.dist(c, x), c), key=lambda v: v[0])
                    if best[1]: new[n] = ((x[0] + best[1][0]) / 2, (x[1] + best[1][1]) / 2)
        s.xy.update(new)

    def lay(s, nodes, halts):
        """A whole line, eased as rails lie (OpenStreetMap's corners are up to a metre off), then cut at its stops. Gives the numbers of its pieces."""
        import numpy as np
        from scipy.linalg import solveh_banded
        P = np.array([s.xy[n] for n in nodes]); L = np.hypot(*np.diff(P, axis=0).T); keep = np.r_[True, L > .05]; nodes = [n for n, k in zip(nodes, keep) if k]; P = P[keep]; at = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        k = [s.about(a, b) for a, b in zip(nodes, nodes[1:])]; n = int(at[-1] / 5) + 1; step = at[-1] / (n - 1); u = np.linspace(0, at[-1], n); X = np.c_[np.interp(u, at, P[:, 0]), np.interp(u, at, P[:, 1])]
        W = 60.; band = np.zeros((4, n))  # third differences: curves run evenly into straights
        for c, w in ((0, 20.), (1, -15.), (2, 6.), (3, -1.)): band[3 - c, c:] = W * w
        band[3, :3] = W * np.array([1, 10, 19]); band[3, -3:] = W * np.array([19, 10, 1]); band[2, 1:3] = W * np.array([-3, -12]); band[2, -2:] = W * np.array([-12, -3]); band[1, 2] = band[1, -1] = W * 3
        Q = np.ones(n); Q[0] = Q[-1] = 1e6; band[3] += Q; Y = solveh_banded(band, X * Q[:, None]); s.moved = max(getattr(s, 'moved', 0), float(np.abs(Y - X).max())); out = []
        cut = [i for i, q in enumerate(nodes) if q in halts]
        for a, b in zip(cut, cut[1:]):
            key = (nodes[a], nodes[b])
            if key not in s.by:
                m = max(1, math.ceil((at[b] - at[a]) / 10)); v = np.linspace(at[a], at[b], m + 1); i = np.clip((v / step).astype(int), 1, n - 3); t = v / step - i; h = [-t * (t - 1) * (t - 2) / 6, (t + 1) * (t - 1) * (t - 2) / 2, -(t + 1) * t * (t - 2) / 2, (t + 1) * t * (t - 1) / 6]
                xz = sum(q[:, None] * Y[i + j - 1] for j, q in enumerate(h)); s.by[key] = len(s.pieces); s.pieces.append(dict(a=key[0], b=key[1], xz=[tuple(map(float, q)) for q in xz], about=[k[min(len(k) - 1, max(0, int(np.searchsorted(at, q + .01)) - 1))] for q in v]))
            out.append(s.by[key])
        return out


def even(P, k, step=10.):
    """Points every ten metres at most, on a curve through the given ones."""
    at = [0.]
    for p, q in zip(P, P[1:]): at.append(at[-1] + math.dist(p, q))
    keep = [i for i in range(len(P)) if i == 0 or at[i] - at[i - 1] > .05]; Q = [P[i] for i in keep]; A = [at[i] for i in keep]; K = [k[max(0, i - 1)] for i in keep[1:]]; X, about = [], []
    n = len(Q)
    def slope(i):
        if i == 0: a, b = 0, 1
        elif i == n - 1: a, b = n - 2, n - 1
        else:
            u, v = A[i] - A[i - 1], A[i + 1] - A[i]; return tuple(((Q[i][c] - Q[i - 1][c]) / u * v + (Q[i + 1][c] - Q[i][c]) / v * u) / (u + v) for c in (0, 1))
        return tuple((Q[b][c] - Q[a][c]) / (A[b] - A[a]) for c in (0, 1))
    T = [slope(i) for i in range(n)]
    for i in range(n - 1):
        L = A[i + 1] - A[i]; m = max(1, math.ceil(L / step))
        for j in range(m):
            t = j / m; h = (2 * t ** 3 - 3 * t * t + 1, (t ** 3 - 2 * t * t + t) * L, -2 * t ** 3 + 3 * t * t, (t ** 3 - t * t) * L); X.append(tuple(h[0] * Q[i][c] + h[1] * T[i][c] + h[2] * Q[i + 1][c] + h[3] * T[i + 1][c] for c in (0, 1))); about.append(K[i])
    X.append(Q[-1]); about.append(K[-1]); return dict(xz=X, about=about)


def middles(R, t, run):
    """Where the middle of each platform lies along the track: the nodes of the stops may stand anywhere beside it."""
    X, at, m = [], [], 0.
    for i in [t['tail'], *t['pieces'], t['head']]:
        p = R.pieces[i]; q = p['xz'][::-1] if i == t['tail'] else p['xz']
        for a in q[1 if X else 0:]: m += math.dist(X[-1], a) if X else 0; X.append(a); at.append(m)
    grid = R.__dict__.setdefault('plat', None)
    if grid is None:
        grid = R.plat = defaultdict(list)
        for k, (g, pts) in R.P.items():
            Q = [project(lat, lon) for n, lon, lat in pts]
            if 40 < max(math.dist(Q[0], q) for q in Q) + 20: grid[int(Q[0][0] // 300), int(Q[0][1] // 300)].append((k, Q))
    out = []
    for m in run:
        j = min(range(len(at)), key=lambda i: abs(at[i] - m)); c = X[j]; best = None; near = [i for i in range(len(X) - 1) if abs(at[i] - m) < 160]
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                for k, Q in grid[int(c[0] // 300) + a, int(c[1] // 300) + b]:
                    if min(math.dist(q, c) for q in Q) > 130: continue
                    M, D = [], []
                    for q in Q:
                        d = []
                        for i in near: u, v = X[i], X[i + 1]; l = at[i + 1] - at[i] or 1; w = max(0, min(1, ((q[0] - u[0]) * (v[0] - u[0]) + (q[1] - u[1]) * (v[1] - u[1])) / l / l)); d.append((math.hypot(q[0] - u[0] - (v[0] - u[0]) * w, q[1] - u[1] - (v[1] - u[1]) * w), at[i] + l * w))
                        e = min(d); D.append(e[0]); M.append(e[1])
                    long = max(M) - min(M); mid = (max(M) + min(M)) / 2; off = sorted(D)[len(D) * 4 // 5]
                    if off < 9 and min(D) < 3.2 and 25 < long < 220 and abs(mid - m) < 90 and (best is None or off < best[0]): best = (off, mid, long)
        out.append(best[1] if best else m); R.__dict__.setdefault('mids', []).append(best and (round(best[1] - m, 1), round(best[2])))
    return out


def moved(R, t, at, names):
    """The same middles with the platforms of MOVED where they really are."""
    X, m = [], [0.]
    for i in [t['tail'], *t['pieces'], t['head']]: q = R.pieces[i]['xz']; q = q[::-1] if i == t['tail'] else q; X += q[1:] if X else q
    for a, b in zip(X, X[1:]): m.append(m[-1] + math.dist(a, b))
    out = []
    for v, name in zip(at, names):
        by = MOVED.get(name) or next((MOVED[k] for l in t['lines'] for k in [f'{name}/{l}'] if k in MOVED), None)
        if by: i = max(1, next((k for k, w in enumerate(m) if w >= v), len(m) - 1)); dx, dz = X[i][0] - X[i - 1][0], X[i][1] - X[i - 1][1]; way = dx * math.sin(math.radians(by[1])) - dz * math.cos(math.radians(by[1])); v += math.copysign(by[0], way)
        out.append(v)
    return out


OVER = [('L1', 'L2'), ('L3', 'L5'), ('L6', 'L2'), ('L7', 'L2'), ('S1', 'L2'), ('S2', 'L2'), ('L6', 'L1'), ('L7', 'L1'), ('S1', 'L1'), ('S2', 'L1'), ('L5', 'L9S')]  # who passes over whom where OpenStreetMap does not say (trenscat.cat: Universitat, Diagonal; the others by their age)
LEVELS = 5.5  # between the two tracks of a tube with two floors
TUBE = ('L9N', 'L9S', 'L10N', 'L10S')
upper = lambda line, d: (d == 0) == (line == 'L10S')  # the upper floor of L9 and L10 is track 2, towards La Sagrera, the airport and the Zona Franca; the lower one track 1, towards Can Zam, Gorg, Zona Universitaria and Collblanc (signs at Foneria and Foc, captions of trenscat.cat for ten stations)
MOVED = {  # platforms that OpenStreetMap leaves out or draws in a wrong place: metres along a compass bearing. Each has two sources that agree: TMB's own point of the station or a platform drawn in OpenStreetMap, and the place of its halls and entrances
    'alfons-x': (79, 65), 'besos': (68, 140), 'camp-de-l-arpa': (59, 46), 'bac-de-roda': (45, 45), 'encants': (20, 46), 'entenca': (18.6, 45), 'placa-molina': (57, 304), 'trinitat-nova/L3': (34.5, 292), 'av-carrilet': (43, 162),
    'sant-roc': (87, 42), 'vilapicina': (46, 271), 'can-vidalet': (57, 208), 'penitents': (43, 353), 'roquetes': (46, 37), 'sant-boi': (43, 302)}


def heights(R, tr, known, stacked):
    """The height of all rails at once: least squares over every point, with the bounds that hold it: level platforms, gradients, earth above a tube, one line above the other.
       known: {(relation, stop): (height of the street or None, metres of its platform under it)}; stacked: the pairs (track, track) that lie one above the other from metre to metre."""
    import numpy as np
    from scipy import sparse
    from scipy.sparse.linalg import splu
    ids, node = [], {}
    for p in R.pieces:
        n = len(p['xz']); L = []
        for i in range(n):
            k = p['a'] if i == 0 and p['a'] else p['b'] if i == n - 1 and p['b'] else None
            if k is None: L.append(len(ids)); ids.append(p['xz'][i])
            else:
                if k not in node: node[k] = len(ids); ids.append(p['xz'][i])
                L.append(node[k])
        p['n'] = L; p['at'] = [0.]
        for a, b in zip(p['xz'], p['xz'][1:]): p['at'].append(p['at'][-1] + math.dist(a, b))
    N = len(ids); g = np.array([(lambda v: 0. if v is None else v)(R.ground(*q)) for q in ids]); I, J, V, B = [], [], [], []; bound = []; rows_ = [0]
    def eq(terms, rhs, w):
        for i, v in terms: I.append(rows_[0]); J.append(i); V.append(v * w)
        B.append(rhs * w); rows_[0] += 1
    low = lambda terms, rhs, w: bound.append((terms, rhs, w))  # sum >= rhs
    steep = {}; about = {}; line = {}
    for t in tr:
        for i in (*t['pieces'], t['tail'], t['head']): R.pieces[i].setdefault('steep', t['steep'])
        t['run'] = [q for i in t['pieces'] for q in R.pieces[i]['n'][:-1]] + [R.pieces[t['pieces'][-1]]['n'][-1]]; m = [0.]
        for a, b in zip(t['run'], t['run'][1:]): m.append(m[-1] + max(.01, math.dist(ids[a], ids[b])))
        t['m'] = np.array(m); t['sort'] = [R.pieces[i]['about'][k] for i in t['pieces'] for k in range(len(R.pieces[i]['n']) - 1)] + [R.pieces[t['pieces'][-1]]['about'][-1]]
    done = set()
    for t in tr:
        r, m, sort = t['run'], t['m'], t['sort']; n = len(r); kind = [q[0] for q in sort]; portal = [m[i] for i in range(1, n) if (kind[i] == 'tube') != (kind[i - 1] == 'tube')]
        for i in range(1, n - 1):
            if (r[i - 1], r[i], r[i + 1]) in done: continue
            done.add((r[i - 1], r[i], r[i + 1])); u, v = m[i] - m[i - 1], m[i + 1] - m[i]; eq([(r[i - 1], 1 / u), (r[i], -1 / u - 1 / v), (r[i + 1], 1 / v)], 0, 45. if kind[i] == 'tube' else 110.)
        for i in range(n - 1):
            k = (r[i], r[i + 1])
            if k in done: continue
            done.add(k); h = m[i + 1] - m[i]; w = 160. / max(3., h); low([(r[i + 1], 1.), (r[i], -1.)], -t['steep'] * h, w); low([(r[i], 1.), (r[i + 1], -1.)], -t['steep'] * h, w)
        shallow = []
        for j, c in t['mid'].items():
            d = known.get((t['rel'], j)); d and d[1] < 6 and shallow.append((c - R.pieces[t['tail']]['at'][-1], d[1] + .7))
        for i in range(n):
            q = r[i]
            if q in done: continue
            done.add(q); far = min([abs(m[i] - p) for p in portal], default=1e9)
            if kind[i] == 'open': eq([(q, 1.)], g[q] + .3, 1.2 if far > 60 else .4)
            elif kind[i] == 'viaduct': low([(q, 1.)], g[q] + 5.2, .8); eq([(q, 1.)], g[q] + 7, .08)
            elif kind[i] == 'cutting': low([(q, -1.)], -(g[q] - .5), .6); eq([(q, 1.)], g[q] - 4, .05)
            else:
                cover = min([6.2] + [d + max(0., abs(m[i] - c) - 70) * .03 for c, d in shallow])
                if far > 45: low([(q, -1.)], -(g[q] - cover), 2.)
                eq([(q, 1.)], g[q] - 10 - 3 * max(0, -sort[i][1] - 1), .012)
        for j, c in t['mid'].items():
            c -= R.pieces[t['tail']]['at'][-1]; near = [i for i in range(n) if abs(m[i] - c) <= t['length'] / 2 + 8]
            for a, b in zip(near, near[1:]): eq([(r[a], 1.), (r[b], -1.)], 0, 60.)
            i = int(np.argmin(abs(m - c))); d = known.get((t['rel'], j))
            if kind[i] == 'tube': eq([(r[i], 1.)], (g[r[i]] if d[0] is None else d[0]) - 1.05 - d[1] if d else g[r[i]] - 10 - 3 * max(0, -sort[i][1] - 1), 4. if d else .25)
    # the two tracks of a line, and lines that cross
    P = [(t, i) for t in tr for i in range(len(t['run']))]; cell = defaultdict(list)
    for t, i in P: x, z = ids[t['run'][i]]; cell[int(x // 40), int(z // 40)].append((t, i))
    pair = {tuple(sorted((a['rel'], b['rel']))) for a in tr for b in tr if a is not b and set(a['lines']) & set(b['lines'])}; seen = set(); over = set(OVER); apart = 0; cross = {}
    for t, i in P:
        a = t['run'][i]
        if i == len(t['run']) - 1: continue
        p, p2 = ids[a], ids[t['run'][i + 1]]; best = None
        for u in (-1, 0, 1):
            for v in (-1, 0, 1):
                for o, j in cell.get((int(p[0] // 40) + u, int(p[1] // 40) + v), []):
                    b = o['run'][j]
                    if o is t or a == b: continue
                    if tuple(sorted((t['rel'], o['rel']))) in pair:
                        d = math.dist(p, ids[b])
                        if best is None or d < best[0]: best = (d, o, j)
                        continue
                    if j == len(o['run']) - 1 or set(t['run'][max(0, i - 3):i + 4]) & set(o['run'][max(0, j - 3):j + 4]): continue
                    q, q2 = ids[b], ids[o['run'][j + 1]]; r_ = (p2[0] - p[0], p2[1] - p[1]); s_ = (q2[0] - q[0], q2[1] - q[1]); D = r_[0] * s_[1] - r_[1] * s_[0]
                    if abs(D) < .3 * math.hypot(*r_) * math.hypot(*s_): continue  # side by side, not across
                    w = (q[0] - p[0], q[1] - p[1]); tt = (w[0] * s_[1] - w[1] * s_[0]) / D; uu = (w[0] * r_[1] - w[1] * r_[0]) / D
                    if not (0 <= tt < 1 and 0 <= uu < 1) or (a, b) in cross or (b, a) in cross: continue
                    A, C = t['lines'][0], o['lines'][0]; la, lb = t['sort'][i][1], o['sort'][j][1]; up = (A, C) in over or (la > lb and (C, A) not in over)
                    if not up and not ((C, A) in over or lb > la): continue
                    if {A[:2], C[:2]} == {'L9', 'L1'} and A[:3] in ('L9N', 'L9S', 'L10') and C[:3] in ('L9N', 'L9S', 'L10'): continue
                    cross[a, b] = (A, C, up); hi, lo = (a, b) if up else (b, a); low([(hi, 1.), (lo, -1.)], 6.4, 6.)
        if best and best[0] < 16:
            d, o, j = best; b = o['run'][j]
            if (b, a) in seen: continue
            seen.add((a, b)); lift = stacked(t, i, o, j, d, p)
            if lift: apart += 1
            eq([(a, 1.), (b, -1.)], lift, 6. if lift else .8)
    A = sparse.csr_matrix((V, (I, J)), shape=(rows_[0], N)); B = np.array(B); M0 = (A.T @ A).tocsc(); r0 = A.T @ B
    bi = [(k, i, v) for k, (T, c, w) in enumerate(bound) for i, v in T]; C = sparse.csr_matrix(([q[2] for q in bi], ([q[0] for q in bi], [q[1] for q in bi])), shape=(len(bound), N)); c = np.array([q[1] for q in bound]); w = np.array([q[2] for q in bound]); on = np.zeros(len(bound), bool); lam = np.zeros(len(bound))
    for step in range(40):  # bounds that are broken push back, a little harder each time
        W = sparse.diags(w * w * on); y = splu(M0 + (C.T @ W @ C).tocsc() + sparse.eye(N, format='csc') * 1e-9).solve(r0 + C.T @ (W @ (c + lam))); gap = c - C @ y; lam = np.maximum(0, lam + gap * on * .7); new = (gap > 1e-3) | (lam > 1e-3)
        if step > 12 and (new == on).all() and gap.max() < .02: break
        on = new
    print(f'heights: {N} points, {len(cross)} crossings of lines, {apart} points with one track above the other, {step + 1} rounds; worst bound {gap.max():.2f} m')
    for k in np.argsort(-gap)[:8]: gap[k] > .4 and print(f'   {gap[k]:.1f} m missing', [(s_[2], next(('/'.join(t['lines']) for t in tr if s_[1] in t['run']), '')) for s_ in [(0, i, tuple(round(v) for v in ids[i])) for i, v in bound[k][0]]])
    for p in R.pieces: p['y'] = [float(y[i]) for i in p['n']]; p['ground'] = [float(g[i]) for i in p['n']]
    for t in tr:
        for k, y0 in (('tail', R.pieces[t['pieces'][0]]['y'][0]), ('head', R.pieces[t['pieces'][-1]]['y'][-1])): q = R.pieces[t[k]]; q['y'] = [y0] * len(q['xz'])
    return cross


# ---------------------------------------------------------------- buses

def thin(P, tol):
    """Douglas-Peucker."""
    keep = {0, len(P) - 1}; Q = [(0, len(P) - 1)]
    while Q:
        a, b = Q.pop()
        if b - a < 2: continue
        (x, z), (u, v) = P[a], P[b]; dx, dz = u - x, v - z; l2 = dx * dx + dz * dz; best = (-1, 0)
        for i in range(a + 1, b):
            p = P[i]; t = max(0, min(1, ((p[0] - x) * dx + (p[1] - z) * dz) / l2)) if l2 else 0; d = math.hypot(p[0] - x - t * dx, p[1] - z - t * dz)
            if d > best[0]: best = (d, i)
        if best[0] > tol: keep.add(best[1]); Q += [(a, best[1]), (best[1], b)]
    return [P[i] for i in sorted(keep)]


def places(P, S, when):
    """At which metre of the way each stop stands, always onwards and never faster than a bus: the best chain of nearest points. when: the seconds, or None."""
    at = [0.]
    for a, b in zip(P, P[1:]): at.append(at[-1] + math.dist(a, b))
    C = []
    for q in S:
        c = []
        for i, (a, b) in enumerate(zip(P, P[1:])):
            dx, dz = b[0] - a[0], b[1] - a[1]; l2 = dx * dx + dz * dz
            if not l2: continue
            t = max(0, min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / l2)); d = math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dz); c.append((d, at[i] + t * math.sqrt(l2)))
        c.sort(); C.append(sorted({(round(m, 1), round(d, 1)) for d, m in c[:14] if d < c[0][0] + 45}))
    best = [(d * d, None) for m, d in C[0]]; T = [best]
    for i in range(1, len(C)):
        row = []
        for m, d in C[i]: row.append(min(((T[-1][j][0] + d * d + (0 if m > C[i - 1][j][0] + 5 else 1e6 + (C[i - 1][j][0] - m) * 100) + (max(0, m - C[i - 1][j][0] - 60 - 28 * (when[i] - when[i - 1])) * .2 if when[i] is not None and when[i - 1] is not None else 0), j) for j in range(len(C[i - 1]))), key=lambda v: v[0]))
        T.append(row)
    j = min(range(len(T[-1])), key=lambda j: T[-1][j][0]); out = []
    for i in range(len(C) - 1, -1, -1): out.append(C[i][j]); j = T[i][j][1]
    return [m for m, d in out[::-1]], max(d for m, d in out), at[-1]


# ---------------------------------------------------------------- all together

def delta(v): return [v[0]] + [b - a for a, b in zip(v, v[1:])] if v else []


def write(name, data): f = OUT / (name + '.json'); f.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'))); b = f.read_bytes(); print(f'{name}.json {len(b) // 1000} kB, zipped {len(zlib.compress(b, 9)) // 1000} kB')


def main(raw, rails, facts=None, tiles=None):
    D = datetime.date; raw = Path(raw); G = Ground(tiles)
    tmb = Feed(raw / 'gtfs/tmb.zip', 'tmb', lambda r: True); fgc = Feed(raw / 'gtfs-fgc/fgc.zip', 'fgc', lambda r: r['route_short_name'] in RAIL and r['route_type'] in '127' and r['route_short_name'][0] != 'M' and r['route_short_name'] != 'L1'); amb = Feed(raw / 'gtfs-amb/amb.zip', 'amb', lambda r: True)
    feeds = {'tmb': tmb, 'fgc': fgc, 'amb': amb}; span = {'tmb': (D(2026, 11, 23), D(2027, 7, 20)), 'fgc': (D(2026, 12, 15), D(2027, 12, 31)), 'amb': (D(2026, 12, 21), D(2027, 1, 17))}
    lines, stops, stations, entrances, depth = [], [], {}, [], {}
    for f in glob.glob(str(Path(facts) / '*.json')) if facts else []:
        try: q = json.load(open(f)); depth[q['id']] = {p['line']: (max(p.get('depths') or [p['depth']]), 'stacked' in str(p.get('layout'))) for p in q['parts'] if isinstance(p.get('depth'), (int, float))}
        except Exception as e: print('facts', f, e)
    days, services = {}, {}
    for op, F in feeds.items(): services[op], days[op] = F.days(*span[op])
    # stations and stops
    num = {}
    def station(F, q):
        p = F.S.get(q.get('parent_station') or '', q); name = tidy(p['stop_name']); i = slug(name); v = stations.setdefault(i, dict(id=i, name=name, lines=[], x=round(p['xz'][0], 1), z=round(p['xz'][1], 1), inside=None, gtfs=[]))
        if F.op == 'tmb' and v['gtfs'] and v['gtfs'][0][:4] == 'fgc:': v.update(name=name, x=round(p['xz'][0], 1), z=round(p['xz'][1], 1))
        if F.op + ':' + p['stop_id'] not in v['gtfs']: v['gtfs'].append(F.op + ':' + p['stop_id'])
        return i
    def stop(F, sid, rail):
        k = (F.op, sid)
        if k not in num:
            q = F.S[sid]; num[k] = len(stops); y = G(*q['xz']); stops.append(dict(id=F.op + ':' + sid, name=tidy(q['stop_name']), x=round(q['xz'][0], 1), z=round(q['xz'][1], 1), y=round(y or 0, 1), heading=None))
            if rail: stops[-1]['station'] = station(F, q)
        return num[k]
    R = Rails(rails, G, depth); tracks, way = [], {}; packs = {'rail': dict(patterns=[], profiles=[], trips=[]), 'bus': dict(patterns=[], profiles=[], trips=[])}
    number, pat, prof, dep, head = {}, {}, {}, defaultdict(list), {}; shapes, shapeno = [], {}; far, late = [], []
    for F in feeds.values():
        for r in sorted(F.R.values(), key=lambda r: (r['route_type'] == '3', len(r['route_short_name']), r['route_short_name'])):
            i = r['route_short_name']; bus = r['route_type'] == '3'; q = RAIL.get(i); number[F.op, r['route_id']] = len(lines)
            lines.append(dict(id=i, op=F.op, kind='bus' if bus else q[1], name=r['route_long_name'], color='#' + (r['route_color'] or 'DC241F').lower(), text='#' + (r['route_text_color'] or 'FFFFFF').lower(), limit=60 if bus else q[2], stock='bus' if bus else q[3], length=12 if bus else q[4]))
    # the rails of every line and direction
    ends = {}
    for i, (rel, kind, limit, stock, length) in RAIL.items():
        for d in (0, 1):
            if rel[d] in ends: continue
            t, M = R.R[rel[d]]; S, L = R.line(rel[d]); ends[rel[d]] = (S, L)
    halts = {q for S, L in ends.values() for q in S}; named = {}  # a line also knows the stops it passes without a halt
    for rel, (S, L) in ends.items():
        way = [L[0][0]] + [n for q in L for n in q[1:]]; cut = [j for j, n in enumerate(way) if n in halts]; ends[rel] = [way[j] for j in cut]; named[rel] = [way[u:v + 1] for u, v in zip(cut, cut[1:])]
    # every pattern of the timetable finds its rails by the names and places of its stops
    for (op, rid), li in list(number.items()):
        F = feeds[op]; r = F.R[rid]; trips = [k for k in F.st if F.T[k]['route_id'] == rid]; bus = r['route_type'] == '3'; pack = packs['bus' if bus else 'rail']; short = r['route_short_name']
        for k in trips:
            v = F.st[k]; T = F.T[k]; ids = tuple(q[1] for q in v); sv = services[op].get(T['service_id'])
            if sv is None: continue
            p = (li, ids, T.get('shape_id') if bus else '')
            if p not in pat:
                SS = [stop(F, q, not bus) for q in ids]
                if bus:
                    sh = F.shape.get(T.get('shape_id')) or [F.S[q]['xz'] for q in ids]; sh = [sh[0]] + [b for a, b in zip(sh, sh[1:]) if math.dist(a, b) > .3]; key = (op, T.get('shape_id'), li)
                    if key not in shapeno: shapeno[key] = len(shapes); shapes.append(thin(sh, 1.))
                    P = shapes[shapeno[key]]; at, off, total = places(P, [F.S[q]['xz'] for q in ids], [q[3] for q in v]); far.append((off, short, T.get('trip_headsign'))); d = int(T.get('direction_id') or 0); w = shapeno[key]
                    for j, q in enumerate(SS):
                        if stops[q]['heading'] is None: stops[q]['heading'] = turn(P, at[j])
                else:
                    best = None
                    for d in (0, 1):
                        S = ends[RAIL[short][0][d]]; pos = []; j = 0; cost = 0
                        for q in ids:
                            c = [(math.dist(F.S[q]['xz'], R.xy[S[u]]), u) for u in range(j, len(S))]
                            if not c: cost += 1e4; pos.append(j); continue
                            e, u = min(c); cost += min(e, 2000) ** 1.2; pos.append(u); j = u + 1
                        if best is None or cost < best[0]: best = (cost, d, pos)
                    cost, d, pos = best; rel = RAIL[short][0][d]; w = (rel, li); at = pos; off = cost / len(ids)
                    if off > 700: late.append((round(off), short, T.get('trip_headsign'), len(ids)))
                pat[p] = len(pack['patterns']); pack['patterns'].append(dict(line=li, dir=d, way=w, stops=SS, at=at)); head[pat[p], bus] = Counter()
            head[pat[p], bus][T.get('trip_headsign') or ''] += 1; b = v[0][3]; times = tuple(x for q in v for x in ((q[2] - b, q[3] - b) if q[2] is not None else (-1, -1)))
            if (p, times) not in prof: prof[p, times] = len(pack['profiles']); pack['profiles'].append((pat[p], times))
            for t0 in F.starts(k): dep[bus, prof[p, times], sv].append(t0)
        L = lines[li]
        if not bus:
            for q in {q for p in pack['patterns'] if p['line'] == li for q in p['stops']}: (lambda a: a.append(L['id']) if L['id'] not in a else 0)(stations[stops[q]['station']]['lines'])
    # tracks: one for each line and direction, made of pieces
    use = {}; tr = []
    for p in packs['rail']['patterns']:
        rel, li = p['way']; k = (rel, lines[li]['length'])
        if k not in use: use[k] = len(tr); tr.append(dict(rel=rel, length=lines[li]['length'], lines=[], dir=p['dir'], steep=.18 if lines[li]['id'] == 'FM' else .30 if lines[li]['id'] == 'FV' else .045))
        t = tr[use[k]]; p['way'] = use[k]
        if lines[li]['id'] not in t['lines']: t['lines'].append(lines[li]['id'])
        t.setdefault('stop', {}).update({j: q for j, q in zip(p['at'], p['stops'])})
    level = [(stations[i]['x'], stations[i]['z'], any(v[1] for k, v in depth.get(i, {}).items() if k[:2] in ('L9', 'L1') and k[:2] != 'L1' or k[:3] == 'L10') if any(k[:2] == 'L9' or k[:3] == 'L10' for k in depth.get(i, {})) else i not in ('can-zam', 'aeroport-t1')) for i in stations if set(stations[i]['lines']) & set(TUBE)]
    two = lambda xy: min(level, key=lambda q: math.dist(q[:2], xy))[2]  # has the tube two floors here? As at the nearest station
    R.middle([(named[a], named[b]) for a, b in (RAIL[l][0] for l in TUBE)], two)
    for t in tr:
        t['pieces'] = R.lay([named[t['rel']][0][0]] + [n for q in named[t['rel']] for n in q[1:]], halts); far_ = t['length'] / 2 + 80  # behind the ends the rails go on
        for name, nodes in (('tail', named[t['rel']][0][::-1]), ('head', named[t['rel']][-1])): P, k = R.beyond(nodes, far_, None); t[name] = len(R.pieces); R.pieces.append(dict(a=None, b=None, **even(P, k)))
    for p in R.pieces: p['at'] = [0.]; [p['at'].append(p['at'][-1] + math.dist(a, b)) for a, b in zip(p['xz'], p['xz'][1:])]
    known, doors = {}, defaultdict(list)
    for e in tmb.entrances: doors[slug(tidy(tmb.S[e['parent_station']]['stop_name']))].append(e['xz'])
    for t in tr:
        run = [R.pieces[t['tail']]['at'][-1]]
        for i in t['pieces']: run.append(run[-1] + R.pieces[i]['at'][-1])
        t['at'] = moved(R, t, middles(R, t, run), [stops[t['stop'][j]]['station'] if j in t['stop'] else None for j in range(len(run))]); t['mid'] = {j: t['at'][j] for j in t['stop']}
        for j, q in t['stop'].items():
            F = depth.get(stops[q]['station'], {}); d = next((F[k] for l in t['lines'] for k in F if l in k.split(':')[0].split('/') or l.rstrip('NS') in k.split(':')[0].split('/') and l[-1] in 'NS'), None) or (F.get('L9') if t['lines'][0][:3] == 'L10' else None)
            if d:  # counted from the street before its doors, which on a hillside is not the ground over the platform
                door = sorted(G(*e) or 0. for e in doors[stops[q]['station']]); street = door[len(door) // 2] if door else None; known[t['rel'], j] = (street, d[0] - (LEVELS if d[1] and upper(t['lines'][0], t['dir']) else 0))
    def stacked(t, i, o, j, d, xy):
        """How much higher the first of two tracks of one line lies. L1 at Universitat: Hospital de Bellvitge above, Fondo below. L9 and L10: one above the other wherever both stations are."""
        a = t['lines'][0]
        if a == 'L1': return (-LEVELS if t['dir'] == 0 else LEVELS) if d < 2.6 and math.dist((stations['universitat']['x'], stations['universitat']['z']), xy) < 400 else 0
        return 0 if a not in TUBE or not two(xy) else LEVELS if upper(a, t['dir']) else -LEVELS
    cross = heights(R, tr, known, stacked); print('rails eased by at most %.1f m' % R.moved)
    kinds = ['tube', 'box', 'open', 'viaduct', 'cutting']; pieces = []
    for p in R.pieces:
        I = [(round(x * 100), round(z * 100), round(y * 100)) for (x, z), y in zip(p['xz'], p['y'])]; ab = []
        for m, a in zip(p['at'], p['about']):
            c = kinds.index(a[0])
            if not ab or ab[-1][1] != c: ab.append([round(m), c])
        pieces.append([*(second([q[c] for q in I]) for c in (0, 1, 2)), [v for q in ab for v in q]])
    out = []
    for t in tr:
        out.append(dict(lines=t['lines'], dir=t['dir'], length=t['length'], pieces=t['pieces'], tail=t['tail'], head=t['head'], stops=[[q, round(t['at'][j] + t['length'] / 2, 1)] for j, q in sorted(t['stop'].items())]))
    q = [v for v in R.mids if v]; print('platforms found for', len(q), 'of', len(R.mids), 'stops; their middle lies up to', max(abs(v[0]) for v in q), 'm from the point on the map; length', sorted(v[1] for v in q)[::max(1, len(q) // 12)])
    for p in packs['rail']['patterns']:
        t = tr[p['way']]; p['at'] = [round(t['at'][j] + t['length'] / 2, 1) for j in p['at']]
        for q, m in zip(p['stops'], p['at']): s = stops[q]; x, y, h = where(R, t, m - t['length'] / 2); s.update(x=round(x[0], 1), z=round(x[1], 1), y=round(y + 1.05, 2), heading=h)
    # entrances
    for F in (tmb,):
        for e in F.entrances: st = slug(tidy(F.S[e['parent_station']]['stop_name'])); (st in stations) and entrances.append(dict(id=e['stop_id'], station=st, x=round(e['xz'][0], 1), z=round(e['xz'][1], 1), yaw=0, street=e['stop_name'], kind='stairs'))
    edge = json.load(open(ROOT / 'public/data/outline.json')); poly = edge if isinstance(edge, list) else next(v for v in edge.values() if isinstance(v, list)); fg = [(i, v) for i, v in stations.items() if v['gtfs'][0][:4] == 'fgc:' or len(v['gtfs']) > 1]
    for n, (t, lon, lat) in R.N.items():
        if t.get('railway') not in ('subway_entrance', 'train_station_entrance'): continue
        x = project(lat, lon); near = min(((math.dist(x, (v['x'], v['z'])), i) for i, v in fg), default=(1e9, ''))
        if near[0] < 220 and all(math.dist(x, (e['x'], e['z'])) > 12 for e in entrances) and ('fgc' in (t.get('operator', '') + t.get('network', '')).lower() or 'ferrocarrils' in t.get('operator', '').lower() or len(stations[near[1]]['gtfs']) == 1): entrances.append(dict(id=f'osm:{n}', station=near[1], x=round(x[0], 1), z=round(x[1], 1), yaw=0, street=t.get('name', ''), kind='lift' if t.get('highway') == 'elevator' else 'stairs'))
    for v in stations.values(): v['inside'] = within(poly, v['x'], v['z']); v['lines'].sort(key=lambda l: (len(l), l))
    OUT.mkdir(parents=True, exist_ok=True); credit = [dict(op='tmb', name='TMB', text='Font: TMB, dades actualitzades el 23/11/2026', date='2026-11-23', url='https://developer.tmb.cat', licence="Condicions d'ús de TMB Developers"), dict(op='amb', name='AMB', text='AMB Mobilitat, dades del 25/12/2026', date='2026-12-25', url='https://www.ambmobilitat.cat', licence=''), dict(op='fgc', name='FGC', text='Ferrocarrils de la Generalitat de Catalunya, dades del 17/12/2026', date='2026-12-17', url='https://www.fgc.cat', licence='CC BY 4.0')]
    busy = [s if 'station' in s else None for s in stops]
    write('net', dict(lines=lines, stops=[[s['id'], s['name'], s['x'], s['z'], s['y'], s['heading'] or 0, s.get('station', 0)] for s in stops], stations=list(stations.values()), entrances=entrances, feeds=credit))
    for name, pack in packs.items():
        P = pack['patterns']; heads = [q[0] for q in sorted({h: 1 for i in range(len(P)) for h in [head[i, name == 'bus'].most_common(1)[0][0]]}.items())]; hi = {h: i for i, h in enumerate(heads)}; ops = {'rail': ('tmb', 'fgc'), 'bus': ('tmb', 'amb')}[name]
        data = dict(days={o: days[o] for o in ops}, heads=[tidy(h) for h in heads], patterns=[[p['line'], p['dir'], p['way'], hi[head[i, name == 'bus'].most_common(1)[0][0]], delta(p['stops']), delta([round(m * (1 if name == 'bus' else 10)) for m in p['at']])] for i, p in enumerate(P)], profiles=[[i, squeeze(t)] for i, t in pack['profiles']],
                    trips=[[i, sv, delta(sorted(v))] for (b, i, sv), v in sorted(dep.items()) if b == (name == 'bus')])
        write(name, data); print(' ', len(P), 'stop lists,', len(pack['profiles']), 'profiles,', sum(len(t[2]) for t in data['trips']), 'trips')
    write('track', dict(kinds=kinds, tracks=out, pieces=pieces)); write('buspath', [[second([round(p[0] * 2) for p in P]), second([round(p[1] * 2) for p in P])] for P in shapes])
    print(len(lines), 'lines', len(stops), 'stops', len(stations), 'stations', sum(v['inside'] for v in stations.values()), 'inside', len(entrances), 'entrances; depths known', len(depth)); print('buses, stops far from the way', sorted(far, reverse=True)[:8]); print('rails, patterns that fit badly', late[:8])
    calls()
    pickle.dump(dict(R=dict(pieces=R.pieces), tr=tr, stops=stops, stations=stations, lines=lines, cross=cross), open(Path(rails).with_name('tracks.pkl'), 'wb'))


def calls():
    """Adds the stops on request, which no timetable names, to net, track and rail. CALLS says where the car stands and how each direction runs and waits within its printed time, so that both cars pass in the loop. A file that has them already stays as it is."""
    net, track, rail = (json.loads((OUT / f'{n}.json').read_text()) for n in ('net', 'track', 'rail'))
    for line, c in CALLS.items():
        if any(s[0] == c['id'] for s in net['stops']): continue
        li = next(i for i, l in enumerate(net['lines']) if l['id'] == line); here = project(*c['at']); q = len(net['stops']); half = net['lines'][li]['length'] / 2
        for t in track['tracks']:
            if line not in t['lines'] and li not in t['lines']: continue
            P, m = unrolled(track, t); (x, z, y), metre, yaw = nearest(P, m, here); t['stops'] = sorted([*t['stops'], [q, round(metre + half, 1)]], key=lambda s: s[1])
            if len(net['stops']) == q: net['stops'].append([c['id'], c['name'], round(x, 1), round(z, 1), round(y + 1.05, 2), yaw, c['station']])
        if c['station'] not in (s['id'] for s in net['stations']): net['stations'].append(dict(id=c['station'], name=c['name'], lines=[line], x=round(here[0], 1), z=round(here[1], 1), inside=True, gtfs=[]))
        for i, p in enumerate(rail['patterns']):
            if p[0] != li: continue
            p[4:] = [delta([s[0] for s in track['tracks'][p[2]]['stops']]), delta([round(s[1] * 10) for s in track['tracks'][p[2]]['stops']])]
            for f in rail['profiles']:
                if f[0] == i: assert sum(f[1]) == sum(c['runs'][p[1]]), f'{line} now takes {sum(f[1])} s: share them out anew in CALLS'; f[1] = c['runs'][p[1]]
    write('net', net); write('track', track); write('rail', rail)


def unrolled(track, t):
    """The points of a packed track in metres, and how far along it each lies."""
    P = []
    for i in [t['tail'], *t['pieces'], t['head']]: X = [[v / 100 for v in accumulate(accumulate(c))] for c in track['pieces'][i][:3]]; q = list(zip(*X)); q = q[::-1] if i == t['tail'] else q; P += q[1:] if P else q
    m = [0.]; [m.append(m[-1] + math.dist(a[:2], b[:2])) for a, b in zip(P, P[1:])]; return P, m


def nearest(P, m, at):
    """The place on a track that lies nearest to a point: where, at which metre, and which way the track goes there."""
    best = None
    for a, b, s, e in zip(P, P[1:], m, m[1:]):
        dx, dz = b[0] - a[0], b[1] - a[1]; u = max(0, min(1, ((at[0] - a[0]) * dx + (at[1] - a[1]) * dz) / (dx * dx + dz * dz or 1))); p = [v + (w - v) * u for v, w in zip(a, b)]; d = math.dist(p[:2], at)
        if best is None or d < best[0]: best = (d, p, s + (e - s) * u, round(math.degrees(math.atan2(dx, -dz))) % 360)
    return best[1:]


def second(v):
    """Differences of differences: small numbers on a smooth line."""
    return delta(delta(v)) if len(v) > 1 else v


def squeeze(t):
    """Arrival and departure of each stop from the first departure on, as [run, stand, run, stand, ...]; -1 where the timetable gives no time."""
    out, last = [], 0
    for a, d in zip(t[::2], t[1::2]):
        if a < 0: out += [-1, 0]
        else: out += [a - last, d - a]; last = d
    return out


def turn(P, m):
    """Which way a line goes at this metre: degrees from north, clockwise."""
    s = 0
    for a, b in zip(P, P[1:]):
        l = math.dist(a, b); s += l
        if s >= m and l > .5: break
    return round(math.degrees(math.atan2(b[0] - a[0], -(b[1] - a[1]))) % 360)


def where(R, t, m):
    for i in [t['tail'], *t['pieces'], t['head']]:
        p = R.pieces[i]; X, Y, at = p['xz'], p['y'], p['at']
        if i == t['tail']: X, Y, at = X[::-1], Y[::-1], [at[-1] - v for v in at[::-1]]
        if m <= at[-1] or i == t['head']:
            for j in range(len(at) - 1):
                if m <= at[j + 1] or j == len(at) - 2: u = (m - at[j]) / (at[j + 1] - at[j] or 1); a, b = X[j], X[j + 1]; return (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), Y[j] + (Y[j + 1] - Y[j]) * u, round(math.degrees(math.atan2(b[0] - a[0], -(b[1] - a[1]))) % 360)
        m -= at[-1]


def within(poly, x, z):
    rings = poly if isinstance(poly[0][0], (list, tuple)) else [poly]; odd = False
    for r in rings:
        for (a, b), (c, d) in zip(r, r[1:] + r[:1]):
            if (b > z) != (d > z) and x < (c - a) * (z - b) / (d - b) + a: odd = not odd
    return odd


if __name__ == '__main__': dict(osm=osm, calls=calls).get(sys.argv[1], main)(*sys.argv[2:])
