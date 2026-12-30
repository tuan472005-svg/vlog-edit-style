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
    if (r.join() !== '7,object,object,undefined,ielts') throw new Error(JSON.stringify(r));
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
  // ---- lộ trình theo unit
  const coView = async () => { for (let i = 0; i < 60; i++) { const v = await ev(() => coState().view); if (v !== 'gen' && v !== 'grading') return v; await page.waitForTimeout(150); } return 'timeout'; };
  const part = () => ev(() => coState().parts[coState().pi]);
  const next = async () => { await click('[data-act=coNext]'); await page.waitForTimeout(150); };
  const CU = () => ev(() => JSON.parse(JSON.stringify(Course.c())));
  await step('after placement: Unit 1 is created (Speaking 5.5 → Part 2 rung), no forced redo', async () => {
    for (let i = 0; i < 20 && !(await ev(() => !!Course.c())); i++) await page.waitForTimeout(150);
    const c = await CU();
    if (!c || c.u !== 1 || c.rung !== 2 || c.topic !== 'home' || c.step !== 0) throw new Error(JSON.stringify(c));
    if (await ev(() => Exam.ex('ielts').redo) != null) throw new Error('redo left');
    await click('[data-act=exHome]');
    const t = await text();
    if (!/Lộ trình IELTS Academic · mục tiêu 7\.0/.test(t) || !/Cổng lên giai đoạn 3/.test(t) || !/Unit 1 · Quê hương/.test(t) || !/Thang Speaking/.test(t)) throw new Error(t.slice(0, 500));
  });
  await step('migration of an existing learner (Speaking 4.0, old Part 3 debt) → Unit 1 Part 1, debt removed', async () => {
    await ev(async () => {
      await Store.saveExam({ielts: {course: null, redo: {task: 'S3', tries: 3, v: 4, focus: ['x'], d: '2026-12-20'}, credo: {sks: ['W']}, place: {S: 4}}});
      Store.exam = {ielts: {...Store.exam.ielts, course: null, redo: {task: 'S3', tries: 3, v: 4}, credo: {sks: ['W']}, place: {...Store.exam.ielts.place, S: 4}}};
    });
    for (let i = 0; i < 30; i++) { const c = await CU(); if (c && c.rung === 1) break; await page.waitForTimeout(150); }
    const c = await CU(), ex = await ev(() => [Exam.ex('ielts').redo, Exam.ex('ielts').credo]);
    if (!c || c.rung !== 1 || c.u !== 1 || ex[0] != null || ex[1] != null) throw new Error(JSON.stringify([c, ex]));
    const doc = await ev(() => JSON.parse(JSON.stringify(__store.get('data/users/u-test/exam'))));
    if (doc.ielts.redo != null || doc.ielts.course?.rung !== 1 || doc.ielts.hist.L.length !== 1) throw new Error(JSON.stringify(doc).slice(0, 300));
    await go('ielts'); await shot('09-roadmap-unit');
    await page.screenshot({path: path.join(SHOTS, '09b-roadmap-full.png'), fullPage: true});
  });
  await step('step 1 Học: lecture + model, toolkit (phrases with formula, collocations quiz, structures), writing, concept check → 19 toolkit cards', async () => {
    await go('hom-nay');
    const t0 = await text(); if (!/Unit 1 · Bước 1: Học/.test(t0)) throw new Error(t0.slice(0, 300));
    await shot('10-home-unit');
    await click('.hero [data-act=coGo]');
    if (await coView() !== 'run') throw new Error('view ' + await ev(() => coState().view + ' ' + coState().err));
    if (await ev(() => [Course.pack?.u, Course.pack?.phrases.length, Course.pack?.test.qs.length].join()) !== '1,8,3') throw new Error('pack');
    let t = await text(); if (!/Khung A-R-E/.test(t) || !/Bài mẫu band 6/.test(t) || !/Vì sao học phần này/.test(t)) throw new Error(t.slice(0, 300));
    if ((await page.$$('.msents .tag')).length < 6) throw new Error('labels');
    await shot('11-learn-khung');
    await next();
    if (await part() !== 'phrases') throw new Error(await part());
    await page.fill('#coP0', 'I grew up in a close-knit community.'); await click('[data-act=coCheck]');
    if (!(await ev(() => coState().res.phrases[0].pass))) throw new Error('phrase say');
    let tp = await text(); if (!/Bộ công cụ 1\/3/.test(tp) || !/live in \/ grow up in/.test(tp) || !/Viết/.test(tp)) throw new Error('phrase formula ' + tp.slice(0, 300));
    await shot('12-learn-phrases');
    await next();
    if (await part() !== 'colloc') throw new Error('colloc ' + await part());
    if (!(await page.isDisabled('[data-act=coNext]'))) throw new Error('colloc needs check');
    const ca = await ev(() => Course.collocQs().map(q => q.a)); if (ca.length !== 8) throw new Error('colloc qs ' + ca.length);
    for (let i = 0; i < ca.length; i++) await page.check(`input[name=cok${i}][value="${i === 3 ? 1 - ca[i] : ca[i]}"]`);
    await click('[data-act=coCheck]');
    tp = await text(); if (!/7\/8 câu đúng/.test(tp) || !/không nói: big traffic/.test(tp)) throw new Error('colloc marks ' + tp.slice(0, 300));
    await shot('12b-learn-colloc');
    await next();
    if (!/Cấu trúc câu áp dụng cao/.test(await text()) || !/It is \+ adj \+ for \+ sb \+ to V/.test(await text())) throw new Error('structs');
    await shot('12c-learn-structs');
    const g = await ev(() => Course.pack.gram.slice(0, 2).map(x => x.right));
    await page.fill('[data-co=g0]', g[0]); await page.fill('[data-co=g1]', 'My brother live in Hue number 2.');
    await click('[data-act=coCheck]');
    if (await ev(() => coState().res.gram.map(m => m.ok).join()) !== 'true,false') throw new Error('gram marks');
    await next(); if (await part() !== 'write') throw new Error('write');
    await next();
    const qs = await ev(() => Course.concepts().map(q => q.a));
    for (let i = 0; i < qs.length; i++) await page.check(`input[name=coc${i}][value="${qs[i]}"]`);
    await click('[data-act=coCheck]');
    if (!/5\/5 câu đúng/.test(await text())) throw new Error('concept');
    await next();
    if (await ev(() => coState().view) !== 'done') throw new Error('not done');
    t = await text(); if (!/Xong bước 1/.test(t) || !/19 thẻ/.test(t)) throw new Error(t.slice(0, 300));
    const c = await CU(); if (c.step !== 1 || c.done[0] !== today || c.tk !== today) throw new Error(JSON.stringify(c));
    const n = await ev(() => Store.live().filter(c => c.tk === 'U' && c.st === 1).length); if (n !== 19) throw new Error('cards ' + n);
    if (await ev(() => Course.pack.pv) !== 2 || await ev(() => Course.pack.structs[2].kw.join()) !== 'not,only') throw new Error('pack v2 / kw fallback ' + await ev(() => JSON.stringify(Course.pack.structs[2])));
    if (!(await ev(() => Course.doneToday()))) throw new Error('doneToday');
    await shot('13-learn-done');
  });
  await step('step 2 Luyện có hướng dẫn: label sentences, fix sentences, guided speaking with per-answer feedback, short listening', async () => {
    await click('[data-act=coGo]');
    if (await coView() !== 'run' || await part() !== 'label') throw new Error('label ' + await part());
    const ks = await ev(() => Course.pack.label.sents.map(s => s.k));
    for (let i = 0; i < ks.length; i++) await page.selectOption(`[data-co=l${i}]`, i === 1 ? 'E' : ks[i]);
    await click('[data-act=coCheck]');
    if (await ev(() => coState().res.label.filter(m => m.ok).length) !== ks.length - 1) throw new Error('label marks');
    await next();
    const gr = await ev(() => Course.pack.gram.slice(2, 7).map(x => x.right));
    for (let i = 0; i < 5; i++) await page.fill(`[data-co=x${i}]`, i === 4 ? 'My brother live in Hue number 7.' : gr[i]);
    await click('[data-act=coCheck]');
    if (await ev(() => coState().res.gfix.filter(m => m.ok).length) !== 4) throw new Error('gfix');
    await next(); if (await part() !== 'tkuse') throw new Error('tkuse ' + await part());
    if (await ev(() => Course.tkPick().map(x => x.id).join()) !== 's0,s1,c0,c1,p5') throw new Error('tk pick ' + await ev(() => Course.tkPick().map(x => x.id).join()));
    for (let i = 0; i < 5; i++) await page.fill(`#coU${i}`, i === 1 ? 'BADUSE The reason why I love it because it is calm.' : 'It is easy for me to relax in my quiet home every evening.');
    await click('[data-act=coCheck]'); await coView();
    if (await ev(() => coState().res.tkuse.ok) !== 4 || !/4\/5 câu dùng đúng/.test(await text())) throw new Error('tkuse ' + (await text()).slice(0, 300));
    await shot('14a-tkuse');
    await next(); if (await part() !== 'guided') throw new Error('guided');
    if (!(await page.isDisabled('[data-act=coNext]'))) throw new Error('next should wait for feedback');
    for (let i = 0; i < 3; i++) await page.fill(`#coS${i}`, 'My hometown is Hue because it is calm. For example I walk by the river.');
    await click('[data-act=coCheck]'); await coView();
    const t = await text(); if (!/Bản sửa band 6/.test(t) || !/✗ thiếu/.test(t) || !/Bộ công cụ đã dùng: It \+ is/.test(t) || !/Chia động từ theo chủ ngữ/.test(t)) throw new Error(t.slice(0, 400));
    if (await ev(() => JSON.stringify(coState().res.guided.items.map(i => i.tk))) !== '[["s0"],[],[]]') throw new Error('guided tk ids');
    await shot('14-guided-feedback');
    await next(); if (await part() !== 'qset') throw new Error('qset');
    for (let i = 0; i < 30 && !(await ev(() => !!coState().qs)); i++) await page.waitForTimeout(150);
    await page.waitForTimeout(200);
    const q = await ev(() => coState().qs.qs.map(x => [x.type, x.type === 'gap' ? x.a[0] : x.a]));
    for (let j = 0; j < q.length; j++) { const [ty, a] = q[j]; if (ty === 'gap') await page.fill(`[data-co=q${j}]`, j === 0 ? 'zzz' : a); else await page.check(`input[name=coq${j}][value="${a}"]`); }
    await click('[data-act=coCheck]');
    if (await ev(() => coState().res.qset.ok) !== q.length - 1) throw new Error('qset marks');
    await next();
    if (await ev(() => coState().view) !== 'done') throw new Error('not done');
    const c = await CU(); if (c.step !== 2 || c.errs.length < 1) throw new Error(JSON.stringify(c));
    const cards = await ev(() => Store.live().filter(c => c.tk === 'U').map(c => c.x));
    if (!cards.includes('My brother lives in Hue number 7.') || !cards.includes('it makes me happy') || !cards.includes('The reason why I love it is that it is calm.')) throw new Error('cards ' + cards.join(' | '));
    const eb = await ev(() => JSON.parse(JSON.stringify(Errbook.E())));
    if (eb.sva?.ss !== 1 || eb.sva.s !== 'new' || eb.order?.ss !== 1) throw new Error('errbook after step 2 ' + JSON.stringify(eb));
  });
  await step('step 3 Luyện tự do: 4/3/2 speaking (timer, feedback after round 1, fluency table), paragraph, short reading', async () => {
    await click('[data-act=coGo]');
    if (await coView() !== 'run' || await part() !== 'f432') throw new Error('f432');
    const say = 'My hometown is a small city in central Vietnam and it is very peaceful because people are friendly and kind and there are many trees along the river and I love walking there every evening with my family um';
    for (let r = 0; r < 3; r++) {
      await click('[data-act=coRound]');
      if (!(await ev(() => !!coState().fr))) throw new Error('round not started');
      await page.fill('#coF', say);
      await ev(r => { coState().fr.t0 -= [100, 70, 61][r] * 1000; }, r);
      if (r < 2) await click('[data-act=coRoundEnd]');
      await page.waitForTimeout(1600);
      if (await ev(() => coState().f.length) !== r + 1) throw new Error('round ' + r + ' not saved');
      if (r === 0) { for (let i = 0; i < 20 && !(await ev(() => !!coState().ffb)); i++) await page.waitForTimeout(150); await page.waitForTimeout(300); if (!/Sửa trước khi nói lần 2/.test(await text())) throw new Error('no feedback'); await shot('15-f432-feedback'); }
    }
    const f = await ev(() => coState().f.map(x => [x.s, x.wpm, x.fill]));
    if (f[0][0] !== 100 || f[2][0] !== 60 || !(f[2][1] > f[0][1]) || f[0][2] < 1) throw new Error(JSON.stringify(f));
    if (!/Từ\/phút: lần 1/.test(await text())) throw new Error('no comparison');
    await shot('16-f432-done');
    await next(); if (await part() !== 'wpara') throw new Error('wpara');
    await page.fill('#coW', LONG(60)); await click('[data-act=coCheck]'); await coView();
    if (!/4\/5 tiêu chí/.test(await text())) throw new Error('wpara judge ' + (await text()).slice(0, 300));
    await next();
    for (let i = 0; i < 30 && !(await ev(() => !!coState().qs)); i++) await page.waitForTimeout(150);
    await page.waitForTimeout(200);
    if (!(await page.isVisible('.passage'))) throw new Error('reading passage');
    await click('[data-act=coSkip]');
    if (await ev(() => coState().view) !== 'done') throw new Error('not done');
    const c = await CU(); if (c.step !== 3 || c.f?.length !== 3) throw new Error(JSON.stringify(c));
    const s = await ev(() => Sessions.list.find(x => x.kind === 'unit' && x.step === 2)); if (!s?.skip?.includes('qset') || s.f?.length !== 3) throw new Error(JSON.stringify(s));
    const t = await text(); if (!/Sổ lỗi:/.test(t) || !/Chia động từ theo chủ ngữ" đã lặp ở ≥ 2 bài/.test(t)) throw new Error('errbook line ' + t.slice(0, 400));
    await shot('16b-step3-done-errbook');
    const nx = await ev(() => Course.next()); if (nx.kind !== 'err' || nx.keys.join() !== 'sva') throw new Error(JSON.stringify(nx));
    if (await ev(() => Course.doneToday())) throw new Error('day must not be done while a drill is due');
  });
  await step('Sổ lỗi: repeated SVA error → mandatory drill before the test (fix own sentences + 2 new ones), shown on Today, nav badge, Calendar', async () => {
    await go('hom-nay');
    let t = await text(); if (!/SỬA LỖI LẶP \(BẮT BUỘC\)/.test(t) || !/Sửa lỗi ngay/.test(t)) throw new Error(t.slice(0, 300));
    if (await ev(() => document.querySelector('#navErr')?.textContent) !== '1') throw new Error('nav badge');
    if (await ev(() => Cal.redo()?.list?.[0]?.s) !== 'sửa lỗi lặp') throw new Error('calendar redo ' + JSON.stringify(await ev(() => Cal.redo())));
    await go('so-loi'); t = await text();
    if (!/1 nhóm đang sửa/.test(t) || !/BẮT BUỘC HÔM NAY/.test(t) || !/Luyện đạt: 0\/2 ngày/.test(t)) throw new Error('so-loi ' + t.slice(0, 500));
    await shot('16c-so-loi');
    await go('hom-nay'); await click('.hero [data-act=coGo]');
    if (await coView() !== 'run' || await part() !== 'edrill') throw new Error('drill ' + await part());
    const it = await ev(() => coState().ed[0].items.map(i => [i.wrong, i.right, !!i.own]));
    if (it.length !== 3 || !it[0][2] || !it[1][2] || it[2][2] || it.slice(0, 2).map(x => x[0]).sort().join('|') !== 'it have many tree|it make me happy') throw new Error('drill items ' + JSON.stringify(it));
    await shot('16d-drill');
    await click('[data-act=coCheck]'); await coView();
    if (await ev(() => coState().res.edrill.all)) throw new Error('unchanged must fail');
    if (!(await page.isHidden('[data-act=coNext]'))) throw new Error('next must be hidden until all pass');
    for (let i = 0; i < 3; i++) await page.fill(`[data-co=e0_${i}]`, it[i][1]);
    await page.fill('#coEp0_0', 'BADDRILL He work in a bank.'); await page.fill('#coEp0_1', 'My sister lives near the city centre.');
    await click('[data-act=coCheck]'); await coView();
    let r = await ev(() => coState().res.edrill);
    if (r.all || !r.fix.e0_0 || !r.fix.e0_2 || r.prod.p0_0.ok || !r.prod.p0_1.ok) throw new Error('drill marks ' + JSON.stringify(r));
    if (!/He works in a bank/.test(await text())) throw new Error('correction shown');
    await page.fill('#coEp0_0', 'He works in a bank near my house.');
    await click('[data-act=coCheck]'); await coView();
    if (!(await ev(() => coState().res.edrill.all))) throw new Error('drill not all ' + JSON.stringify(await ev(() => coState().res.edrill)));
    if (await ev(() => __calls.filter(c => c[1] === 'ueb').length) !== 2) throw new Error('only unfinished sentences re-checked');
    await next();
    t = await text(); if (!/Xong luyện sửa lỗi/.test(t) || !/luyện đạt 1\/2 ngày/.test(t)) throw new Error(t.slice(0, 300));
    await shot('16e-drill-done');
    const e = await ev(() => JSON.parse(JSON.stringify(Errbook.E().sva))); if (!e.dd.includes(today) || e.s !== 'drill') throw new Error(JSON.stringify(e));
    if (await ev(() => Errbook.due().length) !== 0 || await ev(() => Course.next().kind) !== 'step') throw new Error('gate not cleared');
    const ses = await ev(() => Sessions.list.find(s => s.kind === 'err')); if (!ses || ses.keys.join() !== 'sva') throw new Error('drill session');
  });
  const SPK = 'Yes, I really like it, mainly because it is calm. It is easy for me to relax there because there is no heavy traffic and we live in a close-knit community. For example, last Sunday I walked along the river with my friends.';
  const WRT = n => 'Living near the workplace has clear benefits. It is easy for me to save time when there is no heavy traffic, and people can build a close-knit community. ' + LONG(n);
  const doTest = async (speak, write) => {
    if (await coView() !== 'run' || await part() !== 'tgram') throw new Error('tgram ' + await part());
    const gr = await ev(() => coState().td.gram.map(x => x.right));
    for (let i = 0; i < 5; i++) await page.fill(`[data-co=t${i}]`, gr[i]);
    await click('[data-act=coCheck]');
    if (!(await ev(() => coState().res.tgram.pass))) throw new Error('tgram');
    await next();
    if (!/Phần 2\/3/.test(await text()) || !/đủ 3 điều kiện/.test(await text())) throw new Error('tspeak header');
    const n = await ev(() => coState().td.qs.length);
    if (await ev(() => Course.R().short === 'Part 1') && n !== 3) throw new Error('Part 1 test must have 3 questions, got ' + n);
    if (n > 1) {
      if ((await page.$$('textarea[id^=coA]')).length !== 1 || !/Câu 1\/3/.test(await text()) || await page.$('[data-act=coCheck]')) throw new Error('one question per screen');
      await page.fill('#coA0', speak);
      if (!/✓ Câu 1/.test(await text()) || !/\d+ \/ ≥ 24 từ/.test(await text())) throw new Error('word counter / done chip');
      if (!globalThis.__tspShot) { globalThis.__tspShot = 1; const vp = page.viewportSize(); await page.setViewportSize({width: 390, height: 844}); await click('.qsteps [data-act=coQi][data-i="1"]'); await page.fill('#coA1', 'Yes, I do.'); await page.evaluate(() => document.querySelector('.qsteps').scrollIntoView({block: 'start'})); await shot('17a-tspeak-stepper'); await page.setViewportSize(vp); await click('.qsteps [data-act=coQi][data-i="0"]'); }
    }
    for (let i = 0; i < n; i++) { if (n > 1) await click(`.qsteps [data-act=coQi][data-i="${i}"]`); await page.fill(`#coA${i}`, speak); }
    if (n > 1 && !/Câu 1: \d+ từ · Câu 2: \d+ từ/.test(await text())) throw new Error('summary before submit');
    await click('[data-act=coCheck]'); await coView();
    if (n > 1 && (await page.$$('textarea[id^=coA]')).length !== n) throw new Error('all answers shown after grading');
    await next();
    if (await part() !== 'twrite' || !/Phần 3\/3 · Viết/.test(await text())) throw new Error('twrite ' + await part());
    if (!(await page.isDisabled('[data-act=coNext]'))) throw new Error('twrite must be graded first');
    await page.fill('#coW', write);
    await click('[data-act=coCheck]'); await coView();
    await next();
  };
  await step('step 4 Kiểm tra nhỏ: fails → CHƯA ĐẠT, remedial on exactly the missed criteria, on Calendar today', async () => {
    await go('hom-nay'); await click('.hero [data-act=coGo]');
    const minW = await ev(() => Course.W().minW);
    await doTest('BADANSWER ' + SPK, 'NOTOOL ' + WRT(minW));
    if (await ev(() => coState().view) !== 'done') throw new Error('not done');
    const t = await text(); if (!/CHƯA ĐẠT/.test(t) || !/học bù đúng phần còn thiếu/.test(t) || !/Viết — vận dụng: mới dùng đúng 0 mục/.test(t) || !/Nói · vận dụng/.test(t)) throw new Error(t.slice(0, 600));
    await shot('17-test-fail');
    await page.screenshot({path: path.join(SHOTS, '17b-test-fail-full.png'), fullPage: true});
    const c = await CU(); if (c.step !== 3 || c.test.tries !== 1 || c.test.pass || c.test.rem.crit.join() !== '1,2,3' || c.test.rem.g || c.test.rem.tk.length || !c.test.rem.w?.tk || c.test.tool.join() !== '3,0') throw new Error(JSON.stringify(c.test));
    const s = await ev(() => coState().res.tspeak); if (!s.tool.pass || s.tool.used.length !== 3 || s.tool.used.some(u => u.id === 'c1') || !s.hit.sva || s.rep.length) throw new Error('speak tool ' + JSON.stringify(s.tool) + JSON.stringify(s.hit));
    const ses = await ev(() => Sessions.list.find(x => x.kind === 'unit' && x.step === 3 && x.tries === 1)); if (ses?.ans?.g?.length !== 5 || ses.tool.join() !== '3,0') throw new Error('session ' + JSON.stringify(ses));
    await page.waitForTimeout(800);
    const ce = (await mcpCalls()).filter(x => (x[0] === 'create_event' || x[0] === 'update_event') && x[1].startTime.startsWith(today)).pop();
    if (!ce || !/học bù/.test(ce[1].description)) throw new Error('calendar ' + JSON.stringify(ce));
  });
  await step('remedial: local practice must pass (unlimited), then a NEW test → ĐẠT', async () => {
    await go('hom-nay');
    if (!/HỌC BÙ RỒI KIỂM TRA LẠI/.test(await text())) throw new Error((await text()).slice(0, 300));
    await click('.hero [data-act=coGo]');
    if (await coView() !== 'run' || await part() !== 'rem') throw new Error('rem');
    const minW = await ev(() => Course.W().minW);
    const keys = await ev(() => Course.remItems().map(i => i.key)); if (keys.join() !== 'r1,r2,r3,rw') throw new Error(keys.join());
    if (!/Viết: /.test(await text())) throw new Error('writing remedial');
    if (!/Phải đạt tất cả 4 mục/.test(await text())) throw new Error('item count');
    await page.fill('#coRr1', 'Yes.'); await click('[data-act=coCheck]');
    if (await ev(() => !!coState().res.rem)) throw new Error('should not pass');
    if (!/Còn 4\/4 mục chưa đạt/.test(await text()) || (await page.$$('.remleft [data-act=coJump]')).length < 8) throw new Error('left list ' + (await text()).slice(0, 400));
    await shot('18-remedial');
    await page.fill('#coRr1', 'I like it because it is calm and quiet.');
    await page.fill('#coRr2', 'Yes, I do. For example, last weekend I went fishing there with my dad.');
    await page.fill('#coRr3', 'Yes, I do. Mainly because it is calm and the people are friendly. For example, last Sunday I walked along the river with my friends and we had a lot of fun together.');
    await page.fill('#coRrw', LONG(minW + 5));
    await click('[data-act=coCheck]');
    if (await ev(() => coState().res.remMarks.rw) !== false || await ev(() => !!coState().res.rem)) throw new Error('writing without toolkit must not pass');
    if (!/Còn 1\/4 mục chưa đạt/.test(await text()) || !/mới dùng 0 mục của bộ công cụ/.test(await text())) throw new Error('reason ' + (await text()).slice(-600));
    await shot('18b-remedial-left');
    await page.fill('#coRrw', WRT(minW));
    await click('[data-act=coCheck]');
    if (!(await ev(() => !!coState().res.rem?.all))) throw new Error('rem not passed ' + JSON.stringify(await ev(() => coState().res.remMarks)));
    await next();
    if (!/Xong học bù/.test(await text())) throw new Error('rem done');
    await click('[data-act=coGo]');
    if (await coView() !== 'run') throw new Error('retest ' + await ev(() => coState().err));
    if (await ev(() => [Course.pack.rtN, __calls.filter(c => c[1] === 'uretest').length].join()) !== '1,1') throw new Error('retest not generated');
    if (!(await ev(() => !!coState().td?.w?.prompt))) throw new Error('retest has a writing task');
    await doTest(SPK + ' Honestly, the park is a breath of fresh air.', WRT(minW));
    const t = await text(); if (!/ĐẠT/.test(t) || /CHƯA ĐẠT/.test(t) || !/Điểm cộng sáng tạo \+1/.test(t)) throw new Error(t.slice(0, 400));
    await shot('19-test-pass');
    await page.screenshot({path: path.join(SHOTS, '19b-test-pass-full.png'), fullPage: true});
    const c = await CU(); if (c.step !== 4 || c.rp !== 1 || c.test.tries !== 2 || !c.test.pass || c.done[3] !== today || c.test.bonus !== 1) throw new Error(JSON.stringify(c));
    if (!(await ev(() => Store.live().some(x => x.x === 'a breath of fresh air')))) throw new Error('bonus card');
  });
  await step('grading rules: quotes must be in the answer, repeated watched error fails a part, bonus never rescues a fail', async () => {
    const r = await ev(() => {
      const u = Course.parseUse({used: [{id: 'c1', q: 'not in this text at all', ok: true}, {id: 's0', q: 'It is easy for me to', ok: true}, {id: 'c0', q: 'heavy traffic', ok: false}], extra: [{x: 'over the moon', q: 'over the moon'}, {x: 'heavy traffic', q: 'heavy traffic'}]}, 'It is easy for me to sleep. There is heavy traffic.');
      const mk = errors => ({checks: [], errors, pass: true});
      const sva = {wrong: 'he go', right: 'he goes', why: '', k: 'sva'};
      const g1 = Course.gate(mk([sva, sva]), {used: [{id: 's0', q: 'It is easy for me to', ok: true}, {id: 'c0', q: 'heavy traffic', ok: true}, {id: 'p0', q: 'a close-knit community', ok: true}], extra: [{x: 'a breath of fresh air', q: 'a breath of fresh air'}]}, 'It is easy for me to live in a close-knit community despite heavy traffic, a breath of fresh air.');
      const g2 = Course.gate(mk([sva]), {used: [{id: 's0', q: 'It is easy for me to', ok: true}, {id: 'c0', q: 'heavy traffic', ok: true}, {id: 'p0', q: 'a close-knit community', ok: true}]}, 'It is easy for me to live in a close-knit community despite heavy traffic.');
      return {u: [u.used.map(x => x.id + x.ok).join(), u.n, u.extra.length], g1: [g1.pass, g1.rep.join(), g1.tool.extra.length], g2: [g2.pass, g2.rep.length]};
    });
    if (JSON.stringify(r) !== JSON.stringify({u: ['s0true,c0false', 1, 0], g1: [false, 'sva', 1], g2: [true, 0]})) throw new Error(JSON.stringify(r));
  });
  await step('step 5 Đánh giá: compare, self-rating, choose next topic → Unit 2', async () => {
    await click('[data-act=coGo]');
    if (await coView() !== 'run' || await part() !== 'review') throw new Error('review');
    const t = await text(); if (!/2 lần/.test(t) || !/từ\/phút lần 1 → lần 3/.test(t) || !/từng phải học bù/.test(t)) throw new Error(t.slice(0, 500));
    await click('[data-act=coConf][data-v="4"]'); await click('[data-act=coTopic][data-v=work]');
    await shot('20-review');
    await click('[data-act=coFinishUnit]');
    if (!/XONG UNIT 1/.test(await text())) throw new Error('unit done');
    const c = await CU(); if (c.u !== 2 || c.topic !== 'work' || c.rung !== 1 || c.rp !== 1 || c.step !== 0 || c.hist.length !== 1 || c.hist[0].conf !== 4 || c.cp || c.g !== 1 || c.test.tries !== 0) throw new Error(JSON.stringify(c));
  });
  await step('after Unit 2: rung up to Part 2 + periodic band check (Speaking Part 1 + weakest-evidence skill), no debt', async () => {
    await ev(async () => { const C = Course.c(); await Course.save({...C, step: 4, done: C.done.map(() => today()), rp: 2, test: {...C.test, tries: 1, pass: true}}); });
    await go('hom-nay'); await click('.hero [data-act=coGo]');
    if (await coView() !== 'run' || await part() !== 'review') throw new Error('review');
    if (!/lên nấc mới/.test(await text())) throw new Error('no rung-up note');
    await click('[data-act=coFinishUnit]');
    let c = await CU(); if (c.u !== 3 || c.rung !== 2 || c.rp !== 0 || !c.cp || c.cp.parts[0] !== 'S1' || c.cp.got.join() !== ',') throw new Error(JSON.stringify(c));
    console.log('     checkpoint →', c.cp.parts.join(' + '));
    await go('hom-nay');
    if (!/Bài đo định kỳ · Speaking Part 1/.test(await text())) throw new Error((await text()).slice(0, 300));
    await click('.hero [data-act=exStart]');
    if ((await exRun()) !== 'run') throw new Error('S1 not running');
    const n = await ev(() => exState('ielts').data.steps.length); if (n !== 6) throw new Error('S1 steps ' + n);
    for (let i = 0; i < n; i++) { await page.fill('#exS', 'Yes, I like it mainly because it is calm, for example last Sunday I walked by the river.'); if (i < n - 1) await click('[data-act=exNextStep]'); }
    await click('[data-act=exSubmit]');
    if ((await exRun()) !== 'done') throw new Error('S1 not done');
    let t = await text(); if (/Bắt buộc/.test(t) || !/Đã ghi vào bài đo định kỳ/.test(t)) throw new Error(t.slice(0, 500));
    await shot('21-checkpoint-S1');
    c = await CU(); if (c.cp?.got[0] == null || c.cp.got[1] != null) throw new Error(JSON.stringify(c.cp));
    if (await ev(() => Exam.ex('ielts').redo) != null) throw new Error('band check created debt');
    const t2 = c.cp.parts[1];
    await go('hom-nay'); await click('.hero [data-act=exStart]');
    if ((await exRun()) !== 'run') throw new Error('part 2 not running');
    if (t2 === 'L') { for (let j = 0; j < 10; j++) { if (j % 2) await page.check(`input[name=q0_${j}][value=B]`); else await page.fill(`[data-ans=q0_${j}]`, j === 0 ? '9.30' : '10.45'); } }
    else if (t2 === 'R') { const q = await ev(() => exState('ielts').data.qs.map(x => [x.type, x.type === 'gap' ? x.a[0] : x.a])); for (let j = 0; j < q.length; j++) { const [ty, a] = q[j]; if (ty === 'gap') await page.fill(`[data-ans=q0_${j}]`, a); else await page.check(`input[name=q0_${j}][value="${a}"]`); } }
    else await page.fill('#exW', LONG(200));
    await click('[data-act=exSubmit]'); await exRun();
    if (!/Xong bài đo định kỳ/.test(await text())) throw new Error(JSON.stringify(await ev(() => [exState('ielts').res.rec, exState('ielts').task, Course.c().cp, Course.c().cpl])) + (await text()).slice(0, 200));
    c = await CU(); if (c.cp !== null || c.cpl?.got.some(g => g == null)) throw new Error(JSON.stringify([c.cp, c.cpl]));
    const tt = await ev(() => Course.next()); if (tt.kind !== 'step' || tt.step !== 0) throw new Error(JSON.stringify(tt));
    await go('hom-nay'); await go('ielts'); t = await text(); if (!/Bài đo định kỳ gần nhất/.test(t) || !/Unit 3/.test(t) || !/Part 2 · khung 4 ý/.test(t)) throw new Error(t.slice(0, 600));
    const ses = await ev(() => Sessions.list.filter(s => s.kind === 'exam' && s.cp).length); if (ses !== 2) throw new Error('cp sessions ' + ses);
  });
  // ---- readiness
  await step('readiness: CHƯA ĐỦ, plan from the unit route', async () => {
    await go('danh-gia'); await page.waitForTimeout(300);
    const t = await text();
    if (!/CHƯA ĐỦ/.test(t) || !/Kế hoạch 7 ngày/.test(t) || !/Unit 3/.test(t)) throw new Error(t.slice(0, 500));
    const R = await ev(() => { const R = Ready.compute(); return {v: R.verdict, w: R.weak?.sk}; });
    if (R.v !== 'not') throw new Error(JSON.stringify(R));
    const plan = await ev(() => Course.plan7().map(p => p.n));
    if (plan.length !== 7 || !/Đã xong phần bắt buộc/.test(plan[0])) throw new Error(plan.join(' | '));
    console.log('     plan →', plan.join(' | '));
    await shot('22-ready-not');
    await page.screenshot({path: path.join(SHOTS, '22b-ready-full.png'), fullPage: true});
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
    await ev(() => { window.__keep = Store.exam; const mk = vals => vals.map((v, i) => ({d: '2026-12-0' + (i + 1), v, p: 3, t: 'x', ts: i})); Store.exam = {ielts: {phase: 3, course: window.__keep.ielts.course, hist: {L: mk([7, 7.5, 7]), R: mk([7, 7, 7.5]), W: mk([7, 7, 7]), S: mk([7, 7, 7])}}}; UI.render(true); });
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
    for (let guard = 0; guard < 160; guard++) {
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
  await step('stored exam doc keeps phase + history + course after nested updates', async () => {
    const doc = await ev(() => JSON.parse(JSON.stringify(__store.get('data/users/u-test/exam'))));
    const h = doc.ielts.hist, c = doc.ielts.course;
    if (doc.ielts.phase !== 2 || h.L.length < 1 || h.S.length !== 2 || doc.ielts.redo != null || Object.keys(doc.ielts.place).length !== 4 || c.u !== 3 || c.hist.length !== 2 || c.cp !== null) throw new Error(JSON.stringify(doc).slice(0, 500));
    const unit = await ev(() => JSON.parse(JSON.stringify(__store.get('data/users/u-test/unit'))));
    if (!unit || unit.u !== 1 || unit.rtN !== 1) throw new Error('unit pack ' + JSON.stringify(unit)?.slice(0, 100));
  });
  await step('extra practice: single-skill step (no debt) + active recall of recent cards (no SRS change)', async () => {
    await go('hom-nay');
    await shot('24-home-more');
    await click('.more [data-act=cxStart][data-sk=R]');
    if (await cxView() !== 'run') throw new Error('view');
    if (await ev(() => cxState().sks.join() + cxState().extra) !== 'Rtrue') throw new Error('extra R');
    await solveCircuit(() => false);
    if (!/không tạo bài nợ/.test(await text())) throw new Error('no extra note');
    if (await ev(() => Exam.ex('ielts').credo) != null || await ev(() => Course.c().test.tries) !== 0) throw new Error('extra created debt');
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
  await step('learner in the middle of Unit 1 (real-data shape): old errors classified → SVA + fragments become drills → drill → toolkit lesson → retest', async () => {
    await go('hom-nay');
    await ev(async () => {
      const C = Course.c(), d = today();
      const errs = [['my mom accept me', 'my mom accepts me'], ['help me retract my energy', 'helps me recharge my energy'], ['Because They got', 'They got'], ['Because it was the place, I had', 'It was the place where I had'], ['a noisy sounds', 'noisy sounds'], ['show off with', 'show off']].map(([wrong, right]) => ({wrong, right, why: ''}));
      await Course.save({...C, u: 1, topic: 'home', rung: 1, rp: 0, g: 0, w: 0, step: 3, done: [d, d, d, null, null], tk: null, errs, cp: null,
        test: {tries: 1, pass: false, rem: {crit: [1, 2], g: true, len: false, done: true}, crit: [true, false, false, false, false], miss: [1, 2, 4], gq: [0, 5]}});
      Course.pack = {...Course.pack, pv: undefined};
      __store.delete('data/users/u-test/errbook'); Store.eb = {}; Store.ebExists = false;
      await Errbook.migrate();
    });
    for (let i = 0; i < 20 && !(await ev(() => Errbook.watch().length)); i++) await page.waitForTimeout(150);
    const w = await ev(() => Errbook.watch().join()); if (w !== 'sva,frag' && w !== 'frag,sva') throw new Error('watch ' + w + ' ' + JSON.stringify(await ev(() => Store.eb)));
    if (await ev(() => Errbook.due().length) !== 2) throw new Error('due');
    if (await ev(() => Store.eb.migN) < 6) throw new Error('migN');
    await go('so-loi'); if (!/2 nhóm đang sửa/.test(await text())) throw new Error('so-loi');
    await shot('25-so-loi-migrated');
    await go('hom-nay');
    if (!/SỬA LỖI LẶP/.test(await text())) throw new Error('today ' + (await text()).slice(0, 200));
    await click('.hero [data-act=coGo]');
    if (await coView() !== 'run' || await ev(() => coState().ed.length) !== 2) throw new Error('two groups');
    const items = await ev(() => coState().ed.map(g => g.items.map(i => i.right)));
    for (let g = 0; g < 2; g++) { for (let i = 0; i < items[g].length; i++) await page.fill(`[data-co=e${g}_${i}]`, items[g][i]); for (let i = 0; i < 2; i++) await page.fill(`#coEp${g}_${i}`, 'My father works in a small office near our house.'); }
    await click('[data-act=coCheck]'); await coView();
    if (!(await ev(() => coState().res.edrill.all))) throw new Error('drill ' + JSON.stringify(await ev(() => coState().res.edrill)));
    await next();
    let nx = await ev(() => Course.next()); if (nx.kind !== 'tk') throw new Error(JSON.stringify(nx));
    await go('hom-nay'); if (!/BỔ SUNG BỘ CÔNG CỤ/.test(await text())) throw new Error('tk on today');
    const packs = await ev(() => __calls.filter(c => c[1] === 'upack').length);
    await click('.hero [data-act=coGo]');
    if (await coView() !== 'run' || await ev(() => coState().parts.join()) !== 'phrases,colloc,gram,tkuse') throw new Error('tk parts ' + await ev(() => coState().parts.join() + coState().err));
    if (await ev(() => __calls.filter(c => c[1] === 'upack').length) !== packs + 1 || await ev(() => Course.pack.rtN) !== 1) throw new Error('pack regenerated with retest');
    await next(); await click('[data-act=coSkip]'); await next();
    if (await part() !== 'tkuse' || await page.isVisible('[data-act=coSkip]')) throw new Error('tkuse must not be skippable');
    for (let i = 0; i < 5; i++) await page.fill(`#coU${i}`, 'It is easy for me to relax in my quiet home.');
    await click('[data-act=coCheck]'); await coView(); await next();
    if (!/Xong bộ công cụ Unit 1/.test(await text())) throw new Error((await text()).slice(0, 300));
    await shot('26-tk-done');
    const c = await CU(); if (c.tk !== today || c.step !== 3) throw new Error(JSON.stringify(c));
    nx = await ev(() => Course.next()); if (nx.kind !== 'retest') throw new Error(JSON.stringify(nx));
    const miss = await ev(() => Course.missText()); if (!miss.some(m => /Nói: /.test(m)) || !miss.some(m => /Ngữ pháp/.test(m))) throw new Error(JSON.stringify(miss));
  });
  await step('remedial with grammar + repeated-error items: progress list, specific reasons, correct answer after 2 real attempts', async () => {
    await ev(async () => { const C = Course.c(); await Course.save({...C, test: {...C.test, rem: {crit: [1, 2], g: true, len: false, ek: ['sva'], done: false}}}); });
    await go('hom-nay'); await click('.hero [data-act=coGo]');
    if (await coView() !== 'run' || await part() !== 'rem') throw new Error('rem ' + await part());
    const keys = await ev(() => Course.remItems().map(i => i.key));
    if (keys.length !== 7 || !keys.includes('resva0') || !keys.includes('rg0')) throw new Error(keys.join());
    if (!/Phải đạt tất cả 7 mục/.test(await text())) throw new Error('count');
    const right = await ev(() => Course.remItems().find(i => i.key === 'rg0').g.right);
    await page.fill('[data-co=rg0]', 'She worked in a bank 1.');
    await click('[data-act=coCheck]');
    let t = await text(); if (!/Còn 7\/7 mục chưa đạt/.test(t) || !/sai thêm 1 lần nữa app sẽ hiện câu đúng/.test(t) || t.includes('câu đúng: ' + right)) throw new Error('first try ' + t.slice(-500));
    await page.fill('[data-co=rg0]', 'She working in a bank 1.');
    await click('[data-act=coCheck]');
    t = await text(); if (!t.includes('câu đúng: ' + right)) throw new Error('no reveal ' + right + ' | ' + t.slice(-600));
    if ((t.match(/câu đúng:/g) || []).length !== 1) throw new Error('untouched items must not reveal');
    await page.fill('[data-co=rg0]', right);
    await click('[data-act=coCheck]');
    if (!(await ev(() => coState().res.remMarks.rg0))) throw new Error('rg0 should pass now');
    await shot('27-remedial-reveal');
    await ev(() => { UI.state.co = {view: null}; });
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
