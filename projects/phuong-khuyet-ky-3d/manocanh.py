# Vẽ khung dáng chuẩn phi tần thời Càn Long (576x864) để làm ảnh gốc img2img
import sys, subprocess
def svg(ao, vien, hoa=('#ffffff',), nen='#6e1a17', da='#e9c6aa', tuoi_tre=True):
    H = [f'<svg xmlns="http://www.w3.org/2000/svg" width="576" height="864">',
      f'<rect width="576" height="864" fill="{nen}"/>',
      '<rect x="0" y="0" width="70" height="864" fill="#8a1d18"/><rect x="506" y="0" width="70" height="864" fill="#8a1d18"/>',
      '<rect x="380" y="70" width="120" height="260" fill="#d9cfb8" stroke="#4a2a1a" stroke-width="10"/>',
      '<path d="M380 135h120M380 200h120M380 265h120M420 70v260M460 70v260" stroke="#4a2a1a" stroke-width="5"/>',
      '<rect x="0" y="800" width="576" height="64" fill="#3a2a22"/>',
      # thân áo thẳng
      f'<path d="M206 318 Q288 300 370 318 L398 830 L178 830 Z" fill="{ao}"/>',
      # tay áo hẹp
      f'<path d="M206 322 L176 360 L168 560 L214 560 L226 380 Z" fill="{ao}"/>',
      f'<path d="M370 322 L400 360 L408 560 L362 560 L350 380 Z" fill="{ao}"/>',
      f'<rect x="166" y="540" width="50" height="26" fill="#f3efe6"/><rect x="360" y="540" width="50" height="26" fill="#f3efe6"/>',
      # tay chắp
      f'<ellipse cx="288" cy="568" rx="58" ry="22" fill="{da}"/>',
      f'<path d="M214 556 Q250 548 262 566 M362 556 Q326 548 314 566" stroke="{ao}" stroke-width="24" fill="none"/>',
      # viền: cổ tròn + vạt cong sang phải người mặc (trái người xem) + gấu + đường sườn
      f'<path d="M258 312 Q288 334 318 312" stroke="{vien}" stroke-width="16" fill="none"/>',
      f'<path d="M282 326 Q262 360 210 378 L200 380" stroke="{vien}" stroke-width="22" fill="none"/>',
      f'<path d="M200 380 L184 830" stroke="{vien}" stroke-width="16" fill="none"/>',
      f'<path d="M178 812 L398 812" stroke="{vien}" stroke-width="26"/>',
      # giày đế hoa bồn
      '<rect x="232" y="830" width="40" height="12" fill="#c0392b"/><rect x="304" y="830" width="40" height="12" fill="#c0392b"/>',
      '<rect x="244" y="842" width="16" height="18" fill="#f3efe6"/><rect x="316" y="842" width="16" height="18" fill="#f3efe6"/>',
      # hai búi ngang thấp sau gáy (tiểu lưỡng bả đầu): vẽ trước cổ để nằm phía sau
      '<rect x="180" y="276" width="216" height="9" rx="4" fill="#c9a24a"/>',
      '<ellipse cx="222" cy="280" rx="46" ry="24" fill="#161112"/><ellipse cx="354" cy="280" rx="46" ry="24" fill="#161112"/>',
      # cổ, mặt
      f'<rect x="270" y="270" width="36" height="50" fill="{da}"/>',
      f'<ellipse cx="288" cy="222" rx="50" ry="64" fill="{da}"/>',
      # tóc: chải phẳng, rẽ ngôi giữa
      '<path d="M236 214 Q236 150 288 148 Q340 150 340 214 Q330 176 288 172 Q246 176 236 214 Z" fill="#161112"/>',
      '<path d="M288 150 L288 172" stroke="#3a2e2e" stroke-width="2"/>',
      # hai búi ngang thấp sau gáy (tiểu lưỡng bả đầu)
    ]
    for i, c in enumerate(hoa * 3):
        x = [196, 222, 354, 380, 206, 368][i % 6]; y = [272, 266, 266, 272, 290, 290][i % 6]
        H.append(f'<circle cx="{x}" cy="{y}" r="9" fill="{c}"/>')
    # mắt, môi
    H += [f'<ellipse cx="268" cy="222" rx="9" ry="4" fill="#2a1a1a"/><ellipse cx="308" cy="222" rx="9" ry="4" fill="#2a1a1a"/>',
          '<ellipse cx="288" cy="258" rx="10" ry="4" fill="#b8434a"/>',
          '<circle cx="236" cy="236" r="3" fill="#e8e0c8"/><circle cx="340" cy="236" r="3" fill="#e8e0c8"/>', '</svg>']
    return ''.join(H)
if __name__ == '__main__':
    ma, ao, vien = sys.argv[1:4]; hoa = tuple(sys.argv[4].split(',')) if len(sys.argv) > 4 else ('#ffffff',)
    open(f'khung/{ma}.svg', 'w').write(svg(ao, vien, hoa))
    subprocess.run(['node', 'svg2png.cjs', f'khung/{ma}.svg', f'khung/{ma}.png'], check=True)
