// Bộ vẽ người 2D phẳng (bản nâng cấp): mỗi nhân vật có khuôn mặt, trang điểm, tóc, trang phục riêng;
// tay hai khớp (vai, khuỷu) giải bằng IK; đầu xoay/cúi/nghiêng; biểu cảm theo tham số; miệng khớp lời bằng độ mở + dáng môi.
// Toạ độ cục bộ: gót chân ở (0,0), trục y hướng xuống; đơn vị = px ở tỉ lệ 1 (người đứng cao ~640 kể cả mũ).

const f = (n) => (Math.round(n * 10) / 10).toString();
const pt = (p) => `${f(p[0])} ${f(p[1])}`;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rad = (d) => (d * Math.PI) / 180;

export function mau(hex, k = 0) {               // k<0 tối đi, k>0 sáng lên
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
}

let UID = 0;
const uid = (p) => `${p}${++UID}`;

// ---------- biểu cảm ----------
export const BIEU_CAM = {
  binh:    {},
  hien:    {khoe: 0.35, lid: 0.12},                                   // cười đoan trang
  cuoi:    {khoe: 0.8, lid: 0.4, mo: 0.85, ha: 0.12},
  lanh:    {mo: 0.82, lid: 0.3, mi: 0.18, mayCau: 0.25},
  nhech:   {mo: 0.72, lid: 0.38, mi: 0.22, may: -0.1, lech: 0.75, khoe: 0.05, nhin: [0.35, 0.25]},
  buon:    {mo: 0.85, mi: -0.35, mayTrong: 0.6, khoe: -0.45},
  khoc:    {mo: 0.22, mi: -0.5, mayTrong: 1, lid: 0.45, ha: 0.32, rong: 0.25, khoe: -0.75, le: 1, doMat: 1},
  nen_khoc:{mo: 0.55, mi: -0.45, mayTrong: 0.85, lid: 0.3, khoe: -0.6, le: 0.7, doMat: 0.8, nhin: [0, 0.6]},
  quyet:   {mo: 1.02, mi: 0.12, mayCau: 0.3, khoe: -0.08},
  ngac:    {mo: 1.25, may: 0.8, ha: 0.42, rong: -0.3},
  gian:    {mo: 1, mi: 0.5, mayCau: 0.85, khoe: -0.4, ha: 0.15},
  so:      {mo: 1.2, may: 0.6, mayTrong: 0.7, khoe: -0.3, ha: 0.2},
  nham:    {mo: 0},
};
const BC0 = {mo: 1, mi: 0, lid: 0, nhin: [0, 0], may: 0, mayTrong: 0, mayCau: 0, ha: 0, rong: 0, khoe: 0, lech: 0, le: 0, doMat: 0};
export const bieuCam = (ten, them = {}) => ({...BC0, ...(BIEU_CAM[ten] || {}), ...them});
export function tronBC(a, b, t) {                // nội suy hai biểu cảm (đổi nét mặt mượt)
  const o = {};
  for (const k in BC0) o[k] = k === 'nhin' ? [lerp(a.nhin[0], b.nhin[0], t), lerp(a.nhin[1], b.nhin[1], t)] : lerp(a[k], b[k], t);
  return o;
}

