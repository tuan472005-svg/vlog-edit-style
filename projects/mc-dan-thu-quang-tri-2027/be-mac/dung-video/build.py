# Dựng storyboard.html từ một nguồn duy nhất
import html
S=[ # tên, giây, nền, ảnh, nguồn, lời, làm gì
("Hook",5.3,"st",["h1"],"clip 3 · 4:54–5:00","Từ ký ức Hiền Lương Bến Hải / đến những nụ cười của người Quảng Trị / đã ở lại mãi…","Vào thẳng câu hay nhất, đang đứng trên sân khấu. Chữ “Nếu được giao mic…” có ngay từ giây 0, nằm sau lưng bạn. Cắt đúng lúc câu chưa xong để người xem chờ."),
("Vén màn: hoá ra đang ở phòng",4.6,"ro",["i1"],"clip 1 · 0:00–0:06","Lần trước chúng ta đã cùng nhau shadow lại cái video mà anh Châu Khang đã dẫn","Tắt nhạc, cắt khô từ sân khấu về phòng. Phòng mờ, viền tối dần. Ô nhỏ Châu Khang hiện 2,5 giây, không tiếng. Bỏ khoảng ngập ngừng gần 1 giây trước chữ “shadow”."),
("Ra đề bài",8.2,"ro",["i2"],"clip 1 · 0:06–0:14","Hôm nay chúng ta sẽ mô phỏng lại chương trình đó, và cùng nhau dẫn dắt như một người dẫn chương trình thực sự. OK, let’s go!","“Gia Lai 2026” hiện trước, rồi tới “Quảng Trị 2027”. Đẩy máy chậm 100 → 106%."),
("Bìa xanh quét qua",1.7,"mix",["t1","t2"],"clip 1 · 0:14 → clip 2 · 0:01","(không lời)","Bìa che kín ống kính ở clip 1, nối vào lúc bìa nhấc ra ở clip 2, và phía sau đã là sân khấu. Một tiếng gió nhẹ, nhạc lên, hai dải đen khép vào."),
("Chào mừng",11.4,"st",["a1","a2"],"clip 3 · 0:06–0:18","Nhiệt liệt chào mừng các đồng chí đại biểu, các vị khách quý cùng đông đảo nhân dân và du khách gần xa. / Chúng ta đang có mặt tại lễ bế mạc Năm Du lịch quốc gia ở Quảng Trị / hai nghìn không trăm hai mươi bảy.","Toàn cảnh. Bảng tên hiện 3 giây. Đến “hai nghìn…” đẩy vào nhẹ, giữ nụ cười cuối câu."),
("Kính thưa",16.7,"st",["b1","b2"],"clip 3 · 0:27–0:44","Kính thưa các đồng chí lãnh đạo, quý vị đại biểu, khách quý. Hôm nay, tại Quảng trường Hồ Chí Minh, phường Đồng Hới, tỉnh Quảng Trị, // Bộ Văn hoá, Thể thao và Du lịch phối hợp cùng Uỷ ban nhân dân tỉnh Quảng Trị / tổ chức lễ bế mạc Năm Du lịch quốc gia Quảng Trị / hai nghìn không trăm hai mươi bảy.","Đoạn trang trọng nên để hình tĩnh, chỉ đổi cỡ cảnh một lần, ở chỗ bạn nghỉ sau “tỉnh Quảng Trị”. Không thêm chữ to."),
("Một năm nhìn lại",13.2,"st",["c1","d"],"clip 3 · 5:33–5:46","Kính thưa quý vị, Quảng Trị đã đi qua năm hai nghìn không trăm hai mươi bảy / với thật nhiều sắc màu và cảm xúc, / từ những mùa lễ hội, / những đêm nghệ thuật đến những hành trình khám phá vẻ đẹp của Phong Nha Kẻ Bàng.","Lượt bạn cười tươi nhất. Hai cụm chữ hiện theo nhịp nghỉ của bạn, nằm sau vai."),
("Câu chốt",8.0,"st",["c2"],"clip 3 · 4:54–5:02","Từ ký ức Hiền Lương Bến Hải / đến những nụ cười của người Quảng Trị / đã ở lại mãi trong lòng bạn bè trong nước và quốc tế.","Câu hook quay lại, lần này trọn vẹn. “Ở lại mãi” hiện đúng lúc bạn đọc. Tiếng vỗ tay nhỏ sau chữ “quốc tế”."),
("Lời mời",2.9,"st",["e"],"clip 3 · 5:53","(không lời)","Giữ nụ cười, nền tối xuống, nhạc tắt dần. Chữ trả lời lại câu hook."),
]
T=sum(s[1] for s in S)
f=lambda t:f"{int(t+.5)//60}:{int(t+.5)%60:02d}"
def loi(t): return html.escape(t).replace(" // ",' <b class="n2">//</b> ').replace(" / ",' <b class="n1">/</b> ')
N={"st":"Sân khấu","ro":"Phòng mờ","mix":"Chuyển cảnh"}
bar=rows="";t=0
for i,(n,d,k,im,src,l,w) in enumerate(S,1):
    bar+=f'<a class="{k}" href="#c{i}" style="flex:{d}" aria-label="Cảnh {i}: {n}, {d:.0f} giây"><span>{i}</span></a>'
    pics="".join(f'<img src="img/{x}.jpg" width="1280" height="720" alt="Khung mẫu cảnh {i}: {html.escape(n)}" loading="lazy">' for x in im)
    rows+=f'''<article id="c{i}"><div class="pics">{pics}</div><div class="tx"><p class="t">{f(t)} – {f(t+d)} <span>{N[k]}</span></p><h3>{i}. {n}</h3><p class="loi">{loi(l)}</p><p>{w}</p><p class="src">Nguồn: {src}</p></div></article>'''
    t+=d
