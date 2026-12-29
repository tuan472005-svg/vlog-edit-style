// Bộ luật: phân loại, khóa kỷ luật, tìm lịch bù, bản B/C, thống kê, đồng hồ sinh học, mục tiêu.
import { vn, addDays, diffDays, toMin, hm, median, avg, sum, pct, norm, monthDays, ym, weekStart, dow, dLabel } from './util.js';

export const CATS = {
  fro: ['Ca quán', '#0d7680'], mc: ['MC', '#990f3d'], tour: ['Tour guide', '#a8521c'], content: ['Content', '#6b3fa0'],
  quay: ['Quay video', '#c2410c'], edit: ['Dựng video', '#3557a6'], gym: ['Gym', '#3d3633'], study: ['Học / ôn', '#7d6400'],
  school: ['Lịch học', '#56636d'], meet: ['Họp', '#7a4a5a'], personal: ['Cá nhân', '#86695f'], other: ['Khác', '#80766f'],
  en16: ['SD · 16 mục EN', '#0b4f8a'], mcp: ['SD · Luyện MC', '#b4235a'], tourp: ['SD · Luyện tour', '#b45309'], ielts: ['SD · IELTS', '#6d5a00'], hsk: ['SD · HSK', '#9f1239'],
  prep: ['Chuẩn bị job', '#5b21b6'], onq: ['Ôn kịch bản', '#9a3412'], dang: ['Đăng video', '#7c3aed']
};
export const FIXED = new Set(['fro', 'school', 'meet', 'mc', 'tour']);
// Ngày nghỉ (mặc định Chủ nhật): chỉ đi làm (ca quán, job). Tự học, quay, gym, bù… không xếp; em tự làm thì là cộng thêm.
export const isRest = (date, profile = {}) => (profile.restDays || []).includes(dow(date));   // cam kết bên ngoài (mc/tour = JOB thật, không phải buổi luyện)
export const SD_CATS = new Set(['en16', 'mcp', 'tourp', 'ielts', 'hsk']);  // SD = self-study hằng ngày
export const VIDEO_CATS = new Set(['quay', 'onq', 'dang']);                // chuỗi video: ôn → quay → đăng
export const GOAL_CATS = new Set(['content', 'quay', 'edit', 'mc', 'tour', 'study', 'onq', 'dang', ...SD_CATS]);
export const GRACE = 15;

// "MC", "Tour guide" trên lịch = BUỔI LUYỆN (SD). Chỉ là job khi ghi rõ: "job MC", "MC đám cưới/sự kiện…", "dẫn tour", "đi tour", "HDV"…
const RULES = [
  [/\bfro\b|ca (s[aá]ng|t[oố]i)|tropirista|\bqu[aá]n\b/i, 'fro'],
  [/16 ?m[uụ]c|nghe n[oó]i/i, 'en16'], [/ielts/i, 'ielts'], [/hsk|ti[eế]ng trung/i, 'hsk'],
  [/job ?mc|\bmc\b.*(đ[aá]m|c[uư][oớ]i|s[uự] ki[eệ]n|event|ti[eệ]c|h[oộ]i ngh[iị]|gala|khai tr[uư][oơ]ng|kh[aá]ch)|d[aẫ]n ch[uư][oơ]ng tr[iì]nh|\bhost\b/i, 'mc'],
  [/(luy[eệ]n|t[aậ]p|quay)\b.*\bmc\b|\bmc\b.*(luy[eệ]n|t[aậ]p)/i, 'mcp'],
  [/quay/i, 'quay'], [/d[uự]ng|\bedit\b|c[aắ]t gh[eé]p/i, 'edit'],
  [/k[iị]ch b[aả]n|script|vi[eế]t (b[aà]i|caption)|đăng b[aà]i|[yý] t[uư][oở]ng/i, 'content'],
  [/\bmc\b/i, 'mcp'],
  [/job ?tour|d[aẫ]n tour|đi tour|tour (kh[aá]ch|th[aậ]t)|\bhdv\b|h[uư][oớ]ng d[aẫ]n vi[eê]n/i, 'tour'], [/tour/i, 'tourp'],
  [/tiktok|content|facebook|reels?/i, 'content'], [/gym|ch[aạ]y b[oộ]|th[eể] d[uụ]c/i, 'gym'],
  [/^thi\b|\bthi (t[oố]t|cu[oố]i|h[oọ]c|gi[uữ]a|l[aạ]i)|sh ?cd|ti[eế]t h[oọ]c|l[eê]n l[oớ]p|^h[oọ]c:/i, 'school'],
  [/ielts|hsk|\b[oô]n\b|h[oọ]c|\bthi\b|b[aà]i t[aậ]p|ti[eế]ng (anh|trung)/i, 'study'], [/h[oọ]p|meeting|g[aặ]p/i, 'meet']
];
export function guessCat(title, profile = {}) {
  const key = norm(title), map = profile.catMap || {};
  if (map[key]) return map[key];
  for (const [k, v] of Object.entries(profile.keywords || {})) if (k && key.includes(norm(k))) return v;
  for (const [re, c] of RULES) if (re.test(title || '')) return c;
  return 'other';
}

// ---- trạng thái việc ----
export const LIVE = t => !t.allDay && !['merged', 'past', 'cancelled', 'moved'].includes(t.status);
export const dur = t => (t.end != null && t.start != null) ? Math.max(0, t.end - t.start) : 0;
export const tasksOn = (date, tasks) => tasks.filter(t => t.date === date && t.status !== 'merged').sort((a, b) => (a.allDay ? -1 : a.start ?? 0) - (b.allDay ? -1 : b.start ?? 0));

export function blockers(tasks, now, profile = {}) {
  const since = profile.lockSince || now.date;
  return tasks.filter(t => t.date >= since && !t.allDay && (
    (['todo', 'doing'].includes(t.status) && (t.date < now.date || (t.date === now.date && t.end != null && t.end + GRACE <= now.min))) ||
    (t.status === 'missed' && !t.movedTo && !t.excused)
  )).sort((a, b) => (a.date + (a.start ?? 0)).localeCompare(b.date + (b.start ?? 0)));
}
export function canStart(t, tasks, now, profile) {
  const bl = blockers(tasks, now, profile);
  if (bl.length && !bl.some(b => b.id === t.id)) return { ok: false, why: `Còn ${bl.length} việc quá hạn chưa xử lý — xong hoặc xếp lịch bù trước.` };
  const atShopOK = x => x.cat === 'fro' && (SHOP_CATS.has(t.cat) || t.atShop);
  const doing = tasks.find(x => x.status === 'doing' && x.id !== t.id && x.date === now.date && !atShopOK(x));
  if (doing) return { ok: false, why: `Đang làm "${doing.title}" — xong việc đó trước.` };
  if (t.date === now.date && t.start != null) {
    const earlier = tasks.find(x => x.id !== t.id && x.date === t.date && x.status === 'todo' && !x.allDay && x.start != null && x.start < t.start && x.start <= now.min && !atShopOK(x) && !isSDBlock(x) && x.status !== 'merged');
    if (earlier) return { ok: false, why: `"${earlier.title}" (${hm(earlier.start)}) đến giờ trước mà chưa xong.` };
  }
  if (t.date > now.date) return { ok: false, why: 'Việc của ngày khác — không làm trước khi xong việc hôm nay.' };
  return { ok: true };
}
export const isLocked = (tasks, now, profile) => blockers(tasks, now, profile).length > 0;

