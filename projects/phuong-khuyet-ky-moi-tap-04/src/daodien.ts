// Đạo diễn Tập 3 (lượt 50–58): dựng shot tự động từ canh.json — vị trí, tư thế, biểu cảm, đồ vật lấy nguyên từ sân khấu của game,
// mỗi câu thoại ứng với một nhịp diễn của cảnh nguồn. Máy quay: toàn cảnh đứng yên; chỉ đẩy chậm (≤1,10) ở câu cao trào có z.
import './engine/the-gioi.js';
import './engine/dong-co.js';
import canh from './canh.json';
import {T, E, W, LOI, CHUOI, MOC, TONG_GIAY} from './thoigian';

const DC = (window as any).DC;
const TG = (window as any).TG;
export const NV: Record<string, any> = {...TG.nv, tgvt: {ten: 'Tiểu thái giám', phuc: 'thaigiam', cap: 'Thái giám', cung: 'vinh-tho'},
  quangia: {ten: 'Vương quản gia', phuc: 'quanlai', cap: 'Quản gia phủ Quốc sư', cung: 'vuong-phu'}};

export type Cam = {t: number; c: [number, number, number]; dur?: number};
export type Nguon = {vai: Record<string, any>; buoc: {doi: Record<string, any>}[]; nen: any; vat: any[]; noi: string};
export type Shot = {id: string; a: number; b: number; src: Nguon | null; nhip: {t: number; k: number}[]; k0: number; cam: Cam[]; noi: string;
  cung: boolean; loai?: 'bando'; khuc: string | null; amb?: string};
export type Sticker = {a: number; b: number; chu: string; nen: string; mau: string; top: number; canh: 'flex-start' | 'center' | 'flex-end'; xoay: number; co: number};
export type The = {a: number; b: number; ten: string; phu: string; id: string; tang: number; top: number; chinh?: boolean};
export type Vong = {a: number; b: number; id: string};
export type Sfx = {t: number; f: string; v: number};

const D: any = canh;
export const MAU = {vang: '#FFD21F', hong: '#FF4F9A', xanh: '#22C7F0', tim: '#8B5CF6', la: '#3BE07A', trang: '#FFFFFF', den: '#141414', do: '#FF2E4D'} as Record<string, string>;
const CHU_TRANG = new Set(['hong', 'tim', 'do']);

// ---------- các khúc ----------
const khuc = (k: string) => D.khuc.find((x: any) => x.khuc === k);
const dauKhuc = (k: string) => T(khuc(k).tu, -0.25);
const cuoiKhuc = (k: string) => E(khuc(k).den);
export const HOOK_END = T(khuc('truoc').tu, -0.3);
export const TRUOC = {a: HOOK_END, b: T(khuc('tuade').tu, -0.3)};
export const TUA_DE = {a: T(khuc('tuade').tu, -0.1), b: T(CHUOI[CHUOI.findIndex((x) => x.ten === khuc('tuade').den) + 1].ten, -0.25)};
export const MO_TRUYEN = TUA_DE.b;
export const KET = E(khuc('ket').den, 0.2);
const gts = D.khuc.filter((x: any) => x.khuc === 'gioithieu');
export const GIOI_THIEU = {a: T(gts[0].tu, -0.25), b: E(gts[gts.length - 1].den, 0.3)};
export const CHUONG: {a: number; b: number; so: number; ten: string; phu: string}[] = (D.chuong || []).map((c: any) => ({a: T(c.key, -0.15), b: E(c.key, 0.55), so: c.so, ten: c.ten, phu: c.phu}));

