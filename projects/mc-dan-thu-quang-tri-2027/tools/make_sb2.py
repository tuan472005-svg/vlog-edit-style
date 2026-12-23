# Dựng trang storyboard idea 2 (ảnh nhúng base64 -> 1 file HTML tự chứa)
import base64, pathlib
R = pathlib.Path('/home/user/editor/project5')
b64 = lambda p: base64.b64encode((R / p).read_bytes()).decode()
A, B = b64('mock/A_web.jpg'), b64('mock/B_web.jpg')

scenes = [
 ("0:00–0:03", "HOOK 1", "Phòng ở nhà, áo thường, nói thẳng vào ống kính, cỡ trung. Cuối câu búng tay.",
  "“Chưa ai thuê mình dẫn Năm Du lịch quốc gia…”", "Sticker trắng: CHƯA AI THUÊ MÌNH DẪN…",
  "Punch-in 110% ở chữ “thuê”. Whoosh ngay lúc búng tay rồi cắt cứng."),
 ("0:03–0:07", "HOOK 2 · ẢNH A", "Cắt sang sân khấu dựng sẵn: mặc vest, đứng sau bục, cảnh rộng. Màn LED ghi Lễ khai mạc Quảng Trị 2027.",
  "“…thì mình tự dẫn trước!”", "Sticker vàng: THÌ TỰ DẪN TRƯỚC! · Nhãn hồng MÔ PHỎNG",
  "Impact + vỗ tay hội trường. Nhạc to <b>chỉ</b> ở đoạn này."),
 ("0:07–0:14", "BỐI CẢNH", "Card đồ họa: Gia Lai 2026 ➜ Quảng Trị 2027, có mũi tên trao cờ (ngày 6/12/2026).",
  "“Tối 6/12, Gia Lai trao cờ cho Quảng Trị. Nếu mình là MC lễ khai mạc 2027, mình sẽ mở màn thế này.”",
  "Gia Lai 2026 ➜ Quảng Trị 2027", "Card bật ra (spring). Nhạc hạ xuống -18 dB so với giọng."),
 ("0:14–0:50", "MÔ PHỎNG · ẢNH B + A", "Dẫn liền mạch, xen cảnh trung (B) và cảnh rộng (A) mỗi 4–6 giây như truyền hình nhiều máy quay.",
  "Lời dẫn mẫu bên dưới: chào → sự kiện và chủ đề → đại biểu → mời tiết mục.",
  "Lower-third kiểu truyền hình (MC ANH QUÂN). Phụ đề karaoke, chữ đang đọc màu vàng.",
  "Reverb hội trường nhẹ, nền tiếng hội trường. Vỗ tay sau câu mời. <b>Không</b> sticker màu để giữ chất “thật”."),
 ("0:50–1:12", "BÓC TÁCH", "Quay về phòng, cùng buổi quay. Phát lại 2 giây của đoạn mô phỏng, chèn dấu “/” chỗ ngắt và tô vàng chữ nhấn.",
  "① “Kính thưa…”: ngắt sau dấu phẩy, hạ giọng cuối câu ② Nhấn tên sự kiện và chủ đề, chậm 20% ③ Giới thiệu đại biểu theo đúng thứ tự nghi thức",
  "Badge “Kỹ thuật 1/3 · 2/3 · 3/3”, sticker màu theo style kênh", "Pop + ding mỗi kỹ thuật. Đây là phần người xem học được, không được bỏ."),
 ("1:12–1:20", "CTA", "Cảnh rộng sân khấu, cúi chào, khán giả vỗ tay.",
  "“Chương trình tiếp theo mình nên dẫn thử là gì? Comment nhé!”", "Sticker: COMMENT CHƯƠNG TRÌNH TIẾP THEO 👇",
  "Vỗ tay tăng dần rồi tắt. Khung cuối giữ 1 giây."),
]
rows = "\n".join(f"""<tr><td class="t">{t}</td><td><b class="tag">{n}</b><br>{v}</td><td>{l}</td><td>{k}</td><td>{d}</td></tr>""" for t, n, v, l, k, d in scenes)

