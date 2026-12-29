// Hành động lõi: làm/xong/trượt, xếp lịch bù, thêm việc (có khóa), đồng bộ Calendar & ca làm, áp bản B/C, áp kế hoạch tuần.
import { vn, addDays, uid, hm, toMin, norm, monthDays, dow } from './util.js';
import { S, putTask, patchTask, putPost, setProfile } from './store.js';
import { G, ok, CAL, calList, calCreate, calMove, calDelete, errText, readShifts } from './google.js';
import { guessCat, blockers, canStart, isLocked, validateSlot, loadWarn, findSlots, autoB, autoC, sdPlan, prepItem, isJob, isVideo, isDebt, isRest, FIXED, GRACE, dur, SD_CATS } from './engine.js';

export const all = () => [...S.tasks.values()];
export const locked = () => isLocked(all(), vn(), S.profile);
const isPastT = t => { const n = vn(); return t.date < n.date || (t.date === n.date && (t.end ?? t.start ?? 0) + GRACE <= n.min); };

export function startTask(id) {
  const t = S.tasks.get(id); if (!t) return { ok: false, why: 'Không thấy việc' };
  const c = canStart(t, all(), vn(), S.profile); if (!c.ok) return c;
  patchTask(id, { status: 'doing', startedAt: Date.now(), startedMin: vn().min });
  return { ok: true };
}
export function doneTask(id, extra = {}) {
  const t = S.tasks.get(id); if (!t) return { ok: false, why: 'Không thấy việc' };
  const n = vn(), bl = blockers(all(), n, S.profile);
  if (bl.length && !bl.some(b => b.id === id)) return { ok: false, why: `Đang KHÓA: còn ${bl.length} việc quá hạn. Xử lý việc cũ trước ("${bl[0].title}").` };
  if (t.date > n.date) return { ok: false, why: 'Việc của ngày sau — chưa thể đánh dấu xong.' };
  if (t.status === 'todo' && !isPastT(t)) { const c = canStart(t, all(), n, S.profile); if (!c.ok) return c; }
  const actual = extra.actualMin ?? (t.startedAt ? Math.max(5, Math.round((Date.now() - t.startedAt) / 60000)) : dur(t));
  patchTask(id, { status: 'done', doneAt: Date.now(), actualMin: actual, quality: extra.quality ?? t.quality ?? null, note: extra.note ?? t.note ?? '', startedMin: t.startedMin ?? t.start });
  if (t.cat === 'dang') recordPost(t);
  return { ok: true };
}
// Bấm xong khối "Đăng video" → ghi 1 bài vào tab Kênh (để đếm chỉ tiêu bài/tháng) và đánh dấu video đó đã đăng
export function recordPost(t) {
  const v = t.videoOf ? S.tasks.get(t.videoOf) : null, n = vn(), id = 'p-' + t.id;
  if (S.posts.has(id)) return;
  const title = v?.topic || (v ? 'Video quay ' + +v.date.slice(8) + '/' + +v.date.slice(5, 7) : 'Video ' + +t.date.slice(8) + '/' + +t.date.slice(5, 7));
  const rec = { date: t.date, time: hm(t.date === n.date ? n.min : t.start), title, format: 'video', source: 'app', taskId: t.id, videoOf: v?.id || null, createdAt: Date.now() };
  putPost({ id, platform: 'tiktok', ...rec });
  if ((S.profile.postPlatforms || ['tiktok']).includes('facebook') && !S.posts.has('p-fb-' + t.id)) putPost({ id: 'p-fb-' + t.id, platform: 'facebook', ...rec, format: 'reels' });
  if (v) patchTask(v.id, { postedAt: Date.now(), postId: id });
}
// Cảnh báo ngày quá tải (không chặn)
export function slotWarn(slot, excludeId) { return loadWarn(slot, all(), S.profile, new Set(excludeId ? [excludeId] : [])); }
export function markMissed(id, reason = '') { return patchTask(id, { status: 'missed', reason, missedAt: Date.now() }); }
export function excuse(id, reason) {
  if (String(reason || '').trim().length < 12) return Promise.reject(new Error('Ghi rõ lý do (ít nhất 12 ký tự) — hủy không lý do là trốn việc.'));
  return patchTask(id, { status: 'cancelled', reason, excused: true });
}

// Dời / xếp lịch bù: tạo bản ghi mới, dời luôn sự kiện trên Google Calendar
export async function moveTask(id, slot, { planned = false, reason = '', title } = {}) {
  const old = S.tasks.get(id); if (!old) throw new Error('Không thấy việc');
  const nt = {
    ...old, id: uid('t'), title: title || old.title, date: slot.date, start: slot.start, end: slot.end, status: 'todo',
    origin: old.origin === 'sheet' ? 'app' : old.origin, movedFrom: id, movedTo: null, startedAt: null, startedMin: null, doneAt: null,
    actualMin: null, makeup: !planned, createdAt: Date.now(), mergedInto: null, calMismatch: null, calCandidate: null, calId: null
  };
  let calNote = '';
  if (ok(CAL)) {
    try {
      if (old.calId) { await calMove(old.calId, nt); nt.calId = old.calId; }
      else nt.calId = await calCreate(nt, S.profile);
    } catch (e) { calNote = errText(e); }
  }
  const status = planned ? 'moved' : (old.status === 'missed' || isPastT(old) ? 'missed' : 'moved');
  await putTask(nt);
  await patchTask(id, { status, movedTo: nt.id, calId: nt.calId && nt.calId === old.calId ? null : old.calId, planned, reason, movedAt: Date.now() });
  return { task: nt, calNote };
}
export function suggestMakeup(t, n = 3) {
  const now = vn();
  return findSlots({ dur: dur(t) || 60, cat: t.cat, after: now, tasks: all(), profile: S.profile, bio: S.bio, n, exclude: new Set([t.id]) });
}
export function checkSlot(slot, excludeId) { return validateSlot({ ...slot, task: excludeId ? S.tasks.get(excludeId) : slot.task }, all(), S.profile, vn(), new Set(excludeId ? [excludeId] : [])); }

