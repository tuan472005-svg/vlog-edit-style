# Tạo edl.json (khung hình), voice.wav và dữ liệu thanh âm lượng cho Remotion
import json, subprocess, numpy as np
P = '/home/user/editor/project2'; PUB = '/home/user/editor/public/p2'; FPS = 30
CH = {'A': ('r1', 0.0), 'B': ('r1', 19.6), 'C': ('r2', 4.4)}
# (scene, chunk, src_in, src_out, zoom) — zoom: số hoặc [từ, đến] để đẩy máy
pieces = [
 ('S1', 'C', 17.60, 19.95, 1.18),
 ('S2', 'A', 0.00, 3.76, 1.0), ('S2', 'A', 3.76, 6.70, 1.15),
 ('S3', 'B', 19.70, 21.85, 1.0),
 ('S4', 'C', 4.52, 6.50, 1.15), ('S4', 'C', 9.62, 11.07, 1.0),
 ('S5', 'C', 11.28, 14.66, 1.0), ('S5', 'C', 14.66, 16.60, 1.15),
 ('S6', 'C', 20.10, 27.05, 1.0),
 ('S7', 'C', 27.40, 29.70, 1.15),
 ('S8', 'C', 30.05, 39.40, [1.0, 1.10]),
 ('S9', 'C', 39.40, 40.45, 1.0),
]
edl = []; f = 0
for sc, ch, a, b, z in pieces:
    n = round((b - a) * FPS)
    edl.append(dict(scene=sc, chunk=ch, src=CH[ch][0], srcIn=a, srcOut=b, from_=f, dur=n,
                    trim=round((a - CH[ch][1]) * FPS), zoom=z))
    f += n
total = f
def o(src, t):  # thời điểm nguồn -> frame đầu ra
    for p in edl:
        if p['src'] == src and p['srcIn'] - 1e-6 <= t <= p['srcOut'] + 1e-6:
            return p['from_'] + round((t - p['srcIn']) * FPS)
    raise ValueError((src, t))
subs = [  # (src, start, end, text)
 ('r2', 17.62, 19.95, 'Giọng cổ và giọng bụng khác nhau ở điểm nào?'),
 ('r1', 0.00, 2.30, 'Và trong chuỗi series này, mình sẽ chia sẻ'),
 ('r1', 2.36, 3.74, 'những thứ mà mình đã học được'),
 ('r1', 3.76, 4.68, 'và góp nhặt được'),
 ('r1', 4.70, 6.70, 'trong suốt quá trình mà mình mới nhú'),
 ('r1', 19.74, 21.30, 'Các bạn đã sẵn sàng chưa?'),
 ('r2', 4.52, 6.50, 'Nếu mà các bạn có tìm hiểu'),
 ('r2', 9.62, 11.07, 'và có nghe về giọng bụng'),
 ('r2', 11.28, 12.98, 'Vậy thì giọng bụng nó là cái gì'),
 ('r2', 13.04, 14.62, 'và tại sao cần nói giọng bụng?'),
 ('r2', 14.66, 15.62, 'Ví dụ như mình đang nói'),
 ('r2', 15.64, 16.60, 'thì mình đang nói giọng cổ'),
 ('r2', 20.10, 21.40, 'Đó, ví dụ như là:'),
 ('r2', 21.48, 22.72, '“Xin thân ái và nồng nhiệt chào đón'),
 ('r2', 22.76, 23.98, 'quý vị đại biểu, khách quý,'),
 ('r2', 24.04, 25.52, 'quý thầy cô giáo và các bạn sinh viên'),
 ('r2', 25.56, 27.05, 'đã tới tham dự chương trình ABCXZ”'),
 ('r2', 27.44, 28.30, 'Đấy là giọng cổ.'),
 ('r2', 28.34, 29.70, 'Còn khi mà mình nói giọng bụng:'),
 ('r2', 30.08, 32.12, '“Xin thân ái và nồng nhiệt chào đón'),
 ('r2', 32.16, 33.66, 'quý vị đại biểu, khách quý,'),
 ('r2', 33.70, 35.58, 'quý thầy cô giáo và các bạn sinh viên.'),
 ('r2', 35.62, 36.76, 'Chúng ta đang có mặt'),
 ('r2', 36.78, 39.40, 'tham dự chương trình ABCXZ”'),
]
S = [dict(text=t, start=o(s, a), end=o(s, b)) for s, a, b, t in subs]
k = lambda s, t: o(s, t)
key = dict(
  hook=dict(l1=0, l2=k('r2', 18.70)),
  s2=dict(top=[['Chia sẻ', k('r1', 2.06)], ['những gì', k('r1', 2.36)]], bottom=[['mình đã', k('r1', 2.88)], ['học được', k('r1', 3.16)]], end=o('r1', 6.70)),
  s3=dict(at=k('r1', 20.22), end=o('r1', 21.85)),
  s4=dict(at=k('r2', 10.66), end=o('r2', 11.07)),
  s5=dict(q1=k('r2', 11.80), q2=k('r2', 13.20), swap=k('r2', 16.16), end=o('r2', 16.60)),
  s6=dict(start=o('r2', 20.10), end=o('r2', 27.05)),
  s7=dict(start=o('r2', 27.40), strike=k('r2', 27.90), swap=k('r2', 29.10), end=o('r2', 29.70)),
  s8=dict(start=o('r2', 30.05), end=o('r2', 39.40)),
  s9=dict(start=o('r2', 39.40), end=total),
)
# Thanh âm lượng: RMS theo từng frame của audio gốc r2, cùng một thang cho S6 và S8
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{P}/src/r2.mp4', '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True).stdout
x = np.frombuffer(raw, np.float32); spf = 48000 // FPS
def meter(a, b):
    v = []
    for i in range(round(a * FPS), round(b * FPS)):
        seg = x[i * spf:(i + 1) * spf]; db = 20 * np.log10(np.sqrt((seg ** 2).mean()) + 1e-9)
        v.append(float(np.clip((db + 48) / 40, 0, 1)))
    return [round(sum(v[max(0, i - 2):i + 1]) / len(v[max(0, i - 2):i + 1]), 3) for i in range(len(v))]
key['s6']['meter'] = meter(20.10, 27.05); key['s8']['meter'] = meter(30.05, 39.40)
json.dump(dict(fps=FPS, total=total, edl=edl, subs=S, key=key), open(f'/home/user/editor/src/p2-edl.json', 'w'), ensure_ascii=False)
# Giọng nói: ghép đúng các đoạn, fade 10 ms ở mối nối, lọc ồn nhẹ
parts, labels = [], []
for i, p in enumerate(edl):
    a = p['srcIn']; d = p['dur'] / FPS
    parts += ['-ss', f'{a:.3f}', '-t', f'{d:.3f}', '-i', f"{P}/src/{p['src']}.mp4"]
    labels.append(f'[{i}:a]aresample=48000,apad,atrim=0:{d:.3f},afade=t=in:d=0.01,afade=t=out:st={d-0.01:.3f}:d=0.01[a{i}]')
fc = ';'.join(labels) + ';' + ''.join(f'[a{i}]' for i in range(len(edl))) + f'concat=n={len(edl)}:v=0:a=1,highpass=f=80,afftdn=nf=-28[v]'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *parts, '-filter_complex', fc, '-map', '[v]', '-ac', '2', f'{PUB}/voice_raw.wav'], check=True)
print('total frames', total, total / FPS)
