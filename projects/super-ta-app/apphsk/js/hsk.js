/* hsk.js — lộ trình HSK cho người bắt đầu từ 0: phát âm → HSK1 … HSK5, mỗi bài: học → luyện → kiểm tra nhỏ → đánh giá, chưa đạt thì học bù rồi kiểm tra lại, AI soạn bài */
'use strict';

/* Store.hsk = {ph: 0 phát âm | 1..5 cấp đang học | 6 xong mục tiêu, start, pin:{n}, rot,
     lv:{n:{ptr (số từ đã học), gp (số điểm ngữ pháp), les, ut (bài kể từ lần kiểm tra chặng trước), us (từ bắt đầu chặng), u (số chặng đã qua), mk:[{d,pct,pass}], done}},
     day:{d, n}, redo:{k: 'ltest'|'unit'|'pintest', lv, from, to, grams, d, tries, v, need, focus, miss, gmiss, rem}|null, stuck:{…}}
   redo = bài kiểm tra đang chờ: kiểm tra nhỏ của bài vừa học (tries 0), hoặc bài chưa đạt → học bù (rem 0) → kiểm tra lại (rem 1).
   Luyện kỹ năng và thi thử KHÔNG tạo bài nợ. */
const Plan = {
  get H() { return Store.hsk || {}; },
  ph() { return Number(this.H.ph) || 0; },
  L(n) { return (this.H.lv || {})[n] || {}; },
  target() { return clamp(Number(Store.settings.hskTarget) || 5, 1, 5); },
  N() { return clamp(Number(Store.settings.newPerDay) || 8, 3, 20); },
  maxLes() { return clamp(Number(Store.settings.maxLes) || 2, 1, 4); },
  dayMin() { return clamp(Number(Store.settings.dayMin) || 20, 10, 120); },
  /* số phút đã học hôm nay (cộng thời gian của các bài và buổi ôn) */
  minsToday() { const t = today(); return Math.round(Sessions.list.filter(s => s.d === t).reduce((a, s) => a + (Number(s.sec) || 0), 0) / 60); },
  dayLes() { const d = this.H.day; return d && d.d === today() ? (d.n || 0) : 0; },
  /* bản ghi kiểu cũ (luyện kỹ năng / thi thử chưa đạt) không còn là bài bắt buộc */
  redo() { const r = this.H.redo; return r && r.k && !['skill', 'mock'].includes(r.k) ? r : null; },
  /* bản ghi bài kiểm tra đang chờ — ghi đủ mọi trường để không lẫn trường cũ (db gộp lồng nhau) */
  mkRedo(o) { return {k: '', lv: 0, from: 0, to: 0, grams: [], d: today(), tries: 0, v: null, need: PASS.ltest, focus: [], miss: [], gmiss: [], rem: 1, sk: null, sks: null, ...o}; },
  /* chữ hiển thị cho bài kiểm tra đang chờ: tiêu đề, nút, mô tả */
  redoView(t) {
    const n = this.taskName(t), nm = (t.miss || []).length, ng = (t.gmiss || []).length;
    const what = [nm ? `${nm} từ` : '', ng ? `${ng} điểm ngữ pháp` : ''].filter(Boolean).join(' + ');
    if (t.k === 'pintest') return {title: 'Làm lại: ' + n, btn: 'Làm lại', desc: `Lần trước ${t.v}% (cần ${t.need}%). Nghe lại phần mẫu rồi làm đề mới.`, tag: 'làm lại'};
    if (!t.tries) return {title: n, btn: 'Làm kiểm tra nhỏ', desc: `Chỉ hỏi đúng các từ và ngữ pháp của bài vừa học, mỗi câu 1 lần, cần ≥ ${t.need}%. Đạt thì mở bài mới.`, tag: 'bước cuối của bài'};
    if (!t.rem) return {title: 'Học bù: ' + n, btn: 'Học bù', desc: `Lần ${t.tries}: ${t.v}% (cần ${t.need}%). Học lại đúng ${what || 'phần sai'} (~3 phút), luyện có hướng dẫn, rồi kiểm tra lại bằng câu hỏi mới. Không giới hạn số lần.`, tag: 'học bù'};
    return {title: 'Kiểm tra lại: ' + n, btn: 'Kiểm tra lại', desc: `Đã học bù ${what || 'phần sai'}. Câu hỏi mới, mỗi câu 1 lần, cần ≥ ${t.need}%.`, tag: 'kiểm tra lại'};
  },
  unitSize: 5,
  /* điểm ngữ pháp nên học đến khi đã học `ptr` từ: rải đều theo cấp */
  gramDue(lv, ptr) { const W = Words.list(lv).length || 1, G = Words.gram(lv).length; return Math.min(G, Math.ceil(G * Math.min(1, ptr / W))); },
  dueN() { const n = counts(); return n.due + n.redo; },

  taskName(t) {
    if (!t) return '';
    const sk = (t.sks?.length ? t.sks : t.sk ? [t.sk] : []).map(k => SKILL[k]?.split(' ')[1]).filter(Boolean).join(' + ');
    return {pin: `Phát âm · Bài ${(t.i ?? 0) + 1}/${PIN.length}: ${PIN[t.i ?? 0]?.t || ''}`, pintest: 'Kiểm tra phát âm', lesson: `HSK${t.lv} · Bài học mới`,
      unit: `HSK${t.lv} · Kiểm tra chặng ${(this.L(t.lv).u || 0) + 1}`, ltest: `HSK${t.lv} · Kiểm tra nhỏ bài ${this.L(t.lv).les || 1}`, mock: `Thi thử HSK${t.lv}`, skill: `HSK${t.lv} · Luyện ${sk}`,
      consol: `HSK${t.lv} · Củng cố trước khi lên cấp`, drill: 'Ôn chủ động từ vừa học', done: 'Đã hoàn thành lộ trình', loading: 'Đang tải dữ liệu'}[t.k] || t.k;
  },
  redoInfo() {
    const r = this.redo(); if (!r) return null;
    const d = today();
    const v = this.redoView(r);
    return {d, n: this.taskName(r), v: r.v == null ? '' : r.v + '%', T: r.need + '%', focus: r.focus || [], what: v.title, tries: r.tries || 0};
  },

  /* bài chính của hôm nay */
  task() {
    const r = this.redo();
    if (r) return {...r, redo: true};
    const ph = this.ph();
    if (ph === 0) { const n = this.H.pin?.n || 0; return n < PIN.length ? {k: 'pin', i: n} : {k: 'pintest'}; }
    if (ph > this.target()) return {k: 'done'};
    const lv = ph;
    if (!Words.has(lv)) { Words.load(lv).catch(() => {}); return {k: 'loading', lv}; }
    const st = this.L(lv), W = Words.list(lv), ptr = st.ptr || 0, ut = st.ut || 0;
    if (ut >= this.unitSize || (ptr >= W.length && ut > 0)) return {k: 'unit', lv, from: st.us || 0, to: ptr};
    if (ptr < W.length) return {k: 'lesson', lv, from: ptr, to: Math.min(W.length, ptr + this.N())};
    if ((st.gp || 0) < Words.gram(lv).length) return {k: 'lesson', lv, from: ptr, to: ptr};
    return this.gate(lv).mockOk ? {k: 'consol', lv} : {k: 'mock', lv};
  },
  /* có được bắt đầu bài chính không — lý do chặn (tiếng Việt) hoặc '' */
  block(t) {
    if (!t || ['done', 'loading'].includes(t.k)) return t?.k === 'loading' ? 'Đang tải danh sách từ…' : '';
    if (!Store.loaded) return 'Đang tải dữ liệu…';
    /* kiểm tra nhỏ / học bù / kiểm tra lại thuộc bài đang học: làm ngay được, không phải chờ ôn thẻ */
    if (t.redo) return '';
    const due = this.dueN();
    if (due) return `Ôn ${due} thẻ đến hạn trước (~${clamp(Math.round(due * 12 / 60), 2, 20)} phút), rồi học bài mới — ôn trước giúp không dồn nợ thẻ.`;
    if (t.k === 'consol') return '';
    /* thi thử trượt thì làm lại ngay được; chỉ lần ĐẠT thứ 2 phải ở ngày khác (đo trí nhớ lâu, không phải nhớ đề) */
    if (t.k === 'mock' && (this.L(t.lv).mk || []).some(m => m.d === today() && m.pass)) return 'Hôm nay đã ĐẠT thi thử. Lần đạt thứ 2 phải ở một ngày khác để chắc là nhớ lâu — hôm nay hãy ôn thẻ hoặc luyện thêm kỹ năng ở trang Lộ trình.';
    return '';
  },
  minutes(t) {
    if (!t) return 0;
    if (t.redo && ['ltest', 'unit'].includes(t.k)) return t.tries && !t.rem ? (t.k === 'unit' ? 9 : 6) : (t.k === 'unit' ? 8 : 4);
    return {pin: 15, pintest: 10, lesson: Math.round(this.N() * 1.3 + 15), unit: 8, ltest: 4, mock: t.lv >= 3 ? 35 : 22, skill: 2 + 2 * ((t.sks || [t.sk]).length || 1), consol: 10, drill: 4}[t.k] || 10;
  },
  /* cổng lên cấp: 2 lần thi thử đạt (2 ngày khác nhau) + ≥ 90% từ của cấp đã qua ít nhất 1 lần ôn */
  gate(lv) {
    const st = this.L(lv), W = Words.list(lv), mk = st.mk || [];
    const passDays = new Set(mk.filter(m => m.pass).map(m => m.d)).size;
    let firm = 0;
    for (const w of W) { const c = Store.get(w.id); if (c && (c.st >= 2) && !c.rd) firm++; }
    const firmPct = W.length ? Math.round(firm / W.length * 100) : 0;
    return {mockOk: passDays >= 2, passDays, firm, firmPct, firmOk: firmPct >= 90, wordsOk: (st.ptr || 0) >= W.length && W.length > 0};
  },
  async checkLevelUp() {
    const lv = this.ph(); if (lv < 1 || lv > 5 || !Words.has(lv)) return false;
    const g = this.gate(lv);
    if (!(g.mockOk && g.firmOk && g.wordsOk)) return false;
    const next = lv + 1 > this.target() ? 6 : lv + 1;
    await Store.saveHsk({ph: next, lv: {[lv]: {done: today()}}});
    await Store.saveSession({kind: 'level', lv, ts: Date.now(), d: today()});
    toast(next === 6 ? `🎉 Đã qua cổng HSK${lv} — hoàn thành lộ trình mục tiêu!` : `🎉 Đã qua cổng HSK${lv}. Bắt đầu HSK${next}.`, 6000);
    if (next <= 5) Words.load(next).catch(() => {});
    return true;
  },
  /* dự báo: số ngày học còn lại đến hết cấp `upto` với N từ/ngày, 1 bài/ngày */
  forecast(upto = this.target()) {
    const N = this.N(), out = [];
    let days = 0;
    if (this.ph() === 0) days += (PIN.length - (this.H.pin?.n || 0)) + 1;
    for (let lv = 1; lv <= upto; lv++) {
      const st = this.L(lv), W = LEVELS[lv].w;
      if (st.done) { out.push({lv, done: st.done}); continue; }
      const left = Math.max(0, W - (st.ptr || 0)), les = Math.ceil(left / N);
      days += les + Math.ceil((les + (st.ut || 0)) / this.unitSize) + 4;
      out.push({lv, d: addDays(today(), days), left});
    }
    return out;
  },
  pace14() {
    const from = addDays(today(), -13); let n = 0;
    for (const c of Store.cards.values()) if (c.k === 'w' && c.ld && c.ld >= from) n++;
    return n / 14;
  },
};

