// Màn "Hôm nay": khóa kỷ luật, dòng thời gian, check-in/out, so sánh hôm qua – hôm nay, nhận xét AI.
import { vn, addDays, hm, esc, dLabel, md, norm } from './util.js';
import { S, setProfile } from './store.js';
import { HOT } from './ui.js';
import { $, toast, mountKept, keepBox } from './ui.js';
import { blockers, tasksOn, dayStats, compareDays, conflicts, goalProgress, METRICS, SD_CATS, CATS, sdPlan, openQuestions, owedList } from './engine.js';
import * as A from './actions.js';
import { ok, CAL } from './google.js';
import { addDialog, variantDialog, checkinDialog, checkoutDialog, runVerdict, doneDialog, makeupDialog, excuseDialog } from './dialogs.js';
import { timelineHTML, bindTimeline } from './parts.js';
import { ctx } from './brain.js';

const QCATS = [['fro', 'Ca quán'], ['tour', 'Job tour'], ['mc', 'Job MC'], ['school', 'Học'], ['quay', 'Quay'], ['personal', 'Cá nhân'], ['meet', 'Gặp/họp']];
function askPanel(qs) {
  if (!qs.length) return '';
  return `<div class="ask sec"><h2>Anh cần hỏi em${qs.length > 3 ? ` <small class="mu">(${qs.length} câu, hỏi 3 câu gấp trước)</small>` : ''}</h2>
    ${qs.slice(0, 3).map(q => `<div class="it"><p>${esc(q.text)}</p><div class="row">
      ${q.kind === 'cat' ? QCATS.map(([c, l]) => `<button class="b g s" data-qc="${c}" data-qt="${esc(q.taskId)}" data-q="${esc(q.id)}">${l}</button>`).join('') : `<button class="b t s" data-qa="${esc(q.id)}">Trả lời</button>`}
      <button class="b g s" data-qx="${esc(q.id)}">Bỏ qua</button></div></div>`).join('')}</div>`;
}
const PACE = { ahead: ['vượt nhịp', 'up'], on: ['đúng nhịp', ''], behind: ['chậm nhịp', 'down'], none: ['chưa có chỉ tiêu', ''] };

function lockPanel(bl, n) {
  if (!bl.length) return '';
  return `<div class="lockp" role="alert"><h2>Đang khóa: ${bl.length} việc chưa xử lý</h2>
    <p>Không bắt đầu, không thêm việc tự đặt mới cho đến khi từng việc dưới đây được <b>đánh dấu xong</b>, <b>xếp lịch bù hợp lệ</b> (trong ${S.profile.maxDelayDays || 7} ngày, không trùng, không vào giờ ngủ) hoặc <b>hủy có lý do</b> (chỉ với cam kết bên ngoài).</p>
    ${bl.map(t => `<div class="it"><span class="sp"><b>${esc(t.title)}</b><br><small>${esc(dLabel(t.date))} ${hm(t.start)}–${hm(t.end)} · ${t.status === 'missed' ? 'đã trượt, chưa có lịch bù' : 'quá giờ, chưa báo xong'}</small></span>
      ${t.date <= n.date && t.status !== 'missed' ? `<button class="b t s" data-l="done" data-id="${esc(t.id)}">Đã xong</button>` : ''}
      <button class="b c s" data-l="makeup" data-id="${esc(t.id)}">Xếp lịch bù</button>
      <button class="b g s" data-l="excuse" data-id="${esc(t.id)}">Hủy có lý do</button></div>`).join('')}</div>`;
}

