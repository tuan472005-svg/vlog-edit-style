# Đổi khoá câu sau khi chèn/bớt câu trong kịch bản: ghép theo (vai, lời đã làm sạch).
#   python3 tools/doi_khoa.py <kichban_cu.json> <kichban_moi.json>                  -> in bảng cũ→mới, câu mới, câu bỏ
#   python3 tools/doi_khoa.py <cu> <moi> <thư_mục_giọng_cũ> <thư_mục_giọng_mới>     -> chép wav + loi.json sang khoá mới
import json, sys, os, re, shutil
sach = lambda s: ' '.join(re.sub(r'[^\w\s]', ' ', s.replace('*', '').lower()).split())
def bang(p):
    kb = json.load(open(p)); r = {}
    for c in kb['canh']:
        for j, (vai, chu, cx) in enumerate(c['loi']): r[f"{c['id']}_{j}"] = (vai, sach(chu), cx)
    return r
cu, moi = bang(sys.argv[1]), bang(sys.argv[2])
nguoc = {}
for k, v in cu.items(): nguoc.setdefault(v[:2], []).append(k)
doi, moi_them = {}, []
for k, v in moi.items():
    ds = nguoc.get(v[:2])
    if ds: doi[ds.pop(0)] = k
    else: moi_them.append(k)
bo = [k for k in cu if k not in doi]
if len(sys.argv) == 3:
    print(json.dumps({'doi': doi, 'moi': moi_them, 'bo': bo}, ensure_ascii=False, indent=1)); sys.exit()
A, B = sys.argv[3].rstrip('/') + '/', sys.argv[4].rstrip('/') + '/'; os.makedirs(B, exist_ok=True)
loi = {x['ten']: x for x in json.load(open(A + 'loi.json'))} if os.path.exists(A + 'loi.json') else {}
ra = []
for k_cu, k_moi in doi.items():
    if os.path.exists(A + k_cu + '.wav'):
        shutil.copy(A + k_cu + '.wav', B + k_moi + '.wav')
        if k_cu in loi:
            x = dict(loi[k_cu]); x['ten'] = k_moi; x['canh'] = k_moi.split('_')[0]; ra.append(x)
json.dump(ra, open(B + 'loi.json', 'w'), ensure_ascii=False, indent=1)
print(f'chép {len(ra)} câu sang {B}; câu mới cần lồng: {len(moi_them)}')
print(','.join(moi_them))
