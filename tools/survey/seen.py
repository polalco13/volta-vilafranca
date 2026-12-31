# seen.py even|odd s0 s1 [y0 y1] [out.jpg]: street photographs (Mapillary) whose solved camera sees this piece of a front, best first, with the piece's place in the picture; out.jpg shows the best twelve cut to it
import json,sys,math,datetime,os,numpy as np,cv2; import frame
W=frame.WORK; os.chdir(W); side,s0,s1=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]); r=[float(a) for a in sys.argv[4:] if a.replace('.','').replace('-','').isdigit()]; y0,y1=(r+[0,6])[:2] if len(r)>1 else (0,6); out=next((a for a in sys.argv[4:] if a.endswith('.jpg')),None)
T=30.06 if side=='even' else -31.62; F=frame.F; U,R_,O=[np.array(F[k]) for k in 'uro']; L=[]
for k,m in json.load(open(W+'survey/mly.json')).items():
    if 'computed_rotation' not in m or not os.path.exists(f'{W}ref/mly/{k}.jpg') or m.get('camera_type') not in ('perspective',None): continue
    g=(m.get('computed_geometry') or m['geometry'])['coordinates']; s,t=frame.st((g[0]-2.17)*83641,-(g[1]-41.387)*111061); w,h=m['width'],m['height']; M=max(w,h); f,k1,k2=(m['camera_parameters']+[0,0])[:3]
    a=np.array(m['computed_rotation'],float); th=np.linalg.norm(a) or 1e-9; q=a/th; K=np.array([[0,-q[2],q[1]],[q[2],0,-q[0]],[-q[1],q[0],0]]); R=np.eye(3)+math.sin(th)*K+(1-math.cos(th))*K@K; P=[]
    for S,Y in [(s0,y0),(s1,y0),(s1,y1),(s0,y1)]:
        d=(S-s)*U+(T-t)*R_; c=R@np.array([d[0],-d[1],Y-1.9]); 
        if c[2]<.5: break
        x,y=c[0]/c[2],c[1]/c[2]; r2=x*x+y*y; e=1+k1*r2+k2*r2*r2
        if r2>4: break
        P.append((f*M*x*e+w/2,f*M*y*e+h/2))
    if len(P)<4: continue
    P=np.array(P); a0,b0=np.clip(P.min(0),0,[w,h]); a1,b1=np.clip(P.max(0),0,[w,h]); full=np.prod(P.max(0)-P.min(0)); cut=max(0,a1-a0)*max(0,b1-b0)
    if cut<.15*full or cut<2500: continue
    L.append((cut,k,s,t,[a0/w,b0/h,a1/w,b1/h],datetime.datetime.fromtimestamp(m.get('captured_at',0)/1000).strftime('%Y-%m-%d'),(m.get('creator') or {}).get('username',''),w,h))
L.sort(reverse=True); print(len(L),'photographs. id date author | camera s t | box in parts of width and height | dots')
for c,k,s,t,b,d,u,w,h in L[:40]: print(k,d,u[:14],f'| {s:6.1f} {t:6.1f} |',' '.join(f'{v:.2f}' for v in b),f'| {int(c**.5)}')
if out:
    cells=[]
    for c,k,s,t,b,d,u,w,h in L[:12]:
        im=cv2.imread(f'{W}ref/mly/{k}.jpg'); V,H=im.shape[:2]; p=.12; x0,x1=max(0,b[0]-p*(b[2]-b[0])),min(1,b[2]+p*(b[2]-b[0])); z0,z1=max(0,b[1]-p*(b[3]-b[1])),min(1,b[3]+p*(b[3]-b[1])); im=im[int(z0*V):int(z1*V),int(x0*H):int(x1*H)]; q=min(640/im.shape[1],440/im.shape[0]); im=cv2.resize(im,None,fx=q,fy=q,interpolation=cv2.INTER_CUBIC if q>1 else cv2.INTER_AREA); S=np.full((464,640,3),30,np.uint8); S[:im.shape[0],:im.shape[1]]=im; cv2.putText(S,f'{k} {d}',(4,458),0,.5,(255,255,255),1,cv2.LINE_AA); cells.append(S)
    while len(cells)%3: cells.append(np.full((464,640,3),30,np.uint8))
    cv2.imwrite(out,np.vstack([np.hstack(cells[i:i+3]) for i in range(0,len(cells),3)]),[cv2.IMWRITE_JPEG_QUALITY,88]); print(out)
