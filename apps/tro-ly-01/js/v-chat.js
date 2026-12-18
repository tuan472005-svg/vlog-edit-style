// Màn "Trò chuyện": nói chuyện với trợ lý; trợ lý có công cụ đọc/ghi lịch, việc, thu chi, nhật ký ngày, ghi nhớ.
import { vn, esc, hm, toMin, md, uid, dLabel, addDays } from './util.js';
import { S, loadChat, saveChat, putMoney, putDay, remember } from './store.js';
import { $, $$, toast, aiErr, HOT } from './ui.js';
import { CATS, SRC_IN, CAT_OUT, findSlots, dur } from './engine.js';
import * as A from './actions.js';
import { chatRun, digest } from './brain.js';

const C = { date: null, msgs: [], busy: false, ctl: null, dict: undefined, el: null };
const QUICK = ['Hôm nay tôi phải ưu tiên gì, theo thứ tự?', 'Tôi dậy muộn, xếp lại buổi sáng giúp tôi', 'Đánh giá thẳng tuần này của tôi', 'Tuần sau nên quay mấy video, vào khung nào?', 'Tôi có nên nhận thêm job MC cuối tuần không?'];
const brief = t => ({ id: t.id, ngay: t.date, gio: t.allDay ? 'cả ngày' : `${hm(t.start)}-${hm(t.end)}`, viec: t.title, loai: CATS[t.cat]?.[0] || t.cat, trang_thai: t.status, uu_tien: t.prio });
const hhmm = { type: 'string', description: 'HH:MM (24h, giờ Việt Nam)' };

