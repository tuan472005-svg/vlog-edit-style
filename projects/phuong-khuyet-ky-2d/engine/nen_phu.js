// Bối cảnh 2D phẳng bổ sung (khung sân khấu 1080×1242): chính điện cung phi, khuê phòng, sân phủ quan,
// phố kinh thành ban ngày; cùng đồ vật đi kèm (bảo tọa, hương án, thánh chỉ, gương đồng, vòng ngọc, hộp gỗ,
// sách, xe ngựa có mui, xe hàng, xích đu).
const f = (n) => (Math.round(n * 10) / 10).toString();
const W = 1080, H = 1242;
const mo = (id, r) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${r}"/></filter>`;
const hoa5 = (x, y, r, c, tam) => `<g transform="translate(${f(x)} ${f(y)})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="${f(-r * 0.8)}" rx="${f(r * 0.6)}" ry="${f(r)}" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="${f(r * 0.4)}" fill="${tam}"/></g>`;

// ngọn nến có quầng sáng (cần filter id 'fNen' trong defs)
export function nenSang(x, y, t, cao = 60, k = 1, seed = 0, tat = 0) {
  const lay = 1 + Math.sin(t * 17 + seed) * 0.05 + Math.sin(t * 7.3 + seed * 2) * 0.05, lx = x + Math.sin(t * 9 + seed) * 2 * k;
  let s = `<rect x="${f(x - 8 * k)}" y="${f(y)}" width="${f(16 * k)}" height="${f(cao * k)}" fill="#c43a2a"/><rect x="${f(x - 8 * k)}" y="${f(y)}" width="${f(5 * k)}" height="${f(cao * k)}" fill="#dc5a40"/>`;
  s += `<path d="M${f(x - 22 * k)} ${f(y + cao * k)} L${f(x + 22 * k)} ${f(y + cao * k)} L${f(x + 12 * k)} ${f(y + cao * k + 14 * k)} L${f(x - 12 * k)} ${f(y + cao * k + 14 * k)}Z" fill="#b8902e"/>`;
  if (tat >= 1) return s + `<path d="M${f(x)} ${f(y - 2)} q6 -20 -2 -44 q10 16 4 44Z" fill="#c9c2b8" opacity="0.35"/>`;
  const a = 1 - tat;
  s += `<ellipse cx="${f(x)}" cy="${f(y - 18 * k)}" rx="${f(80 * k)}" ry="${f(100 * k)}" fill="#ffc46a" opacity="${f(0.3 * a)}" filter="url(#fNen)"/>`;
  s += `<path d="M${f(lx)} ${f(y - 28 * k * lay)} C${f(lx + 8 * k)} ${f(y - 13 * k)} ${f(x + 6 * k)} ${f(y + 1)} ${f(x)} ${f(y + 1)} C${f(x - 6 * k)} ${f(y + 1)} ${f(lx - 8 * k)} ${f(y - 13 * k)} ${f(lx)} ${f(y - 28 * k * lay)}Z" fill="#ffd27a" opacity="${f(a)}"/>`;
  s += `<path d="M${f(lx)} ${f(y - 16 * k * lay)} C${f(lx + 3 * k)} ${f(y - 7 * k)} ${f(x + 3 * k)} ${f(y)} ${f(x)} ${f(y)} C${f(x - 3 * k)} ${f(y)} ${f(lx - 3 * k)} ${f(y - 7 * k)} ${f(lx)} ${f(y - 16 * k * lay)}Z" fill="#fff4d6" opacity="${f(a)}"/>`;
  return s;
}
// đèn lồng tròn treo (đỏ), đung đưa
export function denLongDo(x, y, k, t, seed = 0, c = '#b3261e', sang = 1) {
  const g = Math.sin(t * 1.6 + seed) * 4;
  return `<g transform="rotate(${f(g)} ${f(x)} ${f(y - 62 * k)})"><line x1="${f(x)}" y1="${f(y - 80 * k)}" x2="${f(x)}" y2="${f(y - 30 * k)}" stroke="#2a1a12" stroke-width="${f(2.4 * k)}"/>` +
    `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(60 * k)}" ry="${f(70 * k)}" fill="#ff9a4a" opacity="${f(0.22 * sang)}" filter="url(#fNen)"/>` +
    `<rect x="${f(x - 14 * k)}" y="${f(y - 36 * k)}" width="${f(28 * k)}" height="${f(8 * k)}" fill="#2a1a12"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(27 * k)}" ry="${f(32 * k)}" fill="${c}"/>` +
    `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(14 * k)}" ry="${f(31 * k)}" fill="none" stroke="#7a1410" stroke-width="${f(1.6 * k)}"/><ellipse cx="${f(x - 7 * k)}" cy="${f(y - 8 * k)}" rx="${f(8 * k)}" ry="${f(14 * k)}" fill="#ff8a5a" opacity="${f(0.45 * sang)}"/>` +
    `<rect x="${f(x - 12 * k)}" y="${f(y + 30 * k)}" width="${f(24 * k)}" height="${f(7 * k)}" fill="#2a1a12"/><path d="M${f(x - 6 * k)} ${f(y + 37 * k)} L${f(x - 8 * k)} ${f(y + 66 * k)} M${f(x)} ${f(y + 37 * k)} L${f(x)} ${f(y + 70 * k)} M${f(x + 6 * k)} ${f(y + 37 * k)} L${f(x + 8 * k)} ${f(y + 66 * k)}" stroke="#e0b04a" stroke-width="${f(2.2 * k)}"/></g>`;
}
// cung đăng lục giác (đèn treo trong điện)
function cungDang(x, y, k, t, seed = 0) {
  const g = Math.sin(t * 1.2 + seed) * 2;
  return `<g transform="rotate(${f(g)} ${f(x)} ${f(y - 140 * k)}) translate(${f(x)} ${f(y)}) scale(${k})"><line x1="0" y1="-160" x2="0" y2="-70" stroke="#c9a03a" stroke-width="4"/>` +
    `<path d="M-46 -70 L46 -70 L58 -54 L-58 -54Z" fill="#7a1a12" stroke="#e0b04a" stroke-width="3"/>` +
    `<path d="M-50 -54 L50 -54 L50 40 L-50 40Z" fill="#f6dfa0"/><path d="M-50 -54 L-50 40 M-17 -54 L-17 40 M17 -54 L17 40 M50 -54 L50 40" stroke="#7a1a12" stroke-width="6"/>` +
    `<path d="M-30 -20 q30 -30 60 0 q-30 30 -60 0Z" fill="#c0392b" opacity="0.55"/>` +
    `<path d="M-58 40 L58 40 L46 56 L-46 56Z" fill="#7a1a12" stroke="#e0b04a" stroke-width="3"/>` +
    [-36, -12, 12, 36].map((dx) => `<path d="M${dx} 56 L${dx} 110" stroke="#c0392b" stroke-width="5"/><circle cx="${dx}" cy="58" r="5" fill="#e0b04a"/>`).join('') +
    `<ellipse cx="0" cy="-8" rx="90" ry="100" fill="#ffd27a" opacity="0.16" filter="url(#fNen)"/></g>`;
}
// bình sứ trắng lam cắm mẫu đơn
function binhSu(x, y, k = 1) {
  let s = `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><ellipse cx="0" cy="0" rx="62" ry="12" fill="#000" opacity="0.25"/>` +
    `<path d="M-30 -2 C-70 -60 -74 -150 -38 -200 C-30 -214 -22 -232 -24 -252 L24 -252 C22 -232 30 -214 38 -200 C74 -150 70 -60 30 -2Z" fill="#eef1f4" stroke="#9aa8b8" stroke-width="3"/>` +
    `<path d="M-60 -120 Q0 -96 60 -120 M-52 -70 Q0 -50 52 -70 M-36 -196 Q0 -186 36 -196" stroke="#2c4f9a" stroke-width="5" fill="none"/>` +
    `<path d="M-30 -150 q20 -26 40 -6 q16 -24 26 6 q-30 22 -66 0Z M-24 -100 q24 16 48 0" stroke="#2c4f9a" stroke-width="4" fill="#cdd9ee"/>` +
    `<path d="M-6 -252 C-30 -300 -70 -330 -100 -350 M4 -252 C20 -310 60 -340 90 -370 M0 -252 C-4 -310 6 -360 0 -400" stroke="#3e5a2a" stroke-width="5" fill="none"/>`;
  for (const [hx, hy, c] of [[-100, -352, '#e05a7a'], [90, -372, '#f3a0b8'], [0, -402, '#d63a5a'], [-50, -316, '#f6c6d2'], [48, -328, '#e05a7a']]) {
    s += `<g transform="translate(${hx} ${hy})">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-15" rx="13" ry="17" fill="${c}" stroke="#a02a48" stroke-width="1.2" transform="rotate(${a})"/>`).join('')}<circle r="9" fill="#f3d27a"/></g>`;
  }
  for (const [lx, ly, a] of [[-70, -330, -40], [60, -350, 30], [-20, -300, 10], [30, -290, -20]]) s += `<ellipse cx="${lx}" cy="${ly}" rx="22" ry="9" fill="#5e8a3e" transform="rotate(${a} ${lx} ${ly})"/>`;
  return s + `</g>`;
}
// lư đồng ba chân
function luDong(x, y, k = 1, t = 0) {
  let s = `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><ellipse cx="0" cy="4" rx="70" ry="12" fill="#000" opacity="0.3"/>` +
    `<path d="M-40 0 L-50 -40 M40 0 L50 -40 M0 4 L0 -36" stroke="#6a4a18" stroke-width="10"/>` +
    `<path d="M-64 -40 Q-66 -110 0 -112 Q66 -110 64 -40Z" fill="#8a6a22" stroke="#5a4012" stroke-width="3"/><path d="M-60 -70 Q0 -56 60 -70" stroke="#c9a03a" stroke-width="4" fill="none"/>` +
    `<rect x="-70" y="-120" width="140" height="12" rx="4" fill="#b8902e"/><path d="M-70 -118 q-16 -20 0 -36 M70 -118 q16 -20 0 -36" stroke="#8a6a22" stroke-width="8" fill="none"/>` +
    `<path d="M-30 -120 Q-30 -170 0 -176 Q30 -170 30 -120Z" fill="#8a6a22"/><circle cx="0" cy="-180" r="10" fill="#b8902e"/>`;
  for (let k2 = 0; k2 < 2; k2++) {
    let d = `M${-8 + k2 * 16} -180`;
    for (let i = 1; i <= 8; i++) d += ` L${f(-8 + k2 * 16 + Math.sin(t * 1.2 + i * 0.8 + k2 * 2) * (6 + i * 3))} ${-180 - i * 34}`;
    s += `<path d="${d}" stroke="#e6e0d6" stroke-width="${4 - k2}" fill="none" opacity="0.28" filter="url(#fKhoi)" stroke-linecap="round"/>`;
  }
  return s + `</g>`;
}
// xà nhà vẽ màu (dải trên)
function xaVe(mau1 = '#2a5a6a', mau2 = '#2a4f86', cao = 120) {
  let s = `<rect width="${W}" height="${cao}" fill="#1e3a3e"/>`;
  for (let i = 0; i < 9; i++) s += `<rect x="${i * 128 - 20}" y="${cao * 0.16}" width="110" height="${cao * 0.56}" rx="8" fill="${i % 2 ? mau1 : mau2}"/><path d="M${i * 128 + 8} ${cao * 0.44} q28 -22 56 0 q-28 22 -56 0Z" fill="#e0b04a" opacity="0.8"/>`;
  return s + `<rect y="${cao * 0.76}" width="${W}" height="8" fill="#e0b04a"/><rect y="${cao * 0.76 + 8}" width="${W}" height="${cao * 0.24 - 8}" fill="#7a1a12"/>`;
}

// ---------- Chính điện cung phi (ban ngày): bình phong, bảo tọa, cung đăng, bình sứ ----------
export function chinhDien(t, {toi = 0} = {}) {
  let s = `<defs>${mo('fNen', 26)}${mo('fKhoi', 6)}${mo('fNang', 40)}
    <linearGradient id="cdT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e2618"/><stop offset="1" stop-color="#3a160e"/></linearGradient>
    <linearGradient id="cdS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4030"/><stop offset="1" stop-color="#2a1c14"/></linearGradient>
    <linearGradient id="cdBP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4e8cc"/><stop offset="1" stop-color="#e2cfa6"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#cdT)"/>`;
  // vách cửa cấp phía sau: song gỗ, giấy dán sáng
  for (let i = 0; i < 7; i++) {
    const x = 20 + i * 150;
    s += `<rect x="${x}" y="170" width="140" height="660" fill="#4a1e12"/><rect x="${x + 10}" y="182" width="120" height="400" fill="#ecd7a8" opacity="0.92"/>`;
    for (let k = 1; k < 4; k++) s += `<line x1="${x + 10 + k * 30}" y1="182" x2="${x + 10 + k * 30}" y2="582" stroke="#6a2a18" stroke-width="4"/>`;
    for (let k = 1; k < 10; k++) s += `<line x1="${x + 10}" y1="${182 + k * 40}" x2="${x + 130}" y2="${182 + k * 40}" stroke="#6a2a18" stroke-width="4"/>`;
    s += `<rect x="${x + 10}" y="600" width="120" height="210" fill="#5a2414" stroke="#8a5a2a" stroke-width="3"/><rect x="${x + 28}" y="620" width="84" height="170" fill="none" stroke="#c9a03a" stroke-width="2" opacity="0.6"/>`;
  }
  s += xaVe('#2f6a72', '#7a3a5a');
  // nắng xiên từ trái
  s += `<path d="M0 160 L240 160 L760 1242 L240 1242Z" fill="#ffe6a8" opacity="0.1"/><path d="M0 420 L120 420 L520 1242 L200 1242Z" fill="#ffe6a8" opacity="0.07"/>`;
  // bình phong ba tấm sau bảo tọa
  s += `<path d="M290 830 L290 250 Q300 210 340 214 L740 214 Q780 210 790 250 L790 830Z" fill="#3b1f17"/>`;
  s += `<path d="M330 200 Q540 120 750 200 L740 222 Q540 150 340 222Z" fill="#3b1f17" stroke="#c9a03a" stroke-width="3"/>`;
  for (let i = 0; i < 3; i++) {
    const x = 306 + i * 160;
    s += `<rect x="${x}" y="240" width="148" height="560" fill="url(#cdBP)" stroke="#c9a03a" stroke-width="4"/>`;
  }
  // tranh trên bình phong: cành mai uốn và chim
  s += `<path d="M320 760 C380 640 420 600 470 560 C540 500 600 470 660 380 C690 330 720 300 770 270" stroke="#4a3426" stroke-width="10" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M470 560 C500 520 500 480 540 440 M600 470 C640 470 680 500 720 520 M420 600 C400 560 380 520 390 480" stroke="#4a3426" stroke-width="5" fill="none"/>`;
  for (const [x, y] of [[540, 440], [390, 480], [720, 520], [660, 380], [770, 270], [470, 560], [600, 470], [700, 320], [500, 510], [430, 590], [580, 420]]) s += hoa5(x, y, 9, '#e8899c', '#f3d27a');
  s += `<path d="M560 330 q20 -18 44 -6 q10 -12 22 -4 q-8 10 -20 12 q-22 16 -46 -2Z" fill="#3e5a7a"/><circle cx="618" cy="322" r="2.5" fill="#fff"/>`;
  s += `<path d="M330 790 q120 -40 230 -10 q110 30 210 -20" stroke="#9fb0a0" stroke-width="5" fill="none" opacity="0.5"/>`;
  // cột son hai bên
  for (const x of [60, 1020]) s += `<rect x="${x - 40}" y="120" width="80" height="${H - 120}" fill="#8e1b14"/><rect x="${x - 40}" y="120" width="22" height="${H - 120}" fill="#a8301f"/><rect x="${x + 30}" y="120" width="10" height="${H - 120}" fill="#5e100b"/><rect x="${x - 44}" y="150" width="88" height="20" fill="#e0b04a"/>`;
  // bậc bảo tọa
  s += `<path d="M230 830 L850 830 L880 872 L200 872Z" fill="#7a5a34"/><path d="M200 872 L880 872 L910 912 L170 912Z" fill="#5e4428"/><path d="M230 830 L850 830" stroke="#c9a03a" stroke-width="4"/><path d="M200 872 L880 872" stroke="#c9a03a" stroke-width="3"/>`;
  // sàn kim chuyên bóng
  s += `<rect y="912" width="${W}" height="${H - 912}" fill="url(#cdS)"/>`;
  for (let i = 0; i < 7; i++) { const y = 912 + i * i * 7 + i * 10; s += `<line x1="0" y1="${f(y)}" x2="${W}" y2="${f(y)}" stroke="#20150f" stroke-width="2"/>`; }
  for (let i = -9; i <= 9; i++) s += `<line x1="${540 + i * 60}" y1="912" x2="${540 + i * 170}" y2="${H}" stroke="#20150f" stroke-width="2"/>`;
  s += `<ellipse cx="420" cy="1080" rx="260" ry="60" fill="#ffe6a8" opacity="0.07" filter="url(#fNang)"/>`;
  // thảm đỏ trước bảo tọa
  s += `<path d="M380 912 L700 912 L760 1242 L320 1242Z" fill="#7a1a22" opacity="0.85"/><path d="M396 912 L684 912 L738 1242 L342 1242Z" fill="none" stroke="#c9a03a" stroke-width="4" opacity="0.7"/>`;
  // cung đăng, bình sứ, lư đồng
  s += cungDang(220, 330, 0.9, t, 0) + cungDang(860, 330, 0.9, t, 1.7);
  s += binhSu(160, 980, 0.95) + binhSu(920, 980, 0.95);
  if (toi > 0) s += `<rect width="${W}" height="${H}" fill="#1a0c08" opacity="${f(toi)}"/>`;
  return s;
}
// bảo tọa (sập có tựa chạm): vẽ TRƯỚC người; người ngồi đặt tại (x, y + 150k) với than.quy = 1; mép trước vẽ SAU bằng baoToaMep
export function baoToa(x, y, k = 1, dem = '#7a3a5a') {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${k})">` +
    `<path d="M-250 0 L-250 -250 Q-250 -300 -200 -300 L200 -300 Q250 -300 250 -250 L250 0Z" fill="#3b1f17" stroke="#c9a03a" stroke-width="5"/>` +
    `<path d="M-210 -20 L-210 -250 L210 -250 L210 -20Z" fill="#4e2a1c"/>` +
    [0, 1, 2, 3, 4].map((i) => `<rect x="${-196 + i * 80}" y="-236" width="66" height="200" fill="none" stroke="#c9a03a" stroke-width="2.5" opacity="0.7"/><circle cx="${-163 + i * 80}" cy="-136" r="16" fill="none" stroke="#c9a03a" stroke-width="2.5" opacity="0.7"/>`).join('') +
    `<path d="M-120 -300 Q0 -350 120 -300" fill="#3b1f17" stroke="#c9a03a" stroke-width="4"/>` +
    `<rect x="-230" y="-40" width="460" height="56" rx="14" fill="${dem}"/><rect x="-230" y="-40" width="460" height="14" rx="7" fill="#ffffff" opacity="0.15"/>` +
    `<rect x="-290" y="-150" width="44" height="160" rx="8" fill="#3b1f17" stroke="#c9a03a" stroke-width="3"/><rect x="246" y="-150" width="44" height="160" rx="8" fill="#3b1f17" stroke="#c9a03a" stroke-width="3"/></g>`;
}
export function baoToaMep(x, y, k = 1, dem = '#7a3a5a') {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><rect x="-300" y="14" width="600" height="60" fill="#3b1f17" stroke="#c9a03a" stroke-width="4"/>` +
    `<path d="M-200 74 q100 40 200 0 q100 40 200 0" stroke="#c9a03a" stroke-width="4" fill="none"/><path d="M-300 74 L-286 170 L-258 170 L-262 74 M300 74 L286 170 L258 170 L262 74" fill="#2e1810"/>` +
    `<rect x="-200" y="20" width="400" height="18" fill="${dem}" opacity="0.6"/></g>`;
}
// kỷ trà nhỏ có chén (đặt cạnh người ngồi)
export function kyTra(x, y, k = 1, nap = true) {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><rect x="-60" y="-70" width="120" height="14" rx="3" fill="#4a2a1c" stroke="#c9a03a" stroke-width="2"/><path d="M-50 -56 L-50 0 M50 -56 L50 0" stroke="#3b1f17" stroke-width="10"/>` +
    `<ellipse cx="0" cy="-72" rx="30" ry="7" fill="#f2efe6" stroke="#9aa8b8" stroke-width="2"/><path d="M-18 -74 Q-18 -100 0 -100 Q18 -100 18 -74Z" fill="#f2efe6" stroke="#9aa8b8" stroke-width="2"/>` +
    (nap ? `<path d="M-20 -100 Q0 -112 20 -100Z" fill="#f2efe6" stroke="#9aa8b8" stroke-width="2"/><circle cx="0" cy="-110" r="4" fill="#9aa8b8"/>` : '') + `</g>`;
}

