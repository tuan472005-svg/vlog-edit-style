// Kết nối Google qua connector của claude.ai: Calendar (đọc/sửa), Drive (đọc sheet, tạo sheet mới), Sheets (đọc/ghi nếu đã kết nối).
import { TZ, evTime, isoLocal, toMin, addDays, monthDays, pad } from './util.js';

export const CAL = 'Google Calendar', DRIVE = 'Google Drive', SHEETS = 'Google Sheets';
export const G = { mcp: null, st: { [CAL]: 'đang kiểm tra', [DRIVE]: 'đang kiểm tra', [SHEETS]: 'đang kiểm tra' }, err: '' };

export async function initGoogle() {
  try { G.mcp = globalThis.claude?.use ? await globalThis.claude.use('mcp') : null; } catch { G.mcp = null; }
  if (!G.mcp) { for (const k in G.st) G.st[k] = 'off'; return; }
  try {
    const r = await G.mcp.listTools();
    const by = Object.fromEntries((r.servers || []).map(s => [s.server, s]));
    for (const k of [CAL, DRIVE, SHEETS]) {
      const s = by[k];
      G.st[k] = !s || !(s.tools || []).length ? 'missing' : s.authStatus === 'needs_reauth' ? 'reauth' : 'ok';
    }
  } catch (e) { G.err = errText(e); for (const k in G.st) G.st[k] = e?.code === 'held_export' ? 'off' : 'unknown'; }
}
export const ok = k => G.mcp && G.st[k] !== 'missing' && G.st[k] !== 'off';

export function errText(e) {
  const s = e?.server || 'Connector';
  switch (e?.code) {
    case 'needs_reauth': return `${s} hết hạn đăng nhập — vào claude.ai › Settings › Connectors để kết nối lại.`;
    case 'server_not_connected': return `${s} chưa được kết nối — kiểm tra claude.ai › Settings › Connectors.`;
    case 'selection_required': return `Bạn có nhiều connector tên ${s}: hãy chọn một khi claude.ai hỏi.`;
    case 'not_in_manifest': return `Bạn chưa cho phép app dùng ${s} (hoặc đã tắt).`;
    case 'approval_required': return 'Cần bạn bấm Cho phép khi claude.ai hỏi — bấm lại nút để thử.';
    case 'blocked_by_policy': return 'Công cụ này hiện không dùng được ở đây.';
    case 'server_unavailable': return 'Google tạm thời không phản hồi, thử lại sau ít phút.';
    case 'response_too_large': return 'Dữ liệu trả về quá lớn để app nhận.';
    case 'tool_error': return 'Google báo lỗi: ' + String(e.message || '').slice(0, 220);
    case 'held_export': return e.message || 'Connector không chạy được trên trang này.';
    case 'not_granted': case 'capability_disabled': return 'Trang này chưa được cấp quyền dùng connector.';
    default: return 'Lỗi kết nối (' + (e?.code || e?.message || '?') + ').';
  }
}
function call(server, tool, input, opt) {
  if (!G.mcp) return Promise.reject({ code: 'not_granted', server });
  return G.mcp.callTool(server, tool, input, opt);
}
// gom mọi khối văn bản JSON của kết quả
function payloads(r) {
  const out = [];
  if (r?.payload && typeof r.payload === 'object') out.push(r.payload);
  for (const c of r?.content || []) if (c.type === 'text') { try { const j = JSON.parse(c.text); if (j && typeof j === 'object' && !out.includes(j)) out.push(j); } catch {} }
  return out;
}

// ---------------- Google Calendar ----------------
export const CAL_COLOR = { fro: '7', mc: '11', tour: '6', content: '3', quay: '4', edit: '1', gym: '8', study: '5', school: '2', meet: '10', personal: '8', other: '8', en16: '9', mcp: '4', tourp: '6', ielts: '5', hsk: '10', prep: '3' };

