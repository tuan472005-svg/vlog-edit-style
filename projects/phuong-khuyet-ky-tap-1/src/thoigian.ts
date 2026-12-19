// Dòng thời gian: xếp các câu thoại nối nhau theo độ dài thật của giọng đọc (loi.json do tools/tts.py tạo)
import loi from './loi.json';

export const FPS = 30;
export type Loi = {ten: string; canh: string; ai: string; chu: string; dai: number; w: [string, number][]};
export const LOI = loi as unknown as Loi[];

// nghỉ thêm sau một số câu (giây): chờ cú tát, cả điện quỳ, bước ra khỏi điện
// S7_0: cú tát + nấc khóc; S7_1: tiếng khóc kéo dài trước khi Hoàng hậu quát; S10_0: Triệu nấc trước khi tố
const NGHI: Record<string, number> = {S7_0: 1.7, S7_1: 0.9, S9_0: 0.75, S10_0: 0.8, S11_0: 0.85, S12_0: 0.35};
const BAT_DAU = 0.9;        // lời dẫn mở đầu vào sau cú tát ở hook
const GIUA_CAU = 0.22, GIUA_CANH = 0.4, CUOI = 4.6;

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
