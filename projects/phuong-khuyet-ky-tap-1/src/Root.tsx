import React from 'react';
import {Composition} from 'remotion';
import {Tap1} from './Tap1';
import {TONG, FPS} from './thoigian';
export const Root: React.FC = () => (
  <Composition id="Tap1" component={Tap1} durationInFrames={TONG} fps={FPS} width={1080} height={1920} />
);
