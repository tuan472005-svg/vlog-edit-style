import cv2,numpy as np,subprocess,sys
from scipy import ndimage as nd
W,H=1112,624; r=subprocess.run(["ffmpeg","-nostdin","-v","error","-i","v1.mp4","-vf","fps=3","-pix_fmt","rgb24","-f","rawvideo","-"],capture_output=True).stdout
F=np.frombuffer(r,np.uint8).reshape(-1,H,W,3); B=np.median(F,axis=0); ok=(np.abs(F-B).max(3)<16).mean(0)>.55; ok=cv2.erode(ok.astype(np.uint8),np.ones((3,3)))>0
EL=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))
def SKIN(s):   # vùng da (tay) thì không gọt; lõi đủ dày mới tính là da
    r,g,b=s[...,0],s[...,1],s[...,2]; m=((r-b>28)&(r-b<100)&(r>120)&(g>75)&(r-g>14)).astype(np.uint8); return cv2.morphologyEx(m,cv2.MORPH_OPEN,EL)>0
def run(n):
    d=dict(np.load(f"sg0/{n}.npz")); x0,y0=map(int,d["box"][:2]); A=d["a"].copy(); h,w=A.shape[1:]; b=B[y0:y0+h,x0:x0+w]; v=ok[y0:y0+h,x0:x0+w]; cut=[]; bf=b.astype(np.float32); hi=cv2.dilate(bf,np.ones((5,5))); lo=cv2.erode(bf,np.ones((5,5))); edge=cv2.dilate(((hi-lo).max(2)>38).astype(np.uint8),np.ones((3,3)))>0
    for i in range(len(A)):
        s=d["src"][i].astype(np.float32); a=A[i].astype(np.float32)/255; out=(a<.08)&v; off=np.median((s-b)[out],axis=0) if out.sum()>500 else 0
        q=s-off; df=np.abs(cv2.GaussianBlur(q-b,(3,3),0)).max(2); de=np.maximum(0,np.maximum(q-hi,lo-q)).max(2);  low=(df<17)&v
        L,_=nd.label(cv2.morphologyEx((low|(a<.12)).astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))); ids=np.unique(L[a<.05]); con=np.isin(L,ids[ids>0])&low
        near=nd.distance_transform_edt(a>=.12)<46; con&=near
        k=np.where(con,np.clip((df-7)/16,0,1),1.0); k=cv2.GaussianBlur(k.astype(np.float32),(0,0),.8); k=np.where(con|(cv2.dilate(con.astype(np.uint8),np.ones((3,3)))>0),k,1); a2=a*k
        far=nd.distance_transform_edt(~SKIN(s))>3; m=(a2>.25).astype(np.uint8); op=cv2.morphologyEx(m,cv2.MORPH_OPEN,EL); thin=(m>0)&(op==0)&edge&(cv2.GaussianBlur(de,(3,3),0)<24)&far
        thin=cv2.dilate(thin.astype(np.uint8),np.ones((3,3)))*(op==0); a2=a2*(1-cv2.GaussianBlur(thin.astype(np.float32),(0,0),.6))
        # quanh khung bằng khen: bỏ mép mờ, bỏ vàng chói, bỏ sợi mảnh (chừa vùng da)
        ya,yb,xa,xb=max(0,214-y0),max(0,384-y0),max(0,812-x0),max(0,1034-x0); R=(slice(ya,yb),slice(xa,xb)); z=a2[R]; q=s[R]
        if z.size:
            fr=far[R]; yl=(q[...,0]-q[...,2]>44)&(q[...,0]>205)&(q[...,1]>175)&fr; yl=cv2.dilate(yl.astype(np.uint8),np.ones((3,3)))>0
            z=np.where(fr,np.clip((z-.38)/.5,0,1),z); z=np.where(yl&fr,0,z); m2=(z>.3).astype(np.uint8); pad=cv2.copyMakeBorder(m2,9,9,9,9,cv2.BORDER_REPLICATE); o2=cv2.dilate(cv2.morphologyEx(pad,cv2.MORPH_OPEN,EL),np.ones((3,3)))[9:-9,9:-9]>0
            a2[R]=np.where(o2|~fr,z,0)
        # bỏ mảnh rời nhỏ
        M,c=nd.label(a2>.12); 
        if c>1: z=nd.sum(np.ones_like(a2),M,range(1,c+1)); bad=np.isin(M,1+np.where(z<260)[0]); a2[cv2.dilate(bad.astype(np.uint8),np.ones((3,3)))>0]=0
        cut.append(float((a-a2).clip(0).sum())); A[i]=(a2*255+.5).astype(np.uint8)
    d["a"]=A; np.savez(f"sg/{n}.npz",**d); return n,len(A),[round(x) for x in cut[::10]]
if __name__=="__main__": print(run(sys.argv[1]))