page=f'''<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Storyboard dẫn thử Quảng Trị 2027</title>
<meta name="claude:search" content="Storyboard video dẫn thử lễ bế mạc Năm Du lịch quốc gia Quảng Trị 2027: ghép nền sân khấu, phòng mờ, lời thoại, mốc thời gian">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600&family=Cormorant+Garamond:wght@600&display=swap">
<style>
:root{{color-scheme:light dark;--bg:light-dark(#f7f8fa,#0c1118);--ink:light-dark(#131a24,#e9edf3);--mu:light-dark(#56616f,#9aa6b5);--ln:light-dark(#d7dce3,#253040);--st:light-dark(#1557b8,#4a90ec);--ro:light-dark(#8d8591,#8d8594);--mx:light-dark(#0b8fa3,#22b4ca)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}html{{scroll-behavior:smooth}}body{{margin:0;background:var(--bg);color:var(--ink);font:400 17px/1.6 "Be Vietnam Pro",system-ui,sans-serif}}
main{{max-width:1180px;margin:auto;padding:clamp(28px,5vw,64px) clamp(16px,4vw,40px) 80px}}
h1,h2,h3{{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;line-height:1.1;text-wrap:balance;margin:0}}h1{{font-size:clamp(38px,6vw,64px);max-width:16ch}}h2{{font-size:36px;margin:72px 0 18px}}h3{{font-size:29px;margin:2px 0 10px}}
p{{margin:0 0 12px;max-width:68ch}}.lead{{font-size:19px;margin:18px 0 30px}}img{{display:block;width:100%;height:auto;border-radius:4px;background:#000}}
.bar{{display:flex;gap:2px;height:48px}}.bar a{{display:grid;place-items:center;color:#fff;text-decoration:none;font-weight:600;font-size:15px;min-width:0;overflow:hidden}}.bar a:focus-visible{{outline:3px solid var(--ink);outline-offset:2px}}.bar .st{{background:#1557b8}}.bar .ro{{background:#77707c}}.bar .mix{{background:#087386}}
.key{{display:flex;flex-wrap:wrap;gap:6px 22px;margin:12px 0 0;font-size:15px;color:var(--mu)}}.key i{{display:inline-block;width:12px;height:12px;margin-right:8px}}
ol{{margin:0;padding-left:26px;max-width:72ch}}ol li{{margin-bottom:14px;padding-left:4px}}
.two{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:12px}}figure{{margin:0}}figcaption{{font-size:15px;color:var(--mu);margin-top:6px}}
article{{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:14px 32px;padding:30px 0;border-top:1px solid var(--ln);scroll-margin-top:12px}}.pics{{display:grid;gap:8px;align-content:start}}
.t{{font-weight:600;font-variant-numeric:tabular-nums;margin:0}}.t span{{font-weight:400;color:var(--mu);margin-left:8px}}.loi{{font-size:18px;font-weight:500}}.n1,.n2{{color:var(--st)}}.src{{font-size:15px;color:var(--mu)}}
table{{border-collapse:collapse;width:100%;max-width:860px}}th,td{{text-align:left;vertical-align:top;padding:11px 18px 11px 0;border-top:1px solid var(--ln)}}th{{font-weight:600;width:11em}}
@media(max-width:760px){{article{{grid-template-columns:minmax(0,1fr)}}h2{{margin-top:54px}}th{{width:7.5em}}}}@media(max-width:480px){{.two{{grid-template-columns:minmax(0,1fr)}}.bar span{{font-size:13px}}}}@media(prefers-reduced-motion:reduce){{html{{scroll-behavior:auto}}}}
</style></head><body><main>
<h1>Từ căn phòng bước ra sân khấu</h1>
<p class="lead">Video ngang 16:9, dài {f(T)}. Trong phòng: nền mờ, gọn. Khi dẫn: ghép sân khấu. Mọi khung dưới đây làm từ chính clip của bạn. Tôi chưa dựng video.</p>
<nav class="bar" aria-label="Dòng thời gian">{bar}</nav><p class="key"><span><i style="background:#1557b8"></i>Sân khấu</span><span><i style="background:#77707c"></i>Phòng mờ</span><span><i style="background:#087386"></i>Bìa xanh chuyển cảnh</span></p>

<h2>Bạn duyệt giúp 5 điểm</h2>
<ol>
<li><b>Nền sân khấu.</b> Tông xanh, dải sáng như dòng nước, theo tinh thần sân khấu Gia Lai. Nền tôi tự vẽ, không có logo hay chữ. Bạn chốt màu này chứ?</li>
<li><b>Chữ hook “Nếu được giao mic…”</b> và chữ kết “Bạn giao mic cho tôi chứ?”.</li>
<li><b>Bảng tên “Anh Quân, Người dẫn chương trình”.</b> Tôi lấy tên từ các dự án trước của bạn. Đúng tên bạn muốn dùng chưa?</li>
<li><b>Ô nhỏ Châu Khang 2,5 giây.</b> Tôi nghiêng về giữ, có ghi tên và tắt tiếng. Đây là hình truyền hình nên vẫn có rủi ro bản quyền; muốn an toàn hẳn thì bỏ.</li>
<li><b>Độ dài {f(T)}.</b> Ngắn hơn mức 1:20 bạn định, vì clip chỉ có 3 lượt thoại dùng được. Tôi khuyên giữ, không kéo dài cho đủ giây.</li>
</ol>

<h2>Phòng: trước và sau</h2>
<div class="two"><figure><img src="img/goc_phong.jpg" width="1280" height="720" alt="Khung gốc trong phòng, thấy rõ dây điện và khung bằng khen"><figcaption>Gốc</figcaption></figure><figure><img src="img/mo_phong.jpg" width="1280" height="720" alt="Cùng khung hình, nền phòng đã mờ và tối dần ở viền"><figcaption>Sau: dây điện tan hết, viền tối dần, người vẫn nét</figcaption></figure></div>
<p>Tôi chọn mờ vừa phải thay vì xoá hẳn phòng. Người xem cần thấy đây là phòng thật thì cú chuyển ra sân khấu mới bất ngờ.</p>

<h2>Sân khấu: trước và sau</h2>
<div class="two"><figure><img src="img/goc_san.jpg" width="1280" height="720" alt="Khung gốc clip 3 trong phòng"><figcaption>Gốc, clip 3</figcaption></figure><figure><img src="img/ghep_san.jpg" width="1280" height="720" alt="Cùng khung hình đã ghép nền sân khấu xanh"><figcaption>Sau: tách nền, da ấm như có đèn rọi, viền ăn ánh xanh</figcaption></figure></div>

<h2>Từng cảnh</h2>
<p>Dấu <b class="n1">/</b> là nghỉ ngắn, <b class="n2">//</b> là nghỉ dài, theo đúng chỗ bạn nghỉ trong clip.</p>
{rows}

<h2>Âm thanh và bộ lọc</h2>
<table><tr><th>Giọng</th><td>Lọc ồn phòng, bớt ù. Kéo clip 1 lên cho bằng clip 3, vì bản gốc nhỏ hơn khoảng 6,6 dB. Trên sân khấu thêm chút vang hội trường, trong phòng để khô.</td></tr>
<tr><th>Nhạc</th><td>Nhạc lễ nhẹ, thấp hơn giọng khoảng 22 dB. Trong phòng không có nhạc.</td></tr>
<tr><th>Bộ lọc</th><td>Mịn da mức 0,55 như các video trước. Phần thon mặt tôi tắt: tôi không chỉnh dáng khuôn mặt người thật.</td></tr>
<tr><th>Phụ đề</th><td>Cỡ 52, to hơn kiểu cũ (36), vì video ngang xem trên điện thoại dọc sẽ bị thu nhỏ.</td></tr>
<tr><th>Nhãn</th><td>“Mô phỏng · Bài tập dẫn” giữ suốt phần sân khấu, vì lời dẫn có nhắc tên Bộ và Uỷ ban tỉnh.</td></tr></table>

<h2>Hai điểm yếu của clip gốc</h2>
<p><b>Clip 3 chỉ có 500 × 280 điểm ảnh.</b> Đây là phần dẫn chính. Tôi làm nét được, nhưng da và mắt vẫn hơi “vẽ” khi nhìn gần. Nếu máy còn bản gốc, bạn gửi qua Google Drive, hoặc gửi dạng tệp thay vì dạng video.</p>
<div class="two"><figure><img src="img/net_truoc.jpg" width="1000" height="560" alt="Cận mặt clip 3 trước khi làm nét"><figcaption>Clip 3 phóng to</figcaption></figure><figure><img src="img/net_sau.jpg" width="1000" height="560" alt="Cận mặt clip 3 sau khi làm nét và mịn da"><figcaption>Sau khi làm nét và mịn da</figcaption></figure></div>
<p><b>Áo len kẻ chưa hợp lễ bế mạc cấp quốc gia.</b> Người trong nghề sẽ để ý ngay. Bản này vẫn dùng tốt vì mở đầu bằng cảnh phòng tập. Nếu bạn quay lại được, mặc vest hoặc sơ mi tối màu sẽ thuyết phục người thuê MC hơn nhiều so với mọi hiệu ứng tôi thêm vào.</p>
</main></body></html>'''
open(__file__.replace("build.py","storyboard.html"),"w").write(page);print(f(T),len(page))