// ---------- Khuê phòng tiểu thư (đêm): giường màn the, cửa sổ tròn, bàn trang điểm, gương đồng ----------
export function khuePhong(t, {dem = 1, long = false, tat = 0, guong = true} = {}) {
  let s = `<defs>${mo('fNen', 26)}${mo('fKhoi', 6)}${mo('fTrang', 30)}
    <linearGradient id="kpT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2c1e"/><stop offset="1" stop-color="#2e1a12"/></linearGradient>
    <linearGradient id="kpS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3020"/><stop offset="1" stop-color="#22150e"/></linearGradient>
    <radialGradient id="kpTr" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${long ? '#3a2a40' : '#c8d6ea'}"/><stop offset="1" stop-color="${long ? '#1a1220' : '#6f86a8'}"/></radialGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#kpT)"/>`;
  for (let i = 0; i < 12; i++) s += `<rect x="${i * 92}" y="0" width="86" height="840" fill="#3e2418" opacity="0.7"/>`;
  s += `<rect width="${W}" height="60" fill="#22140e"/><rect y="60" width="${W}" height="12" fill="#6b4a33"/>`;
  // giường màn the bên trái
  s += `<rect x="-20" y="150" width="380" height="700" fill="#2a1810"/><path d="M-20 150 L360 150 L360 190 L-20 190Z" fill="#5a2a1c" stroke="#c9a03a" stroke-width="3"/>`;
  s += `<rect x="0" y="560" width="340" height="120" fill="#c98a8a"/><rect x="0" y="560" width="340" height="24" fill="#e2b0a8"/><rect x="-20" y="680" width="380" height="60" fill="#4a2a1c"/>`;
  for (let i = 0; i < 7; i++) s += `<path d="M${-10 + i * 56} 190 Q${10 + i * 56 + Math.sin(t * 0.7 + i) * 6} 480 ${-4 + i * 56} 760" stroke="#f3dbe0" stroke-width="30" fill="none" opacity="${i === 3 || i === 4 ? 0.06 : 0.22}"/>`;
  s += `<path d="M0 190 Q60 420 20 760 L-20 760 L-20 190Z M340 190 Q270 420 320 760 L360 760 L360 190Z" fill="#f3dbe0" opacity="0.35"/>`;
  s += `<path d="M30 300 q30 40 0 80 M320 300 q-30 40 0 80" stroke="#c0392b" stroke-width="6" fill="none"/><circle cx="30" cy="388" r="8" fill="#e0b04a"/><circle cx="320" cy="388" r="8" fill="#e0b04a"/>`;
  // cửa sổ tròn giữa: trăng (hoặc đèn lồng đỏ hỉ sự ngoài sân)
  s += `<circle cx="540" cy="330" r="150" fill="#2a1810"/><circle cx="540" cy="330" r="132" fill="url(#kpTr)"/>`;
  if (long) {
    for (const [x, y, sd] of [[470, 300, 0], [600, 280, 1.3], [540, 380, 2.2]]) s += denLongDo(x, y, 0.55, t, sd, '#c0392b', 1);
  } else s += `<circle cx="590" cy="280" r="34" fill="#f4f6fa" opacity="0.9"/><circle cx="590" cy="280" r="70" fill="#f4f6fa" opacity="0.2" filter="url(#fTrang)"/>`;
  s += `<path d="M430 400 q30 -60 80 -40 M520 200 q20 60 -10 120 M650 380 q-40 -30 -60 10" stroke="#2a1810" stroke-width="5" fill="none"/>`;
  for (let i = -3; i <= 3; i++) s += `<line x1="${540 + i * 38}" y1="${330 - Math.sqrt(132 * 132 - (i * 38) ** 2)}" x2="${540 + i * 38}" y2="${330 + Math.sqrt(132 * 132 - (i * 38) ** 2)}" stroke="#2a1810" stroke-width="4" opacity="0.8"/>`;
  s += `<circle cx="540" cy="330" r="132" fill="none" stroke="#6b4a33" stroke-width="10"/>`;
  s += `<path d="M420 430 L330 1242 L520 1242 L660 430Z" fill="${long ? '#ff8a5a' : '#c8d6ea'}" opacity="${long ? 0.05 : 0.06}"/>`;
  // tranh treo bên phải
  s += `<rect x="820" y="140" width="150" height="380" fill="#efe2c4" stroke="#6b4a33" stroke-width="6"/><path d="M850 470 q30 -80 60 -120 q20 -40 40 -80 M880 380 q-20 -30 -10 -60" stroke="#4a3426" stroke-width="4" fill="none"/>` +
    [[910, 350], [940, 290], [870, 330], [900, 420]].map(([x, y]) => hoa5(x, y, 6, '#d98a9c', '#f3d27a')).join('') + `<rect x="810" y="130" width="170" height="14" fill="#6b4a33"/>`;
  // sàn gỗ + thảm
  s += `<rect y="840" width="${W}" height="${H - 840}" fill="url(#kpS)"/>`;
  for (let i = 0; i < 7; i++) { const y = 840 + i * i * 7 + i * 10; s += `<line x1="0" y1="${f(y)}" x2="${W}" y2="${f(y)}" stroke="#1a0f0a" stroke-width="2"/>`; }
  s += `<path d="M260 930 L820 930 L900 1242 L180 1242Z" fill="#6e2a2a" opacity="0.8"/><path d="M280 946 L800 946 L874 1230 L206 1230Z" fill="none" stroke="#c9a03a" stroke-width="4" opacity="0.6"/>`;
  // bàn trang điểm + gương đồng bên phải
  s += `<rect x="640" y="760" width="420" height="22" rx="4" fill="#5a3020" stroke="#c9a03a" stroke-width="2"/><rect x="660" y="782" width="380" height="120" fill="#4a2618"/>` +
    `<rect x="676" y="796" width="168" height="90" fill="none" stroke="#c9a03a" stroke-width="2" opacity="0.7"/><rect x="856" y="796" width="168" height="90" fill="none" stroke="#c9a03a" stroke-width="2" opacity="0.7"/><circle cx="760" cy="840" r="6" fill="#c9a03a"/><circle cx="940" cy="840" r="6" fill="#c9a03a"/>`;
  if (guong) s += guongDong(850, 600, 120);
  // hộp phấn, lọ hoa nhỏ trên bàn
  s += `<rect x="690" y="728" width="70" height="34" rx="6" fill="#7a2a2a" stroke="#e0b04a" stroke-width="2"/><ellipse cx="1000" cy="760" rx="18" ry="6" fill="#8aa8c8"/><path d="M988 760 q-6 -40 12 -54 q18 14 12 54Z" fill="#cfe0ee"/><path d="M1000 706 q-10 -30 -24 -40 M1000 706 q8 -34 24 -44" stroke="#3e5a2a" stroke-width="3" fill="none"/>` + hoa5(976, 666, 7, '#f6c6d2', '#e0b04a') + hoa5(1024, 662, 7, '#f6c6d2', '#e0b04a');
  s += nenSang(670, 650, t, 76, 1, 1, tat) + nenSang(1030, 650, t, 76, 1, 2.4, tat);
  // ánh sáng chung theo độ tối
  const toi = Math.min(0.72, 0.12 * dem + tat * 0.4);
  if (toi > 0) s += `<rect width="${W}" height="${H}" fill="#0a0506" opacity="${f(toi)}"/>`;
  if (tat < 1) s += `<ellipse cx="850" cy="680" rx="420" ry="360" fill="#ffb25a" opacity="${f(0.1 * (1 - tat))}" filter="url(#fNen)"/>`;
  return s;
}
// gương đồng tròn trên giá; inner: nội dung phản chiếu (toạ độ gốc là tâm gương)
export function guongDong(x, y, r = 120, inner = '') {
  const id = `gd${Math.round(x)}_${Math.round(y)}_${Math.round(r)}`;
  return `<g transform="translate(${f(x)} ${f(y)})"><defs><clipPath id="${id}"><circle r="${f(r * 0.88)}"/></clipPath>` +
    `<radialGradient id="${id}g" cx="0.38" cy="0.32" r="0.8"><stop offset="0" stop-color="#e9cf8a"/><stop offset="0.6" stop-color="#b08a3a"/><stop offset="1" stop-color="#6a4a1a"/></radialGradient></defs>` +
    `<path d="M${f(-r * 0.5)} ${f(r * 1.3)} L${f(r * 0.5)} ${f(r * 1.3)} L${f(r * 0.18)} ${f(r * 0.86)} L${f(-r * 0.18)} ${f(r * 0.86)}Z" fill="#4a2a1c" stroke="#c9a03a" stroke-width="3"/>` +
    `<path d="M${f(-r * 1.08)} 0 A${f(r * 1.08)} ${f(r * 1.08)} 0 0 1 ${f(r * 1.08)} 0" fill="none" stroke="#4a2a1c" stroke-width="${f(r * 0.12)}"/>` +
    `<circle r="${f(r)}" fill="#5a3a1a" stroke="#c9a03a" stroke-width="${f(r * 0.05)}"/><circle r="${f(r * 0.88)}" fill="url(#${id}g)"/>` +
    `<g clip-path="url(#${id})">${inner}<rect x="${f(-r)}" y="${f(-r)}" width="${f(2 * r)}" height="${f(2 * r)}" fill="#c9a050" opacity="0.28"/></g>` +
    `<path d="M${f(-r * 0.6)} ${f(-r * 0.5)} Q${f(-r * 0.3)} ${f(-r * 0.75)} ${f(r * 0.1)} ${f(-r * 0.78)}" stroke="#fff3c8" stroke-width="${f(r * 0.05)}" fill="none" opacity="0.5"/></g>`;
}

