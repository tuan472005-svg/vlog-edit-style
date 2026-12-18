// Bộ luật: phân loại, khóa kỷ luật, tìm lịch bù, bản B/C, thống kê, đồng hồ sinh học, mục tiêu.
import { vn, addDays, diffDays, toMin, hm, median, avg, sum, pct, norm, monthDays, ym, weekStart, dow } from './util.js';

export const CATS = {
  fro: ['Ca quán', '#0d7680'], mc: ['MC', '#990f3d'], tour: ['Tour guide', '#a8521c'], content: ['Content', '#6b3fa0'],
  quay: ['Quay video', '#c2410c'], edit: ['Dựng video', '#3557a6'], gym: ['Gym', '#3d3633'], study: ['Học / ôn', '#7d6400'],
  school: ['Lịch học', '#56636d'], meet: ['Họp', '#7a4a5a'], personal: ['Cá nhân', '#86695f'], other: ['Khác', '#80766f'],
  en16: ['SD · 16 mục EN', '#0b4f8a'], mcp: ['SD · Luyện MC', '#b4235a'], tourp: ['SD · Luyện tour', '#b45309'], ielts: ['SD · IELTS', '#6d5a00'], hsk: ['SD · HSK', '#9f1239']
};
export const FIXED = new Set(['fro', 'school', 'meet', 'mc', 'tour']);   // cam kết bên ngoài (mc/tour = JOB thật, không phải buổi luyện)
export const SD_CATS = new Set(['en16', 'mcp', 'tourp', 'ielts', 'hsk']);  // SD = self-study hằng ngày
export const GOAL_CATS = new Set(['content', 'quay', 'edit', 'mc', 'tour', 'study', ...SD_CATS]);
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
  const doing = tasks.find(x => x.status === 'doing' && x.id !== t.id && x.date === now.date);
  if (doing) return { ok: false, why: `Đang làm "${doing.title}" — xong việc đó trước.` };
  if (t.date === now.date && t.start != null) {
    const earlier = tasks.find(x => x.id !== t.id && x.date === t.date && x.status === 'todo' && !x.allDay && x.start != null && x.start < t.start && x.start <= now.min);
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
const pad = (t, profile) => isFixed(t) ? (profile.commuteMin ?? 30) : 10;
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
    const [w0, w1] = windowOf(profile, date);
    let from = w0;
    // sau ca/việc kết thúc từ 23:00 hôm trước: sáng nay không xếp việc trước giờ quy định
    if (tasks.some(t => t.date === addDays(date, -1) && LIVE(t) && !exclude.has(t.id) && (t.end ?? 0) >= 1380 && (FIXED.has(t.cat) || t.fixed))) from = Math.max(from, toMin(profile.afterLateStart || '09:30'));
    if (i === 0) from = Math.max(from, Math.ceil((after.min + 10) / 15) * 15);
    if (from + d > w1) continue;
    if (loadOn(date, tasks, exclude) + d > maxLoad) continue;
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
        cands.push({ date, start: s, end: s + d, score: i * 60 + (inPref ? 0 : 45) + (s - from) / 30 });
        per++;
      }
    }
  }
  cands.sort((a, b) => a.score - b.score);
  const out = [], perDay = {};
  for (const c of cands) { if ((perDay[c.date] || 0) >= maxPerDay) continue; if (out.some(o => o.date === c.date && Math.abs(o.start - c.start) < d)) continue; out.push(c); perDay[c.date] = (perDay[c.date] || 0) + 1; if (out.length >= n) break; }
  return out;
}
export function validateSlot({ date, start, end }, tasks, profile = {}, now = vn(), exclude = new Set()) {
  if (!date || start == null || end == null || end <= start) return 'Thiếu ngày/giờ hoặc giờ kết thúc không hợp lệ.';
  if (date < now.date || (date === now.date && start < now.min)) return 'Không thể xếp vào thời điểm đã qua.';
  const maxDelay = profile.maxDelayDays || 7;
  if (diffDays(now.date, date) > maxDelay) return `Lịch bù quá xa (> ${maxDelay} ngày) — không chấp nhận dời vô thời hạn.`;
  const [w0, w1] = windowOf(profile, date);
  if (start < w0 || end > w1) return `Ngoài khung sinh hoạt ${hm(w0)}–${hm(w1)} (giờ ngủ là giờ ngủ).`;
  const busy = busyOn(date, tasks, exclude);
  const hit = busy.find(([s, e]) => start < e && end > s);
  if (hit) return `Trùng "${hit[2].title}" (${hm(hit[0])}–${hm(hit[1])}).`;
  const c = profile.commuteMin ?? 30, near = busy.find(([s, e, t]) => isFixed(t) && start < e + c && end > s - c);
  if (near) return `Sát "${near[2].title}" (${hm(near[0])}–${hm(near[1])}) — không đủ ${c}′ di chuyển.`;
  if (loadOn(date, tasks, exclude) + (end - start) > (profile.maxLoadH || 11) * 60) return `Ngày đó đã quá tải (> ${profile.maxLoadH || 11} giờ).`;
  return '';
}
export function conflicts(date, tasks) {
  const b = busyOn(date, tasks).filter(([, , t]) => t.status !== 'done'), out = [];
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) if (b[j][0] < b[i][1]) out.push([b[i][2], b[j][2]]);
  return out;
}

