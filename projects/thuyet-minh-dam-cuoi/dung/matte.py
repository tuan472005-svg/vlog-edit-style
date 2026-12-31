import sys,cv2,numpy as np,onnxruntime as ort,time
# matte.py video t0 t1 out_prefix step
s=ort.SessionOptions(); s.intra_op_num_threads=2
S=ort.InferenceSession("m/rvm.onnx",s,providers=["CPUExecutionProvider"])
f,t0,t1,out,keep=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),sys.argv[4],[float(x) for x in sys.argv[5].split(",")]
c=cv2.VideoCapture(f); fps=c.get(5); c.set(cv2.CAP_PROP_POS_MSEC,max(0,t0-.7)*1000)
r=[np.zeros([1,1,1,1],np.float32)]*4; n=0; T=time.time(); keep=sorted(keep)
while keep:
    ok,im=c.read()
    if not ok: break
    t=c.get(cv2.CAP_PROP_POS_MSEC)/1000
    if t<t0-.7: continue
    x=cv2.cvtColor(im,cv2.COLOR_BGR2RGB).astype(np.float32).transpose(2,0,1)[None]/255
    fgr,pha,*r=S.run(None,dict(src=x,r1i=r[0],r2i=r[1],r3i=r[2],r4i=r[3],downsample_ratio=np.array([.5],np.float32))); n+=1
    if t>=keep[0]-1/fps/2:
        k=keep.pop(0); a=(pha[0,0]*255).round().astype(np.uint8); g=(fgr[0].transpose(1,2,0)[...,::-1]*255).clip(0,255).astype(np.uint8)
        cv2.imwrite(f"{out}_{k:.1f}.png",np.dstack([g,a])); cv2.imwrite(f"{out}_{k:.1f}_src.png",im)
print(f,n,"khung",round((time.time()-T)/n,2),"s/khung",im.shape)
