# roof.py E0 s0 s1 t0 t1 step : LiDAR heights above a pavement level on a grid; columns run from the left as seen from the even side
import numpy as np,sys; from frame import WORK
L=np.load(WORK+'survey/lidar.npy'); s,t,z,c=L[:,0]-.45,L[:,1]-.3,L[:,2],L[:,3]; E,s0,s1,t0,t1,st=map(float,sys.argv[1:7]); flip=len(sys.argv)>7
S=np.arange(s0,s1,st); print('   t/s ',' '.join(f'{v:5.1f}' for v in (S if flip else S[::-1])))
for a in np.arange(t0,t1,st):
    r=[]
    for b in S:
        m=(s>b)&(s<b+st)&(t>a)&(t<a+st)&(c!=5)&(c!=4)&(c!=3); r.append(f'{np.percentile(z[m]-E,80):5.1f}' if m.sum()>3 else '    .')
    print(f'{a:6.1f}',' '.join(r if flip else r[::-1]))
