// 3 hướng edit để người dùng chọn (27/12/2026): 1 = MC truyền hình, 2 = Vlog tay làm, 3 = Điện ảnh / tài liệu
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {loadFont as loadVN} from '@remotion/google-fonts/BeVietnamPro';
import {loadFont as loadBarlow} from '@remotion/google-fonts/BarlowCondensed';
import {loadFont as loadHand} from '@remotion/google-fonts/PatrickHand';
import {loadFont as loadSerif} from '@remotion/google-fonts/CormorantGaramond';

const {fontFamily: VN} = loadVN('normal', {weights: ['400', '500', '600', '700', '800'], subsets: ['latin', 'vietnamese']});
const {fontFamily: BAR} = loadBarlow('normal', {weights: ['600', '700'], subsets: ['latin', 'vietnamese']});
const {fontFamily: HAND} = loadHand('normal', {weights: ['400'], subsets: ['latin', 'vietnamese']});
const {fontFamily: SERIF} = loadSerif('normal', {weights: ['300', '500', '600'], subsets: ['latin', 'vietnamese']});
loadSerif('italic', {weights: ['500', '600'], subsets: ['latin', 'vietnamese']});

type Shot = 'hook' | 'count' | 'tip';
export type LookProps = {look: number; shot: Shot};

const SUB: Record<Shot, [string, string] | null> = {
  hook: ['3 tiếng dẫn hay không?', '3 tiếng'],
  count: null,
  tip: ['sẽ sử dụng nước nóng', 'nước nóng'],
};

