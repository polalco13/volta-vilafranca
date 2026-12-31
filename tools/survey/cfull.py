"""cfull.py folder ... : fetches the originals of the Commons photographs in ref/<folder>/ into ref/full/<folder>/ under the same names; what is there already is kept."""
import json, os, sys, time, urllib.parse, urllib.request
from frame import WORK
os.chdir(WORK)
UA = {'User-Agent': 'volta-survey/0.1 (architectural reference; https://github.com/jcllobet/volta)'}
db = json.load(open('survey/photos.json'))


def get(u):
    for i in range(6):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=180).read()
        except Exception as e:
            print('again', e, flush=True)
            time.sleep(8 * (i + 1))


for d in sys.argv[1:]:
    files = [(f, v) for f, v in db.items() if f.startswith(f'ref/{d}/')]
    for a in range(0, len(files), 30):
        part = files[a:a + 30]
        q = dict(format='json', action='query', prop='imageinfo', iiprop='url|size', titles='|'.join(v['title'] for _, v in part))
        r = json.loads(get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(q)))
        url = {p['title']: p['imageinfo'][0]['url'] for p in r['query']['pages'].values() if p.get('imageinfo')}
        for f, v in part:
            out = f.replace('ref/', 'ref/full/', 1)
            if os.path.exists(out) or v['title'] not in url:
                continue
            os.makedirs(os.path.dirname(out), exist_ok=True)
            b = get(url[v['title']])
            if b:
                open(out + '.part', 'wb').write(b)
                os.replace(out + '.part', out)
            time.sleep(1)
    print(d, len(os.listdir(f'ref/full/{d}')) if os.path.isdir(f'ref/full/{d}') else 0, 'of', len(files), flush=True)