// ---------- mặt ----------
function veMat(h, bc, dau) {
  const M = h.mat, u = dau.u || 0, v = dau.v || 0;
  const da = h.da, daTo = mau(da, -0.16), net = M.net || '#4a2e26';
  const cw = M.gom, jw = M.ham, fw = M.tran, cl = M.cam;   // nửa rộng gò má, hàm, trán; độ dài cằm
  const sx = (x) => x + u * 7 * (1 - Math.abs(x) / 60);   // dời ngang theo hướng quay
  const yv = v * 7;                                         // cúi: nét mặt dời xuống
  let s = '';
  // tai + hoa tai (vẽ trước mặt)
  for (const sd of [-1, 1]) {
    const ex = sd * (cw + 1) + u * 4 * -sd;
    if (u * sd > 0.55) continue;
    s += `<path d="M${f(ex)} ${f(-56 + yv)}q${f(sd * 8)} 2 ${f(sd * 7)} 14q-1 9 ${f(-sd * 6)} 9z" fill="${da}" stroke="${daTo}" stroke-width="1.2"/>`;
    if (h.hoaTai) s += hoaTai(h.hoaTai, ex + sd * 2, -40 + yv, dau.lacTai || 0);
  }
  // khuôn mặt
  const mid = sx(0), cr = M.camRong ?? 12;
  const d = `M${f(sx(-fw))} -96 C${f(sx(-cw - 3))} -84 ${f(sx(-cw - 2))} -60 ${f(sx(-cw))} -48 ` +
    `C${f(sx(-cw + 1))} -36 ${f(sx(-jw - 3))} -24 ${f(sx(-jw))} -16 C${f(sx(-jw + 6))} ${f(-6 + cl * 0.3)} ${f(mid - cr)} ${f(cl * 0.5)} ${f(mid)} ${f(cl)} ` +
    `C${f(mid + cr)} ${f(cl * 0.5)} ${f(sx(jw - 6))} ${f(-6 + cl * 0.3)} ${f(sx(jw))} -16 C${f(sx(jw + 3))} -24 ${f(sx(cw - 1))} -36 ${f(sx(cw))} -48 ` +
    `C${f(sx(cw + 2))} -60 ${f(sx(cw + 3))} -84 ${f(sx(fw))} -96 Z`;
  s += `<path d="${d}" fill="${da}" stroke="${daTo}" stroke-width="1.4"/>`;
  // bóng nhẹ một bên má theo hướng quay + nếp mũi má (người lớn tuổi)
  const bsd = u >= 0 ? -1 : 1;
  s += `<path d="M${f(sx(bsd * (cw - 2)))} -52 Q${f(sx(bsd * (cw - 9)))} -30 ${f(sx(bsd * (jw - 2)))} -14 L${f(sx(bsd * jw))} -16 Q${f(sx(bsd * (cw + 1)))} -34 ${f(sx(bsd * cw))} -50Z" fill="${daTo}" opacity="${f(0.25 + Math.abs(u) * 0.3)}"/>`;
  if (M.nep) for (const sd of [-1, 1]) s += `<path d="M${f(sx(sd * 10))} ${f(-30 + yv)} Q${f(sx(sd * 15))} ${f(-20 + yv)} ${f(sx(sd * 14))} ${f(-10 + yv)}" stroke="${daTo}" stroke-width="1.3" fill="none" opacity="${M.nep}"/>`;
  // má hồng
  const mh = h.trang.ma;
  if (mh) for (const sd of [-1, 1]) {
    const id = uid('ma');
    s += `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${mh.mau}" stop-opacity="${f(mh.dam + bc.doMat * 0.1)}"/><stop offset="1" stop-color="${mh.mau}" stop-opacity="0"/></radialGradient></defs>`;
    s += `<ellipse cx="${f(sx(sd * (cw - 15)))}" cy="${f(mh.y + yv)}" rx="15" ry="9.5" fill="url(#${id})"/>`;
  }
  // mắt
  for (const sd of [-1, 1]) s += veMatMot(h, bc, sd, sx, yv, u);
  // mày
  for (const sd of [-1, 1]) s += veMay(h, bc, sd, sx, yv);
  // mũi
  const nx = sx(0) + u * 5, nc = mau(da, -0.2), nm = mau(da, -0.32);
  if (M.mui === 'thang') {          // sống mũi cao, dài, đầu mũi thon
    s += `<path d="M${f(nx - 3.5)} ${f(-62 + yv)} Q${f(nx - 5 + u * 2)} ${f(-42 + yv)} ${f(nx - 4.5)} ${f(-29 + yv * 0.9)}" stroke="${nc}" stroke-width="1.3" fill="none" opacity="0.8" stroke-linecap="round"/>`;
    s += `<path d="M${f(nx + 1.5)} ${f(-58 + yv)} L${f(nx + 1.5)} ${f(-36 + yv)}" stroke="${mau(da, 0.35)}" stroke-width="2.2" opacity="0.7" stroke-linecap="round"/>`;
    s += `<path d="M${f(nx - 4.5)} ${f(-25.5 + yv * 0.9)} Q${f(nx)} ${f(-22.5 + yv * 0.9)} ${f(nx + 4.5)} ${f(-25.5 + yv * 0.9)}" stroke="${nm}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  } else if (M.mui === 'nho') {     // mũi nhỏ, đầu mũi tròn, thấy lỗ mũi
    s += `<path d="M${f(nx - 6)} ${f(-28 + yv * 0.9)} Q${f(nx)} ${f(-21 + yv * 0.9)} ${f(nx + 6)} ${f(-28 + yv * 0.9)}" stroke="${nc}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    for (const sd of [-1, 1]) s += `<ellipse cx="${f(nx + sd * 3.4)}" cy="${f(-25 + yv * 0.9)}" rx="1.7" ry="1.1" fill="${nm}" opacity="0.8"/>`;
    s += `<circle cx="${f(nx + 0.5)}" cy="${f(-29.5 + yv)}" r="2.8" fill="${mau(da, 0.3)}" opacity="0.7"/>`;
  } else {
    s += `<path d="M${f(nx - 2)} ${f(-40 + yv)} Q${f(nx - 3.6 + u * 2)} ${f(-33 + yv)} ${f(nx - 4.2)} ${f(-28 + yv * 0.9)}" stroke="${nc}" stroke-width="1.2" fill="none" opacity="0.5" stroke-linecap="round"/>`;
    s += `<path d="M${f(nx - 5.5)} ${f(-25 + yv * 0.9)} Q${f(nx)} ${f(-21.5 + yv * 0.9)} ${f(nx + 5.5)} ${f(-25 + yv * 0.9)}" stroke="${nm}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
    s += `<ellipse cx="${f(nx + 0.5)}" cy="${f(-30 + yv)}" rx="3.2" ry="2.2" fill="${mau(da, 0.25)}" opacity="0.7"/>`;
  }
  // nốt ruồi riêng
  for (const [x, y, r] of h.not || []) s += `<circle cx="${f(sx(x))}" cy="${f(y + yv)}" r="${r}" fill="#4a2a22" opacity="0.85"/>`;
  // miệng
  s += veMieng(h, bc, sx(0) + u * 4, -11 + yv * 0.85);
  // râu (nam): ria hai bên + chòm dưới cằm
  if (h.rau) {
    const R = h.rau, rc = R.mau || '#2a2220', mx = sx(0) + u * 4, my = -11 + yv * 0.85, cy = cl + yv * 0.6;
    if (R.ria) s += `<path d="M${f(mx - 2)} ${f(my - 7)} C${f(mx - 9)} ${f(my - 9.5)} ${f(mx - 15)} ${f(my - 4)} ${f(mx - 16 - R.ria)} ${f(my + 2 + R.ria * 1.4)} M${f(mx + 2)} ${f(my - 7)} C${f(mx + 9)} ${f(my - 9.5)} ${f(mx + 15)} ${f(my - 4)} ${f(mx + 16 + R.ria)} ${f(my + 2 + R.ria * 1.4)}" stroke="${rc}" stroke-width="${R.day || 2.6}" fill="none" stroke-linecap="round"/>`;
    if (R.chom) s += `<path d="M${f(mx - 6)} ${f(cy - 5)} Q${f(mx - 3)} ${f(cy + R.chom * 0.7)} ${f(mx + 1)} ${f(cy + R.chom)} Q${f(mx + 4)} ${f(cy + R.chom * 0.6)} ${f(mx + 6)} ${f(cy - 5)} Q${f(mx)} ${f(cy - 2)} ${f(mx - 6)} ${f(cy - 5)}Z" fill="${rc}"/>`;
  }
  if (M.nhan) for (const k of [0, 1]) s += `<path d="M${f(sx(-16 + k * 3))} ${f(-84 - k * 6 + yv)} Q${f(sx(0))} ${f(-87 - k * 6 + yv)} ${f(sx(16 - k * 3))} ${f(-84 - k * 6 + yv)}" stroke="${daTo}" stroke-width="1.1" fill="none" opacity="${M.nhan}"/>`;
  // nước mắt
  if (bc.le > 0.05) for (const sd of [-1, 1]) {
    const x0 = sx(sd * 16);
    s += `<path d="M${f(x0)} ${f(-46 + yv)} q${f(sd * 1.5)} 14 ${f(sd * -0.5)} ${f(24 * bc.le)}" stroke="#bfe3f5" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="${f(0.85 * bc.le)}"/>`;
    s += `<circle cx="${f(x0 - sd * 0.5)}" cy="${f(-46 + yv + 25 * bc.le)}" r="2" fill="#d8f0fb" opacity="${f(bc.le)}"/>`;
  }
  return s;
}

function veMatMot(h, bc, sd, sx, yv, u) {
  const M = h.mat;
  const ew = M.matRong * (1 - Math.max(0, u * sd) * 0.28), eh = M.matCao;
  const cx = sx(sd * M.matCach), cy = -52 + yv + bc.lid * 1.2;
  const xech = M.xech;                                       // đuôi mắt nâng
  const mo = clamp(bc.mo, 0, 1.3);
  const inX = cx - sd * ew, outX = cx + sd * ew, inY = cy + 0.8, outY = cy - xech;
  const tilt = bc.mi;                                        // + : giận (mí trong hạ), - : buồn (mí ngoài rủ)
  const top = cy - eh * 1.75 * mo;
  const bot = cy + eh * (0.9 + (M.tron || 0) * 0.55 - bc.lid * 0.7) * Math.max(mo, 0.35);
  const dao = M.daoMi || '#2a1a17';
  if (mo < 0.12) {                                           // nhắm mắt
    const cong = bc.khoe > 0.5 ? -3 : 2.5;
    return `<path d="M${f(inX)} ${f(inY)} Q${f(cx)} ${f(cy + cong)} ${f(outX)} ${f(outY)}" stroke="${dao}" stroke-width="2.2" fill="none" stroke-linecap="round"/>` +
      (M.haiMi ? `<path d="M${f(inX + sd * 3)} ${f(inY - 4)} Q${f(cx)} ${f(cy - 3.5)} ${f(outX - sd * 2)} ${f(outY - 3.5)}" stroke="${mau(h.da, -0.25)}" stroke-width="1" fill="none"/>` : '');
  }
  const c1 = [lerp(inX, outX, 0.3), top + (tilt > 0 ? tilt * eh * 1.6 : 0)];
  const c2 = [lerp(inX, outX, 0.72), top + (tilt < 0 ? -tilt * eh * 1.6 : 0)];
  const upper = `M${f(inX)} ${f(inY)} C${pt(c1)} ${pt(c2)} ${f(outX)} ${f(outY)}`;
  const lower = `C${f(lerp(inX, outX, 0.7))} ${f(bot + 1)} ${f(lerp(inX, outX, 0.28))} ${f(bot + 1)} ${f(inX)} ${f(inY)}`;
  const id = uid('m');
  let s = `<defs><clipPath id="${id}"><path d="${upper} ${lower}Z"/></clipPath></defs>`;
  s += `<path d="${upper} ${lower}Z" fill="${bc.doMat ? mau('#fbeeee', -0.02 * bc.doMat) : '#fbf8f4'}"/>`;
  const ir = M.trongMat * Math.min(1, ew / 10.5);
  const gx = cx + bc.nhin[0] * ew * 0.38, gy = cy - eh * 0.25 + bc.nhin[1] * 2.2;
  s += `<g clip-path="url(#${id})"><circle cx="${f(gx)}" cy="${f(gy)}" r="${f(ir)}" fill="${M.mauMat || '#3b2418'}"/>` +
    `<circle cx="${f(gx)}" cy="${f(gy)}" r="${f(ir * 0.52)}" fill="#120a08"/>` +
    `<circle cx="${f(gx + 1.8)}" cy="${f(gy - 2)}" r="${f(ir * 0.28)}" fill="#fff" opacity="0.95"/>` +
    `<path d="${upper} L${f(outX)} ${f(top - 10)} L${f(inX)} ${f(top - 10)}Z" fill="${mau(h.da, -0.12)}" opacity="0.35"/></g>`;
  // đường mí trên (lông mi) — dày ở đuôi, không kẻ dài ra ngoài
  s += `<path d="${upper}" stroke="${dao}" stroke-width="${f(M.miDay || 2.4)}" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M${f(lerp(inX, outX, 0.6))} ${f(lerp(top, outY, 0.55) - 0.5)} Q${f(lerp(inX, outX, 0.86))} ${f(outY - 2.2)} ${f(outX + sd * (1.4 + (M.duoiMi || 0)))} ${f(outY - 0.6 - (M.duoiMi || 0) * 0.55)}" stroke="${dao}" stroke-width="${f((M.miDay || 2.4) * 0.9)}" fill="none" stroke-linecap="round"/>`;
  if (M.haiMi) s += `<path d="M${f(lerp(inX, outX, 0.18))} ${f(lerp(inY, top, 0.7) - 3.2)} C${f(c1[0])} ${f(c1[1] - 4)} ${f(c2[0])} ${f(c2[1] - 4)} ${f(outX - sd * 1)} ${f(outY - 3.6)}" stroke="${mau(h.da, -0.28)}" stroke-width="1.1" fill="none"/>`;
  s += `<path d="M${f(inX + sd * 2)} ${f(inY + 0.5)} ${lower.replace(/^C/, 'C')}" stroke="${mau(h.da, -0.25)}" stroke-width="0.9" fill="none" opacity="0.6"/>`;
  if (bc.doMat) s += `<path d="M${f(inX)} ${f(inY + 1)} Q${f(cx)} ${f(bot + 3)} ${f(outX)} ${f(outY + 1)}" stroke="#d9787a" stroke-width="2" fill="none" opacity="${f(0.5 * bc.doMat)}"/>`;
  if (h.trang.mat) s += `<path d="${upper} L${f(outX)} ${f(top - 7)} L${f(inX)} ${f(top - 6)}Z" fill="${h.trang.mat}" opacity="0.22"/>`;
  if (M.tui) s += `<path d="M${f(inX + sd * 2)} ${f(bot + 4)} Q${f(cx)} ${f(bot + 8)} ${f(outX - sd * 1)} ${f(outY + 4)}" stroke="${mau(h.da, -0.25)}" stroke-width="1.2" fill="none" opacity="${M.tui}"/>`;
  return s;
}

function veMay(h, bc, sd, sx, yv) {
  const M = h.mat, Y = h.may;
  const baseY = -66 + (Y.cao || 0) + yv - bc.may * 5;
  const inX = sx(sd * (M.matCach - Y.dai * 0.42)), outX = sx(sd * (M.matCach + Y.dai * 0.6));
  let inY = baseY + 1.5 - bc.mayTrong * 5 + bc.mayCau * 4.5, outY = baseY + 1 + Y.duoi;
  const inXX = inX + sd * bc.mayCau * 2;
  const cong = Y.cong, day = Y.day;
  const midX = lerp(inXX, outX, 0.55), midY = Math.min(inY, outY) - cong - bc.mayTrong * 1.5;
  // nét mày dạng hình thoi mảnh: đầu dày, đuôi nhọn
  const d = `M${f(inXX)} ${f(inY + day * 0.5)} Q${f(midX)} ${f(midY + day * 0.4)} ${f(outX)} ${f(outY)} Q${f(midX)} ${f(midY - day * 0.7)} ${f(inXX)} ${f(inY - day * 0.6)}Z`;
  return `<path d="${d}" fill="${Y.mau}" opacity="${Y.dam ?? 0.95}"/>`;
}

function veMieng(h, bc, mx, my) {
  const L = h.moi, w = L.rong * (1 + bc.rong * 0.22), ha = clamp(bc.ha, 0, 1);
  const kL = bc.khoe * 3 + bc.lech * 0, kR = bc.khoe * 3 + bc.lech * 4.2;   // khoé phải nhếch
  const lx = mx - w, rx = mx + w, ly = my - kL, ry = my - kR;
  const doMo = ha * 12;
  const moiTren = L.day * 0.8 * (L.tren || 1), moiDuoi = L.day * 1.05 * (L.duoi || 1);
  const son = L.son, moiNen = L.nen;
  let s = '';
  if (doMo > 0.8) {
    const top = `M${f(lx)} ${f(ly)} Q${f(mx - w * 0.5)} ${f(my - 1 - doMo * 0.25)} ${f(mx)} ${f(my - 0.6 - doMo * 0.2)} Q${f(mx + w * 0.5)} ${f(my - 1 - doMo * 0.25)} ${f(rx)} ${f(ry)}`;
    const bot = `Q${f(mx + w * 0.4)} ${f(my + doMo)} ${f(mx)} ${f(my + doMo + 0.5)} Q${f(mx - w * 0.4)} ${f(my + doMo)} ${f(lx)} ${f(ly)}`;
    s += `<path d="${top} ${bot}Z" fill="#5a1f1f"/>`;
    if (ha > 0.3) s += `<path d="M${f(mx - w * 0.55)} ${f(my - 0.5)} Q${f(mx)} ${f(my + 2.2)} ${f(mx + w * 0.55)} ${f(my - 0.5)}Z" fill="#f4efe8"/>`;
    s += `<path d="${top} Q${f(mx)} ${f(my - moiTren - 2 - doMo * 0.2)} ${f(lx)} ${f(ly)}Z" fill="${moiNen}"/>`;
    s += `<path d="M${f(lx + 1)} ${f(ly + 0.5)} Q${f(mx)} ${f(my + doMo + moiDuoi + 1.5)} ${f(rx - 1)} ${f(ry + 0.5)} ${bot.replace(/^Q/, 'Q')}" fill="${moiNen}"/>`;
  } else {
    const cupid = `M${f(lx)} ${f(ly)} Q${f(mx - w * 0.55)} ${f(my - moiTren - 0.5)} ${f(mx - 2)} ${f(my - moiTren)} Q${f(mx)} ${f(my - moiTren + 1)} ${f(mx + 2)} ${f(my - moiTren)} Q${f(mx + w * 0.55)} ${f(my - moiTren - 0.5)} ${f(rx)} ${f(ry)}`;
    const line = `Q${f(mx)} ${f(my + 0.8)} ${f(lx)} ${f(ly)}`;
    s += `<path d="${cupid} ${line}Z" fill="${moiNen}"/>`;
    s += `<path d="M${f(lx)} ${f(ly)} Q${f(mx)} ${f(my + 0.8)} ${f(rx)} ${f(ry)} Q${f(mx + w * 0.3)} ${f(my + moiDuoi + 1.5)} ${f(mx)} ${f(my + moiDuoi + 1.6)} Q${f(mx - w * 0.3)} ${f(my + moiDuoi + 1.5)} ${f(lx)} ${f(ly)}Z" fill="${moiNen}"/>`;
    s += `<path d="M${f(lx)} ${f(ly)} Q${f(mx)} ${f(my + 0.8)} ${f(rx)} ${f(ry)}" stroke="${mau(moiNen, -0.45)}" stroke-width="1.1" fill="none"/>`;
  }
  // son kiểu "cắn môi": chỉ đậm ở lòng môi
  if (son) {
    const id = uid('son');
    s += `<defs><radialGradient id="${id}" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${son.mau}" stop-opacity="${son.dam}"/><stop offset="${son.lan}" stop-color="${son.mau}" stop-opacity="${son.dam * 0.85}"/><stop offset="1" stop-color="${son.mau}" stop-opacity="0"/></radialGradient></defs>`;
    s += `<ellipse cx="${f(mx)}" cy="${f(my + 0.5 + doMo * 0.4)}" rx="${f(w * 0.78)}" ry="${f(moiDuoi * 0.8 + 1.5 + doMo * 0.5)}" fill="url(#${id})"/>`;
  }
  s += `<ellipse cx="${f(mx + 1)}" cy="${f(my + moiDuoi * 0.7 + doMo)}" rx="${f(w * 0.3)}" ry="0.9" fill="#fff" opacity="0.35"/>`;
  return s;
}

function hoaTai(k, x, y, lac) {
  const r = rad(lac * 12);
  const dx = Math.sin(r) * 12, dy = Math.cos(r) * 12;
  if (k === 'ngoc') return `<circle cx="${f(x)}" cy="${f(y)}" r="2.6" fill="#f3efe3" stroke="#bba982" stroke-width="0.8"/><circle cx="${f(x)}" cy="${f(y + 5.5)}" r="2.4" fill="#f3efe3" stroke="#bba982" stroke-width="0.8"/>`;
  return `<circle cx="${f(x)}" cy="${f(y)}" r="2.2" fill="#e0b04a"/><line x1="${f(x)}" y1="${f(y)}" x2="${f(x + dx * 0.5)}" y2="${f(y + dy * 0.5)}" stroke="#c9952e" stroke-width="1.2"/>` +
    `<path d="M${f(x + dx * 0.5)} ${f(y + dy * 0.5)} q-3.4 5 0 ${f(10)} q3.4 -5 0 -10z" fill="#e9b949" stroke="#b7862a" stroke-width="0.8" transform="rotate(${f(-lac * 12)} ${f(x + dx * 0.5)} ${f(y + dy * 0.5)})"/>`;
}

// ---------- tóc + mũ ----------
function veTocSau(h, dau) {
  const T = h.toc, c = T.mau;
  if (T.kieu === 'thap') {         // búi thấp sau gáy (tháo trâm)
    return `<path d="M-46 -44 C-54 -84 -44 -120 0 -127 C44 -120 54 -84 46 -44 C40 -36 -40 -36 -46 -44Z" fill="${c}"/>` +
      `<ellipse cx="0" cy="6" rx="22" ry="11" fill="${mau(c, 0.05)}"/>`;
  }
  if (T.kieu === 'xoa') {          // tóc xõa dài sau lưng (tháo hết trâm, thỉnh tội)
    const cw = h.mat.gom;
    return `<path d="M${-cw - 6} -60 C${-cw - 14} -112 -30 -134 0 -136 C30 -134 ${cw + 14} -112 ${cw + 6} -60 C${cw + 16} 0 ${cw + 22} 70 ${cw + 12} 140 C20 156 -20 156 ${-cw - 12} 140 C${-cw - 22} 70 ${-cw - 16} 0 ${-cw - 6} -60Z" fill="${c}"/>` +
      `<path d="M${-cw + 4} 0 C${-cw} 60 ${-cw + 6} 110 ${-cw + 2} 140 M${cw - 4} 0 C${cw} 60 ${cw - 6} 110 ${cw - 2} 140" stroke="${mau(c, 0.25)}" stroke-width="2" fill="none" opacity="0.5"/>`;
  }
  if (T.kieu === 'nam') {          // nửa sau đầu còn tóc: viền tối sau tai và đỉnh đầu
    const cw = h.mat.gom;
    return `<path d="M${-cw - 5} -56 C${-cw - 11} -112 -22 -141 0 -142 C22 -141 ${cw + 11} -112 ${cw + 5} -56 C${cw} -44 ${-cw} -44 ${-cw - 5} -56Z" fill="${c}"/>`;
  }
  if (T.kieu === 'haibui') {
    let b = '';
    for (const sd of [-1, 1]) b += `<circle cx="${sd * 30}" cy="-128" r="20" fill="${c}"/><path d="M${sd * 30 - 14} -134 q14 -10 28 0" stroke="${mau(c, 0.3)}" stroke-width="2" fill="none" opacity="0.5"/>`;
    return b + `<path d="M-47 -46 C-55 -84 -44 -122 0 -130 C44 -122 55 -84 47 -46 C40 -38 -40 -38 -47 -46Z" fill="${c}"/>`;
  }
  return `<path d="M-47 -46 C-55 -84 -44 -122 0 -130 C44 -122 55 -84 47 -46 C40 -38 -40 -38 -47 -46Z" fill="${c}"/>`;
}

function veTocTruoc(h, dau) {
  const T = h.toc, c = T.mau, bong = mau(c, 0.22);
  const u = dau.u || 0, v = dau.v || 0, cw = h.mat.gom;
  let s = '';
  if (T.kieu === 'nam') {          // trán cạo nhẵn tới đỉnh đầu, ánh xanh chân tóc
    const fw = h.mat.tran, d = `M${-fw - 1} -95 C${-cw - 3} -104 ${-cw + 3} -132 0 -135 C${cw - 3} -132 ${cw + 3} -104 ${fw + 1} -95Z`;
    return `<path d="${d}" fill="${h.da}" stroke="${mau(h.da, -0.16)}" stroke-width="1.2"/><path d="${d}" fill="#566577" opacity="${T.cao ?? 0.2}"/>`;
  }
  if (T.kieu === 'bim') s += bimToc(h, c);
  // mái rẽ ngôi giữa ôm hai bên thái dương
  const px = u * 6, hl = -94 - (T.chan || 0) + v * 6;
  s += `<path d="M${f(px)} ${f(hl - 2)} C${f(px - 18)} ${f(hl - 4)} ${f(-cw + 2)} ${f(hl + 12)} ${f(-cw - 3)} -50 C${f(-cw - 9)} -72 ${f(-cw - 8)} -108 ${f(-20)} -126 C${f(-6)} -132 ${f(6)} -132 ${f(20)} -126 C${f(cw + 8)} -108 ${f(cw + 9)} -72 ${f(cw + 3)} -50 C${f(cw - 2)} ${f(hl + 12)} ${f(px + 18)} ${f(hl - 4)} ${f(px)} ${f(hl - 2)}Z" fill="${c}"/>`;
  s += `<path d="M${f(px - 4)} ${f(hl - 8)} C${f(px - 20)} ${f(hl - 12)} ${f(-cw + 4)} ${f(hl)} ${f(-cw - 3)} -66" stroke="${bong}" stroke-width="3" fill="none" opacity="0.55" stroke-linecap="round"/>`;
  s += `<path d="M${f(px + 4)} ${f(hl - 8)} C${f(px + 20)} ${f(hl - 12)} ${f(cw - 4)} ${f(hl)} ${f(cw + 3)} -66" stroke="${bong}" stroke-width="3" fill="none" opacity="0.4" stroke-linecap="round"/>`;
  s += `<path d="M${f(px)} ${f(hl - 2)} L${f(px * 0.5)} -126" stroke="${mau(c, -0.4)}" stroke-width="1.2"/>`;
  if (T.kieu === 'xoa') for (const sd of [-1, 1]) s += `<path d="M${f(sd * (cw - 2))} -100 C${f(sd * (cw + 8))} -60 ${f(sd * (cw + 4))} -10 ${f(sd * (cw + 10))} 60 L${f(sd * (cw - 6))} 64 C${f(sd * (cw - 8))} 0 ${f(sd * (cw - 4))} -50 ${f(sd * (cw - 12))} -96Z" fill="${c}"/>`;
  if (T.soiRoi) for (const [x0, y0, k] of [[-cw - 1, -70, -1], [cw + 1, -66, 1], [-cw + 3, -80, -1]].slice(0, T.soiRoi)) {
    s += `<path d="M${f(x0)} ${f(y0)} c${f(k * 5)} 14 ${f(k * -3)} 26 ${f(k * 2)} ${f(40)}" stroke="${c}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
  }
  if (T.cai && !T.ban) for (const o of T.cai) s += doTrangSuc(o, o.y ?? -116);
  if (T.kieu === 'haibui') for (const sd of [-1, 1]) s += doTrangSuc({loai: 'hoa', x: sd * 40, co: 0.55, mau: T.hoa || '#f3d6dd', tam: '#e0b04a', dy: 0}, -134);
  if (T.uot) s += `<path d="M-18 -122 C-30 -114 -40 -96 -44 -74 M18 -122 C30 -114 40 -96 44 -74" stroke="#a9bccf" stroke-width="2" fill="none" opacity="0.45" stroke-linecap="round"/>`;
  return s;
}

// bím tóc dài vắt trước vai (thiếu nữ chưa vào cung)
function bimToc(h, c) {
  const cw = h.mat.gom, T = h.toc, n = T.bimDai || 11, sd = T.ben || 1;
  let s = '';
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = sd * (cw + 4 + Math.sin(t * 2.2) * 10), y = -48 + i * 22;
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(10 - t * 3)}" ry="14" fill="${c}" stroke="${mau(c, -0.4)}" stroke-width="0.8" transform="rotate(${(i % 2 ? 22 : -22) * sd} ${f(x)} ${f(y)})"/>`;
    s += `<path d="M${f(x - 4)} ${f(y - 6)} q4 4 8 0" stroke="${mau(c, 0.35)}" stroke-width="1.6" fill="none" opacity="0.6"/>`;
  }
  const ex = sd * (cw + 4 + Math.sin(2.2) * 10), ey = -48 + (n - 1) * 22 + 12;
  s += `<path d="M${f(ex - 5)} ${f(ey)} L${f(ex - 7)} ${f(ey + 26)} L${f(ex + 7)} ${f(ey + 26)} L${f(ex + 5)} ${f(ey)}Z" fill="${c}"/>`;
  if (T.no === null) {             // dây buộc gọn, có hạt ngọc (tiểu thư nhà quan)
    const dc = T.day || '#2c3f78';
    s += `<rect x="${f(ex - 7)}" y="${f(ey - 3)}" width="14" height="7" rx="2" fill="${dc}"/><path d="M${f(ex)} ${f(ey + 4)} V${f(ey + 30)}" stroke="${dc}" stroke-width="2.2"/><circle cx="${f(ex)}" cy="${f(ey + 33)}" r="3.6" fill="${T.hat || '#e9e4da'}" stroke="#8a8270" stroke-width="0.6"/>`;
  } else {
    const nc = T.no || '#c0392b';
    s += `<path d="M${f(ex)} ${f(ey)} l-14 -7 l0 14z M${f(ex)} ${f(ey)} l14 -7 l0 14z" fill="${nc}"/><path d="M${f(ex - 2)} ${f(ey + 2)} l-6 20 M${f(ex + 2)} ${f(ey + 2)} l7 18" stroke="${nc}" stroke-width="3"/>`;
  }
  return s;
}

// mũ nam: quả dưa (thường ngày), mũ lông đỏ (triều/quan/thái giám), mũ lông thảo nguyên
function veMuNam(h) {
  const M = h.mu; if (!M) return '';
  const cw = h.mat.gom; let s = '';
  if (M.kieu === 'quadua') {
    const c = M.mau || '#1c1a1e';
    s += `<path d="M${-cw - 4} -97 C${-cw - 6} -130 -26 -147 0 -148 C26 -147 ${cw + 6} -130 ${cw + 4} -97 Q0 -103 ${-cw - 4} -97Z" fill="${c}" stroke="${mau(c, -0.4)}" stroke-width="1.2"/>`;
    for (const x of [-0.55, -0.2, 0.2, 0.55]) s += `<path d="M${f(x * (cw + 4))} -101 Q${f(x * (cw + 2) * 0.7)} -133 0 -147" stroke="${mau(c, 0.28)}" stroke-width="1.2" fill="none" opacity="0.7"/>`;
    s += `<path d="M${-cw - 5} -97 Q0 -103 ${cw + 5} -97 L${cw + 5} -90 Q0 -96 ${-cw - 5} -90Z" fill="${mau(c, -0.25)}"/>`;
    s += `<circle cx="0" cy="-150" r="6.5" fill="${M.num || '#b3261e'}" stroke="#6e1410" stroke-width="1"/>`;
    if (M.ngoc) s += `<rect x="-7" y="-113" width="14" height="10" rx="2.5" fill="${M.ngoc}" stroke="#6f8a68" stroke-width="0.9"/>`;
    return s;
  }
  if (M.kieu === 'long') {           // mũ lông thảo nguyên: vành lông dày, chóp vải màu, núm vàng
    const c = M.mau || '#2f5d8a', l = M.vanh || '#6b4a2e';
    s += `<path d="M${-cw + 2} -122 C${-cw} -158 -16 -171 0 -172 C16 -171 ${cw} -158 ${cw - 2} -122Z" fill="${c}" stroke="${mau(c, -0.35)}" stroke-width="1.2"/>`;
    s += `<path d="M-10 -168 Q-4 -140 -12 -124 M10 -168 Q4 -140 12 -124" stroke="${mau(c, 0.25)}" stroke-width="1.5" fill="none" opacity="0.6"/>`;
    s += `<circle cx="0" cy="-174" r="5.5" fill="#e0b04a" stroke="#9c7322" stroke-width="1"/>`;
    s += `<path d="M${-cw - 15} -90 C${-cw - 20} -110 ${-cw - 14} -128 ${-cw} -131 Q0 -136 ${cw} -131 C${cw + 14} -128 ${cw + 20} -110 ${cw + 15} -90 Q0 -99 ${-cw - 15} -90Z" fill="${l}" stroke="${mau(l, -0.35)}" stroke-width="1.4"/>`;
    for (let i = 0; i < 16; i++) { const x = -cw - 12 + i * ((2 * cw + 24) / 15), y = -112 + Math.sin(i * 1.7) * 4; s += `<path d="M${f(x)} ${f(y + 8)} l${i % 2 ? 2 : -2} -12" stroke="${mau(l, 0.3)}" stroke-width="1.6" opacity="0.7"/>`; }
    return s;
  }
  // mũ lông đỏ (noãn mạo): chóp tua đỏ, vành lật nhung đen, đỉnh ngọc theo phẩm
  const k = M.kieu === 'thaigiam' ? 0.9 : 1, vanh = M.vanh || '#231c1a', tua = M.tua || '#b3261e';
  const bw = cw + 9 * k, tw = cw + 19 * k, by = -92, ty = -124;
  s += `<path d="M${f(-cw - 10)} ${ty + 2} C${f(-cw - 6)} -152 -20 ${f(-170 - 6 * k)} 0 ${f(-172 - 6 * k)} C20 ${f(-170 - 6 * k)} ${f(cw + 6)} -152 ${f(cw + 10)} ${ty + 2}Z" fill="${tua}"/>`;
  for (let i = -5; i <= 5; i++) s += `<path d="M0 ${f(-172 - 6 * k)} Q${f(i * (cw + 8) / 7)} -150 ${f(i * (cw + 9) / 5)} ${ty + 1}" stroke="${mau(tua, -0.28)}" stroke-width="1.3" fill="none"/>`;
  if (M.long) s += `<path d="M6 -168 C40 -160 ${cw + 40} -120 ${cw + 36} -70 C${cw + 30} -90 ${cw + 18} -130 4 -160Z" fill="#3f6b4a"/><ellipse cx="${cw + 34}" cy="-80" rx="7" ry="10" fill="#2a4f8a" stroke="#d8b24a" stroke-width="2"/>`;
  s += `<path d="M${f(-bw)} ${by} L${f(bw)} ${by} L${f(tw)} ${ty} Q0 ${ty - 6} ${f(-tw)} ${ty}Z" fill="${vanh}" stroke="${mau(vanh, -0.4)}" stroke-width="1.2"/>`;
  s += `<path d="M${f(-tw + 3)} ${ty + 3} Q0 ${ty - 3} ${f(tw - 3)} ${ty + 3}" stroke="${mau(vanh, 0.35)}" stroke-width="1.4" fill="none" opacity="0.6"/>`;
  const dt = -172 - 6 * k, d = M.dinh || '#c0392b';
  s += `<rect x="-3" y="${f(dt - 8)}" width="6" height="9" fill="#d4a540"/>`;
  if (M.vua) s += `<circle cx="0" cy="${f(dt - 14)}" r="8" fill="#e8c34a" stroke="#9c7322" stroke-width="1.2"/><circle cx="0" cy="${f(dt - 24)}" r="5" fill="#f4efe3" stroke="#bba982"/><circle cx="0" cy="${f(dt - 32)}" r="3.5" fill="#e8c34a"/>`;
  else s += `<circle cx="0" cy="${f(dt - 14)}" r="${f(7 * k)}" fill="${d}" stroke="${mau(d, -0.4)}" stroke-width="1"/><circle cx="-2" cy="${f(dt - 16)}" r="2" fill="#fff" opacity="0.6"/>`;
  return s;
}

function veMu(h, dau) {
  const T = h.toc, c = T.mau;
  if (!T.ban) return '';
  const B = T.ban, w = B.rong, y0 = -170, hh = 34;
  let s = '';
  // chân tóc dựng lên đỡ bản (giá đỡ)
  s += `<path d="M-26 -124 C-30 -140 -24 -152 -14 ${y0 + hh - 2} L14 ${y0 + hh - 2} C24 -152 30 -140 26 -124Z" fill="${c}"/>`;
  // tua rủ hai bên (lưu tô) — vẽ trước bản để bản đè chân tua
  for (const tua of B.tua || []) {
    const x = tua.x, lac = dau.lacTua || 0, len = tua.dai;
    const ex = x + Math.sin(rad(lac * 10)) * len, ey = y0 + hh + Math.cos(rad(lac * 10)) * len;
    s += `<path d="M${f(x)} ${f(y0 + hh)} L${f(ex)} ${f(ey)}" stroke="${tua.mau}" stroke-width="2"/>`;
    if (tua.kieu === 'ngoc') for (let i = 1; i <= 4; i++) s += `<circle cx="${f(lerp(x, ex, i / 4))}" cy="${f(lerp(y0 + hh, ey, i / 4))}" r="2.4" fill="#f3efe3" stroke="#b8a57c" stroke-width="0.6"/>`;
    else s += `<path d="M${f(ex - 5)} ${f(ey)} L${f(ex + 5)} ${f(ey)} L${f(ex + 7)} ${f(ey + 26)} L${f(ex - 7)} ${f(ey + 26)}Z" fill="${tua.mau}"/><circle cx="${f(ex)}" cy="${f(ey)}" r="4" fill="#e3b347"/>`;
  }
  // bản đại lạp sí: hơi loe hai đầu, sa tanh đen có ánh
  const id = uid('ban');
  s += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mau(B.mau, 0.18)}"/><stop offset="0.45" stop-color="${B.mau}"/><stop offset="1" stop-color="${mau(B.mau, -0.35)}"/></linearGradient></defs>`;
  s += `<path d="M${-w} ${y0 + 3} Q0 ${y0 - 4} ${w} ${y0 + 3} L${w - 4} ${y0 + hh} Q0 ${y0 + hh - 3} ${-w + 4} ${y0 + hh}Z" fill="url(#${id})" stroke="${mau(B.mau, -0.5)}" stroke-width="1.2"/>`;
  s += `<path d="M${-w + 8} ${y0 + 6} Q0 ${y0 + 1} ${w - 8} ${y0 + 6}" stroke="${mau(B.mau, 0.45)}" stroke-width="1.4" fill="none" opacity="0.6"/>`;
  // trang sức trên bản
  for (const o of B.do || []) s += doTrangSuc(o, y0 + hh / 2);
  return s;
}