// ---- lịch rảnh, tìm lịch bù ----
// Giờ dậy theo lộ trình dời dần (wakeSteps: [[từ ngày, 'HH:MM'], ...]) — không nhảy 2 tiếng một lần
export function wakeOn(date, profile = {}) {
  let w = profile.wakeTarget || '08:30';
  if (date) for (const [from, t] of [...(profile.wakeSteps || [])].sort((a, b) => a[0].localeCompare(b[0]))) if (from <= date) w = t;
  return w;
}
export function windowOf(profile = {}, date) {
  const w = toMin(wakeOn(date, profile));
  let latest = toMin(profile.latestEnd || '23:00'); if (latest < 600) latest += 1440;
  let bed = toMin(profile.bedTarget || '00:30'); if (bed < 720) bed += 1440;
  return [w, Math.min(latest, bed, 1440)];
}
export function busyOn(date, tasks, exclude = new Set()) {
  return tasks.filter(t => t.date === date && LIVE(t) && t.start != null && !exclude.has(t.id) && ['todo', 'doing', 'done'].includes(t.status))
    .map(t => [t.start, t.end ?? t.start + 30, t]).sort((a, b) => a[0] - b[0]);
}
export function loadOn(date, tasks, exclude) { return sum(busyOn(date, tasks, exclude).map(([s, e]) => e - s)); }
const PREF = { edit: 'peak', content: 'peak', quay: 'peak', study: 'peak', en16: 'peak', mcp: 'peak', gym: 'gym', mc: 'any', tour: 'any', personal: 'any', other: 'any', meet: 'any' };
const isFixed = t => FIXED.has(t.cat) || !!t.fixed;
// đệm quanh việc: cam kết bên ngoài cần thời gian đi lại
const pad = (t, profile) => isFixed(t) && !(t.cat === 'school' && isOnline(t)) ? (profile.commuteMin ?? 30) : 10;
export function prefRange(cat, bio = {}) {
  const peak = bio.peak || [600, 720];
  if (PREF[cat] === 'peak') return peak;
  if (PREF[cat] === 'gym') return bio.gymWin || [960, 1140];
  return null;
}
export function findSlots({ dur: d, cat, after, tasks, profile = {}, bio = {}, days = 7, n = 3, exclude = new Set(), maxPerDay = 2 }) {
  const maxLoad = (profile.maxLoadH || 11) * 60, pref = prefRange(cat, bio);
  const cands = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(after.date, i);
    if (isRest(date, profile) && !FIXED.has(cat)) continue;
    const [w0, w1] = windowOf(profile, date);
    let from = w0;
    // sau ca/việc kết thúc từ 23:00 hôm trước: sáng nay không xếp việc trước giờ quy định
    if (tasks.some(t => t.date === addDays(date, -1) && LIVE(t) && !exclude.has(t.id) && (t.end ?? 0) >= 1380 && (FIXED.has(t.cat) || t.fixed))) from = Math.max(from, toMin(profile.afterLateStart || '09:30'));
    if (i === 0) from = Math.max(from, Math.ceil((after.min + 10) / 15) * 15);
    if (from + d > w1) continue;
    const over = loadOn(date, tasks, exclude) + d > maxLoad ? 90 : 0;   // ngày đã nặng: vẫn được xếp (em yêu cầu), chỉ ưu tiên ngày nhẹ hơn
    const busy = busyOn(date, tasks, exclude).map(([s, e, t]) => [s - pad(t, profile), e + pad(t, profile)]);
    let cur = from, per = 0;
    const gaps = [];
    for (const [s, e] of busy) { if (s - cur >= d) gaps.push([cur, s]); cur = Math.max(cur, e); }
    if (w1 - cur >= d) gaps.push([cur, w1]);
    for (const [gs, ge] of gaps) {
      const opts = [Math.ceil(gs / 15) * 15];
      if (pref && pref[0] > gs && pref[0] + d <= ge) opts.push(pref[0]);
      for (const s of opts) {
        if (s + d > ge || per >= maxPerDay + 1) continue;
        const inPref = pref ? (s >= pref[0] - 30 && s + d <= pref[1] + 60) : true;
        cands.push({ date, start: s, end: s + d, score: i * 60 + (inPref ? 0 : 45) + (s - from) / 30 + over, heavy: !!over });
        per++;
      }
    }
  }
  cands.sort((a, b) => a.score - b.score);
  const out = [], perDay = {};
  for (const c of cands) { if ((perDay[c.date] || 0) >= maxPerDay) continue; if (out.some(o => o.date === c.date && Math.abs(o.start - c.start) < d)) continue; out.push(c); perDay[c.date] = (perDay[c.date] || 0) + 1; if (out.length >= n) break; }
  return out;
}
export function validateSlot({ date, start, end, task, cat }, tasks, profile = {}, now = vn(), exclude = new Set()) {
  const ext = FIXED.has(cat || task?.cat);   // job / ca / học: giờ do bên ngoài quyết, chỉ kiểm tra trùng
  if (!date || start == null || end == null || end <= start) return 'Thiếu ngày/giờ hoặc giờ kết thúc không hợp lệ.';
  if (date < now.date || (date === now.date && start < now.min)) return 'Không thể xếp vào thời điểm đã qua.';
  const maxDelay = profile.maxDelayDays || 7;
  if (!ext && diffDays(now.date, date) > maxDelay) return `Lịch bù quá xa (> ${maxDelay} ngày) — không chấp nhận dời vô thời hạn.`;
  const [w0, w1] = windowOf(profile, date);
  if (!ext && (start < w0 || end > w1)) return `Ngoài khung sinh hoạt ${hm(w0)}–${hm(w1)} (giờ ngủ là giờ ngủ).`;
  const shopOK = t => task && t.cat === 'fro' && (SHOP_CATS.has(task.cat) || task.atShop);
  const busy = busyOn(date, tasks, exclude).filter(([, , t]) => !shopOK(t) && !isSDBlock(t));
  const hit = busy.find(([s, e]) => start < e && end > s);
  if (hit) return `Trùng "${hit[2].title}" (${hm(hit[0])}–${hm(hit[1])}).`;
  const c = profile.commuteMin ?? 30, near = busy.find(([s, e, t]) => isFixed(t) && start < e + c && end > s - c);
  if (near) return `Sát "${near[2].title}" (${hm(near[0])}–${hm(near[1])}) — không đủ ${c}′ di chuyển.`;
  return '';   // ngày quá ${maxLoadH} giờ KHÔNG còn bị chặn (em yêu cầu 29/12) — chỉ cảnh báo bằng loadWarn
}
// Cảnh báo (không chặn): ngày đó thành bao nhiêu giờ việc nếu thêm khối này
export function loadWarn({ date, start, end }, tasks, profile = {}, exclude = new Set()) {
  if (!date || start == null || end == null) return '';
  const h = (loadOn(date, tasks, exclude) + (end - start)) / 60, cap = profile.maxLoadH || 12;
  return h > cap ? `Ngày ${dLabel(date)} sẽ thành ~${Math.round(h * 10) / 10} giờ việc (quá ${cap} giờ). Vẫn xếp theo ý em — nhớ giữ giờ ngủ.` : '';
}
export function conflicts(date, tasks) {
  const b = busyOn(date, tasks).filter(([, , t]) => t.status !== 'done'), out = [];
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) if (b[j][0] < b[i][1] && !okOverlap(b[i][2], b[j][2]) && !isSDBlock(b[i][2]) && !isSDBlock(b[j][2])) out.push([b[i][2], b[j][2]]);
  return out;
}

