# at.py s t h out.jpg [maxdist] [mindist] [n]: street photographs (Mapillary) whose solved camera sees a thing h metres high at s, t, nearest first, each cut to it
import json,math,numpy as np,sys,os,datetime,cv2
import frame
W=frame.WORK; os.chdir(W); F=frame.F; U,R_=[np.array(F[k]) for k in 'ur']; L=[]
S,T,Hh=map(float,sys.argv[1:4]); out=sys.argv[4]; far=float(sys.argv[5]) if len(sys.argv)>5 else 40; near=float(sys.argv[6]) if len(sys.argv)>6 else 2; N=int(sys.argv[7]) if len(sys.argv)>7 else 12
for k,m in json.load(open(W+'survey/mly.json')).items():
    if 'computed_rotation' not in m or not os.path.exists(f'{W}ref/mly/{k}.jpg'): continue
    g=(m.get('computed_geometry') or m['geometry'])['coordinates']; s,t=frame.st((g[0]-2.17)*83641,-(g[1]-41.387)*111061); w,h=m['width'],m['height']; M=max(w,h); f,k1,k2=(m['camera_parameters']+[0,0])[:3]
    a=np.array(m['computed_rotation'],float); th=np.linalg.norm(a) or 1e-9; q=a/th; K=np.array([[0,-q[2],q[1]],[q[2],0,-q[0]],[-q[1],q[0],0]]); R=np.eye(3)+math.sin(th)*K+(1-math.cos(th))*K@K
    d=(S-s)*U+(T-t)*R_; P=[]
    for y in (0,Hh):
        c=R@np.array([d[0],-d[1],y-1.9])
        if c[2]<.8: break
        x,yy=c[0]/c[2],c[1]/c[2]; r2=x*x+yy*yy; e=1+k1*r2+k2*r2*r2; P.append((f*M*x*e/w+.5,f*M*yy*e/h+.5))
    dist=math.hypot(S-s,T-t)
    if len(P)<2 or not(0<P[0][0]<1) or not near<dist<far: continue
    L.append((dist,k,datetime.datetime.fromtimestamp(m.get('captured_at',0)/1000).strftime('%Y-%m-%d'),s,t,[v for p in P for v in p]))
L.sort(); print(len(L),'photographs'); cells=[]
step=max(1,len(L)//N) if len(L)>N else 1
for q in L[::step][:N]:
    print(q[1],q[2],f'{q[0]:5.1f} m from {q[3]:.1f} {q[4]:.1f} at {q[5][0]:.2f} {q[5][1]:.2f}'); im=cv2.imread(f'{W}ref/mly/{q[1]}.jpg'); H,V=im.shape[:2]; x=q[5][0]*V; y0,y1=q[5][3]*H,q[5][1]*H; hh=max(90,(y1-y0)); cy=(y0+y1)/2; a,b=int(max(0,x-hh*1.1)),int(min(V,x+hh*1.1)); c,dn=int(max(0,cy-hh*.95)),int(min(H,cy+hh*.95)); cr=im[c:dn,a:b]
    if cr.size==0: continue
    z=min(620/cr.shape[1],500/cr.shape[0]); cr=cv2.resize(cr,None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC); C=np.full((520,630,3),30,np.uint8); C[:cr.shape[0],:cr.shape[1]]=cr; cv2.putText(C,f'{q[1]} {q[2]} {q[0]:.0f}m from {q[3]:.0f}/{q[4]:.0f}',(4,514),0,.45,(255,255,255),1); cells.append(C)
while len(cells)%3: cells.append(np.full((520,630,3),30,np.uint8))
if cells: cv2.imwrite(out,np.vstack([np.hstack(cells[i:i+3]) for i in range(0,len(cells),3)])); print(out)