html = f"""<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Storyboard idea 2 — MC dẫn thử Quảng Trị 2027</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;600;800&family=Montserrat:wght@900&display=swap" rel="stylesheet">
<style>
:root{{color-scheme:light dark;--bg:light-dark(#fff,#121212);--ink:light-dark(#141414,#f2f2f2);--mute:light-dark(#5c5c5c,#a8a8a8);--line:light-dark(#e4e4e4,#2c2c2c);--card:light-dark(#f6f5f1,#1b1b1b);--y:#FFD21F}}
*{{box-sizing:border-box;min-width:0}}body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Be Vietnam Pro",system-ui,sans-serif}}
.band{{padding:clamp(22px,4vw,52px) max(5vw,16px)}}.wrap{{max-width:1240px;margin:auto}}
header{{background:#0b1b48;color:#fff}}h1{{font:900 clamp(28px,4.6vw,48px)/1.08 Montserrat,"Be Vietnam Pro",sans-serif;margin:0 0 12px}}
h2{{font-size:23px;line-height:1.25;margin:0 0 14px}}.lead{{font-size:18px;max-width:70ch;margin:0;color:#dfe5ff}}
.stats{{display:flex;flex-wrap:wrap;gap:10px 34px;margin-top:20px}}.stats div{{font-size:14px;color:#c9d2f5}}.stats b{{display:block;font-size:26px;line-height:1.15;color:#ffd77a}}
.shots{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr));gap:22px}}
figure{{margin:0}}figure img{{width:100%;height:auto;display:block;border-radius:10px}}
figcaption{{margin-top:10px;color:var(--mute);font-size:15px}}figcaption b{{color:var(--ink)}}
.note{{color:var(--mute);margin:0 0 14px;max-width:80ch}}
.tw{{overflow-x:auto;border:1px solid var(--line);border-radius:10px}}
table{{border-collapse:collapse;width:100%;min-width:980px;font-size:15px}}th,td{{text-align:left;vertical-align:top;padding:12px 14px;border-bottom:1px solid var(--line)}}
th{{background:var(--card);font-size:13px;letter-spacing:.04em;text-transform:uppercase}}td.t{{font-variant-numeric:tabular-nums;font-weight:800;white-space:nowrap}}
.tag{{display:inline-block;background:var(--y);color:#141414;padding:1px 8px;border-radius:5px;font-size:12.5px;margin-bottom:4px}}
.cols{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:22px}}
.box{{background:var(--card);border-radius:10px;padding:18px 20px}}.box h3{{margin:0 0 8px;font-size:18px}}.box ul,.box ol{{margin:0;padding-left:20px;display:grid;gap:6px}}
.script{{background:var(--card);border-left:6px solid #c8942e;border-radius:8px;padding:16px 20px;max-width:86ch}}.script p{{margin:0 0 10px}}.script i{{color:var(--mute)}}
</style></head><body>
<header class="band"><div class="wrap">
<h1>Idea 2 · “Chưa ai thuê thì tự dẫn trước”</h1>
<p class="lead">MC dẫn thử Lễ khai mạc Năm Du lịch quốc gia – Quảng Trị 2027. Đây là bản mô phỏng có gắn nhãn, dùng làm bài luyện và showreel xin job. Nối tiếp lễ bế mạc Gia Lai 2026 (trao cờ ngày 6/12/2026).</p>
<div class="stats"><div><b>16:9</b>khung ngang</div><div><b>~80 s</b>độ dài</div><div><b>6 cảnh</b>hook → mô phỏng → bóc tách → CTA</div><div><b>2 ảnh</b>mockup ghép từ footage cũ</div></div>
</div></header>

<section class="band"><div class="wrap">
<h2>2 ảnh mockup: ghép bạn vào sân khấu dựng sẵn</h2>
<p class="note">Người được tách nền bằng AI từ video “khởi động giọng” (áo polo nâu). Sân khấu, LED, bục, khán giả và ánh đèn đều tự dựng, không dùng ảnh hay logo của sự kiện thật. Bản quay thật mặc vest; khi đó mình khớp màu da và ánh đèn sân khấu kỹ hơn.</p>
<div class="shots">
<figure><img alt="Cảnh rộng sân khấu: MC đứng sau bục, màn LED ghi Lễ khai mạc Năm Du lịch quốc gia Quảng Trị 2027, khán giả phía trước, hook chữ vàng" src="data:image/jpeg;base64,{A}">
<figcaption><b>Ảnh A · cảnh rộng (Hook 2, 0:03).</b> Bục che từ ngực xuống, nên chỉ cần quay từ hông trở lên. Ghép micro cổ ngỗng. Hook 2 dòng theo style sticker của kênh. Nhãn MÔ PHỎNG nằm cố định ở góc.</figcaption></figure>
<figure><img alt="Cảnh trung: MC nói trước màn LED được làm nhòe, lower-third MC Anh Quân kiểu truyền hình, phụ đề karaoke" src="data:image/jpeg;base64,{B}">
<figcaption><b>Ảnh B · cảnh trung (mô phỏng, 0:14–0:50).</b> Cỡ hình 100% như footage gốc. LED phía sau được làm nhòe như ống kính tele. Lower-third kiểu truyền hình (không dùng sticker màu) để trông như job thật. Phụ đề karaoke giữ đúng style.</figcaption></figure>
</div></div></section>

<section class="band" style="padding-top:0"><div class="wrap">
<h2>Timeline cảnh</h2>
<div class="tw"><table><thead><tr><th>Thời gian</th><th>Cảnh · hình ảnh</th><th>Lời nói / phụ đề</th><th>Keytext</th><th>Yêu cầu dựng</th></tr></thead><tbody>
{rows}
</tbody></table></div>
</div></section>

<section class="band" style="padding-top:0"><div class="wrap">
<h2>Lời dẫn mẫu (~35 giây): bạn sửa theo giọng mình</h2>
<div class="script">
<p>Kính thưa quý vị đại biểu, thưa toàn thể quý vị và các bạn!</p>
<p>Từ dải đất miền Trung đầy nắng gió, nơi núi rừng hùng vĩ ôm lấy những hang động nổi tiếng thế giới, nơi dòng Bến Hải và cây cầu Hiền Lương đã viết nên khát vọng hòa bình…</p>
<p>…hôm nay, Quảng Trị trân trọng chào đón quý vị đến với <b>Lễ khai mạc Năm Du lịch quốc gia – Quảng Trị 2027</b>, với chủ đề <b>“Thiên nhiên kỳ vĩ – Điểm đến hòa bình”</b>.</p>
<p>Tới dự buổi lễ hôm nay, chúng tôi trân trọng giới thiệu… <i>(đọc chức danh theo thứ tự nghi thức: lãnh đạo Trung ương → lãnh đạo Bộ → lãnh đạo tỉnh → khách quốc tế → doanh nghiệp. Chỉ đọc chức danh, không đọc tên người thật.)</i></p>
<p>Và ngay sau đây, xin trân trọng kính mời quý vị cùng thưởng thức chương trình nghệ thuật chào mừng!</p>
</div>
<p class="note" style="margin-top:12px">Chủ đề trên là chủ đề <b>dự kiến</b> theo báo chí, cần kiểm tra lại trước khi đăng.</p>
</div></section>

<section class="band" style="padding-top:0"><div class="wrap cols">
<div class="box"><h3>Khi quay (để ghép nền đẹp)</h3><ul>
<li>Quay ngang, 1080p hoặc 4K, 30 fps. <b>Gửi file gốc</b> qua Drive: lần trước gửi qua app nhắn tin, video chỉ còn 624p.</li>
<li>Tường trơn, đứng cách tường ≥ 1 m, đèn chiếu từ phía trước, không để đèn ngược sáng.</li>
<li>Quay 2 cỡ: <b>trung</b> (ngực trở lên, nhìn thẳng ống kính) và <b>rộng</b> (hông trở lên, lùi máy, nhìn lệch ống kính 15–20° như đang nhìn khán phòng).</li>
<li>Đứng yên một chỗ. Tay để ở tầm bục, đừng vung ra ngoài khung.</li>
<li>Nếu có micro cầm tay (mượn micro karaoke cũng được) thì cầm, độ “thật” tăng rõ rệt.</li>
<li>Thuộc lời, mỗi đoạn quay 3 lần để mình chọn bản tốt nhất.</li></ul></div>
<div class="box"><h3>Giữ uy tín (rất quan trọng khi đi xin job)</h3><ul>
<li>Nhãn “MÔ PHỎNG · BÀI TẬP DẪN” suốt video, caption ghi rõ “video luyện tập”.</li>
<li>Không dùng logo Bộ VHTTDL, logo UBND tỉnh hay logo chính thức của Năm Du lịch quốc gia. Backdrop do mình tự vẽ.</li>
<li>Không khẳng định ai dẫn lễ bế mạc Gia Lai nếu chưa kiểm chứng (mình chưa tìm được nguồn xác nhận).</li>
<li>Đại biểu chỉ đọc chức danh. Báo đang ghi lệch nhau về tên lãnh đạo tỉnh, đọc sai tên là mất điểm.</li></ul></div>
</div></section>
</body></html>"""
(R / 'storyboard_y2.html').write_text(html, encoding='utf-8')
print('ok', len(html) // 1024, 'KB')
