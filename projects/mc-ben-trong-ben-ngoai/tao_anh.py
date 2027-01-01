# khung mẫu storyboard: mặt thật từ clip 1 + nền tiệc (AI) hoặc phòng mờ -> tn/c*.jpg
import cv2,numpy as np
import dung as D
W,H=1920,1080
want={190,350,210,154,322,246,238,146,364}
fc,bc,ac=[cv2.VideoCapture(f"seg/room_{k}.mp4") for k in("fg","b","a")];F={}
for i in range(400):
    f,b,a=fc.read()[1],bc.read()[1],ac.read()[1]
    if i in want:F[i]=(f.copy(),b.copy(),a[...,0].copy())
P=cv2.imread("tn/ban.png").astype(np.float32)/255
def plate(z,cx,cy,bl,g,dy):
    w=1344/z;M=np.float32([[W/w,0,-(cx*1344-w/2)*W/w],[0,W/w,-(cy*768-w*9/32)*W/w+dy]]);q=cv2.warpAffine(P,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
    k=int(bl*2)|1;y,x=np.mgrid[-k:k+1,-k:k+1];e=((x*x+y*y)<=(bl*1.5)**2).astype(np.float32);e/=e.sum();return np.clip(cv2.filter2D(np.clip(q,0,1)**2.2,-1,e),0,1)**(1/2.4)*g
A=plate(1.12,.56,.40,7,.92,0);B=plate(1.5,.60,.42,12,.9,0);RP=D.roomplate()
def ngoai(k,z,bg):
    dy=132-H*(1-z)
    f,_,a=F[k];o=D.onstage(f,a,z,0,dy,bg,w=np.float32([.95,.99,1.06])*1.03);D.bars(o,1);return o
def trong(k,z,dx):
    _,f,a=F[k];sc=max(W/f.shape[1],H/f.shape[0])*z;M=np.float32([[sc,0,W/2-sc*f.shape[1]/2+dx],[0,sc,0]])
    f=cv2.warpAffine(f,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)/255;a=np.clip((cv2.warpAffine(a,M,(W,H)).astype(np.float32)/255-.08)/.86,0,1)[...,None];return RP*.86*(1-a)+f*a
L=[("1",ngoai(190,.92,A)),("2",ngoai(350,1.1,B)),("3",trong(210,1.1,330)),("4",ngoai(154,1.1,B)),("5",trong(322,1.1,330)),("6",ngoai(246,.92,A)),("7",trong(238,1.1,330)),("8",ngoai(146,1.1,B)),("9",trong(364,1.1,330))]
for n,o in L: cv2.imwrite(f"tn/c{n}.jpg",cv2.resize((np.clip(o,0,1)*255).astype(np.uint8),(1280,720),interpolation=cv2.INTER_AREA),[1,86])
I=[cv2.resize(cv2.imread(f"tn/c{n}.jpg"),(640,360)) for n,_ in L];cv2.imwrite("tn/X.jpg",np.vstack([np.hstack(I[i:i+3]) for i in range(0,9,3)]))
