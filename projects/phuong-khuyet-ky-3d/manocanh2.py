"""Hình nộm kiểu phim Chân Hoàn / Như Ý (khung 3/4 người, 576x864) để làm ảnh gốc img2img.

Có: bản đầu ngang (canh / ban / phuong / trieu / tron), khăn cổ trắng, viền nhiều tầng,
cổ tay móng ngựa, hoa thêu, bụng bầu, triều phục (phi lĩnh + triều châu), nền nội thất cung.
"""
import os
import subprocess

import numpy as np
from PIL import Image, ImageFilter

DA = '#ecc9ae'


def sang(c, k=.35):
    r, g, b = (int(c[i:i + 2], 16) for i in (1, 3, 5))
    return '#%02x%02x%02x' % tuple(int(v + (255 - v) * k) for v in (r, g, b))


def toi(h, k=0.78):
    h = h.lstrip('#')
    return '#' + ''.join(f'{int(int(h[i:i+2], 16) * k):02x}' for i in (0, 2, 4))
W, H = 576, 864


def nen(k):
    if k == 'lanh':  # lãnh cung: tường xám, cửa sổ giấy rách, ánh lạnh
        return (f'<rect width="{W}" height="{H}" fill="#3b3f44"/>'
                f'<rect x="360" y="90" width="170" height="250" fill="#a9b4bd" stroke="#24282c" stroke-width="12"/>'
                f'<path d="M360 215 L530 215 M445 90 L445 340" stroke="#24282c" stroke-width="8"/>'
                f'<rect x="0" y="{H-90}" width="{W}" height="90" fill="#2a2c2e"/>')
    if k == 'vuon':  # ngự hoa viên: tường đỏ ngói vàng, cây mai
        return (f'<rect width="{W}" height="{H}" fill="#cfd8de"/><rect x="0" y="120" width="{W}" height="330" fill="#9a2a22"/>'
                f'<rect x="0" y="100" width="{W}" height="30" fill="#d9a62a"/><rect x="0" y="450" width="{W}" height="{H-450}" fill="#8a9a7a"/>'
                f'<path d="M40 450 Q70 300 30 180 M500 450 Q470 280 540 160" stroke="#3a2a20" stroke-width="10" fill="none"/>'
                + ''.join(f'<circle cx="{x}" cy="{y}" r="9" fill="#f2a0b4"/>' for x, y in ((40, 220), (60, 300), (30, 360), (520, 200), (490, 300), (530, 380))))
    if k == 'tuyet':  # sân tuyết, tường đỏ
        return (f'<rect width="{W}" height="{H}" fill="#e8edf2"/><rect x="0" y="140" width="{W}" height="300" fill="#8a2420"/>'
                f'<rect x="0" y="120" width="{W}" height="26" fill="#f4f6f8"/><rect x="0" y="440" width="{W}" height="{H-440}" fill="#f4f6f8"/>')
    if k == 'dem':  # phòng ban đêm, ánh nến
        return (f'<rect width="{W}" height="{H}" fill="#140d0b"/><circle cx="90" cy="420" r="70" fill="#f0a640" opacity=".55"/>'
                f'<rect x="80" y="430" width="20" height="90" fill="#efe6d0"/><rect x="380" y="80" width="160" height="300" fill="#2a2a3a" stroke="#3a2418" stroke-width="10"/>')
    if k == 'doanh':  # quân doanh: lều, cờ
        return (f'<rect width="{W}" height="{H}" fill="#b9b2a2"/><path d="M0 520 L140 300 L280 520 Z" fill="#8a7a5a"/>'
                f'<path d="M330 520 L450 320 L576 520 Z" fill="#7a6a4a"/><path d="M500 120 L500 420" stroke="#3a2a1a" stroke-width="8"/>'
                f'<path d="M500 120 L570 150 L500 180 Z" fill="#b01e1e"/><rect x="0" y="520" width="{W}" height="{H-520}" fill="#8a7a62"/>')
    if k == 'thao':  # thảo nguyên: núi, lều tròn
        return (f'<rect width="{W}" height="{H}" fill="#cfd9df"/><path d="M0 380 Q150 250 300 360 Q440 260 576 340 L576 520 L0 520 Z" fill="#7a8a6a"/>'
                f'<path d="M40 520 Q90 440 150 520 Z" fill="#e8e0cc"/><rect x="0" y="520" width="{W}" height="{H-520}" fill="#8f9a5a"/>')
    if k == 'dien':  # chính điện lễ: cột đỏ, bình phong vàng
        return (f'<rect width="{W}" height="{H}" fill="#5a1512"/><rect x="90" y="40" width="396" height="520" fill="#c9a03a"/>'
                f'<rect x="0" y="0" width="70" height="{H}" fill="#8a1d18"/><rect x="{W-70}" y="0" width="70" height="{H}" fill="#8a1d18"/>')
    # nội thất cung kiểu Như Ý: gỗ tối, song cửa ô sáng, đèn lồng tua xanh, rèm lụa
    s = [f'<rect width="{W}" height="{H}" fill="#2b1a14"/>']
    if k == 'binhphong':  # bình phong lụa sáng sau lưng: làm nổi bản đen, mũ và vai áo
        s.append(f'<rect x="96" y="30" width="384" height="600" fill="#eadfc8" stroke="#5a3220" stroke-width="12"/>')
        s.append(f'<path d="M0 0 Q70 160 30 {H} L0 {H} Z" fill="#c45a78" opacity=".55"/>'
                 f'<path d="M{W} 0 Q{W-70} 160 {W-30} {H} L{W} {H} Z" fill="#c45a78" opacity=".55"/>')
        return ''.join(s)
    for x0 in (20, 400):
        s.append(f'<rect x="{x0}" y="60" width="156" height="300" fill="#e9dcc0" stroke="#3a2418" stroke-width="10"/>')
        for i in range(1, 4):
            s.append(f'<path d="M{x0} {60+75*i} L{x0+156} {60+75*i}" stroke="#3a2418" stroke-width="6"/>')
        s.append(f'<path d="M{x0+78} 60 L{x0+78} 360" stroke="#3a2418" stroke-width="6"/>')
    for x in (60, 516):
        s.append(f'<rect x="{x-22}" y="380" width="44" height="60" rx="10" fill="#f2c25a" opacity=".85"/>'
                 f'<path d="M{x-14} 440 L{x-14} 500 M{x} 440 L{x} 510 M{x+14} 440 L{x+14} 500" stroke="#3f9a9a" stroke-width="5"/>')
    s.append(f'<path d="M0 0 Q90 160 40 {H} L0 {H} Z" fill="#c45a78" opacity=".55"/>'
             f'<path d="M{W} 0 Q{W-90} 160 {W-40} {H} L{W} {H} Z" fill="#c45a78" opacity=".55"/>')
    return ''.join(s)


