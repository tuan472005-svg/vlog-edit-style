# loi.json ƯỚC LƯỢNG (chưa lồng tiếng) để dựng storyboard: độ dài câu theo tốc độ mục tiêu của rut_nhip.py, mốc chữ chia đều.
#   python3 tools/loi_uoc.py kichban.json src/loi.json
import json, sys, re
kb = json.load(open(sys.argv[1])); out = []
TOC = {'vqp': 2.9, 'dan': 3.25}   # tốc độ thật đo ở Tập 1 sau rut_nhip (chữ/giây, tính cả ngừng trong câu)
for c in kb['canh']:
    for i, (vai, chu, cam) in enumerate(c['loi']):
        tu = chu.split(); sach = [t.lstrip('*') for t in tu]
        nhan = [k for k, t in enumerate(tu) if t.startswith('*')]
        so = len(re.sub(r'[*…]', ' ', chu).split())
        dai = so / TOC.get(vai, 3.25) + 0.1 + 0.15 * chu.count('…')
        w, t, buoc = [], 0.05, (dai - 0.15) / max(1, len(sach))
        for s in sach:
            w.append([s, round(t, 3)]); t += buoc + (0.12 if re.search(r'[.,!?…]$', s) else 0)
        k = (dai - 0.1) / max(t, 0.01)
        w = [[s, round(x * min(1, k), 3)] for s, x in w]
        out.append({'ten': f"{c['id']}_{i}", 'canh': c['id'], 'ai': vai, 'cam': cam, 'chu': ' '.join(sach), 'nhan': nhan, 'dai': round(dai, 3), 'w': w, 'uoc': True})
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False)
print('câu', len(out), 'tổng lời', round(sum(x['dai'] for x in out), 1), 'giây')
