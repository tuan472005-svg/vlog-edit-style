const {chromium} = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport: {width: 1080, height: 1920}, deviceScaleFactor: 1});
  await p.goto('file://' + __dirname + '/frames.html'); await p.waitForTimeout(2500);
  await p.evaluate(() => document.fonts.ready);
  for (const id of ['f1', 'f2']) await (await p.$('#' + id)).screenshot({path: __dirname + '/storyboard-' + (id === 'f1' ? '1-mc-quang-tri-2027' : '2-tour-van-mieu') + '.png'});
  await b.close();
})();
