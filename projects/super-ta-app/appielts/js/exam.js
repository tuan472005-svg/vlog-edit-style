/* exam.js — IELTS: 4 bài đầu vào → 3 giai đoạn, 20–30 phút/ngày, chấm nghiêm, chưa đạt thì buổi sau bắt buộc làm lại có hướng dẫn */
'use strict';
const BAND_RA = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 2]];
const BAND_RG = [[40, 9], [39, 8.5], [37, 8], [36, 7.5], [34, 7], [32, 6.5], [30, 6], [27, 5.5], [23, 5], [19, 4.5], [15, 4], [12, 3.5], [9, 3], [6, 2.5], [0, 2]];
const BAND_L = IELTS_BAND_40;
const toBand = (raw, table) => (table.find(([r]) => raw >= r) || [0, 2])[1];
/* fewest correct answers out of 40 that reach a band (for "cần thêm N câu") */
const rawFor = (band, table) => { let r = null; for (const [raw, b] of table) if (b >= band) r = raw; return r; };
const halfDown = x => Math.floor(x * 2 + 1e-9) / 2;
/* IELTS overall: mean of 4 skills rounded to the nearest half (.25 → .5, .75 → next whole) */
const roundBand = x => Math.floor(x * 2 + 0.5 + 1e-9) / 2;
const SK = ['L', 'R', 'W', 'S'];
const LET = 'ABCD';
const VOICES = ['airy', 'buttery', 'glassy', 'rounded'];
const wordsEN = s => (String(s || '').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
const charsZH = s => [...String(s || '')].filter(ch => HAN.test(ch)).length;
const arr = x => Array.isArray(x) ? x : x == null ? [] : [x];
const str = x => (x == null ? '' : String(x)).trim();

const Exam = {
  ex(k = 'ielts') { return Store.exam[k] || {}; },
  phase(k) { return clamp(Number(this.ex(k).phase) || 0, 0, 3); },
  goalT() { return Number(Store.settings.ieltsTarget) || 7; },
  target(k, ph = this.phase(k)) {
    if (!ph) return null;
    return ph >= 3 ? this.goalT() : EXAMS.ielts.phases[ph].target;
  },
  tol() { return 0.5; },
  goal() { return 3; },
  fmt(k, v) { return v == null || isNaN(v) ? '—' : Number(v).toFixed(1); },
  skillOf(k, task) { return EXAMS.ielts.tasks[task]?.s || String(task)[0]; },
  taskName(k, task) { return task === 'C' ? 'Chuỗi 4 kỹ năng' : EXAMS.ielts.tasks[task]?.n || task; },
  hist(k, sk) { return (this.ex(k).hist || {})[sk] || []; },
  skillGate(k, sk, ph = this.phase(k)) {
    const T = this.target(k, ph), a = this.hist(k, sk).filter(h => h.p === ph).slice(-2);
    const avg = a.length ? a.reduce((s, h) => s + Number(h.v), 0) / a.length : null;
    const min = a.length ? Math.min(...a.map(h => Number(h.v))) : null;
    return {n: a.length, avg, min, T, ok: T != null && a.length >= 2 && avg >= T && min >= T - this.tol(k)};
  },
  allOk(k) { return this.phase(k) > 0 && SK.every(s => this.skillGate(k, s).ok); },
  placeMissing(k) { const pl = this.ex(k).place || {}; return SK.filter(s => pl[s] == null); },
  placeTask(k, sk) { return {L: 'L', R: 'R', W: 'W2', S: 'S'}[sk]; },
  /* Writing: Task 2 twice as often as Task 1 (it weighs double); Speaking: Part 1+2 and Part 3 in turn */
  altTask(sk, tasks) {
    if (sk === 'W') { const w = tasks.filter(t => t === 'W1' || t === 'W2').slice(-2); return w.length === 2 && w.every(t => t === 'W2') ? 'W1' : 'W2'; }
    if (sk === 'S') { const s = tasks.filter(t => t === 'S' || t === 'S3'); return s[s.length - 1] === 'S' ? 'S3' : 'S'; }
    return sk;
  },
  lastSkill(k) {
    let best = null, ts = -1;
    for (const sk of SK) { const h = this.hist(k, sk), x = h[h.length - 1]; if (!x) continue; const t = x.ts || pd(x.d).getTime(); if (t > ts) { ts = t; best = sk; } }
    return best;
  },
  /* how urgent each skill is today: gate not passed, too few sessions, gap to the gate, days without practice */
  rank(k) {
    const ph = this.phase(k), T = this.target(k), t = today(), nm = EXAMS.ielts.skills;
    return SK.map(sk => {
      const g = this.skillGate(k, sk, ph), h = this.hist(k, sk), last = h[h.length - 1];
      const ref = g.avg ?? (last ? Number(last.v) : null);
      const gap = ref == null || T == null ? 1 : T - ref;
      const idle = last ? dDiff(last.d, t) : 30;
      const score = (g.ok ? 0 : 3) + (g.n < 3 ? 1 : 0) + Math.max(0, gap) * 2 + Math.min(idle, 10) * 0.2;
      let why;
      if (g.ok) why = `${nm[sk]} đã qua cổng — luyện để giữ phong độ${idle ? ` (${idle} ngày chưa luyện)` : ''}`;
      else if (g.n < 3) why = `${nm[sk]} mới có ${g.n}/3 buổi tính cổng ở giai đoạn này${ref != null ? ` · gần nhất ${this.fmt(k, Number(last.v))}` : ''}`;
      else if (g.avg >= T) why = `${nm[sk]}: TB đạt nhưng có buổi ${this.fmt(k, g.min)} — thấp hơn cổng ${this.fmt(k, T)} quá 0.5`;
      else why = `${nm[sk]} còn thiếu ${this.fmt(k, gap)} band so với cổng ${this.fmt(k, T)} (TB 3 buổi ${this.fmt(k, g.avg)})`;
      return {sk, score, why, gap, idle, g};
    }).sort((a, b) => b.score - a.score);
  },
  /* never the same skill two sessions running, unless every other skill has already passed its gate */
  choose(rows, lastSk) {
    let r = rows[0];
    if (r && r.sk === lastSk) { const alt = rows.find(x => x.sk !== lastSk && !x.g.ok); if (alt) r = alt; }
    return r;
  },
  allTasks(k) {
    const all = [];
    for (const sk of SK) for (const h of this.hist(k, sk)) all.push(h);
    return all.sort((a, b) => (a.ts || pd(a.d).getTime()) - (b.ts || pd(b.d).getTime())).map(h => h.t);
  },
  /* bài đo band (đề đầy đủ) mà app chọn tiếp theo: bài bắt buộc làm lại, hoặc kỹ năng cần nhất */
  nextFull(k) {
    const ex = this.ex(k);
    if (ex.redo?.task) return ex.redo.task;
    return this.altTask(this.choose(this.rank(k), this.lastSkill(k)).sk, this.allTasks(k));
  },
  lastFullD(k) { let d = ''; for (const sk of SK) for (const h of this.hist(k, sk)) if (h.d > d) d = h.d; return d; },
  /* xen ngày: 1 ngày chuỗi bước nhỏ, 1 ngày bài đo band như thi thật */
  fullDue(k) { const d = this.lastFullD(k); return !d || dDiff(d, today()) >= 2; },
  circuitToday(k) { return Sessions.list.some(s => s.kind === 'circuit' && !s.extra && s.d === today()); },
  circuitTask(k, why) {
    const sks = this.rank(k).map(r => r.sk);
    return {task: 'C', circuit: true, sks, skill: sks[0], n: 'Chuỗi 4 kỹ năng', why};
  },
  todayTask(k) {
    const ph = this.phase(k), ex = this.ex(k);
    if (ph === 0) { const m = this.placeMissing(k), t = this.placeTask(k, m[0] || 'L'); return {task: t, skill: m[0] || 'L', n: 'Đầu vào · ' + this.taskName(k, t), why: `Bài đầu vào ${5 - m.length}/4 — để app biết band hiện tại và xếp đúng giai đoạn`, place: true}; }
    const tries = Number(ex.redo?.tries) || 1, cdone = this.circuitToday(k);
    const fullRedo = () => ({task: ex.redo.task, skill: this.skillOf(k, ex.redo.task), n: 'Làm lại · ' + this.taskName(k, ex.redo.task), why: `Bài đo band trước CHƯA ĐẠT — bắt buộc làm lại (đề mới, có hướng dẫn), làm ngay được, không giới hạn số lần${tries > 1 ? ` · đã trượt ${tries} lần` : ''}` + (ex.redo.focus?.[0] ? ': ' + ex.redo.focus[0] : ''), redo: true});
    if (ex.redo?.task && tries < 3) return fullRedo();
    if (ex.credo?.sks?.length) return {task: 'C', circuit: true, sks: ex.credo.sks, skill: ex.credo.sks[0], n: 'Làm lại chuỗi · ' + ex.credo.sks.map(s => EXAMS.ielts.skills[s]).join(' + '), why: 'Phần chưa đạt của chuỗi — bắt buộc làm lại (câu hỏi mới), làm ngay được, không giới hạn số lần', redo: true};
    if (ex.redo?.task && cdone) return fullRedo();
    if (ex.redo?.task) return this.circuitTask(k, `Trượt bài đo ${this.taskName(k, ex.redo.task)} ${tries} lần: luyện chuỗi bước nhỏ trước, rồi làm lại bài đo`);
    if (this.fullDue(k)) {
      const r = this.choose(this.rank(k), this.lastSkill(k)), task = this.altTask(r.sk, this.allTasks(k));
      return {task, skill: r.sk, n: 'Bài đo band · ' + this.taskName(k, task), why: r.why, full: true};
    }
    return this.circuitTask(k, `Luyện cả 4 kỹ năng bằng các bước nhỏ, kỹ năng yếu nhất trước (${EXAMS.ielts.skills[this.rank(k)[0].sk]})`);
  },
  dayMin() { return Number(Store.settings.dayMin) || 20; },
  minsToday() { return Math.round(Sessions.list.filter(s => s.d === today()).reduce((a, s) => a + (Number(s.dur) || 0), 0) / 60); },
  /* the next 7 sessions as the app would pick them (today first): urgent skills come back more often */
  plan7(k) {
    const first = this.todayTask(k), out = [{d: today(), task: first.task, why: first.why, must: !!(first.redo || first.place)}];
    if (this.phase(k) === 0) {
      const m = this.placeMissing(k).slice(1);
      m.forEach((sk, i) => out.push({d: addDays(today(), i + 1), task: this.placeTask(k, sk), why: 'Bài đầu vào', must: true}));
      return out;
    }
    const rows = this.rank(k), sc = Object.fromEntries(rows.map(r => [r.sk, r])), tasks = this.allTasks(k);
    let last = first.circuit ? this.lastSkill(k) : first.skill || this.skillOf(k, first.task);
    if (!first.circuit) tasks.push(first.task);
    const score = Object.fromEntries(rows.map(r => [r.sk, r.score]));
    if (!first.circuit) score[last] -= 1.5;
    let full = !first.circuit;
    for (let i = 1; i < 7; i++) {
      full = !full;
      if (!full) { out.push({d: addDays(today(), i), task: 'C', why: 'Chuỗi bước nhỏ: Nghe 5 câu · Đọc 5 câu · Viết 1 đoạn · Nói 2 câu'}); continue; }
      const cand = SK.map(sk => ({sk, score: score[sk], g: sc[sk].g})).sort((a, b) => b.score - a.score);
      const r = this.choose(cand, last);
      const task = this.altTask(r.sk, tasks);
      out.push({d: addDays(today(), i), task, why: sc[r.sk].why});
      tasks.push(task); score[r.sk] -= 1.5; last = r.sk;
    }
    return out;
  },
  doneToday(k) { return Sessions.list.some(s => (s.kind === 'exam' && s.ex === k || s.kind === 'circuit' && !s.extra) && s.d === today()); },
  gate(k) {
    if (!Store.loaded) return {block: null};
    const ph = this.phase(k), ex = this.ex(k);
    if (ph === 0) return {block: `Còn ${this.placeMissing(k).length}/4 bài đầu vào — làm để app xếp đúng giai đoạn.`};
    if (ex.redo?.task) return {block: `Bài ${this.taskName(k, ex.redo.task)} gần nhất CHƯA ĐẠT — bắt buộc làm lại có hướng dẫn (làm ngay được).`};
    if (this.allOk(k)) return {block: ph < this.goal(k) ? `Đủ điều kiện lên giai đoạn ${ph + 1} — vào Lộ trình để xác nhận.` : `Đã vững mức mục tiêu ${this.fmt(k, this.target(k))} ở cả 4 kỹ năng — xem "Đủ thi chưa?".`};
    return {block: null};
  },
  pickTopic(k) {
    const used = Sessions.list.filter(s => s.kind === 'exam' && s.ex === k).slice(0, 8).map(s => s.topic);
    const pool = EXAMS.ielts.topics.filter(t => !used.includes(t));
    const a = pool.length ? pool : EXAMS.ielts.topics;
    return a[Math.floor(Math.random() * a.length)];
  },
  /* store a finished session; returns {pass, placedTo, redoStop} */
  async record(k, X, v, extra = {}) {
    const ph = this.phase(k), sk = this.skillOf(k, X.task), T = this.target(k), ex = this.ex(k);
    const pass = ph === 0 ? null : (v >= T && !(ph >= Exam.goal(k) && X.over));
    const hist = [...this.hist(k, sk), {d: today(), v, p: ph, t: X.task, ts: Date.now(), ...(X.over ? {o: 1} : {})}].slice(-40);
    const patch = {hist: {[sk]: hist}};
    const out = {pass, placedTo: null, redoStop: false};
    if (ph === 0) {
      const place = {...(ex.place || {}), [sk]: v};
      patch.place = {[sk]: v};
      if (SK.every(s => place[s] != null)) {
        const avg = SK.reduce((a, s) => a + Number(place[s]), 0) / 4;
        out.placedTo = Math.min(Exam.goal(k), avg < 5.5 ? 1 : avg < 6.5 ? 2 : 3);
        out.placeAvg = avg;
        patch.phase = out.placedTo;
        patch.up = [...(ex.up || []), {d: today(), from: 0, to: out.placedTo}].slice(-20);
      }
    } else if (ex.redo) patch.redo = null;   /* lộ trình theo unit: bài đo band không tạo bài nợ */
    out.cp = typeof Course === 'undefined' ? -1 : Course.cpHit(X.task);
    const next = {...ex, ...patch, hist: {...(ex.hist || {}), [sk]: hist}};
    if (patch.place) next.place = {...(ex.place || {}), ...patch.place};
    if (patch.stuck) next.stuck = {...(ex.stuck || {}), ...patch.stuck};
    Store.exam = {...Store.exam, [k]: next};
    try { await Store.saveExam({[k]: patch}); } catch (e) { /* toast shown */ }
    const s = {kind: 'exam', ex: k, task: X.task, skill: sk, d: today(), ts: Date.now(), dur: Math.round((Date.now() - (X.t0 || Date.now())) / 1000), v, score: Math.round(v / 9 * 100), pass, ph, topic: X.topic || '', over: !!X.over, band: v};
    if (extra.crit) s.crit = extra.crit;
    if (extra.summary) s.sum = String(extra.summary).slice(0, 500);
    if (extra.qt) s.qt = extra.qt;
    if (X.guided) s.redo = 1;
    if (out.cp >= 0) s.cp = 1;
    Store.saveSession(s);
    if (out.cp >= 0) await Course.onBand(X.task, v);
    return out;
  },
  async advance(k) {
    const ph = this.phase(k);
    if (!this.allOk(k) || ph >= this.goal(k)) return;
    const ex = this.ex(k);
    const patch = {phase: ph + 1, redo: null, up: [...(ex.up || []), {d: today(), from: ph, to: ph + 1}].slice(-20)};
    Store.exam = {...Store.exam, [k]: {...ex, ...patch}};
    try { await Store.saveExam({[k]: patch}); toast(`Đã lên giai đoạn ${ph + 1}: ${EXAMS.ielts.phases[ph + 1].n}.`); Cal.sync(); } catch (e) {}
    UI.render(true);
  },
};

/* ---------------- đề: prompt + kiểm tra cấu trúc ---------------- */
const Gen = {
  diff(k, ph) {
    return ['hỗn hợp band 5–7 (bài xếp lớp)', 'band 5–5.5 (vừa sức, câu rõ ràng)', 'band 6–6.5 (như đề thật mức trung bình)', 'band 7–8 (như đề thật khó)'][ph];
  },
  guided(X) {
    const g = X.guided;
    return g ? `\nĐây là bài LÀM LẠI CÓ HƯỚNG DẪN: lần trước người học được ${g.v} và yếu ở: ${arr(g.focus).join('; ') || 'nhiều điểm'}. Thiết kế đề để luyện đúng các điểm yếu này, và 3 "tips" phải hướng dẫn cách khắc phục cụ thể các điểm đó.` : '';
  },
  common(X, zh) {
    return `"tips": 3 mẹo ngắn bằng tiếng Việt cho đúng dạng bài này;${this.guided(X)}
"vocab": ${zh ? '8 từ/cụm quan trọng trong bài [{"x":"汉字","p":"pinyin có dấu","v":"nghĩa tiếng Việt"}]' : '6–8 từ/cụm đáng học trong bài [{"x":"...","v":"nghĩa tiếng Việt"}]'}.`;
  },
  prompt(k, task, X) {
    const ph = X.ph, topic = X.topic, S = Store.settings, gt = S.ieltsType === 'general';
    {
      const head = `Bạn là chuyên gia ra đề IELTS (dạng câu hỏi và thang band hiện hành). Độ khó: ${this.diff(k, ph)}. Chủ đề: ${topic}.`;
      if (task === 'L') {
        const part = [['Part 2 (độc thoại tình huống đời sống)', 550], ['Part 1 (hội thoại 2 người, điền form/ghi chú)', 500], ['Part 3 (2–3 người thảo luận học thuật)', 650], ['Part 4 (bài giảng học thuật 1 người)', 700]][ph === 1 ? (Math.random() < .5 ? 1 : 0) : ph === 2 ? (Math.random() < .5 ? 0 : 2) : ph === 3 ? (Math.random() < .5 ? 2 : 3) : 0];
        X.part = part[0];
        return `${head}
Soạn 1 bài Listening ${part[0]}:
"context": 1 câu tiếng Anh giới thiệu như băng đề ("You will hear ...");
"script": lời nói tiếng Anh tự nhiên (có ngập ngừng, tự sửa, bẫy như đề thật: nhắc phương án sai rồi đổi), tổng khoảng ${part[1]} từ, chia theo lượt [{"sp":"A","t":"..."}], tối đa 40 lượt;
"speakers": giới tính từng người {"A":"female","B":"male"};
"questions": đúng 10 câu theo thứ tự xuất hiện trong script, trộn 2 dạng: "gap" (điền NO MORE THAN TWO WORDS AND/OR A NUMBER, đáp án nằm nguyên văn trong script, "a" là mảng các cách viết chấp nhận) và "mcq" (3 phương án, đúng 1);
${this.common(X)}
Chỉ trả JSON: {"title":"...","context":"...","speakers":{"A":"female"},"script":[{"sp":"A","t":"..."}],"questions":[{"type":"gap","q":"The tour starts at ______.","a":["9.30","half past nine"],"why":"giải thích ngắn tiếng Việt, trích câu chứa đáp án"},{"type":"mcq","q":"Why ...?","opts":["...","...","..."],"a":"B","why":"..."}],"tips":["..."],"vocab":[{"x":"...","v":"..."}]}`;
      }
      if (task === 'R') {
        const words = [650, 550, 700, 850][ph];
        return `${head}
Soạn 1 bài Reading IELTS ${gt ? 'General Training' : 'Academic'}:
"paras": bài đọc khoảng ${words} từ chia 5–7 đoạn có nhãn A, B, C…; văn phong ${gt ? 'tài liệu thực tế/bài báo đời sống như phần 2–3 của General Training' : 'bài báo khoa học phổ thông (kiểu New Scientist, The Economist)'};
"questions": đúng 10 câu trộn 3 dạng: "tfng" (TRUE/FALSE/NOT GIVEN, có ít nhất 2 câu NOT GIVEN), "mcq" (4 phương án, đúng 1), "gap" (điền NO MORE THAN TWO WORDS lấy nguyên văn trong bài; "a" là mảng cách viết chấp nhận). Câu hỏi phải paraphrase, không chép nguyên câu của bài; theo thứ tự xuất hiện trong bài trong mỗi dạng;
${this.common(X)}
Chỉ trả JSON: {"title":"...","paras":[{"k":"A","t":"..."}],"questions":[{"type":"tfng","q":"...","a":"NOT GIVEN","why":"..."},{"type":"mcq","q":"...","opts":["...","...","...","..."],"a":"C","why":"..."},{"type":"gap","q":"... ______ ...","a":["..."],"why":"..."}],"tips":["..."],"vocab":[{"x":"...","v":"..."}]}`;
      }
      if (task === 'W1') {
        if (gt) return `${head}
Soạn 1 đề IELTS General Training Writing Task 1 (viết thư): tình huống đời thường liên quan chủ đề, 3 gạch đầu dòng yêu cầu, giọng ${['formal', 'semi-formal', 'informal'][Math.floor(Math.random() * 3)]}.
"prompt": đề tiếng Anh đúng văn phong đề thật (kết thúc bằng "Write at least 150 words. You do NOT need to write any addresses. Begin your letter as follows: Dear ...,");
"plan": dàn ý gợi ý 4–5 dòng tiếng Việt; ${this.common(X)}
Chỉ trả JSON: {"prompt":"...","tone":"formal","plan":["..."],"tips":["..."],"vocab":[{"x":"...","v":"..."}]}`;
        return `${head}
Soạn 1 đề IELTS Academic Writing Task 1 với số liệu hợp lý, có xu hướng/so sánh rõ để viết overview.
"kind": "bar" | "line" | "pie" | "table"; "title": tiêu đề biểu đồ tiếng Anh; "unit": đơn vị (vd "%", "million tonnes");
"labels": 3–7 nhãn (năm, nhóm…); "series": 1–4 chuỗi [{"name":"...","values":[số, đúng bằng số nhãn]}] (pie: 1–2 chuỗi, mỗi chuỗi cộng lại 100, labels là các phần);
"prompt": đề tiếng Anh đúng văn phong ("The chart below shows ... Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.");
"plan": dàn ý gợi ý 4 dòng tiếng Việt (mở bài paraphrase · overview · thân 1 · thân 2); ${this.common(X)}
Chỉ trả JSON: {"kind":"bar","title":"...","unit":"%","labels":["2000","2010","2020"],"series":[{"name":"...","values":[10,20,30]}],"prompt":"...","plan":["..."],"tips":["..."],"vocab":[{"x":"...","v":"..."}]}`;
      }
      if (task === 'W2') {
        const type = ['opinion (agree/disagree)', 'discussion (discuss both views and give your opinion)', 'advantages and disadvantages', 'problem and solution', 'two-part question'][Math.floor(Math.random() * 5)];
        return `${head}
Soạn 1 đề IELTS Writing Task 2 dạng ${type}.
"prompt": đề tiếng Anh đúng văn phong đề thật (kết thúc bằng "Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.");
"kind": dạng đề; "plan": dàn ý gợi ý từng đoạn (tiếng Việt); "ideas": 3–4 ý tưởng tiếng Anh ngắn có thể dùng; ${this.common(X)}
Chỉ trả JSON: {"prompt":"...","kind":"opinion","plan":["..."],"ideas":["..."],"tips":["..."],"vocab":[{"x":"...","v":"..."}]}`;
      }
      if (task === 'S') return `${head}
Soạn 1 bài Speaking IELTS Part 1 + Part 2 như đề thật quý hiện tại:
"p1": 4 câu hỏi Part 1 về 1 chủ đề quen thuộc (quê, công việc/học tập, sở thích, thói quen…), hỏi tự nhiên như giám khảo;
"cue": thẻ Part 2 liên quan chủ đề ${topic}: {"topic":"Describe ...","bullets":["what ...","when ...","who ..."],"end":"and explain ..."};
${this.common(X)} (vocab là cụm nói tự nhiên dùng được cho bài này)
Chỉ trả JSON: {"p1":["..."],"cue":{"topic":"...","bullets":["..."],"end":"..."},"tips":["..."],"vocab":[{"x":"...","v":"..."}]}`;
      if (task === 'S1') return `${head}
Soạn 1 bài Speaking IELTS Part 1 (chỉ Part 1) như đề thật: "p1": 6 câu hỏi Part 1 thuộc 2 chủ đề quen thuộc (mỗi chủ đề 3 câu: quê, việc học/công việc, sở thích, thói quen…), hỏi tự nhiên như giám khảo;
${this.common(X)} (vocab là cụm nói tự nhiên dùng được cho bài này)
Chỉ trả JSON: {"p1":["..."],"tips":["..."],"vocab":[{"x":"...","v":"..."}]}`;
      if (task === 'S3') return `${head}
Soạn 1 bài Speaking IELTS Part 3: "theme" (chủ đề thảo luận), "qs": 5 câu hỏi thảo luận trừu tượng tăng dần độ khó (so sánh, nguyên nhân–hệ quả, dự đoán tương lai, đánh giá chính sách);
${this.common(X)}
Chỉ trả JSON: {"theme":"...","qs":["..."],"tips":["..."],"vocab":[{"x":"...","v":"..."}]}`;
    }
    return '';
  },
  minutes(k, task, X) {
    /* Task 2 thật là 40 phút: GĐ1 viết mở bài + 1 thân bài (20'), GĐ2 cả bài nhưng giờ mềm (30'), GĐ3 đúng giờ thi (40') */
    if (task === 'C') return Circuit.minutes(X.sks || SK);
    return {L: 20, R: 20, W1: 20, W2: X.ph === 1 ? 20 : X.ph === 2 ? 30 : 40, S: 15, S1: 8, S3: 12}[task] || 20;
  },
  req(k, task, X) {
    return task === 'W1' ? {min: 150, unit: 'từ'} : X.ph === 1 ? {min: 150, unit: 'từ', note: 'Giai đoạn 1: viết Mở bài + 1 đoạn Thân bài (đúng cấu trúc), chưa cần cả bài.'} : {min: 250, unit: 'từ'};
  },
  /* normalise the AI's JSON into one shape; null when unusable */
  check(k, task, j, X) {
    if (!j || typeof j !== 'object') return null;
    const tips = arr(j.tips).map(str).filter(Boolean).slice(0, 5);
    const vocab = arr(j.vocab).filter(v => v && str(v.x)).map(v => ({x: str(v.x), p: str(v.p), v: str(v.v)})).slice(0, 10);
    const qs = list => arr(list).map(q => this.qn(q)).filter(Boolean);
    const line = x => ({sp: str(x?.sp) || 'A', t: str(x?.t), py: str(x?.py)});
    return this.shape(k, task, j, X, tips, vocab, qs, line);
  },
  qn(q) {
      if (!q || !str(q.q) && q.type !== 'tfng') return null;
      const type = ['gap', 'tfng', 'mcq'].includes(q.type) ? q.type : (q.opts ? 'mcq' : 'gap');
      const o = {type, q: str(q.q), why: str(q.why)};
      if (type === 'mcq') {
        o.opts = arr(q.opts).map(x => str(x).replace(/^\(?[A-Da-d][).:、．]\s*/, '')).filter(Boolean).slice(0, 4);
        if (o.opts.length < 2) return null;
        let a = str(q.a).match(/^\(?([A-Da-d])(?![a-z])/);
        a = a ? a[1].toUpperCase() : LET[o.opts.findIndex(x => x === str(q.a))] || '';
        if (!a || LET.indexOf(a) >= o.opts.length) return null;
        o.a = a;
      } else if (type === 'tfng') {
        const a = str(q.a).toUpperCase().replace(/_/g, ' ');
        o.a = /^(T|TRUE|YES|Y)$/.test(a) ? 'TRUE' : /^(F|FALSE|NO|N)$/.test(a) ? 'FALSE' : /NOT\s*GIVEN|^NG$/.test(a) ? 'NOT GIVEN' : '';
        o.yn = /^(YES|NO|Y|N)$/.test(a);
        if (!o.a) return null;
      } else {
        o.a = arr(q.a).flatMap(x => str(x).split(/\s*\/\s*|\s+or\s+/i)).map(str).filter(Boolean);
        if (!o.a.length) return null;
      }
      return o;
  },
  shape(k, task, j, X, tips, vocab, qs, line) {
    if (task === 'L' && k === 'ielts') {
      const script = arr(j.script).map(line).filter(x => x.t);
      const q = qs(j.questions);
      if (script.length < 2 || q.length < 6) return null;
      return {title: str(j.title), context: str(j.context), speakers: j.speakers || {}, items: [{script, qs: q}], tips, vocab};
    }
    if (task === 'L') {
      const items = arr(j.items).map(it => ({script: arr(it?.script).map(line).filter(x => x.t), qs: qs(it?.qs)})).filter(it => it.script.length && it.qs.length);
      if (items.length < 3) return null;
      return {items, tips, vocab};
    }
    if (task === 'R' && k === 'ielts') {
      const paras = arr(j.paras).map((p, i) => ({k: str(p?.k) || LET[i] || String(i + 1), t: str(p?.t)})).filter(p => p.t);
      const q = qs(j.questions);
      if (paras.length < 3 || q.length < 6) return null;
      return {title: str(j.title), items: [{paras, qs: q}], tips, vocab};
    }
    if (task === 'R') {
      const items = arr(j.passages).map(p => ({t: str(p?.t), qs: qs(p?.qs)})).filter(p => p.t && p.qs.length);
      if (items.length < 2) return null;
      return {items, tips, vocab};
    }
    if (task === 'W1' || task === 'W2' || task === 'W') {
      const d = {prompt: str(j.prompt), prompt_vi: str(j.prompt_vi), plan: arr(j.plan).map(str).filter(Boolean), ideas: arr(j.ideas).map(str).filter(Boolean), words: arr(j.words).map(str).filter(Boolean), tone: str(j.tone), tips, vocab};
      if (!d.prompt) return null;
      if (task === 'W1' && Store.settings.ieltsType !== 'general') {
        const labels = arr(j.labels).map(str).slice(0, 8);
        const series = arr(j.series).map(s => ({name: str(s?.name), values: arr(s?.values).map(Number)})).filter(s => s.values.length === labels.length && s.values.every(Number.isFinite)).slice(0, 4);
        if (!labels.length || !series.length) return null;
        d.chart = {kind: ['bar', 'line', 'pie', 'table'].includes(j.kind) ? j.kind : 'bar', title: str(j.title), unit: str(j.unit), labels, series};
      }
      return d;
    }
    if (task === 'S' && k === 'ielts') {
      const p1 = arr(j.p1).map(str).filter(Boolean).slice(0, 5), cue = j.cue || {};
      if (p1.length < 2 || !str(cue.topic)) return null;
      return {steps: [...p1.map(q => ({kind: 'q', part: 'Part 1', q, max: 45})), {kind: 'cue', part: 'Part 2', q: str(cue.topic), bullets: arr(cue.bullets).map(str).filter(Boolean), end: str(cue.end), prep: 60, max: 120}], tips, vocab};
    }
    if (task === 'S1') {
      const p1 = arr(j.p1).map(str).filter(Boolean).slice(0, 6);
      if (p1.length < 3) return null;
      return {steps: p1.map(q => ({kind: 'q', part: 'Part 1', q, max: 45})), tips, vocab};
    }
    if (task === 'S3') {
      const q = arr(j.qs).map(str).filter(Boolean).slice(0, 6);
      if (q.length < 3) return null;
      return {theme: str(j.theme), steps: q.map(x => ({kind: 'q', part: 'Part 3', q: x, max: 90})), tips, vocab};
    }
    if (task === 'S') {
      const rt = arr(j.retell).map(r => ({t: str(r?.t), py: str(r?.py)})).filter(r => r.t).slice(0, 2);
      const q = arr(j.qs).map(r => ({q: str(r?.q), py: str(r?.py), vi: str(r?.vi)})).filter(r => r.q).slice(0, 2);
      if (!rt.length || !q.length) return null;
      return {steps: [...rt.map((r, i) => ({kind: 'retell', part: `Câu ${i + 1} · 复述 Nghe rồi kể lại`, q: r.t, py: r.py, max: 60})),
        ...(str(j.scene) ? [{kind: 'scene', part: `Câu ${rt.length + 1} · 描述 Miêu tả cảnh`, q: str(j.scene), max: 90}] : []),
        ...q.map((r, i) => ({kind: 'q', part: `Câu ${rt.length + (str(j.scene) ? 2 : 1) + i} · 回答问题 Trả lời`, q: r.q, py: r.py, vi: r.vi, max: 120}))], tips, vocab};
    }
    return null;
  },
};

/* ---------------- chấm Viết / Nói bằng AI ---------------- */
const Judge = {
  prompt(k, X) {
    const d = X.data, T = Exam.target(k), ph = X.ph, mins = Math.round((Date.now() - X.t0) / 60000);
    if (X.task.startsWith('W')) {
      const text = X.ans.w || '', wc = wordsEN(text), R = Gen.req(k, X.task, X), t1 = X.task === 'W1', gt = Store.settings.ieltsType === 'general';
      const chart = d.chart ? `\nSố liệu của biểu đồ (${d.chart.kind}, đơn vị ${d.chart.unit}): nhãn ${JSON.stringify(d.chart.labels)}; ${d.chart.series.map(s => `${s.name}: ${JSON.stringify(s.values)}`).join('; ')}` : '';
      return `Bạn là giám khảo IELTS Writing, chấm theo band descriptors công khai (bản cập nhật 5/2023). Chấm NGHIÊM như giám khảo thật, không nương tay, không thổi điểm.
Đề (${t1 ? (gt ? 'General Training Task 1 – thư' : 'Academic Task 1') : 'Task 2'}): """${d.prompt}"""${chart}
Yêu cầu ≥ ${R.min} từ.${R.note ? ' ' + R.note + ' Chấm 4 tiêu chí như thể phần này nằm trong bài hoàn chỉnh; không trừ vì thiếu kết bài, nhưng phần đã viết phải đúng cấu trúc.' : ''} Bài làm có ${wc} từ, viết trong khoảng ${mins} phút (giới hạn ${X.mins} phút).
Bài làm:
"""${text.slice(0, 6000)}"""
Cho điểm nguyên 0–9 cho từng tiêu chí: ${t1 ? 'TA (Task Achievement)' : 'TR (Task Response)'}, CC (Coherence & Cohesion), LR (Lexical Resource), GRA (Grammatical Range & Accuracy). Thiếu số từ thì trừ ở ${t1 ? 'TA' : 'TR'} theo descriptor; lạc đề/chép đề thì xử lý như giám khảo thật.
Chỉ trả JSON: {"crit":{"${t1 ? 'TA' : 'TR'}":6,"CC":6,"LR":6,"GRA":5},"summary":"nhận xét tổng 2–3 câu tiếng Việt, nói rõ vì sao chưa lên được band cao hơn","good":["điểm mạnh"],"errors":[{"wrong":"trích nguyên văn chỗ sai trong bài","right":"cách sửa","why":"giải thích ≤ 15 từ tiếng Việt"}],"improve":["3 việc cụ thể để tăng band ở bài sau, tiếng Việt"],"model":"viết lại 1 đoạn tiêu biểu của chính bài này ở band ${(Math.max(T || 6.5, 6.5) + 0.5).toFixed(1)}","vocab":[{"x":"cụm nâng cấp","v":"nghĩa + dùng thay cho cụm nào trong bài"}]}`;
    }
    {
      const qa = d.steps.map((s, i) => `${s.part} · Câu hỏi: ${s.q}${s.bullets?.length ? ' (' + s.bullets.join('; ') + '; ' + s.end + ')' : ''}\nTrả lời (${Math.round((X.tm[i] || 0))} giây): ${X.ans['s' + i] || '(bỏ trống)'}`).join('\n\n');
      return `Bạn là giám khảo IELTS Speaking, chấm theo band descriptors công khai. Chấm NGHIÊM trên bản chép lời (do nhận dạng giọng nói tạo ra hoặc người học gõ, có thể sai vài từ đồng âm — không trừ điểm vì lỗi chính tả/dấu câu). KHÔNG chấm Phát âm vì không có âm thanh.
${qa}
Cho điểm nguyên 0–9: FC (Fluency & Coherence: độ dài, phát triển ý, mạch lạc), LR, GRA. Câu trả lời quá ngắn (Part 1 dưới 2 câu, Part 2 dưới 1 phút / dưới ~120 từ, Part 3 không giải thích lý do) phải bị trừ FC.
Chỉ trả JSON: {"crit":{"FC":6,"LR":6,"GRA":6},"summary":"nhận xét 2–3 câu tiếng Việt","good":["..."],"errors":[{"wrong":"trích chỗ sai","right":"sửa","why":"≤ 15 từ tiếng Việt"}],"improve":["3 việc cụ thể, tiếng Việt"],"model":"câu trả lời mẫu band ${(Math.max(T || 6.5, 6.5) + 0.5).toFixed(1)} cho ${X.task === 'S' ? 'Part 2' : X.task === 'S1' ? '1 câu Part 1, khoảng 50–70 từ thay vì 120–160' : 'câu Part 3 khó nhất'}, khoảng 120–160 từ, giọng nói tự nhiên","vocab":[{"x":"cụm nói tự nhiên","v":"nghĩa + dùng khi nào"}]}`;
    }
  },
  parse(k, X, r) {
    const crit = {};
    for (const [key, val] of Object.entries(r?.crit || {})) { const n = Number(val); if (Number.isFinite(n)) crit[key] = clamp(Math.round(n), 0, 9); }
    const vals = Object.values(crit);
    if (vals.length < 3) return null;
    let v = halfDown(vals.reduce((a, b) => a + b, 0) / vals.length);
    const text = X.task.startsWith('W') ? (X.ans.w || '') : X.data.steps.map((s, i) => X.ans['s' + i] || '').join(' ');
    if (wordsEN(text) < 30) v = Math.min(v, 3);
    return {v, crit, summary: str(r.summary), good: arr(r.good).map(str).filter(Boolean), errors: arr(r.errors).filter(e => e && str(e.right)).map(e => ({wrong: str(e.wrong), right: str(e.right), why: str(e.why)})).slice(0, 14),
      improve: arr(r.improve).map(str).filter(Boolean).slice(0, 5), model: str(r.model), vocab: arr(r.vocab).filter(x => x && str(x.x)).map(x => ({x: str(x.x), p: str(x.p), v: str(x.v)})).slice(0, 10)};
  },
};

/* ---------------- biểu đồ Task 1 (SVG, palette đã kiểm tra CVD) ---------------- */
const Chart = {
  col: i => `var(--s${(i % 6) + 1})`,
  nice(max) { const p = Math.pow(10, Math.floor(Math.log10(max || 1))); const m = max / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; },
  legend(series) { return series.length > 1 ? `<div class="legend" style="margin-top:6px">${series.map((s, i) => `<span><i style="background:${this.col(i)}"></i>${esc(s.name)}</span>`).join('')}</div>` : ''; },
  table(c) {
    return `<div class="scroll"><table><thead><tr><th></th>${c.labels.map(l => `<th>${esc(l)}</th>`).join('')}</tr></thead><tbody>${c.series.map(s => `<tr><td><b>${esc(s.name)}</b></td>${s.values.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="mute">Đơn vị: ${esc(c.unit || '—')}</p>`;
  },
  svg(c) {
    if (c.kind === 'table') return this.table(c);
    const W = 640, H = 300, L = 48, R = 12, Tp = 14, B = 46, pw = W - L - R, phh = H - Tp - B;
    if (c.kind === 'pie') {
      const pies = c.series.slice(0, 2), r = 92, out = [];
      pies.forEach((s, pi) => {
        const cx = pies.length === 1 ? W / 2 : W / 4 + pi * W / 2, cy = 140, tot = s.values.reduce((a, b) => a + Math.max(0, b), 0) || 1;
        let a0 = -Math.PI / 2;
        s.values.forEach((v, i) => {
          const a1 = a0 + Math.max(0, v) / tot * Math.PI * 2, large = a1 - a0 > Math.PI ? 1 : 0;
          const p = (a) => `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
          out.push(`<path d="M${cx},${cy} L${p(a0)} A${r},${r} 0 ${large} 1 ${p(a1)} Z" fill="${this.col(i)}" stroke="var(--panel)" stroke-width="2"><title>${esc(c.labels[i])}: ${esc(v)}${esc(c.unit)}</title></path>`);
          const am = (a0 + a1) / 2, lx = cx + (r + 16) * Math.cos(am), ly = cy + (r + 16) * Math.sin(am);
          if (v / tot >= 0.04) out.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="12" text-anchor="${Math.cos(am) > 0.2 ? 'start' : Math.cos(am) < -0.2 ? 'end' : 'middle'}" dominant-baseline="middle" fill="currentColor">${esc(v)}${esc(c.unit === '%' ? '%' : '')}</text>`);
          a0 = a1;
        });
        out.push(`<text x="${cx}" y="${H - 14}" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">${esc(s.name)}</text>`);
      });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.title)}" style="width:100%;height:auto;color:var(--ink)">${out.join('')}</svg><div class="legend">${c.labels.map((l, i) => `<span><i style="background:${this.col(i)}"></i>${esc(l)}</span>`).join('')}</div>`;
    }
    const all = c.series.flatMap(s => s.values), max = this.nice(Math.max(...all, 0) * 1.05), min = Math.min(0, ...all);
    const y = v => Tp + phh - (v - min) / (max - min || 1) * phh, ticks = [];
    for (let i = 0; i <= 4; i++) { const v = min + (max - min) * i / 4; ticks.push(`<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/><text x="${L - 6}" y="${y(v)}" font-size="11" text-anchor="end" dominant-baseline="middle" fill="var(--mute)">${+v.toFixed(2)}</text>`); }
    const n = c.labels.length, band = pw / n, marks = [];
    if (c.kind === 'line') {
      c.series.forEach((s, si) => {
        const pts = s.values.map((v, i) => [L + band * (i + 0.5), y(v)]);
        marks.push(`<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${this.col(si)}" stroke-width="2"/>`);
        pts.forEach((p, i) => marks.push(`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${this.col(si)}" stroke="var(--panel)" stroke-width="2"><title>${esc(s.name)} · ${esc(c.labels[i])}: ${esc(s.values[i])} ${esc(c.unit)}</title></circle>`));
      });
    } else {
      const k = c.series.length, bw = Math.min(28, (band - 12) / k);
      c.series.forEach((s, si) => s.values.forEach((v, i) => {
        const x = L + band * i + (band - bw * k - 2 * (k - 1)) / 2 + si * (bw + 2), y0 = y(Math.max(0, min)), y1 = y(v);
        const top = Math.min(y0, y1), h = Math.max(1, Math.abs(y0 - y1));
        marks.push(`<path d="M${x},${top + h} V${top + 4} q0,-4 4,-4 H${x + bw - 4} q4,0 4,4 V${top + h} Z" fill="${this.col(si)}"><title>${esc(s.name)} · ${esc(c.labels[i])}: ${esc(v)} ${esc(c.unit)}</title></path>`);
      }));
    }
    const xl = c.labels.map((l, i) => `<text x="${L + band * (i + 0.5)}" y="${H - B + 18}" font-size="12" text-anchor="middle" fill="currentColor">${esc(l)}</text>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.title)}" style="width:100%;height:auto;color:var(--ink)">${ticks.join('')}${marks.join('')}${xl}<text x="${L}" y="${H - 6}" font-size="11" fill="var(--mute)">Đơn vị: ${esc(c.unit || '—')}</text></svg>${this.legend(c.series)}`;
  },
  spark(vals, T, max) {
    if (!vals.length) return '<svg class="spark" viewBox="0 0 120 34"></svg>';
    const lo = max === 9 ? 3 : 0, x = i => vals.length === 1 ? 60 : 4 + i * 112 / (vals.length - 1), y = v => 30 - (clamp(v, lo, max) - lo) / (max - lo) * 26;
    return `<svg class="spark" viewBox="0 0 120 34" aria-hidden="true">${T != null ? `<line x1="0" x2="120" y1="${y(T)}" y2="${y(T)}" stroke="var(--acc)" stroke-dasharray="3 3"/>` : ''}<polyline points="${vals.map((v, i) => `${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="var(--s1)" stroke-width="2"/>${vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="var(--s1)"/>`).join('')}</svg>`;
  },
};

/* ---------------- màn hình ---------------- */
function exState(k = 'ielts') { return (UI.state['ex_' + k] ||= {view: 'home'}); }
const gapNorm = s => Grade.deacc(String(s || '').toLowerCase()).replace(/[’`]/g, "'").replace(/:/g, '.').replace(/[^a-z0-9.'\s-]/g, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim();
const AUTO = {vocab: 6, err: 4, gap: 3};  /* thẻ tự vào lịch ôn mỗi bài: đủ để nhớ, không dồn quá 10 phút ôn/ngày */
const ExamUI = {
  start(k, task) {
    if (!AI.ok()) return toast('Cần quyền dùng Claude để tạo đề (mở app trên claude.ai và bấm cho phép).');
    const X = exState(k), ph = Exam.phase(k), ex = Exam.ex(k);
    Object.assign(X, {view: 'gen', task, ph, guided: ex.redo?.task === task ? ex.redo : null, data: null, ans: {}, res: null, err: null, plays: {}, t0: 0, over: false, si: 0, tm: {}, stepT0: 0, wmode: null, topic: Exam.pickTopic(k), part: ''});
    X.ctl = new AbortController();
    UI.render(true);
    AI.json(Gen.prompt(k, task, X), {modelTier: 'default', cache: false, signal: X.ctl.signal, onText: ({text}) => { const el = $('#exProg'); if (el) el.textContent = `Đã nhận ${text.length.toLocaleString('vi-VN')} ký tự…`; }})
      .then(j => {
        const d = Gen.check(k, task, j, X);
        if (!d) throw {code: 'bad_shape'};
        Object.assign(X, {data: d, view: 'run', t0: Date.now(), stepT0: Date.now(), mins: Gen.minutes(k, task, X)});
      })
      .catch(e => { if (e?.code === 'cancelled') { X.view = 'home'; return; } X.err = e?.code === 'bad_shape' ? 'Đề AI tạo ra bị thiếu phần — bấm "Tạo đề khác".' : AI.msg(e); })
      .finally(() => { if (UI.route === k) UI.render(true); });
  },
  /* ---- trang Lộ trình ---- */
  homeHtml(k) {
    const E = EXAMS.ielts, ph = Exam.phase(k), T = Exam.target(k), S = Store.settings, tt = Exam.todayTask(k), done = Exam.doneToday(k), max = 9;
    if (!Sessions.loaded) Sessions.load();
    const G = Exam.goal(k);
    const phases = E.phases.map(p => `<li class="${p.id < ph ? 'done' : p.id === ph ? 'on' : ''}"><b>${p.id === 0 ? 'Đầu vào' : 'GĐ ' + p.id + ' · ' + esc(p.n)}</b><span>${p.id === 0 ? '4 bài · xếp giai đoạn' : 'cổng ' + Exam.fmt(k, Exam.target(k, p.id)) + (p.id === G ? ' · đích, bấm giờ thật' : '')}</span></li>`).join('');
    const skills = SK.map(sk => {
      const h = Exam.hist(k, sk), g = Exam.skillGate(k, sk), last = h[h.length - 1];
      const st = ph === 0 ? (Exam.ex(k).place?.[sk] != null ? '<span class="chip">✓ đã làm đầu vào</span>' : '<span class="chip">chưa làm</span>') : g.ok ? '<span class="chip ok">✓ qua cổng</span>' : `<span class="chip">${g.n}/3 buổi${g.avg != null ? ' · TB ' + Exam.fmt(k, g.avg) : ''}</span>`;
      return `<div class="card"><div class="row"><b style="flex:1">${esc(E.skills[sk])}</b><span class="big2">${last ? Exam.fmt(k, last.v) : '—'}</span></div>${Chart.spark(h.slice(-10).map(x => Number(x.v)), T, max)}<div class="row">${st}${Exam.ex(k).stuck?.[sk] ? '<span class="chip" style="color:var(--bad)">kẹt sau 2 lần làm lại</span>' : ''}</div></div>`;
    }).join('');
    const gateRows = ph ? SK.map(sk => { const g = Exam.skillGate(k, sk); return `<li class="${g.ok ? 'ok' : ''}">${g.ok ? '✓' : '○'} ${esc(E.skills[sk])}: ${g.n}/3 buổi${g.n ? ` · TB ${Exam.fmt(k, g.avg)} · thấp nhất ${Exam.fmt(k, g.min)}` : ''}</li>`; }).join('') : '';
    const ok = Exam.allOk(k), redo = Exam.ex(k).redo;
    const recent = Sessions.list.filter(s => s.kind === 'exam' && s.ex === k).slice(0, 8);
    return `<h1>Lộ trình IELTS ${S.ieltsType === 'general' ? 'General Training' : 'Academic'} · mục tiêu ${Exam.fmt(k, Exam.goalT())}</h1>
<ol class="phases">${phases}</ol>
${ph ? `<p class="mute">${esc(E.phases[ph].d)}${ph >= G ? ' <b>⏱ Giai đoạn đích: làm đúng giờ như thi thật — nộp trễ quá 30 giây là CHƯA ĐẠT dù điểm cao.</b>' : ''}</p>` : `<p class="mute">${esc(E.phases[0].d)} Mỗi bài 15–20 phút; làm lần lượt (còn ${Exam.placeMissing(k).length}/4).</p>`}
<section class="hero sec">
  <div><small>Bài hôm nay (app tự chọn)</small>
    <div class="big2" style="font-size:clamp(26px,4vw,38px);margin:8px 0">${esc(tt.n)}</div>
    <p class="mute">${esc(tt.why)} · ~${Gen.minutes(k, tt.task, {ph})} phút</p>
    ${redo?.focus?.length ? `<p style="color:#ffb3c8">Tập trung: ${redo.focus.map(esc).join(' · ')}</p>` : ''}
    <div class="row" style="margin-top:10px"><button class="btn" data-act="${tt.circuit ? 'cxStart' : 'exStart'}" data-sk="plan" data-k="${k}" data-t="${tt.task}" ${AI.ok() ? '' : 'disabled'}>${tt.redo ? 'Làm lại ngay' : done ? 'Học tiếp' : 'Bắt đầu'}</button>${done ? '<span class="chip ok" style="background:#45d69f;color:#06222e">✓ Đã luyện hôm nay</span>' : ''}</div>
    ${AI.ok() ? '' : '<p class="mute">Cần cho phép app dùng Claude để tạo đề và chấm bài.</p>'}
  </div>
  <div><small>${ph ? `${ph < G ? 'Cổng lên giai đoạn ' + (ph + 1) : 'Cổng đích (mục tiêu)'}: mỗi kỹ năng 3 buổi gần nhất TB ≥ ${Exam.fmt(k, T)} và không buổi nào < ${Exam.fmt(k, T - Exam.tol(k))}` : 'Sau 4 bài đầu vào, app tự xếp giai đoạn: TB < 5.5 → GĐ1 · < 6.5 → GĐ2 · còn lại → GĐ3'}</small>
    ${ph ? `<ul class="gates">${gateRows}</ul>${ok ? (ph < G ? `<button class="btn" data-act="exUp" data-k="${k}">Lên giai đoạn ${ph + 1}</button>` : `<p><b>Đã vững mức mục tiêu ở cả 4 kỹ năng.</b> Xem "Đủ thi chưa?" để có kết luận đầy đủ.</p>`) : '<p class="mute">Chưa đủ điều kiện — không thể lên giai đoạn.</p>'}` : ''}
  </div>
</section>
<section class="sec grid">${skills}</section>
<section class="sec g2">
  <div class="card"><h3>Cách app chọn bài mỗi ngày</h3>
    <p>1. Chưa xong 4 bài đầu vào → làm bài đầu vào.</p>
    <p>2. Còn bài <b>chưa đạt</b> → bắt buộc làm lại (đề mới, có hướng dẫn), làm ngay được, <b>không giới hạn số lần</b>; chưa đạt thì chưa sang bài mới. Trượt bài đo band từ lần 3: luyện chuỗi bước nhỏ trước rồi làm lại.</p>
    <p>3. Xen ngày: <b>chuỗi 4 kỹ năng</b> (bước nhỏ: Nghe 5 câu · Đọc 5 câu · Viết 1 đoạn · Nói 2 câu, kỹ năng yếu nhất trước, mỗi bước cần ≥ 80%) và <b>bài đo band</b> (đề đầy đủ như thi thật, tính cổng giai đoạn; kỹ năng chưa qua cổng / cách cổng xa nhất được ưu tiên; Writing ra Task 2 gấp đôi Task 1).</p>
    <p class="mute">Cơ sở: chia nhỏ để không quá tải trí nhớ làm việc, phản hồi ngay sau từng bước, đan xen 4 kỹ năng trong 1 buổi, bài đo đầy đủ để quen áp lực giờ thi; lỗi sai và từ mới vào lịch ôn L1–L4.</p>
    <p class="mute">Mỗi ngày tối thiểu ${Exam.dayMin()} phút (đổi trong Cài đặt); học thêm không giới hạn.</p></div>
  <div class="card"><h3>Luyện thêm (tự chọn)</h3><div class="row"><button class="btn sm" data-act="cxStart" data-sk="all" ${AI.ok() && ph && !Exam.ex(k).credo ? '' : 'disabled'}>Chuỗi 4 kỹ năng · ~${Circuit.minutes(SK)}'</button>${SK.map(s => `<button class="btn ghost sm" data-act="cxStart" data-sk="${s}" ${AI.ok() && ph && !Exam.ex(k).credo ? '' : 'disabled'}>Bước nhỏ ${esc(CSK[s])} · ~${Circuit.minutes([s])}'</button>`).join('')}</div><div class="row" style="margin-top:8px">${Object.entries(E.tasks).map(([t, o]) => `<button class="btn ghost sm" data-act="exStart" data-k="${k}" data-t="${t}" ${AI.ok() ? '' : 'disabled'}>${esc(o.n)} · ${Gen.minutes(k, t, {ph: ph || 1})}'</button>`).join('')}</div>
  <p class="mute">Bước nhỏ / chuỗi thêm: không tạo bài nợ, câu sai thành thẻ ôn. Bài đo band ngoài kế hoạch vẫn được chấm, tính vào cổng giai đoạn và "Đủ thi chưa?".</p></div>
</section>
<section class="sec g2">
  <div class="card"><h3>Đề thi (thông tin chung)</h3>${E.facts.map(f => `<p class="mute">• ${esc(f)}</p>`).join('')}</div>
  <div class="card"><h3>Buổi gần đây</h3>${recent.length ? `<div class="hbars">${recent.map(s => `<div class="hb"><span>${fmtD(s.d)} ${esc(E.skills[s.skill] || s.skill)}</span><span class="tr"><i style="width:${clamp(s.score, 0, 100)}%;background:${s.pass === false ? 'var(--bad)' : s.pass ? 'var(--ok)' : 'var(--l4)'}"></i></span><span>${Exam.fmt(k, s.v)}${s.pass === false ? ' ✗' : s.pass ? ' ✓' : ''}</span></div>`).join('')}</div><p class="mute">✓ đạt cổng · ✗ chưa đạt · không dấu = bài đầu vào.</p>` : '<p class="mute">Chưa có buổi nào.</p>'}</div>
</section>`;
  },
  genHtml(k) {
    const X = exState(k);
    if (X.err) return `<div class="rv"><h2>Chưa tạo được đề</h2><p class="bad">${esc(X.err)}</p><div class="row"><button class="btn" data-act="exStart" data-k="${k}" data-t="${X.task}">Tạo đề khác</button><button class="btn ghost" data-act="exHome" data-k="${k}">Về Lộ trình</button></div></div>`;
    return `<div class="rv"><h2>Đang soạn đề: ${esc(Exam.taskName(k, X.task))}</h2><p class="mute">Chủ đề: ${esc(X.topic)} · ${esc(Gen.diff(k, X.ph))}${X.guided ? ' · làm lại có hướng dẫn' : ''}</p><p class="skel" id="exProg">Claude đang soạn đề (thường 20–60 giây)…</p><button class="btn ghost" data-act="exCancel" data-k="${k}">Huỷ</button></div>`;
  },
  head(k, X) {
    const left = X.mins * 60 - Math.round((Date.now() - X.t0) / 1000);
    return `<div class="row" style="margin-bottom:8px"><span class="chip">IELTS · ${esc(Exam.taskName(k, X.task))}</span>${X.guided ? '<span class="chip lv1">Làm lại có hướng dẫn</span>' : ''}${X.ph === 0 ? '<span class="chip">Đầu vào</span>' : ''}<span class="sp"></span><span class="timer chip" id="exTimer">${this.clock(left)}</span><button class="btn ghost sm" data-act="exQuit" data-k="${k}">Bỏ bài</button></div>
${X.data.tips?.length ? `<details class="card flat" ${X.guided ? 'open' : ''}><summary>Mẹo cho dạng bài này${X.guided ? ' (đọc kỹ — bạn đã trượt lần trước)' : ''}</summary>${X.data.tips.map(t => `<p>• ${esc(t)}</p>`).join('')}</details>` : ''}`;
  },
  clock(s) { const neg = s < 0; s = Math.abs(s); return `${neg ? '−' : ''}${Math.floor(s / 60)}:${pad(s % 60)}${neg ? ' quá giờ' : ''}`; },
  qHtml(k, it, i, done) {
    return it.qs.map((q, j) => {
      const key = `q${i}_${j}`, a = exState(k).ans[key] || '', r = done ? exState(k).res.marks[key] : null, zh = k === 'hsk';
      let body;
      if (q.type === 'gap') body = `<input data-ans="${key}" value="${esc(a)}" ${done ? 'readonly' : ''} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Đáp án">`;
      else {
        const opts = q.type === 'tfng' ? (q.yn ? ['YES', 'NO', 'NOT GIVEN'] : ['TRUE', 'FALSE', 'NOT GIVEN']).map(o => [o, o]) : q.opts.map((o, x) => [LET[x], o]);
        body = `<div class="opts">${opts.map(([v, txt]) => `<label><input type="radio" name="${key}" value="${v}" data-ans="${key}" ${a === v ? 'checked' : ''} ${done ? 'disabled' : ''}><span class="${zh ? 'zh' : ''}">${q.type === 'mcq' ? '<b>' + v + '.</b> ' : ''}${esc(txt)}</span></label>`).join('')}</div>`;
      }
      const ansTxt = q.type === 'gap' ? q.a.join(' / ') : q.a;
      return `<div class="q ${r ? (r.right ? 'right' : 'wrong') : ''}"><div><b>${j + 1 + (it.off || 0)}.</b> <span class="${zh ? 'zh' : ''}">${esc(q.q)}</span></div>${body}${r ? `<p class="${r.right ? 'ok' : 'bad'}" style="margin:6px 0 0">${r.right ? '✓ Đúng' : `✗ Đáp án: <b>${esc(ansTxt)}</b>`}${q.why ? ` — ${esc(q.why)}` : ''}</p>` : ''}</div>`;
    }).join('');
  },
  scriptHtml(k, it, i) {
    return `<div class="passage">${it.script.map(l => `<p><b>${esc(l.sp)}:</b> <span class="${k === 'hsk' ? 'zh' : ''}">${esc(l.t)}</span>${l.py ? `<br><small>${esc(l.py)}</small>` : ''}</p>`).join('')}</div>`;
  },
  maxPlays(X) { return X.ph === 1 ? 2 : 1; },
  runHtml(k) {
    const X = exState(k), d = X.data, t = X.task, sk = Exam.skillOf(k, t);
    const head = this.head(k, X), zh = k === 'hsk';
    if (sk === 'L') {
      const mp = this.maxPlays(X); let off = 0;
      const items = d.items.map((it, i) => { it.off = off; off += it.qs.length; const used = X.plays[i] || 0;
        return `<div class="card" style="margin-top:12px">${d.items.length > 1 ? `<h3>${i === d.items.length - 1 && d.items.length > 3 ? 'Đoạn dài' : 'Đoạn ' + (i + 1)}</h3>` : ''}
<div class="row"><button class="btn" data-act="exPlay" data-k="${k}" data-i="${i}" ${used >= mp ? 'disabled' : ''}>${ICON.play}${used ? 'Nghe lại' : 'Nghe'} (còn ${mp - used} lượt)</button><button class="btn ghost sm" data-act="stopVoice">Dừng</button></div>
${this.qHtml(k, it, i, false)}</div>`; }).join('');
      return `<div class="rv">${head}${d.context ? `<p class="note">${esc(d.context)}</p>` : ''}<p class="mute">${X.ph >= 2 || X.ph === 0 ? 'Như thi thật: mỗi đoạn chỉ nghe 1 lần. ' : 'Giai đoạn 1: được nghe tối đa 2 lần. '}Đọc trước câu hỏi rồi bấm Nghe. ${Voice.can() ? '' : '<b class="bad">Trình duyệt này không đọc được âm thanh — bài sẽ chỉ còn là bài đọc.</b>'}</p>${items}
<div class="row end" style="margin-top:14px"><button class="btn" data-act="exSubmit" data-k="${k}">Nộp bài</button></div></div>`;
    }
    if (sk === 'R') {
      let off = 0;
      const blocks = d.items.map((it, i) => { it.off = off; off += it.qs.length;
        const text = it.paras ? it.paras.map(p => `<p><b>${esc(p.k)}</b>  ${esc(p.t)}</p>`).join('') : `<p class="zh">${esc(it.t)}</p>`;
        return `<div class="split" style="margin-top:12px"><div class="passage ${zh ? 'zh' : ''}">${d.title && i === 0 ? `<h3>${esc(d.title)}</h3>` : ''}${text}</div><div>${this.qHtml(k, it, i, false)}</div></div>`; }).join('');
      return `<div class="rv wide">${head}${blocks}<div class="row end" style="margin-top:14px"><button class="btn" data-act="exSubmit" data-k="${k}">Nộp bài</button></div></div>`;
    }
    if (sk === 'W') {
      const R = Gen.req(k, t, X), n = zh ? charsZH(X.ans.w) : wordsEN(X.ans.w);
      return `<div class="rv">${head}<div class="card" style="margin-top:12px">${d.chart ? `<h3>${esc(d.chart.title)}</h3>${Chart.svg(d.chart)}<details><summary>Xem số liệu dạng bảng</summary>${Chart.table(d.chart)}</details>` : ''}
<p class="${zh ? 'zh' : ''}" style="font-size:17px;white-space:pre-wrap">${esc(d.prompt)}</p>${d.prompt_vi ? `<p class="mute">${esc(d.prompt_vi)}</p>` : ''}${d.words.length ? `<div class="row">${d.words.map(w => `<span class="chip zh">${esc(w)}</span>`).join('')}</div>` : ''}${R.note ? `<p class="note">${esc(R.note)}</p>` : ''}
${d.plan.length || d.ideas.length ? `<details><summary>Dàn ý gợi ý (nên tự lập dàn ý 3–5 phút trước)</summary>${d.plan.map(p => `<p>• ${esc(p)}</p>`).join('')}${d.ideas.map(p => `<p class="mute">◦ ${esc(p)}</p>`).join('')}</details>` : ''}</div>
<textarea id="exW" data-ans="w" style="min-height:320px;margin-top:12px" placeholder="${zh ? '在这里写…' : 'Write your answer here…'}" autocapitalize="sentences" spellcheck="false">${esc(X.ans.w || '')}</textarea>
<div class="row"><span class="mute" id="exWc">${n} / ${R.min} ${R.unit}</span><span class="sp"></span><button class="btn" data-act="exSubmit" data-k="${k}">Nộp & chấm</button></div>${X.err ? `<p class="bad">${esc(X.err)}</p>` : ''}</div>`;
    }
    const st = d.steps[X.si], lang = zh ? 'zh' : 'en', last = X.si === d.steps.length - 1;
    const cue = st.kind === 'cue' ? `<div class="card flat"><p class="cue" style="font-size:22px">${esc(st.q)}</p><p class="mute">You should say:</p>${st.bullets.map(b => `<p>• ${esc(b)}</p>`).join('')}<p>${esc(st.end)}</p></div><p class="mute">1 phút chuẩn bị (ghi chú bên dưới) rồi nói 1–2 phút. <span class="timer" id="exPrep"></span></p><textarea id="exNote" style="min-height:70px" placeholder="Ghi chú ý chính (không chấm)">${esc(X.ans.note || '')}</textarea>` : '';
    const prompt = st.kind === 'retell' ? `<p class="mute">Nghe đoạn văn (${X.ph === 1 ? 'tối đa 2 lần' : '1 lần'}), sau đó kể lại bằng tiếng Trung càng đủ ý càng tốt.</p><div class="row"><button class="btn" data-act="exPlayStep" data-k="${k}" ${(X.plays['s' + X.si] || 0) >= this.maxPlays(X) ? 'disabled' : ''}>${ICON.play}Nghe đoạn văn</button></div>`
      : st.kind === 'scene' ? `<p class="mute">Miêu tả cảnh sau bằng tiếng Trung (1–1,5 phút): ai, ở đâu, đang làm gì, cảm xúc:</p><div class="cue" style="font-size:20px">${esc(st.q)}</div>`
      : st.kind === 'cue' ? cue
      : `<div class="cue ${zh ? 'zh' : ''}" style="font-size:24px">${esc(st.q)}</div>${st.py && X.ph === 1 ? `<p class="mute">${esc(st.py)}</p>` : ''}<div class="row">${playBtn(st.q, lang, 'Nghe câu hỏi')}</div>`;
    return `<div class="rv">${head}<p class="mute" style="margin-top:10px">${esc(st.part)} · ${X.si + 1}/${d.steps.length}</p><div class="prog"><i style="width:${X.si / d.steps.length * 100}%"></i></div>
<div class="card" style="margin-top:10px">${prompt}
<div class="ansbox" style="margin-top:12px">${micBtn('exS', lang)}<textarea id="exS" data-ans="s${X.si}" placeholder="Bấm micro và NÓI (đừng đọc từ giấy). Không có micro: gõ đúng những gì bạn nói." autocomplete="off">${esc(X.ans['s' + X.si] || '')}</textarea></div><div class="hint mute"></div>
<div class="row"><span class="mute timer" id="exStepT">0s</span><span class="mute"> / nên nói ${st.max >= 90 ? '1–2 phút' : '20–45 giây'}</span><span class="sp"></span>${last ? `<button class="btn" data-act="exSubmit" data-k="${k}">Nộp & chấm</button>` : `<button class="btn" data-act="exNextStep" data-k="${k}">Câu tiếp</button>`}</div>${X.err ? `<p class="bad">${esc(X.err)}</p>` : ''}</div></div>`;
  },
  gradingHtml(k) { return `<div class="rv"><h2>Đang chấm bài…</h2><p class="skel">Giám khảo AI đang chấm theo band descriptors IELTS (thường 20–90 giây). Đừng đóng trang.</p></div>`; },
  async submit(k) {
    const X = exState(k), sk = Exam.skillOf(k, X.task);
    this.collect(k);
    Voice.stop(); await Mic.stop();
    if (sk === 'S') this.stamp(X);
    X.over = Date.now() - X.t0 > X.mins * 60000 + 30000;
    if (sk === 'L' || sk === 'R') {
      const marks = {}, wrongBy = {}, qt = {}; let n = 0, ok = 0;
      X.data.items.forEach((it, i) => it.qs.forEach((q, j) => {
        const key = `q${i}_${j}`, a = X.ans[key] || '';
        const right = q.type === 'gap' ? !!gapNorm(a) && q.a.some(x => gapNorm(x) === gapNorm(a)) : a === q.a;
        marks[key] = {right}; n++; if (right) ok++; else wrongBy[q.type] = (wrongBy[q.type] || 0) + 1;
        const t = (qt[q.type] ||= [0, 0]); t[1]++; if (right) t[0]++;
      }));
      if (!Object.keys(X.ans).length && !(await UI.confirm('Bạn chưa trả lời câu nào. Vẫn nộp?', 'Nộp'))) return;
      const v = toBand(Math.round(ok / n * 40), sk === 'L' ? BAND_L : Store.settings.ieltsType === 'general' ? BAND_RG : BAND_RA);
      const tipBy = {gap: 'Điền từ: đúng chính tả, đúng giới hạn số từ, chú ý số/tên riêng/số nhiều',
        mcq: 'Trắc nghiệm: cảnh giác bẫy — phương án được nhắc tới nhưng bị phủ định/đổi ý',
        tfng: 'TRUE/FALSE/NOT GIVEN: FALSE = bài nói ngược lại; NOT GIVEN = bài không đề cập'};
      const focus = Object.entries(wrongBy).sort((a, b) => b[1] - a[1]).map(([t, c]) => `${tipBy[t]} (sai ${c} câu)`);
      X.res = {v, ok, n, marks, focus, crit: null};
      X.res.rec = await Exam.record(k, X, v, {focus, qt});
      X.cands = null; X.saved = {}; this.autoCards(k);
      X.view = 'done'; UI.render(true); Cal.sync();
      return;
    }
    const text = sk === 'W' ? (X.ans.w || '') : X.data.steps.map((s, i) => X.ans['s' + i] || '').join(' ');
    const short = wordsEN(text) < 30;
    if (short && !(await UI.confirm(sk === 'W' ? 'Bài viết quá ngắn — nộp bây giờ sẽ bị điểm rất thấp. Vẫn nộp?' : 'Câu trả lời quá ngắn — nộp bây giờ sẽ bị điểm rất thấp. Vẫn nộp?', 'Vẫn nộp'))) return;
    X.err = null; X.view = 'grading'; UI.render(true);
    try {
      const r = await AI.json(Judge.prompt(k, X), {modelTier: 'complex', cache: false});
      const g = Judge.parse(k, X, r);
      if (!g) throw {code: 'invalid_json'};
      X.res = g;
      X.res.rec = await Exam.record(k, X, g.v, {focus: g.improve, crit: g.crit, summary: g.summary});
      X.cands = null; X.saved = {}; this.autoCards(k);
      X.view = 'done'; Cal.sync();
    } catch (e) { X.err = 'Chưa chấm được: ' + AI.msg(e) + ' Bài làm vẫn còn nguyên — bấm "Nộp & chấm" lại.'; X.view = 'run'; }
    if (UI.route === k) UI.render(true);
  },
  collect(k) { const X = exState(k); for (const el of $$('#main [data-ans]')) { if (el.type === 'radio') { if (el.checked) X.ans[el.dataset.ans] = el.value; } else X.ans[el.dataset.ans] = el.value; } const n = $('#exNote'); if (n) X.ans.note = n.value; },
  stamp(X) { X.tm[X.si] = (X.tm[X.si] || 0) + (Date.now() - X.stepT0) / 1000; X.stepT0 = Date.now(); },
  doneHtml(k) {
    const X = exState(k), r = X.res, rec = r.rec || {}, T = Exam.target(k, X.ph), sk = Exam.skillOf(k, X.task), d = X.data, zh = k === 'hsk', max = k === 'ielts' ? 9 : 100;
    const verdict = X.ph === 0 ? '<span class="verdict" style="background:var(--l4)">ĐẦU VÀO</span>' : `<span class="verdict ${rec.pass ? 'pass' : 'fail'}">${rec.pass ? 'ĐẠT' : 'CHƯA ĐẠT'}</span>`;
    const gauge = `<div class="gauge"><i style="width:${clamp(r.v / max * 100, 0, 100)}%;background:${X.ph === 0 ? 'var(--l4)' : rec.pass ? 'var(--ok)' : 'var(--bad)'}"></i>${T != null ? `<b class="tgt" style="left:${T / max * 100}%" title="Cổng ${Exam.fmt(k, T)}"></b>` : ''}</div>`;
    const why = [];
    if (X.ph && !rec.pass) { if (r.v < T) why.push(`${Exam.fmt(k, r.v)} < cổng ${Exam.fmt(k, T)}`); if (X.ph >= Exam.goal(k) && X.over) why.push('quá giờ (giai đoạn về đích không cho thêm giờ)'); }
    let next = '';
    if (X.ph === 0) {
      const m = Exam.placeMissing(k);
      next = rec.placedTo ? `<p class="ok"><b>Đã xong 4 bài đầu vào: trung bình ${Exam.fmt(k, rec.placeAvg)} → xếp vào Giai đoạn ${rec.placedTo}: ${esc(EXAMS[k].phases[rec.placedTo].n)} (cổng ${Exam.fmt(k, Exam.target(k, rec.placedTo))}).</b></p>` : `<p>Còn ${m.length} bài đầu vào: ${m.map(s => esc(EXAMS[k].skills[s])).join(', ')}. Làm tiếp để app xếp giai đoạn.</p>`;
    } else if (rec.pass) {
      const g = Exam.skillGate(k, sk);
      next = `<p class="ok">Đạt cổng buổi này. Kỹ năng ${esc(EXAMS[k].skills[sk])}: ${g.n}/2 bài tính cổng${g.ok ? ' — đã qua cổng giai đoạn' : ''}.</p>`;
    } else {
      next = `<p class="warn">Chưa tới cổng ${Exam.fmt(k, T)} của giai đoạn — bình thường khi đang học. Bài đo không tạo bài nợ: kết quả này giúp app biết bạn đang ở đâu; cứ tiếp tục các unit, lần đo sau sẽ thấy tiến bộ.</p>`;
    }
    if (rec.cp >= 0) { const C = Course.c(); next += C?.cp ? `<p>✓ Đã ghi vào bài đo định kỳ. Còn: ${C.cp.parts.filter((p, i) => C.cp.got[i] == null).map(t => esc(Exam.taskName(k, t))).join(', ')} (làm hôm nay hoặc buổi sau).</p>` : '<p class="ok">✓ Xong bài đo định kỳ — tiếp tục unit mới.</p>'; }
    next += `<p class="mute">Hôm nay đã học ${Exam.minsToday()}/${Exam.dayMin()} phút tối thiểu.</p>`;
    let body = '';
    if (sk === 'L' || sk === 'R') {
      body = `<p>${r.ok}/${r.n} câu đúng${k === 'ielts' ? ` · quy đổi ≈ ${Math.round(r.ok / r.n * 40)}/40 → band ${Exam.fmt(k, r.v)} (ước lượng)` : ''}</p>`;
      body += d.items.map((it, i) => `<div class="card sec">${sk === 'L' ? `<details><summary>Lời bài nghe (transcript)</summary>${this.scriptHtml(k, it, i)}</details>` : `<details><summary>Bài đọc</summary><div class="passage ${zh ? 'zh' : ''}">${it.paras ? it.paras.map(p => `<p><b>${esc(p.k)}</b> ${esc(p.t)}</p>`).join('') : esc(it.t)}</div></details>`}${this.qHtml(k, it, i, true)}</div>`).join('');
    } else {
      const crit = Object.entries(r.crit || {});
      const cmax = k === 'ielts' ? 9 : 25;
      body = `${r.summary ? `<div class="card"><h3>Nhận xét chung</h3><p>${esc(r.summary)}</p></div>` : ''}<div class="card"><h3>Theo tiêu chí${k === 'ielts' && sk === 'S' ? ' (không chấm Phát âm)' : ''}</h3><div class="hbars">${crit.map(([c, v]) => `<div class="hb"><span>${esc(c)}</span><span class="tr"><i style="width:${v / cmax * 100}%;background:${k === 'ielts' ? (v >= (T ?? Exam.target(k, Exam.goal(k))) ? 'var(--ok)' : 'var(--warn)') : (v / cmax * 100 >= (T || 75) ? 'var(--ok)' : 'var(--warn)')}"></i></span><span>${v}${k === 'ielts' ? '' : '/25'}</span></div>`).join('')}</div>${k === 'ielts' ? '<p class="mute">Band = trung bình tiêu chí, làm tròn xuống 0.5 (nghiêm hơn thi thật một chút).</p>' : ''}</div>
${r.good?.length ? `<div class="card sec"><h3>Điểm mạnh</h3>${r.good.map(x => `<p class="ok">+ ${esc(x)}</p>`).join('')}</div>` : ''}
${r.errors?.length ? `<div class="card sec"><h3>Lỗi cần sửa</h3>${r.errors.map(e => `<p><span class="bad">✗ ${esc(e.wrong)}</span> → <b class="ok">${esc(e.right)}</b><br><small>${esc(e.why)}</small></p>`).join('')}</div>` : ''}
${r.model ? `<div class="card sec"><h3>Bài/đoạn mẫu tham khảo</h3><p class="${zh ? 'zh' : ''}" style="white-space:pre-wrap">${esc(r.model)}</p><div class="row">${playBtn(r.model.slice(0, 1900), zh ? 'zh' : 'en', 'Nghe bài mẫu')}</div></div>` : ''}
<details class="card sec"><summary>Bài làm của bạn</summary><p style="white-space:pre-wrap" class="${zh ? 'zh' : ''}">${esc(sk === 'W' ? X.ans.w || '' : d.steps.map((s, i) => `${s.part}: ${s.q}\n→ ${X.ans['s' + i] || '(bỏ trống)'}`).join('\n\n'))}</p></details>`;
    }
    const focus = (X.ph && !rec.pass) ? (r.focus || r.improve || []) : (r.improve || []);
    return `<div class="rv ${sk === 'R' ? 'wide' : ''}"><h1>Kết quả · ${esc(Exam.taskName(k, X.task))}</h1>
<div class="row">${verdict}<b style="font-size:40px;font-family:'Space Grotesk'">${Exam.fmt(k, r.v)}</b><span class="mute">${T != null ? 'cổng ' + Exam.fmt(k, T) : ''}${X.over ? ' · quá giờ' : ''}</span></div>${gauge}
${why.length ? `<p class="bad">Chưa đạt vì: ${esc(why.join('; '))}.</p>` : ''}
<div class="card sec"><h3>Hướng tiếp theo</h3>${next}${focus.length ? focus.map(f => `<p>• ${esc(f)}</p>`).join('') : ''}${X.autoN ? `<p class="mute" style="margin-top:8px">✓ ${X.autoN} thẻ (lỗi sai, từ mới) đã vào lịch ôn L1 ngày ${fmtD(addDays(today(), 3))} và Google Calendar — xem cuối trang.</p>` : ''}</div>
${body}
${this.cardsHtml(k)}
<div class="row" style="margin-top:14px"><button class="btn" data-act="exHome" data-k="${k}">Về Lộ trình</button><button class="btn ghost" data-act="go" data-to="hom-nay">Về Hôm nay</button><button class="btn ghost" data-act="go" data-to="danh-gia">Đủ thi chưa?</button></div></div>`;
  },
  /* ---- thẻ ôn từ bài làm: lỗi sai, từ vựng, câu nghe-điền sai ---- */
  cands(k) {
    const X = exState(k); if (X.cands) return X.cands;
    const r = X.res, d = X.data, sk = Exam.skillOf(k, X.task), out = [], src = 'IELTS · ' + Exam.taskName(k, X.task);
    (r.errors || []).forEach((e, i) => out.push({key: 'e' + i, kind: 'err', x: e.right, v: `❌ ${e.wrong} → ✅ ${e.right}${e.why ? ' · ' + e.why : ''}`, c: cardCode(sk, 'err'), s: src}));
    if (sk === 'L') d.items.forEach((it, i) => it.qs.forEach((q, j) => {
      const m = r.marks?.[`q${i}_${j}`]; if (!m || m.right || q.type !== 'gap') return;
      out.push({key: `g${i}_${j}`, kind: 'gap', x: q.a[0], v: `Nghe – điền: ${q.q.replace(/_{2,}/g, '___')}`, c: cardCode('L', 'err'), s: src});
    }));
    [...(d.vocab || []), ...(r.vocab || [])].filter((v, i, a) => a.findIndex(w => w.x === v.x) === i)
      .forEach((v, i) => out.push({key: 'v' + i, kind: 'vocab', x: v.x, v: v.v || '—', c: cardCode(sk, 'vocab'), s: src}));
    return (X.cands = out.filter(c => c.x));
  },
  addCand(k, cd) {
    const X = exState(k); X.saved ||= {};
    if (X.saved[cd.key]) return true;
    const dup = dupOf(cd.x);
    if (dup) { X.saved[cd.key] = 'dup:' + dup.id; return true; }
    const c = newCard({x: cd.x, v: cd.v, c: cd.c, s: cd.s, cf: 'IELTS', tk: X.task});
    if (!Store.add([c])) return false;
    X.saved[cd.key] = c.id; return true;
  },
  /* vào thẳng L1 (ôn sau 3 ngày) và lên Google Calendar — không chờ bấm */
  autoCards(k) {
    const X = exState(k), n = {vocab: 0, err: 0, gap: 0}; let added = 0;
    if (!Store.canWrite) return 0;
    for (const cd of this.cands(k)) {
      if (n[cd.kind] >= AUTO[cd.kind]) continue;
      n[cd.kind]++;
      const before = X.saved?.[cd.key];
      if (this.addCand(k, cd) && !before && !String(X.saved[cd.key]).startsWith('dup:')) added++;
    }
    X.autoN = added;
    return added;
  },
  cardsHtml(k) {
    const X = exState(k), list = this.cands(k); if (!list.length) return '';
    const row = cd => {
      const s = X.saved?.[cd.key], dup = String(s || '').startsWith('dup:');
      const btn = !s ? `<button class="btn ghost sm" data-act="exCard" data-k="${k}" data-key="${esc(cd.key)}">+ Thẻ ôn</button>`
        : dup ? '<span class="chip">đã có trong sổ</span>'
        : `<span class="chip lv1">L1 · ôn ${fmtD(addDays(today(), 3))}</span><button class="btn ghost sm" data-act="exUncard" data-k="${k}" data-key="${esc(cd.key)}" title="Bỏ thẻ này khỏi lịch ôn">Bỏ</button>`;
      return `<div class="item" style="cursor:default"><div><div class="t">${cd.kind === 'err' ? '<span class="bad">✗</span> ' : ''}${esc(cd.x)}</div><div class="v">${esc(cd.v)}</div></div><div class="meta">${btn}</div></div>`;
    };
    const groups = [['Lỗi sai → cách đúng', list.filter(c => c.kind === 'err')], ['Câu nghe-điền sai (luyện nghe & chính tả)', list.filter(c => c.kind === 'gap')], ['Từ vựng & cụm của bài', list.filter(c => c.kind === 'vocab')]];
    const left = list.filter(c => !X.saved?.[c.key]).length;
    return `<div class="card sec"><h3>Thẻ ôn L1 → L4 (Google Calendar)</h3>
<p class="mute">${X.autoN ? `Đã tự đưa <b>${X.autoN} thẻ</b> quan trọng nhất vào lịch ôn: L1 ngày ${fmtD(addDays(today(), 3))} → L2 +7 ngày → L3 +3 tuần → L4 +2 tháng; mỗi ngày ôn hiện trên Google Calendar. ` : ''}Bấm "Bỏ" nếu đã chắc chắn thuộc; "+ Thẻ ôn" để thêm phần còn lại.</p>
${groups.filter(([, a]) => a.length).map(([t, a]) => `<h4 style="margin:12px 0 6px">${esc(t)}</h4><div class="list">${a.map(row).join('')}</div>`).join('')}
${left ? `<div class="row" style="margin-top:10px"><button class="btn sm" data-act="exCardAll" data-k="${k}">Thêm nốt ${left} thẻ</button></div>` : ''}</div>`;
  },
  after(k) {
    const X = exState(k), main = $('#main');
    if (X.view !== 'run') return;
    main.oninput = e => {
      const el = e.target; if (!el.dataset?.ans) return;
      X.ans[el.dataset.ans] = el.value;
      if (el.id === 'exW') { const R = Gen.req(k, X.task, X), n = wordsEN(el.value); const c = $('#exWc'); if (c) { c.textContent = `${n} / ${R.min} ${R.unit}`; c.className = n >= R.min ? 'ok' : 'mute'; } }
    };
    main.onchange = e => { const el = e.target; if (el.type === 'radio' && el.dataset.ans) X.ans[el.dataset.ans] = el.value; if (el.id === 'exNote') X.ans.note = el.value; };
    const st = X.data.steps?.[X.si];
    if (st && st.kind === 'q' && X.autoQ !== X.si) { X.autoQ = X.si; Voice.say(st.q, 'en'); }
    if (st && st.kind === 'cue' && !X.prepT0) X.prepT0 = Date.now();
  },
};
/* timers */
setInterval(() => {
  if (UI.route !== 'ielts') return;
  const X = exState('ielts'); if (X.view !== 'run' || !X.t0) return;
  const el = $('#exTimer'); if (el) { const left = X.mins * 60 - Math.round((Date.now() - X.t0) / 1000); el.textContent = ExamUI.clock(left); el.classList.toggle('bad', left < 0); }
  const s = $('#exStepT'); if (s) s.textContent = Math.round((X.tm[X.si] || 0) + (Date.now() - X.stepT0) / 1000) + 's';
  const p = $('#exPrep'); if (p && X.prepT0) { const left = 60 - Math.round((Date.now() - X.prepT0) / 1000); p.textContent = left > 0 ? `Chuẩn bị: còn ${left}s` : 'Hết giờ chuẩn bị — bắt đầu nói!'; p.classList.toggle('bad', left <= 0); }
}, 1000);