function doTrangSuc(o, y) {
  const x = o.x, k = o.co || 1;
  if (o.loai === 'bao') {          // huy hiệu vàng giữa bản
    return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(13 * k)}" fill="#e2b34c" stroke="#a87b22" stroke-width="1.4"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(8 * k)}" fill="none" stroke="#a87b22" stroke-width="1.2"/>` +
      `<circle cx="${f(x)}" cy="${f(y)}" r="${f(3.2 * k)}" fill="#c0392b"/>`;
  }
  if (o.loai === 'van') {          // hoa văn vàng (vân mây)
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k)})" fill="none" stroke="#e0b04a" stroke-width="2.2" stroke-linecap="round">` +
      `<path d="M-16 4 C-16 -6 -4 -8 -4 0 C-4 6 -12 6 -10 0"/><path d="M16 4 C16 -6 4 -8 4 0 C4 6 12 6 10 0"/><path d="M-4 0 L4 0"/></g>`;
  }
  if (o.loai === 'hoa') {          // hoa lụa
    const c = o.mau || '#f4f1ea', tam = o.tam || '#e6b84a';
    let s = `<g transform="translate(${f(x)} ${f(y + (o.dy || 0))}) scale(${f(k)})">`;
    for (let i = 0; i < 5; i++) s += `<ellipse cx="0" cy="-7" rx="5.5" ry="8" fill="${c}" stroke="${mau(c, -0.18)}" stroke-width="0.8" transform="rotate(${i * 72})"/>`;
    return s + `<circle r="4" fill="${tam}"/></g>`;
  }
  if (o.loai === 'tram') {         // trâm cài xiên
    return `<g transform="translate(${f(x)} ${f(y)}) rotate(${o.xoay || -20})"><line x1="-22" y1="0" x2="22" y2="0" stroke="#d4a540" stroke-width="2.4"/><circle cx="-22" cy="0" r="4.5" fill="#e9c15a" stroke="#a87b22"/></g>`;
  }
  return '';
}

