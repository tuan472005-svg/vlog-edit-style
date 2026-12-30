/* run.js — chạy bài: phát âm, bài học mới (Học từ → Ngữ pháp → Luyện 4 kỹ năng → Kiểm tra nhỏ → Đánh giá),
   học bù đúng phần sai → kiểm tra lại, kiểm tra chặng, thi thử, luyện thêm */
'use strict';

/* ---------------- bộ câu hỏi ---------------- */
/* mode 'master': sai phải làm lại đến khi đúng (điểm = đúng ngay lần đầu) · mode 'test': mỗi câu 1 lần */
const Q = {
  make(items, mode = 'test') { return {items: items.map((x, i) => ({...x, id: i})), order: items.map((x, i) => i), i: 0, mode, first: {}, ans: null, done: !items.length, pick: [], seen: {}}; },
  cur(q) { return q.items[q.order[q.i]]; },
  total(q) { return q.items.length; },
  right(q) { return Object.values(q.first).filter(Boolean).length; },
  pct(q) { return q.items.length ? Math.round(this.right(q) / q.items.length * 100) : 0; },
  record(q, ok, extra = {}) {
    const it = this.cur(q);
    if (!(it.id in q.first)) q.first[it.id] = ok;
    q.ans = {ok, ...extra};
  },
  next(q) {
    const it = this.cur(q);
    if (q.mode === 'master' && q.ans && !q.ans.ok) {
      /* làm lại sau 2–3 câu, đổi dạng câu hỏi nếu là từ vựng */
      let again = {...it, id: it.id};
      if (it.w && ['mean', 'hear', 'py', 'recall'].includes(it.t)) {
        const w = Words.get(it.w), alt = {mean: 'hear', hear: 'mean', py: 'mean', recall: 'mean'}[it.t];
        if (w) again = {...wordItem(w, alt, Words.list(w.lv)), id: it.id, again: 1};
      }
      if (again !== it) q.items[it.id] = again;
      q.order.splice(Math.min(q.order.length, q.i + 3), 0, it.id);
    }
    q.i++; q.ans = null; q.pick = [];
    if (q.i >= q.order.length) q.done = true;
  },
  /* các từ bị sai lần đầu */
  missedWords(q) { return [...new Set(q.items.filter(x => x.w && q.first[x.id] === false).map(x => x.w))]; },
  wrongItems(q) { return q.items.filter(x => q.first[x.id] === false); },
};

function audioOf(it) {
  if (it.lines?.length) return () => Voice.lines(it.lines.map(l => ({text: l.t, voice: l.s === 'B' ? 'airy' : 'rounded'})), 'zh');
  if (it.say) return () => Voice.say(it.say, 'zh');
  return null;
}
function wordInfo(no) {
  const w = Words.get(no); if (!w) return '';
  return `<div class="winfo"><span class="zh big3 nopy">${esc(w.x)}</span> <b>${esc(w.p)}</b> <span class="mute">· ${esc(w.hv)}</span> ${playBtn(w.x, 'zh', 'Nghe')}<div>${esc(w.v)}</div></div>`;
}
function qHtml(q, head = '') {
  if (q.done) return '';
  const it = Q.cur(q), n = Q.total(q), a = q.ans;
  const pos = q.label || (q.mode === 'master' ? `Câu ${Math.min(q.i + 1, q.order.length)}/${q.order.length}${it.again ? ' · làm lại' : ''}` : `Câu ${q.i + 1}/${n}`);
  let body = '';
  const hasAudio = !!audioOf(it);
  /* it.quiet: câu nhận mặt chữ — không cho nghe trước khi trả lời (nghe là lộ cách đọc) */
  const listen = hasAudio && !(it.quiet && !a) ? `<button class="btn ghost sm" data-act="qSay">${ICON.play}${it.lines?.length > 1 ? 'Nghe đoạn hội thoại' : 'Nghe'}</button>` : '';
  if (it.t === 'order') {
    const used = new Set(q.pick), tp = ZhPy.tiles(it.words, ordKeys(it)[0], it.py);
    body = `<p class="mute">Sắp xếp thành câu đúng${it.vi && a ? '' : ''}</p>
      <div class="ordline zh" aria-live="polite">${q.pick.length ? q.pick.map((k, j) => `<button class="tile on" data-act="qUnpick" data-j="${j}" data-pys="${esc(tp[k])}" ${a ? 'disabled' : ''}>${esc(it.words[k])}</button>`).join('') : '<span class="mute">Chạm các mảnh từ bên dưới theo thứ tự</span>'}</div>
      <div class="tiles zh">${it.words.map((w, k) => `<button class="tile" data-act="qTile" data-k="${k}" data-pys="${esc(tp[k])}" ${used.has(k) || a || q.busy ? 'disabled' : ''}>${esc(w)}</button>`).join('')}</div>
      ${a ? '' : `<div class="row"><button class="btn ghost sm" data-act="qClear" ${q.busy ? 'disabled' : ''}>Xoá</button><button class="btn" data-act="qOrder" ${q.pick.length === it.words.length && !q.busy ? '' : 'disabled'}>${q.busy ? 'Đang kiểm tra…' : 'Kiểm tra'}</button></div>`}`;
  } else if (it.t === 'open') {
    body = `<p><b>${esc(it.prompt)}</b></p>${listen}
      <div class="ansbox"><textarea id="qOpen" class="zh" rows="3" placeholder="Gõ chữ Hán hoặc pinyin…" ${a || q.busy ? 'disabled' : ''}>${esc(q.draft || '')}</textarea>${micBtn('qOpen', 'zh')}</div><p class="hint mute"></p>
      ${a ? '' : `<div class="row"><button class="btn" data-act="qOpenSubmit" ${q.busy ? 'disabled' : ''}>${q.busy ? 'Đang chấm…' : 'Nộp câu trả lời'}</button></div>`}`;
  } else {
    const showText = it.text ? `<div class="read zh" data-py="${esc(it.py || '')}">${esc(it.text)}</div>` : '';
    body = `${listen}${showText}${it.q || ''}
      <div class="opts ${it.zhOpts ? 'zh' : ''}">${it.opts.map((o, k) => {
        const cls = a ? (k === it.ans ? 'good' : (a.k === k ? 'bad' : '')) : '';
        return `<button class="opt ${cls}" data-act="qPick" data-k="${k}" ${a ? 'disabled' : ''}><span class="ok-k">${'ABCDEF'[k]}</span>${esc(o)}</button>`;
      }).join('')}</div>`;
  }
  let fb = '';
  if (a) {
    const det = [];
    if (it.w) det.push(wordInfo(it.w));
    if (it.extra) det.push(it.extra);
    if (it.t === 'order') {
      const ks = ordKeys(it), key = a.key || ks[0] || '';
      if (a.ok && a.alt && ks[0] && ks[0] !== key) det.push(`<div>Đáp án mẫu: <b class="zh">${esc(ks[0])}</b></div>`);
      else if (key) det.push(`<div>Đáp án: <b class="zh" data-py="${esc(it.py || '')}">${esc(key)}</b></div>`);
      if (a.reason) det.push(`<div>${esc(a.reason)}</div>`);
    }
    if (it.t === 'open') {
      if (a.reason) det.push(`<div>${esc(a.reason)}</div>`);
      if (a.better) det.push(`<div>Sửa: <b class="zh" data-py="${esc(a.py || '')}">${esc(a.better)}</b></div>`);
      det.push(`<div class="mute">Câu mẫu: <span class="zh" data-py="${esc(it.py || '')}">${esc(it.model)}</span></div>`);
    }
    if (it.lines?.length) det.push(`<div class="mute"><span class="zh" data-py="${esc(it.py || '')}">${esc(it.lines.map(l => l.t).join(' / '))}</span>${it.vi ? '<br>' + esc(it.vi) : ''}</div>`);
    else if (it.text && it.vi) det.push(`<div class="mute">${esc(it.vi)}</div>`);
    else if (it.vi && it.t !== 'order') det.push(`<div class="mute">${esc(it.vi)}</div>`);
    if (it.t === 'order' && it.vi) det.push(`<div class="mute">${esc(it.vi)}</div>`);
    if (it.exp) det.push(`<div class="mute">${esc(it.exp)}</div>`);
    const okTxt = a.ok ? '✓ Đúng' : (q.mode === 'master' ? '✗ Chưa đúng — câu này sẽ hỏi lại' : '✗ Sai');
    fb = `<div class="fb ${a.ok ? 'pass' : 'fail'}"><b>${okTxt}</b>${a.self ? ' (tự chấm)' : ''}${det.join('')}</div>
      <div class="row end"><button class="btn" data-act="qNext" id="qNextBtn">Tiếp ›</button></div>`;
  }
  return `<div class="qbox">${head}<div class="qtop"><span>${pos}</span><span class="sp"></span>${q.mode === 'master' ? '<span class="chip">Sai phải làm lại</span>' : ''}</div>${body}${fb}</div>`;
}
function qAfter(q) {
  if (!q || q.done) return;
  const it = Q.cur(q), key = q.order[q.i] + ':' + q.i;
  if (!q.ans && !q.seen[key] && (it.auto || it.lines?.length)) { q.seen[key] = 1; const f = audioOf(it); f && setTimeout(f, 250); }
  const ta = $('#qOpen'); if (ta) ta.oninput = () => { q.draft = ta.value; };
  if (q.ans) $('#qNextBtn')?.focus();
}
const curQ = () => { if (UI.route === 'on-tap') return UI.state.rv?.q; if (UI.route === 'mat-chu') return UI.state.mc?.q; const s = UI.state.run; return s?.k === 'mock' ? s.qs?.[s.part] : s?.q; };
ACT.qSay = () => { const q = curQ(); const f = q && audioOf(Q.cur(q)); f && f(); };
ACT.qPick = b => {
  const q = curQ(); if (!q || q.ans) return;
  const it = Q.cur(q), k = Number(b.dataset.k), ok = k === it.ans;
  Q.record(q, ok, {k});
  if (!ok && it.say && Voice.can()) Voice.say(it.say, 'zh');
  UI.render(true);
};
ACT.qTile = b => { const q = curQ(); if (!q || q.ans) return; q.pick.push(Number(b.dataset.k)); UI.render(true); };
ACT.qUnpick = b => { const q = curQ(); if (!q || q.ans) return; q.pick.splice(Number(b.dataset.j), 1); UI.render(true); };
ACT.qClear = () => { const q = curQ(); if (q) { q.pick = []; UI.render(true); } };
/* chấm câu sắp xếp — 3 lớp bảo vệ để không bao giờ chấm sai oan:
   1) chỉ so với đáp án đã kiểm chứng (ghép được từ đúng các mảnh);
   2) xếp khác đáp án mẫu → giáo viên AI kiểm tra lại (có thể là cách xếp khác cũng đúng);
   3) đề lỗi đáp án mà không kiểm tra được → không tính sai cho người học. */
