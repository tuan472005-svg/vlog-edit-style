# Nguồn duy nhất của kịch bản bế mạc: sinh ra kich-ban.md và index.html
import json, re, pathlib
H = pathlib.Path(__file__).parent
PAUSE = {"/": .15, "//": .30, "///": .50, "": 0}
RATE = 4.95  # âm tiết/giây khi đang nói, đo từ MC mẫu
S = [
("Chào mừng mở màn", "Mời cả quảng trường vào cuộc", "Hô vang, cao hơn giọng nói thường. Chữ “bảy” có dấu hỏi nên không vút lên như “sáu”: hãy giữ nó ở trên cao và ngân, đừng để rơi.",
"""**Nhiệt liệt** chào mừng quý vị đại biểu, → /
các vị **khách quý**, ↗ //
cùng đông đảo nhân dân và du khách gần xa ↘ //
đã có mặt tại Lễ **bế mạc** ↗ //
Năm Du lịch Quốc gia → //
Quảng Trị hai nghìn không trăm hai mươi **bảy**! ↗"""),
("Dẫn ý “hai vùng đất”", "Cho khán giả một ý để nhớ", "Hạ về giọng trò chuyện. Hai câu đầu đối nhau: câu “ngắm nhìn” treo lại, câu “lặng im” hạ và dừng thật.",
"""Kính thưa quý vị, ↘ ///
có những vùng đất, người ta đến để **ngắm nhìn**, → //
có những vùng đất, người ta đến để **lặng im**. ↘ ///
Quảng Trị có **cả hai**: → //
một miền kỳ quan rực rỡ trong lòng đất → //
và một vùng đất lửa linh thiêng trong **lòng người**. ↘"""),
("Kính thưa và tuyên bố lễ", "Tạo sự trang trọng, chính xác", "Rõ từng tên, không diễn cảm. Đoạn cuối tôi đã gộp còn ba cụm cho đỡ vụn so với bản mẫu.",
"""Kính thưa các đồng chí lãnh đạo, → //
**quý vị** đại biểu, ↘ /
khách quý! → ///
**Hôm nay**, tại Quảng trường Hồ Chí Minh, ↘ //
phường Đồng Hới, → /
tỉnh Quảng Trị, → //
Bộ Văn hóa, Thể thao và Du lịch → //
**phối hợp** cùng Ủy ban Nhân dân tỉnh Quảng Trị ↘ //
tổ chức Lễ **bế mạc** → //
Năm Du lịch Quốc gia → //
Quảng Trị hai nghìn không trăm hai mươi bảy. ↘"""),
("Giới thiệu đại biểu", "Gọi tràng vỗ tay", "Giữ ngang khi đọc chức danh. Chỉ câu cuối nhấc lên, rồi im lặng 2 giây để chừa chỗ cho tiếng vỗ tay.",
"""Đến dự buổi lễ, xin trân trọng giới thiệu: → ///
các đồng chí lãnh đạo **Đảng và Nhà nước**, → //
lãnh đạo Bộ Văn hóa, Thể thao và Du lịch, → //
cùng các đồng chí lãnh đạo tỉnh Quảng Trị. ↘ //
Xin quý vị một tràng pháo tay **thật lớn**! ↗"""),
("Kể lại một năm", "Gợi lại niềm tự hào", "Đọc nhanh hơn các lượt khác một chút. Lấy hơi sâu trước câu đầu. Tới “Hiền Lương, Bến Hải” thì chậm lại một chút.",
"""Quảng Trị đã đi qua năm hai nghìn không trăm hai mươi bảy → /
với thật nhiều **sắc màu** và cảm xúc, ↘ ///
từ những mùa lễ hội, những đêm nghệ thuật ↗ /
đến những hành trình khám phá. → //
Vẻ đẹp **Phong Nha – Kẻ Bàng**, → //
ký ức **Hiền Lương, Bến Hải** → //
và nụ cười của người Quảng Trị ↘ //
đã ở lại trong lòng bạn bè trong nước ↘ //
và quốc tế. ↘"""),
("Chuyển sang nghệ thuật", "Làm quảng trường lắng xuống, rồi mở ra", "Đoạn để luyện xuống giọng. Sáu cụm đầu đều hạ đuôi. “Và đêm nay” bật cao trở lại, mắt nhìn lên.",
"""Kính thưa quý vị, ↘ ///
từ **vệt nắng đầu tiên** rọi vào lòng hang ↘ //
đến những ngọn **hoa đăng** trên dòng Thạch Hãn, ↘ //
từ Thành cổ trầm mặc đến biển Nhật Lệ rì rào, ↘ ///
Quảng Trị kể chuyện mình bằng **vẻ đẹp** ↘ //
và bằng lòng biết ơn. ↘ ///
Và **đêm nay**, → //
chúng ta sẽ nghe câu chuyện ấy bằng lời ca, → //
bằng ánh sáng, → /
và bằng nhịp đập của chính **trái tim mình**. →"""),
("Giới thiệu tiết mục mở màn", "Khơi tò mò rồi nhường sân khấu", "Hai cụm đầu dài, sau đó cụm ngắn dần. Chữ cuối giữ ngang, không khép, để nhạc nối vào.",
"""Lấy cảm hứng từ dòng nước triệu năm tạc nên hang động → /
và dòng sông từng một thời **chia cắt**, → ///
hoạt cảnh “**Dòng sông ánh sáng**” → /
đưa chúng ta trở về cội nguồn của vùng đất này, → //
nơi đá, → /
nước → /
và con người cùng **cất tiếng**. →"""),
("Bốn chương nghệ thuật", "Vẽ bản đồ cho khán giả, rồi khép lại", "Chậm nhất bài. Bốn tên chương cách đều như bốn bậc thềm. Bốn cụm cuối hạ dần từng nấc, “bạn bè” là nấc thấp nhất.",
"""Đêm hội mở ra → /
qua **bốn chương** nghệ thuật: → ///
Miền **kỳ quan**, → //
Vùng **đất lửa**, ↘ //
Nhịp cầu **hòa bình**, → //
Quảng Trị **ngày mới**, ↗ //
đưa chúng ta đi dọc theo chiều dài ký ức: → ///
từ vòm hang triệu năm tuổi, ↘ //
qua những tháng năm không thể nào quên, ↘ /
để đến với hôm nay, → /
một Quảng Trị bình yên ↘ //
và luôn rộng cửa đón **bạn bè**. ↘"""),
]
D = []; md = []; tot = 0
for i, (ten, ydo, note, body) in enumerate(S, 1):
    L = []; n = 0; t = 0
    for ln in body.split("\n"):
        m = re.fullmatch(r"(.+?) ([→↘↗])(?: (/{1,3}))?", ln); assert m, ln
        txt, a, p = m.group(1), m.group(2), m.group(3) or ""
        k = len(re.findall(r"[^\W\d_]+", txt.replace("*", "")))
        s = round(k / RATE, 2); L.append(dict(t=txt, a=a, p=p, g=PAUSE[p], n=k, s=s)); n += k; t += s + PAUSE[p]
    D.append(dict(ten=ten, y=ydo, note=note, L=L, n=n, d=round(t))); tot += t
    md.append(f"## Lượt {i}. {ten} (~{round(t)} giây, {n} âm tiết)\n\nÝ đồ: {ydo}. {note}\n\n" + "\n".join(f"> {l['t']} {l['a']} {l['p']}".rstrip() + "  " for l in L))
    print(i, n, round(t, 1), max(l["n"] for l in L))
