# nâng nét vùng ĐẦU (70% Real-ESRGAN), áo và tay dùng nội suy + unsharp; khách nhảy: cả người, tỉ lệ thấp dần xuống áo
import sys,os,time,cv2,numpy as np,torch,torch.nn as nn,torch.nn.functional as F
from seg import SEG
K={1:2.0,2:1.7,3:2.2}; HB={1:(150,200),2:(290,330),3:(190,215)}; torch.set_num_threads(4)
class N(nn.Module):
    def __init__(s):
        super().__init__(); L=[nn.Conv2d(3,64,3,1,1),nn.PReLU(64)]
        for _ in range(32): L+=[nn.Conv2d(64,64,3,1,1),nn.PReLU(64)]
        L+=[nn.Conv2d(64,48,3,1,1)]; s.body=nn.ModuleList(L)
m=N(); sd=torch.load("m/esr.pth",map_location="cpu",weights_only=True); m.load_state_dict(sd.get("params",sd)); m=m.eval().to(torch.bfloat16).to(memory_format=torch.channels_last)
def net(im,ow,oh):
    x=torch.from_numpy(im.copy()).permute(2,0,1)[None].float()/255; o=x.to(torch.bfloat16).contiguous(memory_format=torch.channels_last)
    for l in m.body: o=l(o)
    y=(F.pixel_shuffle(o.float(),4)+F.interpolate(x,scale_factor=4,mode="nearest")).clamp(0,1)
    return cv2.resize((y[0].permute(1,2,0).numpy()*255).astype(np.float32),(ow,oh),interpolation=cv2.INTER_AREA)
def sm(v,k=9): 
    v=np.asarray(v,float); return np.convolve(np.pad(v,k//2,mode="edge"),np.ones(k)/k,"valid")
with torch.inference_mode():
    for n,v,*_ in sorted(SEG,key=lambda s:s[0][0]=="h"):
        while f"\n{n} " not in "\n"+open("ext0.log").read()+"\n"+open("ext1.log").read(): time.sleep(2)
        d=np.load(f"sg/{n}.npz"); src,a=d["src"],d["a"]; H,W=src.shape[1:3]; k=K[v]; os.makedirs(f"up/{n}",exist_ok=True); T=time.time()
        if len(os.listdir(f'up/{n}'))>=len(src): continue
        guest=n in("h0","h2","h3","h4"); bw,bh=HB[v]; cx=[];ty=[]
        for q in a:
            r=np.where((q>128).sum(1)>6)[0]; y=r[0] if len(r) else 0; c=np.where((q[y:y+bh//2]>128).any(0))[0]; cx.append(np.median(c) if len(c) else W/2); ty.append(y)
        cx,ty=sm(cx),sm(ty)
        for i,f in enumerate(src):
            if guest:
                c=np.where((a[i]>8).any(0))[0]; r=np.where((a[i]>8).any(1))[0]
                if len(c)==0: c=r=np.array([0,40])
                x0,x1,y0,y1=max(0,c[0]-8),min(W,c[-1]+8),max(0,r[0]-8),min(H,470)
            else: x0,x1=int(max(0,cx[i]-bw/2)),int(min(W,cx[i]+bw/2)); y0,y1=int(max(0,ty[i]-14)),int(min(H,ty[i]+bh))
            ow,oh=round(W*k),round(H*k); z=cv2.resize(f.astype(np.float32),(ow,oh),interpolation=cv2.INTER_CUBIC); z+=.7*(z-cv2.GaussianBlur(z,(0,0),1.3))
            X0,X1,Y0,Y1=[round(q*k) for q in(x0,x1,y0,y1)]; e=net(f[y0:y1,x0:x1],X1-X0,Y1-Y0)
            w=np.ones((Y1-Y0,X1-X0),np.float32); g=round(18*k); ramp=np.linspace(0,1,g)
            if X0>0: w[:,:g]*=ramp
            if X1<ow: w[:,-g:]*=ramp[::-1]
            if Y1<oh: w[-2*g:]*=np.linspace(1,0,2*g)[:,None]
            w=(w*(.5 if guest else .7))[...,None]; z[Y0:Y1,X0:X1]=z[Y0:Y1,X0:X1]*(1-w)+e*w
            cv2.imwrite(f"up/{n}/{i:04d}.jpg",z.clip(0,255).astype(np.uint8)[...,::-1],[1,96])
        print(n,len(src),round((time.time()-T)/len(src),2),"s/khung",flush=True)
print("HET")