function normEv(ev) {
  const s = evTime(ev.start), e = evTime(ev.end);
  if (!s) return null;
  let end = e?.min ?? null;
  if (!s.allDay && e && e.date !== s.date) end = Math.min(2880, (e.min || 0) + 1440 * Math.max(1, Math.round((Date.parse(e.date) - Date.parse(s.date)) / 864e5)));
  return { id: ev.id, title: ev.summary || '(không tên)', desc: ev.description || '', colorId: ev.colorId || '', date: s.date, start: s.min, end, allDay: s.allDay, status: ev.status, endDate: e?.date };
}
export async function calList(from, to) {
  const out = []; let pageToken;
  for (let i = 0; i < 6; i++) {
    const input = { startTime: from + 'T00:00:00', endTime: to + 'T23:59:00', timeZone: TZ, orderBy: 'startTime', pageSize: 250 };
    if (pageToken) input.pageToken = pageToken;
    const r = await call(CAL, 'list_events', input, { cache: false });
    const p = payloads(r).find(x => Array.isArray(x.events)) || {};
    for (const ev of p.events || []) { if (ev.status === 'cancelled') continue; const n = normEv(ev); if (n) out.push(n); }
    pageToken = p.nextPageToken; if (!pageToken) break;
  }
  return out;
}
export function calInput(t, profile = {}) {
  const rem = (profile.reminders || [10, 0]).map(m => ({ method: 'popup', minutes: +m }));
  const input = {
    summary: t.title, startTime: isoLocal(t.date, t.start), endTime: isoLocal(t.date, t.end ?? t.start + 30), timeZone: TZ,
    description: (t.note ? t.note + '\n\n' : '') + 'Tạo bởi Anh thư ký [TL01]', overrideReminders: rem
  };
  if (CAL_COLOR[t.cat]) input.colorId = CAL_COLOR[t.cat];
  return input;
}
export async function calCreate(t, profile) {
  const r = await call(CAL, 'create_event', calInput(t, profile));
  const p = payloads(r)[0] || {};
  return p.id || p.event?.id || p.eventId || null;
}
export async function calCreateRaw(input) {
  const r = await call(CAL, 'create_event', input);
  const p = payloads(r)[0] || {}; return p.id || p.event?.id || null;
}
export async function calMove(eventId, t) {
  return call(CAL, 'update_event', { eventId, summary: t.title, startTime: isoLocal(t.date, t.start), endTime: isoLocal(t.date, t.end ?? t.start + 30), timeZone: TZ });
}
export const calDelete = eventId => call(CAL, 'delete_event', { eventId });

// ---------------- Google Sheets (connector riêng, nếu đã kết nối) ----------------
const schemas = {};
async function sheetsArgs(tool, want) {
  if (!schemas[tool]) schemas[tool] = await G.mcp.describeTool(SHEETS, tool);
  const sc = schemas[tool].inputSchema || {}, props = sc.properties || {}, args = {};
  for (const k of Object.keys(props)) {
    const lk = k.toLowerCase(), pr = props[k] || {};
    if (/spreadsheet.?id|file.?id|^id$|document.?id/.test(lk)) args[k] = want.spreadsheetId;
    else if (/range/.test(lk) && want.range) args[k] = pr.type === 'array' ? [want.range] : want.range;
    else if (/^values$|data/.test(lk) && want.values) args[k] = want.values;
    else if (/value.?input.?option/.test(lk)) args[k] = 'USER_ENTERED';
  }
  const miss = (sc.required || []).filter(k => !(k in args));
  if (miss.length) throw { code: 'schema', message: 'Chưa khớp tham số ' + miss.join(', ') + ' của ' + tool };
  return args;
}
function find2D(x, depth = 0) {
  if (depth > 6 || !x) return null;
  if (Array.isArray(x) && x.length && x.every(r => Array.isArray(r))) return x;
  if (typeof x === 'object') for (const v of Object.values(x)) { const f = find2D(v, depth + 1); if (f) return f; }
  return null;
}
function findTitles(x, depth = 0, acc = []) {
  if (depth > 6 || !x || typeof x !== 'object') return acc;
  if (Array.isArray(x.sheets)) for (const s of x.sheets) { const t = s?.properties?.title || s?.title || (typeof s === 'string' ? s : ''); if (t) acc.push(t); }
  else for (const v of Object.values(x)) findTitles(v, depth + 1, acc);
  return acc;
}
export async function sheetsTitles(id) {
  const r = await call(SHEETS, 'get_spreadsheet', await sheetsArgs('get_spreadsheet', { spreadsheetId: id }));
  for (const p of payloads(r)) { const t = findTitles(p); if (t.length) return t; }
  return [];
}
export async function sheetsGet(id, range) {
  const r = await call(SHEETS, 'get_values', await sheetsArgs('get_values', { spreadsheetId: id, range }), { cache: false });
  for (const p of payloads(r)) { const g = find2D(p); if (g) return g; }
  return [];
}
export async function sheetsPut(id, range, values) {
  return call(SHEETS, 'update_values', await sheetsArgs('update_values', { spreadsheetId: id, range, values }));
}

