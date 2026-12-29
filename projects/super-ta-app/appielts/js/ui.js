/* ui.js — router + views: Hôm nay, Ôn thẻ, Sổ tay, Cài đặt (Lộ trình: exam.js · Đủ thi chưa?: ready.js) */
'use strict';
const ROUTES = ['hom-nay', 'ielts', 'danh-gia', 'on-tap', 'so-loi', 'so-tay', 'cai-dat'];
const ACT = {};
const UI = {
  route: 'hom-nay', state: {}, views: {}, dirty: false,
  cur() { const h = location.hash.slice(1); return ROUTES.includes(h) ? h : 'hom-nay'; },
  show(r) {
    if (r !== this.route) { try { this.views[this.route]?.leave?.(); } catch (e) { console.error(e); } }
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
  const ee = $('#navErr'), d = typeof Errbook !== 'undefined' && Course.c() ? Errbook.due().length : 0;
  if (ee) { ee.hidden = !d; ee.textContent = d; }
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
  if (Store.err === 'nouser') return `<div class="note"><b>Bạn cần đăng nhập Claude</b> để app lưu tiến độ IELTS và sổ tay riêng của bạn.</div>`;
  if (!Store.loaded) return `<p class="skel">${Store.err === 'slow' ? 'Mạng chậm — dữ liệu chưa tải xong, app vẫn đang thử kết nối…' : 'Đang tải dữ liệu…'}</p>`;
  return '';
}


/* =============================== HÔM NAY =============================== */
function directions() {
  const out = [], n = counts(), S = Store.settings, k = 'ielts', ex = Exam.ex(k), ph = Exam.phase(k);
  const C = Course.c();
  if (C?.test?.rem && !C.test.rem.done) out.push(['bad', `Kiểm tra nhỏ Unit ${C.u} chưa đạt: học bù ~5 phút rồi kiểm tra lại (không giới hạn số lần). Chưa đạt thì chưa sang bước Đánh giá.`, 'ielts']);
  else if (C?.step === 3 && C.test.tries && !C.test.pass) out.push(['warn', `Đã học bù xong — làm bài kiểm tra lại Unit ${C.u}.`, 'ielts']);
  if (C?.cp) out.push(['warn', `Bài đo định kỳ đang chờ: ${C.cp.parts.filter((p, i) => C.cp.got[i] == null).map(t => Exam.taskName(k, t)).join(', ')}.`, 'ielts']);
  if (ph === 0) out.push(['warn', `Còn ${Exam.placeMissing(k).length}/4 bài đầu vào — xong mới có lộ trình và đánh giá "Đủ thi chưa?".`, 'ielts']);
  if (n.redo) out.push(['bad', `${n.redo} thẻ đã trượt chưa ôn lại — ôn ngay đến khi đúng, rồi thẻ sẽ ${SRS.after()}.`, 'on-tap']);
  if (n.due) out.push(['warn', `${n.due} thẻ đến hạn hôm nay (L1 ${n.dueLv[1]} · L2 ${n.dueLv[2]} · L3 ${n.dueLv[3]} · L4 ${n.dueLv[4]}).`, 'on-tap']);
  if (ph && Exam.allOk(k)) out.push(['ok', Exam.gate(k).block, ph < Exam.goal(k) ? 'ielts' : 'danh-gia']);
  if (ph && Sessions.loaded) { const R = Ready.compute(); if (R.weak) out.push(['warn', R.weak.line, 'danh-gia']); }
  if (Cap.mcp && !S.calLinked) out.push(['warn', 'Chưa liên kết Google Calendar — bấm "Liên kết Google Calendar" để mỗi ngày ôn có sự kiện nhắc (L1–L4).', 'cai-dat']);
  else if (Cap.mcp && !S.calOn) out.push(['', 'Tự đồng bộ Google Calendar đang tắt — bật lại trong Cài đặt.', 'cai-dat']);
  return out.slice(0, 6);
}
function calLine() {
  const S = Store.settings;
  if (!Cap.mcp) return '<p class="mute" style="font-size:13px;margin-top:10px">Google Calendar: chỉ chạy khi mở app trong claude.ai (đã đăng nhập).</p>';
  if (!S.calLinked) return '<div class="callink"><span>Google Calendar: <b>chưa liên kết</b></span><button class="btn sm" data-act="calLink" ' + (Cal.busy ? 'disabled' : '') + '>Liên kết Google Calendar</button></div>';
  return `<p class="mute" style="font-size:13px;margin-top:10px">Google Calendar: <b style="color:#45d69f">✓ đã liên kết</b> · ${S.calOn ? `tự đồng bộ · nhắc lúc ${esc(S.calTime)}` : 'tự đồng bộ đang tắt'}${Cal.busy ? ' · đang đồng bộ…' : Cal.last ? ' · đồng bộ ' + Cal.last.toTimeString().slice(0, 5) : ''}${Cal.err ? ' · <span style="color:#ff9fb6">lỗi lần cuối</span>' : ''}</p>`;
}
UI.views['hom-nay'] = {
  html() {
    const wait = loadingBlock(), d = new Date(), title = `${WEEKDAYS[d.getDay()]}, ${fmtD(today())}`;
    if (wait) return `<h1>Hôm nay · ${esc(title)}</h1>${wait}`;
    if (!Sessions.loaded) Sessions.load();
    const k = 'ielts', n = counts(), dueAll = n.due + n.redo, tt = Course.today(), must = ['rem', 'retest', 'err', 'tk'].includes(tt.kind), done = tt.done && !must, ph = Exam.phase(k);
    if (Course.c() && !Course.packTried) Course.loadPack();
    const mins = tt.mins, rvMin = dueAll ? clamp(Math.round(dueAll * 15 / 60), 2, 15) : 0;
    const act = `${tt.attrs} ${AI.ok() ? '' : 'disabled'}`;
    const steps = [
      {done, t: done ? 'Đã xong phần bắt buộc hôm nay' : tt.n, s: done ? `Tiếp theo: ${tt.n} (~${mins} phút)` : `~${mins} phút · ${tt.why}`, btn: `<button class="btn sm" ${act}>${must ? 'Làm ngay' : 'Bắt đầu'}</button>`},
      {done: !dueAll, t: dueAll ? `Ôn ${dueAll} thẻ đến hạn` : 'Không còn thẻ đến hạn', s: n.redo ? `${n.redo} thẻ trượt phải ôn lại trước` : dueAll ? `~${rvMin} phút · trượt là ${SRS.after()}` : 'Từ mới & lỗi sai của bài hôm nay sẽ đến hạn sau 3 ngày', btn: '<button class="btn sm" data-act="go" data-to="on-tap">Ôn ngay</button>'},
    ];
    const fc = new Array(14).fill(0), t = today();
    for (const c of Store.cards.values()) if (c.st >= 1 && c.st <= 4 && c.due) { const i = Math.max(0, dDiff(t, c.due)); if (i < 14) fc[i]++; }
    const mx = Math.max(1, ...fc);
    const bySk = [1, 2, 3, 4, 99].map(s => [s, counts(c => c.t === s)]).filter(([, r]) => r.all);
    return `<h1>Hôm nay · ${esc(title)}</h1>
<section class="hero">
  <div>
    <small>${done ? 'Học tiếp (phần bắt buộc hôm nay đã xong)' : 'Bài IELTS hôm nay' + (tt.kind === 'err' ? ' · SỬA LỖI LẶP (BẮT BUỘC)' : tt.kind === 'tk' ? ' · BỔ SUNG BỘ CÔNG CỤ' : tt.kind === 'rem' ? ' · HỌC BÙ RỒI KIỂM TRA LẠI' : tt.kind === 'retest' ? ' · KIỂM TRA LẠI' : tt.kind === 'place' ? ' · đầu vào' : tt.kind === 'cp' ? ' · bài đo định kỳ' : '')}</small>
    <div class="big2" style="font-size:clamp(28px,4.6vw,44px);margin:8px 0">${esc(tt.n)}</div>
    <p class="mute">${esc(tt.why)}</p>
    ${Course.c() ? `<div class="ustrip">${CSTEPS.map((st, i) => { const C = Course.c(); return `<span class="${C.done[i] ? 'done' : i === C.step && !C.cp ? 'on' : ''}">${C.done[i] ? '✓' : i + 1}. ${esc(st.n)}</span>`; }).join('')}</div>` : ''}
    <div class="row" style="margin-top:12px"><button class="btn" ${act}>${tt.kind === 'err' ? 'Sửa lỗi ngay · ' + mins + ' phút' : tt.kind === 'tk' ? 'Học bộ công cụ · ' + mins + ' phút' : tt.kind === 'rem' ? 'Học bù ngay' : tt.kind === 'retest' ? 'Kiểm tra lại ngay' : done ? 'Học tiếp · ' + mins + ' phút' : 'Bắt đầu · ' + mins + ' phút'}</button>${done ? '<span class="chip" style="background:#45d69f;color:#06222e;border:0">✓ Đã xong phần bắt buộc</span>' : ''}</div>
    ${AI.ok() ? '' : '<p class="mute">Cần cho phép app dùng Claude để tạo đề và chấm bài.</p>'}
    ${dayMinBlock()}
    ${calLine()}
  </div>
  <div>
    <small>Kế hoạch hôm nay (~${mins + rvMin} phút)</small>
    <ol class="steps" style="margin-top:8px">${steps.map((s, i) => `<li class="${s.done ? 'done' : ''}"><span class="num">${s.done ? '✓' : i + 1}</span><span class="txt"><b>${esc(s.t)}</b><span>${esc(s.s)}</span></span>${s.done ? '' : s.btn}</li>`).join('')}</ol>
    <p class="mute" style="margin-top:10px">${ph ? `Giai đoạn ${ph} · ${esc(EXAMS.ielts.phases[ph].n)} · cổng ${Exam.fmt(k, Exam.target(k))}` : 'Chưa xong 4 bài đầu vào'} · mục tiêu ${Exam.fmt(k, Exam.goalT())}${Course.c() ? ` · Unit ${Course.c().u}: ${esc(Course.topic(Course.c().topic).n)}` : ''}</p>
  </div>
</section>
${moreHtml()}
<section class="sec g2">
  <div class="card"><div class="row"><h3 style="flex:1;margin:0">Đủ thi chưa?</h3><button class="btn ghost sm" data-act="go" data-to="danh-gia">Xem phân tích</button></div>${Sessions.loaded ? Ready.miniHtml() : '<p class="skel">Đang tổng hợp…</p>'}</div>
  <div class="card"><h3>Hướng tiếp theo</h3>${directions().map(([c, m, to]) => `<p class="row" style="align-items:flex-start;flex-wrap:nowrap"><span class="${c}" style="flex:1">${esc(m)}</span><button class="btn ghost sm" data-act="go" data-to="${to}">Mở</button></p>`).join('') || '<p class="ok">Đúng tiến độ.</p>'}</div>
</section>
<section class="sec g2">
  <div class="card"><h3>14 ngày tới: số thẻ đến hạn</h3><div class="vbars">${fc.map((v, i) => `<div class="${i ? '' : 't'}${v ? '' : ' z'}" style="height:${Math.round(v / mx * 100)}%"${v ? ` data-v="${v}"` : ''} title="${fmtD(addDays(t, i))}: ${v} thẻ"></div>`).join('')}</div><div class="axis"><span>Hôm nay</span><span>+7</span><span>+13</span></div></div>
  <div class="card"><h3>Sổ tay theo kỹ năng</h3>${bySk.length ? `<div class="crit">${bySk.map(([s, r]) => `<div><div class="row"><b>${esc(TOPICS[s])}</b><span class="sp"></span><span class="mute">${r.all} thẻ · ${r.st[5]} thuộc</span></div>${stageBar(r.st, r.all)}</div>`).join('')}</div><div style="margin-top:8px">${LEGEND}</div>` : '<p class="mute">Chưa có thẻ. Mỗi bài làm xong, lỗi sai và từ mới tự vào sổ tay (L1) và lên lịch Google Calendar.</p>'}</div>
</section>`;
  },
};

function dayMinBlock() {
  const m = Exam.minsToday(), min = Exam.dayMin();
  return `<div style="margin-top:12px"><div class="row"><small>Hôm nay: <b>${m}/${min} phút</b> tối thiểu</small><span class="sp"></span><small>${m >= min ? '✓ Đã đạt — học thêm thoải mái' : `còn ~${min - m} phút`}</small></div><div class="prog"><i style="width:${clamp(m / min * 100, 0, 100)}%"></i></div></div>`;
}
/* học thêm: làm bao nhiêu cũng được, không tạo bài nợ */
function moreHtml() {
  const k = 'ielts', ph = Exam.phase(k); if (!ph) return '';
  const ai = AI.ok(), m = Exam.minsToday(), min = Exam.dayMin(), C = Course.c(), tt = Course.today();
  const learned = Store.live().filter(c => c.st >= 1).length;
  const item = (title, sub, btn) => `<div class="more-i"><div><b>${title}</b><span class="mute">${sub}</span></div>${btn}</div>`;
  const dis = ai ? '' : 'disabled';
  return `<section class="sec card"><div class="row"><h3 style="flex:1;margin:0">Học thêm ${m >= min ? '<span class="chip lv5">đã đủ tối thiểu — học thêm thoải mái</span>' : `<span class="chip">sau khi đủ ${min} phút</span>`}</h3></div>
<p class="mute">Không tạo bài nợ, làm bao nhiêu lần cũng được. Khuyên dùng theo thứ tự: ôn chủ động thẻ vừa học → xem lại bài giảng → bước tiếp theo của unit → bước nhỏ 1 kỹ năng.</p>
<div class="more">
${item('Ôn chủ động 10 thẻ vừa học', '~4 phút · nhớ lại từ/lỗi sai từ trí nhớ, không đổi lịch ôn L1–L4', `<button class="btn sm" data-act="rvRecent" ${learned >= 4 ? '' : 'disabled'}>Bắt đầu</button>`)}
${C ? item(`Xem lại bài giảng Unit ${C.u}`, 'khung trả lời, bài mẫu, cụm từ, ngữ pháp, viết', `<button class="btn sm" data-act="coLesson" ${ai && Course.packOk(C) ? '' : 'disabled'}>Mở</button>`) : ''}
${C && tt.done && tt.kind !== 'wait' ? item(`Làm tiếp: ${esc(tt.n)}`, `~${tt.mins} phút · đã xong phần bắt buộc hôm nay, làm thêm thì unit đi nhanh hơn`, `<button class="btn sm" ${tt.attrs} ${dis}>Làm tiếp</button>`) : ''}
${item('Bước nhỏ 1 kỹ năng', 'Nghe 5 câu ~4\' · Đọc 5 câu ~5\' · Viết 1 đoạn ~7\' · Nói 2 câu ~4\'', `<div class="row">${SK.map(s => `<button class="btn ghost sm" data-act="cxStart" data-sk="${s}" ${dis}>${CSK[s]}</button>`).join('')}</div>`)}
${item('Bài đo band (đề như thi thật)', 'tính vào cổng giai đoạn và "Đủ thi chưa?"', `<button class="btn ghost sm" data-act="go" data-to="ielts">Chọn bài</button>`)}
</div>${!ai ? '<p class="mute">Bài học và chấm bài cần AI (mở app trên claude.ai).</p>' : ''}</section>`;
}
ACT.rvRecent = () => { location.hash = '#on-tap'; Review.start('recent'); };

/* =============================== ÔN TẬP =============================== */
function filterFn(f) { return c => (f.t === 'all' || String(c.t) === f.t) && (f.k === 'all' || String((c.c || 0) % 100) === f.k); }
function rvState() { return (UI.state.rv ||= {phase: 'setup', f: {t: 'all', k: 'all'}}); }
function filterControls(f, pre) {
  return `<div class="row"><select id="${pre}t" aria-label="Kỹ năng" style="width:auto"><option value="all">Mọi kỹ năng</option>${[1, 2, 3, 4, 99].map(t => `<option value="${t}" ${f.t === String(t) ? 'selected' : ''}>${esc(TOPICS[t])}</option>`).join('')}</select>
<select id="${pre}k" aria-label="Loại thẻ" style="width:auto"><option value="all">Từ vựng + lỗi sai</option>${Object.entries(KINDS).map(([k, n]) => `<option value="${k}" ${f.k === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
}
function readFilter(pre) { return {t: $('#' + pre + 't')?.value || 'all', k: $('#' + pre + 'k')?.value || 'all'}; }
UI.views['on-tap'] = {
  busy() { const s = UI.state.rv; return s && s.phase === 'run'; },
  key() { const s = UI.state.rv; return s ? s.phase + ':' + (s.i ?? '') : ''; },
  tick() { navBadge(); },
  html() {
    const wait = loadingBlock(); if (wait) return `<h1>Ôn thẻ L1–L4</h1>${wait}`;
    const s = rvState();
    if (s.phase === 'run') return Review.cardHtml();
    if (s.phase === 'done') return Review.doneHtml();
    const fn = filterFn(s.f), n = counts(fn);
    const fresh = Store.live().filter(c => c.st === 0 && fn(c)).length, learned = Store.live().filter(c => c.st >= 1 && fn(c)).length;
    return `<h1>Ôn thẻ L1–L4</h1>
<p class="mute">Mọi lỗi sai và từ mới từ bài IELTS vào thẳng <b>L1</b> → ôn sau 3 ngày → <b>L2</b> sau 7 ngày → <b>L3</b> sau 3 tuần → <b>L4</b> sau 2 tháng → <b>Thuộc</b>. Trượt bất kỳ lần nào: phải ôn lại ngay đến khi đúng, rồi thẻ ${esc(SRS.after())}. Mỗi ngày ôn đều có sự kiện trên Google Calendar.</p>
<div class="card flat" style="margin:12px 0">${filterControls(s.f, 'rf')}</div>
<div class="g2">
  <div class="card"><h2>${n.due + n.redo} thẻ đến hạn</h2><p class="mute">${n.redo ? `<b class="bad">${n.redo} thẻ trượt phải ôn lại</b> · ` : ''}L1 ${n.dueLv[1]} · L2 ${n.dueLv[2]} · L3 ${n.dueLv[3]} · L4 ${n.dueLv[4]}</p>
    <p class="mute">Lỗi sai: nói/viết lại câu đúng · Từ của Listening: nghe rồi viết đúng chính tả · Từ khác: nhìn nghĩa, nói ra tiếng Anh.</p>
    <button class="btn" data-act="rvStart" data-mode="due" ${n.due + n.redo ? '' : 'disabled'}>Ôn đến hạn</button></div>
  ${fresh ? `<div class="card"><h2>Thẻ chưa học: ${fresh}</h2><p class="mute">Thẻ khôi phục từ file sao lưu. Xem – nghe – tự nói lại được mới vào L1.</p><button class="btn" data-act="rvStart" data-mode="new">Học ${Math.min(fresh, 20)} thẻ</button></div>` : ''}
  <div class="card"><h2>Luyện tự do</h2><p class="mute">20 thẻ ngẫu nhiên đã học (${learned}). Không ảnh hưởng lịch L1–L4 — dùng để khởi động trước khi làm bài.</p>
    <button class="btn ghost" data-act="rvStart" data-mode="free" ${learned ? '' : 'disabled'}>Luyện 20 thẻ</button></div>
</div>`;
  },
  after() {
    for (const p of ['t', 'k']) $('#rf' + p)?.addEventListener('change', () => { rvState().f = readFilter('rf'); UI.render(true); });
    const s = UI.state.rv;
    if (s?.phase === 'run') { const a = $('#rvAns'); if (a && !a.readOnly && matchMedia('(pointer:fine)').matches) a.focus(); else $('#rvGo')?.focus({preventScroll: true}); }
  },
};
const noSrs = m => m === 'free' || m === 'recent';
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
      const left = 20;
      let pool = Store.live().filter(c => c.st === 0 && fn(c)).sort((a, b) => (a.t - b.t) || a.id.localeCompare(b.id));
      if (f.l === 'all') { const en = pool.filter(c => c.l !== 'ZH'), zh = pool.filter(c => c.l === 'ZH'); pool = []; while (en.length || zh.length) { if (en.length) pool.push(en.shift()); if (zh.length) pool.push(zh.shift()); } }
      const pick = pool.slice(0, Math.min(left, 20)), q = [];
      pick.forEach((c, i) => { q.push({id: c.id, step: 'show'}); if (i) q.push({id: pick[i - 1].id, step: 'test'}); });
      if (pick.length) q.push({id: pick[pick.length - 1].id, step: 'test'});
      return q;
    }
    if (mode === 'recent') return Store.live().filter(c => c.st >= 1).sort((a, b) => String(b.ld || b.ca || '').localeCompare(String(a.ld || a.ca || '')) || String(b.id).localeCompare(String(a.id))).slice(0, 10).map(c => ({id: c.id, step: 'test'}));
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
    const head = `<div class="row" style="margin-bottom:8px"><span class="chip">${{due: 'Ôn đến hạn', new: 'Học mới', free: 'Luyện tự do', recent: 'Ôn chủ động thẻ vừa học', redo: 'Ôn lại thẻ trượt'}[s.mode]}</span>${lvChip(c)}<span class="chip">${esc(TOPICS[c.t] || 'Chung')} · ${esc(SIT[c.c]?.n || '')}</span><span class="sp"></span><span class="mute">${s.i + 1}/${s.q.length}</span><button class="btn ghost sm" data-act="rvStop">Dừng</button></div><div class="prog"><i style="width:${pct}%"></i></div>`;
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
    const next = r.pass === false && !noSrs(s.mode) ? (c.st === 0 ? 'Thẻ sẽ quay lại sau vài thẻ — chưa tính là đã học.' : `Thẻ bị đánh dấu "ôn lại": sẽ hỏi lại trong buổi này đến khi đúng, sau đó ${SRS.after(Store.get(c.id) || c)}.`) : r.pass ? (noSrs(s.mode) ? 'Luyện tự do: không đổi lịch.' : c.st === 0 ? `Đã học → L1 vào ${fmtD(SRS.gap(1, today()))}.` : '') : '';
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
    if (noSrs(s.mode)) return;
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
    if (s.log.length) {
      Store.saveSession({kind: noSrs(s.mode) ? 'drill' : 'srs', mode: s.mode, d: today(), ts: Date.now(), dur: Math.round((Date.now() - s.t0) / 1000), n: s.log.length, pass, fail, learned: s.log.filter(x => x.lv === 0 && x.pass).length});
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
<div class="row" style="margin-top:14px"><button class="btn ghost" data-act="rvBack">Về màn ôn tập</button><button class="btn ghost" data-act="go" data-to="hom-nay">Về Hôm nay</button></div></div>`;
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

/* =============================== SỔ TAY =============================== */
function stState() { return (UI.state.st ||= {t: 'all', k: 'all', lv: 'all', q: '', lim: 60}); }
UI.views['so-tay'] = {
  html() {
    const wait = loadingBlock(); if (wait) return `<h1>Sổ tay IELTS</h1>${wait}`;
    const s = stState(), q = Grade.deacc(s.q.toLowerCase()), fn = filterFn(s);
    let list = Store.live().filter(c => fn(c) && (s.lv === 'all' || (s.lv === 'rd' ? c.rd : String(c.st || 0) === s.lv && !c.rd))
      && (!q || Grade.deacc([c.x, c.v, c.n, c.e1, c.s].join(' ').toLowerCase()).includes(q)));
    list.sort((a, b) => String(b.ca || '').localeCompare(String(a.ca || '')) || a.id.localeCompare(b.id));
    const total = list.length; list = list.slice(0, s.lim);
    return `<h1>Sổ tay IELTS</h1>
<p class="mute">${Store.cards.size} thẻ. Lỗi sai và từ mới của mỗi bài tự vào đây (thẳng L1, ôn sau 3 ngày) và lên Google Calendar. Bạn cũng có thể tự thêm từ/cụm gặp khi học ngoài app.</p>
<div class="row" style="margin:10px 0"><button class="btn" data-act="cardNew">+ Thêm thẻ</button></div>
<div class="card flat"><div class="row"><input id="kq" placeholder="Tìm từ, nghĩa, ghi chú…" value="${esc(s.q)}" style="flex:2;min-width:200px" autocomplete="off">
${filterControls(s, 'k')}<select id="kst" aria-label="Bậc" style="width:auto"><option value="all">Mọi bậc</option>${LV_NAME.map((n, i) => `<option value="${i}" ${s.lv === String(i) ? 'selected' : ''}>${n}</option>`).join('')}<option value="rd" ${s.lv === 'rd' ? 'selected' : ''}>Đang trượt</option></select></div></div>
<p class="mute" style="margin-top:12px">${total} thẻ${total > list.length ? ` (hiện ${list.length})` : ''}</p>
${total ? `<div class="list">${list.map(c => `<button class="item" data-act="cardEdit" data-id="${esc(c.id)}"><div><div class="t">${(c.c % 100) === 2 ? '<span class="bad">✗</span> ' : ''}${esc(c.x)}</div><div class="v">${esc(c.v)}</div></div><div class="meta">${lvChip(c)}<span class="chip">${esc(TOPICS[c.t] || 'Chung')}</span>${c.due && !c.rd && c.st >= 1 && c.st <= 4 ? `<span class="chip">ôn ${fmtD(c.due)}</span>` : ''}</div></button>`).join('')}</div>` : '<div class="note">Chưa có thẻ nào khớp. Làm bài IELTS đầu tiên — lỗi sai và từ mới sẽ tự vào đây.</div>'}
${total > list.length ? '<div class="row" style="margin-top:12px"><button class="btn ghost" data-act="kMore">Xem thêm</button></div>' : ''}
<div class="sec">${LEGEND}</div>`;
  },
  after() {
    const s = stState();
    let tm;
    $('#kq')?.addEventListener('input', e => { clearTimeout(tm); tm = setTimeout(() => { s.q = e.target.value; s.lim = 60; const pos = e.target.selectionStart; UI.render(true); const n = $('#kq'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {} }, 250); });
    for (const [id, key] of [['kt', 't'], ['kk', 'k'], ['kst', 'lv']]) $('#' + id)?.addEventListener('change', e => { s[key] = e.target.value; s.lim = 60; UI.render(true); });
  },
};
ACT.kMore = () => { stState().lim += 100; UI.render(true); };

/* ---------- card editor ---------- */
function cardForm(c) {
  const isNew = !c.id, sk = c.t || 1, kind = (c.c || 101) % 100 === 2 ? 2 : 1;
  return `<h2>${isNew ? 'Thêm thẻ' : 'Sửa thẻ'}</h2>
<form data-form="card" data-id="${esc(c.id || '')}">
<label for="fx">Tiếng Anh (từ / cụm / câu đúng) *</label><textarea id="fx" required style="min-height:60px">${esc(c.x || '')}</textarea>
<label for="fv">Nghĩa / dùng khi (tiếng Việt) * <span class="mute">— với lỗi sai: ❌ cách sai → ✅ cách đúng · lý do</span></label><textarea id="fv" required style="min-height:56px">${esc(c.v || '')}</textarea>
<div class="g2"><div><label for="fsk">Kỹ năng</label><select id="fsk">${[1, 2, 3, 4, 99].map(t => `<option value="${t}" ${sk === t ? 'selected' : ''}>${esc(TOPICS[t])}</option>`).join('')}</select></div>
<div><label for="fkd">Loại</label><select id="fkd">${Object.entries(KINDS).map(([k, n]) => `<option value="${k}" ${String(kind) === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div></div>
<label for="fe1">Ví dụ</label><input id="fe1" value="${esc(c.e1 || '')}" autocomplete="off">
<label for="fn">Ghi chú</label><input id="fn" value="${esc(c.n || '')}" autocomplete="off">
<p id="fdup" class="warn"></p>
<div class="row" style="margin-top:14px"><span class="sp"></span>
${isNew ? '' : '<button type="button" class="btn ghost" data-act="cardDel">Xoá</button><button type="button" class="btn ghost" data-act="cardReset">Học lại từ L1</button>'}
<button type="button" class="btn ghost" data-act="close">Huỷ</button><button type="submit" class="btn">${isNew ? 'Lưu (vào L1)' : 'Lưu'}</button></div>
${isNew ? '<p class="mute" style="margin-top:8px">Thẻ mới vào thẳng L1: ôn lần đầu sau 3 ngày, có trên Google Calendar.</p>' : `<p class="mute" style="margin-top:10px">Tiến độ: ${esc(SRS.label(c))}${c.due ? ' · ôn ' + fmtD(c.due) : ''} · trượt ${c.lp || 0} lần${c.s ? ' · nguồn: ' + esc(c.s) : ''}</p>`}
</form>`;
}
function openCard(c) {
  UI.modal(cardForm(c), sheet => {
    sheet.querySelector('#fx').addEventListener('input', () => { const dup = dupOf($('#fx').value, c.id); $('#fdup').textContent = dup ? `Trùng với thẻ đã có: "${dup.x}"` : ''; });
  });
}
ACT.cardNew = () => openCard({});
ACT.cardEdit = b => { const c = Store.get(b.dataset.id); if (c) openCard(c); };
ACT.cardDel = async () => { const id = $('form[data-form=card]').dataset.id; if (await UI.confirm('Xoá thẻ này khỏi sổ tay? (không hoàn tác)', 'Xoá')) { Store.remove(id); toast('Đã xoá thẻ.'); UI.close(); UI.render(true); Cal.sync(); } };
ACT.cardReset = async () => {
  const id = $('form[data-form=card]').dataset.id, c = Store.get(id);
  if (c && await UI.confirm('Đưa thẻ về L1 (ôn lại sau 3 ngày)?', 'Học lại')) { const t = today(); Store.patch(id, {st: 1, due: SRS.gap(1, t), rd: 0, fs: 0, h: [...(c.h || []), [t, 0, 1]]}); UI.close(); UI.render(true); Cal.sync(); }
};
App.on('submit:card', f => {
  const id = f.dataset.id, x = $('#fx').value.trim(), v = $('#fv').value.trim();
  if (!x || !v) return toast('Cần nội dung tiếng Anh và nghĩa.');
  if (!id && dupOf(x)) return toast('Thẻ này đã có trong sổ tay — không thêm trùng.');
  const t = Number($('#fsk').value) || 99, code = t * 100 + (Number($('#fkd').value) || 1);
  const fields = {x, v, e1: $('#fe1').value.trim(), n: $('#fn').value.trim(), c: code, t: topicOf(code)};
  if (id) { if (Store.patch(id, fields)) { toast('Đã lưu.'); UI.close(); UI.render(true); Cal.sync(); } return; }
  const c = newCard({...fields, s: 'Tự thêm'});
  if (Store.add([c])) { toast(`Đã lưu vào ${TOPICS[c.t]} · L1, ôn ngày ${fmtD(c.due)}.`); UI.close(); UI.render(true); Cal.sync(); }
});

/* =============================== CÀI ĐẶT =============================== */
UI.views['cai-dat'] = {
  html() {
    const S = Store.settings, wait = loadingBlock();
    const caps = [['Lưu trữ', !!Cap.db && Store.loaded], ['Claude (AI)', AI.ok()], ['Google Calendar', !!Cap.mcp], ['Đọc to', Voice.can()], ['Micro trong app', !!Cap.dict], ['Tải file', !!Cap.dl]];
    return `<h1>Cài đặt</h1>${wait}
<div class="row" style="margin-bottom:12px">${caps.map(([n, ok]) => `<span class="chip"><span class="${ok ? 'ok' : 'bad'}">${ok ? '●' : '○'}</span>${esc(n)}</span>`).join('')}</div>
<form data-form="settings" class="g2">
<div class="card"><h3>IELTS</h3>
<label for="sType">Loại bài thi</label><select id="sType"><option value="academic" ${S.ieltsType !== 'general' ? 'selected' : ''}>Academic</option><option value="general" ${S.ieltsType === 'general' ? 'selected' : ''}>General Training</option></select>
<label for="sTarget">Band mục tiêu (cổng giai đoạn Về đích + đánh giá "Đủ thi chưa?")</label><select id="sTarget">${[6, 6.5, 7, 7.5, 8].map(v => `<option value="${v}" ${Number(S.ieltsTarget) === v ? 'selected' : ''}>${v.toFixed(1)}</option>`).join('')}</select>
<p class="mute">Lộ trình: 4 bài đầu vào → GĐ1 cổng 5.5 → GĐ2 cổng 6.5 → GĐ3 cổng = mục tiêu. Mỗi cổng: 3 buổi gần nhất mỗi kỹ năng TB ≥ cổng, không buổi nào thấp hơn quá 0.5.</p>
<label for="sMin">Thời gian học tối thiểu mỗi ngày</label><select id="sMin">${[15, 20, 25, 30, 45, 60].map(v => `<option value="${v}" ${Exam.dayMin() === v ? 'selected' : ''}>${v} phút</option>`).join('')}</select>
<p class="mute">Chỉ là mức tối thiểu: đủ rồi vẫn học thêm thoải mái (Hôm nay › Học thêm).</p>
<div class="row" style="margin-top:8px"><button type="button" class="btn ghost sm" data-act="placeReset">Làm lại 4 bài đầu vào</button></div></div>
<div class="card"><h3>Ôn thẻ L1–L4</h3>
<label for="sFail">Khi trượt (sau khi đã ôn lại đúng)</label><select id="sFail"><option value="reset" ${S.failMode === 'reset' ? 'selected' : ''}>Quay về L1 — nghiêm nhất</option><option value="back1" ${S.failMode === 'back1' ? 'selected' : ''}>Lùi 1 bậc — vẫn phải qua L4 mới thuộc</option></select>
<label for="sRef">Giới hạn phản xạ (giây; 0 = tắt)</label><input id="sRef" type="number" min="0" max="60" value="${S.reflexSec}">
<p class="mute">Bật giới hạn (vd 10 giây): trả lời đúng nhưng chậm hơn giới hạn vẫn tính là trượt.</p>
<label for="sRate">Tốc độ đọc (0.7 – 1.5)</label><input id="sRate" type="number" step="0.05" min="0.7" max="1.5" value="${S.rate}"></div>
<div class="card"><h3>Google Calendar</h3>
<p class="mute">Mỗi ngày có thẻ đến hạn → 1 sự kiện "IELTS · Ôn N thẻ (L1… L4…)", mô tả liệt kê từng thẻ; ngày phải làm lại bài chưa đạt cũng có sự kiện. Gộp theo ngày để lịch không bị ngập; ôn xong / trượt thì app tự sửa các ngày bị ảnh hưởng.</p>
<p>${Cap.mcp ? (S.calLinked ? `<b class="ok">✓ Đã liên kết</b> <span class="mute">(từ ${esc(fmtD(S.calLinked))})</span>` : '<b class="bad">Chưa liên kết</b>') : '<span class="mute">Chỉ chạy khi mở app trong claude.ai (đã đăng nhập).</span>'}</p>
<label class="row" style="font-weight:600"><input id="sCal" type="checkbox" style="width:auto" ${S.calOn ? 'checked' : ''}> Tự đồng bộ khi mở app và sau mỗi bài / buổi ôn</label>
<div class="g2"><div><label for="sTime">Giờ nhắc</label><input id="sTime" type="time" value="${esc(S.calTime)}"></div><div><label for="sDur">Thời lượng sự kiện ôn (phút)</label><input id="sDur" type="number" min="5" max="120" value="${S.calDur}"></div></div>
<label for="sTz">Múi giờ</label><input id="sTz" value="${esc(S.tz || Cal.tz())}" autocomplete="off">
<label for="sCid">Lịch (để trống = lịch chính)</label><input id="sCid" value="${esc(S.calId)}" placeholder="primary" autocomplete="off">
<label for="sUrl">Link app (để chèn vào sự kiện)</label><input id="sUrl" value="${esc(S.appUrl)}" placeholder="https://claude.ai/…" autocomplete="off">
<div class="row" style="margin-top:12px">${S.calLinked ? '<button type="button" class="btn" data-act="calSync">Đồng bộ ngay</button>' : '<button type="button" class="btn" data-act="calLink">Liên kết Google Calendar</button>'}<button type="button" class="btn ghost" data-act="calDaily">Tạo nhắc luyện hằng ngày</button><button type="button" class="btn ghost" data-act="calClear">Xoá sự kiện sắp tới của app</button></div>
<p class="mute">${Cal.last ? 'Lần đồng bộ cuối: ' + Cal.last.toLocaleString('vi-VN') : 'Chưa đồng bộ trong phiên này.'}${Cal.err ? ' · Lỗi: ' + esc(Cal.err.code || Cal.err.message || '') : ''}</p></div>
<div class="card"><h3>Sao lưu dữ liệu</h3><p class="mute">Dữ liệu nằm trong kho riêng của bạn trên claude.ai (chỉ tài khoản bạn đọc được). Nên sao lưu file JSON định kỳ.</p>
<div class="row"><button type="button" class="btn ghost" data-act="backup">${Cap.dl ? 'Tải file sao lưu' : 'Sao chép JSON'}</button><button type="button" class="btn ghost" data-act="restore">Khôi phục từ file</button></div>
<p class="mute">${Store.cards.size} thẻ · ${Sessions.list.length} buổi đã tải.</p></div>
<div class="row" style="grid-column:1/-1"><button class="btn">Lưu cài đặt</button></div>
</form>`;
  },
};
App.on('submit:settings', () => {
  const num = (id, a, b, d) => { const v = Number($('#' + id).value); return Number.isFinite(v) ? clamp(v, a, b) : d; };
  Store.saveSettings({ieltsType: $('#sType').value === 'general' ? 'general' : 'academic', ieltsTarget: num('sTarget', 5, 9, 7), dayMin: num('sMin', 15, 60, 20), failMode: $('#sFail').value, reflexSec: num('sRef', 0, 60, 0), rate: num('sRate', 0.7, 1.5, 1),
    calOn: $('#sCal').checked, calTime: $('#sTime').value || '20:30', calDur: num('sDur', 5, 120, 10), tz: $('#sTz').value.trim(), calId: $('#sCid').value.trim(), appUrl: /^https:\/\//.test($('#sUrl').value.trim()) ? $('#sUrl').value.trim() : ''}).then(() => { toast('Đã lưu cài đặt.'); if (Store.settings.calOn) Cal.sync(); });
});
ACT.placeReset = async () => {
  if (!Store.canWrite) return toast('Dữ liệu chưa tải xong.');
  if (!(await UI.confirm('Làm lại 4 bài đầu vào? Giai đoạn hiện tại bị xoá, lịch sử điểm vẫn giữ.', 'Làm lại'))) return;
  const ex = Exam.ex('ielts'), patch = {phase: 0, place: null, redo: null, up: [...(ex.up || []), {d: today(), from: Exam.phase('ielts'), to: 0}].slice(-20)};
  Store.exam = {...Store.exam, ielts: {...ex, ...patch}};
  try { await Store.saveExam({ielts: patch}); toast('Đã đặt lại — làm 4 bài đầu vào ở Lộ trình.'); } catch (e) {}
  UI.render(true); Cal.sync();
};
ACT.calSync = () => Cal.sync(true);
ACT.calLink = () => Cal.link();
ACT.calDaily = () => Cal.daily();
ACT.calClear = async () => { if (await UI.confirm('Xoá tất cả sự kiện sắp tới mà app IELTS đã tạo trên Google Calendar?', 'Xoá')) Cal.clearAll(); };
ACT.backup = async () => {
  await Sessions.load();
  const data = JSON.stringify({app: 'super-ta-ielts', v: 1, at: new Date().toISOString(), cards: Store.live().map(c => { const o = {...c}; delete o._k; return o; }), settings: Store.settings, exam: Store.exam, sessions: Sessions.list});
  const name = `super-ta-ielts-${today()}.json`;
  if (Cap.dl) { try { await Cap.dl.save({filename: name, data: new Blob([data], {type: 'application/json'})}); toast('Đã tạo file sao lưu.'); return; } catch (e) { if (e?.code === 'cancelled' || e?.code === 'declined') return; } }
  try { await navigator.clipboard.writeText(data); toast('Đã sao chép JSON vào bộ nhớ tạm — dán vào file để lưu.'); } catch (e) { toast('Trình duyệt chặn sao chép.'); }
};
ACT.restore = () => {
  UI.modal(`<h2>Khôi phục</h2><p class="mute">Chọn file sao lưu .json của app IELTS. Thẻ đã có (cùng nội dung) được giữ nguyên; chỉ thêm thẻ còn thiếu. Tiến độ lộ trình chỉ được khôi phục khi app chưa có bài nào.</p><input type="file" id="rfile" accept=".json,application/json"><div id="rp"></div><div class="row end" style="margin-top:12px"><button class="btn ghost" data-act="close">Đóng</button></div>`, sheet => {
    sheet.querySelector('#rfile').addEventListener('change', async e => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        const j = JSON.parse(await f.text());
        const cards = (j.cards || []).filter(c => c?.x && c?.v && !Store.get(c.id) && !dupOf(c.x)).map(c => { const o = {...c, m: 'ielts'}; delete o._k; if (!SIT[o.c]) { o.c = 9901; o.t = 99; } return o; });
        if (cards.length) Store.add(cards);
        let ex = '';
        if (j.exam?.ielts && !Object.keys(Exam.ex('ielts').hist || {}).length) { Store.exam = {...Store.exam, ielts: j.exam.ielts}; await Store.saveExam({ielts: j.exam.ielts}).catch(() => {}); ex = ' và tiến độ lộ trình'; }
        $('#rp').innerHTML = `<p class="ok">Đã khôi phục ${cards.length} thẻ${ex}.</p>`;
        Cal.sync();
      } catch (err) { $('#rp').innerHTML = `<p class="bad">File không hợp lệ: ${esc(err?.message || err)}</p>`; }
    });
  });
};