// Thêm việc mới — bị chặn khi đang khóa (trừ cam kết bên ngoài)
export async function addTask(t, { toCal = true, force = false } = {}) {
  const now = vn();
  if (!FIXED.has(t.cat) && !force && locked()) throw new Error('Đang KHÓA: còn việc cũ chưa xong hoặc chưa có lịch bù. Không thêm việc mới.');
  const task = { id: uid('t'), status: 'todo', origin: 'app', prio: 2, createdAt: Date.now(), ...t };
  task.cat ||= guessCat(task.title, S.profile);
  if (!task.allDay) {
    const err = validateSlot(task, all(), S.profile, now);
    if (err && !FIXED.has(task.cat)) throw new Error(err);
    task.warn = err || '';
  }
  let calNote = '';
  if (toCal && ok(CAL) && !task.allDay) { try { task.calId = await calCreate(task, S.profile); } catch (e) { calNote = errText(e); } }
  await putTask(task);
  return { task, calNote };
}

// ---------- đồng bộ Google Calendar -> danh sách việc ----------
export const SYNC = { at: 0, busy: false, err: '', last: null };
export async function syncCalendar({ from, to } = {}) {
  if (SYNC.busy) return SYNC.last;
  SYNC.busy = true; SYNC.err = '';
  try {
    const n = vn(); from ||= addDays(n.date, -2); to ||= addDays(n.date, 28);
    const evs = await calList(from, to);
    const tasks = all(), byCal = new Map(tasks.filter(t => t.calId).map(t => [t.calId, t]));
    const since = S.profile.lockSince || n.date, seen = new Set();
    let created = 0, updated = 0, removed = 0;
    for (const ev of evs) {
      seen.add(ev.id);
      const linked = byCal.get(ev.id);
      if (linked) {
        if (linked.origin === 'sheet') {
          const mm = (ev.date !== linked.date || ev.start !== linked.start || ev.end !== linked.end) ? `${hm(ev.start)}–${hm(ev.end)}` : '';
          if ((linked.calMismatch || '') !== mm) { await patchTask(linked.id, { calMismatch: mm }); updated++; }
          continue;
        }
        const ch = {};
        if (linked.origin === 'sd' && linked.calDirty) {   // app đã dời khối nhưng chưa kịp dời trên Calendar → đẩy giờ của app lên, không coi là em tự dời
          try { await calMove(ev.id, linked); await patchTask(linked.id, { calDirty: false }); updated++; } catch {}
          continue;
        }
        if (linked.title !== ev.title) ch.title = ev.title;
        if (linked.date !== ev.date || linked.start !== ev.start || linked.end !== ev.end || !!linked.allDay !== ev.allDay) {
          Object.assign(ch, { date: ev.date, start: ev.start, end: ev.end, allDay: ev.allDay });
          if (linked.origin === 'sd') ch.pinned = true;   // bạn tự dời trên Calendar → app không xếp lại khối này
        }
        if (Object.keys(ch).length) { await patchTask(linked.id, ch); updated++; }
        continue;
      }
      const id = 'cal-' + ev.id;
      if (S.tasks.has(id)) continue;
      if (S.profile.resetAt && ev.date < S.profile.resetAt) continue;   // trước mốc làm lại: em đã xóa, không kéo về nữa
      if (/\[TL01\]/.test(ev.desc)) {   // sự kiện do app tạo nhưng chưa kịp lưu id → nối lại, không tạo trùng
        const own = all().find(t => !t.calId && t.date === ev.date && t.start === ev.start && norm(t.title) === norm(ev.title) && !['merged', 'cancelled'].includes(t.status));
        if (own) { await patchTask(own.id, { calId: ev.id, calPending: null }); byCal.set(ev.id, own); updated++; continue; }
      }
      await putTask({
        id, title: ev.title, cat: guessCat(ev.title, S.profile), date: ev.date, start: ev.start, end: ev.end, allDay: ev.allDay,
        status: ev.date < since ? 'past' : 'todo', origin: /\[TL01\]/.test(ev.desc) ? 'app' : 'calendar', calId: ev.id, prio: 2, createdAt: Date.now()
      });
      created++;
    }
    for (const t of all()) {
      if (t.calId && !seen.has(t.calId) && t.date >= from && t.date <= to && t.status === 'todo' && t.origin !== 'sheet') {
        await patchTask(t.id, { status: 'cancelled', reason: 'Đã xóa trên Google Calendar', excused: true, calId: null }); removed++;
      }
    }
    await mergeShiftDupes(from, to);
    SYNC.at = Date.now(); SYNC.last = { created, updated, removed, total: evs.length };
    return SYNC.last;
  } catch (e) { SYNC.err = errText(e); throw e; }
  finally { SYNC.busy = false; }
}
// Sự kiện "Fro" trên Calendar trùng ca trong sheet: gộp, ghi lệch giờ
async function mergeShiftDupes(from, to) {
  const tasks = all();
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const shifts = tasks.filter(t => t.date === d && t.origin === 'sheet' && !['cancelled', 'moved'].includes(t.status));
    const cals = tasks.filter(t => t.date === d && t.origin === 'calendar' && t.cat === 'fro' && !t.allDay && ['todo', 'past', 'done'].includes(t.status) && !t.mergedInto);
    for (const sh of shifts) {
      if (sh.calId) continue;
      const c = cals.filter(c => c.start < sh.end && c.end > sh.start).sort((a, b) => Math.abs(a.start - sh.start) - Math.abs(b.start - sh.start))[0];
      if (!c) continue;
      cals.splice(cals.indexOf(c), 1);
      await patchTask(c.id, { status: 'merged', mergedInto: sh.id, prevStatus: c.status });
      const mm = (c.start !== sh.start || c.end !== sh.end) ? `${hm(c.start)}–${hm(c.end)}` : '';
      await patchTask(sh.id, { calCandidate: c.calId, calMismatch: mm });
    }
    for (const c of cals) {   // "Fro" ghi chú nằm gọn trong ca đã có (vd. 12:00–13:00 giữa ca sáng) = ký hiệu, không phải ca thứ hai
      const sh = shifts.find(sh => sh.calId && c.start >= sh.start && c.end <= sh.end && c.calId !== sh.calId);
      if (sh) await patchTask(c.id, { status: 'merged', mergedInto: sh.id, prevStatus: c.status, reason: 'Ký hiệu Fro, không có giá trị giờ' });
    }
  }
}

