import React from 'react';
import {Composition, AbsoluteFill, Sequence} from 'remotion';
import {P2} from './P2';
import {P3} from './P3';
import d3 from './p3-edl.json';
import data from './p2-edl.json';
import {TimestampCaption, HookStack, TypewriterTitle, KeywordPop, StrikeSwap, BigHook, AestheticWord} from './VlogStyles';
const Bg: React.FC<{src: string; children: React.ReactNode}> = ({src, children}) => (
  <AbsoluteFill style={{background: src.includes('v1') ? 'linear-gradient(#1b2a2e,#0b0f12)' : 'linear-gradient(#8a9bb0,#c9a98a)'}}>{children}</AbsoluteFill>
);
const demos: Record<string, React.FC> = {
  Timestamp: () => <Bg src="bg_v5.jpg"><TimestampCaption time="08:30" label="Tới công ty" /></Bg>,
  HookStack: () => <Bg src="bg_v5.jpg"><HookStack lines={['12 hours', 'Vừa tập', 'Vừa học', 'Vừa làm']} sparkles /></Bg>,
  Typewriter: () => <Bg src="bg_v5.jpg"><TypewriterTitle title="Daily Vlog" subtitle="30 ngày tập dậy sớm đón Tết" /></Bg>,
  Keyword: () => <Bg src="bg_v4.jpg"><KeywordPop top={[{text: 'Mình', frame: 0}, {text: 'chỉ là', frame: 4}]} bottom={[{text: 'Bình', frame: 8}, {text: 'thường', frame: 12}]} /></Bg>,
  Strike: () => <Bg src="bg_v4.jpg"><StrikeSwap label="Chị Trúc Anh:" from="hình tượng hoàn hảo" to="1 cô gái bình thường" /></Bg>,
  BigHook: () => <Bg src="bg_v1.jpg"><BigHook line1="VISUAL" line2="HOOK" variant="outline" /></Bg>,
  Aesthetic: () => <Bg src="bg_v3.jpg"><AestheticWord word="studyyyyy" deco="˚₊‧ ✧ 📚 ☕ ✧ ‧₊˚" /></Bg>,
};
const Reel: React.FC = () => <>{Object.values(demos).map((C, i) => <Sequence key={i} from={i * 50} durationInFrames={50}><C /></Sequence>)}</>;
export const Root = () => <><Composition id="P3" component={P3} durationInFrames={d3.total} fps={30} width={1920} height={1080} /><Composition id="P2" component={P2} durationInFrames={data.total} fps={30} width={1080} height={1920} /><Composition id="Reel" component={Reel} durationInFrames={350} fps={30} width={1080} height={1920} />{Object.entries(demos).map(([id, C]) => <Composition key={id} id={id} component={C} durationInFrames={60} fps={30} width={1080} height={1920} />)}</>;
