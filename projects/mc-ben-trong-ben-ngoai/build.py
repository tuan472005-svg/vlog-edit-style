# Dựng index.html (storyboard) từ một nguồn: danh sách cảnh S
import html,json,re
# ai (n=ngoài, k=tiếng khách, t=trong), giây, lời (/ ngắt ngắn, // nghỉ lâu), nét mặt + cách nói, dựng
S=[
("n",5,"Kính thưa quý vị, / một năm thật nhiều cố gắng / đã ở lại phía sau.","Cười tươi ngay từ khung đầu, mic cầm cao, rõ trong hình.","Chữ lớn ba giây đầu: “Khách giật mic, bạn làm gì?”. Nhạc dây ấm có từ giây 0.",1),
("k",3,"Đưa đây! / Hôm nay anh phải hát!","Mic bị một bàn tay kéo khỏi khung hình. Tay bạn vẫn giơ như đang cầm mic, nụ cười đứng hình.","Cần một người đứng ngoài khung kéo mic. Nhạc khựng xuống.",2),
("t",4,"Mất mic rồi. // Không giật lại. / Giật là thua.","Mặt tỉnh bơ. Nói nhỏ, chắc, như tự ra lệnh cho mình.","Cắt khô về phòng. Nhạc rất nhỏ, không tắt.",3),
("n",4.5,"Xin một tràng pháo tay / cho ca sĩ đầu tiên của đêm nay!","Không có mic. Mở giọng thật, vang, sáng. Xoè tay giới thiệu khách.","Điểm khoe giọng thứ nhất: để giọng mộc, không chỉnh to như có mic.",4),
("t",3.5,"Cho anh ấy một vai. / Rồi cho một giới hạn.","Liếc sang khách, khẽ gật đầu.","Giữ máy đứng yên.",5),
("n",5.5,"Anh tặng cả nhà đúng một câu hát thôi nhé. / Em đứng ngay đây, cổ vũ anh!","Bước lại đứng sát cạnh khách. Nhấn vui nhưng rõ ở “đúng một câu”.","Toàn cảnh. Bạn nhích sang một bên như đứng cạnh người khác.",6),
("k",3,"Năm mới đến rồi, anh em mình ơi!","Bạn nghe và đung đưa theo, mắt vẫn để ý cái mic.","Câu hát tự đặt, không dùng bài có bản quyền. Hát hơi lệch nhịp mới duyên.",2),
("t",3.5,"Tay ngửa ra. / Đừng giật. / Anh ấy sẽ tự đưa.","Mỉm cười rất nhẹ, tự tin dần.","Có thể chèn cận bàn tay ngửa, chờ nhận mic.",7),
("n",4,"Tuyệt vời! / Cả nhà vỗ tay tiễn ca sĩ về bàn nào!","Vào lời ngay khi câu hát vừa dứt. Tay nhận lại mic, tay kia mời khách về chỗ.","Nhạc vui bật lên đúng chữ “Tuyệt vời” để khép tiết mục.",4),
("n",12,"Quý vị thấy không ạ, / có những người cả năm lặng lẽ làm việc, / tối nay mới dám bước lên sân khấu. // Cảm ơn anh, / vì đã hát thay cho tất cả chúng ta.","Chậm hẳn lại, nhìn thẳng ống kính. Cười dần từ “Cảm ơn anh”.","Điểm khoe giọng thứ hai: không chữ lớn, không cắt. Nhạc dâng sau chữ “sân khấu”.",8),
("t",4.5,"Mic thì người ta lấy được. // Bình tĩnh thì không.","Nụ cười thật, nhẹ. Nói xong giữ nguyên hai giây.","Nhạc ngân hết rồi mới tắt.",9),
]
NM={"n":"MC bên ngoài","t":"MC bên trong","k":"Tiếng khách"}
T=sum(s[1] for s in S);f=lambda t:f"{int(t+.5)//60}:{int(t+.5)%60:02d}";e=html.escape
def loi(x): return e(x).replace(" // ",' <b class="m2">//</b> ').replace(" / ",' <b>/</b> ')
def cum(x,d):
    p=re.split(r" (//?) ",x);w=p[::2];g=p[1::2]+[""]
    k=[len(a.split())+(3 if b=="//" else 1 if b else 1.5) for a,b in zip(w,g)];c=0;o=[]
    for a,z in zip(w,k): o.append([round(c*d/sum(k),2),a]);c+=z
    return o
data=[{"a":s[0],"d":s[1],"c":cum(s[2],s[1])} for s in S]
bar=rows="";t=0
for i,(a,d,l,m,dg,im) in enumerate(S,1):
    bar+=f'<button type="button" class="{a}" style="flex:{d} 1 0" data-i="{i-1}" aria-label="Cảnh {i}, {NM[a]}">{i}</button>'
    rows+=f'''<article class="{a}"><img src="img/c{im}.jpg" width="1280" height="720" loading="lazy" alt="Khung mẫu cảnh {i}"><div><p class="who">{i}. {NM[a]} <span>{f(t)} – {f(t+d)}</span></p><p class="loi">{loi(l)}</p><dl><dt>Diễn</dt><dd>{m}</dd><dt>Dựng</dt><dd>{dg}</dd></dl></div></article>'''
    t+=d