// ---------- SD: tự học mỗi ngày ----------
export const SDRUN = { busy: false, at: 0, last: null, err: '' };
// Lịch học cố định (T5/T7 13:00–17:00 tới hết khóa) → tạo việc trong app, đẩy lên Calendar cùng nhịp ngày
export async function ensureSchool(from, to) {
  const sc = S.profile.school; if (!sc?.days?.length) return 0;
  let n = 0;
  const a = from > sc.from ? from : sc.from, b = sc.to && sc.to < to ? sc.to : to;
  for (let d = a; d <= b; d = addDays(d, 1)) {
    if (!sc.days.includes(dow(d)) || (sc.skip || []).includes(d) || S.tasks.has('sch-' + d)) continue;
    const onl = (sc.online || []).includes(d);
    await putTask({ id: 'sch-' + d, title: 'Học · chiều' + (onl ? ' (online)' : ''), cat: 'school', fixed: true, prio: 1, origin: 'app', online: onl, date: d, start: toMin(sc.start || '13:00'), end: toMin(sc.end || '17:00'), status: 'todo', createdAt: Date.now() });
    n++;
  }
  return n;
}
const LIVE_ST = ['todo', 'doing', 'done'];
// Xếp nhịp ngày (quay, gym, SD, chuẩn bị job, bù) cho các ngày tới; ngày hết chỗ thì gỡ khối và ghi NỢ BÙ (bắt buộc bù trong 3 ngày)
export async function fillSD({ from, to, toCal = S.profile.sdToCal !== false, force = false } = {}) {
  if (SDRUN.busy) return SDRUN.last;
  const key = 'tl01-sdrun', t0 = Date.now();
  try { if (!force && t0 - (+localStorage.getItem(key) || 0) < 45e3) return SDRUN.last; localStorage.setItem(key, String(t0)); } catch {}
  SDRUN.busy = true; SDRUN.err = '';
  const res = { made: 0, moved: 0, merged: 0, cal: 0, dropped: 0, owed: 0, prep: 0, school: 0, days: [], errs: [] };
  try {
    const n = vn(), P = S.profile;
    from ||= n.date; to ||= addDays(n.date, P.sdDays || 7);   // hôm nay chỉ thêm khối còn thiếu vào thời gian còn lại
    if (P.sdStart && from < P.sdStart) from = P.sdStart;
    res.school = await ensureSchool(n.date, addDays(to, 3));
    // 1) chuẩn bị job: đặt vào 1–3 ngày trước job, càng sát càng tốt
    for (const j of all().filter(t => isJob(t) && t.status === 'todo' && t.date > n.date && t.date <= addDays(to, 3) && !t.noPrep)) {
      const it = prepItem(j, P);
      if (all().some(t => t.prepFor === j.id && (LIVE_ST.includes(t.status) || (t.status === 'cancelled' && !t.sdDropped)))) continue;
      for (const k of [1, 2, 3]) {
        const d = addDays(j.date, -k); if (d < n.date || d < (P.sdStart || '')) break;
        const b = sdPlan(d, all(), P, { now: n, extra: [it] }).blocks.find(x => x.key === it.key);
        if (!b) continue;
        const id = `sd-${d}-${it.key}`, prev = S.tasks.get(id);
        await putTask({ ...(prev || {}), id, title: b.title, cat: 'prep', date: d, start: b.start, end: b.end, status: 'todo', origin: 'sd', sdKey: it.key, prepFor: j.id, atShop: b.atShop, prio: 1, sdDropped: false, owed: false, createdAt: prev?.createdAt || Date.now() });
        res.prep++; break;
      }
    }
    // 2) từng ngày
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const plan = sdPlan(d, all(), P, { now: n });
      for (const c of plan.containers) { await patchTask(c.id, { status: 'merged', mergedInto: 'sd-' + d, prevStatus: c.status, reason: 'Thay bằng các khối chi tiết' }); res.merged++; }
      for (const b of plan.blocks) {
        const id = b.id || `sd-${d}-${b.key}`, prev = S.tasks.get(id);
        const meta = { short: b.short, title: b.title, atShop: !!b.atShop, makeupOf: b.makeupOf || null, prepFor: b.prepFor || null, videoOf: b.videoOf || null, ...(b.forDate ? { forDate: b.forDate } : {}), ...(b.topic ? { topic: b.topic } : {}) };
        const back = prev && prev.status === 'cancelled' && prev.sdDropped;   // ngày rảnh lại → khối đã gỡ được xếp lại
        if (prev && (prev.status === 'todo' || back)) {
          if (!back && prev.start === b.start && prev.end === b.end && prev.title === b.title) continue;
          // khối đã có trên Calendar thì luôn dời theo (dời Calendar TRƯỚC, rồi mới ghi app: bị ngắt giữa chừng cũng không lệch);
          // dời lỗi → đánh dấu calDirty để lần đồng bộ sau đẩy lại giờ của app lên Calendar
          let calDirty = false;
          if (prev.calId && ok(CAL)) { try { await calMove(prev.calId, { ...prev, ...meta, start: b.start, end: b.end }); } catch (e) { calDirty = true; res.errs.push(errText(e)); } }
          await patchTask(id, { start: b.start, end: b.end, ...meta, calDirty, ...(back ? { status: 'todo', sdDropped: false, owed: false, excused: false, reason: '' } : {}) }); res.moved++;
        } else if (!prev) {
          await putTask({ id, cat: b.cat, date: d, start: b.start, end: b.end, status: 'todo', origin: 'sd', sdKey: b.key, prio: 1, createdAt: Date.now(), ...meta });
          res.made++;
        }
      }
      // khối không còn chỗ (đổi ca, job đột xuất) → gỡ khỏi lịch; món mặc định thì ghi NỢ BÙ
      if (d > n.date) for (const m of plan.missing) {
        const owe = !m.covered && m.cat !== 'gym' && !m.noDebt && !m.makeupOf && !m.prepFor && !plan.light;
        const prev = m.id ? S.tasks.get(m.id) : S.tasks.get(`sd-${d}-${m.key}`);
        if (prev) {
          if (prev.status !== 'todo' || prev.pinned || prev.startedAt) { if (prev.status === 'cancelled' && prev.sdDropped && !!prev.owed !== owe) await patchTask(prev.id, { owed: owe }); continue; }
          await patchTask(prev.id, { status: 'cancelled', sdDropped: true, owed: owe, excused: true, reason: (owe ? 'Nợ bù: ' : 'Tự gỡ: ') + m.why });
          res.dropped++; if (owe) res.owed++;
          if (prev.calId && ok(CAL)) { try { await calDelete(prev.calId); await patchTask(prev.id, { calId: null }); } catch (e) { res.errs.push(errText(e)); } }
        } else if (owe && !m.covered) {
          await putTask({ id: `sd-${d}-${m.key}`, title: m.title, cat: m.cat, date: d, start: null, end: null, status: 'cancelled', sdDropped: true, owed: true, excused: true, origin: 'sd', sdKey: m.key, reason: 'Nợ bù: ' + m.why, prio: 1, createdAt: Date.now() });
          res.owed++;
        }
      }
      // ngày nghỉ: gỡ mọi khối tự học/quay/bù đã xếp trước đó (không thành nợ; đổi lại ngày thường thì tự xếp lại)
      if (d > n.date && isRest(d, P)) for (const t of all().filter(t => t.date === d && t.origin === 'sd' && t.status === 'todo' && !t.prepFor && !t.pinned && !t.startedAt && !plan.blocks.some(b => (b.id || `sd-${d}-${b.key}`) === t.id))) {
        await patchTask(t.id, { status: 'cancelled', sdDropped: true, owed: false, excused: true, reason: 'Ngày nghỉ — chỉ đi làm' }); res.dropped++;
        if (t.calId && ok(CAL)) { try { await calDelete(t.calId); await patchTask(t.id, { calId: null }); } catch (e) { res.errs.push(errText(e)); } }
      }
      res.days.push({ date: d, n: plan.blocks.length, missing: plan.missing.filter(m => !m.covered && !m.quiet).map(m => m.title + ' — ' + m.why), heavy: plan.heavy });
    }
    // 3) khối bù / chuẩn bị không còn cần (khối gốc đã xếp lại được, job bị hủy) → gỡ
    for (const t of all().filter(t => t.origin === 'sd' && t.status === 'todo' && t.date > n.date && (t.makeupOf || t.prepFor))) {
      const o = S.tasks.get(t.makeupOf || t.prepFor);
      const stale = t.makeupOf ? (!o || !isDebt(o)) : (!o || !isJob(o) || o.status !== 'todo');   // nợ: bị đẩy khỏi lịch HOẶC em báo không làm lúc check-in
      if (!stale) continue;
      await patchTask(t.id, { status: 'cancelled', excused: true, sdDropped: true, owed: false, reason: t.makeupOf ? 'Không cần bù nữa' : 'Job đã đổi/hủy' });   // sdDropped: cần lại thì xếp lại được
      if (t.calId && ok(CAL)) { try { await calDelete(t.calId); await patchTask(t.id, { calId: null }); } catch (e) { res.errs.push(errText(e)); } }
    }
    // 4) đẩy lên Google Calendar (để có báo thức trên điện thoại)
    if (toCal && ok(CAL)) {
      const today = n.date;
      for (const t of all().filter(t => (t.origin === 'sd' || /^sch-/.test(t.id)) && !t.calId && !t.calPending && t.status === 'todo' && t.start != null && t.date >= today && t.date <= addDays(to, 3)).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)) {
        try { const id = await calCreate(t, P); await patchTask(t.id, id ? { calId: id } : { calPending: Date.now() }); res.cal++; }
        catch (e) { res.errs.push(errText(e)); if (res.errs.length > 2) break; }
      }
    }
    SDRUN.at = Date.now(); SDRUN.last = res;
    return res;
  } catch (e) { SDRUN.err = e?.message || errText(e); throw e; }
  finally { SDRUN.busy = false; }
}
// Khối "Gym / SD n" cũ đã được thay: xóa trên Calendar (chỉ khi bạn bấm)
export const oldSDBlocks = () => all().filter(t => t.status === 'merged' && /^sd-/.test(t.mergedInto || '') && t.calId && t.date >= vn().date);
export async function removeOldSDBlocks() {
  let n = 0; const errs = [];
  for (const t of oldSDBlocks()) {
    try { await calDelete(t.calId); await patchTask(t.id, { calId: null, calDeleted: true }); n++; }
    catch (e) { errs.push(errText(e)); if (errs.length > 2) break; }
  }
  return { n, errs };
}

