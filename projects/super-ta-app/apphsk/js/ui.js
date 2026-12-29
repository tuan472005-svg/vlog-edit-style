/* ui.js — router + Hôm nay, Lộ trình, Ôn thẻ L1–L4, Sổ tay, Cài đặt (bài đang làm: run.js · Đủ thi chưa?: ready.js) */
'use strict';
const ROUTES = ['hom-nay', 'lo-trinh', 'danh-gia', 'on-tap', 'mat-chu', 'so-tay', 'cai-dat', 'hoc'];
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
      if (this.route === 'hoc' && Run.active()) return;
      if (this.route === 'on-tap' && UI.state.rv?.phase === 'run') return;
      if (this.route === 'mat-chu' && typeof MC !== 'undefined' && MC.busy()) return;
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
ACT.say = b => { Voice.say(b.dataset.text, b.dataset.lang || 'zh'); };
ACT.stopVoice = () => Voice.stop();

function navBadge() {
  const el = $('#navDue'); if (!el) return;
  const n = counts(), k = n.due + n.redo;
  el.hidden = !k; el.textContent = k;
}
function lvChip(c) { return `<span class="chip ${SRS.cls(c)}" title="${esc(c.rd ? 'Trượt — phải ôn lại' : LV_HINT[c.st || 0])}">${esc(SRS.label(c))}</span>`; }
function stageBar(st, tot) {
  if (!tot) return '<div class="sbar"></div>';
  return `<div class="sbar" role="img" aria-label="Tiến độ">${st.map((n, i) => n ? `<i style="width:${(n / tot * 100).toFixed(2)}%;background:var(--l${i})"></i>` : '').join('')}</div>`;
}
const LEGEND = `<div class="legend">${LV_NAME.map((n, i) => `<span><i style="background:var(--l${i})"></i>${n}</span>`).join('')}</div>`;
function bar(pct, cls = '') { return `<div class="prog ${cls}"><i style="width:${clamp(pct, 0, 100)}%"></i></div>`; }
function loadingBlock() {
  if (!Cap.tried) return '<p class="skel">Đang kết nối…</p>';
  if (!Cap.db) return `<div class="note"><b>Chế độ xem thử.</b> Trang này cần mở trên claude.ai (đã đăng nhập) để lưu tiến độ, dùng AI và Google Calendar.</div>`;
  if (Store.err === 'nouser') return `<div class="note"><b>Bạn cần đăng nhập Claude</b> để app lưu tiến độ HSK và sổ từ riêng của bạn.</div>`;
  if (!Store.loaded || !Store.hskSeen) return `<p class="skel">${Store.err === 'slow' ? 'Mạng chậm — dữ liệu chưa tải xong, app vẫn đang thử kết nối…' : 'Đang tải dữ liệu…'}</p>`;
  return '';
}
function phaseLabel(ph = Plan.ph()) { return ph === 0 ? 'Giai đoạn phát âm' : ph > Plan.target() ? `Đã xong HSK${Plan.target()}` : `Đang học HSK${ph}`; }
function calLine() {
  const S = Store.settings;
  if (!Cap.mcp) return '<p class="mute" style="font-size:13px;margin-top:10px">Google Calendar: chỉ chạy khi mở app trong claude.ai (đã đăng nhập).</p>';
  if (!S.calLinked) return '<div class="callink"><span>Google Calendar: <b>chưa liên kết</b></span><button class="btn sm" data-act="calLink" ' + (Cal.busy ? 'disabled' : '') + '>Liên kết Google Calendar</button></div>';
  return `<p class="mute" style="font-size:13px;margin-top:10px">Google Calendar: <b style="color:#45d69f">✓ đã liên kết</b> · ${S.calOn ? `tự đồng bộ · nhắc lúc ${esc(S.calTime)}` : 'tự đồng bộ đang tắt'}${Cal.busy ? ' · đang đồng bộ…' : Cal.last ? ' · đồng bộ ' + Cal.last.toTimeString().slice(0, 5) : ''}${Cal.err ? ' · <span style="color:#ff9fb6">lỗi lần cuối</span>' : ''}</p>`;
}
function taskDesc(t) {
  if (!t) return '';
  if (t.redo) { const fo = (t.focus || []).slice(0, 4); return Plan.redoView(t).desc + (fo.length && t.tries ? ' Trọng tâm: ' + fo.join(' · ') : ''); }
  if (t.k === 'pin') return `Đọc hướng dẫn, nghe mẫu, rồi làm ${PIN[t.i].drill.reduce((a, x) => a + x[1], 0)} câu nghe. Cần ≥ ${PASS.pin}% để mở bài sau.`;
  if (t.k === 'pintest') return `20 câu nghe tổng hợp (thanh điệu, thanh mẫu, vận mẫu, biến điệu). Đạt ≥ ${PASS.pinTest}% thì vào HSK1.`;
  if (t.k === 'lesson') {
    const W = Words.list(t.lv), ws = W.slice(t.from, t.to), ng = ws.length ? clamp(Plan.gramDue(t.lv, t.to) - (Plan.L(t.lv).gp || 0), 0, 3) : Math.min(3, Words.gram(t.lv).length - (Plan.L(t.lv).gp || 0));
    return ws.length ? `Học ${ws.length} từ mới (${ws.slice(0, 4).map(w => w.x).join('、')}…)${ng ? ` + ${ng} điểm ngữ pháp` : ''} → luyện có hướng dẫn → luyện 4 kỹ năng → kiểm tra nhỏ (cần ≥ ${PASS.ltest}%) → đánh giá. Chưa đạt thì học bù đúng phần sai rồi kiểm tra lại.` : `Học nốt ${ng} điểm ngữ pháp của HSK${t.lv} → luyện 4 kỹ năng → kiểm tra nhỏ (cần ≥ ${PASS.ltest}%).`;
  }
  if (t.k === 'unit') return `Ôn lại ${t.to - t.from} từ của 5 bài vừa qua (tối đa 20 câu) + ngữ pháp, mỗi câu 1 lần, cần ≥ ${PASS.unit}%. Chưa đạt thì học bù đúng từ sai rồi kiểm tra lại bằng câu mới (không giới hạn số lần).`;
  if (t.k === 'mock') return `Đề thi thử rút gọn ${LEVELS[t.lv].secs.map(s => SKILL[s]).join(' · ')}, bấm giờ ${Run.mockMin(t.lv)} phút. Cần ≥ ${PASS.mock}% tổng và mỗi phần ≥ ${PASS.mockPart}% để tính 1 lần đạt (cần 2 ngày). Chưa đạt không tạo bài nợ: luyện phần yếu rồi thi lại.`;
  if (t.k === 'consol') { const g = Plan.gate(t.lv); return `Đã đạt thi thử 2 lần. Chờ các từ cuối cấp qua lần ôn đầu: ${g.firmPct}%/90%. Làm bài củng cố các từ yếu trong lúc chờ.`; }
  if (t.k === 'done') return `Bạn đã qua cổng HSK${Plan.target()}. Duy trì: ôn thẻ mỗi ngày, luyện thêm kỹ năng, xem trang "Đủ thi chưa?" trước khi đăng ký thi.`;
  if (t.k === 'loading') return Words.err ? 'Chưa tải được danh sách từ — kiểm tra mạng rồi tải lại trang.' : 'Đang tải danh sách từ…';
  return '';
}