def dau(kieu, toc, hoa, thuy='#2a7fc4', vang='#d8a93a'):
    """Kiểu tóc / mũ. Toạ độ đầu: tâm mặt (288, 300)."""
    g = []
    # tóc chải ngược, rẽ giữa
    g.append(f'<path d="M228 296 Q226 214 288 208 Q350 214 348 296 Q340 246 288 240 Q236 246 228 296 Z" fill="{toc}"/>')
    if kieu == 'tron':  # thất sủng: búi trơn thấp, không trang sức
        g.append(f'<ellipse cx="288" cy="214" rx="62" ry="30" fill="{toc}"/>')
        return ''.join(g)
    if kieu == 'tronhoa':  # tiểu lưỡng bả đầu: tóc thật chải thành hai cánh dẹt nhỏ, thấp trên đỉnh, cài 2 hoa nhỏ (tiểu thư ở nhà, cung nữ)
        g.append(f'<path d="M198 212 Q200 192 226 194 L350 194 Q376 192 378 212 Q334 220 288 218 Q242 220 198 212 Z" fill="{toc}"/>')
        g.append(f'<path d="M232 260 Q228 222 256 214 L320 214 Q348 222 344 260 Q334 240 288 238 Q242 240 232 260 Z" fill="{toc}"/>')
        for y in (200, 207):  # sợi tóc bóng: cho thấy cánh làm bằng tóc, không phải bản sa tanh
            g.append(f'<path d="M214 {y} Q288 {y - 4} 362 {y}" stroke="{sang(toc, .25)}" stroke-width="2" fill="none"/>')
        for i, x in enumerate((222, 354)):
            g.append(f'<circle cx="{x}" cy="204" r="10" fill="{hoa[i % len(hoa)]}"/>')
        return ''.join(g)
    if kieu == 'canh':  # lưỡng bả đầu: hai cánh tóc ngang
        g.append(f'<path d="M136 200 Q146 138 288 150 Q430 138 440 200 Q424 232 288 222 Q152 232 136 200 Z" fill="{toc}"/>')
        for i, x in enumerate((206, 250, 326, 370)):
            g.append(f'<circle cx="{x}" cy="{188 - (i in (1, 2)) * 8}" r="15" fill="{hoa[i % len(hoa)]}"/>')
        return ''.join(g)
    if kieu.startswith('canhden'):  # bản đen cánh rộng kiểu Như Ý/Chân Hoàn: bè ngang, thấp, hai đầu vểnh
        # canhden:<so_hoa>:<tua>  tua 0 = không, 1 = tua một bên (phúc tấn/phi), 2 = phượng vàng giữa + tua hai bên (quý phi trở lên)
        _, so, tua = (kieu.split(':') + ['5', '1'])[:3]
        so, tua = int(so), int(tua)
        g.append('<path d="M138 160 Q140 150 158 152 L418 152 Q436 150 438 160 L426 204 Q288 198 150 204 Z" fill="#141016"/>')
        g.append(f'<path d="M154 197 Q288 191 422 197" stroke="{vang}" stroke-width="4" fill="none"/>')  # dải chỉ vàng mép dưới: cho thấy là bản dẹt
        g.append(f'<path d="M226 272 Q220 214 252 202 L324 202 Q356 214 350 272 Q340 238 288 234 Q236 238 226 272 Z" fill="{toc}"/>')  # khối tóc chải ngược nối liền bản
        xs = [288, 236, 340, 192, 384, 262, 314][:so]
        for i, x in enumerate(xs):
            g.append(f'<circle cx="{x}" cy="{172 + (i % 2) * 8}" r="{17 if i == 0 else 12}" fill="{hoa[i % len(hoa)]}"/>')
        if so >= 3:
            for x in (214, 362):
                g.append(f'<path d="M{x-14} 172 L{x} 160 L{x+14} 172 L{x} 184 Z" fill="{thuy}"/>')
        if tua >= 2:  # phượng vàng dang cánh giữa bản
            g.append(f'<path d="M288 150 Q262 132 244 150 Q266 152 276 166 L288 190 L300 166 Q310 152 332 150 Q314 132 288 150 Z" fill="{vang}"/>')
        for x in ((402,) if tua == 1 else (174, 402) if tua >= 2 else ()):
            g.append(f'<path d="M{x} 200 L{x} 330" stroke="{vang}" stroke-width="5"/><circle cx="{x}" cy="334" r="7" fill="#f4efe6"/>')
        return ''.join(g)
    if kieu == 'mongco':  # quý nữ thảo nguyên: mũ lông đen, khung tóc bọc bạc, chuỗi san hô–ngọc lam rủ hai bên, hai bím
        g.append('<path d="M214 236 Q206 160 288 150 Q370 160 362 236 Z" fill="#1c1614"/>')
        g.append('<rect x="214" y="226" width="148" height="20" fill="#c8ccd2"/>')
        for x in (238, 288, 338):
            g.append(f'<circle cx="{x}" cy="236" r="9" fill="#c0392b"/>')
        for x in (206, 222, 354, 370):
            for k in range(9):
                g.append(f'<circle cx="{x}" cy="{256 + k * 16}" r="6" fill="{"#c0392b" if k % 2 else "#2fa6a0"}"/>')
        for x in (226, 350):
            g.append(f'<path d="M{x} 300 Q{x + (1 if x < 288 else -1) * 6} 420 {x} 520" stroke="#141012" stroke-width="16" fill="none"/>')
        return ''.join(g)
    if kieu == 'ban':  # đại lạp sí: bản satin đen hình thang, hoa và điểm thuý, tua hai bên
        g.append(f'<path d="M150 112 L426 112 L404 222 L172 222 Z" fill="#141016"/>')
        g.append(f'<rect x="168" y="214" width="240" height="12" fill="{vang}"/>')
        for i, x in enumerate((196, 240, 288, 336, 380)):
            g.append(f'<circle cx="{x}" cy="{160 + (i % 2) * 18}" r="{20 if i == 2 else 14}" fill="{hoa[i % len(hoa)]}"/>')
        for x in (216, 360):
            g.append(f'<path d="M{x-16} 140 L{x} 128 L{x+16} 140 L{x} 152 Z" fill="{thuy}"/>')
        for x in (160, 416):
            g.append(f'<path d="M{x} 200 L{x} 320" stroke="{vang}" stroke-width="5"/><circle cx="{x}" cy="324" r="8" fill="#f4efe6"/>')
        return ''.join(g)
    if kieu == 'phuong':  # điền tử / mũ phượng điểm thuý kiểu Hoàn Châu
        g.append(f'<path d="M150 214 Q150 110 288 92 Q426 110 426 214 Z" fill="{thuy}"/>')
        for i in range(9):
            x = 170 + i * 29
            g.append(f'<circle cx="{x}" cy="{150 + abs(4 - i) * 10}" r="11" fill="{vang if i % 2 else "#f4efe6"}"/>')
        g.append(f'<path d="M248 120 Q288 70 328 120 Q288 150 248 120 Z" fill="{vang}"/>')
        for x in (156, 186, 390, 420):
            g.append(f'<path d="M{x} 210 L{x} 300" stroke="#f4efe6" stroke-width="5"/><circle cx="{x}" cy="304" r="7" fill="#e04a4a"/>')
        return ''.join(g)
    if kieu == 'trieu':  # triều quan: mũ lông đỏ tròn, phượng vàng chồng lên đỉnh
        g.append(f'<path d="M190 236 Q180 150 288 140 Q396 150 386 236 Z" fill="#b01e1e"/>')
        g.append(f'<rect x="196" y="226" width="184" height="16" fill="{vang}"/>')
        g.append(f'<path d="M270 140 L276 70 L300 70 L306 140 Z" fill="{vang}"/><circle cx="288" cy="62" r="12" fill="#f4efe6"/>')
        for x in (226, 350):
            g.append(f'<path d="M{x-18} 170 Q{x} 140 {x+18} 170 Q{x} 186 {x-18} 170 Z" fill="{vang}"/>')
        return ''.join(g)
    return ''.join(g)


