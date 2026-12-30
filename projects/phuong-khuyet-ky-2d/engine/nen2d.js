// Bối cảnh 2D phẳng vẽ tay bằng SVG (khung sân khấu 1080×1242). Mỗi bối cảnh là một hàm trả về chuỗi SVG.
import {mau} from './nguoi2d.js';

const f = (n) => (Math.round(n * 10) / 10).toString();
export const W = 1080, H = 1242;

function glow(id, r = 18) {
  return `<filter id="${id}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="${r}"/></filter>`;
}

function denLong(x, y, s = 1, sang = 1) {
  const c = '#e8742a';
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})">` +
    `<line x1="0" y1="-40" x2="0" y2="-22" stroke="#2a1a12" stroke-width="2"/>` +
    `<circle cx="0" cy="8" r="46" fill="#ff9a4a" opacity="${0.35 * sang}" filter="url(#gl)"/>` +
    `<rect x="-11" y="-24" width="22" height="6" rx="2" fill="#7a3a14"/>` +
    `<ellipse cx="0" cy="8" rx="24" ry="28" fill="${c}"/>` +
    `<ellipse cx="-7" cy="4" rx="9" ry="20" fill="#ffb065" opacity="0.6"/>` +
    `<path d="M-20 -6 Q0 -2 20 -6 M-23 8 Q0 12 23 8 M-20 22 Q0 26 20 22" stroke="#b9471c" stroke-width="1.4" fill="none" opacity="0.7"/>` +
    `<rect x="-10" y="34" width="20" height="6" rx="2" fill="#7a3a14"/>` +
    `<path d="M-5 40 L-6 60 M0 40 L0 64 M5 40 L6 60" stroke="#d8542a" stroke-width="2"/></g>`;
}

