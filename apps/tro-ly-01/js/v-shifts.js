// Màn "Ca Fro": luôn có chỗ cập nhật ca — tháng này, tháng sau, đổi/nghỉ/thêm ca. Ca là xương sống: có ca thì anh mới xếp được quay, SD, gym.
import { vn, addDays, hm, esc, dLabel, ym, addMonths, monthDays, dow } from './util.js';
import { S } from './store.js';
import { $, $$, toast } from './ui.js';
import { froEstimate } from './engine.js';
import * as A from './actions.js';
import { ok, CAL, SHEETS, DRIVE, errText } from './google.js';
import { pasteDialog } from './v-plan.js';

const V = { month: null, grid: null, gridMonth: null };
const LIVE = t => !['cancelled', 'merged', 'moved', 'past'].includes(t.status);
const MTXT = m => `tháng ${+m.slice(5)}`;
export function monthInfo(month, all = A.all(), n = vn()) {
  const sh = all.filter(t => t.cat === 'fro' && t.date.startsWith(month) && !t.allDay && LIVE(t));
  const mins = sh.reduce((a, t) => a + Math.max(0, (t.end ?? 0) - (t.start ?? 0)), 0);
  const upd = S.profile.shiftsUpdated?.[month] || null;
  return { n: sh.length, hours: Math.round(mins / 6) / 10, upd, empty: !sh.length, future: sh.filter(t => t.date >= n.date).length };
}
// Cảnh báo dùng chung (Hôm nay + màn này): tháng sau chưa có ca
export function shiftAlert(n = vn()) {
  const nm = addMonths(ym(n.date), 1), d = +n.date.slice(8), info = monthInfo(nm, A.all(), n);
  if (!info.empty || d < 20) return null;
  return { month: nm, urgent: d >= 25, text: `Chưa có ca Fro ${MTXT(nm)}${d >= 25 ? ` — còn ${monthDays(ym(n.date)) - d + 1} ngày là sang tháng` : ''}. Quán chốt lịch là cập nhật ngay để anh xếp tuần đầu tháng.` };
}

