# Real-ESRGAN realesr-general-x4v3 (SRVGGNetCompact) on CPU: video chunk -> 1080x1920 frames -> mp4
import os, sys, subprocess, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
src, t0, t1, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
W, H = 352, 624
class SRVGG(nn.Module):
    def __init__(s, nf=64, nc=32, up=4):
        super().__init__(); s.up = up
        L = [nn.Conv2d(3, nf, 3, 1, 1), nn.PReLU(nf)]
        for _ in range(nc): L += [nn.Conv2d(nf, nf, 3, 1, 1), nn.PReLU(nf)]
        L += [nn.Conv2d(nf, 3 * up * up, 3, 1, 1)]
        s.body = nn.ModuleList(L); s.ps = nn.PixelShuffle(up)
    def forward(s, x):
        o = x
        for m in s.body: o = m(o)
        return s.ps(o) + F.interpolate(x, scale_factor=s.up, mode='nearest')
m = SRVGG(); sd = torch.load(os.environ.get('ESRGAN_MODEL', 'realesr-general-x4v3.pth'), map_location='cpu')
m.load_state_dict(sd.get('params', sd)); m.eval(); torch.set_num_threads(4)
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', str(t0), '-to', str(t1), '-i', src,
    '-vf', f'crop={W}:{H}:(iw-{W})/2:0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W*4}x{H*4}', '-r', '30', '-i', '-',
    '-ss', '0', '-t', str(t1 - t0), '-i', src if False else '/dev/null'] if False else
    ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W*4}x{H*4}', '-r', '30', '-i', '-',
     '-vf', 'scale=1080:1920:flags=lanczos', '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
n = 0
with torch.inference_mode():
    while True:
        b = dec.stdout.read(W * H * 3)
        if len(b) < W * H * 3: break
        x = torch.from_numpy(np.frombuffer(b, np.uint8).reshape(H, W, 3).copy()).permute(2, 0, 1)[None].float() / 255
        y = m(x).clamp(0, 1)[0].permute(1, 2, 0).mul(255).round().byte().numpy()
        enc.stdin.write(y.tobytes()); n += 1
        if n % 60 == 0: print(out, n, flush=True)
enc.stdin.close(); enc.wait(); print('done', out, n, flush=True)
