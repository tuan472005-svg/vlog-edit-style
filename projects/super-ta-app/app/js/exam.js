/* exam.js — IELTS & HSK: đầu vào → 3 giai đoạn, ~20 phút/ngày, chấm nghiêm, chưa đạt thì làm lại có hướng dẫn */
'use strict';
const BAND_RA = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 2]];
const BAND_RG = [[40, 9], [39, 8.5], [37, 8], [36, 7.5], [34, 7], [32, 6.5], [30, 6], [27, 5.5], [23, 5], [19, 4.5], [15, 4], [12, 3.5], [9, 3], [6, 2.5], [0, 2]];
const BAND_L = IELTS_BAND_40;
const toBand = (raw, table) => (table.find(([r]) => raw >= r) || [0, 2])[1];
const halfDown = x => Math.floor(x * 2 + 1e-9) / 2;
const SK = ['L', 'R', 'W', 'S'];
const LET = 'ABCD';
const VOICES = ['airy', 'buttery', 'glassy', 'rounded'];
const wordsEN = s => (String(s || '').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
const charsZH = s => [...String(s || '')].filter(ch => HAN.test(ch)).length;
const arr = x => Array.isArray(x) ? x : x == null ? [] : [x];
const str = x => (x == null ? '' : String(x)).trim();

const Exam = {
  ex(k) { return Store.exam[k] || {}; },
  phase(k) { return clamp(Number(this.ex(k).phase) || 0, 0, 3); },
  target(k, ph = this.phase(k)) {
    if (!ph) return null;
    if (k === 'ielts') return ph >= 3 ? (Number(Store.settings.ieltsTarget) || 7) : EXAMS.ielts.phases[ph].target;
    return EXAMS.hsk.phases[ph].target;
  },
  tol(k) { return k === 'ielts' ? 0.5 : 10; },
  lvl(ph) { return EXAMS.hsk.phases[ph]?.lvl || 5; },
  goal(k) { return k === 'ielts' ? 3 : (Number(Store.settings.hskTarget) === 6 ? 3 : 2); },
  fmt(k, v) { return v == null || isNaN(v) ? '—' : k === 'ielts' ? Number(v).toFixed(1) : Math.round(v) + '%'; },
  isOn(k) {
    const p = Store.settings.plan;
    if (p === 'both' || !p) return true;
    if (p === 'alt') return (Math.abs(dDiff('2026-01-01', today())) % 2 === 0) === (k === 'ielts');
    return p === k;
  },
  skillOf(k, task) { return EXAMS[k].tasks[task]?.s || String(task)[0]; },
  taskName(k, task) { return EXAMS[k].tasks[task]?.n || task; },
  hist(k, sk) { return (this.ex(k).hist || {})[sk] || []; },
  skillGate(k, sk, ph = this.phase(k)) {
    const T = this.target(k, ph), a = this.hist(k, sk).filter(h => h.p === ph).slice(-3);
    const avg = a.length ? a.reduce((s, h) => s + Number(h.v), 0) / a.length : null;
    const min = a.length ? Math.min(...a.map(h => Number(h.v))) : null;
    return {n: a.length, avg, min, T, ok: T != null && a.length >= 3 && avg >= T && min >= T - this.tol(k)};
  },
  allOk(k) { return this.phase(k) > 0 && SK.every(s => this.skillGate(k, s).ok); },
  placeMissing(k) { const pl = this.ex(k).place || {}; return SK.filter(s => pl[s] == null); },
  placeTask(k, sk) { return k === 'ielts' ? {L: 'L', R: 'R', W: 'W2', S: 'S'}[sk] : sk; },
  todayTask(k) {
    const ph = this.phase(k), ex = this.ex(k);
    if (ph === 0) { const m = this.placeMissing(k), t = this.placeTask(k, m[0] || 'L'); return {task: t, n: 'Đầu vào · ' + this.taskName(k, t), why: `Bài đầu vào ${5 - m.length}/4 — để app xếp đúng giai đoạn`, place: true}; }
    if (ex.redo?.task) return {task: ex.redo.task, n: 'Làm lại · ' + this.taskName(k, ex.redo.task), why: 'Buổi trước CHƯA ĐẠT — ' + (ex.redo.focus?.[0] || 'làm lại có hướng dẫn'), redo: true};
    const t = EXAMS[k].week[new Date().getDay()];
    return {task: t, n: this.taskName(k, t), why: 'Lịch tuần · ' + WEEKDAYS[new Date().getDay()]};
  },
  doneToday(k) { return Sessions.list.some(s => s.kind === 'exam' && s.ex === k && s.d === today()); },
  gate(k) {
    if (!this.isOn(k) || !Store.loaded) return {block: null};
    const ph = this.phase(k), nm = EXAMS[k].name, ex = this.ex(k);
    if (ph === 0) return {block: `${nm}: còn ${this.placeMissing(k).length}/4 bài đầu vào — làm để app xếp đúng giai đoạn.`};
    if (ex.redo?.task) return {block: `${nm}: bài ${this.taskName(k, ex.redo.task)} gần nhất CHƯA ĐẠT — buổi tới bắt buộc làm lại có hướng dẫn.`};
    if (this.allOk(k)) return {block: ph < this.goal(k) ? `${nm}: đủ điều kiện lên giai đoạn ${ph + 1} — vào ${nm} để xác nhận.` : `${nm}: đã vững mức mục tiêu${k === 'hsk' ? ' HSK ' + EXAMS.hsk.phases[ph].lvl : ''} (${this.fmt(k, this.target(k))}) — nên đăng ký thi thật.`};
    return {block: null};
  },
  summaryHtml(k) {
    const ph = this.phase(k), T = this.target(k), max = k === 'ielts' ? 9 : 100;
    const rows = SK.map(sk => {
      const h = this.hist(k, sk), last = h[h.length - 1], g = this.skillGate(k, sk);
      const w = last ? clamp(Number(last.v) / max * 100, 0, 100) : 0;
      return `<div class="hb"><span>${esc(EXAMS[k].skills[sk])}</span><span class="tr" style="position:relative"><i style="width:${w}%;background:${!last ? 'var(--l0)' : g.ok ? 'var(--ok)' : T != null && Number(last.v) >= T ? 'var(--l4)' : 'var(--warn)'}"></i>${T != null ? `<b class="tgt" style="left:${T / max * 100}%"></b>` : ''}</span><span>${last ? this.fmt(k, last.v) : '—'}</span></div>`;
    }).join('');
    return `<p style="margin-top:10px"><b>${EXAMS[k].name}</b> · ${ph ? `Giai đoạn ${ph} · cổng ${this.fmt(k, T)}` : 'chưa xong đầu vào'}</p><div class="hbars">${rows}</div>`;
  },
  pickTopic(k) {
    const used = Sessions.list.filter(s => s.kind === 'exam' && s.ex === k).slice(0, 8).map(s => s.topic);
    const pool = EXAMS[k].topics.filter(t => !used.includes(t));
    const a = pool.length ? pool : EXAMS[k].topics;
    return a[Math.floor(Math.random() * a.length)];
  },
  /* store a finished session; returns {pass, placedTo, redoStop} */
  async record(k, X, v, extra = {}) {
    const ph = this.phase(k), sk = this.skillOf(k, X.task), T = this.target(k), ex = this.ex(k);
    const pass = ph === 0 ? null : (v >= T && !(ph >= Exam.goal(k) && X.over));
    const hist = [...this.hist(k, sk), {d: today(), v, p: ph, t: X.task}].slice(-40);
    const patch = {hist: {[sk]: hist}};
    const out = {pass, placedTo: null, redoStop: false};
    if (ph === 0) {
      const place = {...(ex.place || {}), [sk]: v};
      patch.place = {[sk]: v};
      if (SK.every(s => place[s] != null)) {
        const avg = SK.reduce((a, s) => a + Number(place[s]), 0) / 4;
        out.placedTo = Math.min(Exam.goal(k), k === 'ielts' ? (avg < 5.5 ? 1 : avg < 6.5 ? 2 : 3) : (avg < 60 ? 1 : avg < 80 ? 2 : 3));
        out.placeAvg = avg;
        patch.phase = out.placedTo;
        patch.up = [...(ex.up || []), {d: today(), from: 0, to: out.placedTo}].slice(-20);
      }
    } else if (!pass) {
      const tries = ex.redo?.task === X.task ? (Number(ex.redo.tries) || 1) + 1 : 1;
      if (tries <= 2) patch.redo = {task: X.task, focus: arr(extra.focus).map(str).filter(Boolean).slice(0, 3), tries, d: today(), v};
      else { patch.redo = null; out.redoStop = true; }
    } else if (ex.redo?.task === X.task) patch.redo = null;
    const next = {...ex, ...patch, hist: {...(ex.hist || {}), [sk]: hist}};
    if (patch.place) next.place = {...(ex.place || {}), ...patch.place};
    Store.exam = {...Store.exam, [k]: next};
    try { await Store.saveExam({[k]: patch}); } catch (e) { /* toast shown */ }
    const s = {kind: 'exam', ex: k, task: X.task, skill: sk, d: today(), ts: Date.now(), dur: Math.round((Date.now() - (X.t0 || Date.now())) / 1000), v, score: k === 'ielts' ? Math.round(v / 9 * 100) : Math.round(v), pass, ph, topic: X.topic || '', over: !!X.over};
    if (k === 'ielts') s.band = v;
    if (extra.crit) s.crit = extra.crit;
    if (extra.summary) s.sum = String(extra.summary).slice(0, 500);
    Store.saveSession(s);
    return out;
  },
  async advance(k) {
    const ph = this.phase(k);
    if (!this.allOk(k) || ph >= this.goal(k)) return;
    const ex = this.ex(k);
    const patch = {phase: ph + 1, redo: null, up: [...(ex.up || []), {d: today(), from: ph, to: ph + 1}].slice(-20)};
    Store.exam = {...Store.exam, [k]: {...ex, ...patch}};
    try { await Store.saveExam({[k]: patch}); toast(`Đã lên giai đoạn ${ph + 1}: ${EXAMS[k].phases[ph + 1].n}.`); } catch (e) {}
    UI.render(true);
  },
};

/* ---------------- đề: prompt + kiểm tra cấu trúc ---------------- */
const Gen = {
  diff(k, ph) {
    if (k === 'ielts') return ['hỗn hợp band 5–7 (bài xếp lớp)', 'band 5–5.5 (vừa sức, câu rõ ràng)', 'band 6–6.5 (như đề thật mức trung bình)', 'band 7–8 (như đề thật khó)'][ph];
    const l = Exam.lvl(ph);
    return `HSK ${l} (từ vựng trong phạm vi HSK ${l} chuẩn 2021, tối đa 5–10% từ khó hơn)`;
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
    if (k === 'ielts') {
      const head = `Bạn là chuyên gia ra đề IELTS (định dạng 2026, thi trên máy; dạng câu hỏi và thang điểm không đổi). Độ khó: ${this.diff(k, ph)}. Chủ đề: ${topic}.`;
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
      if (task === 'S3') return `${head}
Soạn 1 bài Speaking IELTS Part 3: "theme" (chủ đề thảo luận), "qs": 5 câu hỏi thảo luận trừu tượng tăng dần độ khó (so sánh, nguyên nhân–hệ quả, dự đoán tương lai, đánh giá chính sách);
${this.common(X)}
Chỉ trả JSON: {"theme":"...","qs":["..."],"tips":["..."],"vocab":[{"x":"...","v":"..."}]}`;
    }
    const l = Exam.lvl(ph);
    const head = `Bạn là chuyên gia ra đề HSK theo chuẩn HSK 3.0 (áp dụng cho HSK 1–6 từ 12/2026). Chữ giản thể. Độ khó: ${this.diff(k, ph)}. Chủ đề: ${topic}.`;
    if (task === 'L') {
      const n = {4: 180, 5: 260, 6: 340}[l];
      return `${head}
Soạn 1 bài 听力: "items" gồm 5 mục: 4 mục là hội thoại ngắn (2–4 lượt, "sp" là "男" hoặc "女") kèm 1 câu hỏi; mục 5 là 1 đoạn dài (khoảng ${n} chữ, hội thoại hoặc độc thoại) kèm 4 câu hỏi. Tổng 8 câu hỏi.
Mỗi lượt lời: "t" (chữ Hán) và "py" (pinyin có dấu). Mỗi câu hỏi: "q" (câu hỏi tiếng Trung như băng đọc, vd "问：男的是什么意思？"), "opts" 4 phương án tiếng Trung (không ghi A/B), "a" chữ cái đúng, "why" giải thích tiếng Việt.
${this.common(X, true)}
Chỉ trả JSON: {"items":[{"script":[{"sp":"男","t":"...","py":"..."}],"qs":[{"q":"...","opts":["...","...","...","..."],"a":"B","why":"..."}]}],"tips":["..."],"vocab":[{"x":"...","p":"...","v":"..."}]}`;
    }
    if (task === 'R') {
      const [c1, c2, c3] = {4: [120, 250, 80], 5: [180, 400, 120], 6: [250, 550, 150]}[l];
      return `${head}
Soạn 1 bài 阅读 gồm 3 phần trong "passages":
(1) 选词填空: đoạn văn khoảng ${c1} chữ có 3 chỗ trống đánh dấu ①②③, 3 câu hỏi tương ứng ("q": "①"…), mỗi câu 4 phương án từ/cụm;
(2) 阅读理解: bài khoảng ${c2} chữ + 4 câu hỏi;
(3) 1 đoạn ngắn khoảng ${c3} chữ + 1 câu "与这段话意思一致的是：".
Mỗi câu hỏi: "q", "opts" 4 phương án tiếng Trung (không ghi A/B), "a" chữ cái đúng, "why" giải thích tiếng Việt.
${this.common(X, true)}
Chỉ trả JSON: {"passages":[{"t":"...","qs":[{"q":"...","opts":["...","...","...","..."],"a":"A","why":"..."}]}],"tips":["..."],"vocab":[{"x":"...","p":"...","v":"..."}]}`;
    }
    if (task === 'W') {
      const W = this.hskW(X);
      return `${head}
Soạn 1 đề 书写 ${W.mode === 'words' ? `用词写短文: cho đúng 5 từ (cấp HSK ${l}) liên quan chủ đề, yêu cầu viết đoạn văn ≥ ${W.min} chữ dùng đủ cả 5 từ` : `话题作文: 1 đề viết theo chủ đề, yêu cầu ≥ ${W.min} chữ, có quan điểm và ví dụ`}.
"prompt": đề bằng tiếng Trung; "prompt_vi": dịch tiếng Việt; "words": ${W.mode === 'words' ? '5 từ bắt buộc' : '[]'}; "plan": dàn ý gợi ý 3–4 dòng tiếng Việt; ${this.common(X, true)}
Chỉ trả JSON: {"prompt":"...","prompt_vi":"...","words":[],"plan":["..."],"tips":["..."],"vocab":[{"x":"...","p":"...","v":"..."}]}`;
    }
    const n = {4: 50, 5: 80, 6: 110}[l];
    return `${head}
Soạn 1 bài 口语 kiểu HSK 3.0 (5 câu):
"retell": 2 đoạn ngắn (mỗi đoạn khoảng ${n} chữ, câu rõ ràng đúng cấp) để nghe rồi kể lại, kèm "py";
"scene": 1 cảnh để miêu tả — vì app không có tranh, hãy tả cảnh bằng tiếng Việt 2–3 câu cụ thể (người, nơi, hành động, cảm xúc);
"qs": 2 câu hỏi tiếng Trung để trả lời (mỗi câu nói 1–2 phút), kèm "py" và "vi" (dịch);
${this.common(X, true)}
Chỉ trả JSON: {"retell":[{"t":"...","py":"..."}],"scene":"...","qs":[{"q":"...","py":"...","vi":"..."}],"tips":["..."],"vocab":[{"x":"...","p":"...","v":"..."}]}`;
  },
  hskW(X) {
    const l = Exam.lvl(X.ph);
    if (!X.wmode) {
      const nW = Sessions.list.filter(s => s.kind === 'exam' && s.ex === 'hsk' && s.skill === 'W').length;
      X.wmode = l === 4 ? 'words' : l === 6 ? 'topic' : (nW % 2 ? 'topic' : 'words');
    }
    const min = X.wmode === 'words' ? {4: 80, 5: 100, 6: 150}[l] : {4: 150, 5: 200, 6: 300}[l];
    const mins = X.wmode === 'words' ? (l === 4 ? 15 : 20) : (l === 6 ? 35 : 30);
    return {mode: X.wmode, min, mins};
  },
  minutes(k, task, X) {
    if (k === 'ielts') return {L: 20, R: 20, W1: 20, W2: X.ph === 1 ? 20 : 40, S: 15, S3: 12}[task] || 20;
    return task === 'W' ? this.hskW(X).mins : {L: 15, R: 20, S: 15}[task] || 20;
  },
  req(k, task, X) {
    if (k === 'ielts') return task === 'W1' ? {min: 150, unit: 'từ'} : X.ph === 1 ? {min: 150, unit: 'từ', note: 'Giai đoạn 1: viết Mở bài + 1 đoạn Thân bài (đúng cấu trúc), chưa cần cả bài.'} : {min: 250, unit: 'từ'};
    return {min: this.hskW(X).min, unit: 'chữ Hán', note: 'Gõ chữ Hán bằng bộ gõ pinyin (HSK thi trên máy cũng vậy).'};
  },
  /* normalise the AI's JSON into one shape; null when unusable */
  check(k, task, j, X) {
    if (!j || typeof j !== 'object') return null;
    const tips = arr(j.tips).map(str).filter(Boolean).slice(0, 5);
    const vocab = arr(j.vocab).filter(v => v && str(v.x)).map(v => ({x: str(v.x), p: str(v.p), v: str(v.v)})).slice(0, 10);
    const qn = q => {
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
    };
    const qs = list => arr(list).map(qn).filter(Boolean);
    const line = x => ({sp: str(x?.sp) || 'A', t: str(x?.t), py: str(x?.py)});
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
    if (k === 'ielts' && X.task.startsWith('W')) {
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
    if (k === 'ielts') {
      const qa = d.steps.map((s, i) => `${s.part} · Câu hỏi: ${s.q}${s.bullets?.length ? ' (' + s.bullets.join('; ') + '; ' + s.end + ')' : ''}\nTrả lời (${Math.round((X.tm[i] || 0))} giây): ${X.ans['s' + i] || '(bỏ trống)'}`).join('\n\n');
      return `Bạn là giám khảo IELTS Speaking, chấm theo band descriptors công khai. Chấm NGHIÊM trên bản chép lời (do nhận dạng giọng nói tạo ra hoặc người học gõ, có thể sai vài từ đồng âm — không trừ điểm vì lỗi chính tả/dấu câu). KHÔNG chấm Phát âm vì không có âm thanh.
${qa}
Cho điểm nguyên 0–9: FC (Fluency & Coherence: độ dài, phát triển ý, mạch lạc), LR, GRA. Câu trả lời quá ngắn (Part 1 dưới 2 câu, Part 2 dưới 1 phút / dưới ~120 từ, Part 3 không giải thích lý do) phải bị trừ FC.
Chỉ trả JSON: {"crit":{"FC":6,"LR":6,"GRA":6},"summary":"nhận xét 2–3 câu tiếng Việt","good":["..."],"errors":[{"wrong":"trích chỗ sai","right":"sửa","why":"≤ 15 từ tiếng Việt"}],"improve":["3 việc cụ thể, tiếng Việt"],"model":"câu trả lời mẫu band ${(Math.max(T || 6.5, 6.5) + 0.5).toFixed(1)} cho ${X.task === 'S' ? 'Part 2' : 'câu Part 3 khó nhất'}, khoảng 120–160 từ, giọng nói tự nhiên","vocab":[{"x":"cụm nói tự nhiên","v":"nghĩa + dùng khi nào"}]}`;
    }
    const l = Exam.lvl(ph);
    if (X.task === 'W') {
      const text = X.ans.w || '', n = charsZH(text), R = Gen.req(k, 'W', X);
      return `Bạn là giám khảo 书写 HSK ${l} (HSK 3.0). Chấm NGHIÊM bài viết theo 4 tiêu chí, mỗi tiêu chí 0–25 điểm: 内容 (đúng đề, đủ ý${d.words.length ? ', dùng đủ và đúng 5 từ bắt buộc: ' + d.words.join('、') : ''}), 结构 (bố cục, liên kết câu), 词汇 (đúng, phong phú, đúng cấp), 语法 (ngữ pháp, chữ Hán viết đúng). Bài có ${n} chữ Hán (yêu cầu ≥ ${R.min}); thiếu chữ thì trừ mạnh 内容; viết bằng pinyin thay chữ Hán thì 0 điểm phần đó.
Đề: """${d.prompt}"""
Bài làm (${Math.round((Date.now() - X.t0) / 60000)} phút):
"""${text.slice(0, 4000)}"""
Chỉ trả JSON: {"crit":{"内容":20,"结构":18,"词汇":17,"语法":15},"summary":"nhận xét 2–3 câu tiếng Việt","good":["..."],"errors":[{"wrong":"trích chỗ sai","right":"sửa (chữ Hán)","why":"giải thích tiếng Việt ≤ 15 từ"}],"improve":["3 việc cụ thể, tiếng Việt"],"model":"bài mẫu tham khảo khoảng ${R.min} chữ đúng cấp HSK ${l}","vocab":[{"x":"汉字","p":"pinyin","v":"nghĩa + dùng thay cho chỗ nào"}]}`;
    }
    const qa = d.steps.map((s, i) => `${s.part}\n${s.kind === 'retell' ? 'Đoạn gốc' : s.kind === 'scene' ? 'Cảnh (tả bằng tiếng Việt)' : 'Câu hỏi'}: ${s.q}\nNgười học nói (${Math.round(X.tm[i] || 0)} giây): ${X.ans['s' + i] || '(bỏ trống)'}`).join('\n\n');
    return `Bạn là giám khảo 口语 HSK ${l} (HSK 3.0). Chấm NGHIÊM trên bản chép lời (nhận dạng giọng nói hoặc gõ phím; bỏ qua lỗi đồng âm do máy). KHÔNG chấm phát âm/thanh điệu vì không có âm thanh. Trả lời bằng tiếng Việt hoặc pinyin không dấu thay vì tiếng Trung thì phần đó coi như không đạt.
${qa}
4 tiêu chí, mỗi tiêu chí 0–25: 完整 (đủ ý, kể lại đúng nội dung, trả lời đúng câu hỏi), 流利 (độ dài, mạch lạc), 词汇 (đúng, đúng cấp), 语法.
Chỉ trả JSON: {"crit":{"完整":18,"流利":16,"词汇":17,"语法":15},"summary":"nhận xét 2–3 câu tiếng Việt","good":["..."],"errors":[{"wrong":"...","right":"...","why":"tiếng Việt"}],"improve":["3 việc cụ thể, tiếng Việt"],"model":"câu trả lời mẫu cho câu hỏi cuối, đúng cấp HSK ${l}","vocab":[{"x":"汉字","p":"pinyin","v":"nghĩa"}]}`;
  },
  parse(k, X, r) {
    const crit = {};
    for (const [key, val] of Object.entries(r?.crit || {})) { const n = Number(val); if (Number.isFinite(n)) crit[key] = k === 'ielts' ? clamp(Math.round(n), 0, 9) : clamp(Math.round(n), 0, 25); }
    const vals = Object.values(crit);
    if (vals.length < 3) return null;
    let v = k === 'ielts' ? halfDown(vals.reduce((a, b) => a + b, 0) / vals.length) : clamp(vals.reduce((a, b) => a + b, 0), 0, 100);
    const text = X.task.startsWith('W') ? (X.ans.w || '') : X.data.steps.map((s, i) => X.ans['s' + i] || '').join(' ');
    if (k === 'ielts' && wordsEN(text) < 30) v = Math.min(v, 3);
    if (k === 'hsk' && charsZH(text) < 20) v = Math.min(v, 20);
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
function exState(k) { return (UI.state['ex_' + k] ||= {view: 'home'}); }
const gapNorm = s => Grade.deacc(String(s || '').toLowerCase()).replace(/[’`]/g, "'").replace(/:/g, '.').replace(/[^a-z0-9.'\s-]/g, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim();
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
  /* ---- trang chính ---- */
  homeHtml(k) {
    const E = EXAMS[k], ph = Exam.phase(k), T = Exam.target(k), S = Store.settings, tt = Exam.todayTask(k), done = Exam.doneToday(k), max = k === 'ielts' ? 9 : 100;
    if (!Sessions.loaded) Sessions.load();
    const title = k === 'ielts' ? `IELTS ${S.ieltsType === 'general' ? 'General Training' : 'Academic'} · mục tiêu ${Number(S.ieltsTarget).toFixed(1)}` : `HSK · mục tiêu HSK ${S.hskTarget}`;
    const G = Exam.goal(k);
    const phases = E.phases.map(p => `<li class="${p.id < ph ? 'done' : p.id === ph ? 'on' : p.id > G ? 'opt' : ''}"><b>${p.id === 0 ? 'Đầu vào' : 'GĐ ' + p.id + ' · ' + esc(p.n)}</b><span>${p.id === 0 ? 'xếp giai đoạn' : p.id > G && p.id > ph ? 'vượt mục tiêu · tuỳ chọn' : 'cổng ' + Exam.fmt(k, Exam.target(k, p.id)) + (p.id === G ? ' · đích' : '')}</span></li>`).join('');
    const skills = SK.map(sk => {
      const h = Exam.hist(k, sk), g = Exam.skillGate(k, sk), last = h[h.length - 1];
      const st = ph === 0 ? (Exam.ex(k).place?.[sk] != null ? '<span class="chip">đã làm đầu vào</span>' : '<span class="chip">chưa làm</span>') : g.ok ? '<span class="chip ok">✓ qua cổng</span>' : `<span class="chip">${g.n}/3 buổi${g.avg != null ? ' · TB ' + Exam.fmt(k, g.avg) : ''}</span>`;
      return `<div class="card"><div class="row"><b style="flex:1">${esc(E.skills[sk])}</b><span class="big2">${last ? Exam.fmt(k, last.v) : '—'}</span></div>${Chart.spark(h.slice(-10).map(x => Number(x.v)), T, max)}<div class="row">${st}</div></div>`;
    }).join('');
    const gateRows = ph ? SK.map(sk => { const g = Exam.skillGate(k, sk); return `<li class="${g.ok ? 'ok' : ''}">${g.ok ? '✓' : '○'} ${esc(E.skills[sk])}: ${g.n}/3 buổi${g.n ? ` · TB ${Exam.fmt(k, g.avg)} · thấp nhất ${Exam.fmt(k, g.min)}` : ''}</li>`; }).join('') : '';
    const ok = Exam.allOk(k);
    const redo = Exam.ex(k).redo;
    const wk = [1, 2, 3, 4, 5, 6, 0].map(d => `<tr><td>${WEEKDAYS[d]}</td><td>${esc(Exam.taskName(k, E.week[d]))}</td><td>${Gen.minutes(k, E.week[d], {ph, wmode: 'words'})}'</td></tr>`).join('');
    const recent = Sessions.list.filter(s => s.kind === 'exam' && s.ex === k).slice(0, 8);
    return `<h1>${esc(title)}</h1>
<ol class="phases">${phases}</ol>
${ph ? `<p class="mute">${esc(E.phases[ph].d)}${ph >= G ? ' <b>⏱ Giai đoạn đích: làm đúng giờ như thi thật — nộp trễ quá 30 giây là CHƯA ĐẠT dù điểm cao.</b>' : ''}</p>` : `<p class="mute">${esc(E.phases[0].d)} Mỗi bài ~20 phút; làm lần lượt (còn ${Exam.placeMissing(k).length}/4).</p>`}
<section class="hero sec">
  <div><small>Buổi hôm nay${Exam.isOn(k) ? '' : ' (hôm nay theo kế hoạch xen kẽ là ngày môn kia)'}</small>
    <div class="big2" style="font-size:clamp(26px,4vw,38px);margin:8px 0">${esc(tt.n)}</div>
    <p class="mute">${esc(tt.why)} · ~${Gen.minutes(k, tt.task, {ph, wmode: 'words'})} phút</p>
    ${redo?.focus?.length ? `<p style="color:#ffb3c8">Tập trung: ${redo.focus.map(esc).join(' · ')}</p>` : ''}
    <div class="row" style="margin-top:10px"><button class="btn" data-act="exStart" data-k="${k}" data-t="${tt.task}" ${AI.ok() ? '' : 'disabled'}>${done ? 'Luyện thêm' : 'Bắt đầu'}</button>${done ? '<span class="chip ok" style="background:#45d69f;color:#06222e">✓ Đã học hôm nay</span>' : ''}</div>
    ${AI.ok() ? '' : '<p class="mute">Cần cho phép app dùng Claude để tạo đề và chấm bài.</p>'}
  </div>
  <div><small>${ph ? `${ph < G ? 'Cổng lên giai đoạn ' + (ph + 1) : 'Cổng đích (mục tiêu)'}: mỗi kỹ năng 3 buổi gần nhất TB ≥ ${Exam.fmt(k, T)} và không buổi nào < ${Exam.fmt(k, T - Exam.tol(k))}` : 'Sau 4 bài đầu vào, app tự xếp giai đoạn'}</small>
    ${ph ? `<ul class="gates">${gateRows}</ul>${ok ? (ph < G ? `<button class="btn" data-act="exUp" data-k="${k}">Lên giai đoạn ${ph + 1}</button>` : `<p><b>Đã vững mức mục tiêu — nên đăng ký thi thật.</b>${k === 'hsk' && ph < 3 ? ' Muốn học tiếp lên HSK 6: đổi Mục tiêu HSK trong Cài đặt.' : ''}</p>`) : '<p class="mute">Chưa đủ điều kiện — không thể lên giai đoạn.</p>'}` : ''}
  </div>
</section>
<section class="sec grid">${skills}</section>
<section class="sec g2">
  <div class="card"><h3>Luyện kỹ năng khác</h3><div class="row">${Object.entries(E.tasks).map(([t, o]) => `<button class="btn ghost sm" data-act="exStart" data-k="${k}" data-t="${t}" ${AI.ok() ? '' : 'disabled'}>${esc(o.n)}</button>`).join('')}</div>
  <p class="mute">Bài ngoài lịch vẫn được chấm và tính vào cổng giai đoạn.</p></div>
  <div class="card"><h3>Lịch tuần</h3><table><tbody>${wk}</tbody></table></div>
</section>
<section class="sec g2">
  <div class="card"><h3>Đề thi hiện hành (kiểm tra 12/2026)</h3>${E.facts.map(f => `<p class="mute">• ${esc(f)}</p>`).join('')}</div>
  <div class="card"><h3>Buổi gần đây</h3>${recent.length ? `<div class="hbars">${recent.map(s => `<div class="hb"><span>${fmtD(s.d)} ${esc(s.skill)}</span><span class="tr"><i style="width:${clamp(s.score, 0, 100)}%;background:${s.pass === false ? 'var(--bad)' : s.pass ? 'var(--ok)' : 'var(--l4)'}"></i></span><span>${Exam.fmt(k, s.v)}</span></div>`).join('')}</div>` : '<p class="mute">Chưa có buổi nào.</p>'}</div>
</section>`;
  },
  genHtml(k) {
    const X = exState(k);
    if (X.err) return `<div class="rv"><h2>Chưa tạo được đề</h2><p class="bad">${esc(X.err)}</p><div class="row"><button class="btn" data-act="exStart" data-k="${k}" data-t="${X.task}">Tạo đề khác</button><button class="btn ghost" data-act="exHome" data-k="${k}">Về trang ${EXAMS[k].name}</button></div></div>`;
    return `<div class="rv"><h2>Đang soạn đề: ${esc(Exam.taskName(k, X.task))}</h2><p class="mute">Chủ đề: ${esc(X.topic)} · ${esc(Gen.diff(k, X.ph))}${X.guided ? ' · làm lại có hướng dẫn' : ''}</p><p class="skel" id="exProg">Claude đang soạn đề (thường 20–60 giây)…</p><button class="btn ghost" data-act="exCancel" data-k="${k}">Huỷ</button></div>`;
  },
  head(k, X) {
    const left = X.mins * 60 - Math.round((Date.now() - X.t0) / 1000);
    return `<div class="row" style="margin-bottom:8px"><span class="chip">${esc(EXAMS[k].name)} · ${esc(Exam.taskName(k, X.task))}</span>${X.guided ? '<span class="chip lv1">Làm lại có hướng dẫn</span>' : ''}${X.ph === 0 ? '<span class="chip">Đầu vào</span>' : ''}<span class="sp"></span><span class="timer chip" id="exTimer">${this.clock(left)}</span><button class="btn ghost sm" data-act="exQuit" data-k="${k}">Bỏ bài</button></div>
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
  gradingHtml(k) { return `<div class="rv"><h2>Đang chấm bài…</h2><p class="skel">Giám khảo AI đang chấm theo tiêu chí ${k === 'ielts' ? 'band IELTS' : 'HSK'} (thường 20–90 giây).</p></div>`; },
  /* ---- nộp ---- */
  async submit(k) {
    const X = exState(k), sk = Exam.skillOf(k, X.task);
    this.collect(k);
    Voice.stop(); await Mic.stop();
    if (sk === 'S') this.stamp(X);
    X.over = Date.now() - X.t0 > X.mins * 60000 + 30000;
    if (sk === 'L' || sk === 'R') {
      const marks = {}, wrongBy = {}; let n = 0, ok = 0;
      X.data.items.forEach((it, i) => it.qs.forEach((q, j) => {
        const key = `q${i}_${j}`, a = X.ans[key] || '';
        const right = q.type === 'gap' ? !!gapNorm(a) && q.a.some(x => gapNorm(x) === gapNorm(a)) : a === q.a;
        marks[key] = {right}; n++; if (right) ok++; else wrongBy[q.type] = (wrongBy[q.type] || 0) + 1;
      }));
      if (!Object.keys(X.ans).length && !(await UI.confirm('Bạn chưa trả lời câu nào. Vẫn nộp?', 'Nộp'))) return;
      let v;
      if (k === 'ielts') v = toBand(Math.round(ok / n * 40), sk === 'L' ? BAND_L : Store.settings.ieltsType === 'general' ? BAND_RG : BAND_RA);
      else v = Math.round(ok / n * 100);
      const tipBy = {gap: k === 'ielts' ? 'Điền từ: đúng chính tả, đúng giới hạn số từ, chú ý số/tên riêng/số nhiều' : 'Điền từ: đọc cả câu trước và sau chỗ trống',
        mcq: k === 'ielts' ? 'Trắc nghiệm: cảnh giác bẫy — phương án được nhắc tới nhưng bị phủ định/đổi ý' : 'Chọn đáp án: bắt từ khoá phủ định 不/没, chuyển ý 但是/不过/其实, so sánh 比',
        tfng: 'TRUE/FALSE/NOT GIVEN: FALSE = bài nói ngược lại; NOT GIVEN = bài không đề cập'};
      const focus = Object.entries(wrongBy).sort((a, b) => b[1] - a[1]).map(([t, c]) => `${tipBy[t]} (sai ${c} câu)`);
      X.res = {v, ok, n, marks, focus, crit: null};
      X.res.rec = await Exam.record(k, X, v, {focus});
      X.view = 'done'; UI.render(true);
      return;
    }
    const text = sk === 'W' ? (X.ans.w || '') : X.data.steps.map((s, i) => X.ans['s' + i] || '').join(' ');
    const short = k === 'ielts' ? wordsEN(text) < 30 : charsZH(text) < 20;
    if (short && !(await UI.confirm(sk === 'W' ? 'Bài viết quá ngắn — nộp bây giờ sẽ bị điểm rất thấp. Vẫn nộp?' : 'Câu trả lời quá ngắn — nộp bây giờ sẽ bị điểm rất thấp. Vẫn nộp?', 'Vẫn nộp'))) return;
    X.err = null; X.view = 'grading'; UI.render(true);
    try {
      const r = await AI.json(Judge.prompt(k, X), {modelTier: 'complex', cache: false});
      const g = Judge.parse(k, X, r);
      if (!g) throw {code: 'invalid_json'};
      X.res = g;
      X.res.rec = await Exam.record(k, X, g.v, {focus: g.improve, crit: g.crit, summary: g.summary});
      X.view = 'done';
    } catch (e) { X.err = 'Chưa chấm được: ' + AI.msg(e) + ' Bài làm vẫn còn nguyên — bấm "Nộp & chấm" lại.'; X.view = 'run'; }
    if (UI.route === k) UI.render(true);
  },
  collect(k) { const X = exState(k); for (const el of $$('#main [data-ans]')) { if (el.type === 'radio') { if (el.checked) X.ans[el.dataset.ans] = el.value; } else X.ans[el.dataset.ans] = el.value; } const n = $('#exNote'); if (n) X.ans.note = n.value; },
  stamp(X) { X.tm[X.si] = (X.tm[X.si] || 0) + (Date.now() - X.stepT0) / 1000; X.stepT0 = Date.now(); },
  /* ---- kết quả ---- */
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
      next = `<p class="ok">Đạt cổng buổi này. Kỹ năng ${esc(EXAMS[k].skills[sk])}: ${g.n}/3 buổi tính cổng${g.ok ? ' — đã qua cổng giai đoạn' : ''}. Buổi tới theo lịch tuần.</p>`;
    } else if (rec.redoStop) {
      next = `<p class="bad"><b>Đã làm lại 2 lần vẫn chưa đạt.</b> Chuyển về lịch tuần để không bị kẹt, nhưng kỹ năng ${esc(EXAMS[k].skills[sk])} vẫn KHOÁ cổng giai đoạn. Mỗi ngày thêm 10 phút luyện đúng các điểm dưới đây, và ôn kỹ các thẻ từ vựng của bài này.</p>`;
    } else {
      next = `<p class="bad"><b>Buổi tới bắt buộc: làm lại ${esc(Exam.taskName(k, X.task))} (đề mới cùng dạng, có hướng dẫn) cho đến khi đạt.</b></p>`;
    }
    let body = '';
    if (sk === 'L' || sk === 'R') {
      body = `<p>${r.ok}/${r.n} câu đúng${k === 'ielts' ? ` · quy đổi ≈ ${Math.round(r.ok / r.n * 40)}/40 → band ${Exam.fmt(k, r.v)} (ước lượng)` : ''}</p>`;
      body += d.items.map((it, i) => `<div class="card sec">${sk === 'L' ? `<details><summary>Lời bài nghe (transcript)</summary>${this.scriptHtml(k, it, i)}</details>` : `<details><summary>Bài đọc</summary><div class="passage ${zh ? 'zh' : ''}">${it.paras ? it.paras.map(p => `<p><b>${esc(p.k)}</b> ${esc(p.t)}</p>`).join('') : esc(it.t)}</div></details>`}${this.qHtml(k, it, i, true)}</div>`).join('');
    } else {
      const crit = Object.entries(r.crit || {});
      const cmax = k === 'ielts' ? 9 : 25;
      body = `${r.summary ? `<div class="card"><h3>Nhận xét chung</h3><p>${esc(r.summary)}</p></div>` : ''}<div class="card"><h3>Theo tiêu chí${k === 'ielts' && sk === 'S' ? ' (không chấm Phát âm)' : ''}</h3><div class="hbars">${crit.map(([c, v]) => `<div class="hb"><span>${esc(c)}</span><span class="tr"><i style="width:${v / cmax * 100}%;background:${k === 'ielts' ? (v >= (T ?? Exam.target(k, Exam.goal(k))) ? 'var(--ok)' : 'var(--warn)') : (v / cmax * 100 >= (T || 75) ? 'var(--ok)' : 'var(--warn)')}"></i></span><span>${v}${k === 'ielts' ? '' : '/25'}</span></div>`).join('')}</div>${k === 'ielts' ? '<p class="mute">Band = trung bình tiêu chí, làm tròn xuống 0.5 (nghiêm hơn thi thật một chút).</p>' : ''}</div>
${r.good?.length ? `<div class="card sec"><h3>Điểm mạnh</h3>${r.good.map(x => `<p class="ok">+ ${esc(x)}</p>`).join('')}</div>` : ''}
${r.errors?.length ? `<div class="card sec"><h3>Lỗi cần sửa</h3>${r.errors.map((e, i) => `<p><span class="bad">✗ ${esc(e.wrong)}</span> → <b class="ok ${zh ? 'zh' : ''}">${esc(e.right)}</b> <button class="btn ghost sm" data-act="exErrCard" data-k="${k}" data-i="${i}">+ Thẻ</button><br><small>${esc(e.why)}</small></p>`).join('')}<button class="btn sm" data-act="exErrAll" data-k="${k}">Lưu tất cả lỗi thành thẻ ôn (mục 15)</button></div>` : ''}
${r.model ? `<div class="card sec"><h3>Bài/đoạn mẫu tham khảo</h3><p class="${zh ? 'zh' : ''}" style="white-space:pre-wrap">${esc(r.model)}</p><div class="row">${playBtn(r.model.slice(0, 1900), zh ? 'zh' : 'en', 'Nghe bài mẫu')}</div></div>` : ''}
<details class="card sec"><summary>Bài làm của bạn</summary><p style="white-space:pre-wrap" class="${zh ? 'zh' : ''}">${esc(sk === 'W' ? X.ans.w || '' : d.steps.map((s, i) => `${s.part}: ${s.q}\n→ ${X.ans['s' + i] || '(bỏ trống)'}`).join('\n\n'))}</p></details>`;
    }
    const vocab = [...(d.vocab || []), ...(r.vocab || [])].filter((v, i, a) => a.findIndex(w => w.x === v.x) === i);
    const focus = (X.ph && !rec.pass) ? (r.focus || r.improve || []) : (r.improve || []);
    return `<div class="rv ${sk === 'R' ? 'wide' : ''}"><h1>Kết quả · ${esc(Exam.taskName(k, X.task))}</h1>
<div class="row">${verdict}<b style="font-size:40px;font-family:'Space Grotesk'">${Exam.fmt(k, r.v)}</b><span class="mute">${T != null ? 'cổng ' + Exam.fmt(k, T) : ''}${X.over ? ' · quá giờ' : ''}</span></div>${gauge}
${why.length ? `<p class="bad">Chưa đạt vì: ${esc(why.join('; '))}.</p>` : ''}
<div class="card sec"><h3>Hướng tiếp theo</h3>${next}${focus.length ? focus.map(f => `<p>• ${esc(f)}</p>`).join('') : ''}</div>
${body}
${vocab.length ? `<div class="card sec"><h3>Từ vựng của bài → thẻ ôn L1–L4</h3>${vocab.map((v, i) => `<p><b class="${zh ? 'zh' : ''}">${esc(v.x)}</b>${v.p ? ' · ' + esc(v.p) : ''} — ${esc(v.v)} <button class="btn ghost sm" data-act="exVocab" data-k="${k}" data-i="${i}">+ Thẻ</button></p>`).join('')}<button class="btn sm" data-act="exVocabAll" data-k="${k}">Lưu tất cả</button></div>` : ''}
<div class="row" style="margin-top:14px"><button class="btn" data-act="exHome" data-k="${k}">Về trang ${EXAMS[k].name}</button>${X.ph && !rec.pass && !rec.redoStop ? `<button class="btn ghost" data-act="exStart" data-k="${k}" data-t="${X.task}">Làm lại ngay (đề mới)</button>` : ''}</div></div>`;
  },
  vocabList(k) { const X = exState(k); return [...(X.data.vocab || []), ...(X.res.vocab || [])].filter((v, i, a) => a.findIndex(w => w.x === v.x) === i); },
  addVocab(k, v) {
    if (!v?.x || dupOf(v.x)) return true;
    let r = null; try { r = CLS.rules ? CLS.classify(v.x, v.v, k === 'ielts' ? 'IELTS' : 'HSK') : null; } catch (e) {}
    return Store.add([newCard({x: v.x, p: v.p, v: v.v || '—', s: k === 'ielts' ? 'IELTS' : 'HSK', m: k, c: r?.c || 9901, cf: r?.cf || '—', e1: ''})]);
  },
  addErr(k, e) {
    if (!e?.right || dupOf(e.right)) return true;
    return Store.add([newCard({x: e.right, v: `❌ ${e.wrong} → ✅ ${e.right}${e.why ? ' · ' + e.why : ''}`, s: k === 'ielts' ? 'IELTS' : 'HSK', m: k, c: 1501, cf: 'Nguồn'})]);
  },
  after(k) {
    const X = exState(k), main = $('#main');
    if (X.view !== 'run') return;
    main.oninput = e => {
      const el = e.target; if (!el.dataset?.ans) return;
      X.ans[el.dataset.ans] = el.value;
      if (el.id === 'exW') { const R = Gen.req(k, X.task, X), n = k === 'hsk' ? charsZH(el.value) : wordsEN(el.value); const c = $('#exWc'); if (c) { c.textContent = `${n} / ${R.min} ${R.unit}`; c.className = n >= R.min ? 'ok' : 'mute'; } }
    };
    main.onchange = e => { const el = e.target; if (el.type === 'radio' && el.dataset.ans) X.ans[el.dataset.ans] = el.value; if (el.id === 'exNote') X.ans.note = el.value; };
    const st = X.data.steps?.[X.si];
    if (st && st.kind === 'q' && X.autoQ !== X.si) { X.autoQ = X.si; Voice.say(st.q, k === 'hsk' ? 'zh' : 'en'); }
    if (st && st.kind === 'cue' && !X.prepT0) X.prepT0 = Date.now();
  },
};
/* timers */
setInterval(() => {
  for (const k of ['ielts', 'hsk']) {
    if (UI.route !== k) continue;
    const X = exState(k); if (X.view !== 'run' || !X.t0) continue;
    const el = $('#exTimer'); if (el) { const left = X.mins * 60 - Math.round((Date.now() - X.t0) / 1000); el.textContent = ExamUI.clock(left); el.classList.toggle('bad', left < 0); }
    const s = $('#exStepT'); if (s) s.textContent = Math.round((X.tm[X.si] || 0) + (Date.now() - X.stepT0) / 1000) + 's';
    const p = $('#exPrep'); if (p && X.prepT0) { const left = 60 - Math.round((Date.now() - X.prepT0) / 1000); p.textContent = left > 0 ? `Chuẩn bị: còn ${left}s` : 'Hết giờ chuẩn bị — bắt đầu nói!'; p.classList.toggle('bad', left <= 0); }
  }
}, 1000);

function examView(k) {
  return {
    busy() { return ['gen', 'run', 'grading'].includes(exState(k).view); },
    key() { const X = exState(k); return X.view + ':' + (X.si || 0); },
    html() {
      const wait = loadingBlock(); if (wait) return `<h1>${EXAMS[k].name}</h1>${wait}`;
      const X = exState(k);
      if (X.view === 'gen') return ExamUI.genHtml(k);
      if (X.view === 'run') return ExamUI.runHtml(k);
      if (X.view === 'grading') return ExamUI.gradingHtml(k);
      if (X.view === 'done' && X.res) return ExamUI.doneHtml(k);
      return ExamUI.homeHtml(k);
    },
    after() { ExamUI.after(k); },
  };
}
UI.views.ielts = examView('ielts');
UI.views.hsk = examView('hsk');

ACT.exStart = b => ExamUI.start(b.dataset.k, b.dataset.t);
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
  const lines = it.script.map(l => ({text: l.t, voice: VOICES[sp.indexOf(l.sp) % VOICES.length]}));
  if (k === 'hsk') it.qs.forEach(q => lines.push({text: q.q, voice: VOICES[3]}));
  Voice.lines(lines, k === 'hsk' ? 'zh' : 'en');
  b.disabled = X.plays[i] >= ExamUI.maxPlays(X);
  b.innerHTML = `${ICON.play}Nghe lại (còn ${ExamUI.maxPlays(X) - X.plays[i]} lượt)`;
};
ACT.exPlayStep = b => {
  const k = b.dataset.k, X = exState(k), st = X.data.steps[X.si], key = 's' + X.si;
  if ((X.plays[key] || 0) >= ExamUI.maxPlays(X)) return;
  X.plays[key] = (X.plays[key] || 0) + 1;
  Voice.say(st.q, 'zh');
  b.disabled = X.plays[key] >= ExamUI.maxPlays(X);
};
ACT.exNextStep = b => {
  const k = b.dataset.k, X = exState(k);
  ExamUI.collect(k); Mic.stop(); Voice.stop(); ExamUI.stamp(X);
  if (!(X.ans['s' + X.si] || '').trim()) toast('Bạn bỏ trống câu này — sẽ bị trừ điểm.');
  X.si = Math.min(X.si + 1, X.data.steps.length - 1); X.stepT0 = Date.now(); X.prepT0 = 0;
  UI.render(true);
};
ACT.exVocab = b => { const k = b.dataset.k, v = ExamUI.vocabList(k)[Number(b.dataset.i)]; if (ExamUI.addVocab(k, v)) { b.textContent = 'Đã lưu'; b.disabled = true; } };
ACT.exVocabAll = b => { const k = b.dataset.k; for (const v of ExamUI.vocabList(k)) ExamUI.addVocab(k, v); b.textContent = 'Đã lưu tất cả'; b.disabled = true; $$('[data-act=exVocab]').forEach(x => { x.disabled = true; }); };
ACT.exErrCard = b => { const k = b.dataset.k, e = exState(k).res.errors[Number(b.dataset.i)]; if (ExamUI.addErr(k, e)) { b.textContent = 'Đã lưu'; b.disabled = true; } };
ACT.exErrAll = b => { const k = b.dataset.k; for (const e of exState(k).res.errors || []) ExamUI.addErr(k, e); b.textContent = 'Đã lưu tất cả'; b.disabled = true; $$('[data-act=exErrCard]').forEach(x => { x.disabled = true; }); };
