# Nhạc nền nhẹ (mặc định 100 BPM, đổi bằng biến BPM), tươi sáng, bass gọn (không ồm): marimba + pluck + clap + hi-hat + shaker
import numpy as np, scipy.signal as sg, scipy.io.wavfile as wf, sys
import os
SR = 48000; BPM = float(os.environ.get('BPM', 100)); B = 60 / BPM; BAR = 4 * B
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 56.0
OUT = sys.argv[1] if len(sys.argv) > 1 else 'music_trek.wav'
rng = np.random.default_rng(7)
N = int(DUR * SR); L = np.zeros(N); R = np.zeros(N)
def hp(x, f, o=2): b, a = sg.butter(o, f / (SR / 2), 'high'); return sg.lfilter(b, a, x)
def lp(x, f, o=2): b, a = sg.butter(o, f / (SR / 2)); return sg.lfilter(b, a, x)
def bp(x, lo, hi): b, a = sg.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return sg.lfilter(b, a, x)
def put(x, t, g=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N: return
    x = x[:N - i]
    L[i:i + len(x)] += x * g * (1 - max(0, pan)); R[i:i + len(x)] += x * g * (1 + min(0, pan))
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
# Nhạc cụ
def kick():
    t = tt(0.22); f = 55 + 75 * np.exp(-t / 0.03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.07) + hp(rng.standard_normal(len(t)), 2000) * np.exp(-t / 0.004) * 0.25
def clap():
    t = tt(0.25); n = bp(rng.standard_normal(len(t)), 900, 7000)
    e = sum(np.exp(-np.clip(t - d, 0, None) / 0.012) * (t >= d) for d in (0, 0.011, 0.022)) * 0.5 + np.exp(-t / 0.07) * 0.6
    return n * e + np.sin(2 * np.pi * 210 * t) * np.exp(-t / 0.04) * 0.25
def hat(open_=False):
    t = tt(0.25 if open_ else 0.06); return hp(rng.standard_normal(len(t)), 7500, 4) * np.exp(-t / (0.08 if open_ else 0.015))
def shaker():
    t = tt(0.08); return bp(rng.standard_normal(len(t)), 4000, 11000) * np.sin(np.pi * t / 0.08) ** 2
def marimba(m, d=0.5):
    t = tt(d); f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.03)) * np.exp(-t / 0.22) * np.minimum(1, t / 0.002)
def pluck(m, d=0.35):
    t = tt(d); f = hz(m); x = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.3 for k in range(1, 7))
    return lp(x, 3500) * np.exp(-t / 0.12) * np.minimum(1, t / 0.003)
def bass(m, d):
    t = tt(d); f = hz(m)
    x = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * 2 * f * t) + 0.2 * np.sin(2 * np.pi * 3 * f * t)
    return lp(x, 700) * np.exp(-t / 0.25) * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.02)
def pad(ms, d):
    t = tt(d); x = sum(np.sin(2 * np.pi * hz(m) * t + rng.uniform(0, 6)) + 0.3 * np.sin(2 * np.pi * hz(m) * 2.003 * t) for m in ms)
    return lp(x, 2500) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)
# Hợp âm A – E – F#m – D (I–V–vi–IV), giọng La trưởng
CH = [(57, [69, 73, 76]), (52, [68, 71, 76]), (54, [69, 73, 78]), (50, [69, 74, 78])]
MEL = [[76, None, 78, 76, None, 73, None, 71], [71, None, None, 73, 76, None, 71, None],
       [73, None, 76, 78, None, 81, None, 78], [78, None, 76, None, 74, None, 73, None]]
nbars = int(np.ceil(DUR / BAR))
for bar in range(nbars):
    t0 = bar * BAR; root, tri = CH[bar % 4]; sec = bar // 4  # mỗi 4 ô nhịp là 1 đoạn
    # trống: kick 1 & 3 + nốt móc, clap 2 & 4, hat móc, shaker 16
    for k in (0, 2, 2.5) if bar % 2 else (0, 1.75, 2):
        put(kick(), t0 + k * B, 0.38)
    for k in (1, 3): put(clap(), t0 + k * B, 0.3, 0.05)
    for k in range(4): put(hat(open_=True), t0 + k * B + B / 2, 0.20, 0.25)   # hat mở ở phách nghịch
    for k in range(8): put(hat(), t0 + k * B / 2, 0.11, 0.3)                  # hat đóng nốt móc
    for k in range(8): put(shaker(), t0 + k * B / 2, 0.06, -0.3)
    # bass ngắn, nảy (không ngân dài để tránh ồm)
    for k, d in ((0, 0.75), (0.75, 0.5), (1.5, 0.4), (2, 0.75), (2.75, 0.5), (3.5, 0.4)):
        put(bass(root - 12 + (12 if k in (1.5, 3.5) else 0), d * B), t0 + k * B, 0.26)
    # pad nhẹ làm nền
    put(pad(tri, BAR), t0, 0.06, 0)
    # marimba rải hợp âm 8 nốt mỗi ô nhịp
    arp = [tri[0], tri[1], tri[2], tri[1] + 12, tri[2], tri[1], tri[0] + 12, tri[2]]
    for k, m in enumerate(arp): put(marimba(m, 0.45), t0 + k * B / 2, 0.26, -0.35 if k % 2 else 0.35)
    # giai điệu pluck từ đoạn 2 trở đi (tạo độ lên)
    if sec >= 1:
        for k, m in enumerate(MEL[bar % 4]):
            if m is not None: put(pluck(m, 0.4), t0 + k * B / 2, 0.22, 0.1)
x = np.stack([L, R], 1)
# Bus: cắt rung dưới 70 Hz, giảm nhẹ 150–300 Hz (chống ồm), nâng sáng 8 kHz
x = hp(x.T, 70, 3).T
b, a = sg.iirpeak(220 / (SR / 2), 1.2); mud = sg.lfilter(b, a, x, axis=0); x = x - 0.3 * mud
air = hp(x.T, 6000).T; x = x + 0.25 * air
fade = np.ones(N); fl = int(1.5 * SR); fade[-fl:] = np.linspace(1, 0, fl); x *= fade[:, None]
x = x / np.abs(x).max() * 0.89
wf.write(OUT, SR, (x * 32767).astype(np.int16)); print('ok', OUT, DUR)
