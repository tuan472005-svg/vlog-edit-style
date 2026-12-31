// Vẽ sân khấu 2D tại một thời điểm: dùng nguyên bộ vẽ của game (dong-co.js), nội suy chuyển động như app
import './engine/the-gioi.js';
import './engine/dong-co.js';
import DEFS from './engine/defs';
import {SHOTS, Shot, VONG, NGUOI_NOI, LAC} from './daodien';

const DC = (window as any).DC;
const TG = (window as any).TG;
const NV: Record<string, any> = TG.nv;
type St = Record<string, any>;

// trạng thái sau từng nhịp, tính sẵn
type Bang = {nhip: {t: number; dur?: number; doi: any}[]; trang: Record<string, St>[]};
const BANG: Record<string, Bang> = {};
for (const s of SHOTS) {
  const cha = s.tu ? SHOTS.find((x) => x.id === s.tu)! : null;
  const vai = cha ? cha.vai : s.vai;
  const chuoiNhip = [...(cha ? cha.nhip : []), ...s.nhip];
  const c = {vai, buoc: chuoiNhip.map((n) => ({doi: n.doi}))};
  const lech = cha ? cha.nhip.length : 0;
  const trang = [DC.trangThai(c, lech - 1, NV)];
  s.nhip.forEach((_, i) => trang.push(DC.trangThai(c, lech + i, NV)));
  BANG[s.id] = {nhip: s.nhip, trang};
}

const em = (p: number) => (p < 0.5 ? 2 * p * p : 1 - ((2 - 2 * p) ** 2) / 2);
const kep = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

function trangThaiLuc(s: Shot, t: number): Record<string, St> {
  const B = BANG[s.id];
  let k = -1;
  B.nhip.forEach((n, i) => { if (n.t <= t) k = i; });
  if (k < 0) return B.trang[0];
  const tu = B.trang[k], toi = B.trang[k + 1], n = B.nhip[k], r: Record<string, St> = {};
  for (const id in toi) {
    const b0 = toi[id], a0 = tu[id] || {...b0, op: 0};
    const kf = n.doi[id] && n.doi[id].tt ? DC.khung(b0.tt) : null;
    const chuoi = [...(kf || []).map((x: St) => ({...b0, ...x, d: Math.max(x.d, DC.dNen(b0))})), b0];
    const dur = chuoi.length > 1 ? 0.3 : n.dur ?? 0.56;
    if (dur === 0) { r[id] = b0; continue; }
    let dt = t - n.t, a = a0, i = 0;
    while (i < chuoi.length - 1 && dt >= dur) { a = chuoi[i]; dt -= dur; i++; }
    const b = chuoi[i], p = em(kep(dt / dur, 0, 1)), o: St = {...b};
    for (const key of DC.SO) o[key] = a[key] + (b[key] - a[key]) * p;
    r[id] = o;
  }
  return r;
}

function camLuc(s: Shot, t: number): [number, number, number] {
  let k = 0;
  s.cam.forEach((c, i) => { if (c.t <= t) k = i; });
  const cur = s.cam[k], prev = k > 0 ? s.cam[k - 1].c : cur.c, dur = cur.dur ?? 0.6;
  const p = dur ? em(kep((t - cur.t) / dur, 0, 1)) : 1;
  return [0, 1, 2].map((i) => prev[i] + (cur.c[i] - prev[i]) * p) as [number, number, number];
}

const lac = (t: number) => {   // rung máy khi tát / chén vỡ
  for (const a of LAC) {
    const d = t - a;
    if (d >= 0 && d < 0.45) { const m = 6 * (1 - d / 0.45); return [m * Math.sin(t * 95), m * Math.cos(t * 81)]; }
  }
  return [0, 0];
};

export const shotLuc = (t: number) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];

const tenHien = (id: string) => (NV[id] || {}).ten || id;

export function veSanKhau(t: number): string {
  const s = shotLuc(t);
  const [cx, cy, z] = camLuc(s, t);
  const [dx, dy] = lac(t);
  const w = 400 / z, h = 460 / z;
  if (s.loai === 'bando') {   // bản đồ Tử Cấm Thành 400×700, máy đi từ Ngọ Môn lên hậu cung
    const y0 = kep(cy - h / 2, 0, 700 - h), x0 = kep(cx - w / 2, 0, 400 - w);
    const sang: Record<string, number> = {'khon-ninh': 1, 'vinh-tho': 1, 'duc-khon': 1, 'tru-tu': 1, 'dien-hy': 1, 'chung-tuy': 1, 'ham-phuc': 1, 'canh-duong': 1, 'duong-tam': 1, 'tu-ninh': 1};
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">${DC.banDo(TG.cung, sang, '', '')}</svg>`;
  }
  const st = trangThaiLuc(s, t);
  const x0 = kep(cx - w / 2, 0, 400 - w) + dx, y0 = kep(cy - h / 2, 0, 460 - h) + dy;
  const noi = NGUOI_NOI(t);
  const ds = Object.entries(st).filter(([, v]) => v.op > 0.02 && v.x > -60 && v.x < 460).sort((a, b) => a[1].y - b[1].y);
  const phong = s.nen.loai === 'phong';   // phòng làm việc / bếp: nền điện nhưng không có phượng tọa
  const nen = DC.veNen(phong ? {...s.nen, loai: 'dien'} : s.nen) + DC.noiThat({nen: s.nen, vat: s.vat});
  const nguoi = ds.map(([id, v]) => DC.nguoi(NV[id] || {ten: id, phuc: 'cungnu'}, v, false, id === noi)).join('');
  let vong = '';
  for (const v of VONG) {
    const x = st[v.id];
    if (t < v.a || t >= v.b || !x) continue;
    const nhip = 1 + 0.08 * Math.sin((t - v.a) * 7);
    vong += `<circle cx="${x.x}" cy="${x.y + v.dy * x.s}" r="${v.r * x.s * nhip}" fill="none" stroke="#FFD21F" stroke-width="3.2" stroke-dasharray="10 6" opacity="${Math.min(1, (t - v.a) * 5)}"/>`;
  }
  const the = noi && st[noi] && st[noi].op > 0.5 && st[noi].x > 0 && st[noi].x < 400 ? DC.nhanTen(tenHien(noi), st[noi], true) : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">${DEFS}<g>${nen}</g><g>${nguoi}</g>${vong}${the}</svg>`;
}
