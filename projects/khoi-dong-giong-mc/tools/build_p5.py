# Tạo p5-edl.json (shot, subtitle, số đếm, đồng hồ, mốc sticker) + voice.wav cho Remotion
import json, subprocess, sys, os, re
sys.path.insert(0, os.path.dirname(__file__)); from plan import SCENES
P = '/home/user/editor/project4'; PUB = '/home/user/editor/public/p5'; TMP = f'{P}/chk/aud'; FPS = 30
os.makedirs(TMP, exist_ok=True)
edl, f0, i = [], 0, 0
for s in SCENES:
    for c, a, b, sp, z in s['pieces']:
        n = round((b - a) / sp * FPS)
        edl.append(dict(i=i, scene=s['id'], clip=c, a=a, b=b, sp=sp, zoom=z, from_=f0, dur=n)); f0 += n; i += 1
TOTAL = f0
def o(c, t, strict=False):
    """thời điểm nguồn -> frame đầu ra"""
    for p in edl:
        if p['clip'] == c and p['a'] - 1e-6 <= t <= p['b'] + 1e-6:
            return p['from_'] + min(p['dur'] - 1, round((t - p['a']) / p['sp'] * FPS))
    if strict: raise ValueError((c, t))
    # rơi vào đoạn bị cắt -> lấy đầu shot kế tiếp
    nxt = [p for p in edl if p['clip'] == c and p['a'] > t]
    return min(nxt, key=lambda p: p['a'])['from_'] if nxt else TOTAL - 1