// ---- Nhịp mỗi ngày: quay TikTok, gym, SD (16 mục EN, IELTS, HSK, luyện MC, luyện tour), chuẩn bị job, bù ----
// shop: false = không làm được ở quán (quay, gym); 'ok' = ưu tiên ở nhà, hết chỗ thì làm trong ca; 'prefer' = ưu tiên làm trong ca
export const SD_DEFAULT = [
  { key: 'quay', title: 'Quay TikTok · MC/Tour (1 video)', cat: 'quay', dur: 90, min: 60, core: true, shop: false },
  { key: 'dang', title: 'Đăng video + trả lời bình luận', cat: 'dang', dur: 20, min: 10, core: true, shop: 'ok', noDebt: true },
  { key: 'onq', title: 'Ôn kịch bản trước quay', cat: 'onq', dur: 20, min: 10, shop: 'prefer', noDebt: true },
  { key: 'gym', title: 'Gym (gồm đi lại)', cat: 'gym', dur: 105, min: 90, core: true, shop: false },
  { key: 'en16', title: 'SD · 16 mục nghe nói tiếng Anh', cat: 'en16', dur: 90, min: 60, cmin: 45, core: true, shop: 'ok' },
  { key: 'ielts', title: 'SD · IELTS', cat: 'ielts', dur: 20, min: 10, core: true, shop: 'prefer' },
  { key: 'hsk', title: 'SD · HSK', cat: 'hsk', dur: 20, min: 15, core: true, shop: 'prefer' },
  { key: 'mcp', title: 'SD · Luyện MC (kỹ năng)', cat: 'mcp', dur: 30, min: 20, shop: 'prefer' },
  { key: 'tourp', title: 'SD · Luyện tour (kỹ năng)', cat: 'tourp', dur: 30, min: 20, shop: 'prefer' }
];
export const SHOP_CATS = new Set(['en16', 'ielts', 'hsk', 'mcp', 'tourp', 'prep', 'study', 'onq', 'dang']);   // làm được trong lúc đứng quán
const ITEM_OPTS = ['on', 'dur', 'min', 'shop'];
export const sdItems = (profile = {}) => {
  const ov = profile.sdVer === 2 ? profile.sdItems || [] : [];
  return SD_DEFAULT.map((d, i) => { const o = ov.find(x => x.key === d.key) || {}; const x = { ...d, rank: i }; for (const k of ITEM_OPTS) if (o[k] !== undefined) x[k] = o[k]; return x; }).filter(x => x.on !== false);
};
// khối gộp cũ kiểu "Gym / SD 3", "Sd 2" trên Calendar — được thay bằng các khối chi tiết
export const isSDBlock = t => t.origin !== 'sd' && /\bsd\b/.test(norm(t.title)) && !SD_CATS.has(t.cat);
export const isOnline = t => !!t.online || /\bonl(ine)?\b/i.test(norm(t.title));
// được phép chồng giờ: việc làm được ở quán (SD, chuẩn bị job) hoặc học online trong lúc đang ca
export const okOverlap = (a, b) => { const o = a.cat === 'fro' ? b : b.cat === 'fro' ? a : null; return !!o && o.cat !== 'fro' && (SHOP_CATS.has(o.cat) || !!o.atShop || (o.cat === 'school' && isOnline(o))); };
export const isJob = t => (t.cat === 'mc' || t.cat === 'tour') && LIVE(t);
const ceil5 = m => Math.ceil(m / 5) * 5;
function gapsOf(busy, from, to) {
  const out = []; let cur = from;
  for (const [s, e] of [...busy].sort((a, b) => a[0] - b[0])) { if (s > cur) out.push([cur, Math.min(s, to)]); cur = Math.max(cur, e); if (cur >= to) break; }
  if (cur < to) out.push([cur, to]);
  return out.filter(([a, b]) => b > a);
}
function fitIn(busy, from, to, d, pref) {
  for (const [gs, ge] of gapsOf(busy, from, to)) {
    const s = ceil5(pref ? Math.max(gs, pref[0]) : gs), lim = pref ? Math.min(ge, pref[1]) : ge;
    if (s + d <= lim) return s;
  }
  return null;
}
const liveOn = (date, tasks) => tasks.filter(t => t.date === date && LIVE(t) && t.start != null && ['todo', 'doing', 'done'].includes(t.status));
// Kiểu ngày theo ca: S = ca sáng, T = ca tối, ST = 2 ca, '' = không ca
export function dayKind(date, tasks) {
  const sh = liveOn(date, tasks).filter(t => t.cat === 'fro');
  const s = sh.some(t => t.start < 720), t = sh.some(t => t.start >= 960 || (t.end ?? 0) > 1200);
  return (s ? 'S' : '') + (t ? 'T' : '');
}
const fixedLoadOn = (date, tasks) => sum(liveOn(date, tasks).filter(t => isFixed(t) && !(t.cat === 'school' && isOnline(t))).map(t => (t.end ?? t.start) - t.start));
// Gym được không: không ngày 2 ca, không ngày vừa học (trực tiếp) vừa có ca, không ngày việc cố định ≥ heavyH
export function gymOK(date, tasks, profile = {}) {
  const k = dayKind(date, tasks), live = liveOn(date, tasks);
  if (k === 'ST') return false;
  if (k && live.some(t => t.cat === 'school' && !isOnline(t))) return false;
  return fixedLoadOn(date, tasks) < (profile.heavyH ?? 9) * 60;
}
// Khung gym ưa thích: ngày ca tối → sáng 9–10h; ngày ca sáng → 20h; ngày không ca → sáng, rồi tối
export function gymPrefs(date, tasks) {
  const k = dayKind(date, tasks), am = [540, 705], pm = [1200, 1305];
  return k === 'T' ? [am] : k === 'S' ? [pm] : [am, pm];
}
// Chọn ngày gym trong tuần (T2–CN): đủ chỉ tiêu, tránh 2 ngày liền, ưu tiên ngày nhẹ. Bỏ buổi thì tuần tự chọn ngày khác để bù.
export function gymWeek(date, tasks, profile = {}, now = vn()) {
  const target = sdItems(profile).some(i => i.key === 'gym') ? (profile.gymPerWeek ?? 4) : 0;
  const ws = weekStart(date), days = [...Array(7)].map((_, i) => addDays(ws, i));
  const isGym = t => t.cat === 'gym' && !isSDBlock(t) && !t.allDay && ['todo', 'doing', 'done'].includes(t.status);
  const has = [...new Set(tasks.filter(t => days.includes(t.date) && isGym(t)).map(t => t.date))];
  const noRoom = new Set(tasks.filter(t => t.sdKey === 'gym' && t.sdDropped && t.status === 'cancelled').map(t => t.date));
  const elig = days.filter(d => d >= now.date && d >= (profile.sdStart || '') && !has.includes(d) && !noRoom.has(d) && !isRest(d, profile) && gymOK(d, tasks, profile));
  const need = Math.max(0, target - has.length), k = Math.min(need, elig.length);
  let best = null;
  const score = pick => { const all = [...has, ...pick].sort(); let s = 0; for (let i = 1; i < all.length; i++) if (diffDays(all[i - 1], all[i]) === 1) s += 10; return s + sum(pick.map(d => fixedLoadOn(d, tasks) / 60)) + sum(pick.map(d => diffDays(ws, d) * 0.01)); };
  const go = (i, pick) => {
    if (pick.length === k) { const sc = score(pick); if (!best || sc < best.sc) best = { pick: pick.slice(), sc }; return; }
    if (elig.length - i < k - pick.length) return;
    go(i + 1, [...pick, elig[i]]); go(i + 1, pick);
  };
  go(0, []);
  return { want: new Set(best?.pick || []), have: has.length, target, short: need - k, week: ws };
}
const baseKey = key => key.startsWith('bu-') ? key.split('-').pop() : key.startsWith('prep-') ? 'prep' : key;
const plainTitle = s => String(s || '').replace(/\s*\((rút gọn|còn) \d+′\)/g, '').replace(/\s*· tại quán$/, '');
export const prepItem = (job, profile = {}) => ({ key: 'prep-' + job.id, title: `Chuẩn bị ${job.cat === 'mc' ? 'job MC' : 'job tour'}: ${String(job.title).replace(/^job\s*(mc|tour)?\s*[·:-]?\s*/i, '')}`, cat: 'prep', dur: job.cat === 'mc' ? (profile.prepMC ?? 90) : (profile.prepTour ?? 60), min: 45, core: true, shop: 'ok', rank: -1, prepFor: job.id });

