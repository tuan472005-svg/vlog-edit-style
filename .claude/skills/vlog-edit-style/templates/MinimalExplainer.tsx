// TEMPLATE kiểu tối giản (mặc định từ 27/12/2026). Bản gốc: projects/khoi-dong-giong-mc/v2-toi-gian/P6.tsx — cần p5-edl.json (cảnh, mốc) + p6-subs.json (phụ đề {start,end,text,key}).
// "3 phút khởi động giọng" — bản phong cách tối giản (học từ 3 video mẫu tháng 12/2026):
// tông tối, 1 màu nhấn, phụ đề cả câu trên nền mờ + 1 từ khóa tô ô màu, thẻ kính tối chữ mono, thanh tiến trình bài, SFX nhẹ.
import React from 'react';
import {AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import data from './p5-edl.json';
import subs from './p6-subs.json';
import {loadFont as loadVN} from '@remotion/google-fonts/BeVietnamPro';
import {loadFont as loadMono} from '@remotion/google-fonts/JetBrainsMono';

const {fontFamily: VN} = loadVN('normal', {weights: ['500', '600', '700', '800'], subsets: ['latin', 'vietnamese']});
const {fontFamily: MONO} = loadMono('normal', {weights: ['500', '700', '800'], subsets: ['latin', 'vietnamese']});

const A = '#FF3D5A'; // màu nhấn duy nhất
const GL = {background: 'rgba(12,14,20,0.74)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 20,
  boxShadow: '0 14px 40px rgba(0,0,0,0.35)', backdropFilter: 'blur(10px)'} as const;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.out(Easing.cubic);
const K = data.key;
const SC = data.scenes as Record<string, number[]>;
type Piece = (typeof data.edl)[number];

const Shot: React.FC<{p: Piece}> = ({p}) => (
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#000'}}>
    <OffthreadVideo src={staticFile(`p5/v/p${String(p.i).padStart(2, '0')}.mp4`)} muted
      style={{width: '100%', height: '100%', transform: `scale(${p.zoom})`, transformOrigin: '50% 38%',
        filter: 'contrast(1.05) saturate(0.86) brightness(0.94)'}} />
  </AbsoluteFill>
);

// Hiện trong [from, to) (frame tuyệt đối): trượt lên + hiện dần, mờ dần khi hết
const In: React.FC<{from: number; to: number; dy?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({from, to, dy = 16, children, style}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const o = interpolate(f, [from, from + 8, to - 6, to], [0, 1, 1, 0], {...clamp, easing: ease});
  const y = interpolate(f, [from, from + 10], [dy, 0], {...clamp, easing: ease});
  return <div style={{position: 'absolute', opacity: o, transform: `translateY(${y}px)`, ...style}}>{children}</div>;
};

// Gõ chữ từng ký tự (mono)
const Type: React.FC<{at: number; text: string; cps?: number}> = ({at, text, cps = 2}) => {
  const f = useCurrentFrame();
  const n = Math.max(0, Math.min(text.length, Math.floor((f - at) * cps)));
  const caret = n < text.length && f >= at;
  return <span>{text.slice(0, n)}{caret ? <span style={{color: A}}>▍</span> : null}</span>;
};

const Dots: React.FC<{label: string}> = ({label}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 9, padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.10)',
    fontFamily: MONO, fontSize: 22, color: 'rgba(255,255,255,0.55)'}}>
    {['#ff5f57', '#febc2e', '#28c840'].map((c) => <span key={c} style={{width: 12, height: 12, borderRadius: 6, background: c, opacity: 0.75}} />)}
    <span style={{marginLeft: 10}}>{label}</span>
  </div>
);