def nguoi(ao, vien, vang='#d8a93a', hoa=('#ffffff',), dau_kieu='canh', toc='#141012', thuy='#2a7fc4',
          huy=False, bung=False, trieuphuc=False, thatsung=False, tay='chap', long=False, gia=False, gile=None, khan=True):
    g = []
    # thân áo thẳng (bụng bầu thì phình)
    if bung and tay == 'om':  # bụng bầu nhô nghiêng 3/4 sang phải, đổ bóng khối cầu cho máy thấy rõ khối bụng
        g.append(f'<path d="M164 420 Q288 392 412 420 L438 {H} L138 {H} Z" fill="{ao}"/>')
        sang = '#' + ''.join(f'{min(255, int(int(ao[i:i+2], 16) * .6 + 255 * .4)):02x}' for i in (1, 3, 5))
        g.append(f'<defs><radialGradient id="gb" cx="40%" cy="36%" r="68%"><stop offset="0" stop-color="{sang}"/>'
                 f'<stop offset=".5" stop-color="{ao}"/><stop offset="1" stop-color="{toi(ao, .5)}"/></radialGradient></defs>')
        g.append('<path d="M206 500 Q180 640 226 790 Q330 850 430 796 Q506 700 478 596 Q446 510 372 494 Z" fill="url(#gb)"/>')
    elif bung:
        g.append(f'<path d="M164 420 Q288 392 412 420 L438 {H} L138 {H} Z" fill="{ao}"/>')
        g.append(f'<ellipse cx="300" cy="680" rx="150" ry="140" fill="{toi(ao, .82)}"/>')
        g.append(f'<ellipse cx="290" cy="664" rx="128" ry="120" fill="{ao}"/>')
        g.append('<ellipse cx="258" cy="630" rx="60" ry="50" fill="#ffffff" opacity=".22"/>')
    else:
        g.append(f'<path d="M164 420 Q288 392 412 420 L438 {H} L138 {H} Z" fill="{ao}"/>')
    # hoa thêu rải trên áo
    if not thatsung:
        rng = np.random.default_rng(7)
        for _ in range(14):
            x, y = rng.uniform(180, 400), rng.uniform(470, 840)
            g.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rng.uniform(9, 16):.0f}" fill="{hoa[_ % len(hoa)]}" opacity=".9"/>')
    # viền to nhiều tầng: cổ tròn -> vạt cong sang nách phải -> dọc xuống
    for w, c in ((52, vien), (30, vang), (14, vien)) if not thatsung else ((22, vien),):
        g.append(f'<path d="M248 412 Q288 432 328 412 M300 426 Q262 470 196 482 L182 {H}" stroke="{c}" stroke-width="{w}" fill="none"/>')
    if not thatsung:  # hạt thêu nhiều màu chạy dọc nẹp
        for y in range(500, H, 26):
            g.append(f'<circle cx="{190 - (y - 500) * 0.03:.0f}" cy="{y}" r="5" fill="{hoa[(y // 26) % len(hoa)]}"/>')
    if gile:  # áo gile không tay: cùng tông áo, chỉ hiện nẹp thêu quanh nách và vạt trước (không vẽ đường gấu để máy khỏi hiểu thành khung)
        g.append(f'<path d="M184 424 Q288 404 392 424 L398 700 Q288 716 178 700 Z" fill="{gile}"/>')
        g.append(f'<path d="M300 426 Q262 470 200 482 L196 700" stroke="{vien}" stroke-width="12" fill="none"/>')
        g.append(f'<path d="M184 424 L178 700 M392 424 L398 700" stroke="{vien}" stroke-width="10" fill="none"/>')
    # tay áo + bàn tay theo tư thế: 'chap' chắp trước bụng, 'xuoi' buông hai bên, 'bung' đặt lên bụng bầu
    # đầu tay áo là đường vai xuôi liền thân: đỉnh nhọn ở vai làm máy vẽ thành cánh/giáp vai,
    # điểm điều khiển cao hơn vai (y 402) làm máy vẽ thành tay bồng -> giữ điểm điều khiển thấp ngang vai (y 420)
    for sx in (1, -1):
        if tay == 'om':  # tay phải đặt cạnh bụng, tay trái đỡ dưới bụng
            if sx == 1:
                g.append(f'<path d="M400 420 L452 470 L494 612 L454 644 L430 602 L404 480 Z" fill="{toi(ao, .92)}" stroke="{toi(ao, .68)}" stroke-width="4"/>')
                g.append('<path d="M494 612 L454 644 L462 660 L502 628 Z" fill="#f6f2ea"/>')
            else:
                g.append(f'<path d="M176 420 L124 470 L146 724 L246 804 L268 772 L188 690 L192 480 Z" fill="{toi(ao, .92)}" stroke="{toi(ao, .68)}" stroke-width="4"/>')
                g.append('<path d="M246 804 L268 772 L284 784 L262 816 Z" fill="#f6f2ea"/>')
            continue
        if tay == 'xuoi':
            g.append(f'<path d="M{288+sx*86} 414 Q{288+sx*136} 420 {288+sx*160} 470 L{288+sx*170} 700 L{288+sx*120} 706 L{288+sx*104} 480 Z" '
                     f'fill="{toi(ao, .92)}" stroke="{toi(ao, .68)}" stroke-width="4"/>')
            g.append(f'<path d="M{288+sx*170} 696 L{288+sx*120} 702 L{288+sx*122} 720 L{288+sx*172} 714 Z" fill="#f6f2ea"/>')
            g.append(f'<ellipse cx="{288+sx*146}" cy="738" rx="18" ry="28" fill="{DA}" stroke="#b88a70" stroke-width="3"/>')
        elif tay == 'bung':
            g.append(f'<path d="M{288+sx*86} 414 Q{288+sx*138} 420 {288+sx*162} 470 L{288+sx*156} 560 L{288+sx*80} 600 L{288+sx*70} 566 L{288+sx*112} 530 L{288+sx*100} 470 Z" '
                     f'fill="{toi(ao, .92)}" stroke="{toi(ao, .68)}" stroke-width="4"/>')
            g.append(f'<path d="M{288+sx*82} 596 L{288+sx*70} 564 L{288+sx*56} 586 L{288+sx*66} 612 Z" fill="#f6f2ea"/>')
        else:
            g.append(f'<path d="M{288+sx*86} 414 Q{288+sx*138} 420 {288+sx*162} 470 L{288+sx*150} 600 L{288+sx*60} 650 L{288+sx*44} 610 L{288+sx*104} 560 L{288+sx*96} 470 Z" '
                     f'fill="{toi(ao, .92)}" stroke="{toi(ao, .68)}" stroke-width="4"/>')
            if not thatsung:  # viền cổ tay ngắn, không chạm nhau giữa bụng (tránh máy vẽ thành đai)
                g.append(f'<path d="M{288+sx*150} 590 L{288+sx*104} 616" stroke="{vien}" stroke-width="16"/>')
            g.append(f'<path d="M{288+sx*62} 644 L{288+sx*40} 606 L{288+sx*24} 640 L{288+sx*46} 668 Z" fill="#f6f2ea"/>')
    if tay == 'om':
        g.append(f'<ellipse cx="470" cy="668" rx="22" ry="32" fill="{DA}" stroke="#b88a70" stroke-width="3" transform="rotate(-25 470 668)"/>'
                 f'<ellipse cx="314" cy="814" rx="40" ry="18" fill="{DA}" stroke="#b88a70" stroke-width="3" transform="rotate(-8 314 814)"/>')
    elif tay == 'bung':  # hai bàn tay xoè đặt trên đỉnh bụng
        g.append(f'<ellipse cx="236" cy="616" rx="30" ry="20" fill="{DA}" stroke="#b88a70" stroke-width="3" transform="rotate(20 236 616)"/>'
                 f'<ellipse cx="344" cy="616" rx="30" ry="20" fill="{DA}" stroke="#b88a70" stroke-width="3" transform="rotate(-20 344 616)"/>')
    elif tay == 'chap':
        g.append(f'<ellipse cx="276" cy="646" rx="34" ry="22" fill="{DA}" stroke="#b88a70" stroke-width="3"/>'
                 f'<ellipse cx="302" cy="652" rx="34" ry="22" fill="{DA}" stroke="#b88a70" stroke-width="3"/>')
    # triều phục: phi lĩnh nhọn trên vai + ba chuỗi triều châu
    if trieuphuc:
        g.append(f'<path d="M150 430 Q288 520 426 430 L404 410 Q288 470 172 410 Z" fill="{vien}"/>')
        g.append(f'<path d="M150 430 Q288 520 426 430" stroke="{vang}" stroke-width="8" fill="none"/>')
        for dx, c in ((0, '#c9873a'), (-40, '#b8423a'), (40, '#b8423a')):
            g.append(f'<path d="M{248+dx} 420 Q{288+dx*1.6} {660 if dx == 0 else 600} {328+dx} 420" stroke="{c}" stroke-width="6" fill="none"/>')
    if long:  # áo choàng cổ lông trắng mùa đông
        g.append(f'<path d="M150 440 Q288 380 426 440 L450 {H} L126 {H} Z" fill="{toi(ao, .9)}" opacity=".95"/>')
        g.append('<path d="M196 372 Q288 440 380 372 L400 470 Q288 520 176 470 Z" fill="#f4f2ee"/>')
    # cổ + khăn cổ trắng (lĩnh cân) quấn cổ, một dải dài buông giữa ngực (thảo nguyên: cổ đứng cao, không khăn)
    g.append(f'<rect x="268" y="356" width="40" height="60" fill="{DA}"/>')
    if khan:
        g.append('<path d="M246 386 Q288 410 330 386 L334 418 Q288 442 242 418 Z" fill="#fbfaf6"/>')
        g.append(f'<path d="M278 408 L272 {520 if tay == "om" else 600} L304 {520 if tay == "om" else 600} L300 408 Z" fill="#fbfaf6"/>')
    else:
        g.append(f'<path d="M250 376 Q288 392 326 376 L330 420 Q288 436 246 420 Z" fill="{vien}"/>')
    if huy:
        for y in (480, 560, 640):
            g.append(f'<circle cx="288" cy="{y}" r="15" fill="{vang}"/>')
    # mặt
    g.append(f'<ellipse cx="288" cy="300" rx="54" ry="68" fill="{DA}"/>')
    g.append('<ellipse cx="268" cy="296" rx="9" ry="4" fill="#2a1a1a"/><ellipse cx="308" cy="296" rx="9" ry="4" fill="#2a1a1a"/>')
    g.append(f'<ellipse cx="288" cy="338" rx="10" ry="4" fill="{"#a8706a" if thatsung else "#c0303a"}"/>')
    # khuyên tai ba hạt
    for x in (234, 342):
        g.append(f'<path d="M{x} 310 L{x} 352" stroke="{vang}" stroke-width="3"/><circle cx="{x}" cy="356" r="6" fill="#f4efe6"/>')
    if gia:
        toc = '#2a2624'
    g.append(dau(dau_kieu, toc, hoa, thuy, vang))
    return ''.join(g)


