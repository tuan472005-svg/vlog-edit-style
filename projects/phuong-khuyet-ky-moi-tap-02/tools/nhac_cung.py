# Nhạc nền cổ trang cung đấu, đổi theo không khí từng cảnh (không phải một bản chạy suốt).
# Âm giai ngũ cung D-F-G-A-C (tâm D cho căng/u tối, tâm F cho dịu nhẹ) để các đoạn nối nhau không lệch giọng.
# Nhạc cụ tổng hợp: đàn tranh (gảy), nhị (kéo, rung), sáo, pad, trống trận (không sub), mõ, cồng; vang điện.
#
# Dùng: python3 tools/nhac_cung.py <nhac.json> <loi.json> <src/thoigian.ts> <ra.wav>
#   nhac.json: [{"tu": "0" | "T:S4_0:-0.6" | "E:S16_2:0.45", "kieu": "gaycan", "a": 0.3, "b": 1.0}, ...]
#   kieu: gaycan (gay cấn, nhanh) · hungtrang (trang nghiêm hùng tráng, intro) · cang (căng dần) · trangnghiem (khẩu dụ)
#         bian (bình thường, hơi bí ẩn) · utoi (u tối, dồn dần) · diunhe (dịu nhẹ) · treo (lửng lơ, kết)
#   a, b: cường độ đầu/cuối đoạn (0..1) — tăng mật độ trống, đàn, độ rung.
#   kieu "cu" + "tep": lấy nguyên nhạc nền cũ (bản đầu, am_thanh.py) ở đúng khoảng thời gian đó, giữ độ to gốc —
#   người dùng thích nhạc cũ cho đoạn yên ả (chưa xảy ra chuyện gì), nhạc mới cho đoạn dồn dập/cao trào.
# Độ to mỗi kiểu (LUFS) đã là mức cuối cùng; KHÔNG chuẩn hóa lại cả bài, chỉ alimiter 0.89.
import json, re, sys, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, fftconvolve, lfilter

SR = 48000
rng = np.random.default_rng(11)
N = {'C3': 130.81, 'D3': 146.83, 'F3': 174.61, 'G3': 196.0, 'A3': 220.0, 'Ab3': 207.65, 'Bb3': 233.08,
     'C4': 261.63, 'D4': 293.66, 'Eb4': 311.13, 'F4': 349.23, 'G4': 392.0, 'A4': 440.0, 'Bb4': 466.16,
     'C5': 523.25, 'D5': 587.33, 'F5': 698.46, 'G5': 783.99, 'A5': 880.0, 'C6': 1046.5, 'D6': 1174.66}

def sos(kind, f, order=2): return butter(order, f, kind, fs=SR, output='sos')
def loc(x, kind, f, order=2): return sosfilt(sos(kind, f, order), x)
def bq(x, loai, f0, g, q=0.9):   # biquad RBJ: 'peak' hoặc 'shelf' (cao)
    A = 10 ** (g / 40); w = 2 * np.pi * f0 / SR; al = np.sin(w) / (2 * q); c = np.cos(w)
    if loai == 'peak':
        b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]
    else:
        sA = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) + (A - 1) * c + sA), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - sA)]
        a = [(A + 1) - (A - 1) * c + sA, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - sA]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)

# ---------- nhạc cụ (trả về mono) ----------
def zheng(f, vel=0.6, dai=1.6, bend=True):
    n = int(dai * SR); t = np.arange(n) / SR
    fb = f * (1 - (0.012 * np.exp(-t / 0.05) if bend else 0))       # nhấn dây: cao độ trượt nhẹ lúc gảy
    ph = 2 * np.pi * np.cumsum(fb) / SR
    x = np.zeros(n)
    for h in range(1, 15):
        x += (0.93 ** h) / h ** 0.45 * np.sin(h * ph * (1 + 0.0007 * h * h)) * np.exp(-t * (1.3 + 0.45 * h))
    k = int(0.004 * SR); x[:k] += loc(rng.standard_normal(k), 'hp', 2500) * 0.5 * np.linspace(1, 0, k)
    x[:int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
    return vel * x

def erhu(f, dai, vel=0.35, rung=1.0, tremolo=0.0, truot=0.0):
    n = int(dai * SR); t = np.arange(n) / SR
    vib = 1 + rung * 0.006 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.25) / 0.4, 0, 1)
    fb = f * vib * (1 + truot * np.exp(-t / 0.12))
    ph = 2 * np.pi * np.cumsum(fb) / SR
    x = sum((1 / h) * np.sin(h * ph) for h in range(1, 13))
    x = loc(loc(x, 'bp', [500, 3200]), 'hp', 200)
    env = np.clip(t / 0.18, 0, 1) * np.clip((dai - t) / 0.25, 0, 1)
    if tremolo: env *= 1 - tremolo * 0.5 * (1 + np.sin(2 * np.pi * 11 * t))
    return vel * x * env

