// Thành phần giao diện dùng chung: hộp thoại, thông báo, chip, thanh, ô AI.
import { esc, hm, md } from './util.js';
import { CATS } from './engine.js';

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

let tt;
export function toast(msg, ms = 3200) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); }

// Hộp thoại: trả về {el, close}
let closer = null;
export function modal(title, html, { onMount, onClose } = {}) {
  const m = $('#modal'), sh = $('#sheet');
  sh.innerHTML = `<div class="row"><h2 class="sp" id="mh"></h2><button class="b g s" data-x aria-label="Đóng">Đóng</button></div><div id="mb">${html}</div>`;
  $('#mh', sh).textContent = title;
  m.hidden = false;
  const close = () => { m.hidden = true; sh.innerHTML = ''; closer = null; onClose?.(); };
  closer = close;
  $('[data-x]', sh).onclick = close;
  onMount?.($('#mb', sh), close);
  setTimeout(() => sh.querySelector('input,select,textarea,button:not([data-x])')?.focus(), 30);
  return { el: $('#mb', sh), close };
}
export function closeModal() { closer?.(); }
addEventListener('keydown', e => { if (e.key === 'Escape' && closer) closer(); });
document.addEventListener('click', e => { if (e.target.id === 'modal') closer?.(); });

export function ask(text, yes = 'Đồng ý', no = 'Thôi') {
  return new Promise(res => {
    modal('Xác nhận', `<p id="qt"></p><div class="row end"><button class="b g" data-n></button><button class="b" data-y></button></div>`, {
      onMount: (el, close) => { $('#qt', el).textContent = text; $('[data-y]', el).textContent = yes; $('[data-n]', el).textContent = no; $('[data-y]', el).onclick = () => { res(true); close(); }; $('[data-n]', el).onclick = () => { res(false); close(); }; },
      onClose: () => res(false)
    });
  });
}

export const chip = cat => { const c = CATS[cat] || CATS.other; return `<span class="chip" style="background:${c[1]}">${esc(c[0])}</span>`; };
export const STATUS = { todo: 'Chưa làm', doing: 'Đang làm', done: 'Xong', missed: 'Trượt', moved: 'Đã dời', cancelled: 'Hủy (ngoại cảnh)', merged: 'Trùng ca', past: 'Trước khi dùng app' };
export function bar(v, max = 100, cls = '', mark) {
  const w = max ? Math.max(0, Math.min(100, 100 * v / max)) : 0;
  return `<div class="tr"><i class="${cls}" style="width:${w}%"></i>${mark != null ? `<span class="mk" style="left:${Math.min(100, Math.max(0, mark))}%"></span>` : ''}</div>`;
}
export const timeRange = t => t.allDay ? 'Cả ngày' : `${hm(t.start)}<small>${hm(t.end)}</small>`;

// Ô trả lời AI có luồng chữ, nút dừng, thông báo lỗi theo mã
export const AI_ERR = {
  not_granted: 'Bạn chưa cho phép app dùng Claude. Bấm lại và chọn Cho phép.', sampling_disabled: 'Claude không khả dụng cho tài khoản này.',
  rate_limited: 'Đang chạm giới hạn sử dụng — thử lại sau ít phút.', session_expired: 'Phiên đăng nhập hết hạn — tải lại trang.',
  refused: 'Claude từ chối yêu cầu này — đổi cách hỏi.', empty_completion: 'Không có câu trả lời — thử hỏi ngắn hơn.',
  invalid_json: 'Câu trả lời sai định dạng — bấm thử lại.', prompt_too_large: 'Dữ liệu quá dài — thu hẹp khoảng thời gian.',
  upstream_error: 'Kết nối tới Claude bị gián đoạn — bấm thử lại.', tools_unavailable: 'Chế độ thao tác trực tiếp không có ở đây.',
  images_unavailable: 'Không gửi được ảnh ở đây.', image_rejected: 'Ảnh không hợp lệ (định dạng/kích thước).'
};
export const aiErr = e => AI_ERR[e?.code] || ('Lỗi AI (' + (e?.code || e?.message || '?') + ').');
export function aiStream(box, run) {
  box.className = 'ai loading'; box.textContent = 'Đang suy nghĩ…';
  const ctl = new AbortController();
  const stop = document.createElement('button'); stop.className = 'b g s'; stop.textContent = 'Dừng'; stop.onclick = () => ctl.abort();
  box.after(stop);
  return run({ signal: ctl.signal, onText: ({ text }) => { box.className = 'ai'; box.innerHTML = md(text); } })
    .then(r => { box.className = 'ai'; box.innerHTML = md(r.text) + (r.truncated ? '<p class="mu">(bị cắt bớt — hỏi hẹp hơn)</p>' : ''); return r; })
    .catch(e => { if (e?.code !== 'cancelled') { box.className = 'ai'; box.innerHTML = (e.text ? md(e.text) : '') + `<p class="dn">${esc(aiErr(e))}</p>`; } else box.className = 'ai'; throw e; })
    .finally(() => stop.remove());
}
export function opts(map, sel) { return Object.entries(map).map(([k, v]) => `<option value="${esc(k)}"${k === sel ? ' selected' : ''}>${esc(Array.isArray(v) ? v[0] : v)}</option>`).join(''); }
export function formData(el) { const o = {}; for (const f of $$('input,select,textarea', el)) if (f.name) o[f.name] = f.type === 'checkbox' ? f.checked : f.value; return o; }

// Ô giữ nguyên qua các lần vẽ lại (ô AI đang chạy chữ không bị xóa)
const kept = new Map();
export function keep(id, cls = 'ai') {
  if (!kept.has(id)) { const w = document.createElement('div'); w.className = 'aiw'; const b = document.createElement('div'); b.className = cls; w.append(b); kept.set(id, w); }
  return kept.get(id);
}
export const keepBox = id => keep(id).firstChild;
export function mountKept(root) { for (const s of $$('[data-keep]', root)) s.replaceWith(keep(s.dataset.keep)); }
// Trạng thái nháp giữ qua lần cập nhật phiên bản (claude.hot)
export const HOT = { chat: '', planExtra: '' };
