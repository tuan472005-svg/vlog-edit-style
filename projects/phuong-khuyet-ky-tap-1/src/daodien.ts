// Đạo diễn bản final (~4 phút): hook → intro phim (triều đại, 14 nhân vật) → Tập 1 lượt 1–27 + 3 cảnh song hành.
// Sân khấu 2D của game (vị trí, tư thế, biểu cảm như app). Mọi mốc thời gian bám câu thoại (T = đầu câu, E = cuối câu, W = lúc nói tới một chữ).
import {T, E, W, LOI} from './thoigian';

export type Doi = Record<string, Record<string, number | string>>;
export type Nhip = {t: number; doi: Doi; dur?: number};
export type Cam = {t: number; c: [number, number, number]; dur?: number};   // tâm x, tâm y (đơn vị sân khấu 400×460; bản đồ 400×700), zoom
export type Nen = {loai: string; cung: string; thoi: string};
export type Shot = {id: string; a: number; b: number; nen: Nen; vat: {loai: string; vt: string}[]; vai: Doi; nhip: Nhip[]; cam: Cam[]; noi: string; tu?: string; loai?: 'bando'};
export type Sticker = {a: number; b: number; chu: string; nen: string; mau?: string; co?: number; xoay?: number; top: number; canh?: 'flex-start' | 'center' | 'flex-end'; nho?: string};
export type Vong = {a: number; b: number; id: string; dy: number; r: number};
export type Sfx = {t: number; f: string; v: number};
export type The = {a: number; b: number; ten: string; phu: string; chinh?: boolean};

const C = {vang: '#FFD21F', hong: '#FF4F9A', xanh: '#22C7F0', tim: '#8B5CF6', la: '#3BE07A', trang: '#FFFFFF', den: '#141414', do: '#FF2E4D'};
const cat = (ten: string) => T(ten, -0.2);          // điểm cắt cảnh: ngay trước câu đầu của cảnh mới
const den = (ten: string) => E(ten, 0.25);
const KN: Nen = {loai: 'dien', cung: 'khon-ninh', thoi: 'sang'};

// ================= 1. HOOK — tua nhanh tới cú tát =================
const VAI_KN: Doi = {
  hh: {vt: 'chu-toa', ngoi: 1, bc: 'lanh'}, thamle: {vt: 'canh-toa', huong: -1, bc: 'lanh'},
  tqp: {vt: 'trai-1', ngoi: 1, bc: 'khinh'}, manhi: {vt: 'theo', bc: 'lanh'},
  lan: {vt: 'phai-2', ngoi: 1, huong: -1}, dao: {vt: 'giua-5', huong: -1},
  ham: {vt: 'giua-4', quy: 1, tt: 'quy'}, van: {vt: 'giua-3', quy: 1, tt: 'quy'}, sat: {vt: 'giua-2', quy: 1, tt: 'quy'},
  vqp: {vt: 'ngoai-trai'}, atruc: {vt: 'theo', tt: 'cui-dau'},
};
const VAT_KN = [{loai: 'chau-than', vt: 'trai-1'}];
export const HOOK_END = T('S2_0') - 0.35;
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

// ================= 2. INTRO PHIM =================
// bản đồ Tử Cấm Thành: đi từ Ngọ Môn (tiền triều) lên hậu cung
const INTRO_END = T('S3_0', -0.15);
const bando: Shot = {
  id: 'bando', loai: 'bando', a: HOOK_END, b: INTRO_END, nen: KN, vat: [], vai: {}, nhip: [], noi: '',
  cam: [{t: HOOK_END, c: [200, 560, 1.0], dur: 0}, {t: T('S2_0', -0.1), c: [200, 205, 1.0], dur: E('S2_1') - T('S2_0') + 0.2}],
};
export const TUA_DE = {a: E('S2_1', 0.05), b: INTRO_END};   // thẻ tên phim

const CUNG: Record<string, string> = {ht: 'duong-tam', thaihau: 'tu-ninh', hh: 'khon-ninh', vqp: 'vinh-tho', tqp: 'duc-khon', lan: 'dien-hy', dao: 'tru-tu',
  luu: 'chung-tuy', ma: 'canh-duong', sat: 'vinh-tho', nguyet: 'chung-tuy', ham: 'ham-phuc', thuy: 'tru-tu', van: 'dien-hy'};
