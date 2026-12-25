/* ready.js — "Đủ thi chưa?": tổng hợp từ vựng, ngữ pháp, kỹ năng, thi thử → kết luận cho từng cấp HSK + phương hướng */
'use strict';
const Ready = {
  lv() { const s = UI.state.rd; if (s?.lv) return s.lv; const ph = Plan.ph(); return clamp(ph === 0 ? 1 : Math.min(ph, Plan.target()), 1, 5); },
  avg(a) { return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null; },
  compute(n = this.lv()) {
    const cards = [...Store.cards.values()];
    const W = LEVELS[n].cum, G = Object.keys(LEVELS).filter(k => k <= n).reduce((a, k) => a + LEVELS[k].gr, 0), HW = LEVELS[n].hw;
    const ws = cards.filter(c => c.k === 'w' && c.lv <= n), gs = cards.filter(c => c.k === 'g' && c.lv <= n), hs = cards.filter(c => c.k === 'h' && c.lv <= n);
    const firm = a => a.filter(c => c.st >= 2 && !c.rd).length;
    const voc = {learned: ws.length, total: W, firm: firm(ws), done: ws.filter(c => c.st === 5).length};
    voc.lp = Math.round(voc.learned ? voc.firm / voc.learned * 100 : 0);
    voc.pctLearned = Math.round(voc.learned / W * 100); voc.pctFirm = Math.round(voc.firm / W * 100);
    const gram = {learned: gs.length, total: G, firm: firm(gs)}; gram.pctFirm = G ? Math.round(gram.firm / G * 100) : 100;
    const hand = {learned: hs.length, total: HW, firm: firm(hs)};
    const ses = Sessions.list;
    const secs = LEVELS[n].secs;
    const skills = {};
    for (const k of ['L', 'R', 'W', 'S']) {
      const xs = ses.filter(s => s.kind === 'skill' && s.sk === k && s.lv === n && !s.local).slice(0, 3);
      const mx = ses.filter(s => s.kind === 'mock' && s.lv === n && s.parts?.[k] != null).slice(0, 2).map(s => s.parts[k]);
      skills[k] = {n: xs.length, avg: this.avg(xs.map(s => s.pct)), mock: this.avg(mx), need: secs.includes(k)};
    }
    const mocks = ses.filter(s => s.kind === 'mock' && s.lv === n).slice(0, 2);
    const mockAvg = this.avg(mocks.map(m => m.pct));
    const scale = n <= 2 ? 200 : 300, passLine = n <= 2 ? 120 : 180;
    const est = mockAvg == null ? null : Math.round(mockAvg / 100 * scale);
    const rdN = cards.filter(c => c.rd && (c.lv || 1) <= n).length, redo = Plan.redo();
    const conds = [
      {ok: voc.learned >= W, t: `Đã học đủ ${W} từ ${n > 1 ? 'HSK1–' + n : 'HSK1'}`, v: `${voc.learned}/${W}`},
      {ok: voc.firm >= W * 0.9, t: '≥ 90% số từ đã nhớ qua ít nhất 1 lần ôn', v: `${voc.pctFirm}%`},
      {ok: gram.learned >= G && gram.firm >= G * 0.85, t: `Học đủ ${G} điểm ngữ pháp, ≥ 85% đã qua ôn`, v: `${gram.learned}/${G} · ${gram.pctFirm}%`},
      {ok: secs.every(k => skills[k].n >= 3 && skills[k].avg >= PASS.skill), t: `Luyện kỹ năng ${secs.map(k => SKILL[k].split(' ')[1]).join(', ')}: 3 bài gần nhất trung bình ≥ ${PASS.skill}%`, v: secs.map(k => `${SKILL[k].split(' ')[1]} ${skills[k].avg ?? '—'}${skills[k].n < 3 ? ` (${skills[k].n}/3 bài)` : '%'}`).join(' · ')},
      {ok: mocks.length >= 2 && mocks.every(m => m.pass && !m.o), t: `2 lần thi thử HSK${n} gần nhất đều đạt (≥ ${PASS.mock}%, mỗi phần ≥ ${PASS.mockPart}%, đúng giờ)`, v: mocks.length ? mocks.map(m => `${m.pct}%${m.pass ? '✓' : '✗'}${m.o ? '⏱' : ''}`).join(' · ') : 'chưa thi thử'},
      {ok: !redo && !rdN, t: 'Không còn bài kiểm tra đang chờ hay thẻ trượt tồn đọng', v: redo ? 'còn bài kiểm tra' : rdN ? `${rdN} thẻ trượt` : 'sạch'},
    ];
    const okN = conds.filter(c => c.ok).length;
    let verdict = 'not';
    if (!mocks.length && voc.learned < W) verdict = 'none';
    else if (okN === conds.length) verdict = 'ready';
    else if (mockAvg != null && mockAvg >= 70 && voc.learned >= W * 0.95 && voc.firm >= W * 0.8) verdict = 'near';
    /* điểm yếu */
    const weak = [];
    const skillScore = k => skills[k].mock ?? skills[k].avg;
    const sk = secs.filter(k => skillScore(k) != null).sort((a, b) => skillScore(a) - skillScore(b))[0];
    if (sk && skillScore(sk) < PASS.skill) weak.push({k: 'skill', sk, line: `Kỹ năng yếu nhất: ${SKILL[sk]} (${skillScore(sk)}%).`});
    const forget = ws.filter(c => c.lp || c.rd).sort((a, b) => (b.lp || 0) - (a.lp || 0)).slice(0, 10);
    if (forget.length) weak.push({k: 'words', line: `Từ hay quên: ${forget.map(c => c.x).join('、')}.`});
    const gforget = gs.filter(c => c.lp || c.rd).slice(0, 5);
    if (gforget.length) weak.push({k: 'gram', line: `Ngữ pháp hay sai: ${gforget.map(c => c.x).join(' · ')}.`});
    if (voc.learned < W) weak.push({k: 'left', line: `Còn ${W - voc.learned} từ chưa học.`});
    return {n, W, G, voc, gram, hand, skills, mocks, mockAvg, est, scale, passLine, conds, okN, verdict, weak, secs, redo, rdN};
  },
  V: {ready: ['pass', 'ĐỦ ĐỂ THI'], near: ['near', 'GẦN ĐỦ'], not: ['fail', 'CHƯA ĐỦ'], none: ['none', 'CHƯA ĐỦ DỮ LIỆU']},
  miniHtml() {
    if (!Store.loaded) return '<p class="skel">Đang tổng hợp…</p>';
    if (!Sessions.loaded) { Sessions.load(); return '<p class="skel">Đang tổng hợp…</p>'; }
    const R = this.compute(), [cls, txt] = this.V[R.verdict];
    return `<p><span class="vchip ${cls}">HSK${R.n}: ${txt}</span> <span class="mute">${R.okN}/${R.conds.length} điều kiện</span></p>
      <p class="mute">Từ đã học ${R.voc.learned}/${R.W} · nhớ bền ${R.voc.pctFirm}% · thi thử ${R.mockAvg != null ? R.mockAvg + '%' : 'chưa có'}</p>
      ${R.weak[0] ? `<p class="warn" style="font-size:14px">${esc(R.weak[0].line)}</p>` : ''}`;
  },
  plan7(R) {
    const out = [], t = today(), N = Plan.N();
    const ph = Plan.ph();
    let ptr = Plan.L(R.n).ptr || 0, ut = Plan.L(R.n).ut || 0;
    const Wn = LEVELS[R.n].w;
    const dueOn = d => { let k = 0; for (const c of Store.cards.values()) if (c.st >= 1 && c.st <= 4 && (c.due === d || (d === t && (c.rd || (c.due && c.due < t))))) k++; return k; };
    const weakSk = R.weak.find(w => w.k === 'skill')?.sk;
    for (let i = 0; i < 7; i++) {
      const d = addDays(t, i), parts = [];
      const due = dueOn(d); if (due) parts.push(`ôn ${due} thẻ`);
      if (i === 0 && R.redo) parts.push(Plan.redoView(R.redo).title.toLowerCase());
      else if (ph === 0) parts.push('bài phát âm tiếp theo');
      else if (ph < R.n) parts.push(`học HSK${ph} (${N} từ mới)`);
      else if (ph === R.n) {
        if (ut >= Plan.unitSize || (ptr >= Wn && ut > 0)) { parts.push('kiểm tra chặng'); ut = 0; }
        else if (ptr < Wn) { parts.push(`bài mới ${Math.min(N, Wn - ptr)} từ`); ptr += N; ut++; }
        else parts.push(i % 2 ? `luyện thêm ${weakSk ? SKILL[weakSk] : 'kỹ năng yếu'}` : `thi thử HSK${R.n}`);
      } else parts.push(i % 2 ? `luyện thêm ${weakSk ? SKILL[weakSk] : 'Nghe'}` : `thi thử HSK${R.n} để giữ phong độ`);
      out.push([d, parts]);
    }
    return out;
  },
  html() {
    const wait = loadingBlock(); if (wait) return `<h1>Đủ thi chưa?</h1>${wait}`;
    if (!Sessions.loaded) { Sessions.load(); return '<h1>Đủ thi chưa?</h1><p class="skel">Đang tổng hợp kết quả…</p>'; }
    const R = this.compute(), [cls, txt] = this.V[R.verdict];
    const tabs = `<div class="tabs">${[1, 2, 3, 4, 5].map(n => `<button class="chip ${R.n === n ? 'on' : ''}" data-act="rdLv" data-v="${n}">HSK${n}</button>`).join('')}</div>`;
    const why = {ready: `Đủ cả ${R.conds.length} điều kiện. Có thể đăng ký thi HSK${R.n}; vẫn ôn thẻ mỗi ngày đến hôm thi.`, near: 'Kết quả thi thử đã gần mức an toàn nhưng còn điều kiện chưa đạt (xem bên dưới). Chưa nên đăng ký.', not: 'Chưa đạt mức an toàn. Làm theo phương hướng bên dưới.', none: `Chưa học xong HSK${R.n} và chưa thi thử nên chưa thể kết luận.`}[R.verdict];
    const est = R.est != null ? `<div class="vnum">≈ ${R.est}<small style="font-size:18px">/${R.scale}</small></div><p class="mute">Ước tính từ 2 lần thi thử gần nhất (thang điểm cũ: đỗ ${R.passLine}/${R.scale}). App yêu cầu ≥ 80% để chắc đỗ.</p>` : `<div class="vnum">—</div><p class="mute">Chưa có bài thi thử HSK${R.n}.</p>`;
    const fc = Plan.forecast(5).find(x => x.lv === R.n);
    const dirs = [];
    if (R.redo) dirs.push([R.redo.tries ? 'bad' : 'warn', `${Plan.redoView(R.redo).title}${R.redo.tries ? ` (lần trước ${R.redo.v}% < ${R.redo.need}%)` : ''}.`]);
    if (R.rdN) dirs.push(['bad', `Ôn lại ${R.rdN} thẻ đang trượt (trang Ôn thẻ).`]);
    if (R.voc.learned < R.W) dirs.push(['warn', `Học tiếp ${R.W - R.voc.learned} từ còn lại${fc?.d ? ` — với ${Plan.N()} từ/bài, dự kiến xong ~${fmtMonth(fc.d)}` : ''}. Muốn nhanh hơn: tăng số từ mới/bài trong Cài đặt (thời gian mỗi ngày tăng theo).`]);
    if (R.voc.learned >= R.W * 0.5 && R.voc.firm < R.W * 0.9) dirs.push(['warn', `Nhớ bền mới ${R.voc.pctFirm}%: ôn thẻ đúng hạn mỗi ngày, đừng bỏ ngày nào.`]);
    for (const w of R.weak) if (w.k === 'skill') dirs.push(['warn', `${w.line} Vào Lộ trình → Luyện thêm ${SKILL[w.sk]} mỗi ngày 1 bài đến khi ≥ ${PASS.skill}%.`]);
    for (const w of R.weak) if (w.k === 'words' || w.k === 'gram') dirs.push(['warn', w.line + ' Mở Sổ từ → lọc "Hay quên", nghe và đọc lại câu ví dụ.']);
    if (R.mocks.some(m => m.o)) dirs.push(['warn', 'Có lần thi thử bị quá giờ: luyện đọc nhanh, bỏ qua câu khó rồi quay lại.']);
    if (R.verdict === 'ready') dirs.push(['ok', `Đăng ký thi HSK${R.n} trên chinesetest.cn (kiểm tra dạng đề và ngày thi). Nên chọn thi trên máy nếu chưa viết tay chắc.`]);
    if (!dirs.length) dirs.push(['ok', 'Đúng tiến độ — tiếp tục bài hằng ngày.']);
    const skRows = ['L', 'R', 'W', 'S'].map(k => { const s = R.skills[k], v = s.mock ?? s.avg; return `<div class="hb"><span>${esc(SKILL[k])}${s.need ? '' : ' *'}</span><div class="tr"><i style="width:${v ?? 0}%;background:${v == null ? 'var(--l0)' : v >= PASS.skill ? 'var(--ok)' : 'var(--bad)'}"></i><span class="tgt" style="left:${PASS.skill}%"></span></div><span>${v == null ? '—' : v + '%'}</span></div>`; }).join('');
    return `<h1>Đủ thi chưa?</h1>${tabs}
<div class="vbox ${cls}">
  <div><small>Kết luận cho HSK${R.n}</small><div class="vbig">${txt}</div><p>${esc(why)}</p><p class="mute">${R.okN}/${R.conds.length} điều kiện đạt</p></div>
  <div>${est}</div>
</div>
<div class="g2 sec">
  <div class="card"><h3>6 điều kiện</h3><ul class="checks">${R.conds.map(c => `<li class="${c.ok ? 'ok' : ''}"><span class="ic">${c.ok ? '✓' : '✗'}</span><span>${esc(c.t)}<br><span class="mute">${esc(c.v)}</span></span></li>`).join('')}</ul></div>
  <div class="card"><h3>Kỹ năng (HSK${R.n})</h3><div class="hbars">${skRows}</div><p class="mute">Ưu tiên điểm thi thử, nếu chưa có thì lấy trung bình 3 bài luyện gần nhất. Vạch hồng = ${PASS.skill}%.${R.n <= 2 ? ' HSK1–2 không thi Viết.' : ''} * Nói không có trong bài thi HSK (thi riêng HSKK) nhưng vẫn nên luyện.</p>
    <h4>Từ vựng & ngữ pháp</h4><div class="hbars">
    <div class="hb"><span>Đã học</span><div class="tr"><i style="width:${R.voc.pctLearned}%;background:var(--l4)"></i></div><span>${R.voc.pctLearned}%</span></div>
    <div class="hb"><span>Nhớ bền</span><div class="tr"><i style="width:${R.voc.pctFirm}%;background:var(--l2)"></i><span class="tgt" style="left:90%"></span></div><span>${R.voc.pctFirm}%</span></div>
    <div class="hb"><span>Ngữ pháp</span><div class="tr"><i style="width:${R.gram.pctFirm}%;background:var(--l3)"></i><span class="tgt" style="left:85%"></span></div><span>${R.gram.pctFirm}%</span></div>
    ${R.n >= 2 ? `<div class="hb"><span>Viết tay</span><div class="tr"><i style="width:${Math.round(R.hand.firm / R.hand.total * 100)}%;background:var(--l1)"></i></div><span>${R.hand.firm}/${R.hand.total}</span></div>` : ''}
    </div>${R.n >= 2 ? '<p class="mute">Viết tay chỉ bắt buộc nếu thi trên giấy nên không tính vào kết luận.</p>' : ''}</div>
</div>
<div class="g2 sec">
  <div class="card"><h3>Phương hướng</h3><ul class="dir">${dirs.map(([c, t]) => `<li class="${c}">${esc(t)}</li>`).join('')}</ul></div>
  <div class="card"><h3>Kế hoạch 7 ngày</h3><table class="stack"><thead><tr><th>Ngày</th><th>Việc</th></tr></thead><tbody>${this.plan7(R).map(([d, p]) => `<tr><td>${esc(WEEKDAYS[pd(d).getDay()])} ${fmtD(d)}</td><td>${esc(p.join(' + '))}</td></tr>`).join('')}</tbody></table></div>
</div>
<div class="card sec"><h3>Huấn luyện viên AI</h3><p class="mute">AI đọc số liệu ở trên và đưa lời khuyên cụ thể cho 2 tuần tới.</p><button class="btn ghost" data-act="coach" ${AI.ok() ? '' : 'disabled'}>Xin lời khuyên</button><div id="coachOut" class="ai-out">${UI.state.coach?.lv === R.n ? `<div class="passage">${esc(UI.state.coach.text)}</div>` : ''}</div></div>
<div class="card sec"><h3>Giới hạn của đánh giá</h3><ul class="mute"><li>Đề thi thử do AI soạn theo đề cương HSK 3.0, ngắn hơn đề thật; điểm chỉ là ước tính.</li><li>App không chấm được phát âm và chữ viết tay (viết tay là tự đối chiếu).</li><li>Cấu trúc đề HSK 3.0 cấp 1–6 mới áp dụng từ 13/12/2026; kiểm tra lại trên chinesetest.cn trước khi đăng ký.</li></ul></div>`;
  },
};
UI.views['danh-gia'] = {key() { return String(Ready.lv()); }, html: () => Ready.html()};
ACT.rdLv = b => { UI.state.rd = {lv: Number(b.dataset.v)}; UI.render(true); };
ACT.coach = async b => {
  const R = Ready.compute(), out = $('#coachOut');
  b.disabled = true; if (out) out.innerHTML = '<p class="skel">AI đang phân tích…</p>';
  const p = `Bạn là huấn luyện viên học ngôn ngữ, giúp một người Việt tự học tiếng Trung từ con số 0 để thi HSK (đề cương HSK 3.0), mỗi ngày 20–30 phút.
Số liệu cho mục tiêu HSK${R.n}:
- Từ đã học ${R.voc.learned}/${R.W}, nhớ bền (đã qua ≥1 lần ôn) ${R.voc.pctFirm}%, thuộc hẳn ${R.voc.done}.
- Ngữ pháp đã học ${R.gram.learned}/${R.G}, nhớ bền ${R.gram.pctFirm}%.
- Kỹ năng (TB 3 bài gần nhất / thi thử): ${['L', 'R', 'W', 'S'].map(k => `${SKILL[k]} ${R.skills[k].avg ?? '—'}/${R.skills[k].mock ?? '—'}`).join('; ')}.
- Thi thử gần nhất: ${R.mocks.map(m => m.pct + '%').join(', ') || 'chưa có'}.
- Điều kiện chưa đạt: ${R.conds.filter(c => !c.ok).map(c => c.t + ' (' + c.v + ')').join('; ') || 'không'}.
- Điểm yếu: ${R.weak.map(w => w.line).join(' ') || 'chưa rõ'}.
- Đang ở: ${phaseLabel()}; ${Plan.N()} từ mới/bài.
Viết lời khuyên bằng tiếng Việt, ≤ 180 từ, gạch đầu dòng: (1) nhận định thẳng thắn đã đủ thi chưa, (2) 3 việc cụ thể nhất cho 2 tuần tới, (3) 1 mẹo học dành riêng cho người Việt (ví dụ tận dụng âm Hán Việt, tránh lỗi thanh điệu). Không bịa số liệu.`;
  try { const text = await AI.text(p, {modelTier: 'default'}); UI.state.coach = {lv: R.n, text: String(text?.text ?? text ?? '')}; }
  catch (e) { UI.state.coach = {lv: R.n, text: AI.msg(e)}; }
  UI.render(true);
};
