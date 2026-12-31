# nâng nét: ESRGAN chỉ vùng người, lấy ĐỘ SÁNG từ ESRGAN, giữ MÀU từ bản gốc; khử nhiễu thời gian trước
import sys,subprocess,time,cv2,numpy as np,onnxruntime as ort
U="/root/.claude/uploads/d65c2799-c756-5346-8668-e4c69a0fd13d/";F={"c1":"03e13d28-1000053109.mp4","c2":"f91863c7-1000053110.mp4","c3":"db4d06e9-1000053117.mp4"}
# tên: clip, t0, số khung, kích thước ra, vùng (x0,x1,y0,y1), tỉ lệ trộn
J={"hook":("c3",294.30,237),"t1":("c3",6.40,340),"t2":("c3",27.20,498),"t3":("c3",333.15,402),"end":("c3",353.20,21),"t3b":("c3",227.00,366),"room":("c1",.76,420),"wipe":("c2",.77,34)}
so=ort.SessionOptions();so.intra_op_num_threads=int(sys.argv[1]);E=ort.InferenceSession("esr.onnx",so,providers=["CPUExecutionProvider"]);nm=E.get_inputs()[0].name
for n in sys.argv[2:]:
    c,t0,N=J[n];w,h=(500,280) if c=="c3" else (1112,624);W,H=(2000,1120) if c=="c3" else (1960,1100)
    x0,x1,y0,y1=(96,360,0,280) if c=="c3" else (300,800,0,400);mix=.55 if c=="c3" else .5
    p=subprocess.Popen(["ffmpeg","-nostdin","-v","error","-ss",str(max(0,t0-.5)),"-i",U+F[c],"-vf",f"hqdn3d=1.2:1.2:4:4,trim=start={min(t0,.5)},setpts=PTS-STARTPTS,fps=30","-frames:v",str(N),"-f","rawvideo","-pix_fmt","bgr24","-"],stdout=subprocess.PIPE)
    o=subprocess.Popen(["ffmpeg","-nostdin","-v","error","-y","-f","rawvideo","-pix_fmt","bgr24","-s",f"{W}x{H}","-r","30","-i","-","-c:v","libx264","-preset","veryfast","-crf","10","-pix_fmt","yuv420p",f"seg/{n}_up.mp4"],stdin=subprocess.PIPE)
    sx,sy=W/w,H/h;X0,X1,Y0,Y1=[round(v) for v in(x0*sx,x1*sx,y0*sy,y1*sy)]
    m=np.zeros((Y1-Y0,X1-X0),np.float32);b=60;m[(0 if y0==0 else b):(None if y1==h else -b),b:-b]=1;m=cv2.GaussianBlur(m,(0,0),b/3,borderType=cv2.BORDER_REPLICATE)*mix
    k=0;T=time.time()
    while True:
        d=p.stdout.read(w*h*3)
        if len(d)<w*h*3:break
        f=np.frombuffer(d,np.uint8).reshape(h,w,3);L=cv2.resize(f,(W,H),interpolation=cv2.INTER_LANCZOS4).astype(np.float32);L=np.clip(L+(L-cv2.GaussianBlur(L,(0,0),2.0))*.45,0,255)
        q=f[y0:y1,x0:x1];e=E.run(None,{nm:(q[...,::-1].astype(np.float32)/255).transpose(2,0,1)[None]})[0][0].transpose(1,2,0)[...,::-1].clip(0,1)*255
        e=cv2.resize(e,(X1-X0,Y1-Y0),interpolation=cv2.INTER_AREA);r=L[Y0:Y1,X0:X1]
        g=np.float32([.114,.587,.299]);dy=(e@g-r@g)*m;L[Y0:Y1,X0:X1]=r+dy[...,None]
        o.stdin.write(L.clip(0,255).astype(np.uint8).tobytes());k+=1
        if k%60==0:print(n,k,round((time.time()-T)/k,2),"s/khung",flush=True)
    o.stdin.close();o.wait();print("XONG",n,k,round(time.time()-T),"s",flush=True)
