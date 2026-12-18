// Kho dữ liệu: db của artifact (chỉ chủ sở hữu đọc/ghi), cache trong bộ nhớ, ghi tuần tự.
import { vn, addDays } from './util.js';

export const P = {
  profile: 'tl/profile', goals: 'tl/goals', memory: 'tl/memory', bio: 'tl/bio',
  tasks: 'tl/x/tasks', days: 'tl/x/days', posts: 'tl/x/posts', money: 'tl/x/money', plans: 'tl/x/plans', chat: 'tl/x/chat'
};
export const S = {
  db: null, state: 'loading', err: '',
  profile: {}, goals: [], memory: [], bio: {},
  tasks: new Map(), days: new Map(), posts: new Map(), money: new Map(), plans: new Map(),
  loaded: {}
};
const subs = new Set();
export const onChange = f => subs.add(f);
let t0;
export function emit(what) { clearTimeout(t0); t0 = setTimeout(() => subs.forEach(f => { try { f(what); } catch (e) { console.error(e); } }), 50); }

const waiters = {};
export function whenLoaded(key, ms = 12000) {
  if (S.loaded[key]) return Promise.resolve(true);
  return new Promise(res => { (waiters[key] ||= []).push(res); setTimeout(() => res(!!S.loaded[key]), ms); });
}
function markLoaded(key, snap) {
  if (snap.metadata?.fromCache && !S.loaded[key]) return;
  if (!S.loaded[key]) { S.loaded[key] = true; (waiters[key] || []).forEach(r => r(true)); waiters[key] = []; }
}

export async function initStore() {
  let db = null;
  try { db = globalThis.claude?.use ? await globalThis.claude.use('db') : null; } catch { db = null; }
  if (!db) { S.state = 'off'; S.err = 'Không mở được kho dữ liệu (hãy mở app khi đã đăng nhập claude.ai).'; emit('state'); return; }
  S.db = db;
  const timer = setTimeout(() => { if (!S.loaded.tasks) { S.state = 'slow'; S.err = 'Kho dữ liệu chưa phản hồi — dữ liệu có thể chưa mới nhất.'; emit('state'); } }, 10000);
  const fail = key => e => { S.state = 'error'; S.err = `Lỗi kho dữ liệu (${key}: ${e?.code || '?'})`; emit('state'); };
  const docSub = (key, apply) => db.doc(P[key]).onSnapshot(s => { apply(s.exists ? { ...s.data() } : null); markLoaded(key, s); emit(key); }, fail(key));
  docSub('profile', d => { S.profile = d || {}; });
  docSub('goals', d => { S.goals = Array.isArray(d?.items) ? d.items.map(x => ({ ...x })) : []; });
  docSub('memory', d => { S.memory = Array.isArray(d?.facts) ? d.facts.map(x => ({ ...x })) : []; });
  docSub('bio', d => { S.bio = d || {}; });
  const today = vn().date;
  const colSub = (key, query) => query.onSnapshot(q => {
    const m = new Map();
    for (const d of q.docs) m.set(d.id, { ...d.data(), id: d.id });
    // giữ bản ghi đang chờ ghi (lạc quan) chưa có trong snapshot
    for (const [id, v] of pending[key] || []) m.set(id, v);
    for (const id of gone[key] || []) m.delete(id);
    S[key] = m; markLoaded(key, q);
    if (key === 'tasks' && S.loaded.tasks) { clearTimeout(timer); if (S.state !== 'error') S.state = 'ok'; S.err = ''; }
    emit(key);
  }, fail(key));
  colSub('tasks', db.collection(P.tasks).where('date', '>=', addDays(today, -75)));
  colSub('days', db.collection(P.days).where('date', '>=', addDays(today, -150)));
  colSub('posts', db.collection(P.posts).orderBy('date', 'desc').limit(800));
  colSub('money', db.collection(P.money).where('date', '>=', addDays(today, -420)));
  colSub('plans', db.collection(P.plans));
}