// ---------- Sân phủ quan (tứ hợp viện), ban ngày: chính phòng ngói xám, bậc đá, chậu cây ----------
export function sanPhu(t, {long = false, toi = 0, cung = false} = {}) {
  const NG = cung ? ['#c99a2a', '#a87a1a', '#7a5410'] : ['#5a5f64', '#474c51', '#3a3e42'];
  let s = `<defs>${mo('fNen', 26)}${mo('fKhoi', 6)}
    <linearGradient id="spTr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9e2e6"/><stop offset="1" stop-color="#f1ead8"/></linearGradient>
    <linearGradient id="spS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a49e92"/><stop offset="1" stop-color="#77726a"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#spTr)"/>`;
  s += `<path d="M-20 200 Q300 150 540 170 Q800 150 1100 196 L1100 260 L-20 260Z" fill="#b9c4c4" opacity="0.6"/>`;
  // mái chính phòng: ngói xám, đầu đao
  s += `<path d="M-60 300 Q540 200 1140 300 L1140 360 L-60 360Z" fill="${NG[0]}"/>`;
  for (let i = 0; i < 42; i++) s += `<path d="M${i * 30 - 50} ${f(302 - Math.sin((i / 41) * Math.PI) * 64)} L${i * 30 - 50} 360" stroke="${NG[1]}" stroke-width="7"/>`;
  s += `<path d="M-60 296 Q540 196 1140 296" stroke="${NG[2]}" stroke-width="14" fill="none"/><path d="M-60 296 q-14 -30 26 -40 M1140 296 q14 -30 -26 -40" stroke="${NG[2]}" stroke-width="12" fill="none"/>`;
  // xà, hoành phi
  s += `<rect x="0" y="360" width="${W}" height="44" fill="#6e2a1c"/><rect x="0" y="360" width="${W}" height="10" fill="#8a3a24"/>`;
  for (let i = 0; i < 9; i++) s += `<rect x="${i * 128 - 10}" y="372" width="100" height="24" rx="6" fill="${i % 2 ? '#2f6a72' : '#2a4f86'}" opacity="0.9"/>`;
  s += `<rect x="420" y="410" width="240" height="84" fill="#2a1a12" stroke="#c9a03a" stroke-width="6"/><rect x="434" y="422" width="212" height="60" fill="#3a2418"/>` +
    [0, 1, 2].map((i) => `<path d="M${470 + i * 70} 436 v32 M${458 + i * 70} 450 h24" stroke="#e0b04a" stroke-width="6" opacity="0.85"/>`).join('');
  // cột + cửa chấn song chính phòng
  s += `<rect x="0" y="404" width="${W}" height="370" fill="${cung ? '#7a1c14' : '#4a2a1c'}"/>`;
  for (let i = 0; i < 5; i++) {
    const x = 40 + i * 210, w = 180;
    if (i === 2) { s += `<rect x="${x}" y="500" width="${w}" height="274" fill="#1c100a"/><rect x="${x + 6}" y="500" width="${w / 2 - 8}" height="274" fill="#6e2a1c" opacity="0.6"/>`; continue; }
    s += `<rect x="${x}" y="420" width="${w}" height="354" fill="#d8c7a4"/>`;
    for (let k = 1; k < 6; k++) s += `<line x1="${x + k * 30}" y1="420" x2="${x + k * 30}" y2="660" stroke="#7a3a22" stroke-width="3"/>`;
    for (let k = 1; k < 8; k++) s += `<line x1="${x}" y1="${420 + k * 30}" x2="${x + w}" y2="${420 + k * 30}" stroke="#7a3a22" stroke-width="3"/>`;
    s += `<rect x="${x}" y="660" width="${w}" height="114" fill="#6e2a1c"/><rect x="${x}" y="420" width="${w}" height="354" fill="none" stroke="#5a2414" stroke-width="7"/>`;
  }
  for (let i = 0; i <= 5; i++) { const x = 25 + i * 210; s += `<rect x="${x - 18}" y="404" width="36" height="400" fill="#8e1b14"/><rect x="${x - 18}" y="404" width="10" height="400" fill="#a8301f"/>`; }
  if (long) for (const [x, sd] of [[130, 0], [340, 1], [740, 2], [950, 3]]) s += denLongDo(x, 500, 1.1, t, sd);
  // bậc đá
  s += cung ? `<path d="M-20 774 L1100 774 L1100 800 L-20 800Z" fill="#e4e0d8"/><path d="M200 800 L880 800 L910 836 L170 836Z" fill="#d6d2c8"/><path d="M170 836 L910 836 L940 872 L140 872Z" fill="#c8c4ba"/>` +
    [140, 300, 460, 620, 780, 940].map((x) => `<rect x="${x - 8}" y="744" width="16" height="30" fill="#e8e4dc" stroke="#a8a49a" stroke-width="2"/><circle cx="${x}" cy="740" r="10" fill="#e8e4dc" stroke="#a8a49a" stroke-width="2"/>`).join('') + `<rect x="-20" y="756" width="1120" height="10" fill="#e8e4dc" stroke="#a8a49a" stroke-width="2"/>`
    : `<path d="M-20 774 L1100 774 L1100 800 L-20 800Z" fill="#b5ae9e"/><path d="M200 800 L880 800 L910 836 L170 836Z" fill="#a8a192"/><path d="M170 836 L910 836 L940 872 L140 872Z" fill="#9a9384"/>`;
  s += `<path d="M-20 800 L200 800 L170 836 L140 872 L-20 872Z M1100 800 L880 800 L910 836 L940 872 L1100 872Z" fill="#8a8476"/>`;
  // sân gạch
  s += `<rect y="872" width="${W}" height="${H - 872}" fill="url(#spS)"/>`;
  for (let i = 0; i < 7; i++) { const y = 872 + i * i * 7 + i * 11; s += `<line x1="0" y1="${f(y)}" x2="${W}" y2="${f(y)}" stroke="#5e5a52" stroke-width="2"/>`; }
  for (let i = -9; i <= 9; i++) s += `<line x1="${540 + i * 50}" y1="872" x2="${540 + i * 160}" y2="${H}" stroke="#5e5a52" stroke-width="2"/>`;
  s += `<path d="M440 872 L640 872 L700 1242 L380 1242Z" fill="#c8c1b0" opacity="0.35"/>`;
  // chậu lựu hai bên
  if (cung) for (const x of [90, 990]) {        // chum đồng giữ nước chữa cháy
    s += `<ellipse cx="${x}" cy="1070" rx="96" ry="16" fill="#000" opacity="0.25"/><path d="M${x - 92} 940 Q${x - 104} 1010 ${x - 64} 1066 L${x + 64} 1066 Q${x + 104} 1010 ${x + 92} 940Z" fill="#7a5a1e" stroke="#4a3410" stroke-width="4"/>` +
      `<ellipse cx="${x}" cy="940" rx="94" ry="18" fill="#5a4010" stroke="#b8902e" stroke-width="5"/><path d="M${x - 96} 990 q96 22 192 0" stroke="#b8902e" stroke-width="5" fill="none"/>` +
      `<circle cx="${x - 70}" cy="975" r="12" fill="none" stroke="#b8902e" stroke-width="5"/><circle cx="${x + 70}" cy="975" r="12" fill="none" stroke="#b8902e" stroke-width="5"/>`;
  }
  else for (const [x, lat] of [[90, 1], [990, -1]]) {
    s += `<path d="M${x - 70} 960 L${x + 70} 960 L${x + 54} 1060 L${x - 54} 1060Z" fill="#4a5a6a" stroke="#2e3a46" stroke-width="3"/><rect x="${x - 76}" y="950" width="152" height="18" fill="#5e6e7e"/>`;
    s += `<path d="M${x} 952 C${x + lat * 10} 880 ${x - lat * 20} 820 ${x} 760" stroke="#4a3426" stroke-width="14" fill="none"/>`;
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 30 + (i * 23) % 70; s += `<circle cx="${f(x + Math.cos(a) * r)}" cy="${f(740 + Math.sin(a) * r * 0.7)}" r="${26 + (i % 3) * 6}" fill="${['#4e7a3a', '#5e8a42', '#3e6a30'][i % 3]}"/>`; }
    for (let i = 0; i < 6; i++) { const a = i * 1.9, r = 40 + (i * 29) % 50; s += `<circle cx="${f(x + Math.cos(a) * r)}" cy="${f(740 + Math.sin(a) * r * 0.7)}" r="8" fill="#d63a2a"/>`; }
  }
  if (toi > 0) s += `<rect width="${W}" height="${H}" fill="#1a1010" opacity="${f(toi)}"/>`;
  return s;
}
// hương án nhận thánh chỉ: bàn phủ khăn vàng, lư, đôi nến, mâm quả
export function huongAn(x, y, k = 1, t = 0) {
  let s = `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><ellipse cx="0" cy="8" rx="200" ry="20" fill="#000" opacity="0.25"/>` +
    `<rect x="-180" y="-150" width="360" height="22" fill="#5a2a1c"/><path d="M-170 -128 L-170 0 M170 -128 L170 0" stroke="#3b1f17" stroke-width="16"/>` +
    `<path d="M-186 -150 L186 -150 L176 -20 L-176 -20Z" fill="#e8b830"/><path d="M-176 -40 L176 -40" stroke="#c0392b" stroke-width="8"/>` +
    `<path d="M-120 -120 q40 -24 80 0 q40 24 80 0 q40 -24 80 0" stroke="#c98a1a" stroke-width="5" fill="none"/><circle cx="0" cy="-90" r="22" fill="none" stroke="#c98a1a" stroke-width="5"/>`;
  s += `<path d="M-40 -152 Q-40 -196 0 -198 Q40 -196 40 -152Z" fill="#8a6a22" stroke="#5a4012" stroke-width="2"/><rect x="-46" y="-204" width="92" height="10" fill="#b8902e"/>`;
  for (const dx of [-8, 0, 8]) s += `<line x1="${dx}" y1="-204" x2="${dx * 1.4}" y2="-236" stroke="#8a3a1a" stroke-width="2"/><circle cx="${dx * 1.4}" cy="-237" r="2.4" fill="#ff8a3a"/>`;
  for (let k2 = 0; k2 < 2; k2++) {
    let d = `M${-6 + k2 * 12} -238`;
    for (let i = 1; i <= 8; i++) d += ` L${f(-6 + k2 * 12 + Math.sin(t * 1.3 + i * 0.7 + k2 * 2) * (5 + i * 3))} ${-238 - i * 30}`;
    s += `<path d="${d}" stroke="#e6e0d6" stroke-width="${4 - k2}" fill="none" opacity="0.3" filter="url(#fKhoi)" stroke-linecap="round"/>`;
  }
  s += nenSang(-120, -230, t, 64, 1, 1) + nenSang(120, -230, t, 64, 1, 2);
  s += `<ellipse cx="-70" cy="-156" rx="30" ry="8" fill="#d9d2c8"/><circle cx="-80" cy="-168" r="11" fill="#e8742a"/><circle cx="-62" cy="-170" r="11" fill="#f09a3a"/><circle cx="-70" cy="-182" r="10" fill="#e8742a"/>`;
  s += `<ellipse cx="70" cy="-156" rx="30" ry="8" fill="#d9d2c8"/><circle cx="62" cy="-168" r="10" fill="#c0392b"/><circle cx="80" cy="-168" r="10" fill="#d0463a"/><circle cx="71" cy="-180" r="10" fill="#c0392b"/>`;
  return s + `</g>`;
}
// thánh chỉ lụa vàng: mo = 0 cuộn tròn, 1 mở hết (ngang). Gốc toạ độ: giữa trục.
export function thanhChi(x, y, k = 1, mo = 0, rot = 0) {
  const w = 30 + mo * 330;
  let s = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${k})">`;
  if (mo > 0.05) {
    s += `<rect x="${f(-w / 2)}" y="-70" width="${f(w)}" height="140" fill="#f1c232" stroke="#b8860b" stroke-width="3"/>`;
    s += `<rect x="${f(-w / 2 + 8)}" y="-60" width="${f(w - 16)}" height="120" fill="none" stroke="#c98a1a" stroke-width="3"/>`;
    for (let i = 0; i < Math.floor((w - 40) / 26); i++) s += `<path d="M${f(w / 2 - 34 - i * 26)} -44 v${70 + (i % 3) * 10}" stroke="#3a2a18" stroke-width="5" stroke-dasharray="9 5" opacity="0.65"/>`;
    if (mo > 0.6) s += `<rect x="${f(-w / 2 + 30)}" y="10" width="34" height="34" fill="#b3261e" opacity="0.85"/>`;
    s += `<path d="M${f(-w / 2 + 12)} -60 q14 30 0 60 q-14 30 0 60 M${f(w / 2 - 12)} -60 q-14 30 0 60 q14 30 0 60" stroke="#e8742a" stroke-width="3" fill="none" opacity="0.7"/>`;
  }
  for (const sx of mo > 0.05 ? [-w / 2, w / 2] : [0]) s += `<rect x="${f(sx - 14)}" y="-80" width="28" height="160" rx="12" fill="#e8b830" stroke="#8a6a14" stroke-width="3"/><rect x="${f(sx - 8)}" y="-92" width="16" height="184" rx="6" fill="#5a3a1a"/>`;
  return s + `</g>`;
}
// vòng ngọc xanh
export function vongNgoc(x, y, k = 1, rot = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${k})"><ellipse rx="34" ry="14" fill="none" stroke="#2f7a5a" stroke-width="10"/><ellipse rx="34" ry="14" fill="none" stroke="#7fc9a4" stroke-width="3" opacity="0.7" stroke-dasharray="20 30"/></g>`;
}
// hộp gỗ cũ, mo 0..1 nắp mở
export function hopGo(x, y, k = 1, mo = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><rect x="-70" y="-50" width="140" height="56" fill="#5a3a22" stroke="#2a1a10" stroke-width="3"/><rect x="-62" y="-42" width="124" height="40" fill="none" stroke="#8a6a3a" stroke-width="2"/>` +
    `<rect x="-10" y="-34" width="20" height="16" fill="#b8902e"/>` + (mo > 0.05 ? `<rect x="-66" y="-46" width="132" height="10" fill="#2a1a10"/><path d="M-70 -50 L70 -50 L${f(70 - 10 * mo)} ${f(-50 - 70 * mo)} L${f(-70 + 10 * mo)} ${f(-50 - 70 * mo)}Z" fill="#6a4a2a" stroke="#2a1a10" stroke-width="3"/>` :
    `<path d="M-74 -50 L74 -50 L70 -70 L-70 -70Z" fill="#6a4a2a" stroke="#2a1a10" stroke-width="3"/>`) + `</g>`;
}
// chồng sách / sách rơi
export function sach(x, y, k = 1, rot = 0, mau = '#3a5a8a') {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${k})"><rect x="-40" y="-12" width="80" height="24" fill="#efe6d2" stroke="#8a7a5a" stroke-width="2"/><rect x="-42" y="-14" width="84" height="8" fill="${mau}"/><rect x="-42" y="6" width="84" height="8" fill="${mau}"/><path d="M-30 -2 h60" stroke="#c9b98a" stroke-width="2"/></g>`;
}
// xích đu treo dưới cành: (x, yCanh) điểm treo, seat ở y; lắc theo góc
export function xichDu(x, yCanh, y, goc = 0, ngoi = '') {
  return `<g transform="rotate(${f(goc)} ${f(x)} ${f(yCanh)})"><line x1="${x - 70}" y1="${yCanh}" x2="${x - 70}" y2="${y}" stroke="#7a5a3a" stroke-width="5"/><line x1="${x + 70}" y1="${yCanh}" x2="${x + 70}" y2="${y}" stroke="#7a5a3a" stroke-width="5"/>${ngoi}` +
    `<rect x="${x - 92}" y="${y - 4}" width="184" height="20" rx="5" fill="#8a5a34" stroke="#4a2a1a" stroke-width="3"/><path d="M${x - 70} ${y - 40} q-10 20 0 36 M${x + 70} ${y - 40} q10 20 0 36" stroke="#e8899c" stroke-width="4" fill="none"/></g>`;
}

