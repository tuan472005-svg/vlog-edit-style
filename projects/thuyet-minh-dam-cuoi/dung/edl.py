import wave,numpy as np,json,subprocess
SR=48000; A={}
for i in (1,2,3):
    w=wave.open(f"b{i}.wav");A[i]=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
# (cảnh, khung hình, video, vào, ra, nghỉ sau)
E=[("a1",1,2.25,5.25,0),("a2",1,5.25,10.12,1.1),
("b1",2,4.93,7.25,.25),
("c1",2,7.98,9.43,0),("c1",2,10.93,13.38,0),("c1",2,13.5,17.42,.2),
("c2",3,1.18,4.95,.1),("c3",3,5.38,7.62,.35),
("d1",2,17.86,18.8,0),("d1",2,20.02,22.52,.2),
("d2",3,40.88,45.85,.1),("d3",3,46.1,47.9,.05),("d3",3,48.38,51.0,0),("d3",3,51.36,52.4,.25),
("d4",2,22.62,24.12,.35),
("e1",3,59.68,59.86,-.012),("e1",3,59.94,61.12,.15),("e1",3,61.33,61.44,-.012),("e1",3,61.53,62.62,.6),
("f1",3,81.58,82.6,.2),("f1",3,104.28,108.85,.15),("f1b",3,110.37,112.02,.15),("f1c",3,112.22,113.95,0),("f1c",3,114.32,115.55,.1),("f1c",3,118.62,120.6,.2),("f2",3,132.74,138.5,.3),
("f3",3,68.0,68.16,-.012),("f3",3,68.24,69.25,.12),("f3",3,69.52,69.68,-.012),("f3",3,69.86,71.05,.6),
("g1",2,24.27,25.12,1.9)]
t=.15; out=np.zeros(int(90*SR),np.float32); rows=[]
g={1:1,2:1,3:1}
for fr,v,a,b,gap in E:
    x=A[v][int(a*SR):int(b*SR)].copy(); n=int(.012*SR); x[:n]*=np.linspace(0,1,n); x[-n:]*=np.linspace(1,0,n)
    s=int(t*SR); out[s:s+len(x)]+=x; rows.append(dict(f=fr,v=v,a=a,b=b,t0=round(t,2),t1=round(t+b-a,2))); t+=b-a+gap
D=t; out=out[:int(D*SR)]
w=wave.open("mix0.wav","wb");w.setparams((1,2,SR,0,"NONE",""));w.writeframes((out.clip(-1,1)*32767).astype(np.int16).tobytes());w.close()
ch="highpass=f=110:poles=2,afftdn=nf=-25:nr=10,equalizer=f=250:t=q:w=1.0:g=-4.5,equalizer=f=500:t=q:w=1.2:g=-1.5,equalizer=f=3500:t=q:w=1.0:g=4,equalizer=f=9000:t=h:w=0.7:g=3,acompressor=threshold=-24dB:ratio=3:attack=8:release=160:makeup=3dB,loudnorm=I=-16:TP=-1.5:LRA=11"
subprocess.run(["ffmpeg","-nostdin","-y","-v","error","-i","mix0.wav","-af",ch,"-ar","44100","-b:a","80k","cut.mp3"],check=True)
S=[]
for r in rows:
    if S and S[-1]["f"]==r["f"]: S[-1]["src"].append([r["v"],r["a"],r["b"]]); S[-1]["b"]=r["t1"]
    else: S.append(dict(f=r["f"],a=r["t0"],b=r["t1"],src=[[r["v"],r["a"],r["b"]]]))
S[0]["a"]=0
for i in range(len(S)-1): S[i]["b"]=S[i+1]["a"]
S[-1]["b"]=round(D,2); h=S[1]["b"]; S[:2]=[dict(f=f,a=a,b=b,src=[]) for f,a,b in [("a0",0,1.3),("a1",1.3,3.0),("a2",3.0,6.2),("a3",6.2,h)]]; json.dump(S,open("edl.json","w"))
en=sum(r["b"]-r["a"] for r in rows if r["v"]!=2); vi=sum(r["b"]-r["a"] for r in rows if r["v"]==2)
print("dài",round(D,1),"EN",round(en,1),"VI",round(vi,1),round(100*en/(en+vi)),"%")
for s in S: print(s["f"],s["a"],s["b"])