export const isVideo = t => !t.allDay && t.start != null && (t.cat === 'quay' || (t.cat === 'content' && /tiktok|quay/.test(norm(t.title))));
// Nợ bù: khối bị đẩy khỏi lịch (đổi ca, job) hoặc em báo "không làm" lúc check-in — app tự xếp bù trong `makeupDays` ngày
export const isDebt = o => !!o.owed && !o.waived && ((o.sdDropped && o.status === 'cancelled') || o.status === 'missed');
// Xếp nhịp cho 1 ngày quanh ca làm / lịch học / job. Không đụng khối đã xong, đang làm, bạn tự dời (ghim) hoặc khối của hôm nay.
export function sdPlan(date, tasks, profile = {}, { now = vn(), extra = [], noNext = false } = {}) {
  const commute = profile.commuteMin ?? 30, meal = profile.mealMin ?? 30;
  const padOf = t => isFixed(t) && !(t.cat === 'school' && isOnline(t)) ? commute : 10;
  let [from, to] = windowOf(profile, date);
  from += profile.morningMin ?? 30;                     // vệ sinh, ăn sáng
  const prev = addDays(date, -1);
  if (tasks.some(t => t.date === prev && LIVE(t) && (t.end ?? 0) >= 1380 && isFixed(t))) from = Math.max(from, toMin(profile.afterLateStart || '09:30'));
  const nowFrom = date === now.date ? ceil5(now.min + 10) : 0;
  from = Math.max(from, nowFrom);
  const day = tasks.filter(t => t.date === date && LIVE(t) && t.start != null);
  const base = sdItems(profile), gw = gymWeek(date, tasks, profile, now), mk = profile.makeupDays ?? 3;
  const ownOf = key => tasks.find(t => t.id === `sd-${date}-${key}`);
  const rest = isRest(date, profile);
  let items = rest ? [] : base.filter(it => !['onq', 'dang'].includes(it.key) && (it.key !== 'gym' || gw.want.has(date) || ownOf('gym')));
  // chủ đề video của ngày (em đặt ở mục Lịch quay)
  const topicOf = d => tasks.find(t => t.id === `sd-${d}-quay`)?.topic || profile.videoTopics?.[d] || '';
  // chuẩn bị job đã xếp vào ngày này (+ món được đề nghị thêm)
  for (const t of tasks) if (t.date === date && t.origin === 'sd' && t.prepFor && !items.some(i => i.key === t.sdKey)) { const j = tasks.find(x => x.id === t.prepFor); if (j && isJob(j)) items.push(prepItem(j, profile)); }
  for (const x of extra) if (!items.some(i => i.key === x.key) && (!rest || x.prepFor)) items.push(x);
  // nợ bù: khối bị đẩy khỏi ngày trước (đổi ca, job đột xuất) — bắt buộc bù trong `mk` ngày
  for (const o of tasks) {
    if (rest || !(isDebt(o) && o.date < date && diffDays(o.date, date) <= mk && o.date >= (profile.sdStart || ''))) continue;
    const key = `bu-${o.date.slice(5)}-${o.sdKey}`, mine = `sd-${date}-${key}`;
    if (tasks.some(t => t.makeupOf === o.id && t.id !== mine && !['cancelled', 'merged', 'moved', 'missed'].includes(t.status))) continue;   // đã bù ở ngày khác (buổi bù bị trượt thì xếp lại)
    const b = base.find(i => i.key === o.sdKey) || { cat: o.cat, dur: 30, min: 20, shop: SHOP_CATS.has(o.cat) ? 'ok' : false, rank: 9 };
    items.push({ ...b, key, title: `Bù · ${plainTitle(o.title)} (${+o.date.slice(8)}/${+o.date.slice(5, 7)})`, core: true, rank: (b.rank ?? 9) + 0.5, makeupOf: o.id });
  }
  // ĐĂNG: video đã quay (hoặc sẽ quay) từ ${postLag} ngày trước, chưa đăng, chưa có buổi đăng khác nhận → đăng theo thứ tự cũ trước
  const dangIt = base.find(i => i.key === 'dang'), onqIt = base.find(i => i.key === 'onq');
  const preMiss = [];   // khối cũ không còn cần (không có video để đăng, không cần ôn tối) → gỡ êm, không thành nợ
  if (dangIt && !rest && date >= (profile.sdStart || '')) {
    const lag = profile.postLag ?? 1, mine = ownOf('dang');
    const taken = new Set(tasks.filter(t => t.sdKey === 'dang' && t.videoOf && t.id !== mine?.id && (t.status === 'done' || (['todo', 'doing'].includes(t.status) && t.date < date))).map(t => t.videoOf));   // ngày sớm hơn được nhận video trước
    const shot = t => t.status === 'done' || (['todo', 'doing'].includes(t.status) && (t.date > now.date || (t.date === now.date && (t.end ?? 1440) > now.min)));   // quay xong, hoặc buổi quay còn chưa tới — buổi đã qua mà chưa chốt thì chưa tính
    const vids = tasks.filter(t => isVideo(t) && shot(t) && t.date < date && diffDays(t.date, date) >= lag && diffDays(t.date, date) <= lag + 4 && !t.postedAt && !t.discarded && !taken.has(t.id))
      .sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? 0) - (b.start ?? 0));
    const keep = mine?.videoOf && vids.find(v => v.id === mine.videoOf), v = keep || vids[0];
    if (v) { const tp = v.topic || topicOf(v.date); items.push({ ...dangIt, videoOf: v.id, title: `Đăng ${(profile.postPlatforms || ['tiktok']).includes('facebook') ? 'TikTok + FB Reels' : 'video'} ${tp ? '«' + tp + '»' : 'quay ' + dLabel(v.date)} + trả lời bình luận` }); }
    else if (mine && mine.status === 'todo' && !mine.pinned) preMiss.push({ ...dangIt, id: mine.id, quiet: true, why: 'chưa có video quay xong để đăng' });
  }
  // ÔN = đọc trước kịch bản, cách giờ quay 2–3 tiếng (em chốt 29/12). Quay sáng sớm (không kịp ôn sau khi dậy) → ôn TỐI HÔM TRƯỚC.
  if (onqIt && !rest && (items.some(i => baseKey(i.key) === 'quay') || day.some(t => isVideo(t) && ['todo', 'doing'].includes(t.status)))) {
    const tp = topicOf(date);
    items.push({ ...onqIt, title: tp ? `Ôn kịch bản: ${tp}` : 'Ôn kịch bản (2–3 tiếng trước quay)' });
  }
  const onqnOwn = ownOf('onqn');
  let wantN = false;
  if (onqIt && !noNext && !rest && date >= (profile.sdStart || '')) {
    const nd = addDays(date, 1), np = sdPlan(nd, tasks, profile, { now, noNext: true });
    const nq = [...np.blocks.filter(b => baseKey(b.key) === 'quay').map(b => b.start), ...tasks.filter(t => t.date === nd && isVideo(t) && ['todo', 'doing'].includes(t.status) && LIVE(t)).map(t => t.start)];
    if (nq.length && Math.min(...nq) - 120 < np.from) {
      const tp = topicOf(nd);
      items.push({ ...onqIt, key: 'onqn', rank: (onqIt.rank ?? 2) + 0.2, forDate: nd, title: tp ? `Ôn kịch bản cho video mai: ${tp}` : 'Ôn kịch bản cho video sáng mai' }); wantN = true;
    }
  }
  if (!wantN && !noNext && onqnOwn && onqnOwn.status === 'todo') preMiss.push({ ...(onqIt || {}), key: 'onqn', cat: 'onq', noDebt: true, id: onqnOwn.id, quiet: true, why: 'video mai không quay sớm — ôn trong ngày quay' });
  items.sort((a, b) => (a.rank ?? 9) - (b.rank ?? 9));
  const own = new Map(items.map(it => [it.key, ownOf(it.key)]).filter(([, t]) => t));
  // chỉ xếp lại khối của chính app, chưa bắt đầu, chưa bị bạn dời tay, và không phải hôm nay
  const movable = new Set([...own.values()].filter(t => date > now.date && (t.status === 'todo' || (t.status === 'cancelled' && t.sdDropped)) && !t.pinned && !t.startedAt).map(t => t.id));
  const containers = day.filter(t => isSDBlock(t) && t.status === 'todo');
  const others = day.filter(t => ['todo', 'doing', 'done'].includes(t.status) && !movable.has(t.id) && !isSDBlock(t));
  const shifts = others.filter(t => t.cat === 'fro').map(t => [t.start, t.end ?? t.start + 30]);
  const busyA = others.map(t => [t.start - padOf(t), (t.end ?? t.start + 30) + padOf(t)]);
  const busyS = others.filter(t => t.cat !== 'fro').map(t => [t.start - 5, (t.end ?? t.start + 30) + 5]);
  const fixedLoad = fixedLoadOn(date, tasks), heavy = fixedLoad >= (profile.heavyH ?? 9) * 60;
  const light = (profile.sdLightDays || []).includes(dow(date));
  // giờ ăn: trưa 11:30–13:30, tối 17:00–20:00 (đang ca thì ăn ở quán)
  const meals = [];
  for (const [a, b] of [[690, 810], [1020, 1200]]) {
    const s = fitIn(busyA, Math.max(from, a), Math.min(to, b), meal);
    if (s != null) { busyA.push([s, s + meal]); meals.push([s, s + meal]); }
  }
  // việc ngoài app đã phủ món này (vd. "Tiktok" tự đặt trên Calendar, thẻ ôn IELTS) → tính luôn, không xếp trùng
  const inShift = t => shifts.some(([a, b]) => t.start < b && (t.end ?? t.start) > a);
  const covers = (it, t) => t.cat === it.cat || (it.key === 'quay' && t.cat === 'content' && /tiktok|quay/.test(norm(t.title))) || (it.key === 'dang' && t.cat === 'content' && /\bdang\b|\bpost/.test(norm(t.title)));
  const coverMin = it => it.makeupOf || it.prepFor ? 0 : sum(day.filter(t => t.origin !== 'sd' && !t.makeupOf && !isSDBlock(t) && ['todo', 'doing', 'done'].includes(t.status) && covers(it, t) && (it.shop || !inShift(t))).map(dur));
  const todo = [], missing = [];
  for (const it of items) {
    const ex = own.get(it.key);
    if (ex && !movable.has(ex.id)) continue;                     // đã có (xong / đang làm / đã dời / hôm nay)
    if (light && !it.core) { missing.push({ ...it, id: ex?.id || null, why: 'ngày nhẹ trong tuần' }); continue; }
    const c = coverMin(it);
    if (c >= (it.cat === 'quay' || it.cat === 'gym' ? it.min : it.dur)) { missing.push({ ...it, id: ex?.id || null, covered: true, why: 'đã có trên lịch' }); continue; }
    if (c > 0) { const left = Math.max(10, it.dur - c); todo.push({ ...it, dur: left, min: Math.min(it.min, left), cmin: undefined, partial: c }); }
    else todo.push(it);
  }
  const lo = it => it.cmin ?? it.min;
  const order = profile.sdShrink || ['onq', 'onqn', 'tourp', 'mcp', 'hsk', 'dang', 'en16', 'gym', 'quay'];   // thứ tự rút gọn khi thiếu chỗ (cắt từ cuối danh sách ưu tiên)
  const variants = light ? [it => lo(it)] : [it => it.dur, ...order.map((_, k) => it => order.slice(0, k + 1).includes(baseKey(it.key)) ? it.min : it.dur), it => it.min, it => lo(it)];
  const quayEnd = toMin(profile.quayLatest || '23:00'), postT = toMin(profile.postTime || '20:00');
  const extQuay = others.filter(t => isVideo(t) && !inShift(t)).map(t => t.start);
  let best = null;
  for (const dOf of variants) {
    const bA = busyA.map(x => x.slice()), bS = busyS.map(x => x.slice()), blocks = [], miss = [];
    for (const it of todo) {
      const d = dOf(it);
      const free = () => {
        if (it.cat === 'gym') { for (const p of gymPrefs(date, tasks)) { const s = fitIn(bA, from, to, d, p); if (s != null) return s; } return fitIn(bA, Math.max(from, 540), Math.min(to, 1320 + d), d); }
        if (it.cat === 'quay') {
          const s0 = fitIn(bA, from, Math.min(to, quayEnd), d);
          if (!onqIt || !isRest(prev, profile) || s0 == null || s0 - 120 >= from) return s0;
          const s1 = fitIn(bA, from + 130, Math.min(to, quayEnd), d);   // ôn ngay lúc dậy, quay sau 2 tiếng
          return s1 != null && s1 - s0 <= 240 ? s1 : s0;
        }
        return fitIn(bA, from, to, d, it.pref) ?? (it.pref ? fitIn(bA, from, to, d) : null);
      };
      const shop = (lo = 0, hi = 1e4) => { for (const [a, b] of shifts) { const s = fitIn(bS, Math.max(a + 20, nowFrom, lo), Math.min(b - 20, hi), d); if (s != null) return s; } return null; };
      let s = null, atShop = false;
      if (it.key === 'onq') {   // ôn: bắt đầu 2–3 tiếng trước giờ quay (đang ca thì đọc ở quán); quay sớm quá thì đã ôn tối hôm trước
        const qs = [...blocks.filter(b => baseKey(b.key) === 'quay').map(b => b.start), ...extQuay];
        if (!qs.length) { miss.push({ ...it, id: own.get(it.key)?.id || null, quiet: true, why: 'hôm nay không xếp được buổi quay' }); continue; }
        const Q = Math.min(...qs);
        if (Q - 120 < from) { miss.push({ ...it, id: own.get(it.key)?.id || null, quiet: true, why: 'quay sớm — ôn tối hôm trước' }); continue; }
        const win = (lo, hi) => { let x = fitIn(bA, Math.max(from, lo), hi, d); if (x != null) return [x, false]; x = shop(lo, hi); return x != null ? [x, true] : [null, false]; };
        for (const [lo, hi] of [[Q - 180, Q - 120 + d], [Q - 240, Q - 60], [from, Q - 30]]) { [s, atShop] = win(lo, hi); if (s != null) break; }
      } else if (it.key === 'onqn') {   // ôn cho video sáng mai: buổi tối, đang ca thì đọc ở quán
        const lo = Math.max(from, 1140);
        [s, atShop] = [fitIn(bA, lo, to, d), false];
        if (s == null) { s = shop(lo, 1e4); atShop = s != null; }
        if (s == null) { s = fitIn(bA, from, to, d); atShop = false; }
        if (s == null) { s = shop(); atShop = s != null; }
      } else if (it.key === 'dang') {   // đăng: quanh giờ đăng (mặc định 20:00), đang ca thì đăng ở quán
        const lo = postT - 60, hi = postT + 90;   // ưu tiên đúng giờ đăng (20:00), rồi mới lùi sớm hơn
        s = fitIn(bA, Math.max(from, postT), Math.min(to, hi), d); atShop = false;
        if (s == null) { s = shop(postT, hi); atShop = s != null; }
        if (s == null) { s = fitIn(bA, Math.max(from, lo), Math.min(to, hi), d); atShop = false; }
        if (s == null) { s = shop(lo, hi); atShop = s != null; }
        if (s == null) { s = fitIn(bA, from, to, d); atShop = false; }
        if (s == null) { s = shop(); atShop = s != null; }
      } else {
        if (it.shop === 'prefer' && shifts.length) { s = shop(); atShop = s != null; }
        if (s == null) { s = free(); atShop = false; }
        if (s == null && it.shop) { s = shop(); atShop = s != null; }
      }
      if (s == null) { miss.push({ ...it, id: own.get(it.key)?.id || null, why: it.shop ? 'không còn chỗ, kể cả trong ca' : 'không còn khoảng trống ngoài giờ làm' }); continue; }
      bA.push([s - 10, s + d + 10]); bS.push([s - 5, s + d + 5]);
      const short = d < (it.partial ? it.dur : (items.find(i => i.key === it.key)?.dur ?? it.dur));
      const tp = it.key === 'quay' ? topicOf(date) : '';
      const title = (tp ? `Quay TikTok · ${tp}` : plainTitle(it.title)) + (it.partial ? ` (còn ${d}′)` : short ? ` (rút gọn ${d}′)` : '') + (atShop ? ' · tại quán' : '');
      blocks.push({ key: it.key, title, cat: it.cat, date, start: s, end: s + d, short, atShop, id: own.get(it.key)?.id || null, makeupOf: it.makeupOf || null, prepFor: it.prepFor || null, videoOf: it.videoOf || null, ...(it.forDate ? { forDate: it.forDate } : {}), ...(tp ? { topic: tp } : {}) });
    }
    const total = sum(blocks.map(x => x.end - x.start)), score = blocks.filter(x => todo.find(i => i.key === x.key)?.core).length * 1e4 + blocks.length * 1e3 + total;
    if (!best || score > best.score) best = { score, blocks, missing: miss, total };
  }
  const { blocks, total } = best || { blocks: [], total: 0 };
  blocks.sort((a, b) => a.start - b.start);
  return { date, from, to, heavy, light, kind: dayKind(date, tasks), meals, blocks, missing: [...preMiss, ...missing, ...(best?.missing || [])], containers, total, gym: gw };   // quiet = không báo lên màn hình (vd. ôn khi không có buổi quay)
}
// SD đã làm trong khoảng ngày (để đo mục tiêu). Khối bị đẩy đi mà đã bù = tính là xong; khối nợ chưa bù = tính là trượt.
export const ROUTINE_CATS = new Set([...SD_CATS, ...VIDEO_CATS]);
export function sdStats(tasks, fromDate, toDate) {
  const inR = t => t.date >= fromDate && t.date <= toDate;
  const paid = o => tasks.some(t => t.makeupOf === o.id && t.status === 'done');
  const list = tasks.filter(t => inR(t) && (SD_CATS.has(t.cat) || (t.origin === 'sd' && VIDEO_CATS.has(t.cat))) && !t.makeupOf
    && (t.owed ? true : !['merged', 'past', 'moved', 'cancelled'].includes(t.status)));
  const isDone = t => t.status === 'done' || (t.owed && paid(t));
  const by = {};
  for (const t of list) { const b = (by[t.cat] ||= { planned: 0, done: 0, min: 0 }); b.planned++; if (isDone(t)) { b.done++; b.min += t.status === 'done' ? (t.actualMin || dur(t)) : dur(tasks.find(x => x.makeupOf === t.id && x.status === 'done')); } }
  const planned = list.length, done = list.filter(isDone).length;
  return { planned, done, rate: planned ? Math.round(100 * done / planned) : 0, by };
}
// Nợ bù còn treo: khối bị đẩy đi (đổi ca, job đột xuất) mà chưa có lịch bù, lịch bù đã trượt, hoặc quá hạn bù
export function owedList(tasks, now = vn(), profile = {}) {
  const mk = profile.makeupDays ?? 3, out = [];
  for (const o of tasks) {
    if (!isDebt(o)) continue;
    const mus = tasks.filter(t => t.makeupOf === o.id && !['cancelled', 'merged'].includes(t.status));
    if (mus.some(t => t.status === 'done')) continue;
    const mu = mus.find(t => t.status === 'todo' || t.status === 'doing') || null, due = addDays(o.date, mk);
    const overdue = due < now.date, lapsed = !!mu && mu.date < now.date;
    if (!mu || overdue || lapsed) out.push({ task: o, makeup: mu, due, overdue });
  }
  return out.sort((a, b) => a.task.date.localeCompare(b.task.date));
}