// mái ngói nhìn chính diện: cong vểnh hai đầu, có đường ngói dọc
function mai(x0, x1, yTop, yBot, mauMai, cong = 26) {
  const w = x1 - x0;
  let s = `<path d="M${f(x0 + w * 0.12)} ${f(yTop)} L${f(x1 - w * 0.12)} ${f(yTop)} Q${f(x1 - w * 0.02)} ${f(yBot - 10)} ${f(x1 + 14)} ${f(yBot - cong)} L${f(x1 + 4)} ${f(yBot + 6)} Q${f(x0 + w / 2)} ${f(yBot - 4)} ${f(x0 - 4)} ${f(yBot + 6)} L${f(x0 - 14)} ${f(yBot - cong)} Q${f(x0 + w * 0.02)} ${f(yBot - 10)} ${f(x0 + w * 0.12)} ${f(yTop)}Z" fill="${mauMai}"/>`;
  for (let i = 1; i < 26; i++) {
    const t = i / 26, xt = x0 + w * 0.12 + (w * 0.76) * t, xb = x0 + w * t;
    s += `<line x1="${f(xt)}" y1="${f(yTop)}" x2="${f(xb)}" y2="${f(yBot)}" stroke="${mau(mauMai, -0.25)}" stroke-width="2" opacity="0.6"/>`;
  }
  s += `<rect x="${f(x0 + w * 0.1)}" y="${f(yTop - 10)}" width="${f(w * 0.8)}" height="12" rx="4" fill="${mau(mauMai, -0.2)}"/>`;
  s += `<path d="M${f(x0 + w * 0.1)} ${f(yTop - 8)} q-10 -16 6 -26 M${f(x1 - w * 0.1)} ${f(yTop - 8)} q10 -16 -6 -26" stroke="${mau(mauMai, -0.2)}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  return s;
}

// ---------- Sân phạt quỳ, đêm mưa ----------
export function sanMua(o = {}) {
  const VP = [540, 610];
  const dem = '#1b2740';
  let s = `<defs>${glow('gl', 16)}${glow('gl2', 30)}
    <linearGradient id="troi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121a2c"/><stop offset="1" stop-color="#2b3b5a"/></linearGradient>
    <linearGradient id="nenda" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b4252"/><stop offset="1" stop-color="#22262f"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#troi)"/>`;
  // mây
  s += `<path d="M-40 150 Q80 90 200 130 Q300 60 430 120 Q520 80 620 130 Q760 70 880 140 Q980 110 1120 160 L1120 0 L-40 0Z" fill="#0f1625"/>`;
  s += `<path d="M120 260 Q220 210 330 250 Q420 220 520 262 Q430 290 300 286 Q200 300 120 260Z" fill="#33476a" opacity="0.7"/>`;
  s += `<path d="M640 220 Q740 180 860 216 Q930 200 1000 230 Q900 262 780 252 Q700 262 640 220Z" fill="#33476a" opacity="0.6"/>`;
  // chính điện phía sau
  s += mai(300, 780, 405, 500, '#5b4630');
  s += `<rect x="330" y="498" width="420" height="22" fill="#2d5559"/>`;
  for (let i = 0; i < 14; i++) s += `<circle cx="${345 + i * 30}" cy="509" r="3" fill="#d6a63c" opacity="0.8"/>`;
  s += `<rect x="350" y="520" width="380" height="182" fill="#8a5e55"/>`;
  for (const x of [366, 440, 622, 696]) s += `<rect x="${x}" y="520" width="20" height="182" fill="#7d1a13"/><rect x="${x}" y="520" width="6" height="182" fill="#9c2a1f"/>`;
  s += `<rect x="478" y="548" width="124" height="154" fill="#9e2418"/>`;
  s += `<rect x="484" y="556" width="112" height="146" fill="#f0873a" opacity="0.55" filter="url(#gl)"/>`;
  for (let i = 0; i < 6; i++) s += `<line x1="${490 + i * 20}" y1="556" x2="${490 + i * 20}" y2="700" stroke="#6e150f" stroke-width="2"/>`;
  s += `<line x1="540" y1="548" x2="540" y2="702" stroke="#5a100b" stroke-width="4"/>`;
  // nền đá + bậc thềm
  s += `<path d="M310 700 L770 700 L790 760 L290 760Z" fill="#7d7b82"/><path d="M310 700 L770 700 L772 708 L308 708Z" fill="#a4a2a8"/>`;
  for (let i = 0; i < 6; i++) s += `<path d="M${470 - i * 4} ${704 + i * 10} L${610 + i * 4} ${704 + i * 10}" stroke="#5c5a63" stroke-width="2"/>`;
  s += `<path d="M462 700 L450 760 M618 700 L630 760" stroke="#d8d4cc" stroke-width="6"/>`;
  // hai dãy hành lang hai bên (phối cảnh)
  for (const sd of [-1, 1]) {
    const X = (x) => (sd < 0 ? x : W - x);
    const eave = (x) => 90 + (x / 330) * 370;     // mép mái
    const floor = (x) => 1010 - (x / 330) * 250;   // chân cột
    // mái hành lang
    s += `<path d="M${X(-20)} -20 L${X(-20)} ${f(eave(-20) + 30)} L${X(340)} ${f(eave(340) + 18)} L${X(300)} 380 L${X(150)} 160 L${X(40)} -20Z" fill="#4b3826"/>`;
    for (let i = 0; i < 18; i++) { const x = -10 + i * 20; s += `<line x1="${X(x)}" y1="${f(eave(x) - 120 + i * 6)}" x2="${X(x)}" y2="${f(eave(x) + 22)}" stroke="#36281b" stroke-width="2" opacity="0.7"/>`; }
    s += `<path d="M${X(-20)} ${f(eave(-20) + 30)} L${X(340)} ${f(eave(340) + 18)}" stroke="#2d5559" stroke-width="22"/>`;
    // tường + cửa
    s += `<path d="M${X(-20)} ${f(eave(-20) + 40)} L${X(330)} ${f(eave(330) + 26)} L${X(330)} ${f(floor(330))} L${X(-20)} ${f(floor(-20))}Z" fill="#6b1d16"/>`;
    for (const [a, b] of [[20, 120], [170, 250]]) {
      s += `<path d="M${X(a)} ${f(eave(a) + 60)} L${X(b)} ${f(eave(b) + 46)} L${X(b)} ${f(floor(b) - 30)} L${X(a)} ${f(floor(a) - 34)}Z" fill="#8c2a1d"/>`;
      for (let k = 1; k < 5; k++) { const xx = a + ((b - a) * k) / 5; s += `<line x1="${X(xx)}" y1="${f(eave(xx) + 56)}" x2="${X(xx)}" y2="${f(floor(xx) - 32)}" stroke="#5e170f" stroke-width="2"/>`; }
      s += `<path d="M${X(a)} ${f(eave(a) + 60)} L${X(b)} ${f(eave(b) + 46)} L${X(b)} ${f(floor(b) - 30)} L${X(a)} ${f(floor(a) - 34)}Z" fill="#f0873a" opacity="0.16"/>`;
    }
    // cột
    for (const x of [10, 150, 262, 322]) {
      const w = 34 - x * 0.06;
      s += `<path d="M${f(X(x) - w / 2)} ${f(eave(x) + 30)} L${f(X(x) + w / 2)} ${f(eave(x) + 30)} L${f(X(x) + w / 2)} ${f(floor(x))} L${f(X(x) - w / 2)} ${f(floor(x))}Z" fill="#8e1b14"/>`;
      s += `<path d="M${f(X(x) - w / 2)} ${f(eave(x) + 30)} L${f(X(x) - w / 2 + w * 0.3)} ${f(eave(x) + 30)} L${f(X(x) - w / 2 + w * 0.3)} ${f(floor(x))} L${f(X(x) - w / 2)} ${f(floor(x))}Z" fill="#a8301f"/>`;
      s += `<rect x="${f(X(x) - w * 0.7)}" y="${f(floor(x) - 8)}" width="${f(w * 1.4)}" height="12" fill="#8d8a8c"/>`;
    }
    // thềm hành lang
    s += `<path d="M${X(-20)} ${f(floor(-20))} L${X(340)} ${f(floor(340))} L${X(340)} ${f(floor(340) + 26)} L${X(-20)} ${f(floor(-20) + 60)}Z" fill="#8a8890"/>`;
    s += `<path d="M${X(-20)} ${f(floor(-20) + 60)} L${X(340)} ${f(floor(340) + 26)}" stroke="#5f5d66" stroke-width="3"/>`;
    // đèn lồng
    for (const [x, sc] of [[85, 1.2], [210, 0.85], [300, 0.62]]) s += denLong(X(x), eave(x) + 70 * sc + 40, sc);
  }
  // sân đá ướt
  s += `<clipPath id="matSan"><path d="M-20 1070 L360 786 L720 786 L1100 1070 L1100 ${H + 20} L-20 ${H + 20}Z"/></clipPath>`;
  s += `<path d="M-20 1070 L360 786 L720 786 L1100 1070 L1100 ${H + 20} L-20 ${H + 20}Z" fill="url(#nenda)"/><g clip-path="url(#matSan)">`;
  for (let i = -10; i <= 10; i++) {
    const xb = 540 + i * 120, xt = 540 + i * 18;
    s += `<line x1="${f(xt)}" y1="786" x2="${f(xb)}" y2="${H}" stroke="#2a2f39" stroke-width="2.4"/>`;
  }
  for (const y of [800, 820, 846, 880, 924, 980, 1050, 1140, 1242]) s += `<line x1="-20" y1="${y}" x2="1100" y2="${y}" stroke="#2a2f39" stroke-width="2.4"/>`;
  s += '</g>';
  // phản chiếu đèn và cửa trên đá ướt
  for (const [x, w, a] of [[85, 40, 0.35], [210, 28, 0.3], [300, 20, 0.28]]) for (const sd of [-1, 1]) {
    const xx = sd < 0 ? x : W - x;
    s += `<rect x="${f(xx - w / 2 + (540 - xx) * 0.12)}" y="${f(830 + (1 - w / 40) * -10)}" width="${w}" height="${f(260 * (w / 40))}" fill="#ff8c3a" opacity="${a}" filter="url(#gl)"/>`;
  }
  s += `<rect x="500" y="770" width="80" height="220" fill="#f0873a" opacity="0.28" filter="url(#gl2)"/>`;
  // không khí lạnh: phủ lam
  s += `<rect width="${W}" height="${H}" fill="${dem}" opacity="0.18"/>`;
  return s;
}

