#!/usr/bin/env python3
"""Build apphsk/data/rad.json: how every HSK 1-5 character is built (radicals / components).

Usage: python3 scripts/build_radicals.py <source-dir> [out-file]

<source-dir> must hold (download them yourself):
  dictionary.txt   github.com/skishore/makemeahanzi (LGPL-3.0) - decomposition, radical, etymology
  hanviet.csv      github.com/ph0ngp/hanviet-pinyin-wordlist (MIT) - Hán Việt by character + pinyin
  CVDICT.u8        github.com/ph0ngp/CVDICT (CC BY-SA 4.0) - Chinese -> Vietnamese (meaning of components)
The radical names/meanings below (RAD) are written for this project.

Two files, so that each keeps the license of its source:
  rad.json   - derived from makemeahanzi's dictionary.txt: LGPL-3.0
  radvi.json - Vietnamese meaning of the other components, from CVDICT / the HSK word files: CC BY-SA 4.0

rad.json:
  {"R": {form: [ten_han_viet, nghia, dang_goc]},          # radicals (dang_goc = full form when `form` is a variant)
   "K": {comp: [han_viet, pinyin]},                       # other components (ordinary characters)
   "C": {char: [pinyin, han_viet, comps, key, type, semantic, phonetic]}}
     comps: the leaf components, in writing order (string)
     key: the radical the character is grouped under (semantic part of a phono-semantic character, else its radical);
          阝 is split into "阝<" (left, 阜 gò đất) and "阝>" (right, 邑 thành ấp)
     type: h = hình thanh (phần nghĩa + phần âm), y = hội ý (ghép nghĩa), t = tượng hình, '' = không rõ
"""
import ast, csv, json, re, sys, unicodedata
from pathlib import Path

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else 'build/rad-src')
ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'apphsk' / 'data' / 'rad.json'

