# Real-ESRGAN x4 cho ảnh tĩnh: esr_img.py in.png out.png
import os, sys, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from PIL import Image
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
m = SRVGG(); sd = torch.load(os.environ.get('ESRGAN_MODEL', '/home/user/editor/project2/models/realesr-general-x4v3.pth'), map_location='cpu')
m.load_state_dict(sd.get('params', sd)); m.eval(); torch.set_num_threads(4)
x = torch.from_numpy(np.asarray(Image.open(sys.argv[1]).convert('RGB')).copy()).permute(2, 0, 1)[None].float() / 255
with torch.inference_mode(), torch.autocast('cpu', dtype=torch.bfloat16):
    y = m(x).float().clamp(0, 1)[0].permute(1, 2, 0).mul(255).round().byte().numpy()
Image.fromarray(y).save(sys.argv[2]); print('ok', sys.argv[2], y.shape)
