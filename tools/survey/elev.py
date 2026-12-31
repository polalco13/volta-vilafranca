# elev.py house cam photo y0 y1 out(m before the wall) R x0 x1 file : piece of a front seen square on, rulers in metres from its left corner and above its pavement
# house: a key of docs/passeig/plots.json. The camera comes from solve() in cam.py; docs/PASSEIG.md shows how.
import re; from cam import *; from frame import ROOT; os.chdir(W)
def rulers(o,x0,y1,R):
    h,w=o.shape[:2]; m=46; S=np.full((h+m,w+m,3),255,np.uint8); S[m:,m:]=o
    for k in range(math.ceil(x0*10),int((x0+w/R)*10)+1):
        x=m+int(round((k/10-x0)*R)); q=22 if k%5==0 else 9; cv2.line(S,(x,m-q),(x,m),(0,0,0),1)
        if k%5==0: cv2.putText(S,f'{k/10:g}',(x-12,m-26),0,.45,(0,0,200),1,cv2.LINE_AA)
    for k in range(math.ceil((y1-h/R)*10),int(y1*10)+1):
        y=m+int(round((y1-k/10)*R)); q=22 if k%5==0 else 9; cv2.line(S,(m-q,y),(m,y),(0,0,0),1)
        if k%5==0: cv2.putText(S,f'{k/10:g}',(0,y+4),0,.42,(0,0,200),1,cv2.LINE_AA)
    return S
house, cam, photo = sys.argv[1:4]; y0, y1, out, R, x0, x1 = map(float, sys.argv[4:10]); P = json.load(open(os.path.join(ROOT, 'docs/passeig/plots.json')))[house]; (a, b), E0 = P['front'], P['pavement_E0']; even = int(re.match(r'\d+', house)[0]) % 2 == 0
s0, s1, T = (b - x1, b - x0, 30.06 - out) if even else (a + x0, a + x1, -31.62 + out)
o = rectify(json.load(open(cam)), cv2.imread(photo), 1 if even else -1, s0, s1, y0, y1, T, int(R), E0=E0); cv2.imwrite(sys.argv[10], rulers(o, x0, y1, int(R))); print(sys.argv[10], o.shape)
