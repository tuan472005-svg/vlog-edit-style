// Tư thế lễ nghi cung đình nhà Thanh cho người 2D (veNguoi). Mỗi hàm trả {than, dau, tay} để trộn vào trạng thái vẽ.
// k = mức thực hiện 0..1 (0 = đứng thường, 1 = đúng tư thế), dùng để chuyển động vào/ra tư thế.
import {mau} from './nguoi2d.js';
const lerp = (a, b, t) => a + (b - a) * t;
const f = (n) => (Math.round(n * 10) / 10).toString();

// trộn hai trạng thái: số thì nội suy, còn lại lấy theo phía gần hơn
export function tron(A = {}, B = {}, k = 0) {
  const o = {};
  for (const key of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[key], b = B[key];
    if (typeof a === 'number' && typeof b === 'number') o[key] = lerp(a, b, k);
    else if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) o[key] = tron(a, b, k);
    else o[key] = k < 0.5 ? (a ?? b) : (b ?? a);
  }
  return o;
}

export const DUNG = {than: {quy: 0, cuiThan: 0}, dau: {v: 0}, tay: {T: {x: -10, y: -302, kieu: 'mo', k2: 0.5}, P: {x: 12, y: -298, kieu: 'mo', k2: 0.5}, truocP: true}};

// Nữ thỉnh an (vạn phúc / 蹲安): hai tay chồng lên nhau đặt bên hông phải người làm lễ (trái màn hình), khuỵu gối, cúi đầu.
export const VAN_PHUC = {than: {quy: 0.25, cuiThan: 0.25}, dau: {v: 0.6},
  tay: {T: {x: -60, y: -262, kieu: 'nam', k2: 0.7}, P: {x: -40, y: -270, kieu: 'mo', k2: 0.55}, truocP: true}};
export const vanPhuc = (k = 1) => tron(DUNG, VAN_PHUC, k);

// Nam / thái giám đả thiên (打千): khuỵu gối, tay phải buông thẳng xuống, tay trái đặt lên gối trái, cúi đầu.
export const DA_THIEN = {than: {quy: 0.42, cuiThan: 0.45}, dau: {v: 0.6},
  tay: {T: {x: -76, y: -150, kieu: 'mo', k2: 1}, P: {x: 54, y: -215, kieu: 'nam', k2: 0.8}, truocP: true}};
export const daThien = (k = 1) => tron(DUNG, DA_THIEN, k);

// Quỳ hai gối, lưng thẳng, tay đặt trước gối
export const QUY = {than: {quy: 1, cuiThan: 0}, dau: {v: 0.2}, tay: {T: {x: -40, y: -255, kieu: 'nam', k2: 0.7}, P: {x: 40, y: -255, kieu: 'nam', k2: 0.7}, truocP: true}};
// Dập đầu: từ quỳ, đặt hai bàn tay xuống nền, trán chạm nền
export const DAP_DAU = {than: {quy: 1, cuiThan: 1}, dau: {v: 1}, tay: {T: {x: -64, y: -168, kieu: 'mo', k2: 1}, P: {x: 64, y: -168, kieu: 'mo', k2: 1}, truocP: true}};
export const dapDau = (k = 1) => tron(QUY, DAP_DAU, k);

// Phủi tay áo móng ngựa (trái rồi phải) trước khi quỳ, u = 0..1 trong khoảng ~0,8 giây
export function phuiTayAo(u) {
  const a = Math.sin(Math.min(1, u * 2) * Math.PI), b = Math.sin(Math.max(0, u * 2 - 1) * Math.PI);
  return {than: {quy: 0, cuiThan: 0.1}, dau: {v: 0.25},
    tay: {T: {x: lerp(-30, 52, a), y: lerp(-300, -322, a) + b * 10, kieu: 'mo', k2: 0.6}, P: {x: lerp(36, -50, b), y: lerp(-312, -326, b) - a * 6, kieu: 'mo', k2: 0.6}, truocP: u > 0.5}};
}