export function render(el) {
  const n = vn(), m0 = ym(n.date), m1 = addMonths(m0, 1);
  V.month ||= shiftAlert(n) ? m1 : m0;
  const all = A.all(), i0 = monthInfo(m0, all, n), i1 = monthInfo(m1, all, n), al = shiftAlert(n), p = S.profile;
  const fe = froEstimate(all, p, m0, [...S.money.values()]);
  const next = all.filter(t => t.cat === 'fro' && t.date >= n.date && t.date <= addDays(n.date, 13) && !t.allDay && LIVE(t)).sort((a, b) => (a.date + String(a.start).padStart(4, '0')).localeCompare(b.date + String(b.start).padStart(4, '0')));
  const assumed = all.filter(t => t.cat === 'fro' && t.assumed && t.status === 'done' && t.date >= addDays(n.date, -40));
  const card = (m, i) => `<div class="k"><b class="${i.empty ? 'down' : ''}">${i.n} ca</b><span>${esc(MTXT(m))} · ${i.hours} giờ${i.upd ? ' · cập nhật ' + esc(dLabel(i.upd)) : i.empty ? ' · <b>CHƯA CÓ</b>' : ''}</span></div>`;
  el.innerHTML = `<div class="lede"><div class="sp"><h1>Ca Fro</h1><p class="mu">Ca là xương sống của lịch: có ca thì anh mới xếp được quay, SD, gym quanh nó. Quán chốt lịch, đổi ca, nghỉ ca → cập nhật ở đây ngay, app tự xếp lại và ghi lên Calendar. App <b>chỉ đọc</b> sheet của quán, không bao giờ sửa sheet.</p></div></div>
    ${al ? `<p class="banner ${al.urgent ? 'bad' : ''}" role="alert">${esc(al.text)}</p>` : ''}
    <div class="kpis">${card(m0, i0)}${card(m1, i1)}<div class="k"><b>${fe.settled ? 'đã nhận' : (fe.amount || 0).toLocaleString('vi-VN') + 'đ'}</b><span>lương ca ${esc(MTXT(m0))} tạm tính (${fe.hours || 0} giờ đã làm)</span></div></div>
    ${assumed.length ? `<p class="warnbox">Có ${assumed.length} ca trước mốc làm lại được <b>tạm tính là đã làm</b> theo lịch (${assumed.slice(0, 6).map(t => esc(dLabel(t.date)) + ' ' + (t.start < 720 ? 'S' : 'T')).join(', ')}${assumed.length > 6 ? '…' : ''}). Ca nào em không đi thì bấm "Không đi" để lương tạm tính đúng.</p>
      <div class="row">${assumed.slice(0, 10).map(t => `<button class="b g s" data-undo="${esc(t.id)}">Không đi ${esc(dLabel(t.date))} ${t.start < 720 ? 'S' : 'T'}</button>`).join('')}</div>` : ''}

    <div class="card sec"><h3 style="margin-top:0">1 · Lấy ca từ sheet của quán</h3>
      <p class="mu">${p.shiftSheetId ? `Đọc sheet đã cấu hình, ký hiệu của em: <b>${esc(p.shiftCode || 'T')}</b>.` : 'Chưa cấu hình sheet (mục Cài đặt).'} Đọc qua: ${ok(SHEETS) ? 'Google Sheets' : ok(DRIVE) ? 'Google Drive' : 'chưa có connector'}. Sheet chưa có tab tháng mới thì dùng mục 2 (nhập tay).</p>
      <div class="row"><button class="b ${V.month === m0 ? 't' : 'g'} s" data-imp="${m0}">Đọc ca ${esc(MTXT(m0))}</button><button class="b ${V.month === m1 ? 't' : 'g'} s" data-imp="${m1}">Đọc ca ${esc(MTXT(m1))}</button><button class="b g s" id="f-paste">Dán lịch từ sheet</button>${ok(CAL) ? '<button class="b g s" id="f-push">Ghi ca lên Calendar</button>' : ''}</div>
      <p id="f-res" class="mu" role="status"></p></div>

    <div class="card sec"><h3 style="margin-top:0">2 · Nhập / sửa ca cả tháng</h3>
      <div class="row"><label for="f-m" class="mu" style="margin:0">Tháng</label><select id="f-m" style="width:auto"><option value="${m0}" ${V.month === m0 ? 'selected' : ''}>${esc(MTXT(m0))}</option><option value="${m1}" ${V.month === m1 ? 'selected' : ''}>${esc(MTXT(m1))}</option></select>
        <span class="mu">Bấm từng ngày để đổi: — (nghỉ) → S (sáng ${esc(p.shiftTimes?.S?.join('–') || '10:30–18:00')}) → T (tối ${esc(p.shiftTimes?.T?.join('–') || '18:00–24:00')}) → ST (cả hai)</span></div>
      <div id="f-grid"></div>
      <div class="row end"><span class="mu" id="f-cnt"></span><button class="b t" id="f-save">Lưu ca ${esc(MTXT(V.month))}</button></div></div>

    <div class="card sec"><h3 style="margin-top:0">3 · Thay đổi lẻ (đổi ca, xin nghỉ, thêm ca)</h3>
      <div class="g4"><div><label for="c-t">Loại</label><select id="c-t"><option value="swap_shift">Đổi ca</option><option value="cancel_shift">Nghỉ ca</option><option value="add_shift">Thêm ca</option></select></div>
      <div><label for="c-d">Ngày</label><input id="c-d" type="date" value="${n.date}" min="${n.date}"></div>
      <div><label for="c-ca">Ca</label><select id="c-ca"><option value="S">Sáng</option><option value="T" selected>Tối</option></select></div>
      <div class="c-sw"><label for="c-d2">Đổi sang ngày</label><input id="c-d2" type="date" min="${n.date}"></div>
      <div class="c-sw"><label for="c-ca2">Sang ca</label><select id="c-ca2"><option value="">giữ ca</option><option value="S">Sáng</option><option value="T">Tối</option></select></div>
      <div class="c-rs" hidden><label for="c-r">Lý do</label><input id="c-r" placeholder="vd: xin nghỉ đi job MC"></div></div>
      <p id="c-res" class="mu" role="status"></p>
      <div class="row end"><button class="b t" id="c-ok">Lưu thay đổi</button></div></div>

    <h2 class="sec">Ca 14 ngày tới</h2>
    <table class="stack"><thead><tr><th>Ngày</th><th>Ca</th><th>Giờ</th><th>Nguồn</th><th>Calendar</th></tr></thead><tbody>
    ${next.map(t => `<tr><td>${esc(dLabel(t.date))}</td><td>${esc(t.title)}</td><td>${hm(t.start)}–${hm(t.end)}</td><td>${t.manual ? 'em nhập' : t.swap ? 'đổi ca' : t.origin === 'sheet' ? 'sheet' : 'Calendar'}</td><td>${t.calMismatch ? `<span class="dn">lệch: ${esc(t.calMismatch)}</span>` : t.calId ? 'khớp' : '<span class="dn">chưa có</span>'}</td></tr>`).join('') || '<tr><td colspan="5" class="mu">Chưa có ca nào trong 14 ngày tới.</td></tr>'}</tbody></table>`;

  // --- 1: sheet
  const res = $('#f-res', el);
  $$('[data-imp]', el).forEach(b => b.onclick = async () => {
    b.disabled = true; res.textContent = 'Đang đọc sheet…';
    try { const r = await A.importShifts(b.dataset.imp); res.textContent = `Tab "${r.tab}" (qua ${r.via}): ${r.shifts.length} ca của em — thêm ${r.added}, đổi ${r.changed}, bỏ ${r.dropped}.`; if (r.shifts.length) { try { await A.fillSD({ force: true }); } catch {} } }
    catch (err) { res.innerHTML = `<span class="dn">${esc(err?.message || errText(err))}</span> — sheet chưa có tab tháng này thì nhập tay ở mục 2.`; }
    finally { b.disabled = false; }
  });
  $('#f-paste', el).onclick = () => pasteDialog(V.month);
  const push = $('#f-push', el);
  if (push) push.onclick = async () => { push.disabled = true; res.textContent = 'Đang ghi lên Calendar…'; const r = await A.pushShiftsToCal(); res.textContent = `Sửa ${r.fixed}, tạo ${r.made} sự kiện.${r.errs.length ? ' Lỗi: ' + r.errs[0] : ''}`; push.disabled = false; };
  $$('[data-undo]', el).forEach(b => b.onclick = async () => { await A.markShiftSkipped(b.dataset.undo); toast('Đã ghi: ca đó em không đi.'); });

  // --- 2: lưới tháng
  if (V.gridMonth !== V.month || !V.grid) { V.grid = A.monthShiftMap(V.month); V.gridMonth = V.month; }
  drawGrid(el, n);
  $('#f-m', el).onchange = e => { V.month = e.target.value; V.grid = null; render(el); };
  $('#f-save', el).onclick = async e => {
    e.target.disabled = true; $('#f-cnt', el).textContent = 'Đang lưu, ghi Calendar và xếp lại lịch…';
    try {
      const r = await A.setMonthShifts(V.month, V.grid);
      V.grid = null;
      toast(`Ca ${MTXT(V.gridMonth)}: thêm ${r.added}, bỏ ${r.removed}${r.cal ? `, ghi ${r.cal} sự kiện lên Calendar` : ''}${r.skipped ? ` · ${r.skipped} ca do em tự tạo trên Calendar, xóa ở Calendar nếu nghỉ` : ''}.${r.errs.length ? ' Lỗi: ' + r.errs[0] : ''}`, 7000);
    } catch (err) { $('#f-cnt', el).textContent = 'Lỗi: ' + (err?.message || err); e.target.disabled = false; }
  };

  // --- 3: thay đổi lẻ
  const sync = () => { const t = $('#c-t', el).value; $$('.c-sw', el).forEach(x => x.hidden = t !== 'swap_shift'); $('.c-rs', el).hidden = t !== 'cancel_shift'; };
  $('#c-t', el).onchange = sync; sync();
  $('#c-ok', el).onclick = async e => {
    const type = $('#c-t', el).value, date = $('#c-d', el).value, ca = $('#c-ca', el).value, r = $('#c-res', el);
    const c = type === 'swap_shift' ? { type, from_date: date, ca, to_date: $('#c-d2', el).value, to_ca: $('#c-ca2', el).value || ca } : type === 'cancel_shift' ? { type, date, ca, reason: $('#c-r', el).value.trim() || 'Nghỉ ca' } : { type, date, ca };
    if (!date || (type === 'swap_shift' && !c.to_date)) { r.textContent = 'Chọn đủ ngày.'; return; }
    e.target.disabled = true; r.textContent = 'Đang lưu…';
    try { const out = await A.applyChanges([c]); r.textContent = out.join(' · '); toast(out[0], 6000); }
    catch (err) { r.textContent = 'Lỗi: ' + (err?.message || err); }
    finally { e.target.disabled = false; }
  };
}

