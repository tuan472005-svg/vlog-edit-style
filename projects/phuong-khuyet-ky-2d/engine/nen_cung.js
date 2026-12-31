// Bối cảnh cung đình 2D phẳng (khung sân khấu 1080×1242): điện vua, phật đường, ngõ đêm, phòng giam lỏng,
// cửa niêm phong, hiên đêm, mái cung hoàng hôn, thảo nguyên hoàng hôn; và đồ vật đi kèm (án thư, sập, hộp, ngựa, lều, lư hương).
import {mau} from './nguoi2d.js';

const f = (n) => (Math.round(n * 10) / 10).toString();
const lerp = (a, b, t) => a + (b - a) * t;
export const W = 1080, H = 1242;
const mo = (id, r) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${r}"/></filter>`;
const hoa5 = (x, y, r, c, tam) => `<g transform="translate(${f(x)} ${f(y)})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="${f(-r * 0.8)}" rx="${f(r * 0.6)}" ry="${f(r)}" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="${f(r * 0.4)}" fill="${tam}"/></g>`;

// ngọn nến có quầng sáng
function nen(x, y, t, cao = 70, k = 1, seed = 0) {
  const lay = 1 + Math.sin(t * 17 + seed) * 0.05 + Math.sin(t * 7.3 + seed * 2) * 0.05, lx = x + Math.sin(t * 9 + seed) * 2 * k;
  let s = `<ellipse cx="${f(x)}" cy="${f(y - 20 * k)}" rx="${f(90 * k)}" ry="${f(110 * k)}" fill="#ffc46a" opacity="0.28" filter="url(#mNen)"/>`;
  s += `<rect x="${f(x - 9 * k)}" y="${f(y)}" width="${f(18 * k)}" height="${f(cao * k)}" fill="#b3261e"/><rect x="${f(x - 9 * k)}" y="${f(y)}" width="${f(5 * k)}" height="${f(cao * k)}" fill="#cf4a36"/>`;
  s += `<path d="M${f(lx)} ${f(y - 30 * k * lay)} C${f(lx + 9 * k)} ${f(y - 14 * k)} ${f(x + 7 * k)} ${f(y + 1)} ${f(x)} ${f(y + 1)} C${f(x - 7 * k)} ${f(y + 1)} ${f(lx - 9 * k)} ${f(y - 14 * k)} ${f(lx)} ${f(y - 30 * k * lay)}Z" fill="#ffd27a"/>`;
  s += `<path d="M${f(lx)} ${f(y - 18 * k * lay)} C${f(lx + 4 * k)} ${f(y - 8 * k)} ${f(x + 3 * k)} ${f(y)} ${f(x)} ${f(y)} C${f(x - 3 * k)} ${f(y)} ${f(lx - 4 * k)} ${f(y - 8 * k)} ${f(lx)} ${f(y - 18 * k * lay)}Z" fill="#fff4d6"/>`;
  return s;
}
function chanNen(x, y, t, dem, seed) {     // giá nến chân cao bằng đồng
  let s = `<path d="M${x - 40} ${y + 300} L${x + 40} ${y + 300} L${x + 16} ${y + 270} L${x - 16} ${y + 270}Z" fill="#8a6a22"/><rect x="${x - 6}" y="${y + 40}" width="12" height="232" fill="#b8902e"/>`;
  s += `<ellipse cx="${x}" cy="${y + 40}" rx="34" ry="9" fill="#c9a03a"/><path d="M${x - 34} ${y + 40} Q${x} ${y + 60} ${x + 34} ${y + 40}" fill="#8a6a22"/>`;
  return s + nen(x, y - 30, t, 70, 1, seed) + (dem ? `<ellipse cx="${x}" cy="${y}" rx="220" ry="260" fill="#ffb25a" opacity="0.16" filter="url(#mNen2)"/>` : '');
}
function cot(x, w = 92, rong = true) {
  let s = `<rect x="${x - w / 2}" y="0" width="${w}" height="${H}" fill="#8e1b14"/><rect x="${x - w / 2}" y="0" width="${w * 0.26}" height="${H}" fill="#a8301f"/><rect x="${x + w / 2 - 10}" y="0" width="10" height="${H}" fill="#5e100b"/>`;
  if (rong) s += `<path d="M${x - w / 2} 180 q${w} 60 0 140 q${-w} 80 0 160 q${w} 70 0 150" stroke="#d8a33a" stroke-width="9" fill="none" opacity="0.75"/>`;
  return s;
}
function xaNha() {        // dầm sơn vẽ màu trên đỉnh khung
  let s = `<rect width="${W}" height="128" fill="#1e3a3e"/>`;
  for (let i = 0; i < 9; i++) s += `<rect x="${i * 128 - 20}" y="20" width="110" height="70" rx="8" fill="${i % 2 ? '#2f6a72' : '#2a4f86'}"/><path d="M${i * 128 + 8} 55 q28 -26 56 0 q-28 26 -56 0Z" fill="#e0b04a" opacity="0.8"/>`;
  return s + `<rect y="96" width="${W}" height="10" fill="#e0b04a"/><rect y="106" width="${W}" height="22" fill="#7a1a12"/>`;
}

// ---------- Điện của Hoàng đế (sáng / đêm) ----------
export function dienRong(t, {dem = false} = {}) {
  let s = `<defs>${mo('mNen', 22)}${mo('mNen2', 60)}${mo('mSang', 40)}
    <linearGradient id="dTuong" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dem ? '#2a100c' : '#5a2c1c'}"/><stop offset="1" stop-color="${dem ? '#170806' : '#3a1c12'}"/></linearGradient>
    <linearGradient id="dVang" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d77a"/><stop offset="0.5" stop-color="#d8a33a"/><stop offset="1" stop-color="#9a6a1c"/></linearGradient>
    <linearGradient id="dSan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dem ? '#2c2826' : '#5a524a'}"/><stop offset="1" stop-color="${dem ? '#141210' : '#2e2a26'}"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#dTuong)"/>`;
  // vách gỗ chấn song phía sau
  for (let i = 0; i < 12; i++) s += `<rect x="${i * 92}" y="128" width="84" height="640" fill="${dem ? '#3a1810' : '#6e3a22'}" opacity="0.7"/>`;
  for (let y = 160; y < 760; y += 36) s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${dem ? '#1e0a06' : '#4a2414'}" stroke-width="3" opacity="0.6"/>`;
  s += xaNha();
  // biển ngạch
  s += `<rect x="390" y="150" width="300" height="74" rx="6" fill="#1d2f5e" stroke="#e0b04a" stroke-width="6"/>`;
  for (let i = 0; i < 4; i++) s += `<path d="M${428 + i * 66} 168 h26 M${441 + i * 66} 166 v40 M${428 + i * 66} 186 h26 M${430 + i * 66} 204 q12 -8 24 0" stroke="#e8c34a" stroke-width="4" fill="none"/>`;
  // bình phong ba tấm sau ngai
  s += `<path d="M262 250 L818 250 L818 770 L262 770Z" fill="#2a120c"/>`;
  for (let i = 0; i < 3; i++) {
    const x = 274 + i * 182;
    s += `<rect x="${x}" y="262" width="172" height="496" fill="${dem ? '#4a1e12' : '#6a2a16'}" stroke="url(#dVang)" stroke-width="7"/>`;
    s += `<path d="M${x + 14} 700 q40 -120 80 -40 q30 -90 66 -10" stroke="#d8a33a" stroke-width="4" fill="none" opacity="0.8"/><path d="M${x + 20} 360 q30 -24 60 0 q30 -24 60 0" stroke="#d8a33a" stroke-width="3" fill="none" opacity="0.7"/>`;
  }
  // ngai vua
  s += `<path d="M392 470 Q540 400 688 470 L684 800 L396 800Z" fill="url(#dVang)" stroke="#7a4a14" stroke-width="5"/>`;
  s += `<path d="M420 500 Q540 446 660 500 L656 780 L424 780Z" fill="#b3261e"/>`;
  s += `<path d="M470 560 q70 -50 140 0 q-30 60 -70 40 q-40 20 -70 -40Z" fill="none" stroke="#e8c34a" stroke-width="4"/>`;
  // bệ ba bậc
  s += `<rect x="236" y="790" width="608" height="34" fill="#9a6a1c"/><rect x="236" y="790" width="608" height="8" fill="#e0b04a"/>`;
  s += `<rect x="200" y="824" width="680" height="34" fill="#7a4a14"/><rect x="164" y="858" width="752" height="34" fill="#5e3a12"/>`;
  // sàn gạch vàng
  s += `<rect x="0" y="892" width="${W}" height="${H - 892}" fill="url(#dSan)"/>`;
  for (let i = 0; i < 8; i++) { const y = 892 + i * i * 6.6 + i * 10; s += `<line x1="0" y1="${f(y)}" x2="${W}" y2="${f(y)}" stroke="${dem ? '#0c0a08' : '#25211d'}" stroke-width="2"/>`; }
  for (let i = -8; i <= 8; i++) s += `<line x1="${540 + i * 40}" y1="892" x2="${540 + i * 170}" y2="${H}" stroke="${dem ? '#0c0a08' : '#25211d'}" stroke-width="2"/>`;
  // cột hai bên
  s += cot(70, 120) + cot(1010, 120);
  if (!dem) s += `<path d="M130 128 L420 128 L720 ${H} L-60 ${H}Z" fill="#ffe8b0" opacity="0.08"/>`;
  else s += `<rect width="${W}" height="${H}" fill="#06030a" opacity="0.5"/><ellipse cx="540" cy="700" rx="420" ry="360" fill="#ff9a4a" opacity="0.1" filter="url(#mNen2)"/>`;
  // giá nến hai bên
  s += chanNen(196, 560, t, dem, 1) + chanNen(884, 560, t, dem, 2);
  return s;
}