export function render(el) {
  const n = vn(), d = n.date, y = addDays(d, -1), all = A.all();
  const bl = blockers(all, n, S.profile);
  const list = tasksOn(d, all);
  const st = dayStats(d, all, n), day = S.days.get(d) || {}, yday = S.days.get(y) || {};
  const main = S.goals.find(g => g.main);
  const c = ctx();
  const pr = main ? goalProgress(main, c) : null;
  const cf = conflicts(d, all);
  const mism = all.filter(t => t.origin === 'sheet' && t.date >= d && t.date <= addDays(d, 7) && t.status === 'todo' && (t.calMismatch || (!t.calId && !t.calCandidate)));
  const tmr = tasksOn(addDays(d, 1), all).filter(t => !t.allDay && !['cancelled', 'moved'].includes(t.status));
  const rows = compareDays(y, d, all, S.days);
  const mode = day.mode || 'A';
  const sd = list.filter(t => (t.origin === 'sd' || SD_CATS.has(t.cat)) && !['merged', 'moved', 'cancelled'].includes(t.status));
  const sdMiss = S.profile.sdStart && d >= S.profile.sdStart ? sdPlan(d, all, S.profile, { now: n }).missing.filter(m => !m.covered) : [];
  const qs = openQuestions(all, S.profile, n), owed = owedList(all, n, S.profile);

  el.innerHTML = `
  <div class="lede"><div class="sp"><h1>${esc(dLabel(d, true))}</h1>
    <p class="mu">Bản ${mode}${mode !== 'A' ? ' (đang chạy dự phòng)' : ''} · ${st.done}/${st.base} việc xong · kỷ luật ${st.discipline ?? '–'} · ${Math.round(st.focus / 6) / 10} giờ cho mục tiêu</p></div>
    <div class="row"><button class="b t" id="t-add">Thêm việc</button><button class="b g" id="t-urg">Đột xuất</button><button class="b g" id="t-shoot">Ngày quay</button></div></div>
  ${main ? `<p class="banner">Mục tiêu chính: <b>${esc(main.title)}</b> — ${esc(String(pr.cur))}/${esc(String(main.target || '?'))} ${esc(main.unit || '')} (${pr.pct}%, <span class="${PACE[pr.pace][1]}">${PACE[pr.pace][0]}</span>${pr.projected !== pr.cur ? `, cuối kỳ dự phóng ${esc(String(pr.projected))}` : ''})</p>`
    : `<p class="banner bad">Chưa đặt mục tiêu chính — anh không có thước đo để chấm em. <a href="#muc-tieu">Đặt ngay</a>.</p>`}
  ${askPanel(qs)}
  ${sd.length || sdMiss.length ? `<p class="banner">Nhịp hôm nay: <b>${sd.filter(t => t.status === 'done').length}/${sd.length}</b> khối xong — ${sd.map(t => `<span class="sdc" style="border-color:${CATS[t.cat]?.[1] || '#888'}" title="${esc(t.title)}">${t.status === 'done' ? '✓ ' : t.status === 'missed' ? '✗ ' : ''}${t.makeupOf ? 'Bù ' : ''}${esc((CATS[t.cat]?.[0] || t.cat).replace('SD · ', ''))}${t.atShop ? ' (quán)' : ''} ${hm(t.start)}</span>`).join(' ')}${sdMiss.length ? `<br><small>Không xếp được hôm nay: ${sdMiss.map(m => esc(CATS[m.cat]?.[0].replace('SD · ', '') || m.title)).join(', ')} — ${esc(sdMiss[0].why)}.</small>` : ''}${owed.length ? `<br><small class="down">Nợ bù: ${owed.slice(0, 4).map(o => esc(o.task.title.replace('SD · ', '')) + ' (' + o.task.date.slice(8) + '/' + o.task.date.slice(5, 7) + ')').join(', ')}</small>` : ''}</p>` : ''}
  ${lockPanel(bl, n)}
  ${!day.sleep?.wake && n.min >= 300 ? `<div class="banner row"><span class="sp">Chưa check-in sáng: giờ ngủ, giờ dậy, năng lượng. Dậy trễ thì app đề nghị Bản B.</span><button class="b t s" id="t-ci">Check-in sáng</button></div>` : ''}
  ${!yday.self && dayStats(y, all).base ? `<div class="banner row"><span class="sp">Hôm qua (${esc(dLabel(y))}) chưa tự chấm điểm — không có điểm thì không so sánh được.</span><button class="b g s" id="t-coy">Chấm hôm qua</button></div>` : ''}
  ${cf.length ? `<div class="banner bad">Trùng giờ: ${cf.slice(0, 4).map(([a, b]) => `"${esc(a.title)}" ${hm(a.start)}–${hm(a.end)} với "${esc(b.title)}" ${hm(b.start)}–${hm(b.end)}`).join('; ')}. Chọn một, dời việc kia.</div>` : ''}
  ${mism.length && ok(CAL) ? `<div class="banner row"><span class="sp">${mism.length} ca làm 7 ngày tới chưa khớp Google Calendar (giờ lệch hoặc chưa có sự kiện).</span><button class="b g s" id="t-push">Sửa Calendar theo sheet</button></div>` : ''}
  <div class="g2" style="align-items:start">
    <div>
      <div class="row" style="margin-bottom:6px"><h2 class="sp">Lịch hôm nay</h2>
        <button class="b g s" id="t-b">Bản B</button><button class="b g s" id="t-c">Bản C</button>
        ${n.min >= 18 * 60 ? '<button class="b c s" id="t-co">Check-out tối</button>' : ''}</div>
      ${timelineHTML(list.filter(t => t.status !== 'merged'), { now: n })}
      <p class="mu" style="margin-top:12px">Ngày mai (${esc(dLabel(addDays(d, 1)))}): ${tmr.length ? `${tmr.length} việc, bắt đầu ${hm(Math.min(...tmr.map(t => t.start)))} — ${tmr.slice(0, 3).map(t => esc(t.title)).join(', ')}${tmr.length > 3 ? '…' : ''}` : 'chưa có việc nào — lập kế hoạch ở tab Kế hoạch.'}</p>
    </div>
    <div>
      <h2>Hôm qua và hôm nay</h2>
      <table class="stack sec" style="margin-top:8px"><thead><tr><th>Chỉ số</th><th class="n">${esc(dLabel(y))}</th><th class="n">${esc(dLabel(d))}</th><th class="n">Thay đổi</th></tr></thead>
      <tbody>${rows.map(r => `<tr><td>${esc(r.k)}</td><td class="n">${esc(String(r.a))}</td><td class="n">${esc(String(r.b))}</td><td class="n ${r.d > 0 ? 'up' : r.d < 0 ? 'down' : ''}">${r.d > 0 ? '+' : r.d < 0 ? '−' : ''}${r.d ? esc(r.u === 'm' ? (Math.round(Math.abs(r.d) / 6) / 10) + 'h' : String(Math.round(Math.abs(r.d) * 10) / 10) + (r.u === '%' ? '%' : '')) : '='}</td></tr>`).join('')}</tbody></table>
      <p class="mu">Hôm nay còn ${st.pending} việc. Điểm tự chấm ${day.self ? day.self + '/10' : 'chưa có'} — tự chấm cao hơn tỉ lệ hoàn thành thì anh sẽ chê.</p>
      <div class="row"><button class="b c" id="t-ai">Nhận xét thẳng (AI)</button></div>
      <div data-keep="today-ai"></div>
    </div>
  </div>`;
  mountKept(el);
  const box = keepBox('today-ai');
  if (!box.textContent && day.verdict) box.innerHTML = md(day.verdict);

  bindTimeline(el);
  for (const b of el.querySelectorAll('[data-l]')) b.onclick = () => {
    const t = S.tasks.get(b.dataset.id); if (!t) return;
    if (b.dataset.l === 'done') doneDialog(t); else if (b.dataset.l === 'makeup') makeupDialog(t, { markMiss: t.status !== 'missed' }); else excuseDialog(t);
  };
  const skipQ = id => setProfile({ qDone: { ...(S.profile.qDone || {}), [id]: vn().date } });
  for (const b of el.querySelectorAll('[data-qx]')) b.onclick = () => skipQ(b.dataset.qx).then(() => toast('Đã bỏ qua câu này.'));
  for (const b of el.querySelectorAll('[data-qa]')) b.onclick = () => { const q = qs.find(x => x.id === b.dataset.qa); HOT.chat = q ? `Trả lời câu anh hỏi: "${q.text}" → ` : ''; location.hash = 'tro-chuyen'; };
  for (const b of el.querySelectorAll('[data-qc]')) b.onclick = async () => {
    const t = S.tasks.get(b.dataset.qt); if (!t) return;
    await A.applyChange({ type: 'set_cat', id: t.id, cat: b.dataset.qc });
    await setProfile({ catMap: { ...(S.profile.catMap || {}), [norm(t.title)]: b.dataset.qc }, qDone: { ...(S.profile.qDone || {}), [b.dataset.q]: vn().date } });
    toast(`Đã ghi: "${t.title}" là ${b.textContent}. Lần sau anh tự hiểu.`);
  };
  const on = (id, f) => { const x = $('#' + id, el); if (x) x.onclick = f; };
  on('t-add', () => addDialog(d));
  on('t-urg', () => addDialog(d, 'urgent'));
  on('t-shoot', () => addDialog(d, 'shoot'));
  on('t-b', () => variantDialog(d, 'B'));
  on('t-c', () => variantDialog(d, 'C'));
  on('t-ci', () => checkinDialog(d));
  on('t-coy', () => checkoutDialog(y, null));
  on('t-co', () => checkoutDialog(d, box));
  on('t-ai', e => { e.target.disabled = true; runVerdict(d, box).finally(() => { e.target.disabled = false; }); });
  on('t-push', async e => {
    e.target.disabled = true; e.target.textContent = 'Đang sửa…';
    try { const r = await A.pushShiftsToCal(); toast(`Đã sửa ${r.fixed}, tạo mới ${r.made} sự kiện ca làm.${r.errs.length ? ' Lỗi: ' + r.errs[0] : ''}`, 6000); }
    catch (err) { toast(String(err?.message || err)); }
  });
}
