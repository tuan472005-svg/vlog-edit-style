import cv2,numpy as np
c=cv2.VideoCapture("v1.mp4");c.set(cv2.CAP_PROP_POS_MSEC,14070);ok,p=c.read();cv2.imwrite("p14.png",p)
H,W=p.shape[:2]; f=p.astype(np.float32)
# mẫu tường sạch (tránh khung, dây, bóng)
m=np.zeros((H,W),bool); m[230:520,470:800]=1; m[60:150,250:420]=1; m[400:520,840:1000]=1; m[230:360,470:800]=1
y,x=np.nonzero(m); s=np.random.default_rng(0).choice(len(y),20000); y,x=y[s],x[s]
B=lambda x,y:np.stack([np.ones_like(x),x,y,x*y],-1)
co,*_=np.linalg.lstsq(B(x/W,y/H).astype(np.float64),f[y,x],rcond=None)
OW,OH=1920,1080; X,Y=np.meshgrid(np.linspace(0,1,OW),np.linspace(0,1,OH))
c0=np.median(f[250:480,520:780].reshape(-1,3),0); print("màu tường đo được (BGR)",c0)
L=1.045-.17*((X-.62)**2*1.1+(Y-.35)**2*.9)[...,None]   # đèn hắt nhẹ từ phải trên, màu giữ đúng tường thật
w=c0*L
g=np.random.default_rng(1).normal(0,1,(OH,OW,1)); g=cv2.GaussianBlur(g,(0,0),1.1)[...,None]*3.2; w=w+g
w=w[:,::-1].copy()
def cert(q,ow,oh):
    q=np.float32(q); k=3; M=cv2.getPerspectiveTransform(q,np.float32([[0,0],[ow*k,0],[ow*k,oh*k],[0,oh*k]]))
    r=cv2.warpPerspective(p,M,(ow*k,oh*k),flags=cv2.INTER_CUBIC); return cv2.resize(r,(ow,oh),interpolation=cv2.INTER_AREA)[:,::-1]
A=cert([[576,50],[784,41],[790,198],[583,208]],330,250); C=cert([[819,219],[1034,229],[1025,378],[813,369]],330,250)
cv2.imwrite("certs.png",np.hstack([A,C]))
def put(im,cx,cy):
    h,wd=im.shape[:2]; x0,y0=cx-wd//2,cy-h//2
    sh=np.zeros((OH,OW),np.float32); sh[y0+8:y0+h+16,x0+4:x0+wd+12]=1; sh=cv2.GaussianBlur(sh,(0,0),12)[...,None]*.33
    w[:]=w*(1-sh); w[y0:y0+h,x0:x0+wd]=im
put(A,1690,320); put(C,1690,620)
cv2.imwrite("plate.png",np.clip(w,0,255).astype(np.uint8))