// ---------- shot ----------
const vtCua = (src: Nguon, k: number) => DC.trangThai(src, k, NV);
const SH: any[] = D.shot;
export const SHOTS: Shot[] = SH.map((s: any, i: number) => {
  const a = i === 0 ? 0 : T(s.loi[0].key, -0.22);
  const b = i < SH.length - 1 ? T(SH[i + 1].loi[0].key, -0.22) : TONG_GIAY;
  if (s.nguon === 'BANDO') {
    return {id: s.id, a, b, src: null, nhip: [], k0: -1, noi: '', cung: false, loai: 'bando', khuc: 'tuade',
      cam: [{t: a, c: [200, 560, 1.0], dur: 0}, {t: a + 0.1, c: [200, 230, 1.0], dur: Math.max(0.5, b - a - 0.3)}]};
  }
  const src: Nguon = D.nguon[s.nguon];
  // nhịp: câu đầu bật nhịp của nó; giữa hai câu, các nhịp trung gian rải đều từ nửa câu trước tới đầu câu sau
  const nhip: {t: number; k: number}[] = [];
  const k0 = Math.max(-1, s.loi[0].k - 1);
  let truoc = k0, tTruoc = a;
  s.loi.forEach((x: any, j: number) => {
    const t1 = T(x.key, -0.06);
    if (x.k > truoc) {
      const n = x.k - truoc;
      const t0 = j === 0 ? Math.min(t1, a + 0.1) : Math.min(t1 - 0.05, tTruoc);
      for (let q = 1; q <= n; q++) nhip.push({t: n === 1 ? t1 : t0 + ((t1 - t0) * q) / n, k: truoc + q});
      truoc = x.k;
    }
    tTruoc = T(x.key) + 0.45 * (MOC[x.key].b - MOC[x.key].a);
  });
  // máy quay (góp ý v2 "zoom tùm lum"): đứng yên TOÀN CẢNH cả cảnh, không đuổi theo người nói (người nói đã sáng lên + có nhãn tên).
  // Chỉ câu có z (1–2 câu cao trào mỗi cảnh, hoặc phần giới thiệu nhân vật) mới đẩy máy CHẬM về người nói / người được nhắc, rồi giữ nguyên tới hết shot.
  const cam: Cam[] = [{t: a, c: [200, 300, 1.0], dur: 0}];
  let cur: [number, number, number] = [200, 300, 1.0];
  s.loi.forEach((x: any) => {
    if (x.z == null) return;
    const st = vtCua(src, Math.max(x.k, k0));
    const id = x.nhin || x.ai;
    const p = id && st[id];
    let c: [number, number, number];
    const zMax = x.gt ? 1.25 : s.loi[0].key.startsWith('S1_') ? 1.18 : 1.10;
    const z = Math.min(zMax, x.z);
    if (z > 1.001 && p && p.op > 0.5 && p.x > 10 && p.x < 390) {
      c = [Math.max(200 / z, Math.min(400 - 200 / z, p.x)), Math.max(230 / z, Math.min(460 - 230 / z, p.y - 40 * (p.s || 1))), z];
    } else c = [200, 300, 1.0];
    if (Math.abs(c[0] - cur[0]) + Math.abs(c[1] - cur[1]) + 100 * Math.abs(c[2] - cur[2]) < 1) return;
    const dai = MOC[x.key].b - MOC[x.key].a;
    cam.push({t: T(x.key, x.gt ? -0.3 : 0), c, dur: x.gt ? 1.1 : Math.min(2.2, Math.max(1.2, dai * 0.7))});
    cur = c;
  });
  return {id: s.id, a, b, src, nhip, k0, cam, noi: src.noi, cung: s.cung, khuc: null, amb: s.amb || undefined};
});
for (const s of SHOTS) {   // khúc của từng shot (để tô màu hồi tưởng, nhãn…)
  if (s.loai) continue;
  s.khuc = s.a < HOOK_END ? 'hook' : s.a < TRUOC.b ? 'truoc' : null;
}

// ---------- băng "cùng lúc đó" ----------
export const CUNG: {a: number; b: number; chu: string}[] = D.cung.map((c: any) => ({a: T(c.key, -0.22), b: T(c.key, 2.4), chu: c.chu}));
const cungLuc = (t: number) => CUNG.some((c) => t >= c.a && t < c.b);