// mưa: vệt xiên mảnh; lop 'sau' (sau người, dày) hoặc 'truoc' (trước người, thưa, mờ)
export function mua(t, lop = 'sau', n = 260, seed = 7) {
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  let s = `<g stroke="#c9d6e8" stroke-linecap="round" opacity="${lop === 'sau' ? 0.55 : 0.28}">`;
  const ang = 0.16;
  for (let i = 0; i < n; i++) {
    const x0 = rnd() * (W + 300) - 150, y0 = rnd() * (H + 400), d = 0.4 + rnd() * 0.6, sp = 1700 + 900 * d;
    const y = ((y0 + t * sp) % (H + 400)) - 200, x = x0 + y * ang;
    const len = (lop === 'sau' ? 26 : 46) * d;
    s += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - len * ang)}" y2="${f(y - len)}" stroke-width="${lop === 'sau' ? 1.2 : 2}"/>`;
  }
  return s + '</g>';
}
// gợn nước trên sân
export function gonNuoc(t, n = 40, y0 = 820, seed = 3) {
  let r = seed * 7919 + 13;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  let s = '<g fill="none" stroke="#b9c6d6">';
  for (let i = 0; i < n; i++) {
    const x = rnd() * W, y = y0 + rnd() * (H - y0), ph = rnd();
    const u = (t * 1.6 + ph) % 1, sc = 0.4 + (y - y0) / (H - y0);
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f((4 + 22 * u) * sc)}" ry="${f((1.2 + 5 * u) * sc)}" stroke-width="1.2" opacity="${f(0.5 * (1 - u))}"/>`;
  }
  return s + '</g>';
}