UI.views.ielts = {
  busy() { return ['gen', 'run', 'grading'].includes(exState('ielts').view) || ['gen', 'run', 'grading'].includes(cxState().view) || coBusy(); },
  key() { const X = exState('ielts'), C = cxState(), O = coState(); return O.view ? 'u' + O.view + ':' + O.step + ':' + (O.pi || 0) : C.view ? 'c' + C.view + ':' + (C.si || 0) + (C.res?.[C.sks?.[C.si]] ? 'r' : '') : X.view + ':' + (X.si || 0); },
  html() {
    const k = 'ielts', wait = loadingBlock(); if (wait) return `<h1>Lộ trình IELTS</h1>${wait}`;
    if (coState().view) return Course.html();
    if (cxState().view) return Circuit.html();
    const X = exState(k);
    if (X.view === 'gen') return ExamUI.genHtml(k);
    if (X.view === 'run') return ExamUI.runHtml(k);
    if (X.view === 'grading') return ExamUI.gradingHtml(k);
    if (X.view === 'done' && X.res) return ExamUI.doneHtml(k);
    return Course.homeHtml();
  },
  after() { if (coState().view) Course.after(); else if (cxState().view) Circuit.after(); else ExamUI.after('ielts'); },
  /* a finished result is shown once; coming back to Lộ trình later shows the roadmap */
  leave() { const X = exState('ielts'), C = cxState(); if (X.view === 'done') { X.view = 'home'; X.res = null; } if (C.view === 'done') UI.state.cx = {view: null}; if (coState().view === 'done') UI.state.co = {view: null}; },
};

