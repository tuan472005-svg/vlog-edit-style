"""build_pydict.py — tạo apphsk/js/pydict.js: dữ liệu phiên âm cho bộ máy pinyin của app (js/zhpy.js).

Nguồn (đều đã ghi trong README):
  - CVDICT (CC BY-SA 4.0): phiên âm của từ và chữ.
  - drkameleon/complete-hsk-vocabulary (MIT): danh sách từ HSK 1–9 + thứ hạng thông dụng.
  - apphsk/data/hsk1–5.json (tạo bởi build_hsk.py): phiên âm chuẩn của từ HSK trong app (ưu tiên cao nhất).
Kết quả dùng giấy phép CC BY-SA 4.0 như các file data/.

Chạy:  python3 -I scripts/build_pydict.py <CVDICT.u8> <complete.min.json>
"""
import json, re, sys, os, collections

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, '..', 'apphsk')
HAN = re.compile(r'^[\u3400-\u4dbf\u4e00-\u9fff]+$')
T = {'a': 'āáǎà', 'e': 'ēéěè', 'i': 'īíǐì', 'o': 'ōóǒò', 'u': 'ūúǔù', 'ü': 'ǖǘǚǜ'}


def mark(b, t):
    if t in (0, 5):
        return b
    for v in 'ae':
        if v in b:
            return b.replace(v, T[v][t - 1], 1)
    if 'ou' in b:
        return b.replace('o', T['o'][t - 1], 1)
    for i in range(len(b) - 1, -1, -1):
        if b[i] in T:
            return b[:i] + T[b[i]][t - 1] + b[i + 1:]
    return b


def syls(num):
    """'ni3 hao3' / 'zhe4r' / 'xie4xie' / 'nu:3' → ['nǐ','hǎo'] …  (None nếu không đọc được)"""
    num = num.lower().replace('u:', 'ü').replace('v', 'ü')
    out = []
    for tok in re.split(r"[\s'’·,]+", num):
        if not tok:
            continue
        pos = 0
        for m in re.finditer(r'([a-zü]+?)([1-5])|([a-zü]+)$', tok):
            if m.start() != pos:
                return None
            pos = m.end()
            if m.group(3):
                out.append(m.group(3))
            else:
                out.append(mark(m.group(1), int(m.group(2))))
        if pos != len(tok):
            return None
    return out or None


def strip(y):
    return ''.join({'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a', 'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e', 'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i',
                    'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o', 'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u', 'ǖ': 'ü', 'ǘ': 'ü', 'ǚ': 'ü', 'ǜ': 'ü'}.get(ch, ch) for ch in y)


def ok_syl(s):
    return bool(re.fullmatch(r'[a-zāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜńňǹḿ]+', s))


cvd_path, comp_path = sys.argv[1], sys.argv[2]

# 1) từ HSK trong app (đã có biến điệu 一/不, thanh nhẹ, 儿hoá)
app = {}
app_single = {}
adj = set()
for n in range(1, 6):
    d = json.load(open(os.path.join(APP, 'data', f'hsk{n}.json'), encoding='utf8'))
    for w in d['w']:
        hz, pos, num = w[1], w[5] or '', w[6] or ''
        if not HAN.match(hz):
            continue
        s = syls(num)
        if not s or len(s) != len(hz):
            continue
        if len(hz) == 1:
            app_single.setdefault(hz, s[0])
        elif hz not in app:
            app[hz] = s
        if re.search('tính từ|phó từ', pos) and len(hz) >= 2:
            adj.add(hz)

# 2) danh sách HSK 1–9 đầy đủ + thứ hạng thông dụng
comp = {}
comp_rank = {}
for e in json.load(open(comp_path, encoding='utf8')):
    hz = e.get('s', '')
    if not HAN.match(hz):
        continue
    q = e.get('q') or 10 ** 6
    for f in e.get('f', []):
        s = syls(f.get('i', {}).get('n', ''))
        if s and len(s) == len(hz):
            if hz not in comp or q < comp_rank[hz]:
                comp[hz] = s
                comp_rank[hz] = q
            break
hskchars = set(''.join(comp)) | set(''.join(app)) | set(app_single)