// ---------------- Google Drive ----------------
export async function driveCreateSheet(title, csv) {
  const r = await call(DRIVE, 'create_file', { title, textContent: csv, contentMimeType: 'text/csv' });
  const p = payloads(r)[0] || {};
  return { id: p.id, url: p.viewUrl || p.webViewLink || (p.id ? `https://docs.google.com/spreadsheets/d/${p.id}/edit` : '') };
}
let xlsxLib = null;
function loadXLSX() {
  if (xlsxLib) return xlsxLib;
  xlsxLib = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = () => res(globalThis.XLSX); s.onerror = () => rej(new Error('Không tải được thư viện đọc Excel'));
    document.head.appendChild(s);
  });
  return xlsxLib;
}
async function driveWorkbook(id) {
  const r = await call(DRIVE, 'download_file_content', { fileId: id, exportMimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }, { cache: false });
  let b64 = null;
  for (const c of r.content || []) {
    if (c.type === 'resource' && c.resource?.blob) b64 = c.resource.blob;
    if (!b64 && c.type === 'text') { try { const j = JSON.parse(c.text); if (typeof j.content === 'string' && j.content.length > 200) b64 = j.content; } catch {} }
  }
  if (!b64 && typeof r.payload?.content === 'string' && r.payload.content.length > 200) b64 = r.payload.content;
  if (!b64) throw { code: 'no_content', message: 'Drive không trả nội dung file' };
  const X = await loadXLSX();
  return X.read(b64, { type: 'base64' });
}

