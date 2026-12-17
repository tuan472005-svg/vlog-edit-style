# Tạo nhạc nền lo-fi và SFX bằng tổng hợp âm thanh (không dùng mẫu có bản quyền)
import numpy as np, scipy.signal as sg, scipy.io.wavfile as wf
SR = 44100; rng = np.random.default_rng(7)
import sys, os
OUT = (sys.argv[1] if len(sys.argv) > 1 else '.').rstrip('/') + '/'; os.makedirs(OUT, exist_ok=True)
def lp(x, f, o=2): b, a = sg.butter(o, f / (SR / 2)); return sg.lfilter(b, a, x)
def hp(x, f, o=2): b, a = sg.butter(o, f / (SR / 2), 'high'); return sg.lfilter(b, a, x)
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def save(name, x, peak=0.89):
    x = x / (np.abs(x).max() + 1e-9) * peak
    if x.ndim == 1: x = np.stack([x, x], 1)
    wf.write(OUT + name, SR, (x * 32767).astype(np.int16))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------- Nhạc nền lo-fi 82 BPM ----------
BPM = 82; beat = 60 / BPM; bar = 4 * beat; LEN = 48.0; N = int(LEN * SR)
L = np.zeros(N); R = np.zeros(N)
chords = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]  # Fmaj7 Em7 Dm7 Cmaj7
bass = [41, 40, 38, 36]
def ep(m, dur):  # electric piano mềm
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2*np.pi*f*t) + 0.35*np.sin(2*np.pi*2*f*t)*np.exp(-t/0.4) + 0.12*np.sin(2*np.pi*3*f*t)*np.exp(-t/0.2)
    return s * env(n, 0.01, 1.6) * (1 + 0.15*np.sin(2*np.pi*4.5*t))
def put(dst, x, t, g=1.0):
    i = int(t * SR)
    if i >= N: return
    j = min(N, i + len(x)); dst[i:j] += x[:j - i] * g
nb = int(LEN / bar) + 1
for b in range(nb):
    t0 = b * bar; c = chords[b % 4]
    for k, m in enumerate(c):
        x = ep(m, bar * 1.1); put(L, x, t0 + k*0.012, 0.16 * (1.1 if k % 2 else 0.9)); put(R, x, t0 + k*0.012, 0.16 * (0.9 if k % 2 else 1.1))
    # nhịp phụ ở phách 2.5
    for k, m in enumerate(c[1:]):
        x = ep(m + 12, beat); put(L, x, t0 + 2.5*beat, 0.05); put(R, x, t0 + 2.5*beat, 0.05)
    n = int(bar * SR); tt = np.arange(n) / SR
    bs = np.sin(2*np.pi*hz(bass[b % 4])*tt) * env(n, 0.02, 2.5) * 0.35
    put(L, bs, t0); put(R, bs, t0)
def kick():
    n = int(0.35*SR); t = np.arange(n)/SR; f = 50 + 70*np.exp(-t/0.04)
    return np.sin(2*np.pi*np.cumsum(f)/SR) * env(n, 0.002, 0.12)
def snare():
    n = int(0.25*SR); t = np.arange(n)/SR
    return hp(rng.standard_normal(n), 1200) * env(n, 0.001, 0.07) * 0.5 + np.sin(2*np.pi*190*t)*env(n, 0.001, 0.05)*0.4
def hat():
    n = int(0.06*SR); return hp(rng.standard_normal(n), 7000) * env(n, 0.001, 0.015)
sw = 0.06 * beat  # swing
for b in range(nb):
    t0 = b * bar
    for st in range(8):
        t = t0 + st * beat / 2 + (sw if st % 2 else 0)
        put(L, hat(), t, 0.07); put(R, hat(), t + 0.003, 0.08)
    for t in (0, 2.5*beat): put(L, kick(), t0 + t, 0.55); put(R, kick(), t0 + t, 0.55)
    for t in (beat, 3*beat): put(L, snare(), t0 + t, 0.28); put(R, snare(), t0 + t, 0.28)
crack = np.zeros(N); idx = rng.integers(0, N, int(LEN * 6)); crack[idx] = rng.uniform(-1, 1, len(idx))
crack = hp(crack, 2000) * 0.25 + lp(rng.standard_normal(N), 3000) * 0.008
L = lp(L, 4200) + crack; R = lp(R, 4200) + crack
fade = np.ones(N); fi = int(1.5*SR); fade[:fi] = np.linspace(0, 1, fi); fade[-int(2.5*SR):] = np.linspace(1, 0, int(2.5*SR))
save('music.wav', np.stack([L*fade, R*fade], 1), 0.8)

# ---------- SFX ----------
def whoosh(d=0.55):
    n = int(d*SR); t = np.arange(n)/SR; x = rng.standard_normal(n); out = np.zeros(n)
    for i, fc in enumerate(np.linspace(300, 5000, 12)):
        seg = slice(i*n//12, (i+1)*n//12); out[seg] = sg.lfilter(*sg.butter(2, [fc*0.7/(SR/2), min(fc*1.4, 20000)/(SR/2)], 'band'), x)[seg]
    return lp(out, 6000) * np.sin(np.pi*t/d)**2
def impact():
    n = int(1.2*SR); t = np.arange(n)/SR; f = 40 + 90*np.exp(-t/0.05)
    boom = np.sin(2*np.pi*np.cumsum(f)/SR) * env(n, 0.002, 0.35)
    hit = lp(rng.standard_normal(n), 2500) * env(n, 0.001, 0.08) * 0.6
    return boom + hit
def riser(d=0.9):
    n = int(d*SR); t = np.arange(n)/SR; f = 200 * (8 ** (t/d))
    tone = np.sin(2*np.pi*np.cumsum(f)/SR) * 0.3 + hp(rng.standard_normal(n), 3000) * 0.4 * (t/d)
    return tone * (t/d)**2
def pop():
    n = int(0.12*SR); t = np.arange(n)/SR; f = 900 - 500*t/0.12
    return np.sin(2*np.pi*np.cumsum(f)/SR) * env(n, 0.001, 0.025)
def ding():
    n = int(1.2*SR); t = np.arange(n)/SR
    return sum(a*np.sin(2*np.pi*f*t)*np.exp(-t/dd) for f, a, dd in [(1318.5, 1, .5), (2637, .4, .25), (3951, .2, .12)])
def tick():
    n = int(0.04*SR); return hp(rng.standard_normal(n), 3000) * env(n, 0.0005, 0.006)
# Sound hook: riser 0.9s rồi impact — đặt sao cho impact rơi đúng frame chữ hook
hook = np.concatenate([riser(0.35), np.zeros(0)]); hk = np.zeros(int(1.6*SR)); hk[:len(hook)] += hook*0.6; hk[int(0.35*SR):int(0.35*SR)+int(1.2*SR)] += impact()
save('sfx_hook.wav', hk, 0.95); save('sfx_whoosh.wav', whoosh(), 0.7); save('sfx_pop.wav', pop(), 0.6)
save('sfx_ding.wav', ding(), 0.6); save('sfx_tick.wav', tick(), 0.4); save('sfx_impact.wav', impact(), 0.9)
print('ok')
