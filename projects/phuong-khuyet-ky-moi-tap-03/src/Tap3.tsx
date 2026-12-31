// Phượng Khuyết Ký · Tập 3 "Đêm tại Tử Cấm Thành" — video dọc 1080×1920: sân khấu 2D của game + sticker màu + thẻ tên + karaoke + giọng + SFX.
// + subtitle karaoke + giọng đọc + SFX. Thứ tự: hook → tập trước (hồi tưởng, ngả nâu) → tên tập → giới thiệu các phe → 4 chương (mỗi cảnh trọn vẹn; cảnh song hành gom cuối chương, có băng "trong lúc đó") → kết.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadBaloo} from '@remotion/google-fonts/Baloo2';
import {loadFont as loadMont} from '@remotion/google-fonts/Montserrat';
import {loadFont as loadBVP} from '@remotion/google-fonts/BeVietnamPro';
import {FPS, LOI, MOC, T, TONG_GIAY, DANG_NOI, fr} from './thoigian';
import {STICKERS, SFX, CHOP, LAC, MAU, Sticker, THE, The, CUNG, TUA_DE, TRUOC, MO_TRUYEN, HOOK_END, KET, NV, GIOI_THIEU, CHUONG, SHOTS} from './daodien';
import {veSanKhau, shotLuc} from './SanKhau';

const {fontFamily: BALOO} = loadBaloo('normal', {weights: ['700', '800'], subsets: ['latin', 'vietnamese']});
const {fontFamily: MONT} = loadMont('normal', {weights: ['800', '900'], subsets: ['latin', 'vietnamese']});
const {fontFamily: BVP} = loadBVP('normal', {weights: ['700', '800'], subsets: ['latin', 'vietnamese']});
const DC = (window as any).DC;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const SAN_TOP = 300, SAN_H = 1242;   // sân khấu 400×460 phóng 2,7 lần, nằm giữa khung dọc
const TAP = 3, TEN_TAP = 'ĐÊM TẠI TỬ CẤM THÀNH';

// ---------- Sticker ----------
const StickerView: React.FC<{s: Sticker}> = ({s}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = spring({frame: f - fr(s.a), fps, config: {damping: 9, stiffness: 180, mass: 0.7}});
  const ra = interpolate(f, [fr(s.b) - 5, fr(s.b)], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', top: `${s.top}%`, left: '5%', width: '81%', display: 'flex', justifyContent: s.canh}}>
      <div style={{display: 'inline-block', background: s.nen, color: s.mau, fontFamily: BALOO, fontWeight: 800, fontSize: s.co, lineHeight: 1.08,
        padding: '14px 30px 6px', borderRadius: 26, border: `6px solid ${MAU.den}`, boxShadow: `8px 10px 0 ${MAU.den}`, textAlign: 'center', maxWidth: '100%', whiteSpace: 'pre-line',
        transform: `rotate(${s.xoay}deg) scale(${k * ra})`, transformOrigin: '50% 50%'}}>
        {s.chu}
      </div>
    </div>
  );
};

