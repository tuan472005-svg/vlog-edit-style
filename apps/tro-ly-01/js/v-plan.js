// Màn "Kế hoạch": ngày / tuần (3 bản A-B-C do AI lập) / tháng / nguồn lịch (ca làm, học, quay, đột xuất).
import { vn, addDays, hm, toMin, esc, dLabel, ym, addMonths, monthDays, weekStart, dow, DOW } from './util.js';
import { S, putPlan } from './store.js';
import { $, $$, toast, modal, ask, mountKept, keepBox, aiErr, HOT } from './ui.js';
import { CATS, tasksOn, dayStats, sdPlan, sdItems, SD_CATS, wakeOn, owedList, gymWeek, isDebt } from './engine.js';
import * as A from './actions.js';
import { ok, CAL, SHEETS, DRIVE, errText, parsePasted } from './google.js';
import { planWeek, planMonth } from './brain.js';
import { addDialog, variantDialog } from './dialogs.js';
import { timelineHTML, bindTimeline } from './parts.js';

const V = { tab: 'tuan', day: null, ws: null, month: null };
const TABS = [['ngay', 'Ngày'], ['tuan', 'Tuần'], ['thang', 'Tháng'], ['nguon', 'Nguồn lịch']];
const vis = t => !['merged', 'cancelled'].includes(t.status);

export function render(el) {
  const n = vn();
  V.day ||= n.date; V.ws ||= weekStart(n.date); V.month ||= ym(n.date);
  el.innerHTML = `<div class="lede"><div class="sp"><h1>Kế hoạch</h1><p class="mu">Bản A là bản sẽ làm. Bản B dùng khi vỡ lịch (ngủ muộn, đột xuất) — việc bị lỡ được bù sang chỗ trống hợp lý. Bản C là bản rủi ro: chỉ giữ việc tối thiểu để không đứt chuỗi.</p></div>
    <div class="row"><button class="b t" id="p-add">Thêm việc</button></div></div>
    <div class="tabs" role="tablist">${TABS.map(([k, v]) => `<button data-tab="${k}" class="${V.tab === k ? 'on' : ''}" role="tab" aria-selected="${V.tab === k}">${v}</button>`).join('')}</div>
    <div id="p-body"></div>`;
  $$('[data-tab]', el).forEach(b => b.onclick = () => { V.tab = b.dataset.tab; render(el); });
  $('#p-add', el).onclick = () => addDialog(V.tab === 'ngay' ? V.day : n.date);
  const body = $('#p-body', el);
  ({ ngay: dayTab, tuan: weekTab, thang: monthTab, nguon: srcTab })[V.tab](body, n);
  mountKept(el);
}

// ---------- Ngày ----------
function dayTab(el, n) {
  const d = V.day, all = A.all(), st = dayStats(d, all, n), day = S.days.get(d) || {};
  el.innerHTML = `<div class="row"><button class="b g s" id="d-prev" aria-label="Ngày trước">Trước</button><input type="date" id="d-date" value="${d}" style="width:auto"><button class="b g s" id="d-next" aria-label="Ngày sau">Sau</button><button class="b g s" id="d-today">Hôm nay</button>
    <span class="sp"></span><button class="b g s" id="d-b">Kích hoạt bản B</button><button class="b g s" id="d-c">Kích hoạt bản C</button></div>
    <h2 class="sec">${esc(dLabel(d, true))}</h2><p class="mu">Bản ${esc(day.mode || 'A')} · ${st.done}/${st.base} xong · ${st.missed} trượt · ${st.moved} đã dời${st.discipline != null && d <= n.date ? ' · kỷ luật ' + st.discipline : ''}</p>
    ${timelineHTML(tasksOn(d, all).filter(t => t.status !== 'merged'), { now: n, showNow: d === n.date })}`;
  const go = x => { V.day = x; dayTab(el, vn()); };
  $('#d-prev', el).onclick = () => go(addDays(d, -1));
  $('#d-next', el).onclick = () => go(addDays(d, 1));
  $('#d-today', el).onclick = () => go(n.date);
  $('#d-date', el).onchange = e => e.target.value && go(e.target.value);
  $('#d-b', el).onclick = () => variantDialog(d, 'B');
  $('#d-c', el).onclick = () => variantDialog(d, 'C');
  bindTimeline(el);
}

