// Màn "Mục tiêu": đặt mục tiêu định lượng, theo dõi nhịp, AI chia nhỏ và đánh giá tổng hợp.
import { vn, esc, uid, kNum, vnd, md } from './util.js';
import { S, setGoals } from './store.js';
import { $, $$, toast, modal, ask, bar, opts, formData, mountKept, keepBox, aiStream, aiErr } from './ui.js';
import { METRICS, goalProgress } from './engine.js';
import { ctx, goalBreakdown, goalReview } from './brain.js';

const PACE = { ahead: 'Vượt nhịp', on: 'Đúng nhịp', behind: 'Chậm nhịp', none: 'Chưa có chỉ tiêu' };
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
    ${goals.length ? '' : `<div class="card"><h3 style="margin-top:0">Bắt đầu nhanh — chọn một chỉ số, rồi nhập con số của bạn</h3><div class="row">${PRESETS.map((p, i) => `<button class="b g s" data-pre="${i}">${esc(p[0])}</button>`).join('')}</div></div>`}
    <div data-keep="goal-review"></div>
    <div id="g-list">${goals.map(g => goalCard(g, c)).join('')}</div>`;
  mountKept(el);
  $('#g-add', el).onclick = () => editGoal();
  $$('[data-pre]', el).forEach(b => b.onclick = () => { const p = PRESETS[+b.dataset.pre]; editGoal({ title: p[0], metric: p[1], unit: p[2], main: !S.goals.length }); });
  $('#g-rev', el).onclick = e => { e.target.disabled = true; aiStream(keepBox('goal-review'), o => goalReview(o)).catch(() => {}).finally(() => { e.target.disabled = false; }); };
  $$('[data-ed]', el).forEach(b => b.onclick = () => editGoal(S.goals.find(g => g.id === b.dataset.ed)));
  $$('[data-del]', el).forEach(b => b.onclick = async () => { if (await ask('Xóa mục tiêu này?', 'Xóa')) setGoals(S.goals.filter(g => g.id !== b.dataset.del)).catch(err => toast(err.message)); });
  $$('[data-bd]', el).forEach(b => b.onclick = () => breakdown(b));
}

function goalCard(g, c) {
  const pr = goalProgress(g, c), expPct = pr.target ? Math.min(100, 100 * pr.expected / pr.target) : null, bd = g.breakdown;
  return `<div class="card sec">
    <div class="row"><h2 class="sp">${esc(g.title)}${g.main ? ' <span class="st doing">mục tiêu chính</span>' : ''}</h2>
      <button class="b g s" data-bd="${esc(g.id)}">Chia nhỏ (AI)</button><button class="b g s" data-ed="${esc(g.id)}">Sửa</button><button class="b g s" data-del="${esc(g.id)}">Xóa</button></div>
    <div class="g4 sec" style="margin-top:10px">
      <div class="k"><b>${esc(fmt(pr.cur, g))}</b><span>hiện tại${g.metric === 'custom' ? ' (tự nhập)' : ''}</span></div>
      <div class="k"><b>${esc(fmt(pr.target, g))}</b><span>chỉ tiêu ${esc(g.unit || '')}</span></div>
      <div class="k"><b class="${pr.pace === 'behind' ? 'down' : pr.pace === 'ahead' ? 'up' : ''}">${esc(PACE[pr.pace])}</b><span>nên đạt lúc này ≈ ${esc(fmt(Math.round(pr.expected), g))}</span></div>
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
    <div><label for="gv">Chỉ tiêu (số)</label><input id="gv" name="target" type="number" min="0" inputmode="numeric" value="${esc(g.target ?? '')}" placeholder="con số bạn cam kết"></div>
    <div><label for="gu">Đơn vị</label><input id="gu" name="unit" value="${esc(g.unit || '')}"></div></div>
    <div class="g3"><div><label for="gd">Hạn chót</label><input id="gd" name="deadline" type="date" value="${esc(g.deadline || '')}"></div>
    <div id="gcw"><label for="gc">Hiện tại (chỉ khi tự nhập)</label><input id="gc" name="current" type="number" value="${esc(g.current ?? '')}"></div></div>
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
        const item = { ...g, id: g.id || uid('g'), title: f.title.trim(), metric: f.metric, target: +f.target, unit: f.unit, deadline: f.deadline, current: f.current === '' ? null : +f.current, why: f.why, main: f.main, createdAt: g.createdAt || vn().date };
        let items = isNew ? [...S.goals, item] : S.goals.map(x => x.id === item.id ? item : x);
        if (item.main) items = items.map(x => x.id === item.id ? x : { ...x, main: false });
        try { await setGoals(items); close(); toast('Đã lưu mục tiêu.'); } catch (e) { $('#gv-err', el).textContent = e.message; }
      };
    }
  });
}