const Pill: React.FC<{children: React.ReactNode; bg?: string; color?: string}> = ({children, bg = A, color = '#fff'}) => (
  <span style={{background: bg, color, borderRadius: 10, padding: '0 0.28em 0.04em', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>{children}</span>
);

// Phụ đề: hiện cả câu, nền mờ tối, 1 từ khóa tô ô màu
const Subtitle: React.FC = () => {
  const f = useCurrentFrame();
  const s = subs.find((x) => f >= x.start && f < x.end);
  if (!s) return null;
  const o = interpolate(f, [s.start, s.start + 3], [0, 1], clamp);
  let body: React.ReactNode = s.text;
  if (s.key) {
    const i = s.text.toLowerCase().indexOf(s.key.toLowerCase());
    body = <>{s.text.slice(0, i)}<Pill>{s.text.slice(i, i + s.key.length)}</Pill>{s.text.slice(i + s.key.length)}</>;
  }
  return (
    <div style={{position: 'absolute', bottom: 70, width: '100%', display: 'flex', justifyContent: 'center', opacity: o}}>
      <div style={{fontFamily: VN, fontWeight: 700, fontSize: 46, lineHeight: 1.35, color: '#fff', background: 'rgba(8,10,14,0.62)',
        padding: '8px 22px 10px', borderRadius: 14, textShadow: '0 2px 6px rgba(0,0,0,0.35)', maxWidth: '78%', textAlign: 'center'}}>{body}</div>
    </div>
  );
};

// Góc trái trên: tên series + thanh tiến trình 3 bài
const TopBar: React.FC = () => {
  const f = useCurrentFrame();
  const o = interpolate(f, [SC.S1[1], SC.S1[1] + 10], [0, 1], clamp);
  const segs = [[SC.S3[0], SC.S4[1]], [SC.S5[0], SC.S6[1]], [SC.S7[0], SC.S8[1]]];
  const cur = segs.findIndex(([a, b]) => f >= a && f < b);
  return (
    <div style={{position: 'absolute', top: 44, left: 52, opacity: o}}>
      <div style={{display: 'flex', gap: 8, marginBottom: 12}}>
        {segs.map(([a, b], i) => {
          const p = interpolate(f, [a, b], [0, 1], clamp);
          return (
            <div key={i} style={{width: 92, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.22)', overflow: 'hidden'}}>
              <div style={{width: `${p * 100}%`, height: '100%', background: A}} />
            </div>
          );
        })}
      </div>
      <div style={{...GL, borderRadius: 12, display: 'inline-block', padding: '8px 16px', fontFamily: MONO, fontWeight: 700, fontSize: 22, color: '#fff', letterSpacing: '0.04em'}}>
        KHỞI ĐỘNG GIỌNG MC{cur >= 0 ? <span style={{color: A}}>{`  ·  BÀI ${cur + 1}/3`}</span> : null}
      </div>
    </div>
  );
};

// Góc phải trên: tua nhanh
const FastTag: React.FC = () => {
  const f = useCurrentFrame();
  const r = data.fast.find(([a, b]) => f >= a && f < b);
  const s8 = f >= SC.S8[0] && f < SC.S8[1];
  if (!r && !s8) return null;
  return (
    <div style={{position: 'absolute', top: 44, right: 52, ...GL, borderRadius: 12, padding: '8px 16px', fontFamily: MONO, fontWeight: 700, fontSize: 24, color: '#fff'}}>
      <span style={{color: A}}>▶▶</span> {r ? `x${r[2]}` : 'rút gọn từ 50 giây'}
    </div>
  );
};

// Thẻ bài tập: ô số + tiêu đề + dòng mono gõ chữ
const Step: React.FC<{from: number; to: number; n: number; title: string; sub: string}> = ({from, to, n, title, sub}) => (
  <In from={from} to={to} style={{left: 70, top: 300}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 22, ...GL, padding: '22px 30px 22px 22px'}}>
      <div style={{width: 84, height: 84, borderRadius: 18, background: A, color: '#fff', fontFamily: MONO, fontWeight: 800, fontSize: 52,
        display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{n}</div>
      <div>
        <div style={{fontFamily: VN, fontWeight: 800, fontSize: 58, color: '#fff', lineHeight: 1.1}}>{title}</div>
        <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 24, color: 'rgba(255,255,255,0.7)', marginTop: 6}}><Type at={from + 8} text={sub} /></div>
      </div>
    </div>
  </In>
);

const Bar: React.FC<{v: number}> = ({v}) => (
  <div style={{height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.16)', overflow: 'hidden', marginTop: 16}}>
    <div style={{width: `${Math.min(1, v) * 100}%`, height: '100%', background: A}} />
  </div>
);

// S4 — đồng hồ thời gian thật của hơi thở
const Timer: React.FC = () => {
  const f = useCurrentFrame();
  const t = data.timer[Math.min(data.timer.length - 1, Math.max(0, f - SC.S4[0]))];
  const done = t >= 19.5;
  return (
    <In from={SC.S4[0]} to={SC.S4[1]} style={{left: 70, top: 280, width: 440}}>
      <div style={GL}>
        <Dots label="bài 1 · tập thở" />
        <div style={{padding: '18px 26px 24px'}}>
          <div style={{fontFamily: MONO, fontWeight: 800, fontSize: 112, color: '#fff', lineHeight: 1, fontVariantNumeric: 'tabular-nums'}}>
            0:{String(done ? 20 : Math.floor(t)).padStart(2, '0')}
          </div>
          <Bar v={t / 20} />
          <div style={{fontFamily: MONO, fontSize: 22, marginTop: 12, color: done ? A : 'rgba(255,255,255,0.6)'}}>{done ? '✓ đủ 20 giây' : 'mục tiêu: 20 giây'}</div>
        </div>
      </div>
    </In>
  );
};

// Thẻ ghi chú dạng dòng lệnh, mỗi dòng gõ ra ở một mốc
const Notes: React.FC<{from: number; to: number; label: string; lines: [number, string][]; side?: 'left' | 'right'; top?: number; width?: number}> = ({from, to, label, lines, side = 'right', top = 280, width = 520}) => {
  const f = useCurrentFrame();
  return (
    <In from={from} to={to} style={{[side]: 70, top, width}}>
      <div style={GL}>
        <Dots label={label} />
        <div style={{padding: '14px 24px 20px', fontFamily: MONO, fontSize: 28, lineHeight: 1.7, color: '#fff'}}>
          {lines.map(([at, s]) => f >= at ? <div key={s}><span style={{color: A}}>› </span><Type at={at} text={s} /></div> : null)}
        </div>
      </div>
    </In>
  );
};

// S6 — số đếm + lưới 30 ô
const Counter: React.FC = () => {
  const f = useCurrentFrame();
  let n = 0;
  data.counter.forEach((t, i) => { if (f >= t) n = i + 1; });
  return (
    <In from={SC.S6[0]} to={SC.S6[1]} style={{left: 70, top: 260, width: 440}}>
      <div style={GL}>
        <Dots label="bài 2 · đếm 1 → 30" />
        <div style={{padding: '14px 26px 24px'}}>
          <div style={{fontFamily: MONO, fontWeight: 800, fontSize: 120, color: '#fff', lineHeight: 1, fontVariantNumeric: 'tabular-nums'}}>
            {String(n).padStart(2, '0')}<span style={{fontSize: 40, color: 'rgba(255,255,255,0.45)'}}> / 30</span>
          </div>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 6, marginTop: 18}}>
            {Array.from({length: 30}, (_, i) => (
              <div key={i} style={{height: 18, borderRadius: 4, background: i < n ? A : 'rgba(255,255,255,0.14)'}} />
            ))}
          </div>
        </div>
      </div>
    </In>
  );
};

// S9 — checklist 3 bài
const Checklist: React.FC = () => {
  const f = useCurrentFrame();
  const items = ['tập thở', 'đếm 1 → 30', 'ngậm đũa'];
  return (
    <In from={SC.S9[0]} to={SC.S9[1]} style={{left: 70, top: 280, width: 460}}>
      <div style={GL}>
        <Dots label="đã tập xong" />
        <div style={{padding: '14px 26px 22px', fontFamily: MONO, fontSize: 34, lineHeight: 1.75}}>
          {items.map((x, i) => {
            const on = f >= K.s9[i];
            return (
              <div key={x} style={{display: 'flex', alignItems: 'center', gap: 16, color: on ? '#fff' : 'rgba(255,255,255,0.45)'}}>
                <span style={{width: 34, height: 34, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 24,
                  background: on ? A : 'transparent', border: on ? 'none' : '2px solid rgba(255,255,255,0.45)', color: '#fff'}}>{on ? '✓' : ''}</span>
                {x}
              </div>
            );
          })}
        </div>
      </div>
    </In>
  );
};

const Sfx: React.FC<{at: number; src: string; volume: number}> = ({at, src, volume}) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={60} layout="none">
    <Audio src={staticFile(`p5/${src}.wav`)} volume={volume} />
  </Sequence>
);