// ---------- ca làm từ sheet ----------
export function shiftTask(s, prev) {
  const since = S.profile.lockSince || vn().date;
  return {
    id: `sh-${s.date}-${s.ca}`, title: s.ca === 'S' ? 'Fro · ca sáng' : 'Fro · ca tối', cat: 'fro', fixed: true, prio: 1, origin: 'sheet',
    date: s.date, start: s.start, end: s.end, who: s.who || '', status: prev?.status || (s.date < since ? 'past' : 'todo'), createdAt: prev?.createdAt || Date.now(),
    ...(prev ? { calId: prev.calId || null, calCandidate: prev.calCandidate || null, calMismatch: prev.calMismatch || '', actualMin: prev.actualMin ?? null, doneAt: prev.doneAt ?? null, startedAt: prev.startedAt ?? null, startedMin: prev.startedMin ?? null } : {})
  };
}
export async function applyShifts(shifts, month) {
  let added = 0, changed = 0, dropped = 0;
  const ids = new Set();
  for (const s of shifts) {
    const id = `sh-${s.date}-${s.ca}`; ids.add(id);
    const prev = S.tasks.get(id), nt = shiftTask(s, prev);
    if (!prev) { await putTask(nt); added++; }
    else if (prev.swappedTo) continue;   // ca đã đổi sang ngày khác: giữ nguyên quyết định đổi ca
    else if (prev.start !== nt.start || prev.end !== nt.end || prev.status === 'cancelled') { await putTask({ ...nt, status: prev.status === 'cancelled' && prev.reason?.startsWith('Sheet') ? 'todo' : prev.status }); changed++; }
  }
  const today = vn().date;
  for (const t of all()) if (t.origin === 'sheet' && t.date.startsWith(month) && t.date >= today && !ids.has(t.id) && t.status === 'todo' && !t.swap && !t.manual) { await patchTask(t.id, { status: 'cancelled', reason: 'Sheet không còn xếp ca này', excused: true }); dropped++; }
  await mergeShiftDupes(today, addDays(today, 40));
  return { added, changed, dropped };
}
export async function importShifts(month) {
  const r = await readShifts(S.profile, month);
  const res = await applyShifts(r.shifts, month);
  await setProfile({ shiftsUpdated: { ...(S.profile.shiftsUpdated || {}), [month]: vn().date } });
  return { ...r, ...res };
}
// Đẩy ca làm lên Google Calendar: sửa sự kiện "Fro" sẵn có cho đúng giờ, thiếu thì tạo mới
export async function pushShiftsToCal() {
  const today = vn().date; let fixed = 0, made = 0; const errs = [];
  for (const t of all().filter(t => t.origin === 'sheet' && t.date >= today && t.status === 'todo' && (!t.calId || t.calMismatch)).sort((a, b) => a.date.localeCompare(b.date))) {
    try {
      if (t.calId) { await calMove(t.calId, t); await patchTask(t.id, { calMismatch: '' }); fixed++; }
      else if (t.calCandidate) { await calMove(t.calCandidate, t); const m = all().find(x => x.calId === t.calCandidate && x.id !== t.id); if (m) await patchTask(m.id, { calId: null }); await patchTask(t.id, { calId: t.calCandidate, calMismatch: '' }); fixed++; }
      else { const id = await calCreate(t, S.profile); await patchTask(t.id, { calId: id }); made++; }
    } catch (e) { errs.push(errText(e)); if (errs.length > 2) break; }
  }
  return { fixed, made, errs };
}