const ORD_BROKEN = 'Câu này bị lỗi đáp án nên không tính sai cho bạn.';
ACT.qOrder = async () => {
  const q = curQ(); if (!q || q.ans || q.busy) return;
  const it = Q.cur(q);
  if (q.pick.length < it.words.length) { toast('Hãy dùng hết các mảnh từ rồi mới bấm Kiểm tra.'); return; }
  const got = ordNorm(q.pick.map(k => it.words[k]).join('')), keys = ordKeys(it);
  if (keys.includes(got)) { Q.record(q, true, {key: got}); UI.render(true); return; }
  if (AI.ok()) {
    q.busy = true; UI.render(true);
    let res;
    try {
      const r = await Gen.orderCheck(it, got, keys, clamp(UI.state.run?.lv || Plan.ph() || 1, 1, 5));
      if (r.ok) { it.ans = [...keys, got]; res = [true, {key: got, alt: !!keys.length, reason: keys.length ? 'Cách xếp này cũng đúng (khác đáp án mẫu). ' + r.reason : r.reason}]; }
      else res = [false, {key: keys[0] || r.right, reason: r.reason}];
    } catch (e) { res = keys.length ? [false, {key: keys[0], reason: 'Chưa kiểm tra lại được bằng AI — so với đáp án mẫu.'}] : [true, {reason: ORD_BROKEN}]; }
    q.busy = false;
    if (curQ() === q && !q.ans) { Q.record(q, res[0], res[1]); UI.render(true); }
    return;
  }
  if (!keys.length) Q.record(q, true, {reason: ORD_BROKEN}); else Q.record(q, false, {key: keys[0]});
  UI.render(true);
};
ACT.qOpenSubmit = async () => {
  const q = curQ(); if (!q || q.ans || q.busy) return;
  const it = Q.cur(q), v = ($('#qOpen')?.value || '').trim();
  if (!v) { toast('Hãy trả lời trước khi nộp.'); return; }
  await Mic.stop();
  if (!AI.ok()) { Q.record(q, false, {reason: 'Chưa có AI để chấm — so với câu mẫu bên dưới.', self: true}); q.draft = ''; UI.render(true); return; }
  q.busy = true; UI.render(true);
  try { const r = await Gen.judge(it, v, UI.state.run?.lv || 1); Q.record(q, r.pass, r); }
  catch (e) { toast(AI.msg(e)); q.busy = false; UI.render(true); return; }
  q.busy = false; q.draft = ''; UI.render(true);
};
ACT.qNext = () => {
  const q = curQ(); if (!q || !q.ans) return;
  if (UI.route === 'mat-chu') { MC.answered(q); return; }
  Q.next(q);
  if (UI.route === 'on-tap') { if (q.done) Review.cardDone(q); else UI.render(true); return; }
  if (q.done) Run.stepDone(); else UI.render(true);
};

