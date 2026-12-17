const {chromium} = require('playwright');
const path = require('path');
const BASE = 'http://127.0.0.1:8765/';
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
  for (const f of ['mock.js', 'canned.js', 'seed.js']) await ctx.addInitScript({path: path.join(__dirname, f)});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ' ' + m.text()); });
  page.on('dialog', d => d.accept());
  const shot = async n => page.screenshot({path: path.join(__dirname, 'shots', n + '.png'), fullPage: false});
  const step = async (name, fn) => { try { await fn(); console.log('OK  ', name); } catch (e) { console.log('FAIL', name, '-', e.message.split('\n')[0]); await shot('FAIL-' + name.replace(/\W+/g, '_')); } };
  const click = async sel => { await page.click(sel, {timeout: 4000}); await page.waitForTimeout(250); };
  const text = async () => page.innerText('#main');
  const go = async r => { await page.evaluate(r => { location.hash = '#' + r; }, r); await page.waitForTimeout(400); };
  const confirmYes = async () => { if (await page.isVisible('[data-act=cfYes]')) await click('[data-act=cfYes]'); };

  await page.goto(BASE + '#hom-nay');
  await page.waitForTimeout(1500);
  await step('home renders', async () => { const t = await text(); if (!/Cần ôn hôm nay/.test(t)) throw new Error(t.slice(0, 200)); await shot('01-home'); });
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
    const want = {k0001: [2, '2026-12-24'], k0002: [1, '2026-12-20'], k0003: [1, '2026-12-20'], k0004: [2, '2026-12-24']};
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
  // ---- IELTS placement L
  await go('ielts');
  await step('ielts home', async () => { const t = await text(); if (!/Đầu vào/.test(t)) throw new Error(t.slice(0, 200)); await shot('12-ielts-home'); });
  await step('ielts L placement', async () => {
    await click('[data-act=exStart]'); await page.waitForTimeout(600);
    await shot('13-ielts-L');
    await click('[data-act=exPlay]');
    const inputs = await page.$$('input[data-ans]:not([type=radio]):not([type=checkbox])'); for (const i of inputs) await i.fill('9.30');
    const radios = await page.$$('input[type=radio][value=B]'); for (const r of radios) await r.check();
    await click('[data-act=exSubmit]'); await page.waitForTimeout(500);
    const t = await text(); if (!/Kết quả/.test(t)) throw new Error(t.slice(0, 200));
    await shot('14-ielts-L-done');
  });
  await step('ielts R placement', async () => {
    await click('[data-act=exHome]'); await click('[data-act=exStart]'); await page.waitForTimeout(500);
    await shot('15-ielts-R');
    await click('[data-act=exSubmit]'); await page.waitForTimeout(400); await confirmYes(); await page.waitForTimeout(500);
    const t = await text(); if (!/Kết quả/.test(t)) throw new Error(t.slice(0, 200));
  });
  await step('ielts W2 placement', async () => {
    await click('[data-act=exHome]'); await click('[data-act=exStart]'); await page.waitForTimeout(500);
    await page.fill('#exW', 'Some people believe that '.repeat(30)); await page.waitForTimeout(200);
    await shot('16-ielts-W2');
    await click('[data-act=exSubmit]'); await page.waitForTimeout(800);
    const t = await text(); if (!/Kết quả/.test(t)) throw new Error(t.slice(0, 300));
    await shot('17-ielts-W2-done');
  });
  await step('ielts S placement', async () => {
    await click('[data-act=exHome]'); await click('[data-act=exStart]'); await page.waitForTimeout(500);
    for (let i = 0; i < 5; i++) {
      await page.fill('#exS', 'I come from Hanoi and I really love it because it is lively and full of history.');
      if (await page.isVisible('[data-act=exNextStep]')) await click('[data-act=exNextStep]'); else break;
    }
    await shot('18-ielts-S');
    await click('[data-act=exSubmit]'); await page.waitForTimeout(800);
    const t = await text(); if (!/Kết quả/.test(t)) throw new Error(t.slice(0, 300));
    const ph = await page.evaluate(() => Exam.phase('ielts')); console.log('     ielts phase after placement', ph);
    if (!ph) throw new Error('not placed');
    await shot('19-ielts-S-done');
  });
  await step('ielts W1 chart', async () => { await click('[data-act=exHome]'); await click('[data-act=exStart][data-t=W1]'); await page.waitForTimeout(600); await shot('20-ielts-W1'); await click('[data-act=exQuit]'); await confirmYes(); });
  // ---- HSK
  await go('hsk');
  await step('hsk L', async () => {
    await click('[data-act=exStart]'); await page.waitForTimeout(500);
    const radios = await page.$$('input[type=radio][value=A]'); for (const r of radios) await r.check();
    await shot('21-hsk-L');
    await click('[data-act=exSubmit]'); await page.waitForTimeout(500);
    const t = await text(); if (!/Kết quả/.test(t)) throw new Error(t.slice(0, 200));
    await shot('22-hsk-L-done');
  });
  await step('hsk W', async () => {
    await click('[data-act=exHome]'); await click('[data-act=exStart][data-t=W]'); await page.waitForTimeout(500);
    await page.fill('#exW', '我计划去旅游，已经准备好了，景色很美，非常难忘。'.repeat(5));
    await click('[data-act=exSubmit]'); await page.waitForTimeout(800);
    const t = await text(); if (!/Kết quả/.test(t)) throw new Error(t.slice(0, 200));
  });
  await step('hsk S', async () => {
    await click('[data-act=exHome]'); await click('[data-act=exStart][data-t=S]'); await page.waitForTimeout(500);
    for (let i = 0; i < 6; i++) { await page.fill('#exS', '小王每天早上都去公园跑步，他觉得很健康。'); if (await page.isVisible('[data-act=exNextStep]')) await click('[data-act=exNextStep]'); else break; }
    await shot('23-hsk-S');
    await click('[data-act=exSubmit]'); await page.waitForTimeout(800);
    const t = await text(); if (!/Kết quả/.test(t)) throw new Error(t.slice(0, 200));
    await shot('24-hsk-S-done');
  });
  await step('hsk target 5: HSK 6 phase is optional', async () => {
    await click('[data-act=exHome]');
    const r = await page.evaluate(() => [Exam.goal('hsk'), Exam.goal('ielts'), document.querySelectorAll('.phases li.opt').length, /vượt mục tiêu/.test(document.querySelector('.phases')?.innerText || '')]);
    if (r[0] !== 2 || r[1] !== 3 || r[2] !== 1 || !r[3]) throw new Error(JSON.stringify(r));
    await shot('24b-hsk-home-goal5');
  });
  await step('hsk goal phase: strict timing notice, no next-phase button', async () => {
    const r = await page.evaluate(() => {
      const keep = Store.exam;
      Store.exam = {...keep, hsk: {...keep.hsk, phase: 2}};
      UI.render(true);
      const t = document.querySelector('main')?.innerText || document.body.innerText;
      const out = [/Giai đoạn đích: làm đúng giờ/.test(t), /Cổng đích \(mục tiêu\)/.test(t), !document.querySelector('[data-act=exUp]'), /HSK 5[\s\S]*đích/.test(document.querySelector('.phases li.on')?.innerText || '')];
      Store.exam = keep; UI.render(true);
      return out;
    });
    if (r.some(x => !x)) throw new Error(JSON.stringify(r));
  });
  // ---- Tour
  await go('tour');
  await step('tour list', async () => { await shot('25-tour'); const n = await page.evaluate(() => [...Store.talks.values()].filter(t => t.kind === 'tour').length); if (n !== 4) throw new Error('seed tours ' + n); });
  await step('tour seeded open + practice Văn Miếu', async () => {
    await click('[data-act=proOpen][data-id=tvm01]'); await page.waitForTimeout(300); await shot('25b-tour-vm-edit');
    await click('[data-act=proBack]'); await confirmYes();
  });
  await step('tour new + draft + practice', async () => {
    await click('[data-act=proNew]');
    await page.fill('[data-f=title]', 'Văn Miếu – Quốc Tử Giám');
    await click('[data-act=proDraft]'); await page.waitForTimeout(600);
    await shot('26-tour-edit');
    await click('[data-act=proSuggest]'); await page.waitForTimeout(400);
    await click('[data-act=proSugCmp]');
    await click('[data-act=proVerify]'); await page.waitForTimeout(400);
    await click('[data-act=proSave]'); await page.waitForTimeout(300);
    await click('[data-act=proPractice]'); await page.waitForTimeout(300);
    for (let i = 0; i < 6; i++) { await page.fill('#proAns', 'Good morning everyone, welcome to the Temple of Literature, built in 1070 under the Ly dynasty.'); if (await page.isVisible('[data-act=proNext]')) await click('[data-act=proNext]'); else break; }
    await shot('27-tour-practice');
    await click('[data-act=proGrade]'); await page.waitForTimeout(800);
    const t = await text(); if (!/Kết quả/.test(t)) throw new Error(t.slice(0, 300));
    await shot('28-tour-result');
    const st = await page.evaluate(() => [...Store.talks.values()].map(t => [t.title, t.st, t.due]));
    console.log('     talks', JSON.stringify(st));
  });
  // ---- MC
  await go('mc');
  await step('mc tabs', async () => { await shot('29-mc'); await click('[data-act=proTab][data-t=mcsit]'); await click('[data-act=proNew][data-kind=mcsit]');
    await page.fill('[data-f=title]', 'Micro tắt giữa chừng'); await page.fill('[data-f="secs.sign.s"]', 'Đang phát biểu thì micro tắt.');
    await click('[data-act=proPractice]'); await page.waitForTimeout(300);
    await page.fill('#proAns', 'Ladies and gentlemen, it seems we have a small technical issue. Please bear with us for a moment while our team fixes it.');
    await page.dispatchEvent('#proAns', 'input');
    await click('[data-act=proGrade]'); await page.waitForTimeout(800);
    const t = await text(); if (!/Kết quả/.test(t)) throw new Error(t.slice(0, 300)); await shot('30-mc-sit-result'); });
  // ---- Đánh giá + Cài đặt
  await go('danh-gia');
  await step('stats', async () => { await page.waitForTimeout(400); await shot('31-stats'); await click('[data-act=coach]'); await page.waitForTimeout(400); });
  await go('cai-dat');
  await step('settings + calendar sync', async () => {
    await shot('32-settings');
    await page.check('#sCal'); await page.fill('#sTime', '20:30');
    await click('form[data-form=settings] > .row button'); await page.waitForTimeout(1500);
    const calls = await page.evaluate(() => __calls.filter(c => c[0] === 'mcp'));
    console.log('     mcp calls', calls.length, JSON.stringify(calls.slice(0, 2)).slice(0, 600));
    if (!calls.length) throw new Error('no calendar calls');
  });
  await step('backup', async () => { await click('[data-act=backup]'); await page.waitForTimeout(400); const c = await page.evaluate(() => __calls.filter(c => c[0] === 'download')); if (!c.length) throw new Error('no download'); });
  await go('hom-nay');
  await step('home after', async () => { await page.waitForTimeout(400); await shot('33-home-after'); });
  // mobile
  const m = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 1, isMobile: true, hasTouch: true});
  for (const f of ['mock.js', 'canned.js', 'seed.js']) await m.addInitScript({path: path.join(__dirname, f)});
  const mp = await m.newPage(); mp.on('pageerror', e => errors.push('MOBILE ' + e.message));
  await mp.goto(BASE + '#hom-nay'); await mp.waitForTimeout(1500); await mp.screenshot({path: path.join(__dirname, 'shots', '40-mobile-home.png'), fullPage: true});
  await mp.evaluate(() => { location.hash = '#kho'; }); await mp.waitForTimeout(500); await mp.screenshot({path: path.join(__dirname, 'shots', '41-mobile-kho.png')});
  await mp.evaluate(() => { location.hash = '#on-tap'; }); await mp.waitForTimeout(500); await mp.click('[data-act=rvStart][data-mode=due]'); await mp.waitForTimeout(400); await mp.screenshot({path: path.join(__dirname, 'shots', '42-mobile-review.png')});
  console.log('\nERRORS:', errors.length ? '\n' + [...new Set(errors)].join('\n') : 'none');
  console.log('AI calls:', JSON.stringify(await page.evaluate(() => __calls.filter(c => c[0] === 'json').map(c => c[1] + ':' + c[2] + (c[3] ? ':web' : '')))));
  await browser.close();
})();