/* =============================== HÔM NAY =============================== */
UI.views['hom-nay'] = {
  html() {
    const d = new Date(), title = `${WEEKDAYS[d.getDay()]}, ${fmtD(today())}`, wait = loadingBlock();
    if (wait) return `<h1>Hôm nay · ${esc(title)}</h1>${wait}`;
    if (!Sessions.loaded) Sessions.load();
    const ph = Plan.ph();
    if (ph >= 1 && ph <= 5 && !Words.has(ph)) Words.load(ph).catch(() => {});
    const n = counts(), due = n.due + n.redo, t = Plan.task(), why = Plan.block(t), mins = Plan.minutes(t);
    const rvMin = due ? clamp(Math.round(due * 12 / 60), 2, 20) : 0;
    const run = UI.state.run && UI.state.run.step !== 'res' ? UI.state.run : null;
    const doneToday = Sessions.list.some(s => s.d === today() && ['lesson', 'ltest', 'unit', 'mock', 'pin', 'pintest', 'skill'].includes(s.kind));
    const rv = t.redo ? Plan.redoView(t) : null;
    const steps = [
      {done: !due, t: due ? `Ôn ${due} thẻ đến hạn` : 'Không còn thẻ đến hạn', s: due ? `${n.redo ? n.redo + ' thẻ trượt phải ôn lại · ' : ''}~${rvMin} phút · làm trước bài mới` : 'Từ mới hôm nay sẽ đến hạn sau 3 ngày', btn: '<button class="btn sm" data-act="go" data-to="on-tap">Ôn ngay</button>'},
      {done: doneToday && !!why && !due, t: rv ? rv.title : Plan.taskName(t), s: rv ? `~${mins} phút · làm ngay được, không giới hạn số lần` : `~${mins} phút`, btn: ''},
      {done: !!Store.settings.calLinked, t: Store.settings.calLinked ? 'Google Calendar đã nhắc lịch ôn' : 'Liên kết Google Calendar', s: Store.settings.calLinked ? `Sự kiện "HSK · Ôn N thẻ" lúc ${Store.settings.calTime}` : 'Để mỗi ngày ôn có sự kiện nhắc', btn: Cap.mcp ? '<button class="btn sm" data-act="calLink">Liên kết</button>' : ''},
    ];
    const target = Plan.target(), learned = [...Store.cards.values()].filter(c => c.k === 'w').length, need = LEVELS[target].cum;
    const fc = Plan.forecast(), last = fc[fc.length - 1];
    return `<h1>Hôm nay · ${esc(title)}</h1>
<section class="hero">
  <div>
    <small>${esc(phaseLabel(ph))}${rv ? ' · ' + esc(rv.tag.toUpperCase()) : ''}</small>
    <div class="big2" style="font-size:clamp(26px,4.4vw,40px);margin:8px 0">${esc(rv ? rv.title : Plan.taskName(t))}</div>
    <p class="mute">${esc(taskDesc(t))}</p>
    <div class="row" style="margin-top:12px">
      ${run ? `<button class="btn" data-act="runResume">Tiếp tục: ${esc(RUN_TITLE(run))}</button>` : ''}
      ${t.k !== 'done' && t.k !== 'loading' ? `<button class="btn ${run ? 'ghost' : ''}" data-act="runStart" ${why ? 'disabled' : ''}>${rv ? esc(rv.btn) : 'Bắt đầu'} · ~${mins} phút</button>` : ''}
    </div>
    ${why ? `<p class="hint-block">${esc(why)}</p>` : ''}
    ${dayMinBlock()}
    ${calLine()}
  </div>
  <div>
    <small>Kế hoạch hôm nay (~${mins + rvMin} phút)</small>
    <ol class="steps" style="margin-top:8px">${steps.map((s, i) => `<li class="${s.done ? 'done' : ''}"><span class="num">${s.done ? '✓' : i + 1}</span><span class="txt"><b>${esc(s.t)}</b><span>${esc(s.s)}</span></span>${s.done ? '' : s.btn}</li>`).join('')}</ol>
    <p class="mute" style="margin-top:10px">Mục tiêu HSK${target}: ${learned}/${need} từ${last?.d ? ` · dự kiến xong ~${esc(fmtMonth(last.d))} nếu học đều ${Plan.N()} từ/ngày` : ''}</p>
  </div>
</section>
${guidance()}
${moreHtml()}
<section class="sec g2">
  <div class="card"><div class="row"><h3 style="flex:1;margin:0">Đủ thi chưa?</h3><button class="btn ghost sm" data-act="go" data-to="danh-gia">Xem phân tích</button></div>${Ready.miniHtml()}</div>
  <div class="card"><div class="row"><h3 style="flex:1;margin:0">Tiến độ</h3><button class="btn ghost sm" data-act="go" data-to="lo-trinh">Lộ trình</button></div>${levelMini()}</div>
</section>
<section class="sec g2">
  <div class="card"><h3>14 ngày tới: số thẻ đến hạn</h3>${dueBars()}</div>
  <div class="card"><h3>Sổ từ theo loại</h3>${kindBars()}</div>
</section>`;
  },
};
function dayMinBlock() {
  const m = Plan.minsToday(), min = Plan.dayMin();
  return `<div style="margin-top:12px"><div class="row"><small>Hôm nay: <b>${m}/${min} phút</b> tối thiểu</small><span class="sp"></span><small>${m >= min ? '✓ Đã đạt — học thêm thoải mái' : `còn ~${min - m} phút`}</small></div>${bar(m / min * 100)}</div>`;
}
/* học thêm: các bài nhỏ 3–6 phút, làm bao nhiêu cũng được */
function moreHtml() {
  const ph = Plan.ph(); if (ph < 1 || ph > 5) return '';
  const ai = AI.ok(), nw = [...Store.cards.values()].filter(c => c.k === 'w').length, m = Plan.minsToday(), min = Plan.dayMin();
  const t = Plan.task(), nextOk = t && !['done', 'loading'].includes(t.k) && !Plan.block(t);
  const item = (title, sub, btn) => `<div class="more-i"><div><b>${title}</b><span class="mute">${sub}</span></div>${btn}</div>`;
  return `<section class="sec card"><div class="row"><h3 style="flex:1;margin:0">Học thêm ${m >= min ? '<span class="chip lv5">đã đủ tối thiểu — học thêm thoải mái</span>' : `<span class="chip">sau khi đủ ${min} phút</span>`}</h3></div>
<p class="mute">Các bài nhỏ, ít câu, làm bao nhiêu lần cũng được. Thứ tự khuyên dùng: ôn chủ động từ vừa học → luyện kỹ năng yếu → bài mới tiếp theo.</p>
<div class="more">
${item('Ôn chủ động 10 từ vừa học', '~4 phút · nhớ lại từ trí nhớ, không đổi lịch ôn L1–L4', `<button class="btn sm" data-act="runDrill" ${nw >= 4 ? '' : 'disabled'}>Bắt đầu</button>`)}
${item('Học mặt chữ (kiểu Quizlet)', `${(() => { const all = MC.sets().filter(x => !x.pre && !x.weak && x.key !== 'all').flatMap(x => x.nos), t = MC.stats({nos: all}); return all.length ? `thành thạo ${t.m3}/${t.n} từ · ` : ''; })()}chữ không kèm pinyin · thẻ ghi nhớ, học, ghép thẻ, kiểm tra`, `<a class="btn sm" href="#mat-chu">Mở</a>`)}
${item('Chuỗi 4 kỹ năng', '~8 phút · Nghe, Đọc, Viết, Nói — mỗi kỹ năng 3 câu', `<button class="btn sm" data-act="runExtra" data-sk="all" ${!ai ? 'disabled' : ''}>Bắt đầu</button>`)}
${item('Luyện riêng 1 kỹ năng', '~3 phút · 5 câu', `<div class="row">${Object.entries(SKILL).map(([k, n]) => `<button class="btn ghost sm" data-act="runExtra" data-sk="${k}" ${!ai ? 'disabled' : ''}>${esc(n.split(' ')[1])}</button>`).join('')}</div>`)}
${item('Bài mới tiếp theo', nextOk ? esc(Plan.taskName(t)) : esc(Plan.block(t) || 'Chưa mở'), `<button class="btn sm" data-act="runStart" ${nextOk ? '' : 'disabled'}>Học tiếp</button>`)}
</div>${!ai ? '<p class="mute">Luyện kỹ năng thêm cần AI (mở app trên claude.ai).</p>' : ''}</section>`;
}
function fmtMonth(s) { const d = pd(s); return `tháng ${d.getMonth() + 1}/${d.getFullYear()}`; }
function guidance() {
  const r = Plan.redo(), st = Store.hsk.stuck, out = [];
  if (r && r.k === 'pintest') out.push(`<li class="bad"><b>Làm lại ${esc(Plan.taskName(r))}</b> (lần ${r.tries || 1}: ${r.v}% &lt; ${r.need}%). Nghe lại phần mẫu rồi làm đề mới — không giới hạn số lần.</li>`);
  else if (r && !r.tries) out.push(`<li class="warn"><b>Còn bước cuối của bài vừa học: ${esc(Plan.taskName(r))}.</b> Chỉ vài phút, hỏi đúng những gì vừa học. Đạt thì mở bài mới.</li>`);
  else if (r) out.push(`<li class="bad"><b>${esc(Plan.taskName(r))} chưa đạt</b> (lần ${r.tries}: ${r.v}% &lt; ${r.need}%). ${r.rem ? 'Đã học bù — giờ kiểm tra lại bằng câu mới.' : 'Học bù đúng phần sai (~3 phút) rồi kiểm tra lại bằng câu mới.'} Không giới hạn số lần; bài mới mở khi đạt.${(r.focus || []).length ? `<br><span class="mute">Phần sai: ${esc(r.focus.slice(0, 6).join(' · '))}</span>` : ''}</li>`);
  if (st && r && r.tries >= 3) out.push(`<li class="warn"><b>Đã ${st.n} lần chưa đạt.</b> Nghỉ 10–15 phút hoặc để mai (ngủ giúp nhớ), đừng làm dồn để đoán đáp án. Nếu bài nào cũng nặng, giảm số từ mới mỗi bài trong Cài đặt.</li>`);
  const n = counts();
  if (n.redo) out.push(`<li class="warn">${n.redo} thẻ đã trượt phải ôn lại đến khi đúng, rồi ${esc(SRS.after())}.</li>`);
  return out.length ? `<section class="sec card"><h3>Phương hướng</h3><ul class="dir">${out.join('')}</ul></section>` : '';
}
function levelMini() {
  const ph = Plan.ph();
  if (ph === 0) { const n = Store.hsk.pin?.n || 0; return `<p>Phát âm: <b>${n}/${PIN.length}</b> bài</p>${bar(n / PIN.length * 100)}<p class="mute">Xong 8 bài + bài kiểm tra phát âm thì vào HSK1.</p>`; }
  const rows = [];
  for (let lv = 1; lv <= Plan.target(); lv++) {
    const st = Plan.L(lv), W = LEVELS[lv].w, p = Math.round((st.ptr || 0) / W * 100);
    rows.push(`<div class="hb"><span>HSK${lv}${st.done ? ' ✓' : lv === ph ? ' ◀' : ''}</span><div class="tr"><i style="width:${p}%;background:var(--l${st.done ? 2 : 4})"></i></div><span>${st.ptr || 0}/${W}</span></div>`);
  }
  return `<div class="hbars">${rows.join('')}</div>`;
}
function dueBars() {
  const fc = new Array(14).fill(0), t = today();
  for (const c of Store.cards.values()) if (c.st >= 1 && c.st <= 4 && c.due) { const i = Math.max(0, dDiff(t, c.due)); if (i < 14) fc[i]++; }
  const mx = Math.max(1, ...fc);
  return `<div class="vbars">${fc.map((v, i) => `<div class="${i ? '' : 't'}${v ? '' : ' z'}" style="height:${Math.round(v / mx * 100)}%"${v ? ` data-v="${v}"` : ''} title="${fmtD(addDays(t, i))}: ${v} thẻ"></div>`).join('')}</div><div class="axis"><span>Hôm nay</span><span>+7</span><span>+13</span></div>`;
}
function kindBars() {
  const rows = Object.keys(KIND).map(k => [k, counts(c => c.k === k)]).filter(([, r]) => r.all);
  if (!rows.length) return '<p class="mute">Chưa có thẻ. Mỗi bài học xong, từ mới và ngữ pháp vào lịch ôn L1 (sau 3 ngày) và lên Google Calendar.</p>';
  return `<div class="crit">${rows.map(([k, r]) => `<div><div class="row"><b>${esc(KIND[k])}</b><span class="sp"></span><span class="mute">${r.all} thẻ · ${r.st[5]} thuộc</span></div>${stageBar(r.st, r.all)}</div>`).join('')}</div><div style="margin-top:8px">${LEGEND}</div>`;
}