// ---------- nét vẽ tay (giả ngẫu nhiên cố định) ----------
const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const smooth = (pts: number[][]) => {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${pts[i][0]},${pts[i][1]} ${mx},${my}`;
  }
  const l = pts[pts.length - 1];
  return d + ` L${l[0]},${l[1]}`;
};
const handLine = (a: number[], b: number[], seed: number, j = 2.5) => {
  const r = rng(seed); const pts = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    pts.push([a[0] + (b[0] - a[0]) * t + (r() - 0.5) * j, a[1] + (b[1] - a[1]) * t + (r() - 0.5) * j]);
  }
  return smooth(pts);
};
const handEllipse = (cx: number, cy: number, rx: number, ry: number, seed: number) => {
  const r = rng(seed); const pts = [];
  for (let a = -0.5; a <= Math.PI * 2 + 0.45; a += 0.25) {
    const k = 1 + (r() - 0.5) * 0.07 + (a > Math.PI * 2 ? 0.06 : 0);
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smooth(pts);
};
const handArrow = (a: number[], c: number[], b: number[], seed: number) => {
  const r = rng(seed); const pts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, u = 1 - t;
    pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0] + (r() - 0.5) * 2, u * u * a[1] + 2 * u * t * c[1] + t * t * b[1] + (r() - 0.5) * 2]);
  }
  const ang = Math.atan2(b[1] - c[1], b[0] - c[0]);
  const h = (s: number) => [b[0] - 34 * Math.cos(ang + s), b[1] - 34 * Math.sin(ang + s)];
  return [smooth(pts), handLine(h(0.5), b, seed + 1, 1.5), handLine(h(-0.5), b, seed + 2, 1.5)];
};
const Ink: React.FC<{d: string | string[]; color: string; w?: number}> = ({d, color, w = 7}) => (
  <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
    {(Array.isArray(d) ? d : [d]).map((p, i) => <path key={i} d={p} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />)}
  </svg>
);

const Grain: React.FC<{o: number}> = ({o}) => (
  <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: o, mixBlendMode: 'overlay'}}>
    <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
    <rect width="100%" height="100%" filter="url(#g)" />
  </svg>
);

const BG: React.FC<{shot: Shot; look: number}> = ({shot, look}) => {
  const filter = look === 5 ? 'none' : look === 1 ? 'contrast(1.04) saturate(1.02)' : look === 4 ? 'sepia(0.15) saturate(1.08) contrast(0.97) brightness(1.06)' : look === 2 ? 'sepia(0.16) saturate(1.06) contrast(0.94) brightness(1.04)' : 'contrast(1.12) saturate(0.84) brightness(0.93) sepia(0.06)';
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
      <Img src={staticFile(`looks/${shot}.png`)} style={{width: '100%', height: '100%', objectFit: 'cover', filter,
        transform: `scale(${shot === 'tip' ? 1.15 : 1})`, transformOrigin: '50% 38%'}} />
      {look === 4 && <Img src={staticFile(`looks/${shot}.png`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover',
        filter: 'blur(22px) brightness(1.15) sepia(0.2)', opacity: 0.26, mixBlendMode: 'screen', transform: `scale(${shot === 'tip' ? 1.15 : 1})`, transformOrigin: '50% 38%'}} />}
    </AbsoluteFill>
  );
};

// ---------- 1. MC TRUYỀN HÌNH ----------
const NAVY = '#0B2A5B', GOLD = '#FFC629';
const L1: React.FC<{shot: Shot}> = ({shot}) => {
  const sub = SUB[shot];
  const shotCount = shot === 'count';
  const lt: Record<Shot, [string, string]> = {
    hook: ['MẸO CHO MC', '3 phút khởi động — dẫn 3 tiếng không khản'],
    count: ['BÀI 2 / 3', 'Đếm từ 1 đến 30 trong một hơi'],
    tip: ['MẸO NHỎ', 'Uống nước ấm, tránh nước lạnh trước khi dẫn'],
  };
  return (
    <>
      <div style={{position: 'absolute', top: 48, right: 64, fontFamily: BAR, fontWeight: 700, fontSize: 28, letterSpacing: '0.14em', color: '#fff',
        background: 'rgba(11,42,91,.88)', padding: '6px 16px 4px', display: shotCount ? 'none' : 'flex', alignItems: 'center', gap: 12}}>
        <span style={{width: 14, height: 14, background: GOLD, display: 'inline-block'}} />ANH QUÂN · MC
      </div>
      <div style={{position: 'absolute', left: 80, bottom: sub ? 170 : 90}}>
        <div style={{display: 'inline-block', background: NAVY, color: '#fff', fontFamily: BAR, fontWeight: 700, fontSize: 30, letterSpacing: '0.08em', padding: '6px 18px 4px'}}>{lt[shot][0]}</div>
        <div style={{display: 'flex', alignItems: 'stretch'}}>
          <div style={{width: 12, background: GOLD}} />
          <div style={{background: '#fff', color: NAVY, fontFamily: VN, fontWeight: 800, fontSize: 44, padding: '12px 28px 14px', boxShadow: '0 6px 18px rgba(0,0,0,.25)'}}>{lt[shot][1]}</div>
        </div>
      </div>
      {shot === 'count' && (
        <div style={{position: 'absolute', top: 54, right: 64, boxShadow: '0 6px 18px rgba(0,0,0,.3)'}}>
          <div style={{display: 'flex'}}>
            <div style={{background: NAVY, color: '#fff', fontFamily: BAR, fontWeight: 700, fontSize: 34, padding: '14px 18px', display: 'flex', alignItems: 'center', letterSpacing: '0.06em'}}>ĐẾM</div>
            <div style={{background: '#fff', color: NAVY, fontFamily: BAR, fontWeight: 700, fontSize: 72, lineHeight: 1, padding: '6px 20px 4px', minWidth: 150, textAlign: 'center'}}>
              14<span style={{fontSize: 34, color: '#6b7a90'}}> /30</span></div>
          </div>
          <div style={{height: 7, background: 'rgba(255,255,255,.5)'}}><div style={{width: `${(14 / 30) * 100}%`, height: '100%', background: GOLD}} /></div>
        </div>
      )}
      {sub && <Sub1 text={sub[0]} k={sub[1]} />}
    </>
  );
};
const Sub1: React.FC<{text: string; k: string}> = ({text, k}) => {
  const i = text.indexOf(k);
  return (
    <div style={{position: 'absolute', bottom: 62, width: '100%', textAlign: 'center', fontFamily: VN, fontWeight: 700, fontSize: 50, color: '#fff',
      textShadow: '0 0 2px #000, 0 2px 4px rgba(0,0,0,.85), 0 4px 16px rgba(0,0,0,.45)'}}>
      {text.slice(0, i)}<span style={{color: GOLD}}>{k}</span>{text.slice(i + k.length)}
    </div>
  );
};

// ---------- 2. VLOG TAY LÀM ----------
const PAPER = '#FBF4E4', INKC = '#232323', RED = '#D93A2B';
const Note: React.FC<{x: number; y: number; rot: number; children: React.ReactNode; w?: number; side?: 'left' | 'right'}> = ({x, y, rot, children, w, side = 'left'}) => (
  <div style={{position: 'absolute', [side]: x, top: y, width: w, transform: `rotate(${rot}deg)`, background: PAPER, padding: '30px 34px 26px',
    boxShadow: '0 10px 24px rgba(0,0,0,.22), 0 2px 4px rgba(0,0,0,.12)', fontFamily: HAND, color: INKC, borderRadius: 3}}>
    <div style={{position: 'absolute', top: -18, left: '50%', width: 150, height: 40, marginLeft: -75, background: 'rgba(226,212,178,.82)', transform: 'rotate(-4deg)',
      boxShadow: '0 1px 2px rgba(0,0,0,.08)'}} />
    {children}
  </div>
);
const Sub2: React.FC<{text: string; k: string}> = ({text, k}) => {
  const i = text.indexOf(k);
  return (
    <div style={{position: 'absolute', bottom: 70, width: '100%', textAlign: 'center', fontFamily: VN, fontWeight: 600, fontSize: 46, color: '#fff',
      textShadow: '0 2px 6px rgba(0,0,0,.6)'}}>
      {text.slice(0, i)}
      <span style={{background: 'linear-gradient(176deg, transparent 10%, #FFD93D 10%, #FFD93D 90%, transparent 90%)', color: '#1b1b1b', textShadow: 'none',
        padding: '0 .18em', borderRadius: '6px 14px 8px 12px'}}>{k}</span>
      {text.slice(i + k.length)}
    </div>
  );
};
const L2: React.FC<{shot: Shot}> = ({shot}) => {
  const sub = SUB[shot];
  return (
    <>
      {shot === 'hook' && (
        <>
          <Note x={90} y={400} rot={-3}>
            <div style={{fontSize: 80, lineHeight: 1}}>3 phút khởi động</div>
            <div style={{fontSize: 54, color: RED, marginTop: 16}}>→ dẫn 3 tiếng không khản!</div>
          </Note>
          <Ink d={handLine([126, 526], [330, 516], 7, 3)} color={RED} w={6} />
        </>
      )}
      {shot === 'count' && (
        <>
          <Note x={70} y={70} rot={-4}><div style={{fontSize: 44, lineHeight: 1}}>Bài 2/3</div></Note>
          <div style={{position: 'absolute', left: 150, top: 400, fontFamily: HAND, fontSize: 66, color: INKC, transform: 'rotate(-2deg)'}}>đếm 1 → 30</div>
          <Ink color={INKC} w={7} d={[0, 1].flatMap((g) => [
            ...[0, 1, 2, 3, 4].slice(0, 4).map((k) => handLine([170 + g * 190 + k * 32, 500], [166 + g * 190 + k * 32, 600], 20 + g * 10 + k, 3)),
            handLine([150 + g * 190, 590], [290 + g * 190, 512], 40 + g, 3),
          ]).concat([0, 1, 2, 3].map((k) => handLine([550 + k * 32, 500], [546 + k * 32, 600], 60 + k, 3)))} />
          <div style={{position: 'absolute', left: 180, top: 630, fontFamily: HAND, fontSize: 46, color: RED, transform: 'rotate(-2deg)'}}>một hơi thôi nha!</div>
          <Ink d={handEllipse(981, 494, 96, 62, 5)} color={RED} w={6} />
          <Ink d={handArrow([1260, 620], [1180, 560], [1085, 530], 9)} color={RED} w={6} />
          <div style={{position: 'absolute', left: 1240, top: 610, fontFamily: HAND, fontSize: 46, color: RED, transform: 'rotate(3deg)'}}>rõ từng số</div>
        </>
      )}
      {shot === 'tip' && (
        <>
          <Note x={110} y={230} rot={3} side="right">
            <div style={{fontSize: 60, lineHeight: 1.05}}>nước NÓNG ✓</div>
            <div style={{fontSize: 48, color: RED, marginTop: 10}}>nước lạnh ✗</div>
          </Note>
          <Ink d={handArrow([1560, 470], [1420, 560], [1300, 690], 13)} color={'#fff'} w={7} />
        </>
      )}
      {sub && <Sub2 text={sub[0]} k={sub[1]} />}
    </>
  );
};

// ---------- 3. ĐIỆN ẢNH / TÀI LIỆU ----------
const BAR_H = 138;
const caps = {fontFamily: VN, fontWeight: 500, fontSize: 19, letterSpacing: '0.42em', textTransform: 'uppercase' as const};
const L3: React.FC<{shot: Shot}> = ({shot}) => {
  const sub = SUB[shot];
  const chap: Record<Shot, string> = {hook: 'Khởi động giọng', count: 'Chương II — Đếm', tip: 'Ghi chú'};
  return (
    <>
      <AbsoluteFill style={{background: 'rgba(0,60,80,0.20)', mixBlendMode: 'soft-light'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 40% 50% at 50% 42%, rgba(255,170,110,0.16), transparent 70%)', mixBlendMode: 'soft-light'}} />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(0,0,0,.62) 0%, rgba(0,0,0,.34) 30%, rgba(0,0,0,0) 52%)'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 75% at 50% 45%, transparent 55%, rgba(0,0,0,.5) 100%)'}} />
      <Grain o={0.16} />
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: BAR_H, background: '#000'}} />
      <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: BAR_H, background: '#000'}} />
      <div style={{position: 'absolute', top: BAR_H / 2 - 12, left: 90, ...caps, color: 'rgba(255,255,255,.5)'}}>{chap[shot]}</div>
      <div style={{position: 'absolute', top: BAR_H / 2 - 12, right: 90, ...caps, color: 'rgba(255,255,255,.5)'}}>Anh Quân</div>
      {shot === 'hook' && (
        <div style={{position: 'absolute', left: 120, top: 410, color: '#fff', textShadow: '0 2px 30px rgba(0,0,0,.35)'}}>
          <div style={{...caps, color: 'rgba(255,255,255,.78)'}}>Trước mỗi lần cầm mic</div>
          <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 132, lineHeight: 1, marginTop: 18}}>Ba phút.</div>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 58, marginTop: 6, color: 'rgba(255,255,255,.9)'}}>cho ba tiếng không khản.</div>
        </div>
      )}
      {shot === 'count' && (
        <div style={{position: 'absolute', left: 130, top: 300, color: '#fff'}}>
          <div style={{fontFamily: SERIF, fontWeight: 300, fontSize: 330, lineHeight: 0.9, letterSpacing: '-0.02em'}}>14<span style={{fontSize: 90, color: 'rgba(255,255,255,.55)'}}> / 30</span></div>
          <div style={{width: 360, height: 1, background: 'rgba(255,255,255,.5)', margin: '22px 0 18px'}} />
          <div style={{...caps, color: 'rgba(255,255,255,.78)'}}>Một hơi · rõ từng số</div>
        </div>
      )}
      {shot === 'tip' && (
        <div style={{position: 'absolute', left: 120, top: 420, color: '#fff', textShadow: '0 2px 30px rgba(0,0,0,.35)'}}>
          <div style={{...caps, color: 'rgba(255,255,255,.78)'}}>Mẹo nhỏ</div>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 92, lineHeight: 1.02, marginTop: 16}}>Nước nóng,</div>
          <div style={{fontFamily: SERIF, fontWeight: 500, fontSize: 52, marginTop: 4, color: 'rgba(255,255,255,.88)'}}>không phải nước lạnh.</div>
        </div>
      )}
      {sub && (
        <div style={{position: 'absolute', bottom: BAR_H / 2 - 22, width: '100%', textAlign: 'center', fontFamily: VN, fontWeight: 400, fontSize: 36, color: 'rgba(255,255,255,.92)'}}>{sub[0]}</div>
      )}
    </>
  );
};


// ---------- 4. ĐIỆN ẢNH SÁNG (lai 3 + 2): khung điện ảnh + màu sáng ấm + nét vẽ tay ----------
const INK4 = '#2B2420', RED4 = '#C8402C';
const L4: React.FC<{shot: Shot}> = ({shot}) => {
  const sub = SUB[shot];
  const chap: Record<Shot, string> = {hook: 'Khởi động giọng', count: 'Chương II — Đếm', tip: 'Ghi chú'};
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 80% at 50% 45%, transparent 62%, rgba(60,30,10,.22) 100%)'}} />
      <Grain o={0.08} />
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: BAR_H, background: '#000'}} />
      <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: BAR_H, background: '#000'}} />
      <div style={{position: 'absolute', top: BAR_H / 2 - 12, left: 90, ...caps, color: 'rgba(255,255,255,.55)'}}>{chap[shot]}</div>
      <div style={{position: 'absolute', top: BAR_H / 2 - 12, right: 90, ...caps, color: 'rgba(255,255,255,.55)'}}>Anh Quân</div>
      {shot === 'hook' && (
        <>
          <div style={{position: 'absolute', left: 120, top: 405, color: INK4}}>
            <div style={{...caps, color: 'rgba(43,36,32,.72)'}}>Trước mỗi lần cầm mic</div>
            <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 134, lineHeight: 1, marginTop: 16}}>Ba phút.</div>
            <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 60, marginTop: 8, color: RED4}}>cho ba tiếng không khản.</div>
          </div>
          <Ink d={handLine([122, 572], [478, 560], 11, 3)} color={RED4} w={5} />
          <div style={{position: 'absolute', left: 590, top: 470, fontFamily: HAND, fontSize: 42, color: RED4, transform: 'rotate(-6deg)'}}>thật đó!</div>
        </>
      )}
      {shot === 'count' && (
        <>
          <div style={{position: 'absolute', left: 130, top: 300, color: INK4}}>
            <div style={{fontFamily: SERIF, fontWeight: 300, fontSize: 330, lineHeight: 0.9, letterSpacing: '-0.02em'}}>14<span style={{fontSize: 90, color: 'rgba(43,36,32,.5)'}}> / 30</span></div>
            <div style={{width: 360, height: 1, background: 'rgba(43,36,32,.45)', margin: '22px 0 18px'}} />
            <div style={{...caps, color: 'rgba(43,36,32,.75)'}}>Một hơi · từ 1 đến 30</div>
          </div>
          <Ink d={handEllipse(981, 494, 96, 62, 5)} color={RED4} w={5} />
          <Ink d={handArrow([1250, 640], [1180, 570], [1088, 532], 9)} color={RED4} w={5} />
          <div style={{position: 'absolute', left: 1268, top: 626, fontFamily: HAND, fontSize: 44, color: RED4, transform: 'rotate(3deg)'}}>rõ từng số</div>
        </>
      )}
      {shot === 'tip' && (
        <>
          <div style={{position: 'absolute', left: 120, top: 420, color: INK4}}>
            <div style={{...caps, color: 'rgba(43,36,32,.72)'}}>Mẹo nhỏ</div>
            <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 94, lineHeight: 1.02, marginTop: 14}}>Nước nóng,</div>
            <div style={{fontFamily: SERIF, fontWeight: 500, fontSize: 52, marginTop: 4, color: RED4}}>không phải nước lạnh.</div>
          </div>
          <Ink d={handLine([360, 627], [552, 619], 17, 2.5)} color={RED4} w={4} />
          <div style={{position: 'absolute', left: 1330, top: 400, fontFamily: HAND, fontSize: 46, color: INK4, transform: 'rotate(-4deg)'}}>bình nước ấm</div>
          <Ink d={handArrow([1420, 462], [1400, 580], [1300, 680], 13)} color={INK4} w={5} />
        </>
      )}
      {sub && <SubCine text={sub[0]} k={sub[1]} />}
    </>
  );
};
const SubCine: React.FC<{text: string; k: string}> = ({text, k}) => {
  const i = text.indexOf(k);
  return (
    <div style={{position: 'absolute', bottom: BAR_H / 2 - 24, width: '100%', textAlign: 'center', fontFamily: VN, fontWeight: 400, fontSize: 36, color: 'rgba(255,255,255,.93)'}}>
      {text.slice(0, i)}<span style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 46, color: '#FFD27A'}}>{k}</span>{text.slice(i + k.length)}
    </div>
  );
};


// ---------- 5. ĐIỆN ẢNH, MÀU GỐC (sửa theo góp ý): không filter màu, không nét vẽ tay;
// sáng tạo bằng chiều sâu (chữ sau người), ô cận cảnh kiểu tài liệu, đường chú thích mảnh ----------
const INK5 = '#1E1A17';
const L5: React.FC<{shot: Shot}> = ({shot}) => {
  const sub = SUB[shot];
  const chap: Record<Shot, string> = {hook: 'Khởi động giọng', count: 'Chương II — Đếm', tip: 'Ghi chú'};
  return (
    <>
      {shot === 'hook' && (
        <>
          <div style={{position: 'absolute', left: 128, top: 392, fontFamily: SERIF, fontWeight: 600, fontSize: 232, lineHeight: 1, color: INK5, letterSpacing: '-0.01em'}}>Ba phút.</div>
          <Img src={staticFile('looks/hook_cut.png')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />
          <div style={{position: 'absolute', left: 138, top: 380, ...caps, color: 'rgba(30,26,23,.72)'}}>Trước mỗi lần cầm mic</div>
          <div style={{position: 'absolute', left: 138, top: 640, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 50, color: INK5}}>cho ba tiếng không khản.</div>
        </>
      )}
      {shot === 'count' && (
        <>
          <div style={{position: 'absolute', left: 112, top: 196, width: 420, height: 262, overflow: 'hidden', border: '4px solid #fff', boxShadow: '0 14px 34px rgba(0,0,0,.28)'}}>
            <Img src={staticFile('looks/count.png')} style={{position: 'absolute', width: 1680, height: 945, left: -648, top: -299}} />
          </div>
          <div style={{position: 'absolute', left: 116, top: 478, ...caps, fontSize: 17, color: 'rgba(30,26,23,.62)'}}>Cận cảnh · khẩu hình</div>
          <div style={{position: 'absolute', left: 104, top: 520, fontFamily: SERIF, fontWeight: 300, fontSize: 210, lineHeight: 0.9, color: INK5}}>14<span style={{fontSize: 64, color: 'rgba(30,26,23,.5)'}}> / 30</span></div>
          <div style={{position: 'absolute', left: 116, top: 728, width: 330, height: 1, background: 'rgba(30,26,23,.4)'}} />
          <div style={{position: 'absolute', left: 116, top: 746, ...caps, color: 'rgba(30,26,23,.72)'}}>Một hơi · từ 1 đến 30</div>
        </>
      )}
      {shot === 'tip' && (
        <>
          <div style={{position: 'absolute', left: 120, top: 440, color: INK5}}>
            <div style={{...caps, color: 'rgba(30,26,23,.72)'}}>Mẹo nhỏ</div>
            <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 94, lineHeight: 1.02, marginTop: 14}}>Nước nóng,</div>
            <div style={{fontFamily: SERIF, fontWeight: 500, fontSize: 50, marginTop: 4, color: 'rgba(30,26,23,.78)'}}>không phải nước lạnh.</div>
          </div>
          <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
            <line x1={1352} y1={470} x2={1296} y2={688} stroke={INK5} strokeWidth={2} opacity={0.8} />
            <circle cx={1294} cy={692} r={6} fill={INK5} opacity={0.85} />
            <circle cx={1294} cy={692} r={14} fill="none" stroke={INK5} strokeWidth={1.5} opacity={0.5} />
          </svg>
          <div style={{position: 'absolute', left: 1290, top: 432, ...caps, fontSize: 18, color: 'rgba(30,26,23,.8)'}}>Bình nước ấm</div>
        </>
      )}
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: BAR_H, background: '#000'}} />
      <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: BAR_H, background: '#000'}} />
      <div style={{position: 'absolute', top: BAR_H / 2 - 12, left: 90, ...caps, color: 'rgba(255,255,255,.55)'}}>{chap[shot]}</div>
      <div style={{position: 'absolute', top: BAR_H / 2 - 12, right: 90, ...caps, color: 'rgba(255,255,255,.55)'}}>Anh Quân</div>
      {sub && (() => {
        const i = sub[0].indexOf(sub[1]);
        return (
          <div style={{position: 'absolute', bottom: BAR_H / 2 - 24, width: '100%', textAlign: 'center', fontFamily: VN, fontWeight: 400, fontSize: 36, color: 'rgba(255,255,255,.93)'}}>
            {sub[0].slice(0, i)}<span style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 45, color: '#fff'}}>{sub[1]}</span>{sub[0].slice(i + sub[1].length)}
          </div>
        );
      })()}
    </>
  );
};

export const Look: React.FC<LookProps> = ({look, shot}) => (
  <AbsoluteFill>
    <BG shot={shot} look={look} />
    {(look === 2 || look === 4) && <AbsoluteFill style={{background: 'rgba(255,170,90,0.07)', mixBlendMode: 'multiply'}} />}{look === 2 && <Grain o={0.1} />}
    {look === 1 ? <L1 shot={shot} /> : look === 2 ? <L2 shot={shot} /> : look === 4 ? <L4 shot={shot} /> : look === 5 ? <L5 shot={shot} /> : <L3 shot={shot} />}
  </AbsoluteFill>
);
