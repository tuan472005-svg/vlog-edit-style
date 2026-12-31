// Đạo cụ và cận cảnh vẽ bằng SVG: ô giấy dầu, bàn nến + thư, phượng tọa, trâm rơi.
import {mau} from './nguoi2d.js';
const f = (n) => (Math.round(n * 10) / 10).toString();

// Ô giấy dầu nhìn hơi từ dưới lên. (x,y) = đỉnh ô; R = bán kính tán; nghieng = độ; cao = dài cán.
export function veO({x, y, R = 150, mau: c = '#a8322a', hoa = '#e9b949', nghieng = 0, cao = 300, uot = true}) {
  const day = R * 0.34;                              // độ sâu mặt dưới thấy được
  let s = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(nghieng)})">`;
  // cán tre
  s += `<line x1="0" y1="-4" x2="0" y2="${f(cao)}" stroke="#7a5a32" stroke-width="5" stroke-linecap="round"/>`;
  s += `<line x1="0" y1="${f(cao - 46)}" x2="0" y2="${f(cao)}" stroke="#4a2f1a" stroke-width="7" stroke-linecap="round"/>`;
  // mặt dưới tán (thấy nan)
  s += `<path d="M${-R} ${f(day * 0.55)} Q0 ${f(day * 1.9)} ${R} ${f(day * 0.55)} Q0 ${f(day * 0.9)} ${-R} ${f(day * 0.55)}Z" fill="${mau(c, -0.35)}"/>`;
  for (let i = -7; i <= 7; i++) {
    const t = i / 7, ex = t * R, ey = day * 0.55 + (1 - t * t) * day * 0.62;
    s += `<line x1="0" y1="${f(day * 0.75)}" x2="${f(ex)}" y2="${f(ey)}" stroke="#d9b77a" stroke-width="1.3" opacity="0.75"/>`;
  }
  s += `<circle cx="0" cy="${f(day * 0.75)}" r="5" fill="#caa36a"/>`;
  // mặt trên tán: các múi
  s += `<path d="M${-R} ${f(day * 0.55)} Q${f(-R * 0.62)} ${f(-day * 0.9)} 0 ${f(-day * 1.25)} Q${f(R * 0.62)} ${f(-day * 0.9)} ${R} ${f(day * 0.55)} Q0 ${f(day * 0.9)} ${-R} ${f(day * 0.55)}Z" fill="${c}"/>`;
  for (let i = -5; i <= 5; i++) {
    const t = i / 6, ex = t * R, ey = day * 0.55 + (1 - t * t) * day * 0.35;
    s += `<path d="M0 ${f(-day * 1.25)} Q${f(ex * 0.6)} ${f(-day * 0.7)} ${f(ex)} ${f(ey)}" stroke="${mau(c, -0.22)}" stroke-width="1.6" fill="none"/>`;
  }
  s += `<path d="M${f(-R * 0.9)} ${f(day * 0.2)} Q${f(-R * 0.5)} ${f(-day * 0.75)} ${f(-R * 0.08)} ${f(-day * 1.1)}" stroke="${mau(c, 0.3)}" stroke-width="7" fill="none" opacity="0.35" stroke-linecap="round"/>`;
  // vành hoa văn
  s += `<path d="M${f(-R * 0.96)} ${f(day * 0.4)} Q0 ${f(day * 0.75)} ${f(R * 0.96)} ${f(day * 0.4)}" stroke="${hoa}" stroke-width="4" fill="none"/>`;
  for (let i = -3; i <= 3; i++) {
    const cx = i * R * 0.22, cy = -day * 0.35 + Math.abs(i) * day * 0.18;
    s += `<g transform="translate(${f(cx)} ${f(cy)})" opacity="0.85">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-4.5" rx="3" ry="4.5" fill="${hoa}" transform="rotate(${a})"/>`).join('')}<circle r="1.8" fill="${mau(c, -0.3)}"/></g>`;
  }
  // chóp
  s += `<circle cx="0" cy="${f(-day * 1.25 - 4)}" r="6" fill="#d8a94a"/>`;
  if (uot) for (let i = -4; i <= 4; i++) s += `<circle cx="${f(i * R * 0.24)}" cy="${f(day * 0.62 + (1 - (i / 4.2) ** 2) * day * 0.3 + 4)}" r="2.2" fill="#d5e4f2" opacity="0.8"/>`;
  return s + '</g>';
}

// Bàn gỗ cận cảnh với nến và phong thư có dấu son (khung 1080×1242). t = giây, day = tiến độ đẩy thư 0..1
export function banNen(t, day = 0) {
  const W = 1080, H = 1242;
  let s = `<defs><radialGradient id="anhNen" cx="0.62" cy="0.36" r="0.7"><stop offset="0" stop-color="#7a4a24"/><stop offset="0.55" stop-color="#3a2214"/><stop offset="1" stop-color="#140a06"/></radialGradient>
    <filter id="mo8"><feGaussianBlur stdDeviation="10"/></filter><filter id="mo30"><feGaussianBlur stdDeviation="34"/></filter></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#anhNen)"/>`;
  // bình phong mờ phía sau
  s += `<g opacity="0.35" filter="url(#mo8)">${[0, 1, 2, 3].map((i) => `<rect x="${60 + i * 250}" y="80" width="230" height="520" fill="#5a2e18" stroke="#c78a3a" stroke-width="6"/>`).join('')}</g>`;
  // mặt bàn
  s += `<path d="M-20 640 L1100 600 L1100 1262 L-20 1262Z" fill="#5a2a16"/>`;
  for (let i = 0; i < 9; i++) s += `<path d="M-20 ${700 + i * 64} Q540 ${672 + i * 66} 1100 ${660 + i * 64}" stroke="#46200f" stroke-width="3" fill="none" opacity="0.7"/>`;
  s += `<path d="M-20 640 L1100 600" stroke="#8a4a26" stroke-width="6"/>`;
  // ánh nến hắt trên bàn
  const lay = 1 + Math.sin(t * 17) * 0.04 + Math.sin(t * 7.3) * 0.05;
  s += `<ellipse cx="700" cy="700" rx="${f(360 * lay)}" ry="${f(140 * lay)}" fill="#ffb25a" opacity="0.28" filter="url(#mo30)"/>`;
  // giá nến đồng + nến đỏ
  s += `<ellipse cx="760" cy="664" rx="80" ry="20" fill="#7a5a22"/><path d="M700 660 L820 660 L800 636 L720 636Z" fill="#b8902e"/><rect x="744" y="560" width="32" height="80" fill="#c9a03a"/>`;
  s += `<rect x="736" y="330" width="48" height="236" rx="4" fill="#a8241c"/><rect x="736" y="330" width="14" height="236" fill="#c23a2a"/><path d="M736 334 q24 14 48 0" fill="#7c1812"/>`;
  s += `<path d="M752 334 q2 24 -2 40" stroke="#e8d2b0" stroke-width="5" fill="none" opacity="0.8"/>`;
  // ngọn lửa
  const lx = 760 + Math.sin(t * 9) * 2.5, lh = 70 * lay;
  s += `<ellipse cx="760" cy="290" rx="120" ry="150" fill="#ffc46a" opacity="0.32" filter="url(#mo30)"/>`;
  s += `<path d="M${f(lx)} ${f(330 - lh)} C${f(lx + 22)} ${f(330 - lh * 0.5)} ${f(lx + 18)} 326 760 328 C${f(lx - 18)} 326 ${f(lx - 22)} ${f(330 - lh * 0.5)} ${f(lx)} ${f(330 - lh)}Z" fill="#ffd27a"/>`;
  s += `<path d="M${f(lx)} ${f(330 - lh * 0.6)} C${f(lx + 10)} ${f(330 - lh * 0.3)} 768 326 760 327 C752 326 ${f(lx - 10)} ${f(330 - lh * 0.3)} ${f(lx)} ${f(330 - lh * 0.6)}Z" fill="#fff4d6"/>`;
  s += `<line x1="760" y1="316" x2="760" y2="332" stroke="#2a1a10" stroke-width="2.4"/>`;
  // phong thư: giấy gấp, chữ dọc, dấu son vuông chạm hình
  const tx = 300 + day * 140, ty = 820 - day * 40, rot = -8 + day * 4;
  s += `<g transform="translate(${f(tx)} ${f(ty)}) rotate(${f(rot)})">`;
  s += `<rect x="-6" y="10" width="300" height="200" rx="6" fill="#000" opacity="0.3" filter="url(#mo8)"/>`;
  s += `<path d="M-150 -100 L150 -100 L150 100 L-150 100Z" fill="#efe2c0" stroke="#bfa676" stroke-width="2"/>`;
  s += `<path d="M-150 -100 L0 -10 L150 -100" fill="#e6d6ae" stroke="#bfa676" stroke-width="2"/>`;
  for (let i = 0; i < 6; i++) s += `<path d="M${-112 + i * 18} -50 v${50 + (i % 3) * 22}" stroke="#2e2018" stroke-width="3.2" stroke-dasharray="7 4" opacity="0.65"/>`;
  s += `<g transform="translate(86 46) rotate(4)"><rect x="-28" y="-28" width="56" height="56" rx="4" fill="#b3261e"/><rect x="-21" y="-21" width="42" height="42" fill="none" stroke="#f0d6c8" stroke-width="3"/>` +
    `<path d="M-12 -10 h24 M0 -14 v28 M-12 10 h24 M-10 0 h20" stroke="#f0d6c8" stroke-width="3"/></g>`;
  s += '</g>';
  return s;
}