// ---------- Subtitle karaoke: chia trang theo dấu câu, đoạn dài chia đôi ở chỗ không tách cụm tên; chữ đang nói vàng + phóng 1.08 ----------
type Trang = {a: number; b: number; w: [string, number][]; ai: string; nh: boolean[]};
const KHONG_TACH = /^(quý phi|hoàng hậu|hoàng thượng|thái hậu|công công|nương nương|thẩm lệ|dực khôn|khôn ninh|vĩnh thọ|từ ninh|trữ tú|diên hy|thường tại|bổn cung|tần thiếp|nô tài|lan phi|dao tần|tỷ tỷ|nội vụ|vụ phủ|lục cung|cung sự|nhiếp lục|dưỡng tâm|tâm điện|khẩu dụ|giá đáo|thỉnh an|a trúc|triệu quý|vương quý|phùng công|tiểu bảo|tiền quản|quản sự|thái y|chu thái|đỗ thái|quốc sư|ma ma|khang ma|kính sự|sự phòng|ngũ a|a ca|tô thường|hồng lăng|giang phúc|tiểu thất|lộ tử|thúy liễu|đổng ngạc|áo cáo|than xỉ|bắt gian|điểm chỉ)$/;
const sach = (w: string) => w.toLowerCase().replace(/[^\p{L}]/gu, '');
const chia = (ws: [string, number][]): [string, number][][] => {
  if (ws.length <= 6) return [ws];
  const giua = ws.length / 2; let best = -1, d = 99;
  for (let k = 2; k <= ws.length - 2; k++) {
    if (KHONG_TACH.test(sach(ws[k - 1][0]) + ' ' + sach(ws[k][0]))) continue;
    if (Math.abs(k - giua) < d) { d = Math.abs(k - giua); best = k; }
  }
  if (best < 0) best = Math.ceil(giua);
  return [...chia(ws.slice(0, best)), ...chia(ws.slice(best))];
};
const TRANG: Trang[] = (() => {
  const out: Trang[] = [];
  for (const x of LOI) {
    const a0 = MOC[x.ten].a; const doan: [string, number][][] = []; let cur: [string, number][] = [];
    const nhan = new Set(x.nhan ?? []);
    x.w.forEach(([w, s], i) => {
      cur.push([w, a0 + s, nhan.has(i)] as any);
      if (/[,.?!…:]$/.test(w) && cur.length >= 3 && i < x.w.length - 2) { doan.push(cur); cur = []; }
    });
    if (cur.length) doan.push(cur);
    const cuaCau: Trang[] = doan.flatMap(chia).map((w) => ({a: 0, b: 0, w, ai: x.ai, nh: w.map((q: any) => !!q[2])}));
    cuaCau.forEach((p, i) => { p.a = p.w[0][1] - 0.08; p.b = i < cuaCau.length - 1 ? cuaCau[i + 1].w[0][1] - 0.08 : MOC[x.ten].b + 0.2; });
    out.push(...cuaCau);
  }
  return out;
})();
const NHAN: Record<string, [string, string, string]> = {   // tên, nền, chữ
  dan: ['🎙️ Người kể', '#FFFFFF', '#141414'], giangphuc: ['Giang Phúc · thái giám xướng', '#2b3450', '#fff'],
};
const nhanCua = (ai: string): [string, string, string] => {
  if (NHAN[ai]) return NHAN[ai];
  const n = NV[ai] || {ten: ai}; const p = DC.PHUC[n.phuc] || {ao: '#444'};
  return [n.ten, p.ao, '#fff'];
};
const Subtitle: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const p = TRANG.find((x) => t >= x.a && t < x.b);
  if (!p) return null;
  let idx = 0; p.w.forEach(([, s], i) => { if (t >= s - 0.04) idx = i; });
  const [ten, nen, mau] = nhanCua(p.ai);
  return (
    <div style={{position: 'absolute', bottom: '22%', left: '5%', width: '81%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12}}>
      <div style={{fontFamily: BVP, fontWeight: 800, fontSize: 34, background: nen, color: mau, padding: '6px 18px 4px', borderRadius: 999, border: '3px solid #141414'}}>{ten}</div>
      <div style={{fontFamily: MONT, fontWeight: 800, fontSize: 60, lineHeight: 1.2, textAlign: 'center', textWrap: 'balance'} as React.CSSProperties}>
        {p.w.map(([w], i) => (
          <span key={i} style={{display: 'inline-block', marginRight: '0.24em', color: i === idx ? MAU.vang : p.nh[i] ? MAU.hong : '#fff', transform: i === idx ? (p.nh[i] ? 'scale(1.16)' : 'scale(1.08)') : undefined,
            WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', textShadow: '0 4px 10px rgba(0,0,0,0.5)'}}>{w}</span>
        ))}
      </div>
    </div>
  );
};

// ---------- Nhãn góc trái trên: tên phim + tập, địa điểm · giờ; lúc hồi tưởng hiện "⏪ TẬP TRƯỚC" ----------
const chip = (bg: string, vien: string) => ({fontFamily: BALOO, fontWeight: 800, fontSize: 38, color: '#fff', background: bg, borderRadius: 999, padding: '10px 26px 4px', border: `3px solid ${vien}`});
const Nhan: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  if (t >= TRUOC.a && t < TRUOC.b) {
    const o = interpolate(t, [TRUOC.a, TRUOC.a + 0.25], [0, 1], clamp);
    return (
      <div style={{position: 'absolute', top: 150, left: 48, opacity: o, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10}}>
        <div style={chip('rgba(60,30,10,0.85)', '#E8C488')}>{TAP > 1 ? <>⏪ TẬP TRƯỚC · <span style={{color: '#FFE2A8'}}>TẬP {TAP - 1}</span></> : <>🗺️ BỐI CẢNH</>}</div>
        <div style={{fontFamily: BVP, fontWeight: 700, fontSize: 30, color: '#FFF3B0', background: 'rgba(20,10,10,0.6)', borderRadius: 999, padding: '6px 20px'}}>📍 {shotLuc(t).noi}</div>
      </div>
    );
  }
  if (t < MO_TRUYEN) return null;
  const o = interpolate(f, [fr(MO_TRUYEN), fr(MO_TRUYEN) + 8], [0, 1], clamp);
  const gt = t >= GIOI_THIEU.a && t < GIOI_THIEU.b;
  const ch = [...CHUONG].reverse().find((c) => t >= c.a);
  return (
    <div style={{position: 'absolute', top: 150, left: 48, opacity: o, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10}}>
      {gt ? <div style={chip('rgba(20,10,10,0.78)', MAU.vang)}>👥 <span style={{color: MAU.vang}}>GIỚI THIỆU NHÂN VẬT</span></div>
        : <div style={chip('rgba(20,10,10,0.78)', MAU.vang)}>TẬP {TAP}{ch ? <> · <span style={{color: MAU.vang}}>CHƯƠNG {ch.so}</span></> : null}</div>}
      <div style={{fontFamily: BVP, fontWeight: 700, fontSize: 30, color: '#FFF3B0', background: 'rgba(20,10,10,0.6)', borderRadius: 999, padding: '6px 20px'}}>📍 {shotLuc(t).noi}</div>
    </div>
  );
};

// ---------- Băng "⏱️ CÙNG LÚC ĐÓ" ở cảnh song hành ----------
const cungLuc = (t: number) => CUNG.find((c) => t >= c.a && t < c.b);
const CungLuc: React.FC = () => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / FPS;
  const c = cungLuc(t); if (!c) return null;
  const k = spring({frame: f - fr(c.a), fps, config: {damping: 10, stiffness: 190, mass: 0.6}});
  const ra = interpolate(t, [c.b - 0.15, c.b], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', top: SAN_TOP + 22, left: 0, width: 1080, display: 'flex', justifyContent: 'center', opacity: ra}}>
      <div style={{fontFamily: BALOO, fontWeight: 800, fontSize: 52, background: MAU.xanh, color: MAU.den, padding: '12px 34px 4px', borderRadius: 22, border: '6px solid #141414',
        boxShadow: '8px 10px 0 #141414', transform: `rotate(-2deg) scale(${k})`}}>{c.chu}</div>
    </div>
  );
};

// ---------- Thẻ chương: mỗi chương mở bằng một thẻ lớn (chiêng), để người xem biết đang ở đâu, giờ nào ----------
const SO = ['', 'MỘT', 'HAI', 'BA', 'BỐN', 'NĂM'];
const TheChuong: React.FC = () => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / FPS;
  const c = CHUONG.find((x) => t >= x.a && t < x.b); if (!c) return null;
  const k = spring({frame: f - fr(c.a), fps, config: {damping: 11, stiffness: 150, mass: 0.8}});
  const k2 = spring({frame: f - fr(c.a + 0.35), fps, config: {damping: 9, stiffness: 170, mass: 0.7}});
  const ra = interpolate(t, [c.b - 0.25, c.b], [1, 0], clamp);
  return (
    <AbsoluteFill style={{background: `rgba(15,5,3,${0.66 * ra})`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 30, opacity: ra}}>
      <div style={{fontFamily: BALOO, fontWeight: 800, fontSize: 96, color: MAU.den, background: MAU.vang, padding: '14px 44px 2px', borderRadius: 26, border: '7px solid #141414',
        boxShadow: '10px 12px 0 #141414', transform: `rotate(-3deg) scale(${k})`}}>CHƯƠNG {SO[c.so]}</div>
      <div style={{fontFamily: BALOO, fontWeight: 800, fontSize: 84, lineHeight: 1.05, textAlign: 'center', color: '#fff', background: MAU.do, padding: '16px 40px 4px', borderRadius: 26,
        border: '7px solid #141414', boxShadow: '10px 12px 0 #141414', maxWidth: 940, transform: `rotate(2deg) scale(${k2})`}}>{c.ten}</div>
      <div style={{fontFamily: BVP, fontWeight: 800, fontSize: 40, color: '#FFF3B0', background: 'rgba(20,8,5,0.8)', padding: '10px 28px', borderRadius: 999, opacity: k2}}>🕰️ {c.phu}</div>
    </AbsoluteFill>
  );
};

