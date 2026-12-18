// "Đừng làm điều này khi đến Ao Vua" — vlog trekking dọc 1080×1920, sticker màu + karaoke subtitle
import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import data from './p4-edl.json';
import {loadFont as loadBaloo} from '@remotion/google-fonts/Baloo2';
import {loadFont as loadMont} from '@remotion/google-fonts/Montserrat';
import {loadFont as loadBVP} from '@remotion/google-fonts/BeVietnamPro';

const {fontFamily: BALOO} = loadBaloo('normal', {weights: ['700', '800'], subsets: ['latin', 'vietnamese']});
const {fontFamily: MONT} = loadMont('normal', {weights: ['800', '900'], subsets: ['latin', 'vietnamese']});
const {fontFamily: BVP} = loadBVP('normal', {weights: ['700'], subsets: ['latin', 'vietnamese']});

const C = {yellow: '#FFD21F', pink: '#FF4F9A', cyan: '#22C7F0', purple: '#8B5CF6', green: '#3BE07A', red: '#FF2E4D', ink: '#141414', white: '#FFFFFF'};
const FPS = 30;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
type Piece = (typeof data.edl)[number];
const sceneStart = (id: string) => data.edl.find((p) => p.scene === id)!.from_;
const sceneEnd = (id: string) => {
  const ps = data.edl.filter((p) => p.scene === id);
  const last = ps[ps.length - 1];
  return last.from_ + last.dur;
};
const pieceStart = (i: number) => data.edl[i].from_;
const sec = (s: number) => Math.round(s * FPS);

// Khung: mặc định 100%; một số shot đẩy máy chậm hoặc punch-in nhẹ (≤115%)
const ZOOM: Record<number, [number, number, string?]> = {
  0: [1.0, 1.06], 4: [1.0, 1.08], 6: [1.15, 1.15, '50% 30%'], 10: [1.0, 1.05], 15: [1.0, 1.06],
};

const Shot: React.FC<{p: Piece}> = ({p}) => {
  const f = useCurrentFrame();
  const z = ZOOM[p.i];
  const s = z ? interpolate(f, [0, p.dur], [z[0], z[1]], clamp) : 1;
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#000'}}>
      <OffthreadVideo src={staticFile(`p4/v${String(p.i).padStart(2, '0')}.mp4`)} muted
        style={{width: '100%', height: '100%', transform: `scale(${s})`, transformOrigin: z?.[2] ?? '50% 45%'}} />
    </AbsoluteFill>
  );
};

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
    <div style={{display: 'inline-block', background: bg, color, fontFamily: BALOO, fontWeight: 800, fontSize: size, lineHeight: 1.08,
      padding: '16px 34px 8px', borderRadius: 28, border: `6px solid ${C.ink}`, boxShadow: `8px 10px 0 ${C.ink}`,
      transform: `rotate(${rotate}deg) scale(${s})`, textAlign: 'center', maxWidth: '100%'}}>
      {children}
    </div>
  );
};

// Vùng đặt chữ: tránh 12% mép phải (cột nút TikTok) → khối chữ nằm trong 5%–86% chiều ngang
const Zone: React.FC<{top: string; align?: 'flex-start' | 'center' | 'flex-end'; children: React.ReactNode}> = ({top, align = 'center', children}) => (
  <div style={{position: 'absolute', top, left: '5%', width: '81%', display: 'flex', flexDirection: 'column', alignItems: align, gap: 30}}>
    {children}
  </div>
);

