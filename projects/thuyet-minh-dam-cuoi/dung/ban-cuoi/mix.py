import wave,numpy as np,subprocess,scipy.signal as sg,tl,sys
SR=48000; D=tl.END; N=int(D*SR)+SR; at=tl.at; CH=tl.CH
def rd(f,ss=0,t=None,ch=2): 
    c=["ffmpeg","-nostdin","-v","error","-ss",str(ss)]+(["-t",str(t)] if t else [])+["-i",f,"-ac",str(ch),"-ar",str(SR),"-f","f32le","-"]
    return np.frombuffer(subprocess.run(c,capture_output=True).stdout,np.float32).reshape(-1,ch).astype(np.float64)
def flt(x,lo=None,hi=None,o=2):
    if lo: x=sg.sosfilt(sg.butter(o,lo,"high",fs=SR,output="sos"),x,axis=0)
    if hi: x=sg.sosfilt(sg.butter(o,hi,"low",fs=SR,output="sos"),x,axis=0)
    return x
def fade(x,i=.004,o=.03):
    x=x.copy(); a,b=max(1,int(i*SR)),max(1,int(o*SR)); a=min(a,len(x));b=min(b,len(x)); x[:a]*=np.linspace(0,1,a)[:,None]; x[-b:]*=np.linspace(1,0,b)[:,None]; return x
def nz(x): return x/(np.abs(x).max()+1e-9)
def fx(i,ss=0,t=None,lo=None,hi=None,o=.05): return fade(nz(flt(rd(f"fs/{i}.wav",ss,t),lo,hi)),.002,o)
# ---- giọng
A={i:rd(f"b{i}.wav",ch=1)[:,0] for i in(1,2,3)}; V=np.zeros(N)
for f,v,a,b,t in tl.rows:
    x=A[v][int(a*SR):int(b*SR)].copy(); n=int(.012*SR); x[:n]*=np.linspace(0,1,n); x[-n:]*=np.linspace(1,0,n)
    if f in("e1","f5"): pass
    s=int(t*SR); V[s:s+len(x)]+=x
wave.open("v0.wav","wb").close() if 0 else None
def wr(p,x):
    w=wave.open(p,"wb"); x=np.atleast_2d(x.T).T; w.setparams((x.shape[1],2,SR,0,"NONE","")); w.writeframes((x.clip(-1,1)*32767).astype("<i2").tobytes()); w.close()
wr("v0.wav",V/np.abs(V).max()*.9)
ch="highpass=f=110:poles=2,afftdn=nf=-25:nr=10,equalizer=f=250:t=q:w=1.0:g=-4.5,equalizer=f=500:t=q:w=1.2:g=-1.5,equalizer=f=3500:t=q:w=1.0:g=4,treble=g=6:f=6500:w=0.6,aexciter=amount=2.2:freq=5200:ceil=14000:blend=0,acompressor=threshold=-24dB:ratio=3:attack=8:release=160:makeup=3dB,loudnorm=I=-16:TP=-2:LRA=9"
subprocess.run(["ffmpeg","-nostdin","-y","-v","error","-i","v0.wav","-af",ch,"-ar",str(SR),"v1.wav"],check=True); V=rd("v1.wav",ch=1)[:,0]; V=np.pad(V,(0,max(0,N-len(V))))[:N]
env=np.sqrt(sg.fftconvolve(V**2,np.ones(2400)/2400,"same").clip(0)); act=(env>.012).astype(float); act=sg.fftconvolve(act,np.ones(9600)/9600,"same").clip(0,1)   # có lời ~ 1
V2=np.stack([V,V],1)
# ---- nhạc
def beat(f,bpm,t0,t1):   # tìm phách mạnh gần t0
    x=rd(f,t0,t1-t0,1)[:,0]; l=flt(x[:,None],40,140)[:,0]; e=np.sqrt(sg.fftconvolve(l**2,np.ones(960)/960,"same").clip(0))[::240]; d=np.maximum(0,np.diff(e)); fr=SR/240; B=60/bpm*fr
    sc=[(sum(d[int(o+4*k*B)-3:int(o+4*k*B)+4].max(initial=0) for k in range(int((len(d)-o-8)/(4*B)))),o) for o in range(4,int(4*B))]
    return t0+max(sc)[1]/fr
