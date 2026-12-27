import json, os, sys, subprocess
sys.path.insert(0, '/tmp/claude-0/s/510861199362/scratchpad')
from gen import gen, NEG
os.environ.setdefault('STEPS', '5')
D = json.load(open('danh_sach.json'))
goc = '/tmp/claude-0/s/510861199362/scratchpad/goc3d'; os.makedirs(goc, exist_ok=True)
for i, d in enumerate(D):
    jpg = f"img/{d['ma']}.jpg"
    if os.path.exists(jpg): continue
    png = f"{goc}/{d['ma']}.png"
    neg = NEG if d['nhom'] not in ('Cung và cảnh', 'Đồ vật và con vật') else NEG.replace('qipao, cheongsam, tight fitted dress, standing mandarin collar, ', '')
    try:
        t = gen(d['p'], neg, d['w'], d['h'], 1000 + i * 7, png, int(os.environ['STEPS']))
    except Exception as e:
        print('LOI', d['ma'], e, flush=True); continue
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', png, '-q:v', '3', jpg])
    print('xong', i + 1, len(D), d['ma'], round(t), flush=True)
print('HET', flush=True)
