# Tạo storyboard.html cho project 4 (khởi động giọng MC) từ tools/plan.py
import sys, base64, html
sys.path.insert(0, '/home/user/editor/project4/tools')
from plan import SCENES
P = '/home/user/editor/project4/'
def b64(p): return 'data:image/jpeg;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
t = 0
for s in SCENES:
    s['dur'] = sum((b - a) / sp for c, a, b, sp, z in s['pieces']); s['t0'] = t; t += s['dur']; s['t1'] = t
TOTAL = t
def tc(x): return f'{int(x // 60)}:{x % 60:05.2f}'
COLS = ['#22C7F0', '#FF4F9A', '#FFD21F', '#8B5CF6', '#3BE07A']

def overlay(s):
    o = []
    side = {'l': [], 'r': [], 'c': []}
    for pos, txt, bg, fg, rot in s['stk']: side[pos].append(f'<span style="background:{bg};color:{fg};transform:rotate({rot}deg)">{txt}</span>')
    if side['l']: o.append(f'<div class="stk" style="left:3%;width:34%;top:24%">{"".join(side["l"])}</div>')
    if side['r']: o.append(f'<div class="stk" style="right:3%;width:34%;top:{14 if len(side["r"]) > 2 else 24}%">{"".join(side["r"])}</div>')
    if side['c']: o.append(f'<div class="stk" style="left:20%;right:20%;top:42%">{"".join(side["c"])}</div>')
    if s.get('badge'): o.append(f'<div class="vs">{s["badge"]}</div>')
    if s.get('timer'):
        o.append('<div class="card" style="left:3%;top:22%;background:#22C7F0"><div class="ct">⏱️ 0:14</div><div class="meter"><i style="width:70%"></i></div><div class="cs"><span>0 s</span><span>20 s</span></div></div><div class="ff">⏩ x4</div>')
    if s.get('counter'):
        o.append('<div class="card" style="left:3%;top:20%;background:#FFD21F;text-align:center"><div class="big">17</div><div class="meter"><i style="width:57%"></i></div><div class="cs"><span>1</span><span>30</span></div></div><div class="ff">⏩ x2</div>')
    if s.get('checklist'):
        o.append('<div class="card" style="left:3%;top:18%;background:#fff"><div class="ck">✅ Tập thở</div><div class="ck">✅ Đếm 1 → 30</div><div class="ck">✅ Ngậm đũa</div></div>')
    if s['sub']:
        words = s['sub'].split()[:9]; k = min(3, len(words) - 1)
        o.append('<div class="sub">' + ' '.join(f'<b class="y">{html.escape(w)}</b>' if i == k else f'<b>{html.escape(w)}</b>' for i, w in enumerate(words)) + ('…' if len(s['sub'].split()) > 9 else '') + '</div>')
    o.append('<div class="tag">🎤 Khởi động giọng MC</div>')
    return ''.join(o)

def key(s):
    k = [f'<mark>{x[1].replace("<br>", " ")}</mark>' for x in s['stk']]
    if s.get('badge'): k.append(f'<mark>huy hiệu {s["badge"]}</mark>')
    if s.get('timer'): k.append('<mark>thẻ đồng hồ 0 → 20 s</mark>')
    if s.get('counter'): k.append('<mark>số đếm 1 → 30</mark>')
    if s.get('checklist'): k.append('<mark>checklist ✅ 3 bài</mark>')
    return ' '.join(k) or '(không)'

def src(s):
    return ' · '.join(f'{c} {a:.2f}–{b:.2f}s' + (f' ×{sp}' if sp != 1 else '') + (f' zoom {int(z*100)}%' if z != 1 else '') for c, a, b, sp, z in s['pieces'])

bar = ''.join(f'<a href="#{s["id"]}" class="seg" style="width:{s["dur"]/TOTAL*100:.2f}%;background:{COLS[i % 5]}" title="{html.escape(s["name"])}"><span>{s["id"]}</span></a>' for i, s in enumerate(SCENES))
arts = ''
for s in SCENES:
    arts += f'''<article id="{s['id']}"><figure><img src="{b64(P + 'sb/' + s['id'] + '.jpg')}" alt="Khung hình {s['id']}: {html.escape(s['name'])}" width="640" height="360">{overlay(s)}</figure>
<div class="info"><h3><span class="n">{s['id']}</span>{html.escape(s['name'])}</h3><p class="tc"><b>{tc(s['t0'])} → {tc(s['t1'])}</b> · {s['dur']:.2f} s · nguồn {src(s)}</p><dl>
<dt>Hình ảnh</dt><dd>{html.escape(s['visual'])}</dd>
<dt>Subtitle</dt><dd class="q">{html.escape(s['sub']) if s['sub'] else '(không có lời; xem keytext)'}</dd>
<dt>Keytext</dt><dd>{key(s)}</dd>
<dt>Yêu cầu dựng</dt><dd>{html.escape(s['req'])}</dd></dl></div></article>'''

