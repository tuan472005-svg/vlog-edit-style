// Đạo diễn: từng cảnh quay dùng sân khấu 2D của game (vị trí, tư thế, biểu cảm giống hệt app),
// các nhịp chuyển động, máy quay, sticker, SFX. Mọi mốc thời gian bám theo câu thoại (T/E/W).
import {T, E, W, LOI} from './thoigian';

export type Doi = Record<string, Record<string, number | string>>;
export type Nhip = {t: number; doi: Doi; dur?: number};
export type Cam = {t: number; c: [number, number, number]; dur?: number};   // tâm x, tâm y (đơn vị sân khấu 400×460), zoom ≤ 1.2
export type Nen = {loai: string; cung: string; thoi: string};
export type Shot = {id: string; a: number; b: number; nen: Nen; vat: {loai: string; vt: string}[]; vai: Doi; nhip: Nhip[]; cam: Cam[]; noi: string; tu?: string};
export type Sticker = {a: number; b: number; chu: string; nen: string; mau?: string; co?: number; xoay?: number; top: number; canh?: 'flex-start' | 'center' | 'flex-end'; nho?: string};
export type Vong = {a: number; b: number; id: string; dy: number; r: number};
export type Sfx = {t: number; f: string; v: number};

const C = {vang: '#FFD21F', hong: '#FF4F9A', xanh: '#22C7F0', tim: '#8B5CF6', la: '#3BE07A', trang: '#FFFFFF', den: '#141414'};
const KN: Nen = {loai: 'dien', cung: 'khon-ninh', thoi: 'sang'};
const cuoiCau = (ten: string) => E(ten);

// Sân khấu Khôn Ninh cung lúc mở lượt 1 (lấy nguyên từ dữ liệu game: luot/00001)
const VAI_KN: Doi = {
  hh: {vt: 'chu-toa', ngoi: 1, bc: 'lanh'}, thamle: {vt: 'canh-toa', huong: -1, bc: 'lanh'},
  tqp: {vt: 'trai-1', ngoi: 1, bc: 'khinh'}, manhi: {vt: 'theo', bc: 'lanh'},
  lan: {vt: 'phai-2', ngoi: 1, huong: -1}, dao: {vt: 'giua-5', huong: -1},
  ham: {vt: 'giua-4', quy: 1, tt: 'quy'}, van: {vt: 'giua-3', quy: 1, tt: 'quy'}, sat: {vt: 'giua-2', quy: 1, tt: 'quy'},
  vqp: {vt: 'ngoai-trai'}, atruc: {vt: 'theo', tt: 'cui-dau'},
};
const VAT_KN = [{loai: 'chau-than', vt: 'trai-1'}];

// ---------- Shot 1: HOOK — tua nhanh tới cú tát ----------
const HOOK_END = T('S2_0') - 0.25;
const hook: Shot = {
  id: 'hook', a: 0, b: HOOK_END, nen: KN, vat: VAT_KN, noi: 'Khôn Ninh cung', tu: '',
  vai: {...VAI_KN, tqp: {vt: 'trai-1', ngoi: 0, tt: 'chi-tay', bc: 'gian', huong: -1}, manhi: {vt: 'theo', bc: 'gian'},
    vqp: {x: 50, y: 334, s: 0.9, bc: 'gian', tt: 'dung-thang', huong: 1}, hh: {vt: 'chu-toa', ngoi: 1, bc: 'kinh'},
    dao: {vt: 'giua-5', huong: -1, bc: 'cuoi', tt: 'phay-khan'}, van: {vt: 'giua-3', quy: 1, tt: 'quy', bc: 'kinh'}},
  nhip: [
    {t: 0.0, doi: {vqp: {tt: 'tat'}}},
    {t: 0.55, doi: {tqp: {tt: 'bi-tat', bc: 'kinh'}, manhi: {quy: 1, tt: 'quy', bc: 'so'}}},
    {t: 1.4, doi: {tqp: {tt: 'che-mat', bc: 'khoc'}, hh: {ngoi: 0, tt: 'dung-thang', bc: 'gian'}}},
  ],
  cam: [{t: 0, c: [96, 300, 1.12], dur: 0}, {t: 0.5, c: [86, 300, 1.2], dur: 0.5}, {t: 1.4, c: [140, 290, 1.12], dur: HOOK_END - 1.6}],
};