// ---- Sổ câu hỏi: chỗ thiếu / mâu thuẫn mà Anh thư ký phải hỏi (không đoán) ----
const dmy = d => `${+d.slice(8)}/${+d.slice(5, 7)}`;
export function openQuestions(tasks, profile = {}, now = vn()) {
  const qs = [], done = profile.qDone || {}, d0 = now.date, d7 = addDays(d0, 7);
  const add = (id, pri, text, extra = {}) => { if (!done[id]) qs.push({ id, pri, text, ...extra }); };
  for (let d = d0; d <= d7; d = addDays(d, 1)) for (const [a, b] of conflicts(d, tasks)) {
    if (d === d0 && Math.max(a.end ?? 0, b.end ?? 0) <= now.min) continue;
    add(`cf-${a.id}-${b.id}`, 1, `${dLabel(d)}: "${a.title}" ${hm(a.start)}–${hm(a.end)} đè "${b.title}" ${hm(b.start)}–${hm(b.end)}. Giữ cái nào, dời cái kia sang đâu?`, { date: d });
  }
  for (const o of owedList(tasks, now, profile)) {
    const t = plainTitle(o.task.title);
    add(`owe-${o.task.id}${o.makeup ? '-' + o.makeup.id : ''}`, 1, o.overdue ? `Nợ bù "${t}" (${dmy(o.task.date)}) quá hạn ${dmy(o.due)} mà chưa bù. Bù vào hôm nào, hay xóa nợ (ghi rõ lý do)?`
      : o.makeup ? `Buổi bù "${t}" ngày ${dmy(o.makeup.date)} chưa làm. Xếp lại lúc nào?` : `"${t}" ngày ${dmy(o.task.date)} bị đẩy khỏi lịch, chưa tìm được chỗ bù trước ${dmy(o.due)}. Em bù lúc nào?`, { date: o.task.date });
  }
  for (const j of tasks.filter(t => (t.cat === 'mc' || t.cat === 'tour') && LIVE(t) && t.date >= addDays(d0, -7) && t.date <= addDays(d0, 30))) {
    if (j.allDay || j.start == null) add(`time-${j.id}`, 1, `Job "${j.title}" ngày ${dmy(j.date)}: mấy giờ bắt đầu, mấy giờ xong, ở đâu?`, { date: j.date });
    if (j.fee == null && j.status !== 'done') add(`fee-${j.id}`, 2, `Job "${j.title}" ngày ${dmy(j.date)}: phí bao nhiêu?`, { date: j.date });
  }
  for (const j of tasks.filter(t => isJob(t) && t.status === 'todo' && t.date > d0 && t.date <= addDays(d0, 3) && !t.noPrep))
    if (!tasks.some(p => p.prepFor === j.id && ['todo', 'doing', 'done'].includes(p.status))) add(`prep-${j.id}`, 2, `Job "${j.title}" ${dmy(j.date)} chưa có chỗ chuẩn bị (${j.cat === 'mc' ? profile.prepMC ?? 90 : profile.prepTour ?? 60}′). Lấy giờ nào?`, { date: j.date });
  for (const t of tasks.filter(t => t.cat === 'other' && t.origin === 'calendar' && LIVE(t) && t.date >= d0 && t.date <= d7))
    add(`cat-${t.id}`, 3, `"${t.title}" ngày ${dmy(t.date)} là việc gì?`, { date: t.date, kind: 'cat', taskId: t.id });
  const gw = gymWeek(d0, tasks, profile, now), plan = gw.have + gw.want.size;
  if (gw.target && plan < Math.min(3, gw.target) && gw.week >= (profile.sdStart || '')) add(`gym-${gw.week}-${plan}`, 2, `Tuần này chỉ xếp được ${plan}/${gw.target} buổi gym (dưới 3 là báo đỏ). Em chen buổi nào, hôm nào?`);
  // ca Fro tháng sau: hỏi từ ngày 20 (gấp từ ngày 25)
  if (+d0.slice(8) >= 20) { const nm = ym(addDays(d0, 15)); if (!tasks.some(t => t.origin === 'sheet' && t.date.startsWith(nm) && t.status !== 'cancelled')) add(`sheet-${nm}`, +d0.slice(8) >= 25 ? 1 : 2, `Chưa có ca Fro tháng ${+nm.slice(5)}. Quán chốt lịch chưa? Có rồi thì cập nhật ở mục Ca Fro (đọc sheet hoặc nhập tay) để anh xếp tuần đầu tháng.`, { link: '#ca-fro' }); }
  // chủ đề video ngày mai
  const tm = addDays(d0, 1), q1 = tasks.find(t => t.id === `sd-${tm}-quay` && t.status === 'todo');
  if (q1 && !q1.topic && !profile.videoTopics?.[tm]) add(`topic-${tm}`, 3, `Video ngày mai (${dmy(tm)}) quay chủ đề gì? Đặt trước thì buổi ôn mới có nội dung.`, { link: '#lich-quay' });
  // số liệu tự nhập đã cũ → hỏi cập nhật
  const ws = weekStart(d0);
  for (const k of ['tiktok', 'facebook']) {
    const at = profile.channels?.[k]?.followersAt;
    if (profile.channels?.[k]?.url && (!at || diffDays(at, d0) >= 7)) add(`fol-${k}-${ws}`, 3, `Follower ${k === 'tiktok' ? 'TikTok' : 'Facebook'} hiện bao nhiêu?${at ? ` (cập nhật lần cuối ${dmy(at)})` : ' Anh chưa có số nào.'}`, { link: '#muc-tieu' });
  }
  return qs.sort((a, b) => a.pri - b.pri || (a.date || '').localeCompare(b.date || ''));
}

