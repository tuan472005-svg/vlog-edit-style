# Xuất từng shot thành 1080x1920 30fps: lọc nhiễu + phóng lanczos + làm nét + màu tươi hơn chút (rừng xanh)
import subprocess, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pieces import PIECES
SRC = '/home/user/editor/project3/src'; OUT = '/home/user/editor/public/p4'
GRADE = 'eq=contrast=1.06:saturation=1.18:gamma=1.02'
for i, (sc, c, a, b, sp) in enumerate(PIECES):
    out = f'{OUT}/v{i:02d}.mp4'
    if os.path.exists(out): continue
    if c in ('c06', 'c09'):  # 4K: chỉ thu nhỏ
        base = 'scale=1080:1920:flags=lanczos,unsharp=3:3:0.3:3:3:0.0'
    elif c == 'c10':        # 1080p: giữ nguyên
        base = 'scale=1080:1920:flags=lanczos'
    else:                   # 624x1112 -> 1080x1920
        base = 'hqdn3d=2:2:3:3,scale=1080:1920:flags=lanczos,unsharp=5:5:0.8:3:3:0.0'
    if sp != 1:  # c09 120fps -> chậm 4 lần, giữ từng frame gốc
        vf = f'setpts={1/sp}*PTS,{base},{GRADE},fps=30'
    else:
        vf = f'{base},{GRADE},fps=30'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a}', '-t', f'{b-a}', '-i', f'{SRC}/{c}.mp4', '-an', '-vf', vf,
                    '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', '30', out], check=True)
    print(i, sc, c, a, b, flush=True)
print('done')
