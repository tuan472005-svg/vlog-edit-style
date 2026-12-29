// Màn "Mục tiêu": đặt mục tiêu định lượng, theo dõi nhịp, AI chia nhỏ và đánh giá tổng hợp.
import { vn, esc, uid, kNum, vnd, md, diffDays, dLabel } from './util.js';
import { S, setGoals, setProfile } from './store.js';
import { $, $$, toast, modal, ask, bar, opts, formData, mountKept, keepBox, aiStream, aiErr } from './ui.js';
import { METRICS, goalProgress } from './engine.js';
import { ctx, goalBreakdown, goalReview } from './brain.js';

const PACE = { ahead: 'Vượt nhịp', on: 'Đúng nhịp', behind: 'Chậm nhịp', none: 'Chưa có chỉ tiêu', nodata: 'Thiếu số liệu', later: 'Chưa tới kỳ', wait: 'Chưa đủ ngày' };
const PCLS = { ahead: 'up', on: '', behind: 'down', none: 'mu', nodata: 'dn', later: 'mu', wait: 'mu' };
const dmy = d => d ? d.split('-').reverse().join('/') : '';
const KIND = { month: 'tháng này', week: 'tuần này', rate: 'tỉ lệ', long: 'dài hạn' };
const PRESETS = [
  ['Views trung bình mỗi video', 'views_avg', 'views/bài'], ['Số job MC mỗi tháng', 'mc_jobs', 'job'], ['Số job tour mỗi tháng', 'tour_jobs', 'job'],
  ['Thu nhập mỗi tháng', 'income', 'đ'], ['Follower TikTok', 'followers_tt', 'follower'], ['Số bài đăng mỗi tháng', 'posts', 'bài'], ['Buổi gym mỗi tháng', 'gym', 'buổi'],
  ['Tỉ lệ hoàn thành SD mỗi tháng', 'sd_rate', '%'], ['Buổi luyện MC mỗi tháng', 'mcp', 'buổi'], ['Buổi luyện tour mỗi tháng', 'tourp', 'buổi'], ['Giờ IELTS mỗi tháng', 'ielts_h', 'giờ']
];
const fmt = (v, g) => g.metric === 'income' || g.metric === 'net' ? vnd(v) : kNum(v);

export function render(el) {
  const c = ctx(), goals = S.goals;
  el.innerHTML = `<div class="lede"><div class="sp"><h1>Mục tiêu</h1><p class="mu">Mọi lịch, mọi lời chê đều quy về đây. Mục tiêu phải có số, có hạn — "muốn kênh phát triển" không phải mục tiêu.</p></div>
    <div class="row"><button class="b t" id="g-add">Thêm mục tiêu</button><button class="b c" id="g-rev" ${goals.length ? '' : 'disabled'}>Đánh giá tổng hợp (AI)</button></div></div>
    ${goals.length ? summaryHTML(goals, c) + updateHTML(goals, c) : ''}
    ${goals.length ? '' : `<div class="card"><h3 style="margin-top:0">Bắt đầu nhanh — chọn một chỉ số, rồi nhập con số của bạn</h3><div class="row">${PRESETS.map((p, i) => `<button class="b g s" data-pre="${i}">${esc(p[0])}</button>`).join('')}</div></div>`}
    <div data-keep="goal-review"></div>
    ${goals.length ? `<details class="sec"><summary><b>Sửa nhanh mọi mục tiêu</b> (chỉ tiêu, hạn, mốc bắt đầu, điểm xuất phát)</summary>${quickEditHTML(goals)}</details>` : ''}
    <h2 class="sec">Chi tiết từng mục tiêu</h2>
    <div id="g-list">${goals.map(g => goalCard(g, c)).join('')}</div>`;
  mountKept(el);
  bindUpdate(el); bindQuickEdit(el);
  $('#g-add', el).onclick = () => editGoal();
  $$('[data-pre]', el).forEach(b => b.onclick = () => { const p = PRESETS[+b.dataset.pre]; editGoal({ title: p[0], metric: p[1], unit: p[2], main: !S.goals.length }); });
  $('#g-rev', el).onclick = e => { e.target.disabled = true; aiStream(keepBox('goal-review'), o => goalReview(o)).catch(() => {}).finally(() => { e.target.disabled = false; }); };
  $$('[data-ed]', el).forEach(b => b.onclick = () => editGoal(S.goals.find(g => g.id === b.dataset.ed)));
  $$('[data-del]', el).forEach(b => b.onclick = async () => { if (await ask('Xóa mục tiêu này?', 'Xóa')) setGoals(S.goals.filter(g => g.id !== b.dataset.del)).catch(err => toast(err.message)); });
  $$('[data-bd]', el).forEach(b => b.onclick = () => breakdown(b));
}