// tay (ống tay áo + bàn tay) chìa ra từ cạnh khung — dùng cho cận cảnh bàn
export function tayCanh({x, y, goc = 0, ao = '#f2efe9', vien = '#e0b04a', da = '#f6e6dc', mong = true}) {
  let s = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(goc)})">`;
  s += `<path d="M-420 -70 L-40 -64 L-40 64 L-420 70Z" fill="${ao}" stroke="${mau(ao, -0.3)}" stroke-width="2"/>`;
  s += `<path d="M-70 -70 L-10 -74 L-10 74 L-70 70Z" fill="${vien}" stroke="${mau(vien, -0.3)}" stroke-width="2"/>`;
  s += `<path d="M-14 -40 C30 -46 92 -38 120 -22 C138 -12 136 6 118 8 L60 12 C50 30 30 44 -14 40Z" fill="${da}" stroke="${mau(da, -0.2)}" stroke-width="2"/>`;
  s += `<path d="M60 -26 L118 -16 M60 -6 L116 0" stroke="${mau(da, -0.22)}" stroke-width="2" fill="none"/>`;
  if (mong) s += `<path d="M112 -26 L170 -30 L168 -24 L114 -16Z" fill="#d9b04a" stroke="#9c7322" stroke-width="1.5"/>`;
  return s + '</g>';
}