print("tổng", sum(d["n"] for d in D), round(tot))
(H / "kich-ban.md").write_text("""# Kịch bản dẫn thử: Lễ bế mạc Năm Du lịch Quốc gia – Quảng Trị 2027

Kịch bản luyện tập, mô phỏng. Nhịp lấy theo số đo của MC nam trong lễ bế mạc Gia Lai 2026, lời viết mới.

- Ngắt: `/` khoảng 0,15 giây, `//` khoảng 0,3 giây, `///` khoảng 0,5 giây.
- Cuối cụm: ↘ xuống, → giữ ngang, ↗ lên. Chữ đậm là chỗ nhấn.
- Giả định cần thay khi có thông tin chính thức: địa điểm (Quảng trường Hồ Chí Minh, Đồng Hới), tên tiết mục, tên bốn chương, nhận xét về kết quả năm 2027.
- Chủ đề theo báo chí dẫn Quyết định 3497/QĐ-BVHTTDL ngày 11/12/2026: “Quảng Trị – Rực rỡ miền kỳ quan, Linh thiêng vùng đất lửa”.
- Sửa lời trong `build.py` rồi chạy `python3 build.py` để sinh lại file này và `index.html`.

""" + "\n\n".join(md) + "\n")
tpl = (H / "mau.html").read_text()
(H / "index.html").write_text(tpl.replace("/*DATA*/", json.dumps(D, ensure_ascii=False)).replace("{{TONG}}", f"{int(tot // 60)} phút {round(tot % 60):02d} giây"))