// Karaoke subtitle: từ đang nói chuyển vàng + phóng nhẹ; có dòng dịch tiếng Việt nhỏ bên dưới khi lời là tiếng Anh
type Sub = {start: number; end: number; words: [string, number][]; tr?: string; big?: boolean};
const SUBS: Sub[] = (() => {
  const s2 = sceneStart('S2'), p11 = pieceStart(11), p12 = pieceStart(12), s9 = sceneStart('S9'), s12 = sceneStart('S12');
  const L = (base: number, end: number, ws: [string, number][], tr?: string, big?: boolean): Sub =>
    ({start: base + sec(ws[0][1]), end: base + sec(end), words: ws.map(([w, t]) => [w, base + sec(t)]), tr, big});
  return [
    L(s2, 2.1, [['Oh', 0], ['my', 0.3], ['gosh,', 0.55], ["it's", 1.05], ['crazy!', 1.3]], 'Trời ơi, điên thật!'),
    L(p11, 1.6, [['Ôi', 0], ['trời', 0.6], ['ơi!', 0.66]], undefined, true),
    L(p12, 1.6, [['Khỉ', 0.34], ['thật!', 0.94]], undefined, true),
    L(s9, 1.2, [['Ha', 0], ['ha!', 0.42]], undefined, true),
    L(s12, 1.48, [['Oh', 0], ['my', 0.72], ['god,', 0.86], ['you', 0.96], ['can', 1.14], ['see…', 1.3]], 'Trời ơi, nhìn nè…'),
    L(s12, 3.45, [['I', 1.48], ['love', 1.68], ['the', 2.02], ['small', 2.3], ['details', 2.54], ['here,', 2.84]], 'Mình mê từng chi tiết nhỏ ở đây,'),
    L(s12, 5.3, [['the', 3.5], ['moss', 4.48], ['as', 4.76], ['well,', 4.94]], 'cả lớp rêu nữa,'),
    L(s12, 7.18, [['and', 5.3], ['the', 6.06], ['wet', 6.38], ['rocks.', 6.58]], 'và những tảng đá ướt.'),
    L(s12, 9.4, [['The', 7.18], ['forest', 7.76], ['is', 8.1], ['so', 8.42], ['beautiful', 8.64]], 'Khu rừng đẹp quá'),
    L(s12, 11.6, [['and', 9.4], ['time', 9.92], ['just', 10.28], ['slows', 10.72], ['down.', 11.02]], 'và thời gian như chậm lại.'),
  ];
})();

const Subtitle: React.FC = () => {
  const f = useCurrentFrame();
  const s = SUBS.find((x) => f >= x.start && f < x.end);
  if (!s) return null;
  let idx = 0;
  s.words.forEach(([, t], i) => {
    if (f >= t) idx = i;
  });
  const size = s.big ? 92 : 62;
  return (
    <div style={{position: 'absolute', bottom: '22%', left: '5%', width: '81%', textAlign: 'center'}}>
      <div style={{fontFamily: MONT, fontWeight: 800, fontSize: size, lineHeight: 1.22}}>
        {s.words.map(([w], i) => (
          <span key={i} style={{display: 'inline-block', marginRight: '0.26em', color: i === idx ? C.yellow : C.white,
            transform: i === idx ? 'scale(1.08)' : undefined, WebkitTextStroke: `${s.big ? 12 : 10}px #000`, paintOrder: 'stroke fill',
            textShadow: '0 4px 10px rgba(0,0,0,0.5)'}}>{w}</span>
        ))}
      </div>
      {s.tr && (
        <div style={{marginTop: 10, fontFamily: BVP, fontWeight: 700, fontSize: 42, color: '#FFF3B0', WebkitTextStroke: '8px #000',
          paintOrder: 'stroke fill', lineHeight: 1.25}}>{s.tr}</div>
      )}
    </div>
  );
};

// Nhãn địa điểm góc trái trên, hiện sau hook
const Badge: React.FC = () => {
  const f = useCurrentFrame();
  const h = sceneEnd('S1');
  const o = interpolate(f, [h, h + 8], [0, 1], clamp);
  const y = interpolate(f, [h, h + 8], [-20, 0], clamp);
  return (
    <div style={{position: 'absolute', top: 150, left: 48, opacity: o, transform: `translateY(${y}px)`, fontFamily: BALOO, fontWeight: 800, fontSize: 42,
      color: C.white, background: 'rgba(20,20,20,0.72)', borderRadius: 999, padding: '12px 30px 6px', border: `3px solid ${C.yellow}`}}>
      📍 Ao Vua, <span style={{color: C.yellow}}>Ba Vì</span>
    </div>
  );
};