/* ---------------- bài đang chạy ---------------- */
const Run = {
  get s() { return UI.state.run; },
  set s(v) { UI.state.run = v; },
  active() { const s = this.s; return !!(s && s.step !== 'res'); },

  async start(t) {
    if (!t) return;
    if (!Store.canWrite) { toast('Dữ liệu chưa tải xong — thử lại sau vài giây.'); return; }
    const k = t.k;
    if (['pin', 'pintest'].includes(k)) await Words.need([1, 2]);
    else if (t.lv) await Words.need([t.lv]);
    if (k === 'pin') this.s = {k, i: t.i, step: 'read', redo: !!t.redo};
    else if (k === 'pintest') this.s = {k, step: 'quiz', q: Q.make(Pin.items(PIN_TEST.drill)), redo: !!t.redo};
    else if (k === 'lesson') this.lesson(t);
    else if ((k === 'ltest' || k === 'unit') && t.redo && t.tries && !t.rem && ((t.miss || []).length || (t.gmiss || []).length)) { await Gram.load(t.lv); this.rem(t); }
    else if (k === 'ltest') { await Gram.load(t.lv); this.s = {k, lv: t.lv, from: t.from, to: t.to, grams: t.grams || [], tries: t.tries || 0, step: 'tintro', redo: true, q: Q.make(this.ltestItems(t.lv, t.from, t.to, t.grams, t.tries || 0), 'test')}; }
    else if (k === 'unit') await this.unit(t);
    else if (k === 'mock') { this.s = {k, lv: t.lv, step: 'gen', redo: !!t.redo}; this.genMock(); }
    else if (k === 'skill') {
      const sks = (t.sks?.length ? t.sks : [t.sk || 'L']).filter(x => SKILL[x]);
      this.s = {k, lv: t.lv, sks, si: 0, sk: sks[0], n: t.n || (t.redo ? 4 : sks.length > 1 ? 3 : 5), step: 'gen', redo: !!t.redo, extra: !!t.extra}; this.genSkill();
    }
    else if (k === 'consol') this.consol(t);
    else if (k === 'drill') this.drill(t);
    if (this.s) this.s.st0 = Date.now();
    location.hash = '#hoc'; UI.render(true);
  },

  lesson(t) {
    const lv = t.lv, st = Plan.L(lv), W = Words.list(lv);
    const words = W.slice(t.from, t.to).filter(w => !Store.get(w.id));
    const gp = st.gp || 0, want = Plan.gramDue(lv, t.to);
    const ng = words.length ? clamp(want - gp, 0, 3) : Math.min(3, Words.gram(lv).length - gp);
    const grams = Words.gram(lv).slice(gp, gp + ng).map(g => g.no);
    /* chia từ mới thành nhóm ≤ 4 từ (giới hạn trí nhớ làm việc ~4 mục): học nhóm → kiểm tra nhóm → nhóm sau → vòng tổng hợp */
    const nb = Math.max(1, Math.ceil(words.length / 4)), bs = Math.ceil(words.length / nb), bounds = [];
    for (let i = 0; i < words.length; i += bs) bounds.push([i, Math.min(words.length, i + bs)]);
    /* luyện cả 4 kỹ năng, mỗi kỹ năng 3 câu, đan xen; bắt đầu xoay vòng để kỹ năng nào cũng có lúc đứng đầu */
    const rot = Store.hsk.rot || 0, seq = ['L', 'R', 'W', 'S'], sks = [0, 1, 2, 3].map(i => seq[(rot + i) % 4]);
    this.s = {k: 'lesson', lv, from: t.from, to: t.to, words: words.map(w => w.no), grams, gi: 0, gphase: 'load', step: words.length ? 'learn' : 'gram', li: 0, ex: {}, committed: false,
      bounds, bi: 0, qk: '', fr: 0, ft: 0, miss: [], sks, si: 0, sk: sks[0], n: 3};
    if (words.length && AI.ok()) {
      Gen.examples(lv, words).then(m => { if (this.s?.k === 'lesson') { this.s.ex = {...this.s.ex, ...m}; if (UI.route === 'hoc' && this.s.step === 'learn') UI.render(true); } }).catch(e => console.warn('examples', e));
    }
    if (!words.length) this.loadGram();
  },
  /* số giây đã làm kể từ lần đếm trước (để cộng vào thời gian học trong ngày) */
  secOf(s) { const now = Date.now(), v = Math.round((now - (s.st0 || now)) / 1000); s.st0 = now; return clamp(v, 0, 3600); },
  wordsOf() { return (this.s.words || []).map(no => Words.get(no)).filter(Boolean); },
  learnNext() {
    const s = this.s, [, end] = s.bounds?.[s.bi] || [0, s.words.length];
    if (s.li < end - 1) { s.li++; UI.render(true); setTimeout(() => Voice.say(Words.get(s.words[s.li])?.x, 'zh'), 200); return; }
    /* kiểm tra nhóm vừa học: mỗi từ 2 câu (nghĩa + thanh điệu, hoặc nghe nếu không hỏi được thanh điệu) */
    const pool = Words.list(s.lv), items = [];
    for (const w of this.wordsOf().slice(s.bounds[s.bi][0], end)) items.push(wordItem(w, 'mean', pool), wordItem(w, PY.toneOpts(w) ? 'py' : 'hear', pool));
    s.q = Q.make(spread(items), 'master'); s.qk = 'batch'; s.step = 'quiz'; UI.render(true);
  },
  /* cộng kết quả "đúng ngay lần đầu" của các vòng kiểm tra từ */
  tally(q) { const s = this.s; s.fr += Q.right(q); s.ft += Q.total(q); s.miss = [...new Set([...s.miss, ...Q.missedWords(q)])]; },
  /* vòng tổng hợp: mỗi từ 1 câu, kiểu khác (nghe → chữ / nghĩa → chữ), trộn mọi nhóm — truy xuất cách quãng ngay trong buổi */
  mixQuiz() {
    const s = this.s, pool = Words.list(s.lv);
    s.q = Q.make(spread(shuffle(this.wordsOf()).map((w, i) => wordItem(w, i % 2 ? 'hear' : 'recall', pool))), 'master'); s.qk = 'mix'; s.step = 'quiz'; UI.render(true);
  },
  /* thẻ từ vào L1 + tiến độ cấp: lưu ngay khi qua phần kiểm tra từ */
  async commitWords() {
    const s = this.s; if (s.committed) return; s.committed = true;
    const ws = this.wordsOf(), lv = s.lv, st = Plan.L(lv);
    const cards = ws.filter(w => !Store.get(w.id)).map(w => newCard({id: w.id, k: 'w', lv, x: w.x, p: w.p, hv: w.hv, v: w.v, pos: w.pos, n: w.n, ex: s.ex[w.x]}));
    if (cards.length) Store.add(cards);
    s.acc = s.ft ? Math.round(s.fr / s.ft * 100) : 100;
    s.missed = s.miss || [];
    if (Store.settings.handOn && lv >= 2) this.addHand(lv);
    const ut = st.ut || 0;
    /* bài kiểm tra nhỏ của bài này chờ sẵn: nếu dừng giữa chừng, Hôm nay sẽ đưa bạn về đúng bài kiểm tra này */
    await Store.saveHsk({lv: {[lv]: {ptr: Math.max(st.ptr || 0, s.to), les: (st.les || 0) + 1, ut: ut + 1, ...(ut === 0 ? {us: s.from} : {})}}, day: {d: today(), n: Plan.dayLes() + 1}, ...(Store.hsk.start ? {} : {start: today()}),
      redo: Plan.mkRedo({k: 'ltest', lv, from: s.from, to: s.to, grams: s.grams, tries: 0, rem: 1})}).catch(() => {});
    Store.saveSession({kind: 'lesson', lv, n: ws.length, g: s.grams.length, acc: s.acc, sec: this.secOf(s), ts: Date.now(), d: today()});
  },
  addHand(lv) {
    const have = new Set([...Store.cards.values()].filter(c => c.k === 'h').map(c => c.x));
    const learned = [...Store.cards.values()].filter(c => c.k === 'w' && c.st >= 1);
    const out = [];
    for (const ch of Words.hand(lv)) {
      if (out.length >= 3) break;
      if (have.has(ch)) continue;
      const w = learned.find(c => c.x.includes(ch)); if (!w) continue;
      const i = [...w.x].indexOf(ch), syl = PY.syls(w.n)[i];
      out.push(newCard({id: 'h' + ch, k: 'h', lv, x: ch, p: syl ? PY.mark(syl.b, syl.t) : '', w: w.x, wp: w.p, v: `trong ${w.x} (${w.p}): ${w.v}`}));
    }
    if (out.length) Store.add(out);
  },
  async loadGram() {
    const s = this.s; if (!s?.grams?.length) { this.toSkill(); return; }
    const lv = s.lv, no = s.grams[s.gi], g = Words.gram(lv).find(x => x.no === no);
    s.gphase = 'load'; UI.render(true);
    await Gram.load(lv);
    if (!Gram.get(lv, no) && AI.ok()) {
      try { await Gram.save(lv, no, await Gen.gram(g)); }
      catch (e) { s.gerr = AI.msg(e); }
    }
    if (this.s !== s) return;
    s.gphase = 'exp'; UI.render(true);
  },
  gramQuiz() {
    const s = this.s, items = Gram.items(s.lv, s.grams[s.gi]);
    if (!items.length) { this.gramDone(); return; }
    s.q = Q.make(items, 'master'); s.gphase = 'quiz'; UI.render(true);
  },
  gramDone() {
    const s = this.s, lv = s.lv, no = s.grams[s.gi], g = Words.gram(lv).find(x => x.no === no), pack = Gram.get(lv, no);
    if (!Store.get(g.id)) Store.add([newCard({id: g.id, k: 'g', lv, x: g.x, v: pack?.form || g.cat, cat: g.cat})]);
    const st = Plan.L(lv);
    Store.saveHsk({lv: {[lv]: {gp: Math.max(st.gp || 0, Words.gram(lv).findIndex(x => x.no === no) + 1)}}}).catch(() => {});
    if (!s.words.length && !s.committed) {
      s.committed = true;
      Store.saveHsk({lv: {[lv]: {les: (st.les || 0) + 1}}, day: {d: today(), n: Plan.dayLes() + 1}, redo: Plan.mkRedo({k: 'ltest', lv, from: s.from, to: s.to, grams: s.grams, tries: 0, rem: 1})}).catch(() => {});
      Store.saveSession({kind: 'lesson', lv, n: 0, g: s.grams.length, acc: 100, sec: this.secOf(s), ts: Date.now(), d: today()});
    }
    s.q = null;
    if (s.gi < s.grams.length - 1) { s.gi++; this.loadGram(); }
    else this.toSkill();
  },
  toSkill() {
    const s = this.s; s.step = 'skgen';
    Store.saveHsk({rot: (Store.hsk.rot || 0) + 1}).catch(() => {});
    this.genSkill();
  },
  localSkill(lv, sk, focus, n = 5) {
    const pool = Words.list(lv), known = [...Store.cards.values()].filter(c => c.k === 'w' && c.lv === lv).map(c => Words.get(Number(c.id.slice(1)))).filter(Boolean);
    const ws = shuffle([...focus.map(x => pool.find(w => w.x === x)).filter(Boolean), ...shuffle(known)]).slice(0, n);
    const mode = {L: 'hear', R: 'mean', W: 'recall', S: 'py'}[sk];
    return ws.map(w => wordItem(w, mode, pool));
  },
  /* soạn cùng lúc bài cho mọi kỹ năng của chuỗi (mỗi kỹ năng n câu) */
  async genSkill() {
    const s = this.s, lv = s.lv;
    const focus = s.k === 'lesson' ? this.wordsOf().map(w => w.x) : (Plan.redo()?.focus || []).filter(isZH).slice(0, 6);
    s.step = s.k === 'lesson' ? 'skgen' : 'gen'; UI.render(true);
    const sq = {}, loc = [];
    await Promise.all(s.sks.map(async sk => {
      let items = null;
      if (AI.ok()) { try { items = await Gen.skill(lv, sk, focus, s.n); } catch (e) { s.gerr = AI.msg(e); } }
      if (!items) { items = this.localSkill(lv, sk, focus, s.n); loc.push(sk); }
      sq[sk] = items;
    }));
    if (this.s !== s) return;
    s.sks = s.sks.filter(sk => sq[sk]?.length);
    if (!s.sks.length) { if (s.k === 'lesson') this.lessonSkillsDone(); else this.finish(); return; }
    Object.assign(s, {sq, loc, local: loc.length === s.sks.length, si: 0, sk: s.sks[0], skr: {}, wrong: []});
    s.q = Q.make(sq[s.sk], 'test'); s.step = 'skill'; UI.render(true);
  },
  /* xong 1 kỹ năng trong chuỗi → kỹ năng tiếp, hết thì chấm */
  skillNext() {
    const s = this.s, q = s.q;
    s.skr[s.sk] = {r: Q.right(q), t: Q.total(q)}; s.wrong.push(...Q.wrongItems(q));
    if (s.si < s.sks.length - 1) { s.si++; s.sk = s.sks[s.si]; s.q = Q.make(s.sq[s.sk], 'test'); UI.render(true); return; }
    if (s.k === 'lesson') this.lessonSkillsDone(); else this.finish();
  },
  /* luyện 4 kỹ năng là luyện tự do: lưu kết quả để theo dõi, câu sai thành thẻ ôn, KHÔNG chặn bài — rồi sang kiểm tra nhỏ */
  async lessonSkillsDone() {
    const s = this.s, now = Date.now(), d = today();
    if (s.skr && Object.keys(s.skr).length) {
      const per = {};
      for (const [k, x] of Object.entries(s.skr)) per[k] = x.t ? Math.round(x.r / x.t * 100) : 0;
      let sec = this.secOf(s);
      for (const k of Object.keys(per)) { Store.saveSession({kind: 'skill', lv: s.lv, sk: k, pct: per[k], pass: per[k] >= PASS.skill, n: s.skr[k].t, local: (s.loc || []).includes(k), ts: now, d, sec}); sec = 0; }
      this.errCards(s.wrong || [], s.lv, 4);
      s.per = per;
    }
    await Gram.load(s.lv);
    if (this.s !== s) return;
    s.q = Q.make(this.ltestItems(s.lv, s.from, s.to, s.grams, 0), 'test'); s.step = 'tintro'; UI.render(true);
  },
  /* câu hỏi ngữ pháp cho 1 điểm: gói AI + câu điền chỗ trống từ ví dụ chính thức, bỏ trùng */
  gramQs(lv, no) {
    const g = Words.gram(lv).find(x => x.no === no); if (!g) return [];
    const out = [], seen = new Set();
    for (const it of [...Gram.items(lv, no), ...Gram.local(g)]) { const key = it.t + '|' + (it.q || '') + '|' + (it.ans?.[0] ?? it.ans); if (seen.has(key)) continue; seen.add(key); out.push({...it, g: g.id, gno: no}); }
    return out;
  },
  /* kiểm tra nhỏ: chỉ hỏi đúng các từ + ngữ pháp vừa dạy; mỗi lần làm lại đổi kiểu câu (nghĩa → chữ, nghe, thanh điệu, chữ → nghĩa) */
  ltestItems(lv, from, to, grams, tries = 0) {
    const pool = Words.list(lv), modes = ['recall', 'hear', 'py', 'mean'], items = [];
    pool.slice(from, to).filter(w => Store.get(w.id)).forEach((w, i) => { let m = modes[(i + tries) % 4]; if (m === 'py' && !PY.toneOpts(w)) m = 'mean'; items.push(wordItem(w, m, pool)); });
    for (const no of grams || []) {
      const g = Words.gram(lv).find(x => x.no === no); if (!g || !Store.get(g.id)) continue;
      const qs = this.gramQs(lv, no); if (!qs.length) continue;
      items.push(qs[tries % qs.length]);
      if (qs.length > 1) items.push(qs[(tries + 1) % qs.length]);
    }
    return spread(items);
  },
  /* học bù: xem lại đúng phần sai → luyện có hướng dẫn (sai hỏi lại đến khi đúng) → kiểm tra lại bằng câu mới */
  rem(t) {
    this.s = {k: t.k, lv: t.lv, from: t.from, to: t.to, grams: t.grams || [], tries: t.tries, v: t.v, need: t.need, step: 'rem', rphase: 'read', miss: t.miss || [], gmiss: t.gmiss || [], redo: true};
  },
  remQuiz() {
    const s = this.s, items = [];
    for (const no of s.miss) { const w = Words.get(no); if (!w) continue; const pool = Words.list(w.lv); items.push(wordItem(w, 'mean', pool), wordItem(w, PY.toneOpts(w) ? 'py' : 'hear', pool), wordItem(w, 'recall', pool)); }
    for (const no of s.gmiss) items.push(...this.gramQs(s.lv, no).slice(0, 3));
    if (!items.length) { this.remDone(); return; }
    s.q = Q.make(spread(items), 'master'); s.rphase = 'quiz'; UI.render(true);
  },
  async remDone() {
    const s = this.s; s.q = null; s.rphase = 'done';
    Store.saveSession({kind: 'rem', lv: s.lv, of: s.k, n: s.miss.length + s.gmiss.length, sec: this.secOf(s), ts: Date.now(), d: today()});
    await Store.saveHsk({redo: {rem: 1}}).catch(() => {});
    UI.render(true);
  },
  /* luyện thêm: truy xuất chủ động 10 từ học gần nhất — không đổi lịch ôn L1–L4 */
  drill(t) {
    const lv = t.lv || Plan.ph(), pool = Words.list(lv);
    const recent = [...Store.cards.values()].filter(c => c.k === 'w').sort((a, b) => (b.ld || '').localeCompare(a.ld || '') || (b.ca || '').localeCompare(a.ca || '')).slice(0, 10);
    const ws = recent.map(c => Words.get(Number(c.id.slice(1)))).filter(Boolean);
    const modes = ['recall', 'hear', 'py', 'mean'];
    this.s = {k: 'drill', lv, step: 'quiz', q: Q.make(spread(ws.map((w, i) => wordItem(w, modes[i % 4], Words.list(w.lv).length ? Words.list(w.lv) : pool))), 'master')};
  },
  async unit(t) {
    const lv = t.lv, W = Words.list(lv).slice(t.from, t.to), pool = Words.list(lv);
    const weak = W.filter(w => { const c = Store.get(w.id); return c && (c.lp || c.rd); });
    const ws = [...new Set([...weak, ...shuffle(W)])].slice(0, 20);
    const modes = ['mean', 'hear', 'py', 'recall'];
    const items = ws.map((w, i) => wordItem(w, modes[i % 4], pool));
    await Gram.load(lv);
    const gcards = [...Store.cards.values()].filter(c => c.k === 'g' && c.lv === lv).sort((a, b) => (b.ld || '').localeCompare(a.ld || '')).slice(0, 4);
    for (const c of gcards) { const it = shuffle(this.gramQs(lv, Number(c.id.slice(1))))[0]; if (it) items.push(it); }
    this.s = {k: 'unit', lv, from: t.from, to: t.to, step: 'quiz', q: Q.make(shuffle(items), 'test'), redo: !!t.redo, tries: t.tries || 0};
  },
  consol(t) {
    const lv = t.lv, pool = Words.list(lv);
    const weak = pool.filter(w => { const c = Store.get(w.id); return c && (c.st <= 2 || c.lp); });
    const ws = shuffle(weak.length >= 6 ? weak : pool).slice(0, 15);
    this.s = {k: 'consol', lv, step: 'quiz', q: Q.make(ws.map((w, i) => wordItem(w, ['mean', 'hear', 'recall'][i % 3], pool)), 'master')};
  },
  async genMock() {
    const s = this.s;
    if (!AI.ok()) { s.step = 'noai'; UI.render(true); return; }
    s.ctl = new AbortController(); UI.render(true);
    try {
      const parts = await Gen.mock(s.lv, s.ctl.signal);
      if (this.s !== s) return;
      s.secs = LEVELS[s.lv].secs.filter(x => parts[x]?.length);
      s.qs = Object.fromEntries(s.secs.map(x => [x, Q.make(parts[x], 'test')]));
      s.part = s.secs[0]; s.step = 'mock'; s.t0 = Date.now(); s.lim = this.mockMin(s.lv) * 60000; delete s.ctl;
    } catch (e) { if (this.s === s) { s.step = 'genfail'; s.gerr = AI.msg(e); delete s.ctl; } }
    UI.render(true);
  },
  mockMin(lv) { return {1: 18, 2: 20, 3: 30, 4: 34, 5: 40}[lv] || 30; },

  /* một phần câu hỏi vừa xong */
  stepDone() {
    const s = this.s; if (!s) return;
    if (s.step === 'rem') { this.remDone(); return; }
    if (s.k === 'lesson') {
      if (s.step === 'quiz') {
        this.tally(s.q);
        if (s.qk === 'batch' && s.bi < s.bounds.length - 1) { s.bi++; s.li = s.bounds[s.bi][0]; s.q = null; s.step = 'learn'; UI.render(true); setTimeout(() => Voice.say(Words.get(s.words[s.li])?.x, 'zh'), 200); return; }
        if (s.qk === 'batch' && s.bounds.length > 1) { this.mixQuiz(); return; }
        this.commitWords(); s.q = null; s.step = 'gram'; if (s.grams.length) this.loadGram(); else this.toSkill(); return;
      }
      if (s.step === 'gram') { this.gramDone(); return; }
      if (s.step === 'skill') { this.skillNext(); return; }
      if (s.step === 'test') { this.finish(); return; }
    }
    if (s.k === 'skill' && s.step === 'skill') { this.skillNext(); return; }
    if (s.k === 'mock') {
      const i = s.secs.indexOf(s.part);
      if (i < s.secs.length - 1) { s.part = s.secs[i + 1]; UI.render(true); return; }
    }
    this.finish();
  },

  /* chấm, lưu, quyết định làm lại */
  async finish() {
    const s = this.s; if (!s || s.step === 'res') return;
    const now = Date.now(), d = today(), r = Plan.redo();
    let sec = null;
    const save = o => { let v = 0; if (sec === null) { sec = this.secOf(s); v = sec; } return Store.saveSession({...o, sec: v}); };
    const isRedo = !!(r && s.redo && s.k === r.k);
    let pct = 0, need = 0, pass = true, focus = [];
    const setRedo = async (k, extra) => {
      const tries = isRedo ? (r.tries || 1) + 1 : 1;
      const stuck = tries >= 3 ? {stuck: {k, lv: s.lv || 0, sk: s.sk || '', d, n: tries}} : {};
      await Store.saveHsk({redo: Plan.mkRedo({k, lv: s.lv || 0, d, tries, v: pct, need, focus: [...new Set(focus)].slice(0, 8), rem: 0, ...extra}), ...stuck}).catch(() => {});
    };

    if (s.k === 'pin' || s.k === 'pintest') {
      pct = Q.pct(s.q); need = s.k === 'pin' ? PASS.pin : PASS.pinTest; pass = pct >= need;
      focus = Q.wrongItems(s.q).map(it => Words.get(it.w)?.x).filter(Boolean);
      await save({kind: s.k, i: s.i ?? -1, pct, pass, ts: now, d});
      if (s.k === 'pin' && pass) await Store.saveHsk({pin: {n: Math.max(Store.hsk.pin?.n || 0, s.i + 1)}}).catch(() => {});
      if (s.k === 'pintest') {
        if (pass) { await Store.saveHsk({ph: Math.max(1, Plan.ph()), redo: null, stuck: null, start: Store.hsk.start || d}).catch(() => {}); Words.load(1).catch(() => {}); }
        else await setRedo('pintest', {});
      }
    } else if (s.k === 'lesson' || s.k === 'ltest') {
      /* chấm kiểm tra nhỏ: chỉ phần này quyết định qua bài */
      if (s.k === 'lesson' && !s.committed && s.words.length) await this.commitWords();
      const q = s.q, tot = q ? Q.total(q) : 0, rr = Plan.redo();
      pct = tot ? Q.pct(q) : 100; need = PASS.ltest; pass = pct >= need;
      const miss = q ? Q.missedWords(q) : [], gmiss = q ? [...new Set(Q.wrongItems(q).filter(it => it.gno).map(it => it.gno))] : [];
      focus = [...miss.map(no => Words.get(no)?.x), ...gmiss.map(no => Words.gram(s.lv).find(g => g.no === no)?.x)].filter(Boolean);
      const tries = (rr?.k === 'ltest' ? rr.tries || 0 : s.tries || 0) + 1;
      s.tb = this.breakdown(q); s.tries = tries; s.tmiss = miss; s.tgmiss = gmiss;
      await save({kind: 'ltest', lv: s.lv, pct, pass, tries, miss, ts: now, d});
      if (pass) await Store.saveHsk({redo: null, stuck: null}).catch(() => {});
      else await Store.saveHsk({redo: Plan.mkRedo({k: 'ltest', lv: s.lv, from: s.from, to: s.to, grams: s.grams || [], d, tries, v: pct, need, focus: focus.slice(0, 8), miss, gmiss, rem: 0}), ...(tries >= 3 ? {stuck: {k: 'ltest', lv: s.lv, sk: '', d, n: tries}} : {})}).catch(() => {});
    } else if (s.k === 'skill') {
      /* luyện thêm kỹ năng: không bao giờ tạo bài nợ */
      if (s.skr && Object.keys(s.skr).length) {
        let R = 0, T = 0; const per = {};
        for (const [k, x] of Object.entries(s.skr)) { R += x.r; T += x.t; per[k] = x.t ? Math.round(x.r / x.t * 100) : 0; }
        pct = T ? Math.round(R / T * 100) : 0; need = PASS.skill;
        pass = pct >= need && Object.values(per).every(v => v >= 60);
        const weak = Object.keys(per).filter(k => per[k] < need);
        const wrong = s.wrong || [];
        focus = wrong.map(it => it.w ? Words.get(it.w)?.x : (it.exp || it.vi || '')).filter(Boolean);
        for (const k of Object.keys(per)) await save({kind: 'skill', lv: s.lv, sk: k, pct: per[k], pass: per[k] >= need, n: s.skr[k].t, extra: true, local: (s.loc || []).includes(k), ts: now, d});
        this.errCards(wrong, s.lv, 4);
        s.per = per; s.weak = weak;
      }
    } else if (s.k === 'unit') {
      pct = Q.pct(s.q); need = PASS.unit; pass = pct >= need;
      const miss = Q.missedWords(s.q);
      focus = miss.map(no => Words.get(no)?.x).filter(Boolean);
      for (const no of miss) { const c = Store.get('w' + no); if (c && !c.rd) Store.patch(c.id, SRS.fail(c)); }
      for (const it of Q.wrongItems(s.q)) if (it.g) { const c = Store.get(it.g); if (c && !c.rd) Store.patch(c.id, SRS.fail(c)); }
      const st = Plan.L(s.lv);
      await save({kind: 'unit', lv: s.lv, u: (st.u || 0) + 1, pct, pass, miss, redo: isRedo, ts: now, d});
      s.tb = this.breakdown(s.q); s.tmiss = miss;
      if (pass) { await Store.saveHsk({lv: {[s.lv]: {u: (st.u || 0) + 1, ut: 0, us: s.to}}, day: {d, n: Plan.dayLes() + 1}, redo: null, stuck: null}).catch(() => {}); }
      else {
        const gmiss = [...new Set(Q.wrongItems(s.q).filter(it => it.gno).map(it => it.gno))]; s.tgmiss = gmiss;
        focus.push(...gmiss.map(no => Words.gram(s.lv).find(g => g.no === no)?.x).filter(Boolean));
        await setRedo('unit', {from: s.from, to: s.to, miss, gmiss});
        s.tries = Plan.redo()?.tries || 1;
      }
    } else if (s.k === 'mock') {
      const parts = {}; let tot = 0, right = 0;
      for (const x of s.secs) { const q = s.qs[x]; parts[x] = Q.pct(q); tot += Q.total(q); right += Q.right(q); }
      pct = tot ? Math.round(right / tot * 100) : 0; need = PASS.mock;
      const weakPart = s.secs.filter(x => parts[x] < PASS.mockPart);
      pass = pct >= need && !weakPart.length;
      const o = now - s.t0 > s.lim;
      focus = [...weakPart.map(x => `Phần ${SKILL[x]} ${parts[x]}% (< ${PASS.mockPart}%)`), ...s.secs.flatMap(x => Q.wrongItems(s.qs[x]).map(it => it.exp)).filter(Boolean).slice(0, 4)];
      await save({kind: 'mock', lv: s.lv, parts, pct, pass, o, redo: isRedo, ts: now, d});
      const st = Plan.L(s.lv);
      await Store.saveHsk({lv: {[s.lv]: {mk: [...(st.mk || []), {d, pct, pass}].slice(-6)}}}).catch(() => {});
      this.errCards(s.secs.flatMap(x => Q.wrongItems(s.qs[x])), s.lv, 5);
      /* thi thử là bài đo để lên cấp: chưa đạt thì chưa lên cấp, không tạo bài nợ — luyện phần yếu rồi thi lại */
      s.parts = parts; s.o = o; s.weakPart = weakPart;
    } else if (s.k === 'consol' || s.k === 'drill') {
      pct = Q.pct(s.q); pass = true;
      await save({kind: s.k, lv: s.lv, pct, ts: now, d});
    }
    s.res = {pct, need, pass, focus: [...new Set(focus)], isRedo}; s.step = 'res';
    if (s.k === 'mock' && pass) await Plan.checkLevelUp();
    else if (s.k === 'consol') await Plan.checkLevelUp();
    s.res.sks = s.weak || [];
    s.res.tries = s.tries || 0;
    Cal.sync();
    UI.render(true);
  },
  /* số câu đúng theo phần: từ vựng / ngữ pháp */
  breakdown(q) {
    const o = {w: {r: 0, t: 0}, g: {r: 0, t: 0}}; if (!q) return o;
    for (const it of q.items) { const b = it.w ? o.w : o.g; b.t++; if (q.first[it.id]) b.r++; }
    return o;
  },
  errCards(wrong, lv, max) {
    const out = [];
    for (const it of wrong) {
      if (out.length >= max) break;
      if (it.w || it.t === 'open' || it.t === 'pin') continue;
      /* câu sắp xếp chỉ thành thẻ ôn khi có đáp án đã kiểm chứng */
      const x = it.t === 'order' ? ordKeys(it)[0] : (it.text || it.lines?.map(l => l.t).join(' ') || '').slice(0, 80);
      if (!x) continue;
      const keep = {...it}; delete keep.id;
      out.push(newCard({id: nid('e'), k: 'e', lv, x, v: it.vi || it.exp || '', it: JSON.stringify(keep).slice(0, 3000)}));
    }
    if (out.length) Store.add(out);
  },
};