// ---------- Phố kinh thành ban ngày: hai dãy hiệu buôn, cờ hiệu, cổng thành xa ----------
export function phoKinh(t, {bui = 0} = {}) {
  let s = `<defs>${mo('fNen', 26)}${mo('fXa', 3)}
    <linearGradient id="pkTr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bcd2e0"/><stop offset="1" stop-color="#f2e6cc"/></linearGradient>
    <linearGradient id="pkD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8a684"/><stop offset="1" stop-color="#8a7656"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#pkTr)"/>`;
  for (const [x, y, r] of [[200, 110, 60], [780, 80, 80], [960, 140, 44]]) s += `<ellipse cx="${x}" cy="${y}" rx="${r * 1.8}" ry="${r * 0.42}" fill="#fbf6ea" opacity="0.8"/>`;
  // cổng thành xa (lầu hai tầng mái)
  s += `<g filter="url(#fXa)" opacity="0.92"><rect x="330" y="420" width="420" height="200" fill="#8a8478"/><path d="M500 620 L500 520 Q540 480 580 520 L580 620Z" fill="#3a3430"/>`;
  s += `<rect x="380" y="360" width="320" height="62" fill="#8e2a1e"/><path d="M340 362 Q540 320 740 362 L720 340 Q540 296 360 340Z" fill="#4a4e52"/>`;
  s += `<rect x="420" y="296" width="240" height="46" fill="#8e2a1e"/><path d="M390 300 Q540 256 690 300 L672 278 Q540 236 408 278Z" fill="#4a4e52"/>`;
  for (let i = 0; i < 9; i++) s += `<rect x="${388 + i * 36}" y="372" width="16" height="40" fill="#5a1a12"/>`;
  s += `<path d="M330 420 L750 420" stroke="#6a645a" stroke-width="10"/></g>`;
  // mặt đường phối cảnh
  s += `<path d="M470 600 L610 600 L1180 ${H} L-100 ${H}Z" fill="url(#pkD)"/>`;
  for (let i = 0; i < 9; i++) { const y = 600 + i * i * 8 + i * 14; s += `<line x1="${f(540 - (y - 600) * 1.06 - 70)}" y1="${f(y)}" x2="${f(540 + (y - 600) * 1.06 + 70)}" y2="${f(y)}" stroke="#7a6848" stroke-width="2" opacity="0.6"/>`; }
  s += `<path d="M520 600 L560 600 L700 ${H} L380 ${H}Z" fill="#c9b894" opacity="0.4"/>`;
  // hai dãy hiệu buôn: vẽ từ xa tới gần
  const day = (ben) => {
    let d = '';
    for (let i = 5; i >= 0; i--) {
      const sc = 0.32 + i * 0.16, x0 = ben < 0 ? 470 - 90 * i - 120 * sc * (i > 3 ? 1.4 : 1) : 610 + 90 * i, w = 150 * sc + 40 * i;
      const yb = 600 + i * 95 + 40, ht = 360 * sc + 40 * i;
      const xl = ben < 0 ? x0 - w : x0, mai = ['#55595e', '#4e5257', '#5a5e62'][i % 3], go = ['#6e3a22', '#7a4a2a', '#5e2e1a'][i % 3];
      d += `<rect x="${f(xl)}" y="${f(yb - ht)}" width="${f(w)}" height="${f(ht)}" fill="${go}"/>`;
      d += `<rect x="${f(xl + w * 0.08)}" y="${f(yb - ht * 0.72)}" width="${f(w * 0.84)}" height="${f(ht * 0.6)}" fill="#2a1a12"/>`;
      d += `<rect x="${f(xl + w * 0.12)}" y="${f(yb - ht * 0.7)}" width="${f(w * 0.36)}" height="${f(ht * 0.4)}" fill="#d8c7a4" opacity="0.85"/>`;
      d += `<path d="M${f(xl - w * 0.08)} ${f(yb - ht)} L${f(xl + w * 1.08)} ${f(yb - ht)} L${f(xl + w * 0.96)} ${f(yb - ht - ht * 0.2)} L${f(xl + w * 0.04)} ${f(yb - ht - ht * 0.2)}Z" fill="${mai}"/>`;
      d += `<rect x="${f(xl)}" y="${f(yb - ht * 0.84)}" width="${f(w)}" height="${f(ht * 0.09)}" fill="#2a1a12"/><rect x="${f(xl + w * 0.22)}" y="${f(yb - ht * 0.83)}" width="${f(w * 0.56)}" height="${f(ht * 0.07)}" fill="#c9a03a" opacity="0.8"/>`;
      // cờ hiệu dọc phấp phới
      const cx = ben < 0 ? xl + w + 10 * sc : xl - 10 * sc, ph = Math.sin(t * 2.2 + i) * 6 * sc, cc = ['#c0392b', '#2f5fa8', '#e0b04a', '#3e7a4a', '#c0392b', '#8a3a7a'][i];
      d += `<line x1="${f(cx)}" y1="${f(yb - ht * 1.05)}" x2="${f(cx)}" y2="${f(yb - ht * 0.3)}" stroke="#3a2a1a" stroke-width="${f(5 * sc + 1)}"/>`;
      d += `<path d="M${f(cx)} ${f(yb - ht)} L${f(cx - ben * 60 * sc + ph)} ${f(yb - ht + 4)} L${f(cx - ben * 56 * sc + ph * 1.2)} ${f(yb - ht * 0.45)} L${f(cx - ben * 30 * sc + ph)} ${f(yb - ht * 0.38)} L${f(cx)} ${f(yb - ht * 0.45)}Z" fill="${cc}"/>`;
      d += `<circle cx="${f(cx - ben * 30 * sc + ph)}" cy="${f(yb - ht * 0.72)}" r="${f(12 * sc + 2)}" fill="#f4ead8" opacity="0.85"/>`;
      d += denLongDo(ben < 0 ? xl + w * 0.5 : xl + w * 0.5, yb - ht * 0.88 + 40 * sc, 0.45 + sc * 0.5, t, i, '#c0392b', 0.6);
      // mái hiên vải trước cửa
      d += `<path d="M${f(xl)} ${f(yb - ht * 0.5)} L${f(xl + w)} ${f(yb - ht * 0.5)} L${f(xl + w + ben * 30 * sc)} ${f(yb - ht * 0.36)} L${f(xl + ben * 30 * sc)} ${f(yb - ht * 0.36)}Z" fill="${['#c9b07a', '#d6c49a', '#b89a6a'][i % 3]}" opacity="0.9"/>`;
    }
    return d;
  };
  s += day(-1) + day(1);
  // người qua lại phía xa (bóng nhỏ)
  for (let i = 0; i < 10; i++) {
    const p = (t * (0.012 + (i % 4) * 0.004) + i * 0.17) % 1, ben = i % 2 ? 1 : -1, yy = 640 + ((i * 37) % 120), sc = 0.18 + (yy - 600) / 900;
    const xx = 540 + ben * (40 + (yy - 600) * 0.7) + (p - 0.5) * 60 * ben;
    const c = ['#3a4a6a', '#6a3a2a', '#4a5a3a', '#7a6a4a', '#2a3a4a'][i % 5];
    s += `<g transform="translate(${f(xx)} ${f(yy)}) scale(${f(sc)})"><ellipse cx="0" cy="0" rx="30" ry="6" fill="#000" opacity="0.2"/><path d="M-22 0 L-18 -110 Q0 -124 18 -110 L22 0Z" fill="${c}"/><circle cx="0" cy="-134" r="20" fill="#e2b88e"/><path d="M-20 -140 Q0 -164 20 -140Z" fill="#1a1414"/></g>`;
  }
  if (bui > 0) for (let i = 0; i < 40; i++) { const x = (i * 137) % 1080, y = 900 + ((i * 71) % 340) - (t * 30 + i * 13) % 120; s += `<circle cx="${x}" cy="${f(y)}" r="${3 + (i % 4) * 2}" fill="#d8c8a0" opacity="${f(0.25 * bui)}"/>`; }
  return s;
}
// xe ngựa có mui (xe nhà quan): rèm vén theo vem 0..1. Gốc: giữa trục bánh trên mặt đất.
export function xeMui(x, y, k = 1, vem = 0, {lat = false, mau = '#2f4f6a'} = {}) {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${lat ? -k : k} ${k})"><ellipse cx="0" cy="0" rx="200" ry="20" fill="#000" opacity="0.25"/>` +
    `<path d="M-170 -100 L170 -100 L170 -310 Q0 -360 -170 -310Z" fill="${mau}" stroke="#1a2a3a" stroke-width="4"/><path d="M-180 -312 Q0 -376 180 -312" stroke="#1a2a3a" stroke-width="12" fill="none"/>` +
    `<rect x="-90" y="-280" width="150" height="150" fill="#1a1410"/><rect x="${f(-90 + 150 * vem * 0.75)}" y="-280" width="${f(150 * (1 - vem * 0.75))}" height="150" fill="#b8a070"/>` +
    `<path d="M-90 -280 h150" stroke="#c9a03a" stroke-width="6"/><rect x="-180" y="-110" width="360" height="22" fill="#4a2a1a"/>` +
    `<path d="M170 -100 L330 -60" stroke="#4a2a1a" stroke-width="10"/>` +
    `<circle cx="-60" cy="-56" r="56" fill="none" stroke="#3a2418" stroke-width="12"/>` + [0, 45, 90, 135].map((a) => `<line x1="-60" y1="-56" x2="${f(-60 + Math.cos(a * Math.PI / 180) * 56)}" y2="${f(-56 + Math.sin(a * Math.PI / 180) * 56)}" stroke="#3a2418" stroke-width="5"/><line x1="-60" y1="-56" x2="${f(-60 - Math.cos(a * Math.PI / 180) * 56)}" y2="${f(-56 - Math.sin(a * Math.PI / 180) * 56)}" stroke="#3a2418" stroke-width="5"/>`).join('') + `</g>`;
}
// xe hàng (thùng gỗ chất bao), bị kéo lệch: lech = độ nghiêng
export function xeHang(x, y, k = 1, lech = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(lech)}) scale(${k})"><ellipse cx="0" cy="0" rx="170" ry="16" fill="#000" opacity="0.22"/>` +
    `<path d="M-160 -110 L150 -110 L150 -60 L-160 -60Z" fill="#7a5a3a" stroke="#3a2418" stroke-width="4"/>` +
    [[-120, '#d8c7a4'], [-50, '#c9b48a'], [20, '#d8c7a4'], [90, '#bfa878']].map(([bx, c]) => `<ellipse cx="${bx}" cy="-140" rx="40" ry="34" fill="${c}" stroke="#8a7656" stroke-width="2"/>`).join('') +
    `<path d="M150 -80 L300 -40" stroke="#3a2418" stroke-width="9"/><circle cx="-60" cy="-46" r="46" fill="none" stroke="#3a2418" stroke-width="11"/><circle cx="-60" cy="-46" r="8" fill="#3a2418"/></g>`;
}