const theNV = (id: string, a: number, b: number, dang: Record<string, number | string>, loai = 'san'): Shot => ({
  id: `gt_${id}`, a, b, nen: {loai, cung: CUNG[id], thoi: 'sang'}, vat: [], noi: '',
  vai: {[id]: {x: 200, y: 470, s: 1.3, huong: 1, ...dang}}, nhip: [],
  cam: [{t: a, c: [200, 300, 1.0], dur: 0}, {t: a + 0.02, c: [200, 262, 1.1], dur: 0.35}, {t: a + 0.4, c: [200, 250, 1.18], dur: Math.max(0.6, b - a - 0.4)}],
});
const G = (ten: string, k: number) => T(ten, k === 0 ? -0.15 : 0);
const S37b = W('S3_7', 'mã', -0.1);
const S38 = [W('S3_8', 'hách', -0.1), W('S3_8', 'quách', -0.1), W('S3_8', 'tô', -0.1), W('S3_8', 'hà', -0.1)];
const gt: Shot[] = [
  theNV('ht', INTRO_END, cat('S3_1'), {tt: 'dung-thang', bc: 'lanh'}, 'dien'),
  theNV('thaihau', cat('S3_1'), cat('S3_2'), {tt: 'dung', bc: 'lanh'}, 'dien'),
  theNV('hh', cat('S3_2'), cat('S3_3'), {tt: 'dung-thang', bc: 'lanh'}, 'dien'),
  theNV('vqp', cat('S3_3'), cat('S3_4'), {tt: 'dung-thang', bc: 'khinh'}, 'dien'),
  theNV('tqp', cat('S3_4'), cat('S3_5'), {tt: 'dung', bc: 'khinh', huong: -1}),
  theNV('lan', cat('S3_5'), cat('S3_6'), {tt: 'dung', bc: 'binh'}),
  theNV('dao', cat('S3_6'), cat('S3_7'), {tt: 'phay-khan', bc: 'cuoi', huong: -1}),
  theNV('luu', cat('S3_7'), S37b, {tt: 'cui-dau', bc: 'binh'}),
  theNV('ma', S37b, cat('S3_8'), {tt: 'dung', bc: 'binh', huong: -1}),
  // tân nhân: cả nhóm rồi từng người
  {id: 'gt_tannhan', a: cat('S3_8'), b: S38[0], nen: {loai: 'san', cung: 'khon-ninh', thoi: 'sang'}, vat: [], noi: '', nhip: [],
    vai: {sat: {vt: 'giua-1', tt: 'cui-dau', bc: 'so'}, nguyet: {vt: 'giua-2', tt: 'dung', bc: 'cuoi'}, ham: {vt: 'giua-4', tt: 'dung', bc: 'binh', huong: -1},
      thuy: {vt: 'giua-5', tt: 'cui-dau', bc: 'so', huong: -1}},
    cam: [{t: cat('S3_8'), c: [220, 320, 1.05], dur: 0}, {t: cat('S3_8') + 0.05, c: [220, 320, 1.15], dur: 1.2}]},
  theNV('sat', S38[0], S38[1], {tt: 'cui-dau', bc: 'so'}),
  theNV('nguyet', S38[1], S38[2], {tt: 'dung', bc: 'cuoi', huong: -1}),
  theNV('ham', S38[2], S38[3], {tt: 'dung', bc: 'binh'}),
  theNV('thuy', S38[3], cat('S3_9'), {tt: 'cui-dau', bc: 'so', huong: -1}),
  theNV('van', cat('S3_9'), cat('S4_0'), {tt: 'dung', bc: 'lanh'}),
];
const tenThe: Record<string, [string, string]> = {
  ht: ['HOÀNG THƯỢNG', 'Tiêu Thừa Diễn · 28 tuổi'], thaihau: ['THÁI HẬU', 'Từ Ninh cung'], hh: ['HOÀNG HẬU', 'Đổng Ngạc thị · Khôn Ninh cung'],
  vqp: ['VƯƠNG QUÝ PHI', 'Nhiếp lục cung sự · Vĩnh Thọ cung'], tqp: ['TRIỆU QUÝ PHI', 'Ngoại tộc · Dực Khôn cung'], lan: ['LAN PHI', 'Hạ thị · Diên Hy cung'],
  dao: ['DAO TẦN', 'Thác Bạt thị · Trữ Tú cung'], luu: ['LƯU TẦN', 'Chung Túy cung'], ma: ['MÃ QUÝ NHÂN', 'Cảnh Dương cung'],
  sat: ['HÁCH QUÝ NHÂN', 'Tân nhân · Vĩnh Thọ cung'], nguyet: ['QUÁCH THƯỜNG TẠI', 'Tân nhân · Chung Túy cung'], ham: ['TÔ THƯỜNG TẠI', 'Tân nhân · Hàm Phúc cung'],
  thuy: ['HÀ ĐÁP ỨNG', 'Tân nhân · Trữ Tú cung'], van: ['LỤC THƯỜNG TẠI', 'Lục Tiểu Vân · Diên Hy cung'],
};
export const THE_TEN: The[] = gt.filter((s) => s.id !== 'gt_tannhan').map((s) => {
  const id = s.id.slice(3); return {a: s.a + 0.12, b: s.b, ten: tenThe[id][0], phu: tenThe[id][1], chinh: id === 'van'};
});
export const MO_TRUYEN = T('S4_0', -0.6);   // từ đây hiện nhãn tên phim + địa điểm