/* ---------------- màn hình bài đang làm ---------------- */
const RUN_TITLE = s => s.k === 'pin' ? Plan.taskName({k: 'pin', i: s.i}) : ['skill', 'drill'].includes(s.k) ? Plan.taskName(s) : Plan.taskName({k: s.k, lv: s.lv});
UI.views.hoc = {
  key() { const s = UI.state.run; return s ? s.k + s.step + (s.li ?? '') + (s.gi ?? '') + (s.part || '') + (s.rphase || '') : ''; },
  html() {
    const s = UI.state.run;
    if (!s) return `<h2>Không có bài nào đang làm</h2><p><a href="#hom-nay" class="btn">Về Hôm nay</a></p>`;
    const head = `<div class="row"><a href="#hom-nay" class="btn ghost sm">‹ Hôm nay</a><span class="sp"></span>${s.step !== 'res' ? '<button class="btn ghost sm" data-act="runQuit">Dừng bài</button>' : ''}</div>
      <h2 style="margin-top:12px">${esc(RUN_TITLE(s))}${runChip(s)}</h2>`;
    return head + (s.k === 'pin' || s.k === 'pintest' ? `<div class="nopy">${this.body(s)}</div>` : this.body(s));
  },
  body(s) {
    if (s.step === 'res') return resHtml(s);
    if (s.step === 'rem') return remHtml(s);
    if (s.k === 'pin' && s.step === 'read') {
      const p = PIN[s.i];
      const ex = Pin.items(p.drill).slice(0, 6);
      return `<div class="card prose">${p.html}</div>
        <div class="card flat"><h3>Nghe mẫu</h3><div class="row">${ex.map(it => playBtn(it.zh, 'zh', it.zh + ' · ' + it.opts[it.ans])).join('')}</div></div>
        <div class="row end"><button class="btn" data-act="pinGo">Bắt đầu luyện (${Pin.items(p.drill).length} câu, cần ≥ ${PASS.pin}%)</button></div>`;
    }
    if (s.k === 'lesson') return lessonHtml(s);
    if (s.k === 'ltest') return s.step === 'tintro' ? tintroHtml(s) : `<p class="mute">Kiểm tra nhỏ · mỗi câu 1 lần · cần ≥ ${PASS.ltest}%</p>` + qHtml(s.q);
    if (s.step === 'gen' || s.step === 'skgen') return `<div class="card"><p class="skel">AI đang soạn bài ${s.k === 'mock' ? 'thi thử' : 'luyện'} chỉ dùng các từ bạn đã học…</p></div>`;
    if (s.step === 'noai') return `<div class="note">Thi thử cần AI (Claude) để ra đề. Hãy mở app trên claude.ai và cho phép dùng Claude, rồi bấm lại.</div><button class="btn" data-act="runRetryGen">Thử lại</button>`;
    if (s.step === 'genfail') return `<div class="note">${esc(s.gerr || 'Chưa soạn được đề.')}</div><button class="btn" data-act="runRetryGen">Thử lại</button>`;
    if (s.k === 'mock' && s.step === 'mock') {
      const q = s.qs[s.part];
      const tabs = s.secs.map(x => `<span class="chip ${x === s.part ? 'on' : ''}">${esc(SKILL[x])} ${Q.total(s.qs[x])} câu</span>`).join('');
      return `<div class="row">${tabs}<span class="sp"></span><span class="chip" id="mockTimer"></span></div>${qHtml(q)}`;
    }
    const intro = s.k === 'unit' ? `<p class="mute">Ôn lại các từ của chặng. Mỗi câu chỉ trả lời 1 lần, cần ≥ ${PASS.unit}%. Chưa đạt: học bù đúng từ sai rồi kiểm tra lại bằng câu mới — không giới hạn số lần.</p>`
      : s.k === 'pintest' ? `<p class="mute">Cần ≥ ${PASS.pinTest}% để bắt đầu HSK1.</p>` : s.k === 'skill' ? skillHead(s) : s.k === 'drill' ? '<p class="mute">Truy xuất chủ động các từ vừa học (không đổi lịch ôn). Sai thì hỏi lại đến khi đúng.</p>' : '';
    return intro + qHtml(s.q);
  },
  after() {
    const s = UI.state.run; if (!s) return;
    qAfter(s.k === 'mock' ? s.qs?.[s.part] : s.q);
    clearInterval(this.tm);
    if (s.k === 'mock' && s.step === 'mock') {
      const tick = () => { const el = $('#mockTimer'); if (!el) { clearInterval(this.tm); return; } const left = Math.round((s.t0 + s.lim - Date.now()) / 1000); el.textContent = left >= 0 ? `⏱ ${Math.floor(left / 60)}:${pad(left % 60)}` : `⏱ Quá giờ ${Math.floor(-left / 60)}:${pad(-left % 60)}`; el.classList.toggle('lvF', left < 0); };
      tick(); this.tm = setInterval(tick, 1000);
    }
  },
  leave() { clearInterval(this.tm); Voice.stop(); },
};

