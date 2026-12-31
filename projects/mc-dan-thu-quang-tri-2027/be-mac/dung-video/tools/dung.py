# ghép hình: dung.py <đoạn...> [--xem s1,s2]  -> seg/out_<đoạn>.mp4
import sys,subprocess,cv2,numpy as np,os,time
from nen2 import LA,LB; from tl import *; from chu import Q
cv2.setNumThreads(1);W,H=1920,1080
ease=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1));lerp=lambda a,b,t:a+(b-a)*t
def tx(n):
    a=cv2.imread(f"tx/{n}.png",-1);al=a[...,3];ys,xs=np.where(al>0);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    return a[y0:y1,x0:x1,:3].astype(np.float32)/255,a[y0:y1,x0:x1,3:].astype(np.float32)/255,int(x0),int(y0)
TX={}
def draw(o,n,op,dx=0,dy=0):
    if op<=0.003:return
    if n not in TX:TX[n]=tx(n)
    c,a,x,y=TX[n];h,w=a.shape[:2];M=None
    fx,fy=x+dx,y+dy;ix,iy=int(np.floor(fx)),int(np.floor(fy))
    if fx!=ix or fy!=iy: M=np.float32([[1,0,fx-ix],[0,1,fy-iy]]);c=cv2.warpAffine(c,M,(w+1,h+1),borderMode=cv2.BORDER_REPLICATE);a=cv2.warpAffine(a,M,(w+1,h+1))[...,None]
    h,w=a.shape[:2];X0,Y0,X1,Y1=max(ix,0),max(iy,0),min(ix+w,W),min(iy+h,H);c=c[Y0-iy:Y1-iy,X0-ix:X1-ix];a=a[Y0-iy:Y1-iy,X0-ix:X1-ix]*op
    o[Y0:Y1,X0:X1]=o[Y0:Y1,X0:X1]*(1-a)+c*a
