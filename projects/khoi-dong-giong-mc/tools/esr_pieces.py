# Nâng chất lượng đúng từng shot trong plan (chỉ các frame thật sự dùng), nạp model 1 lần
# lọc nhiễu thời gian -> Real-ESRGAN x4 (bf16/AMX) -> 2560x1440, trộn 70% ESRGAN + 30% lanczos/unsharp -> cân màu -> x264 CRF 12
import sys, os, json, subprocess, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
sys.path.insert(0, os.path.dirname(__file__)); from plan import SCENES
P = '/home/user/editor/project4'; OUT = f'{P}/up'; os.makedirs(OUT, exist_ok=True)
OW, OH = 2560, 1440; MIX = 0.7; FPS = 30
GRADE = "colorchannelmixer=gg=1.022:bb=0.99,curves=all='0/0 0.25/0.23 0.75/0.78 1/1',eq=saturation=1.08"
class SRVGG(nn.Module):
    def __init__(s, nf=64, nc=32, up=4):
        super().__init__(); s.up = up
        L = [nn.Conv2d(3, nf, 3, 1, 1), nn.PReLU(nf)]
        for _ in range(nc): L += [nn.Conv2d(nf, nf, 3, 1, 1), nn.PReLU(nf)]
        L += [nn.Conv2d(nf, 3 * up * up, 3, 1, 1)]
        s.body = nn.ModuleList(L); s.ps = nn.PixelShuffle(up)
torch.set_num_threads(4)
m = SRVGG(); sd = torch.load(f'{P}/../project2/models/realesr-general-x4v3.pth', map_location='cpu')
m.load_state_dict(sd.get('params', sd)); m.eval(); m = m.to(torch.bfloat16).to(memory_format=torch.channels_last)
k = torch.tensor([1, 4, 6, 4, 1], dtype=torch.float32); k = (k[:, None] * k[None, :]); k = (k / k.sum())[None, None].repeat(3, 1, 1, 1)
def unsharp(z, amt=0.6): return z + amt * (z - F.conv2d(F.pad(z, (2, 2, 2, 2), mode='replicate'), k, groups=3))
pieces = [p for s in SCENES for p in s['pieces']]
order = sorted(range(len(pieces)), key=lambda i: 0 if len(sys.argv) < 2 else (i not in map(int, sys.argv[1].split(','))))
for i in order:
    c, a, b, sp, z = pieces[i]; out = f'{OUT}/p{i:02d}.mp4'
    if os.path.exists(out): continue
    n = round((b - a) / sp * FPS); src = f'{P}/src/{c}.mp4'
    st = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', src], capture_output=True, text=True).stdout)['streams'][0]
    W, H = st['width'], st['height']
    vf = (f'setpts=PTS/{sp},' if sp != 1 else '') + 'fps=30,hqdn3d=1:1:4:4'
    dec = subprocess.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-ss', f'{a}', '-t', f'{b - a + 0.2}', '-i', src, '-vf', vf, '-frames:v', str(n),
                            '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, stdin=subprocess.DEVNULL)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{OW}x{OH}', '-r', '30', '-i', '-',
                            '-vf', GRADE, '-c:v', 'libx264', '-crf', '12', '-preset', 'medium', '-pix_fmt', 'yuv420p', out + '.tmp.mp4'], stdin=subprocess.PIPE)
    cnt = 0
    with torch.inference_mode():
        while True:
            buf = dec.stdout.read(W * H * 3)
            if len(buf) < W * H * 3: break
            x = torch.from_numpy(np.frombuffer(buf, np.uint8).reshape(H, W, 3).copy()).permute(2, 0, 1)[None].float() / 255
            o = x.to(torch.bfloat16).contiguous(memory_format=torch.channels_last)
            for layer in m.body: o = layer(o)
            y = m.ps(o.float()) + F.interpolate(x, scale_factor=4, mode='nearest')
            y = F.interpolate(y.clamp(0, 1), size=(OH, OW), mode='bicubic', antialias=True, align_corners=False)
            zz = unsharp(F.interpolate(x, size=(OH, OW), mode='bicubic', align_corners=False))
            enc.stdin.write((MIX * y + (1 - MIX) * zz).clamp(0, 1)[0].permute(1, 2, 0).mul(255).round().byte().numpy().tobytes()); cnt += 1
    enc.stdin.close(); enc.wait(); dec.wait()
    os.rename(out + '.tmp.mp4', out)
    print(f'p{i:02d} {c} {a}-{b} x{sp}: {cnt}/{n} frames', flush=True)
print('ALLDONE', flush=True)