# 3) CVDICT
cvd = collections.defaultdict(list)          # giản thể → [(âm tiết, viết hoa?, biến thể?)]
trad1 = {}                                     # chữ phồn thể đơn → cách đọc (dự phòng khi dữ liệu lẫn chữ phồn thể)
line_re = re.compile(r'^(\S+) (\S+) \[([^\]]+)\] /(.*)/$')
for line in open(cvd_path, encoding='utf8'):
    if line.startswith('#'):
        continue
    m = line_re.match(line.strip())
    if not m:
        continue
    simp, num, defs = m.group(2), m.group(3), m.group(4)
    if not HAN.match(simp):
        continue
    s = syls(num)
    if not s or len(s) != len(simp) or not all(ok_syl(x) for x in s):
        continue
    cap = num[:1].isupper()
    if len(m.group(1)) == 1 and m.group(1) != simp and not cap:
        trad1.setdefault(m.group(1), s[0])
    var = bool(re.match(r'(old |archaic )?variant of|dị thể|biến thể', defs, re.I))
    cvd[simp].append((s, cap, var))

# 4) cách đọc mặc định của từng chữ
cnt = collections.defaultdict(collections.Counter)
for hz, s in comp.items():
    if len(hz) > 1:
        for c, y in zip(hz, s):
            cnt[c][y] += 3
for hz, lst in cvd.items():
    if len(hz) > 1:
        s = next((x[0] for x in lst if not x[1] and not x[2]), lst[0][0])
        for c, y in zip(hz, s):
            cnt[c][y] += 1
chars = set(hskchars)
for hz in cvd:
    if len(hz) > 1:
        chars.update(hz)
chars.update(h for h in cvd if len(h) == 1)
# chữ hiếm (chỉ xuất hiện ≤ 1 lần trong từ điển, không thuộc HSK) bỏ để file nhẹ
usage = collections.Counter(c for hz in cvd for c in hz)
chars = {c for c in chars if c in hskchars or usage[c] >= 2}

OVERRIDE = {'的': 'de', '了': 'le', '着': 'zhe', '得': 'de', '地': 'dì', '还': 'hái', '长': 'cháng', '行': 'xíng', '重': 'zhòng',
            '只': 'zhǐ', '种': 'zhǒng', '都': 'dōu', '少': 'shǎo', '好': 'hǎo', '中': 'zhōng', '为': 'wèi', '要': 'yào', '便': 'biàn',
            '觉': 'jué', '数': 'shù', '教': 'jiāo', '乐': 'lè', '和': 'hé', '差': 'chà', '发': 'fā', '干': 'gàn', '看': 'kàn', '空': 'kōng',
            '相': 'xiāng', '假': 'jiǎ', '应': 'yīng', '当': 'dāng', '正': 'zhèng', '角': 'jiǎo', '参': 'cān', '背': 'bèi', '倒': 'dào',
            '处': 'chù', '系': 'xì', '量': 'liàng', '朝': 'cháo', '一': 'yī', '不': 'bù', '个': 'gè', '么': 'me', '吗': 'ma', '呢': 'ne',
            '吧': 'ba', '啊': 'a', '们': 'men', '子': 'zǐ', '头': 'tóu', '那': 'nà', '哪': 'nǎ', '谁': 'shéi', '什': 'shén', '儿': 'ér',
            '大': 'dà', '会': 'huì', '没': 'méi', '分': 'fēn', '期': 'qī', '车': 'chē', '传': 'chuán', '藏': 'cáng', '调': 'diào',
            '更': 'gèng', '还': 'hái', '降': 'jiàng', '结': 'jié', '尽': 'jìn', '将': 'jiāng', '据': 'jù', '卡': 'kǎ', '落': 'luò',
            '模': 'mó', '难': 'nán', '片': 'piàn', '强': 'qiáng', '曲': 'qǔ', '色': 'sè', '省': 'shěng', '似': 'sì', '同': 'tóng',
            '为': 'wèi', '相': 'xiāng', '兴': 'xìng', '嗯': 'ǹg', '血': 'xuè', '与': 'yǔ', '载': 'zài', '只': 'zhǐ', '转': 'zhuǎn', '作': 'zuò'}
single_comp = {hz: s[0] for hz, s in comp.items() if len(hz) == 1}
default = {}
for c in chars:
    if c in OVERRIDE:
        default[c] = OVERRIDE[c]
    elif c in app_single:
        default[c] = app_single[c]
    elif c in single_comp:
        default[c] = single_comp[c]
    elif cnt[c]:
        default[c] = cnt[c].most_common(1)[0][0]
    elif c in cvd:
        lst = cvd[c]
        default[c] = next((x[0][0] for x in lst if not x[1] and not x[2]), lst[0][0][0])