def low(a,s,f=8):  # làm mờ nhanh
    q=cv2.resize(a,(a.shape[1]//f,a.shape[0]//f),interpolation=cv2.INTER_AREA);return cv2.resize(cv2.GaussianBlur(q,(0,0),s/f),(a.shape[1],a.shape[0]),interpolation=cv2.INTER_LINEAR)
class Clip:  # đọc tuần tự theo chỉ số
    def __init__(s,p):s.c=cv2.VideoCapture(p);s.i=-1;s.n=int(s.c.get(7));s.f=None
    def at(s,k):
        k=min(max(k,0),s.n-1)
        while s.i<k:
            ok,f=s.c.read()
            if not ok:break
            s.f=f;s.i+=1
        return s.f
T0={"hook":294.30,"t1":6.40,"t2":27.20,"t3b":227.00,"end":353.20,"room":.76,"wipe":.77}
wb=np.float32([.925,.965,1.075])*1.17
def person(fg,a,s,dx,dy):
    fw=fg.shape[1];k=max(W/fw,H/fg.shape[0])*s;M=np.float32([[k,0,W/2-k*fw/2+dx],[0,k,H-k*fg.shape[0]+dy]]);fl=cv2.INTER_AREA if k<1 else cv2.INTER_LINEAR
    f=cv2.warpAffine(fg,M,(W,H),flags=cv2.INTER_LINEAR).astype(np.float32)/255;a=cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_LINEAR).astype(np.float32)/255
    return f,np.clip((a-.10)/.84,0,1)
V=np.linspace(0,1,H,dtype=np.float32)[:,None,None]
def onstage(fg,a,s,dx,dy,bg,w=wb,behind=()):
    f,a=person(fg,a,s,dx,dy);f=f*w*(1-.18*np.clip((V-.45)/.55,0,1));amb=low(bg,60);f=1-(1-np.clip(f,0,1))*(1-amb*.03)
    inner=np.clip(a-low(cv2.erode(a,np.ones((5,5))),8,4),0,1)[...,None];f=f+inner*amb*.34
    a3=a[...,None];o=bg*(1-low(a,38)[...,None]*.18)
    for q in behind: draw(o,*q)
    return o*(1-a3)+f*a3
def cam(s): return 55+(s-.92)*937
def bars(o,k):
    h=round(138*k)
    if h: o[:h]=0;o[H-h:]=0
# nền phòng tĩnh: trung vị các khung sau khi bỏ người -> mờ + tối viền
def roomplate():
    p="seg/roomplate.npy"
    if os.path.exists(p):return np.load(p)
    fc,ac=cv2.VideoCapture("seg/room_up.mp4"),cv2.VideoCapture("seg/room_a.mp4");num=den=0
    for i in range(390):
        ok,f=fc.read();ok2,a=ac.read()
        if not(ok and ok2):break
        if i%6:continue
        f=cv2.resize(f,(480,270),interpolation=cv2.INTER_AREA).astype(np.float32)/255;w=1-cv2.dilate(cv2.resize(a[...,0],(480,270)),np.ones((13,13))).astype(np.float32)/255;w=(w>.98).astype(np.float32)[...,None]+1e-6;num=num+f*w;den=den+w
    c=np.minimum(den/8,1);b=num/den;G=lambda x,s:cv2.GaussianBlur(x,(0,0),s);G3=lambda x,s:G(x,s) if x.ndim==3 and x.shape[2]==3 else G(x,s)[...,None]
    n1,d1=G3(b*c,7),G3(c,7);n2,d2=G3(b*c,38),G3(c,38);k=np.clip(d1*2.2,0,1);b=n1/(d1+1e-4)*k+n2/(d2+1e-4)*(1-k)
    b=cv2.resize(b,(W,H),interpolation=cv2.INTER_CUBIC);y,x=np.mgrid[0:H,0:W];v=1-.40*np.clip(np.hypot((x-W/2)/(W*.60),(y-H*.45)/(H*.74))-.42,0,1)**1.25;b=(b*.93*v[...,None]).astype(np.float32);np.save(p,b);return b
def turq(f):  # bìa xanh: luôn là tiền cảnh
    h=cv2.cvtColor(cv2.resize(f,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2HSV);m=((h[...,0]>84)&(h[...,0]<101)&(h[...,1]>120)&(h[...,2]>90)).astype(np.uint8)*255
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((11,11)));m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((29,29)));return cv2.GaussianBlur(cv2.resize(m,(f.shape[1],f.shape[0]),interpolation=cv2.INTER_LINEAR),(0,0),2.6)
SHX=np.clip((np.linspace(0,1,W,dtype=np.float32)-.50)/.30,0,1)[None,:,None];BOT=np.clip((np.linspace(0,1,H,dtype=np.float32)-.70)/.24,0,1)[:,None,None]
def subs(o,seg,s,al=1):
    for i,q in enumerate(Q):
        if q[0]==seg and q[1]-.05<=s<q[2]+.04: draw(o,f"s{i:02d}",al*np.clip(min((s-q[1]+.05)/.10,(q[2]+.04-s)/.08),0,1))
