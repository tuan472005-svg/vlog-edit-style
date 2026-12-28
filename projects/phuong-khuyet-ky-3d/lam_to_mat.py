"""Trang duyệt tờ mặt gốc: to_mat_trang/index.html + ảnh jpg 9 ô mỗi nhân vật.

    python3 lam_to_mat.py van,ht,vqp
"""
import html
import json
import os
import subprocess
import sys

from mat_ung_vien import DAN

O9 = [('chinh', 'Chính diện'), ('34', 'Nghiêng 3/4'), ('nghieng', 'Nghiêng hẳn'), ('vui', 'Vui'), ('buon', 'Buồn'),
      ('khoc', 'Khóc'), ('gian', 'Giận'), ('so', 'Sợ'), ('miamai', 'Mỉa mai')]
TEN = {d[0]: d[1] for d in DAN}
GHI = {}  # ghi chú từng người, điền sau khi soát: {ma: 'chữ'}
if os.path.exists('to_mat_trang/ghi.json'):
    GHI = json.load(open('to_mat_trang/ghi.json'))

dsach = sys.argv[1].split(',')
os.makedirs('to_mat_trang/a', exist_ok=True)
khoi = []
for ma in dsach:
    d = f'mat_goc/to/{ma}'
    gi = json.load(open(f'{d}/do_giong.json')) if os.path.exists(f'{d}/do_giong.json') else {}
    cx = json.load(open(f'{d}/cam_xuc.json')) if os.path.exists(f'{d}/cam_xuc.json') else {}
    o = []
    for k, nhan in O9:
        png, jpg = f'{d}/{k}.png', f'to_mat_trang/a/{ma}_{k}.jpg'
        if os.path.exists(png):
            if not os.path.exists(jpg) or os.path.getmtime(jpg) < os.path.getmtime(png):
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', png, '-q:v', '3', jpg], check=True)
            g = gi.get(k)
            so = '' if k == 'chinh' else (f'<b class="{"tot" if (g or 0) >= 0.6 else "vua" if (g or 0) >= 0.5 else "xau"}">'
                                          f'{str(g).replace(".", ",") if g is not None else "?"}</b>')
            if cx.get(k) is not None:
                so += f'<i title="độ rõ cảm xúc do máy chấm">cảm xúc {round(cx[k] * 100)}%</i>'
            o.append(f'<figure><a href="a/{ma}_{k}.jpg" target="_blank"><img src="a/{ma}_{k}.jpg" alt="{html.escape(TEN[ma])}, {nhan}" '
                     f'loading="lazy"></a><figcaption>{nhan}{so}</figcaption></figure>')
        else:
            o.append(f'<figure class="cho"><div>đang vẽ…</div><figcaption>{nhan}</figcaption></figure>')
    ghi = f'<p class="ghi">{html.escape(GHI[ma])}</p>' if ma in GHI else ''
    khoi.append(f'<section><h2>{html.escape(TEN[ma])}</h2>{ghi}<div class="luoi">{"".join(o)}</div></section>')

trang = f"""<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Phượng Khuyết Ký · tờ mặt gốc</title>
<style>
:root {{ --nen:#15110f; --the:#201a17; --vang:#d9b25a; --chu:#efe6d8; --mo:#a3968a; }}
* {{ box-sizing:border-box; }}
body {{ margin:0; background:var(--nen); color:var(--chu); font:16px/1.5 system-ui, -apple-system, 'Segoe UI', sans-serif; }}
header, main {{ max-width:1000px; margin:auto; padding:0 20px; }}
header {{ padding-top:28px; }}
h1 {{ margin:0 0 6px; font-size:26px; color:var(--vang); }}
header p {{ margin:4px 0; color:var(--mo); }}
header b {{ color:var(--chu); }}
section {{ margin:28px 0 40px; }}
h2 {{ font-size:22px; margin:0 0 6px; border-bottom:1px solid #3a302a; padding-bottom:6px; }}
.ghi {{ margin:0 0 12px; color:var(--mo); }}
.luoi {{ display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; }}
figure {{ margin:0; position:relative; background:var(--the); border-radius:10px; overflow:hidden; aspect-ratio:4/5; }}
figure img {{ width:100%; height:100%; object-fit:cover; display:block; }}
figcaption i {{ font-style:normal; font-weight:500; color:var(--mo); margin-left:8px; font-size:13px; }}
figcaption {{ position:absolute; left:8px; bottom:8px; background:rgba(20,16,14,.82); padding:4px 10px; border-radius:8px; font-weight:700;
  display:flex; gap:8px; align-items:center; }}
figcaption b {{ font-size:13px; padding:1px 7px; border-radius:6px; color:#1a1410; }}
.tot {{ background:#7fc98a; }} .vua {{ background:var(--vang); }} .xau {{ background:#e07a6a; }}
.cho div {{ height:100%; display:grid; place-items:center; color:var(--mo); }}
</style></head><body>
<header>
<h1>Phượng Khuyết Ký · Tờ mặt gốc</h1>
<p>Mỗi nhân vật 9 ô: 3 góc (chính diện, nghiêng 3/4, nghiêng hẳn) và 6 biểu cảm. Ô chính diện là mặt bạn đã chọn.</p>
<p>Số trên mỗi ô là <b>độ giống</b> với mặt đã chọn do máy nhận diện khuôn mặt chấm: từ khoảng <b>0,5</b> trở lên là cùng một người
(xanh ≥ 0,6, vàng 0,5–0,6). Biểu cảm càng mạnh thì số càng thấp vì nét mặt thay đổi nhiều.</p>
<p>Tóc, trâm, áo ở bước này chưa chuẩn; chỉ cần duyệt <b>khuôn mặt có giữ đúng người</b> và <b>biểu cảm có đủ rõ</b> không. Bấm ảnh để xem to.</p>
</header>
<main>{''.join(khoi)}</main>
</body></html>"""
open('to_mat_trang/index.html', 'w').write(trang)
print('ok', len(dsach))
