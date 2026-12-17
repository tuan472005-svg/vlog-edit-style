/* pro.js — Tour guide (EN) + MC: khung bài nói, AI soạn/kiểm chứng/so sánh (có nguồn), luyện nói chấm nghiêm, bài nói cũng ôn theo L1–L4 */
'use strict';
const MC_GUIDE = {
  open: {why: 'Chào mừng, tạo không khí, nêu lý do sự kiện. 30–60 giây, năng lượng cao, nhìn khán giả.',
    ex: [["Good evening, ladies and gentlemen, and welcome to [sự kiện]!", 'Xin chào quý vị, chào mừng đến với…'],
      ["It's a real pleasure to see so many familiar faces here tonight.", 'Thật vui khi thấy nhiều gương mặt thân quen tối nay'],
      ["Before we begin, may I kindly ask everyone to switch your phones to silent mode.", 'Trước khi bắt đầu, xin quý vị vui lòng chuyển điện thoại sang chế độ im lặng']]},
  vip: {why: 'Giới thiệu đại biểu theo thứ tự chức vụ cao → thấp; đọc đúng tên, chức danh; dừng để khán giả vỗ tay.',
    ex: [["Please allow me to introduce our distinguished guests.", 'Cho phép tôi được giới thiệu các vị khách quý'],
      ["We are honoured to have with us today [tên], [chức danh].", 'Chúng tôi vinh dự được đón tiếp…'],
      ["Let's give them a warm round of applause.", 'Xin một tràng pháo tay nồng nhiệt']]},
  agenda: {why: 'Nêu ngắn gọn các phần chính và thời lượng để khán giả nắm nhịp chương trình.',
    ex: [["Tonight's programme consists of three main parts.", 'Chương trình tối nay gồm ba phần chính'],
      ["First, we'll hear an opening speech from [ai].", 'Đầu tiên là phát biểu khai mạc của…'],
      ["After that, dinner will be served, followed by our awards ceremony.", 'Sau đó là tiệc tối, tiếp theo là lễ trao giải']]},
  trans: {why: 'Câu chuyển mượt: tóm 1 ý của tiết mục trước → giới thiệu tiết mục sau → mời lên sân khấu.',
    ex: [["Thank you, [tên], for those inspiring words.", 'Cảm ơn… vì những chia sẻ truyền cảm hứng'],
      ["Now, it's my great pleasure to invite [tên] to the stage.", 'Bây giờ, tôi rất hân hạnh mời… lên sân khấu'],
      ["Speaking of [chủ đề], our next performance is all about that.", 'Nhân nói về…, tiết mục tiếp theo chính là…']]},
  interact: {why: 'Câu hỏi nhanh, mini game, mời khán giả tham gia — giữ năng lượng phòng.',
    ex: [["Can I see a show of hands — who's here for the first time?", 'Ai đến đây lần đầu, giơ tay giúp tôi nào?'],
      ["Let's make some noise for our team!", 'Một tràng reo hò cho đội của chúng ta nào!'],
      ["I've got a quick quiz for you, and the first correct answer wins a prize.", 'Tôi có câu đố nhanh, ai trả lời đúng đầu tiên sẽ có quà']]},
  fix: {why: 'Câu chữa cháy khi có sự cố: bình tĩnh, hài hước nhẹ, không đổ lỗi, báo thời gian chờ.',
    ex: [["It seems we're having a small technical issue. Please bear with us for a moment.", 'Có vẻ chúng ta gặp chút trục trặc kỹ thuật, xin quý vị chờ trong giây lát'],
      ["While our team is fixing that, let me share a quick story.", 'Trong lúc đội kỹ thuật xử lý, tôi xin kể một câu chuyện nhỏ'],
      ["Thank you for your patience — we're back on track!", 'Cảm ơn quý vị đã kiên nhẫn — chương trình tiếp tục!']]},
  close: {why: 'Cảm ơn đại biểu, nhà tài trợ, ban tổ chức, khán giả; dặn dò (chụp ảnh, ra về an toàn); chúc.',
    ex: [["That brings us to the end of tonight's programme.", 'Chương trình tối nay đến đây là kết thúc'],
      ["Once again, a big thank you to our sponsors and organising team.", 'Một lần nữa, xin cảm ơn các nhà tài trợ và ban tổ chức'],
      ["Have a safe trip home, and we hope to see you again soon!", 'Chúc quý vị về nhà an toàn và hẹn gặp lại!']]},
};
const MCSIT_GUIDE = {sign: 'Bối cảnh / dấu hiệu nhận biết — app dùng phần này làm đề luyện phản xạ.', steps: 'Các bước xử lý, mỗi dòng 1 bước.', lines: 'Câu mẫu, mỗi dòng: EN — VI.', avoid: 'Điều cần tránh, mỗi dòng 1 ý.'};
const KIND = {
  tour: {route: 'tour', mod: 'tour', name: 'Bài thuyết minh', secs: TOUR_SECS},
  mcscript: {route: 'mc', mod: 'mc', name: 'Kịch bản MC', secs: MC_SECS.map(s => ({...s, ...MC_GUIDE[s.k]}))},
  mcsit: {route: 'mc', mod: 'mc', name: 'Tình huống MC', single: true, secs: MCSIT_SECS.map(s => ({...s, why: MCSIT_GUIDE[s.k]}))},
};
const MC_EVENTS = ['Hội thảo / Hội nghị', 'Đám cưới', 'Gala / Tất niên', 'Khai trương / Ra mắt sản phẩm', 'Lễ trao giải', 'Sự kiện cộng đồng / Từ thiện'];
const splitLine = s => { const m = String(s).split(/\s+[—–-]\s+|\s*\|\s*|\t/); return m.length >= 2 ? {x: m[0].trim(), v: m.slice(1).join(' · ').trim()} : null; };
const httpsLink = (u, t) => /^https:\/\//i.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t || u)}</a>` : esc(t || u || '');

const Pro = {
  web: false,
  list(kind) { return [...Store.talks.values()].filter(t => t.kind === kind).sort((a, b) => (SRS.isDue(b) - SRS.isDue(a)) || (b.ua || 0) - (a.ua || 0)); },
  due() { const t = today(); return [...Store.talks.values()].filter(x => SRS.isDue(x, t)); },
  st(r) { return (UI.state['pro_' + r] ||= {view: 'list', tab: r === 'mc' ? 'mcscript' : 'tour', type: 'all'}); },
  blank(kind, o = {}) {
    const secs = {}; for (const s of KIND[kind].secs) secs[s.k] = {s: '', n: ''};
    return {id: nid('t'), kind, title: o.title || '', type: o.type || (kind === 'tour' ? 'site' : kind === 'mcscript' ? MC_EVENTS[0] : ''), secs, notes: [], phrases: [], sources: [], st: 0, h: [], ca: today()};
  },
  copy(t) { return JSON.parse(JSON.stringify(t)); },
  filled(t) { return KIND[t.kind].secs.filter(s => (t.secs?.[s.k]?.s || '').trim()).length; },
  ai(o) { return {modelTier: 'default', cache: false, ...(o?.web && Pro.web ? {webSearch: true} : {})}; },
  addCard(x, v, mod, src) {
    if (!x || !v) return false;
    if (dupOf(x)) { toast('Đã có trong kho.'); return true; }
    let r = null; try { r = CLS.rules ? CLS.classify(x, v, src) : null; } catch (e) {}
    return Store.add([newCard({x, v, s: src, m: mod, c: r?.c || (mod === 'tour' ? 1201 : 9901), cf: r?.cf || '—'})]);
  },
};