// ---------- Shot 2: Khôn Ninh cung — liền một mạch từ lúc Quý phi bước vào tới lúc bỏ đi ----------
const SLAP = T('S7_0', 0.6);
const KN_END = W('S12_0', 'còn', -0.1);
const kn: Shot = {
  id: 'kn', a: HOOK_END, b: T('S12_0', -0.15), nen: KN, vat: VAT_KN, vai: VAI_KN, noi: 'Khôn Ninh cung · giờ Mão',
  nhip: [
    // S2 — Quý phi giá đáo, cả điện hành lễ, chỉ Triệu Quý phi ngồi yên trên ghế của "tôi"
    {t: T('S2_0', -0.1), doi: {vqp: {vt: 'truoc-trai', tt: 'dung-thang', bc: 'lanh'}}, dur: 1.2},
    {t: E('S2_0', 0.05), doi: {dao: {tt: 'phuc-than'}, ham: {tt: 'phuc-than', quy: 0, huong: -1}, sat: {tt: 'phuc-than', quy: 0, huong: -1},
      van: {tt: 'phuc-than', quy: 0, huong: -1}, lan: {tt: 'phuc-than', ngoi: 0}, thamle: {tt: 'cui-dau'}}},
    {t: W('S2_1', 'ghế', -0.2), doi: {dao: {tt: 'dung'}, ham: {tt: 'cui-dau'}, sat: {tt: 'cui-dau'}, van: {tt: 'cui-dau'}, lan: {tt: 'dung', ngoi: 1}, hh: {bc: 'cuoi'}}},
    // S3 — "lệnh của Nhiếp lục cung sự"
    {t: T('S3_0'), doi: {tqp: {tt: 'chi-tay', bc: 'gian'}, manhi: {bc: 'khinh'}}},
    {t: T('S3_1'), doi: {vqp: {bc: 'kinh'}, tqp: {tt: 'dung', bc: 'khinh'}}},
    {t: W('S3_1', 'nhưng'), doi: {vqp: {bc: 'lanh', tt: 'dung-thang'}}},
    // S4 — nữ chính nhìn thấy vệt tro trên tay áo Thẩm Lệ
    {t: T('S4_0', 0.2), doi: {van: {bc: 'kinh', tt: 'dung', huong: 1}}},
    {t: W('S4_0', 'vệt', 0.3), doi: {thamle: {tt: 'cam-khan', bc: 'lanh'}}},
    {t: T('S4_1'), doi: {van: {tt: 'cui-dau', bc: 'so', huong: 1}, ham: {bc: 'so', tt: 'cui-dau', huong: -1}}},
    // S5 — "tiện tỳ ngoại lai"
    {t: T('S5_0'), doi: {vqp: {tt: 'chi-tay', bc: 'gian', huong: 1}}},
    {t: W('S5_0', 'trúc', 0.2), doi: {atruc: {theo: 0, x: 116, y: 372, s: 0.92, tt: 'lui-lai', bc: 'so', huong: 1}}},
    {t: T('S5_1'), doi: {tqp: {ngoi: 0, tt: 'chi-tay', bc: 'gian', huong: -1}, manhi: {tt: 'dung-thang', bc: 'gian'}, vqp: {tt: 'dung-thang'}}},
    {t: T('S5_2'), doi: {dao: {tt: 'phay-khan', bc: 'cuoi'}}},
    // S6 — Hoàng hậu
    {t: T('S6_0', -0.15), doi: {hh: {tt: 'nhan-tra', bc: 'lanh'}, atruc: {vt: 'theo', tt: 'cui-dau', bc: 'so'}, dao: {tt: 'dung', bc: 'binh'}}},
    {t: T('S6_1'), doi: {hh: {tt: 'dung', bc: 'cuoi'}}},
    // S7 — cái tát
    {t: T('S7_0', -0.05), doi: {vqp: {x: 50, y: 334, s: 0.9, tt: 'tat', bc: 'gian', huong: 1}}},
    {t: SLAP, doi: {tqp: {tt: 'bi-tat', bc: 'kinh'}, manhi: {quy: 1, tt: 'quy', bc: 'so'}}},
    {t: T('S7_1'), doi: {tqp: {tt: 'che-mat', bc: 'khoc'}, vqp: {tt: 'dung-thang', bc: 'khinh'}}},
    {t: T('S7_2', -0.15), doi: {hh: {ngoi: 0, tt: 'dung-thang', bc: 'gian'}, dao: {tt: 'cui-dau', bc: 'so'}, sat: {tt: 'lui-lai', bc: 'kinh'}}},
    // S8 — "lau chân cho bổn cung"
    {t: T('S8_0'), doi: {vqp: {bc: 'khinh', tt: 'dung'}, tqp: {tt: 'cui-dau', bc: 'khoc'}}},
    {t: T('S8_1'), doi: {lan: {ngoi: 0, tt: 'dung', bc: 'lanh', huong: -1}}},
    {t: W('S8_1', 'tần'), doi: {dao: {tt: 'phay-khan', bc: 'cuoi'}, hh: {bc: 'cuoi'}}},
    // S9 — khẩu dụ tới: cả điện quỳ, chỉ "tôi" đứng
    {t: T('S9_0', -1.5), doi: {phung: {vt: 'ngoai-phai', tt: 'dung', huong: -1}}},
    {t: T('S9_0', -1.0), doi: {phung: {vt: 'truoc-phai', tt: 'tuyen-chi', bc: 'lanh', huong: -1}, hh: {bc: 'kinh'}}, dur: 0.9},
    {t: E('S9_0', 0.1), doi: {hh: {ngoi: 0, quy: 1, tt: 'quy', bc: 'lanh'}, tqp: {quy: 1, tt: 'quy'}, lan: {quy: 1, tt: 'quy'}, dao: {quy: 1, tt: 'quy'},
      ham: {quy: 1, tt: 'quy'}, van: {quy: 1, tt: 'quy'}, sat: {quy: 1, tt: 'quy'}, thamle: {quy: 1, tt: 'quy'}, manhi: {quy: 1, tt: 'quy'},
      atruc: {quy: 1, tt: 'quy'}, vqp: {tt: 'dung-thang', bc: 'khinh'}}},
    {t: T('S9_2'), doi: {phung: {tt: 'dung-thang', bc: 'lanh'}}},
    // S10 — hỏi từng người
    {t: T('S10_0'), doi: {phung: {tt: 'dung', bc: 'binh'}}},
    {t: T('S10_1'), doi: {tqp: {tt: 'quy', bc: 'khoc'}}},
    {t: T('S10_2'), doi: {dao: {tt: 'phay-khan', bc: 'so'}}},
    {t: W('S10_2', 'nói'), doi: {dao: {bc: 'cuoi'}}},
    // S11 — bỏ đi giữa lúc khẩu dụ chưa tuyên xong
    {t: T('S11_0'), doi: {vqp: {tt: 'dung-thang', bc: 'khinh'}, phung: {bc: 'kinh'}}},
    {t: E('S11_0', 0.05), doi: {vqp: {vt: 'ngoai-trai', tt: 'quay-lung', huong: -1}, atruc: {vt: 'theo', quy: 0, tt: 'cui-dau'}}, dur: 1.2},
    {t: T('S11_2'), doi: {phung: {tt: 'dung-thang', bc: 'lanh'}}},
  ],
  cam: [
    {t: HOOK_END, c: [200, 250, 1.0], dur: 0},
    {t: W('S2_1', 'ghế', -0.1), c: [128, 300, 1.15], dur: 0.9},
    {t: T('S3_1'), c: [88, 330, 1.2], dur: 0.6},
    {t: T('S4_0', 0.1), c: [238, 310, 1.2], dur: 0.8},
    {t: T('S4_1'), c: [244, 360, 1.2], dur: 0.6},
    {t: T('S5_0'), c: [110, 315, 1.12], dur: 0.6},
    {t: T('S5_2'), c: [300, 330, 1.15], dur: 0.6},
    {t: T('S6_0', -0.15), c: [200, 250, 1.18], dur: 0.6},
    {t: T('S7_0', -0.1), c: [86, 300, 1.2], dur: 0.35},
    {t: T('S7_2', -0.15), c: [200, 262, 1.1], dur: 0.5},
    {t: T('S8_0'), c: [200, 310, 1.0], dur: 0.6},
    {t: T('S8_1'), c: [318, 310, 1.15], dur: 0.6},
    {t: T('S9_0', -1.0), c: [255, 330, 1.08], dur: 0.8},
    {t: E('S9_0', 0.1), c: [200, 300, 1.0], dur: 0.5},
    {t: W('S9_1', 'chỉ'), c: [90, 360, 1.15], dur: 0.7},
    {t: T('S9_2'), c: [200, 340, 1.0], dur: 0.6},
    {t: T('S10_1'), c: [110, 335, 1.15], dur: 0.6},
    {t: T('S10_2'), c: [306, 390, 1.2], dur: 0.6},
    {t: T('S11_0'), c: [92, 345, 1.15], dur: 0.6},
    {t: E('S11_0', 0.2), c: [200, 300, 1.0], dur: 0.9},
    {t: T('S11_2'), c: [300, 372, 1.15], dur: 0.6},
  ],
};