// ---------------- Lịch ca làm (sheet quán) ----------------
export function pickTab(titles, month, override) {
  if (override && titles.includes(override)) return override;
  const m = +month.slice(5), y = month.slice(0, 4);
  const re = new RegExp('(^|[^0-9])T\\s*0?' + m + '(?![0-9])', 'i');
  const cands = titles.filter(t => /l[iị]ch/i.test(t) && !/đ[aă]ng\s*k[ií]/i.test(t) && re.test(t.replace(y, ' ')));
  cands.sort((a, b) => (/ch[ií]nh th[uứ]c|lv/i.test(b) ? 1 : 0) - (/ch[ií]nh th[uứ]c|lv/i.test(a) ? 1 : 0));
  return cands[0] || null;
}
function cellDate(v, month) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') { if (v > 20000) return new Date(Date.UTC(1899, 11, 30) + v * 864e5).toISOString().slice(0, 10); if (v >= 1 && v <= 31) return month + '-' + pad(v); return null; }
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m = s.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?/);
  if (m) {
    const y = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : month.slice(0, 4);
    if (`${y}-${pad(m[2])}` !== month && `${y}-${pad(m[1])}` === month) return `${y}-${pad(m[1])}-${pad(m[2])}`; // kiểu tháng/ngày
    return `${y}-${pad(m[2])}-${pad(m[1])}`;
  }
  if (/^\d{1,2}$/.test(s)) return month + '-' + pad(s);
  return null;
}
// rows: mảng 2 chiều; code: ký hiệu của người dùng (vd "T")
export function parseShiftGrid(rows, code, month, times = {}) {
  const hi = rows.findIndex(r => (r || []).some(c => /^\s*ng[aà]y\s*$/i.test(String(c ?? ''))));
  if (hi < 0) throw { code: 'format', message: 'Không thấy dòng "NGÀY" trong bảng' };
  const li = rows[hi].findIndex(c => /^\s*ng[aà]y\s*$/i.test(String(c ?? '')));
  const dates = rows[hi].map((c, i) => i > li ? cellDate(c, month) : null);
  if (!dates.some(Boolean)) { for (let i = li + 1, d = 1; d <= monthDays(month); i++, d++) dates[i] = month + '-' + pad(d); }
  const caRows = rows.slice(hi + 1, hi + 12).filter(r => /^\s*ca\b/i.test(String(r?.[li] ?? '')));
  const out = [];
  caRows.forEach((r, k) => {
    const label = String(r[li]);
    const ca = /s[aá]ng|ca\s*1/i.test(label) ? 'S' : /t[oố]i|th[oô]i|chi[eề]u|ca\s*[23]/i.test(label) ? 'T' : (k === 0 ? 'S' : 'T');
    const tm = label.match(/(\d{1,2})(?:[:h.](\d{2}))?\s*h?\s*[-–]\s*(\d{1,2})(?:[:h.](\d{2}))?/);
    let st = tm ? +tm[1] * 60 + +(tm[2] || 0) : null, en = tm ? +tm[3] * 60 + +(tm[4] || 0) : null;
    if (times[ca]) { st = toMin(times[ca][0]); en = toMin(times[ca][1]); }
    if (st == null) { st = ca === 'S' ? 570 : 1020; en = ca === 'S' ? 1020 : 1410; }
    for (let i = li + 1; i < r.length; i++) {
      const d = dates[i]; if (!d || !d.startsWith(month)) continue;
      const toks = String(r[i] ?? '').split(/[\/,+&]/).map(x => x.trim()).filter(Boolean);
      if (toks.includes(code)) out.push({ date: d, ca, start: st, end: en, who: String(r[i]).trim() });
    }
  });
  return out;
}
// Đọc lịch ca: ưu tiên Google Sheets connector, sau đó Drive (tải file Excel)
export async function readShifts(profile, month) {
  const id = profile.shiftSheetId, code = profile.shiftCode || 'T';
  if (!id) throw { code: 'config', message: 'Chưa nhập ID sheet lịch làm (mục Cài đặt).' };
  const errs = [];
  if (ok(SHEETS)) {
    try {
      const titles = await sheetsTitles(id);
      const tab = pickTab(titles, month, profile.shiftTab);
      if (!tab) throw { code: 'tab', message: 'Không tìm thấy tab lịch tháng ' + month + ' trong: ' + titles.join(' · ') };
      const rows = await sheetsGet(id, `'${tab}'!A1:AJ12`);
      return { via: 'Google Sheets', tab, shifts: parseShiftGrid(rows, code, month, profile.shiftTimes) };
    } catch (e) { errs.push('Sheets: ' + (e.message && e.code ? e.message : errText(e))); }
  }
  if (ok(DRIVE)) {
    try {
      const wb = await driveWorkbook(id);
      const tab = pickTab(wb.SheetNames, month, profile.shiftTab);
      if (!tab) throw { code: 'tab', message: 'Không có tab lịch tháng ' + month };
      const rows = globalThis.XLSX.utils.sheet_to_json(wb.Sheets[tab], { header: 1, raw: true, blankrows: true });
      return { via: 'Google Drive', tab, shifts: parseShiftGrid(rows.slice(0, 14), code, month, profile.shiftTimes) };
    } catch (e) { errs.push('Drive: ' + (e.code === 'tab' || e.code === 'no_content' || e.code === 'format' ? e.message : errText(e))); }
  }
  throw { code: 'all_failed', message: errs.join(' | ') || 'Chưa có connector Google Sheets/Drive.' };
}
export function parsePasted(text, code, month, times) {
  const rows = String(text || '').split(/\r?\n/).map(l => l.split('\t'));
  return parseShiftGrid(rows, code, month, times);
}
export { addDays };
