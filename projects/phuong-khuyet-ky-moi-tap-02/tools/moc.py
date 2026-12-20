# Mốc thời gian giống src/thoigian.ts (để chọn đoạn render)
import json, sys
NGHI = {'S7_0': 1.7, 'S7_1': 0.9, 'S9_0': 0.75, 'S10_0': 0.8, 'S11_0': 0.85, 'S12_0': 0.35}
def moc(p):
    L = json.load(open(p)); t = 0.9; tr = ''; M = {}
    for x in L:
        if tr and x['canh'] != tr: t += 0.4
        M[x['ten']] = (t, t + x['dai']); t += x['dai'] + NGHI.get(x['ten'], 0.22); tr = x['canh']
    M['END'] = (M[L[-1]['ten']][1] + 4.6,) * 2
    return M
if __name__ == '__main__':
    M = moc(sys.argv[1])
    for k, v in M.items(): print(k, round(v[0], 2), round(v[1], 2))
