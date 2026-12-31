import sys,time,cv2,numpy as np,onnxruntime as ort
so=ort.SessionOptions();so.intra_op_num_threads=4
E=ort.InferenceSession("esr.onnx",so,providers=["CPUExecutionProvider"]);R=ort.InferenceSession("rvmr.onnx",so,providers=["CPUExecutionProvider"]);n0=E.get_inputs()[0].name
for n in sys.argv[1:]:
    f=cv2.imread(f"r_{n}.png");t=time.time()
    x=(f[...,::-1].astype(np.float32)/255).transpose(2,0,1)[None]
    o=E.run(None,{n0:x})[0][0].transpose(1,2,0)[...,::-1].clip(0,1)
    W=2000 if f.shape[1]<900 else 2224;H=round(W*f.shape[0]/f.shape[1]);a=cv2.resize(o,(W,H),interpolation=cv2.INTER_AREA);b=cv2.resize(f.astype(np.float32)/255,(W,H),interpolation=cv2.INTER_LANCZOS4)
    k=.7;s=(a*k+b*(1-k)).clip(0,1);t1=time.time()-t
    cv2.imwrite(f"{n}_src.png",(s*255).astype(np.uint8))
    y=s[...,::-1].astype(np.float32).transpose(2,0,1)[None];r=[np.zeros((1,1,1,1),np.float32)]*4
    for _ in range(4):
        q=R.run(None,dict(src=y,r1i=r[0],r2i=r[1],r3i=r[2],r4i=r[3],downsample_ratio=np.array([512/W],np.float32)));r=q[2:]
    cv2.imwrite(f"{n}_a.png",(q[1][0,0]*255).astype(np.uint8));cv2.imwrite(f"{n}_fg.png",(q[0][0].transpose(1,2,0)[...,::-1]*255).clip(0,255).astype(np.uint8))
    print(n,f.shape,"esr",round(t1,1),"s; cả matte",round(time.time()-t,1),flush=True)
