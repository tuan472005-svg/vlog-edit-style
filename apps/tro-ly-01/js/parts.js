// Mảnh giao diện dùng chung: dòng thời gian việc + gắn nút hành động.
import { vn, hm, esc, dLabel } from './util.js';
import { S } from './store.js';
import { $$, chip, STATUS, toast } from './ui.js';
import { dur } from './engine.js';
import * as A from './actions.js';
import { doneDialog, makeupDialog, excuseDialog } from './dialogs.js';

const ORIGIN = { sheet: 'từ sheet ca', calendar: 'từ Calendar', app: 'tạo trong app', plan: 'kế hoạch AI' };

function actions(t, n) {
  const b = (act, label, cls = 'g') => `<button class="b ${cls} s" data-act="${act}" data-id="${esc(t.id)}">${label}</button>`;
  if (t.allDay || ['merged', 'past', 'cancelled', 'moved'].includes(t.status)) return '';
  if (t.status === 'done') return '';
  if (t.status === 'missed') return t.movedTo ? '' : b('makeup', 'Xếp lịch bù', 'c') + b('excuse', 'Hủy có lý do');
  if (t.date > n.date) return b('move', 'Dời');
  if (t.status === 'doing') return b('done', 'Xong', 't') + b('fail', 'Bỏ dở → xếp bù');
  return b('start', 'Bắt đầu', 't') + b('done', 'Xong') + b('fail', 'Không làm được → bù');
}
function metaOf(t) {
  const bits = [chip(t.cat), `<span class="st ${esc(t.status)}">${esc(STATUS[t.status] || t.status)}</span>`];
  if (t.prio === 1) bits.push('<span>ưu tiên 1</span>');
  if (t.makeup) bits.push('<span>lịch bù</span>');
  if (t.variant && t.variant !== 'A') bits.push(`<span>bản ${esc(t.variant)}</span>`);
  if (t.origin) bits.push(`<span>${esc(ORIGIN[t.origin] || t.origin)}</span>`);
  if (t.status === 'done') bits.push(`<span>${t.actualMin ? t.actualMin + ' phút' : ''}${t.quality ? ' · chất lượng ' + t.quality + '/5' : ''}</span>`);
  if (t.status === 'moved' && t.movedTo) { const m = S.tasks.get(t.movedTo); if (m) bits.push(`<span>→ ${esc(dLabel(m.date))} ${hm(m.start)}</span>`); }
  if (t.reason) bits.push(`<span>${esc(t.reason)}</span>`);
  if (t.calMismatch) bits.push(`<span class="dn">Calendar ghi ${esc(t.calMismatch)}</span>`);
  if (t.warn) bits.push(`<span class="dn">${esc(t.warn)}</span>`);
  return bits.join('');
}
export function timelineHTML(list, { now = vn(), showNow = true } = {}) {
  if (!list.length) return '<p class="mu">Chưa có việc nào.</p>';
  let html = '', placed = !showNow;
  for (const t of list) {
    if (!placed && !t.allDay && t.date === now.date && (t.start ?? 0) > now.min) { html += `<div class="now"><span>Bây giờ ${hm(now.min)}</span></div>`; placed = true; }
    html += `<div class="ti ${esc(t.status)}"><div class="tm">${t.allDay ? 'Cả ngày' : hm(t.start) + '<small>' + hm(t.end) + '</small>'}</div>
      <div><div class="tt">${esc(t.title)}</div><div class="meta">${metaOf(t)}</div></div>
      <div class="acts">${actions(t, now)}</div></div>`;
  }
  if (!placed && list.some(t => t.date === now.date)) html += `<div class="now"><span>Bây giờ ${hm(now.min)}</span></div>`;
  return `<div class="tl">${html}</div>`;
}
export function bindTimeline(root) {
  for (const btn of $$('[data-act]', root)) btn.onclick = () => {
    const t = S.tasks.get(btn.dataset.id); if (!t) return;
    switch (btn.dataset.act) {
      case 'start': { const r = A.startTask(t.id); toast(r.ok ? `Bắt đầu: ${t.title}. Tập trung ${dur(t)} phút.` : r.why, r.ok ? 3000 : 5000); break; }
      case 'done': doneDialog(t); break;
      case 'fail': makeupDialog(t, { markMiss: true }); break;
      case 'makeup': makeupDialog(t, { markMiss: false }); break;
      case 'move': makeupDialog(t, { markMiss: false, planned: true }); break;
      case 'excuse': excuseDialog(t); break;
    }
  };
}