def nam(ao, vien, vang='#d8a93a', mu='he', bo=None, chau=False, philinh=False, rong=False, giap=None,
        long=None, rau=False, gia=False, thatthe=False, kiem=False, dai=False, rong1=False):
    """Nam nhà Thanh: áo thẳng, cổ tay móng ngựa, bổ tử, triều châu, mũ theo mùa / chức, giáp, áo lông."""
    g = [f'<path d="M150 424 Q288 396 426 424 L446 {H} L130 {H} Z" fill="{ao}"/>']
    if rong:  # rồng tròn thêu
        for x, y in ((288, 560), (210, 700), (366, 700), (288, 800)):
            g.append(f'<circle cx="{x}" cy="{y}" r="34" fill="{vang}" opacity=".9"/>'
                     f'<path d="M{x-18} {y} Q{x-8} {y-20} {x+6} {y-10} Q{x+20} {y} {x+8} {y+14} Q{x-4} {y+22} {x-10} {y+8}" stroke="{toi(vang, .6)}" stroke-width="5" fill="none"/>')
    if rong1:  # một bổ tử rồng tròn lớn trước ngực (hoàng tử, thân vương)
        g.append(f'<circle cx="288" cy="520" r="62" fill="{vang}" opacity=".9"/><circle cx="288" cy="520" r="44" fill="{vien}"/>'
                 f'<path d="M256 520 Q272 492 296 506 Q318 520 300 540 Q282 552 270 536" stroke="{vang}" stroke-width="8" fill="none"/>')
    if giap:  # giáp đinh tán
        g.append(f'<path d="M156 430 Q288 404 420 430 L432 760 L144 760 Z" fill="{giap}"/>')
        for y in range(460, 760, 34):
            for x in range(170, 410, 34):
                g.append(f'<circle cx="{x}" cy="{y}" r="5" fill="#d8c070"/>')
        g.append(f'<path d="M140 430 Q120 470 140 520 L200 500 L196 440 Z" fill="{toi(giap, .8)}"/><path d="M436 430 Q456 470 436 520 L376 500 L380 440 Z" fill="{toi(giap, .8)}"/>')
    if not thatthe and not giap:
        g.append(f'<path d="M248 414 Q288 434 328 414 M300 428 Q262 470 196 484 L184 {H}" stroke="{vien}" stroke-width="22" fill="none"/>')
    if bo:  # bổ tử vuông
        g.append(f'<rect x="224" y="492" width="128" height="128" fill="#c9b27a" stroke="{vang}" stroke-width="7"/>'
                 f'<path d="M248 590 Q266 560 300 556 Q318 540 314 520 Q326 532 320 552 Q336 566 330 590" fill="{bo}"/>'
                 f'<path d="M300 556 L318 600 M306 556 L326 598" stroke="#2a2420" stroke-width="3"/>'
                 '<path d="M236 512 Q248 504 260 512 M318 610 Q330 602 342 610" stroke="#7a9ab0" stroke-width="4" fill="none"/>')
    if long:  # áo khoác lông
        g.append(f'<path d="M140 430 L190 430 L200 {H} L130 {H} Z M436 430 L386 430 L376 {H} L446 {H} Z" fill="{long}"/>')
    for sx in (1, -1):
        g.append(f'<path d="M{288+sx*122} 424 L{288+sx*168} 476 L{288+sx*156} 610 L{288+sx*62} 660 L{288+sx*46} 620 L{288+sx*108} 570 L{288+sx*100} 476 Z" '
                 f'fill="{toi(ao)}" stroke="{sang(ao, .2)}" stroke-width="5"/>')
        g.append(f'<path d="M{288+sx*64} 652 L{288+sx*42} 614 L{288+sx*26} 648 L{288+sx*48} 676 Z" fill="{vien}"/>')
    g.append(f'<ellipse cx="276" cy="654" rx="36" ry="24" fill="{DA}" stroke="#a87a60" stroke-width="3"/><ellipse cx="302" cy="660" rx="36" ry="24" fill="{DA}" stroke="#a87a60" stroke-width="3"/>')
    if dai:  # đai lưng sẫm, túi thêu và ngọc bội treo hai bên hông
        g.append('<rect x="150" y="676" width="276" height="14" fill="#1e1a18"/>')
        for x, c in ((178, '#7a3a8a'), (398, '#2a6a4a')):
            g.append(f'<path d="M{x} 690 L{x} 730" stroke="{vang}" stroke-width="3"/><ellipse cx="{x}" cy="746" rx="15" ry="19" fill="{c}"/>'
                     f'<path d="M{x} 765 L{x} 820" stroke="#c43a3a" stroke-width="4"/>')
    if kiem:
        g.append('<path d="M120 520 L170 860" stroke="#3a2a1a" stroke-width="12"/><rect x="104" y="500" width="40" height="14" fill="#c9a24a"/>')
    if philinh:
        g.append(f'<path d="M144 432 Q288 530 432 432 L410 410 Q288 476 166 410 Z" fill="{vien}"/><path d="M144 432 Q288 530 432 432" stroke="{vang}" stroke-width="8" fill="none"/>')
    if chau:
        g.append('<path d="M246 420 Q288 680 330 420" stroke="#8a3a2a" stroke-width="7" fill="none"/>')
    # cổ áo tròn + mặt
    g.append(f'<rect x="266" y="356" width="44" height="62" fill="{DA}"/><path d="M250 400 Q288 420 326 400 L328 420 Q288 440 248 420 Z" fill="{vien}"/>')
    g.append(f'<ellipse cx="288" cy="300" rx="56" ry="70" fill="{DA}" stroke="#a8785a" stroke-width="4"/>')  # viền mặt: để bản nét có dáng đầu dưới vành mũ
    g.append('<ellipse cx="266" cy="296" rx="9" ry="4" fill="#2a1a1a"/><ellipse cx="310" cy="296" rx="9" ry="4" fill="#2a1a1a"/><rect x="274" y="338" width="28" height="5" fill="#9a5a50"/>')
    if rau:
        g.append(f'<path d="M258 330 Q288 350 318 330 M270 352 Q288 400 306 352" stroke="{"#d8d4cc" if gia else "#1a1412"}" stroke-width="7" fill="none"/>')
    # mũ
    if mu == 'he':  # mũ hè (lương mạo): nón tre rộng, dẹt, phủ tua đỏ toả từ hạt chóp xuống, mép vành trắng ngà
        g.append('<path d="M190 262 Q288 168 386 262 Q288 250 190 262 Z" fill="#d8c49a" stroke="#6a4a2a" stroke-width="4"/>')
        g.append('<path d="M206 256 Q288 176 370 256 Q288 246 206 256 Z" fill="#c22a22"/>')
        for i in range(-7, 8):
            g.append(f'<path d="M288 186 Q{288 + i * 9} 214 {288 + i * 12} {254 - abs(i)}" stroke="#8a1a16" stroke-width="2.5" fill="none"/>')
        g.append(f'<circle cx="288" cy="182" r="11" fill="{vang}"/>')
    elif mu == 'dong':  # mũ đông (noãn mạo): chóp đỏ trơn (không vẽ gân để máy khỏi hiểu thành chóp kim loại), vành lông đen dày mép xù
        g.append('<path d="M226 240 Q230 190 288 184 Q346 190 350 240 Z" fill="#c22a22"/>')
        tren = [(x, 236 - 14 * (1 - ((x - 288) / 80) ** 2) - (3 if (x // 6) % 2 else 0)) for x in range(208, 369, 6)]
        duoi = [(x, 274 - 10 * (1 - ((x - 288) / 80) ** 2) + (3 if (x // 6) % 2 else 0)) for x in range(368, 207, -6)]
        g.append('<path d="M' + ' L'.join(f'{x} {y:.0f}' for x, y in tren + duoi) + ' Z" fill="#1a1614"/>')
        g.append(f'<circle cx="288" cy="180" r="10" fill="{vang}"/>')
    elif mu == 'trieu':  # mũ triều hoàng đế: tua đỏ, đỉnh vàng cao nhiều tầng
        g.append(f'<path d="M214 250 Q288 166 362 250 Z" fill="#c22a22"/><rect x="210" y="238" width="156" height="22" rx="10" fill="#2a1e14"/>'
                 f'<path d="M280 120 L296 120 L300 190 L276 190 Z" fill="{vang}"/><circle cx="288" cy="140" r="10" fill="#f4efe6"/><circle cx="288" cy="166" r="10" fill="#f4efe6"/><circle cx="288" cy="110" r="12" fill="{vang}"/>')
    elif mu == 'chop':  # mũ quả dưa ở nhà
        g.append(f'<path d="M234 250 Q236 206 288 202 Q340 206 342 250 Z" fill="#1a1614"/><circle cx="288" cy="200" r="8" fill="#c22a22"/>')
    elif mu == 'long':  # mũ lông kiểu thảo nguyên
        g.append('<path d="M214 262 Q206 200 288 180 Q370 200 362 262 Z" fill="#7a5a3a"/><path d="M262 180 L288 120 L314 180 Z" fill="#a83a2a"/><rect x="206" y="246" width="164" height="34" rx="16" fill="#cdb48a"/>')
    elif mu == 'giap':  # mũ trụ, chóp nhọn, tua đỏ
        g.append(f'<path d="M218 262 Q222 186 288 178 Q354 186 358 262 Z" fill="#8a8f96"/><path d="M284 100 L292 100 L294 182 L282 182 Z" fill="{vang}"/><path d="M288 104 Q260 120 270 150" stroke="#c22a22" stroke-width="12" fill="none"/>')
    elif mu == 'khong':  # đầu trần: cạo nửa trước (da đầu bóng), tóc chỉ còn phía sau đỉnh, tết bím sau gáy
        g.append(f'<path d="M232 292 Q228 206 288 198 Q348 206 344 292 Z" fill="{DA}"/>')
        g.append('<ellipse cx="270" cy="222" rx="26" ry="12" fill="#ffffff" opacity=".25"/>')
        g.append('<path d="M340 300 Q352 360 336 420 Q326 520 340 620" stroke="#1a1412" stroke-width="16" fill="none"/>')
        for y in range(330, 610, 22):
            g.append(f'<path d="M{334 + (y % 3)} {y} l12 10" stroke="#3a3230" stroke-width="3"/>')
    return ''.join(g)


def ve(ma, spec, thu='khung2'):
    os.makedirs(thu, exist_ok=True)
    spec = dict(spec)
    k = spec.pop('nen', 'phong')
    fn = nam if spec.pop('gioi', 'nu') == 'nam' else nguoi
    tl = spec.pop('tile', 1)  # trẻ con: tỉ lệ < 1, mặt dời xuống (288, H*(1-tl) + 300*tl)
    than = fn(**spec)
    if tl != 1:
        than = f'<g transform="translate({288 * (1 - tl):.1f} {H * (1 - tl):.1f}) scale({tl})">{than}</g>'
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}">{nen(k)}{than}</svg>'
    open(f'{thu}/{ma}.svg', 'w').write(svg)
    subprocess.run(['node', 'svg2png.cjs', f'{thu}/{ma}.svg', f'{thu}/{ma}.png', str(W), str(H)], check=True)
    im = Image.open(f'{thu}/{ma}.png').convert('RGB').filter(ImageFilter.GaussianBlur(4))
    a = np.asarray(im).astype(float) + np.random.default_rng(1).normal(0, 22, (H, W, 3))
    Image.fromarray(a.clip(0, 255).astype('uint8')).save(f'{thu}/{ma}_n.png')
    return f'{thu}/{ma}_n.png'
