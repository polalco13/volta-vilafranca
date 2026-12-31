import cv2,sys,glob,os,numpy as np,json
from frame import WORK; os.chdir(WORK)
# sheet.py out.jpg cols cellw cellh files...
out,cols,cw,ch=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); fs=sys.argv[5:]
db=json.load(open('survey/photos.json')) if os.path.exists('survey/photos.json') else {}
rows=(len(fs)+cols-1)//cols; S=np.full((rows*(ch+22),cols*cw,3),30,np.uint8)
for i,f in enumerate(fs):
    im=cv2.imread(f)
    if im is None: continue
    s=min(cw/im.shape[1],ch/im.shape[0]); im=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); y,x=(i//cols)*(ch+22),(i%cols)*cw
    S[y:y+im.shape[0],x:x+im.shape[1]]=im; cv2.putText(S,f"{i} {os.path.basename(f)[:44]} {db.get(f,{}).get('date','')[:10]}",(x+4,y+ch+15),cv2.FONT_HERSHEY_SIMPLEX,.42,(255,255,255),1,cv2.LINE_AA)
cv2.imwrite(out,S,[cv2.IMWRITE_JPEG_QUALITY,88]); print(out,S.shape)
