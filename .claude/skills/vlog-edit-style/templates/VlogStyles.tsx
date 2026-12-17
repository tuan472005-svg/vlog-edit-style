// Component Remotion cho phong cách vlog của người dùng (xem ../SKILL.md)
import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadBVP} from '@remotion/google-fonts/BeVietnamPro';
import {loadFont as loadMontserrat} from '@remotion/google-fonts/Montserrat';
import {loadFont as loadPoppins} from '@remotion/google-fonts/Poppins';

const {fontFamily: BVP} = loadBVP('normal', {weights: ['600', '700', '800'], subsets: ['latin', 'vietnamese']});
const {fontFamily: MONT} = loadMontserrat('normal', {weights: ['800', '900'], subsets: ['latin', 'vietnamese']});
// Poppins cho chữ viền: Montserrat có nét chồng nhau, lộ ra khi chỉ vẽ viền
const {fontFamily: POPPINS} = loadPoppins('normal', {weights: ['900'], subsets: ['latin', 'latin-ext']});

export const COLORS = {
  white: '#FFFFFF',
  yellow: '#FFD21F', // từ khóa kể chuyện (B)
  hookYellow: '#F7C60A', // hook chữ to (C), đo từ v1
  pink: '#F6C1D9',
};
const SHADOW = '0 2px 6px rgba(0,0,0,0.45)';

// Hiện dần: scale 0.8→1 trong ~6 frame
const usePop = (start = 0) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - start, fps, config: {damping: 14, stiffness: 220}, durationInFrames: 8});
  return {opacity: f < start ? 0 : 1, transform: `scale(${0.8 + 0.2 * s})`};
};

/** A — caption giờ + hoạt động, giữa khung hơi thấp */
export const TimestampCaption: React.FC<{time?: string; label: string; top?: string}> = ({time, label, top = '56%'}) => (
  <AbsoluteFill style={{alignItems: 'center'}}>
    <div style={{position: 'absolute', top, textAlign: 'center', color: COLORS.white, fontFamily: BVP, textShadow: SHADOW}}>
      {time && <div style={{fontSize: 72, fontWeight: 600, lineHeight: 1.05}}>{time}</div>}
      <div style={{fontSize: 38, fontWeight: 600}}>{label}</div>
    </div>
  </AbsoluteFill>
);

/** A (v3) — chữ thường kéo dài + dòng emoji */
export const AestheticWord: React.FC<{word: string; deco?: string}> = ({word, deco = '˚₊‧ ✧ ‧₊˚'}) => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
    <div style={{textAlign: 'center', color: COLORS.white, fontFamily: BVP, textShadow: SHADOW}}>
      <div style={{fontSize: 46, fontWeight: 800}}>{word}</div>
      <div style={{fontSize: 30}}>{deco}</div>
    </div>
  </AbsoluteFill>
);

/** A (v2) — tiêu đề nhiều dòng xếp chồng + ngôi sao lấp lánh */
export const HookStack: React.FC<{lines: string[]; sparkles?: boolean}> = ({lines, sparkles}) => {
  const f = useCurrentFrame();
  const stars = [[22, 30], [78, 26], [18, 62], [84, 60], [52, 70]];
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{textAlign: 'center', color: COLORS.white, fontFamily: BVP, fontWeight: 700, fontSize: 96, lineHeight: 1.1, textShadow: SHADOW}}>
        {lines.map((l) => <div key={l}>{l}</div>)}
      </div>
      {sparkles && stars.map(([x, y], i) => (
        <div key={i} style={{position: 'absolute', left: `${x}%`, top: `${y}%`, fontSize: 60, color: '#FFF6C8',
          opacity: 0.6 + 0.4 * Math.sin((f + i * 7) / 6), transform: `scale(${0.85 + 0.15 * Math.sin((f + i * 5) / 5)})`}}>★</div>
      ))}
    </AbsoluteFill>
  );
};

