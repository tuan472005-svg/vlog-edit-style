#!/usr/bin/env python3
"""Build the HSK 3.0 (2025 syllabus) data files for apphsk/.

Usage: python3 scripts/build_hsk.py <source-dir> [out-dir]

<source-dir> must hold (download them yourself, see README):
  ofou/词汇.csv, ofou/手写汉字.csv, ofou/语法.csv   github.com/ofou/hsk (MIT) – mirror of chinesetest.cn/syllabus
  CVDICT.u8                                          github.com/ph0ngp/CVDICT (CC BY-SA 4.0) – Chinese→Vietnamese
  hanviet.csv                                        github.com/ph0ngp/hanviet-pinyin-wordlist (MIT) – Hán Việt by pinyin
  hsk30.json                                         github.com/bezlant/hsk-3-vocabulary (CC BY-SA 4.0) – traditional forms
  complete.min.json                                  github.com/drkameleon/complete-hsk-vocabulary (MIT) – frequency rank

Writes <out-dir>/hsk1.json … hsk5.json:
  {"lv": n, "w": [[no, word, pinyin, hanviet, nghia, pos, 'ni3 hao3'], …],   # learning order (starter words, then frequency)
   "g": [[no, category, content, examples], …],                  # grammar points of this level
   "h": "…"}                                                       # characters to hand-write introduced at this level
"""
import csv, json, re, sys, unicodedata
from pathlib import Path

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else 'build/hsk-src')
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else Path(__file__).resolve().parent.parent / 'apphsk' / 'data')
LEVELS = {'一级': 1, '二级': 2, '三级': 3, '四级': 4, '五级': 5}

# ---------- pinyin helpers ----------
TONES = {'a': 'āáǎà', 'e': 'ēéěè', 'i': 'īíǐì', 'o': 'ōóǒò', 'u': 'ūúǔù', 'ü': 'ǖǘǚǜ'}
MARK2 = {ch: (base, i + 1) for base, s in TONES.items() for i, ch in enumerate(s)}


def num2mark(syl):
    """'nu:3' -> 'nǚ', 'ba5' -> 'ba'"""
    syl = syl.lower().replace('u:', 'ü').replace('v', 'ü')
    m = re.fullmatch(r'([a-zü]+)([1-5])', syl)
    if not m:
        return syl
    s, t = m.group(1), int(m.group(2))
    if t == 5:
        return s
    for v in ('a', 'e'):
        if v in s:
            return s.replace(v, TONES[v][t - 1], 1)
    if 'ou' in s:
        return s.replace('o', TONES['o'][t - 1], 1)
    for i in range(len(s) - 1, -1, -1):
        if s[i] in TONES:
            return s[:i] + TONES[s[i]][t - 1] + s[i + 1:]
    return s


def toneless(p):
    out = []
    for ch in p.lower():
        out.append(MARK2[ch][0] if ch in MARK2 else ch)
    return re.sub(r"[^a-zü]", '', ''.join(out))


def norm(p):
    return re.sub(r"[\s'’·\-]", '', unicodedata.normalize('NFC', p.lower()))


# ---------- sources ----------
def read_csv(p):
    return list(csv.DictReader(open(p, encoding='utf-8-sig')))


vocab = read_csv(SRC / 'ofou' / '词汇.csv')
hand = read_csv(SRC / 'ofou' / '手写汉字.csv')
gram = read_csv(SRC / 'ofou' / '语法.csv')

cv = {}
for line in open(SRC / 'CVDICT.u8', encoding='utf-8'):
    if line.startswith('#'):
        continue
    m = re.match(r'(\S+) (\S+) \[([^\]]+)\] /(.*)/\s*$', line)
    if m:
        trad, simp, pin, senses = m.groups()
        cv.setdefault(simp, []).append((trad, pin.split(), [s for s in senses.split('/') if s]))

hv = {}
for r in read_csv(SRC / 'hanviet.csv'):
    try:
        vals = json.loads(r['hanviet'].replace("'", '"'))
    except Exception:
        vals = [r['hanviet']]
    vals = [v for v in vals if v]
    if vals:
        hv.setdefault(r['char'], []).append((r['pinyin'], vals))

trad_of = {}
for x in json.load(open(SRC / 'hsk30.json', encoding='utf-8')):
    trad_of.setdefault(x['simplified'], x['traditional'])

