# Nhạc nền "cung đấu" và SFX tự tổng hợp (không bản quyền) cho Phượng Khuyết Ký
#   python3 am_thanh.py <thư mục ra> [giây nhạc]
# Theo SKILL: không ồm — cắt dưới 70–90 Hz, giảm dải 220 Hz, impact gọn; nhạc chỉ to ở hook.
import numpy as np, scipy.signal as sg, scipy.io.wavfile as wf, sys, os
SR = 48000; rng = np.random.default_rng(7)
OUT = (sys.argv[1] if len(sys.argv) > 1 else '.').rstrip('/') + '/'; os.makedirs(OUT, exist_ok=True)
DAI = float(sys.argv[2]) if len(sys.argv) > 2 else 120.0

def lp(x, f, o=2): b, a = sg.butter(o, f / (SR / 2)); return sg.lfilter(b, a, x)
def hp(x, f, o=2): b, a = sg.butter(o, f / (SR / 2), 'high'); return sg.lfilter(b, a, x)
def bp(x, lo, hi, o=2): b, a = sg.butter(o, [lo / (SR / 2), hi / (SR / 2)], 'band'); return sg.lfilter(b, a, x)
def peq(x, f, g, q=1.0):   # equalizer đỉnh (RBJ)
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return sg.lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
def verb(x, mix=0.22, d=1.6, sang=5000):
    n = int(d * SR); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR / (d / 5)); ir = hp(lp(ir, sang), 300)
    w = sg.fftconvolve(x, ir)[:len(x)]; w = w / (np.abs(w).max() + 1e-9) * (np.abs(x).max() + 1e-9)
    return x * (1 - mix) + w * mix
def st(x, rong=0.3):
    d = int(0.011 * SR); r = np.concatenate([np.zeros(d), x])[:len(x)] * rong + x * (1 - rong)
    return np.stack([x, r], 1)
def luu(ten, x, dinh=0.9):
    if x.ndim == 1: x = st(x)
    x = x / (np.abs(x).max() + 1e-9) * dinh; wf.write(OUT + ten, SR, (x * 32767).astype(np.int16))

# ---------- Nhạc: đàn tranh (Karplus-Strong) ngũ cung Rê thứ, trống trầm gọn, dây kéo nền ----------
def tranh(f, d=2.2, sang=0.996):
    n = int(d * SR); N = int(SR / f); buf = rng.uniform(-1, 1, N); y = np.zeros(n)
    for i in range(n):
        y[i] = buf[i % N]; buf[i % N] = sang * 0.5 * (buf[i % N] + buf[(i + 1) % N])
    t = np.arange(n) / SR
    return hp(y * np.exp(-t / 1.1), 140) * (1 - np.exp(-t / 0.002))
def trong(d=0.7):
    t = np.arange(int(d * SR)) / SR; f = 92 + 70 * np.exp(-t / 0.03)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16) + bp(rng.standard_normal(len(t)), 300, 2500) * np.exp(-t / 0.02) * 0.35
    return hp(x, 75, 3)
def day(f, d):   # dây kéo (nhị) mỏng, có rung
    t = np.arange(int(d * SR)) / SR; vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR; x = sum(np.sin(k * ph) / k for k in range(1, 9))
    env = np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.8)
    return bp(x, 300, 3500) * env