/* =============================== LỘ TRÌNH =============================== */
UI.views['lo-trinh'] = {
  html() {
    const wait = loadingBlock(); if (wait) return `<h1>Lộ trình HSK</h1>${wait}`;
    const ph = Plan.ph(), T = Plan.target(), fc = Object.fromEntries(Plan.forecast().map(x => [x.lv, x]));
    const pinN = Store.hsk.pin?.n || 0;
    const phases = [`<li class="${ph === 0 ? 'on' : 'done'}"><b>Phát âm</b><span>${ph === 0 ? `${pinN}/${PIN.length} bài + kiểm tra` : 'xong'}</span></li>`];
    for (let lv = 1; lv <= 5; lv++) {
      const st = Plan.L(lv), cls = lv > T ? 'opt' : st.done ? 'done' : lv === ph ? 'on' : '';
      phases.push(`<li class="${cls}"><b>HSK${lv}</b><span>${LEVELS[lv].cum} từ · ${st.done ? 'xong ' + fmtD(st.done) : lv === ph ? `${st.ptr || 0}/${LEVELS[lv].w} từ mới` : lv > T ? 'ngoài mục tiêu' : fc[lv]?.d ? '~' + fmtMonth(fc[lv].d) : ''}</span></li>`);
    }
    let cur = '';
    if (ph === 0) cur = `<div class="card"><h3>Giai đoạn phát âm</h3><ol>${PIN.map((p, i) => `<li class="${i < pinN ? 'ok' : ''}">${i < pinN ? '✓ ' : ''}${esc(p.t)}</li>`).join('')}<li>Kiểm tra phát âm (≥ ${PASS.pinTest}%)</li></ol><p class="mute">Người Việt có lợi thế nhờ âm Hán Việt, nhưng thanh điệu và các cặp zh/z/j, ch/c/q, sh/s/x, -n/-ng là chỗ hay sai. Làm chắc phần này trước khi học từ.</p></div>`;
    else if (ph <= 5) {
      if (!Words.has(ph)) Words.load(ph).catch(() => {});
      const st = Plan.L(ph), W = Words.list(ph).length || LEVELS[ph].w, G = Words.gram(ph).length || LEVELS[ph].gr, g = Words.has(ph) ? Plan.gate(ph) : null;
      const mk = (st.mk || []).slice(-4);
      cur = `<div class="card"><h3>HSK${ph}: ${esc(LEVELS[ph].d)}</h3>
        <div class="hbars">
          <div class="hb"><span>Từ đã học</span><div class="tr"><i style="width:${(st.ptr || 0) / W * 100}%;background:var(--l4)"></i></div><span>${st.ptr || 0}/${W}</span></div>
          <div class="hb"><span>Ngữ pháp</span><div class="tr"><i style="width:${(st.gp || 0) / G * 100}%;background:var(--l3)"></i></div><span>${st.gp || 0}/${G}</span></div>
          ${g ? `<div class="hb"><span>Đã ôn ≥ 1 lần</span><div class="tr"><i style="width:${g.firmPct}%;background:var(--l2)"></i></div><span>${g.firmPct}%</span></div>` : ''}
        </div>
        <p class="mute">Chặng đã qua: ${st.u || 0} · Bài đã học: ${st.les || 0}${mk.length ? ' · Thi thử: ' + mk.map(m => `${fmtD(m.d)} ${m.pct}%${m.pass ? '✓' : '✗'}`).join(', ') : ''}</p>
        <h4>Cổng lên HSK${ph + 1 > T ? ' (hoàn thành mục tiêu)' : ph + 1}</h4>
        <ul class="checks">${[[g?.wordsOk, `Học hết ${W} từ và ${G} điểm ngữ pháp`], [g?.mockOk, `Thi thử đạt ≥ ${PASS.mock}% (mỗi phần ≥ ${PASS.mockPart}%) ở 2 ngày khác nhau (${g?.passDays || 0}/2)`], [g?.firmOk, `≥ 90% từ của cấp đã qua ít nhất 1 lần ôn (${g?.firmPct ?? 0}%)`], [!Plan.redo(), 'Không còn bài kiểm tra đang chờ']].map(([ok, s]) => `<li class="${ok ? 'ok' : ''}"><span class="ic">${ok ? '✓' : '✗'}</span><span>${esc(s)}</span></li>`).join('')}</ul></div>`;
    }
    const extra = ph >= 1 && ph <= 5 ? `<div class="card"><h3>Luyện thêm (không bắt buộc)</h3><p class="mute">AI soạn câu hỏi chỉ dùng từ bạn đã học. Không ảnh hưởng cổng; câu sai thành thẻ ôn.</p><div class="row"><button class="btn sm" data-act="runDrill">Ôn chủ động 10 từ</button><button class="btn sm" data-act="runExtra" data-sk="all" ${!AI.ok() ? 'disabled' : ''}>Chuỗi 4 kỹ năng</button>${Object.entries(SKILL).map(([k, n]) => `<button class="btn ghost sm" data-act="runExtra" data-sk="${k}" ${!AI.ok() ? 'disabled' : ''}>${esc(n)}</button>`).join('')}</div></div>` : '';
    return `<h1>Lộ trình HSK</h1>
<p class="mute">Mục tiêu: HSK${T} (đề cương HSK 3.0, ${LEVELS[T].cum} từ). ${Plan.N()} từ mới/bài, tối thiểu ${Plan.dayMin()} phút/ngày, học thêm không giới hạn. ${(() => { const p = Plan.pace14(); return p ? `14 ngày qua: trung bình ${p.toFixed(1)} từ/ngày.` : ''; })()}</p>
<ul class="phases">${phases.join('')}</ul>
<div class="g2">${cur}
<div class="card"><h3>Nguyên tắc</h3><ul class="dir">
<li>Mỗi ngày: <b>ôn hết thẻ đến hạn trước</b>, rồi mới được học bài mới. Tối thiểu ${Plan.dayMin()} phút; học thêm bao nhiêu bài cũng được.</li>
<li>Bài nào chưa đạt thì <b>làm lại ngay trong ngày</b>, bao nhiêu lần cũng được (câu hỏi mới mỗi lần), đạt mới sang bài sau.</li>
<li>Bài mới chia thành các bước nhỏ: học 4 từ → kiểm tra 4 từ → 4 từ tiếp → kiểm tra → vòng tổng hợp → ngữ pháp → Nghe, Đọc, Viết, Nói mỗi kỹ năng 3 câu (cần tổng ≥ ${PASS.skill}%, không kỹ năng nào dưới 60%).</li>
<li>Cơ sở: chia nhỏ theo giới hạn trí nhớ làm việc (~4 mục), kiểm tra để nhớ (truy xuất chủ động), hỏi lại cách quãng trong buổi, đan xen kỹ năng, lặp lại giãn cách L1–L4.</li>
<li>Cứ ${Plan.unitSize} bài có 1 <b>kiểm tra chặng</b> (≥ ${PASS.unit}%). Chưa đạt: ôn các từ sai rồi làm lại ngay (không giới hạn số lần), bài mới bị khoá đến khi đạt.</li>
<li>Học hết cấp: <b>thi thử</b> bấm giờ. Trượt thì thi lại ngay được. Lên cấp khi đạt 2 lần ở 2 ngày khác nhau (đo trí nhớ lâu) và ≥ 90% từ đã ôn qua 1 lần.</li>
<li>Mọi từ, ngữ pháp, chữ viết tay, lỗi sai đều vào lịch ôn L1 (3 ngày) → L2 (7 ngày) → L3 (3 tuần) → L4 (2 tháng). Trượt thì ôn lại ngay rồi ${esc(SRS.after())}.</li>
</ul></div>
${extra}
<div class="card"><h3>Kỳ thi HSK 3.0</h3><ul>${FACTS.map(f => `<li>${esc(f)}</li>`).join('')}</ul><p class="mute src">Nguồn dữ liệu: ${SOURCES.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p></div>
</div>`;
  },
};