/* =============================== DANH SÁCH =============================== */
function guideHtml(kind) {
  const K = KIND[kind], mod = K.mod;
  return K.secs.map((s, i) => `<details class="card flat" style="margin:6px 0"><summary>${i + 1}. ${esc(s.n)}</summary><p class="mute">${esc(s.why || '')}</p>${(s.ex || []).map(([en, vi]) => `<p>• <b>${esc(en)}</b><br><small>${esc(vi)}</small><br><span class="row" style="margin-top:4px">${playBtn(en, 'en')}<button class="btn ghost sm" data-act="proCard" data-x="${esc(en)}" data-v="${esc(vi)}" data-m="${mod}">+ Thẻ ôn</button></span></p>`).join('')}</details>`).join('');
}
function talkItem(t) {
  const last = (t.h || []).filter(h => h[3] != null).slice(-1)[0];
  return `<button class="item" data-act="proOpen" data-id="${esc(t.id)}"><span style="display:block"><span class="t" style="display:block">${esc(t.title || '(chưa đặt tên)')}</span><span class="v" style="display:block">${t.kind === 'tour' ? esc(TOUR_TYPES[t.type]?.n || '') : esc(t.type || '')} · ${Pro.filled(t)}/${KIND[t.kind].secs.length} phần${last ? ' · lần gần nhất ' + last[3] + '/100' : ''}</span></span><span class="meta">${lvChip(t)}${SRS.isDue(t) ? '<span class="chip lv1">Đến hạn</span>' : t.due && t.st >= 1 && t.st <= 4 ? `<span class="chip">${fmtD(t.due)}</span>` : ''}</span></button>`;
}
function listHtml(r) {
  const S = Pro.st(r);
  if (r === 'tour') {
    const all = Pro.list('tour'), list = S.type === 'all' ? all : all.filter(t => t.type === S.type);
    const cards = Store.live().filter(c => c.m === 'tour');
    return `<h1>Tour guide tiếng Anh</h1>
<p class="mute">Mỗi bài thuyết minh theo khung 6 phần. Bạn tự viết/nạp kiến thức, AI gợi ý bổ sung – so sánh – kiểm chứng (có nguồn), rồi luyện nói từng phần và được chấm nghiêm. Bài đạt sẽ vào lịch ôn L1 → L4 như thẻ.</p>
<div class="g2 sec"><div class="card"><h3>Khung 1 bài thuyết minh</h3>${guideHtml('tour')}</div>
<div class="card"><h3>4 loại tour</h3>${Object.entries(TOUR_TYPES).map(([k, o]) => `<p><b>${esc(o.n)}</b><br><span class="mute">${esc(o.tip)}</span></p>`).join('')}</div></div>
<div class="row sec"><h2 style="margin:0;flex:1">Bài thuyết minh (${all.length})</h2><button class="btn" data-act="proNew" data-kind="tour">+ Bài mới</button></div>
<div class="row" style="margin:8px 0"><button class="chip ${S.type === 'all' ? 'on' : ''}" data-act="proType" data-r="tour" data-t="all">Tất cả</button>${Object.entries(TOUR_TYPES).map(([k, o]) => `<button class="chip ${S.type === k ? 'on' : ''}" data-act="proType" data-r="tour" data-t="${k}">${esc(o.n)}</button>`).join('')}</div>
<div class="list">${list.map(talkItem).join('') || '<p class="mute">Chưa có bài nào.</p>'}</div>
<div class="card sec"><div class="row"><h3 style="flex:1;margin:0">Câu mẫu tour (${cards.length} thẻ)</h3><button class="btn ghost sm" data-act="cardNew" data-m="tour">+ Câu mẫu</button><button class="btn sm" data-act="proDrill" data-m="tour" ${cards.length ? '' : 'disabled'}>Ôn thẻ tour</button></div>
<div class="list" style="margin-top:8px">${cards.slice(0, 40).map(c => `<button class="item" data-act="cardEdit" data-id="${esc(c.id)}"><span style="display:block"><span class="t" style="display:block">${esc(c.x)}</span><span class="v" style="display:block">${esc(c.v)}</span></span><span class="meta">${lvChip(c)}</span></button>`).join('')}</div></div>`;
  }
  const tab = S.tab;
  const tabs = `<div class="tabs"><button class="chip ${tab === 'mcscript' ? 'on' : ''}" data-act="proTab" data-t="mcscript">Kịch bản</button><button class="chip ${tab === 'mcsit' ? 'on' : ''}" data-act="proTab" data-t="mcsit">Xử lý tình huống</button><button class="chip ${tab === 'cards' ? 'on' : ''}" data-act="proTab" data-t="cards">Câu mẫu & kiến thức</button></div>`;
  let body = '';
  if (tab === 'mcscript') body = `<div class="g2"><div class="card"><h3>Khung 1 chương trình</h3>${guideHtml('mcscript')}</div><div class="card"><h3>Nguyên tắc MC</h3>${MC_TIPS.map(t => `<p>• ${esc(t)}</p>`).join('')}</div></div>
<div class="row sec"><h2 style="margin:0;flex:1">Kịch bản (${Pro.list('mcscript').length})</h2><button class="btn" data-act="proNew" data-kind="mcscript">+ Kịch bản mới</button></div><div class="list">${Pro.list('mcscript').map(talkItem).join('') || '<p class="mute">Chưa có kịch bản.</p>'}</div>`;
  else if (tab === 'mcsit') body = `<p class="mute">Mỗi tình huống: dấu hiệu → các bước xử lý → câu mẫu → điều cần tránh. "Luyện phản xạ": app đưa tình huống, bạn phải lên tiếng trong 20 giây; AI chấm bình tĩnh – đúng cách – ngôn ngữ – tốc độ.</p>
<div class="row sec"><h2 style="margin:0;flex:1">Tình huống (${Pro.list('mcsit').length})</h2><button class="btn" data-act="proNew" data-kind="mcsit">+ Tình huống mới</button></div><div class="list">${Pro.list('mcsit').map(talkItem).join('') || '<p class="mute">Chưa có tình huống.</p>'}</div>`;
  else {
    const cards = Store.live().filter(c => c.m === 'mc');
    body = `<div class="row"><p class="mute" style="flex:1">Câu mẫu, cách nói hay, kiến thức MC mới — mỗi thẻ vào lịch ôn L1–L4.</p><button class="btn ghost sm" data-act="cardNew" data-m="mc">+ Câu mẫu / kiến thức</button><button class="btn sm" data-act="proDrill" data-m="mc" ${cards.length ? '' : 'disabled'}>Ôn thẻ MC</button></div>
<div class="list" style="margin-top:8px">${cards.map(c => `<button class="item" data-act="cardEdit" data-id="${esc(c.id)}"><span style="display:block"><span class="t" style="display:block">${esc(c.x)}</span><span class="v" style="display:block">${esc(c.v)}</span></span><span class="meta">${lvChip(c)}</span></button>`).join('') || '<p class="mute">Chưa có thẻ MC.</p>'}</div>`;
  }
  return `<h1>MC</h1><p class="mute">Kịch bản dẫn chương trình, xử lý tình huống, câu mẫu & kiến thức mới. Kịch bản và tình huống cũng được ôn theo L1 → L4; trượt là phải luyện lại.</p>${tabs}${body}`;
}

