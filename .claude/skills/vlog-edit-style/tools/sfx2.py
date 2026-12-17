# Bộ SFX mới: rõ, "đã tai", stereo — tạo bằng tổng hợp âm thanh
import numpy as np, scipy.signal as sg, scipy.io.wavfile as wf
import sys, os
SR=44100; rng=np.random.default_rng(11); OUT=(sys.argv[1] if len(sys.argv)>1 else '.').rstrip('/')+'/'; os.makedirs(OUT, exist_ok=True)
def lp(x,f,o=2): b,a=sg.butter(o,f/(SR/2)); return sg.lfilter(b,a,x)
def hp(x,f,o=2): b,a=sg.butter(o,f/(SR/2),'high'); return sg.lfilter(b,a,x)
def bp(x,lo,hi): b,a=sg.butter(2,[lo/(SR/2),hi/(SR/2)],'band'); return sg.lfilter(b,a,x)
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(1,t/max(a,1e-4))*np.exp(-t/d)
def sweep(f0,f1,d,curve=1.0):
    n=int(d*SR); t=np.arange(n)/SR; f=f0+(f1-f0)*(t/d)**curve; return np.sin(2*np.pi*np.cumsum(f)/SR)
def verb(x,mix=0.25,d=0.9):
    n=int(d*SR); ir=rng.standard_normal(n)*np.exp(-np.arange(n)/SR/(d/5)); ir=lp(ir,5000)
    w=sg.fftconvolve(x,ir)[:len(x)+n]; w/=np.abs(w).max()+1e-9
    y=np.zeros(len(w)); y[:len(x)]+=x/ (np.abs(x).max()+1e-9); return y*(1-mix)+w*mix
def st(x,pan=0.0,width=0.0):
    l=x*(1-max(0,pan)); r=x*(1+min(0,pan))
    if width: d=int(0.012*SR); r=np.concatenate([np.zeros(d),r])[:len(r)]*(1-width)+r*width
    return np.stack([l,r],1)
def save(name,x,peak=0.95):
    if x.ndim==1: x=st(x)
    x=x/(np.abs(x).max()+1e-9)*peak; wf.write(OUT+name,SR,(x*32767).astype(np.int16))
# pop: bong bóng bật lên
def pop():
    n=int(0.14*SR); s=sweep(380,1500,0.14,0.6)*env(n,0.002,0.045); c=hp(rng.standard_normal(n),3000)*env(n,0.0005,0.004)*0.6
    return s+c
# whoosh: gió vút lớn, quét stereo trái→phải
def whoosh(d=0.6):
    n=int(d*SR); t=np.arange(n)/SR; x=rng.standard_normal(n); y=np.zeros(n); K=24
    for i in range(K):
        fc=300*(20**(i/K)); s=slice(i*n//K,(i+1)*n//K); y[s]=bp(x,fc*0.6,min(fc*1.6,19000))[s]
    y=y*np.sin(np.pi*t/d)**1.5; pan=np.linspace(-0.9,0.9,n)
    return np.stack([y*(1-np.clip(pan,0,1)),y*(1+np.clip(pan,-1,0))],1)
# swoosh ngắn cho cú zoom
def swoosh():
    n=int(0.28*SR); t=np.arange(n)/SR; y=bp(rng.standard_normal(n),1500,7000)*np.sin(np.pi*t/0.28)**2
    return y+sweep(900,300,0.28)*env(n,0.01,0.1)*0.3
# impact: nện trầm + vang
def impact():
    n=int(1.4*SR); t=np.arange(n)/SR; boom=sweep(140,38,0.5,0.4); boom=np.concatenate([boom,np.zeros(n-len(boom))])*env(n,0.001,0.4)
    crack=lp(rng.standard_normal(n),4000)*env(n,0.0005,0.06)*0.9; sub=np.sin(2*np.pi*48*t)*env(n,0.005,0.6)*0.6
    return verb(boom+crack+sub,0.2,1.2)
def riser(d=0.6):
    n=int(d*SR); t=np.arange(n)/SR; x=sweep(250,2400,d,2)*0.35+hp(rng.standard_normal(n),2500)*0.5*(t/d)
    return x*(t/d)**2
def ding():
    n=int(1.4*SR); t=np.arange(n)/SR
    x=sum(a*np.sin(2*np.pi*f*t)*np.exp(-t/d) for f,a,d in [(1567.98,1,.6),(2349.3,.5,.35),(3135.9,.3,.2),(4699,.15,.1)])
    return verb(x*env(n,0.001,5),0.25,1.0)
def sparkle():
    n=int(0.9*SR); y=np.zeros(n)
    for k,f in enumerate([2093,2637,3136,4186,5274]):
        i=int(k*0.07*SR); m=int(0.5*SR); tt=np.arange(m)/SR; y[i:i+m]+=np.sin(2*np.pi*f*tt)*np.exp(-tt/0.12)*0.6
    return verb(y,0.3,0.8)
def click():
    n=int(0.05*SR); return hp(rng.standard_normal(n),2000)*env(n,0.0003,0.006)+sweep(2000,800,0.05)*env(n,0.0005,0.01)
save('sfx_pop.wav',pop()); save('sfx_whoosh.wav',whoosh()); save('sfx_swoosh.wav',st(swoosh(),0,0.5))
save('sfx_impact.wav',st(impact(),0,0.4)); save('sfx_riser.wav',st(riser(),0,0.5)); save('sfx_ding.wav',st(ding(),0,0.5))
save('sfx_sparkle.wav',st(sparkle(),0,0.6)); save('sfx_click.wav',click())
print('ok')