// ================= 3. KHÔN NINH CUNG — lượt 1–16, liền một mạch =================
export const SLAP = T('S7_0', 0.6);
const kn: Shot = {
  id: 'kn', a: cat('S4_0') - 0.4, b: cat('S12_0'), nen: KN, vat: VAT_KN, vai: VAI_KN, noi: 'Khôn Ninh cung · giờ Mão',
  nhip: [
    // S4 — Quý phi giá đáo; ghế đầu bên trái đã có người ngồi; "lệnh của Nhiếp lục cung sự"; vệt tro
    {t: T('S4_0', -0.1), doi: {vqp: {vt: 'truoc-trai', tt: 'dung-thang', bc: 'lanh'}}, dur: 1.2},
    {t: E('S4_0', 0.05), doi: {dao: {tt: 'phuc-than'}, ham: {tt: 'phuc-than', quy: 0, huong: -1}, sat: {tt: 'phuc-than', quy: 0, huong: -1},
      van: {tt: 'phuc-than', quy: 0, huong: -1}, lan: {tt: 'phuc-than', ngoi: 0}, thamle: {tt: 'cui-dau'}}},
    {t: W('S4_1', 'ghế', -0.2), doi: {dao: {tt: 'dung'}, ham: {tt: 'cui-dau'}, sat: {tt: 'cui-dau'}, van: {tt: 'cui-dau'}, lan: {tt: 'dung', ngoi: 1}, hh: {bc: 'cuoi'}}},
    {t: T('S4_2'), doi: {tqp: {tt: 'chi-tay', bc: 'gian'}, manhi: {bc: 'khinh'}}},
    {t: T('S4_3'), doi: {vqp: {bc: 'kinh'}, tqp: {tt: 'dung', bc: 'khinh'}}},
    {t: W('S4_3', 'nhưng'), doi: {vqp: {bc: 'lanh', tt: 'dung-thang'}}},
    {t: T('S4_4', 0.1), doi: {van: {bc: 'kinh', tt: 'dung', huong: 1}}},
    {t: W('S4_4', 'vệt', 0.2), doi: {thamle: {tt: 'cam-khan', bc: 'lanh'}}},
    {t: T('S4_5'), doi: {van: {tt: 'cui-dau', bc: 'so', huong: 1}, ham: {bc: 'so', tt: 'cui-dau', huong: -1}}},
    // S5 — "tiện tỳ ngoại lai" · "Thì sao?"
    {t: T('S5_0'), doi: {vqp: {tt: 'chi-tay', bc: 'gian', huong: 1}}},
    {t: W('S5_0', 'trúc', 0.2), doi: {atruc: {theo: 0, x: 116, y: 372, s: 0.92, tt: 'lui-lai', bc: 'so', huong: 1}}},
    {t: T('S5_1'), doi: {tqp: {ngoi: 0, tt: 'chi-tay', bc: 'gian', huong: -1}, manhi: {tt: 'dung-thang', bc: 'gian'}, vqp: {tt: 'dung-thang'}}},
    {t: T('S5_2'), doi: {vqp: {tt: 'dung-thang', bc: 'khinh'}, atruc: {vt: 'theo', tt: 'cui-dau', bc: 'so'}, hh: {bc: 'kinh'}}},
    // S6 — "Hoàng hậu già yếu rồi"
    {t: T('S6_0'), doi: {vqp: {bc: 'khinh', tt: 'dung'}, tqp: {tt: 'dung', bc: 'gian'}}},
    {t: W('S6_0', 'già'), doi: {hh: {bc: 'gian'}, dao: {tt: 'phay-khan', bc: 'kinh'}, sat: {tt: 'lui-lai', bc: 'kinh'}, ham: {bc: 'kinh'}}},
    {t: T('S6_1', -0.1), doi: {hh: {tt: 'dung', bc: 'lanh'}, dao: {tt: 'dung', bc: 'binh'}, sat: {tt: 'cui-dau', bc: 'so'}}},
    {t: T('S6_2'), doi: {tqp: {tt: 'chi-tay', bc: 'gian', huong: -1}}},
    // S7 — cái tát
    {t: T('S7_0', -0.05), doi: {vqp: {x: 50, y: 334, s: 0.9, tt: 'tat', bc: 'gian', huong: 1}}},
    {t: SLAP, doi: {tqp: {tt: 'bi-tat', bc: 'kinh'}, manhi: {quy: 1, tt: 'quy', bc: 'so'}}},
    {t: T('S7_1'), doi: {tqp: {tt: 'che-mat', bc: 'khoc'}, vqp: {tt: 'dung-thang', bc: 'khinh'}}},
    {t: T('S7_2', -0.15), doi: {hh: {ngoi: 0, tt: 'dung-thang', bc: 'gian'}, dao: {tt: 'cui-dau', bc: 'so'}, sat: {tt: 'lui-lai', bc: 'kinh'}}},
    // S8 — "lau chân cho bổn cung"
    {t: T('S8_0'), doi: {vqp: {bc: 'khinh', tt: 'dung'}, tqp: {tt: 'cui-dau', bc: 'khoc'}}},
    {t: T('S8_1'), doi: {lan: {ngoi: 0, tt: 'dung', bc: 'lanh', huong: -1}}},
    {t: W('S8_1', 'tần'), doi: {dao: {tt: 'phay-khan', bc: 'cuoi'}, hh: {bc: 'cuoi'}}},
    // S9 — khẩu dụ: cả điện quỳ, chỉ Quý phi đứng
    {t: T('S9_0', -1.5), doi: {phung: {vt: 'ngoai-phai', tt: 'dung', huong: -1}}},
    {t: T('S9_0', -1.0), doi: {phung: {vt: 'truoc-phai', tt: 'tuyen-chi', bc: 'lanh', huong: -1}, hh: {bc: 'kinh'}}, dur: 0.9},
    {t: E('S9_0', 0.1), doi: {hh: {ngoi: 0, quy: 1, tt: 'quy', bc: 'lanh'}, tqp: {quy: 1, tt: 'quy'}, lan: {quy: 1, tt: 'quy'}, dao: {quy: 1, tt: 'quy'},
      ham: {quy: 1, tt: 'quy'}, van: {quy: 1, tt: 'quy'}, sat: {quy: 1, tt: 'quy'}, thamle: {quy: 1, tt: 'quy'}, manhi: {quy: 1, tt: 'quy'},
      atruc: {quy: 1, tt: 'quy'}, vqp: {tt: 'dung-thang', bc: 'khinh'}}},
    {t: T('S9_2'), doi: {phung: {tt: 'dung-thang', bc: 'lanh'}}},
    // S10 — hỏi từng người: Triệu Quý phi khóc tố
    {t: T('S10_0'), doi: {phung: {tt: 'dung', bc: 'binh'}}},
    {t: T('S10_1'), doi: {tqp: {tt: 'quy', bc: 'khoc'}}},
    {t: W('S10_1', 'ngay'), doi: {dao: {tt: 'phay-khan', bc: 'cuoi'}}},
    // S11 — bỏ đi giữa lúc khẩu dụ chưa tuyên xong
    {t: T('S11_0'), doi: {vqp: {tt: 'dung-thang', bc: 'khinh'}, phung: {bc: 'kinh'}}},
    {t: E('S11_0', 0.05), doi: {vqp: {vt: 'ngoai-trai', tt: 'quay-lung', huong: -1}, atruc: {vt: 'theo', quy: 0, tt: 'cui-dau'}}, dur: 1.4},
    {t: W('S11_1', 'chưa'), doi: {phung: {tt: 'dung-thang', bc: 'lanh'}, thamle: {tt: 'cam-khan'}}},
  ],
  cam: [
    {t: cat('S4_0') - 0.4, c: [200, 250, 1.0], dur: 0},
    {t: W('S4_1', 'ghế', -0.1), c: [128, 300, 1.15], dur: 0.9},
    {t: T('S4_2'), c: [110, 300, 1.12], dur: 0.6},
    {t: T('S4_3'), c: [88, 330, 1.2], dur: 0.6},
    {t: T('S4_4', 0.1), c: [238, 310, 1.2], dur: 0.8},
    {t: T('S4_5'), c: [244, 360, 1.2], dur: 0.6},
    {t: T('S5_0'), c: [110, 315, 1.12], dur: 0.6},
    {t: T('S5_2'), c: [88, 330, 1.2], dur: 0.4},
    {t: T('S6_0'), c: [140, 290, 1.05], dur: 0.6},
    {t: W('S6_0', 'già'), c: [200, 250, 1.18], dur: 0.3},
    {t: T('S6_2'), c: [100, 300, 1.15], dur: 0.5},
    {t: T('S7_0', -0.1), c: [86, 300, 1.2], dur: 0.35},
    {t: T('S7_2', -0.15), c: [200, 262, 1.1], dur: 0.5},
    {t: T('S8_0'), c: [200, 310, 1.0], dur: 0.6},
    {t: T('S8_1'), c: [318, 310, 1.15], dur: 0.6},
    {t: T('S9_0', -1.0), c: [255, 330, 1.08], dur: 0.8},
    {t: E('S9_0', 0.1), c: [200, 300, 1.0], dur: 0.5},
    {t: W('S9_1', 'chỉ'), c: [90, 360, 1.15], dur: 0.7},
    {t: T('S9_2'), c: [200, 340, 1.0], dur: 0.6},
    {t: T('S10_1'), c: [110, 335, 1.15], dur: 0.6},
    {t: W('S10_1', 'ngay'), c: [250, 360, 1.05], dur: 0.6},
    {t: T('S11_0'), c: [92, 345, 1.15], dur: 0.6},
    {t: E('S11_0', 0.2), c: [200, 300, 1.0], dur: 0.9},
    {t: W('S11_1', 'chưa'), c: [300, 372, 1.15], dur: 0.6},
  ],
};