/* ---------------- ngữ pháp: gói giải thích + bài luyện, lưu theo cấp (gram1…gram5) ---------------- */
const Gram = {
  c: {}, ex: {}, wait: {},
  async load(lv) {
    if (this.c[lv]) return this.c[lv];
    if (!Store.canWrite) return (this.c[lv] = {});
    if (this.wait[lv]) return this.wait[lv];
    return (this.wait[lv] = Cap.db.doc(Store.path('gram' + lv)).get()
      .then(s => { this.ex[lv] = s.exists; return (this.c[lv] = thaw(s.data()) || {}); })
      .catch(() => (this.c[lv] = {})).finally(() => { delete this.wait[lv]; }));
  },
  get(lv, no) { return this.c[lv]?.['g' + no] || null; },
  async save(lv, no, pack) {
    (this.c[lv] ||= {})['g' + no] = pack;
    try { await Store.mergeDoc('gram' + lv, {['g' + no]: pack}, this.ex[lv]); this.ex[lv] = true; }
    catch (e) {
      /* dự phòng: đọc lại tài liệu, gộp, ghi đè cả tài liệu — để gói giải thích không phải soạn lại mỗi lần */
      console.warn('gram save', e);
      try { const ref = Cap.db.doc(Store.path('gram' + lv)), sn = await ref.get(); await ref.set({...(thaw(sn.data()) || {}), ...this.c[lv], ['g' + no]: pack}); this.ex[lv] = true; }
      catch (e2) { console.warn('gram save (set)', e2); }
    }
  },
  /* câu hỏi điền chỗ trống làm từ ví dụ chính thức — dùng khi chưa có AI */
  local(g) {
    const toks = String(g.x).split(/[、，,；;\s]+/).map(t => t.replace(/[—…·．.()（）A-Za-z]/g, '')).filter(t => t && t.length <= 4);
    const others = Words.gram(g.lv).filter(o => o.no !== g.no).flatMap(o => String(o.x).split(/[、，,]/)).map(t => t.replace(/[—…·．.()（）A-Za-z]/g, '')).filter(t => t && t.length <= 4);
    const out = [];
    for (const ex of g.ex) {
      const tok = toks.find(t => ex.includes(t)); if (!tok) continue;
      const opts = [...new Set([tok, ...shuffle(toks.filter(t => t !== tok)), ...shuffle(others)])].slice(0, 4);
      if (opts.length < 3) continue;
      const sh = shuffle(opts);
      out.push({t: 'mcq', q: `<div class="zh big2">${esc(ex.replace(tok, '＿＿'))}</div><p class="mute">Chọn từ điền vào chỗ trống</p>`, opts: sh, zhOpts: true, ans: sh.indexOf(tok), exp: `Câu gốc: ${ex}`, say: ex});
      if (out.length >= 3) break;
    }
    return out;
  },
  items(lv, no) {
    const p = this.get(lv, no), g = Words.gram(lv).find(x => x.no === no);
    const q = (p?.q || []).map(x => normItem(x)).filter(Boolean);
    return q.length ? q : (g ? this.local(g) : []);
  },
};

