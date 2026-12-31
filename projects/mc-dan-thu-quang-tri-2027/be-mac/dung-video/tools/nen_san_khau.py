# Nền sân khấu tự vẽ (không chữ, không logo): màn LED xanh lam + dải sáng như dòng nước, vòm hang tối hai bên
import numpy as np,cv2
W,H=1920,1080;y,x=np.mgrid[0:H,0:W].astype(np.float32);u=x/W;v=y/H;rng=np.random.default_rng(3)
mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None]
c=lambda h:np.array([int(h[i:i+2],16) for i in(0,2,4)],np.float32)/255
g=np.clip(v*.75+u*.35,0,1);im=mix(c("0d2f9c"),c("1c8fe0"),np.clip(g*1.35,0,1));im=mix(im,c("46d3ea"),np.clip((g-.62)*1.9,0,1)**1.5)
for k in range(9):   # dải nước
    yy=.50+.045*k+.05*np.sin(u*5.2+k*.55)+.02*np.sin(u*13+k);d=np.abs(v-yy);im+=np.exp(-(d/.0045)**2)[...,None]*c("b9f4ff")*.20+np.exp(-(d/.02)**2)[...,None]*c("58c9ff")*.10
# vòm hang tối
e=((u-.5)/.60)**2+((v-.62)/.86)**2+.05*np.sin(np.arctan2(v-.62,u-.5)*9)+.025*np.sin(np.arctan2(v-.62,u-.5)*23)
m=1/(1+np.exp(-(e-.93)*26));im=mix(im,c("061341"),m*.86)
im+=np.exp(-((u-.5)**2/.05+(v-.35)**2/.09))[...,None]*c("7fd8ff")*.22
im=cv2.GaussianBlur(im,(0,0),7)
# bokeh đèn sân khấu phía trên
b=np.zeros_like(im)
for i in range(16):
    X,Y,r=int((i+.5)/16*W+rng.normal(0,14)),int(56+rng.normal(0,16)),int(rng.uniform(13,22));cv2.circle(b,(X,Y),r,(c("dff3ff") if i%3 else c("ffd9a0")).tolist(),-1,cv2.LINE_AA)
b=cv2.GaussianBlur(b,(0,0),3.2);im=im+b*.55+cv2.GaussianBlur(b,(0,0),40)*.8
# luồng sáng
for X0,X1 in((180,620),(560,820),(1360,1100),(1740,1300)):
    t=np.clip((y-50)/900,0,1);cx=X0+(X1-X0)*t;w=22+150*t;im+=(np.exp(-((x-cx)/w)**2)*(1-t)**1.4*(y>50))[...,None]*c("a8dcff")*.17
im+=rng.normal(0,.006,(H,W,1));cv2.imwrite("plate.png",(np.clip(im,0,1)[...,::-1]*255).astype(np.uint8))
