"""Chạy một bộ ảnh nhân vật: hình nộm -> img2img (2 lượt) -> ghép mặt gốc -> img/<ma>.jpg

    python3 chay_bo.py thang_van mat_goc/van.png [ma1,ma2]   # bậc thang Lục Tiểu Vân
    python3 chay_bo.py nv:vqp mat_goc/vqp.png                 # một nhân vật trong nv.py
    python3 chay_bo.py nv:all                                 # mọi nhân vật theo thứ tự cấp bậc

Chưa có mặt gốc thì ảnh đầu tiên của nhân vật thành mặt gốc (đã làm nét), các ảnh sau ghép theo mặt đó.
"""
import importlib
import os
import shutil
import subprocess
import sys
import time

import cv2

from gen import i2i
from manocanh2 import ve
import mat

GOC3D = '/tmp/claude-0/s/510861199362/scratchpad/goc3d'
os.makedirs(GOC3D, exist_ok=True)
os.makedirs('img', exist_ok=True)
os.makedirs('mat_goc', exist_ok=True)


def chay(ds, goc, chung, neg_mac, chi=None):
    for i, b in enumerate(ds):
        ma = b['ma']
        if chi and ma not in chi:
            continue
        if os.path.exists(f'img/{ma}.jpg') and not chi:
            continue
        t = time.time()
        khung = ve(ma, b['k'])
        tho = f'{GOC3D}/{ma}.png'
        c, n = (chung['nam'], neg_mac['nam']) if b.get('nam') else (chung['nu'], neg_mac['nu'])
        pr = f"{b['p']}, {c}"
        neg = n + (', ' + b['neg'] if b.get('neg') else '')
        sd = b.get('seed', 2000 + i * 13)
        i2i(pr, neg, khung, sd, tho, strength=b.get('s', 0.58), steps=12)
        i2i(pr, neg, tho, sd + 1000, tho, strength=0.3, steps=10)
        ghep = f'{GOC3D}/{ma}_mat.png'
        if os.path.exists(goc):
            ok = mat.ghep(goc, tho, ghep)
        else:  # ảnh đầu tiên: làm nét mặt rồi giữ làm mặt gốc
            mat.nap()
            img = cv2.imread(tho)
            f = mat.mat_lon(img)
            ok = f is not None
            cv2.imwrite(ghep, mat.lam_net(img, f.kps) if ok else img)
            if ok:
                shutil.copy(ghep, goc)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', ghep, '-q:v', '3', f'img/{ma}.jpg'], check=True)
        print('xong', ma, 'mat' if ok else 'KHONG-MAT', round(time.time() - t), flush=True)


if __name__ == '__main__':
    arg = sys.argv[1]
    chi = sys.argv[3].split(',') if len(sys.argv) > 3 else None
    if arg.startswith('nv:'):
        nv = importlib.import_module('nv')
        ten = arg[3:]
        CH = {'nu': nv.CHUNG_NU, 'nam': nv.CHUNG_NAM}
        NG = {'nu': nv.NEG, 'nam': nv.NEG_NAM}
        for m in (nv.THU_TU if ten == 'all' else [ten]):
            goc = sys.argv[2] if ten != 'all' and len(sys.argv) > 2 else f'mat_goc/{m}.png'
            chay(nv.BO[m], goc, CH, NG, chi)
            print('XONG_NV', m, flush=True)
    else:
        mod = importlib.import_module(arg)
        chay(mod.BAC, sys.argv[2], {'nu': mod.CHUNG, 'nam': mod.CHUNG}, {'nu': mod.NEG, 'nam': mod.NEG}, chi)
    print('HET', flush=True)