# 5) từ đọc khác cách đọc mặc định của từng chữ
words = {}
cands = set(app) | {h for h in comp if len(h) > 1} | {h for h in cvd if 2 <= len(h) <= 4 and all(c in hskchars for c in h)}
for hz in cands:
    if not (2 <= len(hz) <= 6) or not all(c in default for c in hz):
        continue
    if hz in app:
        s = app[hz]
    elif hz in comp:
        s = comp[hz]
    else:
        lst = cvd[hz]
        low = [x for x in lst if not x[1] and not x[2]]
        if not low and len(hz) < 2:
            continue
        s = (low or lst)[0][0]
    base = [default[c] for c in hz]
    if s == base:
        continue
    if hz not in app:
        # ghép được từ các từ HSK của app (vd 在那儿 = 在 + 那儿) và chỉ khác thanh nhẹ → tin danh sách của app
        comp_r, i = [], 0
        while i < len(hz):
            L = next((L for L in range(min(6, len(hz) - i), 1, -1) if hz[i:i + L] in app), 1)
            comp_r += app[hz[i:i + L]] if L > 1 else [default[hz[i]]]
            i += L
        if comp_r != base and [strip(x) for x in comp_r] == [strip(x) for x in s]:
            continue
    if hz not in app and hz not in comp:
        # từ chỉ có trong CVDICT: chỉ giữ khi khác ở chữ đa âm (khác âm, không chỉ khác thanh nhẹ) — để file nhẹ;
        # bỏ khi chỗ khác là trợ từ rất hay đứng sau từ khác (到了 liǎo, 的姐 dī, 穿着 zhuó…) để không đọc sai câu thường
        if not any(a != b and strip(a) != strip(b) for a, b in zip(s, base)):
            continue
        if any(a != b and c in '了着的得地过么呢吧啊都' for c, a, b in zip(hz, s, base)):
            continue
    words[hz] = s
for k, v in {'穿着': 'chuān zhe', '睡觉': 'shuì jiào', '一觉': 'yí jiào', '午觉': 'wǔ jiào', '长得': 'zhǎng de', '觉得': 'jué de', '记得': 'jì de', '认得': 'rèn de', '晓得': 'xiǎo de', '得到': 'dé dào', '得了': 'dé le'}.items():
    words[k] = v.split()

# từ ít gặp nhưng trùng với cụm rất thường gặp (都会 dūhuì "đô thị" ≠ 都会 dōu huì "đều sẽ")
for k in ('都会',):
    words.pop(k, None)

# 6) các cách đọc có thật của chữ đa âm (để đối chiếu pinyin AI ghi)
multi = {}
for c in chars:
    rs = []
    for s, cap, var in cvd.get(c, []):
        if not cap and s[0] not in rs:
            rs.append(s[0])
    if len(rs) > 1:
        multi[c] = rs[:5]

# chữ phồn thể lẫn trong dữ liệu của app (vd 別 trong một câu ví dụ HSK4) cũng có pinyin
import glob
for f in glob.glob(os.path.join(APP, 'data', '*.json')):
    for c in set(re.findall(r'[\u3400-\u4dbf\u4e00-\u9fff]', open(f, encoding='utf8').read())):
        if c not in default and c in trad1:
            default[c] = trad1[c]
for c, y in default.items():
    assert ok_syl(y), (c, y)
pyc = ''.join(c + default[c] for c in sorted(default))
pyw = '|'.join(k + ':' + ' '.join(v) for k, v in sorted(words.items()))
pym = '|'.join(c + ':' + ','.join(v) for c, v in sorted(multi.items()))
for part in (pyc, pyw, pym):
    assert re.fullmatch(r'[\u3400-\u4dbf\u4e00-\u9fffa-zāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜńňǹḿ:|, ]*', part)
out = f"""/* pydict.js — dữ liệu phiên âm, tạo bởi scripts/build_pydict.py từ CVDICT (CC BY-SA 4.0), complete-hsk-vocabulary (MIT)
   và danh sách từ HSK của app. Giấy phép: CC BY-SA 4.0. Không sửa tay.
   PYC: chữ + cách đọc mặc định · PYW: từ đọc khác cách đọc mặc định (từ:âm âm|…) · PYM: các cách đọc của chữ đa âm · PYADJ: tính từ/phó từ HSK */
'use strict';
const PYC = {json.dumps(pyc, ensure_ascii=False)};
const PYW = {json.dumps(pyw, ensure_ascii=False)};
const PYM = {json.dumps(pym, ensure_ascii=False)};
const PYADJ = new Set({json.dumps(sorted(adj), ensure_ascii=False)});
"""
open(os.path.join(APP, 'js', 'pydict.js'), 'w', encoding='utf8').write(out)
print('chars', len(default), 'words', len(words), 'multi', len(multi), 'adj', len(adj), 'bytes', len(out.encode('utf8')))