function goalCard(g, c) {
  const pr = goalProgress(g, c), expPct = pr.expPct, bd = g.breakdown;
  return `<div class="card sec">
    <div class="row"><h2 class="sp">${esc(g.title)}${g.main ? ' <span class="st doing">mục tiêu chính</span>' : ''}</h2>
      <button class="b g s" data-bd="${esc(g.id)}">Chia nhỏ (AI)</button><button class="b g s" data-ed="${esc(g.id)}">Sửa</button><button class="b g s" data-del="${esc(g.id)}">Xóa</button></div>
    <div class="g4 sec" style="margin-top:10px">
      <div class="k"><b>${esc(fmt(pr.cur, g))}</b><span>hiện tại${g.metric === 'custom' ? ' (tự nhập)' : ''}</span></div>
      <div class="k"><b>${esc(fmt(pr.target0, g))}</b><span>chỉ tiêu ${esc(g.unit || '')}${pr.share < 1 ? ` · tháng này ≈ ${esc(fmt(pr.target, g))} (tính từ ${esc(dmy(g.from))})` : ''}</span></div>
      <div class="k"><b class="${PCLS[pr.pace]}">${esc(PACE[pr.pace])}</b><span>${pr.later ? 'bắt đầu tính từ ' + esc(dmy(g.from)) : 'nên đạt lúc này ≈ ' + esc(fmt(Math.round(pr.expected * 10) / 10, g))}</span></div>
      <div class="k"><b>${esc(fmt(pr.projected, g))}</b><span>dự phóng cuối kỳ</span></div></div>
    <div style="margin-top:10px">${bar(pr.pct, 100, pr.pace === 'behind' ? 'bad' : '', expPct)}</div>
    <p class="mu">${esc(METRICS[g.metric] || '')}${g.deadline ? ' · hạn ' + esc(g.deadline.split('-').reverse().join('/')) : ''}${g.why ? ' · lý do: ' + esc(g.why) : ''}. Vạch đen là mức đáng lẽ phải đạt hôm nay.</p>
    ${bd ? `<details ${g.main ? 'open' : ''}><summary>Kế hoạch chia nhỏ · khả thi ${esc(String(bd.diem_kha_thi ?? '?'))}/10</summary>
      <p>${esc(bd.danh_gia || '')}</p>
      ${list('Mốc', (bd.thang || []).map(x => `${x.moc} — ${x.chi_tieu}`))}
      ${list('Theo tuần', (bd.tuan || []).map(x => `${x.tuan}: ${x.viec} (${x.chi_tieu})`))}
      ${list('Mỗi ngày', bd.ngay || [])}
      ${list('KPI', (bd.kpi || []).map(x => `${x.ten}: ${x.muc}`))}
      ${list('Rủi ro', bd.rui_ro || [])}
      ${list('Xếp vào lịch', bd.lich_goi_y || [])}</details>` : ''}
    <div data-keep="bd-${esc(g.id)}"></div></div>`;
}
const list = (h, a) => a.length ? `<h3>${h}</h3><ul>${a.map(x => `<li>${esc(String(x))}</li>`).join('')}</ul>` : '';

async function breakdown(btn) {
  const g = S.goals.find(x => x.id === btn.dataset.bd); if (!g) return;
  const box = keepBox('bd-' + g.id);
  btn.disabled = true; box.className = 'ai loading'; box.textContent = 'Đang đánh giá và chia nhỏ mục tiêu…';
  try {
    const r = await goalBreakdown(g);
    if (!r || typeof r !== 'object') throw { code: 'invalid_json' };
    box.className = 'ai'; box.textContent = '';
    await setGoals(S.goals.map(x => x.id === g.id ? { ...x, breakdown: r, breakdownAt: Date.now() } : x));
  } catch (e) { box.className = 'ai'; box.innerHTML = `<p class="dn">${esc(e?.message && !e.code ? e.message : aiErr(e))}</p>`; }
  finally { btn.disabled = false; }
}

