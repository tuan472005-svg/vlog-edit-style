// Video "Giọng cổ vs giọng bụng" — dựng theo storyboard đã duyệt
import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import data from './p2-edl.json';
import {COLORS, KeywordPop} from './VlogStyles';
import {loadFont as loadBVP} from '@remotion/google-fonts/BeVietnamPro';
import {loadFont as loadMontserrat} from '@remotion/google-fonts/Montserrat';

const {fontFamily: BVP} = loadBVP('normal', {weights: ['600', '700', '800'], subsets: ['latin', 'vietnamese']});
const {fontFamily: MONT} = loadMontserrat('normal', {weights: ['900'], subsets: ['latin', 'vietnamese']});
const K = data.key;
const SHADOW = '0 3px 10px rgba(0,0,0,0.55)';

type Piece = (typeof data.edl)[number];

const Shot: React.FC<{p: Piece}> = ({p}) => {
  const f = useCurrentFrame();
  const z = Array.isArray(p.zoom) ? interpolate(f, [0, p.dur], p.zoom as number[]) : (p.zoom as number);
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#000'}}>
      <OffthreadVideo
        src={staticFile(`p2/${p.chunk}.mp4`)}
        trimBefore={p.trim}
        muted
        style={{width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: '50% 32%', filter: 'contrast(1.06) saturate(1.06) brightness(1.01)'}}
      />
    </AbsoluteFill>
  );
};

const Subtitle: React.FC = () => {
  const f = useCurrentFrame();
  const s = data.subs.find((x) => f >= x.start && f < x.end);
  if (!s) return null;
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <div style={{position: 'absolute', top: '71%', left: '6%', right: '14%', textAlign: 'center', color: '#fff', fontFamily: BVP, fontWeight: 600, fontSize: 46, lineHeight: 1.3, textShadow: '0 2px 8px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.9)'}}>
        {s.text}
      </div>
    </AbsoluteFill>
  );
};

// S1 — hook chữ to: dòng 1 hiện ngay frame 0, dòng 2 hiện khi nói "giọng bụng"
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const pop = (start: number) => ({opacity: f < start ? 0 : 1, transform: `scale(${interpolate(f - start, [0, 5, 8], [1.25, 0.96, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})})`});
  const base: React.CSSProperties = {fontFamily: MONT, fontWeight: 900, lineHeight: 0.95, letterSpacing: -3, textShadow: SHADOW, display: 'block'};
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <div style={{position: 'absolute', top: '50%', width: '96%', textAlign: 'center', whiteSpace: 'nowrap'}}>
        <span style={{...base, ...pop(K.hook.l1), fontSize: 170, color: '#fff'}}>GIỌNG CỔ</span>
        <span style={{...base, ...pop(K.hook.l2), fontSize: 104, color: COLORS.hookYellow, marginTop: 10}}>vs GIỌNG BỤNG</span>
      </div>
    </AbsoluteFill>
  );
};

const Pop: React.FC<{start: number; children: React.ReactNode; style?: React.CSSProperties}> = ({start, children, style}) => {
  const f = useCurrentFrame();
  const s = interpolate(f - start, [0, 4, 7], [0.8, 1.04, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <div style={{opacity: f < start ? 0 : 1, transform: `scale(${s})`, ...style}}>{children}</div>;
};

const Center: React.FC<{children: React.ReactNode; top?: string}> = ({children, top = '56%'}) => (
  <AbsoluteFill style={{alignItems: 'center'}}>
    <div style={{position: 'absolute', top, width: '86%', textAlign: 'center', fontFamily: BVP, textShadow: SHADOW, lineHeight: 1.2}}>{children}</div>
  </AbsoluteFill>
);

const big = (color: string): React.CSSProperties => ({fontSize: 96, fontWeight: 800, color});
const small: React.CSSProperties = {fontSize: 58, fontWeight: 700, color: '#fff'};

// S5 — hai câu hỏi, đổi thành nhãn "Đang nói: giọng cổ"
const S5: React.FC = () => {
  const f = useCurrentFrame();
  const g = data.key.s5;
  if (f >= g.swap) {
    return (
      <Center>
        <Pop start={g.swap} style={small}>Đang nói:</Pop>
        <Pop start={g.swap} style={big('#fff')}>giọng cổ</Pop>
      </Center>
    );
  }
  return (
    <Center>
      <Pop start={g.q1} style={{...small, fontSize: 62}}>❓ Giọng bụng là gì?</Pop>
      <Pop start={g.q2} style={{...small, fontSize: 62, marginTop: 14}}>❓ Tại sao cần?</Pop>
    </Center>
  );
};

// S7 — gạch ngang "giọng cổ" rồi hiện "Giọng bụng"
const S7: React.FC = () => {
  const f = useCurrentFrame();
  const g = data.key.s7;
  if (f < g.start) return null;
  const w = interpolate(f, [g.strike, g.strike + 8], [0, 100], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <Center top="55%">
      <div style={{position: 'relative', display: 'inline-block', ...small, fontSize: 70, opacity: 0.9}}>
        giọng cổ
        <div style={{position: 'absolute', left: -6, top: '54%', height: 8, width: `calc(${w}% + 12px)`, background: '#fff', borderRadius: 4}} />
      </div>
      <Pop start={g.swap} style={{...big(COLORS.yellow), fontSize: 110, marginTop: 6}}>Giọng bụng</Pop>
    </Center>
  );
};

// S6/S8 — nhãn giọng + thanh âm lượng chạy theo tiếng (cùng một thang)
const VoiceTag: React.FC<{label: string; color: string; meter: number[]; from: number}> = ({label, color, meter, from}) => {
  const f = useCurrentFrame();
  const v = meter[Math.min(meter.length - 1, Math.max(0, f - from))] ?? 0;
  return (
    <AbsoluteFill>
      <Pop start={from} style={{position: 'absolute', top: '13%', left: '7%', width: '58%', background: 'rgba(0,0,0,0.5)', borderRadius: 28, padding: '22px 30px', fontFamily: BVP}}>
        <div style={{fontSize: 58, fontWeight: 800, color}}>🎤 {label}</div>
        <div style={{marginTop: 16, height: 18, borderRadius: 9, background: 'rgba(255,255,255,0.18)', overflow: 'hidden'}}>
          <div style={{height: '100%', width: `${Math.round(v * 100)}%`, background: color, borderRadius: 9}} />
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 26, fontWeight: 600, color: 'rgba(255,255,255,0.75)'}}><span>nhỏ</span><span>to</span></div>
      </Pop>
    </AbsoluteFill>
  );
};

