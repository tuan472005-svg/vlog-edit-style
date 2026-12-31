# gỡ con dấu trên bằng khen dính cạnh cổ (đoạn h5): so từng khung với hình con dấu đứng yên
import numpy as np,cv2
from scipy import ndimage as nd
d=dict(np.load("sg/h5.npz")); A=np.load("sg0/h5.npz")["a"]; Y,X=slice(214,250),slice(148,196); S=d["src"][:,Y,X].astype(np.float32); a=d["a"][:,Y,X].astype(np.float32)/255; a0=A[:,Y,X]/255.
w=(a0<.5)[...,None]; n=w.sum(0); T=(S*w).sum(0)/np.maximum(n,1); V=n[...,0]>=4   # mẫu nền: trung bình khi chưa bị áo che
out=d["a"].copy()
for i in range(len(S)):
    df=np.abs(cv2.GaussianBlur(S[i]-T,(3,3),0)).max(2); bg=(V&(df<24))|(a[i]<.06); bg=cv2.morphologyEx(bg.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5))); bg=cv2.morphologyEx(bg,cv2.MORPH_OPEN,np.ones((3,3)))
    L,c=nd.label(bg); ids=np.unique(L[0]); con=np.isin(L,ids[ids>0]); con=nd.binary_fill_holes(con)
    k=1-cv2.GaussianBlur(con.astype(np.float32),(0,0),.7); z=a[i]*np.clip((k-.3)/.5,0,1)
    M,c=nd.label(z>.1)
    if c>1: s=nd.sum(np.ones_like(z),M,range(1,c+1)); z[np.isin(M,1+np.where(s<s.max())[0])]=0
    out[i][Y,X]=(z*255+.5).astype(np.uint8)
r=[]
for i in (5,30,45,60,68,78):
    m=out[i][173:283,99:259,None]/255.; r.append(cv2.resize((d["src"][i][173:283,99:259]*m+225*(1-m)).astype(np.uint8),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)[...,::-1])
cv2.imwrite("nk.jpg",np.vstack([np.hstack(r[:3]),np.hstack(r[3:])])); d["a"]=out; np.savez("sg/h5.npz",**d)
