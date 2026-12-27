# Khung dáng chuẩn thời Càn Long để làm ảnh gốc img2img: nền + một hay nhiều người + đồ vật
import subprocess, os
DA = '#e9c6aa'
def nen(k, W, H):
    if k == 'dem':
        return (f'<rect width="{W}" height="{H}" fill="#1a2236"/><rect x="{W*.62}" y="70" width="{W*.3}" height="300" fill="#9fb3cc" stroke="#2a1a12" stroke-width="10"/>'
                f'<circle cx="{W*.12}" cy="{H*.55}" r="40" fill="#f0b552" opacity=".7"/><rect x="0" y="{H-64}" width="{W}" height="64" fill="#2a2020"/>')
    if k == 'san':
        return (f'<rect width="{W}" height="{H}" fill="#cfd4da"/><rect x="0" y="{H*.18}" width="{W}" height="{H*.5}" fill="#8f1d18"/>'
                f'<rect x="0" y="{H*.15}" width="{W}" height="{H*.05}" fill="#d9a62a"/><rect x="0" y="{H*.68}" width="{W}" height="{H*.32}" fill="#eef1f4"/>')
    if k == 'dien':
        return (f'<rect width="{W}" height="{H}" fill="#5a1512"/><rect x="{W*.15}" y="40" width="{W*.7}" height="{H*.55}" fill="#c9a03a"/>'
                f'<rect x="0" y="0" width="60" height="{H}" fill="#8a1d18"/><rect x="{W-60}" y="0" width="60" height="{H}" fill="#8a1d18"/><rect x="0" y="{H-70}" width="{W}" height="70" fill="#2e2420"/>')
    return (f'<rect width="{W}" height="{H}" fill="#6e1a17"/><rect x="0" y="0" width="70" height="{H}" fill="#8a1d18"/><rect x="{W-70}" y="0" width="70" height="{H}" fill="#8a1d18"/>'
            f'<rect x="{W*.66}" y="70" width="120" height="260" fill="#d9cfb8" stroke="#4a2a1a" stroke-width="10"/><rect x="0" y="{H-64}" width="{W}" height="64" fill="#3a2a22"/>')