function editGoal(g = {}) {
  const isNew = !g.id;
  modal(isNew ? 'Mục tiêu mới' : 'Sửa mục tiêu', `
    <label for="gt">Tên mục tiêu</label><input id="gt" name="title" value="${esc(g.title || '')}" required>
    <div class="g3"><div><label for="gm">Đo bằng chỉ số</label><select id="gm" name="metric">${opts(METRICS, g.metric || 'custom')}</select></div>
    <div><label for="gv">Chỉ tiêu (số)</label><input id="gv" name="target" type="number" min="0" step="any" inputmode="decimal" value="${esc(g.target ?? '')}" placeholder="con số bạn cam kết"></div>
    <div><label for="gu">Đơn vị</label><input id="gu" name="unit" value="${esc(g.unit || '')}"></div></div>
    <div class="g3"><div><label for="gd">Hạn chót</label><input id="gd" name="deadline" type="date" value="${esc(g.deadline || '')}"></div>
    <div><label for="gf">Bắt đầu tính từ</label><input id="gf" name="from" type="date" value="${esc(g.from || '')}"></div>
    <div><label for="gb">Điểm xuất phát</label><input id="gb" name="base" type="number" step="any" value="${esc(g.base ?? '')}" placeholder="vd IELTS 3.0"></div></div>
    <div class="g3"><div id="gcw"><label for="gc">Hiện tại (chỉ khi tự nhập)</label><input id="gc" name="current" type="number" step="any" value="${esc(g.current ?? '')}"></div></div>
    <label for="gw">Vì sao mục tiêu này quan trọng</label><textarea id="gw" name="why">${esc(g.why || '')}</textarea>
    <label><input type="checkbox" name="main" ${g.main ? 'checked' : ''}> Đây là mục tiêu chính (mọi nhận xét quy về nó)</label>
    <p id="gv-err" class="dn" role="alert"></p>
    <div class="row end"><button class="b t" id="gok">Lưu</button></div>`, {
    onMount: (el, close) => {
      const sync = () => { $('#gcw', el).hidden = $('#gm', el).value !== 'custom'; };
      $('#gm', el).onchange = sync; sync();
      $('#gok', el).onclick = async () => {
        const f = formData(el);
        if (!f.title.trim()) return $('#gv-err', el).textContent = 'Nhập tên mục tiêu.';
        if (!(+f.target > 0)) return $('#gv-err', el).textContent = 'Mục tiêu phải có con số > 0. Không có số thì không đo được.';
        const cur = f.current === '' ? null : +f.current;
        const item = { ...g, id: g.id || uid('g'), title: f.title.trim(), metric: f.metric, target: +f.target, unit: f.unit, deadline: f.deadline, from: f.from || null, base: f.base === '' ? null : +f.base, current: cur, why: f.why, main: f.main, createdAt: g.createdAt || vn().date };
        if (cur != null && cur !== g.current) { item.updatedOn = vn().date; item.log = [...(g.log || []), { date: vn().date, value: cur }].slice(-60); }
        let items = isNew ? [...S.goals, item] : S.goals.map(x => x.id === item.id ? item : x);
        if (item.main) items = items.map(x => x.id === item.id ? x : { ...x, main: false });
        try { await setGoals(items); close(); toast('Đã lưu mục tiêu.'); } catch (e) { $('#gv-err', el).textContent = e.message; }
      };
    }
  });
}