// ---------- Thư phòng quan lại (đêm): giá sách, câu đối thư pháp, cửa sổ nhìn ra đèn lồng ----------
export function thuPhong(t, {dem = 1.6, long = true} = {}) {
  let s = `<defs>${mo('fNen', 26)}${mo('fKhoi', 6)}
    <linearGradient id="tpT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3e2a1c"/><stop offset="1" stop-color="#2a1c12"/></linearGradient>
    <linearGradient id="tpS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2618"/><stop offset="1" stop-color="#1c120c"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#tpT)"/><rect width="${W}" height="56" fill="#1e140e"/><rect y="56" width="${W}" height="12" fill="#6b4a33"/>`;
  // giá sách bên trái
  s += `<rect x="20" y="130" width="360" height="720" fill="#2a1a10" stroke="#5a3a24" stroke-width="8"/>`;
  const MS = ['#7a2a1a', '#2f4f6a', '#3e5a2a', '#6a4a1a', '#e9e2d6', '#4a2a4a'];
  for (let r = 0; r < 5; r++) {
    const y = 140 + r * 142;
    s += `<rect x="24" y="${y + 130}" width="352" height="10" fill="#5a3a24"/>`;
    let x = 36;
    for (let i = 0; x < 360 && i < 14; i++) {
      const w = 18 + ((i * 7 + r * 5) % 4) * 6, h = 80 + ((i * 11 + r * 3) % 5) * 9;
      if ((i + r) % 5 === 3) { s += `<ellipse cx="${x + 26}" cy="${y + 112}" rx="28" ry="16" fill="#e9dcc0" stroke="#8a6a3a" stroke-width="2"/><circle cx="${x + 26}" cy="${y + 112}" r="7" fill="#8a3a22"/>`; x += 60; continue; }
      s += `<rect x="${x}" y="${y + 130 - h}" width="${w}" height="${h}" fill="${MS[(i + r * 2) % MS.length]}" stroke="#1a0f0a" stroke-width="2"/><rect x="${x + 3}" y="${y + 140 - h}" width="${w - 6}" height="10" fill="#e9dcc0" opacity="0.6"/>`;
      x += w + 4;
    }
  }
  // câu đối thư pháp giữa
  s += `<rect x="470" y="150" width="130" height="470" fill="#efe2c4" stroke="#6b4a33" stroke-width="6"/><rect x="460" y="140" width="150" height="14" fill="#6b4a33"/><rect x="460" y="616" width="150" height="14" fill="#6b4a33"/>`;
  for (let i = 0; i < 5; i++) { const y = 200 + i * 82; s += `<path d="M512 ${y} h46 M535 ${y - 18} v40 M518 ${y + 16} l34 -6" stroke="#1a1410" stroke-width="7" fill="none" stroke-linecap="round"/>`; }
  s += `<rect x="540" y="560" width="26" height="26" fill="#b8323a"/>`;
  // cửa sổ chấn song bên phải, ngoài là sân có đèn lồng
  s += `<rect x="690" y="150" width="340" height="470" fill="#1e1420"/>`;
  if (long) for (const [x, y, sd] of [[760, 300, 0], [900, 260, 1.2], [980, 420, 2]]) s += denLongDo(x, y, 0.7, t, sd, '#c0392b', 1);
  for (let i = 1; i < 8; i++) s += `<line x1="${690 + i * 42.5}" y1="150" x2="${690 + i * 42.5}" y2="620" stroke="#4a2e1e" stroke-width="5"/>`;
  for (let i = 1; i < 11; i++) s += `<line x1="690" y1="${150 + i * 42.7}" x2="1030" y2="${150 + i * 42.7}" stroke="#4a2e1e" stroke-width="5"/>`;
  s += `<rect x="690" y="150" width="340" height="470" fill="none" stroke="#5a3a24" stroke-width="14"/>`;
  s += `<path d="M700 620 L560 1242 L860 1242 L1020 620Z" fill="#ff8a5a" opacity="0.04"/>`;
  // sàn gỗ
  s += `<rect y="850" width="${W}" height="${H - 850}" fill="url(#tpS)"/>`;
  for (let i = 0; i < 7; i++) { const y = 850 + i * i * 7 + i * 10; s += `<line x1="0" y1="${f(y)}" x2="${W}" y2="${f(y)}" stroke="#120a06" stroke-width="2"/>`; }
  const toi = Math.min(0.7, 0.12 * dem);
  s += `<rect width="${W}" height="${H}" fill="#0a0506" opacity="${f(toi)}"/>`;
  return s;
}
// bàn sách (đặt trước người): mặt bàn, sổ, nghiên, ống bút, hộp ấn, nến. so: '一' | '七' | '' ; mo: 0 sổ gập → 1 mở
export function banSach(x, y, k = 1, t = 0, {so = '一', an = true, nen = true, tat = 0} = {}) {
  let s = `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><ellipse cx="0" cy="200" rx="330" ry="24" fill="#000" opacity="0.3"/>`;
  s += `<rect x="-320" y="0" width="640" height="26" rx="6" fill="#5a3020" stroke="#c9a03a" stroke-width="3"/><rect x="-300" y="26" width="600" height="170" fill="#3e2014"/>` +
    `<rect x="-280" y="44" width="250" height="130" fill="none" stroke="#c9a03a" stroke-width="2" opacity="0.6"/><rect x="30" y="44" width="250" height="130" fill="none" stroke="#c9a03a" stroke-width="2" opacity="0.6"/>`;
  if (so !== null) s += soKho(-60, -4, 0.9, so);
  s += `<rect x="120" y="-26" width="90" height="26" rx="8" fill="#2a2a2e"/><ellipse cx="150" cy="-18" rx="20" ry="6" fill="#0a0a0c"/>`;
  s += `<rect x="236" y="-90" width="44" height="90" fill="#6a4a2a" stroke="#3a2418" stroke-width="2"/>` + [-12, 0, 12].map((d) => `<path d="M${258 + d} -90 L${256 + d * 1.6} -150" stroke="#3a2418" stroke-width="5"/><path d="M${256 + d * 1.6} -150 l-3 -16 l6 0Z" fill="#1a1410"/>`).join('');
  if (an) s += `<rect x="-280" y="-40" width="70" height="40" rx="4" fill="#8a2a1a" stroke="#e0b04a" stroke-width="2"/><rect x="-262" y="-66" width="34" height="26" fill="#c9a03a"/>`;
  if (nen) s += nenSang(-200, -86, t, 70, 0.9, 3, tat);
  return s + `</g>`;
}
// sổ kho mở trên bàn: cột chữ dọc, một ô số nổi bật (一 hoặc 七)
export function soKho(x, y, k = 1, so = '一', net = 1) {
  let s = `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><path d="M-150 0 L0 8 L150 0 L150 -10 L0 -2 L-150 -10Z" fill="#c9b994"/><path d="M-150 -10 L0 -2 L0 -110 L-146 -118Z" fill="#f4ecd8" stroke="#a8946a" stroke-width="2"/><path d="M150 -10 L0 -2 L0 -110 L146 -118Z" fill="#efe6d0" stroke="#a8946a" stroke-width="2"/>`;
  for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) s += `<rect x="${-134 + c * 26}" y="${-100 + r * 22}" width="14" height="4" fill="#3a2a20" opacity="0.6"/>`;
  s += `<rect x="16" y="-98" width="56" height="56" fill="none" stroke="#b8323a" stroke-width="2" opacity="0.7"/>` + chuSo(44, -70, 0.55, so, net);
  for (let r = 0; r < 4; r++) s += `<rect x="${86}" y="${-100 + r * 22}" width="40" height="4" fill="#3a2a20" opacity="0.6"/>`;
  return s + `</g>`;
}
// chữ số Hán viết tay: '一' (một nét ngang) / '七' (thêm nét móc); net 0..1 = tiến độ nét thêm khi đang viết
export function chuSo(x, y, k = 1, so = '一', net = 1) {
  let s = `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><path d="M-40 -6 Q0 -16 42 -10" stroke="#16100c" stroke-width="12" fill="none" stroke-linecap="round"/>`;
  if (so === '七') {
    const d = `M-6 -44 L-6 26 Q-4 40 14 40 L40 40 L42 30`;
    s += `<path d="${d}" stroke="#16100c" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${f(1 - net)}"/>`;
  }
  return s + `</g>`;
}
// dấu ấn đỏ đóng trên giấy (tiến độ 0..1: ấn hạ xuống rồi nhấc lên để lộ dấu)
export function anTin(x, y, k = 1, u = 1) {
  const ha = Math.min(1, u / 0.4), nhac = Math.max(0, (u - 0.5) / 0.5), dy = (1 - ha) * -160 + nhac * -160;
  let s = `<g transform="translate(${f(x)} ${f(y)}) scale(${k})">`;
  if (u > 0.4) s += `<rect x="-46" y="-46" width="92" height="92" fill="none" stroke="#b8323a" stroke-width="8" opacity="0.9"/><path d="M-30 -28 h22 M-30 -16 h22 M-19 -34 v30 M8 -30 h24 v22 h-24Z M-30 10 h22 v22 h-22Z M8 8 l24 0 M20 2 v32 M8 24 h24" stroke="#b8323a" stroke-width="6" fill="none" opacity="0.9"/>`;
  if (nhac < 1) s += `<g transform="translate(0 ${f(dy)})"><rect x="-50" y="-62" width="100" height="56" fill="#c9a03a" stroke="#6a4a12" stroke-width="3"/><rect x="-30" y="-150" width="60" height="90" rx="10" fill="#8a6a22" stroke="#4a3410" stroke-width="3"/><path d="M-30 -150 q30 -40 60 0" fill="#b8902e"/></g>`;
  return s + `</g>`;
}
// khay gỗ có dải lụa trắng gấp (ban chết)
export function khayLua(x, y, k = 1) {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><ellipse cx="0" cy="22" rx="150" ry="16" fill="#000" opacity="0.3"/>` +
    `<path d="M-140 0 L140 0 L124 22 L-124 22Z" fill="#4a2414" stroke="#2a140a" stroke-width="3"/><rect x="-144" y="-10" width="288" height="12" rx="4" fill="#6a3a1e"/>` +
    `<path d="M-100 -10 Q-104 -40 -80 -44 L80 -44 Q104 -40 100 -10Z" fill="#f6f4ee" stroke="#c9c4b8" stroke-width="2"/><path d="M-90 -26 Q0 -34 90 -26 M-84 -38 Q0 -44 84 -38" stroke="#d8d4ca" stroke-width="2" fill="none"/>` +
    `<path d="M100 -18 Q150 -10 160 30 Q164 60 150 80" stroke="#f6f4ee" stroke-width="16" fill="none" stroke-linecap="round"/></g>`;
}
// ---------- Phòng nhỏ của cung nữ (đêm): vách trát, cửa sổ nhỏ ngoài trời mưa, giường đất, bàn thấp, một ngọn nến ----------
export function phongNho(t, {tat = 0, mua = true} = {}) {
  let s = `<defs>${mo('fNen', 26)}${mo('fKhoi', 6)}<linearGradient id="pnT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4a3e"/><stop offset="1" stop-color="#3a2e26"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#pnT)"/><rect width="${W}" height="70" fill="#2a1e16"/><rect y="70" width="${W}" height="10" fill="#4a3a2a"/>`;
  for (let i = 0; i < 6; i++) s += `<path d="M${80 + i * 170} 100 q${10 + i * 3} 200 -${6 + i} 640" stroke="#4a3c32" stroke-width="3" fill="none" opacity="0.5"/>`;
  // cửa sổ nhỏ trái, ngoài trời mưa đêm
  s += `<rect x="110" y="230" width="260" height="250" fill="#0e1424"/>`;
  if (mua) for (let i = 0; i < 26; i++) { const x = 115 + ((i * 53 + t * 900) % 250), y = 235 + ((i * 97 + t * 1400) % 240); s += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - 6)}" y2="${f(y + 22)}" stroke="#8aa0c0" stroke-width="2" opacity="0.5"/>`; }
  for (let i = 1; i < 5; i++) s += `<line x1="${110 + i * 52}" y1="230" x2="${110 + i * 52}" y2="480" stroke="#3a2a20" stroke-width="5"/>`;
  for (let i = 1; i < 5; i++) s += `<line x1="110" y1="${230 + i * 50}" x2="370" y2="${230 + i * 50}" stroke="#3a2a20" stroke-width="5"/>`;
  s += `<rect x="110" y="230" width="260" height="250" fill="none" stroke="#4a3426" stroke-width="12"/>`;
  // giường đất bên phải, chăn gấp
  s += `<rect x="640" y="640" width="460" height="230" fill="#6a5a48"/><rect x="640" y="620" width="460" height="30" fill="#8a7a62"/><rect x="900" y="560" width="150" height="62" rx="10" fill="#7a8aa0"/><rect x="900" y="560" width="150" height="16" rx="6" fill="#9aaac0"/>`;
  // sàn gạch
  s += `<rect y="860" width="${W}" height="${H - 860}" fill="#4a4038"/>`;
  for (let i = 0; i < 7; i++) { const y = 860 + i * i * 7 + i * 10; s += `<line x1="0" y1="${f(y)}" x2="${W}" y2="${f(y)}" stroke="#2e2620" stroke-width="2"/>`; }
  for (let i = -8; i <= 8; i++) s += `<line x1="${540 + i * 60}" y1="860" x2="${540 + i * 170}" y2="${H}" stroke="#2e2620" stroke-width="2"/>`;
  const toi = 0.35 + tat * 0.4;
  s += `<rect width="${W}" height="${H}" fill="#06040a" opacity="${f(toi)}"/>`;
  return s;
}
// bàn thấp (đặt trước người) với ấm trà, chén, nến
export function banThap(x, y, k = 1, t = 0, {tat = 0, hoa = false, chen = true} = {}) {
  let s = `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><ellipse cx="0" cy="96" rx="210" ry="16" fill="#000" opacity="0.3"/><rect x="-200" y="0" width="400" height="20" rx="5" fill="#5a3a24"/><path d="M-180 20 L-170 96 M180 20 L170 96" stroke="#3a2418" stroke-width="16"/>`;
  s += `<path d="M-120 0 Q-124 -50 -86 -56 Q-48 -50 -52 0Z" fill="#6a4a3a" stroke="#3a2418" stroke-width="2"/><path d="M-52 -34 q22 -4 28 -22" stroke="#6a4a3a" stroke-width="7" fill="none"/><ellipse cx="-86" cy="-56" rx="14" ry="5" fill="#4a3426"/>`;
  if (chen) s += `<path d="M10 0 Q8 -28 30 -30 Q52 -28 50 0Z" fill="#f4f0e6" stroke="#8a8270" stroke-width="2"/><path d="M16 -14 Q30 -8 44 -14" stroke="#3f7fb5" stroke-width="2.5" fill="none"/>`;
  if (hoa) s += hoa5(96, -8, 13, '#e8899c', '#f3d27a');
  s += nenSang(160, -70, t, 64, 0.85, 5, tat);
  return s + `</g>`;
}
