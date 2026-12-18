// Tiện ích chung: giờ Việt Nam, định dạng, escape, markdown an toàn.
export const TZ = 'Asia/Ho_Chi_Minh';
const F = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function vn(d = new Date()) {
  const p = {};
  for (const x of F.formatToParts(d)) p[x.type] = x.value;
  return { date: `${p.year}-${p.month}-${p.day}`, min: (+p.hour % 24) * 60 + +p.minute };
}
export const pad = n => String(n).padStart(2, '0');
const utc = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const addDays = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
export const dow = s => new Date(utc(s)).getUTCDay();
export const diffDays = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const weekStart = s => addDays(s, -((dow(s) + 6) % 7));
export const ym = s => s.slice(0, 7);
export const monthDays = m => { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y, mo, 0)).getUTCDate(); };
export const addMonths = (m, n) => { const [y, mo] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mo - 1 + n, 1)); return d.toISOString().slice(0, 7); };
export const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const DOWL = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
export const dLabel = (s, long) => (long ? DOWL : DOW)[dow(s)] + ' ' + +s.slice(8) + '/' + +s.slice(5, 7);
export const hm = m => (m == null || isNaN(m)) ? '' : pad(Math.floor(m / 60)) + ':' + pad(Math.round(m) % 60);
export function toMin(s) {
  if (s == null || s === '') return null;
  if (typeof s === 'number') return s;
  const m = String(s).trim().match(/^(\d{1,2})(?:\s*[:hH.]\s*(\d{1,2}))?/);
  return m ? +m[1] * 60 + +(m[2] || 0) : null;
}
export const durH = m => (Math.round(m / 6) / 10).toLocaleString('vi-VN') + 'h';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const vnd = n => Math.round(n || 0).toLocaleString('vi-VN') + 'đ';
export function kvnd(n) {
  n = Math.round(n || 0); const a = Math.abs(n), s = n < 0 ? '−' : '';
  if (a >= 1e6) return s + (Math.round(a / 1e5) / 10).toLocaleString('vi-VN') + 'tr';
  if (a >= 1e3) return s + Math.round(a / 1e3) + 'k';
  return s + a + 'đ';
}
export const kNum = n => { n = +n || 0; return n >= 1e6 ? (Math.round(n / 1e5) / 10).toLocaleString('vi-VN') + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : n.toLocaleString('vi-VN'); };
export const uid = (p = 't') => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const sum = a => a.reduce((s, x) => s + (+x || 0), 0);
export const avg = a => a.length ? sum(a) / a.length : null;
export function median(a) { const b = a.filter(x => x != null && !isNaN(x)).map(Number).sort((x, y) => x - y); if (!b.length) return null; const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; }
export const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
export const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[0-9]+/g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();

// Thời gian sự kiện Google Calendar -> {date, min, allDay} theo giờ Việt Nam
export function evTime(x) {
  if (x?.dateTime) {
    const s = x.dateTime;
    if (/[zZ]$|[+-]\d\d:?\d\d$/.test(s)) return { ...vn(new Date(s)), allDay: false };
    const m = s.match(/^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d)/);
    return m ? { date: m[1], min: +m[2] * 60 + +m[3], allDay: false } : null;
  }
  if (x?.date) return { date: x.date, min: null, allDay: true };
  return null;
}
export function isoLocal(date, min) {
  let d = date, m = Math.round(min);
  while (m >= 1440) { d = addDays(d, 1); m -= 1440; }
  return `${d}T${pad(Math.floor(m / 60))}:${pad(m % 60)}:00`;
}

// Markdown tối giản, an toàn: escape trước, rồi mới thêm thẻ.
export function md(text) {
  const lines = esc(text || '').split(/\r?\n/);
  let out = '', inList = false;
  const inline = s => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\s)\*(?!\s)(.+?)\*(?=\s|$)/g, '$1<i>$2</i>');
  for (const raw of lines) {
    const l = raw.trimEnd();
    const li = l.match(/^\s*(?:[-•*]|\d+[.)])\s+(.*)$/);
    if (li) { if (!inList) { out += '<ul>'; inList = true; } out += '<li>' + inline(li[1]) + '</li>'; continue; }
    if (inList) { out += '</ul>'; inList = false; }
    const h = l.match(/^#{1,4}\s+(.*)$/);
    if (h) out += '<h4>' + inline(h[1]) + '</h4>';
    else if (l.trim()) out += '<p>' + inline(l) + '</p>';
  }
  if (inList) out += '</ul>';
  return out;
}
export function toCSV(rows) {
  return rows.map(r => r.map(v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');
}
export const safeUrl = u => /^https:\/\//i.test(String(u || '')) ? String(u) : '';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
