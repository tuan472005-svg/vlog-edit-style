// Phượng Khuyết Ký · Tập 1 — video dọc 1080×1920: sân khấu 2D của game + sticker màu + subtitle karaoke + giọng đọc + SFX
import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadBaloo} from '@remotion/google-fonts/Baloo2';
import {loadFont as loadMont} from '@remotion/google-fonts/Montserrat';
import {loadFont as loadBVP} from '@remotion/google-fonts/BeVietnamPro';
import {FPS, LOI, MOC, T, E, TONG_GIAY, DANG_NOI, fr} from './thoigian';
import {STICKERS, SFX, SLAP_T, MAU, Sticker} from './daodien';
import {veSanKhau, shotLuc} from './SanKhau';

const {fontFamily: BALOO} = loadBaloo('normal', {weights: ['700', '800'], subsets: ['latin', 'vietnamese']});
const {fontFamily: MONT} = loadMont('normal', {weights: ['800', '900'], subsets: ['latin', 'vietnamese']});
const {fontFamily: BVP} = loadBVP('normal', {weights: ['700', '800'], subsets: ['latin', 'vietnamese']});
const DC = (window as any).DC, TG = (window as any).TG;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const SAN_TOP = 300, SAN_H = 1242;   // sân khấu 400×460 phóng 2,7 lần, nằm giữa khung dọc

// ---------- Sticker ----------
const StickerView: React.FC<{s: Sticker}> = ({s}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = spring({frame: f - fr(s.a), fps, config: {damping: 9, stiffness: 180, mass: 0.7}});
  const ra = interpolate(f, [fr(s.b) - 5, fr(s.b)], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', top: `${s.top}%`, left: '5%', width: '81%', display: 'flex', justifyContent: s.canh ?? 'center'}}>
      <div style={{display: 'inline-block', background: s.nen, color: s.mau ?? MAU.den, fontFamily: BALOO, fontWeight: 800, fontSize: s.co ?? 64, lineHeight: 1.08,
        padding: '14px 30px 6px', borderRadius: 26, border: `6px solid ${MAU.den}`, boxShadow: `8px 10px 0 ${MAU.den}`, textAlign: 'center', maxWidth: '100%', whiteSpace: 'pre-line',
        transform: `rotate(${s.xoay ?? -3}deg) scale(${k * ra})`, transformOrigin: '50% 50%'}}>
        {s.chu}
        {s.nho && <div style={{fontSize: (s.co ?? 64) * 0.55, fontWeight: 700, marginTop: 2}}>{s.nho}</div>}
      </div>
    </div>
  );
};