scene = {s['id']: (min(p['from_'] for p in edl if p['scene'] == s['id']), max(p['from_'] + p['dur'] for p in edl if p['scene'] == s['id'])) for s in SCENES}
# Subtitle karaoke: (clip, [(chữ, giây nguồn)], giây kết thúc)
L = lambda c, ws, end: dict(start=o(c, ws[0][1]), end=o(c, end), words=[[w, o(c, t)] for w, t in ws])
W = lambda c, s, end: L(c, [(x.split('@')[0], float(x.split('@')[1])) for x in s.split()], end)
subs = [
 W('d1', '3@1.16 phút@1.56 sau@1.74 đây@1.94 sẽ@2.08 quyết@2.24 định@2.40 giọng@2.60 của@2.80 bạn@3.00', 3.24),
 W('d1', 'có@3.26 bị@3.44 khản@3.60 sau@3.86 3@4.06 tiếng@4.28 dẫn@4.48 hay@4.62 không?@4.80', 4.98),
 W('d1', 'Và@5.20 mình@5.58 là@5.76 anh@5.88 Quân,@6.10', 6.40),
 W('d1', 'đang@6.42 hướng@6.60 tới@6.92 là@7.06 MC@7.36', 7.57),
 W('d1', 'năng@7.58 lượng@7.88 nhất@8.12 Việt@8.36 Nam@8.68', 9.40),
 W('d2', 'Bài@0.30 1:@1.34 tập@1.68 thở@2.02', 3.38),
 W('d3', 'Bài@1.42 tập@1.94 phần@2.46 2:@2.84', 3.15),
 W('d3', 'tập@3.88 nói@4.40 từ@4.70 1@4.88 đến@5.20 30@5.64', 6.10),
 W('d4', 'Và@0.00 phần@0.38 cuối@0.56 cùng@0.74 là@0.98 chúng@1.44 ta@1.62', 1.90),
 W('d4', 'sẽ@4.56 tập@4.78 với@4.92 lại@5.20 chiếc@5.42 đũa@5.58', 6.20),
 W('d4', 'Và@59.18 mình@59.62 đã@59.84 vừa@60.02 luyện@60.16 tập@60.38 xong@60.62', 61.46),
 W('d4', 'những@61.48 cái@61.70 bước@61.96 mà@62.24', 62.40),
 W('d4', 'mình@66.82 sẽ@67.22 chuẩn@67.80 bị@68.02 trước@68.40 khi@68.64 mà@68.92 chúng@69.08 ta@69.28', 69.40),
 W('d4', 'dẫn@70.70 một@70.90 cái@71.90 chương@72.06 trình@72.18 rất@72.34 là@72.54 lớn,@72.72 đúng@72.86 không@73.00 ạ?@73.06', 73.30),
 W('d4', 'Thật@73.80 ra@73.86 thì@74.16 bên@74.38 cạnh@74.52 đó@74.64', 74.83),
 W('d4', 'chúng@74.84 ta@75.00 cần@75.16 phải@75.34 chuẩn@75.46 bị@75.62 cả@75.76 nước@76.18 nóng@76.80 nữa.@77.40', 78.08),
 W('d4', 'Như@78.14 Quân@78.64 thì@78.84 Quân@78.98 sẽ@79.18 sử@79.40 dụng@79.56 nước@79.80 nóng@79.98', 80.31),
 W('d4', 'bởi@80.32 vì@80.66 nước@81.04 lạnh@81.20 sẽ@81.40 làm@81.74 cho@82.04', 82.21),
 W('d4', 'cái@82.22 cổ@82.36 họng@82.42 của@82.58 mình@82.66 nó@82.86 hơi@83.02 bị…@83.14', 83.35),
 W('d4', 'Như@84.14 nào@84.54 nhờ?@84.68', 85.12),
 W('d4', 'Hơi@85.14 bị@85.16 làm@85.26 sao?@85.42', 86.60),
 W('d4', 'Cổ@86.72 họng@86.82 bị@86.98 làm@87.06 sao?@87.20', 87.40),
 W('d4', 'Hơi@89.28 bị…@89.46 khát@90.14', 90.90),
 W('d4', 'Xin@91.56 cảm@91.92 ơn@92.12 cả@92.16 nhà@92.32 nhé@92.48', 93.20),
]
# Câu dài hơn 8 chữ -> tách đôi để subtitle luôn nằm trên 1 dòng
def split(sub):
    ws = sub['words']
    if len(ws) <= 8: return [sub]
    k = len(ws) // 2
    for j in range(len(ws) - 1, 0, -1):          # ưu tiên tách sau dấu phẩy/chấm gần giữa
        if ws[j - 1][0][-1] in ',.' and 3 <= j <= len(ws) - 3: k = j; break
    if ws[k - 1][0] in ('chuẩn', 'sử', 'luyện', 'chương', 'cổ'): k += 1   # không tách từ ghép
    return [dict(start=sub['start'], end=ws[k][1], words=ws[:k]), dict(start=ws[k][1], end=sub['end'], words=ws[k:])]
subs = [x for s_ in subs for x in split(s_)]
# Số đếm 1 → 30 (mốc Whisper ở clip 3)
nums = [7.62, 8.44, 8.74, 9.12, 9.64, 10.10, 10.54, 10.90, 11.30, 11.92, 12.02, 12.56, 13.06, 13.64, 14.12, 14.54, 15.08, 15.50, 16.00, 16.52, 16.94, 17.44, 17.82, 18.08, 18.86, 19.28, 19.80, 20.22, 20.74, 21.76]
counter = [o('d3', t) for t in nums]
# Đồng hồ bài thở: giây thật đã trôi kể từ lúc bắt đầu xì hơi (3,6 s ở clip 2), theo từng frame của S4
HISS0 = 3.6
timer = []
for p in edl:
    if p['scene'] == 'S4':
        for k in range(p['dur']): timer.append(round(max(0, p['a'] + k / FPS * p['sp'] - HISS0), 2))
