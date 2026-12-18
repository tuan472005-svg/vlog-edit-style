const {chromium} = require('playwright');
const path = require('path');
const BASE = 'http://127.0.0.1:8766/';
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
  for (const f of ['mock.js', 'canned.js', 'seed16.js']) await ctx.addInitScript({path: path.join(__dirname, f)});
  const page = await ctx.newPage();
  const errors = [], reqs = [];
  page.on('request', r => reqs.push(r.url()));
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ' ' + m.text()); });
  page.on('dialog', d => d.accept());
  const shot = async n => page.screenshot({path: path.join(__dirname, 'shots16', n + '.png'), fullPage: false});
  const step = async (name, fn) => { try { await fn(); console.log('OK  ', name); } catch (e) { console.log('FAIL', name, '-', e.message.split('\n')[0]); await shot('FAIL-' + name.replace(/\W+/g, '_')); } };
  const click = async sel => { await page.click(sel, {timeout: 4000}); await page.waitForTimeout(250); };
  const text = async () => page.innerText('#main');
  const go = async r => { await page.evaluate(r => { location.hash = '#' + r; }, r); await page.waitForTimeout(400); };
  const confirmYes = async () => { if (await page.isVisible('[data-act=cfYes]')) await click('[data-act=cfYes]'); };

  await page.goto(BASE + '#hom-nay');
  await page.waitForTimeout(1500);
  await step('home renders', async () => { const t = await text(); if (!/Cần ôn hôm nay/.test(t)) throw new Error(t.slice(0, 200)); await shot('01-home'); });
  await step('lean start: no exam/tour code, classifier not loaded yet', async () => {
    const r = await page.evaluate(() => [typeof Exam, typeof Pro, typeof EXAMS, document.querySelectorAll('#nav a').length, Object.keys(MODS).join()]);
    if (r[0] !== 'undefined' || r[1] !== 'undefined' || r[2] !== 'undefined' || r[3] !== 6 || r[4] !== 'kho') throw new Error(JSON.stringify(r));
    if (reqs.some(u => /rules\.json|exam\.js|pro\.js/.test(u))) throw new Error('loaded at start: ' + reqs.filter(u => /rules|exam|pro/.test(u)).join());
    const t = await text(); if (!/chưa liên kết/.test(t) || !(await page.isVisible('[data-act=calLink]'))) throw new Error('no calendar link button');
  });
  await step('status saved', async () => { const s = await page.innerText('#status'); if (!/Đã lưu/.test(s)) throw new Error(s); });
  let N0 = 0;
  await step('quick add', async () => {
    N0 = await page.evaluate(() => Store.cards.size);
    await page.fill('#qx', "I'm swamped with work"); await page.fill('#qv', 'Mình ngập đầu trong công việc');
    await click('form[data-form=quick] button'); await page.waitForTimeout(500);
    const n = await page.evaluate(() => Store.cards.size); if (n !== N0 + 1) throw new Error('cards ' + n + ' vs ' + N0);
    const t = await page.innerText('#toast'); if (!/Đã lưu vào mục/.test(t)) throw new Error(t);
  });
  await step('quick add duplicate blocked', async () => {
    await page.fill('#qx', "I'm swamped with work"); await page.fill('#qv', 'x'); await click('form[data-form=quick] button');
    const n = await page.evaluate(() => Store.cards.size); if (n !== N0 + 1) throw new Error('cards ' + n + ' vs ' + N0);
  });
  // ---- review
  await go('on-tap');
  await step('review setup', async () => { const t = await text(); if (!/thẻ đến hạn/.test(t)) throw new Error(t.slice(0, 300)); await shot('02-review-setup'); });
  await step('review due run', async () => {
    await page.evaluate(() => Store.saveSettings({failMode: 'back1'})); await page.waitForTimeout(200);
    await click('[data-act=rvStart][data-mode=due]');
    for (let guard = 0; guard < 30; guard++) {
      const st = await page.evaluate(() => UI.state.rv.phase); if (st !== 'run') break;
      const cur = await page.evaluate(() => { const it = Review.cur(); const c = Store.get(it.id); return {id: c.id, x: c.x, kind: it.kind, step: it.step, rd: c.rd, st: c.st, res: !!UI.state.rv.res}; });
      if (cur.res) { await click('#rvGo'); continue; }
      if (guard === 0) await shot('03-review-card');
      // answer: correct except first attempt at k0002 (fail on purpose)
      const failIt = ['k0002', 'k0004'].includes(cur.id) && !(await page.evaluate(id => UI.state.rv.log.some(l => l.id === id), cur.id));
      await page.fill('#rvAns', failIt ? 'something else entirely' : cur.x.replace(/\[.*?\]/g, 'tech'));
      await click('#rvGo'); await page.waitForTimeout(300);
      if (guard === 0) await shot('04-review-result');
      const r = await page.evaluate(() => UI.state.rv.res);
      if (r && r.pass === null) await click('[data-act=rvSelf][data-v="1"]');
    }
    const ph = await page.evaluate(() => UI.state.rv.phase); if (ph !== 'done') throw new Error('phase ' + ph);
    await shot('05-review-done');
    const s = await page.evaluate(() => ['k0001', 'k0002', 'k0003', 'k0004'].map(id => { const c = Store.get(id); return [id, c.st, c.due, c.rd || 0, c.lp || 0]; }));
    console.log('     states', JSON.stringify(s));
    const want = await page.evaluate(() => ({k0001: [2, addDays(today(), 7)], k0002: [1, addDays(today(), 3)], k0003: [1, addDays(today(), 3)], k0004: [2, addDays(today(), 7)]}));
    for (const [id, st, due] of s) if (want[id][0] !== st || want[id][1] !== due) throw new Error(`${id} st ${st} due ${due}, want ${want[id]}`);
    const txt = await page.innerText('#main'); if (/quay về L1/.test(txt)) throw new Error('text still says quay về L1');
  });
  await step('review new run', async () => {
    await click('[data-act=rvBack]');
    await click('[data-act=rvStart][data-mode=new]');
    for (let g = 0; g < 50; g++) {
      const ph = await page.evaluate(() => UI.state.rv.phase); if (ph !== 'run') break;
      const cur = await page.evaluate(() => { const it = Review.cur(); const c = Store.get(it.id); return {x: c.x, step: it.step, p: c.p || '', res: !!UI.state.rv.res}; });
      if (cur.step === 'show' || cur.res) { await click('#rvGo'); continue; }
      await page.fill('#rvAns', cur.x); await click('#rvGo'); await page.waitForTimeout(200);
      const r = await page.evaluate(() => UI.state.rv.res); if (r && r.pass === null) await click('[data-act=rvSelf][data-v="1"]');
    }
    const n = await page.evaluate(() => learnedToday()); console.log('     learned today', n);
    if (n < 5) throw new Error('learned ' + n);
  });
  await step('hot snapshot/restore mid-review', async () => {
    await click('[data-act=rvBack]'); await click('[data-act=rvStart][data-mode=free]').catch(() => {});
    const ph0 = await page.evaluate(() => UI.state.rv?.phase);
    const d = await page.evaluate(() => window.__snapFn());
    if (!d || !d.s) throw new Error('no snapshot');
    await page.evaluate(() => { UI.state.rv = null; location.hash = '#kho'; }); await page.waitForTimeout(400);
    await page.evaluate(d => window.__readyCb(d), d); await page.waitForTimeout(500);
    const r = await page.evaluate(() => [UI.route, UI.state.rv?.phase]);
    if (r[0] !== 'on-tap' || r[1] !== ph0) throw new Error(JSON.stringify(r) + ' vs ' + ph0);
    await page.evaluate(() => { if (UI.state.rv) UI.state.rv.phase = 'setup'; });
  });
  // ---- kho
  await go('kho');
  await step('kho grid', async () => { const t = await text(); if (!/16 mục/.test(t)) throw new Error(t.slice(0, 100)); await shot('06-kho'); });
  await step('kho topic + edit', async () => {
    await click('[data-act=kTopic][data-t="7"]'); await shot('07-kho-topic');
    await click('.list [data-act=cardEdit]'); await page.waitForTimeout(300);
    if (await page.isHidden('#modal')) throw new Error('modal not open');
    await shot('08-card-modal');
    await click('form[data-form=card] button[type=submit]:not([name])');
    if (!(await page.isHidden('#modal'))) throw new Error('modal still open');
  });
  await step('kho new card + AI', async () => {
    await click('[data-act=cardNew]');
    await page.fill('#fx', 'snowed under'); await page.fill('#fv', 'bận ngập đầu'); await page.waitForTimeout(400);
    await click('[data-act=cardAI]'); await page.waitForTimeout(400);
    const t = await page.innerText('#fai'); if (!/Gợi ý của AI/.test(t)) throw new Error(t);
    await click('[data-act=close]');
  });
  await step('kho search', async () => { await page.fill('#kq', 'coffee'); await page.waitForTimeout(600); await shot('09-kho-search'); });
  // ---- chat
  await go('hoi-thoai');
  await step('chat flow', async () => {
    await click('form[data-form=chat] button'); await page.waitForTimeout(400);
    for (const m of ['I want order a coffee', 'Large please', 'No sugar, thanks']) { await page.fill('#chatIn', m); await page.keyboard.press('Enter'); await page.waitForTimeout(300); }
    await shot('10-chat');
    await click('[data-act=chatEnd]'); await page.waitForTimeout(500);
    const t = await text(); if (!/Kết quả hội thoại/.test(t)) throw new Error(t.slice(0, 200));
    await shot('11-chat-result');
    await click('[data-act=chatCardAll]');
  });
  // ---- Đánh giá + Cài đặt
  await go('danh-gia');
  await step('stats', async () => { await page.waitForTimeout(400); await shot('31-stats'); await click('[data-act=coach]'); await page.waitForTimeout(400); });
  await go('cai-dat');
  await step('calendar: reviews auto-sync, app counts it as linked; link button re-checks', async () => {
    await go('hom-nay');
    const calls = await page.evaluate(() => __calls.filter(c => c[0] === 'mcp'));
    const ev = calls.find(c => c[2] === 'create_event')?.[3];
    if (!ev) throw new Error('no event created after reviews');
    for (const k of ['summary', 'description', 'startTime', 'endTime', 'timeZone']) if (!ev[k]) throw new Error('event missing ' + k);
    if (!/^Super TA · Ôn \d+ thẻ/.test(ev.summary) || !/lùi 1 bậc/.test(ev.description)) throw new Error(ev.summary + ' | ' + ev.description.slice(-120));
    console.log('     first event', JSON.stringify({summary: ev.summary, start: ev.startTime, end: ev.endTime, tz: ev.timeZone}));
    const st = await page.evaluate(() => [Store.settings.calLinked === today(), Store.settings.calOn, Object.values(Store.calmap).filter(Boolean).length]);
    if (!st[0] || !st[1] || !st[2]) throw new Error(JSON.stringify(st));
    const t = await text(); if (!/đã liên kết/.test(t)) throw new Error('home does not show linked');
    await shot('32-home-linked');
    const n0 = calls.length; await page.evaluate(() => Cal.link()); await page.waitForTimeout(800);
    const tools = await page.evaluate(n0 => __calls.filter(c => c[0] === 'mcp').slice(n0).map(c => c[2]), n0);
    if (tools[0] !== 'list_calendars') throw new Error(JSON.stringify(tools));
  });
  await step('calendar: settings shows linked, manual sync, finishing a review updates the day', async () => {
    await go('cai-dat'); await shot('33-settings');
    const t = await text(); if (!/Đã liên kết/.test(t)) throw new Error('settings not linked');
    await click('[data-act=calSync]'); await page.waitForTimeout(600);
    const toast = await page.innerText('#toast'); if (!/Google Calendar/.test(toast)) throw new Error(toast);
    const k0 = await page.evaluate(() => __calls.length);
    await page.fill('#sTime', '20:30'); await click('form[data-form=settings] > .row button'); await page.waitForTimeout(1200);
    const upd = await page.evaluate(k0 => __calls.slice(k0).filter(c => c[0] === 'mcp' && c[2] === 'update_event').map(c => c[3].startTime), k0);
    if (!upd.length || !upd.every(x => /T20:30:00$/.test(x))) throw new Error('time change not pushed: ' + JSON.stringify(upd.slice(0, 3)));
  });
  await step('backup', async () => { await click('[data-act=backup]'); await page.waitForTimeout(400); const c = await page.evaluate(() => __calls.filter(c => c[0] === 'download')); if (!c.length) throw new Error('no download'); });
  await go('hom-nay');
  await step('home after', async () => { await page.waitForTimeout(400); await shot('34-home-after'); });
  // mobile
  const m = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 1, isMobile: true, hasTouch: true});
  for (const f of ['mock.js', 'canned.js', 'seed16.js']) await m.addInitScript({path: path.join(__dirname, f)});
  const mp = await m.newPage(); mp.on('pageerror', e => errors.push('MOBILE ' + e.message));
  await mp.goto(BASE + '#hom-nay'); await mp.waitForTimeout(1500); await mp.screenshot({path: path.join(__dirname, 'shots16', '40-mobile-home.png'), fullPage: true});
  await mp.evaluate(() => { location.hash = '#kho'; }); await mp.waitForTimeout(500); await mp.screenshot({path: path.join(__dirname, 'shots16', '41-mobile-kho.png')});
  await mp.evaluate(() => { location.hash = '#on-tap'; }); await mp.waitForTimeout(500); await mp.click('[data-act=rvStart][data-mode=due]'); await mp.waitForTimeout(400); await mp.screenshot({path: path.join(__dirname, 'shots16', '42-mobile-review.png')});
  console.log('\nERRORS:', errors.length ? '\n' + [...new Set(errors)].join('\n') : 'none');
  console.log('AI calls:', JSON.stringify(await page.evaluate(() => __calls.filter(c => c[0] === 'json').map(c => c[1] + ':' + c[2] + (c[3] ? ':web' : '')))));
  await browser.close();
})();
