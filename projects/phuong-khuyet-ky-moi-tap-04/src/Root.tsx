import React from 'react';
import {Composition} from 'remotion';
import {Tap4} from './Tap4';
import {TONG, FPS} from './thoigian';
export const Root: React.FC = () => (
  <Composition id="Tap4" component={Tap4} durationInFrames={TONG} fps={FPS} width={1080} height={1920} />
);