export const P6: React.FC = () => {
  const fr = useCurrentFrame();
  const total = data.total;
  const hookEnd = SC.S1[1];
  const s11b = data.edl.filter((p) => p.scene === 'S11')[1].from_;
  // Nhạc nhỏ: hook vừa phải, thân bài ~22 dB dưới giọng, tắt dần cuối
  const musicVol = (f: number) => interpolate(f, [0, 3, hookEnd - 6, hookEnd + 10, total - 30, total], [0, 0.3, 0.3, 0.075, 0.075, 0], clamp);
  const cards = [K.s3, SC.S4[0], SC.S4[0] + 30, K.s5, SC.S6[0], K.s7, SC.S8[0], SC.S9[0], SC.S10[0] + 40, K.cta];
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {data.edl.map((p) => (
        <Sequence key={p.i} from={p.from_} durationInFrames={p.dur}><Shot p={p} /></Sequence>
      ))}
      {/* vignette nhẹ cho tông tối */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 80% at 50% 42%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.42) 100%)'}} />

      <TopBar />
      <FastTag />

      {/* S1 hook */}
      <In from={0} to={K.s2a - 2} dy={10} style={{left: 70, top: 330}}>
        <div style={{...GL, padding: '24px 30px 28px'}}>
          <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 22, color: A, letterSpacing: '0.08em'}}>KHỞI ĐỘNG GIỌNG · 3 BÀI</div>
          <div style={{fontFamily: VN, fontWeight: 800, fontSize: 76, color: '#fff', lineHeight: 1.1, marginTop: 10}}>3 phút<br />khởi động</div>
        </div>
      </In>
      <In from={K.hookR} to={K.s2a - 2} dy={10} style={{right: 70, top: 330}}>
        <div style={{...GL, padding: '24px 30px 28px'}}>
          <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 22, color: 'rgba(255,255,255,0.6)', letterSpacing: '0.08em'}}>KẾT QUẢ</div>
          <div style={{fontFamily: VN, fontWeight: 800, fontSize: 76, color: '#fff', lineHeight: 1.1, marginTop: 10}}><Pill>3 tiếng</Pill><br />không khản</div>
        </div>
      </In>

      {/* S2 lower-third tên */}
      <In from={K.s2a} to={SC.S2[1]} style={{left: 70, top: 640}}>
        <div style={{...GL, padding: '16px 26px 18px', borderLeft: `5px solid ${A}`}}>
          <div style={{fontFamily: VN, fontWeight: 800, fontSize: 44, color: '#fff'}}>Anh Quân</div>
          <div style={{fontFamily: MONO, fontSize: 22, color: 'rgba(255,255,255,0.7)', marginTop: 4}}>
            {fr >= K.s2b ? <Type at={K.s2b} text="mục tiêu: MC năng lượng nhất VN" /> : 'MC · luyện giọng mỗi ngày'}
          </div>
        </div>
      </In>

      {/* Tiêu đề 3 bài */}
      <Step from={SC.S3[0]} to={SC.S3[1]} n={1} title="Tập thở" sub="hít bằng bụng · xì ra thật đều" />
      <Timer />
      <Notes from={SC.S4[0] + 30} to={SC.S4[1]} label="cách làm" width={600} lines={[[SC.S4[0] + 30, 'hít sâu bằng bụng'], [SC.S4[0] + 70, 'xì ra thật đều, không ngắt']]} />
      <Step from={SC.S5[0]} to={SC.S5[1]} n={2} title="Đếm 1 → 30" sub="một hơi · rõ từng số" />
      <Counter />
      <Step from={SC.S7[0]} to={SC.S7[1]} n={3} title="Ngậm đũa" sub="kẹp ngang răng · đọc chậm" />
      <Notes from={SC.S8[0]} to={SC.S8[1]} label="bài 3 · ngậm đũa" lines={[[K.s8[0], 'kẹp đũa ngang răng'], [K.s8[1], 'đọc chậm, rõ từng chữ'], [K.s8[2], 'khoảng 60 giây']]} />
      <Checklist />
      <Notes from={SC.S10[0] + 40} to={SC.S10[1]} label="mẹo nhỏ" width={500} lines={[[K.hot, 'dùng nước nóng  ✓'], [K.cold, 'nước lạnh  ✕']]} />
      <In from={K.forgot} to={s11b} style={{right: 70, top: 120}}>
        <div style={{...GL, borderRadius: 12, padding: '8px 16px', fontFamily: MONO, fontSize: 24, color: '#fff'}}>blooper 😅 quên chữ</div>
      </In>
      <In from={K.cta} to={total} style={{right: 70, top: 300}}>
        <div style={{...GL, padding: '20px 28px 24px'}}>
          <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 22, color: A, letterSpacing: '0.08em'}}>LƯU LẠI</div>
          <div style={{fontFamily: VN, fontWeight: 800, fontSize: 48, color: '#fff', lineHeight: 1.15, marginTop: 8}}>Tập 3 phút này<br />trước mỗi lần dẫn</div>
        </div>
      </In>

      <Subtitle />

      {/* Âm thanh: giọng là chính, nhạc rất nhỏ, SFX nhẹ ở vài mốc */}
      <Audio src={staticFile('p5/voice.wav')} />
      <Audio src={staticFile('p5/music.wav')} volume={musicVol} />
      <Sfx at={0} src="sfx_whoosh" volume={0.32} />
      <Sfx at={K.hookR - 2} src="sfx_swoosh" volume={0.22} />
      {cards.map((a, i) => <Sfx key={`c${i}`} at={a - 2} src="sfx_swoosh" volume={0.1} />)}
      {data.fast.map(([a], i) => <Sfx key={`f${i}`} at={a - 2} src="sfx_swoosh" volume={0.12} />)}
      <Sfx at={data.counter[29]} src="sfx_ding" volume={0.12} />
      {K.s9.map((a, i) => <Sfx key={`d${i}`} at={a} src="sfx_ding" volume={0.1} />)}
    </AbsoluteFill>
  );
};
