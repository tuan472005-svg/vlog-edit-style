import cv2,numpy as np,tl,sys
c=cv2.VideoCapture(sys.argv[1]); out=[]; n=0; want=set(range(0,int(tl.WIPE*30),10))
while True:
    ok,im=c.read()
    if not ok or n>tl.WIPE*30: break
    if n in want:
        sc=next((s[2] for s in reversed(tl.SH) if s[0]<=n/30+1e-6)); D=sc in("d2","f1","f2","f4","f5"); G=sc in("h1","h3")
        if sc not in("k1","k2","fb","g1"):
            x=600 if D else 760 if G else 300; q=cv2.resize(im[138:640,x:x+760],(196,130),interpolation=cv2.INTER_AREA); cv2.putText(q,f"{sc} {n/30:.1f}",(4,13),0,.42,(0,0,255),1); out.append(q)
    n+=1
while len(out)%14: out.append(np.zeros((130,196,3),np.uint8))
cv2.imwrite("mid.jpg",np.vstack([np.hstack(out[i:i+14]) for i in range(0,len(out),14)]),[1,90]); print(len(out))
