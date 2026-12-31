# ghép hình cuối: comp.py f0 f1 out.mp4   |  comp.py still f1,f2,… 
import sys,json,cv2,numpy as np,subprocess,os,functools
import tl
from seg import SEG
cv2.setNumThreads(1); W,H,FPS=1920,1080,30; T0,B0=138,942; CH=tl.CH; NF=round(tl.END*FPS)
PL=cv2.imread("plate.png").astype(np.float32); K={1:2.0,2:1.7,3:2.2}
SC={x[0]:x for x in SEG}; ease=lambda x:1-(1-min(1,max(0,x)))**3
@functools.lru_cache(4)
def seg(n): d=np.load(f"sg/{n}.npz"); return {k:d[k] for k in("src","fgr","a","box")}
def find(v,t):
    c=[(abs(min(0,t-s[2]))+max(0,t-(s[3]-1/30)),i,s) for i,s in enumerate(SEG) if s[1]==v]; e,_,s=min(c); n=s[0]; i=int(np.clip(round((t-s[2])*30),0,len(seg(n)["a"])-1)); return n,i
@functools.lru_cache(6)
def upj(n,i): return cv2.imread(f"up/{n}/{i:04d}.jpg")
LAY={}
def layer(i):
    if i not in LAY:
        m=cv2.imread(f"ly/{i}.png",-1); a=m[...,3]; ys,xs=np.where(a>0)
        if len(ys)==0: LAY[i]=None
        else: y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; LAY[i]=(m[y0:y1,x0:x1,:3].astype(np.float32),a[y0:y1,x0:x1].astype(np.float32)/255,x0,y0)
    return LAY[i]
def over(f,rgb,a,x,y):   # dán lớp, cắt mép
    h,w=a.shape; X0,Y0=max(0,x),max(0,y); X1,Y1=min(W,x+w),min(H,y+h)
    if X1<=X0 or Y1<=Y0: return
    q=a[Y0-y:Y1-y,X0-x:X1-x,None]; r=f[Y0:Y1,X0:X1]; r+= (rgb[Y0-y:Y1-y,X0-x:X1-x]-r)*q
def text(f,e,t):
    k=e["k"]; d=(t-e["t0"])*FPS
    if k=="line":
        n=int(e["s"]*ease(d/10)); o=min(1,max(0,(e["t1"]-t)*FPS/4)); 
        if n>2: s=f.copy(); cv2.line(s,(e["x"],e["y"]),(e["x"]+n,e["y"]),(23,26,30),2,cv2.LINE_AA); cv2.circle(s,(e["x"]+n,e["y"]),6,(23,26,30),-1,cv2.LINE_AA); f[:]=f*(1-o)+s*o
        return
    L=layer(e["i"]); 
    if L is None: return
    rgb,a,x,y=L; o=1.0; s=1.0; dy=0
    if k=="hit": o=ease((d+1)/4); s=1+.10*(1-ease(d/9))
    elif k=="up": o=ease((d+1)/9); dy=22*(1-ease(d/12))
    elif k=="item": o=ease((d+1)/5); dy=14*(1-ease(d/8))
    if k=="item" and e["i"][0]=="w":
        o*=1-.72*ease((t-tl.at(2,13.45))*FPS/10); o*=1-ease((t-e["t1"])*FPS/3+1) if t>e["t1"]-.1 else 1
    if e["i"][0]=="l" and t>tl.at(3,5.46)+int(e["i"][1])*.15: o*=.55+.45*(1-ease((t-tl.at(3,5.46)-int(e["i"][1])*.15)*FPS/8))
    if k=="strike": n=max(1,int(a.shape[1]*ease(d/6))); a=a.copy(); a[:,n:]=0
    if k=="hit" and d>9: s=1+.012*min(1,(d-9)/60)
    if abs(s-1)>1e-3 or dy:
        h,w=a.shape; p=int(max(h,w)*.07)+30; M=np.float32([[s,0,p+w/2-s*w/2],[0,s,p+h/2-s*h/2+dy]]); a=cv2.warpAffine(a,M,(w+2*p,h+2*p),flags=cv2.INTER_LINEAR); rgb=cv2.warpAffine(rgb,M,(w+2*p,h+2*p),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); x-=p; y-=p
    over(f,rgb,a*o,x,y)