// ---- bản B (dự phòng) và C (rút gọn) tự động ----
export const LOST = { sang: ['Mất buổi sáng (ngủ muộn, dậy trễ)', 0, 720], chieu: ['Mất buổi chiều', 720, 1080], toi: ['Mất buổi tối', 1080, 1440], ca: ['Có việc đột xuất (tự chọn giờ)', null, null] };
export function autoB(date, tasks, profile, bio, lost) {
  const [a, b] = lost, moves = [], keep = [];
  const ex = new Set();
  let sim = tasks.slice();
  const list = tasks.filter(t => t.date === date && LIVE(t) && t.status === 'todo' && t.start != null);
  for (const t of list) {
    if (!(t.start < b && (t.end ?? t.start) > a)) { keep.push(t); continue; }
    if (FIXED.has(t.cat) || t.fixed) { keep.push({ ...t, warn: 'Cam kết cố định nằm trong khung bị mất — phải tự xử lý (đổi ca/báo trước).' }); continue; }
    ex.add(t.id);
    const now = vn();
    const after = date === now.date ? { date, min: Math.max(b, now.min) } : { date, min: b };
    const s = findSlots({ dur: dur(t) || 60, cat: t.cat, after, tasks: sim, profile, bio, exclude: ex, n: 1 })[0];
    moves.push({ task: t, to: s || null });
    if (s) sim = sim.concat([{ ...t, id: t.id + '~sim', date: s.date, start: s.start, end: s.end }]);
  }
  return { moves, keep };
}
export function autoC(date, tasks, profile, bio, goals = []) {
  const main = goals.find(g => g.main);
  const list = tasks.filter(t => t.date === date && LIVE(t) && t.status === 'todo' && t.start != null);
  const keep = [], shrink = [], defer = [];
  for (const t of list) {
    if (FIXED.has(t.cat) || t.fixed) keep.push(t);
    else if (t.prio === 1 || (main && t.goalId === main.id)) { const d = dur(t); d > 45 ? shrink.push({ task: t, end: t.start + Math.max(30, Math.round(d / 2 / 15) * 15) }) : keep.push(t); }
    else defer.push(t);
  }
  // việc ưu tiên nhất (nếu không có prio 1) giữ 1 việc mục tiêu
  if (!shrink.length && defer.length) { const g = defer.find(t => GOAL_CATS.has(t.cat)); if (g) { defer.splice(defer.indexOf(g), 1); shrink.push({ task: g, end: g.start + Math.min(dur(g), 45) }); } }
  let sim = tasks.slice(); const ex = new Set(defer.map(t => t.id)); const moves = [];
  for (const t of defer) {
    const s = findSlots({ dur: dur(t) || 60, cat: t.cat, after: { date: addDays(date, 1), min: 0 }, tasks: sim, profile, bio, exclude: ex, n: 1 })[0];
    moves.push({ task: t, to: s || null });
    if (s) sim = sim.concat([{ ...t, id: t.id + '~sim', date: s.date, start: s.start, end: s.end }]);
  }
  return { keep, shrink, moves };
}

// ---- thống kê ngày ----
export function dayStats(date, tasks, now = vn()) {
  const list = tasks.filter(t => t.date === date && !t.allDay && !['merged', 'past'].includes(t.status));
  const c = s => list.filter(t => t.status === s);
  const done = c('done'), missed = c('missed'), moved = c('moved'), cancelled = c('cancelled'), pending = list.filter(t => ['todo', 'doing'].includes(t.status));
  const base = done.length + missed.length + pending.length;
  const dueBase = done.length + missed.length + pending.filter(t => date < now.date || (date === now.date && (t.end ?? 0) <= now.min)).length;
  const ontime = done.filter(t => t.startedAt ? (t.startedMin ?? 0) <= (t.start ?? 0) + 10 : true).length;
  const focus = sum(done.filter(t => GOAL_CATS.has(t.cat)).map(t => t.actualMin || dur(t)));
  const completion = pct(done.length, base), dueCompletion = dueBase ? pct(done.length, dueBase) : null;
  const ontimeRate = pct(ontime, done.length || 1);
  const discipline = base ? Math.round(0.7 * (dueCompletion ?? completion) + 0.3 * (done.length ? ontimeRate : 0)) - 5 * moved.filter(t => !t.planned).length : null;
  return { date, planned: list.length, base, done: done.length, missed: missed.length, moved: moved.length, cancelled: cancelled.length, pending: pending.length, completion, dueCompletion, ontimeRate, focus, discipline: discipline == null ? null : Math.max(0, discipline), list };
}
export function sleepOf(day) {
  const b = toMin(day?.sleep?.bed), w = toMin(day?.sleep?.wake);
  if (b == null || w == null) return null;
  const bn = b < 720 ? b + 1440 : b, wn = w + 1440;
  const d = wn - bn; if (d <= 0 || d > 16 * 60) return null;
  return { bed: bn, wake: wn, dur: d, mid: (bn + wn) / 2 - 1440 };
}
export function compareDays(a, b, tasks, days) {
  const sa = dayStats(a, tasks), sb = dayStats(b, tasks), da = days.get(a) || {}, db = days.get(b) || {};
  const la = sleepOf(da), lb = sleepOf(db);
  const en = d => avg(['m', 'a', 'e'].map(k => d?.energy?.[k]).filter(x => x != null));
  return [
    ['Hoàn thành', sa.completion + '%', sb.completion + '%', sb.completion - sa.completion, '%'],
    ['Việc xong / kế hoạch', `${sa.done}/${sa.base}`, `${sb.done}/${sb.base}`, sb.done - sa.done, ''],
    ['Trượt', sa.missed, sb.missed, -(sb.missed - sa.missed), ''],
    ['Điểm kỷ luật', sa.discipline ?? '–', sb.discipline ?? '–', (sb.discipline ?? 0) - (sa.discipline ?? 0), ''],
    ['Giờ cho mục tiêu', Math.round(sa.focus / 6) / 10 + 'h', Math.round(sb.focus / 6) / 10 + 'h', sb.focus - sa.focus, 'm'],
    ...(() => { const xa = sdStats(tasks, a, a), xb = sdStats(tasks, b, b); return xa.planned || xb.planned ? [['SD tự học xong', `${xa.done}/${xa.planned}`, `${xb.done}/${xb.planned}`, xb.done - xa.done, '']] : []; })(),
    ['Tự chấm (1–10)', da.self ?? '–', db.self ?? '–', (db.self ?? 0) - (da.self ?? 0), ''],
    ['Ngủ', la ? Math.round(la.dur / 6) / 10 + 'h' : '–', lb ? Math.round(lb.dur / 6) / 10 + 'h' : '–', la && lb ? lb.dur - la.dur : 0, 'm'],
    ['Năng lượng TB', en(da) != null ? en(da).toFixed(1) : '–', en(db) != null ? en(db).toFixed(1) : '–', (en(db) ?? 0) - (en(da) ?? 0), '']
  ].map(([k, x, y, d, u]) => ({ k, a: x, b: y, d, u }));
}

