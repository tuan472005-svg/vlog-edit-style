# Cân nhịp giọng sau khi lồng: đưa mỗi câu về tốc độ mục tiêu (chữ/giây) theo vai + cảm xúc, giữ cao độ.
#   - Các vai thường: nén khoảng lặng >0,5 s trong câu còn 0,4 s rồi chỉnh tốc độ.
#   - Vương Quý phi: KHÔNG cắt ghép, KHÔNG nén lặng. Độ chậm và chỗ ngừng nhấn đã làm ngay lúc lồng
#     (bo_giong.vqp: tempo 0.84, nhiệt 0.85, gian +0.5; dấu "…" trước chữ nhấn), ở đây chỉ chỉnh nhẹ tốc độ (0.92–1.18).
#     (Bản 3 cắt câu để chèn ngừng + kéo chữ rồi kéo chậm ×0.8 -> bị nuốt chữ; NHAN_VQP=1 để bật lại cách đó.)
# Dùng: python3 tools/rut_nhip.py <thư mục giọng thô> <thư mục ra> [kichban.json]
import json, sys, os, subprocess, numpy as np, soundfile as sf
SRC, DST = sys.argv[1], sys.argv[2]; os.makedirs(DST, exist_ok=True)
KB = json.load(open(sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(__file__), '..', 'kichban.json')))
GIU = {l['ten'] if isinstance(l, dict) else f"{c['id']}_{i}" for c in KB['canh'] for i, l in enumerate(c['loi'])}

# tốc độ mục tiêu (chữ/giây, tính cả khoảng ngừng trong câu)
MUC = {'ke': 3.45, 'kephim': 3.35, 'sau': 3.2, 'mia': 3.35, 'lanh': 3.35, 'ngot': 3.25, 'quat': 3.6, 'khoc': 3.1, 'thi': 3.1, 'xuong': 2.9, 'doa': 3.0, 'danh': 3.4}
MUC_VQP = {'danh': 3.25, 'mia': 3.05, 'doa': 2.75, 'lanh': 3.0}
# giọng v2 (Tập 2): bốn tầng — cao trào nhanh hẳn, gấp nhanh vừa, trầm chậm theo tâm trạng (không san phẳng mọi câu về một tốc độ)
MUC.update({'het': 4.5, 'khocgap': 4.0, 'gap': 4.2, 'kegap': 4.0, 'lanhgap': 3.7, 'buon': 2.9, 'thi': 3.0, 'sau': 2.95, 'so': 3.2})
MUC_VQP.update({'het': 3.9, 'gap': 3.7, 'lanhgap': 3.55, 'mia': 3.0})
GAP = {'het', 'khocgap', 'gap', 'kegap', 'lanhgap'}
NGUNG_NHAN, KEO_NHAN = 0.17, 0.88      # ngừng trước cụm nhấn (s); tốc độ đọc cụm nhấn (<1 = chậm lại)

def tempo(x, sr, r):
    if abs(r - 1) < 0.005: return x
    a, b = f'{DST}/_a.wav', f'{DST}/_b.wav'; sf.write(a, x, sr)
    chuoi = []
    while r < 0.5: chuoi.append('atempo=0.5'); r /= 0.5
    chuoi.append(f'atempo={r:.4f}')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', a, '-af', ','.join(chuoi), '-ar', str(sr), b], check=True)
    y, _ = sf.read(b); os.remove(a); os.remove(b); return y