// ---------- áo ----------
function veAo(h, than) {
  const A = h.ao, nen = A.mau, vien = A.vien, q = than.quy || 0;
  const id = uid('ao');
  const Y = q * 210 + (than.cuiThan || 0) * 40;
  const y0 = -440 + Y, hem = -12;
  // dáng áo: đứng = áo dài thẳng; quỳ = phần dưới thành khối loe trên nền
  let d;
  const r = q > 0.1 && q < 0.5 ? Math.min(1, (q - 0.1) / 0.32) : 0;       // khuỵu gối (vạn phúc, đả thiên): vạt áo loe, hiện gối
  if (r > 0) {
    const hy = -150 + r * 34, wh = 84 + r * 14, wb = (A.nam ? 92 : 100) + r * 26, hb = A.nam ? hem - 22 * (1 - r) : hem;
    d = `M-16 ${y0 - 14} C-34 ${y0 - 8} -56 ${y0 + 2} -66 ${y0 + 18} C-74 ${y0 + 60} -80 ${f(hy - 50)} -${f(wh)} ${f(hy)} C-${f(wh + 14 + r * 10)} ${f(hy + 50)} -${f(wb + 4)} ${f(hb - 14)} -${f(wb)} ${f(hb)} L${f(wb)} ${f(hb)} C${f(wb + 4)} ${f(hb - 14)} ${f(wh + 14 + r * 10)} ${f(hy + 50)} ${f(wh)} ${f(hy)} C80 ${f(hy - 50)} 74 ${y0 + 60} 66 ${y0 + 18} C56 ${y0 + 2} 34 ${y0 - 8} 16 ${y0 - 14}Z`;
  } else if (q < 0.5 && A.nam) {
    d = `M-16 ${y0 - 14} C-36 ${y0 - 8} -58 ${y0 + 2} -68 ${y0 + 18} C-76 ${y0 + 70} -80 -250 -82 -150 L-88 ${hem - 22} L88 ${hem - 22} L82 -150 C80 -250 76 ${y0 + 70} 68 ${y0 + 18} C58 ${y0 + 2} 36 ${y0 - 8} 16 ${y0 - 14}Z`;
  } else if (q < 0.5) {
    d = `M-16 ${y0 - 14} C-34 ${y0 - 8} -54 ${y0 + 2} -64 ${y0 + 18} C-74 ${y0 + 70} -80 -250 -86 -150 L-98 ${hem} L98 ${hem} L86 -150 C80 -250 74 ${y0 + 70} 64 ${y0 + 18} C54 ${y0 + 2} 34 ${y0 - 8} 16 ${y0 - 14}Z`;
  } else {
    const hip = -96;          // hông khi quỳ
    d = `M-16 ${y0 - 14} C-34 ${y0 - 8} -54 ${y0 + 2} -64 ${y0 + 18} C-70 ${y0 + 60} -78 ${hip - 30} -92 ${hip} C-126 ${hip + 30} -134 ${hem - 10} -120 ${hem} L120 ${hem} C134 ${hem - 10} 126 ${hip + 30} 92 ${hip} C78 ${hip - 30} 70 ${y0 + 60} 64 ${y0 + 18} C54 ${y0 + 2} 34 ${y0 - 8} 16 ${y0 - 14}Z`;
  }
  let s = `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>`;
  s += `<path d="${d}" fill="${nen}" stroke="${mau(nen, -0.3)}" stroke-width="1.8"/>`;
  s += `<g clip-path="url(#${id})">`;
  // bóng hai bên sườn (khối phẳng)
  s += `<path d="M-110 ${y0} L-62 ${y0} C-70 -300 -74 -150 -80 0 L-110 0Z" fill="${mau(nen, -0.1)}" opacity="0.7"/>`;
  // hoa văn rải
  if (A.hoaVan) s += hoaVanAo(A.hoaVan, q);
  if (r > 0) {             // nếp vải trên gối trái người mặc (phải màn hình) đưa ra trước, gối phải chạm nền
    const hy = -150 + r * 34;
    s += `<path d="M14 ${f(hy - 6)} Q${f(56 + r * 10)} ${f(hy - 26 * r)} ${f(96 + r * 16)} ${f(hy + 34)}" stroke="${mau(nen, -0.28)}" stroke-width="3" fill="none" opacity="${f(0.4 + 0.5 * r)}"/>`;
    s += `<path d="M22 ${f(hy + 8)} Q${f(52 + r * 8)} ${f(hy - 8 * r)} ${f(88 + r * 12)} ${f(hy + 44)} L${f(88 + r * 12)} ${f(hy + 90)} Q50 ${f(hy + 40)} 18 ${f(hy + 50)}Z" fill="${mau(nen, 0.08)}" opacity="${f(0.5 * r)}"/>`;
    s += `<path d="M-20 ${f(hy + 20)} Q-60 ${f(hy + 60)} -${f(92 + r * 20)} ${f(hem - 30)}" stroke="${mau(nen, -0.22)}" stroke-width="2.5" fill="none" opacity="${f(0.5 * r)}"/>`;
  }
  // viền gấu áo (áo nam: sóng nước hải thủy nếu có)
  const hm = A.nam && q < 0.5 && r === 0 ? hem - 22 : A.nam && r > 0 ? hem - 22 * (1 - r) : hem;
  if (A.song) s += hoaVanSong(A.song, hm);
  s += `<rect x="-140" y="${hm - (A.nam ? 14 : 22)}" width="280" height="${A.nam ? 14 : 22}" fill="${vien}"/>`;
  if (A.vien2) s += `<rect x="-140" y="${hem - 28}" width="280" height="5" fill="${A.vien2}"/>`;
  // vạt chéo đại khâm: từ cổ lệch sang nách phải người mặc (bên trái màn hình)
  const lp = `M-6 ${y0 - 12} C-14 ${y0 + 20} -40 ${y0 + 34} -66 ${y0 + 52} L-66 ${y0 + 70} C-38 ${y0 + 52} -6 ${y0 + 40} 6 ${y0 + 2}Z`;
  s += `<path d="${lp}" fill="${vien}"/>`;
  if (A.vien2) s += `<path d="M-6 ${y0 - 4} C-16 ${y0 + 26} -40 ${y0 + 40} -66 ${y0 + 58}" stroke="${A.vien2}" stroke-width="3" fill="none"/>`;
  if (A.chamVien) for (let i = 0; i < 6; i++) {
    const t = i / 5, x = lerp(-4, -60, t), yy = lerp(y0 + 6, y0 + 60, t) + Math.sin(t * 3) * 4;
    s += `<circle cx="${f(x)}" cy="${f(yy)}" r="2.6" fill="${A.chamVien}"/>`;
  }
  if (A.gile) {
    const g = A.gile;
    s += `<path d="M-30 ${y0 - 8} C-50 ${y0} -64 ${y0 + 14} -68 ${y0 + 40} L-74 ${-190 + Y * 0.45} L-4 ${-182 + Y * 0.45} L-4 ${y0 + 30} Z" fill="${g}"/>`;
    s += `<path d="M30 ${y0 - 8} C50 ${y0} 64 ${y0 + 14} 68 ${y0 + 40} L74 ${-190 + Y * 0.45} L4 ${-182 + Y * 0.45} L4 ${y0 + 30} Z" fill="${g}"/>`;
    s += `<path d="M-4 ${y0 + 30} L-4 ${-182 + Y * 0.45} M4 ${y0 + 30} L4 ${-182 + Y * 0.45}" stroke="${A.vienGile || mau(g, -0.3)}" stroke-width="4"/>`;
    s += `<path d="M-74 ${-190 + Y * 0.45} L-4 ${-182 + Y * 0.45} L4 ${-182 + Y * 0.45} L74 ${-190 + Y * 0.45}" stroke="${A.vienGile || mau(g, -0.3)}" stroke-width="5" fill="none"/>`;
  }
  // khuy vàng
  for (const [x, yy] of [[-30, y0 + 36], [-56, y0 + 54], [-66, y0 + 110], [-68, y0 + 170]]) s += `<circle cx="${x}" cy="${yy}" r="3.2" fill="#e0b04a" stroke="#9c7322" stroke-width="0.8"/>`;
  // bổ tử tròn trước ngực (hoàng tộc): rồng cuộn vàng trên nền đậm
  if (A.bo) s += boTu(A.bo, 0, y0 + 92);
  s += `</g>`;
  // phi lĩnh (khăn choàng vai nhọn) + triều châu
  if (A.phiLinh) {
    const P = A.phiLinh;
    s += `<path d="M-22 ${y0 - 10} L-86 ${y0 + 20} L-46 ${y0 + 46} L0 ${y0 + 84} L46 ${y0 + 46} L86 ${y0 + 20} L22 ${y0 - 10}Z" fill="${P.mau}" stroke="${P.vien || '#e0b04a'}" stroke-width="4" stroke-linejoin="round"/>`;
    s += boTu({nen: P.mau, vang: '#e0b04a', co: 0.6}, -46, y0 + 26) + boTu({nen: P.mau, vang: '#e0b04a', co: 0.6}, 46, y0 + 26);
  }
  if (A.chau) {
    const c = A.chau, N = 26;
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = Math.PI * t, x = -Math.cos(a) * 24, yy = y0 - 8 + Math.sin(a) * 175 * (0.5 + 0.5 * Math.sin(a));
      s += `<circle cx="${f(x * (1 + Math.sin(a) * 0.3))}" cy="${f(yy)}" r="${i === N / 2 ? 6 : 3.6}" fill="${i % 7 === 0 ? '#3f8f7a' : c}" stroke="${mau(c, -0.45)}" stroke-width="0.7"/>`;
    }
    for (const [x0, n] of [[-30, 5], [-22, 5], [28, 5]]) for (let i = 0; i < n; i++) s += `<circle cx="${x0}" cy="${f(y0 + 60 + i * 8)}" r="2.6" fill="#c0392b"/>`;
  }
  // đai lưng + túi thơm + ngọc bội + kiếm
  if (A.dai) {
    const D = A.dai, wy = -306 + Y * 0.98;
    s += `<rect x="-72" y="${f(wy)}" width="144" height="14" rx="3" fill="${D.mau}" stroke="${mau(D.mau, -0.4)}" stroke-width="1"/>`;
    for (const x of [-48, -16, 16, 48]) s += `<rect x="${x - 6}" y="${f(wy + 2)}" width="12" height="10" rx="2" fill="#e0b04a" stroke="#9c7322" stroke-width="0.8"/>`;
    if (D.tui) for (const [x, c] of [[-56, D.tui], [58, D.tui2 || D.tui]]) {
      s += `<path d="M${x} ${f(wy + 14)} L${x} ${f(wy + 26)}" stroke="#d4a540" stroke-width="1.6"/><path d="M${x - 10} ${f(wy + 26)} Q${x - 12} ${f(wy + 52)} ${x} ${f(wy + 56)} Q${x + 12} ${f(wy + 52)} ${x + 10} ${f(wy + 26)}Z" fill="${c}" stroke="${mau(c, -0.35)}" stroke-width="1"/>`;
      s += `<path d="M${x - 2} ${f(wy + 56)} L${x - 4} ${f(wy + 80)} M${x + 2} ${f(wy + 56)} L${x + 4} ${f(wy + 80)}" stroke="${mau(c, -0.1)}" stroke-width="2"/>`;
    }
    if (D.ngoc) s += `<circle cx="34" cy="${f(wy + 40)}" r="9" fill="#cfe3c8" stroke="#7a9a74" stroke-width="1.2"/><circle cx="34" cy="${f(wy + 40)}" r="3" fill="none" stroke="#7a9a74"/><path d="M34 ${f(wy + 14)} L34 ${f(wy + 31)}" stroke="#c0392b" stroke-width="1.6"/>`;
  }
  if (A.kiem && q < 0.5) {
    const wy = -300;
    s += `<g transform="translate(-70 ${wy}) rotate(${A.kiem.goc ?? 22})"><rect x="-6" y="0" width="12" height="190" rx="4" fill="${A.kiem.vo || '#3a2418'}" stroke="#1d120c" stroke-width="1.2"/>` +
      `<rect x="-7" y="0" width="14" height="12" fill="#d4a540"/><rect x="-7" y="96" width="14" height="8" fill="#d4a540"/><path d="M-6 190 L0 202 L6 190Z" fill="#d4a540"/>` +
      `<rect x="-15" y="-8" width="30" height="7" rx="2" fill="#d4a540"/><rect x="-4" y="-46" width="8" height="38" fill="#5a2a1a"/><circle cx="0" cy="-50" r="6" fill="#d4a540"/></g>`;
  }
  return s;
}

