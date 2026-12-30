/* chars.js — Học mặt chữ (kiểu Quizlet): Thẻ ghi nhớ · Học · Ghép thẻ · Kiểm tra.
   Ở đây chữ Hán hiện KHÔNG kèm pinyin (.nopy): tập nhìn mặt chữ mà nhận ra âm và nghĩa.
   Mức thành thạo mặt chữ của mỗi từ (lưu ở doc "chars"): 0 chưa học · 1 nhìn chữ ra nghĩa · 2 nhìn chữ ra âm · 3 nghe/nghĩa → nhận ra chữ.
   Học theo bộ thủ (rad.js): mỗi chữ tách thành phần gợi nghĩa (bộ thủ) + phần gợi âm. Trước khi học 1 bộ thẻ, bộ thủ nào chưa thuộc
   được dạy và hỏi trước (sai thì hỏi lại đến khi đúng). Mức thuộc bộ thủ lưu ở "r": 0 chưa thuộc · 1 đúng 1 lần · 2 đã thuộc. */
'use strict';
const MC = {
  st: null, ex: null, loading: null, pend: {}, rpend: {}, tm: null, PASS: 90, WIN: 7, RNEW: 5,
  load() {
    if (this.st) return Promise.resolve(this.st);
    if (!Store.canWrite) return Promise.resolve(null);
    return this.loading ||= Cap.db.doc(Store.path('chars')).get().then(s => {
      this.ex = s.exists; const d = thaw(s.data()) || {};
      this.st = {w: d.w || {}, best: d.best || {}, tip: d.tip || {}, r: d.r || {}};
      App.emit('meta', 'chars'); return this.st;
    }).catch(e => { console.warn('chars', e); this.st = {w: {}, best: {}, tip: {}, r: {}}; return null; });
  },
  rec(no) { return this.st?.w['w' + no] || [0, 0, 0, '']; },
  m(no) { return this.rec(no)[0] || 0; },
  /* ghi kết quả 1 lần trả lời: ok true/false/null (null = không đổi đếm), m = mức mới (hoặc giữ nguyên) */
  bump(no, ok, m) {
    if (!this.st) return;
    const r = this.rec(no), n = [m == null ? r[0] : clamp(m, 0, 3), r[1] + (ok === true ? 1 : 0), r[2] + (ok === false ? 1 : 0), today()];
    this.st.w['w' + no] = n; this.pend['w' + no] = n;
    clearTimeout(this.tm); this.tm = setTimeout(() => this.save(), 900);
  },
  async save(extra = {}) {
    clearTimeout(this.tm);
    const w = this.pend, r = this.rpend; this.pend = {}; this.rpend = {};
    const patch = {...extra}; if (Object.keys(w).length) patch.w = w; if (Object.keys(r).length) patch.r = r;
    if (!Object.keys(patch).length || !Store.canWrite) return;
    try { await Store.mergeDoc('chars', patch, this.ex); this.ex = true; }
    catch (e) { console.warn('chars save', e); Object.assign(this.pend, w, this.pend); Object.assign(this.rpend, r, this.rpend); }
  },
  /* ----- bộ thủ ----- */
  rRec(k) { return this.st?.r?.[Rad.id(k)] || [0, 0, 0, '']; },
  rm(k) { return this.rRec(k)[0] || 0; },
  rBump(k, ok) {
    if (!this.st) return;
    const r = this.rRec(k), n = [ok ? Math.min(2, r[0] + 1) : Math.max(0, r[0] - 1), r[1] + (ok ? 1 : 0), r[2] + (ok ? 0 : 1), today()], id = Rad.id(k);
    this.st.r[id] = n; this.rpend[id] = n;
    clearTimeout(this.tm); this.tm = setTimeout(() => this.save(), 900);
  },
  /* bộ thủ chưa thuộc trong các từ này (nhiều chữ nhất trước) + chữ ví dụ */
  newRads(nos) {
    if (!Rad.d) return {keys: [], sample: {}};
    const gs = Rad.groups(nos).filter(g => this.rm(g.k) < 1).slice(0, this.RNEW);
    return {keys: gs.map(g => g.k), sample: Object.fromEntries(gs.map(g => [g.k, g.chars]))};
  },
  /* bộ thẻ theo bộ thủ: các từ đã học (chưa học từ nào thì lấy bài tiếp theo) có chữ thuộc bộ đó */
  radSets() {
    if (!Rad.d) return [];
    const base = this.sets().filter(s => !s.weak && s.key !== 'all');
    let nos = [...new Set(base.filter(s => !s.pre).flatMap(s => s.nos))];
    if (!nos.length) nos = base.filter(s => s.pre).flatMap(s => s.nos);
    return Rad.groups(nos).map(g => ({key: 'rad_' + Rad.id(g.k), rad: g.k, label: `Bộ ${Rad.g(g.k)} · ${Rad.info(g.k).name}`, nos: g.nos, chars: g.chars}));
  },
  /* các bộ thẻ: theo nhóm từ đã học (đúng thứ tự bài), xem trước bài tiếp theo, tất cả, từ hay nhầm */
  sets() {
    const N = Plan.N(), out = [], cur = clamp(Plan.ph() || 1, 1, 5);
    for (let lv = 1; lv <= 5; lv++) {
      const W = Words.list(lv), ptr = Math.min(W.length, Plan.L(lv).ptr || 0);
      if (!W.length) continue;
      for (let a = 0; a < ptr; a += N) out.push({key: `r${lv}_${a}_${Math.min(ptr, a + N)}`, lv, label: `HSK${lv} · nhóm ${a / N + 1}`, nos: W.slice(a, Math.min(ptr, a + N)).map(w => w.no)});
      if (lv === cur && ptr < W.length) out.push({key: `p${lv}_${ptr}`, lv, label: `HSK${lv} · bài tiếp theo (xem trước)`, pre: true, nos: W.slice(ptr, ptr + N).map(w => w.no)});
    }
    out.reverse();
    const learned = out.filter(s => !s.pre).flatMap(s => s.nos);
    if (learned.length > N) out.push({key: 'all', label: `Tất cả từ đã học`, nos: learned});
    const weak = learned.filter(no => { const r = this.rec(no); return r[2] > 0 && (r[0] < 3 || r[2] > r[1]); }).sort((a, b) => (this.rec(b)[2] - this.rec(b)[1]) - (this.rec(a)[2] - this.rec(a)[1])).slice(0, 20);
    if (weak.length >= 3) out.unshift({key: 'weak', label: 'Từ hay nhầm mặt chữ', weak: true, nos: weak});
    return out;
  },
  set(key) { return UI.state.mc?.custom?.key === key ? UI.state.mc.custom : String(key).startsWith('rad_') ? this.radSets().find(s => s.key === key) : this.sets().find(s => s.key === key); },
  levels() { const ls = [1]; for (let lv = 1; lv <= 5; lv++) if ((Plan.L(lv).ptr || 0) > 0 || lv === Plan.ph()) ls.push(lv); return [...new Set(ls)]; },
  words(set) { return (set?.nos || []).map(no => Words.get(no)).filter(Boolean); },
  pool(w) { return Words.list(w.lv); },
  stats(set) { const ms = (set?.nos || []).map(no => this.m(no)); return {n: ms.length, m3: ms.filter(m => m >= 3).length, mid: ms.filter(m => m > 0 && m < 3).length, z: ms.filter(m => !m).length}; },
  busy() { const s = UI.state.mc; return !!(s && ['flash', 'learn', 'match', 'test', 'rintro', 'rquiz', 'rlearn'].includes(s.ph)); },
  secOf(s) { const now = Date.now(), v = Math.round((now - (s.t0 || now)) / 1000); s.t0 = now; return clamp(v, 0, 3600); },
  log(s, extra) { const sec = this.secOf(s); if (sec >= 5) Store.saveSession({kind: 'chars', set: s.set.key, n: s.set.nos.length, sec, ts: Date.now(), d: today(), ...extra}); },
  /* Hán Việt + pinyin + nghĩa của từng chữ trong từ (giúp tách mặt chữ) */
  parts(w) {
    const ch = [...w.x]; if (ch.length < 2) return [];
    const hv = String(w.hv || '').trim().split(/\s+/), py = ZhPy.of(w.x);
    const one = new Map(); for (let lv = 1; lv <= 5; lv++) for (const o of Words.list(lv)) if ([...o.x].length === 1 && !one.has(o.x)) one.set(o.x, o);
    return ch.map((c, i) => ({c, py: py[i] || '', hv: hv.length === ch.length ? hv[i] : (one.get(c)?.hv || ''), v: one.get(c)?.v || ''}));
  },
  /* ----- Học: câu hỏi theo mức ----- */
  item(w, stage) {
    const pool = this.pool(w);
    if (stage <= 0) return {...wordItem(w, 'mean', pool), stage: 0, quiet: 1, tag: 'Nhìn chữ → nghĩa'};
    if (stage === 1) { const it = wordItem(w, 'py', pool); return {...it, stage: 1, quiet: 1, tag: it.t === 'py' ? 'Nhìn chữ → cách đọc' : 'Nhìn chữ → nghĩa'}; }
    const hear = Voice.can() && Math.random() < .5;
    return {...wordItem(w, hear ? 'hear' : 'recall', pool), stage: 2, quiet: hear ? 0 : 1, tag: hear ? 'Nghe → nhận ra chữ' : 'Nghĩa → nhận ra chữ'};
  },
  tf(w) {
    const truth = Math.random() < .5, o = truth ? w : (distract(w, this.pool(w), 3, 'mean')[0] || w), ok = o === w;
    return {t: 'tf', w: w.no, zh: w.x, say: w.x, quiet: 1, tag: 'Đúng hay sai',
      q: `<div class="big zh">${esc(w.x)}</div><div class="mean">= ${esc(o.v)}</div><p class="mute">Nghĩa này đúng hay sai?</p>`, opts: ['Đúng', 'Sai'], ans: ok ? 0 : 1};
  },
  /* ----- bắt đầu các chế độ ----- */
  open(key, ph, opt = {}) {
    const set = opt.set || this.set(key); if (!set || !set.nos.length) { toast('Bộ thẻ trống.'); return; }
    const s = {ph, set, custom: opt.set ? set : UI.state.mc?.custom, t0: Date.now()};
    const nos = set.nos.filter(no => Words.get(no));
    if (ph === 'flash') Object.assign(s, {order: opt.only || shuffle(nos), i: 0, flip: false, front: UI.state.mc?.front || 'zh', know: [], not: []});
    if (ph === 'learn') {
      /* học theo bộ thủ: bộ chưa thuộc thì dạy + hỏi trước, rồi mới học từ */
      const nr = opt.noRad ? {keys: []} : this.newRads(nos);
      if (nr.keys.length) Object.assign(s, {rnew: nr.keys, rsample: nr.sample});
      const fresh = opt.reset || nos.every(no => this.m(no) >= 3);
      const stage = {}; for (const no of nos) stage[no] = fresh ? 0 : Math.min(2, this.m(no));
      const q = shuffle(nos).sort((a, b) => stage[a] - stage[b]);
      Object.assign(s, {stage, active: q.slice(0, this.WIN), rest: q.slice(this.WIN), mastered: 0, n: nos.length, asked: 0, okFirst: 0, last: null, fresh});
      this.nextLearn(s);
      if (s.rnew) s.ph = 'rintro';
    }
    if (ph === 'match') {
      if (nos.length < 3) { toast('Cần ít nhất 3 từ để ghép thẻ.'); return; }
      Object.assign(s, {kind: opt.kind || UI.state.mc?.kind || 'vi'});
      this.dealMatch(s);
    }
    if (ph === 'test') {
      const ws = shuffle(nos).slice(0, 20).map(no => Words.get(no)), per = ws.length <= 10 ? 2 : 1;
      const types = ['mean', 'py', 'recall', ...(Voice.can() ? ['hear'] : []), 'tf'], items = [];
      ws.forEach((w, i) => { for (let k = 0; k < per; k++) { const t = types[(i * per + k + (k ? 2 : 0)) % types.length]; items.push(t === 'tf' ? this.tf(w) : {...wordItem(w, t, this.pool(w)), quiet: t === 'hear' ? 0 : 1, tag: {mean: 'Nhìn chữ → nghĩa', py: 'Nhìn chữ → cách đọc', recall: 'Nghĩa → chữ', hear: 'Nghe → chữ'}[t]}); } });
      Object.assign(s, {q: Q.make(shuffle(items).map(it => ({...it, extra: Rad.wordHtml(Words.get(it.w)?.x)})), 'test')});
    }
    UI.state.mc = s; UI.render(true); window.scrollTo(0, 0);
  },
  nextLearn(s) {
    if (!s.active.length) { s.q = null; return; }
    let i = s.active.findIndex(no => no !== s.last); if (i < 0) i = 0;
    const no = s.active[i], w = Words.get(no);
    s.cur = no; s.q = Q.make([{...this.item(w, s.stage[no]), extra: Rad.wordHtml(w.x)}], 'test'); s.q.label = `Câu ${s.asked + 1}`;
  },
  /* câu hỏi bộ thủ: trước khi học từ (rquiz) hoặc học riêng bộ thủ (rlearn); sai thì hỏi lại đến khi đúng */
  radQuiz(s, keys, sample) { s.q = Q.make(shuffle(Rad.items(keys, sample)), 'master'); },
  answered(q) {
    const s = UI.state.mc; if (!s) return;
    if (s.ph === 'rquiz' || s.ph === 'rlearn') {
      Q.next(q);
      if (!q.done) { UI.render(true); return; }
      const res = {};
      for (const it of q.items) if (it.rk) res[it.rk] = (res[it.rk] ?? true) && q.first[it.id] !== false;
      for (const [k, ok] of Object.entries(res)) this.rBump(k, ok);
      s.rres = res;
      if (s.ph === 'rquiz') { s.ph = 'learn'; s.radOk = 1; this.nextLearn(s); }
      else { s.ph = 'rdone'; this.log(s, {mode: 'rad', pct: Math.round(Object.values(res).filter(Boolean).length / Math.max(1, Object.keys(res).length) * 100)}); }
      UI.render(true); return;
    }
    if (s.ph === 'learn') {
      const no = s.cur, ok = q.first[0] === true, it = q.items[0];
      s.asked++; if (ok) s.okFirst++;
      const st = ok ? Math.min(3, (s.stage[no] || 0) + 1) : Math.max(0, (s.stage[no] || 0) - 1);
      s.stage[no] = st;
      /* mức lưu lại: tăng khi đúng, giảm khi sai (trung thực về độ nhớ) */
      this.bump(no, ok, ok ? Math.max(this.m(no), st) : Math.min(this.m(no), st));
      s.active = s.active.filter(x => x !== no);
      if (st >= 3) { s.mastered++; if (s.rest.length) s.active.push(s.rest.shift()); }
      else s.active.push(no);
      s.last = no; void it;
      if (!s.active.length) { s.ph = 'ldone'; s.q = null; this.log(s, {mode: 'learn', pct: s.asked ? Math.round(s.okFirst / s.asked * 100) : 0}); }
      else this.nextLearn(s);
      UI.render(true); return;
    }
    if (s.ph === 'test') {
      Q.next(q);
      if (!q.done) { UI.render(true); return; }
      const pct = Q.pct(q), pass = pct >= this.PASS, bad = new Set(Q.missedWords(q));
      for (const no of new Set(q.items.map(x => x.w))) this.bump(no, !bad.has(no), bad.has(no) ? Math.min(this.m(no), 1) : null);
      Object.assign(s, {ph: 'tdone', pct, pass, wrong: [...bad]});
      this.log(s, {mode: 'test', pct, pass});
      UI.render(true);
    }
  },
  dealMatch(s) {
    const nos = s.set.nos.filter(no => Words.get(no));
    const weak = nos.slice().sort((a, b) => this.m(a) - this.m(b) || Math.random() - .5);
    const pick6 = shuffle(weak.slice(0, Math.max(6, Math.ceil(weak.length / 2)))).slice(0, 6);
    const short = v => { const t = String(v).split(/[;；]/)[0].trim(); return t.length > 34 ? t.slice(0, 32) + '…' : t; };
    const tiles = [];
    for (const no of pick6) { const w = Words.get(no); tiles.push({no, side: 'z', txt: w.x}, {no, side: 'v', txt: s.kind === 'py' ? w.p : short(w.v)}); }
    Object.assign(s, {tiles: shuffle(tiles), gone: [], sel: -1, bad: [], start: 0, pen: 0, end: 0, miss: 0});
  },
  bestKey(s) { return s.set.key + ':' + s.kind; },
};
const mcS = () => (UI.state.mc ||= {ph: 'home'});
const mcBar = st => {
  const p = x => st.n ? (x / st.n * 100).toFixed(1) : 0;
  return `<div class="mcbar" role="img" aria-label="Thành thạo ${st.m3}/${st.n}, đang học ${st.mid}, chưa học ${st.z}"><span class="b3" style="width:${p(st.m3)}%"></span><span class="b1" style="width:${p(st.mid)}%"></span></div>`;
};
const mcLegend = st => `<span class="mute mclg"><i class="b3"></i>Thành thạo ${st.m3} <i class="b1"></i>Đang học ${st.mid} <i class="b0"></i>Chưa học ${st.z}</span>`;