// ---- ghi: tuần tự theo từng document, tối đa 4 lệnh ghi song song ----
const chains = new Map();
const pending = { tasks: new Map(), days: new Map(), posts: new Map(), money: new Map(), plans: new Map() };
const gone = { tasks: new Set(), days: new Set(), posts: new Set(), money: new Set(), plans: new Set() };
let running = 0; const queue = [];
function slot(fn) {
  return new Promise((res, rej) => {
    const go = () => { running++; Promise.resolve().then(fn).then(res, rej).finally(() => { running--; queue.shift()?.(); }); };
    running < 4 ? go() : queue.push(go);
  });
}
function write(path, fn) {
  const prev = chains.get(path) || Promise.resolve();
  const next = prev.catch(() => {}).then(() => slot(fn));
  chains.set(path, next);
  return next.catch(e => { S.err = 'Không lưu được: ' + (e?.code || e?.message || '?'); emit('state'); throw e; });
}
const clean = o => JSON.parse(JSON.stringify(o));

function putIn(key, obj) {
  obj.updatedAt = Date.now();
  S[key].set(obj.id, obj); pending[key].set(obj.id, obj); gone[key].delete(obj.id); emit(key);
  if (!S.db) return Promise.resolve();
  const path = P[key] + '/' + obj.id;
  return write(path, () => S.db.doc(path).set(clean(obj))).finally(() => { if (pending[key].get(obj.id) === obj) pending[key].delete(obj.id); });
}
function delIn(key, id) {
  S[key].delete(id); pending[key].delete(id); gone[key].add(id); emit(key);
  if (!S.db) return Promise.resolve();
  const path = P[key] + '/' + id;
  return write(path, () => S.db.doc(path).delete()).finally(() => setTimeout(() => gone[key].delete(id), 4000));
}
export const putTask = t => putIn('tasks', t);
export const patchTask = (id, patch) => { const t = S.tasks.get(id); if (!t) return Promise.resolve(); return putTask({ ...t, ...patch }); };
export const delTask = id => delIn('tasks', id);
export const putPost = p => putIn('posts', p);
export const delPost = id => delIn('posts', id);
export const putMoney = m => putIn('money', m);
export const delMoney = id => delIn('money', id);
export const putPlan = p => putIn('plans', p);
export function putDay(date, patch) { const d = { ...(S.days.get(date) || { date }), ...patch, id: date, date }; return putIn('days', d); }

// Tài liệu đơn: chỉ ghi khi đã đọc xong (tránh ghi đè dữ liệu chưa tải)
function single(key, body) {
  if (S.db && !S.loaded[key]) return Promise.reject(new Error('Dữ liệu đang tải, thử lại sau vài giây'));
  emit(key);
  if (!S.db) return Promise.resolve();
  return write(P[key], () => S.db.doc(P[key]).set(clean(body)));
}
export function setProfile(patch) { S.profile = { ...S.profile, ...patch, updatedAt: Date.now() }; return single('profile', S.profile); }
export function setGoals(items) { S.goals = items; return single('goals', { items, updatedAt: Date.now() }); }
export function setMemory(facts) { S.memory = facts.slice(-150); return single('memory', { facts: S.memory, updatedAt: Date.now() }); }
export function setBio(patch) { S.bio = { ...S.bio, ...patch, updatedAt: Date.now() }; return single('bio', S.bio); }
export function remember(text, src = 'trò chuyện') {
  const t = String(text || '').trim().slice(0, 300);
  if (!t || S.memory.some(f => f.text === t)) return Promise.resolve(false);
  return setMemory([...S.memory, { text: t, src, at: vn().date }]).then(() => true);
}

// Lịch sử trò chuyện: mỗi ngày 1 document, tối đa 40 tin
export async function loadChat(date) {
  if (!S.db) return [];
  try { const s = await S.db.doc(P.chat + '/' + date).get(); return s.exists ? [...(s.data().msgs || [])] : []; } catch { return []; }
}
export function saveChat(date, msgs) {
  if (!S.db) return Promise.resolve();
  const path = P.chat + '/' + date;
  return write(path, () => S.db.doc(path).set({ date, msgs: clean(msgs.slice(-40)) }));
}
