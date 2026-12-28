"""Trang chọn khuôn mặt gốc: chon_mat/index.html + ảnh jpg 4 ứng viên mỗi nhân vật."""
import html
import os
import subprocess

from mat_ung_vien import DAN

VN = {  # vai theo tuyến truyện 28/12 (bằng tiếng Việt cho trang chọn)
    'van': 'Nữ chính · tú nữ mới nhập cung, thầm thương Tiểu Minh', 'thaihau': 'Tĩnh Thái hậu · mẹ Hoàng thượng, mưu sâu',
    'ht': 'Bị mẹ ép lên ngôi, nhẫn nhịn, về sau tàn nhẫn', 'hh': 'Ngoài hiền hòa nhẫn nhịn, trong tàn độc',
    'vqp': 'Nhà quyền thế nhất, kiêu căng, át cả Hoàng hậu', 'tqp': 'Người thảo nguyên, cách cách kiêu căng, cha quyền thế',
    'lan': 'Bị cướp ngôi Đích phúc tấn, cả nhà bị hại, ôm hận', 'dao': 'Em gái Triệu phi (thảo nguyên), tham vọng, về sau làm Hoàng Quý phi',
    'luu': 'Bị Quách thị chèn ép, nhà bị Thái hậu diệt, trả thù', 'sat': 'Tay chân của Vương phi, về sau trở cờ vì con',
    'ma': 'Chất phác, sinh con nhưng bị Hoàng hậu giành nuôi', 'ham': 'Tú nữ mới · tỷ muội tốt của nữ chính',
    'nguyet': 'Tú nữ mới · người Thái hậu cài vào cung', 'thuy': 'Tú nữ mới · hống hách, tay sai của Dao thị',
    'vuongphunhan': 'Mẹ Vương phi · phúc hậu, đài các', 'quocsu': 'Cha Vương phi · lão thần quyền thế',
    'vuongtuong': 'Anh trai Vương phi · đại tướng lập công lớn', 'dongngac': 'Thượng thư dè dặt, tính toán',
    'luulangtrung': 'Quan nhỏ liêm chính, mệt mỏi', 'thive': 'Thị vệ trung thành, khôi ngô',
    'trieusu': 'Sứ thần Đa Cát Nhĩ Mộc, ngang tàng', 'khahan': 'Thủ lĩnh Đa Cát Nhĩ Mộc, cha Tiểu Minh',
    'thanhieutrang': 'Hoàng hậu của Tiên đế, bị giam lỏng, sau là Thái Hoàng Thái hậu', 'luudoc': 'Thái giám quyền lực, hai mặt',
    'thanvuong': 'Con Thân Hiếu Trang, mưu đoạt ngôi', 'tieuminh': 'Thái tử Đa Cát Nhĩ Mộc, người nữ chính thương',
    'aini': 'Cung nữ hầu Tô thị, về sau phản chủ, lên Tần', 'tiende': 'Vua đời trước, đa nghi',
}

CU = 'đề xuất từ đợt trước'
DE_XUAT = {  # mặt Claude đề xuất: cả bộ đã so, cặp giống nhau nhất 0,41 (dưới ngưỡng ~0,5 dễ nhầm người)
    'van': (4, 'trong trẻo, mặt mộc, ánh mắt thẳng'), 'thaihau': (3, 'uy nghiêm, khắc khổ, mắt sâu'), 'ht': (1, CU), 'ham': (3, CU), 'nguyet': (1, CU), 'vuongphunhan': (2, CU),
    'quocsu': (1, CU), 'vuongtuong': (2, CU), 'dongngac': (1, CU), 'luulangtrung': (1, CU), 'thive': (3, CU),
    'trieusu': (4, CU), 'khahan': (1, CU),
    'hh': (2, 'lạnh, cười mà mắt không cười'), 'vqp': (4, 'kiêu, khác mọi người nhất'),
    'tqp': (1, 'ánh mắt dữ, chất thảo nguyên'), 'lan': (4, 'nghiêm, oán hận ngầm'),
    'dao': (3, 'mắt sắc, quyến rũ, có toan tính'), 'luu': (1, 'cứng rắn, môi mím'), 'sat': (3, 'ranh mãnh'),
    'ma': (3, 'mặt mộc, hiền, cam chịu'), 'thuy': (1, 'mắt liếc, môi trề, kênh kiệu'),
    'thanhieutrang': (1, 'đoan trang, lạnh'), 'luudoc': (1, 'già, ranh, mặt nhẵn (mũ sẽ thay ở bước trang phục)'),
    'thanvuong': (3, 'kiêu, ít giống Hoàng thượng nhất'), 'tieuminh': (3, 'ấm áp, tự tin'),
    'aini': (4, 'ngoan bên ngoài, có toan tính'), 'tiende': (1, 'già yếu, cuối đời'),
}