// ---------- thẻ tên nhân vật (lần đầu xuất hiện) + vòng sáng quanh người đó: 2 ô xếp dọc, hết ô thì chờ ô trống ----------
export const THE: The[] = [];
export const VONG: Vong[] = [];
const DAI_THE = 2.7;
for (const g of D.tag) {
  let a = T(g.key, 0.05), o = -1;
  for (let lan = 0; lan < 6 && o < 0; lan++) {
    const ban = THE.filter((x) => x.a <= a + 0.01 && x.b > a).map((x) => x.tang);
    o = [0, 1].find((k) => !ban.includes(k)) ?? -1;
    if (o < 0) a = Math.min(...THE.filter((x) => x.b > a).map((x) => x.b)) + 0.05;
  }
  const gt = T(g.key) >= GIOI_THIEU.a && T(g.key) < GIOI_THIEU.b;
  const b = a + (gt ? Math.max(DAI_THE, Math.min(4.2, E(g.key) - a + 0.2)) : DAI_THE);
  THE.push({a, b, ten: g.ten, phu: g.phu, id: g.id, tang: Math.max(0, o), chinh: g.id === 'van', top: 330 + (cungLuc(a) ? 110 : 0) + Math.max(0, o) * 196});
  VONG.push({a, b, id: g.id});
}
for (const g of (D.vong || [])) VONG.push({a: T(g.key, 0.05), b: E(g.key) + 0.3, id: g.id});   // vòng sáng theo câu người kể (nhin)

// ---------- sticker: dải trên của sân khấu (như Tập 1, 16%), tránh thẻ tên / băng "cùng lúc đó" / sticker đang hiện ----------
type Hop = {a: number; b: number; x0: number; x1: number; y0: number; y1: number};
const rongChu = (chu: string, co: number) => [...chu].reduce((w, c) => w + (/\p{Extended_Pictographic}/u.test(c) ? 1.15 : c === ' ' ? 0.3 : 0.62), 0) * co;
const HOP_THE: Hop[] = THE.map((x) => ({a: x.a, b: x.b, x0: 54, x1: 54 + Math.max(rongChu(x.ten, x.chinh ? 76 : 66) + 68, [...x.phu].length * 0.55 * 34 + 52), y0: x.top, y1: x.top + 172}));
const HOP_CUNG: Hop[] = CUNG.map((c) => ({...c, x0: 290, x1: 790, y0: 322, y1: 424}));
export const STICKERS: Sticker[] = [];
{
  const theoCau: Record<string, any[]> = {};
  for (const s of D.sticker) (theoCau[s.key] ??= []).push(s);
  const daDat: Hop[] = [];
  let ben = 0;
  for (const x of CHUOI) {
    const ds = theoCau[x.ten]; if (!ds) continue;
    const ra = x.im ? E(x.ten, 0.35) : E(x.ten, 0.9);
    ds.forEach((s, i) => {
      const a = s.w ? W(x.ten, s.w, -0.05) : T(x.ten, 0.05);
      const b = Math.max(a + 1.2, ra);
      const chu = s.chu as string;
      const co = [...chu].length > 22 ? 46 : [...chu].length > 14 ? 54 : 62;
      const w = Math.min(875, rongChu(chu, co) + 72), dong = Math.ceil((rongChu(chu, co) + 72) / 875), h = dong * co * 1.08 + 34;
      const vuong = [...HOP_THE, ...HOP_CUNG, ...daDat].filter((q) => q.a < b && q.b > a);
      const coThe = HOP_THE.some((q) => q.a < b && q.b > a);
      const thu: Sticker['canh'][] = coThe ? ['flex-end', 'flex-start'] : ben % 2 === 0 ? ['flex-start', 'flex-end'] : ['flex-end', 'flex-start'];
      let chon: {canh: Sticker['canh']; y: number} | null = null;
      // thứ tự thử: dải trên (trên đầu người) → dải dưới (ngang chân, trên phụ đề) → giữa
      const YS = [...Array.from({length: 9}, (_, k) => 307 + k * 12), ...[1180, 1160, 1140, 1120].map((y) => y - h + 100), ...Array.from({length: 60}, (_, k) => 420 + k * 12)];
      for (const y of YS) { if (chon) break; for (const canh of thu) {
        const x0 = canh === 'flex-start' ? 54 : 929 - w, x1 = x0 + w;
        if (!vuong.some((q) => q.x0 < x1 + 12 && q.x1 > x0 - 12 && q.y0 < y + h + 10 && q.y1 > y - 10)) { chon = {canh, y}; break; }
      } }
      chon ??= {canh: thu[0], y: 307};
      ben++;
      const x0 = chon.canh === 'flex-start' ? 54 : 929 - w;
      daDat.push({a, b, x0, x1: x0 + w, y0: chon.y, y1: chon.y + h});
      STICKERS.push({a, b, chu, nen: MAU[s.mau], mau: CHU_TRANG.has(s.mau) ? '#fff' : MAU.den, top: (chon.y / 1920) * 100, canh: chon.canh,
        xoay: (i + STICKERS.length) % 2 ? 3 : -3, co});
    });
  }
}