// ---------- Tên tập ----------
const TenPhim: React.FC = () => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / FPS;
  if (t < TUA_DE.a || t >= TUA_DE.b) return null;
  const k = spring({frame: f - fr(TUA_DE.a), fps, config: {damping: 11, stiffness: 140, mass: 0.8}});
  const k2 = spring({frame: f - fr(TUA_DE.a + 0.55), fps, config: {damping: 9, stiffness: 170, mass: 0.7}});
  const ra = interpolate(t, [TUA_DE.b - 0.2, TUA_DE.b], [1, 0], clamp);
  const the = (chu: string, bg: string, mau: string, xoay: number) => (
    <div style={{fontFamily: BALOO, fontWeight: 800, fontSize: 54, background: bg, color: mau, padding: '10px 30px 2px', borderRadius: 22, border: '6px solid #141414', boxShadow: '8px 10px 0 #141414', transform: `rotate(${xoay}deg)`}}>{chu}</div>
  );
  return (
    <AbsoluteFill style={{background: `rgba(15,5,3,${0.72 * ra})`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 18}}>
      <div style={{fontSize: 90, transform: `scale(${k})`, opacity: ra}}>🐦‍🔥</div>
      <div style={{fontFamily: BALOO, fontWeight: 800, fontSize: 132, lineHeight: 1.0, color: MAU.vang, textAlign: 'center', transform: `scale(${0.6 + 0.4 * k})`, opacity: ra,
        WebkitTextStroke: '10px #2a0d06', paintOrder: 'stroke fill', textShadow: '0 0 40px rgba(255,190,60,.55), 0 10px 0 #2a0d06'}}>PHƯỢNG<br />KHUYẾT KÝ</div>
      <div style={{display: 'flex', gap: 22, opacity: interpolate(t, [TUA_DE.a + 0.3, TUA_DE.a + 0.5], [0, 1], clamp) * ra}}>
        {the('90 TẬP', MAU.hong, '#fff', -3)}{the(`TẬP ${TAP}`, MAU.vang, MAU.den, 3)}
      </div>
      <div style={{marginTop: 26, fontFamily: BALOO, fontWeight: 800, fontSize: 104, color: '#fff', background: MAU.do, padding: '18px 46px 6px', borderRadius: 28, border: '7px solid #141414',
        boxShadow: '10px 12px 0 #141414', transform: `rotate(-2deg) scale(${k2})`, opacity: ra}}>{TEN_TAP} ❄️</div>
    </AbsoluteFill>
  );
};

