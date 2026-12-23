/* circuit.js — Chuỗi 4 kỹ năng IELTS: các bước nhỏ (Nghe 5 câu · Đọc 5 câu · Viết 1 đoạn · Nói 2 câu).
   Mỗi bước có phản hồi ngay; đạt khi ≥ 80% (L/R: 4/5 câu đúng · W/S: 4/5 tiêu chí). Phần chưa đạt phải làm lại (câu hỏi mới),
   làm ngay được, không giới hạn số lần; chưa đạt thì chuỗi mới bị khoá. */
'use strict';
const CSK = {L: 'Nghe', R: 'Đọc', W: 'Viết', S: 'Nói'};
const CMIN = {L: 4, R: 5, W: 7, S: 4};
const CPASS = 0.8;
/* bước Viết xoay vòng; Task 2 gấp đôi Task 1 như trọng số điểm thật */
const WKIND = {
  body: {n: 'Viết 1 đoạn thân bài (Task 2)', min: ph => [80, 80, 100, 120][ph] || 100,
    ask: 'Ra 1 đề Task 2 đầy đủ trong "prompt" và 1 ý cần phát triển trong "point" (1 câu tiếng Anh). Người học CHỈ viết 1 đoạn thân bài phát triển đúng ý đó.',
    checks: ['Câu chủ đề nêu rõ 1 ý chính, đúng ý được giao', 'Có giải thích (vì sao / như thế nào), không chỉ khẳng định', 'Có ví dụ cụ thể, liên quan', 'Mạch lạc: các câu nối ý hợp lý, từ nối/tham chiếu dùng đúng', 'Ngữ pháp: tối đa 2 lỗi, có ít nhất 1 câu phức đúng']},
  intro: {n: 'Viết mở bài (Task 2)', min: () => 40,
    ask: 'Ra 1 đề Task 2 đầy đủ trong "prompt". Người học CHỈ viết mở bài: diễn đạt lại đề + nêu quan điểm/hướng trả lời + định hướng 2 ý.',
    checks: ['Diễn đạt lại đề bằng từ của mình (không chép nguyên câu đề)', 'Nêu rõ quan điểm / câu trả lời cho ĐÚNG câu hỏi của đề', 'Định hướng được 2 ý sẽ triển khai', 'Từ vựng đúng chủ đề, collocation tự nhiên', 'Ngữ pháp: tối đa 1 lỗi']},
  w1ov: {n: 'Viết mở bài + overview (Task 1)', min: () => 50,
    ask: 'Ra 1 đề Academic Task 1 có biểu đồ trong "chart" ({"kind":"bar|line|pie|table","title","unit","labels":[3–6 nhãn],"series":[1–3 chuỗi {"name","values"}]}) và lời đề trong "prompt". Người học CHỈ viết câu mở (diễn đạt lại đề) + overview.',
    checks: ['Câu mở diễn đạt lại đề, không chép nguyên văn', 'Overview nêu được 2 đặc điểm/xu hướng nổi bật nhất', 'Overview không sa vào liệt kê số liệu chi tiết', 'Có so sánh hoặc xu hướng diễn đạt chính xác theo số liệu', 'Ngữ pháp: tối đa 2 lỗi']},
};
const SCHECKS = ['Trả lời đúng trọng tâm cả 2 câu hỏi', 'Mở rộng đủ: mỗi câu ≥ 3 câu nói (Part 3: có lý do + ví dụ)', 'Từ vựng đúng chủ đề, không lặp lại từ của câu hỏi', 'Ngữ pháp: tối đa 3 lỗi', 'Mạch lạc, có từ nối tự nhiên'];
function cxState() { return (UI.state.cx ||= {view: null}); }

