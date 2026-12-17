import json, re, sys, unicodedata
B = sys.argv[1]
rules = json.load(open(B + '/rules.json')); cards = json.load(open(B + '/cards.json')); check = json.load(open(B + '/check.json'))
chk = {c['id']: c for c in check}
HAN = re.compile(r'[\u3400-\u9fff]')
def clean(s):
    s = (s or '').lower()
    s = s.replace("'", '').replace('’', '').replace('‘', '')
    s = re.sub(r"[^\w\s]|_", ' ', s)   # punctuation -> space (\w keeps letters incl. diacritics and CJK)
    s = re.sub(r'\s+', ' ', s).strip()
    return s
mism = 0
for c in cards:
    k = chk[c['id']]
    if clean(c['x']) != (k['cx'] or ''):
        mism += 1
        if mism < 12: print('X', repr(c['x']), '|', repr(clean(c['x'])), '|', repr(k['cx']))
print('text mismatches', mism)
mism = 0
for c in cards:
    k = chk[c['id']]
    if clean(c.get('v','')) != (k['cv'] or ''):
        mism += 1
        if mism < 12: print('V', repr(c.get('v')), '|', repr(clean(c.get('v',''))), '|', repr(k['cv']))
print('meaning mismatches', mism)
