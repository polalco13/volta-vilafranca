# csearch.py "query" ... : Commons files that match, with size, date, author, licence
import json,sys,urllib.request,urllib.parse,time,re
UA={'User-Agent':'volta-survey/0.1 (architectural reference; https://github.com/jcllobet/volta)'}
def api(**k):
    k.update(format='json',action='query')
    for i in range(4):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(k),headers=UA),timeout=60).read())
        except Exception as e: time.sleep(8*(i+1))
    return {}
seen=set()
for q in sys.argv[1:]:
    k=dict(generator='categorymembers',gcmtitle=q,gcmtype='file',gcmlimit=100) if q.startswith('Category:') else dict(generator='search',gsrsearch=q,gsrnamespace=6,gsrlimit=40)
    r=api(prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=1920,**k); P=(r.get('query') or {}).get('pages',{})
    print('##',q,len(P))
    for p in P.values():
        t=p['title'][5:]
        if t in seen or not p.get('imageinfo'): continue
        seen.add(t); i=p['imageinfo'][0]; m=i['extmetadata']; g=lambda n: re.sub('<[^>]+>','',m.get(n,{}).get('value','')).strip()[:40]
        print(f"{t[:110]} | {i['width']}x{i['height']} | {g('DateTimeOriginal')[:10]} | {g('Artist')[:24]} | {g('LicenseShortName')}")
