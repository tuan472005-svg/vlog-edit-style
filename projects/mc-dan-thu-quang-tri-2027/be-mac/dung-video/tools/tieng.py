import numpy as np,subprocess,soundfile as sf,scipy.signal as sg
from tl import *
SR=48000;U="/root/.claude/uploads/d65c2799-c756-5346-8668-e4c69a0fd13d/";F={"c1":"03e13d28-1000053109.mp4","c3":"db4d06e9-1000053117.mp4","kh":"32569127-1000052382.mp4"}
V="highpass=f=75:poles=2,afftdn=nf=-28:nr={nr},acompressor=threshold=-20dB:ratio=1.8:attack=15:release=200,"
def get(c,a,b,f=""):   # lấy dư 0.4s để lọc ổn định
    p=max(0,a-.4);r=subprocess.run(["ffmpeg","-nostdin","-v","error","-ss",str(p),"-t",str(b-p+.3),"-i",U+F[c],"-vn","-af",f+"aresample=48000","-ac","1","-f","f32le","-"],capture_output=True).stdout
    x=np.frombuffer(r,np.float32).copy();return x[round((a-p)*SR):round((a-p)*SR)+round((b-a)*SR)]
def lufs(x):
    sf.write("au/_t.wav",x,SR);o=subprocess.run(["ffmpeg","-nostdin","-i","au/_t.wav","-af","ebur128","-f","null","-"],capture_output=True,text=True).stderr;return float(o.split("I:")[-1].split("LUFS")[0])
def norm(x,L): 
    x=x*10**((L-lufs(x))/20);return np.tanh(x/.8)*.8
def fade(x,i=.012,o=.02):
    x=x.copy();a,b=int(i*SR),int(o*SR);x[:a]*=np.linspace(0,1,a);x[-b:]*=np.linspace(1,0,b);return x
Nn=round(N/30*SR);vo=np.zeros(Nn+SR*3);
def put(b,x,t,g=1): i=round(t*SR);x=x[:len(b)-i];b[i:i+len(x)]+=x*g
t=lambda k:T[k][0]/30
st=np.zeros_like(vo)   # giọng trên sân khấu (sẽ thêm vang)
A={}
def noi(k):   # giọng gốc, chỉ rút quãng nghỉ (nối chồng 24 ms, giữ tiếng nền phòng)
    a,b=RNG[k];x=norm(get("c3",a,b,V.format(nr=5)),-17);o=[];p=a;w=round(.024*SR)
    for g0,g1,kp,_ in GAP.get(k,[]): o.append((p,g0+kp/2));p=g1-kp/2
    o.append((p,b));y=None
    for u,v in o:
        q=x[round((u-a)*SR)-(w if y is not None else 0):round((v-a)*SR)].copy()
        if y is None:y=q;continue
        f=np.linspace(0,1,w);y[-w:]=y[-w:]*(1-f)+q[:w]*f;y=np.concatenate([y,q[w:]])
    return y
for k in("t1","t2","t3","t4"): A[k]=noi(k);put(st,fade(A[k]),t(k))
put(st,fade(noi("hook"),o=.05),0)
r=get("c1",.78,14.72,V.format(nr=8));r=norm(r,-17)
def cut(a,b): return r[round((a-.78)*SR):round((b-.78)*SR)]
put(vo,fade(cut(.78,2.40)),t("r1"));put(vo,fade(cut(3.14,5.90)),t("r2"))
# r3: phần có tiếng giữ nguyên tốc độ, khoảng lặng rút ngắn cùng hình
p=5.90;L=T["r3"];src=np.array(S[[s[0] for s in S].index("r3")][2]);pos=lambda x:t("r3")+np.interp(x,src,np.arange(len(src))/30)
for a,b in((5.90,11.62),(11.84,12.62),(12.98,13.38),(13.76,14.62)): put(vo,fade(cut(a,b)),pos(a))
kh=norm(get("kh",25.40,27.97),-18);put(vo,fade(kh,.05,.12),t("khang"))
# vang hội trường nhẹ
rng=np.random.default_rng(4);n=int(1.3*SR);ir=rng.standard_normal((2,n))*np.exp(-np.arange(n)/SR/.26);b,a=sg.butter(2,[300/(SR/2),4500/(SR/2)],"band");ir=sg.lfilter(b,a,ir);ir/=np.sqrt((ir**2).sum(1,keepdims=True));pre=int(.028*SR)
#wet=np.stack([np.concatenate([np.zeros(pre),sg.fftconvolve(st,q)])[:len(st)] for q in ir])*.13
voice=np.stack([vo+st]*2)   # KHÔNG vang: giữ giọng thật
# nhạc lễ: dàn dây ấm + harp thưa + timpani ở điểm vào (tự tổng hợp)
hz=lambda m:440*2**((m-69)/12);B=60/72;mu=np.zeros((2,len(vo)))
def string(ms,d,g):
    x=np.zeros((2,int(d*SR)));tt=np.arange(x.shape[1])/SR
    for m in ms:
        for j,det in enumerate((-.06,.0,.055,-.03)):
            f=hz(m+det);ph=2*np.pi*f*tt+.35*np.sin(2*np.pi*5.1*tt+j)*f/440*.6+rng.uniform(0,6);w=sum(np.sin(h*ph)/h**1.5 for h in range(1,8) if h*f<7000);x[j%2]+=w;x[1-j%2]+=w*.45
    e=np.minimum(1,tt/1.1)*np.minimum(1,(d-tt)/1.2);return x*e*g
