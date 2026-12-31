"""What the buildings of the city are for -> public/data/uses.json, read by src/uses.js: which rooms stand behind their windows, and when these are lit.
usage: uv run --no-project --with numpy --with shapely python -I tools/uses.py work/osm.pkl work/cadastre.pkl public/data [public/data/uses.json]
osm.pkl from tools/extract.py, cadastre.pkl from tools/cadastre.py, and the map's own cells, whose number for every building (`plot`) is the key: run it again whenever tools/build_map.py has numbered them anew.
The Cadastre (Direccion General del Catastro) knows homes, offices, shops, public services and industry; OpenStreetMap tells schools, hospitals and hotels among them.
Out: {plots: how many buildings the map has, school: "...", ...}: for each purpose the numbers of its buildings in rising order, each as the step from the one before in base 36, joined by dots. Homes are not listed.
"""
import base64, json, pickle, sys
from collections import Counter, defaultdict
from pathlib import Path
import numpy as np, shapely
from shapely.geometry import Point, Polygon
from shapely.strtree import STRtree
sys.path.insert(0, str(Path(__file__).resolve().parent))   # python -I leaves it out
import city

CADASTRE = {'1_office': 'office', '2_retail': 'shop', '3_publicServices': 'public', 'industrial': 'works'}
SCHOOL = 'school kindergarten college university music_school language_school research_institute childcare'.split()
PUBLIC = 'townhall library theatre police fire_station courthouse community_centre arts_centre place_of_worship conference_centre exhibition_centre cinema marketplace events_venue social_centre bus_station'.split()
FEW = 4   # a "home" with a hotel in it is the hotel if the Cadastre counts no more units than this


def purpose(t):
    """What the tags of a place say about the house it is in, or None."""
    a, b = t.get('amenity', ''), t.get('building', '')
    if a in ('hospital', 'clinic', 'nursing_home') or t.get('healthcare') in ('hospital', 'clinic') or a == 'social_facility' or b == 'hospital': return 'health'
    if t.get('tourism') in ('hotel', 'hostel', 'motel') or b == 'hotel': return 'hotel'
    if a in SCHOOL or b in SCHOOL: return 'school'
    if a in PUBLIC or t.get('tourism') in ('museum', 'gallery') or b in ('public', 'civic', 'church', 'cathedral', 'chapel', 'train_station', 'museum') or t.get('leisure') == 'sports_centre': return 'public'
    if t.get('shop') in ('mall', 'department_store', 'supermarket') or b in ('retail', 'supermarket'): return 'shop'
    if t.get('office') or b in ('office', 'government', 'commercial'): return 'office'
    if b in ('industrial', 'warehouse', 'hangar') or t.get('man_made') == 'works': return 'works'
    return None


def shapes(folder):
    """Every outline of the map with the number of its building."""
    for f in sorted(Path(folder, 'cells').glob('*_*.json')):
        if f.name.count('.') > 1: continue
        raw = b''.join(base64.b64decode(s) for s in json.loads(f.read_text())); n = int.from_bytes(raw[4:8], 'little'); head = json.loads(raw[8:8 + n])
        def get(k): kind, off, size = head['sections'][k]; return np.frombuffer(raw, kind, size, 8 + n + off)
        at, xy, rings, plot = get('ring.at'), get('ring.xy').reshape(-1, 2), get('rings'), get('plot')
        for i in range(head['own']):
            ring = xy[at[rings[i]]:at[rings[i] + 1]]
            if plot[i] and len(ring) > 2: yield int(plot[i]), Polygon(ring)


def main():
    osm, cadastre, folder = pickle.load(open(sys.argv[1], 'rb')), pickle.load(open(sys.argv[2], 'rb')), sys.argv[3]
    out = sys.argv[4] if len(sys.argv) > 4 else str(Path(folder, 'uses.json'))
    refs, parts = [], []
    for ref, b in cadastre.items():
        for _, rings in b['parts']:
            if len(rings[0]) > 2: refs.append(ref); parts.append(Polygon(rings[0]))
    tree = STRtree(parts); print(len(parts), 'pieces of', len(cadastre), 'buildings in the Cadastre')
    grounds, kinds, houses = [], [], []
    for _, _, tags, polys in osm['areas']:
        p = purpose(tags)
        if not p: continue
        for outer, _ in polys:
            if len(outer) > 3: grounds.append(Polygon([city.project(la, lo) for lo, la in outer]).buffer(0)); kinds.append(p); houses.append('building' in tags)
    marks = [(Point(city.project(q[2], q[1])), p) for q in osm['nodes'] if (p := purpose(q[3]))]
    land, points = STRtree(grounds), STRtree([m[0] for m in marks]); print(len(grounds), 'grounds and', len(marks), 'points with a purpose in OpenStreetMap')
    plots, place = defaultdict(list), {}
    for k, g in shapes(folder): plots[k].append(g)
    def of(g, spot):
        """The purpose of one outline, and what the Cadastre calls it. spot: what a point somewhere in the building says."""
        c = (g if g.is_valid else g.buffer(0)).representative_point(); hit = [refs[i] for i in tree.query(c, 'intersects')]; b = cadastre[hit[0]] if hit else None; use, units = (b['use'], b['units']) if b else ('', 0)
        inside = sorted((grounds[i].area, kinds[i], houses[i]) for i in land.query(c, 'intersects')); said = next((p for _, p, house in inside if house), None) or (inside[0][1] if inside else None); p = CADASTRE.get(use)
        if use == 'residential': return next((p for _, p, h in inside if h and p in ('hotel', 'health', 'school', 'office')), None) or ('hotel' if spot == 'hotel' and units <= FEW else None), use
        if p: return said if said in ('health', 'hotel', 'school') else spot or (said if p == 'public' and said in ('public', 'office') else p), use
        return said, use
    answer, why = {}, Counter()
    for k, L in plots.items():   # the parts of a building vote by their size: a hospital may have a faculty in its middle
        near = Counter(marks[i][1] for q in L for i in points.query(q, 'intersects')); spot = next((p for p in ('health', 'hotel', 'school') if near[p]), None); votes = Counter()
        for g in L: votes[of(g, spot)] += g.area
        (p, use), _ = votes.most_common(1)[0]; why[use or 'not in the Cadastre', p or 'home'] += 1
        if p: answer[k] = p
    said = {'plots': len(plots)}
    for p in sorted(set(answer.values())):
        last, steps = 0, []
        for k in sorted(k for k, q in answer.items() if q == p): steps.append(np.base_repr(k - last, 36).lower()); last = k
        said[p] = '.'.join(steps)
    Path(out).write_text(json.dumps(said, separators=(',', ':')) + '\n'); print(Path(out).stat().st_size, 'bytes'); print(Counter(answer.values()), 'homes', len(plots) - len(answer))
    for (use, p), n in sorted(why.items()): print(f'{use:22} -> {p:8} {n}')


main()
