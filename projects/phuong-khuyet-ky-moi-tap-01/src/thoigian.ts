// Dòng thời gian Tập 2: xếp các câu (và nhịp im) nối nhau theo độ dài thật của giọng đọc (loi.json) và thứ tự trong canh.json
import loi from './loi.json';
import canh from './canh.json';

export const FPS = 30;
export type Loi = {ten: string; canh: string; ai: string; chu: string; dai: number; w: [string, number][]; nhan?: number[]; im?: boolean};
const MAP: Record<string, Loi> = Object.fromEntries((loi as unknown as Loi[]).map((x) => [x.ten, x]));
export const CHUOI: Loi[] = (canh as any).chuoi.map((c: any) =>
  c.im ? {ten: c.key, canh: c.canh, ai: '_', chu: '', dai: c.im, w: [], im: true} : MAP[c.key]);
export const LOI: Loi[] = CHUOI.filter((x) => !x.im);    // câu có tiếng (phụ đề + giọng)

const NGHI: Record<string, number> = Object.fromEntries((canh as any).chuoi.filter((c: any) => c.nghi).map((c: any) => [c.key, c.nghi]));
const BAT_DAU = 0.35, GIUA_CAU = 0.24, GIUA_CANH = 0.42;
export const CUOI = 5.0;   // thẻ kết sau câu cuối

export const MOC: Record<string, {a: number; b: number}> = {};
let t = BAT_DAU, truoc = '';
for (const x of CHUOI) {
  if (truoc && x.canh !== truoc) t += GIUA_CANH;
  MOC[x.ten] = {a: t, b: t + x.dai};
  t += x.dai + GIUA_CAU + (NGHI[x.ten] ?? 0);
  truoc = x.canh;
}
export const TONG_GIAY = MOC[CHUOI[CHUOI.length - 1].ten].b + CUOI;
export const TONG = Math.ceil(TONG_GIAY * FPS);

export const T = (ten: string, d = 0) => MOC[ten].a + d;          // đầu câu
export const E = (ten: string, d = 0) => MOC[ten].b + d;          // cuối câu
// lúc nói tới chữ bắt đầu bằng `chu` (lần thứ `lan`) trong câu
export const W = (ten: string, chu: string, d = 0, lan = 1) => {
  const x = MAP[ten];
  if (!x) return MOC[ten].a + d;
  const k = chu.toLowerCase();
  let n = 0;
  for (const [w, s] of x.w) if (w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').startsWith(k) && ++n === lan) return MOC[ten].a + s + d;
  return MOC[ten].a + d;
};
export const fr = (s: number) => Math.round(s * FPS);
export const DANG_NOI = LOI.map((x) => [MOC[x.ten].a, MOC[x.ten].b] as [number, number]);