def harp(m,g):
    d=2.4;tt=np.arange(int(d*SR))/SR;f=hz(m);return sum(np.sin(2*np.pi*f*h*tt)*np.exp(-tt*(1.5+h*1.1))/h**1.4 for h in range(1,6))*np.minimum(1,tt/.004)*g
def timp(m,g):
    d=1.8;tt=np.arange(int(d*SR))/SR;f=hz(m)*(1+.03*np.exp(-tt/.03));return (np.sin(2*np.pi*np.cumsum(f)/SR)+.5*np.sin(2*np.pi*1.5*np.cumsum(f)/SR))*np.exp(-tt/.45)*g
CH=[(50,57,62,66,69),(47,54,62,66,71),(43,55,59,62,67),(45,52,57,61,64)]   # D Bm G A
def bed(t0,t1,seed=0,hit=True):
    k=0;x=t0
    while x<t1:
        c=CH[(k+seed)%4];d=4*B
        s=string(c,d+1.2,.030)
        i=round(max(0,x-.25)*SR);s=s[:,:mu.shape[1]-i];mu[:,i:i+s.shape[1]]+=s
        for q,m in enumerate((c[2]+12,c[3]+12,c[4]+12,c[3]+12,c[2]+24,c[4]+12,c[3]+12,c[1]+12)):
            h=harp(m,.034+(.008 if q==0 else 0));pan=.5+.25*np.sin(q);j=round((x+q*B/2)*SR)
            if x+q*B/2<t1: h=h[:max(0,mu.shape[1]-j)];mu[0,j:j+len(h)]+=h*pan;mu[1,j:j+len(h)]+=h*(1-pan)
        x+=d;k+=1
cutm=round(T['r1'][0]/30*SR);bed(0,cutm/SR+.07,2);mu[:,cutm-1200:cutm]*=np.linspace(1,0,1200);mu[:,cutm:]=0
bed(t("wipe")+.1,N/30-1.2)
for g0,tm in((.22,0.0),(.30,t("wipe")+.25),(.20,t("t4"))):
    for m in(38,):
        x=timp(m,g0);i=round(tm*SR);mu[:,i:i+len(x)]+=x
b,a=sg.butter(2,90/(SR/2),"high");lo=sg.lfilter(b,a,mu);mu=lo
# vỗ tay: rất nhiều tiếng vỗ ngẫu nhiên
def clap(d,peak):
    o=np.zeros((2,int(d*SR)));m=int(.05*SR)
    for _ in range(int(d*330)):
        tt=rng.uniform(0,d-.06);x=rng.standard_normal(m)*np.exp(-np.arange(m)/SR/rng.uniform(.004,.010));f=rng.uniform(900,2300);b,a=sg.butter(2,[f*.6/(SR/2),min(f*1.8,9000)/(SR/2)],"band");x=sg.lfilter(b,a,x)*rng.uniform(.3,1);pn=rng.uniform(.2,.8);i=int(tt*SR);o[0,i:i+m]+=x*pn;o[1,i:i+m]+=x*(1-pn)
    o=np.stack([o[c]*.55+sg.fftconvolve(o[c],ir[c])[:o.shape[1]]*.6 for c in(0,1)]);tt=np.arange(o.shape[1])/SR
    return o/np.abs(o).max()*peak*np.minimum(1,tt/.5)*np.minimum(1,(d-tt)/1.3)
def addst(y,x,tm): i=round(tm*SR);x=x[:,:y.shape[1]-i];y[:,i:i+x.shape[1]]+=x
fx=np.zeros_like(mu)
# bỏ tiếng vỗ tay giả (có vang)
def sfx(nm,tm,g):
    x,sr=sf.read(f"sfx/{nm}.wav",always_2d=True);x=sg.resample_poly(x,SR,sr,axis=0).T;x=np.repeat(x,2,0) if x.shape[0]==1 else x;p=np.argmax(np.abs(x).sum(0))/SR;addst(fx,x*g/np.abs(x).max(),max(0,tm-p))
sfx("sfx_whoosh",t("wipe")+.05,.20);sfx("sfx_swoosh",t("khang")-.02,.07);sfx("sfx_swoosh",pos(8.9),.05)
# nhạc né giọng, mức ~22 dB dưới giọng
v=np.abs(voice).max(0);e=sg.lfilter([1-np.exp(-1/(SR*.18))],[1,-np.exp(-1/(SR*.18))],v);duck=1-.45*np.clip(e/.06,0,1)
def L2(x): sf.write("au/_t.wav",x.T,SR);o=subprocess.run(["ffmpeg","-nostdin","-i","au/_t.wav","-af","ebur128","-f","null","-"],capture_output=True,text=True).stderr;return float(o.split("I:")[-1].split("LUFS")[0])
mu*=10**((-34-L2(mu))/20);mu*=duck*1.35
end=np.ones(len(vo));q=round((N/30-1.6)*SR);end[q:Nn]=np.linspace(1,0,Nn-q)**1.3;end[Nn:]=0
mix=(voice+mu+fx)*end;mix=mix[:,:Nn]
print("giọng",L2(voice[:,:Nn]),"nhạc",L2(mu[:,:Nn]))
sf.write("au/tho.wav",(mix/max(1,np.abs(mix).max()*1.02)).T,SR);g=-16-L2(mix)
subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-i","au/tho.wav","-af",f"volume={g}dB,alimiter=limit=0.78:level=disabled","-ar","48000","au/mix.wav"])
print(subprocess.run("ffmpeg -nostdin -i au/mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -12 | grep -E ' I:|Peak:'",shell=True,capture_output=True,text=True).stdout)
