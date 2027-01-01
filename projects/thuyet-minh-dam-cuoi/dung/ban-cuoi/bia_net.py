# nâng nét riêng khung ảnh bìa (không sửa nét mặt, chỉ tăng độ phân giải)
import numpy as np,cv2,torch,torch.nn as nn,torch.nn.functional as F
torch.set_num_threads(4)
class N(nn.Module):
    def __init__(s):
        super().__init__(); L=[nn.Conv2d(3,64,3,1,1),nn.PReLU(64)]
        for _ in range(32): L+=[nn.Conv2d(64,64,3,1,1),nn.PReLU(64)]
        L+=[nn.Conv2d(64,48,3,1,1)]; s.body=nn.ModuleList(L)
m=N(); sd=torch.load("m/esr.pth",map_location="cpu",weights_only=True); m.load_state_dict(sd.get("params",sd)); m.eval()
d=np.load("sg/h2.npz"); print(d["box"]); im=[]
for i in (77,77,77,77,77,77):
    s=d["src"][i]; x=torch.from_numpy(s.copy()).permute(2,0,1)[None].float()/255; o=x
    with torch.inference_mode():
        for l in m.body: o=l(o)
        y=(F.pixel_shuffle(o,4)+F.interpolate(x,scale_factor=4,mode="nearest")).clamp(0,1)[0].permute(1,2,0).numpy()*255
    c=cv2.resize(s.astype(np.float32),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC); y=.28*y+.72*c
    dec=cv2.resize(d["fgr"][i].astype(np.float32)-s,None,fx=4,fy=4,interpolation=cv2.INTER_LINEAR); a=cv2.resize(d["a"][i],None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)
    np.savez(f"bia_{i}.npz",rgb=(y+dec).clip(0,255).astype(np.uint8),a=a); break; im.append(cv2.resize((y*(a[...,None]/255.)+232*(1-a[...,None]/255.)).astype(np.uint8)[:1700],(620,int(620*1700/a.shape[1])))[...,::-1])
#cv2.imwrite("bia2.jpg",np.vstack([np.hstack(im[:3]),np.hstack(im[3:])]))