// ---------- Thẻ tên nhân vật (lần đầu xuất hiện) ----------
const TheTen: React.FC<{x: The}> = ({x}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / FPS;
  const k = spring({frame: f - fr(x.a), fps, config: {damping: 12, stiffness: 170, mass: 0.7}});
  const ra = interpolate(t, [x.b - 0.15, x.b], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', top: x.top, left: 54, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10, opacity: ra,
      transform: `translateX(${(1 - k) * -420}px)`}}>
      <div style={{fontFamily: BALOO, fontWeight: 800, fontSize: x.chinh ? 76 : 66, lineHeight: 1.0, color: x.chinh ? '#141414' : MAU.vang, background: x.chinh ? MAU.vang : 'rgba(20,8,5,0.84)',
        padding: '14px 28px 4px', borderRadius: 22, border: `6px solid ${x.chinh ? '#141414' : MAU.vang}`, boxShadow: '8px 10px 0 #141414', transform: 'rotate(-2deg)'}}>{x.ten}</div>
      <div style={{fontFamily: BVP, fontWeight: 800, fontSize: 34, color: '#fff', background: 'rgba(20,8,5,0.74)', padding: '7px 20px', borderRadius: 999, marginLeft: 12}}>{x.phu}</div>
    </div>
  );
};