const CYCLE = ['', 'S', 'T', 'ST'];
function drawGrid(el, n) {
  const m = V.month, nd = monthDays(m), first = m + '-01', pad = (dow(first) + 6) % 7;
  const cells = [...Array(pad)].map(() => '<div></div>');
  for (let i = 1; i <= nd; i++) {
    const d = m + '-' + String(i).padStart(2, '0'), v = V.grid[d] || '', past = d < n.date;
    cells.push(`<button class="fg ${v ? 'on' : ''}${d === n.date ? ' td' : ''}" data-d="${d}" ${past ? 'disabled' : ''} aria-label="Ngày ${i}: ${v || 'nghỉ'}"><small>${i}</small><b>${v || '—'}</b></button>`);
  }
  $('#f-grid', el).innerHTML = `<div class="fgrid">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(x => `<div class="mu fh">${x}</div>`).join('')}${cells.join('')}</div>`;
  const cnt = Object.values(V.grid).reduce((a, v) => a + String(v || '').length, 0);
  $('#f-cnt', el).textContent = `${cnt} ca trong ${MTXT(m)}`;
  $$('#f-grid [data-d]', el).forEach(b => b.onclick = () => { const d = b.dataset.d; V.grid[d] = CYCLE[(CYCLE.indexOf(V.grid[d] || '') + 1) % CYCLE.length]; drawGrid(el, n); });
}