// nền cận cảnh đêm mưa: lam tối + đèn lồng nhòe (bokeh)
export function nenCan(t, {lech = 0, am = 1} = {}) {
  let s = `<defs><linearGradient id="nc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16203a"/><stop offset="1" stop-color="#2b3550"/></linearGradient>
    <filter id="bk"><feGaussianBlur stdDeviation="14"/></filter><filter id="bk2"><feGaussianBlur stdDeviation="30"/></filter></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#nc)"/>`;
  s += `<rect x="-40" y="420" width="300" height="900" fill="#5c1812" opacity="0.55" filter="url(#bk2)"/><rect x="840" y="380" width="300" height="900" fill="#5c1812" opacity="0.5" filter="url(#bk2)"/>`;
  const dl = [[120, 260, 90], [930, 200, 110], [300, 140, 50], [760, 420, 60], [80, 620, 70], [1010, 700, 80], [560, 90, 40]];
  for (const [x, y, r] of dl) {
    const xx = x + lech * (r / 100) * 40;
    s += `<circle cx="${f(xx)}" cy="${y}" r="${r * 1.8}" fill="#ff8c3a" opacity="${f(0.18 * am)}" filter="url(#bk2)"/>`;
    s += `<circle cx="${f(xx)}" cy="${y}" r="${r}" fill="#f0873a" opacity="${f(0.55 * am)}" filter="url(#bk)"/>`;
  }
  return s;
}

