/* ui.js — router + views: Hôm nay, Ôn tập, Kho 16 mục, Hội thoại, Đánh giá, Cài đặt */
'use strict';
const ROUTES = ['hom-nay', 'on-tap', 'kho', 'hoi-thoai', 'ielts', 'hsk', 'tour', 'mc', 'danh-gia', 'cai-dat'];
const ACT = {};
const UI = {
  route: 'hom-nay', state: {}, views: {}, dirty: false,
  cur() { const h = location.hash.slice(1); return ROUTES.includes(h) ? h : 'hom-nay'; },
  show(r) {
    this.route = r;
    for (const a of $$('#nav a')) a.classList.toggle('on', a.dataset.r === r);
    this.render(true);
    window.scrollTo(0, 0);
  },
  typing() { const a = document.activeElement; return !!(a && $('#main').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)); },
  render(force) {
    const v = this.views[this.route]; if (!v) return;
    if (!force) {
      if (v.busy?.()) { v.tick?.(); return; }
      if (this.typing() || !$('#modal').hidden) { this.dirty = true; return; }
    }
    const main = $('#main');
    try {
      main.oninput = null; main.onchange = null; main.innerHTML = v.html();
      const key = this.route + '|' + (v.key?.() ?? '');
      if (key !== this._key) window.scrollTo(0, 0);
      this._key = key;
      v.after?.(); App.emit('rendered');
    }
    catch (e) { console.error(e); $('#main').innerHTML = `<h2>Có lỗi khi hiển thị</h2><p class="mute">${esc(e?.message || e)}</p><button class="btn" data-act="reload">Tải lại màn hình</button>`; }
    this.dirty = false;
    navBadge();
  },
  modal(html, after) {
    const m = $('#modal'); m.querySelector('.sheet').innerHTML = html; m.hidden = false;
    after?.(m.querySelector('.sheet'));
    setTimeout(() => m.querySelector('input,textarea,select,button')?.focus(), 30);
  },
  close() { $('#modal').hidden = true; $('#modal .sheet').innerHTML = ''; if (this.dirty) this.render(); },
  confirm(msg, yes = 'Đồng ý') {
    return new Promise(res => {
      UI._cf = res;
      this.modal(`<h3>${esc(msg)}</h3><div class="row end" style="margin-top:14px"><button class="btn ghost" data-act="cfNo">Huỷ</button><button class="btn" data-act="cfYes">${esc(yes)}</button></div>`);
    });
  },
};
ACT.cfYes = () => { const f = UI._cf; UI._cf = null; UI.close(); f?.(true); };
ACT.cfNo = () => { const f = UI._cf; UI._cf = null; UI.close(); f?.(false); };
ACT.close = () => UI.close();
ACT.reload = () => UI.render(true);
ACT.go = b => { location.hash = '#' + b.dataset.to; };
ACT.retrySave = () => Store.retry();
ACT.mic = b => Mic.toggle(b, document.getElementById(b.dataset.target), b.dataset.lang);
ACT.say = b => { Voice.say(b.dataset.text, b.dataset.lang || 'en'); };
ACT.stopVoice = () => Voice.stop();

function navBadge() {
  const n = counts();
  const el = $('#navDue'); if (!el) return;
  const k = n.due + n.redo;
  el.hidden = !k; el.textContent = k;
}
function langTag(c) { return `<span class="lang">${c.l === 'ZH' ? '中文' : c.l === 'VI' ? 'VI' : 'EN'}</span>`; }
function xHtml(c) { return `<span class="${c.l === 'ZH' ? 'zh' : ''}">${esc(c.x)}</span>`; }
function lvChip(c) { return `<span class="chip ${SRS.cls(c)}" title="${esc(c.rd ? 'Trượt — phải ôn lại' : LV_HINT[c.st || 0])}">${esc(SRS.label(c))}</span>`; }
function stageBar(st, tot) {
  if (!tot) return '<div class="sbar"></div>';
  return `<div class="sbar" role="img" aria-label="Tiến độ">${st.map((n, i) => n ? `<i class="lv${i}" style="width:${(n / tot * 100).toFixed(2)}%;background:var(--l${i})"></i>` : '').join('')}</div>`;
}
const LEGEND = `<div class="legend">${LV_NAME.map((n, i) => `<span><i style="background:var(--l${i})"></i>${n}</span>`).join('')}</div>`;
function loadingBlock() {
  if (!Cap.tried) return '<p class="skel">Đang kết nối…</p>';
  if (!Cap.db) return `<div class="note"><b>Chế độ xem thử.</b> Trang này cần mở trên claude.ai (đã đăng nhập) để lưu dữ liệu, dùng AI và Google Calendar.</div>`;
  if (Store.err === 'nouser') return `<div class="note"><b>Bạn cần đăng nhập Claude</b> để app lưu kho kiến thức riêng của bạn.</div>`;
  if (!Store.loaded) return `<p class="skel">${Store.err === 'slow' ? 'Mạng chậm — dữ liệu chưa tải xong, app vẫn đang thử kết nối…' : 'Đang tải kho kiến thức…'}</p>`;
  return '';
}

/* =============================== HÔM NAY =============================== */
function directions() {
  const out = [], n = counts(), S = Store.settings, t = today();
  if (n.redo) out.push(['bad', `Bắt buộc: ${n.redo} thẻ đã trượt chưa ôn lại — ôn ngay đến khi đúng, rồi thẻ sẽ ${SRS.after()}.`, 'on-tap']);
  if (n.due) out.push(['warn', `${n.due} thẻ đến hạn hôm nay (L1 ${n.dueLv[1]} · L2 ${n.dueLv[2]} · L3 ${n.dueLv[3]} · L4 ${n.dueLv[4]}).`, 'on-tap']);
  const ln = learnedToday();
  if (!n.due && !n.redo && ln < S.newPerDay && n.st[0]) out.push(['', `Học thêm ${S.newPerDay - ln} thẻ mới hôm nay (giới hạn ${S.newPerDay}/ngày để không dồn ôn).`, 'on-tap']);
  // weak topic in last 30 days
  const since = addDays(t, -30), stat = {};
  for (const c of Store.cards.values()) for (const h of c.h || []) if (h[0] >= since && h[1] !== 0) { const s = (stat[c.t] ||= [0, 0]); s[h[2] ? 0 : 1]++; }
  const weak = Object.entries(stat).filter(([, [p, f]]) => p + f >= 6 && f / (p + f) >= 0.3).sort((a, b) => b[1][1] / (b[1][0] + b[1][1]) - a[1][1] / (a[1][0] + a[1][1]))[0];
  if (weak) out.push(['warn', `Mục ${weak[0]} "${TOPICS[weak[0]] || ''}" trượt ${Math.round(weak[1][1] / (weak[1][0] + weak[1][1]) * 100)}% trong 30 ngày — luyện hội thoại mục này để dùng cụm từ trong ngữ cảnh.`, 'hoi-thoai']);
  for (const k of ['ielts', 'hsk']) { const g = Exam.gate(k); if (g.block) out.push([/CHƯA ĐẠT/.test(g.block) ? 'bad' : '', g.block, k]); }
  for (const x of Pro.due().filter(x => x.rd).slice(0, 2)) out.push(['bad', `Bắt buộc: "${x.title}" đã trượt — luyện lại đến khi đạt.`, x.kind === 'tour' ? 'tour' : 'mc']);
  const lastChat = Sessions.list.find(s => s.kind === 'chat');
  if (Sessions.loaded && (!lastChat || lastChat.d < addDays(t, -7))) out.push(['', 'Chưa luyện hội thoại AI trong 7 ngày — 5 phút/ngày giúp chuyển thẻ thành phản xạ nói.', 'hoi-thoai']);
  if (!S.calOn && Cap.mcp) out.push(['', 'Bật đồng bộ Google Calendar để mỗi ngày ôn có sự kiện nhắc (L1–L4).', 'cai-dat']);
  return out.slice(0, 6);
}
UI.views['hom-nay'] = {
  html() {
    const wait = loadingBlock();
    const d = new Date(), title = `${WEEKDAYS[d.getDay()]}, ${fmtD(today())}`;
    if (wait) return `<h1>Hôm nay · ${esc(title)}</h1>${wait}`;
    const n = counts(), S = Store.settings, ln = learnedToday(), dueAll = n.due + n.redo;
    if (!n.all) return `<h1>Hôm nay · ${esc(title)}</h1><div class="note"><b>Kho đang trống.</b> Nạp kiến thức đầu tiên, hoặc nhập file Excel Super TA của bạn.</div><div class="row" style="margin-top:12px"><button class="btn" data-act="cardNew">+ Nạp kiến thức</button><button class="btn ghost" data-act="xlsx">Nhập Excel</button></div>`;
    const ie = Exam.todayTask('ielts'), hk = Exam.todayTask('hsk');
    const steps = [
      {done: !dueAll, t: dueAll ? `Ôn ${dueAll} thẻ đến hạn` : 'Không còn thẻ đến hạn', s: n.redo ? `${n.redo} thẻ trượt phải ôn lại trước` : `L1 → L4, trượt là ${SRS.after()}`, go: 'on-tap', b: 'Ôn ngay'},
      {done: ln >= S.newPerDay || !n.st[0], t: `Học thẻ mới ${ln}/${S.newPerDay}`, s: `${n.st[0]} thẻ chưa học trong kho`, go: 'on-tap', b: 'Học mới'},
    ];
    if (Exam.isOn('ielts')) steps.push({done: Exam.doneToday('ielts'), t: `IELTS 20' · ${ie.n}`, s: ie.why, go: 'ielts', b: 'Vào học'});
    if (Exam.isOn('hsk')) steps.push({done: Exam.doneToday('hsk'), t: `HSK 20' · ${hk.n}`, s: hk.why, go: 'hsk', b: 'Vào học'});
    const td = Pro.due();
    if (td.length) steps.push({done: false, t: `Luyện lại ${td.length} bài tour/MC đến hạn`, s: td.slice(0, 2).map(x => x.title).join(' · '), go: td[0].kind === 'tour' ? 'tour' : 'mc', b: 'Luyện'});
    steps.push({done: Sessions.list.some(s => s.kind === 'chat' && s.d === today()), t: 'Hội thoại AI 5 phút', s: 'Dùng các cụm vừa ôn trong một tình huống', go: 'hoi-thoai', b: 'Nói'});
    const fc = []; for (let i = 0; i < 14; i++) fc.push(0);
    const t = today();
    for (const c of Store.cards.values()) if (c.st >= 1 && c.st <= 4 && c.due) { const k = Math.max(0, dDiff(t, c.due)); if (k < 14) fc[k]++; }
    const mx = Math.max(1, ...fc);
    const mods = Object.keys(MODS).map(m => [m, counts(c => (c.m || 'kho') === m)]).filter(([, r]) => r.all);
    return `<h1>Hôm nay · ${esc(title)}</h1>
<section class="hero">
  <div>
    <small>Cần ôn hôm nay</small>
    <div class="big">${dueAll}</div>
    <p class="mute">${n.redo ? `<b style="color:#ff9fb6">${n.redo} thẻ trượt phải ôn lại</b> · ` : ''}L1 ${n.dueLv[1]} · L2 ${n.dueLv[2]} · L3 ${n.dueLv[3]} · L4 ${n.dueLv[4]}</p>
    <div style="margin:14px 0 6px">${stageBar(n.st, n.all)}</div>
    <p class="mute" style="font-size:13px">${n.all} thẻ · ${n.st[0]} mới · ${n.st[1] + n.st[2] + n.st[3] + n.st[4]} đang ôn · <b>${n.st[5]} đã qua L4</b></p>
    <div class="row" style="margin-top:12px"><button class="btn" data-act="go" data-to="on-tap">${dueAll ? 'Bắt đầu ôn' : 'Học thẻ mới'}</button>
    <button class="btn ghost" style="color:inherit;border-color:#3d6b7c" data-act="cardNew">+ Nạp kiến thức</button></div>
    <p class="mute" style="font-size:13px;margin-top:10px">${S.calOn ? `Google Calendar: bật · nhắc lúc ${esc(S.calTime)}${Cal.last ? ' · đồng bộ ' + Cal.last.toTimeString().slice(0, 5) : ''}` : 'Google Calendar: chưa bật (Cài đặt)'}</p>
  </div>
  <div>
    <small>Kế hoạch hôm nay (~${S.plan === 'both' ? 55 : 35} phút)</small>
    <ol class="steps" style="margin-top:8px">${steps.map((s, i) => `<li class="${s.done ? 'done' : ''}"><span class="num">${s.done ? '✓' : i + 1}</span><span class="txt"><b>${esc(s.t)}</b><span>${esc(s.s)}</span></span>${s.done ? '' : `<button class="btn sm" data-act="go" data-to="${s.go}">${esc(s.b)}</button>`}</li>`).join('')}</ol>
  </div>
</section>
<section class="sec g2">
  <div class="card"><h3>Hướng tiếp theo</h3>${directions().map(([k, m, to]) => `<p class="row" style="align-items:flex-start;flex-wrap:nowrap"><span class="${k}" style="flex:1">${esc(m)}</span><button class="btn ghost sm" data-act="go" data-to="${to}">Mở</button></p>`).join('') || '<p class="ok">Mọi thứ đều đúng tiến độ. Giữ nhịp!</p>'}</div>
  <div class="card"><h3>Nạp nhanh kiến thức</h3>
    <form data-form="quick" class="crit">
      <input id="qx" placeholder="Nội dung (EN / 中文), vd: I'm swamped with work" autocomplete="off" required>
      <input id="qv" placeholder="Nghĩa / dùng khi, vd: Mình ngập đầu trong công việc" autocomplete="off" required>
      <div class="row"><select id="qs" style="flex:1">${SOURCES.map(s => `<option>${esc(s)}</option>`).join('')}</select><button class="btn">Lưu & tự xếp mục</button></div>
      <p class="mute" id="qhint">Máy tự xếp vào 1 trong 16 mục; sửa chi tiết trong Kho.</p>
    </form></div>
</section>
<section class="sec g2">
  <div class="card"><h3>14 ngày tới: số thẻ đến hạn</h3><div class="vbars">${fc.map((v, i) => `<div class="${i ? '' : 't'}${v ? '' : ' z'}" style="height:${Math.round(v / mx * 100)}%"${v ? ` data-v="${v}"` : ''} title="${fmtD(addDays(t, i))}: ${v} thẻ"></div>`).join('')}</div><div class="axis"><span>Hôm nay</span><span>${fmtD(addDays(t, 7))}</span><span>${fmtD(addDays(t, 13))}</span></div></div>
  <div class="card"><h3>Tiến độ theo mô-đun</h3><div class="crit">${mods.map(([m, r]) => `<div><div class="row"><b>${esc(MODS[m])}</b><span class="sp"></span><span class="mute">${r.st[5]}/${r.all} qua L4</span></div>${stageBar(r.st, r.all)}</div>`).join('')}</div><div style="margin-top:10px">${LEGEND}</div></div>
</section>`;
  },
};
App.on('submit:quick', async f => {
  const x = $('#qx').value.trim(), v = $('#qv').value.trim(), s = $('#qs').value;
  if (!x || !v) return;
  const dup = dupOf(x);
  if (dup) { toast(`Đã có trong kho: "${dup.x}" (mục ${dup.t}). Không thêm trùng.`); return; }
  let cls = null; try { await CLS.load(); cls = CLS.classify(x, v, s); } catch (e) {}
  const c = newCard({x, v, s, c: cls?.c || 9901, cf: cls?.cf || '—'});
  if (Store.add([c])) { toast(`Đã lưu vào mục ${c.t} · ${SIT[c.c]?.n || 'Chưa phân loại'} (độ chắc: ${c.cf}).`); $('#qx').value = ''; $('#qv').value = ''; $('#qx').focus(); }
});