freq = {}
for x in json.load(open(SRC / 'complete.min.json', encoding='utf-8')):
    q = x.get('q')
    if q:
        freq[x['s']] = min(q, freq.get(x['s'], 10 ** 9))

# ---------- syllables ----------
from collections import Counter
_sc = Counter()
for _ents in cv.values():
    for _t, _pin, _s in _ents:
        for _x in _pin:
            _b = re.sub(r'[1-5]$', '', _x.lower()).replace('u:', 'ü')
            if re.fullmatch(r'[a-zü]+', _b) and re.search('[aeiouü]', _b):
                _sc[_b] += 1
SYL = {k for k, v in _sc.items() if v >= 2} | {'m', 'n', 'ng', 'hm', 'hng', 'nin', 'shei', 'zhei', 'nei', 'den', 'nou'}


def segment(pin, word):
    """official pinyin -> 'ni3 hao3' (tone 5 = neutral, sandhi kept as printed)"""
    pin = re.split(r'[/／,，]', pin)[0]
    if word.endswith('儿') and len(word) > 1 and toneless(pin).endswith('r'):
        got = _segment(pin, len(word) - 1, True)
        if got and len(got.split()) == len(word) - 1:
            return got
    return _segment(pin, len(word), False)


def _segment(pin, target, erhua):
    letters, tones = [], []
    for ch in unicodedata.normalize('NFC', pin).lower():
        if ch in MARK2:
            b, t = MARK2[ch]; letters.append(b); tones.append(t)
        elif ch in "'’ ·":
            letters.append('|'); tones.append(0)
        elif ch.isalpha():
            letters.append(ch); tones.append(0)
    seq = ''.join(letters)
    tail = ''
    if erhua and seq.endswith('r'):
        seq, tones, tail = seq[:-1], tones[:-1], 'r'
    best = []

    def go(i, acc):
        if len(best) > 40:
            return
        if i == len(seq):
            best.append(list(acc)); return
        if seq[i] == '|':
            go(i + 1, acc); return
        for j in range(min(len(seq), i + 6), i, -1):
            piece = seq[i:j]
            if '|' in piece:
                continue
            if piece in SYL:
                acc.append((i, j)); go(j, acc); acc.pop()
    go(0, [])
    if not best:
        return None

    def legal(b):
        # chính tả pinyin: âm tiết không đứng đầu mà bắt đầu bằng a/o/e thì phải có dấu ' phía trước
        # (dàngāo = dàn|gāo, không phải dàng|āo); mỗi âm tiết tối đa 1 dấu thanh
        for k, (i, j) in enumerate(b):
            if k and seq[i] in 'aoe' and seq[i - 1] != '|':
                return False
            if sum(1 for x in tones[i:j] if x) > 1:
                return False
        return True
    pick = next((b for b in best if len(b) == target and legal(b)), None) or next((b for b in best if len(b) == target), best[0])
    out = []
    for i, j in pick:
        t = next((x for x in tones[i:j] if x), 5)
        out.append(seq[i:j] + str(t))
    if tail:
        out[-1] += 'r'
    return ' '.join(out)