// ---------- Thẻ kết ----------
const TheKet: React.FC = () => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / FPS;
  if (t < KET) return null;
  const k = spring({frame: f - fr(KET), fps, config: {damping: 10, stiffness: 150, mass: 0.8}});
  const k2 = spring({frame: f - fr(KET + 0.7), fps, config: {damping: 9, stiffness: 170, mass: 0.7}});
  return (
    <AbsoluteFill style={{background: `rgba(15,5,3,${0.6 * Math.min(1, (t - KET) * 3)})`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 40}}>
      <div style={{fontFamily: BALOO, fontWeight: 800, fontSize: 84, color: MAU.den, background: MAU.vang, padding: '20px 50px 6px', borderRadius: 30, border: '8px solid #141414',
        boxShadow: '12px 14px 0 #141414', transform: `rotate(-3deg) scale(${k})`}}>TẬP {TAP + 1} · LƯU TẦN SẼ ĐỨNG LÊN? 🔥</div>
      <div style={{fontFamily: BALOO, fontWeight: 800, fontSize: 64, lineHeight: 1.12, textAlign: 'center', color: '#fff', background: MAU.hong, padding: '18px 40px 8px', borderRadius: 26,
        border: '6px solid #141414', boxShadow: '8px 10px 0 #141414', transform: `rotate(2deg) scale(${k2})`}}>NÀNG SẼ TRẢ MỐI NHỤC NÀY? 👀<br />COMMENT DỰ ĐOÁN 👇</div>
    </AbsoluteFill>
  );
};

// ---------- Âm thanh ----------
const Sfx: React.FC<{t: number; f: string; v: number}> = ({t, f, v}) => (
  <Sequence from={Math.max(0, fr(t))} durationInFrames={fr(3.5)} layout="none"><Audio src={staticFile(`s/${f}.wav`)} volume={v} /></Sequence>
);
// nhạc nhường lời: vào câu hạ dần 0,25 s, hết câu nhả lại 0,35 s (không giật theo từng chữ)
const nhuong = (t: number) => DANG_NOI.reduce((k, [a, b]) => Math.max(k, interpolate(t, [a - 0.25, a, b, b + 0.35], [0, 1, 1, 0], clamp)), 0);
const amNhac = (f: number) => {
  const t = f / FPS, k = nhuong(t);
  const lang = LAC.reduce((m, a) => m * interpolate(t, [a - 0.05, a, a + 0.8, a + 1.3], [1, 0.12, 0.12, 1], clamp), 1);   // lặng một nhịp sau tát / vỡ đồ
  if (t < HOOK_END) return interpolate(t, [0, 0.1], [0, 1], clamp) * (0.6 - 0.32 * k) * lang;      // hook: to (0,6), dưới lời 0,28
  if (t < TRUOC.b) return (0.42 - 0.26 * k) * lang;                                                 // tập trước: 0,42, dưới lời 0,16
  if (t < MO_TRUYEN) return 0.55 - 0.3 * k;                                                         // tên tập
  const cuoi = interpolate(t, [TONG_GIAY - 1.5, TONG_GIAY], [1, 0], clamp);
  return (0.36 - 0.23 * k) * lang * cuoi;                                                           // thân bài: 0,36, dưới lời 0,13
};

