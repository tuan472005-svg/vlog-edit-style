import {bundle} from '@remotion/bundler';
import {selectComposition, renderStill} from '@remotion/renderer';
import path from 'path';
const frames = process.argv.slice(2).map(Number);
const serveUrl = process.env.BUNDLE || await bundle({entryPoint: path.resolve('src/index.ts')});
console.log('BUNDLE', serveUrl);
const comp = await selectComposition({serveUrl, id: process.env.COMP || 'Tap2', browserExecutable: '/opt/pw-browsers/chromium'});
console.log('dur', comp.durationInFrames);
for (const f of frames) {
  await renderStill({composition: comp, serveUrl, output: `out/st_${f}.png`, frame: f, browserExecutable: '/opt/pw-browsers/chromium', scale: 0.5});
  console.log('ok', f);
}