// Hầu đứng: cúi đầu, hai tay chắp thấp trước bụng (người hầu không nhìn thẳng mặt chủ)
export const HAU_DUNG = {than: {quy: 0, cuiThan: 0.32}, dau: {v: 0.5}, tay: {T: {x: -18, y: -282, kieu: 'nam', k2: 0.6}, P: {x: 20, y: -280, kieu: 'nam', k2: 0.6}, truocP: true}};
// Dâng bằng hai tay (trà, khay): hơi cúi người, hai tay đưa ra trước
export const DANG = {than: {quy: 0, cuiThan: 0.3}, dau: {v: 0.3}, tay: {T: {x: -26, y: -372, kieu: 'mo', k2: 0.9}, P: {x: 22, y: -378, kieu: 'mo', k2: 0.9}, truocP: true}};
// Chắp tay sau lưng (hoàng tử, vua đứng nhìn)
export const CHAP_SAU = {tay: {sau: true, T: {x: -22, y: -268, kieu: 'nam', k2: 0.6}, P: {x: 22, y: -268, kieu: 'nam', k2: 0.6}}};

// Lạy rạp (khấu đầu) nhìn từ phía trước: thân thành khối áo cúi rạp, thấy đỉnh đầu (tóc, mũ hoặc bản đầu), hai bàn tay úp xuống nền.
// k: 0 = vừa cúi, 1 = trán chạm nền. Gốc toạ độ = chỗ gối chạm nền (như veNguoi).
export function veLay(h, k = 1) {
  const A = h.ao, nen = A.mau, vien = mau(nen, -0.3), top = lerp(-250, -200, k);
  let s = `<ellipse cx="0" cy="-4" rx="150" ry="14" fill="#000" opacity="0.22"/>`;
  s += `<path d="M-128 -8 C-140 -60 -110 ${f(top + 10)} -60 ${f(top)} C-20 ${f(top - 8)} 20 ${f(top - 8)} 60 ${f(top)} C110 ${f(top + 10)} 140 -60 128 -8Z" fill="${nen}" stroke="${vien}" stroke-width="1.8"/>`;
  s += `<path d="M-128 -8 L128 -8 L124 -30 L-124 -30Z" fill="${A.vien}"/>`;
  s += `<path d="M-60 ${f(top + 6)} C-30 ${f(top + 40)} 30 ${f(top + 40)} 60 ${f(top + 6)}" stroke="${mau(nen, -0.15)}" stroke-width="3" fill="none"/>`;
  // lưng: đường sống áo và nếp vai
  s += `<path d="M0 ${f(top - 4)} L0 -34" stroke="${mau(nen, -0.14)}" stroke-width="2.4" opacity="0.7"/>`;
  s += `<path d="M-118 -40 C-96 ${f(top + 60)} -60 ${f(top + 30)} -40 ${f(top + 24)} M118 -40 C96 ${f(top + 60)} 60 ${f(top + 30)} 40 ${f(top + 24)}" stroke="${mau(nen, -0.12)}" stroke-width="2" fill="none" opacity="0.6"/>`;
  const hy = lerp(-110, -46, k), T = h.toc || {}, c = T.mau || '#1a1616';
  // hai cánh tay từ vai đưa ra trước, ống tay có viền, bàn tay chồng nhau dưới trán
  for (const sd of [-1, 1]) {
    s += `<path d="M${sd * 92} ${f(top + 34)} C${sd * 122} ${f(top + 90)} ${sd * 98} ${f(hy + 18)} ${sd * 66} ${f(hy + 42)} L${sd * 38} ${f(hy + 40)} C${sd * 52} ${f(hy + 6)} ${sd * 62} ${f(top + 90)} ${sd * 48} ${f(top + 40)}Z" fill="${mau(nen, -0.06)}" stroke="${vien}" stroke-width="1.6"/>`;
    s += `<path d="M${sd * 66} ${f(hy + 42)} L${sd * 38} ${f(hy + 40)} L${sd * 36} ${f(hy + 54)} L${sd * 68} ${f(hy + 56)}Z" fill="${A.tayAo || A.vien}" stroke="${vien}" stroke-width="1"/>`;
  }
  // cổ áo sau gáy
  s += `<path d="M-34 ${f(hy - 30)} C-20 ${f(hy - 44)} 20 ${f(hy - 44)} 34 ${f(hy - 30)}" stroke="${A.vien}" stroke-width="9" fill="none"/>`;
  // đầu cúi sát đất: thấy đỉnh đầu, đường rẽ ngôi, búi tóc phía sau có trâm
  if (!h.mu && !T.ban && T.kieu !== 'nam') {
    s += `<ellipse cx="0" cy="${f(hy - 40)}" rx="30" ry="15" fill="${mau(c, 0.05)}" stroke="${mau(c, -0.4)}" stroke-width="1.2"/><path d="M-20 ${f(hy - 42)} C-8 ${f(hy - 50)} 8 ${f(hy - 50)} 20 ${f(hy - 42)}" stroke="${mau(c, 0.35)}" stroke-width="2" fill="none" opacity="0.6"/>`;
    (T.cai || []).slice(0, 3).forEach((o, n) => { const x = (n - 1) * 20; s += `<line x1="${x - 26}" y1="${f(hy - 44 + n * 3)}" x2="${x + 26}" y2="${f(hy - 40 - n * 3)}" stroke="#d6b25a" stroke-width="3"/><circle cx="${x + 26}" cy="${f(hy - 40 - n * 3)}" r="6" fill="${o.mau || '#e8899c'}"/>`; });
  }
  s += `<ellipse cx="0" cy="${f(hy)}" rx="42" ry="${f(lerp(40, 30, k))}" fill="${c}" stroke="${mau(c, -0.4)}" stroke-width="1.2"/>`;
  if (!h.mu && T.kieu !== 'nam') s += `<path d="M0 ${f(hy - lerp(38, 28, k))} L0 ${f(hy + 6)}" stroke="${mau(h.da, -0.1)}" stroke-width="2.4" opacity="0.8"/><path d="M-30 ${f(hy - 14)} C-18 ${f(hy - 26)} -8 ${f(hy - 28)} -3 ${f(hy - 26)} M30 ${f(hy - 14)} C18 ${f(hy - 26)} 8 ${f(hy - 28)} 3 ${f(hy - 26)}" stroke="${mau(c, 0.3)}" stroke-width="2" fill="none" opacity="0.55"/>`;
  // bàn tay úp chồng lên nhau, trán chạm lên tay
  s += `<ellipse cx="-14" cy="${f(hy + 44)}" rx="26" ry="10" fill="${h.da}" stroke="${mau(h.da, -0.22)}" stroke-width="1.2"/><ellipse cx="14" cy="${f(hy + 50)}" rx="26" ry="10" fill="${mau(h.da, -0.03)}" stroke="${mau(h.da, -0.22)}" stroke-width="1.2"/>`;
  if (h.mu) {
    const dinh = h.mu.dinh || (h.mu.kieu === 'quadua' ? '#c0392b' : '#c0392b');
    s += `<ellipse cx="0" cy="${f(hy - 6)}" rx="56" ry="${f(lerp(30, 20, k))}" fill="#1d1a1a"/>`;
    if (h.mu.kieu !== 'quadua') s += `<ellipse cx="0" cy="${f(hy - 10)}" rx="44" ry="${f(lerp(24, 16, k))}" fill="#b3261e"/>`;
    s += `<circle cx="0" cy="${f(hy - 12)}" r="9" fill="${dinh}"/>`;
  } else if (T.ban) {
    s += `<rect x="-${T.ban.rong}" y="${f(hy - 30)}" width="${T.ban.rong * 2}" height="${f(lerp(30, 18, k))}" rx="10" fill="${T.ban.mau || '#1c1a20'}"/>`;
    for (const d of T.ban.do || []) if (d.loai === 'hoa') s += `<circle cx="${d.x}" cy="${f(hy - 20)}" r="${f(9 * (d.co || 1))}" fill="${d.mau || '#e0b04a'}"/>`;
  } else if (T.kieu === 'nam') {
    s += `<path d="M0 ${f(hy + 10)} L0 ${f(hy - 40)}" stroke="${T.mau}" stroke-width="10"/>`;
  }
  return s;
}