def mem(x, sr, ms=6):
    n = min(len(x) // 2, int(sr * ms / 1000))
    if n: x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    return x

def nen_lang(a, sr, ws, dai=0.5, giu_s=0.2):
    mono = a if a.ndim == 1 else a.mean(1); hop = int(sr * 0.01); n = len(mono) // hop
    rms = np.array([np.sqrt(np.mean(mono[i*hop:(i+1)*hop]**2)) + 1e-9 for i in range(n)])
    lang = 20*np.log10(rms/rms.max()) < -38
    doan, i = [], 0
    while i < n:
        if lang[i]:
            j = i
            while j < n and lang[j]: j += 1
            if i > 0 and j < n and (j - i) * 0.01 > dai: doan.append((i*hop, j*hop))
            i = j
        else: i += 1
    giu = int(giu_s * sr); out, cur, bo = [], 0, []
    for s, e in doan:
        out.append(a[cur:s+giu]); cur = e - giu; bo.append((s + giu, (e - giu) - (s + giu)))
    out.append(a[cur:]); y = np.concatenate(out)
    doi = lambda t: (int(t*sr) - sum(m for p, m in bo if p < int(t*sr))) / sr
    return y, [[w, doi(t)] for w, t in ws]

def nhan_vqp(a, sr, ws, nhan):
    # cắt câu theo ranh giới chữ; cụm nhấn: chèn ngừng phía trước + đọc chậm
    if not nhan: return a, ws
    cum, cur = [], [nhan[0]]
    for k in nhan[1:]:
        if k == cur[-1] + 1: cur.append(k)
        else: cum.append(cur); cur = [k]
    cum.append(cur)
    mono = np.abs(a if a.ndim == 1 else a.mean(1)); f = int(sr * 0.01)
    def bien(k):   # ranh giới chữ k, dời về chỗ lặng nhất trong khoảng -120..+40 ms quanh mốc Whisper
        if k >= len(ws): return len(a)
        g = int(ws[k][1] * sr); lo, hi = max(0, g - int(0.12 * sr)), min(len(a) - f, g + int(0.04 * sr))
        if hi <= lo: return max(0, g)
        e = [mono[i:i+f].mean() for i in range(lo, hi, f // 2)]
        return lo + int(np.argmin(e)) * (f // 2) + f // 2
    phan, moc, t_ra, vt = [], [], 0.0, 0    # moc: (thời điểm gốc, thời điểm mới) để nội suy mốc chữ
    for c in cum:
        s, e = bien(c[0]), bien(c[-1] + 1)
        if s > vt:
            seg = a[vt:s]; phan.append(mem(seg, sr)); moc.append((vt/sr, t_ra)); t_ra += len(seg)/sr; moc.append((s/sr, t_ra))
        if c[0] > 0:
            z = np.zeros((int(NGUNG_NHAN*sr),) + a.shape[1:]); phan.append(z); t_ra += NGUNG_NHAN
        seg = tempo(a[s:e], sr, KEO_NHAN); phan.append(mem(seg, sr)); moc.append((s/sr, t_ra)); t_ra += len(seg)/sr; moc.append((e/sr, t_ra))
        vt = e
    if vt < len(a):
        seg = a[vt:]; phan.append(mem(seg, sr)); moc.append((vt/sr, t_ra)); t_ra += len(seg)/sr; moc.append((len(a)/sr, t_ra))
    y = np.concatenate(phan)
    g = np.array([m[0] for m in moc]); m = np.array([m[1] for m in moc])
    return y, [[w, float(np.interp(t, g, m))] for w, t in ws]

L = [x for x in json.load(open(SRC + '/loi.json')) if x['ten'] in GIU]
for x in L:
    a, sr = sf.read(f"{SRC}/{x['ten']}.wav")
    so = len(x['chu'].split())
    if x['ai'] == 'vqp':
        y, ws = nhan_vqp(a, sr, x['w'], x.get('nhan') or []) if os.environ.get('NHAN_VQP') else (a, x['w'])
        r = min(1.3 if x['cam'] in GAP else 1.18, max(0.92, MUC_VQP.get(x['cam'], 3.1) * (len(y)/sr) / so))
        if so <= 6: r = min(r, 1.0)        # câu quát ngắn: giữ nguyên tốc độ, tăng tốc làm dính chữ
    else:
        y, ws = nen_lang(a, sr, x['w'], *((0.28, 0.1) if x['cam'] in GAP else (0.5, 0.2)))   # câu gấp: ngừng trong câu cũng ngắn lại
        tran = 1.35 if x['cam'] in GAP else (1.15 if x['cam'] == 'khoc' else 1.25)
        r = min(tran, max(0.85, MUC.get(x['cam'], 3.3) * (len(y)/sr) / so))
    y = tempo(y, sr, r)
    sf.write(f"{DST}/{x['ten']}.wav", y, sr)
    x['w'] = [[w, round(t/r, 3)] for w, t in ws]
    x['dai'] = round(len(y)/sr, 3); x['toc'] = round(r, 3)
    print(f"{x['ten']:6} {x['ai']:10} {x['cam']:7} x{r:.2f} {so/x['dai']:.2f} chữ/s")
json.dump(L, open(DST + '/loi.json', 'w'), ensure_ascii=False, indent=1)
print('tổng', round(sum(x['dai'] for x in L), 1), 's')