function lessonHtml(s) {
  /* 5 bước như một tiết học: Học từ (giảng + luyện có hướng dẫn) → Ngữ pháp → Luyện 4 kỹ năng (tự do) → Kiểm tra nhỏ → Đánh giá */
  const B = s.bounds || (s.words.length ? [[0, s.words.length]] : []);
  const P = [...(s.words.length ? [['w', 'Học từ mới']] : []), ...(s.grams.length ? [['g', 'Ngữ pháp']] : []), ['k', 'Luyện 4 kỹ năng'], ['t', 'Kiểm tra nhỏ'], ['e', 'Đánh giá']];
  const cur = ['learn', 'quiz'].includes(s.step) ? 'w' : s.step === 'gram' ? 'g' : ['skgen', 'skill'].includes(s.step) ? 'k' : ['tintro', 'test'].includes(s.step) ? 't' : 'e';
  const idx = P.findIndex(([k]) => k === cur);
  const bar = `<div class="lsteps">${P.map(([k, n], i) => `<span class="${i < idx ? 'done' : i === idx ? 'on' : ''}">${i < idx ? '✓' : i + 1 + '.'} ${n}</span>`).join('')}</div>`;
  if (s.step === 'tintro') return bar + tintroHtml(s);
  if (s.step === 'test') return bar + `<p class="mute">Kiểm tra nhỏ · chỉ hỏi những gì vừa học · mỗi câu 1 lần · cần ≥ ${PASS.ltest}%</p>` + qHtml(s.q);
  if (s.step === 'learn') {
    const w = Words.get(s.words[s.li]), ex = s.ex[w.x];
    return bar + `<div class="card learn">
      <div class="mute">Từ ${s.li + 1}/${s.words.length} · nhóm ${(s.bi || 0) + 1}/${B.length} · HSK${s.lv}</div>
      <div class="big zh nopy">${esc(w.x)}</div>
      <div class="pyl">${esc(w.p)} ${playBtn(w.x, 'zh', 'Nghe')}</div>
      <div>Hán Việt: <b>${esc(w.hv)}</b>${w.pos ? ` · <span class="mute">${esc(w.pos)}</span>` : ''}</div>
      <div class="mean">${esc(w.v)}</div>
      ${ex ? `<div class="exbox"><span class="zh" data-py="${esc(ex[1])}">${esc(ex[0])}</span> ${playBtn(ex[0], 'zh', '')}<div>${esc(ex[2])}</div></div>` : (AI.ok() ? '<p class="mute skel">AI đang viết câu ví dụ…</p>' : '')}
      <p class="mute">Đọc to theo 2–3 lần, nhìn chữ và nhớ âm Hán Việt để liên tưởng nghĩa.</p>
      <div class="row end">${s.li > (B[s.bi || 0]?.[0] || 0) ? '<button class="btn ghost" data-act="learnPrev">‹ Trước</button>' : ''}<button class="btn" data-act="learnNext">${s.li < (B[s.bi || 0]?.[1] || s.words.length) - 1 ? 'Từ tiếp ›' : `Luyện nhóm ${(s.bi || 0) + 1} ›`}</button></div>
    </div>`;
  }
  if (s.step === 'quiz') return bar + `<p class="mute">${s.qk === 'mix' ? 'Vòng tổng hợp: mỗi từ 1 câu, trộn các nhóm, kiểu hỏi khác — nhớ lại sau vài phút giúp nhớ lâu hơn.' : `Luyện nhóm ${(s.bi || 0) + 1}/${B.length}: mỗi từ 2 câu (nghĩa, thanh điệu/nghe).`} Luyện có hướng dẫn: sai thì xem giải thích và được hỏi lại đến khi đúng, chưa tính điểm.</p>` + qHtml(s.q);
  if (s.step === 'gram') {
    const no = s.grams[s.gi], g = Words.gram(s.lv).find(x => x.no === no), p = Gram.get(s.lv, no);
    const head = `<div class="mute">Điểm ngữ pháp ${s.gi + 1}/${s.grams.length} · ${esc(g.cat)}</div><h3 class="zh">${esc(g.x)}</h3>`;
    if (s.gphase === 'load') return bar + `<div class="card">${head}<p class="skel">Đang chuẩn bị giải thích…</p></div>`;
    if (s.gphase === 'quiz') return bar + `<div class="card flat">${head}${p?.form ? `<p><b>${esc(p.form)}</b></p>` : ''}</div>` + qHtml(s.q);
    const exs = p?.ex?.length ? p.ex : g.ex.map(zh => ({zh}));
    return bar + `<div class="card">${head}
      ${p ? `<p><b>${esc(p.form)}</b></p><p>${esc(p.vi)}</p>` : `<div class="note">${esc(s.gerr || 'Chưa có AI để giải thích bằng tiếng Việt.')} Đọc kỹ các câu ví dụ chính thức bên dưới.</div>`}
      <h4>Ví dụ</h4>${exs.map(e => `<div class="exbox"><span class="zh" data-py="${esc(e.py || '')}">${esc(e.zh)}</span> ${playBtn(e.zh, 'zh', '')}${e.vi ? `<div>${esc(e.vi)}</div>` : ''}</div>`).join('')}
      <div class="row end">${!p && AI.ok() ? '<button class="btn ghost" data-act="gramRetry">Thử lại AI</button>' : ''}<button class="btn" data-act="gramQuiz">Luyện ›</button></div></div>`;
  }
  if (s.step === 'skgen') return bar + `<div class="card"><p class="skel">AI đang soạn ${s.sks.length} bài nhỏ (${esc(s.sks.map(k => SKILL[k].split(' ')[1]).join(', '))}, mỗi bài ${s.n} câu) chỉ dùng các từ bạn đã học…</p></div>`;
  if (s.step === 'skill') return bar + skillHead(s) + qHtml(s.q);
  return bar;
}