# ---------- meanings ----------
SKIP = re.compile(r'^(biến thể|dùng trong|viết tắt|cũng đọc|xem |họ |\(họ\)|tên riêng|như 了|nghĩa cổ|cổ văn|\(cổ\)|\(văn cổ\)|\(từ tượng thanh\))', re.I)
# senses of homographs (word1 / word2 …) and words whose dictionary order puts a rare sense first
MANUAL = {
    '本1': 'quyển, cuốn (lượng từ cho sách, vở)', '本2': 'gốc, vốn; bản thân, này (本人, 本地)',
    '点1': 'giờ (3点 = 3 giờ); chút, một ít', '点2': 'chấm, điểm; gọi (món); bấm, nhấn',
    '和1': 'và, với', '会1': 'biết (làm gì, do học mà biết); có thể, sẽ', '会2': 'cuộc họp, hội',
    '两1': 'hai (dùng trước lượng từ: 两个人)', '两2': 'lạng (đơn vị khối lượng = 50 g)',
    '喂1': 'alô (nghe điện thoại); này!', '别1': 'đừng, chớ', '别2': 'khác (别人, 别的); chia tay',
    '打1': 'đánh; gọi (điện thoại); chơi (bóng)', '等1': 'đợi, chờ', '等2': 'vân vân; bậc, hạng',
    '过去1': 'đi qua, qua đó', '过去2': 'quá khứ, trước đây', '花1': 'hoa', '花2': 'tiêu (tiền, thời gian)',
    '面1': 'mì, sợi mì', '面2': 'mặt; phía, bên', '站1': 'đứng', '站2': 'trạm, bến, ga',
    '才1': 'mới (muộn hơn dự kiến: 他十点才来)', '才2': 'tài năng, nhân tài', '该1': 'nên, phải; đến lượt',
    '乘1': 'đi (xe, tàu, máy bay)', '生1': 'sinh, đẻ; sống; sống (chưa chín)', '生2': 'học sinh, người (学生, 医生)',
    '省1': 'tỉnh', '省2': 'tiết kiệm', '为1': 'là, làm, trở thành', '之1': 'của (văn viết: 之一 = một trong)',
    '转机1': 'chuyển chuyến bay, quá cảnh', '作为1': 'với tư cách là; coi như', '称1': 'gọi là, xưng',
    '称2': 'cân (khối lượng)', '成年1': 'trưởng thành, đến tuổi người lớn', '调1': 'điều động, thuyên chuyển; giọng, điệu',
    '副1': 'phó (phó giám đốc); bộ, đôi (lượng từ: 一副眼镜)', '命1': 'mạng sống, tính mạng; số mệnh',
    '吧': 'nhé, chứ, đi (trợ từ cuối câu: gợi ý, đoán)', '的': 'của; (trợ từ sau định ngữ)', '了': 'rồi, đã (trợ từ hoàn thành / thay đổi)',
    '个': 'cái, chiếc, người (lượng từ chung)', '得': 'được, đến mức (trợ từ bổ ngữ: 说得很好)', '地': 'một cách (trợ từ trước động từ: 慢慢地走)',
    '着': 'đang (trợ từ tiếp diễn: 坐着)', '过': 'đã từng (trợ từ: 去过); đi qua', '呢': 'thì sao? còn…? (trợ từ hỏi); đang',
    '吗': '…không? (trợ từ hỏi có/không)', '啊': 'à, a, nhé (trợ từ cảm thán)', '还': 'còn, vẫn; vẫn còn',
    '在': 'ở, tại; đang (在吃饭)', '有': 'có', '没': 'không, chưa (phủ định của 有 / quá khứ)', '和': 'và, với',
    '是': 'là', '不': 'không (phủ định)', '都': 'đều, tất cả', '也': 'cũng', '就': 'thì, liền, ngay; chính là',
    '要': 'muốn, cần; sắp', '想': 'muốn; nghĩ, nhớ', '能': 'có thể (đủ khả năng / được phép)', '可以': 'có thể, được phép',
    '对': 'đúng; đối với, với', '给': 'cho, đưa', '让': 'để, bảo, khiến', '把': 'đem, lấy (câu chữ 把); cái (lượng từ ghế, dao)',
    '被': 'bị, được (câu bị động)', '比': 'so với, hơn (câu so sánh)', '从': 'từ', '到': 'đến, tới', '跟': 'với, cùng; theo',
    '多': 'nhiều; bao nhiêu (多大)', '少': 'ít', '几': 'mấy (hỏi số ít)', '怎么': 'thế nào, sao', '怎么样': 'thế nào, ra sao',
    '什么': 'gì, cái gì', '哪': 'nào', '哪儿': 'ở đâu', '那': 'kia, đó; vậy thì', '这': 'này, đây', '谁': 'ai',
    '一': 'một', '二': 'hai (khi đếm số)', '上': 'trên; lên; trước (上个月)', '下': 'dưới; xuống; sau (下个月)',
    '大': 'to, lớn', '小': 'nhỏ, bé', '好': 'tốt, hay, khỏe; rất (好多)', '看': 'xem, nhìn, đọc', '说': 'nói',
    '去': 'đi', '来': 'đến, tới', '做': 'làm', '吃': 'ăn', '喝': 'uống', '叫': 'gọi, tên là', '点儿': 'một chút',
    '一点儿': 'một chút, một ít', '不客气': 'đừng khách sáo, không có gì (đáp lời cảm ơn)', '对不起': 'xin lỗi',
    '没关系': 'không sao, không có gì', '淡': 'nhạt; loãng; nhẹ; màu nhạt; thờ ơ, lạnh nhạt', '闲': 'rảnh rỗi, nhàn rỗi; không có việc', '他': 'anh ấy, ông ấy (ngôi thứ ba, nam)', '你': 'bạn, anh, chị (ngôi thứ hai)', '有点儿': 'hơi, có chút (không hài lòng)', '会': 'biết (làm gì); sẽ', '那么': 'như thế; vậy thì',
}
POS = {'名': 'danh từ', '动': 'động từ', '形': 'tính từ', '副': 'phó từ', '量': 'lượng từ', '代': 'đại từ', '数': 'số từ',
       '连': 'liên từ', '介': 'giới từ', '助': 'trợ từ', '叹': 'thán từ', '拟声': 'tượng thanh', '前缀': 'tiền tố',
       '后缀': 'hậu tố', '数量': 'số lượng'}


