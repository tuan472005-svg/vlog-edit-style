/* course.js — lộ trình theo unit (1 unit ≈ 1 tuần, 1 chủ đề), 5 bước:
   1 Học (khung trả lời + BỘ CÔNG CỤ: cụm từ, collocation, cấu trúc câu đúng công thức + bài mẫu)
   → 2 Luyện có hướng dẫn (dùng thử bộ công cụ, sửa câu, nói có gợi ý) → 3 Luyện tự do (nói 4/3/2, viết 1 đoạn, nghe/đọc ngắn)
   → 4 Kiểm tra (Ngữ pháp + Nói + Viết). Mỗi phần Nói/Viết đạt khi: đúng FORMAT (≥ 4/5 tiêu chí) + VẬN DỤNG đúng ≥ 3 mục
     của bộ công cụ (≥ 1 cấu trúc) + không lặp lỗi đang sửa ≥ 2 lần. Cách diễn đạt hay ngoài bộ công cụ → điểm cộng
     (không bù được phần thiếu). Trượt thì học bù đúng phần thiếu rồi kiểm tra lại, không giới hạn số lần.
   → 5 Đánh giá. Lỗi lặp (Sổ lỗi, errbook.js) bắt buộc luyện sửa trước bài mới.
   Mỗi 2 unit có 1 bài đo định kỳ (đề như thi thật) để đo band và tính cổng giai đoạn — không tạo bài nợ. */
'use strict';
const CSTEPS = [
  {n: 'Học', d: 'khung trả lời, bộ công cụ (cụm từ, collocation, cấu trúc câu đúng công thức), bài mẫu', min: 20},
  {n: 'Luyện có hướng dẫn', d: 'dùng thử bộ công cụ, sửa câu, nói có gợi ý, phản hồi ngay', min: 20},
  {n: 'Luyện tự do', d: 'nói 4/3/2, viết 1 đoạn, nghe/đọc ngắn', min: 20},
  {n: 'Kiểm tra', d: 'Ngữ pháp + Nói + Viết: đúng format, vận dụng đúng bộ công cụ, không lặp lỗi đang sửa', min: 22},
  {n: 'Đánh giá', d: 'so với unit trước, chọn chủ đề tiếp', min: 5},
];
const CPARTS = [['khung', 'phrases', 'colloc', 'gram', 'write', 'check'], ['label', 'gfix', 'tkuse', 'guided', 'qset'], ['f432', 'wpara', 'qset'], ['tgram', 'tspeak', 'twrite'], ['review']];
const PART_N = {khung: 'Khung trả lời', phrases: 'Cụm từ', colloc: 'Collocation', gram: 'Ngữ pháp & cấu trúc', write: 'Viết', check: 'Kiểm tra hiểu', label: 'Gắn nhãn câu', gfix: 'Sửa câu', tkuse: 'Dùng bộ công cụ', guided: 'Nói có gợi ý', qset: 'Nghe/Đọc', f432: 'Nói 4/3/2', wpara: 'Viết 1 đoạn', tgram: 'Ngữ pháp', tspeak: 'Nói', twrite: 'Viết', review: 'Đánh giá', rem: 'Học bù', edrill: 'Sửa lỗi lặp'};
const TK_NEED = 3, TK_SNEED = 1, BONUS_MAX = 5;
const TKT = {p: 'cụm từ', c: 'collocation', s: 'cấu trúc'};
const CHART_J = ',"chart":{"kind":"bar|line|pie|table","title":"...","unit":"...","labels":["3–6 nhãn"],"series":[{"name":"...","values":[số, đúng bằng số nhãn]}]}';
const F432 = [120, 90, 60];
const COPASS = 0.8;
const FILL_RE = /\b(um+|uh+|erm|er|ah+|hmm+|you know|i mean)\b/gi;
function coState() { return (UI.state.co ||= {view: null}); }
const coBusy = () => ['gen', 'run', 'grading'].includes(coState().view);
const qOf = x => typeof x === 'string' ? {q: str(x), bullets: [], end: '', hint: ''} : {q: str(x?.q), bullets: arr(x?.bullets).map(str).filter(Boolean).slice(0, 5), end: str(x?.end), hint: str(x?.hint)};
const gramOf = g => ({wrong: str(g?.wrong), right: str(g?.right), alt: arr(g?.alt).map(str).filter(Boolean).slice(0, 3), why: str(g?.why)});
const errOf = e => ({wrong: str(e?.wrong).slice(0, 160), right: str(e?.right).slice(0, 160), why: str(e?.why).slice(0, 120), k: ERRK[str(e?.k)] ? str(e.k) : 'other'});
const toks = s => Grade.en(s).flat();
/* ---- bộ công cụ của unit: cụm từ (p), collocation (c), cấu trúc câu (s) ---- */
const TKPH = new Set(['sb', 'sth', 'someone', 'something', 'somebody', 'v', 'ving', 'n', 'adj', 'adv', 'noun', 'verb', 'clause', 'o', 's', 'x', 'be']);
function tkList(P) {
  if (!P) return [];
  return [...arr(P.phrases).map((p, i) => ({id: 'p' + i, t: 'p', x: p.x, f: p.f, sk: p.sk, ex: p.ex})),
    ...arr(P.colloc).map((c, i) => ({id: 'c' + i, t: 'c', x: c.x, f: '', ex: c.ex})),
    ...arr(P.structs).map((s, i) => ({id: 's' + i, t: 's', x: s.n, f: s.f, kw: s.kw, ex: s.ex}))];
}
function normTxt(s) { return ' ' + String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' '; }
/* trích dẫn AI đưa ra có thật trong bài không (chống "bịa" chỗ dùng) */
function inText(q, text) {
  const T = normTxt(text), parts = String(q || '').split(/…|\.\.\./).map(x => normTxt(x).trim()).filter(x => x.split(' ').length >= 2);
  return parts.length > 0 && parts.every(x => T.includes(' ' + x + ' '));
}
/* kiểm tra tại máy (cho phần học bù): câu có chứa mục của bộ công cụ không */
function tkHit(it, text) {
  const T = normTxt(text);
  if (it.t === 's') { const kw = arr(it.kw).map(k => normTxt(k).trim()).filter(Boolean); return kw.length > 0 && kw.every(k => T.includes(' ' + k + ' ')); }
  const words = normTxt(it.x).trim().split(' ').filter(w => w && !TKPH.has(w)), have = T.trim().split(' ');
  if (!words.length) return false;
  const hit = words.filter(w => have.some(h => h === w || (w.length > 3 && h.startsWith(w.slice(0, Math.max(3, w.length - 2)))))).length;
  return hit >= (words.length >= 3 ? words.length - 1 : words.length);
}
function kwOf(s) {
  const kw = arr(s?.kw).map(k => normTxt(k).trim()).filter(Boolean).slice(0, 3);
  if (kw.length) return kw;
  return normTxt(String(s?.f || '').replace(/\+/g, ' ')).trim().split(' ').filter(w => w.length > 1 && !TKPH.has(w)).slice(0, 2);
}
function chartOf(c) {
  if (!c || typeof c !== 'object') return null;
  const labels = arr(c.labels).map(str).slice(0, 8);
  const series = arr(c.series).map(s => ({name: str(s?.name), values: arr(s?.values).map(Number)})).filter(s => s.values.length === labels.length && s.values.every(Number.isFinite)).slice(0, 4);
  if (!labels.length || !series.length) return null;
  return {kind: ['bar', 'line', 'pie', 'table'].includes(c.kind) ? c.kind : 'bar', title: str(c.title), unit: str(c.unit), labels, series};
}
/* sửa câu: đúng khi khớp câu đúng, hoặc gần khớp VÀ có đủ các từ mà bản sửa đưa vào (chép lại câu sai thì luôn sai) */
function fixOk(it, ans) {
  const a = toks(ans), w = toks(it.wrong);
  if (!a.length || a.join(' ') === w.join(' ')) return false;
  return [it.right, ...(it.alt || [])].some(r => {
    const rt = toks(r); if (!rt.length) return false;
    if (a.join(' ') === rt.join(' ')) return true;
    const need = rt.filter(t => !w.includes(t)), drop = w.filter(t => !rt.includes(t));
    const sim = Grade.lcs(rt, a, (x, y) => x === y).len / rt.length;
    return need.length ? sim >= 0.85 && need.every(t => a.includes(t)) : sim >= 0.97 && drop.every(t => !a.includes(t));
  });
}
/* kiểm tra nhanh tại máy cho phần học bù (không gọi AI) */
function chkOk(chk, text) {
  const n = wordsEN(text), low = String(text || '').toLowerCase();
  if (chk.kind === 'short') return n >= 3 && n <= 15;
  if (chk.kind === 'len') return n >= chk.min;
  if (chk.kind === 're') return n >= (chk.min || 0) && new RegExp(chk.re, 'i').test(low);
  return false;
}
function fstat(text, secs) {
  const w = wordsEN(text), low = String(text || '').toLowerCase();
  const fill = (low.match(FILL_RE) || []).length + (low.match(/\b(\w+)\s+\1\b/g) || []).length;
  return {w, s: Math.round(secs), wpm: secs > 5 ? Math.round(w / secs * 60) : 0, fill};
}
const mmss = s => `${Math.floor(Math.max(0, s) / 60)}:${pad(Math.max(0, Math.round(s)) % 60)}`;