# ---------- bộ thủ: tên Hán Việt, nghĩa, dạng gốc (nếu là biến thể) ----------
RAD = {
    '一': ('Nhất', 'số một; nét ngang'), '丨': ('Cổn', 'nét sổ'), '丶': ('Chủ', 'nét chấm'), '丿': ('Phiệt', 'nét phẩy'),
    '乙': ('Ất', 'nét gập; can Ất'), '乚': ('Ất', 'nét gập móc', '乙'), '乛': ('Ất', 'nét gập', '乙'), '亅': ('Quyết', 'nét sổ móc'),
    '二': ('Nhị', 'số hai'), '亠': ('Đầu', 'nét nắp trên đầu'), '人': ('Nhân', 'người'), '亻': ('Nhân đứng', 'người', '人'),
    '儿': ('Nhi', 'chân người; trẻ con'), '入': ('Nhập', 'vào'), '八': ('Bát', 'số tám; chia ra'), '⺀': ('Bát', 'hai chấm (biến thể)', '八'),
    '丷': ('Bát', 'hai chấm trên đầu', '八'), '冂': ('Quynh', 'khung, vùng biên'), '冖': ('Mịch', 'khăn trùm, che phủ'), '冫': ('Băng', 'nước đá, lạnh'),
    '几': ('Kỷ', 'cái ghế, bàn nhỏ'), '凵': ('Khảm', 'cái hố, há miệng'), '刀': ('Đao', 'con dao'), '刂': ('Đao đứng', 'con dao; cắt', '刀'),
    '⺈': ('Đao', 'con dao (biến thể)', '刀'), '力': ('Lực', 'sức lực'), '勹': ('Bao', 'bao bọc'), '匕': ('Chủy', 'cái thìa'),
    '匚': ('Phương', 'cái hộp vuông'), '匸': ('Hễ', 'che giấu'), '十': ('Thập', 'số mười; đủ'), '卜': ('Bốc', 'bói'),
    '⺊': ('Bốc', 'bói (biến thể)', '卜'), '卩': ('Tiết', 'đốt tre; con dấu'), '㔾': ('Tiết', 'con dấu (biến thể)', '卩'), '厂': ('Hán', 'sườn núi, vách đá'),
    '厶': ('Khư', 'riêng tư'), '又': ('Hựu', 'bàn tay; lại nữa'), '口': ('Khẩu', 'miệng; nói, ăn'), '囗': ('Vi', 'vây quanh, khung bao'),
    '土': ('Thổ', 'đất'), '士': ('Sĩ', 'kẻ sĩ, người học'), '夂': ('Truy', 'bước chân đến sau'), '夊': ('Tuy', 'đi chậm'),
    '夕': ('Tịch', 'buổi tối'), '大': ('Đại', 'to lớn; người dang tay'), '女': ('Nữ', 'phụ nữ'), '子': ('Tử', 'con, trẻ nhỏ'),
    '宀': ('Miên', 'mái nhà'), '寸': ('Thốn', 'tấc; bàn tay'), '小': ('Tiểu', 'nhỏ'), '⺌': ('Tiểu', 'nhỏ (biến thể)', '小'),
    '⺍': ('Tiểu', 'nhỏ (biến thể)', '小'), '尢': ('Uông', 'yếu, què'), '尸': ('Thi', 'thân người nằm; nhà'), '屮': ('Triệt', 'mầm cây'),
    '山': ('Sơn', 'núi'), '巛': ('Xuyên', 'dòng sông'), '川': ('Xuyên', 'dòng sông'), '工': ('Công', 'thợ; công việc'),
    '己': ('Kỷ', 'bản thân'), '巳': ('Tỵ', 'chi Tỵ (con rắn)'), '巾': ('Cân', 'cái khăn, vải'), '干': ('Can', 'cái khiên; can phạm'),
    '幺': ('Yêu', 'nhỏ bé (sợi tơ nhỏ)'), '广': ('Nghiễm', 'mái nhà rộng'), '廴': ('Dẫn', 'bước dài'), '廾': ('Củng', 'chắp hai tay'),
    '弋': ('Dặc', 'cọc; bắn'), '弓': ('Cung', 'cây cung'), '彐': ('Kệ', 'đầu con nhím'), '彡': ('Sam', 'lông, hoa văn'),
    '彳': ('Xích', 'bước chân; đi'), '心': ('Tâm', 'tim; tình cảm, suy nghĩ'), '忄': ('Tâm đứng', 'tim; tình cảm', '心'), '⺗': ('Tâm', 'tim (biến thể dưới chân)', '心'),
    '戈': ('Qua', 'cây giáo'), '户': ('Hộ', 'cửa một cánh; nhà'), '手': ('Thủ', 'tay'), '扌': ('Thủ', 'tay; hành động bằng tay', '手'),
    '支': ('Chi', 'cành; chống đỡ'), '攴': ('Phộc', 'đánh nhẹ; hành động'), '攵': ('Phộc', 'đánh nhẹ; hành động', '攴'), '文': ('Văn', 'văn, chữ, hoa văn'),
    '斗': ('Đẩu', 'cái đấu đong'), '斤': ('Cân', 'cái rìu; cân'), '方': ('Phương', 'vuông; phương hướng'), '无': ('Vô', 'không'),
    '旡': ('Ký', 'nghẹn'), '日': ('Nhật', 'mặt trời; ngày'), '曰': ('Viết', 'nói rằng'), '月': ('Nguyệt', 'mặt trăng; tháng'),
    '⺼': ('Nhục', 'thịt; cơ thể (trông như 月)', '肉'), '肉': ('Nhục', 'thịt'), '木': ('Mộc', 'cây; gỗ'), '欠': ('Khiếm', 'há miệng; thiếu'),
    '止': ('Chỉ', 'dừng; bàn chân'), '歹': ('Đãi', 'xấu; chết'), '殳': ('Thù', 'binh khí; đánh'), '毋': ('Vô', 'chớ, đừng'),
    '比': ('Tỷ', 'so sánh'), '毛': ('Mao', 'lông'), '氏': ('Thị', 'họ, dòng họ'), '气': ('Khí', 'hơi, khí'),
    '水': ('Thủy', 'nước'), '氵': ('Thủy', 'nước; chất lỏng', '水'), '氺': ('Thủy', 'nước (biến thể)', '水'), '火': ('Hỏa', 'lửa'),
    '灬': ('Hỏa', 'lửa (bốn chấm)', '火'), '爪': ('Trảo', 'móng vuốt; bàn tay'), '爫': ('Trảo', 'móng vuốt (biến thể)', '爪'), '父': ('Phụ', 'cha'),
    '爻': ('Hào', 'hào (quẻ)'), '丬': ('Tường', 'tấm gỗ', '爿'), '片': ('Phiến', 'mảnh, tấm'), '牙': ('Nha', 'răng'),
    '牛': ('Ngưu', 'trâu bò'), '牜': ('Ngưu', 'trâu bò', '牛'), '犬': ('Khuyển', 'con chó'), '犭': ('Khuyển', 'chó; loài thú', '犬'),
    '玄': ('Huyền', 'màu đen; sâu xa'), '玉': ('Ngọc', 'đá quý'), '王': ('Ngọc', 'đá quý (王 làm bộ = 玉)', '玉'), '瓜': ('Qua', 'quả dưa'),
    '瓦': ('Ngõa', 'ngói; đồ gốm'), '甘': ('Cam', 'ngọt'), '生': ('Sinh', 'sinh ra; sống'), '用': ('Dụng', 'dùng'),
    '田': ('Điền', 'ruộng'), '疋': ('Sơ', 'cái chân'), '疒': ('Nạch', 'bệnh tật'), '癶': ('Bát', 'hai chân bước ra'),
    '白': ('Bạch', 'màu trắng'), '皮': ('Bì', 'da'), '皿': ('Mãnh', 'bát đĩa'), '目': ('Mục', 'mắt'),
    '矛': ('Mâu', 'cây mâu'), '矢': ('Thỉ', 'mũi tên'), '石': ('Thạch', 'đá'), '示': ('Thị', 'thần; cúng tế, bày ra'),
    '礻': ('Thị', 'thần; cúng tế', '示'), '禸': ('Nhựu', 'dấu chân thú'), '禾': ('Hòa', 'cây lúa'), '穴': ('Huyệt', 'hang, lỗ'),
    '立': ('Lập', 'đứng'), '竹': ('Trúc', 'cây tre'), '⺮': ('Trúc', 'tre; đồ làm bằng tre', '竹'), '米': ('Mễ', 'gạo'),
    '糸': ('Mịch', 'sợi tơ'), '纟': ('Mịch', 'sợi tơ, dây', '糸'), '缶': ('Phẫu', 'đồ sành'), '网': ('Võng', 'cái lưới'),
    '罒': ('Võng', 'cái lưới (biến thể)', '网'), '羊': ('Dương', 'con dê, cừu'), '⺷': ('Dương', 'con dê (biến thể)', '羊'), '羽': ('Vũ', 'lông vũ, cánh'),
    '老': ('Lão', 'già'), '耂': ('Lão', 'già (biến thể)', '老'), '而': ('Nhi', 'mà; râu'), '耒': ('Lỗi', 'cái cày'),
    '耳': ('Nhĩ', 'tai'), '聿': ('Duật', 'cây bút'), '肀': ('Duật', 'tay cầm bút (biến thể)', '聿'), '臣': ('Thần', 'bề tôi'),
    '自': ('Tự', 'tự mình; cái mũi'), '至': ('Chí', 'đến'), '臼': ('Cữu', 'cái cối'), '舌': ('Thiệt', 'cái lưỡi'),
    '舛': ('Suyễn', 'trái ngược'), '舟': ('Chu', 'cái thuyền'), '艮': ('Cấn', 'quẻ Cấn; dừng'), '色': ('Sắc', 'màu sắc'),
    '艸': ('Thảo', 'cỏ'), '艹': ('Thảo', 'cỏ; cây cối', '艸'), '虍': ('Hô', 'vằn con hổ'), '虫': ('Trùng', 'sâu bọ'),
    '血': ('Huyết', 'máu'), '行': ('Hành', 'đi; con đường'), '衣': ('Y', 'áo'), '衤': ('Y', 'áo; vải', '衣'),
    '襾': ('Á', 'che đậy'), '覀': ('Á', 'che đậy (biến thể)', '襾'), '见': ('Kiến', 'nhìn thấy'), '見': ('Kiến', 'nhìn thấy'),
    '角': ('Giác', 'sừng; góc'), '言': ('Ngôn', 'lời nói'), '讠': ('Ngôn', 'lời nói', '言'), '谷': ('Cốc', 'thung lũng'),
    '豆': ('Đậu', 'hạt đậu'), '豕': ('Thỉ', 'con lợn'), '豸': ('Trãi', 'loài thú'), '贝': ('Bối', 'vỏ sò; tiền, của cải'),
    '赤': ('Xích', 'màu đỏ'), '走': ('Tẩu', 'chạy, đi'), '足': ('Túc', 'chân'), '⻊': ('Túc', 'chân (biến thể)', '足'),
    '身': ('Thân', 'thân thể'), '车': ('Xa', 'xe'), '辛': ('Tân', 'cay; vất vả'), '辰': ('Thần', 'chi Thìn; buổi sớm'),
    '辶': ('Sước', 'bước đi; đường đi'), '阝<': ('Phụ', 'gò đất, đồi (阝 bên trái = 阜)', '阜'), '阝>': ('Ấp', 'thành, vùng đất (阝 bên phải = 邑)', '邑'),
    '阜': ('Phụ', 'gò đất'), '邑': ('Ấp', 'thành ấp'), '酉': ('Dậu', 'bình rượu'), '釆': ('Biện', 'phân biệt'),
    '里': ('Lý', 'làng; dặm'), '金': ('Kim', 'kim loại; vàng'), '钅': ('Kim', 'kim loại', '金'), '长': ('Trường', 'dài'),
    '门': ('Môn', 'cửa hai cánh'), '隶': ('Đãi', 'kịp, theo'), '隹': ('Chuy', 'chim đuôi ngắn'), '雨': ('Vũ', 'mưa; thời tiết'),
    '青': ('Thanh', 'màu xanh'), '非': ('Phi', 'không phải'), '面': ('Diện', 'mặt'), '革': ('Cách', 'da thuộc'),
    '韦': ('Vi', 'da đã thuộc'), '音': ('Âm', 'âm thanh'), '页': ('Hiệt', 'cái đầu; trang'), '风': ('Phong', 'gió'),
    '飞': ('Phi', 'bay'), '食': ('Thực', 'ăn'), '饣': ('Thực', 'ăn; đồ ăn', '食'), '首': ('Thủ', 'cái đầu'),
    '香': ('Hương', 'mùi thơm'), '马': ('Mã', 'con ngựa'), '骨': ('Cốt', 'xương'), '高': ('Cao', 'cao'),
    '髟': ('Tiêu', 'tóc dài'), '鬼': ('Quỷ', 'ma quỷ'), '鱼': ('Ngư', 'con cá'), '鸟': ('Điểu', 'con chim'),
    '麦': ('Mạch', 'lúa mạch'), '麻': ('Ma', 'cây gai'), '黄': ('Hoàng', 'màu vàng'), '黑': ('Hắc', 'màu đen'),
    '鼎': ('Đỉnh', 'cái vạc'), '鼓': ('Cổ', 'cái trống'), '鼠': ('Thử', 'con chuột'), '鼻': ('Tỵ', 'cái mũi'),
    '齐': ('Tề', 'ngang bằng'), '齿': ('Xỉ', 'răng'), '龙': ('Long', 'con rồng'), '龟': ('Quy', 'con rùa'),
}
# bộ chỉ là nét bút: không làm nhóm học (chữ thuộc các bộ này xếp vào "chữ đơn / khác")
STROKE = set('一丨丶丿乙乚乛亅亠')
OPS = set('⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻')


