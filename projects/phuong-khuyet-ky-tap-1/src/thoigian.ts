// Dòng thời gian: xếp các câu thoại nối nhau theo độ dài thật của giọng đọc (loi.json do tools/tts.py tạo)
import loi from './loi.json';

export const FPS = 30;
export type Loi = {ten: string; canh: string; ai: string; chu: string; dai: number; w: [string, number][]; nhan?: number[]};
export const LOI = loi as unknown as Loi[];

// nghỉ thêm sau một số câu (giây): thẻ tên phim, từng thẻ nhân vật, cú tát, cả điện quỳ, chén vỡ, cuối các cảnh
const NGHI: Record<string, number> = {
  S1_0: 0.35, S2_1: 1.8, S3_0: 0.35, S3_1: 0.35, S3_2: 0.35, S3_3: 0.45, S3_4: 0.35, S3_5: 0.35, S3_6: 0.4, S3_7: 0.35, S3_8: 0.4, S3_9: 0.9,
  S4_0: 0.5, S7_0: 1.7, S7_1: 0.9, S9_0: 0.8, S9_2: 0.5, S10_0: 0.7, S11_0: 1.1, S11_1: 0.8, S12_2: 0.6, S13_1: 1.0, S14_2: 0.45,
  S16_0: 1.0, S16_2: 1.3, S17_0: 0.55, S17_1: 0.6, S18_1: 1.2, S19_2: 0.5, S20_0: 1.0,
};
const BAT_DAU = 0.9;        // lời dẫn mở đầu vào sau cú tát ở hook
const GIUA_CAU = 0.3, GIUA_CANH = 0.5, CUOI = 4.5;

export const MOC: Record<string, {a: number; b: number}> = {};
let t = BAT_DAU, truoc = '';
for (const x of LOI) {
  if (truoc && x.canh !== truoc) t += GIUA_CANH;
  MOC[x.ten] = {a: t, b: t + x.dai};
  t += x.dai + (NGHI[x.ten] ?? GIUA_CAU);
  truoc = x.canh;
}
export const TONG_GIAY = MOC[LOI[LOI.length - 1].ten].b + CUOI;
export const TONG = Math.ceil(TONG_GIAY * FPS);

export const T = (ten: string, d = 0) => MOC[ten].a + d;          // đầu câu
export const E = (ten: string, d = 0) => MOC[ten].b + d;          // cuối câu
// lúc nói tới chữ bắt đầu bằng `chu` (lần thứ `lan`) trong câu
export const W = (ten: string, chu: string, d = 0, lan = 1) => {
  const x = LOI.find((l) => l.ten === ten)!;
  const k = chu.toLowerCase();
  let n = 0;
  for (const [w, s] of x.w) if (w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').startsWith(k) && ++n === lan) return MOC[ten].a + s + d;
  return MOC[ten].a + d;
};
export const fr = (s: number) => Math.round(s * FPS);
// khoảng đang có người nói (để hạ nhạc)
export const DANG_NOI = LOI.map((x) => [MOC[x.ten].a, MOC[x.ten].b] as [number, number]);