def nguoi(cx, s, ao, vien, hoa=('#ffffff',), kieu='phi', toc='#161112', H=864):
    ty = H - 864*s if s <= 1 else 60 - 148*s
    g = [f'<g transform="translate({cx-288*s} {ty}) scale({s})">']
    if kieu == 'phi':
        g += ['<rect x="176" y="268" width="224" height="10" rx="4" fill="#c9a24a"/>',
              f'<ellipse cx="212" cy="276" rx="56" ry="28" fill="{toc}"/><ellipse cx="364" cy="276" rx="56" ry="28" fill="{toc}"/>']
    if kieu == 'nam':
        g += [f'<path d="M196 318 Q288 296 380 318 L404 830 L172 830 Z" fill="{ao}"/>',
              f'<path d="M196 322 L164 362 L156 560 L210 560 L222 380 Z" fill="{ao}"/><path d="M380 322 L412 362 L420 560 L366 560 L354 380 Z" fill="{ao}"/>',
              f'<path d="M150 548 L214 548 L206 580 L156 574 Z" fill="{vien}"/><path d="M362 548 L426 548 L420 574 L370 580 Z" fill="{vien}"/>',
              f'<ellipse cx="288" cy="590" rx="56" ry="20" fill="{DA}"/>',
              f'<path d="M262 312 Q288 330 314 312" stroke="{vien}" stroke-width="14" fill="none"/><path d="M284 324 Q262 358 206 376" stroke="{vien}" stroke-width="18" fill="none"/>',
              f'<path d="M204 378 L182 830" stroke="{vien}" stroke-width="12" fill="none"/>',
              '<path d="M246 318 Q288 470 330 318" stroke="#7a4a2a" stroke-width="7" fill="none"/>' if hoa and hoa[0] == 'chau' else '',
              '<rect x="236" y="830" width="44" height="14" fill="#141414"/><rect x="296" y="830" width="44" height="14" fill="#141414"/>',
              f'<rect x="270" y="270" width="36" height="50" fill="{DA}"/><ellipse cx="288" cy="226" rx="50" ry="62" fill="{DA}"/>',
              # mũ tròn Thanh: vành, chóp phủ tua đỏ, đỉnh
              f'<path d="M224 196 Q288 120 352 196 Z" fill="#b3261e"/><ellipse cx="288" cy="198" rx="70" ry="16" fill="#1a1a1a"/>',
              f'<circle cx="288" cy="132" r="9" fill="{toc}"/>',
              '<ellipse cx="268" cy="228" rx="9" ry="4" fill="#2a1a1a"/><ellipse cx="308" cy="228" rx="9" ry="4" fill="#2a1a1a"/>',
              '<rect x="276" y="262" width="24" height="5" fill="#9a5a50"/>', '</g>']
        return ''.join(g)
    g += [f'<path d="M206 318 Q288 300 370 318 L398 830 L178 830 Z" fill="{ao}"/>',
          f'<path d="M206 322 L176 360 L168 560 L214 560 L226 380 Z" fill="{ao}"/><path d="M370 322 L400 360 L408 560 L362 560 L350 380 Z" fill="{ao}"/>',
          '<rect x="166" y="540" width="50" height="26" fill="#f3efe6"/><rect x="360" y="540" width="50" height="26" fill="#f3efe6"/>',
          f'<ellipse cx="288" cy="568" rx="58" ry="22" fill="{DA}"/>',
          f'<path d="M258 312 Q288 334 318 312" stroke="{vien}" stroke-width="16" fill="none"/>',
          f'<path d="M282 326 Q262 360 210 378 L200 380" stroke="{vien}" stroke-width="22" fill="none"/>',
          f'<path d="M200 380 L184 830" stroke="{vien}" stroke-width="16" fill="none"/><path d="M178 812 L398 812" stroke="{vien}" stroke-width="26"/>',
          '<rect x="232" y="830" width="40" height="12" fill="#c0392b"/><rect x="304" y="830" width="40" height="12" fill="#c0392b"/>',
          f'<rect x="270" y="270" width="36" height="50" fill="{DA}"/><ellipse cx="288" cy="222" rx="50" ry="64" fill="{DA}"/>',
          f'<path d="M236 214 Q236 150 288 148 Q340 150 340 214 Q330 176 288 172 Q246 176 236 214 Z" fill="{toc}"/>']
    if kieu == 'phi':
        for i, c in enumerate(hoa * 3):
            x = [182, 212, 364, 394, 196, 380][i % 6]; y = [270, 262, 262, 270, 290, 290][i % 6]
            g.append(f'<circle cx="{x}" cy="{y}" r="10" fill="{c}"/>')
    g += ['<ellipse cx="268" cy="222" rx="9" ry="4" fill="#2a1a1a"/><ellipse cx="308" cy="222" rx="9" ry="4" fill="#2a1a1a"/>',
          '<ellipse cx="288" cy="258" rx="10" ry="4" fill="#b8434a"/>', '</g>']
    return ''.join(g)
VAT = {
 'chauthan': lambda x, y: f'<ellipse cx="{x}" cy="{y}" rx="60" ry="18" fill="#6b4a2a"/><path d="M{x-56} {y} L{x-40} {y+60} L{x+40} {y+60} L{x+56} {y} Z" fill="#8a6a3a"/><ellipse cx="{x}" cy="{y}" rx="50" ry="12" fill="#e8622a"/>',
 'lo': lambda x, y: f'<circle cx="{x}" cy="{y}" r="26" fill="#b8892e"/>',
 'ghe': lambda x, y: f'<rect x="{x-60}" y="{y-120}" width="120" height="150" fill="#4a2414"/><rect x="{x-70}" y="{y+20}" width="140" height="24" fill="#5a2c18"/>',
}
def ve(ma, spec, W=576, H=864):
    os.makedirs('khung', exist_ok=True)
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}">', nen(spec.get('nen', 'phong'), W, H)]
    for v in spec.get('vat', []): s.append(VAT[v[0]](v[1], v[2]))
    for n in spec.get('nguoi', []): s.append(nguoi(H=H, **n))
    s.append('</svg>')
    open(f'khung/{ma}.svg', 'w').write(''.join(s))
    subprocess.run(['node', 'svg2png.cjs', f'khung/{ma}.svg', f'khung/{ma}.png', str(W), str(H)], check=True)
    from PIL import Image, ImageFilter
    import numpy as np
    im = Image.open(f'khung/{ma}.png').convert('RGB').filter(ImageFilter.GaussianBlur(4))
    a = np.asarray(im).astype(float) + np.random.default_rng(1).normal(0, 22, (H, W, 3))
    Image.fromarray(a.clip(0, 255).astype('uint8')).save(f'khung/{ma}_n.png')
    return f'khung/{ma}_n.png'