def tl(p):
    """toneless pinyin"""
    p = unicodedata.normalize('NFD', p.lower())
    return re.sub(r'[^a-zü]', '', ''.join(c for c in p if unicodedata.category(c) != 'Mn').replace('ü', 'v'))


def main():
    D = {}
    for line in open(SRC / 'dictionary.txt', encoding='utf8'):
        o = json.loads(line); D[o['character']] = o
    HV = {}
    with open(SRC / 'hanviet.csv', encoding='utf8') as f:
        for r in csv.DictReader(f):
            try: vals = ast.literal_eval(r['hanviet'])
            except Exception: continue
            if vals: HV.setdefault(r['char'], []).append((re.sub(r'\d', '', r['pinyin'].lower()).replace('u:', 'v'), vals[0]))
    CV, S2T = {}, {}
    for line in open(SRC / 'CVDICT.u8', encoding='utf8'):
        if line.startswith('#'): continue
        m = re.match(r'(\S+) (\S+) \[([^\]]+)\] /(.+)/\s*$', line)
        if not m or len(m.group(2)) != 1: continue
        trad, simp, py, defs = m.group(1), m.group(2), m.group(3), m.group(4)
        if len(trad) == 1 and trad != simp: S2T.setdefault(simp, []).append(trad)
        if py[:1].isupper(): continue  # họ, tên riêng
        sense = next((s for s in defs.split('/') if s and not s.startswith(('biến thể', 'dạng phồn', 'xem ', 'bộ Khang Hy', 'họ '))), '')
        if sense and simp not in CV: CV[simp] = sense
    words = []
    for n in range(1, 6):
        d = json.load(open(ROOT / 'apphsk' / 'data' / f'hsk{n}.json', encoding='utf8'))
        words += d['w']
    one = {}
    for w in words:
        if len(w[1]) == 1 and w[1] not in one: one[w[1]] = w
    chars, seen = [], set()
    for w in words:
        for c in w[1]:
            if '\u4e00' <= c <= '\u9fff' and c not in seen: seen.add(c); chars.append(c)

    def hv_of(c, py=''):
        # hanviet.csv dùng chữ phồn thể: thử chữ giản thể rồi các dạng phồn thể của nó
        cand = [x for k in [c] + S2T.get(c, []) for x in HV.get(k, [])]
        if not cand: return ''
        t = tl(py)
        for p, v in cand:
            if t and tl(p) == t: return v
        for p, v in cand:
            if p == '*': return v
        return cand[0][1]

    def short(v):
        v = re.sub(r'^[(（][^)）]*[)）]\s*', '', v)
        v = re.split(r'[;；/·]| [(（]', v)[0].strip(' ,')
        return v if len(v) <= 34 else v[:32].rstrip() + '…'

    C, K, VI = {}, {}, {}
    for c in chars:
        o = D[c]; ety = o.get('etymology') or {}
        py = (one[c][2] if c in one else (o.get('pinyin') or [''])[0])
        hv = (one[c][3] if c in one else '') or hv_of(c, py)
        dec = o['decomposition'] if not o['decomposition'].startswith('？') else ''
        leaves = [x for x in dec if x not in OPS and x != '？']
        typ = {'pictophonetic': 'h', 'ideographic': 'y', 'pictographic': 't'}.get(ety.get('type'), '')
        sem, pho = (ety.get('semantic') or '', ety.get('phonetic') or '') if typ == 'h' else ('', '')
        key = sem or o['radical']
        if key == '阝':
            i = dec.find('阝')
            key = '阝<' if dec.startswith('⿰阝') or (i >= 0 and i <= 1 and dec[:1] in '⿰⿸⿺') else '阝>'
        if sem == '阝': sem = key
        if key == '月' and re.search(r'flesh|meat|body|organ', ety.get('hint') or '', re.I): key = '⺼'
        if key in STROKE or (len(leaves) <= 1 and key == c and c not in RAD): key = ''
        C[c] = [py, hv, ''.join(leaves) if len(leaves) > 1 else '', key, typ, sem, pho]
        for x in set(leaves + [sem, pho, key]) - {''}:
            if (x in RAD and x != pho) or x in K or x == c: continue  # phần gợi âm luôn cần pinyin
            xo = D.get(x) or {}
            xp = (one[x][2] if x in one else (xo.get('pinyin') or [''])[0])
            K[x] = [(one[x][3] if x in one else '') or hv_of(x, xp), xp]
            v = short(one[x][4]) if x in one else short(CV.get(x, ''))
            if v: VI[x] = v
    used = {v[3] for v in C.values()} | {x for v in C.values() for x in v[2]} | {v[5] for v in C.values()}
    R = {k: list(v[:2]) + ([v[2]] if len(v) > 2 else []) for k, v in RAD.items() if k in used}
    missing = sorted({v[3] for v in C.values() if v[3] and v[3] not in RAD})
    out = {'src': 'makemeahanzi dictionary.txt (LGPL-3.0) + hanviet-pinyin-wordlist (MIT); radical names: this project', 'license': 'LGPL-3.0', 'R': R, 'K': K, 'C': C}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    OUT2 = OUT.with_name('radvi.json')
    OUT2.write_text(json.dumps({'src': 'CVDICT (CC BY-SA 4.0)', 'license': 'CC BY-SA 4.0', 'V': VI}, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    print(f'{len(C)} chars, {len(R)} radicals, {len(K)} other components -> {OUT} ({OUT.stat().st_size // 1024} KB); {len(VI)} meanings -> {OUT2.name}')
    print('group keys not in RAD (shown as ordinary components):', ''.join(missing))


if __name__ == '__main__':
    main()
