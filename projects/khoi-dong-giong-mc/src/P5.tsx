// "3 phút khởi động giọng trước khi dẫn" — khung ngang 1920×1080, sticker màu + karaoke, hình nâng nét AI (nguồn 2560×1440)
import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import data from './p5-edl.json';
import {loadFont as loadBaloo} from '@remotion/google-fonts/Baloo2';
import {loadFont as loadMont} from '@remotion/google-fonts/Montserrat';

const {fontFamily: BALOO} = loadBaloo('normal', {weights: ['700', '800'], subsets: ['latin', 'vietnamese']});
const {fontFamily: MONT} = loadMont('normal', {weights: ['800', '900'], subsets: ['latin', 'vietnamese']});

const C = {yellow: '#FFD21F', pink: '#FF4F9A', cyan: '#22C7F0', purple: '#8B5CF6', green: '#3BE07A', red: '#FF2E4D', ink: '#141414', white: '#FFFFFF'};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const K = data.key;
const SC = data.scenes as Record<string, number[]>;
type Piece = (typeof data.edl)[number];

const Shot: React.FC<{p: Piece}> = ({p}) => (
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#000'}}>
    <OffthreadVideo src={staticFile(`p5/v/p${String(p.i).padStart(2, '0')}.mp4`)} muted
      style={{width: '100%', height: '100%', transform: `scale(${p.zoom})`, transformOrigin: '50% 38%'}} />
  </AbsoluteFill>
);

const useBounce = (start: number) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - start, fps, config: {damping: 9, stiffness: 180, mass: 0.7}});
  return {visible: f >= start, s};
};

const Sticker: React.FC<{start: number; bg: string; color?: string; size?: number; rotate?: number; children: React.ReactNode}> = ({start, bg, color = C.ink, size = 72, rotate = -3, children}) => {
  const {visible, s} = useBounce(start);
  if (!visible) return null;
  return (
    <div style={{display: 'inline-block', background: bg, color, fontFamily: BALOO, fontWeight: 800, fontSize: size, lineHeight: 1.05,
      padding: '14px 34px 8px', borderRadius: 26, border: `6px solid ${C.ink}`, boxShadow: `8px 10px 0 ${C.ink}`,
      transform: `rotate(${rotate}deg) scale(${s})`, textAlign: 'center', maxWidth: '100%'}}>
      {children}
    </div>
  );
};