const Sfx: React.FC<{at: number; src: string; volume?: number}> = ({at, src, volume = 0.5}) => (
  <Sequence from={Math.max(0, at)} durationInFrames={60}>
    <Audio src={staticFile(`p2/${src}.wav`)} volume={volume} />
  </Sequence>
);

export const P2: React.FC = () => {
  const total = data.total;
  const s6 = K.s6, s8 = K.s8, s9 = K.s9;
  // Nhạc: nhỏ dưới lời, tắt hẳn trong hai đoạn thị phạm, vào lại ở cảnh kết
  const musicVol = (f: number) =>
    interpolate(f, [0, 8, s6.start - 12, s6.start, s8.end, s8.end + 6, total - 20, total], [0, 0.13, 0.13, 0, 0, 0.2, 0.2, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {data.edl.map((p, i) => (
        <Sequence key={i} from={p.from_} durationInFrames={p.dur}>
          <Shot p={p} />
        </Sequence>
      ))}

      <Subtitle />

      <Sequence from={0} durationInFrames={data.edl[0].dur}><Hook /></Sequence>
      <Sequence from={0} durationInFrames={K.s2.end}>
        <KeywordPop top={K.s2.top.map(([t, fr]) => ({text: t as string, frame: fr as number}))} bottom={K.s2.bottom.map(([t, fr]) => ({text: t as string, frame: fr as number}))} y="56%" />
      </Sequence>
      <Sequence from={0} durationInFrames={K.s3.end}><Center><Pop start={K.s3.at} style={big(COLORS.yellow)}>Sẵn sàng chưa?</Pop></Center></Sequence>
      <Sequence from={0} durationInFrames={K.s4.end}><Center><Pop start={K.s4.at} style={big(COLORS.yellow)}>Giọng bụng</Pop></Center></Sequence>
      <Sequence from={0} durationInFrames={K.s5.end}><S5 /></Sequence>
      <Sequence from={0} durationInFrames={s6.end}><VoiceTag label="Giọng cổ" color="#fff" meter={s6.meter} from={s6.start} /></Sequence>
      <Sequence from={0} durationInFrames={K.s7.end}><S7 /></Sequence>
      <Sequence from={0} durationInFrames={s8.end}><VoiceTag label="Giọng bụng" color={COLORS.yellow} meter={s8.meter} from={s8.start} /></Sequence>
      <Sequence from={0} durationInFrames={total}>
        <Center><Pop start={s9.start} style={small}>Bạn nghe ra</Pop><Pop start={s9.start + 4} style={big(COLORS.yellow)}>khác biệt chưa? 👇</Pop></Center>
      </Sequence>

      {/* Âm thanh */}
      <Audio src={staticFile('p2/voice.wav')} />
      <Audio src={staticFile('p2/music.wav')} volume={musicVol} />
      <Sfx at={0} src="sfx_impact" volume={0.55} />
      <Sfx at={K.hook.l2 - 10} src="sfx_hook" volume={0.35} />
      {[K.s2.bottom[0][1] as number, K.s3.at, K.s4.at, K.s5.q1, K.s5.q2, K.s5.swap, s9.start + 4].map((a, i) => (
        <Sfx key={i} at={a} src="sfx_pop" volume={0.35} />
      ))}
      <Sfx at={K.s3.end - 9} src="sfx_whoosh" volume={0.45} />
      <Sfx at={s6.start} src="sfx_tick" volume={0.35} />
      <Sfx at={K.s7.strike} src="sfx_tick" volume={0.35} />
      <Sfx at={K.s7.swap} src="sfx_ding" volume={0.3} />
      <Sfx at={s8.start} src="sfx_tick" volume={0.35} />
    </AbsoluteFill>
  );
};