const TOOLS = [
  { name: 'get_overview', description: 'Tổng quan: mục tiêu, việc đang khóa, lịch hôm nay, 7 ngày qua, thu chi tháng, kênh, giấc ngủ.', inputSchema: { type: 'object', properties: {} }, execute: () => digest({ days: 7 }) },
  { name: 'list_tasks', description: 'Liệt kê việc trong khoảng ngày (YYYY-MM-DD).', inputSchema: { type: 'object', properties: { from: { type: 'string' }, to: { type: 'string' } }, required: ['from', 'to'] },
    execute: ({ from, to }) => A.all().filter(t => t.date >= from && t.date <= to && t.status !== 'merged').sort((a, b) => (a.date + String(a.start ?? 0).padStart(4, '0')).localeCompare(b.date + String(b.start ?? 0).padStart(4, '0'))).slice(0, 80).map(brief) },
  { name: 'find_slots', description: 'Tìm khung trống hợp lệ để xếp một việc (tôn trọng giờ ngủ, ca làm, tải tối đa).', inputSchema: { type: 'object', properties: { minutes: { type: 'number' }, cat: { type: 'string', enum: Object.keys(CATS) }, from_date: { type: 'string' } }, required: ['minutes'] },
    execute: ({ minutes, cat = 'other', from_date }) => { const n = vn(); const after = from_date && from_date > n.date ? { date: from_date, min: 0 } : n; return findSlots({ dur: +minutes || 60, cat, after, tasks: A.all(), profile: S.profile, bio: S.bio, n: 5 }).map(s => ({ ngay: s.date, tu: hm(s.start), den: hm(s.end) })); } },
  { name: 'add_task', description: 'Thêm việc vào lịch (và Google Calendar). Bị từ chối nếu đang khóa, trừ cam kết bên ngoài (ca, học, job MC/tour, họp) hoặc urgent=true.', inputSchema: { type: 'object', properties: { title: { type: 'string' }, date: { type: 'string' }, start: hhmm, end: hhmm, cat: { type: 'string', enum: Object.keys(CATS) }, prio: { type: 'number', enum: [1, 2, 3] }, urgent: { type: 'boolean' } }, required: ['title', 'date', 'start', 'end'] },
    execute: async ({ title, date, start, end, cat, prio = 2, urgent = false }) => { const s = toMin(start); let e = toMin(end); if (e <= s) e += 1440; const r = await A.addTask({ title, date, start: s, end: e, cat, prio, urgent, fixed: urgent || undefined }, { force: urgent }); note(`Đã thêm: ${title} · ${dLabel(date)} ${start}–${end}`); return { ok: true, id: r.task.id, canh_bao: r.task.warn || '', calendar: r.calNote || 'đã ghi' }; } },
  { name: 'mark_task', description: 'Đánh dấu việc xong hoặc trượt.', inputSchema: { type: 'object', properties: { id: { type: 'string' }, status: { type: 'string', enum: ['done', 'missed'] }, note: { type: 'string' } }, required: ['id', 'status'] },
    execute: async ({ id, status, note: nt = '' }) => { const t = S.tasks.get(id); if (!t) throw new Error('Không thấy việc ' + id); if (status === 'done') { const r = A.doneTask(id, { note: nt }); if (!r.ok) throw new Error(r.why); } else await A.markMissed(id, nt); note(`${status === 'done' ? 'Xong' : 'Trượt'}: ${t.title}`); return { ok: true }; } },
  { name: 'reschedule_task', description: 'Dời hoặc xếp lịch bù một việc sang khung mới (phải hợp lệ: ≤7 ngày, không trùng, không vào giờ ngủ).', inputSchema: { type: 'object', properties: { id: { type: 'string' }, date: { type: 'string' }, start: hhmm, end: hhmm }, required: ['id', 'date', 'start'] },
    execute: async ({ id, date, start, end }) => { const t = S.tasks.get(id); if (!t) throw new Error('Không thấy việc ' + id); const s = toMin(start), e = end ? toMin(end) : s + (dur(t) || 60); const err = A.checkSlot({ date, start: s, end: e }, id); if (err) throw new Error(err); const n = vn(); const past = t.date < n.date || (t.date === n.date && (t.end ?? 0) <= n.min); if (past && t.status === 'todo') await A.markMissed(id, 'trượt, xếp bù qua trò chuyện'); const r = await A.moveTask(id, { date, start: s, end: e }, { planned: !past }); note(`Đã dời: ${t.title} → ${dLabel(date)} ${hm(s)}`); return { ok: true, calendar: r.calNote || 'đã cập nhật' }; } },
  { name: 'log_money', description: 'Ghi khoản thu/chi.', inputSchema: { type: 'object', properties: { type: { type: 'string', enum: ['in', 'out'] }, amount: { type: 'number' }, src: { type: 'string', enum: Object.keys(SRC_IN) }, cat: { type: 'string', enum: Object.keys(CAT_OUT) }, hours: { type: 'number' }, date: { type: 'string' }, note: { type: 'string' } }, required: ['type', 'amount'] },
    execute: async ({ type, amount, src = 'other', cat = 'khac', hours = 0, date, note: nt = '' }) => { const o = { id: uid('m'), type, amount: +amount, date: date || vn().date, note: nt, createdAt: Date.now() }; if (type === 'in') Object.assign(o, { src, hours: +hours || 0 }); else o.cat = cat; await putMoney(o); note(`Đã ghi ${type === 'in' ? 'thu' : 'chi'} ${(+amount).toLocaleString('vi-VN')}đ`); return { ok: true }; } },
  { name: 'log_day', description: 'Ghi nhật ký ngày: tự chấm 1–10, ghi chú, giờ ngủ/dậy, năng lượng sáng/chiều/tối 1–10.', inputSchema: { type: 'object', properties: { date: { type: 'string' }, self: { type: 'number' }, note: { type: 'string' }, bed: hhmm, wake: hhmm, energy_m: { type: 'number' }, energy_a: { type: 'number' }, energy_e: { type: 'number' } } },
    execute: async ({ date, self, note: nt, bed, wake, energy_m, energy_a, energy_e }) => { const d = date || vn().date, old = S.days.get(d) || {}; const p = {}; if (self) p.self = +self; if (nt) p.note = nt; if (bed || wake) p.sleep = { ...(old.sleep || {}), ...(bed ? { bed } : {}), ...(wake ? { wake } : {}) }; if (energy_m || energy_a || energy_e) p.energy = { ...(old.energy || {}), ...(energy_m ? { m: +energy_m } : {}), ...(energy_a ? { a: +energy_a } : {}), ...(energy_e ? { e: +energy_e } : {}) }; await putDay(d, p); note('Đã ghi nhật ký ' + dLabel(d)); return { ok: true }; } },
  { name: 'remember', description: 'Ghi nhớ lâu dài một sự thật về người dùng (thói quen, ý nghĩa viết tắt, mục tiêu, sở thích).', inputSchema: { type: 'object', properties: { fact: { type: 'string' } }, required: ['fact'] },
    execute: async ({ fact }) => { const ok = await remember(fact, 'trò chuyện'); if (ok) note('Đã ghi nhớ: ' + fact); return { ok }; } }
];

