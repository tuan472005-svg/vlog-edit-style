/* ready.js — "Đủ thi chưa?": ước tính band từng kỹ năng + band tổng, so với mục tiêu, kết luận, điểm yếu, phương hướng, kế hoạch 7 ngày */
'use strict';
const Ready = {
  /* bài dễ không chứng minh được band cao: điểm của bài ở giai đoạn thấp bị chặn trần khi ước tính */
  CAP: {0: 7, 1: 6, 2: 7, 3: 9},
  CRIT: {
    TA: ['Task Achievement (Task 1)', 'Luôn có overview nêu 2 xu hướng/đặc điểm chính ngay sau mở bài; chọn số liệu tiêu biểu để so sánh, không liệt kê hết.'],
    TR: ['Task Response (Task 2)', 'Trả lời đủ MỌI phần của đề; nêu quan điểm rõ ở mở bài và giữ nhất quán; mỗi thân bài 1 ý chính + giải thích + ví dụ cụ thể.'],
    CC: ['Coherence & Cohesion', 'Mỗi đoạn 1 câu chủ đề; nối ý bằng tham chiếu (this, such, these) thay vì lạm dụng Firstly/Moreover; chia đoạn rõ ràng.'],
    LR: ['Lexical Resource', 'Thay từ chung chung (good, bad, thing, a lot) bằng collocation đúng chủ đề; paraphrase đề; ôn thẻ từ vựng mỗi ngày.'],
    GRA: ['Grammatical Range & Accuracy', 'Mỗi bài 3–4 câu phức đúng (mệnh đề quan hệ, điều kiện, bị động); dành 2 phút cuối soát chia động từ, mạo từ, số nhiều.'],
    FC: ['Fluency & Coherence', 'Nói dài hơn: Part 1 2–3 câu, Part 2 đủ 2 phút, Part 3 luôn có Lý do → Ví dụ; dùng cụm câu giờ tự nhiên thay vì im lặng.'],
  },
  QT: {
    gap: ['Điền từ', 'Đọc trước câu hỏi để đoán loại từ cần điền; kiểm tra chính tả, số ít/số nhiều, giới hạn số từ.'],
    mcq: ['Trắc nghiệm', 'Gạch từ khoá câu hỏi; cảnh giác phương án được nhắc tới rồi bị phủ định hoặc đổi ý.'],
    tfng: ['True/False/Not Given', 'FALSE = bài nói ngược lại; NOT GIVEN = bài không đề cập — không dùng kiến thức ngoài bài.'],
  },
  compute() {
    const k = 'ielts', T = Exam.goalT(), ex = Exam.ex(k), skills = {};
    for (const sk of SK) {
      const h = Exam.hist(k, sk), real = h.filter(x => x.p >= 3), useReal = real.length >= 3;
      const vals = (useReal ? real : h).slice(-3).map(x => ({...x, cv: Math.min(Number(x.v), this.CAP[x.p] ?? 9)}));
      const est = vals.length ? halfDown(vals.reduce((a, x) => a + x.cv, 0) / vals.length) : null;
      skills[sk] = {sk, name: EXAMS.ielts.skills[sk], n: h.length, real: Math.min(3, real.length), basis: !vals.length ? 'none' : useReal ? 'real' : 'pre', est,
        min: vals.length ? Math.min(...vals.map(x => x.cv)) : null, capped: vals.some(x => x.cv < Number(x.v)), over: vals.filter(x => x.o).length,
        trend: h.slice(-10).map(x => Number(x.v)), stuck: !!ex.stuck?.[sk]};
    }
    const all = SK.map(s => skills[s]), have = all.every(s => s.est != null);
    const overall = have ? roundBand(all.reduce((a, s) => a + s.est, 0) / 4) : null;
    /* tiêu chí W/S (3 bài gần nhất có điểm tiêu chí) và độ chính xác theo dạng câu L/R (5 bài gần nhất) */
    const crit = {W: {}, S: {}}, qt = {L: {}, R: {}};
    for (const sk of ['W', 'S']) {
      const ss = Sessions.list.filter(s => s.kind === 'exam' && s.skill === sk && s.crit).slice(0, 3);
      for (const s of ss) for (const [c, v] of Object.entries(s.crit)) (crit[sk][c] ||= []).push(Number(v));
      for (const c of Object.keys(crit[sk])) { const a = crit[sk][c]; crit[sk][c] = {avg: a.reduce((x, y) => x + y, 0) / a.length, n: a.length}; }
    }
    for (const sk of ['L', 'R']) {
      for (const s of Sessions.list.filter(s => s.kind === 'exam' && s.skill === sk && s.qt).slice(0, 5)) for (const [t, [ok, n]] of Object.entries(s.qt)) { const o = (qt[sk][t] ||= [0, 0]); o[0] += ok; o[1] += n; }
    }
    const checks = [
      {ok: all.every(s => s.basis === 'real'), t: 'Mỗi kỹ năng có 3 bài ở mức đề thật (giai đoạn Về đích)', d: all.map(s => `${s.sk} ${s.real}/3`).join(' · ')},
      {ok: overall != null && overall >= T, t: `Band tổng ước tính ≥ ${T.toFixed(1)}`, d: overall != null ? 'hiện ' + overall.toFixed(1) : 'chưa đủ dữ liệu'},
      {ok: have && all.every(s => s.est >= T - 0.5), t: `Không kỹ năng nào dưới ${(T - 0.5).toFixed(1)}`, d: have ? all.filter(s => s.est < T - 0.5).map(s => `${s.name} ${s.est.toFixed(1)}`).join(', ') || 'đạt' : 'chưa đủ dữ liệu'},
      {ok: have && all.every(s => s.min >= T - 1), t: `Không bài nào (3 bài gần nhất) dưới ${(T - 1).toFixed(1)}`, d: have ? all.filter(s => s.min < T - 1).map(s => `${s.name} có bài ${s.min.toFixed(1)}`).join(', ') || 'đạt' : 'chưa đủ dữ liệu'},
      {ok: !Cal.redo() && !all.some(s => s.stuck), t: 'Không còn kiểm tra nhỏ chưa đạt / kỹ năng bị kẹt', d: Cal.redo() ? 'còn ' + Cal.redo().list[0].n : all.filter(s => s.stuck).map(s => s.name + ' kẹt').join(', ') || 'đạt'},
      {ok: all.every(s => !s.over), t: 'Nộp đúng giờ ở các bài gần nhất', d: all.filter(s => s.over).map(s => `${s.name} quá giờ ${s.over} bài`).join(', ') || 'đạt'},
    ];
    let verdict;
    if (!have) verdict = 'none';
    else if (checks.every(c => c.ok)) verdict = 'ready';
    else if (overall >= T - 0.5) verdict = 'near';
    else verdict = 'not';
    /* điểm yếu: kỹ năng cách mục tiêu xa nhất, rồi tiêu chí / dạng câu kéo điểm xuống */
    const weakSk = have ? [...all].sort((a, b) => (b.est < T ? T - b.est : -1) - (a.est < T ? T - a.est : -1) || a.min - b.min)[0] : null;
    let weak = null;
    if (weakSk && weakSk.est < T) {
      const sk = weakSk.sk, need = (T - weakSk.est).toFixed(1);
      let detail = '', tip = '';
      if (sk === 'W' || sk === 'S') {
        const c = Object.entries(crit[sk]).sort((a, b) => a[1].avg - b[1].avg)[0];
        if (c) { detail = `tiêu chí kéo điểm xuống: ${this.CRIT[c[0]]?.[0] || c[0]} (TB ${c[1].avg.toFixed(1)})`; tip = this.CRIT[c[0]]?.[1] || ''; }
      } else {
        const tb = sk === 'L' ? BAND_L : Store.settings.ieltsType === 'general' ? BAND_RG : BAND_RA, needRaw = rawFor(T, tb), curRaw = rawFor(weakSk.est, tb);
        const q = Object.entries(qt[sk]).filter(([, [, n]]) => n >= 3).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];
        detail = `cần khoảng ${needRaw}/40 câu đúng (mức hiện tại ≈ ${curRaw}/40 → thêm ~${Math.max(1, needRaw - curRaw)} câu)`;
        if (q) { detail += `; dạng sai nhiều nhất: ${this.QT[q[0]]?.[0] || q[0]} (${Math.round(q[1][0] / q[1][1] * 100)}% đúng)`; tip = this.QT[q[0]]?.[1] || ''; }
      }
      weak = {sk, est: weakSk.est, need, detail, tip, line: `Kỹ năng yếu nhất: ${weakSk.name} ≈ ${weakSk.est.toFixed(1)}, còn thiếu ${need} band so với mục tiêu ${T.toFixed(1)}${detail ? ' — ' + detail : ''}.`};
    }
    return {T, skills, all, have, overall, checks, verdict, crit, qt, weak, ph: Exam.phase(k)};
  },
  VERD: {
    ready: ['SẴN SÀNG', 'pass', 'Đủ điều kiện đi thi ở mục tiêu đã đặt.'],
    near: ['GẦN ĐỦ', 'near', 'Còn thiếu một chút — chưa nên đăng ký thi, tập trung đúng điểm yếu dưới đây.'],
    not: ['CHƯA ĐỦ', 'fail', 'Chưa đủ để thi ở mục tiêu đã đặt — làm theo phương hướng dưới đây, app sẽ đánh giá lại sau mỗi bài.'],
    none: ['CHƯA ĐỦ DỮ LIỆU', 'none', 'Cần ít nhất 1 bài cho mỗi kỹ năng (4 bài đầu vào) để ước tính.'],
  },
  miniHtml() {
    const R = this.compute(), [lab, cls] = this.VERD[R.verdict];
    return `<div class="row"><span class="vchip ${cls}">${lab}</span><span class="mute">Band tổng ước tính <b>${R.overall != null ? R.overall.toFixed(1) : '—'}</b> / mục tiêu ${R.T.toFixed(1)}${R.verdict !== 'none' && !R.checks[0].ok ? ' · sơ bộ' : ''}</span></div>
<div class="hbars" style="margin-top:10px">${R.all.map(s => this.barRow(s, R.T)).join('')}</div>`;
  },
  barRow(s, T, bare) {
    const v = s.est, st = v == null ? '' : v >= T ? 'ok' : v >= T - 0.5 ? 'near' : 'low';
    const col = {ok: 'var(--ok)', near: 'var(--warn)', low: 'var(--bad)', '': 'var(--l0)'}[st];
    const mark = {ok: ' ✓', near: ' ~', low: ' ✗', '': ''}[st];
    return `<div class="hb${bare ? ' bare' : ''}">${bare ? '' : `<span>${esc(s.name)}</span>`}<span class="tr"><i style="width:${v == null ? 0 : clamp(v / 9 * 100, 0, 100)}%;background:${col}"></i><b class="tgt" style="left:${T / 9 * 100}%" title="Mục tiêu ${T.toFixed(1)}"></b></span><span>${v == null ? '—' : v.toFixed(1) + mark}</span></div>`;
  },
  html() {
    const R = this.compute(), k = 'ielts', T = R.T, [lab, cls, say] = this.VERD[R.verdict], n = counts(), ex = Exam.ex(k);
    const pre = R.have && !R.checks[0].ok;
    const gauge = `<div class="gauge" style="max-width:none"><i style="width:${R.overall != null ? clamp(R.overall / 9 * 100, 0, 100) : 0}%;background:${{pass: 'var(--ok)', near: 'var(--warn)', fail: 'var(--bad)', none: 'var(--l0)'}[cls]}"></i><b class="tgt" style="left:${T / 9 * 100}%" title="Mục tiêu ${T.toFixed(1)}"></b></div><div class="axis"><span>0</span><span>band tổng · vạch hồng = mục tiêu ${T.toFixed(1)}</span><span>9</span></div>`;
    const rows = R.all.map(s => `<tr><td><b>${esc(s.name)}</b></td><td style="min-width:150px">${this.barRow(s, T, true)}</td><td>${s.basis === 'real' ? '<span class="chip ok">đề thật ×3</span>' : s.basis === 'pre' ? `<span class="chip" title="Chưa đủ 3 bài ở giai đoạn Về đích">sơ bộ · ${s.real}/3 đề thật</span>` : '<span class="chip">chưa có</span>'}${s.capped ? ' <span class="chip" title="Bài ở giai đoạn dễ hơn bị chặn trần khi ước tính">có chặn trần</span>' : ''}</td><td>${s.min != null ? s.min.toFixed(1) : '—'}</td><td style="width:130px">${Chart.spark(s.trend, T, 9)}</td></tr>`).join('');
    const critBox = sk => {
      const e = Object.entries(R.crit[sk]);
      if (!e.length) return `<p class="mute">Chưa có bài ${sk === 'W' ? 'Writing' : 'Speaking'} được chấm theo tiêu chí.</p>`;
      return `<div class="hbars">${e.map(([c, o]) => { const st = o.avg >= T ? 'var(--ok)' : o.avg >= T - 0.5 ? 'var(--warn)' : 'var(--bad)'; return `<div class="hb"><span title="${esc(this.CRIT[c]?.[0] || c)}">${esc(c)}</span><span class="tr"><i style="width:${o.avg / 9 * 100}%;background:${st}"></i><b class="tgt" style="left:${T / 9 * 100}%"></b></span><span>${o.avg.toFixed(1)}</span></div>`; }).join('')}</div>`;
    };
    const qtBox = sk => {
      const e = Object.entries(R.qt[sk]);
      if (!e.length) return `<p class="mute">Chưa có bài ${sk === 'L' ? 'Listening' : 'Reading'}.</p>`;
      return `<div class="hbars">${e.map(([t, [ok, nn]]) => { const p = ok / nn; return `<div class="hb"><span>${esc(this.QT[t]?.[0] || t)}</span><span class="tr"><i style="width:${p * 100}%;background:${p >= 0.75 ? 'var(--ok)' : p >= 0.65 ? 'var(--warn)' : 'var(--bad)'}"></i><b class="tgt" style="left:75%"></b></span><span>${Math.round(p * 100)}%</span></div>`; }).join('')}</div>`;
    };
    /* phương hướng: việc bắt buộc trước, rồi điểm yếu, rồi bằng chứng còn thiếu */
    const dir = [];
    const rd = Cal.redo()?.list[0], CU = Course.c();
    if (rd) dir.push(['bad', `<b>Bắt buộc trước tiên:</b> ${esc(rd.n)} — ${esc(rd.v)}, cần ${esc(rd.T)}.${rd.focus.length ? ' Phần còn thiếu: ' + rd.focus.map(esc).join(' · ') : ''}`]);
    if (CU?.cp) dir.push(['warn', `Bài đo định kỳ đang chờ: ${CU.cp.parts.filter((p, i) => CU.cp.got[i] == null).map(t => esc(Exam.taskName(k, t))).join(', ')} — để cập nhật band và cổng giai đoạn.`]);
    if (R.ph === 0) dir.push(['warn', `Hoàn thành ${Exam.placeMissing(k).length} bài đầu vào còn lại — app sẽ xếp giai đoạn và bắt đầu ước tính.`]);
    if (R.weak) dir.push(['warn', `${esc(R.weak.line)}${R.weak.tip ? `<br><b>Cách sửa:</b> ${esc(R.weak.tip)}` : ''}`]);
    for (const s of R.all) if (s.est != null && s.sk !== R.weak?.sk && s.est < T - 0.5) dir.push(['', `${esc(s.name)} ≈ ${s.est.toFixed(1)} cũng dưới ${(T - 0.5).toFixed(1)} — app sẽ xếp thêm bài kỹ năng này trong tuần.`]);
    if (pre) dir.push(['', R.ph < 3 ? `Bạn đang ở giai đoạn ${R.ph}: đề còn dễ hơn đề thật nên kết quả chỉ là <b>ước tính sơ bộ</b>. Qua cổng giai đoạn để lên "Về đích" — khi đó mỗi kỹ năng cần 3 bài mức đề thật để kết luận.` : `Cần thêm bài ở mức đề thật: ${R.all.filter(s => s.basis !== 'real').map(s => `${esc(s.name)} ${s.real}/3`).join(' · ')}.`]);
    if (R.all.some(s => s.over)) dir.push(['warn', 'Có bài nộp quá giờ — giai đoạn Về đích tính như thi thật: quá giờ là chưa đạt. Tập chia giờ: đọc đề/lập dàn ý 5 phút, viết, chừa 2–3 phút soát lỗi.']);
    if (n.redo || n.due) dir.push([n.redo ? 'bad' : '', `Thẻ ôn: ${n.redo ? `<b>${n.redo} thẻ trượt</b> phải ôn lại · ` : ''}${n.due} thẻ đến hạn — từ vựng và lỗi sai chỉ thành phản xạ khi qua đủ L1 → L4.`]);
    if (R.verdict === 'ready') dir.push(['ok', 'Đăng ký thi trong 2–4 tuần tới. Trước ngày thi: giữ 1 bài/ngày đúng giờ thật, mỗi tuần 1 lần làm Listening + Reading liền nhau để quen sức bền, và nhờ người nghe trực tiếp phần Speaking (app không chấm phát âm).']);
    const plan = Course.plan7(), tt = Course.today();
    return `<h1>Đủ thi chưa?</h1>
<p class="mute">Tổng hợp mọi bài bạn đã làm, so với mục tiêu <b>IELTS ${Store.settings.ieltsType === 'general' ? 'General Training' : 'Academic'} ${T.toFixed(1)}</b> (đổi trong Cài đặt). Đánh giá lại tự động sau mỗi bài.</p>
<section class="vbox ${cls}">
  <div><small>Kết luận</small><div class="vbig">${lab}</div><p>${esc(say)}${pre && R.verdict !== 'none' ? ' <b>(ước tính sơ bộ)</b>' : ''}</p>
    <div class="row" style="align-items:baseline;margin-top:8px"><span class="vnum">${R.overall != null ? R.overall.toFixed(1) : '—'}</span><span>band tổng ước tính · mục tiêu <b>${T.toFixed(1)}</b>${R.overall != null ? ` · ${R.overall >= T ? 'đạt' : 'thiếu ' + (T - R.overall).toFixed(1)}` : ''}</span></div>${gauge}</div>
  <div><small>Điều kiện để kết luận "SẴN SÀNG" (phải đủ cả 6)</small><ul class="checks">${R.checks.map(c => `<li class="${c.ok ? 'ok' : ''}"><span class="ic">${c.ok ? '✓' : '✗'}</span><span><b>${esc(c.t)}</b><br><small>${esc(c.d)}</small></span></li>`).join('')}</ul></div>
</section>
<section class="card sec"><h3>Ước tính từng kỹ năng</h3>
<div class="scroll"><table class="stack"><thead><tr><th>Kỹ năng</th><th>Band ước tính (vạch = mục tiêu)</th><th>Độ tin cậy</th><th>Thấp nhất</th><th>Xu hướng 10 bài</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="mute">Band kỹ năng = trung bình 3 bài gần nhất, làm tròn <b>xuống</b> 0.5 (nghiêm hơn thi thật). Bài ở giai đoạn dễ bị chặn trần: GĐ1 tối đa 6.0, GĐ2 và đầu vào tối đa 7.0. Band tổng làm tròn theo quy tắc IELTS. ✓ đạt · ~ thiếu ≤ 0.5 · ✗ thiếu hơn 0.5.</p></section>
<section class="g2 sec">
  <div class="card"><h3>Writing · theo tiêu chí</h3>${critBox('W')}<h3 style="margin-top:14px">Speaking · theo tiêu chí</h3>${critBox('S')}<p class="mute">Trung bình 3 bài gần nhất (0–9), vạch = mục tiêu. Speaking chưa chấm Phát âm.</p></div>
  <div class="card"><h3>Listening · theo dạng câu</h3>${qtBox('L')}<h3 style="margin-top:14px">Reading · theo dạng câu</h3>${qtBox('R')}<p class="mute">% đúng trong 5 bài gần nhất; vạch 75% ≈ 30/40 ≈ band 7.0.</p></div>
</section>
<section class="card sec"><h3>Phương hướng</h3>${dir.length ? `<ol class="dir">${dir.map(([c, t]) => `<li class="${c}">${t}</li>`).join('')}</ol>` : '<p class="ok">Đúng tiến độ — tiếp tục bài hôm nay.</p>'}
  <div class="row" style="margin-top:10px"><button class="btn" ${tt.attrs} ${AI.ok() ? '' : 'disabled'}>${tt.done ? 'Học tiếp' : 'Làm bài hôm nay'}: ${esc(tt.n)}</button>${n.redo + n.due ? '<button class="btn ghost" data-act="go" data-to="on-tap">Ôn thẻ</button>' : ''}</div></section>
<section class="card sec"><h3>Kế hoạch 7 ngày (1 bước/ngày, ~20 phút + ôn thẻ)</h3>
${plan.length ? `<table class="stack"><thead><tr><th>Ngày</th><th>Việc</th><th>Phút</th><th>Nội dung</th></tr></thead><tbody>${plan.map((p, i) => `<tr><td>${p.d === today() ? '<b>Hôm nay</b>' : WEEKDAYS[pd(p.d).getDay()] + ' ' + fmtD(p.d)}</td><td>${p.done ? esc(p.n) : '<b>' + esc(p.n) + '</b>'}</td><td>${p.mins ? p.mins + "' + ôn thẻ" : '—'}</td><td>${esc(p.why)}</td></tr>`).join('')}</tbody></table>` : '<p class="mute">Làm xong 4 bài đầu vào để có kế hoạch.</p>'}
<p class="mute">Mỗi unit 5 bước; chỉ bước Kiểm tra nhỏ chặn tiến độ (chưa đạt thì học bù rồi kiểm tra lại, có thể làm ngay trong ngày). Làm nhanh hơn 1 bước/ngày thì kế hoạch tự dồn lên.</p></section>
<section class="card sec"><h3>Phân tích sâu bằng AI</h3><p class="mute">Gửi số liệu tổng hợp ở trên (không gửi bài làm) để AI nhận xét thẳng và đề xuất kế hoạch.</p><div id="coach"></div>${AI.ok() ? '<button class="btn ghost" data-act="coach">Phân tích & lập kế hoạch</button>' : ''}</section>
<details class="card sec"><summary>Giới hạn của đánh giá này</summary>
<p class="mute">• Band là <b>ước tính</b> từ đề do AI soạn và AI chấm theo band descriptors công khai — gần với thi thật nhưng không thay được bài thi thử chính thức. Trước khi đăng ký, nên làm 1 đề thi thử đầy đủ (Cambridge IELTS) bấm giờ.</p>
<p class="mute">• Speaking được chấm trên bản chép lời: <b>không chấm Phát âm</b> (25% điểm Speaking). Hãy ghi âm và nhờ người có chuyên môn nghe.</p>
<p class="mute">• Listening/Reading mỗi bài chỉ 1 section/passage (10 câu) quy đổi ra thang 40 — sai 1 câu chênh khá nhiều band, vì vậy app luôn lấy trung bình nhiều bài.</p></details>`;
  },
};
UI.views['danh-gia'] = {
  html() {
    const wait = loadingBlock(); if (wait) return `<h1>Đủ thi chưa?</h1>${wait}`;
    if (!Sessions.loaded) { Sessions.load(); return '<h1>Đủ thi chưa?</h1><p class="skel">Đang tổng hợp các bài đã làm…</p>'; }
    return Ready.html();
  },
};
ACT.coach = async b => {
  b.disabled = true; const box = $('#coach'); box.innerHTML = '<p class="skel">AI đang phân tích…</p>';
  const R = Ready.compute(), n = counts();
  const p = `Bạn là huấn luyện viên học ngôn ngữ chuyên IELTS, nói thẳng, cụ thể, không động viên suông. Người học Việt, chưa thi IELTS lần nào, mục tiêu IELTS ${Store.settings.ieltsType === 'general' ? 'General Training' : 'Academic'} ${R.T.toFixed(1)}, luyện 20–30 phút/ngày (1 bài kỹ năng + ôn thẻ L1–L4). Đề và chấm do AI làm, Speaking không chấm phát âm.
Giai đoạn hiện tại: ${R.ph} (0 đầu vào, 1 nền tảng cổng 5.5, 2 tăng tốc cổng 6.5, 3 về đích = mục tiêu).
Ước tính theo kỹ năng [kỹ năng, band ước tính, thấp nhất 3 bài gần nhất, số bài mức đề thật/3, 10 điểm gần nhất]: ${JSON.stringify(R.all.map(s => [s.sk, s.est, s.min, s.real, s.trend]))}.
Band tổng ước tính: ${R.overall}. Kết luận của app: ${Ready.VERD[R.verdict][0]}. Điều kiện chưa đạt: ${JSON.stringify(R.checks.filter(c => !c.ok).map(c => c.t + ' (' + c.d + ')'))}.
Tiêu chí Writing/Speaking (TB): ${JSON.stringify(R.crit)}. Listening/Reading theo dạng câu [đúng, tổng]: ${JSON.stringify(R.qt)}.
Thẻ ôn: ${n.all} thẻ, ${n.redo} thẻ trượt chưa ôn lại, ${n.due} đến hạn, ${n.st[5]} đã thuộc.
Chỉ trả JSON: {"verdict": "1–2 câu kết luận thẳng thắn: đã đủ đi thi chưa và vì sao", "good": ["điểm mạnh"], "risks": ["rủi ro lớn nhất khi đi thi"], "plan": [{"day": "Ngày 1", "todo": "việc cụ thể 20–30 phút"}], "rule": "1 nguyên tắc quan trọng nhất tuần tới"}`;
  try {
    const r = await AI.json(p, {modelTier: 'default', cache: false});
    box.innerHTML = `<p><b>${esc(r.verdict)}</b></p>${arr(r.good).map(x => `<p class="ok">+ ${esc(x)}</p>`).join('')}${arr(r.risks).map(x => `<p class="bad">! ${esc(x)}</p>`).join('')}<table class="stack"><thead><tr><th>Ngày</th><th>Việc</th></tr></thead><tbody>${arr(r.plan).map(x => `<tr><td>${esc(x?.day)}</td><td>${esc(x?.todo)}</td></tr>`).join('')}</tbody></table>${r.rule ? `<p class="note">${esc(r.rule)}</p>` : ''}`;
  } catch (e) { box.innerHTML = `<p class="bad">${esc(AI.msg(e))}</p>`; }
  b.disabled = false;
};