def sao(f, dai, vel=0.3):
    n = int(dai * SR); t = np.arange(n) / SR
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.005 * np.sin(2 * np.pi * 5 * t) * np.clip((t - 0.3) / 0.5, 0, 1))) / SR
    x = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
    x += 0.08 * loc(rng.standard_normal(n), 'bp', [f * 1.5, min(f * 6, 16000)])
    env = np.clip(t / 0.12, 0, 1) * np.clip((dai - t) / 0.3, 0, 1)
    return vel * x * env

def pad(fs, dai, vel=0.12, sang=1400):
    n = int(dai * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for f in fs:
        for d in (-0.004, 0, 0.005):
            ph = 2 * np.pi * f * (1 + d) * t + rng.uniform(0, 6.28)
            x += sum(np.sin(h * ph) / h for h in range(1, 7))
    x = loc(loc(x, 'lp', sang), 'hp', 110)
    env = np.clip(t / 1.2, 0, 1) * np.clip((dai - t) / 1.2, 0, 1)
    return vel * x * env / len(fs)

def trong(vel=0.8, f0=96):
    n = int(0.9 * SR); t = np.arange(n) / SR
    f = f0 + 34 * np.exp(-t / 0.04); ph = 2 * np.pi * np.cumsum(f) / SR
    x = 0.6 * np.sin(ph) * np.exp(-t / 0.14) + 0.5 * np.sin(2.03 * ph) * np.exp(-t / 0.08) + 0.3 * np.sin(3.1 * ph) * np.exp(-t / 0.05)
    x += 0.8 * loc(rng.standard_normal(n), 'bp', [900, 5000]) * np.exp(-t / 0.014)
    return 0.7 * vel * loc(x, 'hp', 85)

def trong_nho(vel=0.5):
    n = int(0.25 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * (220 + 80 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.06) + 0.6 * loc(rng.standard_normal(n), 'bp', [1500, 6000]) * np.exp(-t / 0.015)
    return vel * loc(x, 'hp', 150)

def bat(vel=0.3, dai=0.9):   # chũm chọe
    n = int(dai * SR); t = np.arange(n) / SR
    x = loc(rng.standard_normal(n), 'bp', [3000, 12000]) * np.exp(-t / (dai / 3))
    x += sum(0.15 * np.sin(2 * np.pi * f * t) for f in (3150, 4420, 5830, 7310)) * np.exp(-t / (dai / 4))
    return vel * x * np.clip(t / 0.002, 0, 1)

def mo(vel=0.35):
    n = int(0.15 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 950 * t) * np.exp(-t / 0.025) + 0.5 * np.sin(2 * np.pi * 1630 * t) * np.exp(-t / 0.015)
    return vel * x

def cong(vel=0.5, dai=4.0):
    n = int(dai * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for f, a, d in [(196, 1, 2.6), (263, .7, 2.0), (342, .6, 1.6), (455, .45, 1.2), (598, .35, .9), (811, .25, .7)]:
        x += a * np.sin(2 * np.pi * f * t * (1 - 0.004 * np.exp(-t / 0.5))) * np.exp(-t / d)
    x *= np.clip(t / 0.03, 0, 1) * (1 + 0.3 * np.clip(t / 0.4, 0, 1))
    return vel * loc(x, 'hp', 120) / 2.5

# ---------- đặt nốt ----------
class Ranh:
    def __init__(s, dai): s.n = int(dai * SR) + SR * 5; s.L = np.zeros(s.n); s.R = np.zeros(s.n)
    def dat(s, x, t, pan=0.0):
        i = int(t * SR)
        if i >= s.n or i < 0: return
        x = x[: s.n - i]; l, r = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
        s.L[i:i + len(x)] += l * x; s.R[i:i + len(x)] += r * x

def cuong(a, b, t, dai): return a + (b - a) * min(1, max(0, t / max(dai, 0.01)))

# ---------- các kiểu nhạc ----------
def gaycan(dai, a=1, b=1):
    R = Ranh(dai); bpm = 138; q = 60 / bpm; s16 = q / 4; bar = 4 * q
    ost = ['D4', 'A4', 'D5', 'A4', 'C5', 'A4', 'G4', 'A4', 'D4', 'A4', 'F5', 'A4', 'D5', 'C5', 'A4', 'G4']
    dong = [('D5', 2), ('C5', 1), ('F5', 1), ('D5', 2), ('A4', 2)]
    t = 0; k = 0; j = 0
    while t < dai:
        c = cuong(a, b, t, dai)
        for i in range(16):
            tt = t + i * s16
            R.dat(zheng(N[ost[i]], 0.32 + (0.18 if i % 4 == 0 else 0), 0.5, bend=False), tt, -0.35)
            if i in (0, 3, 6, 8, 10) or (c > 0.6 and i in (12, 13, 14, 15)) or (i == 4 and k % 2):
                R.dat(trong(0.85 if i in (0, 8) else 0.55), tt, 0.0)
            if i % 2 == 1: R.dat(mo(0.16), tt, 0.4)
            if i in (4, 12): R.dat(trong_nho(0.45), tt, -0.15)
            if i == 0: R.dat(bat(0.22 + 0.1 * c, 1.1), tt, 0.5)
            elif i % 4 == 2: R.dat(bat(0.07, 0.25), tt, 0.55)
        if k % 2 == 0:
            n, nb = dong[j % len(dong)]; R.dat(erhu(N[n], nb * bar * 0.98, 0.3, tremolo=0.35 * c), t, 0.4); j += 1 if nb == 2 else 0
        R.dat(pad([N['D3'], N['A3']], bar * 1.05, 0.08, 900), t, 0)
        t += bar; k += 1
    return R

def hungtrang(dai, a=1, b=1):
    R = Ranh(dai); bpm = 80; q = 60 / bpm; bar = 4 * q
    hop = [['D3', 'A3', 'D4', 'F4'], ['F3', 'C4', 'F4', 'A4'], ['C3', 'G3', 'C4', 'D4'], ['D3', 'A3', 'D4', 'A4']]
    giai = [('A4', 1), ('C5', .5), ('D5', .5), ('F5', 1), ('D5', 1), ('C5', 1), ('A4', 1), ('G4', 1), ('A4', 1),
            ('D5', 1.5), ('C5', .5), ('A4', 1), ('G4', 1), ('F4', 1), ('G4', 1), ('A4', 2)]
    t = 0; k = 0; gi = 0; tg = 0
    R.dat(cong(0.55), 0, 0)
    while t < dai:
        h = hop[k % 4]
        if k % 4 == 0 and k: R.dat(cong(0.4), t, 0)
        if k % 2 == 0: R.dat(bat(0.2, 1.6), t, 0.5)
        for be in range(4):
            if be in (0, 2): R.dat(trong(0.85 if be == 0 else 0.6, 90), t + be * q, 0)
            if be == 3 and k % 2: R.dat(trong(0.45, 110), t + be * q + q / 2, 0)
        for i in range(8):
            R.dat(zheng(N[h[i % 4]] * (2 if i >= 4 else 1), 0.3, 1.4), t + i * q / 2, -0.4)
        R.dat(pad([N[h[0]], N[h[1]], N[h[2]]], bar * 1.1, 0.11), t, 0)
        t += bar; k += 1
    t = bar  # giai điệu nhị vào từ ô nhịp 2
    while t < dai - 1:
        n, d = giai[gi % len(giai)]; R.dat(erhu(N[n], d * q * 0.97, 0.3, truot=0.01), t, 0.35); t += d * q; gi += 1
    return R

def cang(dai, a=0.3, b=1):
    R = Ranh(dai); bpm = 104; q = 60 / bpm; bar = 4 * q
    ost = ['D4', 'D4', 'A4', 'D4', 'F4', 'D4', 'A4', 'C5']
    t = 0; k = 0
    while t < dai:
        c = cuong(a, b, t, dai)
        R.dat(trong(0.6 + 0.3 * c, 88), t, 0); R.dat(trong(0.4 + 0.3 * c, 88), t + q * 0.5, 0)
        if c > 0.55: R.dat(trong(0.5, 100), t + 2 * q, 0); R.dat(trong(0.4, 100), t + 2.5 * q, 0)
        if c > 0.8:
            for i in range(4): R.dat(trong_nho(0.35), t + (i + 0.5) * q, 0.2)
        if c > 0.5:
            for i in range(8): R.dat(bat(0.05 + 0.05 * c, 0.2), t + i * q / 2, 0.55)
        step = q / 4 if c > 0.65 else q / 2
        i = 0; tt = t
        while tt < t + bar - 1e-6:
            R.dat(zheng(N[ost[i % 8]], 0.22 + 0.15 * c, 0.6, bend=False), tt, -0.35); i += 1; tt += step
        R.dat(erhu(N['A4'] if k % 4 < 2 else N['Bb4'], bar, 0.12 + 0.18 * c, tremolo=0.2 + 0.6 * c), t, 0.4)
        R.dat(pad([N['D3'], N['A3']], bar * 1.05, 0.1, 800), t, 0)
        t += bar; k += 1
    return R

def trangnghiem(dai, a=1, b=1):
    R = Ranh(dai); bpm = 66; q = 60 / bpm; bar = 4 * q
    R.dat(cong(0.6, 5), 0, 0)
    hop = [['D3', 'A3', 'D4'], ['F3', 'C4', 'F4'], ['G3', 'D4', 'G4'], ['D3', 'A3', 'D4']]
    giai = [('D4', 2), ('F4', 1), ('G4', 1), ('A4', 3), ('G4', 1), ('F4', 2), ('D4', 2)]
    t = 0; k = 0
    while t < dai:
        h = hop[k % 4]
        R.dat(trong(0.7, 84), t, 0); R.dat(trong(0.35, 84), t + 2 * q, 0)
        if k % 2 == 0: R.dat(bat(0.12, 1.8), t, 0.5)
        for be in range(4): R.dat(mo(0.2), t + be * q, 0.3)
        R.dat(pad([N[x] for x in h], bar * 1.1, 0.12, 1000), t, 0)
        for i, x in enumerate(h): R.dat(zheng(N[x] * 2, 0.22, 2.0), t + i * 0.09, -0.4)
        t += bar; k += 1
    t = q * 2; gi = 0
    while t < dai - 1:
        n, d = giai[gi % len(giai)]; R.dat(erhu(N[n], d * q * 0.97, 0.26), t, 0.35); t += d * q; gi += 1
    return R

def bian(dai, a=1, b=1):
    R = Ranh(dai); bpm = 88; q = 60 / bpm; bar = 4 * q
    nots = ['D4', 'F4', 'G4', 'A4', 'C5', 'D5', 'A4', 'G4']
    t = 0; k = 0
    while t < dai:
        R.dat(pad([N['D3'], N['A3'], N['C4']], bar * 1.1, 0.11, 700), t, 0)
        for be in range(4):
            R.dat(zheng(N['D3'], 0.28, 0.35, bend=False), t + be * q, -0.2)          # nhịp gảy trầm, ngắt tiếng
            if be in (1, 3): R.dat(mo(0.14), t + be * q, 0.45)
        for i in range(rng.integers(2, 4)):
            R.dat(zheng(N[nots[rng.integers(0, 8)]] * (2 if rng.random() < 0.3 else 1), 0.26, 2.0), t + rng.integers(0, 8) * q / 2, -0.5 + rng.random())
        if k % 4 == 2: R.dat(erhu(N['A4'], bar * 1.5, 0.14, truot=-0.02), t, 0.4)
        t += bar; k += 1
    return R

def utoi(dai, a=0.3, b=1):
    R = Ranh(dai); bpm = 96; q = 60 / bpm; bar = 4 * q
    ost = ['D3', 'F3', 'D3', 'G3', 'D3', 'Ab3', 'D3', 'F3']
    t = 0; k = 0
    while t < dai:
        c = cuong(a, b, t, dai)
        R.dat(trong(0.65 + 0.25 * c, 82), t, 0); R.dat(trong(0.45 + 0.25 * c, 82), t + q * 0.45, 0)
        if c > 0.5: R.dat(trong(0.55, 92), t + 2 * q, 0)
        if c > 0.75:
            for i in range(8): R.dat(trong(0.28 + 0.1 * (i % 2 == 0), 105), t + i * q / 2, 0)
            R.dat(bat(0.25, 1.2), t, 0.5)
        if c > 0.45:
            for i in range(8): R.dat(bat(0.04 + 0.05 * c, 0.18), t + i * q / 2 + q / 4, 0.55)
        step = q / 4 if c > 0.7 else q / 2
        i = 0; tt = t
        while tt < t + bar - 1e-6:
            R.dat(zheng(N[ost[i % 8]], 0.24 + 0.14 * c, 0.5, bend=False), tt, -0.3); i += 1; tt += step
        R.dat(pad([N['D3'], N['Ab3']], bar * 1.05, 0.12, 600), t, 0)
        R.dat(erhu(N['D4'], bar, 0.1 + 0.16 * c, tremolo=0.3 + 0.6 * c), t, 0.35)
        if c > 0.6: R.dat(erhu(N['Eb4'], bar, 0.08 + 0.12 * c, tremolo=0.6), t, 0.5)
        t += bar; k += 1
    return R

def diunhe(dai, a=1, b=1):
    R = Ranh(dai); bpm = 72; q = 60 / bpm; bar = 4 * q
    rai = [['F3', 'C4', 'F4', 'A4', 'C5', 'A4', 'F4', 'C4'], ['D3', 'A3', 'D4', 'F4', 'A4', 'F4', 'D4', 'A3'],
           ['C3', 'G3', 'C4', 'D4', 'G4', 'D4', 'C4', 'G3'], ['F3', 'C4', 'F4', 'G4', 'A4', 'G4', 'F4', 'C4']]
    giai = [('A4', 1.5), ('C5', .5), ('D5', 1), ('C5', 1), ('A4', 2), ('G4', 1), ('F4', 1), ('G4', 1.5), ('A4', .5), ('C5', 2), ('A4', 2)]
    t = 0; k = 0
    while t < dai:
        r = rai[k % 4]
        for i in range(8): R.dat(zheng(N[r[i]], 0.24, 1.8), t + i * q / 2, -0.35)
        R.dat(pad([N[r[0]], N[r[1]], N[r[3]]], bar * 1.1, 0.08, 1600), t, 0)
        t += bar; k += 1
    t = q; gi = 0
    while t < dai - 1:
        n, d = giai[gi % len(giai)]; R.dat(sao(N[n] * 2, d * q * 0.95, 0.16), t, 0.3); t += d * q; gi += 1
    return R

def treo(dai, a=0.4, b=1):
    R = Ranh(dai); bpm = 70; q = 60 / bpm; bar = 4 * q
    R.dat(trong(0.9, 80), 0, 0); R.dat(cong(0.35), 0.05, 0)
    t = 0; k = 0
    while t < dai:
        c = cuong(a, b, t, dai)
        R.dat(pad([N['D3'], N['A3'], N['Eb4']], bar * 1.1, 0.1 + 0.05 * c, 900), t, 0)
        R.dat(erhu(N['A4'], bar, 0.08 + 0.12 * c, tremolo=0.3 + 0.5 * c), t, 0.4)
        for i in range(2): R.dat(zheng(N[['D6', 'A5', 'C6'][rng.integers(0, 3)]], 0.18, 2.5), t + rng.integers(0, 8) * q / 2, -0.5 + rng.random())
        R.dat(trong(0.5 + 0.3 * c, 84), t, 0); R.dat(bat(0.06 + 0.12 * c, 1.8), t, 0.45)
        if c > 0.6: R.dat(trong(0.4, 84), t + q * 0.5, 0)
        t += bar; k += 1
    return R

KIEU = dict(gaycan=(gaycan, -14.8), hungtrang=(hungtrang, -15.3), cang=(cang, -16.3), trangnghiem=(trangnghiem, -16.8),
            bian=(bian, -17.8), utoi=(utoi, -16.3), diunhe=(diunhe, -18.8), treo=(treo, -17.8))

# ---------- mốc thời gian: chép đúng cách tính của src/thoigian.ts ----------
def moc(loi, ts):
    s = open(ts).read()
    so = lambda ten: float(re.search(ten + r' = ([\d.]+)', s).group(1))
    if 'canh.json' in s:   # Tập 2 trở đi: thứ tự câu + nhịp im lấy từ src/canh.json, nghỉ riêng (nghi) cộng thêm vào GIUA_CAU
        import os
        C = json.load(open(os.path.join(os.path.dirname(ts), 'canh.json'))); L = {x['ten']: x for x in loi}
        t, truoc, M = so('BAT_DAU'), '', {}
        for c in C['chuoi']:
            dai = c['im'] if c.get('im') else L[c['key']]['dai']
            if truoc and c['canh'] != truoc: t += so('GIUA_CANH')
            M[c['key']] = (t, t + dai); t += dai + so('GIUA_CAU') + (c.get('nghi') or 0); truoc = c['canh']
        return M, M[C['chuoi'][-1]['key']][1] + so('CUOI')
    nghi = {a: float(b) for a, b in re.findall(r'(S\d+_\d+): ([\d.]+)', s.split('const NGHI')[1].split('};')[0])}
    so = lambda ten: float(re.search(ten + r' = ([\d.]+)', s).group(1))
    t, truoc, M = so('BAT_DAU'), '', {}
    for x in loi:
        if truoc and x['canh'] != truoc: t += so('GIUA_CANH')
        M[x['ten']] = (t, t + x['dai']); t += x['dai'] + nghi.get(x['ten'], so('GIUA_CAU')); truoc = x['canh']
    return M, M[loi[-1]['ten']][1] + so('CUOI')

def giai_moc(e, M):
    if e in ('0', 0): return 0.0
    k, ten, d = e.split(':'); return M[ten][0 if k == 'T' else 1] + float(d)

if __name__ == '__main__':
    cue, loi, ts, ra = sys.argv[1:5]
    M, TONG = moc(json.load(open(loi)), ts)
    C = json.load(open(cue))
    ds = [(giai_moc(c['tu'], M), c) for c in C]
    meter = pyln.Meter(SR); XF = 0.8
    L = np.zeros(int((TONG + 2) * SR)); Rr = np.zeros_like(L)
    for i, (a, c) in enumerate(ds):
        b = ds[i + 1][0] if i + 1 < len(ds) else TONG + 1
        dai = b - a + XF
        if c['kieu'] == 'cu':
            cu, sr0 = sf.read(c['tep']); assert sr0 == SR
            s0 = int(max(0, a - XF / 2) * SR); idx = (np.arange(int(dai * SR)) + s0) % len(cu)
            x = cu[idx] if cu.ndim == 2 else np.stack([cu[idx], cu[idx]], 1)
            lufs = None
        else:
            f, lufs = KIEU[c['kieu']]
            R = f(dai, c.get('a', 1), c.get('b', 1))
            x = np.stack([R.L, R.R], 1)[: int(dai * SR)]
        if lufs is not None:
            # vang điện
            ir_n = int(1.9 * SR); ir = rng.standard_normal((ir_n, 2)) * np.exp(-np.arange(ir_n) / SR / 0.45)[:, None]
            ir[:, 0] = loc(ir[:, 0], 'lp', 6000); ir[:, 1] = loc(ir[:, 1], 'lp', 6000)
            wet = np.stack([fftconvolve(x[:, j], ir[:, j])[: len(x)] for j in range(2)], 1)
            x = x + 0.22 * wet / np.max(np.abs(wet)) * np.max(np.abs(x))
            # EQ chống ồm: cắt dưới 60 Hz, giảm 250 Hz
            for j in range(2):
                x[:, j] = bq(bq(loc(x[:, j], 'hp', 75), 'peak', 250, -4.5, 1.0), 'shelf', 3500, 5)
            x = x * 10 ** ((lufs - meter.integrated_loudness(x)) / 20)
        n = len(x); fi = int(XF * SR)
        env = np.ones(n)
        if i > 0: env[:fi] = np.sin(np.linspace(0, np.pi / 2, fi)) ** 2
        env[-fi:] *= np.cos(np.linspace(0, np.pi / 2, fi)) ** 2
        s0 = int(max(0, a - (XF / 2 if i else 0)) * SR)
        m = min(n, len(L) - s0)
        L[s0:s0 + m] += x[:m, 0] * env[:m]; Rr[s0:s0 + m] += x[:m, 1] * env[:m]
        print(f"{a:7.2f}–{b:7.2f}  {c['kieu']:11} a={c.get('a', 1)} b={c.get('b', 1)}  LUFS {meter.integrated_loudness(x):.1f}")
    y = np.stack([L, Rr], 1)[: int(TONG * SR)]
    sf.write(ra, y.astype(np.float32), SR)
    print('xong', ra, round(TONG, 1), 's', 'LUFS', round(meter.integrated_loudness(y), 1))
