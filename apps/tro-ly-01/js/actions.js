// Hành động lõi: làm/xong/trượt, xếp lịch bù, thêm việc (có khóa), đồng bộ Calendar & ca làm, áp bản B/C, áp kế hoạch tuần.
import { vn, addDays, uid, hm, toMin, norm, monthDays } from './util.js';
import { S, putTask, patchTask } from './store.js';
import { G, ok, CAL, calList, calCreate, calMove, calDelete, errText, readShifts } from './google.js';
import { guessCat, blockers, canStart, isLocked, validateSlot, findSlots, autoB, autoC, sdPlan, FIXED, GRACE, dur } from './engine.js';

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
  return { ok: true };
}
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
export function checkSlot(slot, excludeId) { return validateSlot(slot, all(), S.profile, vn(), new Set(excludeId ? [excludeId] : [])); }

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
  }
}

// ---------- SD: tự học mỗi ngày ----------
export const SDRUN = { busy: false, at: 0, last: null, err: '' };
export async function fillSD({ from, to, toCal = S.profile.sdToCal !== false } = {}) {
  if (SDRUN.busy) return SDRUN.last;
  const key = 'tl01-sdrun', t0 = Date.now();
  try { if (t0 - (+localStorage.getItem(key) || 0) < 45e3) return SDRUN.last; localStorage.setItem(key, String(t0)); } catch {}
  SDRUN.busy = true; SDRUN.err = '';
  const res = { made: 0, moved: 0, merged: 0, cal: 0, days: [], errs: [] };
  try {
    const n = vn();
    from ||= n.date; to ||= addDays(n.date, S.profile.sdDays || 7);   // hôm nay chỉ thêm khối còn thiếu vào thời gian còn lại
    if (S.profile.sdStart && from < S.profile.sdStart) from = S.profile.sdStart;
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const plan = sdPlan(d, all(), S.profile, { now: n });
      for (const c of plan.containers) { await patchTask(c.id, { status: 'merged', mergedInto: 'sd-' + d, prevStatus: c.status, reason: 'Thay bằng các khối SD chi tiết' }); res.merged++; }
      for (const b of plan.blocks) {
        const id = b.id || `sd-${d}-${b.key}`, prev = S.tasks.get(id);
        const back = prev && prev.status === 'cancelled' && prev.sdDropped;   // ngày rảnh lại → khối đã gỡ được xếp lại
        if (prev && (prev.status === 'todo' || back)) {
          if (!back && prev.start === b.start && prev.end === b.end && prev.title === b.title) continue;
          await patchTask(id, { start: b.start, end: b.end, short: b.short, title: b.title, ...(back ? { status: 'todo', sdDropped: false, excused: false, reason: '' } : {}) }); res.moved++;
          // khối đã có trên Calendar thì luôn dời theo, kể cả khi đang tắt đẩy SD lên Calendar
          if (prev.calId && ok(CAL)) { try { await calMove(prev.calId, { ...prev, title: b.title, start: b.start, end: b.end }); } catch (e) { res.errs.push(errText(e)); } }
        } else if (!prev) {
          await putTask({ id, title: b.title, cat: b.cat, date: d, start: b.start, end: b.end, status: 'todo', origin: 'sd', sdKey: b.key, prio: 1, short: b.short, createdAt: Date.now() });
          res.made++;
        }
      }
      // khối của app không còn chỗ (vd. đổi ca, thêm job) → gỡ, không tính là bỏ học; xóa luôn sự kiện app đã tạo
      for (const m of plan.missing) {
        const prev = m.id && S.tasks.get(m.id);
        if (!prev || prev.status !== 'todo' || d <= n.date || prev.pinned || prev.startedAt) continue;
        await patchTask(prev.id, { status: 'cancelled', sdDropped: true, excused: true, reason: 'Tự gỡ: ' + m.why });
        res.dropped = (res.dropped || 0) + 1;
        if (prev.calId && ok(CAL)) { try { await calDelete(prev.calId); await patchTask(prev.id, { calId: null }); } catch (e) { res.errs.push(errText(e)); } }
      }
      res.days.push({ date: d, n: plan.blocks.length, missing: plan.missing.map(m => m.title + ' — ' + m.why), heavy: plan.heavy });
    }
    if (toCal && ok(CAL)) {
      const today = n.date;
      for (const t of all().filter(t => t.origin === 'sd' && !t.calId && !t.calPending && t.status === 'todo' && t.date >= today).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)) {
        try { const id = await calCreate(t, S.profile); await patchTask(t.id, id ? { calId: id } : { calPending: Date.now() }); res.cal++; }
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
    else if (prev.start !== nt.start || prev.end !== nt.end || prev.status === 'cancelled') { await putTask({ ...nt, status: prev.status === 'cancelled' && prev.reason?.startsWith('Sheet') ? 'todo' : prev.status }); changed++; }
  }
  const today = vn().date;
  for (const t of all()) if (t.origin === 'sheet' && t.date.startsWith(month) && t.date >= today && !ids.has(t.id) && t.status === 'todo') { await patchTask(t.id, { status: 'cancelled', reason: 'Sheet không còn xếp ca này', excused: true }); dropped++; }
  await mergeShiftDupes(today, addDays(today, 40));
  return { added, changed, dropped };
}
export async function importShifts(month) {
  const r = await readShifts(S.profile, month);
  const res = await applyShifts(r.shifts, month);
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