function note(text) { const i = C.busy ? C.msgs.length - 1 : C.msgs.length; C.msgs.splice(i, 0, { role: 'tool', content: text, at: Date.now() }); draw(); }
function draw() {
  const box = C.el && $('#ch-msgs', C.el); if (!box) return;
  box.innerHTML = C.msgs.map((m, i) => m.role === 'user' ? `<div class="msg u">${esc(m.content)}</div>` : m.role === 'tool' ? `<div class="msg t">${esc(m.content)}</div>` : `<div class="msg a" data-i="${i}">${md(m.content)}</div>`).join('')
    || `<p class="mu">Hỏi bất cứ điều gì về lịch, mục tiêu, kênh, tiền. Trợ lý xem dữ liệu thật trước khi trả lời và có thể thêm/dời việc, ghi thu chi, ghi nhớ điều bạn dạy.</p>`;
  box.lastElementChild?.scrollIntoView({ block: 'end' });
}

export async function render(el) {
  const today = vn().date;
  if (C.el === el && C.date === today) return;
  C.el = el;
  el.innerHTML = `<div class="lede"><div class="sp"><h1>Trò chuyện</h1><p class="mu">Dạy trợ lý bằng cách nói chuyện: "SD nghĩa là…", "tôi hay mất tập trung sau 22h"… — điều bền vững sẽ được ghi nhớ.</p></div></div>
    <div class="row" id="ch-q">${QUICK.map((q, i) => `<button class="b g s" data-q="${i}">${esc(q)}</button>`).join('')}</div>
    <div class="chat sec" id="ch-msgs" aria-live="polite"></div>
    <form class="cbox" id="ch-f"><label for="ch-in" class="sp" style="margin:0"><span hidden>Tin nhắn</span><textarea id="ch-in" placeholder="Nhắn cho trợ lý…">${esc(HOT.chat)}</textarea></label>
      <button class="b g" type="button" id="ch-mic" hidden>Nói</button><button class="b t" id="ch-send">Gửi</button></form>`;
  if (C.date !== today) { C.date = today; C.msgs = await loadChat(today); }
  draw();
  const inp = $('#ch-in', el);
  inp.oninput = () => { HOT.chat = inp.value; };
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(inp.value); } };
  $('#ch-f', el).onsubmit = e => { e.preventDefault(); C.busy ? C.ctl?.abort() : send(inp.value); };
  $$('[data-q]', el).forEach(b => b.onclick = () => send(QUICK[+b.dataset.q]));
  mic(el, inp);
}

async function mic(el, inp) {
  if (C.dict === undefined) { try { C.dict = globalThis.claude?.use ? await globalThis.claude.use('dictation') : null; } catch { C.dict = null; } }
  const d = C.dict, b = $('#ch-mic', el); if (!d || !b) return;
  b.hidden = false; let on = false, base = '';
  d.onState?.(({ state }) => { on = state === 'listening'; b.textContent = on ? 'Dừng' : 'Nói'; });
  d.onPartial?.(({ text }) => { inp.value = base + text; });
  d.onFinal?.(({ text }) => { base = (base + text + ' '); inp.value = base; HOT.chat = base; });
  b.onclick = () => { if (on) { d.stop().catch(() => {}); return; } base = inp.value ? inp.value + ' ' : ''; d.start().catch(e => { if (e?.code === 'not_granted') b.hidden = true; }); };
}

async function send(text) {
  text = String(text || '').trim();
  if (!text || C.busy) return;
  const inp = $('#ch-in', C.el), btn = $('#ch-send', C.el);
  inp.value = ''; HOT.chat = '';
  C.msgs.push({ role: 'user', content: text, at: Date.now() });
  const a = { role: 'assistant', content: '…', at: Date.now() };
  C.msgs.push(a); draw();
  C.busy = true; C.ctl = new AbortController(); btn.textContent = 'Dừng';
  const turns = C.msgs.filter(m => m !== a && m.role !== 'tool').slice(-16).map(m => ({ role: m.role, content: m.content }));
  try {
    const r = await chatRun(turns, TOOLS, { signal: C.ctl.signal, onText: ({ text: t }) => { a.content = t || '…'; const node = $(`[data-i="${C.msgs.indexOf(a)}"]`, C.el); if (node) node.innerHTML = md(a.content); } });
    a.content = r.text || '(không có câu trả lời)';
  } catch (e) {
    a.content = (e?.text ? e.text + '\n\n' : '') + (e?.code === 'cancelled' ? '(đã dừng)' : 'Lỗi: ' + aiErr(e));
  } finally {
    C.busy = false; btn.textContent = 'Gửi'; draw();
    saveChat(C.date, C.msgs).catch(() => toast('Không lưu được lịch sử trò chuyện.'));
  }
}