ACT.exStart = b => {
  if (b.dataset.t === 'C') return ACT.cxStart(b);
  if (coBusy()) { location.hash = '#ielts'; return toast('Đang có bước học dở — làm xong hoặc bấm "Dừng" trước.'); }
  UI.state.co = {view: null};
  if (cxState().view && cxState().view !== 'done') { location.hash = '#ielts'; return toast('Đang có chuỗi dở — làm xong hoặc bấm "Dừng" trước.'); }
  UI.state.cx = {view: null};
  const X = exState(b.dataset.k);
  if (['gen', 'run', 'grading'].includes(X.view)) { location.hash = '#ielts'; return toast('Đang có bài dở — làm xong hoặc bấm "Bỏ bài" trước.'); }
  if (UI.route !== 'ielts') location.hash = '#ielts';
  ExamUI.start(b.dataset.k, b.dataset.t);
};
ACT.exCancel = b => { exState(b.dataset.k).ctl?.abort(); exState(b.dataset.k).view = 'home'; UI.render(true); };
ACT.exHome = b => { const X = exState(b.dataset.k); X.view = 'home'; X.res = null; UI.render(true); };
ACT.exQuit = async b => { if (await UI.confirm('Bỏ bài này? Bài chưa nộp sẽ không được tính.', 'Bỏ bài')) { Voice.stop(); Mic.stop(); exState(b.dataset.k).view = 'home'; UI.render(true); } };
ACT.exUp = b => Exam.advance(b.dataset.k);
ACT.exSubmit = b => ExamUI.submit(b.dataset.k);
ACT.exPlay = b => {
  const k = b.dataset.k, X = exState(k), i = Number(b.dataset.i), it = X.data.items[i];
  if ((X.plays[i] || 0) >= ExamUI.maxPlays(X)) return;
  X.plays[i] = (X.plays[i] || 0) + 1;
  ExamUI.collect(k);
  const sp = [...new Set(it.script.map(l => l.sp))];
  Voice.lines(it.script.map(l => ({text: l.t, voice: VOICES[sp.indexOf(l.sp) % VOICES.length]})), 'en');
  b.disabled = X.plays[i] >= ExamUI.maxPlays(X);
  b.innerHTML = `${ICON.play}Nghe lại (còn ${ExamUI.maxPlays(X) - X.plays[i]} lượt)`;
};
ACT.exNextStep = b => {
  const k = b.dataset.k, X = exState(k);
  ExamUI.collect(k); Mic.stop(); Voice.stop(); ExamUI.stamp(X);
  if (!(X.ans['s' + X.si] || '').trim()) toast('Bạn bỏ trống câu này — sẽ bị trừ điểm.');
  X.si = Math.min(X.si + 1, X.data.steps.length - 1); X.stepT0 = Date.now(); X.prepT0 = 0;
  UI.render(true);
};
ACT.exCard = b => { const k = b.dataset.k, cd = ExamUI.cands(k).find(c => c.key === b.dataset.key); if (cd && ExamUI.addCand(k, cd)) { UI.render(true); Cal.sync(); } };
ACT.exCardAll = b => { const k = b.dataset.k; for (const cd of ExamUI.cands(k)) ExamUI.addCand(k, cd); UI.render(true); Cal.sync(); };
ACT.exUncard = b => {
  const k = b.dataset.k, X = exState(k), id = X.saved?.[b.dataset.key];
  if (!id || String(id).startsWith('dup:')) return;
  if (Store.get(id)) Store.remove(id);
  delete X.saved[b.dataset.key]; X.autoN = Math.max(0, (X.autoN || 1) - 1);
  UI.render(true); Cal.sync();
};