function boTu(B, x, y) {         // huy hiệu rồng tròn
  const k = B.co || 1, v = B.vang || '#e0b04a';
  return `<g transform="translate(${x} ${f(y)}) scale(${k})"><circle r="32" fill="${B.nen}" stroke="${v}" stroke-width="3"/><circle r="27" fill="none" stroke="${v}" stroke-width="1" opacity="0.7"/>` +
    `<path d="M-14 12 C-22 0 -14 -16 0 -16 C14 -16 20 -4 12 6 C6 12 -4 10 -2 2 C0 -4 8 -4 8 2" fill="none" stroke="${v}" stroke-width="3.4" stroke-linecap="round"/>` +
    `<path d="M-14 12 L-20 20 M-8 14 L-10 22 M12 6 L20 4" stroke="${v}" stroke-width="2.4" stroke-linecap="round"/><circle cx="0" cy="-22" r="3.4" fill="#e0624f"/>` +
    `<path d="M-24 -12 q4 -4 8 0 M16 16 q4 -4 8 0" stroke="${v}" stroke-width="1.6" fill="none" opacity="0.8"/></g>`;
}

function hoaVanSong(S, hm) {     // sóng nước hải thủy ở gấu áo rồng
  let s = '';
  const c = S.mau || ['#2f5fa8', '#e0b04a', '#c0392b', '#f4efe3', '#3f8f7a'];
  for (let i = -14; i < 14; i++) s += `<path d="M${i * 12} ${hm - 14} l-22 -46" stroke="${c[((i % 5) + 5) % 5]}" stroke-width="6"/>`;
  for (let i = -6; i <= 6; i++) s += `<path d="M${i * 24 - 12} ${hm - 58} q12 -14 24 0" stroke="${c[0]}" stroke-width="3" fill="${c[3]}"/>`;
  return s;
}

