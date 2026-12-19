# Rút nhịp giọng: nén khoảng lặng >0,5 s trong câu còn 0,4 s, rồi tăng tốc (giữ cao độ) theo cảm xúc; cập nhật mốc chữ + độ dài
import json, sys, os, subprocess, numpy as np, soundfile as sf
SRC, DST = sys.argv[1], sys.argv[2]; os.makedirs(DST, exist_ok=True)
TOC = {'ke': 1.10, 'kephim': 1.10, 'sau': 1.06, 'doa': 1.05, 'khoc': 1.05}
L = json.load(open(SRC + '/loi.json'))
tong0 = tong1 = 0
for x in L:
    a, sr = sf.read(f"{SRC}/{x['ten']}.wav"); mono = a if a.ndim == 1 else a.mean(1)
    hop = int(sr * 0.01); n = len(mono) // hop
    rms = np.array([np.sqrt(np.mean(mono[i*hop:(i+1)*hop]**2)) + 1e-9 for i in range(n)])
    lang = 20*np.log10(rms/rms.max()) < -38
    # tìm các đoạn lặng bên trong (không tính đầu/cuối)
    doan = []; i = 0
    while i < n:
        if lang[i]:
            j = i
            while j < n and lang[j]: j += 1
            if i > 0 and j < n and (j - i) * 0.01 > 0.5: doan.append((i*hop, j*hop))
            i = j
        else: i += 1
    giu = int(0.2 * sr); out = []; cur = 0; bo = []   # bo: (vị trí gốc, số mẫu bỏ)
    for s, e in doan:
        out.append(a[cur:s+giu]); cur = e - giu; bo.append((s + giu, (e - giu) - (s + giu)))
    out.append(a[cur:]); y = np.concatenate(out)
    def doi(t):   # thời điểm gốc → sau khi nén
        k = int(t*sr); return (k - sum(m for p, m in bo if p < k)) / sr
    tmp = f"{DST}/_t.wav"; sf.write(tmp, y, sr)
    r = TOC.get(x['cam'], 1.08)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',tmp,'-af',f'atempo={r}','-ar',str(sr),f"{DST}/{x['ten']}.wav"], check=True)
    os.remove(tmp)
    x['w'] = [[w, round(doi(t)/r, 3)] for w, t in x['w']]
    tong0 += x['dai']; x['dai'] = round(len(y)/sr/r, 3); tong1 += x['dai']
json.dump(L, open(DST + '/loi.json', 'w'), ensure_ascii=False, indent=1)
print(round(tong0,1), '->', round(tong1,1))