// án thư (vẽ SAU người ngồi để che phần dưới): mặt bàn sơn đỏ, tấu chương, nghiên mực, ống bút, nến
export function anThu(x, y, k = 1, {dem = false, t = 0, but = true} = {}) {
  let s = `<g transform="translate(${f(x)} ${f(y)}) scale(${k})">`;
  s += `<rect x="-300" y="0" width="600" height="26" rx="4" fill="#5a1a10" stroke="#e0b04a" stroke-width="3"/>`;
  s += `<path d="M-286 26 L286 26 L270 150 L-270 150Z" fill="#7a1e12"/><path d="M-250 40 L250 40 L240 130 L-240 130Z" fill="none" stroke="#e0b04a" stroke-width="3"/>`;
  s += `<path d="M-150 70 q40 -26 80 0 q40 26 80 0 q40 -26 80 0" stroke="#e0b04a" stroke-width="3" fill="none" opacity="0.7"/>`;
  for (const [x0, n, c] of [[-230, 5, '#e8c34a'], [-160, 3, '#3f6fa8']]) for (let i = 0; i < n; i++) s += `<rect x="${x0}" y="${-12 - i * 10}" width="58" height="10" rx="2" fill="${i % 2 ? mau(c, -0.12) : c}" stroke="${mau(c, -0.35)}" stroke-width="1"/>`;
  s += `<rect x="40" y="-14" width="70" height="14" rx="4" fill="#2a2a2e"/><ellipse cx="66" cy="-10" rx="16" ry="4" fill="#9e1b22"/>`;
  if (but) s += `<rect x="140" y="-58" width="34" height="58" rx="5" fill="#3a6a5a"/><path d="M148 -58 l-6 -50 M156 -58 l2 -56 M164 -58 l8 -48" stroke="#6b3a1e" stroke-width="4"/>`;
  s += `<rect x="-40" y="-6" width="70" height="6" fill="#efe2c0" stroke="#bfa676"/>`;
  if (dem) s += nen(240, -60, t, 56, 1, 5).replace('<ellipse', `<ellipse`);
  return s + '</g>';
}

// ---------- Phật đường (đêm / bình minh) ----------
export function phatDuong(t, {sang = 0} = {}) {
  let s = `<defs>${mo('mNen', 22)}${mo('mNen2', 60)}${mo('mKhoi', 6)}
    <radialGradient id="pNen" cx="0.5" cy="0.4" r="0.8"><stop offset="0" stop-color="#3a2014"/><stop offset="1" stop-color="#0e0806"/></radialGradient>
    <radialGradient id="pKham" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#ffd98a"/><stop offset="0.6" stop-color="#c8862a"/><stop offset="1" stop-color="#5a3010"/></radialGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#pNen)"/>`;
  for (let i = 0; i < 14; i++) s += `<rect x="${i * 80}" y="0" width="70" height="760" fill="#24140c" opacity="0.8"/>`;
  // cửa sổ bên phải: trăng hoặc nắng sớm
  const cs = sang ? '#f3c98a' : '#7d92b8';
  s += `<rect x="850" y="230" width="180" height="300" fill="${cs}" opacity="${sang ? 0.75 : 0.5}"/>`;
  for (let i = 0; i <= 6; i++) s += `<line x1="${850 + i * 30}" y1="230" x2="${850 + i * 30}" y2="530" stroke="#1a0e08" stroke-width="6"/>`;
  for (let i = 0; i <= 10; i++) s += `<line x1="850" y1="${230 + i * 30}" x2="1030" y2="${230 + i * 30}" stroke="#1a0e08" stroke-width="6"/>`;
  s += `<path d="M850 230 L1030 230 L760 1100 L420 1100Z" fill="${cs}" opacity="${sang ? 0.1 : 0.06}"/>`;
  // khám thờ: vòm sáng, đài sen
  s += `<path d="M380 640 L380 330 Q540 170 700 330 L700 640Z" fill="#2a160c" stroke="#b8902e" stroke-width="8"/>`;
  s += `<path d="M404 630 L404 340 Q540 206 676 340 L676 630Z" fill="url(#pKham)"/>`;
  s += `<circle cx="540" cy="420" r="96" fill="#fff0c0" opacity="0.45" filter="url(#mNen)"/>`;
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42; s += `<path d="M540 590 Q${f(540 + Math.cos(a) * 60)} ${f(590 + Math.sin(a) * 60 - 20)} ${f(540 + Math.cos(a) * 92)} ${f(590 + Math.sin(a) * 96)}" stroke="#e8b84a" stroke-width="3" fill="none" opacity="0.7"/>`; }
  s += `<path d="M450 600 Q470 540 500 590 Q520 520 540 586 Q560 520 580 590 Q610 540 630 600Z" fill="#e8b84a" stroke="#9a6a1c" stroke-width="3"/>`;
  // phướn vàng hai bên
  for (const x of [300, 780]) s += `<path d="M${x - 34} 120 L${x + 34} 120 L${x + 34} 640 L${x} 690 L${x - 34} 640Z" fill="#c98a2a" opacity="0.85"/><circle cx="${x}" cy="300" r="20" fill="none" stroke="#7a3a12" stroke-width="4"/><circle cx="${x}" cy="480" r="14" fill="#7a3a12" opacity="0.7"/>`;
  // bàn thờ
  s += `<rect x="290" y="640" width="500" height="26" fill="#5a1a10" stroke="#e0b04a" stroke-width="3"/><path d="M300 666 L780 666 L770 800 L310 800Z" fill="#6e1a10"/>`;
  s += `<path d="M330 690 L750 690" stroke="#e0b04a" stroke-width="3" opacity="0.8"/>`;
  // lư hương + khói
  s += `<path d="M500 640 Q500 600 540 598 Q580 600 580 640Z" fill="#8a6a22" stroke="#5a4012" stroke-width="2"/><rect x="510" y="592" width="60" height="8" fill="#b8902e"/>`;
  for (const dx of [-8, 0, 8]) s += `<line x1="${540 + dx}" y1="592" x2="${540 + dx * 1.4}" y2="566" stroke="#8a3a1a" stroke-width="2"/><circle cx="${540 + dx * 1.4}" cy="565" r="2.4" fill="#ff8a3a"/>`;
  for (let k = 0; k < 3; k++) {
    let d = `M${540 + (k - 1) * 10} 566`;
    for (let i = 1; i <= 10; i++) { const y = 566 - i * 38, x = 540 + (k - 1) * 10 + Math.sin(t * 1.3 + i * 0.7 + k * 2) * (8 + i * 3.4); d += ` L${f(x)} ${f(y)}`; }
    s += `<path d="${d}" stroke="#d9d2c8" stroke-width="${5 - k}" fill="none" opacity="0.32" filter="url(#mKhoi)" stroke-linecap="round"/>`;
  }
  s += nen(370, 600, t, 40, 0.9, 1) + nen(710, 600, t, 40, 0.9, 3);
  s += `<path d="M420 642 Q440 620 470 642Z M610 642 Q640 618 660 642Z" fill="#d9822a"/>`;
  // sàn + bồ đoàn
  s += `<rect y="800" width="${W}" height="${H - 800}" fill="#1a0f0a"/>`;
  for (let i = 0; i < 7; i++) s += `<line x1="0" y1="${820 + i * i * 10}" x2="${W}" y2="${820 + i * i * 10}" stroke="#100906" stroke-width="2"/>`;
  s += `<ellipse cx="540" cy="1020" rx="130" ry="34" fill="#a8782a"/><ellipse cx="540" cy="1010" rx="120" ry="28" fill="#c9952a"/>`;
  return s;
}

