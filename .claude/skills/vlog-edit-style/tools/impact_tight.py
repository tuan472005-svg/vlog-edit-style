# Impact gọn cho hook: thump ngắn 60–110 Hz + tiếng "chát" dải giữa + đuôi vang sáng; cắt hẳn dưới 45 Hz để không ồm
import numpy as np, scipy.signal as sg, scipy.io.wavfile as wf, sys
SR = 48000; rng = np.random.default_rng(3)
def hp(x, f, o=2): b, a = sg.butter(o, f / (SR / 2), 'high'); return sg.lfilter(b, a, x)
def bp(x, lo, hi): b, a = sg.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return sg.lfilter(b, a, x)
t = np.arange(int(0.9 * SR)) / SR
f = 60 + 90 * np.exp(-t / 0.025)
thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09)
snap = bp(rng.standard_normal(len(t)), 800, 6000) * np.exp(-t / 0.035) * 0.8
body = np.sin(2 * np.pi * 180 * t) * np.exp(-t / 0.06) * 0.35
ir = rng.standard_normal(int(0.7 * SR)) * np.exp(-np.arange(int(0.7 * SR)) / SR / 0.15); ir = hp(ir, 600)
dry = thump + snap + body
wet = sg.fftconvolve(snap + body, ir)[:len(t)]; wet /= np.abs(wet).max() + 1e-9
x = hp(dry + 0.18 * wet, 45, 3)
d = int(0.010 * SR); l = x; r = np.concatenate([np.zeros(d), x])[:len(x)] * 0.4 + x * 0.6
y = np.stack([l, r], 1); y = y / np.abs(y).max() * 0.95
wf.write(sys.argv[1], SR, (y * 32767).astype(np.int16)); print('ok')