def scene(t):
    if t>=tl.WIPE: return "z"
    return next(s[2] for s in reversed(tl.SH) if s[0]<=t+1e-6)
def person(t,sc):
    v=[x for x in tl.V if x[0]<=t+1e-6 and t<x[1]-1e-6]
    if not v or t>=tl.WIPE: return None
    a,b,vd,s0,k,z0,z1,L,_=v[0]; n,i=find(vd,tl.src(v[0],t)); z=z0+(z1-z0)*(t-a)/(b-a); d=seg(n); x0,y0=d["box"][:2]
    s={"A":1.9,"G":1.9,"B":1.55,"C":2.1,"D":1.92}[k]; T={"A":77,"G":70,"B":138,"C":160,"D":190}[k]
    cx=960 if k=="D" else L+s*(560 if k=="G" else {1:445,2:540,3:400}[vd])
    if t<.3: z*=1+.05*(1-ease(t*FPS/8))
    if sc=="b1": q=(t-tl.at(2,5.84))*FPS; z*=1+(.04*(1-ease(q/9)) if q>=0 else 0)
    S=s*z; ox=cx+(L-cx)*z; oy=B0+(T-B0)*z
    return n,i,S,ox+x0*S,oy+y0*S,k,vd
Lp=cv2.imread("L.png").astype(np.float32); RV=os.environ.get("RV","den")
if RV=="vm": Rp=cv2.copyMakeBorder(cv2.imread("Rr.png").astype(np.float32),0,0,220,0,cv2.BORDER_REFLECT)
else: Rp=cv2.imread("R2.png").astype(np.float32)
SP0,SP1=CH("d2"),CH("f1")
def lit(t):   # độ sáng hai bên
    st=[(CH("d2"),1,.33),(CH("d3"),.33,1),(CH("f1"),1,1),(CH("f2"),1,.33),(CH("f3"),.33,1),(CH("f5"),.33,.33)]; p=(1,1)
    for i,(a,l,r) in enumerate(st):
        if t>=a: q=ease((t-a)*FPS/8) if a not in(CH("d2"),CH("f1")) else 1; p0=p; p=(p0[0]+(l-p0[0])*q,p0[1]+(r-p0[1])*q)
    return p
def panels(f,t,sc):
    l,r=lit(t); st=SP0 if sc=="d2" else SP1; g=(t-st)/12; e=1+.05*(1-ease((t-st)*FPS/9))
    zl=(1+.05*g)*e; zr=(1+.05*g)*e
    s=1190/1536*zl; cxl=480; cyl=402; X0=(-215+595)-0; M=np.float32([[s,0,cxl-(cxl+215)/ (1190/1536)*s],[0,s,cyl-(cyl+330-180*1190/768)/(1190/1536)*s]])
    f[T0:B0,:960]=cv2.warpAffine(Lp,M,(960,804),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)*l
    s0=2.75/3; s=s0*zr; cx,cy=590,402; u=(cx-75)/s0+220; w=(cy+96*2.75)/s0
    if RV!="vm": s0=.98; s=s0*zr; u,w=812,497
    M=np.float32([[s,0,cx-u*s],[0,s,cy-w*s]])
    f[T0:B0,960:]=cv2.warpAffine(Rp,M,(960,804),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)*r
    f[T0:T0+90]*=np.linspace(.42,1,90,dtype=np.float32)[:,None,None]
    f[T0:B0,957:963]=255
    L=layer("cap"); over(f,L[0],L[1]*.85,L[2],L[3])