const Course = {
  pack: null, packTried: false, packLoading: false, ensuring: false,
  c() { return Exam.ex('ielts').course || null; },
  topic(id) { return CTOPICS.find(t => t.id === id) || CTOPICS[0]; },
  R(C = this.c()) { return RUNGS[C?.rung || 1]; },
  G(C = this.c()) { return GRAM[(Number(C?.g) || 0) % GRAM.length]; },
  W(C = this.c()) { return WSK[(Number(C?.w) || 0) % WSK.length]; },
  /* mọi object con có bộ khoá cố định → ghi đè cả course là thay thế đúng (lưu trữ gộp sâu theo khoá) */
  fresh(u, topic, rung, rp, hist, cp = null, cpl = null) {
    return {v: 1, u, topic, rung, rp, g: (u - 1) % GRAM.length, w: (u - 1) % WSK.length, step: 0, done: [null, null, null, null, null],
      test: {tries: 0, pass: false, rem: null, crit: null, wcrit: null, miss: [], gq: null, tool: null, bonus: 0, ek: []}, cp, cpl, hist, f: null, errs: [], tk: null, started: today()};
  },
  /* lần đầu mở bản này: tạo Unit 1, bỏ bài nợ kiểu cũ (bài đo band trượt / phần chuỗi) */
  async ensure() {
    const ex = Exam.ex('ielts');
    if (this.ensuring || ex.course || !Store.canWrite || Store.examExists == null || !Exam.phase('ielts')) return;
    this.ensuring = true;
    try {
      /* chỉ tạo khi bản trên máy chủ thật sự chưa có unit — bản đọc từ bộ nhớ đệm có thể cũ, không được ghi đè tiến độ thật */
      const snap = await Cap.db.doc(Store.path('exam')).get(), srv = snap.exists ? (thaw(snap.data())?.ielts || {}) : null;
      if (srv?.course) { Store.exam = {...Store.exam, ielts: {...Exam.ex('ielts'), ...srv}}; return; }
      if (!srv || !Number(srv.phase)) return;
      const sp = Number(srv.place?.S ?? 4);
      await this.save(this.fresh(1, 'home', sp >= 6 ? 3 : sp >= 5 ? 2 : 1, 0, []), {redo: null, credo: null});
    } catch (e) { console.warn('course', e); }
    finally { this.ensuring = false; UI.render(false); }
  },
  async save(C, extra = {}) {
    const ex = Exam.ex('ielts');
    Store.exam = {...Store.exam, ielts: {...ex, ...extra, course: C}};
    await Store.saveExam({ielts: {...extra, course: C}});
  },
  async loadPack() {
    if (this.packLoading || !Store.canWrite) return;
    this.packLoading = true;
    try { const s = await Cap.db.doc(Store.path('unit')).get(); this.pack = s.exists ? thaw(s.data()) : null; } catch (e) { console.warn('unit', e); }
    this.packLoading = false; this.packTried = true;
    App.emit('meta', 'unit');
  },
  packOk(C = this.c()) { const P = this.pack; return !!(P && C && P.pv === 2 && P.u === C.u && P.topic === C.topic && P.rung === C.rung); },
  async savePack(p) {
    this.pack = p;
    try { await Cap.db.doc(Store.path('unit')).set(p); } catch (e) { toast('Chưa lưu được bài học: ' + (e?.code || e)); }
  },
  nextTopic(C) {
    const used = new Set([...C.hist.map(h => h.topic), C.topic]);
    const i = CTOPICS.findIndex(t => t.id === C.topic);
    for (let k = 1; k <= CTOPICS.length; k++) { const t = CTOPICS[(i + k) % CTOPICS.length]; if (!used.has(t.id)) return t.id; }
    return CTOPICS[(i + 1) % CTOPICS.length].id;
  },
  cpPlan(C) {
    const tasks = Exam.allTasks('ielts'), ph = Exam.phase('ielts');
    const s = C.rung === 1 ? 'S1' : C.rung === 2 ? 'S' : Exam.altTask('S', tasks);
    const x = ['L', 'R', 'W'].map(sk => { const h = Exam.hist('ielts', sk).filter(e => e.p === ph); return {sk, n: h.length, d: h.length ? h[h.length - 1].d : ''}; })
      .sort((a, b) => a.n - b.n || (a.d < b.d ? -1 : a.d > b.d ? 1 : 0))[0].sk;
    return {parts: [s, x === 'W' ? Exam.altTask('W', tasks) : x], got: [null, null]};
  },
  cpHit(task) {
    const C = this.c(); if (!C?.cp) return -1;
    const sk = Exam.skillOf('ielts', task);
    return C.cp.parts.findIndex((p, i) => C.cp.got[i] == null && Exam.skillOf('ielts', p) === sk);
  },
  /* gọi từ Exam.record: bài đo band của đúng kỹ năng → ghi vào bài đo định kỳ */
  async onBand(task, v) {
    const C = this.c(), i = this.cpHit(task); if (i < 0) return;
    const got = C.cp.got.map((g, j) => j === i ? v : g), all = got.every(g => g != null);
    try { await this.save({...C, cp: all ? null : {parts: C.cp.parts, got}, cpl: all ? {d: today(), parts: C.cp.parts, got} : C.cpl}); } catch (e) {}
  },
  /* việc bắt buộc tiếp theo */
  next(C = this.c()) {
    if (!C) return null;
    const ph = Exam.phase('ielts'), due = Errbook.due();
    if (due.length) return {kind: 'err', keys: due, step: -1, n: 'Sửa lỗi lặp · ' + due.map(k => ERRK[k].n).join(' + '), why: 'Lỗi này đã lặp ở ≥ 2 bài nói/viết. Bắt buộc luyện sửa (~3 phút/nhóm) trước khi học tiếp. Tính là đã sửa khi luyện đạt ở 2 ngày khác nhau và 2 bài sau đó không mắc lại.', mins: 3 * due.length};
    if (C.cp) {
      const i = C.cp.got.findIndex(g => g == null);
      if (i >= 0) { const t = C.cp.parts[i]; return {kind: 'cp', task: t, n: 'Bài đo định kỳ · ' + Exam.taskName('ielts', t), why: `Sau mỗi 2 unit: đo band như thi thật (phần ${i + 1}/${C.cp.parts.length}). Chỉ để đo tiến bộ và tính cổng giai đoạn, không tạo bài nợ.`, mins: Gen.minutes('ielts', t, {ph})}; }
    }
    if (C.step >= 1 && C.step <= 3 && !C.tk) return {kind: 'tk', step: 0, n: `Unit ${C.u} · Học bộ công cụ (bổ sung)`, why: 'Bản mới: trước khi kiểm tra, học cụm từ + collocation + cấu trúc câu đúng công thức rồi dùng thử. Bài kiểm tra chấm cả việc vận dụng các mục này.', mins: 14};
    const T = C.test;
    if (C.step === 3 && T.rem && !T.rem.done) return {kind: 'rem', step: 3, n: `Học bù · Unit ${C.u}`, why: 'Kiểm tra nhỏ chưa đạt: học lại đúng phần còn thiếu (~5 phút), luyện vài câu, rồi kiểm tra lại. Không giới hạn số lần.', mins: 6};
    if (C.step === 3 && T.tries) return {kind: 'retest', step: 3, n: `Kiểm tra lại · Unit ${C.u}`, why: `Đã học bù xong — bài kiểm tra mới, câu hỏi khác (lần ${T.tries + 1}).`, mins: CSTEPS[3].min};
    return {kind: 'step', step: C.step, n: `Unit ${C.u} · Bước ${C.step + 1}: ${CSTEPS[C.step].n}`, why: `${this.topic(C.topic).n} · ${this.R(C).n} · ${CSTEPS[C.step].d}`, mins: CSTEPS[C.step].min};
  },
  doneToday() { const t = today(); if (Errbook.due().length) return false; return Sessions.list.some(s => s.d === t && (s.kind === 'unit' && s.req || s.kind === 'exam' && s.cp)); },
  /* thẻ "Bài hôm nay" cho trang Hôm nay */
  today() {
    const k = 'ielts';
    if (!Exam.phase(k)) { const t = Exam.todayTask(k); return {kind: 'place', n: t.n, why: t.why, mins: Gen.minutes(k, t.task, {ph: 0}), attrs: `data-act="exStart" data-k="ielts" data-t="${esc(t.task)}"`, done: false}; }
    const C = this.c();
    if (!C) { setTimeout(() => this.ensure(), 0); return {kind: 'wait', n: 'Đang chuẩn bị lộ trình…', why: '', mins: 0, attrs: 'disabled', done: false}; }
    const nx = this.next(C);
    return {...nx, attrs: nx.kind === 'cp' ? `data-act="exStart" data-k="ielts" data-t="${esc(nx.task)}"` : 'data-act="coGo"', done: this.doneToday()};
  },
  plan7() {
    const C = this.c(); if (!C) return [];
    const seq = [], ph = Exam.phase('ielts'), nx = this.next(C);
    const cpItems = parts => parts.forEach(t => seq.push({n: 'Bài đo định kỳ · ' + Exam.taskName('ielts', t), mins: Gen.minutes('ielts', t, {ph}), why: 'Đo band như thi thật (2 unit/lần), tính cổng giai đoạn'}));
    const steps = (u, from, topic) => { for (let s = from; s < 5; s++) seq.push({n: `Unit ${u} · ${CSTEPS[s].n}`, mins: CSTEPS[s].min, why: (s === 0 ? this.topic(topic).n + ' · ' : '') + CSTEPS[s].d}); };
    if (nx.kind === 'err') seq.push({n: nx.n, mins: nx.mins, why: 'Bắt buộc, làm trước bài mới'});
    if (C.cp) cpItems(C.cp.parts.filter((p, i) => C.cp.got[i] == null));
    if (C.step >= 1 && C.step <= 3 && !C.tk) seq.push({n: `Unit ${C.u} · Học bộ công cụ (bổ sung)`, mins: 14, why: 'cụm từ + collocation + cấu trúc câu, dùng thử'});
    if (C.step === 3 && C.test.tries && !C.test.pass) { const rem = C.test.rem && !C.test.rem.done; seq.push({n: rem ? `Unit ${C.u} · Học bù + kiểm tra lại` : `Kiểm tra lại · Unit ${C.u}`, mins: CSTEPS[3].min + (rem ? 6 : 0), why: 'Bắt buộc đến khi đạt'}); steps(C.u, 4, C.topic); }
    else steps(C.u, C.step, C.topic);
    if (C.u % 2 === 0) cpItems(this.cpPlan(C).parts);
    steps(C.u + 1, 0, this.nextTopic(C));
    const out = []; let d = today(), i = 0;
    if (this.doneToday()) { out.push({d, n: '✓ Đã xong phần bắt buộc hôm nay', mins: 0, why: 'Muốn học tiếp vẫn được', done: true}); d = addDays(d, 1); }
    while (out.length < 7 && i < seq.length) { out.push({d, ...seq[i++]}); d = addDays(d, 1); }
    return out;
  },

  /* ---------------- bắt đầu một bước ---------------- */
  async start(step, {lesson = false, tk = false} = {}) {
    if (!this.packTried) await this.loadPack();
    const C = this.c(); if (!C) return;
    if (coBusy()) { location.hash = '#ielts'; return toast('Đang có bài dở — làm xong hoặc bấm "Dừng" trước.'); }
    if (['gen', 'run', 'grading'].includes(exState('ielts').view) || ['gen', 'run', 'grading'].includes(cxState().view)) { location.hash = '#ielts'; return toast('Đang có bài dở — làm xong hoặc dừng bài đó trước.'); }
    if (!AI.ok()) return toast('Cần quyền dùng Claude để soạn bài học và chấm (mở app trên claude.ai và bấm cho phép).');
    if (lesson && !this.packOk(C)) return toast('Chưa có bài giảng của unit này — làm bước Học trước.');
    const rem = !lesson && !tk && step === 3 && !!C.test.rem && !C.test.rem.done;
    UI.state.co = {view: 'run', step, parts: lesson ? ['khung', 'phrases', 'colloc', 'gram', 'write'] : tk ? ['phrases', 'colloc', 'gram', 'tkuse'] : rem ? ['rem'] : CPARTS[step].slice(), pi: 0, lesson, tk, rem, u: C.u,
      ans: {}, res: {}, skip: {}, t0: Date.now(), f: [], fr: null, ffb: null, qs: null, qerr: null, td: null, err: null, hdr: this.hdr(C)};
    UI.state.cx = {view: null}; exState('ielts').view = 'home';
    if (UI.route !== 'ielts') location.hash = '#ielts';
    if (step !== 4 && !this.packOk(C)) return this.genPack();
    this.prepare();
  },
  /* luyện sửa lỗi lặp (bắt buộc hoặc luyện thêm), dùng chung khung các phần của unit */
  startDrill(keys, {extra = false} = {}) {
    const C = this.c();
    if (!C) return toast('Làm xong 4 bài đầu vào trước.');
    if (coBusy()) { location.hash = '#ielts'; return toast('Đang có bài dở — làm xong hoặc bấm "Dừng" trước.'); }
    if (['gen', 'run', 'grading'].includes(exState('ielts').view) || ['gen', 'run', 'grading'].includes(cxState().view)) { location.hash = '#ielts'; return toast('Đang có bài dở — làm xong hoặc dừng bài đó trước.'); }
    if (!AI.ok()) return toast('Cần quyền dùng Claude để chấm câu luyện.');
    keys = keys.filter(k => ERRK[k] && k !== 'other'); if (!keys.length) return;
    UI.state.co = {view: 'run', step: -1, ebk: keys, extra, ed: keys.map(k => ({k, items: Errbook.items(k)})), parts: ['edrill'], pi: 0, u: C.u, ans: {}, res: {}, skip: {}, t0: Date.now(), f: [], fr: null, err: null, tries: {}, hdr: 'Sổ lỗi · ' + keys.map(k => ERRK[k].n).join(' + ')};
    UI.state.cx = {view: null}; exState('ielts').view = 'home';
    if (UI.route !== 'ielts') location.hash = '#ielts'; else UI.render(true);
  },
  prepare() {
    const X = coState(), C = this.c();
    if (X.step === 3 && !X.lesson) {
      if (X.rem) X.td = this.testData(C, C.test.tries - 1) || this.pack.test;
      else { X.td = this.testData(C, C.test.tries); if (!X.td) return this.genRetest(); }
      /* bài soạn trước khi đổi số câu (Part 1: 4 → 3) vẫn dùng được: chỉ lấy đúng số câu của bậc */
      X.td = {...X.td, qs: X.td.qs.slice(0, this.R(C).nTest)};
    }
    if (!X.lesson && (X.step === 1 || X.step === 2)) this.genQset(X.step === 1 ? 'L' : 'R');
    X.view = 'run';
    UI.render(true);
  },
  /* bài kiểm tra lần thứ n (0 = lần đầu, nằm sẵn trong bài học) */
  testData(C, n) { const P = this.pack; if (!P) return null; if (n <= 0) return P.test; return P.rt && P.rtN === n ? P.rt : null; },
  ai(what, prompt, tier, then) {
    const X = coState();
    X.view = 'gen'; X.err = null; X.genWhat = what; X.ctl = new AbortController();
    UI.render(true);
    AI.json(prompt, {modelTier: tier, cache: false, signal: X.ctl.signal, onText: ({text}) => { const el = $('#coProg'); if (el) el.textContent = `Đã nhận ${text.length.toLocaleString('vi-VN')} ký tự…`; }})
      .then(async j => { if (coState() !== X) return; await then(j); })
      .catch(e => { if (coState() !== X) return; if (e?.code === 'cancelled') { UI.state.co = {view: null}; UI.render(true); return; } X.err = e?.code === 'bad_shape' ? 'Nội dung AI soạn bị thiếu phần — bấm "Soạn lại".' : AI.msg(e); UI.render(true); })
      .finally(() => { delete X.ctl; });
  },
  genPack() {
    const C = this.c();
    this.ai('pack', this.packPrompt(C), 'default', async j => {
      const p = this.packShape(j, C); if (!p) throw {code: 'bad_shape'};
      if (C.test?.tries) { p.rt = p.test; p.rtN = C.test.tries; }
      await this.savePack(p); this.prepare();
    });
  },
  genRetest() {
    const C = this.c();
    this.ai('retest', this.retestPrompt(C), 'default', async j => {
      const t = this.testShape(j, C); if (!t) throw {code: 'bad_shape'};
      await this.savePack({...this.pack, rt: t, rtN: C.test.tries});
      this.prepare();
    });
  },
  /* bài nghe/đọc ngắn soạn ngầm trong lúc người học làm các phần trước */
  genQset(sk) {
    const X = coState(); X.qs = null; X.qerr = null;
    AI.json(this.qsetPrompt(sk), {modelTier: 'default', cache: false})
      .then(j => { const d = this.qsetShape(j, sk); if (!d) throw {code: 'bad_shape'}; if (coState() === X) X.qs = d; })
      .catch(e => { if (coState() === X) X.qerr = e?.code === 'bad_shape' ? 'Bài AI soạn bị thiếu phần.' : AI.msg(e); })
      .finally(() => { if (coState() === X && X.view === 'run' && X.parts[X.pi] === 'qset' && UI.route === 'ielts') UI.render(true); });
  },

  /* ---------------- prompt + chuẩn hoá ---------------- */
  qShape(R) { return R === RUNGS[2] ? '{"q":"Describe ...","bullets":["what ...","when ...","why ..."],"end":"and explain how you felt about it"}' : '{"q":"..."}'; },
  level() { const h = Exam.hist('ielts', 'S'), last = h[h.length - 1]; return last ? Exam.fmt('ielts', Number(last.v)) : Exam.fmt('ielts', Number(Exam.ex('ielts').place?.S ?? 4)); },
  packPrompt(C) {
    const R = this.R(C), G = this.G(C), W = this.W(C), T = this.topic(C.topic), qs = this.qShape(R);
    const errs = C.hist.slice(-2).flatMap(h => h.e || []).slice(0, 4);
    const chart = CHART_J;
    return `Bạn là giáo viên IELTS giỏi. Soạn 1 UNIT HỌC (bài giảng + luyện tập) cho người Việt đang ở band Speaking khoảng ${this.level()}, mục tiêu trước mắt ${Exam.fmt('ielts', Exam.target('ielts') || 5.5)}.
Chủ đề unit: ${T.en} (${T.n}). Trọng tâm nói: ${R.part}, khung ${R.keys.join('-')} (${R.keys.map(k => k + ' = ' + R.fw[k].n).join('; ')}). Ngữ pháp trọng tâm: ${G.n} — ${G.rule} Kỹ năng viết nhỏ: ${W.n}.
Tiếng Anh mức band 5.5–6: câu rõ ràng, từ thông dụng, kết hợp từ tự nhiên, không dùng từ quá học thuật. Giải thích bằng tiếng Việt, nội dung luyện bằng tiếng Anh.${errs.length ? ' Lỗi người học hay mắc gần đây: ' + errs.join('; ') + '.' : ''}
Trả về:
"models": ${R.short === 'Part 2' ? 1 : 2} câu trả lời mẫu band 6 cho câu hỏi ${R.short} về chủ đề, tách thành từng câu nói có nhãn khung: {"q":${qs},"sents":[{"t":"một câu nói","k":"${R.keys[0]}"}]} — nhãn k thuộc ${R.keys.join('/')}, theo đúng thứ tự khung, độ dài ${R.len};
"label": 1 câu trả lời mẫu KHÁC, cùng dạng "models", để người học tự gắn nhãn;
"phrases": 8 cụm từ áp dụng cao, dùng nhiều trong đời sống, kèm CÔNG THỨC dùng đúng: 5 cụm cho NÓI ${R.short} ("sk":"S") và 3 cụm cho VIẾT "${W.n}" ("sk":"W") [{"x":"cụm từ","f":"công thức dùng đúng, ví dụ: What I like most about + N + is that + mệnh đề","v":"nghĩa tiếng Việt","ex":"câu ví dụ đầy đủ về chủ đề","sk":"S","use":"dùng ở phần nào, ví dụ: Part 1 – câu R / mở bài – câu 2"}];
"colloc": 8 collocation (kết hợp từ) thông dụng trong đời sống của chủ đề, mức band 6–7 [{"x":"heavy traffic","v":"nghĩa tiếng Việt","ex":"câu ví dụ về chủ đề","bad":"cách nói sai người Việt hay dùng do dịch từng chữ, ví dụ: big traffic"}];
"structs": 3 cấu trúc câu áp dụng cao cho band 6–7, gắn với ngữ pháp "${G.n}", dùng được khi nói và khi viết [{"n":"tên ngắn","f":"công thức, ví dụ: It + is + adj + for sb + to V","v":"khi nào dùng, tiếng Việt","ex":"câu ví dụ về chủ đề","kw":["1–3 từ cố định luôn xuất hiện khi dùng cấu trúc, viết thường"],"use":"nên dùng ở Part/Task nào"}];
"gram": 7 câu sai điển hình của người Việt về điểm "${G.n}", nội dung theo chủ đề, mỗi câu đúng 1 lỗi, sửa tối thiểu [{"wrong":"...","right":"...","alt":["cách sửa đúng khác nếu có"],"why":"≤ 12 từ tiếng Việt"}];
"guided": ${R.nGuided} câu hỏi ${R.short} để luyện có gợi ý, mỗi câu thêm "hint": gợi ý ý ngắn bằng tiếng Việt cho từng phần khung;
"f432": 1 đề nói khoảng 2 phút về một khía cạnh quen thuộc của chủ đề: {"q":"Talk about ...","notes":["3–4 gợi ý ý bằng tiếng Việt"]};
"wmodel": bài mẫu cho kỹ năng viết "${W.n}": {"prompt":"đề tiếng Anh","text":"bài mẫu band 6","notes":["giải thích tiếng Việt từng phần của bài mẫu theo khung: ${W.frame.join(' / ')}"]${W.chart ? chart : ''}};
"wpara": đề luyện KHÁC cho cùng kỹ năng viết: {"prompt":"...","point":"nội dung phụ của đề nếu cần, hoặc chuỗi rỗng"${W.chart ? chart : ''}} — ${W.ask};
"test": bài kiểm tra, câu hỏi KHÁC các câu trên: {"qs":[${R.nTest} câu ${qs}],"gram":[5 câu sai về "${G.n}" như "gram"],"spare":[3 câu hỏi ${R.short} dùng để luyện bù],"gram2":[3 câu sai khác như "gram"],"w":{"prompt":"đề viết KHÁC cho kỹ năng ${W.n}","point":"nội dung phụ hoặc chuỗi rỗng"${W.chart ? chart : ''}}} — đề viết: ${W.ask}
Chỉ trả JSON: {"models":[...],"label":{...},"phrases":[...],"colloc":[...],"structs":[...],"gram":[...],"guided":[...],"f432":{...},"wmodel":{...},"wpara":{...},"test":{...}}`;
  },
  modelOf(m, R) {
    const q = qOf(m);
    const sents = arr(m?.sents).map(s => ({t: str(s?.t), k: str(s?.k).trim().charAt(0).toUpperCase()})).filter(s => s.t && R.keys.includes(s.k));
    return q.q && sents.length >= 3 ? {...q, sents} : null;
  },
  testShape(j, C) {
    const R = this.R(C), W = this.W(C), wj = j?.w || {};
    const w = {prompt: str(wj.prompt), point: str(wj.point), chart: W.chart ? chartOf(wj.chart) : null};
    const qs = arr(j?.qs).map(qOf).filter(q => q.q).slice(0, R.nTest);
    const gram = arr(j?.gram).map(gramOf).filter(g => g.wrong && g.right && g.wrong !== g.right).slice(0, 5);
    const spare = arr(j?.spare).map(qOf).filter(q => q.q).slice(0, 3);
    const gram2 = arr(j?.gram2).map(gramOf).filter(g => g.wrong && g.right && g.wrong !== g.right).slice(0, 3);
    if (!qs.length || gram.length < 4 || !w.prompt || (W.chart && !w.chart)) return null;
    return {qs, gram, spare: spare.length ? spare : qs, gram2: gram2.length ? gram2 : gram.slice(-2), w};
  },
  packShape(j, C) {
    if (!j || typeof j !== 'object') return null;
    const R = this.R(C), W = this.W(C), T = this.topic(C.topic);
    const models = arr(j.models).map(m => this.modelOf(m, R)).filter(Boolean).slice(0, 2);
    const label = this.modelOf(j.label, R) || models[models.length - 1];
    const phrases = arr(j.phrases).map(p => ({x: str(p?.x), f: str(p?.f), v: str(p?.v), ex: str(p?.ex), sk: str(p?.sk).toUpperCase() === 'W' ? 'W' : 'S', use: str(p?.use)})).filter(p => p.x).slice(0, 8);
    const colloc = arr(j.colloc).map(c => ({x: str(c?.x), v: str(c?.v), ex: str(c?.ex), bad: str(c?.bad)})).filter(c => c.x).slice(0, 8);
    const structs = arr(j.structs).map(x => ({n: str(x?.n), f: str(x?.f), v: str(x?.v), ex: str(x?.ex), use: str(x?.use), kw: kwOf(x)})).filter(x => x.n && x.f && x.kw.length).slice(0, 3);
    const gram = arr(j.gram).map(gramOf).filter(g => g.wrong && g.right && g.wrong !== g.right).slice(0, 7);
    const guided = arr(j.guided).map(qOf).filter(q => q.q).slice(0, R.nGuided);
    const f = j.f432 || {}, wm = j.wmodel || {}, wp = j.wpara || {};
    const test = this.testShape(j.test, C);
    if (!models.length || phrases.length < 4 || colloc.length < 5 || structs.length < 2 || gram.length < 5 || !guided.length || !test || !str(wm.prompt) || !str(wm.text) || !str(wp.prompt)) return null;
    const p = {pv: 2, u: C.u, topic: C.topic, rung: C.rung, g: C.g, w: C.w, models, label, phrases, colloc, structs, gram, guided, test,
      f432: {q: str(f.q) || `Talk about ${T.en.toLowerCase()} in your life.`, notes: arr(f.notes).map(str).filter(Boolean).slice(0, 4)},
      wmodel: {prompt: str(wm.prompt), text: str(wm.text), notes: arr(wm.notes).map(str).filter(Boolean).slice(0, 6), chart: null},
      wpara: {prompt: str(wp.prompt), point: str(wp.point), chart: null}, rt: null, rtN: 0, made: today()};
    if (W.chart) { p.wmodel.chart = chartOf(wm.chart); p.wpara.chart = chartOf(wp.chart) || p.wmodel.chart; if (!p.wpara.chart) return null; }
    return p;
  },
  retestPrompt(C) {
    const R = this.R(C), G = this.G(C), W = this.W(C), T = this.topic(C.topic), qs = this.qShape(R);
    const miss = (C.test.miss || []).map(i => R.crit[i]?.t).filter(Boolean);
    const old = [this.pack?.test, this.pack?.rt].filter(Boolean).flatMap(t => t.qs.map(q => q.q)).slice(0, 8);
    return `Bạn là giáo viên IELTS. Soạn BÀI KIỂM TRA LẠI cho unit: ${R.part} (khung ${R.keys.join('-')}), ngữ pháp "${G.n}", chủ đề ${T.en}. Người học ở band khoảng ${this.level()}.${miss.length ? ' Lần trước chưa đạt ở: ' + miss.join('; ') + '.' : ''} Câu hỏi phải KHÁC các câu đã dùng: ${old.join(' | ')}.
Chỉ trả JSON: {"qs":[${R.nTest} câu ${qs}],"gram":[5 câu sai về "${G.n}" {"wrong":"...","right":"...","alt":["..."],"why":"≤ 12 từ tiếng Việt"}],"spare":[3 câu hỏi ${R.short} để luyện bù],"gram2":[3 câu sai khác cùng dạng],"w":{"prompt":"đề viết mới cho kỹ năng ${W.n}: ${W.ask}","point":"nội dung phụ hoặc chuỗi rỗng"${W.chart ? CHART_J : ''}}}`;
  },
  qsetPrompt(sk) {
    const C = this.c(), T = this.topic(C.topic), gt = Store.settings.ieltsType === 'general', ph = Exam.phase('ielts');
    const body = sk === 'L'
      ? '{"context":"You will hear ...","speakers":{"A":"female","B":"male"},"script":[{"sp":"A","t":"..."}],"questions":[...]} — script 150–220 từ, lời nói tự nhiên, có 1 chỗ bẫy nhắc phương án sai rồi đổi ý; đúng 5 câu theo thứ tự trong script, trộn "gap" (NO MORE THAN TWO WORDS AND/OR A NUMBER, đáp án nằm nguyên văn trong script, "a" là mảng cách viết chấp nhận) và "mcq" (3 phương án, "a" là chữ cái); mỗi câu có "why" tiếng Việt'
      : `{"title":"...","paras":[{"k":"A","t":"..."}],"questions":[...]} — ${gt ? 'văn bản đời sống kiểu General Training' : 'bài khoa học phổ thông kiểu Academic'}, 3 đoạn, tổng 250–320 từ; đúng 5 câu paraphrase, trộn "tfng" (TRUE/FALSE/NOT GIVEN, ít nhất 1 NOT GIVEN), "mcq" (4 phương án) và "gap" (NO MORE THAN TWO WORDS lấy nguyên văn trong bài); mỗi câu có "why" tiếng Việt`;
    return `Bạn là chuyên gia ra đề IELTS. Soạn BÀI ${sk === 'L' ? 'NGHE' : 'ĐỌC'} NGẮN cho unit học (giữ phong độ kỹ năng). Độ khó: ${Gen.diff('ielts', ph || 1)}. Chủ đề: ${T.en}. Nội dung tiếng Anh, "why" tiếng Việt.
Chỉ trả JSON dạng ${body}.`;
  },
  qsetShape(j, sk) {
    if (!j || typeof j !== 'object') return null;
    const qs = arr(j.questions).map(q => Gen.qn(q)).filter(Boolean).slice(0, 6);
    if (qs.length < 3) return null;
    if (sk === 'L') { const script = arr(j.script).map(x => ({sp: str(x?.sp) || 'A', t: str(x?.t)})).filter(x => x.t); return script.length >= 2 ? {sk, context: str(j.context), speakers: j.speakers || {}, script, qs} : null; }
    const paras = arr(j.paras).map((p, i) => ({k: str(p?.k) || LET[i], t: str(p?.t)})).filter(p => p.t);
    return paras.length >= 2 ? {sk, title: str(j.title), paras, qs} : null;
  },
  qa(list, pre) { const X = coState(); return list.map((q, i) => `${this.qText(q)}\nTrả lời: ${X.ans[pre + i] || '(bỏ trống)'}`).join('\n\n'); },
  guidedPrompt() {
    const C = this.c(), R = this.R(C), G = this.G(C);
    return `Bạn là giáo viên IELTS Speaking thân thiện. Đây là bài LUYỆN CÓ HƯỚNG DẪN (không phải thi) cho người học band khoảng ${this.level()}. Khung đang học: ${R.keys.map(k => k + ' = ' + R.fw[k].n).join('; ')}. Ngữ pháp trọng tâm: ${G.n}.
Bản chép lời do nhận dạng giọng nói tạo ra: không trừ lỗi chính tả, dấu câu; không chấm phát âm.
${this.qa(this.pack.guided, 's')}
Với MỖI câu trả lời, theo đúng thứ tự: "has": phần nào của khung có mặt {${R.keys.map(k => `"${k}":true`).join(',')}}; "fix": tối đa 2 lỗi quan trọng nhất (lỗi đang sửa thì phải ghi), ưu tiên lỗi về ${G.n} [${Errbook.spec}]; "tk": mã các mục trong bộ công cụ người học dùng ĐÚNG, ví dụ ["s0","c2"]; "better": viết lại câu trả lời CỦA NGƯỜI HỌC thành bản band 6 tự nhiên, giữ ý của họ, đúng khung, ${R.len}; "good": 1 điểm làm tốt (tiếng Việt, ngắn).
Bộ công cụ của unit:
${this.tkText()}
${Errbook.note()}
Chỉ trả JSON: {"items":[{"has":{},"fix":[],"tk":[],"better":"...","good":"..."}],"tip":"1 lời khuyên chung, tiếng Việt"}`;
  },
  f432Prompt(text) {
    return `Bạn là giáo viên IELTS Speaking. Người học vừa nói lần 1 (giới hạn 2 phút) trong bài luyện 4/3/2 (nói cùng nội dung 3 lần, thời gian giảm dần) về đề: "${this.pack.f432.q}". Ngữ pháp trọng tâm của unit: ${this.G().n}. Bản chép lời (nhận dạng giọng nói, không trừ chính tả):
"""${String(text).slice(0, 3000)}"""
Cho phản hồi NGẮN để lần 2 nói tốt hơn: "fix": 3 lỗi quan trọng nhất (lỗi đang sửa thì phải ghi) [${Errbook.spec}]; "phrases": 3 cụm tự nhiên hơn có thể dùng lại ngay [{"x":"...","v":"nghĩa"}]; "tip": 1 lời khuyên về bố cục hoặc ý (tiếng Việt, ≤ 25 từ).
${Errbook.note()}
Chỉ trả JSON: {"fix":[],"phrases":[],"tip":"..."}`;
  },
  wparaPrompt() { return this.wJudgePrompt(false, this.pack.wpara, coState().ans.w || ''); },
  wJudgePrompt(test, d, text) {
    const W = this.W(), ch = d.chart;
    return `Bạn là ${test ? 'giám khảo IELTS Writing, chấm phần VIẾT của BÀI KIỂM TRA unit' : 'giáo viên chấm bài viết IELTS. Chấm ĐOẠN VIẾT LUYỆN TẬP'} "${W.n}" (${W.vi}). Khung: ${W.frame.join(' → ')}. Nhận xét thẳng, cụ thể, khách quan; không đòi hỏi trình độ trên band 6.
Đề: """${d.prompt}"""${d.point ? `\nNội dung phụ của đề: ${d.point}` : ''}${ch ? `\nSố liệu (${ch.kind}, ${ch.unit}): nhãn ${JSON.stringify(ch.labels)}; ${ch.series.map(x => `${x.name}: ${JSON.stringify(x.values)}`).join('; ')}` : ''}
Bài làm (${wordsEN(text)} từ):
"""${String(text).slice(0, 3000)}"""
A. FORMAT — bảng tiêu chí (trả đúng 5 mục theo thứ tự, ok = true chỉ khi thật sự đạt):
${W.checks.map((c, i) => `${i + 1}. ${c}`).join('\n')}
B. BỘ CÔNG CỤ của unit (người học đã học):
${this.tkText()}
${this.useRule()}
C. LỖI: tối đa 6 lỗi quan trọng nhất. ${Errbook.note()}
Chỉ trả JSON: {"checks":[{"ok":true,"why":"≤ 15 từ tiếng Việt"}],"band":6,${this.useSpec},"errors":[${Errbook.spec}],"tip":"1 việc cụ thể nhất để viết tốt hơn, tiếng Việt","model":"bài mẫu band 6.5 cho đúng đề này, dùng tự nhiên vài mục trong bộ công cụ"}`;
  },
  tkText() { return tkList(this.pack).map(it => `${it.id} [${TKT[it.t]}${it.t === 'p' ? (it.sk === 'W' ? ', viết' : ', nói') : ''}] ${it.x}${it.f ? ' — công thức: ' + it.f : ''}`).join('\n'); },
  useSpec: '"used":[{"id":"mã mục","q":"trích NGUYÊN VĂN chỗ người học dùng","ok":true,"why":"≤ 12 từ tiếng Việt"}],"extra":[{"x":"cách diễn đạt","q":"trích nguyên văn","why":"vì sao hay, ≤ 12 từ"}]',
  useRule() {
    return `VẬN DỤNG — "used": liệt kê MỌI mục của bộ công cụ mà người học có dùng (kể cả dùng sai, khi đó ok=false). ok=true chỉ khi dùng đúng công thức, đúng nghĩa và tự nhiên trong câu; nhồi nhét gượng ép hoặc sai ngữ cảnh → ok=false. Cụm dùng với dạng khác của động từ (made a decision) vẫn tính.
ĐIỂM CỘNG — "extra": tối đa ${BONUS_MAX} cách diễn đạt KHÔNG có trong bộ công cụ mà người học dùng ĐÚNG và TỰ NHIÊN, ở mức trên band 6 (collocation ít gặp, cụm thành ngữ đúng ngữ cảnh, cấu trúc câu phức hay). Không ghi từ/cụm cơ bản; không có thì để mảng rỗng.`;
  },
  /* đọc phần "used"/"extra": chỉ tính khi trích dẫn có thật trong bài (hoặc máy thấy mục đó trong bài) */
  parseUse(r, text) {
    const L = tkList(this.pack), by = Object.fromEntries(L.map(x => [x.id, x])), used = [], seen = new Set();
    for (const u of arr(r?.used)) {
      const it = by[str(u?.id)]; if (!it || seen.has(it.id)) continue;
      const q = str(u?.q); if (!(q && inText(q, text)) && !tkHit(it, text)) continue;
      seen.add(it.id); used.push({id: it.id, t: it.t, x: it.x, q: q || it.x, ok: u?.ok === true || u?.ok === 'true', why: str(u?.why)});
    }
    const extra = arr(r?.extra).map(e => ({x: str(e?.x), q: str(e?.q), why: str(e?.why)}))
      .filter(e => e.x && e.q && inText(e.q, text) && !L.some(it => this.covers(it.x, e.x))).slice(0, BONUS_MAX);
    const ok = used.filter(u => u.ok), sN = ok.filter(u => u.t === 's').length;
    return {used, extra, n: ok.length, s: sN, pass: ok.length >= TK_NEED && sN >= TK_SNEED};
  },
  /* cách diễn đạt "tự thêm" mà thực chất là mục của bộ công cụ (trùng, nằm trong, hoặc chiếm ≥ 60% số từ) thì không tính điểm cộng */
  covers(tk, x) {
    const a = normTxt(tk).trim(), b = normTxt(x).trim(); if (!a || !b) return false;
    if (a === b || a.includes(b)) return true;
    return (' ' + b + ' ').includes(' ' + a + ' ') && a.split(' ').length / b.split(' ').length >= 0.6;
  },
  /* điều kiện đạt của phần Nói/Viết trong bài kiểm tra: format + vận dụng + không lặp lỗi đang sửa */
  gate(g, r, text) {
    g.fmt = g.pass; g.tool = this.parseUse(r, text); g.hit = Errbook.hits(g.errors); g.rep = Errbook.reps(g.errors);
    g.pass = g.fmt && g.tool.pass && !g.rep.length;
    return g;
  },
  tkPick() { const L = tkList(this.pack); return [...L.filter(x => x.t === 's').slice(0, 2), ...L.filter(x => x.t === 'c').slice(0, 2), ...L.filter(x => x.t === 'p' && x.sk === 'W').slice(0, 1)]; },
  tkusePrompt(L) {
    const X = coState(), T = this.topic(this.c().topic);
    return `Bạn là giáo viên IELTS, chấm bài LUYỆN DÙNG BỘ CÔNG CỤ: người học tự đặt 1 câu (về bản thân hoặc chủ đề "${T.en}") cho mỗi mục. Với MỖI câu theo thứ tự: "ok" = true khi dùng ĐÚNG mục đó (đúng công thức, đúng nghĩa, tự nhiên) và câu không có lỗi ngữ pháp; "why" ≤ 15 từ tiếng Việt; "better": câu đã sửa hoặc tự nhiên hơn, giữ ý người học (bắt buộc khi ok = false); "errors": các lỗi trong câu [${Errbook.spec}].
${Errbook.note()}
${L.map((it, i) => `${i + 1}. Mục: ${it.x}${it.f ? ' (công thức: ' + it.f + ')' : ''}\n   Câu của người học: ${X.ans['u' + i] || '(bỏ trống)'}`).join('\n')}
Chỉ trả JSON: {"items":[{"ok":true,"why":"...","better":"...","errors":[]}]}`;
  },
  parseTkuse(r, L) {
    const X = coState(), raw = arr(r?.items);
    if (!raw.length) return null;
    const items = L.map((it, i) => { const x = raw[i] || {}, blank = wordsEN(X.ans['u' + i]) < 3; return {ok: !blank && (x.ok === true || x.ok === 'true'), why: blank ? 'Chưa đặt câu.' : str(x.why), better: str(x.better), errors: arr(x.errors).filter(e => e && str(e.right)).map(errOf).slice(0, 3)}; });
    return {items, ok: items.filter(x => x.ok).length, n: items.length, errors: items.flatMap(x => x.errors)};
  },
  collocQs() { return arr(this.pack?.colloc).map((c, i) => c.bad && normTxt(c.bad) !== normTxt(c.x) ? {q: `Cách nói nào đúng? — "${c.v}"`, o: i % 2 ? [c.bad, c.x] : [c.x, c.bad], a: i % 2 ? 1 : 0, why: `Nói "${c.x}"${c.ex ? '. Ví dụ: ' + c.ex : ''}`} : null).filter(Boolean); },
  missText(C = this.c()) {
    const R = this.R(C), W = this.W(C), rem = C.test.rem || {};
    return [...arr(rem.crit).map(i => R.crit[i] ? 'Nói: ' + R.crit[i].t : '').filter(Boolean), ...(rem.g ? ['Ngữ pháp: ' + this.G(C).n] : []), ...(arr(rem.tk).length ? ['Nói: vận dụng bộ công cụ (≥ 3 mục, có 1 cấu trúc)'] : []), ...(rem.w ? ['Viết: ' + W.n] : []), ...arr(rem.ek).map(k => 'Lỗi lặp: ' + (ERRK[k]?.n || k))];
  },
  testCrit(C = this.c()) { const R = this.R(C), G = this.G(C); return R.crit.map(c => c.chk.kind === 'gram' ? `${c.t} — điểm ngữ pháp của unit: "${G.n}" (${G.rule})` : c.t); },
  testPrompt() {
    const C = this.c(), R = this.R(C), X = coState();
    return `Bạn là giám khảo IELTS, chấm phần NÓI của BÀI KIỂM TRA unit. Bài này kiểm tra đúng phần đã học: ${R.part}, khung ${R.keys.join('-')} (${R.keys.map(k => k + ' = ' + R.fw[k].n).join('; ')}), độ dài cần ${R.len}. Bản chép lời do nhận dạng giọng nói tạo ra: không trừ chính tả/dấu câu, không chấm phát âm. Chấm khách quan: tiêu chí đạt khi người học thực sự làm được điều đó; không đòi hỏi trình độ cao hơn band 6.
${this.qa(X.td.qs, 'a')}
A. FORMAT — bảng tiêu chí (trả đúng 5 mục theo thứ tự):
${this.testCrit(C).map((c, i) => `${i + 1}. ${c}`).join('\n')}
B. BỘ CÔNG CỤ của unit (người học đã học):
${this.tkText()}
${this.useRule()}
C. LỖI: tối đa 6 lỗi quan trọng nhất. ${Errbook.note()}
Chỉ trả JSON: {"checks":[{"ok":true,"why":"≤ 15 từ tiếng Việt"}],"band":5.5,${this.useSpec},"errors":[${Errbook.spec}],"tip":"1 việc cụ thể nhất cần làm, tiếng Việt","model":"câu trả lời mẫu theo đúng khung cho 1 câu hỏi trong bài, dùng tự nhiên 2–3 mục trong bộ công cụ"}`;
  },
  parseChecks(names, r) {
    const raw = arr(r?.checks); if (raw.length < 3) return null;
    const checks = names.map((t, i) => { const c = raw[i]; const ok = typeof c === 'boolean' ? c : c?.ok === true || c?.ok === 'true'; return {t, ok: !!ok, why: str(c?.why)}; });
    const band = Number(r?.band);
    return {checks, notes: [], band: Number.isFinite(band) ? clamp(Math.round(band * 2) / 2, 0, 9) : null, tip: str(r?.tip), model: str(r?.model), errors: arr(r?.errors).filter(e => e && str(e.right)).map(errOf).slice(0, 6)};
  },
  tally(g) { g.ok = g.checks.filter(c => c.ok).length; g.n = g.checks.length; g.pass = g.ok >= Math.ceil(g.n * COPASS) && !g.lenFail; return g; },

  /* ---------------- chấm từng phần ---------------- */
  async check() {
    const X = coState(), p = X.parts[X.pi], P = this.pack, C = this.c();
    this.collect(); Voice.stop(); await Mic.stop();
    const fixes = (pre, list) => list.map((g, i) => ({ok: fixOk(g, X.ans[pre + i])}));
    if (p === 'phrases') X.res.phrases = P.phrases.map((ph, i) => { const a = X.ans['ph' + i]; if (!str(a)) return null; const g = Grade.check({x: ph.ex || ph.x, l: 'EN'}, a); return {pass: g.pass, diff: g.diff}; });
    else if (p === 'gram') X.res.gram = fixes('g', P.gram.slice(0, 2));
    else if (p === 'check') X.res.check = this.concepts().map((q, i) => ({ok: String(X.ans['c' + i]) === String(q.a)}));
    else if (p === 'colloc') X.res.colloc = this.collocQs().map((q, i) => ({ok: String(X.ans['k' + i]) === String(q.a)}));
    else if (p === 'edrill') return this.checkDrill();
    else if (p === 'tkuse') {
      const L = this.tkPick(), empty = L.filter((it, i) => wordsEN(X.ans['u' + i]) < 3).length;
      if (empty && !(await UI.confirm(`${empty} mục chưa có câu. Vẫn nộp?`, 'Vẫn nộp'))) return;
      return this.judge('tkuse', this.tkusePrompt(L), r => this.parseTkuse(r, L));
    }
    else if (p === 'twrite') {
      const W = this.W(), text = X.ans.tw || '', n = wordsEN(text);
      if (n < 10 && !(await UI.confirm('Bài viết quá ngắn — nộp bây giờ gần như chắc chắn chưa đạt. Vẫn nộp?', 'Vẫn nộp'))) return;
      return this.judge('twrite', this.wJudgePrompt(true, X.td.w, text), r => {
        const g = this.parseChecks(W.checks, r); if (!g) return null;
        if (n < W.minW) { g.lenFail = true; g.notes.push(`Chỉ ${n} từ — phần này cần ít nhất ${W.minW} từ.`); }
        if (n < 10) g.checks.forEach(c => { c.ok = false; });
        return this.gate(this.tally(g), r, text);
      });
    }
    else if (p === 'label') X.res.label = P.label.sents.map((s, i) => ({ok: X.ans['l' + i] === s.k}));
    else if (p === 'gfix') X.res.gfix = fixes('x', P.gram.slice(2, 7));
    else if (p === 'qset') X.res.qset = this.markQs();
    else if (p === 'tgram') { const m = fixes('t', X.td.gram), ok = m.filter(x => x.ok).length; X.res.tgram = {marks: m, ok, n: m.length, pass: ok >= Math.ceil(m.length * COPASS)}; }
    else if (p === 'rem') {
      const out = {};
      const L = tkList(this.pack), W = this.W(), same = (a, b) => toks(a).join(' ') === toks(b).join(' ');
      X.tries ||= {};
      for (const it of this.remItems()) {
        const a = X.ans[it.key] ?? (it.g ? it.g.wrong : '');
        out[it.key] = it.g ? fixOk(it.g, a) : it.chk.kind === 'tk' ? tkHit(it.tk, a) && wordsEN(a) >= 8 : it.chk.kind === 'wtk' ? wordsEN(a) >= W.minW && L.filter(t => tkHit(t, a)).length >= 2 : chkOk(it.chk, a);
        if (!out[it.key] && (!it.g || !same(a, it.g.wrong))) X.tries[it.key] = (X.tries[it.key] || 0) + 1;
      }
      X.res.remMarks = out;
      if (Object.values(out).every(Boolean)) X.res.rem = {all: true};
      else X.jump = 'rm_' + Object.keys(out).find(k => !out[k]);
    }
    else if (p === 'guided') return this.judge('guided', this.guidedPrompt(), r => this.parseGuided(r));
    else if (p === 'wpara') {
      if (wordsEN(X.ans.w) < 10 && !(await UI.confirm('Bài quá ngắn để nhận phản hồi có ích. Vẫn nộp?', 'Vẫn nộp'))) return;
      return this.judge('wpara', this.wparaPrompt(), r => { const g = this.parseChecks(this.W().checks, r); if (!g) return null; if (wordsEN(X.ans.w) < this.W().minW) g.notes.push(`Chỉ ${wordsEN(X.ans.w)} từ — kỹ năng này cần khoảng ${this.W().minW} từ trở lên.`); g.tool = this.parseUse(r, X.ans.w || ''); g.hit = Errbook.hits(g.errors); return this.tally(g); });
    }
    else if (p === 'tspeak') {
      const R = this.R(C), texts = X.td.qs.map((q, i) => X.ans['a' + i] || ''), total = wordsEN(texts.join(' '));
      if (total < 10 && !(await UI.confirm('Bài nói quá ngắn — nộp bây giờ gần như chắc chắn chưa đạt. Vẫn nộp?', 'Vẫn nộp'))) return;
      return this.judge('tspeak', this.testPrompt(), r => {
        const g = this.parseChecks(R.crit.map(c => c.t), r); if (!g) return null;
        const minW = Math.round(R.minW * 0.8), short = texts.filter(t => wordsEN(t) < minW).length;
        if (short) {
          const li = R.crit.findIndex(c => c.chk.kind === 'len');
          if (li >= 0) g.checks[li].ok = false; else g.lenFail = true;
          g.notes.push(`${short} câu trả lời dưới ${minW} từ — chưa đủ dài cho ${R.short} (cần ${R.len}).`);
        }
        if (total < 10) g.checks.forEach(c => { c.ok = false; });
        return this.gate(this.tally(g), r, texts.join('\n'));
      });
    }
    UI.render(true);
  },
  async checkDrill() {
    const X = coState(), r = X.res.edrill || {fix: {}, prod: {}}, fix = {...r.fix}, prod = {...r.prod}, groups = [], keys = [];
    X.tries ||= {};
    X.ed.forEach((g, gi) => g.items.forEach((it, i) => { const key = `e${gi}_${i}`; if (fix[key] === true) return; fix[key] = fixOk(it, X.ans[key]); if (!fix[key]) X.tries[key] = (X.tries[key] || 0) + 1; }));
    X.ed.forEach((g, gi) => {
      const sents = [];
      [0, 1].forEach(i => { const key = `p${gi}_${i}`, t = str(X.ans[key]); if (prod[key]?.ok) return; if (wordsEN(t) < 4) { prod[key] = {ok: false, why: 'Câu quá ngắn — viết câu đầy đủ, ít nhất 4 từ.'}; return; } sents.push(t); keys.push(key); });
      if (sents.length) groups.push({k: g.k, sents});
    });
    if (groups.length) {
      X.err = null; X.view = 'grading'; UI.render(true);
      try {
        const j = await AI.json(Errbook.checkPrompt(groups), {modelTier: 'default', cache: false});
        if (coState() !== X) return;
        const items = arr(j?.items); if (items.length < keys.length) throw {code: 'invalid_json'};
        keys.forEach((key, i) => { const it = items[i]; prod[key] = {ok: it?.ok === true || it?.ok === 'true', right: str(it?.right), why: str(it?.why)}; });
      } catch (e) { if (coState() !== X) return; X.err = 'Chưa chấm được câu tự đặt: ' + AI.msg(e) + ' Bấm Kiểm tra lại.'; }
      X.view = 'run';
    }
    X.res.edrill = {fix, prod, all: Object.values(fix).every(Boolean) && X.ed.every((g, gi) => [0, 1].every(i => prod[`p${gi}_${i}`]?.ok))};
    if (!X.res.edrill.all) { const k = Object.keys(fix).find(k => !fix[k]) || X.ed.flatMap((g, gi) => [0, 1].map(i => `p${gi}_${i}`)).find(k => !prod[k]?.ok); if (k) X.jump = 'rm_' + k; }
    if (UI.route === 'ielts') UI.render(true);
  },
  async judge(key, prompt, parse) {
    const X = coState();
    X.err = null; X.view = 'grading'; UI.render(true);
    try {
      const g = parse(await AI.json(prompt, {modelTier: 'complex', cache: false}));
      if (!g) throw {code: 'invalid_json'};
      if (coState() !== X) return;
      X.res[key] = g;
    } catch (e) { if (coState() !== X) return; X.err = 'Chưa chấm được: ' + AI.msg(e) + ' Bài làm vẫn còn nguyên — bấm nộp lại.'; }
    X.view = 'run';
    if (UI.route === 'ielts') UI.render(true);
  },
  parseGuided(r) {
    const R = this.R(), n = this.pack.guided.length;
    const items = arr(r?.items).slice(0, n).map(it => ({has: Object.fromEntries(R.keys.map(k => [k, it?.has?.[k] === true || it?.has?.[k] === 'true'])), fix: arr(it?.fix).filter(e => e && str(e.right)).map(errOf).slice(0, 2), better: str(it?.better), good: str(it?.good)}));
    const ids = new Set(tkList(this.pack).map(x => x.id));
    items.forEach((it, i) => { it.tk = [...new Set(arr(arr(r?.items)[i]?.tk).map(str).filter(id => ids.has(id)))]; });
    return items.length ? {items, tip: str(r?.tip)} : null;
  },
  markQs() {
    const X = coState(), q = X.qs.qs;
    const marks = q.map((x, j) => { const a = X.ans['q' + j] || ''; return {right: x.type === 'gap' ? !!gapNorm(a) && x.a.some(y => gapNorm(y) === gapNorm(a)) : a === x.a}; });
    return {marks, ok: marks.filter(m => m.right).length, n: marks.length};
  },
  concepts() { return [...this.R().concept, this.G().cq, this.W().cq]; },
  remItems() {
    const C = this.c(), R = this.R(C), X = coState(), rem = C.test.rem || {crit: [], g: true}, td = X.td || this.pack.test, out = [];
    let j = 0;
    for (const ci of rem.crit) {
      const cr = R.crit[ci]; if (!cr || cr.chk.kind === 'gram') continue;
      out.push({key: 'r' + ci, ci, q: td.spare[j++ % td.spare.length], chk: cr.chk, task: cr.task});
    }
    if (rem.len) out.push({key: 'rlen', ci: -1, q: td.spare[j++ % td.spare.length], chk: {kind: 'len', min: R.minW}, task: `Trả lời đủ khung ${R.keys.join('-')}, ít nhất ${R.minW} từ.`});
    const by = Object.fromEntries(tkList(this.pack).map(it => [it.id, it])), W = this.W(C);
    for (const id of arr(rem.tk)) { const it = by[id]; if (it) out.push({key: 'rt' + id, tk: it, q: td.spare[j++ % td.spare.length], chk: {kind: 'tk'}, task: `Trả lời câu hỏi (ít nhất 8 từ), có dùng đúng: "${it.x}"${it.f ? ' — công thức: ' + it.f : ''}.`}); }
    if (rem.w) out.push({key: 'rw', w: true, q: {q: td.w?.prompt || this.pack.wpara.prompt, bullets: [], end: '', hint: ''}, chk: {kind: 'wtk'}, task: `Viết lại 1 đoạn (≥ ${W.minW} từ) đúng khung: ${W.frame.join(' → ')}; dùng ít nhất 2 mục trong bộ công cụ.`});
    for (const k of arr(rem.ek)) Errbook.items(k).slice(0, 2).forEach((g, i) => out.push({key: 're' + k + i, g, ek: k}));
    if (rem.g || !out.length) td.gram2.slice(0, 3).forEach((g, i) => out.push({key: 'rg' + i, g}));
    return out;
  },

  /* ---------------- nói 4/3/2 ---------------- */
  startRound(btn) {
    const X = coState(); if (X.fr || X.f.length >= 3) return;
    X.fr = {r: X.f.length, t0: Date.now()}; X.ans['f' + X.f.length] = '';
    UI.render(true);
    const b = $('#coFm'), el = $('#coF');
    if (Cap.dict && b && el && !Cap.dict.active()) Mic.toggle(b, el, 'en'); else el?.focus();
  },
  async endRound() {
    const X = coState(); if (!X.fr || X.ending) return;
    X.ending = true;
    const r = X.fr.r, secs = Math.min(F432[r], (Date.now() - X.fr.t0) / 1000);
    await Mic.stop();
    setTimeout(() => {
      if (coState() !== X) return;
      const el = $('#coF'); if (el) X.ans['f' + r] = el.value;
      X.f.push({...fstat(X.ans['f' + r] || '', secs), lim: F432[r]});
      X.fr = null; X.ending = false;
      if (r === 0) this.f432Feedback(X.ans.f0 || '');
      if (UI.route === 'ielts') UI.render(true);
    }, 900);
  },
  f432Feedback(text) {
    const X = coState();
    if (wordsEN(text) < 8) { X.ffb = {fix: [], phrases: [], tip: 'Lần 1 gần như chưa có lời nói — lần 2 hãy nói liên tục theo các gợi ý ý ở trên, sai cũng không sao.'}; return; }
    X.ffbL = true;
    AI.json(this.f432Prompt(text), {modelTier: 'complex', cache: false})
      .then(j => { if (coState() === X) X.ffb = {fix: arr(j?.fix).filter(e => e && str(e.right)).map(errOf).slice(0, 3), phrases: arr(j?.phrases).filter(p => p && str(p.x)).map(p => ({x: str(p.x), v: str(p.v)})).slice(0, 3), tip: str(j?.tip)}; })
      .catch(e => { if (coState() === X) X.ffb = {fix: [], phrases: [], tip: '', err: AI.msg(e)}; })
      .finally(() => { X.ffbL = false; if (coState() === X && !X.fr && X.view === 'run' && X.parts[X.pi] === 'f432' && UI.route === 'ielts') UI.render(true); });
  },

  /* ---------------- hoàn thành ---------------- */
  dur() { return Math.round((Date.now() - (coState().t0 || Date.now())) / 1000); },
  addCards(list) {
    if (!Store.canWrite) return 0;
    let n = 0;
    for (const cd of list) { if (!cd.x || dupOf(cd.x)) continue; if (Store.add([newCard({x: cd.x, v: cd.v, c: cd.c, s: cd.s, cf: 'IELTS', tk: 'U'})])) n++; }
    return n;
  },
  cardsFor(step) {
    const X = coState(), P = this.pack, src = `IELTS · Unit ${X.u}`, out = [];
    const err = (e, sk) => ({x: e.right, v: `❌ ${e.wrong} → ✅ ${e.right}${e.why ? ' · ' + e.why : ''}`, c: cardCode(sk, 'err'), s: src});
    const gaps = () => { const q = X.qs, r = X.res.qset; if (q && r) q.qs.forEach((x, j) => { if (!r.marks[j].right && x.type === 'gap' && out.length < 8) out.push({x: x.a[0], v: `${q.sk === 'L' ? 'Nghe' : 'Đọc'} – điền: ${x.q.replace(/_{2,}/g, '___')}`, c: cardCode(q.sk, 'err'), s: src}); }); };
    if (step === 0) {
      P.phrases.forEach(p => out.push({x: p.x, v: p.v + (p.f ? ' · Công thức: ' + p.f : '') + (p.ex ? ' · VD: ' + p.ex : ''), c: cardCode(p.sk === 'W' ? 'W' : 'S', 'vocab'), s: src}));
      arr(P.colloc).forEach(c => out.push({x: c.x, v: c.v + (c.bad ? ' · ✗ không nói: ' + c.bad : '') + (c.ex ? ' · VD: ' + c.ex : ''), c: cardCode('S', 'vocab'), s: src}));
      arr(P.structs).forEach(x => out.push({x: x.f, v: x.n + ' · ' + x.v + (x.ex ? ' · VD: ' + x.ex : ''), c: cardCode('W', 'vocab'), s: src}));
    }
    if (step === 1 || X.tk) (X.res.tkuse?.items || []).forEach((m, i) => { const it = this.tkPick()[i]; if (it && !m.ok && m.better) out.push({x: m.better, v: `Dùng đúng "${it.x}"${m.why ? ' · ' + m.why : ''}`, c: cardCode('S', 'err'), s: src}); });
    if (step === 1) {
      P.gram.slice(2, 7).forEach((g, i) => { if (X.res.gfix && !X.res.gfix[i].ok) out.push(err(g, 'S')); });
      (X.res.guided?.items || []).flatMap(it => it.fix).slice(0, 3).forEach(e => out.push(err(e, 'S')));
      gaps();
    }
    if (step === 2) {
      (X.ffb?.fix || []).forEach(e => out.push(err(e, 'S')));
      (X.res.wpara?.errors || []).slice(0, 2).forEach(e => out.push(err(e, 'W')));
      gaps();
    }
    if (step === 3) {
      X.td.gram.forEach((g, i) => { if (X.res.tgram && !X.res.tgram.marks[i].ok) out.push(err(g, 'S')); });
      (X.res.tspeak?.errors || []).slice(0, 3).forEach(e => out.push(err(e, 'S')));
      (X.res.twrite?.errors || []).slice(0, 2).forEach(e => out.push(err(e, 'W')));
      [...(X.res.tspeak?.tool?.extra || []), ...(X.res.twrite?.tool?.extra || [])].forEach(e => out.push({x: e.x, v: `⭐ Cách diễn đạt hay bạn tự dùng: "${e.q}"${e.why ? ' · ' + e.why : ''}`, c: cardCode('S', 'vocab'), s: src}));
    }
    return out;
  },
  newErrs(step) {
    const X = coState();
    if (X.tk) return X.res.tkuse?.errors || [];
    if (step === 1) return [...(X.res.guided?.items || []).flatMap(it => it.fix), ...(X.res.tkuse?.errors || [])];
    if (step === 2) return [...(X.ffb?.fix || []), ...(X.res.wpara?.errors || [])];
    if (step === 3) return [...(X.res.tspeak?.errors || []), ...(X.res.twrite?.errors || [])];
    return [];
  },
  async finishStep() {
    const X = coState(), C = this.c();
    if (X.lesson) { UI.state.co = {view: null}; UI.render(true); return; }
    const step = X.step, t = today(), errs = this.newErrs(step);
    X.cardsN = this.addCards(this.cardsFor(step));
    if (X.res.guided || X.res.tkuse || X.ffb || X.res.wpara) X.eb = await Errbook.log(errs, 'unit');
    if (X.tk) {
      try { await this.save({...C, tk: t, errs: [...C.errs, ...errs.map(errOf)].slice(-12)}); } catch (e) {}
      Store.saveSession({kind: 'unit', d: t, ts: Date.now(), dur: this.dur(), u: C.u, step: 0, tk: 1, topic: C.topic, rung: C.rung, req: 1});
      X.view = 'done'; X.tkDone = true;
      UI.render(true); Cal.sync(); return;
    }
    const C2 = {...C, done: C.done.map((d, i) => i === step ? t : d), step: Math.max(C.step, step + 1), errs: [...C.errs, ...errs.map(errOf)].slice(-12), ...(step === 0 ? {tk: t} : {})};
    if (step === 2) C2.f = X.f.map(f => ({w: f.w, s: f.s, wpm: f.wpm, fill: f.fill}));
    try { await this.save(C2); } catch (e) {}
    const skipped = Object.keys(X.skip).filter(k => X.skip[k]);
    Store.saveSession({kind: 'unit', d: t, ts: Date.now(), dur: this.dur(), u: C.u, step, topic: C.topic, rung: C.rung, req: 1, ...(skipped.length ? {skip: skipped} : {}), ...(step === 2 && X.f.length ? {f: C2.f} : {})});
    X.view = 'done';
    UI.render(true); Cal.sync();
  },
  async finishTest() {
    const X = coState(), C = this.c(), g = X.res.tgram, s = X.res.tspeak, w = X.res.twrite, R = this.R(C);
    const pass = g.pass && s.pass && w.pass, tries = C.test.tries + 1;
    const failed = s.checks.map((c, i) => c.ok ? -1 : i).filter(i => i >= 0);
    const ek = [...new Set([...(s.rep || []), ...(w.rep || [])])];
    const miss = [...new Set([...(C.test.miss || []), ...failed, ...(g.pass ? [] : [4])])].sort();
    /* phần vận dụng còn thiếu: ưu tiên 1 cấu trúc, rồi các mục chưa dùng đúng */
    const tkMiss = res => {
      if (res.tool.pass) return [];
      const okIds = new Set(res.tool.used.filter(u => u.ok).map(u => u.id)), L = tkList(this.pack).filter(it => !okIds.has(it.id) && (it.t !== 'p' || it.sk === 'S')), need = [];
      if (res.tool.s < TK_SNEED) need.push(...L.filter(it => it.t === 's').slice(0, 1));
      for (const it of L) if (need.length < Math.max(1, TK_NEED - res.tool.n) && !need.includes(it)) need.push(it);
      return need.map(it => it.id);
    };
    const rem = pass ? null : {crit: failed.filter(i => R.crit[i].chk.kind !== 'gram'), g: !g.pass || failed.some(i => R.crit[i].chk.kind === 'gram'), len: !!s.lenFail, tk: tkMiss(s), w: w.pass ? null : {crit: w.checks.map((c, i) => c.ok ? -1 : i).filter(i => i >= 0), len: !!w.lenFail, tk: !w.tool.pass}, ek, done: false};
    const bonus = s.tool.extra.length + w.tool.extra.length;
    const test = {tries, pass, rem, crit: s.checks.map(c => c.ok), wcrit: w.checks.map(c => c.ok), miss, gq: [g.ok, g.n], tool: [s.tool.n, w.tool.n], bonus, ek};
    const allErr = [...s.errors, ...w.errors];
    const C2 = {...C, test, errs: [...C.errs, ...allErr.slice(0, 6).map(errOf)].slice(-12)};
    if (pass) { C2.done = C.done.map((d, i) => i === 3 ? today() : d); C2.step = 4; C2.rp = (C.rp || 0) + 1; }
    X.cardsN = this.addCards(this.cardsFor(3));
    X.eb = await Errbook.log(allErr, 'test');
    try { await this.save(C2); } catch (e) {}
    Store.saveSession({kind: 'unit', d: today(), ts: Date.now(), dur: this.dur(), u: C.u, step: 3, topic: C.topic, rung: C.rung, req: 1, pass, tries, score: s.ok, wscore: w.ok, gq: [g.ok, g.n], tool: [s.tool.n, w.tool.n], bonus,
      ans: {g: X.td.gram.map((_, i) => str(X.ans['t' + i]).slice(0, 200)), s: X.td.qs.map((_, i) => str(X.ans['a' + i]).slice(0, 800)), w: str(X.ans.tw).slice(0, 2000)},
      used: {s: s.tool.used.map(u => u.id + (u.ok ? '' : '✗')), w: w.tool.used.map(u => u.id + (u.ok ? '' : '✗'))}, ...(ek.length ? {rep: ek} : {}), ...(s.band != null ? {band: s.band} : {}), ...(w.band != null ? {wband: w.band} : {})});
    X.view = 'done'; X.pass = pass;
    UI.render(true); Cal.sync();
  },
  async finishDrill() {
    const X = coState();
    await Errbook.drilled(X.ebk);
    Store.saveSession({kind: 'err', d: today(), ts: Date.now(), dur: this.dur(), keys: X.ebk, ...(X.extra ? {extra: 1} : {})});
    X.view = 'done'; X.ebDone = true;
    UI.render(true); Cal.sync();
  },
  async finishRem() {
    const X = coState(), C = this.c();
    try { await this.save({...C, test: {...C.test, rem: {...C.test.rem, done: true}}}); } catch (e) {}
    Store.saveSession({kind: 'unit', d: today(), ts: Date.now(), dur: this.dur(), u: C.u, step: 3, rem: 1, topic: C.topic, rung: C.rung});
    X.view = 'done'; X.remDone = true;
    UI.render(true); Cal.sync();
  },
  async finishUnit() {
    const X = coState(), C = this.c();
    const nextT = CTOPICS.some(t => t.id === X.ans.topic) ? X.ans.topic : this.nextTopic(C);
    let rung = C.rung, rp = C.rp || 0;
    if (rp >= 2 && rung < 3) { rung++; rp = 0; }
    const f = C.f || [];
    const h = {u: C.u, topic: C.topic, rung: C.rung, tries: C.test.tries, w1: f[0]?.wpm || 0, w3: f[2]?.wpm || 0, f1: f[0]?.fill ?? null, f3: f[2]?.fill ?? null, conf: Number(X.ans.conf) || null,
      e: C.errs.slice(-3).map(e => e.why || e.right).filter(Boolean), b: C.test.bonus || 0, d: today()};
    const cp = C.u % 2 === 0 ? this.cpPlan(C) : null;
    const N = this.fresh(C.u + 1, nextT, rung, rp, [...C.hist, h].slice(-30), cp, C.cpl || null);
    try { await this.save(N); } catch (e) {}
    Store.saveSession({kind: 'unit', d: today(), ts: Date.now(), dur: this.dur(), u: C.u, step: 4, req: 1, topic: C.topic, rung: C.rung, ...(h.conf ? {conf: h.conf} : {})});
    X.view = 'done'; X.unitDone = {u: C.u, rungUp: rung > C.rung, rung, cp, topic: nextT};
    UI.render(true); Cal.sync();
  },

  /* ---------------- giao diện ---------------- */
  collect() {
    const X = coState();
    for (const el of $$('#main [data-co]')) { if (el.type === 'radio') { if (el.checked) X.ans[el.dataset.co] = el.value; } else X.ans[el.dataset.co] = el.value; }
  },
  qText(q) { return q.q + (q.bullets?.length ? ' — ' + q.bullets.join('; ') + (q.end ? '; ' + q.end : '') : ''); },
  qHead(q) { return `<div class="cue" style="font-size:20px">${esc(q.q)}</div>${q.bullets?.length ? `<ul class="bul">${q.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>${q.end ? `<p>${esc(q.end)}</p>` : ''}` : ''}`; },
  tag(R, k) { const i = R.keys.indexOf(k); return `<span class="tag k${i}">${esc(k)}</span>`; },
  modelHtml(m, R) { return `<div class="model">${this.qHead(m)}<div class="msents">${m.sents.map(s => `<p>${this.tag(R, s.k)}${esc(s.t)}</p>`).join('')}</div><div class="row">${playBtn(m.sents.map(s => s.t).join(' '), 'en', 'Nghe bài mẫu')}${playBtn(this.qText(m), 'en', 'Nghe câu hỏi')}</div></div>`; },
  fixItem(pre, i, g, m) {
    const X = coState(), key = pre + i;
    return `<div class="q ${m ? (m.ok ? 'right' : 'wrong') : ''}"><div><b>${i + 1}.</b> <span class="bad">${esc(g.wrong)}</span></div><input data-co="${key}" value="${esc(X.ans[key] ?? g.wrong)}" aria-label="Câu ${i + 1} đã sửa" autocomplete="off" autocapitalize="off" spellcheck="false" ${m ? 'readonly' : ''}>${m ? `<p class="${m.ok ? 'ok' : 'bad'}" style="margin:6px 0 0">${m.ok ? '✓ Đúng' : '✗ Câu đúng:'} <b>${esc(g.right)}</b>${g.why ? ` — ${esc(g.why)}` : ''}</p>` : ''}</div>`;
  },
  mcqHtml(pre, list, r) {
    const X = coState();
    return list.map((q, i) => { const key = pre + i, a = X.ans[key], m = r?.[i]; return `<div class="q ${m ? (m.ok ? 'right' : 'wrong') : ''}"><div><b>${i + 1}.</b> ${esc(q.q)}</div><div class="opts">${q.o.map((o, j) => `<label><input type="radio" name="co${key}" value="${j}" data-co="${key}" ${String(a) === String(j) ? 'checked' : ''} ${m ? 'disabled' : ''}><span>${esc(o)}</span></label>`).join('')}</div>${m ? `<p class="${m.ok ? 'ok' : 'bad'}" style="margin:6px 0 0">${m.ok ? '✓ Đúng' : '✗ Đáp án: <b>' + esc(q.o[q.a]) + '</b>'} — ${esc(q.why)}</p>` : ''}</div>`; }).join('');
  },
  qsHtml(r) {
    const X = coState();
    return X.qs.qs.map((q, j) => {
      const key = 'q' + j, a = X.ans[key] || '', m = r?.marks[j];
      let body;
      if (q.type === 'gap') body = `<input data-co="${key}" value="${esc(a)}" ${r ? 'readonly' : ''} aria-label="Đáp án câu ${j + 1}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Đáp án">`;
      else {
        const opts = q.type === 'tfng' ? (q.yn ? ['YES', 'NO', 'NOT GIVEN'] : ['TRUE', 'FALSE', 'NOT GIVEN']).map(o => [o, o]) : q.opts.map((o, x) => [LET[x], o]);
        body = `<div class="opts">${opts.map(([v, t]) => `<label><input type="radio" name="co${key}" value="${v}" data-co="${key}" ${a === v ? 'checked' : ''} ${r ? 'disabled' : ''}><span>${q.type === 'mcq' ? '<b>' + v + '.</b> ' : ''}${esc(t)}</span></label>`).join('')}</div>`;
      }
      return `<div class="q ${m ? (m.right ? 'right' : 'wrong') : ''}"><div><b>${j + 1}.</b> ${esc(q.q)}</div>${body}${m ? `<p class="${m.right ? 'ok' : 'bad'}" style="margin:6px 0 0">${m.right ? '✓ Đúng' : `✗ Đáp án: <b>${esc(q.type === 'gap' ? q.a.join(' / ') : q.a)}</b>`}${q.why ? ` — ${esc(q.why)}` : ''}</p>` : ''}</div>`;
    }).join('');
  },
  judgeHtml(r, gate) {
    const t = r.tool, ok = b => b ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>';
    const cond = gate && t ? `<div class="gate3">
<p>${ok(r.fmt)} <b>Format:</b> ${r.ok}/${r.n} tiêu chí (cần ${Math.ceil(r.n * COPASS)})${r.lenFail ? ' · thiếu độ dài' : ''}</p>
<p>${ok(t.pass)} <b>Vận dụng bộ công cụ:</b> ${t.n} mục dùng đúng, ${t.s} cấu trúc (cần ≥ ${TK_NEED} mục, ≥ ${TK_SNEED} cấu trúc)</p>
<p>${ok(!r.rep.length)} <b>Không lặp lỗi đang sửa:</b> ${r.rep.length ? 'lặp ' + r.rep.map(k => `${esc(ERRK[k].n)} ×${r.hit[k]}`).join(', ') : Object.keys(r.hit || {}).length ? 'có mắc 1 lần (' + Object.keys(r.hit).map(k => esc(ERRK[k].n)).join(', ') + ') — chưa tới mức trượt' : 'sạch'}</p>
${t.extra.length ? `<p>⭐ <b>Điểm cộng sáng tạo +${t.extra.length}</b> <small class="mute">(ghi nhận, không bù được phần thiếu)</small></p>` : ''}</div>` : '';
    const tool = t ? `<h4>Bộ công cụ bạn đã dùng</h4>${t.used.length ? t.used.map(u => `<p>${ok(u.ok)} <span class="chip">${TKT[u.t]}</span> <b>${esc(u.x)}</b> — <i>"${esc(u.q)}"</i>${u.why ? `<br><small class="mute">${esc(u.why)}</small>` : ''}</p>`).join('') : '<p class="bad">Chưa dùng mục nào của bộ công cụ.</p>'}
${t.extra.length ? `<h4>⭐ Điểm cộng: cách diễn đạt hay bạn tự thêm</h4>${t.extra.map(e => `<p class="ok">+ <b>${esc(e.x)}</b> — <i>"${esc(e.q)}"</i>${e.why ? `<br><small class="mute">${esc(e.why)}</small>` : ''}</p>`).join('')}` : ''}` : '';
    return `<div class="card sec"><h3>${gate ? (r.pass ? '<span class="ok">✓ Đạt</span>' : '<span class="bad">✗ Chưa đạt</span>') + ' · ' : ''}${gate && t ? 'đủ 3 điều kiện' : `${r.ok}/${r.n} tiêu chí`}${gate && !t ? ' (cần ' + Math.ceil(r.n * COPASS) + ')' : ''}${r.band != null ? ` · ước lượng band ${r.band.toFixed(1)} (tham khảo)` : ''}</h3>${cond}
${gate && t ? '<h4>Format</h4>' : ''}${r.checks.map(c => `<p>${ok(c.ok)} <b>${esc(c.t)}</b>${c.why ? `<br><small class="mute">${esc(c.why)}</small>` : ''}</p>`).join('')}${r.notes.map(n => `<p class="bad">${esc(n)}</p>`).join('')}
${tool}${r.tip ? `<p><b>Làm tốt hơn:</b> ${esc(r.tip)}</p>` : ''}${r.errors.length ? `<h4>Lỗi cần sửa</h4>${r.errors.map(e => this.errLine(e)).join('')}` : ''}
${r.model ? `<details><summary>Bài mẫu tham khảo</summary><p style="white-space:pre-wrap">${esc(r.model)}</p><div class="row">${playBtn(r.model.slice(0, 1500), 'en', 'Nghe bài mẫu')}</div></details>` : ''}</div>`;
  },
  errLine(e) {
    const w = e.k && e.k !== 'other' && Errbook.watch().includes(e.k);
    return `<p>${e.k && ERRK[e.k] && e.k !== 'other' ? `<span class="chip ${w ? 'bad' : ''}">${esc(ERRK[e.k].n)}${w ? ' · đang sửa' : ''}</span> ` : ''}<span class="bad">✗ ${esc(e.wrong)}</span> → <b class="ok">${esc(e.right)}</b>${e.why ? `<br><small>${esc(e.why)}</small>` : ''}</p>`;
  },
  tkCard(it) {
    if (it.t === 's') return `<div class="q"><div class="row"><b style="flex:1">${esc(it.x)}</b>${it.ex ? playBtn(it.ex, 'en', 'Nghe') : ''}</div><p class="fml">${esc(it.f)}</p>${it.ex ? `<p><i>${esc(it.ex)}</i></p>` : ''}</div>`;
    return `<div class="q"><div class="row"><b style="flex:1">${esc(it.x)}</b>${it.ex ? playBtn(it.ex, 'en', 'Nghe') : ''}</div>${it.f ? `<p class="fml">${esc(it.f)}</p>` : ''}${it.ex ? `<p><i>${esc(it.ex)}</i></p>` : ''}</div>`;
  },

  /* ---- các phần ---- */
  pKhung() {
    const C = this.c(), R = this.R(C), P = this.pack;
    const fw = R.keys.map((k, i) => `<div class="fw"><div class="fwh"><span class="tag k${i}">${k}</span><b>${esc(R.fw[k].n)}</b></div><p>${esc(R.fw[k].vi)}</p><div class="row">${R.fw[k].st.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div></div>`).join('');
    return `<div class="card"><h3>Vì sao học phần này</h3><p>${esc(R.why)}</p><p class="mute">Độ dài cần đạt: ${esc(R.len)}.</p></div>
<div class="card sec"><h3>Khung ${R.keys.join('-')}</h3><div class="fws">${fw}</div></div>
<div class="card sec"><h3>Bài mẫu band 6 · ${esc(this.topic(C.topic).n)}</h3><p class="mute">Mỗi câu có nhãn cho biết nó thuộc phần nào của khung. Bấm "Nghe bài mẫu" rồi đọc to theo 1 lần, để ý chỗ chuyển giữa các phần.</p>${P.models.map(m => this.modelHtml(m, R)).join('')}</div>`;
  },
  pPhrases() {
    const X = coState(), r = X.res.phrases;
    return `<div class="card"><h3>Bộ công cụ 1/3 · Cụm từ áp dụng cao</h3><p class="mute">Mỗi cụm có <b>công thức dùng đúng</b>, nhãn Nói/Viết và chỗ nên dùng. Bấm Nghe → bấm micro và nói lại câu ví dụ (hoặc gõ) để miệng quen. Phần này không chấm đạt/trượt; bài kiểm tra sẽ chấm việc bạn <b>tự dùng được</b> các cụm này. Học xong, các cụm vào thẻ ôn L1.</p>
${this.pack.phrases.map((p, i) => { const m = r?.[i]; return `<div class="q ${m ? (m.pass ? 'right' : '') : ''}"><div class="row"><span class="chip">${p.sk === 'W' ? 'Viết' : 'Nói'}</span><b style="flex:1">${esc(p.x)}</b>${playBtn(p.ex || p.x, 'en', 'Nghe')}</div>${p.f ? `<p class="fml">${esc(p.f)}</p>` : ''}<div class="mute">${esc(p.v)}${p.use ? ' · dùng ở: ' + esc(p.use) : ''}</div>${p.ex ? `<p><i>${esc(p.ex)}</i></p>` : ''}<div class="ansbox">${micBtn('coP' + i, 'en')}<textarea id="coP${i}" data-co="ph${i}" placeholder="Nói lại câu ví dụ…" aria-label="Nói lại cụm ${i + 1}" spellcheck="false">${esc(X.ans['ph' + i] || '')}</textarea></div><p class="hint mute"></p>${m ? `<p class="${m.pass ? 'ok' : 'warn'}" style="margin:6px 0 0">${m.pass ? '✓ Khớp câu mẫu' : '≈ Gần đúng — phần gạch dưới là chỗ khác câu mẫu:'}</p>${m.pass ? '' : `<p class="diff">${m.diff}</p>`}` : ''}</div>`; }).join('')}
<div class="row end"><button class="btn ghost" data-act="coCheck">So với câu mẫu</button></div></div>`;
  },
  pColloc() {
    const X = coState(), r = X.res.colloc, L = arr(this.pack.colloc), qs = this.collocQs();
    return `<div class="card"><h3>Bộ công cụ 2/3 · Collocation (kết hợp từ)</h3><p class="mute">Collocation là những từ người bản xứ luôn đi cùng nhau. Dịch từng chữ từ tiếng Việt sẽ ra cách nói sai (cột ✗) — đây là lỗi giám khảo bắt nhiều nhất ở tiêu chí Lexical Resource.</p>
${L.map(c => `<div class="q"><div class="row"><b class="ok" style="flex:1">✓ ${esc(c.x)}</b>${playBtn(c.ex || c.x, 'en', 'Nghe')}</div><div class="mute">${esc(c.v)}${c.bad ? ` · <span class="bad">✗ không nói: ${esc(c.bad)}</span>` : ''}</div>${c.ex ? `<p><i>${esc(c.ex)}</i></p>` : ''}</div>`).join('')}</div>
${qs.length ? `<div class="card sec"><h3>Chọn cách nói đúng</h3>${this.mcqHtml('k', qs, r)}${r ? `<p><b>${r.filter(m => m.ok).length}/${r.length} câu đúng.</b>${r.filter(m => m.ok).length < r.length ? ' Câu sai: đọc lại ví dụ ở trên.' : ''}</p>` : '<div class="row end"><button class="btn ghost" data-act="coCheck">Kiểm tra</button></div>'}</div>` : ''}`;
  },
  pGram() {
    const G = this.G(), X = coState(), r = X.res.gram, S = arr(this.pack.structs);
    return `<div class="card"><h3>Bộ công cụ 3/3 · Ngữ pháp: ${esc(G.n)}</h3><p>${esc(G.rule)}</p>${G.ex.map(e => `<p><span class="bad">✗ ${esc(e[0])}</span><br><b class="ok">✓ ${esc(e[1])}</b> <small class="mute">— ${esc(e[2])}</small></p>`).join('')}</div>
${S.length ? `<div class="card sec"><h3>Cấu trúc câu áp dụng cao</h3><p class="mute">Học thuộc CÔNG THỨC, không học thuộc câu. Bài kiểm tra cần ít nhất ${TK_SNEED} cấu trúc dùng đúng.</p>${S.map(x => `<div class="q"><div class="row"><b style="flex:1">${esc(x.n)}</b>${x.ex ? playBtn(x.ex, 'en', 'Nghe') : ''}</div><p class="fml">${esc(x.f)}</p><div class="mute">${esc(x.v)}${x.use ? ' · dùng ở: ' + esc(x.use) : ''}</div>${x.ex ? `<p><i>${esc(x.ex)}</i></p>` : ''}</div>`).join('')}</div>` : ''}
<div class="card sec"><h3>Thử sửa 2 câu</h3><p class="mute">Sửa trực tiếp trong ô (câu sai đã điền sẵn).</p>${this.pack.gram.slice(0, 2).map((g, i) => this.fixItem('g', i, g, r?.[i])).join('')}${r ? '' : '<div class="row end"><button class="btn ghost" data-act="coCheck">Kiểm tra</button></div>'}</div>`;
  },
  pTkuse() {
    const X = coState(), r = X.res.tkuse, L = this.tkPick();
    return `<div class="card"><h3>Dùng thử bộ công cụ</h3><p class="mute">Tự đặt 1 câu cho mỗi mục — nói về bản thân bạn hoặc chủ đề "${esc(this.topic(this.c().topic).n)}". Viết câu của CHÍNH BẠN, đừng chép câu ví dụ. AI kiểm tra bạn dùng đúng công thức chưa và sửa lỗi.</p></div>
${L.map((it, i) => { const m = r?.items?.[i]; return `<div class="card sec ${m ? (m.ok ? 'right' : 'wrong') : ''}"><div class="row"><span class="chip">${TKT[it.t]}</span><b style="flex:1">${esc(it.x)}</b></div>${it.f ? `<p class="fml">${esc(it.f)}</p>` : ''}${it.ex ? `<p class="mute"><i>VD: ${esc(it.ex)}</i></p>` : ''}<div class="ansbox">${r ? '' : micBtn('coU' + i, 'en')}<textarea id="coU${i}" data-co="u${i}" placeholder="Câu của bạn…" aria-label="Câu dùng ${esc(it.x)}" spellcheck="false" ${r ? 'readonly' : ''}>${esc(X.ans['u' + i] || '')}</textarea></div><p class="hint mute"></p>${m ? `<p class="${m.ok ? 'ok' : 'bad'}">${m.ok ? '✓ Dùng đúng' : '✗ Chưa đúng'}${m.why ? ' — ' + esc(m.why) : ''}</p>${m.better ? `<p>→ <b>${esc(m.better)}</b></p>` : ''}${m.errors.map(e => this.errLine(e)).join('')}` : ''}</div>`; }).join('')}
${r ? `<p class="sec"><b>${r.ok}/${r.n} câu dùng đúng.</b> ${r.ok < r.n ? 'Câu sai đã vào thẻ ôn. Đọc lại công thức trước khi làm bài kiểm tra.' : 'Tốt — giờ bạn đã tự đặt câu được với bộ công cụ.'}</p>` : ''}${X.err ? `<p class="bad">${esc(X.err)}</p>` : ''}${r ? '' : '<div class="row end" style="margin-top:10px"><button class="btn" data-act="coCheck">Nộp & nhận phản hồi</button></div>'}`;
  },
  pWrite() {
    const W = this.W(), m = this.pack.wmodel;
    return `<div class="card"><h3>Viết · ${esc(W.n)}</h3><p>${esc(W.vi)}</p><ol>${W.frame.map(f => `<li>${esc(f)}</li>`).join('')}</ol></div>
<div class="card sec"><h3>Bài mẫu</h3>${m.chart ? `<h4>${esc(m.chart.title)}</h4>${Chart.svg(m.chart)}<details><summary>Số liệu dạng bảng</summary>${Chart.table(m.chart)}</details>` : ''}<p class="note">${esc(m.prompt)}</p><p style="white-space:pre-wrap;font-size:17px">${esc(m.text)}</p>${m.notes.length ? `<h4>Phân tích bài mẫu</h4>${m.notes.map(n => `<p>• ${esc(n)}</p>`).join('')}` : ''}</div>`;
  },
  pCheck() {
    const X = coState(), r = X.res.check, list = this.concepts();
    return `<div class="card"><p class="mute">5 câu hỏi nhanh để chắc bạn đã nắm bài. Không tính điểm — sai thì đọc giải thích.</p>${this.mcqHtml('c', list, r)}
${r ? `<p><b>${r.filter(m => m.ok).length}/${r.length} câu đúng.</b>${r.filter(m => m.ok).length < 4 ? ' Nên bấm "‹ Quay lại" đọc lại bài giảng trước khi hoàn thành.' : ''}</p>` : '<div class="row end"><button class="btn ghost" data-act="coCheck">Kiểm tra</button></div>'}</div>`;
  },
  pLabel() {
    const R = this.R(), L = this.pack.label, X = coState(), r = X.res.label;
    return `<div class="card"><p class="mute">Chọn nhãn cho từng câu của câu trả lời mẫu: ${R.keys.map(k => `<b>${k}</b> = ${esc(R.fw[k].n)}`).join(' · ')}.</p>${this.qHead(L)}
${L.sents.map((s, i) => { const key = 'l' + i, m = r?.[i]; return `<div class="lab q ${m ? (m.ok ? 'right' : 'wrong') : ''}"><select data-co="${key}" aria-label="Nhãn câu ${i + 1}" ${m ? 'disabled' : ''}><option value="">?</option>${R.keys.map(k => `<option ${X.ans[key] === k ? 'selected' : ''}>${k}</option>`).join('')}</select><span>${esc(s.t)}${m && !m.ok ? ` <b class="bad">→ ${esc(s.k)}</b>` : ''}</span></div>`; }).join('')}
${r ? `<p><b>${r.filter(m => m.ok).length}/${r.length} nhãn đúng.</b> Nhận ra từng phần của khung giúp bạn tự kiểm tra câu trả lời của mình khi nói.</p>` : '<div class="row end"><button class="btn ghost" data-act="coCheck">Kiểm tra</button></div>'}</div>`;
  },
  pGfix() {
    const G = this.G(), X = coState(), r = X.res.gfix;
    return `<div class="card"><h3>Sửa câu · ${esc(G.n)}</h3><p class="mute">${esc(G.rule)}</p>${this.pack.gram.slice(2, 7).map((g, i) => this.fixItem('x', i, g, r?.[i])).join('')}
${r ? `<p><b>${r.filter(m => m.ok).length}/${r.length} câu đúng.</b> Câu sai sẽ thành thẻ ôn.</p>` : '<div class="row end"><button class="btn ghost" data-act="coCheck">Kiểm tra</button></div>'}</div>`;
  },
  pGuided() {
    const R = this.R(), X = coState(), r = X.res.guided;
    return `<div class="card"><p class="mute">Trả lời theo khung, dùng câu mở gợi ý nếu cần (${esc(R.len)}). Bấm micro và NÓI; không có micro thì gõ đúng những gì bạn nói. Cố dùng vài mục trong bộ công cụ. Đây là luyện tập: AI chỉ ra phần nào của khung đã có, mục nào của bộ công cụ bạn đã dùng đúng và sửa lỗi, không chấm đạt/trượt.</p><div class="row">${R.keys.map((k, i) => `<span class="chip"><span class="tag k${i}">${k}</span>${esc(R.fw[k].st[0])}</span>`).join('')}</div></div>
${this.pack.guided.map((q, i) => { const it = r?.items?.[i]; return `<div class="card sec">${this.qHead(q)}<div class="row">${playBtn(this.qText(q), 'en', 'Nghe câu hỏi')}</div>${q.hint ? `<p class="mute">Gợi ý ý: ${esc(q.hint)}</p>` : ''}<div class="ansbox" style="margin-top:8px">${r ? '' : micBtn('coS' + i, 'en')}<textarea id="coS${i}" data-co="s${i}" placeholder="Câu trả lời của bạn…" aria-label="Trả lời câu ${i + 1}" ${r ? 'readonly' : ''}>${esc(X.ans['s' + i] || '')}</textarea></div><p class="hint mute"></p>${it ? `<div class="fb"><div class="row">${R.keys.map((k, j) => `<span class="chip"><span class="tag k${j}">${k}</span>${it.has[k] ? '<span class="ok">✓ có</span>' : '<span class="bad">✗ thiếu</span>'}</span>`).join('')}</div>${it.good ? `<p class="ok">+ ${esc(it.good)}</p>` : ''}${it.tk?.length ? `<p class="ok">Bộ công cụ đã dùng: ${it.tk.map(id => esc(tkList(this.pack).find(x => x.id === id)?.x || id)).join(' · ')}</p>` : ''}${it.fix.map(e => this.errLine(e)).join('')}${it.better ? `<details open><summary>Bản sửa band 6 (giữ ý của bạn)</summary><p>${esc(it.better)}</p><div class="row">${playBtn(it.better, 'en', 'Nghe bản sửa')}</div></details>` : ''}</div>` : ''}</div>`; }).join('')}
${r?.tip ? `<p class="note sec">${esc(r.tip)}</p>` : ''}${X.err ? `<p class="bad">${esc(X.err)}</p>` : ''}${r ? '' : '<div class="row end" style="margin-top:10px"><button class="btn" data-act="coCheck">Nộp & nhận phản hồi</button></div>'}`;
  },
  pQset() {
    const X = coState();
    if (!X.qs) return X.qerr ? `<div class="card"><p class="bad">Chưa soạn được bài: ${esc(X.qerr)}</p><div class="row"><button class="btn" data-act="coQretry">Soạn lại</button></div></div>` : `<div class="card"><p class="skel">Claude đang soạn bài ${X.step === 1 ? 'nghe' : 'đọc'} ngắn cùng chủ đề (thường 15–40 giây)…</p></div>`;
    const d = X.qs, r = X.res.qset;
    const res = r ? `<p><b>${r.ok}/${r.n} câu đúng</b> — phần này để giữ phong độ, không chặn tiến độ. Câu điền sai thành thẻ ôn.</p>` : '<div class="row end"><button class="btn ghost" data-act="coCheck">Kiểm tra</button></div>';
    if (d.sk === 'L') {
      const used = X.plays || 0;
      return `<div class="card"><p class="mute">Đọc trước 5 câu hỏi, rồi nghe (tối đa 2 lần) và trả lời.</p>${d.context ? `<p class="note">${esc(d.context)}</p>` : ''}<div class="row"><button class="btn" data-act="coPlay" ${used >= 2 && !r ? 'disabled' : ''}>${ICON.play}${used ? 'Nghe lại' : 'Nghe'}${r ? '' : ` (còn ${2 - used} lượt)`}</button><button class="btn ghost sm" data-act="stopVoice">Dừng</button></div>
${this.qsHtml(r)}${res}${r ? `<details><summary>Lời bài nghe</summary><div class="passage">${d.script.map(l => `<p><b>${esc(l.sp)}:</b> ${esc(l.t)}</p>`).join('')}</div></details>` : ''}</div>`;
    }
    return `<div class="split"><div class="passage">${d.title ? `<h3>${esc(d.title)}</h3>` : ''}${d.paras.map(p => `<p><b>${esc(p.k)}</b>  ${esc(p.t)}</p>`).join('')}</div><div>${this.qsHtml(r)}${res}</div></div>`;
  },
  pF432() {
    const X = coState(), P = this.pack.f432, n = X.f.length, run = X.fr;
    const rows = X.f.length ? `<div class="card sec"><h3>So sánh các lần nói</h3><div class="scroll"><table><thead><tr><th>Lần</th><th>Thời gian</th><th>Số từ</th><th>Từ/phút</th><th>Ngập ngừng*</th></tr></thead><tbody>${X.f.map((f, i) => `<tr><td>${i + 1}</td><td>${mmss(f.s)} / ${mmss(f.lim)}</td><td>${f.w}</td><td><b>${f.wpm}</b></td><td>${f.fill}</td></tr>`).join('')}</tbody></table></div>
${n >= 3 && X.f[0].wpm ? `<p class="${X.f[2].wpm >= X.f[0].wpm ? 'ok' : 'warn'}"><b>Từ/phút: lần 1 ${X.f[0].wpm} → lần 3 ${X.f[2].wpm} (${X.f[2].wpm >= X.f[0].wpm ? '+' : ''}${Math.round((X.f[2].wpm - X.f[0].wpm) / X.f[0].wpm * 100)}%).</b> ${X.f[2].wpm >= X.f[0].wpm ? 'Nói trôi hơn khi lặp lại — đúng mục tiêu của bài.' : 'Lần 3 chậm hơn: có thể bạn cố thêm ý mới. Lần sau hãy nói lại đúng nội dung cũ, chỉ nhanh hơn.'}</p>` : ''}<p class="mute">* Từ đệm (um, uh, you know…) và từ lặp liền nhau. Nhận dạng giọng nói có thể bỏ bớt từ đệm, nên các con số chỉ để so sánh giữa 3 lần.</p></div>` : '';
    const fb = n >= 1 ? (X.ffbL ? '<div class="card sec"><p class="skel">Đang xem lần 1 để gợi ý sửa…</p></div>' : X.ffb ? `<div class="card sec"><h3>Sửa trước khi nói lần 2</h3>${X.ffb.err ? `<p class="bad">Chưa lấy được phản hồi: ${esc(X.ffb.err)}</p>` : ''}${X.ffb.fix.map(e => this.errLine(e)).join('')}${X.ffb.phrases.length ? `<h4>Cụm nên dùng lại</h4>${X.ffb.phrases.map(p => `<p><b>${esc(p.x)}</b> — ${esc(p.v)}</p>`).join('')}` : ''}${X.ffb.tip ? `<p class="note">${esc(X.ffb.tip)}</p>` : ''}</div>` : '') : '';
    let body = '';
    if (n < 3) {
      const lim = F432[n], left = run ? lim - (Date.now() - run.t0) / 1000 : lim;
      body = `<div class="card sec"><h3>Lần ${n + 1}/3 · ${mmss(lim)}</h3><p class="mute">${n ? 'Nói lại CÙNG nội dung, nhanh và trôi hơn, dùng các chỗ sửa ở trên.' : 'Nói liên tục về đề trên. Bí ý thì chuyển sang gợi ý tiếp theo, đừng dừng lại.'}${run ? '' : ' Bấm bắt đầu: micro tự bật, hết giờ tự dừng.'}</p>
<div class="row"><span class="timer chip" id="coClock">${mmss(left)}</span>${run ? '<button class="btn" data-act="coRoundEnd">Xong lần này</button>' : `<button class="btn" data-act="coRound">${ICON.mic}Bắt đầu nói lần ${n + 1}</button>`}</div>
<div class="ansbox" style="margin-top:8px"><button type="button" class="mic" id="coFm" data-act="mic" data-target="coF" data-lang="en" aria-label="Nói bằng micro" ${run ? '' : 'disabled'}>${ICON.mic}</button><textarea id="coF" data-co="f${n}" placeholder="Lời bạn nói sẽ hiện ở đây (không có micro thì gõ)…" aria-label="Lần nói ${n + 1}" ${run ? '' : 'readonly'}>${esc(X.ans['f' + n] || '')}</textarea></div><p class="hint mute"></p></div>`;
    }
    return `<div class="card"><p class="mute">Kỹ thuật 4/3/2 (Paul Nation), bản rút gọn: nói CÙNG một nội dung 3 lần, thời gian giảm dần 2' → 1'30 → 1'. Thời gian ngắn dần buộc bạn nói trôi hơn, ít ngập ngừng hơn. Sau lần 1, AI sửa lỗi để lần 2–3 nói đúng hơn.</p><div class="cue" style="font-size:20px">${esc(P.q)}</div>${P.notes.map(t => `<p>• ${esc(t)}</p>`).join('')}<div class="row">${playBtn(P.q, 'en', 'Nghe đề')}</div></div>${rows}${fb}${body}`;
  },
  pWpara() {
    const W = this.W(), d = this.pack.wpara, X = coState(), r = X.res.wpara, n = wordsEN(X.ans.w);
    return `<div class="card"><h3>Viết · ${esc(W.n)}</h3>${d.chart ? `<h4>${esc(d.chart.title)}</h4>${Chart.svg(d.chart)}<details><summary>Số liệu dạng bảng</summary>${Chart.table(d.chart)}</details>` : ''}<p style="font-size:17px;white-space:pre-wrap">${esc(d.prompt)}</p>${d.point ? `<p class="note">${esc(d.point)}</p>` : ''}
<details ${r ? '' : 'open'}><summary>Khung và tiêu chí (luyện tập, không chặn tiến độ)</summary><p class="mute">Khung: ${W.frame.map(esc).join(' → ')}</p>${W.checks.map((c, i) => `<p>${i + 1}. ${esc(c)}</p>`).join('')}<p class="mute">Dùng ít nhất ${TK_NEED} mục của bộ công cụ (có 1 cấu trúc) — bài kiểm tra chấm điều này.</p></details>
<textarea data-co="w" id="coW" style="min-height:180px;margin-top:10px" placeholder="Write here…" aria-label="Bài viết" spellcheck="false" ${r ? 'readonly' : ''}>${esc(X.ans.w || '')}</textarea>
<div class="row"><span class="${n >= W.minW ? 'ok' : 'mute'}" id="coWc">${n} / ≥ ${W.minW} từ</span><span class="sp"></span>${r ? '' : '<button class="btn" data-act="coCheck">Nộp & nhận phản hồi</button>'}</div>${X.err ? `<p class="bad">${esc(X.err)}</p>` : ''}</div>${r ? this.judgeHtml(r, false) : ''}`;
  },
  pTgram() {
    const G = this.G(), X = coState(), r = X.res.tgram;
    return `<div class="card"><h3>Phần 1/3 · Ngữ pháp: ${esc(G.n)}</h3><p class="mute">Sửa 5 câu (câu sai đã điền sẵn). Cần đúng ít nhất 4/5.</p>${X.td.gram.map((g, i) => this.fixItem('t', i, g, r?.marks[i])).join('')}
${r ? `<p class="${r.pass ? 'ok' : 'bad'}"><b>${r.ok}/${r.n} câu đúng — ${r.pass ? 'đạt' : 'chưa đạt'}.</b> Kết quả cuối cùng tính sau phần Viết.</p>` : '<div class="row end"><button class="btn" data-act="coCheck">Nộp phần ngữ pháp</button></div>'}</div>`;
  },
  passRule() { return `<details><summary>Cách chấm: đạt khi đủ 3 điều kiện</summary><p>1. <b>Đúng format</b>: đạt ≥ 4/5 tiêu chí bên dưới.</p><p>2. <b>Vận dụng</b>: dùng ĐÚNG và tự nhiên ≥ ${TK_NEED} mục trong bộ công cụ đã học (cụm từ, collocation, cấu trúc), trong đó ≥ ${TK_SNEED} cấu trúc câu. Nhồi nhét gượng ép không tính.</p><p>3. <b>Không lặp lỗi đang sửa</b> (Sổ lỗi) từ 2 lần trở lên.</p><p>⭐ <b>Điểm cộng</b>: mỗi cách diễn đạt hay, đúng mà bạn tự thêm ngoài bộ công cụ (tối đa ${BONUS_MAX}). Điểm cộng được ghi nhận và lưu thành thẻ, nhưng không bù được điều kiện thiếu.</p>`; },
  pTspeak() {
    const C = this.c(), R = this.R(C), X = coState(), r = X.res.tspeak, qs = X.td.qs, n = qs.length, minW = Math.round(R.minW * 0.8);
    /* mỗi màn hình 1 câu: dễ tập trung, nói xong câu này mới sang câu sau (vẫn quay lại sửa được trước khi nộp) */
    const qi = X.qi = clamp(X.qi || 0, 0, n - 1), wc = i => wordsEN(X.ans['a' + i] || '');
    const qCard = (q, i) => `<div class="card sec" id="coQ${i}">${n > 1 ? `<p class="mute">Câu ${i + 1}/${n}</p>` : ''}${this.qHead(q)}<div class="row">${playBtn(this.qText(q), 'en', 'Nghe câu hỏi')}</div><div class="ansbox" style="margin-top:8px">${r ? '' : micBtn('coA' + i, 'en')}<textarea id="coA${i}" data-co="a${i}" placeholder="Câu trả lời của bạn…" aria-label="Trả lời câu ${i + 1}" ${r ? 'readonly' : ''}>${esc(X.ans['a' + i] || '')}</textarea></div>${r ? '' : `<p class="${wc(i) >= minW ? 'ok' : 'mute'}" id="coAc${i}">${wc(i)} / ≥ ${minW} từ</p>`}</div>`;
    return `<div class="card"><h3>Phần 2/3 · Nói: ${esc(R.part)}</h3><p class="mute">Không có gợi ý, không xem bộ công cụ. Bấm micro và nói (không có micro thì gõ đúng những gì bạn nói). ${esc(R.len)}${R.short === 'Part 2' ? '. Có 1 phút ghi chú từ khoá trước khi nói (ô ghi chú không được chấm)' : ''}.</p>
${this.passRule()}${this.testCrit(C).map((c, i) => `<p>${i + 1}. ${esc(c)}</p>`).join('')}</details></div>${r ? '' : ebChecklist()}
${R.short === 'Part 2' && !r ? `<div class="card sec"><label for="coTn">Ghi chú 1 phút (không chấm)</label><textarea id="coTn" data-co="tn" style="min-height:70px">${esc(X.ans.tn || '')}</textarea></div>` : ''}
${r ? qs.map(qCard).join('') : `${n > 1 ? `<div class="qsteps">${qs.map((_, i) => `<button class="chip ${i === qi ? 'on' : ''} ${wc(i) >= minW ? 'done' : ''}" id="coQc${i}" data-act="coQi" data-i="${i}" aria-label="Câu ${i + 1}">${wc(i) >= minW ? '✓ ' : ''}Câu ${i + 1}</button>`).join('')}</div>` : ''}${qCard(qs[qi], qi)}`}
${X.err ? `<p class="bad">${esc(X.err)}</p>` : ''}${r ? this.judgeHtml(r, true) : `<div class="row" style="margin-top:10px">${qi > 0 ? `<button class="btn ghost" data-act="coQi" data-i="${qi - 1}">← Câu ${qi}</button>` : ''}<span class="sp"></span>${qi < n - 1 ? `<button class="btn" data-act="coQi" data-i="${qi + 1}">Câu ${qi + 2} →</button>` : `${n > 1 ? `<span class="mute">${qs.map((_, i) => `Câu ${i + 1}: <span id="coAs${i}">${wc(i)}</span> từ`).join(' · ')}</span>` : ''}<button class="btn" data-act="coCheck">Nộp & chấm</button>`}</div>`}`;
  },
  pTwrite() {
    const W = this.W(), X = coState(), d = X.td.w, r = X.res.twrite, n = wordsEN(X.ans.tw);
    return `<div class="card"><h3>Phần 3/3 · Viết: ${esc(W.n)}</h3><p class="mute">Không xem bộ công cụ. Viết ≥ ${W.minW} từ theo khung đã học.</p>${this.passRule()}<p class="mute">Khung: ${W.frame.map(esc).join(' → ')}</p>${W.checks.map((c, i) => `<p>${i + 1}. ${esc(c)}</p>`).join('')}</details></div>${r ? '' : ebChecklist()}
<div class="card sec">${d.chart ? `<h4>${esc(d.chart.title)}</h4>${Chart.svg(d.chart)}<details><summary>Số liệu dạng bảng</summary>${Chart.table(d.chart)}</details>` : ''}<p style="font-size:17px;white-space:pre-wrap">${esc(d.prompt)}</p>${d.point ? `<p class="note">${esc(d.point)}</p>` : ''}
<textarea data-co="tw" id="coW" style="min-height:200px;margin-top:10px" placeholder="Write here…" aria-label="Bài viết" spellcheck="false" ${r ? 'readonly' : ''}>${esc(X.ans.tw || '')}</textarea>
<div class="row"><span class="${n >= W.minW ? 'ok' : 'mute'}" id="coWc">${n} / ≥ ${W.minW} từ</span><span class="sp"></span>${r ? '' : '<button class="btn" data-act="coCheck">Nộp & chấm</button>'}</div>${X.err ? `<p class="bad">${esc(X.err)}</p>` : ''}</div>${r ? this.judgeHtml(r, true) : ''}`;
  },
  pEdrill() {
    const X = coState(), r = X.res.edrill, E = Errbook.E();
    const grp = (g, gi) => {
      const K = ERRK[g.k], e = E[g.k] || {};
      const fix = g.items.map((it, i) => {
        const key = `e${gi}_${i}`, ok = r?.fix?.[key], tries = X.tries?.[key] || 0;
        return `<div class="q ${ok === true ? 'right' : ok === false ? 'wrong' : ''}" id="rm_${key}"><div><b>${i + 1}.</b> <span class="bad">${esc(it.wrong)}</span>${it.own ? ' <small class="chip">câu của bạn</small>' : ''}</div><input data-co="${key}" value="${esc(X.ans[key] ?? it.wrong)}" aria-label="Câu ${i + 1} đã sửa" autocomplete="off" autocapitalize="off" spellcheck="false" ${ok ? 'readonly' : ''}>${ok === true ? `<p class="ok">✓ ${esc(it.right)}</p>` : ok === false ? `<p class="bad">✗ Chưa đúng${tries >= 2 ? ` — câu đúng: <b>${esc(it.right)}</b>. Gõ lại cho đúng để ghi nhớ.` : it.why ? ' — gợi ý: ' + esc(it.why) : ' — đọc lại quy tắc ở trên.'}</p>` : ''}</div>`;
      }).join('');
      const prod = [0, 1].map(i => {
        const key = `p${gi}_${i}`, m = r?.prod?.[key];
        return `<div class="q ${m ? (m.ok ? 'right' : 'wrong') : ''}" id="rm_${key}"><div class="ansbox">${m?.ok ? '' : micBtn('coE' + key, 'en')}<textarea id="coE${key}" data-co="${key}" placeholder="Câu mới của bạn ${i + 1}…" aria-label="Câu tự đặt ${i + 1}" spellcheck="false" ${m?.ok ? 'readonly' : ''}>${esc(X.ans[key] || '')}</textarea></div>${m ? `<p class="${m.ok ? 'ok' : 'bad'}">${m.ok ? '✓ Đúng' : '✗ Chưa đạt'}${m.why ? ' — ' + esc(m.why) : ''}</p>${!m.ok && m.right ? `<p>→ <b>${esc(m.right)}</b></p>` : ''}` : ''}</div>`;
      }).join('');
      return `<div class="card sec eb"><div class="row"><h3 style="flex:1;margin:0">${esc(K.n)}</h3><span class="chip bad">mắc ${e.n || 0} lỗi ở ${e.ss || 0} bài</span></div>
<p><b>Quy tắc:</b> ${esc(K.r)}</p>${K.ex.filter(x => !g.items.some(it => it.wrong === x[0])).slice(0, 2).map(x => `<p><span class="bad">✗ ${esc(x[0])}</span> → <b class="ok">${esc(x[1])}</b></p>`).join('')}
<h4>A. Sửa lại câu sai (câu của bạn trước)</h4>${fix}
<h4>B. Tự đặt 2 câu mới</h4><p class="note">${esc(K.p)}</p>${prod}</div>`;
    };
    return `<div class="card"><p class="mute">Lỗi lặp đi lặp lại không tự hết khi chỉ đọc lại thẻ: phải tự SỬA và tự VIẾT ĐÚNG. Làm đạt hết các câu dưới đây (sửa và kiểm tra bao nhiêu lần cũng được).${X.extra ? ' Đây là luyện thêm, không bắt buộc.' : ''}</p></div>
${X.ed.map(grp).join('')}${X.err ? `<p class="bad">${esc(X.err)}</p>` : ''}
${r?.all ? '<p class="ok sec"><b>✓ Đã đạt hết phần luyện sửa lỗi.</b></p>' : '<div class="row end" style="margin-top:10px"><button class="btn" data-act="coCheck">Kiểm tra</button></div>'}`;
  },
  pRem() {
    const C = this.c(), R = this.R(C), G = this.G(C), X = coState(), m = X.res.remMarks || {}, P = this.pack;
    const items = this.remItems();
    const box = (it, big) => { const ok = m[it.key]; return `<div class="ansbox" style="margin-top:8px">${ok ? '' : micBtn('coR' + it.key, 'en')}<textarea id="coR${it.key}" data-co="${it.key}" aria-label="Luyện bù" ${big ? 'style="min-height:170px"' : ''} ${ok ? 'readonly' : ''}>${esc(X.ans[it.key] || '')}</textarea></div>${ok === true ? '<p class="ok">✓ Đạt</p>' : ok === false ? `<p class="bad">✗ Chưa đạt — ${esc(this.remWhy(it, X.ans[it.key] || ''))}</p>` : ''}`; };
    const st = it => m[it.key] === true ? 'right' : m[it.key] === false ? 'wrong' : '';
    const crit = items.filter(it => !it.g && !it.tk && !it.w).map(it => {
      const cr = it.ci >= 0 ? R.crit[it.ci] : {t: 'Đủ độ dài: ' + R.len, fix: `Câu trả lời quá ngắn thì giám khảo không có gì để chấm. Đi đủ từng phần của khung ${R.keys.join('-')}: mỗi phần ít nhất 1 câu, nói chậm cũng được.`};
      const key = it.ci >= 0 ? R.keys[it.ci] : null, ex = key ? [...new Map(P.models.flatMap(md => md.sents.filter(s => s.k === key)).map(s => [s.t, s])).values()].slice(0, 2) : [];
      return `<div class="card sec"><h3>Phần còn thiếu: ${esc(cr.t)}</h3><p>${esc(cr.fix)}</p>${ex.length ? `<p class="mute">Trong bài mẫu:</p>${ex.map(s => `<p>${this.tag(R, s.k)}${esc(s.t)}</p>`).join('')}` : ''}
<div class="q ${st(it)}" id="rm_${it.key}">${this.qHead(it.q)}<p class="note">${esc(it.task)}</p>${box(it)}</div></div>`;
    }).join('');
    const tki = items.filter(it => it.tk);
    const tk = tki.length ? `<div class="card sec"><h3>Vận dụng bộ công cụ</h3><p>Bài Nói chưa dùng đủ bộ công cụ (cần ≥ ${TK_NEED} mục đúng, có ≥ ${TK_SNEED} cấu trúc). Học lại từng mục rồi trả lời câu hỏi có dùng mục đó.</p>${tki.map(it => `${this.tkCard(it.tk)}<div class="q ${st(it)}" id="rm_${it.key}">${this.qHead(it.q)}<p class="note">${esc(it.task)}</p>${box(it)}</div>`).join('')}</div>` : '';
    const wi = items.find(it => it.w), W = this.W(C), wr = C.test.rem?.w;
    const wsec = wi ? `<div class="card sec"><h3>Viết: ${esc(W.n)}</h3>${wr?.crit?.length ? `<p class="bad">Tiêu chí format còn thiếu:</p>${wr.crit.map(i => `<p>• ${esc(W.checks[i] || '')}</p>`).join('')}` : ''}${wr?.tk ? '<p class="bad">Chưa vận dụng đủ bộ công cụ.</p>' : ''}${wr?.len ? `<p class="bad">Chưa đủ ${W.minW} từ.</p>` : ''}<p class="mute">Khung: ${W.frame.map(esc).join(' → ')}</p>
<details><summary>Bộ công cụ (xem để dùng)</summary>${tkList(P).map(t => `<p><span class="chip">${TKT[t.t]}</span> <b>${esc(t.x)}</b>${t.f ? ' — ' + esc(t.f) : ''}</p>`).join('')}</details>
<div class="q ${st(wi)}" id="rm_${wi.key}"><p style="white-space:pre-wrap">${esc(wi.q.q)}</p><p class="note">${esc(wi.task)}</p>${box(wi, true)}</div></div>` : '';
    const ei = items.filter(it => it.g && it.ek), eks = [...new Set(ei.map(it => it.ek))];
    const fixRow = (it, i) => { const ok = m[it.key], n = X.tries?.[it.key] || 0; return `<div class="q ${st(it)}" id="rm_${it.key}"><div><b>${i + 1}.</b> <span class="bad">${esc(it.g.wrong)}</span></div><input data-co="${it.key}" value="${esc(X.ans[it.key] ?? it.g.wrong)}" aria-label="Câu đã sửa" autocomplete="off" spellcheck="false" ${ok ? 'readonly' : ''}>${ok === true ? `<p class="ok">✓ ${esc(it.g.right)}</p>` : ok === false ? (n >= 2 ? `<p class="bad">✗ Chưa đúng — câu đúng: <b>${esc(it.g.right)}</b>${it.g.why ? ' (' + esc(it.g.why) + ')' : ''}. Gõ lại đúng câu này để ghi nhớ.</p>` : `<p class="bad">✗ Chưa đúng — gợi ý: ${esc(it.g.why || 'xem lại quy tắc ở trên')}${n ? ' · sai thêm 1 lần nữa app sẽ hiện câu đúng' : ''}</p>`) : ''}</div>`; };
    const esec = eks.map(k => `<div class="card sec eb"><h3>Lỗi lặp trong bài: ${esc(ERRK[k].n)}</h3><p>${esc(ERRK[k].r)}</p>${ei.filter(it => it.ek === k).map(fixRow).join('')}</div>`).join('');
    const gi = items.filter(it => it.g && !it.ek);
    const gram = gi.length ? `<div class="card sec"><h3>Ngữ pháp: ${esc(G.n)}</h3><p>${esc(G.rule)}</p>${G.ex.slice(0, 2).map(e => `<p><span class="bad">✗ ${esc(e[0])}</span> → <b class="ok">${esc(e[1])}</b></p>`).join('')}
${gi.map(fixRow).join('')}</div>` : '';
    const checked = Object.keys(m).length > 0, okN = items.filter(it => m[it.key] === true).length, left = items.filter(it => m[it.key] !== true);
    const mins = Math.max(5, Math.round(items.reduce((a, it) => a + (it.w ? 6 : it.g ? 0.5 : 1.5), 0)));
    const prog = `<div class="remprog"><div class="hb"><span>Tiến độ</span><span class="tr"><i style="width:${Math.round(okN / items.length * 100)}%;background:var(--ok)"></i></span><span>${okN}/${items.length}</span></div>`;
    const leftList = (title) => `${prog}<p><b>${title}</b></p><div class="remleft">${left.map(it => `<button class="chip ${m[it.key] === false ? 'bad' : ''}" data-act="coJump" data-k="rm_${it.key}">${m[it.key] === false ? '✗ ' : '○ '}${esc(this.remLabel(it))}</button>`).join('')}</div></div>`;
    return `<div class="card"><h3>Học bù · ${items.length} mục (~${mins} phút) · sau lần kiểm tra ${C.test.tries}</h3><p class="mute">Chỉ học lại đúng phần còn thiếu ở lần kiểm tra vừa rồi. Phải đạt <b>tất cả ${items.length} mục</b> dưới đây (sửa và kiểm tra bao nhiêu lần cũng được) thì mới mở bài kiểm tra mới.</p>${X.res.rem ? '' : leftList(checked ? `Còn ${left.length} mục chưa đạt (bấm để nhảy tới):` : 'Các mục cần làm (bấm để nhảy tới):')}</div>${crit}${tk}${wsec}${esec}${gram}
${X.res.rem ? '<p class="ok sec"><b>✓ Đã đạt hết phần học bù.</b> Bấm "Xong học bù" để mở bài kiểm tra mới.</p>' : `<div class="card sec">${checked ? leftList(`Còn ${left.length}/${items.length} mục chưa đạt — kéo lên làm tiếp rồi bấm Kiểm tra:`) : ''}<div class="row end" style="margin-top:10px"><button class="btn" data-act="coCheck">Kiểm tra</button></div></div>`}`;
  },
  remLabel(it) {
    if (it.g && it.ek) return `Lỗi lặp (${ERRK[it.ek]?.n || it.ek}): ${it.g.wrong}`;
    if (it.g) return 'Ngữ pháp: ' + it.g.wrong;
    if (it.tk) return 'Bộ công cụ: ' + it.tk.x;
    if (it.w) return 'Viết lại 1 đoạn';
    const R = this.R(); return 'Nói: ' + (it.ci >= 0 ? R.crit[it.ci]?.t : 'đủ độ dài');
  },
  /* lý do cụ thể khi 1 mục học bù chưa đạt (kiểm tra tại máy) */
  remWhy(it, a) {
    const n = wordsEN(a), W = this.W();
    if (it.tk) {
      if (n < 8) return `mới ${n} từ, cần ít nhất 8 từ.`;
      if (it.tk.t === 's') return `chưa thấy cấu trúc "${it.tk.x}" — câu cần có: ${arr(it.tk.kw).map(k => '"' + k + '"').join(' + ')}.`;
      return `chưa thấy "${it.tk.x}" trong câu — dùng đúng như công thức ở trên.`;
    }
    if (it.w) {
      const hit = tkList(this.pack).filter(t => tkHit(t, a));
      if (n < W.minW) return `mới ${n}/${W.minW} từ.`;
      return `mới dùng ${hit.length} mục của bộ công cụ${hit.length ? ' (' + hit.map(t => t.x).join(', ') + ')' : ''}, cần ít nhất 2 — mở "Bộ công cụ" ở trên để chọn.`;
    }
    const c = it.chk || {};
    if (c.kind === 'len' || (c.min && n < c.min)) return `mới ${n}/${c.min} từ.`;
    if (c.kind === 'short') return 'câu cần 3–15 từ.';
    return 'chưa thấy phần này trong câu trả lời — làm theo hướng dẫn in đậm ở trên của mục này.';
  },
  pReview() {
    const C = this.c(), R = this.R(C), X = coState(), prev = C.hist[C.hist.length - 1], f = C.f || [];
    const nextT = X.ans.topic || this.nextTopic(C), up = (C.rp || 0) >= 2 && C.rung < 3, nr = up ? C.rung + 1 : C.rung;
    const kpi = (b, s) => `<div class="kpi"><b>${b}</b><span>${s}</span></div>`;
    const fluency = f.length >= 3 && f[0].wpm ? kpi(`${f[0].wpm} → ${f[2].wpm}`, 'từ/phút lần 1 → lần 3 (nói 4/3/2)') : kpi('—', 'chưa có số liệu nói 4/3/2');
    const cmp = prev ? `<p>So với Unit ${prev.u} (${esc(this.topic(prev.topic).n)}): kiểm tra nhỏ đạt sau <b>${prev.tries}</b> lần → unit này <b>${C.test.tries}</b> lần${prev.w3 && f[2]?.wpm ? `; tốc độ nói lần 3: <b>${prev.w3} → ${f[2].wpm}</b> từ/phút` : ''}.${prev.e?.length ? ` Lỗi hay gặp ở unit trước: ${prev.e.map(esc).join('; ')}.` : ''}</p>` : '<p class="mute">Đây là unit đầu tiên — từ unit sau sẽ có so sánh.</p>';
    const errs = C.errs.filter((e, i, a) => a.findIndex(x => x.right === e.right) === i).slice(-6);
    const miss = C.test.miss || [];
    return `<div class="card"><h3>Kết quả Unit ${C.u} · ${esc(this.topic(C.topic).n)}</h3><div class="kpis">${kpi(C.test.tries ? C.test.tries + ' lần' : '—', 'số lần làm kiểm tra nhỏ đến khi đạt')}${fluency}${kpi((C.rp || 0) + '/2', 'lần đạt ở nấc ' + esc(R.short))}${kpi('+' + (C.test.bonus || 0), 'điểm cộng sáng tạo ở lần kiểm tra đạt')}</div>${cmp}
<h4>Tiêu chí phần Nói</h4>${R.crit.map((c, i) => `<p>${miss.includes(i) ? '<span class="warn">↻</span>' : '<span class="ok">✓</span>'} ${esc(c.t)}${miss.includes(i) ? ' <small class="mute">— từng phải học bù, đã đạt</small>' : ''}</p>`).join('')}
${errs.length ? `<h4>Lỗi bạn mắc trong unit này (đã vào thẻ ôn và Sổ lỗi)</h4>${errs.map(e => this.errLine(e)).join('')}` : ''}${Errbook.watch().length ? `<p class="mute">Sổ lỗi đang theo dõi: ${Errbook.watch().map(k => esc(ERRK[k].n)).join(', ')}. <a href="#so-loi">Mở Sổ lỗi</a></p>` : ''}</div>
<div class="card sec"><h3>Tự đánh giá</h3><p>Bạn tự tin nói về chủ đề "${esc(this.topic(C.topic).n)}" ở mức nào?</p><div class="row">${[1, 2, 3, 4, 5].map(v => `<button class="chip ${String(X.ans.conf) === String(v) ? 'on' : ''}" data-act="coConf" data-v="${v}">${v} · ${['rất ít', 'ít', 'tạm được', 'khá', 'rất tự tin'][v - 1]}</button>`).join('')}</div></div>
<div class="card sec"><h3>Unit ${C.u + 1}: chọn chủ đề</h3><div class="row">${CTOPICS.map(t => `<button class="chip ${t.id === nextT ? 'on' : ''}" data-act="coTopic" data-v="${t.id}">${C.hist.some(h => h.topic === t.id) || t.id === C.topic ? '✓ ' : ''}${esc(t.n)}</button>`).join('')}</div>
<p style="margin-top:10px">Unit ${C.u + 1}: <b>${esc(RUNGS[nr].n)}</b>${up ? ' <span class="chip lv5">lên nấc mới</span>' : ''} · ngữ pháp: ${esc(GRAM[C.u % GRAM.length].n)} · viết: ${esc(WSK[C.u % WSK.length].n)}.</p>
${C.u % 2 === 0 ? '<p class="note">Trước Unit ' + (C.u + 1) + ' có bài đo định kỳ (Nói + 1 kỹ năng khác, như thi thật) để đo band và tính cổng giai đoạn.</p>' : ''}
<div class="row end"><button class="btn" data-act="coFinishUnit">Hoàn thành Unit ${C.u} ›</button></div></div>`;
  },
  part() {
    const p = coState().parts[coState().pi];
    return ({khung: this.pKhung, phrases: this.pPhrases, colloc: this.pColloc, gram: this.pGram, write: this.pWrite, check: this.pCheck, label: this.pLabel, gfix: this.pGfix, tkuse: this.pTkuse, guided: this.pGuided, qset: this.pQset, f432: this.pF432, wpara: this.pWpara, tgram: this.pTgram, tspeak: this.pTspeak, twrite: this.pTwrite, rem: this.pRem, edrill: this.pEdrill, review: this.pReview})[p].call(this);
  },
  readOnly(p) { return ['khung', 'phrases', 'gram', 'write'].includes(p) || (p === 'colloc' && coState().lesson); },
  partReady(p) { const X = coState(); if (this.readOnly(p)) return true; if (p === 'f432') return X.f.length >= 3; if (p === 'rem') return !!X.res.rem?.all; if (p === 'edrill') return !!X.res.edrill?.all; if (p === 'review') return false; return !!X.res[p] || !!X.skip[p]; },
  hdr(C) { return `${this.topic(C?.topic).n} · ${this.R(C).n} · ngữ pháp: ${this.G(C).n} · viết: ${this.W(C).n}`; },
  head() {
    const X = coState(), C = this.c();
    const title = X.ebk ? 'Sửa lỗi lặp' : X.lesson ? `Xem lại bài giảng · Unit ${X.u}` : X.tk ? `Unit ${X.u} · Học bộ công cụ` : X.rem ? `Unit ${X.u} · Học bù` : `Unit ${X.u} · Bước ${X.step + 1}: ${CSTEPS[X.step].n}`;
    const bar = X.parts.length > 1 ? `<div class="lsteps">${X.parts.map((p, i) => `<span class="${i === X.pi && X.view !== 'done' ? 'on' : i < X.pi || X.view === 'done' ? 'done' : ''}">${i + 1}. ${esc(p === 'qset' ? (X.step === 1 ? 'Nghe' : 'Đọc') : PART_N[p])}${i < X.pi || X.view === 'done' ? ' ✓' : ''}</span>`).join('')}</div>` : '';
    return `<div class="row" style="margin-bottom:6px"><h1 style="flex:1;margin:0">${esc(title)}</h1>${X.view !== 'done' ? '<button class="btn ghost sm" data-act="coQuit">Dừng</button>' : ''}</div>
<p class="mute" style="margin:0 0 6px">${esc(X.hdr || this.hdr(C))}</p>${bar}`;
  },
  navHtml() {
    const X = coState(), p = X.parts[X.pi], last = X.pi === X.parts.length - 1, ready = this.partReady(p);
    if (p === 'review' || ((p === 'rem' || p === 'edrill') && !ready)) return '';
    const np = X.parts[X.pi + 1], nn = np === 'qset' ? (X.step === 1 ? 'Nghe' : 'Đọc') : PART_N[np];
    const label = last ? (X.lesson ? 'Đóng bài giảng' : X.tk ? 'Hoàn thành bài học bộ công cụ' : p === 'twrite' ? 'Xem kết quả kiểm tra' : p === 'rem' ? 'Xong học bù' : p === 'edrill' ? 'Xong luyện sửa lỗi' : `Hoàn thành bước ${X.step + 1}`) : `Tiếp: ${nn} ›`;
    const canSkip = !ready && !['tgram', 'tspeak', 'twrite', 'rem', 'edrill'].includes(p) && !(X.tk && p === 'tkuse');
    return `<div class="row" style="margin-top:16px">${X.pi && !X.fr ? '<button class="btn ghost sm" data-act="coPrev">‹ Quay lại</button>' : ''}<span class="sp"></span>${canSkip ? '<button class="btn ghost sm" data-act="coSkip">Bỏ qua phần này</button>' : ''}<button class="btn" data-act="coNext" ${ready ? '' : 'disabled'}>${esc(label)}</button></div>`;
  },
  doneHtml() {
    const X = coState(), C = this.c(), m = Exam.minsToday(), min = Exam.dayMin();
    const mins = `<p class="mute">Hôm nay đã học ${m}/${min} phút tối thiểu${m >= min ? ' ✓' : ''}.</p>`;
    const cards = X.cardsN ? `<p class="mute">✓ ${X.cardsN} thẻ (cụm từ, lỗi sai) đã vào lịch ôn L1 ngày ${fmtD(addDays(today(), 3))} và Google Calendar.</p>` : '';
    let body, btns;
    const ebLine = X.eb?.fresh && (X.eb.fresh.length || X.eb.relapse.length) ? `<p class="bad"><b>Sổ lỗi:</b> ${[...X.eb.fresh.map(k => `"${esc(ERRK[k].n)}" đã lặp ở ≥ 2 bài → bắt buộc luyện sửa`), ...X.eb.relapse.map(k => `"${esc(ERRK[k].n)}" tái phạm sau khi đã sửa → quay lại bắt buộc`)].join('; ')}. Bài luyện ~3 phút sẽ hiện trước bài mới.</p>` : '';
    const nx0 = this.next(C), goNext = nx0 && nx0.kind !== 'cp' ? `<button class="btn" data-act="coGo">Tiếp: ${esc(nx0.n)}</button>` : '';
    if (X.ebDone) {
      const E = Errbook.E();
      body = `<div class="card"><h3 class="ok">✓ Xong luyện sửa lỗi</h3>${X.ebk.map(k => { const e = E[k] || {}, days = new Set(e.dd || []).size; return e.s === 'ok' ? `<p class="ok"><b>${esc(ERRK[k].n)}: ✓ đã sửa xong.</b> Nếu mắc lại sẽ quay về bắt buộc.</p>` : `<p><b>${esc(ERRK[k].n)}</b>: luyện đạt ${Math.min(2, days)}/2 ngày · bài nói/viết sạch liền sau ${Math.min(2, e.cl || 0)}/2. ${days < 2 ? 'Mai luyện tiếp 1 lần nữa.' : 'Giờ chỉ cần 2 bài nói/viết tới không mắc lại.'}</p>`; }).join('')}<p class="mute">Lỗi tính là đã sửa khi luyện đạt ở 2 ngày khác nhau và 2 bài nói/viết sau đó không mắc lại — vì nhớ quy tắc chưa đủ, phải tự dùng đúng khi nói/viết thật.</p>${mins}</div>`;
      btns = `${X.extra ? '' : goNext}<button class="btn ghost" data-act="go" data-to="so-loi">Về Sổ lỗi</button><button class="btn ghost" data-act="go" data-to="hom-nay">Về Hôm nay</button>`;
    } else if (X.tkDone) {
      const r = X.res.tkuse;
      body = `<div class="card"><h3 class="ok">✓ Xong bộ công cụ Unit ${C.u}</h3>${r ? `<p>Dùng thử: <b>${r.ok}/${r.n}</b> câu dùng đúng.</p>` : ''}<p>Từ giờ bài kiểm tra (Ngữ pháp + Nói + Viết) chấm 3 điều kiện cho mỗi phần Nói/Viết: <b>đúng format</b>, <b>vận dụng ≥ ${TK_NEED} mục của bộ công cụ (≥ ${TK_SNEED} cấu trúc)</b>, <b>không lặp lỗi đang sửa</b>. Cách diễn đạt hay ngoài bộ công cụ được điểm cộng.</p>${ebLine}${cards}${mins}</div>`;
      btns = `${goNext}<button class="btn ghost" data-act="go" data-to="hom-nay">Về Hôm nay</button>`;
    } else if (X.unitDone) {
      const U = X.unitDone;
      body = `<div class="row"><span class="verdict pass">XONG UNIT ${U.u}</span></div><div class="card sec"><h3>Tiếp theo</h3>${U.rungUp ? `<p class="ok"><b>Lên nấc mới: ${esc(RUNGS[U.rung].n)}.</b> Bạn đã đạt kiểm tra nhỏ ở 2 unit của nấc trước.</p>` : ''}
<p>Unit ${U.u + 1}: <b>${esc(this.topic(U.topic).n)}</b> · ${esc(RUNGS[U.rung].n)}.</p>${U.cp ? `<p class="note">Trước khi vào Unit ${U.u + 1}: <b>bài đo định kỳ</b> gồm ${U.cp.parts.map(t => esc(Exam.taskName('ielts', t))).join(' + ')} (đề như thi thật, mỗi phần 1 buổi). Chỉ để đo band và tính cổng giai đoạn — không tạo bài nợ.</p>` : ''}${mins}</div>`;
      btns = `<button class="btn" data-act="go" data-to="hom-nay">Về Hôm nay</button>`;
    } else if (X.remDone) {
      body = `<div class="card"><h3 class="ok">✓ Xong học bù</h3><p>Giờ làm bài kiểm tra mới (câu hỏi khác) — ngay bây giờ hoặc lúc khác trong ngày, không giới hạn số lần.</p>${mins}</div>`;
      btns = `<button class="btn" data-act="coGo">Kiểm tra lại ngay</button><button class="btn ghost" data-act="go" data-to="hom-nay">Về Hôm nay</button>`;
    } else if (X.step === 3) {
      const g = X.res.tgram, s = X.res.tspeak, w = X.res.twrite, R = this.R(C), W = this.W(C), T = Math.round(COPASS * 100);
      const bar = (name, ok, n, pass) => `<div class="hb"><span>${name}</span><span class="tr"><i style="width:${Math.round(ok / n * 100)}%;background:${pass ? 'var(--ok)' : 'var(--bad)'}"></i><b class="tgt" style="left:${T}%"></b></span><span>${ok}/${n}</span></div>`;
      const tbar = (name, t) => `<div class="hb"><span>${name}</span><span class="tr"><i style="width:${Math.min(100, Math.round(t.n / TK_NEED * 100))}%;background:${t.pass ? 'var(--ok)' : 'var(--bad)'}"></i><b class="tgt" style="left:99%"></b></span><span>${t.n}/${TK_NEED}</span></div>`;
      const yn = b => b ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>';
      const row = (n, r) => `<tr><td>${n}</td><td>${yn(r.fmt)} ${r.ok}/${r.n}</td><td>${yn(r.tool.pass)} ${r.tool.n} mục · ${r.tool.s} cấu trúc</td><td>${yn(!r.rep.length)} ${r.rep.length ? r.rep.map(k => esc(ERRK[k].n)).join(', ') : 'sạch'}</td><td>${r.tool.extra.length ? '⭐ +' + r.tool.extra.length : '—'}</td><td><b class="${r.pass ? 'ok' : 'bad'}">${r.pass ? 'Đạt' : 'Chưa'}</b></td></tr>`;
      const bonus = s.tool.extra.length + w.tool.extra.length;
      const dir = [];
      if (!g.pass) dir.push(`Ngữ pháp: ${esc(this.G(C).n)} (${g.ok}/${g.n}, cần 4)`);
      s.checks.filter(c => !c.ok).forEach(c => dir.push('Nói — format: ' + esc(c.t)));
      if (!s.tool.pass) dir.push(`Nói — vận dụng: mới dùng đúng ${s.tool.n} mục, ${s.tool.s} cấu trúc → học bù từng mục còn thiếu`);
      w.checks.filter(c => !c.ok).forEach(c => dir.push('Viết — format: ' + esc(c.t)));
      if (w.lenFail) dir.push(`Viết — chưa đủ ${W.minW} từ`);
      if (!w.tool.pass) dir.push(`Viết — vận dụng: mới dùng đúng ${w.tool.n} mục, ${w.tool.s} cấu trúc`);
      [...new Set([...s.rep, ...w.rep])].forEach(k => dir.push(`Lỗi lặp: ${esc(ERRK[k].n)} — sửa lại các câu sai trong phần học bù`));
      body = `<div class="row"><span class="verdict ${X.pass ? 'pass' : 'fail'}">${X.pass ? 'ĐẠT' : 'CHƯA ĐẠT'}</span><span class="mute">cả 3 phần phải đạt</span>${bonus ? `<span class="chip ok">⭐ Điểm cộng sáng tạo +${bonus}</span>` : ''}</div>
<div class="hbars" style="margin:12px 0">${bar('Ngữ pháp', g.ok, g.n, g.pass)}${bar('Nói · format', s.ok, s.n, s.fmt)}${tbar('Nói · vận dụng', s.tool)}${bar('Viết · format', w.ok, w.n, w.fmt)}${tbar('Viết · vận dụng', w.tool)}</div>
<div class="card sec"><div class="scroll"><table><thead><tr><th>Phần</th><th>Format</th><th>Vận dụng bộ công cụ</th><th>Lỗi đang sửa</th><th>Điểm cộng</th><th>Kết quả</th></tr></thead><tbody><tr><td>Ngữ pháp</td><td>${yn(g.pass)} ${g.ok}/${g.n}</td><td>—</td><td>—</td><td>—</td><td><b class="${g.pass ? 'ok' : 'bad'}">${g.pass ? 'Đạt' : 'Chưa'}</b></td></tr>${row('Nói', s)}${row('Viết', w)}</tbody></table></div>
${bonus ? `<p class="ok">⭐ Cách diễn đạt hay bạn tự thêm (đã lưu thành thẻ): ${[...s.tool.extra, ...w.tool.extra].map(e => '<b>' + esc(e.x) + '</b>').join(' · ')}</p>` : ''}</div>
<div class="card sec"><h3>Phương hướng</h3>${X.pass ? `<p class="ok">Đạt bài kiểm tra Unit ${C.u}. Nấc ${esc(R.short)}: ${C.rp}/2 lần đạt${C.rp >= 2 && C.rung < 3 ? ' — unit sau lên nấc mới' : ''}. Bước cuối: Đánh giá unit (~5 phút).</p>${bonus ? '' : '<p class="mute">Lần sau thử thêm 1–2 cách diễn đạt của riêng bạn (collocation, cụm hay) để có điểm cộng — đó là phần đưa bạn lên band cao hơn.</p>'}` : `<p class="bad"><b>Chưa đạt — chưa sang bước Đánh giá.</b> Việc tiếp theo: học bù đúng phần còn thiếu dưới đây, rồi kiểm tra lại với đề mới. Không giới hạn số lần; làm ngay hoặc lúc khác.</p>${dir.map(d => `<p>• ${d}</p>`).join('')}${bonus ? '<p class="mute">Điểm cộng vẫn được ghi nhận, nhưng không bù được phần thiếu.</p>' : ''}${C.test.tries >= 3 ? '<p class="mute">Đã thử nhiều lần: nghỉ 10–15 phút, mở "Xem lại bài giảng" đọc lại bộ công cụ, rồi làm tiếp thường hiệu quả hơn làm liên tục.</p>' : ''}`}${ebLine}${cards}${mins}</div>`;
      btns = X.pass ? `<button class="btn" data-act="coGo">${nx0?.kind === 'err' ? 'Tiếp: ' + esc(nx0.n) : 'Tiếp: Đánh giá unit'}</button><button class="btn ghost" data-act="go" data-to="hom-nay">Về Hôm nay</button>` : `<button class="btn" data-act="coGo">${nx0?.kind === 'err' ? 'Tiếp: sửa lỗi lặp → học bù' : 'Học bù ngay'}</button><button class="btn ghost" data-act="go" data-to="hom-nay">Về Hôm nay</button>`;
    } else {
      const nx = this.next(C);
      body = `<div class="card"><h3 class="ok">✓ Xong bước ${X.step + 1}: ${esc(CSTEPS[X.step].n)}</h3>${ebLine}${cards}${mins}<p>Khuyên: 1 bước mỗi ngày để kịp củng cố trí nhớ. Muốn học tiếp ngay vẫn được.</p></div>`;
      btns = `${nx && nx.kind !== 'cp' ? `<button class="btn" data-act="coGo">${nx.kind === 'err' ? 'Tiếp: ' + esc(nx.n) + ' (bắt buộc)' : `Học tiếp: ${esc(CSTEPS[nx.step]?.n || nx.n)} (không bắt buộc)`}</button>` : ''}<button class="btn ghost" data-act="go" data-to="hom-nay">Về Hôm nay</button><button class="btn ghost" data-act="go" data-to="on-tap">Ôn thẻ</button>`;
    }
    return `<div class="rv">${this.head()}${body}<div class="row" style="margin-top:14px">${btns}</div></div>`;
  },
  html() {
    const X = coState();
    if (!this.c()) { UI.state.co = {view: null}; return '<p class="skel">Đang chuẩn bị lộ trình…</p>'; }
    if (X.view === 'gen') {
      const what = {pack: `Claude đang soạn bài học Unit ${X.u}: bài mẫu, bộ công cụ (cụm từ, collocation, cấu trúc câu), câu luyện và bài kiểm tra (thường 30–90 giây)…`, retest: 'Claude đang soạn bài kiểm tra mới…'}[X.genWhat] || 'Đang soạn…';
      if (X.err) return `<div class="rv">${this.head()}<p class="bad">${esc(X.err)}</p><div class="row"><button class="btn" data-act="coRegen">Soạn lại</button><button class="btn ghost" data-act="coQuit">Huỷ</button></div></div>`;
      return `<div class="rv">${this.head()}<p class="skel" id="coProg">${esc(what)}</p></div>`;
    }
    if (X.view === 'grading') return `<div class="rv">${this.head()}<p class="skel">Đang chấm và nhận xét (thường 10–40 giây)…</p></div>`;
    if (X.view === 'done') return this.doneHtml();
    const p = X.parts[X.pi];
    return `<div class="rv ${p === 'qset' && X.step === 2 ? 'wide' : ''}">${this.head()}${this.part()}${this.navHtml()}</div>`;
  },
  after() {
    const X = coState(), main = $('#main');
    if (X.view !== 'run') return;
    main.oninput = e => {
      const el = e.target; if (!el.dataset?.co) return;
      X.ans[el.dataset.co] = el.value;
      if (/^coA\d+$/.test(el.id)) {
        const i = Number(el.id.slice(3)), c = $('#coAc' + i), ch = $('#coQc' + i), sm = $('#coAs' + i), m = Math.round(this.R().minW * 0.8), n = wordsEN(el.value);
        if (c) { c.textContent = `${n} / ≥ ${m} từ`; c.className = n >= m ? 'ok' : 'mute'; }
        if (ch) { ch.classList.toggle('done', n >= m); ch.textContent = (n >= m ? '✓ ' : '') + 'Câu ' + (i + 1); }
        if (sm) sm.textContent = n;
      }
      if (el.id === 'coW') { const c = $('#coWc'), W = this.W(), n = wordsEN(el.value); if (c) { c.textContent = `${n} / ≥ ${W.minW} từ`; c.className = n >= W.minW ? 'ok' : 'mute'; } }
    };
    main.onchange = e => { const el = e.target; if (el.dataset?.co && (el.type === 'radio' || el.tagName === 'SELECT')) X.ans[el.dataset.co] = el.value; };
    if (X.jump) { const id = X.jump; X.jump = null; setTimeout(() => document.getElementById(id)?.scrollIntoView({block: 'center', behavior: 'smooth'}), 60); }
  },

  /* ---------------- trang Lộ trình ---------------- */
  homeHtml() {
    const k = 'ielts', E = EXAMS.ielts, ph = Exam.phase(k), S = Store.settings, G = Exam.goal(k), T = Exam.target(k), C = this.c(), tt = this.today();
    if (!Sessions.loaded) Sessions.load();
    if (C && !this.packTried) this.loadPack();
    const phases = E.phases.map(p => `<li class="${p.id < ph ? 'done' : p.id === ph ? 'on' : ''}"><b>${p.id === 0 ? 'Đầu vào' : 'GĐ ' + p.id + ' · ' + esc(p.n)}</b><span>${p.id === 0 ? '4 bài · xếp giai đoạn' : 'cổng ' + Exam.fmt(k, Exam.target(k, p.id))}</span></li>`).join('');
    const btn = `<button class="btn" ${tt.attrs} ${AI.ok() ? '' : 'disabled'}>${tt.kind === 'err' ? 'Sửa lỗi lặp ngay' : tt.kind === 'tk' ? 'Học bộ công cụ' : tt.kind === 'rem' ? 'Học bù ngay' : tt.kind === 'retest' ? 'Kiểm tra lại' : tt.done ? 'Học tiếp (không bắt buộc)' : 'Bắt đầu'} · ${tt.mins}'</button>`;
    let hero;
    if (!C) hero = `<section class="hero sec"><div><small>Bài hôm nay</small><div class="big2" style="font-size:clamp(26px,4vw,38px);margin:8px 0">${esc(tt.n)}</div><p class="mute">${esc(tt.why)}</p><div class="row">${ph ? '' : btn}</div></div><div><small>Sau 4 bài đầu vào</small><p>App xếp giai đoạn rồi bắt đầu lộ trình theo unit: mỗi unit 1 chủ đề, 5 bước Học → Luyện có hướng dẫn → Luyện tự do → Kiểm tra nhỏ → Đánh giá.</p></div></section>`;
    else {
      const R = this.R(C), nx = this.next(C);
      const us = CSTEPS.map((s, i) => { const d = C.done[i], on = i === C.step && !C.cp; const st = i === 3 && C.test.tries && !C.test.pass ? ` · ${C.test.tries} lần chưa đạt${C.test.rem && !C.test.rem.done ? ', cần học bù' : ''}` : ''; return `<li class="${d ? 'done' : on ? 'on' : ''}"><span class="num">${d ? '✓' : i + 1}</span><span class="txt"><b>${esc(s.n)}</b><span>${d ? 'xong ' + fmtD(d) : esc(s.d)}${esc(st)}</span></span></li>`; }).join('');
      const rungs = [1, 2, 3].map(r => `<li class="${r < C.rung ? 'done' : r === C.rung ? 'on' : ''}"><b>${esc(RUNGS[r].n)}</b><span>${r < C.rung ? 'đã qua' : r === C.rung ? `${C.rp || 0}/2 lần đạt kiểm tra nhỏ` : 'chưa mở'}</span></li>`).join('');
      hero = `<section class="hero sec">
  <div><small>Unit ${C.u} · ${esc(this.topic(C.topic).n)}</small>
    <div class="big2" style="font-size:clamp(26px,4vw,38px);margin:8px 0">${esc(R.n)}</div>
    <p class="mute">Ngữ pháp: ${esc(this.G(C).n)} · Viết: ${esc(this.W(C).n)}</p>
    <ol class="steps usteps" style="margin-top:10px">${us}</ol>
    <p style="margin-top:12px"><b>${esc(nx.n)}</b><br><span class="mute">${esc(nx.why)}</span></p>
    <div class="row" style="margin-top:8px">${btn}${tt.done ? '<span class="chip" style="background:#45d69f;color:#06222e;border:0">✓ Đã xong phần bắt buộc hôm nay</span>' : ''}</div>
    ${AI.ok() ? '' : '<p class="mute">Cần cho phép app dùng Claude để soạn bài và chấm.</p>'}
  </div>
  <div><small>Thang Speaking (lên nấc khi đạt kiểm tra nhỏ ở 2 unit)</small><ol class="phases rungs" style="margin-top:8px">${rungs}</ol>
    <small>${ph < G ? 'Cổng lên giai đoạn ' + (ph + 1) : 'Cổng đích'}: mỗi kỹ năng 2 bài đo gần nhất ở giai đoạn này TB ≥ ${Exam.fmt(k, T)}, không bài nào < ${Exam.fmt(k, T - Exam.tol(k))}</small>
    <ul class="gates">${SK.map(sk => { const g = Exam.skillGate(k, sk); return `<li class="${g.ok ? 'ok' : ''}">${g.ok ? '✓' : '○'} ${esc(E.skills[sk])}: ${g.n}/2 bài${g.n ? ` · TB ${Exam.fmt(k, g.avg)}` : ''}</li>`; }).join('')}</ul>
    ${Exam.allOk(k) ? (ph < G ? `<button class="btn" data-act="exUp" data-k="${k}">Lên giai đoạn ${ph + 1}</button>` : '<p><b>Đã vững mức mục tiêu.</b> Xem "Đủ thi chưa?".</p>') : `<p class="mute">${C.cp ? 'Bài đo định kỳ đang chờ — làm để cập nhật cổng.' : `Bài đo định kỳ tiếp theo: sau Unit ${C.u % 2 ? C.u + 1 : C.u}.`}</p>`}
  </div>
</section>`;
    }
    const skills = SK.map(sk => {
      const h = Exam.hist(k, sk), g = Exam.skillGate(k, sk), last = h[h.length - 1];
      return `<div class="card"><div class="row"><b style="flex:1">${esc(E.skills[sk])}</b><span class="big2">${last ? Exam.fmt(k, last.v) : '—'}</span></div>${Chart.spark(h.slice(-10).map(x => Number(x.v)), T, 9)}<div class="row">${ph ? (g.ok ? '<span class="chip ok">✓ qua cổng</span>' : `<span class="chip">${g.n}/2 bài ở GĐ này</span>`) : ''}</div></div>`;
    }).join('');
    const hist = C?.hist?.length ? `<div class="hbars">${C.hist.slice(-8).reverse().map(h => `<div class="hb bare"><span>Unit ${h.u} · ${esc(this.topic(h.topic).n)} · ${esc(RUNGS[h.rung].short)}${h.w1 && h.w3 ? ` · nói ${h.w1}→${h.w3} từ/phút` : ''}</span><span>${h.tries} lần</span></div>`).join('')}</div><p class="mute">"N lần" = số lần làm kiểm tra nhỏ đến khi đạt.</p>` : '<p class="mute">Chưa xong unit nào.</p>';
    const ai = AI.ok() && ph;
    return `<h1>Lộ trình IELTS ${S.ieltsType === 'general' ? 'General Training' : 'Academic'} · mục tiêu ${Exam.fmt(k, Exam.goalT())}</h1>
<ol class="phases">${phases}</ol>
${hero}
<section class="sec g2">
  <div class="card"><h3>Cách học mỗi unit (~1 tuần)</h3>
    ${CSTEPS.map((s, i) => `<p><b>${i + 1}. ${esc(s.n)}</b> (~${s.min}') — ${esc(s.d)}${i === 3 ? `. <b>Bước chặn tiến độ</b>: Nói và Viết mỗi phần phải đúng format + dùng đúng ≥ ${TK_NEED} mục của bộ công cụ (≥ ${TK_SNEED} cấu trúc) + không lặp lỗi đang sửa; tự thêm cách diễn đạt hay → điểm cộng. Chưa đạt thì học bù đúng phần thiếu rồi kiểm tra lại, không giới hạn số lần` : ''}.</p>`).join('')}
    <p><b>Sổ lỗi</b> — lỗi lặp ở ≥ 2 bài thành bài sửa bắt buộc (~3 phút/nhóm, tối đa 2 nhóm/ngày) trước bài mới, đến khi luyện đạt 2 ngày và 2 bài sau không mắc lại. <a href="#so-loi">Mở Sổ lỗi</a></p>
    <p class="mute">Khuyên 1 bước/ngày (≥ ${Exam.dayMin()} phút cả ôn thẻ); học tiếp trong ngày vẫn được. Mỗi 2 unit có 1 bài đo định kỳ như thi thật. Thời gian chia theo điểm yếu: phần Nói nhiều nhất, sau đó Viết, Nghe/Đọc để giữ phong độ.</p>
    <p class="mute">Cơ sở: dạy thành bước nhỏ, có bài mẫu và luyện có hướng dẫn trước khi luyện tự do, giữ tỉ lệ làm đúng cao khoảng 80% (Rosenshine, "Principles of Instruction"); nói lặp lại với thời gian giảm dần để tăng độ trôi chảy (kỹ thuật 4/3/2 của Paul Nation); chỉ sang phần mới khi đã đạt phần cũ (mastery learning); lỗi sai và cụm từ vào lịch ôn L1–L4.</p></div>
  <div class="card"><h3>Luyện thêm (tự chọn)</h3>
    <div class="more">
      <div class="more-i"><div><b>Xem lại bài giảng Unit ${C?.u || 1}</b><span class="mute">khung, bài mẫu, cụm từ, collocation, ngữ pháp & cấu trúc, viết</span></div><button class="btn sm" data-act="coLesson" ${ai && C && this.packOk(C) ? '' : 'disabled'}>Mở</button></div>
      <div class="more-i"><div><b>Bước nhỏ 1 kỹ năng</b><span class="mute">Nghe 5 câu · Đọc 5 câu · Viết 1 đoạn · Nói 2 câu — không tạo bài nợ</span></div><div class="row">${SK.map(s => `<button class="btn ghost sm" data-act="cxStart" data-sk="${s}" ${ai ? '' : 'disabled'}>${esc(CSK[s])}</button>`).join('')}</div></div>
      <div class="more-i"><div><b>Bài đo band (đề như thi thật)</b><span class="mute">tính vào cổng giai đoạn và "Đủ thi chưa?", không tạo bài nợ</span></div><div class="row">${Object.entries(E.tasks).map(([t, o]) => `<button class="btn ghost sm" data-act="exStart" data-k="${k}" data-t="${t}" ${ai ? '' : 'disabled'}>${esc(o.n)}</button>`).join('')}</div></div>
    </div></div>
</section>
<section class="sec grid">${skills}</section>
<section class="sec g2">
  <div class="card"><h3>Các unit đã học</h3>${hist}${C?.cpl ? `<p class="mute">Bài đo định kỳ gần nhất (${fmtD(C.cpl.d)}): ${C.cpl.parts.map((t, i) => `${esc(Exam.taskName(k, t))} ${Exam.fmt(k, C.cpl.got[i])}`).join(' · ')}</p>` : ''}</div>
  <div class="card"><h3>Đề thi (thông tin chung)</h3>${E.facts.map(f => `<p class="mute">• ${esc(f)}</p>`).join('')}</div>
</section>`;
  },
};

/* đồng hồ nói 4/3/2 */
setInterval(() => {
  if (UI.route !== 'ielts') return;
  const X = coState(); if (X.view !== 'run' || !X.fr) return;
  const left = F432[X.fr.r] - (Date.now() - X.fr.t0) / 1000, el = $('#coClock');
  if (el) { el.textContent = mmss(left); el.classList.toggle('bad', left < 10); }
  if (left <= 0) Course.endRound();
}, 500);

ACT.coGo = () => {
  const C = Course.c(); if (!C) return;
  const nx = Course.next(C);
  if (nx.kind === 'cp') return ACT.exStart({dataset: {k: 'ielts', t: nx.task}});
  if (nx.kind === 'err') return Course.startDrill(nx.keys);
  if (nx.kind === 'tk') return Course.start(0, {tk: true});
  Course.start(nx.step);
};
ACT.coLesson = () => Course.start(0, {lesson: true});
ACT.coRegen = () => { const X = coState(); X.genWhat === 'retest' ? Course.genRetest() : Course.genPack(); };
ACT.coQretry = () => { const X = coState(); Course.genQset(X.step === 1 ? 'L' : 'R'); UI.render(true); };
ACT.coCheck = () => Course.check();
ACT.coQi = b => { const X = coState(); X.qi = Number(b.dataset.i) || 0; X.jump = 'coQ' + X.qi; UI.render(true); };
ACT.coJump = b => document.getElementById(b.dataset.k)?.scrollIntoView({block: 'center', behavior: 'smooth'});
ACT.coSkip = () => { const X = coState(); X.skip[X.parts[X.pi]] = true; ACT.coNext(); };
ACT.coPrev = () => { const X = coState(); if (X.fr) return; Course.collect(); Voice.stop(); Mic.stop(); X.pi = Math.max(0, X.pi - 1); X.err = null; UI.render(true); };
ACT.coNext = () => {
  const X = coState(), p = X.parts[X.pi];
  if (X.fr || !Course.partReady(p)) return;
  Course.collect(); Voice.stop(); Mic.stop(); X.err = null;
  if (X.pi < X.parts.length - 1) { X.pi++; UI.render(true); return; }
  if (p === 'twrite') return Course.finishTest();
  if (p === 'rem') return Course.finishRem();
  if (p === 'edrill') return Course.finishDrill();
  Course.finishStep();
};
ACT.coRound = b => Course.startRound(b);
ACT.coRoundEnd = () => Course.endRound();
ACT.coConf = b => { coState().ans.conf = b.dataset.v; UI.render(true); };
ACT.coTopic = b => { coState().ans.topic = b.dataset.v; UI.render(true); };
ACT.coFinishUnit = () => Course.finishUnit();
ACT.coPlay = b => {
  const X = coState(), d = X.qs; if (!d) return;
  if (!X.res.qset && (X.plays || 0) >= 2) return;
  if (!X.res.qset) X.plays = (X.plays || 0) + 1;
  Course.collect();
  const sp = [...new Set(d.script.map(l => l.sp))];
  Voice.lines(d.script.map(l => ({text: l.t, voice: VOICES[sp.indexOf(l.sp) % VOICES.length]})), 'en');
  if (!X.res.qset) { b.disabled = X.plays >= 2; b.innerHTML = `${ICON.play}Nghe lại (còn ${2 - X.plays} lượt)`; }
};
ACT.coQuit = async () => {
  const X = coState();
  if (X.view === 'gen' && !X.err) { X.ctl?.abort(); UI.state.co = {view: null}; UI.render(true); return; }
  if (X.view === 'run' && !(await UI.confirm('Dừng bước này? Phần đã làm sẽ không được lưu (thời gian học vẫn được tính).', 'Dừng'))) return;
  Voice.stop(); Mic.stop();
  if (X.t0 && X.view !== 'done' && !X.lesson) Store.saveSession({kind: 'time', d: today(), ts: Date.now(), dur: Math.round((Date.now() - X.t0) / 1000)});
  UI.state.co = {view: null}; UI.render(true);
};