/* =============================== ÔN THẺ =============================== */
function rvState() { return (UI.state.rv ||= {phase: 'setup', k: 'all'}); }
const RV_MODES = {1: ['mean', 'py'], 2: ['hear', 'py'], 3: ['recall'], 4: ['recall', 'hear']};
const Review = {
  queue(k) {
    const t = today(), arr = [...Store.cards.values()].filter(c => (k === 'all' || c.k === k) && SRS.isDue(c, t));
    arr.sort((a, b) => (b.rd || 0) - (a.rd || 0) || (a.due || '').localeCompare(b.due || '') || (a.st || 0) - (b.st || 0));
    return arr.map(c => c.id);
  },
  async start() {
    const s = rvState(), ids = this.queue(s.k);
    if (!ids.length) { toast('Không có thẻ đến hạn.'); return; }
    const lvs = [...new Set(ids.map(id => Store.get(id)?.lv).filter(Boolean))];
    s.phase = 'load'; UI.render(true);
    try { await Words.need(lvs); await Promise.all(lvs.map(lv => Gram.load(lv))); }
    catch (e) { toast('Chưa tải được danh sách từ — thử lại.'); s.phase = 'setup'; UI.render(true); return; }
    Object.assign(s, {phase: 'run', ids, i: 0, ok: 0, fail: 0, again: {}, done: [], failed: [], t0: Date.now()});
    this.prep(); UI.render(true);
  },
  card() { const s = rvState(); return Store.get(s.ids[s.i]); },
  /* các câu kiểm tra cho 1 thẻ */
  prep() {
    const s = rvState(), c = this.card(); if (!c) return;
    s.relearn = !!c.rd; s.hw = null;
    let items = [];
    if (c.k === 'w') {
      const w = Words.get(Number(c.id.slice(1))) || {no: 0, id: c.id, x: c.x, p: c.p, hv: c.hv, v: c.v, pos: c.pos, n: c.n || '', lv: c.lv};
      if (c.v && w.v !== c.v) w.v = c.v;
      const modes = c.rd ? ['mean', 'hear', 'py'] : RV_MODES[c.st] || ['mean'];
      const pool = Words.list(c.lv).length ? Words.list(c.lv) : [];
      items = modes.map(m => m === 'py' && !PY.toneOpts(w) ? null : wordItem(w, m, pool)).filter(Boolean);
    } else if (c.k === 'g') {
      const it = shuffle(Gram.items(c.lv, Number(c.id.slice(1))))[0];
      items = it ? [it] : [];
    } else if (c.k === 'e') {
      try { const it = JSON.parse(c.it || 'null'); if (it) items = [{...it, words: it.words ? shuffle(it.words) : it.words}]; } catch (e) { items = []; }
    }
    s.self = !items.length && c.k !== 'h';
    s.q = items.length ? Q.make(items, 'test') : null;
    s.show = false;
  },
  apply(pass) {
    const s = rvState(), c = this.card(); if (!c) return;
    Store.patch(c.id, pass ? SRS.pass(c) : SRS.fail(c));
    if (pass) { s.ok++; s.done.push(c.id); }
    else { s.fail++; s.failed.push(c.id); if ((s.again[c.id] || 0) < 3) { s.again[c.id] = (s.again[c.id] || 0) + 1; s.ids.push(c.id); } }
    s.i++;
    if (s.i >= s.ids.length) this.finish(); else this.prep();
    UI.render(true);
  },
  /* hết các câu của 1 thẻ: đúng tất cả mới qua */
  cardDone(q) { const s = rvState(); s.seenInfo = false; this.apply(Q.right(q) === Q.total(q)); },
  finish() {
    const s = rvState(); s.phase = 'done';
    Store.saveSession({kind: 'review', n: s.ok + s.fail, ok: s.ok, fail: s.fail, sec: clamp(Math.round((Date.now() - (s.t0 || Date.now())) / 1000), 0, 3600), ts: Date.now(), d: today()});
    Cal.sync();
    setTimeout(() => Plan.checkLevelUp().catch(() => {}), 1500);
  },
};
UI.views['on-tap'] = {
  key() { const s = rvState(); return s.phase + (s.i ?? ''); },
  html() {
    const wait = loadingBlock(); if (wait) return `<h1>Ôn thẻ L1–L4</h1>${wait}`;
    const s = rvState();
    if (s.phase === 'load') return '<h1>Ôn thẻ L1–L4</h1><p class="skel">Đang chuẩn bị…</p>';
    if (s.phase === 'run') return this.runHtml(s);
    if (s.phase === 'done') return `<h1>Xong buổi ôn</h1><div class="card"><p>Đúng: <b class="ok">${s.ok}</b> · Trượt: <b class="bad">${s.fail}</b></p>${s.failed.length ? `<p class="mute">Thẻ trượt đã được ôn lại trong buổi; lần tới chúng ${esc(SRS.after())}: <span class="zh">${esc([...new Set(s.failed)].map(id => Store.get(id)?.x).filter(Boolean).join('、'))}</span></p>` : ''}<div class="row end"><button class="btn ghost" data-act="rvBack">Về Ôn thẻ</button><a href="#hom-nay" class="btn">Về Hôm nay</a></div></div>`;
    const n = counts(), byK = Object.keys(KIND).map(k => [k, counts(c => c.k === k)]);
    const qn = Review.queue(s.k).length;
    return `<h1>Ôn thẻ L1–L4</h1>
<div class="kpis"><div class="kpi"><b>${n.due + n.redo}</b><span>đến hạn hôm nay</span></div><div class="kpi"><b class="bad">${n.redo}</b><span>trượt, phải ôn lại</span></div><div class="kpi"><b>${n.all}</b><span>tổng số thẻ</span></div><div class="kpi"><b>${n.st[5]}</b><span>đã thuộc (qua L4)</span></div></div>
<div class="card sec"><div class="tabs">${[['all', 'Tất cả'], ...Object.entries(KIND)].map(([k, nm]) => `<button class="chip ${s.k === k ? 'on' : ''}" data-act="rvKind" data-k="${k}">${esc(nm)}${k !== 'all' ? ` · ${byK.find(x => x[0] === k)[1].due + byK.find(x => x[0] === k)[1].redo}` : ''}</button>`).join('')}</div>
<p class="mute">L1: chữ → nghĩa + thanh điệu · L2: nghe → chữ + thanh điệu · L3: nghĩa → chữ · L4: nghĩa → chữ + nghe. Viết tay: viết từ trí nhớ rồi tự đối chiếu. Sai một câu là trượt thẻ: ôn lại ngay trong buổi, rồi thẻ ${esc(SRS.after())}.</p>
<button class="btn" data-act="rvStart" ${qn ? '' : 'disabled'}>${qn ? `Bắt đầu ôn ${qn} thẻ` : 'Không có thẻ đến hạn'}</button></div>
<div class="card sec"><h3>Theo loại</h3>${kindBars()}</div>`;
  },
  runHtml(s) {
    const c = Review.card(); if (!c) return '<p class="skel">…</p>';
    const head = `<div class="row"><span class="chip">${s.i + 1}/${s.ids.length}</span>${lvChip(c)}<span class="chip">${esc(KIND[c.k])}${c.lv ? ' · HSK' + c.lv : ''}</span><span class="sp"></span><button class="btn ghost sm" data-act="rvStop">Dừng</button></div>`;
    const relearn = s.relearn && c.k === 'w' && !s.q?.i && !s.q?.ans && !s.seenInfo ? `<div class="card learn"><div class="mute">Học lại (thẻ trượt)</div><div class="big zh nopy">${esc(c.x)}</div><div class="pyl">${esc(c.p)} ${playBtn(c.x, 'zh', 'Nghe')}</div><div>Hán Việt: <b>${esc(c.hv || '')}</b></div><div class="mean">${esc(c.v)}</div>${c.ex ? `<div class="exbox"><span class="zh" data-py="${esc(c.ex[1])}">${esc(c.ex[0])}</span><div>${esc(c.ex[2])}</div></div>` : ''}<div class="row end"><button class="btn" data-act="rvInfoOk">Đã nhớ, kiểm tra ›</button></div></div>` : '';
    if (relearn) return `<div class="rv">${head}${relearn}</div>`;
    if (c.k === 'h') return `<div class="rv">${head}${hwHtml(c, s)}</div>`;
    if (s.self) return `<div class="rv">${head}<div class="card"><h3 class="zh">${esc(c.x)}</h3><p class="mute">Nhớ lại: dùng khi nào, công thức, đặt 1 câu ví dụ trong đầu.</p>${s.show ? `<p><b>${esc(c.v || '')}</b></p><div class="row"><button class="btn ghost" data-act="rvSelf" data-v="0">Chưa nhớ</button><button class="btn" data-act="rvSelf" data-v="1">Nhớ rõ</button></div>` : '<button class="btn" data-act="rvShow">Xem gợi ý</button>'}</div></div>`;
    return `<div class="rv">${head}${qHtml(s.q)}</div>`;
  },
  after() {
    const s = rvState();
    if (s.phase === 'run') { qAfter(s.q); if (Review.card()?.k === 'h') hwBind(); }
  },
  /* rời trang sau khi xong buổi ôn → lần sau mở lại thấy trang bắt đầu (có thể đã có thẻ mới đến hạn) */
  leave() { const s = rvState(); if (s.phase === 'done') UI.state.rv = {phase: 'setup', k: s.k}; Voice.stop(); },
};
/* luyện viết tay: vẽ bằng ngón tay / chuột, tự đối chiếu */
function hwHtml(c, s) {
  /* không để lộ chữ cần viết: che chữ đó trong từ gợi ý */
  const hint = c.w ? `Từ: <span class="zh big2">${esc([...c.w].map(ch => ch === c.x ? '＿' : ch).join(''))}</span> <b>${esc(c.wp || '')}</b> — ${esc(String(c.v || '').replace(/^trong [^:]*:\s*/, ''))}` : esc(String(c.v || '').split(c.x).join('＿'));
  return `<div class="card nopy"><p>Viết chữ có âm <b>${esc(c.p || '')}</b> ${playBtn(c.x, 'zh', 'Nghe')}</p><p class="mute">${hint}</p>
    <canvas id="hwc" class="hwc" width="600" height="600" aria-label="Ô viết chữ"></canvas>
    <div class="row"><button class="btn ghost sm" data-act="hwClear">Xoá</button><span class="sp"></span>${s.show ? '' : '<button class="btn" data-act="rvShow">Xem đáp án</button>'}</div>
    ${s.show ? `<div class="row" style="align-items:center;margin-top:10px"><span class="big zh">${esc(c.x)}</span><span class="mute">So từng nét: thiếu/thừa nét hoặc sai bộ là chưa đúng.</span></div><div class="row end"><button class="btn ghost" data-act="rvSelf" data-v="0">Viết sai</button><button class="btn" data-act="rvSelf" data-v="1">Viết đúng</button></div>` : ''}</div>`;
}
function hwBind() {
  const cv = $('#hwc'); if (!cv) return;
  const g = cv.getContext('2d'); let on = false;
  g.lineWidth = 18; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = getComputedStyle(document.body).color;
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.onpointerdown = e => { on = true; cv.setPointerCapture(e.pointerId); const [x, y] = pt(e); g.beginPath(); g.moveTo(x, y); e.preventDefault(); };
  cv.onpointermove = e => { if (!on) return; const [x, y] = pt(e); g.lineTo(x, y); g.stroke(); e.preventDefault(); };
  cv.onpointerup = cv.onpointercancel = () => { on = false; };
}
ACT.hwClear = () => { const cv = $('#hwc'); cv?.getContext('2d').clearRect(0, 0, cv.width, cv.height); };
ACT.rvKind = b => { rvState().k = b.dataset.k; UI.render(true); };
ACT.rvStart = () => Review.start();
ACT.rvShow = () => { rvState().show = true; UI.render(true); };
ACT.rvInfoOk = () => { const s = rvState(); s.seenInfo = true; UI.render(true); };
ACT.rvSelf = b => { const s = rvState(); s.seenInfo = false; Review.apply(b.dataset.v === '1'); };
ACT.rvBack = () => { UI.state.rv = {phase: 'setup', k: rvState().k}; UI.render(true); };
ACT.rvStop = async () => { if (await UI.confirm('Dừng buổi ôn? Thẻ đã chấm vẫn được lưu; thẻ trượt vẫn phải ôn lại.', 'Dừng')) { Voice.stop(); Review.finish(); UI.render(true); } };
/* =============================== SỔ TỪ =============================== */
function stState() { return (UI.state.st ||= {lv: Math.max(1, Math.min(5, Plan.ph() || 1)), k: 'w', f: 'all', q: '', lim: 80}); }
const tonelessKey = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ü\u3400-\u9fff ]/g, '');
UI.views['so-tay'] = {
  key() { const s = stState(); return s.lv + s.k + s.f; },
  html() {
    const wait = loadingBlock(); if (wait) return `<h1>Sổ từ</h1>${wait}`;
    const s = stState();
    if (s.k !== 'e' && !Words.has(s.lv)) { Words.load(s.lv).then(() => UI.render(true)).catch(() => {}); }
    const tabs = `<div class="tabs">${[1, 2, 3, 4, 5].map(n => `<button class="chip ${s.lv === n ? 'on' : ''}" data-act="stLv" data-v="${n}">HSK${n}</button>`).join('')}</div>
      <div class="tabs">${Object.entries(KIND).map(([k, n]) => `<button class="chip ${s.k === k ? 'on' : ''}" data-act="stK" data-v="${k}">${esc(n)}</button>`).join('')}</div>`;
    const ctl = `<div class="g2"><input id="stQ" placeholder="Tìm chữ Hán, pinyin (không dấu), Hán Việt, nghĩa…" value="${esc(s.q)}" autocomplete="off"><select id="stF">${[['all', 'Tất cả'], ['new', 'Chưa học'], ['learn', 'Đang ôn (L1–L4)'], ['done', 'Thuộc'], ['weak', 'Hay quên / đang ôn lại']].map(([v, n]) => `<option value="${v}" ${s.f === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
    return `<h1>Sổ từ</h1>${tabs}${ctl}<div id="stList" class="list sec">${this.list(s)}</div>`;
  },
  rows(s) {
    let rows;
    if (s.k === 'w') rows = Words.list(s.lv).map(w => ({...w, c: Store.get(w.id)}));
    else if (s.k === 'g') rows = Words.gram(s.lv).map(g => ({...g, v: g.cat, c: Store.get(g.id)}));
    else if (s.k === 'h') rows = Words.hand(s.lv).filter(ch => !Words.hand(s.lv - 1).includes(ch) || s.lv === 2).map(ch => ({id: 'h' + ch, x: ch, v: '', c: Store.get('h' + ch)}));
    else rows = [...Store.cards.values()].filter(c => c.k === 'e' && (c.lv || 1) === s.lv).map(c => ({...c, c}));
    const q = tonelessKey(s.q);
    return rows.filter(r => {
      const c = r.c;
      if (s.f === 'new' && c) return false;
      if (s.f === 'learn' && !(c && c.st >= 1 && c.st <= 4)) return false;
      if (s.f === 'done' && !(c && c.st === 5)) return false;
      if (s.f === 'weak' && !(c && (c.rd || c.lp))) return false;
      if (!q) return true;
      return [r.x, r.p, r.hv, r.v].some(v => tonelessKey(v).replace(/ /g, '').includes(q.replace(/ /g, '')));
    });
  },
  list(s) {
    if (s.k !== 'e' && !Words.has(s.lv)) return '<p class="skel">Đang tải danh sách…</p>';
    const rows = this.rows(s);
    if (!rows.length) return `<p class="mute">${s.k === 'h' && s.lv < 2 ? 'Chữ viết tay bắt đầu từ HSK2.' : 'Không có mục nào.'}</p>`;
    return rows.slice(0, s.lim).map(r => `<button class="item" data-act="stOpen" data-id="${esc(r.id)}" data-lv="${s.lv}"><span><span class="t zh nopy">${esc(r.x)}</span> ${r.p ? `<b>${esc(r.p)}</b>` : ''} ${r.hv ? `<span class="mute">· ${esc(r.hv)}</span>` : ''}<span class="v" style="display:block">${esc(r.v || '')}</span></span><span class="meta">${r.c ? lvChip(r.c) : '<span class="chip">Chưa học</span>'}</span></button>`).join('')
      + (rows.length > s.lim ? `<button class="btn ghost" data-act="stMore">Xem thêm (${rows.length - s.lim})</button>` : '') + `<p class="mute">${rows.length} mục</p>`;
  },
  after() {
    const s = stState(), q = $('#stQ'), f = $('#stF');
    let tm;
    if (q) q.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { s.q = q.value; s.lim = 80; $('#stList').innerHTML = this.list(s); }, 200); };
    if (f) f.onchange = () => { s.f = f.value; s.lim = 80; $('#stList').innerHTML = this.list(s); };
  },
};
ACT.stLv = b => { const s = stState(); s.lv = Number(b.dataset.v); s.lim = 80; UI.render(true); };
ACT.stK = b => { const s = stState(); s.k = b.dataset.v; s.lim = 80; UI.render(true); };
ACT.stMore = () => { const s = stState(); s.lim += 200; $('#stList').innerHTML = UI.views['so-tay'].list(s); };
ACT.stOpen = async b => {
  const id = b.dataset.id, lv = Number(b.dataset.lv), c = Store.get(id);
  let html = '';
  if (id.startsWith('w')) {
    const w = Words.get(Number(id.slice(1))) || c;
    html = `<div class="big zh nopy">${esc(w.x)}</div><p><b>${esc(w.p)}</b> ${playBtn(w.x, 'zh', 'Nghe')}</p><p>Hán Việt: <b>${esc(w.hv)}</b>${w.pos ? ' · ' + esc(w.pos) : ''}</p><p>${esc(c?.v || w.v)}</p>${c?.ex ? `<div class="exbox"><span class="zh" data-py="${esc(c.ex[1])}">${esc(c.ex[0])}</span> ${playBtn(c.ex[0], 'zh', '')}<div>${esc(c.ex[2])}</div></div>` : ''}`;
    if (c) html += `<label for="eV">Sửa nghĩa (nếu từ điển dịch chưa sát)</label><input id="eV" value="${esc(c.v)}">`;
  } else if (id.startsWith('g')) {
    const g = Words.gram(lv).find(x => x.id === id); await Gram.load(lv); const p = Gram.get(lv, g.no);
    html = `<p class="mute">${esc(g.cat)}</p><h2 class="zh">${esc(g.x)}</h2>${p ? `<p><b>${esc(p.form)}</b></p><p>${esc(p.vi)}</p>` : '<p class="mute">Giải thích tiếng Việt sẽ có khi bạn học điểm này trong bài.</p>'}${(p?.ex?.length ? p.ex : g.ex.map(zh => ({zh}))).map(e => `<div class="exbox"><span class="zh">${esc(e.zh)}</span> ${playBtn(e.zh, 'zh', '')}${e.py ? `<div class="mute">${esc(e.py)}</div>` : ''}${e.vi ? `<div>${esc(e.vi)}</div>` : ''}</div>`).join('')}`;
  } else if (id.startsWith('h')) {
    html = `<div class="big zh nopy">${esc(id.slice(1))}</div>${c ? `<p>${esc(c.p)} · ${esc(c.v)}</p>` : '<p class="mute">Chữ này sẽ vào lịch luyện viết khi bạn đã học một từ có chứa nó.</p>'}`;
  } else if (c) html = `<p class="zh">${esc(c.x)}</p><p>${esc(c.v)}</p>`;
  if (c) html += `<p class="mute">Trạng thái: ${esc(SRS.label(c))}${c.due ? ' · ôn ngày ' + fmtD(c.due) : ''}${c.lp ? ` · đã quên ${c.lp} lần` : ''}</p>`;
  html += `<div class="row end" style="margin-top:12px">${c ? `<button class="btn ghost" data-act="cardReset" data-id="${esc(id)}">Học lại từ L1</button>${c.k === 'e' ? `<button class="btn ghost" data-act="cardDel" data-id="${esc(id)}">Xoá</button>` : ''}${c.k === 'w' ? `<button class="btn" data-act="cardSave" data-id="${esc(id)}">Lưu</button>` : ''}` : ''}<button class="btn ghost" data-act="close">Đóng</button></div>`;
  UI.modal(html);
};
ACT.cardSave = b => { const v = plain($('#eV')?.value); if (v) Store.patch(b.dataset.id, {v}); UI.close(); toast('Đã lưu.'); UI.render(true); };
ACT.cardReset = async b => {
  const c = Store.get(b.dataset.id); if (!c) return;
  if (!(await UI.confirm(`Đưa "${c.x}" về L1 (ôn lại sau 3 ngày)?`, 'Về L1'))) return;
  Store.patch(c.id, {st: 1, due: SRS.gap(1, today()), rd: 0, h: [...(c.h || []), [today(), 'reset', 0]]}); toast('Đã đưa về L1.'); UI.render(true); Cal.sync();
};
ACT.cardDel = async b => { if (await UI.confirm('Xoá thẻ lỗi này?', 'Xoá')) { Store.remove(b.dataset.id); UI.close(); UI.render(true); Cal.sync(); } };