// lư hương cận (đốt giấy): u = tiến trình cháy 0..1
export function luHuong(t, u = 0) {
  let s = `<defs>${mo('mL', 30)}${mo('mL2', 8)}<radialGradient id="lN" cx="0.5" cy="0.5" r="0.7"><stop offset="0" stop-color="#3a1a0c"/><stop offset="1" stop-color="#0c0604"/></radialGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#lN)"/>`;
  s += `<ellipse cx="540" cy="560" rx="${f(300 + u * 120)}" ry="${f(260 + u * 100)}" fill="#ff8a3a" opacity="${f(0.15 + u * 0.25)}" filter="url(#mL)"/>`;
  s += `<path d="M260 700 Q250 980 540 1000 Q830 980 820 700Z" fill="#8a6a22" stroke="#4a3410" stroke-width="5"/><ellipse cx="540" cy="700" rx="280" ry="50" fill="#5a4012"/><ellipse cx="540" cy="700" rx="250" ry="38" fill="#2a1a0c"/>`;
  s += `<path d="M300 760 q240 60 480 0" stroke="#c9a03a" stroke-width="6" fill="none"/><circle cx="540" cy="860" r="40" fill="none" stroke="#c9a03a" stroke-width="5"/>`;
  for (const sd of [-1, 1]) s += `<path d="M${540 + sd * 250} 720 q${sd * 70} -10 ${sd * 60} 70" stroke="#8a6a22" stroke-width="16" fill="none"/>`;
  // tờ giấy tập chữ đang cháy
  const gx = 540, gy = 600 + u * 60, cao = 200 * (1 - u * 0.85);
  if (u < 0.98) {
    s += `<g transform="translate(${gx} ${f(gy)}) rotate(-12)"><path d="M-90 ${f(-cao)} L90 ${f(-cao)} L90 0 L-90 0Z" fill="#efe2c0"/>`;
    for (let i = 0; i < 5; i++) s += `<path d="M${-60 + i * 30} ${f(-cao + 20)} v${f(Math.max(0, cao - 50))}" stroke="#2e2018" stroke-width="4" stroke-dasharray="9 5" opacity="0.7"/>`;
    s += `<path d="M-90 0 ${[...Array(9)].map((_, i) => `L${-90 + i * 22.5} ${f(-14 - Math.abs(Math.sin(i * 1.9 + t * 6)) * 18)}`).join(' ')} L90 0Z" fill="#2a1a10"/></g>`;
  }
  for (let i = 0; i < 7; i++) {
    const x = 470 + i * 22 + Math.sin(t * 8 + i) * 8, h = 90 + Math.sin(t * 11 + i * 2) * 30 + u * 60;
    s += `<path d="M${f(x - 20)} ${f(gy)} Q${f(x - 10)} ${f(gy - h * 0.6)} ${f(x)} ${f(gy - h)} Q${f(x + 10)} ${f(gy - h * 0.6)} ${f(x + 20)} ${f(gy)}Z" fill="${i % 2 ? '#ffb347' : '#ff7a2a'}" opacity="0.85"/>`;
  }
  s += `<ellipse cx="540" cy="${f(gy - 20)}" rx="120" ry="60" fill="#ffd27a" opacity="0.45" filter="url(#mL2)"/>`;
  for (let i = 0; i < 26; i++) { const p = (t * 0.35 + i * 0.13) % 1, x = 540 + Math.sin(i * 2.3 + t) * (40 + p * 260), y = gy - 40 - p * 560; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2 + (i % 3))}" fill="${i % 3 ? '#ff9a3a' : '#3a2a22'}" opacity="${f(1 - p)}"/>`; }
  return s;
}

// ---------- Ngõ hẹp giữa hai tường đỏ, đêm, một vạch đèn lồng ----------
export function hemDem(t) {
  let s = `<defs>${mo('hM', 40)}${mo('hM2', 16)}
    <linearGradient id="hTroi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1222"/><stop offset="1" stop-color="#1d2a44"/></linearGradient>
    <linearGradient id="hDuong" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2e38"/><stop offset="1" stop-color="#15171d"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#hTroi)"/>`;
  s += `<circle cx="820" cy="150" r="46" fill="#e8ecf4"/><circle cx="820" cy="150" r="120" fill="#b9c6e0" opacity="0.18" filter="url(#hM2)"/>`;
  s += `<rect x="478" y="480" width="124" height="140" fill="#3a1412"/><path d="M466 480 L614 480 L602 458 L478 458Z" fill="#6e5420"/><path d="M516 620 L516 548 Q540 524 564 548 L564 620Z" fill="#0a0606"/>`;
  const tuong = (sd) => {
    const X = (x) => (sd < 0 ? x : W - x), nx = sd < 0 ? 478 : 602;
    let o = `<path d="M${X(-30)} 60 L${nx} 458 L${nx} 620 L${X(-30)} 1300Z" fill="${sd < 0 ? '#3e1414' : '#5a1d1a'}"/>`;
    o += `<path d="M${X(-30)} 20 L${nx} 442 L${nx} 462 L${X(-30)} 80Z" fill="${sd < 0 ? '#5e4818' : '#7a5e22'}"/><path d="M${X(-30)} 80 L${nx} 462" stroke="#2a1e0a" stroke-width="5"/>`;
    for (let i = 0; i < 14; i++) { const u = i / 14, x = lerp(X(-30), nx, u); o += `<line x1="${f(x)}" y1="${f(lerp(20, 442, u))}" x2="${f(x)}" y2="${f(lerp(80, 462, u))}" stroke="#3a2a0e" stroke-width="${f(3 - u * 2)}"/>`; }
    o += `<path d="M${X(-30)} 1210 L${nx} 612 L${nx} 620 L${X(-30)} 1300Z" fill="#3a3836"/>`;
    for (let i = 0; i < 8; i++) { const x = 20 + i * 52; o += `<path d="M${X(x)} ${300 + i * 16} L${X(x + 6)} ${900 + i * 20}" stroke="#000" stroke-width="3" opacity="0.15"/>`; }
    return o;
  };
  s += tuong(-1) + tuong(1);
  s += `<path d="M478 620 L602 620 L1110 1300 L-30 1300Z" fill="url(#hDuong)"/>`;
  for (let i = 0; i < 10; i++) { const y = 620 + i * i * 7.2; s += `<line x1="${f(540 - (y - 600) * 0.83)}" y1="${f(y)}" x2="${f(540 + (y - 600) * 0.83)}" y2="${f(y)}" stroke="#0e1014" stroke-width="2"/>`; }
  // ánh trăng lạnh trên tường phải
  s += `<path d="M602 462 L1110 80 L1110 700 L602 600Z" fill="#8fa6d0" opacity="0.1"/>`;
  // đèn lồng treo trên tường phải: vạch sáng cam
  const lx = 780, ly = 520, lac = Math.sin(t * 2.2) * 4;
  s += `<path d="M640 420 L940 330 L980 1300 L560 1300Z" fill="#ff8a3a" opacity="0.07"/>`;
  s += `<ellipse cx="${lx}" cy="${ly + 30}" rx="150" ry="180" fill="#ff9a4a" opacity="0.3" filter="url(#hM)"/>`;
  s += `<path d="M${lx + 40} ${ly - 60} L${lx} ${ly - 60} L${lx} ${ly - 22}" stroke="#1a0e08" stroke-width="5" fill="none"/>`;
  s += `<g transform="rotate(${f(lac)} ${lx} ${ly - 22})"><rect x="${lx - 14}" y="${ly - 24}" width="28" height="8" fill="#2a1a12"/><ellipse cx="${lx}" cy="${ly + 16}" rx="30" ry="38" fill="#e8742a"/><ellipse cx="${lx - 8}" cy="${ly + 10}" rx="11" ry="26" fill="#ffb065" opacity="0.6"/><rect x="${lx - 14}" y="${ly + 52}" width="28" height="8" fill="#2a1a12"/><path d="M${lx} ${ly + 60} V${ly + 90}" stroke="#c0392b" stroke-width="6"/></g>`;
  s += `<ellipse cx="640" cy="1080" rx="260" ry="60" fill="#ff9a4a" opacity="0.14" filter="url(#hM2)"/>`;
  s += `<rect width="${W}" height="${H}" fill="#0a1020" opacity="0.18"/>`;
  return s;
}