// ---------- Shot 3: cung đạo — Phùng công công về Dưỡng Tâm điện ----------
const cungdao: Shot = {
  id: 'cungdao', a: T('S12_0', -0.15), b: KN_END, nen: {loai: 'cungdao', cung: 'duong-tam', thoi: 'sang'}, vat: [], noi: 'Cung đạo · về Dưỡng Tâm điện',
  vai: {phung: {theo: 0, x: 40, y: 432, s: 1.0, tt: 'dung-thang', bc: 'lanh', huong: 1}},
  nhip: [{t: T('S12_0', -0.1), doi: {phung: {x: 300, tt: 'dung-thang'}}, dur: 2.6}],
  cam: [{t: T('S12_0', -0.15), c: [200, 300, 1.0], dur: 0}, {t: T('S12_0'), c: [200, 300, 1.08], dur: 2.4}],
};

// ---------- Shot 4: trở lại Khôn Ninh — ba nụ cười, ai là kẻ mượn danh? ----------
const C1 = KN_END, C2 = W('S12_0', 'mượn', -0.05), C3 = W('S12_0', 'vẫn', -0.05);
const kn2: Shot = {
  id: 'kn2', a: KN_END, b: T('S13_0', -0.2), nen: KN, vat: VAT_KN, noi: 'Khôn Ninh cung', tu: 'kn', vai: {},
  nhip: [
    {t: C1, doi: {phung: {vt: 'ngoai-phai', op: 0}, hh: {quy: 0, ngoi: 1, tt: 'dung', bc: 'cuoi'}, thamle: {quy: 0, tt: 'cui-dau', bc: 'cuoi'},
      tqp: {quy: 0, ngoi: 1, tt: 'che-mat', bc: 'khoc'}, manhi: {quy: 0, tt: 'cui-dau', bc: 'so'}, lan: {quy: 0, ngoi: 1, tt: 'dung', bc: 'lanh'},
      dao: {quy: 0, tt: 'phay-khan', bc: 'cuoi', huong: -1}, ham: {quy: 1, tt: 'quy', bc: 'so'}, van: {quy: 1, tt: 'quy', bc: 'lanh'}, sat: {quy: 1, tt: 'quy', bc: 'so'}}, dur: 0},
  ],
  cam: [{t: C1, c: [200, 230, 1.2], dur: 0}, {t: C2, c: [262, 240, 1.2], dur: 0}, {t: C3, c: [306, 380, 1.2], dur: 0}],
};

