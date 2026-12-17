// "Giọng cổ vs giọng bụng" — bản khung ngang 1920×1080, chữ màu sắc, karaoke subtitle
import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import data from './p3-edl.json';
import {loadFont as loadBaloo} from '@remotion/google-fonts/Baloo2';
import {loadFont as loadMont} from '@remotion/google-fonts/Montserrat';

const {fontFamily: BALOO} = loadBaloo('normal', {weights: ['700', '800'], subsets: ['latin', 'vietnamese']});
const {fontFamily: MONT} = loadMont('normal', {weights: ['800', '900'], subsets: ['latin', 'vietnamese']});

const C = {yellow: '#FFD21F', pink: '#FF4F9A', cyan: '#22C7F0', purple: '#8B5CF6', ink: '#141414', white: '#FFFFFF'};
const K = data.key;
type Piece = (typeof data.edl)[number];

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Shot: React.FC<{p: Piece}> = ({p}) => {
  const f = useCurrentFrame();
  const z = Array.isArray(p.zoom) ? interpolate(f, [0, p.dur], p.zoom as number[]) : (p.zoom as number);
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#000'}}>
      <OffthreadVideo src={staticFile(`p3/${p.chunk}.mp4`)} trimBefore={p.trim} muted
        style={{width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: '50% 36%'}} />
    </AbsoluteFill>
  );
};

// Nảy vào: phóng từ nhỏ, vượt nhẹ rồi về đúng cỡ
const useBounce = (start: number) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - start, fps, config: {damping: 9, stiffness: 180, mass: 0.7}});
  return {visible: f >= start, s};
};

