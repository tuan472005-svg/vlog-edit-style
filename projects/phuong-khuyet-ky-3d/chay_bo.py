"""Chạy một bộ ảnh nhân vật: hình nộm -> img2img -> ghép mặt gốc -> img/<ma>.jpg

    python3 chay_bo.py thang_van mat_goc/van.png
"""
import importlib
import os
import subprocess
import sys
import time

from gen import i2i
from manocanh2 import ve
import mat

mod = importlib.import_module(sys.argv[1])
goc = sys.argv[2]
chi = sys.argv[3].split(',') if len(sys.argv) > 3 else None
GOC3D = '/tmp/claude-0/s/510861199362/scratchpad/goc3d'
os.makedirs(GOC3D, exist_ok=True)
os.makedirs('img', exist_ok=True)
for i, b in enumerate(mod.BAC):
    ma = b['ma']
    if chi and ma not in chi:
        continue
    if os.path.exists(f'img/{ma}.jpg') and not chi:
        continue
    t = time.time()
    khung = ve(ma, b['k'])
    tho = f'{GOC3D}/{ma}.png'
    pr = f"{b['p']}, {mod.CHUNG}"
    neg = mod.NEG + (', ' + b['neg'] if b.get('neg') else '')
    sd = b.get('seed', 2000 + i * 13)
    i2i(pr, neg, khung, sd, tho, strength=b.get('s', 0.58), steps=12)
    i2i(pr, neg, tho, sd + 1000, tho, strength=0.3, steps=10)
    ghep = f'{GOC3D}/{ma}_mat.png'
    ok = mat.ghep(goc, tho, ghep)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', ghep, '-q:v', '3', f'img/{ma}.jpg'], check=True)
    print('xong', ma, 'mat' if ok else 'KHONG-MAT', round(time.time() - t), flush=True)
print('HET', flush=True)
