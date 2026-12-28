// End-to-end check of the HSK app with a mocked window.claude (db, AI, Google Calendar, tts, dictation)
const {chromium} = require('playwright');
const path = require('path');
const fs = require('fs');
const BASE = 'http://127.0.0.1:8768/';
const SHOTS = path.join(__dirname, 'shotshsk');
fs.mkdirSync(SHOTS, {recursive: true});
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
  for (const f of ['mock.js', 'canned.js', 'cannedhsk.js']) await ctx.addInitScript({path: path.join(__dirname, f)});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ' ' + m.text()); });
  let fails = 0;
  const shot = async n => page.screenshot({path: path.join(SHOTS, n + '.png'), fullPage: false});
  const step = async (name, fn) => { try { await fn(); console.log('OK  ', name); } catch (e) { fails++; console.log('FAIL', name, '-', e.message.split('\n')[0]); await shot('FAIL-' + name.replace(/\W+/g, '_')); } };
  const click = async sel => { await page.click(sel, {timeout: 4000}); await page.waitForTimeout(150); };
  const text = async () => page.innerText('#main');
  const go = async r => { await page.evaluate(r => { location.hash = '#' + r; }, r); await page.waitForTimeout(350); };
  const confirmYes = async () => { await page.waitForSelector('[data-act=cfYes]', {timeout: 3000}); await click('[data-act=cfYes]'); };
  const ev = (f, a) => page.evaluate(f, a);
  let today = '';
  const plus = n => { const d = new Date(today + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const mcp = () => ev(() => __calls.filter(c => c[0] === 'mcp').map(c => [c[2], c[3]]));
  const waitFor = async (f, arg, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f, arg)) return true; await page.waitForTimeout(100); } throw new Error('timeout waiting ' + f.toString().slice(0, 80)); };
  const runStep = () => ev(() => UI.state.run?.step);
  /* answer the current question (right or wrong) through the real buttons, then press Tiếp */
  const solve = async (good = true) => {
    const it = await ev(() => { const q = curQ(); const x = Q.cur(q); return {t: x.t, ans: x.ans, words: x.words, n: x.opts?.length}; });
    if (it.t === 'order') {
      let seq = [];
      if (good) { let rest = it.ans[0]; const used = new Set(); while (rest) { const k = it.words.findIndex((w, j) => !used.has(j) && rest.startsWith(w)); if (k < 0) throw new Error('cannot build ' + it.ans[0]); used.add(k); seq.push(k); rest = rest.slice(it.words[k].length); } }
      else seq = it.words.map((w, j) => j).reverse();
      if (!good && it.words.slice().reverse().join('') === it.ans[0]) seq = [seq[1], seq[0], ...seq.slice(2)];
      for (const k of seq) await click(`[data-act=qTile][data-k="${k}"]`);
      await click('[data-act=qOrder]');
    } else if (it.t === 'open') {
      await page.fill('#qOpen', good ? '我叫小王。' : 'abc');
      await click('[data-act=qOpenSubmit]');
      await waitFor(() => !!curQ()?.ans);
    } else {
      const k = good ? it.ans : (it.ans + 1) % it.n;
      await click(`[data-act=qPick][data-k="${k}"]`);
    }
    await click('#qNextBtn');
  };
  /* đi hết phần từ mới: các nhóm học → kiểm tra nhóm → vòng tổng hợp */
  const finishWords = async () => { const seen = []; for (let i = 0; i < 200; i++) { const st = await ev(() => [UI.state.run?.step, UI.state.run?.qk]); if (st[0] === 'learn') { await click('[data-act=learnNext]'); continue; } if (st[0] !== 'quiz') break; seen.push(st[1]); await solve(true); } return [...new Set(seen)]; };
  const solveAll = async (good = true, max = 80, only = '') => { let n = 0; while (n < max && await ev(only => { const q = curQ(); return !!q && !q.done && (!only || UI.state.run?.step === only); }, only)) { await solve(typeof good === 'function' ? good(n) : good); n++; } return n; };

  await page.goto(BASE + '#hom-nay');
  await page.waitForTimeout(1500);
  today = await ev(() => today());

  await step('home renders (fresh account, pronunciation phase)', async () => {
    const t = await text();
    if (!/Giai đoạn phát âm/.test(t) || !/Phát âm · Bài 1\/8/.test(t)) throw new Error(t.slice(0, 300));
    const r = await ev(() => [document.querySelectorAll('#nav a').length, typeof Plan, typeof Ready, typeof Words]);
    if (r.join() !== '6,object,object,object') throw new Error(JSON.stringify(r));
    if (!(await page.isVisible('.hero [data-act=calLink]'))) throw new Error('no calendar link button');
    await shot('01-home-fresh');
  });

  await step('calendar link', async () => {
    await click('.hero [data-act=calLink]');
    await waitFor(() => !!Store.settings.calLinked);
    const c = await mcp(); if (!c.some(x => x[0] === 'list_calendars')) throw new Error(JSON.stringify(c));
  });

  await step('pronunciation lesson 1 pass', async () => {
    await click('.hero [data-act=runStart]');
    await waitFor(() => UI.route === 'hoc' && UI.state.run?.step === 'read');
    const t = await text(); if (!/Thanh điệu/.test(t)) throw new Error(t.slice(0, 200));
    await shot('02-pin-read');
    await click('[data-act=pinGo]');
    await shot('03-pin-quiz');
    const n = await solveAll(true);
    if (n !== 14) throw new Error('pin items ' + n);
    await waitFor(() => UI.state.run?.step === 'res');
    const r = await text(); if (!/ĐẠT/.test(r) || /CHƯA ĐẠT/.test(r)) throw new Error(r.slice(0, 300));
    if (await ev(() => Store.hsk.pin?.n) !== 1) throw new Error('pin.n');
    await shot('04-pin-res');
  });

  await step('pronunciation lesson 2 fail → retry offered, stays locked', async () => {
    await go('hom-nay');
    await click('.hero [data-act=runStart]');
    await click('[data-act=pinGo]');
    await solveAll(false, 12);
    await waitFor(() => UI.state.run?.step === 'res');
    const r = await text(); if (!/CHƯA ĐẠT/.test(r) || !(await page.isVisible('[data-act=pinAgain]'))) throw new Error(r.slice(0, 300));
    if (!/Phương hướng/.test(r)) throw new Error('no direction');
    if (await ev(() => Store.hsk.pin?.n) !== 1) throw new Error('pin.n changed');
    await shot('05-pin-fail');
  });

  await step('skip pronunciation from settings → HSK1', async () => {
    await go('cai-dat');
    await click('[data-act=skipPin]'); await confirmYes();
    await waitFor(() => Plan.ph() === 1 && Words.has(1));
    await go('hom-nay');
    const t = await text(); if (!/HSK1 · Bài học mới/.test(t) || !/8 từ mới/.test(t)) throw new Error(t.slice(0, 400));
    await shot('06-home-hsk1');
  });

  let lessonWords = [];
  await step('lesson: learn 8 words with AI examples', async () => {
    await click('.hero [data-act=runStart]');
    await waitFor(() => UI.state.run?.step === 'learn');
    await waitFor(() => Object.keys(UI.state.run.ex || {}).length > 0);
    await page.waitForTimeout(200);
    const t = await text(); if (!/我学你。/.test(t) || !/Hán Việt: nễ/.test(t)) throw new Error(t.slice(0, 400));
    lessonWords = await ev(() => UI.state.run.words.map(no => Words.get(no).x));
    if (lessonWords.slice(0, 3).join() !== '你,好,你好') throw new Error(lessonWords.join());
    await shot('07-learn');
    const b = await ev(() => UI.state.run.bounds); if (JSON.stringify(b) !== '[[0,4],[4,8]]') throw new Error('groups ' + JSON.stringify(b));
    for (let i = 0; i < 3; i++) await click('[data-act=learnNext]');
    if (!/Luyện nhóm 1/.test(await text())) throw new Error('no group practice button');
    await click('[data-act=learnNext]');
    if (await runStep() !== 'quiz' || await ev(() => UI.state.run.q.items.length) !== 8) throw new Error('group quiz ' + await ev(() => UI.state.run.q?.items.length));
  });

  await step('lesson quiz: wrong answer is asked again (master mode)', async () => {
    const n0 = await ev(() => UI.state.run.q.order.length);
    await solve(false);
    const n1 = await ev(() => UI.state.run.q.order.length);
    if (n1 !== n0 + 1) throw new Error(`order ${n0} → ${n1}`);
    await shot('08-quiz');
    const kinds = await finishWords();
    if (kinds.join() !== 'batch,mix') throw new Error('rounds ' + kinds.join());
    await waitFor(() => UI.state.run?.step === 'gram' && UI.state.run.gphase === 'exp');
    const cards = await ev(() => Store.live().filter(c => c.k === 'w').map(c => [c.x, c.st, c.due]));
    if (cards.length !== 8 || !cards.every(c => c[1] === 1 && c[2] === plus(3))) throw new Error(JSON.stringify(cards));
    const acc = await ev(() => UI.state.run.acc); if (acc >= 100) throw new Error('acc ' + acc);
  });

  await step('lesson grammar: AI explanation + practice', async () => {
    const t = await text(); if (!/Chủ ngữ \+ 是 \+ Danh từ/.test(t)) throw new Error(t.slice(0, 300));
    const ng = await ev(() => UI.state.run.grams.length); if (ng !== 2) throw new Error('grams ' + ng);
    await shot('09-gram');
    for (let g = 0; g < ng; g++) {
      await waitFor(() => UI.state.run?.gphase === 'exp');
      await click('[data-act=gramQuiz]');
      await solveAll(true, 80, 'gram');
    }
    await waitFor(() => UI.state.run?.step === 'skill');
    const g = await ev(() => Store.live().filter(c => c.k === 'g').length); if (g !== 2) throw new Error('gram cards ' + g);
    if (await ev(() => UI.state.run.sks.join() + '|' + UI.state.run.q.items.length) !== 'L,R,W,S|3') throw new Error('circuit ' + await ev(() => UI.state.run.sks.join()));
  });

  await step('lesson: 4-skill practice → mini test pass → evaluation + calendar', async () => {
    await shot('10-skill-L');
    await solveAll(true, 80, 'skill');
    await waitFor(() => UI.state.run?.step === 'tintro');
    const ti = await text(); if (!/Kiểm tra nhỏ/.test(ti) || !/không tính vào điểm qua bài/.test(ti) || !/cần ≥ 80%/.test(ti) || !/sai tối đa 2 câu/.test(ti)) throw new Error(ti.slice(0, 600));
    const tb = await ev(() => { const b = Run.breakdown(UI.state.run.q); return b.w.t + '|' + b.g.t; }); if (tb !== '8|4') throw new Error('test items ' + tb);
    const pend = await ev(() => Store.hsk.redo); if (pend?.k !== 'ltest' || pend.tries !== 0) throw new Error('pending test ' + JSON.stringify(pend));
    await shot('10b-test-intro');
    await click('[data-act=ltGo]');
    await shot('10c-test');
    await solveAll(true, 80, 'test');
    await waitFor(() => UI.state.run?.step === 'res');
    const t = await text(); if (!/ĐẠT/.test(t) || !/8 từ mới đã vào lịch ôn L1/.test(t) || !/Luyện 4 kỹ năng/.test(t) || !/Kiểm tra nhỏ: 100%/.test(t)) throw new Error(t.slice(0, 500));
    if (await ev(() => Store.hsk.redo) !== null) throw new Error('redo after pass');
    const ss = await ev(() => Sessions.list.filter(x => x.kind === 'skill').map(x => x.sk).sort().join()); if (ss !== 'L,R,S,W') throw new Error('skill sessions ' + ss);
    if (await ev(() => Sessions.list.filter(x => x.kind === 'ltest' && x.pass).length) !== 1) throw new Error('ltest session');
    await shot('11-lesson-res');
    await waitFor(() => __calls.some(c => c[0] === 'mcp' && c[2] === 'create_event'));
    const c = (await mcp()).filter(x => x[0] === 'create_event');
    const e = c.find(x => x[1].startTime.startsWith(plus(3)));
    if (!e || !/HSK · Ôn 10 thẻ \(L1 10\)/.test(e[1].summary) || !/你 nǐ/.test(e[1].description)) throw new Error(JSON.stringify(c.map(x => x[1].summary + ' ' + x[1].startTime)));
    const st = await ev(() => Plan.L(1)); if (st.ptr !== 8 || st.les !== 1 || st.ut !== 1) throw new Error(JSON.stringify(st));
  });

  let firstTypes = {};
  await step('lesson 2: wrong skill practice makes no debt; mini test fail → học bù → retest fail → still open', async () => {
    await go('hom-nay');
    await click('.hero [data-act=runStart]');
    await waitFor(() => UI.state.run?.step === 'learn');
    await finishWords();
    for (let g = 0; g < 5; g++) {
      const st = await runStep(); if (st !== 'gram') break;
      await waitFor(() => UI.state.run?.gphase === 'exp' || UI.state.run?.step !== 'gram');
      if (await runStep() !== 'gram') break;
      await click('[data-act=gramQuiz]'); await solveAll(true, 80, 'gram');
    }
    await waitFor(() => UI.state.run?.step === 'skill');
    if (await ev(() => UI.state.run.sks.join()) !== 'R,W,S,L') throw new Error('sks ' + await ev(() => UI.state.run.sks.join()));
    await solveAll(false, 80, 'skill');
    await waitFor(() => UI.state.run?.step === 'tintro');
    const e = await ev(() => Store.live().filter(c => c.k === 'e').length); if (e !== 4) throw new Error('error cards ' + e);
    if (await ev(() => Store.hsk.redo?.tries) !== 0) throw new Error('skill practice created a debt ' + JSON.stringify(await ev(() => Store.hsk.redo)));
    await click('[data-act=ltGo]');
    firstTypes = await ev(() => Object.fromEntries(UI.state.run.q.items.filter(x => x.w).map(x => [x.w, x.t])));
    await solveAll(n => n % 2 === 0, 80, 'test');
    await waitFor(() => UI.state.run?.step === 'res');
    const t = await text(); if (!/CHƯA ĐẠT/.test(t) || !/Học bù/.test(t) || !/không giới hạn số lần/.test(t) || !/Từ sai \(\d+\):/.test(t) || !/Hôm nay đã học \d+\/20 phút/.test(t)) throw new Error(t.slice(0, 700));
    await shot('12-test-fail');
    const r = await ev(() => Store.hsk.redo); if (!r || r.k !== 'ltest' || r.tries !== 1 || r.rem !== 0 || !r.miss.length || r.d !== today) throw new Error(JSON.stringify(r));
    /* học bù ngay: xem lại đúng phần sai → luyện có hướng dẫn → kiểm tra lại */
    await click('[data-act=runStart]');
    await waitFor(() => UI.state.run?.step === 'rem' && UI.state.run.rphase === 'read');
    const rt = await text(); if (!/Từ cần học lại/.test(rt) || !/Mẹo nhớ/.test(rt) || !/Thanh điệu/.test(rt) || !/Học bù/.test(rt)) throw new Error(rt.slice(0, 500));
    await shot('12b-rem');
    await click('[data-act=remQuiz]');
    await waitFor(() => UI.state.run?.rphase === 'quiz');
    if (await ev(() => UI.state.run.q.items.length) < r.miss.length * 3) throw new Error('rem quiz size');
    const n0 = await ev(() => UI.state.run.q.order.length); await solve(false);
    if (await ev(() => UI.state.run.q.order.length) !== n0 + 1) throw new Error('rem not guided (no re-ask)');
    await solveAll(true, 120, 'rem');
    await waitFor(() => UI.state.run?.rphase === 'done');
    if (await ev(() => Store.hsk.redo.rem) !== 1) throw new Error('rem not saved');
    await shot('12c-rem-done');
    await click('[data-act=runStart]');
    await waitFor(() => UI.state.run?.k === 'ltest' && UI.state.run.step === 'tintro');
    if (!/Kiểm tra lại/.test(await text())) throw new Error('retest intro');
    await click('[data-act=ltGo]');
    await solveAll(false, 80, 'test');
    await waitFor(() => UI.state.run?.step === 'res');
    const r2 = await ev(() => Store.hsk.redo); if (r2?.tries !== 2 || r2.rem !== 0) throw new Error('tries ' + JSON.stringify(r2));
    if (!(await page.isVisible('[data-act=runStart]'))) throw new Error('no học bù button after 2nd fail');
    const sec = await ev(() => Sessions.list.filter(x => x.d === today()).reduce((a, x) => a + (x.sec || 0), 0)); if (!(sec > 0)) throw new Error('no time counted');
    await go('hom-nay');
    const h = await text();
    if (!/Học bù: HSK1 · Kiểm tra nhỏ bài 2/.test(h) || !/HỌC BÙ/.test(h)) throw new Error(h.slice(0, 500));
    if (await page.isDisabled('.hero [data-act=runStart]')) throw new Error('học bù locked');
    if (await page.isDisabled('.more [data-act=runExtra][data-sk=all]')) throw new Error('extra practice locked by pending test');
    if (!/phút tối thiểu/.test(h)) throw new Error('no daily minutes');
    const t2 = await ev(() => Plan.task()); if (!t2.redo || t2.k !== 'ltest') throw new Error('next lesson not held by pending test ' + JSON.stringify(t2));
    await shot('13-home-redo');
    await waitFor(() => __calls.some(c => c[0] === 'mcp' && /[Hh]ọc bù/.test(c[3]?.summary || '')));
  });

  await step('due cards never block the pending test, only new lessons', async () => {
    await ev(async () => { for (const c of Store.live()) Store.patch(c.id, {due: today()}); });
    await page.waitForTimeout(300);
    await go('hom-nay');
    const why = await ev(() => Plan.block(Plan.task())); if (why) throw new Error('pending test blocked: ' + why);
    const why2 = await ev(() => Plan.block({k: 'lesson', lv: 1, from: 16, to: 24})); if (!/Ôn \d+ thẻ đến hạn trước/.test(why2)) throw new Error(why2);
  });

  await step('review: words, grammar, error cards; fail → relearn + requeue', async () => {
    await ev(() => Store.add([newCard({id: 'h你', k: 'h', lv: 2, x: '你', p: 'nǐ', w: '你好', wp: 'nǐ hǎo', v: 'trong 你好 (nǐ hǎo): xin chào'})]));
    await ev(() => Store.patch('h你', {due: today()}));
    await go('on-tap');
    await click('[data-act=rvStart]');
    await waitFor(() => UI.state.rv?.phase === 'run');
    await shot('14-review');
    let guard = 0, failedOne = false, sawHw = false, sawRelearn = false;
    while (guard++ < 120 && await ev(() => UI.state.rv?.phase === 'run')) {
      const st = await ev(() => { const s = UI.state.rv, c = Review.card(); return {k: c.k, relearn: !!document.querySelector('[data-act=rvInfoOk]'), self: s.self, q: !!s.q && !s.q.done}; });
      if (st.relearn) { sawRelearn = true; await click('[data-act=rvInfoOk]'); continue; }
      if (st.k === 'h') {
        sawHw = true;
        const box = await page.locator('#hwc').boundingBox();
        await page.mouse.move(box.x + 40, box.y + 40); await page.mouse.down(); await page.mouse.move(box.x + 160, box.y + 160, {steps: 5}); await page.mouse.up();
        await shot('15-handwriting');
        await click('[data-act=rvShow]'); await click('[data-act=rvSelf][data-v="1"]'); continue;
      }
      if (st.self) { await click('[data-act=rvShow]'); await click('[data-act=rvSelf][data-v="1"]'); continue; }
      if (st.q) { const bad = !failedOne && st.k === 'w'; await solve(!bad); if (bad) failedOne = true; continue; }
      await page.waitForTimeout(100);
    }
    if (!sawHw || !sawRelearn) throw new Error(`hw ${sawHw} relearn ${sawRelearn}`);
    const t = await text(); if (!/Xong buổi ôn/.test(t) || !/Trượt: 1/.test(t)) throw new Error(t.slice(0, 300));
    await shot('16-review-done');
    const n = await ev(() => counts()); if (n.due + n.redo !== 0) throw new Error(JSON.stringify(n));
    const w = await ev(() => Store.live().filter(c => c.k === 'w' && c.st === 2).length); if (w < 14) throw new Error('promoted ' + w);
  });

  await step('học bù → retest pass → next lesson opens (question forms change)', async () => {
    await go('hom-nay');
    const t = await text(); if (!/Học bù: HSK1/.test(t)) throw new Error(t.slice(0, 300));
    await click('.hero [data-act=runStart]');
    await waitFor(() => UI.state.run?.step === 'rem');
    await click('[data-act=remQuiz]');
    await solveAll(true, 120, 'rem');
    await waitFor(() => UI.state.run?.rphase === 'done');
    await click('[data-act=runStart]');
    await waitFor(() => UI.state.run?.k === 'ltest' && UI.state.run.step === 'tintro');
    await click('[data-act=ltGo]');
    const types = await ev(() => Object.fromEntries(UI.state.run.q.items.filter(x => x.w).map(x => [x.w, x.t])));
    const ks = Object.keys(types), diff = ks.filter(k => firstTypes[k] && firstTypes[k] !== types[k]).length;
    if (!ks.length || diff < ks.length / 2) throw new Error('question forms did not change ' + JSON.stringify([firstTypes, types]));
    if (!(await text()).includes('Kiểm tra lại · lần 3')) throw new Error('no retry chip');
    await solveAll(true, 80, 'test');
    await waitFor(() => UI.state.run?.step === 'res');
    const r = await text(); if (!/ĐẠT/.test(r) || /CHƯA ĐẠT/.test(r) || !/Học tiếp: HSK1 · Bài học mới/.test(r)) throw new Error(r.slice(0, 500));
    if (await ev(() => Store.hsk.redo) !== null) throw new Error('redo not cleared');
    await shot('16b-retest-pass');
  });

  await step('no daily lesson cap: many lessons allowed, minutes counted', async () => {
    await ev(async () => { await Store.saveHsk({day: {d: today(), n: 6}}); });
    await go('hom-nay');
    const why = await ev(() => Plan.block(Plan.task()));
    if (why) throw new Error(why);
    if (await page.isDisabled('.hero [data-act=runStart]')) throw new Error('locked');
    const m = await ev(() => Plan.minsToday()); if (typeof m !== 'number') throw new Error('mins');
  });

  await step('extra practice: drill recent words (no SRS change) + 4-skill circuit', async () => {
    await go('hom-nay');
    if (!/Học thêm/.test(await text())) throw new Error('no extra section');
    await shot('13b-home-more');
    const before = await ev(() => JSON.stringify(Store.live().filter(c => c.k === 'w').map(c => [c.id, c.st, c.due])));
    await click('.more [data-act=runDrill]');
    await waitFor(() => UI.state.run?.k === 'drill' && UI.state.run.step === 'quiz');
    if (await ev(() => UI.state.run.q.items.length) !== 10) throw new Error('drill size');
    await solveAll(true);
    await waitFor(() => UI.state.run?.step === 'res');
    const after = await ev(() => JSON.stringify(Store.live().filter(c => c.k === 'w').map(c => [c.id, c.st, c.due])));
    if (before !== after) throw new Error('drill changed SRS');
    await go('hom-nay');
    await click('.more [data-act=runExtra][data-sk=all]');
    await waitFor(() => UI.state.run?.k === 'skill' && UI.state.run.step === 'skill');
    if (await ev(() => UI.state.run.sks.length + '|' + UI.state.run.q.items.length) !== '4|3') throw new Error('extra circuit');
    await solveAll(false);
    await waitFor(() => UI.state.run?.step === 'res');
    if (await ev(() => Store.hsk.redo) !== null) throw new Error('extra created a redo');
  });

  await step('unit test fail → words step back in SRS → học bù → retest pass', async () => {
    await ev(async () => { await Store.saveHsk({lv: {1: {ut: 5, us: 0}}}); });
    await go('hom-nay');
    if (!/Kiểm tra chặng 1/.test(await text())) throw new Error((await text()).slice(0, 300));
    await click('.hero [data-act=runStart]');
    await waitFor(() => UI.state.run?.k === 'unit' && UI.state.run.step === 'quiz');
    await shot('17-unit');
    await solveAll(n => n % 3 !== 0);
    await waitFor(() => UI.state.run?.step === 'res');
    const t = await text(); if (!/CHƯA ĐẠT/.test(t) || !/lùi 1 bậc/.test(t) || !/Học bù/.test(t)) throw new Error(t.slice(0, 400));
    const r = await ev(() => Store.hsk.redo); if (r?.k !== 'unit' || r.rem !== 0 || !r.miss.length || r.tries !== 1) throw new Error(JSON.stringify(r));
    const rd = await ev(() => Store.live().filter(c => c.rd).length); if (!rd) throw new Error('no relearn cards');
    await shot('18-unit-fail');
    await click('[data-act=runStart]');
    await waitFor(() => UI.state.run?.k === 'unit' && UI.state.run.step === 'rem');
    await click('[data-act=remQuiz]'); await solveAll(true, 150, 'rem');
    await waitFor(() => UI.state.run?.rphase === 'done');
    await click('[data-act=runStart]');
    await waitFor(() => UI.state.run?.k === 'unit' && UI.state.run.step === 'quiz');
    await solveAll(true);
    await waitFor(() => UI.state.run?.step === 'res');
    if (!/ĐẠT/.test(await text()) || await ev(() => Store.hsk.redo) !== null || await ev(() => Plan.L(1).u) !== 1) throw new Error('unit retest ' + (await text()).slice(0, 300));
  });

  await step('mock exam fail → retry same day → pass, gate shows 1/2', async () => {
    await ev(async () => {
      for (const c of Store.live()) Store.patch(c.id, {rd: 0, due: addDays(today(), 5)});
      await Store.saveHsk({redo: null, stuck: null, lv: {1: {ptr: 300, gp: 70, ut: 0}}});
    });
    await go('hom-nay');
    if (!/Thi thử HSK1/.test(await text())) throw new Error((await text()).slice(0, 300));
    await click('.hero [data-act=runStart]');
    await waitFor(() => UI.state.run?.step === 'mock');
    if (!(await page.isVisible('#mockTimer'))) throw new Error('timer');
    await shot('19-mock');
    await solveAll(false);
    await waitFor(() => UI.state.run?.step === 'res');
    if (await ev(() => Store.hsk.redo) !== null) throw new Error('mock fail created a debt');
    if (!/không có bài nợ/.test(await text())) throw new Error((await text()).slice(0, 400));
    if (!(await page.isVisible('[data-act=runExtra][data-sk=L]'))) throw new Error('no weak-part practice button');
    if (await ev(() => Plan.task().k) !== 'mock') throw new Error('task after mock fail');
    await shot('19b-mock-fail');
    await click('[data-act=runStart]');
    await waitFor(() => UI.state.run?.step === 'mock');
    await solveAll(true);
    await waitFor(() => UI.state.run?.step === 'res');
    const t = await text(); if (!/ĐẠT/.test(t) || !/Thi thử đạt 1\/2 ngày/.test(t)) throw new Error(t.slice(0, 400));
    await shot('20-mock-res');
    await go('hom-nay');
    const why = await ev(() => Plan.block(Plan.task())); if (!/đã ĐẠT thi thử/.test(why)) throw new Error(why);
  });

  await step('readiness page (Đủ thi chưa?)', async () => {
    await go('danh-gia');
    const t = await text();
    if (!/Đủ thi chưa/.test(t) || !/Phương hướng/.test(t)) throw new Error(t.slice(0, 400));
    await shot('21-ready');
    await click('[data-act=coach]');
    await page.waitForTimeout(400);
  });

  await step('level up: 2 mock pass days + ≥ 90% words reviewed → HSK2', async () => {
    await ev(async () => {
      const W = Words.list(1), have = new Set(Store.live().map(c => c.id));
      const add = W.filter(w => !have.has(w.id)).map(w => newCard({id: w.id, k: 'w', lv: 1, x: w.x, p: w.p, hv: w.hv, v: w.v, n: w.n}));
      Store.add(add);
      for (const w of W) Store.patch(w.id, {st: 2, due: addDays(today(), 7), rd: 0});
      const mk = Plan.L(1).mk || [];
      await Store.saveHsk({lv: {1: {mk: [{d: addDays(today(), -2), pct: 90, pass: true}, ...mk]}}});
      await Plan.checkLevelUp();
    });
    await waitFor(() => Plan.ph() === 2);
    await go('lo-trinh');
    const t = await text(); if (!/HSK2/.test(t) || !/Đang học|HSK2: /.test(t)) throw new Error(t.slice(0, 300));
    await shot('22-roadmap-hsk2');
  });

  await step('HSK2 lesson adds handwriting cards; review hides the character', async () => {
    await go('hom-nay');
    await click('.hero [data-act=runStart]');
    await waitFor(() => UI.state.run?.step === 'learn' && UI.state.run.lv === 2);
    await finishWords();
    await waitFor(() => UI.state.run?.step !== 'quiz');
    const hs = await ev(() => Store.live().filter(c => c.k === 'h' && c.w && c.id !== 'h你').map(c => [c.x, c.w, c.p]));
    if (!hs.length || hs.length > 3 || !hs.every(h => h[1].includes(h[0]) && h[2])) throw new Error(JSON.stringify(hs));
    await click('[data-act=runQuit]'); await confirmYes();
    await ev(id => Store.patch(id, {due: today()}), 'h' + hs[0][0]);
    await go('on-tap');
    await click('[data-act=rvStart]');
    await waitFor(() => UI.state.rv?.phase === 'run' && Review.card()?.k === 'h');
    const hint = await page.innerText('.rv .card p.mute');
    if (hint.includes(hs[0][0]) || !hint.includes('＿')) throw new Error(hint);
    await shot('22b-handwriting-hsk2');
    await click('[data-act=rvShow]'); await click('[data-act=rvSelf][data-v="1"]');
    await waitFor(() => UI.state.rv?.phase === 'done');
  });

  await step('word book: search pinyin without tones, edit meaning', async () => {
    await go('so-tay');
    await click('[data-act=stLv][data-v="1"]');
    await page.fill('#stQ', 'nihao');
    await page.waitForTimeout(400);
    const t = await page.innerText('#stList'); if (!/你好/.test(t)) throw new Error(t.slice(0, 200));
    await shot('23-wordbook');
    await click('#stList [data-act=stOpen]');
    await page.fill('#eV', 'xin chào (sửa)');
    await click('[data-act=cardSave]');
    const v = await ev(() => Store.get(Words.list(1).find(w => w.x === '你好').id).v); if (v !== 'xin chào (sửa)') throw new Error(v);
  });

  await step('ordering questions: an AI index key ("1"/"2") can never mark a correct answer wrong', async () => {
    /* 1) chuẩn hoá câu AI soạn: chỉ nhận đáp án ghép được từ đúng các mảnh */
    const r = await ev(() => {
      const o = {};
      o.idxNoOpts = normItem({type: 'order', words: ['叫', '你', '名字', '什么'], ans: 1, why: 'x'});
      o.idxOpts = normItem({type: 'order', words: ['叫', '你', '名字', '什么'], ans: 1, opts: ['你名字叫什么', '你叫什么名字']})?.ans;
      o.idxStr = normItem({type: 'order', words: ['叫', '你', '名字', '什么'], ans: '2'});
      o.punct = normItem({type: 'order', words: ['我', '不', '是', '中国', '人'], ans: '我不是中国人。'})?.ans;
      o.perm = normItem({type: 'order', words: ['你', '叫', '什么', '名字'], ans: [0, 1, 2, 3]})?.ans;
      o.badFit = normItem({type: 'order', words: ['你', '叫', '什么', '名字'], ans: '你叫什么'});
      o.altOnly = normItem({type: 'order', words: ['你', '叫', '什么', '名字'], ans: '2', alt: ['你叫什么名字', '你名字叫什么']})?.ans;
      let same = 0; for (let i = 0; i < 60; i++) if (normItem({type: 'order', words: ['我', '是', '学生'], ans: '我是学生'}).words.join('') === '我是学生') same++;
      o.same = same;
      o.oldKey = ordKeys({t: 'order', words: ['我', '是', '不', '人', '中国'], ans: ['2']});
      return JSON.stringify(o);
    });
    const want = JSON.stringify({idxNoOpts: null, idxOpts: ['你叫什么名字'], idxStr: null, punct: ['我不是中国人'], perm: ['你叫什么名字'], badFit: null, altOnly: ['你叫什么名字', '你名字叫什么'], same: 0, oldKey: []});
    if (r !== want) throw new Error(r);
    /* 2) đúng thẻ ôn lỗi như trong dữ liệu thật (đáp án "2"), cùng 2 thẻ có đáp án đúng */
    await ev(async () => {
      for (const c of Store.live()) Store.patch(c.id, {due: addDays(today(), 9), rd: 0});
      const mk = (id, it) => newCard({id, k: 'e', lv: 1, x: id, v: it.vi, it: JSON.stringify(it)});
      Store.add([
        mk('eBroken', {t: 'order', ans: ['2'], words: ['我', '是', '不', '人', '中国'], vi: 'Tôi không phải là người Trung Quốc.', exp: 'Phủ định đặt 不 ngay trước 是.', py: ''}),
        mk('eAlt', {t: 'order', ans: ['你叫什么名字'], words: ['叫', '你', '名字', '什么'], vi: 'Bạn tên là gì?', exp: '', py: ''}),
        mk('eWrong', {t: 'order', ans: ['我是学生'], words: ['学生', '我', '是'], vi: 'Tôi là học sinh.', exp: '', py: ''}),
      ]);
      for (const id of ['eBroken', 'eAlt', 'eWrong']) Store.patch(id, {due: today()});
    });
    await page.waitForTimeout(300);
    const arrange = async target => {
      const words = await ev(() => Q.cur(curQ()).words);
      let rest = target; const used = new Set(), seq = [];
      while (rest) { const k = words.findIndex((w, j) => !used.has(j) && rest.startsWith(w)); if (k < 0) throw new Error('cannot build ' + target + ' from ' + words); used.add(k); seq.push(k); rest = rest.slice(words[k].length); }
      for (const k of seq) await click(`[data-act=qTile][data-k="${k}"]`);
      await click('[data-act=qOrder]');
      await waitFor(() => !!curQ()?.ans);
      return ev(() => ({ok: curQ().ans.ok, fb: document.querySelector('.fb')?.innerText || ''}));
    };
    const want2 = {eBroken: ['我不是中国人', true, /Đáp án: 我不是中国人/], eAlt: ['你名字叫什么', true, /Cách xếp này cũng đúng/], eWrong: ['学生是我', false, /Đáp án: 我是学生/]};
    await go('on-tap');
    await click('[data-act=rvStart]');
    const seen = [];
    for (let g = 0; g < 10 && await ev(() => UI.state.rv?.phase === 'run'); g++) {
      if (await ev(() => !!document.querySelector('[data-act=rvInfoOk]'))) { await click('[data-act=rvInfoOk]'); continue; }
      const id = await ev(() => Review.card().id), w = want2[id]; if (!w) throw new Error('unexpected card ' + id);
      const res = await arrange(w[0]);
      if (res.ok !== w[1] || !w[2].test(res.fb) || /Đáp án: [0-9]/.test(res.fb)) throw new Error(id + ' ' + JSON.stringify(res));
      if (id === 'eBroken') await shot('27-order-fixed');
      if (id === 'eAlt') await shot('27b-order-alt');
      seen.push(id); await click('#qNextBtn');
      /* thẻ trả lời sai được hỏi lại đến khi đúng: lần sau xếp đúng */
      if (id === 'eWrong') want2.eWrong = ['我是学生', true, /Đáp án: 我是学生/];
    }
    if ([...new Set(seen)].sort().join() !== 'eAlt,eBroken,eWrong' || seen.filter(x => x === 'eWrong').length !== 2) throw new Error('seen ' + seen.join());
    /* 3) không có AI: đề lỗi đáp án → không tính sai; đề đúng → vẫn chấm chặt theo đáp án */
    await go('so-tay');
    const noai = await ev(async () => {
      const old = AI.ok; AI.ok = () => false;
      const q = Q.make([{t: 'order', ans: ['1'], words: ['叫', '你', '名字', '什么']}, {t: 'order', ans: ['我是学生'], words: ['学生', '我', '是']}], 'test');
      UI.state.run = {k: 'drill', lv: 1, step: 'quiz', q};
      const pickSeq = (it, target) => { let rest = target; const used = new Set(), seq = []; while (rest) { const k = it.words.findIndex((w, j) => !used.has(j) && rest.startsWith(w)); used.add(k); seq.push(k); rest = rest.slice(it.words[k].length); } return seq; };
      const out = [];
      q.pick = pickSeq(Q.cur(q), '你叫什么名字'); await ACT.qOrder(); out.push(q.ans.ok); Q.next(q);
      q.pick = pickSeq(Q.cur(q), '学生是我'); await ACT.qOrder(); out.push(q.ans.ok);
      AI.ok = old; UI.state.run = null;
      return out.join();
    });
    if (noai !== 'true,false') throw new Error('no-AI grading ' + noai);
    /* 4) đề AI mới: lời nhắc nói rõ "ans" là cả câu, không phải số */
    const pr = await ev(() => Gen.skillSpec(1, 'W', 3)); if (!/TUYỆT ĐỐI không ghi số thứ tự/.test(pr)) throw new Error(pr);
  });

  await step('settings save + backup', async () => {
    await go('cai-dat');
    await page.selectOption('#sNew', '10');
    await click('form[data-form=settings] > .row > .btn');
    await waitFor(() => Store.settings.newPerDay === 10);
    await click('[data-act=backup]');
    await waitFor(() => __calls.some(c => c[0] === 'download' && /^super-ta-hsk-/.test(c[1])));
    await shot('24-settings');
  });

  await step('mobile layout: no horizontal overflow', async () => {
    await page.setViewportSize({width: 390, height: 844});
    for (const r of ['hom-nay', 'lo-trinh', 'danh-gia', 'on-tap', 'so-tay', 'cai-dat']) {
      await go(r);
      const w = await ev(() => document.documentElement.scrollWidth); if (w > 392) throw new Error(r + ' width ' + w);
    }
    await go('hom-nay'); await shot('25-mobile-home');
    await go('danh-gia'); await shot('26-mobile-ready');
  });

  const bad = errors.filter(e => !/favicon/.test(e));
  if (bad.length) { fails++; console.log('CONSOLE', bad.slice(0, 10).join('\n')); }
  console.log(fails ? `${fails} FAILED` : 'ALL OK');
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