// ---- mục tiêu ----
export const METRICS = {
  views_avg: 'Views trung bình / bài (tháng)', views_total: 'Tổng views (tháng)', posts: 'Số bài đăng (tháng)',
  followers_tt: 'Follower TikTok', followers_fb: 'Follower Facebook', mc_jobs: 'Số job MC (tháng)', tour_jobs: 'Số job tour (tháng)',
  sd_rate: 'Tỉ lệ hoàn thành SD (tháng, %)', sd_done: 'Số khối SD đã làm (tháng)', en16: 'Buổi 16 mục EN (tháng)', mcp: 'Buổi luyện MC (tháng)', tourp: 'Buổi luyện tour (tháng)',
  ielts_h: 'Giờ IELTS (tháng)', hsk_h: 'Giờ HSK (tháng)', quay: 'Buổi quay TikTok (tháng)', gym_week: 'Buổi gym tuần này',
  income: 'Thu nhập (tháng, đ)', net: 'Để dành ròng (tháng, đ)', gym: 'Buổi gym (tháng)', focus_h: 'Giờ làm việc mục tiêu (tháng)',
  discipline: 'Điểm kỷ luật TB 7 ngày', custom: 'Tự nhập (định tính / khác)'
};
export function metricValue(metric, ctx, g = {}) {
  const { tasks, posts, money, profile, days, month } = ctx;
  const inMonth = x => (x.date || '').startsWith(month);
  const ps = posts.filter(inMonth);
  switch (metric) {
    case 'views_avg': return ps.length ? Math.round(avg(ps.map(p => +p.views || 0))) : 0;
    case 'views_total': return sum(ps.map(p => +p.views || 0));
    case 'posts': return ps.filter(p => (p.platform || 'tiktok') === 'tiktok').length;
    case 'followers_tt': return +(profile.channels?.tiktok?.followers || 0);
    case 'followers_fb': return +(profile.channels?.facebook?.followers || 0);
    case 'mc_jobs': return money.filter(m => inMonth(m) && m.type === 'in' && m.src === 'mc').length;
    case 'tour_jobs': return money.filter(m => inMonth(m) && m.type === 'in' && m.src === 'tour').length;
    case 'income': return sum(money.filter(m => inMonth(m) && m.type === 'in').map(m => m.amount)) + froEstimate(tasks, profile, month, money).amount;
    case 'net': return sum(money.filter(m => inMonth(m)).map(m => m.type === 'in' ? +m.amount : -m.amount)) + froEstimate(tasks, profile, month, money).amount;
    case 'gym': return tasks.filter(t => inMonth(t) && t.cat === 'gym' && t.status === 'done').length;
    case 'gym_week': { const ws = weekStart(vn().date), we = addDays(ws, 6); return tasks.filter(t => t.date >= ws && t.date <= we && t.cat === 'gym' && t.status === 'done').length; }
    case 'sd_rate': case 'sd_done': case 'en16': case 'mcp': case 'tourp': case 'ielts_h': case 'hsk_h': case 'quay': {
      const today = vn().date, end = month + '-31';
      const st0 = g.from && g.from > month + '-01' ? g.from : month + '-01';
      if (metric === 'sd_rate') { const r = sdStats(tasks, st0, addDays(today, -1) < end ? addDays(today, -1) : end); return r.planned ? r.rate : null; }   // tính tới hôm qua
      const st = sdStats(tasks, st0, today < end ? today : end);
      if (metric === 'sd_done') return st.done;
      if (metric.endsWith('_h')) return Math.round((st.by[metric.slice(0, -2)]?.min || 0) / 6) / 10;
      return st.by[metric]?.done || 0;
    }
    case 'focus_h': return Math.round(sum(tasks.filter(t => inMonth(t) && t.status === 'done' && GOAL_CATS.has(t.cat)).map(t => t.actualMin || dur(t))) / 6) / 10;
    case 'discipline': { const v = []; const now = vn(); for (let i = 1; i <= 7; i++) { const s = dayStats(addDays(now.date, -i), tasks); if (s.discipline != null) v.push(s.discipline); } return v.length ? Math.round(avg(v)) : 0; }
    default: return null;
  }
}
// Tiến độ 1 mục tiêu. kind: month (chỉ tiêu trong tháng) · week · rate (tỉ lệ) · long (mốc dài hạn có điểm xuất phát `base` và hạn chót)
const MONTHLY = new Set(['views_total', 'posts', 'mc_jobs', 'tour_jobs', 'income', 'net', 'gym', 'focus_h', 'sd_done', 'en16', 'mcp', 'tourp', 'ielts_h', 'hsk_h', 'quay']);
const RATE = new Set(['sd_rate', 'discipline', 'views_avg']);
export const followersOf = (profile, k = 'tiktok') => { const v = profile.channels?.[k]?.followers; return v == null || v === '' ? null : +v; };
export function goalProgress(g, ctx) {
  const now = vn(), manual = !g.metric || g.metric === 'custom';
  const fol = g.metric === 'followers_tt' ? followersOf(ctx.profile || {}, 'tiktok') : g.metric === 'followers_fb' ? followersOf(ctx.profile || {}, 'facebook') : undefined;
  let noData = manual ? (g.current == null || g.current === '') : fol === null;
  const mv = manual || fol !== undefined ? null : metricValue(g.metric, ctx, g);
  const cur = manual ? +(g.current || 0) : fol !== undefined ? +(fol || 0) : +(mv || 0);
  const target0 = +g.target || 0, base = g.base != null && g.base !== '' ? +g.base : 0;
  let f = 1, kind = 'rate', share = 1;
  if (MONTHLY.has(g.metric)) {
    kind = 'month'; const md = monthDays(ym(now.date)), m0 = ym(now.date) + '-01', st = g.from && g.from > m0 && g.from.startsWith(ym(now.date)) ? g.from : m0, off = +st.slice(8) - 1;
    share = (md - off) / md; f = Math.max(0, (+now.date.slice(8) - 1 - off + now.min / 1440) / (md - off));
  }
  else if (g.metric === 'gym_week') { kind = 'week'; f = (((dow(now.date) + 6) % 7) + now.min / 1440) / 7; }
  else if (!RATE.has(g.metric) && g.deadline) { kind = 'long'; const st = g.startDate || g.createdAt || now.date, tot = diffDays(st, g.deadline) || 1; f = Math.min(1, Math.max(0.01, diffDays(st, now.date) / tot)); }
  const target = kind === 'month' ? Math.round(target0 * share * 10) / 10 : target0;   // chỉ tiêu tháng tính theo phần tháng còn lại kể từ mốc bắt đầu
  const long = kind === 'long', span = long ? target - base : target;
  const expected = long ? base + span * f : target * f;
  const prog = span ? (long ? cur - base : cur) / span : 0;
  const ratio = expected ? cur / expected : 0, dl = prog - f;   // mốc dài hạn: so % quãng đường đã đi với % thời gian đã trôi (dung sai 5 điểm)
  const later = g.from && now.date < g.from;
  if (mv === null && !manual && fol === undefined && g.metric === 'sd_rate') noData = true;   // chưa có ngày nào để tính
  const wait = noData && !manual && fol === undefined;   // app tự đếm nhưng chưa có ngày nào (vd. hôm đầu sau khi làm lại)
  const pace = later ? 'later' : wait ? 'wait' : noData ? 'nodata' : !target ? 'none' : long ? (dl >= 0.05 ? 'ahead' : dl >= -0.05 ? 'on' : 'behind') : ratio >= 1.05 ? 'ahead' : ratio >= 0.9 ? 'on' : 'behind';
  const projected = (kind === 'month' || kind === 'week') && f > 0.05 && f < 1 ? Math.round(cur / f) : cur;
  const last = manual ? (g.updatedOn || (g.log || []).slice(-1)[0]?.date || null) : fol !== undefined ? (ctx.profile?.channels?.[g.metric === 'followers_fb' ? 'facebook' : 'tiktok']?.followersAt || null) : null;
  const expPct = later ? 0 : long ? Math.round(100 * f) : target ? Math.min(100, Math.round(100 * expected / target)) : null;
  return { cur, target, target0, share, base, f, kind, expected, expPct, later, pct: Math.max(0, Math.min(100, Math.round(100 * prog))), pace, projected, noData, last, stale: last ? diffDays(last, now.date) : null };
}

// ---- thu chi ----
export const SRC_IN = { fro: 'Ca quán', mc: 'MC', tour: 'Tour guide', content: 'Content / booking', other: 'Khác' };
export const CAT_OUT = { an: 'Ăn uống', dilai: 'Đi lại', gym: 'Gym / sức khỏe', thietbi: 'Thiết bị quay dựng', hoc: 'Học tập', nha: 'Nhà / hóa đơn', giaitri: 'Giải trí', khac: 'Khác' };
export function froEstimate(tasks, profile, month, money = []) {
  if (money.some(m => m.type === 'in' && m.src === 'fro' && (m.date || '').startsWith(month))) return { hours: 0, amount: 0, settled: true };
  const mins = sum(tasks.filter(t => t.cat === 'fro' && t.status === 'done' && (t.date || '').startsWith(month)).map(t => t.actualMin || dur(t)));
  const hours = Math.round(mins / 6) / 10;
  return { hours, amount: Math.round(hours * (+profile.froRate || 0)), settled: false };
}
export function moneyStats(money, month, tasks, profile) {
  const m = money.filter(x => (x.date || '').startsWith(month));
  const fro = froEstimate(tasks, profile, month, money);
  const inc = m.filter(x => x.type === 'in'), out = m.filter(x => x.type === 'out');
  const bySrc = {}, byCat = {}, hours = {};
  for (const x of inc) { bySrc[x.src] = (bySrc[x.src] || 0) + +x.amount; hours[x.src] = (hours[x.src] || 0) + (+x.hours || 0); }
  if (!fro.settled && fro.amount) { bySrc.fro = (bySrc.fro || 0) + fro.amount; hours.fro = (hours.fro || 0) + fro.hours; }
  else if (fro.settled) { const fh = sum(tasks.filter(t => t.cat === 'fro' && t.status === 'done' && (t.date || '').startsWith(month)).map(t => t.actualMin || dur(t))) / 60; if (!hours.fro) hours.fro = Math.round(fh * 10) / 10; }
  for (const x of out) byCat[x.cat] = (byCat[x.cat] || 0) + +x.amount;
  const tin = sum(Object.values(bySrc)), tout = sum(Object.values(byCat));
  const perHour = Object.fromEntries(Object.keys(bySrc).map(k => [k, hours[k] ? Math.round(bySrc[k] / hours[k]) : null]));
  const jobs = { mc: inc.filter(x => x.src === 'mc').length, tour: inc.filter(x => x.src === 'tour').length };
  return { tin, tout, net: tin - tout, save: tin ? Math.round(100 * (tin - tout) / tin) : 0, bySrc, byCat, hours, perHour, jobs, fro, count: m.length };
}

