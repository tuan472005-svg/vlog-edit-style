// Các hộp thoại thao tác: xong việc, lịch bù, hủy có lý do, thêm việc / ngày quay / đột xuất, bản B–C, check-in, check-out.
import { vn, addDays, hm, toMin, esc, dLabel, uid, weekStart } from './util.js';
import { S, putDay, putMoney, remember } from './store.js';
import { modal, toast, $, $$, chip, opts, formData, aiStream } from './ui.js';
import { CATS, FIXED, LOST, dur, sleepOf, compareDays, wakeOn } from './engine.js';
import * as A from './actions.js';
import { dayVerdict, learnFrom } from './brain.js';

const slotBtn = s => `<button class="b g s" data-slot="${s.date}|${s.start}|${s.end}">${esc(dLabel(s.date))} ${hm(s.start)}–${hm(s.end)}${s.heavy ? ' · ngày nặng' : ''}</button>`;

export function doneDialog(t, after) {
  const paid = ['mc', 'tour'].includes(t.cat) || /job|booking/i.test(t.title);
  modal('Xác nhận xong: ' + t.title, `
    <label for="dq">Chất lượng tự đánh giá</label><select id="dq" name="q">${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${n} / 5</option>`).join('')}</select>
    <label for="da">Thời gian thực làm (phút)</label><input id="da" name="a" type="number" min="1" inputmode="numeric" value="${t.startedAt ? Math.max(5, Math.round((Date.now() - t.startedAt) / 60000)) : dur(t)}">
    ${paid ? `<label for="dm">Thù lao job này (đ) — để trống nếu chưa nhận</label><input id="dm" name="m" type="number" min="0" inputmode="numeric" placeholder="vd 500000" value="${t.fee ? +t.fee : ''}">` : ''}
    <label for="dn">Ghi chú (kết quả cụ thể: số clip, số trang, số lần tập…)</label><textarea id="dn" name="n"></textarea>
    <div class="row end" style="margin-top:12px"><button class="b t" id="dok">Xong</button></div>`, {
    onMount: (el, close) => $('#dok', el).onclick = async () => {
      const f = formData(el);
      const r = A.doneTask(t.id, { quality: +f.q, actualMin: +f.a || null, note: f.n });
      if (!r.ok) return toast(r.why, 5000);
      if (paid && +f.m > 0) await putMoney({ id: uid('m'), date: t.date, type: 'in', src: t.cat === 'tour' ? 'tour' : 'mc', amount: +f.m, hours: Math.round((+f.a || dur(t)) / 6) / 10, note: t.title, taskId: t.id, createdAt: Date.now() });
      close(); toast('Đã ghi nhận: xong.'); after?.();
    }
  });
}

export function makeupDialog(t, { markMiss = true, planned = false } = {}) {
  const fixedT = FIXED.has(t.cat) || t.fixed;
  const sug = A.suggestMakeup(t, 4), now = vn(), d = dur(t) || 60;
  modal((t.status === 'missed' || markMiss ? 'Lịch bù: ' : 'Dời: ') + t.title, `
    <p class="mu">${esc(dLabel(t.date))} ${hm(t.start)}–${hm(t.end)} · ${d} phút. Luật: phải có lịch bù trong ${S.profile.maxDelayDays || 7} ngày, không trùng lịch, không vào giờ ngủ. Ngày đã quá ${S.profile.maxLoadH || 12} giờ việc <b>vẫn xếp được</b> (anh chỉ cảnh báo). Chưa xếp xong thì app vẫn khóa.</p>
    ${fixedT ? `<p class="warnbox">Đây là cam kết cố định (${esc(CATS[t.cat]?.[0] || '')}). Không bù được thì dùng "Hủy có lý do".</p>` : ''}
    <h3>Gợi ý chỗ trống phù hợp</h3><div class="row" id="sg">${sug.map(slotBtn).join('') || '<span class="mu">Không còn chỗ trống trong 7 ngày — lịch đang quá tải, phải bỏ bớt việc khác.</span>'}</div>
    <h3 class="sec">Hoặc tự chọn</h3>
    <div class="g3"><div><label for="md">Ngày</label><input id="md" type="date" value="${sug[0]?.date || now.date}"></div>
    <div><label for="ms">Bắt đầu</label><input id="ms" type="time" value="${hm(sug[0]?.start ?? Math.ceil((now.min + 30) / 15) * 15)}"></div>
    <div><label for="ml">Thời lượng (phút)</label><input id="ml" type="number" min="15" step="15" value="${d}"></div></div>
    <p id="mv" class="dn" role="alert"></p>
    <div class="row end"><button class="b g" id="mx">Hủy có lý do</button><button class="b t" id="mok">Chốt lịch bù</button></div>`, {
    onMount: (el, close) => {
      const go = async slot => {
        const err = A.checkSlot(slot, t.id);
        if (err) { $('#mv', el).textContent = 'Không hợp lệ: ' + err; return; }
        const warn = A.slotWarn(slot, t.id);
        if (markMiss && ['todo', 'doing'].includes(t.status)) await A.markMissed(t.id);
        const r = await A.moveTask(t.id, slot, { planned, reason: planned ? 'Dời trước' : '' });
        close(); toast(`Đã xếp lịch bù ${dLabel(slot.date)} ${hm(slot.start)}.` + (r.calNote ? ' (Calendar: ' + r.calNote + ')' : ' Đã cập nhật Google Calendar.') + (warn ? ' ' + warn : ''), warn ? 8000 : 5000);
      };
      $$('[data-slot]', el).forEach(b => b.onclick = () => { const [date, s, e] = b.dataset.slot.split('|'); go({ date, start: +s, end: +e }); });
      $('#mok', el).onclick = () => { const s = toMin($('#ms', el).value), l = +$('#ml', el).value || d; go({ date: $('#md', el).value, start: s, end: s + l }); };
      $('#mx', el).onclick = () => { close(); excuseDialog(t); };
    }
  });
}

export function excuseDialog(t) {
  const fixedT = FIXED.has(t.cat) || t.fixed;
  modal('Hủy có lý do: ' + t.title, `
    ${fixedT ? '<p>Cam kết bên ngoài (ca làm, lịch học, job, họp) bị hủy/đổi ca: ghi rõ lý do và người thay.</p>' : '<p class="warnbox"><b>Việc tự đặt cho mục tiêu không được hủy.</b> Chỉ hủy khi việc đó thật sự không còn cần (vd. sự kiện bị hủy). Lần hủy này sẽ được ghi vào nhận xét.</p>'}
    <label for="xr">Lý do cụ thể</label><textarea id="xr" placeholder="vd: đổi ca với Minh, Minh làm thay ca tối 20/12"></textarea>
    <p id="xv" class="dn" role="alert"></p>
    <div class="row end"><button class="b c" id="xok">Xác nhận hủy</button></div>`, {
    onMount: (el, close) => $('#xok', el).onclick = () => A.excuse(t.id, $('#xr', el).value).then(() => { close(); toast('Đã ghi nhận hủy có lý do.'); }).catch(e => $('#xv', el).textContent = e.message)
  });
}

export function addDialog(date = vn().date, kind = 'task') {
  const now = vn(), lockedNow = A.locked();
  const goalsOpt = `<option value="">— không gắn —</option>` + S.goals.map(g => `<option value="${esc(g.id)}">${esc(g.title)}</option>`).join('');
  modal('Thêm vào lịch', `
    <div class="tabs" role="tablist">${[['task', 'Việc'], ['shoot', 'Ngày quay'], ['urgent', 'Đột xuất'], ['school', 'Lịch học']].map(([k, v]) => `<button data-k="${k}" class="${k === kind ? 'on' : ''}">${v}</button>`).join('')}</div>
    ${lockedNow ? '<p class="warnbox"><b>Đang KHÓA.</b> Chỉ ghi được cam kết bên ngoài (ca, học, job MC/tour, họp, việc đột xuất). Việc tự đặt mới bị chặn cho đến khi xử lý việc cũ.</p>' : ''}
    <form id="af">
      <div id="f-title"><label for="at">Tiêu đề</label><input id="at" name="title" required placeholder="vd: Viết kịch bản video MC tập 3"></div>
      <div id="f-what" hidden><label for="aw">Quay gì</label><input id="aw" name="what" placeholder="vd: Vlog trekking Ao Vua"><label for="ap">Địa điểm</label><input id="ap" name="place"></div>
      <div class="g3">
        <div><label for="ad">Ngày</label><input id="ad" name="date" type="date" value="${date}"></div>
        <div><label for="as">Bắt đầu</label><input id="as" name="start" type="time" value="${hm(Math.ceil((date === now.date ? now.min + 30 : 540) / 15) * 15)}"></div>
        <div><label for="ae">Kết thúc</label><input id="ae" name="end" type="time" value="${hm(Math.ceil((date === now.date ? now.min + 90 : 600) / 15) * 15)}"></div>
      </div>
      <div class="g3" id="f-meta">
        <div><label for="ac">Loại</label><select id="ac" name="cat"><option value="">Tự đoán</option>${opts(Object.fromEntries(Object.entries(CATS).map(([k, v]) => [k, v[0]])))}</select></div>
        <div><label for="apr">Ưu tiên</label><select id="apr" name="prio"><option value="1">1 · bắt buộc</option><option value="2" selected>2 · nên làm</option><option value="3">3 · nếu còn sức</option></select></div>
        <div><label for="ag">Gắn mục tiêu</label><select id="ag" name="goal">${goalsOpt}</select></div>
      </div>
      <div id="f-shoot" hidden><label><input type="checkbox" name="edit" checked> Tự xếp lịch dựng (2 giờ, trong 3 ngày)</label><label><input type="checkbox" name="post" checked> Tự xếp lịch đăng bài</label></div>
      <div id="f-school" hidden><label for="ar">Lặp hằng tuần đến ngày</label><input id="ar" name="until" type="date" value="${addDays(date, 70)}"></div>
      <label><input type="checkbox" name="toCal" checked > Ghi lên Google Calendar (có nhắc trước ${(S.profile.reminders || [10, 0]).join(' và ')} phút)</label>
      <p id="av" class="dn" role="alert"></p>
      <div class="row end"><button class="b t" id="aok" type="submit">Lưu</button></div>
    </form>`, {
    onMount: (el, close) => {
      let k = kind;
      const show = () => {
        $$('.tabs button', el).forEach(b => b.classList.toggle('on', b.dataset.k === k));
        $('#f-title', el).hidden = k === 'shoot'; $('#f-what', el).hidden = k !== 'shoot'; $('#f-shoot', el).hidden = k !== 'shoot'; $('#f-school', el).hidden = k !== 'school';
        $('#at', el).required = k !== 'shoot';
      };
      show();
      $$('.tabs button', el).forEach(b => b.onclick = e => { e.preventDefault(); k = b.dataset.k; show(); });
      $('#af', el).onsubmit = async e => {
        e.preventDefault();
        const f = formData(el), start = toMin(f.start); let end = toMin(f.end);
        if (end != null && start != null && end <= start) end += 1440;
        $('#av', el).textContent = '';
        try {
          if (k === 'shoot') {
            if (!f.what) throw new Error('Ghi nội dung quay.');
            const r = await A.addShoot({ date: f.date, start, end, what: f.what, place: f.place, edit: f.edit, post: f.post });
            close(); toast(`Đã tạo ${r.length} việc: quay${f.edit ? ', dựng' : ''}${f.post ? ', đăng' : ''}.`); return;
          }
          if (k === 'school') {
            const { calCreateRaw, ok, CAL, CAL_COLOR } = await import('./google.js');
            const { isoLocal, TZ } = await import('./util.js');
            if (!ok(CAL)) throw new Error('Cần Google Calendar để tạo lịch học lặp lại.');
            const day = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][new Date(f.date + 'T00:00:00Z').getUTCDay()];
            await calCreateRaw({ summary: 'Học: ' + f.title, startTime: isoLocal(f.date, start), endTime: isoLocal(f.date, end), timeZone: TZ, colorId: CAL_COLOR.school, recurrenceData: [`RRULE:FREQ=WEEKLY;BYDAY=${day};UNTIL=${f.until.replace(/-/g, '')}T235959Z`], description: 'Lịch học — Anh thư ký [TL01]', overrideReminders: [{ method: 'popup', minutes: 30 }] });
            close(); toast('Đã tạo lịch học lặp hằng tuần trên Google Calendar. Bấm Đồng bộ để kéo về.'); return;
          }
          const cat = f.cat || (k === 'urgent' ? 'meet' : '');
          const r = await A.addTask({ title: f.title, cat: cat || undefined, date: f.date, start, end, prio: +f.prio, goalId: f.goal || null, urgent: k === 'urgent', fixed: k === 'urgent' }, { toCal: f.toCal, force: k === 'urgent' });
          close();
          toast('Đã thêm.' + (r.calNote ? ' Calendar: ' + r.calNote : ''), 4000);
          if (k === 'urgent') afterUrgent(r.task);
        } catch (err) { $('#av', el).textContent = err.message || String(err); }
      };
    }
  });
}
// Việc đột xuất đè lên việc khác → đề nghị dời bằng bản B cho đúng khung đó
function afterUrgent(t) {
  const pv = A.previewVariant(t.date, 'B', [t.start, t.end]);
  const mv = (pv.auto?.moves || []).filter(m => m.task.id !== t.id);
  if (!mv.length) return;
  variantDialog(t.date, 'B', [t.start, t.end], `Việc đột xuất "${t.title}" đè lên ${mv.length} việc. Dời như sau?`);
}

export function variantDialog(date, mode, lostWin, intro = '') {
  let lw = lostWin || [LOST.sang[1], LOST.sang[2]];
  const render = el => {
    const pv = A.previewVariant(date, mode, lw, S.plans.get(weekKey(date)));
    let html = '';
    if (pv.fromPlan) html = `<p class="mu">Theo bản ${mode} của kế hoạch tuần (AI):</p><div class="tl">${pv.blocks.map(b => `<div class="ti"><div class="tm">${esc(b.start)}<small>${esc(b.end)}</small></div><div><div class="tt">${esc(b.title)}</div><div class="meta">${esc(b.replaces ? 'thay cho: ' + b.replaces : '')} ${esc(b.trigger || '')}</div></div></div>`).join('')}</div>`;
    else {
      const a = pv.auto;
      const mv = (a.moves || []).map(m => `<li><b>${esc(m.task.title)}</b> ${hm(m.task.start)} → ${m.to ? esc(dLabel(m.to.date)) + ' ' + hm(m.to.start) + '–' + hm(m.to.end) : '<span class="dn">không còn chỗ, phải tự xếp</span>'}</li>`).join('');
      const sh = (a.shrink || []).map(s => `<li><b>${esc(s.task.title)}</b> rút còn ${hm(s.task.start)}–${hm(s.end)}</li>`).join('');
      const kp = (a.keep || []).filter(t => t.warn).map(t => `<li class="dn">${esc(t.title)}: ${esc(t.warn)}</li>`).join('');
      html = `${mv ? '<h3>Dời</h3><ul>' + mv + '</ul>' : ''}${sh ? '<h3>Rút gọn</h3><ul>' + sh + '</ul>' : ''}${kp ? '<ul>' + kp + '</ul>' : ''}${!mv && !sh ? '<p class="mu">Không có việc nào cần đổi trong khung này.</p>' : ''}`;
    }
    $('#vp', el).innerHTML = html;
    return pv;
  };
  modal(`Bản ${mode} cho ${dLabel(date, true)}`, `
    ${intro ? `<p>${esc(intro)}</p>` : ''}
    <p class="mu">${mode === 'B' ? 'Bản dự phòng: việc bị lỡ (ngủ muộn, đột xuất…) được dời sang chỗ trống hợp lý — cùng ngày hoặc bù ngày khác. Cam kết cố định không tự dời.' : 'Bản rủi ro rút gọn: chỉ giữ cam kết cố định + việc ưu tiên 1 (rút ngắn), còn lại dời có lịch bù.'}</p>
    ${mode === 'B' && !lostWin ? `<label for="vl">Khung bị mất</label><select id="vl">${Object.entries(LOST).map(([k, v]) => `<option value="${k}">${esc(v[0])}</option>`).join('')}</select><div class="g3" id="vc" hidden><div><label for="v1">Từ</label><input id="v1" type="time" value="08:00"></div><div><label for="v2">Đến</label><input id="v2" type="time" value="12:00"></div></div>` : ''}
    <div id="vp" class="sec"></div>
    <div class="row end sec"><button class="b c" id="vok">Kích hoạt bản ${mode}</button></div>`, {
    onMount: (el, close) => {
      let pv = render(el);
      const sel = $('#vl', el);
      const upd = () => { const v = LOST[sel.value]; $('#vc', el).hidden = sel.value !== 'ca'; lw = sel.value === 'ca' ? [toMin($('#v1', el).value), toMin($('#v2', el).value)] : [v[1], v[2]]; pv = render(el); };
      if (sel) { sel.onchange = upd; $('#v1', el).onchange = upd; $('#v2', el).onchange = upd; }
      $('#vok', el).onclick = async () => {
        $('#vok', el).disabled = true; $('#vok', el).textContent = 'Đang áp dụng…';
        const notes = await A.applyVariant(date, mode, pv);
        await putDay(date, { mode, modeAt: Date.now() });
        close(); toast(`Đã chuyển ${dLabel(date)} sang bản ${mode}.` + (notes.length ? ' ' + notes.join(' ') : ''), 6000);
      };
    }
  });
}
export const weekKey = d => 'w' + weekStart(d);

export function checkinDialog(date = vn().date) {
  const d = S.days.get(date) || {};
  modal('Check-in sáng · ' + dLabel(date, true), `
    <div class="g3"><div><label for="cb">Đêm qua đi ngủ lúc</label><input id="cb" name="bed" type="time" value="${esc(d.sleep?.bed || '')}"></div>
    <div><label for="cw">Thức dậy lúc</label><input id="cw" name="wake" type="time" value="${esc(d.sleep?.wake || '')}"></div>
    <div><label for="cq">Chất lượng ngủ</label><select id="cq" name="q">${[5, 4, 3, 2, 1].map(n => `<option${d.sleep?.q == n ? ' selected' : ''}>${n}</option>`).join('')}</select></div></div>
    <label for="cm">Năng lượng buổi sáng (1–10)</label><input id="cm" name="m" type="range" min="1" max="10" value="${d.energy?.m || 6}" oninput="this.nextElementSibling.textContent=this.value"><b>${d.energy?.m || 6}</b>
    <label><input type="checkbox" name="free" ${d.free ? 'checked' : ''} > Hôm nay là ngày tự do (không ca/học buổi sáng)</label>
    <p class="mu">Dậy trễ hơn mục tiêu hôm nay ${esc(wakeOn(date, S.profile))} quá 60 phút → app đề nghị Bản B cho buổi sáng.</p>
    <div class="row end"><button class="b t" id="cok">Lưu</button></div>`, {
    onMount: (el, close) => $('#cok', el).onclick = async () => {
      const f = formData(el);
      await putDay(date, { sleep: { bed: f.bed, wake: f.wake, q: +f.q }, energy: { ...(d.energy || {}), m: +f.m }, free: f.free });
      close(); toast('Đã lưu check-in.');
      const late = toMin(f.wake) - toMin(wakeOn(date, S.profile));
      const sl = sleepOf({ sleep: { bed: f.bed, wake: f.wake } });
      if (late > 60 || (sl && sl.bed > 1440 + 60)) variantDialog(date, 'B', [0, toMin(f.wake) + 60], `Bạn dậy ${f.wake} (ngủ ${f.bed}). Buổi sáng coi như mất — dời việc sáng theo Bản B?`);
    }
  });
}

export function checkoutDialog(date = vn().date, aiBox) {
  const d = S.days.get(date) || {};
  modal('Check-out tối · ' + dLabel(date, true), `
    <label for="oa">Năng lượng buổi chiều (1–10)</label><input id="oa" name="a" type="range" min="1" max="10" value="${d.energy?.a || 6}" oninput="this.nextElementSibling.textContent=this.value"><b>${d.energy?.a || 6}</b>
    <label for="oe">Năng lượng buổi tối (1–10)</label><input id="oe" name="e" type="range" min="1" max="10" value="${d.energy?.e || 6}" oninput="this.nextElementSibling.textContent=this.value"><b>${d.energy?.e || 6}</b>
    <label for="os">Tự chấm hôm nay (1–10)</label><input id="os" name="self" type="number" min="1" max="10" value="${d.self || ''}" required>
    <label for="on">Hôm nay làm tốt gì / tệ gì (thật lòng)</label><textarea id="on" name="note">${esc(d.note || '')}</textarea>
    <div class="row end"><button class="b c" id="ook">Lưu và nhận xét thẳng</button></div>`, {
    onMount: (el, close) => $('#ook', el).onclick = async () => {
      const f = formData(el);
      if (!(+f.self >= 1 && +f.self <= 10)) return toast('Nhập điểm tự chấm 1–10.');
      await putDay(date, { energy: { ...(d.energy || {}), a: +f.a, e: +f.e }, self: +f.self, note: f.note, closedAt: Date.now() });
      close();
      if (aiBox) runVerdict(date, aiBox);
    }
  });
}
export async function runVerdict(date, box) {
  const a = addDays(date, -1), rows = compareDays(a, date, A.all(), S.days);
  try {
    const r = await aiStream(box, o => dayVerdict(a, date, rows, o));
    await putDay(date, { verdict: r.text.slice(0, 6000), verdictAt: Date.now() });
    const lessons = await learnFrom(r.text);
    for (const l of lessons) await remember(l, 'tự học ' + date);
    if (lessons.length) toast('Trợ lý đã ghi nhớ thêm ' + lessons.length + ' điều về bạn.');
  } catch {}
}

// Check-in nhanh: mọi khối chưa chốt (từ mốc khóa đến giờ) trên 1 màn — bấm Xong / Một phần / Không làm, lưu 1 lần
export function quickCheckinDialog(date = vn().date) {
  const n = vn(), since = S.profile.lockSince || n.date;
  const list = A.all().filter(t => t.date >= since && t.date <= date && !t.allDay && t.start != null && (['todo', 'doing'].includes(t.status) || (t.status === 'missed' && !t.excused && !t.movedTo)))
    .sort((a, b) => (a.date + String(a.start).padStart(4, '0')).localeCompare(b.date + String(b.start).padStart(4, '0')));
  const due = list.filter(t => t.date < n.date || (t.start ?? 0) <= n.min), later = list.filter(t => !due.includes(t));
  const row = t => `<div class="qc-r" data-id="${esc(t.id)}"><span class="sp"><b>${esc(t.title)}</b><br><small class="mu">${esc(dLabel(t.date))} ${hm(t.start)}–${hm(t.end)}${A.CHECK_ROUTINE(t) ? ' · không làm → app tự xếp bù' : ''}</small></span>
    <span class="qc-b" role="group" aria-label="Kết quả"><button class="b g s" data-v="done">Xong</button><button class="b g s" data-v="half">Một phần</button><button class="b g s" data-v="no">Không làm</button></span></div>`;
  modal('Check-in nhanh', `
    <p class="mu">Chốt hết một lần, không cần mở từng việc. Món nhịp ngày em không làm sẽ thành <b>nợ bù</b> và app tự tìm chỗ bù trong ${S.profile.makeupDays ?? 3} ngày. Ca làm, lịch học hay job mà không đi thì chọn "Không làm" (ghi là hủy).</p>
    <div class="row"><button class="b g s" id="qall">Tất cả đã đến giờ = Xong</button></div>
    ${due.length ? due.map(row).join('') : '<p class="mu">Không còn việc nào đến giờ mà chưa chốt. 👍</p>'}
    ${later.length ? `<details><summary>Việc còn lại hôm nay (${later.length}) — chốt sớm nếu đã làm</summary>${later.map(row).join('')}</details>` : ''}
    <p id="qres" class="mu" role="status"></p>
    <div class="row end"><button class="b t" id="qok">Lưu check-in</button></div>`, {
    onMount: (el, close) => {
      const pick = (r, v) => { r.dataset.v = v; for (const b of $$('[data-v]', r)) { const on = b.dataset.v === v; b.classList.toggle('t', on); b.classList.toggle('g', !on); b.setAttribute('aria-pressed', on); } };
      for (const r of $$('.qc-r', el)) for (const b of $$('[data-v]', r)) b.onclick = () => pick(r, b.dataset.v);
      $('#qall', el).onclick = () => { for (const r of $$('.qc-r', el)) if (due.some(t => t.id === r.dataset.id) && !r.dataset.v) pick(r, 'done'); };
      $('#qok', el).onclick = async e => {
        const entries = $$('.qc-r', el).filter(r => r.dataset.v).map(r => ({ id: r.dataset.id, v: r.dataset.v }));
        if (!entries.length) return toast('Chưa chọn việc nào.');
        e.target.disabled = true; $('#qres', el).textContent = 'Đang lưu…';
        try {
          const r = await A.quickCheckin(entries);
          await putDay(date, { checkins: [...((S.days.get(date) || {}).checkins || []), { at: Date.now(), n: entries.length }].slice(-10) });
          close(); toast(`Đã chốt ${entries.length} việc: xong ${r.done}, một phần ${r.half}, không làm ${r.no}${r.debt ? ` (${r.debt} món thành nợ bù, app đã tự xếp chỗ bù)` : ''}.`, 7000);
        } catch (err) { e.target.disabled = false; $('#qres', el).textContent = 'Lỗi: ' + (err?.message || err); }
      };
    }
  });
}