// ---------- Tổng hợp: mọi mục tiêu trên 1 bảng — đang đi được đến đâu ----------
function summaryHTML(goals, c) {
  const rows = goals.map(g => ({ g, pr: goalProgress(g, c) }));
  const act = rows.filter(r => !['later', 'none', 'wait'].includes(r.pr.pace)), good = act.filter(r => ['on', 'ahead'].includes(r.pr.pace));
  const nod = rows.filter(r => r.pr.pace === 'nodata'), bad = rows.filter(r => r.pr.pace === 'behind'), later = rows.filter(r => r.pr.pace === 'later');
  const verdict = !act.length ? 'Chưa có mục tiêu nào đang chạy.' : `<b>${good.length}/${act.length}</b> mục tiêu đang chạy đúng hoặc vượt nhịp.${bad.length ? ` Chậm: ${bad.map(r => esc(short(r.g))).join(', ')}.` : ''}${nod.length ? ` <span class="dn">Thiếu số liệu (anh không đánh giá được): ${nod.map(r => esc(short(r.g))).join(', ')} — nhập ở "Cập nhật nhanh" bên dưới.</span>` : ''}${later.length ? ` Chưa tới kỳ: ${later.length}.` : ''}${rows.some(r => r.pr.pace === 'wait') ? ' Nhịp ngày bắt đầu tính từ ngày mai (sau ngày đầu tiên làm lại).' : ''}`;
  const rl = (S.profile.resetLog || []).slice(-1)[0];
  return `<div class="card"><h2 style="margin-top:0">Tổng hợp — đang đi được đến đâu</h2><p>${verdict}</p>
    ${rl?.purged ? `<p class="mu">Bắt đầu lại từ ${esc(dmy(rl.date))}: dữ liệu cũ đã xóa (chỉ giữ ca Fro để tính lương). Mọi con số tính từ mốc này.</p>` : rl ? `<p class="mu">Làm lại hệ thống từ ${esc(dmy(rl.date))}: ${rl.past} việc cũ không check-in được bỏ khỏi thống kê (không tính xong, cũng không tính trượt). Nhịp ngày và số bài tính lại từ mốc này — nên số tháng ${+rl.date.slice(5, 7)} không phản ánh những ngày bỏ trống trước đó.</p>` : ''}
    <div class="scroll"><table class="stack"><thead><tr><th>Mục tiêu</th><th class="n">Hiện tại</th><th class="n">Chỉ tiêu</th><th style="min-width:120px">Tiến độ</th><th>Nhịp</th><th>Kỳ / hạn</th><th>Số liệu</th></tr></thead><tbody>
    ${rows.map(({ g, pr }) => `<tr><td>${g.main ? '★ ' : ''}${esc(short(g))}</td><td class="n"><b>${pr.noData ? '?' : esc(fmt(pr.cur, g))}</b></td><td class="n">${esc(fmt(pr.target0, g))} ${esc(g.unit || '')}${pr.share < 1 ? `<br><small class="mu">tháng này ≈ ${esc(fmt(pr.target, g))}</small>` : ''}</td>
      <td>${bar(pr.pct, 100, pr.pace === 'behind' ? 'bad' : '', pr.expPct)}<small class="mu">${pr.pct}%${pr.later || pr.pace === 'wait' ? '' : pr.kind === 'long' ? ` · thời gian đã trôi ${pr.expPct}%` : pr.kind === 'rate' ? '' : pr.expPct != null ? ` · nên ${pr.expPct}%` : ''}</small></td>
      <td><b class="${PCLS[pr.pace]}">${esc(PACE[pr.pace])}</b>${pr.projected !== pr.cur && !pr.later ? `<br><small class="mu">dự phóng ${esc(fmt(pr.projected, g))}</small>` : ''}</td>
      <td><small>${esc(pr.later ? 'từ ' + dmy(g.from) : KIND[pr.kind] || '')}${g.deadline ? '<br>hạn ' + esc(dmy(g.deadline)) : ''}</small></td>
      <td><small class="${pr.stale != null && pr.stale > 7 ? 'dn' : 'mu'}">${pr.kind === 'long' || g.metric === 'custom' ? (pr.last ? 'cập nhật ' + esc(dmy(pr.last)) + (pr.stale > 7 ? ' (cũ)' : '') : 'tự nhập — chưa có') : 'app tự đếm'}</small></td></tr>`).join('')}
    </tbody></table></div><p class="mu">Vạch đen trên thanh = mức đáng lẽ phải đạt hôm nay. Mốc dài hạn (follower, IELTS, HSK) so % quãng đường đã đi với % thời gian đã trôi kể từ ngày bắt đầu.</p></div>`;
}
const short = g => g.title.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+—.*$/, '').trim().slice(0, 60);