// ================= 4. DƯỠNG TÂM ĐIỆN (song hành) — Hoàng thượng đọc bản chép =================
const dt: Shot = {
  id: 'dt', a: cat('S12_0'), b: cat('S13_0'), nen: {loai: 'dien', cung: 'duong-tam', thoi: 'sang'}, vat: [{loai: 'ban', vt: 'canh-toa'}], noi: 'Dưỡng Tâm điện · giờ Thìn',
  vai: {ht: {vt: 'chu-toa', ngoi: 1, tt: 'ngoi', bc: 'lanh'}, phung: {vt: 'giua-2', quy: 1, tt: 'quy', bc: 'binh'}},
  nhip: [
    {t: T('S12_1'), doi: {phung: {tt: 'khau-dau'}}},
    {t: T('S12_2'), doi: {ht: {tt: 'chi-tay', bc: 'gian'}, phung: {tt: 'quy', bc: 'so'}}},
    {t: W('S12_2', 'vĩnh'), doi: {ht: {tt: 'ngoi', bc: 'lanh'}}},
  ],
  cam: [{t: cat('S12_0'), c: [200, 280, 1.02], dur: 0}, {t: cat('S12_0') + 0.05, c: [200, 245, 1.18], dur: E('S12_0') - T('S12_0')},
    {t: T('S12_1'), c: [180, 350, 1.12], dur: 0.5}, {t: T('S12_2'), c: [200, 240, 1.2], dur: 0.6}],
};

// ================= 5. VĨNH THỌ CUNG — người của Hoàng hậu canh cổng; Quý phi nghi giá sang Trữ Tú =================
const vt: Shot = {
  id: 'vt', a: cat('S13_0'), b: cat('S14_0'), nen: {loai: 'dien', cung: 'vinh-tho', thoi: 'sang'}, vat: [], noi: 'Vĩnh Thọ cung · giờ Thìn',
  vai: {vqp: {vt: 'chu-toa', ngoi: 1, tt: 'ngoi', bc: 'lanh'}, sat: {vt: 'giua-2', quy: 1, tt: 'quy', bc: 'so'}, atruc: {vt: 'giua-4', tt: 'dung-thang', bc: 'lanh', huong: 1},
    tieubao: {vt: 'canh-toa', tt: 'dung', bc: 'so', huong: -1}, giangphuc: {vt: 'truoc-phai', tt: 'cam-khan', bc: 'lanh', huong: -1}},
  nhip: [
    {t: T('S13_1', -0.2), doi: {vqp: {ngoi: 0, tt: 'dung-thang', bc: 'khinh'}, giangphuc: {tt: 'cui-dau', bc: 'so'}}},
    {t: E('S13_1', 0.05), doi: {vqp: {vt: 'ngoai-trai', tt: 'quay-lung', huong: -1}, atruc: {vt: 'ngoai-trai', huong: -1}, tieubao: {vt: 'ngoai-trai', huong: -1}}, dur: 1.3},
  ],
  cam: [{t: cat('S13_0'), c: [320, 340, 1.15], dur: 0}, {t: T('S13_0', 0.6), c: [300, 330, 1.18], dur: 1.6},
    {t: T('S13_1', -0.2), c: [200, 260, 1.15], dur: 0.4}, {t: E('S13_1', 0.1), c: [200, 300, 1.0], dur: 0.8}],
};

// ================= 6. NỘI VỤ PHỦ (song hành) — hộp gỗ trầm đầy bạc =================
const nvp: Shot = {
  id: 'nvp', a: cat('S14_0'), b: cat('S15_0'), nen: {loai: 'phong', cung: 'can-thanh', thoi: 'sang'}, vat: [], noi: 'Nội Vụ Phủ · giờ Tỵ',
  vai: {tienquansu: {vt: 'chu-toa', tt: 'dung', bc: 'so'}, badu: {vt: 'giua-2', tt: 'dung', bc: 'gian', huong: 1}},
  nhip: [
    {t: T('S14_0', -0.1), doi: {badu: {tt: 'dang-vat', bc: 'gian'}, tienquansu: {ngoi: 0, tt: 'dung-thang', bc: 'so'}}},
    {t: T('S14_1'), doi: {tienquansu: {tt: 'lui-lai', bc: 'so'}, badu: {tt: 'chi-tay'}}},
    {t: T('S14_2', 0.3), doi: {tienquansu: {quy: 1, tt: 'khau-dau', bc: 'so'}, badu: {tt: 'dung-thang', bc: 'khinh'}}},
  ],
  cam: [{t: cat('S14_0'), c: [190, 300, 1.12], dur: 0}, {t: T('S14_1'), c: [205, 270, 1.18], dur: 0.4}, {t: T('S14_2'), c: [200, 300, 1.05], dur: 2.0}],
};