// ---------- Subtitle karaoke: chia trang theo dấu câu, đoạn dài chia đôi ở chỗ không tách cụm tên; chữ đang nói vàng + phóng 1.08 ----------
type Trang = {a: number; b: number; w: [string, number][]; ai: string};
const KHONG_TACH = /^(quý phi|hoàng hậu|hoàng thượng|công công|nương nương|thẩm lệ|dực khôn|khôn ninh|thường tại|bổn cung|tần thiếp|nô tài|lan phi|dao tần|tỷ tỷ|nội vụ|vụ phủ|lục cung|cung sự|dưỡng tâm|tâm điện|khẩu dụ|tiện tỳ|ngoại lai|giá đáo|thỉnh an|tay áo|a trúc|triệu quý|vương quý|phùng công)$/;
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
    x.w.forEach(([w, s], i) => {
      cur.push([w, a0 + s]);
      if (/[,.?!…:]$/.test(w) && cur.length >= 3 && i < x.w.length - 2) { doan.push(cur); cur = []; }
    });
    if (cur.length) doan.push(cur);
    const cuaCau: Trang[] = doan.flatMap(chia).map((w) => ({a: 0, b: 0, w, ai: x.ai}));
    cuaCau.forEach((p, i) => { p.a = p.w[0][1] - 0.08; p.b = i < cuaCau.length - 1 ? cuaCau[i + 1].w[0][1] - 0.08 : MOC[x.ten].b + 0.2; });
    out.push(...cuaCau);
  }
  return out;
})();
const NHAN: Record<string, [string, string, string]> = {   // tên, nền, chữ
  dan: ['🎙️ Tôi kể', '#FFFFFF', '#141414'], giangphuc: ['Thái giám xướng', '#2b3450', '#fff'],
};
const nhanCua = (ai: string): [string, string, string] => {
  if (NHAN[ai]) return NHAN[ai];
  const n = TG.nv[ai] || {ten: ai}; const p = DC.PHUC[n.phuc] || {ao: '#444'};
  return [ai === 'vqp' ? 'Tôi · Vương Quý phi' : n.ten, p.ao, '#fff'];
};
const Subtitle: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const p = TRANG.find((x) => t >= x.a && t < x.b);
  if (!p) return null;
  let idx = 0; p.w.forEach(([, s], i) => { if (t >= s - 0.04) idx = i; });
  const [ten, nen, mau] = nhanCua(p.ai);
  const dan = p.ai === 'dan';
  return (
    <div style={{position: 'absolute', bottom: '22%', left: '5%', width: '81%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12}}>
      <div style={{fontFamily: BVP, fontWeight: 800, fontSize: 34, background: nen, color: mau, padding: '6px 18px 4px', borderRadius: 999, border: '3px solid #141414'}}>{ten}</div>
      <div style={{fontFamily: MONT, fontWeight: 800, fontSize: 60, lineHeight: 1.2, textAlign: 'center', textWrap: 'balance'} as React.CSSProperties}>
        {p.w.map(([w], i) => (
          <span key={i} style={{display: 'inline-block', marginRight: '0.24em', color: i === idx ? MAU.vang : '#fff', transform: i === idx ? 'scale(1.08)' : undefined,
            WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', textShadow: '0 4px 10px rgba(0,0,0,0.5)'}}>{w}</span>
        ))}
      </div>
    </div>
  );
};

// ---------- Nhãn góc trái trên ----------
const Nhan: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const hook = T('S2_0', -0.25);
  if (t < hook) return null;
  const o = interpolate(f, [fr(hook), fr(hook) + 8], [0, 1], clamp);
  const noi = shotLuc(t).noi;
  return (
    <div style={{position: 'absolute', top: 150, left: 48, opacity: o, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10}}>
      <div style={{fontFamily: BALOO, fontWeight: 800, fontSize: 38, color: '#fff', background: 'rgba(20,10,10,0.78)', borderRadius: 999, padding: '10px 26px 4px', border: `3px solid ${MAU.vang}`}}>
        PHƯỢNG KHUYẾT KÝ · <span style={{color: MAU.vang}}>TẬP 1</span>
      </div>
      <div style={{fontFamily: BVP, fontWeight: 700, fontSize: 30, color: '#FFF3B0', background: 'rgba(20,10,10,0.6)', borderRadius: 999, padding: '6px 20px'}}>📍 {noi}</div>
    </div>
  );
};

// ---------- Âm thanh ----------
const Sfx: React.FC<{t: number; f: string; v: number}> = ({t, f, v}) => (
  <Sequence from={Math.max(0, fr(t))} durationInFrames={fr(3.5)} layout="none"><Audio src={staticFile(`s/${f}.wav`)} volume={v} /></Sequence>
);
const HOOK_END = T('S2_0', -0.25);
const dangNoi = (t: number) => DANG_NOI.some(([a, b]) => t >= a - 0.1 && t < b + 0.15);
// nhạc nhường lời: vào câu hạ dần 0,25 s, hết câu nhả lại 0,35 s (không giật theo từng chữ)
const nhuong = (t: number) => DANG_NOI.reduce((k, [a, b]) => Math.max(k, interpolate(t, [a - 0.25, a, b, b + 0.35], [0, 1, 1, 0], clamp)), 0);
const amNhac = (f: number) => {
  const t = f / FPS, k = nhuong(t);
  if (t < HOOK_END) return interpolate(t, [0, 0.1], [0, 1], clamp) * (0.6 - 0.32 * k);          // hook: to (0,6), dưới lời 0,28
  const tat = interpolate(t, [SLAP_T - 0.05, SLAP_T, SLAP_T + 0.9, SLAP_T + 1.4], [1, 0, 0, 1], clamp);   // lặng một nhịp sau cú tát
  const cuoi = interpolate(t, [TONG_GIAY - 1.5, TONG_GIAY], [1, 0], clamp);
  return (0.36 - 0.23 * k) * tat * cuoi;                                                         // thân bài: 0,36, dưới lời 0,13
};

export const Tap1: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const svg = veSanKhau(t);
  const chop = interpolate(t, [SLAP_T - 0.02, SLAP_T + 0.04, SLAP_T + 0.22], [0, 0.85, 0], clamp) + interpolate(t, [0.53, 0.58, 0.75], [0, 0.7, 0], clamp);
  const chuyen = shotLuc(t);
  const vao = interpolate(t, [chuyen.a, chuyen.a + 0.12], [0.6, 0], clamp);   // nháy tối nhẹ ở điểm cắt
  return (
    <AbsoluteFill style={{backgroundColor: '#0c0606'}}>
      {/* nền: chính sân khấu phóng to, mờ, tối */}
      <AbsoluteFill style={{filter: 'blur(26px) brightness(0.42) saturate(1.1)', transform: 'scale(1.15)'}}>
        <div style={{width: '100%', height: '100%'}} dangerouslySetInnerHTML={{__html: svg}} />
      </AbsoluteFill>
      {/* sân khấu */}
      <div style={{position: 'absolute', top: SAN_TOP, left: 0, width: 1080, height: SAN_H, overflow: 'hidden', boxShadow: '0 0 60px rgba(0,0,0,0.6)'}}>
        <div style={{width: '100%', height: '100%'}} dangerouslySetInnerHTML={{__html: svg}} />
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 420, background: 'linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.55))'}} />
        <AbsoluteFill style={{background: '#000', opacity: vao}} />
      </div>
      <div style={{position: 'absolute', top: SAN_TOP - 4, left: 0, width: 1080, height: 4, background: '#d4a24c'}} />
      <div style={{position: 'absolute', top: SAN_TOP + SAN_H, left: 0, width: 1080, height: 4, background: '#d4a24c'}} />

      <Nhan />
      {STICKERS.map((s, i) => (t >= s.a && t < s.b ? <StickerView key={i} s={s} /> : null))}
      <Subtitle />
      <AbsoluteFill style={{background: '#fff', opacity: chop, pointerEvents: 'none'}} />

      {LOI.map((x) => (
        <Sequence key={x.ten} from={fr(T(x.ten))} durationInFrames={fr(x.dai + 0.3)} layout="none"><Audio src={staticFile(`a/${x.ten}.wav`)} volume={1} /></Sequence>
      ))}
      <Audio src={staticFile('s/nhac.wav')} volume={amNhac} />
      {SFX.map((s, i) => <Sfx key={i} {...s} />)}
    </AbsoluteFill>
  );
};