M=np.zeros((N,2))
def put(dst,x,t,g=1.0,pan=0): 
    s=int(t*SR); 
    if s<0: x=x[-s:]; s=0
    x=x[:max(0,N-s)]; dst[s:s+len(x)]+=x*g*np.array([1-max(0,pan),1+min(0,pan)])
def lufs_like(x): return x/np.sqrt(np.mean(flt(x,150)**2)+1e-12)*10**(-20/20)   # đưa về mức gần nhau
def curve(pts,n,t0=0): xs,ys=zip(*pts); return np.interp(np.arange(n)/SR+t0,xs,ys)[:,None]
db=lambda v:10**(v/20)
fk="mu/Funkeriffic.mp3"; ff="mu/Downtown Boogie.mp3"; ro="mu/Romantic Inspiration.mp3"
o1=beat(fk,112.3,40,60); m=lufs_like(rd(fk,o1,9)); lp=flt(m,120,650); STOP=8.00; n1=int(STOP*SR)
g=curve([(0,1),(CH("h2")-.02,1),(CH("h2")+.02,0),(CH("h3")-.02,0),(CH("h3")+.02,1),(9,1)],len(m)); mm=m*g*db(-1)+lp*(1-g)*db(-3)
tail=mm[n1:n1+int(.5*SR)]; k=int(.62*SR); ph=np.cumsum(np.linspace(1,0.02,k)); ph=ph[ph<len(tail)-2]; st=np.stack([np.interp(ph,np.arange(len(tail)),tail[:,c]) for c in(0,1)],1)*np.linspace(1,.1,len(ph))[:,None]
mm=np.concatenate([mm[:n1],st]); put(M,fade(mm,.002,.05),0,db(1.0))
T0=at(2,5.84); o2=beat(ff,105.0,20,44); e2=at(3,62.62); L=e2-T0+.1; m=lufs_like(rd(ff,o2,L+.5))
tA=at(3,6.90); tC=at(2,15.02); cv=curve([(T0,0),(CH("c1")-.1,-2),(CH("c1")+.2,-7),(tC-.35,-7),(tC-.05,-20),(tC,-3),(tC+1.2,-7),(tA-.45,-7),(tA-.1,-40),(tA+.02,-2),(CH("k1"),-1),(CH("k1")+.6,-3.5),(CH("d4")-.3,-3.5),(CH("d4"),-9),(CH("d4")+1.2,-7),(CH("e1"),-4),(at(3,61.30),-8),(e2,-3)],int(L*SR),T0)
put(M,fade(m[:int(L*SR)]*10**(cv/20),.002,.09),T0,db(0))
tf=CH("k2")+.02; cl=at(3,69.52); L=CH("g1")-tf+1.2; m=lufs_like(rd(ro,88.0-(cl-tf),L+.2))
cv=curve([(tf,-9),(tf+1.5,-6),(CH("f2"),-6),(CH("f4"),-6),(at(3,138.5),-4.5),(CH("f5"),-4),(at(3,70.9),-3),(at(3,71.1),3),(CH("g1")-.1,3),(CH("g1")+1.1,-30)],int(L*SR),tf); put(M,fade(m[:int(L*SR)]*10**(cv/20),.06,.3),tf,db(0))
W=tl.WIPE; o3=beat(ff,105.0,70,92); L=D-CH("g1")+.6; b=60/105.0; m=lufs_like(rd(ff,o3-(W+.10-CH("g1")),L)); cv=curve([(CH("g1"),-9),(W,-5),(W+.1,-1.5),(W+1.5,-2),(D-1.1,-2),(D-.05,-40)],int(L*SR)-SR//2,CH("g1")); put(M,fade(m[:len(cv)]*10**(cv/20),.05,.05),CH("g1"),db(0))
dk=np.where(np.arange(N)/SR<T0,.50,.66); M*=(1-dk*act)[:,None]   # né giọng thêm ~6 dB khi có lời
eq=np.array(M); M=flt(M,70); M=M-.35*(flt(M,160,340))   # bớt đục, chống ồm
# ---- tiếng động
X=np.zeros((N,2)); C=np.zeros((N,2)); rng=np.random.default_rng(5)
tim=fx("373914",0,3.2,45,o=1.2); slam=fx("369130",0,.5,120); door=fx("164571",.10,.9,70,o=.3); cym=fx("45101",.1,3.5,900,o=2.4); swell=fx("45101",.15,1.1,700)[::-1]; gong=fx("98494",.2,3.7,60,o=1.8)
def ir(d,s): q=rng.standard_normal((int(d*SR),2))*np.exp(-np.arange(int(d*SR))/SR/s)[:,None]; return flt(q,350,7000)
IR=ir(1.8,.38)
def hit(big):
    x=np.zeros((int(3.4*SR),2)); 
    for y,g,dt in((tim,.95 if big else .6,0),(slam,.55 if big else .42,0),(door,.5 if big else .36,.004),(cym,.16 if big else .05,0)): s=int(dt*SR); y=y[:len(x)-s]; x[s:s+len(y)]+=y*g
    w=np.stack([sg.fftconvolve(slam[:,c]*.6+door[:len(slam),c]*.4,IR[:,c])[:len(x)] for c in(0,1)],1); w=np.pad(nz(w),((0,len(x)-len(w)),(0,0))) if len(w)<len(x) else nz(w); return nz(fade(x+.16*w,.001,.6))
BIG,MED=hit(1),hit(0)
tick=fx("430625",.31,.25,500,o=.1); mk=[fx(i,0,None,220,o=.08) for i in("335930","335931","335932")]; sw=fx("388281",.02,.35,300,o=.1); wh=fx("372899",0,.7,150,o=.3); steps=fx("154663",1.22,1.25,120,o=.25); cri=fx("268866",.5,.95,1300,9000,o=.2); match=fx("248236",2.17,1.9,300,o=.9); chb=fx("219047",.07,3.6,200,o=1.8); scr=fx("28673",.35,.45,300,o=.12)
def bowl(f=415,d=4.5):   # chuông bát (tự tổng hợp)
    t=np.arange(int(d*SR))/SR; x=sum(a*np.sin(2*np.pi*f*r*(1+q)*t+p)*np.exp(-t/s) for r,a,s in((1,1,1.7),(2.74,.5,1.0),(5.2,.22,.45),(8.3,.08,.2)) for q,p in((0,0),(.0016,1)))
    x*=np.minimum(1,t/.003); return fade(nz(np.stack([x,np.roll(x,260)],1)),.001,.8)
bw=bowl()
EV=[]
HT=[]
def ev(n,x,t,g,pan=0):
    EV.append((n,round(t,3),g)); put(C if n.startswith(("chuông","quẹt")) else X,x,t,g,pan)
    if x is BIG or x is MED: HT.append(t)
ev("mở màn",BIG,0,.62); ev("tích",tick,CH("h3"),.5); ev("đập",MED,CH("h3"),.38); ev("vút khách/dẫn",sw,CH("h2")-.04,.14); 
ev("xước đĩa",scr,STOP-.05,.20); ev("dế kêu",fade(cri[:int(.55*SR)],.01,.12),8.40,.20)
ev("lấy đà",swell,T0-1.08,.10); ev("ĐỪNG LƯỚT",BIG,T0-.045,.80)
for e in tl.T:
    if e["i"][0]=="w": ev("chữ",sw,e["t0"]-.05,.075,.3); ev("chữ",tick,e["t0"],.085,.3)
    if e["i"][0]=="l": ev("chữ",tick,e["t0"],.13,.25)
    if e["i"][0]=="s" and e["k"]=="strike": ev("gạch",mk[int(e["i"][1])%3],e["t0"]-.01,.34,.2)
ev("CHỌN",MED,tC,.55); ev("lấy đà",swell,tA-1.08,.07); ev("THE ALTAR",BIG,tA,.55); ev("cồng",gong,tA,.16)
ev("SO SÁNH",MED,CH("k1")+.01,.62); ev("Việt Nam",tick,CH("d1")+.04,.2,.25); ev("phương Tây",tick,at(2,21.16),.2,.25); ev("vút màn chia",wh,CH("d2")-.10,.26); ev("chuông nhà thờ",chb,CH("d2")-.14,.36,-.4); ev("vút",sw,CH("d3")-.06,.14); ev("chuông bát",bw,CH("d3")-.25,.30,.4)
ev("câu chuyện",MED,at(2,23.64),.42); ev("vế một",MED,at(3,60.0),.36); ev("VẾ HAI",BIG,at(3,61.36),.55)
ev("DIỄN LẠI",MED,CH("k2")+.01,.58); ev("vút màn chia",wh,CH("f1")-.10,.18); ev("cồng",gong,CH("fb")-.02,.15); ev("chuông nhà thờ",chb,CH("f2")-.17,.27,-.4); ev("chuông bát",bw,CH("f3")-.22,.25,.4); ev("quẹt diêm",match,at(3,133.30)+.20,.50,.3); ev("chuông bát",bw,at(3,138.35)+.15,.24,.3)
ev("vế một",MED,at(3,68.02),.26); ev("VẾ HAI",BIG,cl,.42)
ev("đến lượt bạn",MED,CH("g1")+.02,.36); ev("vút thẻ kết",wh,W-.20,.22); ev("1",MED,W+.03,.46); ev("2",MED,W+.43,.46); ev("3",BIG,W+.83,.58); ev("tích",tick,W+1.25,.2)
gx=1-.58*act; a_,r_=int(.012*SR),int(.09*SR)      # đòn đầu giữ nguyên, đuôi nhường lời
for t in HT:
    s=max(0,int(t*SR)); e=min(N,s+int(.075*SR)); gx[max(0,s-a_):e]=np.maximum(gx[max(0,s-a_):e],1); n=min(r_,N-e); gx[e:e+n]=np.maximum(gx[e:e+n],np.linspace(1,gx[min(N-1,e+n)],n))
X*=gx[:,None]; X+=C*(1-.15*act)[:,None]
MIX=V2*db(0)+M*db(-1.5)+X*.86
wr("m_voice.wav",V2[:int(D*SR)]); wr("m_music.wav",M[:int(D*SR)]); wr("m_fx.wav",X[:int(D*SR)]*.86)
pk=np.abs(MIX).max(); wr("mix.wav",(MIX/max(1,pk/.98))[:int(D*SR)]); print("đỉnh thô",round(pk,2),"nhạc bắt đầu",round(o1,2),round(o2,2),round(o3,2),len(EV),"tiếng động")
r=subprocess.run(["ffmpeg","-nostdin","-i","mix.wav","-af","loudnorm=I=-16:TP=-2:LRA=11:print_format=json","-f","null","-"],capture_output=True,text=True).stderr; import json; j=json.loads(r[r.rindex("{"):])
print({k:j[k] for k in("input_i","input_tp","input_lra")}); g=-16-float(j["input_i"])
subprocess.run(["ffmpeg","-nostdin","-y","-v","error","-i","mix.wav","-af",f"volume={g:.2f}dB,aresample=192000,alimiter=limit=0.80:attack=3:release=60:level=0,aresample=48000","final.wav"],check=True)