const Circuit = {
  minutes(sks) { return sks.reduce((a, s) => a + (CMIN[s] || 4), 0); },
  wkind() {
    const n = Sessions.list.filter(s => s.kind === 'circuit' && s.per?.W).length;
    return ['body', 'intro', 'body', 'w1ov'][n % 4];
  },
  sq(ph) { return ph >= 3 ? ['Part 2 (thẻ ngắn, nói 1 phút)', 'Part 3'] : ph === 2 ? ['Part 1', 'Part 3'] : ['Part 1', 'Part 1']; },
  prompt(X) {
    const ph = X.ph, gt = Store.settings.ieltsType === 'general', W = WKIND[X.wkind], parts = [];
    if (X.sks.includes('L')) parts.push(`"L": 1 đoạn nghe NGẮN: {"context":"You will hear ...","speakers":{"A":"female","B":"male"},"script":[{"sp":"A","t":"..."}] (150–220 từ, lời nói tự nhiên, có 1 chỗ bẫy nhắc phương án sai rồi đổi ý),"questions": đúng 5 câu theo thứ tự trong script, trộn "gap" (NO MORE THAN TWO WORDS AND/OR A NUMBER, đáp án nằm nguyên văn trong script, "a" là mảng cách viết chấp nhận) và "mcq" (3 phương án, "a" là chữ cái), mỗi câu có "why" tiếng Việt}`);
    if (X.sks.includes('R')) parts.push(`"R": 1 bài đọc NGẮN ${gt ? 'kiểu General Training' : 'kiểu Academic (khoa học phổ thông)'}: {"title":"...","paras":[{"k":"A","t":"..."}] (3 đoạn, tổng 250–320 từ),"questions": đúng 5 câu paraphrase, trộn "tfng" (TRUE/FALSE/NOT GIVEN, ít nhất 1 NOT GIVEN), "mcq" (4 phương án) và "gap" (NO MORE THAN TWO WORDS lấy nguyên văn trong bài), mỗi câu có "why" tiếng Việt}`);
    if (X.sks.includes('W')) parts.push(`"W": bước viết nhỏ "${W.n}": ${W.ask} Trả {"prompt":"..."${X.wkind === 'body' ? ',"point":"..."' : ''}${X.wkind === 'w1ov' ? ',"chart":{...}' : ''},"tips":["2 mẹo ngắn tiếng Việt cho đúng bước này"]}`);
    if (X.sks.includes('S')) parts.push(`"S": 2 câu hỏi Speaking: {"qs":[${this.sq(ph).map(p => `{"part":"${p}","q":"..."${p.startsWith('Part 2') ? ',"bullets":["...","...","..."]' : ''}}`).join(',')}]}`);
    const guided = X.focus?.length ? `\nĐây là bài LÀM LẠI: lần trước người học chưa đạt ở: ${X.focus.join('; ')}. Thiết kế câu hỏi để luyện đúng các điểm yếu này.` : '';
    return `Bạn là chuyên gia ra đề IELTS. Soạn CHUỖI BƯỚC NHỎ IELTS (mỗi bước 3–7 phút) cho người học. Độ khó: ${Gen.diff('ielts', ph)}. Chủ đề chung: ${X.topic}. Nội dung tiếng Anh; "why" và "tips" bằng tiếng Việt.${guided}
Gồm các phần:
${parts.join('\n')}
"vocab": 5 từ/cụm đáng học trong chuỗi [{"x":"...","v":"nghĩa tiếng Việt"}].
Chỉ trả JSON: {${X.sks.map(s => `"${s}":{...}`).join(',')},"vocab":[...]}`;
  },
  shape(j, X) {
    if (!j || typeof j !== 'object') return null;
    const d = {vocab: arr(j.vocab).filter(v => v && str(v.x)).map(v => ({x: str(v.x), v: str(v.v)})).slice(0, 8)};
    const qs = list => arr(list).map(q => Gen.qn(q)).filter(Boolean).slice(0, 6);
    for (const sk of X.sks) {
      const o = j[sk] || {};
      if (sk === 'L') {
        const script = arr(o.script).map(x => ({sp: str(x?.sp) || 'A', t: str(x?.t)})).filter(x => x.t), q = qs(o.questions);
        if (script.length < 2 || q.length < 3) return null;
        d.L = {context: str(o.context), speakers: o.speakers || {}, script, qs: q};
      } else if (sk === 'R') {
        const paras = arr(o.paras).map((p, i) => ({k: str(p?.k) || LET[i], t: str(p?.t)})).filter(p => p.t), q = qs(o.questions);
        if (paras.length < 2 || q.length < 3) return null;
        d.R = {title: str(o.title), paras, qs: q};
      } else if (sk === 'W') {
        if (!str(o.prompt)) return null;
        d.W = {prompt: str(o.prompt), point: str(o.point), tips: arr(o.tips).map(str).filter(Boolean).slice(0, 3)};
        if (X.wkind === 'w1ov') {
          const c = o.chart || {}, labels = arr(c.labels).map(str).slice(0, 8);
          const series = arr(c.series).map(s => ({name: str(s?.name), values: arr(s?.values).map(Number)})).filter(s => s.values.length === labels.length && s.values.every(Number.isFinite)).slice(0, 4);
          if (!labels.length || !series.length) return null;
          d.W.chart = {kind: ['bar', 'line', 'pie', 'table'].includes(c.kind) ? c.kind : 'bar', title: str(c.title), unit: str(c.unit), labels, series};
        }
      } else if (sk === 'S') {
        const q = arr(o.qs).map(x => typeof x === 'string' ? {part: 'Part 1', q: x} : {part: str(x?.part) || 'Part 1', q: str(x?.q), bullets: arr(x?.bullets).map(str).filter(Boolean)}).filter(x => x.q).slice(0, 2);
        if (!q.length) return null;
        d.S = {qs: q};
      }
    }
    return d;
  },
  start(sks, {extra = false, redo = false, focus = []} = {}) {
    const ph = Exam.phase('ielts');
    UI.state.cx = {view: 'gen', sks, si: 0, extra, redo, focus, ph, topic: Exam.pickTopic('ielts'), wkind: this.wkind(), data: null, ans: {}, res: {}, plays: {}, err: null, t0: Date.now()};
    exState('ielts').view = 'home';
    if (UI.route !== 'ielts') location.hash = '#ielts';
    this.gen();
  },
  gen() {
    const X = cxState(); X.view = 'gen'; X.err = null;
    X.ctl = new AbortController();
    UI.render(true);
    AI.json(this.prompt(X), {modelTier: 'default', cache: false, signal: X.ctl.signal, onText: ({text}) => { const el = $('#cxProg'); if (el) el.textContent = `Đã nhận ${text.length.toLocaleString('vi-VN')} ký tự…`; }})
      .then(j => { const d = this.shape(j, X); if (!d) throw {code: 'bad_shape'}; Object.assign(X, {data: d, view: 'run', si: 0, t0: Date.now()}); })
      .catch(e => { if (e?.code === 'cancelled') { UI.state.cx = {view: null}; return; } X.err = e?.code === 'bad_shape' ? 'Câu hỏi AI tạo ra bị thiếu phần — bấm "Tạo lại".' : AI.msg(e); })
      .finally(() => { delete X.ctl; if (UI.route === 'ielts') UI.render(true); });
  },
  cur() { const X = cxState(); return X.sks[X.si]; },
  /* ---- chấm ---- */
  markQs(sk) {
    const X = cxState(), q = X.data[sk].qs, marks = q.map((x, j) => {
      const a = X.ans[sk + j] || '';
      return {right: x.type === 'gap' ? !!gapNorm(a) && x.a.some(y => gapNorm(y) === gapNorm(a)) : a === x.a};
    });
    const ok = marks.filter(m => m.right).length, n = marks.length;
    const wrongBy = {}; q.forEach((x, j) => { if (!marks[j].right) wrongBy[x.type] = (wrongBy[x.type] || 0) + 1; });
    return {ok, n, pass: ok >= Math.ceil(n * CPASS), marks, focus: Object.keys(wrongBy).map(t => Ready.QT[t]?.[0] || t)};
  },
  checksOf(sk) { return sk === 'W' ? WKIND[cxState().wkind].checks : SCHECKS; },
  judgePrompt(sk) {
    const X = cxState(), d = X.data, checks = this.checksOf(sk);
    const list = checks.map((c, i) => `${i + 1}. ${c}`).join('\n');
    if (sk === 'W') {
      const W = WKIND[X.wkind], text = X.ans.W || '', ch = d.W.chart;
      return `Bạn là giám khảo IELTS Writing, chấm BƯỚC LUYỆN NHỎ "${W.n}" theo bảng tiêu chí bên dưới. Chấm nghiêm, khách quan, không nương tay.
Đề: """${d.W.prompt}"""${d.W.point ? `\nÝ được giao: ${d.W.point}` : ''}${ch ? `\nSố liệu (${ch.kind}, ${ch.unit}): nhãn ${JSON.stringify(ch.labels)}; ${ch.series.map(s => `${s.name}: ${JSON.stringify(s.values)}`).join('; ')}` : ''}
Bài làm (${wordsEN(text)} từ):
"""${text.slice(0, 3000)}"""
Bảng tiêu chí (trả đúng 5 mục theo thứ tự, ok = true chỉ khi thật sự đạt):
${list}
Chỉ trả JSON: {"checks":[{"ok":true,"why":"≤ 15 từ tiếng Việt"}],"band":6,"errors":[{"wrong":"trích nguyên văn chỗ sai","right":"cách sửa","why":"≤ 12 từ tiếng Việt"}],"tip":"1 việc cụ thể nhất để làm tốt hơn lần sau, tiếng Việt","model":"đoạn mẫu band ${(Math.max(Exam.target('ielts') || 6.5, 6.5) + 0.5).toFixed(1)} cho đúng bước này"}`;
    }
    const qa = d.S.qs.map((q, i) => `${q.part} · ${q.q}${q.bullets?.length ? ' (' + q.bullets.join('; ') + ')' : ''}\nTrả lời: ${X.ans['S' + i] || '(bỏ trống)'}`).join('\n\n');
    return `Bạn là giám khảo IELTS Speaking, chấm BƯỚC LUYỆN NHỎ (2 câu hỏi) theo bảng tiêu chí bên dưới, trên bản chép lời (do nhận dạng giọng nói tạo ra — không trừ điểm chính tả/dấu câu, không chấm phát âm). Chấm nghiêm.
${qa}
Bảng tiêu chí (trả đúng 5 mục theo thứ tự):
${list}
Chỉ trả JSON: {"checks":[{"ok":true,"why":"≤ 15 từ tiếng Việt"}],"band":6,"errors":[{"wrong":"...","right":"...","why":"..."}],"tip":"1 việc cụ thể, tiếng Việt","model":"câu trả lời mẫu tự nhiên cho câu khó hơn, 60–100 từ"}`;
  },
  parseJudge(sk, r) {
    const X = cxState(), names = this.checksOf(sk);
    const raw = arr(r?.checks);
    if (raw.length < 3) return null;
    const checks = names.map((t, i) => { const c = raw[i]; const ok = typeof c === 'boolean' ? c : c?.ok === true || c?.ok === 'true'; return {t, ok: !!ok, why: str(c?.why)}; });
    const notes = [];
    if (sk === 'W') { const W = WKIND[X.wkind], wc = wordsEN(X.ans.W); if (wc < W.min(X.ph)) { checks[1].ok = false; notes.push(`Chỉ ${wc} từ — bước này cần ≥ ${W.min(X.ph)} từ.`); } }
    else X.data.S.qs.forEach((q, i) => { if (wordsEN(X.ans['S' + i]) < 15) { checks[1].ok = false; if (!notes.length) notes.push('Có câu trả lời dưới 15 từ — quá ngắn để tính là mở rộng.'); } });
    const ok = checks.filter(c => c.ok).length, n = checks.length;
    const band = Number(r?.band);
    return {ok, n, pass: ok >= Math.ceil(n * CPASS), checks, notes, band: Number.isFinite(band) ? clamp(Math.round(band * 2) / 2, 0, 9) : null, tip: str(r?.tip), model: str(r?.model),
      errors: arr(r?.errors).filter(e => e && str(e.right)).map(e => ({wrong: str(e.wrong), right: str(e.right), why: str(e.why)})).slice(0, 6),
      focus: checks.filter(c => !c.ok).map(c => c.t)};
  },
  async check() {
    const X = cxState(), sk = this.cur();
    this.collect(); Voice.stop(); await Mic.stop();
    if (sk === 'L' || sk === 'R') { X.res[sk] = this.markQs(sk); UI.render(true); return; }
    const text = sk === 'W' ? X.ans.W || '' : X.data.S.qs.map((q, i) => X.ans['S' + i] || '').join(' ');
    if (wordsEN(text) < 10 && !(await UI.confirm('Bài quá ngắn — nộp bây giờ gần như chắc chắn chưa đạt. Vẫn nộp?', 'Vẫn nộp'))) return;
    X.err = null; X.view = 'grading'; UI.render(true);
    try {
      const g = this.parseJudge(sk, await AI.json(this.judgePrompt(sk), {modelTier: 'complex', cache: false}));
      if (!g) throw {code: 'invalid_json'};
      X.res[sk] = g;
    } catch (e) { X.err = 'Chưa chấm được: ' + AI.msg(e) + ' Bài làm vẫn còn nguyên — bấm chấm lại.'; }
    X.view = 'run';
    if (UI.route === 'ielts') UI.render(true);
  },
  next() {
    const X = cxState();
    if (!X.res[this.cur()]) return;
    Voice.stop(); Mic.stop();
    if (X.si < X.sks.length - 1) { X.si++; UI.render(true); return; }
    this.finish();
  },
  async finish() {
    const X = cxState(), k = 'ielts', ex = Exam.ex(k);
    const failed = X.sks.filter(sk => !X.res[sk].pass), pass = !failed.length;
    const per = Object.fromEntries(X.sks.map(sk => { const r = X.res[sk]; return [sk, {ok: r.ok, n: r.n, pass: r.pass, ...(r.band != null ? {band: r.band} : {})}]; }));
    const focus = failed.flatMap(sk => (X.res[sk].focus || []).slice(0, 2).map(f => `${CSK[sk]}: ${f}`)).slice(0, 4);
    X.view = 'done'; X.pass = pass; X.failed = failed;
    if (!X.extra) {
      const tries = X.redo ? (Number(ex.credo?.tries) || 1) + 1 : 1;
      const credo = pass ? null : {sks: failed, d: today(), tries, focus};
      if (pass && !ex.credo) { /* nothing pending */ } else {
        Store.exam = {...Store.exam, [k]: {...ex, credo}};
        try { await Store.saveExam({[k]: {credo}}); } catch (e) {}
      }
      X.tries = tries;
    }
    Store.saveSession({kind: 'circuit', ex: k, d: today(), ts: Date.now(), dur: Math.round((Date.now() - X.t0) / 1000), ph: X.ph, sks: X.sks, per, pass, extra: X.extra, redo: X.redo, topic: X.topic, wk: X.sks.includes('W') ? X.wkind : ''});
    X.autoN = this.autoCards();
    UI.render(true); Cal.sync();
  },
  /* lỗi sai, câu nghe-điền sai, từ mới → thẻ L1 (ôn sau 3 ngày) + Google Calendar */
  autoCards() {
    const X = cxState(), out = [], src = 'IELTS · Chuỗi bước nhỏ';
    if (!Store.canWrite) return 0;
    for (const sk of ['W', 'S']) for (const e of (X.res[sk]?.errors || []).slice(0, 2)) out.push({x: e.right, v: `❌ ${e.wrong} → ✅ ${e.right}${e.why ? ' · ' + e.why : ''}`, c: cardCode(sk, 'err')});
    if (X.res.L) X.data.L.qs.forEach((q, j) => { if (!X.res.L.marks[j].right && q.type === 'gap' && out.length < 6) out.push({x: q.a[0], v: `Nghe – điền: ${q.q.replace(/_{2,}/g, '___')}`, c: cardCode('L', 'err')}); });
    for (const v of X.data.vocab.slice(0, 3)) out.push({x: v.x, v: v.v || '—', c: cardCode(X.sks[0], 'vocab')});
    let n = 0;
    for (const cd of out) {
      if (!cd.x || dupOf(cd.x)) continue;
      if (Store.add([newCard({x: cd.x, v: cd.v, c: cd.c, s: src, cf: 'IELTS', tk: 'C'})])) n++;
    }
    return n;
  },
  collect() {
    const X = cxState();
    for (const el of $$('#main [data-cx]')) { if (el.type === 'radio') { if (el.checked) X.ans[el.dataset.cx] = el.value; } else X.ans[el.dataset.cx] = el.value; }
  },
  /* ---- giao diện ---- */
  stepsBar() {
    const X = cxState();
    return `<div class="lsteps">${X.sks.map((sk, i) => { const r = X.res[sk]; return `<span class="${i === X.si && X.view !== 'done' ? 'on' : r ? (r.pass ? 'done' : 'bad') : ''}">${i + 1}. ${CSK[sk]}${r ? (r.pass ? ' ✓' : ' ✗') : ''}</span>`; }).join('')}</div>`;
  },
  head() {
    const X = cxState();
    return `<div class="row" style="margin-bottom:6px"><h1 style="flex:1;margin:0">${X.redo ? 'Làm lại chuỗi' : X.sks.length > 1 ? 'Chuỗi 4 kỹ năng' : 'Bước nhỏ · ' + CSK[X.sks[0]]}</h1>${X.extra ? '<span class="chip">Học thêm</span>' : ''}${X.view !== 'done' ? '<button class="btn ghost sm" data-act="cxQuit">Dừng</button>' : ''}</div>
<p class="mute" style="margin:0 0 6px">Giai đoạn ${X.ph} · chủ đề ${esc(X.topic)} · mỗi bước cần ≥ ${Math.round(CPASS * 100)}%${X.redo && X.focus?.length ? ' · tập trung: ' + esc(X.focus.join(' · ')) : ''}</p>${this.stepsBar()}`;
  },
  qHtml(sk, done) {
    const X = cxState(), r = done ? X.res[sk] : null;
    return X.data[sk].qs.map((q, j) => {
      const key = sk + j, a = X.ans[key] || '', m = r?.marks[j];
      let body;
      if (q.type === 'gap') body = `<input data-cx="${key}" value="${esc(a)}" ${done ? 'readonly' : ''} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Đáp án">`;
      else {
        const opts = q.type === 'tfng' ? (q.yn ? ['YES', 'NO', 'NOT GIVEN'] : ['TRUE', 'FALSE', 'NOT GIVEN']).map(o => [o, o]) : q.opts.map((o, x) => [LET[x], o]);
        body = `<div class="opts">${opts.map(([v, t]) => `<label><input type="radio" name="cx${key}" value="${v}" data-cx="${key}" ${a === v ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${q.type === 'mcq' ? '<b>' + v + '.</b> ' : ''}${esc(t)}</span></label>`).join('')}</div>`;
      }
      return `<div class="q ${m ? (m.right ? 'right' : 'wrong') : ''}"><div><b>${j + 1}.</b> ${esc(q.q)}</div>${body}${m ? `<p class="${m.right ? 'ok' : 'bad'}" style="margin:6px 0 0">${m.right ? '✓ Đúng' : `✗ Đáp án: <b>${esc(q.type === 'gap' ? q.a.join(' / ') : q.a)}</b>`}${q.why ? ` — ${esc(q.why)}` : ''}</p>` : ''}</div>`;
    }).join('');
  },
  judgeHtml(sk) {
    const r = cxState().res[sk];
    return `<div class="card sec"><h3>${r.pass ? '<span class="ok">✓ Đạt</span>' : '<span class="bad">✗ Chưa đạt</span>'} · ${r.ok}/${r.n} tiêu chí${r.band != null ? ` · ước lượng band ${r.band.toFixed(1)} (chỉ để tham khảo)` : ''}</h3>
${r.checks.map(c => `<p>${c.ok ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>'} <b>${esc(c.t)}</b>${c.why ? `<br><small class="mute">${esc(c.why)}</small>` : ''}</p>`).join('')}${r.notes.map(n => `<p class="bad">${esc(n)}</p>`).join('')}
${r.tip ? `<p><b>Làm tốt hơn:</b> ${esc(r.tip)}</p>` : ''}${r.errors.length ? `<h4>Lỗi cần sửa</h4>${r.errors.map(e => `<p><span class="bad">✗ ${esc(e.wrong)}</span> → <b class="ok">${esc(e.right)}</b>${e.why ? `<br><small>${esc(e.why)}</small>` : ''}</p>`).join('')}` : ''}
${r.model ? `<details><summary>Bài mẫu tham khảo</summary><p style="white-space:pre-wrap">${esc(r.model)}</p><div class="row">${playBtn(r.model.slice(0, 1500), 'en', 'Nghe bài mẫu')}</div></details>` : ''}</div>`;
  },
  stepHtml() {
    const X = cxState(), sk = this.cur(), d = X.data[sk], r = X.res[sk], last = X.si === X.sks.length - 1;
    const nextBtn = r ? `<div class="row end" style="margin-top:12px"><button class="btn" data-act="cxNext">${last ? 'Xem kết quả chuỗi' : `Bước tiếp: ${CSK[X.sks[X.si + 1]]} ›`}</button></div>` : '';
    const err = X.err ? `<p class="bad">${esc(X.err)}</p>` : '';
    if (sk === 'L') {
      const mp = X.ph <= 1 ? 2 : 1, used = X.plays.L || 0;
      return `<div class="card"><p class="mute">Nghe ${mp === 2 ? '(tối đa 2 lần)' : '(1 lần như thi thật)'} rồi trả lời 5 câu. Đọc trước câu hỏi.</p>${d.context ? `<p class="note">${esc(d.context)}</p>` : ''}
<div class="row"><button class="btn" data-act="cxPlay" ${used >= mp && !r ? 'disabled' : ''}>${ICON.play}${used ? 'Nghe lại' : 'Nghe'}${r ? '' : ` (còn ${mp - used} lượt)`}</button><button class="btn ghost sm" data-act="stopVoice">Dừng</button></div>
${this.qHtml('L', !!r)}${r ? `<p><b>${r.ok}/${r.n} câu đúng</b> — ${r.pass ? '<span class="ok">đạt</span>' : '<span class="bad">chưa đạt (cần ' + Math.ceil(r.n * CPASS) + ')</span>'}</p><details><summary>Lời bài nghe</summary><div class="passage">${d.script.map(l => `<p><b>${esc(l.sp)}:</b> ${esc(l.t)}</p>`).join('')}</div></details>${nextBtn}` : `<div class="row end"><button class="btn" data-act="cxCheck">Kiểm tra</button></div>`}</div>`;
    }
    if (sk === 'R') {
      return `<div class="split"><div class="passage">${d.title ? `<h3>${esc(d.title)}</h3>` : ''}${d.paras.map(p => `<p><b>${esc(p.k)}</b>  ${esc(p.t)}</p>`).join('')}</div><div>${this.qHtml('R', !!r)}
${r ? `<p><b>${r.ok}/${r.n} câu đúng</b> — ${r.pass ? '<span class="ok">đạt</span>' : '<span class="bad">chưa đạt (cần ' + Math.ceil(r.n * CPASS) + ')</span>'}</p>${nextBtn}` : `<div class="row end"><button class="btn" data-act="cxCheck">Kiểm tra</button></div>`}</div></div>`;
    }
    if (sk === 'W') {
      const W = WKIND[X.wkind], n = wordsEN(X.ans.W);
      return `<div class="card"><h3>${esc(W.n)}</h3>${d.chart ? `<h4>${esc(d.chart.title)}</h4>${Chart.svg(d.chart)}<details><summary>Số liệu dạng bảng</summary>${Chart.table(d.chart)}</details>` : ''}
<p style="font-size:17px;white-space:pre-wrap">${esc(d.prompt)}</p>${d.point ? `<p class="note">Ý cần phát triển: <b>${esc(d.point)}</b></p>` : ''}
<details ${X.redo ? 'open' : ''}><summary>Tiêu chí đạt (cần 4/5) và mẹo</summary>${W.checks.map((c, i) => `<p>${i + 1}. ${esc(c)}</p>`).join('')}${d.tips.map(t => `<p class="mute">• ${esc(t)}</p>`).join('')}</details>
<textarea data-cx="W" id="cxW" style="min-height:200px;margin-top:10px" placeholder="Write here…" spellcheck="false" ${r ? 'readonly' : ''}>${esc(X.ans.W || '')}</textarea>
<div class="row"><span class="${n >= W.min(X.ph) ? 'ok' : 'mute'}" id="cxWc">${n} / ≥ ${W.min(X.ph)} từ</span><span class="sp"></span>${r ? '' : `<button class="btn" data-act="cxCheck">Nộp & chấm</button>`}</div>${err}</div>${r ? this.judgeHtml('W') + nextBtn : ''}`;
    }
    return `<div class="card"><p class="mute">Bấm micro và NÓI (đừng đọc từ giấy); không có micro thì gõ đúng những gì bạn nói. Tiêu chí: ${SCHECKS.map(esc).join(' · ')}.</p>
${d.qs.map((q, i) => `<div class="q"><p class="mute">${esc(q.part)}</p><div class="cue" style="font-size:20px">${esc(q.q)}</div>${q.bullets?.length ? q.bullets.map(b => `<p>• ${esc(b)}</p>`).join('') : ''}<div class="row">${playBtn(q.q, 'en', 'Nghe câu hỏi')}</div>
<div class="ansbox" style="margin-top:8px">${r ? '' : micBtn('cxS' + i, 'en')}<textarea id="cxS${i}" data-cx="S${i}" placeholder="Câu trả lời của bạn…" autocomplete="off" ${r ? 'readonly' : ''}>${esc(X.ans['S' + i] || '')}</textarea></div></div>`).join('')}
<div class="row end">${r ? '' : `<button class="btn" data-act="cxCheck">Nộp & chấm</button>`}</div>${err}</div>${r ? this.judgeHtml('S') + nextBtn : ''}`;
  },
  doneHtml() {
    const X = cxState(), T = Math.round(CPASS * 100);
    const rows = X.sks.map(sk => { const r = X.res[sk], p = Math.round(r.ok / r.n * 100); return `<div class="hb"><span>${CSK[sk]}</span><span class="tr"><i style="width:${p}%;background:${r.pass ? 'var(--ok)' : 'var(--bad)'}"></i><b class="tgt" style="left:${T}%"></b></span><span>${r.ok}/${r.n}</span></div>`; }).join('');
    let next;
    if (X.pass) next = `<p class="ok">Đạt cả ${X.sks.length} bước.${X.extra ? '' : ' Phần bắt buộc của chuỗi đã xong.'} Có thể học tiếp hoặc ôn thẻ.</p>`;
    else if (X.extra) next = `<p class="bad">Chưa đạt ${X.failed.map(s => CSK[s]).join(', ')}. Đây là phần học thêm nên không tạo bài nợ — câu sai đã thành thẻ ôn.</p>`;
    else next = `<p class="bad"><b>Bắt buộc: làm lại phần ${X.failed.map(s => CSK[s]).join(', ')}</b> (câu hỏi mới, tập trung đúng chỗ sai) — ngay bây giờ hoặc lúc khác trong ngày, không giới hạn số lần. Đạt mới mở chuỗi mới.${X.tries >= 3 ? ' Đã trượt nhiều lần: đọc kỹ tiêu chí và bài mẫu, nghỉ 10–15 phút rồi làm lại thường hiệu quả hơn làm liên tục.' : ''}</p>`;
    const focus = X.failed.flatMap(sk => (X.res[sk].focus || []).map(f => `${CSK[sk]}: ${f}`));
    return `<div class="rv">${this.head()}
<div class="row"><span class="verdict ${X.pass ? 'pass' : 'fail'}">${X.pass ? 'ĐẠT' : 'CHƯA ĐẠT'}</span><span class="mute">mỗi bước cần ≥ ${T}%</span></div>
<div class="hbars" style="margin:12px 0">${rows}</div>
<div class="card sec"><h3>Phương hướng</h3>${next}${focus.length ? focus.map(f => `<p>• ${esc(f)}</p>`).join('') : ''}${X.autoN ? `<p class="mute">✓ ${X.autoN} thẻ (lỗi sai, từ mới) đã vào lịch ôn L1 ngày ${fmtD(addDays(today(), 3))} và Google Calendar.</p>` : ''}<p class="mute">Hôm nay đã học ${Exam.minsToday()}/${Exam.dayMin()} phút tối thiểu.</p></div>
<div class="row" style="margin-top:14px">${!X.pass && !X.extra ? '<button class="btn" data-act="cxStart" data-sk="redo">Làm lại ngay (câu hỏi mới)</button>' : '<button class="btn" data-act="go" data-to="hom-nay">Về Hôm nay · học tiếp</button>'}<button class="btn ghost" data-act="go" data-to="on-tap">Ôn thẻ</button></div></div>`;
  },
  html() {
    const X = cxState();
    if (X.view === 'gen') {
      if (X.err) return `<div class="rv">${this.head()}<p class="bad">${esc(X.err)}</p><div class="row"><button class="btn" data-act="cxRegen">Tạo lại</button><button class="btn ghost" data-act="cxQuit">Huỷ</button></div></div>`;
      return `<div class="rv">${this.head()}<p class="skel" id="cxProg">Claude đang soạn ${X.sks.length} bước nhỏ (thường 15–40 giây)…</p></div>`;
    }
    if (X.view === 'grading') return `<div class="rv">${this.head()}<p class="skel">Đang chấm theo bảng tiêu chí (thường 10–40 giây)…</p></div>`;
    if (X.view === 'done') return this.doneHtml();
    return `<div class="rv ${this.cur() === 'R' ? 'wide' : ''}">${this.head()}${this.stepHtml()}</div>`;
  },
  after() {
    const X = cxState(), main = $('#main');
    if (X.view !== 'run') return;
    main.oninput = e => {
      const el = e.target; if (!el.dataset?.cx) return;
      X.ans[el.dataset.cx] = el.value;
      if (el.id === 'cxW') { const c = $('#cxWc'), W = WKIND[X.wkind], n = wordsEN(el.value); if (c) { c.textContent = `${n} / ≥ ${W.min(X.ph)} từ`; c.className = n >= W.min(X.ph) ? 'ok' : 'mute'; } }
    };
    main.onchange = e => { const el = e.target; if (el.type === 'radio' && el.dataset.cx) X.ans[el.dataset.cx] = el.value; };
  },
};

ACT.cxStart = b => {
  const C = cxState(), k = 'ielts', ex = Exam.ex(k), want = b.dataset.sk || 'plan';
  if (['gen', 'run', 'grading'].includes(C.view)) { location.hash = '#ielts'; return toast('Đang có chuỗi dở — làm xong hoặc bấm "Dừng" trước.'); }
  if (['gen', 'run', 'grading'].includes(exState(k).view)) { location.hash = '#ielts'; return toast('Đang có bài dở — làm xong hoặc bấm "Bỏ bài" trước.'); }
  if (!AI.ok()) return toast('Cần quyền dùng Claude để soạn câu hỏi (mở app trên claude.ai và bấm cho phép).');
  if (!Exam.phase(k)) return toast('Làm xong 4 bài đầu vào trước để app biết độ khó phù hợp.');
  const order = Exam.rank(k).map(r => r.sk);
  if (want === 'plan' || want === 'redo') {
    if (ex.credo?.sks?.length) return Circuit.start(ex.credo.sks, {redo: true, focus: ex.credo.focus || []});
    return Circuit.start(order, {extra: Exam.circuitToday(k)});
  }
  if (ex.credo?.sks?.length) return toast('Đang có phần chuỗi bắt buộc làm lại — làm lại đạt trước đã.');
  Circuit.start(want === 'all' ? order : [want], {extra: true});
};
ACT.cxRegen = () => Circuit.gen();
ACT.cxCheck = () => Circuit.check();
ACT.cxNext = () => Circuit.next();
ACT.cxQuit = async () => {
  const X = cxState();
  if (X.view === 'gen' && !X.err) { X.ctl?.abort(); UI.state.cx = {view: null}; UI.render(true); return; }
  if (!(await UI.confirm('Dừng chuỗi này? Các bước chưa xong sẽ không được tính.', 'Dừng'))) return;
  Voice.stop(); Mic.stop();
  /* thời gian đã học vẫn được tính vào số phút trong ngày */
  if (X.t0 && X.view !== 'done') Store.saveSession({kind: 'time', d: today(), ts: Date.now(), dur: Math.round((Date.now() - X.t0) / 1000)});
  UI.state.cx = {view: null}; UI.render(true);
};
ACT.cxPlay = b => {
  const X = cxState(), d = X.data.L, mp = X.ph <= 1 ? 2 : 1;
  if (!X.res.L && (X.plays.L || 0) >= mp) return;
  if (!X.res.L) X.plays.L = (X.plays.L || 0) + 1;
  Circuit.collect();
  const sp = [...new Set(d.script.map(l => l.sp))];
  Voice.lines(d.script.map(l => ({text: l.t, voice: VOICES[sp.indexOf(l.sp) % VOICES.length]})), 'en');
  if (!X.res.L) { b.disabled = X.plays.L >= mp; b.innerHTML = `${ICON.play}Nghe lại (còn ${mp - X.plays.L} lượt)`; }
};