// ================= 7. TRỮ TÚ CUNG — lượt 20–27 =================
const TT_NEN: Nen = {loai: 'dien', cung: 'tru-tu', thoi: 'trua'};
export const CHEN = E('S16_2', 0.45);   // Quý phi hất chén trà
const tt: Shot = {
  id: 'tt', a: cat('S15_0'), b: cat('S19_0'), nen: TT_NEN, vat: [], noi: 'Trữ Tú cung · giờ Tỵ',
  vai: {vqp: {vt: 'chu-toa', ngoi: 1, tt: 'ngoi', bc: 'khinh'}, dao: {vt: 'giua-2', quy: 1, tt: 'khau-dau', bc: 'binh', huong: 1},
    thuy: {vt: 'giua-3', quy: 1, tt: 'khau-dau', bc: 'so', huong: -1}, bichha: {vt: 'giua-4', quy: 1, tt: 'dang-tra', bc: 'so', huong: -1},
    tieuthat: {vt: 'giua-5', quy: 1, tt: 'quy', bc: 'so', huong: -1}, atruc: {vt: 'truoc-trai', tt: 'dung', bc: 'lanh', huong: 1},
    tieubao: {vt: 'canh-toa', tt: 'cui-dau', bc: 'binh', huong: -1}},
  nhip: [
    {t: T('S15_1'), doi: {vqp: {tt: 'nhan-tra', bc: 'khinh'}}},
    {t: W('S15_1', 'bình', -0.1), doi: {dao: {quy: 0, tt: 'cui-dau', bc: 'so'}, vqp: {tt: 'ngoi'}}},
    {t: T('S15_2'), doi: {dao: {tt: 'phuc-than', bc: 'cuoi'}}},
    // "Lui hết" — chỉ còn hai người
    {t: T('S16_0'), doi: {vqp: {tt: 'ngoi', bc: 'lanh'}, dao: {tt: 'dung', bc: 'binh'}}},
    {t: E('S16_0', 0.05), doi: {thuy: {vt: 'ngoai-phai', quy: 0, tt: 'cui-dau'}, bichha: {vt: 'ngoai-phai', quy: 0, tt: 'cui-dau'}, tieuthat: {vt: 'ngoai-phai', quy: 0, tt: 'cui-dau'},
      atruc: {vt: 'ngoai-trai', huong: -1}, tieubao: {vt: 'ngoai-phai', huong: 1}, dao: {x: 192, y: 406, s: 0.92, tt: 'cui-dau', bc: 'so', huong: 1}}, dur: 1.1},
    {t: T('S16_1'), doi: {vqp: {bc: 'khinh', huong: -1}}},
    {t: W('S16_1', 'con'), doi: {dao: {bc: 'kinh'}}},
    {t: T('S16_2'), doi: {dao: {quy: 1, tt: 'quy', bc: 'binh'}}},
    {t: CHEN, doi: {vqp: {tt: 'hat-tra', bc: 'gian'}}},
    {t: CHEN + 0.12, doi: {dao: {tt: 'khau-dau', bc: 'so'}}},
    {t: T('S16_3'), doi: {vqp: {ngoi: 0, tt: 'chi-tay', bc: 'gian', huong: -1}}},
    {t: T('S16_4'), doi: {dao: {tt: 'quy', bc: 'lanh'}, vqp: {tt: 'dung-thang', bc: 'gian'}}},
    // lời đe dọa · mảnh sứ · có kẻ nghe lén
    {t: T('S17_0'), doi: {vqp: {tt: 'dung', bc: 'khinh'}}},
    {t: W('S17_0', 'đường'), doi: {dao: {bc: 'so'}}},
    {t: W('S17_0', 'đừng'), doi: {vqp: {bc: 'gian'}}},
    {t: T('S17_1'), doi: {dao: {tt: 'cam-khan', bc: 'lanh'}, tieuthat: {x: 376, y: 396, s: 0.86, tt: 'lui-lai', bc: 'so', huong: -1}}, dur: 0.8},
    {t: W('S17_1', 'nghe', 0.5), doi: {tieuthat: {vt: 'ngoai-phai', tt: 'quay-lung', huong: 1}}, dur: 0.7},
    {t: T('S18_0'), doi: {dao: {tt: 'dang-vat', bc: 'binh'}}},
    {t: T('S18_1'), doi: {vqp: {tt: 'dung-thang', bc: 'cuoi'}}},
    {t: W('S18_1', 'tiêu'), doi: {vqp: {bc: 'gian'}, dao: {tt: 'quy', bc: 'lanh'}}},
  ],
  cam: [
    {t: cat('S15_0'), c: [200, 300, 1.0], dur: 0},
    {t: T('S15_0', 0.3), c: [190, 360, 1.12], dur: 1.2},
    {t: T('S15_1'), c: [200, 250, 1.15], dur: 0.6},
    {t: T('S15_2'), c: [180, 350, 1.15], dur: 0.6},
    {t: T('S16_0'), c: [200, 300, 1.0], dur: 0.6},
    {t: T('S16_1'), c: [200, 300, 1.12], dur: 2.5},
    {t: CHEN, c: [200, 270, 1.18], dur: 0.15},
    {t: T('S16_3'), c: [200, 255, 1.2], dur: 0.4},
    {t: T('S16_4'), c: [190, 350, 1.15], dur: 0.5},
    {t: T('S17_0'), c: [200, 275, 1.15], dur: 0.6},
    {t: T('S17_1'), c: [192, 350, 1.2], dur: 0.6},
    {t: W('S17_1', 'và', -0.1), c: [330, 330, 1.12], dur: 0.5},
    {t: T('S18_0'), c: [192, 350, 1.18], dur: 0.6},
    {t: T('S18_1'), c: [200, 255, 1.15], dur: 0.4},
    {t: W('S18_1', 'tiêu'), c: [200, 245, 1.2], dur: 1.2},
  ],
};