// hẻm tường đỏ ban ngày (một điểm tụ), ánh nắng sớm
export function hemTuong(t) {
  const VX = 540, VY = 600;
  let s = `<defs><linearGradient id="troiNgay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb2df"/><stop offset="1" stop-color="#d9ebf5"/></linearGradient>
    <linearGradient id="duong" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9ab98"/><stop offset="1" stop-color="#8d8172"/></linearGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#troiNgay)"/>`;
  s += `<path d="M120 180 q60 -40 130 -6 q50 -30 100 4 q-50 30 -120 24 q-70 10 -110 -22Z" fill="#fff" opacity="0.8"/>`;
  s += `<path d="M680 120 q70 -40 150 -4 q60 -20 100 10 q-60 30 -140 22 q-70 6 -110 -28Z" fill="#fff" opacity="0.7"/>`;
  // cổng cuối hẻm
  s += `<rect x="470" y="470" width="140" height="150" fill="#9a2a1e"/><path d="M455 470 L625 470 L612 446 L468 446Z" fill="#d9a72e"/><path d="M455 470 L625 470" stroke="#8a6a1c" stroke-width="4"/>`;
  s += `<path d="M512 620 L512 540 Q540 510 568 540 L568 620Z" fill="#3a1410"/>`;
  // hai tường đỏ hội tụ
  const tuong = (sd) => {
    const X = (x) => (sd < 0 ? x : W - x);
    const nx = sd < 0 ? 470 : 610;
    let o = `<path d="M${X(-30)} 60 L${nx} 446 L${nx} 620 L${X(-30)} 1300Z" fill="${sd < 0 ? '#8e2418' : '#b8382a'}"/>`;
    // mái ngói vàng trên đỉnh tường
    o += `<path d="M${X(-30)} 20 L${nx} 430 L${nx} 452 L${X(-30)} 80Z" fill="${sd < 0 ? '#c9952a' : '#e6b23a'}"/>`;
    o += `<path d="M${X(-30)} 80 L${nx} 452" stroke="#7a5214" stroke-width="5"/>`;
    for (let i = 0; i < 14; i++) { const u = i / 14, x = lerp(X(-30), nx, u), y1 = lerp(20, 430, u), y2 = lerp(80, 452, u); o += `<line x1="${f(x)}" y1="${f(y1)}" x2="${f(x)}" y2="${f(y2)}" stroke="#a87b22" stroke-width="${f(3 - u * 2)}"/>`; }
    // chân tường đá
    o += `<path d="M${X(-30)} 1210 L${nx} 610 L${nx} 620 L${X(-30)} 1300Z" fill="#8f877c"/>`;
    // vệt ẩm/loang trên tường
    o += `<path d="M${X(40)} 300 L${X(200)} 360 L${X(200)} 900 L${X(40)} 1000Z" fill="#000" opacity="0.04"/>`;
    return o;
  };
  s += tuong(-1) + tuong(1);
  // đường lát đá
  s += `<path d="M470 620 L610 620 L1110 1300 L-30 1300Z" fill="url(#duong)"/>`;
  for (let i = 0; i < 10; i++) { const y = 620 + (i * i) * 7.2; s += `<line x1="${f(540 - (y - 600) * 0.83)}" y1="${f(y)}" x2="${f(540 + (y - 600) * 0.83)}" y2="${f(y)}" stroke="#7d7264" stroke-width="2"/>`; }
  for (let i = -4; i <= 4; i++) s += `<line x1="${540 + i * 16}" y1="620" x2="${540 + i * 150}" y2="1300" stroke="#7d7264" stroke-width="2"/>`;
  // bóng tường trái đổ chéo xuống đường
  s += `<path d="M470 620 L520 620 L360 1300 L-30 1300Z" fill="#3a2a2a" opacity="0.28"/>`;
  // cành mai rủ qua đỉnh tường trái + cánh hoa rơi
  s += `<path d="M-20 150 C80 170 160 230 240 260 M120 196 C150 240 150 280 180 310 M200 240 C240 230 280 250 300 280" stroke="#4a2a1c" stroke-width="9" fill="none" stroke-linecap="round"/>`;
  for (const [x, y] of [[40, 160], [90, 182], [150, 214], [210, 246], [250, 262], [140, 240], [165, 292], [182, 312], [262, 246], [298, 280], [60, 150]]) {
    s += `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-6" rx="5" ry="7" fill="#f6c4cf" transform="rotate(${a})"/>`).join('')}<circle r="2.6" fill="#e9a23a"/></g>`;
  }
  for (let i = 0; i < 14; i++) {
    const u = (t * 0.22 + i * 0.071) % 1, x = 60 + ((i * 197) % 700) + Math.sin(t * 2 + i) * 30, y = 150 + u * 1100;
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="5" ry="3.2" fill="#f6c4cf" opacity="0.85" transform="rotate(${f(t * 90 + i * 40)} ${f(x)} ${f(y)})"/>`;
  }
  // vệt cọ dọc trên tường
  for (let i = 0; i < 9; i++) { const x = 20 + i * 48; s += `<path d="M${x} ${300 + i * 14} L${x + 6} ${900 + i * 20}" stroke="#7a1c12" stroke-width="3" opacity="0.18"/><path d="M${W - x} ${300 + i * 14} L${W - x - 6} ${900 + i * 20}" stroke="#d65a48" stroke-width="3" opacity="0.18"/>`; }
  // nắng
  s += `<path d="M610 452 L1110 60 L1110 300 L610 520Z" fill="#fff1c4" opacity="0.12"/>`;
  return s;
}
const lerp = (a, b, t) => a + (b - a) * t;