// ---------- Tuần ----------
function weekTab(el, n) {
  const ws = V.ws, days = [...Array(7)].map((_, i) => addDays(ws, i)), all = A.all();
  const plan = S.plans.get('w' + ws);
  el.innerHTML = `<div class="row"><button class="b g s" id="w-prev">Tuần trước</button><b>${esc(dLabel(days[0]))} – ${esc(dLabel(days[6]))}</b><button class="b g s" id="w-next">Tuần sau</button><button class="b g s" id="w-now">Tuần này</button></div>
    <div class="wk sec" style="margin-top:12px">${days.map(d => {
      const ts = tasksOn(d, all).filter(vis);
      return `<div class="d${d === n.date ? ' today' : ''}"><h4>${esc(dLabel(d))}</h4>${ts.map(t => `<div class="e ${esc(t.status)}" style="border-left-color:${(CATS[t.cat] || CATS.other)[1]}">${t.allDay ? '' : hm(t.start) + ' '}${esc(t.title)}</div>`).join('') || '<small>trống</small>'}</div>`;
    }).join('')}</div>
    <h2 class="sec">Lập kế hoạch tuần 3 bản</h2>
    <p class="mu">AI đọc lịch bận (ca làm, học, sự kiện), mục tiêu, việc nợ, dữ liệu ngủ — rồi xếp khối việc vào chỗ trống. Bạn xem trước, bấm áp dụng thì bản A mới vào lịch và Google Calendar.</p>
    <label for="w-extra">Yêu cầu thêm cho tuần này (không bắt buộc)</label>
    <textarea id="w-extra" placeholder="vd: tuần này phải quay 2 video MC, ôn IELTS 5 buổi, gym 3 buổi; thứ 7 bận đám cưới bạn">${esc(HOT.planExtra)}</textarea>
    <div class="row end"><button class="b t" id="w-ai">${plan ? 'Lập lại' : 'Lập 3 bản (AI)'}</button></div>
    <div data-keep="week-ai"></div>
    <div id="w-plan"></div>`;
  const go = x => { V.ws = x; weekTab(el, vn()); mountKept(el); };
  $('#w-prev', el).onclick = () => go(addDays(ws, -7));
  $('#w-next', el).onclick = () => go(addDays(ws, 7));
  $('#w-now', el).onclick = () => go(weekStart(n.date));
  $('#w-extra', el).oninput = e => { HOT.planExtra = e.target.value; };
  $('#w-ai', el).onclick = async e => {
    const btn = e.target, box = keepBox('week-ai');
    btn.disabled = true; box.className = 'ai loading'; box.textContent = 'Đang lập 3 bản kế hoạch — thường mất 30–90 giây…';
    try {
      const r = await planWeek(ws, HOT.planExtra);
      if (!r || !Array.isArray(r.A)) throw { code: 'invalid_json' };
      const clean = arr => (Array.isArray(arr) ? arr : []).filter(b => b && b.date && toMin(b.start) != null && toMin(b.end) != null && b.title).slice(0, 80);
      await putPlan({ id: 'w' + ws, kind: 'week', ws, A: clean(r.A), B: clean(r.B), C: clean(r.C), notes: (r.notes || []).slice(0, 12), warnings: (r.warnings || []).slice(0, 12), createdAt: Date.now() });
      box.className = 'ai'; box.textContent = '';
    } catch (err) { box.className = 'ai'; box.innerHTML = `<p class="dn">${esc(aiErr(err))}</p>`; }
    finally { btn.disabled = false; }
  };
  if (plan) showPlan($('#w-plan', el), plan, n);
  const wk = $('.wk', el), td = $('.wk .today', el);
  if (wk && td) wk.scrollLeft = Math.max(0, td.offsetLeft - wk.offsetLeft - 8);
}
function showPlan(el, plan, n) {
  const block = (b, k) => {
    const err = k === 'A' && !plan.appliedA ? A.checkSlot({ date: b.date, start: toMin(b.start), end: toMin(b.end) }) : '';
    return `<div class="bl"><b>${esc(dLabel(b.date))} ${esc(b.start)}–${esc(b.end)}</b> ${esc(b.title)}
      ${b.why ? `<br><small>${esc(b.why)}</small>` : ''}${b.replaces ? `<br><small>thay: ${esc(b.replaces)}${b.trigger ? ' · khi: ' + esc(b.trigger) : ''}</small>` : ''}${err ? `<br><small class="dn">${esc(err)}</small>` : ''}</div>`;
  };
  el.innerHTML = `
    ${plan.warnings?.length ? `<div class="banner bad sec"><b>Cảnh báo:</b><ul>${plan.warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
    <div class="plan3 sec">
      <div><h3>Bản A — chính thức (${plan.A.length})</h3>${plan.A.map(b => block(b, 'A')).join('') || '<p class="mu">Trống</p>'}
        <div class="row end">${plan.appliedA ? `<span class="mu">Đã áp dụng ${new Date(plan.appliedA).toLocaleDateString('vi-VN')}</span>` : '<button class="b t" id="w-apply">Áp bản A vào lịch</button>'}</div></div>
      <div><h3>Bản B — dự phòng (${plan.B.length})</h3>${plan.B.map(b => block(b, 'B')).join('') || '<p class="mu">Trống</p>'}<p class="mu">Dùng: tab Ngày › Kích hoạt bản B.</p></div>
      <div><h3>Bản C — rút gọn (${plan.C.length})</h3>${plan.C.map(b => block(b, 'C')).join('') || '<p class="mu">Trống</p>'}<p class="mu">Dùng khi ốm, quá tải, có biến lớn.</p></div>
    </div>
    ${plan.notes?.length ? `<h3>Vì sao xếp như vậy</h3><ul>${plan.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${plan.skipped?.length ? `<h3>Khối không áp được</h3><ul>${plan.skipped.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
  const ap = $('#w-apply', el);
  if (ap) ap.onclick = async () => {
    if (A.locked()) return toast('Đang KHÓA: xử lý việc tồn (xong hoặc xếp bù) ở màn Hôm nay trước khi nhận kế hoạch mới.', 6000);
    ap.disabled = true; ap.textContent = 'Đang ghi lịch…';
    const blocks = plan.A.filter(b => b.date > n.date || (b.date === n.date && toMin(b.start) > n.min));
    const r = await A.applyPlanA(blocks);
    await putPlan({ ...plan, appliedA: Date.now(), madeIds: r.made.map(t => t.id), skipped: r.skipped.map(([b, why]) => `${dLabel(b.date)} ${b.start} ${b.title}: ${why}`) });
    toast(`Đã đưa ${r.made.length} khối vào lịch${ok(CAL) ? ' và Google Calendar' : ''}. ${r.skipped.length ? r.skipped.length + ' khối bị bỏ (trùng/ngoài khung).' : ''}${r.calNote ? ' Calendar: ' + r.calNote : ''}`, 7000);
  };
}

// ---------- Tháng ----------
function monthTab(el, n) {
  const m = V.month, first = m + '-01', off = (dow(first) + 6) % 7, nd = monthDays(m), all = A.all();
  const cells = [];
  for (let i = -off; i < Math.ceil((off + nd) / 7) * 7 - off; i++) cells.push(addDays(first, i));
  const plan = S.plans.get('m' + m);
  el.innerHTML = `<div class="row"><button class="b g s" id="m-prev">Tháng trước</button><b>Tháng ${+m.slice(5)}/${m.slice(0, 4)}</b><button class="b g s" id="m-next">Tháng sau</button></div>
    <div class="mon sec" style="margin-top:12px">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(x => `<div class="h">${x}</div>`).join('')}
    ${cells.map(d => {
      const ts = all.filter(t => t.date === d && vis(t) && !t.allDay);
      const sh = ts.filter(t => t.origin === 'sheet').map(t => t.title.startsWith('Ca sáng') ? 'Ca sáng' : 'Ca tối').join(' + ');
      const st = d <= n.date ? dayStats(d, all, n) : null;
      return `<button class="c${d.slice(0, 7) !== m ? ' o' : ''}${d === n.date ? ' today' : ''}" data-d="${d}"><b>${+d.slice(8)}</b>${sh ? `<i class="s">${esc(sh)}</i>` : ''}<i>${ts.length ? ts.length + ' việc' : ''}</i>${st && st.base ? `<i>${st.completion}% xong</i>` : ''}</button>`;
    }).join('')}</div>
    <h2 class="sec">Kế hoạch tháng</h2>
    <div class="row"><button class="b t" id="m-ai">${plan ? 'Lập lại' : 'Lập kế hoạch tháng (AI)'}</button></div>
    <div data-keep="month-ai"></div><div id="m-plan"></div>`;
  const go = x => { V.month = x; monthTab(el, vn()); mountKept(el); };
  $('#m-prev', el).onclick = () => go(addMonths(m, -1));
  $('#m-next', el).onclick = () => go(addMonths(m, 1));
  $$('[data-d]', el).forEach(b => b.onclick = () => { V.day = b.dataset.d; V.tab = 'ngay'; render(el.closest('section')); });
  $('#m-ai', el).onclick = async e => {
    const btn = e.target, box = keepBox('month-ai');
    btn.disabled = true; box.className = 'ai loading'; box.textContent = 'Đang lập kế hoạch tháng…';
    try {
      const r = await planMonth(m);
      if (!r || !Array.isArray(r.tuan)) throw { code: 'invalid_json' };
      await putPlan({ id: 'm' + m, kind: 'month', month: m, tong_quan: String(r.tong_quan || ''), tuan: r.tuan.slice(0, 6), chot: String(r.chot || ''), createdAt: Date.now() });
      box.className = 'ai'; box.textContent = '';
    } catch (err) { box.className = 'ai'; box.innerHTML = `<p class="dn">${esc(aiErr(err))}</p>`; }
    finally { btn.disabled = false; }
  };
  if (plan) $('#m-plan', el).innerHTML = `<p>${esc(plan.tong_quan)}</p>
    <table class="stack"><thead><tr><th>Tuần</th><th>Trọng tâm</th><th>Chỉ tiêu</th><th>Cảnh báo</th></tr></thead><tbody>
    ${plan.tuan.map(w => `<tr><td>${esc(w.tu ? dLabel(w.tu) : '')} – ${esc(w.den ? dLabel(w.den) : '')}</td><td>${esc(w.trong_tam)}</td><td>${(Array.isArray(w.chi_tieu) ? w.chi_tieu : [w.chi_tieu]).filter(Boolean).map(esc).join('<br>')}</td><td>${esc(w.canh_bao || '')}</td></tr>`).join('')}</tbody></table>
    ${plan.chot ? `<p><b>${esc(plan.chot)}</b></p>` : ''}`;
}

// ---------- Nguồn lịch ----------
function srcTab(el, n) {
  const all = A.all(), p = S.profile, m = ym(n.date);
  const shifts = all.filter(t => t.origin === 'sheet' && t.date >= n.date && t.date <= addDays(n.date, 13) && vis(t)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const shoots = all.filter(t => t.cat === 'quay' && t.date >= n.date && vis(t)).sort((a, b) => a.date.localeCompare(b.date));
  el.innerHTML = `<div class="g2">
    <div class="card"><h3 style="margin-top:0">Ca làm (sheet lịch làm việc)</h3><p><a class="b t s" href="#ca-fro">Mở mục Ca Fro</a> <span class="mu">— nhập tay cả tháng, ca tháng sau, đổi/nghỉ ca</span></p>
      <p class="mu">${p.shiftSheetId ? `Đọc sheet đã cấu hình, ký hiệu của bạn: <b>${esc(p.shiftCode || 'T')}</b>. ` : 'Chưa cấu hình sheet (mục Cài đặt). '}Đọc qua: ${ok(SHEETS) ? 'Google Sheets' : ok(DRIVE) ? 'Google Drive (file lớn có thể lỗi — dùng Dán lịch)' : 'chưa có connector'}.</p>
      <div class="row"><button class="b t s" id="s-m0">Đọc ca tháng ${+m.slice(5)}</button><button class="b g s" id="s-m1">Tháng ${+addMonths(m, 1).slice(5)}</button><button class="b g s" id="s-paste">Dán lịch từ sheet</button>${ok(CAL) ? '<button class="b g s" id="s-push">Ghi ca lên Calendar</button>' : ''}</div>
      <p id="s-res" class="mu" role="status"></p>
      <table class="stack"><thead><tr><th>Ngày</th><th>Ca</th><th>Giờ</th><th>Calendar</th></tr></thead><tbody>
      ${shifts.map(t => `<tr><td>${esc(dLabel(t.date))}</td><td>${esc(t.title)}</td><td>${hm(t.start)}–${hm(t.end)}</td><td>${t.calMismatch ? `<span class="dn">lệch: ${esc(t.calMismatch)}</span>` : t.calId ? 'khớp' : t.calCandidate ? 'đã có sự kiện' : '<span class="dn">chưa có</span>'}</td></tr>`).join('') || '<tr><td colspan="4" class="mu">Chưa có ca trong 14 ngày tới.</td></tr>'}</tbody></table></div>
    <div class="card"><h3 style="margin-top:0">Lịch học, ngày quay, đột xuất</h3>
      <p class="mu">Lịch học tạo thành sự kiện lặp hằng tuần trên Google Calendar. Ngày quay tự sinh chuỗi quay → dựng → đăng. Việc đột xuất được ghi ngay (kể cả khi đang khóa) và app đề nghị dời các việc bị đè.</p>
      <div class="row"><button class="b g" id="s-school">Thêm lịch học</button><button class="b g" id="s-shoot">Thêm ngày quay</button><button class="b g" id="s-urgent">Việc đột xuất</button></div>
      <h3>Ngày quay sắp tới</h3>${shoots.length ? `<ul>${shoots.slice(0, 8).map(t => `<li>${esc(dLabel(t.date))} ${hm(t.start)} — ${esc(t.title)}</li>`).join('')}</ul>` : '<p class="mu">Chưa có. Có lịch quay là cập nhật ngay để app xếp dựng và đăng.</p>'}
      <h3>Google Calendar</h3><p class="mu">${A.SYNC.at ? 'Đồng bộ lần cuối ' + new Date(A.SYNC.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : 'Chưa đồng bộ trong phiên này'}${A.SYNC.err ? ' · lỗi: ' + esc(A.SYNC.err) : ''}</p>
      <div class="row"><button class="b g" id="s-sync" ${ok(CAL) ? '' : 'disabled'}>Đồng bộ ngay</button></div></div></div>
    ${sdCard(all, p, n)}`;
  const res = $('#s-res', el);
  const imp = month => async e => {
    e.target.disabled = true; res.textContent = 'Đang đọc sheet…';
    try { const r = await A.importShifts(month); res.textContent = `Tab "${r.tab}" (qua ${r.via}): ${r.shifts.length} ca của bạn — thêm ${r.added}, đổi ${r.changed}, bỏ ${r.dropped}.`; }
    catch (err) { res.innerHTML = `<span class="dn">${esc(err?.message || errText(err))}</span> — dùng "Dán lịch từ sheet".`; }
    finally { e.target.disabled = false; }
  };
  $('#s-m0', el).onclick = imp(m);
  $('#s-m1', el).onclick = imp(addMonths(m, 1));
  $('#s-paste', el).onclick = () => pasteDialog(m);
  const push = $('#s-push', el);
  if (push) push.onclick = async () => { push.disabled = true; res.textContent = 'Đang ghi lên Calendar…'; const r = await A.pushShiftsToCal(); res.textContent = `Sửa ${r.fixed}, tạo ${r.made} sự kiện.${r.errs.length ? ' Lỗi: ' + r.errs[0] : ''}`; push.disabled = false; };
  $('#s-school', el).onclick = () => addDialog(n.date, 'school');
  $('#s-shoot', el).onclick = () => addDialog(n.date, 'shoot');
  $('#s-urgent', el).onclick = () => addDialog(n.date, 'urgent');
  const sdRes = $('#sd-res', el);
  $('#sd-fill', el).onclick = async e => {
    e.target.disabled = true; sdRes.textContent = 'Đang xếp nhịp ngày…';
    try {
      const r = await A.fillSD({ from: n.date, to: addDays(n.date, p.sdDays || 7), force: true });
      toast(r ? `Nhịp ngày: tạo ${r.made}, xếp lại ${r.moved}, gộp ${r.merged} khối cũ, ghi ${r.cal} sự kiện lên Calendar${r.dropped ? `, gỡ ${r.dropped} khối không còn chỗ` : ""}${r.owed ? `, ${r.owed} khối phải bù` : ""}${r.prep ? `, ${r.prep} buổi chuẩn bị job` : ""}.${r.errs.length ? ' Lỗi: ' + r.errs[0] : ''}` : 'Vừa chạy ở tab khác — thử lại sau ít giây.', 6000);
      srcTab(el, vn());
    } catch (err) { sdRes.innerHTML = `<span class="dn">${esc(err?.message || errText(err))}</span>`; }
    finally { e.target.disabled = false; }
  };
  const rm = $('#sd-rm', el);
  if (rm) rm.onclick = async () => {
    const list = A.oldSDBlocks();
    if (!(await ask(`Xóa ${list.length} khối "Gym / SD" cũ khỏi Google Calendar? Các khối SD chi tiết đã thay chỗ của chúng. Không hoàn tác được trên Calendar.`, 'Xóa trên Calendar'))) return;
    rm.disabled = true; sdRes.textContent = 'Đang xóa…';
    const r = await A.removeOldSDBlocks();
    toast(`Đã xóa ${r.n} khối cũ trên Calendar.${r.errs.length ? ' Lỗi: ' + r.errs[0] : ''}`, 6000); srcTab(el, vn());
  };
  $('#s-sync', el).onclick = async e => {
    e.target.disabled = true;
    try { const r = await A.syncCalendar(); toast(`Calendar: ${r.total} sự kiện · mới ${r.created}, cập nhật ${r.updated}, bị xóa ${r.removed}.`); }
    catch (err) { toast(A.SYNC.err || errText(err), 6000); }
    finally { e.target.disabled = false; }
  };
}
function sdCard(all, p, n) {
  const items = sdItems(p), days = [...Array(p.sdDays || 7)].map((_, i) => addDays(n.date, i)), old = A.oldSDBlocks();
  const owed = owedList(all, n, p), gw = gymWeek(n.date, all, p, n);
  const rows = days.map(d => {
    const ts = all.filter(t => t.date === d && (t.origin === 'sd' || SD_CATS.has(t.cat)) && !['merged', 'moved', 'cancelled'].includes(t.status)).sort((a, b) => a.start - b.start);
    const miss = p.sdStart && d >= p.sdStart ? sdPlan(d, all, p, { now: n }).missing.filter(m => !m.covered && !m.quiet) : [];
    const debt = all.filter(t => t.date === d && isDebt(t));
    for (let i = miss.length - 1; i >= 0; i--) if (debt.some(t => t.sdKey === miss[i].key)) miss.splice(i, 1);
    return `<tr><td>${esc(dLabel(d))}<br><small class="mu">dậy ${esc(wakeOn(d, p))}</small></td><td>${ts.map(t => `<span class="sdc" style="border-color:${CATS[t.cat]?.[1] || '#888'}" title="${esc(t.title)}">${hm(t.start)} ${t.makeupOf ? 'Bù ' : ''}${esc((CATS[t.cat]?.[0] || t.cat).replace('SD · ', ''))}${t.atShop ? ' (quán)' : ''}${t.short ? ' ↓' : ''}${t.status === 'done' ? ' ✓' : ''}</span>`).join(' ') || '<span class="mu">—</span>'}</td>
      <td>${miss.length || debt.length ? `<span class="dn">${[...debt.map(t => 'Nợ bù: ' + esc(t.title.replace('SD · ', ''))), ...miss.map(m => esc(CATS[m.cat]?.[0].replace('SD · ', '') || m.title))].join(', ')}</span>${miss[0] ? `<br><small>${esc(miss[0].why)}</small>` : ''}` : '—'}</td></tr>`;
  }).join('');
  return `<div class="card sec"><h3 style="margin-top:0">Nhịp mỗi ngày</h3>
    <p class="mu">Thứ tự ưu tiên (thiếu giờ thì cắt từ cuối lên): Job › Học › ${items.map(it => `${esc(it.title.replace('SD · ', ''))} ${it.dur}′${it.shop === false ? '' : it.shop === 'prefer' ? ' (ưu tiên trong ca)' : ' (được làm trong ca)'}`).join(' › ')}.
    Gym ${p.gymPerWeek ?? 4} buổi/tuần — tuần này: ${gw.have} đã có + ${gw.want.size} sẽ xếp${gw.have + gw.want.size < 3 ? ' <b class="down">(dưới 3: báo đỏ)</b>' : ''}. Món bị đẩy (đổi ca, job) phải bù trong ${p.makeupDays ?? 3} ngày${owed.length ? ` — <b class="down">đang nợ ${owed.length} khối</b>` : ''}.
    ${p.sdAuto === false ? 'Đang <b>tắt</b> tự xếp.' : `Tự xếp ${p.sdDays || 7} ngày tới mỗi lần mở app${p.sdToCal === false ? '' : ' và ghi lên Google Calendar (có báo thức)'}.`} Khối em tự dời trên Calendar sẽ được giữ nguyên.</p>
    <div class="row"><button class="b t s" id="sd-fill">Xếp lại ${p.sdDays || 7} ngày tới</button>${old.length && ok(CAL) ? `<button class="b c s" id="sd-rm">Xóa ${old.length} khối "Gym / SD" cũ trên Calendar</button>` : ''}<a class="b g s" href="#cai-dat">Đổi thời lượng / giờ</a></div>
    <p id="sd-res" class="mu" role="status"></p>
    <table class="stack"><thead><tr><th>Ngày</th><th>Các khối</th><th>Không xếp được / nợ bù</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
export function pasteDialog(m) {
  modal('Dán lịch ca từ sheet', `
    <p class="mu">Mở sheet lịch làm việc, chọn từ hàng "NGÀY" đến hết các hàng ca (cả cột tên ca), Ctrl+C rồi dán vào đây.</p>
    <label for="pm">Tháng</label><input id="pm" type="month" value="${m}">
    <label for="pt">Nội dung dán</label><textarea id="pt" style="min-height:160px"></textarea>
    <p id="pr" class="mu" role="status"></p>
    <div class="row end"><button class="b g" id="pchk">Kiểm tra</button><button class="b t" id="pok" disabled>Lưu các ca</button></div>`, {
    onMount: (el, close) => {
      let got = [];
      $('#pchk', el).onclick = () => {
        got = parsePasted($('#pt', el).value, S.profile.shiftCode || 'T', $('#pm', el).value, S.profile.shiftTimes);
        $('#pr', el).textContent = got.length ? `Tìm thấy ${got.length} ca: ` + got.map(s => `${+s.date.slice(8)}/${+s.date.slice(5, 7)} ${s.ca === 'S' ? 'sáng' : 'tối'}`).join(', ') : 'Không thấy ca nào có ký hiệu ' + (S.profile.shiftCode || 'T') + ' — kiểm tra đã chép cả hàng "NGÀY" chưa.';
        $('#pok', el).disabled = !got.length;
      };
      $('#pok', el).onclick = async () => { const r = await A.applyShifts(got, $('#pm', el).value); close(); toast(`Đã lưu: thêm ${r.added}, đổi ${r.changed}, bỏ ${r.dropped} ca.`); };
    }
  });
}