// Hiện sticker trong khoảng [from, to)
const Show: React.FC<{from: number; to: number; children: React.ReactNode}> = ({from, to, children}) => {
  const f = useCurrentFrame();
  return f >= from && f < to ? <>{children}</> : null;
};

const Sfx: React.FC<{at: number; src: string; volume: number}> = ({at, src, volume}) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={60} layout="none">
    <Audio src={staticFile(`p4/${src}.wav`)} volume={volume} />
  </Sequence>
);

export const P4: React.FC = () => {
  const total = data.total;
  const S = sceneStart;
  const E = sceneEnd;
  const hookEnd = E('S1');
  const slowA = S('S10'), slowB = pieceStart(15), s12 = S('S12');
  const cta = total - 2 * FPS;
  const p11 = pieceStart(11), p12 = pieceStart(12);
  // Nhạc: to ở hook, nền nhỏ trong thân bài, hạ sâu khi có lời, tắt 1 nhịp ở đoạn slow-motion
  const musicVol = (f: number) => interpolate(
    f,
    [0, 3, hookEnd - 4, hookEnd + 8, p11 - 6, p11, p11 + sec(1.4), p11 + sec(1.4) + 8, p12 + sec(0.2), p12 + sec(0.3), p12 + sec(1.4), p12 + sec(1.4) + 8,
      slowA - 4, slowA + 4, slowB - 2, slowB, slowB + sec(2), s12 - 4, s12 + 6, total - 20, total],
    [0, 0.62, 0.62, 0.38, 0.38, 0.2, 0.2, 0.38, 0.38, 0.2, 0.2, 0.38,
      0.38, 0, 0, 0.5, 0.38, 0.38, 0.14, 0.14, 0],
    clamp,
  );
  // Ngay đầu S2 có lời "Oh my gosh": hạ nhạc thêm trong 2 giây đầu
  const musicVol2 = (f: number) => {
    const s2 = S('S2');
    const duck = interpolate(f, [s2 - 2, s2 + 4, s2 + sec(2.1), s2 + sec(2.1) + 8], [1, 0.6, 0.6, 1], clamp);
    return musicVol(f) * duck;
  };
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {data.edl.map((p) => (
        <Sequence key={p.i} from={p.from_} durationInFrames={p.dur}><Shot p={p} /></Sequence>
      ))}

      <Badge />

      {/* S1 hook */}
      <Show from={0} to={hookEnd}>
        <Zone top="13%">
          <Sticker start={0} bg={C.white} size={84} rotate={-4}>
            <div style={{color: C.red, fontSize: 150, lineHeight: 0.95, letterSpacing: 2}}>ĐỪNG</div>
            <div>làm điều này ❌</div>
          </Sticker>
          <Sticker start={7} bg={C.yellow} size={84} rotate={3}>khi đến Ao Vua 💦</Sticker>
        </Zone>
      </Show>
      {/* S2 giải thích */}
      <Show from={S('S2')} to={E('S2')}>
        <Zone top="38%">
          <Sticker start={S('S2') + 6} bg={C.white} size={64} rotate={-3}>Đi sâu vào trong rừng 👣</Sticker>
          <Sticker start={S('S2') + 36} bg={C.yellow} size={66} rotate={2}><span style={{whiteSpace: 'nowrap'}}>có 1 góc <span style={{color: C.red}}>RẤT ÍT KHÁCH</span> 🤫</span></Sticker>
        </Zone>
      </Show>
      <Show from={S('S3')} to={E('S3')}>
        <Zone top="40%"><Sticker start={S('S3') + 3} bg={C.cyan} size={72} rotate={-3}>Chặng 1: Lội suối 🌊</Sticker></Zone>
      </Show>
      <Show from={S('S4')} to={E('S4')}>
        <Zone top="58%" align="flex-end"><Sticker start={S('S4') + 6} bg={C.green} size={70} rotate={3}>Chặng 2: Băng rừng 🌿</Sticker></Zone>
      </Show>
      <Show from={S('S5')} to={E('S5')}>
        <Zone top="56%" align="flex-start"><Sticker start={S('S5') + 4} bg={C.pink} color={C.white} size={74} rotate={-4}>Qua cầu đỏ 🌉</Sticker></Zone>
      </Show>
      <Show from={S('S6')} to={E('S6')}>
        <Zone top="15%" align="flex-start"><Sticker start={S('S6') + 5} bg={C.purple} color={C.white} size={70} rotate={-3}>Đi cùng hội bạn 🤝</Sticker></Zone>
      </Show>
      <Show from={S('S7')} to={E('S7')}>
        <Zone top="20%" align="flex-end"><Sticker start={S('S7') + 5} bg={C.yellow} size={72} rotate={3}>Leo đá rêu 🪨</Sticker></Zone>
      </Show>
      <Show from={S('S9')} to={E('S9')}>
        <Zone top="64%"><Sticker start={S('S9')} bg={C.cyan} size={74} rotate={4}>Mệt nhưng vui 😆</Sticker></Zone>
      </Show>
      <Show from={slowB} to={E('S10')}>
        <Zone top="15%"><Sticker start={slowB} bg={C.yellow} size={84} rotate={-3}>ĐÍCH ĐẾN: THÁC 💦</Sticker></Zone>
      </Show>
      <Show from={S('S11')} to={E('S11')}>
        <Zone top="14%" align="flex-start">
          <Sticker start={S('S11') + 6} bg={C.pink} color={C.white} size={70} rotate={-3}>Trượt thả ga 🛝</Sticker>
          <Sticker start={S('S11') + 24} bg={C.white} size={60} rotate={2}>không phải xếp hàng 😆</Sticker>
        </Zone>
      </Show>
      <Show from={cta} to={total}>
        <Zone top="44%"><Sticker start={cta} bg={C.yellow} size={70} rotate={-2}>Follow để xem<br />chuyến sau 👇</Sticker></Zone>
      </Show>

      <Subtitle />

      {/* Âm thanh: tiếng gốc đã xử lý + nhạc + SFX (to ở hook, nhỏ phần sau) */}
      <Audio src={staticFile('p4/amb.wav')} />
      <Audio src={staticFile('p4/music.wav')} volume={musicVol2} />
      <Sfx at={0} src="sfx_impact" volume={0.85} />
      <Sfx at={7} src="sfx_pop" volume={0.85} />
      <Sfx at={20} src="sfx_whoosh" volume={0.75} />
      {[S('S2') + 6, S('S2') + 36, S('S3') + 3, S('S4') + 6, S('S5') + 4, S('S6') + 5, S('S7') + 5, S('S9'), slowB, S('S11') + 6, S('S11') + 24].map((a, i) => (
        <Sfx key={`p${i}`} at={a} src="sfx_pop" volume={0.4} />
      ))}
      <Sfx at={pieceStart(3) - 4} src="sfx_swoosh" volume={0.3} />
      <Sfx at={pieceStart(6) - 4} src="sfx_swoosh" volume={0.3} />
      <Sfx at={E('S6') - 12} src="sfx_whoosh" volume={0.4} />
      <Sfx at={slowA - 6} src="sfx_whoosh" volume={0.35} />
      <Sfx at={slowB - 20} src="sfx_riser" volume={0.35} />
      <Sfx at={cta} src="sfx_sparkle" volume={0.4} />
    </AbsoluteFill>
  );
};