// ---------- Shot 5: Vĩnh Thọ cung — "Giờ tôi nên làm gì?" ----------
const vinhtho: Shot = {
  id: 'vinhtho', a: T('S13_0', -0.2), b: 9999, nen: {loai: 'tam', cung: 'vinh-tho', thoi: 'sang'}, vat: [{loai: 'den', vt: 'phai-1'}], noi: 'Vĩnh Thọ cung',
  vai: {vqp: {vt: 'giua-3', tt: 'dung-thang', bc: 'lanh', huong: -1}, atruc: {theo: 0, x: 140, y: 392, s: 0.86, tt: 'cui-dau', bc: 'so', huong: 1}, tieubao: {theo: 0, x: 304, y: 392, s: 0.86, tt: 'cui-dau', bc: 'so', huong: -1}},
  nhip: [{t: E('S13_0', 0.2), doi: {vqp: {bc: 'khinh', huong: 1}}}],
  cam: [{t: T('S13_0', -0.2), c: [215, 300, 1.1], dur: 0}, {t: T('S13_0'), c: [215, 300, 1.2], dur: 3.5}],
};

export const SHOTS: Shot[] = [hook, kn, cungdao, kn2, vinhtho];

// ---------- Sticker (Baloo 2, viền đen 6px, bóng đặc, nghiêng, nảy vào) ----------
const den = (ten: string) => E(ten, 0.25);
export const STICKERS: Sticker[] = [
  {a: 0, b: W('S1_0', 'nhưng', -0.1), chu: 'QUÝ PHI ĐÁNH NGƯỜI 💥', nen: C.vang, co: 70, xoay: -4, top: 10.5, canh: 'flex-start'},
  {a: 0.45, b: W('S1_0', 'nhưng', -0.1), chu: 'GIỮA MẶT\nHOÀNG HẬU 😱', nen: C.hong, mau: C.trang, co: 72, xoay: 3, top: 54, canh: 'flex-end'},
  {a: W('S1_0', 'mượn'), b: HOOK_END, chu: 'AI ĐANG MƯỢN\nDANH NÀNG? 🎭', nen: C.tim, mau: C.trang, co: 58, xoay: -3, top: 9, canh: 'center'},
  {a: T('S2_0', -0.15), b: E('S2_0', 0.3), chu: '⏪ SÁNG HÔM ĐÓ', nen: C.trang, co: 58, xoay: -2, top: 16.5, canh: 'flex-start'},
  {a: W('S2_1', 'ghế', 0, 2), b: den('S2_1'), chu: 'GHẾ CỦA QUÝ PHI 🪑', nen: C.vang, co: 68, xoay: -3, top: 15.5, canh: 'flex-start'},
  {a: W('S2_1', 'đã'), b: den('S2_1'), chu: 'ĐÃ CÓ NGƯỜI NGỒI?! 😤', nen: C.hong, mau: C.trang, co: 62, xoay: 3, top: 23.5, canh: 'flex-end'},
  {a: W('S3_0', 'cắt'), b: den('S3_0'), chu: '❄️ CẮT NỬA THAN\nDỰC KHÔN CUNG', nen: C.xanh, co: 54, xoay: -2, top: 15.5, canh: 'flex-start'},
  {a: T('S3_1', 0.1), b: den('S3_1'), chu: 'NHIẾP LỤC CUNG SỰ\n= VƯƠNG QUÝ PHI 🫵', nen: C.vang, co: 58, xoay: -3, top: 15.5, canh: 'flex-start'},
  {a: W('S3_1', 'nhưng'), b: den('S3_1'), chu: 'AI MƯỢN DANH NÀNG? 🤔', nen: C.hong, mau: C.trang, co: 66, xoay: 3, top: 23.5, canh: 'flex-end'},
  {a: T('S4_0', 0.3), b: den('S4_1'), chu: 'NỮ CHÍNH 👀', nho: 'Lục Thường tại', nen: C.xanh, co: 62, xoay: -3, top: 15.5, canh: 'flex-start'},
  {a: W('S4_0', 'vệt'), b: E('S4_0', 0.2), chu: 'VỆT TRO 🔥?', nen: C.trang, co: 60, xoay: 4, top: 24.5, canh: 'flex-end'},
  {a: T('S5_1'), b: den('S5_1'), chu: 'TIỆN TỲ?! 😤', nen: C.hong, mau: C.trang, co: 76, xoay: -4, top: 16.5, canh: 'flex-end'},
  {a: T('S6_1'), b: den('S6_1'), chu: 'HOÀNG HẬU CƯỜI 🙂', nen: C.vang, co: 62, xoay: -3, top: 15.5, canh: 'flex-start'},
  {a: W('S6_1', 'nhưng'), b: den('S6_1'), chu: 'MẮT THÌ KHÔNG 👁️', nen: C.tim, mau: C.trang, co: 62, xoay: 3, top: 23.5, canh: 'flex-end'},
  {a: SLAP, b: T('S7_1', 0.6), chu: 'CHÁT!! 💥', nen: C.vang, co: 130, xoay: -6, top: 17.5, canh: 'center'},
  {a: W('S8_0', 'lau'), b: den('S8_0'), chu: 'LAU CHÂN?! 🦶', nen: C.hong, mau: C.trang, co: 76, xoay: -4, top: 16.5, canh: 'flex-start'},
  {a: T('S8_1', 1.0), b: den('S8_1'), chu: 'LAN PHI KHÔNG CÚI 🙅‍♀️', nen: C.tim, mau: C.trang, co: 60, xoay: 3, top: 16.5, canh: 'flex-end'},
  {a: T('S9_0', -0.2), b: E('S9_0', 0.4), chu: '📜 KHẨU DỤ\nHOÀNG THƯỢNG', nen: C.vang, co: 60, xoay: -2, top: 15.5, canh: 'center'},
  {a: T('S9_1', 0.05), b: den('S9_1'), chu: 'CẢ ĐIỆN QUỲ 🙇', nen: C.trang, co: 64, xoay: -3, top: 15.5, canh: 'flex-start'},
  {a: W('S9_1', 'chỉ'), b: den('S9_1'), chu: 'CHỈ QUÝ PHI ĐỨNG 🧍‍♀️', nen: C.vang, co: 64, xoay: 3, top: 23.5, canh: 'flex-end'},
  {a: W('S10_2', 'nói'), b: den('S10_2'), chu: 'RẮN ĐỘC? 🐍', nen: C.la, co: 66, xoay: 4, top: 16.5, canh: 'flex-end'},
  {a: W('S11_1', 'bỏ'), b: den('S11_1'), chu: 'BỎ NGANG KHẨU DỤ 😳', nen: C.hong, mau: C.trang, co: 66, xoay: -3, top: 16.5, canh: 'flex-start'},
  {a: C1 + 0.05, b: C2, chu: 'HOÀNG HẬU?', nen: C.trang, co: 60, xoay: -3, top: 16.5, canh: 'flex-start'},
  {a: C2 + 0.05, b: C3, chu: 'THẨM LỆ?', nen: C.trang, co: 60, xoay: 3, top: 16.5, canh: 'flex-end'},
  {a: C3 + 0.05, b: T('S13_0', -0.2), chu: 'HAY DAO TẦN? 🐍', nen: C.la, co: 64, xoay: -3, top: 16.5, canh: 'center'},
  {a: T('S13_0'), b: 9999, chu: 'NẾU LÀ QUÝ PHI,\nBẠN SẼ LÀM GÌ? 🤔', nen: C.vang, co: 64, xoay: -3, top: 15.0, canh: 'center'},
  {a: E('S13_0', 0.15), b: 9999, chu: 'A. Quỳ ở Dưỡng Tâm điện xin tội 🙇‍♀️', nen: C.trang, co: 46, xoay: -2, top: 23.0, canh: 'flex-start'},
  {a: E('S13_0', 0.45), b: 9999, chu: 'B. Viết thư cho anh trai ✉️', nen: C.xanh, co: 46, xoay: 2, top: 29.0, canh: 'flex-end'},
  {a: E('S13_0', 0.75), b: 9999, chu: 'C. Tra ra kẻ cắt than 🔍', nen: C.hong, mau: C.trang, co: 46, xoay: -2, top: 35.0, canh: 'flex-start'},
  {a: E('S13_0', 1.3), b: 9999, chu: 'COMMENT A / B / C 👇', nho: 'Tập 2 diễn theo lựa chọn của bạn', nen: C.vang, co: 58, xoay: 2, top: 66.5, canh: 'center'},
];