const Side: React.FC<{side: 'left' | 'right'; top?: string; children: React.ReactNode}> = ({side, top = '26%', children}) => (
  <div style={{position: 'absolute', top, width: '33%', left: side === 'left' ? '3%' : '64%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30}}>
    {children}
  </div>
);

// Hiện trong khoảng [from, to) theo frame tuyệt đối
const Show: React.FC<{from: number; to: number; children: React.ReactNode}> = ({from, to, children}) => {
  const f = useCurrentFrame();
  return f >= from && f < to ? <>{children}</> : null;
};

// Karaoke subtitle: từ đang nói chuyển vàng + phóng nhẹ
const Subtitle: React.FC = () => {
  const f = useCurrentFrame();
  const s = data.subs.find((x) => f >= x.start && f < x.end);
  if (!s) return null;
  let idx = 0;
  s.words.forEach(([, t], i) => {
    if (f >= (t as number)) idx = i;
  });
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <div style={{position: 'absolute', bottom: '6%', width: '74%', textAlign: 'center', fontFamily: MONT, fontWeight: 800, fontSize: 58, lineHeight: 1.25}}>
        {s.words.map(([w], i) => (
          <span key={i} style={{display: 'inline-block', marginRight: '0.28em', color: i === idx ? C.yellow : C.white,
            transform: i === idx ? 'scale(1.08)' : undefined, WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', textShadow: '0 4px 10px rgba(0,0,0,0.5)'}}>{w}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// Nhãn chủ đề góc trái trên + bài đang tập
const Badge: React.FC = () => {
  const f = useCurrentFrame();
  const hookEnd = SC.S1[1];
  const o = interpolate(f, [hookEnd, hookEnd + 8], [0, 1], clamp);
  const lesson = f >= SC.S3[0] && f < SC.S4[1] ? 1 : f >= SC.S5[0] && f < SC.S6[1] ? 2 : f >= SC.S7[0] && f < SC.S8[1] ? 3 : 0;
  return (
    <div style={{position: 'absolute', top: 40, left: 44, opacity: o, fontFamily: BALOO, fontWeight: 800, fontSize: 40, color: C.white,
      background: 'rgba(20,20,20,0.72)', borderRadius: 999, padding: '10px 28px 4px', border: `3px solid ${C.yellow}`}}>
      🎤 Khởi động giọng MC{lesson ? <span style={{color: C.yellow}}> · Bài {lesson}/3</span> : null}
    </div>
  );
};

// Nhãn tua nhanh góc phải trên
const FastTag: React.FC = () => {
  const f = useCurrentFrame();
  const r = data.fast.find(([a, b]) => f >= a && f < b);
  const s8 = f >= SC.S8[0] && f < SC.S8[1];
  if (!r && !s8) return null;
  return (
    <div style={{position: 'absolute', top: 40, right: 44, background: C.ink, color: C.yellow, fontFamily: MONT, fontWeight: 900, fontSize: 40,
      padding: '12px 24px', borderRadius: 16, border: `3px solid ${C.yellow}`}}>
      {r ? `⏩ x${r[2]}` : '⏩ rút gọn từ 50 giây'}
    </div>
  );
};

const Card: React.FC<{start: number; bg: string; children: React.ReactNode; top?: string; width?: string}> = ({start, bg, children, top = '24%', width = '28%'}) => {
  const {visible, s} = useBounce(start);
  if (!visible) return null;
  return (
    <div style={{position: 'absolute', top, left: '4%', width, background: bg, color: C.ink, border: `6px solid ${C.ink}`, borderRadius: 30,
      boxShadow: `8px 10px 0 ${C.ink}`, padding: '24px 32px', fontFamily: BALOO, transform: `scale(${s}) rotate(-2deg)`}}>
      {children}
    </div>
  );
};

const Meter: React.FC<{v: number; l: string; r: string}> = ({v, l, r}) => (
  <>
    <div style={{marginTop: 18, height: 40, borderRadius: 20, background: 'rgba(0,0,0,0.25)', border: `4px solid ${C.ink}`, overflow: 'hidden'}}>
      <div style={{height: '100%', width: `${Math.round(Math.min(1, v) * 100)}%`, background: `linear-gradient(90deg, ${C.green}, ${C.yellow} 60%, #FF5A3C)`}} />
    </div>
    <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 32, fontWeight: 700}}><span>{l}</span><span>{r}</span></div>
  </>
);

// S4 — đồng hồ thời gian thật của hơi thở
const Timer: React.FC = () => {
  const f = useCurrentFrame();
  const k = Math.min(data.timer.length - 1, Math.max(0, f - SC.S4[0]));
  const t = data.timer[k];
  const done = t >= 19.5;
  return (
    <Card start={SC.S4[0]} bg={C.cyan}>
      <div style={{fontSize: 88, fontWeight: 800, lineHeight: 1, fontVariantNumeric: 'tabular-nums'}}>⏱️ 0:{String(done ? 20 : Math.floor(t)).padStart(2, '0')}</div>
      <Meter v={t / 20} l="0 s" r="20 s" />
      {done && <div style={{marginTop: 8, fontSize: 46, fontWeight: 800}}>20 giây! 🔥</div>}
    </Card>
  );
};

// S6 — số đếm nảy theo lời
const Counter: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  let n = 0;
  data.counter.forEach((t, i) => {
    if (f >= t) n = i + 1;
  });
  const at = n ? data.counter[n - 1] : SC.S6[0];
  const pop = spring({frame: f - at, fps, config: {damping: 10, stiffness: 260, mass: 0.5}});
  return (
    <Card start={SC.S6[0]} bg={C.yellow}>
      <div style={{textAlign: 'center', fontFamily: MONT, fontWeight: 900, fontSize: 170, lineHeight: 1, transform: `scale(${0.8 + 0.2 * pop})`}}>{n || '–'}</div>
      <Meter v={n / 30} l="1" r="30" />
    </Card>
  );
};

// S9 — checklist 3 bài
const Checklist: React.FC = () => {
  const f = useCurrentFrame();
  const items = ['Tập thở', 'Đếm 1 → 30', 'Ngậm đũa'];
  return (
    <Card start={SC.S9[0]} bg={C.white} width="30%">
      <div style={{fontSize: 46, fontWeight: 800, marginBottom: 8}}>Đã tập xong 🎉</div>
      {items.map((x, i) => {
        const on = f >= K.s9[i];
        const s = spring({frame: f - K.s9[i], fps: 30, config: {damping: 9, stiffness: 200}});
        return (
          <div key={x} style={{fontSize: 58, fontWeight: 800, lineHeight: 1.35, display: 'flex', alignItems: 'center', gap: 16}}>
            <span style={{display: 'inline-block', width: 64, transform: on ? `scale(${s})` : undefined}}>{on ? '✅' : '⬜'}</span>{x}
          </div>
        );
      })}
    </Card>
  );
};

const Sfx: React.FC<{at: number; src: string; volume: number}> = ({at, src, volume}) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={60} layout="none">
    <Audio src={staticFile(`p5/${src}.wav`)} volume={volume} />
  </Sequence>
);

export const P5: React.FC = () => {
  const total = data.total;
  const hookEnd = SC.S1[1];
  // Nhạc: to ở hook, nhỏ dưới giọng 16–18 dB; đoạn tập thở nhỉnh hơn một chút; tắt dần ở cuối
  const musicVol = (f: number) => interpolate(
    f,
    [0, 3, hookEnd - 6, hookEnd + 6, SC.S4[0] - 6, SC.S4[0] + 6, SC.S4[1] - 6, SC.S4[1] + 6, total - 30, total],
    [0, 0.55, 0.55, 0.14, 0.14, 0.22, 0.22, 0.14, 0.14, 0],
    clamp,
  );
  // swoosh ở mỗi cú đổi zoom trong cùng một cảnh
  const zoomCuts = data.edl.filter((p, i) => i > 0 && data.edl[i - 1].scene === p.scene && data.edl[i - 1].zoom !== p.zoom).map((p) => p.from_);
  const s11b = data.edl.filter((p) => p.scene === 'S11')[1].from_;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {data.edl.map((p) => (
        <Sequence key={p.i} from={p.from_} durationInFrames={p.dur}><Shot p={p} /></Sequence>
      ))}

      <Badge />
      <FastTag />

      {/* S1 hook: 3 PHÚT ➜ 3 TIẾNG */}
      <Show from={0} to={K.s2a - 2}>
        <Side side="left" top="30%"><Sticker start={0} bg={C.cyan} size={96} rotate={-5}>3 PHÚT ⏱️<br /><span style={{fontSize: 64}}>khởi động</span></Sticker></Side>
        <Side side="right" top="30%"><Sticker start={K.hookR} bg={C.pink} color={C.white} size={96} rotate={4}>3 TIẾNG 🎤<br /><span style={{fontSize: 64}}>không khản</span></Sticker></Side>
        <HookArrow start={K.hookBadge} />
      </Show>
      {/* S2 giới thiệu */}
      <Show from={K.s2a} to={SC.S2[1]}>
        <Side side="left" top="30%"><Sticker start={K.s2a} bg={C.white} size={70} rotate={-3}>Mình là Anh Quân 👋</Sticker></Side>
        <Side side="right" top="28%"><Sticker start={K.s2b} bg={C.yellow} size={74} rotate={3}>MC năng lượng<br />nhất VN ⚡</Sticker></Side>
      </Show>
      {/* Tiêu đề 3 bài */}
      <Show from={SC.S3[0]} to={SC.S3[1]}><Side side="left" top="28%"><Sticker start={K.s3} bg={C.cyan} size={96} rotate={-4}>BÀI 1<br />TẬP THỞ 🌬️</Sticker></Side></Show>
      <Show from={SC.S4[0]} to={SC.S4[1]}>
        <Timer />
        <Side side="right" top="28%"><Sticker start={SC.S4[0] + 8} bg={C.white} size={58} rotate={3}>Hít sâu bằng bụng<br />→ xì ra thật đều 🐍</Sticker></Side>
      </Show>
      <Show from={SC.S5[0]} to={SC.S5[1]}><Side side="left" top="28%"><Sticker start={K.s5} bg={C.yellow} size={96} rotate={-4}>BÀI 2 🔢<br />ĐẾM 1 → 30</Sticker></Side></Show>
      <Show from={SC.S6[0]} to={SC.S6[1]}><Counter /></Show>
      <Show from={SC.S7[0]} to={SC.S7[1]}><Side side="left" top="28%"><Sticker start={K.s7} bg={C.pink} color={C.white} size={96} rotate={-4}>BÀI 3<br />NGẬM ĐŨA 🥢</Sticker></Side></Show>
      <Show from={SC.S8[0]} to={SC.S8[1]}>
        <Side side="right" top="20%">
          <Sticker start={K.s8[0]} bg={C.white} size={62} rotate={3}>Kẹp đũa<br />ngang răng 🥢</Sticker>
          <Sticker start={K.s8[1]} bg={C.yellow} size={62} rotate={-2}>Đọc chậm,<br />rõ từng chữ 🗣️</Sticker>
          <Sticker start={K.s8[2]} bg={C.purple} color={C.white} size={58} rotate={3}>⏱️ khoảng 60 giây</Sticker>
        </Side>
      </Show>
      <Show from={SC.S9[0]} to={SC.S9[1]}><Checklist /></Show>
      <Show from={SC.S10[0]} to={SC.S10[1]}>
        <Side side="right" top="26%"><Sticker start={K.hot} bg={C.yellow} size={76} rotate={3}>💡 Mẹo: dùng<br />nước NÓNG ☕</Sticker></Side>
        <Side side="left" top="26%"><Sticker start={K.cold} bg={C.cyan} size={76} rotate={-3}>Nước lạnh ❌</Sticker></Side>
      </Show>
      <Show from={K.forgot} to={s11b}><Side side="right" top="28%"><Sticker start={K.forgot} bg={C.white} size={84} rotate={4}>Quên chữ 😂</Sticker></Side></Show>
      <Show from={K.cta} to={total}><Side side="right" top="28%"><Sticker start={K.cta} bg={C.yellow} size={64} rotate={-2}>Lưu lại 📌<br />tập trước khi dẫn</Sticker></Side></Show>

      <Subtitle />

      {/* Âm thanh */}
      <Audio src={staticFile('p5/voice.wav')} />
      <Audio src={staticFile('p5/music.wav')} volume={musicVol} />
      <Sfx at={0} src="sfx_impact" volume={0.85} />
      <Sfx at={0} src="sfx_pop" volume={0.8} />
      <Sfx at={K.hookBadge} src="sfx_pop" volume={0.7} />
      <Sfx at={K.hookR} src="sfx_pop" volume={0.85} />
      <Sfx at={SC.S2[1] - 12} src="sfx_whoosh" volume={0.4} />
      {[K.s2a, K.s2b, K.s3, SC.S4[0], SC.S4[0] + 8, K.s5, SC.S6[0], K.s7, ...K.s8, SC.S9[0], K.hot, K.cold].map((a, i) => (
        <Sfx key={`p${i}`} at={a} src="sfx_pop" volume={0.4} />
      ))}
      {zoomCuts.map((a, i) => <Sfx key={`z${i}`} at={a - 3} src="sfx_swoosh" volume={0.3} />)}
      {data.fast.map(([a], i) => <Sfx key={`f${i}`} at={a - 2} src="sfx_swoosh" volume={0.3} />)}
      <Sfx at={data.counter[29]} src="sfx_ding" volume={0.35} />
      {K.s9.map((a, i) => <Sfx key={`d${i}`} at={a} src="sfx_ding" volume={0.35} />)}
      <Sfx at={K.forgot} src="sfx_boing" volume={0.45} />
      <Sfx at={K.cta} src="sfx_sparkle" volume={0.4} />
    </AbsoluteFill>
  );
};

// Huy hiệu tròn vàng ➜ giữa hai sticker hook
const HookArrow: React.FC<{start: number}> = ({start}) => {
  const {visible, s} = useBounce(start);
  if (!visible) return null;
  return (
    <div style={{position: 'absolute', left: '50%', top: '58%', width: 170, height: 170, marginLeft: -85, borderRadius: '50%', background: C.yellow,
      border: `8px solid ${C.ink}`, boxShadow: `8px 10px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: MONT, fontWeight: 900, fontSize: 92, color: C.ink, transform: `scale(${s}) rotate(-8deg)`}}>➜</div>
  );
};