def pos_vi(p):
    parts = [x.strip('（）()') for x in re.split('[、,，]', p) if x.strip('（）() ')]
    return ', '.join(dict.fromkeys(POS.get(x, x) for x in parts))


def clean_sense(s):
    s = re.sub(r'^\((hình thức kết hợp|dạng kết hợp)\)\s*', '', s)
    s = re.sub(r'\s*\[[a-z1-5: ]+\]', '', s)
    s = re.sub(r'[\u3400-\u9fff]+\|([\u3400-\u9fff]+)', r'\1', s)  # 個|个 -> 个
    s = re.sub(r'\s*\(biến thể[^)]*\)', '', s)  # "(biến thể của 划)" inside a sense
    return s.strip()


VARIANT = re.compile(r'^biến thể (?:(er hoá|cũ) )?của ([\u3400-\u9fff]+)')


def is_variant(entry):
    return all(VARIANT.match(clean_sense(x)) or x.startswith('LT:') for x in entry[2])


def meaning(word, entry, pos, depth=0):
    if not entry:
        return ''
    # an entry that only says "variant of X": use X's own meaning instead
    m = next((VARIANT.match(clean_sense(x)) for x in entry[2] if VARIANT.match(clean_sense(x))), None)
    if m and is_variant(entry) and depth < 2:
        base = m.group(2)
        ents = [c for c in cv.get(base, []) if not is_variant(c)]
        if ents:
            ents.sort(key=lambda c: (c[1][0][:1].isupper(), -len(c[2])))
            got = meaning(base, ents[0], pos, depth + 1)
            if got:
                if m.group(1) != 'er hoá':
                    return got
                head, sep, lt = got.partition(' · LT: ')
                return head + ' (khẩu ngữ, đọc uốn lưỡi -r)' + (sep + lt if sep else '')
    senses, lt = [], []
    for s in entry[2]:
        m = re.match(r'^\(?(LT|[Ll]ượng từ):\s*(.*?)\)?$', s)
        if m:
            lt += [clean_sense(x) for x in re.split('[,，]', m.group(2)) if x.strip()]
            continue
        m = re.search(r'\s*\(LT:\s*([^)]*)\)', s)
        if m:
            lt += [clean_sense(x) for x in m.group(1).split(',')]
            s = s.replace(m.group(0), '')
        s = clean_sense(s)
        s = re.sub(r'\s*\([^)]{26,}\)', '', s).strip()
        if 'Đài Loan' in s or 'phương ngữ' in s:
            continue
        if s and not SKIP.match(s) and s not in senses:
            senses.append(s)
    if not senses:
        senses = [clean_sense(s) for s in entry[2] if not s.startswith('LT:')][:1]
    if '量' in pos:
        senses.sort(key=lambda s: 0 if 'lượng từ' in s else 1)
    out = ''
    for s in senses:
        nxt = (out + '; ' + s) if out else s
        if out and len(nxt) > 70:
            break
        out = nxt
    if lt:
        out += ' · LT: ' + ', '.join(dict.fromkeys(lt[:2]))
    return out


def pick_entry(word, pinyin):
    cands = cv.get(word, [])
    if not cands:
        return None
    target = norm(pinyin)
    exact = [c for c in cands if norm(''.join(num2mark(s) for s in c[1])) == target]
    if not exact:  # sandhi marks (bú kèqi) or neutral tone differences
        tl = toneless(pinyin)
        exact = [c for c in cands if toneless(''.join(num2mark(s) for s in c[1])) == tl]
    pool = exact or cands
    pool = sorted(pool, key=lambda c: (is_variant(c), c[1][0][:1].isupper(), -len(c[2])))
    return pool[0]