// ---------- Cập nhật nhanh: số app không tự đếm được ----------
function updateHTML(goals, c) {
  const ch = S.profile.channels || {}, n = vn();
  const fol = k => { const x = ch[k] || {}; return `<div><label for="u-${k}">Follower ${k === 'tiktok' ? 'TikTok' : 'Facebook'}</label><input id="u-${k}" data-fol="${k}" type="number" min="0" inputmode="numeric" value="${esc(x.followers ?? '')}" placeholder="chưa có số"><small class="${!x.followersAt || diffDays(x.followersAt, n.date) > 7 ? 'dn' : 'mu'}">${x.followersAt ? 'lần cuối ' + esc(dmy(x.followersAt)) : 'chưa nhập lần nào'}</small></div>`; };
  const cus = goals.filter(g => !g.metric || g.metric === 'custom');
  return `<div class="card sec"><h3 style="margin-top:0">Cập nhật nhanh (số app không tự đếm được)</h3>
    <p class="mu">Video, bài đăng, job, thu nhập, SD, gym: app tự đếm từ lịch và sổ. Còn follower và trình độ (IELTS, HSK) thì em nhập — mỗi tuần 1 lần là đủ để anh tính nhịp.</p>
    <div class="g4">${ch.tiktok ? fol('tiktok') : ''}${ch.facebook ? fol('facebook') : ''}
    ${cus.map(g => `<div><label for="u-${esc(g.id)}">${esc(short(g))} (${esc(g.unit || '')})</label><input id="u-${esc(g.id)}" data-gcur="${esc(g.id)}" type="number" step="any" value="${esc(g.current ?? '')}"><small class="mu">${g.updatedOn ? 'lần cuối ' + esc(dmy(g.updatedOn)) : 'chưa cập nhật'}</small></div>`).join('')}</div>
    <label for="u-note">Ghi chú (vd: làm thử đề IELTS Cambridge 18 test 1 được 4.0)</label><input id="u-note">
    <div class="row end"><button class="b t" id="u-save">Lưu cập nhật</button></div></div>`;
}
function bindUpdate(el) {
  const b = $('#u-save', el); if (!b) return;
  b.onclick = async () => {
    const d = vn().date, note = $('#u-note', el).value.trim(); let n = 0;
    const ch = { ...(S.profile.channels || {}) };
    for (const i of $$('[data-fol]', el)) {
      const k = i.dataset.fol, v = i.value === '' ? null : Math.round(+i.value), x = ch[k] || {};
      if (v == null || v === x.followers) continue;
      ch[k] = { ...x, followers: v, followersAt: d, followersLog: [...(x.followersLog || []).filter(e => e.date !== d), { date: d, value: v }].slice(-120) }; n++;
    }
    let goals = S.goals.map(g => {
      const i = $(`[data-gcur="${CSS.escape(g.id)}"]`, el);
      if (i && i.value !== '' && +i.value !== g.current) { n++; return { ...g, current: +i.value, updatedOn: d, log: [...(g.log || []), { date: d, value: +i.value, note }].slice(-60) }; }
      return g;
    });
    // mốc follower: lần nhập đầu tiên = điểm xuất phát
    goals = goals.map(g => { const k = g.metric === 'followers_tt' ? 'tiktok' : g.metric === 'followers_fb' ? 'facebook' : null; return k && g.base == null && ch[k]?.followers != null ? { ...g, base: ch[k].followers, startDate: g.startDate || d } : g; });
    if (!n) return toast('Không có số nào thay đổi.');
    try { await setProfile({ channels: ch }); await setGoals(goals); toast(`Đã cập nhật ${n} số liệu.`); }
    catch (e) { toast(e.message); }
  };
}

// ---------- Sửa nhanh mọi mục tiêu ----------
function quickEditHTML(goals) {
  return `<div class="scroll"><table class="stack"><thead><tr><th>Mục tiêu</th><th>Chỉ tiêu</th><th>Bắt đầu tính</th><th>Hạn</th><th>Xuất phát</th><th></th></tr></thead><tbody>
    ${goals.map(g => `<tr data-qe="${esc(g.id)}"><td><input name="title" value="${esc(g.title)}" aria-label="Tên"></td><td><input name="target" type="number" step="any" value="${esc(g.target ?? '')}" style="width:110px" aria-label="Chỉ tiêu"></td><td><input name="from" type="date" value="${esc(g.from || '')}" aria-label="Bắt đầu tính"></td><td><input name="deadline" type="date" value="${esc(g.deadline || '')}" aria-label="Hạn"></td><td><input name="base" type="number" step="any" value="${esc(g.base ?? '')}" style="width:90px" aria-label="Điểm xuất phát"></td><td><label class="mu"><input type="radio" name="qmain" value="${esc(g.id)}" ${g.main ? 'checked' : ''}> chính</label></td></tr>`).join('')}
    </tbody></table></div><p id="qe-err" class="dn" role="alert"></p><div class="row end"><button class="b t" id="qe-save">Lưu tất cả</button></div>`;
}
function bindQuickEdit(el) {
  const b = $('#qe-save', el); if (!b) return;
  b.onclick = async () => {
    const main = $('[name="qmain"]:checked', el)?.value;
    const items = S.goals.map(g => {
      const r = $(`[data-qe="${CSS.escape(g.id)}"]`, el); if (!r) return g;
      const v = k => $(`[name="${k}"]`, r).value;
      return { ...g, title: v('title').trim() || g.title, target: +v('target') || g.target, from: v('from') || null, deadline: v('deadline') || '', base: v('base') === '' ? null : +v('base'), main: g.id === main };
    });
    try { await setGoals(items); toast('Đã lưu mục tiêu.'); } catch (e) { $('#qe-err', el).textContent = e.message; }
  };
}
