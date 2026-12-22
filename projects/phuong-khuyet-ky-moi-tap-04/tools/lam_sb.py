# Storyboard Tập 2 (ảnh từng câu) → out/sb/ (index.html + img/*.jpg + a/*.mp3). Chạy trong thư mục dự án, sau khi đã có:
#   src/canh.json (kichban_nguon.py), out/moc.json (tools/moc2.py), out/st_<khung>.png (stills.mjs), public/a_tho/*.wav (giọng, nếu có)
import json, os, re, glob, subprocess, html
from PIL import Image
kb = json.load(open('kichban.json')); C = json.load(open('src/canh.json')); M = json.load(open('out/moc.json'))
NH = json.load(open('nhac.json')); DUYET = json.load(open('storyboard/duyet.json'))
OUT = 'out/sb'
for d in ('img', 'a'): os.makedirs(f'{OUT}/{d}', exist_ok=True)
G = kb['bo_giong']['nam']
moc = M['moc']; tong = M['tong']

# ảnh từng shot
def khung(k): a, b = moc[k]; return int((a + min(1.0, (b - a) * 0.6)) * 30)
for k in moc:
    p = f"out/st_{khung(k)}.png"
    if os.path.exists(p): Image.open(p).convert('RGB').resize((360, 640), Image.LANCZOS).save(f"{OUT}/img/{k}.jpg", quality=78)
# giọng
co_tieng = set()
for w in glob.glob(os.environ.get('AM', 'public/a_tho') + '/S*.wav'):
    k = os.path.basename(w)[:-4]
    if not re.fullmatch(r'S\d+B?_\d+', k): continue
    out = f'{OUT}/a/{k}.mp3'
    if not os.path.exists(out) or os.path.getmtime(out) < os.path.getmtime(w):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', out], check=True)
    co_tieng.add(k)

by = lambda arr: {k: [x for x in arr if x['key'] == k] for k in {x['key'] for x in arr}}
ST, TAG, SFX = by(C['sticker']), by(C['tag']), by(C['sfx'])
TEN_SFX = {'sfx_tat_manh': 'tát', 'sfx_dap': 'đập mạnh', 'sfx_trong': 'trống', 'sfx_vo': 'vỡ', 'sfx_bac': 'bạc leng keng', 'sfx_chen': 'chén', 'sfx_cua': 'cửa',
           'sfx_buoc': 'bước chân', 'sfx_but': 'bút lông', 'sfx_hut': 'hít sâu', 'sfx_chieng': 'chiêng', 'sfx_khoc1': 'khóc', 'sfx_khoc2': 'khóc', 'sfx_tram': 'trâm bạc rơi', 'sfx_roi': 'roi mây', 'sfx_tat': 'tát', 'sfx_khoc3': 'khóc', 'sfx_nac': 'nấc'}
TANG = {'het': 'cao', 'khocgap': 'cao', 'quat': 'cao', 'danh': 'cao', 'gap': 'gap', 'kegap': 'gap', 'lanhgap': 'gap',
        'thi': 'tram', 'sau': 'tram', 'buon': 'tram', 'so': 'tram', 'khoc': 'tram', 'doa': 'tram'}
CUNGD = {x['key']: x['chu'] for x in C['cung']}; cung = set(CUNGD)
CHUONG = {x['key'].split('_')[0]: x for x in C['chuong']}
KETQUA = lambda chu: chu.startswith('Kết quả')
THEM = set(json.load(open('out/doi_khoa.json'))['moi']) if os.path.exists('out/doi_khoa.json') else set()
ten_vai = lambda v: 'Người kể' if v == 'dan' else ('Tiểu thái giám' if v == 'tgvt' else G[v]['ten'])
THEM = set()

def tg(t): t = round(t); return f"{t // 60}:{t % 60:02d}"
canh = []
for c in kb['canh']:
    loi = []
    for i, (v, chu, cam) in enumerate(c['loi']):
        k = f"{c['id']}_{i}"
        loi.append({'k': k, 'ai': v, 'ten': ten_vai(v), 'chu': chu, 't': tg(moc[k][0]), 'am': k in co_tieng,
                    'st': [s['chu'] for s in ST.get(k, [])], 'the': [f"{x['ten']} — {x['phu']}" for x in TAG.get(k, [])],
                    'sfx': [TEN_SFX.get(x['f'], x['f'][4:]) for x in SFX.get(k, [])], 'cung': CUNGD.get(k, ''), 'them': False, 'kq': v == 'dan' and KETQUA(chu),
                    'tang': TANG.get(cam, 'binh')})
    # nhịp im (sticker không lời) của cảnh
    for ch in C['chuoi']:
        if ch['canh'] == c['id'] and ch.get('im'):
            k = ch['key']
            loi.append({'k': k, 'ai': '_', 'ten': 'Nhịp im', 'chu': '', 't': tg(moc[k][0]), 'am': False, 'st': [s['chu'] for s in ST.get(k, [])],
                        'the': [f"{x['ten']} — {x['phu']}" for x in TAG.get(k, [])], 'sfx': [], 'cung': CUNGD.get(k, '')})
    loi.sort(key=lambda x: moc[x['k']][0])
    shots = [s for s in M['shot'] if s['id'].split('_')[0] == c['id']]
    a = moc[min((x['k'] for x in loi), key=lambda k: moc[k][0])][0]
    b = max(moc[x['k']][1] for x in loi)
    noi_ = [C['nguon'][s['nguon']]['noi'] for s in shots if s['nguon'] in C['nguon']]
    ch = CHUONG.get(c['id'])
    canh.append({'chuong': {'so': ch['so'], 'ten': ch['ten'], 'phu': ch['phu']} if ch else None, 'id': c['id'], 'ten': c['ten'], 'a': tg(a), 'b': tg(b), 'dai': round(b - a, 1), 'luot': ' · '.join(dict.fromkeys(noi_)) or 'bản đồ Tử Cấm Thành',
                 'shot': [s['id'] for s in shots], 'loi': loi})