function skillHead(s) {
  const loc = (s.loc || []).includes(s.sk), n = s.q ? Q.total(s.q) : s.n;
  const what = s.k === 'lesson' ? 'Luyện tự do: dùng từ vừa học trong câu thật. Xem giải thích sau mỗi câu; phần này <b>không tính vào điểm qua bài</b>.' : 'Luyện thêm: không ảnh hưởng tiến độ, câu sai thành thẻ ôn.';
  return `<p class="mute">${s.sks.length > 1 ? `Kỹ năng ${s.si + 1}/${s.sks.length}: ` : ''}<b>${esc(SKILL[s.sk])}</b> · ${n} câu. ${what}${loc ? ' (AI chưa sẵn sàng — dùng câu hỏi từ vựng thay thế)' : ''}</p>`;
}
/* màn hình trước kiểm tra nhỏ: nói rõ hỏi gì, cần bao nhiêu, chưa đạt thì sao */
function tintroHtml(s) {
  const q = s.q, n = q ? Q.total(q) : 0, tb = Run.breakdown(q);
  let maxWrong = 0; while (maxWrong < n && Math.round((n - maxWrong - 1) / n * 100) >= PASS.ltest) maxWrong++;
  const again = s.tries > 0;
  return `<div class="card">
    ${s.per ? `<h3>Luyện 4 kỹ năng: xong</h3><p class="mute">Phần này không tính vào điểm qua bài, chỉ để bạn thấy mình đang ở đâu. Câu sai đã thành thẻ ôn.</p>${skillRows(s)}` : ''}
    <h3>${again ? 'Kiểm tra lại' : 'Kiểm tra nhỏ'}</h3>
    <p>${n} câu, chỉ hỏi đúng ${tb.w.t ? `${tb.w.t} từ` : ''}${tb.w.t && tb.g.t ? ' và ' : ''}${tb.g.t ? `${tb.g.t} câu ngữ pháp` : ''} của bài vừa học${again ? ', kiểu câu khác lần trước' : ''}. Mỗi câu trả lời 1 lần, cần ≥ ${PASS.ltest}% (sai tối đa ${maxWrong} câu).</p>
    <p class="mute">Chưa đạt cũng không sao: app chỉ cho bạn học bù đúng phần sai rồi kiểm tra lại bằng câu mới, không giới hạn số lần.</p>
    <div class="row end"><button class="btn" data-act="ltGo">${n ? 'Bắt đầu kiểm tra ›' : 'Xem đánh giá ›'}</button></div></div>`;
}
/* học bù: xem lại đúng phần sai → luyện có hướng dẫn → kiểm tra lại */
function remHtml(s) {
  const st = [['read', 'Xem lại phần sai'], ['quiz', 'Luyện có hướng dẫn'], ['done', 'Kiểm tra lại']], idx = st.findIndex(([k]) => k === s.rphase);
  const bar = `<div class="lsteps">${st.map(([k, n], i) => `<span class="${i < idx ? 'done' : i === idx ? 'on' : ''}">${i < idx ? '✓' : i + 1 + '.'} ${n}</span>`).join('')}</div>`;
  const need = s.need || PASS[s.k === 'unit' ? 'unit' : 'ltest'];
  if (s.rphase === 'quiz') return bar + '<p class="mute">Luyện lại đúng phần sai: mỗi từ 3 kiểu câu (nghĩa, âm, chữ). Sai thì được hỏi lại đến khi đúng — chưa tính điểm.</p>' + qHtml(s.q);
  if (s.rphase === 'done') return bar + `<div class="card"><h3>✓ Học bù xong</h3><p>Giờ kiểm tra lại bằng câu hỏi mới (${s.k === 'unit' ? 'các từ của chặng' : 'các từ và ngữ pháp của bài'}), cần ≥ ${need}%. Làm ngay khi còn nhớ, hoặc để lúc khác trong ngày.</p>
    <div class="row end"><a href="#hom-nay" class="btn ghost">Để sau</a><button class="btn" data-act="runStart">Kiểm tra lại ›</button></div></div>`;
  const ws = s.miss.map(no => Words.get(no)).filter(Boolean), lv = s.lv;
  const gs = s.gmiss.map(no => Words.gram(lv).find(g => g.no === no)).filter(Boolean);
  const exb = e => `<div class="exbox"><span class="zh" data-py="${esc(e.py || '')}">${esc(e.zh)}</span> ${playBtn(e.zh, 'zh', '')}${e.vi ? `<div>${esc(e.vi)}</div>` : ''}</div>`;
  const TONE = {1: 'ngang, cao đều', 2: 'đi lên', 3: 'xuống rồi lên', 4: 'đi xuống mạnh', 5: 'nhẹ, ngắn'};
  const toneTip = w => { const y = PY.syls(w.n); return y.length ? 'Thanh điệu: ' + y.map(x => `${PY.mark(x.b, x.t)} — thanh ${x.t === 5 ? 'nhẹ' : x.t} (${TONE[x.t] || ''})`).join(' · ') + '.' : ''; };
  return bar + `<div class="card"><p>Lần ${s.tries}: <b>${s.v}%</b> (cần ${need}%). Không cần học lại cả bài — chỉ ${[ws.length ? `${ws.length} từ` : '', gs.length ? `${gs.length} điểm ngữ pháp` : ''].filter(Boolean).join(' và ')} dưới đây. Bấm Nghe, đọc to theo 2–3 lần, nhìn chữ và nhớ âm Hán Việt.</p></div>
    ${ws.length ? `<h3>Từ cần học lại</h3>${ws.map(w => { const ex = Store.get(w.id)?.ex; return `<div class="card flat">${wordInfo(w.no)}<p class="mute">Mẹo nhớ: âm Hán Việt «${esc(w.hv)}» → “${esc(w.v)}”. ${esc(toneTip(w))}</p>${Array.isArray(ex) && ex[0] ? exb({zh: ex[0], py: ex[1], vi: ex[2]}) : ''}</div>`; }).join('')}` : ''}
    ${gs.length ? `<h3>Ngữ pháp cần xem lại</h3>${gs.map(g => { const p = Gram.get(lv, g.no), exs = p?.ex?.length ? p.ex : g.ex.map(zh => ({zh})); return `<div class="card flat"><h4 class="zh" style="margin:0 0 6px">${esc(g.x)}</h4>${p ? `<p><b>${esc(p.form)}</b></p><p>${esc(p.vi)}</p>` : `<p class="mute">${esc(g.cat)}</p>`}${exs.slice(0, 3).map(exb).join('')}</div>`; }).join('')}` : ''}
    <div class="row end"><button class="btn" data-act="remQuiz">Luyện lại phần sai ›</button></div>`;
}
/* nhãn cạnh tiêu đề bài */
function runChip(s) {
  if (!s.redo || s.step === 'res') return '';
  if (s.k === 'pin' || s.k === 'pintest') return ' <span class="chip lvF">Làm lại</span>';
  if (s.step === 'rem') return ' <span class="chip">Học bù</span>';
  return s.tries ? ` <span class="chip">Kiểm tra lại · lần ${s.tries + 1}</span>` : '';
}
function skillRows(s) {
  if (!s.per) return '';
  return `<div class="hbars" style="margin:6px 0 10px">${Object.entries(s.per).map(([k, v]) => `<div class="hb"><span>${esc(SKILL[k])}</span><div class="tr"><i style="width:${v}%;background:${v >= PASS.skill ? 'var(--ok)' : 'var(--bad)'}"></i><span class="tgt" style="left:${PASS.skill}%"></span></div><span>${s.skr[k].r}/${s.skr[k].t}</span></div>`).join('')}</div>`;
}
/* kết quả theo phần của bài kiểm tra + danh sách đúng phần sai */
function testLines(s, r) {
  const tb = s.tb; if (!tb) return '';
  const part = (n, b) => b.t ? `<div class="vchip ${b.r / b.t * 100 >= r.need ? 'ok' : 'bad'}">${n}: <b>${b.r}/${b.t}</b></div>` : '';
  const miss = (s.tmiss || []).map(no => Words.get(no)).filter(Boolean), gm = (s.tgmiss || []).map(no => Words.gram(s.lv).find(g => g.no === no)).filter(Boolean);
  return `<p>${s.k === 'unit' ? 'Kiểm tra chặng' : s.tries > 1 ? `Kiểm tra lại (lần ${s.tries})` : 'Kiểm tra nhỏ'}: <b>${r.pct}%</b> (cần ${r.need}%)</p><div class="checks" style="display:flex;flex-wrap:wrap;gap:8px">${part('Từ vựng', tb.w)}${part('Ngữ pháp', tb.g)}</div>
    ${!r.pass && miss.length ? `<p style="margin:10px 0 4px">Từ sai (${miss.length}):</p><ul class="missw">${miss.map(w => `<li><span class="zh nopy">${esc(w.x)}</span> <b>${esc(w.p)}</b> <span class="mute">${esc(w.v)}</span></li>`).join('')}</ul>` : ''}
    ${!r.pass && gm.length ? `<p style="margin:10px 0 4px">Ngữ pháp sai (${gm.length}):</p><ul class="missw">${gm.map(g => `<li><span class="zh">${esc(g.x)}</span> <span class="mute">${esc(g.cat)}</span></li>`).join('')}</ul>` : ''}`;
}
function resHtml(s) {
  const r = s.res || {};
  const verdict = r.pass ? '<span class="verdict pass">ĐẠT</span>' : '<span class="verdict fail">CHƯA ĐẠT</span>';
  const lines = [];
  if (s.k === 'lesson') {
    if (s.words.length) lines.push(`<p>✓ ${s.words.length} từ mới đã vào lịch ôn L1 (ôn lại sau 3 ngày, ${fmtD(SRS.gap(1, today()))}). Luyện có hướng dẫn: đúng ngay lần đầu ${s.acc ?? 100}%.</p>`);
    if (s.grams.length) lines.push(`<p>✓ ${s.grams.length} điểm ngữ pháp đã vào lịch ôn.</p>`);
    if (s.per) lines.push(`<p class="mute" style="margin-bottom:4px">Luyện 4 kỹ năng (không tính điểm qua bài):</p>${skillRows(s)}`);
  }
  if (['lesson', 'ltest', 'unit'].includes(s.k)) lines.push(testLines(s, r));
  if (s.k === 'mock') lines.push(`<div class="checks">${s.secs.map(x => `<div class="vchip ${s.parts[x] >= PASS.mockPart ? 'ok' : 'bad'}">${esc(SKILL[x])}: <b>${s.parts[x]}%</b></div>`).join('')}</div><p>Tổng: <b>${r.pct}%</b> (cần ${PASS.mock}% và mỗi phần ≥ ${PASS.mockPart}%)${s.o ? ' · <span class="warn">quá giờ</span>' : ''}</p>`);
  if (['pin', 'pintest', 'skill', 'consol', 'drill'].includes(s.k)) lines.push(`<p>Kết quả: <b>${r.pct}%</b>${r.need && s.k !== 'skill' ? ` (cần ${r.need}%)` : ''}</p>`);
  if (s.k === 'skill') lines.push(skillRows(s));
  const dir = directionFor(s, r);
  const show = !['consol', 'drill', 'skill'].includes(s.k);
  return `<div class="card">${show ? verdict : ''}${lines.join('')}${dir ? `<div class="dir"><h4>Phương hướng</h4>${dir}</div>` : ''}
    <div class="row end">${s.k === 'pin' && !r.pass ? '<button class="btn ghost" data-act="pinAgain">Làm lại ngay (câu mới)</button>' : ''}<a href="#hom-nay" class="btn ghost">Về Hôm nay</a>${s.k === 'lesson' && s.words?.length >= 3 ? `<button class="btn ghost" data-act="mcOpen" data-nos="${s.words.join(',')}" data-label="Từ vừa học (HSK${s.lv})">Học mặt chữ ${s.words.length} từ vừa học</button>` : ''}${nextBtn(s, r)}</div>${minsLine()}</div>
    ${reviewWrong(s)}`;
}
/* nút đi tiếp ngay sau khi xong bài: học bù / kiểm tra lại (chưa đạt) hoặc bài kế tiếp (đã đạt) */
function nextBtn(s, r) {
  if (s.k === 'pin' && !r.pass) return '';
  if (s.k === 'mock' && !r.pass) {
    const weak = (s.weakPart?.length ? s.weakPart : s.secs || []).filter(x => SKILL[x]);
    return weak.map(x => `<button class="btn ghost" data-act="runExtra" data-sk="${x}">Luyện thêm ${esc(SKILL[x].split(' ')[1])}</button>`).join('') + '<button class="btn" data-act="runStart">Thi thử lại (đề mới)</button>';
  }
  const t = Plan.task(); if (!t || ['done', 'loading'].includes(t.k)) return '';
  if (t.redo) return `<button class="btn" data-act="runStart">${esc(Plan.redoView(t).btn)} ›</button>`;
  if (Plan.block(t)) { const due = Plan.dueN(); return due ? `<button class="btn" data-act="go" data-to="on-tap">Ôn ${due} thẻ đến hạn ›</button>` : ''; }
  return `<button class="btn" data-act="runStart">Học tiếp: ${esc(Plan.taskName(t))} ›</button>`;
}
function minsLine() {
  const m = Plan.minsToday(), min = Plan.dayMin();
  return `<p class="mute" style="margin-top:8px">Hôm nay đã học ${m}/${min} phút${m >= min ? ' — ✓ đạt mức tối thiểu, học thêm thoải mái.' : '.'}</p>`;
}
function directionFor(s, r) {
  const f = r.focus || [], zh = f.filter(isZH), other = f.filter(x => !isZH(x));
  if (r.pass) {
    if (s.k === 'pin') return `<p>Qua bài ${s.i + 1}. ${s.i + 1 < PIN.length ? 'Bài tiếp theo mở ở Hôm nay.' : 'Tiếp theo: Kiểm tra phát âm để vào HSK1.'}</p>`;
    if (s.k === 'pintest') return '<p>Bạn đã sẵn sàng học HSK1. Mỗi ngày: ôn thẻ đến hạn → bài học mới.</p>';
    if (s.k === 'lesson' || s.k === 'ltest') return `<p>Bạn nắm được bài này. Các từ sẽ được hỏi lại sau 3 ngày (L1) để chuyển vào trí nhớ dài hạn. Bài mới đã mở — học tiếp ngay nếu còn sức, hoặc dừng ở đây nếu đã đủ ${Plan.dayMin()} phút.</p>`;
    if (s.k === 'unit') return '<p>Qua chặng. Học tiếp bài mới; các thẻ từ vẫn được ôn theo lịch L1–L4.</p>';
    if (s.k === 'mock') { const g = Plan.gate(s.lv); return `<p>Thi thử đạt ${g.passDays}/2 ngày. Từ của cấp đã ôn qua ít nhất 1 lần: ${g.firmPct}% (cần 90%).${g.mockOk && g.firmOk ? '' : ' Tiếp tục ôn thẻ đều đặn; app tự mở cấp tiếp theo khi đủ điều kiện.'}</p>`; }
    if (s.k === 'skill') return '<p>Tốt. Luyện thêm không ảnh hưởng tiến độ; làm tiếp bao nhiêu cũng được.</p>';
    return '';
  }
  const tips = [];
  if (s.k === 'pin' || s.k === 'pintest') tips.push('Nghe lại phần mẫu, đọc to theo từng âm. Để ý cặp âm trong nhãn của từng câu sai.', zh.length ? `Các từ sai: <span class="zh">${esc(zh.join('、'))}</span>` : '');
  if (['lesson', 'ltest', 'unit'].includes(s.k)) {
    const nw = (s.tmiss || []).length, ng = (s.tgmiss || []).length;
    tips.push(`Chưa đạt nghĩa là còn vài chỗ chưa chắc, không phải học lại từ đầu: ${[nw ? `${nw} từ` : '', ng ? `${ng} điểm ngữ pháp` : ''].filter(Boolean).join(' và ') || 'vài câu'} (liệt kê ở trên, chi tiết trong "Xem lại câu sai").`,
      `<b>Bước tiếp: Học bù</b> — xem lại đúng phần sai (nghĩa, âm Hán Việt, thanh điệu, câu ví dụ), luyện có hướng dẫn đến khi đúng, rồi <b>kiểm tra lại</b> bằng câu hỏi mới. Làm ngay hoặc lúc khác trong ngày, không giới hạn số lần. Bài mới mở khi đạt.`);
    if (s.k === 'unit') tips.push('Các từ sai đã lùi 1 bậc trong lịch ôn (thành thẻ "ôn lại") — sẽ gặp lại ở trang Ôn thẻ.');
  }
  if (s.k === 'skill') tips.push('Xem lại các câu sai bên dưới; câu sai đã thành thẻ ôn. Luyện thêm không chặn bài mới — làm lại lúc nào cũng được.', other.length ? '<ul>' + other.slice(0, 4).map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '', zh.length ? `Từ cần ôn: <span class="zh">${esc(zh.join('、'))}</span>` : '');
  if (s.k === 'mock') tips.push('Chưa đủ điểm để lên cấp — không có bài nợ, bạn vẫn ôn thẻ và luyện bình thường. Luyện thêm riêng phần yếu (nút bên dưới), xem lại câu sai, rồi thi thử lại bằng đề mới khi thấy sẵn sàng.', other.length ? '<ul>' + other.slice(0, 5).map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '');
  const rd = Plan.redo();
  if (rd?.tries >= 3 && rd.k !== 'pintest') tips.push(`<b>Đã ${rd.tries} lần chưa đạt.</b> Đừng làm dồn dập để đoán đáp án: nghỉ 10–15 phút, hoặc để mai làm sau một giấc ngủ (trí nhớ được củng cố khi ngủ). Nếu bài nào cũng thấy nặng, giảm số từ mới mỗi bài trong Cài đặt (ví dụ 5–6 từ).`);
  else if (rd?.tries >= 3) tips.push(`<b>Đã trượt ${rd.tries} lần liên tiếp.</b> Nghỉ 10–15 phút, nghe lại phần mẫu rồi mới làm lại.`);
  return tips.filter(Boolean).map(t => /^<(ul|p|div)\b/.test(t) ? t : `<p>${t}</p>`).join('');
}
function reviewWrong(s) {
  const wrong = s.k === 'mock' ? (s.secs || []).flatMap(x => Q.wrongItems(s.qs[x])) : ['lesson', 'ltest', 'unit'].includes(s.k) ? (s.q ? Q.wrongItems(s.q) : []) : s.wrong ? s.wrong : s.q ? Q.wrongItems(s.q) : [];
  if (!wrong.length || ['consol', 'drill'].includes(s.k)) return '';
  return `<details class="card flat"><summary><b>Xem lại ${wrong.length} câu sai</b></summary>${wrong.slice(0, 20).map(it => {
    const right = it.t === 'order' ? ordKeys(it)[0] || '' : it.t === 'open' ? it.model : it.opts?.[it.ans];
    const src = it.text || it.lines?.map(l => l.t).join(' / ') || (it.w ? Words.get(it.w)?.x : '') || '';
    return `<div class="wrongrow"><div class="zh">${esc(src)}</div><div>Đáp án: <b class="${isZH(right) ? 'zh' : ''}">${esc(right || '')}</b></div>${it.exp ? `<div class="mute">${esc(it.exp)}</div>` : ''}${it.vi ? `<div class="mute">${esc(it.vi)}</div>` : ''}</div>`;
  }).join('')}</details>`;
}