KH=None
def inset(o,s,g):   # ô Châu Khang; g: 0 nhỏ -> 1 lớn
    global KH
    if KH is None:KH=np.load("seg/khang.npy",mmap_mode="r")
    w=round(lerp(560,1040,g));h=round(w*583/1040);x=round(lerp(1274,(W-1040)/2,g));y=round(lerp(140,170,g));f=cv2.resize(np.asarray(KH[int(np.clip((s-24)*30+.5,0,119))]),(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    return f,x,y,w,h
def frames(seg,want=None):
    st,L=T[seg];src=[q for q in S if q[0]==seg][0];file=src[1]
    if seg=="khang": file=None;rm=Clip("seg/room_b.mp4");ra=Clip("seg/room_a.mp4");F0=rm.at(round((5.87-.76)*30)).copy();A0=ra.at(round((5.87-.76)*30))[...,0].copy()
    elif seg=="wipe": C=Clip("seg/wipe_fg.mp4");Al=Clip("seg/wipe_a.mp4");R=Clip("seg/wipe_up.mp4")
    elif seg in("r1","r2","r3"): C=Clip("seg/room_b.mp4");Al=Clip("seg/room_a.mp4")
    else: C=Clip(f"seg/{file}_fg.mp4");Al=Clip(f"seg/{file}_a.mp4")
    RP=roomplate() if seg in("r1","r2","r3","khang") else None
    for i,s in enumerate(src[2]):
        if want is not None and i not in want:continue
        g=(st+i)/30;u=i/max(L-1,1)
        if seg in("r1","r2","r3","khang"):
            if seg=="khang": f,a=F0,A0
            else: k=round((s-.76)*30);f,a=C.at(k),Al.at(k)[...,0]
            if seg=="r3" and s>14.1:
                a=np.maximum(a,turq(f))
                if s>=14.60:a=np.full_like(a,255)
            z={"r1":lerp(1.0,1.012,u),"r2":lerp(1.06,1.08,u),"khang":1.08,"r3":lerp(1.0,1.06,u)}[seg]
            sc=max(W/f.shape[1],H/f.shape[0])*z;M=np.float32([[sc,0,W/2-sc*f.shape[1]/2],[0,sc,0]]);f=cv2.warpAffine(f,M,(W,H),flags=cv2.INTER_LINEAR).astype(np.float32)/255;a=np.clip((cv2.warpAffine(a,M,(W,H)).astype(np.float32)/255-.08)/.86,0,1)[...,None]
            bz=1+(z-1)*.5;bg=cv2.warpAffine(RP,np.float32([[bz,0,W/2*(1-bz)],[0,bz,0]]),(W,H));fo=1-ease((s-14.0)/.35) if seg=="r3" else 1
            t1=t2=0
            if seg=="r3": t1=ease((s-6.3)/.35)*(1-ease((s-11.3)/.3));t2=ease((s-8.05)/.4)*(1-ease((s-11.3)/.3));bg=bg*(1-SHX*.50*t1)
            if seg=="r2": si=ease((s-4.75)/.30);bg=bg*(1-SHX*.45*si)
            o=bg.copy()
            if seg=="r3": draw(o,"g1",t1,(1-t1)*18);draw(o,"g2",t2,(1-t2)*22)
            o=o*(1-a)+f*a
            if seg=="r2" and si>0:
                q,x,y,w,h=inset(o,25.40-(5.90-s),0);y0=y+round((1-si)*16);o[y0-3:y0+h+3,x-3:x+w+3]=o[y0-3:y0+h+3,x-3:x+w+3]*(1-si)+si;o[y0:y0+h,x:x+w]=o[y0:y0+h,x:x+w]*(1-si)+q*si
            if seg=="khang":
                e=ease(i/9);ou=1;b=o*(1-SHX*.0);bl=low(o,34);k=e*ou;o=(o*(1-k)+bl*k)*(1-.55*k);q,x,y,w,h=inset(o,s,e);al=ou
                p=o.copy();p[y-3:y+h+3,x-3:x+w+3]=1;p[y:y+h,x:x+w]=q;o=o*(1-al)+p*al;draw(o,"cap",e*al,x-4,y+h+6)
            o=o*(1-BOT*.62*fo);subs(o,seg,s)
        elif seg=="wipe":
            k=round((s-.77)*30);raw=R.at(k);f=C.at(k);cov=1-ease((s-.87)/.028);al=Al.at(k)[...,0].astype(np.float32);yl=np.interp(s,[.86,.90,.967,1.03,1.10],[.08,.13,.33,.36,0])*al.shape[0];gy=np.arange(al.shape[0],dtype=np.float32)[:,None];gx=np.arange(al.shape[1],dtype=np.float32)[None];al=al*(1-(np.clip((yl-gy)/14,0,1)*np.clip((gx-al.shape[1]*np.interp(s,[.9,.967,1.03],[.52,.47,.5]))/14,0,1)));a=np.maximum(al,turq(raw));f=np.where(turq(raw)[...,None]>128,raw,f);a=(a*(1-cov)+255*cov).astype(np.uint8);f=(f*(1-cov)+raw*cov).astype(np.uint8)
            w=np.float32([1.12,1.13,1.27])*wb;kb=ease((i-10)/13);o=onstage(f,a,1.0,0,138*kb,LA(g),w=lerp(np.float32([.99,1.07,1.24]),w,ease((s-.95)/.4)));bars(o,kb);draw(o,"lab",kb)
        else:
            k=round((s-T0[file])*30) if seg!="end" else None
            if seg=="end":
                x=(s-353.2)*30;k0=int(x);fr=x-k0;LS=locals().get("LS") or [(C.at(z).copy(),Al.at(z)[...,0].copy()) for z in range(21)];f0,a0=LS[k0]
                f1,a1=LS[min(k0+1,20)];f=cv2.addWeighted(f0,1-fr,f1,fr,0);a=cv2.addWeighted(a0,1-fr,a1,fr,0)
            else: f,a=C.at(k),Al.at(k)[...,0]
            B=False;be=[];lt=0
            if seg=="hook": z=lerp(.955,1.0,u);be=[("hL",1,-10*u),("hR",1,10*u)]
            elif seg=="t1": z=lerp(.92,.94,np.clip((s-6.4)/8.6,0,1))+.075*ease((s-15.2)/1.1);lt=ease((s-7.3)/.5)*(1-ease((s-11.2)/.4))
            elif seg=="t2": B=s>=33.95;z=lerp(1.06,1.10,(s-33.95)/9.75) if B else lerp(.93,.955,(s-27.2)/6.7)
            elif seg=="t3": B=233.5<=s<236.09;z=lerp(1.05,1.075,(s-233.7)/2.4) if B else (lerp(.93,.955,(s-227)/6.4) if s<233.5 else lerp(.955,.975,(s-236)/3.1));m1=ease((s-234.12)/.3);m2=ease((s-235.36)/.3);be=[("m1",m1,-(1-m1)*18),("m2",m2,(1-m2)*18)] if B else []
            elif seg=="t4": B=True;z=lerp(1.01,1.04,u);m1=ease((s-298.92)/.3);m2=ease((s-299.32)/.35);be=[("o1",m1,-(1-m1)*16),("o2",m2,(1-m2)*16)]
            else: z=lerp(.95,.985,u);m1=ease(i/9);m2=ease((i-7)/9);be=[("e1",m1,-(1-m1)*18),("e2",m2,(1-m2)*18)]
            bg=LB(g) if B else LA(g);bz=1+max(0,z-.92)*.35
            if bz>1: bg=cv2.warpAffine(bg,np.float32([[bz,0,W/2*(1-bz)],[0,bz,H*.4*(1-bz)]]),(W,H))
            if seg=="end": bg=bg*lerp(1,.80,ease(i/16))
            o=onstage(f,a,z,0,cam(z),bg,behind=be);draw(o,"lt",lt,-(1-lt)*14) if seg=="t1" else None
            bars(o,1);draw(o,"lab",1);subs(o,seg,s)
            if seg=="end": draw(o,"cta",ease((i-12)/8));o=o*(1-ease((i-(L-7))/7))
        yield i,(np.clip(o,0,1)*255+.5).astype(np.uint8)
if __name__=="__main__":
    if sys.argv[1]=="--xem":   # --xem đoạn:khung ...
        for q in sys.argv[2:]:
            sg,k=q.split(":")
            for i,o in frames(sg,{int(k)}):cv2.imwrite(f"xem_{sg}_{k}.png",o)
        sys.exit()
    for sg in sys.argv[1:]:
        t=time.time();p=subprocess.Popen(["ffmpeg","-nostdin","-v","error","-y","-f","rawvideo","-pix_fmt","bgr24","-s","1920x1080","-r","30","-i","-","-vf","scale=out_color_matrix=bt709:out_range=tv","-c:v","libx264","-preset","veryfast","-crf","9","-pix_fmt","yuv420p","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709",f"seg/out_{sg}.mp4"],stdin=subprocess.PIPE);k=0
        for i,o in frames(sg):p.stdin.write(o.tobytes());k+=1
        p.stdin.close();p.wait();print("XONG",sg,k,round((time.time()-t)/k,2),"s/khung",flush=True)