UI.views['mat-chu'] = {
  key() { const s = mcS(); return s.ph + '|' + (s.set?.key || '') + '|' + (UI.state.mcTab || ''); },
  html() {
    const s = mcS();
    const need = MC.levels().filter(lv => !Words.has(lv));
    if (need.length) { Words.need(need).then(() => UI.render(), () => {}); return `<h1>Học mặt chữ</h1>${loadingBlock()}<p class="skel">Đang tải từ vựng…</p>`; }
    if (!MC.st && Store.canWrite) MC.load().then(st => { if (st) UI.render(); });
    if (!Rad.d && !Rad.wait && !Rad.err) Rad.load().then(() => UI.render(), () => UI.render());
    const back = `<button class="btn ghost sm" data-act="mcHome">‹ Bộ thẻ</button>`;
    const body = s.ph === 'home' || !s.set ? this.home() : this[s.ph] ? this[s.ph](s) : this.home();
    return `<div class="mc nopy">${s.ph !== 'home' && s.set ? `<div class="row">${back}<span class="sp"></span><span class="chip">${esc(s.set.label)}</span></div>` : ''}${body}</div>`;
  },
  tabs() {
    const t = UI.state.mcTab || 'bai';
    return `<div class="row mctabs" role="tablist"><button class="chip ${t === 'bai' ? 'on' : ''}" role="tab" aria-selected="${t === 'bai'}" data-act="mcTab" data-t="bai">Theo bài</button><button class="chip ${t === 'rad' ? 'on' : ''}" role="tab" aria-selected="${t === 'rad'}" data-act="mcTab" data-t="rad">Theo bộ thủ</button></div>`;
  },
  /* tab "Theo bộ thủ": các bộ thủ trong từ đã học, mức thuộc, học riêng bộ thủ */
  radHome() {
    if (!Rad.d) return `<h1>Học mặt chữ</h1>${this.tabs()}${Rad.err ? `<div class="note">Chưa tải được dữ liệu bộ thủ. <button class="btn sm" data-act="mcRadRetry">Thử lại</button></div>` : '<p class="skel">Đang tải dữ liệu bộ thủ…</p>'}`;
    const sets = MC.radSets(), keys = sets.map(x => x.rad), known = keys.filter(k => MC.rm(k) >= 2).length, todo = keys.filter(k => MC.rm(k) < 2).length;
    const lab = ['Chưa thuộc', 'Đang học', 'Đã thuộc'];
    const card = x => { const i = Rad.info(x.rad), m = MC.rm(x.rad), t = MC.stats(x); return `<div class="card mcset radset"><div class="row"><b class="zh rbig">${esc(i.g)}</b><div style="flex:1"><b>bộ ${esc(i.name)}</b>${i.base ? ` <span class="mute">(= ${esc(i.base)})</span>` : ''}<br><span class="mute">${esc(i.vi)}</span></div><span class="chip m${m ? m + 1 : 0}">${lab[m]}</span></div>
        <div class="zh mcpeek">${x.chars.slice(0, 12).map(esc).join('　')}${x.chars.length > 12 ? ' …' : ''}</div><div class="mute">${x.chars.length} chữ · ${x.nos.length} từ</div>${mcBar(t)}
        <div class="row mcmodes"><button class="btn ghost sm" data-act="mcGo" data-ph="list" data-k="${x.key}">Xem cấu tạo</button><button class="btn sm" data-act="mcGo" data-ph="learn" data-k="${x.key}">Học các từ</button><button class="btn ghost sm" data-act="mcGo" data-ph="test" data-k="${x.key}">Kiểm tra</button></div></div>`; };
    return `<h1>Học mặt chữ</h1>${this.tabs()}
<div class="card"><p><b>Học theo bộ thủ.</b> Hơn một nửa số chữ HSK1–5 (54%) là chữ hình thanh: <b>một phần gợi nghĩa</b> (bộ thủ, ví dụ 氵 = nước) và <b>một phần gợi âm</b> (ví dụ 妈 = 女 phụ nữ + 马 mǎ → mā). Thuộc bộ thủ thì nhìn chữ lạ cũng đoán được nghĩa đại khái, và nhớ mặt chữ theo từng phần thay vì nhớ cả khối nét.</p>
<p class="mute">Khi bạn bấm <b>Học</b> một bộ thẻ, bộ thủ nào chưa thuộc sẽ được dạy và hỏi trước (sai thì hỏi lại đến khi đúng), rồi mới học từ. 50 bộ hay gặp nhất có mặt trong khoảng 2/3 số chữ HSK1–5.</p>
${keys.length ? `<p>Bộ thủ đã gặp trong từ đã học: <b>${keys.length}</b> · đã thuộc: <b>${known}</b></p>${mcBar({n: keys.length, m3: known, mid: keys.filter(k => MC.rm(k) === 1).length})}
<div class="row" style="margin-top:10px"><span class="mute" style="flex:1">${todo ? `Còn ${todo} bộ chưa thuộc.` : 'Đã thuộc hết bộ thủ đã gặp — ôn lại để nhớ lâu.'}</span><button class="btn" data-act="mcRadLearn">${todo ? 'Học bộ thủ' : 'Ôn bộ thủ'}</button></div>` : '<p class="mute">Chưa có từ nào để nhóm theo bộ thủ.</p>'}</div>
${sets.map(card).join('')}`;
  },
  home() {
    if (UI.state.mcTab === 'rad') return this.radHome();
    const sets = MC.sets(), learned = sets.find(x => x.key === 'all') || sets.find(x => !x.pre && !x.weak);
    const all = sets.filter(x => !x.pre && !x.weak && x.key !== 'all').flatMap(x => x.nos), st = MC.stats({nos: all});
    const sug = sets.filter(x => !x.pre && !x.weak && x.key !== 'all').find(x => MC.stats(x).m3 < x.nos.length) || sets.find(x => x.weak) || sets.find(x => x.pre);
    const card = x => {
      const t = MC.stats(x), best = MC.st?.best?.[x.key + ':vi'];
      return `<div class="card mcset${x.weak ? ' weak' : ''}"><div class="row"><b style="flex:1">${esc(x.label)}</b><span class="mute">${x.nos.length} từ${best ? ` · ghép nhanh nhất ${best.toFixed(1)}s` : ''}</span></div>
        <div class="zh mcpeek">${x.nos.slice(0, 10).map(no => esc(Words.get(no)?.x || '')).join('　')}${x.nos.length > 10 ? ' …' : ''}</div>
        ${x.pre ? '<p class="mute" style="margin:4px 0">Làm quen mặt chữ trước khi học bài — chưa tính vào lịch ôn.</p>' : mcBar(t) + mcLegend(t)}
        <div class="row mcmodes"><button class="btn ghost sm" data-act="mcGo" data-ph="flash" data-k="${x.key}">Thẻ ghi nhớ</button><button class="btn sm" data-act="mcGo" data-ph="learn" data-k="${x.key}">Học</button><button class="btn ghost sm" data-act="mcGo" data-ph="match" data-k="${x.key}" ${x.nos.length < 3 ? 'disabled' : ''}>Ghép thẻ</button><button class="btn ghost sm" data-act="mcGo" data-ph="test" data-k="${x.key}">Kiểm tra</button><button class="btn ghost sm" data-act="mcGo" data-ph="list" data-k="${x.key}">Danh sách</button></div></div>`;
    };
    return `<h1>Học mặt chữ</h1>${this.tabs()}
<div class="card"><p>Ở mục này chữ Hán <b>không kèm pinyin</b>: bạn tập nhìn mặt chữ mà nhận ra âm và nghĩa. Ở các mục khác pinyin vẫn hiện đầy đủ.</p>
<ol class="mcsteps"><li><b>Thẻ ghi nhớ</b>: nhìn chữ, nhớ âm + nghĩa, lật thẻ để kiểm tra, tự chấm "Đã nhớ / Chưa nhớ".</li>
<li><b>Học</b>: hỏi từ dễ đến khó, gồm nhìn chữ ra nghĩa, nhìn chữ ra cách đọc, nghe hoặc nghĩa ra chữ. Sai thì lùi 1 mức và hỏi lại; đúng đủ 3 mức là <b>thành thạo</b>.</li>
<li><b>Ghép thẻ</b>: ghép nhanh chữ với nghĩa, tính giờ.</li>
<li><b>Kiểm tra</b>: trộn các dạng, mỗi câu 1 lần, cần ≥ ${MC.PASS}%. Từ sai tự lùi mức và vào bộ "Từ hay nhầm".</li></ol>
<p class="mute">Mỗi chữ đều có phần <b>Cấu tạo chữ</b> (bộ thủ gợi nghĩa + phần gợi âm). Bộ thủ chưa thuộc được dạy trước khi học từ. Xem tất cả ở tab <b>Theo bộ thủ</b>.</p>
${all.length ? `<p>Thành thạo mặt chữ: <b>${st.m3}/${st.n}</b> từ đã học.</p>${mcBar(st)}` : '<p class="mute">Bạn chưa học từ nào. Có thể xem trước mặt chữ của bài đầu tiên bên dưới.</p>'}
${sug ? `<div class="row" style="margin-top:10px"><span class="mute" style="flex:1">Gợi ý bây giờ: <b>${esc(sug.label)}</b></span><button class="btn" data-act="mcGo" data-ph="${sug.pre ? 'flash' : 'learn'}" data-k="${sug.key}">${sug.pre ? 'Xem trước' : 'Học ngay'}</button></div>` : ''}
<p class="mute" style="margin-top:8px">Mẹo: mỗi buổi học bài mới, hãy làm <b>Học</b> cho nhóm vừa học. Trước buổi ôn thẻ, làm <b>Kiểm tra</b> bộ "Tất cả" hoặc "Từ hay nhầm". Thời gian ở đây được tính vào số phút học trong ngày.</p></div>
${learned || sets.length ? sets.map(card).join('') : ''}`;
  },
  list(s) {
    const ws = MC.words(s.set), t = MC.stats(s.set), lab = ['Chưa học', 'Nhận nghĩa', 'Đọc được', 'Thành thạo'], ri = s.set.rad && Rad.info(s.set.rad);
    return `<h2>${esc(s.set.label)}</h2>${ri ? `<div class="card radset"><div class="row"><b class="zh rbig">${esc(ri.g)}</b><div style="flex:1"><b>bộ ${esc(ri.name)}</b>${ri.base ? ` (= ${esc(ri.base)})` : ''}: ${esc(ri.vi)}</div></div><p class="mute">Các chữ bên dưới đều có bộ này. Bấm "Cấu tạo" ở từng từ để xem phần gợi nghĩa và phần gợi âm.</p></div>` : ''}${mcBar(t)}${mcLegend(t)}
      <div class="row mcmodes" style="margin:10px 0"><button class="btn ghost sm" data-act="mcGo" data-ph="flash" data-k="${s.set.key}">Thẻ ghi nhớ</button><button class="btn sm" data-act="mcGo" data-ph="learn" data-k="${s.set.key}">Học</button><button class="btn ghost sm" data-act="mcGo" data-ph="match" data-k="${s.set.key}" ${ws.length < 3 ? 'disabled' : ''}>Ghép thẻ</button><button class="btn ghost sm" data-act="mcGo" data-ph="test" data-k="${s.set.key}">Kiểm tra</button></div>
      <div class="mclist">${ws.map(w => { const r = MC.rec(w.no), rh = Rad.wordHtml(w.x); return `<div class="mcrow"><span class="zh mcz">${esc(w.x)}</span><span><b>${esc(w.p)}</b> <span class="mute">${esc(w.hv)}</span><br>${esc(w.v)}${rh ? `<details class="rdet"><summary>Cấu tạo: <span class="zh">${esc(Rad.mini(w.x) || w.x)}</span></summary>${rh}</details>` : ''}</span><span class="chip m${r[0]}">${lab[r[0]]}${r[2] ? ` · sai ${r[2]}` : ''}</span>${playBtn(w.x, 'zh', '')}</div>`; }).join('')}</div>`;
  },
  flash(s) {
    const n = s.order.length;
    if (s.i >= n) {
      return `<div class="card"><h2>Xong ${n} thẻ</h2><p>Đã nhớ: <b class="ok">${s.know.length}</b> · Chưa nhớ: <b class="bad">${s.not.length}</b></p>
        ${s.not.length ? `<div class="mcpeek zh">${s.not.map(no => esc(Words.get(no)?.x || '')).join('　')}</div>` : ''}
        <p class="mute">Tự chấm chỉ để biết mình đang ở đâu. Muốn chắc là nhớ thật thì chuyển sang <b>Học</b> rồi <b>Kiểm tra</b>.</p>
        <div class="row end">${s.not.length ? `<button class="btn ghost" data-act="mcFlashAgain">Lật lại ${s.not.length} thẻ chưa nhớ</button>` : ''}<button class="btn" data-act="mcGo" data-ph="learn" data-k="${s.set.key}">Sang Học ›</button></div></div>`;
    }
    const w = Words.get(s.order[s.i]), zhFront = s.front === 'zh', parts = MC.parts(w), tip = MC.st?.tip?.['w' + w.no];
    const front = zhFront ? `<div class="mc-front zh">${esc(w.x)}</div><p class="mute">Nhớ cách đọc và nghĩa, rồi chạm để lật</p>`
      : `<div class="mean mc-mean">${esc(w.v)}</div><p class="mute">${esc(w.pos || '')} · nhớ ra mặt chữ, rồi chạm để lật</p>`;
    const backSide = `<div class="mc-front zh">${esc(w.x)}</div><div class="pyl mc-py">${esc(w.p)}</div><div>Hán Việt: <b>${esc(w.hv)}</b>${w.pos ? ` · <span class="mute">${esc(w.pos)}</span>` : ''}</div><div class="mean">${esc(w.v)}</div>
      ${parts.length ? `<div class="mcparts">${parts.map(p => `<span><b class="zh">${esc(p.c)}</b> ${esc(p.py)}${p.hv ? ` · ${esc(p.hv)}` : ''}${p.v ? `<br><span class="mute">${esc(p.v.split(/[;；,，]/)[0])}</span>` : ''}</span>`).join('')}</div>` : ''}
      ${Rad.wordHtml(w.x)}
      ${tip ? `<div class="mctip">${tip.map(t => `<p><b class="zh">${esc(t.c)}</b> = ${esc(t.parts)}${t.tip ? ` — ${esc(t.tip)}` : ''}</p>`).join('')}<p class="mute">Mẹo do AI soạn để dễ nhớ.</p></div>` : ''}`;
    return `<div class="row mctop"><span class="chip">Thẻ ${s.i + 1}/${n}</span><span class="chip ok">Đã nhớ ${s.know.length}</span><span class="chip bad">Chưa nhớ ${s.not.length}</span><span class="sp"></span><button class="btn ghost sm" data-act="mcFront">Mặt trước: ${zhFront ? 'Mặt chữ' : 'Nghĩa'}</button></div>
      <div class="mc-card ${s.flip ? 'flip' : ''}" data-act="mcFlip" role="button" tabindex="0" aria-label="Lật thẻ">${s.flip ? backSide : front}</div>
      <div class="row mcgrade"><button class="btn ghost" data-act="mcGrade" data-v="0" ${s.flip ? '' : 'disabled'}>✗ Chưa nhớ</button><span class="sp"></span>${playBtn(w.x, 'zh', 'Nghe')}${s.flip && !tip && AI.ok() ? `<button class="btn ghost sm" data-act="mcTip" ${s.tipBusy ? 'disabled' : ''}>${s.tipBusy ? 'Đang soạn…' : 'Mẹo nhớ mặt chữ'}</button>` : ''}<span class="sp"></span><button class="btn" data-act="mcGrade" data-v="1" ${s.flip ? '' : 'disabled'}>✓ Đã nhớ</button></div>
      <p class="mute mckeys">Phím tắt: Space lật thẻ · ← chưa nhớ · → đã nhớ</p>`;
  },
  learn(s) {
    const t = {n: s.n, m3: Object.values(s.stage).filter(x => x >= 3).length, mid: Object.values(s.stage).filter(x => x > 0 && x < 3).length}; t.z = t.n - t.m3 - t.mid;
    const it = s.q && Q.cur(s.q);
    return `<div class="row mctop"><h2 style="margin:0;flex:1">Học</h2><span class="chip">${it ? esc(it.tag || '') : ''}</span></div>${mcBar(t)}${mcLegend(t)}
      ${s.fresh && s.asked === 0 ? '<p class="mute">Học lại từ đầu: tất cả từ trong bộ bắt đầu ở mức "Chưa học".</p>' : ''}
      ${s.q ? qHtml(s.q) : ''}`;
  },
  rintro(s) {
    const lab = k => { const i = Rad.info(k); return `bộ ${esc(i.name)}${i.base ? ` <span class="mute">(= ${esc(i.base)})</span>` : ''}`; };
    return `<div class="card"><h2>Trước khi học: ${s.rnew.length} bộ thủ mới</h2><p>Các chữ trong bộ thẻ này dùng những bộ thủ bạn chưa thuộc. Học bộ trước, rồi nhìn chữ sẽ thấy ngay phần gợi nghĩa.</p></div>
${s.rnew.map(k => { const i = Rad.info(k), cs = (s.rsample?.[k] || []).slice(0, 4); return `<div class="card radset"><div class="row"><b class="zh rbig">${esc(i.g)}</b><div style="flex:1"><b>${lab(k)}</b><br>${esc(i.vi)}</div></div>
  ${cs.length ? `<p class="mute">Gặp trong:</p>${cs.map(ch => Rad.html(ch)).join('')}` : ''}</div>`; }).join('')}
<div class="row end"><button class="btn" data-act="mcRquiz">Làm câu hỏi bộ thủ ›</button></div>`;
  },
  rquiz(s) { return `<h2>Bộ thủ mới</h2><p class="mute">Đúng hết mới sang học từ · sai thì hỏi lại đến khi đúng</p>${qHtml(s.q, `<div class="mute mctag">${esc(Q.cur(s.q)?.tag || '')}</div>`)}`; },
  rlearn(s) { return `<h2>Học bộ thủ</h2><p class="mute">${s.rkeys.length} bộ · mỗi bộ: nghĩa của bộ + nhận ra bộ trong chữ · sai thì hỏi lại</p>${qHtml(s.q, `<div class="mute mctag">${esc(Q.cur(s.q)?.tag || '')}</div>`)}`; },
  rdone(s) {
    const r = s.rres || {}, ks = Object.keys(r), ok = ks.filter(k => r[k]).length, lab = ['Chưa thuộc', 'Đang học', 'Đã thuộc'];
    return `<div class="card"><h2>Xong ${ks.length} bộ thủ</h2><p>Đúng ngay lần đầu: <b>${ok}/${ks.length}</b> bộ.</p>
      <div class="mclist">${ks.map(k => { const i = Rad.info(k), m = MC.rm(k); return `<div class="mcrow"><span class="zh mcz">${esc(i.g)}</span><span><b>bộ ${esc(i.name)}</b><br>${esc(i.vi)}</span><span class="chip ${r[k] ? 'ok' : 'bad'}">${r[k] ? '✓' : '✗ sai lần đầu'}</span><span class="chip m${m ? m + 1 : 0}">${lab[m]}</span></div>`; }).join('')}</div>
      <p class="mute">Một bộ cần đúng ngay lần đầu ở 2 lần học khác nhau mới tính là đã thuộc.</p>
      <div class="row end"><button class="btn ghost" data-act="mcHome">Về danh sách</button><button class="btn" data-act="mcRadLearn">Học tiếp bộ thủ</button></div></div>`;
  },
  ldone(s) {
    return `<div class="card"><h2>✓ Thành thạo mặt chữ ${s.n}/${s.n} từ</h2><p>Đúng ngay lần đầu: <b>${s.asked ? Math.round(s.okFirst / s.asked * 100) : 0}%</b> (${s.okFirst}/${s.asked} câu).</p>
      <p class="mute">Bước tiếp theo nên làm: <b>Kiểm tra</b> để chắc chắn (mỗi câu 1 lần, cần ≥ ${MC.PASS}%), hoặc <b>Ghép thẻ</b> để luyện phản xạ nhìn chữ.</p>
      <div class="row end"><button class="btn ghost" data-act="mcGo" data-ph="match" data-k="${s.set.key}" ${s.set.nos.length < 3 ? 'disabled' : ''}>Ghép thẻ</button><button class="btn" data-act="mcGo" data-ph="test" data-k="${s.set.key}">Kiểm tra ›</button></div></div>`;
  },
  match(s) {
    const left = s.tiles.length / 2 - s.gone.length / 2, time = s.start ? ((s.end || Date.now()) - s.start) / 1000 + s.pen : 0, best = MC.st?.best?.[MC.bestKey(s)];
    return `<div class="row mctop"><h2 style="margin:0;flex:1">Ghép thẻ</h2><span class="chip" id="mcTime">${time.toFixed(1)}s</span><span class="chip">Còn ${left} cặp</span>${best ? `<span class="chip">Kỷ lục ${best.toFixed(1)}s</span>` : ''}<button class="btn ghost sm" data-act="mcKind">Ghép với: ${s.kind === 'py' ? 'pinyin' : 'nghĩa'}</button></div>
      <p class="mute">Chạm 1 chữ Hán rồi chạm ${s.kind === 'py' ? 'cách đọc' : 'nghĩa'} của nó. Ghép sai bị cộng 1 giây.</p>
      <div class="mcgrid">${s.tiles.map((t, i) => `<button class="mctile ${t.side === 'z' ? 'zh' : ''} ${s.sel === i ? 'sel' : ''} ${s.bad.includes(i) ? 'bad' : ''} ${s.gone.includes(i) ? 'gone' : ''}" data-act="mcTile" data-i="${i}" ${s.gone.includes(i) ? 'disabled aria-hidden="true"' : ''}>${esc(t.txt)}</button>`).join('')}</div>`;
  },
  mdone(s) {
    return `<div class="card"><h2>Ghép xong: ${s.total.toFixed(1)} giây</h2><p>${s.record ? '<b class="ok">Kỷ lục mới!</b> ' : ''}Ghép sai: <b>${s.miss}</b> lần${s.miss ? ' (đã cộng ' + s.miss + 's)' : ''}.</p>
      ${s.missed?.length ? `<p class="mute">Hay nhầm: <span class="zh">${s.missed.map(no => esc(Words.get(no)?.x || '')).join('　')}</span></p>` : ''}
      <div class="row end"><button class="btn ghost" data-act="mcGo" data-ph="match" data-k="${s.set.key}">Chơi lại</button><button class="btn" data-act="mcGo" data-ph="test" data-k="${s.set.key}">Kiểm tra ›</button></div></div>`;
  },
  test(s) { return `<h2>Kiểm tra mặt chữ</h2><p class="mute">Mỗi câu 1 lần · cần ≥ ${MC.PASS}% · chữ Hán không kèm pinyin</p>${qHtml(s.q, `<div class="mute mctag">${esc(Q.cur(s.q)?.tag || '')}</div>`)}`; },
  tdone(s) {
    const ws = s.wrong.map(no => Words.get(no)).filter(Boolean);
    return `<div class="card"><span class="verdict ${s.pass ? 'pass' : 'fail'}">${s.pass ? 'ĐẠT' : 'CHƯA ĐẠT'}</span><p>Kết quả: <b>${s.pct}%</b> (cần ${MC.PASS}%).</p>
      ${ws.length ? `<p>Từ sai (${ws.length}). Các từ này đã lùi mức và vào bộ "Từ hay nhầm":</p><div class="mclist">${ws.map(w => `<div class="mcrow"><span class="zh mcz">${esc(w.x)}</span><span><b>${esc(w.p)}</b> <span class="mute">${esc(w.hv)}</span><br>${esc(w.v)}</span>${playBtn(w.x, 'zh', '')}</div>`).join('')}</div>` : '<p class="ok">Không sai câu nào.</p>'}
      <div class="dir"><h4>Phương hướng</h4><p>${s.pass ? 'Bạn nhận mặt chữ tốt ở bộ này. Vài ngày sau làm Kiểm tra lại (hoặc bộ "Tất cả") để chắc là nhớ lâu.' : `Chưa đạt: hãy <b>Học</b> lại riêng ${ws.length} từ sai (bắt đầu từ mức thấp nhất), rồi làm Kiểm tra lại. Mỗi lần đề được trộn khác.`}</p></div>
      <div class="row end">${ws.length ? `<button class="btn ${s.pass ? 'ghost' : ''}" data-act="mcRelearn">Học lại ${ws.length} từ sai</button>` : ''}<button class="btn ${s.pass ? '' : 'ghost'}" data-act="mcGo" data-ph="test" data-k="${s.set.key}">Kiểm tra lại (đề mới)</button></div>${minsLine()}</div>`;
  },
  after() {
    const s = mcS();
    if (['learn', 'test', 'rquiz', 'rlearn'].includes(s.ph) && s.q) qAfter(s.q);
    if (s.ph === 'flash' && s.flip && !s.said) { s.said = 1; const w = Words.get(s.order[s.i]); w && Voice.say(w.x, 'zh'); }
    clearInterval(MC.tick);
    if (s.ph === 'match' && s.start && !s.end) MC.tick = setInterval(() => { const el = $('#mcTime'); if (!el || UI.state.mc !== s) { clearInterval(MC.tick); return; } el.textContent = ((Date.now() - s.start) / 1000 + s.pen).toFixed(1) + 's'; }, 100);
  },
  leave() {
    clearInterval(MC.tick); Voice.stop();
    const s = UI.state.mc;
    if (MC.busy()) MC.log(s, {mode: s.ph, part: 1});
    MC.save();
    if (s && !['home', 'list'].includes(s.ph)) UI.state.mc = {ph: 'home', custom: s.custom};
  },
};