// Phượng tọa (ngai trống) trong chính điện — khung 1080×1242
export function phuongToa(t) {
  let s = `<defs><radialGradient id="dien" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stop-color="#5a1a12"/><stop offset="0.7" stop-color="#2a0c08"/><stop offset="1" stop-color="#120504"/></radialGradient>
    <linearGradient id="vang" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d77a"/><stop offset="0.5" stop-color="#d8a33a"/><stop offset="1" stop-color="#9a6a1c"/></linearGradient>
    <filter id="mo20"><feGaussianBlur stdDeviation="24"/></filter></defs>`;
  s += `<rect width="1080" height="1242" fill="url(#dien)"/>`;
  // cột rồng hai bên
  for (const x of [120, 960]) s += `<rect x="${x - 50}" y="0" width="100" height="1242" fill="#8e1b14"/><rect x="${x - 50}" y="0" width="26" height="1242" fill="#a8301f"/>` +
    `<path d="M${x - 50} 200 q100 60 0 140 q-100 80 0 160 q100 70 0 150" stroke="#d8a33a" stroke-width="10" fill="none" opacity="0.8"/>`;
  // bình phong vàng sau ngai
  s += `<path d="M250 160 L830 160 L830 760 L250 760Z" fill="#7a4a14"/>`;
  for (let i = 0; i < 5; i++) s += `<rect x="${262 + i * 114}" y="172" width="104" height="576" fill="url(#vang)" opacity="0.9"/><path d="M${314 + i * 114} 240 q30 60 0 120 q-30 60 0 120 q30 60 0 120" stroke="#9a6a1c" stroke-width="5" fill="none"/>`;
  s += `<ellipse cx="540" cy="520" rx="320" ry="300" fill="#ffd27a" opacity="0.18" filter="url(#mo20)"/>`;
  // bậc
  for (let i = 0; i < 4; i++) s += `<rect x="${180 - i * 40}" y="${900 + i * 60}" width="${720 + i * 80}" height="60" fill="${i % 2 ? '#c99a3a' : '#a8782a'}"/>`;
  // ngai: lưng tựa, tay vịn, nệm vàng, phượng chạm
  s += `<path d="M330 400 Q540 300 750 400 L740 820 L340 820Z" fill="url(#vang)" stroke="#7a4a14" stroke-width="6"/>`;
  s += `<path d="M380 440 Q540 370 700 440 L690 780 L390 780Z" fill="#b8302a"/>`;
  // phượng: cổ cong chữ S, mào ba lông, cánh xoè có lớp lông, ba lông đuôi dài cuộn có mắt
  s += `<g transform="translate(540 610)" stroke="#8a5a14" stroke-width="2.5" stroke-linejoin="round">`;
  for (const sd of [-1, 1]) {      // cánh
    s += `<path d="M${sd * 14} -40 C${sd * 60} -120 ${sd * 130} -150 ${sd * 170} -120 C${sd * 140} -110 ${sd * 120} -80 ${sd * 150} -70 C${sd * 110} -60 ${sd * 100} -40 ${sd * 124} -24 C${sd * 80} -24 ${sd * 50} -10 ${sd * 18} 0Z" fill="#f2c95a"/>`;
    for (const k of [0, 1, 2]) s += `<path d="M${sd * (40 + k * 30)} ${-70 - k * 14} q${sd * 18} 10 ${sd * 30} 30" fill="none" stroke="#c8902c" stroke-width="2"/>`;
  }
  for (const [dx, cx, len] of [[-1, -120, 1], [0, 10, 1.15], [1, 130, 1]]) {   // đuôi
    s += `<path d="M${dx * 6} 40 C${dx * 20 + 0} 110 ${cx * 0.6} 150 ${cx} ${f(200 * len)} C${cx + dx * 40 + 20} ${f(230 * len)} ${cx + 30} ${f(170 * len)} ${cx + 4} ${f(176 * len)}" fill="none" stroke="#e8b84a" stroke-width="9" stroke-linecap="round"/>`;
    s += `<ellipse cx="${cx}" cy="${f(205 * len)}" rx="13" ry="9" fill="#b3261e" stroke="#e8b84a" stroke-width="3"/>`;
  }
  s += `<path d="M-22 -10 C-30 30 -10 52 0 56 C10 52 30 30 22 -10 C14 -34 -14 -34 -22 -10Z" fill="#f6d77a"/>`;      // thân
  s += `<path d="M0 -26 C-20 -60 20 -80 0 -110 C-6 -120 -2 -130 10 -132 C24 -128 26 -114 16 -108 L32 -104 L16 -98 C24 -80 -2 -58 14 -30Z" fill="#f6d77a"/>`;  // cổ + đầu + mỏ
  s += `<circle cx="10" cy="-120" r="3" fill="#2a1a10" stroke="none"/>`;
  s += `<path d="M2 -132 q-10 -26 -2 -40 M8 -132 q2 -26 14 -36 M-2 -128 q-22 -16 -22 -32" fill="none" stroke="#e8b84a" stroke-width="4" stroke-linecap="round"/>`;
  s += `<circle cx="0" cy="-172" r="4.5" fill="#b3261e" stroke="none"/><circle cx="22" cy="-168" r="4.5" fill="#b3261e" stroke="none"/><circle cx="-24" cy="-160" r="4.5" fill="#b3261e" stroke="none"/></g>`;
  s += `<rect x="310" y="780" width="460" height="70" rx="10" fill="url(#vang)" stroke="#7a4a14" stroke-width="5"/>`;
  s += `<path d="M300 560 L340 560 L340 840 L300 840Z M740 560 L780 560 L780 840 L740 840Z" fill="url(#vang)" stroke="#7a4a14" stroke-width="5"/>`;
  s += `<rect x="330" y="850" width="40" height="60" fill="#9a6a1c"/><rect x="710" y="850" width="40" height="60" fill="#9a6a1c"/>`;
  // bụi sáng bay trong ánh đèn
  for (let i = 0; i < 40; i++) { const x = (i * 263) % 1080, y = 1100 - ((t * 40 + i * 97) % 1100); s += `<circle cx="${x}" cy="${f(y)}" r="${1.5 + (i % 3)}" fill="#ffe7a8" opacity="0.5"/>`; }
  return s;
}

