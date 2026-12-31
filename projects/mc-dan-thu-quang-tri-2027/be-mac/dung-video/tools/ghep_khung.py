import cv2,numpy as np,os
import comp; from comp import *
# hạ sáng nền: tối viền, dịu dải nước
p=rd("plate.png");y,x=np.mgrid[0:H,0:W].astype(np.float32);r=np.hypot((x-W/2)/(W*.62),(y-H*.42)/(H*.80))
p=p**1.35*.80*(1-.62*np.clip(r-.30,0,1))[...,None];cv2.imwrite("plate2.png",(np.clip(p,0,1)*255).astype(np.uint8))
P="plate2.png"
for n,s,dy in(("h1",1.08,205),("a1",.92,55),("a2",1.0,115),("b1",.92,55),("b2",1.08,205),("c1",.92,55),("d",1.0,115),("c2",1.08,205),("e",.96,85),("t2",1,0)):
    stage(n,s,0,f"k_{n}.png",plate=P,dy=dy,wb=(1.12,1.13,1.27) if n=="t2" else None)
for n in("i1","i2","t1"): room(n,1,f"k_{n}.png")
