# match.py cam.json photo render out : photo | render | half and half overlay, all at the photo's size
import cv2,sys,json,numpy as np
import os as os; from frame import WORK; os.chdir(WORK)
c=json.load(open(sys.argv[1])); P=cv2.imread(sys.argv[2]); R=cv2.imread(sys.argv[3]); h=int(sys.argv[5]) if len(sys.argv)>5 else 1400
P=cv2.resize(P,(int(P.shape[1]*h/P.shape[0]),h),interpolation=cv2.INTER_AREA); R=cv2.resize(R,(P.shape[1],h),interpolation=cv2.INTER_AREA)
E=cv2.Canny(cv2.GaussianBlur(cv2.cvtColor(R,cv2.COLOR_BGR2GRAY),(0,0),1.2),50,110); O=cv2.addWeighted(P,.62,R,.38,0); O[E>0]=(60,60,255)
cv2.imwrite(sys.argv[4],np.hstack([P,R,O]),[cv2.IMWRITE_JPEG_QUALITY,90]); print(P.shape)