/* =============================== ÔN TẬP =============================== */
function filterFn(f) {
  return c => (f.m === 'all' || (c.m || 'kho') === f.m) && (f.l === 'all' || c.l === f.l) && (!f.t || c.t === Number(f.t));
}
function rvState() { return (UI.state.rv ||= {phase: 'setup', f: {m: 'all', l: Store.settings.lang || 'all', t: ''}}); }
function filterControls(f, pre) {
  const topics = Object.entries(TOPICS).filter(([k]) => k !== '99');
  return `<div class="row">
  <select id="${pre}m" aria-label="Mô-đun" style="width:auto"><option value="all">Tất cả mô-đun</option>${Object.entries(MODS).map(([k, n]) => `<option value="${k}" ${f.m === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
  <select id="${pre}l" aria-label="Ngôn ngữ" style="width:auto"><option value="all">EN + 中文</option><option value="EN" ${f.l === 'EN' ? 'selected' : ''}>Chỉ tiếng Anh</option><option value="ZH" ${f.l === 'ZH' ? 'selected' : ''}>Chỉ tiếng Trung</option></select>
  <select id="${pre}t" aria-label="Mục" style="width:auto"><option value="">Mọi mục</option>${topics.map(([k, n]) => `<option value="${k}" ${String(f.t) === k ? 'selected' : ''}>${k}. ${esc(n)}</option>`).join('')}</select></div>`;
}
function readFilter(pre) { return {m: $('#' + pre + 'm')?.value || 'all', l: $('#' + pre + 'l')?.value || 'all', t: $('#' + pre + 't')?.value || ''}; }

UI.views['on-tap'] = {
  busy() { const s = UI.state.rv; return s && s.phase === 'run'; },
  key() { const s = UI.state.rv; return s ? s.phase + ':' + (s.i ?? '') : ''; },
  tick() { navBadge(); },
  html() {
    const wait = loadingBlock(); if (wait) return `<h1>Ôn tập L1–L4</h1>${wait}`;
    const s = rvState();
    if (s.phase === 'run') return Review.cardHtml();
    if (s.phase === 'done') return Review.doneHtml();
    const fn = filterFn(s.f), n = counts(fn), ln = learnedToday(), S = Store.settings;
    const left = Math.max(0, S.newPerDay - ln), fresh = Store.live().filter(c => c.st === 0 && fn(c)).length;
    const learned = Store.live().filter(c => c.st >= 1 && fn(c)).length;
    return `<h1>Ôn tập L1–L4</h1>
<p class="mute">Lịch cố định: học → <b>L1</b> sau 3 ngày → <b>L2</b> sau 7 ngày → <b>L3</b> sau 3 tuần → <b>L4</b> sau 2 tháng → <b>Thuộc</b>. Trượt bất kỳ lần nào: phải ôn lại ngay đến khi đúng, rồi ${S.failMode === 'back1' ? 'lùi 1 bậc' : 'quay về L1'}.</p>
<div class="card flat" style="margin:12px 0">${filterControls(s.f, 'rf')}</div>
<div class="g2">
  <div class="card"><h2>${n.due + n.redo} thẻ đến hạn</h2><p class="mute">${n.redo ? `<b class="bad">${n.redo} thẻ trượt phải ôn lại</b> · ` : ''}L1 ${n.dueLv[1]} · L2 ${n.dueLv[2]} · L3 ${n.dueLv[3]} · L4 ${n.dueLv[4]}</p>
    <button class="btn" data-act="rvStart" data-mode="due" ${n.due + n.redo ? '' : 'disabled'}>Ôn đến hạn</button></div>
  <div class="card"><h2>Học mới: còn ${left}/${S.newPerDay}</h2><p class="mute">${fresh} thẻ chưa học theo bộ lọc. Mỗi thẻ: xem – nghe – rồi tự nói lại được mới tính là đã học (vào L1).</p>
    <button class="btn" data-act="rvStart" data-mode="new" ${left && fresh ? '' : 'disabled'}>Học ${Math.min(left, fresh, 20)} thẻ mới</button>${!left && fresh ? '<p class="mute">Đã đủ giới hạn hôm nay — đổi trong Cài đặt nếu muốn học thêm.</p>' : ''}</div>
  <div class="card"><h2>Luyện tự do</h2><p class="mute">20 thẻ ngẫu nhiên đã học (${learned}). Không ảnh hưởng lịch L1–L4 — dùng để khởi động phản xạ.</p>
    <button class="btn ghost" data-act="rvStart" data-mode="free" ${learned ? '' : 'disabled'}>Luyện 20 thẻ</button></div>
</div>`;
  },
  after() {
    for (const p of ['m', 'l', 't']) $('#rf' + p)?.addEventListener('change', () => { rvState().f = readFilter('rf'); UI.render(true); });
    const s = UI.state.rv;
    if (s?.phase === 'run') { const a = $('#rvAns'); if (a && !a.readOnly && matchMedia('(pointer:fine)').matches) a.focus(); else $('#rvGo')?.focus({preventScroll: true}); }
  },
};

const Review = {
  build(mode, f) {
    const fn = filterFn(f), t = today();
    if (mode === 'redo') return Store.live().filter(c => c.rd).map(c => ({id: c.id, step: 'test'}));
    if (mode === 'due') {
      return Store.live().filter(c => SRS.isDue(c, t) && fn(c))
        .sort((a, b) => (b.rd || 0) - (a.rd || 0) || String(a.due).localeCompare(String(b.due)) || a.st - b.st)
        .map(c => ({id: c.id, step: 'test'}));
    }
    if (mode === 'new') {
      const left = Math.max(0, Store.settings.newPerDay - learnedToday());
      let pool = Store.live().filter(c => c.st === 0 && fn(c)).sort((a, b) => (a.t - b.t) || a.id.localeCompare(b.id));
      if (f.l === 'all') { const en = pool.filter(c => c.l !== 'ZH'), zh = pool.filter(c => c.l === 'ZH'); pool = []; while (en.length || zh.length) { if (en.length) pool.push(en.shift()); if (zh.length) pool.push(zh.shift()); } }
      const pick = pool.slice(0, Math.min(left, 20)), q = [];
      pick.forEach((c, i) => { q.push({id: c.id, step: 'show'}); if (i) q.push({id: pick[i - 1].id, step: 'test'}); });
      if (pick.length) q.push({id: pick[pick.length - 1].id, step: 'test'});
      return q;
    }
    const pool = Store.live().filter(c => c.st >= 1 && fn(c));
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    return pool.slice(0, 20).map(c => ({id: c.id, step: 'test'}));
  },
  start(mode) {
    const s = rvState();
    const q = this.build(mode, s.f);
    if (!q.length) return toast('Không có thẻ nào theo bộ lọc này.');
    Object.assign(s, {phase: 'run', mode, q, i: 0, res: null, log: [], t0: Date.now(), cardT0: Date.now(), total: q.length});
    UI.render(true);
  },
  cur() { const s = UI.state.rv; return s?.q?.[s.i]; },
  cardHtml() {
    const s = UI.state.rv, it = this.cur();
    if (!it) { this.finish(); return this.doneHtml(); }
    const c = Store.get(it.id);
    if (!c) { s.i++; return this.cardHtml(); }
    const kind = it.step === 'show' ? 'show' : cardKind(c);
    it.kind = kind;
    const lang = c.l === 'ZH' ? 'zh' : 'en', L = c.l === 'ZH' ? '中文' : 'tiếng Anh';
    const pct = Math.round(s.i / s.q.length * 100);
    const head = `<div class="row" style="margin-bottom:8px"><span class="chip">${{due: 'Ôn đến hạn', new: 'Học mới', free: 'Luyện tự do', redo: 'Ôn lại thẻ trượt'}[s.mode]}</span>${lvChip(c)}${langTag(c)}<span class="chip">${esc(MODS[c.m || 'kho'])} · mục ${c.t}</span><span class="sp"></span><span class="mute">${s.i + 1}/${s.q.length}</span><button class="btn ghost sm" data-act="rvStop">Dừng</button></div><div class="prog"><i style="width:${pct}%"></i></div>`;
    const ex = [c.e1, c.e2].filter(Boolean).map(e => `<p class="mute">VD: <span class="${isZH(e) ? 'zh' : ''}">${esc(e)}</span></p>`).join('');
    if (kind === 'show') {
      return `<div class="rv">${head}<div class="card" style="margin-top:12px"><p class="mute">Thẻ mới · ${esc(sitName(c.c))}</p>
<div class="cue ${lang === 'zh' ? 'zh' : ''}">${esc(c.x)}</div>${c.p ? `<p><b>${esc(c.p)}</b></p>` : ''}<p style="font-size:18px">${esc(c.v)}</p>${ex}${c.n ? `<p class="mute">Ghi chú: ${esc(c.n)}</p>` : ''}
<div class="row" style="margin-top:12px">${playBtn(c.x, lang)}<span class="sp"></span><button class="btn" data-act="rvNext" id="rvGo">Đã nắm → tiếp</button></div>
<p class="mute">Nghe và nói to 2–3 lần. Lát nữa thẻ này sẽ quay lại để bạn tự nói từ nghĩa tiếng Việt.</p></div></div>`;
    }
    let cue = '';
    if (kind === 'listen') cue = `<p class="mute">Nghe rồi viết lại đúng những gì nghe được (${L}).</p><div class="row">${playBtn(c.x, lang, 'Nghe lại')}<button class="btn ghost sm" data-act="rvSlow">Nghe chậm</button></div>`;
    else if (kind === 'fix') cue = `<p class="mute">Câu này SAI — nói lại cho đúng, tự nhiên (${L}):</p><div class="cue bad">❌ ${esc(wrongPart(c))}</div>`;
    else if (kind === 'use') cue = `<p class="mute">Đặt 1 câu ${L} hoàn chỉnh dùng đúng cấu trúc:</p><div class="cue">${esc(c.x)}</div><p>${esc(c.v)}</p>`;
    else cue = `<p class="mute">Nói bằng <b>${L}</b>${c.c ? ' · ' + esc(SIT[c.c]?.n || '') : ''}:</p><div class="cue">${esc(c.v)}</div>`;
    const r = s.res;
    const res = r ? this.resHtml(c, r, kind) : '';
    const reflex = Number(Store.settings.reflexSec) || 0;
    return `<div class="rv">${head}<div class="card" style="margin-top:12px">${cue}
<div class="ansbox" style="margin-top:12px">${micBtn('rvAns', lang)}<textarea id="rvAns" placeholder="${kind === 'listen' ? 'Gõ những gì nghe được…' : 'Bấm micro để nói, hoặc gõ câu trả lời…'}" ${r ? 'readonly' : ''} autocomplete="off" autocapitalize="off" spellcheck="false">${esc(r?.ans || '')}</textarea></div>
<div class="hint mute" style="min-height:1.4em"></div>
${r ? res : `<div class="row"><span class="mute timer" id="rvTimer">0.0s${reflex ? ' / ' + reflex + 's' : ''}</span><span class="sp"></span><button class="btn ghost" data-act="rvDunno">Không nhớ</button><button class="btn" data-act="rvCheck" id="rvGo">Kiểm tra</button></div>`}
</div></div>`;
  },
  resHtml(c, r, kind) {
    const lang = c.l === 'ZH' ? 'zh' : 'en';
    const v = r.pass === true ? '<span class="verdict pass">ĐẠT</span>' : r.pass === false ? '<span class="verdict fail">CHƯA ĐẠT</span>' : '<span class="verdict" style="background:var(--warn)">TỰ CHẤM</span>';
    const s = UI.state.rv;
    const next = r.pass === false && s.mode !== 'free' ? (c.st === 0 ? 'Thẻ sẽ quay lại sau vài thẻ — chưa tính là đã học.' : `Thẻ bị đánh dấu "ôn lại": sẽ hỏi lại trong buổi này đến khi đúng, sau đó ${SRS.after(Store.get(c.id) || c)}.`) : r.pass ? (s.mode === 'free' ? 'Luyện tự do: không đổi lịch.' : c.st === 0 ? `Đã học → L1 vào ${fmtD(SRS.gap(1, today()))}.` : '') : '';
    return `<div style="margin:12px 0" class="row">${v}<span class="mute">${r.score != null ? 'Khớp ' + Math.round(r.score * 100) + '%' : ''}${r.ms ? ' · ' + (r.ms / 1000).toFixed(1) + 's' : ''}${r.slow ? ' · <b class="bad">quá giới hạn phản xạ</b>' : ''}</span></div>
${r.diff ? `<p class="diff">${r.diff}</p>` : ''}
${r.ai ? `<p class="note"><b>AI chấm:</b> ${esc(r.ai.reason)}${r.ai.better ? `<br>Nên nói: <span class="${isZH(r.ai.better) ? 'zh' : ''}">${esc(r.ai.better)}</span>` : ''}</p>` : ''}${r.aiErr ? `<p class="mute">${esc(r.aiErr)}</p>` : ''}
<div class="card flat"><p class="mute">Đáp án</p><div class="cue ${lang === 'zh' ? 'zh' : ''}" style="font-size:22px">${esc(c.x)}</div>${c.p ? `<p><b>${esc(c.p)}</b></p>` : ''}<p>${esc(c.v)}</p>${kind === 'fix' && fixReason(c) ? `<p class="mute">Vì sao: ${esc(fixReason(c))}</p>` : ''}${[c.e1, c.e2].filter(Boolean).map(e => `<p class="mute">VD: ${esc(e)}</p>`).join('')}<div class="row">${playBtn(c.x, lang)}</div></div>
${next ? `<p class="${r.pass ? 'ok' : 'bad'}">${esc(next)}</p>` : ''}
<div class="row end" style="margin-top:10px">${r.pass === null ? '<button class="btn ghost" data-act="rvSelf" data-v="0">Tôi sai</button><button class="btn" data-act="rvSelf" data-v="1">Tôi đúng</button>' : `${r.pass === false && AI.ok() && !r.ai && kind !== 'use' ? '<button class="btn ghost" data-act="rvAI">Nhờ AI chấm lại</button>' : ''}<button class="btn" data-act="rvNext" id="rvGo">Tiếp (Enter)</button>`}</div>`;
  },
  async check(dunno) {
    const s = UI.state.rv, it = this.cur(); if (!it || s.res || s.checking) return;
    const c = Store.get(it.id); if (!c) return;
    s.checking = true;
    try { await Mic.stop(); } catch (e) {}
    if (Mic.state !== 'idle') await sleep(350);
    const ans = dunno ? '' : ($('#rvAns')?.value || '').trim();
    if (!dunno && !ans) { s.checking = false; return toast('Hãy nói hoặc gõ câu trả lời trước.'); }
    const ms = Date.now() - s.cardT0, kind = it.kind;
    let r = {ans, ms};
    if (dunno) Object.assign(r, {pass: false, score: 0});
    else if (kind === 'use') {
      if (AI.ok()) { $('#rvGo') && ($('#rvGo').textContent = 'AI đang chấm…'); try { const j = await AI.judge(c, ans, kind); Object.assign(r, {pass: j.pass, score: j.score / 100, ai: j}); } catch (e) { Object.assign(r, {pass: null, aiErr: AI.msg(e)}); } }
      else r.pass = null;
    } else {
      const g = Grade.check(c, ans);
      Object.assign(r, {pass: g.pass, score: g.score, diff: g.diff});
      if (!g.pass && g.near && AI.ok()) {
        $('#rvGo') && ($('#rvGo').textContent = 'AI đang chấm…');
        try { const j = await AI.judge(c, ans, kind); r.ai = j; r.pass = j.pass; } catch (e) { r.aiErr = AI.msg(e); }
      }
    }
    const reflex = Number(Store.settings.reflexSec) || 0;
    if (r.pass && reflex && ms / 1000 > reflex && s.mode !== 'new') { r.pass = false; r.slow = true; }
    s.checking = false;
    s.res = r;
    if (r.pass !== null) this.apply(r.pass);
    UI.render(true);
  },
  async reAI() {
    const s = UI.state.rv, it = this.cur(), c = Store.get(it.id); if (!s.res || !c) return;
    try {
      const j = await AI.judge(c, s.res.ans, it.kind);
      s.res.ai = j;
      if (j.pass && s.res.pass === false) { this.undo(); s.res.pass = true; this.apply(true); }
      UI.render(true);
    } catch (e) { toast(AI.msg(e)); }
  },
  /* remember the state before applying, so an AI re-check can overturn a fail */
  apply(pass) {
    const s = UI.state.rv, it = this.cur(), c = Store.get(it.id); if (!c) return;
    s.before = {id: c.id, snap: {st: c.st, due: c.due || '', rd: c.rd || 0, fs: c.fs || 0, lp: c.lp || 0, h: [...(c.h || [])], ld: c.ld || ''}, added: []};
    s.log.push({id: c.id, pass, lv: c.rd ? 'R' : c.st, kind: it.kind, ms: s.res?.ms || 0});
    if (s.mode === 'free') return;
    if (c.st === 0) {
      if (pass) Store.patch(c.id, SRS.learn(c));
      else { this.requeue({id: c.id, step: 'show'}, 2); this.requeue({id: c.id, step: 'test'}, 4); }
      return;
    }
    if (pass) Store.patch(c.id, SRS.pass(c));
    else { Store.patch(c.id, SRS.fail(c)); this.requeue({id: c.id, step: 'test'}, 3); }
  },
  undo() {
    const s = UI.state.rv, b = s.before; if (!b) return;
    Store.patch(b.id, {...b.snap});
    for (const it of b.added) { const i = s.q.indexOf(it); if (i > s.i) s.q.splice(i, 1); }
    b.added = []; s.log.pop();
  },
  requeue(item, gap) { const s = UI.state.rv; s.q.splice(Math.min(s.q.length, s.i + 1 + gap), 0, item); s.before?.added.push(item); },
  next() {
    const s = UI.state.rv; Voice.stop();
    s.i++; s.res = null; s.before = null; s.cardT0 = Date.now();
    if (s.i >= s.q.length) this.finish();
    UI.render(true);
  },
  finish() {
    const s = UI.state.rv; if (s.phase === 'done') return;
    s.phase = 'done';
    const pass = s.log.filter(x => x.pass).length, fail = s.log.filter(x => x.pass === false).length;
    if (s.mode !== 'free' && s.log.length) {
      Store.saveSession({kind: 'srs', mode: s.mode, d: today(), ts: Date.now(), dur: Math.round((Date.now() - s.t0) / 1000), n: s.log.length, pass, fail, learned: s.log.filter(x => x.lv === 0 && x.pass).length});
      Cal.sync();
    }
  },
  doneHtml() {
    const s = UI.state.rv, log = s.log || [];
    const pass = log.filter(x => x.pass).length, fail = log.filter(x => x.pass === false).length;
    const redo = Store.live().filter(c => c.rd);
    const byLv = {};
    for (const x of log) { const k = x.lv === 'R' ? 'Ôn lại' : x.lv === 0 ? 'Học mới' : 'L' + x.lv; (byLv[k] ||= [0, 0])[x.pass ? 0 : 1]++; }
    const failed = [...new Set(log.filter(x => x.pass === false).map(x => x.id))].map(id => Store.get(id)).filter(Boolean);
    const ok = !redo.length;
    const avg = log.length ? log.reduce((a, x) => a + (x.ms || 0), 0) / log.length / 1000 : 0;
    return `<div class="rv"><h1>Kết quả buổi ôn</h1>
<div class="row" style="margin:6px 0 14px"><span class="verdict ${ok ? 'pass' : 'fail'}">${ok ? 'HOÀN THÀNH' : 'CHƯA XONG'}</span><span class="mute">${pass} đạt · ${fail} lần trượt · ${Math.round((Date.now() - s.t0) / 60000)} phút · phản xạ TB ${avg.toFixed(1)}s</span></div>
${ok ? '' : `<div class="note"><b>Còn ${redo.length} thẻ trượt chưa ôn lại.</b> Không được bỏ qua: ôn lại ngay đến khi đúng hết. Thẻ ôn lại đúng sẽ ${Store.settings.failMode === 'back1' ? 'lùi 1 bậc so với bậc đã trượt' : 'quay về L1 (ôn sau 3 ngày)'}.</div><div class="row" style="margin:10px 0"><button class="btn" data-act="rvRedo">Ôn lại ngay ${redo.length} thẻ</button></div>`}
<div class="card"><h3>Theo từng bậc</h3><div class="hbars">${Object.entries(byLv).map(([k, [p, f]]) => `<div class="hb"><span>${esc(k)}</span><span class="tr"><i style="width:${p / (p + f) * 100}%;background:var(--ok)"></i></span><span>${p}/${p + f}</span></div>`).join('') || '<p class="mute">Chưa có thẻ nào.</p>'}</div></div>
${failed.length ? `<div class="card sec"><h3>Thẻ đã trượt (ghi nhớ đáp án)</h3><div class="list">${failed.map(c => `<div class="item" style="cursor:default"><div><div class="t">${xHtml(c)}</div><div class="v">${esc(c.v)}</div></div><div class="meta">${lvChip(c)}</div></div>`).join('')}</div></div>` : ''}
<div class="card sec"><h3>Hướng tiếp theo</h3>${directions().map(([k, m, to]) => `<p class="${k}">${esc(m)}</p>`).join('') || '<p class="ok">Đúng tiến độ.</p>'}
${Store.settings.calOn ? '<p class="mute">Lịch ôn các ngày tới đã được gửi sang Google Calendar.</p>' : ''}</div>
<div class="row" style="margin-top:14px"><button class="btn ghost" data-act="rvBack">Về màn ôn tập</button><button class="btn ghost" data-act="go" data-to="hoi-thoai">Hội thoại với các cụm vừa ôn</button></div></div>`;
  },
};
ACT.rvStart = b => Review.start(b.dataset.mode);
ACT.rvCheck = () => Review.check(false);
ACT.rvDunno = () => Review.check(true);
ACT.rvNext = () => Review.next();
ACT.rvAI = () => Review.reAI();
ACT.rvSelf = b => { const s = UI.state.rv; if (!s.res) return; s.res.pass = b.dataset.v === '1'; s.res.self = true; Review.apply(s.res.pass); UI.render(true); };
ACT.rvStop = async () => { if (await UI.confirm('Dừng buổi ôn? Các thẻ đã chấm vẫn được lưu; thẻ trượt vẫn phải ôn lại.', 'Dừng')) { Voice.stop(); Mic.stop(); Review.finish(); UI.render(true); } };
ACT.rvBack = () => { UI.state.rv = {phase: 'setup', f: rvState().f}; UI.render(true); };
ACT.rvRedo = () => { const s = rvState(); s.phase = 'setup'; Review.start('redo'); };
ACT.rvSlow = () => { const it = Review.cur(), c = it && Store.get(it.id); if (!c) return; const r = Store.settings.rate; Store.settings.rate = 0.75; Voice.say(c.x, c.l === 'ZH' ? 'zh' : 'en').finally(() => { Store.settings.rate = r; }); };
setInterval(() => {
  const s = UI.state.rv, el = $('#rvTimer');
  if (el && s?.phase === 'run' && !s.res) { const sec = (Date.now() - s.cardT0) / 1000, R = Number(Store.settings.reflexSec) || 0; el.textContent = sec.toFixed(1) + 's' + (R ? ' / ' + R + 's' : ''); el.classList.toggle('bad', !!R && sec > R); }
}, 200);
document.addEventListener('keydown', e => {
  if (UI.route !== 'on-tap' || !$('#modal').hidden) return;
  const s = UI.state.rv; if (s?.phase !== 'run') return;
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229 && e.target?.tagName !== 'BUTTON') {
    const go = $('#rvGo'); if (!go) return;
    e.preventDefault(); go.click();
  }
});

/* auto-play listening cards once shown */
App.on('rendered', () => {
  const s = UI.state.rv, it = Review.cur();
  if (UI.route === 'on-tap' && s?.phase === 'run' && it && !s.res && it.kind === 'listen' && s.autoplayed !== s.i) {
    s.autoplayed = s.i; const c = Store.get(it.id); if (c) Voice.say(c.x, c.l === 'ZH' ? 'zh' : 'en');
  }
});

/* =============================== KHO 16 MỤC =============================== */
function khoState() { return (UI.state.kho ||= {t: null, q: '', l: 'all', m: 'all', st: 'all', sit: null, lim: 60}); }
function topicStats() {
  const r = {};
  for (const c of Store.cards.values()) {
    const k = c.t || 99, o = (r[k] ||= {n: 0, en: 0, zh: 0, st: [0, 0, 0, 0, 0, 0], sit: {}});
    o.n++; if (c.l === 'ZH') o.zh++; else o.en++; o.st[c.st || 0]++;
    const sc = (o.sit[c.c] ||= {en: 0, zh: 0}); if (c.l === 'ZH') sc.zh++; else sc.en++;
  }
  return r;
}
UI.views.kho = {
  html() {
    const wait = loadingBlock(); if (wait) return `<h1>16 mục · Kho kiến thức</h1>${wait}`;
    const s = khoState(), ts = topicStats(), all = Store.cards.size;
    const head = `<h1>16 mục · Kho kiến thức</h1><p class="mute">${all} thẻ · nạp kiến thức mới (TA ms, SCDphs, Mono, Cụm từ, Free thôi, NCD, AI conversation, TT…) → máy tự xếp vào 16 mục / 51 tình huống → vào lịch ôn L1–L4.</p>
<div class="row" style="margin:10px 0"><button class="btn" data-act="cardNew">+ Nạp kiến thức</button><button class="btn ghost" data-act="bulk">Nạp nhiều dòng</button><button class="btn ghost" data-act="xlsx">Nhập Excel</button></div>
<div class="card flat"><div class="row"><input id="kq" placeholder="Tìm nội dung, nghĩa, ghi chú…" value="${esc(s.q)}" style="flex:2;min-width:200px" autocomplete="off">
<select id="kl" style="width:auto"><option value="all">EN + 中文</option><option value="EN" ${s.l === 'EN' ? 'selected' : ''}>EN</option><option value="ZH" ${s.l === 'ZH' ? 'selected' : ''}>中文</option></select>
<select id="km" style="width:auto"><option value="all">Mọi mô-đun</option>${Object.entries(MODS).map(([k, n]) => `<option value="${k}" ${s.m === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
<select id="kst" style="width:auto"><option value="all">Mọi bậc</option>${LV_NAME.map((n, i) => `<option value="${i}" ${s.st === String(i) ? 'selected' : ''}>${n}</option>`).join('')}<option value="rd" ${s.st === 'rd' ? 'selected' : ''}>Đang phải ôn lại</option></select></div></div>`;
    if (s.t == null && !s.q && s.st === 'all' && s.m === 'all') {
      const keys = Object.keys(TOPICS).map(Number).filter(k => k !== 99 || ts[99]?.n);
      return head + `<div class="grid sec">${keys.map(k => {
        const o = ts[k] || {n: 0, en: 0, zh: 0, st: [0, 0, 0, 0, 0, 0], sit: {}};
        const sits = SITS.filter(x => x[1] === k);
        const okS = sits.filter(x => (o.sit[x[0]]?.en || 0) >= x[4] && (o.sit[x[0]]?.zh || 0) >= x[5]).length;
        return `<button class="card topic" data-act="kTopic" data-t="${k}"><div class="row"><span class="no">${k === 99 ? '?' : k}</span><b style="flex:1">${esc(TOPICS[k])}</b></div>
<p class="mute" style="margin:6px 0">${o.en} EN · ${o.zh} 中文${sits.length ? ` · ${okS}/${sits.length} tình huống đủ thẻ` : ''}</p>${stageBar(o.st, o.n)}<p class="mute" style="margin:6px 0 0">${o.st[5]} qua L4 · ${o.st[1] + o.st[2] + o.st[3] + o.st[4]} đang ôn</p></button>`;
      }).join('')}</div><div class="sec">${LEGEND}</div>`;
    }
    const q = Grade.deacc(s.q.toLowerCase());
    let list = Store.live().filter(c => (s.t == null || c.t === s.t) && (s.l === 'all' || c.l === s.l) && (s.m === 'all' || (c.m || 'kho') === s.m)
      && (s.st === 'all' || (s.st === 'rd' ? c.rd : String(c.st || 0) === s.st && !c.rd)) && (!s.sit || c.c === s.sit)
      && (!q || Grade.deacc([c.x, c.v, c.p, c.n, c.e1, c.e2, c.s].join(' ').toLowerCase()).includes(q)));
    list.sort((a, b) => (a.t - b.t) || (a.c - b.c) || a.id.localeCompare(b.id));
    const total = list.length; list = list.slice(0, s.lim);
    const sits = s.t != null ? SITS.filter(x => x[1] === s.t) : [];
    const o = s.t != null ? ts[s.t] : null;
    return head + `<div class="sec row"><button class="btn ghost sm" data-act="kAll">← 16 mục</button>${s.t != null ? `<h2 style="margin:0">${s.t}. ${esc(TOPICS[s.t] || '')}</h2><span class="sp"></span><button class="btn sm" data-act="kDrill">Ôn mục này</button><button class="btn ghost sm" data-act="kChat">Hội thoại mục này</button>` : ''}</div>
${sits.length ? `<div class="row" style="margin:10px 0"><button class="chip ${!s.sit ? 'on' : ''}" data-act="kSit" data-c="">Tất cả</button>${sits.map(x => { const sc = o?.sit[x[0]] || {en: 0, zh: 0}; const ok = sc.en >= x[4] && sc.zh >= x[5]; return `<button class="chip ${s.sit === x[0] ? 'on' : ''}" data-act="kSit" data-c="${x[0]}" title="${esc(x[3])}">${esc(x[2])} <span class="${ok ? '' : 'warn'}">${sc.en}/${sc.zh}</span></button>`; }).join('')}</div>` : ''}
${s.sit && SIT[s.sit] ? `<p class="mute">${esc(SIT[s.sit].d)}</p>` : ''}
<p class="mute">${total} thẻ${total > list.length ? ` (hiện ${list.length})` : ''}</p>
<div class="list">${list.map(c => `<button class="item" data-act="cardEdit" data-id="${esc(c.id)}"><div><div class="t">${langTag(c)} ${xHtml(c)}</div><div class="v">${esc(c.v)}${c.p ? ' · ' + esc(c.p) : ''}</div></div><div class="meta">${lvChip(c)}${c.due && c.st >= 1 && c.st <= 4 ? `<span class="chip">${fmtD(c.due)}</span>` : ''}${c.s ? `<span class="chip">${esc(c.s)}</span>` : ''}</div></button>`).join('')}</div>
${total > list.length ? '<div class="row" style="margin-top:12px"><button class="btn ghost" data-act="kMore">Xem thêm</button></div>' : ''}`;
  },
  after() {
    const s = khoState();
    let tm;
    $('#kq')?.addEventListener('input', e => { clearTimeout(tm); tm = setTimeout(() => { s.q = e.target.value; s.lim = 60; const pos = e.target.selectionStart; UI.render(true); const n = $('#kq'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {} }, 250); });
    for (const [id, k] of [['kl', 'l'], ['km', 'm'], ['kst', 'st']]) $('#' + id)?.addEventListener('change', e => { s[k] = e.target.value; s.lim = 60; UI.render(true); });
  },
};
ACT.kTopic = b => { const s = khoState(); s.t = Number(b.dataset.t); s.sit = null; s.lim = 60; UI.render(true); };
ACT.kAll = () => { const s = khoState(); Object.assign(s, {t: null, q: '', sit: null, st: 'all', m: 'all', lim: 60}); UI.render(true); };
ACT.kSit = b => { const s = khoState(); s.sit = b.dataset.c ? Number(b.dataset.c) : null; UI.render(true); };
ACT.kMore = () => { khoState().lim += 100; UI.render(true); };
ACT.kDrill = () => { const s = rvState(); s.f = {m: 'all', l: 'all', t: String(khoState().t)}; s.phase = 'setup'; location.hash = '#on-tap'; };
ACT.kChat = () => { const s = chatState(); s.t = khoState().t; s.c = null; s.phase = 'setup'; location.hash = '#hoi-thoai'; };

/* ---------- card editor ---------- */
function sitOptions(sel) {
  return Object.entries(TOPICS).map(([t, n]) => `<optgroup label="${t}. ${esc(n)}">${SITS.filter(x => String(x[1]) === t).map(x => `<option value="${x[0]}" ${Number(sel) === x[0] ? 'selected' : ''}>${x[0]} · ${esc(x[2])}</option>`).join('')}</optgroup>`).join('');
}
function cardForm(c) {
  const isNew = !c.id;
  return `<h2>${isNew ? 'Nạp kiến thức mới' : 'Sửa thẻ'}</h2>
<form data-form="card" data-id="${esc(c.id || '')}">
<label for="fx">Nội dung (EN / 中文) *</label><textarea id="fx" required style="min-height:64px">${esc(c.x || '')}</textarea>
<label for="fv">Nghĩa / Dùng khi (tiếng Việt) *</label><textarea id="fv" required style="min-height:56px">${esc(c.v || '')}</textarea>
<div class="g2"><div><label for="fp">Pinyin (tiếng Trung)</label><input id="fp" value="${esc(c.p || '')}" autocomplete="off"></div>
<div><label for="fs">Nguồn</label><input id="fs" list="srcl" value="${esc(c.s || '')}" autocomplete="off"><datalist id="srcl">${SOURCES.map(s => `<option value="${esc(s)}">`).join('')}</datalist></div></div>
<label for="fe1">Ví dụ đời sống</label><input id="fe1" value="${esc(c.e1 || '')}" autocomplete="off">
<label for="fe2">Ví dụ video · tour · MC · IELTS</label><input id="fe2" value="${esc(c.e2 || '')}" autocomplete="off">
<label for="fn">Ghi chú</label><input id="fn" value="${esc(c.n || '')}" autocomplete="off">
<div class="g2"><div><label for="fm">Mô-đun</label><select id="fm">${Object.entries(MODS).map(([k, n]) => `<option value="${k}" ${(c.m || 'kho') === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
<div><label for="fc">Mục / tình huống <span id="fcf" class="mute"></span></label><select id="fc">${sitOptions(c.c || 9901)}</select></div></div>
<p id="fdup" class="warn"></p>
<div id="fai"></div>
<div class="row" style="margin-top:14px">${AI.ok() ? '<button type="button" class="btn ghost" data-act="cardAI">AI kiểm tra & gợi ý</button>' : ''}<span class="sp"></span>
${isNew ? '' : '<button type="button" class="btn ghost" data-act="cardDel">Xoá</button><button type="button" class="btn ghost" data-act="cardReset">Học lại từ đầu</button>'}
<button type="button" class="btn ghost" data-act="close">Huỷ</button>${isNew ? '<button type="submit" class="btn ghost" name="more" value="1">Lưu & thêm tiếp</button>' : ''}<button type="submit" class="btn">Lưu</button></div>
${isNew ? '' : `<p class="mute" style="margin-top:10px">Tiến độ: ${esc(SRS.label(c))}${c.due ? ' · ôn ' + fmtD(c.due) : ''} · trượt ${c.lp || 0} lần · lịch sử: ${(c.h || []).map(h => `${fmtD(h[0])} ${h[1] === 'R' ? 'ôn lại' : h[1] === 0 ? 'học' : 'L' + h[1]} ${h[2] ? '✓' : '✗'}`).join(', ') || '—'}</p>`}
</form>`;
}
function openCard(c, presetModule) {
  UI.state.cardManual = !!c.id;
  UI.modal(cardForm(c.id ? c : {...c, m: presetModule || c.m}), sheet => {
    const upd = async () => {
      const x = $('#fx').value, v = $('#fv').value, s = $('#fs').value;
      const dup = dupOf(x, c.id); $('#fdup').textContent = dup ? `Trùng với thẻ đã có: "${dup.x}" (mục ${dup.t})` : '';
      if (UI.state.cardManual) return;
      try { await CLS.load(); } catch (e) { return; }
      const r = CLS.classify(x, v, s);
      if (r) { $('#fc').value = String(r.c); $('#fcf').textContent = `(máy gợi ý · độ chắc: ${r.cf})`; }
    };
    sheet.querySelector('#fc').addEventListener('change', () => { UI.state.cardManual = true; $('#fcf').textContent = '(chọn tay)'; });
    let tm; for (const id of ['fx', 'fv', 'fs']) sheet.querySelector('#' + id).addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(upd, 250); });
    if (!c.id && (c.x || c.v)) upd();
  });
}
ACT.cardNew = b => openCard({}, b.dataset.m);
ACT.cardEdit = b => { const c = Store.get(b.dataset.id); if (c) openCard(c); };
ACT.cardDel = async () => { const id = $('form[data-form=card]').dataset.id; if (await UI.confirm('Xoá thẻ này khỏi kho? (không hoàn tác)', 'Xoá')) { Store.remove(id); toast('Đã xoá thẻ.'); UI.render(true); } };
ACT.cardReset = async () => { const id = $('form[data-form=card]').dataset.id; const c = Store.get(id); if (c && await UI.confirm('Đưa thẻ về "Mới" để học lại từ đầu?', 'Học lại')) { Store.patch(id, {st: 0, due: '', rd: 0, ld: '', h: [...(c.h || []), [today(), 'X', 0]]}); toast('Đã đặt lại.'); UI.render(true); } };
App.on('submit:card', (f, e) => {
  const id = f.dataset.id, x = $('#fx').value.trim(), v = $('#fv').value.trim();
  if (!x || !v) return toast('Cần Nội dung và Nghĩa.');
  const dup = dupOf(x, id); if (dup && !id) return toast('Thẻ này đã có trong kho — không thêm trùng.');
  const code = Number($('#fc').value) || 9901;
  const fields = {x, v, p: $('#fp').value.trim(), s: $('#fs').value.trim(), e1: $('#fe1').value.trim(), e2: $('#fe2').value.trim(), n: $('#fn').value.trim(), m: $('#fm').value, c: code, t: topicOf(code), l: isZH(x) ? 'ZH' : 'EN'};
  if (id) { if (Store.patch(id, {...fields, cf: UI.state.cardManual ? 'Tay' : Store.get(id)?.cf || 'Tay'})) { toast('Đã lưu.'); UI.close(); UI.render(true); } return; }
  const c = newCard({...fields, cf: UI.state.cardManual ? 'Tay' : ($('#fcf').textContent.match(/độ chắc: (\S+)\)/) || [])[1] || '—'});
  if (Store.add([c])) {
    toast(`Đã lưu vào mục ${c.t} · ${SIT[c.c]?.n || 'Chưa phân loại'}.`);
    if (e.submitter?.name === 'more') { openCard({}, fields.m); } else { UI.close(); UI.render(true); }
  }
});
ACT.cardAI = async b => {
  const x = $('#fx').value.trim(), v = $('#fv').value.trim(); if (!x) return toast('Nhập nội dung trước.');
  const box = $('#fai'); box.innerHTML = '<p class="skel">AI đang kiểm tra chính tả, nghĩa, xếp mục và gợi ý…</p>'; b.disabled = true;
  const sits = SITS.map(s => `${s[0]} ${s[2]}`).join('; ');
  const p = `Bạn là trợ lý soạn thẻ học tiếng Anh/tiếng Trung cho người Việt (luyện nói phản xạ). Thẻ người học vừa nhập:
Nội dung: "${x}"
Nghĩa/dùng khi (có thể trống hoặc sai): "${v}"
Nguồn: "${$('#fs').value}"
Việc cần làm: (1) phát hiện lỗi chính tả/ngữ pháp/nghĩa sai trong nội dung hoặc nghĩa; (2) viết nghĩa tiếng Việt ngắn, đúng ngữ cảnh dùng; (3) nếu là tiếng Trung giản thể thì cho pinyin có dấu; (4) 1 ví dụ đời sống tự nhiên (kèm dịch nếu tiếng Trung); (5) chọn đúng 1 mã tình huống trong danh sách: ${sits}; (6) 2–3 cụm liên quan/đồng nghĩa/so sánh để mở rộng (ghi rõ khác biệt sắc thái).
Chỉ trả JSON: {"fixed": "nội dung đã sửa (giữ nguyên nếu đúng)", "issues": ["lỗi tìm thấy, tiếng Việt"], "meaning": "...", "pinyin": "", "example": "...", "code": 101, "why": "vì sao chọn mục này", "related": [{"x": "...", "v": "nghĩa + khác biệt"}]}`;
  try {
    const r = await AI.json(p, {modelTier: 'default'});
    const code = SIT[Number(r.code)] ? Number(r.code) : null;
    box.innerHTML = `<div class="card flat"><h3>Gợi ý của AI</h3>
${(r.issues || []).length ? `<p class="bad">${(r.issues || []).map(esc).join('<br>')}</p>` : '<p class="ok">Không thấy lỗi.</p>'}
${r.fixed && r.fixed !== x ? `<p>Sửa thành: <b>${esc(r.fixed)}</b> <button type="button" class="btn ghost sm" data-act="aiUse" data-f="fx" data-v="${esc(r.fixed)}">Dùng</button></p>` : ''}
${r.meaning ? `<p>Nghĩa: ${esc(r.meaning)} <button type="button" class="btn ghost sm" data-act="aiUse" data-f="fv" data-v="${esc(r.meaning)}">Dùng</button></p>` : ''}
${r.pinyin ? `<p>Pinyin: ${esc(r.pinyin)} <button type="button" class="btn ghost sm" data-act="aiUse" data-f="fp" data-v="${esc(r.pinyin)}">Dùng</button></p>` : ''}
${r.example ? `<p>Ví dụ: ${esc(r.example)} <button type="button" class="btn ghost sm" data-act="aiUse" data-f="fe1" data-v="${esc(r.example)}">Dùng</button></p>` : ''}
${code ? `<p>Mục gợi ý: <b>${esc(sitName(code))}</b> — ${esc(r.why || '')} <button type="button" class="btn ghost sm" data-act="aiUse" data-f="fc" data-v="${code}">Dùng</button></p>` : ''}
${(r.related || []).length ? `<p class="mute">Mở rộng / so sánh:</p>${(r.related || []).map(o => `<p>• <b>${esc(o.x)}</b> — ${esc(o.v)} <button type="button" class="btn ghost sm" data-act="aiAddRel" data-x="${esc(o.x)}" data-v="${esc(o.v)}">+ Thẻ</button></p>`).join('')}` : ''}</div>`;
  } catch (e) { box.innerHTML = `<p class="bad">${esc(AI.msg(e))}</p>`; }
  b.disabled = false;
};
ACT.aiUse = b => { const el = $('#' + b.dataset.f); if (!el) return; el.value = b.dataset.v; if (b.dataset.f === 'fc') { UI.state.cardManual = true; $('#fcf').textContent = '(AI gợi ý)'; } el.dispatchEvent(new Event('input', {bubbles: true})); b.textContent = 'Đã dùng'; b.disabled = true; };
ACT.aiAddRel = async b => {
  const x = b.dataset.x, v = b.dataset.v; if (dupOf(x)) { b.textContent = 'Đã có'; b.disabled = true; return; }
  let r = null; try { await CLS.load(); r = CLS.classify(x, v, 'Free thôi'); } catch (e) {}
  if (Store.add([newCard({x, v, s: $('#fs').value || 'Khác', m: $('#fm').value, c: r?.c || 9901, cf: r?.cf || '—'})])) { b.textContent = 'Đã thêm'; b.disabled = true; }
};

/* ---------- bulk add + Excel import ---------- */
ACT.bulk = () => {
  UI.modal(`<h2>Nạp nhiều dòng</h2><p class="mute">Mỗi dòng 1 thẻ: <b>nội dung — nghĩa</b> (dấu — , | hoặc Tab). Máy tự nhận EN/中文 và tự xếp mục; trùng sẽ bỏ qua.</p>
<form data-form="bulk"><textarea id="bt" style="min-height:200px" placeholder="I'm swamped with work — Mình ngập đầu trong công việc&#10;加油 | Cố lên"></textarea>
<div class="g2"><div><label for="bs">Nguồn</label><input id="bs" list="srcl2" value="Free thôi"><datalist id="srcl2">${SOURCES.map(s => `<option value="${esc(s)}">`).join('')}</datalist></div><div><label for="bm">Mô-đun</label><select id="bm">${Object.entries(MODS).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></div></div>
<div id="bp"></div><div class="row end" style="margin-top:12px"><button type="button" class="btn ghost" data-act="close">Huỷ</button><button type="button" class="btn ghost" data-act="bulkPrev">Xem trước</button><button class="btn">Lưu</button></div></form>`);
};
function parseLines(text, src, m) {
  const out = [], seen = new Set(), skip = [];
  for (const raw of String(text).split(/\n/)) {
    const line = raw.trim(); if (!line) continue;
    const parts = line.split(/\s+[—–-]\s+|\s*\|\s*|\t/).map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) { skip.push(line); continue; }
    const x = parts[0], v = parts.slice(1).join(' · ');
    const k = CLS.clean(x); if (!k || seen.has(k) || dupOf(x)) { skip.push(line); continue; }
    seen.add(k);
    const r = CLS.classify(x, v, src);
    out.push(newCard({x, v, s: src, m, c: r?.c || 9901, cf: r?.cf || '—'}));
  }
  return {out, skip};
}
ACT.bulkPrev = async () => {
  try { await CLS.load(); } catch (e) {}
  const {out, skip} = parseLines($('#bt').value, $('#bs').value, $('#bm').value);
  $('#bp').innerHTML = `<p class="mute">${out.length} thẻ mới · ${skip.length} dòng bỏ qua (trùng hoặc thiếu nghĩa)</p><div class="scroll"><table class="stack"><thead><tr><th>Nội dung</th><th>Nghĩa</th><th>Mục</th></tr></thead><tbody>${out.slice(0, 50).map(c => `<tr><td>${esc(c.x)}</td><td>${esc(c.v)}</td><td>${esc(sitName(c.c))} (${esc(c.cf)})</td></tr>`).join('')}</tbody></table></div>`;
};
App.on('submit:bulk', async () => {
  try { await CLS.load(); } catch (e) {}
  const {out, skip} = parseLines($('#bt').value, $('#bs').value, $('#bm').value);
  if (!out.length) return toast('Không có dòng hợp lệ (cần "nội dung — nghĩa").');
  if (Store.add(out)) { toast(`Đã nạp ${out.length} thẻ${skip.length ? `, bỏ qua ${skip.length} dòng` : ''}.`); UI.close(); UI.render(true); }
});
ACT.xlsx = () => {
  UI.modal(`<h2>Nhập từ Excel</h2><p class="mute">Chọn file .xlsx. Nếu có sheet <b>KHO</b> (Super TA v2): đọc cột B Nội dung, C Pinyin, D Nghĩa, E–F Ví dụ, G Ghi chú, H Nguồn, I Tình huống chọn tay. Sheet khác: cột 1 = nội dung, cột 2 = nghĩa. Thẻ trùng sẽ bỏ qua; tiến độ ôn đang có không bị đổi.</p>
<input type="file" id="xf" accept=".xlsx,.xls,.csv"><div id="xp" style="margin-top:12px"></div><div class="row end" style="margin-top:12px"><button class="btn ghost" data-act="close">Đóng</button><button class="btn" data-act="xlsxGo" id="xgo" disabled>Nhập</button></div>`, sheet => {
    sheet.querySelector('#xf').addEventListener('change', async e => {
      const f = e.target.files?.[0]; if (!f) return;
      const box = $('#xp'); box.innerHTML = '<p class="skel">Đang đọc file…</p>';
      try {
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
        await CLS.load();
        const wb = XLSX.read(await f.arrayBuffer(), {type: 'array'});
        const kho = wb.Sheets['KHO'], out = [], seen = new Set(); let skip = 0;
        const rows = XLSX.utils.sheet_to_json(kho || wb.Sheets[wb.SheetNames[0]], {header: 1, defval: ''});
        for (const [i, r] of rows.entries()) {
          let o;
          if (kho) { if (i < 4) continue; o = {x: r[1], p: r[2], v: r[3], e1: r[4], e2: r[5], n: r[6], s: r[7], man: r[8]}; }
          else o = {x: r[0], v: r[1]};
          o.x = plain(o.x); o.v = plain(o.v);
          if (!o.x || !o.v || /^(nội dung|content)/i.test(o.x)) { continue; }
          const k = CLS.clean(o.x); if (!k || seen.has(k) || dupOf(o.x)) { skip++; continue; }
          seen.add(k);
          const man = parseInt(String(o.man || ''), 10);
          const r2 = SIT[man] ? {c: man, cf: 'Tay'} : CLS.classify(o.x, o.v, plain(o.s));
          out.push(newCard({...o, s: plain(o.s), c: r2?.c || 9901, cf: r2?.cf || '—'}));
        }
        UI.state.xlsx = out;
        box.innerHTML = `<p><b>${out.length}</b> thẻ mới · ${skip} dòng trùng/bỏ qua.</p>`;
        $('#xgo').disabled = !out.length;
      } catch (err) { box.innerHTML = `<p class="bad">Không đọc được file: ${esc(err?.message || err)}</p>`; }
    });
  });
};
ACT.xlsxGo = () => { const out = UI.state.xlsx || []; if (out.length && Store.add(out)) { toast(`Đã nhập ${out.length} thẻ.`); UI.state.xlsx = null; UI.close(); UI.render(true); } };
function loadScript(src) {
  return new Promise((res, rej) => { if ([...document.scripts].some(s => s.src === src)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('không tải được thư viện')); document.head.append(s); });
}

/* =============================== HỘI THOẠI AI =============================== */
function chatState() { return (UI.state.chat ||= {phase: 'setup', l: 'EN', t: 1, c: null, mode: 'role'}); }
UI.views['hoi-thoai'] = {
  busy() { return chatState().phase === 'run'; },
  key() { return chatState().phase; },
  html() {
    const wait = loadingBlock(); if (wait) return `<h1>Hội thoại AI</h1>${wait}`;
    const s = chatState();
    if (!AI.ok()) return `<h1>Hội thoại AI</h1><div class="note">Cần quyền dùng Claude trong app (mở trên claude.ai, bấm cho phép khi được hỏi). ${Cap.sample === null && Cap.tried ? 'Chế độ xem này không có AI.' : ''}</div>`;
    if (s.phase === 'run' || s.phase === 'done') return Chat.html();
    const sits = SITS.filter(x => x[1] === Number(s.t));
    return `<h1>Hội thoại AI theo 16 mục</h1>
<p class="mute">AI đóng vai người đối diện trong tình huống bạn chọn, nói <b>chỉ bằng ngôn ngữ đích</b>. Mỗi lượt AI chỉ ra lỗi; nếu bạn chen tiếng Việt, AI bắt nói lại. Cuối buổi: chấm điểm, ĐẠT/CHƯA ĐẠT, lưu lỗi thành thẻ (mục 15) vào lịch L1–L4.</p>
<form data-form="chat" class="card" style="margin-top:12px">
<div class="g2"><div><label for="cl">Ngôn ngữ</label><select id="cl"><option value="EN" ${s.l === 'EN' ? 'selected' : ''}>Tiếng Anh</option><option value="ZH" ${s.l === 'ZH' ? 'selected' : ''}>Tiếng Trung (giản thể)</option></select></div>
<div><label for="cm">Kiểu luyện</label><select id="cm"><option value="role" ${s.mode === 'role' ? 'selected' : ''}>Nhập vai tình huống</option><option value="quick" ${s.mode === 'quick' ? 'selected' : ''}>Phỏng vấn phản xạ (hỏi nhanh – đáp nhanh)</option></select></div></div>
<div class="g2"><div><label for="ct">Mục</label><select id="ct">${Object.entries(TOPICS).filter(([k]) => k !== '99').map(([k, n]) => `<option value="${k}" ${String(s.t) === k ? 'selected' : ''}>${k}. ${esc(n)}</option>`).join('')}</select></div>
<div><label for="cc">Tình huống</label><select id="cc"><option value="">Ngẫu nhiên trong mục</option>${sits.map(x => `<option value="${x[0]}" ${s.c === x[0] ? 'selected' : ''}>${esc(x[2])}</option>`).join('')}</select></div></div>
<div class="row end" style="margin-top:14px"><button class="btn">Bắt đầu nói</button></div></form>
${this.history()}`;
  },
  history() {
    const list = Sessions.of('chat').slice(0, 8);
    if (!list.length) return '';
    return `<div class="card sec"><h3>Các buổi gần đây</h3><div class="hbars">${list.map(x => `<div class="hb"><span>${fmtD(x.d)} ${esc(x.l || '')}</span><span class="tr"><i style="width:${x.score || 0}%;background:${x.pass ? 'var(--ok)' : 'var(--bad)'}"></i></span><span>${x.score || 0}</span></div>`).join('')}</div></div>`;
  },
  after() {
    const s = chatState();
    $('#ct')?.addEventListener('change', e => { s.t = Number(e.target.value); s.c = null; s.l = $('#cl').value; s.mode = $('#cm').value; UI.render(true); });
    if (s.phase === 'run') { const box = $('#chatBox'); if (box) box.scrollTop = box.scrollHeight; }
  },
};
const Chat = {
  targets(s) {
    const pool = Store.live().filter(c => c.l === s.l && (s.c ? c.c === s.c : c.t === s.t) && c.t !== 16 && c.t !== 15 && (c.x || '').length < 90);
    const w = c => (c.rd ? 0 : SRS.isDue(c) ? 1 : c.st >= 1 && c.st <= 4 ? 2 : c.st === 0 ? 3 : 4);
    pool.sort((a, b) => w(a) - w(b) || Math.random() - 0.5);
    return pool.slice(0, 6).map(c => ({id: c.id, x: c.x, v: c.v}));
  },
  async start() {
    const s = chatState();
    s.l = $('#cl').value; s.mode = $('#cm').value; s.t = Number($('#ct').value);
    const sits = SITS.filter(x => x[1] === s.t);
    s.c = Number($('#cc').value) || (sits.length ? sits[Math.floor(Math.random() * sits.length)][0] : null);
    s.tg = this.targets(s); s.used = []; s.turns = []; s.fixes = []; s.mixed = 0; s.t0 = Date.now(); s.phase = 'run'; s.ev = null;
    UI.render(true);
    await this.ai(null);
  },
  prompt(s, msg) {
    const L = s.l === 'ZH' ? 'tiếng Trung giản thể (kèm pinyin)' : 'tiếng Anh';
    const sit = SIT[s.c];
    const hist = (msg != null ? s.turns.slice(0, -1) : s.turns).filter(t => !t.err).slice(-12).map(t => `${t.me ? 'Người học' : 'Bạn'}: ${t.text}`).join('\n');
    return `Bạn là bạn luyện nói ${L} cho một người Việt (mục tiêu giao tiếp tự nhiên, IELTS 7.0 / HSK 5–6). ${s.mode === 'quick' ? 'Kiểu: phỏng vấn phản xạ — mỗi lượt hỏi 1 câu ngắn, đa dạng, liên quan tình huống; không giảng giải.' : 'Kiểu: nhập vai — bạn đóng vai người phù hợp trong tình huống, nói tự nhiên như đời thật.'}
Tình huống: "${sit?.n || TOPICS[s.t]}" (${sit?.d || ''}).
Cụm mục tiêu người học nên dùng: ${s.tg.map(x => `"${x.x}" (${x.v})`).join('; ') || '(tự do)'}.
Quy tắc: chỉ nói bằng ${s.l === 'ZH' ? 'tiếng Trung' : 'tiếng Anh'}, 1–3 câu ngắn, kết thúc bằng câu hỏi hoặc gợi mở để người học nói tiếp; tạo cơ hội để họ dùng cụm mục tiêu chưa dùng. Nếu người học chen tiếng Việt hoặc nói sai ngôn ngữ: đặt "mixed": true và yêu cầu họ nói lại bằng ${s.l === 'ZH' ? 'tiếng Trung' : 'tiếng Anh'}.
${hist ? 'Hội thoại tới giờ:\n' + hist + '\n' : ''}${msg == null ? 'Hãy mở đầu cuộc hội thoại.' : `Người học vừa nói: "${msg}"`}
Chỉ trả JSON: {"reply": "câu của bạn", "py": "${s.l === 'ZH' ? 'pinyin của reply' : ''}", "vi": "dịch nghĩa ngắn", "fixes": [{"wrong": "phần sai trong câu người học", "right": "cách nói đúng/tự nhiên", "why": "giải thích ≤ 15 từ tiếng Việt"}], "used": ["các cụm mục tiêu người học đã dùng ĐÚNG trong câu vừa nói"], "mixed": false}`;
  },
  async ai(msg) {
    const s = chatState(); s.wait = true; this.paint();
    try {
      const r = await AI.json(this.prompt(s, msg), {modelTier: 'quick', cache: false});
      if (msg != null) {
        const me = s.turns[s.turns.length - 1];
        me.fixes = Array.isArray(r.fixes) ? r.fixes.filter(f => f && f.right).slice(0, 4) : [];
        me.mixed = !!r.mixed; if (r.mixed) s.mixed++;
        s.fixes.push(...me.fixes);
        for (const u of r.used || []) { const hit = s.tg.find(t => CLS.clean(t.x) === CLS.clean(u) || CLS.clean(u).includes(CLS.clean(t.x).slice(0, 12))); if (hit && !s.used.includes(hit.id)) s.used.push(hit.id); }
      }
      s.turns.push({me: false, text: String(r.reply || '…'), py: String(r.py || ''), vi: String(r.vi || '')});
      Voice.say(String(r.reply || ''), s.l === 'ZH' ? 'zh' : 'en');
    } catch (e) { s.turns.push({me: false, text: '', err: AI.msg(e)}); }
    s.wait = false; this.paint();
  },
  send() {
    const s = chatState(), el = $('#chatIn'), msg = (el?.value || '').trim();
    if (!msg || s.wait) return;
    Mic.stop();
    s.turns.push({me: true, text: msg}); el.value = '';
    this.ai(msg);
  },
  paint() { if (UI.route === 'hoi-thoai') { const y = $('#chatBox')?.scrollTop; $('#main').innerHTML = this.html(); const b = $('#chatBox'); if (b) b.scrollTop = b.scrollHeight; $('#chatIn')?.focus(); } },
  html() {
    const s = chatState(), sit = SIT[s.c], L = s.l === 'ZH' ? 'zh' : 'en';
    const tg = s.tg.map(t => `<span class="chip ${s.used.includes(t.id) ? 'on' : ''}" title="${esc(t.v)}">${s.used.includes(t.id) ? '✓ ' : ''}<span class="${L === 'zh' ? 'zh' : ''}">${esc(t.x)}</span></span>`).join(' ');
    const bubbles = s.turns.map(t => t.me
      ? `<div class="bub me">${esc(t.text)}${t.mixed ? '<div class="fx bad">Bạn chen tiếng Việt / sai ngôn ngữ — nói lại hoàn toàn bằng ngôn ngữ đích.</div>' : ''}${(t.fixes || []).map(f => `<div class="fx"><span class="bad">✗ ${esc(f.wrong)}</span> → <span class="ok">${esc(f.right)}</span><br><small>${esc(f.why)}</small></div>`).join('')}</div>`
      : t.err ? `<div class="bub"><span class="bad">${esc(t.err)}</span> <button class="btn ghost sm" data-act="chatRetry">Thử lại</button></div>`
      : `<div class="bub"><span class="${L === 'zh' ? 'zh' : ''}" style="font-size:17px">${esc(t.text)}</span>${t.py ? `<br><small>${esc(t.py)}</small>` : ''}${t.vi ? `<br><small>${esc(t.vi)}</small>` : ''}<div class="row" style="margin-top:6px">${playBtn(t.text, L)}</div></div>`).join('');
    if (s.phase === 'done') return this.doneHtml();
    return `<div class="rv"><div class="row"><h2 style="margin:0;flex:1">${esc(sit?.n || TOPICS[s.t])} · ${s.l === 'ZH' ? '中文' : 'English'}</h2><button class="btn ghost sm" data-act="chatEnd">Kết thúc & chấm điểm</button></div>
<p class="mute">Dùng được ${s.used.length}/${s.tg.length} cụm mục tiêu:</p><div class="row">${tg || '<span class="mute">Chưa có thẻ cho tình huống này — nói tự do.</span>'}</div>
<div class="chat card" id="chatBox" style="margin-top:10px">${bubbles}${s.wait ? '<div class="bub skel">Đang trả lời…</div>' : ''}</div>
<form data-form="chatSend"><div class="ansbox" style="margin-top:10px">${micBtn('chatIn', L)}<textarea id="chatIn" placeholder="Nói (micro) hoặc gõ ${s.l === 'ZH' ? 'tiếng Trung' : 'tiếng Anh'}… Enter để gửi" autocomplete="off"></textarea><button class="btn" ${s.wait ? 'disabled' : ''}>Gửi</button></div><div class="hint mute"></div></form>
<p class="mute">${s.turns.filter(t => t.me).length} lượt · nên nói ít nhất 6 lượt rồi bấm "Kết thúc & chấm điểm".</p></div>`;
  },
  async end() {
    const s = chatState(); const mine = s.turns.filter(t => t.me);
    if (mine.length < 3) return toast('Nói ít nhất 3 lượt rồi hãy chấm.');
    s.phase = 'done'; s.ev = {wait: true}; this.paint();
    const L = s.l === 'ZH' ? 'tiếng Trung' : 'tiếng Anh';
    const p = `Chấm NGHIÊM buổi luyện nói ${L} của một người Việt (mục tiêu IELTS 7.0 / HSK 5–6). Tình huống: "${SIT[s.c]?.n || ''}".
Cụm mục tiêu: ${s.tg.map(t => `"${t.x}"`).join(', ')}. Số lần chen tiếng Việt/sai ngôn ngữ: ${s.mixed}.
Hội thoại:
${s.turns.map(t => `${t.me ? 'NGƯỜI HỌC' : 'AI'}: ${t.text}`).join('\n')}
Chỉ trả JSON: {"score": 0-100, "criteria": {"fluency": 0-10, "accuracy": 0-10, "vocab": 0-10, "target": 0-10, "separation": 0-10}, "summary": "nhận xét 2–3 câu tiếng Việt", "strengths": ["..."], "errors": [{"wrong": "...", "right": "...", "why": "tiếng Việt"}], "next": ["hướng luyện tiếp theo cụ thể, tiếng Việt"], "cards": [{"x": "câu/cụm đúng nên ghi nhớ (${L})", "v": "nghĩa + lỗi đã mắc, tiếng Việt"}]}`;
    try {
      const r = await AI.json(p, {modelTier: 'default', cache: false});
      const score = clamp(Math.round(Number(r.score) || 0), 0, 100);
      const ratio = s.tg.length ? s.used.length / s.tg.length : 1;
      const pass = score >= 70 && ratio >= 0.5 && s.mixed <= 1;
      s.ev = {...r, score, pass, ratio};
      Store.saveSession({kind: 'chat', d: today(), ts: Date.now(), dur: Math.round((Date.now() - s.t0) / 1000), l: s.l, t: s.t, c: s.c, score, pass, used: s.used.length, tg: s.tg.length, mixed: s.mixed, crit: r.criteria || {}, summary: String(r.summary || '').slice(0, 600)});
    } catch (e) { s.ev = {err: AI.msg(e)}; }
    this.paint();
  },
  doneHtml() {
    const s = chatState(), r = s.ev || {};
    if (r.wait) return '<div class="rv"><h2>Đang chấm buổi hội thoại…</h2><p class="skel">AI đang đọc lại toàn bộ hội thoại.</p></div>';
    if (r.err) return `<div class="rv"><h2>Chưa chấm được</h2><p class="bad">${esc(r.err)}</p><button class="btn" data-act="chatEnd2">Chấm lại</button> <button class="btn ghost" data-act="chatNew">Buổi mới</button></div>`;
    const cr = r.criteria || {};
    const names = {fluency: 'Trôi chảy', accuracy: 'Chính xác', vocab: 'Từ vựng', target: 'Dùng cụm mục tiêu', separation: 'Tách bạch ngôn ngữ'};
    const errs = [...(r.errors || []), ...s.fixes].filter((f, i, a) => f?.right && a.findIndex(g => g.right === f.right) === i).slice(0, 12);
    const why = [];
    if (r.score < 70) why.push(`điểm ${r.score} < 70`);
    if (r.ratio < 0.5) why.push(`mới dùng ${s.used.length}/${s.tg.length} cụm mục tiêu (cần ≥ 50%)`);
    if (s.mixed > 1) why.push(`chen tiếng Việt ${s.mixed} lần`);
    return `<div class="rv"><h1>Kết quả hội thoại</h1>
<div class="row"><span class="verdict ${r.pass ? 'pass' : 'fail'}">${r.pass ? 'ĐẠT' : 'CHƯA ĐẠT'}</span><b style="font-size:28px">${r.score}/100</b></div>
${!r.pass ? `<p class="bad">Chưa đạt vì: ${esc(why.join('; '))}. Làm lại tình huống này cho đến khi đạt.</p>` : ''}
<div class="card">${r.summary ? `<h3>Nhận xét chung</h3><p>${esc(r.summary)}</p>` : ''}<div class="hbars">${Object.entries(names).map(([k, n]) => `<div class="hb"><span>${n}</span><span class="tr"><i style="width:${(Number(cr[k]) || 0) * 10}%;background:${(Number(cr[k]) || 0) >= 7 ? 'var(--ok)' : 'var(--warn)'}"></i></span><span>${Number(cr[k]) || 0}/10</span></div>`).join('')}</div></div>
${errs.length ? `<div class="card sec"><h3>Lỗi cần sửa</h3>${errs.map(f => `<p><span class="bad">✗ ${esc(f.wrong)}</span> → <b class="ok">${esc(f.right)}</b><br><small>${esc(f.why)}</small></p>`).join('')}</div>` : ''}
${(r.next || []).length ? `<div class="card sec"><h3>Hướng tiếp theo</h3>${r.next.map(x => `<p>• ${esc(x)}</p>`).join('')}</div>` : ''}
${(r.cards || []).length ? `<div class="card sec"><h3>Lưu thành thẻ ôn (mục 15 · Lỗi cần tránh → lịch L1–L4)</h3>${r.cards.map((c, i) => `<p>• <b>${esc(c.x)}</b> — ${esc(c.v)} <button class="btn ghost sm" data-act="chatCard" data-i="${i}">+ Thẻ</button></p>`).join('')}<button class="btn sm" data-act="chatCardAll">Lưu tất cả</button></div>` : ''}
<div class="row" style="margin-top:14px"><button class="btn" data-act="chatAgain">${r.pass ? 'Tình huống khác' : 'Làm lại tình huống này'}</button><button class="btn ghost" data-act="chatNew">Chọn lại</button></div></div>`;
  },
  saveCard(i) {
    const s = chatState(), c = s.ev?.cards?.[i]; if (!c?.x) return false;
    if (dupOf(c.x)) return true;
    return Store.add([newCard({x: c.x, v: c.v, s: s.l === 'ZH' ? 'AI conv TT' : 'AI conv', c: 1501, cf: 'Nguồn'})]);
  },
};
App.on('submit:chat', () => Chat.start());
App.on('submit:chatSend', () => Chat.send());
ACT.chatEnd = () => Chat.end();
ACT.chatEnd2 = () => { chatState().phase = 'run'; Chat.end(); };
ACT.chatRetry = () => { const s = chatState(); s.turns = s.turns.filter(t => !t.err); const last = s.turns[s.turns.length - 1]; Chat.ai(last?.me ? last.text : null); };
ACT.chatNew = () => { chatState().phase = 'setup'; UI.render(true); };
ACT.chatAgain = () => { const s = chatState(); s.phase = 'setup'; if (s.ev?.pass) s.c = null; UI.render(true); setTimeout(() => $('form[data-form=chat]')?.requestSubmit(), 0); };
ACT.chatCard = b => { if (Chat.saveCard(Number(b.dataset.i))) { b.textContent = 'Đã lưu'; b.disabled = true; } };
ACT.chatCardAll = b => { const s = chatState(); (s.ev?.cards || []).forEach((_, i) => Chat.saveCard(i)); b.textContent = 'Đã lưu tất cả'; b.disabled = true; $$('[data-act=chatCard]').forEach(x => { x.disabled = true; }); };
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229 && e.target?.id === 'chatIn') { e.preventDefault(); Chat.send(); }
});

/* =============================== ĐÁNH GIÁ =============================== */
UI.views['danh-gia'] = {
  html() {
    const wait = loadingBlock(); if (wait) return `<h1>Đánh giá</h1>${wait}`;
    if (!Sessions.loaded) Sessions.load();
    const t = today(), n = counts(), since = addDays(t, -30);
    const lv = {1: [0, 0], 2: [0, 0], 3: [0, 0], 4: [0, 0], R: [0, 0]}, day = {}, top = {};
    for (const c of Store.cards.values()) for (const h of c.h || []) {
      day[h[0]] = (day[h[0]] || 0) + 1;
      if (h[0] >= since && lv[h[1]]) lv[h[1]][h[2] ? 0 : 1]++;
      if (h[0] >= since && h[1] !== 0 && h[1] !== 'X') { const o = (top[c.t] ||= [0, 0]); o[h[2] ? 0 : 1]++; }
    }
    const tp = Object.values(lv).reduce((a, [p]) => a + p, 0), tf = Object.values(lv).reduce((a, [, f]) => a + f, 0);
    let streak = 0; for (let i = 0; i < 400; i++) { const d = addDays(t, -i); if (day[d] || Sessions.list.some(s => s.d === d)) streak++; else if (i) break; }
    const weeks = 18, start = addDays(t, -((weeks - 1) * 7 + new Date().getDay()));
    const cells = []; for (let i = 0; i < weeks * 7; i++) { const d = addDays(start, i); if (d > t) break; const v = (day[d] || 0) + Sessions.list.filter(s => s.d === d && s.kind !== 'srs').length * 5; cells.push(`<i title="${fmtD(d)}: ${v}" style="background:${v ? `color-mix(in srgb, var(--acc) ${clamp(20 + v * 4, 20, 100)}%, var(--panel2))` : ''}"></i>`); }
    const weak = Object.entries(top).filter(([, [p, f]]) => p + f >= 4).map(([k, [p, f]]) => [k, f / (p + f), p + f]).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const mods = Object.keys(MODS).map(m => [m, counts(c => (c.m || 'kho') === m)]).filter(([, r]) => r.all);
    return `<h1>Đánh giá trực quan</h1>
<div class="kpis"><div class="kpi"><b>${n.all}</b><span>thẻ trong kho</span></div><div class="kpi"><b>${n.all - n.st[0]}</b><span>đã học</span></div><div class="kpi"><b>${n.st[1] + n.st[2] + n.st[3] + n.st[4]}</b><span>đang ôn L1–L4</span></div><div class="kpi"><b class="ok">${n.st[5]}</b><span>qua L4 (thuộc)</span></div><div class="kpi"><b>${tp + tf ? Math.round(tp / (tp + tf) * 100) : 0}%</b><span>tỉ lệ đạt 30 ngày</span></div><div class="kpi"><b>${streak}</b><span>ngày liên tiếp</span></div></div>
<div class="g2 sec"><div class="card"><h3>Tỉ lệ đạt theo bậc (30 ngày)</h3><div class="hbars">${[1, 2, 3, 4, 'R'].map(k => { const [p, f] = lv[k]; return `<div class="hb"><span>${k === 'R' ? 'Ôn lại' : 'L' + k}</span><span class="tr"><i style="width:${p + f ? p / (p + f) * 100 : 0}%;background:${k === 'R' ? 'var(--warn)' : `var(--l${k})`}"></i></span><span>${p + f ? Math.round(p / (p + f) * 100) + '%' : '—'}</span></div>`; }).join('')}</div><p class="mute">Bậc nào dưới 80%: giảm số thẻ mới/ngày, ôn kỹ ví dụ và dùng hội thoại cho bậc đó.</p></div>
<div class="card"><h3>Phễu L0 → L4 theo mô-đun</h3><div class="crit">${mods.map(([m, r]) => `<div><div class="row"><b>${esc(MODS[m])}</b><span class="sp"></span><span class="mute">${r.all} thẻ</span></div>${stageBar(r.st, r.all)}</div>`).join('')}</div><div style="margin-top:8px">${LEGEND}</div></div></div>
<div class="card sec"><h3>Hoạt động ${weeks} tuần</h3><div class="heat">${cells.join('')}</div><p class="mute">Mỗi ô 1 ngày · đậm = ôn nhiều thẻ / có buổi IELTS–HSK–hội thoại.</p></div>
<div class="g2 sec"><div class="card"><h3>Mục yếu nhất (30 ngày)</h3>${weak.length ? `<div class="hbars">${weak.map(([k, r, tot]) => `<div class="hb"><span title="${esc(TOPICS[k] || '')}">${k}. ${esc(TOPICS[k] || '')}</span><span class="tr"><i style="width:${r * 100}%;background:var(--bad)"></i></span><span>${Math.round(r * 100)}%</span></div>`).join('')}</div><p class="mute">% số lần trượt. Mục trên 30%: luyện hội thoại mục đó + xem lại ví dụ.</p>` : '<p class="mute">Cần thêm dữ liệu ôn để phân tích.</p>'}</div>
<div class="card"><h3>Thi cử</h3>${['ielts', 'hsk'].map(k => Exam.summaryHtml(k)).join('')}</div></div>
<div class="card sec"><h3>Nhận xét của AI coach</h3><p class="mute">Gửi số liệu tổng hợp (không gửi nội dung thẻ) để AI đánh giá tuần qua và lập kế hoạch tuần tới.</p><div id="coach"></div>${AI.ok() ? '<button class="btn" data-act="coach">Phân tích & lập kế hoạch</button>' : ''}</div>`;
  },
};
ACT.coach = async b => {
  b.disabled = true; const box = $('#coach'); box.innerHTML = '<p class="skel">AI đang phân tích…</p>';
  const n = counts(), t = today(), since = addDays(t, -14), lv = {};
  for (const c of Store.cards.values()) for (const h of c.h || []) if (h[0] >= since) { const k = h[1] === 'R' ? 'R' : 'L' + h[1]; (lv[k] ||= [0, 0])[h[2] ? 0 : 1]++; }
  const ex = ['ielts', 'hsk'].map(k => ({k, phase: Store.exam[k]?.phase ?? 0, hist: Object.fromEntries(Object.entries(Store.exam[k]?.hist || {}).map(([s, a]) => [s, (a || []).slice(-5).map(x => x.v)]))}));
  const p = `Bạn là huấn luyện viên học ngôn ngữ, nói thẳng, cụ thể. Người học Việt luyện tiếng Anh (IELTS mục tiêu ${Store.settings.ieltsTarget}) và tiếng Trung (HSK ${Store.settings.hskTarget}), mỗi ngày ~20 phút/môn, ôn thẻ theo lịch L1 (+3 ngày) → L2 (+7) → L3 (+21) → L4 (+2 tháng).
Số liệu: tổng ${n.all} thẻ; mới ${n.st[0]}; L1–L4 đang ôn ${n.st[1]}/${n.st[2]}/${n.st[3]}/${n.st[4]}; đã thuộc ${n.st[5]}; đang nợ ôn lại ${n.redo}; đến hạn ${n.due}.
Kết quả ôn 14 ngày theo bậc [đạt, trượt]: ${JSON.stringify(lv)}.
Thi: ${JSON.stringify(ex)} (IELTS: band; HSK: %).
Buổi gần đây: ${JSON.stringify(Sessions.list.slice(0, 15).map(s => ({k: s.kind, sk: s.skill, d: s.d, sc: s.score ?? s.band, pass: s.pass})))}.
Chỉ trả JSON: {"verdict": "1 câu đánh giá thẳng thắn", "good": ["..."], "risks": ["..."], "plan": [{"day": "Thứ 2", "todo": "việc cụ thể ~20–40 phút"}], "rule": "1 nguyên tắc quan trọng nhất tuần tới"}`;
  try {
    const r = await AI.json(p, {modelTier: 'default', cache: false});
    box.innerHTML = `<p><b>${esc(r.verdict)}</b></p>${(r.good || []).map(x => `<p class="ok">+ ${esc(x)}</p>`).join('')}${(r.risks || []).map(x => `<p class="bad">! ${esc(x)}</p>`).join('')}<table class="stack"><thead><tr><th>Ngày</th><th>Việc</th></tr></thead><tbody>${(r.plan || []).map(x => `<tr><td>${esc(x.day)}</td><td>${esc(x.todo)}</td></tr>`).join('')}</tbody></table>${r.rule ? `<p class="note">${esc(r.rule)}</p>` : ''}`;
  } catch (e) { box.innerHTML = `<p class="bad">${esc(AI.msg(e))}</p>`; }
  b.disabled = false;
};

/* =============================== CÀI ĐẶT =============================== */
UI.views['cai-dat'] = {
  html() {
    const S = Store.settings, wait = loadingBlock();
    const caps = [['Lưu trữ', !!Cap.db && Store.loaded], ['Claude (AI)', AI.ok()], ['Google Calendar', !!Cap.mcp], ['Đọc to', Voice.can()], ['Micro trong app', !!Cap.dict], ['Tải file', !!Cap.dl]];
    return `<h1>Cài đặt</h1>${wait}
<div class="row" style="margin-bottom:12px">${caps.map(([n, ok]) => `<span class="chip"><span class="${ok ? 'ok' : 'bad'}">${ok ? '●' : '○'}</span>${esc(n)}</span>`).join('')}</div>
<form data-form="settings" class="g2">
<div class="card"><h3>Ôn tập L1–L4</h3>
<label for="sNew">Số thẻ mới mỗi ngày</label><input id="sNew" type="number" min="1" max="60" value="${S.newPerDay}">
<label for="sFail">Khi trượt (sau khi đã ôn lại đúng)</label><select id="sFail"><option value="reset" ${S.failMode === 'reset' ? 'selected' : ''}>Quay về L1 — nghiêm nhất</option><option value="back1" ${S.failMode === 'back1' ? 'selected' : ''}>Lùi 1 bậc — vẫn phải qua L4 mới thuộc</option></select>
<label for="sRef">Giới hạn phản xạ (giây; 0 = tắt)</label><input id="sRef" type="number" min="0" max="60" value="${S.reflexSec}">
<p class="mute">Bật giới hạn (vd 10 giây): trả lời đúng nhưng chậm hơn giới hạn vẫn tính là trượt.</p>
<label for="sLang">Ngôn ngữ mặc định khi ôn</label><select id="sLang"><option value="all">EN + 中文</option><option value="EN" ${S.lang === 'EN' ? 'selected' : ''}>Tiếng Anh</option><option value="ZH" ${S.lang === 'ZH' ? 'selected' : ''}>Tiếng Trung</option></select>
<label for="sRate">Tốc độ đọc (0.7 – 1.5)</label><input id="sRate" type="number" step="0.05" min="0.7" max="1.5" value="${S.rate}"></div>
<div class="card"><h3>Google Calendar</h3>
<p class="mute">Mỗi ngày có thẻ đến hạn → 1 sự kiện "Super TA · Ôn N thẻ (L1… L4…)", phần mô tả liệt kê từng thẻ. Gộp theo ngày để lịch không bị ngập hàng trăm sự kiện; ôn xong / trượt thì app tự sửa lại các ngày bị ảnh hưởng.</p>
<label class="row" style="font-weight:600"><input id="sCal" type="checkbox" style="width:auto" ${S.calOn ? 'checked' : ''}> Tự đồng bộ sau mỗi buổi ôn</label>
<div class="g2"><div><label for="sTime">Giờ nhắc</label><input id="sTime" type="time" value="${esc(S.calTime)}"></div><div><label for="sDur">Thời lượng (phút)</label><input id="sDur" type="number" min="5" max="120" value="${S.calDur}"></div></div>
<label for="sTz">Múi giờ</label><input id="sTz" value="${esc(S.tz || Cal.tz())}" autocomplete="off">
<label for="sCid">Lịch (để trống = lịch chính)</label><input id="sCid" value="${esc(S.calId)}" placeholder="primary" autocomplete="off">
<label for="sUrl">Link app (để chèn vào sự kiện)</label><input id="sUrl" value="${esc(S.appUrl)}" placeholder="https://claude.ai/…" autocomplete="off">
<div class="row" style="margin-top:12px"><button type="button" class="btn" data-act="calSync">Đồng bộ ngay</button><button type="button" class="btn ghost" data-act="calDaily">Tạo nhắc luyện thi hằng ngày</button><button type="button" class="btn ghost" data-act="calClear">Xoá sự kiện sắp tới của app</button></div>
<p class="mute">${Cal.last ? 'Lần đồng bộ cuối: ' + Cal.last.toLocaleString('vi-VN') : 'Chưa đồng bộ trong phiên này.'}${Cal.err ? ' · Lỗi: ' + esc(Cal.err.code || Cal.err.message || '') : ''}</p></div>
<div class="card"><h3>Luyện thi</h3>
<label for="sPlan">Kế hoạch mỗi ngày</label><select id="sPlan"><option value="both" ${S.plan === 'both' ? 'selected' : ''}>IELTS 20' + HSK 20'</option><option value="alt" ${S.plan === 'alt' ? 'selected' : ''}>Xen kẽ: IELTS ngày chẵn, HSK ngày lẻ</option><option value="ielts" ${S.plan === 'ielts' ? 'selected' : ''}>Chỉ IELTS</option><option value="hsk" ${S.plan === 'hsk' ? 'selected' : ''}>Chỉ HSK</option></select>
<label for="sIT">IELTS</label><select id="sIT"><option value="academic" ${S.ieltsType === 'academic' ? 'selected' : ''}>Academic</option><option value="general" ${S.ieltsType === 'general' ? 'selected' : ''}>General Training</option></select>
<label for="sIB">Mục tiêu IELTS</label><select id="sIB"><option value="7" ${Number(S.ieltsTarget) === 7 ? 'selected' : ''}>7.0</option><option value="7.5" ${Number(S.ieltsTarget) === 7.5 ? 'selected' : ''}>7.5</option></select>
<label for="sHT">Mục tiêu HSK</label><select id="sHT"><option value="5" ${Number(S.hskTarget) === 5 ? 'selected' : ''}>HSK 5</option><option value="6" ${Number(S.hskTarget) === 6 ? 'selected' : ''}>HSK 6</option></select></div>
<div class="card"><h3>Sao lưu dữ liệu</h3><p class="mute">Dữ liệu nằm trong kho riêng của bạn trên claude.ai (chỉ tài khoản bạn đọc được). Nên sao lưu file JSON định kỳ.</p>
<div class="row"><button type="button" class="btn ghost" data-act="backup">${Cap.dl ? 'Tải file sao lưu' : 'Sao chép JSON'}</button><button type="button" class="btn ghost" data-act="restore">Khôi phục từ file</button><button type="button" class="btn ghost" data-act="xlsx">Nhập Excel</button></div>
<p class="mute">${Store.cards.size} thẻ · ${Store.talks.size} bài tour/MC · ${Sessions.list.length} buổi học đã tải.</p></div>
<div class="row" style="grid-column:1/-1"><button class="btn">Lưu cài đặt</button></div>
</form>
<div class="card sec"><h3>Thông tin đề thi đang bám theo (kiểm tra 12/2026)</h3>${['ielts', 'hsk'].map(k => `<p><b>${EXAMS[k].name}</b></p>${EXAMS[k].facts.map(f => `<p class="mute">• ${esc(f)}</p>`).join('')}`).join('')}</div>`;
  },
};
App.on('submit:settings', () => {
  const num = (id, a, b, d) => { const v = Number($('#' + id).value); return Number.isFinite(v) ? clamp(v, a, b) : d; };
  Store.saveSettings({newPerDay: num('sNew', 1, 60, 10), failMode: $('#sFail').value, reflexSec: num('sRef', 0, 60, 0), lang: $('#sLang').value, rate: num('sRate', 0.7, 1.5, 1),
    calOn: $('#sCal').checked, calTime: $('#sTime').value || '20:00', calDur: num('sDur', 5, 120, 20), tz: $('#sTz').value.trim(), calId: $('#sCid').value.trim(), appUrl: /^https:\/\//.test($('#sUrl').value.trim()) ? $('#sUrl').value.trim() : '',
    plan: $('#sPlan').value, ieltsType: $('#sIT').value, ieltsTarget: Number($('#sIB').value), hskTarget: Number($('#sHT').value)}).then(() => { toast('Đã lưu cài đặt.'); if (Store.settings.calOn) Cal.sync(); });
});
ACT.calSync = () => Cal.sync(true);
ACT.calDaily = () => Cal.daily();
ACT.calClear = async () => { if (await UI.confirm('Xoá tất cả sự kiện ôn tập sắp tới mà app đã tạo trên Google Calendar?', 'Xoá')) Cal.clearAll(); };
ACT.backup = async () => {
  await Sessions.load();
  const data = JSON.stringify({app: 'super-ta', v: 1, at: new Date().toISOString(), cards: Store.live().map(c => { const o = {...c}; delete o._k; return o; }), talks: [...Store.talks.values()], settings: Store.settings, exam: Store.exam, sessions: Sessions.list});
  const name = `super-ta-${today()}.json`;
  if (Cap.dl) { try { await Cap.dl.save({filename: name, data: new Blob([data], {type: 'application/json'})}); toast('Đã tạo file sao lưu.'); return; } catch (e) { if (e?.code === 'cancelled' || e?.code === 'declined') return; } }
  try { await navigator.clipboard.writeText(data); toast('Đã sao chép JSON vào bộ nhớ tạm — dán vào file để lưu.'); } catch (e) { toast('Trình duyệt chặn sao chép.'); }
};
ACT.restore = () => {
  UI.modal(`<h2>Khôi phục</h2><p class="mute">Chọn file sao lưu .json của app. Thẻ đã có (cùng nội dung) được giữ nguyên; chỉ thêm thẻ và bài còn thiếu.</p><input type="file" id="rf" accept=".json,application/json"><div id="rp"></div><div class="row end" style="margin-top:12px"><button class="btn ghost" data-act="close">Đóng</button></div>`, sheet => {
    sheet.querySelector('#rf').addEventListener('change', async e => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        const j = JSON.parse(await f.text());
        const cards = (j.cards || []).filter(c => c?.x && c?.v && !Store.get(c.id) && !dupOf(c.x)).map(c => { const o = {...c}; delete o._k; return o; });
        if (cards.length) Store.add(cards);
        let nt = 0; for (const t of j.talks || []) if (t?.id && !Store.talks.has(t.id)) { await Store.saveTalk(t); nt++; }
        $('#rp').innerHTML = `<p class="ok">Đã khôi phục ${cards.length} thẻ, ${nt} bài.</p>`;
      } catch (err) { $('#rp').innerHTML = `<p class="bad">File không hợp lệ: ${esc(err?.message || err)}</p>`; }
    });
  });
};