def nhac():
    bpm = 76; beat = 60 / bpm; n = int(DAI * SR); y = np.zeros(n + SR * 3)
    D3, F3, G3, A3, C4, D4, F4, G4, A4, C5, D5 = 146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25, 587.33
    cau = [[D4, F4, A4, G4, F4, D4, C4, D4], [A3, C4, D4, F4, G4, F4, D4, C4], [D4, G4, A4, C5, A4, G4, F4, D4], [F4, D4, C4, A3, C4, D4, D4, A3]]
    ha = [D3, A3, F3, C4]
    pluck = {f: tranh(f) for f in set(sum(cau, [])) | set(ha) | {D5}}
    tr = trong(); i = 0; t = 0.0
    while t < DAI:
        o = int(t * SR); nhip = i % 8; c = cau[(i // 8) % 4]
        if nhip in (0, 2, 3, 5, 6) or rng.random() < 0.3:
            p = pluck[c[nhip]]; g = 0.55 if nhip in (0, 3, 6) else 0.38; y[o:o + len(p)] += p[:len(y) - o] * g
        if nhip == 0: p = pluck[ha[(i // 8) % 4]]; y[o:o + len(p)] += p[:len(y) - o] * 0.45
        if nhip in (0, 5): y[o:o + len(tr)] += tr[:len(y) - o] * (0.6 if nhip == 0 else 0.35)
        if nhip == 0 and (i // 8) % 2 == 0:
            s = day(ha[(i // 8) % 4] * 2, beat * 8); y[o:o + len(s)] += s[:len(y) - o] * 0.10
        t += beat / 2; i += 1
    y = y[:n]; y = hp(y, 70, 3); y = peq(y, 220, -3.5, 0.9); y = peq(y, 3000, 1.5, 0.8)
    y = verb(y, 0.25, 2.2, 6000); fade = np.ones(n); f = int(2 * SR); fade[-f:] = np.linspace(1, 0, f)
    return y * fade

# ---------- SFX ----------
def tat():   # tiếng tát: "chát" sắc + da thịt + vang phòng ngắn
    t = np.arange(int(0.6 * SR)) / SR
    chat = bp(rng.standard_normal(len(t)), 1200, 9000) * np.exp(-t / 0.018)
    da = bp(rng.standard_normal(len(t)), 250, 1400) * np.exp(-t / 0.035) * 0.8
    tho = np.sin(2 * np.pi * (140 + 60 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.03) * 0.5
    x = chat + da + tho; x[:int(0.0015 * SR)] *= np.linspace(0, 1, int(0.0015 * SR))
    return hp(verb(x, 0.18, 0.6, 7000), 90)
def chieng():   # chiêng nhỏ báo khẩu dụ
    t = np.arange(int(3.2 * SR)) / SR; f0 = 196.0
    x = sum(a * np.sin(2 * np.pi * f0 * k * t + rng.uniform(0, 6)) * np.exp(-t / d) * (1 + 0.15 * np.sin(2 * np.pi * b * t))
            for k, a, d, b in [(1, 1, 1.6, 1.3), (1.48, .55, 1.1, 2.1), (2.01, .45, .9, .7), (2.66, .3, .6, 3), (3.42, .2, .4, 1.7), (4.4, .12, .25, 2.4)])
    x += bp(rng.standard_normal(len(t)), 800, 5000) * np.exp(-t / 0.01) * 0.4
    return hp(verb(x, 0.3, 2.0), 120, 3)
def chen():   # chén sứ đập xuống bàn gỗ
    t = np.arange(int(0.9 * SR)) / SR
    su = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) * a for f, a, d in [(2650, 1, .12), (3910, .6, .08), (5230, .4, .05), (6870, .25, .03)])
    go = bp(rng.standard_normal(len(t)), 150, 900) * np.exp(-t / 0.04) * 1.2
    clack = bp(rng.standard_normal(len(t)), 2000, 8000) * np.exp(-t / 0.006) * 0.8
    return hp(verb(su * 0.5 + go + clack, 0.15, 0.7), 90)
def cua():   # cửa gỗ lớn mở: kẽo kẹt + tiếng then
    t = np.arange(int(1.4 * SR)) / SR; f = 95 + 40 * np.sin(2 * np.pi * 0.9 * t) + rng.normal(0, 4, len(t))
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1; ken = bp(saw, 400, 1800) * np.minimum(1, t / 0.15) * np.exp(-t / 0.9) * 0.5
    then = bp(rng.standard_normal(len(t)), 200, 1500) * np.exp(-t / 0.05); then = np.roll(then, int(1.05 * SR)); then[:int(1.05 * SR)] = 0
    return hp(verb(ken + then * 0.9, 0.25, 1.2), 100)
def but():   # bút lông viết sổ
    t = np.arange(int(1.4 * SR)) / SR; x = bp(rng.standard_normal(len(t)), 2500, 7500)
    env = np.zeros(len(t))
    for s in [0.0, 0.22, 0.38, 0.62, 0.85, 1.02]:
        m = (t >= s) & (t < s + 0.14); env[m] = np.sin(np.pi * (t[m] - s) / 0.14) ** 2
    return x * env * 0.6
def buoc():   # bước chân trên gạch, đi xa dần
    n = int(1.8 * SR); y = np.zeros(n)
    for k, s in enumerate(np.arange(0, 1.6, 0.36)):
        t = np.arange(int(0.12 * SR)) / SR; x = bp(rng.standard_normal(len(t)), 300, 2500) * np.exp(-t / 0.02) * (1 - k * 0.15)
        o = int(s * SR); y[o:o + len(x)] += x
    return verb(y, 0.2, 0.8)
def hut():   # hít hơi sững sờ (cả điện)
    t = np.arange(int(0.7 * SR)) / SR; x = bp(rng.standard_normal(len(t)), 900, 4500)
    return x * np.sin(np.pi * np.minimum(1, t / 0.55)) ** 2 * np.exp(-t / 0.5) * 0.7
def nac():   # nấc nghẹn: hai nhịp hít giật
    n = int(1.2 * SR); y = np.zeros(n)
    for s, g in [(0.0, 1), (0.32, 0.8), (0.58, 0.6)]:
        t = np.arange(int(0.22 * SR)) / SR; f = 520 + 180 * t / 0.22
        v = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 + bp(rng.standard_normal(len(t)), 1200, 5000)
        x = v * np.sin(np.pi * t / 0.22) ** 3 * g; o = int(s * SR); y[o:o + len(x)] += x
    return hp(verb(y, 0.15, 0.6), 200)

if __name__ == '__main__':
    luu('nhac.wav', nhac(), 0.8)
    for ten, f, r in [('tat', tat, 0.25), ('chieng', chieng, 0.4), ('chen', chen, 0.3), ('cua', cua, 0.4), ('but', but, 0.5), ('buoc', buoc, 0.3), ('hut', hut, 0.5), ('nac', nac, 0.2)]:
        luu(f'sfx_{ten}.wav', st(f(), r))
    print('ok')
