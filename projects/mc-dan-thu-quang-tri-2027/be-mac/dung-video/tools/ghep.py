import numpy as np,cv2,sys
W,H=1920,1080
B=lambda a,s:cv2.GaussianBlur(a,(0,0),s);rd=lambda p,f=1:cv2.imread(p,f).astype(np.float32)/255
def up(im,H0=None):
    k=max(W/im.shape[1],H/im.shape[0]);o=cv2.resize(im,(round(im.shape[1]*k),round(im.shape[0]*k)),interpolation=cv2.INTER_LANCZOS4);return np.clip(o+(o-B(o,2.2))*.55,0,1)
def stage(n,scale,dx=0,out="",plate="plate.png",dy=0,wb=None):
    fg=up(rd(n+"_fg.png"))
    if wb is not None: fg=np.clip(fg*np.float32(wb),0,1)
    a=cv2.resize(rd(n+"_a.png",0),(fg.shape[1],fg.shape[0]),interpolation=cv2.INTER_CUBIC);a=np.clip((a-.08)/.86,0,1)
    M=np.float32([[scale,0,W/2-scale*W*.5+dx],[0,scale,H-scale*fg.shape[0]+dy]])
    fg=cv2.warpAffine(fg,M,(W,H),flags=cv2.INTER_AREA if scale<1 else cv2.INTER_CUBIC);a=cv2.warpAffine(a,M,(W,H));bg=rd(plate)
    z=max(1,scale*1.02);bg=cv2.resize(bg,None,fx=z,fy=z)[int((z-1)*H*.4):,int((z-1)*W/2):][:H,:W]
    f=fg.copy();v=np.linspace(0,1,H)[:,None,None]
    f*=(1.0-.20*np.clip((v-.45)/.55,0,1))                     # đèn chính rọi mặt, thân tối dần
    sk=f[a>.9].mean(0);amb=B(bg,60);f=f*np.float32([.93,1.0,1.055])*1.10;f=1-(1-np.clip(f,0,1))*(1-amb*.035)
    inner=a-B(cv2.erode(a,np.ones((5,5))),7);f+=np.clip(inner,0,1)[...,None]*B(bg,22)*.30   # viền sáng LED
    a3=a[...,None];sh=B(a,38)[...,None]*.20;o=bg*(1-sh)*(1-a3)+f*a3
    cv2.imwrite(out.replace("k_","m_"),(a*255).astype(np.uint8));wr=B(bg*(1-a3),10)*a3*.06;o=o+wr;cv2.imwrite(out,(np.clip(o,0,1)*255).astype(np.uint8))
def room(n,scale,out):
    s=up(rd(n+"_src.png"));a=cv2.resize(rd(n+"_a.png",0),(s.shape[1],s.shape[0]),interpolation=cv2.INTER_CUBIC);s=s[:H,:W];a=np.clip((a[:H,:W]-.08)/.86,0,1)
    # lấp vùng người trước khi làm mờ để không loang màu áo ra nền
    w=(1-cv2.dilate(a,np.ones((25,25))))[...,None];num=s*w;den=w.copy();bg=B(num,26)/(B(den,26)[...,None]+1e-3);far=B(num,120)/(B(den,120)[...,None]+1e-3);k=np.clip(B(den,26)[...,None]*3,0,1);bg=bg*k+far*(1-k)
    y,x=np.mgrid[0:H,0:W];vg=1-.34*np.clip(np.hypot((x-W/2)/(W*.62),(y-H*.45)/(H*.75))-.45,0,1)**1.3;bg=bg*.94*vg[...,None]
    cv2.imwrite(out.replace('k_','m_'),(B(a,1.2)*255).astype(np.uint8));a3=B(a,1.2)[...,None];o=bg*(1-a3)+s*a3;cv2.imwrite(out,(np.clip(o,0,1)*255).astype(np.uint8))
if __name__=="__main__":
    stage("m3",.90,0,"k_stage.png");stage("m3",1.18,0,"k_close.png",dy=150);room("m1",1,"k_room.png");room("m2",1,"k_room2.png")