const Sticker: React.FC<{start: number; bg: string; color?: string; size?: number; rotate?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({start, bg, color = C.ink, size = 78, rotate = -3, children, style}) => {
  const {visible, s} = useBounce(start);
  if (!visible) return null;
  return (
    <div style={{display: 'inline-block', background: bg, color, fontFamily: BALOO, fontWeight: 800, fontSize: size, lineHeight: 1.05,
      padding: '14px 34px 8px', borderRadius: 26, border: `6px solid ${C.ink}`, boxShadow: `8px 10px 0 ${C.ink}`,
      transform: `rotate(${rotate}deg) scale(${s})`, textAlign: 'center', maxWidth: '100%', ...style}}>
      {children}
    </div>
  );
};

const Side: React.FC<{side: 'left' | 'right' | 'center'; top?: string; children: React.ReactNode}> = ({side, top = '30%', children}) => (
  <div style={{position: 'absolute', top, width: side === 'center' ? '100%' : '33%', left: side === 'left' ? '3%' : side === 'right' ? '64%' : 0,
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34}}>
    {children}
  </div>
);

// Subtitle karaoke: chữ trắng viền đen, từ đang nói chuyển vàng
const Subtitle: React.FC = () => {
  const f = useCurrentFrame();
  const s = data.subs.find((x) => f >= x.start && f < x.end);
  if (!s) return null;
  const words = s.text.split(' ');
  const w = words.map((x) => x.length + 2);
  const tot = w.reduce((a, b) => a + b, 0);
  const prog = (f - s.start) / Math.max(1, s.end - s.start);
  let acc = 0;
  const idx = words.findIndex((_, i) => (acc += w[i] / tot) > prog);
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <div style={{position: 'absolute', bottom: '6%', width: '74%', textAlign: 'center', fontFamily: MONT, fontWeight: 800, fontSize: 58, lineHeight: 1.25}}>
        {words.map((x, i) => (
          <span key={i} style={{display: 'inline-block', marginRight: '0.28em', color: i === idx ? C.yellow : C.white,
            transform: i === idx ? 'scale(1.08)' : undefined, WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', textShadow: '0 4px 10px rgba(0,0,0,0.5)'}}>{x}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// S1 — hook: GIỌNG CỔ (trái) · VS (giữa) · GIỌNG BỤNG (phải)
const Hook: React.FC = () => {
  const vs = useBounce(K.hook.l2 - 6);
  return (
    <AbsoluteFill>
      <Side side="left" top="34%"><Sticker start={K.hook.l1} bg={C.cyan} size={104} rotate={-5}>GIỌNG CỔ</Sticker></Side>
      <Side side="right" top="34%"><Sticker start={K.hook.l2} bg={C.pink} color={C.white} size={104} rotate={4}>GIỌNG BỤNG</Sticker></Side>
      {vs.visible && (
        <div style={{position: 'absolute', left: '50%', top: '58%', width: 190, height: 190, marginLeft: -95, borderRadius: '50%', background: C.yellow,
          border: `8px solid ${C.ink}`, boxShadow: `8px 10px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: MONT, fontWeight: 900, fontSize: 96, color: C.ink, transform: `scale(${vs.s}) rotate(-8deg)`}}>VS</div>
      )}
    </AbsoluteFill>
  );
};

// Nhãn chủ đề nhỏ ở góc trái trên, xuất hiện sau hook
const Badge: React.FC = () => {
  const f = useCurrentFrame();
  const o = interpolate(f, [data.edl[0].dur, data.edl[0].dur + 8], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', top: 40, left: 44, opacity: o, fontFamily: BALOO, fontWeight: 800, fontSize: 40, color: C.white,
      background: 'rgba(20,20,20,0.72)', borderRadius: 999, padding: '10px 28px 4px', border: `3px solid ${C.yellow}`}}>
      🎙️ Giọng cổ <span style={{color: C.yellow}}>vs</span> Giọng bụng
    </div>
  );
};

// S6/S8 — thẻ giọng với thanh âm lượng màu
const VoiceCard: React.FC<{side: 'left' | 'right'; label: string; bg: string; color: string; meter: number[]; from: number}> = ({side, label, bg, color, meter, from}) => {
  const f = useCurrentFrame();
  const {visible, s} = useBounce(from);
  if (!visible) return null;
  const v = meter[Math.min(meter.length - 1, Math.max(0, f - from))] ?? 0;
  return (
    <div style={{position: 'absolute', top: '26%', [side]: '4%', width: '31%', background: bg, color, border: `6px solid ${C.ink}`, borderRadius: 30,
      boxShadow: `8px 10px 0 ${C.ink}`, padding: '26px 34px', fontFamily: BALOO, transform: `scale(${s}) rotate(${side === 'left' ? -2 : 2}deg)`}}>
      <div style={{fontSize: 64, fontWeight: 800, lineHeight: 1.05, whiteSpace: 'nowrap'}}>🎤 {label}</div>
      <div style={{marginTop: 22, height: 40, borderRadius: 20, background: 'rgba(0,0,0,0.25)', border: `4px solid ${C.ink}`, overflow: 'hidden'}}>
        <div style={{height: '100%', width: `${Math.round(v * 100)}%`, background: `linear-gradient(90deg, #3BE07A, ${C.yellow} 60%, #FF5A3C)`}} />
      </div>
      <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 34, fontWeight: 700}}><span>nhỏ</span><span>to</span></div>
    </div>
  );
};

const S7: React.FC = () => {
  const f = useCurrentFrame();
  const g = K.s7;
  if (f < g.start) return null;
  const w = interpolate(f, [g.strike, g.strike + 8], [0, 100], clamp);
  return (
    <>
      <Side side="left" top="36%">
        <div style={{position: 'relative', fontFamily: BALOO, fontWeight: 800, fontSize: 92, color: C.white, WebkitTextStroke: '10px #000', paintOrder: 'stroke fill'}}>
          giọng cổ
          <div style={{position: 'absolute', left: -10, top: '48%', height: 14, width: `calc(${w}% + 20px)`, background: '#FF3B3B', border: '3px solid #000', borderRadius: 8}} />
        </div>
      </Side>
      <Side side="right" top="34%"><Sticker start={g.swap} bg={C.pink} color={C.white} size={86} rotate={4}>GIỌNG BỤNG ✨</Sticker></Side>
    </>
  );
};

const S5: React.FC = () => {
  const f = useCurrentFrame();
  const g = K.s5;
  if (f >= g.swap) {
    return <Side side="left" top="34%"><Sticker start={g.swap} bg={C.white} size={64} rotate={-3}>Đang nói: giọng cổ 🗣️</Sticker></Side>;
  }
  return (
    <Side side="right" top="26%">
      <Sticker start={g.q1} bg={C.yellow} size={60} rotate={3}>❓ Giọng bụng là gì?</Sticker>
      <Sticker start={g.q2} bg={C.cyan} size={60} rotate={-2}>🤔 Tại sao cần?</Sticker>
    </Side>
  );
};

const Sfx: React.FC<{at: number; src: string; volume?: number}> = ({at, src, volume = 0.9}) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={75}>
    <Audio src={staticFile(`p3/${src}.wav`)} volume={volume} />
  </Sequence>
);

export const P3: React.FC = () => {
  const total = data.total;
  const s6 = K.s6, s8 = K.s8, s9 = K.s9;
  const musicVol = (f: number) =>
    interpolate(f, [0, 8, s6.start - 12, s6.start, s8.end, s8.end + 6, total - 20, total], [0, 0.12, 0.12, 0, 0, 0.18, 0.18, 0], clamp);
  // Swoosh ở mỗi cú zoom vào trong cùng một cảnh
  const punches = data.edl.filter((p, i) => i > 0 && data.edl[i - 1].scene === p.scene && !Array.isArray(p.zoom) && (p.zoom as number) > 1).map((p) => p.from_);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {data.edl.map((p, i) => (
        <Sequence key={i} from={p.from_} durationInFrames={p.dur}><Shot p={p} /></Sequence>
      ))}

      <Badge />
      <Sequence from={0} durationInFrames={data.edl[0].dur}><Hook /></Sequence>
      <Sequence from={0} durationInFrames={K.s2.end}>
        <Side side="left" top="26%">
          <Sticker start={K.s2.top[0][1] as number} bg={C.white} size={58} rotate={-3}>Chia sẻ những gì</Sticker>
          <Sticker start={K.s2.bottom[0][1] as number} bg={C.yellow} size={66} rotate={2}>mình đã học được 📚</Sticker>
        </Side>
      </Sequence>
      <Sequence from={0} durationInFrames={K.s3.end}><Side side="right" top="32%"><Sticker start={K.s3.at} bg={C.purple} color={C.white} size={80} rotate={4}>Sẵn sàng chưa? 🔥</Sticker></Side></Sequence>
      <Sequence from={0} durationInFrames={K.s4.end}><Side side="right" top="32%"><Sticker start={K.s4.at} bg={C.pink} color={C.white} size={88} rotate={-3}>GIỌNG BỤNG 🎤</Sticker></Side></Sequence>
      <Sequence from={0} durationInFrames={K.s5.end}><S5 /></Sequence>
      <Sequence from={0} durationInFrames={s6.end}><VoiceCard side="left" label="Giọng cổ" bg={C.cyan} color={C.ink} meter={s6.meter} from={s6.start} /></Sequence>
      <Sequence from={0} durationInFrames={K.s7.end}><S7 /></Sequence>
      <Sequence from={0} durationInFrames={s8.end}><VoiceCard side="right" label="Giọng bụng" bg={C.pink} color={C.white} meter={s8.meter} from={s8.start} /></Sequence>
      <Sequence from={0} durationInFrames={total}>
        <Side side="center" top="56%"><Sticker start={s9.start} bg={C.yellow} size={84} rotate={-2}>Bạn nghe ra khác biệt chưa? 👇</Sticker></Side>
      </Sequence>

      <Subtitle />

      {/* Âm thanh */}
      <Audio src={staticFile('p3/voice.wav')} />
      <Audio src={staticFile('p3/music.wav')} volume={musicVol} />
      <Sfx at={0} src="sfx_impact" volume={1} />
      <Sfx at={K.hook.l2 - 20} src="sfx_riser" volume={0.7} />
      <Sfx at={K.hook.l2} src="sfx_impact" volume={0.75} />
      {[K.s2.top[0][1] as number, K.s2.bottom[0][1] as number, K.s3.at, K.s4.at, K.s5.q1, K.s5.q2, K.s5.swap].map((a, i) => (
        <Sfx key={`p${i}`} at={a} src="sfx_pop" volume={0.95} />
      ))}
      {punches.map((a, i) => <Sfx key={`s${i}`} at={a - 3} src="sfx_swoosh" volume={0.6} />)}
      <Sfx at={K.s3.end - 12} src="sfx_whoosh" volume={1} />
      <Sfx at={s6.start} src="sfx_click" volume={0.9} />
      <Sfx at={K.s7.strike} src="sfx_click" volume={0.9} />
      <Sfx at={K.s7.swap} src="sfx_ding" volume={0.75} />
      <Sfx at={s8.start} src="sfx_click" volume={0.9} />
      <Sfx at={s9.start} src="sfx_sparkle" volume={0.85} />
    </AbsoluteFill>
  );
};