// ================= 8. NGỰ THIỆN PHÒNG · DIÊN HY CUNG (song hành) — Thẩm Lệ dò nữ chính, Lan phi che chở =================
const ntp: Shot = {
  id: 'ntp', a: cat('S19_0'), b: T('S19_2', -0.2), nen: {loai: 'phong', cung: 'ham-phuc', thoi: 'trua'}, vat: [{loai: 'chau-than', vt: 'giua-2'}], noi: 'Ngự Thiện Phòng · giờ Ngọ',
  vai: {van: {vt: 'giua-3', tt: 'dung', bc: 'binh', huong: -1}, thamle: {vt: 'truoc-trai', tt: 'dung', bc: 'lanh', huong: 1}, tocam: {vt: 'giua-5', tt: 'cui-dau', bc: 'binh', huong: -1}},
  nhip: [
    {t: T('S19_0'), doi: {thamle: {tt: 'phay-khan', bc: 'lanh'}}},
    {t: T('S19_1'), doi: {van: {tt: 'dang-tra', bc: 'binh'}, thamle: {tt: 'dung', bc: 'kinh'}}},
  ],
  cam: [{t: cat('S19_0'), c: [150, 330, 1.1], dur: 0}, {t: T('S19_0', 0.2), c: [140, 320, 1.18], dur: 2.0}, {t: T('S19_1'), c: [200, 330, 1.18], dur: 0.5}],
};
const dh: Shot = {
  id: 'dh', a: T('S19_2', -0.2), b: cat('S20_0'), nen: {loai: 'dien', cung: 'dien-hy', thoi: 'trua'}, vat: [], noi: 'Diên Hy cung · giờ Mùi',
  vai: {lan: {vt: 'chu-toa', ngoi: 1, tt: 'nhan-tra', bc: 'binh'}, thamle: {vt: 'truoc-phai', tt: 'cui-dau', bc: 'binh', huong: -1},
    van: {vt: 'truoc-trai', tt: 'dung', bc: 'binh', huong: 1}, tocam: {vt: 'ngoai-trai', tt: 'cui-dau', bc: 'binh', huong: 1}, thanhdai: {vt: 'canh-toa', tt: 'dung', bc: 'binh', huong: -1}},
  nhip: [
    {t: T('S19_2', 0.1), doi: {lan: {tt: 'ngoi', bc: 'lanh'}}},
    {t: W('S19_2', 'cô', -0.1), doi: {thamle: {tt: 'cui-dau', bc: 'so'}, van: {bc: 'lanh'}}},
  ],
  cam: [{t: T('S19_2', -0.2), c: [200, 250, 1.0], dur: 0}, {t: T('S19_2', 0.1), c: [200, 250, 1.06], dur: 3.0}],
};

// ================= 9. KẾT — Trữ Tú cung: Dao tần một mình với cây trâm và mảnh sứ =================
const VAN2_A = W('S20_1', 'nữ', -0.1), VAN2_B = W('S20_1', 'còn', -0.1, 2);
const DAO_CUOI: Doi = {dao: {x: 192, y: 406, s: 0.92, quy: 1, tt: 'quy', bc: 'binh', huong: 1}, tieubao: {vt: 'truoc-phai', tt: 'dang-vat', bc: 'binh', huong: -1}};
const tt2: Shot = {
  id: 'tt2', a: cat('S20_0'), b: VAN2_A, nen: TT_NEN, vat: [], noi: 'Trữ Tú cung · giờ Mùi', vai: DAO_CUOI,
  nhip: [
    {t: T('S20_0', -0.05), doi: {dao: {tt: 'khau-dau'}}},
    {t: E('S20_0', 0.1), doi: {tieubao: {vt: 'ngoai-phai', huong: 1, tt: 'cui-dau'}, dao: {tt: 'cam-khan', bc: 'lanh'}}, dur: 1.0},
  ],
  cam: [{t: cat('S20_0'), c: [200, 330, 1.05], dur: 0}, {t: T('S20_0'), c: [195, 345, 1.15], dur: 2.5}],
};
const van2: Shot = {
  id: 'van2', a: VAN2_A, b: VAN2_B, nen: {loai: 'tam', cung: 'dien-hy', thoi: 'chieu'}, vat: [], noi: 'Diên Hy cung · giờ Thân',
  vai: {van: {x: 200, y: 452, s: 1.15, tt: 'dung', bc: 'binh', huong: -1}},
  nhip: [{t: VAN2_A + 0.9, doi: {van: {bc: 'lanh', huong: 1}}}],
  cam: [{t: VAN2_A, c: [200, 290, 1.05], dur: 0}, {t: VAN2_A + 0.05, c: [200, 280, 1.18], dur: Math.max(1, VAN2_B - VAN2_A)}],
};
const tt3: Shot = {
  id: 'tt3', a: VAN2_B, b: 9999, nen: TT_NEN, vat: [], noi: 'Trữ Tú cung · giờ Mùi',
  vai: {dao: {x: 192, y: 406, s: 0.92, quy: 1, tt: 'cam-khan', bc: 'lanh', huong: 1}},
  nhip: [{t: E('S20_1', -0.3), doi: {dao: {bc: 'cuoi'}}}],
  cam: [{t: VAN2_B, c: [192, 330, 1.1], dur: 0}, {t: VAN2_B + 0.05, c: [192, 318, 1.2], dur: 3.0}],
};

export const SHOTS: Shot[] = [hook, bando, ...gt, kn, dt, vt, nvp, tt, ntp, dh, tt2, van2, tt3];
export const KET = E('S20_1');