// ---------- bản B / C ----------
export function previewVariant(date, mode, lostWin, plan) {
  const tasks = all();
  if (plan && (plan[mode] || []).some(b => b.date === date)) return { fromPlan: true, blocks: plan[mode].filter(b => b.date === date || b.makeupFor === date) };
  return mode === 'B' ? { auto: autoB(date, tasks, S.profile, S.bio, lostWin) } : { auto: autoC(date, tasks, S.profile, S.bio, S.goals) };
}
export async function applyVariant(date, mode, pv) {
  const notes = [];
  if (pv.auto) {
    for (const m of pv.auto.moves || []) {
      if (!m.to) { notes.push(`Không tìm được chỗ cho "${m.task.title}" trong 7 ngày — phải tự xếp.`); continue; }
      const r = await moveTask(m.task.id, m.to, { planned: true, reason: 'Bản ' + mode }); if (r.calNote) notes.push(r.calNote);
    }
    for (const s of pv.auto.shrink || []) {
      const t = S.tasks.get(s.task.id); if (!t) continue;
      await patchTask(t.id, { end: s.end, shrunk: true });
      if (t.calId && ok(CAL)) { try { await calMove(t.calId, { ...t, end: s.end }); } catch (e) { notes.push(errText(e)); } }
    }
  } else if (pv.fromPlan) {
    const today = all().filter(t => t.date === date && t.status === 'todo' && !t.fixed && !FIXED.has(t.cat));
    const keepTitles = new Set(pv.blocks.map(b => norm(b.replaces || b.title)));
    for (const b of pv.blocks) {
      const slot = { date: b.date, start: toMin(b.start), end: toMin(b.end) };
      const src = b.replaces && today.find(t => norm(t.title) === norm(b.replaces));
      try {
        if (src) await moveTask(src.id, slot, { planned: true, title: b.title, reason: 'Bản ' + mode });
        else if (!all().some(t => t.date === slot.date && t.start === slot.start && norm(t.title) === norm(b.title))) await addTask({ title: b.title, cat: b.cat, date: slot.date, start: slot.start, end: slot.end, origin: 'plan', variant: mode, prio: b.prio || 2 }, { force: true });
      } catch (e) { notes.push(`"${b.title}": ${e.message || errText(e)}`); }
    }
    if (mode === 'C') for (const t of today) if (!keepTitles.has(norm(t.title)) && S.tasks.get(t.id)?.status === 'todo') {
      const s = findSlots({ dur: dur(t) || 60, cat: t.cat, after: { date: addDays(date, 1), min: 0 }, tasks: all(), profile: S.profile, bio: S.bio, n: 1, exclude: new Set([t.id]) })[0];
      if (s) await moveTask(t.id, s, { planned: true, reason: 'Bản C' }); else notes.push(`Không tìm được chỗ cho "${t.title}".`);
    }
  }
  return notes;
}

// ---------- áp kế hoạch tuần (bản A) ----------
export async function applyPlanA(blocks, goals = S.goals) {
  const made = [], skipped = []; let calNote = '';
  for (const b of blocks) {
    const t = { title: b.title, cat: b.cat || guessCat(b.title, S.profile), date: b.date, start: toMin(b.start), end: toMin(b.end), origin: 'plan', variant: 'A', prio: +b.prio || 2, note: b.why || '', goalId: goals.find(g => b.goal && norm(g.title) === norm(b.goal))?.id || null };
    if (t.start == null || t.end == null) { skipped.push([b, 'thiếu giờ']); continue; }
    try { const r = await addTask(t, { force: true }); made.push(r.task); if (r.calNote) calNote = r.calNote; }
    catch (e) { skipped.push([b, e.message]); }
  }
  return { made, skipped, calNote };
}

