# Dựng dữ liệu cho storyboard v2 từ loi.json của hai bộ giọng: mốc cảnh, khung ảnh cần xuất, thông tin từng câu
import json, re, sys, os
os.makedirs('out', exist_ok=True)
from moc import moc, NGHI
B = 'public/a_bac/loi.json'; N = 'public/a_nam/loi.json'
LB = {x['ten']: x for x in json.load(open(B))}; LN = {x['ten']: x for x in json.load(open(N))}
M = moc(B); MN = moc(N)
T = lambda k, d=0: M[k][0] + d
E = lambda k, d=0: M[k][1] + d
def W(k, chu, d=0, lan=1):
    n = 0
    for w, s in LB[k]['w']:
        if re.sub(r'[^\w]', '', w.lower()).startswith(chu) and (n := n + 1) == lan: return M[k][0] + s + d
    return M[k][0] + d
SLAP = T('S7_0', 0.6); C1 = W('S12_0', 'còn', -0.1); C2 = W('S12_0', 'mượn', -0.05); C3 = W('S12_0', 'vẫn', -0.05)
anh = {'S1': [1.5], 'S2': [W('S2_1', 'đã', 0.3)], 'S3': [W('S3_1', 'nhưng', 0.6)], 'S4': [W('S4_0', 'vệt', 0.5), T('S4_1', 1.0)],
       'S5': [T('S5_1', 1.2)], 'S6': [W('S6_1', 'nhưng', 0.4)], 'S7': [SLAP + 0.5, T('S7_1', 0.8)], 'S8': [T('S8_1', 1.6)],
       'S9': [W('S9_1', 'chỉ', 0.5)], 'S10': [T('S10_1', 0.8), W('S10_2', 'nói', 0.3)], 'S11': [W('S11_1', 'bỏ', 0.5)],
       'S12': [T('S12_0', 0.6), C1 + 0.3, C2 + 0.3, C3 + 0.6], 'S13': [E('S13_0', 2.2)]}
canh = [f'S{i}' for i in range(1, 14)]
dau = {c: (0 if c == 'S1' else T(f'{c}_0', -0.25 if c == 'S2' else -0.2)) for c in canh}
cuoi = {c: (dau[canh[i + 1]] if i < 12 else M['END'][0]) for i, c in enumerate(canh)}
out = {'tong': round(M['END'][0], 1), 'tong_nam': round(MN['END'][0], 1), 'slap': round(SLAP, 2),
       'canh': {c: {'a': round(dau[c], 2), 'b': round(cuoi[c], 2), 'img': [int(round(t * 30)) for t in anh[c]]} for c in canh},
       'loi': {k: {'ai': x['ai'], 'cam': x['cam'], 'chu': x['chu'], 'db': x['dai'], 'dn': LN[k]['dai'], 'rb': x['diem'], 'rn': LN[k]['diem'],
                   'eb': x['dien'], 'en': LN[k]['dien']} for k, x in LB.items()}}
json.dump(out, open('out/sb_data.json', 'w'), ensure_ascii=False)
if len(sys.argv) > 1: print(' '.join(str(f) for c in canh for f in out['canh'][c]['img']))
else: print(json.dumps({c: out['canh'][c] for c in canh}, ensure_ascii=False)); print('tổng', out['tong'], 'nam', out['tong_nam'])
