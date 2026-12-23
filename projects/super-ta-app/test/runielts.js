// End-to-end check of the IELTS app with a mocked window.claude (db, AI, Google Calendar, tts, dictation)
const {chromium} = require('playwright');
const path = require('path');
const fs = require('fs');
const BASE = 'http://127.0.0.1:8767/';
const SHOTS = path.join(__dirname, 'shotsielts');
fs.mkdirSync(SHOTS, {recursive: true});
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
  for (const f of ['mock.js', 'canned.js']) await ctx.addInitScript({path: path.join(__dirname, f)});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ' ' + m.text()); });
  let fails = 0;
  const shot = async n => page.screenshot({path: path.join(SHOTS, n + '.png'), fullPage: false});
  const step = async (name, fn) => { try { await fn(); console.log('OK  ', name); } catch (e) { fails++; console.log('FAIL', name, '-', e.message.split('\n')[0]); await shot('FAIL-' + name.replace(/\W+/g, '_')); } };
  const click = async sel => { await page.click(sel, {timeout: 4000}); await page.waitForTimeout(250); };
  const text = async () => page.innerText('#main');
  const go = async r => { await page.evaluate(r => { location.hash = '#' + r; }, r); await page.waitForTimeout(400); };
  const confirmYes = async () => { if (await page.isVisible('[data-act=cfYes]')) await click('[data-act=cfYes]'); };
  const ev = (f, a) => page.evaluate(f, a);
  const today = await ev(() => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; });
  const plus = n => { const d = new Date(today + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const mcpCalls = () => ev(() => __calls.filter(c => c[0] === 'mcp').map(c => [c[2], c[3]]));
  const cxView = async () => { for (let i = 0; i < 40; i++) { const v = await ev(() => cxState().view); if (v !== 'gen' && v !== 'grading') return v; await page.waitForTimeout(150); } return 'timeout'; };
  const LONG = n => Array.from({length: n}, (_, i) => ['cities', 'should', 'reduce', 'traffic', 'because', 'cleaner', 'air', 'helps', 'everyone'][i % 9]).join(' ') + '.';
  /* làm hết chuỗi: good(sk) = true → trả lời đúng bước đó */
  const solveCircuit = async good => {
    const seen = [];
    for (let g = 0; g < 8; g++) {
      if (await cxView() !== 'run') break;
      const sk = await ev(() => Circuit.cur()); seen.push(sk);
      const ok = good(sk);
      if (sk === 'L' || sk === 'R') {
        const qs = await ev(sk => cxState().data[sk].qs.map(q => [q.type, q.type === 'gap' ? q.a[0] : q.a]), sk);
        for (let j = 0; j < qs.length; j++) {
          const [t, a] = qs[j];
          if (t === 'gap') await page.fill(`[data-cx=${sk}${j}]`, ok ? a : 'zzz');
          else await page.check(`input[name=cx${sk}${j}][value="${ok ? a : (t === 'tfng' ? (a === 'TRUE' ? 'FALSE' : 'TRUE') : (a === 'A' ? 'C' : 'A'))}"]`);
        }
      } else if (sk === 'W') await page.fill('#cxW', (ok ? '' : 'BADANSWER ') + LONG(130));
      else { await page.fill('#cxS0', (ok ? '' : 'BADANSWER ') + LONG(30)); await page.fill('#cxS1', LONG(30)); }
      await click('[data-act=cxCheck]');
      if (await cxView() !== 'run') throw new Error('after check ' + await ev(() => cxState().view + ' ' + cxState().err));
      if (await ev(sk => cxState().res[sk]?.pass, sk) !== ok) throw new Error(sk + ' pass ≠ ' + ok + ' ' + JSON.stringify(await ev(sk => cxState().res[sk], sk)).slice(0, 300));
      await click('[data-act=cxNext]');
    }
    await page.waitForTimeout(300);
    return seen;
  };
  const exRun = async () => { for (let i = 0; i < 20; i++) { const v = await ev(() => exState('ielts').view); if (v !== 'gen' && v !== 'grading') return v; await page.waitForTimeout(150); } return 'timeout'; };

  await page.goto(BASE + '#hom-nay');
  await page.waitForTimeout(1500);
  await step('home renders (fresh account)', async () => {
    const t = await text();
    if (!/Bài IELTS hôm nay/.test(t) || !/Đầu vào · Listening/.test(t)) throw new Error(t.slice(0, 300));
    const r = await ev(() => [document.querySelectorAll('#nav a').length, typeof Exam, typeof Ready, typeof CLS.classify, Object.keys(MODS).join()]);
    if (r.join() !== '6,object,object,undefined,ielts') throw new Error(JSON.stringify(r));
    if (!(await page.isVisible('[data-act=calLink]'))) throw new Error('no calendar link button');
    await shot('01-home-fresh');
  });
  await step('status saved', async () => { const s = await page.innerText('#status'); if (!/Đã lưu/.test(s)) throw new Error(s); });

  // ---- placement: Listening (6/10 → band 6.0), started from the home page
  await step('placement L from home', async () => {
    await click('.hero [data-act=exStart]');
    if ((await exRun()) !== 'run') throw new Error('not running');
    if (await ev(() => UI.route) !== 'ielts') throw new Error('route ' + await ev(() => UI.route));
    await shot('02-L-run');
    for (let j = 0; j < 10; j++) {
      if (j % 2) await page.check(`input[name=q0_${j}][value=B]`);
      else await page.fill(`[data-ans=q0_${j}]`, j === 0 ? '9.30' : '10.45');
    }
    await click('[data-act=exSubmit]');
    if ((await exRun()) !== 'done') throw new Error('not done');
    const t = await text();
    if (!/ĐẦU VÀO/.test(t) || !/6\.0/.test(t)) throw new Error(t.slice(0, 300));
    const cards = await ev(() => Store.live().map(c => [c.x, c.st, c.due, c.t, c.c]));
    if (!cards.some(c => c[0] === '9.30' && c[1] === 1 && c[3] === 1 && c[4] === 102)) throw new Error('gap card ' + JSON.stringify(cards));
    if (!cards.some(c => c[0] === 'exhibit' && c[1] === 1 && c[4] === 101)) throw new Error('vocab card ' + JSON.stringify(cards));
    if (!cards.every(c => c[2] === plus(3))) throw new Error('due ' + JSON.stringify(cards));
    if (cards.length !== 2) throw new Error('expected 2 cards (dup gap answers merged) ' + JSON.stringify(cards));
    if (!/Đã tự đưa/.test(t)) throw new Error('auto-card note missing');
    await shot('03-L-done');
  });
  await step('placement R (7/10 → 6.5)', async () => {
    await click('[data-act=exHome]');
    await click('.hero [data-act=exStart]');
    if ((await exRun()) !== 'run') throw new Error('not running');
    if (await ev(() => exState('ielts').task) !== 'R') throw new Error('task ' + await ev(() => exState('ielts').task));
    for (let j = 0; j < 10; j++) { if (j % 3 === 0) await page.check(`input[name=q0_${j}][value=TRUE]`); else if (j % 3 === 1) await page.check(`input[name=q0_${j}][value=A]`); }
    await shot('04-R-run');
    await click('[data-act=exSubmit]');
    if ((await exRun()) !== 'done') throw new Error('not done');
    const b = await ev(() => exState('ielts').res.v); if (b !== 6.5) throw new Error('band ' + b);
  });
  await step('placement W2 (AI 6/6/7/6 → 6.0)', async () => {
    await click('[data-act=exHome]'); await click('.hero [data-act=exStart]');
    if ((await exRun()) !== 'run') throw new Error('not running');
    await page.fill('#exW', 'Some people think that technology is detrimental to peoples. In my opinion this view is only partly true, because a growing number of people use it to learn new skills, work from home and stay in touch with their families every single day.');
    await shot('05-W2-run');
    await click('[data-act=exSubmit]');
    if ((await exRun()) !== 'done') throw new Error('not done ' + await ev(() => exState('ielts').err));
    const r = await ev(() => [exState('ielts').res.v, Store.live().filter(c => c.c === 302).map(c => c.x)]);
    if (r[0] !== 6 || !r[1].includes('people')) throw new Error(JSON.stringify(r));
    await shot('06-W2-done');
  });
  await step('placement S (5.67 → 5.5) places into phase 2', async () => {
    await click('[data-act=exHome]'); await click('.hero [data-act=exStart]');
    if ((await exRun()) !== 'run') throw new Error('not running');
    const n = await ev(() => exState('ielts').data.steps.length);
    for (let i = 0; i < n; i++) {
      await page.fill('#exS', 'I come from Hanoi and I really love the old quarter because the food is amazing and people are friendly and I go there every weekend with my friends.');
      if (i < n - 1) await click('[data-act=exNextStep]');
    }
    await shot('07-S-run');
    await click('[data-act=exSubmit]');
    if ((await exRun()) !== 'done') throw new Error('not done');
    const r = await ev(() => [exState('ielts').res.v, Exam.phase('ielts'), exState('ielts').res.rec.placedTo]);
    if (r.join() !== '5.5,2,2') throw new Error(JSON.stringify(r));
    const t = await text(); if (!/Giai đoạn 2/.test(t)) throw new Error(t.slice(0, 300));
    await shot('08-S-done-placed');
  });
  await step('calendar events for new L1 cards (auto-sync, then counts as linked)', async () => {
    await page.waitForTimeout(800);
    const c = await mcpCalls();
    const cr = c.filter(x => x[0] === 'create_event' || x[0] === 'update_event');
    const last = cr[cr.length - 1]?.[1];
    if (!last || !/^IELTS · Ôn \d+ thẻ \(L1 \d+\)/.test(last.summary) || !last.startTime.startsWith(plus(3) + 'T20:30')) throw new Error(JSON.stringify(last));
    if (!/people/.test(last.description)) throw new Error('description lacks card ' + last.description.slice(0, 200));
    if (!(await ev(() => Store.settings.calLinked))) throw new Error('not marked linked');
  });
  await step('after placement: today is the 4-skill circuit, weakest skill first', async () => {
    const tt = await ev(() => Exam.todayTask('ielts'));
    if (!tt.circuit || tt.redo || tt.sks.length !== 4 || tt.sks[0] !== 'S') throw new Error(JSON.stringify(tt));
    console.log('     today →', tt.sks.join(' '), '|', tt.why);
    await click('[data-act=exHome]');
    const t = await text(); if (!/Lộ trình IELTS Academic · mục tiêu 7\.0/.test(t) || !/Cổng lên giai đoạn 3/.test(t)) throw new Error(t.slice(0, 300));
    await shot('09-roadmap');
  });
  // ---- a failed session in phase 2 → redo tomorrow, on Google Calendar too
  await step('W2 below the 6.5 gate → mandatory redo', async () => {
    await click('[data-act=exStart][data-t=W2]');
    if ((await exRun()) !== 'run') throw new Error('not running');
    const mins = await ev(() => exState('ielts').mins); if (mins !== 30) throw new Error('W2 minutes in phase 2: ' + mins);
    await page.fill('#exW', 'Technology is good for peoples because it help them to learn and to work. Many people use phones every day and it make life easier for everyone in the modern world today and tomorrow.');
    await click('[data-act=exSubmit]');
    if ((await exRun()) !== 'done') throw new Error('not done');
    const t = await text();
    if (!/CHƯA ĐẠT/.test(t) || !/Bắt buộc: làm lại Writing Task 2/.test(t) || !/không giới hạn số lần/.test(t)) throw new Error(t.slice(0, 400));
    const r = await ev(() => [Exam.ex('ielts').redo?.task, Exam.todayTask('ielts').redo]);
    if (r.join() !== 'W2,true') throw new Error(JSON.stringify(r));
    await shot('10-W2-fail');
    await page.waitForTimeout(800);
    const c = await mcpCalls();
    const redoEv = c.filter(x => x[0] === 'create_event' && x[1].startTime.startsWith(today));
    if (!redoEv.length || !/Bắt buộc làm lại/.test(redoEv[0][1].summary) || !/Writing Task 2/.test(redoEv[0][1].description)) throw new Error(JSON.stringify(redoEv));
  });
  await step('home: redo is the forced task of the day', async () => {
    await go('hom-nay');
    const t = await text();
    if (!/Làm lại · Writing Task 2/.test(t) || !/BẮT BUỘC LÀM LẠI/.test(t) || !/phút tối thiểu/.test(t) || !/Học thêm/.test(t)) throw new Error(t.slice(0, 400));
    await shot('11-home-redo');
  });
  // ---- readiness
  await step('readiness: CHƯA ĐỦ with weakest skill and 7-day plan', async () => {
    await go('danh-gia'); await page.waitForTimeout(300);
    const t = await text();
    if (!/CHƯA ĐỦ/.test(t) || !/Kế hoạch 7 ngày/.test(t) || !/Speaking/.test(t)) throw new Error(t.slice(0, 500));
    const R = await ev(() => { const R = Ready.compute(); return {o: R.overall, v: R.verdict, w: R.weak?.sk, est: R.all.map(s => s.est), basis: R.all.map(s => s.basis)}; });
    if (R.o !== 6 || R.v !== 'not' || R.w !== 'S' || R.est.join() !== '6,6.5,6,5.5') throw new Error(JSON.stringify(R));
    const rows = await page.$$eval('table.stack tbody tr', trs => trs.length);
    if (rows < 11) throw new Error('rows ' + rows);
    const plan = await ev(() => Exam.plan7('ielts').map(p => p.task));
    if (plan[0] !== 'W2' || plan.length !== 7) throw new Error(plan.join());
    console.log('     plan →', plan.join(' '));
    await shot('12-ready-not');
    await page.screenshot({path: path.join(SHOTS, '12b-ready-full.png'), fullPage: true});
  });
  await step('readiness: AI coach', async () => {
    await click('[data-act=coach]'); await page.waitForTimeout(400);
    const t = await page.innerText('#coach'); if (!/Đúng nhịp/.test(t)) throw new Error(t);
  });
  await step('readiness verdicts on simulated histories (ready / near / prelim cap)', async () => {
    const r = await ev(() => {
      const keep = Store.exam;
      const mk = (vals, p = 3) => vals.map((v, i) => ({d: '2026-12-0' + (i + 1), v, p, t: 'x', ts: i}));
      const run = h => { Store.exam = {ielts: {phase: 3, hist: h}}; const R = Ready.compute(); return [R.verdict, R.overall, R.checks.filter(c => !c.ok).length]; };
      const out = {
        ready: run({L: mk([7, 7.5, 7]), R: mk([7, 7, 7.5]), W: mk([6.5, 7, 6.5]), S: mk([7, 6.5, 7])}),
        near: run({L: mk([7, 7, 7]), R: mk([7, 7, 7]), W: mk([6, 6, 6]), S: mk([6.5, 6.5, 6.5])}),
        prelim: run({L: mk([8, 8, 8], 1), R: mk([8, 8, 8], 1), W: mk([8, 8, 8], 1), S: mk([8, 8, 8], 1)}),
        late: run({L: mk([7, 7.5, 7]), R: mk([7, 7, 7.5]), W: mk([7, 7, 7]).map((x, i) => i === 2 ? {...x, o: 1} : x), S: mk([7, 7, 7])}),
      };
      Store.exam = keep;
      return out;
    });
    if (r.ready.join() !== 'ready,7,0') throw new Error('ready ' + JSON.stringify(r));
    if (r.near[0] !== 'near' || r.near[1] !== 6.5) throw new Error('near ' + JSON.stringify(r));
    if (r.prelim[0] === 'ready' || r.prelim[1] !== 6) throw new Error('prelim must be capped at 6.0 and not ready ' + JSON.stringify(r));
    if (r.late[0] === 'ready') throw new Error('over-time must block ready ' + JSON.stringify(r));
  });
  await step('readiness page shows SẴN SÀNG for a ready history', async () => {
    await ev(() => { window.__keep = Store.exam; const mk = vals => vals.map((v, i) => ({d: '2026-12-0' + (i + 1), v, p: 3, t: 'x', ts: i})); Store.exam = {ielts: {phase: 3, hist: {L: mk([7, 7.5, 7]), R: mk([7, 7, 7.5]), W: mk([7, 7, 7]), S: mk([7, 7, 7])}}}; UI.render(true); });
    const t = await text(); if (!/SẴN SÀNG/.test(t) || !/Đăng ký thi/.test(t)) throw new Error(t.slice(0, 300));
    await shot('13-ready-yes');
    await ev(() => { Store.exam = window.__keep; UI.render(true); });
  });
  // ---- review L1 cards (make them due), one failure → redo → lùi 1 bậc
  await step('review due cards (fix / listen / say kinds)', async () => {
    await ev(() => { for (const c of Store.live()) Store.patch(c.id, {due: '2000-01-01'}); });
    await go('on-tap');
    const t0 = await text(); if (!/thẻ đến hạn/.test(t0)) throw new Error(t0.slice(0, 200));
    await shot('14-review-setup');
    await click('[data-act=rvStart][data-mode=due]');
    const kinds = new Set(); let failed = null;
    for (let guard = 0; guard < 40; guard++) {
      const st = await ev(() => UI.state.rv.phase); if (st !== 'run') break;
      const cur = await ev(() => { const it = Review.cur(); const c = Store.get(it.id); return {id: c.id, x: c.x, kind: it.kind, res: !!UI.state.rv.res}; });
      if (cur.res) { await click('#rvGo'); continue; }
      kinds.add(cur.kind);
      const fail = !failed && cur.kind === 'say';
      if (fail) failed = cur.id;
      await page.fill('#rvAns', fail ? 'no idea at all' : cur.x);
      await click('#rvGo'); await page.waitForTimeout(250);
      if (guard === 1) await shot('15-review-card');
      const r = await ev(() => UI.state.rv.res);
      if (r && r.pass === null) await click('[data-act=rvSelf][data-v="1"]');
    }
    if (!kinds.has('fix') || !kinds.has('listen') || !kinds.has('say')) throw new Error('kinds ' + [...kinds]);
    const c = await ev(id => Store.get(id), failed);
    if (!failed || c.rd || c.st !== 1) throw new Error('failed card ' + JSON.stringify(c));
    const others = await ev(id => Store.live().filter(c => c.id !== id).map(c => [c.st, c.due]), failed);
    if (!others.every(o => o[0] === 2)) throw new Error('others ' + JSON.stringify(others));
    await shot('16-review-done');
  });
  // ---- notebook
  await step('notebook: list, filter, add a card (→ L1)', async () => {
    await go('so-tay');
    let t = await text(); if (!/Sổ tay IELTS/.test(t) || !/people/.test(t)) throw new Error(t.slice(0, 300));
    await page.selectOption('#kt', '3'); await page.waitForTimeout(300);
    t = await text(); if (/exhibit/.test(t) || !/people/.test(t)) throw new Error('filter ' + t.slice(0, 300));
    await page.selectOption('#kt', 'all'); await page.waitForTimeout(300);
    await shot('17-notebook');
    await click('[data-act=cardNew]');
    await page.fill('#fx', 'a double-edged sword'); await page.fill('#fv', 'con dao hai lưỡi (lợi và hại)');
    await page.selectOption('#fsk', '3');
    await click('form[data-form=card] button[type=submit]'); await page.waitForTimeout(300);
    const c = await ev(() => Store.live().find(c => c.x === 'a double-edged sword'));
    if (!c || c.st !== 1 || c.c !== 301 || c.due !== undefined && c.due.length !== 10) throw new Error(JSON.stringify(c));
  });
  // ---- settings: target 7.5, calendar time change updates events
  await step('settings: target 7.5 and calendar time', async () => {
    await go('cai-dat');
    await shot('18-settings');
    const before = (await mcpCalls()).length;
    await page.selectOption('#sTarget', '7.5'); await page.fill('#sTime', '21:00');
    await click('form[data-form=settings] button.btn:not([type=button])'); await page.waitForTimeout(1200);
    const r = await ev(() => [Store.settings.ieltsTarget, Exam.goalT(), Ready.compute().T]);
    if (r.join() !== '7.5,7.5,7.5') throw new Error(JSON.stringify(r));
    const c = (await mcpCalls()).slice(before).filter(x => x[0] === 'update_event' || x[0] === 'create_event');
    if (!c.length || !c.every(x => /T21:00:00$/.test(x[1].startTime))) throw new Error(JSON.stringify(c.map(x => [x[0], x[1].startTime])));
    await go('ielts'); const t = await text(); if (!/mục tiêu 7\.5/.test(t)) throw new Error(t.slice(0, 200));
  });
  await step('calendar: explicit link + daily reminder', async () => {
    await go('cai-dat');
    const before = (await mcpCalls()).length;
    await click('[data-act=calDaily]'); await page.waitForTimeout(300);
    const c = (await mcpCalls()).slice(before);
    const d = c.find(x => x[0] === 'create_event');
    if (!d || !/IELTS · Học tối thiểu 20 phút/.test(d[1].summary) || d[1].recurrenceData?.[0] !== 'RRULE:FREQ=DAILY') throw new Error(JSON.stringify(c));
  });
  await step('backup', async () => {
    await click('[data-act=backup]'); await page.waitForTimeout(300);
    const d = await ev(() => __calls.filter(c => c[0] === 'download').map(c => c[1]));
    if (!d.some(n => /^super-ta-ielts-/.test(n))) throw new Error(JSON.stringify(d));
  });
  await step('stored exam doc keeps phase + history after nested updates', async () => {
    const doc = await ev(() => JSON.parse(JSON.stringify(__store.get('data/users/u-test/exam'))));
    const h = doc.ielts.hist;
    if (doc.ielts.phase !== 2 || h.L.length !== 1 || h.W.length !== 2 || doc.ielts.redo?.task !== 'W2' || Object.keys(doc.ielts.place).length !== 4) throw new Error(JSON.stringify(doc).slice(0, 400));
  });
  await step('guided redo: unlimited retries (no auto-release); from the 3rd fail the circuit comes first', async () => {
    const W = async () => {
      await go('hom-nay'); await click('.hero [data-act=exStart]');
      if ((await exRun()) !== 'run') throw new Error('not running');
      await page.fill('#exW', 'Technology is good for peoples because it help them to learn and to work. Many people use phones every day and it make life easier for everyone in the modern world today and tomorrow.');
      await click('[data-act=exSubmit]');
      if ((await exRun()) !== 'done') throw new Error('not done');
    };
    await W();
    if (!/LÀM LẠI CÓ HƯỚNG DẪN/.test(await ev(() => Gen.prompt('ielts', 'W2', exState('ielts'))))) throw new Error('guided prompt missing');
    let r = await ev(() => Exam.ex('ielts').redo?.tries); if (r !== 2) throw new Error('after 2nd fail ' + r);
    if (!(await page.isVisible('[data-act=exStart][data-t=W2]'))) throw new Error('no immediate retry button');
    await W();
    r = await ev(() => [Exam.ex('ielts').redo?.task, Exam.ex('ielts').redo?.tries, !!Exam.ex('ielts').stuck?.W]);
    if (r.join() !== 'W2,3,false') throw new Error('after 3rd fail ' + JSON.stringify(r));
    if (!/Đã trượt 3 lần/.test(await text())) throw new Error('no 3-fail advice');
    const tt = await ev(() => Exam.todayTask('ielts')); if (!tt.circuit || !/Trượt bài đo/.test(tt.why)) throw new Error(JSON.stringify(tt));
  });
  await step('circuit: small steps with instant feedback; Writing fails → only Writing must be redone', async () => {
    await go('hom-nay'); await click('.hero [data-act=cxStart]');
    if (await cxView() !== 'run') throw new Error('view ' + await ev(() => cxState().view + ' ' + cxState().err));
    const X = await ev(() => ({sks: cxState().sks, extra: cxState().extra, redo: cxState().redo, n: cxState().data.L.qs.length + cxState().data.R.qs.length, s: cxState().data.S.qs.length}));
    if (X.sks.length !== 4 || X.extra || X.redo || X.n !== 10 || X.s !== 2) throw new Error(JSON.stringify(X));
    await shot('21-circuit-step');
    const seen = await solveCircuit(sk => sk !== 'W');
    if (seen.join() !== X.sks.join()) throw new Error('steps ' + seen.join());
    if (await ev(() => cxState().view) !== 'done') throw new Error('not done');
    const t = await text();
    if (!/CHƯA ĐẠT/.test(t) || !/Bắt buộc: làm lại phần Viết/.test(t) || !/không giới hạn số lần/.test(t)) throw new Error(t.slice(0, 500));
    await shot('22-circuit-fail');
    const c = await ev(() => Exam.ex('ielts').credo); if (c?.sks?.join() !== 'W' || c.d !== today) throw new Error(JSON.stringify(c));
    const ses = await ev(() => Sessions.list.find(x => x.kind === 'circuit')); if (!ses || ses.pass || ses.per.W.pass || !ses.per.L.pass || !(ses.dur >= 0)) throw new Error(JSON.stringify(ses));
    const cards = await ev(() => Store.live().filter(c => c.tk === 'C').map(c => c.x)); if (!cards.includes('it makes life easier') || !cards.includes('a knock-on effect')) throw new Error('cards ' + cards);
    await page.waitForTimeout(800);
    const ce = (await mcpCalls()).filter(x => (x[0] === 'create_event' || x[0] === 'update_event') && x[1].startTime.startsWith(today)).pop();
    if (!ce || !/chuỗi bước nhỏ: phần Writing/.test(ce[1].description)) throw new Error('calendar ' + JSON.stringify(ce));
  });
  await step('circuit redo blocks new circuits; redo has only the failed step and passes', async () => {
    await go('hom-nay');
    const tt = await ev(() => Exam.todayTask('ielts')); if (!tt.circuit || !tt.redo || tt.sks.join() !== 'W') throw new Error(JSON.stringify(tt));
    if (!(await page.isDisabled('.more [data-act=cxStart][data-sk=all]'))) throw new Error('extra circuit not locked');
    await shot('23-home-credo');
    await click('.hero [data-act=cxStart]');
    if (await cxView() !== 'run') throw new Error('view');
    const X = await ev(() => [cxState().sks.join(), cxState().redo, /LÀM LẠI/.test(window.__lastPrompt)]); if (X.join() !== 'W,true,true') throw new Error(JSON.stringify(X));
    await solveCircuit(() => true);
    const t = await text(); if (!/ĐẠT/.test(t) || /CHƯA ĐẠT/.test(t)) throw new Error(t.slice(0, 300));
    if (await ev(() => Exam.ex('ielts').credo) !== null) throw new Error('credo not cleared');
    const tt2 = await ev(() => Exam.todayTask('ielts')); if (tt2.task !== 'W2' || !tt2.redo) throw new Error('full redo should follow ' + JSON.stringify(tt2));
  });
  await step('full-test redo passes → cleared', async () => {
    await ev(() => { __canned.gw = {...__canned.gw, crit: {TR: 7, CC: 7, LR: 7, GRA: 6}}; });
    await go('hom-nay'); await click('.hero [data-act=exStart]');
    if ((await exRun()) !== 'run') throw new Error('not running');
    await page.fill('#exW', 'A much better essay with enough words to be graded properly by the examiner in this test of the guided redo flow, written clearly with examples and a firm position throughout.');
    await click('[data-act=exSubmit]'); await exRun();
    const r = await ev(() => [exState('ielts').res.rec.pass, Exam.ex('ielts').redo, exState('ielts').res.v]);
    if (r.join() !== 'true,,6.5') throw new Error('pass ' + JSON.stringify(r));
  });
  await step('extra practice: single-skill step (no debt) + active recall of recent cards (no SRS change)', async () => {
    await go('hom-nay');
    await shot('24-home-more');
    await click('.more [data-act=cxStart][data-sk=R]');
    if (await cxView() !== 'run') throw new Error('view');
    if (await ev(() => cxState().sks.join() + cxState().extra) !== 'Rtrue') throw new Error('extra R');
    await solveCircuit(() => false);
    if (!/không tạo bài nợ/.test(await text())) throw new Error('no extra note');
    if (await ev(() => Exam.ex('ielts').credo) !== null) throw new Error('extra created debt');
    await go('hom-nay');
    const before = await ev(() => JSON.stringify(Store.live().map(c => [c.id, c.st, c.due, c.rd || 0])));
    await click('.more [data-act=rvRecent]'); await page.waitForTimeout(300);
    const q = await ev(() => [UI.route, UI.state.rv.mode, UI.state.rv.q.length]); if (q[0] !== 'on-tap' || q[1] !== 'recent' || q[2] < 4 || q[2] > 10) throw new Error(JSON.stringify(q));
    for (let g = 0; g < 30; g++) {
      if (await ev(() => UI.state.rv.phase) !== 'run') break;
      const cur = await ev(() => { const it = Review.cur(); return {x: Store.get(it.id).x, res: !!UI.state.rv.res}; });
      if (cur.res) { await click('#rvGo'); continue; }
      await page.fill('#rvAns', g % 2 ? 'wrong answer here' : cur.x); await click('#rvGo');
      const r = await ev(() => UI.state.rv.res); if (r && r.pass === null) await click('[data-act=rvSelf][data-v="0"]');
    }
    const after = await ev(() => JSON.stringify(Store.live().map(c => [c.id, c.st, c.due, c.rd || 0])));
    if (before !== after) throw new Error('recent drill changed SRS');
    const sec = await ev(() => Sessions.list.filter(s => s.d === today()).reduce((a, s) => a + (s.dur || 0), 0)); if (!(sec >= 0)) throw new Error('minutes');
  });
  await step('settings: daily minimum minutes', async () => {
    await go('cai-dat');
    await page.selectOption('#sMin', '30');
    await click('form[data-form=settings] button.btn:not([type=button])'); await page.waitForTimeout(600);
    await go('hom-nay'); if (!/\/30 phút/.test(await text())) throw new Error('dayMin not shown');
  });
  await step('mobile layout', async () => {
    await page.setViewportSize({width: 390, height: 844});
    await go('hom-nay'); await shot('19-mobile-home');
    await go('danh-gia'); await page.waitForTimeout(300); await shot('20-mobile-ready');
    const over = await ev(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (over) throw new Error('horizontal overflow');
  });
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK');
  await browser.close();
})();