// Trâm hoa rơi xuống vũng nước (cận cảnh mặt đá ướt). k = 0..1 tiến độ rơi
export function tramRoi(t, k) {
  let s = `<defs><linearGradient id="da" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2f3a"/><stop offset="1" stop-color="#3c4250"/></linearGradient><filter id="mo6"><feGaussianBlur stdDeviation="6"/></filter></defs>`;
  s += `<rect width="1080" height="1242" fill="url(#da)"/>`;
  for (const y of [240, 560, 900]) s += `<line x1="0" y1="${y}" x2="1080" y2="${y + 20}" stroke="#1e222b" stroke-width="5"/>`;
  for (const x of [260, 700]) s += `<line x1="${x}" y1="0" x2="${x + 30}" y2="1242" stroke="#1e222b" stroke-width="5"/>`;
  s += `<ellipse cx="540" cy="760" rx="380" ry="160" fill="#4a5a76" opacity="0.6"/>`;
  s += `<ellipse cx="420" cy="720" rx="120" ry="40" fill="#ff9a4a" opacity="0.25" filter="url(#mo6)"/>`;
  // trâm: cán vàng + hoa ngọc trắng ở đầu
  const y = -200 + k * 960, rot = -60 + k * 50;
  s += `<g transform="translate(${f(560 - k * 40)} ${f(Math.min(y, 760))}) rotate(${f(rot)})">`;
  s += `<line x1="-150" y1="0" x2="120" y2="0" stroke="#d6a640" stroke-width="10" stroke-linecap="round"/>`;
  s += `<g transform="translate(130 0)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-22" rx="16" ry="24" fill="#f4f1ea" stroke="#c9bfa8" stroke-width="2" transform="rotate(${a})"/>`).join('')}<circle r="12" fill="#e6b84a"/></g>`;
  s += `<path d="M150 20 l0 60 M170 16 l6 52" stroke="#c9a54a" stroke-width="3"/><circle cx="150" cy="86" r="6" fill="#e9eef5"/><circle cx="176" cy="72" r="5" fill="#e9eef5"/>`;
  s += '</g>';
  // gợn nước khi chạm
  if (k >= 1) {
    const u = Math.min(1, (t % 10));
    for (let i = 0; i < 3; i++) {
      const r = (u * 1.2 - i * 0.2);
      if (r > 0) s += `<ellipse cx="560" cy="770" rx="${f(60 + r * 420)}" ry="${f(18 + r * 130)}" fill="none" stroke="#c9d6e8" stroke-width="${f(4 * (1 - r * 0.7))}" opacity="${f(Math.max(0, 0.8 - r * 0.7))}"/>`;
    }
  }
  return s;
}