/** A (v5) — tiêu đề đậm + dòng phụ gõ từng chữ có con trỏ */
export const TypewriterTitle: React.FC<{title: string; subtitle: string; charsPerSecond?: number}> = ({title, subtitle, charsPerSecond = 18}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const n = Math.min(subtitle.length, Math.floor((f / fps) * charsPerSecond));
  const cursorOn = Math.floor(f / 8) % 2 === 0 || n < subtitle.length;
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <div style={{position: 'absolute', top: '58%', textAlign: 'center', color: COLORS.white, fontFamily: BVP, textShadow: SHADOW}}>
        <div style={{fontSize: 92, fontWeight: 800}}>{title}</div>
        <div style={{fontSize: 30, fontWeight: 600}}>{subtitle.slice(0, n)}<span style={{opacity: cursorOn ? 1 : 0}}>▌</span></div>
      </div>
    </AbsoluteFill>
  );
};

export type TimedWord = {text: string; frame: number};

/** B — từ khóa hiện từng từ theo lời: tầng trên trắng, tầng dưới vàng/hồng */
export const KeywordPop: React.FC<{top?: TimedWord[]; bottom?: TimedWord[]; accent?: 'yellow' | 'pink'; y?: string}> = ({top = [], bottom = [], accent = 'yellow', y = '18%'}) => {
  const Word: React.FC<{w: TimedWord; size: number; color: string; weight: number}> = ({w, size, color, weight}) => {
    const st = usePop(w.frame);
    return <span style={{...st, display: 'inline-block', marginRight: '0.25em', fontSize: size, color, fontWeight: weight}}>{w.text}</span>;
  };
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <div style={{position: 'absolute', top: y, width: '86%', textAlign: 'center', fontFamily: BVP, textShadow: SHADOW, lineHeight: 1.25}}>
        <div>{top.map((w, i) => <Word key={i} w={w} size={56} color={COLORS.white} weight={700} />)}</div>
        <div>{bottom.map((w, i) => <Word key={i} w={w} size={84} color={COLORS[accent]} weight={800} />)}</div>
      </div>
    </AbsoluteFill>
  );
};

/** B — gạch ngang chữ cũ, rồi hiện chữ mới */
export const StrikeSwap: React.FC<{label?: string; from: string; to: string; strikeAt?: number; swapAt?: number}> = ({label, from, to, strikeAt = 15, swapAt = 30}) => {
  const f = useCurrentFrame();
  const strike = interpolate(f, [strikeAt, strikeAt + 8], [0, 100], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const pop = usePop(swapAt);
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <div style={{position: 'absolute', top: '16%', textAlign: 'center', fontFamily: BVP, color: COLORS.white, textShadow: SHADOW}}>
        {label && <div style={{fontSize: 50, fontWeight: 700}}>{label}</div>}
        <div style={{position: 'relative', display: 'inline-block', fontSize: 42, fontWeight: 700}}>
          {from}
          <div style={{position: 'absolute', left: 0, top: '52%', height: 5, width: `${strike}%`, background: COLORS.white}} />
        </div>
        <div style={{...pop, fontSize: 76, fontWeight: 800, color: COLORS.pink, marginTop: 40}}>{to}</div>
      </div>
    </AbsoluteFill>
  );
};

/** C — hook chữ cực to 2 dòng. Đặt <BigHook> DƯỚI lớp video người đã tách nền để có hiệu ứng chữ sau người. */
export const BigHook: React.FC<{line1: string; line2: string; variant?: 'yellow' | 'white' | 'outline'; y?: string}> = ({line1, line2, variant = 'yellow', y = '20%'}) => {
  const pop = usePop(0);
  const fill = variant === 'yellow' ? COLORS.hookYellow : COLORS.white;
  const base: React.CSSProperties = {fontFamily: MONT, fontWeight: 900, fontSize: 210, lineHeight: 0.92, letterSpacing: -4, textTransform: 'uppercase'};
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <div style={{...pop, position: 'absolute', top: y, textAlign: 'center'}}>
        <div style={{...base, color: fill}}>{line1}</div>
        <div style={{...base, fontFamily: variant === 'outline' ? POPPINS : MONT, color: variant === 'outline' ? 'transparent' : fill, WebkitTextStroke: variant === 'outline' ? `5px ${COLORS.white}` : undefined}}>{line2}</div>
      </div>
    </AbsoluteFill>
  );
};