ACT.mcHome = () => { MC.save(); UI.state.mc = {ph: 'home', custom: UI.state.mc?.custom}; UI.render(true); };
ACT.mcGo = b => {
  const ph = b.dataset.ph, key = b.dataset.k;
  if (ph === 'list') { const set = MC.set(key); if (set) { UI.state.mc = {ph: 'list', set, custom: UI.state.mc?.custom}; UI.render(true); } return; }
  MC.open(key, ph);
};
/* mở từ chỗ khác (vd: kết quả bài học): bộ thẻ gồm đúng các từ vừa học */
ACT.mcOpen = b => {
  const nos = String(b.dataset.nos || '').split(',').map(Number).filter(Boolean);
  if (!nos.length) return;
  const set = {key: 'c_' + nos.join('_'), label: b.dataset.label || 'Từ vừa học', nos};
  MC.open(set.key, b.dataset.ph || 'learn', {set});
  if (UI.route !== 'mat-chu') location.hash = '#mat-chu';
};
ACT.mcTab = b => { UI.state.mcTab = b.dataset.t === 'rad' ? 'rad' : 'bai'; UI.state.mc = {ph: 'home', custom: UI.state.mc?.custom}; UI.render(true); };
ACT.mcRadRetry = () => { Rad.err = null; Rad.load().then(() => UI.render(), () => UI.render()); UI.render(true); };
ACT.mcRquiz = () => { const s = mcS(); if (s.ph !== 'rintro') return; MC.radQuiz(s, s.rnew, s.rsample); s.ph = 'rquiz'; UI.render(true); window.scrollTo(0, 0); };
/* học riêng bộ thủ: các bộ chưa thuộc trong từ đã học (tối đa 6), đã thuộc hết thì ôn ngẫu nhiên */
ACT.mcRadLearn = () => {
  if (!Rad.d) return;
  const sets = MC.radSets(); if (!sets.length) { toast('Chưa có bộ thủ nào để học.'); return; }
  let pick = sets.filter(x => MC.rm(x.rad) < 2).slice(0, 6);
  if (!pick.length) pick = shuffle(sets).slice(0, 6);
  const s = {ph: 'rlearn', set: {key: 'radq', label: 'Học bộ thủ', nos: []}, custom: UI.state.mc?.custom, t0: Date.now(), rkeys: pick.map(x => x.rad)};
  MC.radQuiz(s, s.rkeys, Object.fromEntries(pick.map(x => [x.rad, shuffle(x.chars)])));
  UI.state.mc = s; UI.render(true); window.scrollTo(0, 0);
};
ACT.mcFlip = () => { const s = mcS(); if (s.ph !== 'flash' || s.i >= s.order.length) return; s.flip = !s.flip; s.said = 0; UI.render(true); };
ACT.mcFront = () => { const s = mcS(); s.front = s.front === 'zh' ? 'vi' : 'zh'; s.flip = false; UI.render(true); };
ACT.mcGrade = b => {
  const s = mcS(); if (s.ph !== 'flash' || !s.flip) return;
  const no = s.order[s.i], ok = b.dataset.v === '1';
  (ok ? s.know : s.not).push(no);
  if (!ok) MC.bump(no, false, null);
  s.i++; s.flip = false; s.said = 0;
  if (s.i >= s.order.length) MC.log(s, {mode: 'flash', pct: Math.round(s.know.length / s.order.length * 100)});
  UI.render(true);
};
ACT.mcFlashAgain = () => { const s = mcS(); MC.open(s.set.key, 'flash', {set: s.set, only: shuffle(s.not)}); };
ACT.mcRelearn = () => { const s = mcS(); const set = {key: 'c_' + s.wrong.join('_'), label: 'Từ sai trong bài kiểm tra', nos: s.wrong}; MC.open(set.key, 'learn', {set, reset: true}); };
ACT.mcKind = () => { const s = mcS(); if (s.ph !== 'match') return; s.kind = s.kind === 'py' ? 'vi' : 'py'; UI.state.mc.kind = s.kind; MC.dealMatch(s); UI.render(true); };
ACT.mcTile = b => {
  const s = mcS(); if (s.ph !== 'match' || s.end) return;
  const i = Number(b.dataset.i), t = s.tiles[i]; if (!t || s.gone.includes(i)) return;
  if (!s.start) s.start = Date.now();
  s.bad = [];
  if (s.sel < 0 || s.sel === i || s.tiles[s.sel].side === t.side) { s.sel = s.sel === i ? -1 : i; UI.render(true); return; }
  const a = s.tiles[s.sel];
  if (a.no === t.no) {
    s.gone.push(s.sel, i); s.sel = -1; Voice.say(Words.get(t.no)?.x || '', 'zh');
    if (s.gone.length === s.tiles.length) {
      s.end = Date.now(); s.total = (s.end - s.start) / 1000 + s.pen;
      const k = MC.bestKey(s), old = MC.st?.best?.[k];
      s.record = !old || s.total < old;
      if (s.record && MC.st) { MC.st.best[k] = Math.round(s.total * 10) / 10; MC.save({best: {[k]: MC.st.best[k]}}); }
      s.ph = 'mdone'; MC.log(s, {mode: 'match', time: Math.round(s.total * 10) / 10, miss: s.miss});
    }
  } else {
    s.bad = [s.sel, i]; s.pen += 1; s.miss++;
    const zno = a.side === 'z' ? a.no : t.no; (s.missed ||= []).includes(zno) || s.missed.push(zno);
    MC.bump(zno, false, null); s.sel = -1;
    setTimeout(() => { if (UI.state.mc === s && s.bad.length) { s.bad = []; UI.render(true); } }, 500);
  }
  UI.render(true);
};
ACT.mcTip = async () => {
  const s = mcS(), w = Words.get(s.order?.[s.i]); if (!w || s.tipBusy) return;
  s.tipBusy = true; UI.render(true);
  const p = `Bạn là giáo viên chữ Hán cho người Việt mới học. Giúp nhớ MẶT CHỮ của từ "${w.x}" (${w.p}, Hán Việt: ${w.hv}, nghĩa: ${w.v}).
Với TỪNG chữ trong từ: nêu các thành phần/bộ thủ chính (viết chữ Hán của thành phần + nghĩa tiếng Việt + âm Hán Việt nếu có), rồi 1 mẹo nhớ ngắn (≤ 25 từ, liên hệ hình ảnh hoặc nghĩa).
Chỉ nêu thành phần CHẮC CHẮN đúng theo cấu tạo chữ giản thể; nếu chữ là chữ tượng hình đơn, không tách được thì ghi "chữ đơn, tượng hình…" và mô tả hình.
Chỉ trả về JSON: {"chars":[{"c":"chữ","parts":"thành phần","tip":"mẹo nhớ"}]}`;
  try {
    const r = await AI.json(p, {modelTier: 'default'});
    const tip = (r?.chars || []).filter(t => t?.c && [...w.x].includes(String(t.c))).map(t => ({c: String(t.c), parts: String(t.parts || ''), tip: String(t.tip || '')})).slice(0, 6);
    if (!tip.length) throw new Error('AI chưa trả lời đúng dạng');
    if (MC.st) { MC.st.tip['w' + w.no] = tip; MC.save({tip: {['w' + w.no]: tip}}); }
  } catch (e) { toast(AI.msg ? AI.msg(e) : String(e?.message || e)); }
  s.tipBusy = false; UI.render(true);
};
document.addEventListener('keydown', e => {
  if (UI.route !== 'mat-chu' || UI.typing() || !$('#modal').hidden) return;
  const s = UI.state.mc; if (s?.ph !== 'flash' || s.i >= s.order.length) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); ACT.mcFlip(); }
  else if (s.flip && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); ACT.mcGrade({dataset: {v: e.key === 'ArrowRight' ? '1' : '0'}}); }
});
