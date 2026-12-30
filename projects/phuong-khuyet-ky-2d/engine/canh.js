// Tiện ích dựng cảnh: máy quay, chớp mắt, thở, khớp môi theo giọng, nội suy mượt.
import {bieuCam, tronBC} from './nguoi2d.js';

export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const em = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));          // smoothstep
export const doan = (t, a, b) => em((t - a) / (b - a));                              // 0→1 trong [a,b]
export const f = (n) => (Math.round(n * 10) / 10).toString();

// máy quay: phóng z quanh điểm (cx,cy) của thế giới, đặt điểm đó vào giữa khung W×H
export const may = (z, cx, cy, W = 1080, H = 1242) => `translate(${f(W / 2)} ${f(H / 2)}) scale(${z}) translate(${f(-cx)} ${f(-cy)})`;
export const dat = (x, y, k, inner, lat = false) => `<g transform="translate(${f(x)} ${f(y)}) scale(${lat ? -k : k} ${k})">${inner}</g>`;

// chớp mắt: trả hệ số nhân cho độ mở mắt (1 = mở, 0 = nhắm)
export function chop(t, hat = 0) {
  const chuKy = 3.1 + (hat % 7) * 0.23;
  const u = (t + hat * 0.37) % chuKy;
  if (u > 0.14) return 1;
  return Math.abs(u - 0.07) / 0.07;
}

// lắc nhẹ / thở
export const tho = (t, nhip = 0.28) => t * nhip;
export const run = (t, tan = 9, bien = 1) => Math.sin(t * tan * Math.PI * 2) * 0.5 * bien + Math.sin(t * tan * 1.7 * Math.PI * 2) * 0.5 * bien;

// khớp môi: kh = {t0, env (100 mẫu/giây), tu:[{a,b,lop}]}; trả {ha, rong} thêm vào biểu cảm
export function khauHinh(kh, t) {
  if (!kh) return {ha: 0, rong: 0};
  const lt = t - kh.t0;
  if (lt < 0 || lt > kh.env.length / 100) return {ha: 0, rong: 0};
  const i = Math.floor(lt * 100), r = lt * 100 - i;
  const e = lerp(kh.env[i] || 0, kh.env[i + 1] || 0, r);
  let lop = 'vua';
  for (const w of kh.tu) if (lt >= w.a - 0.03 && lt <= w.b) { lop = w.lop; break; }
  const mo = clamp((e - 0.1) / 0.7, 0, 1);
  const K = {mo: [1.0, 0.05], tron: [0.65, -0.45], det: [0.5, 0.35], vua: [0.75, 0]}[lop];
  return {ha: mo * K[0] * 0.95, rong: mo * K[1]};
}

// biểu cảm theo dòng thời gian: ds = [[t, ten, them?], ...]; chuyển mượt trong 'chuyen' giây
export function bcTheo(ds, t, chuyen = 0.35) {
  let i = 0;
  while (i + 1 < ds.length && t >= ds[i + 1][0]) i++;
  const cur = bieuCam(ds[i][1], ds[i][2] || {});
  if (i === 0 || t - ds[i][0] >= chuyen) return cur;
  const prev = bieuCam(ds[i - 1][1], ds[i - 1][2] || {});
  return tronBC(prev, cur, em((t - ds[i][0]) / chuyen));
}

// gộp khẩu hình + chớp mắt vào biểu cảm
export function songDong(bc, t, {kh = null, hat = 0, nham = false, moTo = 1} = {}) {
  const o = {...bc, nhin: [...bc.nhin]};
  const m = khauHinh(kh, t);
  o.ha = Math.max(o.ha, m.ha * moTo);
  o.rong = o.rong + m.rong * moTo;
  if (!nham) o.mo = o.mo * (0.05 + 0.95 * chop(t, hat));
  return o;
}

// chớp sáng (sét) — độ mờ của lớp trắng
export function set(t, moc) {
  let a = 0;
  for (const m of moc) {
    const u = t - m;
    if (u >= 0 && u < 0.5) a = Math.max(a, u < 0.06 ? 0.85 : u < 0.12 ? 0.25 : u < 0.18 ? 0.6 : 0.6 * (1 - (u - 0.18) / 0.32));
  }
  return a;
}

// Chuẩn hóa SVG trước khi vẽ bằng resvg. Khi máy zoom sát, một lớp (layer) nằm hẳn ngoài khung làm resvg dừng lỗi;
// lớp sinh ra từ bộ lọc làm mờ và từ thuộc tính opacity trên hình đơn. Nên: quầng mờ -> chuyển sắc tròn tương đương,
// opacity trên hình đơn -> fill-opacity + stroke-opacity (không tạo lớp, vẽ cũng nhanh hơn).
let _qm = 0;
export function khuMo(svg) {
  const sig = {};
  for (const m of svg.matchAll(/<filter id="([\w-]+)"[^>]*>\s*<feGaussianBlur stdDeviation="([\d.]+)"/g)) sig[m[1]] = +m[2];
  svg = svg.replace(/<(ellipse|circle)\b([^>]*?)\sfilter="url\(#([\w-]+)\)"([^>]*?)\/>/g, (all, tag, a1, fid, a2) => {
    const s = sig[fid];
    if (s === undefined) return all;
    const at = {};
    for (const m of (a1 + ' ' + a2).matchAll(/([\w-]+)="([^"]*)"/g)) at[m[1]] = m[2];
    const rx0 = +(at.rx ?? at.r), ry0 = +(at.ry ?? at.r), rx = rx0 + s * 1.6, ry = ry0 + s * 1.6, c = at.fill || '#fff';
    const id = `qm${_qm++}`, k = Math.min(0.9, (Math.min(rx0, ry0) / Math.min(rx, ry)) * 0.7);
    const tr = at.transform ? ` transform="${at.transform}"` : '';
    return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${c}"/><stop offset="${k.toFixed(2)}" stop-color="${c}" stop-opacity="0.7"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>` +
      `<ellipse cx="${at.cx}" cy="${at.cy}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="url(#${id})" opacity="${at.opacity ?? 1}"${tr}/>`;
  });
  // khói và đường nét làm mờ: bỏ lọc, giữ nét
  svg = svg.replace(/(<path\b[^>]*?)\sfilter="url\(#[\w-]+\)"/g, '$1');
  return svg.replace(/(<(?:line|path|rect|circle|ellipse|polygon|polyline)\b[^>]*?)\sopacity="([^"]*)"([^>]*\/>)/g, '$1 fill-opacity="$2" stroke-opacity="$2"$3');
}
