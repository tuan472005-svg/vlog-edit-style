import sys,time,cv2,numpy as np,onnxruntime as ort
# rvm.py <video> t0 n out_prefix [model]
src,t0,n,out=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; md=sys.argv[5] if len(sys.argv)>5 else "v3/rvmr.onnx"
so=ort.SessionOptions();so.intra_op_num_threads=4;s=ort.InferenceSession(md,so,providers=["CPUExecutionProvider"])
c=cv2.VideoCapture(src);c.set(cv2.CAP_PROP_POS_MSEC,t0*1000)
r=[np.zeros((1,1,1,1),np.float32)]*4;T=time.time()
for i in range(n):
    ok,f=c.read()
    if not ok:break
    x=(f[...,::-1].astype(np.float32)/255).transpose(2,0,1)[None]
    d=np.array([min(1,512/max(f.shape[:2]))],np.float32)
    o=s.run(None,dict(src=x,r1i=r[0],r2i=r[1],r3i=r[2],r4i=r[3],downsample_ratio=d));fg,a=o[0][0],o[1][0,0];r=o[2:]
print("ms/khung",round((time.time()-T)/n*1000),f.shape)
cv2.imwrite(out+"_src.png",f);cv2.imwrite(out+"_a.png",(a*255).astype(np.uint8));cv2.imwrite(out+"_fg.png",(fg.transpose(1,2,0)[...,::-1]*255).clip(0,255).astype(np.uint8))
