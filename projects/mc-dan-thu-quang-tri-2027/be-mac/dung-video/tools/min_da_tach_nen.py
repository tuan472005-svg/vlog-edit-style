# mịn da (không thon mặt) + tách nền cả đoạn
import sys,subprocess,cv2,numpy as np,onnxruntime as ort,time
S="/home/user/vlog-edit-style/.claude/skills/vlog-edit-style/tools/beauty.py"
th=int(sys.argv[1]);so=ort.SessionOptions();so.intra_op_num_threads=th;R=ort.InferenceSession("rvmr.onnx",so,providers=["CPUExecutionProvider"])
def wr(p,W,H,pf,crf): return subprocess.Popen(["ffmpeg","-nostdin","-v","error","-y","-f","rawvideo","-pix_fmt",pf,"-s",f"{W}x{H}","-r","30","-i","-","-c:v","libx264","-preset","veryfast","-crf",crf,"-pix_fmt","yuv420p",p],stdin=subprocess.PIPE)
for n in sys.argv[2:]:
    t=time.time();b=f"seg/{n}_b.mp4"
    if n!="wipe": subprocess.run([sys.executable,S,"video",f"seg/{n}_up.mp4",b,"--slim","0","--smooth","0.55","--crf","11"],check=True,stdout=subprocess.DEVNULL,stderr=open(f"be_{n}.log","w"))
    else: b=f"seg/{n}_up.mp4"
    if n=="wipe":   # chạy ngược thời gian: bắt đầu lúc thấy rõ người
        subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-i",b,"-vf","reverse","-c:v","libx264","-crf","8","-preset","veryfast","seg/_rev.mp4"],check=True);b="seg/_rev.mp4"
    t1=time.time();c=cv2.VideoCapture(b);W,H=int(c.get(3)),int(c.get(4));A=wr(f"seg/{n}_a.mp4",W,H,"gray","6");F=wr(f"seg/{n}_fg.mp4",W,H,"bgr24","10");r=[np.zeros((1,1,1,1),np.float32)]*4;k=0;d=np.array([512/W],np.float32);first=True
    while True:
        ok,f=c.read()
        if not ok:break
        x=(f[...,::-1].astype(np.float32)/255).transpose(2,0,1)[None]
        for _ in range(6 if first else 1): q=R.run(None,dict(src=x,r1i=r[0],r2i=r[1],r3i=r[2],r4i=r[3],downsample_ratio=d));r=q[2:]
        first=False;A.stdin.write((q[1][0,0]*255).round().astype(np.uint8).tobytes());F.stdin.write((q[0][0].transpose(1,2,0)[...,::-1]*255).clip(0,255).astype(np.uint8).tobytes());k+=1
    A.stdin.close();F.stdin.close();A.wait();F.wait()
    if n=="wipe":
        for q in("a","fg"): subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-i",f"seg/{n}_{q}.mp4","-vf","reverse","-c:v","libx264","-crf","7","-preset","veryfast","seg/_t.mp4"],check=True);__import__("os").replace("seg/_t.mp4",f"seg/{n}_{q}.mp4")
    print("XONG",n,k,"da",round(t1-t),"tách",round(time.time()-t1),flush=True)