function hoaVanAo(hv, q) {
  let s = '';
  const pts = [[-50, -380], [34, -360], [-20, -300], [56, -270], [-60, -220], [10, -200], [-36, -130], [50, -120], [-70, -60], [18, -60], [70, -40]];
  for (const [x, y] of pts) {
    const yy = q > 0.5 ? y * 0.55 - 10 : y;
    if (hv.loai === 'hoa') {
      s += `<g transform="translate(${x} ${f(yy)}) scale(${hv.co || 1})">`;
      for (let i = 0; i < 5; i++) s += `<ellipse cx="0" cy="-5" rx="3.6" ry="5.4" fill="${hv.mau}" transform="rotate(${i * 72})" opacity="0.9"/>`;
      s += `<circle r="2.4" fill="${hv.tam || '#c0392b'}"/>` + `<path d="M4 4 q8 4 12 -2" stroke="${hv.mau}" stroke-width="1.6" fill="none"/></g>`;
    } else if (hv.loai === 'tron') {
      s += `<circle cx="${x}" cy="${f(yy)}" r="${7 * (hv.co || 1)}" fill="none" stroke="${hv.mau}" stroke-width="1.6" opacity="0.8"/><circle cx="${x}" cy="${f(yy)}" r="${2.4 * (hv.co || 1)}" fill="${hv.mau}" opacity="0.8"/>`;
    }
  }
  return s;
}

function veCo(h) {      // cổ áo đứng + khăn cổ (lĩnh cân)
  const A = h.ao, y0 = -454;
  let s = `<path d="M-17 ${y0 - 20} L17 ${y0 - 20} L19 ${y0 + 4} L-19 ${y0 + 4}Z" fill="${A.co[0]}" stroke="${mau(A.co[0], -0.3)}" stroke-width="1"/>`;
  A.co.slice(1).forEach((c, i) => { s += `<rect x="-19" y="${y0 - 6 + i * 5}" width="38" height="4.2" fill="${c}"/>`; });
  if (A.khan) s += `<path d="M-5 ${y0 + 2} L5 ${y0 + 2} L8 ${y0 + 92} L0 ${y0 + 100} L-8 ${y0 + 92}Z" fill="${A.khan}" stroke="${mau(A.khan, -0.15)}" stroke-width="0.8"/>`;
  return s;
}

function veGiay(h, than) {
  if ((than.quy || 0) > 0.5) return '';
  const b = than.buoc || 0, c = h.ao.giay || '#2b2b33';
  let s = '';
  if (h.ao.nam) {
    for (const sd of [-1, 1]) {
      const lift = Math.max(0, Math.sin(b * Math.PI * 2 + (sd > 0 ? Math.PI : 0))) * 8;
      s += `<g transform="translate(${sd * 28} ${f(-lift)})"><path d="M-15 -52 L15 -52 L16 -10 Q20 -6 20 -2 L-18 -2 L-16 -10Z" fill="${c}" stroke="${mau(c, 0.25)}" stroke-width="1"/>` +
        `<rect x="-19" y="-5" width="40" height="6" rx="2" fill="#efe6d4"/></g>`;
    }
    return s;
  }
  for (const sd of [-1, 1]) {
    const lift = Math.max(0, Math.sin(b * Math.PI * 2 + (sd > 0 ? Math.PI : 0))) * 6;
    const x = sd * 30;
    s += `<g transform="translate(${x} ${f(-lift)})"><path d="M-17 -14 Q0 -24 17 -14 L15 -6 L-15 -6Z" fill="${c}"/>` +
      `<path d="M-6 -6 L6 -6 L4 0 L-4 0Z" fill="#efe6d4"/><path d="M-12 -12 L12 -12" stroke="#c9a54a" stroke-width="1.4"/></g>`;
  }
  return s;
}

// ---------- tay ----------
const L1_ = 112, L2_ = 104;
function ik(sh, tg, sd, k1 = 1, k2 = 1) {
  const L1 = L1_ * k1, L2 = L2_ * k2;
  const dx = tg[0] - sh[0], dy = tg[1] - sh[1];
  let d = Math.hypot(dx, dy);
  d = clamp(d, 20, L1 + L2 - 0.5);
  const a = Math.atan2(dy, dx);
  const c = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const b = Math.acos(c) * -sd;                       // khuỷu luôn bẻ ra ngoài
  const el = [sh[0] + Math.cos(a + b) * L1, sh[1] + Math.sin(a + b) * L1];
  const ang = Math.atan2(dy, dx), dd = Math.min(Math.hypot(dx, dy), L1 + L2 - 0.5);
  const hand = [sh[0] + Math.cos(ang) * dd, sh[1] + Math.sin(ang) * dd];
  return {el, hand};
}

function doanTay(p, q, w1, w2) {
  const a = Math.atan2(q[1] - p[1], q[0] - p[0]), nx = -Math.sin(a), ny = Math.cos(a);
  return `M${f(p[0] + nx * w1)} ${f(p[1] + ny * w1)} L${f(q[0] + nx * w2)} ${f(q[1] + ny * w2)} L${f(q[0] - nx * w2)} ${f(q[1] - ny * w2)} L${f(p[0] - nx * w1)} ${f(p[1] - ny * w1)}Z`;
}

