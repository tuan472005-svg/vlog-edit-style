import React from 'react';
import {Composition} from 'remotion';
import {Tap2} from './Tap2';
import {TONG, FPS} from './thoigian';
export const Root: React.FC = () => (
  <Composition id="Tap2" component={Tap2} durationInFrames={TONG} fps={FPS} width={1080} height={1920} />
);
