// node shot.js <html#hash> <w> <h> <out.png> [scale]
const { chromium } = require('playwright');
(async () => {
  const [u, w, h, out, sc] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(sc || 2) });
  await p.goto('file://' + require('path').resolve(u.split('#')[0]) + (u.includes('#') ? '#' + u.split('#')[1] : ''));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const ok = await p.evaluate(() => ['Be Vietnam Pro', 'Baloo 2', 'Montserrat'].map(f => f + ':' + document.fonts.check(`800 20px "${f}"`)).join(' '));
  await p.screenshot({ path: out, omitBackground: true });
  console.log(out, ok);
  await b.close();
})();