def altar(f,t):   # ảnh ban thờ toàn khung, đẩy chậm vào
    s=1.29+.055*(t-CH("fb"))/2.2; M=np.float32([[s,0,960-797*s],[0,s,402-474*s]]); f[T0:B0]=cv2.warpAffine(cv2.imread("R2.png").astype(np.float32) if 0 else RA,M,(W,B0-T0),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
    f[T0:T0+90]*=np.linspace(.42,1,90,dtype=np.float32)[:,None,None]; L=layer("capR"); over(f,L[0],L[1]*.9,L[2],L[3])
RA=cv2.imread("R2.png").astype(np.float32)
def frame(n):
    t=n/FPS+1e-4; sc=scene(t); f=PL.copy(); sp=sc in("d2","f1","f2","f4","f5")
    if sp: panels(f,t,sc)
    if sc=="fb": altar(f,t)
    fronts=[]
    for e in tl.T:
        if e["t0"]<=t<e["t1"]: 
            text(f,e,t)
    P=person(t,sc)
    if P:
        nm,i,S,ox,oy,k,vd=P; d=seg(nm); q=S/K[vd]; Y=slice(T0,B0); mk=lambda s:np.float32([[s,0,ox],[0,s,oy-T0]])
        a=cv2.warpAffine(d["a"][i].astype(np.float32)/255,mk(S),(W,B0-T0),flags=cv2.INTER_CUBIC); a=np.clip((a-.05)/.87,0,1)
        ys=np.where(a.max(0)>0)[0]
        if len(ys):
            x0,x1=max(0,ys[0]-140),min(W,ys[-1]+190); a=a[:,x0:x1]; mm=lambda s:np.float32([[s,0,ox-x0],[0,s,oy-T0]]); sz=(x1-x0,B0-T0)
            c=cv2.warpAffine(upj(nm,i).astype(np.float32),mm(q),sz,flags=cv2.INTER_AREA if q<.95 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
            r=cv2.warpAffine((d["fgr"][i].astype(np.float32)-d["src"][i].astype(np.float32))[...,::-1],mm(S),sz,flags=cv2.INTER_LINEAR)
            c=np.clip(c+r*np.clip((1-a)*4,0,1)[...,None],0,255); R=f[Y,x0:x1]
            sm=cv2.resize(a,(sz[0]//8,sz[1]//8),interpolation=cv2.INTER_AREA)
            if sp: sh=cv2.resize(cv2.GaussianBlur(sm,(0,0),2.8),sz)*.36
            else: M=np.float32([[1,0,34/8],[0,1,26/8]]); sh=cv2.resize(cv2.GaussianBlur(cv2.warpAffine(sm,M,(sm.shape[1],sm.shape[0]),borderMode=cv2.BORDER_REPLICATE),(0,0),4.2),sz)*.20
            R*=(1-sh)[...,None]; R+=(c-R)*a[...,None]
    if sc=="f5" and 0: pass
    f[:T0]=0; f[B0:]=0
    ci=max(i for i,(a,_) in enumerate(tl.CHAP) if a<=t+1e-3); L=layer(f"ch{ci}")
    if L: over(f,L[0],L[1],L[2],L[3])
    for i,s in enumerate(tl.SUB):
        if s[0]<=t<s[1]: L=layer(f"su{i}"); over(f,L[0],L[1],L[2],L[3])
    if t>tl.END-.35: f*=max(0,(tl.END-t)/.35)
    return np.clip(f+.5,0,255).astype(np.uint8)
if __name__=="__main__":
    if sys.argv[1]=="still":
        for x in sys.argv[2].split(","): cv2.imwrite(f"st/{float(x):05.1f}.jpg",frame(round(float(x)*FPS)),[1,92])
    else:
        a,b=int(sys.argv[1]),min(NF,int(sys.argv[2])); p=subprocess.Popen(["ffmpeg","-nostdin","-y","-v","error","-f","rawvideo","-pix_fmt","bgr24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-vf","scale=out_color_matrix=bt709:out_range=tv,format=yuv420p","-c:v","libx264","-crf","15","-preset","medium","-g","60","-threads","1","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709",sys.argv[3]],stdin=subprocess.PIPE)
        for n in range(a,b): p.stdin.write(frame(n).tobytes())
        p.stdin.close(); p.wait(); print(sys.argv[3],b-a)