# nhạc: mốc bắt đầu từng đoạn
def moc_nhac(x):
    if x['tu'] == '0': return 0.0
    loai, k, d = x['tu'].split(':'); return moc[k][0 if loai == 'T' else 1] + float(d)
KIEU = {'gaycan': 'Gay cấn 138 BPM', 'hungtrang': 'Hùng tráng', 'cang': 'Căng dần', 'trangnghiem': 'Trang nghiêm', 'bian': 'Bí ẩn', 'utoi': 'U tối, dồn dần',
        'diunhe': 'Dịu nhẹ', 'treo': 'Treo lửng', 'cu': 'Nhạc bản đầu (Tập 1)'}
nhac = []
for i, x in enumerate(NH):
    a = moc_nhac(x); b = moc_nhac(NH[i + 1]) if i + 1 < len(NH) else tong
    nhac.append({'kieu': x['kieu'], 'ten': KIEU[x['kieu']], 'ghi': x['ghi'], 'a': tg(a), 'w': round((b - a) / tong * 100, 2)})

# giọng từng vai: câu mẫu = câu đầu tiên của vai
vai = {}
for c in canh:
    for x in c['loi']:
        if x['ai'] != '_' and x['ai'] not in vai:
            g = G.get(x['ai'], {})
            p = g.get('pitch');
            vai[x['ai']] = {'ai': x['ai'], 'ten': x['ten'], 'giong': g.get('voice', '') + (f" ({'+' if p > 0 else ''}{p:g} nửa cung)" if p else ''), 'k': x['k'], 'chu': x['chu'], 'am': x['am'],
                            'moi': x['ai'] in {'atruc', 'vuongtuong', 'nhiaca'}}
so_cau = {}
for c in canh:
    for x in c['loi']:
        if x['ai'] != '_': so_cau[x['ai']] = so_cau.get(x['ai'], 0) + 1
for v in vai.values(): v['n'] = so_cau[v['ai']]

KHUC = [('Hook', 'S1'), ('Tập trước', 'S2'), ('Tên tập + nhân vật mới', 'S3'), ('Chương 1 · Cây trâm', 'S5'), ('Chương 2 · Chiến công', 'S9'), ('Chương 3 · Sinh thần', 'S11')]
def bat_dau(cid): return min(moc[k][0] for k in moc if k.split('_')[0] == cid)
khuc = []
for i, (t, cid) in enumerate(KHUC):
    a = 0 if i == 0 else bat_dau(cid); b = bat_dau(KHUC[i + 1][1]) if i + 1 < len(KHUC) else tong
    khuc.append({'ten': t, 'a': tg(a), 'w': round((b - a) / tong * 100, 2)})

D = {'tong': tg(tong), 'giay': round(tong), 'canh': canh, 'nhac': nhac, 'vai': list(vai.values()), 'khuc': khuc, 'duyet': DUYET,
     'so': {'canh': len(canh), 'shot': len(M['shot']), 'cau': sum(1 for c in canh for x in c['loi'] if x['ai'] != '_'), 'the': len(C['tag']), 'st': len(C['sticker']),
            'cung': len(C['cung']), 'vai': len(vai), 'am': len(co_tieng), 'chuong': len(C['chuong'])},
     'hero': ['S1_0', 'S5_4', 'S7_7', 'S10_8', 'S11_7', 'S12_6'], 'mach': json.load(open('storyboard/mach.json')), 'gopy': json.load(open('storyboard/gopy.json')),
     'giong': json.load(open('storyboard/giong.json')), 'am': sorted(co_tieng)}
s = open('tools/sb.html').read().replace('__GVSUB__', html.escape(D['giong'].get('sub', ''))).replace('__DATA__', json.dumps(D, ensure_ascii=False).replace('</', '<\\/'))
open(f'{OUT}/index.html', 'w').write(s)
print('ok', D['so'], D['tong'])