// Ngày quay: tạo việc quay + dựng + đăng (chuỗi sản xuất)
export async function addShoot({ date, start, end, what, place, edit, post }) {
  const out = [];
  const q = await addTask({ title: 'Quay: ' + what, cat: 'quay', date, start, end, prio: 1, note: place ? 'Địa điểm: ' + place : '' }, { force: true });
  out.push(q);
  let after = { date, min: end };
  if (edit) {
    const s = findSlots({ dur: 120, cat: 'edit', after, tasks: all(), profile: S.profile, bio: S.bio, n: 1, days: 3 })[0];
    if (s) { const r = await addTask({ title: 'Dựng: ' + what, cat: 'edit', date: s.date, start: s.start, end: s.end, prio: 1 }, { force: true }); out.push(r); after = { date: s.date, min: s.end }; }
  }
  if (post) {
    const s = findSlots({ dur: 30, cat: 'content', after, tasks: all(), profile: S.profile, bio: S.bio, n: 1, days: 3 })[0];
    if (s) out.push(await addTask({ title: 'Đăng + trả lời bình luận: ' + what, cat: 'content', date: s.date, start: s.start, end: s.end, prio: 1 }, { force: true }));
  }
  return out;
}
export { monthDays };

// ---------- đổi ca / thêm ca / hủy ca / job — gọi từ thẻ xác nhận trong Trò chuyện ----------
const shiftMin = ca => { const st = S.profile.shiftTimes || {}, d = ca === 'S' ? ['10:30', '18:00'] : ['18:00', '24:00']; const [a, b] = (st[ca] || d).map(toMin); return [a, b > a ? b : b + 1440]; };
const findShift = (date, ca) => S.tasks.get(`sh-${date}-${ca}`) || all().find(t => t.date === date && t.cat === 'fro' && !['cancelled', 'merged', 'moved'].includes(t.status) && (ca === 'S' ? t.start < 720 : t.start >= 720));
const dm = d => `${+d.slice(8)}/${+d.slice(5, 7)}`;
export async function addShift(date, ca, extra = {}) {
  const id = `sh-${date}-${ca}`, prev = S.tasks.get(id);
  if (prev && !['cancelled', 'moved'].includes(prev.status)) throw new Error(`${dm(date)} đã có ca ${ca === 'S' ? 'sáng' : 'tối'}.`);
  const [start, end] = shiftMin(ca);
  const t = { ...(prev || {}), id, title: ca === 'S' ? 'Fro · ca sáng' : 'Fro · ca tối', cat: 'fro', fixed: true, prio: 1, origin: 'sheet', swap: true, date, start, end, status: 'todo', reason: '', excused: false, swappedTo: null, createdAt: prev?.createdAt || Date.now(), ...extra };
  if (ok(CAL)) { try { if (t.calId) await calMove(t.calId, t); else t.calId = await calCreate(t, S.profile); } catch (e) { t.calNote = errText(e); } }
  await putTask(t);
  return t;
}
export async function cancelShift(date, ca, reason = 'Nghỉ ca') {
  const t = findShift(date, ca); if (!t) throw new Error(`Không thấy ca ${ca === 'S' ? 'sáng' : 'tối'} ngày ${dm(date)}.`);
  if (t.calId && ok(CAL)) { try { await calDelete(t.calId); } catch {} }
  await patchTask(t.id, { status: 'cancelled', excused: true, reason, calId: null, cancelledByUser: true });
  return t;
}
export async function swapShift({ from_date, ca, to_date, to_ca }) {
  to_ca ||= ca;
  const old = findShift(from_date, ca); if (!old) throw new Error(`Không thấy ca ${ca === 'S' ? 'sáng' : 'tối'} ngày ${dm(from_date)} để đổi.`);
  const calId = old.calId || null;
  await patchTask(old.id, { status: 'cancelled', excused: true, reason: `Đổi sang ${dm(to_date)}`, swappedTo: `sh-${to_date}-${to_ca}`, calId: null });
  const nt = await addShift(to_date, to_ca, { swappedFrom: old.id, calId, title: (to_ca === 'S' ? 'Fro · ca sáng' : 'Fro · ca tối') + ` (đổi từ ${dm(from_date)})` });
  return nt;
}
const CHG_TXT = {
  job: c => `Job ${c.kind === 'mc' ? 'MC' : 'tour'} ${c.title || ''} · ${dm(c.date)} ${c.start}–${c.end}${c.fee ? ` · ${(+c.fee).toLocaleString('vi-VN')}đ` : ' · CHƯA CÓ PHÍ'}${c.place ? ' · ' + c.place : ''}`,
  swap_shift: c => `Đổi ca ${c.ca === 'S' ? 'sáng' : 'tối'} ${dm(c.from_date)} → ${(c.to_ca || c.ca) === 'S' ? 'ca sáng' : 'ca tối'} ${dm(c.to_date)}`,
  add_shift: c => `Thêm ca ${c.ca === 'S' ? 'sáng' : 'tối'} ${dm(c.date)}`,
  cancel_shift: c => `Hủy ca ${c.ca === 'S' ? 'sáng' : 'tối'} ${dm(c.date)}${c.reason ? ' — ' + c.reason : ''}`,
  money: c => `${c.type === 'out' ? 'Chi' : 'Thu'} ${(+c.amount).toLocaleString('vi-VN')}đ${c.note ? ' · ' + c.note : ''}${c.date ? ' · ' + dm(c.date) : ''}`,
  move_task: c => `Dời "${S.tasks.get(c.id)?.title || c.id}" → ${dm(c.date)} ${c.start}${c.end ? '–' + c.end : ''}`,
  cancel_task: c => `Hủy "${S.tasks.get(c.id)?.title || c.id}" — ${c.reason || ''}`,
  set_cat: c => `"${S.tasks.get(c.id)?.title || c.id}" là ${c.cat}`
};
export const changeText = c => (CHG_TXT[c.type] || (() => JSON.stringify(c)))(c);
export async function applyChange(c, { putMoney } = {}) {
  switch (c.type) {
    case 'job': {
      const s = toMin(c.start); let e = toMin(c.end); if (e <= s) e += 1440;
      const cat = c.kind === 'mc' ? 'mc' : 'tour', title = `Job ${cat === 'mc' ? 'MC' : 'tour'} · ${String(c.title || '').trim() || 'khách'}`;
      const r = await addTask({ title, date: c.date, start: s, end: e, cat, prio: 1, fixed: true, fee: +c.fee || null, place: c.place || '', note: c.note || '' }, { force: true });
      return `✓ ${title} ${dm(c.date)} ${c.start}–${c.end}${r.task.warn ? ' — ⚠ ' + r.task.warn : ''}`;
    }
    case 'swap_shift': { const t = await swapShift(c); return `✓ ${t.title} ${dm(t.date)} ${hm(t.start)}–${hm(t.end)}`; }
    case 'add_shift': { const t = await addShift(c.date, c.ca); return `✓ Thêm ${t.title} ${dm(c.date)}`; }
    case 'cancel_shift': { await cancelShift(c.date, c.ca, c.reason || 'Nghỉ ca'); return `✓ Đã hủy ca ${dm(c.date)}`; }
    case 'money': {
      const o = { id: uid('m'), type: c.type === 'out' || c.money_type === 'out' ? 'out' : 'in', amount: +c.amount, date: c.date || vn().date, note: c.note || '', createdAt: Date.now() };
      if (o.type === 'in') Object.assign(o, { src: c.src || 'other', hours: +c.hours || 0 }); else o.cat = c.cat || 'khac';
      await putMoney(o); return `✓ Đã ghi ${o.type === 'in' ? 'thu' : 'chi'} ${o.amount.toLocaleString('vi-VN')}đ`;
    }
    case 'move_task': {
      const t = S.tasks.get(c.id); if (!t) throw new Error('Không thấy việc ' + c.id);
      const s = toMin(c.start), e = c.end ? toMin(c.end) : s + (dur(t) || 60);
      const err = checkSlot({ date: c.date, start: s, end: e }, c.id); if (err && !FIXED.has(t.cat)) throw new Error(err);
      await moveTask(c.id, { date: c.date, start: s, end: e }, { planned: true, reason: c.reason || 'Dời theo yêu cầu' });
      return `✓ Đã dời "${t.title}"`;
    }
    case 'cancel_task': { const t = S.tasks.get(c.id); await excuse(c.id, c.reason || ''); return `✓ Đã hủy "${t?.title || c.id}"`; }
    case 'set_cat': {
      const t = S.tasks.get(c.id); if (!t) throw new Error('Không thấy việc ' + c.id);
      await patchTask(c.id, { cat: c.cat });
      return `✓ "${t.title}" → ${c.cat}`;
    }
  }
  throw new Error('Không hiểu thay đổi: ' + c.type);
}
// Áp cả gói thay đổi rồi xếp lại nhịp ngày cho các ngày bị ảnh hưởng
export async function applyChanges(changes, deps) {
  const out = [], dates = [];
  for (const c of changes) {
    try { out.push(await applyChange(c, deps)); for (const k of ['date', 'from_date', 'to_date']) if (c[k]) dates.push(c[k]); }
    catch (e) { out.push('✗ ' + changeText(c) + ' — ' + (e?.message || errText(e))); }
  }
  const n = vn(), lo = dates.filter(d => d >= n.date).sort()[0];
  if (lo) { try { const r = await fillSD({ from: addDays(lo, -3) < n.date ? n.date : addDays(lo, -3), to: addDays(n.date, S.profile.sdDays || 7), force: true }); if (r) out.push(`Đã xếp lại nhịp ngày: ${r.moved + r.made} khối${r.owed ? `, ${r.owed} khối phải bù` : ''}${r.prep ? `, ${r.prep} buổi chuẩn bị job` : ''}.`); } catch (e) { out.push('Xếp lại nhịp ngày lỗi: ' + (e?.message || '')); } }
  return out;
}