// ---------- âm thanh ----------
export const SFX: Sfx[] = [
  {t: 0, f: 'sfx_impact', v: 0.85}, {t: 0.08, f: 'sfx_pop', v: 0.6},
  {t: HOOK_END - 0.15, f: 'sfx_whoosh', v: 0.55},
  {t: TUA_DE.a + 0.6, f: 'sfx_impact', v: 0.8}, {t: TUA_DE.a + 0.65, f: 'sfx_chieng', v: 0.6},
  ...D.sfx.map((s: any) => ({t: typeof s.w === 'number' ? T(s.key, s.w) : W(s.key, s.w, -0.12), f: s.f,
    // giọng v2: SFX trong truyện rõ hơn hẳn (Tập 1 ~0,6 -> 0,8–1,0); tát thêm lớp impact cho có lực
    v: s.f === 'sfx_tat_manh' ? 1.0 : s.f === 'sfx_vo' || s.f === 'sfx_tram' || s.f === 'sfx_roi' ? 0.95 : s.f === 'sfx_trong' ? 0.75 : 0.85})),
  ...D.sfx.filter((s: any) => s.f === 'sfx_tat_manh').map((s: any) => ({t: W(s.key, s.w, -0.12) + 0.01, f: 'sfx_impact', v: 0.55})),
  ...SHOTS.slice(1).filter((s) => !s.loai).map((s) => ({t: s.a - 0.05, f: s.cung ? 'sfx_whoosh' : 'sfx_swoosh', v: s.cung ? 0.42 : 0.3})),
  ...STICKERS.map((s) => ({t: s.a, f: 'sfx_pop', v: 0.42})),
  ...THE.map((x) => ({t: x.a, f: 'sfx_trong', v: 0.32})),
  ...CHUONG.flatMap((c) => [{t: c.a + 0.1, f: 'sfx_chieng', v: 0.55}, {t: c.a + 0.12, f: 'sfx_impact', v: 0.45}]),
  {t: KET + 0.3, f: 'sfx_trong', v: 0.6}, {t: KET + 1.0, f: 'sfx_sparkle', v: 0.45},
];
const MANH = D.sfx.filter((s: any) => s.f === 'sfx_tat_manh' || s.f === 'sfx_vo' || s.f === 'sfx_tram' || s.f === 'sfx_roi' || (s.f === 'sfx_dap' && s.key === 'S7_6'))   /* S7_6: cú hích vai làm Tô Mặc Hàm ngã */.map((s: any) => (typeof s.w === 'number' ? T(s.key, s.w) : W(s.key, s.w, -0.12)) + 0.1);
export const LAC: number[] = MANH;     // rung máy
export const CHOP: number[] = MANH;    // chớp trắng
export const KHOC = (): [number, number][] => [];
export const NGUOI_NOI = (t: number) => LOI.find((x) => t >= T(x.ten) - 0.05 && t < E(x.ten) + 0.1)?.ai;
