# khung ĐẦU và CUỐI của từng cảnh trong phim, soi mắt
import cv2,numpy as np,tl,sys
c=cv2.VideoCapture(sys.argv[1]); R=[]
sc=[s for s in tl.SH if s[2] not in("k1","k2","fb","g1")]
for a,b,n in sc:
    row=[]
    for k in(0,1,3,6,-7,-4,-2,-1):
        f=round(a*30)+k if k>=0 else round(b*30)+k; c.set(cv2.CAP_PROP_POS_FRAMES,f); ok,im=c.read(); D=n in("d2","f1","f2","f4","f5"); G=n in("h1","h3"); x=600 if D else 760 if G else 300; q=im[138:640,x:x+760]; q=cv2.resize(q,(236,156)); cv2.putText(q,f"{n} {f/30:.2f}",(4,14),0,.45,(0,0,255),1); row.append(q)
    R.append(np.hstack(row))
h=(len(R)+1)//2; cv2.imwrite("cs.jpg",np.vstack(R))
