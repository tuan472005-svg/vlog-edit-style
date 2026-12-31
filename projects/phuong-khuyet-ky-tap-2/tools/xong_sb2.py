# Ráp storyboard v2: dữ liệu từ lam_sb.py + bảng giọng + thử giọng nữ chính + SFX + điểm cần duyệt -> out/sb2/index.html (chạy trong thư mục dự án, sau tools/lam_sb.py), mp3
import unicodedata, json, subprocess, glob, os, html
kb = json.load(open('kichban.json'))
D = json.load(open('out/sb_data.json'))
DE = json.load(open('storyboard/de_xuat.json'))          # các đề xuất viết sau khi xem điểm từng bộ giọng
for d in ('b', 'n', 'vc', 's', 'img'): os.makedirs(f'out/sb2/{d}', exist_ok=True)
mp3 = lambda a, b: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', b], check=True)
for bo, d in (('bac', 'b'), ('nam', 'n')):
    for w in glob.glob(f'public/a_{bo}/S*.wav'): mp3(w, f'out/sb2/{d}/{os.path.basename(w)[:-4]}.mp3')
vc = []
for w in sorted(glob.glob('public/a_vc/thu_S4_1_*.wav')):
    f0 = os.path.basename(w)[:-4]; f = ''.join(c for c in unicodedata.normalize('NFD', f0.replace('Đ','D').replace('đ','d')) if ord(c) < 128).replace('.', ''); mp3(w, f'out/sb2/vc/{f}.mp3')
    ten = f0.replace('thu_S4_1_', '').replace('_', ' ')
    vc.append({'f': f, 'ten': ten.replace(' 1.5', ' (+1,5 nửa cung)'), 'mo': DE['vc_mo'].get(ten, ''), 'de': ten == DE['vc_de']})
vc.sort(key=lambda v: not v['de'])
B, N = kb['bo_giong']['bac'], kb['bo_giong']['nam']
ten_g = lambda g: g['voice'] + (f" ({'+' if g['pitch'] > 0 else ''}{g['pitch']:g} nửa cung)" if g.get('pitch') else '')
mau = {'dan': 'S1_0', 'vqp': 'S5_0', 'tqp': 'S7_1', 'hh': 'S7_2', 'lan': 'S8_1', 'dao': 'S5_2', 'van': 'S4_1', 'phung': 'S9_2', 'giangphuc': 'S2_0'}
D['cast'] = [{'ai': ai, 'cau': c, 'bac': ten_g(B[ai]), 'nam': ten_g(N[ai])} for ai, c in mau.items()]
D['sfx'] = [['sfx_tat_manh', 'Tiếng tát mới', 'bản thu thật (2 tiếng vỗ CC0) + tiếng thịt + vung tay + vang điện; to hơn ~10 dB', 1],
            ['sfx_tat', 'Tiếng tát cũ', 'để so sánh', 0],
            ['sfx_khoc1', 'Khóc A · sau cú tát', 'bản thu thật “crying woman” (CC0), nấc + thở hắt', 1],
            ['sfx_khoc2', 'Khóc A · sau câu Triệu', 'cùng người khóc, nhỏ dần', 1],
            ['sfx_khoc3', 'Khóc A · trước khi Triệu tố cáo', 'nấc ngắn', 1],
            ['sfx_khocB', 'Khóc B (phương án khác)', 'bản thu “CryingGirl” (CC0), giọng trẻ hơn, thở gấp', 1],
            ['nhac', 'Nhạc nền', 'đàn tranh ngũ cung, 76 BPM (20 giây đầu)', 0], ['sfx_impact', 'Impact', 'giây 0', 0],
            ['sfx_chen', 'Chén sứ', 'Hoàng hậu', 0], ['sfx_cua', 'Cửa điện', 'Phùng công công tới', 0], ['sfx_chieng', 'Chiêng', '“Hoàng thượng có khẩu dụ!”', 0],
            ['sfx_hut', 'Hít sâu', '“lau chân?!”', 0], ['sfx_buoc', 'Bước chân', 'Quý phi bỏ đi', 0], ['sfx_but', 'Bút lông', 'Thẩm Lệ ghi chép', 0]]
D['vc'] = vc; D['duyet'] = len(DE['duyet'])
li = ''.join(f"<li><b>{html.escape(t)}</b> {html.escape(m)}<span class=\"de\">{html.escape(d)}</span></li>" for t, m, d in DE['duyet'])
s = open('tools/sb2_mau.html').read().replace('__DUYET__', li).replace('__DATA__', json.dumps(D, ensure_ascii=False).replace('</', '<\\/'))
open('out/sb2/index.html', 'w').write(s)
print('ok', len(vc), 'giọng thử;', D['duyet'], 'điểm duyệt')
