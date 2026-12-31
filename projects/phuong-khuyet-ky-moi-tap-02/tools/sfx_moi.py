import numpy as np, soundfile as sf, sys
from scipy.signal import butter, sosfilt
SR=48000; rng=np.random.default_rng(7); out=sys.argv[1]
def hp(x,f): return sosfilt(butter(2,f,'hp',fs=SR,output='sos'),x)
def bp(x,a,b): return sosfilt(butter(2,[a,b],'bp',fs=SR,output='sos'),x)
def env(n,dec): t=np.arange(n)/SR; return np.exp(-t/dec)
def norm(x,pk=0.89): return x/np.max(np.abs(x))*pk
def save(n,x): x=norm(x); sf.write(f'{out}/{n}.wav',np.stack([x,x],1).astype(np.float32),SR)
# trống (taiko gọn): thân 120→95 Hz + bồi âm + tiếng dùi, không sub
n=int(.9*SR); t=np.arange(n)/SR
f=95+30*np.exp(-t/0.05); ph=2*np.pi*np.cumsum(f)/SR
x=np.sin(ph)*env(n,.22)+.45*np.sin(2.02*ph)*env(n,.12)+.25*np.sin(3.1*ph)*env(n,.07)
x+= .5*bp(rng.standard_normal(n),800,3500)*env(n,.012)
save('sfx_trong',hp(x,70))
# chén sứ vỡ: va chạm + tiếng rít vỡ + mảnh leng keng
n=int(1.6*SR); t=np.arange(n)/SR; x=np.zeros(n)
x+= bp(rng.standard_normal(n),1500,9000)*env(n,.05)*1.2
x+= np.sin(2*np.pi*230*t)*env(n,.04)*.5
for k in range(26):
    t0=int(rng.uniform(0,.9)**1.6*SR); fq=rng.uniform(2200,7500); d=rng.uniform(.03,.12); m=n-t0
    x[t0:]+= rng.uniform(.15,.5)*np.sin(2*np.pi*fq*np.arange(m)/SR)*env(m,d)
    x[t0:t0+300]+= rng.uniform(.2,.5)*bp(rng.standard_normal(300),3000,10000)*np.linspace(1,0,300)
save('sfx_vo',hp(x,150))
# đặt hộp gỗ xuống bàn
n=int(.4*SR); t=np.arange(n)/SR
x=np.sin(2*np.pi*(170+60*np.exp(-t/.02))*t)*env(n,.05)+.6*bp(rng.standard_normal(n),400,2500)*env(n,.02)
save('sfx_dap',hp(x,90))
# bạc va nhau leng keng
n=int(1.0*SR); x=np.zeros(n)
for k in range(14):
    t0=int(rng.uniform(0,.55)*SR); m=n-t0; fq=rng.uniform(3000,7800)
    x[t0:]+= rng.uniform(.3,.8)*(np.sin(2*np.pi*fq*np.arange(m)/SR)+.4*np.sin(2*np.pi*fq*2.7*np.arange(m)/SR))*env(m,rng.uniform(.04,.15))
save('sfx_bac',hp(x,300))
