# Đo giọng theo 4 tầng cảm xúc (cao trào / căng gấp / bình thường / trầm): tốc độ chữ/giây, độ to LUFS, nghỉ trước câu.
#   python3 tools/do_tang.py <thư mục giọng có loi.json> [nhãn] > json
import json, sys, numpy as np, soundfile as sf, pyloudnorm as pl
TANG = {**{k: 'cao' for k in ('het', 'khocgap', 'quat', 'danh')}, **{k: 'gap' for k in ('gap', 'kegap', 'lanhgap')},
        **{k: 'tram' for k in ('thi', 'sau', 'buon', 'so', 'khoc', 'doa')}}
D = sys.argv[1]; L = json.load(open(D + '/loi.json')); kq = {}
for x in L:
    a, sr = sf.read(f"{D}/{x['ten']}.wav")
    if a.ndim > 1: a = a.mean(1)
    if len(a) < sr * 0.45: continue
    lu = pl.Meter(sr).integrated_loudness(a)
    t = TANG.get(x['cam'], 'binh'); so = len(x['chu'].replace('…', ' ').split())
    kq.setdefault(t, []).append((so / x['dai'], lu, x['ten']))
out = {t: {'n': len(v), 'toc': round(float(np.mean([a for a, _, _ in v])), 2), 'lufs': round(float(np.mean([b for _, b, _ in v])), 1),
           'cau': [[c, round(a, 2), round(b, 1)] for a, b, c in v]} for t, v in kq.items()}
json.dump(out, sys.stdout, ensure_ascii=False)
for t in ('cao', 'gap', 'binh', 'tram'):
    if t in out: print(f"\n{t:5} n={out[t]['n']:2} {out[t]['toc']} chữ/s  {out[t]['lufs']} LUFS", file=sys.stderr)
