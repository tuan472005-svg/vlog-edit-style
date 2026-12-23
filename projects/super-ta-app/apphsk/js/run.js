/* run.js — chạy bài: phát âm, bài học mới (từ → kiểm tra → ngữ pháp → kỹ năng), kiểm tra chặng, thi thử, luyện thêm */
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
  return `<div class="winfo"><span class="zh big3">${esc(w.x)}</span> <b>${esc(w.p)}</b> <span class="mute">· ${esc(w.hv)}</span> ${playBtn(w.x, 'zh', 'Nghe')}<div>${esc(w.v)}</div></div>`;
}
function qHtml(q, head = '') {
  if (q.done) return '';
  const it = Q.cur(q), n = Q.total(q), a = q.ans;
  const pos = q.mode === 'master' ? `Câu ${Math.min(q.i + 1, q.order.length)}/${q.order.length}${it.again ? ' · làm lại' : ''}` : `Câu ${q.i + 1}/${n}`;
  let body = '';
  const hasAudio = !!audioOf(it);
  const listen = hasAudio ? `<button class="btn ghost sm" data-act="qSay">${ICON.play}${it.lines?.length > 1 ? 'Nghe đoạn hội thoại' : 'Nghe'}</button>` : '';
  if (it.t === 'order') {
    const used = new Set(q.pick);
    body = `<p class="mute">Sắp xếp thành câu đúng${it.vi && a ? '' : ''}</p>
      <div class="ordline zh" aria-live="polite">${q.pick.length ? q.pick.map((k, j) => `<button class="tile on" data-act="qUnpick" data-j="${j}" ${a ? 'disabled' : ''}>${esc(it.words[k])}</button>`).join('') : '<span class="mute">Chạm các mảnh từ bên dưới theo thứ tự</span>'}</div>
      <div class="tiles zh">${it.words.map((w, k) => `<button class="tile" data-act="qTile" data-k="${k}" ${used.has(k) || a ? 'disabled' : ''}>${esc(w)}</button>`).join('')}</div>
      ${a ? '' : `<div class="row"><button class="btn ghost sm" data-act="qClear">Xoá</button><button class="btn" data-act="qOrder" ${q.pick.length ? '' : 'disabled'}>Kiểm tra</button></div>`}`;
  } else if (it.t === 'open') {
    body = `<p><b>${esc(it.prompt)}</b></p>${listen}
      <div class="ansbox"><textarea id="qOpen" class="zh" rows="3" placeholder="Gõ chữ Hán hoặc pinyin…" ${a || q.busy ? 'disabled' : ''}>${esc(q.draft || '')}</textarea>${micBtn('qOpen', 'zh')}</div><p class="hint mute"></p>
      ${a ? '' : `<div class="row"><button class="btn" data-act="qOpenSubmit" ${q.busy ? 'disabled' : ''}>${q.busy ? 'Đang chấm…' : 'Nộp câu trả lời'}</button></div>`}`;
  } else {
    const showText = it.text ? `<div class="read zh">${esc(it.text)}</div>` : '';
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
    if (it.t === 'order') det.push(`<div>Đáp án: <b class="zh">${esc(it.ans[0])}</b>${it.py ? ` <span class="mute">${esc(it.py)}</span>` : ''}</div>`);
    if (it.t === 'open') {
      if (a.reason) det.push(`<div>${esc(a.reason)}</div>`);
      if (a.better) det.push(`<div>Sửa: <b class="zh">${esc(a.better)}</b> ${a.py ? `<span class="mute">${esc(a.py)}</span>` : ''}</div>`);
      det.push(`<div class="mute">Câu mẫu: <span class="zh">${esc(it.model)}</span> ${esc(it.py)}</div>`);
    }
    if ((it.lines?.length || it.text) && (it.py || it.vi)) det.push(`<div class="mute">${it.lines?.length ? `<span class="zh">${esc(it.lines.map(l => l.t).join(' / '))}</span><br>` : ''}${esc(it.py)}${it.vi ? '<br>' + esc(it.vi) : ''}</div>`);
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
const curQ = () => { if (UI.route === 'on-tap') return UI.state.rv?.q; const s = UI.state.run; return s?.k === 'mock' ? s.qs?.[s.part] : s?.q; };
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
ACT.qOrder = () => {
  const q = curQ(); if (!q || q.ans) return;
  const it = Q.cur(q), norm = s => String(s).replace(/[\s，。！？、,.!?；;：:"“”'‘’]/g, '');
  const got = norm(q.pick.map(k => it.words[k]).join(''));
  Q.record(q, it.ans.some(a => norm(a) === got)); UI.render(true);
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
    await Store.saveHsk({lv: {[lv]: {ptr: Math.max(st.ptr || 0, s.to), les: (st.les || 0) + 1, ut: ut + 1, ...(ut === 0 ? {us: s.from} : {})}}, day: {d: today(), n: Plan.dayLes() + 1}, ...(Store.hsk.start ? {} : {start: today()})}).catch(() => {});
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
      Store.saveHsk({lv: {[lv]: {les: (st.les || 0) + 1}}, day: {d: today(), n: Plan.dayLes() + 1}}).catch(() => {});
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
    if (!s.sks.length) { this.finish(); return; }
    Object.assign(s, {sq, loc, local: loc.length === s.sks.length, si: 0, sk: s.sks[0], skr: {}, wrong: []});
    s.q = Q.make(sq[s.sk], 'test'); s.step = 'skill'; UI.render(true);
  },
  /* xong 1 kỹ năng trong chuỗi → kỹ năng tiếp, hết thì chấm */
  skillNext() {
    const s = this.s, q = s.q;
    s.skr[s.sk] = {r: Q.right(q), t: Q.total(q)}; s.wrong.push(...Q.wrongItems(q));
    if (s.si < s.sks.length - 1) { s.si++; s.sk = s.sks[s.si]; s.q = Q.make(s.sq[s.sk], 'test'); UI.render(true); return; }
    this.finish();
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
    for (const c of gcards) { const it = shuffle(Gram.items(lv, Number(c.id.slice(1))))[0]; if (it) items.push({...it, g: c.id}); }
    this.s = {k: 'unit', lv, from: t.from, to: t.to, step: 'quiz', q: Q.make(shuffle(items), 'test'), redo: !!t.redo};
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
    if (s.k === 'lesson') {
      if (s.step === 'quiz') {
        this.tally(s.q);
        if (s.qk === 'batch' && s.bi < s.bounds.length - 1) { s.bi++; s.li = s.bounds[s.bi][0]; s.q = null; s.step = 'learn'; UI.render(true); setTimeout(() => Voice.say(Words.get(s.words[s.li])?.x, 'zh'), 200); return; }
        if (s.qk === 'batch' && s.bounds.length > 1) { this.mixQuiz(); return; }
        this.commitWords(); s.q = null; s.step = 'gram'; if (s.grams.length) this.loadGram(); else this.toSkill(); return;
      }
      if (s.step === 'gram') { this.gramDone(); return; }
      if (s.step === 'skill') { this.skillNext(); return; }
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
      await Store.saveHsk({redo: {k, lv: s.lv || 0, d, tries, v: pct, need, focus: [...new Set(focus)].slice(0, 8), ...extra}, ...stuck}).catch(() => {});
    };
    const clearRedo = async () => { if (r && isRedo) await Store.saveHsk({redo: null, stuck: null}).catch(() => {}); };

    if (s.k === 'pin' || s.k === 'pintest') {
      pct = Q.pct(s.q); need = s.k === 'pin' ? PASS.pin : PASS.pinTest; pass = pct >= need;
      focus = Q.wrongItems(s.q).map(it => Words.get(it.w)?.x).filter(Boolean);
      await save({kind: s.k, i: s.i ?? -1, pct, pass, ts: now, d});
      if (s.k === 'pin' && pass) await Store.saveHsk({pin: {n: Math.max(Store.hsk.pin?.n || 0, s.i + 1)}}).catch(() => {});
      if (s.k === 'pintest') {
        if (pass) { await Store.saveHsk({ph: Math.max(1, Plan.ph()), redo: null, stuck: null, start: Store.hsk.start || d}).catch(() => {}); Words.load(1).catch(() => {}); }
        else await setRedo('pintest', {});
      }
    } else if (s.k === 'lesson' || s.k === 'skill') {
      if (s.k === 'lesson' && !s.committed && s.words.length) await this.commitWords();
      if (s.skr && Object.keys(s.skr).length) {
        /* đạt khi: tổng ≥ 80% và không kỹ năng nào dưới 60%; kỹ năng < 80% phải làm lại */
        let R = 0, T = 0; const per = {};
        for (const [k, x] of Object.entries(s.skr)) { R += x.r; T += x.t; per[k] = x.t ? Math.round(x.r / x.t * 100) : 0; }
        pct = T ? Math.round(R / T * 100) : 0; need = PASS.skill;
        pass = pct >= need && Object.values(per).every(v => v >= 60);
        const weak = Object.keys(per).filter(k => per[k] < need);
        const wrong = s.wrong || [];
        focus = wrong.map(it => it.w ? Words.get(it.w)?.x : (it.exp || it.vi || '')).filter(Boolean);
        for (const k of Object.keys(per)) await save({kind: 'skill', lv: s.lv, sk: k, pct: per[k], pass: per[k] >= need, n: s.skr[k].t, redo: isRedo, local: (s.loc || []).includes(k), ts: now, d});
        this.errCards(wrong, s.lv, 4);
        s.per = per; s.weak = weak;
        if (pass) await clearRedo(); else if (!s.extra) await setRedo('skill', {sks: weak.length ? weak : Object.keys(per)});
      }
    } else if (s.k === 'unit') {
      pct = Q.pct(s.q); need = PASS.unit; pass = pct >= need;
      const miss = Q.missedWords(s.q);
      focus = miss.map(no => Words.get(no)?.x).filter(Boolean);
      for (const no of miss) { const c = Store.get('w' + no); if (c && !c.rd) Store.patch(c.id, SRS.fail(c)); }
      for (const it of Q.wrongItems(s.q)) if (it.g) { const c = Store.get(it.g); if (c && !c.rd) Store.patch(c.id, SRS.fail(c)); }
      const st = Plan.L(s.lv);
      await save({kind: 'unit', lv: s.lv, u: (st.u || 0) + 1, pct, pass, miss, redo: isRedo, ts: now, d});
      if (pass) { await Store.saveHsk({lv: {[s.lv]: {u: (st.u || 0) + 1, ut: 0, us: s.to}}, day: {d, n: Plan.dayLes() + 1}, ...(isRedo ? {redo: null, stuck: null} : {})}).catch(() => {}); }
      else await setRedo('unit', {from: s.from, to: s.to});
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
      if (pass) { await clearRedo(); } else await setRedo('mock', {});
      s.parts = parts; s.o = o;
    } else if (s.k === 'consol' || s.k === 'drill') {
      pct = Q.pct(s.q); pass = true;
      await save({kind: s.k, lv: s.lv, pct, ts: now, d});
    }
    s.res = {pct, need, pass, focus: [...new Set(focus)], isRedo}; s.step = 'res';
    if (s.k === 'mock' && pass) await Plan.checkLevelUp();
    else if (s.k === 'consol') await Plan.checkLevelUp();
    s.res.sks = s.weak || [];
    Cal.sync();
    UI.render(true);
  },
  errCards(wrong, lv, max) {
    const out = [];
    for (const it of wrong) {
      if (out.length >= max) break;
      if (it.w || it.t === 'open' || it.t === 'pin') continue;
      const x = it.t === 'order' ? it.ans[0] : (it.text || it.lines?.map(l => l.t).join(' ') || '').slice(0, 80);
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
  key() { const s = UI.state.run; return s ? s.k + s.step + (s.li ?? '') + (s.gi ?? '') + (s.part || '') : ''; },
  html() {
    const s = UI.state.run;
    if (!s) return `<h2>Không có bài nào đang làm</h2><p><a href="#hom-nay" class="btn">Về Hôm nay</a></p>`;
    const head = `<div class="row"><a href="#hom-nay" class="btn ghost sm">‹ Hôm nay</a><span class="sp"></span>${s.step !== 'res' ? '<button class="btn ghost sm" data-act="runQuit">Dừng bài</button>' : ''}</div>
      <h2 style="margin-top:12px">${esc(RUN_TITLE(s))}${s.redo ? ' <span class="chip lvF">Bắt buộc làm lại</span>' : ''}</h2>`;
    return head + this.body(s);
  },
  body(s) {
    if (s.step === 'res') return resHtml(s);
    if (s.k === 'pin' && s.step === 'read') {
      const p = PIN[s.i];
      const ex = Pin.items(p.drill).slice(0, 6);
      return `<div class="card prose">${p.html}</div>
        <div class="card flat"><h3>Nghe mẫu</h3><div class="row">${ex.map(it => playBtn(it.zh, 'zh', it.zh + ' · ' + it.opts[it.ans])).join('')}</div></div>
        <div class="row end"><button class="btn" data-act="pinGo">Bắt đầu luyện (${Pin.items(p.drill).length} câu, cần ≥ ${PASS.pin}%)</button></div>`;
    }
    if (s.k === 'lesson') return lessonHtml(s);
    if (s.step === 'gen' || s.step === 'skgen') return `<div class="card"><p class="skel">AI đang soạn bài ${s.k === 'mock' ? 'thi thử' : 'luyện'} chỉ dùng các từ bạn đã học…</p></div>`;
    if (s.step === 'noai') return `<div class="note">Thi thử cần AI (Claude) để ra đề. Hãy mở app trên claude.ai và cho phép dùng Claude, rồi bấm lại.</div><button class="btn" data-act="runRetryGen">Thử lại</button>`;
    if (s.step === 'genfail') return `<div class="note">${esc(s.gerr || 'Chưa soạn được đề.')}</div><button class="btn" data-act="runRetryGen">Thử lại</button>`;
    if (s.k === 'mock' && s.step === 'mock') {
      const q = s.qs[s.part];
      const tabs = s.secs.map(x => `<span class="chip ${x === s.part ? 'on' : ''}">${esc(SKILL[x])} ${Q.total(s.qs[x])} câu</span>`).join('');
      return `<div class="row">${tabs}<span class="sp"></span><span class="chip" id="mockTimer"></span></div>${qHtml(q)}`;
    }
    const intro = s.k === 'unit' ? `<p class="mute">Mỗi câu chỉ trả lời 1 lần. Cần ≥ ${PASS.unit}% để qua chặng; từ sai sẽ phải học lại ngay hôm nay.</p>`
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
  /* thanh các bước nhỏ: Từ 1–4 → Kiểm tra → Từ 5–8 → Kiểm tra → Tổng hợp → Ngữ pháp → Nghe → Đọc → Viết → Nói */
  const B = s.bounds || (s.words.length ? [[0, s.words.length]] : []), steps = [];
  B.forEach(([a, b], i) => steps.push(['l' + i, `Từ ${a + 1}–${b}`], ['q' + i, 'Kiểm tra']));
  if (B.length > 1) steps.push(['mix', 'Tổng hợp']);
  if (s.grams.length) steps.push(['gram', `Ngữ pháp ×${s.grams.length}`]);
  for (const k of s.sks || ['L']) steps.push(['sk' + k, SKILL[k].split(' ')[1]]);
  const curStep = s.step === 'learn' ? 'l' + (s.bi || 0) : s.step === 'quiz' ? (s.qk === 'mix' ? 'mix' : 'q' + (s.bi || 0)) : s.step === 'gram' ? 'gram' : 'sk' + (s.step === 'skgen' ? (s.sks || ['L'])[0] : s.sk);
  const idx = steps.findIndex(([k]) => k === curStep);
  const bar = `<div class="lsteps">${steps.map(([k, n], i) => `<span class="${i < idx ? 'done' : i === idx ? 'on' : ''}">${i + 1}. ${n}</span>`).join('')}</div>`;
  if (s.step === 'learn') {
    const w = Words.get(s.words[s.li]), ex = s.ex[w.x];
    return bar + `<div class="card learn">
      <div class="mute">Từ ${s.li + 1}/${s.words.length} · nhóm ${(s.bi || 0) + 1}/${B.length} · HSK${s.lv}</div>
      <div class="big zh">${esc(w.x)}</div>
      <div class="pyl">${esc(w.p)} ${playBtn(w.x, 'zh', 'Nghe')}</div>
      <div>Hán Việt: <b>${esc(w.hv)}</b>${w.pos ? ` · <span class="mute">${esc(w.pos)}</span>` : ''}</div>
      <div class="mean">${esc(w.v)}</div>
      ${ex ? `<div class="exbox"><span class="zh">${esc(ex[0])}</span> ${playBtn(ex[0], 'zh', '')}<div class="mute">${esc(ex[1])}</div><div>${esc(ex[2])}</div></div>` : (AI.ok() ? '<p class="mute skel">AI đang viết câu ví dụ…</p>' : '')}
      <p class="mute">Đọc to theo 2–3 lần, nhìn chữ và nhớ âm Hán Việt để liên tưởng nghĩa.</p>
      <div class="row end">${s.li > (B[s.bi || 0]?.[0] || 0) ? '<button class="btn ghost" data-act="learnPrev">‹ Trước</button>' : ''}<button class="btn" data-act="learnNext">${s.li < (B[s.bi || 0]?.[1] || s.words.length) - 1 ? 'Từ tiếp ›' : `Kiểm tra nhóm ${(s.bi || 0) + 1} ›`}</button></div>
    </div>`;
  }
  if (s.step === 'quiz') return bar + `<p class="mute">${s.qk === 'mix' ? 'Vòng tổng hợp: mỗi từ 1 câu, trộn các nhóm, kiểu hỏi khác — nhớ lại sau vài phút giúp nhớ lâu hơn.' : `Kiểm tra nhóm ${(s.bi || 0) + 1}: mỗi từ 2 câu (nghĩa, thanh điệu/nghe).`} Sai thì hỏi lại đến khi đúng — cổng "không đạt không cho qua".</p>` + qHtml(s.q);
  if (s.step === 'gram') {
    const no = s.grams[s.gi], g = Words.gram(s.lv).find(x => x.no === no), p = Gram.get(s.lv, no);
    const head = `<div class="mute">Điểm ngữ pháp ${s.gi + 1}/${s.grams.length} · ${esc(g.cat)}</div><h3 class="zh">${esc(g.x)}</h3>`;
    if (s.gphase === 'load') return bar + `<div class="card">${head}<p class="skel">Đang chuẩn bị giải thích…</p></div>`;
    if (s.gphase === 'quiz') return bar + `<div class="card flat">${head}${p?.form ? `<p><b>${esc(p.form)}</b></p>` : ''}</div>` + qHtml(s.q);
    const exs = p?.ex?.length ? p.ex : g.ex.map(zh => ({zh}));
    return bar + `<div class="card">${head}
      ${p ? `<p><b>${esc(p.form)}</b></p><p>${esc(p.vi)}</p>` : `<div class="note">${esc(s.gerr || 'Chưa có AI để giải thích bằng tiếng Việt.')} Đọc kỹ các câu ví dụ chính thức bên dưới.</div>`}
      <h4>Ví dụ</h4>${exs.map(e => `<div class="exbox"><span class="zh">${esc(e.zh)}</span> ${playBtn(e.zh, 'zh', '')}${e.py ? `<div class="mute">${esc(e.py)}</div>` : ''}${e.vi ? `<div>${esc(e.vi)}</div>` : ''}</div>`).join('')}
      <div class="row end">${!p && AI.ok() ? '<button class="btn ghost" data-act="gramRetry">Thử lại AI</button>' : ''}<button class="btn" data-act="gramQuiz">Luyện ›</button></div></div>`;
  }
  if (s.step === 'skgen') return bar + `<div class="card"><p class="skel">AI đang soạn ${s.sks.length} bài nhỏ (${esc(s.sks.map(k => SKILL[k].split(' ')[1]).join(', '))}, mỗi bài ${s.n} câu) chỉ dùng các từ bạn đã học…</p></div>`;
  if (s.step === 'skill') return bar + skillHead(s) + qHtml(s.q);
  return bar;
}

function skillHead(s) {
  const loc = (s.loc || []).includes(s.sk);
  return `<p class="mute">${s.sks.length > 1 ? `Kỹ năng ${s.si + 1}/${s.sks.length}: ` : ''}<b>${esc(SKILL[s.sk])}</b> · ${s.q ? Q.total(s.q) : s.n} câu, mỗi câu 1 lần. Cần tổng ≥ ${PASS.skill}% và không kỹ năng nào dưới 60%; kỹ năng chưa đạt phải làm lại (làm ngay được).${loc ? ' (AI chưa sẵn sàng — dùng câu hỏi từ vựng thay thế)' : ''}</p>`;
}
function skillRows(s) {
  if (!s.per) return '';
  return `<div class="hbars" style="margin:6px 0 10px">${Object.entries(s.per).map(([k, v]) => `<div class="hb"><span>${esc(SKILL[k])}</span><div class="tr"><i style="width:${v}%;background:${v >= PASS.skill ? 'var(--ok)' : 'var(--bad)'}"></i><span class="tgt" style="left:${PASS.skill}%"></span></div><span>${s.skr[k].r}/${s.skr[k].t}</span></div>`).join('')}</div>`;
}
function resHtml(s) {
  const r = s.res || {};
  const verdict = r.pass ? '<span class="verdict pass">ĐẠT</span>' : '<span class="verdict fail">CHƯA ĐẠT</span>';
  const lines = [];
  if (s.k === 'lesson') {
    lines.push(`<p>✓ ${s.words.length} từ mới đã vào lịch ôn L1 (ôn lại sau 3 ngày, ${fmtD(SRS.gap(1, today()))}). Đúng ngay lần đầu: ${s.acc ?? 100}%.</p>`);
    if (s.missed?.length) lines.push(`<p class="mute">Từ phải hỏi lại nhiều: <span class="zh">${esc(s.missed.map(no => Words.get(no)?.x).join('、'))}</span> — ôn thêm hôm nay.</p>`);
    if (s.grams.length) lines.push(`<p>✓ ${s.grams.length} điểm ngữ pháp đã vào lịch ôn.</p>`);
    if (s.per) lines.push(`<p>Luyện ${Object.keys(s.per).length} kỹ năng: <b>${r.pct}%</b> (cần ${PASS.skill}%, mỗi kỹ năng ≥ 60%).</p>${skillRows(s)}`);
  }
  if (s.k === 'mock') lines.push(`<div class="checks">${s.secs.map(x => `<div class="vchip ${s.parts[x] >= PASS.mockPart ? 'ok' : 'bad'}">${esc(SKILL[x])}: <b>${s.parts[x]}%</b></div>`).join('')}</div><p>Tổng: <b>${r.pct}%</b> (cần ${PASS.mock}% và mỗi phần ≥ ${PASS.mockPart}%)${s.o ? ' · <span class="warn">quá giờ</span>' : ''}</p>`);
  if (['unit', 'pin', 'pintest', 'skill', 'consol', 'drill'].includes(s.k)) lines.push(`<p>Kết quả: <b>${r.pct}%</b>${r.need ? ` (cần ${r.need}%)` : ''}</p>`);
  if (s.k === 'skill') lines.push(skillRows(s));
  const dir = directionFor(s, r);
  const show = s.k === 'consol' || s.k === 'drill' || (s.k === 'lesson' && !s.per);
  return `<div class="card">${show ? '' : verdict}${lines.join('')}${dir ? `<div class="dir"><h4>Phương hướng</h4>${dir}</div>` : ''}
    <div class="row end">${s.k === 'pin' && !r.pass ? '<button class="btn ghost" data-act="pinAgain">Làm lại ngay (câu mới)</button>' : ''}${nextBtn(s, r)}<a href="#hom-nay" class="btn ghost">Về Hôm nay</a></div>${minsLine()}</div>
    ${reviewWrong(s)}`;
}
/* nút đi tiếp ngay sau khi xong bài: làm lại (chưa đạt) hoặc bài kế tiếp (đã đạt) */
function nextBtn(s, r) {
  if (s.k === 'pin' && !r.pass) return '';
  const t = Plan.task(); if (!t || ['done', 'loading'].includes(t.k)) return '';
  const due = Plan.dueN();
  if (t.redo && due) return `<button class="btn" data-act="go" data-to="on-tap">Ôn ${due} thẻ trượt rồi làm lại</button>`;
  if (t.redo) return '<button class="btn" data-act="runStart">Làm lại ngay (câu hỏi mới)</button>';
  if (Plan.block(t)) return '';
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
    if (s.k === 'mock') { const g = Plan.gate(s.lv); return `<p>Thi thử đạt ${g.passDays}/2 ngày. Từ của cấp đã ôn qua ít nhất 1 lần: ${g.firmPct}% (cần 90%).${g.mockOk && g.firmOk ? '' : ' Tiếp tục ôn thẻ đều đặn; app tự mở cấp tiếp theo khi đủ điều kiện.'}</p>`; }
    return '';
  }
  const tips = [];
  if (s.k === 'pin' || s.k === 'pintest') tips.push('Nghe lại phần mẫu, đọc to theo từng âm. Để ý cặp âm trong nhãn của từng câu sai.', zh.length ? `Các từ sai: <span class="zh">${esc(zh.join('、'))}</span>` : '');
  if (s.k === 'unit') tips.push(`Các từ sai (đã chuyển sang "ôn lại", phải ôn hôm nay): <span class="zh">${esc(zh.join('、'))}</span>.`, 'Ôn ngay các thẻ trượt ở trang Ôn thẻ, rồi làm lại bài kiểm tra chặng (câu hỏi mới) — làm lại bao nhiêu lần trong ngày cũng được, đến khi đạt mới học từ mới.');
  if (s.k === 'skill' || s.k === 'lesson') tips.push(`Xem lại các câu sai bên dưới, rồi làm lại phần ${esc((r.sks?.length ? r.sks : s.sks || []).map(k => SKILL[k].split(' ')[1]).join(', '))} (câu hỏi mới, mỗi kỹ năng 4 câu) — ngay bây giờ hoặc lúc khác trong ngày, không giới hạn số lần. Đạt mới mở bài mới.`, other.length ? '<ul>' + other.slice(0, 4).map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '', zh.length ? `Từ cần ôn: <span class="zh">${esc(zh.join('、'))}</span>` : '');
  if (s.k === 'mock') tips.push('Thi thử lại được ngay (đề mới). Nên xem lại câu sai và luyện thêm phần yếu ở trang Lộ trình trước khi thi lại.', '<ul>' + other.slice(0, 5).map(x => `<li>${esc(x)}</li>`).join('') + '</ul>');
  const rd = Plan.redo();
  if (rd?.tries >= 3) tips.push(`<b>Đã trượt ${rd.tries} lần liên tiếp.</b> Đừng làm lại liên tục để "đoán" đáp án: nghỉ 10–15 phút, xem lại câu sai, ôn thẻ của cấp này rồi mới làm lại. Nếu vẫn trượt, giảm số từ mới mỗi bài trong Cài đặt (ví dụ 5 từ).`);
  return tips.filter(Boolean).map(t => t.startsWith('<') ? t : `<p>${t}</p>`).join('');
}
function reviewWrong(s) {
  const wrong = s.k === 'mock' ? (s.secs || []).flatMap(x => Q.wrongItems(s.qs[x])) : s.wrong ? s.wrong : s.q ? Q.wrongItems(s.q) : [];
  if (!wrong.length || ['lesson', 'consol', 'drill'].includes(s.k) && !s.wrong) return '';
  return `<details class="card flat"><summary><b>Xem lại ${wrong.length} câu sai</b></summary>${wrong.slice(0, 20).map(it => {
    const right = it.t === 'order' ? it.ans[0] : it.t === 'open' ? it.model : it.opts?.[it.ans];
    const src = it.text || it.lines?.map(l => l.t).join(' / ') || (it.w ? Words.get(it.w)?.x : '') || '';
    return `<div class="wrongrow"><div class="zh">${esc(src)}</div><div>Đáp án: <b class="${isZH(right) ? 'zh' : ''}">${esc(right || '')}</b></div>${it.exp ? `<div class="mute">${esc(it.exp)}</div>` : ''}${it.vi ? `<div class="mute">${esc(it.vi)}</div>` : ''}</div>`;
  }).join('')}</details>`;
}

ACT.runStart = () => { const t = Plan.task(), why = Plan.block(t); if (why) { toast(why, 5200); return; } Run.start(t); };
ACT.runResume = () => { location.hash = '#hoc'; };
ACT.runExtra = b => {
  const lv = Plan.ph(); if (lv < 1 || lv > 5) return;
  if (Plan.redo()) { toast('Làm xong bài bắt buộc trước.'); return; }
  const sk = b.dataset.sk;
  Run.start(sk === 'all' ? {k: 'skill', lv, sks: ['L', 'R', 'W', 'S'], n: 3, extra: true} : {k: 'skill', lv, sks: [sk], n: 5, extra: true});
};
ACT.runDrill = () => { const lv = Plan.ph(); if (lv < 1 || lv > 5) return; if ([...Store.cards.values()].filter(c => c.k === 'w').length < 4) { toast('Học ít nhất 4 từ trước.'); return; } Run.start({k: 'drill', lv}); };
ACT.runQuit = async () => {
  const s = UI.state.run; if (!s) return;
  const msg = s.k === 'mock' ? 'Dừng thi thử? Bài sẽ được chấm với các câu đã làm (câu chưa làm tính sai).' : s.k === 'lesson' && s.committed ? 'Dừng bài? Từ mới đã lưu vào lịch ôn; phần còn lại bỏ qua.' : 'Dừng bài? Phần đang làm chưa được lưu.';
  if (!(await UI.confirm(msg, 'Dừng'))) return;
  Voice.stop(); Mic.stop();
  if (s.k === 'mock' && s.step === 'mock') { Run.finish(); return; }
  { const sec = Run.secOf(s); if (sec >= 30) Store.saveSession({kind: 'time', sec, ts: Date.now(), d: today()}); }
  if (s.k === 'lesson' && s.committed) { UI.state.run = null; location.hash = '#hom-nay'; return; }
  UI.state.run = null; location.hash = '#hom-nay';
};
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