/* chuẩn hoá câu hỏi do AI trả về thành dạng app hiển thị */
/* ---------------- câu sắp xếp: đáp án phải ghép được đúng từ các mảnh ----------------
   AI có lúc ghi "ans" là số thứ tự (kiểu trắc nghiệm) thay vì cả câu → nếu tin thẳng, mọi cách xếp đều bị chấm sai.
   Vì vậy: chỉ nhận đáp án nào ghép được từ ĐÚNG toàn bộ các mảnh; không có đáp án như vậy thì bỏ câu. */
const ordNorm = s => String(s ?? '').replace(/[\s，。！？、,.!?；;：:"“”'‘’（）()…—·\-]/g, '');
function ordFits(s, tiles) {
  s = ordNorm(s); const t = (tiles || []).map(ordNorm).filter(Boolean);
  if (!s || !isZH(s) || s.length !== t.join('').length) return false;
  const used = t.map(() => false);
  const go = i => {
    if (i === s.length) return true;
    const tried = new Set();
    for (let k = 0; k < t.length; k++) {
      if (used[k] || tried.has(t[k]) || !s.startsWith(t[k], i)) continue;
      tried.add(t[k]); used[k] = true;
      if (go(i + t[k].length)) return true;
      used[k] = false;
    }
    return false;
  };
  return go(0);
}
/* các đáp án ĐÃ KIỂM CHỨNG của 1 câu sắp xếp (dùng cả cho câu cũ đã lưu trong thẻ ôn) */
function ordKeys(it) { return [...new Set((Array.isArray(it?.ans) ? it.ans : [it?.ans]).map(ordNorm).filter(a => ordFits(a, it?.words)))]; }
function normItem(x) {
  if (!x || typeof x !== 'object') return null;
  const lines = Array.isArray(x.audio) ? x.audio.filter(l => l && l.t).map(l => ({s: String(l.s || 'A'), t: String(l.t)})) : (x.audio ? [{s: 'A', t: String(x.audio)}] : []);
  if (x.type === 'order') {
    const words = (x.words || []).map(w => String(w).trim()).filter(w => ordNorm(w));
    if (words.length < 2) return null;
    const cand = [], opts = Array.isArray(x.opts) ? x.opts.map(String) : [];
    const add = v => {
      if (typeof v === 'number' || (typeof v === 'string' && /^\s*\d+\s*$/.test(v))) { const o = opts[Number(v)]; if (o) cand.push(o); return; }
      if (typeof v === 'string') { cand.push(v); return; }
      if (Array.isArray(v) && v.length) {
        if (v.every(n => Number.isInteger(n) && n >= 0 && n < words.length)) cand.push(v.map(n => words[n]).join(''));
        else if (v.every(w => typeof w === 'string')) cand.push(v.join(''));
      }
    };
    for (const v of [x.ans, x.answer, x.sentence, x.correct]) if (v != null) add(v);
    for (const a of Array.isArray(x.alt) ? x.alt : []) add(a);
    const keys = [...new Set(cand.map(ordNorm).filter(a => ordFits(a, words)))];
    if (!keys.length) return null;
    let w = shuffle(words);
    for (let i = 0; i < 6 && keys.includes(ordNorm(w.join(''))); i++) w = shuffle(words);
    return {t: 'order', words: w, ans: keys, vi: String(x.vi || ''), py: String(x.py || ''), exp: String(x.why || '')};
  }
  if (x.type === 'open') return {t: 'open', prompt: String(x.prompt || ''), lines, model: String(x.model || ''), py: String(x.py || ''), vi: String(x.vi || ''), need: x.need ? String(x.need) : ''};
  const opts = (x.opts || []).map(String); const ans = Number(x.ans);
  if (opts.length < 2 || !(ans >= 0 && ans < opts.length)) return null;
  const zhOpts = opts.every(o => isZH(o));
  return {t: 'mcq', lines, text: String(x.text || ''), q: x.q ? `<p class="qq">${esc(String(x.q))}</p>` : '', opts, zhOpts, ans, py: String(x.py || ''), vi: String(x.vi || ''), exp: String(x.why || '')};
}

/* ---------------- AI soạn bài (luôn chỉ dùng từ đã học) ---------------- */
const Gen = {
  vocab(lv, extra = []) {
    const known = Words.known(lv <= 2 ? 400 : 260);
    return [...new Set([...extra, ...known])].join('、');
  },
  rules: `Quy tắc chung: tiếng Trung giản thể; pinyin có dấu thanh; dịch tiếng Việt tự nhiên; câu ngắn, đúng ngữ pháp chuẩn, nội dung đời thường, không chính trị, không tên người thật.`,
  async examples(lv, ws) {
    const p = `Bạn là giáo viên tiếng Trung cho người Việt mới học (đang học HSK${lv}, đề cương HSK 3.0).
Với MỖI từ sau, viết 1 câu ví dụ rất ngắn (4–12 chữ Hán) dùng đúng nghĩa đã cho:
${ws.map(w => `- ${w.x} (${w.p}): ${w.v}`).join('\n')}
Chỉ được dùng từ trong danh sách đã học sau và chính các từ trên (có thể thêm số, tên người đơn giản như 小王, 小李): ${this.vocab(lv, ws.map(w => w.x))}
${this.rules}
Chỉ trả về JSON: {"items":[{"w":"từ","zh":"câu","py":"pinyin cả câu","vi":"nghĩa tiếng Việt"}]}`;
    const r = await AI.json(p, {modelTier: 'quick', cache: false});
    const out = {};
    for (const it of r?.items || []) if (it?.w && it.zh && isZH(it.zh)) out[it.w] = [String(it.zh), String(it.py || ''), String(it.vi || '')];
    return out;
  },
  async gram(g) {
    const p = `Bạn là giáo viên tiếng Trung cho người Việt mới học. Giải thích điểm ngữ pháp HSK${g.lv} (đề cương HSK 2025) sau, dễ hiểu cho người mới:
Loại: ${g.cat}
Nội dung: ${g.x}
Ví dụ chính thức: ${g.ex.join(' / ')}
Từ người học đã biết: ${this.vocab(g.lv)}
Yêu cầu:
- "vi": giải thích bằng tiếng Việt ≤ 110 từ: dùng khi nào, nghĩa, vị trí trong câu, lỗi người Việt hay mắc (nếu có).
- "form": công thức ngắn, ví dụ "Chủ ngữ + 会 + Động từ".
- "ex": dịch đúng các ví dụ chính thức ở trên (giữ nguyên câu tiếng Trung): [{"zh","py","vi"}].
- "q": đúng 3 câu luyện, chỉ dùng từ đã biết: 2 câu "mcq" (điền chỗ trống, 3–4 phương án, ghi "why" giải thích ngắn tiếng Việt) và 1 câu "order" (sắp xếp các từ thành câu đúng, "words" là các mảnh từ, "ans" là CẢ CÂU đúng viết bằng chữ Hán, ghép từ đúng toàn bộ các mảnh "words", không dấu câu — TUYỆT ĐỐI không ghi số thứ tự; "alt" liệt kê mọi cách xếp khác cũng đúng và tự nhiên (không có thì []). Chọn câu có 1 cách xếp tự nhiên rõ ràng, "why" giải thích ngắn).
${this.rules}
Chỉ trả về JSON: {"vi":"","form":"","ex":[{"zh":"","py":"","vi":""}],"q":[{"type":"mcq","q":"câu có ＿＿","opts":["","",""],"ans":0,"why":""},{"type":"order","words":["我","是","学生"],"ans":"我是学生","alt":[],"vi":"","why":""}]}`;
    const r = await AI.json(p, {modelTier: 'default', cache: false});
    if (!r || !r.vi) throw {code: 'invalid_json'};
    return {vi: String(r.vi), form: String(r.form || ''), ex: (r.ex || []).filter(e => e?.zh).map(e => ({zh: String(e.zh), py: String(e.py || ''), vi: String(e.vi || '')})).slice(0, 4), q: (r.q || []).slice(0, 4)};
  },
  skillSpec(lv, sk, n) {
    if (sk === 'L') return `${n} câu NGHE: mỗi câu "type":"mcq" có "audio" là mảng lượt nói [{"s":"A","t":"…"},{"s":"B","t":"…"}] (1–${lv <= 2 ? 2 : 4} lượt, mỗi lượt ≤ ${lv <= 2 ? 12 : 30} chữ), "q" là câu hỏi bằng tiếng Việt, "opts" 3 phương án (chữ Hán ngắn hoặc tiếng Việt), "py" và "vi" của phần nghe.`;
    if (sk === 'R') return `${n} câu ĐỌC: mỗi câu "type":"mcq" có "text" là câu/đoạn tiếng Trung (${lv <= 2 ? '1–2 câu ngắn' : lv <= 3 ? '2–4 câu' : '1 đoạn 60–150 chữ'}), "q" là câu hỏi tiếng Việt, "opts" 3–4 phương án, "py" và "vi" của đoạn đọc.`;
    if (sk === 'W') return lv >= 3
      ? `${n} câu VIẾT: ${n - 2} câu "order" (sắp xếp từ thành câu: "words" mảnh từ, "ans" là CẢ CÂU đúng viết bằng chữ Hán, ghép từ đúng toàn bộ các mảnh "words", không dấu câu — TUYỆT ĐỐI không ghi số thứ tự; "alt" liệt kê mọi cách xếp khác cũng đúng và tự nhiên (không có thì []). Chọn câu có 1 cách xếp tự nhiên rõ ràng, "vi") và 2 câu "open": "prompt" tiếng Việt yêu cầu đặt 1 câu tiếng Trung dùng từ cho sẵn (ghi rõ từ, "need" là từ bắt buộc), "model" câu mẫu, "py", "vi".`
      : `${n} câu VIẾT dạng "order" (sắp xếp từ thành câu đúng: "words" là các mảnh từ, "ans" là CẢ CÂU đúng viết bằng chữ Hán, ghép từ đúng toàn bộ các mảnh "words", không dấu câu — TUYỆT ĐỐI không ghi số thứ tự; "alt" liệt kê mọi cách xếp khác cũng đúng và tự nhiên (không có thì []). Chọn câu có 1 cách xếp tự nhiên rõ ràng, "vi" nghĩa tiếng Việt). Ví dụ: {"type":"order","words":["是","我","学生"],"ans":"我是学生","alt":[],"vi":"Tôi là học sinh.","why":"…"}`;
    return `${n} câu NÓI dạng "open": "audio" là 1 câu hỏi tiếng Trung ngắn (mảng [{"s":"A","t":"…"}]), "prompt" là hướng dẫn tiếng Việt (vd: "Nghe câu hỏi và trả lời bằng 1 câu tiếng Trung"), "model" là câu trả lời mẫu, "py", "vi".`;
  },
  async skill(lv, sk, focus = [], n = 5) {
    const p = `Bạn soạn bài luyện kỹ năng tiếng Trung cho người Việt đang học HSK${lv} (đề cương HSK 3.0), dạng giống đề thi HSK${lv} nhưng ngắn.
Soạn ${this.skillSpec(lv, sk, n)}
CHỈ dùng các từ trong danh sách người học đã biết (có thể thêm số, tên 小王/小李/王老师): ${this.vocab(lv, focus)}
${focus.length ? 'Ưu tiên dùng các từ vừa học/hay sai: ' + focus.join('、') : ''}
Đáp án phải duy nhất và chắc chắn đúng; phương án nhiễu hợp lý. Câu "mcq": "ans" là chỉ số (0-based) của phương án đúng. Câu "order": "ans" là CẢ CÂU chữ Hán, KHÔNG phải số. "why" giải thích ngắn bằng tiếng Việt.
${this.rules}
Chỉ trả về JSON: {"items":[ … ]}`;
    const r = await AI.json(p, {modelTier: 'default', cache: false});
    const items = (r?.items || []).map(normItem).filter(Boolean);
    if (items.length < Math.min(3, n)) throw {code: 'invalid_json'};
    return items.slice(0, n);
  },
  async mock(lv, signal) {
    const secs = LEVELS[lv].secs, sample = shuffle(Words.list(lv)).slice(0, 180).map(w => w.x).join('、');
    const parts = {L: 10, R: 10, W: 5};
    const p = `Bạn ra một ĐỀ THI THỬ RÚT GỌN HSK${lv} (đề cương HSK 3.0, độ khó đúng cấp ${lv}) cho người Việt.
Gồm các phần: ${secs.map(s => `"${s}": ${this.skillSpec(lv, s, parts[s])}`).join('\n')}
Từ vựng: dùng từ của HSK1–HSK${lv}; ví dụ các từ cấp ${lv}: ${sample}
Đáp án duy nhất, chắc chắn đúng; câu "mcq": "ans" là chỉ số (0-based); câu "order": "ans" là CẢ CÂU chữ Hán, KHÔNG phải số; "why" giải thích ngắn bằng tiếng Việt.
${this.rules}
Chỉ trả về JSON: {${secs.map(s => `"${s}":[ … ]`).join(',')}}`;
    const r = await AI.json(p, {modelTier: 'default', cache: false, signal});
    const out = {};
    for (const s of secs) { out[s] = (r?.[s] || []).map(normItem).filter(Boolean).slice(0, parts[s]); if (out[s].length < 3) throw {code: 'invalid_json'}; }
    return out;
  },
  /* câu xếp khác đáp án mẫu (hoặc đề thiếu đáp án): giáo viên AI kiểm tra lại, để không chấm sai oan cách xếp khác cũng đúng */
  async orderCheck(it, got, keys, lv) {
    const p = `Bạn là giáo viên tiếng Trung, kiểm tra bài "sắp xếp các mảnh từ thành câu" của người Việt đang học HSK${lv}.
Các mảnh từ: ${(it.words || []).join(' | ')}
Nghĩa câu cần xếp: ${it.vi || '(không ghi)'}
Đáp án mẫu: ${keys.length ? keys.join(' / ') : '(đề bị thiếu đáp án — hãy tự xác định)'}
Người học xếp thành: ${got}
Câu của người học có ĐÚNG không? ĐÚNG khi: đúng ngữ pháp tiếng Trung chuẩn, tự nhiên như người bản ngữ nói, dùng đủ các mảnh, đúng nghĩa đã cho. Khác đáp án mẫu nhưng vẫn đúng và tự nhiên thì vẫn ĐÚNG. Sai trật tự (vd: 不 đặt sau động từ, 吗 không ở cuối câu, từ để hỏi sai chỗ) thì SAI. Chấm chặt như giáo viên, không nể.
Chỉ trả về JSON: {"ok": true/false, "right": "câu đúng tự nhiên nhất, chữ Hán, ghép từ đúng các mảnh", "reason": "≤ 25 từ tiếng Việt"}`;
    const r = await AI.json(p, {modelTier: 'default', cache: false});
    return {ok: r?.ok === true, right: ordFits(r?.right, it.words) ? ordNorm(r.right) : '', reason: String(r?.reason || '')};
  },
  async judge(it, answer, lv) {
    const p = `Bạn là giám khảo HSK${lv}, chấm NGHIÊM câu trả lời của người Việt mới học tiếng Trung.
Đề: ${it.prompt}${it.lines?.length ? ' | Câu hỏi nghe: ' + it.lines.map(l => l.t).join(' ') : ''}${it.need ? ' | Từ bắt buộc: ' + it.need : ''}
Câu mẫu: ${it.model}
Người học trả lời (có thể gõ chữ Hán hoặc pinyin; có thể có lỗi nhận dạng giọng nói): "${answer}"
ĐẠT khi: trả lời đúng ý đề, là câu tiếng Trung đúng ngữ pháp, dùng từ bắt buộc (nếu có). Pinyin không dấu vẫn chấp nhận nếu đúng câu. Câu khác câu mẫu nhưng đúng vẫn ĐẠT.
Chỉ trả về JSON: {"pass": true/false, "score": 0-100, "reason": "≤ 20 từ tiếng Việt", "better": "câu sửa đúng (chữ Hán) hoặc chuỗi rỗng", "py": "pinyin của câu sửa"}`;
    const r = await AI.json(p, {modelTier: 'quick', cache: false});
    return {pass: r?.pass === true && (Number(r.score) || 70) >= 60, score: Number(r?.score) || 0, reason: String(r?.reason || ''), better: String(r?.better || ''), py: String(r?.py || '')};
  },
};

/* ---------------- câu hỏi phát âm (không cần AI) ---------------- */
const POLY = new Set('了的地得着长行还都为只便觉重乐教数少种差空干好要会给看过和打大上下中正当相调分处发应几将没传');
const Pin = {
  pool() {
    const out = [];
    for (const lv of [1, 2]) for (const w of Words.list(lv)) if (w.n && !/r$/.test(w.n)) out.push(w);
    return out;
  },
  items(spec) {
    const pool = this.pool(), out = [], used = new Set();
    const take = (arr, f) => { for (const w of shuffle(arr)) { if (used.has(w.no)) continue; const it = f(w); if (it) { used.add(w.no); return it; } } return null; };
    for (const [type, n, groups] of spec) {
      for (let k = 0; k < n; k++) {
        let it = null;
        if (type === 'tone') it = take(pool.filter(w => [...w.x].length === 1 && !POLY.has(w.x) && PY.syls(w.n)[0]?.t !== 5), w => { const o = PY.toneOpts(w); return o && {t: 'pin', zh: w.x, say: w.x, auto: true, q: '<p class="mute">Nghe rồi chọn thanh điệu đúng</p>', opts: o.opts, ans: o.opts.indexOf(o.ans), w: w.no}; });
        else if (type === 'tone2') it = take(pool.filter(w => [...w.x].length === 2 && PY.syls(w.n).length === 2 && PY.syls(w.n).every(s => s.t !== 5)), w => { const o = PY.toneOpts(w); return o && {t: 'pin', zh: w.x, say: w.x, auto: true, q: '<p class="mute">Nghe rồi chọn pinyin đúng</p>', opts: o.opts, ans: o.opts.indexOf(o.ans), w: w.no}; });
        else if (type === 'ini' || type === 'fin') it = take(pool, w => { const o = PY.swapOpts(w, type, groups); return o && {t: 'pin', zh: w.x, say: w.x, auto: true, q: `<p class="mute">Nghe rồi chọn âm đúng <span class="chip">${esc(o.hint)}</span></p>`, opts: o.opts, ans: o.opts.indexOf(o.ans), w: w.no}; });
        else if (type === 'sandhi') it = take(pool, w => this.sandhi(w));
        if (it) out.push(it);
      }
    }
    return shuffle(out);
  },
  /* biến điệu: 3+3 (viết gốc, đọc thanh 2), 不/一 (pinyin chính thức đã ghi theo cách đọc) */
  sandhi(w) {
    const s = PY.syls(w.n); if (s.length < 2) return null;
    let i = -1, real = null;
    for (let k = 0; k < s.length - 1; k++) if (s[k].t === 3 && s[k + 1].t === 3) { i = k; real = 2; break; }
    if (i < 0) { const k = [...w.x].findIndex(ch => ch === '不' || ch === '一'); if (k >= 0 && k < s.length - 1 && s[k].t !== 5) { i = k; real = s[k].t; } }
    if (i < 0) return null;
    const mk = t => { const c = s.map(x => ({...x})); c[i].t = t; return PY.show(c); };
    const ans = mk(real), set = new Set([ans]);
    for (const t of shuffle([1, 2, 3, 4])) { if (set.size >= 3) break; set.add(mk(t)); }
    const opts = shuffle([...set]);
    const why = real === 2 && s[i].t === 3 && s[i + 1].t === 3 ? `Hai thanh 3 liền nhau: âm đầu đọc thành thanh 2 (pinyin viết: ${PY.show(s)}).` : `${w.x[i]} đọc theo thanh của âm sau: ${ans}.`;
    return {t: 'pin', zh: w.x, say: w.x, auto: true, q: `<div class="big zh nopy">${esc(w.x)}</div><p class="mute">Thực tế đọc thế nào?</p>`, opts, ans: opts.indexOf(ans), exp: why, w: w.no};
  },
};