DEC = [
 ('Cách nâng chất lượng hình.', 'Mình đề xuất AI Real-ESRGAN trộn 70% với 30% lọc FFmpeg (ảnh so sánh ở mục bên dưới): mắt, tóc, chữ trên bằng khen nét hẳn, da vẫn còn chất thật, không bị “da nhựa”. Bước này đã chạy sẵn trong lúc chờ bạn duyệt, khoảng 1,5 giờ. Nếu bạn muốn nhanh hơn, mình dùng riêng lọc FFmpeg (kém nét hơn rõ).'),
 ('Độ dài khoảng 82 giây.', 'Gốc 2 phút 34 giây. Bài thở 20 s rút còn 11 s (tua x4 đoạn giữa, đồng hồ vẫn đếm đúng 20 giây thật), đếm 1 → 30 còn 11 s (tua x2 từ 10 đến 24), ngậm đũa 50 s còn 12,5 s. Mình giữ đủ để người xem thấy được cách tập, không chỉ nghe kể.'),
 ('Phụ đề đoạn ngậm đũa.', 'Lời bị méo vì ngậm đũa nên Whisper nghe không chuẩn. Mình đề xuất không phụ đề đoạn này, chỉ dùng 3 sticker hướng dẫn. Nếu bạn gửi câu bạn đọc, mình làm karaoke cho đoạn đó.'),
 ('Ba chỗ cần xác nhận chữ.', 'S2: “đang hướng tới <i>là</i> MC năng lượng nhất Việt Nam” (Whisper nghe “em MC”). S3: “Bài 1: tập <i>thở</i>” (Whisper nghe “tập 4”; phân tích âm thanh cho thấy đoạn sau là tiếng xì hơi, nên mình đoán là “tập thở”). S11: “Hơi bị <i>khát</i>” hay “khàn”?'),
 ('Giữ đoạn quên chữ ở cuối.', 'Mình đề xuất giữ vì tự nhiên và vui, chỉ cắt 1,5 giây lúc bạn ra khỏi khung. Bỏ đi thì video kết ở câu “nước lạnh sẽ làm cho cổ họng…” bị lửng.'),
 ('Câu chữ do mình thêm.', 'Hướng dẫn “Hít sâu bằng bụng → xì ra thật đều”, “Kẹp đũa ngang răng”, “Đọc chậm, rõ từng chữ”, “⏱️ khoảng 60 giây” (bạn có nói “khoảng 60 giây”), checklist ✅, và câu kết “Lưu lại, tập trước khi dẫn 📌”. Bạn sửa câu nào thì báo mình.'),
 ('Nhạc nền.', 'Bản nhạc mới, sáng, nhẹ khoảng 100 BPM, bass gọn (không ồm). Nhạc to ở hook rồi nhỏ dưới giọng 16–18 dB; ở đoạn tập thở hạ thấp để vẫn nghe rõ tiếng “xì”.'),
]
dec = ''.join(f'<li><b>{a}</b> {b}</li>' for a, b in DEC)
SPEC = [
 ('Hình (trọng tâm)', 'Gốc chỉ 1112×624, 2,5 Mbps, ám hồng tím nhẹ. Quy trình: lọc nhiễu theo thời gian (giảm vỡ khối) → Real-ESRGAN x4 → trộn 70/30 với lanczos + làm nét → cân trắng (tường về xám trung tính) → tăng nhẹ tương phản và độ bão hòa → lưu bản trung gian 2560×1440 để zoom 112–115% vẫn nét → xuất 1920×1080, 30 fps, H.264 khoảng 18 Mbps.'),
 ('Khung & nhịp', 'Khung ngang 16:9 như gốc. Nền 100%, punch-in 112–115% ở câu nhấn và để giấu mối cắt. Cắt cứng, bỏ mọi khoảng lặng và ngập ngừng. Chuyển cảnh bằng bàn tay vẫy che ống kính ở S2.'),
 ('Chữ', 'Sticker Baloo 2 màu, viền đen 6 px, bóng đặc, nghiêng, nảy vào, đặt hai bên mặt. Subtitle karaoke Montserrat 800 viền đen ở đáy, từ đang nói chuyển vàng. Nhãn góc trái trên “🎤 Khởi động giọng MC · Bài x/3”.'),
 ('Âm thanh', 'Chuỗi lọc giọng chống ồm trong skill (phòng này chính là phòng bị ồm ở video “giọng cổ vs giọng bụng”). Riêng tiếng xì hơi ở bài 1 không lọc ồn. Tổng -14,5 LUFS, đỉnh ≤ -1 dBTP.'),
 ('SFX', 'Chỉ to ở hook (impact + pop). Sau đó nhỏ khoảng 40%: pop mỗi sticker, swoosh ở cú zoom, whoosh khi tay che ống kính, ding mỗi dấu tích checklist, sparkle ở câu kết.'),
 ('Bỏ đi', 'Khung selfie rung ở đầu clip 2 và 3, khoảng 2,5 s lúc cầm đũa, các đoạn ngập ngừng giữa câu, 1,5 s lúc bạn ra khỏi khung, và phần lặp lại của bài ngậm đũa.'),
]
spec = ''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in SPEC)