// ================= Sticker (Baloo 2, viền đen 6px, bóng đặc, nghiêng, nảy vào) =================
export const STICKERS: Sticker[] = [
  // hook
  {a: 0, b: W('S1_0', 'nhưng', -0.1), chu: 'QUÝ PHI ĐÁNH NGƯỜI 💥', nen: C.vang, co: 70, xoay: -4, top: 10.5, canh: 'flex-start'},
  {a: 0.45, b: W('S1_0', 'nhưng', -0.1), chu: 'GIỮA MẶT\nHOÀNG HẬU 😱', nen: C.hong, mau: C.trang, co: 72, xoay: 3, top: 54, canh: 'flex-end'},
  {a: W('S1_0', 'mượn'), b: HOOK_END, chu: 'AI ĐANG MƯỢN\nDANH NÀNG? 🎭', nen: C.tim, mau: C.trang, co: 58, xoay: -3, top: 9, canh: 'center'},
  // intro: nữ chính
  {a: W('S3_9', 'nữ'), b: cat('S4_0'), chu: '⭐ NỮ CHÍNH', nen: C.vang, co: 66, xoay: -4, top: 29, canh: 'flex-end'},
  // Khôn Ninh
  {a: W('S4_1', 'ghế'), b: den('S4_1'), chu: 'GHẾ CỦA QUÝ PHI 🪑', nen: C.vang, co: 64, xoay: -3, top: 16.5, canh: 'flex-start'},
  {a: W('S4_1', 'đã'), b: den('S4_1'), chu: 'ĐÃ CÓ NGƯỜI NGỒI?! 😤', nen: C.hong, mau: C.trang, co: 60, xoay: 3, top: 24, canh: 'flex-end'},
  {a: W('S4_2', 'cắt'), b: den('S4_2'), chu: '❄️ CẮT NỬA THAN\nDỰC KHÔN CUNG', nen: C.xanh, co: 54, xoay: -2, top: 16.5, canh: 'flex-start'},
  {a: T('S4_3', 0.1), b: den('S4_3'), chu: 'NHIẾP LỤC CUNG SỰ\n= VƯƠNG QUÝ PHI 🫵', nen: C.vang, co: 56, xoay: -3, top: 16.5, canh: 'flex-start'},
  {a: W('S4_3', 'nhưng'), b: den('S4_3'), chu: 'AI MƯỢN DANH NÀNG? 🤔', nen: C.hong, mau: C.trang, co: 62, xoay: 3, top: 25, canh: 'flex-end'},
  {a: W('S4_4', 'vệt'), b: den('S4_4'), chu: 'VỆT TRO 🔥?', nen: C.trang, co: 60, xoay: 4, top: 16.5, canh: 'flex-end'},
  {a: T('S5_1'), b: den('S5_1'), chu: 'TIỆN TỲ?! 😤', nen: C.hong, mau: C.trang, co: 74, xoay: -4, top: 16.5, canh: 'flex-end'},
  {a: W('S5_2', 'thì'), b: den('S5_2'), chu: 'THÌ SAO?! 😏', nen: C.vang, co: 76, xoay: -4, top: 16.5, canh: 'flex-start'},
  {a: W('S6_0', 'già'), b: den('S6_0'), chu: 'HOÀNG HẬU\nGIÀ YẾU?! 😱', nen: C.hong, mau: C.trang, co: 64, xoay: 3, top: 16.5, canh: 'flex-end'},
  {a: SLAP, b: T('S7_1', 0.6), chu: 'CHÁT!! 💥', nen: C.vang, co: 130, xoay: -6, top: 17.5, canh: 'center'},
  {a: W('S8_0', 'lau'), b: den('S8_0'), chu: 'LAU CHÂN?! 🦶', nen: C.hong, mau: C.trang, co: 74, xoay: -4, top: 16.5, canh: 'flex-start'},
  {a: T('S8_1', 1.0), b: den('S8_1'), chu: 'LAN PHI KHÔNG CÚI 🙅‍♀️', nen: C.tim, mau: C.trang, co: 58, xoay: 3, top: 16.5, canh: 'flex-end'},
  {a: T('S9_0', -0.2), b: E('S9_0', 0.4), chu: '📜 KHẨU DỤ\nHOÀNG THƯỢNG', nen: C.vang, co: 60, xoay: -2, top: 16.5, canh: 'center'},
  {a: W('S9_1', 'chỉ'), b: den('S9_1'), chu: 'CHỈ QUÝ PHI ĐỨNG 🧍‍♀️', nen: C.vang, co: 62, xoay: 3, top: 16.5, canh: 'flex-end'},
  {a: W('S11_1', 'bỏ'), b: den('S11_1'), chu: 'BỎ NGANG KHẨU DỤ 😳', nen: C.hong, mau: C.trang, co: 62, xoay: -3, top: 16.5, canh: 'flex-start'},
  // Dưỡng Tâm · Vĩnh Thọ · Nội Vụ Phủ
  {a: W('S12_2', 'vĩnh'), b: den('S12_2'), chu: 'VĨNH THỌ CUNG:\nKHÔNG MỘT CHỮ 🚫', nen: C.trang, co: 56, xoay: -3, top: 16.5, canh: 'flex-start'},
  {a: W('S13_0', 'người'), b: den('S13_0'), chu: '👀 TAI MẮT\nKHÔN NINH', nen: C.tim, mau: C.trang, co: 56, xoay: 3, top: 16.5, canh: 'flex-start'},
  {a: W('S14_2', 'hộp'), b: den('S14_2'), chu: '💰 HỘP BẠC?', nen: C.vang, co: 70, xoay: -4, top: 16.5, canh: 'flex-end'},
  // Trữ Tú
  {a: W('S15_1', 'tần'), b: den('S15_1'), chu: 'MÃI LÀ TẦN 🙃', nen: C.hong, mau: C.trang, co: 66, xoay: 3, top: 16.5, canh: 'flex-end'},
  {a: E('S16_0', 0.3), b: T('S16_2', 0.5), chu: 'CHỈ CÒN 2 NGƯỜI 🤫', nen: C.tim, mau: C.trang, co: 60, xoay: -3, top: 16.5, canh: 'flex-start'},
  {a: CHEN + 0.05, b: CHEN + 1.4, chu: 'XOẢNG!! 💥', nen: C.vang, co: 120, xoay: -6, top: 17.5, canh: 'center'},
  {a: W('S16_3', 'một'), b: den('S16_3'), chu: 'MỘT MẤT\nMỘT CÒN ⚔️', nen: C.hong, mau: C.trang, co: 66, xoay: 3, top: 16.5, canh: 'flex-end'},
  {a: W('S17_0', 'đường'), b: den('S17_0'), chu: 'ĐƯỜNG CHẾT ☠️', nen: C.trang, co: 66, xoay: -3, top: 16.5, canh: 'flex-start'},
  {a: W('S17_1', 'máu'), b: W('S17_1', 'và', -0.1), chu: '🩸', nen: C.trang, co: 80, xoay: 4, top: 30, canh: 'center'},
  {a: W('S17_1', 'nghe', -0.2), b: den('S17_1'), chu: '👂 CÓ KẺ NGHE LÉN', nen: C.la, co: 58, xoay: 3, top: 16.5, canh: 'flex-end'},
  {a: W('S18_1', 'tiêu'), b: E('S18_1', 0.9), chu: '🎯 MỤC TIÊU:\nNỮ CHÍNH', nen: C.do, mau: C.trang, co: 70, xoay: -4, top: 16.5, canh: 'center'},
  // Ngự Thiện Phòng · Diên Hy
  {a: cat('S19_0') + 0.1, b: E('S19_0', 0.2), chu: '⏱️ CÙNG LÚC ĐÓ', nen: C.trang, co: 56, xoay: -3, top: 16.5, canh: 'flex-start'},
  {a: W('S19_0', 'bám'), b: den('S19_1'), chu: 'DÒ VỆT TRO 🔥', nen: C.xanh, co: 58, xoay: 3, top: 25, canh: 'flex-end'},
  {a: W('S19_2', 'cô', -0.1), b: den('S19_2'), chu: 'LAN PHI CHE CHỞ 🛡️', nen: C.tim, mau: C.trang, co: 58, xoay: -3, top: 16.5, canh: 'flex-start'},
  // kết
  {a: E('S20_0', 0.2), b: VAN2_A, chu: '🔪 MẢNH SỨ + 📍 TRÂM', nen: C.trang, co: 52, xoay: -3, top: 16.5, canh: 'flex-start'},
  {a: VAN2_A + 0.1, b: VAN2_B, chu: 'CÁI GAI\nTRONG MẮT QUÝ PHI 🌹', nen: C.hong, mau: C.trang, co: 58, xoay: 3, top: 16.5, canh: 'flex-end'},
  {a: W('S20_1', 'bạn'), b: 9999, chu: 'BẠN HAY THÙ? 🐍', nen: C.la, co: 72, xoay: -4, top: 16.5, canh: 'center'},
  {a: KET + 0.4, b: 9999, chu: 'TẬP 2: LỤC TIỂU VÂN\nCÓ THOÁT? 👇', nen: C.vang, co: 60, xoay: 2, top: 27.5, canh: 'center'},
  {a: KET + 1.2, b: 9999, chu: 'COMMENT DỰ ĐOÁN 👇', nho: 'Tập 2 diễn tiếp từ lựa chọn của bạn', nen: C.trang, co: 54, xoay: -2, top: 66.5, canh: 'center'},
];