// ---------- Phòng giam lỏng: xám lạnh, song cửa hắt vệt sáng ----------
export function camPhong(t) {
  let s = `<defs>${mo('cM', 30)}${mo('cM2', 10)}
    <linearGradient id="cT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3e4852"/><stop offset="1" stop-color="#262c33"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#cT)"/>`;
  for (let i = 0; i < 12; i++) s += `<rect x="${i * 92}" y="0" width="84" height="820" fill="#353e47" opacity="0.6"/>`;
  s += `<rect width="${W}" height="70" fill="#1c2127"/><rect y="70" width="${W}" height="10" fill="#4a3a2a"/>`;
  // vết loang ẩm, tranh treo bạc màu, móc trống
  s += `<path d="M120 120 q30 120 -10 260 q60 -40 40 -200Z" fill="#1c2127" opacity="0.35"/><rect x="220" y="190" width="150" height="230" fill="#5a5f63" stroke="#2a2a28" stroke-width="6"/><path d="M240 380 q40 -80 70 -30 q20 -50 40 -10" stroke="#3e4246" stroke-width="4" fill="none"/>`;
  s += `<circle cx="450" cy="200" r="5" fill="#1c1c1c"/><circle cx="520" cy="200" r="5" fill="#1c1c1c"/>`;
  // cửa sổ song lớn bên phải
  s += `<rect x="680" y="220" width="320" height="520" fill="#c8d4e0" opacity="0.8"/>`;
  for (let i = 0; i <= 8; i++) s += `<line x1="${680 + i * 40}" y1="220" x2="${680 + i * 40}" y2="740" stroke="#20262c" stroke-width="9"/>`;
  for (let i = 0; i <= 13; i++) s += `<line x1="680" y1="${220 + i * 40}" x2="1000" y2="${220 + i * 40}" stroke="#20262c" stroke-width="9"/>`;
  s += `<rect x="670" y="210" width="340" height="540" fill="none" stroke="#3a2a1e" stroke-width="14"/>`;
  // vệt sáng chéo xuống sàn
  for (let i = 0; i < 4; i++) s += `<path d="M${690 + i * 80} 230 L${730 + i * 80} 230 L${300 + i * 110} 1242 L${230 + i * 110} 1242Z" fill="#dfe8f2" opacity="0.07"/>`;
  s += `<rect y="820" width="${W}" height="${H - 820}" fill="#2a2f35"/>`;
  for (let i = 0; i < 7; i++) s += `<line x1="0" y1="${840 + i * i * 9}" x2="${W}" y2="${840 + i * i * 9}" stroke="#1d2126" stroke-width="2"/>`;
  // bóng song cửa trên sàn
  for (let i = 0; i < 6; i++) s += `<path d="M${250 + i * 60} 900 L${290 + i * 60} 900 L${180 + i * 80} 1242 L${130 + i * 80} 1242Z" fill="#dfe8f2" opacity="0.06"/>`;
  // bụi trong vệt sáng
  for (let i = 0; i < 30; i++) { const p = (t * 0.05 + i * 0.033) % 1, x = 400 + ((i * 131) % 500) + Math.sin(t + i) * 20, y = 300 + p * 800; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${1.4 + (i % 3) * 0.6}" fill="#f2f6fa" opacity="0.35"/>`; }
  // bình hoa khô
  s += `<path d="M560 800 q-18 -40 0 -80 q18 40 0 80Z" fill="#5a6066"/><path d="M560 724 q-20 -60 -50 -90 M560 724 q10 -70 40 -100 M548 690 q-30 -10 -40 -40" stroke="#3a3028" stroke-width="3" fill="none"/>`;
  return s;
}
// sập gỗ (ngồi/quỳ lên trên): vẽ TRƯỚC người; mép trước vẽ SAU bằng sapMep
export function sap(x, y, k = 1) {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><rect x="-260" y="-210" width="520" height="210" fill="#3a2a20"/>` +
    [0, 1, 2, 3].map((i) => `<rect x="${-246 + i * 124}" y="-196" width="112" height="180" fill="#4a3628" stroke="#2a1c14" stroke-width="3"/>`).join('') +
    `<rect x="-290" y="-10" width="580" height="40" rx="6" fill="#7a7c80"/><rect x="-290" y="-10" width="580" height="10" fill="#9a9ca0"/></g>`;
}
export function sapMep(x, y, k = 1) {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><rect x="-300" y="26" width="600" height="30" fill="#4a3628" stroke="#2a1c14" stroke-width="3"/><path d="M-300 56 L-284 150 L-260 150 L-262 56 M300 56 L284 150 L260 150 L262 56" fill="#3a2a20"/>` +
    `<path d="M-200 56 q100 40 200 0 q100 40 200 0" stroke="#2a1c14" stroke-width="5" fill="none"/></g>`;
}

// ---------- Cửa son đóng, dán niêm phong chéo (k: 0..1 dải thứ hai) ----------
export function cuaNiem(t, k = 1) {
  let s = `<defs>${mo('nM', 30)}<linearGradient id="nT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f7a88"/><stop offset="1" stop-color="#3a414c"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#nT)"/>`;
  s += `<rect x="190" y="70" width="700" height="1060" fill="#3a1410"/>`;
  for (const x0 of [230, 548]) {
    s += `<rect x="${x0}" y="110" width="302" height="1000" fill="#7e1d14"/><rect x="${x0}" y="110" width="40" height="1000" fill="#922a1e"/>`;
    for (let r = 0; r < 9; r++) for (let c = 0; c < 5; c++) s += `<circle cx="${x0 + 50 + c * 50}" cy="${180 + r * 100}" r="13" fill="#d8a33a" stroke="#8a6014" stroke-width="2"/>`;
  }
  for (const x of [500, 580]) s += `<circle cx="${x}" cy="620" r="44" fill="none" stroke="#c9952a" stroke-width="10"/><circle cx="${x}" cy="580" r="16" fill="#b8902e"/>`;
  const dai = (goc, u) => `<g transform="translate(540 600) rotate(${goc})"><rect x="${f(-480 * u)}" y="-36" width="${f(960 * u)}" height="72" fill="#f2ede2" stroke="#cfc6b4" stroke-width="2"/>` +
    (u > 0.4 ? [...Array(9)].map((_, i) => `<path d="M${-380 + i * 90} -16 h40 M${-370 + i * 90} -18 v34" stroke="#2a2018" stroke-width="5" opacity="0.75"/>`).join('') : '') +
    (u > 0.95 ? `<rect x="-30" y="-30" width="60" height="60" fill="#b3261e" opacity="0.9"/><rect x="-22" y="-22" width="44" height="44" fill="none" stroke="#f0d6c8" stroke-width="3"/>` : '') + `</g>`;
  s += dai(-58, 1) + (k > 0 ? dai(58, k) : '');
  s += `<path d="M0 1130 L1080 1130 L1080 1242 L0 1242Z" fill="#4a4e56"/><rect y="1120" width="${W}" height="14" fill="#6a6e76"/>`;
  return s + `<rect width="${W}" height="${H}" fill="#9fb2c8" opacity="0.08"/>`;
}

// ---------- Hiên ngoài điện, đêm, đèn lồng đung đưa ----------
export function hienDem(t) {
  let s = `<defs>${mo('vM', 28)}${mo('vM2', 60)}<linearGradient id="vT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1426"/><stop offset="1" stop-color="#25304a"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#vT)"/>`;
  s += `<circle cx="880" cy="190" r="52" fill="#eef1f6"/><circle cx="880" cy="190" r="140" fill="#b9c6e0" opacity="0.16" filter="url(#vM)"/>`;
  // cửa điện bên trái hắt sáng ấm
  s += `<rect x="-20" y="160" width="330" height="900" fill="#3a1410"/><rect x="10" y="200" width="270" height="840" fill="#f0a24a" opacity="0.75"/>`;
  for (let i = 0; i <= 6; i++) s += `<line x1="${10 + i * 45}" y1="200" x2="${10 + i * 45}" y2="1040" stroke="#5a1a10" stroke-width="7"/>`;
  for (let i = 0; i <= 18; i++) s += `<line x1="10" y1="${200 + i * 46}" x2="280" y2="${200 + i * 46}" stroke="#5a1a10" stroke-width="7"/>`;
  s += `<ellipse cx="150" cy="700" rx="320" ry="520" fill="#ffb25a" opacity="0.22" filter="url(#vM2)"/>`;
  // mái hiên
  s += `<path d="M0 0 L1080 0 L1080 120 Q700 160 0 150Z" fill="#20160f"/><path d="M0 150 Q700 160 1080 120" stroke="#e0b04a" stroke-width="6" fill="none"/>`;
  for (let i = 0; i < 18; i++) s += `<rect x="${i * 64}" y="${f(120 + (i < 11 ? 22 : 16))}" width="14" height="22" fill="#2f6a72"/>`;
  // hàng cột chạy sâu về phải
  for (const [x, w] of [[380, 70], [640, 54], [820, 42], [950, 32]]) s += `<rect x="${x}" y="140" width="${w}" height="${1060 - (x - 380) * 0.4}" fill="#7e1a12"/><rect x="${x}" y="140" width="${w * 0.28}" height="${1060 - (x - 380) * 0.4}" fill="#9a2a1e"/>`;
  // lan can
  s += `<path d="M330 930 L1080 860 L1080 880 L330 954Z" fill="#7e1a12"/><path d="M330 1040 L1080 950 L1080 966 L330 1060Z" fill="#6a160f"/>`;
  for (let i = 0; i < 12; i++) { const x = 360 + i * 62, y1 = 940 - (x - 330) * 0.093, y2 = 1046 - (x - 330) * 0.12; s += `<line x1="${x}" y1="${f(y1)}" x2="${x}" y2="${f(y2)}" stroke="#6a160f" stroke-width="8"/>`; }
  s += `<rect y="1060" width="${W}" height="${H - 1060}" fill="#2c2f38"/><path d="M0 1060 L1080 1060" stroke="#4a4e58" stroke-width="4"/>`;
  // đèn lồng
  for (const [x, y, k, sd] of [[480, 300, 1.1, 0], [720, 290, 0.85, 1.3], [880, 282, 0.65, 2.1]]) {
    const g = Math.sin(t * 1.8 + sd) * 6;
    s += `<g transform="rotate(${f(g)} ${x} 150)"><line x1="${x}" y1="150" x2="${x}" y2="${y - 30 * k}" stroke="#1a0e08" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="${70 * k}" ry="${80 * k}" fill="#ff9a4a" opacity="0.3" filter="url(#vM)"/>` +
      `<rect x="${x - 12 * k}" y="${y - 34 * k}" width="${24 * k}" height="${7 * k}" fill="#2a1a12"/><ellipse cx="${x}" cy="${y}" rx="${26 * k}" ry="${32 * k}" fill="#e8742a"/><ellipse cx="${x - 8 * k}" cy="${y - 4 * k}" rx="${9 * k}" ry="${22 * k}" fill="#ffb065" opacity="0.6"/><path d="M${x} ${y + 32 * k} V${y + 62 * k}" stroke="#c0392b" stroke-width="${5 * k}"/></g>`;
  }
  return s;
}

// ---------- Mái cung vàng nối nhau lúc hoàng hôn ----------
function maiVang(x0, x1, yTop, yBot, c, tuong = true) {
  const w = x1 - x0;
  let s = '';
  if (tuong) s += `<rect x="${f(x0 + w * 0.06)}" y="${f(yBot)}" width="${f(w * 0.88)}" height="${f(w * 0.28)}" fill="#8e2418"/><rect x="${f(x0 + w * 0.06)}" y="${f(yBot)}" width="${f(w * 0.88)}" height="${f(w * 0.04)}" fill="#2f6a72"/>`;
  s += `<path d="M${f(x0 + w * 0.14)} ${f(yTop)} L${f(x1 - w * 0.14)} ${f(yTop)} Q${f(x1 - w * 0.02)} ${f(yBot - 8)} ${f(x1 + w * 0.04)} ${f(yBot - (yBot - yTop) * 0.35)} L${f(x1)} ${f(yBot + 4)} Q${f(x0 + w / 2)} ${f(yBot - 4)} ${f(x0)} ${f(yBot + 4)} L${f(x0 - w * 0.04)} ${f(yBot - (yBot - yTop) * 0.35)} Q${f(x0 + w * 0.02)} ${f(yBot - 8)} ${f(x0 + w * 0.14)} ${f(yTop)}Z" fill="${c}"/>`;
  for (let i = 1; i < 18; i++) { const u = i / 18; s += `<line x1="${f(x0 + w * 0.14 + w * 0.72 * u)}" y1="${f(yTop)}" x2="${f(x0 + w * u)}" y2="${f(yBot)}" stroke="${mau(c, -0.22)}" stroke-width="1.6" opacity="0.6"/>`; }
  s += `<rect x="${f(x0 + w * 0.12)}" y="${f(yTop - 6)}" width="${f(w * 0.76)}" height="8" rx="3" fill="${mau(c, -0.18)}"/>`;
  for (const sd of [-1, 1]) s += `<path d="M${f(sd < 0 ? x0 + w * 0.12 : x1 - w * 0.12)} ${f(yTop - 4)} q${sd * 6} -14 ${sd * -4} -22" stroke="${mau(c, -0.18)}" stroke-width="${f(Math.max(2, w * 0.012))}" fill="none" stroke-linecap="round"/>`;
  return s;
}
export function maiCung(t) {
  let s = `<defs>${mo('kM', 30)}<linearGradient id="kT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2f5a"/><stop offset="0.45" stop-color="#d96a4a"/><stop offset="0.75" stop-color="#f4b860"/><stop offset="1" stop-color="#f7d79a"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#kT)"/>`;
  s += `<circle cx="760" cy="560" r="80" fill="#fff2c8"/><circle cx="760" cy="560" r="220" fill="#ffd27a" opacity="0.35" filter="url(#kM)"/>`;
  for (const [x, y, w, o] of [[120, 260, 260, 0.5], [620, 200, 300, 0.4], [300, 420, 220, 0.35]]) s += `<path d="M${x} ${y} q${w * 0.25} -30 ${w * 0.5} -6 q${w * 0.25} -20 ${w * 0.5} 6 q-${w * 0.4} 24 -${w} 0Z" fill="#f3c9a8" opacity="${o}"/>`;
  const dx = Math.sin(t * 0.2) * 6;
  s += `<g transform="translate(${f(dx * 0.3)} 0)" opacity="0.55">${maiVang(-60, 260, 560, 600, '#c99a5a')}${maiVang(240, 560, 548, 590, '#c99a5a')}${maiVang(840, 1160, 556, 598, '#c99a5a')}</g>`;
  s += `<rect y="600" width="${W}" height="80" fill="#e9b884" opacity="0.6"/>`;
  s += `<g transform="translate(${f(dx * 0.6)} 0)">${maiVang(-120, 380, 640, 712, '#d6a334')}${maiVang(620, 1180, 630, 706, '#d6a334')}</g>`;
  s += `<rect y="720" width="${W}" height="60" fill="#f0c890" opacity="0.4"/>`;
  s += `<g transform="translate(${f(dx)} 0)">${maiVang(160, 920, 760, 900, '#e2ac2e')}</g>`;
  s += `<rect y="1110" width="${W}" height="132" fill="#6e1a12"/><rect y="1100" width="${W}" height="14" fill="#2f6a72"/>`;
  s += maiVang(-200, 420, 1010, 1110, '#e8b432', false) + maiVang(660, 1280, 1000, 1104, '#e8b432', false);
  for (let i = 0; i < 6; i++) { const x = (200 + i * 140 + t * 60) % 1200 - 60, y = 300 + Math.sin(i * 2 + t) * 30 + i * 12; s += `<path d="M${f(x - 12)} ${f(y)} q6 -7 12 0 q6 -7 12 0" stroke="#3a2418" stroke-width="2.4" fill="none"/>`; }
  return s;
}

// ---------- Thảo nguyên hoàng hôn ----------
export function thaoNguyen(t, {toi = 0} = {}) {
  let s = `<defs>${mo('tM', 40)}<linearGradient id="tT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a78"/><stop offset="0.45" stop-color="#e2765a"/><stop offset="0.7" stop-color="#f6b766"/><stop offset="1" stop-color="#fbe0a6"/></linearGradient>
    <linearGradient id="tC1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9b25a"/><stop offset="1" stop-color="#a8823a"/></linearGradient>
    <linearGradient id="tC2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c79a44"/><stop offset="1" stop-color="#7a5a28"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#tT)"/>`;
  s += `<circle cx="760" cy="640" r="74" fill="#fff0c4"/><circle cx="760" cy="640" r="260" fill="#ffd27a" opacity="0.4" filter="url(#tM)"/>`;
  for (const [x, y, w] of [[80, 220, 300], [560, 300, 360], [260, 420, 240]]) s += `<path d="M${x} ${y} q${w * 0.3} -36 ${w * 0.55} -8 q${w * 0.25} -22 ${w * 0.45} 8 q-${w * 0.45} 26 -${w} 0Z" fill="#f6c6a0" opacity="0.5"/>`;
  s += `<path d="M-20 690 L120 600 L240 660 L380 580 L520 650 L640 610 L780 668 L900 600 L1100 660 L1100 760 L-20 760Z" fill="#8a6a9a" opacity="0.75"/>`;
  s += `<path d="M-20 740 Q260 690 540 730 Q820 770 1100 720 L1100 900 L-20 900Z" fill="url(#tC1)"/>`;
  // lều trắng + ngựa xa
  for (const [x, y, k] of [[180, 744, 0.7], [290, 752, 0.55]]) s += leu(x, y, k);
  for (const [x, y, k, l] of [[700, 790, 0.32, false], [790, 800, 0.36, true], [880, 786, 0.3, false]]) s += ngua(x, y, k, {an: true, mau: '#3a2418', lat: l});
  s += `<path d="M-20 860 Q300 800 620 850 Q880 890 1100 840 L1100 1242 L-20 1242Z" fill="url(#tC2)"/>`;
  // hoa dại + cỏ đung đưa
  const MH = ['#b58ad9', '#f2d24a', '#fbf4ea', '#e87a9a'];
  for (let i = 0; i < 70; i++) { const x = (i * 157 + (i * i * 37) % 131) % 1100, y = 880 + ((i * 89) % 360); s += hoa5(x, y, 3 + (y - 880) / 90, MH[i % 4], '#f2b23a'); }
  for (let i = 0; i < 60; i++) {
    const x = (i * 211) % 1100, y = 920 + ((i * 53) % 330), h = 30 + (y - 900) * 0.18, g = Math.sin(t * 1.6 + i * 0.7) * 8;
    s += `<path d="M${x} ${y} q${f(g * 0.4)} ${f(-h * 0.5)} ${f(g)} ${f(-h)}" stroke="#6e5222" stroke-width="2.4" fill="none"/>`;
  }
  s += `<rect width="${W}" height="${H}" fill="#ff9a4a" opacity="0.08"/>`;
  if (toi > 0) s += `<rect width="${W}" height="${H}" fill="#1a1838" opacity="${f(toi * 0.55)}"/>`;
  return s;
}
export function leu(x, y, k = 1) {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><path d="M-90 0 L-90 -70 Q0 -140 90 -70 L90 0Z" fill="#f2ede2" stroke="#b9b0a0" stroke-width="3"/>` +
    `<path d="M-90 -70 Q0 -60 90 -70" stroke="#c0392b" stroke-width="6" fill="none"/><path d="M-90 -40 Q0 -32 90 -40" stroke="#2f5fa8" stroke-width="4" fill="none"/><rect x="-18" y="-50" width="36" height="50" fill="#c0392b"/><path d="M-10 -128 L0 -150 L10 -128Z" fill="#8a6a3a"/></g>`;
}
// ngựa nhìn ngang, đầu quay trái (lat: quay phải); an: cúi gặm cỏ; buoc: pha bước chạy
export function ngua(x, y, k = 1, {an = false, mau: c = '#7a4a2a', bom = '#2a1a12', lat = false, yen = false, buoc = null} = {}) {
  const chay = buoc !== null, ph = chay ? buoc * Math.PI * 2 : 0, nay = chay ? Math.abs(Math.sin(ph)) * -10 : 0;
  const sau = mau(c, -0.18);
  let s = `<g transform="translate(${f(x)} ${f(y)}) scale(${lat ? -k : k} ${k})">`;
  const chan = (lx, p, truoc, cl) => {
    const sw = chay ? Math.sin(ph + p) * (truoc ? 34 : 28) : 0, gap = chay ? Math.max(0, Math.cos(ph + p)) * 34 : 0;
    const kx = lx + sw * 0.45 + (truoc ? 0 : 16), ky = -92 - gap * 0.4, bx = lx + sw + (truoc ? -gap * 0.5 : gap * 0.3), by = -8 - gap;
    return `<path d="M${lx} ${f(-170 + nay)} L${f(kx)} ${f(ky)}" stroke="${cl}" stroke-width="27" stroke-linecap="round"/>` +
      `<path d="M${f(kx)} ${f(ky)} L${f(bx)} ${f(by)}" stroke="${cl}" stroke-width="15" stroke-linecap="round"/>` +
      `<path d="M${f(bx - 11)} ${f(by + 2)} L${f(bx + 11)} ${f(by + 2)} L${f(bx + 9)} ${f(by + 10)} L${f(bx - 13)} ${f(by + 10)}Z" fill="${bom}"/>`;
  };
  s += chan(-70, Math.PI, true, sau) + chan(92, 0, false, sau);
  s += `<g transform="translate(0 ${f(nay)})">`;
  // đuôi
  const vd = chay ? 30 : 0;
  s += `<path d="M126 -222 C${170 + vd} -210 ${180 + vd} -150 ${166 + vd * 1.6} -96 C${150 + vd} -110 ${144 + vd * 0.5} -160 120 -196Z" fill="${bom}"/>`;
  // thân
  s += `<path d="M-128 -200 C-130 -246 -60 -256 0 -250 C70 -258 136 -244 140 -200 C144 -160 110 -136 60 -138 L-60 -136 C-110 -134 -126 -160 -128 -200Z" fill="${c}"/>`;
  s += `<path d="M-60 -140 C-20 -128 40 -128 70 -140" stroke="${sau}" stroke-width="4" fill="none" opacity="0.6"/>`;
  if (an) {
    s += `<path d="M-86 -246 C-126 -230 -160 -170 -176 -96 L-138 -84 C-128 -140 -110 -180 -112 -150 C-108 -190 -96 -200 -120 -168Z" fill="${c}"/>`;
    s += `<path d="M-98 -244 C-120 -236 -150 -190 -168 -120 L-126 -100 C-114 -150 -92 -196 -62 -222Z" fill="${c}"/>`;
    s += `<ellipse cx="-156" cy="-62" rx="46" ry="21" fill="${c}" transform="rotate(-100 -156 -62)"/><ellipse cx="-160" cy="-26" rx="17" ry="15" fill="${mau(c, -0.08)}"/>`;
    s += `<path d="M-142 -98 l14 -16 l2 20Z" fill="${c}"/><circle cx="-148" cy="-76" r="3.5" fill="#140a06"/>`;
    s += `<path d="M-74 -250 C-104 -238 -140 -190 -152 -116" stroke="${bom}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
  } else {
    const ng = chay ? Math.sin(ph) * 4 : 0;
    s += `<g transform="rotate(${f(ng)} -100 -220)"><path d="M-70 -246 C-98 -290 -128 -322 -160 -344 L-206 -306 C-178 -270 -150 -220 -128 -170Z" fill="${c}"/>`;
    s += `<ellipse cx="-206" cy="-306" rx="54" ry="23" fill="${c}" transform="rotate(-47 -206 -306)"/><ellipse cx="-236" cy="-272" rx="20" ry="17" fill="${mau(c, -0.08)}"/>`;
    s += `<circle cx="-244" cy="-270" r="3" fill="#140a06" opacity="0.7"/><path d="M-170 -340 l2 -26 l14 20Z" fill="${c}"/><circle cx="-190" cy="-320" r="4" fill="#140a06"/><circle cx="-191" cy="-321.5" r="1.3" fill="#fff"/>`;
    s += `<path d="M-60 -250 C-90 -294 -124 -324 -164 -350" stroke="${bom}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M-166 -350 q-16 4 -22 18" stroke="${bom}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    if (yen) s += `<path d="M-228 -290 L-170 -330 M-228 -290 L-150 -230" stroke="#7a2a1a" stroke-width="4" fill="none"/>`;
    s += '</g>';
    if (false) s += `<path d="M-228 -290 L-170 -330 M-228 -290 L-150 -230" stroke="#7a2a1a" stroke-width="4" fill="none"/>`;
  }
  if (yen) s += `<path d="M-54 -252 Q0 -272 54 -252 L50 -206 Q0 -196 -50 -206Z" fill="#9a2a1a" stroke="#e0b04a" stroke-width="3"/><path d="M-50 -206 Q0 -196 50 -206 L56 -186 Q0 -176 -56 -186Z" fill="#2f5d8a"/><path d="M0 -196 L0 -132" stroke="#3a2418" stroke-width="3"/><rect x="-9" y="-136" width="18" height="9" fill="#c9a03a"/>`;
  s += '</g>';
  s += chan(-96, 0, true, c) + chan(66, Math.PI, false, c);
  return s + '</g>';
}
// hộp gỗ sơn son có ngăn đáy (mo: 0 đóng → 1 đáy bật)
export function hopQua(x, y, k = 1, mo_ = 0) {
  let s = `<g transform="translate(${f(x)} ${f(y)}) scale(${k})">`;
  s += `<rect x="-70" y="-60" width="140" height="80" rx="6" fill="#a8241c" stroke="#5a100b" stroke-width="3"/><rect x="-74" y="-70" width="148" height="18" rx="5" fill="#8a1a12"/>`;
  s += `<path d="M-40 -20 q40 -30 80 0" stroke="#e0b04a" stroke-width="4" fill="none"/><circle cx="0" cy="-30" r="8" fill="#e0b04a"/>`;
  if (mo_ > 0) s += `<g transform="translate(0 ${f(20 + mo_ * 40)}) rotate(${f(mo_ * 25)})"><rect x="-70" y="0" width="140" height="10" fill="#5a100b"/></g>`;
  return s + '</g>';
}

// ---------- Vương phủ (ngoài hoàng cung): ngói xám, gỗ nâu, đèn lồng đỏ trầm, cửa giấy, hồ cá, cây hải đường, nắng chiều ----------
function denLong(x, y, k, t, seed, c = '#a0302a') {
  const g = Math.sin(t * 1.6 + seed) * 4;
  return `<g transform="rotate(${f(g)} ${f(x)} ${f(y - 60 * k)})"><line x1="${f(x)}" y1="${f(y - 60 * k)}" x2="${f(x)}" y2="${f(y - 30 * k)}" stroke="#2a1a12" stroke-width="${f(2 * k)}"/>` +
    `<rect x="${f(x - 13 * k)}" y="${f(y - 34 * k)}" width="${f(26 * k)}" height="${f(7 * k)}" fill="#2a1a12"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(25 * k)}" ry="${f(30 * k)}" fill="${c}"/>` +
    `<path d="M${f(x - 15 * k)} ${f(y - 24 * k)} Q${f(x - 22 * k)} ${f(y)} ${f(x - 15 * k)} ${f(y + 24 * k)} M${f(x)} ${f(y - 30 * k)} V${f(y + 30 * k)} M${f(x + 15 * k)} ${f(y - 24 * k)} Q${f(x + 22 * k)} ${f(y)} ${f(x + 15 * k)} ${f(y + 24 * k)}" stroke="${mau(c, -0.3)}" stroke-width="${f(1.4 * k)}" fill="none"/>` +
    `<ellipse cx="${f(x - 8 * k)}" cy="${f(y - 4 * k)}" rx="${f(7 * k)}" ry="${f(18 * k)}" fill="#e0785a" opacity="0.45"/><rect x="${f(x - 13 * k)}" y="${f(y + 27 * k)}" width="${f(26 * k)}" height="${f(6 * k)}" fill="#2a1a12"/>` +
    `<path d="M${f(x)} ${f(y + 33 * k)} V${f(y + 58 * k)}" stroke="#7a1f18" stroke-width="${f(4 * k)}"/></g>`;
}
function caKoi(x, y, k, a, c) {          // cá chép bơi (nhìn từ trên)
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(k)})"><path d="M-30 0 C-18 -11 12 -11 24 0 C12 11 -18 11 -30 0Z" fill="${c}"/><path d="M-28 0 L-44 -10 L-40 0 L-44 10Z" fill="${c}" opacity="0.85"/>` +
    `<ellipse cx="4" cy="0" rx="9" ry="5" fill="#fff" opacity="0.5"/><circle cx="18" cy="-4" r="1.6" fill="#1a1a1a"/><circle cx="18" cy="4" r="1.6" fill="#1a1a1a"/></g>`;
}
export function vuongPhu(t, {toi = 0, cung = false} = {}) {
  // cung = vườn trong cung: ngói lưu ly vàng, cột son
  const M = cung ? {r0: '#c99a2e', r1: '#a87a1e', r2: '#7a5612', go: '#8e1b14', go2: '#a8301f', xa: '#7a1a12'} : {r0: '#5d6266', r1: '#4a4f53', r2: '#3e4246', go: '#6b4a33', go2: '#86603f', xa: '#4a3222'};
  let s = `<defs>${mo('pM', 26)}${mo('pM2', 70)}<linearGradient id="pTroi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d2a6"/><stop offset="1" stop-color="#f3e2c0"/></linearGradient>
    <linearGradient id="pNuoc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f6f6a"/><stop offset="1" stop-color="#2e4643"/></linearGradient>
    <linearGradient id="pSan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a9488"/><stop offset="1" stop-color="#6e6a62"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#pTroi)"/>`;
  for (const [x, y, r] of [[160, 70, 60], [240, 60, 46], [820, 96, 70], [930, 84, 50]]) s += `<ellipse cx="${x}" cy="${y}" rx="${r * 1.8}" ry="${r * 0.45}" fill="#fbf1dc" opacity="0.7"/>`;
  s += `<path d="M-20 160 L120 120 L300 140 L420 104 L560 136 L700 110 L860 140 L1100 112 L1100 200 L-20 200Z" fill="#8f938c" opacity="0.55"/>`;
  s += `<path d="M-20 150 Q200 118 420 140 Q640 110 860 138 Q980 120 1100 130" stroke="#6e726c" stroke-width="6" fill="none" opacity="0.6"/>`;
  for (let i = 0; i < 9; i++) s += `<path d="M${20 + i * 26} -10 C${30 + i * 26} 60 ${10 + i * 28} 130 ${30 + i * 30} ${200 + (i % 3) * 30}" stroke="#7a9a5a" stroke-width="3" fill="none" opacity="0.8"/>`;
  // dãy nhà sau: mái ngói xám uốn cong, đầu đao
  s += `<path d="M-40 230 Q540 150 1120 230 L1120 300 L-40 300Z" fill="${M.r0}"/>`;
  for (let i = 0; i < 40; i++) s += `<path d="M${i * 30 - 30} ${f(232 - Math.sin((i / 39) * Math.PI) * 52)} L${i * 30 - 30} 300" stroke="${M.r1}" stroke-width="7"/>`;
  s += `<path d="M-40 226 Q540 146 1120 226" stroke="${M.r2}" stroke-width="12" fill="none"/><path d="M-40 300 L1120 300" stroke="${M.r2}" stroke-width="10"/>`;
  s += `<path d="M-40 226 q-10 -26 26 -34 M1120 226 q10 -26 -26 -34" stroke="${M.r2}" stroke-width="10" fill="none"/>`;
  // xà gỗ nâu, cửa giấy chấn song
  s += `<rect x="0" y="300" width="${W}" height="40" fill="${M.go}"/><rect x="0" y="336" width="${W}" height="8" fill="${M.xa}"/>`;
  s += `<rect x="0" y="344" width="${W}" height="430" fill="#4a3222"/>`;
  for (let i = 0; i < 6; i++) {
    const x = 30 + i * 180;
    s += `<rect x="${x}" y="370" width="150" height="390" fill="#c9b79c"/>`;
    for (let k = 1; k < 5; k++) s += `<line x1="${x + k * 30}" y1="370" x2="${x + k * 30}" y2="760" stroke="#7a5a3e" stroke-width="3"/>`;
    for (let k = 1; k < 12; k++) s += `<line x1="${x}" y1="${370 + k * 32.5}" x2="${x + 150}" y2="${370 + k * 32.5}" stroke="#7a5a3e" stroke-width="3"/>`;
    s += `<rect x="${x}" y="370" width="150" height="390" fill="none" stroke="#5a3e28" stroke-width="6"/>`;
  }
  // cột gỗ nâu + lan can hành lang
  for (let i = 0; i <= 6; i++) { const x = 15 + i * 180; s += `<rect x="${x - 15}" y="300" width="30" height="520" fill="${M.go}"/><rect x="${x - 15}" y="300" width="9" height="520" fill="${M.go2}"/>`; }
  s += `<rect x="0" y="760" width="${W}" height="60" fill="#8a8478"/><rect x="0" y="760" width="${W}" height="8" fill="#a8a294"/>`;
  s += `<rect x="0" y="704" width="${W}" height="12" fill="#5a3e28"/>`;
  for (let i = 0; i < 36; i++) s += `<rect x="${i * 30 + 4}" y="716" width="8" height="44" fill="#5a3e28"/>`;
  // đèn lồng đỏ trầm dưới hiên
  for (const [x, sd] of [[105, 0], [465, 1.2], [825, 2.3]]) s += denLong(x, 410, 1.15, t, sd);
  // nắng chiều xiên qua sân
  s += `<defs><linearGradient id="pNang" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9b0" stop-opacity="0.16"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></linearGradient></defs><path d="M300 0 L620 0 L1080 980 L760 1242 Z" fill="url(#pNang)"/>`;
  // sân lát đá xám
  s += `<rect x="0" y="820" width="${W}" height="${H - 820}" fill="url(#pSan)"/>`;
  for (let i = 0; i < 7; i++) { const y = 820 + i * i * 7 + i * 12; s += `<line x1="0" y1="${f(y)}" x2="${W}" y2="${f(y)}" stroke="#5e5a52" stroke-width="2"/>`; }
  for (let i = -9; i <= 9; i++) s += `<line x1="${540 + i * 46}" y1="820" x2="${540 + i * 150}" y2="${H}" stroke="#5e5a52" stroke-width="2"/>`;
  // hồ cá góc trái dưới, bờ đá
  s += `<path d="M-40 1000 C80 950 300 948 470 990 C560 1012 580 1080 540 1140 C480 1230 120 1260 -40 1242Z" fill="#7c776d"/>`;
  s += `<path d="M-20 1016 C90 974 290 972 450 1008 C530 1028 548 1084 512 1134 C456 1210 130 1236 -20 1226Z" fill="url(#pNuoc)"/>`;
  for (let i = 0; i < 3; i++) {
    const a = t * (0.35 + i * 0.07) + i * 2.1, x = 240 + Math.cos(a) * (150 - i * 30), y = 1110 + Math.sin(a) * (55 - i * 10);
    s += caKoi(x, y, 0.9 - i * 0.1, (a * 180) / Math.PI + 90, ['#e8742a', '#f4efe6', '#d9452a'][i]);
  }
  for (const [x, y, r] of [[70, 1060, 30], [420, 1040, 24], [360, 1170, 34]]) s += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.45}" fill="#4f7a3a"/><path d="M${x} ${y} L${x + r * 0.9} ${y - r * 0.12}" stroke="#3a5e2a" stroke-width="2"/>`;
  s += `<path d="M40 1080 q40 -8 80 0 M200 1150 q50 -10 100 0" stroke="#cfe0dc" stroke-width="2" fill="none" opacity="0.4"/>`;
  // cây hải đường bên phải: thân, tán hoa hồng phấn
  s += `<path d="M930 1242 C920 1100 950 980 900 860 C880 800 900 700 960 600" stroke="#4a3426" stroke-width="34" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M905 880 C840 800 760 760 690 720 M940 700 C1000 640 1060 620 1100 610" stroke="#4a3426" stroke-width="14" fill="none" stroke-linecap="round"/>`;
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39, r = 40 + (i * 37) % 170, x = 880 + Math.cos(a) * r * 1.25, y = 560 + Math.sin(a) * r * 0.75;
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(46 + (i % 4) * 8)}" fill="${['#e8a3b2', '#f1bcc8', '#d98a9c', '#f6d3da'][i % 4]}"/>`;
  }
  for (let i = 0; i < 30; i++) {
    const a = i * 2.9, r = 50 + (i * 41) % 190, x = 880 + Math.cos(a) * r * 1.25, y = 560 + Math.sin(a) * r * 0.75;
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="13" ry="6" fill="${i % 2 ? '#6f9a52' : '#88b066'}" transform="rotate(${(i * 47) % 180} ${f(x)} ${f(y)})"/>`;
  }
  for (let i = 0; i < 40; i++) {
    const a = i * 1.7, r = 30 + (i * 53) % 200, x = 880 + Math.cos(a) * r * 1.25, y = 560 + Math.sin(a) * r * 0.72;
    s += hoa5(x, y, 7, '#fbe4ea', '#e0b04a');
  }
  s += `<path d="M700 700 C760 690 820 650 860 600" stroke="#5a8a4a" stroke-width="3" fill="none" opacity="0.6"/>`;
  if (toi > 0) s += `<rect width="${W}" height="${H}" fill="#2a1a10" opacity="${f(toi)}"/>`;
  return s;
}
// cánh hoa hải đường rơi (vẽ sau nhân vật để rơi trước mặt)
export function canhHoa(t, n = 18, seed = 0) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const sp = 0.07 + ((i * 37 + seed) % 11) / 160, u = (t * sp + i / n + seed * 0.13) % 1;
    const x = (i * 211 + seed * 97) % 1180 - 50 + Math.sin(t * 1.3 + i) * 40 - u * 160, y = -40 + u * 1320;
    const a = t * 90 + i * 40;
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="7" ry="4.2" fill="${i % 3 ? '#f2b8c6' : '#fbe1e8'}" transform="rotate(${f(a)} ${f(x)} ${f(y)})" opacity="0.9"/>`;
  }
  return s;
}
