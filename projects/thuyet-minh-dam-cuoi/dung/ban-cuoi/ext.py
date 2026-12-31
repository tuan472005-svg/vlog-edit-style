# ext.py nhóm: tách nền + cắt vùng người, lưu nguồn (rgb) + residual khử viền + alpha
import sys,cv2,numpy as np,onnxruntime as ort,subprocess,os,time
from seg import SEG
g,ng=int(sys.argv[1]),int(sys.argv[2]); s=ort.SessionOptions(); s.intra_op_num_threads=2
R=ort.InferenceSession("m/rvm.onnx",s,providers=["CPUExecutionProvider"]); os.makedirs("sg",exist_ok=True)
todo=[x for x in SEG if (x[1]==3)==(g==0)]
for n,v,a,b in todo:
    if os.path.exists(f"sg/{n}.npz"): continue
    T=time.time(); W,H=(826,464) if v==3 else (1112,624); pre=min(a,.8)
    p=subprocess.run(["ffmpeg","-nostdin","-v","error","-ss",f"{a-pre:.3f}","-to",f"{b:.3f}","-i",f"v{v}.mp4","-vf","fps=30,hqdn3d=1:1:4:4","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True).stdout
    f=np.frombuffer(p,np.uint8).reshape(-1,H,W,3); r=[np.zeros([1,1,1,1],np.float32)]*4; A=[];G=[];k0=round(pre*30)
    for i,x in enumerate(f):
        z=x.astype(np.float32).transpose(2,0,1)[None]/255
        fg,ph,*r=R.run(None,dict(src=z,r1i=r[0],r2i=r[1],r3i=r[2],r4i=r[3],downsample_ratio=np.array([.5 if v==3 else .4],np.float32)))
        if i>=k0: A.append((ph[0,0]*255).round().astype(np.uint8)); G.append((fg[0].transpose(1,2,0)*255).clip(0,255).round().astype(np.uint8))
    A=np.stack(A);G=np.stack(G);F=f[k0:]
    m=A.max(0)>12; xs=np.where(m.any(0))[0]; ys=np.where(m.any(1))[0]
    x0,x1=max(0,xs[0]-8)//2*2,min(W,xs[-1]+10)//2*2; y0=max(0,ys[0]-8)//2*2
    np.savez(f"sg/{n}.npz",src=F[:,y0:,x0:x1],fgr=G[:,y0:,x0:x1],a=A[:,y0:,x0:x1],box=np.array([x0,y0,x1,H,W,H]))
    print(n,len(A),(x0,y0,x1),round(time.time()-T,1),"s",flush=True)
print("HET",g)