function veBanTay(h, kieu, p, ang, sd) {
  const da = h.da, vien = mau(da, -0.2);
  const g = `transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f((ang * 180) / Math.PI - 90)}) scale(1.25)"`;
  if (kieu === 'nam' || kieu === 'cam') {
    return `<g ${g}><path d="M-10 0 C-12 14 -10 24 0 26 C10 24 12 14 10 0Z" fill="${da}" stroke="${vien}" stroke-width="1.2"/>` +
      `<path d="M-8 14 H8 M-8 19 H8" stroke="${vien}" stroke-width="0.9"/><path d="M${sd * 8} 4 q${sd * 6} 6 ${sd * 2} 14" stroke="${vien}" stroke-width="1.1" fill="${da}"/></g>`;
  }
  if (kieu === 'che') {     // bàn tay mở to che mặt
    return `<g ${g}><path d="M-13 0 C-16 18 -14 34 -6 40 C0 42 8 40 12 34 C16 22 14 8 12 0Z" fill="${da}" stroke="${vien}" stroke-width="1.2"/>` +
      `<path d="M-6 22 V40 M0 22 V42 M6 22 V39" stroke="${vien}" stroke-width="0.9"/></g>`;
  }
  // mở, ngón khép (mặc định)
  return `<g ${g}><path d="M-9 0 C-11 12 -9 30 -2 34 C4 36 9 30 10 20 C11 12 10 4 9 0Z" fill="${da}" stroke="${vien}" stroke-width="1.2"/>` +
    `<path d="M${sd * 8} 6 q${sd * 7} 8 ${sd * 3} 16" stroke="${vien}" stroke-width="1.1" fill="${da}"/></g>`;
}

function veTay(h, than, sd, tay) {
  const A = h.ao, dy = (than.quy || 0) * 210 + (than.cuiThan || 0) * 40;
  const vai = [sd * 56 + (than.lean || 0), -436 + dy + (than.runVai || 0) * sd * 0 - (than.nhunVai || 0)];
  const tg = [tay.x + (than.lean || 0) * 0.6, tay.y + dy];
  const {el, hand} = ik(vai, tg, sd, tay.k1 ?? 1, tay.k2 ?? 1);
  const ang = Math.atan2(hand[1] - el[1], hand[0] - el[0]);
  const ongCuoi = [hand[0] - Math.cos(ang) * 6, hand[1] - Math.sin(ang) * 6];
  const nen = A.mau, vien = mau(nen, -0.3);
  let s = '';
  s += `<path d="${doanTay(vai, el, 17, 15)}" fill="${nen}" stroke="${vien}" stroke-width="1.6"/>`;
  s += `<circle cx="${f(el[0])}" cy="${f(el[1])}" r="15" fill="${nen}"/>`;
  s += `<path d="${doanTay(el, ongCuoi, 15, 19)}" fill="${nen}" stroke="${vien}" stroke-width="1.6"/>`;
  s += `<path d="${doanTay(el, ongCuoi, 15, 19)}" fill="${mau(nen, -0.08)}" opacity="0.45"/>`;
  // ống tay móng ngựa (mã đề tụ) — màu viền
  const cuffEnd = [ongCuoi[0] + Math.cos(ang) * 14, ongCuoi[1] + Math.sin(ang) * 14];
  s += `<path d="${doanTay(ongCuoi, cuffEnd, 19, 23)}" fill="${A.tayAo || A.vien}" stroke="${mau(A.tayAo || A.vien, -0.3)}" stroke-width="1.4"/>`;
  s += veBanTay(h, tay.kieu || 'mo', [cuffEnd[0] - Math.cos(ang) * 4, cuffEnd[1] - Math.sin(ang) * 4], ang, sd);
  if (tay.cam) s += veDoCam(tay.cam, cuffEnd, ang, sd);
  return {svg: s, tay: cuffEnd, ang};
}

// đồ cầm tay vẽ theo khung bàn tay
function veDoCam(loai, p, ang, sd) {
  let g = `transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f((ang * 180) / Math.PI - 90)})"`;
  if (loai === 'khan') {           // khăn rủ theo trọng lực, không xoay theo cẳng tay
    g = `transform="translate(${f(p[0] + Math.cos(ang) * 12)} ${f(p[1] + Math.sin(ang) * 12 - 14)})"`;      // khăn tay lụa trắng thêu góc, rủ xuống từ nắm tay
    return `<g ${g}><path d="M-6 14 C-16 24 -12 38 -18 50 L6 52 C4 40 10 28 6 14Z" fill="#f6f2ea" stroke="#cfc6b4" stroke-width="1"/>` +
      `<circle cx="-8" cy="44" r="2.6" fill="#d9788a"/><path d="M-12 47 q4 -5 8 0" stroke="#7ea36a" stroke-width="1.1" fill="none"/></g>`;
  }
  if (loai === 'thu') {       // phong thư gấp, có dấu son
    return `<g ${g}><rect x="-14" y="10" width="28" height="40" rx="2" fill="#efe4c8" stroke="#b9a47a" stroke-width="1.2"/>` +
      `<path d="M-9 18 V44 M-3 18 V40 M3 18 V44 M9 18 V36" stroke="#3a2a22" stroke-width="1.2" opacity="0.7"/><rect x="2" y="38" width="8" height="8" fill="#c0392b" opacity="0.85"/></g>`;
  }
  if (loai === 'den') {       // đèn lồng cán dài (hướng theo thế giới, không xoay)
    const tx = p[0] + sd * 64, ty = p[1] - 70;
    return `<path d="M${f(p[0])} ${f(p[1])} L${f(tx)} ${f(ty)}" stroke="#5a3a22" stroke-width="4" stroke-linecap="round"/><path d="M${f(tx)} ${f(ty)} L${f(tx)} ${f(ty + 18)}" stroke="#3a2418" stroke-width="1.5"/>` +
      `<g transform="translate(${f(tx)} ${f(ty + 46)})"><rect x="-12" y="-30" width="24" height="6" fill="#2a1a12"/><ellipse rx="22" ry="27" fill="#e0592e"/><ellipse rx="22" ry="27" fill="none" stroke="#b23a1a" stroke-width="1.2"/>` +
      `<path d="M-14 -20 Q-20 0 -14 20 M0 -27 V27 M14 -20 Q20 0 14 20" stroke="#b23a1a" stroke-width="1.2" fill="none"/><ellipse rx="10" ry="14" fill="#ffd27a" opacity="0.55"/><rect x="-12" y="24" width="24" height="6" fill="#2a1a12"/><path d="M0 30 V52" stroke="#c0392b" stroke-width="5"/></g>`;
  }
  if (loai === 'dao') {       // dao bạc nhỏ khắc chim ưng
    return `<g ${g}><rect x="-4" y="6" width="8" height="22" rx="3" fill="#6b4a2e"/><rect x="-6" y="26" width="12" height="5" fill="#c9ccd2"/><path d="M-4 31 L4 31 L2 70 L0 76 L-2 70Z" fill="#dfe3ea" stroke="#9aa2ad" stroke-width="1"/><path d="M0 34 V66" stroke="#fff" stroke-width="1" opacity="0.7"/></g>`;
  }
  if (loai === 'tram') {      // trâm phượng vàng
    return `<g ${g}><path d="M0 12 L0 70" stroke="#d4a540" stroke-width="3"/><path d="M0 12 C-14 2 -18 -10 -6 -12 C2 -14 6 -4 0 12Z" fill="#e8c34a" stroke="#9c7322" stroke-width="1"/><path d="M-6 -8 q-10 -6 -14 4 M2 -10 q8 -8 14 0" stroke="#e8c34a" stroke-width="2.4" fill="none"/><circle cx="0" cy="18" r="3.5" fill="#c0392b"/></g>`;
  }
  if (loai === 'but') {       // bút lông son
    return `<g ${g}><rect x="-3" y="-30" width="6" height="70" rx="2" fill="#6b3a1e"/><path d="M-3 40 L3 40 L1 56 L0 60 L-1 56Z" fill="#b3261e"/></g>`;
  }
  if (loai === 'chen') {      // chén trà có nắp (đặt trên lòng bàn tay)
    return `<g transform="translate(${f(p[0])} ${f(p[1] - 16)})"><ellipse cx="0" cy="12" rx="20" ry="5" fill="#d9c79a"/><path d="M-15 -6 L15 -6 L11 10 L-11 10Z" fill="#f4f1ea" stroke="#b9b0a0" stroke-width="1"/><path d="M-12 0 Q0 4 12 0" stroke="#2f5fa8" stroke-width="2" fill="none"/><ellipse cx="0" cy="-8" rx="14" ry="4" fill="#f4f1ea" stroke="#b9b0a0"/><circle cx="0" cy="-13" r="3" fill="#2f5fa8"/></g>`;
  }
  if (loai === 'kiem') {      // kiếm tuốt khỏi vỏ
    return `<g ${g}><rect x="-4" y="-6" width="8" height="30" fill="#5a2a1a"/><rect x="-14" y="22" width="28" height="6" rx="2" fill="#d4a540"/><path d="M-5 28 L5 28 L4 170 L0 182 L-4 170Z" fill="#dfe3ea" stroke="#8d96a1" stroke-width="1"/></g>`;
  }
  if (loai === 'chuoi') {     // tràng hạt
    let s = `<g ${g}>`;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; s += `<circle cx="${f(Math.cos(a) * 12)}" cy="${f(26 + Math.sin(a) * 18)}" r="3.4" fill="#6b3b22" stroke="#3a1e10" stroke-width="0.6"/>`; }
    return s + `</g>`;
  }
  return '';
}

// ---------- ráp người ----------
// st: {than:{quy,cuiThan,lean,buoc,nhunVai,runVai,tho}, dau:{u,v,rot,lacTua,lacTai}, bc:{...}, tay:{T:{x,y,kieu,cam}, P:{...}}, lung:false}
export const TAY_MAC_DINH = {T: {x: -10, y: -302, kieu: 'mo', k2: 0.5}, P: {x: 12, y: -298, kieu: 'mo', k2: 0.5}, truocP: true};

