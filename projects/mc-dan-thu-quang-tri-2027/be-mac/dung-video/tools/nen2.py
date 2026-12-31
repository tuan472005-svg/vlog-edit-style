# Nền sân khấu kiểu ảnh chụp (AI tạo, không chữ, không logo, không phải địa điểm thật): A toàn cảnh, B cận (xoá phông mạnh hơn, cùng một sân khấu)
import cv2,numpy as np
W,H=1920,1080
P=cv2.imread("bg/A5.png").astype(np.float32)/255
def mk(cx,cy,zoom,blur,gain,dy=0):
    w=1344/zoom;h=w*H/W;M=np.float32([[W/w,0,-(cx*1344-w/2)*W/w],[0,W/w,-(cy*768-h/2)*W/w+dy]]);q=cv2.warpAffine(P,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    # xoá phông: mờ trong ánh sáng tuyến tính để đèn nở tròn
    k=int(blur*2)|1;y,x=np.mgrid[-k:k+1,-k:k+1];ker=((x*x+y*y)<=(blur*1.5)**2).astype(np.float32);ker/=ker.sum()
    l=np.clip(q,0,1)**2.2;l=cv2.filter2D(l,-1,ker);q=np.clip(l,0,1)**(1/2.55);return (q*gain).astype(np.float32)
A0=mk(.5,.5,1.0,4.5,.95,96);B0=mk(.375,.455,1.34,7.5,.93,70)
_t=cv2.GaussianBlur(A0[:140],(0,0),60);_w=np.clip((130-np.arange(140,dtype=np.float32))/34,0,1)[:,None,None];A0[:140]=A0[:140]*(1-_w)+_t*_w*np.linspace(.35,1,140,dtype=np.float32)[:,None,None]
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
def rip(im,t,y0,y1,x0,x1):   # mặt nước gợn rất nhẹ
    m=np.clip((Y-y0)/50,0,1)*np.clip((y1-Y)/40,0,1)*np.clip((X-x0)/60,0,1)*np.clip((x1-X)/60,0,1);dx=m*(2.6*np.sin(Y*.11+t*1.7)+1.6*np.sin(Y*.047-t*1.1+X*.004));return cv2.remap(im,X+dx,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def LA(t): return rip(A0,t,590,820,250,1770)*(1+.012*np.sin(t*.9))
def LB(t): return rip(B0,t,640,960,330,1990)*(1+.012*np.sin(t*.9))
