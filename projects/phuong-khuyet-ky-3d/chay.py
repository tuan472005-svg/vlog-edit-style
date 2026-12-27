import json, os, subprocess
from gen import gen, i2i, NEG
import manocanh
goc = '/tmp/claude-0/s/510861199362/scratchpad/goc3d'; os.makedirs(goc, exist_ok=True)
STEPS = int(os.environ.get('STEPS', 5))
N = len(json.load(open('danh_sach.json')))
for i in range(N):
    D = json.load(open('danh_sach.json')); d = D[i]  # đọc lại mỗi vòng để nhận chỉnh sửa
    jpg = f"img/{d['ma']}.jpg"
    if os.path.exists(jpg): continue
    png = f"{goc}/{d['ma']}.png"
    nguoi = d['nhom'] not in ('Cung và cảnh', 'Đồ vật và con vật')
    neg = NEG if nguoi else NEG.replace('qipao, cheongsam, tight fitted dress, standing mandarin collar, ', '')
    try:
        if d['khung']:
            init = manocanh.ve(d['ma'], d['khung'], d['w'], d['h'])
            t = i2i(d['p'], neg + ', flat colors, vector art, drawing, digital painting', init, 1000 + i * 7, png, strength=0.68, steps=9)
        else:
            t = gen(d['p'], neg, d['w'], d['h'], 1000 + i * 7, png, STEPS)
    except Exception as e:
        print('LOI', d['ma'], e, flush=True); continue
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', png, '-q:v', '3', jpg])
    print('xong', i + 1, len(D), d['ma'], round(t), flush=True)
print('HET', flush=True)