// ---- SD: tự học mỗi ngày (16 mục EN, luyện MC, luyện tour, IELTS, HSK) ----
export const SD_DEFAULT = [
  { key: 'en16', title: 'SD · 16 mục nghe nói tiếng Anh', cat: 'en16', dur: 75, min: 60, cmin: 45, pref: [480, 720], core: true },
  { key: 'mcp', title: 'SD · Luyện MC (30′ tập + 30′ quay)', cat: 'mcp', dur: 60, min: 30, pref: [540, 1290] },
  { key: 'tourp', title: 'SD · Luyện tour guide', cat: 'tourp', dur: 60, min: 30, pref: [540, 1320] },
  { key: 'ielts', title: 'SD · IELTS', cat: 'ielts', dur: 20, min: 20, core: true },
  { key: 'hsk', title: 'SD · HSK', cat: 'hsk', dur: 20, min: 20, core: true }
];
export const sdItems = (profile = {}) => (profile.sdItems?.length ? profile.sdItems : SD_DEFAULT).filter(x => x.on !== false);
// khối gộp cũ kiểu "Gym / SD 3", "Sd 2" trên Calendar — được thay bằng các khối SD chi tiết
export const isSDBlock = t => t.origin !== 'sd' && /\bsd\b/.test(norm(t.title)) && !SD_CATS.has(t.cat);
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
// Xếp SD cho 1 ngày quanh ca làm/lịch học/việc cố định. Không đụng khối SD đã xong/đã dời/đã ghim; hôm nay không xếp lại khối đã có.
export function sdPlan(date, tasks, profile = {}, { now = vn() } = {}) {
  const items = sdItems(profile), commute = profile.commuteMin ?? 30, meal = profile.mealMin ?? 30;
  let [from, to] = windowOf(profile, date);
  from += profile.morningMin ?? 30;                     // vệ sinh, ăn sáng
  const prev = addDays(date, -1);
  if (tasks.some(t => t.date === prev && LIVE(t) && (t.end ?? 0) >= 1380 && isFixed(t))) from = Math.max(from, toMin(profile.afterLateStart || '09:30'));
  if (date === now.date) from = Math.max(from, ceil5(now.min + 10));
  const day = tasks.filter(t => t.date === date && LIVE(t) && t.start != null);
  const own = new Map(items.map(it => [it.key, tasks.find(t => t.id === `sd-${date}-${it.key}`)]).filter(([, t]) => t));
  // chỉ xếp lại khối của chính app, chưa bắt đầu, chưa bị bạn dời tay, và không phải hôm nay
  const movable = new Set([...own.values()].filter(t => date > now.date && (t.status === 'todo' || (t.status === 'cancelled' && t.sdDropped)) && !t.pinned && !t.startedAt).map(t => t.id));
  const containers = day.filter(t => isSDBlock(t) && t.status === 'todo');
  const others = day.filter(t => ['todo', 'doing', 'done'].includes(t.status) && !movable.has(t.id) && !isSDBlock(t));
  const busy = others.map(t => { const p = isFixed(t) ? commute : 10; return [t.start - p, (t.end ?? t.start + 30) + p]; });
  const fixedLoad = sum(others.filter(isFixed).map(t => (t.end ?? t.start) - t.start));
  const heavy = fixedLoad >= (profile.heavyH ?? 9) * 60;
  const light = heavy || (profile.sdLightDays || []).includes(dow(date));
  // giờ ăn: trưa 11:30–13:30, tối 17:00–20:00 (nếu đang ở ca thì ăn ở quán)
  const meals = [];
  for (const [a, b] of [[690, 810], [1020, 1200]]) {
    const s = fitIn(busy, Math.max(from, a), Math.min(to, b), meal);
    if (s != null) { busy.push([s, s + meal]); meals.push([s, s + meal]); }
  }
  // Thử lần lượt: đủ giờ → rút 16 mục còn 60′ → rút luyện tour, rồi luyện MC còn 30′ → tất cả mức tối thiểu → 16 mục 45′. Chọn bản giữ đủ phần cốt lõi, nhiều mục nhất, nhiều phút nhất.
  const todo = items.filter(it => { const ex = own.get(it.key); if (ex && !movable.has(ex.id)) return false;   // đã có (xong / đang làm / đã dời / đã hủy / hôm nay)
    return ex || !day.some(t => t.origin !== 'sd' && t.cat === it.cat && ['todo', 'doing', 'done'].includes(t.status) && dur(t) >= it.min); });
  const lo = it => it.cmin ?? it.min;
  const order = profile.sdShrink || ['en16', 'tourp', 'mcp'];   // thứ tự rút gọn khi thiếu chỗ
  const variants = light ? [it => lo(it)] : [...order.map((_, k) => it => order.slice(0, k).includes(it.key) ? it.min : it.dur), it => it.min, it => lo(it)];
  let best = null;
  for (const dOf of variants) {
    const bz = busy.map(x => x.slice()), blocks = [], missing = [];
    for (const it of todo) {
      if (light && !it.core) { missing.push({ ...it, id: own.get(it.key)?.id || null, why: heavy ? `ngày làm ≥ ${profile.heavyH ?? 9} giờ — chỉ giữ phần cốt lõi` : 'ngày nhẹ trong tuần' }); continue; }
      const d = dOf(it), s = fitIn(bz, from, to, d, it.pref) ?? fitIn(bz, from, to, d);
      if (s == null) { missing.push({ ...it, id: own.get(it.key)?.id || null, why: 'không còn chỗ trống trong ngày' }); continue; }
      bz.push([s - 10, s + d + 10]);
      const short = d < it.dur, title = short ? `${it.title.replace(/\s*\(.*\)$/, '')} (rút gọn ${d}′)` : it.title;
      blocks.push({ key: it.key, title, cat: it.cat, date, start: s, end: s + d, short, id: own.get(it.key)?.id || null });
    }
    const total = sum(blocks.map(x => x.end - x.start)), score = blocks.filter(x => todo.find(i => i.key === x.key)?.core).length * 1e4 + blocks.length * 1e3 + total;
    if (!best || score > best.score) best = { score, blocks, missing, total };
  }
  const { blocks, missing, total } = best || { blocks: [], missing: [], total: 0 };
  blocks.sort((a, b) => a.start - b.start);
  return { date, from, to, heavy, light, meals, blocks, missing, containers, total };
}
// SD đã làm trong khoảng ngày (để đo mục tiêu)
export function sdStats(tasks, fromDate, toDate) {
  const list = tasks.filter(t => t.date >= fromDate && t.date <= toDate && SD_CATS.has(t.cat) && !['merged', 'past', 'moved', 'cancelled'].includes(t.status));
  const by = {};
  for (const t of list) { const b = (by[t.cat] ||= { planned: 0, done: 0, min: 0 }); b.planned++; if (t.status === 'done') { b.done++; b.min += t.actualMin || dur(t); } }
  const planned = list.length, done = list.filter(t => t.status === 'done').length;
  return { planned, done, rate: planned ? Math.round(100 * done / planned) : 0, by };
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
  ielts_h: 'Giờ IELTS (tháng)', hsk_h: 'Giờ HSK (tháng)',
  income: 'Thu nhập (tháng, đ)', net: 'Để dành ròng (tháng, đ)', gym: 'Buổi gym (tháng)', focus_h: 'Giờ làm việc mục tiêu (tháng)',
  discipline: 'Điểm kỷ luật TB 7 ngày', custom: 'Tự nhập (định tính / khác)'
};
export function metricValue(metric, ctx) {
  const { tasks, posts, money, profile, days, month } = ctx;
  const inMonth = x => (x.date || '').startsWith(month);
  const ps = posts.filter(inMonth);
  switch (metric) {
    case 'views_avg': return ps.length ? Math.round(avg(ps.map(p => +p.views || 0))) : 0;
    case 'views_total': return sum(ps.map(p => +p.views || 0));
    case 'posts': return ps.length;
    case 'followers_tt': return +(profile.channels?.tiktok?.followers || 0);
    case 'followers_fb': return +(profile.channels?.facebook?.followers || 0);
    case 'mc_jobs': return money.filter(m => inMonth(m) && m.type === 'in' && m.src === 'mc').length;
    case 'tour_jobs': return money.filter(m => inMonth(m) && m.type === 'in' && m.src === 'tour').length;
    case 'income': return sum(money.filter(m => inMonth(m) && m.type === 'in').map(m => m.amount)) + froEstimate(tasks, profile, month, money).amount;
    case 'net': return sum(money.filter(m => inMonth(m)).map(m => m.type === 'in' ? +m.amount : -m.amount)) + froEstimate(tasks, profile, month, money).amount;
    case 'gym': return tasks.filter(t => inMonth(t) && t.cat === 'gym' && t.status === 'done').length;
    case 'sd_rate': case 'sd_done': case 'en16': case 'mcp': case 'tourp': case 'ielts_h': case 'hsk_h': {
      const today = vn().date, end = month + '-31';
      if (metric === 'sd_rate') return sdStats(tasks, month + '-01', addDays(today, -1) < end ? addDays(today, -1) : end).rate;   // tính tới hôm qua
      const st = sdStats(tasks, month + '-01', today < end ? today : end);
      if (metric === 'sd_done') return st.done;
      if (metric.endsWith('_h')) return Math.round((st.by[metric.slice(0, -2)]?.min || 0) / 6) / 10;
      return st.by[metric]?.done || 0;
    }
    case 'focus_h': return Math.round(sum(tasks.filter(t => inMonth(t) && t.status === 'done' && GOAL_CATS.has(t.cat)).map(t => t.actualMin || dur(t))) / 6) / 10;
    case 'discipline': { const v = []; const now = vn(); for (let i = 1; i <= 7; i++) { const s = dayStats(addDays(now.date, -i), tasks); if (s.discipline != null) v.push(s.discipline); } return v.length ? Math.round(avg(v)) : 0; }
    default: return null;
  }
}
export function goalProgress(g, ctx) {
  const now = vn();
  const cur = g.metric && g.metric !== 'custom' ? metricValue(g.metric, ctx) : +(g.current || 0);
  const target = +g.target || 0;
  let f = 1;
  if (['views_total', 'posts', 'mc_jobs', 'tour_jobs', 'income', 'net', 'gym', 'focus_h', 'sd_done', 'en16', 'mcp', 'tourp', 'ielts_h', 'hsk_h'].includes(g.metric)) f = (+now.date.slice(8) - 1 + now.min / 1440) / monthDays(ym(now.date));
  else if (g.metric === 'custom' && g.deadline && g.createdAt) { const tot = diffDays(g.createdAt, g.deadline) || 1; f = Math.min(1, Math.max(0.02, diffDays(g.createdAt, now.date) / tot)); }
  const expected = target * f, ratio = expected ? cur / expected : 0;
  const pace = !target ? 'none' : ratio >= 1.05 ? 'ahead' : ratio >= 0.9 ? 'on' : 'behind';
  const projected = f > 0.05 && f < 1 ? Math.round(cur / f) : cur;
  return { cur, target, f, expected, pct: target ? Math.min(100, Math.round(100 * cur / target)) : 0, pace, projected };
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