ACT.runStart = () => { const t = Plan.task(), why = Plan.block(t); if (why) { toast(why, 5200); return; } Run.start(t); };
ACT.runResume = () => { location.hash = '#hoc'; };
ACT.runExtra = b => {
  const lv = Plan.ph(); if (lv < 1 || lv > 5) return;
  const sk = b.dataset.sk;
  Run.start(sk === 'all' ? {k: 'skill', lv, sks: ['L', 'R', 'W', 'S'], n: 3, extra: true} : {k: 'skill', lv, sks: [sk], n: 5, extra: true});
};
ACT.runDrill = () => { const lv = Plan.ph(); if (lv < 1 || lv > 5) return; if ([...Store.cards.values()].filter(c => c.k === 'w').length < 4) { toast('Học ít nhất 4 từ trước.'); return; } Run.start({k: 'drill', lv}); };
ACT.runQuit = async () => {
  const s = UI.state.run; if (!s) return;
  const msg = s.k === 'mock' ? 'Dừng thi thử? Bài sẽ được chấm với các câu đã làm (câu chưa làm tính sai).' : s.k === 'lesson' && s.committed ? 'Dừng bài? Từ mới đã lưu vào lịch ôn. Bài kiểm tra nhỏ sẽ chờ ở trang Hôm nay.' : s.step === 'rem' ? 'Dừng học bù? Lúc khác mở lại từ trang Hôm nay.' : 'Dừng bài? Phần đang làm chưa được lưu.';
  if (!(await UI.confirm(msg, 'Dừng'))) return;
  Voice.stop(); Mic.stop();
  if (s.k === 'mock' && s.step === 'mock') { Run.finish(); return; }
  { const sec = Run.secOf(s); if (sec >= 30) Store.saveSession({kind: 'time', sec, ts: Date.now(), d: today()}); }
  if (s.k === 'lesson' && s.committed) { UI.state.run = null; location.hash = '#hom-nay'; return; }
  UI.state.run = null; location.hash = '#hom-nay';
};
ACT.ltGo = () => { const s = UI.state.run; if (!s?.q) return; if (!Q.total(s.q)) { Run.finish(); return; } s.step = 'test'; UI.render(true); };
ACT.remQuiz = () => Run.remQuiz();
ACT.pinGo = () => { const s = UI.state.run; s.q = Q.make(Pin.items(PIN[s.i].drill)); s.step = 'quiz'; UI.render(true); };
ACT.pinAgain = () => { const s = UI.state.run; Run.start({k: 'pin', i: s.i}); };
ACT.learnNext = () => Run.learnNext();
ACT.learnPrev = () => { const s = UI.state.run, a = s.bounds?.[s.bi || 0]?.[0] || 0; if (s.li > a) { s.li--; UI.render(true); } };
ACT.gramQuiz = () => Run.gramQuiz();
ACT.gramRetry = () => { const s = UI.state.run; s.gerr = ''; Run.loadGram(); };
ACT.runRetryGen = () => { const s = UI.state.run; if (s.k === 'mock') { s.step = 'gen'; Run.genMock(); } else Run.genSkill(); };
/* trộn câu hỏi, tránh 2 câu cùng một từ đứng liền nhau */
function spread(items) {
  const order = shuffle(items);
  for (let k = 1; k < order.length; k++) if (order[k].w && order[k].w === order[k - 1].w) { const j = order.findIndex((x, m) => m > k && x.w !== order[k].w); if (j > 0) [order[k], order[j]] = [order[j], order[k]]; }
  return order;
}
