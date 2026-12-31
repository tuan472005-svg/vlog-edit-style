# Nền LED tự vẽ, theo chất sân khấu bế mạc (không logo, không chữ): A = LED xanh nước + mái đen vát chéo; B = xanh tím phẳng mờ (cận)
import numpy as np,cv2
W,H=1920,1080
rng=np.random.default_rng(11)
def noise(w,h,sc,seed):  # nhiễu mượt lặp theo x
    r=np.random.default_rng(seed);o=np.zeros((h,w),np.float32);a=1
    for k in range(5):
        gx,gy=max(2,int(sc[0]*2**k)),max(2,int(sc[1]*2**k));g=r.normal(0,1,(gy,gx)).astype(np.float32);g=np.concatenate([g,g[:,:3]],1)
        big=cv2.resize(g,(round(w*(gx+3)/gx),h),interpolation=cv2.INTER_CUBIC)[:,:w];o+=big*a;a*=.55
    return (o-o.mean())/o.std()
c=lambda h:np.array([int(h[i:i+2],16) for i in(4,2,0)],np.float32)/255  # BGR
hw,hh=W//2+240,H//2+60
N1=noise(hw,hh,(3,7),1);N2=noise(hw,hh,(2,5),5)
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
# mái đen vát chéo, mép sáng mảnh
edge=150+ (X/W)*330; roof=1/(1+np.exp(np.clip((Y-edge)/2.2,-60,60))); lip=np.exp(-((Y-edge-3)/3.0)**2)
truss=.028+.02*np.clip((Y-(edge-90))/90,0,1)
grid=np.ones((H,W),np.float32);grid[::4]*=.985;grid[:,::4]*=.985
vg=1-.42*np.clip(np.hypot((X-W/2)/(W*.66),(Y-H*.5)/(H*.78))-.38,0,1)
def warp(N,dx,dy): return cv2.warpAffine(N,np.float32([[1,0,-dx],[0,1,-dy]]),(W//2,H//2),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP*0,borderMode=cv2.BORDER_REFLECT)
def A(t):
    n=warp(N1,60+36*np.sin(t*.11)+t*1.2,14+6*np.sin(t*.23))*.6+warp(N2,120-t*1.6,20+8*np.cos(t*.17))*.4
    n=cv2.resize(n,(W,H),interpolation=cv2.INTER_LINEAR);v=Y/H
    k=np.clip(.46+.17*n+.20*(v-.5),0,1)[...,None]
    im=c("0a55d8")*(1-k)+c("1fa4fb")*k
    im+=(np.clip(n-1.0,0,1.5)*.13)[...,None]*c("bfeaff")
    im*=(grid*vg)[...,None]
    r=roof[...,None];im=im*(1-r)+(truss[...,None]*c("6d86b8")*1.4)*r+lip[...,None]*c("4fb9ff")*.35
    return im.astype(np.float32)
def Bg(t):
    n=cv2.resize(warp(N2,100-t*1.4,20+8*np.cos(t*.2)),(W,H));n=cv2.GaussianBlur(n,(0,0),40) if False else n
    k=np.clip(.5+.06*n+.32*(X/W-.5)-.25*(Y/H-.5),0,1)[...,None]
    im=(c("3f6fe6")*(1-k)+c("7ba4fb")*k)*(1-(1-vg)*.8)[...,None]
    return cv2.resize(cv2.GaussianBlur(cv2.resize(im,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),8),(W,H)).astype(np.float32)
if __name__=="__main__":
    import time;s=time.time();cv2.imwrite("nA.png",(A(0).clip(0,1)*255).astype(np.uint8));print(time.time()-s);cv2.imwrite("nB.png",(Bg(0).clip(0,1)*255).astype(np.uint8))
