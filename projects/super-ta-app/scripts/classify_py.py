import json, re, sys, collections
B = sys.argv[1]
rules = json.load(open(B + '/rules.json')); cards = json.load(open(B + '/cards.json')); check = json.load(open(B + '/check.json'))
chk = {c['id']: c for c in check}
HAN = re.compile(r'[\u3400-\u9fff]')
PUNCT = set('!"#$%&()*+,-./:;<=>?@[\\]^_`{|}~，。！？；：、“”‘’…·—–（）【】「」《》〈〉')
def clean(s):
    s = (s or '').lower().replace("'", '').replace('’', '').replace('‘', '')
    s = ''.join(' ' if ch in PUNCT else ch for ch in s)
    return re.sub(r'\s+', ' ', s).strip()
def best(table, text, tie_base):
    padded = ' ' + text + ' '
    bs, bc, bw = -1, None, 0
    for i, (kw, typ, code, w) in enumerate(table):
        if typ == 'w': hit = (' ' + kw + ' ') in padded
        elif typ == 'p': hit = (' ' + kw) in padded
        else: hit = kw in text
        if hit:
            sc = w * 1e8 + len(kw) * 1e5 + (tie_base - i)
            if sc > bs: bs, bc, bw = sc, code, w
    return bs, bc, bw
VERBS = set(rules['verbs']); PARTS = set(rules['parts'])
def classify(x, v, src):
    if src in rules['src']: return rules['src'][src], 'Nguồn'
    cx, cv = clean(x), clean(v)
    s1, c1, w1 = best(rules['t1'], cx, 100000)
    s2, c2, w2 = best(rules['t2'], cv, 50000)
    words = cx.split()
    s3 = -1
    if 2 <= len(words) <= 4 and not HAN.search(cx) and words[0] in VERBS and words[1] in PARTS:
        s3 = 7 * 1e8 + len(cx) * 1e5
    m = max(s1, s2, s3)
    if m < 0: return 9901, '—'
    if m == s3: return 1301, 'Cao'
    if m == s1: return c1, ('Cao' if w1 >= 5 else 'Thấp')
    return c2, ('Vừa' if w2 >= 5 else 'Thấp')
ok = 0; bad = []
for c in cards:
    k = chk[c['id']]
    code, cf = classify(c['x'], c.get('v', ''), c.get('s', ''))
    if code == k['auto']: ok += 1
    else: bad.append((c['id'], c['x'][:40], code, k['auto'], cf, k['cf']))
print('agree with spreadsheet auto:', ok, '/', len(cards))
for b in bad[:25]: print(b)
