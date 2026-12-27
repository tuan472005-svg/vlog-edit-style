"""Hình nộm kiểu phim Chân Hoàn / Như Ý (khung 3/4 người, 576x864) để làm ảnh gốc img2img.

Có: bản đầu ngang (canh / ban / phuong / trieu / tron), khăn cổ trắng, viền nhiều tầng,
cổ tay móng ngựa, hoa thêu, bụng bầu, triều phục (phi lĩnh + triều châu), nền nội thất cung.
"""
import os
import subprocess

import numpy as np
from PIL import Image, ImageFilter

DA = '#ecc9ae'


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
    if k == 'dien':  # chính điện lễ: cột đỏ, bình phong vàng
        return (f'<rect width="{W}" height="{H}" fill="#5a1512"/><rect x="90" y="40" width="396" height="520" fill="#c9a03a"/>'
                f'<rect x="0" y="0" width="70" height="{H}" fill="#8a1d18"/><rect x="{W-70}" y="0" width="70" height="{H}" fill="#8a1d18"/>')
    # nội thất cung kiểu Như Ý: gỗ tối, song cửa ô sáng, đèn lồng tua xanh, rèm lụa
    s = [f'<rect width="{W}" height="{H}" fill="#2b1a14"/>']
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
    if kieu == 'canh':  # lưỡng bả đầu: hai cánh tóc ngang
        g.append(f'<path d="M136 200 Q146 138 288 150 Q430 138 440 200 Q424 232 288 222 Q152 232 136 200 Z" fill="{toc}"/>')
        for i, x in enumerate((206, 250, 326, 370)):
            g.append(f'<circle cx="{x}" cy="{188 - (i in (1, 2)) * 8}" r="15" fill="{hoa[i % len(hoa)]}"/>')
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
          huy=False, bung=False, trieuphuc=False, thatsung=False, tay='chap'):
    g = []
    # thân áo thẳng (bụng bầu thì phình)
    if bung:
        g.append(f'<path d="M168 420 Q288 392 408 420 L420 600 Q470 720 430 {H} L146 {H} Q106 720 156 600 Z" fill="{ao}"/>')
    else:
        g.append(f'<path d="M164 420 Q288 392 412 420 L438 {H} L138 {H} Z" fill="{ao}"/>')
    # hoa thêu rải trên áo
    if not thatsung:
        rng = np.random.default_rng(7)
        for _ in range(14):
            x, y = rng.uniform(180, 400), rng.uniform(470, 840)
            g.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rng.uniform(9, 16):.0f}" fill="{hoa[_ % len(hoa)]}" opacity=".9"/>')
    # viền to nhiều tầng: cổ tròn -> vạt cong sang nách phải -> dọc xuống
    for w, c in ((46, vien), (30, vang), (14, vien)) if not thatsung else ((22, vien),):
        g.append(f'<path d="M248 412 Q288 432 328 412 M300 426 Q262 470 196 482 L182 {H}" stroke="{c}" stroke-width="{w}" fill="none"/>')
    # tay áo: tối hơn thân, viền đường tối, khuỷu gập vào giữa; cổ tay móng ngựa trắng + viền màu
    for sx in (1, -1):
        g.append(f'<path d="M{288+sx*112} 420 L{288+sx*162} 470 L{288+sx*150} 600 L{288+sx*60} 650 L{288+sx*44} 610 L{288+sx*104} 560 L{288+sx*96} 470 Z" '
                 f'fill="{toi(ao)}" stroke="{toi(ao, .45)}" stroke-width="5"/>')
        if not thatsung:
            g.append(f'<path d="M{288+sx*150} 590 L{288+sx*58} 640" stroke="{vien}" stroke-width="20"/>')
            g.append(f'<path d="M{288+sx*152} 610 L{288+sx*64} 656" stroke="{vang}" stroke-width="7"/>')
        g.append(f'<path d="M{288+sx*62} 644 L{288+sx*40} 606 L{288+sx*24} 640 L{288+sx*46} 668 Z" fill="#f6f2ea"/>')
    # hai bàn tay đan vào nhau trước bụng
    if tay == 'bung' and bung:
        g.append(f'<ellipse cx="300" cy="630" rx="54" ry="24" fill="{DA}" stroke="#b88a70" stroke-width="3"/>')
    else:
        g.append(f'<ellipse cx="276" cy="646" rx="34" ry="22" fill="{DA}" stroke="#b88a70" stroke-width="3"/>'
                 f'<ellipse cx="302" cy="652" rx="34" ry="22" fill="{DA}" stroke="#b88a70" stroke-width="3"/>')
    # triều phục: phi lĩnh nhọn trên vai + ba chuỗi triều châu
    if trieuphuc:
        g.append(f'<path d="M150 430 Q288 520 426 430 L404 410 Q288 470 172 410 Z" fill="{vien}"/>')
        g.append(f'<path d="M150 430 Q288 520 426 430" stroke="{vang}" stroke-width="8" fill="none"/>')
        for dx, c in ((0, '#c9873a'), (-40, '#b8423a'), (40, '#b8423a')):
            g.append(f'<path d="M{248+dx} 420 Q{288+dx*1.6} {660 if dx == 0 else 600} {328+dx} 420" stroke="{c}" stroke-width="9" fill="none" stroke-dasharray="2 9" stroke-linecap="round"/>')
    # cổ + khăn cổ trắng (lĩnh cân) quấn cổ, một dải dài buông giữa ngực
    g.append(f'<rect x="268" y="356" width="40" height="60" fill="{DA}"/>')
    g.append('<path d="M246 386 Q288 410 330 386 L334 418 Q288 442 242 418 Z" fill="#fbfaf6"/>')
    g.append(f'<path d="M274 408 L266 {H-40} L310 {H-40} L304 408 Z" fill="#fbfaf6"/>')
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
    g.append(dau(dau_kieu, toc, hoa, thuy, vang))
    return ''.join(g)


def ve(ma, spec, thu='khung2'):
    os.makedirs(thu, exist_ok=True)
    spec = dict(spec)
    k = spec.pop('nen', 'phong')
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}">{nen(k)}{nguoi(**spec)}</svg>'
    open(f'{thu}/{ma}.svg', 'w').write(svg)
    subprocess.run(['node', 'svg2png.cjs', f'{thu}/{ma}.svg', f'{thu}/{ma}.png', str(W), str(H)], check=True)
    im = Image.open(f'{thu}/{ma}.png').convert('RGB').filter(ImageFilter.GaussianBlur(4))
    a = np.asarray(im).astype(float) + np.random.default_rng(1).normal(0, 22, (H, W, 3))
    Image.fromarray(a.clip(0, 255).astype('uint8')).save(f'{thu}/{ma}_n.png')
    return f'{thu}/{ma}_n.png'