export function veNguoi(h, st) {
  const than = {quy: 0, cuiThan: 0, lean: 0, buoc: 0, nhunVai: 0, tho: 0, ...(st.than || {})};
  const dau = {u: 0, v: 0, rot: 0, lacTua: 0, lacTai: 0, ...(st.dau || {})};
  const bc = st.bc || bieuCam('binh');
  const tay = {...TAY_MAC_DINH, ...(st.tay || {})};
  const dy = than.quy * 210 + than.cuiThan * 40;
  const tho = Math.sin(than.tho * Math.PI * 2) * 1.6;
  const bob = than.buoc ? Math.abs(Math.sin(than.buoc * Math.PI * 2)) * -4 : 0;
  const runX = (than.runVai || 0) * Math.sin(than.tho * 90);
  let s = `<g transform="translate(0 ${f(bob)})">`;
  if (st.lung) return s + veLung(h, than, dau, st) + '</g>';
  // tóc sau
  const headT = `translate(${f(than.lean + runX + (dau.dx || 0))} ${f(-490 + dy + tho * 0.5 + (dau.dy || 0) + dau.v * 8)}) rotate(${f(dau.rot)})`;
  s += `<g transform="${headT} scale(${(h.tiLe || [1, 1]).join(' ')})">${veTocSau(h, dau)}</g>`;
  // tay sau thân (chắp tay sau lưng): vẽ trước áo để thân che bàn tay
  s += veGiay(h, than);
  if (tay.sau) for (const k of ['T', 'P']) s += veTay(h, than, k === 'T' ? -1 : 1, {x: (k === 'T' ? -1 : 1) * 44, y: -282, kieu: 'nam', k2: 0.9, ...((st.tay || {})[k] || {})}).svg;
  // áo (thân trên dời xuống khi quỳ: vẽ áo theo dáng quỳ)
  s += `<g transform="translate(${f(than.lean * 0.4 + runX * 0.5)} 0)">`;
  s += veAo(h, than);
  if (tay.sau) {            // chắp tay sau lưng: thấy bắp tay áp sườn, khuỷu gập ra sau
    const ca = mau(h.ao.tayAo && h.ao.nam ? h.ao.mau : h.ao.mau, -0.1), vt = mau(h.ao.mau, -0.32);
    for (const sd of [-1, 1]) s += `<path d="M${sd * 52} ${f(-438 + dy)} C${sd * 80} ${f(-428 + dy)} ${sd * 90} ${f(-372 + dy)} ${sd * 86} ${f(-300 + dy)} C${sd * 84} ${f(-284 + dy)} ${sd * 70} ${f(-276 + dy)} ${sd * 60} ${f(-290 + dy)} C${sd * 62} ${f(-340 + dy)} ${sd * 58} ${f(-392 + dy)} ${sd * 46} ${f(-420 + dy)}Z" fill="${ca}" stroke="${vt}" stroke-width="1.6"/>` +
      `<path d="M${sd * 84} ${f(-300 + dy)} C${sd * 80} ${f(-290 + dy)} ${sd * 70} ${f(-284 + dy)} ${sd * 62} ${f(-292 + dy)}" stroke="${vt}" stroke-width="2" fill="none"/>`;
  }
  s += `<g transform="translate(0 ${f(dy)})"><path d="M-12 -500 L12 -500 L13 -466 L-13 -466Z" fill="${h.da}"/><path d="M-12 -490 Q0 -482 12 -490 L12 -484 Q0 -477 -12 -484Z" fill="${mau(h.da, -0.15)}"/>${veCo(h)}</g>`;
  s += '</g>';
  // đầu
  const tl = h.tiLe || [1, 1];
  s += `<g transform="${headT} scale(${tl[0]} ${tl[1]})">${veMat(h, bc, dau)}${veTocTruoc(h, dau)}${veMu(h, dau)}${veMuNam(h)}</g>`;
  // tay (phải người mặc = trái màn hình vẽ trước)
  const order = tay.sau ? [] : tay.truocP ? ['T', 'P'] : ['P', 'T'];
  for (const k of order) s += veTay(h, {...than, lean: than.lean + runX * 0.5}, k === 'T' ? -1 : 1, tay[k]).svg;
  return s + '</g>';
}

function veLung(h, than, dau, st = {}) {          // quay lưng: áo sau, gáy, búi tóc, bản mũ
  const A = h.ao, dy = than.quy * 210 + than.cuiThan * 40;
  let s = '';
  const y0 = -440;
  const d = than.quy > 0.5
    ? `M-16 ${y0 - 14 + dy} C-40 ${y0 - 10 + dy} -62 ${y0 - 4 + dy} -74 ${y0 + 14 + dy} C-84 ${y0 + 80 + dy} -90 -110 -96 -90 C-128 -60 -134 -22 -120 -12 L120 -12 C134 -22 128 -60 96 -90 C90 -110 84 ${y0 + 80 + dy} 74 ${y0 + 14 + dy} C62 ${y0 - 4 + dy} 40 ${y0 - 10 + dy} 16 ${y0 - 14 + dy}Z`
    : `M-16 ${y0 - 14} C-40 ${y0 - 10} -62 ${y0 - 4} -72 ${y0 + 12} C-80 ${y0 + 60} -84 -250 -88 -150 L-100 -12 L100 -12 L88 -150 C84 -250 80 ${y0 + 60} 72 ${y0 + 12} C62 ${y0 - 4} 40 ${y0 - 10} 16 ${y0 - 14}Z`;
  s += `<path d="${d}" fill="${A.mau}" stroke="${mau(A.mau, -0.3)}" stroke-width="1.8"/>`;
  s += `<path d="M0 ${y0 - 10 + dy} L0 -14" stroke="${mau(A.mau, -0.15)}" stroke-width="2" opacity="0.6"/>`;
  for (const sd of [-1, 1]) {
    const sw = Math.sin((than.buoc || 0) * Math.PI * 2) * 8 * sd;
    s += `<path d="${doanTay([sd * 56, -436 + dy], [sd * 68, -246 + dy + sw], 17, 21)}" fill="${mau(A.mau, -0.06)}" stroke="${mau(A.mau, -0.3)}" stroke-width="1.6"/>`;
    s += `<path d="${doanTay([sd * 68, -252 + dy + sw], [sd * 70, -232 + dy + sw], 21, 23)}" fill="${A.tayAo || A.vien}"/>`;
  }
  s += `<rect x="-140" y="-34" width="280" height="22" fill="${A.vien}"/>`;
  if (st.tayO) {               // một tay giơ lên (cầm cán ô) khi quay lưng
    const sd = st.tayO.sd, vai = [sd * 56, -436 + dy];
    const {el, hand} = ik(vai, [st.tayO.x, st.tayO.y + dy], sd);
    const ang = Math.atan2(hand[1] - el[1], hand[0] - el[0]);
    s += `<path d="${doanTay(vai, el, 17, 15)}" fill="${mau(A.mau, -0.04)}" stroke="${mau(A.mau, -0.3)}" stroke-width="1.6"/><circle cx="${f(el[0])}" cy="${f(el[1])}" r="15" fill="${mau(A.mau, -0.04)}"/>`;
    const c0 = [hand[0] - Math.cos(ang) * 16, hand[1] - Math.sin(ang) * 16];
    s += `<path d="${doanTay(el, c0, 15, 19)}" fill="${mau(A.mau, -0.04)}" stroke="${mau(A.mau, -0.3)}" stroke-width="1.6"/>`;
    s += `<path d="${doanTay(c0, hand, 19, 22)}" fill="${A.tayAo || A.vien}"/>`;
    s += `<circle cx="${f(hand[0] + Math.cos(ang) * 8)}" cy="${f(hand[1] + Math.sin(ang) * 8)}" r="11" fill="${h.da}" stroke="${mau(h.da, -0.2)}" stroke-width="1.2"/>`;
  }
  s += `<path d="M-19 ${-474 + dy} L19 ${-474 + dy} L19 ${-450 + dy} L-19 ${-450 + dy}Z" fill="${A.co[0]}"/>`;
  // đầu sau: tóc kín, búi thấp
  const T = h.toc, c = T.mau, hy = -490 + dy;
  s += `<g transform="translate(${f(than.lean)} ${f(hy)}) rotate(${f(dau.rot || 0)})">`;
  s += `<path d="M-44 -40 C-52 -80 -42 -120 0 -128 C42 -120 52 -80 44 -40 C34 -24 -34 -24 -44 -40Z" fill="${c}"/>`;
  s += `<path d="M-11 -30 L11 -30 L12 18 L-12 18Z" fill="${mau(h.da, -0.08)}"/>`;
  s += `<path d="M-30 -110 C-10 -120 10 -120 30 -110" stroke="${mau(c, 0.25)}" stroke-width="3" fill="none" opacity="0.5"/>`;
  if (T.kieu === 'nam') {
    for (let i = 0; i < 12; i++) { const y = -18 + i * 20; s += `<ellipse cx="${f(Math.sin(i * 0.5) * 3)}" cy="${y}" rx="${f(9 - i * 0.35)}" ry="13" fill="${c}" stroke="${mau(c, -0.4)}" stroke-width="0.8" transform="rotate(${i % 2 ? 20 : -20} 0 ${y})"/>`; }
    s += `<path d="M-3 222 L-4 250 L4 250 L3 222Z" fill="${c}"/><rect x="-6" y="214" width="12" height="8" fill="#c0392b"/>`;
  } else if (T.kieu === 'bim') {
    for (let i = 0; i < 12; i++) { const y = -20 + i * 21; s += `<ellipse cx="${f(Math.sin(i * 0.5) * 3)}" cy="${y}" rx="${f(10 - i * 0.4)}" ry="14" fill="${c}" stroke="${mau(c, -0.4)}" stroke-width="0.8" transform="rotate(${i % 2 ? 20 : -20} 0 ${y})"/>`; }
    s += `<rect x="-7" y="232" width="14" height="7" rx="2" fill="${T.no || T.day || '#2c3f78'}"/>`;
    if (T.cai) for (const o of T.cai) s += doTrangSuc({...o, x: -o.x}, (o.y ?? -116) + 6);
  } else if (T.kieu === 'xoa') { s += `<path d="M-44 -40 C-50 20 -54 90 -46 150 C-20 162 20 162 46 150 C54 90 50 20 44 -40Z" fill="${c}"/><path d="M-20 0 C-22 60 -18 110 -22 150 M20 0 C22 60 18 110 22 150" stroke="${mau(c, 0.25)}" stroke-width="2" fill="none" opacity="0.5"/>`;
  } else if (T.kieu === 'thap') s += `<ellipse cx="0" cy="2" rx="30" ry="17" fill="${mau(c, 0.05)}" stroke="${mau(c, -0.3)}" stroke-width="1"/><path d="M-24 -2 C-8 -10 8 -10 24 -2" stroke="${mau(c, 0.3)}" stroke-width="2" fill="none" opacity="0.5"/>`;
  else s += `<path d="M-30 -36 C-34 -16 -40 -4 -48 4 C-20 10 20 10 48 4 C40 -4 34 -16 30 -36Z" fill="${c}"/><path d="M-40 2 C-14 6 14 6 40 2" stroke="${mau(c, 0.3)}" stroke-width="2" fill="none" opacity="0.5"/>`;
  if (T.ban) s += veMu(h, dau);
  if (h.mu) s += veMuNam(h);
  s += `</g>`;
  return s;
}