// ---------- làm lại từ hôm nay: việc cũ chưa check-in thành "trước mốc", xóa nợ cũ, khóa tính lại từ hôm nay ----------
export async function resetFrom(date = vn().date, { assumeShifts = true } = {}) {
  const res = { past: 0, shifts: 0, waived: 0 }, note = `Làm lại hệ thống từ ${dm(date)}`;
  for (const t of all()) {
    if (!(t.date < date)) continue;
    if (['todo', 'doing'].includes(t.status) && !t.allDay) {
      if (assumeShifts && t.origin === 'sheet' && t.cat === 'fro') { await patchTask(t.id, { status: 'done', assumed: true, doneAt: Date.now(), actualMin: dur(t), note: note + ': tạm tính đã làm ca theo sheet' }); res.shifts++; }
      else { await patchTask(t.id, { status: 'past', reason: note + ' — chưa check-in', resetAt: date }); res.past++; }
    } else if (t.status === 'missed' && !t.excused && !t.movedTo) { await patchTask(t.id, { status: 'past', reason: note, resetAt: date }); res.past++; }
    const cur = S.tasks.get(t.id);
    if (cur?.owed && !cur.waived) { await patchTask(t.id, { owed: false, waived: true, reason: (cur.reason || '') + ' · xóa nợ: ' + note }); res.waived++; }
  }
  await setProfile({ lockSince: date, sdStart: date, resetAt: date, resetLog: [...(S.profile.resetLog || []), { date, at: Date.now(), ...res }].slice(-10) });
  try { await fillSD({ from: date, force: true }); } catch {}
  return res;
}