CSS = open(P + 'tools/sb.css').read()
doc = f'''<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Storyboard khởi động giọng MC</title>
<meta name="claude:search" content="Storyboard dựng video ngang hướng dẫn khởi động giọng cho MC trước khi dẫn chương trình dài: tập thở xì hơi, đếm từ 1 đến 30, ngậm đũa đọc rõ chữ và mẹo dùng nước nóng. Có so sánh chất lượng hình trước và sau khi nâng cấp bằng AI, từng cảnh kèm timeline, subtitle, sticker chữ và yêu cầu dựng, cùng các điểm cần duyệt.">
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Be+Vietnam+Pro:wght@400;600;800&family=Montserrat:wght@800;900&display=swap" rel="stylesheet">
<style>{CSS}</style></head><body>
<header class="band"><div class="wrap">
<h1>3 phút khởi động giọng trước khi dẫn</h1>
<p class="lead">Storyboard ghép 4 clip thành một video ngang khoảng 82 giây: hook → giới thiệu → 3 bài tập (thở, đếm 1 → 30, ngậm đũa) → tổng kết → mẹo nước nóng → kết vui. Công thức C (nói trước camera, hook chữ to) theo skill, thêm checklist ✅ của công thức B và các sở thích bạn đã chốt. Lần này tập trung vào chất lượng hình. Mình chỉ dựng sau khi bạn duyệt.</p>
<div class="stats"><div><b>{TOTAL:.0f} s</b>dự kiến (gốc 2 phút 34 s)</div><div><b>{len(SCENES)} cảnh</b>· {sum(len(s['pieces']) for s in SCENES)} shot, cắt cứng</div><div><b>1920×1080</b>ngang 16:9 · 30 fps</div><div><b>AI ×4</b>nâng nét Real-ESRGAN</div></div>
<div class="bar">{bar}</div>
</div></header>
<section class="band decide"><div class="wrap"><h2>Cần bạn duyệt trước khi dựng</h2><ol>{dec}</ol></div></section>
<section class="band" style="padding-top:0"><div class="wrap"><h2>Chất lượng hình: trước và sau</h2>
<p class="note">Cùng một khung hình ở clip 2, giây 12, cắt vùng mặt ở kích thước thật của bản 1080p.</p>
<div class="cmp"><figure class="c"><img src="{b64(P + 'chk/cmp_before.jpg')}" alt="Trước: video gốc phóng lên 1080p, mờ và ám hồng" width="720" height="540"><figcaption><b>Trước</b> · gốc 624p phóng lên 1080p: mờ, vỡ khối nhẹ, da và tường ám hồng tím.</figcaption></figure>
<figure class="c"><img src="{b64(P + 'chk/cmp_after.jpg')}" alt="Sau: nâng nét bằng AI, mắt và tóc rõ, màu trung tính" width="720" height="540"><figcaption><b>Sau</b> · AI Real-ESRGAN 70% + làm nét 30% + cân màu: mắt, tóc, khung bằng khen rõ; tường về trắng xám; da tự nhiên.</figcaption></figure></div>
</div></section>
<section class="band" style="padding-top:0"><div class="wrap"><h2>Quy chuẩn chung</h2><dl class="spec">{spec}</dl></div></section>
<section class="band" style="padding-top:0"><div class="wrap"><h2>Từng cảnh</h2>{arts}</div></section>
<footer class="band"><div class="wrap">Ảnh từng cảnh là khung gốc đã cân màu; chữ và sticker chỉ minh họa vị trí, bản dựng dùng đúng font và hiệu ứng nảy. Thời lượng làm tròn 0,01 s.</div></footer>
</body></html>'''
open(P + 'storyboard.html', 'w').write(doc)
print('ok', len(doc), round(TOTAL, 2))
