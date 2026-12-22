import React from 'react';
import {Composition} from 'remotion';
import {Tap3} from './Tap3';
import {TONG, FPS} from './thoigian';
export const Root: React.FC = () => (
  <Composition id="Tap3" component={Tap3} durationInFrames={TONG} fps={FPS} width={1080} height={1920} />
);
