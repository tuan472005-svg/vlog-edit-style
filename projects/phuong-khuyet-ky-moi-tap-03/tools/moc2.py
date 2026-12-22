# Mốc thời gian Tập 2 (giống src/thoigian.ts) → in khung đại diện cho từng shot (để render ảnh storyboard).
#   python3 tools/moc2.py [src/loi.json] > out/moc.json
import json, sys
loi = {x['ten']: x for x in json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'src/loi.json'))}
canh = json.load(open('src/canh.json'))
import re
TS = open('src/thoigian.ts').read(); so = lambda ten: float(re.search(ten + r' = ([\d.]+)', TS).group(1))
MOC, t, truoc = {}, so('BAT_DAU'), ''
for c in canh['chuoi']:
    dai = c['im'] if c.get('im') else loi[c['key']]['dai']
    if truoc and c['canh'] != truoc: t += so('GIUA_CANH')
    MOC[c['key']] = (t, t + dai)
    t += dai + so('GIUA_CAU') + (c.get('nghi') or 0)
    truoc = c['canh']
tong = MOC[canh['chuoi'][-1]['key']][1] + so('CUOI')
out = []
for i, s in enumerate(canh['shot']):
    a = 0 if i == 0 else MOC[s['loi'][0]['key']][0] - 0.22
    b = MOC[canh['shot'][i + 1]['loi'][0]['key']][0] - 0.22 if i < len(canh['shot']) - 1 else tong
    k0 = s['loi'][0]['key']
    tm = min(MOC[k0][1] - 0.2, MOC[k0][0] + 2.2)   # lúc sticker/thẻ tên của câu đầu đã hiện
    out.append({'id': s['id'], 'nguon': s['nguon'], 'a': round(a, 2), 'b': round(b, 2), 'f': round(tm * 30), 'keys': [x['key'] for x in s['loi']]})
json.dump({'tong': round(tong, 2), 'moc': {k: [round(a, 2), round(b, 2)] for k, (a, b) in MOC.items()}, 'shot': out}, sys.stdout, ensure_ascii=False)