os.makedirs('chon_mat/a', exist_ok=True)
khoi = []
xong = 0
for ma, ten, tuoi, gioi, khi, nets in DAN:
    o = []
    for j in range(1, 5):
        png, jpg = f'mat_goc/ung_vien/{ma}_{j}.png', f'chon_mat/a/{ma}_{j}.jpg'
        if os.path.exists(png) and ma not in os.environ.get('BO_QUA', '').split(','):
            if not os.path.exists(jpg) or os.path.getmtime(jpg) < os.path.getmtime(png):
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', png, '-q:v', '3', jpg], check=True)
            dx = DE_XUAT.get(ma, (0, ''))[0] == j
            o.append(f'<figure{" class=dx" if dx else ""}><a href="a/{ma}_{j}.jpg" target="_blank"><img src="a/{ma}_{j}.jpg" alt="{html.escape(ten)} mặt {j}" loading="lazy"></a>'
                     f'<figcaption>{j}</figcaption>{"<mark>⭐ Đề xuất</mark>" if dx else ""}</figure>')
            xong += 1
        else:
            o.append(f'<figure class="cho"><div>đang vẽ…</div><figcaption>{j}</figcaption></figure>')
    khoi.append(f'<section><h2>{html.escape(ten)} <span>{tuoi} tuổi · {html.escape(VN.get(ma, ""))}</span>'
                f'{"<em>⭐ " + str(DE_XUAT[ma][0]) + ": " + html.escape(DE_XUAT[ma][1]) + "</em>" if ma in DE_XUAT else ""}</h2>'
                f'<div class="luoi">{"".join(o)}</div></section>')

tong = len(DAN) * 4
trang = f"""<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Phượng Khuyết Ký · chọn khuôn mặt gốc</title>
<style>
:root {{ --nen:#15110f; --the:#201a17; --vang:#d9b25a; --chu:#efe6d8; --mo:#a3968a; }}
* {{ box-sizing:border-box; }}
body {{ margin:0; background:var(--nen); color:var(--chu); font:16px/1.5 system-ui, -apple-system, 'Segoe UI', sans-serif; }}
header {{ padding:28px 20px 8px; max-width:1200px; margin:auto; }}
h1 {{ margin:0 0 6px; font-size:26px; color:var(--vang); letter-spacing:.5px; }}
header p {{ margin:4px 0; color:var(--mo); }}
header b {{ color:var(--chu); }}
main {{ max-width:1200px; margin:auto; padding:0 20px 40px; }}
section {{ margin:26px 0; }}
h2 {{ font-size:20px; margin:0 0 10px; border-bottom:1px solid #3a302a; padding-bottom:6px; }}
h2 span {{ font-size:14px; font-weight:400; color:var(--mo); margin-left:8px; }}
.luoi {{ display:grid; grid-template-columns:repeat(4, 1fr); gap:12px; }}
@media (max-width:700px) {{ .luoi {{ grid-template-columns:repeat(2, 1fr); }} }}
figure {{ margin:0; position:relative; background:var(--the); border-radius:10px; overflow:hidden; aspect-ratio:4/5; }}
figure img {{ width:100%; height:100%; object-fit:cover; display:block; }}
figcaption {{ position:absolute; top:8px; left:8px; width:34px; height:34px; border-radius:50%; background:var(--vang); color:#1a1410;
  font-weight:800; font-size:18px; display:grid; place-items:center; box-shadow:0 2px 6px rgba(0,0,0,.5); }}
figure.dx {{ outline:3px solid var(--vang); outline-offset:-3px; }}
mark {{ position:absolute; bottom:8px; left:8px; background:var(--vang); color:#1a1410; font-weight:800; font-size:13px; padding:3px 8px; border-radius:6px; }}
h2 em {{ display:block; font-size:14px; font-style:normal; font-weight:600; color:var(--vang); margin-top:2px; }}
.cho div {{ height:100%; display:grid; place-items:center; color:var(--mo); }}
</style></head><body>
<header>
<h1>Phượng Khuyết Ký · Chọn khuôn mặt gốc</h1>
<p>Mỗi nhân vật có 4 khuôn mặt (đều là mặt hư cấu). <b>Hãy chọn 1 mặt cho mỗi người</b> và trả lời trong chat, ví dụ: <b>Vân 2, Hoàng thượng 3</b>.
Có thể chọn "không mặt nào", mình sẽ vẽ thêm.</p>
<p>Mặt đã chọn sẽ được làm thành tờ mặt gốc: 3 góc (chính diện, nghiêng 3/4, nghiêng hẳn) và 6 biểu cảm, sau đó mới tới tuổi, trang điểm theo hoàn cảnh và trang phục.</p>
<p>Ô viền vàng <b>⭐ Đề xuất</b> là mặt Claude gợi ý. Cả bộ đề xuất đã được máy so từng cặp: cặp giống nhau nhất chỉ 0,41 (từ khoảng 0,5 trở lên mới dễ nhầm là một người).
Chỉ cần nói "đồng ý bộ đề xuất" hoặc nêu những người muốn đổi.</p>
<p>Đã xong <b>{xong}/{tong}</b> mặt. Bấm vào ảnh để xem to.</p>
</header>
<main>{''.join(khoi)}</main>
</body></html>"""
open('chon_mat/index.html', 'w').write(trang)
print(xong, '/', tong)