pre="".join(f'<img src="img/c{S[i-1][5]}.jpg" width="1280" height="720" alt=""{"" if i==1 else " hidden"}>' for i in range(1,len(S)+1))
open("index.html","w").write(f'''<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MC bên trong, MC bên ngoài</title>
<meta name="claude:search" content="Storyboard video TikTok ngang dài gần một phút: một MC đóng hai vai, bên trong và bên ngoài, khi khách giật mic ở tiệc tất niên. Có phần chạy thử theo nhịp, lời thoại đánh dấu ngắt nghỉ, cách diễn, cách dựng và danh sách quay.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600&family=Cormorant+Garamond:ital,wght@0,600;1,600&display=swap">
<style>
:root{{color-scheme:light dark;--bg:light-dark(#fff,#17100d);--ink:light-dark(#22140d,#f4ebe6);--mu:light-dark(#6a5a51,#b7a79d);--ln:light-dark(#e2d8d2,#3a2b23);--n:light-dark(#a4481a,#f0925c);--t:light-dark(#57517a,#b3abdf)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}body{{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 "Be Vietnam Pro",system-ui,sans-serif;overflow-x:clip}}
img{{display:block;width:100%;height:auto}}[hidden]{{display:none!important}}h1,h2{{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;line-height:1.05;margin:0;text-wrap:balance}}h1{{font-size:clamp(36px,6vw,52px)}}h2{{font-size:38px;margin:64px 0 20px}}p{{margin:0 0 12px;max-width:66ch}}
.top{{background:#34190d;color:#fff;padding:clamp(24px,4vw,48px) max(16px,4vw) 28px}}.top>*,main{{max-width:1080px;margin-inline:auto}}.top>p{{margin-block:12px 22px;color:#f3ddd0}}main{{padding:0 16px 80px}}
.man{{position:relative;container-type:inline-size;background:#000;aspect-ratio:16/9;overflow:hidden}}
.cap{{position:absolute;margin:0;max-width:none;line-height:1.25;color:#fff}}.cap.n,.cap.k{{inset:auto 2% 0;height:12.8%;display:grid;place-items:center;text-align:center;font-size:clamp(13px,2.7cqw,30px)}}.cap.k{{font-style:italic;color:#ffd9bf}}
.cap.t{{left:5%;top:34%;width:42%;font:italic 600 clamp(20px,5.2cqw,58px)/1.08 "Cormorant Garamond",Georgia,serif;color:#1e1a17}}
.ctl{{display:flex;gap:10px;margin-top:10px}}.ctl button{{font:600 15px/1 "Be Vietnam Pro",system-ui,sans-serif;border:0;color:#fff;min-height:46px;cursor:pointer;padding:0}}#play{{flex:none;width:112px;background:#fff;color:#34190d}}.bar{{display:flex;flex:1;gap:2px}}.bar .n{{background:#b4521f}}.bar .k{{background:#7d4a33}}.bar .t{{background:#625b8a}}.bar button[aria-current=true]{{background:#fff;color:#34190d}}button:focus-visible{{outline:3px solid #ffb98f;outline-offset:2px}}
.top>.key{{display:flex;flex-wrap:wrap;gap:4px 22px;font-size:15px;margin-block:12px 0}}.key i{{display:inline-block;width:12px;height:12px;margin-right:8px}}
article{{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px 30px;padding:26px 0;border-top:1px solid var(--ln)}}.who{{font-weight:600;margin:0 0 6px;color:var(--n)}}.t .who{{color:var(--t)}}.who span{{font-weight:400;color:var(--mu);margin-left:8px;font-variant-numeric:tabular-nums}}.loi{{font-size:20px;font-weight:500;line-height:1.5}}.loi b{{color:var(--n)}}.t .loi b{{color:var(--t)}}.m2{{letter-spacing:-1px}}
dl{{display:grid;grid-template-columns:3.4em 1fr;gap:6px 10px;margin:0;font-size:16px}}dt{{color:var(--mu)}}dd{{margin:0}}ol{{margin:0;padding-left:24px;max-width:72ch}}li{{margin-bottom:12px;padding-left:4px}}
@media(max-width:700px){{article{{grid-template-columns:minmax(0,1fr)}}h2{{margin-top:48px}}#play{{width:84px}}.bar button{{font-size:13px}}}}
</style></head><body>
<header class="top"><h1>MC bên trong, MC bên ngoài</h1><p>Tình huống: khách giật mất mic ở tiệc tất niên. Một mình bạn đóng hai vai, video ngang, khoảng {T:.0f} giây. Bấm chạy thử và đọc theo để bắt nhịp; phần này không có tiếng.</p>
<div class="man" id="man">{pre}<p class="cap n" id="cap">Kính thưa quý vị,</p></div>
<div class="ctl"><button type="button" id="play">Chạy thử</button><nav class="bar" aria-label="Chọn cảnh">{bar}</nav></div>
<p class="key"><span><i style="background:#b4521f"></i>Bên ngoài: điều phải nói</span><span><i style="background:#625b8a"></i>Bên trong: điều muốn nói</span><span><i style="background:#7d4a33"></i>Tiếng khách</span></p></header>
<main><h2>Từng cảnh</h2><p>Dấu / là ngắt ngắn, khoảng một phần ba giây. Dấu // là nghỉ lâu hơn, từ nửa giây đến một giây.</p>{rows}
<h2>Ba cách gỡ, chọn theo tình huống</h2><ol>
<li><b>Khách chỉ đùa hoặc xin hát: hẹn lại.</b> “Tiết mục hay phải để dành ạ. Em ghi tên anh mở màn phần giao lưu nhé!” Mic không rời tay bạn.</li>
<li><b>Khách đã cầm mic nhưng vẫn vui vẻ: cho vai, cho giới hạn.</b> Giới thiệu thành tiết mục, chỉ một câu, bạn đứng cạnh, rồi vỗ tay tiễn về bàn. Kịch bản này dùng cách đó.</li>
<li><b>Khách say nặng hoặc gắt: không diễn vui nữa.</b> Ra hiệu cho âm thanh hạ mic, dùng mic dự phòng dẫn tiếp, để người quen hoặc quản lý sảnh mời khách ra một cách kín đáo.</li></ol>
<h2>Khi quay</h2><ol>
<li><b>Quay hết vai bên ngoài trước</b> (cảnh 1, 2, 4, 6, 7, 9, 10), nghỉ năm phút, rồi quay hết vai bên trong (3, 5, 8, 11). Giữ nguyên giọng và năng lượng từng vai sẽ dễ hơn.</li>
<li><b>Bên ngoài:</b> đứng thẳng, cầm mic, mặc áo bạn sẽ mặc đi dẫn. <b>Bên trong:</b> máy gần hơn một chút, không mic, người lệch sang phải để chừa chỗ cho chữ.</li>
<li><b>Chừa khoảng trống trên đầu.</b> Clip trong phòng lần trước bị mất phần đỉnh tóc, nên khó đổi khung.</li>
<li><b>Mỗi cảnh quay ba lượt.</b> Cảnh 4 và 10 quay năm lượt, vì đó là hai cảnh khoe giọng.</li>
<li><b>Giữ máy thêm hai giây</b> trước và sau mỗi câu để lúc cắt không bị cụt.</li>
<li><b>Quay ngang, 1080p trở lên.</b> Gửi dạng tệp hoặc qua Google Drive.</li></ol>
<h2>Bạn chốt giúp hai điểm</h2><ol>
<li><b>Tiếng khách.</b> Tôi đề xuất nhờ một người bạn nói, để khác hẳn giọng bạn, và kéo mic giúp ở cảnh 2. Bạn có ai nhờ được không?</li>
<li><b>Dòng chú thích khi đăng:</b> “Tình huống tôi diễn lại. Bạn muốn nghe MC bên trong nói gì ở tình huống nào tiếp theo?”</li></ol>
<p style="margin-top:28px;color:var(--mu);font-size:15px">Ảnh ghép từ clip cũ của bạn để minh hoạ nét mặt và bố cục, nên chưa có mic, áo và tay chưa đúng như lúc quay. Nền phòng tiệc do AI tạo.</p></main>
<script>{{const S={json.dumps(data,ensure_ascii=False)},I=[...document.querySelectorAll('#man img')],B=[...document.querySelectorAll('.bar button')],cap=document.getElementById('cap'),pl=document.getElementById('play');
let k=0,t=0,on=false,last=0;
const draw=()=>{{I.forEach((x,i)=>x.hidden=i!==k);B.forEach((x,i)=>x.setAttribute('aria-current',i===k));const c=S[k].c.filter(x=>x[0]<=t+.001).pop();cap.className='cap '+S[k].a;cap.textContent=c[1]}};
const stop=()=>{{on=false;pl.textContent='Chạy thử'}};
const tick=n=>{{if(!on)return;t+=Math.min(.25,(n-last)/1000);last=n;if(t>=S[k].d){{t=0;if(k===S.length-1){{k=0;stop();draw();return}}k++}}draw();requestAnimationFrame(tick)}};
pl.onclick=()=>{{if(on)return stop();on=true;pl.textContent='Dừng';last=performance.now();requestAnimationFrame(tick)}};
B.forEach((b,i)=>b.onclick=()=>{{k=i;t=0;draw()}});draw()}}</script></body></html>''')
print(T,len(S))