export const Tap3: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const svg = veSanKhau(t);
  const chop = CHOP.reduce((m, a) => Math.max(m, interpolate(t, [a - 0.02, a + 0.04, a + 0.22], [0, 0.8, 0], clamp)), 0);
  const chuyen = shotLuc(t);
  const vao = interpolate(t, [chuyen.a, chuyen.a + 0.12], [0.6, 0], clamp);   // nháy tối nhẹ ở điểm cắt
  const hoiTuong = chuyen.khuc === 'truoc';
  const loc = hoiTuong ? 'sepia(0.9) contrast(1.08) brightness(0.9) saturate(0.85)' : undefined;
  return (
    <AbsoluteFill style={{backgroundColor: '#0c0606'}}>
      {/* nền: chính sân khấu phóng to, mờ, tối */}
      <AbsoluteFill style={{filter: `blur(26px) brightness(0.42) saturate(1.1)${hoiTuong ? ' sepia(0.7)' : ''}`, transform: 'scale(1.15)'}}>
        <div style={{width: '100%', height: '100%'}} dangerouslySetInnerHTML={{__html: svg}} />
      </AbsoluteFill>
      {/* sân khấu */}
      <div style={{position: 'absolute', top: SAN_TOP, left: 0, width: 1080, height: SAN_H, overflow: 'hidden', boxShadow: '0 0 60px rgba(0,0,0,0.6)'}}>
        <div style={{width: '100%', height: '100%', filter: loc}} dangerouslySetInnerHTML={{__html: svg}} />
        {hoiTuong && <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(40,20,5,0.55) 100%)'}} />}
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 420, background: 'linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.55))'}} />
        <AbsoluteFill style={{background: '#000', opacity: vao}} />
      </div>
      <div style={{position: 'absolute', top: SAN_TOP - 4, left: 0, width: 1080, height: 4, background: '#d4a24c'}} />
      <div style={{position: 'absolute', top: SAN_TOP + SAN_H, left: 0, width: 1080, height: 4, background: '#d4a24c'}} />

      <Nhan />
      <CungLuc />
      {THE.map((x, i) => (t >= x.a && t < x.b ? <TheTen key={i} x={x} /> : null))}
      {STICKERS.map((s, i) => (t >= s.a && t < s.b ? <StickerView key={i} s={s} /> : null))}
      <Subtitle />
      <TenPhim />
      <TheChuong />
      <TheKet />
      <AbsoluteFill style={{background: '#fff', opacity: chop, pointerEvents: 'none'}} />

      {LOI.map((x) => (
        <Sequence key={x.ten} from={fr(T(x.ten))} durationInFrames={fr(x.dai + 0.3)} layout="none"><Audio src={staticFile(`a/${x.ten}.wav`)} volume={1} /></Sequence>
      ))}
      <Audio src={staticFile('s/nhac.wav')} volume={amNhac} />
      {SFX.map((s, i) => <Sfx key={i} {...s} />)}
      {/* tiếng nền theo bối cảnh (gió tuyết, lửa than): vào/ra mềm 0,4 s, nhỏ dưới lời */}
      {SHOTS.filter((s) => s.amb).map((s) => (
        <Sequence key={'amb' + s.id} from={fr(s.a)} durationInFrames={Math.max(1, fr(s.b - s.a))} layout="none">
          <Audio src={staticFile(`s/${s.amb}.wav`)} loop volume={(f) => { const d = (s.b - s.a); const x = f / FPS;
            return interpolate(x, [0, 0.4, d - 0.4, d], [0, 1, 1, 0], clamp) * (0.55 - 0.25 * nhuong(s.a + x)); }} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
