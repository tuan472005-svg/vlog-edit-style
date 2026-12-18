# Ghép âm thanh gốc (đã xử lý chống ồm/ồn) theo đúng từng shot + xuất edl json cho Remotion
import json, subprocess, sys, os, re
sys.path.insert(0, os.path.dirname(__file__))
from pieces import PIECES
SRC = '/home/user/editor/project3/src'; PUB = '/home/user/editor/public/p4'; TMP = '/home/user/editor/project3/chk/aud'; FPS = 30
os.makedirs(TMP, exist_ok=True)
def frames(f):
    return int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
# Chuỗi lọc tiếng nói chống "ồm": cắt rung dưới 110 Hz, giảm dải ồm 250 Hz, nâng rõ chữ 3,5 kHz và độ sáng 9 kHz
VOICE = ('highpass=f=110:poles=2,afftdn=nf=-25:nr={nr},equalizer=f=250:t=q:w=1.0:g=-4.5,equalizer=f=500:t=q:w=1.2:g=-1.5,'
         'equalizer=f=3500:t=q:w=1.0:g=4,equalizer=f=9000:t=h:w=0.7:g=3,acompressor=threshold=-24dB:ratio=3:attack=8:release=160:makeup=3dB')
# Tiếng môi trường (suối, thác, rừng): bỏ gió/rung dưới 150 Hz, giảm ồm, không lọc ồn mạnh để tiếng nước còn tự nhiên
AMB = 'highpass=f=150:poles=2,equalizer=f=260:t=q:w=1.0:g=-3.5,equalizer=f=8000:t=h:w=0.7:g=1.5,acompressor=threshold=-26dB:ratio=2:attack=15:release=250'
# mức loudness đích cho từng shot (LUFS) và loại xử lý
PLAN = {0: (-21, 'amb'), 1: (-17, 'vw'), 2: (-21, 'amb'), 3: (-21, 'amb'), 4: (-24, 'amb'), 5: (-22, 'amb'), 6: (-22, 'amb'), 7: (-22, 'amb'),
        8: (-22, 'amb'), 9: (-22, 'amb'), 10: (-22, 'amb'), 11: (-17, 'vw'), 12: (-17, 'vw'), 13: (-17, 'vw'), 14: (None, 'mute'),
        15: (-21, 'amb'), 16: (-20, 'amb'), 17: (-16, 'v')}
def lufs(path):
    o = subprocess.run(['ffmpeg', '-v', 'info', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1])
edl, parts = [], []; f0 = 0
for i, (sc, c, a, b, sp) in enumerate(PIECES):
    n = frames(f'{PUB}/v{i:02d}.mp4'); d = n / FPS
    edl.append(dict(i=i, scene=sc, clip=c, srcIn=a, sp=sp, from_=f0, dur=n)); f0 += n
    out = f'{TMP}/a{i:02d}.wav'; target, kind = PLAN[i]
    if kind == 'mute':
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'anullsrc=r=48000:cl=stereo', '-t', f'{d:.4f}', out], check=True)
    else:
        chain = AMB if kind == 'amb' else VOICE.format(nr=10 if kind == 'v' else 5)
        tmp = f'{TMP}/p{i:02d}.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a}', '-t', f'{d:.4f}', '-i', f'{SRC}/{c}.mp4', '-vn', '-af',
                        f'aresample=48000,{chain},apad,atrim=0:{d:.4f}', '-ac', '2', tmp], check=True)
        g = max(-20, min(12, target - lufs(tmp)))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', f'volume={g:.2f}dB,afade=t=in:d=0.02,afade=t=out:st={d-0.02:.4f}:d=0.02', out], check=True)
        print(i, sc, c, kind, f'gain {g:+.1f} dB', flush=True)
lst = f'{TMP}/list.txt'; open(lst, 'w').write(''.join(f"file 'a{i:02d}.wav'\n" for i in range(len(PIECES))))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-af', 'alimiter=limit=0.89:level=false', f'{PUB}/amb.wav'], check=True)
json.dump(dict(fps=FPS, total=f0, edl=edl), open('/home/user/editor/src/p4-edl.json', 'w'), ensure_ascii=False, indent=1)
print('total', f0, f0 / FPS)
