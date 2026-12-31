# Fetches an orthophoto from the ICGC WMS and turns it into the street frame: ortho.py layer out.jpg s0 s1 t0 t1 pixels_per_metre
import sys,json,urllib.request,urllib.parse,numpy as np,cv2; import frame, os; os.chdir(frame.WORK)
from pyproj import Transformer
T=Transformer.from_crs('EPSG:4326','EPSG:25831',always_xy=True)
layer,out,s0,s1,t0,t1,R=sys.argv[1],sys.argv[2],*map(float,sys.argv[3:8])
utm=lambda s,t:T.transform(*frame.latlon(*frame.world(s,t))[::-1])
c=[utm(s,t) for s in(s0,s1) for t in(t0,t1)]; x0,x1=min(p[0] for p in c)-2,max(p[0] for p in c)+2; y0,y1=min(p[1] for p in c)-2,max(p[1] for p in c)+2
k=float(sys.argv[8]) if len(sys.argv)>8 else .05; W,H=int((x1-x0)/k),int((y1-y0)/k); full=np.zeros((H,W,3),np.uint8); step=2000
for i in range(0,W,step):
    for j in range(0,H,step):
        w,h=min(step,W-i),min(step,H-j); bb=(x0+i*k,y1-(j+h)*k,x0+(i+w)*k,y1-j*k)
        u='https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms?'+urllib.parse.urlencode(dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS=layer,STYLES='',CRS='EPSG:25831',BBOX=','.join(f'{q:.3f}' for q in bb),WIDTH=w,HEIGHT=h,FORMAT='image/jpeg'))
        d=urllib.request.urlopen(u,timeout=90).read(); im=cv2.imdecode(np.frombuffer(d,np.uint8),1)
        if im is None: print(d[:400]); sys.exit(1)
        full[j:j+h,i:i+w]=im
src=np.float32([[(p[0]-x0)/k,(y1-p[1])/k] for p in(utm(s0,t0),utm(s1,t0),utm(s1,t1),utm(s0,t1))]); w,h=int((s1-s0)*R),int((t1-t0)*R); M=cv2.getPerspectiveTransform(src,np.float32([[0,0],[w,0],[w,h],[0,h]])); im=cv2.warpPerspective(full,M,(w,h),flags=cv2.INTER_CUBIC)
cv2.imwrite(out,im,[cv2.IMWRITE_JPEG_QUALITY,93]); print(out,im.shape)