// vòng sáng khoanh chỗ cần nhìn
export const VONG: Vong[] = [
  {a: W('S4_1', 'ghế'), b: den('S4_1'), id: 'tqp', dy: -70, r: 62},
  {a: W('S4_4', 'vệt'), b: E('S4_4', 0.3), id: 'thamle', dy: -88, r: 34},
  {a: W('S17_1', 'và', -0.1), b: den('S17_1'), id: 'tieuthat', dy: -120, r: 40},
  {a: E('S20_0', 0.3), b: VAN2_A, id: 'dao', dy: -70, r: 36},
];

// ================= SFX (to ở hook và intro, nhỏ ở thân bài) =================
const pops: Sfx[] = STICKERS.filter((s) => s.a > 0.6 && !/CHÁT|XOẢNG|NỮ CHÍNH/.test(s.chu)).map((s) => ({t: s.a, f: 'sfx_pop', v: 0.4}));
const trong: Sfx[] = THE_TEN.map((x) => ({t: x.a - 0.12, f: 'sfx_trong', v: 0.6}));
export const KHOC = (): [number, number][] => SFX.filter((s) => s.f.startsWith('sfx_khoc')).map((s) => [s.t, s.t + 2.0]);
export const SFX: Sfx[] = [
  {t: 0, f: 'sfx_impact', v: 0.85}, {t: 0.06, f: 'sfx_pop', v: 0.55}, {t: 0.45, f: 'sfx_pop', v: 0.75},
  {t: 0.55 - 0.16, f: 'sfx_tat_manh', v: 0.9},
  {t: HOOK_END - 0.15, f: 'sfx_whoosh', v: 0.55},
  // intro
  {t: TUA_DE.a, f: 'sfx_impact', v: 0.8}, {t: TUA_DE.a + 0.05, f: 'sfx_chieng', v: 0.6},
  ...trong,
  {t: W('S3_9', 'nữ'), f: 'sfx_sparkle', v: 0.5},
  {t: cat('S4_0') - 0.5, f: 'sfx_whoosh', v: 0.45},
  // Khôn Ninh
  {t: W('S6_0', 'già', 0.1), f: 'sfx_hut', v: 0.45},
  {t: SLAP - 0.16, f: 'sfx_tat_manh', v: 1.0},
  {t: SLAP + 0.3, f: 'sfx_khoc1', v: 0.85},
  {t: E('S7_1', 0.0), f: 'sfx_khoc2', v: 0.8},
  {t: T('S10_1', -0.6), f: 'sfx_khoc3', v: 0.75},
  {t: T('S7_2', -0.18), f: 'sfx_chen', v: 0.7},
  {t: W('S8_0', 'chân', 0.25), f: 'sfx_hut', v: 0.45},
  {t: T('S9_0', -1.6), f: 'sfx_cua', v: 0.45},
  {t: T('S9_0', -0.15), f: 'sfx_chieng', v: 0.55},
  {t: E('S11_0', 0.05), f: 'sfx_buoc', v: 0.45},
  // song hành & Trữ Tú
  {t: cat('S12_0'), f: 'sfx_whoosh', v: 0.4}, {t: T('S12_2', -0.3), f: 'sfx_but', v: 0.4},
  {t: cat('S13_0'), f: 'sfx_swoosh', v: 0.35}, {t: E('S13_1', 0.05), f: 'sfx_buoc', v: 0.45},
  {t: cat('S14_0'), f: 'sfx_whoosh', v: 0.4}, {t: T('S14_0', -0.05), f: 'sfx_dap', v: 0.6}, {t: T('S14_2', 0.3), f: 'sfx_bac', v: 0.55},
  {t: cat('S15_0'), f: 'sfx_whoosh', v: 0.4},
  {t: E('S16_0', 0.1), f: 'sfx_buoc', v: 0.35}, {t: E('S16_0', 0.9), f: 'sfx_cua', v: 0.4},
  {t: CHEN, f: 'sfx_vo', v: 0.9},
  {t: W('S17_1', 'nghe', 0.5), f: 'sfx_buoc', v: 0.4},
  {t: W('S18_1', 'tiêu'), f: 'sfx_impact', v: 0.5},
  {t: cat('S19_0'), f: 'sfx_whoosh', v: 0.45},
  {t: T('S19_2', -0.2), f: 'sfx_swoosh', v: 0.35}, {t: T('S19_2', 0.4), f: 'sfx_chen', v: 0.3},
  {t: cat('S20_0'), f: 'sfx_whoosh', v: 0.4},
  {t: VAN2_A, f: 'sfx_swoosh', v: 0.35}, {t: VAN2_B, f: 'sfx_swoosh', v: 0.35},
  {t: KET + 0.4, f: 'sfx_trong', v: 0.6}, {t: KET + 1.2, f: 'sfx_sparkle', v: 0.4},
  ...pops,
];
export const LAC: number[] = [0.55, SLAP, CHEN];          // rung máy: tát ở hook, tát thật, chén vỡ
export const CHOP: number[] = [0.55, SLAP, CHEN];         // chớp trắng
export {C as MAU};
export const NGUOI_NOI = (t: number) => LOI.find((x) => t >= T(x.ten) - 0.05 && t < E(x.ten) + 0.1)?.ai;