// ---------- check-in nhanh: tick nhiều khối một lần (xong / một phần / không làm) ----------
export const CHECK_ROUTINE = t => t.origin === 'sd' && !t.makeupOf && !t.prepFor && t.cat !== 'gym' && !['onq', 'dang'].includes(t.cat);
export async function quickCheckin(entries) {
  const n = vn(), res = { done: 0, half: 0, no: 0, debt: 0 };
  for (const { id, v } of entries) {
    const t = S.tasks.get(id); if (!t || !v || t.date > n.date || !['todo', 'doing', 'missed'].includes(t.status)) continue;
    if (v === 'done' || v === 'half') {
      const full = dur(t) || 30, a = v === 'half' ? Math.max(5, Math.round(full / 2)) : (t.startedAt ? Math.max(5, Math.round((Date.now() - t.startedAt) / 60000)) : full);
      await patchTask(id, { status: 'done', doneAt: Date.now(), actualMin: Math.min(a, full * 2), partial: v === 'half', quick: true, note: t.note || (v === 'half' ? 'Làm một phần' : ''), startedMin: t.startedMin ?? t.start, owed: false });
      if (t.cat === 'dang') recordPost(t);
      res[v]++;
    } else {
      if (FIXED.has(t.cat) || t.fixed) await patchTask(id, { status: 'cancelled', excused: true, reason: 'Check-in: không làm / không đi' });
      else {
        const debt = CHECK_ROUTINE(t);
        await patchTask(id, { status: 'missed', missedAt: Date.now(), excused: true, owed: debt, reason: debt ? 'Check-in: không làm → app tự xếp bù' : 'Check-in: không làm' });
        if (debt) res.debt++;
      }
      res.no++;
    }
  }
  if (res.no) { try { await fillSD({ force: true }); } catch {} }
  return res;
}

// ---------- ca Fro: cập nhật cả tháng (lưới nhập tay) ----------
const LIVE_SH = t => t && !['cancelled', 'merged', 'moved', 'past'].includes(t.status);
export function monthShiftMap(month) {
  const m = {};
  for (const t of all()) if (t.cat === 'fro' && t.date.startsWith(month) && !t.allDay && LIVE_SH(t) && t.start != null) m[t.date] = [...new Set([...(m[t.date] || ''), t.start < 720 ? 'S' : 'T'])].sort().join('');
  return m;
}
export async function setMonthShifts(month, map, { toCal = true } = {}) {
  const today = vn().date, res = { added: 0, removed: 0, cal: 0, errs: [] };
  for (let i = 1; i <= monthDays(month); i++) {
    const d = month + '-' + String(i).padStart(2, '0'); if (d < today) continue;
    const want = String(map[d] || '');
    for (const ca of ['S', 'T']) {
      const cur = findShift(d, ca), live = LIVE_SH(cur);
      if (want.includes(ca) && !live) {
        const [start, end] = shiftMin(ca), id = `sh-${d}-${ca}`, prev = S.tasks.get(id);
        await putTask({ ...(prev || {}), id, title: ca === 'S' ? 'Fro · ca sáng' : 'Fro · ca tối', cat: 'fro', fixed: true, prio: 1, origin: 'sheet', manual: true, date: d, start, end, status: 'todo', reason: '', excused: false, swappedTo: null, createdAt: prev?.createdAt || Date.now() });
        res.added++;
      } else if (!want.includes(ca) && live && cur.status === 'todo') {
        if (cur.origin !== 'sheet') { res.skipped = (res.skipped || 0) + 1; continue; }   // sự kiện em tự tạo trên Calendar: không tự xóa
        if (cur.calId && ok(CAL)) { try { await calDelete(cur.calId); } catch (e) { res.errs.push(errText(e)); } }
        await patchTask(cur.id, { status: 'cancelled', excused: true, reason: 'Em cập nhật ca: nghỉ', calId: null, cancelledByUser: true });
        res.removed++;
      }
    }
  }
  if (toCal && ok(CAL) && res.added) { const r = await pushShiftsToCal(); res.cal = r.made + r.fixed; res.errs.push(...r.errs); }
  await setProfile({ shiftsUpdated: { ...(S.profile.shiftsUpdated || {}), [month]: today } });
  try { await fillSD({ force: true }); } catch {}
  return res;
}

// ---------- lịch quay: chủ đề video từng ngày ----------
export async function setTopic(date, topic) {
  topic = String(topic || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  const vt = { ...(S.profile.videoTopics || {}) }, cut = addDays(vn().date, -30);
  if (topic) vt[date] = topic; else delete vt[date];
  for (const k of Object.keys(vt)) if (k < cut) delete vt[k];
  await setProfile({ videoTopics: vt });
  const q = S.tasks.get(`sd-${date}-quay`);
  const upd = async (t, title, extra = {}) => { if (!t || !['todo', 'doing'].includes(t.status)) return; await patchTask(t.id, { title, ...extra }); if (t.calId && ok(CAL)) { try { await calMove(t.calId, { ...t, title }); } catch {} } };
  if (q) await upd(q, (topic ? 'Quay TikTok · ' + topic : 'Quay TikTok · MC/Tour (1 video)') + ((q.title.match(/\s*\((rút gọn|còn) \d+′\)/) || [''])[0]), { topic });
  const sfx = t => ((t.title.match(/\s*\((rút gọn|còn) \d+′\)/) || [''])[0]) + (t.atShop ? ' · tại quán' : '');
  const o = S.tasks.get(`sd-${date}-onq`);
  if (o) await upd(o, (topic ? 'Ôn kịch bản: ' + topic : 'Ôn kịch bản (2–3 tiếng trước quay)') + sfx(o));
  const on = S.tasks.get(`sd-${addDays(date, -1)}-onqn`);
  if (on) await upd(on, (topic ? 'Ôn kịch bản cho video mai: ' + topic : 'Ôn kịch bản cho video sáng mai') + sfx(on));
  if (q) for (const t of all().filter(t => t.cat === 'dang' && t.videoOf === q.id)) await upd(t, `Đăng video ${topic ? '«' + topic + '»' : 'quay ' + dm(date)} + trả lời bình luận` + (t.atShop ? ' · tại quán' : ''));
  return topic;
}

// Ca tạm tính "đã làm" lúc làm lại hệ thống mà thực ra em không đi
export async function markShiftSkipped(id) {
  const t = S.tasks.get(id); if (!t) return;
  await patchTask(id, { status: 'cancelled', excused: true, assumed: false, actualMin: 0, reason: 'Em báo: không đi ca này' });
}