def hanviet(word, entry):
    out = []
    syls = entry[1] if entry and len(entry[1]) == len(word) else [None] * len(word)
    trad = entry[0] if entry and len(entry[0]) == len(word) else trad_of.get(word, word)
    if len(trad) != len(word):
        trad = word
    for i, ch in enumerate(word):
        got = None
        for c in dict.fromkeys([trad[i], ch]):
            rows = hv.get(c, [])
            if not rows:
                continue
            syl = (syls[i] or '').lower().replace('u:', 'v')
            for want in ([syl] if syl else []) + ['*']:
                for p, vals in rows:
                    if p == want or (want and p.replace('u:', 'v') == want):
                        got = vals[0]
                        break
                if got:
                    break
            if not got and syl:
                base = re.sub(r'\d', '', syl)
                for p, vals in rows:
                    if re.sub(r'\d', '', p) == base:
                        got = vals[0]
                        break
            if not got:
                got = rows[0][1][0]
            if got:
                break
        out.append(got or '?')
    return ' '.join(out)


STARTER = ['你', '好', '你好', '我', '是', '不', '吗', '叫', '什么', '名字', '谢谢', '不客气', '再见', '对不起', '没关系',
           '他', '她', '人', '中国', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']

# ---------- build ----------
OUT.mkdir(parents=True, exist_ok=True)
levels = {n: [] for n in range(1, 6)}
missing, en_fallback, badseg = [], [], []
for r in vocab:
    band = r['级别'].split('（')[0]
    if band not in LEVELS:
        continue
    n = LEVELS[band]
    raw = r['词语']
    word = re.sub(r'\d+$', '', raw)
    pin = unicodedata.normalize('NFC', r['拼音'])
    e = pick_entry(word, pin)
    vi = MANUAL.get(raw) or (MANUAL.get(word) if raw == word else '')
    if not vi:
        vi = meaning(word, e, r['词性'])
    if not vi:
        missing.append(raw)
    sg = segment(pin, word)
    if not sg:
        badseg.append((raw, pin))
    levels[n].append({'no': int(r['No.']), 'raw': raw, 'w': word, 'p': pin, 'n': sg or '', 'hv': hanviet(word, e), 'vi': vi,
                      'pos': pos_vi(r['词性']), 'q': freq.get(word, 10 ** 6)})

hand_by = {}
for r in hand:
    band = r['级别']
    n = 2 if band in ('一级', '二级') else LEVELS.get(band)
    if n:
        hand_by.setdefault(n, []).append(r['汉字'])

gram_by = {}
for r in gram:
    n = LEVELS.get(r['级别'])
    if not n:
        continue
    cat = ' · '.join(x for x in (r['类别名称'], r['细目']) if x)
    gram_by.setdefault(n, []).append([int(r['No.']), cat, r['语法内容'].strip(), [x.strip() for x in r['例句'].split('\n') if x.strip()][:4]])

total = 0
for n, words in levels.items():
    st = {w: i for i, w in enumerate(STARTER)} if n == 1 else {}
    words.sort(key=lambda x: (0, st[x['w']]) if x['w'] in st else (1, x['q'], x['no']))
    data = {'lv': n, 'w': [[x['no'], x['w'], x['p'], x['hv'], x['vi'], x['pos'], x['n']] for x in words],
            'g': gram_by.get(n, []), 'h': ''.join(hand_by.get(n, []))}
    p = OUT / f'hsk{n}.json'
    p.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    total += len(words)
    print(f'HSK{n}: {len(words)} từ, {len(data["g"])} ngữ pháp, {len(data["h"])} chữ viết tay, {p.stat().st_size // 1024} KB')
print('tổng', total, '| thiếu nghĩa:', len(missing), missing[:30], '| không tách được âm tiết:', len(badseg), badseg[:20])
mism = [(w[1], w[6]) for n in levels for w in json.load(open(OUT / f'hsk{n}.json', encoding='utf-8'))['w'] if w[6] and len(w[6].split()) != len(w[1]) - (1 if w[6].endswith('r') and w[1].endswith('儿') and len(w[1]) > 1 else 0)]
print('số âm tiết ≠ số chữ:', len(mism), mism[:20])
(OUT.parent / 'js' / 'syl.js').write_text("/* syl.js — valid toneless pinyin syllables (generated by scripts/build_hsk.py from CVDICT) */\nconst SYL = new Set('" + ' '.join(sorted(SYL)) + "'.split(' '));\n", encoding='utf-8')
print('âm tiết hợp lệ:', len(SYL))
