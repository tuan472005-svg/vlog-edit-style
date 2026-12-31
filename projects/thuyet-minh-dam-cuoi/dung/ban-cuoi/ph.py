import cv2,numpy as np,torch,re
src=open("esr.py").read(); src=src[:src.index("def sm(")]; exec(src)
with torch.inference_mode():
    a=cv2.imread("im/460c06d61714369d.jpg")[...,::-1]; h,w=a.shape[:2]; a=a[180:900]; o=net(a,w*2,720*2); cv2.imwrite("L.png",(.75*o+.25*cv2.resize(a.astype(np.float32),(w*2,1440),interpolation=cv2.INTER_CUBIC)).clip(0,255).astype(np.uint8)[...,::-1])
    b=cv2.imread("yf/i/50a67a7399aa83efbde3be386b06157.jpg")[...,::-1]; h,w=b.shape[:2]; o=net(b,w*3,h*3); cv2.imwrite("Rr.png",(.8*o+.2*cv2.resize(b.astype(np.float32),(w*3,h*3),interpolation=cv2.INTER_CUBIC)).clip(0,255).astype(np.uint8)[...,::-1]); print(a.shape,b.shape)