// vòng sáng khoanh chỗ cần nhìn
export const VONG: Vong[] = [
  {a: W('S2_1', 'ghế', 0, 2), b: den('S2_1'), id: 'tqp', dy: -70, r: 62},
  {a: W('S4_0', 'vệt'), b: E('S4_0', 0.3), id: 'thamle', dy: -88, r: 34},
  {a: C1, b: C2, id: 'hh', dy: -132, r: 42},
  {a: C2, b: C3, id: 'thamle', dy: -138, r: 40},
  {a: C3, b: T('S13_0', -0.2), id: 'dao', dy: -160, r: 44},
];

// ---------- SFX (to ở hook, nhỏ ở thân bài) ----------
const pops: Sfx[] = STICKERS.filter((s) => s.a > 0.6 && s.chu !== 'CHÁT!! 💥').map((s) => ({t: s.a, f: 'sfx_pop', v: 0.4}));
export const KHOC = (): [number, number][] => SFX.filter((s) => s.f.startsWith('sfx_khoc')).map((s) => [s.t, s.t + 2.0]);
export const SFX: Sfx[] = [
  {t: 0, f: 'sfx_impact', v: 0.85}, {t: 0.06, f: 'sfx_pop', v: 0.55}, {t: 0.45, f: 'sfx_pop', v: 0.75},
  {t: 0.55 - 0.16, f: 'sfx_tat_manh', v: 0.9},          // file tát mới: cú chạm ở 0,16 s
  {t: HOOK_END - 0.15, f: 'sfx_whoosh', v: 0.5},
  {t: T('S6_0', -0.2), f: 'sfx_chen', v: 0.3},
  {t: SLAP - 0.16, f: 'sfx_tat_manh', v: 1.0},
  {t: SLAP + 0.3, f: 'sfx_khoc1', v: 0.85},            // nấc khóc thật (CC0) ngay sau cú tát
  {t: E('S7_1', 0.0), f: 'sfx_khoc2', v: 0.8},
  {t: T('S10_1', -0.75), f: 'sfx_khoc3', v: 0.75},
  {t: T('S7_2', -0.18), f: 'sfx_chen', v: 0.7},
  {t: W('S8_0', 'chân', 0.25), f: 'sfx_hut', v: 0.45},
  {t: T('S9_0', -1.6), f: 'sfx_cua', v: 0.45},
  {t: T('S9_0', -0.15), f: 'sfx_chieng', v: 0.55},
  {t: T('S10_1', 0.4), f: 'sfx_but', v: 0.45},
  {t: E('S11_0', 0.05), f: 'sfx_buoc', v: 0.45},
  {t: T('S11_2', 0.6), f: 'sfx_but', v: 0.35},
  {t: T('S12_0', -0.2), f: 'sfx_whoosh', v: 0.35},
  {t: T('S12_0', 0.1), f: 'sfx_buoc', v: 0.3},
  {t: C1, f: 'sfx_swoosh', v: 0.35}, {t: C2, f: 'sfx_swoosh', v: 0.3}, {t: C3, f: 'sfx_swoosh', v: 0.3},
  {t: E('S13_0', 1.3), f: 'sfx_sparkle', v: 0.4},
  ...pops,
];
export const SLAP_T = SLAP;
export {C as MAU};
export const NGUOI_NOI = (t: number) => LOI.find((x) => t >= T(x.ten) - 0.05 && t < E(x.ten) + 0.1)?.ai;
export {cuoiCau};
