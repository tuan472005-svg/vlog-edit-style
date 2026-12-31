# Soát nuốt chữ: nghe lại từng câu bằng Whisper medium, so với kịch bản (bỏ dấu thanh để không phạt giọng Nam), báo câu thiếu chữ
import json, sys, re, difflib, unicodedata
from faster_whisper import WhisperModel
D = sys.argv[1]; chi = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None
L = json.load(open(D + '/loi.json'))
m = WhisperModel('medium', device='cpu', compute_type='int8')
def khong_dau(s):
    s = unicodedata.normalize('NFD', s.lower().replace('đ', 'd'))
    return re.sub(r'[^a-z0-9 ]', ' ', ''.join(c for c in s if unicodedata.category(c) != 'Mn'))
kq = []
for x in L:
    if chi and x['ten'] not in chi: continue
    segs, _ = m.transcribe(f"{D}/{x['ten']}.wav", language='vi', beam_size=5, initial_prompt='Quý phi, bổn cung, nương nương, Hoàng hậu, tần thiếp, Triệu thị')
    nghe = ' '.join(s.text for s in segs).strip()
    a, b = khong_dau(x['chu']).split(), khong_dau(nghe).split()
    sm = difflib.SequenceMatcher(None, a, b); khop = sum(bl.size for bl in sm.get_matching_blocks())
    thieu = [a[i1:i2] for op, i1, i2, j1, j2 in sm.get_opcodes() if op == 'delete']
    ty = khop / len(a)
    kq.append((x['ten'], x['ai'], round(ty, 2), len(b) / len(a), nghe, thieu))
    print(f"{x['ten']:6} {x['ai']:10} khớp {ty:.2f} số chữ {len(b)}/{len(a)} | {nghe}" + (f"  THIẾU {thieu}" if thieu else ''), flush=True)
json.dump(kq, open(D + '/soat.json', 'w'), ensure_ascii=False, indent=1)
