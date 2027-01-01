import numpy as np,cv2
W,H=1920,1080; P=cv2.imread("plate.png").astype(np.float32); t=P[140:940]; P=cv2.resize(t,(W,H),interpolation=cv2.INTER_CUBIC)
d=np.load("bia_77.npz"); im=d["rgb"][...,::-1].astype(np.float32); a=d["a"].astype(np.float32)/255; s=.512; M=np.float32([[s,0,960-1428*s],[0,s,26-467*s]])
im=cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE); a=cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_AREA); a=cv2.GaussianBlur(a,(0,0),1.3); a=np.clip((a-.22)/.72,0,1)
im+=.7*(im-cv2.GaussianBlur(im,(0,0),2.0)); im+=cv2.GaussianBlur(np.random.default_rng(3).normal(0,1,(H,W,1)).astype(np.float32),(0,0),.7)[...,None]*4.2
sh=cv2.GaussianBlur(cv2.warpAffine(a,np.float32([[1,0,34],[0,1,22]]),(W,H)),(0,0),26); F=P*(1-.34*sh)[...,None]
F=F*(1-a[...,None])+im.clip(0,255)*a[...,None]
y=np.arange(H,dtype=np.float32); q=np.clip((y-485)/290,0,1); q=q*q*(3-2*q); q=np.minimum(.90*q+.10*np.clip((y-800)/180,0,1),1)[:,None,None]; F=F*(1-q)+np.float32([12,13,15])*q   # nền tối dần để chữ trắng rõ
L=cv2.imread("bia_chu.png",-1).astype(np.float32); la=L[...,3:]/255; g=cv2.GaussianBlur(la[...,0],(0,0),14)[...,None]; F*=1-.35*g.clip(0,1); F=F*(1-la)+L[...,:3]*la
F=F.clip(0,255).astype(np.uint8); cv2.imwrite("AnhBia_Tap1_GiayThu6.jpg",F,[1,94]); cv2.imwrite("bia_nho.png",np.vstack([cv2.resize(F,(336,188),interpolation=cv2.INTER_AREA),cv2.copyMakeBorder(cv2.resize(F,(168,94),interpolation=cv2.INTER_AREA),0,0,0,168,cv2.BORDER_CONSTANT,value=(255,255,255))]))