fast = [[p['from_'], p['from_'] + p['dur'], p['sp']] for p in edl if p['sp'] != 1]
key = dict(
  hookR=o('d1', 3.60), hookBadge=o('d1', 3.10),
  s2a=o('d1', 5.88), s2b=o('d1', 7.36),
  s3=o('d2', 0.40), s5=o('d3', 2.46), s7=o('d4', 5.42),
  s8=[scene['S8'][0] + 6, scene['S8'][0] + 75, scene['S8'][0] + 190],
  s9=[scene['S9'][0] + 15, scene['S9'][0] + 45, scene['S9'][0] + 75],
  hot=o('d4', 76.18), cold=o('d4', 81.04), forgot=o('d4', 84.14), cta=TOTAL - 75,
)
json.dump(dict(fps=FPS, total=TOTAL, edl=edl, scenes=scene, subs=subs, counter=counter, timer=timer, fast=fast, key=key),
          open('/home/user/editor/src/p5-edl.json', 'w'), ensure_ascii=False)
print('total', TOTAL, TOTAL / FPS)
for x in subs: print(x['start'], x['end'], ' '.join(w for w, _ in x['words']))

if 'noaudio' in sys.argv: sys.exit(0)
# ---------- Âm thanh lời nói ----------
VOICE = ('highpass=f=110:poles=2,afftdn=nf=-25:nr=10,equalizer=f=250:t=q:w=1.0:g=-4.5,equalizer=f=500:t=q:w=1.2:g=-1.5,'
         'equalizer=f=3500:t=q:w=1.0:g=4,equalizer=f=9000:t=h:w=0.7:g=3,acompressor=threshold=-24dB:ratio=3:attack=8:release=160:makeup=3dB')
HISS = 'highpass=f=150:poles=2,lowpass=f=11000,equalizer=f=7000:t=q:w=1.0:g=-3'   # tiếng xì: không lọc ồn, bớt chói
def lufs(path):
    out = subprocess.run(['ffmpeg', '-v', 'info', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', out)[-1])
parts = []
for p in edl:
    d = p['dur'] / FPS; ten = {1: '', 2: 'atempo=2,', 4: 'atempo=2,atempo=2,'}[p['sp']]
    hiss = p['scene'] == 'S4' and not (p['a'] < 3.6)
    chain = HISS if p['scene'] == 'S4' else VOICE
    out = f"{TMP}/v{p['i']:02d}.wav"
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f"{p['a']}", '-t', f"{p['b'] - p['a'] + 0.1}", '-i', f"{P}/src/{p['clip']}.mp4", '-vn',
                    '-af', f'aresample=48000,{ten}{chain},apad,atrim=0:{d:.4f},afade=t=in:d=0.015,afade=t=out:st={d - 0.015:.4f}:d=0.015', '-ac', '2', out], check=True)
    parts.append((p, out))
# một mức gain chung cho lời nói (giữ độ động tự nhiên), riêng tiếng xì đặt ở mức nền
vlist = f'{TMP}/voice_only.txt'; open(vlist, 'w').write(''.join(f"file '{o_}'\n" for p, o_ in parts if p['scene'] != 'S4'))
subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', vlist, f'{TMP}/voice_only.wav'], check=True)
gv = -16 - lufs(f'{TMP}/voice_only.wav')
hl = f'{TMP}/hiss_only.txt'; open(hl, 'w').write(''.join(f"file '{o_}'\n" for p, o_ in parts if p['scene'] == 'S4'))
subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', hl, f'{TMP}/hiss_only.wav'], check=True)
gh = -21 - lufs(f'{TMP}/hiss_only.wav')
print(f'gain voice {gv:+.1f} dB, hiss {gh:+.1f} dB')
fin = []
for p, o_ in parts:
    g = gh if p['scene'] == 'S4' else gv; f2 = o_.replace('.wav', '_g.wav')
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', o_, '-af', f'volume={g:.2f}dB', f2], check=True); fin.append(f2)
al = f'{TMP}/all.txt'; open(al, 'w').write(''.join(f"file '{x}'\n" for x in fin))
subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', al, '-af', 'alimiter=limit=0.89:level=false', f'{PUB}/voice.wav'], check=True)
print('voice', lufs(f'{PUB}/voice.wav'), 'LUFS')
