import openpyxl, json, re, sys, collections
SRC = sys.argv[1]; OUT = sys.argv[2]
wb = openpyxl.load_workbook(SRC, data_only=True)

# ---------- taxonomy from BẢN ĐỒ ----------
ws = wb['BẢN ĐỒ']
rows = list(ws.iter_rows(values_only=True))
topics = collections.OrderedDict(); sits = []
for r in rows:
    if isinstance(r[0], int) and r[0] >= 100 and isinstance(r[1], int) and isinstance(r[2], str):
        code, muc, mucname, sit, desc = r[0], r[1], r[2], r[3], r[4]
        tgt_en, tgt_zh = r[7], r[8]
        if muc not in topics: topics[muc] = mucname
        sits.append({'c': code, 't': muc, 'n': sit, 'd': desc, 'ge': tgt_en or 0, 'gz': tgt_zh or 0})
tax = {'topics': [{'t': k, 'n': v} for k, v in topics.items()], 'sits': sits}

# ---------- cards from KHO ----------
ws = wb['KHO']
cards = []
for r in ws.iter_rows(min_row=5, values_only=True):
    if r[1] in (None, ''): continue
    def s(v):
        if v is None: return ''
        return str(v).strip()
    c = {
        'id': 'k%04d' % int(r[0]),
        'm': 'kho',
        'l': s(r[9]),
        'x': s(r[1]),
        'p': s(r[2]),
        'v': s(r[3]),
        'e1': s(r[4]),
        'e2': s(r[5]),
        'n': s(r[6]),
        's': s(r[7]),
        't': int(r[12]),
        'c': int(r[11]),
        'cf': s(r[14]),
    }
    if s(r[22]) == '✔': c['old'] = 1
    # drop empty fields to save space
    c = {k: v for k, v in c.items() if v not in ('', None)}
    c.update({'st': 0, 'ca': '2026-12-17'})
    cards.append(c)

# ---------- rules from LUẬT ----------
ws = wb['LUẬT']
rows = list(ws.iter_rows(min_row=5, values_only=True))
t1, t2, src, verbs, parts = [], [], {}, [], []
for r in rows:
    if r[0] not in (None, '') and r[2] not in (None, ''):
        t1.append([str(r[0]).strip(), {'từ': 'w', 'chứa': 'c', 'đầu': 'p'}[r[1]], int(r[2]), int(r[3])])
    if r[8] not in (None, '') and r[10] not in (None, ''):
        t2.append([str(r[8]).strip(), {'từ': 'w', 'chứa': 'c', 'đầu': 'p'}[r[9]], int(r[10]), int(r[11])])
    if r[16] not in (None, '') and isinstance(r[17], int):
        src[str(r[16]).strip()] = int(r[17])
    if r[19] not in (None, ''): verbs.append(str(r[19]).strip())
    if r[20] not in (None, ''): parts.append(str(r[20]).strip())
rules = {'t1': t1, 't2': t2, 'src': src, 'verbs': verbs, 'parts': parts}

# ---------- helper normalised text, to validate the JS port later ----------
ws = wb['KHO']
check = []
for r in ws.iter_rows(min_row=5, values_only=True):
    if r[1] in (None, ''): continue
    check.append({'id': 'k%04d' % int(r[0]), 'cx': r[24], 'cv': r[25], 'auto': r[10], 'final': r[11], 'manual': r[8], 'cf': r[14]})

json.dump(tax, open(OUT + '/taxonomy.json', 'w'), ensure_ascii=False, indent=0)
json.dump(cards, open(OUT + '/cards.json', 'w'), ensure_ascii=False)
json.dump(rules, open(OUT + '/rules.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(check, open(OUT + '/check.json', 'w'), ensure_ascii=False)
print('topics', len(tax['topics']), 'sits', len(sits), 'cards', len(cards))
print('t1', len(t1), 't2', len(t2), 'src', src, 'verbs', len(verbs), 'parts', len(parts), parts)
print('weights t1', collections.Counter(x[3] for x in t1), 'weights t2', collections.Counter(x[3] for x in t2))
print('types t1', collections.Counter(x[1] for x in t1), 'types t2', collections.Counter(x[1] for x in t2))
