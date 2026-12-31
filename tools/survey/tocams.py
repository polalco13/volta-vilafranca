# tocams.py out.json name=cam.json[:maxheight] ... : solved photo cameras -> cameras of the game (height above its own street)
import json,sys,math; import frame, os; os.chdir(frame.WORK)
L=[]
for a in sys.argv[2:]:
    n,f=a.split('='); f,_,mx=f.partition(':'); c=json.load(open(f)); k=min(1,float(mx or 1600)/c['h']); side=1 if math.cos(math.radians(c['yaw']-47.17))>0 else -1
    road=(0.0185*c['s']+22.38 if c['t']>20 else 0.0141*c['s']+22.828 if c['t']<-20 else .0145*c['s']+22.876)-.12
    L.append(dict(name=n,s=c['s'],t=c['t'],y=c['y']-road,yaw=c['yaw'],pitch=c['pitch'],roll=c['roll'],fov=c['fov'],w=round(c['w']*k),h=round(c['h']*k)))
json.dump(L,open(sys.argv[1],'w'),indent=1); print(L)
