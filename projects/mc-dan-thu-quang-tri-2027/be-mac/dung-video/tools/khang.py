import subprocess,cv2,numpy as np,onnxruntime as ort
so=ort.SessionOptions();so.intra_op_num_threads=2;E=ort.InferenceSession("esr.onnx",so,providers=["CPUExecutionProvider"]);nm=E.get_inputs()[0].name
import glob;src=glob.glob("/root/.claude/uploads/*/32569127*.mp4")[0]
r=subprocess.run(["ffmpeg","-nostdin","-v","error","-ss","24.0","-i",src,"-vf","hqdn3d=1.5:1.5:4:4,fps=30,crop=314:176:150:32","-frames:v","120","-f","rawvideo","-pix_fmt","bgr24","-"],capture_output=True).stdout
f=np.frombuffer(r,np.uint8).reshape(-1,176,314,3);o=[]
for x in f:
    e=E.run(None,{nm:(x[...,::-1].astype(np.float32)/255).transpose(2,0,1)[None]})[0][0].transpose(1,2,0)[...,::-1].clip(0,1)*255
    o.append((cv2.resize(e,(1040,583),interpolation=cv2.INTER_AREA)*.6+cv2.resize(x,(1040,583),interpolation=cv2.INTER_CUBIC)*.4).clip(0,255).astype(np.uint8))
np.save("seg/khang.npy",np.stack(o));print(len(o))   # khung i = 24.0 + i/30
cv2.imwrite("seg/kh.png",o[60])