/* =============================== SOẠN BÀI =============================== */
function editHtml(r) {
  const S = Pro.st(r), t = S.draft, K = KIND[t.kind];
  const typeSel = t.kind === 'tour' ? `<select data-f="type">${Object.entries(TOUR_TYPES).map(([k, o]) => `<option value="${k}" ${t.type === k ? 'selected' : ''}>${esc(o.n)}</option>`).join('')}</select>`
    : t.kind === 'mcscript' ? `<input data-f="type" list="mcev" value="${esc(t.type)}"><datalist id="mcev">${MC_EVENTS.map(e => `<option value="${esc(e)}">`).join('')}</datalist>` : '';
  const secs = K.secs.map(s => {
    const v = t.secs[s.k] || {s: '', n: ''};
    return `<div class="card sec-card" style="margin-top:12px"><div class="row"><h3 style="margin:0;flex:1">${esc(s.n)}</h3>${!K.single && AI.ok() ? `<button class="btn ghost sm" data-act="proSec" data-k="${s.k}">AI viết mẫu phần này</button>` : ''}</div><p class="mute">${esc(s.why || '')}</p>
${K.single ? `<textarea data-f="secs.${s.k}.s" placeholder="${esc(s.n)}">${esc(v.s)}</textarea>`
      : `<label>Lời nói (tiếng Anh)</label><textarea data-f="secs.${s.k}.s" placeholder="${esc((s.ex || [])[0]?.[0] || '')}">${esc(v.s)}</textarea><label>Ý chính / thông tin (tiếng Việt) — dùng làm gợi ý khi luyện</label><textarea data-f="secs.${s.k}.n" style="min-height:60px">${esc(v.n)}</textarea>`}</div>`;
  }).join('');
  const notes = (t.notes || []).map((n, i) => `<p>• ${esc(n.t)}${n.src ? ' — ' + httpsLink(n.src, 'nguồn') : ''} <small class="mute">${fmtD(n.d)}</small> <button class="btn ghost sm" data-act="proNoteDel" data-i="${i}" aria-label="Xoá">✕</button></p>`).join('');
  const phr = (t.phrases || []).map((p, i) => `<p>• <b>${esc(p.x)}</b> — ${esc(p.v)} <span class="row" style="display:inline-flex">${playBtn(p.x, 'en')}<button class="btn ghost sm" data-act="proPhCard" data-i="${i}">+ Thẻ</button><button class="btn ghost sm" data-act="proPhDel" data-i="${i}" aria-label="Xoá">✕</button></span></p>`).join('');
  const src = (t.sources || []).map(s => `<li>${httpsLink(s.url, s.title)}</li>`).join('');
  return `<div class="rv wide"><div class="row"><button class="btn ghost sm" data-act="proBack">← Danh sách</button><span class="chip">${esc(K.name)}</span>${t.id && Store.talks.has(t.id) ? lvChip(t) : '<span class="chip">Mới</span>'}<span class="sp"></span>${Store.talks.has(t.id) ? '<button class="btn ghost sm" data-act="proDel">Xoá</button>' : ''}<button class="btn ghost" data-act="proSave">Lưu</button><button class="btn" data-act="proPractice">${t.kind === 'mcsit' ? 'Luyện phản xạ' : 'Luyện nói & chấm'}</button></div>
<div class="g2" style="margin-top:12px"><div><label>Tên ${t.kind === 'tour' ? 'điểm / chủ đề (vd: Văn Miếu – Quốc Tử Giám)' : t.kind === 'mcsit' ? 'tình huống' : 'chương trình'}</label><input data-f="title" value="${esc(t.title)}"></div>${typeSel ? `<div><label>${t.kind === 'tour' ? 'Loại tour' : 'Loại sự kiện'}</label>${typeSel}</div>` : ''}</div>
${t.kind === 'tour' ? `<p class="mute">${esc(TOUR_TYPES[t.type]?.tip || '')}</p>` : ''}
${AI.ok() ? `<div class="card flat sec"><div class="row"><b style="flex:1">Trợ lý AI${Pro.web ? ' (có tra cứu web + nguồn)' : ' (không có tra cứu web ở chế độ này — hãy tự kiểm tra lại số liệu)'}</b>
<button class="btn ghost sm" data-act="proDraft">${Pro.filled(t) ? 'Soạn lại toàn bài' : 'Soạn khung toàn bài'}</button><button class="btn ghost sm" data-act="proSuggest">Gợi ý bổ sung & so sánh</button>${t.kind !== 'mcsit' ? '<button class="btn ghost sm" data-act="proVerify">Kiểm chứng thông tin</button>' : ''}</div><div id="proAI" class="ai-out"></div></div>` : ''}
${secs}
<div class="g2 sec"><div class="card"><h3>Kiến thức mới góp nhặt</h3>${notes || '<p class="mute">Chưa có — thêm điều bạn vừa biết (số liệu, giai thoại, mẹo…). AI sẽ dùng khi gợi ý & so sánh.</p>'}
<div class="row"><input id="proNote" placeholder="Vd: Bia tiến sĩ đặt trên lưng rùa đá — rùa tượng trưng cho trường tồn" style="flex:1" autocomplete="off"><button class="btn ghost sm" data-act="proNoteAdd">Thêm</button></div></div>
<div class="card"><h3>Câu mẫu của bài</h3>${phr || '<p class="mute">Chưa có câu mẫu.</p>'}<div class="row"><input id="proPh" placeholder="EN — VI, vd: It dates back to 1070 — Nó có từ năm 1070" style="flex:1" autocomplete="off"><button class="btn ghost sm" data-act="proPhAdd">Thêm</button></div></div></div>
${src ? `<div class="card sec src"><h3>Nguồn đã dùng</h3><ul>${src}</ul></div>` : ''}</div>`;
}
function setPath(o, path, val) { const ks = path.split('.'); let cur = o; for (let i = 0; i < ks.length - 1; i++) cur = (cur[ks[i]] ||= {}); cur[ks[ks.length - 1]] = val; }
function talkText(t, withNotes = true) {
  return KIND[t.kind].secs.map(s => { const v = t.secs?.[s.k] || {}; return `[${s.n}]\n${v.s || '(trống)'}${withNotes && v.n ? '\nÝ chính: ' + v.n : ''}`; }).join('\n\n');
}
const ProAI = {
  box() { return $('#proAI'); },
  busy(msg) { const b = this.box(); if (b) b.innerHTML = `<p class="skel">${esc(msg)}</p>`; },
  fail(e) { const b = this.box(); if (b) b.innerHTML = `<p class="bad">${esc(AI.msg(e))}</p>`; },
  ctx(t) {
    const K = KIND[t.kind];
    const what = t.kind === 'tour' ? `bài thuyết minh tiếng Anh cho khách quốc tế, loại "${TOUR_TYPES[t.type]?.n}" (${TOUR_TYPES[t.type]?.tip}), chủ đề "${t.title}"`
      : t.kind === 'mcscript' ? `kịch bản MC song ngữ (lời dẫn tiếng Anh, ghi chú tiếng Việt) cho sự kiện "${t.type}": "${t.title}"` : `tình huống MC cần xử lý: "${t.title}"`;
    return `Người học là người Việt luyện ${t.kind === 'tour' ? 'làm hướng dẫn viên du lịch tiếng Anh' : 'dẫn chương trình (MC) tiếng Anh'}. Đây là ${what}. Khung gồm các phần: ${K.secs.map(s => `${s.k} = ${s.n}`).join('; ')}.
Kiến thức người học tự góp nhặt: ${(t.notes || []).map(n => n.t).join(' | ') || '(chưa có)'}.`;
  },
  async draft(r) {
    const S = Pro.st(r), t = S.draft;
    if (!t.title.trim()) return toast('Nhập tên trước.');
    if (Pro.filled(t) && !(await UI.confirm('Soạn lại sẽ ghi đè lời nói hiện có ở các phần. Tiếp tục?', 'Soạn lại'))) return;
    this.busy(`AI đang soạn${Pro.web ? ' và tra cứu nguồn' : ''} (thường 30–90 giây)…`);
    const K = KIND[t.kind];
    const shape = t.kind === 'mcsit' ? `{"secs":{"sign":{"s":"bối cảnh cụ thể, tiếng Việt"},"steps":{"s":"1. ...\\n2. ..."},"lines":{"s":"EN — VI\\nEN — VI"},"avoid":{"s":"- ...\\n- ..."}},"phrases":[{"x":"EN","v":"VI"}],"sources":[]}`
      : `{"secs":{${K.secs.map(s => `"${s.k}":{"s":"lời nói tiếng Anh","n":"ý chính tiếng Việt"}`).join(',')}},"phrases":[{"x":"câu/cụm EN hay","v":"nghĩa VI"}],"facts":[{"t":"số liệu/sự kiện quan trọng (tiếng Việt)","src":"https://..."}],"sources":[{"url":"https://...","title":"..."}]}`;
    const p = `${this.ctx(t)}
Hãy soạn ${t.kind === 'mcsit' ? 'hướng dẫn xử lý tình huống này' : 'toàn bộ bài theo khung'}. Yêu cầu:
${t.kind === 'tour' ? `- Mỗi phần 50–120 từ tiếng Anh tự nhiên, câu ngắn dễ nói, giọng thân thiện; phần "compare" phải so sánh với điều khách quốc tế đã biết (vd Văn Miếu ↔ Harvard/Oxford; tôn giáo ↔ tôn giáo phương Tây; món ăn ↔ món tương tự ở nước khách) và nêu cả điểm giống lẫn khác; phần "story" có 1 giai thoại + chỗ [trải nghiệm của bạn] để người học tự điền.
- CHỈ dùng thông tin chính xác, có thể kiểm chứng (năm, tên, số liệu); điều chưa chắc thì ghi rõ "according to legend" hoặc bỏ. ${Pro.web ? 'Tra cứu web để kiểm chứng và ghi nguồn (URL https) vào "facts"/"sources".' : 'Không bịa nguồn; để "sources" rỗng nếu không chắc.'}` : t.kind === 'mcscript' ? '- Lời dẫn tiếng Anh trang trọng – ấm áp, mỗi phần 40–100 từ, có [chỗ trống] cho tên người/thời gian; "n" ghi chú tiếng Việt (thời điểm, lưu ý).' : '- Bước xử lý cụ thể, thực tế; câu mẫu tiếng Anh tự nhiên, ngắn, kèm nghĩa tiếng Việt; không đổ lỗi cho ai trước khán giả.'}
- "phrases": 6–10 câu/cụm tiếng Anh hay nhất của bài để ôn (kèm nghĩa tiếng Việt).
Chỉ trả JSON đúng dạng: ${shape}`;
    try {
      const j = await AI.json(p, Pro.ai({web: t.kind === 'tour'}));
      if (!j?.secs) throw {code: 'invalid_json'};
      for (const s of K.secs) { const v = j.secs[s.k]; if (v && (v.s || v.n)) t.secs[s.k] = {s: str(v.s), n: str(v.n || t.secs[s.k]?.n)}; }
      for (const ph of arr(j.phrases)) if (ph?.x && !t.phrases.some(q => q.x === ph.x)) t.phrases.push({x: str(ph.x), v: str(ph.v)});
      for (const f of arr(j.facts)) if (f?.t) t.notes.push({t: str(f.t), d: today(), src: /^https:\/\//.test(f.src || '') ? f.src : ''});
      for (const s of arr(j.sources)) if (/^https:\/\//.test(s?.url || '') && !t.sources.some(x => x.url === s.url)) t.sources.push({url: s.url, title: str(s.title).slice(0, 120)});
      S.dirty = true; UI.render(true);
      toast('Đã soạn xong — đọc lại, sửa theo giọng của bạn và thêm trải nghiệm cá nhân.');
    } catch (e) { this.fail(e); }
  },
  async section(r, k) {
    const S = Pro.st(r), t = S.draft, sec = KIND[t.kind].secs.find(s => s.k === k);
    if (!t.title.trim()) return toast('Nhập tên trước.');
    this.busy(`AI đang viết phần "${sec.n}"…`);
    const p = `${this.ctx(t)}
Các phần hiện có:
${talkText(t)}
Viết lại phần "${sec.n}" (${sec.why}). Tiếng Anh tự nhiên, 50–120 từ, nối mạch với các phần khác; chỉ dùng thông tin chính xác. Kèm ý chính tiếng Việt.
Chỉ trả JSON: {"s":"lời nói tiếng Anh","n":"ý chính tiếng Việt","why":"vì sao viết như vậy (tiếng Việt, 1 câu)"}`;
    try {
      const j = await AI.json(p, Pro.ai({web: false}));
      const b = this.box();
      if (b) b.innerHTML = `<div class="card"><h3>Bản mẫu: ${esc(sec.n)}</h3><p>${esc(j.s)}</p><p class="mute">${esc(j.n)}</p><p class="mute">${esc(j.why || '')}</p><div class="row">${playBtn(str(j.s), 'en')}<button class="btn sm" data-act="proUseSec" data-k="${k}">Dùng bản này</button></div></div>`;
      S.lastSec = {k, s: str(j.s), n: str(j.n)};
    } catch (e) { this.fail(e); }
  },
  async suggest(r) {
    const S = Pro.st(r), t = S.draft;
    if (!t.title.trim()) return toast('Nhập tên trước.');
    this.busy(`AI đang tìm điều nên bổ sung và gợi ý so sánh${Pro.web ? ' (có tra cứu)' : ''}…`);
    const p = `${this.ctx(t)}
Bài hiện tại:
${talkText(t)}
Hãy (1) gợi ý 3–5 thông tin/giai thoại NÊN BỔ SUNG (chính xác, cụ thể, có năm/số liệu)${t.kind === 'tour' ? '; (2) 3 cách SO SÁNH/LIÊN HỆ cho khách quốc tế (với trường đại học, tôn giáo, lễ hội, món ăn, công trình… ở phương Tây/châu Á), mỗi cách nêu điểm giống và điểm khác' : '; (2) 3 ý tưởng làm chương trình cuốn hút hơn (tương tác, chuyển cảnh, câu chốt)'}; (3) chỉ ra chỗ yếu/thiếu trong bài (phần nào còn trống, câu nào khó nói, thông tin nào nghi sai).
${Pro.web ? 'Tra cứu web để kiểm chứng, ghi URL https nguồn cho từng thông tin.' : 'Không bịa nguồn.'}
Chỉ trả JSON: {"add":[{"t":"thông tin (tiếng Việt)","en":"câu tiếng Anh để nói","src":"https://..."}],"compare":[{"with":"đối tượng so sánh","same":"giống","diff":"khác","en":"câu tiếng Anh để nói"}],"weak":["..."]}`;
    try {
      const j = await AI.json(p, Pro.ai({web: t.kind === 'tour'}));
      S.sug = j;
      const b = this.box(); if (!b) return;
      b.innerHTML = `<div class="card"><h3>Nên bổ sung</h3>${arr(j.add).map((a, i) => `<p>• ${esc(a.t)}${a.src ? ' — ' + httpsLink(a.src, 'nguồn') : ''}<br><b>${esc(a.en || '')}</b> <button class="btn ghost sm" data-act="proSugNote" data-i="${i}">Lưu vào kiến thức</button></p>`).join('') || '<p class="mute">—</p>'}
<h3>${t.kind === 'tour' ? 'So sánh – liên hệ' : 'Ý tưởng'}</h3>${arr(j.compare).map((c, i) => `<p>• <b>${esc(c.with || '')}</b>${c.same ? `<br>Giống: ${esc(c.same)}` : ''}${c.diff ? `<br>Khác: ${esc(c.diff)}` : ''}${c.en ? `<br><i>${esc(c.en)}</i>` : ''} ${t.kind === 'tour' ? `<button class="btn ghost sm" data-act="proSugCmp" data-i="${i}">Chèn vào phần So sánh</button>` : ''}</p>`).join('') || '<p class="mute">—</p>'}
${arr(j.weak).length ? `<h3>Chỗ còn yếu</h3>${arr(j.weak).map(w => `<p class="warn">! ${esc(w)}</p>`).join('')}` : ''}</div>`;
    } catch (e) { this.fail(e); }
  },
  async verify(r) {
    const S = Pro.st(r), t = S.draft;
    if (!Pro.filled(t)) return toast('Bài chưa có nội dung để kiểm chứng.');
    this.busy(Pro.web ? 'AI đang tra cứu để kiểm chứng từng thông tin (có thể mất 1–2 phút)…' : 'Không có tra cứu web ở chế độ này — AI chỉ kiểm tra theo hiểu biết, hãy tự xác minh lại.');
    const p = `${this.ctx(t)}
Kiểm chứng CHÍNH XÁC từng thông tin thực tế (năm, tên, số liệu, sự kiện, so sánh) trong bài sau. Không bỏ sót; không khen chung chung.
${talkText(t, false)}
${Pro.web ? 'Tra cứu web; mỗi kết luận phải kèm URL https nguồn đáng tin.' : 'Không có tra cứu web: ghi "chưa chắc" cho điều không chắc chắn, không bịa nguồn.'}
Chỉ trả JSON: {"items":[{"claim":"trích thông tin trong bài","verdict":"đúng|sai|chưa chắc","fix":"thông tin đúng / cách nói an toàn hơn (tiếng Anh)","src":"https://..."}],"summary":"kết luận ngắn tiếng Việt"}`;
    try {
      const j = await AI.json(p, Pro.ai({web: true}));
      const b = this.box(); if (!b) return;
      const cls = v => /sai/i.test(v) ? 'bad' : /đúng/i.test(v) ? 'ok' : 'warn';
      b.innerHTML = `<div class="card"><h3>Kiểm chứng</h3><p>${esc(j.summary || '')}</p>${arr(j.items).map(it => `<p><span class="${cls(it.verdict)}"><b>${esc(it.verdict || '?')}</b></span> — ${esc(it.claim)}${it.fix ? `<br>→ ${esc(it.fix)}` : ''}${it.src ? '<br>' + httpsLink(it.src, 'nguồn') : ''}</p>`).join('')}</div>`;
      for (const it of arr(j.items)) if (/^https:\/\//.test(it?.src || '') && !t.sources.some(x => x.url === it.src)) t.sources.push({url: it.src, title: str(it.claim).slice(0, 80)});
      S.dirty = true;
    } catch (e) { this.fail(e); }
  },
};

/* =============================== LUYỆN NÓI =============================== */
function practiceHtml(r) {
  const S = Pro.st(r), P = S.p, t = P.t, K = KIND[t.kind];
  if (t.kind === 'mcsit') {
    const lim = Number(Store.settings.reflexSec) || 20;
    return `<div class="rv"><div class="row"><span class="chip">Luyện phản xạ MC</span>${lvChip(t)}<span class="sp"></span><button class="btn ghost sm" data-act="proBack">Thoát</button></div>
<h2 style="margin-top:12px">${esc(t.title)}</h2><div class="note" style="font-size:18px">${esc(t.secs.sign?.s || t.title)}</div>
<p class="mute">Bạn đang cầm micro trên sân khấu. Lên tiếng xử lý ngay bằng tiếng Anh — bắt đầu nói trong ${lim} giây, nói 20–60 giây.</p>
<div class="ansbox">${micBtn('proAns', 'en')}<textarea id="proAns" placeholder="Bấm micro và nói…" autocomplete="off">${esc(P.ans.resp || '')}</textarea></div><div class="hint mute"></div>
<div class="row"><span class="timer mute" id="proT">0s</span><span class="sp"></span><button class="btn" data-act="proGrade">Xong & chấm</button></div>${P.err ? `<p class="bad">${esc(P.err)}</p>` : ''}</div>`;
  }
  const sec = K.secs[P.i], v = t.secs[sec.k] || {}, last = P.i === K.secs.length - 1;
  return `<div class="rv"><div class="row"><span class="chip">${esc(K.name)}: ${esc(t.title)}</span>${lvChip(t)}<span class="sp"></span><span class="mute">${P.i + 1}/${K.secs.length}</span><button class="btn ghost sm" data-act="proBack">Thoát</button></div><div class="prog" style="margin-top:8px"><i style="width:${P.i / K.secs.length * 100}%"></i></div>
<div class="card" style="margin-top:12px"><h2>${esc(sec.n)}</h2><p class="mute">${esc(sec.why || '')}</p>
${v.n ? `<div class="note"><b>Ý chính:</b> ${esc(v.n)}</div>` : '<p class="mute">Phần này chưa có ý chính — tự nói theo hiểu biết.</p>'}
<details ${P.peek[sec.k] ? 'open' : ''}><summary data-act="proPeek" data-k="${sec.k}">Xem kịch bản (buổi này sẽ không được tính ĐẠT)</summary><p>${esc(v.s || '(trống)')}</p></details>
<div class="ansbox" style="margin-top:12px">${micBtn('proAns', 'en')}<textarea id="proAns" placeholder="Bấm micro và nói phần này bằng tiếng Anh, như đang đứng trước khách…" autocomplete="off">${esc(P.ans[sec.k] || '')}</textarea></div><div class="hint mute"></div>
<div class="row"><span class="timer mute" id="proT">0s</span><span class="sp"></span>${P.i ? '<button class="btn ghost" data-act="proPrev">← Phần trước</button>' : ''}${last ? '<button class="btn" data-act="proGrade">Nộp & chấm</button>' : '<button class="btn" data-act="proNext">Phần tiếp →</button>'}</div>${P.err ? `<p class="bad">${esc(P.err)}</p>` : ''}</div></div>`;
}
function pSave(r) { const S = Pro.st(r), P = S.p; if (!P) return; const el = $('#proAns'); if (!el) return; const k = P.t.kind === 'mcsit' ? 'resp' : KIND[P.t.kind].secs[P.i].k; P.ans[k] = el.value; P.tm[k] = (P.tm[k] || 0) + (Date.now() - P.stepT0) / 1000; P.stepT0 = Date.now(); }
async function gradeTalk(r) {
  const S = Pro.st(r), P = S.p, t = P.t, K = KIND[t.kind];
  pSave(r); await Mic.stop();
  const said = t.kind === 'mcsit' ? (P.ans.resp || '') : K.secs.map(s => P.ans[s.k] || '').join(' ');
  if (wordsEN(said) < 15 && !(await UI.confirm('Bạn nói quá ít — chấm bây giờ chắc chắn CHƯA ĐẠT. Vẫn chấm?', 'Vẫn chấm'))) return;
  S.view = 'grading'; UI.render(true);
  let p;
  if (t.kind === 'mcsit') {
    const lim = Number(Store.settings.reflexSec) || 20;
    p = `Bạn là MC chuyên nghiệp song ngữ, chấm NGHIÊM phản xạ xử lý tình huống của học viên người Việt (bản chép lời do nhận dạng giọng nói — bỏ qua lỗi chính tả/đồng âm).
Tình huống: "${t.title}" — ${t.secs.sign?.s || ''}
Cách xử lý chuẩn đã ghi: ${t.secs.steps?.s || '(chưa có)'}; câu mẫu: ${t.secs.lines?.s || '(chưa có)'}; cần tránh: ${t.secs.avoid?.s || '(chưa có)'}.
Học viên nói (${Math.round(P.tm.resp || 0)} giây, giới hạn bắt đầu ${lim} giây): "${said}"
4 tiêu chí, mỗi tiêu chí 0–25: binh_tinh (giữ không khí, không hoảng, không đổ lỗi), dung_cach (đúng bước xử lý, thông báo rõ cho khán giả), ngon_ngu (tiếng Anh tự nhiên, lịch sự, đúng ngữ pháp), ngan_gon (đi thẳng vào việc, không lan man).
Chỉ trả JSON: {"crit":{"binh_tinh":20,"dung_cach":18,"ngon_ngu":17,"ngan_gon":18},"summary":"nhận xét 2 câu tiếng Việt","errors":[{"wrong":"...","right":"...","why":"tiếng Việt"}],"improve":["..."],"model":"cách xử lý mẫu bằng tiếng Anh (40–80 từ)","model_vi":"dịch nghĩa"}`;
  } else {
    p = `Bạn là ${t.kind === 'tour' ? 'giám khảo đào tạo hướng dẫn viên du lịch quốc tế' : 'MC chuyên nghiệp song ngữ đào tạo MC'}, chấm NGHIÊM phần nói tiếng Anh của học viên người Việt (bản chép lời do nhận dạng giọng nói — bỏ qua lỗi chính tả/đồng âm; không chấm phát âm).
${ProAI.ctx(t)}
Kịch bản tham khảo của học viên (để đối chiếu thông tin; KHÔNG yêu cầu thuộc nguyên văn):
${talkText(t)}
Học viên nói theo từng phần:
${K.secs.map(s => `[${s.k} · ${s.n}] (${Math.round(P.tm[s.k] || 0)} giây): "${P.ans[s.k] || ''}"`).join('\n')}
5 tiêu chí, mỗi tiêu chí 0–20: cau_truc (đủ các phần, đúng chức năng, chuyển ý mượt), noi_dung (${t.kind === 'tour' ? 'thông tin đúng, cụ thể, có số liệu; KHÔNG bịa; so sánh hợp lý có giống/khác' : 'đủ thông tin chương trình, tên – chức danh – thời gian rõ'}), ngon_ngu (trôi chảy, từ vựng, ngữ pháp), cuon_hut (${t.kind === 'tour' ? 'chào hỏi, câu hỏi, giai thoại, trải nghiệm cá nhân' : 'năng lượng, tương tác, câu chốt'}), phong_thai (lịch sự, phù hợp khách quốc tế/khán giả).
Một phần coi là "ok" khi nói được ý chính đúng chức năng của phần đó; phần bỏ trống hoặc lạc ý là không ok.
Chỉ trả JSON: {"crit":{"cau_truc":15,"noi_dung":15,"ngon_ngu":14,"cuon_hut":13,"phong_thai":15},"secs":{${K.secs.map(s => `"${s.k}":{"ok":true,"note":"nhận xét ngắn tiếng Việt"}`).join(',')}},"summary":"2–3 câu tiếng Việt","errors":[{"wrong":"trích chỗ sai","right":"sửa","why":"tiếng Việt"}],"facts_wrong":["thông tin nói sai/thiếu chính xác"],"improve":["3 việc cụ thể"],"model":"đoạn mẫu nâng cấp cho phần yếu nhất (tiếng Anh, 60–120 từ)"}`;
  }
  try {
    const j = await AI.json(p, {modelTier: 'complex', cache: false});
    const crit = {}; for (const [k, v] of Object.entries(j?.crit || {})) if (Number.isFinite(Number(v))) crit[k] = clamp(Math.round(Number(v)), 0, t.kind === 'mcsit' ? 25 : 20);
    if (Object.keys(crit).length < 3) throw {code: 'invalid_json'};
    const score = clamp(Object.values(crit).reduce((a, b) => a + b, 0), 0, 100);
    const secs = j.secs || {};
    const missing = t.kind === 'mcsit' ? [] : K.secs.filter(s => !(P.ans[s.k] || '').trim() || secs[s.k]?.ok === false).map(s => s.n);
    const peeked = Object.values(P.peek).some(Boolean);
    const lim = Number(Store.settings.reflexSec) || 20, slow = t.kind === 'mcsit' && P.firstMs != null && P.firstMs / 1000 > lim;
    const why = [];
    if (score < 75) why.push(`điểm ${score} < 75`);
    if (missing.length) why.push(`phần chưa đạt: ${missing.join(', ')}`);
    if (peeked) why.push('đã xem kịch bản khi nói');
    if (slow) why.push(`bắt đầu nói sau ${Math.round(P.firstMs / 1000)} giây (> ${lim} giây)`);
    const pass = !why.length;
    const cur = Store.talks.get(t.id) || t;
    let patch = null, srsMsg = '';
    if (!cur.st) { if (pass) { patch = SRS.learn(cur); srsMsg = `Đã thuộc bài lần đầu → L1 vào ${fmtD(patch.due)}.`; } else srsMsg = 'Bài mới: phải đạt 1 lần mới vào lịch L1.'; }
    else if (SRS.isDue(cur)) { patch = pass ? SRS.pass(cur) : SRS.fail(cur); srsMsg = pass ? (patch.st === 5 ? 'Qua L4 → THUỘC.' : `Lên ${LV_NAME[patch.st]} → ôn ${fmtD(patch.due)}.`) : `Trượt → bắt buộc luyện lại đến khi đạt, sau đó ${SRS.after({...cur, ...patch})}.`; }
    else srsMsg = 'Chưa đến hạn ôn — buổi này là luyện thêm, không đổi lịch.';
    const h = [...(patch?.h || cur.h || [])];
    if (!patch) h.push([today(), 'P', pass ? 1 : 0, score]); else h[h.length - 1] = [...h[h.length - 1], score];
    await Store.saveTalk({...cur, ...(patch || {}), h: h.slice(-30)});
    Store.saveSession({kind: 'talk', tk: t.kind, d: today(), ts: Date.now(), score, pass, title: t.title.slice(0, 80)});
    if (Store.settings.calOn && patch) Cal.sync();
    S.res = {score, crit, pass, why, secs, srsMsg, summary: str(j.summary), errors: arr(j.errors).filter(e => e?.right).map(e => ({wrong: str(e.wrong), right: str(e.right), why: str(e.why)})), facts: arr(j.facts_wrong).map(str).filter(Boolean), improve: arr(j.improve).map(str).filter(Boolean), model: str(j.model), model_vi: str(j.model_vi)};
    S.view = 'result';
  } catch (e) { P.err = 'Chưa chấm được: ' + AI.msg(e) + ' Phần đã nói vẫn còn — bấm chấm lại.'; S.view = 'practice'; }
  if (UI.route === r) UI.render(true);
}
function resultHtml(r) {
  const S = Pro.st(r), R = S.res, t = S.p.t, K = KIND[t.kind], cmax = t.kind === 'mcsit' ? 25 : 20;
  const names = {cau_truc: 'Cấu trúc', noi_dung: 'Nội dung', ngon_ngu: 'Ngôn ngữ', cuon_hut: 'Cuốn hút', phong_thai: 'Phong thái', binh_tinh: 'Bình tĩnh', dung_cach: 'Đúng cách', ngan_gon: 'Ngắn gọn'};
  return `<div class="rv"><h1>Kết quả · ${esc(t.title)}</h1>
<div class="row"><span class="verdict ${R.pass ? 'pass' : 'fail'}">${R.pass ? 'ĐẠT' : 'CHƯA ĐẠT'}</span><b style="font-size:40px;font-family:'Space Grotesk'">${R.score}/100</b><span class="mute">cần ≥ 75${K.single ? '' : ' và đạt mọi phần'}</span></div>
<div class="gauge"><i style="width:${R.score}%;background:${R.pass ? 'var(--ok)' : 'var(--bad)'}"></i><b class="tgt" style="left:75%"></b></div>
${R.why.length ? `<p class="bad">Chưa đạt vì: ${esc(R.why.join('; '))}.</p>` : ''}<p class="${R.pass ? 'ok' : 'bad'}"><b>${esc(R.srsMsg)}</b></p>
<div class="card">${R.summary ? `<h3>Nhận xét chung</h3><p>${esc(R.summary)}</p>` : ''}<div class="hbars">${Object.entries(R.crit).map(([k, v]) => `<div class="hb"><span>${esc(names[k] || k)}</span><span class="tr"><i style="width:${v / cmax * 100}%;background:${v / cmax >= 0.75 ? 'var(--ok)' : 'var(--warn)'}"></i></span><span>${v}/${cmax}</span></div>`).join('')}</div></div>
${K.single ? '' : `<div class="card sec"><h3>Từng phần</h3>${K.secs.map(s => { const x = R.secs[s.k] || {}; const ok = x.ok !== false && (S.p.ans[s.k] || '').trim(); return `<p><span class="${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'}</span> <b>${esc(s.n)}</b>${x.note || !ok ? ' — ' + esc(x.note || 'bỏ trống') : ''}</p>`; }).join('')}</div>`}
${R.facts.length ? `<div class="card sec"><h3>Thông tin cần kiểm tra lại</h3>${R.facts.map(f => `<p class="warn">! ${esc(f)}</p>`).join('')}</div>` : ''}
${R.errors.length ? `<div class="card sec"><h3>Lỗi cần sửa</h3>${R.errors.map((e, i) => `<p><span class="bad">✗ ${esc(e.wrong)}</span> → <b class="ok">${esc(e.right)}</b> <button class="btn ghost sm" data-act="proErr" data-i="${i}">+ Thẻ</button><br><small>${esc(e.why)}</small></p>`).join('')}</div>` : ''}
<div class="card sec"><h3>Hướng tiếp theo</h3>${R.improve.map(x => `<p>• ${esc(x)}</p>`).join('') || '<p>—</p>'}${R.pass ? '' : '<p class="bad"><b>Luyện lại bài này (bấm bên dưới) cho đến khi ĐẠT.</b></p>'}</div>
${R.model ? `<div class="card sec"><h3>Đoạn mẫu</h3><p>${esc(R.model)}</p>${R.model_vi ? `<p class="mute">${esc(R.model_vi)}</p>` : ''}<div class="row">${playBtn(R.model, 'en', 'Nghe mẫu')}<button class="btn ghost sm" data-act="proModelCard">+ Thẻ</button></div></div>` : ''}
<div class="row" style="margin-top:14px"><button class="btn" data-act="proAgain">${R.pass ? 'Luyện lại' : 'Luyện lại ngay'}</button><button class="btn ghost" data-act="proEditBack">Sửa bài</button><button class="btn ghost" data-act="proBack">Danh sách</button></div></div>`;
}

/* =============================== VIEW + ACTIONS =============================== */
function proView(r) {
  return {
    busy() { const S = Pro.st(r); return ['edit', 'practice', 'grading'].includes(S.view); },
    key() { const S = Pro.st(r); return S.view + ':' + S.tab; },
    html() {
      const wait = loadingBlock(); if (wait) return `<h1>${r === 'tour' ? 'Tour guide' : 'MC'}</h1>${wait}`;
      const S = Pro.st(r);
      if (S.view === 'edit' && S.draft) return editHtml(r);
      if (S.view === 'practice' && S.p) return practiceHtml(r);
      if (S.view === 'grading') return '<div class="rv"><h2>Đang chấm…</h2><p class="skel">Giám khảo AI đang nghe lại phần bạn nói (thường 20–90 giây).</p></div>';
      if (S.view === 'result' && S.res) return resultHtml(r);
      return listHtml(r);
    },
    after() {
      const S = Pro.st(r), main = $('#main');
      if (S.view === 'edit') {
        main.oninput = e => { const f = e.target.dataset?.f; if (!f) return; setPath(S.draft, f, e.target.value); S.dirty = true; };
        main.onchange = e => { if (e.target.dataset?.f === 'type') { setPath(S.draft, 'type', e.target.value); S.dirty = true; UI.render(true); } };
      }
      if (S.view === 'practice' && S.p) {
        S.p.stepT0 = Date.now();
        if (S.p.t.kind === 'mcsit') {
          S.p.firstMs = null;
          $('#proAns')?.addEventListener('input', () => { if (S.p.firstMs == null) S.p.firstMs = Date.now() - S.p.t0; }, {once: true});
        }
      }
    },
  };
}
UI.views.tour = proView('tour');
UI.views.mc = proView('mc');
const routeOf = () => UI.route === 'mc' ? 'mc' : 'tour';
setInterval(() => {
  const r = routeOf(), S = Pro.st(r), el = $('#proT');
  if (UI.route === r && S.view === 'practice' && S.p && el) {
    const lim = Number(Store.settings.reflexSec) || 20, sec = Math.round((Date.now() - S.p.stepT0) / 1000);
    el.textContent = sec + 's' + (S.p.t.kind === 'mcsit' && S.p.firstMs == null ? ` · bắt đầu nói trước ${lim}s` : '');
    el.classList.toggle('bad', S.p.t.kind === 'mcsit' && S.p.firstMs == null && sec > lim);
  }
}, 1000);

ACT.proType = b => { Pro.st(b.dataset.r).type = b.dataset.t; UI.render(true); };
ACT.proTab = b => { Pro.st('mc').tab = b.dataset.t; UI.render(true); };
ACT.proDrill = b => { const s = rvState(); s.f = {m: b.dataset.m, l: 'all', t: ''}; s.phase = 'setup'; location.hash = '#on-tap'; };
ACT.proCard = b => { if (Pro.addCard(b.dataset.x, b.dataset.v, b.dataset.m, b.dataset.m === 'tour' ? 'Tour guide' : 'MC')) { b.textContent = 'Đã lưu'; b.disabled = true; } };
ACT.proNew = b => { const r = routeOf(), S = Pro.st(r); S.draft = Pro.blank(b.dataset.kind, {type: r === 'tour' && S.type !== 'all' ? S.type : undefined}); S.view = 'edit'; S.dirty = false; UI.render(true); setTimeout(() => $('[data-f=title]')?.focus(), 30); };
ACT.proOpen = b => { const r = routeOf(), S = Pro.st(r), t = Store.talks.get(b.dataset.id); if (!t) return; const d = Pro.copy(t); for (const s of KIND[d.kind].secs) d.secs[s.k] ||= {s: '', n: ''}; d.notes ||= []; d.phrases ||= []; d.sources ||= []; S.draft = d; S.view = 'edit'; S.dirty = false; UI.render(true); };
async function saveDraft(r, quiet) {
  const S = Pro.st(r), t = S.draft; if (!t) return true;
  if (!t.title.trim()) { toast('Cần đặt tên trước khi lưu.'); return false; }
  const cur = Store.talks.get(t.id);
  const keep = cur ? {st: cur.st, due: cur.due, rd: cur.rd, fs: cur.fs, lp: cur.lp, h: cur.h, ld: cur.ld, md: cur.md} : {};
  for (const k of Object.keys(keep)) if (keep[k] === undefined) delete keep[k];
  const ok = await Store.saveTalk({...t, ...keep});
  if (ok) { S.dirty = false; if (!quiet) toast('Đã lưu.'); }
  return ok;
}
ACT.proSave = () => saveDraft(routeOf());
ACT.proBack = async () => {
  const r = routeOf(), S = Pro.st(r);
  if (S.view === 'practice' && !(await UI.confirm('Thoát buổi luyện? Phần đã nói sẽ không được chấm.', 'Thoát'))) return;
  if (S.view === 'edit' && S.dirty) { if (await UI.confirm('Lưu thay đổi trước khi rời?', 'Lưu')) { if (!(await saveDraft(r))) return; } }
  Voice.stop(); Mic.stop();
  S.view = 'list'; S.draft = null; S.p = null; S.res = null; UI.render(true);
};
ACT.proDel = async () => { const r = routeOf(), S = Pro.st(r); if (await UI.confirm('Xoá bài này? (không hoàn tác)', 'Xoá')) { await Store.delTalk(S.draft.id); S.view = 'list'; S.draft = null; UI.render(true); } };
ACT.proPractice = async () => {
  const r = routeOf(), S = Pro.st(r), t = S.draft;
  if (!Pro.filled(t) && t.kind !== 'mcsit') return toast('Viết ít nhất vài phần (hoặc dùng AI soạn khung) trước khi luyện.');
  if (!AI.ok()) return toast('Cần quyền dùng Claude để chấm bài nói.');
  if ((S.dirty || !Store.talks.has(t.id)) && !(await saveDraft(r, true))) return;
  S.p = {t: Pro.copy(Store.talks.get(t.id) || t), i: 0, ans: {}, tm: {}, peek: {}, t0: Date.now(), stepT0: Date.now(), firstMs: null};
  S.view = 'practice'; UI.render(true);
};
ACT.proPeek = b => { const S = Pro.st(routeOf()); if (S.p) S.p.peek[b.dataset.k] = true; };
ACT.proNext = () => { const r = routeOf(), S = Pro.st(r); pSave(r); Mic.stop(); S.p.i = Math.min(S.p.i + 1, KIND[S.p.t.kind].secs.length - 1); S.p.err = null; UI.render(true); };
ACT.proPrev = () => { const r = routeOf(), S = Pro.st(r); pSave(r); Mic.stop(); S.p.i = Math.max(0, S.p.i - 1); UI.render(true); };
ACT.proGrade = () => gradeTalk(routeOf());
ACT.proAgain = () => { const r = routeOf(), S = Pro.st(r); const t = Store.talks.get(S.p.t.id) || S.p.t; S.p = {t: Pro.copy(t), i: 0, ans: {}, tm: {}, peek: {}, t0: Date.now(), stepT0: Date.now(), firstMs: null}; S.res = null; S.view = 'practice'; UI.render(true); };
ACT.proEditBack = () => { const r = routeOf(), S = Pro.st(r), t = Store.talks.get(S.p.t.id) || S.p.t; S.draft = Pro.copy(t); S.view = 'edit'; S.dirty = false; UI.render(true); };
ACT.proErr = b => { const S = Pro.st(routeOf()), e = S.res.errors[Number(b.dataset.i)], mod = KIND[S.p.t.kind].mod; if (!e || dupOf(e.right)) { b.textContent = 'Đã có'; b.disabled = true; return; } if (Store.add([newCard({x: e.right, v: `❌ ${e.wrong} → ✅ ${e.right}${e.why ? ' · ' + e.why : ''}`, s: mod === 'tour' ? 'Tour guide' : 'MC', m: mod, c: 1501, cf: 'Nguồn'})])) { b.textContent = 'Đã lưu'; b.disabled = true; } };
ACT.proModelCard = b => { const S = Pro.st(routeOf()), R = S.res, mod = KIND[S.p.t.kind].mod; if (Pro.addCard(R.model, R.model_vi || `Đoạn mẫu: ${S.p.t.title}`, mod, mod === 'tour' ? 'Tour guide' : 'MC')) { b.textContent = 'Đã lưu'; b.disabled = true; } };
ACT.proDraft = () => ProAI.draft(routeOf());
ACT.proSec = b => ProAI.section(routeOf(), b.dataset.k);
ACT.proUseSec = b => { const r = routeOf(), S = Pro.st(r); if (!S.lastSec) return; S.draft.secs[S.lastSec.k] = {s: S.lastSec.s, n: S.lastSec.n || S.draft.secs[S.lastSec.k]?.n || ''}; S.dirty = true; UI.render(true); };
ACT.proSuggest = () => ProAI.suggest(routeOf());
ACT.proVerify = () => ProAI.verify(routeOf());
ACT.proSugNote = b => { const r = routeOf(), S = Pro.st(r), a = arr(S.sug?.add)[Number(b.dataset.i)]; if (!a) return; S.draft.notes.push({t: str(a.t) + (a.en ? ` — "${str(a.en)}"` : ''), d: today(), src: /^https:\/\//.test(a.src || '') ? a.src : ''}); S.dirty = true; b.textContent = 'Đã lưu'; b.disabled = true; };
ACT.proSugCmp = b => { const r = routeOf(), S = Pro.st(r), c = arr(S.sug?.compare)[Number(b.dataset.i)]; if (!c) return; const sec = S.draft.secs.compare ||= {s: '', n: ''}; sec.n = [sec.n, `${str(c.with)}: giống – ${str(c.same)}; khác – ${str(c.diff)}`].filter(Boolean).join('\n'); if (c.en) sec.s = [sec.s, str(c.en)].filter(Boolean).join(' '); S.dirty = true; b.textContent = 'Đã chèn'; b.disabled = true; const ta = $('[data-f="secs.compare.s"]'), tn = $('[data-f="secs.compare.n"]'); if (ta) ta.value = sec.s; if (tn) tn.value = sec.n; };
ACT.proNoteAdd = () => { const r = routeOf(), S = Pro.st(r), el = $('#proNote'), v = el?.value.trim(); if (!v) return; S.draft.notes.push({t: v, d: today()}); S.dirty = true; UI.render(true); };
ACT.proNoteDel = b => { const S = Pro.st(routeOf()); S.draft.notes.splice(Number(b.dataset.i), 1); S.dirty = true; UI.render(true); };
ACT.proPhAdd = () => { const S = Pro.st(routeOf()), el = $('#proPh'), o = splitLine(el?.value || ''); if (!o) return toast('Nhập dạng: câu tiếng Anh — nghĩa tiếng Việt'); S.draft.phrases.push(o); S.dirty = true; UI.render(true); };
ACT.proPhDel = b => { const S = Pro.st(routeOf()); S.draft.phrases.splice(Number(b.dataset.i), 1); S.dirty = true; UI.render(true); };
ACT.proPhCard = b => { const S = Pro.st(routeOf()), p = S.draft.phrases[Number(b.dataset.i)], mod = KIND[S.draft.kind].mod; if (p && Pro.addCard(p.x, p.v, mod, mod === 'tour' ? 'Tour guide' : 'MC')) { b.textContent = 'Đã lưu'; b.disabled = true; } };
