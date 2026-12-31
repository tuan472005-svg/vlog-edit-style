import cv2,numpy as np,torch
src=open("esr.py").read(); src=src[:src.index("def sm(")]; exec(src)
with torch.inference_mode():
    b=cv2.imread("R2src.jpg")[...,::-1]; h,w=b.shape[:2]; o=net(b,w*3,h*3); cv2.imwrite("R2.png",(.8*o+.2*cv2.resize(b.astype(np.float32),(w*3,h*3),interpolation=cv2.INTER_CUBIC)).clip(0,255).astype(np.uint8)[...,::-1]); print(b.shape)