/* =============================== CÀI ĐẶT =============================== */
UI.views['cai-dat'] = {
  html() {
    const S = Store.settings, wait = loadingBlock();
    const caps = [['Lưu trữ', !!Cap.db && Store.loaded], ['Claude (AI)', AI.ok()], ['Google Calendar', !!Cap.mcp], ['Đọc to', Voice.can()], ['Micro trong app', !!Cap.dict], ['Tải file', !!Cap.dl]];
    const opt = (v, cur, n) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${n}</option>`;
    return `<h1>Cài đặt</h1>${wait}
<div class="row" style="margin-bottom:12px">${caps.map(([n, ok]) => `<span class="chip"><span class="${ok ? 'ok' : 'bad'}">${ok ? '●' : '○'}</span>${esc(n)}</span>`).join('')}</div>
<form data-form="settings" class="g2">
<div class="card"><h3>Lộ trình</h3>
<label for="sTarget">Mục tiêu</label><select id="sTarget">${[1, 2, 3, 4, 5].map(n => opt(n, S.hskTarget, `HSK${n} (${LEVELS[n].cum} từ)`)).join('')}</select>
<label for="sNew">Số từ mới mỗi bài</label><select id="sNew">${[5, 6, 8, 10, 12, 15].map(n => opt(n, S.newPerDay, n + ' từ' + (n === 8 ? ' (khuyên dùng, ~25 phút/ngày)' : ''))).join('')}</select>
<label for="sMin">Thời gian học tối thiểu mỗi ngày</label><select id="sMin">${[15, 20, 25, 30, 45, 60].map(n => opt(n, S.dayMin, n + ' phút' + (n === 20 ? ' (khuyên dùng)' : ''))).join('')}</select><p class="mute">Chỉ là mức tối thiểu: học thêm không giới hạn. Bài chưa đạt làm lại được ngay trong ngày.</p>
<label class="row" style="font-weight:600"><input id="sPy" type="checkbox" style="width:auto" ${S.py !== false ? 'checked' : ''}> Hiện phiên âm (pinyin) trên mọi chữ Hán</label>
<p class="mute">Bật sẵn — đề thi thật HSK1–2 cũng in pinyin. Từ HSK3 đề thi không còn pinyin: nên tắt dần (nút "Pinyin" trên thanh trên cùng bật/tắt nhanh để tự kiểm tra). Mặt chữ luyện riêng ở mục <a href="#mat-chu">Học mặt chữ</a>.</p>
<label class="row" style="font-weight:600"><input id="sHand" type="checkbox" style="width:auto" ${S.handOn ? 'checked' : ''}> Luyện viết tay chữ Hán (từ HSK2, mỗi bài thêm tối đa 3 chữ)</label>
<p class="mute">Ước tính với cài đặt hiện tại: ${Plan.forecast().filter(x => x.d).map(x => `HSK${x.lv} ~${fmtMonth(x.d)}`).join(' · ') || '—'}.</p>
${Plan.ph() === 0 ? '<div class="row"><button type="button" class="btn ghost sm" data-act="skipPin">Bỏ qua phần phát âm (chỉ khi đã đọc pinyin thành thạo)</button></div>' : ''}</div>
<div class="card"><h3>Ôn thẻ L1–L4</h3>
<label for="sFail">Khi trượt (sau khi đã ôn lại đúng)</label><select id="sFail">${opt('back1', S.failMode, 'Lùi 1 bậc — vẫn phải qua L4 mới thuộc')}${opt('reset', S.failMode, 'Quay về L1 — nghiêm nhất')}</select>
<label for="sRate">Tốc độ đọc (0.7 – 1.5)</label><input id="sRate" type="number" step="0.05" min="0.7" max="1.5" value="${S.rate}">
<p class="mute">Người mới nên để 0.85 khi luyện nghe từng từ, rồi tăng dần lên 1.</p></div>
<div class="card"><h3>Google Calendar</h3>
<p class="mute">Mỗi ngày có thẻ đến hạn → 1 sự kiện "HSK · Ôn N thẻ (L1… L4…)", mô tả liệt kê từng thẻ (chữ, pinyin, nghĩa); ngày phải làm lại bài chưa đạt cũng có sự kiện. Ôn xong hoặc trượt thì app tự sửa các ngày bị ảnh hưởng.</p>
<p>${Cap.mcp ? (S.calLinked ? `<b class="ok">✓ Đã liên kết</b> <span class="mute">(từ ${esc(fmtD(S.calLinked))})</span>` : '<b class="bad">Chưa liên kết</b>') : '<span class="mute">Chỉ chạy khi mở app trong claude.ai (đã đăng nhập).</span>'}</p>
<label class="row" style="font-weight:600"><input id="sCal" type="checkbox" style="width:auto" ${S.calOn ? 'checked' : ''}> Tự đồng bộ khi mở app và sau mỗi bài / buổi ôn</label>
<div class="g2"><div><label for="sTime">Giờ nhắc</label><input id="sTime" type="time" value="${esc(S.calTime)}"></div><div><label for="sDur">Thời lượng sự kiện ôn (phút)</label><input id="sDur" type="number" min="5" max="120" value="${S.calDur}"></div></div>
<label for="sTz">Múi giờ</label><input id="sTz" value="${esc(S.tz || Cal.tz())}" autocomplete="off">
<label for="sCid">Lịch (để trống = lịch chính)</label><input id="sCid" value="${esc(S.calId)}" placeholder="primary" autocomplete="off">
<label for="sUrl">Link app (để chèn vào sự kiện)</label><input id="sUrl" value="${esc(S.appUrl)}" placeholder="https://claude.ai/…" autocomplete="off">
<div class="row" style="margin-top:12px">${S.calLinked ? '<button type="button" class="btn" data-act="calSync">Đồng bộ ngay</button>' : '<button type="button" class="btn" data-act="calLink">Liên kết Google Calendar</button>'}<button type="button" class="btn ghost" data-act="calDaily">Tạo nhắc học hằng ngày</button><button type="button" class="btn ghost" data-act="calClear">Xoá sự kiện sắp tới của app</button></div>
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
  Store.saveSettings({hskTarget: num('sTarget', 1, 5, 5), newPerDay: num('sNew', 3, 20, 8), dayMin: num('sMin', 10, 120, 20), handOn: $('#sHand').checked, py: $('#sPy').checked, failMode: $('#sFail').value, rate: num('sRate', 0.7, 1.5, 1),
    calOn: $('#sCal').checked, calTime: $('#sTime').value || '21:00', calDur: num('sDur', 5, 120, 15), tz: $('#sTz').value.trim(), calId: $('#sCid').value.trim(), appUrl: /^https:\/\//.test($('#sUrl').value.trim()) ? $('#sUrl').value.trim() : ''}).then(() => { toast('Đã lưu cài đặt.'); if (Store.settings.calOn) Cal.sync(); });
});
ACT.pyToggle = () => { const on = Store.settings.py === false; ZhPy.show(on); Store.saveSettings({py: on}).catch(() => {}); toast(on ? 'Đã bật pinyin.' : 'Đã tắt pinyin — đọc bằng mặt chữ. Bấm lại để bật.'); };
ACT.skipPin = async () => {
  if (!(await UI.confirm('Bỏ qua 8 bài phát âm và vào thẳng HSK1? Chỉ nên làm khi bạn đã đọc đúng thanh điệu và pinyin.', 'Bỏ qua'))) return;
  await Store.saveHsk({ph: 1, start: Store.hsk.start || today(), pin: {skip: today()}}).catch(() => {});
  Words.load(1).catch(() => {}); UI.render(true);
};
ACT.calSync = () => Cal.sync(true);
ACT.calLink = () => Cal.link();
ACT.calDaily = () => Cal.daily();
ACT.calClear = async () => { if (await UI.confirm('Xoá tất cả sự kiện sắp tới mà app HSK đã tạo trên Google Calendar?', 'Xoá')) Cal.clearAll(); };
ACT.backup = async () => {
  await Sessions.load();
  const data = JSON.stringify({app: 'super-ta-hsk', v: 1, at: new Date().toISOString(), cards: Store.live().map(c => { const o = {...c}; delete o._k; return o; }), settings: Store.settings, hsk: Store.hsk, sessions: Sessions.list});
  const name = `super-ta-hsk-${today()}.json`;
  if (Cap.dl) { try { await Cap.dl.save({filename: name, data: new Blob([data], {type: 'application/json'})}); toast('Đã tạo file sao lưu.'); return; } catch (e) { if (e?.code === 'cancelled' || e?.code === 'declined') return; } }
  try { await navigator.clipboard.writeText(data); toast('Đã sao chép JSON vào bộ nhớ tạm — dán vào file để lưu.'); } catch (e) { toast('Trình duyệt chặn sao chép.'); }
};
ACT.restore = () => {
  UI.modal(`<h2>Khôi phục</h2><p class="mute">Chọn file sao lưu .json của app HSK. Thẻ đã có được giữ nguyên; chỉ thêm thẻ còn thiếu. Tiến độ lộ trình chỉ được khôi phục khi app chưa học bài nào.</p><input type="file" id="rfile" accept=".json,application/json"><div id="rp"></div><div class="row end" style="margin-top:12px"><button class="btn ghost" data-act="close">Đóng</button></div>`, sheet => {
    sheet.querySelector('#rfile').addEventListener('change', async e => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        const j = JSON.parse(await f.text());
        if (j.app !== 'super-ta-hsk') throw new Error('không phải file của app HSK');
        const cards = (j.cards || []).filter(c => c?.id && c?.x && c?.k && !Store.get(c.id)).map(c => { const o = {...c}; delete o._k; return o; });
        if (cards.length) Store.add(cards);
        let ex = '';
        if (j.hsk && !Store.hsk.start && !Plan.ph()) { await Store.saveHsk(j.hsk).catch(() => {}); ex = ' và tiến độ lộ trình'; }
        $('#rp').innerHTML = `<p class="ok">Đã khôi phục ${cards.length} thẻ${ex}.</p>`;
        Cal.sync();
      } catch (err) { $('#rp').innerHTML = `<p class="bad">File không hợp lệ: ${esc(err?.message || err)}</p>`; }
    });
  });
};
