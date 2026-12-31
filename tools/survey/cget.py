# cget.py dir "File title" ... : fetches Commons files 1920 px wide into ref/<dir>/ and records author, date and licence in survey/photos.json
import json,sys,os,fcntl,urllib.request,urllib.parse,time,re
from frame import WORK; os.chdir(WORK)
UA={'User-Agent':'volta-survey/0.1 (architectural reference; https://github.com/jcllobet/volta)'}
d='ref/'+sys.argv[1]; os.makedirs(d,exist_ok=True); db={}
def get(u):
    for i in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90).read()
        except Exception as e: time.sleep(6*(i+1))
T=sys.argv[2:]
for a in range(0,len(T),20):
    r=json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(format='json',action='query',prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=1920,titles='|'.join('File:'+t for t in T[a:a+20])))))
    for p in r['query']['pages'].values():
        if not p.get('imageinfo'): print('none',p['title']); continue
        i=p['imageinfo'][0]; m=i['extmetadata']; g=lambda n: re.sub('<[^>]+>','',m.get(n,{}).get('value','')).strip(); f=d+'/'+re.sub(r'[^\w.\-À-ÿ]+','_',p['title'][5:])
        if not os.path.exists(f): b=get(i.get('thumburl') or i['url']); open(f,'wb').write(b) if b else print('failed',f); time.sleep(1.2)
        db[f]=dict(title=p['title'],page=i['descriptionurl'],date=g('DateTimeOriginal'),artist=g('Artist')[:80],licence=g('LicenseShortName'),lat=None,lon=None,w=i['width'],h=i['height'])
with open('survey/photos.lock','w') as l:
    fcntl.flock(l,fcntl.LOCK_EX); whole=json.load(open('survey/photos.json')); whole.update(db); json.dump(whole,open('survey/photos.tmp','w'),ensure_ascii=False,indent=1); os.replace('survey/photos.tmp','survey/photos.json')
print(len(os.listdir(d)),'files in',d)