// ---- kênh ----
export function channelStats(posts, platform, days = 30, now = vn()) {
  const all = posts.filter(p => p.platform === platform).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const since = addDays(now.date, -days);
  const recent = all.filter(p => (p.date || '') >= since);
  const base = recent.length >= 4 ? recent : all;
  const med = median(base.map(p => +p.views || 0)) || 0;
  const eng = p => (+p.likes || 0) + (+p.comments || 0) + (+p.shares || 0) + (+p.saves || 0);
  const er = sum(base.map(eng)) / Math.max(1, sum(base.map(p => +p.views || 0)));
  const tag = p => base.length < 4 || !med ? '' : (+p.views >= 2 * med ? 'hit' : +p.views <= 0.5 * med ? 'flop' : '');
  const group = (key) => { const g = {}; for (const p of base) { const k = key(p) || '—'; (g[k] ||= []).push(+p.views || 0); } return Object.entries(g).map(([k, v]) => ({ k, n: v.length, med: median(v) })).sort((a, b) => b.med - a.med); };
  const hourBlock = p => { const m = toMin(p.time); if (m == null) return ''; const h = Math.floor(m / 60); return h < 11 ? 'Sáng (<11h)' : h < 14 ? 'Trưa (11–14h)' : h < 18 ? 'Chiều (14–18h)' : h < 21 ? 'Tối (18–21h)' : 'Khuya (≥21h)'; };
  return { all, recent, base, med, mean: avg(base.map(p => +p.views || 0)), er, tag, byFormat: group(p => p.format), byHour: group(hourBlock), perWeek: recent.length / (days / 7) };
}

// ---- đồng hồ sinh học ----
export const RMEQ = [
  ['Nếu hoàn toàn tự do sắp xếp, bạn muốn thức dậy lúc mấy giờ?', [['5:00–6:30', 5], ['6:30–7:45', 4], ['7:45–9:45', 3], ['9:45–11:00', 2], ['11:00–12:00', 1]]],
  ['Nửa giờ đầu sau khi thức dậy, bạn thấy thế nào?', [['Rất mệt', 1], ['Khá mệt', 2], ['Khá tỉnh táo', 3], ['Rất tỉnh táo', 4]]],
  ['Buổi tối, khoảng mấy giờ bạn thấy mệt và cần ngủ?', [['20:00–21:00', 5], ['21:00–22:15', 4], ['22:15–0:45', 3], ['0:45–2:00', 2], ['2:00–3:00', 1]]],
  ['Bạn ở trạng thái tốt nhất vào khoảng nào trong ngày?', [['5:00–8:00', 5], ['8:00–10:00', 4], ['10:00–17:00', 3], ['17:00–22:00', 2], ['22:00–5:00', 1]]],
  ['Bạn tự thấy mình là kiểu người nào?', [['Hẳn là người buổi sáng', 6], ['Nghiêng về buổi sáng', 4], ['Nghiêng về buổi tối', 2], ['Hẳn là người buổi tối', 0]]]
];
export const rmeqType = s => s <= 7 ? 'Rõ kiểu buổi tối (cú đêm)' : s <= 11 ? 'Hơi kiểu buổi tối' : s <= 17 ? 'Trung gian' : s <= 21 ? 'Hơi kiểu buổi sáng' : 'Rõ kiểu buổi sáng';
export function bioStats(days, tasks, profile = {}) {
  const now = vn(), rows = [];
  for (let i = 0; i < 28; i++) {
    const date = addDays(now.date, -i), d = days.get(date), s = sleepOf(d);
    if (!s) continue;
    const early = tasks.some(t => t.date === date && (FIXED.has(t.cat) || t.fixed) && t.start != null && t.start < 660 && !['moved', 'cancelled', 'merged'].includes(t.status));
    rows.push({ date, ...s, free: d?.free ?? !early, energy: d?.energy || {} });
  }
  const free = rows.filter(r => r.free), work = rows.filter(r => !r.free);
  const SDf = avg(free.map(r => r.dur)), SDw = avg(work.map(r => r.dur)), MSF = avg(free.map(r => r.mid)), MSW = avg(work.map(r => r.mid));
  let MSFsc = MSF;
  if (MSF != null && SDf != null && SDw != null && SDf > SDw) { const SDweek = (5 * SDw + 2 * SDf) / 7; MSFsc = MSF - (SDf - SDweek) / 2; }
  const chrono = MSFsc == null ? null : MSFsc < 210 ? 'Sớm' : MSFsc < 300 ? 'Trung gian' : MSFsc < 390 ? 'Muộn (cú đêm)' : 'Rất muộn';
  const energy = { m: avg(rows.map(r => r.energy.m).filter(x => x != null)), a: avg(rows.map(r => r.energy.a).filter(x => x != null)), e: avg(rows.map(r => r.energy.e).filter(x => x != null)) };
  // tỉ lệ hoàn thành theo giờ bắt đầu
  const byHour = {};
  for (const t of tasks) {
    if (t.start == null || !['done', 'missed'].includes(t.status) || t.date < addDays(now.date, -42) || FIXED.has(t.cat)) continue;
    const h = Math.floor(t.start / 60); (byHour[h] ||= [0, 0])[t.status === 'done' ? 0 : 1]++;
  }
  const need = (profile.sleepNeedH || 8) * 60, avgDur = avg(rows.map(r => r.dur));
  const debt7 = sum(rows.filter(r => diffDays(r.date, now.date) < 7).map(r => need - r.dur));
  const blocks = [['m', 'Sáng'], ['a', 'Chiều'], ['e', 'Tối']].filter(([k]) => energy[k] != null).sort((x, y) => energy[y[0]] - energy[x[0]]);
  return { n: rows.length, rows, avgDur, avgBed: avg(rows.map(r => r.bed)), avgWake: avg(rows.map(r => r.wake)), MSF, MSW, MSFsc, chrono, jetlag: MSF != null && MSW != null ? Math.abs(MSF - MSW) : null, energy, best: blocks[0]?.[1] || null, byHour, debt7, need };
}
export function bioAdvice(b, profile = {}, bioDoc = {}) {
  const out = [];
  if (!b.n) out.push('Chưa có dữ liệu ngủ: mỗi sáng bấm "Check-in sáng" (giờ ngủ, giờ dậy, năng lượng) — đủ 7 ngày sẽ có phân tích tin cậy.');
  if (b.avgDur != null && b.avgDur < 7 * 60) out.push(`Ngủ trung bình ${hm(b.avgDur)}/đêm — dưới 7 tiếng. Thiếu ngủ làm tụt hiệu suất quay/dựng và giọng MC; ưu tiên ngủ trước khi thêm việc.`);
  if (b.debt7 > 180) out.push(`Nợ ngủ 7 ngày ≈ ${hm(b.debt7)}. Tuần này không xếp việc trước ${profile.wakeTarget || '08:30'} và không gym sau 21:00.`);
  if (b.jetlag != null && b.jetlag > 60) out.push(`Lệch giờ ngày làm/ngày nghỉ ${hm(b.jetlag)} — giữ giờ dậy cố định ±30 phút kể cả ngày nghỉ.`);
  const late = (b.chrono || '').includes('Muộn') || (bioDoc.rmeq?.score ?? 15) <= 11;
  if (late) out.push('Bạn nghiêng kiểu cú đêm: việc cần đầu óc (viết kịch bản, dựng) đặt 10:00–12:00 hoặc 19:00–21:30 ngày không có ca tối; tránh xếp việc khó lúc 8–9h sáng.');
  if (b.best) out.push(`Năng lượng tự chấm cao nhất vào buổi ${b.best.toLowerCase()} — dành khung này cho quay video/luyện MC, không phí vào việc lặt vặt.`);
  out.push('Sau ca tối (kết thúc 23:30–24:00): ngủ trước 00:45, sáng hôm sau không xếp việc trước 9:30 — nếu vẫn ngủ muộn hơn 1:00, dùng ngay Bản B cho buổi sáng.');
  const bed = toMin(profile.bedTarget || '00:30');
  if (bed != null) out.push(`Cà phê/trà đặc: dừng trước ${hm(((bed < 720 ? bed + 1440 : bed) - 8 * 60 + 1440) % 1440)} (8 tiếng trước giờ ngủ mục tiêu).`);
  return out;
}
export { weekStart, dow };
